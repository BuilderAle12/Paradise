import { uploadImage } from "../shared/api.js";
import { h, field } from "../shared/dom.js";

export function renderProducts(ctx) {
  const d = ctx.state.data;
  if (!d.categories.length) return h("p", { class: "status" }, "Primero crea una categoría en la pestaña Contenido.");

  const change = () => { ctx.touch(); ctx.refresh(); };
  const add = () => {
    d.products.push({ id: crypto.randomUUID(), name: "Nuevo producto", description: "", price: "", category: d.categories[0], image: "", published: false, order: d.products.length, updatedAt: "" });
    change();
  };
  const move = (i, dir) => { const j = i + dir; [d.products[i], d.products[j]] = [d.products[j], d.products[i]]; change(); };
  const remove = (i) => {
    if (window.confirm(`¿Eliminar "${d.products[i].name}"? Esta acción no se puede deshacer.`)) { d.products.splice(i, 1); change(); }
  };
  async function upload(p, file) {
    if (!file) return;
    ctx.notify("Subiendo imagen…");
    try { p.image = await uploadImage(file); change(); ctx.notify("Imagen subida. Recuerda guardar los cambios."); }
    catch (e) { ctx.fail(e); }
  }

  function card(p, i) {
    const title = h("strong", {}, p.name || "Sin nombre");
    const badge = h("span", { class: "badge" });
    const syncBadge = () => { badge.className = "badge " + (p.published ? "on" : "off"); badge.textContent = p.published ? "Publicado" : "Oculto"; };
    syncBadge();
    const text = (key, label, max, rows, after) => field(label, h(rows ? "textarea" : "input", {
      class: "input", maxLength: max, rows, value: p[key], onInput: (e) => { p[key] = e.target.value; if (after) after(); ctx.touch(); },
    }));
    return h("article", { class: "panel pcard" },
      h("div", { class: "pcard-head" },
        p.image ? h("img", { class: "media", src: `/img/${p.image}`, alt: "" }) : h("div", { class: "media ph-admin", "aria-hidden": "true" }, "Sin foto"),
        h("div", { class: "pcard-title" }, title, badge,
          h("label", { class: "check" },
            h("input", { type: "checkbox", checked: p.published, onChange: (e) => { p.published = e.target.checked; syncBadge(); ctx.touch(); } }),
            "Visible en la página")),
      ),
      text("name", "Nombre", 80, 0, () => { title.textContent = p.name || "Sin nombre"; }),
      text("description", "Descripción", 500, 2),
      h("div", { class: "grid2" },
        text("price", "Precio (texto libre, ej. $120)", 20),
        field("Categoría", h("select", { class: "input", onChange: (e) => { p.category = e.target.value; ctx.touch(); } },
          ...d.categories.map((c) => h("option", { value: c, selected: c === p.category }, c)))),
      ),
      field(p.image ? "Cambiar imagen (JPG, PNG o WebP, máx. 2,5 MB)" : "Subir imagen (JPG, PNG o WebP, máx. 2,5 MB)",
        h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", onChange: (e) => upload(p, e.target.files[0]) })),
      h("div", { class: "row" },
        h("button", { class: "btn", type: "button", disabled: i === 0, onClick: () => move(i, -1) }, "Subir"),
        h("button", { class: "btn", type: "button", disabled: i === d.products.length - 1, onClick: () => move(i, 1) }, "Bajar"),
        p.image ? h("button", { class: "btn", type: "button", onClick: () => { p.image = ""; change(); } }, "Quitar imagen") : null,
        h("button", { class: "btn danger", type: "button", onClick: () => remove(i) }, "Eliminar"),
      ),
    );
  }

  return h("div", { class: "stack" },
    h("div", { class: "row" },
      h("button", { class: "btn primary", type: "button", onClick: add }, "Agregar producto"),
      h("p", { class: "sub" }, `${d.products.length} producto${d.products.length === 1 ? "" : "s"}`)),
    d.products.length === 0 ? h("p", { class: "status" }, "No hay productos todavía. Agrega el primero.") : null,
    ...d.products.map(card),
  );
}
