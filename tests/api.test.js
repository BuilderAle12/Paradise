import { test } from "node:test";
import assert from "node:assert/strict";
import { createHandler } from "../server/handler.js";
import { createDb } from "../server/db.js";
import { hashPassword, signSession, verifyPassword, verifySession } from "../server/auth.js";
import { defaultSite } from "../server/defaults.js";

const SECRET = "s".repeat(40);
const PW = "clave-segura-123";
const HASH = hashPassword(PW);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function memStore() {
  const m = new Map();
  return (name) => ({
    async get(k) { const v = m.get(`${name}/${k}`); return v ? JSON.parse(v.value) : null; },
    async setJSON(k, v) { m.set(`${name}/${k}`, { value: JSON.stringify(v) }); },
    async set(k, v, o) { m.set(`${name}/${k}`, { value: v, metadata: o?.metadata }); },
    async getWithMetadata(k) { const v = m.get(`${name}/${k}`); return v ? { data: v.value, metadata: v.metadata } : null; },
  });
}
const setup = (env = { ok: true, secret: SECRET, hash: HASH }) => createHandler({ db: createDb(memStore()), getEnv: () => env });
const req = (method, path, { body, cookie, headers } = {}) =>
  new Request("https://example.test" + path, {
    method,
    headers: { origin: "https://example.test", "x-requested-with": "fetch", "x-nf-client-connection-ip": "1.1.1.1", ...(cookie ? { cookie } : {}), ...headers },
    body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
  });
async function loginCookie(h) {
  const r = await h.api(req("POST", "/api/login", { body: { password: PW } }));
  assert.equal(r.status, 200);
  return r.headers.get("set-cookie").split(";")[0];
}
const pngForm = (bytes = PNG, size) => {
  const f = new FormData();
  f.append("file", new File([size ? new Uint8Array(size) : bytes], "a.png", { type: "image/png" }));
  return f;
};

test("hash de contraseña y sesión firmada", () => {
  assert.equal(verifyPassword(PW, HASH), true);
  assert.equal(verifyPassword("otra", HASH), false);
  assert.equal(verifyPassword("x", "basura"), false);
  const t = signSession(SECRET);
  assert.equal(verifySession(SECRET, t), true);
  assert.equal(verifySession(SECRET, "A" + t), false);
  assert.equal(verifySession("y".repeat(40), t), false);
  assert.equal(verifySession(SECRET, signSession(SECRET, 1000, 0), 5000), false);
});

test("público: devuelve datos por defecto sin credenciales", async () => {
  const r = await setup().api(req("GET", "/api/public"));
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.products.length, 2);
  assert.equal("rev" in d, false);
});

test("endpoints administrativos exigen sesión (401)", async () => {
  const h = setup();
  assert.equal((await h.api(req("GET", "/api/admin/data"))).status, 401);
  assert.equal((await h.api(req("PUT", "/api/admin/data", { body: defaultSite }))).status, 401);
  assert.equal((await h.api(req("POST", "/api/admin/image", { body: pngForm() }))).status, 401);
  assert.equal((await h.api(req("GET", "/api/admin/data", { cookie: "sbp_session=falsa.firma" }))).status, 401);
});

test("login: contraseña incorrecta 401; correcta fija cookie segura", async () => {
  const h = setup();
  assert.equal((await h.api(req("POST", "/api/login", { body: { password: "mala" } }))).status, 401);
  const r = await h.api(req("POST", "/api/login", { body: { password: PW } }));
  const c = r.headers.get("set-cookie");
  assert.match(c, /HttpOnly/);
  assert.match(c, /Secure/);
  assert.match(c, /SameSite=Strict/);
  assert.equal((await r.text()).includes(HASH), false);
});

test("CSRF: sin cabecera o con otro origen se rechaza (403)", async () => {
  const h = setup();
  const noHeader = await h.api(req("POST", "/api/login", { body: { password: PW }, headers: { "x-requested-with": "" } }));
  assert.equal(noHeader.status, 403);
  const other = await h.api(req("POST", "/api/login", { body: { password: PW }, headers: { origin: "https://evil.test" } }));
  assert.equal(other.status, 403);
});

test("límite de intentos de login (429)", async () => {
  const h = setup();
  for (let i = 0; i < 5; i++) await h.api(req("POST", "/api/login", { body: { password: "mala" }, headers: { "x-nf-client-connection-ip": "9.9.9.9" } }));
  const r = await h.api(req("POST", "/api/login", { body: { password: PW }, headers: { "x-nf-client-connection-ip": "9.9.9.9" } }));
  assert.equal(r.status, 429);
});

test("sin variables de entorno el servidor responde 500 sin filtrar datos", async () => {
  const r = await setup({ ok: false }).api(req("POST", "/api/login", { body: { password: PW } }));
  assert.equal(r.status, 500);
});

test("CRUD: guardar, publicar/ocultar y reflejar en lo público; versión incrementa", async () => {
  const h = setup();
  const cookie = await loginCookie(h);
  const cur = await (await h.api(req("GET", "/api/admin/data", { cookie }))).json();
  cur.products.push({ id: "p3", name: "Boneless", description: "d", price: "$99", category: "Salsas", image: "", published: false, order: 2, updatedAt: "" });
  const saved = await h.api(req("PUT", "/api/admin/data", { cookie, body: cur }));
  assert.equal(saved.status, 200);
  const next = await saved.json();
  assert.equal(next.rev, 1);
  let pub = await (await h.api(req("GET", "/api/public"))).json();
  assert.equal(pub.products.some((p) => p.id === "p3"), false); // oculto
  next.products.find((p) => p.id === "p3").published = true;
  next.products[0].published = false;
  assert.equal((await h.api(req("PUT", "/api/admin/data", { cookie, body: next }))).status, 200);
  pub = await (await h.api(req("GET", "/api/public"))).json();
  assert.equal(pub.products.some((p) => p.id === "p3"), true);
  assert.equal(pub.products.some((p) => p.id === "demo-alitas"), false);
});

test("conflicto de versión (409) y validación (400)", async () => {
  const h = setup();
  const cookie = await loginCookie(h);
  const cur = await (await h.api(req("GET", "/api/admin/data", { cookie }))).json();
  assert.equal((await h.api(req("PUT", "/api/admin/data", { cookie, body: { ...cur, rev: 7 } }))).status, 409);
  const badCat = structuredClone(cur);
  badCat.products[0].category = "No existe";
  assert.equal((await h.api(req("PUT", "/api/admin/data", { cookie, body: badCat }))).status, 400);
  const badImg = structuredClone(cur);
  badImg.products[0].image = "../../x";
  assert.equal((await h.api(req("PUT", "/api/admin/data", { cookie, body: badImg }))).status, 400);
  assert.equal((await h.api(req("PUT", "/api/admin/data", { cookie, body: "no-json{" }))).status, 400);
});

test("imágenes: subir, servir, y rechazar formato/tamaño", async () => {
  const h = setup();
  const cookie = await loginCookie(h);
  const up = await h.api(req("POST", "/api/admin/image", { cookie, body: pngForm() }));
  assert.equal(up.status, 200);
  const { id } = await up.json();
  const img = await h.image(req("GET", `/img/${id}`));
  assert.equal(img.status, 200);
  assert.equal(img.headers.get("content-type"), "image/png");
  assert.equal((await h.image(req("GET", "/img/no-es-uuid"))).status, 404);
  const gif = pngForm(new TextEncoder().encode("GIF89a-----"));
  assert.equal((await h.api(req("POST", "/api/admin/image", { cookie, body: gif }))).status, 415);
  assert.equal((await h.api(req("POST", "/api/admin/image", { cookie, body: pngForm(PNG, 2_600_000) }))).status, 413);
});

test("cerrar sesión borra la cookie", async () => {
  const h = setup();
  const cookie = await loginCookie(h);
  const r = await h.api(req("POST", "/api/logout", { cookie }));
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
});
