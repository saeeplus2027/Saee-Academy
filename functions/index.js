const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { logger } = require('firebase-functions');
const { initializeApp, getApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');

initializeApp();

const REGION = 'us-central1';
const FIRESTORE_DATABASE_ID = 'ai-studio-c2edcba4-9fd6-4581-9f6d-03d68e822854';
const ADMIN_UID = 'saee-academy-admin-portal';
const MIN_PASSWORD_LENGTH = 10;

const db = getFirestore(getApp(), FIRESTORE_DATABASE_ID);
const adminAuth = getAuth(getApp());
const CONFIG_REF = db.doc('privateAdminConfig/password');

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
    throw new HttpsError('invalid-argument', 'كلمة المرور يجب أن تكون بين 10 و128 حرفاً.');
  }
}

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString('hex');
}

function matches(password, salt, storedHash) {
  if (typeof salt !== 'string' || typeof storedHash !== 'string') return false;
  const candidate = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

async function ensureAdminUser() {
  try {
    await adminAuth.getUser(ADMIN_UID);
  } catch (error) {
    if (error && error.code === 'auth/user-not-found') {
      await adminAuth.createUser({
        uid: ADMIN_UID,
        displayName: 'Saee Academy Admin',
      });
    } else {
      logger.error('Could not read admin auth user', error);
      throw new HttpsError('internal', 'تعذر التحقق من حساب الإدارة في Firebase Authentication.');
    }
  }
}

async function createAdminCustomToken() {
  await ensureAdminUser();
  try {
    return await adminAuth.createCustomToken(ADMIN_UID, { admin: true });
  } catch (error) {
    logger.error('Could not sign admin custom token. Check service-account iam.serviceAccounts.signBlob permission.', error);
    throw new HttpsError(
      'failed-precondition',
      'تم التحقق من كلمة المرور، لكن Firebase لم يستطع إصدار جلسة الأدمن. امنح حساب خدمة Functions صلاحية Service Account Token Creator ثم أعد نشر الوظائف.'
    );
  }
}

function logAndThrow(context, error) {
  if (error instanceof HttpsError) throw error;
  logger.error(`Admin portal ${context} failed`, error);
  throw new HttpsError(
    'internal',
    `تعذر تنفيذ ${context} في Firebase. راجع Functions Logs لمعرفة السبب التفصيلي.`
  );
}

exports.adminPasswordStatus = onCall({ region: REGION }, async () => {
  try {
    const snap = await CONFIG_REF.get();
    return { configured: snap.exists && !!snap.get('passwordHash') };
  } catch (error) {
    logAndThrow('فحص إعداد كلمة المرور', error);
  }
});

exports.setupAdminPassword = onCall({ region: REGION }, async (request) => {
  try {
    const { password, confirm } = request.data || {};
    validatePassword(password);
    if (password !== confirm) {
      throw new HttpsError('invalid-argument', 'كلمتا المرور غير متطابقتين.');
    }

    const salt = randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(CONFIG_REF);
      if (snap.exists && snap.get('passwordHash')) {
        throw new HttpsError('already-exists', 'تم إعداد كلمة مرور الإدارة مسبقاً. استخدم شاشة تسجيل الدخول.');
      }
      tx.set(CONFIG_REF, {
        passwordHash,
        salt,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    return { customToken: await createAdminCustomToken() };
  } catch (error) {
    logAndThrow('إنشاء كلمة مرور الإدارة', error);
  }
});

exports.loginAdminPassword = onCall({ region: REGION }, async (request) => {
  try {
    const { password } = request.data || {};
    if (typeof password !== 'string' || !password) {
      throw new HttpsError('invalid-argument', 'أدخل كلمة المرور.');
    }

    const snap = await CONFIG_REF.get();
    if (!snap.exists || !snap.get('passwordHash')) {
      throw new HttpsError('failed-precondition', 'لم يتم إنشاء كلمة مرور الإدارة بعد. أعد تحميل الصفحة لإنشاء كلمة المرور.');
    }

    if (!matches(password, snap.get('salt'), snap.get('passwordHash'))) {
      throw new HttpsError('unauthenticated', 'كلمة المرور غير صحيحة.');
    }

    return { customToken: await createAdminCustomToken() };
  } catch (error) {
    logAndThrow('تسجيل دخول الإدارة', error);
  }
});

exports.changeAdminPassword = onCall({ region: REGION }, async (request) => {
  try {
    if (!request.auth || request.auth.uid !== ADMIN_UID || request.auth.token.admin !== true) {
      throw new HttpsError('unauthenticated', 'سجّل الدخول إلى لوحة الإدارة أولاً.');
    }

    const { currentPassword, password, confirm } = request.data || {};
    validatePassword(currentPassword);
    validatePassword(password);
    if (password !== confirm) {
      throw new HttpsError('invalid-argument', 'كلمتا المرور الجديدتان غير متطابقتين.');
    }

    const snap = await CONFIG_REF.get();
    if (!snap.exists || !matches(currentPassword, snap.get('salt'), snap.get('passwordHash'))) {
      throw new HttpsError('unauthenticated', 'كلمة المرور الحالية غير صحيحة.');
    }

    const salt = randomBytes(16).toString('hex');
    await CONFIG_REF.set({
      passwordHash: hashPassword(password, salt),
      salt,
      createdAt: snap.get('createdAt') || new Date(),
      updatedAt: new Date(),
    });

    return { ok: true };
  } catch (error) {
    logAndThrow('تغيير كلمة مرور الإدارة', error);
  }
});
