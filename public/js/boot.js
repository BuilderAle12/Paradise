const isDashboard = location.pathname.replace(/\/+$/, "") === "/dashboard";

if (isDashboard) {
  document.getElementById("site").hidden = true;
  document.title = "Panel · Sport Bar Paradise";
  const meta = document.createElement("meta");
  meta.name = "robots";
  meta.content = "noindex,nofollow";
  document.head.append(meta);
}

import(isDashboard ? "./admin/admin.js" : "./store/store.js")
  .then((m) => m.start())
  .catch(() => document.body.append("No se pudo cargar la aplicación. Recarga la página."));
