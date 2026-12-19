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
const LS_CACHE = 'bt_sync_cache', LS_OUT = 'bt_sync_outbox';

let sb = null, user = null, family, onWriteError = () => {};
let cache = {}, outbox = [], serverLoaded = false;
let channel = null, flushing = false, retryTimer = null;
const listeners = new Set();

const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };

export function configured() { return !!(supabaseConfig && supabaseConfig.url && supabaseConfig.key); }

export function init(writeErrorHandler) {
  sb = createClient(supabaseConfig.url, supabaseConfig.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  if (writeErrorHandler) onWriteError = writeErrorHandler;
  cache = load(LS_CACHE, {}); outbox = load(LS_OUT, []);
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
// Change the signed-in login's password (all phones using it keep their session).
export async function changePassword(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw authErr(error);
}
// The signed-in user's access token, for calling the family's Supabase functions.
export async function token() {
  const { data } = await sb.auth.getSession();
  return data.session ? data.session.access_token : null;
}
export async function logOut() {
  await flush();
  stop(); cache = {}; outbox = []; save(LS_CACHE, cache); save(LS_OUT, outbox);
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
}

/* ---------- server sync ---------- */
function start() {
  pull(); flush();
  // Which family this login belongs to: the server only shows a family its own rows, but deletes
  // reach every listener, so other families' deletes are ignored below.
  family = undefined;
  sb.rpc('my_family').then(({ data, error }) => { if (!error) family = data; });
  if (!channel) {
    channel = sb.channel('tracker-docs')
      .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, p => {
        const path = p.eventType === 'DELETE' ? p.old && p.old.path : p.new && p.new.path;
        if (!path || outbox.some(o => o.path === path)) return;   // our own unsent change wins
        if (p.eventType === 'DELETE' && (p.old.family_id || undefined) !== (family || undefined)) return;   // another family's
        if (p.eventType === 'DELETE') delete cache[path]; else cache[path] = p.new.data;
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
    const next = {};
    for (const r of rows) next[r.path] = r.data;
    for (const o of outbox) { if (o.data === null) delete next[o.path]; else next[o.path] = o.data; }
    cache = next; serverLoaded = true; save(LS_CACHE, cache); emit();
  })().finally(() => { pulling = null; });
  return pulling;
}

const isNetwork = e => !e.code && !e.status || /fetch|network|load failed/i.test(e.message || '');
async function flush() {
  if (flushing || !user || !outbox.length) return;
  flushing = true; clearTimeout(retryTimer);
  try {
    while (outbox.length) {
      const op = outbox[0];
      // Send runs of saves together (big imports), deletes one at a time.
      const batch = op.data === null ? [op] : [];
      if (!batch.length) for (const o of outbox) { if (o.data === null || batch.length >= 500) break; batch.push(o); }
      const now = new Date().toISOString();
      const { error } = op.data === null
        ? await sb.from(TABLE).delete().eq('path', op.path)
        : await sb.from(TABLE).upsert(batch.map(o => ({ path: o.path, data: o.data, updated_at: now })));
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
