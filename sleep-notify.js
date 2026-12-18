// Lock-screen sleep notification: "😴 Kai is asleep · since 7:42 pm", on every phone that turns it on
// in Settings → Lock screen. The phone that starts the sleep timer shows it at once (works offline);
// the baby-sleep function in Supabase pushes it to the other phones. Waking replaces it with
// "☀️ Kai woke up · slept 1h 20m". The notification's "Woke up" button opens the app and stops the timer.
// Web apps can't keep a counting clock in a notification (only native apps can), so Android's own
// "12m"/"1h" age label on the notification does the counting.
(function () {
  const FN = 'https://mjkezdkerunupkzxwycq.supabase.co/functions/v1/baby-sleep';
  const ON = 'bt-sleep-push', PENDING = 'bt-sleep-pending';
  let opts = { token: async () => null, name: () => 'Baby', onWake: () => {} };

  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
  const isOn = () => localStorage.getItem(ON) === '1';
  const reg = () => navigator.serviceWorker.ready;
  const b64key = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const keyStr = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  async function call(body) {
    const t = await opts.token();
    if (!t) throw new Error('not signed in');
    const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error || 'HTTP ' + r.status);
    return j;
  }

  async function state() {
    if (!supported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'blocked';
    return isOn() ? 'on' : 'off';
  }
  async function on() {
    if (await Notification.requestPermission() !== 'granted') return false;
    const r = await reg();
    const { key } = await call({ action: 'key' });
    let sub = await r.pushManager.getSubscription();
    // The update notices share this subscription (same key); one made with another key can't be reused.
    if (sub && !(sub.options && sub.options.applicationServerKey && keyStr(sub.options.applicationServerKey) === key)) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64key(key) });
    await call({ action: 'subscribe', sub: sub.toJSON() });
    localStorage.setItem(ON, '1');
    return true;
  }
  async function off() {
    localStorage.removeItem(ON);
    const r = await navigator.serviceWorker.getRegistration(), sub = r && await r.pushManager.getSubscription();
    if (sub) {
      await call({ action: 'unsubscribe', endpoint: sub.endpoint }).catch(() => {});
      // Keep the browser subscription if update notices or the quiet alert still use it.
      if (localStorage.getItem('upd-baby-push') !== '1' && localStorage.getItem('bt-quiet-push') !== '1') await sub.unsubscribe().catch(() => {});
    }
    await clear(true);
  }

  // Same drawing as sw.js uses for a pushed one, so the two replace each other cleanly.
  async function showLocal(ev) {
    if (Notification.permission !== 'granted') return;
    const r = await reg(); const d = self.BTSleepNote(ev, r.scope);
    await r.showNotification(d.title, d.options);
  }
  async function clear(all) {
    if (!supported()) return;
    const r = await navigator.serviceWorker.getRegistration(); if (!r) return;
    (await r.getNotifications({ tag: 'sleep' })).forEach(n => { if (all || (n.data && n.data.state === 'asleep')) n.close(); });
  }

  async function send(ev) {
    try { await call(Object.assign({ action: ev.state }, ev)); localStorage.removeItem(PENDING); }
    catch (e) { localStorage.setItem(PENDING, JSON.stringify(ev)); }   // try again when back online
  }
  function retry() {
    let ev; try { ev = JSON.parse(localStorage.getItem(PENDING) || 'null'); } catch (e) {}
    if (!ev || !isOn()) return;
    // Only a fresh "asleep" is worth sending late.
    if (ev.state === 'asleep' && Date.now() - ev.start > 15 * 60000) { localStorage.removeItem(PENDING); return; }
    send(ev);
  }
  addEventListener('online', retry);

  window.SleepNotify = {
    init(o) {
      opts = Object.assign(opts, o);
      setTimeout(retry, 3000);
      if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
        if (e.data && e.data.type === 'sleep-wake') opts.onWake(e.data.start);
      });
      const m = location.hash.match(/^#wake=(\d+)$/);
      if (m) { history.replaceState(null, '', location.pathname + location.search); opts.onWake(+m[1]); }
    },
    state, on, off, isOn,
    asleep(start) { if (!isOn()) return; const ev = { state: 'asleep', start, name: opts.name() }; showLocal(ev).catch(() => {}); send(ev); },
    awake(start, end) { if (!isOn()) return; const ev = { state: 'awake', start, end, name: opts.name() }; showLocal(ev).catch(() => {}); send(ev); },
    // The timers changed (here or on the other phone): drop an "asleep" notification that's out of date.
    sync(sleepTimer) {
      if (!isOn() || !supported()) return;
      if (!sleepTimer) clear(false);
    },
  };
})();
