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
  set(k, v) { try { localStorage.setItem('sh:' + k, JSON.stringify(v)); Sync.touch(); return true; } catch (e) { toast('Shranjevanje ni uspelo – v brskalniku je zmanjkalo prostora'); return false; } },
  keys() { const o = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('sh:')) o.push(k); } } catch (e) {} return o; }
};

/* ---------- stanje ---------- */
const S = {
  view: 'loading', date: today(), products: {}, batches: {}, settings: {pots: [], lastExport: null},
  day: {entries: []}, target: {type:'meal', meal: defMeal(), batch: null}, scanList: [],
  cur: null, draft: null, curBatch: null, portion: null, edit: null, q: '',
  delArm: false, restoreArm: false, cloudChoice: null, importData: null, persisted: null, camErr: null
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
  const serv = b.servings > 0 ? b.servings : null;
  const per1 = serv ? Object.fromEntries(K.map(k => [k, raw[k] / serv])) : null;
  const rem = serv ? Math.max(0, serv - (b.eaten || 0)) : null;
  return {raw, rawW, serv, per1, rem};
}
const fracLabel = (p, s) => `${p === Math.round(p) ? p : fmt(p, 1)}/${s}`;
const entryQty = e => e.portions != null ? `${fracLabel(e.portions, e.servings)} kuhe` : `${f0(e.grams)} g`;

/* ---------- varnostna kopija v oblaku (Vercel Blob prek /api/backup) ---------- */
function snapshot() {
  const data = {};
  for (const k of LS.keys()) { if (k === 'sh:sync' || k === 'sh:syncDirty') continue; try { data[k] = JSON.parse(localStorage.getItem(k)); } catch (e) {} }
  return {app: 'skener-hranil', v: 1, exported: new Date().toISOString(), data};
}
function applySnapshot(snap) {
  for (const k of LS.keys()) if (k !== 'sh:sync') localStorage.removeItem(k);
  for (const [k, v] of Object.entries(snap.data || {})) if (k.startsWith('sh:') && k !== 'sh:sync' && k !== 'sh:syncDirty') { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  loadAll();
}
const hasLocalData = () => LS.keys().some(k => k === 'sh:products' || k.startsWith('sh:day:') || k === 'sh:batches');
const Sync = {
  cfg: {key: '', lastUp: null, err: ''}, timer: 0, running: false, again: false,
  load() { try { const v = JSON.parse(localStorage.getItem('sh:sync') || 'null'); if (v && typeof v === 'object') this.cfg = {key: '', lastUp: null, err: '', ...v}; } catch (e) {} },
  save() { try { localStorage.setItem('sh:sync', JSON.stringify(this.cfg)); } catch (e) {} },
  on() { return !!this.cfg.key; },
  setDirty(v) { try { if (v) localStorage.setItem('sh:syncDirty', '1'); else localStorage.removeItem('sh:syncDirty'); } catch (e) {} },
  dirty() { try { return localStorage.getItem('sh:syncDirty') === '1'; } catch (e) { return false; } },
  touch() { if (!this.on()) return; this.setDirty(true); clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 2500); },
  req(method, body, key) {
    const headers = {'x-sync-key': key || this.cfg.key};
    if (body) headers['content-type'] = 'application/json';
    return withTimeout(fetch('/api/backup', {method, headers, body, cache: 'no-store'}), 20000);
  },
  errText(status) { return status === 401 ? 'Napačen ključ.' : status === 503 ? 'Na Vercelu ni nastavljen SYNC_KEY.' : status === 502 ? 'Shramba Blob na Vercelu ni povezana ali ni dosegljiva.' : 'Napaka strežnika (' + status + ').'; },
  async push() {
    if (!this.on()) return;
    if (this.running) { this.again = true; return; }
    if (navigator.onLine === false) { this.cfg.err = 'Ni povezave – kopija bo narejena, ko bo splet spet na voljo.'; this.save(); return; }
    this.running = true;
    try {
      const r = await this.req('PUT', JSON.stringify(snapshot()));
      if (r.ok) { this.cfg.lastUp = Date.now(); this.cfg.err = ''; this.setDirty(false); }
      else this.cfg.err = this.errText(r.status);
    } catch (e) { this.cfg.err = 'Ni povezave – kopija bo narejena, ko bo splet spet na voljo.'; }
    this.save(); this.running = false;
    if (S.view === 'settings') render();
    if (this.again) { this.again = false; if (this.dirty()) this.push(); }
  },
  async pull(key) {
    const r = await this.req('GET', null, key);
    if (r.status === 404) return {none: true};
    if (!r.ok) return {status: r.status};
    const j = await r.json();
    if (!j || j.app !== 'skener-hranil' || typeof j.data !== 'object') return {status: 500};
    return {snap: j};
  }
};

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
  if (Sync.on() && Sync.cfg.lastUp && Date.now() - Sync.cfg.lastUp < 3 * 864e5) return false;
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
      ${es.length ? `<div class="list">${es.map(e => `<button data-act="editEntry" data-v="${esc(e.id)}"><span style="min-width:0"><span class="ell" style="display:block;font-size:15px;font-weight:500">${esc(e.name)}</span><span class="num sub">${entryQty(e)} · B ${fmt(e.n.protein)} · OH ${fmt(e.n.carb)} · M ${fmt(e.n.fat)}</span></span><span class="num" style="font-weight:600;white-space:nowrap">${f0(e.n.kcal)}</span></button>`).join('')}</div>` : ''}
    </div>`;
  }).join('');
  return `<div class="wrap">
  ${backupDue() ? `<button class="note w" data-act="go" data-v="settings" style="border:0;text-align:left;width:100%">${Sync.on() ? 'Varnostna kopija v oblaku ni uspela že nekaj dni. Preveri →' : 'Podatki so samo na tem telefonu. Vklopi varnostno kopijo →'}</button>` : ''}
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
      ${t.type === 'meal' && ob.length ? `<div><div class="sub" style="font-weight:600;padding:2px 0 6px">Porcija kuhe</div><div class="chips">${ob.map(b => { const c = batchCalc(b); return `<button class="chip" data-act="portionFor" data-v="${esc(b.id)}" ${c.serv ? '' : 'disabled'}>${IC.pot.replace('width="24" height="24"', 'width="16" height="16"')} ${esc(b.name)}${c.serv ? ` <span class="sub num">${f0(c.rem)}/${c.serv}</span>` : ''}</button>`; }).join('')}</div></div>` : ''}
      ${sl.length ? `<div><div class="sub" style="font-weight:600;padding-top:4px">Dodano v ${esc(tgtLabel())}</div><div class="list">${sl.map(i => `<div class="it"><span class="ell" style="font-weight:500">${esc(i.name)} ${i.grams != null ? `<span class="sub num">· ${f0(i.grams)} g</span>` : ''}</span><span class="num" style="font-weight:600">${f0(i.kcal)}</span></div>`).join('')}</div></div>` : ''}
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
  const card = b => { const c = batchCalc(b); return `<button class="card" data-act="openBatch" data-v="${esc(b.id)}" style="text-align:left;display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;color:var(--ink)"><span style="min-width:0"><span class="ell" style="display:block;font-weight:600">${esc(b.name)}</span><span class="sub">${esc(dLabel(b.date))} · ${(b.items || []).length} sestavin${c.serv ? ` · ostane <span class="num">${fracLabel(c.rem, c.serv)}</span>` : ' · porcije niso določene'}</span></span><span class="num" style="font-weight:600;white-space:nowrap;text-align:right">${c.per1 ? `${f0(c.per1.kcal)}<span class="sub" style="display:block;font-weight:400">kcal/porcijo</span>` : `${f0(c.raw.kcal)} kcal`}</span></button>`; };
  return `<div class="wrap"><h1>Kuhe</h1>
  <div class="row"><input type="text" id="bname" placeholder="Ime nove kuhe, npr. Golaž" autocomplete="off" aria-label="Ime nove kuhe"><button class="btn small" data-act="newBatch">Nova</button></div>
  ${ob.length ? ob.map(card).join('') : '<p class="sub">Ni odprtih kuh. Ustvari novo, poskeniraj sestavine in določi število porcij.</p>'}
  ${done.length ? `<details><summary>Zaključene (${done.length})</summary><div style="display:flex;flex-direction:column;gap:10px">${done.map(card).join('')}</div></details>` : ''}
  </div>${nav('batches')}`;
}

const macroGrid = (n, big) => `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${[['protein','Beljakovine','--p'],['carb','Ogljikovi h.','--c'],['fat','Maščobe','--f']].map(([k,l,col]) => `<div><div class="sub" style="font-size:12px">${l}</div><div class="num" style="font-size:${big ? 18 : 16}px;font-weight:600;color:var(${col})">${fmt(n[k])} g</div></div>`).join('')}</div>
  <div class="num sub" style="border-top:1px solid var(--line2);padding-top:10px">Sladkorji ${fmt(n.sugar)} · Vlaknine ${fmt(n.fiber)} · Sol ${fmt(n.salt, 2)} · Nasičene ${fmt(n.sat)} g</div>`;
function batchNums(b) {
  const c = batchCalc(b);
  if (!c.per1) return '<div class="sub">Vpiši, za koliko porcij je kuha, in izračunam hranila na porcijo.</div>';
  return `<div class="row" style="align-items:baseline;gap:6px;padding-top:8px;border-top:1px solid var(--line2)"><span class="num" style="font-size:30px;font-weight:700;line-height:1">${f0(c.per1.kcal)}</span><span class="sub">kcal na porcijo (1/${c.serv})</span></div>
  ${macroGrid(c.per1)}
  <div class="sub">Pojedeno <span class="num">${fracLabel(b.eaten || 0, c.serv)}</span> · ostane <strong class="num" style="color:var(--ink)">${fracLabel(c.rem, c.serv)}</strong></div>`;
}
function vBatch() {
  const b = S.batches[S.curBatch]; if (!b) return vBatches();
  const c = batchCalc(b);
  return `<div class="wrap">
  ${head('', 'batches', `<span class="tag">Kuha · ${esc(dLabel(b.date))}</span>`)}
  <input type="text" id="bn" value="${esc(b.name)}" aria-label="Ime kuhe" style="font-size:22px;font-weight:700;border-color:transparent;background:transparent;padding:0">
  <div class="card" style="padding:4px 14px">
    <div class="row between sub" style="padding:8px 0;font-weight:600;border-bottom:1px solid var(--line)"><span>Sestavine</span><span>kcal</span></div>
    <div class="list">${(b.items || []).map(i => `<button data-act="editItem" data-v="${esc(i.id)}"><span class="ell"><span style="font-weight:500">${esc(i.name)}</span><span class="sub num"> · ${f0(i.grams)} g</span></span><span class="num" style="font-weight:600">${f0((i.per100.kcal || 0) * i.grams / 100)}</span></button>`).join('') || '<div class="it sub">Še ni sestavin.</div>'}</div>
    <div class="row between" style="padding:8px 0"><button class="btn small ghost" style="border:0;padding:0;color:var(--acc)" data-act="addIng">${IC.plus}Dodaj sestavino</button><span class="num sub">${f0(c.rawW)} g · <strong style="color:var(--ink)">${f0(c.raw.kcal)} kcal</strong></span></div>
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:12px">
    <label class="f" for="serv" style="margin:0;font-size:13px;color:var(--ink)">Število porcij</label>
    <div class="row"><button class="icon" style="border-radius:14px;width:48px;height:48px;font-size:22px" data-act="servStep" data-v="-1" aria-label="Manj porcij">−</button>
      <div class="big"><input id="serv" inputmode="numeric" value="${b.servings || ''}" placeholder="7" autocomplete="off"><span class="sub" style="font-size:18px">porcij</span></div>
      <button class="icon" style="border-radius:14px;width:48px;height:48px;font-size:22px" data-act="servStep" data-v="1" aria-label="Več porcij">+</button></div>
    <div id="bnums" style="display:flex;flex-direction:column;gap:10px">${batchNums(b)}</div>
  </div>
  <button class="btn" data-act="portion" ${c.per1 ? '' : 'disabled'}>Dodaj porcijo v obrok</button>
  <div class="row"><button class="btn ghost" data-act="toggleDone">${b.done ? 'Ponovno odpri' : 'Zaključi kuho'}</button><button class="btn danger" data-act="delBatch">${S.delArm ? 'Res izbriši?' : 'Izbriši'}</button></div>
  </div>`;
}

function portionNums() {
  const P = S.portion, b = S.batches[P.batchId], c = batchCalc(b);
  const p = Math.max(0, P.portions || 0), n = Object.fromEntries(K.map(k => [k, c.per1[k] * p]));
  return {p, n, c, html: `<div class="row" style="align-items:baseline;gap:6px"><span class="num" style="font-size:34px;font-weight:700;line-height:1">${f0(n.kcal)}</span><span class="sub">kcal</span></div>
  ${macroGrid(n, true)}
  <div class="sub">Po tem ostane <strong class="num" style="color:var(--ink)">${fracLabel(Math.max(0, c.rem - p), c.serv)}</strong> kuhe</div>`};
}
function vPortion() {
  const P = S.portion, b = S.batches[P.batchId]; if (!b) return vBatches();
  const c = batchCalc(b); if (!c.per1) return vBatch();
  const pn = portionNums();
  return `<div class="wrap">${head(b.name, P.back)}
  <div class="num sub" style="margin-top:-6px">${c.serv} porcij · ${f0(c.per1.kcal)} kcal na porcijo · ostane ${fracLabel(c.rem, c.serv)}</div>
  <div class="card" style="display:flex;flex-direction:column;gap:12px">
    <label class="f" for="pp" style="margin:0">Koliko porcij</label>
    <div class="row"><button class="icon" style="border-radius:14px;width:48px;height:48px;font-size:22px" data-act="pStep" data-v="-0.5" aria-label="Manj">−</button>
      <div class="big"><input id="pp" inputmode="decimal" value="${inVal(P.portions)}" autocomplete="off"><span class="sub num" style="font-size:18px">/ ${c.serv}</span></div>
      <button class="icon" style="border-radius:14px;width:48px;height:48px;font-size:22px" data-act="pStep" data-v="0.5" aria-label="Več">+</button></div>
    <div class="chips">${[0.5, 1, 2].map(v => `<button class="chip" data-act="pSet" data-v="${v}">${v === 0.5 ? '½' : v} porcij${v === 1 ? 'a' : v === 2 ? 'i' : 'e'}</button>`).join('')}${c.rem > 0 ? `<button class="chip" data-act="pSet" data-v="${c.rem}">Ostanek (${fracLabel(c.rem, c.serv)})</button>` : ''}</div>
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
const nLine = n => `${f0(n.kcal)} kcal · B ${fmt(n.protein)} · OH ${fmt(n.carb)} · M ${fmt(n.fat)}`;
const editN = (src, q) => src.portions != null ? Object.fromEntries(K.map(k => [k, (src.per1[k] || 0) * q])) : scale(src.per100, q);
function vEdit() {
  const E = S.edit, src = editSrc(); if (!src) return E.type === 'entry' ? vToday() : vBatch();
  const byP = src.portions != null;
  if (E.q == null) E.q = byP ? src.portions : src.grams;
  return `<div class="wrap">${head(src.name, E.type === 'entry' ? 'today' : 'batch')}
  <div class="card" style="display:flex;flex-direction:column;gap:12px"><label class="f" for="eg" style="margin:0">${byP ? 'Porcij' : 'Količina'}</label>
  <div class="big"><input id="eg" inputmode="decimal" value="${inVal(E.q)}" autocomplete="off"><span class="sub num" style="font-size:20px">${byP ? '/ ' + src.servings : 'g'}</span></div>
  <div class="num sub" id="ecalc" style="text-align:center">${nLine(editN(src, E.q))}</div></div>
  <button class="btn" data-act="saveEdit">Shrani</button><button class="btn danger" data-act="delEdit">Odstrani</button></div>`;
}

function vSettings() {
  const nP = Object.keys(S.products).length, nB = Object.keys(S.batches).length, nD = LS.keys().filter(k => k.startsWith('sh:day:')).length;
  const last = S.settings.lastExport ? new Date(S.settings.lastExport).toLocaleDateString('sl-SI') : 'še nikoli';
  const up = Sync.cfg.lastUp ? new Date(Sync.cfg.lastUp).toLocaleString('sl-SI', {day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit'}) : 'še ni bilo';
  const cloud = Sync.on()
    ? `<div class="note">Samodejna kopija je vklopljena. Po vsaki spremembi se v nekaj sekundah shrani v tvojo zasebno shrambo na Vercelu.<br>Zadnja kopija: <strong class="num">${esc(up)}</strong></div>
      ${Sync.cfg.err ? `<div class="note w">${esc(Sync.cfg.err)}</div>` : ''}
      <div class="row"><button class="btn ghost" data-act="syncNow">Kopiraj zdaj</button><button class="btn ghost" data-act="restoreArm">Obnovi iz oblaka</button></div>
      ${S.restoreArm ? `<div class="note w">Obnova <strong>zamenja</strong> podatke na tem telefonu z zadnjo kopijo v oblaku.</div><div class="row"><button class="btn danger" data-act="restoreGo">Zamenjaj podatke</button><button class="btn ghost" data-act="restoreCancel">Prekliči</button></div>` : ''}
      <button class="btn danger" data-act="syncOff">Izklopi kopijo v oblak</button>`
    : `<div class="sub">Vpiši ključ, ki si ga na Vercelu nastavil kot <span class="num">SYNC_KEY</span>. Na novem telefonu z istim ključem podatke obnoviš.</div>
      <div class="row"><input type="text" id="skey" placeholder="ključ" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ključ za varnostno kopijo"><button class="btn small" data-act="syncConnect">Poveži</button></div>
      ${S.cloudChoice ? `<div class="note w">V oblaku že obstaja kopija z dne ${esc(S.cloudChoice.date)}, na tem telefonu pa so tudi podatki. Kaj obdržim?</div><button class="btn" data-act="cloudUseRemote">Obnovi iz oblaka (zamenja telefon)</button><button class="btn ghost" data-act="cloudUseLocal">Obdrži telefon (prepiše oblak)</button>` : ''}`;
  return `<div class="wrap">${head('Nastavitve', 'today')}
  <div class="card" style="display:flex;flex-direction:column;gap:10px">
    <h2 style="margin:0">Kopija v oblaku</h2>
    ${cloud}
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:10px">
    <h2 style="margin:0">Ročna kopija</h2>
    <div class="sub">Na telefonu: <span class="num">${nP}</span> živil, <span class="num">${nB}</span> kuh, <span class="num">${nD}</span> dni. Zadnji izvoz: ${esc(last)}.</div>
    ${S.persisted === false ? '<div class="note w">Aplikacijo odpiraj z ikone na začetnem zaslonu, ne iz Safarija – tam iOS podatke prej pobriše.</div>' : ''}
    <button class="btn ghost" data-act="export">Izvozi kopijo (.json)</button>
    <label for="fImport" class="btn ghost" role="button" tabindex="0">Uvozi kopijo</label>
    ${S.importData ? `<div class="note w">Uvoz bo <strong>zamenjal</strong> vse trenutne podatke s kopijo z dne ${esc(S.importData.date)}.</div><div class="row"><button class="btn danger" data-act="importGo">Zamenjaj podatke</button><button class="btn ghost" data-act="importCancel">Prekliči</button></div>` : ''}
  </div>
  <p class="sub">Hranilne vrednosti: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (ODbL).</p>
  </div>`;
}

const VIEWS = {today: vToday, scan: vScan, product: vProduct, draft: vDraft, search: vSearch, batches: vBatches, batch: vBatch, portion: vPortion, edit: vEdit, settings: vSettings};
const CAM_VIEWS = new Set(['scan', 'product', 'draft', 'search', 'portion']);
function render() {
  const v = VIEWS[S.view];
  $('#app').innerHTML = v ? v() : '<div class="wrap"><p class="sub">Nalagam …</p></div>';
  if (S.view === 'scan' && !S.camErr) Cam.ensure();
}
function go(v) {
  if (!CAM_VIEWS.has(v)) Cam.stop();
  else if (v !== 'scan') { Cam.on = false; clearTimeout(Cam.timer); }
  S.view = v; S.delArm = false; S.restoreArm = false; S.cloudChoice = null; render(); window.scrollTo(0, 0);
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
  scan: () => { S.target = {type: 'meal', meal: defMeal(), batch: S.target.batch}; S.scanList = []; S.camErr = null; go('scan'); },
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
    const b = {id: 'b' + uid(), name, date: today(), created: Date.now(), items: [], servings: null, eaten: 0, done: false};
    S.batches[b.id] = b; saveBatches(); S.curBatch = b.id; go('batch');
  },
  openBatch: v => { S.curBatch = v; go('batch'); },
  addIng: () => { S.target = {type: 'batch', meal: S.target.meal, batch: S.curBatch}; S.scanList = []; S.camErr = null; go('scan'); },
  servStep: v => { const b = S.batches[S.curBatch]; b.servings = Math.max(1, Math.min(99, (b.servings || 0) + (+v))); saveBatches(); render(); },
  toggleDone: () => { const b = S.batches[S.curBatch]; b.done = !b.done; saveBatches(); go(b.done ? 'batches' : 'batch'); },
  delBatch: () => { if (!S.delArm) { S.delArm = true; render(); return; } delete S.batches[S.curBatch]; saveBatches(); go('batches'); },
  portion: () => { const b = S.batches[S.curBatch]; if (!batchCalc(b).per1) return; S.portion = {batchId: b.id, portions: 1, meal: defMeal(), back: 'batch'}; go('portion'); },
  portionFor: v => { const b = S.batches[v]; if (!b || !batchCalc(b).per1) return; S.portion = {batchId: b.id, portions: 1, meal: S.target.meal, back: 'scan'}; go('portion'); },
  pStep: v => { const el = $('#pp'); const p = Math.max(0.5, Math.round(((num(el.value) || 0) + (+v)) * 2) / 2); el.value = inVal(p); S.portion.portions = p; updPortion(); },
  pSet: v => { $('#pp').value = inVal(+v); S.portion.portions = +v; updPortion(); },
  pMeal: v => { S.portion.portions = num($('#pp').value); S.portion.meal = v; render(); },
  addPortion: () => {
    S.portion.portions = num($('#pp').value);
    const P = S.portion, pn = portionNums(), b = S.batches[P.batchId];
    if (!(pn.p > 0)) { toast('Vpiši število porcij'); return; }
    if (P.back !== 'scan' && S.date !== today()) { S.date = today(); loadDay(); }
    S.day.entries.push({id: uid(), meal: P.meal, name: b.name, portions: pn.p, servings: pn.c.serv, per1: {...pn.c.per1}, n: pn.n, kind: 'batch', refId: b.id}); saveDay();
    b.eaten = (b.eaten || 0) + pn.p; saveBatches();
    if (P.back === 'scan') { S.target.meal = P.meal; S.scanList.push({name: `${b.name} ${fracLabel(pn.p, pn.c.serv)}`, grams: null, kcal: pn.n.kcal}); toast('Porcija dodana'); go('scan'); }
    else { toast('Porcija dodana'); go('today'); }
  },
  editEntry: v => { S.edit = {type: 'entry', id: v, q: null}; go('edit'); },
  editItem: v => { S.edit = {type: 'item', id: v, q: null}; go('edit'); },
  saveEdit: () => {
    const q = num($('#eg').value); if (!q || q <= 0) { toast('Vpiši količino'); return; }
    const E = S.edit, src = editSrc(); if (!src) return;
    if (E.type === 'entry') {
      const byP = src.portions != null, delta = q - (byP ? src.portions : src.grams);
      if (byP) { src.portions = q; src.n = editN(src, q); } else { src.grams = q; src.n = scale(src.per100, q); }
      saveDay();
      if (byP && S.batches[src.refId]) { const b = S.batches[src.refId]; b.eaten = Math.max(0, (b.eaten || 0) + delta); saveBatches(); }
      go('today');
    } else { src.grams = q; saveBatches(); go('batch'); }
  },
  delEdit: () => {
    const E = S.edit, src = editSrc(); if (!src) return;
    if (E.type === 'entry') {
      S.day.entries = S.day.entries.filter(x => x.id !== E.id); saveDay();
      if (src.portions != null && S.batches[src.refId]) { const b = S.batches[src.refId]; b.eaten = Math.max(0, (b.eaten || 0) - src.portions); saveBatches(); }
      go('today');
    } else { const b = S.batches[S.curBatch]; b.items = b.items.filter(x => x.id !== E.id); saveBatches(); go('batch'); }
  },
  export: () => {
    S.settings.lastExport = Date.now(); saveSettings();
    const blob = new Blob([JSON.stringify(snapshot(), null, 1)], {type: 'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `skener-hranil-${today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    render();
  },
  importGo: () => { const d = S.importData; if (!d) return; applySnapshot({data: d.data}); S.importData = null; Sync.touch(); toast('Kopija uvožena'); go('today'); },
  importCancel: () => { S.importData = null; render(); },
  syncConnect: async () => {
    const key = ($('#skey').value || '').trim(); if (key.length < 8) { toast('Ključ naj ima vsaj 8 znakov'); return; }
    busy('Preverjam povezavo …');
    let res; try { res = await Sync.pull(key); } catch (e) { res = {status: 0}; }
    busy();
    if (res.status != null) { toast(res.status ? Sync.errText(res.status) : 'Strežnik ni dosegljiv.'); return; }
    Sync.cfg = {key, lastUp: null, err: ''}; Sync.save();
    if (res.snap && !hasLocalData()) { applySnapshot(res.snap); toast('Podatki obnovljeni iz oblaka'); go('today'); return; }
    if (res.snap) { S.cloudChoice = {snap: res.snap, date: new Date(res.snap.exported).toLocaleDateString('sl-SI')}; render(); return; }
    Sync.setDirty(true); await Sync.push(); toast('Kopija v oblak je vklopljena'); render();
  },
  cloudUseRemote: () => { const c = S.cloudChoice; if (!c) return; applySnapshot(c.snap); Sync.cfg.lastUp = Date.now(); Sync.save(); S.cloudChoice = null; toast('Podatki obnovljeni iz oblaka'); go('today'); },
  cloudUseLocal: async () => { S.cloudChoice = null; Sync.setDirty(true); await Sync.push(); toast('Kopija v oblak je vklopljena'); render(); },
  syncNow: async () => { busy('Shranjujem v oblak …'); Sync.setDirty(true); await Sync.push(); busy(); toast(Sync.cfg.err || 'Kopija shranjena'); },
  restoreArm: () => { S.restoreArm = true; render(); },
  restoreCancel: () => { S.restoreArm = false; render(); },
  restoreGo: async () => {
    busy('Nalagam kopijo …');
    let res; try { res = await Sync.pull(); } catch (e) { res = {status: 0}; }
    busy();
    if (res.none) { toast('V oblaku še ni kopije.'); return; }
    if (!res.snap) { toast(res.status ? Sync.errText(res.status) : 'Strežnik ni dosegljiv.'); return; }
    applySnapshot(res.snap); Sync.setDirty(false); toast('Podatki obnovljeni iz oblaka'); go('today');
  },
  syncOff: () => { Sync.cfg = {key: '', lastUp: null, err: ''}; Sync.save(); Sync.setDirty(false); render(); }
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const f = A[t.dataset.act]; if (f) { e.preventDefault(); f(t.dataset.v); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label[role=button]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.id === 'code') A.codeGo();
  if (e.key === 'Enter' && e.target.id === 'bname') A.newBatch();
  if (e.key === 'Enter' && e.target.id === 'skey') A.syncConnect();
});
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'grams') updProduct();
  else if (id === 'q') { S.q = e.target.value; $('#results').innerHTML = searchResults(); }
  else if (id === 'dname' || id.startsWith('dk-')) syncDraft();
  else if (id === 'serv') { const b = S.batches[S.curBatch], v = Math.round(num(e.target.value) || 0); b.servings = v > 0 ? Math.min(99, v) : null; $('#bnums').innerHTML = batchNums(b); }
  else if (id === 'pp') { S.portion.portions = num(e.target.value); updPortion(); }
  else if (id === 'eg') { S.edit.q = num(e.target.value) || 0; const src = editSrc(); if (src) $('#ecalc').textContent = nLine(editN(src, S.edit.q)); }
});
document.addEventListener('change', e => {
  const id = e.target.id;
  if (id === 'serv') { saveBatches(); render(); }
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
  for (const b of Object.values(S.batches)) {
    b.items = b.items || [];
    if (!('servings' in b)) { b.servings = null; b.eaten = 0; delete b.gross; delete b.tare; delete b.potId; }
  }
  const st = LS.get('settings', {}) || {};
  S.settings = {pots: Array.isArray(st.pots) ? st.pots : [], lastExport: st.lastExport || null};
  S.date = today(); loadDay();
}

Sync.load();
loadAll();
S.view = 'today'; render();
if (Sync.on() && Sync.dirty()) Sync.push();
window.addEventListener('online', () => { if (Sync.on() && Sync.dirty()) Sync.push(); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(v => { S.persisted = v; }).catch(() => {});
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname) || location.hostname.endsWith('.local');
if ('serviceWorker' in navigator) {
  if (isLocal) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
  else window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
})();
