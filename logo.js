/* Logo settings: the one place for the site's logo.
   icon  = browser tab
   touch = iPhone home screen (must be a PNG)
   page  = header and login page ('' shows no logo)
   Android install and notifications use icon-192.png and icon-512.png
   (see manifest.webmanifest and sw.js): replace those files to change them. */
window.GX_LOGO = { icon: '/logo.svg', touch: '/icon-192.png', page: '/logo.svg' };

(function (L) {
  [['icon', L.icon], ['apple-touch-icon', L.touch]].forEach(function (p) {
    var link = document.querySelector('link[rel="' + p[0] + '"]');
    if (link && p[1]) link.href = p[1];
  });
  var head = document.querySelector('header .logo');
  if (head && L.page) {
    var img = new Image();
    img.src = L.page; img.alt = ''; img.height = 32;
    head.insertBefore(img, head.firstChild);
  }
})(window.GX_LOGO);
