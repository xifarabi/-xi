/* login.js: everything about log in and passwords. Loaded by index.html.
   1. Log in, sign up and "forgot password" form
   2. "Set up a new password" page (opened by the link in the reset email)
   3. Security check page (Cloudflare Turnstile)
   4. Input box style and eye icon */


/* ==================== 1. LOG IN, SIGN UP, FORGOT PASSWORD ==================== */
/* Sign up, log in and reset password. Loaded by site-fixes.js.
   Google and GitHub buttons come from index.html (their clicks are handled in app.js). */
(function () {
  'use strict';

  var TS_KEY = '0x4AAAAAAG4XGeryDBVumm0d';
  var TITLES = { up: 'Create a Galaxy account', in: 'Log in to Galaxy', reset: 'Reset password' };
  var BUTTONS = { up: 'Create account', in: 'Log In', reset: 'Send reset instructions' };

  var CSS = ':host{all:initial;position:fixed;inset:0;z-index:100;overflow-y:auto;display:block;color:#fff;font:16px system-ui,Arial,sans-serif;background:radial-gradient(110% 40% at 50% 0,#17152b,transparent 75%),#000}'
    + '*{box-sizing:border-box;margin:0;padding:0}[hidden]{display:none!important}'
    + 'form{max-width:380px;margin:0 auto;padding:calc(32px + env(safe-area-inset-top,0px)) 20px calc(28px + env(safe-area-inset-bottom,0px))}'
    + '.logo{display:block;margin:0 auto 14px}'
    + 'h1{font-size:25px;text-align:center;margin-bottom:6px}'
    + '.ask,.sub{text-align:center;color:#a2a2ad;font-size:14px;line-height:1.5;margin-bottom:22px}'
    + 'button{font:inherit;color:#fff;background:none;border:0;cursor:pointer}'
    + '.link{font-weight:700;font-size:14px}'
    + '.or{display:flex;align-items:center;gap:12px;color:#8b8b96;font-size:13px;margin:18px 0}'
    + '.or:before,.or:after{content:"";flex:1;height:1px;background:#2a2a33}'
    + '.f{margin-bottom:14px}.top{display:flex;justify-content:space-between;align-items:center;color:#a2a2ad;font-size:14px;margin-bottom:7px}'
    + '.box{position:relative}'
    + 'input[type=email],input[type=password],input[type=text]{width:100%;height:50px;padding:0 20px;border-radius:999px;border:1px solid #2a2a33;background:#111116;color:#fff;color-scheme:dark;font:16px system-ui,Arial,sans-serif;outline:0}'
    + 'input:focus{border-color:#fff!important}'
    + '.box input{padding-right:74px}.eye{position:absolute;right:8px;top:0;height:50px;padding:0 12px;color:#a2a2ad;font-size:14px}'
    + '.ck{display:flex;gap:10px;align-items:center;color:#a2a2ad;font-size:13px;margin-bottom:16px}.ck input{width:18px;height:18px;flex:none;accent-color:#fff;color-scheme:dark}'
    + '.go{display:block;width:100%;height:50px;border-radius:999px;background:#fff;color:#000;font-weight:700;margin-top:4px}'
    + '.go:disabled{opacity:.42;cursor:default}'
    + '.foot{display:block;margin:16px auto 0}';

  var PAGE_CSS = '#login #gx2 .auth-btn{display:flex!important;align-items:center;justify-content:center;gap:10px;width:100%!important;height:50px!important;min-height:0!important;margin:0 0 12px!important;padding:0 16px!important;border:1px solid #2a2a33!important;border-radius:999px!important;background:#111116!important;color:#fff!important;font:600 15px system-ui,Arial,sans-serif!important;text-shadow:none!important;box-shadow:none!important}'
    + '#login #gx2 .auth-btn svg{width:19px;height:19px;flex:none}'
    + '#login #gx2 .auth-btn:disabled{opacity:.5}';

  var HTML = '<form novalidate>'
    + ((window.GX_LOGO || {}).page ? '<img class="logo" width="62" height="62" alt="Galaxy" src="' + window.GX_LOGO.page + '">' : '')
    + '<h1></h1>'
    + '<p class="ask"><span></span> <button type="button" class="link" data-a="swap"></button></p>'
    + '<p class="sub">Enter the email of your account and we will send you a link to reset your password.</p>'
    + '<div class="social"><slot name="social"></slot><div class="or">OR</div></div>'
    + '<div class="f"><div class="top">Email</div><input type="email" name="email" aria-label="Email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="180" placeholder="you@example.com"></div>'
    + '<div class="f pass"><div class="top"><span>Password</span><button type="button" class="link" data-a="forgot">Forgot your password?</button></div>'
    + '<div class="box"><input type="password" name="pass" aria-label="Password" maxlength="72"><button type="button" class="eye" data-a="eye">Show</button></div></div>'
    + '<label class="ck"><input type="checkbox" name="news">Send me occasional updates from Galaxy.</label>'
    + '<slot name="captcha"></slot>'
    + '<button type="submit" class="go"></button>'
    + '<button type="button" class="link foot" data-a="back">Back to log in</button>'
    + '</form>';

  function toast(title, text, kind) {
    if (window.showToast) window.showToast(title, text, kind || 'err');
  }

  function message(e) {
    var m = String((e && e.message) || '');
    if (/invalid login/i.test(m)) return 'Wrong email or password.';
    if (/not confirmed/i.test(m)) return 'Your email is not confirmed yet.';
    if (/captcha/i.test(m)) return 'The security check failed. Please try again.';
    if (/fetch|network|timeout/i.test(m)) return 'Could not reach the server. Check your internet.';
    return m || 'Please try again.';
  }

  function init() {
    var login = document.getElementById('login');
    if (!login || document.getElementById('gx2')) return;

    var pageCss = document.createElement('style');
    pageCss.textContent = PAGE_CSS;
    document.head.appendChild(pageCss);

    var host = document.createElement('div');
    host.id = 'gx2';
    [].forEach.call(login.querySelectorAll('.auth-btn'), function (b) {
      b.slot = 'social';
      host.appendChild(b);
    });
    var box = document.createElement('div');
    box.slot = 'captcha';
    host.appendChild(box);

    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style>' + HTML;
    login.appendChild(host);

    var form = root.querySelector('form');
    var f = form.elements;
    var go = form.querySelector('.go');
    var mode = 'up';
    var askPass = false;
    var busy = false;

    function q(s) { return form.querySelector(s); }
    function ready() {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) return false;
      if (mode === 'up' || (mode === 'in' && askPass)) return !!f.pass.value;
      return true;
    }
    function check() { go.disabled = busy || !ready(); }

    /* a refresh keeps the same step and email; the password is never stored */
    function keep() {
      try { sessionStorage.setItem('gx_auth', JSON.stringify({ m: mode, p: askPass, e: f.email.value })); } catch (e) {}
    }

    function draw() {
      var main = mode !== 'reset';
      q('h1').textContent = TITLES[mode];
      q('.ask').hidden = !main;
      q('.ask span').textContent = mode === 'up' ? 'Already have an account?' : 'Don’t have an account?';
      q('[data-a=swap]').textContent = mode === 'up' ? 'Log in' : 'Sign up';
      q('.sub').hidden = main;
      q('.social').hidden = !main;
      q('.pass').hidden = !(mode === 'up' || (mode === 'in' && askPass));
      q('[data-a=forgot]').hidden = mode !== 'in';
      q('.ck').hidden = mode !== 'up';
      q('[data-a=back]').hidden = main;
      f.pass.autocomplete = mode === 'up' ? 'new-password' : 'current-password';
      go.textContent = BUTTONS[mode];
      check();
      keep();
    }

    function show(next) {
      mode = next;
      askPass = false;
      f.pass.value = '';
      draw();
      host.scrollTop = 0;
    }

    var script = null;
    function captcha() {
      if (!window.turnstile && !script) {
        script = new Promise(function (res, rej) {
          var s = document.createElement('script');
          s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          s.onload = res;
          s.onerror = function () { script = null; s.remove(); rej(); };
          document.head.appendChild(s);
        });
      }
      return Promise.resolve(window.turnstile ? null : script).then(function () {
        return new Promise(function (res) {
          var id = null;
          var timer = setTimeout(function () { end(); }, 40000);
          function end(token) {
            clearTimeout(timer);
            try { window.turnstile.remove(id); } catch (e) {}
            res(token || undefined);
          }
          id = window.turnstile.render(box, {
            sitekey: TS_KEY,
            theme: 'dark',
            appearance: 'interaction-only',
            callback: end,
            'error-callback': function () { end(); return true; }
          });
        });
      }).catch(function () { return undefined; });
    }

    /* runs one request with a fresh captcha token */
    function run(task) {
      busy = true;
      check();
      window.GOYAME_CLIENT().then(function (c) {
        return captcha().then(function (token) { return task(c, token); });
      }).then(function (r) {
        if (r && r.error) throw r.error;
      }).catch(function (e) {
        toast('Something Went Wrong', message(e));
      }).then(function () {
        busy = false;
        check();
      });
    }

    function enter() {
      try { sessionStorage.removeItem('gx_auth'); } catch (e) {}
      window.location.replace(window.location.pathname);
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (busy || !ready()) return;
      var email = f.email.value.trim().toLowerCase();
      var pass = f.pass.value.normalize('NFC');

      if (mode === 'in' && !askPass) {
        askPass = true;
        draw();
        f.pass.focus();
        return;
      }

      if (mode === 'in') {
        return run(function (c, token) {
          return c.auth.signInWithPassword({ email: email, password: pass, options: { captchaToken: token } }).then(function (r) {
            if (!r.error) enter();
            return r;
          });
        });
      }

      if (mode === 'up') {
        return run(function (c, token) {
          return c.auth.signUp({
            email: email,
            password: pass,
            options: { captchaToken: token, emailRedirectTo: window.location.origin + window.location.pathname, data: { marketing_opt_in: f.news.checked } }
          }).then(function (r) {
            if (r.error) return r;
            var ids = r.data.user && r.data.user.identities;
            if (ids && !ids.length) return { error: { message: 'This email already has an account. Log in instead.' } };
            if (r.data.session) enter();
            else toast('Check your email', 'Open the email we sent you to finish creating your account.', 'ok');
            return r;
          });
        });
      }

      /* the send limit and the return address are added in part 2 */
      run(function (c, token) {
        return c.auth.resetPasswordForEmail(email, { captchaToken: token }).then(function (r) {
          if (!r.error) toast('Check your email', 'We sent you a link to reset your password.', 'ok');
          return r;
        });
      });
    });

    form.addEventListener('input', check);
    form.addEventListener('input', keep);
    form.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-a]');
      if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'eye') {
        var hidden = f.pass.type === 'password';
        f.pass.type = hidden ? 'text' : 'password';
        b.textContent = hidden ? 'Hide' : 'Show';
        return;
      }
      if (busy) return;
      if (a === 'swap') show(mode === 'up' ? 'in' : 'up');
      if (a === 'forgot') show('reset');
      if (a === 'back') show('in');
    });

    try {
      var old = JSON.parse(sessionStorage.getItem('gx_auth'));
      if (old && TITLES[old.m]) { mode = old.m; askPass = !!old.p; f.email.value = old.e || ''; }
    } catch (e) {}
    draw();
  }

  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);
})();


/* ==================== 2. NEW PASSWORD PAGE ==================== */
/* "Set up a new password" page, opened by the link in the reset email (#...type=recovery).
   It covers the signed-in app until the new password is saved.
   The two-step code box (mfa.js) sits above it, so people with an authenticator enter the code first. */
(function () {
  'use strict';
  var KEY = 'gx_recovery'; /* kept until the password is saved, so a refresh shows this page again */

  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function client() {
    return new Promise(function (res) {
      (function wait() { if (window.GOYAME_CLIENT) res(); else setTimeout(wait, 50); })();
    }).then(function () { return window.GOYAME_CLIENT(); });
  }

  /* the reset email must lead back to this site */
  client().then(function (c) {
    var send = c.auth.resetPasswordForEmail.bind(c.auth);
    c.auth.resetPasswordForEmail = function (email, options) {
      return send(email, Object.assign({ redirectTo: window.location.origin + '/' }, options));
    };
  }).catch(function () {});

  var url = window.location.href;
  try { url += ' ' + performance.getEntriesByType('navigation')[0].name; } catch (e) {} /* address as first opened */
  var needed = /[#&]type=recovery(&|\s|$)/.test(url);
  try {
    if (needed) localStorage.setItem(KEY, '1');
    else if (localStorage.getItem(KEY)) {
      needed = Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); });
      if (!needed) clear();
    }
  } catch (e) {}
  if (!needed) return;

  var CSS = ':host{all:initial;position:fixed;inset:0;z-index:2147483000;overflow-y:auto;display:block;color:#fff;font:16px system-ui,Arial,sans-serif;background:radial-gradient(110% 40% at 50% 0,#17152b,transparent 75%),#000}'
    + '*{box-sizing:border-box;margin:0;padding:0}'
    + 'form{max-width:380px;margin:0 auto;padding:calc(32px + env(safe-area-inset-top,0px)) 20px calc(28px + env(safe-area-inset-bottom,0px))}'
    + 'svg{display:block;margin:0 auto 14px}'
    + 'h1{font-size:25px;text-align:center;margin-bottom:8px}'
    + 'p{text-align:center;color:#a2a2ad;font-size:15px;line-height:1.5;margin-bottom:28px}'
    + '.f{margin-bottom:14px}label{display:block;color:#a2a2ad;font-size:14px;margin-bottom:7px}'
    + '.box{position:relative}'
    + 'input{width:100%;height:50px;padding:0 74px 0 20px;border-radius:999px;border:1px solid #2a2a33;background:#111116;color:#fff;color-scheme:dark;font:16px system-ui,Arial,sans-serif;outline:0}'
    + 'input:focus{border-color:#fff}'
    + 'button{font:inherit;border:0;cursor:pointer;background:none}'
    + '.eye{position:absolute;right:8px;top:0;height:50px;padding:0 12px;color:#a2a2ad;font-size:14px}'
    + '.go{display:block;width:100%;height:50px;border-radius:999px;background:#fff;color:#000;font-weight:700;margin-top:4px}'
    + '.go:disabled{opacity:.3;cursor:default}';

  function field(name, label, hint) {
    return '<div class="f"><label for="' + name + '">' + label + '</label><div class="box">'
      + '<input id="' + name + '" name="' + name + '" type="password" maxlength="72" autocomplete="new-password" placeholder="' + hint + '">'
      + '<button type="button" class="eye">Show</button></div></div>';
  }

  var host = document.createElement('div');
  host.id = 'gxReset';
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + CSS + '</style><form novalidate>'
    + '<h1>Set up a new password</h1><p>Your password must be different from your previous one.</p>'
    + field('pass', 'New password', 'Enter your password')
    + field('again', 'Confirm new password', 'Enter your password again')
    + '<button type="submit" class="go" disabled>Update password</button></form>';
  document.body.appendChild(host);

  var form = root.querySelector('form');
  var f = form.elements;
  var go = root.querySelector('.go');
  var busy = false;

  function toast(title, text, kind) { if (window.showToast) window.showToast(title, text, kind || 'err'); }
  function close() { clear(); host.remove(); }
  function check() { go.disabled = busy || !f.pass.value || !f.again.value; }

  form.addEventListener('input', check);
  form.addEventListener('click', function (ev) {
    var b = ev.target.closest('.eye');
    if (!b) return;
    var input = b.parentNode.querySelector('input');
    var hidden = input.type === 'password';
    input.type = hidden ? 'text' : 'password';
    b.textContent = hidden ? 'Hide' : 'Show';
  });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (busy || go.disabled) return;
    var pass = f.pass.value.normalize('NFC');
    if (pass !== f.again.value.normalize('NFC')) return toast('Check your password', 'The two passwords do not match.');
    busy = true;
    check();
    client().then(function (c) { return c.auth.updateUser({ password: pass }); }).then(function (r) {
      if (r.error) throw r.error;
      clear();
      try { sessionStorage.removeItem('gx_view'); } catch (e) {} /* open on the home page */
      window.location.replace(window.location.pathname);
    }).catch(function (e) {
      busy = false;
      check();
      toast('Something Went Wrong', String((e && e.message) || 'Please try again.'));
    });
  });

  window.addEventListener('galaxy:logout', close);

  /* link expired or already used: there is no session, so go back to the login page */
  client().then(function (c) { return c.auth.getSession(); }).then(function (r) {
    if (!r.error && !r.data.session) close();
  }).catch(function () {});
})();


/* ==================== 3. SECURITY CHECK PAGE ==================== */
/* Full-page Cloudflare Turnstile check. Always shown before the new password form. For log in, sign up, reset
   mail and number change the check runs unseen, and the page shows only if Cloudflare asks the person to act.
   It wraps turnstile.render, so the files that ask for a check did not change.
    */
(function () {
  'use strict';
  var KEY = '0x4AAAAAAG4XGeryDBVumm0d';
  var pages = {};
  var rawRender;

  var CSS = ':host{all:initial;position:fixed;inset:0;z-index:2147483004;overflow-y:auto;display:block;background:#000;color:#fff;font:16px system-ui,Arial,sans-serif;transition:opacity .9s ease,filter .5s ease}'
    + ':host(.quiet){opacity:0;pointer-events:none;transition:none}'
    + ':host(.done){opacity:0;filter:grayscale(1) brightness(1.6);pointer-events:none}'
    + 'main{max-width:560px;padding:calc(44px + env(safe-area-inset-top,0px)) 24px 32px}'
    + '.site{display:flex;align-items:center;gap:10px;font-size:26px;font-weight:700;margin-bottom:28px}'
    + 'h1{font-size:22px;margin:0 0 8px}p{color:#a2a2ad;font-size:15px;line-height:1.5;margin:0 0 22px}'
    + '.w{min-height:70px;margin-bottom:28px}';

  var HTML = '<main><div class="site"><span>Galaxy</span></div>'
    + '<h1>Verify you are human</h1><p>Complete this check to continue.</p><div class="w"><slot></slot></div>'
    + '<p>Galaxy needs to review the security of your connection before proceeding.</p></main>';

  window.gxTurnstileReady = new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = function () { wrap(); res(window.turnstile); };
    s.onerror = rej;
    document.head.appendChild(s);
  });

  function makePage() {
    var host = document.createElement('div');
    var box = document.createElement('div'); /* the widget stays in the normal page, shown through the slot */
    host.attachShadow({ mode: 'open' }).innerHTML = '<style>' + CSS + '</style>' + HTML;
    host.appendChild(box);
    document.body.appendChild(host);
    return { host: host, box: box };
  }
  function leave(host, then) {
    host.className = 'done';
    setTimeout(function () { then(); host.remove(); }, 900);
  }

  function wrap() {
    var t = window.turnstile;
    rawRender = t.render.bind(t);
    var remove = t.remove.bind(t);

    t.render = function (container, options) {
      var page = makePage();
      var host = page.host;
      var id;
      host.className = 'quiet';
      id = rawRender(page.box, Object.assign({}, options, {
        theme: 'dark',
        appearance: 'interaction-only',
        'before-interactive-callback': function () { host.className = ''; }, /* looks suspicious: show the page */
        callback: function (token) {
          function done() { if (options.callback) options.callback(token); }
          if (host.className === 'quiet') { host.remove(); done(); }
          else setTimeout(function () { leave(host, done); }, 500);
        },
        'error-callback': function (code) {
          host.remove();
          return options['error-callback'] ? options['error-callback'](code) : false;
        }
      }));
      pages[id] = host;
      return id;
    };
    t.remove = function (id) {
      if (pages[id]) { pages[id].remove(); delete pages[id]; }
      return remove(id);
    };
  }

  /* before the new password form, every time the email link is opened. The page shows at once, while Cloudflare loads. */
  var reset = document.getElementById('gxReset');
  var url = window.location.href;
  try { url += ' ' + performance.getEntriesByType('navigation')[0].name; } catch (e) {}
  var passed = false; /* passed in this tab: a refresh does not ask again, opening the email link does */
  try {
    if (/[#&]type=recovery(&|\s|$)/.test(url)) sessionStorage.removeItem('gx_verified');
    passed = sessionStorage.getItem('gx_verified') === '1';
  } catch (e) {}
  if (reset && !passed) {
    var form = reset.shadowRoot.querySelector('form');
    form.style.visibility = 'hidden';
    var gate = makePage();
    gate.box.innerHTML = '<p style="color:#a2a2ad">Loading security check…</p>';
    var id = null;
    var watch = new MutationObserver(function () {
      if (reset.isConnected) return;
      watch.disconnect();
      gate.host.remove();
      if (id !== null) window.turnstile.remove(id);
    });
    watch.observe(document.body, { childList: true });
    window.gxTurnstileReady.then(function () {
      if (!reset.isConnected) return;
      gate.box.textContent = '';
      id = rawRender(gate.box, {
        sitekey: KEY,
        theme: 'dark',
        appearance: 'always',
        callback: function () {
          try { sessionStorage.setItem('gx_verified', '1'); } catch (e) {}
          setTimeout(function () {
            watch.disconnect();
            form.style.visibility = '';
            leave(gate.host, function () { window.turnstile.remove(id); });
          }, 500);
        },
        'error-callback': function () { return false; } /* stay here, Turnstile tries again */
      });
    }).catch(function () {
      gate.box.textContent = 'The security check did not load. Please refresh the page.';
    });
  }
})();


/* ==================== 4. INPUT BOXES AND EYE ICON ==================== */
/* Clearer input boxes and an eye icon in place of "Show"/"Hide", on the log in page (part 1)
   and the new password page (part 2). Style only. */
(function () {
  'use strict';
  function icon(more) {
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + more + '</svg>') + '") center/22px no-repeat';
  }
  var CSS = 'input[type=email],input[type=password],input[type=text]{border:1.5px solid #8a8a96}'
    + '.top,label[for]{color:#fff}'
    + '.box input{padding-right:58px}'
    + '.box .eye{width:44px;padding:0;font-size:0;color:#fff;display:flex;align-items:center;justify-content:center}'
    + '.eye:before{content:"";width:22px;height:22px;background:currentColor}'
    + 'input[type=password]+.eye:before{-webkit-mask:' + icon('<path d="M4 4l16 16"/>') + ';mask:' + icon('<path d="M4 4l16 16"/>') + '}'
    + 'input[type=text]+.eye:before{-webkit-mask:' + icon('') + ';mask:' + icon('') + '}';

  function apply() {
    ['gx2', 'gxReset'].forEach(function (id) {
      var host = document.getElementById(id);
      if (!host || !host.shadowRoot || host.shadowRoot.getElementById('gxFields')) return;
      var style = document.createElement('style');
      style.id = 'gxFields';
      style.textContent = CSS;
      host.shadowRoot.appendChild(style);
    });
  }
  apply();
  var login = document.getElementById('login'); /* the log in form is built after the page loads */
  if (login) new MutationObserver(apply).observe(login, { childList: true });
})();
