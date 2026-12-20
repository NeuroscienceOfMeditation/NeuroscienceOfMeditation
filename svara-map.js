/* ============================================================================
   svara-map.js
   Swami Neurananda's evidence map, in "What the evidence says" on swar-yoga.html.
   A small radial map: the breath at the centre, three topics around it, and one
   dot per claim, coloured by its grade. Tapping a dot opens a four-part brief.
   Data: window.SADHU_JOURNEY.evidence and .evidence_map (_data/sadhu_journey.yml).
   ============================================================================ */
(function () {
  'use strict';
  var root = document.querySelector('[data-svara-map]');
  var J = window.SADHU_JOURNEY || {};
  var EV = J.evidence || {}, M = J.evidence_map || {};
  if (!root || !M.topics) return;

  var GRADE = { E: 'Established', S: 'Suggestive', X: 'Speculative', C: 'Contradicted', T: 'Tradition' };
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* topics sit at fixed angles; claims fan out beyond them */
  var TOPIC_ANGLE = { body: -150, practice: -20, tradition: 100 };
  var topicKeys = Object.keys(M.topics);
  var claims = Object.keys(EV).filter(function (k) { return EV[k].topic && EV[k].title; });

  var svg = el('svg', { class: 'svm-svg', role: 'group', 'aria-label': 'Evidence map: the breath, three topics and the claims in each' });
  var nodeByKey = {}, linesByKey = {}, CX, CY;
  function polar(r, deg) { var a = deg * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }

  /* split a label into lines of about n characters */
  function wrap(t, n) {
    var out = [], line = '';
    String(t).split(' ').forEach(function (w) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
    if (line) out.push(line);
    return out;
  }

  /* narrow screens get a tighter map without claim labels; the list below names them */
  function build(narrow) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = narrow ? 420 : 860, H = narrow ? 400 : 480, RT = narrow ? 82 : 120, RC = narrow ? 158 : 205;
    CX = W / 2; CY = narrow ? 196 : 236;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.classList.toggle('svm-narrow', narrow);
    var gLines = el('g', { class: 'svm-lines' }, svg), gNodes = el('g', {}, svg);

    /* centre: the breath, swelling at six breaths a minute */
    var centre = el('g', { class: 'svm-centre' + (reduce ? '' : ' svm-breathe') }, gNodes);
    el('circle', { cx: CX, cy: CY, r: 50, class: 'svm-c-halo' }, centre);
    el('circle', { cx: CX, cy: CY, r: 40, class: 'svm-c-core' }, centre);
    el('text', { x: CX, y: CY + 6, 'text-anchor': 'middle', class: 'svm-c-t' }, centre).textContent = 'Svara';

    topicKeys.forEach(function (t) {
      var ang = TOPIC_ANGLE[t] != null ? TOPIC_ANGLE[t] : 0, tp = polar(RT, ang);
      el('line', { x1: CX, y1: CY, x2: tp[0], y2: tp[1], class: 'svm-l svm-l-t' }, gLines);
      var tg = el('g', { class: 'svm-topic' }, gNodes);
      el('circle', { cx: tp[0], cy: tp[1], r: 9, class: 'svm-t-dot' }, tg);
      var below = ang > 0 && ang < 180;
      var lab = el('text', { x: tp[0], y: tp[1] + (below ? 27 : -17), 'text-anchor': 'middle', class: 'svm-t-t' }, tg);
      lab.textContent = M.topics[t];

      var mine = claims.filter(function (k) { return EV[k].topic === t; });
      var spread = narrow ? 40 : 34, start = ang - spread * (mine.length - 1) / 2;
      mine.forEach(function (k, i) {
        var a = start + spread * i, p = polar(RC, a), g = String(EV[k].grade || 'X');
        linesByKey[k] = el('line', { x1: tp[0], y1: tp[1], x2: p[0], y2: p[1], class: 'svm-l' }, gLines);
        var n = el('g', { class: 'svm-n svm-g-' + g, tabindex: '0', role: 'button', 'data-key': k, 'aria-label': EV[k].title + ', ' + (GRADE[g] || g) }, gNodes);
        el('circle', { cx: p[0], cy: p[1], r: 22, class: 'svm-n-ring' }, n);
        el('circle', { cx: p[0], cy: p[1], r: 16, class: 'svm-n-dot' }, n);
        el('text', { x: p[0], y: p[1] + 4.5, 'text-anchor': 'middle', class: 'svm-n-g' }, n).textContent = g;
        if (!narrow) {
          var right = p[0] >= CX, lines = wrap(EV[k].title, 20);
          var tt = el('text', { x: p[0] + (right ? 28 : -28), y: p[1] + 5 - (lines.length - 1) * 9.5, 'text-anchor': right ? 'start' : 'end', class: 'svm-n-t' }, n);
          lines.forEach(function (l, j) { var ts = el('tspan', { x: p[0] + (right ? 28 : -28), dy: j ? 19 : 0 }, tt); ts.textContent = l; });
        }
        n.addEventListener('click', function () { open(k, true); });
        n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(k, true); } });
        nodeByKey[k] = n;
      });
    });
  }
  var mq = matchMedia('(max-width: 860px)');
  build(mq.matches);
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { build(mq.matches); open(current && panel.querySelector('[data-back]') ? current : null); });

  var panel = document.createElement('div');
  panel.className = 'svm-panel';
  panel.setAttribute('aria-live', 'polite');

  function startHTML() {
    var counts = {};
    claims.forEach(function (k) { var g = EV[k].grade; counts[g] = (counts[g] || 0) + 1; });
    return '<p class="svm-kicker">Start with a question</p>' +
      '<div class="svm-qs">' + (M.questions || []).map(function (q) {
        return EV[q.key] ? '<button type="button" class="svm-q" data-q="' + esc(q.key) + '">' + esc(q.q) + ' <span>›</span></button>' : '';
      }).join('') + '</div>' +
      '<p class="svm-kicker">All claims</p>' + topicKeys.map(function (t) {
        var mine = claims.filter(function (k) { return EV[k].topic === t; });
        return mine.length ? '<div class="svm-list"><b>' + esc(M.topics[t]) + '</b>' + mine.map(function (k) {
          var g = String(EV[k].grade || 'X');
          return '<button type="button" class="svm-li svm-g-' + g + '" data-q="' + esc(k) + '"><i>' + g + '</i>' + esc(EV[k].title) + '</button>';
        }).join('') + '</div>' : '';
      }).join('') +
      '<p class="svm-key">' + ['E', 'S', 'C', 'T'].filter(function (g) { return counts[g]; }).map(function (g) {
        return '<span class="svm-g-' + g + '"><i>' + g + '</i>' + GRADE[g] + ' · ' + counts[g] + '</span>';
      }).join('') + '</p>';
  }

  function briefHTML(k) {
    var c = EV[k], g = String(c.grade || 'X');
    function row(h, t, cls) { return t ? '<div class="svm-row' + (cls ? ' ' + cls : '') + '"><b>' + h + '</b><p>' + esc(t) + '</p></div>' : ''; }
    return '<button type="button" class="svm-back" data-back>← All questions</button>' +
      '<p class="svm-pill svm-g-' + g + '"><i>' + g + '</i>' + esc(GRADE[g] || g) + '</p>' +
      '<h4 class="svm-h">' + esc(c.title) + '</h4>' +
      row('What was studied', c.studied) + row('What was found', c.found) +
      row('What to keep in mind', c.consider) + row('Why it matters for your practice', c.matters, 'svm-why') +
      ((c.refs || []).length ? '<p class="svm-refs">' + c.refs.map(function (r) {
        return '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.label) + ' ↗</a>';
      }).join('') + '</p>' : '');
  }

  function bind() {
    panel.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { open(b.dataset.q, true); }); });
    var back = panel.querySelector('[data-back]');
    if (back) back.addEventListener('click', function () { open(null); var f = nodeByKey[current]; current = null; if (f) f.focus(); });
  }

  var current = null;
  function open(k, fromUser) {
    Object.keys(nodeByKey).forEach(function (x) {
      nodeByKey[x].classList.toggle('on', x === k);
      linesByKey[x].classList.toggle('on', x === k);
      nodeByKey[x].setAttribute('aria-pressed', String(x === k));
    });
    svg.classList.toggle('has-sel', !!k);
    if (k) current = k;
    panel.innerHTML = k ? briefHTML(k) : startHTML();
    bind();
    if (k && fromUser && innerWidth < 860) panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }

  root.innerHTML = '<p class="svm-eyebrow">' + esc(M.title || '') + '</p>' + (M.lede ? '<p class="svm-lede">' + esc(M.lede) + '</p>' : '');
  var grid = document.createElement('div');
  grid.className = 'svm-grid';
  var wrap = document.createElement('div');
  wrap.className = 'svm-map';
  wrap.appendChild(svg);
  grid.appendChild(wrap);
  grid.appendChild(panel);
  root.appendChild(grid);
  open(null);
})();
