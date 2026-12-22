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

  var topicKeys = Object.keys(M.topics);
  var claims = Object.keys(EV).filter(function (k) { return EV[k].topic && EV[k].title && M.topics[EV[k].topic]; });
  var TOPIC_COL = ['#5B7D93', '#7B5EA7', '#9A6B4F', '#5E8A78', '#8C5A7A'];

  var svg = el('svg', { class: 'svm-svg', role: 'group', 'aria-label': 'Evidence map: the breath at the centre, topics around it, and a dot for each claim' });
  var nodeByKey = {}, linesByKey = {}, CX, CY, tipG, tipBg, tipT;
  function polar(r, deg, x, y) { var a = deg * Math.PI / 180; return [(x == null ? CX : x) + r * Math.cos(a), (y == null ? CY : y) + r * Math.sin(a)]; }

  function showTip(k) {
    if (!k) { tipG.setAttribute('visibility', 'hidden'); return; }
    var n = nodeByKey[k], x = +n.dataset.x, y = +n.dataset.y;
    tipT.textContent = EV[k].title;
    tipG.setAttribute('visibility', 'visible');
    var w = tipT.getComputedTextLength() + 20, W = +svg.dataset.w;
    var tx = Math.min(Math.max(x - w / 2, 4), W - w - 4), ty = y - 46;
    if (ty < 4) ty = y + 26;
    tipBg.setAttribute('x', tx); tipBg.setAttribute('y', ty); tipBg.setAttribute('width', w);
    tipT.setAttribute('x', tx + 10); tipT.setAttribute('y', ty + 19);
  }

  /* the layout follows the Breath Research Atlas idea: topics as bubbles round
     the centre, one dot per claim clustered round its topic; names show on hover */
  function build(narrow) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = 640, H = narrow ? 700 : 520, RT = narrow ? 200 : 175;
    CX = W / 2; CY = H / 2;
    svg.dataset.w = W;
    svg.classList.toggle('svm-narrow', narrow);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var gLines = el('g', {}, svg), gNodes = el('g', {}, svg);

    var centre = el('g', { class: 'svm-centre' + (reduce ? '' : ' svm-breathe') }, gNodes);
    el('circle', { cx: CX, cy: CY, r: 50, class: 'svm-c-halo' }, centre);
    el('circle', { cx: CX, cy: CY, r: 40, class: 'svm-c-core' }, centre);
    el('text', { x: CX, y: CY + 6, 'text-anchor': 'middle', class: 'svm-c-t' }, centre).textContent = 'Svara';

    topicKeys.forEach(function (t, ti) {
      var ang = -90 + ti * 360 / topicKeys.length, col = TOPIC_COL[ti % TOPIC_COL.length];
      var mine = claims.filter(function (k) { return EV[k].topic === t; });
      var tp = polar(RT, ang), rb = 20 + mine.length * 2.5;
      el('line', { x1: CX, y1: CY, x2: tp[0], y2: tp[1], class: 'svm-l-t', stroke: col }, gLines);
      var tg = el('g', { class: 'svm-topic' }, gNodes);
      el('circle', { cx: tp[0], cy: tp[1], r: rb + 4, fill: col, opacity: 0.18 }, tg);
      el('circle', { cx: tp[0], cy: tp[1], r: rb, fill: col }, tg);
      el('text', { x: tp[0], y: tp[1] + 5, 'text-anchor': 'middle', class: 'svm-t-n' }, tg).textContent = mine.length;
      var below = Math.sin(ang * Math.PI / 180) > 0.2;
      el('text', { x: tp[0], y: below ? tp[1] + rb + (narrow ? 80 : 62) : tp[1] - rb - (narrow ? 64 : 50), 'text-anchor': 'middle', class: 'svm-t-t' }, tg).textContent = M.topics[t];

      var rd = rb + (narrow ? 40 : 30), n = mine.length, arc = Math.min(300, 62 * n), start = ang - arc / 2 + (n > 1 ? arc / n / 2 : arc / 2);
      mine.forEach(function (k, i) {
        var a = n === 1 ? ang : start + i * arc / n, p = polar(rd, a, tp[0], tp[1]), g = String(EV[k].grade || 'X');
        linesByKey[k] = el('line', { x1: tp[0], y1: tp[1], x2: p[0], y2: p[1], class: 'svm-l' }, gLines);
        var nd = el('g', { class: 'svm-n svm-g-' + g, tabindex: '0', role: 'button', 'data-key': k, 'data-x': p[0], 'data-y': p[1], 'aria-label': EV[k].title + ', ' + (GRADE[g] || g) }, gNodes);
        el('circle', { cx: p[0], cy: p[1], r: narrow ? 25 : 19, class: 'svm-n-ring' }, nd);
        el('circle', { cx: p[0], cy: p[1], r: narrow ? 18 : 13, class: 'svm-n-dot' }, nd);
        el('text', { x: p[0], y: p[1] + (narrow ? 6 : 4.5), 'text-anchor': 'middle', class: 'svm-n-g' }, nd).textContent = g;
        nd.addEventListener('click', function () { open(k, true); });
        nd.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(k, true); } });
        nd.addEventListener('pointerenter', function () { showTip(k); });
        nd.addEventListener('pointerleave', function () { showTip(current && svg.classList.contains('has-sel') ? current : null); });
        nd.addEventListener('focus', function () { showTip(k); });
        nodeByKey[k] = nd;
      });
    });
    tipG = el('g', { class: 'svm-tip', visibility: 'hidden', 'pointer-events': 'none' }, svg);
    tipBg = el('rect', { height: 28, rx: 8 }, tipG);
    tipT = el('text', { class: 'svm-tip-t' }, tipG);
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
      '<p class="svm-key">' + ['E', 'S', 'X', 'C', 'T'].filter(function (g) { return counts[g]; }).map(function (g) {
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
    showTip(k);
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
