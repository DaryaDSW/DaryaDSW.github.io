/* Diz studio webkos — портфолио: интерактив без внешних библиотек */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.remove('no-js');
  doc.classList.add('js');

  var header = document.getElementById('site-header');
  var navToggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');

  /* ---------- Header state ---------- */
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 10);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile navigation ---------- */
  function closeNav() {
    if (!header || !navToggle) return;
    header.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Открыть меню');
    document.body.classList.remove('nav-open');
  }
  if (navToggle && nav && header) {
    navToggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      document.body.classList.toggle('nav-open', open);
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeNav);
    });
    window.addEventListener('resize', function () {
      if (window.getComputedStyle(navToggle).display === 'none') closeNav();
    });
  }

  /* ---------- Scroll spy (только якоря текущей страницы) ---------- */
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('.nav__link')) : [];
  var pageLink = nav ? nav.querySelector('.nav__link[aria-current="page"]') : null;
  var spyLinks = navLinks.filter(function (link) {
    var href = link.getAttribute('href') || '';
    return href.charAt(0) === '#' && link !== pageLink;
  });
  var spyItems = spyLinks
    .map(function (link) {
      return { link: link, section: document.getElementById((link.getAttribute('href') || '').slice(1)) };
    })
    .filter(function (item) { return item.section; });

  function updateSpy() {
    if (!navLinks.length) return;
    var marker = window.scrollY + window.innerHeight * 0.42;
    var current = null;
    spyItems.forEach(function (item) {
      var top = item.section.getBoundingClientRect().top + window.scrollY;
      if (top <= marker) current = item.link;
    });
    spyLinks.forEach(function (link) {
      link.classList.toggle('is-active', link === current);
    });
    if (pageLink) pageLink.classList.toggle('is-active', !current);
  }

  var spyTicking = false;
  function onSpyScroll() {
    if (spyTicking) return;
    spyTicking = true;
    window.requestAnimationFrame(function () {
      spyTicking = false;
      updateSpy();
    });
  }
  window.addEventListener('scroll', onSpyScroll, { passive: true });
  window.addEventListener('resize', onSpyScroll);
  window.addEventListener('load', updateSpy);
  updateSpy();

  /* ---------- Reveal on scroll ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Works filter ---------- */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var workCards = Array.prototype.slice.call(document.querySelectorAll('.work-card'));

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      workCards.forEach(function (card) {
        var show = filter === 'all' || card.getAttribute('data-cat') === filter;
        card.classList.toggle('is-hidden', !show);
        if (show) {
          card.classList.add('is-in');
          if (typeof card.animate === 'function') {
            card.animate(
              [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
              { duration: 460, easing: 'cubic-bezier(.2,.7,.2,1)' }
            );
          }
        }
      });
    });
  });

  /* ---------- Modals: shared helpers ---------- */
  var lastFocus = null;

  function openModal(modal) {
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    var closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeModal(modal) {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.is-open')) {
      document.body.classList.remove('modal-open');
    }
    if (modal.id === 'video-modal') {
      var player = document.getElementById('vm-video');
      if (player) {
        player.pause();
        player.removeAttribute('src');
        player.removeAttribute('poster');
        player.load();
      }
      if (/^#work-\d+$/.test(location.hash) && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    }
    if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus({ preventScroll: true });
    }
  }

  document.querySelectorAll('.modal').forEach(function (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeModal(modal);
    });
  });

  /* ---------- Video modal (собственный плеер, лёгкие mp4) ---------- */
  var videoModal = document.getElementById('video-modal');
  var videoFrame = document.getElementById('video-frame');
  var vmVideo = document.getElementById('vm-video');
  var vmTitle = document.getElementById('vm-title');
  var vmTag = document.getElementById('vm-tag');
  var vmLink = document.getElementById('vm-link');

  function openVideo(btn) {
    if (!videoModal || !videoFrame || !vmVideo) return;
    var vertical = btn.getAttribute('data-orient') === 'v';
    videoFrame.classList.toggle('is-vertical', vertical);

    var cover = btn.querySelector('img');
    if (cover && cover.getAttribute('src')) {
      vmVideo.setAttribute('poster', cover.getAttribute('src'));
    } else {
      vmVideo.removeAttribute('poster');
    }
    vmVideo.pause();
    vmVideo.src = btn.getAttribute('data-video') || '';
    vmVideo.load();

    if (vmTitle) vmTitle.textContent = btn.getAttribute('data-title') || '';
    if (vmTag) vmTag.textContent = btn.getAttribute('data-tag') || '';
    if (vmLink) {
      var vkUrl = btn.getAttribute('data-vk-url');
      if (vkUrl) {
        vmLink.href = vkUrl;
        vmLink.hidden = false;
      } else {
        vmLink.hidden = true;
      }
    }
    openModal(videoModal);
    metrikaGoal('prosmotr_rolika');

    var playing = vmVideo.play();
    if (playing && typeof playing.catch === 'function') playing.catch(function () {});
  }

  document.querySelectorAll('.work-card__btn').forEach(function (btn) {
    btn.addEventListener('click', function () { openVideo(btn); });
  });

  /* Deep link: index.html#work-456239128 opens that video */
  function openFromHash() {
    var match = /^#work-(\d+)$/.exec(location.hash);
    if (!match) return;
    var btn = document.querySelector('.work-card__btn[data-vk="' + match[1] + '"]');
    if (btn) window.setTimeout(function () { openVideo(btn); }, 260);
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* ---------- Image lightbox ---------- */
  var imageModal = document.getElementById('image-modal');
  var lightboxItems = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  var lmImg = document.getElementById('lm-img');
  var lmTitle = document.getElementById('lm-title');
  var lmTag = document.getElementById('lm-tag');
  var lmCounter = document.getElementById('lm-counter');
  var lmPrev = document.querySelector('.lightbox__nav--prev');
  var lmNext = document.querySelector('.lightbox__nav--next');
  var lbIndex = 0;

  function showLightbox(index) {
    if (!lightboxItems.length) return;
    lbIndex = (index + lightboxItems.length) % lightboxItems.length;
    var el = lightboxItems[lbIndex];
    var src = el.getAttribute('data-src');
    lmImg.src = src;
    lmImg.alt = el.getAttribute('data-title') || '';
    lmTitle.textContent = el.getAttribute('data-title') || '';
    lmTag.textContent = el.getAttribute('data-tag') || '';
    lmCounter.textContent = (lbIndex + 1) + ' / ' + lightboxItems.length;

    /* Preload neighbours for instant switching */
    [lbIndex - 1, lbIndex + 1].forEach(function (i) {
      var n = lightboxItems[(i + lightboxItems.length) % lightboxItems.length];
      if (!n) return;
      var pre = new Image();
      pre.src = n.getAttribute('data-src');
    });
  }

  if (imageModal && lmImg) {
    lightboxItems.forEach(function (el, i) {
      el.addEventListener('click', function () {
        showLightbox(i);
        openModal(imageModal);
      });
    });
    if (lmPrev) lmPrev.addEventListener('click', function () { showLightbox(lbIndex - 1); });
    if (lmNext) lmNext.addEventListener('click', function () { showLightbox(lbIndex + 1); });

    /* Swipe on touch devices */
    var touchX = null;
    imageModal.addEventListener('touchstart', function (e) {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    imageModal.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 50) showLightbox(lbIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ---------- Метрика: цели на клики по контактам ---------- */
  function metrikaGoal(name) {
    if (typeof window.ym === 'function') {
      try { window.ym(115173753, 'reachGoal', name); } catch (e) {}
    }
  }

  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.indexOf('max.ru') !== -1) metrikaGoal('klik_max');
    else if (href.indexOf('t.me') !== -1 || href.indexOf('telegram') !== -1) metrikaGoal('klik_telegram');
    else if (href.indexOf('mailto:') === 0) metrikaGoal('klik_email');
    else if (href.indexOf('forms.yandex.ru') !== -1) metrikaGoal('zakaz_rolika');
    else if (href.indexOf('vk.ru') !== -1 || href.indexOf('vk.com') !== -1) metrikaGoal('klik_vk');
  });

  /* ---------- Keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    var openModalEl = document.querySelector('.modal.is-open');
    if (!openModalEl) {
      if (e.key === 'Escape') closeNav();
      return;
    }
    if (e.key === 'Escape') {
      closeModal(openModalEl);
    } else if (openModalEl.id === 'image-modal') {
      if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
      if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
    }
  });
})();
