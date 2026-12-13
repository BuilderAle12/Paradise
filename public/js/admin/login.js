import { api } from "../shared/api.js";
import { h, field } from "../shared/dom.js";

export function renderLogin(onOk) {
  const err = h("p", { class: "msg err", role: "alert", hidden: true });
  const pw = h("input", { class: "input", type: "password", autocomplete: "current-password", required: true });
  const btn = h("button", { class: "btn primary", type: "submit" }, "Entrar");
  const form = h("form", {
    onSubmit: async (e) => {
      e.preventDefault();
      btn.disabled = true;
      err.hidden = true;
      try {
        await api("/login", { method: "POST", body: JSON.stringify({ password: pw.value }) });
        pw.value = "";
        onOk();
      } catch (x) {
        err.textContent = x.message;
        err.hidden = false;
        btn.disabled = false;
      }
    },
  }, field("Contraseña", pw), err, btn);
  return h("main", { class: "login-wrap" }, h("div", { class: "login-card" }, h("p", { class: "brand" }, "SPORT BAR PARADISE"), h("h1", {}, "Panel de administración"), h("p", { class: "status" }, "Ingresa tu contraseña para continuar."), form));
}
