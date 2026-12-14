const $ = s => document.querySelector(s);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const img = (src, alt) => src ? `<img src="${e(src)}" alt="${e(alt)}" loading="lazy">` : '';
const toggle = $('#toggle'), nav = $('#links');
const menu = open => { nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
toggle.onclick = () => menu(!nav.classList.contains('open'));
nav.onclick = () => menu(false);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const loaded = new Promise(done => {
  if (calm) return done();
  const start = performance.now(), words = ['Comer', 'Vivir', 'Celebrar'];
  const tick = now => {
    const t = Math.max(0, now - start), n = Math.min(100, Math.floor(t / 27));
    $('#count').textContent = String(n).padStart(3, '0');
    $('#bar').style.transform = `scaleX(${n / 100})`;
    const w = words[Math.min(2, Math.floor(t / 900))];
    if ($('#word').textContent !== w) $('#word').replaceWith(Object.assign(document.createElement('em'), { id: 'word', textContent: w }));
    n < 100 ? requestAnimationFrame(tick) : setTimeout(done, 400);
  };
  requestAnimationFrame(tick);
});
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
  const column = n => `<div>${photos.filter((_, k) => k % 2 === n).map(g => `<button class="shot" aria-label="Ampliar ${e(g.caption)}">${img(g.image, g.caption)}<span>${e(g.caption)}</span></button>`).join('')}</div>`;
  const social = ['instagram', 'facebook'].filter(k => i[k]).map(k => `<a class="btn" href="${e(i[k])}" target="_blank" rel="noopener">${k}</a>`).join(' ');
  $('#main').innerHTML =
    `<section id="inicio" class="full">${h.video ? video(h.video) : h.image ? `<img class="cover" src="${e(h.image)}" alt="">` : ''}<div class="shade"></div><div><small class="blur">${e(h.eyebrow)}</small><h1 class="name">${e(h.title)}</h1>${words.length ? `<p class="role blur"><em id="role">${e(words[0])}</em> en un solo lugar.</p>` : ''}<p class="blur">${e(h.text)}</p><div class="actions blur">${link(h.button, h.link, 'solid')}${link(h.button2, h.link2, '')}</div></div><span class="scroll"></span></section>` +
    (v.about ? story('nosotros', 'Nuestra casa', c.about) : '') +
    (v.menu ? sec('gastronomia', head('Carta', c.menuTitle) + `<div class="actions" style="justify-content:start">${['', ...c.categories.map(x => x.name)].map(n => `<button class="btn" data-cat="${e(n)}" aria-pressed="${!n}">${e(n || 'Todo')}</button>`).join('')}</div><div class="bento">${c.dishes.map(d => `<article class="dish" data-c="${e(d.category)}">${img(d.image, d.name)}<div><h3>${e(d.name)}</h3><p>${e(d.description)}</p><strong>${e(d.price)}</strong></div></article>`).join('')}</div>${c.dishes.length ? '' : '<p>Carta disponible próximamente.</p>'}`) : '') +
    (v.sports ? story('deportes', 'En vivo', c.sports) : '') +
    (v.events ? sec('eventos', head('Calendario', 'Eventos deportivos') + (c.events.sort((a, b) => a.date.localeCompare(b.date)).map(x => `<article class="entry">${img(x.image, x.title)}<div><h3>${e(x.title)}</h3><p>${e(x.description)}</p></div><time>${e(x.date)}</time></article>`).join('') || '<p>Calendario disponible próximamente.</p>')) : '') +
    (v.gallery ? `<section id="galeria" class="play"><div class="center"><div><small>Galería</small><h2>Vive el ambiente</h2><p>${photos.length ? 'Toca una fotografía para ampliarla.' : 'Fotografías próximamente.'}</p></div></div>${photos.length ? `<div class="cols">${column(0)}${column(1)}</div>` : ''}</section>` : '') +
    `<footer class="end">${video(h.video)}<div class="shade"></div><div class="marquee" aria-hidden="true">${`<span>${e(c.brand)} •&nbsp;</span>`.repeat(10)}</div><div class="sec">` +
    (v.contact ? `<div id="contacto" class="two"><div>${head('Contacto', 'Visítanos')}<p class="pre">${[i.address, i.hours, i.phone, i.email].filter(Boolean).map(e).join('\n') || 'Información disponible próximamente.'}</p>${i.address ? `<iframe title="Mapa" width="100%" height="260" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(i.address)}&output=embed"></iframe>` : ''}</div><form id="contact"><label>Nombre<input name="name" required maxlength="80"></label><label>Correo<input name="email" type="email" required maxlength="120"></label><label>Mensaje<textarea name="message" rows="4" required minlength="5" maxlength="2000"></textarea></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn solid">Enviar mensaje</button><p role="status"></p></form></div>` : '') +
    `<p class="actions">${social}</p><p class="actions">${[...nav.children].map(a => a.outerHTML).join(' ')}</p><small>© ${new Date().getFullYear()} ${e(c.brand)}. Todos los derechos reservados.</small></div></footer>`;
  let k = 0;
  if (!calm && words.length) setInterval(() => { const old = $('#role'); old.replaceWith(Object.assign(document.createElement('em'), { id: 'role', textContent: words[++k % words.length] })); }, 2000);
  document.querySelectorAll('video[data-src]').forEach(el => {
    const src = el.dataset.src;
    if (src.includes('.m3u8') && window.Hls?.isSupported()) { const hls = new Hls(); hls.loadSource(src); hls.attachMedia(el); }
    else el.src = src;
  });
} catch { $('#main').innerHTML = '<p class="sec" style="padding-top:120px">No se pudo cargar la página. Recarga para intentarlo de nuevo.</p>'; }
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
addEventListener('keydown', ev => { if (ev.key === 'Escape') menu(false); });
addEventListener('click', ev => { if (!ev.target.closest('header')) menu(false); if (ev.target === $('dialog')) $('dialog').close(); });
const onScroll = () => {
  $('#progress').style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
  $('#top').classList.toggle('on', scrollY > innerHeight);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();
document.querySelectorAll('#links a, #tabs a').forEach(a => a.hidden = !document.getElementById(a.hash.slice(1)));
const spy = new IntersectionObserver(list => list.forEach(x => {
  if (x.isIntersecting) document.querySelectorAll('#links a, #tabs a').forEach(a => a.hash === '#' + x.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}), { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('section[id], #contacto').forEach(x => spy.observe(x));
await loaded;
$('#loader').remove();
if (window.gsap && window.ScrollTrigger && !calm) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.name', { opacity: 0, y: 50, duration: 1.2 }, .1)
    .from('.blur', { opacity: 0, y: 20, filter: 'blur(10px)', duration: 1, stagger: .1 }, .3);
  gsap.utils.toArray('.up').forEach(el => gsap.from(el, { opacity: 0, y: 30, duration: 1, scrollTrigger: { trigger: el, start: 'top 85%', once: true } }));
  if ($('.marquee')) gsap.to('.marquee', { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
  if ($('.cols')) {
    ScrollTrigger.create({ trigger: '.play', start: 'top top', end: 'bottom bottom', pin: '.center', pinSpacing: false });
    gsap.utils.toArray('.cols > div').forEach((col, n) => gsap.fromTo(col, { y: n ? 250 : 80 }, { y: n ? -200 : -80, ease: 'none', scrollTrigger: { trigger: '.play', start: 'top top', end: 'bottom top', scrub: true } }));
  }
}
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
