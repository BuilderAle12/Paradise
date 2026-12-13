import { api, ApiError } from "../shared/api.js";
import { h } from "../shared/dom.js";
import { renderLogin } from "./login.js";
import { renderProducts } from "./products.js";
import { renderContent } from "./content.js";

const root = document.getElementById("admin");
const TABS = [["resumen", "Resumen"], ["productos", "Productos"], ["contenido", "Contenido"], ["config", "Ajustes"]];

export function start() {
  root.hidden = false;
  api("/admin/me").then(showPanel).catch(showLogin);
}

function showLogin() {
  root.replaceChildren(renderLogin(showPanel));
}

async function showPanel() {
  const state = { data: null, tab: "resumen", dirty: false, saving: false, msg: null };
  const status = h("p", { role: "status" });
  const reloadBtn = h("button", { class: "btn", type: "button", hidden: true, onClick: load }, "Recargar");
  const saveBtn = h("button", { class: "btn primary", type: "button", onClick: save }, "Guardar cambios");
  const nav = h("nav", { class: "tabs", "aria-label": "Secciones del panel" });
  const body = h("div", {}, "Cargando datos…");

  function bar() {
    status.textContent = state.msg ? state.msg.text : state.dirty ? "Cambios sin guardar" : "Todo guardado";
    status.className = "status" + (state.msg ? (state.msg.ok ? " ok" : " err") : "");
    saveBtn.disabled = !state.dirty || state.saving;
    saveBtn.textContent = state.saving ? "Guardando…" : "Guardar cambios";
    reloadBtn.hidden = !state.msg?.conflict;
  }

  const ctx = {
    state,
    refresh: render,
    touch() { state.dirty = true; state.msg = null; bar(); },
    notify(text, ok = true) { state.msg = { ok, text }; bar(); },
    fail(e) {
      if (e instanceof ApiError && e.status === 401) return showLogin();
      state.msg = { ok: false, text: e.message, conflict: e instanceof ApiError && e.status === 409 };
      bar();
    },
  };

  async function load() {
    try {
      state.data = await api("/admin/data");
      state.dirty = false;
      state.msg = null;
      render();
    } catch (e) { ctx.fail(e); }
  }

  async function save() {
    state.saving = true; state.msg = null; bar();
    try {
      state.data = await api("/admin/data", { method: "PUT", body: JSON.stringify(state.data) });
      state.dirty = false;
      state.msg = { ok: true, text: "Cambios guardados." };
      render();
    } catch (e) { ctx.fail(e); }
    state.saving = false;
    bar();
  }

  async function logout() {
    if (state.dirty && !window.confirm("Hay cambios sin guardar. ¿Cerrar sesión de todos modos?")) return;
    try { await api("/logout", { method: "POST" }); } catch { /* la cookie caduca sola */ }
    showLogin();
  }

  function render() {
    nav.replaceChildren(...TABS.map(([k, label]) =>
      h("button", { class: "btn", type: "button", "aria-current": String(state.tab === k), onClick: () => { state.tab = k; render(); } }, label)));
    if (!state.data) return;
    const d = state.data;
    const views = {
      resumen: () => summary(d),
      productos: () => renderProducts(ctx),
      contenido: () => renderContent(ctx),
      config: () => h("div", { class: "stack" },
        h("p", {}, `Versión de los datos: ${d.rev}`),
        h("p", {}, `Productos: ${d.products.length} · Categorías: ${d.categories.length} · Fotos de galería: ${d.gallery.length}`),
        h("p", { class: "status" }, "Almacenamiento: Netlify Blobs. La contraseña se configura en Netlify, no aquí."),
        h("div", {}, h("button", { class: "btn", type: "button", onClick: logout }, "Cerrar sesión"))),
    };
    body.replaceChildren(views[state.tab]());
    bar();
  }

  root.replaceChildren(
    h("header", { class: "a-head" }, h("div", {}, h("p", { class: "brand" }, "SPORT BAR PARADISE"), h("h1", {}, "Panel de administración")), h("a", { class: "btn", href: "/", target: "_blank", rel: "noopener" }, "Ver sitio")), nav, body,
    h("div", { class: "savebar" }, status, h("div", { class: "row" }, reloadBtn, saveBtn)),
  );
  bar();
  await load();
}

function summary(d) {
  const pub = d.products.filter((p) => p.published).length;
  const recent = d.products.filter((p) => p.updatedAt).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  return h("div", {},
    h("dl", { class: "stats" },
      ...[["Total", d.products.length], ["Publicados", pub], ["Ocultos", d.products.length - pub]].map(([l, n]) => h("div", {}, h("dd", {}, n), h("dt", {}, l)))),
    h("h2", { class: "panel-title" }, "Últimas modificaciones"),
    recent.length
      ? h("ul", { class: "recent" }, ...recent.map((p) => h("li", {}, h("span", {}, p.name), h("time", {}, new Date(p.updatedAt).toLocaleString("es")))))
      : h("p", { class: "status" }, "Aún no hay modificaciones."),
  );
}
