/* Logo settings: the one place for the site's logo.
   The main logo (header and login page) is drawn with code, not with an image.
   icon  = browser tab
   touch = iPhone home screen (must be a PNG)
   page  = keep '' so login.js adds no image; the logo is drawn below
   Android install and notifications use icon-192.png and icon-512.png
   (see manifest.webmanifest and sw.js): replace those files to change them. */
window.GX_LOGO = { icon: '/logo.svg', touch: '/icon-192.png', page: '' };

(function (L) {
  [['icon', L.icon], ['apple-touch-icon', L.touch]].forEach(function (p) {
    var link = document.querySelector('link[rel="' + p[0] + '"]');
    if (link && p[1]) link.href = p[1];
  });

  var PARTS = [
    '0 100%,52.26% 29.1%,75.64% 29.1%,49.61% 64.55%,75.64% 100%,52.26% 100%,37.82% 80.47%,23.38% 100%', /* x */
    '0 29.1%,23.38% 29.1%,35.17% 45.12%,23.58% 60.74%', /* x arm */
    '81.53% 3.91%,100% 25.98%,100% 100%,81.53% 100%', /* bar */
    '85.07% 0,100% 0,100% 17.58%' /* tip */
  ];

  function make(size) {
    var el = document.createElement('gx-logo');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'Galaxy');
    el.style.cssText = 'display:block;position:relative;flex:none;width:' + size + 'px;aspect-ratio:509/512';
    PARTS.forEach(function (points) {
      var part = document.createElement('gx-part');
      part.style.cssText = 'position:absolute;inset:0;background:#fff;-webkit-clip-path:polygon(' + points + ');clip-path:polygon(' + points + ')';
      el.appendChild(part);
    });
    return el;
  }

  /* header: the code logo takes the place of the old name */
  var head = document.querySelector('header .logo');
  if (head) {
    var old = head.querySelector('.xn');
    if (old) old.style.setProperty('display', 'none', 'important');
    head.insertBefore(make(32), head.firstChild);
  }

  /* login page: login.js builds it after the page loads */
  var login = document.getElementById('login');
  function addToLogin() {
    var host = document.getElementById('gx2');
    var form = host && host.shadowRoot && host.shadowRoot.querySelector('form');
    if (!form || form.querySelector('gx-logo')) return;
    var mark = make(72);
    mark.style.margin = '0 auto 18px';
    form.insertBefore(mark, form.firstChild);
  }
  if (login) new MutationObserver(addToLogin).observe(login, { childList: true });
})(window.GX_LOGO);
