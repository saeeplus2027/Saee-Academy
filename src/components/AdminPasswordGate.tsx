import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithCustomToken, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import academyLogo from '../assets/images/sai_academy_logo_1796038160323.jpg';

const API = (import.meta as any).env.VITE_ADMIN_API_URL as string | undefined;

export function AdminPasswordGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [changing, setChanging] = useState(false);
  const [notice, setNotice] = useState('');
  const [statusError, setStatusError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => onAuthStateChanged(auth, async user => {
    if (user) {
      try { const token = await user.getIdTokenResult(true); setAuthed(token.claims.admin === true); }
      catch { setAuthed(false); }
    } else setAuthed(false);
    setReady(true);
  }), []);

  const call = async (action: string, body: Record<string,string>) => {
    if (!API) throw new Error('لم يتم إعداد رابط خادم الإدارة. أضف VITE_ADMIN_API_URL في إعدادات GitHub Actions.');
    const res = await fetch(`${API.replace(/\/$/, '')}/${action}`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'تعذر تنفيذ العملية.');
    return data;
  };

  useEffect(() => {
    if (!API) { setStatusError('خادم الإدارة غير مربوط بالموقع. أضف VITE_ADMIN_API_URL في GitHub Actions ثم أعد النشر.'); return; }
    fetch(`${API.replace(/\/$/, '')}/status`)
      .then(async r => { if (!r.ok) throw new Error(`تعذر الاتصال بخادم الإدارة (${r.status}).`); return r.json(); })
      .then(d => { setConfigured(!!d.configured); setStatusError(''); })
      .catch(err => { setConfigured(null); setStatusError(err instanceof Error ? err.message : 'تعذر الاتصال بخادم الإدارة.'); });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setNotice('');
    if (password.length < 10) { setNotice('استخدم كلمة مرور من 10 أحرف على الأقل.'); return; }
    if (configured === false && password !== confirm) { setNotice('كلمتا المرور غير متطابقتين.'); return; }
    setBusy(true);
    try {
      const result = await call(configured ? 'login' : 'setup', configured ? {password} : {password,confirm});
      await signInWithCustomToken(auth, result.customToken);
      setAuthed(true); setPassword(''); setConfirm('');
    } catch (err) { setNotice(err instanceof Error ? err.message : 'حدث خطأ.'); }
    finally { setBusy(false); }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setNotice('');
    if (password.length < 10 || password !== confirm) { setNotice('تأكد من تطابق كلمة المرور الجديدة وأنها 10 أحرف على الأقل.'); return; }
    setBusy(true);
    try { await call('change-password', {currentPassword: (document.getElementById('admin-current-password') as HTMLInputElement).value, password, confirm}); setNotice('تم تغيير كلمة مرور الإدارة بنجاح.'); setChanging(false); setPassword(''); setConfirm(''); }
    catch (err) { setNotice(err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور.'); }
    finally { setBusy(false); }
  };

  if (!ready) return <div className="min-h-screen bg-slate-950" />;
  if (authed) return <>{children}<div dir="rtl" className="fixed bottom-4 left-4 z-[100] flex gap-2"><button onClick={()=>{setChanging(v=>!v);setNotice('');}} className="rounded-xl bg-blue-600 px-4 py-2 text-white shadow-lg">تغيير كلمة المرور</button><button onClick={()=>void signOut(auth)} className="rounded-xl bg-slate-700 px-4 py-2 text-white shadow-lg">خروج الأدمن</button></div>{changing && <div dir="rtl" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4"><form onSubmit={changePassword} className="w-full max-w-md rounded-2xl bg-slate-900 p-6 text-white"><h2 className="mb-4 text-xl font-bold">تغيير كلمة مرور الإدارة</h2><input id="admin-current-password" type="password" required placeholder="كلمة المرور الحالية" className="mb-3 w-full rounded-xl bg-slate-800 p-3"/><input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="كلمة المرور الجديدة" className="mb-3 w-full rounded-xl bg-slate-800 p-3"/><input type="password" required value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="تأكيد كلمة المرور الجديدة" className="mb-3 w-full rounded-xl bg-slate-800 p-3"/><p className="mb-3 text-sm text-rose-300">{notice}</p><div className="flex gap-2"><button disabled={busy} className="flex-1 rounded-xl bg-blue-600 p-3">حفظ</button><button type="button" onClick={()=>setChanging(false)} className="rounded-xl bg-slate-700 px-4">إلغاء</button></div></form></div>}</>;

  return <div dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-950 p-5 text-white"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-xl"><img src={academyLogo} alt="سعي أكاديمي" className="mx-auto mb-5 h-20 w-20 rounded-2xl object-cover"/><h1 className="mb-2 text-2xl font-extrabold">{configured === false ? 'إنشاء كلمة مرور الإدارة' : 'دخول إدارة سعي أكاديمي'}</h1><p className="mb-6 text-sm leading-7 text-slate-400">{configured === false ? 'هذه أول مرة. اختر كلمة مرور خاصة بالأدمن واحفظها.' : 'أدخل كلمة مرور الإدارة فقط. لا حاجة لحساب الطالب أو Google.'}</p><input autoComplete="current-password" type="password" required minLength={10} value={password} onChange={e=>setPassword(e.target.value)} placeholder={configured === false ? 'كلمة المرور الجديدة (10 أحرف على الأقل)' : 'كلمة مرور الإدارة'} className="mb-3 w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-center"/>{configured === false && <input autoComplete="new-password" type="password" required minLength={10} value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="تأكيد كلمة المرور" className="mb-3 w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-center"/>}<p className="mb-2 min-h-6 text-sm text-rose-300">{statusError || notice}</p><button disabled={busy || configured === null || !!statusError} className="w-full rounded-xl bg-blue-600 p-3 font-bold disabled:opacity-50">{busy ? 'جارٍ التحقق...' : configured === false ? 'حفظ كلمة المرور والدخول' : 'دخول لوحة الإدارة'}</button><a href="./" className="mt-5 inline-block text-sm text-slate-400">العودة للموقع الرئيسي</a></form></div>;
}
