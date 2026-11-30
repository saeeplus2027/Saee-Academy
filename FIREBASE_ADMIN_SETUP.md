# إعداد دخول أدمن سعي أكاديمي عبر Firebase فقط

تم حذف الاعتماد على `VITE_ADMIN_API_URL` وCloudflare من شاشة دخول الإدارة. تسجيل دخول الأدمن يتم بكلمة مرور فقط عبر Firebase Callable Cloud Functions، ويُصدر الخادم Firebase Custom Token بحساب إداري منفصل عن حسابات الطلاب.

## النشر لأول مرة

1. ثبّت Firebase CLI: `npm install -g firebase-tools`
2. سجّل الدخول: `firebase login`
3. من مجلد المشروع اختر المشروع الصحيح: `firebase use seraphic-furnace-rg33w`
4. ثبّت تبعيات الوظائف: `cd functions && npm install && cd ..`
5. انشر الوظائف: `firebase deploy --only functions`
6. انشر قواعد Firestore الحالية بعد التأكد من أنها تسمح للعمليات الإدارية فقط عندما يكون `request.auth.token.admin == true`.
7. أعد بناء ونشر واجهة GitHub Pages كالمعتاد. لا تضف أي متغير `VITE_ADMIN_API_URL` ولا أي إعداد Cloudflare.

## ملاحظات مهمة

- يتطلب نشر Cloud Functions تفعيل خطة Firebase Blaze (الدفع حسب الاستخدام)، حتى لو بقيت ضمن الحصة المجانية المتاحة.
- أول إعداد لكلمة المرور يتم من صفحة `?admin=1`. أول شخص ينجح في إنشاء كلمة المرور يصبح مالك حساب الإدارة؛ لذلك نفّذ نشر الوظائف وافتح رابط الإدارة مباشرة بنفسك، ولا تشارك الرابط أثناء الإعداد الأول.
- كلمة المرور لا تُخزّن كنص صريح؛ تُخزّن قيمة مشتقة باستخدام scrypt مع salt داخل مستند `privateAdminConfig/password`.
- حساب الأدمن له UID ثابت `saee-academy-admin-portal` ومطالبات `admin: true`، ولا يستخدم بريد Gmail أو تسجيل Google.
- حسابات الطلاب وتسجيل دخولهم بالبريد/Google تبقى كما هي ولا تتأثر.
