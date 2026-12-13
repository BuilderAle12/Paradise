export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, init = {}) {
  const headers = new Headers(init.headers);
  if ((init.method ?? "GET") !== "GET") headers.set("X-Requested-With", "fetch");
  if (typeof init.body === "string") headers.set("Content-Type", "application/json");
  let res;
  try {
    res = await fetch("/api" + path, { ...init, headers, credentials: "same-origin" });
  } catch {
    throw new ApiError(0, "Sin conexión. Revisa tu internet e inténtalo de nuevo.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Error inesperado");
  return data;
}

export async function uploadImage(file) {
  const fd = new FormData();
  fd.append("file", file);
  return (await api("/admin/image", { method: "POST", body: fd })).id;
}
