/* app.js: settings, texts and the core of the site, in this order. */


/* ==================== config.js ==================== */
try { (function () {
/* Site settings (safe to be public: this is the Supabase publishable key, never put a secret key here). */
window.GX_CONFIG = {
  SB_URL: 'https://vgqeystxgtllkyqcnper.supabase.co',
  SB_KEY: 'sb_publishable_VBSHCNzOk9eBW1sSlNgHTA_1maHSou3',

  /* ---- Translation (used by translate.js) ----
     The site is English only for now. To turn translation on later:
       1. Put your Translation API key below (Google Cloud Translation API v2), or
          put the address of your own server / Edge Function in TRANSLATE_API_URL
          (it must accept the same request and give the same reply as Google v2).
       2. Add the languages you want to the LANGS list at the top of app.js.
     A key placed here is visible to everyone who opens the site, so in Google Cloud limit it to
     your website address (HTTP referrer) and to the Cloud Translation API only.
     Leave both empty and the site simply stays in English. */
  TRANSLATE_API_KEY: '',
  TRANSLATE_API_URL: ''
};

/* Refresh: the page behind is lightly blurred, with the round-dots loader, until the page you were on is back. */
(function () {
  var signed = false, view = null;
  try {
    view = sessionStorage.getItem('gx_view');
    signed = Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); });
  } catch (e) {}
  if (!signed || !view) return;
  var root = document.documentElement;
  var css = document.createElement('style');
  css.textContent = 'html.gx-calm body *{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important}'
    + '.gx-cover{position:fixed;inset:0;z-index:2147483004;background:#000;transition:opacity .3s ease}'
    + '.gx-cover i{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#fff;opacity:0;transform:translateY(-18px);'
    + 'animation:gxRot 2.1s cubic-bezier(.65,0,.35,1) infinite,gxFade 2.1s linear infinite}'
    + '@keyframes gxRot{0%{rotate:0deg}80%,100%{rotate:360deg}}'
    + '@keyframes gxFade{0%{opacity:0}8%{opacity:1}72%{opacity:1}80%,100%{opacity:0}}';
  document.head.appendChild(css);
  var cover = document.createElement('div');
  cover.className = 'gx-cover';
  cover.setAttribute('role', 'status');
  cover.setAttribute('aria-label', 'Loading');
  for (var i = 0; i < 5; i++) {
    var dot = document.createElement('i');
    dot.style.animationDelay = (i * 0.15) + 's';
    cover.appendChild(dot);
  }
  root.appendChild(cover);
  root.classList.add('gx-calm');
  var start = Date.now(), done = false;
  function show() {
    if (done) return;
    done = true;
    root.classList.remove('gx-calm');
    cover.style.opacity = '0';
    cover.style.pointerEvents = 'none';
    setTimeout(function () { cover.remove(); }, 350);
  }
  (function wait() {
    var b = document.body, login = document.getElementById('login');
    var ready = b && b.classList.contains('in-app') && b.classList.contains('mfa-ok') && window.__gxRestoring === false;
    /* the two-step code box or the login page must never stay covered */
    var stop = document.querySelector('.mfs') || (document.readyState === 'complete' && login && !login.classList.contains('hidden'));
    if (ready) setTimeout(show, 500);
    else if (stop || Date.now() - start > 15000) show();
    else setTimeout(wait, 100);
  })();
})();

/* Small fixes and add-ons (site-fixes.js), chat animations and number change (su-back.js), the AI chat animations (ai-anim.js),
   the typing animation in friends' chats (chat-typing.js) and the serial number for a number change (number-code.js). */

/* Profile page design (see profile.js). */

/* Social links (see social.js). */

/* Edit profile page (edit-profile.js), default cover and photo (edit-cover.js), video cover (video-cover.js). */

/* Make the logos look like the real ones. */
(function () {
  var el = document.createElement('style');
  el.textContent =
    /* no ring: it made a pale line along the edge of the gradient logos */
    '#scPage .sc-ic,.sc-row .sc-ic{border:0!important}'
    + '.sc-ic[aria-label="Messenger"]{background:radial-gradient(circle at 20% 100%,#0099ff 0%,#a033ff 60%,#ff5280 90%,#ff7061 100%)!important}'
    + '.sc-ic[aria-label="Instagram"]{background:radial-gradient(circle at 30% 107%,#fdf497 0%,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285aeb 90%)!important}'
    + '.sc-ic[aria-label="TikTok"] svg{filter:drop-shadow(-1.5px -1px 0 #25f4ee) drop-shadow(1.5px 1px 0 #fe2c55)}'
    /* these two shapes are already a full circle: coloured circle, white letter or plane */
    + '.sc-ic[aria-label="Facebook"]{background:#fff!important;color:#0866ff!important}'
    + '.sc-ic[aria-label="Telegram"]{background:#fff!important;color:#26a5e4!important}'
    + '.sc-ic[aria-label="Facebook"] svg,.sc-ic[aria-label="Telegram"] svg{width:100%;height:100%}'
    /* white ghost with a black outline */
    + '.sc-ic[aria-label="Snapchat"] svg{width:66%;height:66%;overflow:visible}'
    + '.sc-ic[aria-label="Snapchat"] path{fill:#fff;stroke:#000;stroke-width:1.3px;stroke-linejoin:round}';
  document.head.appendChild(el);
})();

/* Chat message box: grows with the text up to about 5 lines, then scrolls.
   The one-line input is swapped for a textarea before chat.js takes hold of it. */
(function () {
  function swap() {
    var old = document.getElementById('chIn');
    if (!old) return false;
    if (old.tagName !== 'INPUT') return true;
    var t = document.createElement('textarea');
    [].forEach.call(old.attributes, function (a) { if (a.name !== 'type') t.setAttribute(a.name, a.value); });
    t.rows = 1;
    old.parentNode.replaceChild(t, old);

    function grow() {
      t.style.height = 'auto';
      if (t.scrollHeight) t.style.height = Math.min(t.scrollHeight, 132) + 'px';
    }
    t.addEventListener('input', grow);
    /* chat.js also sets the text itself (after sending, when editing) */
    var proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    Object.defineProperty(t, 'value', {
      get: function () { return proto.get.call(t); },
      set: function (v) { proto.set.call(t, v); grow(); }
    });

    var css = document.createElement('style');
    css.textContent = '#chPage .ch-bar{align-items:flex-end}'
      + '#chPage .ch-box{height:auto;min-height:46px;border-radius:23px}'
      + '#chPage .ch-bar textarea.ch-in{height:42px;max-height:132px;padding:10px 16px;line-height:22px;resize:none;overflow-y:auto}';
    document.head.appendChild(css);
    return true;
  }
  if (!swap()) {
    var watch = new MutationObserver(function () { if (swap()) watch.disconnect(); });
    watch.observe(document.documentElement, { childList: true, subtree: true });
  }
})();

/* Everything else on the signed-in site (features.js). */
['/profile.js', '/features.js'].forEach(function (src) {
  document.head.appendChild(Object.assign(document.createElement('script'), { src: src, async: false }));
});
}).call(window); } catch (e) { console.error(e); }


/* ==================== texts.js ==================== */
try { (function () {
/* Translation is switched off: the site is English only. Add the texts here when translation is turned on. */

/* Blocked account page. It must run before app.js: app.js signs a blocked person out, so the two access checks are read here first.
   If this code is missing or fails, the old behaviour (sign out) stays. */
(function () {
  'use strict';
  var realFetch = window.fetch, page = null, sheet = null, files = [], info = null, leaving = false;
  if (!realFetch) return;

  function json(data) { return new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } }); }

  window.fetch = function (input, init) {
    var url = String((input && input.url) || input || '');
    var check = url.match(/\/rest\/v1\/rpc\/(am_i_allowed|my_access_status)(\?|$)/);
    if (!check) {
      var req = realFetch.apply(this, arguments);
      /* after a message is sent or refused, find out at once if this account is now blocked */
      if (/\/rest\/v1\/rpc\/(goyame_send|goyame_edit)(\?|$)/.test(url)) {
        req.then(function (r) {
          if (!r.ok) return checkNow();
          [1500, 3500, 7000].forEach(function (ms) { setTimeout(checkNow, ms); });
        }).catch(function () {});
      }
      return req;
    }
    var self = this, args = arguments;
    return realFetch.apply(self, args).then(function (res) {
      if (!res.ok) return res;
      return res.clone().json().then(function (data) {
        if (check[1] === 'my_access_status') {
          if (data && data.blocked) { show(data); return json(Object.assign({}, data, { blocked: false })); }
          hide();
          return res;
        }
        if (data !== 'blocked') return res;
        return realFetch.call(self, url.replace('am_i_allowed', 'my_access_status'), init)
          .then(function (r) { return r.json(); })
          .then(function (a) { if (!a || !a.blocked) return res; show(a); return json('ok'); });
      }).catch(function () { return res; });
    });
  };

  var HELP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>';
  var OUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>';
  var BADGE = '<svg class="bk-ban" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#e41e3f" stroke="#000" stroke-width="4"/><g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><circle cx="20" cy="20" r="8.5"/><path d="M14 14l12 12"/></g></svg>';

  var CSS = '.bk{position:fixed;inset:0;overflow:hidden;overscroll-behavior:none;touch-action:none;background:#000;color:#fff;font-family:Arial,sans-serif;text-align:center;z-index:9000;--u:min(calc(100vw / 728),calc(100vh / 1376));--u:min(calc(100vw / 728),calc(100dvh / 1376))}.bk>div{display:flex;flex-direction:column;align-items:center;width:calc(var(--u)*728);height:100%;margin:0 auto}.bk>div>*{flex:none}.bk button,.bs button{width:auto;margin:0;padding:0;border:0;background:none;box-shadow:none;color:#fff;font-family:inherit;cursor:pointer}.bk .bk-help2{display:flex;align-items:center;gap:calc(var(--u)*12);align-self:flex-end;height:calc(var(--u)*46);margin:calc(var(--u)*40) calc(var(--u)*57) 0 0;font-size:calc(var(--u)*27)}.bk-help2 svg{width:calc(var(--u)*30);height:calc(var(--u)*30)}.bk-av{position:relative;width:calc(var(--u)*198);height:calc(var(--u)*198);margin-top:calc(var(--u)*29)}.bk-av .av{display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:50%;overflow:hidden;background:#3a3b3c;font-size:calc(var(--u)*76)}.bk-av .av img{width:100%;height:100%;object-fit:cover}.bk-av .av svg{width:50%;height:50%;fill:#fff}.bk-av svg.bk-ban{position:absolute;right:calc(var(--u)*2);bottom:calc(var(--u)*6);width:calc(var(--u)*62);height:calc(var(--u)*62)}.bk .bk-name{margin-top:calc(var(--u)*22);font-size:calc(var(--u)*26);line-height:calc(var(--u)*36)}.bk .bk-mail{margin-top:calc(var(--u)*8);font-size:calc(var(--u)*22);line-height:calc(var(--u)*32);color:#8a8a8a}.bk h2{margin:calc(var(--u)*40) 0 0;padding:0;font-size:calc(var(--u)*38);line-height:calc(var(--u)*54);white-space:nowrap}.bk .bk-sub{margin-top:calc(var(--u)*17);font-size:calc(var(--u)*27);line-height:calc(var(--u)*36)}.bk-info{width:calc(var(--u)*656);margin-top:calc(var(--u)*41);border-top:1px solid #333;text-align:left}.bk-info p{position:relative;box-sizing:border-box;height:calc(var(--u)*139);margin:0;padding:calc(var(--u)*28) calc(var(--u)*6) 0;border-bottom:1px solid #333;font-size:calc(var(--u)*28);line-height:calc(var(--u)*36);overflow:hidden;overflow-wrap:anywhere}.bk-info b{display:block;margin-bottom:calc(var(--u)*8);font-weight:400;font-size:calc(var(--u)*21);line-height:calc(var(--u)*30);color:#8a8a8a}.bk-count{position:absolute;right:calc(var(--u)*8);top:calc(var(--u)*28);text-align:right;font-style:normal}.bk-count span{display:block;color:#4ade30;font-weight:700}.bk .bk-exit{display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*20);width:calc(var(--u)*654);height:calc(var(--u)*92);margin:auto 0 calc(var(--u)*38);border:2px solid #666;border-radius:99px;background:linear-gradient(#2b2b2b,#141414);font-size:calc(var(--u)*30);font-weight:700}.bk-exit svg{width:calc(var(--u)*38);height:calc(var(--u)*38)}body.gx-blocked #toast{z-index:9500!important}.bs{position:fixed;inset:0;z-index:9200;background:rgba(0,0,0,.6);opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s;overscroll-behavior:none;font:16px/1.4 Arial,sans-serif;color:#fff}.bs.on{opacity:1;visibility:visible}.bs *{box-sizing:border-box!important;margin:0!important;min-width:0!important;min-height:0!important;text-transform:none!important;letter-spacing:normal!important}.bs-p{position:absolute;left:0;right:0;bottom:0;max-width:520px;margin:0 auto;height:64%;min-height:340px;max-height:100%;display:flex;flex-direction:column;padding:0 15px calc(env(safe-area-inset-bottom,0px) + 16px);box-sizing:border-box;background:#18191b;border-radius:24px 24px 0 0;transform:translateY(100%);transition:transform .3s ease;touch-action:none}.bs.on .bs-p{transform:none}.bs .bs-grab{flex:none!important;align-self:center!important;width:38px!important;height:4px!important;margin-top:9px!important;border-radius:2px!important;background:#666!important}.bs .bs-title{flex:none!important;height:26px!important;margin-top:10px!important;font-size:19px!important;line-height:26px!important;font-weight:700!important;text-align:center!important}.bs .bs-x{position:absolute!important;right:10px!important;top:16px!important;width:40px!important;height:40px!important;font-size:24px!important;line-height:40px!important;text-align:center!important;cursor:pointer!important;display:none!important}.bs.typed .bs-x{display:block!important}.bs .bs-add{flex:none!important;align-self:flex-start!important;display:flex!important;align-items:center!important;gap:10px!important;width:max-content!important;max-width:none!important;height:37px!important;margin-top:12px!important;padding:0 17px!important;overflow:visible!important;white-space:nowrap!important;border-radius:99px!important;background:#333436!important;font-size:14px!important;font-weight:700!important;cursor:pointer!important}.bs .bs-add svg{flex:none!important;display:block!important;width:17px!important;height:17px!important;position:static!important;padding:0!important;fill:none!important;stroke:currentColor!important;opacity:1!important;visibility:visible!important}.bs textarea{flex:1 1 0!important;width:100%!important;height:auto!important;max-height:none!important;margin-top:12px!important;resize:none!important;padding:13px 12px!important;border-radius:14px!important;border:1px solid #444!important;outline:none!important;box-shadow:none!important;background:#000!important;color:#fff!important;font:16px/1.4 Arial,sans-serif!important}.bs small{flex:none!important;display:block!important;height:23px!important;font-size:12px!important;line-height:23px!important;color:#aaa!important;text-align:center!important;overflow:hidden!important;white-space:nowrap!important;text-overflow:ellipsis!important}.bs .bs-send{flex:none!important;display:block!important;width:100%!important;max-width:none!important;height:48px!important;padding:0!important;border:0!important;box-shadow:none!important;border-radius:99px!important;background:#fff!important;color:#000!important;font:700 15px Arial,sans-serif!important;cursor:pointer!important}';

  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }
  function on(node, sel, fn) { node.querySelector(sel).addEventListener('click', fn); }

  function build() {
    if (!document.getElementById('bkCss')) { var css = el('style', '', CSS); css.id = 'bkCss'; document.head.appendChild(css); }
    page = el('div', 'bk', '<div><button type="button" class="bk-help2">Help ' + HELP + '</button><div class="bk-av"><span class="av"></span>' + BADGE + '</div><b class="bk-name"></b><small class="bk-mail"></small><h2>Your account has been blocked</h2><div class="bk-sub">Please read the details below.</div><div class="bk-info"></div><button type="button" class="bk-exit">' + OUT + 'Log out</button></div>');
    document.body.appendChild(page);
    on(page, '.bk-help2', openSheet);
    /* same question as on the home page */
    on(page, '.bk-exit', function () { window.showConfirm('Log Out?', 'Are you sure you want to log out?', logOut); });
  }

  /* stay on top until the login page is ready, so the home page never shows through */
  async function logOut() {
    if (leaving) return;
    leaving = true;
    try {
      window.dispatchEvent(new Event('galaxy:logout'));
      if (window.logout) await window.logout();
    } finally {
      leaving = false;
      clear();
    }
  }

  function note(t) { sheet.querySelector('small').textContent = t; }
  /* written something (or added a file): only the cross closes; empty: swipe down or tap outside */
  function filled() { return !!(sheet.querySelector('textarea').value.trim() || files.length); }
  function mark() { sheet.classList.toggle('typed', filled()); }
  function shut() { document.activeElement.blur(); sheet.classList.remove('on'); }
  function drag(panel) {
    var y0 = null, dy = 0;
    panel.addEventListener('touchstart', function (e) { y0 = filled() ? null : e.touches[0].clientY; dy = 0; }, { passive: true });
    panel.addEventListener('touchmove', function (e) {
      if (y0 === null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      if (!dy) return;
      e.preventDefault();
      panel.style.transition = 'none';
      panel.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: false });
    function end() {
      if (y0 === null) return;
      y0 = null;
      panel.style.transition = panel.style.transform = '';
      if (dy > 90) shut();
    }
    panel.addEventListener('touchend', end);
    panel.addEventListener('touchcancel', end);
  }
  function openSheet() {
    if (!sheet) {
      sheet = el('div', 'bs', '<div class="bs-p" role="dialog" aria-label="Help"><div class="bs-grab"></div><div class="bs-x" role="button" tabindex="0" aria-label="Close">\u2715</div><div class="bs-title">Help</div><div class="bs-add" role="button" tabindex="0"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/></svg>Upload</div><textarea maxlength="700" placeholder="Write your message" aria-label="Your message"></textarea><small role="status"></small><button type="button" class="bs-send">Send request</button><input type="file" multiple accept="image/*,.pdf" hidden></div>');
      document.body.appendChild(sheet);
      var input = sheet.querySelector('input');
      sheet.addEventListener('click', function (e) { if (e.target === sheet && !filled()) shut(); });
      on(sheet, '.bs-x', shut);
      on(sheet, '.bs-add', function () { input.click(); });
      sheet.querySelector('textarea').addEventListener('input', mark);
      input.addEventListener('change', function () {
        var all = [].slice.call(input.files);
        files = all.filter(function (f) { return f.size <= 5242880; }).slice(0, 3);
        note(files.map(function (f) { return f.name; }).join(', ') + (files.length < all.length ? ' (up to 3 files, 5 MB each)' : ''));
        input.value = '';
        mark();
      });
      drag(sheet.querySelector('.bs-p'));
      on(sheet, '.bs-send', send);
    }
    note('');
    mark();
    void sheet.offsetWidth;
    sheet.classList.add('on');
  }
  async function send() {
    var btn = this, box = sheet.querySelector('textarea'), text = box.value.trim();
    if (!text) { note('Please write a short message first.'); return; }
    btn.disabled = true; note('Sending\u2026');
    try {
      var c = await window.GOYAME_CLIENT(), paths = [];
      var uid = (await c.auth.getSession()).data.session.user.id;
      for (var i = 0; i < files.length; i++) {
        var ext = (files[i].name.split('.').pop() || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5);
        var path = uid + '/' + Date.now() + '-' + i + '.' + ext;
        var up = await c.storage.from('block-files').upload(path, files[i]);
        if (up.error) throw up.error;
        paths.push(path);
      }
      var state = await window.GOYAME_RPC('goyame_review_request', { p_text: text + (paths.length ? '\nFiles (block-files): ' + paths.join(', ') : '') });
      note(state === 'ok' ? 'Your request was sent.' : state === 'wait' ? 'You already sent a request today.' : 'Could not send the request.');
      if (state === 'ok') { box.value = ''; files = []; mark(); }
    } catch (e) { note('Could not send the request. Please try again.'); }
    btn.disabled = false;
  }

  /* time left of a temporary block */
  function count() {
    var row = page && page.querySelector('.bk-info p:nth-child(2)');
    var until = info && info.until_at ? Date.parse(info.until_at) : 0;
    if (!row || !until) return;
    var t = row.querySelector('.bk-count');
    if (!t) { t = el('em', 'bk-count', '<b>Unblocks in</b><span></span>'); row.appendChild(t); }
    var s = Math.max(0, Math.floor((until - Date.now()) / 1000));
    t.lastChild.textContent = Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm ' + (s % 60) + 's';
  }
  setInterval(count, 1000);

  function fill() {
    var box = page.querySelector('.bk-info');
    var when = info.blocked_at ? new Date(info.blocked_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
    box.textContent = '';
    [['Reason', info.reason || 'Not specified'], ['Blocked on', when || 'Not specified'], ['What happened', info.details || 'No more details were given.'], ['What you can\u2019t do', 'Use chat and send messages.']].forEach(function (r) {
      var p = el('p'), b = el('b');
      b.textContent = r[0];
      p.appendChild(b);
      p.appendChild(document.createTextNode(r[1]));
      box.appendChild(p);
    });
    count();
    if (!window.GOYAME_CLIENT) return;
    window.GOYAME_CLIENT().then(function (c) { return c.auth.getSession(); }).then(function (r) {
      var u = r.data.session && r.data.session.user;
      if (!u || !page) return;
      var m = u.user_metadata || {}, name = m.custom_name || m.full_name || m.name || m.user_name || (u.email || '').split('@')[0];
      page.querySelector('.bk-name').textContent = name;
      page.querySelector('.bk-mail').textContent = u.email || '';
      if (window.__setAvatar) window.__setAvatar(page.querySelector('.av'), m.custom_avatar || m.avatar_url || m.picture || '', name);
    }).catch(function () {});
  }

  function show(data) {
    info = data;
    if (!page) {
      build();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    document.body.classList.add('gx-blocked');
    fill();
  }
  function clear() {
    if (!page || leaving) return;
    page.remove();
    if (sheet) sheet.remove();
    page = sheet = null; files = [];
    document.body.classList.remove('gx-blocked');
  }
  function hide() { clear(); }
  window.addEventListener('galaxy:logout', clear);

  /* someone blocked (or unblocked) while the site is open: check every 5 seconds */
  function checkNow() {
    if (!window.GOYAME_CLIENT || document.hidden) return;
    window.GOYAME_CLIENT().then(function (c) {
      return c.auth.getSession().then(function (r) { if (r.data.session) return c.rpc('my_access_status'); });
    }).catch(function () {});
  }
  setInterval(checkNow, 5000);
  document.addEventListener('visibilitychange', checkNow);
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== app.js ==================== */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var reducedMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* =====================================================================
     Language
     The site is English only for now.
     To add a language later: add one line to LANGS below, like
       { id: 'xx', name: 'Native name', flag: '<svg shapes of the flag>' }
     and put the translation API key in config.js. translate.js then translates the texts of texts.js.
     ===================================================================== */
  var LANG_KEY = 'gox_lang';
  var FLAG_OPEN = '<svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
  var LANGS = [
    { id: 'en', name: 'English', flag: '<rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="#fff" stroke-width="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#C8102E" stroke-width="3"/><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="13"/><path d="M30 0v40M0 20h60" stroke="#C8102E" stroke-width="8"/>' }
  ];
  window.GX_LANGS = LANGS.map(function (l) { return l.id; });   // translate.js reads this list
  var TICK_SVG = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';

  var curLang = 'en';
  try {
    var savedLang = localStorage.getItem(LANG_KEY);
    if (LANGS.some(function (l) { return l.id === savedLang; })) curLang = savedLang;
  } catch (e) {}
  document.documentElement.lang = curLang;

  // Texts are shown as they are; translate.js (translation API) swaps them on the page when a language other than English is chosen
  function tr(s) { return s; }
  var T = tr;

  function flagHtml(l) { return '<span class="flag">' + FLAG_OPEN + l.flag + '</svg></span>'; }

  function renderLangUi() {
    var cur = LANGS.filter(function (l) { return l.id === curLang; })[0] || LANGS[0];
    $('langCur').textContent = cur.name;
    var menu = $('langMenu');
    menu.innerHTML = '';
    LANGS.forEach(function (l) {
      var opt = document.createElement('div');
      opt.className = 'lang-opt' + (l.id === curLang ? ' selected' : '');
      opt.setAttribute('role', 'option');
      opt.setAttribute('aria-selected', l.id === curLang ? 'true' : 'false');
      opt.innerHTML = flagHtml(l) + '<span class="lang-opt-name"></span>' + TICK_SVG;
      opt.querySelector('.lang-opt-name').textContent = l.name;
      opt.addEventListener('click', function () { closeLangMenu(); chooseLang(l.id); });
      menu.appendChild(opt);
    });
  }
  function chooseLang(id) {
    if (!LANGS.some(function (l) { return l.id === id; })) return;
    curLang = id;
    try { localStorage.setItem(LANG_KEY, id); } catch (e) {}
    document.documentElement.lang = id;   // translate.js watches this and translates the page
    renderLangUi();
  }
  function closeLangMenu() {
    $('langMenu').classList.add('hidden');
    $('langBtn').setAttribute('aria-expanded', 'false');
  }
  $('langBtn').addEventListener('click', function () {
    var menu = $('langMenu');
    var open = menu.classList.contains('hidden');
    menu.classList.toggle('hidden', !open);
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('#langWrap')) closeLangMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLangMenu(); });

  renderLangUi();

  /* =====================================================================
     Loader, pages, toast
     ===================================================================== */
  var startupDone = false;


  function showPage(id) {
    if ((id === 'success' || id === 'search') && !hasSavedSession() && !entering) id = 'login';
    closeSP();
    document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('hidden', p.id !== id); });
    document.body.classList.toggle('in-app', id === 'success' || id === 'search');
    document.body.classList.toggle('on-search', id === 'search');
    window.scrollTo(0, 0);
  }

  var TOAST_ICONS = {
    load: '<span class="tb"><i></i><i></i><i></i></span>',
    ok: '<svg viewBox="0 0 24 24"><circle class="ring" pathLength="1" cx="12" cy="12" r="10"/><path class="mark" pathLength="1" d="M7.5 12.6l3 3L16.6 9"/></svg>',
    err: '<svg viewBox="0 0 24 24"><circle class="ring" pathLength="1" cx="12" cy="12" r="10"/><path class="mark" pathLength="1" d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4"/></svg>',
    inf: '<svg viewBox="0 0 24 24"><circle class="ring" pathLength="1" cx="12" cy="12" r="10"/><path class="mark" pathLength="1" d="M12 11v5.2"/><circle class="dot" cx="12" cy="7.9" r="1.1"/></svg>'
  };

  function toastKind(title) {
    var t = String(title || '');
    if (/wrong|invalid|fail|not (saved|supported|changed)|error|incorrect|denied|blocked|restricted/i.test(t)) return 'err';
    if (/saved|changed|added|copied|deleted|removed|restored|unlocked|success|signed|welcome/i.test(t)) return 'ok';
    return 'inf';
  }

  var toastTimer, toastArm;
  function hideToast() {
    clearTimeout(toastTimer);
    clearTimeout(toastArm);
    $('toast').classList.remove('show');
    document.removeEventListener('pointerdown', hideToast, true);
  }
  function showToast(title, text, kind) {
    var k = kind;
    if (!k) {
      var busy = !/…|\.\.\./.test(String(text)) ? false : /^(please wait|signing|logging|sending|checking|verifying|creating|loading|opening)/i.test(String(title));
      var failed = /wait one minute|too many|try again|could not|failed/i.test(String(text));
      k = (busy && !failed) ? 'load' : toastKind(title);
    }
    $('toast').classList.remove('confirm');
    $('toastTitle').textContent = title;
    $('toastText').textContent = text;
    var icon = $('toastIcon');
    icon.className = 'toast-icon ' + k;
    icon.innerHTML = TOAST_ICONS[k];
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    clearTimeout(toastArm);
    document.removeEventListener('pointerdown', hideToast, true);
    toastArm = setTimeout(function () { document.addEventListener('pointerdown', hideToast, true); }, 700);
    toastTimer = setTimeout(hideToast, 5000);
  }

  // Confirm notification with Cancel (black) and OK (white) buttons
  function showConfirm(title, text, onOk, okLabel, onCancel) {
    showToast(title, text, 'inf');
    clearTimeout(toastTimer);
    clearTimeout(toastArm);
    document.removeEventListener('pointerdown', hideToast, true);
    $('toast').classList.add('confirm');
    $('toastOk').textContent = okLabel || 'OK';
    $('toastCancel').textContent = 'Cancel';
    $('toastCancel').onclick = function () { hideToast(); if (onCancel) onCancel(); };
    $('toastOk').onclick = function () { hideToast(); if (onOk) onOk(); };
  }

  /* =====================================================================
     Network status
     ===================================================================== */
  var net = { off: navigator.onLine ? 0 : 1, slow: 0, err: 0, cn: 0 };
  var netPill = $('netPill');
  var netText = netPill.querySelector('span');

  function netRender() {
    var down = net.off || net.err;
    var slow = net.slow || net.cn;
    if (down || slow) {
      netText.textContent = tr(down ? 'No internet connection' : 'Slow connection…');
      netPill.classList.remove('hidden');
    } else {
      netPill.classList.add('hidden');
    }
  }
  function netSet(key, on) { net[key] = on ? 1 : 0; netRender(); }

  (function watchConnection() {
    var conn = navigator.connection || navigator.mozConnection;
    if (conn) {
      var update = function () { net.cn = /(^|-)2g$/.test(conn.effectiveType || '') ? 1 : 0; netRender(); };
      try { conn.addEventListener('change', update); } catch (e) {}
      update();
    }
    var nativeFetch = window.fetch;
    if (nativeFetch) {
      var inflight = 0, slowTimer = null;
      window.fetch = function (input, init) {
        var url = String((input && input.url) || input || '');
        var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        var tracked = (method === 'GET' || method === 'HEAD') && !/\/storage\/v1\//.test(url) && !/^(blob|data):/.test(url);
        function done() {
          if (!tracked) return;
          inflight = Math.max(0, inflight - 1);
          if (!inflight) {
            clearTimeout(slowTimer);
            slowTimer = null;
            if (net.slow) netSet('slow', false);
          }
        }
        if (tracked) {
          inflight++;
          if (!slowTimer) slowTimer = setTimeout(function () { if (inflight > 0) netSet('slow', true); }, 4000);
        }
        return nativeFetch.apply(this, arguments).then(function (res) {
          done();
          if (net.err) netSet('err', false);
          return res;
        }, function (err) {
          done();
          if (!(err && err.name === 'AbortError') && !/^(blob|data):/.test(url)) netSet('err', true);
          throw err;
        });
      };
    }
    netRender();
  })();

  window.addEventListener('offline', function () {
    if (startupDone) {
      netSet('off', true);
    } else {
      
      
    }
  });
  window.addEventListener('online', function () {
    
    netSet('off', false);
    netSet('err', false);
    if (startupDone) {
      
      showToast('Back Online', 'The internet is back. You can continue.', 'ok');
    }
  });

  /* =====================================================================
     Sign in (Supabase)
     ===================================================================== */
  var SB_URL = window.GX_CONFIG.SB_URL;   // set in config.js
  var SB_KEY = window.GX_CONFIG.SB_KEY;   // set in config.js
  var sbClient = null, sbPromise = null;

  // Bad internet: give up after a short time instead of hanging for minutes
  function fetchT(url, opts, ms) {
    opts = opts || {};
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, ms);
    if (opts.signal) {
      if (opts.signal.aborted) ctl.abort();
      else opts.signal.addEventListener('abort', function () { ctl.abort(); }, { once: true });
    }
    var o = {};
    for (var k in opts) o[k] = opts[k];
    o.signal = ctl.signal;
    return fetch(url, o).then(function (r) { clearTimeout(timer); return r; },
                              function (e) { clearTimeout(timer); throw e; });
  }
  function sbFetch(url, opts) {
    var u = String(url && url.url ? url.url : url);
    return fetchT(url, opts, /\/(auth|rest)\/v1\//.test(u) ? 12000 : 60000);
  }
  var authUser = null;
  var entering = false;
  var attempts = [];

  function loadSupabase() {
    if (sbPromise) return sbPromise;
    sbPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
      s.onload = function () {
        clearTimeout(slow);
        try {
          sbClient = window.supabase.createClient(SB_URL, SB_KEY, { global: { fetch: sbFetch } });
          sbClient.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT') forceLogout(); });
          resolve(sbClient);
        }
        catch (e) { reject(e); }
      };
      var slow = setTimeout(function () { if (!sbClient) { sbPromise = null; s.onload = s.onerror = null; reject(new Error('Could not load the sign-in service. network timeout')); } }, 12000);
      s.onerror = function () { clearTimeout(slow); sbPromise = null; reject(new Error('Could not load the sign-in service.')); };
      document.head.appendChild(s);
    });
    return sbPromise;
  }

  function providerId(user) {
    var m = (user && user.user_metadata) || {};
    return String(m.provider_id || m.sub || '');
  }
  function isEmailUser(user) {
    return !!(user && user.app_metadata && user.app_metadata.provider === 'email');
  }
  function isOwner(user) { return !!user && window.__ownSrv === true; }

  function isAuthRejected(err) {
    var msg = String((err && (err.message || err.name)) || '');
    if (err && err.name === 'AuthRetryableFetchError') return false;
    if (/fetch|network|retry|timeout/i.test(msg)) return false;
    var code = err && err.status;
    return code === 401 || code === 403 || code === 404 || /session|jwt|token|expired|not found|user/i.test(msg);
  }

  function authBusy(on) {
    document.querySelectorAll('#login button').forEach(function (b) { b.disabled = on; });
  }
  function clearLoading() {
    document.querySelectorAll('#login .auth-btn.loading').forEach(function (b) { b.classList.remove('loading'); });
  }

  // Returns the session if the person is allowed in, otherwise null.
  // strict = true: network failures throw, and a failed access check still lets a saved session resume.
  async function checkSession(strict) {
    var client = await loadSupabase();
    var res = await client.auth.getSession();
    var session = res && res.data && res.data.session;
    if (!session) {
      if (strict && res && res.error && /fetch|network|retry|timeout/i.test(String(res.error.message || res.error.name || ''))) {
        throw new Error('network');
      }
      return null;
    }

    // Run all the server checks at the same time (was one after another = slow)
    var needAllow = !!(providerId(session.user) || isEmailUser(session.user));
    var rs = await Promise.all([
      client.auth.getUser(),
      Promise.resolve(client.rpc('goyame_is_owner')).catch(function () { return null; }),
      needAllow ? Promise.resolve(client.rpc('am_i_allowed')) : Promise.resolve(null),
      Promise.resolve(client.rpc('my_access_status')).catch(function () { return null; })
    ]);
    var who = rs[0], o = rs[1], allowed = rs[2], acc = rs[3];

    // Is this session still valid (logged out everywhere / revoked)?
    if (who && who.error) {
      if (isAuthRejected(who.error)) {
        try { await client.auth.signOut({ scope: 'local' }); } catch (e) {}
        return null;
      }
      if (strict) throw new Error('network');
    } else if (who && who.data && !who.data.user) {
      try { await client.auth.signOut({ scope: 'local' }); } catch (e) {}
      return null;
    }

    window.__ownSrv = !!(o && !o.error && o.data === true);

    var owner = isOwner(session.user);
    var status = 'ok';
    if (needAllow) {
      if (allowed.error) { if (!owner) status = 'error'; }
      else status = allowed.data;
    } else {
      status = 'blocked';
    }

    if (status === 'ok' && !owner) {
      if (acc && !acc.error && acc.data && (acc.data.blocked || acc.data.sign_in_off)) status = 'acoff';
    }

    if (status === 'error' && strict) { authUser = session.user; return session; }
    if (status !== 'ok') {
      await client.auth.signOut();
      if (status === 'acoff') showToast('Access Blocked', 'The owner turned off sign in for this account.', 'err');
      else if (status === 'restricted') showToast('Access Restricted', 'Only people approved by the owner can sign in right now.', 'err');
      else if (status === 'error') showToast('Please Try Again', 'Could not check your access. Check your internet and try again.', 'err');
      else showToast('Access Blocked', 'The owner has removed your access to Galaxy.', 'err');
      return null;
    }
    authUser = session.user;
    return session;
  }

  /* Back button inside the app: never lead back to the login / OAuth pages.
     Two history entries are made on the first tap (Chrome only keeps entries added after a user tap);
     pressing back from the home screen just stays in the app. */
  var appGuard = false, guardArmed = false;
  function armAppGuard() {
    if (appGuard || guardArmed) return;
    guardArmed = true;
    var go = function () {
      document.removeEventListener('pointerdown', go, true);
      document.removeEventListener('keydown', go, true);
      guardArmed = false;
      if (appGuard || !document.body.classList.contains('in-app')) return;
      appGuard = true;
      try {
        history.replaceState({ gapp: 'base' }, '', window.location.pathname);
        history.pushState({ gapp: 'top' }, '', window.location.pathname);
      } catch (e) { appGuard = false; }
    };
    document.addEventListener('pointerdown', go, true);
    document.addEventListener('keydown', go, true);
  }
  function resetAppGuard() { appGuard = false; }
  function onSignedIn(silent) {
    armAppGuard();
    authBusy(false);
    if (silent) {
      showPage('success');
      
      return;
    }
    showPage('success');
  }

  async function enterSite() {
    if (entering) return;
    var login = $('login');
    if (login.classList.contains('hidden')) return;
    entering = true;
    onSignedIn(false);
  }

  async function startLogin(provider, label, btn) {
    var now = Date.now();
    attempts = attempts.filter(function (t) { return now - t < 60000; });
    if (attempts.length >= 5) {
      showToast('Please Wait', 'Too many sign-in tries. Wait one minute and try again.', 'inf');
      return;
    }
    attempts.push(now);
    var dog = 0;

    try {
      if (navigator.onLine === false) {
        showToast('No Internet', 'Connect to the internet and try again.', 'err');
        return;
      }
      authBusy(true);
      btn.classList.add('loading');
      showToast('Please Wait', 'Opening ' + label + '…', 'load');
      dog = setTimeout(function () {
        authBusy(false);
        btn.classList.remove('loading');
        showToast('Something Went Wrong', 'Could not reach the server. Check your internet and try again.', 'err');
      }, 20000);

      if (await checkSession()) {
        clearTimeout(dog);
        authBusy(false);
        btn.classList.remove('loading');
        await enterSite();
        return;
      }

      if (provider === 'google') {
        try {
          var r = await fetchT(SB_URL + '/auth/v1/settings', { headers: { apikey: SB_KEY } }, 8000);
          if (r.ok) {
            var cfg = await r.json();
            if (cfg && cfg.external && cfg.external.google === false) {
              authBusy(false);
              btn.classList.remove('loading');
              showToast('Google Not Ready', 'Google sign-in is not turned on yet. Please try GitHub or come back later.', 'inf');
              return;
            }
          }
        } catch (e) {}
      }

      var options = { redirectTo: window.location.origin + window.location.pathname };
      if (provider === 'google') options.queryParams = { prompt: 'select_account' };
      var client = await loadSupabase();
      var out = await client.auth.signInWithOAuth({ provider: provider, options: options });
      clearTimeout(dog);
      if (out && out.error) throw out.error;
    } catch (err) {
      clearTimeout(dog);
      authBusy(false);
      btn.classList.remove('loading');
      var msg = String((err && err.message) || '');
      showToast('Something Went Wrong',
        /fetch|network|failed to|timeout/i.test(msg) ? 'Could not reach the server. Check your internet and try again.'
          : /not enabled|unsupported provider/i.test(msg) ? label + ' sign-in is not turned on yet.'
          : msg || 'Please try again.',
        'err');
    }
  }

  $('googleBtn').addEventListener('click', function () { startLogin('google', 'Google', this); });
  $('githubBtn').addEventListener('click', function () { startLogin('github', 'GitHub', this); });

  function hasSavedSession() {
    try {
      if (/[?#&](code|access_token)=/.test(window.location.search + window.location.hash)) return true;
      return Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); });
    } catch (e) { return false; }
  }

  async function resumeSession() {
    try {
      var fromRedirect = /[?#&](code|access_token)=/.test(window.location.search + window.location.hash);
      await loadSupabase();
      var session = null;
      for (var i = 0; i < 3; i++) {
        try { session = await checkSession(true); break; }
        catch (e) { if (i === 2) throw e; await sleep(2000); }
      }
      if (fromRedirect && window.history && history.replaceState) history.replaceState(null, '', window.location.pathname);
      if (!session) return false;
      entering = true;
      onSignedIn(!fromRedirect);
      return true;
    } catch (e) {
      entering = false;
      return false;
    }
  }

  async function signOutLocal() {
    entering = false;
    authUser = null;
    window.__ownSrv = false;
    try {
      var client = await Promise.race([loadSupabase(), sleep(4000).then(function () { throw new Error('slow'); })]);
      await Promise.race([client.auth.signOut({ scope: 'local' }), sleep(4000)]);
    } catch (e) {}
    try {
      Object.keys(localStorage).forEach(function (k) { if (/^sb-/.test(k)) localStorage.removeItem(k); });
    } catch (e) {}
  }

  function logoutReason(err) {
    var msg = String((err && (err.message || err.code)) || '');
    if (/user.*(not exist|not found|deleted)|not found/i.test(msg)) return 'Your account could not be found. It may have been removed. Contact support.';
    if (/session|expired|jwt|token/i.test(msg)) return 'Your session expired or was closed from another device. Please sign in again.';
    return 'You were signed out of your account. Please sign in again.';
  }
  async function forceLogout(err) {
    if (!entering) return;
    var text = logoutReason(err && err.message !== undefined ? err : null);
    window.dispatchEvent(new Event('galaxy:logout'));   // stop chat, live connection, polling, pop-ups at once
    resetAppGuard();
    await signOutLocal();
    showPage('login');
    var lg = $('login');
    lg.classList.remove('slide-up'); void lg.offsetWidth; lg.classList.add('slide-up');
    setTimeout(function () { lg.classList.remove('slide-up'); }, 700);
    // back button must never lead to the signed-in pages again
    try { history.replaceState({ glogin: 1 }, '', window.location.pathname); history.pushState({ glogin: 1 }, '', window.location.pathname); } catch (e) {}
    authBusy(false);
    clearLoading();
    setTimeout(function () { showToast('Session Ended', text, 'inf'); }, 450);
  }
  async function verifySignedIn() {
    if (!entering || !document.body.classList.contains('in-app') || !navigator.onLine) return;
    try {
      var client = await loadSupabase();
      var r = await client.auth.getUser();
      if (r && r.error && isAuthRejected(r.error)) await forceLogout(r.error);
      else if (r && r.data && !r.data.user && !r.error) await forceLogout();
    } catch (e) {}
  }
  window.addEventListener('storage', function (e) { if (e.key && /^sb-.*-auth-token$/.test(e.key) && !e.newValue) forceLogout(); });
  setInterval(verifySignedIn, 8000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) verifySignedIn(); });
  window.addEventListener('online', verifySignedIn);

  async function logout() {
    await signOutLocal();
    showPage('login');
    resetAppGuard();
    try { history.replaceState({ glogin: 1 }, '', window.location.pathname); history.pushState({ glogin: 1 }, '', window.location.pathname); } catch (e) {}
    authBusy(false);
    clearLoading();
    showToast('Logged Out', 'You are logged out. Sign in again to continue.', 'ok');
  }

  // Coming back from the OAuth page with the back button
  window.addEventListener('pageshow', function (e) {
    if (e && e.persisted) { authBusy(false); clearLoading(); }
    // Back button after signing in: the browser may bring back the old login screen from memory.
    // Signed in already → reload, which takes you straight into the app.
    if (e && e.persisted && hasSavedSession() && !document.body.classList.contains('in-app') && !entering) { window.location.replace(window.location.pathname); return; }
    // Back button after logout: the browser may restore the old logged-in screen from memory.
    // If there is no saved session any more, always show the login page.
    if (!hasSavedSession() && document.body.classList.contains('in-app')) {
      entering = false;
      authUser = null;
      window.__ownSrv = false;
      showPage('login');
      authBusy(false);
      clearLoading();
    }
  });
  window.addEventListener('popstate', function () {
    if (!document.body.classList.contains('in-app') && !entering && hasSavedSession() && !$('login').classList.contains('hidden')) window.location.replace(window.location.pathname);
  });
  // Same check when the tab becomes visible again (covers restored pages on some phones)
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (!hasSavedSession() && document.body.classList.contains('in-app')) {
      entering = false;
      authUser = null;
      window.__ownSrv = false;
      showPage('login');
    }
  });

  // Error message sent back by the sign-in provider
  (function showRedirectError() {
    var m = (window.location.search + window.location.hash).match(/[?#&]error_description=([^&]*)/);
    if (!m) return;
    if (window.history && history.replaceState) history.replaceState(null, '', window.location.pathname);
    var text;
    try { text = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { text = m[1]; }
    setTimeout(function () { showToast('Something Went Wrong', text, 'err'); }, 1500);
  })();

  loadSupabase().catch(function () {});

  /* ===== Settings + Profile side panel ===== */
  var spOpen = false;
  function openSP() {
    if (spOpen) return;
    spOpen = true;
    document.body.classList.add('sp-open');
    $('spPanel').removeAttribute('inert');
    $('spPanel').setAttribute('aria-hidden', 'false');
    $('spTab').setAttribute('aria-expanded', 'true');
    fillProfile();
    loadMyNo();
  }
  function avatarOf(u) {
    var m = (u && u.user_metadata) || {};
    var url = m.custom_avatar || m.avatar_url || m.picture || '';
    if (!url && u && u.identities) {
      for (var i = 0; i < u.identities.length && !url; i++) {
        var d = u.identities[i].identity_data || {};
        url = d.avatar_url || d.picture || '';
      }
    }
    return /^https:\/\//i.test(url) ? url : '';
  }
  function setAvatar(el, url, name) {
    el.textContent = '';
    if (url) {
      var img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onerror = function () { setAvatar(el, '', name); };
      img.src = url;
      el.appendChild(img);
    } else if (name) {
      el.textContent = (Array.from(name.trim())[0] || '').toUpperCase();
    } else {
      el.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0z"/></svg>';
    }
  }
  var PROV_LOGO = {
    google: '<svg viewBox="0 0 48 48" aria-label="Google"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-label="GitHub" fill="#fff"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>'
  };
  var curUser = null;
  function fillProfile() {
    return loadSupabase().then(function (c) { return c.auth.getSession(); }).then(function (r) {
      applyUser(r && r.data && r.data.session && r.data.session.user);
    }).catch(function () {});
  }
  function applyUser(u) {
    {
      if (!u) return;
      curUser = u;
      var m = u.user_metadata || {};
      var email = u.email || m.email || '';
      var name = m.custom_name || m.full_name || m.name || m.user_name || m.preferred_username || (email ? email.split('@')[0] : '');
      var prov = (u.app_metadata && u.app_metadata.provider) || '';
      var provName = prov ? prov.charAt(0).toUpperCase() + prov.slice(1) : '';
      var url = avatarOf(u);
      setAvatar($('spAv'), url, name); setAvatar($('pfAv'), url, name);
      window.__myAvatar = { url: url, name: name };
      Array.prototype.forEach.call(document.querySelectorAll('.vc-ava[data-me] .av'), function (n) { setAvatar(n, url, name); });
      $('spName').textContent = name; $('spMail').textContent = email;
      $('pfName').textContent = name;
      $('pfNameIn').value = name; $('pfNameIn').dataset.orig = name;
      $('pfMail2').textContent = email || '-';
      $('pfProv').innerHTML = PROV_LOGO[prov] || ''; $('pfProv').title = provName;
      $('pfReset').classList.toggle('hidden', !m.custom_avatar);
      $('pfSave').disabled = true;
    }
  }
  function loadMyNo() {
    return loadSupabase().then(function (c) { return c.rpc('goyame_my_profile'); }).then(function (r) {
      if (r && !r.error && r.data) $('pfNo').textContent = String(r.data);
    }).catch(function () {});
  }
  /* ----- view / edit mode ----- */
  var pfEditing = false, PEN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>', X_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>';
  function setEdit(on, revert) {
    pfEditing = on; $('pfPage').classList.toggle('editing', on);
    $('pfNameIn').readOnly = !on; $('pfHide').disabled = !on;
    if (revert) {
      $('pfNameIn').value = $('pfNameIn').dataset.orig || '';
      $('pfHide').checked = $('pfHide').dataset.orig === '1';
      syncSave();
    }
    $('pfPen').innerHTML = on ? X_SVG : PEN_SVG; $('pfPen').setAttribute('aria-label', on ? 'Cancel' : 'Edit');
  }
  $('pfPen').addEventListener('click', function () { setEdit(!pfEditing, pfEditing); });
  /* ----- who looked at my profile ----- */
  var vwRows = [], vwSheet = null;
  function vwMk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function vwAv(row) { var a = vwMk('span', 'av'); if (window.__setAvatar) window.__setAvatar(a, /^https:\/\//i.test(row.avatar || '') ? row.avatar : '', row.name || ''); return a; }
  function vwAgo(iso) {
    var m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (!(m >= 1)) return T('just now');
    if (m < 60) return String(T('{n} min')).replace('{n}', m);
    var h = Math.floor(m / 60);
    if (h < 24) return String(T('{n} h')).replace('{n}', h);
    return String(T('{n} d')).replace('{n}', Math.floor(h / 24));
  }
  function paintViews() {
    var b = $('pfViews'); b.textContent = '';
    if (!vwRows.length) { b.hidden = true; return; }
    b.hidden = false;
    vwRows.slice(0, 3).forEach(function (r) { b.appendChild(vwAv(r)); });
    if (vwRows.length > 3) b.appendChild(vwMk('span', 'vcnt', '+' + (vwRows.length - 3)));
  }
  function loadViewers() {
    return window.GOYAME_RPC('goyame_profile_viewers').then(function (rows) { vwRows = rows || []; paintViews(); if (vwSheet && vwSheet.classList.contains('show')) fillViews(); }).catch(function () {});
  }
  function fillViews() {
    var list = vwSheet.querySelector('.vw-list'); list.textContent = '';
    vwRows.forEach(function (r) {
      var row = vwMk('div', 'vw-row'), info = vwMk('div');
      info.appendChild(vwMk('b', '', r.name || 'User'));
      info.appendChild(vwMk('span', '', vwAgo(r.last_at) + (r.cnt > 1 ? ' · ' + r.cnt + ' ' + T('views') : '')));
      row.appendChild(vwAv(r)); row.appendChild(info); list.appendChild(row);
    });
  }
  function showViews() {
    if (!vwSheet) {
      vwSheet = vwMk('div', 'cd-wrap');
      var sh = vwMk('div', 'cd-sheet'); sh.appendChild(vwMk('div', 'vw-h')); sh.appendChild(vwMk('div', 'vw-list'));
      vwSheet.appendChild(sh); document.body.appendChild(vwSheet);
      vwSheet.addEventListener('click', function (e) { if (e.target === vwSheet) hideViews(); });
    }
    vwSheet.querySelector('.vw-h').textContent = T('Profile views') + ' · ' + vwRows.length;
    fillViews(); vwSheet.classList.add('show');
    loadViewers();
  }
  function hideViews() { if (vwSheet) vwSheet.classList.remove('show'); }
  $('pfViews').addEventListener('click', showViews);

  var pfOpen = false;
  function openPF() {
    if (pfOpen) return;
    pfOpen = true;
    loadViewers();
    document.body.classList.add('pf-open');
    $('pfPage').removeAttribute('inert');
    setEdit(false, true);
    loadHide();
    $('pfPage').setAttribute('aria-hidden', 'false');
    try { history.pushState({ gprofile: 1 }, ''); } catch (e) {}
  }
  function closePF(fromPop) {
    if (!pfOpen) return;
    pfOpen = false; hideViews();
    document.body.classList.remove('pf-open');
    $('pfPage').setAttribute('inert', '');
    $('pfPage').setAttribute('aria-hidden', 'true');
    if (!fromPop && history.state && history.state.gprofile) history.back();
  }
  /* ----- edit profile ----- */
  var AV_BUCKET = 'avatars';
  function updateMeta(data) {
    return loadSupabase().then(function (c) { return c.auth.updateUser({ data: data }); }).then(function (r) {
      if (r && r.error) throw r.error;
      applyUser(r.data.user);
      return r.data.user;
    });
  }
  function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var S = 256, w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
        var cv = document.createElement('canvas'); cv.width = S; cv.height = S;
        cv.getContext('2d').drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, S, S);
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) { b ? resolve(b) : reject(new Error('image')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }
  function nameChanged() { var i = $('pfNameIn'); return i.value.trim() !== (i.dataset.orig || ''); }
  function hideChanged() { return $('pfHide').checked !== ($('pfHide').dataset.orig === '1'); }
  $('pfHide').addEventListener('change', syncSave);
  function syncSave() { $('pfSave').disabled = !(nameChanged() || hideChanged()); }
  function getHide() {
    return window.GOYAME_RPC('goyame_my_profile').then(function (no) { return window.GOYAME_RPC('goyame_socials_get', { p_no: String(no) }); });
  }
  function loadHide() {
    getHide().then(function (l) {
      $('pfHide').checked = !!(l && l.hide_no === '1'); $('pfHide').dataset.orig = $('pfHide').checked ? '1' : '0';
      syncSave();
    }).catch(function () {});
  }
  /* the server keeps "Hide my number" in an older shared record: change only hide_no and leave the rest */
  function saveHide(hide) {
    return getHide().then(function (l) {
      var data = Object.assign({}, l);
      if (hide) data.hide_no = '1'; else delete data.hide_no;
      return window.GOYAME_RPC('goyame_socials_set', { p_links: data });
    });
  }
  $('pfNameIn').addEventListener('input', syncSave);
  $('pfSave').addEventListener('click', function () {
    var v = $('pfNameIn').value.trim();
    var hide = $('pfHide').checked;
    $('pfSave').disabled = true;
    showToast('Please Wait', 'Saving…', 'load');
    Promise.resolve(nameChanged() ? updateMeta({ custom_name: v || null }) : null).then(function () {
      return hideChanged() ? saveHide(hide) : null;
    }).then(function () {
      $('pfHide').dataset.orig = hide ? '1' : '0';
      syncSave(); setEdit(false, false);
      showToast('Saved', 'Your profile was updated.', 'ok');
    }).catch(function () {
      syncSave();
      showToast('Something Went Wrong', 'Could not save. Check your internet and try again.', 'err');
    });
  });
  $('pfAvBtn').addEventListener('click', function () { $('pfFile').click(); });
  $('pfFile').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f || !curUser) return;
    if (!/^image\//.test(f.type)) { showToast('Something Went Wrong', 'Please choose an image.', 'err'); return; }
    showToast('Please Wait', 'Uploading…', 'load');
    var uid = curUser.id;
    shrinkImage(f).then(function (blob) {
      return loadSupabase().then(function (c) {
        var path = uid + '/avatar.jpg';
        return c.storage.from(AV_BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: true, cacheControl: '3600' }).then(function (r) {
          if (r.error) throw r.error;
          var pub = c.storage.from(AV_BUCKET).getPublicUrl(path).data.publicUrl;
          return updateMeta({ custom_avatar: pub + '?v=' + Date.now() });
        });
      });
    }).then(function () {
      showToast('Saved', 'Your photo was updated.', 'ok');
    }).catch(function (e) {
      var nb = e && /bucket|not found|row-level|policy|security/i.test(String(e.message || ''));
      showToast('Something Went Wrong', nb ? 'Photo upload is not set up on the server yet.' : 'Could not upload the photo. Please try again.', 'err');
    });
  });
  $('pfReset').addEventListener('click', function () {
    showToast('Please Wait', 'Saving…', 'load');
    updateMeta({ custom_avatar: null }).then(function () {
      showToast('Saved', 'Your photo was updated.', 'ok');
    }).catch(function () {
      showToast('Something Went Wrong', 'Could not reach the server. Check your internet and try again.', 'err');
    });
  });
  $('spProfile').addEventListener('click', openPF);
  $('pfBack').addEventListener('click', function () { closePF(false); });
  window.addEventListener('popstate', function () { if (pfOpen) closePF(true); });
  window.addEventListener('galaxy:logout', function () { if (pfOpen) closePF(true); });
  function closeSP() {
    closeLangMenu();
    if (pfOpen) closePF(false);
    if (!spOpen) return;
    spOpen = false;
    document.body.classList.remove('sp-open');
    $('spPanel').setAttribute('inert', '');
    $('spPanel').setAttribute('aria-hidden', 'true');
    $('spTab').setAttribute('aria-expanded', 'false');
  }
  $('spTab').addEventListener('click', openSP);
  $('spBackdrop').addEventListener('click', closeSP);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSP(); });
  $('spLogout').addEventListener('click', function () {
    closeSP();
    showConfirm('Log Out?', 'Are you sure you want to log out?', logout);
  });

  window.__showPage = showPage;
  window.__setAvatar = setAvatar;
  window.showToast = showToast;
  window.showConfirm = showConfirm;
  window.tr = tr;
  window.logout = logout;
  window.GOYAME_CLIENT = loadSupabase;
  window.GOYAME_SB = loadSupabase;
  window.GOYAME_RPC = async function (name, args) {
    var client = await loadSupabase();
    var res = await client.rpc(name, args || {});
    if (res.error) {
      if (res.status === 401 || res.status === 403 || /jwt|not signed in|session/i.test(String(res.error.message || ''))) verifySignedIn();
      throw res.error;
    }
    return res.data;
  };

  /* =====================================================================
     Startup
     ===================================================================== */
  (async function startup() {
    if (hasSavedSession()) $('login').classList.add('hidden');
    if (hasSavedSession()) loadSupabase().catch(function () {});   // start downloading the sign-in library right away

    if (!navigator.onLine) {
      
      await new Promise(function (resolve) { window.addEventListener('online', resolve, { once: true }); });
    }

    var resumed = false;
    if (hasSavedSession()) {
      resumed = await Promise.race([resumeSession(), sleep(15000).then(function () { return false; })]).catch(function () { return false; });
    }
    startupDone = true;
    if (!resumed) {
      showPage('login');
      
    }
  })();

  /* =====================================================================
     Tap feedback (short vibration)
     ===================================================================== */
  document.addEventListener('pointerdown', function (e) {
    var btn = e.target.closest('button');
    if (!btn || btn.closest('.pf-avbtn, .sp-prof, .pf-link, .no-rip')) return;
    if (navigator.vibrate) navigator.vibrate(12);
  });

  /* =====================================================================
     Block copy / cut / text selection (inputs stay usable)
     ===================================================================== */
  ['selectstart', 'copy', 'cut'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var el = e.target;
      if (el && el.nodeType === 3) el = el.parentNode;
      if (el && el.closest && el.closest('input,textarea,[contenteditable=true],[contenteditable=""]')) return;
      e.preventDefault();
    }, true);
  });

  // Remove any old service worker (including the retired push one) so no stale copy of the site is served
  try {
    if (navigator.serviceWorker) navigator.serviceWorker.register('/sw.js').catch(function () {});
    if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }).catch(function () {});
  } catch (e) {}

})();
