// Varnostna kopija podatkov v zasebno shrambo Vercel Blob.
// GET  /api/backup  -> zadnja kopija (404, če je še ni)
// PUT  /api/backup  -> shrani kopijo (latest + dnevni posnetek)
// Zaščiteno z glavo x-sync-key, ki se mora ujemati z okoljsko spremenljivko SYNC_KEY.
import { get, put } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

const LATEST = 'backup/latest.json';
const MAX_BYTES = 4_000_000;

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
});

function guard(request) {
  const want = process.env.SYNC_KEY || '';
  if (!want) return json(503, { error: 'not_configured' });
  const got = request.headers.get('x-sync-key') || '';
  const a = Buffer.from(want), b = Buffer.from(got);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return json(401, { error: 'unauthorized' });
  return null;
}

export async function GET(request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const r = await get(LATEST, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200 || !r.stream) return json(404, { error: 'none' });
    return new Response(r.stream, {
      status: 200,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-uploaded-at': new Date(r.blob.uploadedAt).toISOString() }
    });
  } catch (e) {
    if (e && e.name === 'BlobNotFoundError') return json(404, { error: 'none' });
    console.error('backup GET', e);
    return json(502, { error: 'blob_error' });
  }
}

export async function PUT(request) {
  const denied = guard(request);
  if (denied) return denied;
  let body;
  try { body = await request.text(); } catch { return json(400, { error: 'bad_body' }); }
  if (body.length > MAX_BYTES) return json(413, { error: 'too_large' });
  let snap;
  try { snap = JSON.parse(body); } catch { return json(400, { error: 'bad_json' }); }
  if (!snap || snap.app !== 'skener-hranil' || typeof snap.data !== 'object' || snap.data === null) return json(400, { error: 'bad_snapshot' });

  const opts = { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' };
  const day = new Date().toISOString().slice(0, 10);
  try {
    await put(LATEST, body, opts);
    await put(`backup/daily/${day}.json`, body, opts);
    return json(200, { ok: true, at: new Date().toISOString() });
  } catch (e) {
    console.error('backup PUT', e);
    return json(502, { error: 'blob_error' });
  }
}
