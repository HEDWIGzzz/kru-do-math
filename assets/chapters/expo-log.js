(function () {
  'use strict';

  /* ================= SAFE STORAGE & HELPERS ================= */
  function safeGetStorage(key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (e) {
      // Ignore storage restrictions
    }
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2400);
  }

  function renderMathIn(element) {
    if (!element) return;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(element, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        // Fallback silently
      }
    }
  }

  function fmtNum(n, digits) {
    var d = typeof digits === 'number' ? digits : 2;
    if (!isFinite(n)) return '—';
    return Number(n).toFixed(d).replace(/\.00$/, '');
  }

  function fmtComma(n, digits) {
    var d = typeof digits === 'number' ? digits : 0;
    if (!isFinite(n)) return '—';
    return Number(n).toLocaleString('th-TH', {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function getThemeColors() {
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      bg: isDark ? '#1E293B' : '#FFFFFF',
      grid: isDark ? '#2B3B54' : '#E2E8F0',
      axis: isDark ? '#94A3B8' : '#334155',
      label: isDark ? '#CBD5E1' : '#475569',
      expo: isDark ? '#60A5FA' : '#2563EB',
      log: isDark ? '#FB923C' : '#EA580C',
      mirror: isDark ? '#94A3B8' : '#64748B',
      asym: isDark ? '#C084FC' : '#7C3AED',
      asymRed: isDark ? '#F87171' : '#DC2626',
      ghost: isDark ? 'rgba(148,163,184,0.45)' : 'rgba(148,163,184,0.65)',
      growth: isDark ? '#34D399' : '#059669',
      decay: isDark ? '#F87171' : '#DC2626',
      pointBg: isDark ? '#0F172A' : '#FFFFFF'
    };
  }

  function setupHiDPICanvas(canvas) {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(100, Math.floor(rect.width));
    var h = Math.max(100, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  /* ================= GLOBAL APP STATE ================= */
  var appState = {
    mode: 'explore',
    sublab: 'mirror',
    fontScale: parseInt(safeGetStorage('krudomath_font_scale', '1'), 10) || 1,
    theme: safeGetStorage('kru-do-math:theme', 'light') === 'dark' ? 'dark' : 'light',
    mirror: {
      a: 2.0,
      x0: 1.0,
      range: 7,
      showExpo: true,
      showLog: true,
      showYX: true,
      showKeyPts: true,
      showAsym: true,
      dragging: false
    },
    tf: {
      type: 'expo', // 'expo' or 'log'
      a: 2.0,
      h: 0,
      k: 0,
      range: 8
    },
    rw: {
      scenario: 'interest', // 'interest' or 'halflife'
      P: 10000,
      r: 8,
      t: 15,
      N0: 100,
      T: 8,
      ht: 24,
      unit: 'วัน'
    },
    quiz: {
      category: 'all',
      currentIndex: 0,
      revealed: false,
      hintVisible: false
    }
  };

  /* ================= THEME, FONT SCALE, FULLSCREEN ================= */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', appState.theme);
    var btn = document.getElementById('btn-theme');
    if (btn) {
      btn.textContent = appState.theme === 'dark' ? '☀️ Light' : '🌙 Dark';
    }
    safeSetStorage('kru-do-math:theme', appState.theme);
    redrawActiveCanvas();
  }

  function applyFontScale() {
    if (appState.fontScale < 1 || appState.fontScale > 3) appState.fontScale = 1;
    document.documentElement.setAttribute('data-font-scale', String(appState.fontScale));
    var btn = document.getElementById('btn-font-scale');
    if (btn) {
      var labels = { 1: 'A+', 2: 'A++', 3: 'A100%' };
      btn.textContent = labels[appState.fontScale] || 'A+';
    }
    safeSetStorage('krudomath_font_scale', appState.fontScale);
  }

  /* ================= MODE & SUBLAB NAVIGATION ================= */
  function setMode(mode) {
    appState.mode = mode;
    var tabs = document.querySelectorAll('.mode-tab');
    tabs.forEach(function (btn) {
      var active = btn.getAttribute('data-mode') === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    var panels = document.querySelectorAll('.mode-panel');
    panels.forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'mode-' + mode);
    });
    if (mode === 'explore') {
      setTimeout(redrawActiveCanvas, 30);
    } else if (mode === 'quiz') {
      renderQuizQuestion();
    } else if (mode === 'summary') {
      renderMathIn(document.getElementById('mode-summary'));
    }
  }

  function setSublab(sublab) {
    appState.sublab = sublab;
    document.querySelectorAll('.sublab-btn[data-sublab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-sublab') === sublab);
    });
    document.querySelectorAll('.sublab-view').forEach(function (view) {
      view.classList.toggle('active', view.id === 'sublab-' + sublab);
    });
    setTimeout(redrawActiveCanvas, 30);
  }

  function redrawActiveCanvas() {
    if (appState.mode !== 'explore') return;
    if (appState.sublab === 'mirror') drawMirrorLab();
    else if (appState.sublab === 'transform') drawTransformLab();
    else if (appState.sublab === 'realworld') drawRealWorldLab();
  }

  /* ================= SUB-LAB 1A: MIRROR REFLECTION LAB ================= */
  function sanitizeBaseA(val, prevVal) {
    var a = parseFloat(val);
    if (!isFinite(a) || a < 0.2) a = 0.2;
    if (a > 5) a = 5;
    if (Math.abs(a - 1) < 0.06) {
      a = prevVal < 1 ? 1.1 : 0.9;
      showToast('ฐาน a ≠ 1 เพราะ 1ˣ = 1 เป็นฟังก์ชันคงตัว');
    }
    return Math.round(a * 100) / 100;
  }

  function drawCartesianGrid(ctx, w, h, range, colors) {
    var cx = w / 2;
    var cy = h / 2;
    var scale = Math.min(w, h) / (2 * range);

    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, w, h);

    var maxUnitsX = Math.ceil(cx / scale);
    var maxUnitsY = Math.ceil(cy / scale);

    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.grid;
    ctx.beginPath();
    for (var i = -maxUnitsX; i <= maxUnitsX; i++) {
      var gx = cx + i * scale;
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
    }
    for (var j = -maxUnitsY; j <= maxUnitsY; j++) {
      var gy = cy - j * scale;
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
    }
    ctx.stroke();

    // Axes
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = colors.axis;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    // Axis ticks & numbers
    ctx.fillStyle = colors.label;
    ctx.font = '600 11px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    var step = range > 10 ? 2 : 1;
    for (var tx = -maxUnitsX; tx <= maxUnitsX; tx += step) {
      if (tx === 0) continue;
      var px = cx + tx * scale;
      if (px > 16 && px < w - 16) {
        ctx.fillText(String(tx), px, cy + 5);
      }
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (var ty = -maxUnitsY; ty <= maxUnitsY; ty += step) {
      if (ty === 0) continue;
      var py = cy - ty * scale;
      if (py > 14 && py < h - 14) {
        ctx.fillText(String(ty), cx - 6, py);
      }
    }
    ctx.fillText('0', cx - 6, cy + 12);
    ctx.textAlign = 'left';
    ctx.fillText('X', w - 16, cy - 12);
    ctx.fillText('Y', cx + 8, 12);

    return {
      cx: cx,
      cy: cy,
      scale: scale,
      toX: function (x) { return cx + x * scale; },
      toY: function (y) { return cy - y * scale; },
      fromX: function (px) { return (px - cx) / scale; },
      fromY: function (py) { return (cy - py) / scale; }
    };
  }

  function drawLabeledPoint(ctx, px, py, color, label, bgColor, dx, dy) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = bgColor;
    ctx.stroke();

    if (label) {
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      var ox = dx || 9;
      var oy = dy || -10;
      var tw = ctx.measureText(label).width;
      ctx.fillStyle = bgColor;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(px + ox - 3, py + oy - 9, tw + 6, 17);
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + ox, py + oy);
    }
    ctx.restore();
  }

  function drawMirrorLab() {
    var canvas = document.getElementById('mirror-canvas');
    if (!canvas) return;
    var setup = setupHiDPICanvas(canvas);
    var ctx = setup.ctx;
    var w = setup.w;
    var h = setup.h;
    var colors = getThemeColors();
    var st = appState.mirror;
    var g = drawCartesianGrid(ctx, w, h, st.range, colors);

    var minX = g.fromX(0);
    var maxX = g.fromX(w);

    // Asymptotes
    if (st.showAsym) {
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = colors.asym;
      if (st.showExpo) {
        ctx.beginPath();
        ctx.moveTo(0, g.toY(0));
        ctx.lineTo(w, g.toY(0));
        ctx.stroke();
      }
      if (st.showLog) {
        ctx.beginPath();
        ctx.moveTo(g.toX(0), 0);
        ctx.lineTo(g.toX(0), h);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Mirror line y = x
    if (st.showYX) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = colors.mirror;
      ctx.beginPath();
      ctx.moveTo(g.toX(minX), g.toY(minX));
      ctx.lineTo(g.toX(maxX), g.toY(maxX));
      ctx.stroke();
      ctx.fillStyle = colors.mirror;
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.fillText('y = x', g.toX(st.range * 0.72), g.toY(st.range * 0.72) - 10);
      ctx.restore();
    }

    // y = a^x
    if (st.showExpo) {
      ctx.save();
      ctx.lineWidth = 3;
      ctx.strokeStyle = colors.expo;
      ctx.beginPath();
      var started = false;
      for (var px = 0; px <= w; px += 2) {
        var x = g.fromX(px);
        var y = Math.pow(st.a, x);
        if (!isFinite(y) || y > st.range * 3 || y < -st.range * 3) {
          started = false;
          continue;
        }
        var py = g.toY(y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // y = log_a(x)
    if (st.showLog) {
      ctx.save();
      ctx.lineWidth = 3;
      ctx.strokeStyle = colors.log;
      ctx.beginPath();
      var logStarted = false;
      var lnA = Math.log(st.a);
      var startPx = Math.max(0, Math.floor(g.toX(0)) + 1);
      for (var lpx = startPx; lpx <= w; lpx += 1.5) {
        var lx = g.fromX(lpx);
        if (lx <= 0.0005) continue;
        var ly = Math.log(lx) / lnA;
        if (!isFinite(ly) || ly > st.range * 3 || ly < -st.range * 3) {
          logStarted = false;
          continue;
        }
        var lpy = g.toY(ly);
        if (!logStarted) {
          ctx.moveTo(lpx, lpy);
          logStarted = true;
        } else {
          ctx.lineTo(lpx, lpy);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Key Points
    if (st.showKeyPts) {
      if (st.showExpo && st.showLog) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = colors.mirror;
        ctx.beginPath();
        ctx.moveTo(g.toX(0), g.toY(1));
        ctx.lineTo(g.toX(1), g.toY(0));
        ctx.moveTo(g.toX(1), g.toY(st.a));
        ctx.lineTo(g.toX(st.a), g.toY(1));
        ctx.stroke();
        ctx.restore();
      }
      if (st.showExpo) {
        drawLabeledPoint(ctx, g.toX(0), g.toY(1), colors.expo, '(0, 1)', colors.pointBg, -46, -12);
        drawLabeledPoint(ctx, g.toX(1), g.toY(st.a), colors.expo, '(1, ' + fmtNum(st.a, 2) + ')', colors.pointBg, 8, -12);
      }
      if (st.showLog) {
        drawLabeledPoint(ctx, g.toX(1), g.toY(0), colors.log, '(1, 0)', colors.pointBg, 8, 16);
        drawLabeledPoint(ctx, g.toX(st.a), g.toY(1), colors.log, '(' + fmtNum(st.a, 2) + ', 1)', colors.pointBg, 8, 14);
      }
    }

    // Interactive Reflection Probe Point
    var y0 = Math.pow(st.a, st.x0);
    if (isFinite(y0) && y0 < 50) {
      var p1x = g.toX(st.x0);
      var p1y = g.toY(y0);
      var p2x = g.toX(y0);
      var p2y = g.toY(st.x0);

      if (st.showExpo && st.showLog) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#10B981';
        ctx.beginPath();
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.stroke();
        ctx.restore();
      }
      if (st.showExpo) {
        drawLabeledPoint(ctx, p1x, p1y, '#10B981', '', colors.pointBg);
      }
      if (st.showLog) {
        drawLabeledPoint(ctx, p2x, p2y, '#10B981', '', colors.pointBg);
      }
    }

    updateMirrorUI();
  }

  function updateMirrorUI() {
    var st = appState.mirror;
    var aStr = fmtNum(st.a, 2);
    document.getElementById('mirror-a-val').textContent = 'a = ' + aStr;
    document.getElementById('mirror-x0-val').textContent = 'x₀ = ' + fmtNum(st.x0, 2);

    var y0 = Math.pow(st.a, st.x0);
    document.getElementById('probe-expo-coord').textContent = '(' + fmtNum(st.x0, 2) + ', ' + fmtNum(y0, 2) + ')';
    document.getElementById('probe-log-coord').textContent = '(' + fmtNum(y0, 2) + ', ' + fmtNum(st.x0, 2) + ')';

    var banner = document.getElementById('mirror-status-banner');
    var statusText = document.getElementById('mirror-status-text');
    var statusArrow = document.getElementById('mirror-status-arrow');
    if (st.a > 1) {
      banner.className = 'status-banner increasing';
      statusText.textContent = 'ฟังก์ชันเพิ่ม (a > 1)';
      statusArrow.textContent = '↗ เพิ่มขึ้นตลอด';
    } else {
      banner.className = 'status-banner decreasing';
      statusText.textContent = 'ฟังก์ชันลด (0 < a < 1)';
      statusArrow.textContent = '↘ ลดลงตลอด';
    }

    document.getElementById('mirror-expo-key').textContent = '(0, 1) และ (1, ' + aStr + ')';
    document.getElementById('mirror-log-key').textContent = '(1, 0) และ (' + aStr + ', 1)';

    document.querySelectorAll('#mirror-a-presets .preset-chip').forEach(function (btn) {
      var v = parseFloat(btn.getAttribute('data-a'));
      btn.classList.toggle('active', Math.abs(v - st.a) < 0.03);
    });
  }

  /* ================= SUB-LAB 1B: TRANSFORMATIONS LAB ================= */
  function formatShiftExpr(varName, h) {
    if (Math.abs(h) < 0.001) return varName;
    if (h > 0) return varName + ' - ' + fmtNum(h, 1);
    return varName + ' + ' + fmtNum(Math.abs(h), 1);
  }

  function formatAddK(k) {
    if (Math.abs(k) < 0.001) return '';
    if (k > 0) return ' + ' + fmtNum(k, 1);
    return ' - ' + fmtNum(Math.abs(k), 1);
  }

  function drawTransformLab() {
    var canvas = document.getElementById('transform-canvas');
    if (!canvas) return;
    var setup = setupHiDPICanvas(canvas);
    var ctx = setup.ctx;
    var w = setup.w;
    var h = setup.h;
    var colors = getThemeColors();
    var st = appState.tf;
    var g = drawCartesianGrid(ctx, w, h, st.range, colors);
    var lnA = Math.log(st.a);

    // Ghost Parent Curve
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.ghost;
    ctx.beginPath();
    var gStarted = false;
    if (st.type === 'expo') {
      for (var px = 0; px <= w; px += 2) {
        var x = g.fromX(px);
        var y = Math.pow(st.a, x);
        if (!isFinite(y) || Math.abs(y) > st.range * 3) { gStarted = false; continue; }
        if (!gStarted) { ctx.moveTo(px, g.toY(y)); gStarted = true; } else { ctx.lineTo(px, g.toY(y)); }
      }
    } else {
      var startPx = Math.max(0, Math.floor(g.toX(0)) + 1);
      for (var lpx = startPx; lpx <= w; lpx += 1.5) {
        var lx = g.fromX(lpx);
        if (lx <= 0.001) continue;
        var ly = Math.log(lx) / lnA;
        if (!isFinite(ly) || Math.abs(ly) > st.range * 3) { gStarted = false; continue; }
        if (!gStarted) { ctx.moveTo(lpx, g.toY(ly)); gStarted = true; } else { ctx.lineTo(lpx, g.toY(ly)); }
      }
    }
    ctx.stroke();
    ctx.restore();

    // Shifted Asymptote
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = colors.asymRed;
    ctx.beginPath();
    if (st.type === 'expo') {
      var ay = g.toY(st.k);
      ctx.moveTo(0, ay);
      ctx.lineTo(w, ay);
      ctx.stroke();
      ctx.fillStyle = colors.asymRed;
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.fillText('เส้นกำกับ y = ' + fmtNum(st.k, 1), 12, ay - 8);
    } else {
      var ax = g.toX(st.h);
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax, h);
      ctx.stroke();
      ctx.fillStyle = colors.asymRed;
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.fillText('เส้นกำกับ x = ' + fmtNum(st.h, 1), ax + 8, 22);
    }
    ctx.restore();

    // Shifted Curve
    var activeColor = st.type === 'expo' ? colors.expo : colors.log;
    document.getElementById('tf-active-swatch').style.background = activeColor;
    ctx.save();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = activeColor;
    ctx.beginPath();
    var started = false;
    if (st.type === 'expo') {
      for (var sx = 0; sx <= w; sx += 2) {
        var xv = g.fromX(sx);
        var yv = Math.pow(st.a, xv - st.h) + st.k;
        if (!isFinite(yv) || Math.abs(yv) > st.range * 3) { started = false; continue; }
        if (!started) { ctx.moveTo(sx, g.toY(yv)); started = true; } else { ctx.lineTo(sx, g.toY(yv)); }
      }
    } else {
      var sStart = Math.max(0, Math.floor(g.toX(st.h)) + 1);
      for (var slx = sStart; slx <= w; slx += 1.5) {
        var xlv = g.fromX(slx);
        if (xlv - st.h <= 0.001) continue;
        var ylv = Math.log(xlv - st.h) / lnA + st.k;
        if (!isFinite(ylv) || Math.abs(ylv) > st.range * 3) { started = false; continue; }
        if (!started) { ctx.moveTo(slx, g.toY(ylv)); started = true; } else { ctx.lineTo(slx, g.toY(ylv)); }
      }
    }
    ctx.stroke();
    ctx.restore();

    // Anchor Point
    var ancX = st.type === 'expo' ? st.h : 1 + st.h;
    var ancY = st.type === 'expo' ? 1 + st.k : st.k;
    drawLabeledPoint(
      ctx,
      g.toX(ancX),
      g.toY(ancY),
      activeColor,
      '(' + fmtNum(ancX, 1) + ', ' + fmtNum(ancY, 1) + ')',
      colors.pointBg,
      10,
      -12
    );

    updateTransformUI();
  }

  function updateTransformUI() {
    var st = appState.tf;
    document.getElementById('tf-a-val').textContent = 'a = ' + fmtNum(st.a, 2);
    document.getElementById('tf-h-val').textContent = 'h = ' + fmtNum(st.h, 1);
    document.getElementById('tf-k-val').textContent = 'k = ' + fmtNum(st.k, 1);

    var formulaEl = document.getElementById('tf-formula-display');
    var domEl = document.getElementById('tf-domain');
    var rngEl = document.getElementById('tf-range');
    var asymEl = document.getElementById('tf-asymptote');
    var ancEl = document.getElementById('tf-anchor');

    var aStr = fmtNum(st.a, 2);
    var xShift = formatShiftExpr('x', st.h);
    var kStr = formatAddK(st.k);

    if (st.type === 'expo') {
      formulaEl.innerHTML = '$y = (' + aStr + ')^{' + xShift + '}' + kStr + '$';
      domEl.innerHTML = '$\\mathbb{R} = (-\\infty, \\infty)$';
      rngEl.innerHTML = '$(' + fmtNum(st.k, 1) + ', \\infty)$';
      asymEl.innerHTML = 'แนวนอน $y = ' + fmtNum(st.k, 1) + '$';
      ancEl.innerHTML = '$(' + fmtNum(st.h, 1) + ',\\; ' + fmtNum(1 + st.k, 1) + ')$';
    } else {
      formulaEl.innerHTML = '$y = \\log_{' + aStr + '}(' + xShift + ')' + kStr + '$';
      domEl.innerHTML = '$(' + fmtNum(st.h, 1) + ', \\infty)$';
      rngEl.innerHTML = '$\\mathbb{R} = (-\\infty, \\infty)$';
      asymEl.innerHTML = 'แนวตั้ง $x = ' + fmtNum(st.h, 1) + '$';
      ancEl.innerHTML = '$(' + fmtNum(1 + st.h, 1) + ',\\; ' + fmtNum(st.k, 1) + ')$';
    }
    renderMathIn(document.getElementById('sublab-transform'));
  }

  /* ================= SUB-LAB 1C: REAL-WORLD GROWTH & DECAY ================= */
  function drawRealWorldLab() {
    var canvas = document.getElementById('rw-canvas');
    if (!canvas) return;
    var setup = setupHiDPICanvas(canvas);
    var ctx = setup.ctx;
    var w = setup.w;
    var h = setup.h;
    var colors = getThemeColors();
    var st = appState.rw;

    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, w, h);

    var pad = { left: 68, right: 24, top: 24, bottom: 42 };
    var plotW = w - pad.left - pad.right;
    var plotH = h - pad.top - pad.bottom;

    var maxT = st.scenario === 'interest' ? st.t : st.ht;
    var maxY = st.scenario === 'interest'
      ? st.P * Math.pow(1 + st.r / 100, st.t) * 1.12
      : st.N0 * 1.12;
    if (maxY <= 0) maxY = 100;

    function toPX(tVal) { return pad.left + (tVal / maxT) * plotW; }
    function toPY(yVal) { return pad.top + plotH - (yVal / maxY) * plotH; }

    // Horizontal grid
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.fillStyle = colors.label;
    ctx.font = '600 11px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    var ySteps = 5;
    for (var i = 0; i <= ySteps; i++) {
      var yVal = (maxY / ySteps) * i;
      var py = toPY(yVal);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(w - pad.right, py);
      ctx.stroke();
      var yLabel = yVal >= 1000 ? fmtComma(Math.round(yVal)) : fmtNum(yVal, 1);
      ctx.fillText(yLabel, pad.left - 8, py);
    }

    // Axes
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(w - pad.right, pad.top + plotH);
    ctx.stroke();

    // X ticks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    var xTicks = Math.min(6, Math.max(3, Math.floor(maxT)));
    for (var k = 0; k <= xTicks; k++) {
      var tVal = (maxT / xTicks) * k;
      var px = toPX(tVal);
      ctx.fillText(fmtNum(tVal, 1), px, pad.top + plotH + 8);
    }
    ctx.fillText(st.scenario === 'interest' ? 'เวลา t (ปี)' : 'เวลา t (' + st.unit + ')', pad.left + plotW / 2, h - 16);

    // Curve + Shaded Area
    var curveColor = st.scenario === 'interest' ? colors.growth : colors.decay;
    ctx.save();
    ctx.beginPath();
    var samples = 120;
    for (var s = 0; s <= samples; s++) {
      var tv = (maxT / samples) * s;
      var yv = st.scenario === 'interest'
        ? st.P * Math.pow(1 + st.r / 100, tv)
        : st.N0 * Math.pow(0.5, tv / st.T);
      var cxp = toPX(tv);
      var cyp = toPY(yv);
      if (s === 0) ctx.moveTo(cxp, cyp);
      else ctx.lineTo(cxp, cyp);
    }
    ctx.strokeStyle = curveColor;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Fill under curve
    ctx.lineTo(toPX(maxT), pad.top + plotH);
    ctx.lineTo(toPX(0), pad.top + plotH);
    ctx.closePath();
    ctx.fillStyle = st.scenario === 'interest' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(220, 38, 38, 0.13)';
    ctx.fill();
    ctx.restore();

    // Reference Lines
    if (st.scenario === 'interest') {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = colors.mirror;
      ctx.lineWidth = 1.6;
      var pyP = toPY(st.P);
      ctx.beginPath();
      ctx.moveTo(pad.left, pyP);
      ctx.lineTo(w - pad.right, pyP);
      ctx.stroke();
      ctx.fillStyle = colors.label;
      ctx.textAlign = 'left';
      ctx.fillText('เงินต้น P = ' + fmtComma(st.P), pad.left + 8, pyP - 12);
      ctx.restore();
    } else {
      // Mark half-life steps T, 2T, 3T...
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = colors.mirror;
      ctx.lineWidth = 1.3;
      for (var n = 1; n * st.T <= maxT; n++) {
        var htX = toPX(n * st.T);
        var htY = toPY(st.N0 * Math.pow(0.5, n));
        ctx.beginPath();
        ctx.moveTo(htX, pad.top + plotH);
        ctx.lineTo(htX, htY);
        ctx.stroke();
        drawLabeledPoint(ctx, htX, htY, curveColor, n + 'T (' + fmtNum(100 * Math.pow(0.5, n), 1) + '%)', colors.pointBg, 6, -12);
      }
      ctx.restore();
    }

    // End Point
    var endY = st.scenario === 'interest'
      ? st.P * Math.pow(1 + st.r / 100, maxT)
      : st.N0 * Math.pow(0.5, maxT / st.T);
    drawLabeledPoint(ctx, toPX(maxT), toPY(endY), curveColor, '', colors.pointBg);

    updateRealWorldUI();
  }

  function updateRealWorldUI() {
    var st = appState.rw;
    var titleEl = document.getElementById('rw-chart-title');
    var formulaEl = document.getElementById('rw-formula-display');
    var thead = document.getElementById('rw-table-head');
    var tbody = document.getElementById('rw-table-body');

    if (st.scenario === 'interest') {
      document.getElementById('rw-p-val').textContent = fmtComma(st.P) + ' บาท';
      document.getElementById('rw-r-val').textContent = fmtNum(st.r, 1) + '%';
      document.getElementById('rw-t-val').textContent = st.t + ' ปี';

      var finalAmt = st.P * Math.pow(1 + st.r / 100, st.t);
      var interestEarned = finalAmt - st.P;
      var doubleTime = Math.log(2) / Math.log(1 + st.r / 100);

      titleEl.innerHTML = 'จำลองดอกเบี้ยทบต้น $A(t) = P(1+r)^t$';
      formulaEl.innerHTML = '$A(' + st.t + ') = ' + fmtComma(st.P) + '(1 + ' + fmtNum(st.r / 100, 3) + ')^{' + st.t + '}$';

      document.getElementById('rw-kpi1-label').textContent = 'เงินรวมเมื่อครบ ' + st.t + ' ปี';
      document.getElementById('rw-kpi1-val').textContent = fmtComma(Math.round(finalAmt)) + ' ฿';
      document.getElementById('rw-kpi2-label').textContent = 'ดอกเบี้ยสะสม';
      document.getElementById('rw-kpi2-val').textContent = '+' + fmtComma(Math.round(interestEarned)) + ' ฿';
      document.getElementById('rw-kpi3-label').textContent = 'เวลาเงินเพิ่มเป็น 2 เท่า';
      document.getElementById('rw-kpi3-val').textContent = fmtNum(doubleTime, 1) + ' ปี';

      thead.innerHTML = '<tr><th>ปีที่ (t)</th><th>เงินรวม A(t) (บาท)</th><th>ดอกเบี้ยสะสม (บาท)</th><th>เพิ่มขึ้นจากต้น (%)</th></tr>';
      var rows = [];
      var step = st.t > 12 ? Math.ceil(st.t / 10) : 1;
      for (var yr = 0; yr <= st.t; yr += step) {
        var aVal = st.P * Math.pow(1 + st.r / 100, yr);
        var gain = aVal - st.P;
        var pct = (gain / st.P) * 100;
        rows.push('<tr><td>' + yr + '</td><td><strong>' + fmtComma(aVal, 2) + '</strong></td><td>' + fmtComma(gain, 2) + '</td><td>+' + fmtNum(pct, 1) + '%</td></tr>');
      }
      if (st.t % step !== 0) {
        rows.push('<tr><td>' + st.t + '</td><td><strong>' + fmtComma(finalAmt, 2) + '</strong></td><td>' + fmtComma(interestEarned, 2) + '</td><td>+' + fmtNum((interestEarned / st.P) * 100, 1) + '%</td></tr>');
      }
      tbody.innerHTML = rows.join('');
    } else {
      document.getElementById('rw-hl-unit1').textContent = st.unit;
      document.getElementById('rw-hl-unit2').textContent = st.unit;
      document.getElementById('rw-n0-val').textContent = fmtComma(st.N0) + ' กรัม';
      document.getElementById('rw-hl-val').textContent = fmtNum(st.T, 1) + ' ' + st.unit;
      document.getElementById('rw-ht-val').textContent = st.ht + ' ' + st.unit;

      var cycles = st.ht / st.T;
      var remain = st.N0 * Math.pow(0.5, cycles);
      var remainPct = (remain / st.N0) * 100;

      titleEl.innerHTML = 'จำลองครึ่งชีวิตกัมมันตรังสี $N(t) = N_0\\left(\\frac{1}{2}\\right)^{t/T}$';
      formulaEl.innerHTML = '$N(' + st.ht + ') = ' + st.N0 + '\\left(\\dfrac{1}{2}\\right)^{' + st.ht + '/' + fmtNum(st.T, 1) + '}$';

      document.getElementById('rw-kpi1-label').textContent = 'ปริมาณคงเหลือ N(t)';
      document.getElementById('rw-kpi1-val').textContent = fmtNum(remain, 2) + ' กรัม';
      document.getElementById('rw-kpi2-label').textContent = 'ร้อยละที่เหลือ';
      document.getElementById('rw-kpi2-val').textContent = fmtNum(remainPct, 1) + '%';
      document.getElementById('rw-kpi3-label').textContent = 'จำนวนรอบครึ่งชีวิต';
      document.getElementById('rw-kpi3-val').textContent = fmtNum(cycles, 2) + ' รอบ';

      thead.innerHTML = '<tr><th>เวลา t (' + st.unit + ')</th><th>รอบครึ่งชีวิต (t/T)</th><th>คงเหลือ N(t) (กรัม)</th><th>ร้อยละคงเหลือ</th></tr>';
      var hRows = [];
      var maxCycles = Math.min(8, Math.ceil(st.ht / st.T));
      for (var c = 0; c <= maxCycles; c++) {
        var tv = c * st.T;
        if (tv > st.ht + 0.01) break;
        var nv = st.N0 * Math.pow(0.5, c);
        hRows.push('<tr><td>' + fmtNum(tv, 1) + '</td><td>' + c + 'T</td><td><strong>' + fmtNum(nv, 2) + '</strong></td><td>' + fmtNum(100 * Math.pow(0.5, c), 2) + '%</td></tr>');
      }
      if (Math.abs(st.ht - Math.floor(st.ht / st.T) * st.T) > 0.05) {
        hRows.push('<tr><td>' + st.ht + '</td><td>' + fmtNum(cycles, 2) + 'T</td><td><strong>' + fmtNum(remain, 2) + '</strong></td><td>' + fmtNum(remainPct, 2) + '%</td></tr>');
      }
      tbody.innerHTML = hRows.join('');
    }
    renderMathIn(document.getElementById('sublab-realworld'));
  }

  /* ================= MODE 2: CLASSROOM QUIZ BANK ================= */
  var QUIZ_BANK = lessonExamples.QUIZ_BANK();

  function getFilteredQuestions() {
    if (appState.quiz.category === 'all') return QUIZ_BANK;
    return QUIZ_BANK.filter(function (q) {
      return q.cat === appState.quiz.category;
    });
  }

  function populateQuizDropdown() {
    var select = document.getElementById('quiz-question-select');
    var list = getFilteredQuestions();
    select.innerHTML = '';
    list.forEach(function (item, idx) {
      var opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = 'ข้อ ' + (idx + 1) + ' • ' + item.catLabel;
      select.appendChild(opt);
    });
    if (appState.quiz.currentIndex >= list.length) {
      appState.quiz.currentIndex = 0;
    }
    select.value = String(appState.quiz.currentIndex);
  }

  function renderQuizQuestion() {
    var list = getFilteredQuestions();
    if (!list.length) return;
    if (appState.quiz.currentIndex >= list.length) appState.quiz.currentIndex = 0;
    var item = list[appState.quiz.currentIndex];

    document.getElementById('quiz-cat-badge').textContent = item.catLabel;
    document.getElementById('quiz-trap-badge').style.display = item.trap ? 'inline-flex' : 'none';
    document.getElementById('quiz-counter').textContent = 'ข้อ ' + (appState.quiz.currentIndex + 1) + ' / ' + list.length;
    document.getElementById('quiz-question-select').value = String(appState.quiz.currentIndex);

    var qEl = document.getElementById('quiz-question-text');
    qEl.innerHTML = item.q;

    var hintBox = document.getElementById('quiz-hint-box');
    hintBox.innerHTML = '<strong>💡 คำใบ้:</strong> ' + item.hint;
    hintBox.classList.toggle('visible', appState.quiz.hintVisible);

    var solBox = document.getElementById('quiz-solution-box');
    var hiddenPh = document.getElementById('quiz-hidden-placeholder');
    var revContent = document.getElementById('quiz-revealed-content');
    var toggleLabel = document.getElementById('quiz-toggle-label');

    if (appState.quiz.revealed) {
      solBox.classList.remove('hidden-state');
      solBox.classList.add('revealed-state');
      hiddenPh.style.display = 'none';
      revContent.style.display = 'block';
      toggleLabel.textContent = 'ซ่อนเฉลย';

      document.getElementById('quiz-answer-headline').innerHTML = '✅ คำตอบ: ' + item.ans;
      document.getElementById('quiz-solution-steps').innerHTML =
        '<ol>' + item.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>';

      var trapEl = document.getElementById('quiz-trap-note');
      if (item.trapNote) {
        trapEl.innerHTML = '<strong>⚠️ ' + item.trapNote + '</strong>';
        trapEl.style.display = 'block';
      } else {
        trapEl.style.display = 'none';
      }
    } else {
      solBox.classList.add('hidden-state');
      solBox.classList.remove('revealed-state');
      hiddenPh.style.display = 'block';
      revContent.style.display = 'none';
      toggleLabel.textContent = 'แสดงเฉลยละเอียด';
    }

    renderMathIn(document.getElementById('mode-quiz'));
  }

  function toggleQuizAnswer() {
    appState.quiz.revealed = !appState.quiz.revealed;
    renderQuizQuestion();
  }

  function randomQuizQuestion() {
    var list = getFilteredQuestions();
    if (list.length <= 1) return;
    var nextIdx = appState.quiz.currentIndex;
    while (nextIdx === appState.quiz.currentIndex) {
      nextIdx = Math.floor(Math.random() * list.length);
    }
    appState.quiz.currentIndex = nextIdx;
    appState.quiz.revealed = false;
    appState.quiz.hintVisible = false;
    renderQuizQuestion();
  }

  /* ================= SCREEN ANNOTATION PEN ================= */
  var penState = {
    active: false,
    drawing: false,
    color: '#DC2626',
    sizeIdx: 1,
    sizes: [2.5, 4.5, 8],
    sizeLabels: ['บาง', 'กลาง', 'หนา'],
    strokes: [],
    currentStroke: null
  };

  function resizePenCanvas() {
    var canvas = document.getElementById('pen-canvas');
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawPenStrokes();
  }

  function redrawPenStrokes() {
    var canvas = document.getElementById('pen-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    penState.strokes.forEach(function (st) {
      if (st.points.length < 2) return;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.size;
      ctx.beginPath();
      ctx.moveTo(st.points[0].x, st.points[0].y);
      for (var i = 1; i < st.points.length; i++) {
        ctx.lineTo(st.points[i].x, st.points[i].y);
      }
      ctx.stroke();
    });
  }

  function setPenActive(on) {
    penState.active = on;
    var canvas = document.getElementById('pen-canvas');
    var bar = document.getElementById('pen-toolbar');
    var btn = document.getElementById('btn-pen');
    canvas.classList.toggle('active', on);
    bar.classList.toggle('visible', on);
    btn.classList.toggle('active', on);
    if (on) {
      resizePenCanvas();
      showToast('เปิดโหมดปากกาวาดบนหน้าจอ');
    }
  }

  /* ================= EVENT LISTENERS ================= */
  function bindEvents() {
    // Mode tabs
    document.querySelectorAll('.mode-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setMode(btn.getAttribute('data-mode'));
      });
    });

    // Sublab tabs
    document.querySelectorAll('.sublab-btn[data-sublab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSublab(btn.getAttribute('data-sublab'));
      });
    });

    // Theme, Font Scale, Fullscreen, Pen
    document.getElementById('btn-theme').addEventListener('click', function () {
      appState.theme = appState.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
    });

    document.getElementById('btn-font-scale').addEventListener('click', function () {
      appState.fontScale = (appState.fontScale % 3) + 1;
      applyFontScale();
      showToast('ขนาดตัวอักษรระดับ ' + appState.fontScale + '/3');
    });

    document.getElementById('btn-fullscreen').addEventListener('click', function () {
      try {
        if (!document.fullscreenElement) {
          if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(function () {
              showToast('เบราว์เซอร์ไม่รองรับโหมดเต็มจอในหน้าต่างนี้');
            });
          }
        } else if (document.exitFullscreen) {
          document.exitFullscreen().catch(function () {});
        }
      } catch (e) {
        showToast('ไม่สามารถสลับโหมดเต็มจอได้');
      }
    });

    document.getElementById('btn-pen').addEventListener('click', function () {
      setPenActive(!penState.active);
    });

    // Mirror Lab Controls
    var aSlider = document.getElementById('mirror-a-slider');
    aSlider.addEventListener('input', function () {
      var nextA = sanitizeBaseA(aSlider.value, appState.mirror.a);
      appState.mirror.a = nextA;
      aSlider.value = String(nextA);
      drawMirrorLab();
    });

    document.querySelectorAll('#mirror-a-presets .preset-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = parseFloat(btn.getAttribute('data-a'));
        appState.mirror.a = val;
        aSlider.value = String(val);
        drawMirrorLab();
      });
    });

    var x0Slider = document.getElementById('mirror-x0-slider');
    x0Slider.addEventListener('input', function () {
      appState.mirror.x0 = parseFloat(x0Slider.value);
      drawMirrorLab();
    });

    ['chk-show-expo', 'chk-show-log', 'chk-show-yx', 'chk-show-keypts', 'chk-show-asym'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', function () {
        appState.mirror.showExpo = document.getElementById('chk-show-expo').checked;
        appState.mirror.showLog = document.getElementById('chk-show-log').checked;
        appState.mirror.showYX = document.getElementById('chk-show-yx').checked;
        appState.mirror.showKeyPts = document.getElementById('chk-show-keypts').checked;
        appState.mirror.showAsym = document.getElementById('chk-show-asym').checked;
        drawMirrorLab();
      });
    });

    document.getElementById('mirror-zoom-in').addEventListener('click', function () {
      appState.mirror.range = Math.max(3, appState.mirror.range - 1.5);
      drawMirrorLab();
    });
    document.getElementById('mirror-zoom-out').addEventListener('click', function () {
      appState.mirror.range = Math.min(14, appState.mirror.range + 1.5);
      drawMirrorLab();
    });
    document.getElementById('mirror-reset-view').addEventListener('click', function () {
      appState.mirror.range = 7;
      appState.mirror.a = 2;
      appState.mirror.x0 = 1;
      aSlider.value = '2';
      x0Slider.value = '1';
      drawMirrorLab();
    });

    // Interactive Canvas Pointer for Mirror Probe
    var mCanvas = document.getElementById('mirror-canvas');
    function updateProbeFromPointer(e) {
      var rect = mCanvas.getBoundingClientRect();
      var px = e.clientX - rect.left;
      var cx = rect.width / 2;
      var scale = Math.min(rect.width, rect.height) / (2 * appState.mirror.range);
      var xVal = (px - cx) / scale;
      xVal = Math.max(-3, Math.min(3, Math.round(xVal * 20) / 20));
      appState.mirror.x0 = xVal;
      x0Slider.value = String(xVal);
      drawMirrorLab();
    }
    mCanvas.addEventListener('pointerdown', function (e) {
      appState.mirror.dragging = true;
      updateProbeFromPointer(e);
    });
    mCanvas.addEventListener('pointermove', function (e) {
      if (appState.mirror.dragging) updateProbeFromPointer(e);
    });
    window.addEventListener('pointerup', function () {
      appState.mirror.dragging = false;
    });

    // Transformations Lab Controls
    document.getElementById('tf-type-expo').addEventListener('click', function () {
      appState.tf.type = 'expo';
      document.getElementById('tf-type-expo').classList.add('active');
      document.getElementById('tf-type-log').classList.remove('active');
      drawTransformLab();
    });
    document.getElementById('tf-type-log').addEventListener('click', function () {
      appState.tf.type = 'log';
      document.getElementById('tf-type-log').classList.add('active');
      document.getElementById('tf-type-expo').classList.remove('active');
      drawTransformLab();
    });
    var tfASlider = document.getElementById('tf-a-slider');
    tfASlider.addEventListener('input', function () {
      var nextA = sanitizeBaseA(tfASlider.value, appState.tf.a);
      appState.tf.a = nextA;
      tfASlider.value = String(nextA);
      drawTransformLab();
    });
    document.getElementById('tf-h-slider').addEventListener('input', function (e) {
      appState.tf.h = parseFloat(e.target.value);
      drawTransformLab();
    });
    document.getElementById('tf-k-slider').addEventListener('input', function (e) {
      appState.tf.k = parseFloat(e.target.value);
      drawTransformLab();
    });
    document.getElementById('tf-reset-btn').addEventListener('click', function () {
      appState.tf.h = 0;
      appState.tf.k = 0;
      document.getElementById('tf-h-slider').value = '0';
      document.getElementById('tf-k-slider').value = '0';
      drawTransformLab();
    });

    // Real-World Lab Controls
    document.getElementById('rw-mode-interest').addEventListener('click', function () {
      appState.rw.scenario = 'interest';
      document.getElementById('rw-mode-interest').classList.add('active');
      document.getElementById('rw-mode-halflife').classList.remove('active');
      document.getElementById('rw-controls-interest').style.display = 'block';
      document.getElementById('rw-controls-halflife').style.display = 'none';
      drawRealWorldLab();
    });
    document.getElementById('rw-mode-halflife').addEventListener('click', function () {
      appState.rw.scenario = 'halflife';
      document.getElementById('rw-mode-halflife').classList.add('active');
      document.getElementById('rw-mode-interest').classList.remove('active');
      document.getElementById('rw-controls-interest').style.display = 'none';
      document.getElementById('rw-controls-halflife').style.display = 'block';
      drawRealWorldLab();
    });

    document.getElementById('rw-p-slider').addEventListener('input', function (e) {
      appState.rw.P = parseFloat(e.target.value);
      drawRealWorldLab();
    });
    document.getElementById('rw-r-slider').addEventListener('input', function (e) {
      appState.rw.r = parseFloat(e.target.value);
      drawRealWorldLab();
    });
    document.getElementById('rw-t-slider').addEventListener('input', function (e) {
      appState.rw.t = parseInt(e.target.value, 10);
      drawRealWorldLab();
    });

    document.querySelectorAll('#rw-isotope-presets .preset-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#rw-isotope-presets .preset-chip').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        appState.rw.T = parseFloat(btn.getAttribute('data-half'));
        appState.rw.unit = btn.getAttribute('data-unit');
        document.getElementById('rw-hl-slider').value = String(appState.rw.T);
        drawRealWorldLab();
      });
    });
    document.getElementById('rw-n0-slider').addEventListener('input', function (e) {
      appState.rw.N0 = parseFloat(e.target.value);
      drawRealWorldLab();
    });
    document.getElementById('rw-hl-slider').addEventListener('input', function (e) {
      appState.rw.T = parseFloat(e.target.value);
      drawRealWorldLab();
    });
    document.getElementById('rw-ht-slider').addEventListener('input', function (e) {
      appState.rw.ht = parseInt(e.target.value, 10);
      drawRealWorldLab();
    });

    // Quiz Controls
    document.querySelectorAll('#quiz-cat-buttons .sublab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#quiz-cat-buttons .sublab-btn').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        appState.quiz.category = btn.getAttribute('data-cat');
        appState.quiz.currentIndex = 0;
        appState.quiz.revealed = false;
        appState.quiz.hintVisible = false;
        populateQuizDropdown();
        renderQuizQuestion();
      });
    });

    document.getElementById('quiz-question-select').addEventListener('change', function (e) {
      appState.quiz.currentIndex = parseInt(e.target.value, 10) || 0;
      appState.quiz.revealed = false;
      appState.quiz.hintVisible = false;
      renderQuizQuestion();
    });

    document.getElementById('quiz-toggle-ans').addEventListener('click', toggleQuizAnswer);
    document.getElementById('quiz-solution-box').addEventListener('click', function () {
      if (!appState.quiz.revealed) toggleQuizAnswer();
    });
    document.getElementById('quiz-hint-btn').addEventListener('click', function () {
      appState.quiz.hintVisible = !appState.quiz.hintVisible;
      renderQuizQuestion();
    });
    document.getElementById('quiz-prev-btn').addEventListener('click', function () {
      var list = getFilteredQuestions();
      appState.quiz.currentIndex = (appState.quiz.currentIndex - 1 + list.length) % list.length;
      appState.quiz.revealed = false;
      appState.quiz.hintVisible = false;
      renderQuizQuestion();
    });
    document.getElementById('quiz-next-btn').addEventListener('click', function () {
      var list = getFilteredQuestions();
      appState.quiz.currentIndex = (appState.quiz.currentIndex + 1) % list.length;
      appState.quiz.revealed = false;
      appState.quiz.hintVisible = false;
      renderQuizQuestion();
    });
    document.getElementById('quiz-random-btn').addEventListener('click', randomQuizQuestion);

    // Keyboard shortcuts for Quiz Mode: Space (hide/reveal), R (random)
    window.addEventListener('keydown', function (e) {
      if (appState.mode !== 'quiz') return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        toggleQuizAnswer();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        randomQuizQuestion();
      }
    });

    // Annotation Pen Events
    var penCanvas = document.getElementById('pen-canvas');
    penCanvas.addEventListener('pointerdown', function (e) {
      if (!penState.active) return;
      penState.drawing = true;
      penCanvas.setPointerCapture(e.pointerId);
      penState.currentStroke = {
        color: penState.color,
        size: penState.sizes[penState.sizeIdx],
        points: [{ x: e.clientX, y: e.clientY }]
      };
      penState.strokes.push(penState.currentStroke);
    });
    penCanvas.addEventListener('pointermove', function (e) {
      if (!penState.active || !penState.drawing || !penState.currentStroke) return;
      penState.currentStroke.points.push({ x: e.clientX, y: e.clientY });
      redrawPenStrokes();
    });
    function finishStroke() {
      penState.drawing = false;
      penState.currentStroke = null;
    }
    penCanvas.addEventListener('pointerup', finishStroke);
    penCanvas.addEventListener('pointercancel', finishStroke);

    document.querySelectorAll('.pen-color').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.pen-color').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        penState.color = btn.getAttribute('data-color');
      });
    });
    document.getElementById('pen-size-btn').addEventListener('click', function () {
      penState.sizeIdx = (penState.sizeIdx + 1) % penState.sizes.length;
      document.getElementById('pen-size-btn').textContent = 'เส้น: ' + penState.sizeLabels[penState.sizeIdx];
    });
    document.getElementById('pen-undo-btn').addEventListener('click', function () {
      penState.strokes.pop();
      redrawPenStrokes();
    });
    document.getElementById('pen-clear-btn').addEventListener('click', function () {
      penState.strokes = [];
      redrawPenStrokes();
    });
    document.getElementById('pen-close-btn').addEventListener('click', function () {
      setPenActive(false);
    });

    // Window Resize
    window.addEventListener('resize', function () {
      redrawActiveCanvas();
      if (penState.active || penState.strokes.length) resizePenCanvas();
    });
  }

  /* ================= INITIALIZATION ================= */
  function init() {
    applyFontScale();
    applyTheme();
    bindEvents();
    populateQuizDropdown();
    renderQuizQuestion();
    drawMirrorLab();
    renderMathIn(document.body);
  }

  window.addEventListener('DOMContentLoaded', init);
  window.addEventListener('load', function () {
    renderMathIn(document.body);
    redrawActiveCanvas();
  });
})();

window.KruLessonLoaded = true;
