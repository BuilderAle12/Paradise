# SPORT BAR PARADISE

Adaptación de la plantilla Bistro (Zerotheme). El panel conserva su CSS base; la web usa `design.css`. Conserva sus imágenes (temporales: sustitúyelas por fotos del local).

## GitHub
Crea un repositorio **privado** (la licencia prohíbe redistribuir la plantilla) y sube el contenido de esta carpeta.

## Netlify
1. Ejecuta `npm run hash` en tu equipo (Node 22).
2. En Netlify: Add new project > Import from Git. La configuración sale de `netlify.toml`.
3. En Environment variables añade, como secretas:
   - `ADMIN_PASSWORD_HASH`: huella scrypt de tu contraseña.
   - `SESSION_SECRET`: clave que firma las sesiones.
4. Vuelve a desplegar.

## Administrar
Entra en `/dashboard` con tu contraseña. Edita, pulsa **Guardar cambios** y recarga la web.
Platillos y eventos solo aparecen si marcas **Publicado**. La sesión dura 8 horas; cerrar sesión la invalida en todos los dispositivos.

## Datos en Netlify Blobs (almacén `sport-bar-paradise`)
`content` (textos y configuración), `img/<id>` (fotos), `msg/<fecha-id>` (mensajes), `session-version`, `rate/*` (límites).

## Desarrollo
`npm install`, copia `.env.example` a `.env` y ejecuta `npx netlify dev`. Pruebas: `npm test`.

## Usuarios
El propietario entra sin usuario. En `/dashboard/usuarios` crea editores (solo contenido) o administradores. Se guardan en Blobs con contraseña cifrada (`users`).

## Usuarios
El propietario entra sin usuario. En `/dashboard/usuarios` crea editores (solo contenido) o administradores. Se guardan en Blobs con contraseña cifrada (`users`).

## Limitaciones
- Las etiquetas Open Graph son fijas en `public/index.html`; las vistas previas en redes no reflejan cambios del panel.
- Los colores son los de la marca y no se cambian desde el panel.
- El límite de intentos es aproximado ante solicitudes simultáneas.
- Los mensajes se leen en el panel; no se envían por correo.
