import { uploadImage } from "../shared/api.js";
import { h, field } from "../shared/dom.js";

export function renderContent(ctx) {
  const d = ctx.state.data;
  const c = d.content;
  const change = () => { ctx.touch(); ctx.refresh(); };

  const text = (key, label, max, rows) => field(label, h(rows ? "textarea" : "input", {
    class: "input", maxLength: max, rows, value: c[key], onInput: (e) => { c[key] = e.target.value; ctx.touch(); },
  }));
  const check = (key, label) => h("label", { class: "check" },
    h("input", { type: "checkbox", checked: c[key], onChange: (e) => { c[key] = e.target.checked; ctx.touch(); } }), label);

  const rename = (i, name) => {
    const old = d.categories[i];
    d.categories[i] = name;
    d.products.forEach((p) => { if (p.category === old) p.category = name; });
    ctx.touch();
  };
  async function addPhoto(file) {
    if (!file) return;
    ctx.notify("Subiendo imagen…");
    try { d.gallery.push(await uploadImage(file)); change(); ctx.notify("Foto agregada. Recuerda guardar los cambios."); }
    catch (e) { ctx.fail(e); }
  }

  return h("div", { class: "stack" },
    h("section", { class: "panel" },
      h("h2", {}, "Portada"),
      text("heroTitle", "Título principal", 80),
      text("heroText", "Texto principal", 300, 2)),
    h("section", { class: "panel" },
      h("h2", {}, "Nosotros"),
      check("showAbout", "Mostrar esta sección en la página"),
      text("about", "Presentación del restaurante", 1500, 4)),
    h("section", { class: "panel" },
      h("h2", {}, "Información"),
      check("showInfo", "Mostrar esta sección en la página"),
      text("address", "Dirección", 200),
      h("div", { class: "grid2" }, text("phone", "Teléfono", 40), text("hours", "Horario", 300, 2))),
    h("section", { class: "panel" },
      h("h2", {}, "Categorías del menú"),
      ...d.categories.map((cat, i) => {
        const used = d.products.some((p) => p.category === cat);
        return h("div", { class: "row" },
          h("input", { class: "input", "aria-label": `Categoría ${i + 1}`, maxLength: 40, value: cat, onInput: (e) => rename(i, e.target.value) }),
          h("button", { class: "btn", type: "button", disabled: used, title: used ? "Tiene productos asignados" : "", onClick: () => { d.categories.splice(i, 1); change(); } }, "Quitar"));
      }),
      h("div", {}, h("button", { class: "btn", type: "button", disabled: d.categories.length >= 20, onClick: () => { d.categories.push(`Categoría ${d.categories.length + 1}`); change(); } }, "Agregar categoría"))),
    h("section", { class: "panel" },
      h("h2", {}, "Galería de fotos"),
      d.gallery.length === 0 ? h("p", { class: "sub" }, "La galería está vacía y no se muestra en la página.") : null,
      h("div", { class: "row" }, ...d.gallery.map((id, i) => h("div", {},
        h("img", { class: "thumb", src: `/img/${id}`, alt: `Foto ${i + 1}` }),
        h("button", { class: "btn", type: "button", onClick: () => { d.gallery.splice(i, 1); change(); } }, "Quitar")))),
      d.gallery.length < 12
        ? field("Agregar foto (JPG, PNG o WebP, máx. 2,5 MB)", h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", onChange: (e) => addPhoto(e.target.files[0]) }))
        : h("p", { class: "sub" }, "Máximo de 12 fotos.")),
  );
}
