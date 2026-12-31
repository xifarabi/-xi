/* Pull down at the top of any page to reload, with a spinning circle.
   Remove the loader line in block-help.js to undo. */
(function () {
  'use strict';
  var NEED = 70, sx = 0, sy = 0, dist = 0, state = 0;   // 0 idle, 1 watching, 2 pulling, 3 reloading
  var css = document.createElement('style');
  css.textContent = 'html,body{overscroll-behavior-y:none}'
    + '#gxPtr{position:fixed;left:50%;top:env(safe-area-inset-top,0px);z-index:2147483647;width:40px;height:40px;margin-left:-20px;border-radius:50%;background:#1f1f1f;border:1px solid #3a3a3a;box-sizing:border-box;display:flex;align-items:center;justify-content:center;pointer-events:none;transform:translateY(-60px);visibility:hidden}'
    + '#gxPtr i{width:20px;height:20px;border-radius:50%;box-sizing:border-box;border:2.5px solid #555;border-top-color:#eee}'
    + '#gxPtr.go i{animation:gxSpin .7s linear infinite}'
    + '@keyframes gxSpin{to{transform:rotate(360deg)}}';
  document.head.appendChild(css);
  var box = document.createElement('div');
  box.id = 'gxPtr';
  box.setAttribute('aria-hidden', 'true');
  box.appendChild(document.createElement('i'));
  document.body.appendChild(box);

  /* true when nothing under the finger can still scroll up */
  function atTop(n) {
    for (; n && n.nodeType === 1; n = n.parentElement) {
      if (n.matches('input,textarea,select,canvas,video,[contenteditable=true],.cd-wrap')) return false;
      if (n.scrollHeight > n.clientHeight + 1 && n.scrollTop > 0 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return false;
    }
    return (window.scrollY || 0) <= 0;
  }
  function show(y) {
    box.style.visibility = 'visible';
    box.style.transform = 'translateY(' + (y - 48) + 'px)';
    box.firstChild.style.transform = 'rotate(' + y * 4 + 'deg)';
  }
  function hide() {
    state = 0; dist = 0;
    box.style.transition = 'transform .25s,visibility 0s .25s';
    box.style.transform = 'translateY(-60px)';
    box.style.visibility = 'hidden';
  }

  document.addEventListener('touchstart', function (e) {
    if (state === 3) return;
    if (e.touches.length !== 1 || !atTop(e.target)) { if (state === 2) hide(); state = 0; return; }
    state = 1; dist = 0;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true, capture: true });

  document.addEventListener('touchmove', function (e) {
    if (state !== 1 && state !== 2) return;
    var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if (e.touches.length !== 1) { hide(); return; }
    if (state === 1) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (dy <= 0 || dy < Math.abs(dx) * 1.5) { state = 0; return; }   // sideways or upward: not ours
      state = 2; box.style.transition = 'none';
    }
    if (e.cancelable) e.preventDefault();
    dist = Math.max(0, Math.min(110, dy * 0.5));
    show(dist);
  }, { passive: false, capture: true });

  function end(e) {
    if (state === 3) return;
    if (state !== 2 || e.type === 'touchcancel' || dist < NEED) { if (state === 2) hide(); state = 0; return; }
    state = 3;
    box.style.transition = 'transform .2s';
    box.style.transform = 'translateY(20px)';
    box.firstChild.style.transform = '';
    box.classList.add('go');
    setTimeout(function () { location.reload(); }, 500);
  }
  document.addEventListener('touchend', end, { passive: true, capture: true });
  document.addEventListener('touchcancel', end, { passive: true, capture: true });
  window.addEventListener('pageshow', function () { box.classList.remove('go'); hide(); });
})();
