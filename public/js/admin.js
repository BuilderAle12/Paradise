const $ = s => document.querySelector(s);
const PAGES = { promociones: ['Promociones', ['promos']], instalaciones: ['Instalaciones', ['facilities']], usuarios: ['Usuarios', []], '': ['Resumen', []], contenido: ['Contenido', ['brand', 'background', 'hero', 'about', 'sports', 'menuTitle']], gastronomia: ['Gastronomía', ['categories', 'dishes']], galeria: ['Galería', ['gallery']], eventos: ['Eventos', ['events']], contacto: ['Contacto', ['info']], configuracion: ['Configuración', ['seo', 'visible']] };
const NAMES = { promos: 'Promociones', facilities: 'Instalaciones', whatsapp: 'WhatsApp (con código de país, solo números)', background: 'Imagen de fondo de la web', eyebrow: 'Antetítulo', words: 'Palabras rotativas (separadas por comas)', video: 'Video de fondo (enlace .m3u8 o .mp4)', brand: 'Nombre comercial', hero: 'Portada', about: 'Nosotros', sports: 'Deportes', menuTitle: 'Título de gastronomía', categories: 'Categorías', category: 'Categoría', dishes: 'Platillos', gallery: 'Fotografías', events: 'Eventos', info: 'Información del negocio', seo: 'SEO y favicon', visible: 'Secciones visibles', title: 'Título', text: 'Texto', image: 'Imagen', button: 'Botón 1', link: 'Enlace 1', button2: 'Botón 2', link2: 'Enlace 2', name: 'Nombre', description: 'Descripción', price: 'Precio', published: 'Publicado', caption: 'Descripción', date: 'Fecha', address: 'Dirección', hours: 'Horarios', phone: 'Teléfono', email: 'Correo', favicon: 'Favicon', menu: 'Gastronomía', contact: 'Contacto' };
let data, items, messages, role, users, dirty = false;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const note = t => $('#note').textContent = $('#state').textContent = t;
const change = () => { dirty = true; note('Cambios sin guardar'); };
const show = logged => { $('#login').hidden = logged; $('#app').hidden = !logged; };
async function api(path, opt) {
  const r = await fetch('/api/' + path, opt), j = await r.json().catch(() => ({ error: 'Respuesta no válida del servidor' }));
  if (r.status === 401 && path !== 'login') show(false);
  if (!r.ok) throw new Error(j.error);
  return j;
}
async function upload(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const cv = el('canvas', { width: bmp.width * k, height: bmp.height * k });
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/webp', .82));
  return (await api('upload', { method: 'POST', body: blob })).url;
}
function field(obj, k, list) {
  const v = obj[k], label = el('label', {}, NAMES[k] || k);
  if (typeof v === 'boolean') { label.prepend(el('input', { type: 'checkbox', checked: v, onchange: ev => { obj[k] = ev.target.checked; change(); } })); return label; }
  if (['image', 'favicon', 'background'].includes(k)) {
    label.append(v ? el('img', { src: v, alt: '' }) : '', el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async ev => {
      try { note('Subiendo imagen…'); obj[k] = await upload(ev.target.files[0]); render(); change(); } catch (e) { note(e.message); }
    } }), v ? button('Quitar imagen', () => { obj[k] = ''; render(); change(); }) : '');
    return label;
  }
  const input = k === 'category'
    ? el('select', {}, ...['', ...data.categories.map(c => c.name)].map(n => el('option', { value: n, textContent: n || 'Sin categoría' })))
    : ['text', 'description', 'hours'].includes(k) ? el('textarea', { rows: 4 }) : el('input', { type: k === 'date' ? 'date' : 'text' });
  input.value = v;
  input.oninput = () => {
    if (list === 'categories' && obj[k]) data.dishes.forEach(d => { if (d.category === obj[k]) d.category = input.value; });
    obj[k] = input.value; change();
  };
  label.append(input);
  return label;
}
const button = (textContent, onclick) => el('button', { type: 'button', className: 'btn btn-sm btn-ghost', textContent, onclick });
function group(key) {
  const v = data[key];
  if (typeof v !== 'object') return field(data, key);
  const box = el('section', {}, el('h2', { textContent: NAMES[key] }));
  if (!Array.isArray(v)) { box.append(el('div', { className: 'card' }, ...Object.keys(v).map(k => field(v, k)))); return box; }
  const move = (i, d) => { if (v[i + d]) { [v[i], v[i + d]] = [v[i + d], v[i]]; render(); change(); } };
  v.forEach((it, i) => box.append(el('div', { className: 'card' }, ...Object.keys(items[key]).map(k => field(it, k, key)),
    button('Subir', () => move(i, -1)), button('Bajar', () => move(i, 1)),
    button('Eliminar', () => { if (confirm('¿Eliminar este elemento? Se aplicará al guardar.')) { v.splice(i, 1); render(); change(); } }))));
  box.append(button('Añadir', () => { v.push({ ...items[key] }); render(); change(); }));
  return box;
}
function render() {
  const part = location.pathname.split('/')[2] || '', slug = PAGES[part] ? part : '', [title, keys] = PAGES[slug];
  $('aside nav').replaceChildren(...Object.entries(PAGES).sort((x, y) => !!x[0] - !!y[0]).filter(([s]) => role === 'admin' || s !== 'usuarios').map(([s, [t]]) => el('a', { href: '/dashboard' + (s && '/' + s), textContent: t, ariaCurrent: s === slug ? 'page' : null, onclick: ev => { ev.preventDefault(); history.pushState(null, '', ev.target.href); render(); } })));
  $('#bar h1').textContent = title;
  $('#save').hidden = !keys.length;
  const out = keys.map(group);
  if (!slug) out.push(el('div', { className: 'grid' }, ...[['Platillos', data.dishes], ['Fotografías', data.gallery], ['Eventos', data.events], ['Promociones', data.promos], ['Mensajes', messages]].map(([t, a]) => el('div', { className: 'card' }, el('h2', { textContent: a.length }), t))));
  if (slug === 'contacto') out.push(el('h2', { textContent: 'Mensajes recibidos' }), ...messages.map(m => el('div', { className: 'card' }, el('p', { textContent: `${m.name} (${m.email}) ${m.date.slice(0, 10)}` }), el('p', { textContent: m.message }),
    button('Eliminar mensaje', async () => { if (!confirm('¿Eliminar este mensaje?')) return; try { await api(m.id, { method: 'DELETE' }); messages.splice(messages.indexOf(m), 1); render(); note('Mensaje eliminado'); } catch (e) { note(e.message); } }))));
  if (slug === 'usuarios' && role === 'admin') {
    const form = el('form', { className: 'card' }, el('label', {}, 'Usuario', el('input', { name: 'name', required: true })), el('label', {}, 'Contraseña (12 o más)', el('input', { name: 'password', type: 'password', required: true, minLength: 12 })),
      el('label', {}, 'Permiso', el('select', { name: 'role' }, el('option', { value: 'editor', textContent: 'Editor: solo contenido' }), el('option', { value: 'admin', textContent: 'Administrador: todo' }))), el('button', { className: 'btn', textContent: 'Guardar usuario' }));
    const send = async (path, opt, done) => { try { users = (await api(path, opt)).users; render(); note(done); } catch (e) { note(e.message); } };
    form.onsubmit = ev => { ev.preventDefault(); send('users', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) }, 'Usuario guardado'); };
    out.push(form, ...users.map(u => el('div', { className: 'card' }, `${u.name} (${u.role}) `, button('Eliminar usuario', () => confirm(`¿Eliminar a ${u.name}?`) && send('users/' + u.name, { method: 'DELETE' }, 'Usuario eliminado')))));
  }
  $('#fields').replaceChildren(...out);
}
async function start() {
  try { ({ content: data, items, messages, role, users } = await api('admin')); show(true); note(''); render(); }
  catch (e) { show(false); note(e.message); }
}
$('#login').onsubmit = async ev => {
  ev.preventDefault();
  try {
    await api('login', { method: 'POST', body: JSON.stringify({ username: ev.target.username.value, password: ev.target.password.value }) });
    ev.target.reset();
    if (dirty) { show(true); note('Sesión iniciada. Guarda tus cambios.'); } else await start();
  } catch (e) { note(e.message); }
};
$('#save').onclick = async () => {
  $('#save').disabled = true; note('Guardando…');
  try { data = (await api('admin', { method: 'PUT', body: JSON.stringify(data) })).content; dirty = false; render(); note('Cambios guardados'); } catch (e) { note(e.message); }
  $('#save').disabled = false;
};
$('#out').onclick = async () => {
  if (dirty && !confirm('Hay cambios sin guardar. ¿Salir?')) return;
  try { await api('logout', { method: 'POST' }); dirty = false; location.reload(); } catch (e) { note(e.message); }
};
onpopstate = () => data && render();
onbeforeunload = ev => { if (dirty) ev.preventDefault(); };
start();
