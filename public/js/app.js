const $ = s => document.querySelector(s);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const img = (src, alt) => src ? `<img src="${e(src)}" alt="${e(alt)}" loading="lazy">` : '';
const toggle = $('#toggle'), nav = $('#links');
const menu = open => { nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
toggle.onclick = () => menu(!nav.classList.contains('open'));
nav.onclick = () => menu(false);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const head = (small, title) => `<small>${small}</small><h2>${e(title)}</h2>`;
const sec = (id, html) => `<section id="${id}" class="sec up">${html}</section>`;
const video = src => src ? `<video data-src="${e(src)}" muted loop playsinline ${calm ? '' : 'autoplay'} aria-hidden="true"></video>` : '';
const story = (id, small, o) => sec(id, `<div class="two"><div>${head(small, o.title)}<p class="pre">${e(o.text)}</p></div>${img(o.image, o.title)}</div>`);
try {
  const r = await fetch('/api/content');
  if (!r.ok) throw 0;
  const c = await r.json(), i = c.info, v = c.visible, h = c.hero;
  document.title = c.seo.title;
  if (c.background) document.body.insertAdjacentHTML('afterbegin', `<div id="backdrop" style="background-image:linear-gradient(#10182033,#10182033),url('${e(encodeURI(c.background).replace(/'/g, '%27'))}')"></div>`);
  $('meta[name=description]').content = c.seo.description;
  if (c.seo.favicon) $('link[rel=icon]').href = c.seo.favicon;
  const words = h.words.split(',').map(x => x.trim()).filter(Boolean);
  const link = (t, u, cls) => t && u ? `<a class="btn ${cls}" href="${e(u)}">${e(t)}</a>` : '';
  const photos = c.gallery.filter(g => g.image);
  const social = ['instagram', 'facebook'].filter(k => i[k]).map(k => `<a class="btn" href="${e(i[k])}" target="_blank" rel="noopener">${k}</a>`).join(' ');
  $('#main').innerHTML =
    `<section id="inicio" class="full">${h.video ? video(h.video) : h.image ? `<img class="cover" src="${e(h.image)}" alt="">` : ''}<div class="shade"></div><div><small class="blur">${e(h.eyebrow)}</small><h1 class="name">${e(h.title)}</h1>${words.length ? `<p class="role blur"><em id="role">${e(words[0])}</em> en un solo lugar.</p>` : ''}<p class="blur">${e(h.text)}</p><div class="actions blur">${link(h.button, h.link, 'solid')}${link(h.button2, h.link2, '')}</div></div><span class="scroll"></span></section>` +
    (v.about ? story('nosotros', 'Nuestra casa', c.about) : '') +
    (v.menu ? sec('gastronomia', head('Carta', c.menuTitle) + `<div class="actions" style="justify-content:start">${['', ...c.categories.map(x => x.name)].map(n => `<button class="btn" data-cat="${e(n)}" aria-pressed="${!n}">${e(n || 'Todo')}</button>`).join('')}</div><div class="bento">${c.dishes.map(d => `<article class="dish" data-c="${e(d.category)}">${img(d.image, d.name)}<div><h3>${e(d.name)}</h3><p>${e(d.description)}</p><strong>${e(d.price)}</strong></div></article>`).join('')}</div>${c.dishes.length ? '' : '<p>Carta disponible próximamente.</p>'}`) : '') +
    (v.facilities && c.facilities.length ? sec('instalaciones', head('Nuestro espacio', 'Instalaciones') + `<div class="grid">${c.facilities.map(x => `<article class="card">${img(x.image, x.name)}<h3>${e(x.name)}</h3><p>${e(x.description)}</p></article>`).join('')}</div>`) : '') +
    (v.sports ? story('deportes', 'En vivo', c.sports) : '') +
    (v.promos && c.promos.length ? sec('promociones', head('Aprovecha', 'Promociones') + `<div class="grid">${c.promos.map(x => `<article class="card">${img(x.image, x.title)}<h3>${e(x.title)}</h3><p>${e(x.description)}</p><strong>${e(x.price)}</strong>${x.date ? `<p>Válida hasta ${e(x.date)}</p>` : ''}</article>`).join('')}</div>`) : '') +
    (v.events ? sec('eventos', head('Calendario', 'Eventos deportivos') + (c.events.sort((a, b) => a.date.localeCompare(b.date)).map(x => `<article class="entry">${img(x.image, x.title)}<div><h3>${e(x.title)}</h3><p>${e(x.description)}</p></div><time>${e(x.date)}</time></article>`).join('') || '<p>Calendario disponible próximamente.</p>')) : '') +
    (v.gallery ? `<section id="galeria" class="play"><div class="center"><div><small>Galería</small><h2>Vive el ambiente</h2><p>${photos.length ? 'Toca una fotografía para ampliarla.' : 'Fotografías próximamente.'}</p></div></div>${photos.length ? `<div class="photos">${photos.map(g => `<button class="shot" aria-label="Ampliar ${e(g.caption)}">${img(g.image, g.caption)}<span>${e(g.caption)}</span></button>`).join('')}</div>` : ''}</section>` : '') +
    `<footer class="end">${video(h.video)}<div class="shade"></div><div class="marquee" aria-hidden="true">${`<span>${e(c.brand)} •&nbsp;</span>`.repeat(10)}</div><div class="sec">` +
    (v.contact ? `<div id="contacto" class="two"><div>${head('Contacto', 'Visítanos')}<div class="info">${[['Ubicación', i.address], ['Horarios', i.hours], ['Teléfono', i.phone, 'tel:'], ['Correo', i.email, 'mailto:']].filter(x => x[1]).map(([t, val, p]) => `<div><strong>${t}</strong><p class="pre">${p ? `<a href="${p}${e(val)}">${e(val)}</a>` : e(val)}</p></div>`).join('') || '<p>Información disponible próximamente.</p>'}</div>${i.address ? `<iframe title="Mapa" width="100%" height="260" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(i.address)}&output=embed"></iframe>` : ''}</div><form id="contact"><label>Nombre<input name="name" required maxlength="80"></label><label>Correo<input name="email" type="email" required maxlength="120"></label><label>Mensaje<textarea name="message" rows="4" required minlength="5" maxlength="2000"></textarea></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn solid">Enviar mensaje</button><p role="status"></p></form></div>` : '') +
    `<p class="actions">${social}</p><p class="actions">${[...nav.children].map(a => a.outerHTML).join(' ')}</p><small>© ${new Date().getFullYear()} ${e(c.brand)}. Todos los derechos reservados.</small></div></footer>`;
  let k = 0;
  if (!calm && words.length) setInterval(() => { const old = $('#role'); old.replaceWith(Object.assign(document.createElement('em'), { id: 'role', textContent: words[++k % words.length] })); }, 2000);
  document.querySelectorAll('video[data-src]').forEach(el => {
    const src = el.dataset.src;
    if (src.includes('.m3u8') && window.Hls?.isSupported()) { const hls = new Hls(); hls.loadSource(src); hls.attachMedia(el); }
    else el.src = src;
  });
} catch { $('#main').innerHTML = '<p class="sec" style="padding-top:120px">No se pudo cargar la página. Recarga para intentarlo de nuevo.</p>'; }
let pos = 0, touch = 0;
const shots = () => [...document.querySelectorAll('button.shot')];
function zoom(n) {
  const list = shots();
  pos = (n + list.length) % list.length;
  const s = list[pos];
  Object.assign($('dialog img'), { src: s.querySelector('img').src, alt: s.textContent });
  $('#cap').textContent = `${s.textContent} (${pos + 1} de ${list.length})`;
}
$('dialog').addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') zoom(pos - 1); if (ev.key === 'ArrowRight') zoom(pos + 1); });
$('dialog').addEventListener('touchstart', ev => touch = ev.touches[0].clientX, { passive: true });
$('dialog').addEventListener('touchend', ev => { const d = ev.changedTouches[0].clientX - touch; if (Math.abs(d) > 50) zoom(pos + (d < 0 ? 1 : -1)); });
document.addEventListener('click', ev => {
  const f = ev.target.closest('[data-cat]'), s = ev.target.closest('button.shot');
  if (f) {
    document.querySelectorAll('[data-c]').forEach(x => x.hidden = !!f.dataset.cat && x.dataset.c !== f.dataset.cat);
    document.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === f));
  }
  if (s) { zoom(shots().indexOf(s)); $('dialog').showModal(); }
  const step = ev.target.closest('[data-step]');
  if (step) zoom(pos + +step.dataset.step);
});
const form = $('#contact');
if (form) form.onsubmit = async ev => {
  ev.preventDefault();
  const out = form.querySelector('[role=status]'), btn = form.querySelector('button');
  btn.disabled = true; out.textContent = 'Enviando…';
  try {
    const r = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    out.textContent = r.ok ? 'Mensaje enviado. Gracias.' : (await r.json()).error;
    if (r.ok) form.reset();
  } catch { out.textContent = 'No se pudo enviar. Inténtalo de nuevo.'; }
  btn.disabled = false;
};
addEventListener('keydown', ev => { if (ev.key === 'Escape') menu(false); });
addEventListener('click', ev => { if (!ev.target.closest('header')) menu(false); if (ev.target === $('dialog')) $('dialog').close(); });
const onScroll = () => {
  $('#progress').style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
  $('#top').classList.toggle('on', scrollY > innerHeight);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();
const ALIAS = { deportes: 'eventos', promociones: 'eventos', instalaciones: 'nosotros' };
document.querySelectorAll('#main > *').forEach(x => x.dataset.view = x.matches('footer') ? 'contacto' : ALIAS[x.id] || x.id);
const phone = (await fetch('/api/content').then(r => r.json()).catch(() => null))?.info?.whatsapp?.replace(/\D/g, '');
if (phone) { $('#wa').href = `https://wa.me/${phone}`; $('#wa').hidden = false; }
const links = document.querySelectorAll('#links a, #tabs a');
const has = id => !!document.getElementById(id);
links.forEach(a => a.hidden = !has(a.hash.slice(1)));
function route() {
  let id = location.hash.slice(1);
  if (id === 'main') return;
  id = ALIAS[id] || id;
  if (!document.querySelector(`[data-view="${CSS.escape(id)}"]`)) id = 'inicio';
  document.querySelectorAll('[data-view]').forEach(x => {
    x.hidden = x.dataset.view !== id;
    x.querySelectorAll('video').forEach(v => x.hidden || calm ? v.pause() : v.play().catch(() => {}));
  });
  links.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  menu(false);
  scrollTo(0, 0);
  onScroll();
}
history.scrollRestoration = 'manual';
addEventListener('hashchange', route);
route();
