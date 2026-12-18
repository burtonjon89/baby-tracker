// "Nothing logged for 4 hours" alert, during the day only.
// The Today screen shows a reminder card when nothing has been logged for a while in daytime
// (default 4 hours, 7 am to 7 pm; set in Settings → Quiet alert). Night hours never count, so the
// clock starts again when the day starts. A running sleep or feed timer counts as something going on.
// Each phone can also turn on a push notification: the baby-quiet function in Supabase checks every
// 10 minutes and sends it once for each quiet stretch, even when the app is closed.
(function () {
  const FN = 'https://mjkezdkerunupkzxwycq.supabase.co/functions/v1/baby-quiet';
  const PREFS = 'bt-quiet', ON = 'bt-quiet-push';
  const DEF = { hours: 4, from: 7, to: 19 };
  let token = async () => null;

  const prefs = () => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(PREFS) || '{}')); } catch (e) { return Object.assign({}, DEF); } };
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
  const isOn = () => localStorage.getItem(ON) === '1';
  const b64key = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const keyStr = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  async function call(body) {
    const t = await token();
    if (!t) throw new Error('not signed in');
    const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error || 'HTTP ' + r.status);
    return j;
  }

  // The newest moment anything was logged: an entry's time, or when a sleep/feed/activity ended.
  function lastLogged(entries) {
    let last = 0; const now = Date.now();
    for (const e of entries) {
      if (typeof e.t !== 'number') continue;
      const v = Math.min(now, Math.max(e.t, typeof e.end === 'number' ? e.end : 0, e.t + (typeof e.dur === 'number' ? e.dur : 0)));
      if (v > last) last = v;
    }
    return last;
  }
  // { since, last, ms } when the alert is due now, else null.
  function due(entries, timers, now = Date.now()) {
    const p = prefs(), d = new Date(now), h = d.getHours() + d.getMinutes() / 60;
    if (h < p.from || h >= p.to) return null;                               // night: never
    if (timers && Object.values(timers).some(Boolean)) return null;          // a sleep or feed is running
    const last = lastLogged(entries);
    if (!last) return null;
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), p.from).getTime();
    const since = Math.max(last, dayStart);
    return now - since >= p.hours * 3600e3 ? { since, last, ms: now - since } : null;
  }

  async function state() {
    if (!supported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'blocked';
    return isOn() ? 'on' : 'off';
  }
  async function subscribe() {
    const r = await navigator.serviceWorker.ready;
    const { key } = await call({ action: 'key' });
    let sub = await r.pushManager.getSubscription();
    // Sleep and update notices share this subscription (same key); one made with another key can't be reused.
    if (sub && !(sub.options && sub.options.applicationServerKey && keyStr(sub.options.applicationServerKey) === key)) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64key(key) });
    const p = prefs();
    await call({ action: 'subscribe', sub: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, hours: p.hours, from: p.from, to: p.to });
  }
  async function on() {
    if (await Notification.requestPermission() !== 'granted') return false;
    await subscribe();
    localStorage.setItem(ON, '1');
    return true;
  }
  async function off() {
    localStorage.removeItem(ON);
    const r = await navigator.serviceWorker.getRegistration(), sub = r && await r.pushManager.getSubscription();
    if (sub) {
      await call({ action: 'unsubscribe', endpoint: sub.endpoint }).catch(() => {});
      // Keep the browser subscription if the sleep or update notices still use it.
      if (localStorage.getItem('upd-baby-push') !== '1' && localStorage.getItem('bt-sleep-push') !== '1') await sub.unsubscribe().catch(() => {});
    }
  }
  async function setPrefs(p) {
    localStorage.setItem(PREFS, JSON.stringify(Object.assign(prefs(), p)));
    if (isOn()) await subscribe();
  }
  // Something was logged: take down a quiet alert that is showing.
  async function clear() {
    if (!supported()) return;
    const r = await navigator.serviceWorker.getRegistration(); if (!r) return;
    (await r.getNotifications({ tag: 'quiet' })).forEach(n => n.close());
  }

  window.QuietAlert = { init(o) { if (o && o.token) token = o.token; }, prefs, setPrefs, due, lastLogged, state, on, off, isOn, clear, DEF };
})();
