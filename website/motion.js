/* Carlink Home — interactions & motion. Vanilla JS, no libraries. */
{
const D = document, H = D.documentElement;
const qs = new URLSearchParams(location.search);
const STATIC = qs.has('static');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOTION = !STATIC && !RM;
const $ = (s, r = D) => r.querySelector(s);
const $$ = (s, r = D) => [...r.querySelectorAll(s)];
const N = id => D.querySelector(`[data-node-id="${id}"]`);
const page = $('#page');
if (MOTION) H.classList.add('m');

/* ---------------- fit 1440 design to viewport ---------------- */
let Z = 1;
function fit() {
  Z = Math.min(1, innerWidth / 1440);
  page.style.zoom = Z;
  const tb = $('.topbar');
  if (tb) { tb.style.zoom = Z; tb.style.left = Math.max(0, (innerWidth - 1440 * Z) / 2) / Z + 'px'; }
}
fit(); addEventListener('resize', fit);

/* ---------------- helpers ---------------- */
function splitWords(el) {
  if (!el || el.dataset.split) return el;
  el.dataset.split = 1;
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(ch => {
      if (ch.nodeType === 3) {
        const parts = ch.textContent.split(/(\s+)/);
        if (!ch.textContent.trim()) return;
        const frag = D.createDocumentFragment();
        parts.forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(D.createTextNode(' ')); return; }
          const w = D.createElement('span'); w.className = 'w';
          const wi = D.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--i', i++); wi.textContent = p;
          w.appendChild(wi); frag.appendChild(w);
        });
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
    });
  };
  walk(el);
  el.classList.add('split');
  return el;
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); e.target.dispatchEvent(new Event('reveal')); }
}), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
function rv(el, kind = '', delay = 0) {
  if (!el) return;
  if (kind) el.dataset.rv = kind; else el.setAttribute('data-rv', '');
  if (/(^|\s)transform-\[/.test(el.className)) el.classList.add('rv-t'); // keep the element's own transform
  el.style.setProperty('--d', delay + 's');
  io.observe(el);
}
function head(el, delay = 0) { if (!el) return; splitWords(el); el.style.setProperty('--d', delay + 's'); io.observe(el); }
function scrollToId(id) {
  const t = D.getElementById(id); if (!t) return;
  const y = t.getBoundingClientRect().top + scrollY - 90 * Z;
  scrollTo({ top: y, behavior: MOTION ? 'smooth' : 'auto' });
}
function makeBtn(el, onClick, label) {
  if (!el) return;
  el.dataset.btn = 1; el.setAttribute('role', 'button'); el.tabIndex = 0;
  if (label) el.setAttribute('aria-label', label);
  el.addEventListener('click', onClick);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(e); } });
}
const textOf = el => el.textContent.replace(/\s+/g, ' ').trim();
const go = id => () => scrollToId(id);
// Sign in → the Carlink web app (CRM prototype). Same Vercel project: the app lives at the site root, the landing under /website/.
const APP_URL = /(^|\.)carlink-mu\.vercel\.app$|^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '/#home' : 'https://carlink-mu.vercel.app/#home';
const openApp = () => { location.href = APP_URL; };
// inner pages of the website
const FEATURE_PAGES = { 'Lead Management': 'lead-management', 'Dispatch': 'dispatch', 'Pricing Automation': 'pricing-automation', 'Invoicing': 'invoicing', 'Reports': 'reports', 'Account Security': 'account-security', 'Carlink Loadboard': 'loadboard', 'Customer Portal': 'customer-portal' };
const openPage = f => () => { location.href = f + '.html'; };
const openFeature = t => openPage('feature-' + FEATURE_PAGES[t]);

/* ---------------- buttons & links ---------------- */
const btnMap = { 'Book a demo': go('cta2'), 'See it in 15 minutes': go('cta2'), 'See pricing': go('pricing'), 'Sign in': openApp };
$$('[data-name="Button - Liquid Glass - Text"],[data-name="Button · Book a demo"]').forEach(b => {
  const t = textOf(b); if (btnMap[t]) makeBtn(b, t === 'Book a demo' && b.closest('#cta2') ? openPage('contact') : btnMap[t]);
});

/* ---------------- nav: tabs with sliding indicator + scroll-spy ---------------- */
const navMap = { Features: 'problem', Product: 'modules', Integrations: 'integr', Pricing: 'pricing', Blog: 'footer', Contact: 'faq' };
function wireTabs(root) {
  const bar = $('[data-node-id="11:19869"]', root) || root.querySelector('.rounded-\\[20px\\].bg-\\[\\#00000066\\]');
  if (!bar) return null;
  bar.classList.add('tabs');
  // tabs follow the page's own section order, so the highlight only ever moves forward as you scroll
  const byText = t => [...bar.children].find(x => textOf(x) === t);
  const intg = byText('Integrations'), prod = byText('Product');
  if (intg && prod && prod.compareDocumentPosition(intg) & Node.DOCUMENT_POSITION_FOLLOWING) bar.insertBefore(intg, prod);
  const tabs = [...bar.children];
  const ind = D.createElement('div'); ind.className = 'tab-ind'; bar.prepend(ind);
  tabs.forEach(t => {
    t.classList.add('tab');
    t.classList.remove('bg-white'); t.style.background = 'transparent'; t.style.filter = 'none';
    t.style.paddingLeft = t.style.paddingRight = '28px';
    const label = textOf(t);
    makeBtn(t, label === 'Blog' ? openPage('blog') : label === 'Contact' ? openPage('contact') : go(navMap[label]));
    t.addEventListener('mouseenter', () => place(t));
    t.addEventListener('focus', () => place(t));
  });
  bar.addEventListener('mouseleave', () => place(active));
  let active = tabs[0];
  function place(t) { ind.style.left = t.offsetLeft + 'px'; ind.style.width = t.offsetWidth + 'px'; }
  function setActive(label) {
    const t = tabs.find(x => textOf(x) === label) || tabs[0];
    active = t; tabs.forEach(x => x.classList.toggle('is-on', x === t));
    tabs.forEach(x => $$('[class*="text-"]', x).forEach(n => { n.style.color = x === t ? '#343539' : '#fff'; n.style.fontWeight = x === t ? 600 : 400; }));
    place(t);
  }
  setActive('Features');
  return setActive;
}
const navSec = $('#nav');
const navInner = navSec.firstElementChild;
// sticky clone
const topbar = D.createElement('div'); topbar.className = 'topbar';
topbar.innerHTML = `<div class="topbar-in">${navInner.outerHTML}</div>`;
D.body.appendChild(topbar);
$$('[data-node-id]', topbar).forEach(n => n.removeAttribute('data-node-id')); // keep ids unique
const tb = topbar.querySelector('.topbar-in > div');
tb.querySelector('.bg-\\[\\#00000066\\]')?.setAttribute('data-node-id', '11:19869');
const setA = wireTabs(navSec), setB = wireTabs(topbar);
$$('[data-name="Button - Liquid Glass - Text"]', topbar).forEach(b => { const t = textOf(b); if (btnMap[t]) makeBtn(b, btnMap[t]); });
// logo click → top
[navInner.firstElementChild, tb.firstElementChild].forEach(l => makeBtn(l, () => scrollTo({ top: 0, behavior: MOTION ? 'smooth' : 'auto' }), 'Carlink home'));
// the floating header IS the clone from the first pixel; the in-page nav only keeps the layout
navSec.style.visibility = 'hidden';
const tbLogo = tb.children[0], tbTabs = tb.children[1], tbCta = tb.children[2];
tbLogo.classList.add('tb-logo'); tbCta.classList.add('tb-cta');
if (MOTION) topbar.classList.add('pre');
// Apple-style progressive blur behind the header (4 stacked blur layers, each faded out lower)
const topfade = D.createElement('div'); topfade.className = 'topfade'; topfade.setAttribute('aria-hidden', 'true');
topfade.innerHTML = '<i></i><i></i><i></i><i></i>';
D.body.insertBefore(topfade, topbar);
// compact header: logo and CTAs glide in to 12px from the tab bar once the hero is behind us
function measureCompact() {
  const lRight = tbLogo.offsetLeft + tbLogo.offsetWidth, tL = tbTabs.offsetLeft, tR = tL + tbTabs.offsetWidth;
  topbar.style.setProperty('--dl', (tL - 12 - lRight) + 'px');
  topbar.style.setProperty('--db', (tR + 12 - tbCta.offsetLeft) + 'px');
}
measureCompact(); addEventListener('load', measureCompact); D.fonts && D.fonts.ready.then(measureCompact);
const darkUnder = () => ['solution', 'workflow', 'footer'].some(id => {
  const e = id === 'footer' ? N('136:658') : D.getElementById(id); if (!e) return false;
  const r = e.getBoundingClientRect(), y = 60 * Z; return r.top < y && r.bottom > y;
});
fit();
const spy = [['problem', 'Features'], ['solution', 'Features'], ['integr', 'Integrations'], ['cta1', 'Integrations'], ['loadb', 'Integrations'],
  ['workflow', 'Product'], ['modules', 'Product'], ['pricing', 'Pricing'], ['faq', 'Contact'], ['cta2', 'Contact'], ['footer', 'Contact']];

/* ---------------- hero intro ---------------- */
const heroText = $('#herotext');
const avatars = $$('[data-name="Avatar"]', heroText);
avatars.forEach((a, i) => { a.classList.add('av'); a.style.setProperty('--i', i); });
const heroH = N('11:19787'), heroP = N('11:19801'), heroBtns = N('11:19802'), heroChecks = N('11:19823'), heroSat = N('11:19772');
const visual = $('.hero-visual');
const glow = D.createElement('div'); glow.className = 'hero-glow'; visual.prepend(glow);
if (MOTION) {
  splitWords(heroH); heroH.style.setProperty('--d', '.25s');
  [[heroSat, .55], [heroP, .75], [heroBtns, .9]].forEach(([el, d]) => { el.dataset.rv = ''; el.style.setProperty('--d', d + 's'); });
  [...heroChecks.children].forEach((c, i) => { c.dataset.rv = 'pop'; c.style.setProperty('--d', (1.05 + i * .12) + 's'); });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    H.classList.add('hero-in');
    [heroH, heroSat, heroP, heroBtns, ...heroChecks.children].forEach(e => e.classList.add('in'));
    topbar.classList.remove('pre');
    setTimeout(() => { H.classList.add('hero-done'); sy = scrollY / Z; renderStage(sy); }, 2400);
  }));
}

/* ---------------- logos marquee ---------------- */
const logos = $('#logos');
const lrow = N('21:21490');
const pageLeft = () => page.getBoundingClientRect().left;
if (lrow) {
  const items = [...lrow.children];
  items.forEach(it => {
    it.classList.add('logo-item');
    // logos that are plain images (not grey masks) get the same flat grey treatment as the rest
    if (!it.querySelector('[style*="mask-image"]')) {
      const img = it.querySelector('img');
      if (img) {
        const tint = D.createElement('div');
        tint.className = 'absolute inset-0 bg-[#a7a9ac]';
        tint.style.cssText = `-webkit-mask:url(${img.getAttribute('src')}) center/contain no-repeat;mask:url(${img.getAttribute('src')}) center/contain no-repeat`;
        img.style.opacity = 0; it.appendChild(tint);
      }
    }
  });
  const left0 = (lrow.firstElementChild.getBoundingClientRect().left - pageLeft()) / Z;
  items.forEach(it => { const c = it.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('[data-node-id]', c).forEach(n => n.removeAttribute('data-node-id')); c.removeAttribute('data-node-id'); lrow.appendChild(c); });
  const wrap = D.createElement('div'); wrap.className = 'mq-wrap' + (MOTION ? ' edge-fade' : ''); wrap.style.cssText = 'width:1440px;margin-left:286px;overflow:hidden;align-self:flex-start';
  lrow.parentNode.insertBefore(wrap, lrow); wrap.appendChild(lrow);
  lrow.classList.add('mq'); lrow.style.paddingRight = '89px'; lrow.style.marginLeft = left0 + 'px';
  const setShift = () => lrow.style.setProperty('--shift', -(lrow.scrollWidth / 2) + 'px');
  setShift(); addEventListener('load', setShift);
  lrow.style.setProperty('--dur', '38s');
}
// count-up $48.9M+
function countUp(el, to, fmt, dur = 1600) {
  if (!el) return;
  if (!MOTION) return;
  const t0 = performance.now();
  const tick = t => { const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const logoLine = $('#logos p span');
if (logoLine && MOTION) {
  const orig = logoLine.textContent;
  const m = orig.match(/\$([\d.]+)M\+/);
  if (m) {
    const [pre, post] = orig.split(m[0]);
    logoLine.innerHTML = '';
    logoLine.append(pre); const num = D.createElement('span'); num.textContent = m[0]; num.style.cssText = 'display:inline-block;min-width:5.2ch;text-align:center'; logoLine.append(num, post);
    const p = logoLine.parentElement; p.dataset.rv = ''; io.observe(p);
    p.addEventListener('reveal', () => countUp(num, +m[1], v => '$' + v.toFixed(1) + 'M+', 1800), { once: true });
  }
}

/* ---------------- testimonials ---------------- */
const testi = $('#testi');
N('22:21652')?.remove(); // static cursor illustration from the mock
$$('[data-name="Review Card"]', testi).forEach(c => { c.classList.add('tcard'); c.style.boxShadow = 'none'; });
[['22:21641', 64, false], ['22:21646', 72, true]].forEach(([id, dur, rev]) => {
  const row = N(id); if (!row) return;
  const left0 = (row.firstElementChild.getBoundingClientRect().left - pageLeft()) / Z;
  const cards = [...row.children];
  cards.forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); $$('[data-node-id]', k).forEach(n => n.removeAttribute('data-node-id')); k.removeAttribute('data-node-id'); row.appendChild(k); });
  row.classList.add('mq'); if (rev) row.classList.add('rev');
  row.style.paddingRight = '16px';
  const wrap = D.createElement('div'); wrap.className = 'mq-wrap' + (MOTION ? ' edge-fade' : ''); wrap.style.cssText = 'width:1440px;margin-left:-104px;overflow:hidden;padding:12px 0 24px;margin-top:-12px;margin-bottom:-24px;align-self:flex-start;flex-shrink:0';
  row.parentNode.insertBefore(wrap, row); wrap.appendChild(row);
  row.style.width = 'max-content'; row.style.marginLeft = left0 + 'px';
  const set = () => row.style.setProperty('--shift', -(row.scrollWidth / 2) + 'px'); set(); addEventListener('load', set);
  row.style.setProperty('--dur', dur + 's');
});
// testimonial header
rv(N('22:21887'), 'pop'); head(N('22:21638'), .1); rv(N('22:21639'), '', .3);
rv(N('22:21640'), 'zoom', .2);

/* ---------------- generic section headers ---------------- */
function headerOf(sec) {
  const badge = $('[data-name="Badge"],[data-name="Label"]', sec) || null;
  return badge;
}
// Problem
const prob = $('#problem');
rv(N('22:22121'), 'pop');
head(N('22:22241'), .05); rv(N('22:22242'), '', .3);
$$('[data-name^="Background+Border"]', prob).forEach((c, i) => {
  rv(c, 'zoom', .1 + i * .12);
  if (i > 0) { c.classList.add('card-hover'); const ic = c.firstElementChild; ic && ic.classList.add('ico-wig'); }
});
// dark control card micro-motion
N('I22:22128;3022:51001')?.firstElementChild?.classList.add('spin');
N('I22:22128;3022:51006')?.firstElementChild?.classList.add('knob');
N('I22:22128;3022:51030')?.classList.add('glowpulse');
N('I22:22128;3022:51012')?.classList.add('blink');
const dark = N('22:22127');
if (dark) {
  const sp = D.createElement('div'); sp.className = 'spot'; dark.appendChild(sp);
  dark.addEventListener('pointermove', e => { const r = dark.getBoundingClientRect(); sp.style.setProperty('--mx', (e.clientX - r.left) / Z + 'px'); sp.style.setProperty('--my', (e.clientY - r.top) / Z + 'px'); sp.classList.add('on'); });
  dark.addEventListener('pointerleave', () => sp.classList.remove('on'));
  tilt(dark, 6);
}
function tilt(el, max = 8) {
  if (!MOTION) return;
  el.classList.add('tilt');
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.transform = `perspective(900px) rotateX(${-y * max}deg) rotateY(${x * max}deg)`; });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}

/* ---------------- Solution (dark) ---------------- */
const sol = $('#solution');
rv(N('35:24335'), 'pop'); head(N('35:24540'), .05); rv(N('35:24541'), '', .3);
const quads = [['35:24347', '40px', '40px'], ['35:24359', '-40px', '40px'], ['35:24370', '40px', '-40px'], ['35:24382', '-40px', '-40px']];
quads.forEach(([id, x, y], i) => { const q = N(id); if (!q) return; q.classList.add('quad'); q.style.setProperty('--qx', x); q.style.setProperty('--qy', y); q.style.setProperty('--d', (.35 + i * .12) + 's'); io.observe(q); });
const core = N('35:24390');
if (core) {
  const host = core.parentElement; host.classList.add('ring-host');
  core.classList.add('core'); io.observe(core); io.observe(host);
  const cr = core.getBoundingClientRect();
  ['', 'r2'].forEach(k => { const r = D.createElement('div'); r.className = 'ring-pulse ' + k; r.style.left = (core.offsetLeft + core.offsetWidth / 2) + 'px'; r.style.top = (core.offsetTop + core.offsetHeight / 2) + 'px'; host.appendChild(r); });
}
spotlight(sol);
function spotlight(sec) {
  if (!sec || !MOTION) return;
  const sp = D.createElement('div'); sp.className = 'spot'; sp.style.zIndex = 2; sec.appendChild(sp);
  sec.addEventListener('pointermove', e => { const r = sec.getBoundingClientRect(); sp.style.setProperty('--mx', (e.clientX - r.left) / Z + 'px'); sp.style.setProperty('--my', (e.clientY - r.top) / Z + 'px'); sp.classList.add('on'); });
  sec.addEventListener('pointerleave', () => sp.classList.remove('on'));
}

/* ---------------- Integrations ---------------- */
rv(N('47:2'), 'pop'); head(N('47:10'), .05);
const checks = N('47:11'); checks && [...checks.children].forEach((c, i) => rv(c, 'pop', .35 + i * .1));
const bento = N('79:2'); bento && [...bento.children].forEach((c, i) => rv(c, 'zoom', .1 + i * .1));
function addPackets(line, opts = {}) {
  if (!line) return;
  line.style.overflow = 'visible';
  for (let k = 0; k < (opts.n || 1); k++) {
    const p = D.createElement('div'); p.className = 'packet ' + (opts.back ? 'back ' : '') + (opts.cls || '');
    p.style.setProperty('--pd', (opts.dur || 2.6) + 's'); p.style.setProperty('--pdl', ((opts.delay || 0) + k * (opts.dur || 2.6) / (opts.n || 1)) + 's');
    line.appendChild(p);
  }
}
addPackets(N('113:684'), { dur: 2.4 });
addPackets(N('113:687'), { dur: 2.4, back: true, delay: 1.2 });
['113:685', '113:686', '113:688', '113:689'].forEach((id, i) => { const e = N(id); if (e) { e.classList.add('ep'); e.style.animationDelay = (i * .3) + 's'; } });
const ic = N('79:48'); if (ic) ic.firstElementChild.classList.add('breath');
// integration logos stay still (no float / hover motion)
$$('[data-name="Stream"]', $('#integr')).forEach((s, i) => addPackets(s, { dur: 3.2, delay: i * .4, back: i % 2 === 1 }));

/* ---------------- CTA · Book a demo (blue) ---------------- */
const cta1 = N('102:701');
if (cta1) {
  rv(cta1, 'zoom');
  head(N('102:724'), .25);
  rv(N('102:726'), '', .55); rv(N('102:729'), '', .7);
  N('102:704')?.firstElementChild.classList.add('ringspin');
  const r2 = N('102:705'); r2?.firstElementChild.classList.add('ringspin', 'rev');
  N('102:710')?.firstElementChild.classList.add('breath');
  addPackets(N('102:707'), { cls: 'white', dur: 2.2 });
  addPackets(N('102:709'), { cls: 'white', dur: 2.2, back: true, delay: 1.1 });
  ['102:721', '102:722'].forEach(id => N(id)?.classList.add('ep'));
  const sh = D.createElement('div'); sh.className = 'sheen'; cta1.appendChild(sh);
  cta1.addEventListener('pointermove', e => { const r = cta1.getBoundingClientRect(); sh.style.setProperty('--mx', (e.clientX - r.left) / Z + 'px'); sh.style.setProperty('--my', (e.clientY - r.top) / Z + 'px'); sh.classList.add('on'); });
  cta1.addEventListener('pointerleave', () => sh.classList.remove('on'));
}

/* ---------------- Load boards ---------------- */
const lb = $('#loadb');
rv(N('105:905'), 'pop'); head($('[data-node-id="105:904"] > :nth-child(2)'), .05); rv($('[data-node-id="105:904"] > :nth-child(3)'), '', .3);
const lbCards = lb.firstElementChild.lastElementChild;
if (lbCards) [...lbCards.children].forEach((c, i) => {
  rv(c, 'zoom', .15 + i * .14); c.classList.add('card-hover');
  if (i === 2) { const s = D.createElement('div'); s.className = 'shim'; c.appendChild(s); }
});

/* ---------------- Workflow ---------------- */
const wf = $('#workflow');
head(N('105:1035'), 0); rv(N('105:1036'), '', .3);
const tl = N('105:1038');
let tlProgress = () => {};
if (tl) {
  const img = tl.firstElementChild; img.classList.add('tl-clip');
  const comet = D.createElement('div'); comet.className = 'tl-comet'; tl.appendChild(comet);
  const steps = [...N('105:1051').children];
  steps.forEach((s, i) => { s.classList.add('step'); const v = s.firstElementChild; v.classList.add('step-vis'); v.style.overflow = 'hidden'; s.style.setProperty('--fd', i * .6 + 's'); $('img', v)?.style.setProperty('--fd', i * .7 + 's'); });
  tlProgress = () => {
    const r = tl.getBoundingClientRect();
    const vh = innerHeight;
    // 0 when timeline enters lower 85% of screen, 1 when it reaches 35%
    let p = (vh * .85 - r.top) / (vh * .5);
    p = Math.max(0, Math.min(1, p));
    if (!MOTION) p = 1;
    img.style.clipPath = `inset(-20px ${(1 - p) * 100}% -20px 0)`;
    comet.style.left = `calc(${p * 100}% - 120px)`;
    comet.style.opacity = p > 0 && p < 1 ? 1 : 0;
    steps.forEach((s, i) => { if (p >= (i + .5) / steps.length - .02) s.classList.add('in'); });
  };
}
const wfCta = N('105:1077'); rv(wfCta, '', .1);
spotlight(wf);

/* ---------------- Modules ---------------- */
head(N('116:670'), 0); rv(N('116:671'), '', .3);
['116:674', '116:687'].forEach((id, i) => {
  const c = N(id); if (!c) return; rv(c, 'zoom', .1 + i * .15); c.classList.add('mod-card'); makeBtn(c, openFeature(i ? 'Pricing Automation' : 'Reports'), i ? 'Pricing Automation' : 'Reports');
  c.lastElementChild.classList.add('mod-shot');
  $('[data-name="ArrowRight"]', c)?.classList.add('mod-arrow');
  $('[data-name="Icon tile"]', c)?.classList.add('ico-wig');
});
const mlist = N('116:700');
mlist && [...mlist.children].forEach((r, i) => {
  rv(r, 'left', .1 + i * .08); r.classList.add('mod-row');
  const f = (r.dataset.name || '').replace('Row · ', ''); if (FEATURE_PAGES[f]) makeBtn(r, openFeature(f), f);
  $('[data-name="ArrowRight"]', r)?.classList.add('mod-arrow');
  $('[data-name="Icon tile"]', r)?.classList.add('ico-wig');
});

// arrows: a brand-blue copy of the same icon fades in on hover (masked, so it is the exact glyph)
$$('.mod-arrow').forEach(a => { const i = $('img', a); if (i) a.style.setProperty('--ar', `url(${i.getAttribute('src')})`); });
$$('.mod-card [data-name="Icon tile"], .mod-row [data-name="Icon tile"]').forEach(t => t.classList.remove('ico-wig'));

/* ---------------- Pricing (working calculator) ---------------- */
const pr = $('#pricing');
rv(N('119:682'), 'pop'); head($('[data-node-id="119:681"] > :nth-child(2)'), .05); rv($('[data-node-id="119:681"] > :nth-child(3)'), '', .3);
rv(N('119:686'), 'pop', .4);
const plans = N('119:693');
plans && [...plans.children].forEach((p, i) => rv(p, 'zoom', .15 + i * .12));
rv(N('119:766'), '', .3);
const PRICES = [{ name: 'Main Cabin', a: 69, m: 89, min: 1, max: 10 }, { name: 'Business Class', a: 59, m: 79, min: 11, max: 20 }, { name: 'First Class', a: 49, m: 69, min: 21, max: 999 }];
const LICENCE = 250;
let annual = true, team = 5;
const bill = N('119:686');
const annualEl = N('119:687'), monthlyEl = N('119:691');
const pBig = ['119:699', null, null], pOld = ['119:701', null, null];
// find the big price / strike nodes in each plan card by text
const planCards = plans ? [...plans.children] : [];
const flatPlans = planCards.flatMap(c => c.matches('[data-name^="Plan"]') ? [c] : $$('[data-name^="Plan"]', c));
const priceEls = flatPlans.map(c => { const row = $('[data-name="Price row"]', c); return row ? [...row.children] : []; });
// business class card gets the glow
const biz = flatPlans.find(c => /BUSINESS/.test(c.dataset.name)); biz && MOTION && biz.classList.add('popular');
flatPlans.forEach(c => c.classList.add('plan-hit'));
if (bill) {
  bill.classList.add('bill');
  const ind = D.createElement('div'); ind.className = 'bill-ind'; bill.prepend(ind);
  const save = N('119:689');
  const setInd = () => { const t = annual ? annualEl : monthlyEl; ind.style.left = t.offsetLeft + 'px'; ind.style.width = t.offsetWidth + 'px'; };
  const setLabels = () => {
    const a = N('119:688'), m = N('119:692');
    a.style.fontWeight = annual ? 600 : 500; a.style.color = annual ? '#2c2d2e' : '#6b6e73';
    m.style.fontWeight = annual ? 500 : 600; m.style.color = annual ? '#6b6e73' : '#2c2d2e';
  };
  makeBtn(annualEl, () => { annual = true; update(true); setInd(); setLabels(); }); annualEl.setAttribute('aria-pressed', 'true');
  makeBtn(monthlyEl, () => { annual = false; update(true); setInd(); setLabels(); });
  monthlyEl.style.paddingLeft = monthlyEl.style.paddingRight = '20px';
  requestAnimationFrame(setInd); addEventListener('load', setInd);
  annualEl.dataset.btn = monthlyEl.dataset.btn = '';
}
const stepMinus = N('119:770'), stepPlus = N('119:775'), teamEl = N('119:773');
const lineName = N('119:779'), lineAmt = N('119:780'), totalEl = N('119:791'), billedEl = N('119:793');
function roll(el, txt) {
  if (!el || el.textContent.trim() === txt) return;
  el.innerHTML = ''; const s = D.createElement('span'); s.className = 'roll'; s.textContent = txt; el.appendChild(s);
  if (MOTION) requestAnimationFrame(() => s.classList.add('go'));
}
function update(animate) {
  const tier = PRICES.find(t => team >= t.min && team <= t.max);
  const per = annual ? tier.a : tier.m;
  priceEls.forEach((els, i) => {
    if (!els.length) return;
    const t = PRICES[i];
    roll(els[0], '$' + (annual ? t.a : t.m));
    if (els[2]) els[2].style.visibility = annual ? 'visible' : 'hidden';
  });
  roll(teamEl, String(team));
  N('119:774').textContent = team === 1 ? 'user' : 'users';
  roll(lineName, `${team} × $${per} · ${tier.name}`);
  roll(lineAmt, '$' + (team * per).toLocaleString('en-US'));
  roll(totalEl, '$' + (team * per + LICENCE).toLocaleString('en-US'));
  billedEl.textContent = annual ? 'Billed annually' : 'Billed monthly';
  stepMinus.classList.toggle('dis', team <= 1);
  flatPlans.forEach((c, i) => c.classList.toggle('hit', PRICES[i] === tier && MOTION));
}
if (stepMinus) {
  stepMinus.classList.add('step-btn'); stepPlus.classList.add('step-btn');
  makeBtn(stepMinus, () => { if (team > 1) { team--; update(); } }, 'Remove a user');
  makeBtn(stepPlus, () => { if (team < 200) { team++; update(); } }, 'Add a user');
  stepMinus.dataset.btn = stepPlus.dataset.btn = '';
  teamEl.setAttribute('aria-live', 'polite');
}

/* ---------------- FAQ ---------------- */
rv(N('126:1396'), 'pop'); head(N('126:1355'), .05); rv(N('126:1356'), '', .25);
const talk = N('126:1358'); rv(talk, '', .35);
if (talk) { talk.classList.add('talk'); makeBtn(talk, () => { location.href = 'tel:+13072432202'; }, 'Call +1 (307) 243-2202'); N('126:1365')?.classList.add('mod-arrow'); N('126:1360')?.classList.add('ring-call'); }
const qList = N('126:1367'); rv(qList, 'zoom', .15);
const ADD = 'assets/s13-imgAdd.svg', MINUS = 'assets/s13-imgMinus.svg';
qList && [...qList.children].forEach(item => {
  const q = item.firstElementChild, a = item.children[1];
  const icon = q.lastElementChild; icon.classList.add('faq-ico');
  if (!a) return; // only questions with an answer in the design expand
  item.classList.add('faq-item', 'open');
  a.classList.add('faq-a');
  q.classList.add('faq-q'); q.setAttribute('role', 'button'); q.tabIndex = 0; q.setAttribute('aria-expanded', 'true');
  const toggle = () => {
    const open = !item.classList.contains('open');
    if (!open) { a.style.height = a.scrollHeight + 'px'; requestAnimationFrame(() => { a.style.height = '0px'; a.style.opacity = 0; a.style.marginTop = '-12px'; }); }
    else { a.style.height = a.scrollHeight + 'px'; a.style.opacity = 1; a.style.marginTop = ''; setTimeout(() => { if (item.classList.contains('open')) a.style.height = ''; }, 560); }
    item.classList.toggle('open', open); q.setAttribute('aria-expanded', open);
    $('img', icon).src = open ? MINUS : ADD;
  };
  q.addEventListener('click', toggle);
  q.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
});

/* ---------------- CTA · See your own brokerage ---------------- */
const c2 = N('130:3');
if (c2) {
  rv(c2, 'zoom'); head(N('132:692'), .2); rv(N('132:692')?.nextElementSibling?.nextElementSibling, '', .4);
  const acts = $('[data-name="Actions"]', c2); rv(acts, '', .55);
  const mock = $('[data-name="Mockup · Home"]', c2) || $('[data-name="Product panel"]', c2)?.lastElementChild;
  const panel = $('[data-name="Product panel"]', c2);
  if (mock && panel && MOTION) {
    mock.style.transition = 'translate .9s cubic-bezier(.16,1,.3,1), rotate .9s cubic-bezier(.16,1,.3,1), opacity .9s, filter .9s';
    panel.addEventListener('pointermove', e => { const r = panel.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; mock.style.translate = `${-x * 14}px ${-y * 10 - 4}px`; mock.style.rotate = `${x * -.8}deg`; });
    panel.addEventListener('pointerleave', () => { mock.style.translate = ''; mock.style.rotate = ''; });
    rv(mock, 'right', .35);
  }
}

/* ---------------- Footer ---------------- */
const ft = $('#footer');
const brand = N('136:659'); rv(brand, '', 0);
const links = N('136:700'); links && [...links.children].forEach((c, i) => rv(c, '', .1 + i * .08));
const footMap = { 'Lead Management': 'modules', 'Dispatch': 'modules', 'Pricing Automation': 'modules', 'Invoicing': 'modules', 'Reports': 'modules', 'Account Security': 'modules', 'Customer Portal': 'modules', 'Carlink Loadboard': 'loadb', 'Features': 'problem', 'Integrations': 'integr', 'Pricing': 'pricing', 'Customers': 'testi', 'Contact': 'faq' };
links && $$('p', links).forEach((p, i) => {
  const col = p.parentElement; if (p === col.firstElementChild) return; // column titles
  const t = textOf(p), group = textOf(col.firstElementChild);
  const pages = { Blog: 'blog', Contact: 'contact', Tutorials: 'tutorials', Terms: 'terms', Privacy: 'privacy-policy', DPA: 'dpa', Security: 'security' };
  const open = group === 'Platform' && FEATURE_PAGES[t] ? openFeature(t) : pages[t] ? openPage(pages[t]) : footMap[t] ? go(footMap[t]) : null;
  if (open) { p.classList.add('flink'); p.style.display = 'inline-block'; p.style.width = 'auto'; p.dataset.link = 1; p.setAttribute('role', 'link'); p.tabIndex = 0; p.addEventListener('click', open); p.addEventListener('keydown', e => { if (e.key === 'Enter') open(); }); }
});
$$('[data-name="Social"] > *', ft).forEach(s => s.classList.add('soc'));
const dotEl = $('[data-name="Status"] > :first-child', ft); dotEl?.classList.add('stat-dot');
const wm = N('136:772');
let wmProgress = () => {};
if (wm) {
  wm.classList.add('wordmark');
  wmProgress = () => {
    const r = wm.getBoundingClientRect();
    let p = (innerHeight - r.top) / (r.height + innerHeight * .25); p = Math.max(0, Math.min(1, p));
    if (!MOTION) p = 1;
    const e = 1 - Math.pow(1 - p, 3);
    wm.style.transform = `translateY(${(1 - e) * 120}px) scale(${.92 + e * .08})`;
    wm.style.opacity = .2 + e * .8;
    wm.style.filter = `blur(${(1 - e) * 8}px)`;
  };
}
rv($('[data-name="Status + social"]', ft)?.parentElement, '', .2);

/* ---------------- hero → expanding "window" stage (scroll-linked, smoothed, pinned) ---------------- */
const GROW = 820, HOLD = 420;
const heroImg = $('.hero-mockup');
let frame = heroImg;
const veil = D.createElement('div'); veil.className = 'hero-veil';
if (MOTION) {
  // wrap the dashboard in a window frame that grows; the picture inside is cropped, never stretched
  frame = D.createElement('div'); frame.className = 'hero-mockup hero-frame';
  heroImg.classList.remove('hero-mockup'); heroImg.classList.add('hm-img');
  heroImg.parentNode.insertBefore(frame, heroImg); frame.appendChild(heroImg);
  const sheen = D.createElement('div'); sheen.className = 'hf-sheen'; frame.appendChild(sheen);
  $('.hero-visual').prepend(veil);
  $('.hero-visual').style.zIndex = 5;
  $('#nav').style.zIndex = 6;
  $$('.page > .blk').forEach(b => { b.dataset.top0 = parseFloat(b.style.top); });
}
let stage = {};
function layoutStage() {
  const vw = innerWidth / Z, vh = innerHeight / Z;
  const m = Math.max(28, Math.min(64, vw * .035));
  const W = Math.min(vw - 2 * m, 1720);
  const Ht = Math.min(vh - 88 - m * .8, W * .62);
  stage = { vw, vh, W, Ht, top: 88 };
  const release = GROW + HOLD;
  const shift = Math.max(0, Math.round(release + stage.top + Ht + 150 - 1546));
  $$('.page > .blk').forEach(b => { const t = +b.dataset.top0; if (t >= 1459) b.style.top = (t + shift) + 'px'; });
  page.style.height = (12539 + shift) + 'px';
}
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // easeInOutCubic
const lerp = (a, b, t) => a + (b - a) * t;
let sy = scrollY / Z, raf = 0;
function heroTick() {
  const target = scrollY / Z;
  sy += (target - sy) * .14;                // inertia: the stage glides instead of snapping
  if (Math.abs(target - sy) < .3) sy = target;
  renderStage(sy);
  raf = Math.abs(target - sy) > .3 ? requestAnimationFrame(heroTick) : 0;
}
function heroScroll() { if (!raf) raf = requestAnimationFrame(heroTick); }
function renderStage(y) {
  if (!H.classList.contains('hero-done')) return;
  const p = ease(Math.max(0, Math.min(1, y / GROW)));
  const yy = Math.min(y, GROW + HOLD);
  const { W, Ht, top } = stage;
  // frame rect in page coordinates
  const L = lerp(100, 720 - W / 2, p), T = lerp(646, yy + top, p);
  const FW = lerp(1064, W, p), FH = lerp(714, Ht, p);
  frame.style.left = L + 'px'; frame.style.top = T + 'px';
  frame.style.width = FW + 'px'; frame.style.height = FH + 'px';
  frame.style.transform = `rotateX(${10 * (1 - p)}deg)`;
  frame.style.setProperty('--p', p);
  heroImg.style.width = FW + 'px';
  // phone bows out before the window reaches it: drifts away, shrinks, blurs and fades
  const raw = Math.max(0, Math.min(1, y / GROW));
  const q = ease(Math.min(1, raw / .42));
  phone.style.left = '1017px'; phone.style.top = '740px';
  phone.style.transformOrigin = '50% 100%';
  phone.style.transform = `translate(${q * 70}px,${q * 90 + 0}px) scale(${1 - q * .1}) rotate(${q * 4}deg)`;
  phone.style.opacity = 1 - q;
  phone.style.filter = q > 0 ? `blur(${q * 8}px)` : 'none';
  phone.style.visibility = q >= .999 ? 'hidden' : 'visible';
  // soften what is behind: copy dissolves, a calm blue veil settles in
  const ht = $('#herotext'); ht.style.opacity = 1 - p * .85; ht.style.filter = `blur(${p * 6}px)`;
  veil.style.top = yy + 'px'; veil.style.height = stage.vh + 'px'; veil.style.opacity = p;
  fadeEl.style.opacity = 1 - p; gridEl.style.opacity = 1 - p * .6; glow.style.opacity = 1 - p;
  if (p > .01) { heroImg.style.translate = 'none'; phone.style.translate = 'none'; }
}
const fadeEl = $('.hero-fade'), gridEl = $('.hero-grid');
if (MOTION) { layoutStage(); addEventListener('resize', () => { layoutStage(); renderStage(scrollY / Z); }); }

/* ---------------- scroll loop ---------------- */
const prog = D.createElement('div'); prog.className = 'progress'; D.body.appendChild(prog);
const mock = heroImg, phone = $('.hero-phone');
let ticking = false;
function onScroll() {
  ticking = false;
  const y = scrollY / Z;
  const max = D.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  topfade.style.height = (128 * Z) + 'px';
  topfade.classList.toggle('show', y > 8);
  const dk = darkUnder(); topfade.classList.toggle('dark', dk); topbar.classList.toggle('on-dark', dk);
  const heroEnd = MOTION ? GROW + HOLD + 240 : 1100;
  topbar.classList.toggle('compact', y > heroEnd);
  // hero: mockup grows until it fills the whole screen, holds, then scrolls away
  if (MOTION) heroScroll();
  // scroll-spy
  let cur = 'Features';
  spy.forEach(([id, label]) => { const s = D.getElementById(id); if (s && s.getBoundingClientRect().top < innerHeight * .45) cur = label; });
  if (cur !== onScroll.last) { onScroll.last = cur; setA && setA(cur); setB && setB(cur); }
  tlProgress(); wmProgress();
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// hero mouse parallax
if (MOTION) {
  const hv = $('.hero-visual');
  addEventListener('pointermove', e => {
    if (scrollY > 900) return;
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    phone.style.translate = `${x * -18}px ${y * -12}px`;
    mock.style.translate = `${x * 8}px ${y * 6}px`;
    glow.style.translate = `${x * 60}px ${y * 30}px`;
  });
}

// static / reduced motion: make sure everything is visible
if (!MOTION) $$('.in,[data-rv],.split,.step,.quad,.core').forEach(e => e.classList.add('in'));
addEventListener('load', () => { fit(); onScroll(); const id = location.hash.slice(1); if (id) setTimeout(() => scrollToId(id), MOTION ? 60 : 0); });
}
