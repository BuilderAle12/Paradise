import { api } from "../shared/api.js";
import { h } from "../shared/dom.js";

const $ = (id) => document.getElementById(id);
let data = null;
let cat = "";

export function start() {
  $("year").textContent = new Date().getFullYear();
  load();
}

async function load() {
  $("menu-status").hidden = false;
  $("menu-status").replaceChildren("Cargando…");
  try {
    data = await api("/public");
    render();
  } catch (e) {
    $("menu-status").replaceChildren(e.message + " ", h("button", { class: "btn", type: "button", onClick: load }, "Reintentar"));
  }
}

function toggle(section, show) {
  $(section).hidden = !show;
  $("nav-" + section).hidden = !show;
}

function render() {
  const c = data.content;
  $("hero-title").textContent = c.heroTitle;
  document.title = c.heroTitle;
  $("hero-text").textContent = c.heroText;
  $("hero-text").hidden = !c.heroText;

  $("about-text").textContent = c.about;
  toggle("nosotros", c.showAbout && Boolean(c.about));

  const rows = [["Dirección", c.address], ["Teléfono", c.phone], ["Horario", c.hours]].filter((r) => r[1]);
  $("info-list").replaceChildren(...rows.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v))));
  toggle("info", c.showInfo && rows.length > 0);

  $("gallery-list").replaceChildren(
    ...data.gallery.map((id) => h("li", {}, h("img", { src: `/img/${id}`, alt: "Fotografía del restaurante", loading: "lazy", decoding: "async", width: 400, height: 400 }))),
  );
  toggle("galeria", data.gallery.length > 0);

  renderMenu();
}

function renderMenu() {
  $("menu-filters").hidden = data.categories.length === 0;
  $("menu-filters").replaceChildren(
    ...["", ...data.categories].map((k) =>
      h("button", { type: "button", class: "chip", "aria-pressed": String(cat === k), onClick: () => { cat = k; renderMenu(); } }, k || "Todo"),
    ),
  );
  const items = data.products.filter((p) => !cat || p.category === cat);
  $("menu-status").hidden = items.length > 0;
  $("menu-status").textContent = "Aún no hay productos disponibles en esta categoría.";
  $("menu-list").replaceChildren(...items.map(card));
}

function card(p) {
  return h("li", { class: "card" },
    p.image
      ? h("img", { src: `/img/${p.image}`, alt: p.name, loading: "lazy", decoding: "async", width: 640, height: 480 })
      : h("div", { class: "ph", "aria-hidden": "true" }, h("span", {}, p.name.charAt(0).toUpperCase())),
    h("div", { class: "card-body" },
      h("div", { class: "card-head" }, h("h3", {}, p.name), p.price ? h("span", { class: "price" }, p.price) : null),
      p.description ? h("p", {}, p.description) : null,
    ),
  );
}
