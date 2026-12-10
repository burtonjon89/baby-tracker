// Supabase sync for the Baby Tracker.
//
// Every record is one row in the tracker_docs table: a path such as
// "entries/abc123", "meta/profile" or "meta/timers", plus its JSON data.
// The page talks to a small doc/collection API (the same shape it used inside
// Claude). Underneath, this file:
//   - keeps a copy of all rows on the phone, so the app opens and shows data offline;
//   - queues changes in an outbox and sends them when there is a connection;
//   - listens for the other person's changes live, and re-reads everything
//     when the app comes back to the foreground or back online.
import { createClient } from './vendor/supabase-2.120.0.js';
import { supabaseConfig } from './config.js';

const TABLE = 'tracker_docs';
const LS_CACHE = 'bt_sync_cache', LS_OUT = 'bt_sync_outbox', LS_KEY = 'bt_sync_key';

let sb = null, user = null, onWriteError = () => {}, keysReady = Promise.resolve();
let cache = {}, outbox = [], serverLoaded = false;
let channel = null, flushing = false, retryTimer = null;
const listeners = new Set();

/* ---------- family passphrase (end-to-end encryption) ----------
   When a passphrase is set, the server only ever holds scrambled rows:
     path "_crypto"  -> { v, salt, check }   (salt for the passphrase + a known value to test it)
     path "x/<hash>" -> { iv, ct }           (AES-GCM of { p: real path, d: data })
   The row's real path is hidden too (an HMAC of it), so even food names and times stay private.
   The key is worked out from the passphrase on the phone and kept there; it never leaves the phone. */
const CRYPTO_PATH = '_crypto', PBKDF2_ITER = 600000;
let keys = null;          // { aes, mac } once unlocked on this phone
let cryptoMeta = null;    // the server's _crypto row, if a passphrase is set
let cryptoState = 'unknown', cryptoListeners = new Set();
const pmap = new Map();   // hashed server path -> real path
const te = new TextEncoder(), td = new TextDecoder();
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function setCryptoState(st) { if (st === cryptoState) return; cryptoState = st; for (const f of cryptoListeners) f(st); }
export function onCrypto(cb) { cryptoListeners.add(cb); cb(cryptoState); return () => cryptoListeners.delete(cb); }
export function encryptionState() { return cryptoState; }

async function keysFromRaw(raw) {
  return {
    aes: await crypto.subtle.importKey('raw', raw.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']),
    mac: await crypto.subtle.importKey('raw', raw.slice(32, 64), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
  };
}
async function deriveRaw(pass, salt) {
  const base = await crypto.subtle.importKey('raw', te.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PBKDF2_ITER, hash: 'SHA-256' }, base, 512));
}
async function seal(k, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.aes, te.encode(JSON.stringify(obj))));
  return { iv: b64(iv), ct: b64(ct) };
}
async function unseal(k, box) {
  return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, k.aes, unb64(box.ct))));
}
async function hashPath(k, path) {
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k.mac, te.encode(path)));
  const hp = 'x/' + [...h.subarray(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (k === keys) pmap.set(hp, path);
  return hp;
}
async function checkKeys(k, meta) { try { return (await unseal(k, meta.check)).ok === 'baby-tracker'; } catch (e) { return false; } }
function saveKey(raw) { try { if (raw) localStorage.setItem(LS_KEY, b64(raw)); else localStorage.removeItem(LS_KEY); } catch (e) {} }
async function loadKey() { try { const s = localStorage.getItem(LS_KEY); if (s) keys = await keysFromRaw(unb64(s)); } catch (e) { keys = null; } }

// Re-upload everything this phone has under new keys, then remove every other row: used to turn
// encryption on and to change the passphrase.
async function reupload(newKeys, newMeta) {
  const rows = [];
  for (const [path, data] of Object.entries(cache)) rows.push({ path: await hashPath(newKeys, path), data: await seal(newKeys, { p: path, d: data }) });
  const now = new Date().toISOString();
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sb.from(TABLE).upsert(rows.slice(i, i + 500).map(r => ({ ...r, updated_at: now })));
    if (error) throw error;
  }
  const { error: e2 } = await sb.from(TABLE).upsert({ path: CRYPTO_PATH, data: newMeta, updated_at: now });
  if (e2) throw e2;
  const keep = new Set(rows.map(r => r.path).concat(CRYPTO_PATH));
  const all = [];
  for (let from = 0; ; from += 1000) {   // the server hands out at most 1000 rows at a time
    const { data, error } = await sb.from(TABLE).select('path').order('path').range(from, from + 999);
    if (error) throw error;
    all.push(...data); if (data.length < 1000) break;
  }
  const gone = all.map(r => r.path).filter(p => !keep.has(p));
  for (let i = 0; i < gone.length; i += 200) { const { error } = await sb.from(TABLE).delete().in('path', gone.slice(i, i + 200)); if (error) throw error; }
}
async function newMeta(pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), raw = await deriveRaw(pass, salt), k = await keysFromRaw(raw);
  return { raw, k, meta: { v: 1, iter: PBKDF2_ITER, salt: b64(salt), check: await seal(k, { ok: 'baby-tracker' }) } };
}
/** Turn encryption on (state 'off') or change the passphrase (state 'on'). Needs a connection. */
export async function setPassphrase(pass) {
  if (!user) throw new Error('Not signed in');
  await pull(); await flush();
  if (cryptoState === 'locked') throw new Error('Unlock first');
  if (outbox.length) throw Object.assign(new Error('offline'), { code: 'network' });
  const { raw, k, meta } = await newMeta(pass);
  pmap.clear();
  await reupload(k, meta);
  keys = k; cryptoMeta = meta; saveKey(raw); setCryptoState('on');
  await pull();
}
/** Enter the family passphrase on this phone (state 'locked'). Resolves false if it's wrong. */
export async function unlock(pass) {
  if (!cryptoMeta) await pull();
  if (!cryptoMeta) return true;
  const raw = await deriveRaw(pass, unb64(cryptoMeta.salt)), k = await keysFromRaw(raw);
  if (!(await checkKeys(k, cryptoMeta))) return false;
  keys = k; saveKey(raw); pmap.clear(); setCryptoState('on');
  await pull(); flush();
  return true;
}

const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };

export function configured() { return !!(supabaseConfig && supabaseConfig.url && supabaseConfig.key); }

export function init(writeErrorHandler) {
  sb = createClient(supabaseConfig.url, supabaseConfig.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  if (writeErrorHandler) onWriteError = writeErrorHandler;
  cache = load(LS_CACHE, {}); outbox = load(LS_OUT, []);
  keysReady = loadKey();
  addEventListener('online', () => { pull(); flush(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && user) { pull(); flush(); } });
}

/* ---------- sign-in ---------- */
export function onUser(cb) {
  let lastId;
  const handle = session => {
    const u = session ? session.user : null;
    if ((u && u.id) === lastId) return;
    lastId = u && u.id; user = u;
    if (u) start(); else stop();
    cb(u ? { email: u.email } : null);
  };
  sb.auth.getSession().then(({ data }) => handle(data.session));
  sb.auth.onAuthStateChange((_ev, session) => handle(session));
}

function authErr(error) {
  const x = new Error(error.message || 'Sign-in failed');
  const c = error.code || '', s = error.status;
  x.code = c === 'invalid_credentials' || s === 400 ? 'invalid-credential'
    : s === 429 || c.includes('rate_limit') ? 'too-many-requests'
    : (error.name === 'AuthRetryableFetchError' || !s) ? 'network' : c;
  return x;
}
export async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw authErr(error);
}
export async function logOut() {
  await flush();
  stop(); cache = {}; outbox = []; save(LS_CACHE, cache); save(LS_OUT, outbox);
  keys = null; cryptoMeta = null; saveKey(null); pmap.clear(); setCryptoState('unknown');
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
}

/* ---------- server sync ---------- */
function start() {
  pull(); flush();
  if (!channel) {
    channel = sb.channel('tracker-docs')
      .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, async p => {
        let path = p.eventType === 'DELETE' ? p.old && p.old.path : p.new && p.new.path, data = p.new && p.new.data;
        if (!path) return;
        if (path === CRYPTO_PATH) { pull(); return; }   // passphrase turned on or changed on the other phone
        if (path.startsWith('x/')) {
          if (!keys) return;
          if (p.eventType === 'DELETE') { path = pmap.get(path); if (!path) return; }
          else { try { const o = await unseal(keys, data); path = o.p; data = o.d; pmap.set(p.new.path, path); } catch (e) { pull(); return; } }
        } else if (cryptoMeta && p.eventType !== 'DELETE') { pull(); return; }   // a plain row while encrypted: let pull tidy it up
        if (outbox.some(o => o.path === path)) return;   // our own unsent change wins
        if (p.eventType === 'DELETE') delete cache[path]; else cache[path] = data;
        // A big import arrives as thousands of events: save and redraw once they settle.
        clearTimeout(rtTimer); rtTimer = setTimeout(() => { save(LS_CACHE, cache); emit(); }, 250);
      })
      .subscribe(status => { if (status === 'SUBSCRIBED' && serverLoaded) pull(); });   // catch up after a reconnect
  }
}
let rtTimer = null;
function stop() {
  if (channel) { sb.removeChannel(channel); channel = null; }
  serverLoaded = false;
}

let pulling = null;
async function pull() {
  if (!user) return;
  if (pulling) return pulling;
  pulling = (async () => {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from(TABLE).select('path,data').order('path').range(from, from + 999);
      if (error) return;   // offline or not allowed: keep showing the copy on the phone
      rows.push(...data);
      if (data.length < 1000) break;
    }
    await keysReady;
    const metaRow = rows.find(r => r.path === CRYPTO_PATH);
    cryptoMeta = metaRow ? metaRow.data : null;
    if (cryptoMeta && keys && !(await checkKeys(keys, cryptoMeta))) { keys = null; saveKey(null); pmap.clear(); }   // passphrase was changed
    if (cryptoMeta && !keys) { setCryptoState('locked'); return; }   // keep showing this phone's copy until unlocked
    setCryptoState(cryptoMeta ? 'on' : 'off');
    const next = {}, plain = [];
    for (const r of rows) {
      if (r.path === CRYPTO_PATH) continue;
      if (r.path.startsWith('x/')) {
        if (!keys) continue;
        try { const o = await unseal(keys, r.data); next[o.p] = o.d; pmap.set(r.path, o.p); } catch (e) {}   // left over from an old passphrase
      } else { next[r.path] = r.data; if (cryptoMeta) plain.push(r.path); }
    }
    for (const o of outbox) { if (o.data === null) delete next[o.path]; else next[o.path] = o.data; }
    cache = next; serverLoaded = true; save(LS_CACHE, cache); emit();
    // Rows saved unscrambled (by an older copy of the app) get scrambled and the plain copy removed.
    if (plain.length) { for (const path of plain) if (!outbox.some(o => o.path === path)) outbox.push({ path, data: next[path], plain: true }); save(LS_OUT, outbox); setTimeout(flush, 0); }
  })().finally(() => { pulling = null; if (outbox.length) setTimeout(flush, 0); });
  return pulling;
}

const isNetwork = e => !e.code && !e.status || /fetch|network|load failed/i.test(e.message || '');
async function flush() {
  if (flushing || !user || !outbox.length) return;
  await keysReady;
  if (cryptoState === 'locked' || (!keys && !serverLoaded)) return;   // never send unscrambled data while unsure
  flushing = true; clearTimeout(retryTimer);
  try {
    while (outbox.length) {
      const op = outbox[0];
      // Send runs of saves together (big imports), deletes one at a time.
      const batch = op.data === null ? [op] : [];
      if (!batch.length) for (const o of outbox) { if (o.data === null || batch.length >= 500) break; batch.push(o); }
      const now = new Date().toISOString();
      let error;
      if (keys) {
        if (op.data === null) ({ error } = await sb.from(TABLE).delete().in('path', [await hashPath(keys, op.path), op.path]));
        else {
          const rows = [];
          for (const o of batch) rows.push({ path: await hashPath(keys, o.path), data: await seal(keys, { p: o.path, d: o.data }), updated_at: now });
          ({ error } = await sb.from(TABLE).upsert(rows));
          const plain = batch.filter(o => o.plain).map(o => o.path);
          if (!error && plain.length) ({ error } = await sb.from(TABLE).delete().in('path', plain));
        }
      } else {
        ({ error } = op.data === null
          ? await sb.from(TABLE).delete().eq('path', op.path)
          : await sb.from(TABLE).upsert(batch.map(o => ({ path: o.path, data: o.data, updated_at: now }))));
      }
      if (error && isNetwork(error)) { retryTimer = setTimeout(flush, 15000); return; }
      if (error) {
        const denied = error.code === '42501' || error.code === 'PGRST301' || /permission|row-level security|JWT/i.test(error.message || '');
        onWriteError({ code: denied ? 'invalid_argument' : (error.code === '53100' ? 'quota_exceeded' : error.code) });
      }
      // A newer change to the same record may have replaced this one meanwhile.
      outbox = outbox.filter(o => !batch.includes(o));
      save(LS_OUT, outbox);
    }
  } catch (e) {
    retryTimer = setTimeout(flush, 15000);
  } finally { flushing = false; }
}

function write(path, data, quiet) {
  if (data === null) delete cache[path]; else cache[path] = data;
  outbox = outbox.filter(o => o.path !== path); outbox.push({ path, data });
  save(LS_CACHE, cache); save(LS_OUT, outbox);
  if (!quiet) { emit(); flush(); }
}

/* ---------- the page's doc/collection API ---------- */
function emit() { for (const l of listeners) l(); }
function listen(fn) { listeners.add(fn); queueMicrotask(fn); return () => listeners.delete(fn); }
const snapDoc = path => ({ id: path.split('/').pop(), exists: path in cache, data: () => cache[path] });

function docApi(path) {
  return {
    set: v => { write(path, JSON.parse(JSON.stringify(v))); return Promise.resolve(); },
    delete: () => { write(path, null); return Promise.resolve(); },
    onSnapshot: cb => listen(() => cb(snapDoc(path))),
  };
}
function collApi(prefix, opts) {
  return {
    orderBy: (field, dir) => collApi(prefix, { ...opts, field, dir }),
    limit: n => collApi(prefix, { ...opts, n }),
    onSnapshot: cb => listen(() => {
      let docs = Object.keys(cache).filter(p => p.startsWith(prefix + '/') && p.split('/').length === 2).map(snapDoc);
      if (opts.field) { const f = opts.field, s = opts.dir === 'desc' ? -1 : 1; docs.sort((a, b) => ((a.data()[f] > b.data()[f]) - (a.data()[f] < b.data()[f])) * s); }
      if (opts.n) docs = docs.slice(0, opts.n);
      cb({ docs, metadata: { fromCache: !serverLoaded } });
    }),
  };
}
export const db = { doc: docApi, collection: p => collApi(p, {}) };

export function importEntries(list) {
  // Bulk version of write(): save to the phone once, not once per entry (thousands of saves froze phones).
  const paths = new Set();
  for (const e of list) { const path = 'entries/' + e.id; cache[path] = e; paths.add(path); }
  outbox = outbox.filter(o => !paths.has(o.path));
  for (const path of paths) outbox.push({ path, data: cache[path] });
  save(LS_CACHE, cache); save(LS_OUT, outbox);
  emit(); flush();
}
