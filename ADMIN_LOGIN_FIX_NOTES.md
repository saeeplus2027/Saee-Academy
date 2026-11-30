# إصلاح خطأ دخول الأدمن (internal [0])

## سبب الخلل الذي تم إصلاحه
واجهة الموقع تستخدم قاعدة Firestore مسماة:
`ai-studio-c2edcba4-9fd6-4581-9f6d-03d68e822854`
لكن Cloud Function كانت تستخدم قاعدة Firestore الافتراضية `(default)` عند قراءة/حفظ كلمة مرور الإدارة. هذا الاختلاف قد يؤدي إلى خطأ داخلي عند فحص حالة كلمة المرور أو تسجيل الدخول.

تم تعديل `functions/index.js` ليستخدم نفس قاعدة Firestore المسماة التي يستخدمها الموقع، كما تم تحسين رسالة الخطأ في شاشة الأدمن.

## النشر
من مجلد المشروع:

```bash
firebase login
firebase use seraphic-furnace-rg33w
cd functions
npm install
cd ..
firebase deploy --only functions
```

ثم أعد بناء ونشر واجهة الموقع على GitHub Pages.

## تنبيه
إذا استمر الخطأ بعد النشر، افتح Firebase Console ثم Functions ثم Logs، وافحص سجل `adminPasswordStatus` أو `loginAdminPassword`. لا تحذف سجل كلمة المرور من Firestore قبل التأكد من أنك تريد إعادة إعداد كلمة المرور.
