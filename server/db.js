// Capa de almacenamiento sobre Netlify Blobs (almacén de objetos, no SQL ni transaccional).
// "sitio/site": JSON con productos, categorías, contenido y galería.
// "imagenes/<uuid>": archivo binario; el JSON solo guarda el id.
export function createDb(getStore) {
  const sites = () => getStore("sitio");
  const imgs = () => getStore("imagenes");
  return {
    async getSite() {
      return (await sites().get("site", { type: "json" })) ?? null;
    },
    async saveSite(data) {
      await sites().setJSON("site", data);
    },
    async putImage(id, buf, type) {
      await imgs().set(id, buf, { metadata: { type } });
    },
    async getImage(id) {
      const r = await imgs().getWithMetadata(id, { type: "arrayBuffer" });
      return r ? { data: r.data, type: String(r.metadata?.type ?? "application/octet-stream") } : null;
    },
  };
}

export async function netlifyDb() {
  const { getStore } = await import("@netlify/blobs");
  return createDb((name) => getStore({ name, consistency: "strong" }));
}
