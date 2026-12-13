import { randomUUID } from "node:crypto";
import { HttpError } from "./errors.js";
import { LIMITS } from "./config.js";
import { defaultSite } from "./defaults.js";
import { imageType, validateSite } from "./validate.js";

export function createService(db) {
  const load = async () => (await db.getSite()) ?? structuredClone(defaultSite);

  return {
    async publicData() {
      const d = await load();
      return { categories: d.categories, content: d.content, gallery: d.gallery ?? [], products: d.products.filter((p) => p.published) };
    },
    adminData: load,

    async saveSite(body) {
      const valid = validateSite(body);
      const cur = await load();
      // Control optimista: evita que una sesión pise los cambios de otra.
      if (body.rev !== cur.rev) throw new HttpError(409, "Otra sesión modificó los datos. Recarga el panel.");
      const now = new Date().toISOString();
      const old = new Map(cur.products.map((p) => [p.id, p]));
      const products = valid.products.map((p) => {
        const o = old.get(p.id);
        const same = o && ["name", "description", "price", "category", "image", "published"].every((k) => o[k] === p[k]);
        return { ...p, updatedAt: same ? o.updatedAt : now };
      });
      const next = { rev: cur.rev + 1, ...valid, products };
      await db.saveSite(next);
      return next;
    },

    async uploadImage(file) {
      if (file.size > LIMITS.maxImage) throw new HttpError(413, "Imagen demasiado grande (máx. 2,5 MB)");
      const buf = await file.arrayBuffer();
      const type = imageType(new Uint8Array(buf));
      if (!type) throw new HttpError(415, "Formato no permitido. Usa JPG, PNG o WebP.");
      const id = randomUUID();
      await db.putImage(id, buf, type);
      return { id };
    },

    image: (id) => db.getImage(id),
  };
}
