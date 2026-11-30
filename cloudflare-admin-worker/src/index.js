const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers: {'content-type':'application/json','cache-control':'no-store'}});
const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hash(password, salt) {
  const enc = new TextEncoder();
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode(salt), iterations:310000, hash:'SHA-256'}, material, 256));
}
export default {
 async fetch(req, env) {
  const url = new URL(req.url);
  if (req.method !== 'POST') return json({error:'Method not allowed'},405);
  const body = await req.json().catch(()=>({}));
  if (url.pathname === '/setup' || url.pathname === '/change') {
    const existing = await env.DB.prepare('SELECT * FROM admin_auth WHERE id=1').first();
    if (url.pathname === '/setup' && existing) return json({error:'تم إعداد كلمة مرور الإدارة مسبقاً'},409);
    if (url.pathname === '/change') {
      if (!existing) return json({error:'لم يتم إعداد كلمة المرور بعد'},400);
      if (typeof body.currentPassword !== 'string' || await hash(body.currentPassword, existing.salt) !== existing.password_hash) return json({error:'كلمة المرور الحالية غير صحيحة'},401);
    }
    if (typeof body.password !== 'string' || body.password.length < 12) return json({error:'استخدم كلمة مرور من 12 خانة على الأقل'},400);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const password_hash = await hash(body.password, salt);
    await env.DB.prepare('INSERT INTO admin_auth(id,password_hash,salt,updated_at) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash,salt=excluded.salt,updated_at=excluded.updated_at').bind(password_hash,salt,new Date().toISOString()).run();
    return json({ok:true});
  }
  if (url.pathname === '/status') {
    const row = await env.DB.prepare('SELECT id FROM admin_auth WHERE id=1').first();
    return json({configured:!!row});
  }
  if (url.pathname === '/login') {
    const row = await env.DB.prepare('SELECT * FROM admin_auth WHERE id=1').first();
    if (!row) return json({setupRequired:true},404);
    if (typeof body.password !== 'string' || await hash(body.password,row.salt) !== row.password_hash) return json({error:'كلمة المرور غير صحيحة'},401);
    // Password verification only. Do not treat this response as authorization to Firestore;
    // production CRUD must be proxied through this Worker or use Firebase custom claims.
    return json({ok:true, note:'Password verified'});
  }
  return json({error:'Not found'},404);
 }
};
