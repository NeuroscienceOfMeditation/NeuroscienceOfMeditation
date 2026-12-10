/* ==========================================================================
   swara-toast.js — "Someone near Pune checked their swara · 12 min ago"

   Two small jobs, on the Mind Your Breath and Courses & Books pages:
   1. When a visitor finishes a check (the 'svara:assessed' event from
      svara-ui.js, which fires for Sadhu ji's chat and the full tool alike),
      log one anonymous row: the side, the nearest city they picked from the
      page's own list (never exact coordinates), and the time.
   2. Show the latest real checks, and course or book orders that were
      entered by hand after payment (with the buyer's okay), as a quiet note
      in the corner, one at a time. If there is nothing recent, nothing is
      shown. Nothing here is ever made up.

   Tables and read function: supabase-swara-checks.sql.
   ========================================================================== */
(function () {
  'use strict';
  var DB = { url: 'https://neinmntlyiszfmkeeyoo.supabase.co', key: 'sb_publishable_xqK97lVzGEzvTEItzC9REQ_QIp9U-Nl' };
  var OWN_KEY = 'nom.swara.toast.own';       // when this browser last logged, so we don't show you your own check
  var OFF_KEY = 'nom.swara.toast.off';       // closed for this visit
  var FIRST_DELAY = 9000, SHOW_FOR = 7000, GAP = 22000, MAX_SHOWN = 4;
  var SIDES = {
    ida: { line: 'Left nostril flowing', name: 'Ida', colour: '#2E7FA8' },
    pingala: { line: 'Right nostril flowing', name: 'Pingala', colour: '#E4744F' },
    sushumna: { line: 'Both nostrils flowing', name: 'Sushumna', colour: '#C6A15B' }
  };
  var KINDS = {
    course: { line: 'Joined a course', colour: '#C2611F', verb: 'joined' },
    book: { line: 'Ordered a book', colour: '#1B4332', verb: 'ordered' }
  };
  var dnt = navigator.doNotTrack === '1' || window.doNotTrack === '1';
  function get(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function set(store, k, v) { try { store.setItem(k, v); } catch (e) {} }
  function post(path, body) {
    return fetch(DB.url + path, {
      method: 'POST', keepalive: true,
      headers: { apikey: DB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(body)
    });
  }

  /* ---------- 1. log a finished check ---------- */
  window.addEventListener('svara:assessed', function (e) {
    var r = e.detail, side = r && r.observedSvara && r.observedSvara.key;
    if (!SIDES[side] || dnt) return;
    var last = +get(localStorage, OWN_KEY) || 0;
    if (Date.now() - last < 10 * 60 * 1000) return;   // one row per browser per 10 minutes
    var sel = document.querySelector('#svara [data-f-city]');
    var city = sel && sel.value && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : null;
    set(localStorage, OWN_KEY, String(Date.now()));
    try { post('/rest/v1/swara_checks', { side: side, city: city }).catch(function () {}); } catch (err) {}
  });

  /* ---------- 2. show recent checks ---------- */
  if (get(sessionStorage, OFF_KEY)) return;

  function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60);
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    var d = Math.round(h / 24);
    return d === 1 ? 'yesterday' : d + ' days ago';
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var el, timer, items = [], shown = 0, stopped = false;
  function build() {
    el = document.createElement('aside');
    el.className = 'swt';
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-label', 'Recent activity on this site');
    el.innerHTML = '<span class="swt-dot" aria-hidden="true"></span>' +
      '<div class="swt-body"><p class="swt-who"></p><p class="swt-side"></p><p class="swt-when"></p></div>' +
      '<button type="button" class="swt-x" aria-label="Hide these notes">×</button>';
    el.querySelector('.swt-x').addEventListener('click', function () {
      stopped = true; clearTimeout(timer); el.classList.remove('is-on');
      set(sessionStorage, OFF_KEY, '1');
    });
    document.body.appendChild(el);
  }
  function next() {
    if (stopped || shown >= MAX_SHOWN || !items.length) return;
    // Wait while the full-screen practice is open or the tab is hidden.
    if (document.hidden || document.querySelector('.spv.is-open, [data-practice-view]:not([hidden])')) { timer = setTimeout(next, 5000); return; }
    var c = items.shift(), who = c.city ? 'Someone near ' + c.city : 'Someone';
    if (!el) build();
    if (c.kind === 'swara') {
      var s = SIDES[c.side];
      el.style.setProperty('--swt-c', s.colour);
      el.querySelector('.swt-who').textContent = who + ' checked their swara';
      el.querySelector('.swt-side').innerHTML = esc(s.line) + ' <span>· ' + esc(s.name) + '</span>';
    } else {
      var k = KINDS[c.kind];
      el.style.setProperty('--swt-c', k.colour);
      el.querySelector('.swt-who').textContent = who + ' ' + k.verb;
      el.querySelector('.swt-side').textContent = c.item;
    }
    el.querySelector('.swt-when').textContent = ago(new Date(c.at).getTime());
    el.classList.add('is-on'); shown++;
    timer = setTimeout(function () {
      el.classList.remove('is-on');
      timer = setTimeout(next, GAP);
    }, SHOW_FOR);
  }

  setTimeout(function () {
    try {
      fetch(DB.url + '/rest/v1/rpc/recent_site_activity', {
        method: 'POST', headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: '{}'
      }).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
        var own = +get(localStorage, OWN_KEY) || 0;
        items = (Array.isArray(rows) ? rows : []).filter(function (c) {
          if (!c || !c.at) return false;
          if (c.kind === 'swara') return SIDES[c.side] && Math.abs(new Date(c.at).getTime() - own) > 90 * 1000;
          return KINDS[c.kind] && c.item;
        });
        next();
      }).catch(function () {});
    } catch (e) {}
  }, FIRST_DELAY);
}());
