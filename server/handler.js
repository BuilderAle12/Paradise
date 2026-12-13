import { HttpError } from "./errors.js";
import { LIMITS, COOKIE_NAME, readEnv } from "./config.js";
import { clearCookie, getCookie, sessionCookie, signSession, verifyPassword, verifySession } from "./auth.js";
import { createService } from "./service.js";
import { UUID } from "./validate.js";

const respond = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });

function onError(e) {
  if (e instanceof HttpError) return respond({ error: e.message }, e.status);
  console.error(e);
  return respond({ error: "Error interno del servidor" }, 500);
}

export function createHandler({ db, getEnv = () => readEnv() }) {
  const svc = createService(db);
  const attempts = new Map(); // límite de login por IP, en memoria de la instancia (mejor esfuerzo)

  function checkCsrf(req, url) {
    const origin = req.headers.get("origin");
    if (req.headers.get("x-requested-with") !== "fetch" || (origin && new URL(origin).host !== url.host)) {
      throw new HttpError(403, "Solicitud no permitida");
    }
  }

  async function login(req, env) {
    const ip = req.headers.get("x-nf-client-connection-ip") ?? "desconocida";
    const now = Date.now();
    const a = attempts.get(ip);
    const active = a && now - a.t < LIMITS.attemptWindowMs;
    if (active && a.n >= LIMITS.maxAttempts) throw new HttpError(429, "Demasiados intentos. Espera 10 minutos.");
    const body = await req.json().catch(() => null);
    const pw = body?.password;
    if (typeof pw !== "string" || pw.length > 200 || !verifyPassword(pw, env.hash)) {
      attempts.set(ip, { n: active ? a.n + 1 : 1, t: active ? a.t : now });
      throw new HttpError(401, "Contraseña incorrecta");
    }
    attempts.delete(ip);
    return respond({ ok: true }, 200, { "Set-Cookie": sessionCookie(signSession(env.secret), env.dev) });
  }

  async function api(req) {
    try {
      const url = new URL(req.url);
      const path = url.pathname.replace(/^\/api/, "") || "/";
      const m = req.method;

      if (m === "GET" && path === "/public") return respond(await svc.publicData());

      const env = getEnv();
      if (!env.ok) throw new HttpError(500, "El servidor no está configurado");
      if (m !== "GET") checkCsrf(req, url);

      if (m === "POST" && path === "/login") return await login(req, env);
      if (m === "POST" && path === "/logout") return respond({ ok: true }, 200, { "Set-Cookie": clearCookie() });
      if (!path.startsWith("/admin/")) throw new HttpError(404, "No encontrado");

      // Toda operación administrativa verifica la sesión en el servidor.
      if (!verifySession(env.secret, getCookie(req.headers.get("cookie"), COOKIE_NAME))) throw new HttpError(401, "Sesión no válida");

      if (m === "GET" && path === "/admin/me") return respond({ ok: true });
      if (m === "GET" && path === "/admin/data") return respond(await svc.adminData());

      if (m === "PUT" && path === "/admin/data") {
        const text = await req.text();
        if (text.length > LIMITS.maxJson) throw new HttpError(413, "Datos demasiado grandes");
        let body;
        try { body = JSON.parse(text); } catch { throw new HttpError(400, "JSON inválido"); }
        return respond(await svc.saveSite(body));
      }

      if (m === "POST" && path === "/admin/image") {
        if (Number(req.headers.get("content-length") ?? 0) > LIMITS.maxImage + 50_000) throw new HttpError(413, "Imagen demasiado grande (máx. 2,5 MB)");
        const form = await req.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File)) throw new HttpError(400, "Falta el archivo");
        return respond(await svc.uploadImage(file));
      }

      throw new HttpError(404, "No encontrado");
    } catch (e) {
      return onError(e);
    }
  }

  async function image(req) {
    try {
      const id = new URL(req.url).pathname.replace(/^\/img\//, "");
      if (req.method !== "GET" || !UUID.test(id)) throw new HttpError(404, "No encontrado");
      const img = await svc.image(id);
      if (!img) throw new HttpError(404, "No encontrado");
      return new Response(img.data, {
        headers: { "Content-Type": img.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
      });
    } catch (e) {
      return onError(e);
    }
  }

  return { api, image };
}
