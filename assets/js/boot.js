/* boot.js: runs in <head> before anything is painted. Sets the theme and the classes
   described at the top of site.css, so the page never flashes or jumps. */
(function () {
  var root = document.documentElement;
  function saved(key) { try { return localStorage.getItem('site-' + key); } catch (e) { return null; } }
  function media(q) { return window.matchMedia && matchMedia(q).matches; }
  var theme = saved('theme'), motion = saved('motion');
  root.setAttribute('data-theme', theme === 'dark' || theme === 'light' ? theme : media('(prefers-color-scheme: dark)') ? 'dark' : 'light');
  root.classList.add('js');
  if (motion ? motion === 'off' : media('(prefers-reduced-motion: reduce)')) root.classList.add('still');
  if (root.hasAttribute('data-guide') && !(navigator.connection && navigator.connection.saveData)) {
    try { if (document.createElement('canvas').getContext('webgl2')) root.classList.add('guide'); } catch (e) { /* no 3D: the picture is shown */ }
  }
})();
