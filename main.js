/* Lakeview UMC - website v2: nav, theme, hero video, reveals, sheet photos + events, install */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* PWA: only on the real domain (a preview link must not install a service worker) */
  if ('serviceWorker' in navigator && /(^|\.)thelakeviewumc\.com$/.test(location.hostname)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }

  /* ---------- nav: solid after scrolling, mobile menu, dropdowns ---------- */
  var nav = document.getElementById('nav');
  var menuBtn = document.getElementById('menu-btn');
  var mobile = window.matchMedia('(max-width: 980px)');
  function onScrollNav() { nav.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuBtn.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
  }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  document.querySelectorAll('.nav-item > a').forEach(function (t) {
    t.addEventListener('click', function (e) {
      if (mobile.matches) { e.preventDefault(); t.parentElement.classList.toggle('open'); }
    });
  });
  document.querySelectorAll('.nav-links a:not(.has-dd)').forEach(function (a) {
    a.addEventListener('click', function () { if (mobile.matches) setMenu(false); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  mobile.addEventListener && mobile.addEventListener('change', function () { setMenu(false); });

  /* ---------- theme: dark by default, toggle remembered ---------- */
  var themeBtn = document.getElementById('theme-toggle');
  function paintTheme() {
    var dark = root.getAttribute('data-theme') !== 'light';
    themeBtn.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
    themeBtn.setAttribute('aria-label', dark ? 'Switch to day mode' : 'Switch to night mode');
    themeBtn.title = dark ? 'Day mode' : 'Night mode';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#091A31' : '#F5F0E3');
  }
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('lv-theme', next); } catch (e) {}
    paintTheme();
  });
  paintTheme();

  /* ---------- hero video: muted loop with a soft dip at the loop point ---------- */
  (function () {
    var v = document.getElementById('hero-video');
    var dip = document.getElementById('hero-dip');
    var btn = document.getElementById('vid-toggle');
    if (!v) return;
    var conn = navigator.connection || {};
    var saveData = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
    if (reduce || saveData) return; // the still poster stays; nothing downloads
    var small = window.matchMedia('(max-width: 760px)').matches;
    v.src = small ? v.dataset.srcMobile : v.dataset.srcDesktop;
    v.preload = 'auto';
    var userPaused = false, dipping = false;

    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    v.addEventListener('timeupdate', function () {
      if (!v.duration || dipping) return;
      if (v.duration - v.currentTime < 0.75) { dipping = true; dip.classList.add('on'); }
    });
    v.addEventListener('ended', function () {
      v.currentTime = 0; play();
      setTimeout(function () { dip.classList.remove('on'); dipping = false; }, 120);
    });
    v.addEventListener('playing', function () { btn.hidden = false; });

    function paint() {
      btn.querySelector('use').setAttribute('href', v.paused ? '#i-play' : '#i-pause');
      btn.setAttribute('aria-label', v.paused ? 'Play background video' : 'Pause background video');
    }
    v.addEventListener('play', paint); v.addEventListener('pause', paint);
    btn.addEventListener('click', function () {
      if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
    });

    // pause while the hero is off screen (saves battery), resume when back
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { if (!userPaused) play(); } else if (!v.paused) v.pause(); });
      }, { threshold: 0.05 }).observe(v);
    } else { play(); }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) v.pause(); else if (!userPaused && v.getBoundingClientRect().bottom > 0) play();
    });
  })();

  /* ---------- scroll reveals ---------- */
  var io = null;
  if (!reduce && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  }
  function observeReveals(scope) {
    (scope || document).querySelectorAll('.reveal:not(.in)').forEach(function (el) {
      if (io) io.observe(el); else el.classList.add('in');
    });
  }
  observeReveals(document);

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; });
  }

  /* ---------- photos: Google Sheet (Photos tab), local copies as fallback ---------- */
  function setPhoto(el, urls, alt) {
    el.innerHTML = '';
    var imgs = urls.map(function (u, i) {
      var img = document.createElement('img');
      img.alt = i === 0 ? (alt || '') : '';
      img.decoding = 'async';
      img.loading = 'lazy';
      img.onload = function () {
        if (i !== 0) return;
        img.classList.add('active');
        // show the whole photo: the frame takes the photo's own (landscape) shape
        if (img.naturalWidth > img.naturalHeight) el.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight;
      };
      img.onerror = function () { // a broken sheet link falls back to the local copy
        if (el.dataset.fellBack) return; el.dataset.fellBack = '1';
        var fb = (el.dataset.fallback || '').split(',').filter(Boolean);
        if (fb.length) setPhoto(el, fb, alt);
      };
      img.src = u;
      el.appendChild(img);
      return img;
    });
    if (imgs.length > 1 && !reduce) {
      var i = 0;
      setInterval(function () {
        imgs[i].classList.remove('active'); i = (i + 1) % imgs.length; imgs[i].classList.add('active');
      }, 6000);
    }
  }
  function useFallbacks(onlyEmpty) {
    document.querySelectorAll('[data-photo]').forEach(function (el) {
      if (onlyEmpty && el.children.length) return;
      var fb = (el.dataset.fallback || '').split(',').filter(Boolean);
      if (fb.length) setPhoto(el, fb, el.getAttribute('data-photo-alt'));
    });
  }
  (function loadPhotos() {
    if (!window.LV || !LV.fetchPhotos) return useFallbacks();
    var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    LV.fetchPhotos().then(function (rows) {
      var map = {};
      (rows || []).forEach(function (r) {
        if (!r.url) return;
        var rf = (r.location.split('/').pop() || 'index.html').toLowerCase();
        if (rf && rf !== here) return;
        var urls = r.url.split(/[\r\n,]+/).map(function (s) { return s.trim(); }).filter(Boolean).map(LV.toImageUrl);
        if (urls.length) map[r.placeholder] = (map[r.placeholder] || []).concat(urls);
      });
      document.querySelectorAll('[data-photo]').forEach(function (el) {
        var key = (el.getAttribute('data-photo') || '').trim();
        if (map[key] && map[key].length) setPhoto(el, map[key], el.getAttribute('data-photo-alt'));
      });
      useFallbacks(true);
    }).catch(function (err) {
      console.warn('Lakeview: could not load photos from sheet -', err.message);
      useFallbacks(true);
    });
  })();

  /* ---------- events: Google Sheet + Discipleship Hub ---------- */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function eventHTML(ev) {
    var ok = ev.date instanceof Date && !isNaN(ev.date.getTime());
    var chip = ok ? '<div class="m">' + MONTHS[ev.date.getMonth()] + '</div><div class="d">' + ev.date.getDate() + '</div>'
                  : '<div class="m">&#9733;</div>';
    var hasImg = ev.image && /^https?:\/\//i.test(ev.image);
    var meta = [ev.whenLabel, ev.time, ev.location].filter(Boolean).map(esc).join(' &middot; ');
    return '<div class="event reveal">' +
      '<div class="date-chip">' + chip + '</div>' +
      '<div class="ev-body">' +
        (ev.category ? '<p class="cat">' + esc(ev.category) + '</p>' : '') +
        '<h3>' + esc(ev.title) + '</h3>' +
        (meta ? '<p class="meta">' + meta + '</p>' : '') +
        (ev.description ? '<p>' + esc(ev.description) + '</p>' : '') +
      '</div>' +
      (hasImg ? '<img class="event-thumb" src="' + esc(LV.toImageUrl(ev.image)) + '" alt="" loading="lazy">' : '') +
      '</div>';
  }
  function renderEvents(objs, list, limit) {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var evs = objs.slice();
    if (!window.LV_CONFIG || window.LV_CONFIG.hidePastEvents !== false) {
      evs = evs.filter(function (e) { return !e.date || e.date >= now; });
    }
    evs.sort(function (a, b) { if (!a.date) return 1; if (!b.date) return -1; return a.date - b.date; });
    if (limit) evs = evs.slice(0, limit);
    list.innerHTML = evs.length ? evs.map(eventHTML).join('')
      : '<p class="events-empty reveal">No upcoming events right now - check back soon, or follow us on Facebook for the latest.</p>';
    observeReveals(list);
  }
  window.LakeviewRenderEvents = renderEvents;
  (function loadEvents() {
    var list = document.getElementById('events-list');
    if (!list || !window.LV) return;
    LV.fetchEvents().then(function (objs) {
      if (objs && objs.length) renderEvents(LV.prepareList(objs, new Date()), list, 5);
    }).catch(function (err) { console.warn('Lakeview: could not load events from sheet -', err.message); });
  })();

  /* ---------- install-app button (same behaviour as the current site) ---------- */
  (function () {
    var section = document.getElementById('install-cta');
    if (!section) return;
    var btn = document.getElementById('install-btn');
    var tip = document.getElementById('install-tip');
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (standalone) { section.hidden = true; return; }
    var deferred = null;
    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
    window.addEventListener('appinstalled', function () { section.hidden = true; });
    btn.addEventListener('click', function () {
      if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; }); return; }
      tip.hidden = false;
      tip.innerHTML = isIOS ? 'On iPhone: tap <b>Share</b>, then <b>Add to Home Screen</b>.'
        : 'Open your browser menu and tap <b>Install app</b> (or <b>Add to Home screen</b>).';
    });
  })();
})();
