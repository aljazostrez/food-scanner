# Skener hranil

Spletna aplikacija za iPhone. Skeniraš črtno kodo, aplikacija prebere hranilne vrednosti iz [Open Food Facts](https://world.openfoodfacts.org), ti vpišeš grame in dobiš makrohranila za obrok ali za kuho, ki jo razdeliš na več obrokov.

- **Skener v živo** s kamero (zxing-wasm, brez strežnika).
- **Open Food Facts API** za hranila. Kar najde, se shrani lokalno; kar ne najde, vneseš ročno in se zapomni.
- **Kuhe:** kuha (npr. »Golaž«) ima sestavine in število porcij; v obrok dodaš »1/7 Golaž« in po želji še kaj zraven.
- **Podatki na napravi** (localStorage) + **samodejna kopija v oblak** (zasebni Vercel Blob prek `/api/backup`), ročni izvoz/uvoz v Nastavitvah.
- Brez build koraka za frontend: čisti HTML, CSS in JS. Deluje tudi brez povezave (service worker).

## Struktura

| Datoteka | Namen |
|---|---|
| `index.html` | ogrodje strani |
| `style.css` | videz (svetla in temna tema) |
| `app.js` | vsa logika: pogledi, shramba, kamera, Open Food Facts |
| `zxing/` | bralnik črtnih kod (zxing-wasm 2.2.4, reader build) |
| `sw.js` | predpomnilnik za delovanje brez povezave; ob spremembah povečaj `VERSION` |
| `api/backup.js` | Vercel funkcija: GET/PUT kopije v zasebni Blob, zaščiteno s `SYNC_KEY` |
| `vercel.json` | glave (kamera, predpomnjenje) |

## Lokalno (z avtomatskim osveževanjem)

```bash
trap 'kill 0' EXIT; (while true; do git pull -q --ff-only 2>/dev/null; sleep 5; done) & npx --yes browser-sync start --server --files "*.html,*.css,*.js" --port 5173 --no-notify
```

Na `localhost` se service worker ne registrira (da ne predpomni starih datotek), `/api/backup` pa ne deluje (to je Vercel funkcija; za to `npx vercel dev`). Kamera deluje na `localhost` in `https://`; za iPhone uporabi Vercel URL.

## Deploy na Vercel

1. Na vercel.com → **Add New… → Project** → uvozi ta GitHub repozitorij.
2. Framework preset: **Other**. Build command: prazno. Output directory: `.` (koren).
3. Deploy. Vsak push na `main` se objavi samodejno.

### Kopija v oblak (enkratna nastavitev)

1. V projektu na Vercelu: **Storage → Create → Blob**, dostop **Private**, poveži s projektom (doda `BLOB_READ_WRITE_TOKEN`).
2. **Settings → Environment Variables** → dodaj `SYNC_KEY` = dolg naključen niz (npr. `openssl rand -base64 24`), za Production.
3. **Redeploy** (spremenljivke veljajo šele za nov deploy).
4. V aplikaciji: Nastavitve → Kopija v oblaku → vpiši isti ključ → Poveži.

Kopija se naloži nekaj sekund po vsaki spremembi (`backup/latest.json`), poleg tega en posnetek na dan (`backup/daily/YYYY-MM-DD.json`). Na novem telefonu vpišeš isti ključ in podatki se obnovijo. Zadnji zapis zmaga – ne vpisuj hkrati z dveh naprav.

## Na iPhonu

Odpri URL v Safariju → **Deli → Dodaj na začetni zaslon**. Tako aplikacija dela kot samostojna in iOS podatkov ne briše. Kljub temu občasno naredi varnostno kopijo (Nastavitve → Izvozi).

## Podatkovni model (localStorage, predpona `sh:`)

- `sh:products` – `{ [id]: {id, code, name, store, n:{kcal,fat,sat,carb,sugar,fiber,protein,salt} na 100 g, source, lastGrams} }`; `id` je EAN ali `g…` za živila brez kode
- `sh:day:YYYY-MM-DD` – `{entries:[{id, meal, name, grams, per100, n, kind:'product'|'batch', refId}]}`
- `sh:batches` – `{ [id]: {id, name, date, items:[{id,pid,name,grams,per100}], servings, eaten (porcije), done} }`
- `sh:day:*` vnos iz kuhe: `{kind:'batch', refId, portions, servings, per1 (hranila na porcijo), n}`
- `sh:settings` – `{lastExport}`; `sh:sync` – ključ in stanje kopije (ni del izvoza)

Hranilne vrednosti © prispevki Open Food Facts, licenca ODbL.
