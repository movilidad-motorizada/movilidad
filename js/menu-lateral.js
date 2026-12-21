(function () {
  'use strict';
  const shell = document.getElementById('mmShell');
  const toggle = document.getElementById('mmToggle');
  const overlay = document.getElementById('mmOverlay');
  const mobile = window.matchMedia('(max-width: 760px)');
  if (!shell || !toggle || !overlay) return;
  function sync() {
    toggle.setAttribute('aria-expanded', String(mobile.matches ? shell.classList.contains('mm-mobile-open') : !shell.classList.contains('mm-collapsed')));
  }
  function closeMobile() { shell.classList.remove('mm-mobile-open'); overlay.hidden = true; sync(); }
  toggle.addEventListener('click', function () {
    if (mobile.matches) {
      shell.classList.toggle('mm-mobile-open');
      overlay.hidden = !shell.classList.contains('mm-mobile-open');
    } else {
      shell.classList.toggle('mm-collapsed');
    }
    sync();
  });
  overlay.addEventListener('click', closeMobile);
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeMobile(); });
  mobile.addEventListener('change', closeMobile);
  // El botón #cerrarSesionBtn y #nombreUsuario siguen gestionados por js/scriptUsuario.js.
  sync();
}());
