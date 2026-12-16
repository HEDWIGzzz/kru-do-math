(function () {
  // Safe storage helpers
  function safeGet(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {}
  }

  function showToast(msg) {
    var el = document.getElementById('toastBox');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.classList.remove('show');
    }, 2400);
  }

  function renderMath(root) {
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(root || document.body, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {}
    }
  }

  // Theme & Font Scale & Fullscreen
  var htmlEl = document.documentElement;
  var themeBtn = document.getElementById('themeToggleBtn');
  function applyTheme(isDark) {
    if (isDark) {
      htmlEl.classList.add('dark');
      themeBtn.textContent = 'โหมดสว่าง';
    } else {
      htmlEl.classList.remove('dark');
      themeBtn.textContent = 'โหมดมืด';
    }
    safeSet('kru-do-math:theme', isDark ? 'dark' : 'light');
  }
  applyTheme(safeGet('kru-do-math:theme', 'light') === 'dark');
  themeBtn.addEventListener('click', function () {
    applyTheme(!htmlEl.classList.contains('dark'));
  });

  var scales = [1, 1.12, 1.24];
  var scaleIdx = 0;
  var fontBtn = document.getElementById('fontScaleBtn');
  fontBtn.addEventListener('click', function () {
    scaleIdx = (scaleIdx + 1) % scales.length;
    htmlEl.style.setProperty('--font-scale', scales[scaleIdx]);
    fontBtn.classList.toggle('active', scaleIdx > 0);
    fontBtn.textContent = scaleIdx === 0 ? 'A+' : (scaleIdx === 1 ? 'A++' : 'A+++');
  });

  var fsBtn = document.getElementById('fullscreenBtn');
  fsBtn.addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(function () {
            showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้');
          });
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('ไม่สามารถสลับโหมดเต็มจอได้');
    }
  });

  // Screen Annotation Pen
  var drawCanvas = document.getElementById('drawCanvas');
  var ctx = drawCanvas.getContext('2d');
  var penBtn = document.getElementById('penToggleBtn');
  var drawDock = document.getElementById('drawDock');
  var clearDrawBtn = document.getElementById('clearDrawBtn');
  var closeDrawBtn = document.getElementById('closeDrawBtn');
  var penActive = false;
  var isDrawing = false;
  var penColor = '#DC2626';

  function resizeCanvas() {
    var dpr = window.devicePixelRatio || 1;
    var w = window.innerWidth;
    var h = window.innerHeight;
    drawCanvas.width = w * dpr;
    drawCanvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function togglePen(forceState) {
    penActive = typeof forceState === 'boolean' ? forceState : !penActive;
    drawCanvas.classList.toggle('drawing-active', penActive);
    drawDock.classList.toggle('visible', penActive);
    penBtn.classList.toggle('active', penActive);
  }

  penBtn.addEventListener('click', function () { togglePen(); });
  closeDrawBtn.addEventListener('click', function () { togglePen(false); });
  clearDrawBtn.addEventListener('click', function () {
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  });

  document.querySelectorAll('.color-dot').forEach(function (dot) {
    dot.addEventListener('click', function () {
      document.querySelectorAll('.color-dot').forEach(function (d) { d.classList.remove('selected'); });
      dot.classList.add('selected');
      penColor = dot.getAttribute('data-color');
    });
  });

  drawCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    isDrawing = true;
    drawCanvas.setPointerCapture(e.pointerId);
    ctx.beginPath();
    ctx.moveTo(e.clientX, e.clientY);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  });
  drawCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !isDrawing) return;
    ctx.lineTo(e.clientX, e.clientY);
    ctx.stroke();
  });
  function endStroke() {
    isDrawing = false;
  }
  drawCanvas.addEventListener('pointerup', endStroke);
  drawCanvas.addEventListener('pointercancel', endStroke);

  // Main Mode Tabs
  var currentMode = 'explore';
  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentMode = btn.getAttribute('data-mode');
      document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelectorAll('.mode-panel').forEach(function (p) { p.classList.remove('active'); });
      document.getElementById('mode-' + currentMode).classList.add('active');
      renderMath(document.getElementById('mode-' + currentMode));
    });
  });

  // Explore Subtabs
  document.querySelectorAll('.subtab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-subtab');
      document.querySelectorAll('.subtab-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelectorAll('.subpanel').forEach(function (p) { p.classList.remove('active'); });
      document.getElementById('sub-' + target).classList.add('active');
      renderMath(document.getElementById('sub-' + target));
    });
  });

  // ==================== LAB 1.1: SQUARES & BHASKARA ====================
  var sliderA = document.getElementById('sliderA');
  var sliderB = document.getElementById('sliderB');
  var pythSvg = document.getElementById('pythagorasSvg');
  var viewSquaresBtn = document.getElementById('viewSquaresBtn');
  var viewBhaskaraBtn = document.getElementById('viewBhaskaraBtn');
  var bhaskaraBar = document.getElementById('bhaskaraBar');
  var bhaskaraSlider = document.getElementById('bhaskaraSlider');
  var bhaskaraPct = document.getElementById('bhaskaraPct');
  var playBhaskaraBtn = document.getElementById('playBhaskaraBtn');
  var resetBhaskaraBtn = document.getElementById('resetBhaskaraBtn');
  var labViewMode = 'squares';
  var bhaskaraAnimId = null;

  function fmtNum(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(2);
  }

  function renderLab1() {
    var a = parseInt(sliderA.value, 10);
    var b = parseInt(sliderB.value, 10);
    var c2 = a * a + b * b;
    var c = Math.sqrt(c2);

    document.getElementById('valA').textContent = a + ' หน่วย';
    document.getElementById('valB').textContent = b + ' หน่วย';
    document.getElementById('areaA').textContent = a * a;
    document.getElementById('areaB').textContent = b * b;
    document.getElementById('areaC').textContent = c2;

    var fBox = document.getElementById('squaresFormulaBox');
    fBox.innerHTML = '$$a^2 + b^2 = ' + a + '^2 + ' + b + '^2 = ' + (a * a) + ' + ' + (b * b) + ' = ' + c2 + ' = c^2$$' +
      '<div style="text-align:center;font-weight:700;margin-top:4px;">ดังนั้น $c = \\sqrt{' + c2 + '} ' + (Number.isInteger(c) ? '= ' + c : '\\approx ' + c.toFixed(2)) + '$ หน่วย</div>';
    renderMath(fBox);

    if (labViewMode === 'squares') {
      drawSquaresView(a, b, c);
    } else {
      drawBhaskaraView(a, b, c, parseInt(bhaskaraSlider.value, 10) / 100);
    }
  }

  function drawSquaresView(a, b, c) {
    // Compute bounding box of triangle + 3 outer squares
    // Triangle vertices in math coords (y up):
    // Right angle at O=(0,0), A=(b,0), B=(0,a)
    // Square on b (bottom): (0,0)-(b,0)-(b,-b)-(0,-b)
    // Square on a (left): (0,0)-(0,a)-(-a,a)-(-a,0)
    // Square on c (hypotenuse from (0,a) to (b,0)):
    // Vector v = (b, -a), outward normal (a, b)
    // C1 = (0,a) + (a,b) = (a, a+b)
    // C2 = (b,0) + (a,b) = (a+b, b)
    var minX = -a;
    var maxX = a + b;
    var minY = -b;
    var maxY = a + b;
    var spanX = maxX - minX;
    var spanY = maxY - minY;
    var pad = 42;
    var W = 640, H = 500;
    var scale = Math.min((W - 2 * pad) / spanX, (H - 2 * pad) / spanY);
    var cx = (minX + maxX) / 2;
    var cy = (minY + maxY) / 2;

    function tx(x) { return W / 2 + (x - cx) * scale; }
    function ty(y) { return H / 2 - (y - cy) * scale; }

    var parts = [];
    // Square on a (left)
    var ax = tx(-a), ay = ty(a), aw = a * scale;
    parts.push('<rect x="' + ax + '" y="' + ay + '" width="' + aw + '" height="' + aw + '" fill="var(--accent-a-soft)" stroke="var(--accent-a)" stroke-width="2.5"/>');
    if (a <= 14) {
      for (var i = 1; i < a; i++) {
        parts.push('<line x1="' + tx(-a + i) + '" y1="' + ty(0) + '" x2="' + tx(-a + i) + '" y2="' + ty(a) + '" stroke="var(--accent-a)" stroke-opacity="0.35" stroke-width="1"/>');
        parts.push('<line x1="' + tx(-a) + '" y1="' + ty(i) + '" x2="' + tx(0) + '" y2="' + ty(i) + '" stroke="var(--accent-a)" stroke-opacity="0.35" stroke-width="1"/>');
      }
    }
    parts.push('<text x="' + tx(-a / 2) + '" y="' + ty(a / 2) + '" text-anchor="middle" dominant-baseline="middle" fill="var(--accent-a)" font-weight="700" font-size="16">a² = ' + (a * a) + '</text>');

    // Square on b (bottom)
    var bx = tx(0), by = ty(0), bw = b * scale;
    parts.push('<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bw + '" fill="var(--accent-b-soft)" stroke="var(--accent-b)" stroke-width="2.5"/>');
    if (b <= 14) {
      for (var j = 1; j < b; j++) {
        parts.push('<line x1="' + tx(j) + '" y1="' + ty(0) + '" x2="' + tx(j) + '" y2="' + ty(-b) + '" stroke="var(--accent-b)" stroke-opacity="0.35" stroke-width="1"/>');
        parts.push('<line x1="' + tx(0) + '" y1="' + ty(-j) + '" x2="' + tx(b) + '" y2="' + ty(-j) + '" stroke="var(--accent-b)" stroke-opacity="0.35" stroke-width="1"/>');
      }
    }
    parts.push('<text x="' + tx(b / 2) + '" y="' + ty(-b / 2) + '" text-anchor="middle" dominant-baseline="middle" fill="var(--accent-b)" font-weight="700" font-size="16">b² = ' + (b * b) + '</text>');

    // Square on c (hypotenuse)
    var p1 = tx(0) + ',' + ty(a);
    var p2 = tx(b) + ',' + ty(0);
    var p3 = tx(a + b) + ',' + ty(b);
    var p4 = tx(a) + ',' + ty(a + b);
    parts.push('<polygon points="' + p1 + ' ' + p2 + ' ' + p3 + ' ' + p4 + '" fill="var(--accent-c-soft)" stroke="var(--accent-c)" stroke-width="2.5"/>');
    var cMidX = (0 + b + a + b + a) / 4;
    var cMidY = (a + 0 + b + a + b) / 4;
    parts.push('<text x="' + tx(cMidX) + '" y="' + ty(cMidY) + '" text-anchor="middle" dominant-baseline="middle" fill="var(--accent-c)" font-weight="700" font-size="17">c² = ' + (a * a + b * b) + '</text>');

    // Right Triangle
    parts.push('<polygon points="' + tx(0) + ',' + ty(0) + ' ' + tx(b) + ',' + ty(0) + ' ' + tx(0) + ',' + ty(a) + '" fill="var(--surface)" stroke="var(--text)" stroke-width="3"/>');
    // Right angle marker
    var m = Math.min(16, Math.min(a, b) * scale * 0.35);
    parts.push('<polyline points="' + (tx(0) + m) + ',' + ty(0) + ' ' + (tx(0) + m) + ',' + (ty(0) - m) + ' ' + tx(0) + ',' + (ty(0) - m) + '" fill="none" stroke="var(--text)" stroke-width="2"/>');

    // Side labels
    parts.push('<text x="' + (tx(0) + 12) + '" y="' + ty(a / 2) + '" fill="var(--accent-a)" font-weight="700" font-size="14">a=' + a + '</text>');
    parts.push('<text x="' + tx(b / 2) + '" y="' + (ty(0) - 8) + '" text-anchor="middle" fill="var(--accent-b)" font-weight="700" font-size="14">b=' + b + '</text>');
    parts.push('<text x="' + tx(b / 2 + 0.35) + '" y="' + ty(a / 2 + 0.35) + '" fill="var(--accent-c)" font-weight="700" font-size="14">c=' + fmtNum(c) + '</text>');

    pythSvg.innerHTML = parts.join('');
  }

  function drawBhaskaraView(a, b, c, t) {
    // Classic (a+b) x (a+b) dissection proof (Bhaskara / Zhoubi Suanjing):
    // Outer square of side S = a + b, from (0,0) to (S,S) in math coords.
    // t = 0: 4 right triangles in corners leave central c^2 tilted square.
    // t = 1: 2 pairs of triangles slide together into two a*b rectangles, leaving a^2 and b^2 squares!
    var S = a + b;
    var W = 640, H = 500, pad = 48;
    var scale = Math.min((W - 2 * pad) / S, (H - 2 * pad) / S);
    var ox = (W - S * scale) / 2;
    var oy = (H - S * scale) / 2;
    function sx(x) { return ox + x * scale; }
    function sy(y) { return oy + (S - y) * scale; }

    function polyStr(pts) {
      return pts.map(function (p) { return sx(p[0]) + ',' + sy(p[1]); }).join(' ');
    }

    // Smooth easing
    var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    // Triangle 1 (bottom-left): stays fixed at (0,0), (b,0), (0,a)
    var t1 = [[0, 0], [b, 0], [0, a]];
    // Triangle 2 (bottom-right): starts at (b,0),(S,0),(S,b) -> slides up-left by (-b, a) to form rectangle with T1?
    // Wait: T1 has legs b (horiz), a (vert).
    // Rectangle 1 of size b x a at bottom-left: (0,0)-(b,0)-(b,a)-(0,a). Second triangle is (b,0)-(b,a)-(0,a).
    // Let's check: at t=0:
    // T1: (0,0), (b,0), (0,a)
    // T2: (b,0), (S,0), (S,b)  -> legs: horiz=a, vert=b
    // T3: (S,b), (S,S), (a,S)  -> legs: vert=a, horiz=b
    // T4: (a,S), (0,S), (0,a)  -> legs: horiz=a, vert=b
    // At t=1 (target: bottom-left a x b? No, let's leave bottom-left a x a? Or bottom-left b x a rectangle!):
    // At t=1:
    // T1 stays at (0,0), (b,0), (0,a).
    // T3 translates by (-b, -b) to (a,0), (a,a), (0,a) -> wait T3 is (S,b),(S,S),(a,S). Subtract (b,b): (a,0)? No, S-b=a, b-b=0 -> (a,0)? No, (a+b - b, b - b) = (a,0), (a, a), (0, a)? Wait: T3 has horiz leg b (from S to a) and vert leg a (from b to S).
    // Subtract (b, b) from T3:
    // (S,b)-(b,b) = (a,0)? Wait: (S-b, b-b) = (a,0). No, we want it to pair with T1 (0,0),(b,0),(0,a) to make rectangle (0,0)-(b,0)-(b,a)-(0,a).
    // The complement of T1 in that rectangle is (b,0), (b,a), (0,a), which has legs b (horiz at top) and a (vert at right).
    // T3's vertices are (S,b), (S,S), (a,S). Subtract (a, b):
    // (S-a, b-b) = (b, 0)
    // (S-a, S-b) = (b, a)
    // (a-a, S-b) = (0, a)
    // YES! T3 translates by (-a, -b) to form the b x a rectangle with T1!
    // Now for T2 and T4:
    // T2 is (b,0), (S,0), (S,b). Translate by (0, a):
    // (b, a), (S, a), (S, S)
    // T4 is (a,S), (0,S), (0,a). Translate by (b, 0):
    // (S, S), (b, S), (b, a)
    // Together T2' and T4' form the rectangle [b..S] x [a..S] of width a and height b!
    // What is left uncovered in [0..S] x [0..S]?
    // 1) [0..b] x [a..S] -> width b, height b -> b^2!
    // 2) [b..S] x [0..a] -> width a, height a -> a^2!
    // That is clean, zero rotation, pure translation, and 100% mathematically exact!

    function lerpPts(pStart, pEnd, u) {
      return pStart.map(function (pt, idx) {
        return [pt[0] + (pEnd[idx][0] - pt[0]) * u, pt[1] + (pEnd[idx][1] - pt[1]) * u];
      });
    }

    var t2Start = [[b, 0], [S, 0], [S, b]];
    var t2End = [[b, a], [S, a], [S, S]];

    var t3Start = [[S, b], [S, S], [a, S]];
    var t3End = [[b, 0], [b, a], [0, a]];

    var t4Start = [[a, S], [0, S], [0, a]];
    var t4End = [[S, S], [b, S], [b, a]];

    var t2 = lerpPts(t2Start, t2End, e);
    var t3 = lerpPts(t3Start, t3End, e);
    var t4 = lerpPts(t4Start, t4End, e);

    var parts = [];
    // Outer square background
    parts.push('<rect x="' + sx(0) + '" y="' + sy(S) + '" width="' + (S * scale) + '" height="' + (S * scale) + '" fill="var(--surface)" stroke="var(--border)" stroke-width="2"/>');

    // Exposed c^2 when t < 0.5
    if (e < 0.25) {
      var cOp = 1 - e * 4;
      var cPoly = [[b, 0], [S, b], [a, S], [0, a]];
      parts.push('<polygon points="' + polyStr(cPoly) + '" fill="var(--accent-c-soft)" fill-opacity="' + cOp + '" stroke="var(--accent-c)" stroke-opacity="' + cOp + '" stroke-width="2"/>');
      parts.push('<text x="' + sx(S / 2) + '" y="' + sy(S / 2) + '" text-anchor="middle" dominant-baseline="middle" fill="var(--accent-c)" fill-opacity="' + cOp + '" font-weight="700" font-size="20">c² = ' + (a * a + b * b) + '</text>');
    }

    // Exposed a^2 and b^2 when t > 0.75
    if (e > 0.75) {
      var abOp = (e - 0.75) * 4;
      parts.push('<rect x="' + sx(0) + '" y="' + sy(S) + '" width="' + (b * scale) + '" height="' + (b * scale) + '" fill="var(--accent-b-soft)" fill-opacity="' + abOp + '" stroke="var(--accent-b)" stroke-opacity="' + abOp + '" stroke-width="2"/>');
      parts.push('<text x="' + sx(b / 2) + '" y="' + sy(a + b / 2) + '" text-anchor="middle" dominant-baseline="middle" fill="var(--accent-b)" fill-opacity="' + abOp + '" font-weight="700" font-size="18">b² = ' + (b * b) + '</text>');

      parts.push('<rect x="' + sx(b) + '" y="' + sy(a) + '" width="' + (a * scale) + '" height="' + (a * scale) + '" fill="var(--accent-a-soft)" fill-opacity="' + abOp + '" stroke="var(--accent-a)" stroke-opacity="' + abOp + '" stroke-width="2"/>');
      parts.push('<text x="' + sx(b + a / 2) + '" y="' + sy(a / 2) + '" text-anchor="middle" dominant-baseline="middle" fill="var(--accent-a)" fill-opacity="' + abOp + '" font-weight="700" font-size="18">a² = ' + (a * a) + '</text>');
    }

    // 4 congruent right triangles
    [t1, t2, t3, t4].forEach(function (tri) {
      parts.push('<polygon points="' + polyStr(tri) + '" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2.2"/>');
    });

    // Outer border
    parts.push('<rect x="' + sx(0) + '" y="' + sy(S) + '" width="' + (S * scale) + '" height="' + (S * scale) + '" fill="none" stroke="var(--text)" stroke-width="2.5"/>');
    parts.push('<text x="' + sx(S / 2) + '" y="' + (sy(S) - 12) + '" text-anchor="middle" fill="var(--text-muted)" font-weight="600" font-size="13">จัตุรัสใหญ่ยาวด้านละ a + b = ' + S + ' (พื้นที่ว่างคงเดิมเสมอ)</text>');

    pythSvg.innerHTML = parts.join('');
  }

  sliderA.addEventListener('input', renderLab1);
  sliderB.addEventListener('input', renderLab1);

  document.querySelectorAll('.triple-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.triple-preset').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      sliderA.value = btn.getAttribute('data-a');
      sliderB.value = btn.getAttribute('data-b');
      renderLab1();
    });
  });

  viewSquaresBtn.addEventListener('click', function () {
    labViewMode = 'squares';
    viewSquaresBtn.classList.add('active');
    viewBhaskaraBtn.classList.remove('active');
    bhaskaraBar.style.display = 'none';
    if (bhaskaraAnimId) cancelAnimationFrame(bhaskaraAnimId);
    renderLab1();
  });

  viewBhaskaraBtn.addEventListener('click', function () {
    labViewMode = 'bhaskara';
    viewBhaskaraBtn.classList.add('active');
    viewSquaresBtn.classList.remove('active');
    bhaskaraBar.style.display = 'flex';
    renderLab1();
  });

  bhaskaraSlider.addEventListener('input', function () {
    bhaskaraPct.textContent = bhaskaraSlider.value + '%';
    renderLab1();
  });

  resetBhaskaraBtn.addEventListener('click', function () {
    if (bhaskaraAnimId) cancelAnimationFrame(bhaskaraAnimId);
    bhaskaraSlider.value = 0;
    bhaskaraPct.textContent = '0%';
    renderLab1();
  });

  playBhaskaraBtn.addEventListener('click', function () {
    if (bhaskaraAnimId) cancelAnimationFrame(bhaskaraAnimId);
    var startVal = parseInt(bhaskaraSlider.value, 10);
    if (startVal >= 100) startVal = 0;
    var startTime = null;
    var duration = 1800 * ((100 - startVal) / 100);
    function step(ts) {
      if (!startTime) startTime = ts;
      var p = Math.min(1, (ts - startTime) / Math.max(200, duration));
      var val = Math.round(startVal + (100 - startVal) * p);
      bhaskaraSlider.value = val;
      bhaskaraPct.textContent = val + '%';
      renderLab1();
      if (p < 1) {
        bhaskaraAnimId = requestAnimationFrame(step);
      }
    }
    bhaskaraAnimId = requestAnimationFrame(step);
  });

  // ==================== LAB 1.2: CONVERSE ====================
  var convA = document.getElementById('convA');
  var convB = document.getElementById('convB');
  var convC = document.getElementById('convC');
  var convSvg = document.getElementById('converseSvg');

  function renderConverse() {
    var a = parseInt(convA.value, 10);
    var b = parseInt(convB.value, 10);
    var c = parseInt(convC.value, 10);
    document.getElementById('convValA').textContent = a;
    document.getElementById('convValB').textContent = b;
    document.getElementById('convValC').textContent = c;

    // Sort so longest is tested properly
    var sides = [a, b, c].sort(function (x, y) { return x - y; });
    var s1 = sides[0], s2 = sides[1], sMax = sides[2];
    var sumSq = s1 * s1 + s2 * s2;
    var maxSq = sMax * sMax;

    var banner = document.getElementById('converseResultBanner');
    var fBox = document.getElementById('converseFormulaBox');
    var W = 640, H = 440;

    if (s1 + s2 <= sMax) {
      banner.className = 'status-banner status-invalid';
      banner.textContent = 'ไม่สามารถสร้างรูปสามเหลี่ยมได้ (เพราะ ' + s1 + ' + ' + s2 + ' <= ' + sMax + ')';
      fBox.innerHTML = 'เงื่อนไขการสร้างรูปสามเหลี่ยม: ผลบวกของด้านสั้นสองด้านต้องมากกว่าด้านที่ยาวที่สุด ($' + s1 + ' + ' + s2 + ' = ' + (s1 + s2) + ' \\le ' + sMax + '$)';
      renderMath(fBox);

      // Draw broken segments
      var scale = 320 / sMax;
      var x0 = 160, yBase = 260;
      var xEnd = x0 + sMax * scale;
      convSvg.innerHTML =
        '<line x1="' + x0 + '" y1="' + yBase + '" x2="' + xEnd + '" y2="' + yBase + '" stroke="var(--accent-c)" stroke-width="6" stroke-linecap="round"/>' +
        '<text x="' + (x0 + (sMax * scale) / 2) + '" y="' + (yBase + 28) + '" text-anchor="middle" fill="var(--accent-c)" font-weight="700" font-size="16">ด้านยาวสุด = ' + sMax + '</text>' +
        '<line x1="' + x0 + '" y1="' + (yBase - 36) + '" x2="' + (x0 + s1 * scale) + '" y2="' + (yBase - 36) + '" stroke="var(--accent-a)" stroke-width="6" stroke-linecap="round"/>' +
        '<line x1="' + (xEnd - s2 * scale) + '" y1="' + (yBase - 36) + '" x2="' + xEnd + '" y2="' + (yBase - 36) + '" stroke="var(--accent-b)" stroke-width="6" stroke-linecap="round"/>' +
        '<text x="' + (W / 2) + '" y="140" text-anchor="middle" fill="var(--danger)" font-weight="700" font-size="18">สองด้านสั้นต่อกันไม่ถึง (ขาดอีก ' + (sMax - (s1 + s2)) + ' หน่วย)</text>';
      return;
    }

    // Valid triangle! Place sMax at bottom: P1=(0,0), P2=(sMax,0), find P3=(px, py)
    // px = (s1^2 + sMax^2 - s2^2) / (2 * sMax)
    var px = (s1 * s1 + sMax * sMax - s2 * s2) / (2 * sMax);
    var py = Math.sqrt(Math.max(0, s1 * s1 - px * px));
    var angleDeg = Math.acos((sumSq - maxSq) / (2 * s1 * s2)) * 180 / Math.PI;

    if (maxSq === sumSq) {
      banner.className = 'status-banner status-right';
      banner.textContent = 'รูปสามเหลี่ยมมุมฉาก (มุมตรงข้ามด้านยาวสุด = 90°)';
    } else if (maxSq < sumSq) {
      banner.className = 'status-banner status-acute';
      banner.textContent = 'รูปสามเหลี่ยมมุมแหลม (มุมตรงข้ามด้านยาวสุด ≈ ' + angleDeg.toFixed(1) + '°)';
    } else {
      banner.className = 'status-banner status-obtuse';
      banner.textContent = 'รูปสามเหลี่ยมมุมป้าน (มุมตรงข้ามด้านยาวสุด ≈ ' + angleDeg.toFixed(1) + '°)';
    }

    var cmpSign = maxSq === sumSq ? '=' : (maxSq < sumSq ? '<' : '>');
    fBox.innerHTML = 'ด้านยาวที่สุดคือ $' + sMax + '$ จะได้ $' + sMax + '^2 = ' + maxSq + '$<br/>' +
      'อีกสองด้าน: $' + s1 + '^2 + ' + s2 + '^2 = ' + (s1 * s1) + ' + ' + (s2 * s2) + ' = ' + sumSq + '$<br/>' +
      '$$c_{\\max}^2 \\; ' + cmpSign + ' \\; a^2 + b^2 \\quad (' + maxSq + ' \\; ' + cmpSign + ' \\; ' + sumSq + ')$$';
    renderMath(fBox);

    var pad = 65;
    var scaleT = Math.min((W - 2 * pad) / sMax, (H - 2 * pad) / Math.max(py, 2));
    var ox = (W - sMax * scaleT) / 2;
    var oy = H - 80;

    var X1 = ox, Y1 = oy;
    var X2 = ox + sMax * scaleT, Y2 = oy;
    var X3 = ox + px * scaleT, Y3 = oy - py * scaleT;

    var svgHtml = '<polygon points="' + X1 + ',' + Y1 + ' ' + X2 + ',' + Y2 + ' ' + X3 + ',' + Y3 + '" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="3"/>';

    // Angle arc at P3
    svgHtml += '<circle cx="' + X3 + '" cy="' + Y3 + '" r="5" fill="var(--danger)"/>';
    svgHtml += '<text x="' + X3 + '" y="' + (Y3 - 14) + '" text-anchor="middle" fill="var(--text)" font-weight="700" font-size="14">มุมตรงข้าม = ' + angleDeg.toFixed(1) + '°</text>';

    // Side labels
    svgHtml += '<text x="' + ((X1 + X2) / 2) + '" y="' + (Y1 + 26) + '" text-anchor="middle" fill="var(--accent-c)" font-weight="700" font-size="16">ด้านยาวสุด = ' + sMax + '</text>';
    svgHtml += '<text x="' + ((X1 + X3) / 2 - 14) + '" y="' + ((Y1 + Y3) / 2) + '" text-anchor="end" fill="var(--accent-a)" font-weight="700" font-size="15">' + s1 + '</text>';
    svgHtml += '<text x="' + ((X2 + X3) / 2 + 14) + '" y="' + ((Y2 + Y3) / 2) + '" text-anchor="start" fill="var(--accent-b)" font-weight="700" font-size="15">' + s2 + '</text>';

    convSvg.innerHTML = svgHtml;
  }

  [convA, convB, convC].forEach(function (el) { el.addEventListener('input', renderConverse); });
  document.querySelectorAll('.conv-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      convA.value = btn.getAttribute('data-a');
      convB.value = btn.getAttribute('data-b');
      convC.value = btn.getAttribute('data-c');
      renderConverse();
    });
  });

  // ==================== LAB 1.3: REAL-WORLD APPS ====================
  var appScene = 'ladder';
  var appSlider1 = document.getElementById('appSlider1');
  var appSlider2 = document.getElementById('appSlider2');
  var appSvg = document.getElementById('appSvg');

  function configureAppScene(scene) {
    appScene = scene;
    if (scene === 'ladder') {
      document.getElementById('appSceneTitle').textContent = 'สถานการณ์ที่ 1: บันไดพาดกำแพง';
      document.getElementById('appLabel1').textContent = 'ระยะโคนบันไดถึงกำแพง (a)';
      document.getElementById('appLabel2').textContent = 'ความยาวบันได (c)';
      appSlider1.min = 1; appSlider1.max = 10; appSlider1.value = 3;
      appSlider2.min = 2; appSlider2.max = 15; appSlider2.value = 5;
    } else if (scene === 'distance') {
      document.getElementById('appSceneTitle').textContent = 'สถานการณ์ที่ 2: ระยะทางขวางและแนวตั้ง';
      document.getElementById('appLabel1').textContent = 'เดินไปทางทิศตะวันออก (Δx)';
      document.getElementById('appLabel2').textContent = 'เดินขึ้นทางทิศเหนือ (Δy)';
      appSlider1.min = 1; appSlider1.max = 15; appSlider1.value = 6;
      appSlider2.min = 1; appSlider2.max = 15; appSlider2.value = 8;
    } else {
      document.getElementById('appSceneTitle').textContent = 'สถานการณ์ที่ 3: เส้นทแยงมุมจอภาพ / สี่เหลี่ยม';
      document.getElementById('appLabel1').textContent = 'ความกว้าง (w)';
      document.getElementById('appLabel2').textContent = 'ความสูง (h)';
      appSlider1.min = 2; appSlider1.max = 20; appSlider1.value = 12;
      appSlider2.min = 2; appSlider2.max = 16; appSlider2.value = 9;
    }
    renderAppScene();
  }

  function renderAppScene() {
    var v1 = parseFloat(appSlider1.value);
    var v2 = parseFloat(appSlider2.value);
    var fBox = document.getElementById('appFormulaBox');
    var unit = appScene === 'diagonal' ? ' นิ้ว' : ' ม.';

    if (appScene === 'ladder') {
      if (v1 >= v2) {
        v1 = Math.max(1, v2 - 0.5);
        appSlider1.value = v1;
      }
      document.getElementById('appVal1').textContent = v1 + unit;
      document.getElementById('appVal2').textContent = v2 + unit;
      var h = Math.sqrt(v2 * v2 - v1 * v1);
      fBox.innerHTML = '$$h = \\sqrt{c^2 - a^2} = \\sqrt{' + v2 + '^2 - ' + v1 + '^2} = \\sqrt{' + (v2 * v2 - v1 * v1).toFixed(2) + '} \\approx ' + h.toFixed(2) + '\\text{ ม.}$$';
      renderMath(fBox);

      var sc = 24;
      var wx = 170, gy = 360;
      var bx = wx + v1 * sc, ty = gy - h * sc;
      appSvg.innerHTML =
        '<rect x="' + (wx - 36) + '" y="50" width="36" height="' + (gy - 50) + '" fill="var(--surface-alt)" stroke="var(--border)" stroke-width="2"/>' +
        '<line x1="60" y1="' + gy + '" x2="580" y2="' + gy + '" stroke="var(--text)" stroke-width="3"/>' +
        '<polygon points="' + wx + ',' + gy + ' ' + bx + ',' + gy + ' ' + wx + ',' + ty + '" fill="var(--primary-soft)" stroke="none"/>' +
        '<line x1="' + wx + '" y1="' + gy + '" x2="' + wx + '" y2="' + ty + '" stroke="var(--accent-b)" stroke-width="4"/>' +
        '<line x1="' + wx + '" y1="' + gy + '" x2="' + bx + '" y2="' + gy + '" stroke="var(--accent-a)" stroke-width="4"/>' +
        '<line x1="' + bx + '" y1="' + gy + '" x2="' + wx + '" y2="' + ty + '" stroke="var(--accent-c)" stroke-width="7" stroke-linecap="round"/>' +
        '<rect x="' + wx + '" y="' + (gy - 16) + '" width="16" height="16" fill="none" stroke="var(--text)" stroke-width="2"/>' +
        '<text x="' + ((wx + bx) / 2) + '" y="' + (gy + 26) + '" text-anchor="middle" fill="var(--accent-a)" font-weight="700">a = ' + v1 + ' ม.</text>' +
        '<text x="' + (wx - 48) + '" y="' + ((gy + ty) / 2) + '" text-anchor="end" fill="var(--accent-b)" font-weight="700">h ≈ ' + h.toFixed(2) + ' ม.</text>' +
        '<text x="' + ((wx + bx) / 2 + 18) + '" y="' + ((gy + ty) / 2 - 10) + '" fill="var(--accent-c)" font-weight="700">บันได c = ' + v2 + ' ม.</text>';
    } else if (appScene === 'distance') {
      document.getElementById('appVal1').textContent = v1 + ' ม.';
      document.getElementById('appVal2').textContent = v2 + ' ม.';
      var d = Math.sqrt(v1 * v1 + v2 * v2);
      fBox.innerHTML = '$$d = \\sqrt{\\Delta x^2 + \\Delta y^2} = \\sqrt{' + v1 + '^2 + ' + v2 + '^2} = \\sqrt{' + (v1 * v1 + v2 * v2).toFixed(2) + '} \\approx ' + d.toFixed(2) + '\\text{ ม.}$$';
      renderMath(fBox);

      var scD = 18;
      var x0 = 150, y0 = 360;
      var x1 = x0 + v1 * scD, y1 = y0 - v2 * scD;
      appSvg.innerHTML =
        '<polygon points="' + x0 + ',' + y0 + ' ' + x1 + ',' + y0 + ' ' + x1 + ',' + y1 + '" fill="var(--primary-soft)"/>' +
        '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '" stroke="var(--accent-a)" stroke-width="4"/>' +
        '<line x1="' + x1 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y1 + '" stroke="var(--accent-b)" stroke-width="4"/>' +
        '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y1 + '" stroke="var(--accent-c)" stroke-width="4" stroke-dasharray="8 5"/>' +
        '<circle cx="' + x0 + '" cy="' + y0 + '" r="6" fill="var(--text)"/>' +
        '<circle cx="' + x1 + '" cy="' + y1 + '" r="6" fill="var(--danger)"/>' +
        '<text x="' + (x0 - 10) + '" y="' + (y0 + 24) + '" fill="var(--text)" font-weight="700">จุดเริ่มต้น</text>' +
        '<text x="' + (x1 + 10) + '" y="' + y1 + '" fill="var(--danger)" font-weight="700">จุดหมาย</text>' +
        '<text x="' + ((x0 + x1) / 2) + '" y="' + (y0 + 24) + '" text-anchor="middle" fill="var(--accent-a)" font-weight="700">ตะวันออก ' + v1 + ' ม.</text>' +
        '<text x="' + (x1 + 12) + '" y="' + ((y0 + y1) / 2) + '" fill="var(--accent-b)" font-weight="700">เหนือ ' + v2 + ' ม.</text>' +
        '<text x="' + ((x0 + x1) / 2 - 14) + '" y="' + ((y0 + y1) / 2 - 10) + '" text-anchor="end" fill="var(--accent-c)" font-weight="700">ระยะตรง ≈ ' + d.toFixed(2) + ' ม.</text>';
    } else {
      document.getElementById('appVal1').textContent = v1 + unit;
      document.getElementById('appVal2').textContent = v2 + unit;
      var diag = Math.sqrt(v1 * v1 + v2 * v2);
      fBox.innerHTML = '$$d = \\sqrt{w^2 + h^2} = \\sqrt{' + v1 + '^2 + ' + v2 + '^2} = \\sqrt{' + (v1 * v1 + v2 * v2).toFixed(2) + '} \\approx ' + diag.toFixed(2) + '\\text{ นิ้ว}$$';
      renderMath(fBox);

      var scR = 16;
      var rx = (640 - v1 * scR) / 2, ry = (440 - v2 * scR) / 2;
      var rw = v1 * scR, rh = v2 * scR;
      appSvg.innerHTML =
        '<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="8" fill="var(--primary-soft)" stroke="var(--text)" stroke-width="3"/>' +
        '<line x1="' + rx + '" y1="' + (ry + rh) + '" x2="' + (rx + rw) + '" y2="' + ry + '" stroke="var(--accent-c)" stroke-width="4"/>' +
        '<text x="' + (rx + rw / 2) + '" y="' + (ry + rh + 26) + '" text-anchor="middle" fill="var(--accent-a)" font-weight="700">กว้าง w = ' + v1 + ' นิ้ว</text>' +
        '<text x="' + (rx + rw + 12) + '" y="' + (ry + rh / 2) + '" fill="var(--accent-b)" font-weight="700">สูง h = ' + v2 + ' นิ้ว</text>' +
        '<text x="' + (rx + rw / 2) + '" y="' + (ry + rh / 2 - 10) + '" text-anchor="middle" fill="var(--accent-c)" font-weight="700" font-size="16">เส้นทแยงมุม ≈ ' + diag.toFixed(2) + ' นิ้ว</text>';
    }
  }

  appSlider1.addEventListener('input', renderAppScene);
  appSlider2.addEventListener('input', renderAppScene);
  document.querySelectorAll('.app-scene-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.app-scene-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      configureAppScene(btn.getAttribute('data-scene'));
    });
  });

  // ==================== MODE 2: CLASSROOM QUIZ ====================
  var quizHistory = [];
  var quizIdx = -1;
  var answerRevealed = false;

  var triplesPool = lessonExamples.triplesPool();

  function generateQuizItem(topic) {
    if (topic === 'all') {
      var topics = ['hyp', 'leg', 'converse', 'word'];
      topic = topics[Math.floor(Math.random() * topics.length)];
    }
    var t = triplesPool[Math.floor(Math.random() * triplesPool.length)];
    var a = t[0], b = t[1], c = t[2];

    if (topic === 'hyp') {
      return {
        badge: 'หาด้านตรงข้ามมุมฉาก (c)',
        question: 'รูปสามเหลี่ยมมุมฉากมีด้านประกอบมุมฉากยาว $' + a + '$ หน่วย และ $' + b + '$ หน่วย จงหาความยาวด้านตรงข้ามมุมฉาก $c$',
        svg: makeRightTriSvg(a, b, '?'),
        answer: 'คำตอบ: $c = ' + c + '$ หน่วย',
        steps: '$$c^2 = ' + a + '^2 + ' + b + '^2 = ' + (a * a) + ' + ' + (b * b) + ' = ' + (c * c) + ' \\implies c = \\sqrt{' + (c * c) + '} = ' + c + '$$'
      };
    }
    if (topic === 'leg') {
      var askA = Math.random() < 0.5;
      var known = askA ? b : a;
      var missing = askA ? a : b;
      return {
        badge: 'หาด้านประกอบมุมฉาก',
        question: 'รูปสามเหลี่ยมมุมฉากมีด้านตรงข้ามมุมฉากยาว $' + c + '$ ซม. และด้านประกอบมุมฉากด้านหนึ่งยาว $' + known + '$ ซม. ด้านที่เหลือยาวเท่าใด',
        svg: makeRightTriSvg(askA ? '?' : a, askA ? b : '?', c),
        answer: 'คำตอบ: $' + missing + '$ เซนติเมตร',
        steps: '$$x^2 = ' + c + '^2 - ' + known + '^2 = ' + (c * c) + ' - ' + (known * known) + ' = ' + (missing * missing) + ' \\implies x = ' + missing + '$$'
      };
    }
    if (topic === 'converse') {
      var kind = Math.floor(Math.random() * 3); // 0=right, 1=acute, 2=obtuse
      var s1 = a, s2 = b, s3 = c;
      var label, sign, desc;
      if (kind === 0) {
        label = 'เป็นรูปสามเหลี่ยมมุมฉาก';
        sign = '=';
        desc = 'เท่ากันพอดี';
      } else if (kind === 1) {
        s3 = c - 1;
        label = 'เป็นรูปสามเหลี่ยมมุมแหลม';
        sign = '<';
        desc = 'น้อยกว่า';
      } else {
        s3 = c + 1;
        label = 'เป็นรูปสามเหลี่ยมมุมป้าน';
        sign = '>';
        desc = 'มากกว่า';
      }
      return {
        badge: 'บทกลับของทฤษฎีบทพีทาโกรัส',
        question: 'รูปสามเหลี่ยมที่มีด้านยาว $' + s1 + ', ' + s2 + ', ' + s3 + '$ หน่วย เป็นรูปสามเหลี่ยมชนิดใด (มุมฉาก / มุมแหลม / มุมป้าน)',
        svg: '<polygon points="160,210 400,210 250,60" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="3"/>' +
             '<text x="280" y="236" text-anchor="middle" fill="var(--accent-c)" font-weight="700" font-size="16">' + s3 + '</text>' +
             '<text x="190" y="130" text-anchor="end" fill="var(--accent-a)" font-weight="700" font-size="16">' + s1 + '</text>' +
             '<text x="340" y="130" text-anchor="start" fill="var(--accent-b)" font-weight="700" font-size="16">' + s2 + '</text>',
        answer: 'คำตอบ: ' + label,
        steps: '$$c^2 = ' + s3 + '^2 = ' + (s3 * s3) + ', \\quad a^2 + b^2 = ' + s1 + '^2 + ' + s2 + '^2 = ' + (s1 * s1 + s2 * s2) + '$$' +
               'เนื่องจาก $' + (s3 * s3) + ' ' + sign + ' ' + (s1 * s1 + s2 * s2) + '$ (' + desc + ') ดังนั้น <strong>' + label + '</strong>'
      };
    }
    // Word problem
    return {
      badge: 'โจทย์ปัญหาประยุกต์',
      question: 'บันไดยาว $' + c + '$ เมตร พาดกำแพงโดยวางโคนบันไดห่างจากกำแพง $' + a + '$ เมตร ปลายบันไดจะอยู่สูงจากพื้นกี่เมตร',
      svg: makeRightTriSvg('h = ?', a, c),
      answer: 'คำตอบ: สูงจากพื้น $' + b + '$ เมตร',
      steps: '$$h^2 = ' + c + '^2 - ' + a + '^2 = ' + (c * c) + ' - ' + (a * a) + ' = ' + (b * b) + ' \\implies h = ' + b + '\\text{ เมตร}$$'
    };
  }

  function makeRightTriSvg(lblA, lblB, lblC) {
    return '<polygon points="180,210 380,210 180,55" fill="var(--primary-soft)" stroke="var(--text)" stroke-width="3"/>' +
           '<rect x="180" y="192" width="18" height="18" fill="none" stroke="var(--text)" stroke-width="2"/>' +
           '<text x="166" y="135" text-anchor="end" fill="var(--accent-a)" font-weight="700" font-size="17">' + lblA + '</text>' +
           '<text x="280" y="236" text-anchor="middle" fill="var(--accent-b)" font-weight="700" font-size="17">' + lblB + '</text>' +
           '<text x="295" y="122" fill="var(--accent-c)" font-weight="700" font-size="17">' + lblC + '</text>';
  }

  function renderQuiz() {
    var q = quizHistory[quizIdx];
    document.getElementById('quizCategoryBadge').textContent = q.badge;
    document.getElementById('quizCounter').textContent = 'ข้อที่ ' + (quizIdx + 1);
    document.getElementById('quizQuestionText').innerHTML = q.question;
    document.getElementById('quizSvg').innerHTML = q.svg;
    document.getElementById('quizSolutionBody').innerHTML =
      '<div style="font-size:1.15rem;font-weight:700;color:var(--success);margin-bottom:6px;">' + q.answer + '</div>' +
      '<div>' + q.steps + '</div>';

    setQuizRevealed(false);
    renderMath(document.getElementById('mode-quiz'));
  }

  function setQuizRevealed(flag) {
    answerRevealed = flag;
    var card = document.getElementById('quizAnswerCard');
    var hiddenPrompt = document.getElementById('quizHiddenPrompt');
    var solBody = document.getElementById('quizSolutionBody');
    var toggleBtn = document.getElementById('toggleAnswerBtn');
    card.classList.toggle('revealed', flag);
    hiddenPrompt.style.display = flag ? 'none' : 'block';
    solBody.style.display = flag ? 'block' : 'none';
    toggleBtn.textContent = flag ? 'ซ่อนคำตอบ (Space)' : 'เฉลยคำตอบ (Space)';
  }

  function nextNewQuiz() {
    var topic = document.getElementById('quizTopicFilter').value;
    quizHistory = quizHistory.slice(0, quizIdx + 1);
    quizHistory.push(generateQuizItem(topic));
    quizIdx = quizHistory.length - 1;
    renderQuiz();
  }

  document.getElementById('newQuizBtn').addEventListener('click', nextNewQuiz);
  document.getElementById('quizTopicFilter').addEventListener('change', nextNewQuiz);
  document.getElementById('toggleAnswerBtn').addEventListener('click', function () {
    setQuizRevealed(!answerRevealed);
  });
  document.getElementById('prevQuizBtn').addEventListener('click', function () {
    if (quizIdx > 0) {
      quizIdx--;
      renderQuiz();
    } else {
      showToast('นี่คือข้อแรกแล้ว');
    }
  });

  // Keyboard Shortcuts in Quiz Mode (Space = toggle answer, R = new question)
  document.addEventListener('keydown', function (e) {
    if (currentMode !== 'quiz') return;
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      setQuizRevealed(!answerRevealed);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      nextNewQuiz();
    }
  });

  // Initial render
  renderLab1();
  renderConverse();
  configureAppScene('ladder');
  nextNewQuiz();
  renderMath(document.body);
})();

window.KruLessonLoaded = true;
