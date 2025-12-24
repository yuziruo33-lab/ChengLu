/*
  Cinematic Reveal Microsite — Boilerplate JS
  - Smooth scroll to sections
  - IntersectionObserver for reveal-on-scroll
  - Hero video sound toggle
  - Reduced motion support
*/
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Safety: always ensure page scroll isn't locked by any prior inline styles
  document.documentElement.style.overflow = '';
  if (document.body) document.body.style.overflow = '';

  // Update year in footer (no need to touch)
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Apply centralized copy from config
  if (window.SITE_CONFIG) {
    const { releaseLine, releaseBand } = window.SITE_CONFIG;
    const rl = $("#releaseLine");
    const rb = $("#releaseDateBand");
    

  }

  // Smooth scroll buttons
  // Any element with data-scroll-to="#selector" will scroll to that section.
  // This is primarily used on subpages where internal jumps exist.
  $$('[data-scroll-to]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-scroll-to');
      const el = $(target);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Reveal on scroll
  // Add class .reveal to elements you want to fade/slide in. JS toggles .is-visible.
  const revealEls = $$('.reveal');
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.2 });
  revealEls.forEach(el => io.observe(el));

  // Respect reduced motion: pause hero autoplay if set (legacy if using video hero)
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const heroVideo = $("#heroVideo");
  if (prefersReduced && heroVideo) {
    heroVideo.pause();
    heroVideo.removeAttribute('autoplay');
  }

  // Sound toggle for hero video (legacy, can be removed when using image hero only)
  const soundToggle = $("#soundToggle");
  if (soundToggle && heroVideo) {
    const setPressed = (p) => soundToggle.setAttribute('aria-pressed', String(p));
    setPressed(false); // start muted
    soundToggle.addEventListener('click', () => {
      const willUnmute = heroVideo.muted;
      heroVideo.muted = !heroVideo.muted;
      setPressed(willUnmute);
      // Attempt to play if user interacted
      heroVideo.play().catch(() => {});
    });
  }

  // Hero play opens trailer modal
  // The modal markup is at the bottom of index.html. Change the trailer file in the <source> tag.
  const heroPlay = $("#heroPlay");
  const trailerModal = $("#trailerModal");
  const trailerVideo = $("#trailerVideo");
  function setTrailerOpen(open){
    if (!trailerModal) return;
    trailerModal.classList.toggle('is-open', open);
    trailerModal.setAttribute('aria-hidden', String(!open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open && trailerVideo) { try { trailerVideo.currentTime = 0; trailerVideo.play(); } catch(_){} }
    if (!open && trailerVideo) { try { trailerVideo.pause(); } catch(_){} }
  }
  if (heroPlay) {
    heroPlay.addEventListener('click', () => setTrailerOpen(true));
  }
  $$('[data-close-modal]').forEach(el => el.addEventListener('click', () => setTrailerOpen(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setTrailerOpen(false); });

  // Parallax
  // Use data-parallax and data-parallax-speed attributes on any element to add subtle parallax, e.g. data-parallax-speed="-0.15".
  const parallaxEls = $$("[data-parallax]");
  if (parallaxEls.length) {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const vh = window.innerHeight;
          parallaxEls.forEach(el => {
            const speed = parseFloat(el.getAttribute('data-parallax-speed') || '0.2');
            const rect = el.getBoundingClientRect();
            const progress = (vh - rect.top) / (vh + rect.height);
            const translate = Math.max(-1, Math.min(1, progress)) * speed * 100; // px via % of element
            el.style.transform = `translate3d(0, ${translate}px, 0)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // Story chapters (story page only)
  // Highlights chapter links, crossfades background images, and updates a progress bar.
  const chapters = $$('.chapter');
  const progressBar = $(".chapters__progress-bar");
  const progressTop = $("#progressTop");
  const chapterLinks = $$('.chapters__link');
  const bgImgs = $$('.story-bg__img');

  if (chapters.length) {
    const chapIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const id = e.target.getAttribute('id');
          chapterLinks.forEach(a => a.setAttribute('aria-current', a.getAttribute('href').includes(`#${id}`)));
          // Activate matching bg
          const bgId = e.target.getAttribute('data-bg') || '';
          bgImgs.forEach(img => img.classList.toggle('is-active', img.getAttribute('data-id') === bgId));
        }
      });
    }, { threshold: 0.5 });
    chapters.forEach(c => chapIO.observe(c));

    const onScrollProg = () => {
      const doc = document.documentElement;
      const scrollTop = doc.scrollTop;
      const scrollHeight = doc.scrollHeight - doc.clientHeight;
      const pct = Math.max(0, Math.min(1, scrollTop / (scrollHeight || 1)));
      if (progressBar) progressBar.style.width = `${pct * 100}%`;
      if (progressTop) progressTop.style.width = `${pct * 100}%`;
    };
    document.addEventListener('scroll', onScrollProg, { passive: true });
    onScrollProg();
  }

  // Top-level section highlight
  // On long pages, highlights nav links as sections enter the viewport. Mostly used by story page layout.
  const topSections = ['#story','#characters','#locations','#things','#trailer']
    .map(sel => ({ sel, el: $(sel) }))
    .filter(x => x.el);
  if (topSections.length && chapterLinks.length) {
    const secIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const id = `#${e.target.id}`;
          chapterLinks.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === id));
        }
      });
    }, { threshold: 0.5 });
    topSections.forEach(s => secIO.observe(s.el));
  }

  // Subtle hero background zoom based on scroll progress (image bg)
  // Adjust the 0.04 factor to increase/decrease zoom intensity.
  const heroBg = $(".hero__bg");
  if (heroBg) {
    const onHeroScroll = () => {
      const rect = $('#hero').getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const vis = 1 - Math.min(1, Math.max(0, rect.top / vh));
      const scale = 1 + vis * 0.04; // up to 4% zoom
      heroBg.style.transform = `scale(${scale.toFixed(3)})`;
    };
    document.addEventListener('scroll', onHeroScroll, { passive: true });
    onHeroScroll();
    // Run on load and on resize to avoid weird first-frame positions on very large displays
    window.addEventListener('resize', onHeroScroll, { passive: true });
  }

    // Optional: scroll-scrub a teaser video
    // To enable: replace the hero image with a <video id="heroTeaser" muted playsinline> element
    // and provide a data-duration attribute with its length in seconds (approx). This will scrub the currentTime with scroll.
    // Example markup:
    // <video id="heroTeaser" class="hero__video" muted playsinline poster="assets/images/hero-poster.jpg">
    //   <source src="assets/videos/teaser.mp4" type="video/mp4" />
    // </video>
    const teaser = $("#heroTeaser");
    if (teaser && !prefersReduced) {
      const approxDuration = parseFloat(teaser.getAttribute('data-duration') || '5');
      const syncTeaser = () => {
        const rect = $('#hero').getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const progress = 1 - Math.min(1, Math.max(0, rect.bottom / (vh)));
        teaser.currentTime = Math.max(0, Math.min(approxDuration, progress * approxDuration));
      };
      document.addEventListener('scroll', syncTeaser, { passive: true });
      window.addEventListener('resize', syncTeaser, { passive: true });
      // First paint
      try { teaser.pause(); } catch(_){}
      syncTeaser();
    }

  // (Removed) side-panel deep links: no-op now

  // Back to top button
  const backToTop = $('#backToTop');
  if (backToTop) {
    window.addEventListener('scroll', () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      backToTop.hidden = y < 600;
    }, { passive: true });
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // Character modal logic
  const modal = $("#characterModal");
  const modalImg = $("#characterImage");
  const modalTitle = $("#characterTitle");
  const modalBio = $("#characterBio");
  const closeModalEls = $$('[data-close-modal]');
  const setModalOpen = (open) => {
    if (!modal) return;
    modal.classList.toggle('is-open', open);
    modal.setAttribute('aria-hidden', String(!open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) trapFocus(modal); else releaseFocus();
  };
  closeModalEls.forEach(el => el.addEventListener('click', () => setModalOpen(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setModalOpen(false); });

  $$('.card[data-character-id]').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-character-id') || '';
      const img = card.querySelector('img');
      const title = card.querySelector('.card__title');
      const text = card.querySelector('.card__text');
      if (modalImg && img) modalImg.src = img.src;
      if (modalTitle && title) modalTitle.textContent = title.textContent || '';
      if (modalBio && text) modalBio.textContent = (text.textContent || '') + ' This is extended bio content. Replace with real copy.';
      setModalOpen(true);
    });
  });

  // GSAP scroll animations (if available and motion allowed)
  const gsapAvailable = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!prefersReduced && gsapAvailable) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    // Title zoom/pin effect through initial scroll (opt-in)
    // Enable by adding data-hero-pin to #hero in HTML
    const heroEl = document.querySelector('#hero');
    const shouldPinHero = !!(heroEl && heroEl.hasAttribute('data-hero-pin'));
    if (!shouldPinHero) {
      // Kill any stray pins targeting the hero from earlier code or hot reloads
      try {
        window.ScrollTrigger.getAll().forEach(t => {
          const v = t.vars || {};
          if (v && (v.pin === '.hero__overlay' || v.trigger === '#hero')) t.kill();
        });
        // Unwrap any pin-spacer that might remain
        const overlay = document.querySelector('.hero__overlay');
        if (overlay && overlay.parentElement && overlay.parentElement.classList.contains('pin-spacer')) {
          const spacer = overlay.parentElement;
          spacer.replaceWith(overlay);
        }
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      } catch(_) {}
    } else {
      const tl = window.gsap.timeline({
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: '+=160%',
          scrub: 0.8,
          pin: '.hero__overlay',
          pinSpacing: true,
        }
      });
      // Ensure transform origins for smoother zoom
      window.gsap.set('#gameTitle', { transformOrigin: '50% 10%' });
      window.gsap.set('#releaseLine', { transformOrigin: '50% 0%' });
      const letterbox = $('#fxLetterbox');
      tl.to('#gameTitle', { scale: 0.6, yPercent: -20, ease: 'none' }, 0)
        .to('#releaseLine', { yPercent: -10, opacity: 0.8, ease: 'none' }, 0)
        .to('.hero__ctas', { opacity: 0, ease: 'none' }, 0)
        .to(letterbox, { className: '+=is-active' }, 0.05)
        .to(letterbox, { className: '-=is-active' }, 0.85);
    }

    // Parallax on elements with data-parallax-speed
    window.gsap.utils.toArray('[data-parallax]').forEach(el => {
      const speed = parseFloat(el.getAttribute('data-parallax-speed') || '0.2');
      window.gsap.to(el, {
        yPercent: speed * 100,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.5,
        }
      });
    });

    // Staggered reveal for .reveal items
    window.gsap.utils.toArray('.reveal').forEach(el => {
      window.gsap.fromTo(el, { autoAlpha: 0, y: 16 }, {
        autoAlpha: 1, y: 0, duration: 0.6, ease: 'power1.out',
        scrollTrigger: { trigger: el, start: 'top 85%' }
      });
    });

    // Hero play pulse
    const playBtn = $('#heroPlay');
    if (playBtn) {
      window.gsap.to(playBtn, { scale: 1.05, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
  }

  // Focus trap utilities
  let lastFocused = null;
  function getFocusable(root) {
    return Array.from(root.querySelectorAll('a,button,input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(el => !el.hasAttribute('disabled') && el.offsetParent !== null);
  }
  function trapFocus(root) {
    const focusables = getFocusable(root);
    if (!focusables.length) return;
    lastFocused = document.activeElement;
    focusables[0].focus();
    function handle(e) {
      if (e.key !== 'Tab') return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    root.__trapHandler = handle;
    root.addEventListener('keydown', handle);
  }
  function releaseFocus() {
    const roots = [modal].filter(Boolean);
    roots.forEach(r => { if (r && r.__trapHandler) { r.removeEventListener('keydown', r.__trapHandler); r.__trapHandler = null; } });
    if (lastFocused && document.body.contains(lastFocused)) lastFocused.focus();
  }

  // Pointer tilt interactions (cards and image panels)
  if (!prefersReduced) {
    const tiltTargets = [...document.querySelectorAll('.card, .image-panel')];
    const maxTilt = 8; // degrees
    const damp = 0.12;
    const raf = window.requestAnimationFrame;
    tiltTargets.forEach(el => {
      let rx = 0, ry = 0, tx = 0, ty = 0, af;
      const onMove = (e) => {
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width; // 0..1
        const py = (e.clientY - rect.top) / rect.height; // 0..1
        const dy = (0.5 - px) * (maxTilt * 2);
        const dx = (py - 0.5) * (maxTilt * 2);
        tx = dy; ty = dx;
        if (!af) af = raf(step);
      };
      const step = () => {
        rx += (tx - rx) * damp; ry += (ty - ry) * damp;
        el.style.transform = `perspective(800px) rotateX(${ry.toFixed(2)}deg) rotateY(${rx.toFixed(2)}deg)`;
        af = Math.abs(rx - tx) < 0.1 && Math.abs(ry - ty) < 0.1 ? null : raf(step);
      };
      const onLeave = () => {
        tx = 0; ty = 0; if (!af) af = raf(step);
      };
      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);
    });
  }
})();
