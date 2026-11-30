# إعداد خدمة كلمة مرور أدمن سعي أكاديمي
1) أنشئ D1 باسم saee-academy-admin، ونفّذ schema.sql، ثم ضع Database ID في wrangler.toml.
2) من Firebase Console > Project settings > Service accounts أنشئ مفتاح خدمة لمشروع seraphic-furnace-rg33w.
3) نفّذ `npx wrangler secret put FIREBASE_CLIENT_EMAIL` ثم `npx wrangler secret put FIREBASE_PRIVATE_KEY` مستخدماً client_email وprivate_key. لا ترفع ملف الخدمة إلى GitHub.
4) نفّذ `npx wrangler deploy`.
5) أضف GitHub Actions variable باسم VITE_ADMIN_API_URL وقيمته عنوان الـ Worker.
6) انشر firestore.rules المحدّث من Firebase Console أو Firebase CLI.

كلمة المرور تحفظ PBKDF2-SHA256 مع salt عشوائي و310,000 دورة، ولا تحفظ كنص صريح. إنشاء كلمة المرور أول مرة فقط. جلسة Firebase للإدارة تستخدم تطبيقاً منفصلاً عن جلسة الطالب.
