// The Golden Circle: Gumroad Ping -> pristup Edukaciji (Supabase Edge Function "gumroad", bez JWT provere).
// Gumroad šalje POST (form) na .../functions/v1/gumroad posle kupovine.
// Funkcija ne veruje telu poruke: prodaju ponovo čita preko Gumroad API-ja sa tvojim tokenom i tek onda upisuje
// ili gasi pristup. Lažna poruka zato ne može da da pristup: prodaja mora stvarno da postoji na tvom nalogu.
// Tajna u Supabase (Edge Functions > Secrets): GUMROAD_TOKEN (Gumroad access token).
// Opciono GUMROAD_PING_SECRET: ako je podešena, adresa mora da ima ?k=ta_vrednost.
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const PRODUCT_PERMALINK = 'nwidl'; // Golden Masterclass na Gumroadu (goldenboyy.gumroad.com/l/nwidl)
const text = (t: string, s = 200) => new Response(t, { status: s, headers: { 'Content-Type': 'text/plain' } });

async function getSale(id: string) {
  const token = Deno.env.get('GUMROAD_TOKEN');
  if (!token) throw new Error('GUMROAD_TOKEN nije podešen');
  const url = `https://api.gumroad.com/v2/sales/${encodeURIComponent(id)}`;
  let r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 401 || r.status === 403) r = await fetch(`${url}?access_token=${encodeURIComponent(token)}`);
  const j = await r.json().catch(() => null);
  return j && j.success ? j.sale : null;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return text('ok');
  const secret = Deno.env.get('GUMROAD_PING_SECRET');
  if (secret && new URL(req.url).searchParams.get('k') !== secret) return text('forbidden', 403);

  const form = await req.formData().catch(() => null);
  const saleId = String(form?.get('sale_id') ?? '').trim();
  if (!/^[\w=+\/-]{4,100}$/.test(saleId)) return text('bad request', 400);

  const sale = await getSale(saleId).catch((e) => { console.error(e); return null; });
  if (!sale) return text('sale not found', 404);
  // Za prvu proveru u Logs: koja polja Gumroad stvarno vraća (bez maila kupca)
  console.log('gumroad sale', saleId, Object.keys(sale).join(','));

  const permalink = String(sale.product_permalink ?? sale.permalink ?? '').split('/').pop();
  const productId = Deno.env.get('GUMROAD_PRODUCT_ID');
  const isMasterclass = permalink === PRODUCT_PERMALINK || (!!productId && sale.product_id === productId);
  if (!isMasterclass) return text('ignored: other product');

  const email = String(sale.email ?? sale.purchase_email ?? '').trim().toLowerCase();
  if (!email || !email.includes('@')) return text('no email', 422);
  const active = !(sale.refunded || sale.partially_refunded || sale.chargedback || sale.disputed);

  const { error } = await db.from('entitlements').upsert(
    { email, product: 'masterclass', sale_id: saleId, active, updated_at: new Date().toISOString() },
    { onConflict: 'email,product' });
  if (error) { console.error(error); return text('db error', 500); }
  return text(active ? 'granted' : 'revoked');
});
