/* Focus cost calculator for meditation-lab.html (#focus-cost).
   Pure arithmetic on the visitor's own inputs; nothing leaves the browser.
   The formulas are written out on the page under "How this is calculated". */
(function () {
  var root = document.getElementById('focus-cost');
  if (!root) return;

  var KEY = 'nom-focus-cost-v1';
  var MW_SHARE = 0.469; // Killingsworth & Gilbert 2010: mind wandering in 46.9% of samples

  var FIELDS = [
    { id: 'pick', label: 'Phone pickups in work hours', hint: 'From your screen-time report. Count work hours only.', min: 0, max: 200, step: 1, def: 50 },
    { id: 'mins', label: 'Minutes on your phone, not for work', hint: 'During work hours, on a typical day.', min: 0, max: 480, step: 5, def: 90 },
    { id: 'sal', label: 'Your yearly salary (₹)', hint: '', min: 100000, max: 10000000, step: 10000, def: 1200000 },
    { id: 'days', label: 'Working days a year', hint: 'About 250 for a five-day week, 300 for six.', min: 150, max: 365, step: 1, def: 300 },
    { id: 'yrs', label: 'Years to look ahead', hint: '', min: 1, max: 40, step: 1, def: 10 }
  ];
  var MORE = [
    { id: 'refocus', label: 'Minutes to refocus after each pickup', hint: 'An assumption; see "How this is calculated".', min: 0, max: 10, step: 0.5, def: 1 },
    { id: 'hours', label: 'Work hours a day', hint: '', min: 1, max: 16, step: 0.5, def: 8 },
    { id: 'wake', label: 'Waking hours a day', hint: '', min: 8, max: 20, step: 0.5, def: 16 }
  ];
  var ALL = FIELDS.concat(MORE);

  function field(f) {
    return '<div class="dc-f"><label for="dc-' + f.id + '-n">' + f.label + '</label>' +
      (f.hint ? '<small>' + f.hint + '</small>' : '') +
      '<div class="dc-pair"><input type="range" id="dc-' + f.id + '" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" aria-label="' + f.label + '">' +
      '<input type="number" inputmode="decimal" id="dc-' + f.id + '-n" min="' + f.min + '" step="' + f.step + '"></div></div>';
  }
  root.querySelector('[data-dc-inputs]').innerHTML =
    FIELDS.map(field).join('') +
    '<details class="dc-more"><summary>More settings</summary>' + MORE.map(field).join('') + '</details>';

  var st = {};
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  ALL.forEach(function (f) { st[f.id] = isFinite(+saved[f.id]) && saved[f.id] !== null && saved[f.id] !== '' ? +saved[f.id] : f.def; });
  st.cut = isFinite(+saved.cut) ? +saved.cut : 50;

  var inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  var dec = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
  function rs(v) { return '₹' + inr.format(Math.round(v)); }
  function words(v) {
    if (v >= 1e7) return dec.format(v / 1e7) + ' crore';
    if (v >= 1e5) return dec.format(v / 1e5) + ' lakh';
    return '';
  }
  function $(sel) { return root.querySelector(sel); }
  function out(name) { return root.querySelector('[data-dc="' + name + '"]'); }

  function sync() {
    ALL.forEach(function (f) {
      var r = document.getElementById('dc-' + f.id), n = document.getElementById('dc-' + f.id + '-n');
      r.value = st[f.id];
      if (document.activeElement !== n) n.value = st[f.id];
    });
    $('[data-dc-cut]').value = st.cut;
  }

  function calc() {
    var hours = Math.max(1, st.hours), days = Math.max(1, st.days), yrs = Math.max(1, Math.round(st.yrs));
    var wake = Math.max(1, st.wake), sal = Math.max(0, st.sal);
    var pick = Math.max(0, Math.round(st.pick)), mins = Math.max(0, st.mins), ref = Math.max(0, st.refocus);
    var dayMin = hours * 60;

    var phoneMin = Math.min(mins, dayMin);
    var refMin = Math.min(pick * ref, dayMin - phoneMin);
    var lostMin = phoneMin + refMin;
    var capped = mins + pick * ref > dayMin;

    var perHour = sal / (days * hours);
    var perDay = lostMin / 60 * perHour;
    var perYear = perDay * days;
    var hrsYear = lostMin / 60 * days;
    var wakeYears = hrsYear * yrs / (wake * 365);
    var stretch = dayMin / (pick + 1);

    out('year').textContent = rs(perYear);
    var w = words(perYear);
    out('pct').innerHTML = '';
    var p = document.createElement('span');
    out('pct').textContent = sal ? 'That is ' + Math.round(perYear / sal * 100) + '% of your salary.' : 'Enter a salary to see the cost.';
    if (w) { p.textContent = ' (' + w + ')'; out('pct').appendChild(p); }

    var rows = [
      ['Your hour is worth', rs(perHour)],
      ['Lost every working day', rs(perDay) + ' · ' + Math.round(lostMin) + ' min'],
      ['Hours lost every year', inr.format(Math.round(hrsYear)) + ' hours'],
      ['Lost over ' + yrs + (yrs > 1 ? ' years' : ' year'), rs(perYear * yrs)],
      ['Waking life lost in ' + yrs + (yrs > 1 ? ' years' : ' year'), dec.format(wakeYears) + ' years'],
      ['Average focus stretch', (stretch >= 60 ? dec.format(stretch / 60) + ' hours' : Math.round(stretch) + ' min')]
    ];
    var box = out('rows');
    box.textContent = '';
    rows.forEach(function (r) {
      var d = document.createElement('div'); d.className = 'dc-row';
      var a = document.createElement('span'); a.textContent = r[0];
      var b = document.createElement('b'); b.textContent = r[1];
      d.appendChild(a); d.appendChild(b); box.appendChild(d);
    });

    var bar = out('bar');
    bar.innerHTML = '<i class="dc-ph" style="width:' + (phoneMin / dayMin * 100) + '%"></i>' +
      '<i class="dc-rf" style="width:' + (refMin / dayMin * 100) + '%"></i>' +
      '<i class="dc-ok" style="width:' + ((dayMin - lostMin) / dayMin * 100) + '%"></i>';
    out('barnote').textContent = 'Your ' + dec.format(hours) + '-hour workday: ' + Math.round(phoneMin) + ' min on the phone, ' +
      Math.round(refMin) + ' min getting back on task, ' + Math.round(dayMin - lostMin) + ' min of work.' +
      (capped ? ' (Capped at your full workday.)' : '');

    out('mw').textContent = dec.format(wake * MW_SHARE) + ' hours';

    var cut = Math.max(0, Math.min(100, st.cut)) / 100;
    out('cutout').textContent = Math.round(cut * 100) + '%';
    var newPick = Math.round(pick * (1 - cut));
    var back = perYear * cut;
    var plan = out('plan');
    plan.textContent = '';
    plan.appendChild(document.createTextNode('From ' + pick + ' pickups to ' + newPick + ', and ' + Math.round(mins) + ' phone minutes to ' + Math.round(mins * (1 - cut)) + '. That gives back about '));
    var bb = document.createElement('b'); bb.textContent = rs(back) + ' a year';
    plan.appendChild(bb);
    plan.appendChild(document.createTextNode(' and ' + inr.format(Math.round(hrsYear * cut)) + ' hours.'));

    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }

  ALL.forEach(function (f) {
    var r = document.getElementById('dc-' + f.id), n = document.getElementById('dc-' + f.id + '-n');
    r.addEventListener('input', function () { st[f.id] = +r.value; sync(); calc(); });
    n.addEventListener('input', function () {
      var v = parseFloat(n.value);
      if (isFinite(v) && v >= 0) { st[f.id] = v; r.value = v; calc(); }
    });
    n.addEventListener('blur', sync);
  });
  $('[data-dc-cut]').addEventListener('input', function (e) { st.cut = +e.target.value; calc(); });

  sync();
  calc();
})();
