/* Help Center topics open a new chat and send the problem; chat and Help Center slide side by side. */
(function () {
  'use strict';
  var ASK = {
    'Account ID': 'I have a problem with my Account ID. Please help me only with this. What should I do?',
    'Blocked account': 'I have a problem with a blocked account. Do not send any request yet. First tell me what you need from me, and help me only with this.',
    'Login issues': 'I have a problem signing in. Please help me only with this. What should I do?'
  };
  var watched = null;
  function move(n, a, b) { if (n.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) n.animate([{ translate: a }, { translate: b }], { duration: 300, easing: 'ease' }); }
  function own(page, deep) { return page.getAnimations ? page.getAnimations({ subtree: deep }).filter(function (a) { return !a.animationName && !a.transitionProperty; }) : []; }
  function watch() {
    var page = document.getElementById('aiPage');
    if (!page || page === watched) return;
    watched = page;
    var was = page.classList.contains('on');
    new MutationObserver(function () {
      var on = page.classList.contains('on');
      if (on === was) return;
      was = on;
      var hc = document.getElementById('hc'), beside = !!hc && !hc.hidden;
      page.style.borderRadius = beside ? '0' : '';
      if (!beside) return;
      if (on) {
        own(page, true).forEach(function (a) { a.cancel(); });
        if (page.getAnimations) page.getAnimations().forEach(function (a) { a.cancel(); });
        move(page, '100% 0', '0 0'); move(hc, '0 0', '-100% 0');
      } else {
        move(hc, '-100% 0', '0 0');
        Promise.resolve().then(function () {
          own(page, false).forEach(function (a) {
            a.effect.setKeyframes([{ translate: '0 0' }, { translate: '100% 0' }]);
            a.effect.updateTiming({ duration: 300, easing: 'ease' });
          });
        });
      }
    }).observe(page, { attributes: true, attributeFilter: ['class'] });
  }
  function chat(text) {
    var fab = document.getElementById('aiFab'), page = document.getElementById('aiPage');
    if (!fab || !page) return false;
    watch(); fab.click();
    var menu = page.querySelector('.ai-top button[title="Menu"]');
    if (menu) { menu.click(); var fresh = page.querySelector('.ai-menu button[title="New chat"]'); if (fresh) fresh.click(); }
    var box = page.querySelector('.ai-bar textarea'), send = page.querySelector('.ai-bar button');
    if (box && send) { box.value = text; send.click(); }
    return true;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (document.getElementById('hc')) watch();
    var topic = e.target.closest('#hc .c');
    var text = topic && ASK[topic.textContent.trim()];
    if (text && chat(text)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
document.head.appendChild(Object.assign(document.createElement('script'), { src: '/msg-pop.js' }));
document.head.appendChild(Object.assign(document.createElement('script'), { src: '/ptr.js' }));
