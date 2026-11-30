import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithCustomToken, signOut } from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { auth, functions } from '../lib/firebase';
import academyLogo from '../assets/images/sai_academy_logo_1796038160323.jpg';

type StatusResult = { configured: boolean };
type TokenResult = { customToken: string };

const adminStatus = httpsCallable<void, StatusResult>(functions, 'adminPasswordStatus');
const setupAdmin = httpsCallable<{ password: string; confirm: string }, TokenResult>(functions, 'setupAdminPassword');
const loginAdmin = httpsCallable<{ password: string }, TokenResult>(functions, 'loginAdminPassword');
const changeAdmin = httpsCallable<{ currentPassword: string; password: string; confirm: string }, { ok: boolean }>(functions, 'changeAdminPassword');

function errorMessage(error: unknown) {
  const code = (error as { code?: string })?.code || '';
  const message = (error as { message?: string })?.message || '';
  if (code.includes('not-found') || message.includes('NOT_FOUND')) return 'لم يتم نشر Firebase Functions بعد. انشر وظائف Firebase ثم أعد المحاولة.';
  if (code.includes('unauthenticated')) return message.includes('كلمة المرور') ? 'كلمة المرور غير صحيحة.' : 'انتهت جلسة الإدارة. سجّل الدخول مجدداً.';
  if (code.includes('already-exists')) return 'تم إنشاء كلمة مرور الإدارة مسبقاً. استخدم شاشة تسجيل الدخول.';
  if (code.includes('failed-precondition')) return message.replace(/^FirebaseError:\s*/, '').replace(/^functions\//, '') || 'إعداد Firebase غير مكتمل. راجع إعدادات وظائف الإدارة.';
  if (code.includes('permission-denied')) return 'لا تملك وظيفة Firebase صلاحية الوصول إلى قاعدة البيانات. تحقق من صلاحيات حساب خدمة Functions.';
  if (code.includes('internal') || message.includes('internal')) return message.replace(/^FirebaseError:\s*/, '') || 'حدث خطأ داخلي في Firebase. افتح Firebase Console ثم Functions ثم Logs لمعرفة تفاصيل الخطأ.';
  if (code.includes('unavailable')) return 'خدمة Firebase غير متاحة حالياً. تحقق من الاتصال وحاول مرة أخرى.';
  return message.replace(/^FirebaseError:\s*/, '') || 'حدث خطأ. حاول مرة أخرى.';
}

export function AdminPasswordGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [changing, setChanging] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => onAuthStateChanged(auth, async user => {
    if (!user) { setAuthed(false); setReady(true); return; }
    try {
      const token = await user.getIdTokenResult(true);
      setAuthed(token.claims.admin === true && user.uid === 'saee-academy-admin-portal');
    } catch { setAuthed(false); }
    setReady(true);
  }), []);

  useEffect(() => {
    let alive = true;
    adminStatus().then(({ data }) => { if (alive) setConfigured(!!data.configured); })
      .catch(error => { if (alive) setNotice(errorMessage(error)); });
    return () => { alive = false; };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setNotice('');
    if (password.length < 10) { setNotice('استخدم كلمة مرور من 10 أحرف على الأقل.'); return; }
    if (configured === false && password !== confirm) { setNotice('كلمتا المرور غير متطابقتين.'); return; }
    setBusy(true);
    try {
      const { data } = configured
        ? await loginAdmin({ password })
        : await setupAdmin({ password, confirm });
      await signInWithCustomToken(auth, data.customToken);
      setAuthed(true); setPassword(''); setConfirm(''); setNotice('');
    } catch (error) { setNotice(errorMessage(error)); }
    finally { setBusy(false); }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setNotice('');
    if (password.length < 10 || password !== confirm) { setNotice('تأكد من تطابق كلمة المرور الجديدة وأنها 10 أحرف على الأقل.'); return; }
    setBusy(true);
    try {
      await changeAdmin({ currentPassword, password, confirm });
      setNotice('تم تغيير كلمة مرور الإدارة بنجاح.'); setChanging(false);
      setPassword(''); setConfirm(''); setCurrentPassword('');
    } catch (error) { setNotice(errorMessage(error)); }
    finally { setBusy(false); }
  };

  if (!ready) return <div className="min-h-screen bg-slate-950" />;
  if (authed) return <>{children}<div dir="rtl" className="fixed bottom-4 left-4 z-[100] flex flex-wrap gap-2"><button onClick={() => { setChanging(v => !v); setNotice(''); }} className="rounded-xl bg-blue-600 px-4 py-2 text-white shadow-lg">تغيير كلمة المرور</button><button onClick={() => void signOut(auth)} className="rounded-xl bg-slate-700 px-4 py-2 text-white shadow-lg">خروج الأدمن</button></div>{changing && <div dir="rtl" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4"><form onSubmit={changePassword} className="w-full max-w-md rounded-2xl bg-slate-900 p-6 text-white"><h2 className="mb-4 text-xl font-bold">تغيير كلمة مرور الإدارة</h2><input type="password" required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="كلمة المرور الحالية" className="mb-3 w-full rounded-xl bg-slate-800 p-3"/><input type="password" required minLength={10} value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور الجديدة (10 أحرف على الأقل)" className="mb-3 w-full rounded-xl bg-slate-800 p-3"/><input type="password" required minLength={10} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="تأكيد كلمة المرور الجديدة" className="mb-3 w-full rounded-xl bg-slate-800 p-3"/><p className="mb-3 text-sm text-rose-300">{notice}</p><div className="flex gap-2"><button disabled={busy} className="flex-1 rounded-xl bg-blue-600 p-3 disabled:opacity-50">{busy ? 'جارٍ الحفظ...' : 'حفظ'}</button><button type="button" onClick={() => setChanging(false)} className="rounded-xl bg-slate-700 px-4">إلغاء</button></div></form></div>}</>;

  return <div dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-950 p-5 text-white"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-xl"><img src={academyLogo} alt="سعي أكاديمي" className="mx-auto mb-5 h-20 w-20 rounded-2xl object-cover"/><h1 className="mb-2 text-2xl font-extrabold">{configured === false ? 'إنشاء كلمة مرور الإدارة' : 'دخول إدارة سعي أكاديمي'}</h1><p className="mb-6 text-sm leading-7 text-slate-400">{configured === false ? 'هذه أول مرة. اختر كلمة مرور خاصة بالأدمن واحفظها.' : 'أدخل كلمة مرور الإدارة فقط. لا حاجة لحساب الطالب أو Google.'}</p><input autoComplete={configured === false ? 'new-password' : 'current-password'} type="password" required minLength={10} value={password} onChange={e => setPassword(e.target.value)} placeholder={configured === false ? 'كلمة المرور الجديدة (10 أحرف على الأقل)' : 'كلمة مرور الإدارة'} className="mb-3 w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-center"/>{configured === false && <input autoComplete="new-password" type="password" required minLength={10} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="تأكيد كلمة المرور" className="mb-3 w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-center"/>}<p className="mb-2 min-h-6 text-sm text-rose-300">{notice}</p><button disabled={busy || configured === null} className="w-full rounded-xl bg-blue-600 p-3 font-bold disabled:opacity-50">{busy ? 'جارٍ التحقق...' : configured === false ? 'حفظ كلمة المرور والدخول' : 'دخول لوحة الإدارة'}</button><a href="./" className="mt-5 inline-block text-sm text-slate-400">العودة للموقع الرئيسي</a></form></div>;
}
