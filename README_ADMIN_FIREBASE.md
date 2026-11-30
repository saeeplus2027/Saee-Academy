# بوابة أدمن سعي أكاديمي — Firebase فقط

تم إلغاء تكامل Cloudflare و`VITE_ADMIN_API_URL` بالكامل. بوابة الإدارة تستخدم Firebase Callable Cloud Functions + Firebase Authentication Custom Token.

## خطوات النشر

```bash
npm install -g firebase-tools
firebase login
firebase use seraphic-furnace-rg33w
cd functions && npm install && cd ..
firebase deploy --only functions,firestore:rules
```

بعد نجاح النشر، أعد نشر GitHub Pages. لا تضف متغيرات Cloudflare أو `VITE_ADMIN_API_URL`.

افتح رابط `?admin=1` بنفسك فور نشر الوظائف لإنشاء كلمة مرور الإدارة لأول مرة. أول إعداد ناجح يقفل الإعداد الأول تلقائياً.

## ما الذي تغير؟
- الأدمن يسجل الدخول بكلمة مرور فقط، دون Google أو بريد إلكتروني.
- أول زيارة تنشئ كلمة المرور وتأكيدها.
- وظائف Firebase تتحقق من كلمة المرور وتصدر Custom Token لحساب إدارة مستقل UID الخاص به `saee-academy-admin-portal`.
- زر تغيير كلمة المرور يظهر داخل لوحة الأدمن.
- حساب الطالب وجلسة الطالب لا يتم استخدامهما أو تسجيل الخروج منهما.
- قواعد Firestore تقبل صلاحية الأدمن فقط من custom claim موثوق `admin: true`، وليس من بريد إلكتروني أو مستند admins.
- تسجيل Google والبريد الإلكتروني للطلاب يبقى كما هو في واجهة الطلاب.

## تنبيه
يتطلب نشر Cloud Functions تفعيل خطة Firebase Blaze. أول إعداد لكلمة المرور مفتوح لمرة واحدة؛ لذلك لا تشارك رابط الإدارة أثناء أول إعداد، وافتحه بنفسك فور نشر الوظائف.
