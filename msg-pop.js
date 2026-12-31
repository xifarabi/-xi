/* Long-press message menu: round buttons that bounce out of the message.
   Reuses the menu built in site.js; remove the loader line in block-help.js to undo. */
(function () {
  'use strict';
  var css = document.createElement('style');
  css.textContent = '.cd-wrap.rp{background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}'
    + '.cd-wrap.rp:not(.show){pointer-events:none;transition:opacity 0s .6s,visibility 0s .6s}'
    + '.cd-wrap.rp:not(.show) .cd-sheet .cd-btn.ic{pointer-events:none}'
    + '.ch-msg.sel{filter:none}'
    /* read tick to the right of the time */
    + 'html #chPage #chList .ch-msg.ch-msg.ch-msg time{display:flex!important;align-items:center}'
    + 'html #chPage #chList .ch-msg time .tk{order:1}'
    + '.cd-wrap.rp .cd-sheet{position:fixed;inset:0;max-width:none;max-height:none;padding:0;overflow:visible;background:none;border:0;box-shadow:none;transform:none;transition:none;pointer-events:none}'
    + '.cd-wrap.rp .cd-sheet .cd-btn{display:none}'
    + '.cd-wrap.rp .cd-sheet .cd-btn.ic{display:flex;flex-direction:column;align-items:center;gap:5px;position:fixed;width:60px;margin:0;padding:0;background:none;border:0;color:#9a9a9a;text-shadow:0 0 4px #000;font-size:11px;font-weight:500;pointer-events:auto}'
    + '.cd-wrap.rp .cd-sheet .cd-btn.ic svg{box-sizing:border-box;width:48px;height:48px;padding:13px;border-radius:50%;background:#161616;border:1px solid rgba(255,255,255,.12)}'
    + '.cd-wrap.rp .cd-sheet .cd-btn.ic.danger{color:#c75050}';
  document.head.appendChild(css);

  var SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';

  function pop(wrap) {
    var sheet = wrap.querySelector('.cd-sheet'), msg = document.querySelector('.ch-msg.sel');
    if (!sheet || !msg || !sheet.querySelector('.cd-btn.ic')) return;
    var mine = msg.classList.contains('mine'), first = msg.firstChild;
    var text = !msg._v && first && first.nodeType === 3 ? first.nodeValue : '';

    if (text && navigator.share) {
      var s = document.createElement('button');
      s.type = 'button'; s.className = 'cd-btn ic';
      s.innerHTML = SHARE + '<span>Share</span>';
      s.addEventListener('click', function () {
        var c = sheet.querySelector('.cd-btn.cancel'); if (c) c.click();
        navigator.share({ text: text }).catch(function () {});
      });
      var del = Array.prototype.filter.call(sheet.querySelectorAll('.cd-btn.ic'), isDel)[0];
      sheet.insertBefore(s, del || null);
    }

    var list = sheet.querySelectorAll('.cd-btn.ic');
    Array.prototype.forEach.call(list, function (b) {
      var label = b.querySelector('span'), h = b.innerHTML;
      if (h.indexOf('<rect') > -1) label.textContent = 'Copy';
      else if (h.indexOf('M12 20h9') > -1) label.textContent = 'Edit';
      else if (isDel(b)) label.textContent = mine && b.classList.contains('danger') ? 'For all' : 'Delete';
    });
    wrap.classList.add('rp');

    var r = msg.getBoundingClientRect(), n = list.length, step = 60;
    var left = r.left + r.width / 2 - n * step / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - n * step - 8));
    var time = msg.querySelector('time');
    var under = Math.max(r.bottom, time ? time.getBoundingClientRect().bottom : 0);   // the time hangs below the bubble
    var top = Math.max(8, Math.min(under + 8, window.innerHeight - 72));
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    Array.prototype.forEach.call(list, function (b, i) {
      var x = left + i * step;
      b.style.left = x + 'px'; b.style.top = top + 'px';
      if (still || !b.animate) { b._back = null; return; }
      var dx = r.left + r.width / 2 - (x + step / 2), dy = r.top + r.height / 2 - (top + 24);
      b._back = 'translate(' + dx + 'px,' + dy + 'px) scale(.2)';
      b.animate(
        [{ transform: b._back, opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 450, delay: i * 80, easing: 'cubic-bezier(.3,1.9,.5,1)', fill: 'backwards' });
    });
  }
  /* Closing: the buttons go back into the message, last one first. */
  function close(wrap) {
    var list = wrap.querySelectorAll('.cd-btn.ic'), n = list.length;
    Array.prototype.forEach.call(list, function (b, i) {
      if (!b._back) { b.style.visibility = 'hidden'; return; }
      b.animate(
        [{ transform: 'none', opacity: 1 }, { transform: b._back, opacity: 0 }],
        { duration: 380, delay: (n - 1 - i) * 50, easing: 'cubic-bezier(.6,-.6,.7,1)', fill: 'both' });
    });
  }
  function isDel(b) { return b.innerHTML.indexOf('M3 6h18') > -1; }

  Array.prototype.forEach.call(document.querySelectorAll('.cd-wrap'), function (wrap) {
    var was = false;
    new MutationObserver(function () {
      var on = wrap.classList.contains('show');
      if (on === was) return;
      was = on;
      if (!on) { close(wrap); return; }
      wrap.classList.remove('rp');
      pop(wrap);
    }).observe(wrap, { attributes: true, attributeFilter: ['class'] });
  });
})();
