(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motion = document.documentElement.classList.contains('motion');

  // Header: border once the page scrolls, and the mobile menu
  const top = $('.top');
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menu = $('.menu');
  const nav = $('#nav');
  const setMenu = (open) => { menu.setAttribute('aria-expanded', String(open)); nav.dataset.open = String(open); };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.dataset.open === 'true') { setMenu(false); menu.focus(); } });

  // Hero: clicking a window brings it to the front
  $$('.stack [data-win]').forEach((w) => {
    w.addEventListener('click', () => {
      $$('.stack [data-win]').forEach((o) => o.classList.toggle('front', o === w));
    });
  });

  // Try it: wireframe to designed page
  const mock = $('#mock');
  if (mock) {
    const split = $('#split');
    const businesses = {
      cafe: { url: 'sundaycoffee.club', logo: 'sunday coffee club', h: 'Your usual. Or something new.', p: 'Good coffee, a proper breakfast, and a table you can stay at a little longer.', btn: 'See the menu', img: 'assets/try/sunday.webp', cards: ['Breakfast', 'Coffee', 'Find us'], demo: 'demos/sunday.html', label: 'caf\u00e9' },
      shop: { url: 'bloomandbeing.shop', logo: 'bloom & being', h: 'A small ritual. All your own.', p: 'Considered scents and everyday essentials, and a little time to pause.', btn: 'Shop the range', img: 'assets/try/bloom.webp', cards: ['Scents', 'Gift sets', 'Our story'], demo: 'demos/bloom.html', label: 'wellness shop' },
      advisor: { url: 'goodpractice.co', logo: 'good practice.', h: 'A clear head. A practical next step.', p: 'Independent advice for growing businesses, and a plan you can actually use.', btn: 'Book a call', img: 'assets/try/practice.webp', cards: ['Services', 'How we work', 'Book a call'], demo: 'demos/practice.html', label: 'advisor' },
    };
    const setSplit = (v) => { mock.style.setProperty('--split', v + '%'); split.value = v; };
    split.addEventListener('input', () => setSplit(+split.value));

    let anim;
    const animateTo = (target, ms = 1400) => {
      cancelAnimationFrame(anim);
      if (!motion) { setSplit(target); return; }
      const from = +split.value, t0 = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 3);
      const step = (now) => {
        const t = Math.min(1, (now - t0) / ms);
        setSplit(Math.round(from + (target - from) * ease(t)));
        if (t < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };
    const build = $('#build');
    build.addEventListener('click', () => {
      // Play from the plan to the finished page, or back again
      const done = +split.value < 50;
      setSplit(done ? 0 : 100);
      animateTo(done ? 100 : 0);
      build.firstChild.textContent = done ? 'Show the plan ' : 'Build it ';
    });

    $$('[data-biz]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const b = businesses[chip.dataset.biz];
        $$('[data-biz].chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
        mock.dataset.biz = chip.dataset.biz;
        $('#mock-url').textContent = b.url;
        $('#m-logo').textContent = b.logo;
        $('#m-h').textContent = b.h;
        $('#m-p').textContent = b.p;
        $('#m-btn').textContent = b.btn;
        $('#m-img').src = b.img;
        ['m-c1', 'm-c2', 'm-c3'].forEach((id, i) => { $('#' + id).textContent = b.cards[i]; });
        const open = $('#try-open');
        open.href = b.demo;
        open.textContent = 'Open the full ' + b.label + ' concept';
        if (+split.value < 30) animateTo(70, 900);
      });
    });
  }

  // Concepts filter
  const concepts = $$('.concept');
  $$('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      concepts.forEach((c) => { c.hidden = f !== 'all' && c.dataset.kind !== f; });
    });
  });

  // Reveal on scroll
  const rv = $$('[data-rv]');
  if (motion && 'IntersectionObserver' in window) {
    const groups = new Map();
    rv.forEach((el) => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty('--i', String(i % 4));
      groups.set(p, i + 1);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach((el) => io.observe(el));
  } else {
    rv.forEach((el) => el.classList.add('is-in'));
  }

  // Brief form: build a WhatsApp draft from the answers. Nothing is stored or sent from this page.
  const brief = $('#brief');
  if (brief) {
    brief.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (id) => $('#' + id).value.trim();
      const lines = ['Hi Justine! I\'d like to talk about a project.'];
      if (v('b-name')) lines.push('Name: ' + v('b-name'));
      if (v('b-biz')) lines.push('Business: ' + v('b-biz'));
      lines.push('I need: ' + v('b-need'));
      if (v('b-msg')) lines.push('What it should do: ' + v('b-msg'));
      const url = 'https://wa.me/639760200915?text=' + encodeURIComponent(lines.join('\n'));
      const w = window.open(url, '_blank');
      if (w) w.opener = null; else location.href = url;
    });
  }

  // Phones: keep a WhatsApp button in reach once the visitor scrolls past the first screen,
  // and hide it while the contact section is on screen
  const wa = $('.top .pill[href*="wa.me"]');
  if (wa && 'IntersectionObserver' in window) {
    const reach = document.createElement('a');
    reach.className = 'reach'; reach.href = wa.href; reach.target = '_blank'; reach.rel = 'noopener';
    reach.textContent = 'Message me on WhatsApp';
    reach.setAttribute('aria-hidden', 'true'); reach.tabIndex = -1;
    document.body.appendChild(reach); document.body.classList.add('has-reach');
    let past = false, atContact = false;
    const sync = () => reach.classList.toggle('on', past && !atContact);
    const first = $('.hero, .case-head');
    const end = $('#contact, .contact');
    if (first) new IntersectionObserver(([e]) => { past = !e.isIntersecting && e.boundingClientRect.top < 0; sync(); }).observe(first);
    if (end) new IntersectionObserver(([e]) => { atContact = e.isIntersecting; sync(); }).observe(end);
  }

  const y = $('#year');
  if (y) y.textContent = String(new Date().getFullYear());
})();
