'use strict';
/* THE GOLDEN CIRCLE: nalog i sinhronizacija (Supabase)
   Aplikacija i Journal i dalje rade nad localStorage (rade i bez interneta).
   Ovaj modul prijavljuje korisnika i usklađuje te ključeve sa bazom:
     process:day:YYYY-MM-DD -> process_days
     process:settings, gtj:v2 -> user_docs
     gc:v1 (ime, tema, kalkulator) -> profiles + user_docs('gc:calc')
   Pravilo: ko se poslednji menjao, taj važi. Za dane Process-a odlučuje polje updatedAt,
   a za dnevnik se trejdovi spajaju po id-u, da se ništa ne izgubi. */
window.GCSync = (() => {
  const URL = 'https://wikcdapfoqyswocfddog.supabase.co';
  const KEY = 'sb_publishable_FvA02yP2gtYvvAHbqHYsGQ_6ZzFjN4C';
  const META = 'gc:sync';
  const ok = typeof window.supabase === 'object' && window.supabase.createClient;
  const sb = ok ? window.supabase.createClient(URL, KEY, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'gc-auth'}}) : null;

  let user = null, timer = null, busy = Promise.resolve();
  const dirty = new Set(), changeFns = [], authFns = [];

  const get = k => localStorage.getItem(k);
  const parse = s => { try { return JSON.parse(s); } catch { return null; } };
  const meta = () => parse(get(META)) || {};
  const saveMeta = m => { try { localStorage.setItem(META, JSON.stringify(m)); } catch {} };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const isDay = k => /^process:day:\d{4}-\d{2}-\d{2}$/.test(k);
  const tracked = k => !!k && (isDay(k) || k === 'process:settings' || k === 'gtj:v2' || k === 'gc:v1');
  const now = () => new Date().toISOString();

  /* lokalna vrednost u obliku koji se poredi sa bazom */
  const localVal = k => {
    const v = parse(get(k));
    if (v == null) return null;
    if (k === 'gc:v1') return {name: String(v.name || ''), theme: v.theme === 'light' ? 'light' : 'dark', calc: v.calc && typeof v.calc === 'object' ? v.calc : {}};
    return v;
  };
  const setLocal = (k, v) => {
    if (v == null) { localStorage.removeItem(k); return; }
    if (k === 'gc:v1') { const cur = parse(get(k)) || {}; v = {...cur, name: v.name || cur.name || '', theme: v.theme || cur.theme || 'dark', calc: v.calc || cur.calc || {}}; }
    localStorage.setItem(k, JSON.stringify(v));
  };
  const h = v => v == null ? null : hash(JSON.stringify(v));

  /* zahtevi prema bazi */
  const must = r => { if (r.error) throw r.error; return r.data; };
  const pullAll = async () => {
    const [p, days, docs] = await Promise.all([
      sb.from('profiles').select('name,theme,updated_at').eq('id', user.id).maybeSingle(),
      sb.from('process_days').select('day,data,updated_at'),
      sb.from('user_docs').select('key,data,updated_at')
    ]);
    const prof = must(p), d = must(days), o = must(docs);
    const remote = new Map();
    d.forEach(r => remote.set('process:day:' + r.day, {v: r.data, t: r.updated_at}));
    const calc = o.find(r => r.key === 'gc:calc');
    o.filter(r => r.key !== 'gc:calc').forEach(r => remote.set(r.key, {v: r.data, t: r.updated_at}));
    if (prof) remote.set('gc:v1', {v: {name: prof.name, theme: prof.theme, calc: calc ? calc.data : {}}, t: prof.updated_at + '|' + (calc ? calc.updated_at : '')});
    return remote;
  };
  const push = async (k, v) => {
    const t = now();
    if (k === 'gc:v1') {
      const a = must(await sb.from('profiles').upsert({id: user.id, name: v.name.slice(0, 40), theme: v.theme, updated_at: t}).select('updated_at').single());
      const b = must(await sb.from('user_docs').upsert({user_id: user.id, key: 'gc:calc', data: v.calc, updated_at: t}).select('updated_at').single());
      return a.updated_at + '|' + b.updated_at;
    }
    if (isDay(k)) {
      const day = k.slice(12);
      if (v == null) { must(await sb.from('process_days').delete().eq('user_id', user.id).eq('day', day)); return null; }
      return must(await sb.from('process_days').upsert({user_id: user.id, day, data: v, updated_at: t}).select('updated_at').single()).updated_at;
    }
    if (v == null) { must(await sb.from('user_docs').delete().eq('user_id', user.id).eq('key', k)); return null; }
    return must(await sb.from('user_docs').upsert({user_id: user.id, key: k, data: v, updated_at: t}).select('updated_at').single()).updated_at;
  };

  /* kad su se menjali i telefon i baza */
  const resolve = (k, L, R) => {
    if (L == null) return R;
    if (R == null) return L;
    if (isDay(k)) return String(L.updatedAt || '') >= String(R.updatedAt || '') ? L : R;
    if (k === 'gtj:v2' && Array.isArray(L.trades) && Array.isArray(R.trades)) {
      const byId = new Map();
      [...R.trades, ...L.trades].forEach((t, i) => byId.set(t && t.id ? t.id : 'x' + i + Math.random(), t));
      return {...R, ...L, trades: [...byId.values()]};
    }
    if (k === 'gc:v1') return {name: R.name || L.name, theme: L.theme || R.theme, calc: L.calc || R.calc};
    return R;
  };

  /* puna sinhronizacija: posle prijave, pri povratku u aplikaciju i periodično */
  const syncAll = () => (busy = busy.then(async () => {
    if (!user) return false;
    const remote = await pullAll(), m = meta();
    const keys = new Set([...remote.keys(), ...Object.keys(localStorage).filter(tracked)]);
    let changed = false;
    for (const k of keys) {
      const L = localVal(k), R = remote.get(k) || null, M = m[k];
      const lh = h(L);
      const lChanged = M ? lh !== M.h : L != null;
      const rChanged = M ? (R ? R.t !== M.t : M.t != null) : R != null;
      if (!lChanged && !rChanged) continue;
      if (lChanged && !rChanged) {
        const t = await push(k, L);
        m[k] = {h: lh, t};
      } else if (!lChanged && rChanged) {
        setLocal(k, R ? R.v : null); changed = true;
        m[k] = {h: h(R ? localVal(k) : null), t: R ? R.t : null};
      } else {
        const win = resolve(k, L, R ? R.v : null);
        if (k === 'gc:v1' || JSON.stringify(win) !== JSON.stringify(L)) { setLocal(k, win); changed = true; }
        const fin = localVal(k);
        const t = JSON.stringify(fin) === JSON.stringify(R ? R.v : null) ? R.t : await push(k, fin);
        m[k] = {h: h(fin), t};
      }
      saveMeta(m);
    }
    if (changed) changeFns.forEach(f => f());
    return changed;
  }).catch(e => { console.warn('GCSync', e); return false; }));

  /* slanje izmena koje su napravljene na ovom uređaju */
  const flush = () => (busy = busy.then(async () => {
    if (!user || !dirty.size) return;
    const m = meta();
    for (const k of [...dirty]) {
      const L = localVal(k);
      try { m[k] = {h: h(L), t: await push(k, L)}; dirty.delete(k); saveMeta(m); }
      catch (e) { console.warn('GCSync', e); break; }
    }
  }));
  const mark = k => { if (!tracked(k) || !user) return; dirty.add(k); clearTimeout(timer); timer = setTimeout(flush, 1200); };

  window.addEventListener('storage', e => mark(e.key));
  window.addEventListener('online', () => { flush(); syncAll(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else syncAll(); });
  setInterval(() => { if (!document.hidden) syncAll(); }, 120000);

  /* prevod poruka iz Supabase-a */
  const msg = e => {
    const s = String(e && (e.message || e.error_description || e) || '');
    if (/invalid login/i.test(s)) return 'Pogrešan mail ili lozinka.';
    if (/not confirmed/i.test(s)) return 'Mail još nije potvrđen. Otvori link koji smo ti poslali.';
    if (/already registered|already been registered|exists/i.test(s)) return 'Nalog sa ovim mailom već postoji. Prijavi se.';
    if (/password/i.test(s) && /(6|8|characters|weak|short)/i.test(s)) return 'Lozinka mora imati najmanje 8 znakova.';
    if (/rate limit|too many|seconds/i.test(s)) return 'Previše pokušaja. Sačekaj minut pa probaj ponovo.';
    if (/valid email|invalid email|unable to validate email/i.test(s)) return 'Upiši ispravan mail.';
    if (/fetch|network|failed to/i.test(s)) return 'Nema veze sa serverom. Proveri internet.';
    return 'Nešto nije u redu. Pokušaj ponovo.';
  };
  const back = () => location.origin + location.pathname;
  const call = async p => { const r = await p; if (r.error) throw new Error(msg(r.error)); return r.data; };

  return {
    ready: !!sb,
    get user() { return user; },
    onChange: f => changeFns.push(f),
    onAuth: f => authFns.push(f),
    mark, flush, syncAll,
    async init() {
      if (!sb) return {user: null};
      const {data} = await sb.auth.getSession();
      user = data.session ? data.session.user : null;
      sb.auth.onAuthStateChange((ev, s) => { user = s ? s.user : null; authFns.forEach(f => f(ev)); });
      return {user};
    },
    /* obaveštenja: pretplata ovog uređaja */
    pushGet: async endpoint => sb && user ? (await sb.from('push_subs').select('morning, evening').eq('endpoint', endpoint).maybeSingle()).data : null,
    pushSave: (sub, prefs) => call(sb.from('push_subs').upsert({endpoint: sub.endpoint, user_id: user.id, p256dh: sub.keys.p256dh, auth: sub.keys.auth, ...prefs})),
    pushDelete: endpoint => call(sb.from('push_subs').delete().eq('endpoint', endpoint)),
    /* Edukacija: da li nalog ima pristup (red u entitlements po mailu) i sadržaj zaključane lekcije */
    eduAccess: async () => {
      if (!sb || !user) return false;
      const {data, error} = await sb.from('entitlements').select('product').eq('product', 'masterclass').eq('active', true).limit(1);
      return !error && !!(data && data.length);
    },
    eduLesson: id => call(sb.from('edu_lessons').select('html').eq('id', id).single()).then(d => d.html),
    /* Snake: nedeljna TOP 5 lista */
    snakeTop: speed => sb && user ? call(sb.rpc('snake_top', {p_speed: speed})) : Promise.resolve(null),
    snakeSubmit: (speed, score) => sb && user ? call(sb.rpc('snake_submit', {p_speed: speed, p_score: score})) : Promise.resolve(null),
    signIn: (email, password) => call(sb.auth.signInWithPassword({email, password})),
    signUp: (email, password, name) => call(sb.auth.signUp({email, password, options: {data: {name}, emailRedirectTo: back()}})),
    reset: email => call(sb.auth.resetPasswordForEmail(email, {redirectTo: back()})),
    newPassword: password => call(sb.auth.updateUser({password})),
    async signOut() {
      clearTimeout(timer);
      await flush().catch(() => {});
      await sb.auth.signOut().catch(() => {});
      user = null;
      /* podaci ostaju u bazi; sa ovog uređaja se brišu da ih sledeća osoba ne vidi */
      Object.keys(localStorage).filter(k => tracked(k) || k === META).forEach(k => localStorage.removeItem(k));
    }
  };
})();
