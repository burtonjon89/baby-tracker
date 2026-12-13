// How the sleep notification looks. Used by sw.js (pushed ones) and sleep-notify.js (shown on this phone).
// ev: { state: 'asleep' | 'awake', start, end, name }
self.BTSleepNote = function (ev, scope) {
  const t = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?([AP])M/i, (m, a) => a.toLowerCase() + 'm');
  const dur = ms => { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? h + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') : m + 'm'; };
  const name = ev.name || 'Baby';
  const base = { tag: 'sleep', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', silent: true, renotify: false };
  if (ev.state === 'awake') return {
    title: `☀️ ${name} woke up`,
    options: Object.assign(base, {
      body: `Slept ${dur(ev.end - ev.start)} · ${t(ev.start)} – ${t(ev.end)}`, timestamp: ev.end,
      data: { state: 'awake', start: ev.start, end: ev.end, name, url: scope },
    }),
  };
  return {
    title: `😴 ${name} is asleep`,
    options: Object.assign(base, {
      // Android counts up from the timestamp in the notification's corner (5m, 1h…).
      body: `Since ${t(ev.start)} · tap to open the timer`, timestamp: ev.start, requireInteraction: true,
      actions: [{ action: 'wake', title: '☀️ Woke up' }],
      data: { state: 'asleep', start: ev.start, name, url: scope },
    }),
  };
};
