/* Manolo Cerrajero — interacción ligera, sin dependencias */
(() => {
  'use strict';

  const WA_NUMBER = '34637422860';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* ---------- Header: estado al hacer scroll + menú móvil ---------- */
  const header = $('.header');
  const toggle = $('.menu-toggle');
  const stickyBar = $('.sticky-bar');

  const setMenu = (open) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  $$('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('is-open')) { setMenu(false); toggle.focus(); } });
  window.matchMedia('(min-width: 960px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Scroll: header, barra móvil y parallax en un único rAF ---------- */
  const footer = $('.footer');
  const chapter = $('.chapter');
  const parallaxImg = $('.parallax');
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);

    // Ocultar la barra fija móvil cuando el formulario o el footer ya ofrecen las mismas acciones
    if (stickyBar) {
      const vh = window.innerHeight;
      const formTop = $('#quote-form').getBoundingClientRect();
      const footTop = footer.getBoundingClientRect().top;
      const overForm = formTop.top < vh * 0.6 && formTop.bottom > vh * 0.3;
      stickyBar.classList.toggle('is-hidden', overForm || footTop < vh);
    }

    // Parallax sutil del capítulo oscuro
    if (parallaxImg && !reduceMotion) {
      const r = chapter.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        const progress = (r.top + r.height / 2 - window.innerHeight / 2) / (window.innerHeight + r.height);
        parallaxImg.style.transform = `translate3d(0, ${(progress * -16).toFixed(2)}%, 0)`;
      }
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Navegación activa según la sección visible ---------- */
  const links = $$('.nav__list .nav__link');
  const sections = links.map((l) => $(l.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const navObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((l) => {
          const active = l.getAttribute('href') === '#' + en.target.id;
          l.classList.toggle('is-active', active);
          if (active) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => navObs.observe(s));
  }

  /* ---------- Revelado escalonado al entrar en pantalla ---------- */
  const reveals = $$('.reveal');
  // Escalonado por grupo de hermanos
  reveals.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${Math.min(i, 6) * 0.09}s`);
  });

  /* ---------- Contadores de la ficha técnica ---------- */
  const fmt = (n, dec) => n.toFixed(dec).replace('.', ',');
  const runCounter = (el) => {
    const to = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion || to === 0) { el.textContent = fmt(to, dec) + suffix; return; }
    const dur = 1400;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * eased, dec) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = fmt(0, dec) + suffix;
    requestAnimationFrame(step);
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        const stat = en.target.querySelector('.stat[data-count]');
        if (stat) runCounter(stat);
        obs.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Acordeón de servicios (uno abierto a la vez) ---------- */
  const items = $$('.svc');
  items.forEach((item) => {
    const btn = $('.svc__toggle', item);
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      items.forEach((other) => {
        other.classList.remove('is-open');
        $('.svc__toggle', other).setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $('#quote-form');
  const nameInput = $('#f-nombre');
  const nameError = $('#e-nombre');

  // Respaldo visual para navegadores sin :has()
  const syncOptions = () => $$('.option').forEach((o) => o.classList.toggle('is-checked', $('input', o).checked));
  form.addEventListener('change', syncOptions);
  syncOptions();

  const setError = (show) => {
    nameError.hidden = !show;
    if (show) { nameInput.setAttribute('aria-invalid', 'true'); nameInput.setAttribute('aria-describedby', 'e-nombre'); }
    else { nameInput.removeAttribute('aria-invalid'); nameInput.removeAttribute('aria-describedby'); }
  };
  nameInput.addEventListener('input', () => { if (nameInput.value.trim()) setError(false); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const nombre = (data.get('nombre') || '').toString().trim();
    if (!nombre) { setError(true); nameInput.focus(); return; }
    setError(false);

    const zona = (data.get('zona') || '').toString().trim();
    const detalle = (data.get('detalle') || '').toString().trim();
    const lines = [
      'Hola Manolo, quiero pedir presupuesto de cerrajería.',
      '',
      `• Nombre: ${nombre}`,
      `• Servicio: ${data.get('servicio')}`,
      `• Urgencia: ${data.get('urgencia')}`,
    ];
    if (zona) lines.push(`• Zona: ${zona}`);
    if (detalle) lines.push(`• Detalle: ${detalle}`);
    lines.push('', 'Enviado desde la web.');

    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
    const win = window.open(url, '_blank');
    if (win) win.opener = null; else window.location.href = url;
  });

  /* ---------- Año del footer ---------- */
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
