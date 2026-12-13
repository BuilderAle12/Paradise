import { HttpError } from "./errors.js";
import { LIMITS } from "./config.js";

export const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const ID = /^[a-zA-Z0-9-]{1,40}$/;
const bad = (msg) => new HttpError(400, msg);

function str(v, max, name, required = false) {
  if (typeof v !== "string") throw bad(`${name}: valor inválido`);
  const s = v.trim();
  if (required && !s) throw bad(`${name} es obligatorio`);
  if (s.length > max) throw bad(`${name} supera ${max} caracteres`);
  return s;
}
function obj(v, name) {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw bad(`${name}: valor inválido`);
  return v;
}

// Reconstruye el objeto con lista blanca de campos: lo demás se ignora.
export function validateSite(input) {
  const d = obj(input, "Datos");
  if (!Array.isArray(d.categories) || d.categories.length > LIMITS.maxCategories) throw bad("Categorías inválidas");
  const categories = [...new Set(d.categories.map((c, i) => str(c, 40, `Categoría ${i + 1}`, true)))];

  const c = obj(d.content, "Contenido");
  const content = {
    heroTitle: str(c.heroTitle, 80, "Título", true),
    heroText: str(c.heroText, 300, "Texto principal"),
    about: str(c.about, 1500, "Presentación"),
    address: str(c.address, 200, "Dirección"),
    phone: str(c.phone, 40, "Teléfono"),
    hours: str(c.hours, 300, "Horario"),
    showAbout: c.showAbout === true,
    showInfo: c.showInfo === true,
  };

  const g = d.gallery ?? [];
  if (!Array.isArray(g) || g.length > LIMITS.maxGallery) throw bad("Galería inválida");
  const gallery = g.map((id) => {
    if (typeof id !== "string" || !UUID.test(id)) throw bad("Imagen de galería inválida");
    return id;
  });

  if (!Array.isArray(d.products) || d.products.length > LIMITS.maxProducts) throw bad("Productos inválidos");
  const seen = new Set();
  const products = d.products.map((raw, i) => {
    const p = obj(raw, `Producto ${i + 1}`);
    const id = str(p.id, 40, "ID");
    if (!ID.test(id) || seen.has(id)) throw bad(`Producto ${i + 1}: ID inválido o repetido`);
    seen.add(id);
    const name = str(p.name, 80, `Nombre del producto ${i + 1}`, true);
    const category = str(p.category, 40, `Categoría de "${name}"`, true);
    if (!categories.includes(category)) throw bad(`La categoría de "${name}" no existe`);
    const image = str(p.image ?? "", 36, "Imagen");
    if (image && !UUID.test(image)) throw bad(`Imagen inválida en "${name}"`);
    return {
      id, name, category, image,
      description: str(p.description, 500, `Descripción de "${name}"`),
      price: str(p.price, 20, `Precio de "${name}"`),
      published: p.published === true,
      order: i,
      updatedAt: "",
    };
  });
  return { categories, content, gallery, products };
}

// Detecta el formato real por la firma del archivo (no confía en el tipo que declara el cliente).
export function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const t = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (b.length > 12 && t(0, 4) === "RIFF" && t(8, 4) === "WEBP") return "image/webp";
  return null;
}
