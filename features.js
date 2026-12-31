/* features.js: AI chat, help, search and notifications. */


/* ==================== site-fixes.js ==================== */
try { (function () {
/* Small fixes and add-ons, loaded by config.js. */
(function () {
  /* the video background was removed: forget what older visits saved */
  try {
    localStorage.removeItem('bgVideo');
    localStorage.removeItem('bgFrame');
    sessionStorage.removeItem('bgTime');
  } catch (e) {}

  /* typing boxes without a name get one for screen readers */
  window.addEventListener('load', function () {
    [].forEach.call(document.querySelectorAll('input,textarea'), function (f) {
      if (f.type !== 'hidden' && !f.getAttribute('aria-label') && !(f.labels && f.labels.length)) f.setAttribute('aria-label', f.placeholder || 'Text');
    });
  });
})();

/* AI chatbot on the home page (see ai-bot.js).
   Its voice (read aloud) is switched off: no listen icon and no menu row for it. */
(function () {
  try { localStorage.setItem('gx_ai_auto', 'false'); } catch (e) {}
  var css = document.createElement('style');
  css.textContent = '#aiPage button[aria-label="Listen"],#aiPage .ai-menu button[aria-label^="Read aloud"]{display:none!important}';
  document.head.appendChild(css);
})();

/* Social links page: moving row of grey logos (see social-strip.js). */

/* Search: the bar opens from the search button leftwards up to the logo, and the results slide in from the right.
   Closing is the opposite: the results slide away to the right, then the bar shrinks back into the button.
   The searching itself is unchanged (chat.js). A found user has a message icon instead of the save button. */
(function () {
  var icon = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'black\' stroke-width=\'2\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M21 12a8 8 0 0 1-11.6 7L4 20l1.2-4.6A8 8 0 1 1 21 12z\'/%3E%3C/svg%3E") center/contain no-repeat';
  var css = document.createElement('style');
  css.textContent =
    /* the logo and the settings button stay on screen */
    'body.in-app.on-search header{display:block}body.in-app.on-search .sp-tab{display:flex}'
    + '#search{animation:none!important}'
    + 'body.on-search .su-stage{position:fixed;top:26px;left:73px;right:66px;width:auto;max-width:none;margin:0;gap:0;z-index:3500;animation:gxOpen .45s cubic-bezier(.22,1,.36,1)}'
    + '@keyframes gxOpen{from{left:calc(100% - 108px)}}'
    + 'body.on-search .su-stage .su-search{height:42px;padding:0 42px 0 14px;background:#000}'
    /* the back button becomes the close cross at the end of the bar */
    + 'body.on-search .su-stage .sr-back{position:absolute;top:1px;right:1px;z-index:2;width:40px;height:40px;border:0;background:none}'
    + 'body.on-search .su-stage .sr-back svg{display:none}body.on-search .su-stage .sr-back::after{content:"\\2715";font-size:15px}'
    + 'body.on-search #suRes{animation:gxSlide .55s cubic-bezier(.16,1,.3,1)}'
    + '@keyframes gxSlide{from{transform:translateX(100%)}}'
    /* closing */
    + 'body.on-search.gx-closing #suRes{animation:none;transform:translateX(110%);transition:transform .4s ease-in}'
    + 'body.on-search.gx-closing .su-stage{animation:none;left:calc(100% - 108px);transition:left .4s cubic-bezier(.22,1,.36,1) .12s}'
    + 'body.on-search.gx-closing .su-stage .su-search{padding:0;overflow:hidden}'
    + 'body.on-search.gx-closing .su-search>*,body.on-search.gx-closing .su-stage .sr-back{opacity:0;transition:opacity .2s}'
    + '#suRes .su-card .su-save{display:none}'
    + '#suRes .su-card[role="button"]::after{content:"";flex:none;width:22px;height:22px;margin:0 6px 0 auto;background:rgba(255,255,255,.8);-webkit-mask:' + icon + ';mask:' + icon + '}';
  document.head.appendChild(css);

  var tab = document.getElementById('srTab'), box = document.getElementById('suIn'), back = document.getElementById('srBack');
  if (tab && box) tab.addEventListener('click', function () {
    document.body.classList.remove('gx-closing');
    setTimeout(function () { box.focus(); }, 0);
  });

  /* the cross: play the closing animation first, then let chat.js close the page */
  var closing = false, ready = false;
  if (back) document.addEventListener('click', function (e) {
    if (!back.contains(e.target) || ready) return;
    e.stopPropagation();
    if (closing) return;
    closing = true;
    box.blur();
    document.body.classList.add('gx-closing');
    setTimeout(function () {
      ready = true; back.click(); ready = false; closing = false;
      setTimeout(function () { document.body.classList.remove('gx-closing'); }, 300);
    }, 540);
  }, true);
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== su-back.js ==================== */
try { (function () {
/* Chat: a newly arrived message from the other person appears a few words at a time.
   Messages already there when the chat opens (.static) and voice messages are left as they are.
   When many arrive together only two are animated at a time, the rest appear at once, so the page stays fast.
   When it has finished, the original text node is put back, so copy and edit in chat.js work as before. */
(function () {
  'use strict';
  var list = document.getElementById('chList');
  if (!list || !window.MutationObserver) return;

  var css = document.createElement('style');
  css.textContent = '.ch-words span{animation:chWords .6s ease-out both}@keyframes chWords{from{opacity:0}}'
    /* blurring behind every bubble is heavy with many messages, and cannot be seen on black */
    + '#chPage .ch-msg{-webkit-backdrop-filter:none;backdrop-filter:none}';
  document.head.appendChild(css);

  var running = 0;
  function reveal(msg) {
    var text = msg.firstChild;
    if (running >= 2 || !text || text.nodeType !== 3) return;
    var words = text.nodeValue.match(/\s*\S+\s*/g);
    if (!words || words.length < 4) return;
    var box = document.createElement('span'), i = 0;
    /* long messages take bigger steps, so no message needs more than 20 */
    var size = Math.max(3, Math.ceil(words.length / 20));
    var near = list.scrollHeight - list.scrollTop - list.clientHeight < 150;
    running++;
    box.className = 'ch-words';
    msg.replaceChild(box, text);
    (function step() {
      var part = document.createElement('span');
      part.textContent = words.slice(i, i + size).join('');
      box.appendChild(part);
      i += size;
      if (near) list.scrollTop = list.scrollHeight;
      if (i < words.length && msg.parentNode) setTimeout(step, 300);
      else setTimeout(function () { running--; if (box.parentNode === msg) msg.replaceChild(text, box); }, 600);
    })();
  }

  new MutationObserver(function (changes) {
    changes.forEach(function (change) {
      change.addedNodes.forEach(function (node) {
        var c = node.classList;
        if (c && c.contains('ch-msg') && c.contains('their') && !c.contains('static') && !c.contains('voice')) reveal(node);
      });
    });
  }).observe(list, { childList: true });
})();

/* Chat: the time (with AM/PM) sits on the bottom border of a message when the bubble is wide enough for it,
   and just under the bubble when it is not (very short messages). Only voice messages show the profile
   picture, and the length of a voice message stands next to its play button. */
(function () {
  'use strict';
  var list = document.getElementById('chList');
  if (!list || !window.MutationObserver) return;

  var css = document.createElement('style');
  css.textContent = '#chList{padding-bottom:30px}'
    + '#chList .ch-msg{position:relative;margin-bottom:10px}'
    + '#chList .ch-msg:not(.voice){padding:6px 13px 9px}'
    /* the black behind the time cuts the border line, leaving a small gap on both sides */
    + '#chList .ch-msg time{position:absolute;right:12px;bottom:-8px;left:auto;display:block;height:14px;margin:0;padding:0 7px;'
    + 'background:#000;color:#bbb;opacity:1;font-size:0;line-height:14px;white-space:nowrap}'
    + '#chList .ch-msg time::after{content:attr(data-h);font-size:11px}'
    + '#chList .ch-msg time i{font-size:11px}'
    /* too narrow for the time: it goes under the bubble */
    + '#chList .ch-msg.gx-out{margin-bottom:18px}'
    + '#chList .ch-msg.gx-out time{top:calc(100% + 3px);bottom:auto;right:0;padding:0 3px}'
    + '#chList .ch-msg.gx-out.their time{right:auto;left:0}'
    /* voice: the picture, a bit more than half outside, with the time beside it */
    + '#chList .ch-msg.voice{min-width:268px;margin-bottom:18px;padding:8px 12px 14px}'
    + '#chList .ch-msg.voice time{right:48px}'
    + '#chList .ch-msg .vc-ava{position:absolute;right:14px;bottom:-21px;width:30px;height:30px}'
    + '#chList .ch-msg .vc-ava .av{width:30px;height:30px;font-size:13px;background-color:#000}'
    + '#chList .vc-line .vc-dur{flex:none;margin:0}';
  document.head.appendChild(css);

  /* does the time fit on the border? checked again whenever the bubble changes size */
  function fit(msg) {
    var time = msg.querySelector('time');
    if (!time || !msg.offsetWidth || msg.classList.contains('voice')) return;
    msg.classList.toggle('gx-out', msg.offsetWidth < time.offsetWidth + 26);
  }
  var sizes = window.ResizeObserver && new ResizeObserver(function (all) {
    all.forEach(function (one) { fit(one.target); });
  });

  function dress(msg) {
    var time = msg.querySelector('time'), date = new Date(msg.dataset.t);
    /* kept in an attribute, so it stays when chat.js writes the time again (sent, edited) */
    if (time && !isNaN(date)) time.setAttribute('data-h', date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
    if (msg.classList.contains('voice')) {
      var line = msg.querySelector('.vc-line'), length = msg.querySelector('.vc-dur');
      if (line && length) line.insertBefore(length, line.querySelector('.vc-track'));
    } else {
      fit(msg);
      if (sizes) sizes.observe(msg);
    }
  }

  function isMessage(node) { return node.classList && node.classList.contains('ch-msg'); }
  [].filter.call(list.children, isMessage).forEach(dress);
  new MutationObserver(function (changes) {
    changes.forEach(function (change) {
      [].filter.call(change.addedNodes, isMessage).forEach(dress);
    });
  }).observe(list, { childList: true });
})();

/* Scheduled number change on the profile (see number-change.js). */
}).call(window); } catch (e) { console.error(e); }


/* ==================== ai-anim.js ==================== */
try { (function () {
/* Animations for the AI chat (ai-bot.js). No colour changes. Loaded by config.js.
   Open: the page comes into focus, then its parts rise one by one.
   Close: the page slides out to the right. The two top corners are slightly rounded.
   Arrows: the send arrow flies up when a message is sent; the back arrow is a thin chevron that nudges left.
   To remove, delete this file and its name in config.js. */
(function () {
  'use strict';
  var watching = false, shut = null, wasOn = false, loggedOut = false;
  var SEND = 'M12 19V5M6 11l6-6 6 6';

  function reset(page) {
    page.style.display = '';
    page.style.pointerEvents = '';
    if (shut) { var a = shut; shut = null; a.cancel(); }
  }

  /* ai-bot.js hides the page at once by removing the class "on" (Back arrow or the phone's back):
     keep it on screen until it has slid out */
  function close(page) {
    if (loggedOut) return;
    page.style.display = 'flex';
    page.style.pointerEvents = 'none';
    var shadow = '-24px 0 40px rgba(0,0,0,.6)';
    shut = page.animate(
      [{ translate: '0 0', boxShadow: shadow }, { translate: '108% 0', boxShadow: shadow }],
      { duration: 220, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' });
    shut.onfinish = function () { reset(page); };
  }

  var round = document.createElement('style');
  round.textContent = 'html #aiPage{border-radius:22px 22px 0 0;overflow:hidden}';
  document.head.appendChild(round);

  /* new shapes for the two arrows; ai-bot.js redraws the send icon after every answer */
  function shapes(page) {
    var back = page.querySelector('.ai-top button path'), send = page.querySelector('.ai-bar button path');
    if (back) { back.setAttribute('d', 'M15 18l-6-6 6-6'); back.style.strokeWidth = '2.4'; }
    if (send && send.getAttribute('d') === SEND) send.style.strokeWidth = '2.4';
  }

  function watch(page) {
    if (watching) return;
    watching = true;
    wasOn = page.classList.contains('on');
    new MutationObserver(function () {
      var on = page.classList.contains('on');
      if (on === wasOn) return;
      wasOn = on;
      if (on) reset(page); else close(page);
    }).observe(page, { attributes: true, attributeFilter: ['class'] });
    var send = page.querySelector('.ai-bar button');
    if (send) new MutationObserver(function () { shapes(page); }).observe(send, { childList: true });
    shapes(page);
  }

  /* the button turns into Stop at once, so a copy of the arrow does the flying on top of it */
  function fly(button) {
    var icon = button.querySelector('svg'), r = button.getBoundingClientRect();
    if (!icon || !button.animate) return;
    var look = getComputedStyle(button), ghost = document.createElement('span'), copy = icon.cloneNode(true);
    ghost.style.cssText = 'position:fixed;z-index:9000;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:50%;pointer-events:none;'
      + 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;background:' + look.backgroundColor + ';color:' + look.color;
    copy.style.cssText = 'width:21px;height:21px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round';
    ghost.appendChild(copy);
    document.body.appendChild(ghost);
    copy.animate(
      [{ translate: '0 0', opacity: 1 }, { translate: '0 -40px', opacity: 0, offset: 0.45 }, { translate: '0 40px', opacity: 0, offset: 0.5 }, { translate: '0 0', opacity: 1 }],
      { duration: 550, easing: 'ease-in-out' }).onfinish = function () { ghost.remove(); };
  }

  /* capture: runs before ai-bot.js reads the text and changes the icon */
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var send = e.target.closest('#aiPage .ai-bar button');
    if (send) {
      var box = document.querySelector('#aiPage textarea'), path = send.querySelector('path');
      if (box && box.value.trim() && path && path.getAttribute('d') === SEND) fly(send);
      return;
    }
    var back = e.target.closest('#aiPage .ai-top button:first-child');
    var arrow = back && back.querySelector('svg');
    if (arrow && arrow.animate) arrow.animate([{ translate: '0' }, { translate: '-9px' }, { translate: '0' }], { duration: 550, easing: 'ease-in-out' });
  }, true);

  /* no closing animation on log out */
  window.addEventListener('galaxy:logout', function () { loggedOut = true; });

  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#aiFab')) return;
    var page = document.getElementById('aiPage');
    if (!page || !page.animate) return;
    loggedOut = false;
    reset(page);
    watch(page);
    page.animate(
      [{ opacity: 0, filter: 'blur(18px)', scale: '1.08' }, { opacity: 1, filter: 'blur(0px)', scale: '1' }],
      { duration: 550, easing: 'ease-out' });
    /* only the last few messages, so a long chat does not wait */
    var parts = [].slice.call(page.querySelectorAll('.ai-list > *'), -6)
      .concat([].slice.call(page.querySelectorAll('.ai-note, .ai-bar')));
    parts.forEach(function (n, i) {
      n.animate(
        [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }],
        { duration: 420, delay: 280 + i * 100, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  });
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== chat-typing.js ==================== */
try { (function () {
/* Chat look. Loaded by config.js.
   Blue-purple message boxes with the time just below, outside the box.
   While the other person types, a small box with three fading dots shows on the left, then grows smoothly into the message.
   My own new message grows out of its bottom right corner.
   Online / last active are not shown. Voice messages are left as they are.
   Nothing in Supabase is touched. To go back to the older looks, delete this file and its name in config.js. */
(function () {
  'use strict';
  var list = document.getElementById('chList'), theirs = document.getElementById('chTyping');
  if (!list || !theirs) return;

  var msg = 'html #chPage #chList .ch-msg:not(.voice)';
  var dots = 'html #chPage #chTyping';
  var css = document.createElement('style');
  css.textContent = msg + '{position:relative!important;border:0!important;border-radius:19px!important;box-shadow:none!important;'
    + '-webkit-backdrop-filter:none!important;backdrop-filter:none!important;animation:none!important;'
    + 'text-align:left!important;padding:7px 13px!important;margin-bottom:18px!important}'
    + msg + '.their{background:linear-gradient(125deg,#9cc4ff,#c9a0fb 62%,#b3a6fa)!important;color:#14102a!important;border-bottom-left-radius:5px!important}'
    + msg + '.mine{background:linear-gradient(125deg,#4b55a8,#6d4698)!important;color:#fff!important;border-bottom-right-radius:5px!important}'
    /* the time sits under the box with a small gap */
    + msg + ' time{position:absolute!important;top:calc(100% + 2px)!important;bottom:auto!important;display:block!important;height:14px!important;'
    + 'margin:0!important;padding:0!important;background:none!important;color:#999!important;opacity:1!important;line-height:14px!important;white-space:nowrap!important}'
    + msg + '.mine time{right:4px!important;left:auto!important}'
    + msg + '.their time{left:4px!important;right:auto!important}'
    /* typing box */
    + dots + ':not([hidden]){display:flex!important;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;flex:none;align-self:flex-start;'
    + 'width:62px!important;height:36px!important;margin:4px auto 6px 14px!important;padding:0!important;border:0!important;box-shadow:none!important;'
    + 'border-radius:19px 19px 19px 5px!important;background:linear-gradient(125deg,#9cc4ff,#c9a0fb 62%,#b3a6fa)!important}'
    + dots + ' span{display:block!important;width:7px!important;height:7px!important;margin:0!important;border-radius:50%!important;clip-path:none!important;'
    + 'background:#14102a!important;transform:none!important;animation:gxFade 1.2s ease-in-out infinite!important}'
    + dots + ' span:nth-child(2){animation-delay:-.83s!important}' + dots + ' span:nth-child(3){animation-delay:-.66s!important}'
    + '@keyframes gxFade{0%,100%{opacity:.2}50%{opacity:1}}'
    + '@media (prefers-reduced-motion:reduce){' + dots + ' span{animation:none!important}}'
    /* no online or last active anywhere */
    + 'html #chSt,html .st-on:not(.pv-seen),html .pv-seen,html .su-row .seen{display:none!important}';
  document.head.appendChild(css);

  /* chat.js writes "number · Active ... ago" in the chat header: keep only the number */
  var no = document.getElementById('chNo');
  if (no) new MutationObserver(function () {
    var only = no.textContent.split('  ·  ')[0];
    if (only !== no.textContent) no.textContent = only;
  }).observe(no, { childList: true });

  /* when did the typing box leave the screen? */
  var typedAt = 0;
  function note(records) {
    if (!theirs.hidden) typedAt = 0;
    /* oldValue null = the box was on screen until this change */
    else if (records.some(function (r) { return r.oldValue === null; })) typedAt = Date.now();
  }
  var watch = new MutationObserver(note);
  watch.observe(theirs, { attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });

  function still(m) {
    return !m.animate || !m.offsetWidth || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* their message opens from the size of the typing box, out of its bottom left corner */
  function grow(m) {
    if (still(m)) return;
    var x = Math.max(0, m.offsetWidth - 62) + 'px', y = Math.max(0, m.offsetHeight - 36) + 'px';
    m.animate([{ clipPath: 'inset(' + y + ' ' + x + ' 0px 0px round 19px)' }, { clipPath: 'inset(0px 0px 0px 0px round 19px 19px 19px 5px)' }],
      { duration: 500, easing: 'cubic-bezier(.22,1,.36,1)' });
  }

  /* my message grows out of its bottom right corner */
  function send(m) {
    if (still(m)) return;
    m.style.transformOrigin = '100% 100%';
    m.animate([{ transform: 'scale(.2)', opacity: 0 }, {}], { duration: 500, easing: 'cubic-bezier(.22,1,.36,1)' });
  }

  /* "static" keeps the older entrance and word-by-word effects off new messages */
  var add = list.appendChild;
  list.appendChild = function (m) {
    var c = m.classList;
    var fresh = c && c.contains('ch-msg') && !c.contains('static') && !c.contains('voice');
    if (c && c.contains('ch-msg') && !c.contains('voice')) c.add('static');
    var out = add.call(list, m);
    if (fresh && c.contains('their')) {
      /* chat.js hides the typing box just before adding the message, so read that change now */
      var pending = watch.takeRecords();
      if (pending.length) note(pending);
      if (Date.now() - typedAt < 1500) { typedAt = 0; grow(m); }
    } else if (fresh && c.contains('mine')) send(m);
    return out;
  };
})();
}).call(window); } catch (e) { console.error(e); }




/* ==================== ai-bot.js ==================== */
try { (function () {
/* Gemini chatbot on the home page. Answers come from Google Gemini through the Supabase Edge Function "gemini-chat"
   (the Gemini key stays on the server). Loaded by bg-video.js.
   Three-dot menu: new chat, older chats, search, copy, share, text size, read aloud, delete.
   Chats are kept on this device until log out. */
(function () {
  'use strict';
  var home = document.getElementById('success');
  if (!home || document.getElementById('aiFab')) return;

  var css = document.createElement('style');
  css.textContent = '#aiFab{position:fixed;right:18px;bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:3400;display:none;width:62px;height:62px;padding:0;border-radius:50%;background:#000;color:#fff;border:1px solid #555;transition:transform .15s}'
    + '#aiFab:active{transform:scale(.88)}'
    + 'body.in-app:has(#success:not(.hidden)):not(.ch-open):not(.on-search):not(.sp-open):not(.pf-open) #aiFab{display:flex;align-items:center;justify-content:center}'
    + '#aiFab svg{width:100%;height:100%}#aiFab path{fill:#fff;transform-box:fill-box;transform-origin:center;animation:aiFloat 1.8s ease-in-out infinite}'
    + '#aiFab path+path{animation-delay:.35s}@keyframes aiFloat{50%{translate:0 -4px}}'
    + '#aiPage{position:fixed;left:0;right:0;top:0;height:100%;z-index:4250;display:none;flex-direction:column;background:#212121;color:#ececec}'
    + '#aiPage.on{display:flex;animation:aiUp .25s ease-out}@keyframes aiUp{from{opacity:0;translate:0 24px}}'
    + '#aiPage [hidden]{display:none!important}'
    + '#aiPage button{display:flex;align-items:center;justify-content:center;width:40px;height:40px;flex:none;margin:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;filter:none;color:inherit;font:inherit;transition:transform .15s,background-color .2s}'
    + '#aiPage button:active{transform:scale(.82);background:#444}'
    + '#aiPage button svg{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
    + '.ai-top{display:flex;align-items:center;gap:8px;padding:18px 10px 8px;font-size:18px;font-weight:700}.ai-top span{flex:1;text-align:left}'
    + '#aiPage .ai-find{flex:none;margin:0 12px 6px;padding:9px 16px;border:0;border-radius:20px;outline:0;background:#303030;color:inherit;font:inherit;font-size:16px}'
    + '#aiPage .ai-menu{position:absolute;top:64px;right:10px;z-index:2;width:240px;max-height:70%;overflow-y:auto;padding:6px;border-radius:16px;background:#303030;box-shadow:0 8px 30px rgba(0,0,0,.55);animation:aiPop .18s ease-out;transform-origin:top right}'
    + '@keyframes aiPop{from{opacity:0;scale:.85}}'
    + '#aiPage .ai-menu button{width:100%;height:44px;justify-content:flex-start;gap:12px;padding:0 12px;border-radius:10px;font-size:15px;white-space:nowrap;overflow:hidden}'
    + '.ai-list{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:14px;text-align:left}'
    + '.ai-list.big{font-size:20px}'
    + '.ai-m{max-width:94%;flex:none;line-height:1.6;white-space:pre-wrap;word-break:break-word;-webkit-user-select:text;user-select:text}'
    + '.ai-m.me{align-self:flex-end;max-width:80%;padding:9px 16px;border-radius:22px;background:#303030}'
    + '.ai-m span{animation:aiIn .6s ease-out both}@keyframes aiIn{from{opacity:0}}'
    + '.ai-dots span{display:inline-block;width:7px;height:7px;margin-right:5px;border-radius:50%;background:#fff;animation:aiDot 1s ease-in-out infinite}'
    + '.ai-dots span:nth-child(2){animation-delay:.15s}.ai-dots span:nth-child(3){animation-delay:.3s}@keyframes aiDot{0%,100%{opacity:.2}50%{opacity:1}}'
    + '.ai-acts{display:flex;flex:none;margin-top:-10px;color:#b4b4b4}.ai-acts.me{align-self:flex-end}'
    + '#aiPage .ai-acts button{width:34px;height:34px}#aiPage .ai-acts button svg{width:17px;height:17px}'
    + '#aiPage .ai-acts button.on{color:#fff;background:#444;animation:aiBounce .35s ease}@keyframes aiBounce{50%{scale:1.3}}'
    + '.ai-note{text-align:center;font-size:11px;color:#8a8a8a}'
    + '.ai-bar{display:flex;align-items:flex-end;gap:8px;margin:8px 12px calc(12px + env(safe-area-inset-bottom,0px));padding:6px;border-radius:28px;background:#303030}'
    + '#aiPage textarea{flex:1;min-width:0;height:40px;max-height:132px;padding:9px 12px;border:0;outline:0;background:none;resize:none;color:inherit;font:inherit;font-size:16px;line-height:22px}'
    + '#aiPage .ai-bar button{background:#fff;color:#000}';
  document.head.appendChild(css);

  function svg(body) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>'; }
  var I = {
    back: svg('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
    dots: svg('<path d="M12 5h.01M12 12h.01M12 19h.01" style="stroke-width:3"/>'),
    fresh: svg('<path d="M12 4H5v15h15v-7M9 15l1-4 8-8 3 3-8 8z"/>'),
    old: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    find: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>'),
    share: svg('<path d="M12 15V4M7 8l5-5 5 5M5 13v7h14v-7"/>'),
    size: svg('<path d="M3 18 8 6l5 12M5 14h6M15 18l3-7 3 7M16 16h4"/>'),
    speak: svg('<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>'),
    mute: svg('<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>'),
    bin: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    bins: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
    yes: svg('<path d="M4 12l5 5L20 6"/>'),
    no: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    like: svg('<path d="M7 11v9H4v-9zM7 11l4-8c3 0 3 3 2 6h6c1 0 2 1 1.5 2.500L19 19c-.3.7-1 1-2 1H7"/>'),
    dislike: svg('<path d="M17 13V4h3v9zM17 13l-4 8c-3 0-3-3-2-6H5c-1 0-2-1-1.500-2.500L5 5c.3-.7 1-1 2-1h10"/>'),
    again: svg('<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>'),
    send: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    stop: svg('<rect x="7" y="7" width="10" height="10" rx="1"/>')
  };
  /* two four-pointed stars: the big one above, the small one below */
  var STARS = '<svg viewBox="0 0 64 64" aria-hidden="true">'
    + '<path d="M28 10C30.9 23.1 30.9 23.1 44 26C30.9 28.9 30.9 28.9 28 42C25.1 28.9 25.1 28.9 12 26C25.1 23.1 25.1 23.1 28 10Z"/>'
    + '<path d="M45 38C46.3 43.7 46.3 43.7 52 45C46.3 46.3 46.3 46.3 45 52C43.7 46.3 43.7 46.3 38 45C43.7 43.7 43.7 43.7 45 38Z"/></svg>';

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(icon, label, fn) {
    var b = el('button'); b.type = 'button'; b.innerHTML = icon; b.title = label; b.setAttribute('aria-label', label);
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  function read(key, other) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? other : v; } catch (e) { return other; } }
  function keep(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  /* every chat is a list of turns: { who: 'User' or 'Assistant', text } */
  var KEY = 'gx_ai_chats', chats = read(KEY, []), busy = false, session = 0, speaking = null;
  if (!Array.isArray(chats)) chats = [];
  if (!chats.length) chats = [read('gx_ai_talk', [])];
  if (!Array.isArray(chats[chats.length - 1])) chats = [[]];
  var talk = chats[chats.length - 1], big = read('gx_ai_big', false), auto = read('gx_ai_auto', false);
  function save() { if (talk.length > 40) talk.splice(0, talk.length - 40); chats = chats.slice(-15); keep(KEY, chats); try { localStorage.removeItem('gx_ai_talk'); } catch (e) {} }

  var fab = btn(STARS, 'Gemini chat'); fab.id = 'aiFab';
  var page = el('div'); page.id = 'aiPage';
  var top = el('div', 'ai-top'), back = btn(I.back, 'Back'), dots = btn(I.dots, 'Menu');
  top.appendChild(back); top.appendChild(el('span', '', 'Gemini')); top.appendChild(dots);
  var find = el('input', 'ai-find'); find.type = 'search'; find.placeholder = 'Search in this chat'; find.hidden = true;
  var menu = el('div', 'ai-menu'); menu.hidden = true;
  var list = el('div', 'ai-list' + (big ? ' big' : ''));
  var bar = el('div', 'ai-bar'), input = el('textarea'), send = btn(I.send, 'Send');
  input.rows = 1; input.maxLength = 3000; input.placeholder = 'Ask Gemini';
  bar.appendChild(input); bar.appendChild(send);
  [top, find, list, el('div', 'ai-note', 'AI can make mistakes. Do not share private information.'), bar, menu].forEach(function (n) { page.appendChild(n); });
  document.body.appendChild(fab); document.body.appendChild(page);

  function down() { list.scrollTop = list.scrollHeight; }
  function add(cls, text) { var m = el('div', 'ai-m ' + cls, text); list.appendChild(m); down(); return m; }

  /* ---- listen: the phone reads the text aloud ---- */
  function quiet() {
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (speaking) { speaking.classList.remove('on'); speaking = null; }
  }
  function listen(text, b) {
    if (!window.speechSynthesis) return;
    var same = b && speaking === b;
    quiet();
    if (same) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = /[\u0980-\u09FF]/.test(text) ? 'bn-BD' : 'en-US';
    u.onend = u.onerror = function () { if (b && speaking === b) quiet(); };
    if (b) { speaking = b; b.classList.add('on'); }
    speechSynthesis.speak(u);
  }
  function copy(text, b) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(function () {
      if (!b) return;
      b.innerHTML = I.yes; setTimeout(function () { b.innerHTML = I.copy; }, 1200);
    }).catch(function () {});
  }
  /* the icons under one message */
  function acts(t, last) {
    var row = el('div', 'ai-acts' + (t.who === 'User' ? ' me' : ''));
    if (t.text) {
      var c = btn(I.copy, 'Copy', function () { copy(t.text, c); }); row.appendChild(c);
      if (t.who === 'Assistant') {
        var up = btn(I.like, 'Like'), no = btn(I.dislike, 'Dislike');
        var mark = function (v) { t.mark = t.mark === v ? 0 : v; up.classList.toggle('on', t.mark === 1); no.classList.toggle('on', t.mark === -1); save(); };
        up.classList.toggle('on', t.mark === 1); no.classList.toggle('on', t.mark === -1);
        up.addEventListener('click', function () { mark(1); }); no.addEventListener('click', function () { mark(-1); });
        row.appendChild(up); row.appendChild(no);
      }
      var s = btn(I.speak, 'Listen', function () { listen(t.text, s); }); row.appendChild(s);
    }
    if (last) row.appendChild(btn(I.again, 'Try again', retry));
    list.appendChild(row);
  }
  function draw() {
    quiet();
    list.textContent = '';
    var q = find.hidden ? '' : find.value.trim().toLowerCase();
    talk.forEach(function (t, i) {
      if (q && t.text.toLowerCase().indexOf(q) < 0) return;
      add(t.who === 'User' ? 'me' : '', t.text);
      acts(t, !busy && t.who === 'Assistant' && i === talk.length - 1);
    });
    if (!talk.length) add('', 'Hello! How can I help you?');
    else if (!busy && !q && talk[talk.length - 1].who === 'User') acts({ who: 'Assistant', text: '' }, true);
    down();
  }
  function setBusy(on) { busy = on; send.innerHTML = on ? I.stop : I.send; send.setAttribute('aria-label', on ? 'Stop' : 'Send'); }

  /* a few words at a time, like the chat messages */
  function reveal(node, text, mine) {
    var words = text.match(/\s*\S+\s*/g) || [text], i = 0, size = Math.max(3, Math.ceil(words.length / 30));
    node.textContent = ''; node.className = 'ai-m';
    (function step() {
      if (mine !== session) return;
      var near = list.scrollHeight - list.scrollTop - list.clientHeight < 90;
      node.appendChild(el('span', '', words.slice(i, i + size).join('')));
      i += size;
      if (near) down();
      if (i < words.length) setTimeout(step, 200);
      else { setBusy(false); draw(); if (auto && page.classList.contains('on')) listen(text); }
    })();
  }
  /* the function takes one text, so the last turns of the talk are sent along with the question */
  function prompt_() {
    var lines = talk.slice(-10).map(function (t) { return t.who + ': ' + t.text; }).join('\n');
    return lines.slice(-7000) + '\nAssistant:';
  }
  async function answer() {
    var mine = ++session, chat = talk;
    find.hidden = true;
    setBusy(true); draw();
    var wait = add('ai-dots', '');
    for (var i = 0; i < 3; i++) wait.appendChild(el('span'));
    down();
    try {
      var c = await window.GOYAME_CLIENT();
      var r = await c.functions.invoke('gemini-chat', { body: { message: prompt_() } });
      if (r.error) {
        var detail = '';
        try { detail = (await r.error.context.json()).error || ''; } catch (e) {}
        throw new Error(detail || r.error.message);
      }
      var text = String((r.data && r.data.reply) || '').replace(/\*\*/g, '').trim();
      if (!text) throw new Error('Empty answer');
      if (mine !== session) return;
      chat.push({ who: 'Assistant', text: text }); save();
      reveal(wait, text, mine);
    } catch (e) {
      if (mine !== session) return;
      setBusy(false); draw();
      add('', 'Sorry, the AI could not answer. ' + String((e && e.message) || ''));
    }
  }
  function ask() {
    var text = input.value.trim();
    if (!text || busy) return;
    input.value = ''; input.style.height = '';
    talk.push({ who: 'User', text: text }); save();
    answer();
  }
  function retry() {
    if (busy) return;
    if (talk.length && talk[talk.length - 1].who === 'Assistant') { talk.pop(); save(); }
    if (talk.length) answer(); else draw();
  }
  function stop() { session++; setBusy(false); draw(); }
  function fit_() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 132) + 'px'; }

  /* ---- the three-dot menu ---- */
  function show(items) {
    menu.textContent = '';
    items.forEach(function (it) {
      var b = btn(it[0], it[1], function () { menu.hidden = true; it[2](); });
      b.appendChild(el('span', '', it[1]));
      menu.appendChild(b);
    });
    /* restart the pop animation */
    menu.hidden = true; void menu.offsetWidth; menu.hidden = false;
  }
  function open_(chat) {
    stop();
    chats = chats.filter(function (c) { return c !== chat && c.length; });
    chats.push(chat); talk = chat; find.hidden = true; save(); draw();
  }
  function whole() { return talk.map(function (t) { return (t.who === 'User' ? 'Me: ' : 'AI: ') + t.text; }).join('\n\n'); }
  function olds() {
    show(chats.filter(function (c) { return c.length; }).reverse().map(function (c) {
      return [c === talk ? I.yes : I.old, c[0].text.slice(0, 24), function () { open_(c); }];
    }).concat([[I.no, 'Close', function () {}]]));
  }
  function sure(label, fn) { show([[I.yes, label, fn], [I.no, 'Cancel', function () {}]]); }
  function main() {
    show([
      [I.fresh, 'New chat', function () { open_([]); }],
      [I.old, 'Older chats', olds],
      [I.find, 'Search', function () { find.hidden = false; find.value = ''; draw(); find.focus(); }],
      [I.copy, 'Copy chat', function () { copy(whole()); }],
      [I.share, 'Share chat', function () { if (navigator.share) navigator.share({ text: whole() }).catch(function () {}); else copy(whole()); }],
      [I.size, big ? 'Smaller text' : 'Bigger text', function () { big = !big; keep('gx_ai_big', big); list.classList.toggle('big', big); }],
      [auto ? I.speak : I.mute, auto ? 'Read aloud: on' : 'Read aloud: off', function () { auto = !auto; keep('gx_ai_auto', auto); if (!auto) quiet(); }],
      [I.bin, 'Delete this chat', function () { sure('Yes, delete', function () { stop(); chats = chats.filter(function (c) { return c !== talk; }); open_([]); }); }],
      [I.bins, 'Delete all chats', function () { sure('Yes, delete all', function () { stop(); chats = []; open_([]); }); }]
    ]);
  }
  dots.addEventListener('click', function () { if (menu.hidden) main(); else menu.hidden = true; });
  list.addEventListener('click', function () { menu.hidden = true; });
  find.addEventListener('input', draw);

  function close(fromPop) {
    if (!page.classList.contains('on')) return;
    page.classList.remove('on'); input.blur(); quiet(); menu.hidden = true; find.hidden = true;
    if (!fromPop && history.state && history.state.gai) history.back();
  }
  fab.addEventListener('click', function () {
    page.classList.add('on');
    if (!busy) draw();
    try { history.pushState({ gai: 1 }, ''); } catch (e) {}
  });
  back.addEventListener('click', function () { close(false); });
  window.addEventListener('popstate', function () { close(true); });
  send.addEventListener('mousedown', function (e) { e.preventDefault(); });
  send.addEventListener('click', function () { if (busy) stop(); else ask(); });
  input.addEventListener('input', fit_);
  if (window.visualViewport) {
    var fit = function () { page.style.height = visualViewport.height + 'px'; page.style.top = visualViewport.offsetTop + 'px'; };
    visualViewport.addEventListener('resize', fit);
    visualViewport.addEventListener('scroll', fit);
  }
  window.addEventListener('galaxy:logout', function () {
    session++; setBusy(false); quiet(); talk = []; chats = [talk];
    try { localStorage.removeItem(KEY); localStorage.removeItem('gx_ai_talk'); } catch (e) {}
    list.textContent = ''; input.value = ''; menu.hidden = true; page.classList.remove('on');
  });
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== social-strip.js ==================== */
try { (function () {
/* Social links page: one row of grey app logos with names, moving by itself just under the Back button.
   The coloured icons below it are where links are added. */
(function () {
  function add() {
    var page = document.getElementById('scPage');
    if (!page || document.getElementById('scStrip')) return !!page;
    var items = [].map.call(page.querySelectorAll('.sc-pick'), function (w) {
      return '<span class="st-i">' + w.querySelector('svg').outerHTML + w.textContent + '</span>';
    }).join('');
    var css = document.createElement('style');
    css.textContent = ''
      + '#scStrip{margin:8px -16px 0;overflow:hidden;border-top:1px solid #262626;border-bottom:1px solid #262626}'
      + '#scStrip div{display:flex;width:max-content;animation:scRun 28s linear infinite}'
      + '#scStrip .st-i{display:flex;align-items:center;justify-content:center;gap:8px;width:140px;height:56px;color:#727272;font-size:14px;font-weight:700;white-space:nowrap}'
      + '#scStrip svg{width:22px;height:22px;fill:currentColor}'
      + '@keyframes scRun{to{transform:translateX(-50%)}}';
    document.head.appendChild(css);
    var strip = document.createElement('div');
    strip.id = 'scStrip';
    strip.innerHTML = '<div>' + items + items + '</div>';
    var top = page.querySelector('.pf-top');
    page.insertBefore(strip, top ? top.nextSibling : page.firstChild);
    return true;
  }
  /* social.js builds the page after the site has loaded */
  var tries = 0, timer = setInterval(function () { if (add() || ++tries > 100) clearInterval(timer); }, 200);
})();

/* Galaxy AI shows site buttons in the chat (see ai-buttons.js). */

/* Aurora glow colours for the AI chat page (see ai-theme.js). */

/* The AI chat page is solid black. These rules are stronger than ai-theme.js; the three-dot menu is not changed.
   Delete this block to get the aurora colours back. */
(function () {
  var css = document.createElement('style');
  css.textContent = 'html body #aiPage{background:#000;color:#ececec;animation:none}'
    + 'html body #aiPage.on{animation:aiUp .25s ease-out}'
    + 'html body #aiPage .ai-m.me{background:#222}'
    + 'html body #aiPage .ai-note,html body #aiPage .ai-acts,html body #aiPage .ai-mail-box div{color:#b4b4b4}'
    + 'html body #aiPage .ai-dots span{background:#fff}'
    + 'html body #aiPage button:active{background-color:#333}'
    + 'html body #aiPage .ai-bar,html body #aiPage .ai-find{background:#1c1c1c;color:#fff}'
    + 'html body #aiPage textarea::placeholder,html body #aiPage .ai-find::placeholder{color:#8a8a8a}'
    + 'html body #aiPage .ai-bar button{background:#fff;color:#000}';
  document.head.appendChild(css);
})();

/* Help row in Settings, help page and support chat (see help.js).
   Changing the number in the help chat (help-number.js) is loaded after it, because it needs the help page. */

/* Star typing animation in the AI and help chats (see gemini-typing.js). */

}).call(window); } catch (e) { console.error(e); }



/* ==================== ai-buttons.js ==================== */
try { (function () {
/* Galaxy AI action bridge disabled.
   Gemini is now a plain conversational assistant and cannot trigger GalaxyXi site actions. */
(function () {
  'use strict';
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== ai-theme.js ==================== */
try { (function () {
/* Aurora glow colours for the Galaxy AI chat page (loaded by social-strip.js). Delete that line to go back to grey. */
(function () {
  'use strict';
  var css = document.createElement('style');
  css.textContent = 'html #aiPage{background:radial-gradient(circle,#c58af9,transparent 60%) #8ab4f8;background-size:200% 200%;color:#000;animation:aiOrb 7s ease-in-out infinite alternate}'
    + 'html #aiPage.on{animation:aiUp .25s ease-out,aiOrb 7s ease-in-out infinite alternate}'
    + '@keyframes aiOrb{from{background-position:0 0}to{background-position:100% 100%}}'
    + 'html #aiPage .ai-m.me{background:rgba(255,255,255,.6)}'
    + 'html #aiPage .ai-note,html #aiPage .ai-acts,html #aiPage .ai-mail-box div{color:#000}'
    + 'html #aiPage .ai-dots span{background:#000}'
    + 'html #aiPage button:active{background-color:rgba(0,0,0,.12)}'
    + 'html #aiPage .ai-bar,html #aiPage .ai-find{background:#fff;color:#000}'
    + 'html #aiPage textarea::placeholder,html #aiPage .ai-find::placeholder{color:#555}'
    + 'html #aiPage .ai-bar button{background:#000;color:#fff}'
    + 'html #aiPage .ai-menu{color:#ececec}'
    + 'html #aiPage button.ai-go{background:#fff;color:#000}'
    + 'html #aiPage button.ai-mail{border:2px solid #fff;box-shadow:0 6px 20px rgba(0,0,0,.25)}'
    + '@media (prefers-reduced-motion:reduce){html #aiPage,html #aiPage.on{animation:none}}'
    /* home page AI button: plain gradient, black stars, no movement */
    + 'html #aiFab{background:linear-gradient(135deg,#8ab4f8,#c58af9);border:0;color:#000}'
    + 'html #aiFab path{fill:#000;animation:none}'
    /* no copy button under my own messages */
    + 'html #aiPage .ai-acts.me{display:none}'
    /* Galaxy AI is hidden from everyone except the accounts below (Help support is not affected) */
    + 'html:not(.gx-ai) body #aiFab{display:none!important}'
    /* the blocked account page (texts.js) comes up quickly from the bottom */
    + 'body.gx-blocked .gx:not(.gx-slide){animation:gxUp .3s cubic-bezier(.22,1,.36,1)}@keyframes gxUp{from{transform:translateY(100%)}}'
    + '.gx .gx-field{width:100%;box-sizing:border-box;margin:0 0 12px;padding:14px;border-radius:14px;border:1px solid #444;background:#000;color:#fff;font:inherit;font-size:16px}.gx textarea.gx-field{height:96px}';
  document.head.appendChild(css);

  /* Block appeal: the request panel built by texts.js gets two questions and a receipt number box (Edge Function "appeal") */
  var SAY = {
    sent: 'A receipt number was sent to your e-mail. Enter it below within 30 minutes.',
    owner: 'Your request was passed to the Galaxy owner for review.',
    wait: 'Please wait 10 minutes before asking again.',
    ok: 'Your account is unblocked.',
    wrong: 'That receipt number is not correct.',
    expired: 'This receipt number has expired. Send a new request.',
    mailfail: 'The e-mail could not be sent. Please try again in 10 minutes.'
  };
  function fit(panel) {
    if (!panel.classList || !panel.classList.contains('gx-slide') || panel.dataset.appeal || !panel.querySelector('textarea')) return;
    panel.dataset.appeal = '1';
    var box = panel.firstElementChild;
    while (box.children.length > 1) box.removeChild(box.lastChild);
    box.insertAdjacentHTML('beforeend', '<h2>Unblock request</h2>'
      + '<textarea class="gx-field" data-a="what" maxlength="450" placeholder="What happened?" aria-label="What happened?"></textarea>'
      + '<textarea class="gx-field" data-a="why" maxlength="450" placeholder="Why should we unblock you?" aria-label="Why should we unblock you?"></textarea>'
      + '<button type="button" class="gx-send" data-a="ask">Send request</button>'
      + '<p class="gx-note" role="status"></p>'
      + '<input class="gx-field" data-a="receipt" inputmode="numeric" maxlength="14" placeholder="12-digit receipt number" aria-label="Receipt number">'
      + '<button type="button" class="gx-send" data-a="confirm">Confirm receipt</button>');
    function get(a) { return box.querySelector('[data-a="' + a + '"]'); }
    var note = box.querySelector('.gx-note');
    async function send(button, body) {
      button.disabled = true;
      note.textContent = 'Please wait\u2026';
      try {
        var c = await window.GOYAME_CLIENT();
        var r = await c.functions.invoke('appeal', { body: body });
        var state = r.data && r.data.state;
        if (state === 'nomail' && body.text) { /* e-mail is not set up yet: keep the request for the owner */
          state = (await window.GOYAME_RPC('goyame_review_request', { p_text: body.text })) === 'ok' ? 'owner' : 'wait';
        }
        note.textContent = SAY[state] || 'Something went wrong. Please try again.';
        if (state === 'ok') setTimeout(function () { location.reload(); }, 1200);
      } catch (e) { note.textContent = 'Something went wrong. Please try again.'; }
      button.disabled = false;
    }
    get('ask').addEventListener('click', function () {
      var what = get('what').value.trim(), why = get('why').value.trim();
      if (!what || !why) { note.textContent = 'Please answer both questions.'; return; }
      send(this, { action: 'request', text: 'What happened: ' + what + '\nWhy unblock: ' + why });
    });
    get('confirm').addEventListener('click', function () { send(this, { action: 'confirm', receipt: get('receipt').value }); });
  }
  new MutationObserver(function (list) { list.forEach(function (m) { m.addedNodes.forEach(fit); }); }).observe(document.body, { childList: true });
  document.querySelectorAll('.gx-slide').forEach(fit);

  /* notice a new block within a few seconds; texts.js reads the answer and shows the page */
  setInterval(async function () {
    if (!window.GOYAME_CLIENT || document.hidden) return;
    try {
      var c = await window.GOYAME_CLIENT();
      if ((await c.auth.getSession()).data.session) await c.rpc('my_access_status');
    } catch (e) {}
  }, 3000);

  /* accounts that see Galaxy AI, by user id. To switch it on for everyone, set EVERYONE to true */
  var EVERYONE = false, TESTERS = ['757976bc-5816-4341-a4e2-332596bec1c8'];
  async function who() {
    var on = EVERYONE;
    try {
      if (!on && window.GOYAME_CLIENT) {
        var s = (await (await window.GOYAME_CLIENT()).auth.getSession()).data.session;
        on = !!s && TESTERS.indexOf(s.user.id) >= 0;
      }
    } catch (e) {}
    document.documentElement.classList.toggle('gx-ai', on);
  }
  who();
  setInterval(who, 1500);

  /* a slow reply is normal, so the "Slow connection" pill is not shown ("No internet" still is) */
  var pill = document.getElementById('netPill');
  if (!pill) return;
  function quiet() {
    var text = pill.textContent.trim(), slow = 'Slow connection…';
    pill.style.display = text === slow || (window.T && text === window.T(slow)) ? 'none' : '';
  }
  new MutationObserver(quiet).observe(pill, { childList: true, characterData: true, subtree: true });
  quiet();
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== help.js ==================== */
try { (function () {
/* Help Center: Account ID, Blocked account, Login issues, plus Chat Support (the site's existing chatbot, ai-bot.js).
   Changes go through the same server checks and e-mail confirmations as before.
   The chat's open and close animations live in ai-anim.js; none are added here. */
(function () {
  'use strict';
  var lang = document.getElementById('langWrap');
  if (!lang || document.getElementById('hpRow')) return;

  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  var HELP = '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>';

  var row = el('button', 'sp-row'); row.type = 'button'; row.id = 'hpRow';
  row.innerHTML = svg(HELP) + '<span class="sp-label">Help Center</span>';
  lang.parentNode.insertBefore(row, lang);

  var css = el('style');
  css.textContent = '#hc{position:fixed;inset:0;z-index:8500;background:#000;color:#f5f5f7;overflow:auto;font:15px/1.6 system-ui,sans-serif}'
    + '#hc[hidden]{display:none!important}#hc .w{max-width:640px;margin:auto;padding:16px 16px 110px}'
    + '#hc h2{font-size:26px;text-align:center;margin:18px 0}#hc button,#hc input{font:inherit;color:#f5f5f7;width:auto;height:auto;margin:0;box-shadow:none}'
    + '#hc .c{display:flex;gap:14px;align-items:center;width:100%;text-align:left;background:#121214;border:1px solid #26262b;border-radius:18px;padding:16px;margin-top:12px}'
    + '#hc svg{width:26px;height:26px;flex:none}#hc input{width:100%;box-sizing:border-box;background:#121214;border:1px solid #26262b;border-radius:14px;padding:12px;margin-top:12px}'
    + '#hc .b{display:block;width:100%;background:#fff;color:#000;border:0;border-radius:14px;padding:12px;margin-top:12px;font-weight:600}'
    + '#hc .x{background:none;border:0;padding:4px 0;color:#9a9aa3}'
    + '#hc .fab{position:fixed;right:16px;bottom:calc(20px + env(safe-area-inset-bottom,0px));background:#000;color:#fff;border:1px solid #555;border-radius:99px;padding:13px 20px;display:flex;align-items:center;gap:9px;font-weight:600;transition:transform .12s}'
    + '#hc .fab:active{transform:scale(.94)}'
    + '#hc .fab.go{animation:hcSink .3s ease}#hc .fab.go svg{animation:hcWig .3s ease}'
    + '@keyframes hcSink{45%{transform:scale(.93) translateY(2px);filter:brightness(.75)}}'
    + '@keyframes hcWig{30%{transform:rotate(-18deg)}65%{transform:rotate(14deg)}}'
    + '#aiPage{z-index:8600!important}';
  document.head.appendChild(css);

  var hc = el('div'); hc.id = 'hc'; hc.hidden = true;
  hc.innerHTML = '<div class="w"><button type="button" class="x">← Back</button><div class="view"></div></div>'
    + '<button type="button" class="fab no-rip">' + svg('<path d="M4 5h16v11H9l-5 4zM8 10h8"/>') + 'Chat Support</button>';
  document.body.appendChild(hc);
  var view = hc.querySelector('.view'), back = hc.querySelector('.x'), fab = hc.querySelector('.fab'), atHome = true;

  /* Open the site's own chatbot. Its Back button returns here. */
  function openChat() {
    var ai = document.getElementById('aiFab');
    if (ai) { ai.click(); return; }
    var s = document.createElement('script');
    s.src = '/ai-bot.js';
    s.onload = function () {
      var made = document.getElementById('aiFab');
      if (!made) return;
      /* it was not on the page before, so keep its floating button off the home page */
      document.head.appendChild(el('style', '', '#aiFab{display:none!important}'));
      made.click();
    };
    document.head.appendChild(s);
  }

  function button(text, fn) {
    var b = el('button', 'b no-rip', text), out = el('p'); b.type = 'button';
    b.onclick = async function () {
      b.disabled = true; out.textContent = 'Please wait…';
      try { out.textContent = await fn(); } catch (e) { out.textContent = 'Something went wrong. Please try again.'; }
      b.disabled = false;
    };
    view.append(b, out);
  }
  function input(hint) { var i = el('input'); i.placeholder = hint; i.setAttribute('aria-label', hint); view.appendChild(i); return i; }

  async function changeId(no) {
    if (!/^[1-9]\d{9}$/.test(no)) return 'Enter 10 digits. It cannot start with 0.';
    var c = await window.GOYAME_CLIENT(), session = (await c.auth.getSession()).data.session;
    if (!session || !session.user.email) return 'Please sign in with an email account first.';
    var state = await window.GOYAME_RPC('goyame_number_request', { p_new_no: no });
    if (state !== 'ok') return { taken: 'That Account ID is already taken.', pending: 'A change is already running. See your profile.', wait: 'Please wait a minute.' }[state] || 'Request failed. Please sign in again.';
    await c.auth.updateUser({ data: { new_number: no } });
    var token = window.gxCaptcha ? await window.gxCaptcha() : '';
    var sent = await c.auth.signInWithOtp({ email: session.user.email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + '/', captchaToken: token || undefined } });
    return sent.error ? 'Could not send the email. Please try again later.' : 'Confirmation link sent. Open it within 1 hour.';
  }
  var SAY = { sent: 'A code was emailed to you.', ok: 'Your account is unblocked. Refresh the page.', owner: 'Sent to the owner for review.', wait: 'Try again in 10 minutes.', wrong: 'That code is wrong.', expired: 'The code has expired.', not_blocked: 'Your account is not blocked.', mailfail: 'The email could not be sent.', locked: 'Too many wrong tries. Appeals are locked.' };
  async function appeal(body) {
    var c = await window.GOYAME_CLIENT(), r = await c.functions.invoke('appeal', { body: body });
    return SAY[r.data && r.data.state] || 'The request could not be processed.';
  }

  var TOPICS = [
    ['Account ID', '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>', 'Your Account ID is your unique 10-digit number. After you open the emailed link, it changes in 10 minutes. You can cancel on your profile.', function () {
      var i = input('New Account ID'); i.inputMode = 'numeric'; i.maxLength = 10;
      button('Send confirmation link', function () { return changeId(i.value.trim()); });
    }],
    ['Blocked account', '<circle cx="9" cy="7" r="4"/><path d="M2 21c0-4 3-6.5 7-6.5"/><circle cx="17.5" cy="16.5" r="4.5"/><path d="m14.3 13.3 6.4 6.4"/>', 'Get a code by email, then enter it within 30 minutes.', function () {
      button('Email me a code', function () { return appeal({ action: 'send' }); });
      var i = input('Code');
      button('Confirm', function () { return appeal({ action: 'confirm', receipt: i.value.trim() }); });
    }],
    ['Login issues', '<path d="M14 4h5v16h-5M10 8l4 4-4 4M14 12H4"/>', 'Check your email and password, check your internet connection, then refresh the page. Still stuck? Use Chat Support.', function () {}]
  ];

  function home() {
    atHome = true; view.innerHTML = ''; view.appendChild(el('h2', '', 'How can we help?'));
    TOPICS.forEach(function (t) {
      var b = el('button', 'c no-rip'); b.type = 'button'; b.innerHTML = svg(t[1]) + '<b>' + t[0] + '</b>';
      b.onclick = function () { atHome = false; view.innerHTML = ''; view.append(el('h2', '', t[0]), el('p', '', t[2])); t[3](); };
      view.appendChild(b);
    });
  }

  row.onclick = function () { home(); hc.hidden = false; };
  back.onclick = function () { if (atHome) hc.hidden = true; else home(); };
  var opening = false;
  fab.onclick = function () {
    if (opening) return;
    opening = true; fab.classList.add('go');
    /* let the press play before the chat comes up */
    setTimeout(function () { fab.classList.remove('go'); opening = false; openChat(); }, 300);
  };
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== help-number.js ==================== */
try { (function () {
/* Help support chat: change my number. Same safe path as the AI chat (ai-buttons.js):
   goyame_number_request, then a confirmation link to the account's own e-mail. ai-buttons.js confirms it when the
   link is opened, and the number changes 10 minutes later. Nothing is changed from this file directly.
   Also here: unblock with a receipt number e-mailed to the account (Edge Function "appeal"). */

/* Bot check (Cloudflare Turnstile), the same one the log in pages use (signup.js): Supabase refuses to send an
   e-mail without its token. Gives back '' if the check could not be done. Also used by ai-buttons.js. */
window.gxCaptcha = function () {
  var load = window.turnstile ? Promise.resolve() : new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  return load.then(function () {
    return new Promise(function (res) {
      var box = document.createElement('div'), id = null, done = false;
      box.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:9000';
      document.body.appendChild(box);
      function end(token) {
        if (done) return;
        done = true; clearTimeout(timer);
        try { if (id !== null) window.turnstile.remove(id); } catch (e) {}
        box.remove();
        res(token || '');
      }
      var timer = setTimeout(function () { end(''); }, 40000);
      try {
        id = window.turnstile.render(box, {
          sitekey: '0x4AAAAAAG4XGeryDBVumm0d', theme: 'dark', appearance: 'interaction-only',
          callback: end,
          'error-callback': function () { end(''); return true; }
        });
      } catch (e) { end(''); }
    });
  }).catch(function () { return ''; });
};

(function () {
  'use strict';
  var page = document.getElementById('hpPage');
  if (!page) return;
  var list = page.querySelectorAll('.hp-body')[1], go = page.querySelector('.hp-go'), form = page.querySelector('.hp-bar');

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function add(cls, text) { var m = el('div', 'hp-m ' + cls, text); list.appendChild(m); list.scrollTop = list.scrollHeight; return m; }
  function digits(s) { return s.replace(/[০-৯]/g, function (d) { return d.charCodeAt(0) - 2534; }); }

  async function send(no) {
    var c = await window.GOYAME_CLIENT();
    var session = (await c.auth.getSession()).data.session;
    if (!session || !session.user.email) return 'Please sign in with an email account first.';
    var state = await window.GOYAME_RPC('goyame_number_request', { p_new_no: no });
    if (state === 'taken') return 'That number is already taken. Please choose another one.';
    if (state === 'bad') return 'The number must be 10 digits and cannot start with 0.';
    if (state === 'pending') return 'A number change is already running. See your profile.';
    if (state === 'wait') return 'Please wait a minute before asking again.';
    if (state !== 'ok') return 'Please sign in again.';
    await c.auth.updateUser({ data: { new_number: no } }); /* shown in the email */
    var token = await window.gxCaptcha();
    var sent = await c.auth.signInWithOtp({ email: session.user.email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + '/', captchaToken: token || undefined } });
    if (sent.error) return /captcha/i.test(sent.error.message) ? 'The security check failed. Please wait a minute and try again.' : 'Could not send the email: ' + sent.error.message;
    return 'Confirmation link sent to ' + session.user.email + '. Open it within 1 hour. Your number changes 10 minutes after that, and you can cancel it on your profile.';
  }

  /* the send button: half envelope, half paper plane. On a tap the plane flies off and fades,
     and the ball loader turns beside the button. */
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M10 6H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h6M2.5 7.5 10 13"/><g class="hp-plane"><path d="M10 9l13-5-6 16-3-7zM14 13l9-9"/></g></svg>';
  var css = el('style');
  css.textContent = '.hp-send{display:flex;align-items:center;gap:14px}'
    + '#hpPage .hp-send button{flex:none;display:flex;align-items:center;justify-content:center;width:64px;height:64px;margin:0;padding:0;border:0;border-radius:50%;background:#fff;color:#000;opacity:1}'
    + '.hp-send svg{width:36px;height:36px;overflow:visible}'
    + '.hp-send.go .hp-plane{animation:hpFly .9s cubic-bezier(.5,0,.8,.4) forwards}@keyframes hpFly{to{transform:translate(26px,-22px) scale(.5);opacity:0}}'
    + '.hp-wait{display:flex;align-items:center;gap:8px;font-size:14px;color:#bbb}'
    + '.hp-balls{position:relative;width:24px;height:24px}.hp-balls i{position:absolute;left:10px;top:10px;width:4px;height:4px;border-radius:50%;background:#fff;opacity:0;transform:translateY(-9px);animation:hpRot 2.1s cubic-bezier(.65,0,.35,1) infinite,hpFade 2.1s linear infinite}'
    + '@keyframes hpRot{0%{rotate:0deg}80%,100%{rotate:360deg}}@keyframes hpFade{0%{opacity:0}8%,72%{opacity:1}80%,100%{opacity:0}}';
  document.head.appendChild(css);

  /* a box in the chat for the new number */
  function ask(typed) {
    var old = list.querySelector('.hp-num');
    if (old) old.remove();
    add('', 'Write your new number (10 digits). I will send a confirmation link to your account e-mail.');
    var box = el('form', 'hp-num'), input = el('input'), button = el('button', 'no-rip');
    var row = el('div', 'hp-send'), wait = el('span', 'hp-wait');
    button.innerHTML = ICON;
    button.setAttribute('aria-label', 'Send confirmation e-mail');
    wait.setAttribute('role', 'status');
    box.style.cssText = 'display:flex;flex-direction:column;gap:8px;flex:none';
    input.inputMode = 'numeric'; input.maxLength = 10; input.placeholder = 'New number'; input.setAttribute('aria-label', 'New number');
    input.value = typed || '';
    input.style.flex = 'none';
    button.type = 'submit';
    row.appendChild(button); row.appendChild(wait);
    box.appendChild(input); box.appendChild(row);
    box.addEventListener('submit', async function (e) {
      e.preventDefault();
      var no = digits(input.value.trim());
      if (!/^[1-9]\d{9}$/.test(no)) return add('', 'The number must be 10 digits and cannot start with 0.');
      if (button.disabled) return;
      button.disabled = true;
      row.classList.add('go');
      wait.innerHTML = '<span class="hp-balls"><i></i><i style="animation-delay:.15s"></i><i style="animation-delay:.3s"></i><i style="animation-delay:.45s"></i><i style="animation-delay:.6s"></i></span>Sending…';
      var shown = new Promise(function (res) { setTimeout(res, 900); }); /* let the plane finish flying */
      var text;
      try { text = await send(no); } catch (err) { text = 'Could not send the email. Please try again.'; }
      await shown;
      button.disabled = false;
      row.classList.remove('go');
      wait.textContent = '';
      if (text.indexOf('Confirmation link sent') === 0) box.remove();
      add('', text);
    });
    list.appendChild(box);
    list.scrollTop = list.scrollHeight;
  }

  /* unblock: a send button mails the receipt number, the box below takes it */
  var SAY = {
    sent: 'আপনার ইমেইলে রিসিপ্ট নম্বর পাঠানো হয়েছে। কপি করে নিচে বসিয়ে Confirm চাপুন (৩০ মিনিটের মধ্যে)।',
    ok: 'আপনার অ্যাকাউন্ট আনব্লক হয়েছে।',
    owner: 'আপনার অনুরোধ Galaxy-র মালিকের কাছে পর্যালোচনার জন্য গেছে।',
    wait: '১০ মিনিট পর আবার চেষ্টা করুন।',
    wrong: 'রিসিপ্ট নম্বরটা সঠিক নয়।',
    expired: 'রিসিপ্ট নম্বরের মেয়াদ শেষ। আবার পাঠান।',
    not_blocked: 'আপনার অ্যাকাউন্ট ব্লক করা নেই।',
    mailfail: 'ইমেইল পাঠানো যায়নি। ১০ মিনিট পর আবার চেষ্টা করুন।',
    login: 'আবার সাইন ইন করুন।'
  };
  async function appeal(body) {
    try {
      var c = await window.GOYAME_CLIENT();
      var r = await c.functions.invoke('appeal', { body: body });
      return r.data && r.data.state;
    } catch (e) { return ''; }
  }
  function unblock() {
    var old = list.querySelector('.hp-unb');
    if (old) old.remove();
    add('', 'নিচের বাটনে চাপ দিলে আপনার অ্যাকাউন্টের ইমেইলে একটা রিসিপ্ট নম্বর যাবে।');
    var box = el('form', 'hp-num hp-unb'), row = el('div', 'hp-send'), button = el('button', 'no-rip'), wait = el('span', 'hp-wait');
    var input = el('input'), ok = el('button', 'no-rip', 'Confirm');
    box.style.cssText = 'display:flex;flex-direction:column;gap:8px;flex:none';
    button.type = 'button'; button.innerHTML = ICON; button.setAttribute('aria-label', 'Send receipt number e-mail');
    wait.setAttribute('role', 'status');
    input.maxLength = 20; input.placeholder = 'XXXX-XXXX-XXXX'; input.setAttribute('aria-label', 'Receipt number');
    input.autocapitalize = 'characters'; input.style.flex = 'none';
    ok.type = 'submit';
    row.appendChild(button); row.appendChild(wait);
    box.appendChild(row); box.appendChild(input); box.appendChild(ok);
    button.addEventListener('click', async function () {
      button.disabled = true; row.classList.add('go'); wait.textContent = 'Sending…';
      var state = await appeal({ action: 'send' });
      button.disabled = false; row.classList.remove('go'); wait.textContent = '';
      add('', SAY[state] || 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    });
    box.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!input.value.trim() || ok.disabled) return;
      ok.disabled = true;
      var state = await appeal({ action: 'confirm', receipt: input.value });
      ok.disabled = false;
      add('', SAY[state] || 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      if (state === 'ok') setTimeout(function () { location.reload(); }, 1500);
    });
    list.appendChild(box);
    list.scrollTop = list.scrollHeight;
  }

  document.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    var input = form.querySelector('input'), text = input.value.trim();
    if (!/unblock|আন\s*ব্লক/i.test(text)) return;
    e.preventDefault();
    e.stopPropagation();
    input.value = '';
    add('me', text);
    unblock();
  }, true);

  /* the "Change my number" button on the Help page */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#hpPage .hp-body>button');
    if (!b || b.textContent !== 'Change my number') return;
    e.stopPropagation();
    go.click();
    add('me', b.textContent);
    ask('');
  }, true);

  /* asked for in the chat, in English or Bangla */
  document.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    var input = form.querySelector('input'), text = input.value.trim();
    if (!/number|নম্বর|নাম্বার/i.test(text) || !/change|new|বদল|পরিবর্তন|চেঞ্জ/i.test(text)) return;
    e.preventDefault();
    e.stopPropagation();
    input.value = '';
    add('me', text);
    var found = digits(text).match(/(?:^|\D)([1-9]\d{9})(?!\d)/);
    ask(found ? found[1] : '');
  }, true);
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== gemini-typing.js ==================== */
try { (function () {
/* Waiting animation in the AI chat (ai-bot.js) and Help support chat (help.js): a big and a small four-pointed
   star glide into each other's places, one passing in front and one behind. Replies have no border.
   The full-screen loader (extras.js) does not show while the AI is answering.
   Friends' chats are not touched. Loaded by social-strip.js. */
(function () {
  'use strict';

  /* extras.js blurs the screen when a Supabase request is slow. An AI answer is slow by nature and has its own
     stars, so requests to "gemini-chat" are kept away from that loader. All other requests stay as they were. */
  var inner = window.fetch;
  if (inner) {
    window.fetch = function (input) {
      var url = String((input && input.url) || input || '');
      if (url.indexOf('/functions/v1/gemini-chat') < 0) return inner.apply(this, arguments);
      var busy = window.gxBusy, request;
      window.gxBusy = function () {};   /* extras.js asks for the loader while the request is being started */
      try { request = inner.apply(this, arguments); } finally { window.gxBusy = busy; }
      /* a failed AI answer must not leave the loader on either: the chat shows its own message */
      function calm() { if (window.gxBusy) window.gxBusy('dberr', false); }
      return request.then(function (r) { calm(); return r; }, function (e) { calm(); throw e; });
    };
  }

  var css = document.createElement('style');
  css.textContent = '#aiPage .ai-dots span{display:none}'
    + '#hpPage .hp-m{border:0}'
    + '#hpPage .hp-m:not(.me){max-width:100%;padding:4px 2px;border-radius:0;background:none}'
    + '.gx-stars{display:block;width:34px;height:34px;overflow:visible}';
  document.head.appendChild(css);

  var NS = 'http://www.w3.org/2000/svg', count = 0;
  var STAR = 'M0-32C3.5-11 11-3.5 32 0C11 3.5 3.5 11 0 32C-3.5 11-11 3.5-32 0C-11-3.5-3.5-11 0-32Z';
  function make(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n);
    return n;
  }
  function stars(box) {
    var id = 'gxStar' + (++count);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'gx-stars');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'typing');
    var grad = make('linearGradient', { id: id, x1: 0, y1: 0, x2: 1, y2: 1 }, make('defs', {}, svg));
    var stops = [0, 0.5, 1].map(function (o) { return make('stop', { offset: o }, grad); });
    var pair = [0, 1].map(function () { return make('path', { d: STAR, fill: 'url(#' + id + ')' }, svg); });
    box.appendChild(svg);
    var shown = false;
    function frame(ms) {
      /* stop when the answer has replaced the animation */
      if (svg.isConnected) shown = true; else if (shown) return;
      var t = ms / 1000, a = t * 3.2 + Math.sin(t * 1.7) * 1.1;   /* a little faster, now and then slower */
      stops.forEach(function (s, i) { s.setAttribute('stop-color', 'hsl(' + ((190 + i * 62 + t * 28) % 360) + ',100%,' + (64 - i * 2) + '%)'); });
      pair.forEach(function (star, i) {
        var q = a + i * Math.PI, p = (1 - Math.cos(q)) / 2, d = Math.sin(q), bend = d * 4;
        star.setAttribute('transform', 'translate(' + (38 + 36 * p + bend) + ' ' + (38 + 36 * p - bend) + ') scale(' + ((1 - 0.55 * p) * (1 + 0.3 * d)) + ')');
        star.setAttribute('opacity', d < 0 ? 1 + d * 0.35 : 1);
      });
      var front = Math.sin(a) > 0 ? pair[0] : pair[1];
      if (svg.lastChild !== front) svg.appendChild(front);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function dress(node) {
    var c = node.classList;
    if (!c) return;
    if (c.contains('ai-dots')) stars(node);
    else if (c.contains('hp-m') && node.textContent === '\u2026') { node.textContent = ''; stars(node); }
  }
  new MutationObserver(function (changes) {
    changes.forEach(function (change) { [].forEach.call(change.addedNodes, dress); });
  }).observe(document.body, { childList: true, subtree: true });
})();
}).call(window); } catch (e) { console.error(e); }


/* notifications start when the page has loaded */
(function () {
  function start() {

/* ==================== push-config.js ==================== */
try { (function () {
/* Notifications: the Firebase web config and VAPID public key. Both are safe to be public.
   Never put the service account key (a JSON with "private_key") in this repo.
   While these are empty, the site has no notification button. */
self.GX_PUSH = {
  firebase: {
    apiKey: 'AIzaSyCdifpJDC38BRX9huWLODd0mIu4DQAi7Ps',
    authDomain: 'galaxy-xi-738f5.firebaseapp.com',
    projectId: 'galaxy-xi-738f5',
    storageBucket: 'galaxy-xi-738f5.firebasestorage.app',
    messagingSenderId: '130465252324',
    appId: '1:130465252324:web:685c5fa1e99a69bd68bdf1'
  },
  vapidKey: 'BBvMNJ5B9NvZGs-q4bgV9oN6IFJ6SKcQvSFluDZmDQPokC7SqbkiElgVctLNzg1o48UTf4jwe9jwcf0ImgTzN7o'
};
}).call(window); } catch (e) { console.error(e); }


/* ==================== push.js ==================== */
try { (function () {
/* "Notifications" row in Settings: asks the browser for permission, gets a Firebase Cloud Messaging token
   and saves it (push_save). The database then calls the chat-push function for every new message. */
(function () {
  'use strict';
  var cfg = self.GX_PUSH, KEY = 'gx_push', SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  if (!cfg || !cfg.vapidKey || !cfg.firebase.apiKey) return;
  var can = ('serviceWorker' in navigator) && ('PushManager' in window) && !!window.Notification;
  var lang = document.getElementById('langBtn');
  if (!lang) return;

  var row = document.createElement('button');
  row.type = 'button';
  row.className = 'sp-row';
  row.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/></svg><span class="sp-label">Notifications</span><span class="sp-cur"></span>';
  lang.parentNode.insertBefore(row, lang);
  var state = row.querySelector('.sp-cur'), busy = false;

  /* this browser cannot do notifications: keep the row and say what to do instead of hiding it */
  if (!can) {
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    state.textContent = 'Off';
    row.addEventListener('click', function () {
      window.showToast('Notifications', ios
        ? 'On iPhone: open this site in Safari, tap Share, then Add to Home Screen. Open it from the new icon and turn this on (iOS 16.4 or newer).'
        : 'This browser cannot show notifications. Open the site in Chrome.', 'inf');
    });
    return;
  }

  function isOn() { try { return localStorage.getItem(KEY) === '1' && Notification.permission === 'granted'; } catch (e) { return false; } }
  function setOn(v) { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {} }
  function show(text) { state.textContent = text || (isOn() ? 'On' : 'Off'); }

  var sdk = null;
  function load() {
    if (!sdk) sdk = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-messaging.js')]).then(function (m) {
      return { m: m[1], messaging: m[1].getMessaging(m[0].initializeApp(cfg.firebase)) };
    }).catch(function (e) { sdk = null; throw e; });
    return sdk;
  }

  async function register() {
    var f = await load();
    var reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    var token = await f.m.getToken(f.messaging, { vapidKey: cfg.vapidKey, serviceWorkerRegistration: reg });
    var r = await window.GOYAME_RPC('push_save', { p_token: token });
    if (r && r.error) throw r.error;
  }

  async function off() {
    setOn(false);
    try { var f = await load(); await f.m.deleteToken(f.messaging); } catch (e) {}
  }

  row.addEventListener('click', async function () {
    if (busy) return;
    busy = true;
    try {
      if (isOn()) { await off(); show(); }
      else {
        /* the browser only allows the question right after a tap, so ask first */
        if (await Notification.requestPermission() !== 'granted') show('Blocked');
        else { show('...'); await register(); setOn(true); show(); }
      }
    } catch (e) {
      console.error('Notifications', e);
      show('Failed');
    }
    busy = false;
  });

  /* tokens change now and then: save the current one once after each sign in */
  var synced = false, waiting = false, retryTimer = null, ASKED = 'gx_push_asked';
  /* people who never chose are asked once; the browser question needs their tap, so ask with OK / Cancel */
  function offer() {
    try {
      if (waiting || Notification.permission === 'denied' || isOn() || localStorage.getItem(ASKED)) return;
    } catch (e) { return; }
    waiting = true;
    setTimeout(function () {
      waiting = false;
      if (!document.body.classList.contains('in-app') || isOn()) return;
      try { localStorage.setItem(ASKED, '1'); } catch (e) {}
      window.showConfirm('Notifications', 'Get a notification when a friend sends you a message?', function () { row.click(); }, 'Turn on');
    }, 4000);
  }
  function sync() {
    if (!document.body.classList.contains('in-app')) { synced = false; return; }
    offer();
    if (synced || !isOn()) return;
    synced = true;
    register().then(function () {
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
      show();
    }).catch(function (e) {
      /* Do not leave the device marked as synced after a failed token save.
         Retry once the connection/browser is ready, and keep the status honest. */
      synced = false;
      show('Failed');
      console.error('Notifications', e);
      if (!retryTimer) retryTimer = setTimeout(function () {
        retryTimer = null;
        sync();
      }, 15000);
    });
  }
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('online', sync);
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') sync();
  });
  /* log out removes this device's token, but keeps the On choice, so the next sign in saves a new one */
  window.addEventListener('galaxy:logout', function () {
    if (isOn()) load().then(function (f) { return f.m.deleteToken(f.messaging); }).catch(function () {});
  });
  show();
  sync();
})();
}).call(window); } catch (e) { console.error(e); }
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
