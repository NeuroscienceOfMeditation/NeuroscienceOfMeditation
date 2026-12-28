/* After You Sit: the depth check on after-you-sit.html.

   Five layers, two questions each, answered 0 (not at all) to 4 (nearly all of it).
   The order of the layers follows Piron's 2001 work as summarised by Katyal &
   Goldin (2021). The questions, the cut-off and the tips are our own and untested.

   There is deliberately no single total: the five layers are shown side by side,
   and the headline names the deepest one that was clearly present.

   Answers are kept only in this browser (localStorage), last 14 sits. */
(function () {
  var root = document.querySelector('[data-dc]');
  var logBox = document.querySelector('[data-dc-log]');
  if (!root) return;

  var KEY = 'nom.depth.log', KEEP = 14, CLEAR = 2.5;
  var ANSWERS = ['Not at all', 'A little', 'About half the time', 'Most of the time', 'Nearly all of it'];
  var LAYERS = ['Busy', 'Settled', 'Steady', 'Open', 'Quiet self'];
  var QUESTIONS = [
    { id: 'wander', layer: 0, text: 'My mind kept wandering off.' },
    { id: 'sleepy', layer: 0, text: 'I felt sleepy or foggy.' },
    { id: 'body', layer: 1, text: 'My body felt at ease.' },
    { id: 'breath', layer: 1, text: 'My breath grew quieter without me forcing it.' },
    { id: 'stay', layer: 2, text: 'I could stay with my breath, mantra or chosen focus.' },
    { id: 'effort', layer: 2, text: 'Staying there took very little effort.' },
    { id: 'allow', layer: 3, text: 'Whatever came up, I could let it be.' },
    { id: 'warm', layer: 3, text: 'I felt warmth, gratitude or a quiet joy.' },
    { id: 'aware', layer: 4, text: 'I was wide awake, with very little thought.' },
    { id: 'self', layer: 4, text: 'The feeling of “me, meditating” grew faint.' }
  ];
  var CARE = { id: 'care', text: 'Did anything feel frightening, unreal or hard to shake off?', options: ['No', 'A little', 'Yes'] };
  var STEPS = QUESTIONS.concat([CARE]);

  var HEADS = [
    ['You stayed near the surface', 'This was a sit with a lot going on, or not much you could put a name to. Both are ordinary, especially in the first weeks. You still sat.'],
    ['You settled', 'Your body and breath quietened. That is the ground the rest is built on. Calm and depth are different things, so there is no need to push for more.'],
    ['You found steadiness', 'Your attention had somewhere to stay, and it stayed. This is what coming back again and again trains.'],
    ['You opened', 'There was room for what came up, and some warmth in it. You weren’t only concentrating. You were allowing.'],
    ['The “me” went quiet', 'For part of this sit there was awareness without much of a story about you. Long-term meditators report this more often than beginners. It comes and goes, and chasing it tends to bring back the one who is chasing.']
  ];
  var TIPS = {
    sleepy: ['Next time: wake up first', 'Sit a little taller, open your eyes halfway and take three fuller breaths before you begin. If it keeps happening, try a different time of day. You may simply need sleep.'],
    wander: ['Next time: count the breaths', 'Count each out-breath from 1 to 10, then start again. When you lose the number, say “thinking” silently and go back to 1. Losing count is part of the exercise.'],
    body: ['Next time: give the body two minutes', 'Before you watch the breath, relax your jaw, shoulders and belly. Then breathe through the nose for two minutes, a little longer out than in, without strain.'],
    steady: ['Next time: choose a smaller target', 'Pick one spot where you feel the breath, such as the rim of the nostrils. Stay for just one breath, then one more.'],
    open: ['Next time: loosen your grip', 'In the last two minutes, stop following the breath. Let sounds, feelings and thoughts come and go, and don’t follow any of them.'],
    same: ['Next time: do the same again', 'Keep the same time, the same place and the same length. Don’t try to repeat today’s experience. Start as a beginner.']
  };

  var answers = {}, step = 0;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }

  function score(a) {
    return LAYERS.map(function (_, i) {
      var qs = QUESTIONS.filter(function (q) { return q.layer === i; });
      return qs.reduce(function (s, q) { return s + a[q.id]; }, 0) / qs.length;
    });
  }
  // The deepest layer that was clearly present; 0 means none beyond the surface.
  function deepest(s) {
    for (var i = LAYERS.length - 1; i > 0; i--) if (s[i] >= CLEAR) return i;
    return 0;
  }
  function tipFor(a, s) {
    if (a.sleepy >= 3) return TIPS.sleepy;
    if (a.wander >= 3) return TIPS.wander;
    if (s[1] < CLEAR) return TIPS.body;
    if (s[2] < CLEAR) return TIPS.steady;
    if (s[3] < CLEAR) return TIPS.open;
    return TIPS.same;
  }
  function amount(v) { return v < 0.5 ? 'Hardly' : v < 1.5 ? 'A little' : v < CLEAR ? 'Some' : v < 3.5 ? 'A lot' : 'Nearly all'; }

  function ask(focus) {
    var q = STEPS[step], opts = q.options || ANSWERS;
    root.textContent = '';
    root.appendChild(el('p', 'dc-count', 'Question ' + (step + 1) + ' of ' + STEPS.length + (step === 0 ? '. Think only about the sit you just finished.' : '')));
    var bar = el('div', 'dc-bar'), fill = el('i');
    fill.style.width = (step / STEPS.length * 100) + '%';
    bar.appendChild(fill); bar.setAttribute('aria-hidden', 'true');
    root.appendChild(bar);
    var h = el('h2', 'dc-q', q.text);
    h.id = 'dc-q'; h.tabIndex = -1;
    root.appendChild(h);
    var box = el('div', 'dc-opts');
    box.setAttribute('role', 'group'); box.setAttribute('aria-labelledby', 'dc-q');
    opts.forEach(function (label, v) {
      var b = el('button', 'dc-opt', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', answers[q.id] === v ? 'true' : 'false');
      b.addEventListener('click', function () {
        answers[q.id] = v;
        if (step < STEPS.length - 1) { step++; ask(true); } else finish();
      });
      box.appendChild(b);
    });
    root.appendChild(box);
    if (step > 0) {
      var back = el('button', 'dc-link', 'Back');
      back.type = 'button';
      back.addEventListener('click', function () { step--; ask(true); });
      root.appendChild(back);
    }
    if (focus) h.focus({ preventScroll: true });
  }

  function finish() {
    var s = score(answers), d = deepest(s);
    var list = read();
    list.push({ t: Date.now(), s: s, d: d });
    write(list.slice(-KEEP));
    result(s, d);
    drawLog();
  }

  function result(s, d) {
    root.textContent = '';
    var r = el('div', 'dc-res');
    var h = el('h2', '', HEADS[d][0]);
    h.tabIndex = -1;
    r.appendChild(h);
    r.appendChild(el('p', '', HEADS[d][1]));
    if (d === 4 && answers.sleepy >= 2) r.appendChild(el('p', '', 'You also said you were sleepy. Dozing off can feel similar, so hold this one lightly.'));

    var well = el('ol', 'dc-well');
    LAYERS.forEach(function (name, i) {
      var li = el('li', i === d && d > 0 ? 'here' : '');
      li.appendChild(el('b', '', name));
      var m = el('span', 'm'), f = el('i');
      f.style.width = (s[i] / 4 * 100) + '%';
      m.setAttribute('aria-hidden', 'true'); m.appendChild(f); li.appendChild(m);
      li.appendChild(el('span', 'w', amount(s[i])));
      well.appendChild(li);
    });
    r.appendChild(well);

    var next = el('div', 'dc-next' + (answers.care ? ' dc-care' : ''));
    if (answers.care) {
      next.appendChild(el('h3', '', 'First, look after yourself'));
      next.appendChild(el('p', '', 'Difficult experiences do happen in meditation, and they are not a sign of depth or of failure. Open your eyes, feel your feet on the floor and do something ordinary. Leave the next sit until you feel steady, and keep it short, with your eyes open.'));
      next.appendChild(el('p', '', 'If the feeling stays, comes back or gets in the way of your day, stop practising and talk to a doctor or mental health professional.'));
    } else {
      var tip = tipFor(answers, s);
      next.appendChild(el('h3', '', tip[0]));
      next.appendChild(el('p', '', tip[1]));
    }
    r.appendChild(next);

    var acts = el('div', 'dc-acts');
    var dl = el('a', 'btn p', 'Download the free guide');
    dl.href = document.querySelector('.dc-get a').href; dl.setAttribute('download', '');
    var again = el('button', 'btn s', 'Check another sit');
    again.type = 'button';
    again.addEventListener('click', function () { answers = {}; step = 0; ask(true); root.scrollIntoView(); });
    acts.appendChild(dl); acts.appendChild(again);
    r.appendChild(acts);
    root.appendChild(r);
    h.focus({ preventScroll: true });
    root.scrollIntoView();
  }

  function drawLog() {
    var list = read();
    logBox.hidden = !list.length;
    logBox.textContent = '';
    if (!list.length) return;
    logBox.appendChild(el('h2', '', 'Your sits'));
    logBox.appendChild(el('p', '', 'Kept on this device only, up to ' + KEEP + '. Look for a pattern over two weeks. One sit says very little.'));
    var t = el('table'), head = el('tr');
    ['Date', 'Deepest layer', 'Busy'].forEach(function (x) { var th = el('th', '', x); th.scope = 'col'; head.appendChild(th); });
    t.appendChild(head);
    list.slice().reverse().forEach(function (e) {
      var tr = el('tr');
      tr.appendChild(el('td', '', new Date(e.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })));
      tr.appendChild(el('td', '', e.d ? LAYERS[e.d] : 'Near the surface'));
      tr.appendChild(el('td', '', amount(e.s[0])));
      t.appendChild(tr);
    });
    logBox.appendChild(t);
    var clear = el('button', 'dc-link', 'Clear my sits');
    clear.type = 'button';
    clear.addEventListener('click', function () { try { localStorage.removeItem(KEY); } catch (e) {} drawLog(); });
    logBox.appendChild(clear);
  }

  ask(false);
  drawLog();
})();
