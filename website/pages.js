/* Carlink inner pages: header, FAQ, contents, form, lesson player and reveal motion. Vanilla JS, no libraries. */
{
const D = document, H = D.documentElement, page = D.getElementById('page');
const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
const qs = new URLSearchParams(location.search);
const MOTION = !qs.has('static') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (MOTION) H.classList.add('m');

/* ---------- floating header: a copy of the page's own nav ---------- */
const nav = $('[data-name="Navigation"]', page);
const topfade = D.createElement('div'); topfade.className = 'topfade'; topfade.innerHTML = '<i></i>'; topfade.setAttribute('aria-hidden', 'true');
const topbar = D.createElement('header'); topbar.className = 'topbar';
topbar.innerHTML = `<div class="topbar-in">${nav.outerHTML}</div>`;
$$('[data-node-id]', topbar).forEach(n => n.removeAttribute('data-node-id'));
D.body.prepend(topfade, topbar);
nav.style.visibility = 'hidden'; nav.setAttribute('aria-hidden', 'true');
const [tbLogo, tbTabs, tbCta] = topbar.firstElementChild.firstElementChild.children;
tbLogo.classList.add('tb-logo'); tbCta.classList.add('tb-cta'); tbTabs.firstElementChild.classList.add('tb-tabs');
[tbLogo.firstElementChild, tbTabs, ...tbCta.children].forEach((e, i) => { e.classList.add('nv'); e.style.setProperty('--nd', [.15, .25, .35, .42][i] + 's'); });
if (!$('[aria-current]', topbar) && /feature-/.test(location.pathname)) $('[data-name="Tab"]', topbar)?.setAttribute('aria-current', 'page');

/* ---------- fit the 1440 design to the viewport ---------- */
let Z = 1;
function fit() {
  const vw = H.clientWidth;
  Z = Math.min(1, vw / 1440);
  page.style.zoom = Z; topbar.style.zoom = Z;
  topbar.style.left = Math.max(0, (vw - 1440 * Z) / 2) / Z + 'px';
  topfade.style.height = 128 * Z + 'px';
  const l = tbLogo.offsetLeft + tbLogo.offsetWidth, a = tbTabs.offsetLeft, b = a + tbTabs.offsetWidth;
  topbar.style.setProperty('--dl', (a - 12 - l) + 'px');
  topbar.style.setProperty('--db', (b + 12 - tbCta.offsetLeft) + 'px');
}
fit(); addEventListener('resize', fit); addEventListener('load', fit); D.fonts?.ready.then(fit);

/* ---------- anchors ---------- */
const jump = (el, smooth = true) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 96 * Z, behavior: smooth && MOTION ? 'smooth' : 'auto' });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = D.getElementById(a.hash.slice(1)); if (!t) return;
  e.preventDefault(); history.replaceState(null, '', a.hash); jump(t);
}));
if (location.hash) addEventListener('load', () => { const t = D.getElementById(location.hash.slice(1)); if (t) jump(t, false); });

/* ---------- on this page: highlight follows the scroll, card stays in view ---------- */
const toc = $$('.p-toc', page), secs = toc.map(a => D.getElementById(a.hash.slice(1)));
const tocCard = $('[data-name="On this page"]', page);
if (tocCard) tocCard.classList.add('toc-js');
function tocSync() {
  if (!toc.length) return;
  let k = 0; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 180 * Z) k = i; });
  if (scrollY + innerHeight > H.scrollHeight - 4) k = secs.length - 1;
  toc.forEach((a, i) => a.classList.toggle('is-on', i === k));
  const box = tocCard.parentElement.getBoundingClientRect(), h = tocCard.offsetHeight * Z;
  tocCard.style.translate = `0 ${Math.max(0, Math.min(box.height - h, 96 * Z - box.top)) / Z}px`;
}

/* ---------- scroll ---------- */
const darks = $$('[data-name="Key benefits"],[data-name="Red flags"],[data-name="Footer card"]', page);
let tick = 0;
function onScroll() {
  tick = 0; const y = 60 * Z;
  const dk = darks.some(e => { const r = e.getBoundingClientRect(); return r.top < y && r.bottom > y; });
  topfade.classList.toggle('show', scrollY > 8); topfade.classList.toggle('dark', dk); topbar.classList.toggle('on-dark', dk);
  topbar.classList.toggle('compact', scrollY > 420 * Z);
  tocSync();
}
addEventListener('scroll', () => { tick ||= requestAnimationFrame(onScroll); }, { passive: true });
addEventListener('resize', onScroll); onScroll();

/* ---------- FAQ ---------- */
$$('.faq-q').forEach(q => q.addEventListener('click', () => {
  const it = q.closest('.faq-item'), open = it.classList.toggle('open');
  q.setAttribute('aria-expanded', open);
  $('img', q).src = open ? 'assets/s13-imgMinus.svg' : 'assets/s13-imgAdd.svg';
}));

/* ---------- contact form: opens the visitor's mail app with the message filled in ---------- */
const form = $('#contact-form');
if (form) {
  const msg = { company: 'Enter your company name', name: 'Enter your name', email: 'Enter a valid email', message: 'Write your message' };
  const check = f => {
    const box = f.closest('.p-box'), ok = f.value.trim() && f.checkValidity() || !f.required && f.checkValidity();
    let e = box.parentElement.querySelector('.p-err');
    box.classList.toggle('bad', !ok); f.setAttribute('aria-invalid', !ok);
    if (!ok && !e) { e = D.createElement('p'); e.className = 'p-err'; e.id = f.id + '-err'; e.textContent = msg[f.id] || 'Check this field'; box.after(e); f.setAttribute('aria-describedby', e.id); }
    if (ok && e) { e.remove(); f.removeAttribute('aria-describedby'); }
    return ok;
  };
  const fields = $$('.p-in', form);
  fields.forEach(f => f.addEventListener('input', () => { if (f.closest('.p-box').classList.contains('bad')) check(f); }));
  $$('.p-box', form).forEach(b => b.addEventListener('click', () => $('.p-in', b).focus()));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = fields.filter(f => !check(f)); if (bad.length) { bad[0].focus(); return; }
    const v = id => D.getElementById(id).value.trim();
    const body = [`Company name: ${v('company')}`, `Contact person: ${v('name')}`, `Email: ${v('email')}`, v('phone') && `Phone: ${v('phone')}`, `SMS consent: ${$('#sms').checked ? 'yes' : 'no'}`, '', v('message')].filter(x => x !== '' || true).filter(x => x !== false).join('\r\n');
    location.href = `mailto:info@carlink.pro?subject=${encodeURIComponent('Message from ' + v('company'))}&body=${encodeURIComponent(body)}`;
  });
}

/* ---------- lesson player ---------- */
const player = $('#player');
if (player) {
  const play = t => {
    let f = $('iframe', player);
    if (!f) { f = D.createElement('iframe'); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = 'Your dashboard'; player.append(f); }
    f.src = `https://www.youtube-nocookie.com/embed/${player.dataset.yt}?autoplay=1&rel=0&start=${t}`;
  };
  const key = (el, fn) => { el.addEventListener('click', fn); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } }); };
  player.setAttribute('role', 'button'); player.tabIndex = 0; player.setAttribute('aria-label', 'Play lesson');
  key(player, () => play(0));
  $$('[data-t]').forEach(c => key(c, () => { play(+c.dataset.t); jump(player); }));
  if (qs.has('play')) play(0);
}

/* ---------- reveal ---------- */
$$('[data-name="Grid"]', page).forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
if (MOTION) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); setTimeout(() => e.target.classList.remove('rv', 'in'), 1500); } }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  const add = (el, d = 0) => { el.classList.add('rv'); el.style.setProperty('--d', d + 's'); io.observe(el); };
  [...page.children].forEach((sec, si) => {
    if (sec.tagName === 'FOOTER' || sec.dataset.name === 'Spacer' || sec.dataset.name === 'Document') return;
    [...sec.children].forEach((b, i) => {
      if (/Sky gradient|Grid|Navigation/.test(b.dataset.name || '') || b.contains(nav)) return;
      const row = /^(Cards|Steps|Feature cards|Articles|Video cards|Row \d|Chapters)$/.test(b.dataset.name || '') ? [...b.children] : [b];
      row.forEach((c, k) => add(c, (si === 0 ? .15 + i * .08 : 0) + k * .07));
    });
  });
}
}
