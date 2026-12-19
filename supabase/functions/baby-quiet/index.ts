// "Nothing logged for a while" alerts for the Baby Tracker.
// A phone turns it on in Settings → Quiet alert, with its own hours (default 4), its own daytime
// (default 7 am to 7 pm) and its time zone. Every 10 minutes a pg_cron job in the database calls
// { action: 'check' }: when nothing has been logged for that long during the phone's daytime, and no
// timer (sleep, feed) is running, the phone gets one push for that quiet stretch. Night hours are
// ignored, so the count starts again at the start of the day.
//
// Deployed with verify_jwt off. subscribe/unsubscribe need a signed-in family member's access token;
// check needs none, since it only ever sends the alert that is due, once.
//
//   { action: 'key' }                                   -> { key }  public VAPID key (shared push_keys pair)
//   { action: 'subscribe', sub, tz, hours, from, to }  -> { ok }
//   { action: 'unsubscribe', endpoint }                 -> { ok }
//   { action: 'check' }                                 -> { sent }
// Each phone belongs to its family (family_id), and each family's quiet stretch is worked out from its own entries.
// Table quiet_subs: row level security on, no policies, service role only. It holds push
// subscriptions and settings, nothing about the baby.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/, /^android\.googleapis\.com$/];
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
type SB = ReturnType<typeof createClient>;
type Row = { family_id: string | null; endpoint: string; sub: webpush.PushSubscription; tz: string; hours: number; day_from: number; day_to: number; alerted_for: number | null };

let publicKey = '';
async function setKeys(sb: SB) {
  if (publicKey) return;
  const { data } = await sb.from('push_keys').select('public_key,private_key').eq('id', 1).maybeSingle();
  if (!data) throw new Error('VAPID keys missing');
  webpush.setVapidDetails('mailto:family-apps@example.invalid', data.public_key, data.private_key);
  publicKey = data.public_key;
}
function goodSub(sub: unknown): sub is { endpoint: string; keys: { p256dh: string; auth: string } } {
  const s = sub as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) return false;
  if (typeof s.keys?.p256dh !== 'string' || typeof s.keys?.auth !== 'string' || s.keys.p256dh.length > 200 || s.keys.auth.length > 100) return false;
  try { const u = new URL(s.endpoint); return u.protocol === 'https:' && PUSH_HOSTS.some(r => r.test(u.hostname)); } catch { return false; }
}
const goodTz = (tz: unknown) => { if (typeof tz !== 'string' || tz.length > 60) return false; try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } };
const num = (v: unknown, lo: number, hi: number, d: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : d;

// The time of day in a phone's time zone: minutes since midnight, plus seconds.
function localClock(now: number, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(now).map(x => [x.type, x.value]));
  const mins = +p.hour * 60 + +p.minute;
  return { mins, sec: +p.second };
}

// The newest moment anything was logged (an entry's time, or its end for a sleep or feed),
// worked out in the database by quiet_last_logged().
async function lastLogged(sb: SB, fam: string) {
  const { data } = await sb.rpc('quiet_last_logged', { fam });
  return typeof data === 'number' ? data : Number(data) || 0;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const body = await req.json().catch(() => ({}));
  const { action } = body ?? {};
  try { await setKeys(sb); } catch (e) { return json({ error: String(e) }, 500); }

  if (action === 'check') {
    const { data: subs } = await sb.from('quiet_subs').select('*').not('family_id', 'is', null);
    if (!subs || !subs.length) return json({ sent: 0 });
    const now = Date.now();
    const families = [...new Set((subs as Row[]).map(s => s.family_id as string))];
    let sent = 0;
    for (const fam of families) {
      const doc = async (path: string) => {
        const { data } = await sb.from('tracker_docs').select('data').eq('family_id', fam).eq('path', path).maybeSingle();
        return data && data.data && typeof data.data === 'object' ? data.data as Record<string, unknown> : {};
      };
      const timers = await doc('meta/timers');
      if (Object.keys(timers).some(k => timers[k])) continue;              // a sleep or feed is running
      const last = await lastLogged(sb, fam);
      if (!last) continue;
      const prof = await doc('meta/profile');
      const name = typeof prof.name === 'string' && prof.name.trim() ? prof.name.trim().slice(0, 40) : 'Baby';
      await Promise.all((subs as Row[]).filter(s => s.family_id === fam).map(async s => {
        const { mins, sec } = localClock(now, s.tz);
        const from = s.day_from * 60, to = s.day_to * 60;
        if (mins < from || mins >= to) return;                              // night: no alerts
        const dayStart = now - ((mins - from) * 60 + sec) * 1000;            // when today's daytime began
        const since = Math.max(last, dayStart);                              // night hours don't count
        if (now - since < s.hours * 3600e3) return;
        if (s.alerted_for && s.alerted_for >= since) return;                 // already told about this stretch
        const payload = JSON.stringify({ kind: 'quiet', name, since: last, hours: s.hours });
        try {
          await webpush.sendNotification(s.sub, payload, { TTL: 30 * 60, urgency: 'normal' });
          await sb.from('quiet_subs').update({ alerted_for: since }).eq('endpoint', s.endpoint);
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await sb.from('quiet_subs').delete().eq('endpoint', s.endpoint);
        }
      }));
    }
    return json({ sent });
  }

  // Signed-in family members only from here.
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'sign in first' }, 401);
  const { data: who, error: authError } = await sb.auth.getUser(token);
  if (authError || !who?.user) return json({ error: 'sign in first' }, 401);
  const { data: member } = await sb.from('family_members').select('family_id').eq('user_id', who.user.id).maybeSingle();
  if (!member) return json({ error: 'not in a family' }, 403);
  const family = member.family_id as string;

  if (action === 'key') return json({ key: publicKey });
  if (action === 'subscribe') {
    if (!goodSub(body.sub)) return json({ error: 'bad subscription' }, 400);
    if (!goodTz(body.tz)) return json({ error: 'bad time zone' }, 400);
    const sub = { endpoint: body.sub.endpoint, keys: { p256dh: body.sub.keys.p256dh, auth: body.sub.keys.auth } };
    const day_from = Math.round(num(body.from, 0, 23, 7)), day_to = Math.round(num(body.to, 1, 24, 19));
    if (day_to <= day_from) return json({ error: 'bad hours' }, 400);
    const row = { endpoint: sub.endpoint, sub, family_id: family, tz: body.tz, hours: num(body.hours, 1, 12, 4), day_from, day_to };
    const { error } = await sb.from('quiet_subs').upsert(row);
    return error ? json({ error: error.message }, 500) : json({ ok: true });
  }
  if (action === 'unsubscribe') {
    if (typeof body.endpoint !== 'string') return json({ error: 'endpoint needed' }, 400);
    await sb.from('quiet_subs').delete().eq('endpoint', body.endpoint).eq('family_id', family);
    return json({ ok: true });
  }
  return json({ error: 'unknown action' }, 400);
});
