/* site.js: menu, theme, motion and sound buttons, pop-ups, and loading the 3D guide once the page is ready. */
(function () {
  'use strict';
  var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js';
  var THREE_HASH = 'sha384-Lwojr+0fOVR25P8bdL6E0T2dv0q0ZT4Yy2Ia1dGOz6b5jLSzWZkdqlw0cKTQYKzT';
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var save = function (k, v) { try { localStorage.setItem('site-' + k, v); } catch (e) { /* private window */ } };
  var guide = function (name, value) { if (window.guide) window.guide[name](value); };
  var press = function (b, on) { if (b) b.setAttribute('aria-pressed', String(on)); };

  /* ---------- theme, motion, sound ---------- */
  var dark = $('#t-dark'), motion = $('#t-motion'), sound = $('#t-sound');
  function setTheme(t) { root.setAttribute('data-theme', t); press(dark, t === 'dark'); guide('theme'); }
  function setMotion(on) {
    var y = window.scrollY + innerHeight / 2, here = null;
    all('main section').forEach(function (s) { if (s.offsetTop <= y) here = s; });
    root.classList.toggle('still', !on); press(motion, on); guide('motion', on);
    if (here) here.scrollIntoView({ behavior: 'instant', block: 'start' }); // page height changed: stay in this section
  }
  press(dark, root.getAttribute('data-theme') === 'dark');
  press(motion, !root.classList.contains('still'));
  if (dark) dark.onclick = function () { var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; save('theme', t); setTheme(t); };
  if (motion) motion.onclick = function () { var on = root.classList.contains('still'); save('motion', on ? 'on' : 'off'); setMotion(on); };
  if (sound) sound.onclick = function () {
    var on = sound.getAttribute('aria-pressed') !== 'true';
    press(sound, on); sound.textContent = on ? 'Sound on' : 'Sound off'; guide('sound', on);
  };
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
    var kept = null; try { kept = localStorage.getItem('site-theme'); } catch (x) { /* private window */ }
    if (!kept) setTheme(e.matches ? 'dark' : 'light');
  });

  /* ---------- menu and the current section ---------- */
  var nav = $('.site-nav'), menu = $('.menu-btn');
  function openMenu(on) { nav.classList.toggle('open', on); menu.setAttribute('aria-expanded', String(on)); }
  if (nav && menu) {
    menu.onclick = function () { openMenu(!nav.classList.contains('open')); };
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) openMenu(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.site-header')) openMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { openMenu(false); menu.focus(); } });
  }
  if (nav && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        all('a', nav).forEach(function (a) { a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    all('main section').forEach(function (s) { seen.observe(s); });
  }

  /* ---------- pop-ups ---------- */
  var dlg = $('#dlg');
  function closeDlg() { // shrink away first, then close
    if (dlg.classList.contains('closing')) return;
    if (root.classList.contains('still')) { dlg.close(); return; }
    dlg.classList.add('closing'); setTimeout(function () { dlg.close(); }, 230);
  }
  if (dlg && dlg.showModal) {
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeDlg(); });
    dlg.addEventListener('close', function () { dlg.classList.remove('closing'); });
    all('.card').forEach(function (card) {
      var sum = card.querySelector('summary');
      sum.setAttribute('role', 'button'); sum.setAttribute('aria-haspopup', 'dialog');
      sum.addEventListener('click', function (e) {
        e.preventDefault();
        var h = document.createElement('h2'), r = document.createElement('strong'), shut = document.createElement('button');
        h.id = 'dlg-title'; h.textContent = card.querySelector('h3').textContent;
        r.textContent = card.querySelector('em').textContent;
        shut.className = 'btn'; shut.textContent = 'Close'; shut.onclick = closeDlg;
        var more = Array.prototype.map.call(card.querySelector('.card__more').children, function (n) { return n.cloneNode(true); });
        dlg.firstElementChild.replaceChildren.apply(dlg.firstElementChild, [h, r].concat(more, shut));
        dlg.showModal(); dlg.scrollTop = 0; guide('hop');
      });
      card.addEventListener('pointerenter', function () { guide('look', true); });
      card.addEventListener('pointerleave', function () { guide('look', false); });
      card.addEventListener('focusin', function () { guide('look', true); });
      card.addEventListener('focusout', function () { guide('look', false); });
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });
  }

  /* ---------- the 3D guide: after the page itself has loaded ---------- */
  function script(src, hash) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = src; if (hash) { s.integrity = hash; s.crossOrigin = 'anonymous'; }
      s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  function noGuide() { root.classList.remove('guide'); root.style.removeProperty('--wall'); }
  window.noGuide = noGuide;
  function startGuide() {
    script(THREE_URL, THREE_HASH)
      .then(function () { return script('assets/js/guide-' + root.getAttribute('data-guide') + '.js'); })
      .then(function () { return script('assets/js/guide.js'); })
      .then(function () { if (!window.guide) noGuide(); })
      .catch(noGuide);
  }
  if (root.classList.contains('guide')) {
    var go = function () { (window.requestIdleCallback || setTimeout)(startGuide, { timeout: 1500 }); };
    document.readyState === 'complete' ? go() : addEventListener('load', go);
  }
})();
