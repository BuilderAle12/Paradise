const $ = s => document.querySelector(s);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const img = (src, alt) => src ? `<img src="${e(src)}" alt="${e(alt)}" loading="lazy">` : '';
const toggle = $('.nav-toggle'), nav = $('#nav');
const menu = open => { nav.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', open); };
toggle.onclick = () => menu(!nav.classList.contains('is-open'));
nav.onclick = () => menu(false);
const block = (id, title, body, dark) => `<section id="${id}" class="section ${dark ? 'section-dark' : ''}"><div class="wrap reveal"><h2>${e(title)}</h2>${body}</div></section>`;
const story = o => `<div class="grid"><p class="pre">${e(o.text)}</p><div class="shot">${img(o.image, o.title)}</div></div>`;
const cards = (list, draw, empty) => `<div class="grid">${list.map(draw).join('') || `<p>${empty}</p>`}</div>`;
try {
  const r = await fetch('/api/content');
  if (!r.ok) throw 0;
  const c = await r.json(), i = c.info, v = c.visible, h = c.hero;
  document.title = c.seo.title;
  $('meta[name=description]').content = c.seo.description;
  if (c.seo.favicon) $('link[rel=icon]').href = c.seo.favicon;
  $('.logo').textContent = c.brand;
  const social = ['instagram', 'facebook'].filter(k => i[k]).map(k => `<a href="${e(i[k])}" rel="noopener" target="_blank">${k}</a>`).join(' ');
  const info = `<p class="pre">${[i.address, i.hours, i.phone, i.email].filter(Boolean).map(e).join('\n') || 'Información disponible próximamente.'}</p><p>${social}</p>`;
  const link = (t, u, cls) => t && u ? `<a class="btn ${cls}" href="${e(u)}">${e(t)}</a>` : '';
  $('#main').innerHTML =
    `<section id="inicio" class="hero"><div class="wrap hero-grid"><div class="hero-text"><h1>${e(h.title)}</h1><p class="lede">${e(h.text)}</p><div class="hero-actions">${link(h.button, h.link, '')}${link(h.button2, h.link2, 'btn-ghost')}</div></div><figure class="hero-photo">${img(h.image, c.brand).replace('loading="lazy"', 'fetchpriority="high"')}</figure></div></section>` +
    (v.about ? block('nosotros', c.about.title, story(c.about)) : '') +
    (v.menu ? block('gastronomia', c.menuTitle, `<p>${['', ...c.categories.map(x => x.name)].map(n => `<button class="btn btn-sm btn-ghost" data-cat="${e(n)}" aria-pressed="${!n}">${e(n || 'Todo')}</button>`).join(' ')}</p>` + cards(c.dishes, d => `<article class="card" data-c="${e(d.category)}">${img(d.image, d.name)}<h3>${e(d.name)} <span class="price">${e(d.price)}</span></h3><p>${e(d.description)}</p></article>`, 'Carta disponible próximamente.')) : '') +
    (v.sports ? block('deportes', c.sports.title, story(c.sports), true) : '') +
    (v.events ? block('eventos', 'Eventos deportivos', cards(c.events.sort((a, b) => a.date.localeCompare(b.date)), x => `<article class="card">${img(x.image, x.title)}<time>${e(x.date)}</time><h3>${e(x.title)}</h3><p>${e(x.description)}</p></article>`, 'Calendario disponible próximamente.')) : '') +
    (v.gallery ? block('galeria', 'Galería', cards(c.gallery.filter(g => g.image), g => `<button class="shot">${img(g.image, g.caption)}<span>${e(g.caption)}</span></button>`, 'Fotografías próximamente.')) : '') +
    (v.contact ? block('contacto', 'Contacto', `<div class="grid"><div>${info}${i.address ? `<iframe title="Mapa" width="100%" height="280" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(i.address)}&output=embed"></iframe>` : ''}</div><form id="contact"><label>Nombre<input name="name" required maxlength="80"></label><label>Correo<input name="email" type="email" required maxlength="120"></label><label>Mensaje<textarea name="message" rows="5" required minlength="5" maxlength="2000"></textarea></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn">Enviar mensaje</button><p role="status"></p></form></div>`) : '');
  $('footer').innerHTML = `<div class="wrap"><strong>${e(c.brand)}</strong><p>${[...nav.children].map(a => a.outerHTML).join(' ')}</p>${info}<small>© ${new Date().getFullYear()} ${e(c.brand)}. Todos los derechos reservados.</small></div>`;
} catch { $('#main').innerHTML = '<p class="wrap section">No se pudo cargar la página. Recarga para intentarlo de nuevo.</p>'; }
document.addEventListener('click', ev => {
  const f = ev.target.closest('[data-cat]'), s = ev.target.closest('button.shot');
  if (f) {
    document.querySelectorAll('[data-c]').forEach(x => x.hidden = !!f.dataset.cat && x.dataset.c !== f.dataset.cat);
    document.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === f));
  }
  if (s) { Object.assign($('dialog img'), { src: s.querySelector('img').src, alt: s.textContent }); $('dialog').showModal(); }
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
const io = new IntersectionObserver(es => es.forEach(x => x.isIntersecting && x.target.classList.add('in')));
document.querySelectorAll('.reveal').forEach(x => io.observe(x));
