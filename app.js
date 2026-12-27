let mindTab = 0; // izabrani deo Mindset stranice na telefonu
let menuSub = '', discTab = 0, calOff = 0, histDay = '', reviewOpen = false; // Disciplina na telefonu
'use strict';
/* THE GOLDEN CIRCLE app
   Sopstveni podaci: localStorage "gc:v1" (ime, tema, poslednji unos kalkulatora).
   Čita i piše PROCESS podatke ("process:day:YYYY-MM-DD", "process:settings") u istom formatu kao Process.
   Samo čita Golden Trading Journal ("gtj:v2"). Ništa se ne šalje na server. */
{
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = (n, d = 0) => Number(n).toLocaleString('sr-Latn-RS', {minimumFractionDigits: d, maximumFractionDigits: d});
/* Alati sa iste adrese: na GitHub Pages su to stvarne putanje, na Vercelu ih vercel.json prosleđuje (ista adresa = isti podaci u pregledaču). */
const LINKS = {
  journal: '/Golden-trading-journal/',
  snake: '/snake/',
  card: '/digital-card/',
  instagram: 'https://www.instagram.com/onegoldenboyy/',
  discord: 'https://discord.gg/uK7sNY3RsX',
  starter: 'https://goldenboyy.gumroad.com/l/xvexk',
  masterclass: 'https://goldenboyy.gumroad.com/l/nwidl',
  clarity: 'https://goldenboyy.gumroad.com/l/wfoepq'
};
/* Golden Circle set ikonica: 24px mreža, linija 1.6, zaobljeni krajevi (icons/set/*.svg) */
const ICONS = {"pocetna": "<path d=\"M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-4.5a2.5 2.5 0 0 0-5 0V20H5a1 1 0 0 1-1-1z\"/>", "disciplina": "<rect x=\"4\" y=\"5.5\" width=\"16\" height=\"14.5\" rx=\"2\"/><path d=\"M8.5 3.5v4M15.5 3.5v4M4 10h16M9.5 15l1.8 1.8 3.4-3.6\"/>", "trading": "<path d=\"M6.5 6v3M6.5 16v3M12 3v2M12 12v4M17.5 7.5v2.5M17.5 14v3.5\"/><rect x=\"5\" y=\"9\" width=\"3\" height=\"7\" rx=\".8\"/><rect x=\"10.5\" y=\"5\" width=\"3\" height=\"7\" rx=\".8\"/><rect x=\"16\" y=\"10\" width=\"3\" height=\"4\" rx=\".8\"/>", "biznis": "<rect x=\"3.5\" y=\"7.5\" width=\"17\" height=\"12\" rx=\"2\"/><path d=\"M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17M12 11.5v2\"/>", "krug": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/>", "vesti": "<path d=\"M17 18V6a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.5h-3\"/><path d=\"M7.5 9h6M7.5 12.5h6M7.5 16h3.5\"/>", "mindset": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M15 9l-1.8 4.2L9 15l1.8-4.2z\"/>", "masterclass": "<path d=\"M2.5 9.5 12 5l9.5 4.5L12 14z\"/><path d=\"M6.5 11.5V16c0 1.3 2.5 2.8 5.5 2.8s5.5-1.5 5.5-2.8v-4.5M21.5 9.5v5\"/>", "kalkulator": "<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\"/><rect x=\"8\" y=\"6\" width=\"8\" height=\"3.5\" rx=\".5\"/><path d=\"M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01\"/>", "meni": "<path d=\"M4 7h16M4 12h16M4 17h10\"/>"};
const ico = k => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${ICONS[k]}</svg>`;
const CHEV = '<svg class="chev" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
const CHECK = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';

/* ---------- storage ---------- */
const read = (k, fb = null) => { try { const v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch { return fb; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); if (window.GCSync) GCSync.mark(k); return true; } catch { toast('Čuvanje nije uspelo'); return false; } };
const GC = 'gc:v1';
const gc = Object.assign({theme: 'dark', beta: 0, calc: {}, name: ''}, read(GC, {}));
const cleanName = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40);
const saveGc = () => write(GC, gc);

/* ---------- datumi (lokalno vreme uređaja) ---------- */
const dkey = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDays = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return dkey(d); };
const today = () => dkey(new Date());

/* ---------- DISCIPLINA (zadaci, pregled i ocena dana; podaci pod ključem process:) ---------- */
const P = 'process:';
const DEF_SET = {minDay: 70, template: [{name:'Trading analiza',cat:'Trading'},{name:'Journal',cat:'Trading'},{name:'Backtesting',cat:'Trading'},{name:'Trening',cat:'Zdravlje'},{name:'Rad na projektu',cat:'Rad'},{name:'Čitanje / edukacija',cat:'Učenje'}]};
const Q = [['good','Šta sam danas uradio dobro?'],['better','Šta sam mogao bolje?'],['learned','Šta sam danas naučio?'],['distract','Šta mi je odvlačilo pažnju?'],['next','Koji je jedan konkretan korak za sutra?']];
const EMPTY_REVIEW = {good:'',better:'',learned:'',distract:'',next:''};
const pSettings = () => { const s = read(P + 'settings'); return s && Array.isArray(s.template) ? {minDay: Math.min(100, Math.max(1, +s.minDay || 70)), template: s.template.filter(t => t && typeof t.name === 'string')} : structuredClone(DEF_SET); };
const pSettingsRaw = () => { const s = read(P + 'settings') || {}; return {minDay: Math.min(100, Math.max(1, +s.minDay || 70)), template: Array.isArray(s.template) ? s.template.filter(t => t && typeof t.name === 'string') : []}; };
const pDay = k => { const d = read(P + 'day:' + k); if (d && Array.isArray(d.tasks)) { d.review = {...EMPTY_REVIEW, ...d.review}; return d; } return null; };
/* Novi dan počinje bez zadataka: korisnik sam dodaje svoje. */
const pNew = k => ({tasks: ((read(P + 'settings') || {}).template || []).filter(t => t && typeof t.name === 'string' && t.name.trim()).map((t, i) => ({id: k + i, name: t.name, cat: t.cat || '', prio: 2, status: 'todo', dur: '', note: ''})), review: {...EMPTY_REVIEW}, mood: 0, energy: 0, discipline: 0, focus: 0, skipped: false, score: 0, createdAt: new Date().toISOString(), updatedAt: ''});
const doneN = d => d.tasks.filter(t => t.status === 'done').length;
const pct = d => d.tasks.length ? doneN(d) / d.tasks.length * 100 : 0;
const rv = d => Object.values(d.review).filter(v => String(v).trim()).length;
const okDay = (k, min) => { const d = pDay(k); return !!d && !d.skipped && pct(d) >= min; };
const pScore = (d, k) => { const min = pSettings().minDay; let w = 0; for (let i = 0; i < 7; i++) if (okDay(addDays(k, -i), min)) w++; return Math.round(pct(d) * .5 + d.discipline * 2 + d.focus + rv(d) * 2 + w / 7 * 10); };
const pSave = (k, d) => { d.updatedAt = new Date().toISOString(); d.score = pScore(d, k); return write(P + 'day:' + k, d); };
const streak = () => { const min = pSettings().minDay; let k = okDay(today(), min) ? today() : addDays(today(), -1), n = 0; while (okDay(k, min) && n < 3650) { n++; k = addDays(k, -1); } return n; };
const week = () => { const a = []; for (let i = 0; i < 7; i++) { const d = pDay(addDays(today(), -i)); if (d && !d.skipped) a.push(pct(d)); } return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null; };

/* ---------- GOLDEN TRADING JOURNAL (samo čitanje, "gtj:v2") ---------- */
const rMul = (e, s, p, dir) => { const r = Math.abs(e - s); if (!r) return 0; return (dir === 'Long' ? p - e : e - p) / r; };
const realR = t => t.result === 'BE' ? 0 : t.exitPrice != null ? rMul(t.entry, t.stopLoss, t.exitPrice, t.direction) : t.result === 'Win' ? rMul(t.entry, t.stopLoss, t.takeProfit, t.direction) : -1;
const journal = () => {
  const doc = read('gtj:v2');
  if (!doc || !Array.isArray(doc.trades)) return null;
  const s = doc.settings || {};
  const trades = doc.trades.filter(t => t && typeof t.date === 'string');
  const pnl = t => (Number(realR(t)) || 0) * (Number(t.riskAmount) || 0);
  const tt = trades.filter(t => t.date.slice(0, 10) === today());
  const start = Number(doc.startingBalance);
  return {
    started: Number.isFinite(start) && doc.startingBalance !== null,
    balance: Number.isFinite(start) ? start + trades.reduce((a, t) => a + pnl(t), 0) : null,
    todayCount: tt.length,
    todayRisk: tt.reduce((a, t) => a + (Number(t.riskPercent) || 0), 0),
    todayPnl: tt.reduce((a, t) => a + pnl(t), 0),
    maxTrades: Number(s.maxTradesPerDay) || 5,
    maxLoss: Number(s.maxDailyLossPercent) || 5,
    last: [...trades].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
  };
};

/* ---------- sesije, vreme Srbije ---------- */
const SESS = [{name: 'London', from: 9 * 60, to: 12 * 60}, {name: 'New York', from: 15 * 60, to: 18 * 60}];
const belgrade = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Belgrade', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date()).map(x => [x.type, x.value]));
  return {day: p.weekday, min: +p.hour * 60 + +p.minute};
};
const dur = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const sessions = () => {
  const {day, min} = belgrade();
  const weekend = day === 'Sat' || day === 'Sun';
  const noTrade = weekend ? 'Vikend: tržište je zatvoreno.' : '';
  const list = SESS.map(s => {
    const on = !noTrade && min >= s.from && min < s.to;
    const state = noTrade ? 'Bez trgovanja' : on ? `Aktivna · još ${dur(s.to - min)}` : min < s.from ? `Počinje za ${dur(s.from - min)}` : 'Završena';
    return {...s, on, state, range: `${hm(s.from)}–${hm(s.to)}`};
  });
  return {noTrade, list, active: list.find(s => s.on), next: list.find(s => !noTrade && min < s.from)};
};

/* ---------- kalkulator (XAU/USD, isto kao Gold Risk Calculator) ---------- */
const PIP_VALUE_PER_LOT = 100 * 0.10; // 100 oz × 0,10 $ = 10 $ po pipu po lotu
const calc = (bal, riskPct, sl) => {
  if (!(bal > 0) || !(riskPct > 0) || !(sl > 0)) return null;
  const target = bal * riskPct / 100;
  const lots = Math.floor(target / (sl * PIP_VALUE_PER_LOT) / 0.01 + 1e-9) * 0.01;
  const risk = lots * sl * PIP_VALUE_PER_LOT;
  return {target, lots, risk, tp: risk * 3};
};

/* ---------- sadržaj ---------- */
const STANDARDS = ['Disciplina pre motivacije.', 'Doslednost pre trenutnog entuzijazma.', 'Standardi pre izgovora.', 'Izvršenje pre beskrajnog planiranja.', 'Dugoročno razmišljanje pre brzog zadovoljstva.', 'Lična odgovornost, bez izgovora.'];
/* iz materijala „Disciplina pre motivacije“, The Golden Circle */
const THOUGHTS = ['Motivacija dolazi i odlazi. Disciplina ostaje.', 'Odlaganje je obećanje koje sebi dajemo da se danas osećamo bolje.', 'Kada prestaneš da kriviš druge, počinješ da rasteš.', 'Nije važno šta radiš jednom. Važno je šta radiš svakog dana.', 'Ljudi ne propadaju zbog manjka prilika. Propadaju zbog manjka fokusa.', 'Bolje platiti lekciju nego zanimaciju.', 'Znanje bez akcije nema vrednost.', 'Život se menja kada primeniš ono što već znaš.', 'Mali koraci, veliki rezultati.', 'Problem nikad nije dan u nedelji. Problem je odluka koju izbegavamo.', 'Veliki rezultati zahtevaju vreme.', 'Greške, gubici i padovi su deo procesa.'];
const dayOfYear = () => { const n = new Date(); return Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 864e5); };
/* Masterclass ponuda bez roka (od 20.12.2026): prvih 10 kupaca 150 € uz kod PRVIH10, posle toga 250 € */
const CAMPAIGN = {spots: 10};
const DM = 'https://ig.me/m/onegoldenboyy';
const OFFERS = [
  {id: 'beta', name: 'Masterclass + mentorstvo', price: '150 €', old: '', when: 'Samo za prvih 10 kupaca, uz kod PRVIH10', tag: 'PRVIH 10', code: 'PRVIH10', url: 'https://goldenboyy.gumroad.com/l/nwidl/PRVIH10', cta: 'Kupi za 150 €',
   inc: ['Golden Masterclass, kompletna trading strategija', 'Mesec dana mentorstva, 3 puta nedeljno po 1 sat', 'Edukacija u aplikaciji: 9 interaktivnih lekcija', 'Samo 10 mesta']},
  {id: 'main', name: 'Masterclass + mentorstvo', price: '250 €', old: '', when: 'Cena za sve kupce posle prvih 10', tag: 'REDOVNA CENA', url: 'https://goldenboyy.gumroad.com/l/nwidl', cta: 'Kupi za 250 €',
   inc: ['Golden Masterclass, kompletna trading strategija', 'Mesec dana mentorstva, 3 puta nedeljno po 1 sat', 'Edukacija u aplikaciji: 9 interaktivnih lekcija']}
];
const offerOpen = () => true;
const campaign = () => ({spots: CAMPAIGN.spots});

/* ---------- delovi UI ---------- */
const top = (title, extra = '') => `<header class="top">
  <a class="brand" href="#pocetna"><img src="crown.png" alt="The Golden Circle kruna">${title ? '' : 'THE GOLDEN CIRCLE'}</a>
  ${title ? `<span class="eyebrow">${title}</span>` : ''}
  <div class="top-act">${extra}<a class="round" href="#meni" aria-label="Otvori meni"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.meni}</svg></a></div>
</header>`;

/* ---------- alati (padajući meni u Trading zaglavlju) ----------
   Linkovi su preuzeti doslovno iz Discord kanala basic-links. */
const TOOLS = [
  {name: 'MetaTrader 5', desc: 'Otvaranje i zatvaranje pozicija', links: [
    ['iOS', 'https://apps.apple.com/rs/app/metatrader-5/id413251709?l=hr'],
    ['Android', 'https://play.google.com/store/apps/details?id=net.metaquotes.metatrader5']]},
  {name: 'QuoMarkets', desc: 'Broker: nalog, depozit, povezivanje sa MT5', partner: true, links: [
    ['Otvori', 'https://my.quomarkets.com/register?regnew=019612ad-1323-7325-9a08-b7f60e744be4']]},
  {name: 'TradingView', desc: 'Tehnička analiza, linije i zone', partner: true, links: [
    ['Otvori', 'https://www.tradingview.com/pricing/?share_your_love=daca22']]},
  {name: 'Forex Factory', desc: 'Kalendar vesti: NFP, CPI, FOMC', links: [
    ['Otvori', 'https://www.forexfactory.com/calendar']]},
  {name: 'Binance', desc: 'Kripto, povlačenje kapitala', partner: true, links: [
    ['Otvori', 'https://web3.binance.com/m/referral?ref=E291JAIO']]}
];
const EXT = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
let toolsOpen = false;
const toolsBtn = () => `<button type="button" class="round gold tools-btn${toolsOpen ? ' on' : ''}" data-tools aria-expanded="${toolsOpen}" aria-controls="tools" aria-label="${toolsOpen ? 'Zatvori alate' : 'Otvori alate'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/></svg></button>`;
const toolsPanel = () => `<div class="tools-bg" data-tools-close></div>
  <section class="tools-panel" role="dialog" aria-modal="true" aria-label="Alati">
    <div class="row"><span class="eyebrow gold">ALATI</span><button type="button" class="tools-x" data-tools-close aria-label="Zatvori alate"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    ${TOOLS.map(t => `<div class="tool">
      <span class="t"><b>${esc(t.name)}${t.partner ? '<span class="ptag">partner</span>' : ''}</b><small>${esc(t.desc)}</small></span>
      <span class="tl">${t.links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(t.name)}${t.links.length > 1 ? ' ' + esc(l) : ''}">${t.links.length > 1 ? esc(l) : ''}${EXT}</a>`).join('')}</span>
    </div>`).join('')}
    <p class="muted tools-note">Partner: preporuka preko partnerskog linka.</p>
  </section>`;
const setTools = (open, focusBtn) => {
  toolsOpen = open;
  let box = document.getElementById('tools');
  if (!box) { box = document.createElement('div'); box.id = 'tools'; document.body.appendChild(box); }
  box.innerHTML = open ? toolsPanel() : '';
  document.body.classList.toggle('tools-open', open);
  const b = view.querySelector('[data-tools]');
  if (b) { b.outerHTML = toolsBtn(); }
  if (open) box.querySelector('.tools-panel a')?.focus();
  else if (focusBtn) view.querySelector('[data-tools]')?.focus();
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-tools]')) setTools(!toolsOpen, false);
  else if (e.target.closest('[data-tools-close]')) setTools(false, true);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && toolsOpen) setTools(false, true); });

const taskList = (d) => {
  const firstTodo = d.tasks.findIndex(t => t.status === 'todo');
  if (!d.tasks.length) return '<p class="empty">Nema zadataka. Dodaj ono što danas moraš da završiš.</p>';
  return d.tasks.map((t, i) => {
    const cls = t.status === 'done' ? 'done' : t.status === 'skip' ? 'skip' : i === firstTodo ? 'next' : '';
    const meta = t.status === 'skip' ? 'Preskočen' : i === firstTodo ? `Sledeći${t.cat ? ' · ' + esc(t.cat) : ''}` : esc(t.cat || '');
    return `<div class="task ${cls}">
      <button class="chk" data-a="toggle" data-i="${i}" aria-pressed="${t.status === 'done'}" aria-label="${t.status === 'done' ? 'Vrati zadatak' : 'Završi zadatak'}: ${esc(t.name)}">${CHECK}</button>
      <span class="t"><b>${esc(t.name)}</b>${meta ? `<small>${meta}</small>` : ''}</span>
      <button class="del" data-a="del" data-i="${i}" aria-label="Obriši zadatak: ${esc(t.name)}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>`;
  }).join('');
};

/* korak za danas, iz jučerašnjeg večernjeg pregleda */
const stepFromYesterday = () => {
  const y = addDays(today(), -1), yd = pDay(y);
  const step = yd && String(yd.review.next || '').trim();
  if (!step || gc.stepDismissed === y) return null;
  const t = pDay(today());
  if (t && t.tasks.some(x => x.name.trim().toLowerCase() === step.slice(0, 120).toLowerCase())) return null;
  return step;
};
const stepCard = () => {
  const s = stepFromYesterday();
  if (!s) return '';
  return `<section class="card hi" aria-label="Korak od juče">
    <div class="row"><span class="eyebrow">KORAK OD JUČE</span>
      <button class="del" data-a="step-dismiss" aria-label="Sakrij korak od juče" style="margin:-10px -10px -10px 0"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p class="quote" style="font-size:19px">${esc(s)}</p>
    <button class="btn" data-a="step-add">Dodaj kao zadatak</button>
  </section>`;
};

/* drugi alati sa iste adrese, otvoreni unutar aplikacije */
const embed = (label, url, back, title) => `<div class="embed-top"><a class="round" href="#${back}" aria-label="Nazad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
    <span class="eyebrow">${label}</span><img src="crown.png" alt="The Golden Circle kruna" style="width:30px;height:30px;object-fit:contain"></div>
  <iframe class="embed" src="${url}" title="${title}" loading="eager"></iframe>`;
const EMBEDS = Object.assign(Object.create(null), {dnevnik: 'trading', kartica: 'krug', snake: 'krug'});

/* ---------- EDUKACIJA (Golden Masterclass lekcije) ----------
   Lekcije 1 i 2 su javne (edukacija/N.html). Lekcije 3 do 9 su u bazi (edu_lessons) i baza ih daje
   samo nalogu čiji mail ima aktivan pristup (entitlements, upisuje ga Gumroad funkcija posle kupovine).
   Lekcija se prikazuje u iframe-u sa sandbox="allow-scripts", bez pristupa podacima aplikacije. */
const EDU = [
  ['Svećica', 'Telo, fitilji i likvidnost'],
  ['Trend i struktura', 'HH, HL, LL, LH i range, sa vežbom'],
  ['Formacije svećica', 'Engulfing, morning i evening star'],
  ['Osnovni pojmovi', 'BOS, CHoCH, likvidnost i FVG'],
  ['Potvrda promene BOS', 'Od pada do ulaza iz zone 85%'],
  ['Order Block i likvidnost', 'Uzimanje likvidnosti i ulaz u OB'],
  ['Timeframe pravilo', 'Koliko svećica ima u kom TF-u'],
  ['Rizik i veličina lota', 'Kalkulator rizika, lota i RR'],
  ['Potvrde pre ulaska', 'Ceo setup korak po korak, sa vežbom']];
const EDU_FREE = 2;
for (let i = 1; i <= EDU.length; i++) EMBEDS['l' + i] = 'trading';
const edu = {access: null, busy: false, cache: Object.create(null)};
const eduCheck = () => {
  if (edu.access !== null || edu.busy) return;
  edu.busy = true;
  GCSync.eduAccess().catch(() => false).then(a => { edu.access = !!a; edu.busy = false; if (current === 'edukacija' || /^l\d$/.test(current)) render(true); });
};
const eduCard = () => `<a class="card offer-card slim" href="#edukacija" aria-label="Edukacija, Golden Masterclass lekcije">
      <span style="min-width:0"><span class="eyebrow">${ico('masterclass')}EDUKACIJA</span>
      <span class="serif" style="font-size:19px;display:block;margin-top:4px">${EDU.length} interaktivnih lekcija</span>
      <span class="muted" style="font-size:13px">Svećice, struktura, BOS, OB, rizik</span></span>
      ${CHEV}
    </a>`;
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>';
const eduTop = (n) => isDesk() ? eduBar(n) : `<div class="embed-top"><a class="round" href="#edukacija" aria-label="Nazad na Edukaciju"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
    <span class="eyebrow">LEKCIJA ${n} OD ${EDU.length}</span><img src="crown.png" alt="The Golden Circle kruna" style="width:30px;height:30px;object-fit:contain"></div>`;
const eduBar = n => `<div class="dlbar"><a class="dkb" href="#edukacija">‹ Sve lekcije</a><span class="dlnum">${EDU[n - 1][1]}</span><span class="dsp"></span>
  ${n > 1 ? `<a class="dkb" href="#l${n - 1}">‹ ${n - 1}. ${EDU[n - 2][0]}</a>` : ''}${n < EDU.length ? `<a class="dkb gold" href="#l${n + 1}">${n + 1}. ${EDU[n][0]} ›</a>` : ''}</div>`;
const eduLesson = n => {
  const t = EDU[n - 1][0];
  if (n <= EDU_FREE) return eduTop(n) + (isDesk() ? `<iframe class="embed" sandbox="allow-scripts" data-edu="${n}" title="Lekcija ${n}: ${t}"></iframe>` : `<iframe class="embed" sandbox="allow-scripts" src="edukacija/${n}.html?v=3" title="Lekcija ${n}: ${t}"></iframe>`);
  eduCheck();
  if (edu.access === null) return eduTop(n) + '<div class="edu-lock"><p class="muted">Proveravam pristup…</p></div>';
  if (!edu.access) return eduTop(n) + `<div class="edu-lock">${LOCK}<h2 class="serif">${esc(t)}</h2>
      <p class="muted">Ova lekcija je deo Golden Masterclassa. Lekcije 1 i 2 su besplatne.</p>
      <a class="btn" href="#masterclass">Pogledaj Masterclass</a>
      <p class="muted" style="font-size:12px">Već si kupio? Prijavi se u aplikaciju istim mailom koji si koristio na Gumroadu.</p></div>`;
  return eduTop(n) + `<iframe class="embed" sandbox="allow-scripts" data-edu="${n}" title="Lekcija ${n}: ${esc(t)}"></iframe>`;
};
const EDU_DESK = `<style>@media (min-width:900px){
main{max-width:1160px!important;padding:20px 30px 8px!important}
main>.eyebrow,main>h2:first-of-type{display:none}
.lead{max-width:780px;margin-bottom:12px!important}
.card:has(>svg){display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);column-gap:22px;align-items:start}
.card:has(>svg)>*{grid-column:2}
.card:has(>svg)>svg{grid-column:1;grid-row:1/span 30;max-height:calc(100vh - 330px);width:100%}
.card:has(>svg)>.row:first-of-type,.card:has(>svg)>.stats{margin-top:0}
.note{margin-top:6px!important}
main>div:has(>.card>svg){display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:14px;align-items:start}
main>div:has(>.card>svg)>.card{margin:0}
main>div:has(>.card>svg)>.card:only-child{grid-column:1/-1}
main>div:has(>.card>svg)>.card:not(:only-child):has(>svg){display:block}
main>div:has(>.card>svg)>.card:not(:only-child)>svg{max-height:calc(100vh - 380px)}
}</style>`;
const eduDesk = h => isDesk() ? String(h).replace(/<\/head>/i, EDU_DESK + '</head>') : h;
const eduFill = () => {
  const fr = view.querySelector('iframe[data-edu]'); if (!fr) return;
  const n = +fr.dataset.edu;
  const put = h => { if (fr.isConnected) fr.srcdoc = eduDesk(h); };
  if (edu.cache[n]) return put(edu.cache[n]);
  const load = n <= EDU_FREE ? fetch(`edukacija/${n}.html?v=3`).then(r => { if (!r.ok) throw 0; return r.text(); }) : GCSync.eduLesson(n);
  load.then(h => { edu.cache[n] = h; put(h); })
    .catch(() => { if (fr.isConnected) fr.outerHTML = '<div class="edu-lock"><p class="muted">Lekcija trenutno ne može da se učita. Proveri internet i pokušaj ponovo.</p></div>'; });
};



/* ---------- vokativ (pravilo brenda: ime u obraćanju uvek u vokativu) ---------- */
const KEEP_A = ['ana','anja','sanja','tanja','lena','ena','nina','tina','ina','ema','sara','lara','mia','lea','iva','eva','una','ida','nika','mila','jana','dina','kaja','luka','saša','maša','daša'];
const vocative = name => {
  const w = String(name).trim().split(/\s+/)[0] || '';
  const l = w.toLocaleLowerCase('sr-Latn');
  if (!l || /[^a-zčćšžđ]/.test(l.replace(/dž|lj|nj/g, ''))) return w;
  const keep = (cut, add) => w.slice(0, w.length - cut) + add;
  const syl = (l.match(/[aeiou]/g) || []).length;
  if (l.endsWith('ica')) return keep(1, 'e');                       // Milica → Milice
  if (l.endsWith('a')) return syl === 2 && !KEEP_A.includes(l) ? keep(1, 'o') : w; // Dača → Dačo
  if (/[eiou]$/.test(l)) return w;                                  // Marko, Đorđe
  if (/(t|d)ar$/.test(l) && syl >= 2) return keep(2, 're');     // Petar → Petre
  if (/(k|c)$/.test(l)) return keep(1, 'če');                       // Vuk → Vuče
  if (l.endsWith('g')) return keep(1, 'že');
  if (l.endsWith('h')) return keep(1, 'še');
  if (/(ć|đ|j|lj|nj|dž)$/.test(l)) return w + 'u';                  // Andrej → Andreju
  return w + 'e';                                                   // Dalibor → Dalibore
};
const callName = () => vocative(gc.name);

/* ---------- vesti dana (vesti.json, osvežava se radnim danima u 07:30) ---------- */
let news = null;
const loadNews = () => fetch('vesti.json?t=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.json() : null)
  .then(j => { news = j && Array.isArray(j.instruments) ? j : false; if (['pocetna', 'vesti'].includes(current) && idle()) render(true); })
  .catch(() => { news = false; });
const newsDate = n => new Date(n.date + 'T12:00').toLocaleDateString('sr-Latn-RS', {weekday: 'long', day: 'numeric', month: 'long'});
const safeUrl = u => /^https:\/\//.test(String(u)) ? esc(u) : '#';
const newsCard = () => {
  if (!news) return '';
  const fresh = news.date === today();
  return `<a class="card offer-card slim" href="#vesti" aria-label="Vesti dana, XAU/USD i EUR/USD">
      <span style="min-width:0"><span class="eyebrow">${ico('vesti')}VESTI · ${fresh ? 'DANAS ' + esc(news.time) : esc(newsDate(news)).toUpperCase()}</span>
      <span class="clamp2" style="margin-top:6px">${esc(news.headline)}</span></span>
      ${CHEV}
    </a>`;
};

/* ---------- ekrani ---------- */
/* ---------- OBAVEŠTENJA (web push) ---------- */
const PUSH_FN = 'https://wikcdapfoqyswocfddog.supabase.co/functions/v1/push';
const push = {ok: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, sub: null, morning: false, evening: false, busy: false, loaded: false};
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const swReg = () => navigator.serviceWorker.register('sw.js?v=4');
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
const pushLoad = async () => {
  if (!push.ok || !GCSync.user) { push.loaded = true; return; }
  try {
    const reg = await swReg(); push.sub = await reg.pushManager.getSubscription();
    const row = push.sub && Notification.permission === 'granted' ? await GCSync.pushGet(push.sub.endpoint) : null;
    push.morning = !!(row && row.morning); push.evening = !!(row && row.evening);
  } catch (_) {}
  push.loaded = true;
};
const pushSet = async (kind, on) => {
  if (push.busy) return; push.busy = true; render(true);
  try {
    const next = {morning: push.morning, evening: push.evening, [kind]: on};
    if (!next.morning && !next.evening) { if (push.sub) { await GCSync.pushDelete(push.sub.endpoint).catch(() => {}); await push.sub.unsubscribe().catch(() => {}); push.sub = null; } }
    else {
      if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') throw new Error('Obaveštenja su odbijena. Uključi ih u podešavanjima telefona za ovu aplikaciju.');
      const reg = await swReg(); await navigator.serviceWorker.ready;
      if (!push.sub) {
        const {key} = await fetch(PUSH_FN + '?a=key').then(r => r.json());
        push.sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(key)});
      }
      await GCSync.pushSave(push.sub.toJSON(), next);
      if (!push.morning && !push.evening) fetch(PUSH_FN + '?a=test&ep=' + encodeURIComponent(push.sub.endpoint)).catch(() => {});
    }
    push.morning = next.morning; push.evening = next.evening;
    toast(on ? 'Obaveštenje je uključeno' : 'Obaveštenje je isključeno');
  } catch (e) { toast(e.message && e.message.length < 120 ? e.message : 'Nije uspelo, pokušaj ponovo'); }
  push.busy = false; render(true);
};

const screens = {
  l1: () => eduLesson(1), l2: () => eduLesson(2), l3: () => eduLesson(3), l4: () => eduLesson(4),
  l5: () => eduLesson(5), l6: () => eduLesson(6), l7: () => eduLesson(7), l8: () => eduLesson(8), l9: () => eduLesson(9),
  pocetna() {
    const h = new Date().getHours();
    const hi = h < 12 ? 'Dobro jutro' : h < 18 ? 'Dobar dan' : 'Dobro veče';
    const d = pDay(today()) || pNew(today());
    const p = Math.round(pct(d));
    const s = sessions(), j = journal(), c = campaign();
    const sessLine = s.noTrade ? `<span class="pill muted">${s.noTrade}</span>` : s.active ? `<span class="pill gold"><i class="dot"></i>${s.active.name} sesija aktivna</span>` : s.next ? `<span class="pill muted">${s.next.name} za ${dur(s.next.from - belgrade().min)}</span>` : '<span class="pill muted">Sesije završene</span>';
    const dateStr = new Date().toLocaleDateString('sr-Latn-RS', {weekday: 'long', day: 'numeric', month: 'long'});
    const sessName = s.noTrade ? 'Vikend' : s.active ? s.active.name : s.next ? s.next.name : 'Kraj dana';
    const sessSub = s.noTrade ? 'Bez trgovanja' : s.active ? 'Aktivna sada' : s.next ? `Za ${dur(s.next.from - belgrade().min)}` : 'Sesije završene';
    return `${top()}
    <div><div class="date">${dateStr}</div><h1>${hi}, ${esc(callName())}.</h1></div>

    ${stepCard()}

    <div class="duo">
      <a class="card mini offer-card" href="#disciplina" aria-label="Zadaci za danas">
        <span class="eyebrow">${ico('disciplina')}ZADACI</span>
        <b class="mini-val">${d.tasks.length ? `${doneN(d)} / ${d.tasks.length}` : '0'}</b>
        <span class="muted" style="font-size:12px">${d.tasks.length ? `${p}% završeno` : 'Dodaj zadatke'}</span>
      </a>
      <a class="card mini offer-card" href="#trading" aria-label="Trading sesija">
        <span class="eyebrow">${ico('trading')}SESIJA</span>
        <b class="mini-val${s.active ? ' gold' : ''}">${sessName}</b>
        <span class="muted" style="font-size:12px">${sessSub}</span>
      </a>
    </div>

    ${newsCard()}

    <a class="card inv offer-card" href="#mindset" aria-label="Misao dana, otvori Mindset">
      <span class="eyebrow">${ico('mindset')}MISAO DANA</span>
      <p class="quote">${THOUGHTS[dayOfYear() % THOUGHTS.length]}</p>
    </a>

    ${c ? `<a class="card hi offer-card slim" href="#masterclass" aria-label="Golden Masterclass, pogledaj ponudu">
      <span><span class="eyebrow">${ico('masterclass')}MASTERCLASS · PRVIH 10 PO 150 €</span>
      <span class="serif" style="font-size:19px;display:block;margin-top:4px">Golden Masterclass <span class="gold">od 150 €</span></span></span>
      ${CHEV}
    </a>` : ''}`;
  },

  disciplina() {
    const k = today();
    const d = pDay(k) || pNew(k);
    const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
    const fmt = (kk, o) => new Date(kk + 'T12:00').toLocaleDateString('sr-Latn-RS', o);
    const n = d.tasks.length, dn = doneN(d), p = Math.round(pct(d));
    const tabs = `<div class="mtbar" role="tablist">${['Danas', 'Istorija', 'Analitika'].map((x, i) => `<button type="button" role="tab" aria-selected="${i === discTab}" data-dp="${i}">${x}</button>`).join('')}</div>`;
    const title = discTab === 0 ? cap(fmt(k, {weekday: 'long', day: 'numeric', month: 'long'})) : discTab === 1 ? 'Istorija' : 'Analitika';
    let body = '';
    if (discTab === 0) {
      const started = d.reviewDone || Object.values(d.review).some(v => String(v).trim());
      body = `${stepCard()}
    <section class="card" aria-label="Zadaci za danas">
      <div class="dprog"><span class="eyebrow gold">${dn} OD ${n}</span><div class="dbar"><i style="width:${p}%"></i></div><span class="eyebrow">${p}%</span></div>
      ${taskList(d)}
      <form class="add" data-f="add">
        <label class="sr" for="nt" style="position:absolute;left:-9999px">Novi zadatak</label>
        <input class="field" id="nt" maxlength="120" placeholder="Novi zadatak" autocomplete="off">
        <button class="btn" type="submit" aria-label="Dodaj zadatak">Dodaj</button>
      </form>
    </section>
    <section class="card" aria-label="Ocena dana">
      <span class="eyebrow">KAKO JE PROŠAO DAN</span>
      <div class="drate">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-a="rate" data-v="${v}" aria-pressed="${d.rating === v}">${v}</button>`).join('')}</div>
      ${reviewOpen || started ? '' : '<button type="button" class="btn ghost" data-a="review-open">Večernji pregled ›</button>'}
    </section>
    ${reviewOpen || started ? `<section class="card inv" aria-label="Večernji pregled">
      ${d.reviewDone ? `<div class="row"><span class="eyebrow">DAN ZAVRŠEN</span><button class="link" data-a="review-edit" style="border:0">Izmeni</button></div>
      ${Q.filter(([id]) => String(d.review[id]).trim()).map(([id, q]) => `<div style="display:flex;flex-direction:column;gap:4px"><span class="muted" style="font-size:12px">${q}</span><span style="white-space:pre-line">${esc(d.review[id])}</span></div>`).join('')}`
      : `<span class="eyebrow">VEČERNJI PREGLED</span>
      ${Q.map(([id, q]) => `<label class="q">${q}<textarea class="field" data-r="${id}" rows="2" maxlength="1000">${esc(d.review[id])}</textarea></label>`).join('')}
      <button class="btn" data-a="review-done">Završi dan</button>`}
    </section>` : ''}`;
    } else if (discTab === 1) {
      const min = pSettings().minDay;
      const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + calOff);
      const y = base.getFullYear(), m = base.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
      let cells = '<span class="e"></span>'.repeat(first);
      for (let i = 1; i <= days; i++) {
        const kk = dkey(new Date(y, m, i)), dd = pDay(kk);
        const c = kk > k ? 'f' : !dd || dd.skipped || !dd.tasks.length ? '' : pct(dd) >= min ? 'g' : pct(dd) > 0 ? 'h' : 'm';
        cells += kk > k ? `<span class="f">${i}</span>` : `<button type="button" class="${c}${kk === k ? ' t' : ''}${kk === histDay ? ' s' : ''}" data-a="hday" data-k="${kk}">${i}</button>`;
      }
      const hd = histDay && pDay(histDay);
      body = `<section class="card" aria-label="Kalendar">
      <div class="row"><b style="font-size:15px">${cap(base.toLocaleDateString('sr-Latn-RS', {month: 'long', year: 'numeric'})).replace(/\.$/, '')}</b>
        <span class="dnav"><button type="button" data-a="cal" data-v="-1" aria-label="Prethodni mesec">‹</button><button type="button" data-a="cal" data-v="1" aria-label="Sledeći mesec"${calOff >= 0 ? ' disabled' : ''}>›</button></span></div>
      <div class="dcal">${['P', 'U', 'S', 'Č', 'P', 'S', 'N'].map(x => `<small>${x}</small>`).join('')}${cells}</div>
      <div class="dleg"><span><i class="g"></i>Uspešan</span><span><i class="h"></i>Delimično</span><span><i class="m"></i>Ispod minimuma</span></div>
    </section>
    ${histDay ? `<section class="card" aria-label="Izabrani dan">
      <div class="row"><b style="font-size:15px">${cap(fmt(histDay, {weekday: 'long', day: 'numeric', month: 'long'}))}</b>${hd && hd.tasks.length ? `<span class="eyebrow gold">${Math.round(pct(hd))}%</span>` : ''}</div>
      ${!hd || (!hd.tasks.length && !rv(hd)) ? '<p class="empty">Za ovaj dan nema unosa.</p>'
        : hd.tasks.map(t => `<div class="hrow${t.status === 'done' ? ' done' : ''}"><span class="hck">${t.status === 'done' ? '✓' : ''}</span><span>${esc(t.name)}</span></div>`).join('') + (hd.rating ? `<span class="muted" style="font-size:13px">Ocena dana: ${hd.rating} od 5</span>` : '')
        + Q.filter(([id]) => String(hd.review[id]).trim()).map(([id, q]) => `<div style="display:flex;flex-direction:column;gap:2px"><span class="muted" style="font-size:12px">${q}</span><span style="white-space:pre-line;font-size:14px">${esc(hd.review[id])}</span></div>`).join('')}
    </section>` : '<p class="empty" style="text-align:center">Tapni dan da vidiš šta si uradio.</p>'}`;
    } else {
      const min = pSettings().minDay, w = week(), st = streak();
      let ok30 = 0, rs = [], we = [], wd = [];
      for (let i = 0; i < 30; i++) { const kk = addDays(k, -i), dd = pDay(kk); if (!dd || dd.skipped || !dd.tasks.length) continue; if (pct(dd) >= min) ok30++; if (dd.rating) rs.push(dd.rating); const dow = new Date(kk + 'T12:00').getDay(); (dow === 0 || dow === 6 ? we : wd).push(pct(dd)); }
      const avg = x => x.reduce((s, v) => s + v, 0) / x.length;
      const bars = []; for (let i = 6; i >= 0; i--) { const kk = addDays(k, -i), dd = pDay(kk), v = dd && !dd.skipped ? Math.round(pct(dd)) : 0; bars.push(`<div><i class="${v >= min ? 'g' : ''}" style="height:${Math.max(v, 4)}%"></i><small>${cap(fmt(kk, {weekday: 'short'})).replace('.', '')}</small></div>`); }
      let pat = '';
      if (we.length >= 3 && wd.length >= 6) { const a1 = Math.round(avg(we)), a2 = Math.round(avg(wd)); pat = Math.abs(a1 - a2) < 10 ? `Radnim danima i vikendom završavaš podjednako, oko ${a2}%. Ritam ti je stabilan.` : a1 < a2 ? `Vikendom ti završenost padne na ${a1}%, a radnim danima je ${a2}%. Planiraj manje zadataka za vikend.` : `Vikendom završavaš više (${a1}%) nego radnim danima (${a2}%). Radnim danima planiraj realnije.`; }
      body = `<div class="danst">
      <div class="card"><small>Niz</small><b>${st} <em>${st === 1 ? 'dan' : 'dana'}</em></b></div>
      <div class="card"><small>Završenost, 7 dana</small><b>${w == null ? '–' : w + '%'}</b></div>
      <div class="card"><small>Uspešnih dana, 30</small><b>${ok30}</b></div>
      <div class="card"><small>Ocena dana</small><b>${rs.length ? nf(avg(rs), 1) : '–'}</b></div>
    </div>
    <section class="card" aria-label="Poslednjih 7 dana"><span class="eyebrow">POSLEDNJIH 7 DANA</span><div class="dbars7">${bars.join('')}</div></section>
    <section class="card hi" aria-label="Obrazac"><span class="eyebrow">OBRAZAC</span><p style="margin:0;font-size:14px;line-height:1.45">${pat || 'Obrazac se pojavljuje kad skupiš bar dve nedelje unosa.'}</p></section>
    <a class="btn ghost" href="#meni">Podešavanja Discipline</a>`;
    }
    return `${top('DISCIPLINA')}
    <h1 style="font-size:28px">${title}</h1>
    ${tabs}
    <!--body-->${body}`;
  },

  trading() {
    const s = sessions(), j = journal();
    const bal = gc.calc.balance ?? (j && j.balance > 0 ? Math.round(j.balance * 100) / 100 : '');
    const risk = gc.calc.risk ?? 1, sl = gc.calc.sl ?? 200;
    return `${top('XAU / USD', toolsBtn())}
    <h1>Trading</h1>
    ${s.noTrade ? `<p class="warn">${s.noTrade}</p>` : ''}
    <div class="sessions">${s.list.map(x => `<div class="sess ${x.on ? 'on' : ''}"><span>${x.name}</span><b>${x.range}</b><small>${x.state}</small></div>`).join('')}</div>

    <section class="card" aria-label="Kalkulator rizika">
      <span class="eyebrow">KALKULATOR RIZIKA</span>
      <div class="inputs">
        <label>Balans ($)<input class="field" id="c-bal" inputmode="decimal" value="${esc(bal)}" placeholder="10000"></label>
        <label>Rizik (%)<input class="field" id="c-risk" inputmode="decimal" value="${esc(risk)}"></label>
        <label>SL (pipa)<input class="field" id="c-sl" inputmode="decimal" value="${esc(sl)}"></label>
      </div>
      <div id="c-out"></div>
      ${j && j.balance > 0 && gc.calc.balance == null ? '<span class="muted" style="font-size:12px">Balans je preuzet iz dnevnika.</span>' : ''}
    </section>

    <section class="card" aria-label="Dnevnik">
      <div class="row"><span class="eyebrow">DNEVNIK</span><a class="link" href="#dnevnik">Ceo dnevnik</a></div>
      ${j ? `<div class="stats">
          <div class="stat"><span>Danas</span><b>${j.todayCount} / ${j.maxTrades}</b></div>
          <div class="stat"><span>Rizik danas</span><b>${nf(j.todayRisk, 1)}%</b></div>
          <div class="stat"><span>P/L danas</span><b>${j.todayPnl >= 0 ? '+' : '−'}${nf(Math.abs(j.todayPnl), 2)} $</b></div>
        </div>
        ${j.last.length ? j.last.map(t => `<div class="row" style="font-size:13px"><span>${esc(t.date.slice(0, 10).split('-').reverse().join('.'))} · ${esc(t.direction || '')}</span><b class="${t.result === 'Win' ? 'gold' : ''}">${esc(t.result || '')}</b></div>`).join('') : '<p class="empty">Nema unosa.</p>'}`
        : '<p class="empty">Dnevnik nema podataka na ovom uređaju. Unosi se pojavljuju ovde kad aplikacija i dnevnik rade na istoj adresi.</p>'}
      <a class="btn ghost" href="#dnevnik">Novi unos</a>
    </section>
    ${eduCard()}
    <p class="muted" style="font-size:12px;margin:0">Alati su edukativni i nisu finansijski savet. Proveri vrednosti kod brokera pre ulaska.</p>`;
  },

  biznis() {
    return `${top('BIZNIS')}
    <div><h1>Biznis</h1><p class="sub">Proizvodi The Golden Circle.</p></div>
    <section class="list" aria-label="Proizvodi">
      <span class="eyebrow">PROIZVODI</span>
      <a class="item" href="#masterclass"><span class="t"><b>Golden Masterclass</b><small>Prvih 10: 150 € · posle toga 250 €</small></span><span class="p">250 €</span></a>
      <a class="item" href="${LINKS.clarity}"><span class="t"><b>Golden Clarity</b><small>PDF za kreatore</small></span><span class="p">19,99 €</span></a>
      <a class="item" href="${LINKS.starter}"><span class="t"><b>Golden Starter Kit</b><small>Forex za početnike</small></span><span class="p">Besplatno</span></a>
    </section>`;
  },

  krug() {
    const pillars = [['MINDSET', 'Kako misliš'], ['DISCIPLINE', 'Šta radiš svaki dan'], ['SKILLS', 'Šta znaš da uradiš'], ['CREATION', 'Šta stvaraš'], ['FREEDOM', 'Kuda te to vodi']];
    const ic = p => `<span class="sic"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></span>`;
    return `${top('KRUG')}
    <h1 class="kmotto">Build the person.<br><i>Build the life.</i></h1>
    <section class="card ktl" aria-label="Put">
      <span class="eyebrow">PUT</span>
      ${pillars.map(([p, d], i) => `<div class="kst"><i>${i + 1}</i><span><b>${p}</b><small>${d}</small></span></div>`).join('')}
    </section>
    <span class="eyebrow slab">ZAJEDNICA</span>
    <div class="sgrp">
      <a class="srow" href="${LINKS.discord}" target="_blank" rel="noopener">${ic('<path d="M7 7c3-1 7-1 10 0l2 9c-2 1.5-4 2-4 2l-1-2c-1 .3-3 .3-4 0l-1 2s-2-.5-4-2z"/><circle cx="9.5" cy="12.5" r="1"/><circle cx="14.5" cy="12.5" r="1"/>')}<span class="sname">Discord</span><span class="sval">Zajednica</span>${CHEV}</a>
      <a class="srow" href="${LINKS.instagram}" target="_blank" rel="noopener">${ic('<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.5"/><path d="M16.5 7.5h.01"/>')}<span class="sname">Instagram</span><span class="sval">@onegoldenboyy</span>${CHEV}</a>
      <a class="srow" href="#kartica">${ic('<rect x="3.5" y="6" width="17" height="12" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.5 1.7-2 3-2s2.4.5 3 2M14 10h4M14 13h3"/>')}<span class="sname">Kontakt</span><span class="sval">Digitalna kartica</span>${CHEV}</a>
      <div class="srow">${ic('<path d="M4 16c0-3 3-3 5-3s5 0 5-3-3-3-5-3"/><path d="M14 10c3 0 6 1 6 4s-3 4-6 4H8"/><circle cx="8.5" cy="7" r=".6"/>')}<span class="sname">Snake</span><a class="sbtn" href="#snake">Igraj</a></div>
    </div>`;
  },

  masterclass() {
    const c = campaign(), open = offerOpen();
    return `<header class="top"><a class="round" href="#${esc(lastTab)}" aria-label="Nazad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
      <span class="eyebrow">MASTERCLASS</span><img src="crown.png" alt="The Golden Circle kruna"></header>
    <div><h1>Golden Masterclass</h1><p class="sub">Forex edukacija i mentorstvo · The Golden Circle</p></div>
    <section class="card" aria-label="Uslovi ponude">
      <span class="eyebrow">USLOVI PONUDE</span>
      <span style="font-size:14px">Oba paketa su ista: Masterclass i mesec dana mentorstva, 3 puta nedeljno po 1 sat. Prvih ${CAMPAIGN.spots} kupaca plaća 150 €. Kada se tih ${CAMPAIGN.spots} mesta popuni, cena za sve ostale je 250 €.</span>
    </section>
    ${OFFERS.map(x => {
      return `<section class="card ${x.id === 'beta' ? 'hi' : ''}" aria-label="${x.name}" style="${open ? '' : 'opacity:.55'}">
        <div class="row"><span class="eyebrow">${x.name.toUpperCase()}</span><span class="tag">${x.tag}</span></div>
        <div class="row" style="align-items:baseline;justify-content:flex-start;gap:12px"><span class="big gold">${x.price}</span>${x.old ? `<s class="muted">${x.old}</s>` : ''}</div>
        <span class="muted" style="font-size:13px">${x.when}</span>
        <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px">${x.inc.map(i => `<li>${i}</li>`).join('')}</ul>
        ${x.code ? `<div class="row" style="border-top:1px solid var(--line);padding-top:12px"><span class="muted" style="font-size:13px">Kod se primenjuje sam</span><b class="gold" style="letter-spacing:.08em">${x.code}</b></div>` : ''}
        ${open ? `<a class="btn ${x.id === 'beta' ? '' : 'ghost'}" href="${x.url}">${x.cta}</a>` : ''}
      </section>`;
    }).join('')}
    ${open ? `<a class="link" style="align-self:center" href="${DM}">Pitanja? Piši na Instagramu</a>` : ''}
    <p class="muted" style="font-size:12px;margin:0">Edukativni sadržaj, nije finansijski savet. Trgovanje nosi rizik gubitka uloženog kapitala.</p>`;
  },

  dnevnik() { return embed('TRADING JOURNAL', LINKS.journal, 'trading', 'Golden Trading Journal'); },
  kartica() { return embed('KONTAKT', LINKS.card, 'krug', 'Digitalna kartica'); },
  snake() { return embed('SNAKE', LINKS.snake, 'krug', 'Snake'); },

  edukacija() {
    eduCheck();
    const a = edu.access;
    return `<header class="top"><a class="round" href="#trading" aria-label="Nazad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
      <span class="eyebrow">EDUKACIJA</span><img src="crown.png" alt="The Golden Circle kruna"></header>
    <div><h1>Edukacija</h1><p class="sub">Golden Masterclass · ${EDU.length} interaktivnih lekcija</p></div>
    ${a === false ? `<section class="card hi" aria-label="Pristup">
      <span class="eyebrow">${ico('masterclass')}PRISTUP</span>
      <span style="font-size:14px">Lekcije 1 i 2 su besplatne. Svih ${EDU.length} lekcija dobijaš uz Golden Masterclass.</span>
      <a class="btn" href="#masterclass">Pogledaj Masterclass</a>
      <span class="muted" style="font-size:12px">Već si kupio? Prijavi se u aplikaciju istim mailom koji si koristio na Gumroadu.</span>
    </section>` : ''}
    <section class="list" aria-label="Lekcije">
      <span class="eyebrow">LEKCIJE</span>
      ${EDU.map(([t, d], i) => { const n = i + 1, open = n <= EDU_FREE || a;
        return `<a class="item" href="#l${n}"><span class="t"><b>${n}. ${t}</b><small>${d}</small></span><span class="p">${n <= EDU_FREE && !a ? 'Besplatno' : open ? CHEV : a === null ? '' : LOCK}</span></a>`; }).join('')}
    </section>
    <p class="muted" style="font-size:12px;margin:0">Edukativni sadržaj, nije finansijski savet. Trgovanje nosi rizik gubitka uloženog kapitala.</p>`;
  },

  vesti() {
    const back = `<header class="top"><a class="round" href="#pocetna" aria-label="Nazad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
      <span class="eyebrow">VESTI DANA</span><img src="crown.png" alt="The Golden Circle kruna"></header>`;
    if (news === null) return `${back}<p class="muted">Učitavam vesti…</p>`;
    if (!news) return `${back}<div><h1>Vesti dana</h1><p class="sub">Vesti trenutno nisu dostupne. Proveri internet vezu i pokušaj ponovo.</p></div>`;
    const fresh = news.date === today();
    const imp = i => i === 'visok' ? 'gold' : 'muted';
    return `${back}
    <div><div class="date">${esc(newsDate(news))} · ${esc(news.time)}</div><h1>Vesti dana</h1><p class="sub">XAU/USD i EUR/USD, jutarnji pregled.</p></div>
    ${fresh ? '' : `<p class="pill muted" style="margin:0">Novo izdanje stiže radnim danima u 07:30.</p>`}
    <section class="card inv" aria-label="Ukratko">
      <span class="eyebrow">UKRATKO</span>
      <p class="serif" style="margin:0;font-size:20px;line-height:1.3">${esc(news.headline)}</p>
      <p style="margin:0">${esc(news.summary)}</p>
    </section>
    ${news.instruments.map(ins => `<section class="list" aria-label="${esc(ins.symbol)}">
      <span class="eyebrow">${esc(ins.symbol)}</span>
      ${(ins.items || []).map(it => `<article class="card nart" style="gap:8px">
        <b class="serif" style="font-size:19px;font-weight:500;line-height:1.3">${esc(it.title)}</b>
        <p style="margin:0" class="muted">${esc(it.text)}</p>
        <button type="button" class="nmore" aria-expanded="false">Prikaži više</button>
        <a class="link" href="${safeUrl(it.url)}" target="_blank" rel="noopener">Izvor: ${esc(it.source)} ↗</a>
      </article>`).join('')}
    </section>`).join('')}
    ${news.calendar && news.calendar.length ? `<section class="card" aria-label="Kalendar za danas">
      <span class="eyebrow">KALENDAR ZA DANAS · BEOGRADSKO VREME</span>
      ${news.calendar.map(e => `<div style="display:flex;gap:12px;border-top:1px solid var(--line);padding-top:10px">
        <b style="min-width:58px;font-variant-numeric:tabular-nums">${esc(e.time)}</b>
        <span style="display:flex;flex-direction:column;gap:2px;flex:1"><span>${esc(e.event)}</span>
        <span class="muted" style="font-size:12px">${esc(e.cur)} · uticaj: <span class="${imp(e.impact)}">${esc(e.impact)}</span>${e.note ? ' · ' + esc(e.note) : ''}</span></span>
      </div>`).join('')}
      ${news.ahead ? `<p class="muted" style="margin:0;font-size:13px;border-top:1px solid var(--line);padding-top:10px">${esc(news.ahead)}</p>` : ''}
      ${news.calendarSource ? `<a class="link" href="${safeUrl(news.calendarSource.url)}" target="_blank" rel="noopener">${esc(news.calendarSource.name)} ↗</a>` : ''}
    </section>` : ''}
    <p class="muted" style="font-size:12px;margin:0">Vesti su sažeci na srpskom prema navedenim izvorima, sa linkom na original. Edukativni sadržaj, nije finansijski savet. Trgovanje nosi rizik gubitka uloženog kapitala.</p>`;
  },

  mindset() {
    const principles = [['01', 'Doslednost', 'Nije važno šta radiš jednom. Važno je šta radiš svakog dana.'], ['02', 'Fokus', 'Ljudi ne propadaju zbog manjka prilika. Propadaju zbog manjka fokusa.'], ['03', 'Strpljenje', 'Veliki rezultati zahtevaju vreme. Kao i stablo, raste tiho, korak po korak.']];
    const owner = [['Gubitak na tržištu', 'Analiziram svoj plan.'], ['Loš rezultat u poslu', 'Menjam strategiju, ne izgovore.'], ['Težak period', 'Tražim rešenje, ne krivca.']];
    const habits = ['Čitanje', 'Planiranje dana', 'Trening', 'Vođenje dnevnika', 'Kontrola okruženja'];
    const values = ['Disciplina', 'Integritet', 'Odgovornost', 'Poštovanje', 'Kontinuiran razvoj'];
    if (!isDesk()) return `<header class="top"><a class="round" href="#pocetna" aria-label="Nazad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
      <span class="eyebrow">MINDSET</span><img src="crown.png" alt="The Golden Circle kruna"></header>
    <h1>Disciplina pre motivacije.</h1>
    <div class="mpage" data-p="${mindTab}">
    <div class="mtbar" role="tablist">${['Danas', 'Principi', 'Pravila'].map((n, k) => `<button type="button" role="tab" aria-selected="${k === mindTab}" data-mp="${k}">${n}</button>`).join('')}</div>
    <div class="mpane">
      <section class="card inv" aria-label="Misao dana"><span class="eyebrow">MISAO DANA</span><p class="quote" style="font-size:23px">${THOUGHTS[dayOfYear() % THOUGHTS.length]}</p></section>
      <section class="card hi" aria-label="Refleksija"><span class="eyebrow">REFLEKSIJA</span>
        <p class="quote" style="font-size:19px">Šta znaš da treba da uradiš već sutra, a odlažeš mesecima?</p>
        <span class="muted" style="font-size:13px">Danas odluči. Sutra primeni.</span>
        <a class="btn" href="#disciplina">Upiši to kao zadatak</a></section>
      <p class="serif mend">Život se ne menja kada naučiš nešto novo.<br>Život se menja kada primeniš ono što već znaš.</p>
    </div>
    <div class="mpane">
      <section class="card" aria-label="Šta je mindset"><span class="eyebrow">ŠTA JE MINDSET</span>
        <p style="margin:0">Način na koji tumačimo događaje, izazove i prilike.</p>
        <p class="serif" style="margin:0;font-size:18px">Isti događaj. Dva različita čoveka. Dva različita rezultata.</p></section>
      <section class="card" aria-label="Principi">${principles.map(([n, t, d]) => `<div class="mpr"><b>${n}</b><div><span class="serif">${t}</span><small>${d}</small></div></div>`).join('')}</section>
      <section class="card" aria-label="Obrazac"><span class="eyebrow">OBRAZAC</span>
        <div class="row"><span class="muted">Uspešni</span><b>Problem → Rešenje</b></div>
        <div class="row"><span class="muted">Većina</span><b>Problem → Kukanje</b></div></section>
    </div>
    <div class="mpane">
      <section class="card" aria-label="Preuzmi odgovornost"><span class="eyebrow">PREUZMI ODGOVORNOST</span>
        <p class="serif" style="margin:0;font-size:18px">Kada prestaneš da kriviš druge, počinješ da rasteš.</p>
        ${owner.map(([s, r]) => `<div class="mown"><span>${s}</span><b>${r}</b></div>`).join('')}</section>
      <section class="card" aria-label="5 navika"><span class="eyebrow">5 NAVIKA KOJE MENJAJU ŽIVOT</span>
        <div class="mtags">${habits.map(h => `<span class="tag w">${h}</span>`).join('')}</div></section>
      <section class="card" aria-label="Pravila Zlatnog Kruga"><span class="eyebrow">PRAVILA ZLATNOG KRUGA</span>
        <div class="mtags">${values.map(v => `<span class="tag">${v.toUpperCase()}</span>`).join('')}</div></section>
    </div>
    </div>`;
    return `<header class="top"><a class="round" href="#pocetna" aria-label="Nazad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
      <span class="eyebrow">MINDSET</span><img src="crown.png" alt="The Golden Circle kruna"></header>
    <div><h1>Disciplina pre motivacije.</h1><p class="sub">Mindset trening za ljude koji žele više od proseka.</p></div>

    <section class="card inv" aria-label="Misao dana">
      <span class="eyebrow">MISAO DANA</span>
      <p class="quote">${THOUGHTS[dayOfYear() % THOUGHTS.length]}</p>
    </section>

    <section class="card" aria-label="Šta je mindset">
      <span class="eyebrow">ŠTA JE MINDSET</span>
      <p style="margin:0">Mindset je način na koji tumačimo događaje, izazove i prilike.</p>
      <p class="serif" style="margin:0;font-size:18px">Isti događaj. Dva različita čoveka. Dva različita rezultata.</p>
    </section>

    <section class="list mprin" aria-label="Principi">
      <span class="eyebrow">PRINCIPI</span>
      ${principles.map(([n, t, d]) => `<div class="card" style="gap:6px"><span class="gold" style="font:600 12px Inter;letter-spacing:.1em">PRINCIP ${n}</span><b class="serif" style="font-size:22px;font-weight:500">${t}</b><span class="muted">${d}</span></div>`).join('')}
    </section>

    <section class="card" aria-label="Preuzmi odgovornost">
      <span class="eyebrow">PREUZMI ODGOVORNOST</span>
      <p class="serif" style="margin:0;font-size:18px">Kada prestaneš da kriviš druge, počinješ da rasteš.</p>
      ${owner.map(([s, r]) => `<div style="display:flex;flex-direction:column;gap:2px;border-top:1px solid var(--line);padding-top:10px"><span class="muted" style="font-size:12px">${s}</span><b style="font-weight:500">${r}</b></div>`).join('')}
    </section>

    <div class="mtabs" data-t="0"><div class="mtbar" role="tablist"><button type="button" role="tab" aria-selected="true" data-mt="0">Obrazac</button><button type="button" role="tab" aria-selected="false" data-mt="1">5 navika</button><button type="button" role="tab" aria-selected="false" data-mt="2">Pravila</button></div>
    <section class="card" aria-label="Kako razmišljaju uspešni ljudi">
      <span class="eyebrow">OBRAZAC</span>
      <div class="row"><span class="muted">Uspešni</span><b>Problem → Rešenje</b></div>
      <div class="row"><span class="muted">Većina</span><b>Problem → Kukanje</b></div>
    </section>

    <section class="card" aria-label="5 navika">
      <span class="eyebrow">5 NAVIKA KOJE MENJAJU ŽIVOT</span>
      <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px">${habits.map(h => `<li>${h}</li>`).join('')}</ul>
    </section>

    <section class="card" aria-label="Pravila Zlatnog Kruga">
      <span class="eyebrow">PRAVILA ZLATNOG KRUGA</span>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${values.map(v => `<span class="tag">${v.toUpperCase()}</span>`).join('')}</div>
    </section>
    </div>

    <section class="card hi" aria-label="Refleksija">
      <span class="eyebrow">REFLEKSIJA</span>
      <p class="quote" style="font-size:19px">Šta znaš da treba da uradiš već sutra, a odlažeš mesecima?</p>
      <span class="muted" style="font-size:13px">Danas odluči. Sutra primeni.</span>
      <a class="btn" href="#disciplina">Upiši to kao zadatak</a>
    </section>

    <p class="serif" style="text-align:center;font-size:18px;margin:8px 0 0">Život se ne menja kada naučiš nešto novo.<br>Život se menja kada primeniš ono što već znaš.</p>`;
  },

  prijava() {
    return `<div class="hero" style="padding-top:12vh">
      <img src="crown.png" alt="The Golden Circle kruna" style="width:88px;height:88px">
      <span class="eyebrow gold">THE GOLDEN CIRCLE</span>
      <h1>Dobro došli.</h1>
      <p class="sub" style="max-width:300px">Build the person. Build the life.</p>
    </div>
    <form class="card" data-f="login" style="margin-top:8px">
      <label for="name" style="display:flex;flex-direction:column;gap:8px;font-weight:500">Kako se zoveš?
        <input class="field" id="name" maxlength="40" autocomplete="given-name" autocapitalize="words" placeholder="Tvoje ime" required>
      </label>
      <button class="btn" type="submit">Uđi</button>
    </form>
    <p class="muted" style="font-size:12px;text-align:center;margin:0">${GCSync.user ? 'Ime i podaci se čuvaju u tvom nalogu.' : 'Dok se ne prijaviš, ime i podaci ostaju samo na ovom uređaju.'}<br><a href="legal.html#privatnost">Politika privatnosti</a> · <a href="legal.html#uslovi">Uslovi korišćenja</a></p>`;
  },

  meni() {
    const dark = gc.theme !== 'light', ps = pSettingsRaw();
    const ic = p => `<span class="sic"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></span>`;
    if (menuSub) {
      const head = `<header class="top"><button type="button" class="round" data-a="msub" data-v="" aria-label="Nazad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><span class="eyebrow">PODEŠAVANJA</span><span style="width:44px"></span></header>`;
      if (menuSub === 'tasks') return `${head}
    <h1>Standardni zadaci</h1>
    <p class="sub">Dodaju se sami svaki novi dan. Stari dani se ne menjaju.</p>
    <div class="sgrp">
      ${ps.template.length ? ps.template.map((t, i) => `<div class="srow"><span class="sname">${esc(t.name)}</span>${t.cat ? `<span class="sval">${esc(t.cat)}</span>` : '<span class="sval"></span>'}<button type="button" class="sx" data-a="tpl-del" data-i="${i}" aria-label="Ukloni ${esc(t.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('') : '<div class="srow"><span class="muted">Nema standardnih zadataka. Dan počinje prazan.</span></div>'}
      <form class="sadd" data-f="tpl-add"><input class="field" id="tn" maxlength="120" placeholder="Novi zadatak" autocomplete="off" aria-label="Naziv zadatka"><input class="field" id="tc" maxlength="40" placeholder="Kategorija" autocomplete="off" aria-label="Kategorija"><button class="btn" type="submit">Dodaj</button></form>
    </div>`;
      return `${head}
    <h1>Rezervna kopija</h1>
    <p class="sub">${GCSync.user ? 'Podaci se već čuvaju u nalogu. Kopija je dodatni fajl koji čuvaš kod sebe.' : 'Podaci su samo na ovom uređaju. Povremeno sačuvaj kopiju.'}</p>
    <div class="sgrp">
      <button type="button" class="srow" data-a="p-export">${ic('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}<span class="sname">Sačuvaj kopiju</span>${CHEV}</button>
      <label class="srow" style="cursor:pointer">${ic('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>')}<span class="sname">Vrati iz kopije</span>${CHEV}<input type="file" accept="application/json,.json" data-ps="import" hidden></label>
    </div>
    <p class="muted" style="font-size:12.5px;margin:0">Vraćanje zameni dan samo ako je dan iz kopije noviji.</p>`;
    }
    return `<header class="top"><img src="crown.png" alt="The Golden Circle kruna"><span class="eyebrow">MENI</span>
      <a class="round" href="#${esc(lastTab)}" aria-label="Zatvori meni"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a></header>
    <h1>Podešavanja</h1>
    <div class="sgrp"><div class="srow">${ic('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')}<span class="sname">Tema</span>
      <span class="stog" role="group" aria-label="Tema"><button type="button" data-a="theme" data-v="dark" aria-pressed="${dark}">Tamna</button><button type="button" data-a="theme" data-v="light" aria-pressed="${!dark}">Svetla</button></span></div></div>
    <span class="eyebrow slab">DISCIPLINA</span>
    <div class="sgrp">
      <div class="srow">${ic('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>')}<span class="sname">Minimum za niz</span>
        <span class="sstep"><button type="button" data-a="min" data-v="-5" aria-label="Smanji">−</button><b>${ps.minDay}%</b><button type="button" data-a="min" data-v="5" aria-label="Povećaj">+</button></span></div>
      <button type="button" class="srow" data-a="msub" data-v="tasks">${ic('<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>')}<span class="sname">Standardni zadaci</span><span class="sval">${ps.template.length || ''}</span>${CHEV}</button>
      <button type="button" class="srow" data-a="msub" data-v="backup">${ic('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}<span class="sname">Rezervna kopija</span>${CHEV}</button>
    </div>
    <span class="eyebrow slab">OBAVEŠTENJA</span>
    <div class="sgrp">${!push.ok || (isIOS && !standalone) ? `<div class="srow">${ic('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>')}<span class="muted" style="font-size:13.5px;line-height:1.4">${isIOS ? 'Na iPhone-u prvo dodaj aplikaciju na početni ekran (Share, pa Add to Home Screen) i otvori je odatle.' : 'Ovaj pregledač ne podržava obaveštenja.'}</span></div>`
      : !GCSync.user ? `<div class="srow">${ic('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>')}<span class="muted" style="font-size:13.5px">Prijavi se da uključiš obaveštenja.</span></div>`
      : [['morning', 'Vesti dana', 'Radnim danima ujutru', '<path d="M5 5h11v14H6a1 1 0 0 1-1-1z"/><path d="M16 9h3v9a1 1 0 0 1-1 1h-2M8 9h5M8 12.5h5M8 16h3"/>'], ['evening', 'Kraj dana', 'Svaki dan u 19:30', '<circle cx="12" cy="12" r="8.5"/><image class="kcrown" href="crown.png" x="4.5" y="4.8" width="15" height="15"/><path d="M12 7.5V12l3 2"/>']].map(([k, t, s, p]) => `<div class="srow">${ic(p)}<span class="sname">${t}<small class="ssub">${s}</small></span>
        <button type="button" class="ssw" role="switch" aria-checked="${push[k]}" aria-label="${t}" data-a="push" data-v="${k}"${push.busy || !push.loaded ? ' disabled' : ''}><i></i></button></div>`).join('')}</div>
    ${GCSync.user ? `<span class="eyebrow slab">NALOG</span>
    <div class="sgrp"><div class="srow">${ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>')}<span class="sname" style="font-size:14px">${esc(GCSync.user.email || '')}</span></div>
      <button type="button" class="srow sout" data-a="logout">Odjavi se</button></div>` : ''}
    <div class="sgrp"><a class="srow" href="legal.html">${ic('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>')}<span class="sname">Privatnost i uslovi</span>${CHEV}</a></div>
    <div class="foot"><span class="gold" style="letter-spacing:.2em;font-weight:600">THE GOLDEN CIRCLE</span><span>Verzija 0.1</span></div>`;
  }
};

/* ---------- verzija za računar (širina od 1024 px) ----------
   Telefon koristi screens; računar koristi DS kad postoji, ostali ekrani idu u centralnu kolonu. */
const DESK = matchMedia('(min-width: 1024px)');
const isDesk = () => DESK.matches;
const deskAct = () => EMBEDS[current] || (current === 'masterclass' ? 'biznis' : current === 'edukacija' ? 'trading' : current);
const dateLong = () => new Date().toLocaleDateString('sr-Latn-RS', {weekday: 'long', day: 'numeric', month: 'long'});
const DTITLE = {pocetna: 'Početna', disciplina: 'Disciplina', trading: 'Trading', vesti: 'Vesti', edukacija: 'Edukacija', biznis: 'Biznis', krug: 'Krug', masterclass: 'Masterclass', mindset: 'Mindset', meni: 'Podešavanja'};
const deskTop = () => `<header class="dtop"><h1 class="dtitle">${/^l\d$/.test(current) ? `${current.slice(1)}. ${EDU[+current.slice(1) - 1][0]}` : DTITLE[current] || ''}</h1><span class="dsp"></span><span class="date">${dateLong()}</span>
    <button type="button" class="dkb" data-a="focus-add">+ Zadatak</button><a class="dkb gold" href="#dnevnik">+ Novi trejd</a></header>`;
const dIco = (k, s = 22) => `<svg class="dico" aria-hidden="true" viewBox="0 0 24 24" width="${s}" height="${s}">${ICONS[k]}</svg>`;
const ring = (p, label, sub, cls = '') => {
  const r = 26, c = 2 * Math.PI * r, v = p == null ? 0 : Math.max(0, Math.min(100, p));
  return `<div class="card dring ${cls}"><svg viewBox="0 0 68 68" width="56" height="56" aria-hidden="true" style="flex:none"><circle cx="34" cy="34" r="${r}" class="rt"/><circle cx="34" cy="34" r="${r}" class="rv" stroke-dasharray="${(c * v / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 34 34)"/><text x="34" y="39" text-anchor="middle">${p == null ? '–' : Math.round(v) + '%'}</text></svg>
    <div><span class="eyebrow">${label}</span><small>${sub}</small></div></div>`;
};
const addForm = () => `<form class="add" data-f="add">
    <label for="nt" style="position:absolute;left:-9999px">Novi zadatak</label>
    <input class="field" id="nt" maxlength="120" placeholder="Novi zadatak" autocomplete="off">
    <button class="btn" type="submit" aria-label="Dodaj zadatak">Dodaj</button></form>`;
const RES = {Win: ['win', 'Dobitak'], Loss: ['loss', 'Gubitak'], BE: ['', 'BE']};
const tradeRows = j => j.last.length ? j.last.map(t => { const [c, l] = RES[t.result] || ['', esc(t.result || '')]; return `<div class="drow"><span><b>${esc(t.pair || t.symbol || 'Trejd')}</b> · ${esc(t.direction || '')} · ${esc(t.date.slice(0, 10).split('-').reverse().slice(0, 2).join('.'))}.</span><span class="dtag ${c}">${l}</span></div>`; }).join('') : '<p class="empty">Još nema unosa.</p>';
const calItems = () => {
  if (news && news.date === today() && Array.isArray(news.calendar) && news.calendar.length)
    return news.calendar.slice(0, 3).map(e => `<div class="dev"><span class="dsq">${dIco('vesti', 16)}</span><div><b>${esc(e.time)}</b> ${esc(e.event)}<small>${esc(e.cur)} · uticaj ${esc(e.impact)}</small></div></div>`).join('');
  return sessions().list.map(x => `<div class="dev"><span class="dsq">${dIco('trading', 16)}</span><div><b>${x.range}</b> ${x.name}<small>${x.state}</small></div></div>`).join('');
};
const weekStrip = () => {
  const t = today(), wd = (new Date(t + 'T12:00').getDay() + 6) % 7, mon = addDays(t, -wd);
  const names = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'];
  return `<div class="dweek">${names.map((n, i) => { const k = addDays(mon, i); return `<div${k === t ? ' class="on"' : ''}><small>${n}</small><b>${+k.slice(8)}</b></div>`; }).join('')}</div>`;
};
const DS = {
  pocetna() {
    const h = new Date().getHours();
    const hi = h < 12 ? 'Dobro jutro' : h < 18 ? 'Dobar dan' : 'Dobro veče';
    const d = pDay(today()) || pNew(today());
    const s = sessions(), j = journal(), c = campaign(), w = week(), st = streak(), min = pSettings().minDay;
    const sub = s.noTrade ? 'Danas nema trgovanja, iskoristi dan za pregled i plan za sledeću nedelju.'
      : s.active ? `${s.active.name} sesija je u toku, još ${dur(s.active.to - belgrade().min)}.`
      : s.next ? `${s.next.name} sesija počinje za ${dur(s.next.from - belgrade().min)}.` : 'Sesije su završene za danas. Vreme za dnevnik i večernji pregled.';
    const nw = news ? news.instruments.map(ins => ins.items && ins.items[0] ? {sym: ins.symbol, ...ins.items[0]} : null).filter(Boolean).slice(0, 2) : [];
    const t = today(), wd = (new Date(t + 'T12:00').getDay() + 6) % 7, mon = addDays(t, -wd);
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => { const k = addDays(mon, i); return k > t ? '' : k === t ? (okDay(k, min) ? 'g' : 'n') : okDay(k, min) ? 'f' : ''; });
    const metN = days.filter(x => x === 'f' || x === 'g').length;
    const p = pct(d), dn = doneN(d), tot = d.tasks.length;
    const pnl = j ? j.todayPnl : 0;
    return `<p class="dgreet">${hi}, <b>${esc(callName())}</b>. ${sub}</p>
    ${stepCard()}
    <div class="dstats">
      <a class="card dstat2" href="#disciplina"><div class="dsh"><span class="dsi">${dIco('disciplina', 18)}</span><span class="dpl">Disciplina ›</span></div><b class="dsl">Zadaci danas</b>
        <div class="dbig">${dn}<small> od ${tot}</small></div><p class="dsm">${tot ? `<em>${Math.round(p)}%</em> urađeno danas` : 'Dodaj prvi zadatak za danas'}</p>
        <div class="dprog2"><i style="width:${tot ? p : 0}%"></i></div></a>
      <a class="card dstat2" href="#disciplina"><div class="dsh"><span class="dsi">${dIco('krug', 18)}</span><span class="dpl">Istorija ›</span></div><b class="dsl">Niz dana</b>
        <div class="dbig">${st}<small> ${st === 1 ? 'dan' : 'dana'}</small></div><p class="dsm">Minimum ispunjen <em>${metN} od ${wd + 1}</em> ${wd + 1 === 1 ? 'dan' : 'dana'} ove nedelje${w == null ? '' : ` · prosek ${w}%`}</p>
        <div class="d7">${days.map((x, i) => `<i class="${x}" title="${['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'][i]}"></i>`).join('')}</div></a>
      <a class="card dstat2" href="#dnevnik"><div class="dsh"><span class="dsi">${dIco('trading', 18)}</span><span class="dpl">Dnevnik ›</span></div><b class="dsl">Trading danas</b>
        ${j && j.started ? `<div class="dbig">${pnl >= 0 ? '+' : '−'}${nf(Math.abs(pnl), 0)}<small> $</small></div><p class="dsm"><em>${j.todayCount}</em> od ${j.maxTrades} trejdova · rizik ${nf(j.todayRisk, 1)}%</p>
          <div class="dprog2"><i style="width:${Math.min(100, j.todayCount / j.maxTrades * 100)}%"></i></div>`
          : `<div class="dbig">0<small> trejdova</small></div><p class="dsm">Upiši prvi trejd u dnevnik</p><div class="dprog2"><i style="width:0"></i></div>`}</a>
    </div>
    <div class="dmain2 dfill">
      <section class="card" aria-label="Zadaci za danas"><div class="dht"><b>Zadaci za danas</b><a href="#disciplina">Sve</a></div>
        <div class="dtasks">${taskList(d)}</div>${addForm()}
      </section>
      <div class="dcolr">
        <section class="card dnews" aria-label="Vesti dana">
          <div class="dsh"><span class="dnh"><span class="dsi">${dIco('vesti', 18)}</span><span><b>Vesti dana</b><small>${news ? esc(newsDate(news)) + (news.time ? ' · ' + esc(news.time) : '') : ''}</small></span></span><a class="dpl" href="#vesti">Sve vesti ›</a></div>
          ${nw.length ? nw.map(x => `<a class="dnw3" href="#vesti"><span class="dsym">${esc(x.sym)}</span><b>${esc(x.title)}</b><p>${esc(x.text || '')}</p><small>${esc(x.source)}</small></a>`).join('') : `<p class="empty">${news === null ? 'Učitavam vesti…' : 'Vesti trenutno nisu dostupne.'}</p>`}
        </section>
        ${c ? `<a class="card dmc" href="#masterclass"><span><span class="eyebrow">GOLDEN MASTERCLASS</span><b>Strategija i mentorstvo</b><small>Prvih 10 kupaca 150 €, posle toga 250 €</small></span><span class="dmcb">Pogledaj</span></a>` : ''}
      </div>
    </div>`;
  },
  trading() {
    const s = sessions(), j = journal();
    const bal = gc.calc.balance ?? (j && j.balance > 0 ? Math.round(j.balance * 100) / 100 : '');
    const risk = gc.calc.risk ?? 1, sl = gc.calc.sl ?? 200;
    return `<div class="dhead"><h1 class="dh1">Trading</h1><span class="muted" style="font-size:13px">Edukativni alati, nije finansijski savet.</span></div>
    <div class="dg2x">
      <div class="dstack">
        <section class="card" aria-label="Sesije"><div class="dht"><b>Sesije · beogradsko vreme</b><span class="muted">${s.noTrade || ''}</span></div>
          <div class="sessions">${s.list.map(x => `<div class="sess ${x.on ? 'on' : ''}"><span>${x.name}</span><b>${x.range}</b><small>${x.state}</small></div>`).join('')}</div></section>
        <section class="card" aria-label="Kalkulator rizika"><div class="dht"><b>Kalkulator rizika · XAU/USD</b><span class="muted">10 $ po pipu za 1 lot</span></div>
          <div class="inputs">
            <label>Balans ($)<input class="field" id="c-bal" inputmode="decimal" value="${esc(bal)}" placeholder="10000"></label>
            <label>Rizik (%)<input class="field" id="c-risk" inputmode="decimal" value="${esc(risk)}"></label>
            <label>SL (pipa)<input class="field" id="c-sl" inputmode="decimal" value="${esc(sl)}"></label>
          </div><div id="c-out"></div>
          ${j && j.balance > 0 && gc.calc.balance == null ? '<span class="muted" style="font-size:12px">Balans je preuzet iz dnevnika.</span>' : ''}</section>
        <section class="card" aria-label="Dnevnik"><div class="dht"><b>Dnevnik · danas</b><a href="#dnevnik">Ceo dnevnik</a></div>
          ${j ? `<div class="stats">
            <div class="dstat"><span class="eyebrow">TREJDOVI</span><b>${j.todayCount} / ${j.maxTrades}</b></div>
            <div class="dstat"><span class="eyebrow">RIZIK</span><b>${nf(j.todayRisk, 1)}%</b></div>
            <div class="dstat"><span class="eyebrow">P/L</span><b class="${j.todayPnl >= 0 ? 'gold' : ''}">${j.todayPnl >= 0 ? '+' : '−'}${nf(Math.abs(j.todayPnl), 2)} $</b></div></div>
            ${tradeRows(j)}` : '<p class="empty">Dnevnik još nema podataka na ovom uređaju.</p>'}
          <div class="dbtns"><a class="btn" href="#dnevnik">+ Novi unos</a><a class="btn ghost" href="#dnevnik">Ceo dnevnik</a></div></section>
      </div>
      <div class="dstack">
        <section class="card" aria-label="Kalendar"><div class="dht"><b>Kalendar · danas</b><a href="#vesti">Vesti dana</a></div>${calItems()}</section>
        ${eduCard()}
        <section class="card" aria-label="Alati"><div class="dht"><b>Alati</b><span class="muted">Partner: preporuka preko partnerskog linka</span></div>
          ${TOOLS.map(t => `<div class="tool"><span class="t"><b>${esc(t.name)}${t.partner ? '<span class="ptag">partner</span>' : ''}</b><small>${esc(t.desc)}</small></span><span class="tl">${t.links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(t.name)} ${esc(l)}">${t.links.length > 1 ? esc(l) : ''}${EXT}</a>`).join('')}</span></div>`).join('')}</section>
      </div>
    </div>`;
  },
  disciplina() {
    const k = today(), d = pDay(k) || pNew(k), w = week(), st = streak();
    const days = []; for (let i = 6; i >= 0; i--) { const kk = addDays(k, -i), dd = pDay(kk); days.push({n: ['Ned', 'Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub'][new Date(kk + 'T12:00').getDay()], v: dd && dd.tasks.length ? Math.round(pct(dd)) : null}); }
    const min = pSettings().minDay;
    const tabs = `<div class="mtbar ddtabs" role="tablist">${['Danas', 'Istorija', 'Analitika'].map((x, i) => `<button type="button" role="tab" aria-selected="${i === discTab}" data-dp="${i}">${x}</button>`).join('')}</div>`;
    const head = `<div class="dhead"><h1 class="dh1">Disciplina</h1>${tabs}<a class="btn ghost" href="#meni">Podešavanja</a></div>`;
    if (discTab) return `${head}<div class="ddalt ddalt${discTab}">${screens.disciplina().split('<!--body-->')[1]}</div>`;
    return `${head}
    <div class="dg3d">
      <section class="card dcol1" aria-label="Zadaci za danas"><div class="dht"><b>Zadaci za danas</b><span class="muted">Dodir označava urađeno</span></div>
        <div class="dtasks">${taskList(d)}</div>${addForm()}</section>
      <div class="dcol2">
        <div class="stats">
          <div class="card dstat"><span class="eyebrow">DANAS</span><b>${doneN(d)} / ${d.tasks.length}</b></div>
          <div class="card dstat"><span class="eyebrow">NIZ</span><b class="gold">${st} ${st === 1 ? 'dan' : 'dana'}</b></div>
          <div class="card dstat"><span class="eyebrow">NEDELJA</span><b>${w == null ? '–' : w + '%'}</b></div></div>
        <section class="card" aria-label="Ocena dana"><div class="dht"><b>Kako je prošao dan</b><span class="muted">Ocena od 1 do 5</span></div>
          <div class="drate">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-a="rate" data-v="${v}" aria-pressed="${d.rating === v}">${v}</button>`).join('')}</div></section>
        <section class="card dweek" aria-label="Poslednjih 7 dana"><div class="dht"><b>Poslednjih 7 dana</b><span class="muted">Zlatno od ${min}%</span></div>
          <div class="dbars">${days.map(x => `<div><span class="dv">${x.v == null ? '' : x.v + '%'}</span><i class="${x.v != null && x.v >= min ? 'g' : ''}" style="height:${x.v == null ? 4 : Math.max(4, x.v)}%"></i><small>${x.n}</small></div>`).join('')}</div></section>
      </div>
      <section class="card dcol3" aria-label="Večernji pregled">
        ${d.reviewDone ? `<div class="dht"><b>Dan završen</b><button class="link" data-a="review-edit" style="border:0;background:none;cursor:pointer">Izmeni</button></div>
        <p class="quote">${doneN(d)} od ${d.tasks.length} ${d.tasks.length === 1 ? 'zadatka' : 'zadataka'} · ${rv(d)} od 5 odgovora</p>
        ${Q.filter(([id]) => String(d.review[id]).trim()).map(([id, q]) => `<div style="display:flex;flex-direction:column;gap:4px"><span class="muted" style="font-size:12px">${q}</span><span style="white-space:pre-line">${esc(d.review[id])}</span></div>`).join('')}`
        : `<div class="dht"><b>Večernji pregled</b><span class="muted">Čuva se dok kucaš</span></div>
        ${Q.map(([id, q]) => `<label class="q">${q}<textarea class="field" data-r="${id}" rows="2" maxlength="1000">${esc(d.review[id])}</textarea></label>`).join('')}
        <button class="btn" data-a="review-done">Završi dan</button>`}
      </section>
    </div>`;
  }
};
DS.vesti = () => {
  if (news === null) return '<p class="muted">Učitavam vesti…</p>';
  if (!news) return '<p class="sub">Vesti trenutno nisu dostupne. Proveri internet vezu i pokušaj ponovo.</p>';
  const fresh = news.date === today();
  const cal = news.calendar || [];
  return `<p class="dgreet"><b>${esc(newsDate(news))} · ${esc(news.time)}</b> · XAU/USD i EUR/USD, jutarnji pregled${fresh ? '' : ' · Novo izdanje stiže radnim danima u 07:30'}</p>
  <div class="dv3"><div class="dvleft">
    <section class="card inv dvsum" aria-label="Ukratko"><span class="eyebrow">UKRATKO</span><h2>${esc(news.headline)}</h2><p>${esc(news.summary)}</p></section>
    <section class="card dvcal" aria-label="Kalendar za danas">
      <div class="dsh"><span class="dnh"><span class="dsi">${dIco('disciplina', 18)}</span><span><b>Kalendar danas</b><small>Beogradsko vreme</small></span></span>${news.calendarSource ? `<a class="dpl" href="${safeUrl(news.calendarSource.url)}" target="_blank" rel="noopener">Izvor ↗</a>` : ''}</div>
      ${cal.length ? cal.map(e => `<div class="dvev"><b>${esc(e.time)}</b><span><span>${esc(e.event)}</span><small><i class="dvimp${e.impact === 'visok' ? ' hi' : ''}">${esc(e.cur)} · ${esc(e.impact)}</i>${e.note ? esc(e.note) : ''}</small></span></div>`).join('') : '<p class="empty">Nema važnih objava danas.</p>'}
      ${news.ahead ? `<p class="dvahead">${esc(news.ahead)}</p>` : ''}
    </section>
  </div>
  ${news.instruments.map(ins => `<section class="card" aria-label="${esc(ins.symbol)}">
    <div class="dsh"><span class="dnh"><span class="dsi">${dIco('trading', 18)}</span><span><b>${esc(ins.symbol)}</b><small>${(ins.items || []).length} ${(ins.items || []).length === 1 ? 'vest' : 'vesti'}</small></span></span></div>
    ${(ins.items || []).map(it => `<a class="dvit" href="${safeUrl(it.url)}" target="_blank" rel="noopener" title="${esc(it.text)}"><span class="dvt"><b>${esc(it.title)}</b><small>${esc(it.source)} ↗</small></span><p>${esc(it.text)}</p></a>`).join('')}
  </section>`).join('')}</div>
  <p class="muted" style="font-size:12px;margin:0">Vesti su sažeci na srpskom prema navedenim izvorima, sa linkom na original. Edukativni sadržaj, nije finansijski savet. Trgovanje nosi rizik gubitka uloženog kapitala.</p>`;
};
DS.edukacija = () => {
  eduCheck();
  const a = edu.access, open = a ? EDU.length : EDU_FREE;
  const LKI = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  return `<p class="dgreet"><b>Golden Masterclass</b> · ${EDU.length} interaktivnih lekcija, od osnova svećice do rizika i veličine lota</p>
  <div class="de2">
    <div class="dvleft">
      <section class="card ${a ? '' : 'inv'} deacc" aria-label="Pristup">
        <span class="eyebrow">PRISTUP</span>
        <div class="dbig">${open}<small> od ${EDU.length} lekcija</small></div>
        <div class="dprog2"><i style="width:${open / EDU.length * 100}%"></i></div>
        <p>${a ? 'Imaš pristup svim lekcijama.' : `Lekcije 1 i 2 su besplatne. Svih ${EDU.length} dobijaš uz Golden Masterclass.`}</p>
        ${a ? '' : '<a class="dmcb" href="#masterclass">Pogledaj Masterclass</a><small>Već si kupio? Prijavi se istim mailom koji si koristio na Gumroadu.</small>'}
      </section>
      <a class="card destart" href="#l1"><span class="dsi">${dIco('masterclass', 18)}</span><span><b>Počni od prve lekcije</b><small>1. ${EDU[0][0]} · ${EDU[0][1]}</small></span><span class="dpl">Otvori ›</span></a>
      <p class="muted" style="font-size:12px;margin:0">Edukativni sadržaj, nije finansijski savet. Trgovanje nosi rizik gubitka uloženog kapitala.</p>
    </div>
    <div class="degrid">${EDU.map(([t, d], i) => { const n = i + 1, ok = n <= EDU_FREE || a;
      return `<a class="card deles${ok ? '' : ' lock'}" href="#l${n}"><span class="den">${n}</span><span class="det"><b>${t}</b><small>${d}</small></span><span class="des">${n <= EDU_FREE && !a ? '<i>Besplatno</i>' : ok ? 'Otvori ›' : a === null ? '' : LKI}</span></a>`; }).join('')}</div>
  </div>`;
};
DS.krug = () => {
  const pillars = [['MINDSET', 'Kako misliš'], ['DISCIPLINE', 'Šta radiš svaki dan'], ['SKILLS', 'Šta znaš da uradiš'], ['CREATION', 'Šta stvaraš'], ['FREEDOM', 'Kuda te to vodi']];
  const tile = (href, ext, ico, t, d) => `<a class="dtile" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="dsq">${ico}</span><span class="dtt"><b>${t}</b><small>${d}</small></span>${CHEV}</a>`;
  return `<div class="dkrug">
    <section class="card dkhero"><img src="crown.png" alt="The Golden Circle kruna"><h1 class="dh1">Build the person.<br><i>Build the life.</i></h1><p class="sub dsub">Pet koraka The Golden Circle. Svaki gradi sledeći.</p>
      <div class="dpath">${pillars.map(([p, d], i) => `<div><i>${i + 1}</i><span><b>${p}</b><small>${d}</small></span></div>`).join('')}</div></section>
    <section class="dtiles" aria-label="Ekosistem">
      ${tile('#snake', false, `<svg class="dico" aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M4 16c0-3 3-3 5-3s5 0 5-3-3-3-5-3"/><path d="M14 10c3 0 6 1 6 4s-3 4-6 4H8"/><circle cx="8.5" cy="7" r=".6"/></svg>`, 'Snake', 'Igra The Golden Circle')}
      ${tile(LINKS.discord, true, `<svg class="dico" aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M7 7c3-1 7-1 10 0l2 9c-2 1.5-4 2-4 2l-1-2c-1 .3-3 .3-4 0l-1 2s-2-.5-4-2z"/><circle cx="9.5" cy="12.5" r="1"/><circle cx="14.5" cy="12.5" r="1"/></svg>`, 'Discord', 'Zajednica The Golden Circle')}
      ${tile(LINKS.instagram, true, `<svg class="dico" aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.5"/><path d="M16.5 7.5h.01"/></svg>`, 'Instagram', '@onegoldenboyy')}
      ${tile('#kartica', false, `<svg class="dico" aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><rect x="3.5" y="6" width="17" height="12" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.5 1.7-2 3-2s2.4.5 3 2M14 10h4M14 13h3"/></svg>`, 'Kontakt', 'Digitalna kartica')}
    </section></div>`;
};
DS.biznis = () => {
  const c = campaign();
  const P = [
    ['#masterclass', false, 'masterclass', 'Golden Masterclass', 'Forex edukacija i mentorstvo. Prvih 10: 150 €, posle toga 250 €.', 'od 150 €', 'Pogledaj ponudu', true],
    [LINKS.clarity, true, 'mindset', 'Golden Clarity', 'PDF sa AI promptovima za kreatore: jasnoća brenda, sadržaj i zarada.', '19,99 €', 'Kupi', false],
    [LINKS.starter, true, 'vesti', 'Golden Starter Kit', 'Forex vodič za početnike.', 'Besplatno', 'Preuzmi', false]];
  return `<div class="dhead"><div><h1 class="dh1">Biznis</h1><p class="sub">Proizvodi The Golden Circle.</p></div>${c ? `<span class="dpill">${dIco('masterclass', 16)} Prvih 10 po 150 €</span>` : ''}</div>
  <div class="dprods">${P.map(([h, ext, ic, n, d, pr, cta, hi]) => `<a class="dprod${hi ? ' hi' : ''}" href="${h}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="dsq${hi ? ' dark' : ''}">${dIco(ic, 26)}</span><b>${n}</b><small>${d}</small><span class="dprice">${pr}</span><span class="dbtn2">${cta}</span></a>`).join('')}</div>`;
};
const railSync = () => {
  const act = current === 'meni' ? 'meni' : current === 'masterclass' ? 'biznis' : current === 'mindset' ? 'pocetna' : /^l\d$/.test(current) ? 'edukacija' : (EMBEDS[current] || current);
  let on = null;
  document.querySelectorAll('.rail a[data-tab]').forEach(a => { if (a.dataset.tab === act) { a.setAttribute('aria-current', 'page'); on = a; } else a.removeAttribute('aria-current'); });
  const sp = $('.rail-spot'); if (sp) { sp.style.opacity = on ? 1 : 0; if (on) sp.style.transform = `translateY(${on.offsetTop}px)`; }
  const nm = String(gc.name || '').trim();
  const av = $('#rail-av'); if (av) av.innerHTML = `<span class="dav">${esc((nm[0] || '·').toLocaleUpperCase('sr-Latn'))}</span><span><b>${esc(nm.split(/\s+/)[0] || 'Nalog')}</b><small>${gc.theme === 'light' ? 'Svetla tema' : 'Tamna tema'}</small></span>`;
};

/* ---------- nalog: prijava, registracija, nova lozinka ---------- */
let authMode = 'login', authMsg = '', authEmail = '', authBusy = false;
const AUTH_PTS = [['disciplina', 'Zadaci i večernji pregled'], ['trading', 'Kalkulator rizika i dnevnik trejdova'], ['vesti', 'Vesti za XAU/USD i EUR/USD svakog jutra']];
const GO = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17M15 7l5 5-5 5"/></svg>';
const ARRL = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M19 12H5M10 7l-5 5 5 5"/></svg>';
const authField = (id, label, type, ac, extra = '') => `<label class="af" for="${id}"><span>${label}</span><input id="${id}" type="${type}" autocomplete="${ac}" ${extra}></label>`;
const authScreen = () => {
  const err = authMsg ? `<p class="aerr" role="alert">${esc(authMsg)}</p>` : '';
  const crown = '<span class="acrown"><img src="crown.png" alt=""></span>';
  let card, backBtn;
  if (authMode === 'signup') {
    card = `<form class="acard" data-f="auth-signup" novalidate>
      <div class="ahd"><h2>Novi nalog</h2>${crown}</div>
      ${authField('a-name', 'Ime', 'text', 'given-name', 'maxlength="40" autocapitalize="words" required')}
      ${authField('a-email', 'Email', 'email', 'email', `value="${esc(authEmail)}" required`)}
      ${authField('a-pass', 'Lozinka (najmanje 8 znakova)', 'password', 'new-password', 'minlength="8" required')}
      ${err}
      <div class="abot"><span class="anote">Pravljenjem naloga prihvataš<br><a href="legal.html#uslovi">Uslove</a> i <a href="legal.html#privatnost">Privatnost</a></span><button class="ago" type="submit"${authBusy ? ' disabled' : ''}>Napravi${GO}</button></div>
    </form>`;
    backBtn = ['login', 'Već imaš nalog? Prijava', ARRL];
  } else if (authMode === 'reset') {
    card = `<form class="acard" data-f="auth-reset" novalidate>
      <div class="ahd"><h2>Nova lozinka</h2>${crown}</div>
      <p class="atext">Upiši mail naloga. Poslaćemo ti link za novu lozinku.</p>
      ${authField('a-email', 'Email', 'email', 'email', `value="${esc(authEmail)}" required`)}
      ${err}
      <div class="abot"><span></span><button class="ago" type="submit"${authBusy ? ' disabled' : ''}>Pošalji${GO}</button></div>
    </form>`;
    backBtn = ['login', 'Nazad na prijavu', ARRL];
  } else if (authMode === 'newpass') {
    card = `<form class="acard" data-f="auth-newpass" novalidate>
      <div class="ahd"><h2>Postavi lozinku</h2>${crown}</div>
      ${authField('a-pass', 'Nova lozinka (najmanje 8 znakova)', 'password', 'new-password', 'minlength="8" required')}
      ${err}
      <div class="abot"><span></span><button class="ago" type="submit"${authBusy ? ' disabled' : ''}>Sačuvaj${GO}</button></div>
    </form>`;
    backBtn = null;
  } else if (authMode === 'sent') {
    card = `<div class="acard">
      <div class="ahd"><h2>Proveri mail</h2>${crown}</div>
      <p class="atext">Poslali smo link na <b>${esc(authEmail)}</b>. Otvori ga na ovom uređaju i nalog je spreman.</p>
      <p class="atext muted2">Ako mail ne stigne za par minuta, pogledaj i folder Spam.</p>
    </div>`;
    backBtn = ['login', 'Nazad na prijavu', ARRL];
  } else {
    card = `<form class="acard" data-f="auth-login" novalidate>
      <div class="ahd"><h2>Prijava</h2>${crown}</div>
      ${authField('a-email', 'Email', 'email', 'username', `value="${esc(authEmail)}" required`)}
      ${authField('a-pass', 'Lozinka', 'password', 'current-password', 'required')}
      <button type="button" class="aforgot" data-a="auth-mode" data-v="reset">Zaboravljena lozinka?</button>
      ${err}
      <div class="abot"><span class="anote">Nemaš nalog?<br><button type="button" class="alink" data-a="auth-mode" data-v="signup">Napravi ga</button></span><button class="ago" type="submit"${authBusy ? ' disabled' : ''}>Uđi${GO}</button></div>
    </form>`;
    backBtn = ['signup', 'Napravi nalog', '+'];
  }
  return `<div class="auth">
    <div class="ahero">
      <img class="alogo" src="crown.png" alt="The Golden Circle kruna">
      <h1 class="atitle">Welcome to<br><i>The Golden Circle</i></h1>
      <p class="asub">Disciplina, trading i tvoj proces na jednom mestu. Prijavi se i nastavi svoj proces, na telefonu ili računaru.</p>
      <ul class="apts">${AUTH_PTS.map(([k, t]) => `<li><span>${dIco(k, 18)}</span>${t}</li>`).join('')}</ul>
    </div>
    <div class="astack">${card}${backBtn ? `<button type="button" class="aback" data-a="auth-mode" data-v="${backBtn[0]}"><span class="adot"></span>${backBtn[1]}<span class="aplus" aria-hidden="true">${backBtn[2]}</span></button>` : ''}</div>
    <p class="afoot">SET THE STANDARD. LIVE BY THE CODE.</p>
  </div>`;
};
const authSet = (mode, m = '') => { authMode = mode; authMsg = m; authBusy = false; render(); setTimeout(() => view.querySelector('.acard input')?.focus(), 30); };
const afterLogin = async () => {
  await GCSync.syncAll();
  Object.assign(gc, read(GC, {}));
  if (!gc.calc) gc.calc = {};
  applyTheme();
  authMode = 'login'; authMsg = '';
  location.hash = location.hash && !/access_token|error/.test(location.hash) ? location.hash : '#pocetna';
  route();
};

/* ---------- ruter ---------- */
const TABS = ['pocetna', 'disciplina', 'trading', 'biznis', 'krug'];
let current = 'pocetna', lastTab = 'pocetna', wanted = '';
const render = (keepScroll) => {
  const y = window.scrollY;
  if (current === 'auth') {
    document.documentElement.classList.toggle('desk', isDesk());
    document.body.classList.add('auth-open'); document.body.classList.remove('menu-open', 'embed-open');
    document.documentElement.classList.add('nobar');
    view.innerHTML = authScreen();
    return;
  }
  document.body.classList.remove('auth-open');
  const desk = isDesk() && current !== 'prijava';
  document.documentElement.classList.toggle('desk', isDesk());
  const lesD = desk && /^l\d$/.test(current);
  view.innerHTML = !desk ? screens[current]() : lesD ? deskTop() + `<div class="dles">${screens[current]()}</div>` : current in EMBEDS ? screens[current]() : deskTop() + (DS[current] ? DS[current]() : `<div class="dcol dcols dc-${current}">${screens[current]()}</div>`);
  railSync();
  view.classList.toggle('home', !desk && current === 'pocetna');
  view.classList.toggle('trd', !desk && current === 'trading');
  document.body.classList.toggle('menu-open', current === 'meni' || current === 'prijava');
  document.body.classList.toggle('embed-open', current in EMBEDS && !lesD);
  document.documentElement.classList.toggle('nobar', (current === 'meni' || current === 'prijava' || (current in EMBEDS && !lesD)));
  const act = EMBEDS[current] || (current === 'masterclass' ? 'biznis' : current === 'edukacija' ? 'trading' : ['mindset', 'vesti'].includes(current) ? 'pocetna' : current);
  document.querySelectorAll('.tabbar a').forEach(a => a.dataset.tab === act ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  { const tb = document.querySelector('.tabbar'), ix = [...tb.querySelectorAll('a')].findIndex(a => a.dataset.tab === act); tb.classList.toggle('none', ix < 0); if (ix >= 0) tb.style.setProperty('--i', ix); }
  if (current === 'trading') updateCalc();
  if (/^l\d$/.test(current)) eduFill();
  fit();
  if (keepScroll) window.scrollTo(0, y);
};
// Računar: crni kontejner je fiksan, sadržaj se razvuče ili smanji da ga tačno popuni
const fit = () => {
  view.style.zoom = ''; view.style.height = ''; view.style.paddingLeft = '';
  const de = document.documentElement, b = document.body;
  if (!de.classList.contains('desk') || b.classList.contains('embed-open') || b.classList.contains('auth-open')) return;
  if (view.querySelector('.dles')) return;
  const pl = parseFloat(getComputedStyle(view).paddingLeft) || 0;
  for (let i = 0; i < 3; i++) {
    const z = parseFloat(view.style.zoom) || 1, cs = getComputedStyle(view), H = view.parentElement.clientHeight - parseFloat(cs.marginTop) - parseFloat(cs.marginBottom);
    const need = view.scrollHeight * z;
    if (need <= H + 1) break;
    const nz = z * H / need * 0.99;
    if (nz < (current === 'vesti' ? 0.72 : current === 'disciplina' ? 0.7 : 0.9)) { view.style.zoom = ''; view.style.height = ''; view.style.paddingLeft = ''; break; } // radije skrol nego sitna slova
    view.style.zoom = nz; view.style.height = (H / nz) + 'px'; view.style.paddingLeft = (pl / nz) + 'px'; // razmak od trake ostaje isti
  }
};
let fitT; addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fit, 60); });
const route = () => {
  if (location.hash === '#process') history.replaceState(null, '', '#disciplina');
  if (location.hash !== '#meni') menuSub = '';
  if (location.hash === '#meni' && !push.loaded) pushLoad().then(() => current === 'meni' && render(true));
  const h = location.hash.slice(1);
  current = ['meni', 'masterclass', 'mindset', 'vesti', 'edukacija'].includes(h) || h in EMBEDS || TABS.includes(h) ? h : 'pocetna';
  if (GCSync.ready && !GCSync.user) { current = 'auth'; render(); window.scrollTo(0, 0); return; }
  if (!gc.name) { if (current !== 'pocetna') wanted = current; current = 'prijava'; }
  if (TABS.includes(current)) lastTab = current;
  if (toolsOpen) setTools(false);
  render();
  window.scrollTo(0, 0);
};

/* ---------- akcije ---------- */
let tt;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
const mutateToday = fn => { const k = today(); const d = pDay(k) || pNew(k); fn(d); pSave(k, d); };
const applyTheme = () => { document.documentElement.dataset.theme = gc.theme === 'light' ? 'light' : 'dark'; document.querySelector('meta[name=theme-color]').content = gc.theme === 'light' ? '#F7F3EA' : '#111111'; };

const num = id => { const v = String($(id)?.value ?? '').replace(/\s/g, '').replace(',', '.'); return v === '' ? NaN : Number(v); };
function updateCalc() {
  const out = $('#c-out'); if (!out) return;
  const r = calc(num('#c-bal'), num('#c-risk'), num('#c-sl'));
  if (!r) { out.innerHTML = '<p class="empty">Unesi balans, rizik i stop loss.</p>'; return; }
  if (r.lots < 0.01) { out.innerHTML = `<p class="warn">Rizik od ${nf(r.target, 2)} $ je manji od minimalne pozicije 0.01 lot za ovaj SL.</p>`; return; }
  out.innerHTML = `<div class="result">
    <div><span class="muted" style="font-size:11px">Veličina pozicije</span><div class="big gold">${r.lots.toFixed(2)} lot</div></div>
    <div class="r"><span>Rizik <b>${nf(r.risk, 2)} $</b></span><span>TP 1:3 <b>${nf(r.tp, 2)} $</b></span><span class="muted">1 pip = 0,10 $</span></div>
  </div>`;
}

view.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'review-done') {
    clearTimeout(rt);
    mutateToday(d => { view.querySelectorAll('textarea[data-r]').forEach(t => { d.review[t.dataset.r] = t.value; }); d.reviewDone = true; });
    render(true); toast('Dan je završen');
  } else if (a === 'review-edit') {
    mutateToday(d => { d.reviewDone = false; }); render(true);
  } else if (a === 'step-add') {
    const s = stepFromYesterday(); if (!s) return;
    mutateToday(d => d.tasks.unshift({id: Date.now(), name: s.slice(0, 120), cat: '', prio: 2, status: 'todo', dur: '', note: ''}));
    render(true); toast('Korak je dodat kao zadatak');
  } else if (a === 'step-dismiss') {
    gc.stepDismissed = addDays(today(), -1); saveGc(); render(true);
  } else if (a === 'del') {
    const i = +b.dataset.i;
    mutateToday(d => { d.tasks.splice(i, 1); });
    render(true); toast('Zadatak obrisan');
  } else if (a === 'toggle') {
    const i = +b.dataset.i;
    mutateToday(d => { const t = d.tasks[i]; if (t) t.status = t.status === 'done' ? 'todo' : 'done'; });
    render(true);
  } else if (a === 'auth-mode') {
    const em = view.querySelector('#a-email'); if (em) authEmail = em.value.trim();
    authSet(b.dataset.v);
  } else if (a === 'logout') {
    if (!confirm('Odjavi se sa ovog uređaja? Tvoji podaci ostaju sačuvani u nalogu.')) return;
    GCSync.signOut().then(() => { for (const k of Object.keys(gc)) delete gc[k]; Object.assign(gc, {theme: 'dark', calc: {}, name: ''}); applyTheme(); current = 'auth'; history.replaceState(null, '', location.pathname + '#pocetna'); authSet('login'); window.scrollTo(0, 0); });
  } else if (a === 'rate') {
    const v = +b.dataset.v; mutateToday(d => { d.rating = d.rating === v ? 0 : v; }); render(true);
  } else if (a === 'review-open') {
    reviewOpen = true; render(true); view.querySelector('[aria-label="Večernji pregled"]')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  } else if (a === 'cal') {
    calOff = Math.min(0, calOff + +b.dataset.v); histDay = ''; render(true);
  } else if (a === 'hday') {
    histDay = histDay === b.dataset.k ? '' : b.dataset.k; render(true);
  } else if (a === 'p-export') {
    const days = {}; for (let i = 0; i < localStorage.length; i++) { const kk = localStorage.key(i); if (kk.startsWith(P + 'day:')) { const d = read(kk); if (d) days[kk.slice(P.length + 4)] = d; } }
    const blob = new Blob([JSON.stringify({app: 'PROCESS', version: 1, exportedAt: new Date().toISOString(), settings: pSettingsRaw(), days}, null, 1)], {type: 'application/json'});
    const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = `golden-circle-disciplina-${today()}.json`; l.click();
    toast('Kopija je sačuvana');
  } else if (a === 'push') {
    pushSet(b.dataset.v, !push[b.dataset.v]);
  } else if (a === 'msub') {
    menuSub = b.dataset.v; render(); scrollTo(0, 0);
  } else if (a === 'min') {
    const s = pSettingsRaw(); s.minDay = Math.min(100, Math.max(5, s.minDay + +b.dataset.v)); write(P + 'settings', s); render(true);
  } else if (a === 'tpl-del') {
    const s = pSettingsRaw(); s.template.splice(+b.dataset.i, 1); write(P + 'settings', s); render(true);
  } else if (a === 'focus-add') {
    if ($('#nt')) $('#nt').focus(); else { location.hash = '#pocetna'; setTimeout(() => $('#nt')?.focus(), 120); }
  } else if (a === 'theme') {
    gc.theme = b.dataset.v === 'light' ? 'light' : 'dark'; saveGc(); applyTheme(); render(true);
  }
});
view.addEventListener('submit', e => {
  const f = e.target.dataset.f;
  if (f && f.startsWith('auth-')) {
    e.preventDefault();
    if (authBusy) return;
    const v = id => (view.querySelector(id)?.value || '');
    const email = v('#a-email').trim(), pass = v('#a-pass'), name = cleanName(v('#a-name'));
    if (email) authEmail = email;
    const fail = m => { authBusy = false; authMsg = m; render(); };
    if (f !== 'auth-newpass' && !/^\S+@\S+\.\S+$/.test(email)) return fail('Upiši ispravan mail.');
    if ((f === 'auth-signup' || f === 'auth-newpass') && pass.length < 8) return fail('Lozinka mora imati najmanje 8 znakova.');
    if (f === 'auth-login' && !pass) return fail('Upiši lozinku.');
    if (f === 'auth-signup' && !name) return fail('Upiši ime.');
    authBusy = true; authMsg = ''; render();
    const job = f === 'auth-login' ? GCSync.signIn(email, pass).then(afterLogin)
      : f === 'auth-signup' ? GCSync.signUp(email, pass, name).then(d => d && d.session ? afterLogin() : authSet('sent'))
      : f === 'auth-reset' ? GCSync.reset(email).then(() => authSet('sent'))
      : GCSync.newPassword(pass).then(() => { toast('Lozinka je promenjena'); return afterLogin(); });
    job.catch(err => fail(err.message || 'Nešto nije u redu. Pokušaj ponovo.'));
    return;
  }
  if (f === 'login' || f === 'rename') {
    e.preventDefault();
    const n = cleanName($(f === 'login' ? '#name' : '#rn').value);
    if (!n) return;
    gc.name = n; delete gc.voc; saveGc();
    if (f === 'login') { const to = wanted || 'pocetna'; wanted = ''; location.hash = to; route(); } else { toast('Ime je sačuvano'); }
    return;
  }
  if (f === 'tpl-add') {
    e.preventDefault();
    const n = $('#tn').value.trim(); if (!n) return;
    const s = pSettingsRaw(); s.template.push({name: n.slice(0, 120), cat: $('#tc').value.trim().slice(0, 40)}); write(P + 'settings', s);
    render(true); $('#tn')?.focus(); return;
  }
  if (f !== 'add') return;
  e.preventDefault();
  const n = $('#nt').value.trim(); if (!n) return;
  mutateToday(d => d.tasks.push({id: Date.now(), name: n.slice(0, 120), cat: '', prio: 2, status: 'todo', dur: '', note: ''}));
  render(true); $('#nt')?.focus(); toast('Zadatak dodat');
});
let rt;
view.addEventListener('change', async e => {
  const t = e.target; if (t.dataset.ps !== 'import' || !t.files[0]) return;
  try {
    const j = JSON.parse(await t.files[0].text()); if (!j.days || typeof j.days !== 'object') throw 0;
    let n = 0;
    for (const [k, d] of Object.entries(j.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !d || !Array.isArray(d.tasks)) continue;
      const o = pDay(k);
      if (!o || (d.updatedAt || '') > (o.updatedAt || '')) { write(P + 'day:' + k, {...pNew(k), ...d, review: {...EMPTY_REVIEW, ...d.review}}); n++; }
    }
    if (j.settings && Array.isArray(j.settings.template)) { const s = pSettingsRaw(); s.template = j.settings.template.filter(x => x && typeof x.name === 'string' && x.name.trim()).map(x => ({name: x.name.trim(), cat: String(x.cat || '')})); if (+j.settings.minDay) s.minDay = Math.min(100, Math.max(1, +j.settings.minDay)); write(P + 'settings', s); }
    toast(`Vraćeno dana: ${n}`); render(true);
  } catch (_) { toast('Fajl nije ispravna kopija'); }
  t.value = '';
});
view.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.ps === 'minDay' || t.dataset.ps === 'template') {
    const s = pSettingsRaw();
    if (t.dataset.ps === 'minDay') { const v = Math.round(+t.value); if (!(v >= 1 && v <= 100)) return; s.minDay = v; }
    else s.template = t.value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0]).map(([name, cat]) => ({name: name.slice(0, 120), cat: (cat || '').slice(0, 40)}));
    write(P + 'settings', s); return;
  }
  if (t.dataset.r) {
    clearTimeout(rt);
    const id = t.dataset.r, v = t.value;
    rt = setTimeout(() => mutateToday(d => { d.review[id] = v; }), 400);
  } else if (t.id && t.id.startsWith('c-')) {
    const map = {'c-bal': 'balance', 'c-risk': 'risk', 'c-sl': 'sl'};
    const v = num('#' + t.id);
    gc.calc[map[t.id]] = Number.isFinite(v) ? v : undefined;
    if (map[t.id] === 'balance' && t.value.trim() === '') delete gc.calc.balance;
    saveGc(); updateCalc();
  }
});

/* osvežavanje: tajmeri sesija i promene iz drugih alata */
const idle = () => !toolsOpen && (!view.contains(document.activeElement) || document.activeElement === view);
setInterval(() => { if ((current === 'pocetna' || current === 'trading') && idle()) render(true); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { loadNews(); if (idle()) render(true); } });
window.addEventListener('storage', e => { if (e.key && (e.key.startsWith('process:') || e.key === 'gtj:v2') && idle()) render(true); });
window.addEventListener('hashchange', route);
{ // Telefon: traka se smanji dok skroluješ nadole, vrati se kad kreneš nagore
  let lastY = 0; const tb = document.querySelector('.tabbar');
  addEventListener('scroll', () => { const y = window.scrollY, dy = y - lastY; if (Math.abs(dy) < 6) return; tb.classList.toggle('mini', dy > 0 && y > 40 && y + innerHeight < document.documentElement.scrollHeight - 4); lastY = y; }, {passive: true});
  addEventListener('hashchange', () => { tb.classList.remove('mini'); lastY = 0; });
}
DESK.addEventListener('change', () => { if (toolsOpen) setTools(false); render(true); });

applyTheme();
GCSync.onChange(() => { Object.assign(gc, read(GC, {})); if (!gc.calc) gc.calc = {}; applyTheme(); if (idle() && current !== 'auth') render(true); });
GCSync.onAuth(ev => {
  if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED') { edu.access = null; edu.cache = Object.create(null); }
  if (ev === 'PASSWORD_RECOVERY') { authSet('newpass'); current = 'auth'; render(); }
});
view.innerHTML = '<div class="aload"><img src="crown.png" alt=""></div>';
GCSync.init().then(({user}) => {
  // Stara GitHub adresa: prvo sačuvaj podatke na nalog, pa prebaci na Vercel
  if (/github\.io$/.test(location.hostname)) {
    const go = () => location.replace('https://golden-circle-liard.vercel.app/' + location.hash);
    if (!user) return go();
    Promise.resolve().then(() => GCSync.syncAll()).then(() => GCSync.flush()).catch(() => {}).finally(go);
    setTimeout(go, 6000);
    return;
  }
  const h = location.hash;
  if (/error_description|error=/.test(h)) {
    const p = new URLSearchParams(h.slice(1));
    history.replaceState(null, '', location.pathname);
    authMsg = /expired/i.test(p.get('error_code') || p.get('error_description') || '') ? 'Link je istekao. Pošalji novi.' : 'Link nije ispravan. Pokušaj ponovo.';
  }
  if (user && authMode === 'newpass') { current = 'auth'; render(); loadNews(); return; }
  if (/type=recovery/.test(h) && user) { history.replaceState(null, '', location.pathname); current = 'auth'; authMode = 'newpass'; render(); loadNews(); return; }
  if (/access_token/.test(h)) history.replaceState(null, '', location.pathname + '#pocetna');
  if (user) return afterLogin().then(loadNews);
  route(); loadNews();
}).catch(() => { route(); loadNews(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dp]'); if (!b) return;
  discTab = +b.dataset.dp; render(); scrollTo(0, 0);
});
}

// Telefon: bez zumiranja (štipanje i dupli tap), aplikacija se ponaša kao prava aplikacija
['gesturestart', 'gesturechange'].forEach(e => document.addEventListener(e, ev => ev.preventDefault(), {passive: false}));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});

// Telefon: vesti se šire na dodir, polja pregleda rastu sa tekstom
document.addEventListener('click', e => {
  const b = e.target.closest('.nmore'); if (!b) return;
  const art = b.closest('.nart'), open = art.classList.toggle('open');
  b.setAttribute('aria-expanded', open); b.textContent = open ? 'Prikaži manje' : 'Prikaži više';
});
document.addEventListener('input', e => {
  const t = e.target; if (t.tagName !== 'TEXTAREA' || document.documentElement.classList.contains('desk')) return;
  t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px';
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mt]'); if (!b) return;
  const w = b.closest('.mtabs'); w.dataset.t = b.dataset.mt;
  w.querySelectorAll('[data-mt]').forEach(x => x.setAttribute('aria-selected', x === b));
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mp]'); if (!b) return;
  mindTab = +b.dataset.mp; const w = b.closest('.mpage'); w.dataset.p = mindTab;
  w.querySelectorAll('[data-mp]').forEach(x => x.setAttribute('aria-selected', x === b)); scrollTo(0, 0);
});
// Alat unutar aplikacije: sakrij njegov naslov jer aplikacija već ima gornju traku
document.addEventListener('load', e => {
  const f = e.target; if (!f.classList || !f.classList.contains('embed')) return;
  try {
    const d = f.contentDocument; if (!d || d.getElementById('gc-embed-css')) return;
    const st = d.createElement('style'); st.id = 'gc-embed-css';
    st.textContent = 'header .brand{display:none!important}header:has(> nav:empty),header:not(:has(> :not(.brand))){display:none!important}';
    if (d.querySelector('header > nav') && getComputedStyle(d.querySelector('header > nav')).position === 'fixed') st.textContent += 'header{padding:0!important;border:0!important;min-height:0!important;height:0!important;overflow:visible!important}';
    d.head.appendChild(st);
  } catch (_) {}
}, true);

// Snake u aplikaciji: nedeljna TOP 5 lista ide preko naloga (igra šalje poruke, aplikacija priča sa bazom)
window.addEventListener('message', async e => {
  const d = e.data, fr = document.querySelector('iframe.embed');
  if (!d || typeof d.gc !== 'string' || e.origin !== location.origin || !fr || e.source !== fr.contentWindow) return;
  if (!/^(easy|normal|hard)$/.test(d.speed || '')) return;
  const reply = rows => fr.contentWindow.postMessage({gc: 'snake-top', speed: d.speed, rows}, location.origin);
  if (!window.GCSync || !GCSync.user) return reply(null);
  try {
    if (d.gc === 'snake-score' && Number.isInteger(d.score) && d.score > 0) await GCSync.snakeSubmit(d.speed, d.score);
    if (d.gc === 'snake-score' || d.gc === 'snake-top') reply(await GCSync.snakeTop(d.speed));
  } catch (_) { reply(null); }
});
