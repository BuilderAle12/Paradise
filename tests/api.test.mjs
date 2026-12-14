import assert from 'node:assert/strict';
import { scryptSync } from 'node:crypto';
import { handle } from '../netlify/lib/core.mjs';
const m = new Map();
const store = {
  get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k).v) : m.get(k).v) : null,
  setJSON: async (k, v) => m.set(k, { v: JSON.stringify(v) }),
  set: async (k, v, o) => m.set(k, { v, metadata: o.metadata }),
  delete: async k => m.delete(k),
  list: async ({ prefix }) => ({ blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }),
  getWithMetadata: async k => m.has(k) ? { data: m.get(k).v, metadata: m.get(k).metadata } : null
};
const env = { SESSION_SECRET: 'x'.repeat(32), ADMIN_PASSWORD_HASH: `scrypt:abc:${scryptSync('solo-para-prueba', 'abc', 64).toString('hex')}` };
let cookie = '';
const call = (path, method = 'GET', body, origin = 'https://t.test') => handle(new Request('https://t.test/api/' + path, { method, headers: { origin, cookie }, body: body && (Buffer.isBuffer(body) ? body : JSON.stringify(body)) }), store, env);
assert.equal((await call('admin')).status, 401);
assert.equal((await call('login', 'POST', { password: 'mala' })).status, 401);
const login = await call('login', 'POST', { password: 'solo-para-prueba' });
assert.match(login.headers.get('set-cookie'), /HttpOnly.*Secure/);
cookie = login.headers.get('set-cookie').split(';')[0];
const { content } = await (await call('admin')).json();
content.dishes = [{ name: 'Oculto', published: false }];
content.hero.link = 'javascript:alert(1)';
assert.equal((await call('admin', 'PUT', content, 'https://malo.test')).status, 403);
assert.equal((await call('admin', 'PUT', content)).status, 200);
assert.equal((await call('admin', 'PUT', content)).status, 409);
const pub = await (await call('content')).json();
assert.equal(pub.dishes.length, 0);
assert.equal(pub.hero.link, '');
assert.equal((await call('upload', 'POST', Buffer.from('<svg/>'))).status, 400);
const up = await (await call('upload', 'POST', Buffer.from('ffd8ffe000000000', 'hex'))).json();
assert.equal((await call(up.url.slice(5))).status, 200);
assert.equal((await call('contact', 'POST', { name: 'Ana', email: 'a@b.co', message: 'Hola equipo' })).status, 200);
assert.equal((await (await call('admin')).json()).messages.length, 1);
assert.equal((await call('logout', 'POST')).status, 200);
assert.equal((await call('admin')).status, 401);
for (let i = 0; i < 5; i++) await call('login', 'POST', { password: 'mala' });
assert.equal((await call('login', 'POST', { password: 'mala' })).status, 429);
m.delete([...m.keys()].find(k => k.startsWith('rate/login')));
const signIn = async body => { const r = await call('login', 'POST', body); cookie = r.headers.get('set-cookie')?.split(';')[0] || ''; return r.status; };
assert.equal(await signIn({ password: 'solo-para-prueba' }), 200);
assert.equal((await call('users', 'POST', { name: 'maria', password: 'clave-de-prueba-1', role: 'editor' })).status, 200);
const owner = cookie;
assert.equal(await signIn({ username: 'maria', password: 'clave-de-prueba-1' }), 200);
const editor = cookie;
assert.equal((await call('users', 'POST', { name: 'otro', password: 'clave-de-prueba-2', role: 'admin' })).status, 403);
assert.equal((await (await call('admin')).json()).messages.length, 0);
cookie = owner;
assert.equal((await call('users/maria', 'DELETE')).status, 200);
cookie = editor;
assert.equal((await call('admin')).status, 401);
console.log('OK: todas las pruebas del servidor pasaron');
