import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
export const ITEMS = { promos: { title: '', description: '', price: '', date: '', image: '', published: false }, facilities: { name: '', description: '', image: '' }, categories: { name: '' }, dishes: { name: '', category: '', description: '', price: '', image: '', published: false }, gallery: { image: '', caption: '' }, events: { title: '', date: '', description: '', image: '', published: false } };
export const DEFAULTS = {
  version: 0, brand: 'SPORT BAR PARADISE',
  hero: { eyebrow: 'Restaurante y sport bar', words: 'Comida, Deporte, Ambiente', video: 'https://stream.mux.com/Aa02T7oM1wH5Mk5EEVDYhbZ1ChcdhRsS2m1NYyx4Ua1g.m3u8', title: 'SPORT BAR PARADISE', text: 'Buena comida y el mejor ambiente deportivo.', image: '/images/hero.webp', button: 'Ver gastronomía', link: '#gastronomia', button2: 'Próximos eventos', link2: '#eventos' },
  about: { title: 'Nosotros', text: 'Escribe aquí la historia del establecimiento.', image: '/images/room.webp' },
  menuTitle: 'Gastronomía', background: '/images/fondo.jpg',
  sports: { title: 'Experiencia deportiva', text: 'Describe las transmisiones, espacios y servicios disponibles.', image: '/images/room.webp' },
  categories: [], dishes: [], gallery: [], events: [], promos: [], facilities: [],
  info: { address: '', hours: '', phone: '', whatsapp: '', email: '', instagram: '', facebook: '' },
  seo: { title: 'SPORT BAR PARADISE', description: 'Restaurante y sport bar.', favicon: '' },
  visible: { promos: true, facilities: true, about: true, menu: true, sports: true, events: true, gallery: true, contact: true }
};
const URLS = ['background', 'video', 'image', 'favicon', 'link', 'link2', 'instagram', 'facebook'];
function clean(v, t, key) {
  if (Array.isArray(t)) return (Array.isArray(v) ? v : []).slice(0, 200).map(x => clean(x, ITEMS[key], key));
  if (t && typeof t === 'object') return Object.fromEntries(Object.keys(t).map(k => [k, clean(v?.[k], t[k], k)]));
  if (typeof t === 'boolean') return v === true;
  if (typeof t === 'number') return Number(v) || 0;
  const s = typeof v === 'string' ? v.slice(0, 3000) : '';
  return URLS.includes(key) && !/^($|https:\/\/|\/(?!\/)|#|tel:|mailto:)/.test(s) ? '' : s;
}
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });
const load = async store => { const s = await store.get('content', { type: 'json' }); const d = structuredClone(DEFAULTS); return s ? { ...d, ...s, hero: { ...d.hero, ...s.hero }, info: { ...d.info, ...s.info }, visible: { ...d.visible, ...s.visible } } : d; };
const sign = (s, key) => createHmac('sha256', key).update(s).digest('base64url');
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
function checkPassword(password, stored) {
  const [alg, salt, hash] = stored.split(':');
  return alg === 'scrypt' && !!salt && !!hash && same(scryptSync(password, salt, 64).toString('hex'), hash);
}
async function limited(store, key, max) {
  const now = Date.now();
  let r = await store.get(key, { type: 'json' });
  if (!r || now > r.until) r = { n: 0, until: now + 15 * 60e3 };
  r.n++;
  await store.setJSON(key, r);
  return r.n > max;
}
const version = async (store, name) => (await store.get(`session-version/${name}`, { type: 'json' })) || 0;
const users = async store => (await store.get('users', { type: 'json' })) || [];
const find = async (store, env, name) => name ? (await users(store)).find(u => u.name === name) : { name: '', role: 'admin', hash: env.ADMIN_PASSWORD_HASH };
async function session(req, store, env) {
  const [exp, ver, name, sig] = (req.headers.get('cookie')?.match(/(?:^|; )sbp=([^;]+)/)?.[1] || '').split('.');
  if (!sig) return null;
  const user = await find(store, env, name);
  if (!user || !same(sig, sign(`${exp}.${ver}.${name}`, env.SESSION_SECRET + user.hash))) return null;
  return Date.now() < +exp && +ver === await version(store, name) ? user : null;
}
const images = c => new Set(JSON.stringify(c).match(/\/api\/img\/[\w-]+/g) || []);

export async function handle(req, store, env, ip = 'local') {
  const url = new URL(req.url), path = url.pathname.replace('/api/', ''), m = req.method;
  if (m !== 'GET' && req.headers.get('origin') !== url.origin) return json({ error: 'Origen no permitido' }, 403);
  if (Number(req.headers.get('content-length')) > 4e6) return json({ error: 'Máximo 4 MB' }, 413);
  const who = sign(ip, 'ip');
  if (m === 'GET' && path === 'content') {
    const c = await load(store);
    c.dishes = c.dishes.filter(x => x.published);
    c.events = c.events.filter(x => x.published);
    c.promos = c.promos.filter(x => x.published);
    return json(c);
  }
  if (m === 'GET' && path.startsWith('img/')) {
    const r = await store.getWithMetadata(path, { type: 'arrayBuffer' });
    return r ? new Response(r.data, { headers: { 'content-type': r.metadata.type, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } }) : json({ error: 'No existe' }, 404);
  }
  if (m === 'POST' && path === 'contact') {
    if (await limited(store, `rate/contact-${who}`, 5)) return json({ error: 'Demasiados envíos. Espera 15 minutos.' }, 429);
    const b = await req.json().catch(() => ({}));
    if (b?.website) return json({ ok: true });
    const msg = clean(b, { name: '', email: '', message: '' });
    if (!msg.name.trim() || !/^\S+@\S+\.\S+$/.test(msg.email) || msg.message.trim().length < 5) return json({ error: 'Revisa nombre, correo y mensaje.' }, 400);
    await store.setJSON(`msg/${Date.now()}-${randomUUID()}`, { ...msg, date: new Date().toISOString() });
    return json({ ok: true });
  }
  if (!env.ADMIN_PASSWORD_HASH || !(env.SESSION_SECRET?.length >= 32)) return json({ error: 'Falta configurar ADMIN_PASSWORD_HASH y SESSION_SECRET (mínimo 32 caracteres) en Netlify.' }, 503);
  if (m === 'POST' && path === 'login') {
    if (await limited(store, `rate/login-${who}`, 5)) return json({ error: 'Demasiados intentos. Espera 15 minutos.' }, 429);
    const body = await req.json().catch(() => null), password = body?.password, name = String(body?.username || '').trim().toLowerCase();
    const user = /^[a-z0-9_-]{0,30}$/.test(name) ? await find(store, env, name) : null;
    if (typeof password !== 'string' || password.length > 200 || !user || !checkPassword(password, user.hash)) return json({ error: 'Usuario o contraseña incorrectos' }, 401);
    await store.delete(`rate/login-${who}`);
    const data = `${Date.now() + 8 * 36e5}.${await version(store, name)}.${name}`;
    return json({ ok: true }, 200, { 'set-cookie': `sbp=${data}.${sign(data, env.SESSION_SECRET + user.hash)}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=28800${url.protocol === 'https:' ? '; Secure' : ''}` });
  }
  const me = await session(req, store, env);
  if (!me) return json({ error: 'Inicia sesión' }, 401);
  const admin = me.role === 'admin';
  if (m === 'POST' && path === 'logout') {
    await store.setJSON(`session-version/${me.name}`, await version(store, me.name) + 1);
    return json({ ok: true }, 200, { 'set-cookie': 'sbp=; Path=/api; Max-Age=0' });
  }
  if (path.startsWith('users') || path.startsWith('msg/')) {
    if (!admin) return json({ error: 'No tienes permiso' }, 403);
    const list = await users(store);
    if (m === 'POST' && path === 'users') {
      const b = await req.json().catch(() => null), name = String(b?.name || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{3,30}$/.test(name) || typeof b.password !== 'string' || b.password.length < 12 || b.password.length > 200) return json({ error: 'Usuario de 3 a 30 letras o números y contraseña de 12 caracteres o más.' }, 400);
      const salt = randomBytes(16).toString('hex');
      const next = [...list.filter(u => u.name !== name), { name, role: b.role === 'admin' ? 'admin' : 'editor', hash: `scrypt:${salt}:${scryptSync(b.password, salt, 64).toString('hex')}` }];
      await store.setJSON('users', next);
      return json({ users: next.map(({ name, role }) => ({ name, role })) });
    }
    if (m === 'DELETE' && path.startsWith('users/')) {
      const next = list.filter(u => u.name !== path.slice(6));
      await store.setJSON('users', next);
      return json({ users: next.map(({ name, role }) => ({ name, role })) });
    }
  }
  if (m === 'GET' && path === 'admin') {
    const { blobs } = await store.list({ prefix: 'msg/' });
    const messages = await Promise.all(blobs.map(b => b.key).sort().reverse().slice(0, 100).map(async id => ({ id, ...(await store.get(id, { type: 'json' })) })));
    return json({ content: await load(store), items: ITEMS, messages: admin ? messages : [], role: me.role, users: admin ? (await users(store)).map(({ name, role }) => ({ name, role })) : [] });
  }
  if (m === 'PUT' && path === 'admin') {
    const body = await req.json().catch(() => null), old = await load(store);
    if (!body) return json({ error: 'Datos no válidos' }, 400);
    if (body.version !== old.version) return json({ error: 'El contenido cambió en otra sesión. Recarga la página.' }, 409);
    const next = clean(body, DEFAULTS);
    next.version = old.version + 1;
    await store.setJSON('content', next);
    const keep = images(next);
    for (const u of images(old)) if (!keep.has(u)) await store.delete(u.replace('/api/', ''));
    return json({ content: next });
  }
  if (m === 'POST' && path === 'upload') {
    const buf = Buffer.from(await req.arrayBuffer()), h = buf.subarray(0, 12).toString('hex');
    const type = h.startsWith('ffd8ff') ? 'image/jpeg' : h.startsWith('89504e470d0a') ? 'image/png' : h.startsWith('52494646') && h.endsWith('57454250') ? 'image/webp' : null;
    if (!type || buf.length > 4e6) return json({ error: 'Usa JPG, PNG o WebP de hasta 4 MB' }, 400);
    const id = `img/${randomUUID()}`;
    await store.set(id, buf, { metadata: { type } });
    return json({ url: `/api/${id}` });
  }
  if (m === 'DELETE' && path.startsWith('msg/')) { await store.delete(path); return json({ ok: true }); }
  return json({ error: 'Ruta no encontrada' }, 404);
}
