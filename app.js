(() => {
  'use strict';

  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Page progress
  const progress = document.createElement('div');
  progress.className = 'page-progress';
  progress.setAttribute('aria-hidden', 'true');
  body.prepend(progress);

  // Cinematic loader: quick enough to stay out of the way.
  const loader = document.getElementById('loader');
  const revealPage = () => {
    loader?.classList.add('fade-out');
    body.classList.add('page-ready');
    window.setTimeout(() => loader?.remove(), 900);
  };
  if (document.readyState === 'complete') revealPage();
  else window.addEventListener('load', () => window.setTimeout(revealPage, 420), { once: true });

  // Navigation
  const nav = document.querySelector('.navbar');
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  const overlay = document.querySelector('.nav-overlay');

  const closeMenu = () => {
    body.classList.remove('nav-open');
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Open menu');
    if (overlay) overlay.hidden = true;
  };
  const openMenu = () => {
    body.classList.add('nav-open');
    toggle?.setAttribute('aria-expanded', 'true');
    toggle?.setAttribute('aria-label', 'Close menu');
    if (overlay) overlay.hidden = false;
  };

  toggle?.addEventListener('click', () => body.classList.contains('nav-open') ? closeMenu() : openMenu());
  overlay?.addEventListener('click', closeMenu);
  links?.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeMenu();
      closeLightbox();
    }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 860) closeMenu(); }, { passive: true });

  // Scroll state + progress, combined into one RAF-friendly listener.
  let scrollTicking = false;
  const updateScroll = () => {
    const y = window.scrollY;
    nav?.classList.toggle('is-scrolled', y > 30);
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    progress.style.transform = `scaleX(${Math.min(1, y / max)})`;
    scrollTicking = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(updateScroll);
      scrollTicking = true;
    }
  }, { passive: true });
  updateScroll();

  // Cursor/ambient spotlight.
  if (!reduceMotion && matchMedia('(pointer:fine)').matches) {
    window.addEventListener('pointermove', e => {
      body.style.setProperty('--mx', `${e.clientX}px`);
      body.style.setProperty('--my', `${e.clientY}px`);
    }, { passive: true });
  }

  // Home hero: use the existing name, presented as the dominant title over the image.
  const homeImage = document.querySelector('.home-img');
  if (homeImage && !homeImage.querySelector('.hero-name')) {
    const heroName = document.createElement('div');
    heroName.className = 'hero-name';
    heroName.setAttribute('aria-hidden', 'true');
    heroName.innerHTML = '<span>MAHANTHI</span><span>KANNAPALLI</span>';
    homeImage.append(heroName);

    const marker = document.createElement('div');
    marker.className = 'hero-marker';
    marker.setAttribute('aria-hidden', 'true');
    homeImage.append(marker);
  }

  // Subtle pointer parallax. No libraries; transforms remain GPU-friendly.
  const attachParallax = (el, xVar, yVar, amount = 8) => {
    if (!el || reduceMotion || !matchMedia('(pointer:fine)').matches) return;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - .5) * amount;
      const y = ((e.clientY - r.top) / r.height - .5) * amount;
      el.style.setProperty(xVar, `${x}px`);
      el.style.setProperty(yVar, `${y}px`);
    }, { passive: true });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty(xVar, '0px');
      el.style.setProperty(yVar, '0px');
    });
  };
  attachParallax(homeImage, '--hero-x', '--hero-y', 12);
  attachParallax(document.querySelector('.project-hero'), '--project-x', '--project-y', 9);

  // Convert existing accordion markup into an editorial dossier layout without
  // altering the actual text, image sources, or order of source content.
  document.querySelectorAll('.accordion-item').forEach((item, index) => {
    const header = item.querySelector('.accordion-header');
    const content = item.querySelector('.accordion-content');
    if (!header || !content) return;

    const contentId = `dossier-${index + 1}`;
    content.id = content.id || contentId;
    header.type = 'button';
    header.setAttribute('aria-controls', content.id);
    header.setAttribute('aria-expanded', item.classList.contains('open') ? 'true' : 'false');

    if (!content.querySelector(':scope > .dossier-layout')) {
      const layout = document.createElement('div');
      layout.className = 'dossier-layout';
      const copy = document.createElement('div');
      copy.className = 'dossier-copy';
      const media = document.createElement('div');
      media.className = 'dossier-media';

      [...content.childNodes].forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE && node.matches('img.accordion-image')) media.append(node);
        else copy.append(node);
      });
      layout.append(copy, media);
      content.append(layout);
    }

    header.addEventListener('click', () => {
      const willOpen = !item.classList.contains('open');
      item.classList.toggle('open', willOpen);
      header.setAttribute('aria-expanded', String(willOpen));
    });
  });

  // Image lightbox for technical diagrams/screenshots.
  let lightbox;
  const ensureLightbox = () => {
    if (lightbox) return lightbox;
    lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.innerHTML = '<button type="button" aria-label="Close image">×</button><img alt="">';
    body.append(lightbox);
    lightbox.addEventListener('click', e => { if (e.target === lightbox || e.target.closest('button')) closeLightbox(); });
    return lightbox;
  };
  const openLightbox = img => {
    const box = ensureLightbox();
    const target = box.querySelector('img');
    target.src = img.currentSrc || img.src;
    target.alt = img.alt || '';
    box.classList.add('open');
    body.style.overflow = 'hidden';
    box.querySelector('button').focus();
  };
  function closeLightbox() {
    if (!lightbox?.classList.contains('open')) return;
    lightbox.classList.remove('open');
    body.style.overflow = '';
  }
  document.querySelectorAll('.accordion-image').forEach(img => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.addEventListener('click', () => openLightbox(img));
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(img); } });
  });

  // Scroll-triggered editorial reveals.
  const revealTargets = [
    ...document.querySelectorAll('.home-content > *, .games-title, .games-subtitle, .project-card, .systems-title, .systems-subtitle, .system-card, .contact-inner > *, .project-video-section, .project-accordion-section > .section-title, .accordion-item, .project-content > section:not(.project-video-section):not(.project-accordion-section), .back-link')
  ];
  revealTargets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = `${Math.min((i % 5) * 55, 220)}ms`;
  });

  if ('IntersectionObserver' in window && !reduceMotion) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .09, rootMargin: '0px 0px -5% 0px' });
    revealTargets.forEach(el => observer.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add('in-view'));
  }
})();
