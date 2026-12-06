/* Instalación, actualizaciones y estado de conexión de Control de Taller. */
(function () {
  'use strict';
  var DAY = 864e5;
  var deferred = null, hadController = false, refreshing = false, bannerEl = null, installBtn = null;

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function standalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function dismissed(key, days) {
    var t = parseInt(store(key) || '0', 10);
    return t && Date.now() - t < days * DAY;
  }

  /* ---------- estilos (usan los colores de la app) ---------- */
  var st = document.createElement('style');
  st.textContent =
    '.pwa-banner{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:45;width:calc(100% - 32px);max-width:460px;' +
    'background:var(--surface,#fff);color:var(--ink,#17212b);border:1px solid var(--line,#dce1e5);border-radius:14px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.22);display:flex;flex-direction:column;gap:10px}' +
    '.pwa-banner b{font-family:var(--font-display,inherit);font-size:1rem}' +
    '.pwa-banner p{margin:0;color:var(--muted,#586571);font-size:.9rem}' +
    '.pwa-banner .pwa-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}' +
    '.pwa-chip{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:44;background:var(--ink,#17212b);color:var(--bg,#fff);' +
    'font-size:.82rem;font-weight:600;padding:6px 14px;border-radius:999px;max-width:calc(100% - 32px);text-align:center}' +
    '#pwa-install{white-space:nowrap}' +
    '@media (max-width:599px){#pwa-install{display:none}}' +
    '@media (max-width:899px){.pwa-banner{bottom:calc(76px + env(safe-area-inset-bottom,0px))}}' +
    '@media (prefers-reduced-motion:no-preference){.pwa-banner{animation:pwain .25s ease-out}@keyframes pwain{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}}';
  document.head.appendChild(st);

  /* ---------- aviso emergente ---------- */
  function hideBanner() { if (bannerEl) { bannerEl.remove(); bannerEl = null; } }
  function showBanner(title, text, buttons) {
    hideBanner();
    var el = document.createElement('div');
    el.className = 'pwa-banner';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', title);
    var b = document.createElement('b'); b.textContent = title;
    var p = document.createElement('p'); p.textContent = text;
    var row = document.createElement('div'); row.className = 'pwa-actions';
    buttons.forEach(function (d) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn' + (d.primary ? ' primary' : '');
      btn.textContent = d.label;
      btn.addEventListener('click', d.fn);
      row.appendChild(btn);
    });
    el.appendChild(b); el.appendChild(p); el.appendChild(row);
    document.body.appendChild(el);
    bannerEl = el;
  }

  /* ---------- instalación ---------- */
  function runInstall() {
    if (!deferred) return;
    var d = deferred;
    deferred = null;
    hideBanner();
    d.prompt();
    if (d.userChoice) d.userChoice.then(function (c) {
      if (c && c.outcome !== 'accepted') store('pwa-install-dismissed', String(Date.now()));
      syncInstallBtn();
    });
  }
  function syncInstallBtn() {
    if (installBtn) installBtn.hidden = !(deferred && !standalone());
  }
  function mountInstallBtn() {
    var host = document.querySelector('.top .hr') || document.querySelector('.top-in');
    if (!host) return;
    installBtn = document.createElement('button');
    installBtn.type = 'button';
    installBtn.className = 'btn sm';
    installBtn.id = 'pwa-install';
    installBtn.textContent = 'Instalar app';
    installBtn.hidden = true;
    installBtn.addEventListener('click', runInstall);
    host.insertBefore(installBtn, host.firstChild);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    syncInstallBtn();
    if (!standalone() && !dismissed('pwa-install-dismissed', 14)) {
      setTimeout(function () {
        if (!deferred || bannerEl) return;
        showBanner('Instala Control de Taller',
          'Ábrelo como una app, desde tu pantalla de inicio y sin internet. Tus datos se quedan en este dispositivo.',
          [{ label: 'Ahora no', fn: function () { store('pwa-install-dismissed', String(Date.now())); hideBanner(); } },
           { label: 'Instalar', primary: true, fn: runInstall }]);
      }, 4000);
    }
  });
  window.addEventListener('appinstalled', function () {
    deferred = null; hideBanner(); syncInstallBtn(); persist();
  });

  if (isIOS() && !standalone() && !dismissed('pwa-ios-dismissed', 30)) {
    setTimeout(function () {
      if (bannerEl) return;
      showBanner('Instala Control de Taller',
        'Toca el botón Compartir de Safari y elige «Agregar a pantalla de inicio» para abrirlo como una app.',
        [{ label: 'Entendido', primary: true, fn: function () { store('pwa-ios-dismissed', String(Date.now())); hideBanner(); } }]);
    }, 5000);
  }

  /* ---------- almacenamiento persistente ---------- */
  function persist() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persisted().then(function (p) { if (!p) navigator.storage.persist(); });
      }
    } catch (e) {}
  }
  if (standalone()) persist();
  window.addEventListener('click', function once() { window.removeEventListener('click', once); persist(); }, { once: true });

  /* ---------- estado de conexión ---------- */
  var chip = null, chipTimer = null;
  function setOnline(on) {
    clearTimeout(chipTimer);
    if (chip) { chip.remove(); chip = null; }
    chip = document.createElement('div');
    chip.className = 'pwa-chip';
    chip.setAttribute('role', 'status');
    chip.textContent = on ? 'Conexión restablecida' : 'Sin conexión: todo se guarda en este dispositivo';
    document.body.appendChild(chip);
    if (on) chipTimer = setTimeout(function () { if (chip) { chip.remove(); chip = null; } }, 2500);
  }
  window.addEventListener('offline', function () { setOnline(false); });
  window.addEventListener('online', function () { setOnline(true); });
  if (navigator.onLine === false) setOnline(false);

  /* ---------- service worker y actualizaciones ---------- */
  function notifyUpdate(worker) {
    showBanner('Hay una versión nueva',
      'Actualiza para usar las mejoras. Guarda lo que estés capturando antes de continuar.',
      [{ label: 'Después', fn: hideBanner },
       { label: 'Actualizar', primary: true, fn: function () { worker.postMessage({ type: 'SKIP_WAITING' }); } }]);
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || refreshing) { hadController = true; return; }
      refreshing = true;
      location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) notifyUpdate(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && navigator.serviceWorker.controller) notifyUpdate(w);
          });
        });
        var check = function () { reg.update().catch(function () {}); };
        setInterval(check, 60 * 60 * 1000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
      }).catch(function () {});
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountInstallBtn);
  else mountInstallBtn();
})();
