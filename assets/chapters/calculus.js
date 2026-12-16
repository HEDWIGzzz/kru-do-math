(function () {
  'use strict';

  /* ---------- Safe Storage Helpers ---------- */
  function loadPref(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function savePref(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage errors in restricted contexts
    }
  }

  /* ---------- KaTeX Helper ---------- */
  function renderMath(el) {
    if (typeof window.renderMathInElement === 'function' && el) {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  /* ---------- Theme, Font Scale & Fullscreen ---------- */
  var htmlEl = document.documentElement;
  var btnTheme = document.getElementById('btnTheme');
  var btnFontScale = document.getElementById('btnFontScale');
  var btnFullscreen = document.getElementById('btnFullscreen');

  function applyTheme(isDark) {
    if (isDark) {
      htmlEl.classList.add('dark');
      btnTheme.textContent = 'Light';
      btnTheme.classList.add('active');
    } else {
      htmlEl.classList.remove('dark');
      btnTheme.textContent = 'Dark';
      btnTheme.classList.remove('active');
    }
    drawActiveLab();
  }

  var savedTheme = loadPref('kru-do-math:theme', 'light');
  applyTheme(savedTheme === 'dark');

  btnTheme.addEventListener('click', function () {
    var nextDark = !htmlEl.classList.contains('dark');
    applyTheme(nextDark);
    savePref('kru-do-math:theme', nextDark ? 'dark' : 'light');
  });

  var savedFont = loadPref('kdm_font_large', '0') === '1';
  if (savedFont) {
    htmlEl.classList.add('font-large');
    btnFontScale.classList.add('active');
  }
  btnFontScale.addEventListener('click', function () {
    var isLarge = htmlEl.classList.toggle('font-large');
    btnFontScale.classList.toggle('active', isLarge);
    savePref('kdm_font_large', isLarge ? '1' : '0');
  });

  btnFullscreen.addEventListener('click', function () {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    }
  });

  /* ---------- Mode & Sub-lab Navigation ---------- */
  var activeMode = 'explore';
  var activeLab = 'lab1';

  var modeTabs = document.querySelectorAll('.mode-tab');
  var modePanels = document.querySelectorAll('.mode-panel');
  modeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-mode');
      activeMode = target;
      modeTabs.forEach(function (t) { t.classList.toggle('active', t === tab); });
      modePanels.forEach(function (p) {
        p.classList.toggle('active', p.id === 'mode-' + target);
      });
      if (target === 'explore') {
        setTimeout(drawActiveLab, 20);
      } else if (target === 'summary') {
        renderMath(document.getElementById('mode-summary'));
      } else if (target === 'quiz') {
        renderQuiz();
      }
    });
  });

  var sublabBtns = document.querySelectorAll('.sublab-btn');
  var sublabViews = document.querySelectorAll('.sublab-view');
  sublabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-lab');
      activeLab = target;
      sublabBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      sublabViews.forEach(function (v) { v.classList.toggle('active', v.id === target); });
      setTimeout(drawActiveLab, 20);
    });
  });

  /* ---------- Screen Annotation Pen ---------- */
  var drawCanvas = document.getElementById('drawCanvas');
  var drawCtx = drawCanvas.getContext('2d');
  var btnPen = document.getElementById('btnPen');
  var penPalette = document.getElementById('penPalette');
  var btnClearDraw = document.getElementById('btnClearDraw');
  var btnCloseDraw = document.getElementById('btnCloseDraw');
  var penActive = false;
  var penColor = '#DC2626';
  var isDrawingStroke = false;
  var lastDrawPt = null;

  function resizeDrawCanvas() {
    var dpr = window.devicePixelRatio || 1;
    var w = window.innerWidth;
    var h = window.innerHeight;
    drawCanvas.width = w * dpr;
    drawCanvas.height = h * dpr;
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.lineWidth = 3.2;
  }
  resizeDrawCanvas();
  window.addEventListener('resize', resizeDrawCanvas);

  function setPenActive(on) {
    penActive = on;
    drawCanvas.classList.toggle('active', on);
    penPalette.classList.toggle('visible', on);
    btnPen.classList.toggle('active', on);
  }

  btnPen.addEventListener('click', function () { setPenActive(!penActive); });
  btnCloseDraw.addEventListener('click', function () { setPenActive(false); });
  btnClearDraw.addEventListener('click', function () {
    drawCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  });

  document.querySelectorAll('.color-dot').forEach(function (dot) {
    dot.addEventListener('click', function () {
      penColor = dot.getAttribute('data-color');
      document.querySelectorAll('.color-dot').forEach(function (d) { d.classList.toggle('active', d === dot); });
    });
  });

  drawCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    isDrawingStroke = true;
    lastDrawPt = { x: e.clientX, y: e.clientY };
    drawCanvas.setPointerCapture(e.pointerId);
  });
  drawCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !isDrawingStroke || !lastDrawPt) return;
    drawCtx.strokeStyle = penColor;
    drawCtx.lineWidth = 3.2;
    drawCtx.beginPath();
    drawCtx.moveTo(lastDrawPt.x, lastDrawPt.y);
    drawCtx.lineTo(e.clientX, e.clientY);
    drawCtx.stroke();
    lastDrawPt = { x: e.clientX, y: e.clientY };
  });
  drawCanvas.addEventListener('pointerup', function () { isDrawingStroke = false; lastDrawPt = null; });
  drawCanvas.addEventListener('pointercancel', function () { isDrawingStroke = false; lastDrawPt = null; });

  /* ---------- Shared Canvas Coordinate Utilities ---------- */
  function setupCanvas(canvas) {
    var rect = canvas.parentElement.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(200, Math.floor(rect.width));
    var h = Math.max(200, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function getThemeColors() {
    var isDark = htmlEl.classList.contains('dark');
    return {
      bg: isDark ? '#0F172A' : '#FFFFFF',
      grid: isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)',
      axis: isDark ? '#94A3B8' : '#475569',
      text: isDark ? '#E2E8F0' : '#0F172A',
      muted: isDark ? '#94A3B8' : '#64748B',
      blue: isDark ? '#60A5FA' : '#2563EB',
      red: isDark ? '#F87171' : '#DC2626',
      green: isDark ? '#34D399' : '#059669',
      amber: isDark ? '#FBBF24' : '#D97706',
      purple: isDark ? '#A78BFA' : '#7C3AED'
    };
  }

  function drawAxesAndGrid(ctx, w, h, xMin, xMax, yMin, yMax, c) {
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w, h);

    function toPxX(x) { return ((x - xMin) / (xMax - xMin)) * w; }
    function toPxY(y) { return h - ((y - yMin) / (yMax - yMin)) * h; }

    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    for (var gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
      var px = toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    for (var gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
      var py = toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    // Main Axes
    ctx.strokeStyle = c.axis;
    ctx.lineWidth = 1.6;
    var y0 = toPxY(0);
    var x0 = toPxX(0);
    if (y0 >= 0 && y0 <= h) {
      ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(w, y0); ctx.stroke();
    }
    if (x0 >= 0 && x0 <= w) {
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, h); ctx.stroke();
    }

    // Tick labels
    ctx.fillStyle = c.muted;
    ctx.font = '600 11px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    for (var tx = Math.ceil(xMin); tx <= Math.floor(xMax); tx++) {
      if (tx === 0) continue;
      var tpx = toPxX(tx);
      var labelY = Math.min(Math.max(y0 + 14, 14), h - 6);
      ctx.fillText(String(tx), tpx, labelY);
    }
    ctx.textAlign = 'right';
    for (var ty = Math.ceil(yMin); ty <= Math.floor(yMax); ty++) {
      if (ty === 0) continue;
      var tpy = toPxY(ty);
      var labelX = Math.min(Math.max(x0 - 6, 22), w - 6);
      ctx.fillText(String(ty), labelX, tpy + 4);
    }

    return {
      toPxX: toPxX,
      toPxY: toPxY,
      toMathX: function (px) { return xMin + (px / w) * (xMax - xMin); },
      toMathY: function (py) { return yMax - (py / h) * (yMax - yMin); }
    };
  }

  /* =========================================================
     LAB 1: Limit & Secant-to-Tangent + Continuity
     ========================================================= */
  var lab1State = {
    fnKey: 'quad',
    x0: 1.0,
    h: 1.5,
    animId: null
  };

  var lab1Funcs = {
    quad: {
      f: function (x) { return 0.25 * x * x + 0.5 * x; },
      df: function (x) { return 0.5 * x + 0.5; },
      discontAt: null,
      isContinuousAt: function () { return true; },
      leftLim: function (x) { return 0.25 * x * x + 0.5 * x; },
      rightLim: function (x) { return 0.25 * x * x + 0.5 * x; }
    },
    cubic: {
      f: function (x) { return 0.15 * x * x * x - 0.8 * x + 0.8; },
      df: function (x) { return 0.45 * x * x - 0.8; },
      discontAt: null,
      isContinuousAt: function () { return true; },
      leftLim: function (x) { return 0.15 * x * x * x - 0.8 * x + 0.8; },
      rightLim: function (x) { return 0.15 * x * x * x - 0.8 * x + 0.8; }
    },
    hole: {
      f: function (x) {
        if (Math.abs(x - 2) < 1e-6) return NaN;
        return x + 2;
      },
      df: function (x) {
        if (Math.abs(x - 2) < 1e-6) return NaN;
        return 1;
      },
      discontAt: 2,
      discontType: 'hole',
      isContinuousAt: function (x) { return Math.abs(x - 2) > 1e-6; },
      leftLim: function (x) { return x + 2; },
      rightLim: function (x) { return x + 2; }
    },
    jump: {
      f: function (x) {
        if (x < 1 - 1e-6) return x + 1;
        if (Math.abs(x - 1) <= 1e-6) return 3;
        return 4 - 0.5 * x;
      },
      df: function (x) {
        if (x < 1 - 1e-6) return 1;
        if (Math.abs(x - 1) <= 1e-6) return NaN;
        return -0.5;
      },
      discontAt: 1,
      discontType: 'jump',
      isContinuousAt: function (x) { return Math.abs(x - 1) > 1e-6; },
      leftLim: function (x) { return Math.abs(x - 1) <= 1e-6 ? 2 : (x < 1 ? x + 1 : 4 - 0.5 * x); },
      rightLim: function (x) { return Math.abs(x - 1) <= 1e-6 ? 3.5 : (x < 1 ? x + 1 : 4 - 0.5 * x); }
    }
  };

  var canvasLab1 = document.getElementById('canvasLab1');
  var lab1XSlider = document.getElementById('lab1X');
  var lab1HSlider = document.getElementById('lab1H');
  var lab1Transform = null;
  var lab1DragTarget = null;

  function drawLab1() {
    var setup = setupCanvas(canvasLab1);
    var ctx = setup.ctx, w = setup.w, h = setup.h;
    var c = getThemeColors();
    var xMin = -4.5, xMax = 4.5, yMin = -2.5, yMax = 5.5;
    var tf = drawAxesAndGrid(ctx, w, h, xMin, xMax, yMin, yMax, c);
    lab1Transform = tf;

    var fnObj = lab1Funcs[lab1State.fnKey];

    // Plot f(x)
    ctx.strokeStyle = c.blue;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    var started = false;
    var prevY = null;
    for (var px = 0; px <= w; px += 1.5) {
      var mx = tf.toMathX(px);
      if (fnObj.discontAt !== null && Math.abs(mx - fnObj.discontAt) < 0.04) {
        started = false;
        continue;
      }
      var my = fnObj.f(mx);
      if (isNaN(my) || !isFinite(my)) { started = false; continue; }
      if (prevY !== null && Math.abs(my - prevY) > 1.2 && fnObj.discontType === 'jump') {
        started = false;
      }
      var py = tf.toPxY(my);
      if (!started) { ctx.moveTo(px, py); started = true; }
      else { ctx.lineTo(px, py); }
      prevY = my;
    }
    ctx.stroke();

    // Draw discontinuity markers if applicable
    if (lab1State.fnKey === 'hole') {
      var hx = tf.toPxX(2), hy = tf.toPxY(4);
      ctx.fillStyle = c.bg;
      ctx.strokeStyle = c.blue;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (lab1State.fnKey === 'jump') {
      // x=1: left open (1,2), point closed (1,3), right open (1,3.5)
      var jx = tf.toPxX(1);
      ctx.fillStyle = c.bg; ctx.strokeStyle = c.blue; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(jx, tf.toPxY(2), 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(jx, tf.toPxY(3.5), 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.blue;
      ctx.beginPath(); ctx.arc(jx, tf.toPxY(3), 5.5, 0, Math.PI * 2); ctx.fill();
    }

    var x0 = lab1State.x0;
    var dh = lab1State.h;
    var y0 = fnObj.f(x0);
    var x1 = x0 + dh;
    var y1 = fnObj.f(x1);
    var tanSlope = fnObj.df(x0);

    // Tangent line at P if defined
    if (!isNaN(y0) && !isNaN(tanSlope)) {
      ctx.strokeStyle = c.blue;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(tf.toPxX(xMin), tf.toPxY(y0 + tanSlope * (xMin - x0)));
      ctx.lineTo(tf.toPxX(xMax), tf.toPxY(y0 + tanSlope * (xMax - x0)));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Secant line between P and Q
    var secSlope = NaN;
    if (!isNaN(y0) && !isNaN(y1) && Math.abs(dh) > 1e-4) {
      secSlope = (y1 - y0) / dh;
      ctx.strokeStyle = c.red;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tf.toPxX(xMin), tf.toPxY(y0 + secSlope * (xMin - x0)));
      ctx.lineTo(tf.toPxX(xMax), tf.toPxY(y0 + secSlope * (xMax - x0)));
      ctx.stroke();

      // Delta x / Delta y triangle
      ctx.strokeStyle = c.amber;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(tf.toPxX(x0), tf.toPxY(y0));
      ctx.lineTo(tf.toPxX(x1), tf.toPxY(y0));
      ctx.lineTo(tf.toPxX(x1), tf.toPxY(y1));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Point P
    if (!isNaN(y0)) {
      ctx.fillStyle = c.green;
      ctx.beginPath();
      ctx.arc(tf.toPxX(x0), tf.toPxY(y0), 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.text;
      ctx.font = '700 13px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('P(' + x0.toFixed(1) + ', ' + y0.toFixed(2) + ')', tf.toPxX(x0) + 10, tf.toPxY(y0) - 8);
    }

    // Point Q
    if (!isNaN(y1)) {
      ctx.fillStyle = c.red;
      ctx.beginPath();
      ctx.arc(tf.toPxX(x1), tf.toPxY(y1), 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.red;
      ctx.font = '700 13px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Q', tf.toPxX(x1) + 10, tf.toPxY(y1) + 14);
    }

    // Update readouts
    document.getElementById('lab1XVal').textContent = 'x₀ = ' + x0.toFixed(2);
    document.getElementById('lab1HVal').textContent = 'h = ' + dh.toFixed(2);
    document.getElementById('lab1SecantSlope').textContent = isNaN(secSlope) ? 'ไม่นิยาม (h=0)' : secSlope.toFixed(3);
    document.getElementById('lab1TangentSlope').textContent = isNaN(tanSlope) ? 'ไม่มีอนุพันธ์' : tanSlope.toFixed(3);

    var lLim = fnObj.leftLim(x0);
    var rLim = fnObj.rightLim(x0);
    document.getElementById('lab1Limits').textContent = lLim.toFixed(2) + ' / ' + rLim.toFixed(2);
    document.getElementById('lab1FVal').textContent = isNaN(y0) ? 'หาค่าไม่ได้ (รูโหว่)' : y0.toFixed(2);

    var banner = document.getElementById('lab1ContinuityBanner');
    if (lab1State.fnKey === 'hole' && Math.abs(x0 - 2) < 1e-6) {
      banner.className = 'status-banner status-warn';
      banner.textContent = 'ไม่ต่อเนื่องที่ x = 2: มีลิมิตเท่ากับ 4 แต่ f(2) หาค่าไม่ได้ (เกิดรูโหว่)';
    } else if (lab1State.fnKey === 'jump' && Math.abs(x0 - 1) < 1e-6) {
      banner.className = 'status-banner status-warn';
      banner.textContent = 'ไม่ต่อเนื่องที่ x = 1: ลิมิตซ้าย (2) ≠ ลิมิตขวา (3.5) จึงหาลิมิตไม่ได้';
    } else {
      banner.className = 'status-banner status-ok';
      banner.textContent = 'ต่อเนื่องที่ x = ' + x0.toFixed(1) + ': f(x₀) หาค่าได้และเท่ากับลิมิต';
    }
  }

  document.querySelectorAll('#lab1Presets .pill-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab1State.fnKey = btn.getAttribute('data-fn');
      document.querySelectorAll('#lab1Presets .pill-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      if (lab1State.fnKey === 'hole') { lab1State.x0 = 2.0; lab1XSlider.value = '2'; }
      if (lab1State.fnKey === 'jump') { lab1State.x0 = 1.0; lab1XSlider.value = '1'; }
      drawLab1();
    });
  });

  lab1XSlider.addEventListener('input', function () {
    lab1State.x0 = parseFloat(lab1XSlider.value);
    drawLab1();
  });
  lab1HSlider.addEventListener('input', function () {
    lab1State.h = parseFloat(lab1HSlider.value);
    drawLab1();
  });

  document.getElementById('btnAnimateH').addEventListener('click', function () {
    if (lab1State.animId) { cancelAnimationFrame(lab1State.animId); lab1State.animId = null; }
    if (Math.abs(lab1State.h) < 0.1) { lab1State.h = 1.8; }
    function step() {
      lab1State.h *= 0.94;
      if (Math.abs(lab1State.h) < 0.02) {
        lab1State.h = 0.02 * (lab1State.h >= 0 ? 1 : -1);
        lab1HSlider.value = lab1State.h.toFixed(2);
        drawLab1();
        lab1State.animId = null;
        return;
      }
      lab1HSlider.value = lab1State.h.toFixed(2);
      drawLab1();
      lab1State.animId = requestAnimationFrame(step);
    }
    lab1State.animId = requestAnimationFrame(step);
  });

  document.getElementById('btnResetLab1').addEventListener('click', function () {
    if (lab1State.animId) { cancelAnimationFrame(lab1State.animId); lab1State.animId = null; }
    lab1State.x0 = 1.0;
    lab1State.h = 1.5;
    lab1XSlider.value = '1';
    lab1HSlider.value = '1.5';
    drawLab1();
  });

  canvasLab1.addEventListener('pointerdown', function (e) {
    if (!lab1Transform) return;
    var rect = canvasLab1.getBoundingClientRect();
    var px = e.clientX - rect.left;
    var mx = lab1Transform.toMathX(px);
    var distQ = Math.abs(mx - (lab1State.x0 + lab1State.h));
    var distP = Math.abs(mx - lab1State.x0);
    lab1DragTarget = distQ <= distP + 0.25 ? 'Q' : 'P';
    canvasLab1.setPointerCapture(e.pointerId);
  });
  canvasLab1.addEventListener('pointermove', function (e) {
    if (!lab1DragTarget || !lab1Transform) return;
    var rect = canvasLab1.getBoundingClientRect();
    var mx = lab1Transform.toMathX(e.clientX - rect.left);
    if (lab1DragTarget === 'Q') {
      var newH = Math.max(-2.5, Math.min(2.5, mx - lab1State.x0));
      lab1State.h = Math.round(newH * 20) / 20;
      lab1HSlider.value = lab1State.h.toFixed(2);
    } else {
      var newX = Math.max(-3.5, Math.min(3.5, mx));
      lab1State.x0 = Math.round(newX * 10) / 10;
      lab1XSlider.value = lab1State.x0.toFixed(1);
    }
    drawLab1();
  });
  canvasLab1.addEventListener('pointerup', function () { lab1DragTarget = null; });
  canvasLab1.addEventListener('pointercancel', function () { lab1DragTarget = null; });

  /* =========================================================
     LAB 2: Derivative, Critical Points & Extrema
     ========================================================= */
  var lab2Polys = [
    { a: 1, b: 0, c: -3, d: 0, label: 'x³ - 3x' },
    { a: 1 / 3, b: -1, c: -3, d: 2, label: '⅓x³ - x² - 3x + 2' },
    { a: -1, b: 3, c: 0, d: 1, label: '-x³ + 3x² + 1' },
    { a: 1, b: -3, c: 3, d: 0, label: 'x³ - 3x² + 3x' }
  ];
  var lab2State = {
    polyIdx: 0,
    x: 0.0,
    showF1: true,
    showF2: false,
    showZones: true
  };

  var canvasLab2 = document.getElementById('canvasLab2');
  var lab2XSlider = document.getElementById('lab2X');
  var lab2Transform = null;
  var lab2Dragging = false;

  function evalPoly(p, x) { return p.a * x * x * x + p.b * x * x + p.c * x + p.d; }
  function evalPoly1(p, x) { return 3 * p.a * x * x + 2 * p.b * x + p.c; }
  function evalPoly2(p, x) { return 6 * p.a * x + 2 * p.b; }

  function getCriticalPoints(p) {
    // 3ax^2 + 2bx + c = 0
    var A = 3 * p.a, B = 2 * p.b, C = p.c;
    var disc = B * B - 4 * A * C;
    if (disc < -1e-7) return [];
    if (Math.abs(disc) <= 1e-7) return [-B / (2 * A)];
    var s = Math.sqrt(disc);
    var r1 = (-B - s) / (2 * A);
    var r2 = (-B + s) / (2 * A);
    return r1 < r2 ? [r1, r2] : [r2, r1];
  }

  function drawLab2() {
    var setup = setupCanvas(canvasLab2);
    var ctx = setup.ctx, w = setup.w, h = setup.h;
    var c = getThemeColors();
    var xMin = -3.8, xMax = 4.8, yMin = -6, yMax = 7;
    var tf = drawAxesAndGrid(ctx, w, h, xMin, xMax, yMin, yMax, c);
    lab2Transform = tf;

    var p = lab2Polys[lab2State.polyIdx];
    var crits = getCriticalPoints(p);

    // Shading increasing/decreasing background zones
    if (lab2State.showZones) {
      var step = 6;
      for (var px = 0; px < w; px += step) {
        var mx = tf.toMathX(px + step / 2);
        var slope = evalPoly1(p, mx);
        ctx.fillStyle = slope > 0.02 ? 'rgba(5, 150, 105, 0.08)' : (slope < -0.02 ? 'rgba(220, 38, 38, 0.08)' : 'transparent');
        ctx.fillRect(px, 0, step, h);
      }
    }

    function plotCurve(fn, color, width, dashed) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dashed ? [6, 4] : []);
      ctx.beginPath();
      for (var px = 0; px <= w; px += 2) {
        var mx = tf.toMathX(px);
        var py = tf.toPxY(fn(p, mx));
        if (px === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (lab2State.showF2) plotCurve(evalPoly2, c.purple, 2, true);
    if (lab2State.showF1) plotCurve(evalPoly1, c.green, 2.2, false);
    plotCurve(evalPoly, c.blue, 3, false);

    // Critical points markers
    var extremaMsgs = [];
    crits.forEach(function (cx) {
      var cy = evalPoly(p, cx);
      var f2 = evalPoly2(p, cx);
      var ptColor = c.purple;
      var kind = 'จุดเปลี่ยนเว้า (ไม่ใช่สุดขีด)';
      if (f2 < -1e-4) { ptColor = c.red; kind = 'สูงสุดสัมพัทธ์'; }
      else if (f2 > 1e-4) { ptColor = c.amber; kind = 'ต่ำสุดสัมพัทธ์'; }
      extremaMsgs.push('x = ' + cx.toFixed(2) + ' → ' + kind + ' (' + cy.toFixed(2) + ')');

      var pxx = tf.toPxX(cx), pyy = tf.toPxY(cy);
      ctx.strokeStyle = ptColor;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(pxx, pyy); ctx.lineTo(pxx, tf.toPxY(0)); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = ptColor;
      ctx.beginPath(); ctx.arc(pxx, pyy, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.text;
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(kind, pxx, pyy - 12);
    });

    // Current interactive x and tangent line
    var curX = lab2State.x;
    var curY = evalPoly(p, curX);
    var curS = evalPoly1(p, curX);
    var curF2 = evalPoly2(p, curX);

    ctx.strokeStyle = c.text;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tf.toPxX(curX - 1.4), tf.toPxY(curY - 1.4 * curS));
    ctx.lineTo(tf.toPxX(curX + 1.4), tf.toPxY(curY + 1.4 * curS));
    ctx.stroke();

    ctx.fillStyle = c.blue;
    ctx.beginPath(); ctx.arc(tf.toPxX(curX), tf.toPxY(curY), 6.5, 0, Math.PI * 2); ctx.fill();

    document.getElementById('lab2XVal').textContent = 'x = ' + curX.toFixed(2);
    document.getElementById('lab2SlopeVal').textContent = curY.toFixed(2) + ' / ' + curS.toFixed(2);
    document.getElementById('lab2F2Val').textContent = curF2.toFixed(2);

    document.getElementById('lab2ExtremaList').textContent = extremaMsgs.length
      ? extremaMsgs.join(' | ')
      : 'ไม่มีจุดวิกฤตจริง (f\'(x) ≠ 0)';

    var incDecText = '';
    if (crits.length === 2) {
      var s1 = evalPoly1(p, crits[0] - 1) > 0 ? 'เพิ่ม' : 'ลด';
      var s2 = evalPoly1(p, (crits[0] + crits[1]) / 2) > 0 ? 'เพิ่ม' : 'ลด';
      var s3 = evalPoly1(p, crits[1] + 1) > 0 ? 'เพิ่ม' : 'ลด';
      incDecText = 'ช่วง (-∞, ' + crits[0].toFixed(1) + '): ' + s1 +
        ' | (' + crits[0].toFixed(1) + ', ' + crits[1].toFixed(1) + '): ' + s2 +
        ' | (' + crits[1].toFixed(1) + ', ∞): ' + s3;
    } else {
      incDecText = p.a > 0 ? 'เป็นฟังก์ชันเพิ่มตลอดช่วง (-∞, ∞)' : 'เป็นฟังก์ชันลดตลอดช่วง (-∞, ∞)';
    }
    document.getElementById('lab2Intervals').textContent = incDecText;
  }

  document.querySelectorAll('#lab2Presets .pill-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab2State.polyIdx = parseInt(btn.getAttribute('data-poly'), 10);
      document.querySelectorAll('#lab2Presets .pill-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      drawLab2();
    });
  });
  document.getElementById('chkShowF1').addEventListener('change', function (e) { lab2State.showF1 = e.target.checked; drawLab2(); });
  document.getElementById('chkShowF2').addEventListener('change', function (e) { lab2State.showF2 = e.target.checked; drawLab2(); });
  document.getElementById('chkShowZones').addEventListener('change', function (e) { lab2State.showZones = e.target.checked; drawLab2(); });
  lab2XSlider.addEventListener('input', function () { lab2State.x = parseFloat(lab2XSlider.value); drawLab2(); });

  canvasLab2.addEventListener('pointerdown', function (e) {
    if (!lab2Transform) return;
    lab2Dragging = true;
    canvasLab2.setPointerCapture(e.pointerId);
    var rect = canvasLab2.getBoundingClientRect();
    lab2State.x = Math.max(-3.5, Math.min(4.5, Math.round(lab2Transform.toMathX(e.clientX - rect.left) * 20) / 20));
    lab2XSlider.value = lab2State.x.toFixed(2);
    drawLab2();
  });
  canvasLab2.addEventListener('pointermove', function (e) {
    if (!lab2Dragging || !lab2Transform) return;
    var rect = canvasLab2.getBoundingClientRect();
    lab2State.x = Math.max(-3.5, Math.min(4.5, Math.round(lab2Transform.toMathX(e.clientX - rect.left) * 20) / 20));
    lab2XSlider.value = lab2State.x.toFixed(2);
    drawLab2();
  });
  canvasLab2.addEventListener('pointerup', function () { lab2Dragging = false; });
  canvasLab2.addEventListener('pointercancel', function () { lab2Dragging = false; });

  /* =========================================================
     LAB 3: Riemann Sum & Definite Integral
     ========================================================= */
  var lab3Funcs = [
    {
      name: '0.25x² + 0.5',
      f: function (x) { return 0.25 * x * x + 0.5; },
      F: function (x) { return (0.25 / 3) * x * x * x + 0.5 * x; }
    },
    {
      name: '4 - x²',
      f: function (x) { return 4 - x * x; },
      F: function (x) { return 4 * x - (x * x * x) / 3; }
    },
    {
      name: '0.2x³ - 0.8x',
      f: function (x) { return 0.2 * x * x * x - 0.8 * x; },
      F: function (x) { return 0.05 * x * x * x * x - 0.4 * x * x; }
    },
    {
      name: 'sin(x) + 1.2',
      f: function (x) { return Math.sin(x) + 1.2; },
      F: function (x) { return -Math.cos(x) + 1.2 * x; }
    }
  ];

  var lab3State = {
    fnIdx: 0,
    method: 'left',
    n: 8,
    a: -1.0,
    b: 3.0
  };

  var canvasLab3 = document.getElementById('canvasLab3');
  var lab3NSlider = document.getElementById('lab3N');
  var lab3ASlider = document.getElementById('lab3A');
  var lab3BSlider = document.getElementById('lab3B');

  function drawLab3() {
    var setup = setupCanvas(canvasLab3);
    var ctx = setup.ctx, w = setup.w, h = setup.h;
    var c = getThemeColors();
    var xMin = -4.2, xMax = 4.2, yMin = -2.8, yMax = 5.2;
    var tf = drawAxesAndGrid(ctx, w, h, xMin, xMax, yMin, yMax, c);

    var fnObj = lab3Funcs[lab3State.fnIdx];
    var a = Math.min(lab3State.a, lab3State.b);
    var b = Math.max(lab3State.a, lab3State.b);
    var n = lab3State.n;
    var dx = (b - a) / n;
    var riemannSum = 0;

    // Draw Riemann rectangles
    if (dx > 1e-6) {
      var yZeroPx = tf.toPxY(0);
      for (var i = 0; i < n; i++) {
        var xLeft = a + i * dx;
        var xSample = xLeft;
        if (lab3State.method === 'right') xSample = xLeft + dx;
        else if (lab3State.method === 'midpoint') xSample = xLeft + dx / 2;

        var val = fnObj.f(xSample);
        riemannSum += val * dx;

        var pxLeft = tf.toPxX(xLeft);
        var pxRight = tf.toPxX(xLeft + dx);
        var pyVal = tf.toPxY(val);
        var rectTop = Math.min(yZeroPx, pyVal);
        var rectH = Math.abs(yZeroPx - pyVal);

        ctx.fillStyle = val >= 0 ? 'rgba(5, 150, 105, 0.35)' : 'rgba(220, 38, 38, 0.35)';
        ctx.strokeStyle = val >= 0 ? c.green : c.red;
        ctx.lineWidth = 1.2;
        ctx.fillRect(pxLeft, rectTop, pxRight - pxLeft, rectH);
        ctx.strokeRect(pxLeft, rectTop, pxRight - pxLeft, rectH);
      }
    }

    // Plot f(x)
    ctx.strokeStyle = c.blue;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (var px = 0; px <= w; px += 2) {
      var mx = tf.toMathX(px);
      var py = tf.toPxY(fnObj.f(mx));
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    var exact = fnObj.F(b) - fnObj.F(a);
    var err = Math.abs(riemannSum - exact);

    document.getElementById('lab3NVal').textContent = 'n = ' + n;
    document.getElementById('lab3AVal').textContent = 'a = ' + lab3State.a.toFixed(1);
    document.getElementById('lab3BVal').textContent = 'b = ' + lab3State.b.toFixed(1);
    document.getElementById('lab3Riemann').textContent = riemannSum.toFixed(4);
    document.getElementById('lab3Exact').textContent = exact.toFixed(4);
    document.getElementById('lab3Dx').textContent = dx.toFixed(3);
    document.getElementById('lab3Error').textContent = err.toFixed(4);
    document.getElementById('lab3FormulaNote').textContent =
      'ช่วง [' + a.toFixed(1) + ', ' + b.toFixed(1) + '] • ฟังก์ชัน ' + fnObj.name +
      ' • ค่า F(b) - F(a) = ' + exact.toFixed(4);
  }

  document.querySelectorAll('#lab3Presets .pill-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab3State.fnIdx = parseInt(btn.getAttribute('data-int'), 10);
      document.querySelectorAll('#lab3Presets .pill-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      drawLab3();
    });
  });
  document.querySelectorAll('#lab3Methods .pill-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab3State.method = btn.getAttribute('data-method');
      document.querySelectorAll('#lab3Methods .pill-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      drawLab3();
    });
  });
  lab3NSlider.addEventListener('input', function () { lab3State.n = parseInt(lab3NSlider.value, 10); drawLab3(); });
  lab3ASlider.addEventListener('input', function () { lab3State.a = parseFloat(lab3ASlider.value); drawLab3(); });
  lab3BSlider.addEventListener('input', function () { lab3State.b = parseFloat(lab3BSlider.value); drawLab3(); });

  function drawActiveLab() {
    if (activeMode !== 'explore') return;
    if (activeLab === 'lab1') drawLab1();
    else if (activeLab === 'lab2') drawLab2();
    else if (activeLab === 'lab3') drawLab3();
  }

  window.addEventListener('resize', drawActiveLab);

  /* =========================================================
     MODE 2: CLASSROOM QUIZ
     ========================================================= */
  var quizBank = lessonExamples.quizBank();

  var quizState = {
    cat: 'all',
    idx: 0,
    revealed: false,
    hintShown: false
  };

  function getFilteredQuizzes() {
    if (quizState.cat === 'all') return quizBank;
    return quizBank.filter(function (q) { return q.cat === quizState.cat; });
  }

  function renderQuiz() {
    var list = getFilteredQuizzes();
    if (quizState.idx >= list.length) quizState.idx = 0;
    var item = list[quizState.idx];
    document.getElementById('quizTopicTag').textContent = item.tag;
    document.getElementById('quizCounter').textContent = 'ข้อที่ ' + (quizState.idx + 1) + ' / ' + list.length;
    document.getElementById('quizQuestionText').innerHTML = item.q;
    document.getElementById('quizHintBox').innerHTML = '<strong>คำใบ้:</strong> ' + item.hint;
    document.getElementById('quizAnswerFinal').innerHTML = item.ans;
    document.getElementById('quizAnswerSteps').innerHTML = item.steps;

    document.getElementById('quizAnswerBox').classList.toggle('visible', quizState.revealed);
    document.getElementById('quizHintBox').classList.toggle('visible', quizState.hintShown);
    document.getElementById('btnToggleAnswer').innerHTML =
      (quizState.revealed ? 'ซ่อนคำตอบ ' : 'เฉลยคำตอบ ') + '<span class="kbd">Space</span>';

    renderMath(document.getElementById('mode-quiz'));
  }

  document.querySelectorAll('#quizFilterBtns .pill-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      quizState.cat = btn.getAttribute('data-cat');
      quizState.idx = 0;
      quizState.revealed = false;
      quizState.hintShown = false;
      document.querySelectorAll('#quizFilterBtns .pill-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderQuiz();
    });
  });

  document.getElementById('btnToggleAnswer').addEventListener('click', function () {
    quizState.revealed = !quizState.revealed;
    renderQuiz();
  });
  document.getElementById('btnToggleHint').addEventListener('click', function () {
    quizState.hintShown = !quizState.hintShown;
    renderQuiz();
  });
  document.getElementById('btnPrevQuiz').addEventListener('click', function () {
    var list = getFilteredQuizzes();
    quizState.idx = (quizState.idx - 1 + list.length) % list.length;
    quizState.revealed = false;
    quizState.hintShown = false;
    renderQuiz();
  });
  document.getElementById('btnNextQuiz').addEventListener('click', function () {
    var list = getFilteredQuizzes();
    quizState.idx = (quizState.idx + 1) % list.length;
    quizState.revealed = false;
    quizState.hintShown = false;
    renderQuiz();
  });
  document.getElementById('btnRandomQuiz').addEventListener('click', function () {
    var list = getFilteredQuizzes();
    if (list.length > 1) {
      var next = quizState.idx;
      while (next === quizState.idx) {
        next = Math.floor(Math.random() * list.length);
      }
      quizState.idx = next;
    }
    quizState.revealed = false;
    quizState.hintShown = false;
    renderQuiz();
  });

  document.addEventListener('keydown', function (e) {
    if (activeMode !== 'quiz') return;
    var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') {
      e.preventDefault();
      quizState.revealed = !quizState.revealed;
      renderQuiz();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      document.getElementById('btnRandomQuiz').click();
    }
  });

  /* ---------- Initial Render ---------- */
  window.addEventListener('load', function () {
    drawActiveLab();
    renderQuiz();
    renderMath(document.body);
  });
})();

window.KruLessonLoaded = true;
