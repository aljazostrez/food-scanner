/* Skener hranil – vsi podatki ostanejo v brskalniku (localStorage). */
(() => {
'use strict';

const K = ['kcal','fat','sat','carb','sugar','fiber','protein','salt'];
const KL = {kcal:'Energija (kcal)',fat:'Maščobe',sat:'nasičene',carb:'Ogljikovi hidrati',sugar:'sladkorji',fiber:'Vlaknine',protein:'Beljakovine',salt:'Sol'};
const KS = {kcal:'Energija kcal',fat:'Maščobe g',sat:'nasičene g',carb:'Oglj. hidrati g',sugar:'sladkorji g',fiber:'Vlaknine g',protein:'Beljakovine g',salt:'Sol g'};
const SUB = {sat:1, sugar:1};
const MEALS = ['Zajtrk','Kosilo','Malica','Večerja'];
const MACC = {Zajtrk:'zajtrk',Kosilo:'kosilo',Malica:'malico',Večerja:'večerjo'};
const STORES = ['Lidl','Hofer','Spar','Eurospin','Müller','Drugo'];
const FORMATS = ['EAN-13','EAN-8','UPC-A','UPC-E'];
const OFF_FIELDS = 'code,product_name,product_name_sl,product_name_en,generic_name,brands,stores,nutriments';

const svg = (d, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  back: svg('<path d="M15 18l-6-6 6-6"/>', 18),
  next: svg('<path d="M9 18l6-6-6-6"/>', 18),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 20, 2.2),
  scan: svg('<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/>', 28),
  cal: svg('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>', 24),
  pot: svg('<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6zM2 10h2M20 10h2M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/>', 24),
  cam: svg('<path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>', 18),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 18)
};

/* ---------- pomožne ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NF = {};
const fmt = (v, d = 1) => { if (v == null || !isFinite(v)) return '–'; NF[d] = NF[d] || new Intl.NumberFormat('sl-SI', {minimumFractionDigits:d, maximumFractionDigits:d}); return NF[d].format(v); };
const f0 = v => fmt(v, 0);
const fN = (k, v) => k === 'kcal' ? f0(v) : k === 'salt' ? fmt(v, 2) : fmt(v, 1);
const num = s => {
  if (typeof s === 'number') return isFinite(s) ? s : null;
  let t = String(s ?? '').trim().replace(/\s/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t); return isFinite(n) ? n : null;
};
const inVal = v => v == null ? '' : String(Math.round(v * 100) / 100).replace('.', ',');
const dkey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today = () => dkey(new Date());
const shiftKey = (k, n) => { const [y,m,d] = k.split('-').map(Number); return dkey(new Date(y, m-1, d+n)); };
const dLabel = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d).toLocaleDateString('sl-SI', {weekday:'long', day:'numeric', month:'long'}); };
const defMeal = () => { const t = new Date(), h = t.getHours() + t.getMinutes()/60; return h < 10.5 ? 'Zajtrk' : h < 15 ? 'Kosilo' : h < 18 ? 'Malica' : 'Večerja'; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const zero = () => Object.fromEntries(K.map(k => [k, 0]));
const scale = (p, g) => Object.fromEntries(K.map(k => [k, p && p[k] != null ? p[k] * g / 100 : 0]));
const addN = (a, b) => { for (const k of K) a[k] += (b && b[k]) || 0; return a; };
const normCode = c => { c = String(c || '').replace(/\D/g, ''); return c.length === 12 ? '0' + c : c; };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
function busy(t) { $('#busyT').textContent = t || ''; $('#busy').classList.toggle('on', !!t); }

/* ---------- shramba (samo ta naprava) ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem('sh:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sh:' + k, JSON.stringify(v)); return true; } catch (e) { toast('Shranjevanje ni uspelo – v brskalniku je zmanjkalo prostora'); return false; } },
  keys() { const o = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('sh:')) o.push(k); } } catch (e) {} return o; }
};

/* ---------- stanje ---------- */
const S = {
  view: 'loading', date: today(), products: {}, batches: {}, settings: {pots: [], lastExport: null},
  day: {entries: []}, target: {type:'meal', meal: defMeal(), batch: null}, scanList: [],
  cur: null, draft: null, curBatch: null, portion: null, edit: null, q: '',
  newPot: false, delArm: false, importData: null, persisted: null, camErr: null
};
const saveProducts = () => LS.set('products', S.products);
const saveBatches = () => LS.set('batches', S.batches);
const saveSettings = () => LS.set('settings', S.settings);
const loadDay = () => { const d = LS.get('day:' + S.date, null); S.day = d && Array.isArray(d.entries) ? d : {entries: []}; };
const saveDay = () => LS.set('day:' + S.date, {entries: S.day.entries});
const openBatches = () => Object.values(S.batches).filter(b => !b.done).sort((a, b) => b.created - a.created);

function batchCalc(b) {
  const raw = zero(); let rawW = 0;
  (b.items || []).forEach(i => { addN(raw, scale(i.per100, i.grams)); rawW += i.grams; });
  const tare = b.tare || 0, food = b.gross ? Math.max(0, b.gross - tare) : 0;
  const per100 = food > 0 ? Object.fromEntries(K.map(k => [k, raw[k] / food * 100])) : null;
  const rem = food > 0 ? food - (b.eaten || 0) : null;
  return {raw, rawW, food, per100, rem};
}

/* ---------- Open Food Facts ---------- */
function storeFrom(s) {
  const t = String(s || '').toLowerCase();
  if (t.includes('lidl')) return 'Lidl';
  if (t.includes('hofer') || t.includes('aldi')) return 'Hofer';
  if (t.includes('spar')) return 'Spar';
  if (t.includes('eurospin')) return 'Eurospin';
  if (t.includes('müller') || t.includes('muller') || t.includes('mueller')) return 'Müller';
  return '';
}
async function fetchOFF(code) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`;
  const r = await withTimeout(fetch(url, {headers: {Accept: 'application/json'}}), 9000);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('http ' + r.status);
  const j = await r.json();
  if (!j || j.status !== 1 || !j.product) return null;
  const p = j.product, nm = p.nutriments || {};
  const g = k => { const v = num(nm[k]); return v == null || v < 0 ? null : v; };
  let kcal = g('energy-kcal_100g');
  if (kcal == null) { const kj = g('energy-kj_100g') ?? g('energy_100g'); if (kj != null) kcal = kj / 4.184; }
  let salt = g('salt_100g');
  if (salt == null && g('sodium_100g') != null) salt = g('sodium_100g') * 2.5;
  const n = {kcal, fat: g('fat_100g'), sat: g('saturated-fat_100g'), carb: g('carbohydrates_100g'), sugar: g('sugars_100g'), fiber: g('fiber_100g'), protein: g('proteins_100g'), salt};
  const name = (p.product_name_sl || p.product_name || p.product_name_en || p.generic_name || '').trim();
  const brand = String(p.brands || '').split(',')[0].trim();
  return {name: name || brand, brand, store: storeFrom(p.stores) || storeFrom(p.brands), n};
}
const offComplete = n => n.kcal != null && n.protein != null && n.carb != null && n.fat != null;

/* ---------- kamera in črtna koda ---------- */
let zxPrepared = false;
function prepZX() {
  if (!window.ZXingWASM) return false;
  if (!zxPrepared) {
    const u = new URL('/zxing/zxing_reader.wasm', location.href).href;
    try { ZXingWASM.prepareZXingModule({overrides: {locateFile: (p, pre) => p.endsWith('.wasm') ? u : pre + p}}); } catch (e) { return false; }
    zxPrepared = true;
  }
  return true;
}
const Cam = {
  stream: null, on: false, paused: false, timer: 0, canvas: null, ignore: {code: '', until: 0},
  async ensure() {
    const v = $('#vid'); if (!v) return;
    if (!prepZX()) { this.fail('Bralnik črtnih kod se ni naložil.'); return; }
    if (!this.stream) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { this.fail('Ta brskalnik ne omogoča kamere.'); return; }
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}});
      } catch (e) {
        this.fail(e && e.name === 'NotAllowedError' ? 'Dostop do kamere ni dovoljen. Dovoli ga v nastavitvah brskalnika.' : 'Kamere ni bilo mogoče zagnati.');
        return;
      }
    }
    const vid = $('#vid'); if (!vid || S.view !== 'scan') return;
    vid.srcObject = this.stream; vid.muted = true; vid.setAttribute('playsinline', '');
    try { await vid.play(); } catch (e) {}
    S.camErr = null; this.paused = false; this.on = true; this.loop();
  },
  fail(msg) { S.camErr = msg; this.on = false; if (S.view === 'scan') render(); },
  loop() { clearTimeout(this.timer); if (this.on) this.timer = setTimeout(() => this.tick(), 160); },
  async tick() {
    const v = $('#vid');
    if (!this.on || S.view !== 'scan') return;
    if (!v || v.readyState < 2 || this.paused || !v.videoWidth) { this.loop(); return; }
    const vw = v.videoWidth, vh = v.videoHeight;
    const cw = Math.round(vw * 0.9), ch = Math.round(Math.min(vh, cw * 0.55));
    const c = this.canvas || (this.canvas = document.createElement('canvas'));
    c.width = cw; c.height = ch;
    const x = c.getContext('2d', {willReadFrequently: true});
    x.drawImage(v, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, cw, ch);
    try {
      const r = await ZXingWASM.readBarcodes(x.getImageData(0, 0, cw, ch), {formats: FORMATS, tryHarder: true, maxNumberOfSymbols: 1});
      const hit = (r || []).find(h => h.isValid && h.text);
      if (hit && this.on && S.view === 'scan') {
        const code = normCode(hit.text);
        if (!(code === this.ignore.code && Date.now() < this.ignore.until)) {
          this.paused = true; this.ignore = {code, until: Date.now() + 8000};
          if (navigator.vibrate) navigator.vibrate(60);
          onCode(code); return;
        }
      }
    } catch (e) { console.warn('zxing', e); }
    this.loop();
  },
  stop() { this.on = false; clearTimeout(this.timer); if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; } }
};
async function decodeFile(file) {
  if (!prepZX()) return null;
  let img;
  try { img = await createImageBitmap(file); }
  catch (e) { img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
  const s = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
  const r = await ZXingWASM.readBarcodes(x.getImageData(0, 0, c.width, c.height), {formats: FORMATS, tryHarder: true, maxNumberOfSymbols: 1});
  const hit = (r || []).find(h => h.isValid && h.text);
  return hit ? normCode(hit.text) : null;
}

/* ---------- iskanje izdelka po kodi ---------- */
async function onCode(code) {
  if (S.products[code]) { openProduct(code); return; }
  busy('Iščem v Open Food Facts …');
  let off = null, failed = false;
  try { off = await fetchOFF(code); } catch (e) { failed = true; }
  busy();
  if (off && offComplete(off.n)) {
    const n = {}; for (const k of K) n[k] = off.n[k] == null ? 0 : off.n[k];
    const p = {id: code, code, name: off.name || 'Izdelek ' + code, store: off.store, n, source: 'off', updated: Date.now()};
    S.products[code] = p; saveProducts();
    openProduct(code);
    return;
  }
  S.draft = {code, name: off ? off.name : '', store: off ? off.store : '', n: off ? {...off.n} : {}, source: off ? 'off-delno' : 'roka'};
  go('draft');
  toast(failed ? 'Open Food Facts ni dosegljiv – vnesi vrednosti z deklaracije.' : off ? 'V Open Food Facts manjkajo vrednosti – dopolni jih.' : 'Izdelka ni v Open Food Facts – vnesi vrednosti z deklaracije.');
}

/* ---------- pogledi ---------- */
const head = (title, back, extra = '') => `<div class="row between"><button class="icon" data-act="go" data-v="${back}" aria-label="Nazaj">${IC.back}</button>${extra}</div>${title ? `<h1>${esc(title)}</h1>` : ''}`;
const nav = on => `<nav class="bn" aria-label="Glavni meni"><button class="${on === 'today' ? 'on' : ''}" data-act="go" data-v="today">${IC.cal}Danes</button><button class="fab" data-act="scan" aria-label="Skeniraj izdelek">${IC.scan}</button><button class="${on === 'batches' ? 'on' : ''}" data-act="go" data-v="batches">${IC.pot}Kuhe</button></nav>`;
const tgtLabel = () => S.target.type === 'batch' && S.batches[S.target.batch] ? 'kuho »' + S.batches[S.target.batch].name + '«' : MACC[S.target.meal];

function backupDue() {
  const n = Object.keys(S.products).length; if (n < 5) return false;
  const last = S.settings.lastExport; return !last || Date.now() - last > 14 * 864e5;
}

function vToday() {
  const tot = zero(); S.day.entries.forEach(e => addN(tot, e.n));
  const pk = tot.protein * 4, ck = tot.carb * 4, fk = tot.fat * 9, sum = pk + ck + fk;
  const pc = v => sum ? (v / sum * 100).toFixed(1) : 0;
  const isToday = S.date === today();
  const meals = MEALS.map(m => {
    const es = S.day.entries.filter(e => e.meal === m); const kc = es.reduce((a, e) => a + (e.n.kcal || 0), 0);
    return `<div class="card" style="padding:6px 14px">
      <div class="row between" style="min-height:44px"><span style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)">${m}${es.length ? ` · <span class="num" style="text-transform:none">${f0(kc)} kcal</span>` : ''}</span>
      <button class="icon" style="border:0;width:40px;height:40px" data-act="addTo" data-v="${m}" aria-label="Dodaj v ${MACC[m]}">${IC.plus}</button></div>
      ${es.length ? `<div class="list">${es.map(e => `<button data-act="editEntry" data-v="${esc(e.id)}"><span style="min-width:0"><span class="ell" style="display:block;font-size:15px;font-weight:500">${esc(e.name)}</span><span class="num sub">${f0(e.grams)} g · B ${fmt(e.n.protein)} · OH ${fmt(e.n.carb)} · M ${fmt(e.n.fat)}</span></span><span class="num" style="font-weight:600;white-space:nowrap">${f0(e.n.kcal)}</span></button>`).join('')}</div>` : ''}
    </div>`;
  }).join('');
  return `<div class="wrap">
  ${backupDue() ? `<button class="note w" data-act="go" data-v="settings" style="border:0;text-align:left;width:100%">Podatki so samo na tem telefonu. Naredi varnostno kopijo →</button>` : ''}
  <div class="row between" style="align-items:flex-end">
    <div><div class="sub" style="font-weight:500">${esc(dLabel(S.date))}</div><h1>${isToday ? 'Danes' : 'Dnevnik'}</h1></div>
    <div class="row" style="gap:8px">${isToday ? `<button class="icon" data-act="go" data-v="settings" aria-label="Nastavitve">${IC.gear}</button>` : `<button class="chip" data-act="toToday">Danes</button>`}
      <button class="icon" data-act="day" data-v="-1" aria-label="Prejšnji dan">${IC.back}</button>
      <button class="icon" data-act="day" data-v="1" aria-label="Naslednji dan">${IC.next}</button></div>
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:14px">
    <div class="row" style="align-items:baseline;gap:8px"><span class="num" style="font-size:48px;font-weight:700;letter-spacing:-.03em;line-height:1">${f0(tot.kcal)}</span><span class="sub" style="font-size:15px">kcal</span></div>
    <div class="bar" role="img" aria-label="Delež energije iz beljakovin, ogljikovih hidratov in maščob"><div style="width:${pc(pk)}%;background:var(--p)"></div><div style="width:${pc(ck)}%;background:var(--cbar)"></div><div style="width:${pc(fk)}%;background:var(--f)"></div></div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
      ${[['protein','Beljakovine','--p'],['carb','Ogljikovi h.','--cbar'],['fat','Maščobe','--f']].map(([k,l,c]) => `<div><div class="row sub" style="gap:6px;font-size:12px;font-weight:500"><span class="dot" style="background:var(${c})"></span>${l}</div><div class="num" style="font-size:22px;font-weight:600">${fmt(tot[k])} <span class="sub">g</span></div></div>`).join('')}
    </div>
  </div>
  <div class="tiles">${[['sugar','Sladkorji'],['fiber','Vlaknine'],['salt','Sol'],['sat','Nasičene']].map(([k,l]) => `<div class="tile"><div class="l">${l}</div><div class="v num">${fN(k, tot[k])}<span class="sub" style="font-size:11px"> g</span></div></div>`).join('')}</div>
  <h2>Obroki</h2>${meals}
  </div>${nav('today')}`;
}

function vScan() {
  const t = S.target, ob = openBatches();
  const tsel = t.type === 'meal'
    ? `<div class="chips">${MEALS.map(m => `<button class="chip ${t.meal === m ? 'on' : ''}" data-act="tgtMeal" data-v="${m}">${m}</button>`).join('')}</div>`
    : (ob.length ? `<div class="chips">${ob.map(b => `<button class="chip ${t.batch === b.id ? 'on' : ''}" data-act="tgtBatch" data-v="${esc(b.id)}">${esc(b.name)}</button>`).join('')}</div>`
      : `<div class="row"><span class="hint">Ni odprte kuhe.</span><button class="chip on" data-act="go" data-v="batches">Nova kuha</button></div>`);
  const ready = t.type === 'meal' || (t.batch && S.batches[t.batch]);
  const sl = S.scanList;
  return `<div class="scan">
    <video id="vid" playsinline muted autoplay></video>
    <div class="top">
      <div class="row between"><button class="icon" data-act="finishScan" aria-label="Zapri skener">${IC.x}</button>
        <div class="seg" role="group" aria-label="Kam dodajam"><button class="${t.type === 'meal' ? 'on' : ''}" data-act="tgtType" data-v="meal">Obrok</button><button class="${t.type === 'batch' ? 'on' : ''}" data-act="tgtType" data-v="batch">Kuha</button></div>
        <span style="width:44px"></span></div>
      ${tsel}
    </div>
    <div class="mid">
      ${S.camErr
        ? `<div class="hint" style="max-width:300px">${esc(S.camErr)}</div><label for="fBar" class="btn" role="button" tabindex="0" style="background:#fff;color:#15171A;max-width:280px">${IC.cam}Slikaj črtno kodo</label>`
        : `<div class="vf" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div><div class="hint">${ready ? 'Usmeri kamero v črtno kodo' : 'Najprej izberi kuho'}</div>`}
    </div>
    <div class="sheet">
      <div class="grab" aria-hidden="true"></div>
      <div class="row"><input type="text" id="code" inputmode="numeric" placeholder="Vpiši številko kode" autocomplete="off" aria-label="Številka črtne kode"><button class="btn small ghost" data-act="codeGo" ${ready ? '' : 'disabled'}>Najdi</button></div>
      <button class="btn ghost" data-act="go" data-v="search" ${ready ? '' : 'disabled'}>${IC.search}Moja živila (brez kode)</button>
      ${sl.length ? `<div><div class="sub" style="font-weight:600;padding-top:4px">Dodano v ${esc(tgtLabel())}</div><div class="list">${sl.map(i => `<div class="it"><span class="ell" style="font-weight:500">${esc(i.name)} <span class="sub num">· ${f0(i.grams)} g</span></span><span class="num" style="font-weight:600">${f0(i.kcal)}</span></div>`).join('')}</div></div>` : ''}
      <button class="btn" data-act="finishScan">Končano</button>
    </div>
  </div>`;
}

const SRC = {off: 'Open Food Facts', 'off-delno': 'Open Food Facts, dopolnjeno ročno', roka: 'ročni vnos'};
const addLabel = (p, g) => S.target.type === 'batch' ? `Dodaj v kuho · <span class="num">${f0(g)} g</span>` : `Dodaj v ${MACC[S.target.meal]} · <span class="num">${f0((p.n.kcal || 0) * g / 100)} kcal</span>`;
function vProduct() {
  const p = S.products[S.cur.pid]; if (!p) return vToday();
  const g = S.cur.grams;
  return `<div class="wrap">
  ${head(p.name, 'scan')}
  <div class="row wrapr" style="gap:8px;margin-top:-6px">${p.store ? `<span class="tag">${esc(p.store)}</span>` : ''}${p.code ? `<span class="num sub">EAN ${esc(p.code)}</span>` : ''}<span class="sub">· ${SRC[p.source] || 'ročni vnos'}${p.edited ? ', popravljeno' : ''}</span></div>
  <div class="card" style="display:flex;flex-direction:column;gap:12px">
    <label class="f" for="grams" style="margin:0">Količina</label>
    <div class="row"><button class="icon" style="border-radius:14px;width:48px;height:48px;font-size:22px" data-act="gstep" data-v="-10" aria-label="Manj">−</button>
      <div class="big"><input id="grams" inputmode="decimal" value="${inVal(g)}" autocomplete="off"><span class="sub" style="font-size:18px">g</span></div>
      <button class="icon" style="border-radius:14px;width:48px;height:48px;font-size:22px" data-act="gstep" data-v="10" aria-label="Več">+</button></div>
    <div class="chips">${[50,100,150,200].map(q => `<button class="chip" data-act="gset" data-v="${q}">${q} g</button>`).join('')}${p.lastGrams ? `<button class="chip" data-act="gset" data-v="${p.lastGrams}">Zadnjič ${f0(p.lastGrams)} g</button>` : ''}</div>
  </div>
  <div class="card" style="padding:6px 16px 8px"><div class="tbl"><div class="h">Hranilo</div><div class="h r">na 100 g</div><div class="h r" style="color:var(--acc)">za <span id="gl">${f0(g)}</span> g</div>
    ${K.map(k => `<div class="${SUB[k] ? 'ind' : ''}">${KL[k]}</div><div class="r num m">${fN(k, p.n[k])}</div><div class="r num" style="font-weight:600" id="pc-${k}">${fN(k, p.n[k] * g / 100)}</div>`).join('')}</div></div>
  <button class="btn" data-act="addProduct" id="addBtn">${addLabel(p, g)}</button>
  <button class="btn ghost" data-act="editProduct">Uredi vrednosti</button>
  ${p.source === 'off' && p.code ? `<a class="sub" style="text-align:center" href="https://world.openfoodfacts.org/product/${encodeURIComponent(p.code)}" target="_blank" rel="noopener">Odpri v Open Food Facts</a>` : ''}
  </div>`;
}

function draftWarn(n) {
  const est = (n.protein || 0) * 4 + (n.carb || 0) * 4 + (n.fat || 0) * 9 + (n.fiber || 0) * 2;
  return n.kcal > 0 && est > 0 && Math.abs(est - n.kcal) / n.kcal > 0.2 ? `<div class="note w">Energija se ne ujema z beljakovinami, OH in maščobami (izračun ≈ ${f0(est)} kcal). Preveri številke.</div>` : '';
}
function vDraft() {
  const d = S.draft, n = d.n;
  return `<div class="wrap">
  ${head(d.id ? 'Uredi izdelek' : (d.code ? 'Nov izdelek' : 'Novo živilo'), d.id ? 'product' : 'scan')}
  ${d.code ? `<div class="num sub" style="margin-top:-6px">EAN ${esc(d.code)}</div>` : ''}
  ${d.id ? '' : `<div class="note">Prepiši vrednosti <strong>na 100 g</strong> z deklaracije. Shranijo se na tem telefonu in naslednjič se izdelek prikaže takoj.</div>`}
  <div><label class="f" for="dname">Ime</label><input type="text" id="dname" value="${esc(d.name)}" autocomplete="off" placeholder="npr. Ajvar blagi"></div>
  <div><div class="f">Trgovina</div><div class="chips">${STORES.map(s => `<button class="chip ${d.store === s ? 'on' : ''}" data-act="dStore" data-v="${s}">${s}</button>`).join('')}</div></div>
  <div><div class="f">Na 100 g</div><div class="grid2">${K.map(k => `<label class="nf" for="dk-${k}"><span>${KS[k]}</span><input id="dk-${k}" inputmode="decimal" value="${inVal(n[k])}" autocomplete="off"></label>`).join('')}</div></div>
  <div id="dwarn">${draftWarn(n)}</div>
  <button class="btn" data-act="saveDraft">${d.id ? 'Shrani' : 'Shrani in nadaljuj'}</button>
  ${d.id && !d.code ? `<button class="btn danger" data-act="delProduct">${S.delArm ? 'Res izbriši?' : 'Izbriši živilo'}</button>` : ''}
  </div>`;
}

function searchResults() {
  const q = S.q.trim().toLowerCase();
  let list = Object.values(S.products);
  if (q) list = list.filter(p => (p.name || '').toLowerCase().includes(q) || (p.store || '').toLowerCase().includes(q));
  list.sort((a, b) => (b.updated || 0) - (a.updated || 0)); list = list.slice(0, 50);
  return (list.length
    ? `<div class="card" style="padding:4px 14px"><div class="list">${list.map(p => `<button data-act="openProduct" data-v="${esc(p.id)}"><span style="min-width:0"><span class="ell" style="display:block;font-weight:500">${esc(p.name)}</span><span class="sub">${esc(p.store || (p.code ? '' : 'brez kode'))}</span></span><span class="num sub" style="white-space:nowrap">${f0(p.n.kcal)} kcal/100 g</span></button>`).join('')}</div></div>`
    : `<p class="sub">${q ? 'Ni zadetkov med tvojimi živili.' : 'Tukaj bodo živila, ki si jih že skeniral ali vnesel.'}</p>`)
    + `<button class="btn ghost" data-act="manual">${IC.plus}Novo živilo${q ? ` »${esc(S.q.trim())}«` : ''}</button>`;
}
function vSearch() {
  return `<div class="wrap">${head('Moja živila', 'scan')}
  <input type="search" id="q" value="${esc(S.q)}" placeholder="npr. jajca, banana, piščančji file" autocomplete="off" aria-label="Išči med mojimi živili">
  <div id="results" style="display:flex;flex-direction:column;gap:10px">${searchResults()}</div></div>`;
}

function vBatches() {
  const ob = openBatches(), done = Object.values(S.batches).filter(b => b.done).sort((a, b) => b.created - a.created).slice(0, 15);
  const card = b => { const c = batchCalc(b); return `<button class="card" data-act="openBatch" data-v="${esc(b.id)}" style="text-align:left;display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;color:var(--ink)"><span style="min-width:0"><span class="ell" style="display:block;font-weight:600">${esc(b.name)}</span><span class="sub">${esc(dLabel(b.date))} · ${(b.items || []).length} sestavin${c.rem != null ? ` · ostane <span class="num">${f0(Math.max(0, c.rem))} g</span>` : ''}</span></span><span class="num" style="font-weight:600;white-space:nowrap">${f0(c.raw.kcal)} kcal</span></button>`; };
  return `<div class="wrap"><h1>Kuhe</h1>
  <div class="row"><input type="text" id="bname" placeholder="Ime nove kuhe, npr. Golaž" autocomplete="off" aria-label="Ime nove kuhe"><button class="btn small" data-act="newBatch">Nova</button></div>
  ${ob.length ? ob.map(card).join('') : '<p class="sub">Ni odprtih kuh. Ustvari novo, poskeniraj sestavine in jih stehtaj surove.</p>'}
  ${done.length ? `<details><summary>Zaključene (${done.length})</summary><div style="display:flex;flex-direction:column;gap:10px">${done.map(card).join('')}</div></details>` : ''}
  </div>${nav('batches')}`;
}

function batchNums(b) {
  const c = batchCalc(b);
  return `<div class="row between" style="padding-top:8px;border-top:1px solid var(--line2)"><span class="sub">Hrana v loncu</span><span class="num" style="font-size:20px;font-weight:700">${c.food ? f0(c.food) + ' g' : '–'}</span></div>
  ${c.per100 ? `<div class="tiles">${[['kcal','kcal',''],['protein','B',' g'],['carb','OH',' g'],['fat','M',' g']].map(([k,l,u]) => `<div class="tile"><div class="l">${l} / 100 g</div><div class="v num">${fN(k, c.per100[k])}${u}</div></div>`).join('')}</div>
  <div class="sub">Pojedeno <span class="num">${f0(b.eaten || 0)} g</span> · v loncu ostane <strong class="num" style="color:var(--ink)">${f0(Math.max(0, c.rem))} g</strong></div>` : '<div class="sub">Po kuhanju stehtaj lonec s hrano in izberi posodo.</div>'}`;
}
function vBatch() {
  const b = S.batches[S.curBatch]; if (!b) return vBatches();
  const c = batchCalc(b), pots = S.settings.pots;
  return `<div class="wrap">
  ${head('', 'batches', `<span class="tag">Kuha · ${esc(dLabel(b.date))}</span>`)}
  <input type="text" id="bn" value="${esc(b.name)}" aria-label="Ime kuhe" style="font-size:22px;font-weight:700;border-color:transparent;background:transparent;padding:0">
  <div class="card" style="padding:4px 14px">
    <div class="row between sub" style="padding:8px 0;font-weight:600;border-bottom:1px solid var(--line)"><span>Sestavine (surova teža)</span><span>kcal</span></div>
    <div class="list">${(b.items || []).map(i => `<button data-act="editItem" data-v="${esc(i.id)}"><span class="ell"><span style="font-weight:500">${esc(i.name)}</span><span class="sub num"> · ${f0(i.grams)} g</span></span><span class="num" style="font-weight:600">${f0((i.per100.kcal || 0) * i.grams / 100)}</span></button>`).join('') || '<div class="it sub">Še ni sestavin.</div>'}</div>
    <div class="row between" style="padding:8px 0"><button class="btn small ghost" style="border:0;padding:0;color:var(--acc)" data-act="addIng">${IC.plus}Dodaj sestavino</button><span class="num sub">${f0(c.rawW)} g · <strong style="color:var(--ink)">${f0(c.raw.kcal)} kcal</strong></span></div>
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:10px">
    <label class="f" for="gross" style="margin:0;font-size:13px;color:var(--ink)">Teža po kuhi (na tehtnici)</label>
    <div class="row"><input id="gross" inputmode="decimal" value="${inVal(b.gross)}" placeholder="g" autocomplete="off" class="num" style="font-size:20px;font-weight:600;max-width:140px"><span class="sub">g, skupaj s posodo</span></div>
    <div class="chips"><button class="chip ${!b.potId ? 'on' : ''}" data-act="pickPot" data-v="">Brez posode</button>${pots.map(p => `<button class="chip ${b.potId === p.id ? 'on' : ''}" data-act="pickPot" data-v="${esc(p.id)}">− ${esc(p.name)} <span class="num">${f0(p.w)} g</span></button>`).join('')}<button class="chip" data-act="newPot">+ posoda</button></div>
    ${S.newPot ? `<div class="row"><input type="text" id="potName" placeholder="npr. velika kozica" aria-label="Ime posode"><input id="potW" inputmode="decimal" placeholder="g" aria-label="Teža posode v gramih" style="max-width:90px"><button class="btn small" data-act="addPot">Shrani</button></div>` : ''}
    <div id="bnums" style="display:flex;flex-direction:column;gap:10px">${batchNums(b)}</div>
  </div>
  <button class="btn" data-act="portion" ${c.per100 ? '' : 'disabled'}>Vpiši porcijo</button>
  <div class="row"><button class="btn ghost" data-act="toggleDone">${b.done ? 'Ponovno odpri' : 'Zaključi kuho'}</button><button class="btn danger" data-act="delBatch">${S.delArm ? 'Res izbriši?' : 'Izbriši'}</button></div>
  </div>`;
}

function portionNums() {
  const P = S.portion, b = S.batches[P.batchId], c = batchCalc(b);
  const net = Math.max(0, (P.grams || 0) - (P.tare || 0)), n = scale(c.per100, net);
  return {net, n, c, html: `<div class="row" style="align-items:baseline;gap:6px"><span class="num" style="font-size:34px;font-weight:700;line-height:1">${f0(n.kcal)}</span><span class="sub">kcal${P.tare ? ` · neto <span class="num">${f0(net)} g</span>` : ''}</span></div>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${[['protein','Beljakovine','--p'],['carb','Ogljikovi h.','--c'],['fat','Maščobe','--f']].map(([k,l,col]) => `<div><div class="sub" style="font-size:12px">${l}</div><div class="num" style="font-size:18px;font-weight:600;color:var(${col})">${fmt(n[k])} g</div></div>`).join('')}</div>
  <div class="num sub" style="border-top:1px solid var(--line2);padding-top:10px">Sladkorji ${fmt(n.sugar)} · Vlaknine ${fmt(n.fiber)} · Sol ${fmt(n.salt, 2)} · Nasičene ${fmt(n.sat)} g</div>
  <div class="sub">V loncu ostane <strong class="num" style="color:var(--ink)">${f0(Math.max(0, c.rem - net))} g</strong>${net > 0 && c.rem - net > 0 ? ` ≈ ${fmt((c.rem - net) / net, 1)} takih porcij` : ''}</div>`};
}
function vPortion() {
  const P = S.portion, b = S.batches[P.batchId]; if (!b) return vBatches();
  const c = batchCalc(b), pn = portionNums();
  return `<div class="wrap">${head(b.name, 'batch')}
  <div class="num sub" style="margin-top:-6px">V loncu ${f0(c.food)} g · ${f0(c.per100.kcal)} kcal / 100 g</div>
  <div class="card" style="display:flex;flex-direction:column;gap:12px">
    <label class="f" for="pg" style="margin:0">Na krožniku</label>
    <div class="big"><input id="pg" inputmode="decimal" value="${inVal(P.grams)}" autocomplete="off"><span class="sub" style="font-size:20px">g</span></div>
    <div class="chips">${S.settings.pots.map(p => `<button class="chip ${P.tareId === p.id ? 'on' : ''}" data-act="plate" data-v="${esc(p.id)}">− ${esc(p.name)} <span class="num">${f0(p.w)} g</span></button>`).join('')}<button class="chip" data-act="pq" data-v="4">¼ lonca</button><button class="chip" data-act="pq" data-v="rest">Ostanek</button></div>
  </div>
  <div class="card" id="pnums" style="display:flex;flex-direction:column;gap:12px">${pn.html}</div>
  <div><div class="f">Obrok</div><div class="chips">${MEALS.map(m => `<button class="chip ${P.meal === m ? 'on' : ''}" data-act="pMeal" data-v="${m}">${m}</button>`).join('')}</div></div>
  <button class="btn" data-act="addPortion" id="paBtn">Dodaj v ${MACC[P.meal]} · <span class="num">${f0(pn.n.kcal)} kcal</span></button>
  </div>`;
}

function editSrc() {
  const E = S.edit;
  if (E.type === 'entry') return S.day.entries.find(x => x.id === E.id);
  const b = S.batches[S.curBatch]; return b && (b.items || []).find(x => x.id === E.id);
}
const editCalc = (p, g) => `${f0((p.kcal || 0) * g / 100)} kcal · B ${fmt((p.protein || 0) * g / 100)} · OH ${fmt((p.carb || 0) * g / 100)} · M ${fmt((p.fat || 0) * g / 100)}`;
function vEdit() {
  const E = S.edit, src = editSrc(); if (!src) return E.type === 'entry' ? vToday() : vBatch();
  if (E.grams == null) E.grams = src.grams;
  return `<div class="wrap">${head(src.name, E.type === 'entry' ? 'today' : 'batch')}
  <div class="card" style="display:flex;flex-direction:column;gap:12px"><label class="f" for="eg" style="margin:0">Količina</label>
  <div class="big"><input id="eg" inputmode="decimal" value="${inVal(E.grams)}" autocomplete="off"><span class="sub" style="font-size:20px">g</span></div>
  <div class="num sub" id="ecalc" style="text-align:center">${editCalc(src.per100, E.grams)}</div></div>
  <button class="btn" data-act="saveEdit">Shrani</button><button class="btn danger" data-act="delEdit">Odstrani</button></div>`;
}

function vSettings() {
  const nP = Object.keys(S.products).length, nB = Object.keys(S.batches).length, nD = LS.keys().filter(k => k.startsWith('sh:day:')).length;
  const last = S.settings.lastExport ? new Date(S.settings.lastExport).toLocaleDateString('sl-SI') : 'še nikoli';
  return `<div class="wrap">${head('Nastavitve', 'today')}
  <div class="card" style="display:flex;flex-direction:column;gap:10px">
    <h2 style="margin:0">Varnostna kopija</h2>
    <div class="sub">Podatki so samo v tem brskalniku: <span class="num">${nP}</span> živil, <span class="num">${nB}</span> kuh, <span class="num">${nD}</span> dni. Zadnja kopija: ${esc(last)}.</div>
    ${S.persisted === false ? '<div class="note w">Brskalnik lahko podatke sčasoma pobriše. Aplikacijo dodaj na začetni zaslon (Deli → Dodaj na začetni zaslon) in redno delaj kopije.</div>' : ''}
    <button class="btn" data-act="export">Izvozi kopijo (.json)</button>
    <label for="fImport" class="btn ghost" role="button" tabindex="0">Uvozi kopijo</label>
    ${S.importData ? `<div class="note w">Uvoz bo <strong>zamenjal</strong> vse trenutne podatke s kopijo z dne ${esc(S.importData.date)}.</div><div class="row"><button class="btn danger" data-act="importGo">Zamenjaj podatke</button><button class="btn ghost" data-act="importCancel">Prekliči</button></div>` : ''}
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:10px">
    <h2 style="margin:0">Posode in krožniki</h2>
    ${S.settings.pots.length ? `<div class="list">${S.settings.pots.map(p => `<div class="it"><span>${esc(p.name)} <span class="sub num">· ${f0(p.w)} g</span></span><button class="chip" data-act="delPot" data-v="${esc(p.id)}" aria-label="Odstrani ${esc(p.name)}">Odstrani</button></div>`).join('')}</div>` : '<div class="sub">Posodo dodaš pri tehtanju kuhe.</div>'}
  </div>
  <p class="sub">Hranilne vrednosti: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (ODbL).</p>
  </div>`;
}

const VIEWS = {today: vToday, scan: vScan, product: vProduct, draft: vDraft, search: vSearch, batches: vBatches, batch: vBatch, portion: vPortion, edit: vEdit, settings: vSettings};
const CAM_VIEWS = new Set(['scan', 'product', 'draft', 'search']);
function render() {
  const v = VIEWS[S.view];
  $('#app').innerHTML = v ? v() : '<div class="wrap"><p class="sub">Nalagam …</p></div>';
  if (S.view === 'scan' && !S.camErr) Cam.ensure();
}
function go(v) {
  if (!CAM_VIEWS.has(v)) Cam.stop();
  else if (v !== 'scan') { Cam.on = false; clearTimeout(Cam.timer); }
  S.view = v; S.delArm = false; S.newPot = false; render(); window.scrollTo(0, 0);
}

/* ---------- dejanja ---------- */
function openProduct(pid) { const p = S.products[pid]; if (!p) return; S.cur = {pid, grams: p.lastGrams || 100}; go('product'); }
function syncDraft() {
  const d = S.draft; if (!d) return;
  const nm = $('#dname'); if (nm) d.name = nm.value;
  for (const k of K) { const el = $('#dk-' + k); if (el) d.n[k] = num(el.value); }
}
function updProduct() {
  const p = S.products[S.cur.pid], g = num($('#grams').value) || 0; S.cur.grams = g;
  $('#gl').textContent = f0(g);
  for (const k of K) $('#pc-' + k).textContent = fN(k, p.n[k] * g / 100);
  $('#addBtn').innerHTML = addLabel(p, g);
}
function updPortion() { const pn = portionNums(); $('#pnums').innerHTML = pn.html; $('#paBtn').innerHTML = `Dodaj v ${MACC[S.portion.meal]} · <span class="num">${f0(pn.n.kcal)} kcal</span>`; }

const A = {
  go: v => go(v),
  day: v => { S.date = shiftKey(S.date, +v); loadDay(); render(); },
  toToday: () => { S.date = today(); loadDay(); render(); },
  addTo: m => { S.target = {type: 'meal', meal: m, batch: S.target.batch}; S.scanList = []; S.camErr = null; go('scan'); },
  scan: () => { if (S.target.type === 'meal') S.target.meal = defMeal(); S.scanList = []; S.camErr = null; go('scan'); },
  tgtType: v => { S.target.type = v; if (v === 'batch' && !S.batches[S.target.batch]) { const ob = openBatches(); S.target.batch = ob[0] ? ob[0].id : null; } S.scanList = []; render(); },
  tgtMeal: v => { S.target.meal = v; render(); },
  tgtBatch: v => { S.target.batch = v; render(); },
  finishScan: () => { if (S.target.type === 'batch' && S.batches[S.target.batch]) { S.curBatch = S.target.batch; go('batch'); } else go('today'); },
  codeGo: () => { const c = normCode($('#code').value); if (c.length < 8) { toast('Koda ima vsaj 8 števk'); return; } Cam.paused = true; onCode(c); },
  openProduct: v => openProduct(v),
  gstep: v => { const el = $('#grams'); el.value = inVal(Math.max(0, (num(el.value) || 0) + (+v))); updProduct(); },
  gset: v => { $('#grams').value = inVal(+v); updProduct(); },
  addProduct: () => {
    const p = S.products[S.cur.pid], g = num($('#grams').value);
    if (!g || g <= 0) { toast('Vpiši količino v gramih'); return; }
    if (S.target.type === 'batch') {
      const b = S.batches[S.target.batch]; if (!b) { toast('Izberi kuho'); go('scan'); return; }
      b.items = b.items || []; b.items.push({id: uid(), pid: p.id, name: p.name, grams: g, per100: {...p.n}}); saveBatches();
    } else {
      S.day.entries.push({id: uid(), meal: S.target.meal, name: p.name, grams: g, per100: {...p.n}, n: scale(p.n, g), kind: 'product', refId: p.id}); saveDay();
    }
    p.lastGrams = g; p.updated = Date.now(); saveProducts();
    S.scanList.push({name: p.name, grams: g, kcal: (p.n.kcal || 0) * g / 100});
    toast('Dodano'); go('scan');
  },
  editProduct: () => { const p = S.products[S.cur.pid]; S.draft = {id: p.id, code: p.code || '', name: p.name, store: p.store || '', n: {...p.n}, source: p.source}; go('draft'); },
  dStore: v => { syncDraft(); S.draft.store = S.draft.store === v ? '' : v; render(); },
  saveDraft: () => {
    syncDraft(); const d = S.draft;
    if (!d.name.trim()) { toast('Vpiši ime'); return; }
    if (d.n.kcal == null) { toast('Vpiši energijo (kcal)'); return; }
    const n = {}; for (const k of K) n[k] = d.n[k] == null ? 0 : d.n[k];
    const id = d.id || d.code || ('g' + uid());
    const old = S.products[id] || {};
    const changed = d.id && K.some(k => old.n && old.n[k] !== n[k]);
    const p = {...old, id, code: d.code || '', name: d.name.trim().slice(0, 80), store: d.store, n, source: d.source === 'off' && changed ? 'off' : d.source, edited: old.edited || !!changed, updated: Date.now()};
    S.products[id] = p; saveProducts();
    S.draft = null; S.cur = {pid: id, grams: p.lastGrams || 100}; go('product');
  },
  delProduct: () => { if (!S.delArm) { S.delArm = true; render(); return; } delete S.products[S.draft.id]; saveProducts(); S.draft = null; go('search'); },
  manual: () => { S.draft = {code: '', name: S.q.trim(), store: '', n: {}, source: 'roka'}; go('draft'); },
  newBatch: () => {
    const name = ($('#bname').value || '').trim().slice(0, 80) || 'Kuha ' + new Date().toLocaleDateString('sl-SI');
    const b = {id: 'b' + uid(), name, date: today(), created: Date.now(), items: [], gross: null, potId: '', tare: 0, eaten: 0, done: false};
    S.batches[b.id] = b; saveBatches(); S.curBatch = b.id; go('batch');
  },
  openBatch: v => { S.curBatch = v; go('batch'); },
  addIng: () => { S.target = {type: 'batch', meal: S.target.meal, batch: S.curBatch}; S.scanList = []; S.camErr = null; go('scan'); },
  pickPot: v => { const b = S.batches[S.curBatch], p = S.settings.pots.find(x => x.id === v); b.potId = p ? p.id : ''; b.tare = p ? p.w : 0; saveBatches(); render(); },
  newPot: () => { S.newPot = !S.newPot; render(); },
  addPot: () => {
    const n = ($('#potName').value || '').trim(), w = num($('#potW').value);
    if (!n || !w) { toast('Vpiši ime in težo posode'); return; }
    S.settings.pots.push({id: 'p' + uid(), name: n.slice(0, 40), w}); saveSettings(); S.newPot = false; render();
  },
  delPot: v => { S.settings.pots = S.settings.pots.filter(p => p.id !== v); saveSettings(); render(); },
  toggleDone: () => { const b = S.batches[S.curBatch]; b.done = !b.done; saveBatches(); go(b.done ? 'batches' : 'batch'); },
  delBatch: () => { if (!S.delArm) { S.delArm = true; render(); return; } delete S.batches[S.curBatch]; saveBatches(); go('batches'); },
  portion: () => { const b = S.batches[S.curBatch]; if (!batchCalc(b).per100) return; S.portion = {batchId: b.id, grams: null, tare: 0, tareId: '', meal: defMeal()}; go('portion'); },
  plate: v => { const p = S.settings.pots.find(x => x.id === v); if (!p) return; S.portion.grams = num($('#pg').value); if (S.portion.tareId === p.id) { S.portion.tareId = ''; S.portion.tare = 0; } else { S.portion.tareId = p.id; S.portion.tare = p.w; } render(); },
  pq: v => { const c = batchCalc(S.batches[S.portion.batchId]); S.portion.tare = 0; S.portion.tareId = ''; S.portion.grams = Math.round(v === 'rest' ? Math.max(0, c.rem) : c.food / 4); render(); },
  pMeal: v => { S.portion.grams = num($('#pg').value); S.portion.meal = v; render(); },
  addPortion: () => {
    S.portion.grams = num($('#pg').value);
    const pn = portionNums(), b = S.batches[S.portion.batchId];
    if (!(pn.net > 0)) { toast('Vpiši težo porcije'); return; }
    if (S.date !== today()) { S.date = today(); loadDay(); }
    S.day.entries.push({id: uid(), meal: S.portion.meal, name: b.name, grams: pn.net, per100: pn.c.per100, n: pn.n, kind: 'batch', refId: b.id}); saveDay();
    b.eaten = (b.eaten || 0) + pn.net; saveBatches();
    toast('Porcija dodana'); go('today');
  },
  editEntry: v => { S.edit = {type: 'entry', id: v, grams: null}; go('edit'); },
  editItem: v => { S.edit = {type: 'item', id: v, grams: null}; go('edit'); },
  saveEdit: () => {
    const g = num($('#eg').value); if (!g || g <= 0) { toast('Vpiši količino'); return; }
    const E = S.edit, src = editSrc(); if (!src) return;
    if (E.type === 'entry') {
      const delta = g - src.grams; src.grams = g; src.n = scale(src.per100, g); saveDay();
      if (src.kind === 'batch' && S.batches[src.refId]) { const b = S.batches[src.refId]; b.eaten = Math.max(0, (b.eaten || 0) + delta); saveBatches(); }
      go('today');
    } else { src.grams = g; saveBatches(); go('batch'); }
  },
  delEdit: () => {
    const E = S.edit, src = editSrc(); if (!src) return;
    if (E.type === 'entry') {
      S.day.entries = S.day.entries.filter(x => x.id !== E.id); saveDay();
      if (src.kind === 'batch' && S.batches[src.refId]) { const b = S.batches[src.refId]; b.eaten = Math.max(0, (b.eaten || 0) - src.grams); saveBatches(); }
      go('today');
    } else { const b = S.batches[S.curBatch]; b.items = b.items.filter(x => x.id !== E.id); saveBatches(); go('batch'); }
  },
  export: () => {
    const data = {}; for (const k of LS.keys()) { try { data[k] = JSON.parse(localStorage.getItem(k)); } catch (e) {} }
    S.settings.lastExport = Date.now(); saveSettings(); data['sh:settings'] = S.settings;
    const blob = new Blob([JSON.stringify({app: 'skener-hranil', v: 1, exported: new Date().toISOString(), data}, null, 1)], {type: 'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `skener-hranil-${today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    render();
  },
  importGo: () => {
    const d = S.importData; if (!d) return;
    for (const k of LS.keys()) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(d.data)) if (k.startsWith('sh:')) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    S.importData = null; loadAll(); toast('Kopija uvožena'); go('today');
  },
  importCancel: () => { S.importData = null; render(); }
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const f = A[t.dataset.act]; if (f) { e.preventDefault(); f(t.dataset.v); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label[role=button]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.id === 'code') A.codeGo();
  if (e.key === 'Enter' && e.target.id === 'bname') A.newBatch();
});
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'grams') updProduct();
  else if (id === 'q') { S.q = e.target.value; $('#results').innerHTML = searchResults(); }
  else if (id === 'dname' || id.startsWith('dk-')) syncDraft();
  else if (id === 'gross') { const b = S.batches[S.curBatch]; b.gross = num(e.target.value); $('#bnums').innerHTML = batchNums(b); }
  else if (id === 'pg') { S.portion.grams = num(e.target.value); updPortion(); }
  else if (id === 'eg') { S.edit.grams = num(e.target.value) || 0; const src = editSrc(); if (src) $('#ecalc').textContent = editCalc(src.per100, S.edit.grams); }
});
document.addEventListener('change', e => {
  const id = e.target.id;
  if (id === 'gross') { const b = S.batches[S.curBatch]; b.gross = num(e.target.value); saveBatches(); render(); }
  else if (id === 'bn') { const b = S.batches[S.curBatch], n = e.target.value.trim(); if (n && n !== b.name) { b.name = n.slice(0, 80); saveBatches(); } }
  else if (id.startsWith('dk-')) { syncDraft(); $('#dwarn').innerHTML = draftWarn(S.draft.n); }
});

$('#fBar').addEventListener('change', async e => {
  const file = e.target.files && e.target.files[0]; e.target.value = ''; if (!file) return;
  busy('Berem črtno kodo …');
  let code = null;
  try { code = await decodeFile(file); } catch (err) { console.warn(err); }
  busy();
  if (code) onCode(code); else toast('Kode ni bilo mogoče prebrati. Slikaj bližje ali vpiši številke.');
});
$('#fImport').addEventListener('change', async e => {
  const file = e.target.files && e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    const j = JSON.parse(await file.text());
    if (!j || j.app !== 'skener-hranil' || typeof j.data !== 'object') throw 0;
    S.importData = {data: j.data, date: new Date(j.exported).toLocaleDateString('sl-SI')}; render();
  } catch (err) { toast('To ni veljavna kopija Skenerja hranil.'); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) Cam.stop();
  else if (S.view === 'scan') { S.camErr = null; render(); }
});

function loadAll() {
  S.products = LS.get('products', {}) || {};
  S.batches = LS.get('batches', {}) || {};
  for (const b of Object.values(S.batches)) b.items = b.items || [];
  const st = LS.get('settings', {}) || {};
  S.settings = {pots: Array.isArray(st.pots) ? st.pots : [], lastExport: st.lastExport || null};
  S.date = today(); loadDay();
}

loadAll();
S.view = 'today'; render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(v => { S.persisted = v; }).catch(() => {});
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
})();
