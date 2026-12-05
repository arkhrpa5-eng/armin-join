/* Armin's site: shared effects. Works without GSAP (just with less motion). */
(function () {
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    if (window.ScrambleTextPlugin) gsap.registerPlugin(ScrambleTextPlugin);
  }

  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- XP bar: fills as you scroll ---------- */
  var fill = document.querySelector('.hud-xp .fill');
  var xpText = document.querySelector('.hud-xp .pct');
  var queued = false;
  function updateXp() {
    queued = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
    if (fill) fill.style.transform = 'scaleX(' + p + ')';
    if (xpText) xpText.textContent = Math.round(p * 100) + '%';
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(updateXp); } }, { passive: true });
  window.addEventListener('resize', updateXp);
  updateXp();

  /* ---------- Particle field that reacts to the mouse ---------- */
  function startField(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var colors = ['0,240,255', '139,61,255', '255,46,77', '255,209,46'];
    var dots = [], w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var mouse = { x: -9999, y: -9999 };
    var running = true;

    function size() {
      var r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.min(110, Math.round((w * h) / 11000));
      dots = [];
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.8 + 0.6,
          c: colors[i % 4 === 3 && Math.random() > 0.5 ? 3 : i % 3]
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        if (!calm) {
          var dx = d.x - mouse.x, dy = d.y - mouse.y, dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140 && dist > 0) { d.vx += (dx / dist) * 0.08; d.vy += (dy / dist) * 0.08; }
          d.vx *= 0.985; d.vy *= 0.985;
          if (Math.abs(d.vx) < 0.05) d.vx += (Math.random() - 0.5) * 0.04;
          if (Math.abs(d.vy) < 0.05) d.vy += (Math.random() - 0.5) * 0.04;
          d.x += d.vx; d.y += d.vy;
          if (d.x < 0) d.x = w; if (d.x > w) d.x = 0;
          if (d.y < 0) d.y = h; if (d.y > h) d.y = 0;
        }
        for (var j = i + 1; j < dots.length; j++) {
          var e = dots[j], ex = d.x - e.x, ey = d.y - e.y, ed = ex * ex + ey * ey;
          if (ed < 12000) {
            ctx.strokeStyle = 'rgba(' + d.c + ',' + (0.22 * (1 - ed / 12000)) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(' + d.c + ',.9)';
        ctx.shadowColor = 'rgba(' + d.c + ',1)';
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (running && !calm) requestAnimationFrame(draw);
    }
    size();
    window.addEventListener('resize', function () { size(); if (calm) draw(); });
    var host = canvas.parentElement;
    host.addEventListener('pointermove', function (ev) {
      var r = canvas.getBoundingClientRect();
      mouse.x = ev.clientX - r.left; mouse.y = ev.clientY - r.top;
    });
    host.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
    // Pause when off screen, to save battery.
    if ('IntersectionObserver' in window && !calm) {
      new IntersectionObserver(function (entries) {
        var vis = entries[0].isIntersecting;
        if (vis && !running) { running = true; requestAnimationFrame(draw); }
        else if (!vis) running = false;
      }).observe(canvas);
    }
    draw();
  }
  $all('canvas.fx-field').forEach(startField);

  /* ---------- Everything below needs GSAP and motion allowed ---------- */
  if (!hasGsap || calm) {
    window.FX = { toast: toast, calm: true };
    return;
  }

  // Text that decodes itself like a game terminal.
  $all('[data-scramble]').forEach(function (el) {
    var text = el.textContent;
    if (!window.ScrambleTextPlugin) return;
    gsap.fromTo(el, { scrambleText: { text: ' ', chars: '01<>/#$%' } }, {
      scrambleText: { text: text, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ01<>/#', speed: 0.6 },
      duration: 1.2, ease: 'none',
      scrollTrigger: el.hasAttribute('data-now') ? null : { trigger: el, start: 'top 88%' },
      delay: parseFloat(el.getAttribute('data-delay') || 0)
    });
  });

  // Headings that rise in line by line.
  if (window.SplitText) {
    $all('[data-split]').forEach(function (el) {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: function (self) {
          return gsap.from(self.lines, {
            yPercent: 115, duration: 0.9, ease: 'power4.out', stagger: 0.1,
            scrollTrigger: { trigger: el, start: 'top 85%' }
          });
        }
      });
    });
  }

  // Blocks that rise and fade in, in groups.
  gsap.set('[data-reveal]', { y: 40, opacity: 0 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    onEnter: function (batch) { gsap.to(batch, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.1, overwrite: true }); }
  });

  // Numbers that count up.
  $all('[data-count]').forEach(function (el) {
    var end = parseFloat(el.getAttribute('data-count'));
    var obj = { v: 0 };
    gsap.to(obj, {
      v: end, duration: 1.4, ease: 'power2.out',
      onUpdate: function () { el.textContent = Math.round(obj.v); },
      scrollTrigger: { trigger: el, start: 'top 85%' }
    });
  });

  // Cards that tilt toward the mouse in 3D.
  $all('[data-tilt]').forEach(function (card) {
    gsap.set(card, { transformPerspective: 900 });
    var rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    var ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    });
    card.addEventListener('pointerleave', function () { rx(0); ry(0); });
  });

  // Buttons that lean toward the mouse.
  $all('[data-magnetic]').forEach(function (b) {
    var mx = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3.out' });
    var my = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3.out' });
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.25);
      my((e.clientY - r.top - r.height / 2) * 0.35);
    });
    b.addEventListener('pointerleave', function () { mx(0); my(0); });
  });

  // Fonts change sizes once they load, so measure again.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  window.FX = { toast: toast, calm: false };

  /* ---------- Achievement toast ---------- */
  function toast(title, text) {
    var t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      t.setAttribute('role', 'status');
      t.innerHTML = '<div class="toast-icon" aria-hidden="true">★</div><div class="toast-text"><b></b><span></span></div>';
      document.body.appendChild(t);
    }
    t.querySelector('b').textContent = title;
    t.querySelector('span').textContent = text;
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
    clearTimeout(t._hide);
    t._hide = setTimeout(function () { t.classList.remove('show'); }, 4200);
  }
})();
