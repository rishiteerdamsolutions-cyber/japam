import { getDb, jsonResponse, verifyFirebaseUser, jsonInternalServerError } from '../_lib.js';

const DEITY_IDS = new Set([
  'rama', 'shiva', 'ganesh', 'surya', 'shakthi', 'krishna', 'shanmukha', 'venkateswara',
  'hanuman', 'narasimha', 'lakshmi', 'durga', 'saraswati', 'ayyappan', 'jagannath', 'dattatreya',
  'saiBaba', 'narayana', 'iskcon', 'guru', 'shani', 'rahu', 'ketu', 'bramhamgaaru',
]);

function sanitizeDuty(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const deityId = typeof raw.deityId === 'string' ? raw.deityId : '';
  if (!DEITY_IDS.has(deityId)) return null;
  const target = Math.max(1, Math.min(200000, Math.round(Number(raw.target) || 0)));
  const done = Math.max(0, Math.min(target, Math.round(Number(raw.done) || 0)));
  return { deityId, target, done };
}

function sanitizeSankalpa(raw) {
  if (raw == null) return null;
  if (!raw || typeof raw !== 'object') return null;
  const wish = typeof raw.wish === 'string' ? raw.wish.trim().slice(0, 500) : '';
  if (!wish) return null;
  const duties = Array.isArray(raw.duties) ? raw.duties.map(sanitizeDuty).filter(Boolean).slice(0, 4) : [];
  if (!duties.length) return null;
  const status = raw.status === 'complete' ? 'complete' : 'active';
  return {
    id: typeof raw.id === 'string' ? raw.id.slice(0, 40) : `sk_${Date.now()}`,
    wish,
    intent: typeof raw.intent === 'string' ? raw.intent.slice(0, 32) : 'vow',
    severity: Math.max(1, Math.min(4, Math.round(Number(raw.severity) || 1))),
    reasonKey: typeof raw.reasonKey === 'string' ? raw.reasonKey.slice(0, 80) : 'sankalpa.reason.vow',
    duties,
    status,
    createdAt: Math.max(0, Math.round(Number(raw.createdAt) || Date.now())),
    completedAt: status === 'complete' ? Math.max(0, Math.round(Number(raw.completedAt) || Date.now())) : null,
  };
}

/** GET /api/user/sankalpa */
export async function GET(request) {
  const uid = await verifyFirebaseUser(request);
  if (!uid) return jsonResponse({ error: 'Unauthorized' }, 401);
  const db = getDb();
  if (!db) return jsonResponse({ error: 'Database not configured' }, 503);
  try {
    const snap = await db.doc(`users/${uid}/data/sankalpa`).get();
    if (!snap.exists) return jsonResponse({ sankalpa: null }, 200);
    return jsonResponse({ sankalpa: sanitizeSankalpa(snap.data()) }, 200);
  } catch (e) {
    console.error('user sankalpa GET', e);
    return jsonInternalServerError(e, 'api/_handlers/user/sankalpa.js');
  }
}

/** POST /api/user/sankalpa  Body: { sankalpa } */
export async function POST(request) {
  const uid = await verifyFirebaseUser(request);
  if (!uid) return jsonResponse({ error: 'Unauthorized' }, 401);
  const db = getDb();
  if (!db) return jsonResponse({ error: 'Database not configured' }, 503);
  try {
    const body = await request.json().catch(() => ({}));
    const sankalpa = sanitizeSankalpa(body?.sankalpa ?? null);
    if (!sankalpa) {
      await db.doc(`users/${uid}/data/sankalpa`).delete().catch(() => {});
      return jsonResponse({ ok: true, sankalpa: null }, 200);
    }
    await db.doc(`users/${uid}/data/sankalpa`).set(sankalpa, { merge: false });
    return jsonResponse({ ok: true, sankalpa }, 200);
  } catch (e) {
    console.error('user sankalpa POST', e);
    return jsonInternalServerError(e, 'api/_handlers/user/sankalpa.js');
  }
}
