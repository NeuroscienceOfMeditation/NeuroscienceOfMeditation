/* ============================================================================
   motion.js: gentle movement for every page that uses _includes/footer.html.

   1. Breath lines. Two bundles of lines, blue and orange, are drawn beside the
      page heading (and in the dark green sections). They swell and settle five
      times a minute over a soft gold glow, and each side takes a turn at being the larger one, like
      the two nostrils. They stay out of the text: if there is free space
      beside the words they go there, otherwise in a thin strip underneath.
   2. Cards, article rows and headings rise into place as they are reached.
   3. A pause button. The choice is remembered on this device.

   Cover drawings, photos and the magazine emblem move with CSS: see
   "Movement" at the end of style.css. Visitors whose device asks for reduced
   motion get one still drawing and nothing else moves.
   Pages that already have their own movement opt out with
   {% assign motion = "off" %} before the footer include.
   ============================================================================ */
(function () {
  var root = document.documentElement, KEY = 'nom.motion.off';
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var off = false;
  try { off = localStorage.getItem(KEY) === '1'; } catch (e) {}
  root.classList.toggle('mo-off', off);
  function still() { return off || mq.matches; }

  var BREATH = 12, TRADE = 72;            // seconds per breath; per change of side
  var scenes = [], raf = 0, clock = 4, prev = 0;

  function Scene(host) {
    this.host = host;
    var bg = getComputedStyle(host).backgroundColor.match(/[\d.]+/g) || [];
    this.dark = bg[3] !== '0' && +bg[1] < 110;
    this.cv = document.createElement('canvas');
    this.cv.className = 'mo-lines';
    this.cv.setAttribute('aria-hidden', 'true');
    this.seen = true;
    host.classList.add('mo-host');
    host.insertBefore(this.cv, host.firstChild);
    this.g = this.cv.getContext('2d');
  }

  // Find where the words end, so the lines never run behind them.
  Scene.prototype.place = function () {
    var box = this.host.getBoundingClientRect(), W = box.width, H = box.height;
    if (!W || !H) return;
    var scope = this.host.querySelector('.grid') || this.host, right = 0, top = H, bottom = 0;
    [].forEach.call(scope.querySelectorAll('h1,h2,h3,p,li,label,.eyebrow,.btn,.back,.post-meta span,.card'), function (el) {
      var r = document.createRange(); r.selectNodeContents(el);
      var b = el.matches('.card,.btn') ? el.getBoundingClientRect() : r.getBoundingClientRect();
      if (!b.width) return;
      if (el.closest('.three,.grades-row')) return;
      right = Math.max(right, b.right - box.left); bottom = Math.max(bottom, b.bottom - box.top);
    });
    // Full-width cards sit under a heading: the lines stay level with the heading.
    [].forEach.call(scope.querySelectorAll('.three,.grades-row'), function (el) {
      top = Math.min(top, el.getBoundingClientRect().top - box.top - 8);
    });
    var photo = scope.querySelector('.hero-image');
    this.side = W > 760 && W - right > W * 0.24;
    var pTop = photo ? photo.getBoundingClientRect().top - box.top : H;
    var gap = pTop - bottom;                // free space under the words
    var x = this.side ? right + 16 : 0, h = this.side ? Math.min(H, top) : Math.min(92, Math.min(gap, top - bottom) - 6);
    if (photo && this.side) h = Math.min(H, photo.offsetHeight + 150);
    this.cv.hidden = h < 24;
    if (this.cv.hidden) { this.w = 0; return; }
    this.w = W - x; this.h = h;
    this.cv.style.cssText = 'left:' + x + 'px;width:' + this.w + 'px;height:' + h + 'px;' +
      (this.side ? 'top:0' : 'top:' + (bottom + (gap - h) / 2) + 'px');
    this.cv.classList.toggle('is-side', this.side);
    this.cy = photo && this.side ? pTop + photo.offsetHeight / 2 : h / 2;
    this.amp = this.side ? Math.min(h * 0.46, photo ? 330 : 190) : h * 0.42;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.round(this.w * d); this.cv.height = Math.round(h * d);
    this.d = d;
    this.draw(clock);
  };

  Scene.prototype.draw = function (t) {
    var g = this.g, w = this.w, h = this.h, n = this.side ? 9 : 4, self = this;
    if (!w) return;
    g.setTransform(this.d, 0, 0, this.d, 0, 0);
    g.clearRect(0, 0, w, h);
    var breath = 0.5 - 0.5 * Math.cos(t / BREATH * Math.PI * 2);       // 0 out, 1 in
    var lead = Math.sin(t / TRADE * Math.PI * 2);                      // which side is larger
    var len = this.side ? Math.max(w * 1.25, 560) : 420;
    // The glow: fades to nothing before the canvas edge, so it never shows a border.
    var ry = Math.min(this.cy, h - this.cy), rx = Math.min(w / 2, ry * 1.7);
    g.save();
    g.translate(w / 2, this.cy); g.scale(rx / ry, 1);
    var rad = ry * (0.62 + 0.38 * breath), glow = g.createRadialGradient(0, 0, 0, 0, 0, rad);
    var a = (this.dark ? 0.2 : 0.34) * (0.45 + 0.55 * breath);
    glow.addColorStop(0, 'rgba(214,170,90,' + a + ')');
    glow.addColorStop(0.55, 'rgba(214,170,90,' + a * 0.45 + ')');
    glow.addColorStop(1, 'rgba(214,170,90,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill();
    g.restore();
    function y(x, i, dir, size) {
      var spread = 1 - i / n * 0.8;
      return self.cy + dir * self.amp * size * spread *
        Math.sin(x / len * Math.PI * 2 - t * 0.24 + i * 0.13) * (0.88 + 0.12 * Math.sin(x / len * 3.1 + t * 0.1));
    }
    [[1, this.dark ? '120,190,225' : '46,127,168', 1 + 0.2 * lead],
     [-1, this.dark ? '240,150,120' : '228,116,79', 1 - 0.2 * lead]].forEach(function (b) {
      var size = (0.24 + 0.58 * breath) * b[2];
      for (var i = 0; i < n; i++) {
        g.strokeStyle = 'rgba(' + b[1] + ',' + (i ? 0.46 - i / n * 0.28 : 0.95) + ')';
        g.lineWidth = i ? 1.4 : (self.side ? 3.4 : 2.6);
        g.beginPath();
        for (var x = -4; x <= w + 8; x += 8) g.lineTo(x, y(x, i, b[0], size));
        g.stroke();
      }
      // Motes of air carried along the leading line.
      g.fillStyle = 'rgba(' + b[1] + ',.9)';
      var count = self.side ? 3 : 2;
      for (var k = 0; k < count; k++) {
        var mx = ((k / count + t * 0.012 + (b[0] > 0 ? 0 : 0.17)) % 1) * (w + 20) - 10;
        g.beginPath(); g.arc(mx, y(mx, 0, b[0], size), self.side ? 5.5 : 3.6, 0, 7); g.fill();
      }
    });
  };

  function frame(now) {
    raf = 0;
    if (still() || !scenes.some(function (s) { return s.seen; })) { prev = 0; return; }
    if (!prev) prev = now;
    if (now - prev >= 30) {                 // about 30 frames a second is plenty
      clock += Math.min(now - prev, 100) / 1000; prev = now;
      scenes.forEach(function (s) { if (s.seen) s.draw(clock); });
    }
    raf = requestAnimationFrame(frame);
  }
  function run() { if (!raf && !still()) { prev = 0; raf = requestAnimationFrame(frame); } }
  function placeAll() { scenes.forEach(function (s) { s.place(); }); }

  // ---- breath lines ----
  // Pages that show real recordings carry data-no-lines on <main>, so a
  // decorative wave is never mistaken for data.
  var lines = !document.querySelector('main[data-no-lines]');
  var first = lines && document.querySelector('main section');
  var hosts = lines ? [].slice.call(document.querySelectorAll('main .sec.green')) : [];
  if (first && hosts.indexOf(first) < 0) hosts.unshift(first);
  scenes = hosts.map(function (h) { return new Scene(h); });
  placeAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeAll);
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(placeAll);
    hosts.forEach(function (h) { ro.observe(h); });
  } else window.addEventListener('resize', placeAll);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { scenes.forEach(function (s) { if (s.cv === e.target) s.seen = e.isIntersecting; }); });
      run();
    });
    scenes.forEach(function (s) { io.observe(s.cv); });
  }
  run();
  if (mq.addEventListener) mq.addEventListener('change', run);

  // ---- pause button ----
  if (first) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'mo-pause';
    var label = function () {
      btn.setAttribute('aria-label', off ? 'Play page movement' : 'Pause page movement');
      btn.title = off ? 'Play movement' : 'Pause movement';
    };
    label();
    btn.addEventListener('click', function () {
      off = !off;
      root.classList.toggle('mo-off', off); label(); run();
      try { if (off) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {}
    });
    first.appendChild(btn);
  }

  // ---- rise into place ----
  // Only things still below the screen are hidden, so nothing visible blinks.
  if (still() || !('IntersectionObserver' in window)) return;
  var fold = window.innerHeight, waiting = [].filter.call(
    document.querySelectorAll('main .card, main .post, main .ccard, main .book, main .proof-row > div, main .grades-row > div, main .about-photo, main .sec > .wrap > h2, main .prose img, main .prose h2'),
    function (el) {
      return el.getBoundingClientRect().top > fold && !(el.parentElement && el.parentElement.closest('.card, .post, .hs'));
    });
  function show(el, delay) {
    el.style.animationDelay = delay + 'ms';
    el.classList.remove('mo-wait'); el.classList.add('mo-rise');
    el.addEventListener('animationend', function done(e) {
      if (e.target !== el) return;
      el.classList.remove('mo-rise'); el.style.animationDelay = ''; el.removeEventListener('animationend', done);
    });
  }
  var rise = new IntersectionObserver(function (es) {
    var i = 0;
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      rise.unobserve(e.target); show(e.target, Math.min(i++, 4) * 140);
    });
    // The tall top margin counts anything already scrolled past, e.g. by a jump link.
  }, { rootMargin: '100000px 0px -6% 0px' });
  waiting.forEach(function (el) { el.classList.add('mo-wait'); rise.observe(el); });
})();
