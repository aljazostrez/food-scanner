# Skener hranil

Spletna aplikacija za iPhone. Skeniraš črtno kodo, aplikacija prebere hranilne vrednosti iz [Open Food Facts](https://world.openfoodfacts.org), ti vpišeš grame in dobiš makrohranila za obrok ali za kuho, ki jo razdeliš na več obrokov.

- **Skener v živo** s kamero (zxing-wasm, brez strežnika).
- **Open Food Facts API** za hranila. Kar najde, se shrani lokalno; kar ne najde, vneseš ročno in se zapomni.
- **Kuhe:** kuha (npr. »Golaž«) ima sestavine in število porcij; v obrok dodaš »1/7 Golaž« in po želji še kaj zraven.
- **Dnevni cilj:** v Nastavitvah vpišeš cilj za kcal, beljakovine, OH in maščobe; kar je večje od 0, se na dnevnem pregledu prikaže kot krožni graf.
- **Vsi podatki samo na napravi** (localStorage), brez strežnika; ročni izvoz/uvoz kopije v Nastavitvah.
- Brez build koraka za frontend: čisti HTML, CSS in JS. Deluje tudi brez povezave (service worker).

## Struktura

| Datoteka | Namen |
|---|---|
| `index.html` | ogrodje strani |
| `style.css` | videz (svetla in temna tema) |
| `app.js` | vsa logika: pogledi, shramba, kamera, Open Food Facts |
| `zxing/` | bralnik črtnih kod (zxing-wasm 2.2.4, reader build) |
| `sw.js` | predpomnilnik za delovanje brez povezave; ob spremembah povečaj `VERSION` |
| `vercel.json` | glave (kamera, predpomnjenje) |

## Lokalno (z avtomatskim osveževanjem)

```bash
trap 'kill 0' EXIT; (while true; do git pull -q --ff-only 2>/dev/null; sleep 5; done) & npx --yes browser-sync start --server --files "*.html,*.css,*.js" --port 5173 --no-notify
```

PowerShell (Windows):

```powershell
$dir = (Get-Location).Path; $pull = Start-Job { Set-Location $using:dir; while ($true) { git pull -q --ff-only 2>$null; Start-Sleep 5 } }; try { npx.cmd --yes browser-sync start --server --files "*.html,*.css,*.js" --port 5173 --no-notify } finally { Stop-Job $pull; Remove-Job $pull }
```

Na `localhost` se service worker ne registrira (da ne predpomni starih datotek). Kamera deluje na `localhost` in `https://`; za iPhone uporabi Vercel URL.

## Deploy na Vercel

1. Na vercel.com → **Add New… → Project** → uvozi ta GitHub repozitorij.
2. Framework preset: **Other**. Build command: prazno. Output directory: `.` (koren).
3. Deploy. Vsak push na `main` se objavi samodejno.

## Na iPhonu

Odpri URL v Safariju → **Deli → Dodaj na začetni zaslon**. Tako aplikacija dela kot samostojna in iOS podatkov ne briše. Kljub temu občasno naredi varnostno kopijo (Nastavitve → Izvozi).

## Podatkovni model (localStorage, predpona `sh:`)

- `sh:products` – `{ [id]: {id, code, name, store, n:{kcal,fat,sat,carb,sugar,fiber,protein,salt} na 100 g, source, lastGrams} }`; `id` je EAN ali `g…` za živila brez kode
- `sh:day:YYYY-MM-DD` – `{entries:[{id, meal, name, grams, per100, n, kind:'product'|'batch', refId}]}`
- `sh:batches` – `{ [id]: {id, name, date, items:[{id,pid,name,grams,per100}], servings, eaten (porcije), done} }`
- `sh:day:*` vnos iz kuhe: `{kind:'batch', refId, portions, servings, per1 (hranila na porcijo), n}`
- `sh:settings` – `{lastExport, goals:{kcal,protein,carb,fat}}` (0 = brez cilja)

Hranilne vrednosti © prispevki Open Food Facts, licenca ODbL.
