/* Floating island: shared sky, scroll-to-night, gentle motion. */
(function () {
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G = window.gsap;

  // 1. Build the sky behind the page.
  var birdSvg = '<svg viewBox="0 0 26 12" aria-hidden="true"><path d="M1 9 Q7 1 13 8 Q19 1 25 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function isle(cls) {
    return '<svg class="isle ' + cls + '" viewBox="0 0 120 110"><path d="M8 40h104l-14 22-14 8-8 26-10 14-8-18-12-8-16-6z" fill="currentColor"/>' +
      '<path d="M4 40c10-9 30-12 56-12s46 3 56 12z" fill="currentColor"/>' +
      '<path d="M44 30c2-12 6-20 12-25M56 5c-7 0-13 3-17 9M56 5c7 0 12 3 16 9M56 5c-2 5-1 9 2 13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' +
      '<path class="fall" d="M86 44v40" stroke="rgba(255,246,240,.55)" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 6"/></svg>';
  }
  var sky = document.createElement('div');
  sky.className = 'sky';
  sky.setAttribute('aria-hidden', 'true');
  sky.innerHTML =
    '<div class="sky-img"></div>' +
    '<div class="sky-glow"></div>' +
    '<div class="sky-shade"></div>' +
    '<div class="sky-dusk"></div>' +
    '<canvas class="sky-stars"></canvas>' +
    isle('i1') + isle('i2') + isle('i3') +
    '<canvas class="sky-flies"></canvas>' +
    '<div class="wisp w1"></div><div class="wisp w2"></div><div class="wisp w3"></div>' +
    '<div class="bird b1">' + birdSvg + '</div><div class="bird b2">' + birdSvg + '</div><div class="bird b3">' + birdSvg + '</div>';
  document.body.insertBefore(sky, document.body.firstChild);

  // 2. Stars, drawn once; they fade in as the sky turns to night.
  var canvas = sky.querySelector('.sky-stars');
  function drawStars() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    var n = Math.round(w * h / 5000);
    for (var i = 0; i < n; i++) {
      var x = Math.random() * w, y = Math.random() * h * 0.75;
      var r = Math.random() < 0.08 ? 1.6 : Math.random() * 1.1 + 0.3;
      ctx.globalAlpha = Math.random() * 0.6 + 0.4;
      ctx.fillStyle = Math.random() < 0.15 ? '#FFD9A8' : '#FFFFFF';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawStars();
  var resizeTimer;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawStars, 200); });

  // 3. Top bar gets a little more solid once you scroll.
  var top = document.querySelector('.top');
  var bar = document.createElement('span');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  var topInner = document.querySelector('.top-inner');
  if (topInner) topInner.appendChild(bar);
  function onScroll() { if (top) top.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 4. Toast + celebration, used by the join page.
  function toast(title, text) {
    var t = document.createElement('div');
    t.className = 'toast glass';
    t.setAttribute('role', 'status');
    t.innerHTML = '<span class="toast-icon" aria-hidden="true">&#127796;</span><div><b></b><span class="toast-text"></span></div>';
    t.querySelector('b').textContent = title;
    t.querySelector('.toast-text').textContent = text;
    document.body.appendChild(t);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('show'); }); });
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 700); }, 4200);
  }
  function petals() {
    if (calm || !G) return;
    var colors = ['#FFC27A', '#FF9E8A', '#6FE0D2', '#7BD389', '#FFF6F0'];
    for (var i = 0; i < 36; i++) {
      var p = document.createElement('span');
      p.className = 'petal';
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.background = colors[i % colors.length];
      document.body.appendChild(p);
      G.to(p, {
        y: window.innerHeight + 80,
        x: '+=' + (Math.random() * 160 - 80),
        rotation: Math.random() * 720 - 360,
        duration: 3.5 + Math.random() * 2.5,
        delay: Math.random() * 0.8,
        ease: 'sine.in',
        onComplete: (function (el) { return function () { el.remove(); }; })(p)
      });
    }
  }
  window.Island = { calm: calm, toast: toast, petals: petals };

  if (calm || !G) return;
  if (window.ScrollTrigger) G.registerPlugin(ScrollTrigger);

  // 5. The picture breathes: a very slow drift and zoom.
  G.to('.sky-img', { scale: 1.07, xPercent: -1.2, duration: 30, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  if (!window.ScrollTrigger) return;

  // 6. Scrolling down turns sunset into a starry night.
  var scrub = { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: 1.2 };
  G.timeline({ scrollTrigger: scrub })
    .to('.sky-dusk', { opacity: 0.88, ease: 'none' }, 0)
    .to('.sky-stars', { opacity: 1, ease: 'power1.in' }, 0.15)
    .to('.sky-glow', { opacity: 0, ease: 'none' }, 0)
    .to('.sky-img', { yPercent: -3, ease: 'none' }, 0);

  // Progress line fills as you scroll.
  G.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

  // Distant islands bob, and drift at different speeds as you scroll (depth).
  G.utils.toArray('.isle').forEach(function (el, i) {
    G.to(el, { y: -12, duration: 4 + i, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    G.to(el, { yPercent: -(60 + i * 70), ease: 'none', scrollTrigger: scrub });
  });
  G.to('.isle .fall', { strokeDashoffset: -40, duration: 1.2, ease: 'none', repeat: -1 });

  // Fireflies wake up as night falls.
  var flies = document.querySelector('.sky-flies');
  if (flies) {
    var fctx = flies.getContext('2d'), bugs = [], fw = 0, fh = 0, fdpr = Math.min(window.devicePixelRatio || 1, 2);
    var sizeFlies = function () {
      fw = window.innerWidth; fh = window.innerHeight;
      flies.width = fw * fdpr; flies.height = fh * fdpr;
      fctx.setTransform(fdpr, 0, 0, fdpr, 0, 0);
      var n = Math.min(60, Math.round(fw / 22));
      bugs = [];
      for (var i = 0; i < n; i++) bugs.push({ x: Math.random() * fw, y: fh * (0.35 + Math.random() * 0.65), a: Math.random() * 6.28, s: 0.2 + Math.random() * 0.5, p: Math.random() * 6.28, r: 1.2 + Math.random() * 1.8 });
    };
    sizeFlies();
    window.addEventListener('resize', sizeFlies);
    var night = { v: 0 };
    G.to(night, { v: 1, ease: 'power1.in', scrollTrigger: scrub });
    G.ticker.add(function (t) {
      fctx.clearRect(0, 0, fw, fh);
      if (night.v < 0.05 || document.hidden) return;
      for (var i = 0; i < bugs.length; i++) {
        var b = bugs[i];
        b.a += (Math.random() - 0.5) * 0.15;
        b.x += Math.cos(b.a) * b.s; b.y += Math.sin(b.a) * b.s * 0.6;
        if (b.x < -10) b.x = fw + 10; if (b.x > fw + 10) b.x = -10;
        if (b.y < fh * 0.3) b.a = Math.PI / 2; if (b.y > fh + 10) b.a = -Math.PI / 2;
        var glow = (0.5 + 0.5 * Math.sin(t * 2 + b.p)) * night.v;
        var g = fctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 6);
        g.addColorStop(0, 'rgba(255, 236, 160,' + glow + ')');
        g.addColorStop(1, 'rgba(255, 236, 160, 0)');
        fctx.fillStyle = g;
        fctx.beginPath(); fctx.arc(b.x, b.y, b.r * 6, 0, 6.283); fctx.fill();
      }
    });
  }

  // 7. Soft reveals as content floats into view.
  var items = G.utils.toArray('[data-reveal]');
  items.forEach(function (el) { G.set(el, { opacity: 0, y: 40, filter: 'blur(8px)', transition: 'none' }); });
  ScrollTrigger.batch(items, {
    start: 'top 88%',
    once: true,
    onEnter: function (batch) {
      G.to(batch, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, stagger: 0.12, ease: 'power3.out', clearProps: 'transform,filter,transition' });
    }
  });

  // 8. Headings rise word by word.
  if (window.SplitText) {
    G.registerPlugin(SplitText);
    G.utils.toArray('[data-split]').forEach(function (el) {
      var split = new SplitText(el, { type: 'words', wordsClass: 'w' });
      G.from(split.words, {
        opacity: 0, yPercent: 60, rotate: 4, filter: 'blur(6px)',
        duration: 1, stagger: 0.07, ease: 'power3.out', clearProps: 'filter',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });
  }

  // 9. Things that float, like the island itself.
  G.utils.toArray('[data-float]').forEach(function (el, i) {
    G.to(el, { y: -10, duration: 3.2 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.3 });
  });
})();
