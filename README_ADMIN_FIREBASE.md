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


## صلاحية إصدار جلسة الأدمن (مهمة)

وظيفة تسجيل الدخول تصدر Firebase Custom Token بعد قبول كلمة المرور. إذا ظهر خطأ عند إصدار الجلسة، يجب منح **حساب الخدمة الذي يشغّل وظيفة Functions فعلياً** صلاحية `Service Account Token Creator` (`roles/iam.serviceAccountTokenCreator`) على حساب الخدمة نفسه.

1. افتح Firebase Console → Functions → افتح تفاصيل أي وظيفة إدارة → تحقق من Runtime service account.
2. في Google Cloud Console → IAM & Admin → Service Accounts، افتح حساب الخدمة نفسه.
3. امنح هذا الحساب دور **Service Account Token Creator** على نفسه، ثم أعد نشر الوظائف.

يمكن تنفيذ ذلك عبر gcloud بعد استبدال القيم بحساب الخدمة الفعلي الظاهر في تفاصيل الوظيفة:

```bash
gcloud iam service-accounts add-iam-policy-binding RUNTIME_SERVICE_ACCOUNT_EMAIL \
  --member="serviceAccount:RUNTIME_SERVICE_ACCOUNT_EMAIL" \
  --role="roles/iam.serviceAccountTokenCreator"
```

لا تستخدم بريداً افتراضياً بالتخمين؛ يجب أن يكون `RUNTIME_SERVICE_ACCOUNT_EMAIL` هو حساب التشغيل الفعلي للوظيفة. لا تضع كلمة مرور الأدمن أو مفاتيح Service Account في ملفات الواجهة أو GitHub Pages.
