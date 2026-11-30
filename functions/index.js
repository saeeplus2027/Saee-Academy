const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');

initializeApp();
// IMPORTANT: the web app uses a named Firestore database, not (default).
// Admin password configuration must use the same database.
const FIRESTORE_DATABASE_ID = 'ai-studio-c2edcba4-9fd6-4581-9f6d-03d68e822854';
const db = getFirestore(undefined, FIRESTORE_DATABASE_ID);
const adminAuth = getAuth();
const CONFIG_REF = db.doc('privateAdminConfig/password');
const ADMIN_UID = 'saee-academy-admin-portal';
const MIN_PASSWORD_LENGTH = 10;

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
    throw new HttpsError('invalid-argument', 'كلمة المرور يجب أن تكون بين 10 و128 حرفاً.');
  }
}
function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString('hex');
}
function matches(password, salt, storedHash) {
  const candidate = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
async function makeAdminToken() {
  try { await adminAuth.getUser(ADMIN_UID); }
  catch { await adminAuth.createUser({ uid: ADMIN_UID, displayName: 'Saee Academy Admin' }); }
  return adminAuth.createCustomToken(ADMIN_UID, { admin: true });
}

exports.adminPasswordStatus = onCall(async () => {
  const snap = await CONFIG_REF.get();
  return { configured: snap.exists && !!snap.get('passwordHash') };
});

exports.setupAdminPassword = onCall(async (request) => {
  const { password, confirm } = request.data || {};
  validatePassword(password);
  if (password !== confirm) throw new HttpsError('invalid-argument', 'كلمتا المرور غير متطابقتين.');
  const salt = randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  await db.runTransaction(async tx => {
    const snap = await tx.get(CONFIG_REF);
    if (snap.exists && snap.get('passwordHash')) throw new HttpsError('already-exists', 'تم إعداد كلمة مرور الإدارة مسبقاً.');
    tx.set(CONFIG_REF, { passwordHash, salt, createdAt: new Date(), updatedAt: new Date() });
  });
  return { customToken: await makeAdminToken() };
});

exports.loginAdminPassword = onCall(async (request) => {
  const { password } = request.data || {};
  if (typeof password !== 'string' || !password) throw new HttpsError('invalid-argument', 'أدخل كلمة المرور.');
  const snap = await CONFIG_REF.get();
  if (!snap.exists || !snap.get('passwordHash')) throw new HttpsError('failed-precondition', 'لم يتم إنشاء كلمة مرور الإدارة بعد.');
  if (!matches(password, snap.get('salt'), snap.get('passwordHash'))) throw new HttpsError('unauthenticated', 'كلمة المرور غير صحيحة.');
  return { customToken: await makeAdminToken() };
});

exports.changeAdminPassword = onCall(async (request) => {
  if (!request.auth || request.auth.uid !== ADMIN_UID || request.auth.token.admin !== true) {
    throw new HttpsError('unauthenticated', 'سجّل الدخول إلى لوحة الإدارة أولاً.');
  }
  const { currentPassword, password, confirm } = request.data || {};
  validatePassword(currentPassword);
  validatePassword(password);
  if (password !== confirm) throw new HttpsError('invalid-argument', 'كلمتا المرور الجديدتان غير متطابقتين.');
  const snap = await CONFIG_REF.get();
  if (!snap.exists || !matches(currentPassword, snap.get('salt'), snap.get('passwordHash'))) {
    throw new HttpsError('unauthenticated', 'كلمة المرور الحالية غير صحيحة.');
  }
  const salt = randomBytes(16).toString('hex');
  await CONFIG_REF.set({ passwordHash: hashPassword(password, salt), salt, createdAt: snap.get('createdAt') || new Date(), updatedAt: new Date() });
  return { ok: true };
});
