/* site.js: friends chat, small extras and two-step verification. */


/* ==================== chat.js ==================== */
try { (function () {
/* Keyboard: never let the page slide up when an input is focused */
(function () {
  var vv = window.visualViewport;
  function lock() {
    if (!document.body.classList.contains('in-app')) return;
    var a = document.activeElement;
    if (!a || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) return;
    if (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop) window.scrollTo(0, 0);
  }
  document.addEventListener('focusin', function (e) {
    if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    [0, 60, 160, 320, 600].forEach(function (t) { setTimeout(lock, t); });
  });
  window.addEventListener('scroll', lock, { passive: true });
  if (vv) { vv.addEventListener('resize', lock); vv.addEventListener('scroll', lock); }
})();
(function () {
  'use strict';
  var page = document.getElementById('search');
  var inp = document.getElementById('suIn'), res = document.getElementById('suRes');
  var tabBtn = document.getElementById('srTab');
  function T(x) { return window.tr ? window.tr(x) : x; }
  function showP(id) { if (window.__showPage) window.__showPage(id); }
  function rpc(name, args) { return window.GOYAME_RPC(name, args); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function avatarInto(node, url, name) { if (window.__setAvatar) window.__setAvatar(node, /^https:\/\//i.test(url || '') ? url : '', name || ''); }
  function clock(t) { try { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function day(t) {
    try {
      var d = new Date(t), n = new Date();
      if (d.toDateString() === n.toDateString()) return clock(t);
      return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
    } catch (e) { return ''; }
  }
  function onSearchPage() { return !page.classList.contains('hidden') && !document.hidden; }
  function button(node, fn) {
    node.setAttribute('role', 'button'); node.tabIndex = 0;
    node.addEventListener('click', fn);
    node.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }

  var myNo = '';
  function loadMyNo() { if (myNo) return Promise.resolve(myNo); return rpc('goyame_my_profile').then(function (n) { myNo = String(n || ''); return myNo; }).catch(function () { return ''; }); }

  /* ---------- deleted chats (per person; a chat cleared at time X hides everything up to X) ---------- */
  var clears = {};
  function clearedAt(no) { return clears[String(no)] || 0; }
  function isHidden(no, t) { var c = clearedAt(no); return !!c && !(new Date(t).getTime() > c); }
  function loadClears() {
    return rpc('goyame_chat_clears_get').then(function (rows) {
      var m = {};
      (rows || []).forEach(function (r) { var t = new Date(r.cleared_at).getTime(); if (t) m[String(r.peer_no)] = t; });
      clears = m;
    }).catch(function () {});
  }
  function fetchInbox() {
    return loadClears().then(function () { return rpc('goyame_inbox'); }).then(function (rows) {
      return (rows || []).filter(function (r) { return !(r.last_at && isHidden(r.user_no, r.last_at)); });
    });
  }
  function applyClears() {
    if (!chatOpen || !peer) return;
    var gone = false;
    chList.querySelectorAll('.ch-msg').forEach(function (d) { if (isHidden(peer.no, d.dataset.t)) { d.remove(); gone = true; } });
    if (gone && !chList.querySelector('.ch-msg') && !chList.querySelector('.ch-empty')) chList.appendChild(el('div', 'ch-empty', T('Say hello!')));
  }

  /* ---------- search + inbox ---------- */
  var seq = 0, timer = 0;
  function note(text) { res.textContent = ''; res.appendChild(el('div', 'su-none', T(text))); }

  function showUser(row) {
    res.textContent = '';
    if (!row) { note('No user found'); return; }
    var card = el('div', 'su-card'), av = el('span', 'av'), info = el('div', 'su-info');
    info.appendChild(el('b', '', row.name || 'User')); info.appendChild(el('span', '', row.user_no));
    card.appendChild(av); card.appendChild(info); res.appendChild(card);
    avatarInto(av, row.avatar, row.name);
    if (row.user_no !== myNo) {
      button(card, function () { openChat({ no: row.user_no, name: row.name, avatar: row.avatar }); });
      var sv = el('span', 'su-save'); sv.innerHTML = BOOKMARK;
      var paint = function () { var on = isSaved(row.user_no); sv.classList.toggle('on', on); sv.setAttribute('aria-label', T(on ? 'Remove from home' : 'Save to home')); sv.setAttribute('aria-pressed', on ? 'true' : 'false'); };
      sv.setAttribute('role', 'button'); sv.tabIndex = 0; paint();
      var tog = function (e) { e.stopPropagation(); e.preventDefault(); toggleSaved({ no: row.user_no, name: row.name, avatar: row.avatar }); paint(); };
      sv.addEventListener('click', tog);
      sv.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') tog(e); });
      card.appendChild(sv);
    }
  }
  async function find(v, my) {
    try {
      await loadMyNo();
      var rows = await rpc('goyame_find_user', { q: v });
      if (my !== seq) return;
      showUser(rows && rows[0]);
    } catch (e) { if (my === seq) note('Could not reach the server. Check your internet and try again.'); }
  }

  function loadInbox() { return refreshHome(); }
  function clearSearch() { clearTimeout(timer); seq++; inp.value = ''; res.textContent = ''; }

  inp.addEventListener('input', function () {
    var v = inp.value.replace(/\D/g, '').slice(0, 10);
    if (inp.value !== v) inp.value = v;
    clearTimeout(timer); var my = ++seq;
    if (!v) { res.textContent = ''; return; }
    timer = setTimeout(function () { find(v, my); }, 250);
  });

  /* ---------- unread dot on the search button ---------- */
  function checkUnread() {
    var any = (homeRows || []).some(function (r) { return r.unread > 0; });
    tabBtn.classList.toggle('has-unread', any && document.body.classList.contains('in-app'));
  }
  setInterval(checkUnread, 15000);

  /* ---------- live: online (realtime presence) + typing ---------- */
  var live = null, liveOn = {}, typingAt = {}, lastTypeSent = 0;
  function isLive(no) { return !!liveOn[String(no)]; }
  function isTyping(no) { return Date.now() - (typingAt[String(no)] || 0) < 3500; }
  function onLiveChange() {
    paintHome();
    if (chatOpen) paintChat();
    if (pvOpen) paintPv();
  }
  function startLive() {
    if (live || !myNo || !window.GOYAME_SB) return;
    live = 'pending';
    window.GOYAME_SB().then(function (c) {
      var ch = c.channel('galaxy-live', { config: { presence: { key: myNo }, broadcast: { self: false } } });
      ch.on('presence', { event: 'sync' }, function () { liveOn = ch.presenceState() || {}; onLiveChange(); });
      ch.on('broadcast', { event: 'typing' }, function (m) {
        var d = (m && m.payload) || {};
        if (String(d.to) !== myNo || !d.from) return;
        typingAt[String(d.from)] = Date.now();
        onLiveChange();
        setTimeout(onLiveChange, 3700);
      });
      ch.on('broadcast', { event: 'sending' }, function (m) {   // they pressed send while typing: keep the dots until the message is here
        var d = (m && m.payload) || {};
        if (String(d.to) !== myNo || !d.from || !isTyping(d.from)) return;
        typingAt[String(d.from)] = Date.now() + 8000;
        onLiveChange();
        setTimeout(onLiveChange, 11700);
      });
      ch.on('broadcast', { event: 'msg' }, function (m) {   // someone just sent me a message: fetch it now
        var d = (m && m.payload) || {};
        if (String(d.to) !== myNo || !d.from) return;
        var from = String(d.from);
        if (chatOpen && peer && String(peer.no) === from && !document.hidden) { pull(false).then(function () { sendLive('seen', from); }); return; }
        rpc('goyame_delivered').then(function () { sendLive('seen', from); }).catch(function () {});
        checkNew();
      });
      ch.on('broadcast', { event: 'seen' }, function (m) {
        var d = (m && m.payload) || {};
        if (String(d.to) === myNo && peer && String(peer.no) === String(d.from)) loadMarks();
      });
      ch.subscribe(function (st) { if (st === 'SUBSCRIBED') ch.track({ no: myNo }); });
      live = ch;
    }).catch(function () { live = null; });
  }
  function stopLive() {
    var ch = live; live = null; liveOn = {}; typingAt = {};
    if (ch && ch !== 'pending' && window.GOYAME_SB) window.GOYAME_SB().then(function (c) { c.removeChannel(ch); }).catch(function () {});
  }
  function sendTyping() {
    if (!live || live === 'pending' || !peer || !myNo) return;
    var now = Date.now(); if (now - lastTypeSent < 2000) return;
    lastTypeSent = now;
    live.send({ type: 'broadcast', event: 'typing', payload: { from: myNo, to: peer.no } });
  }
  setInterval(function () {
    var inApp = document.body.classList.contains('in-app');
    if (inApp && !live) loadMyNo().then(startLive);
    if (!inApp && live) stopLive();
  }, 3000);

  /* ---------- online / last active ---------- */
  var BOOKMARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
  var pres = {}, ONLINE_SECS = 75, lastPing = 0;
  function fill(t, k, v) { return T(t).replace('{' + k + '}', v); }
  function agoText(sec) {
    var m = Math.floor(sec / 60);
    if (m < 1) return T('Active just now');
    if (m < 60) return fill('Active {t} ago', 't', fill('{n} min', 'n', m));
    var h = Math.floor(m / 60);
    if (h < 24) return fill('Active {t} ago', 't', fill('{n} h', 'n', h));
    return fill('Active {t} ago', 't', fill('{n} d', 'n', Math.floor(h / 24)));
  }
  function seenOf(no) {
    if (isLive(no)) return { online: true, text: '' };
    var p = pres[no]; if (!p) return null;
    var sec = p.ago + (Date.now() - p.at) / 1000;
    return sec < ONLINE_SECS ? { online: true, text: '' } : { online: false, text: agoText(sec) };
  }
  function fetchPresence(nos) {
    nos = (nos || []).filter(Boolean).slice(0, 60);
    if (!nos.length) return Promise.resolve();
    return rpc('goyame_last_seen', { p_nos: nos }).then(function (rows) {
      (rows || []).forEach(function (r) { pres[String(r.user_no)] = { ago: Number(r.ago) || 0, at: Date.now() }; });
    }).catch(function () {});
  }
  function ping(force) {
    if (document.hidden || !document.body.classList.contains('in-app')) return;
    if (!force && Date.now() - lastPing < 25000) return;
    lastPing = Date.now(); rpc('goyame_ping').catch(function () {});
  }
  setInterval(function () { ping(false); }, 30000);
  setTimeout(function () { ping(true); }, 2000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ping(true); });

  /* chat header */
  function paintChat() {
    var st = document.getElementById('chSt'), no = document.getElementById('chNo'), ty = document.getElementById('chTyping');
    if (!peer) return;
    var s = seenOf(peer.no), typing = isTyping(peer.no);
    st.hidden = !(typing || (s && s.online)); st.textContent = typing ? T('typing…') : ((s && s.online) ? T('Online') : '');
    ty.hidden = !typing;
    if (typing && near()) chList.scrollTop = chList.scrollHeight;
    no.textContent = peer.no + (s && !s.online ? '  ·  ' + s.text : '');
  }
  function refreshChatPresence() { if (peer) { var who = peer.no; fetchPresence([who]).then(function () { if (peer && peer.no === who) paintChat(); }); } }
  setInterval(function () { if (chatOpen && !document.hidden) refreshChatPresence(); }, 15000);
  window.__chatPresence = function () { paintChat(); refreshChatPresence(); };

  /* ---------- home: saved + messages ---------- */
  var hm = document.getElementById('hm'), homeEl = document.getElementById('success'), homeRows = [], homeSig = '';
  function savedKey() { return 'galaxy_saved_' + (myNo || 'x'); }
  function getSaved() { try { var a = JSON.parse(localStorage.getItem(savedKey()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function putSaved(a) { try { localStorage.setItem(savedKey(), JSON.stringify(a.slice(0, 100))); } catch (e) {} }
  function isSaved(no) { return getSaved().some(function (x) { return x.no === String(no); }); }
  function toggleSaved(u) {
    var a = getSaved(), no = String(u.no);
    if (a.some(function (x) { return x.no === no; })) a = a.filter(function (x) { return x.no !== no; });
    else a.unshift({ no: no, name: u.name || '', avatar: /^https:\/\//i.test(u.avatar || '') ? u.avatar : '' });
    putSaved(a); homeSig = ''; renderHome();
  }
  function homeRow(r, saved) {
    var row = el('div', 'su-row' + (r.unread > 0 ? ' unread' : '')), av = el('span', 'av'), info = el('div', 'su-info');
    row.dataset.no = r.user_no;
    var b = el('b'), nm = el('span', 'nm'); nm.appendChild(el('span', '', r.name || 'User'));
    var st = el('i', 'st-on'); st.hidden = true; nm.appendChild(st); b.appendChild(nm);
    if (r.last_at) b.appendChild(el('em', '', day(r.last_at)));
    info.appendChild(b);
    info.appendChild(el('span', '', r.last_body != null && r.last_body !== '' ? (r.last_mine ? T('You') + ': ' : '') + (parseVoice(r.last_body) ? '🎤 ' + T('Voice message') : r.last_body) : r.user_no));
    info.appendChild(el('span', 'seen'));
    row.appendChild(av); row.appendChild(info);
    if (r.unread > 0) row.appendChild(el('span', 'su-badge', String(r.unread)));
    if (saved) {
      var x = el('span', 'hm-x'); x.innerHTML = BOOKMARK; x.setAttribute('role', 'button'); x.tabIndex = 0; x.setAttribute('aria-label', T('Remove from home'));
      var rm = function (e) { e.stopPropagation(); e.preventDefault(); toggleSaved({ no: r.user_no }); };
      x.addEventListener('click', rm); x.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') rm(e); });
      row.appendChild(x);
    }
    avatarInto(av, r.avatar, r.name);
    button(row, function () { openChat({ no: r.user_no, name: r.name, avatar: r.avatar }); });
    return row;
  }
  function paintHome() {
    hm.querySelectorAll('.su-row[data-no]').forEach(function (row) {
      var s = seenOf(row.dataset.no), st = row.querySelector('.st-on'), sn = row.querySelector('.seen');
      var ty = isTyping(row.dataset.no);
      st.hidden = !(ty || (s && s.online)); st.textContent = ty ? T('typing…') : ((s && s.online) ? T('Online') : '');
      sn.textContent = s && !s.online ? s.text : '';
    });
  }
  function renderHome() {
    var saved = getSaved(), byNo = {};
    (homeRows || []).forEach(function (r) { byNo[String(r.user_no)] = r; });
    var savedRows = saved.map(function (u) {
      var r = byNo[u.no];
      return r ? r : { user_no: u.no, name: u.name, avatar: u.avatar, unread: 0 };
    });
    var rest = (homeRows || []).filter(function (r) { return !isSaved(r.user_no); });
    var sig = JSON.stringify([savedRows, rest]);
    if (sig === homeSig) { paintHome(); return; }
    homeSig = sig; hm.textContent = '';
    if (savedRows.length) {
      hm.appendChild(el('div', 'su-h', T('Saved chats')));
      savedRows.forEach(function (r) { hm.appendChild(homeRow(r, true)); });
    }
    hm.appendChild(el('div', 'su-h', T('Messages')));
    if (!rest.length && !savedRows.length) {
      hm.appendChild(el('div', 'su-none', T('No messages yet')));
      hm.appendChild(el('div', 'su-none', T('Search a number to start a chat.')));
    } else if (!rest.length) hm.appendChild(el('div', 'su-none', T('No messages yet')));
    rest.forEach(function (r) { hm.appendChild(homeRow(r, false)); });
    paintHome();
    var nos = savedRows.concat(rest).map(function (r) { return String(r.user_no); });
    fetchPresence(nos).then(paintHome);
  }
  function refreshHome() {
    return loadMyNo().then(fetchInbox).then(function (rows) {
      homeRows = rows || [];
      
    }).then(function () { renderHome(); checkUnread(); }).catch(function () { renderHome(); });
  }
  new MutationObserver(function () { if (!homeEl.classList.contains('hidden')) refreshHome(); }).observe(homeEl, { attributes: true, attributeFilter: ['class'] });
  setInterval(function () { if (!homeEl.classList.contains('hidden') && !document.hidden) { fetchPresence((homeRows || []).map(function (r) { return String(r.user_no); }).concat(getSaved().map(function (u) { return u.no; }))).then(paintHome); } }, 20000);

  /* ---------- other person's profile ---------- */
  var pv = el('div', 'pv'), pvCard = el('div', 'pv-card'), pvAv = el('span', 'av'), pvName = el('b'), pvNo = el('span', 'pv-no hid'), pvSeen = el('span', 'pv-seen'), pvClose = el('button', 'sr-btn ch-back no-rip pv-back');
  pvClose.type = 'button'; pvClose.setAttribute('aria-label', 'Back');
  pvClose.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
  pvCard.appendChild(pvAv); pvCard.appendChild(pvName); pvCard.appendChild(pvSeen); pvCard.appendChild(pvNo);
  pv.appendChild(pvClose); pv.appendChild(pvCard);
  pv.setAttribute('role', 'dialog'); pv.setAttribute('aria-modal', 'true'); document.body.appendChild(pv);
  pvNo.setAttribute('role', 'button');
  pvNo.addEventListener('click', function () {
    var t = String(peer && peer.no || ''); if (!t) return;
    var done = function () { showToast('Copied', 'Number copied.', 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(function () {});
    else { var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); done(); } catch (e) {} x.remove(); }
  });
  var pvOpen = false;
  function paintPv() {
    var s = peer && seenOf(peer.no);
    if (!s) { pvSeen.textContent = ''; pvSeen.className = 'pv-seen'; return; }
    pvSeen.textContent = s.online ? T('Online') : s.text; pvSeen.className = 'pv-seen' + (s.online ? ' st-on' : '');
  }
  function openProfile() {
    if (!peer || pvOpen) return;
    pvName.textContent = peer.name || 'User'; pvNo.className = 'pv-no hid'; pvSeen.textContent = ''; pvSeen.className = 'pv-seen';
    var who0 = peer.no; fetchPresence([who0]).then(function () { if (pvOpen && peer && peer.no === who0) paintPv(); });
    avatarInto(pvAv, peer.avatar, peer.name);
    var who = peer.no;
    rpc('goyame_socials_get', { p_no: String(who) }).then(function (l) { if (!(pvOpen && peer && peer.no === who)) return;
      if (!(l && l.hide_no === '1')) { pvNo.textContent = who; pvNo.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>'); pvNo.className = 'pv-no'; }
    }).catch(function () {});
    pvOpen = true; pv.classList.add('show');
    
    rpc('goyame_profile_view', { p_peer_no: String(who) }).catch(function () {});   // so they can see who looked at their profile
    try { history.pushState({ gprof2: 1 }, ''); } catch (e) {}
  }
  function closeProfile(fromPop) {
    if (!pvOpen) return;
    pvOpen = false; pv.classList.remove('show');
    if (!fromPop && history.state && history.state.gprof2) { skipPop = true; history.back(); }
  }
  pvClose.addEventListener('click', function () { closeProfile(false); });
  button(document.getElementById('chAv'), openProfile);
  button(document.querySelector('#chPage .ch-who'), openProfile);



  /* ---------- ticks: clock = sending, one = sent, two = delivered, blue two = seen ---------- */
  var marks = { read: 0, got: 0 };
  function sendLive(event, to) {
    if (live && live !== 'pending' && myNo) live.send({ type: 'broadcast', event: event, payload: { from: myNo, to: String(to) } });
  }
  var TK = {
    wait: ['#999', '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>', 'Sending'],
    sent: ['#999', '<path d="M3 8.5l3 3 7-7"/>', 'Sent'],
    got: ['#999', '<path d="M1 8.5l3 3 6-7M7.5 11l.5.5 7-7"/>', 'Delivered'],
    seen: ['#4fb6ff', '<path d="M1 8.5l3 3 6-7M7.5 11l.5.5 7-7"/>', 'Seen']
  };
  function paintTicks() {
    chList.querySelectorAll('.ch-msg.mine').forEach(function (d) {
      var tm = d.querySelector('time'); if (!tm) return;
      var id = Number(d.dataset.id || 0);
      var state = !id ? 'wait' : id <= marks.read ? 'seen' : id <= marks.got ? 'got' : 'sent';
      var t = tm.querySelector('.tk');
      if (t && t.dataset.s === state) return;
      if (!t) { t = el('span', 'tk'); tm.appendChild(t); }
      t.dataset.s = state;
      t.setAttribute('role', 'img'); t.setAttribute('aria-label', T(TK[state][2]));
      t.style.cssText = 'margin-left:4px;color:' + TK[state][0];
      t.innerHTML = '<svg width="15" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:top">' + TK[state][1] + '</svg>';
    });
  }
  function loadMarks() {
    if (!peer) return;
    var who = peer.no;
    rpc('goyame_marks', { p_peer_no: who }).then(function (rows) {
      var r = rows && rows[0];
      if (!r || !peer || peer.no !== who) return;
      marks = { read: Number(r.read_upto) || 0, got: Number(r.delivered_upto) || 0 };
      paintTicks();
    }).catch(function () {});
  }
  // the server has the message: turn the clock into a tick without waiting for the next refresh
  function confirmSent(d, id, to) {
    d.classList.remove('pending');
    if (d.dataset.opt && id) {
      if (chList.querySelector('.ch-msg[data-id="' + Number(id) + '"]')) d.remove();
      else { delete d.dataset.opt; d.dataset.id = id; }
    }
    paintTicks();
    sendLive('msg', to);
  }

  /* ---------- keep the message list fresh ---------- */
  var checking = false;
  async function checkNew() {
    if (checking || document.hidden || !document.body.classList.contains('in-app')) return;
    checking = true;
    try {
      var rows = await fetchInbox();
      homeRows = rows || [];
      if (homeRows.some(function (r) { return r.unread > 0; })) rpc('goyame_delivered').catch(function () {});
      if (!homeEl.classList.contains('hidden')) renderHome();
      checkUnread();
    } catch (e) {}
    checking = false;
  }
  setInterval(checkNew, 6000);
  setTimeout(checkNew, 1500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkNew(); });
  new MutationObserver(function () {
    if (!document.body.classList.contains('in-app')) closeProfile(true);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', checkUnread);
  new MutationObserver(function () { if (onSearchPage()) loadMyNo(); }).observe(page, { attributes: true, attributeFilter: ['class'] });
  setTimeout(checkUnread, 2500);
  setInterval(function () { if (onSearchPage() && !chatOpen && !inp.value) loadInbox(); }, 8000);

  /* ---------- chat ---------- */
  var chPage = document.getElementById('chPage'), chList = document.getElementById('chList');
  var chIn = document.getElementById('chIn'), chSend = document.getElementById('chSend');
  var chatOpen = false, peer = null, lastId = 0, poll = 0, busy = false, again = false, skipPop = false;

  function near() { return chList.scrollHeight - chList.scrollTop - chList.clientHeight < 90; }
  function addMsgs(rows, first) {
    if (rows && peer) rows = rows.filter(function (m) { return !isHidden(peer.no, m.created_at); });
    if (!rows || !rows.length) return;
    var stick = first || near();
    var empty = chList.querySelector('.ch-empty'); if (empty) empty.remove();
    if (rows.some(function (m) { return !m.mine; }) && peer) { typingAt[String(peer.no)] = 0; document.getElementById('chTyping').hidden = true; }
    rows.forEach(function (m) {
      if (chList.querySelector('.ch-msg[data-id="' + m.id + '"]')) { if (m.id > lastId) lastId = m.id; return; }   // already on screen: never draw it twice
      if (m.mine) {   // the bubble the sender already sees: just confirm it, no second bubble
        var mine = chList.querySelectorAll('.ch-msg[data-opt="1"]'), hit = null;
        for (var q = 0; q < mine.length; q++) { if (mine[q].dataset.body === m.body) { hit = mine[q]; break; } }
        if (hit) {
          delete hit.dataset.opt; hit.classList.remove('pending'); hit.dataset.t = m.created_at; hit.dataset.id = m.id;
          var tm = hit.querySelector('time'); if (tm) tm.textContent = clock(m.created_at);
          if (m.id > lastId) lastId = m.id;
          return;
        }
      }
      var vc = parseVoice(m.body);
      var d = el('div', 'ch-msg ' + (m.mine ? 'mine' : 'their') + (first ? ' static' : ''), vc ? null : m.body);
      if (vc) buildVoice(d, vc);
      d.dataset.t = m.created_at; d.dataset.id = m.id;
      d.appendChild(el('time', '', clock(m.created_at)));
      chList.appendChild(d);
      if (m.id > lastId) lastId = m.id;
    });
    applyMeta();
    paintTicks();
    if (stick) chList.scrollTop = chList.scrollHeight;
  }
  async function pull(first) {
    if (!peer) return;
    if (busy) { again = true; return; }   // asked while a fetch is running: fetch once more right after it
    busy = true;
    var mine = peer.no;
    try {
      var rows = await rpc('goyame_thread', { p_peer_no: mine, p_after: lastId });
      if (peer && peer.no === mine) {
        addMsgs(rows, first);
        if (first && !chList.querySelector('.ch-msg')) chList.appendChild(el('div', 'ch-empty', T('Say hello!')));
      }
    } catch (e) {}
    busy = false;
    if (again) { again = false; return pull(false); }
  }
  function openChat(p) {
    peer = p; lastId = 0; busy = false; again = false; marks = { read: 0, got: 0 }; meta = { edits: {}, dels: {} }; stopEdit();
    chList.textContent = ''; chIn.value = ''; syncBtns(); endRec(false);
    document.getElementById('chName').textContent = p.name || 'User';
    document.getElementById('chNo').textContent = p.no;
    avatarInto(document.getElementById('chAv'), p.avatar, p.name);
    chatOpen = true;
    document.body.classList.add('ch-open');
    chPage.removeAttribute('inert'); chPage.setAttribute('aria-hidden', 'false');
    try { history.pushState({ gchat: 1 }, ''); } catch (e) {}
    loadClears().then(function () { if (peer === p) return pull(true); }).then(function () { if (peer === p) { loadMeta(); loadMarks(); sendLive('seen', p.no); } });
    if (window.__chatPresence) window.__chatPresence();
    clearInterval(poll);
    var tick = 0;
    poll = setInterval(function () {
      if (document.hidden) return;
      pull(false);
      if (++tick % 2 === 0) loadMarks();
      if (tick % 4 === 0) loadMeta();
      if (tick % 8 === 0) loadClears().then(applyClears);   // picks up "delete for everyone" from the other person
    }, 1200);
  }
  function closeChat(fromPop) {
    if (!chatOpen) return;
    chatOpen = false; peer = null; stopEdit(); hideMenu(); hidePop(); endRec(false);
    clearInterval(poll);
    document.body.classList.remove('ch-open');
    chPage.setAttribute('inert', ''); chPage.setAttribute('aria-hidden', 'true');
    chIn.blur();
    if (!fromPop && history.state && history.state.gchat) { skipPop = true; history.back(); }
    checkUnread();
    if (onSearchPage() && !inp.value) loadInbox();
  }

  /* ---------- message actions: hold = menu (copy / edit / delete), double-tap = copy ---------- */
  var meta = { edits: {}, dels: {} }, editing = null;
  function msgText(d) { var n = d.firstChild; return n && n.nodeType === 3 ? n.nodeValue : ''; }
  function paintTime(d) {
    var tm = d.querySelector('time'); if (!tm) return;
    tm.textContent = '';
    if (meta.edits[d.dataset.id] != null) tm.appendChild(el('i', '', T('Edited') + ' · '));
    tm.appendChild(document.createTextNode(clock(d.dataset.t)));
  }
  function applyMeta() { applyEdits(); paintTicks(); }
  function applyEdits() {
    var gone = false;
    chList.querySelectorAll('.ch-msg[data-id]').forEach(function (d) {
      var id = d.dataset.id;
      if (meta.dels[id]) { if (editing && editing.el === d) stopEdit(); d.remove(); gone = true; return; }
      var b = meta.edits[id];
      if (b != null && msgText(d) !== b) { if (d.firstChild && d.firstChild.nodeType === 3) d.firstChild.nodeValue = b; paintTime(d); }
      else if (b != null && !d.querySelector('time i')) paintTime(d);
    });
    if (gone && !chList.querySelector('.ch-msg') && !chList.querySelector('.ch-empty')) chList.appendChild(el('div', 'ch-empty', T('Say hello!')));
  }
  function loadMeta() {
    if (!peer) return Promise.resolve();
    var who = peer.no, snap = lastId;
    return rpc('goyame_msg_sync', { p_peer_no: who }).then(function (rows) {
      if (!peer || peer.no !== who) return;
      rows = rows || [];
      var m = { edits: {}, dels: {} }, have = {}, minId = 0;
      Object.keys(meta.dels).forEach(function (k) { m.dels[k] = 1; });
      rows.forEach(function (r) { have[String(r.id)] = 1; if (r.edited) m.edits[String(r.id)] = r.body; });
      if (rows.length >= 200) minId = Number(rows[0].id);
      chList.querySelectorAll('.ch-msg[data-id]').forEach(function (d) {   // gone on the server (deleted by the other person, or on my other device)
        var id = Number(d.dataset.id);
        if (id <= snap && id >= minId && !have[d.dataset.id]) m.dels[d.dataset.id] = 1;
      });
      meta = m; applyMeta();
    }).catch(function () {});
  }

  function copyText(t) {
    if (!t) return;
    var done = function () { if (window.showToast) window.showToast('Copied', T('Copied'), 'ok'); };
    var fallback = function () {
      var x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(x); x.select(); try { document.execCommand('copy'); done(); } catch (e) {} x.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
  }

  var mm = el('div', 'cd-wrap'), mms = el('div', 'cd-sheet'), mmTarget = null;
  mm.setAttribute('role', 'dialog'); mm.setAttribute('aria-modal', 'true');
  mm.appendChild(mms); document.body.appendChild(mm);
  mm.addEventListener('click', function (e) { if (e.target === mm) hideMenu(); });
  function hideMenu() { mm.classList.remove('show'); if (mmTarget) mmTarget.classList.remove('sel'); mmTarget = null; }
  var IC = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>'
  };
  function mmBtn(cls, label, fn, icon) {
    var b = el('button', 'cd-btn ic ' + cls); b.type = 'button';
    if (icon) b.insertAdjacentHTML('afterbegin', icon);
    b.appendChild(el('span', '', label));
    b.addEventListener('click', function () { var d = mmTarget; hideMenu(); if (d) fn(d); });
    mms.appendChild(b);
  }
  function showMenu(d) {
    if (!peer || !d.dataset.id) return;
    hideMenu(); mmTarget = d; d.classList.add('sel');
    mms.textContent = '';
    var mine = d.classList.contains('mine');
    var isV = !!d._v;
    if (!isV) mmBtn('', T('Copy'), function (m) { copyText(msgText(m)); }, IC.copy);
    if (mine && !isV) mmBtn('', T('Edit'), startEdit, IC.edit);
    mmBtn(mine ? '' : 'danger', T('Delete for me'), function (m) { doDeleteMsg(m, false); }, IC.del);
    if (mine) mmBtn('danger', T('Delete for everyone'), function (m) { doDeleteMsg(m, true); }, IC.del);
    var c = el('button', 'cd-btn cancel', T('Cancel')); c.type = 'button'; c.addEventListener('click', hideMenu); mms.appendChild(c);
    mm.classList.add('show');
  }

  function startEdit(d) {
    editing = { id: d.dataset.id, el: d, orig: msgText(d) };
    chIn.value = editing.orig; syncBtns();
    document.getElementById('chEditingT').textContent = T('Editing message');
    document.getElementById('chEditing').hidden = false;
    chIn.focus();
    try { chIn.setSelectionRange(chIn.value.length, chIn.value.length); } catch (e) {}
  }
  function stopEdit() {
    if (!editing) return;
    editing = null; chIn.value = ''; syncBtns();
    document.getElementById('chEditing').hidden = true;
  }
  document.getElementById('chEditingX').addEventListener('click', function () { stopEdit(); });
  async function doEdit(text) {
    var ed = editing; if (!ed || !peer) return;
    var who = peer.no;
    if (text === ed.orig) { stopEdit(); return; }
    try {
      await rpc('goyame_msg_edit', { p_id: Number(ed.id), p_body: text });
      if (peer && peer.no === who) { meta.edits[ed.id] = text; applyMeta(); }
      stopEdit();
    } catch (e) {
      if (window.showToast) window.showToast('Something Went Wrong', T('Could not update the message. Please try again.'), 'err');
    }
  }
  async function doDeleteMsg(d, both) {
    if (!peer) return;
    var who = peer.no, id = d.dataset.id;
    try {
      await rpc(both ? 'goyame_msg_delete' : 'goyame_msg_hide', { p_id: Number(id) });
      if (both && d._v && d._v.path) { window.GOYAME_CLIENT().then(function (c) { return c.storage.from('voice').remove([d._v.path]); }).catch(function () {}); }
      if (peer && peer.no === who) { meta.dels[id] = 1; applyMeta(); }
    } catch (e) {
      if (window.showToast) window.showToast('Something Went Wrong', T('Could not delete the message. Please try again.'), 'err');
    }
  }

  (function gestures() {
    var timer = 0, sx = 0, sy = 0, tgt = null, long = false, moved = false, lastEl = null, lastAt = 0;
    function msgOf(e) { var d = e.target && e.target.closest ? e.target.closest('.ch-msg') : null; return d && !d.dataset.opt && d.dataset.id ? d : null; }
    chList.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var d = msgOf(e); if (!d) return;
      tgt = d; long = false; moved = false; sx = e.clientX; sy = e.clientY;
      clearTimeout(timer);
      timer = setTimeout(function () {
        long = true; lastEl = null; d._lp = Date.now();
        if (navigator.vibrate) { try { navigator.vibrate(15); } catch (x) {} }
        showMenu(d);
      }, 450);
    });
    chList.addEventListener('pointermove', function (e) {
      if (!tgt) return;
      if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) { moved = true; clearTimeout(timer); }
    });
    function end(cancelled) {
      clearTimeout(timer);
      var d = tgt; tgt = null;
      if (!d || long || moved || cancelled) return;
      var now = Date.now();
      if (lastEl === d && now - lastAt < 350) {        // double tap → copy
        lastEl = null; copyText(msgText(d));
        d.classList.add('flash'); setTimeout(function () { d.classList.remove('flash'); }, 180);
      } else { lastEl = d; lastAt = now; }
    }
    chList.addEventListener('pointerup', function () { end(false); });
    chList.addEventListener('pointercancel', function () { end(true); });
    chList.addEventListener('pointerleave', function () { clearTimeout(timer); });
    chList.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.ch-msg')) e.preventDefault(); });
  })();

  /* ---------- delete chat sheet ---------- */
  var cd = el('div', 'cd-wrap'), cds = el('div', 'cd-sheet');
  cd.setAttribute('role', 'dialog'); cd.setAttribute('aria-modal', 'true');
  function cdBtn(cls, label, sub, fn) {
    var b = el('button', 'cd-btn ' + cls, label); b.type = 'button';
    if (sub) b.appendChild(el('small', '', sub));
    b.addEventListener('click', fn); cds.appendChild(b); return b;
  }
  cds.appendChild(el('h3', '', T('Delete chat')));
  cdBtn('', T('Delete for me'), T('Removed from your side only. The other person still sees it.'), function () { doDelete(false); });
  cdBtn('danger', T('Delete for everyone'), T('Removed for both of you.'), function () { doDelete(true); });
  cdBtn('cancel', T('Cancel'), '', hideSheet);
  cd.appendChild(cds); document.body.appendChild(cd);
  cd.addEventListener('click', function (e) { if (e.target === cd) hideSheet(); });
  function showSheet() {
    if (!peer) return;
    var keys = [['Delete chat'], ['Delete for me', 'Removed from your side only. The other person still sees it.'], ['Delete for everyone', 'Removed for both of you.'], ['Cancel']];   // re-translate in the current language
    cds.querySelector('h3').textContent = T(keys[0][0]);
    cds.querySelectorAll('.cd-btn').forEach(function (b, i) { var k = keys[i + 1]; b.textContent = T(k[0]); if (k[1]) b.appendChild(el('small', '', T(k[1]))); });
    cd.classList.add('show');
  }
  function hideSheet() { cd.classList.remove('show'); }
  var pop = el('div', 'ch-pop'), popBtn = el('button', ''), chDelBtn = document.getElementById('chDel');
  popBtn.type = 'button';
  popBtn.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>');
  var popT = el('span', '', T('Clear chat')); popBtn.appendChild(popT); pop.appendChild(popBtn); document.body.appendChild(pop);
  function hidePop() { pop.classList.remove('show'); }
  chDelBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (pop.classList.contains('show')) { hidePop(); return; }
    popT.textContent = T('Clear chat');
    var r = chDelBtn.getBoundingClientRect(); pop.style.top = (r.bottom + 4) + 'px';
    pop.classList.add('show');
  });
  popBtn.addEventListener('click', function () { hidePop(); showSheet(); });
  document.addEventListener('click', function (e) { if (!pop.contains(e.target)) hidePop(); });
  chList.addEventListener('scroll', hidePop, { passive: true });
  async function doDelete(both) {
    if (!peer) return;
    var who = String(peer.no); hideSheet();
    try {
      await rpc('goyame_chat_clear', { p_peer_no: who, p_both: !!both });
      await loadClears();
      applyClears();
      homeSig = ''; refreshHome();
      if (window.showToast) window.showToast('Done', T('Chat deleted.'), 'ok');
    } catch (e) {
      if (window.showToast) window.showToast('Something Went Wrong', T('Could not delete the chat. Please try again.'), 'err');
    }
  }


  /* ---------- voice messages ---------- */
  var chMic = document.getElementById('chMic'), chBox = document.getElementById('chBox'), chRec = document.getElementById('chRec');
  function syncBtns() {
    var has = !!chIn.value.trim(), on = !!rec;
    chSend.hidden = on || !has; chMic.hidden = on || has; document.getElementById('chRecSend').hidden = !on;
  }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="4.5" height="16" rx="1.2"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.2"/></svg>';
  function fmtDur(n) { n = Math.max(0, Math.round(n || 0)); return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
  function parseVoice(b) { var m = /^\[voice\]([^|]+)\|(\d+)(?:\|([0-9a-z]{8,80}))?$/.exec(String(b || '')); return m ? { path: m[1], secs: Number(m[2]), peaks: m[3] || '' } : null; }
  var playing = null;
  function voiceUrl(v) {
    if (v.url && Date.now() - (v.urlAt || 0) < 50 * 60 * 1000) return Promise.resolve(v.url);
    if (!v.path) return Promise.reject(new Error('no file'));
    return window.GOYAME_CLIENT().then(function (c) { return c.storage.from('voice').createSignedUrl(v.path, 3600); }).then(function (r) {
      if (r.error || !r.data) throw (r.error || new Error('no url'));
      v.url = r.data.signedUrl; v.urlAt = Date.now(); return v.url;
    });
  }
  var NB = 40;
  var MIC_S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4"/></svg>';
  function peaksOf(v) {
    var out = [], i;
    if (v.peaks && v.peaks.length >= 8) { for (i = 0; i < NB; i++) out.push(Math.max(0.12, parseInt(v.peaks.charAt(Math.floor(i * v.peaks.length / NB)), 36) / 35)); return out; }
    var seed = 0, str = String(v.path || v.secs); for (i = 0; i < str.length; i++) seed = (seed * 31 + str.charCodeAt(i)) % 9973;
    for (i = 0; i < NB; i++) out.push(0.2 + 0.8 * Math.abs(Math.sin(seed + i * 1.7) * Math.cos(i * 0.9 + seed)));
    return out;
  }
  function makePeaks(levels) {
    if (!levels || !levels.length) return '';
    var bins = [], max = 0.05, i, j;
    for (i = 0; i < NB; i++) {
      var a0 = Math.floor(i * levels.length / NB), a1 = Math.max(a0 + 1, Math.floor((i + 1) * levels.length / NB)), sum = 0, cnt = 0;
      for (j = a0; j < a1 && j < levels.length; j++) { sum += levels[j]; cnt++; }
      var v = cnt ? sum / cnt : 0; bins.push(v); if (v > max) max = v;
    }
    return bins.map(function (v) { return Math.max(3, Math.min(35, Math.round(Math.pow(v / max, 0.8) * 35))).toString(36); }).join('');
  }
  function ownAvatarInto(av) {
    var my = window.__myAvatar;
    if (my && window.__setAvatar) { window.__setAvatar(av, my.url, my.name); return; }
    var src = document.getElementById('pfAv');
    if (src) av.innerHTML = src.innerHTML;
  }
  function buildVoice(d, v) {
    d.classList.add('voice');
    var mine = d.classList.contains('mine');
    var main = el('div', 'vc-main'), wrap = el('span', 'vc-ava'), av = el('span', 'av');
    wrap.appendChild(av);
    if (mine) { wrap.dataset.me = '1'; ownAvatarInto(av); } else if (peer) avatarInto(av, peer.avatar, peer.name);
    var body = el('div', 'vc-body'), line = el('div', 'vc-line'), btn = el('button', 'vc-btn'), tr = el('div', 'vc-track'), bars = el('div', 'vc-bars'), knob = el('i', 'vc-knob'), dur = el('div', 'vc-dur', fmtDur(v.secs));
    btn.type = 'button'; btn.innerHTML = PLAY; btn.setAttribute('aria-label', T('Voice message'));
    var pk = peaksOf(v), bs = [];
    pk.forEach(function (h) { var b = el('b'); b.style.height = Math.round(14 + h * 86) + '%'; bars.appendChild(b); bs.push(b); });
    bars.appendChild(knob); tr.appendChild(bars); line.appendChild(btn); line.appendChild(tr);
    body.appendChild(line); body.appendChild(dur); main.appendChild(body); d.appendChild(main); d.appendChild(wrap);
    v.audio = null; v.btn = btn; v.dur = dur; d._v = v;
    function paint(p) {
      p = Math.max(0, Math.min(1, p || 0));
      var on = Math.round(p * NB);
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', i < on);
      knob.style.left = (p * 100) + '%';
    }
    paint(0);
    if (v.path && !v.url) voiceUrl(v).catch(function () {});   // get the link ready so the first tap can play at once
    function reset() { btn.innerHTML = PLAY; paint(0); dur.textContent = fmtDur(v.secs); }
    function wire(a) {
      a.addEventListener('timeupdate', function () { var t = v.secs || a.duration || 0; if (t) paint(a.currentTime / t); dur.textContent = fmtDur(a.currentTime); });
      a.addEventListener('play', function () { btn.innerHTML = PAUSE; });
      a.addEventListener('pause', function () { if (!a.ended) btn.innerHTML = PLAY; });
      a.addEventListener('ended', function () { reset(); if (playing === v) playing = null; });
      a.addEventListener('error', function () { v.audio = null; v.url = ''; reset(); });
    }
    function start() {
      if (playing && playing !== v && playing.audio) playing.audio.pause();
      playing = v; var p = v.audio.play(); if (p && p.catch) p.catch(function () { if (window.showToast) window.showToast('Something Went Wrong', T('Could not play the voice message.'), 'err'); });
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (Date.now() - (d._lp || 0) < 900) return;   // this release ended a long-press that opened the menu
      if (v.audio) { if (v.audio.paused) start(); else v.audio.pause(); return; }
      if (v.url && Date.now() - (v.urlAt || Date.now()) < 50 * 60 * 1000) { v.audio = new Audio(v.url); wire(v.audio); start(); return; }
      voiceUrl(v).then(function (u) { v.audio = new Audio(u); wire(v.audio); start(); }).catch(function () {
        if (window.showToast) window.showToast('Something Went Wrong', T('Could not play the voice message.'), 'err');
      });
    });
  }

  var rec = null;
  function recMime() {
    var c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < c.length; i++) { try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) {} }
    return '';
  }
  function recElapsed(r) { return (r.paused ? r.pausedAt : Date.now()) - r.t0 - r.pausedTotal; }
  var wave = document.getElementById('chWave'), recDot = document.getElementById('chRecDot'), recPause = document.getElementById('chRecPause');
  var PAUSE_IC = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4.5" height="16" rx="1.2"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.2"/></svg>', RESUME_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4"/></svg>';
  function setPauseUI(paused) {
    recPause.querySelector('.rp-i').innerHTML = paused ? RESUME_IC : PAUSE_IC;
    document.getElementById('chRecPT').textContent = T(paused ? 'Resume' : 'Pause');
    recDot.classList.toggle('paused', paused);
  }
  function drawWave(levels) {
    var dpr = window.devicePixelRatio || 1, w = wave.clientWidth, h = wave.clientHeight;
    if (!w || !h) return;
    if (wave.width !== Math.round(w * dpr)) { wave.width = Math.round(w * dpr); wave.height = Math.round(h * dpr); }
    var g = wave.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var bw = 3, gap = 3, n = Math.floor((w + gap) / (bw + gap)), start = Math.max(0, levels.length - n);
    g.fillStyle = '#fff';
    for (var i = 0; i < n; i++) {
      var lv = levels[start + i - Math.max(0, n - levels.length)]; if (lv == null) lv = 0;
      var bh = Math.max(3, Math.min(h, lv * h * 1.6)), x = i * (bw + gap);
      g.beginPath(); if (g.roundRect) g.roundRect(x, (h - bh) / 2, bw, bh, 1.5); else g.rect(x, (h - bh) / 2, bw, bh); g.fill();
    }
  }
  async function startRec() {
    if (!peer || rec) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      if (window.showToast) window.showToast('Something Went Wrong', T('Voice messages are not supported on this device.'), 'err'); return;
    }
    var stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { if (window.showToast) window.showToast('Something Went Wrong', T('Allow microphone access to send voice messages.'), 'err'); return; }
    var mime = recMime(), mr;
    try { mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
    catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); if (window.showToast) window.showToast('Something Went Wrong', T('Voice messages are not supported on this device.'), 'err'); return; }
    if (!peer || !chatOpen) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
    var r = rec = { mr: mr, stream: stream, chunks: [], t0: Date.now(), pausedTotal: 0, pausedAt: 0, paused: false, mime: mr.mimeType || mime || 'audio/webm', to: peer.no, timer: 0, levels: [], ctx: null, an: null, buf: null };
    try {   // live level meter for the wave
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { r.ctx = new AC(); var src = r.ctx.createMediaStreamSource(stream); r.an = r.ctx.createAnalyser(); r.an.fftSize = 256; src.connect(r.an); r.buf = new Uint8Array(r.an.fftSize); }
    } catch (e) { r.ctx = null; r.an = null; }
    mr.ondataavailable = function (e) { if (e.data && e.data.size) r.chunks.push(e.data); };
    mr.start(250);
    document.getElementById('chRecT').textContent = '0:00';
    setPauseUI(false);
    chBox.hidden = true; chRec.hidden = false; syncBtns();
    var tick = 0;
    r.timer = setInterval(function () {
      var sec = recElapsed(r) / 1000;
      document.getElementById('chRecT').textContent = fmtDur(sec);
      if (!r.paused) {
        var lv = 0.05;
        if (r.an) { r.an.getByteTimeDomainData(r.buf); var sum = 0; for (var k = 0; k < r.buf.length; k++) { var v = (r.buf[k] - 128) / 128; sum += v * v; } lv = Math.min(1, Math.sqrt(sum / r.buf.length) * 3.2); }
        else lv = 0.15 + Math.abs(Math.sin(++tick / 3)) * 0.35;
        r.levels.push(lv);
        if (r.levels.length > 400) r.levels.shift();
      }
      drawWave(r.levels);
      if (sec >= 180) endRec(true);   // 3 minutes max
    }, 80);
    drawWave([]);
  }
  function togglePause() {
    var r = rec; if (!r) return;
    try {
      if (!r.paused) { r.mr.pause(); r.paused = true; r.pausedAt = Date.now(); setPauseUI(true); }
      else { r.mr.resume(); r.pausedTotal += Date.now() - r.pausedAt; r.paused = false; setPauseUI(false); }
    } catch (e) {}
  }
  function endRec(send) {
    var r = rec; if (!r) return;
    var held = recElapsed(r);
    rec = null; clearInterval(r.timer);
    chRec.hidden = true; chBox.hidden = false; syncBtns();
    try { if (r.ctx) r.ctx.close(); } catch (e) {}
    r.mr.onstop = function () {
      r.stream.getTracks().forEach(function (t) { t.stop(); });
      if (!send || held < 700 || !r.chunks.length) return;
      sendVoice(new Blob(r.chunks, { type: r.mime }), Math.max(1, Math.round(held / 1000)), r.mime, r.to, makePeaks(r.levels));
    };
    try { if (r.mr.state !== 'inactive') r.mr.stop(); else r.mr.onstop(); } catch (e) { r.stream.getTracks().forEach(function (t) { t.stop(); }); }
  }
  chMic.addEventListener('click', startRec);
  recPause.addEventListener('click', togglePause);
  document.getElementById('chRecX').addEventListener('click', function () { endRec(false); });
  document.getElementById('chRecSend').addEventListener('click', function () { endRec(true); });

  async function sendVoice(blob, secs, mime, to, peaks) {
    var ext = /mp4/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm';
    var ctype = /mp4/.test(mime) ? 'audio/mp4' : /ogg/.test(mime) ? 'audio/ogg' : 'audio/webm';
    var empty = chList.querySelector('.ch-empty'); if (empty) empty.remove();
    var d = el('div', 'ch-msg mine pending');
    var local = { path: '', secs: secs, peaks: peaks || '', url: URL.createObjectURL(blob), urlAt: Date.now() };
    buildVoice(d, local);
    d.dataset.opt = '1'; d.dataset.body = ''; d.dataset.t = new Date().toISOString();
    d.appendChild(el('time', '', clock(Date.now())));
    chList.appendChild(d); paintTicks(); chList.scrollTop = chList.scrollHeight;
    try {
      var c = await window.GOYAME_CLIENT();
      var u = await c.auth.getUser();
      var uid = u && u.data && u.data.user && u.data.user.id;
      if (!uid) throw new Error('not signed in');
      var path = uid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      var up = await c.storage.from('voice').upload(path, blob, { contentType: ctype, cacheControl: '3600' });
      if (up.error) throw up.error;
      var body = '[voice]' + path + '|' + secs + (peaks ? '|' + peaks : '');
      local.path = path; d.dataset.body = body;
      var id = await rpc('goyame_send', { p_to_no: to, p_body: body });
      confirmSent(d, id, to);
      pull(false);
    } catch (e) {
      d.remove();
      if (peer && !chList.querySelector('.ch-msg')) chList.appendChild(el('div', 'ch-empty', T('Say hello!')));
      var em = String((e && e.message) || ''), tooMany = /too many/i.test(em);
      if (window.showToast) window.showToast('Something Went Wrong', tooMany ? 'Too many messages. Wait a minute and try again.' : T('Could not send the voice message. Please try again.'), 'err');
    }
  }
  syncBtns();

  async function send() {
    var text = chIn.value.trim();
    if (!text || !peer) return;
    if (editing) { doEdit(text); return; }
    var to = peer.no;
    chIn.value = ''; syncBtns(); chIn.focus();
    var empty = chList.querySelector('.ch-empty'); if (empty) empty.remove();
    var d = el('div', 'ch-msg mine pending', text);   // appears at once; the server confirms it a moment later
    d.dataset.opt = '1'; d.dataset.body = text; d.dataset.t = new Date().toISOString();
    d.appendChild(el('time', '', clock(Date.now())));
    chList.appendChild(d); paintTicks(); chList.scrollTop = chList.scrollHeight;
    try {
      sendLive('sending', to);
      var id = await rpc('goyame_send', { p_to_no: to, p_body: text });
      confirmSent(d, id, to);
      pull(false);
    } catch (e) {
      d.remove();
      if (peer && peer.no === to && !chIn.value) { chIn.value = text; syncBtns(); }
      if (peer && !chList.querySelector('.ch-msg')) chList.appendChild(el('div', 'ch-empty', T('Say hello!')));
      var em = String((e && e.message) || ''), tooMany = /too many/i.test(em);
      if (window.showToast) window.showToast('Something Went Wrong', tooMany ? 'Too many messages. Wait a minute and try again.' : 'Could not send the message. Please try again.', 'err');
    }
  }
  chSend.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the keyboard open (does not cancel the click)
  chSend.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'touch') e.preventDefault(); });
  chSend.addEventListener('click', send);
  chIn.addEventListener('input', function () { syncBtns(); if (chIn.value.trim()) sendTyping(); });
  chIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  document.getElementById('chBack').addEventListener('click', function () { closeChat(false); });
  // keep the input right on top of the on-screen keyboard (no extra gap)
  if (window.visualViewport) {
    var vv = window.visualViewport;
    var fit = function () {
      var kbOpen = (window.innerHeight - vv.height > 100) || document.activeElement === chIn;
      chPage.classList.toggle('kb', kbOpen);
      chPage.style.height = vv.height + 'px';
      chPage.style.top = vv.offsetTop + 'px';
      if (chatOpen) chList.scrollTop = chList.scrollHeight;
    };
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    chIn.addEventListener('focus', function () { fit(); setTimeout(fit, 300); });
    chIn.addEventListener('blur', function () { setTimeout(fit, 100); });
  }


  /* ---------- typing animation in the search bar ---------- */
  (function () {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var tmr = 0, i = 0, dir = 1, full = '';
    function step() {
      clearTimeout(tmr);
      var txt = T('Search by number');
      if (!onSearchPage() || inp.value) { i = 0; dir = 1; inp.placeholder = txt; tmr = setTimeout(step, 700); return; }
      if (txt !== full) { full = txt; i = 0; dir = 1; }
      i += dir;
      inp.placeholder = txt.slice(0, i);
      var d = 90;
      if (dir === 1 && i >= txt.length) { dir = -1; d = 1600; }
      else if (dir === -1 && i <= 0) { dir = 1; d = 450; }
      else if (dir === -1) d = 35;
      tmr = setTimeout(step, d);
    }
    step();
  })();

  // leaving the app (log out) closes the chat and clears the dot
  new MutationObserver(function () {
    if (!document.body.classList.contains('in-app')) { if (chatOpen) closeChat(true); tabBtn.classList.remove('has-unread'); myNo = ''; }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  /* ---------- open / close the search page ---------- */
  tabBtn.addEventListener('click', function () {
    clearSearch();
    try { history.pushState({ gsearch: 1 }, ''); } catch (e) {}
    showP('search');
    loadMyNo();
  });
  document.getElementById('srBack').addEventListener('click', function () {
    if (history.state && history.state.gsearch) history.back(); else showP('success');
  });
  window.addEventListener('galaxy:logout', function () {
    try { if (chatOpen) closeChat(true); closeProfile(true); } catch (e) {}
    stopLive(); clearInterval(poll);
    peer = null; myNo = ''; homeRows = []; homeSig = ''; hm.textContent = ''; pres = {}; clears = {}; hideSheet(); hideMenu(); hidePop(); stopEdit();
    chList.textContent = '';
  });
  window.addEventListener('popstate', function () {
    if (!document.body.classList.contains('in-app')) return;
    if (history.state && history.state.gapp === 'base') {   // back from the home screen: stay here
      try { history.pushState({ gapp: 'top' }, '', window.location.pathname); } catch (e) {}
      if (chatOpen) closeChat(true); else if (pvOpen) closeProfile(true);
      return;
    }
    if (skipPop) { skipPop = false; return; }
    if (pvOpen) { closeProfile(true); return; }
    if (chatOpen) { closeChat(true); return; }
    if (!page.classList.contains('hidden')) showP('success');
  });
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== extras.js ==================== */
try { (function () {
/* Load my own photo right after sign-in, so voice messages show it without opening the side panel */
(function(){
  var busy=false;
  function inApp(){return document.body.classList.contains('in-app')}
  setInterval(function(){
    if(!inApp()){window.__myAvatar=null;return}
    if(window.__myAvatar||busy||!window.GOYAME_CLIENT)return;
    busy=true;
    window.GOYAME_CLIENT().then(function(c){return c.auth.getSession()}).then(function(r){
      busy=false;
      var u=r&&r.data&&r.data.session&&r.data.session.user;
      if(!u||!inApp())return;
      var m=u.user_metadata||{}, url=m.custom_avatar||m.avatar_url||m.picture||'';
      (u.identities||[]).forEach(function(i){var x=i.identity_data||{};url=url||x.avatar_url||x.picture||''});
      var name=m.custom_name||m.full_name||m.name||m.user_name||m.preferred_username||(u.email||'').split('@')[0];
      window.__myAvatar={url:/^https:\/\//i.test(url)?url:'',name:name};
      document.querySelectorAll('.vc-ava[data-me] .av').forEach(function(n){window.__setAvatar(n,window.__myAvatar.url,name)});
    }).catch(function(){busy=false});
  },1000);
})();

/* Security (authenticator app) lives in mfa.js, loaded from index.html */

/* The full-screen loader (blur + chasing dots, the last block of this file) is tied to the DATABASE (Supabase).
   It shows ONLY when there is a problem with it:
     - any database request (sign-in check, data, saving, uploads, MFA ...) that waits longer than 2.5 seconds
       (1.2 seconds for things the person just asked for: saving, deleting, editing, uploads, MFA steps, backup codes)
     - a database request that fails (no answer, or a server error 5xx): the loader stays until a request works again
     - a slow connection (the "Slow connection" pill is up)
   While it shows, the screen is blurred and cannot be tapped, so people wait instead of rushing.
   It does NOT show for normal things: opening the site, signing in, or moving from one page to another.
   It blurs whatever page the person is on at that moment (login, home, search, profile, chat); no page is forced behind it.
   Anything can also ask for it with   window.gxBusy('some-key', true [, delayMs])   and later   window.gxBusy('some-key', false).
   It stays on while at least one key is on, and every key lets go by itself after 25 seconds.
   The small "Please Wait" box that rises from the bottom (before signing in, saving, uploading) is NOT part of this:
   it stays exactly as it was. */
(function(){
  var body=document.body, keys={}, timers={}, caps={};
  function $(id){return document.getElementById(id)}
  function any(){for(var k in keys)if(keys[k])return true;return false}
  function sync(){
    var on=any();
    if(on!==body.classList.contains('gx-busy'))body.classList.toggle('gx-busy',on);
  }
  function release(key){clearTimeout(timers[key]);clearTimeout(caps[key]);delete keys[key];sync()}
  window.gxBusy=function(key,on,delay){
    clearTimeout(timers[key]);
    if(!on){release(key);return}
    function go(){
      keys[key]=1; sync();
      clearTimeout(caps[key]);
      caps[key]=setTimeout(function(){release(key)},25000);
    }
    if(delay>0)timers[key]=setTimeout(go,delay); else go();
  };
  window.addEventListener('pageshow',function(e){if(e&&e.persisted)Object.keys(keys).forEach(release)});

  var st=document.createElement('style');
  st.textContent=
    /* messages (errors, saved, slow connection) stay above the loader */
    '.toast,#netPill{z-index:2147483006!important}'
    /* the old small spinner in the connection pill is gone; the loader replaces it */
    +'#netPill i{display:none!important}'
    /* Only while the two-step code box is open: the login screen shows behind it (blurred), instead of a black page.
       The home and search pages stay out of the way until the two-step check is passed. */
    +'body:has(.mfs):not(.mfa-ok) #login{display:flex!important;visibility:visible!important}'
    +'body:has(.mfs):not(.mfa-ok) header,body:has(.mfs):not(.mfa-ok) footer{visibility:visible!important}'
    +'body:has(.mfs):not(.mfa-ok) #success,body:has(.mfs):not(.mfa-ok) #search{display:none!important}'
    /* the code box background = the same blur as the loader (no dark plain page). It appears at once, so there is no sharp flash between the two. */
    +'.mfs{background:rgba(0,0,0,.22)!important;-webkit-backdrop-filter:blur(14px)!important;backdrop-filter:blur(14px)!important;opacity:1!important;transition:none!important}';
  document.head.appendChild(st);

  /* 1) slow connection */
  var pill=$('netPill');
  function netSync(){
    if(!pill)return;
    window.gxBusy('net',!pill.classList.contains('hidden')&&/slow/i.test(pill.textContent||''));
  }
  if(pill)new MutationObserver(netSync).observe(pill,{attributes:true,attributeFilter:['class'],childList:true,characterData:true,subtree:true});

  /* 2) the database (Supabase): every request to it is watched */
  var SB=(window.GX_CONFIG&&window.GX_CONFIG.SB_URL)||'';
  var FG_RPC={goyame_backup_status:1,goyame_backup_generate:1,goyame_backup_use:1,goyame_socials_set:1,goyame_chat_clear:1,goyame_msg_edit:1,goyame_msg_delete:1,goyame_msg_hide:1};
  /* things the person just asked for: the loader comes sooner (1.2 s) */
  function isFg(url,method){
    if(!SB||url.indexOf(SB)!==0)return false;
    var p=url.slice(SB.length), m=p.match(/^\/rest\/v1\/rpc\/(\w+)/);
    if(m)return !!FG_RPC[m[1]];
    if(/^\/storage\/v1\/object\//.test(p))return method!=='GET'&&!/\/sign\//.test(p);
    if(/^\/auth\/v1\/factors/.test(p))return true;
    if(/^\/auth\/v1\/user/.test(p))return method!=='GET'||!!document.querySelector('.mfa:not([hidden])');
    return false;
  }
  /* every request to the database counts, except pictures / voice messages / files being downloaded (they can be big and slow) */
  function isDb(url,method){
    if(!SB||url.indexOf(SB)!==0)return false;
    if(/^\/storage\/v1\//.test(url.slice(SB.length))&&method==='GET')return false;
    return true;
  }
  var nativeFetch=window.fetch, seq=0;
  if(nativeFetch){
    window.fetch=function(input,init){
      var url=String((input&&input.url)||input||''), method=String((init&&init.method)||(input&&input.method)||'GET').toUpperCase();
      var key=null, db=false;
      try{
        db=isDb(url,method);
        if(db){key='f'+(++seq);window.gxBusy(key,true,isFg(url,method)?1200:2500)}
      }catch(e){key=null;db=false}
      function done(){if(key)window.gxBusy(key,false)}
      /* the database did not answer, or answered with a server error: keep the loader until a request works again */
      function bad(){if(db&&navigator.onLine!==false)window.gxBusy('dberr',true)}
      function good(){if(db)window.gxBusy('dberr',false)}
      return nativeFetch.apply(this,arguments).then(function(r){
        done();
        if(r&&r.status>=500)bad(); else good();
        return r;
      },function(e){done();bad();throw e});
    };
  }
})();

/* Loading box that rises from the bottom ("Please Wait"): the chasing-dots ring (5 white dots, one after
   another, slow-fast-slow round a circle) instead of the old 3 coloured bubbles.
   The box itself is made in app.js; this only restyles its icon. */
(function(){
  var st=document.createElement('style');
  st.textContent='.toast-icon.load{width:40px;height:40px;background:none}'
    +'.toast-icon .tb{position:relative;display:block;width:40px;height:40px}'
    +'.toast-icon .tb i,.toast-icon .tb::before,.toast-icon .tb::after{content:"";position:absolute;left:50%;top:50%;display:block;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:#fff;box-shadow:none;opacity:0;transform:translateY(-14px);'
    +'animation:tbRot 2.1s cubic-bezier(.65,0,.35,1) infinite,tbFade 2.1s linear infinite;will-change:rotate,opacity}'
    +'.toast-icon .tb i:nth-child(1){background:#fff;box-shadow:none;animation-delay:0s,0s}'
    +'.toast-icon .tb i:nth-child(2){background:#fff;box-shadow:none;animation-delay:.15s,.15s}'
    +'.toast-icon .tb i:nth-child(3){background:#fff;box-shadow:none;animation-delay:.3s,.3s}'
    +'.toast-icon .tb::before{animation-delay:.45s,.45s}'
    +'.toast-icon .tb::after{animation-delay:.6s,.6s}'
    +'@keyframes tbRot{0%{rotate:0deg}80%,100%{rotate:360deg}}'
    +'@keyframes tbFade{0%{opacity:0}8%{opacity:1}72%{opacity:1}80%,100%{opacity:0}}'
    +'@media (prefers-reduced-motion:reduce){'
    +'.toast-icon .tb i,.toast-icon .tb::before,.toast-icon .tb::after{animation:none;opacity:1}'
    +'.toast-icon .tb i:nth-child(1){rotate:0deg}.toast-icon .tb i:nth-child(2){rotate:72deg}.toast-icon .tb i:nth-child(3){rotate:144deg}'
    +'.toast-icon .tb::before{rotate:216deg}.toast-icon .tb::after{rotate:288deg}}';
  document.head.appendChild(st);
})();

/* Refresh keeps you on the same page, including pages added later.
   Every tap that opens a new screen is remembered; after a refresh the same taps are replayed.
   Add data-no-restore to a button that must never be replayed. */
(function(){
  var KEY='gx_view', body=document.body, steps=[], sigs=[], before=null, base=null, job=0;
  function read(){try{var v=JSON.parse(sessionStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}}
  function write(){try{if(steps.length)sessionStorage.setItem(KEY,JSON.stringify(steps));else sessionStorage.removeItem(KEY)}catch(e){}}
  function signedIn(){try{return Object.keys(localStorage).some(function(k){return /^sb-.*-auth-token$/.test(k)})}catch(e){return false}}
  function ready(){return body.classList.contains('in-app')&&body.classList.contains('mfa-ok')}

  /* which big screens are visible right now */
  function sig(){
    var out=[], W=innerWidth, H=innerHeight, all=body.getElementsByTagName('*');
    for(var i=0;i<all.length;i++){
      var el=all[i];
      if(!el.offsetWidth||el.offsetWidth*el.offsetHeight<W*H*.4)continue;
      if(el.closest('.gx-cover,.mfl,#toast'))continue;
      var cs=getComputedStyle(el);
      if(!el.classList.contains('page')&&cs.position!=='fixed'&&cs.position!=='absolute')continue;
      if(el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true,checkOpacity:true,checkVisibilityCSS:true}))continue;
      var r=el.getBoundingClientRect();
      if(Math.max(0,Math.min(r.right,W)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,H)-Math.max(r.top,0))<W*H*.4)continue;
      out.push(el.id||el.classList[0]||el.tagName);
    }
    return out.join('|');
  }
  function selector(el){
    var path=[];
    while(el&&el!==body){
      if(el.id){path.unshift('#'+CSS.escape(el.id));break}
      var no=el.getAttribute('data-no');
      if(no){path.unshift('[data-no="'+CSS.escape(no)+'"]')}
      else{var n=1,s=el;while((s=s.previousElementSibling))if(s.tagName===el.tagName)n++;
        path.unshift(el.tagName.toLowerCase()+':nth-of-type('+n+')')}
      el=el.parentElement;
    }
    return path.join(' ');
  }
  function typed(){
    var v={};
    document.querySelectorAll('input[id]').forEach(function(i){if(/^(text|search)$/.test(i.type)&&i.value&&i.offsetWidth)v[i.id]=i.value});
    return v;
  }
  /* if this screen was seen before, we went back to it: drop everything after it */
  function settle(){
    if(window.__gxRestoring||!ready()||base===null)return false;
    var now=sig(), at=now===base?0:sigs.lastIndexOf(now)+1;
    if(now!==base&&!at)return false;
    steps.length=sigs.length=at; write(); return true;
  }

  document.addEventListener('click',function(e){
    if(!e.isTrusted||window.__gxRestoring||!ready())return;
    var el=e.target.closest('button,a,[role="button"],[data-no]')||e.target;
    if(el.closest('[data-no-restore]'))return;
    before={sig:sig(),sel:selector(el),inp:typed()};
    var tap=before, id=++job;
    setTimeout(function(){
      if(id!==job||!ready())return;
      var now=sig();
      if(now===tap.sig||settle())return;
      steps.push({sel:tap.sel,inp:tap.inp}); sigs.push(now); write();
    },700);
  },true);
  window.addEventListener('popstate',function(){setTimeout(settle,700)});
  window.addEventListener('pagehide',settle);

  var saved=signedIn()?read():[];
  if(!signedIn())write();
  window.__gxRestoring=saved.length>0;

  function fill(inp){
    Object.keys(inp||{}).forEach(function(k){
      var i=document.getElementById(k);
      if(i&&i.value!==inp[k]){i.value=inp[k];i.dispatchEvent(new Event('input',{bubbles:true}))}
    });
  }
  function replay(n){
    if(n>=saved.length){done();return}
    var step=saved[n], tries=0;
    (function look(){
      if(!ready()){done();return}
      fill(step.inp);
      var el=null; try{el=document.querySelector(step.sel)}catch(e){}
      if(el){el.click();setTimeout(function(){steps.push(step);sigs.push(sig());replay(n+1)},700);return}
      if(++tries<40)setTimeout(look,200);else done();
    })();
  }
  function done(){window.__gxRestoring=false;body.classList.add('gx-ready');write()}
  function start(){
    if(base!==null||!ready())return;
    base='';
    setTimeout(function(){base=sig();if(window.__gxRestoring)replay(0)},700);
  }
  new MutationObserver(function(){
    if(!body.classList.contains('in-app')){
      /* signed out: forget the old page */
      base=null;steps=[];sigs=[];
      if(!signedIn()){saved=[];window.__gxRestoring=false;write()}
    }
    start();
  }).observe(body,{attributes:true,attributeFilter:['class']});
  start();
})();

/* THE loader (Windows-style ring: dots chase each other round a circle).
   It is a see-through layer that only BLURS whatever page is behind it, with the chasing dots on top.
   It shows ONLY while something asks for it with window.gxBusy (a slow or failing database request, a slow connection).
   Normal things (opening the site, signing in, moving between pages) never show it.
   The class "mfl-on" (set by the first lines of index.html) only hides the site name / background while a saved
   sign-in is being resumed, so nothing flashes. It is removed here as soon as the app or the login page is showing. */
(function(){
  var root=document.documentElement, body=document.body;
  var N=5, STEP=0.15, PERIOD=2.1, TRAVEL=0.8, RAD=18;
  var st=document.createElement('style');
  st.textContent='.mfl{position:fixed;inset:0;z-index:2147483005;display:none;background:rgba(0,0,0,.22);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}'
    +'html.gx-on .mfl{display:block}'
    +'.mfl i{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#fff;opacity:0;will-change:transform,opacity}';
  document.head.appendChild(st);
  var box=document.createElement('div');
  box.className='mfl'; box.setAttribute('role','status'); box.setAttribute('aria-label','Loading');
  var dots=[];
  for(var k=0;k<N;k++){var d=document.createElement('i');box.appendChild(d);dots.push(d)}
  body.appendChild(box);

  var reduced=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  var running=false, t0=0;

  /* only a slow / failing database request or a slow connection turns the loader on */
  function loading(){
    return body.classList.contains('gx-busy');
  }
  /* the first-paint hide ("mfl-on") ends as soon as the app or the login page is showing */
  function resumeCheck(){
    if(!root.classList.contains('mfl-on'))return;
    var lg=document.getElementById('login');
    if(body.classList.contains('in-app')||(lg&&!lg.classList.contains('hidden')))root.classList.remove('mfl-on');
  }
  setTimeout(function(){root.classList.remove('mfl-on')},16000);   /* safety */

  function draw(t){
    for(var i=0;i<N;i++){
      var u=(((t-i*STEP)%PERIOD)+PERIOD)%PERIOD/PERIOD, m=u/TRAVEL;
      if(m>1){dots[i].style.opacity=0;continue}
      var f=m*m*(3-2*m);                                  /* slow, fast, slow */
      var a=-1.5708+f*6.2832;
      var op=Math.min(1,m*10,(1-m)*10);
      dots[i].style.opacity=op<0?0:op.toFixed(2);
      dots[i].style.transform='translate('+(Math.cos(a)*RAD).toFixed(1)+'px,'+(Math.sin(a)*RAD).toFixed(1)+'px)';
    }
  }
  function frame(now){
    if(!root.classList.contains('gx-on')){running=false;return}
    draw((now-t0)/1000);
    requestAnimationFrame(frame);
  }
  function update(){
    var want=loading(), has=root.classList.contains('gx-on');
    if(want&&!has)root.classList.add('gx-on');
    else if(!want&&has)root.classList.remove('gx-on');
    resumeCheck();
    if(want&&!running){
      if(reduced){for(var i=0;i<N;i++){dots[i].style.opacity=1;dots[i].style.transform='translate('+(Math.cos(i*1.2566-1.5708)*RAD).toFixed(1)+'px,'+(Math.sin(i*1.2566-1.5708)*RAD).toFixed(1)+'px)'}return}
      running=true; t0=performance.now(); requestAnimationFrame(frame);
    }
  }
  window.__mflReady=true;
  var mo=new MutationObserver(update);
  mo.observe(body,{attributes:true,attributeFilter:['class'],childList:true});
  var lg=document.getElementById('login');
  if(lg)mo.observe(lg,{attributes:true,attributeFilter:['class']});
  update();
})();
}).call(window); } catch (e) { console.error(e); }


/* ==================== mfa.js ==================== */
try { (function () {
/* Security: two-step sign-in with authenticator apps (Supabase TOTP MFA) + backup codes */
(function(){
  if(window.__mfaLoaded)return;
  window.__mfaLoaded=true;
  var lang=document.getElementById('langWrap');
  if(!lang)return;
  function svg(p,s){return '<svg viewBox="0 0 24 24" width="'+(s||22)+'" height="'+(s||22)+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
  var P={
    shield:'<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    key:'<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3M16 7l3 3M14 9l2 2"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    chev:'<path d="M9 6l6 6-6 6"/>',
    back:'<path d="M15 6l-6 6 6 6"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    copy:'<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'
  };
  var shield=svg(P.shield,22);
  var row=document.createElement('button');
  row.type='button'; row.className='sp-row'; row.innerHTML=shield+'<span>Security</span>';
  (lang.nextElementSibling||lang).after(row);

  var css=document.createElement('style');
  css.textContent='.mfa{position:fixed;inset:0;z-index:2147483001;display:flex;flex-direction:column;background:#000;color:#fff;text-align:left}'
    +'.mfa[hidden]{display:none}'
    +'.mfa button{appearance:none;-webkit-appearance:none;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:none;text-shadow:none;transition:transform .15s ease,opacity .2s ease}'
    +'.mfa button:active{transform:scale(.98)}'
    +'.mfa-head{display:flex;align-items:center;gap:6px;flex:none;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px;border-bottom:1px solid #1f1f1f}'
    +'.mfa-head h2{margin:0;font-size:18px;font-weight:700}'
    +'.mfa-bk{width:42px;height:42px;border-radius:50%;display:grid;place-items:center}'
    /* grid-auto-rows:max-content: every row keeps its full height. Without it the grid squeezed the card (overflow:hidden) and cut the second option in half. */
    +'.mfa-body{flex:1;overflow-y:auto;box-sizing:border-box;width:100%;max-width:520px;margin:0 auto;padding:20px 18px calc(30px + env(safe-area-inset-bottom,0px));display:grid;grid-auto-rows:max-content;gap:16px;align-content:start}'
    +'.mfa-body p{margin:0;font-size:14px;line-height:1.55}'
    +'.mfa-note{opacity:.7}'
    +'.mfa-h{font-size:12px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;opacity:.5;margin:6px 2px -6px}'
    +'.mfa-banner{display:flex;gap:12px;align-items:center;padding:14px 16px;border-radius:16px;background:#111;border:1px solid #262626}'
    +'.mfa-banner.on{background:#0d2016;border-color:#17402a}'
    +'.mfa-banner b{display:block;font-size:15px}.mfa-banner span{display:block;font-size:13px;opacity:.7;margin-top:2px;line-height:1.45}'
    +'.mfa-banner.on svg{color:#4ade80}'
    +'.mfa-card{border:1px solid #262626;border-radius:18px;background:#0c0c0c;overflow:hidden;min-height:min-content}'
    /* .mfa .mfa-item: must beat the site-wide "button" rule (round pill shape, hidden overflow) that was cutting the icons in half */
    +'.mfa .mfa-item{display:flex;align-items:flex-start;gap:14px;width:100%;box-sizing:border-box;padding:16px;border-top:1px solid #1d1d1d;border-radius:0;overflow:visible}'
    +'.mfa-card>.mfa-item:first-child{border-top:0}'
    +'.mfa-ic{width:42px;height:42px;min-width:42px;min-height:42px;box-sizing:border-box;border-radius:12px;background:#1a1a1a;display:grid;place-items:center;flex:none;overflow:visible}'
    +'.mfa .mfa-item>.mfa-ic{flex:0 0 42px;overflow:visible}'
    +'.mfa .mfa-ic svg{display:block;width:26px;height:26px;max-width:none;max-height:none;flex:none;overflow:visible;box-sizing:content-box}'
    +'.mfa-ic.add{background:none;border:1.5px dashed #555}'
    +'.mfa-ic.red{color:#ff6b6b}'
    +'.mfa-tx{flex:1;min-width:0}'
    +'.mfa-tx b{display:block;font-size:16px;font-weight:600;word-break:break-word}'
    +'.mfa-tx>span{display:block;font-size:13px;line-height:1.5;opacity:.65;margin-top:3px}'
    +'.mfa-st{display:inline-block;font-style:normal;font-size:12px;font-weight:600;margin-top:9px;padding:3px 10px;border-radius:99px;background:#1c1c1c;color:#bbb}'
    +'.mfa-st.on{background:#10301f;color:#4ade80}.mfa-st.warn{background:#33250b;color:#fbbf24}'
    +'.mfa-chev{align-self:center;opacity:.4;flex:none}'
    +'.mfa-del{align-self:center;flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#ff6b6b;background:#1d1212}'
    +'.mfa-list{margin:0;padding-left:20px;display:grid;gap:8px;font-size:14px;line-height:1.5;opacity:.8}'
    +'.mfa-pri,.mfa-sec,.mfa-danger{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;border-radius:999px;font-size:16px;font-weight:600;text-align:center}'
    +'.mfa-pri{background:#fff;color:#000}.mfa-pri:disabled{opacity:.55}'
    +'.mfa-sec{border:1px solid #3a3a3a}'
    +'.mfa-danger{background:#ff453a;color:#fff}.mfa-danger:disabled{opacity:.55}'
    +'.mfa-in{width:100%;box-sizing:border-box;height:52px;padding:0 16px;border-radius:14px;border:1px solid #444;background:#111;color:#fff;font:inherit;font-size:16px;outline:none}'
    +'.mfa-in.code{text-align:center;font-size:24px;letter-spacing:.3em}'
    +'.mfa-in:focus{border-color:#4c8dff}.mfa-in.bad{border-color:#ff4d4f}'
    +'.mfa p.err{color:#ff6b6b;min-height:0}'
    +'.mfa-qr{display:grid;justify-items:center;gap:14px;padding:18px;border-radius:18px;background:#0c0c0c;border:1px solid #262626}'
    +'.mfa-qr img{width:200px;height:200px;background:#fff;padding:10px;border-radius:12px;box-sizing:content-box}'
    +'.mfa-qr a{color:#8ab4ff;font-size:14px}'
    +'.mfa-key{display:flex;align-items:center;justify-content:center;gap:10px;max-width:100%}'
    +'.mfa-key code{font-size:14px;word-break:break-all;-webkit-user-select:all;user-select:all}'
    +'.mfa .mfa-copy{width:38px;height:38px;flex:none;display:grid;place-items:center;border-radius:10px;border:1px solid #444;background:#111}'
    +'.mfa .mfa-copy.done{color:#4ade80;border-color:#4ade80}'
    +'.mfa-codes{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}'
    +'.mfa-codes code{padding:12px 4px;text-align:center;border:1px solid #2e2e2e;border-radius:12px;background:#111;font-size:15px;letter-spacing:.08em}'
    +'.mfa-big{display:grid;justify-items:center;gap:6px;padding:26px 16px;border-radius:18px;background:#0c0c0c;border:1px solid #262626;text-align:center}'
    +'.mfa-big strong{font-size:44px;line-height:1}.mfa-big span{font-size:14px;opacity:.65}'
    +'.mfa-done{display:grid;justify-items:center;gap:12px;padding:20px 0 4px;text-align:center}'
    +'.mfa-done .mfa-ic{width:64px;height:64px;border-radius:50%;background:#10301f;color:#4ade80}'
    +'.mfa-done h3{margin:0;font-size:20px}'
    /* code sheet on the login page */
    +'.mfs{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.62);opacity:0;transition:opacity .35s ease}'
    +'.mfs.show{opacity:1}'
    +'.mfs-sheet{position:absolute;left:0;right:0;bottom:0;margin:0 auto;width:100%;max-width:480px;min-height:50vh;min-height:50dvh;max-height:92vh;max-height:92dvh;overflow-y:auto;box-sizing:border-box;'
    +'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px 22px calc(26px + env(safe-area-inset-bottom,0px));'
    +'background:#0b0b0b;color:#fff;text-align:center;border:1px solid #232323;border-bottom:0;border-radius:26px 26px 0 0;transform:translateY(100%);transition:transform .5s cubic-bezier(.22,1,.36,1)}'
    +'.mfs.show .mfs-sheet{transform:none}'
    +'.mfs-grab{position:absolute;top:10px;left:50%;width:44px;height:4px;margin-left:-22px;border-radius:2px;background:#3a3a3a}'
    +'.mfs-ic svg{width:34px;height:34px}'
    +'.mfs h3{margin:0;font-size:20px}'
    +'.mfs p{margin:0;font-size:14px;line-height:1.5;opacity:.7}'
    +'.mfs p.mfs-msg{min-height:20px;opacity:1;color:#ff6b6b}'
    +'.mfs input{width:100%;max-width:340px;height:54px;box-sizing:border-box;padding:0 16px;border-radius:999px;border:1px solid #444;background:#111;color:#fff;text-align:center;font-size:22px;letter-spacing:.3em;outline:none}'
    +'.mfs input.bk{font-size:19px;letter-spacing:.14em}'
    +'.mfs input:focus{border-color:#4c8dff}'
    +'.mfs input.bad{border-color:#ff4d4f}'
    +'.mfs button{appearance:none;-webkit-appearance:none;margin:0;font:inherit;cursor:pointer;box-shadow:none;text-shadow:none;transition:transform .15s ease,opacity .2s ease}'
    +'.mfs button:active{transform:scale(.97)}'
    +'.mfs .mfs-btn{width:100%;max-width:340px;height:52px;border-radius:999px;border:0;background:#fff;color:#000;font-size:16px;font-weight:600}'
    +'.mfs .mfs-btn:disabled{opacity:.6;cursor:default}'
    +'.mfs .mfs-out{background:none;border:0;color:#8a8a8a;font-size:15px;padding:8px 14px}'
    /* Cancel: top right of the code sheet. It closes the sheet and logs out. */
    +'.mfs .mfs-cancel{position:absolute;top:12px;right:10px;z-index:2;width:auto;min-width:0;height:auto;min-height:0;margin:0;background:none;border:0;border-radius:12px;color:#fff;font-size:16px;font-weight:600;padding:10px 14px;opacity:.9}'
    +'.mfs .mfs-cancel:disabled{opacity:.5;cursor:default}';
  document.head.appendChild(css);
  var box=document.createElement('div');
  box.className='mfa'; box.hidden=true;
  box.addEventListener('click',function(e){e.stopPropagation()});
  document.body.appendChild(box);

  function client(){return window.GOYAME_CLIENT()}
  function must(r){if(r.error)throw r.error;return r.data}
  function el(tag,text,cls){var n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
  function icon(cls,path,size){var s=el('span',null,cls);s.innerHTML=svg(path,size||22);return s}
  /* The site-wide loader (blur + chasing dots, from extras.js) while a page of this section loads.
     It only appears if the wait takes more than a moment, so quick pages do not flash. */
  function pageBusy(on){if(window.gxBusy)window.gxBusy('mfa-page',on,on?250:0)}
  /* Stop the browser / keyboard from offering saved phone numbers, names or SMS codes in our boxes.
     (An authenticator code is not an SMS code, so "one-time-code" is not used.) */
  function noFill(i,name){
    i.autocomplete='off';
    i.name=name+'-'+Math.random().toString(36).slice(2,8);
    i.autocapitalize='off'; i.spellcheck=false;
    i.setAttribute('autocorrect','off');
    i.setAttribute('data-lpignore','true');
    i.setAttribute('data-1p-ignore','true');
    i.setAttribute('data-form-type','other');
  }
  /* Google Authenticator logo (the real six-arm mark, full colour): six rounded arms from the centre
     plus the dark-blue triangle. Plain paths only, so it renders completely in every browser. */
  function gaIcon(cls,size){
    var s=el('span',null,cls), z=size||26;
    s.setAttribute('aria-hidden','true');
    s.innerHTML='<svg viewBox="0 0 24 24" width="'+z+'" height="'+z+'" style="display:block;overflow:visible">'
      +'<g fill="none" stroke-width="3.5" stroke-linecap="round">'
      +'<path d="M12 12L2.75 12" stroke="#34A853"/>'
      +'<path d="M12 12L7.37 3.99" stroke="#FBBC04"/>'
      +'<path d="M12 12L21.25 12" stroke="#1A73E8"/>'
      +'<path d="M12 12L16.62 3.99" stroke="#1A73E8"/>'
      +'<path d="M12 12L16.62 20.01" stroke="#EA4335"/>'
      +'<path d="M12 12L7.38 20.01" stroke="#EA4335"/>'
      +'</g><path d="M12 8.75L8.75 13.8H15.25z" fill="#174EA6"/></svg>';
    return s;
  }
  function close(){box.hidden=true;box.innerHTML=''}
  function codeErr(e){
    var m=String((e&&e.message)||'');
    if(/fetch|network|timeout/i.test(m))return 'Could not reach the server. Check your internet and try again.';
    if(/too many|rate/i.test(m))return 'Too many tries. Wait a moment and try again.';
    return 'Wrong code. Please try again.';
  }
  function addErr(e){
    var m=String((e&&e.message)||'')+' '+String((e&&e.code)||'');
    if(/fetch|network|timeout/i.test(m))return 'Could not reach the server. Check your internet and try again.';
    if(/too many|rate|over_request/i.test(m))return 'Too many tries. Wait a moment and try again.';
    return 'Could not start the setup. Please try again.';
  }
  /* The QR picture: encode it properly so no part of the image gets cut off */
  function qrSrc(qr){
    qr=String(qr||'');
    var m=qr.match(/^data:image\/svg\+xml;(?:charset=)?utf-8,([\s\S]*)$/i);
    if(m&&m[1].charAt(0)==='<')return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m[1]);
    if(qr.indexOf('data:')===0)return qr;
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr);
  }
  /* Try the code against every verified authenticator app, so a code from any of your apps works */
  function verifyAny(c,ids,code){
    var k=0, lastErr=null;
    function next(){
      if(k>=ids.length)return Promise.reject(lastErr||new Error('wrong'));
      var id=ids[k++];
      return c.auth.mfa.challengeAndVerify({factorId:id,code:code}).then(must).catch(function(e){
        lastErr=e;
        var m=String((e&&e.message)||''), st=e&&e.status;
        if(st===422||st===404||/invalid totp|verification failed|not found/i.test(m))return next();
        throw e;
      });
    }
    return next();
  }
  function dropFactor(c,id){
    try{c.auth.mfa.unenroll({factorId:id}).then(function(){},function(){})}catch(e){}
  }
  function legacyCopy(t){
    return new Promise(function(res,rej){
      var a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly',''); a.style.cssText='position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(a); a.select();
      try{document.execCommand('copy')?res():rej()}catch(e){rej(e)}
      a.remove();
    });
  }
  function copyText(t){
    if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).catch(function(){return legacyCopy(t)});
    return legacyCopy(t);
  }
  function fdate(s){
    try{return new Date(s).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}catch(e){return ''}
  }

  /* ---- page building blocks ---- */
  function shell(title,back){
    box.innerHTML=''; box.hidden=false;
    var head=el('div',null,'mfa-head'), bk=el('button',null,'mfa-bk');
    bk.type='button'; bk.setAttribute('aria-label','Back'); bk.innerHTML=svg(P.back,24); bk.onclick=back||close;
    head.append(bk,el('h2',title));
    var body=el('div',null,'mfa-body');
    box.append(head,body);
    return body;
  }
  function note(body,text){var p=el('p',text,'mfa-note');body.appendChild(p);return p}
  function heading(body,text){body.appendChild(el('div',text,'mfa-h'))}
  function card(body){var c=el('div',null,'mfa-card');body.appendChild(c);return c}
  function item(c,ico,title,desc,chip,fn,extra){
    var b=el(fn?'button':'div',null,'mfa-item');
    if(fn){b.type='button';b.onclick=fn}
    var t=el('div',null,'mfa-tx'); t.appendChild(el('b',title));
    if(desc)t.appendChild(el('span',desc));
    if(chip)t.appendChild(el('em',chip.text,'mfa-st'+(chip.cls?' '+chip.cls:'')));
    b.append(ico,t);
    if(extra)b.appendChild(extra);
    else if(fn){var ch=el('span',null,'mfa-chev');ch.innerHTML=svg(P.chev,20);b.appendChild(ch)}
    c.appendChild(b); return b;
  }
  function pri(body,text,fn,cls){var b=el('button',text,cls||'mfa-pri');b.type='button';b.onclick=fn;body.appendChild(b);return b}
  function fail(e){
    var body=shell('Something went wrong',function(){security()});
    note(body,(e&&e.message)||'Please try again.');
    pri(body,'Back',function(){security()},'mfa-sec');
  }
  function codeForm(body,label,factorId,done){
    var i=el('input',null,'mfa-in code'); i.type='text'; i.inputMode='numeric'; i.maxLength=6; i.placeholder='000000'; i.setAttribute('aria-label','6-digit code'); noFill(i,'otp-add');
    var msg=el('p',null,'err'); body.append(i,msg);
    function bad(t){i.classList.add('bad');msg.textContent=t}
    function clear(){i.classList.remove('bad');msg.textContent=''}
    i.addEventListener('input',function(){i.value=i.value.replace(/\D/g,'');clear()});
    var b=pri(body,label,function(){
      if(!/^\d{6}$/.test(i.value.trim())){bad('Enter the 6-digit code.');return}
      b.disabled=true; clear(); msg.textContent='Checking…'; msg.style.color='#aaa';
      client().then(function(c){return c.auth.mfa.challengeAndVerify({factorId:factorId,code:i.value.trim()}).then(must).then(function(){return done(c)})})
        .catch(function(e){b.disabled=false;msg.style.color='';bad(codeErr(e))});
    });
    i.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();if(!b.disabled)b.click()}});
  }
  function factors(c){return c.auth.mfa.listFactors().then(must)}
  function load(c){
    return factors(c).then(function(f){
      var list=(f.totp||[]).filter(function(x){return x.status==='verified'});
      if(!list.length)return {list:list,n:0};
      return c.rpc('goyame_backup_status').then(function(r){return {list:list,n:r.error?0:(Number(r.data)||0)}});
    });
  }

  /* ===== Settings > Security (main page) ===== */
  function security(){
    var body=shell('Security',close);
    pageBusy(true);
    client().then(function(c){return load(c)}).then(function(s){
      var on=s.list.length>0;
      body.innerHTML='';
      var bn=el('div',null,'mfa-banner'+(on?' on':''));
      var bt=el('div'); bt.append(el('b',on?'Two-step sign-in is on':'Two-step sign-in is off'),
        el('span',on?'When you sign in, we also ask for a code from your phone.':'Right now your account is protected only by your Google or GitHub sign-in.'));
      bn.append(icon('',P.shield,28),bt); body.appendChild(bn);
      note(body,'Two-step sign-in adds a second check. Even if someone gets into your Google or GitHub account, they still cannot open your chats without the code from your phone.');
      heading(body,'Ways to protect your account');
      var c=card(body);
      item(c,gaIcon('mfa-ic'),'Authenticator app','Use a code from an app like Google Authenticator or Microsoft Authenticator. The code changes every 30 seconds.',
        on?{text:s.list.length+(s.list.length===1?' app':' apps')+' set up',cls:'on'}:{text:'Off'},authPage);
      item(c,icon('mfa-ic',P.key),'Backup codes','Single-use codes for when you lose your phone or cannot open your app.',
        !on?{text:'Needs an authenticator app'}:s.n>0?{text:s.n+(s.n===1?' code':' codes')+' left',cls:s.n<=2?'warn':'on'}:{text:'Not created yet',cls:'warn'},backupPage);
      heading(body,'Tips');
      var ul=el('ul',null,'mfa-list');
      ['Create your backup codes and keep them somewhere safe, like a note on paper.','Add more than one authenticator, so you can still sign in if you lose a phone.','Never share a code with anyone. We will never ask for it.'].forEach(function(t){ul.appendChild(el('li',t))});
      body.appendChild(ul);
    }).catch(fail).then(function(){pageBusy(false)});
  }

  /* ===== Authenticator apps: list, add (+), delete ===== */
  function authPage(){
    var body=shell('Authenticator app',security);
    pageBusy(true);
    client().then(function(c){return load(c).then(function(s){
      body.innerHTML='';
      note(body,'An authenticator app makes a new 6-digit code every 30 seconds. You enter it when you sign in. You can add several apps or phones.');
      heading(body,s.list.length?'Your authenticator apps ('+s.list.length+')':'Your authenticator apps');
      var cd=card(body);
      if(!s.list.length)item(cd,gaIcon('mfa-ic'),'No authenticator app yet','Add one to turn on two-step sign-in.');
      s.list.forEach(function(f){
        var del=el('button',null,'mfa-del'); del.type='button'; del.setAttribute('aria-label','Delete'); del.innerHTML=svg(P.trash,20);
        del.onclick=function(){removePage(f,s.list.length===1)};
        item(cd,gaIcon('mfa-ic'),f.friendly_name||'Authenticator app','Added '+fdate(f.created_at),{text:'Active',cls:'on'},null,del);
      });
      var add=item(cd,icon('mfa-ic add',P.plus),'Add authenticator app','Set up another phone or app.',null,function(){addPage(c,s.list)});
      add.setAttribute('aria-label','Add authenticator app');
    })}).catch(fail).then(function(){pageBusy(false)});
  }

  function addPage(c,list){
    var body=shell('Add authenticator app',authPage);
    note(body,'Step 1. Install an authenticator app on your phone, for example Google Authenticator, Microsoft Authenticator or Authy.');
    note(body,'Step 2. Give this app a name, so you can tell your devices apart later. You can leave it empty.');
    /* No "phone" or "name" wording in this box: it made the browser offer saved phone numbers */
    var i=el('input',null,'mfa-in'); i.type='text'; i.maxLength=30; i.placeholder='Example: Galaxy app'; i.setAttribute('aria-label','App label'); noFill(i,'app-label');
    var msg=el('p',null,'err'); body.append(i,msg);
    i.addEventListener('input',function(){i.classList.remove('bad');msg.textContent=''});
    function used(n){return list.some(function(x){return (x.friendly_name||'').toLowerCase()===n.toLowerCase()})}
    function defaultName(){var n=list.length+1;while(used('Authenticator '+n))n++;return 'Authenticator '+n}
    function enroll(name,retry){
      return c.auth.mfa.enroll({factorType:'totp',friendlyName:name}).then(must).catch(function(e){
        var t=String((e&&e.message)||'')+' '+String((e&&e.code)||'');
        if(retry&&/friendly name|already exists|name_conflict/i.test(t))return enroll(name+' '+(10+Math.floor(Math.random()*90)),false);
        throw e;
      });
    }
    var b=pri(body,'Continue',function(){
      var typed=i.value.trim();
      if(typed&&used(typed)){i.classList.add('bad');msg.textContent='You already have an app with this name.';return}
      var name=typed||defaultName();
      b.disabled=true; msg.textContent='';
      /* clear any half-finished setup first; a failure here must never stop the new setup */
      factors(c).then(function(f){
        var old=(f.all||[]).filter(function(x){return x.factor_type==='totp'&&x.status!=='verified'});
        return Promise.all(old.map(function(x){return c.auth.mfa.unenroll({factorId:x.id}).then(function(){},function(){})}));
      }).then(null,function(){}).then(function(){return enroll(name,true)}).then(function(d){
        scanPage(c,d,list.length===0);
      }).catch(function(e){b.disabled=false;msg.textContent=addErr(e)});
    });
    i.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();if(!b.disabled)b.click()}});
    pri(body,'Cancel',authPage,'mfa-sec');
  }

  function scanPage(c,d,first){
    var body=shell('Add authenticator app',function(){dropFactor(c,d.id);authPage()});
    note(body,'Step 3. In your app, add a new account and scan this QR code.');
    var q=el('div',null,'mfa-qr');
    var img=el('img'), qr=d.totp.qr_code; img.alt='QR code';
    img.src=qrSrc(qr);
    var a=el('a','On this phone? Open in your authenticator app'); a.href=d.totp.uri;
    var key=el('div',null,'mfa-key'), kc=el('code',d.totp.secret), cb=el('button',null,'mfa-copy');
    cb.type='button'; cb.setAttribute('aria-label','Copy key'); cb.innerHTML=svg(P.copy,18);
    cb.onclick=function(){
      copyText(d.totp.secret).then(function(){
        cb.innerHTML=svg(P.check,18); cb.classList.add('done');
        setTimeout(function(){cb.innerHTML=svg(P.copy,18);cb.classList.remove('done')},1600);
      }).catch(function(){});
    };
    key.append(kc,cb);
    q.append(img,a,el('p','Cannot scan? Type this key into your app instead:','mfa-note'),key);
    body.appendChild(q);
    note(body,'Step 4. Type the 6-digit code your app shows.');
    codeForm(body,'Verify and add',d.id,function(){addedPage(c,first)});
    pri(body,'Cancel',function(){dropFactor(c,d.id);authPage()},'mfa-sec');
  }

  function addedPage(c,first){
    var body=shell('Authenticator added',security);
    var dn=el('div',null,'mfa-done'); dn.append(icon('mfa-ic',P.check,32),el('h3','Authenticator added'),
      el('p',first?'Two-step sign-in is now on. Next, create your backup codes in case you lose your phone.':'This app can now be used to sign in.','mfa-note'));
    body.appendChild(dn);
    if(first)pri(body,'Create backup codes',function(){codesPage(c)});
    pri(body,first?'Maybe later':'Done',security,first?'mfa-sec':'mfa-pri');
  }

  function removePage(f,last){
    var body=shell('Delete authenticator',authPage);
    var cd=card(body);
    item(cd,icon('mfa-ic red',P.trash),f.friendly_name||'Authenticator app','Added '+fdate(f.created_at));
    note(body,last
      ?'This is your only authenticator app. If you delete it, two-step sign-in will be turned off, and your backup codes will stop working.'
      :'This app will no longer work for signing in. Your other apps will keep working.');
    var b=pri(body,'Delete',function(){
      b.disabled=true;
      client().then(function(c){return c.auth.mfa.unenroll({factorId:f.id}).then(must)}).then(function(){last?security():authPage()})
        .catch(function(e){b.disabled=false;fail(e)});
    },'mfa-danger');
    pri(body,'Cancel',authPage,'mfa-sec');
  }

  /* ===== Backup codes ===== */
  function backupPage(){
    var body=shell('Backup codes',security);
    pageBusy(true);
    client().then(function(c){return load(c).then(function(s){
      body.innerHTML='';
      if(!s.list.length){
        note(body,'Backup codes work together with an authenticator app. Set up an authenticator app first, then come back here.');
        pri(body,'Set up authenticator app',authPage);
        return;
      }
      note(body,'If you lose your phone or cannot open your authenticator app, you can sign in with a backup code instead.');
      var big=el('div',null,'mfa-big');
      big.append(el('strong',String(s.n)),el('span',s.n===1?'backup code left':(s.n>0?'backup codes left':'No backup codes yet')));
      body.appendChild(big);
      if(s.n>0&&s.n<=2)note(body,'You are running low. Make new codes soon.');
      heading(body,'How it works');
      var ul=el('ul',null,'mfa-list');
      ['Each code works only once.','Use one on the sign-in screen where it asks for your code, and tap "Use a backup code".','Signing in with a backup code turns your authenticator app off, so you need to set it up again.','Making new codes cancels all the old ones.'].forEach(function(t){ul.appendChild(el('li',t))});
      body.appendChild(ul);
      pri(body,s.n>0?'Make new codes':'Create backup codes',function(){codesPage(c)});
    })}).catch(fail).then(function(){pageBusy(false)});
  }
  function codesPage(c){
    var body=shell('Backup codes',security);
    pageBusy(true);
    c.rpc('goyame_backup_generate').then(must).then(function(list){
      list=list||[];
      body.innerHTML='';
      note(body,'Save these codes now. They are shown only once. Write them down or copy them, and keep them somewhere safe. Any older codes no longer work.');
      var g=el('div',null,'mfa-codes');
      list.forEach(function(x){g.appendChild(el('code',x))});
      body.appendChild(g);
      var cp=pri(body,'Copy all codes',function(){
        copyText(list.join('\n')).then(function(){
          cp.textContent='Copied';
          setTimeout(function(){cp.textContent='Copy all codes'},1600);
        }).catch(function(){});
      },'mfa-sec');
      pri(body,'Done',security);
    }).catch(fail).then(function(){pageBusy(false)});
  }

  row.addEventListener('click',function(e){e.stopPropagation();security()});

  /* ===== Ask for the code on the login page (half-height sheet rising from the bottom) =====
     index.html hides the whole app while signed in until body gets the class "mfa-ok".
     That class is added only after we know no code is needed, or the code was right.
     If the check keeps failing, the app is NOT shown: the person is sent back to login. */
  var passed=false, checking=false, sheetOpen=false, tries=0, sheet=null;
  function inApp(){return document.body.classList.contains('in-app')}
  function ok(){
    if(!document.body.classList.contains('mfa-ok'))document.body.classList.add('mfa-ok');
    try{
      if(sessionStorage.getItem('mfa_recovered')){
        sessionStorage.removeItem('mfa_recovered');
        setTimeout(function(){if(window.showToast)window.showToast('Backup code used','The authenticator is off. Turn it on again in Settings, Security.','inf')},700);
      }
    }catch(e){}
  }
  function lock(){if(document.body.classList.contains('mfa-ok'))document.body.classList.remove('mfa-ok')}

  /* No network needed: level and verified factors come from the saved session.
     Returns every verified authenticator, so a code from any of them is accepted. */
  function needCode(){
    return client().then(function(c){
      return c.auth.mfa.getAuthenticatorAssuranceLevel().then(must).then(function(l){
        if(l.nextLevel!=='aal2'||l.currentLevel==='aal2')return null;
        return c.auth.getSession().then(must).then(function(d){
          var u=d&&d.session&&d.session.user;
          var ids=((u&&u.factors)||[]).filter(function(x){return x.factor_type==='totp'&&x.status==='verified'}).map(function(x){return x.id});
          if(ids.length)return {c:c,ids:ids};
          return factors(c).then(function(f){
            var ids2=(f.totp||[]).map(function(x){return x.id});
            if(!ids2.length)throw new Error('no factor');
            return {c:c,ids:ids2};
          });
        });
      });
    });
  }

  function closeSheet(){
    sheetOpen=false; passed=false;
    var s=sheet; sheet=null;
    if(!s)return;
    s.classList.remove('show');
    setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s)},450);
  }

  function buildSheet(c,ids){
    var wrap=el('div',null,'mfs'), sh=el('div',null,'mfs-sheet'), ic=el('div',null,'mfs-ic');
    sh.setAttribute('role','dialog'); sh.setAttribute('aria-modal','true'); sh.setAttribute('aria-label','Enter your code');
    ic.innerHTML=shield;
    var h=el('h3','Enter your code'), pp=el('p','Open your authenticator app and type the 6-digit code.');
    var i=el('input'); i.type='text'; i.inputMode='numeric'; i.maxLength=6; i.placeholder='000000'; i.setAttribute('aria-label','6-digit code'); noFill(i,'otp-login');
    var msg=el('p',null,'mfs-msg'); msg.setAttribute('role','alert');
    var b=el('button','Verify','mfs-btn'); b.type='button';
    var alt=el('button','Use a backup code','mfs-out'); alt.type='button';
    var cancel=el('button','Cancel','mfs-cancel'); cancel.type='button'; cancel.setAttribute('aria-label','Cancel');
    sh.append(el('i',null,'mfs-grab'),cancel,ic,h,pp,i,msg,b,alt);
    wrap.appendChild(sh);
    wrap.addEventListener('click',function(e){e.stopPropagation()});

    var backup=false;
    function bad(t){i.classList.add('bad');i.setAttribute('aria-invalid','true');msg.textContent=t}
    function clear(){i.classList.remove('bad');i.removeAttribute('aria-invalid');msg.textContent=''}
    function mode(on){
      backup=on; clear(); i.value='';
      h.textContent=on?'Enter a backup code':'Enter your code';
      pp.textContent=on
        ?'Type one of the backup codes you saved. It works once, and it turns the authenticator off so you can set it up again.'
        :'Open your authenticator app and type the 6-digit code.';
      i.maxLength=on?11:6; i.placeholder=on?'XXXXX-XXXXX':'000000';
      i.inputMode=on?'text':'numeric';
      i.setAttribute('aria-label',on?'Backup code':'6-digit code');
      i.classList.toggle('bk',on);
      alt.textContent=on?'Use authenticator code':'Use a backup code';
      try{i.focus()}catch(e){}
    }
    alt.addEventListener('click',function(){mode(!backup)});
    i.addEventListener('input',function(){
      i.value=backup?i.value.toUpperCase().replace(/[^A-Z0-9-]/g,''):i.value.replace(/\D/g,'');
      clear();
    });
    function submitCode(){
      var v=i.value.trim();
      if(!/^\d{6}$/.test(v)){bad('Enter the 6-digit code.');return}
      b.disabled=true; b.textContent='Checking…'; clear();
      verifyAny(c,ids,v).then(function(){
        b.textContent='Verified';
        /* make sure the new (verified) session is saved before the page reloads */
        return c.auth.getSession().then(null,function(){});
      }).then(function(){
        setTimeout(function(){location.reload()},250);
      },function(e){
        b.disabled=false; b.textContent='Verify';
        bad(codeErr(e)); i.select();
      });
    }
    function submitBackup(){
      var v=i.value.replace(/[^A-Z0-9]/g,'');
      if(v.length!==10){bad('Enter the 10-character backup code.');return}
      b.disabled=true; b.textContent='Checking…'; clear();
      c.rpc('goyame_backup_use',{p_code:v}).then(must).then(function(good){
        if(!good){
          b.disabled=false; b.textContent='Verify';
          bad('Wrong backup code. Please try again.'); i.select();
          return;
        }
        b.textContent='Verified';
        try{sessionStorage.setItem('mfa_recovered','1')}catch(e){}
        /* the authenticator was removed on the server: refresh the session, then open the app */
        return c.auth.refreshSession().then(function(){location.reload()},function(){location.reload()});
      }).catch(function(e){
        b.disabled=false; b.textContent='Verify';
        var m=String((e&&e.message)||'');
        bad(/too many/i.test(m)?'Too many tries. Wait 15 minutes and try again.'
          :/fetch|network|timeout/i.test(m)?'Could not reach the server. Check your internet and try again.'
          :'Wrong backup code. Please try again.');
      });
    }
    function submit(){
      if(b.disabled)return;
      if(backup)submitBackup(); else submitCode();
    }
    b.addEventListener('click',submit);
    i.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();submit()}});
    /* Cancel (top right): the box slides down and you are logged out.
       The notice says the login failed and why (not "Logged Out"). */
    cancel.addEventListener('click',function(){
      if(cancel.disabled)return;
      cancel.disabled=true;
      closeSheet();
      function notice(){
        if(window.showToast)window.showToast('Login Failed','Two-step verification was not completed, so you were not signed in. Sign in again and enter the code from your authenticator app.','err');
      }
      if(window.logout){Promise.resolve(window.logout()).then(notice,notice)}else notice();
    });

    document.body.appendChild(wrap);
    void wrap.offsetWidth;
    requestAnimationFrame(function(){wrap.classList.add('show')});
    setTimeout(function(){try{i.focus()}catch(e){}},520);
    return wrap;
  }

  function askCode(c,ids){
    sheetOpen=true;
    if(window.__showPage)window.__showPage('login');   /* stay on the login page, never open home */
    sheet=buildSheet(c,ids);
  }

  function watch(){
    if(!inApp()){
      if(!sheetOpen){passed=false;tries=0;lock()}
      return;
    }
    if(passed){ok();return}
    if(checking||sheetOpen||!window.GOYAME_CLIENT)return;
    checking=true;
    needCode().then(function(n){
      checking=false; tries=0;
      if(!inApp())return;
      if(!n){passed=true;ok();return}
      askCode(n.c,n.ids);
    }).catch(function(){
      checking=false; tries++;
      if(tries>=4){
        /* could not confirm: do not show the app, go back to login */
        tries=0; passed=false;
        if(window.logout)window.logout();
        return;
      }
      setTimeout(watch,800);
    });
  }

  /* Early check: the code question is asked from the saved session on its own, at the same time as
     the normal sign-in check (access, owner, blocked) runs. So the person goes straight to the code box
     and does not wait on the loading screen first. Both checks are separate requests and do not disturb each other. */
  function hasSaved(){
    try{
      if(/[?#&](code|access_token)=/.test(location.search+location.hash))return true;
      return Object.keys(localStorage).some(function(k){return /^sb-.*-auth-token$/.test(k)});
    }catch(e){return false}
  }
  function early(){
    if(inApp()||sheetOpen||checking||!hasSaved()||!window.GOYAME_CLIENT)return;
    checking=true;
    needCode().then(function(n){
      checking=false;
      if(n&&!sheetOpen&&!inApp())askCode(n.c,n.ids);
    }).catch(function(){checking=false});
  }
  /* if the normal check finds the sign-in invalid (blocked, removed, signed out), the code box goes away */
  client().then(function(c){c.auth.onAuthStateChange(function(ev){if(ev==='SIGNED_OUT')closeSheet()})}).catch(function(){});

  new MutationObserver(watch).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('galaxy:logout',closeSheet);
  early();
  watch();
})();
}).call(window); } catch (e) { console.error(e); }
