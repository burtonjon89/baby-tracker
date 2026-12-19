// "Kai is asleep" lock-screen notifications for the Baby Tracker.
// When either phone starts or stops the sleep timer, it calls this function, which pushes a
// notification to every phone that turned on Settings → Lock screen. The phone's service worker
// (sw.js) draws it, so the times show in the phone's own time zone.
//
// Deployed with verify_jwt off because the app's sign-in tokens come from the new Supabase keys;
// instead every call must carry a signed-in family member's access token, checked here.
//
//   { action: 'key' }                          -> { key }    public VAPID key (shared push_keys pair)
//   { action: 'subscribe', sub }               -> { ok }     keep this phone's push subscription
//   { action: 'unsubscribe', endpoint }        -> { ok }
//   { action: 'asleep', start, name }          -> { sent }   push "<name> is asleep" to the family's phones
//   { action: 'awake', start, end, name }      -> { sent }   replace it with "<name> woke up"
// Table sleep_subs (endpoint pk, sub jsonb, family_id): row level security on, no policies, service role only.
// Each phone belongs to the caller's family (family_members), and pushes only go to that family's phones.
// Nothing about the baby is stored: the name and times only pass through to the push.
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
const time = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v - Date.now()) < 7 * 864e5 ? Math.round(v) : null;

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  // Signed-in family members only.
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'sign in first' }, 401);
  const { data: who, error: authError } = await sb.auth.getUser(token);
  if (authError || !who?.user) return json({ error: 'sign in first' }, 401);

  const { data: member } = await sb.from('family_members').select('family_id').eq('user_id', who.user.id).maybeSingle();
  if (!member) return json({ error: 'not in a family' }, 403);
  const family = member.family_id as string;

  const body = await req.json().catch(() => ({}));
  const { action } = body ?? {};
  try { await setKeys(sb); } catch (e) { return json({ error: String(e) }, 500); }

  if (action === 'key') return json({ key: publicKey });

  if (action === 'subscribe') {
    if (!goodSub(body.sub)) return json({ error: 'bad subscription' }, 400);
    const sub = { endpoint: body.sub.endpoint, keys: { p256dh: body.sub.keys.p256dh, auth: body.sub.keys.auth } };
    const { error } = await sb.from('sleep_subs').upsert({ endpoint: sub.endpoint, sub, family_id: family });
    return error ? json({ error: error.message }, 500) : json({ ok: true });
  }
  if (action === 'unsubscribe') {
    if (typeof body.endpoint !== 'string') return json({ error: 'endpoint needed' }, 400);
    await sb.from('sleep_subs').delete().eq('endpoint', body.endpoint).eq('family_id', family);
    return json({ ok: true });
  }
  if (action === 'asleep' || action === 'awake') {
    const start = time(body.start), end = action === 'awake' ? time(body.end) : null;
    if (!start || (action === 'awake' && (!end || end <= start))) return json({ error: 'bad times' }, 400);
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 40) : 'Baby';
    const payload = JSON.stringify({ kind: 'sleep', state: action, start, end, name });
    // A late "asleep" is worse than none, so it expires quickly; "woke up" can wait longer.
    const opts = action === 'asleep' ? { TTL: 15 * 60, urgency: 'high' as const } : { TTL: 6 * 3600, urgency: 'high' as const };
    const { data: subs } = await sb.from('sleep_subs').select('endpoint,sub').eq('family_id', family);
    let sent = 0;
    await Promise.all((subs ?? []).map(async (s: { endpoint: string; sub: webpush.PushSubscription }) => {
      try { await webpush.sendNotification(s.sub, payload, opts); sent++; }
      catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sb.from('sleep_subs').delete().eq('endpoint', s.endpoint);
      }
    }));
    return json({ sent });
  }
  return json({ error: 'unknown action' }, 400);
});
