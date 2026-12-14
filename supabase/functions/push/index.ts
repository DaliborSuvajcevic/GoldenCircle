// The Golden Circle: slanje obaveštenja (Supabase Edge Function "push", bez JWT provere).
// a=key  vraća javni ključ (ključevi se prave sami pri prvom pozivu i čuvaju u push_state).
// a=run  šalje jutarnje (vesti) ili večernje (kraj dana) obaveštenje, najviše jednom dnevno po vrsti.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const APP = 'https://golden-circle-liard.vercel.app';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Content-Type': 'application/json' };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: cors });

async function state() {
  let { data } = await db.from('push_state').select('*').eq('id', 1).maybeSingle();
  if (!data || !data.vapid_public) {
    const k = webpush.generateVAPIDKeys();
    await db.from('push_state').upsert({ id: 1, vapid_public: k.publicKey, vapid_private: k.privateKey, sent: data?.sent || {} });
    ({ data } = await db.from('push_state').select('*').eq('id', 1).single());
  }
  return data!;
}

// Beogradsko vreme: datum, sat i dan u nedelji
function belgrade() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false, weekday: 'short' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour % 24, wd: p.weekday };
}

async function run() {
  const st = await state();
  const t = belgrade();
  let slot = '', title = '', body = '', url = APP + '/';
  if ((t.hour === 7 || t.hour === 8) && !['Sat', 'Sun'].includes(t.wd)) {
    const v = await fetch(APP + '/vesti.json?t=' + Date.now()).then((r) => r.json()).catch(() => null);
    if (!v || v.date !== t.day) return { skip: 'vesti još nisu spremne' };
    slot = 'morning'; title = 'Vesti dana su spremne'; body = 'XAU/USD i EUR/USD za danas. Pogledaj pre London sesije.'; url = APP + '/#vesti';
  } else if (t.hour === 19) {
    slot = 'evening'; title = 'Vreme je za kraj dana'; body = 'Odradi večernji pregled i završi dan.'; url = APP + '/#disciplina';
  } else return { skip: 'nije vreme za slanje', t };
  if ((st.sent || {})[slot] === t.day) return { skip: 'već poslato danas', slot };
  await db.from('push_state').update({ sent: { ...(st.sent || {}), [slot]: t.day } }).eq('id', 1);

  const { data: subs } = await db.from('push_subs').select('*').eq(slot, true);
  let list = subs || [];
  if (slot === 'evening' && list.length) {
    const { data: done } = await db.from('process_days').select('user_id, data').eq('day', t.day).in('user_id', [...new Set(list.map((s) => s.user_id))]);
    const finished = new Set((done || []).filter((r) => r.data && r.data.reviewDone).map((r) => r.user_id));
    list = list.filter((s) => !finished.has(s.user_id));
  }
  webpush.setVapidDetails(APP, st.vapid_public, st.vapid_private);
  const payload = JSON.stringify({ title, body, url, tag: 'gc-' + slot });
  let sent = 0, gone = 0;
  await Promise.all(list.map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3 * 3600 }); sent++; }
    catch (e) { const c = (e as { statusCode?: number }).statusCode; if (c === 404 || c === 410) { gone++; await db.from('push_subs').delete().eq('endpoint', s.endpoint); } }
  }));
  return { slot, sent, gone };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const a = new URL(req.url).searchParams.get('a') || (req.method === 'POST' ? (await req.json().catch(() => ({}))).a : '');
    if (a === 'key') return json({ key: (await state()).vapid_public });
    if (a === 'run') return json(await run());
    if (a === 'test') {
      // Probno obaveštenje samo za uređaj koji je upravo uključio obaveštenja (endpoint zna samo taj uređaj)
      const ep = new URL(req.url).searchParams.get('ep') || '';
      const { data: s } = await db.from('push_subs').select('*').eq('endpoint', ep).maybeSingle();
      if (!s) return json({ error: 'nema pretplate' }, 404);
      const st = await state();
      webpush.setVapidDetails(APP, st.vapid_public, st.vapid_private);
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: 'Obaveštenja su uključena', body: 'Ovako će izgledati podsetnici The Golden Circle.', url: APP + '/', tag: 'gc-test' }), { TTL: 600 });
      return json({ ok: true });
    }
    return json({ error: 'nepoznata akcija' }, 400);
  } catch (e) { return json({ error: String(e) }, 500); }
});
