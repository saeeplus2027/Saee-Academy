# إعداد خدمة كلمة مرور أدمن سعي أكاديمي
1) أنشئ D1 باسم saee-academy-admin، ونفّذ schema.sql، ثم ضع Database ID في wrangler.toml.
2) من Firebase Console > Project settings > Service accounts أنشئ مفتاح خدمة لمشروع seraphic-furnace-rg33w.
3) نفّذ `npx wrangler secret put FIREBASE_CLIENT_EMAIL` ثم `npx wrangler secret put FIREBASE_PRIVATE_KEY` مستخدماً client_email وprivate_key. لا ترفع ملف الخدمة إلى GitHub.
4) نفّذ `npx wrangler deploy`.
5) أضف GitHub Actions variable باسم VITE_ADMIN_API_URL وقيمته عنوان الـ Worker.
6) انشر firestore.rules المحدّث من Firebase Console أو Firebase CLI.

كلمة المرور تحفظ PBKDF2-SHA256 مع salt عشوائي و310,000 دورة، ولا تحفظ كنص صريح. إنشاء كلمة المرور أول مرة فقط. جلسة Firebase للإدارة تستخدم تطبيقاً منفصلاً عن جلسة الطالب. يجب أن يحتوي `wrangler.toml` على D1 Database ID حقيقي، وأن يكون متغير GitHub Actions `VITE_ADMIN_API_URL` مضبوطاً على عنوان Worker المنشور؛ من دون هذين الإعدادين لن يعمل زر الدخول.

## إصلاح مشكلة قبول كلمة المرور / إعادة تعيين كلمة مرور الإدارة
- تم تصحيح إنشاء Firebase custom token: تُضاف صلاحية الأدمن كـ claim مباشرة في مستوى payload باسم `admin: true` (وليس داخل كائن `claims`) حتى تنتقل بشكل صحيح إلى ID token. كما تم دعم مفاتيح الخدمة التي تحتوي على `\\n` حرفياً.
- أعد نشر Worker بعد التعديل: `npx wrangler deploy`.
- إذا كانت كلمة المرور التي جربتها سابقاً قد حُفظت بشكل غير صحيح أو نسيتها، لا يمكن استخراجها لأنها مخزنة كـ PBKDF2 hash وليست نصاً مقروءاً. لإعادة اختيار كلمة مرور من البداية، احذف سجل كلمة المرور من D1 ثم افتح رابط الأدمن وأنشئ كلمة مرور جديدة:

```bash
npx wrangler d1 execute saee-academy-admin --remote --command="DELETE FROM admin_password WHERE id = 1;"
```

بعدها افتح `https://saeeplus2027.github.io/Saee-Academy/?admin=1`؛ يجب أن تظهر شاشة إنشاء كلمة المرور. هذا الإجراء يمسح كلمة مرور الأدمن فقط ولا يمس حسابات الطلاب أو بيانات المواد.
