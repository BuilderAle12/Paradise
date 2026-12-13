# Sport Bar Paradise

Sitio web del restaurante con panel administrativo en **/dashboard**. Frontend en HTML/CSS/JavaScript modular (sin paso de compilación), backend en Netlify Functions y almacenamiento persistente en Netlify Blobs. Todo el contenido inicial es **provisional**: edítalo desde el panel.

## Estructura

```
public/            sitio estático (lo que Netlify publica)
  index.html  404.html  favicon.svg  robots.txt
  css/        base, header, hero, menu, gallery, footer, admin, responsive
  js/boot.js  decide si carga la tienda o el panel según la ruta
  js/shared/  api.js (fetch + errores), dom.js (creación segura de elementos)
  js/store/   store.js (página pública)
  js/admin/   admin.js, login.js, products.js, content.js
server/       lógica del backend (sin dependencias de Netlify, probable en local)
  auth.js config.js db.js defaults.js errors.js handler.js service.js validate.js
netlify/functions/  api.js (/api/*) · img.js (/img/*)
tests/        api.test.js (node:test)
scripts/      gen-hash.mjs · gen-secret.mjs
```

## Variables de entorno (Netlify)

| Variable | Contenido |
|---|---|
| `ADMIN_PASSWORD_HASH` | Resultado de `npm run gen:hash -- "tu contraseña"` (empieza con `scrypt:`) |
| `SESSION_SECRET` | Resultado de `npm run gen:secret` (64 caracteres, mínimo 32) |

## Pasos desde Android (navegador)

1. **Descargar**: descarga `sport-bar-paradise.zip` y descomprímelo con "Archivos".
2. **Subir a GitHub**: github.com → **+** → **New repository** → nombre `sport-bar-paradise` → **Create repository** → **uploading an existing file**. Sube el contenido de la carpeta (incluida `.github`, `netlify`, `public`, `server`, `tests`, `scripts`) → **Commit changes**. Si el navegador no permite subir carpetas, abre el repositorio en **Code → Codespaces → Create codespace** y arrastra ahí los archivos.
3. **Generar los secretos**: en la terminal del Codespace ejecuta `npm install`, luego `npm run gen:hash -- "contraseña de 10+ caracteres"` y `npm run gen:secret`. Copia ambos resultados. (La contraseña queda en el historial de esa terminal: borra el Codespace al terminar.)
4. **Conectar con Netlify**: app.netlify.com → **Add new site → Import an existing project → GitHub** → elige el repositorio.
5. **Configuración de build**: ya viene en `netlify.toml` (directorio de publicación `public`, funciones en `netlify/functions`, sin compilación). No cambies nada.
6. **Variables**: **Site configuration → Environment variables → Add a variable** → crea `ADMIN_PASSWORD_HASH` y `SESSION_SECRET`.
7. **Blobs**: se activa solo en sitios de Netlify; no requiere configuración.
8. **Desplegar**: **Deploys → Trigger deploy → Deploy site** (hazlo otra vez si creaste las variables después del primer despliegue).
9. **Entrar**: abre `https://TU-SITIO.netlify.app/dashboard`.
10. **Probar**: crea un producto, márcalo Publicado, **Guardar cambios** y revisa la página principal. Ocúltalo y comprueba que desaparece. Sube una imagen y verifica que se ve tras recargar.
11. **Errores**: **Deploys →** despliegue → **Deploy log**; funciones en **Logs → Functions**; pruebas automáticas en la pestaña **Actions** de GitHub.
12. **Actualizar**: contenido desde `/dashboard`; código editando archivos en GitHub (**Commit changes**) y Netlify despliega solo.

## Seguridad

- Contraseña verificada en el servidor (scrypt + comparación en tiempo constante); hashes y secretos nunca llegan al navegador.
- Sesión firmada (HMAC) en cookie `HttpOnly`, `Secure`, `SameSite=Strict` (12 h); la sesión se verifica en el servidor en **cada** operación administrativa.
- CSRF: cabecera `X-Requested-With` + comprobación de `Origin` + SameSite.
- Validación en servidor con lista blanca de campos; imágenes validadas por firma real (JPG/PNG/WebP, máx. 2,5 MB). El frontend usa `textContent`, nunca `innerHTML`; CSP estricta en `netlify.toml`.
- Límite de 5 intentos de login por 10 min por IP, en memoria de cada instancia (mejor esfuerzo, no global).

## Datos y limitaciones de Netlify Blobs

- `sitio/site`: JSON con productos, categorías, contenido y galería. `imagenes/<uuid>`: archivos; el JSON solo guarda el id.
- Blobs no es SQL ni transaccional. Se evitan sobrescrituras con un número de versión (`rev`): si dos sesiones editan a la vez, la segunda recibe un aviso y debe recargar. Queda una ventana mínima entre leer y escribir.
- Las imágenes que dejas de usar no se borran automáticamente.
- Los precios son texto libre; no se calculan.

## Pruebas

`npm test` ejecuta 11 pruebas (hash, sesión, autorización, CSRF, límite de login, CRUD, conflicto de versión, validación, imágenes, logout) con un almacenamiento en memoria. No verifican el frontend en un navegador ni Netlify Blobs real.
