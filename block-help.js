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

/* New password page (built by login.js): "Log out of all other devices" ring under the button. */
(function () {
  'use strict';
  var host = document.getElementById('gxReset');
  var go = host && host.shadowRoot && host.shadowRoot.querySelector('.go');
  if (!go || !window.GOYAME_CLIENT) return;

  var style = document.createElement('style');
  style.textContent = '.others{display:flex;align-items:center;gap:12px;min-height:48px;margin-top:10px;color:#fff;font-size:14px;cursor:pointer;-webkit-tap-highlight-color:transparent}'
    + '.others input{position:absolute;opacity:0;width:1px;height:1px;padding:0}'
    + '.ring{position:relative;flex:none;width:24px;height:24px;border-radius:50%;border:2px solid #8a8a96}'
    + '.ring:after{content:"";position:absolute;left:4px;top:4px;width:12px;height:12px;border-radius:50%;background:#fff;transform:scale(0);transition:transform .18s}'
    + '.others input:checked+.ring{border-color:#fff}.others input:checked+.ring:after{transform:scale(1)}'
    + '.others input:focus-visible+.ring{outline:2px solid #fff;outline-offset:2px}';
  host.shadowRoot.appendChild(style);

  var label = document.createElement('label');
  label.className = 'others';
  label.innerHTML = '<input type="checkbox"><span class="ring" aria-hidden="true"></span><span>Log out of all other devices</span>';
  go.parentNode.insertBefore(label, go.nextSibling);
  var tick = label.querySelector('input');

  window.GOYAME_CLIENT().then(function (c) {
    var update = c.auth.updateUser.bind(c.auth);
    var saved = null; /* set once the password is saved, so a retry only repeats the log out */
    c.auth.updateUser = function (attributes, options) {
      if (!host.isConnected || !attributes || !attributes.password) return update(attributes, options);
      return (saved ? Promise.resolve(saved) : update(attributes, options)).then(function (r) {
        if (r.error || !tick.checked) return r;
        saved = r;
        return c.auth.signOut({ scope: 'others' }).then(function (out) {
          if (out.error) return { error: { message: 'Password changed, but other devices were not logged out. Please try again.' } };
          return r;
        });
      });
    };
  }).catch(function () {});
})();
