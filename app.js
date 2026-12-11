/* FOVA SRL — clienti, scadenze, fatturato e listini per il giro di Venezia e provincia. I dati restano sul dispositivo. */
{
'use strict';
const VERSION = '3.1.0';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayStr = () => ymd(new Date());
const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const daysSince = s => Math.round((parseD(todayStr()) - parseD(s)) / 864e5);
const MESI = ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
const fmtD = (s, approx) => { const d = parseD(s); return approx ? MESI[d.getMonth()] + ' ' + d.getFullYear() : d.getDate() + ' ' + MESI[d.getMonth()] + ' ' + d.getFullYear(); };
const eur = (n, dec) => (n || 0).toLocaleString('it-IT', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 }) + ' €';
const dist = (a, b) => { const R = 6371e3, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const fmtM = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const num = s => { const n = parseFloat(String(s).replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const ICON = {
  nav: '<path d="M3 11 21 3l-8 18-2-8z"/>',
  tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  fb: '<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
  wine: '<path d="M8 2h8l-.5 6a3.5 3.5 0 0 1-7 0z"/><path d="M12 11.5V20M8 21h8"/>',
  pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const ic = (k, s) => `<svg class="i" viewBox="0 0 24 24"${s ? ` style="width:${s}px;height:${s}px"` : ''}>${ICON[k]}</svg>`;
const GLASS = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M8 2h8l-.5 6a3.5 3.5 0 0 1-7 0z"/><path d="M12 11.5V20M8 21h8"/></svg>';
const GMAIL = 'https://mail.google.com/mail/?authuser=nicola.mauroveniceandwine@gmail.com';

const FASI = ['prospect','visitato','assaggio fissato','campione inviato','proposta inviata','inserito in carta','ordine'];
const REL = { cliente: 'Cliente', trattativa: 'Trattativa', lead: 'Lead', pista: 'Pista' };
const TIPI_EV = { visita: 'Visita', assaggio: 'Assaggio', campione: 'Campione', proposta: 'Proposta', ordine: 'Ordine', carta: 'In carta', nota: 'Nota' };
const DISTS = ['Pretzhof', 'Atelier', 'VinGlou', 'Wine Independent', 'Nevio Scala', 'Lusenti', 'Rarefratte', 'Malgaribelle', 'Adagio', 'Altro'];
const DEF = { soglia: 60, preavviso: 15, ferma: 21, alertR: 50, obiettivo: 40000, dalAnno: 2027, storico: { 2025: 9740 }, provv: 10, raggio: 300, mapMode: 'tutto', consulenze: [], seen: {}, layers: { cli: 1, tra: 1, top: 1, alt: 0, lm: 1 } };

const LANDMARKS = [
  ['Ponte di Rialto',45.43803,12.33591],['Mercato di Rialto',45.43930,12.33410],['Piazza San Marco',45.43411,12.33863],
  ['Stazione Santa Lucia',45.44115,12.32097],['Piazzale Roma',45.43820,12.31815],['Ponte dell’Accademia',45.43178,12.32895],
  ['Campo Santa Margherita',45.43398,12.32347],['Campo San Polo',45.43773,12.32966],['Frari',45.43697,12.32641],
  ['San Giacomo dell’Orio',45.44022,12.32618],['Ghetto',45.44530,12.32640],['Ormesini',45.44560,12.32900],
  ['Strada Nova',45.44273,12.33303],['Santi Giovanni e Paolo',45.43950,12.34180],['Fondamente Nove',45.44270,12.34030],
  ['Santa Maria Formosa',45.43770,12.34120],['Arsenale',45.43460,12.35050],['Via Garibaldi',45.43120,12.35370],
  ['Riva degli Schiavoni',45.43350,12.34350],['Zattere',45.42950,12.32610],['Punta della Dogana',45.43050,12.33560],
  ['Campo Santo Stefano',45.43290,12.33100],['Giudecca – Palanca',45.42710,12.32940],['Lido – Santa Maria Elisabetta',45.41780,12.36930],
  ['Murano – Vetrai',45.45530,12.35130],['Burano – Piazza Galuppi',45.48530,12.41720],
  ['Mestre – Piazza Ferretto',45.49060,12.24280],['Stazione di Mestre',45.48250,12.23180],['Via Piave',45.48650,12.23750],
  ['Forte Marghera',45.47860,12.25560],['Marghera – Piazza Mercato',45.47080,12.22560],['Parco San Giuliano',45.47270,12.27400],
];

/* ---------- archivio sul dispositivo ---------- */
const DB = {
  db: null,
  async open() {
    if (!('indexedDB' in window)) return;
    this.db = await new Promise((res, rej) => { const r = indexedDB.open('fova', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }).catch(() => null);
  },
  async get(k) {
    if (!this.db) { try { return JSON.parse(localStorage.getItem('fova_' + k)); } catch { return null; } }
    return new Promise(res => { const r = this.db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result ?? null); r.onerror = () => res(null); });
  },
  async set(k, v) {
    if (!this.db) { try { localStorage.setItem('fova_' + k, JSON.stringify(v)); } catch {} return; }
    return new Promise(res => { try { const t = this.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; } catch { res(); } });
  },
};
const timers = {};
const saveLater = (k, ms = 400) => { clearTimeout(timers[k]); timers[k] = setTimeout(() => DB.set(k, k === 'rel' ? R : k === 'geo' ? G : k === 'list' ? LIST : S), ms); };

/* ---------- stato ---------- */
let LOC = [], BY = {}, R = {}, G = {}, S = {}, LIST = { listini: [], aggiornato: '' };
let me = null, follow = false, watchId = null, wake = null;
const alerted = new Set();

function venues() { return LOC; }
function relOf(id) { return R[id] || null; }
function posOf(v) { const r = R[v.id]; if (r && r.pos) return [r.pos[0], r.pos[1], 'manuale']; return G[v.id] || null; }
function rebuildIndex() {
  BY = {}; LOC = LOC.filter(v => !v.custom);
  for (const v of LOC) BY[v.id] = v;
  for (const id in R) if (!BY[id]) { const r = R[id]; const v = { id, n: r.n || 'Locale senza nome', a: r.a || '', z: r.z || 'Da collegare', k: r.k || '', v: 1, custom: true }; LOC.push(v); BY[id] = v; }
}

/* ordini, ritmo e valore */
const ordersOf = id => { const r = R[id]; if (!r) return []; const src = r.gruppo && R[r.gruppo] ? R[r.gruppo] : r; return src.ordini || []; };
function visits(id) {
  const os = ordersOf(id).slice().sort((a, b) => a.d.localeCompare(b.d)); const out = [];
  for (const o of os) { const last = out[out.length - 1]; if (last && (parseD(o.d) - parseD(last.d)) / 864e5 <= 10) { last.imp += o.imp || 0; last.d2 = o.d; } else out.push({ d: o.d, imp: o.imp || 0, approx: o.approx }); }
  return out;
}
function stats(id) {
  const vs = visits(id), r = R[id] || {};
  const last = vs.length ? vs[vs.length - 1] : null;
  const lastD = last ? (last.d2 || last.d) : null;
  const real = vs.filter(v => !v.approx);
  let cad = null; if (real.length >= 2) { let s = 0; for (let i = 1; i < real.length; i++) s += (parseD(real[i].d) - parseD(real[i - 1].d2 || real[i - 1].d)) / 864e5; cad = Math.round(s / (real.length - 1)); }
  const cadUse = +r.ciclo || (cad ? Math.max(21, Math.min(90, cad)) : S.soglia);
  const withImp = real.filter(v => v.imp > 0);
  const avg = withImp.length ? withImp.reduce((s, v) => s + v.imp, 0) / withImp.length : 0;
  let y12 = 0; for (const o of ordersOf(id)) if (o.imp && daysSince(o.d) <= 365) y12 += o.imp;
  return { last, lastD, approx: last && last.approx, cad, cadUse, avg, y12, n: vs.length };
}
function urg(v) {
  const r = relOf(v.id); if (!r || r.nascosto) return null;
  if (r.rel === 'cliente') {
    const st = stats(v.id); if (!st.lastD) return { k: 'nd', txt: 'Nessun ordine registrato', days: null, st };
    const d = daysSince(st.lastD);
    if (d > 180) return { k: 'perso', days: d, st, txt: `Fermo da ${Math.floor(d / 30)} mesi: da riconquistare` };
    const ritmo = st.cad ? `ordina ogni ~${st.cadUse} gg` : `soglia ${st.cadUse} gg`;
    if (d >= st.cadUse) return { k: 'rit', days: d, st, txt: `${d} giorni dall'ultimo ordine · ${ritmo}` };
    if (d >= st.cadUse - S.preavviso) return { k: 'pre', days: d, st, txt: `Tra ${st.cadUse - d} gg è ora di ripassare · ${ritmo}` };
    return { k: 'ok', days: d, st, txt: `Ultimo ordine ${d} gg fa · ${ritmo}` };
  }
  if (r.prossimo && r.prossimo.d) { const d = daysSince(r.prossimo.d); if (d >= 0) return { k: 'rit', days: d, txt: d ? `Passo scaduto da ${d} gg` : 'Passo previsto oggi' }; }
  const all = [...(r.eventi || [])]; const e = all.reduce((m, x) => (!m || x.d > m.d ? x : m), null);
  if (e) { const d = daysSince(e.d); return d >= S.ferma ? { k: 'pre', days: d, txt: `Ferma da ${d} giorni` } : { k: 'ok', days: d, txt: `Ultimo contatto ${d} gg fa` }; }
  return null;
}
const UCOL = { rit: 'var(--rit)', pre: 'var(--pre)', ok: 'var(--ok)', nd: '#8a8a8a', perso: '#7a5560' };
const ULAB = { rit: 'Ripassa', pre: 'Presto', ok: 'Ok', nd: '—', perso: 'Ferma' };

/* punteggio dei locali nuovi: quanto sono propensi */
const TIPO_P = { 'Enoteca / wine bar / vendita vini': 30, 'Bacaro': 28, 'Osteria / trattoria': 26, 'Bistrot': 25, 'Ristorante / ristorazione': 20, 'Ristorante / bar di hotel': 20, 'Bar': 13, 'Pub / birreria': 8, 'Pizzeria': 8, 'Ristorazione internazionale': 6, 'Caffetteria / bar': 6, 'Ristorazione veloce': 2 };
function score(v) {
  const why = [], r = relOf(v.id); let s = 10;
  const tp = TIPO_P[v.k]; if (tp != null) { s = tp; why.push([tp, v.k]); }
  if (v.ct === 'Carta dedicata') { s += 18; why.push([18, 'Carta dei vini pubblicata']); } else if (v.ct === 'Menu con sezione vini') { s += 10; why.push([10, 'Menu con sezione vini']); }
  if (v.v) { s += 10; why.push([10, 'Attività con riscontro online']); }
  const soc = (v.fb ? 1 : 0) + (v.ig ? 1 : 0); if (v.w) { s += 4; why.push([4, 'Sito ufficiale']); } if (soc) { s += 3 * soc; why.push([3 * soc, 'Attivo sui social']); }
  if (/natural|biolog|biodinam|vini artigian|vignaiol/.test(norm((v.d || '') + ' ' + (v.no || '')))) { s += 12; why.push([12, 'Le fonti citano vini naturali o artigianali']); }
  if (/chius/.test(norm(v.s))) { s -= 40; why.push([-40, 'Possibile chiusura segnalata']); }
  const p = posOf(v); if (p) { let n = 0; for (const id in R) { if (R[id].rel !== 'cliente' || id === v.id) continue; const q = BY[id] && posOf(BY[id]); if (q && dist(p, q) < 300) n++; } if (n) { s += 6; why.push([6, n === 1 ? 'Un tuo cliente a meno di 300 m' : `${n} tuoi clienti a meno di 300 m`]); } }
  const lv = r && r.live;
  if (lv) { const add = (c, n, t) => { if (c) { s += n; why.push([n, t]); } };
    add(lv.carta === 'ampia', 8, 'Dal vivo: carta vini ampia'); add(lv.carta === 'assente', -4, 'Dal vivo: carta vini assente');
    add(lv.nat === 'sì', 10, 'Dal vivo: già vini naturali o bio'); add(lv.aff === 'alta', 6, 'Dal vivo: locale pieno');
    add(lv.voto === 3, 15, 'Tuo giudizio: ottimo'); add(lv.voto === 1, -15, 'Tuo giudizio: scarso'); }
  return { n: Math.max(0, Math.min(100, Math.round(s))), why };
}
const scoreCache = new Map();
const sc = v => { let x = scoreCache.get(v.id); if (!x) { x = score(v); scoreCache.set(v.id, x); } return x; };
const scLabel = n => n >= 60 ? 'Propenso: vale la pena entrare' : n >= 45 ? 'Da considerare' : 'Bassa priorità';
const scCol = n => n >= 60 ? '#0f6d75' : n >= 45 ? '#4f9ca2' : '#9dbcbf';
function kind(v) {
  const r = relOf(v.id);
  if (r && r.nascosto) return 'hid';
  if (r && r.rel === 'cliente') return 'cli';
  if (r && (r.rel === 'trattativa' || r.rel === 'pista' || r.rel === 'lead')) return 'tra';
  return v.v && sc(v).n >= 55 ? 'top' : 'alt';
}
const KCOL = { cli: 'var(--cli)', tra: 'var(--tra)', top: '#0f6d75', alt: '#b3aca0', hid: '#ccc' };

/* ---------- fatturato ---------- */
function revenue(year) {
  const p = S.provv / 100, m = Array(12).fill(0), mc = Array(12).fill(0), byC = {}, byD = {}; let imp = 0, cons = 0;
  for (const id in R) for (const o of R[id].ordini || []) {
    if (!o.imp || !o.d.startsWith(String(year))) continue;
    imp += o.imp; m[parseD(o.d).getMonth()] += o.imp * p; byC[id] = (byC[id] || 0) + o.imp; const dd = o.dist || 'Altro'; byD[dd] = (byD[dd] || 0) + o.imp;
  }
  for (const c of S.consulenze || []) if (c.d.startsWith(String(year))) { cons += +c.imp || 0; mc[parseD(c.d).getMonth()] += +c.imp || 0; }
  return { imp, provv: imp * p, cons, tot: imp * p + cons, m, mc, byC, byD };
}
function years() { const ys = new Set([new Date().getFullYear()]); for (const id in R) for (const o of R[id].ordini || []) if (o.imp) ys.add(+o.d.slice(0, 4)); for (const c of S.consulenze || []) ys.add(+c.d.slice(0, 4)); if (new Date().getMonth() === 11) ys.add(new Date().getFullYear() + 1); return [...ys].sort(); }
let viewYear = new Date().getFullYear();
function goalInfo(y) {
  const rv = revenue(y), goal = y >= S.dalAnno ? S.obiettivo : 0, now = new Date();
  const cur = y === now.getFullYear(), past = y < now.getFullYear(), mNow = cur ? now.getMonth() + now.getDate() / 31 : past ? 12 : 0;
  const pace = goal * mNow / 12, left = Math.max(0, goal - rv.tot), monthsLeft = Math.max(1, 12 - Math.floor(mNow));
  const prev = revenue(y - 1), prevTot = prev.tot || (S.storico[y - 1] || 0) * S.provv / 100;
  const delta = prevTot && rv.tot ? Math.round((rv.tot / prevTot - 1) * 100) : null;
  return { rv, goal, cur, past, pace, left, needM: left / monthsLeft, needSales: left / monthsLeft / (S.provv / 100), prevTot, delta };
}
function moneyCard() {
  const y = new Date().getFullYear(), g = goalInfo(y), m = new Date().getMonth();
  const mesi = g.rv.m.map((x, i) => x + g.rv.mc[i]), meseNow = mesi[m], target = S.obiettivo / 12;
  return `<div class="money">
    <div class="k">Guadagnato nel ${y} · provvigione ${S.provv}%</div>
    <div class="big eur">${eur(g.rv.tot)}${g.delta != null ? ` <small>${g.delta >= 0 ? '+' : ''}${g.delta}% sul ${y - 1}</small>` : ''}</div>
    <div class="fig" style="height:110px"><svg id="mchart" aria-label="Guadagno mese per mese"></svg></div>
    <div class="line"><span>${MESI[m]}: <b class="eur">${eur(meseNow)}</b>${y >= S.dalAnno ? ` su ${eur(target)} al mese` : ` · dal ${S.dalAnno} servono ${eur(target)} al mese`}</span><button id="money" style="border:0;background:none;color:#fff;font-weight:700;padding:6px 0">Grafico annuale ›</button></div>
  </div>`;
}
function drawMonthly() {
  const s = $('#mchart'); if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const y = new Date().getFullYear(), rv = revenue(y), vals = rv.m.map((x, i) => x + rv.mc[i]), m = new Date().getMonth();
  const target = y >= S.dalAnno ? S.obiettivo / 12 : 0, mx = Math.max(...vals, target, 1) * 1.15, bw = W / 12; let h = '';
  const yC = v => H - 18 - (v / mx) * (H - 30);
  vals.forEach((v, i) => { const top = yC(v); h += `<rect x="${i * bw + bw * .18}" y="${top}" width="${bw * .64}" height="${H - 18 - top}" rx="3" fill="${i === m ? '#f3c14b' : i < m ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.15)'}"/>`;
    if (v >= 1 && W > 300) h += `<text x="${i * bw + bw / 2}" y="${top - 3}" text-anchor="middle" font-size="9" fill="rgba(255,255,255,.85)">${Math.round(v)}</text>`;
    h += `<text x="${i * bw + bw / 2}" y="${H - 4}" text-anchor="middle" font-size="10" font-weight="${i === m ? 700 : 400}" fill="rgba(255,255,255,${i === m ? 1 : .7})">${'GFMAMGLASOND'[i]}</text>`; });
  if (target) h += `<line x1="0" x2="${W}" y1="${yC(target)}" y2="${yC(target)}" stroke="rgba(255,255,255,.6)" stroke-dasharray="4 4"/><text x="${W - 2}" y="${yC(target) - 4}" text-anchor="end" font-size="10" fill="#fff">obiettivo mese ${Math.round(target)} €</text>`;
  s.innerHTML = h;
}
const mRO = new ResizeObserver(() => drawMonthly());
function drawChart() {
  const s = $('#chart'); if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const rv = revenue(viewYear), vals = rv.m.map((x, i) => x + rv.mc[i]); let cum = 0; const cums = vals.map(x => cum += x);
  const goal = viewYear >= S.dalAnno ? S.obiettivo : 0, max = Math.max(goal, cum, 1) * 1.05, mx = Math.max(...vals, 1), bw = W / 12, now = new Date();
  const lastM = viewYear === now.getFullYear() ? now.getMonth() : viewYear < now.getFullYear() ? 11 : -1;
  let h = ''; const yC = v => H - 16 - (v / max) * (H - 24);
  vals.forEach((v, i) => { const bh = (v / mx) * (H - 40) * .55; h += `<rect x="${i * bw + bw * .2}" y="${H - 16 - bh}" width="${bw * .6}" height="${bh}" rx="2" fill="rgba(255,255,255,${i <= lastM ? .35 : .12})"/>`;
    h += `<text x="${i * bw + bw / 2}" y="${H - 3}" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.75)">${'GFMAMGLASOND'[i]}</text>`; });
  if (goal) h += `<line x1="0" y1="${yC(0)}" x2="${W}" y2="${yC(goal)}" stroke="rgba(255,255,255,.45)" stroke-dasharray="4 4"/>`;
  if (lastM >= 0) { const pts = cums.slice(0, lastM + 1).map((c, i) => `${i * bw + bw / 2},${yC(c)}`).join(' '); h += `<polyline points="${bw / 2},${yC(0)} ${pts}" fill="none" stroke="#f3c14b" stroke-width="3" stroke-linejoin="round"/>`;
    h += `<circle cx="${lastM * bw + bw / 2}" cy="${yC(cums[lastM])}" r="5" fill="#f3c14b" stroke="#fff" stroke-width="2"/>`; }
  s.innerHTML = h;
}
const chartRO = new ResizeObserver(() => drawChart());

/* ---------- oggi: dove passare ---------- */
function suggestions() {
  const out = [];
  for (const v of venues()) {
    const r = relOf(v.id); if (!r || r.nascosto || r.gruppo) continue; const u = urg(v); if (!u) continue;
    let val = 0, why = '', pot = 0;
    if (r.rel === 'cliente') {
      const st = u.st; if (!st || !st.lastD) continue; const due = daysSince(st.lastD) / st.cadUse; if (due < .8) continue;
      const avg = st.avg || 400; pot = avg * S.provv / 100; val = avg * Math.min(due, 2) * (u.k === 'perso' ? .45 : 1);
      why = `Ultimo ordine ${daysSince(st.lastD)} gg fa${st.cad ? ` (di solito ogni ${st.cadUse})` : ''}${st.avg ? ` · media ${eur(st.avg)}` : ''}`;
    } else if (r.prossimo && r.prossimo.d && daysSince(r.prossimo.d) >= -2) { val = 500; pot = 0; why = (r.prossimo.txt || 'Passo fissato') + ' · ' + fmtD(r.prossimo.d); }
    else continue;
    const p = posOf(v), d = me && p ? dist(me, p) : null; if (d != null) val /= 1 + d / 1500;
    out.push({ v, val, why, pot, d, u });
  }
  if (me) for (const x of nearby(me, 400)) if (x.k === 'top' && !relOf(x.v.id)) { const n = sc(x.v).n; if (n >= 60) out.push({ v: x.v, val: n * 6 / (1 + x.d / 1500), why: `Locale nuovo, propenso (${n}/100)`, pot: 0, d: x.d, nuovo: true }); }
  return out.sort((a, b) => b.val - a.val);
}
function renderOggi() {
  const sug = suggestions(), top = sug.slice(0, 3), topIds = new Set(top.map(x => x.v.id));
  const due = [];
  for (const v of venues()) { if (kind(v) !== 'cli' || (R[v.id] || {}).gruppo || topIds.has(v.id)) continue; const u = urg(v); if (u && (u.k === 'rit' || u.k === 'pre')) due.push([v, u]); }
  due.sort((a, b) => b[1].days - a[1].days);
  const dd = v => { const p = posOf(v); return me && p ? fmtM(dist(me, p)) : ''; };
  $('#oggi').innerHTML = `<button class="gear" data-go="altro" aria-label="Impostazioni">${ic('gear')}</button>
  <h1>Oggi</h1><p class="sub">${fmtD(todayStr())}</p>
  ${moneyCard()}
  <h2 class="sec">Dove passare${me ? ' da qui' : ''}</h2>
  ${top.length ? top.map((x, i) => `<button class="sug" data-open="${esc(x.v.id)}" style="border-left-color:${x.nuovo ? '#0f6d75' : x.u ? UCOL[x.u.k] : 'var(--cli)'}"><span class="n">${i + 1}</span><span><b>${esc(x.v.n)}</b><small>${esc(x.why)}</small></span><span class="m">${x.d != null ? fmtM(x.d) : ''}</span></button>`).join('') : '<p class="empty">Nessun cliente in scadenza.</p>'}
  ${!me ? '<button class="btn sm" id="use-gps">' + ic('pin', 18) + 'Ordina per vicinanza</button>' : ''}
  <h2 class="sec">Da ripassare <span>${due.length}</span></h2>
  ${due.length ? due.map(([v, u]) => `<button class="row" data-open="${esc(v.id)}"><span class="d" style="color:${UCOL[u.k]}"><b>${u.days}</b><small>giorni</small></span><span class="t"><b>${esc(v.n)}</b></span><span class="m">${dd(v)}</span></button>`).join('') : '<p class="empty">Nessun altro cliente in scadenza.</p>'}`;
  const mc = $('#mchart'); if (mc) { mRO.disconnect(); mRO.observe(mc); drawMonthly(); }
  updBadge();
}
$('#oggi').addEventListener('click', e => {
  if (e.target.closest('#use-gps')) { startGPS(); toast('Cerco la tua posizione…'); }
  if (e.target.closest('#money')) { viewYear = new Date().getFullYear(); revenueDialog(); }
});
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { closeSheet(); closeDlg(); showView(g.dataset.go); } });
function revenueDialog() {
  const rv = revenue(viewYear), p = S.provv / 100;
  const cs = Object.entries(rv.byC).sort((a, b) => b[1] - a[1]), ds = Object.entries(rv.byD).sort((a, b) => b[1] - a[1]);
  const mx = cs.length ? cs[0][1] : 1;
  const g = goalInfo(viewYear);
  dialog(`<div class="money" style="margin-bottom:12px"><div class="yr">${years().map(yy => `<button data-yr="${yy}" aria-pressed="${yy === viewYear}">${yy}</button>`).join('')}</div>
    <div class="k">Guadagno ${viewYear}</div><div class="big eur">${eur(rv.tot)}${g.goal ? ` <small>su ${eur(g.goal)}</small>` : ''}</div>
    <div class="line"><span>Venduto <b class="eur">${eur(rv.imp)}</b></span>${rv.cons ? `<span>Consulenze <b class="eur">${eur(rv.cons)}</b></span>` : ''}${g.prevTot ? `<span>${viewYear - 1}: <b class="eur">${eur(g.prevTot)}</b>${g.delta != null ? ` (${g.delta >= 0 ? '+' : ''}${g.delta}%)` : ''}</span>` : ''}</div>
    <div class="fig" style="height:110px"><svg id="chart"></svg></div>
    ${g.goal && g.left > 0 && !g.past ? `<div class="need">${g.cur ? `Oggi dovresti essere a ${eur(g.pace)}. ` : ''}Per i ${eur(g.goal)} servono <b class="eur">${eur(g.needM)}</b> al mese, cioè <b class="eur">${eur(g.needSales)}</b> di vendite al mese.</div>` : !g.goal ? `<div class="need">Obiettivo dal ${S.dalAnno}: ${eur(S.obiettivo)}, cioè ${eur(S.obiettivo / 12)} al mese, circa ${eur(S.obiettivo / 12 / (S.provv / 100))} di vendite al mese.</div>` : ''}</div>
    <h2 class="sec">Per cliente</h2>${cs.map(([id, v]) => `<button class="row" data-open="${esc(id)}" style="display:block"><b style="display:block">${esc(BY[id] ? BY[id].n : id)}</b><span class="eur" style="color:var(--mut);font-size:14px">venduto ${eur(v)} · provvigione <b style="color:var(--ink)">${eur(v * p)}</b></span><span style="display:block;height:6px;border-radius:3px;background:var(--bg);margin-top:6px"><i style="display:block;height:100%;width:${v / mx * 100}%;background:var(--cli);border-radius:3px"></i></span></button>`).join('') || '<p class="empty">Nessun ordine.</p>'}
    <h2 class="sec">Per distributore</h2>${ds.map(([d, v]) => `<div class="row"><span class="t"><b>${esc(d)}</b></span><span class="m"><b class="eur">${eur(v)}</b>${eur(v * p)} provv.</span></div>`).join('')}
    <div class="btnrow" style="margin-top:12px"><button class="btn" data-go="altro">Consulenze e obiettivo</button><button class="btn" data-close>Chiudi</button></div>`);
  requestAnimationFrame(drawChart);
}
$('#dlg').addEventListener('click', e => { const y = e.target.closest('[data-yr]'); if (y) { viewYear = +y.dataset.yr; revenueDialog(); } });

/* ---------- mappa ---------- */
let map, gLm, gPro, gRel, meMk, meCirc;
function initMap() {
  map = L.map('map', { zoomControl: false, preferCanvas: true }).setView([45.4375, 12.3358], 15);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: 'anonymous', attribution: '© OpenStreetMap' }).addTo(map);
  gLm = L.layerGroup().addTo(map); gPro = L.layerGroup().addTo(map); gRel = L.layerGroup().addTo(map);
  map.on('moveend', () => { if (!follow) renderNear(); map.getPane('markerPane').classList.toggle('lm-off', map.getZoom() < 14); });
  drawLandmarks();
}
function drawLandmarks() {
  gLm.clearLayers();
  for (const [n, la, lo] of LANDMARKS) L.marker([la, lo], { icon: L.divIcon({ className: '', html: `<span class="lm">${esc(n)}</span>`, iconSize: null }), interactive: false, keyboard: false, zIndexOffset: -1000 }).addTo(gLm);
}
const RENDER = L.canvas({ padding: .3, tolerance: 6 });
function drawMarkers() {
  scoreCache.clear(); if (!map) return; gPro.clearLayers(); gRel.clearLayers();
  for (const v of venues()) {
    const k = kind(v); if (!visible(v, k)) continue;
    const p = posOf(v); if (!p) continue;
    if (k === 'top' || k === 'alt') {
      const n = sc(v).n, top = k === 'top';
      L.circleMarker([p[0], p[1]], { renderer: RENDER, radius: top ? (n >= 60 ? 8 : 6.5) : 4, color: '#fff', weight: top ? 1.5 : 1, fillColor: top ? scCol(n) : '#b3aca0', fillOpacity: top ? .95 : .7 }).on('click', () => openSheet(v.id)).addTo(gPro);
    } else {
      const u = urg(v), rk = u ? (u.k === 'nd' || u.k === 'perso' ? '' : ' ring-' + u.k) : '', cls = k === 'cli' ? 'cli' : (R[v.id].rel === 'trattativa' ? 'tra' : 'pis');
      const sz = cls === 'cli' ? 30 : cls === 'tra' ? 24 : 22;
      L.marker([p[0], p[1]], { icon: L.divIcon({ className: '', html: `<div class="mk ${cls}${rk}${p[2] === 'zona' ? ' approx' : ''}">${cls === 'cli' ? GLASS : ''}</div>`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }), zIndexOffset: cls === 'cli' ? 1000 : 500, title: v.n }).on('click', () => openSheet(v.id)).addTo(gRel);
    }
  }
  renderNear(); updBadge();
}
function setMe(p) {
  me = p; if (!map) return;
  if (!meMk) { meMk = L.marker(p, { icon: L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }), zIndexOffset: 2000, interactive: false }).addTo(map); meCirc = L.circle(p, { radius: S.raggio, color: '#1a73e8', weight: 1.5, dashArray: '6 6', fillOpacity: .04, interactive: false }).addTo(map); }
  meMk.setLatLng(p); meCirc.setLatLng(p); meCirc.setRadius(S.raggio);
  if (follow) map.setView(p, Math.max(map.getZoom(), 16), { animate: true });
}
function drawChips() { $('#layers').innerHTML = [['tutto', 'Tutti i locali'], ['attivi', 'Solo clienti attivi']].map(([k, t]) => `<button class="chip" data-m="${k}" aria-pressed="${S.mapMode === k}">${t}</button>`).join(''); }
$('#layers').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; S.mapMode = b.dataset.m; saveLater('set'); drawChips(); drawMarkers(); });
function visible(v, k) { if (k === 'hid') return false; if (S.mapMode === 'attivi') { if (k !== 'cli') return false; const st = stats(R[v.id].gruppo || v.id); return st.lastD && daysSince(st.lastD) <= 365; } return true; }
$('#q').addEventListener('input', () => {
  const q = norm($('#q').value.trim()), box = $('#sres');
  if (q.length < 2) { box.classList.add('hide'); return; }
  const res = venues().filter(v => kind(v) !== 'hid' && norm(v.n + ' ' + v.a + ' ' + v.z + ' ' + ((R[v.id] || {}).ragione || '')).includes(q)).sort((a, b) => (kind(b) === 'cli') - (kind(a) === 'cli') || b.v - a.v).slice(0, 12);
  box.innerHTML = res.length ? res.map(v => `<button data-id="${esc(v.id)}"><b>${esc(v.n)}</b><br><small>${esc([REL[(R[v.id] || {}).rel], v.k, v.z, v.a].filter(Boolean).join(' · '))}${posOf(v) ? '' : ' · senza posizione'}</small></button>`).join('') : '<button disabled>Nessun locale trovato</button>';
  box.classList.remove('hide');
});
$('#sres').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (!b) return; $('#sres').classList.add('hide'); $('#q').value = ''; $('#q').blur(); goTo(b.dataset.id); });
function goTo(id) { const v = BY[id], p = v && posOf(v); showView('mappa'); if (p) { setFollow(false); map.setView([p[0], p[1]], 18); } openSheet(id); }

/* ---------- GPS e avvisi ---------- */
function startGPS() {
  if (!navigator.geolocation) { toast('Questo dispositivo non fornisce la posizione.'); return; }
  if (watchId == null) watchId = navigator.geolocation.watchPosition(onPos, err => { $('#gps-s').textContent = err.code === 1 ? 'Posizione non autorizzata' : 'GPS non disponibile'; if (err.code === 1) { setFollow(false); toast('Consenti la posizione a FOVA nelle impostazioni del telefono.'); } }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
function setFollow(on) {
  follow = on; $('#b-follow').classList.toggle('on', on);
  if (on) { startGPS(); $('#near').classList.remove('min'); if (me) setMe(me); if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => {}); }
  else if (wake) { wake.release().catch(() => {}); wake = null; }
  renderNear();
}
let lastOggi = 0;
function onPos(pos) {
  const p = [pos.coords.latitude, pos.coords.longitude];
  $('#gps-s').textContent = 'GPS ±' + Math.round(pos.coords.accuracy) + ' m';
  setMe(p); renderNear(); checkAlerts(p);
  if (curView === 'oggi' && Date.now() - lastOggi > 20000) { lastOggi = Date.now(); renderOggi(); }
}
$('#b-follow').addEventListener('click', () => setFollow(!follow));
$('#b-fit').addEventListener('click', () => { setFollow(false); map.setView([45.4375, 12.3358], 14); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (follow && 'wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => {}); checkUpdate(); } });
function nearby(center, radius) {
  const out = [];
  for (const v of venues()) { const k = kind(v); if (!visible(v, k)) continue; const p = posOf(v); if (!p) continue; const d = dist(center, p); if (d <= radius) out.push({ v, k, d }); }
  return out.sort((a, b) => a.d - b.d);
}
function renderNear() {
  if (!map) return;
  const center = follow && me ? me : (() => { const c = map.getCenter(); return [c.lat, c.lng]; })();
  const list = nearby(center, S.raggio);
  const nc = list.filter(x => x.k === 'cli').length;
  $('#near-t').textContent = (follow && me ? 'Intorno a te' : 'Intorno al centro mappa') + ` · ${nc} clienti, ${list.length} locali`;
  $('#radius').innerHTML = [150, 300, 600, 1200].map(r => `<button data-r="${r}" aria-pressed="${S.raggio === r}">${r < 1000 ? r + ' m' : '1,2 km'}</button>`).join('');
  $('#near-l').innerHTML = list.length ? list.slice(0, 40).map(x => vRow(x.v, x.d)).join('') : `<div class="empty" style="margin:6px">Nessun locale posizionato in questo raggio.${countPos() < 50 ? ' Le posizioni si stanno ancora caricando.' : ''}</div>`;
}
function vRow(v, d) {
  const k = kind(v), u = urg(v), s = (k === 'top' || k === 'alt') ? sc(v).n : null;
  const right = u ? `<span class="pill" style="background:${UCOL[u.k]}">${ULAB[u.k]}</span>` : s != null ? `<span class="score" style="border-color:${scCol(s)};color:${scCol(s)}">${s}</span>` : '';
  return `<button class="row" data-open="${esc(v.id)}"><span style="width:12px;height:12px;border-radius:50%;flex:none;background:${KCOL[k]}"></span><span class="t"><b>${esc(v.n)}</b><small>${esc([REL[(relOf(v.id) || {}).rel] || '', v.k, u ? u.txt : ''].filter(Boolean).join(' · '))}</small></span><span class="m">${d != null ? fmtM(d) : ''}</span>${right}</button>`;
}
$('#radius').addEventListener('click', e => { const b = e.target.closest('button[data-r]'); if (!b) return; e.stopPropagation(); S.raggio = +b.dataset.r; saveLater('set'); if (meCirc) meCirc.setRadius(S.raggio); renderNear(); });
$('#near').querySelector('header').addEventListener('click', () => $('#near').classList.toggle('min'));
$('#near').querySelector('.grab').addEventListener('click', () => $('#near').classList.toggle('min'));
document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) { closeDlg(); openSheet(b.dataset.open); } });
function checkAlerts(p) {
  for (const x of nearby(p, S.alertR)) {
    if (alerted.has(x.v.id)) continue; const u = urg(x.v); let msg = null;
    if (x.k === 'cli' && u && (u.k === 'rit' || u.k === 'pre' || u.k === 'perso')) msg = `Sei davanti a ${x.v.n}: ${u.txt.toLowerCase()}.`;
    else if (x.k === 'tra' && u && u.k !== 'ok') msg = `${x.v.n}: ${u.txt.toLowerCase()}.`;
    else if (x.k === 'top' && sc(x.v).n >= 60) msg = `${x.v.n} è a ${fmtM(x.d)}: locale propenso (${sc(x.v).n}/100).`;
    if (msg) { alerted.add(x.v.id); toast(msg, x.v.id); if (navigator.vibrate) navigator.vibrate([120, 80, 120]); break; }
  }
}
let toastT;
function toast(msg, id) { const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${id ? `<button data-open="${esc(id)}">Apri</button>` : ''}`; t.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), 8000); }
$('#toast').addEventListener('click', () => $('#toast').classList.add('hide'));

/* ---------- scheda locale ---------- */
let curId = null;
function ensureRel(id) { if (!R[id]) R[id] = { id, stato: 'prospect' }; return R[id]; }
function link(href, cls, icon, label) { return href ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${ic(icon)}${label}</a>` : `<span>${ic(icon)}${label}</span>`; }
function openSheet(id) {
  const v = BY[id]; if (!v) return; curId = id;
  const r = relOf(id) || {}, k = kind(v), p = posOf(v), u = urg(v);
  const relTxt = REL[r.rel] || (k === 'top' ? 'Nuovo propenso' : 'Locale');
  $('#sh-h').innerHTML = `<button class="x" id="sh-x" aria-label="Chiudi">${ic('x')}</button><h2>${esc(v.n)}</h2>
    <div class="meta"><span class="pill" style="background:${KCOL[k]}">${esc(relTxt)}</span> ${esc([r.ragione, v.k, v.z].filter(Boolean).join(' · '))}${me && p ? ' · ' + fmtM(dist(me, p)) : ''}</div>
    <div class="meta">${esc(v.a || 'Indirizzo non indicato')}${!p ? ' · non ancora sulla mappa' : p[2] === 'zona' ? ' · posizione approssimata' : ''}</div>`;
  let top = '';
  if (r.rel === 'cliente') {
    const st = stats(r.gruppo || id), base = r.gruppo && BY[r.gruppo] ? `<p class="sub">Ordini registrati su ${esc(BY[r.gruppo].n)} (stessa società).</p>` : '';
    top = `<div class="verdict" style="background:${u ? UCOL[u.k] : 'var(--lag)'}"><div class="n">${u && u.days != null ? u.days : '–'}</div><div><b>${esc(u ? u.txt : 'Nessun ordine registrato')}</b><small>${st.lastD ? 'Ultimo ordine ' + esc(fmtD(st.lastD, st.approx)) : 'Registra il primo ordine qui sotto'}</small></div></div>${base}
      <div class="stats"><div><b class="eur">${eur(st.y12)}</b><small>venduto 12 mesi</small></div><div><b class="eur">${st.avg ? eur(st.avg) : '–'}</b><small>ordine medio</small></div><div><b>${st.cadUse} gg</b><small>${st.cad ? 'ritmo di riordino' : 'soglia (senza storico)'}</small></div></div>`;
  } else if (r.rel) {
    top = `<div class="verdict" style="background:${u ? UCOL[u.k] : 'var(--tra)'}"><div class="n">${u && u.days != null ? u.days : '–'}</div><div><b>${esc(u ? u.txt : 'Nessun contatto registrato')}</b><small>Fase: ${esc(r.stato || 'prospect')}${r.prossimo && r.prossimo.d ? ' · prossimo passo ' + esc(fmtD(r.prossimo.d)) : ''}</small></div></div>`;
  } else { const s = sc(v); top = `<div class="verdict" style="background:${scCol(s.n)}"><div class="n">${s.n}</div><div><b>${scLabel(s.n)}</b><small>Quanto è propenso, su 100</small></div></div><ul class="reasons">${s.why.map(([n, t]) => `<li>${esc(t)} <b>${n > 0 ? '+' : ''}${n}</b></li>`).join('')}</ul>`; }
  const dest = p ? `${p[0]},${p[1]}` : encodeURIComponent(v.n + ' ' + v.a + ' Venezia');
  const tel = (v.p || '').replace(/[^\d+]/g, '');
  const ev = [...(r.eventi || []), ...(r.ordini || []).map(o => ({ ...o, tipo: 'ordine' }))].sort((a, b) => b.d.localeCompare(a.d));
  const lv = r.live || {};
  const seg = (f, opts) => `<div class="seg" data-live="${f}">${opts.map(o => `<button aria-pressed="${String(lv[f]) === String(o[0])}" data-val="${o[0]}">${o[1]}</button>`).join('')}</div>`;
  $('#sh-b').innerHTML = top + `
  <div class="big2"><button class="o" data-ev="visita">Segna visita</button><a href="https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=walking" target="_blank" rel="noopener">${ic('nav')}Indicazioni</a></div>
  <div class="mini">${tel ? `<a href="tel:${esc(tel)}">${ic('tel', 18)}${esc(v.p)}</a>` : ''}${v.c ? `<a href="${esc(v.c)}" target="_blank" rel="noopener">${ic('wine', 18)}Carta vini</a>` : ''}${v.ig ? `<a href="${esc(v.ig)}" target="_blank" rel="noopener">${ic('ig', 18)}Instagram</a>` : ''}${v.fb ? `<a href="${esc(v.fb)}" target="_blank" rel="noopener">${ic('fb', 18)}Facebook</a>` : ''}${v.w ? `<a href="${esc(v.w)}" target="_blank" rel="noopener">${ic('web', 18)}Sito</a>` : ''}${(r.docs || []).map(d => `<a href="${esc(d[1])}" target="_blank" rel="noopener">${esc(d[0])}</a>`).join('')}<button data-ev="nota">Nota</button></div>
  ${r.rel === 'cliente' ? '<p class="sub" style="font-size:13px;margin-top:-6px">Gli ordini si aggiornano da soli dalle copie degli ordini inviati.</p>' : ''}
  <label class="fld"><span>Prossimo passo</span><input data-f="prossimo.txt" value="${esc(r.prossimo && r.prossimo.txt || '')}" placeholder="Es. portare il Soave in assaggio"></label>
  <label class="fld"><span>Quando</span><input type="date" data-f="prossimo.d" value="${esc(r.prossimo && r.prossimo.d || '')}"></label>
  <label class="fld"><span>Note</span><textarea data-f="note">${esc(r.note || '')}</textarea></label>
  <div style="font-weight:700;margin:12px 0 8px">Storico</div>
  ${ev.length ? `<ul class="tl">${ev.map(e => `<li class="${e.tipo === 'ordine' ? 'o' : ''}"><b>${esc(TIPI_EV[e.tipo] || e.tipo)}${e.imp ? ' · ' + eur(e.imp, 1) : ''}</b> <small>${esc(fmtD(e.d, e.approx))}${e.dist ? ' · ' + esc(e.dist) : ''}${e.approx ? ' · data indicativa' : ''}</small>${e.txt ? '<br>' + esc(e.txt) : ''}</li>`).join('')}</ul>` : `<p class="empty">${r.gruppo ? 'Gli ordini sono sulla scheda della società.' : 'Ancora nessun passaggio registrato.'}</p>`}
  <details class="more"><summary>Altro</summary>
    <div class="two"><label class="fld"><span>Relazione</span><select data-f="rel"><option value="">Nessuna</option>${Object.entries(REL).map(([a, b]) => `<option value="${a}"${r.rel === a ? ' selected' : ''}>${b}</option>`).join('')}</select></label><button class="btn sm" data-ev="assaggio" style="align-self:end;margin-bottom:10px">Assaggio / campione</button></div>
    <div class="two"><label class="fld"><span>Referente</span><input data-f="referente" value="${esc(r.referente || '')}"></label><label class="fld"><span>Ragione sociale</span><input data-f="ragione" value="${esc(r.ragione || '')}"></label></div>
    <div class="two"><label class="fld"><span>Fase</span><select data-f="stato">${FASI.map(f => `<option${(r.stato || 'prospect') === f ? ' selected' : ''}>${f}</option>`).join('')}</select></label><label class="fld"><span>Riordino ogni (giorni)</span><input type="number" inputmode="numeric" min="7" max="365" data-f="ciclo" placeholder="automatico" value="${esc(r.ciclo || '')}"></label></div>
    <label class="fld"><span>Carta vini vista dal vivo</span>${seg('carta', [['assente', 'Assente'], ['corta', 'Corta'], ['ampia', 'Ampia']])}</label>
    <label class="fld"><span>Vini naturali o bio</span>${seg('nat', [['no', 'No'], ['qualcuno', 'Pochi'], ['sì', 'Sì']])}</label>
    <label class="fld"><span>Movimento</span>${seg('aff', [['bassa', 'Poco'], ['media', 'Medio'], ['alta', 'Pieno']])}</label>
    <label class="fld"><span>Il tuo giudizio</span>${seg('voto', [[1, 'Scarso'], [2, 'Normale'], [3, 'Ottimo']])}</label>
    <div class="btnrow" style="margin:6px 0 12px"><button class="btn sm" id="sh-fix">${ic('pin', 18)}Fissa qui la posizione</button><button class="btn sm" id="sh-pick">Sposta sulla mappa</button><a class="btn sm" href="${esc('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.n + ' ' + (v.a || '') + ' Venezia'))}" target="_blank" rel="noopener">Google Maps</a><button class="btn sm" id="sh-hide">${r.nascosto ? 'Mostra di nuovo' : 'Nascondi'}</button></div>
    <p class="sub" style="font-size:13px">${esc([v.d, v.e && 'Email: ' + v.e, v.s, v.ct && 'Vini: ' + v.ct, 'Codice ' + v.id].filter(Boolean).join(' · '))}</p>
  </details>`;
  $('#sheet').classList.add('open'); $('#sheet').setAttribute('aria-hidden', 'false'); $('#scrim').classList.remove('hide');
  $('#sh-x').onclick = closeSheet;
}
function closeSheet() { $('#sheet').classList.remove('open'); $('#sheet').setAttribute('aria-hidden', 'true'); $('#scrim').classList.add('hide'); curId = null; }
$('#scrim').addEventListener('click', closeSheet);
function changed(reopen) { saveLater('rel'); drawMarkers(); refreshView(); if (reopen && curId) { const y = $('#sh-b').scrollTop; openSheet(curId); $('#sh-b').scrollTop = y; } }
$('#sh-b').addEventListener('change', e => {
  const f = e.target.dataset.f; if (!f || !curId) return; const r = ensureRel(curId); let val = e.target.value.trim();
  if (f === 'ciclo') val = val ? Math.max(7, +val) : null;
  if (f.includes('.')) { const [a, b] = f.split('.'); r[a] = r[a] || {}; r[a][b] = val; } else if (f === 'rel' && !val) delete r.rel; else r[f] = val;
  changed(f === 'rel' || f === 'prossimo.d' || f === 'ciclo');
});
$('#sh-b').addEventListener('click', e => {
  const sg = e.target.closest('.seg button');
  if (sg && curId) { const r = ensureRel(curId), f = sg.parentElement.dataset.live; r.live = r.live || {}; let val = sg.dataset.val; if (f === 'voto') val = +val; r.live[f] = String(r.live[f]) === String(val) ? undefined : val; changed(true); return; }
  const evb = e.target.closest('[data-ev]'); if (evb) { logDialog(evb.dataset.ev); return; }
  if (!curId) return; const r = ensureRel(curId);
  if (e.target.closest('#sh-hide')) { r.nascosto = !r.nascosto; changed(true); }
  else if (e.target.closest('#sh-fix')) { if (!me) { toast('Attendo il GPS, poi riprova.'); startGPS(); return; } r.pos = [me[0], me[1]]; changed(true); toast('Posizione fissata qui.'); }
  else if (e.target.closest('#sh-pick')) startPick(curId);
});
function logDialog(tipo) {
  const id = curId, v = BY[id], r0 = R[id] || {}, tgt = r0.gruppo && R[r0.gruppo] ? r0.gruppo : id;
  const lastDist = (ordersOf(id).slice().sort((a, b) => b.d.localeCompare(a.d))[0] || {}).dist;
  dialog(`<h3>${esc(TIPI_EV[tipo])} · ${esc(v.n)}</h3>
    <label class="fld"><span>Data</span><input type="date" id="lg-d" value="${todayStr()}"></label>
    ${tipo === 'ordine' ? `<div class="two"><label class="fld"><span>Distributore</span><select id="lg-dist">${DISTS.map(d => `<option${d === lastDist ? ' selected' : ''}>${d}</option>`).join('')}</select></label>
    <label class="fld"><span>Imponibile €</span><input id="lg-imp" inputmode="decimal" placeholder="es. 820,50"></label></div><p class="sub" id="lg-pv" style="margin-top:-4px"></p>` : ''}
    <label class="fld"><span>${tipo === 'ordine' ? 'Cosa ha ordinato' : 'Dettagli'}</span><textarea id="lg-t" placeholder="${tipo === 'ordine' ? 'Es. 36 Mosconi Paradiso, 12 Rèva Dolcetto' : ''}"></textarea></label>
    ${tipo === 'visita' ? `<label class="fld"><span>Ripassare tra</span><select id="lg-n"><option value="">Non fissare</option><option value="7">1 settimana</option><option value="14" selected>2 settimane</option><option value="30">1 mese</option></select></label>` : ''}
    <div class="btnrow"><button class="btn pri" id="lg-ok">Salva</button><button class="btn" data-close>Annulla</button></div>`);
  const imp = $('#lg-imp'); if (imp) imp.addEventListener('input', () => { $('#lg-pv').textContent = num(imp.value) ? 'Provvigione: ' + eur(num(imp.value) * S.provv / 100, 1) : ''; });
  $('#lg-ok').onclick = () => {
    const d = $('#lg-d').value || todayStr(), txt = $('#lg-t').value.trim();
    if (tipo === 'ordine') {
      const rr = ensureRel(tgt); (rr.ordini = rr.ordini || []).push({ d, txt, imp: num($('#lg-imp').value), dist: $('#lg-dist').value, fonte: 'App' }); rr.rel = 'cliente'; rr.stato = 'ordine';
      const me_ = ensureRel(id); me_.rel = 'cliente'; if (me_.prossimo && me_.prossimo.d && me_.prossimo.d <= d) me_.prossimo = null;
    } else {
      const r = ensureRel(id); (r.eventi = r.eventi || []).push({ d, tipo, txt }); if (!r.rel) r.rel = 'trattativa';
      const m = { visita: 'visitato', assaggio: 'assaggio fissato', campione: 'campione inviato', proposta: 'proposta inviata' };
      if (m[tipo] && r.rel !== 'cliente' && FASI.indexOf(m[tipo]) > FASI.indexOf(r.stato || 'prospect')) r.stato = m[tipo];
      const n = $('#lg-n') && $('#lg-n').value; if (n) { const dd = parseD(d); dd.setDate(dd.getDate() + +n); r.prossimo = { d: ymd(dd), txt: 'Ripassare dopo la visita' }; }
    }
    closeDlg(); changed(true); toast(TIPI_EV[tipo] + ' salvato.');
  };
}
function dialog(html) { $('#dlg-in').innerHTML = html; $('#dlg').classList.remove('hide'); $('#dlg-in').scrollTop = 0; }
function closeDlg() { $('#dlg').classList.add('hide'); }
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg' || e.target.closest('[data-close]')) closeDlg(); });
function startPick(id) {
  closeSheet(); showView('mappa'); setFollow(false);
  const v = BY[id], p = posOf(v); if (p) map.setView([p[0], p[1]], 18); else map.setZoom(17);
  const el = document.createElement('div');
  el.innerHTML = `<div style="position:absolute;z-index:850;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border:3px solid var(--cli);border-radius:50%;pointer-events:none;box-shadow:0 0 0 2px #fff"></div>
  <div class="toast" style="position:absolute;bottom:16px"><span>Sposta la mappa finché il cerchio è sul locale.</span><button id="pk-ok">Conferma</button><button id="pk-no" style="background:transparent;color:#fff;border:1px solid #fff">Annulla</button></div>`;
  $('#v-mappa').appendChild(el);
  $('#pk-ok').onclick = () => { const c = map.getCenter(); ensureRel(id).pos = [c.lat, c.lng]; el.remove(); changed(); openSheet(id); };
  $('#pk-no').onclick = () => { el.remove(); openSheet(id); };
}

/* ---------- clienti ---------- */
let cliTab = 'cli';
function renderClienti() {
  const all = venues().filter(v => { const r = R[v.id]; return r && !r.nascosto && r.rel && !r.gruppo; });
  const cl = all.filter(v => R[v.id].rel === 'cliente'), tr = all.filter(v => R[v.id].rel !== 'cliente');
  const ord = { rit: 0, pre: 1, nd: 2, ok: 3, perso: 4 };
  const list = cliTab === 'cli' ? cl.sort((a, b) => { const ua = urg(a) || { k: 'nd' }, ub = urg(b) || { k: 'nd' }; return ord[ua.k] - ord[ub.k] || (ub.days || 0) - (ua.days || 0); })
    : tr.sort((a, b) => ((R[a.id].prossimo || {}).d || '9').localeCompare((R[b.id].prossimo || {}).d || '9'));
  $('#clienti').innerHTML = `<h1>${cliTab === 'cli' ? 'Clienti' : 'Trattative'}</h1><p class="sub">${cl.length} clienti · ${tr.length} trattative e piste</p>
  <div class="seg2"><button data-ct="cli" aria-pressed="${cliTab === 'cli'}">Clienti</button><button data-ct="tra" aria-pressed="${cliTab === 'tra'}">Trattative</button></div>
  ${list.map(v => { const u = urg(v), st = R[v.id].rel === 'cliente' ? stats(R[v.id].gruppo || v.id) : null, p = posOf(v);
    return `<button class="row" data-open="${esc(v.id)}"><span class="d" style="color:${u ? UCOL[u.k] : 'var(--mut)'}"><b>${u && u.days != null ? u.days : '–'}</b><small>giorni</small></span><span class="t"><b>${esc(v.n)}</b><small>${esc(u ? u.txt : (R[v.id].stato || ''))}${R[v.id].gruppo ? ' · stessa società di ' + esc((BY[R[v.id].gruppo] || {}).n || '') : ''}</small></span><span class="m">${st && st.y12 ? `<b class="eur">${eur(st.y12)}</b>12 mesi` : ''}${me && p ? '<br>' + fmtM(dist(me, p)) : ''}</span></button>`; }).join('') || '<p class="empty">Nessuno in questa lista.</p>'}
  <button class="btn" id="new-c" style="width:100%;justify-content:center;margin-top:8px">${ic('plus', 18)}Aggiungi un locale che non è nel censimento</button>`;
}
$('#clienti').addEventListener('click', e => {
  const t = e.target.closest('[data-ct]'); if (t) { cliTab = t.dataset.ct; renderClienti(); return; }
  if (e.target.closest('#new-c')) {
    dialog(`<h3>Nuovo locale</h3><label class="fld"><span>Nome</span><input id="nc-n"></label><label class="fld"><span>Indirizzo</span><input id="nc-a"></label>
      <label class="fld"><span>Relazione</span><select id="nc-r"><option value="cliente">Cliente</option><option value="trattativa" selected>Trattativa</option><option value="pista">Pista</option></select></label>
      <p class="sub">Per metterlo sulla mappa: quando sei lì, apri la scheda e tocca “Fissa qui la posizione”.</p><div class="btnrow"><button class="btn pri" id="nc-ok">Crea</button><button class="btn" data-close>Annulla</button></div>`);
    $('#nc-ok').onclick = () => { const n = $('#nc-n').value.trim(); if (!n) return; const id = 'C-' + Date.now().toString(36).toUpperCase(); R[id] = { id, n, a: $('#nc-a').value.trim(), z: 'Da collegare', rel: $('#nc-r').value, stato: 'prospect' }; rebuildIndex(); closeDlg(); changed(); openSheet(id); };
  }
});

/* ---------- listini ---------- */
function renderListini() {
  const ls = LIST.listini || [];
  const isNew = l => l.data && daysSince(l.data) <= 14 && (S.seen[l.dist] || '') < l.data;
  const a = (href, txt, cls) => `<a class="btn sm ${cls || ''}" href="${esc(href)}" target="_blank" rel="noopener">${esc(txt)}</a>`;
  $('#listini').innerHTML = `<h1>Listini</h1><p class="sub">I file della tua cartella “listini definitivo” su Drive${LIST.aggiornato ? ', aggiornati al ' + fmtD(LIST.aggiornato) : ''}.</p>
  ${LIST.cartella ? `<a class="btn" style="margin-bottom:14px" href="${esc(LIST.cartella)}" target="_blank" rel="noopener">Apri la cartella su Drive</a>` : ''}
  ${ls.map(l => `<div class="dist"><h3>${esc(l.dist)}${isNew(l) ? '<span class="new">Nuovo</span>' : ''}</h3><p class="when">${esc(l.ultimo)}${l.data ? ' · <b>' + fmtD(l.data) + '</b>' : ''}</p>
    <div class="btnrow">${(l.file || []).map((f, i) => a(f[1], f[0], i === 0 ? 'pri' : '')).join('')}${l.cartella ? a(l.cartella, 'Cartella') : ''}</div>
    ${(l.novita && l.novita.length) || l.condizioni ? `<details class="more"><summary>Novità e condizioni</summary>${l.novita && l.novita.length ? `<ul>${l.novita.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}${l.condizioni ? `<div class="cond">${esc(l.condizioni)}</div>` : ''}</details>` : ''}</div>`).join('')}
  ${(LIST.extra || []).length ? `<div class="dist"><h3>Altro su Drive</h3><div class="btnrow">${LIST.extra.map(e => a(e[1], e[0])).join('')}</div></div>` : ''}
  <p class="sub" style="font-size:13px">Condizioni riassunte: verifica sempre sul listino in vigore.</p>`;
  for (const l of ls) if (l.data) S.seen[l.dist] = l.data; saveLater('set'); setTimeout(updBadge, 50);
}

/* ---------- impostazioni ---------- */
const GEO = { running: false, stop: false, done: 0, tot: 0, msg: '' };
function countPos() { let n = 0; for (const v of LOC) if (posOf(v)) n++; return n; }
function cleanAddr(a) {
  let parts = a.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/^Sestiere\s+/i, ''));
  parts = parts.filter((s, i) => parts.indexOf(s) === i);
  if (parts.length > 1 && /^\d+\s*[a-z/]*\d*$/i.test(parts[parts.length - 1])) { const n = parts.pop(); parts[parts.length - 1] += ' ' + n; }
  return parts.join(', ');
}
async function geocode(all) {
  if (GEO.running || !navigator.onLine) return; GEO.running = true; GEO.stop = false;
  const queue = LOC.filter(v => !posOf(v) && (all || v.v || R[v.id]));
  GEO.tot = queue.length; GEO.done = 0; GEO.msg = 'Cerco le posizioni su OpenStreetMap…'; geoUI();
  try {
    const nodes = queue.filter(v => v.osm && v.osm[0] === 'n');
    for (let i = 0; i < nodes.length && !GEO.stop; i += 100) {
      const chunk = nodes.slice(i, i + 100);
      try { const res = await fetch('https://api.openstreetmap.org/api/0.6/nodes.json?nodes=' + chunk.map(v => v.osm.slice(1)).join(','));
        if (res.ok) { const js = await res.json(), m = {}; for (const el of js.elements || []) m[el.id] = el; for (const v of chunk) { const el = m[v.osm.slice(1)]; if (el && el.lat) G[v.id] = [el.lat, el.lon, 'osm']; } } } catch {}
      GEO.done += chunk.length; geoUI(); saveLater('geo', 100);
    }
    for (const v of queue.filter(v => v.osm && v.osm[0] === 'w')) { if (GEO.stop) break;
      try { const res = await fetch(`https://api.openstreetmap.org/api/0.6/way/${v.osm.slice(1)}/full.json`); if (res.ok) { const ns = ((await res.json()).elements || []).filter(e => e.type === 'node'); if (ns.length) G[v.id] = [ns.reduce((s, e) => s + e.lat, 0) / ns.length, ns.reduce((s, e) => s + e.lon, 0) / ns.length, 'osm']; } } catch {}
      GEO.done++; geoUI(); }
    drawMarkers();
    const rest = queue.filter(v => !posOf(v)); GEO.done = GEO.tot - rest.length; GEO.msg = 'Cerco gli indirizzi (uno al secondo)…'; let k = 0;
    for (const v of rest) { if (GEO.stop) break;
      const q = v.a ? cleanAddr(v.a) + ', Venezia' : v.custom ? v.n + ', Venezia' : null;
      if (q) { try { const res = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=it&viewbox=12.0,45.75,12.75,45.1&bounded=1&addressdetails=1&q=' + encodeURIComponent(q), { headers: { 'Accept-Language': 'it' } });
          if (res.ok) { const h = (await res.json())[0]; if (h) G[v.id] = [+h.lat, +h.lon, h.address && h.address.house_number ? 'civico' : 'zona']; } } catch {} await sleep(1100); }
      GEO.done++; geoUI(); if (++k % 15 === 0) { saveLater('geo', 50); drawMarkers(); } }
  } finally { GEO.running = false; GEO.msg = GEO.stop ? 'Interrotto: riprendi quando vuoi.' : 'Fatto.'; saveLater('geo', 50); drawMarkers(); geoUI(); }
}
function geoUI() { if (curView === 'altro' && $('#geo-box')) renderAltroGeo(); }
function renderAltroGeo() {
  const ver = LOC.filter(v => v.v), pv = ver.filter(v => posOf(v)).length;
  $('#geo-box').innerHTML = `<h3>Locali sulla mappa</h3><p>${pv} dei ${ver.length} locali verificati hanno una posizione (${countPos()} in tutto), presa da OpenStreetMap. Nessuna posizione inventata.</p>
  ${GEO.running || GEO.msg ? `<div class="prog"><i style="width:${GEO.tot ? GEO.done / GEO.tot * 100 : 0}%"></i></div><p>${esc(GEO.msg)} ${GEO.tot ? GEO.done + ' / ' + GEO.tot : ''}</p>` : ''}
  <div class="btnrow">${GEO.running ? '<button class="btn" id="geo-stop">Interrompi</button>' : `<button class="btn pri" id="geo-ver">Posiziona i locali</button><button class="btn" id="geo-all">Anche quelli da verificare</button>`}</div>`;
}
let instEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEvt = e; if (curView === 'altro') renderAltro(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function renderAltro() {
  const cons = (S.consulenze || []).slice().sort((a, b) => b.d.localeCompare(a.d));
  $('#altro').innerHTML = `<button class="btn sm" data-go="oggi" style="margin-bottom:8px">‹ Oggi</button><h1>Impostazioni</h1><p class="sub">FOVA SRL ${VERSION} · i dati restano sul telefono</p>
  <div class="box"><h3>App sul telefono</h3>${standalone() ? '<p>Stai usando l’app installata: si apre dall’icona, a schermo intero, anche senza rete.</p>' : instEvt ? '<p>Installa FOVA sul Samsung: icona tra le app, schermo intero, funziona anche offline.</p><button class="btn pri" id="inst">Installa l’app</button>' : '<p>In Chrome: menu ⋮ → “Installa app”. Su iPad: Condividi → “Aggiungi alla schermata Home”.</p>'}</div>
  <div class="box"><h3>Obiettivo e provvigione</h3><div class="kv">
    <span>Obiettivo annuo di guadagno (€)</span><input type="number" inputmode="numeric" data-s="obiettivo" value="${S.obiettivo}">
    <span>A partire dall’anno</span><input type="number" inputmode="numeric" data-s="dalAnno" value="${S.dalAnno}">
    <span>Provvigione sull’imponibile (%)</span><input type="number" inputmode="decimal" data-s="provv" value="${S.provv}"></div></div>
  <div class="box"><h3>Consulenze</h3><p>Gli incassi di consulenza si sommano alle provvigioni nel grafico.</p>
    ${cons.map((c, i) => `<div class="row"><span class="t"><b>${esc(c.txt || 'Consulenza')}</b><small>${fmtD(c.d)}</small></span><span class="m"><b class="eur">${eur(+c.imp, 1)}</b></span><button class="btn sm" data-delc="${esc(c.d + '|' + c.txt)}">Togli</button></div>`).join('')}
    <button class="btn" id="add-c">${ic('plus', 18)}Aggiungi consulenza</button></div>
  <div class="box"><h3>Tempi di ritorno e avvisi</h3><div class="kv">
    <span>Ritmo di riordino se non c’è storico (giorni)</span><input type="number" data-s="soglia" value="${S.soglia}">
    <span>Avviso in anticipo (giorni)</span><input type="number" data-s="preavviso" value="${S.preavviso}">
    <span>Trattativa ferma dopo (giorni)</span><input type="number" data-s="ferma" value="${S.ferma}">
    <span>Avvisami a meno di (metri)</span><input type="number" data-s="alertR" value="${S.alertR}"></div>
    <p style="margin-top:10px">Il ritmo di ogni cliente si calcola dai suoi ordini (ordini a pochi giorni di distanza contano come uno). Gli avvisi di vicinanza funzionano con l’app aperta e la posizione attiva.</p></div>
  <div class="box"><h3>Aggiornamento dei dati</h3><p>${LIST.aggiornato ? 'Dati di ordini e listini al ' + fmtD(LIST.aggiornato) + '. ' : ''}Ogni volta che apri l’app con la rete controlla se c’è un aggiornamento e lo unisce ai tuoi dati, senza toccare quello che hai scritto tu.</p><button class="btn" id="upd">Controlla adesso</button>${S.key ? '' : ' <button class="btn pri" id="unl">Apri i miei dati</button>'}</div>
  <div class="box" id="geo-box"></div>
  <div class="box"><h3>Copia dei dati</h3><p>Ordini, note e posizioni sono solo su questo telefono. Salva una copia ogni tanto (Drive o mail a te stesso). ${S.lastBackup ? 'Ultima copia: ' + fmtD(S.lastBackup) + '.' : ''}</p>
  <div class="btnrow"><button class="btn pri" id="bk-share">Condividi copia</button><button class="btn" id="bk-dl">Scarica copia</button><label class="btn">Ripristina<input type="file" id="bk-in" accept=".json,application/json" class="hide"></label></div></div>
  <div class="box"><h3>Fonti</h3><p>Censimento locali del 13/11/2026. Fatture dal file “Fatture a ottobre” e ordini dalla posta di lavoro. Cartografia © OpenStreetMap.</p></div>`;
  renderAltroGeo();
}
$('#altro').addEventListener('click', async e => {
  if (e.target.closest('#inst') && instEvt) { instEvt.prompt(); await instEvt.userChoice.catch(() => {}); instEvt = null; renderAltro(); }
  if (e.target.closest('#unl')) showWelcome();
  if (e.target.closest('#upd')) { const n = await checkUpdate(true); if (n == null) toast('Nessun aggiornamento raggiungibile adesso.'); }
  if (e.target.closest('#geo-ver')) geocode(false);
  if (e.target.closest('#geo-all')) geocode(true);
  if (e.target.closest('#geo-stop')) GEO.stop = true;
  if (e.target.closest('#bk-dl')) backup(false);
  if (e.target.closest('#bk-share')) backup(true);
  const dc = e.target.closest('[data-delc]'); if (dc) { S.consulenze = S.consulenze.filter(c => c.d + '|' + c.txt !== dc.dataset.delc); saveLater('set', 0); renderAltro(); }
  if (e.target.closest('#add-c')) {
    dialog(`<h3>Consulenza</h3><label class="fld"><span>Data dell’incasso</span><input type="date" id="cs-d" value="${todayStr()}"></label><label class="fld"><span>Per chi / cosa</span><input id="cs-t" placeholder="Es. Bar Colonne, formazione"></label><label class="fld"><span>Importo €</span><input id="cs-i" inputmode="decimal"></label><div class="btnrow"><button class="btn pri" id="cs-ok">Salva</button><button class="btn" data-close>Annulla</button></div>`);
    $('#cs-ok').onclick = () => { const imp = num($('#cs-i').value); if (!imp) return; S.consulenze.push({ d: $('#cs-d').value || todayStr(), txt: $('#cs-t').value.trim(), imp }); saveLater('set', 0); closeDlg(); renderAltro(); };
  }
});
$('#altro').addEventListener('change', e => {
  const k = e.target.dataset.s; if (k) { const n = num(e.target.value); if (n > 0) { S[k] = n; saveLater('set'); drawMarkers(); } }
  if (e.target.id === 'bk-in' && e.target.files[0]) readFile(e.target.files[0]);
});
async function backup(share) {
  const { key, ...set } = S;
  const data = JSON.stringify({ fova_backup: 3, data: todayStr(), versione: VERSION, rel: R, geo: G, set, list: LIST });
  const name = `FOVA_copia_${todayStr()}.json`, blob = new Blob([data], { type: 'application/json' });
  S.lastBackup = todayStr(); saveLater('set', 0);
  if (share && navigator.canShare) { const f = new File([blob], name, { type: 'application/json' }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Copia dati FOVA' }); renderAltro(); return; } catch (err) { if (err.name === 'AbortError') return; } } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); renderAltro();
}
async function readFile(file) { try { toast(importAny(JSON.parse(await file.text()))); } catch { toast('Il file non è leggibile: serve una copia .json di FOVA.'); } }
function mergeRel(id, b) {
  if (!R[id]) { R[id] = b; return 1; }
  const a = R[id];
  for (const f of ['ordini', 'eventi']) { const key = x => x.d + '|' + (x.imp || '') + '|' + (x.dist || '') + '|' + (x.tipo || ''); const seen = new Set((a[f] || []).map(key)); for (const x of b[f] || []) if (!seen.has(key(x))) { (a[f] = a[f] || []).push(x); } }
  for (const k in b) if (a[k] == null) a[k] = b[k];
  return 0;
}
function importAny(js) {
  if (js && js.fova_backup) {
    let added = 0; for (const id in js.rel || {}) added += mergeRel(id, js.rel[id]);
    for (const id in js.geo || {}) if (!G[id]) G[id] = js.geo[id];
    if (js.set) { const key = S.key; S = { ...DEF, ...js.set, layers: { ...DEF.layers, ...(js.set.layers || {}) } }; if (key) S.key = key; }
    if (js.list && (!LIST.aggiornato || js.list.aggiornato > LIST.aggiornato)) LIST = js.list;
    finish(); return `Copia caricata: ${added} locali aggiunti, gli altri uniti.`;
  }
  let nPos = 0; const seen = new WeakSet();
  const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { o.forEach(walk); return; }
    const id = o.id || o.ID || o.codice; if (typeof id === 'string' && BY[id]) { const la = +(o.lat ?? o.latitude), lo = +(o.lon ?? o.lng ?? o.longitude); if (la > 45 && la < 46 && lo > 12 && lo < 13 && !(R[id] && R[id].pos)) { G[id] = [la, lo, 'osm']; nPos++; } }
    for (const k in o) walk(o[k]); };
  walk(js); finish(); return nPos ? `Importate ${nPos} posizioni.` : 'Nel file non ho trovato dati riconoscibili.';
}
function finish() { rebuildIndex(); saveLater('rel', 0); saveLater('geo', 0); saveLater('set', 0); saveLater('list', 0); drawChips(); drawLandmarks(); drawMarkers(); refreshView(); }

/* ---------- dati cifrati: sblocco e aggiornamento ---------- */
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function fetchEnc() { const res = await fetch('data/clienti.enc.json?t=' + Date.now(), { cache: 'no-store' }).catch(() => null); return res && res.ok ? res.json() : null; }
async function decryptWith(key, e) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(e.iv) }, key, b64(e.ct)))); }
function applySeed(js) {
  let nOrd = 0;
  for (const r of js.relazioni) { const before = R[r.id] ? (R[r.id].ordini || []).length : 0; mergeRel(r.id, JSON.parse(JSON.stringify(r))); if (r.docs) R[r.id].docs = r.docs; nOrd += (R[r.id].ordini || []).length - before; }
  LIST = { listini: js.listini || [], aggiornato: js.aggiornato || js.versione, cartella: js.cartella || '', extra: js.extra || [] };
  S.seedVer = js.versione; finish(); return nOrd;
}
async function unlock(pw) {
  const e = await fetchEnc(); if (!e) throw new Error('Serve la rete per il primo caricamento.');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(e.salt), iterations: e.it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let js; try { js = await decryptWith(key, e); } catch { throw new Error('Password non corretta.'); }
  await DB.set('key', key); S.key = true; const n = applySeed(js); return n;
}
let checking = false;
async function checkUpdate(manual) {
  if (checking || !S.key || !navigator.onLine) return null; checking = true;
  try {
    const key = await DB.get('key'); const e = await fetchEnc(); if (!key || !e) return null;
    const js = await decryptWith(key, e);
    if (!manual && S.seedVer && js.versione <= S.seedVer) return 0;
    const n = applySeed(js); if (n || manual) toast(n ? `Dati aggiornati al ${fmtD(js.aggiornato || js.versione)}: ${n} ordini nuovi.` : `Dati già aggiornati al ${fmtD(js.aggiornato || js.versione)}.`);
    return n;
  } catch { return null; } finally { checking = false; }
}
function showWelcome() { $('#welcome').classList.remove('hide'); }
$('#pw-go').addEventListener('click', async () => {
  $('#pw-err').textContent = 'Apro…';
  try { const n = await unlock($('#pw').value); $('#welcome').classList.add('hide'); toast(`Dati caricati: ${n} ordini.`); showView('oggi'); }
  catch (err) { $('#pw-err').textContent = err.message; }
});
$('#pw').addEventListener('keydown', e => { if (e.key === 'Enter') $('#pw-go').click(); });
$('#w-file').addEventListener('change', async e => { if (e.target.files[0]) { await readFile(e.target.files[0]); $('#welcome').classList.add('hide'); } });

/* ---------- navigazione ---------- */
let curView = 'oggi';
function refreshView() { if (curView === 'oggi') renderOggi(); else if (curView === 'clienti') renderClienti(); else if (curView === 'listini') renderListini(); else if (curView === 'altro') renderAltro(); }
function showView(v) {
  curView = v;
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('hide', s.id !== 'v-' + v));
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === v)));
  if (v === 'mappa') setTimeout(() => map.invalidateSize(), 50);
  refreshView();
  if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { closeSheet(); closeDlg(); showView(b.dataset.v); } });
function updBadge() {
  let n = 0; for (const v of venues()) { const r = R[v.id]; if (!r || r.nascosto || r.gruppo) continue; const u = urg(v); if (u && u.k === 'rit') n++; }
  const b = $('#bdg'); b.textContent = n; b.classList.toggle('hide', !n);
  const nl = (LIST.listini || []).filter(l => l.data && daysSince(l.data) <= 14 && (S.seen[l.dist] || '') < l.data).length;
  const bl = $('#bdg-l'); bl.textContent = nl; bl.classList.toggle('hide', !nl);
}

/* ---------- avvio ---------- */
async function boot() {
  await DB.open();
  const [r, g, s, li] = await Promise.all([DB.get('rel'), DB.get('geo'), DB.get('set'), DB.get('list')]);
  R = r || {}; G = g || {}; S = { ...DEF, ...(s || {}) }; S.storico = { ...DEF.storico, ...(S.storico || {}) }; S.layers = { ...DEF.layers, ...((s && s.layers) || {}) }; S.seen = S.seen || {}; S.consulenze = S.consulenze || []; if (li) LIST = li;
  initMap(); drawChips();
  try { LOC = await (await fetch('data/locali.json')).json(); } catch { LOC = []; toast('Non riesco a leggere il censimento: apri l’app una volta con la rete.'); }
  rebuildIndex(); drawMarkers();
  const h = location.hash.slice(1); showView(['mappa', 'clienti', 'listini', 'altro'].includes(h) ? h : 'oggi');
  if (!S.key) showWelcome(); else checkUpdate();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const sim = new URLSearchParams(location.search).get('sim');
  if (sim) { const [a, b] = sim.split(',').map(Number); setMe([a, b]); }
  if (navigator.onLine && LOC.some(v => v.v && !posOf(v))) setTimeout(() => geocode(false), 2000);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
boot();
}
