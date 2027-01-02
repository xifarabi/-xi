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

  /* login page logo: drawn part by part, with a slowly turning galaxy behind it */
  function spiral() {
    var s = '', colors = ['#a78bfa', '#6aa8ff', '#f0abfc'];
    for (var a = 0; a < 3; a++) for (var i = 0; i < 34; i++) {
      var t = a * 2.094 + i * .13, d = 150 + i * 10 + (i * 37 + a * 11) % 30;
      s += '<circle cx="' + (255 + Math.cos(t) * d).toFixed(0) + '" cy="' + (256 + Math.sin(t) * d).toFixed(0) + '" r="' + (16 - i * .35).toFixed(1) + '" fill="' + colors[a] + '" opacity="' + (1 - i / 60).toFixed(2) + '"/>';
    }
    return '<g class="gxs">' + s + '</g>';
  }

  function drawn(size) {
    var el = document.createElement('gx-logo');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'Galaxy');
    el.style.cssText = 'display:block;flex:none;pointer-events:none;width:' + size + 'px;height:' + size + 'px';
    el.innerHTML = '<svg viewBox="0 0 509 512" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">'
      + '<style>.gxd{fill:#fff;stroke:#fff;stroke-width:8;stroke-dasharray:1;animation:gxDraw 1.4s ease-in-out both}'
      + '@keyframes gxDraw{0%{stroke-dashoffset:1;fill-opacity:0}65%{stroke-dashoffset:0;fill-opacity:0}100%{stroke-dashoffset:0;fill-opacity:1}}'
      + '.gxs{transform-origin:255px 256px;animation:gxSpin 14s linear infinite}@keyframes gxSpin{to{transform:rotate(360deg)}}'
      + '@media (prefers-reduced-motion:reduce){.gxd,.gxs{animation:none}}</style>'
      + spiral()
      + PARTS.map(function (points, i) {
        /* the same shapes as PARTS, from percent to the 509 x 512 drawing */
        var xy = points.split(',').map(function (p) {
          var n = p.split(' ');
          return (parseFloat(n[0]) * 5.09).toFixed(1) + ',' + (parseFloat(n[1]) * 5.12).toFixed(1);
        });
        return '<polygon class="gxd" pathLength="1" style="animation-delay:' + i * .2 + 's" points="' + xy.join(' ') + '"/>';
      }).join('') + '</svg>';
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
    var mark = drawn(72);
    mark.style.margin = '30px auto 48px';
    form.insertBefore(mark, form.firstChild);
  }
  if (login) new MutationObserver(addToLogin).observe(login, { childList: true });
})(window.GX_LOGO);
document.head.appendChild(Object.assign(document.createElement('script'), { src: '/stars.js' }));
