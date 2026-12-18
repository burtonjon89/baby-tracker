// App update notices, shared design with Shopping Buddy and the Baby Tracker:
//  - an "updated, Reload" bar when a newer version.json is live than the page that's open,
//  - a What's new card, once, the first time the new version opens,
//  - optional push notifications when a new version goes live (the app-updates function in the
//    family Supabase project sends them; a GitHub Action calls it after each deploy).
// Load with: <script src="updates.js" data-app="games" data-name="Game Room" data-v="1"></script>
// For every release bump data-v here, "v" (and the notes) in version.json, and the sw.js cache name.
(function () {
  const S = document.currentScript, APP = S.dataset.app, NAME = S.dataset.name || 'This app', V = +S.dataset.v || 0;
  const SW = S.dataset.sw || 'sw.js', BASE = new URL('.', S.src).href;
  const FN = 'https://mjkezdkerunupkzxwycq.supabase.co/functions/v1/app-updates';
  const KEY = 'upd-' + APP + '-seen';   // apps share one origin (github.io), so keys carry the app name
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const css = document.createElement('style');
  css.textContent = `
.au-bar{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);max-width:520px;margin:0 auto;z-index:9999;display:flex;align-items:center;gap:10px;background:#1f1a33;color:#fff;border-radius:14px;padding:10px 10px 10px 16px;font:700 15px/1.3 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3)}
.au-bar span{flex:1}
.au-btn{border:0;border-radius:11px;min-height:40px;padding:0 16px;font:800 15px system-ui,sans-serif;cursor:pointer;background:#7c5cff;color:#fff}
.au-btn.ghost{background:transparent;color:inherit;box-shadow:inset 0 0 0 2px currentColor;opacity:.8}
.au-wrap{position:fixed;inset:0;z-index:9998;background:rgba(10,8,25,.55);display:flex;align-items:center;justify-content:center;padding:18px}
.au-card{background:#fff;color:#221d3a;border-radius:20px;max-width:420px;width:100%;padding:20px 20px 16px;font:500 15.5px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.35);max-height:85vh;overflow:auto}
.au-card h3{margin:0 0 10px;font-size:20px}.au-card p{margin:8px 0}.au-card .au-row{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
.au-card .au-row .au-btn{flex:1}
@media (prefers-color-scheme:dark){.au-card{background:#26213d;color:#f1eeff}}
html[data-theme=dark] .au-card{background:#26213d;color:#f1eeff}html[data-theme=light] .au-card{background:#fff;color:#221d3a}
.au-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);transform:translateX(-50%);z-index:9999;background:#1f1a33;color:#fff;border-radius:12px;padding:10px 16px;font:700 14.5px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3)}`;
  document.head.appendChild(css);

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'au-toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  function card(html) {
    const w = document.createElement('div'); w.className = 'au-wrap';
    w.innerHTML = `<div class="au-card" role="dialog" aria-modal="true">${html}</div>`;
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-au-close]')) w.remove(); });
    document.body.appendChild(w); return w;
  }

  /* ---------- "updated" bar and What's new ---------- */
  let barShown = false;
  async function check() {
    try {
      const r = await fetch(BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      if (j.v > V && !barShown) {
        barShown = true;
        const el = document.createElement('div'); el.className = 'au-bar';
        el.innerHTML = `<span>✨ ${esc(NAME)} has been updated</span><button class="au-btn">Reload</button>`;
        el.querySelector('button').onclick = async () => {
          try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(BASE); if (reg) await reg.update(); } catch (e) {}
          location.reload();
        };
        document.body.appendChild(el);
      }
      // First open of a new version: say what's new, once. A brand new device just remembers the version.
      const seen = +localStorage.getItem(KEY) || 0;
      if (j.v === V && seen < V) {
        localStorage.setItem(KEY, String(V));
        if (seen && Array.isArray(j.notes) && j.notes.length) {
          card(`<h3>What’s new in ${esc(NAME)} ✨</h3>${j.notes.map(n => `<p>${esc(n)}</p>`).join('')}<div class="au-row"><button class="au-btn" data-au-close>Got it</button></div>`);
        }
      }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  setTimeout(check, 2000);

  /* ---------- push notifications ---------- */
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:';
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const call = body => fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
  const b64key = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  async function reg() { const r = await navigator.serviceWorker.register(BASE + SW); await navigator.serviceWorker.ready; return r; }

  async function state() {
    if (!supported()) return isIOS ? 'ios-install' : 'unsupported';
    const r = await navigator.serviceWorker.getRegistration(BASE);
    const sub = r && await r.pushManager.getSubscription();
    return sub && localStorage.getItem('upd-' + APP + '-push') === '1' ? 'on' : Notification.permission === 'denied' ? 'blocked' : 'off';
  }
  async function on() {
    if (await Notification.requestPermission() !== 'granted') { toast('Notifications are blocked for this app'); return false; }
    const r = await reg();
    const k = await call({ action: 'key' });
    if (!k || !k.key) throw new Error('no key');
    let sub = await r.pushManager.getSubscription();
    // A subscription made with another key can't be reused.
    const same = sub && sub.options && sub.options.applicationServerKey &&
      btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === k.key;
    if (sub && !same) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64key(k.key) });
    const res = await call({ action: 'subscribe', app: APP, sub: sub.toJSON() });
    if (!res || !res.ok) throw new Error(res && res.error || 'subscribe failed');
    localStorage.setItem('upd-' + APP + '-push', '1');
    toast('🔔 You’ll hear when ' + NAME + ' is updated'); return true;
  }
  async function off() {
    const r = await navigator.serviceWorker.getRegistration(BASE), sub = r && await r.pushManager.getSubscription();
    // data-keep-sub names localStorage flags (comma-separated) of other features that share this push subscription.
    const keep = (S.dataset.keepSub || '').split(',').some(k => k && localStorage.getItem(k.trim()) === '1');
    if (sub) { await call({ action: 'unsubscribe', endpoint: sub.endpoint }).catch(() => {}); if (!keep) await sub.unsubscribe(); }
    localStorage.removeItem('upd-' + APP + '-push');
    toast('🔕 Update notifications off');
  }
  const TEXT = {
    'ios-install': 'On iPhone or iPad, add this app to your Home Screen first (Share → Add to Home Screen), then open it from there.',
    unsupported: 'This browser can’t show notifications. Try Chrome, or install the app to your home screen.',
    blocked: 'Notifications are blocked. Allow them for this app in the device’s settings, then come back here.',
    off: `Get a notification on this device when ${NAME} gets something new.`,
    on: `On for this device. You’ll get a notification when ${NAME} gets something new.`,
  };
  async function panel() {
    const st = await state();
    const w = card(`<h3>🔔 Update notifications</h3><p>${esc(TEXT[st])}</p><div class="au-row">` +
      (st === 'off' ? '<button class="au-btn" data-au="on">Turn on</button><button class="au-btn ghost" data-au-close>Not now</button>'
        : st === 'on' ? '<button class="au-btn ghost" data-au="off">Turn off</button><button class="au-btn" data-au-close>Done</button>'
          : '<button class="au-btn" data-au-close>OK</button>') + '</div>');
    w.addEventListener('click', async e => {
      const b = e.target.closest('[data-au]'); if (!b) return;
      b.disabled = true;
      try { b.dataset.au === 'on' ? await on() : await off(); } catch (err) { toast('Couldn’t change notifications. Try again online.'); }
      w.remove(); fire();
    });
  }
  const listeners = [];
  function fire() { state().then(s => listeners.forEach(f => { try { f(s); } catch (e) {} })); }
  window.AppUpdates = { check, state, on, off, panel, onChange(f) { listeners.push(f); state().then(f); } };
})();
