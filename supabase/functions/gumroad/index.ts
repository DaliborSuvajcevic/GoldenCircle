// The Golden Circle: Gumroad Ping -> pristup Edukaciji (Supabase Edge Function "gumroad", bez JWT provere).
// Gumroad šalje POST (form) na .../functions/v1/gumroad posle kupovine i posle refunda (resource_name=refund).
// Funkcija ne veruje telu poruke: kupovinu ponovo proverava kod Gumroada i tek onda upisuje ili gasi pristup.
// Provera bez ikakve tajne: Golden Masterclass daje licencni ključ uz svaku kupovinu, a Gumroad ga potvrđuje
// javnim API-jem /v2/licenses/verify. Lažna poruka zato ne može da da pristup: ključ mora stvarno da postoji.
// Opciono: GUMROAD_TOKEN (Secrets) za proveru preko /v2/sales/:id, ako ključ izostane.
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const PRODUCT_ID = 'FJVPSn9gH-geaHMuOLEuXA=='; // Golden Masterclass (goldenboyy.gumroad.com/l/nwidl)
const PRODUCT_PERMALINK = 'nwidl';
const text = (t: string, s = 200) => new Response(t, { status: s, headers: { 'Content-Type': 'text/plain' } });

type Sale = { email?: string; purchase_email?: string; sale_id?: string; id?: string; product_id?: string; product_permalink?: string; permalink?: string;
  refunded?: boolean; partially_refunded?: boolean; chargebacked?: boolean; disputed?: boolean };

async function byLicense(key: string): Promise<Sale | null> {
  const r = await fetch('https://api.gumroad.com/v2/licenses/verify', {
    method: 'POST',
    body: new URLSearchParams({ product_id: PRODUCT_ID, license_key: key, increment_uses_count: 'false' }),
  });
  const j = await r.json().catch(() => null);
  return j && j.success && j.purchase ? j.purchase : null;
}

async function byToken(id: string): Promise<Sale | null> {
  const token = Deno.env.get('GUMROAD_TOKEN');
  if (!token) return null;
  const r = await fetch(`https://api.gumroad.com/v2/sales/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } });
  const j = await r.json().catch(() => null);
  return j && j.success ? j.sale : null;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return text('ok');
  const form = await req.formData().catch(() => null);
  const get = (k: string) => String(form?.get(k) ?? '').trim();
  const saleId = get('sale_id'), key = get('license_key');
  if (!/^[\w=+\/-]{4,100}$/.test(saleId)) return text('bad request', 400);

  let sale: Sale | null = null;
  try {
    if (key && key.length < 100) sale = await byLicense(key);
    if (!sale) sale = await byToken(saleId);
  } catch (e) { console.error(e); return text('gumroad unreachable', 503); } // 503: Gumroad ponavlja ping
  if (!sale) return text('not verified', 404);

  const sid = String(sale.sale_id ?? sale.id ?? '');
  if (sid && sid !== saleId) return text('sale mismatch', 409);
  const permalink = String(sale.product_permalink ?? sale.permalink ?? '').split('/').pop();
  if (sale.product_id && sale.product_id !== PRODUCT_ID && permalink !== PRODUCT_PERMALINK) return text('ignored: other product');

  const email = String(sale.email ?? sale.purchase_email ?? '').trim().toLowerCase();
  if (!email.includes('@')) return text('no email', 422);
  const active = !(sale.refunded || sale.partially_refunded || sale.chargebacked || sale.disputed);

  const { error } = await db.from('entitlements').upsert(
    { email, product: 'masterclass', sale_id: saleId, active, updated_at: new Date().toISOString() },
    { onConflict: 'email,product' });
  if (error) { console.error(error); return text('db error', 500); }
  console.log('edukacija', active ? 'granted' : 'revoked', saleId, get('resource_name') || 'sale', get('test') === 'true' ? 'test' : '');
  return text(active ? 'granted' : 'revoked');
});
