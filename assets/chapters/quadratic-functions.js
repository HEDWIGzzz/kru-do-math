(function () {
  'use strict';

  // ---------- Safe Storage & Toast ----------
  function safeGet(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage restriction
    }
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2200);
  }

  function renderMath(target) {
    if (typeof window.renderMathInElement === 'function' && target) {
      window.renderMathInElement(target, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  function fmtNum(n) {
    if (Math.abs(n) < 1e-9) return '0';
    var rounded = Math.round(n * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  }

  function fmtSigned(n) {
    var s = fmtNum(Math.abs(n));
    return n >= 0 ? '+ ' + s : '- ' + s;
  }

  // ---------- Theme, Font, Fullscreen ----------
  var htmlEl = document.documentElement;
  var btnTheme = document.getElementById('btnTheme');
  var savedTheme = safeGet('kru-do-math:theme', 'light');
  if (savedTheme === 'dark') {
    htmlEl.setAttribute('data-theme', 'dark');
    btnTheme.textContent = 'โหมดสว่าง';
  }

  btnTheme.addEventListener('click', function () {
    var isDark = htmlEl.getAttribute('data-theme') === 'dark';
    var next = isDark ? 'light' : 'dark';
    htmlEl.setAttribute('data-theme', next);
    btnTheme.textContent = next === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    safeSet('kru-do-math:theme', next);
    drawExploreGraph();
    drawQuizGraph();
  });

  var btnFontScale = document.getElementById('btnFontScale');
  var isLargeFont = safeGet('kdm_large_font', '0') === '1';
  if (isLargeFont) {
    htmlEl.classList.add('large-font');
    btnFontScale.classList.add('active');
  }

  btnFontScale.addEventListener('click', function () {
    isLargeFont = !isLargeFont;
    htmlEl.classList.toggle('large-font', isLargeFont);
    btnFontScale.classList.toggle('active', isLargeFont);
    safeSet('kdm_large_font', isLargeFont ? '1' : '0');
  });

  var btnFullscreen = document.getElementById('btnFullscreen');
  btnFullscreen.addEventListener('click', function () {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {
          showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้');
        });
      } else {
        showToast('อุปกรณ์นี้ไม่รองรับโหมดเต็มจอ');
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  });

  // ---------- Tabs ----------
  var currentTab = 'explore';
  var tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tab = btn.getAttribute('data-tab');
      currentTab = tab;
      tabBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.querySelectorAll('.mode-panel').forEach(function (p) {
        p.classList.toggle('active', p.id === 'panel-' + tab);
      });
      if (tab === 'quiz') {
        drawQuizGraph();
      }
      renderMath(document.getElementById('panel-' + tab));
    });
  });

  // ---------- Annotation Drawing Overlay ----------
  var drawCanvas = document.getElementById('drawCanvas');
  var drawCtx = drawCanvas.getContext('2d');
  var btnDraw = document.getElementById('btnDraw');
  var drawPalette = document.getElementById('drawPalette');
  var isDrawMode = false;
  var isPointerDown = false;
  var drawColor = '#DC2626';

  function resizeDrawCanvas() {
    var dpr = window.devicePixelRatio || 1;
    drawCanvas.width = window.innerWidth * dpr;
    drawCanvas.height = window.innerHeight * dpr;
    drawCanvas.style.width = window.innerWidth + 'px';
    drawCanvas.style.height = window.innerHeight + 'px';
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeDrawCanvas();
  window.addEventListener('resize', resizeDrawCanvas);

  function toggleDrawMode(force) {
    isDrawMode = typeof force === 'boolean' ? force : !isDrawMode;
    drawCanvas.classList.toggle('drawing-active', isDrawMode);
    btnDraw.classList.toggle('active', isDrawMode);
    drawPalette.classList.toggle('visible', isDrawMode);
  }

  btnDraw.addEventListener('click', function () { toggleDrawMode(); });
  document.getElementById('btnCloseDraw').addEventListener('click', function () { toggleDrawMode(false); });
  document.getElementById('btnClearDraw').addEventListener('click', function () {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  });

  document.querySelectorAll('.color-dot').forEach(function (dot) {
    dot.addEventListener('click', function () {
      document.querySelectorAll('.color-dot').forEach(function (d) { d.classList.remove('selected'); });
      dot.classList.add('selected');
      drawColor = dot.getAttribute('data-color');
    });
  });

  drawCanvas.addEventListener('pointerdown', function (e) {
    if (!isDrawMode) return;
    isPointerDown = true;
    drawCanvas.setPointerCapture(e.pointerId);
    drawCtx.beginPath();
    drawCtx.moveTo(e.clientX, e.clientY);
    drawCtx.strokeStyle = drawColor;
    drawCtx.lineWidth = 3.5;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
  });

  drawCanvas.addEventListener('pointermove', function (e) {
    if (!isDrawMode || !isPointerDown) return;
    drawCtx.lineTo(e.clientX, e.clientY);
    drawCtx.stroke();
  });

  function stopDraw() { isPointerDown = false; }
  drawCanvas.addEventListener('pointerup', stopDraw);
  drawCanvas.addEventListener('pointercancel', stopDraw);

  // ---------- MODE 1: INTERACTIVE PARABOLA STUDIO ----------
  var state = {
    form: 'vertex', // 'vertex' | 'general'
    a: 1,
    h: 0,
    k: 0,
    b: 0,
    c: 0,
    compareRef: false,
    showSym: true,
    showPoints: true,
    zoom: 1,
    panX: 0,
    panY: 0
  };

  var sVa = document.getElementById('slider-va');
  var sVh = document.getElementById('slider-vh');
  var sVk = document.getElementById('slider-vk');
  var sGa = document.getElementById('slider-ga');
  var sGb = document.getElementById('slider-gb');
  var sGc = document.getElementById('slider-gc');

  function syncFromVertex() {
    state.a = parseFloat(sVa.value);
    state.h = parseFloat(sVh.value);
    state.k = parseFloat(sVk.value);
    state.b = -2 * state.a * state.h;
    state.c = state.a * state.h * state.h + state.k;
  }

  function syncFromGeneral() {
    state.a = parseFloat(sGa.value);
    state.b = parseFloat(sGb.value);
    state.c = parseFloat(sGc.value);
    if (Math.abs(state.a) > 1e-9) {
      state.h = -state.b / (2 * state.a);
      state.k = state.c - (state.b * state.b) / (4 * state.a);
    } else {
      state.h = 0;
      state.k = state.c;
    }
  }

  function syncSlidersToState() {
    sVa.value = state.a;
    sVh.value = Math.max(-5, Math.min(5, Math.round(state.h * 2) / 2));
    sVk.value = Math.max(-5, Math.min(5, Math.round(state.k * 2) / 2));
    sGa.value = state.a;
    sGb.value = Math.max(-8, Math.min(8, Math.round(state.b)));
    sGc.value = Math.max(-6, Math.min(6, Math.round(state.c * 2) / 2));
  }

  document.getElementById('btnFormVertex').addEventListener('click', function () {
    state.form = 'vertex';
    this.classList.add('active');
    document.getElementById('btnFormGeneral').classList.remove('active');
    document.getElementById('controlsVertex').style.display = 'block';
    document.getElementById('controlsGeneral').style.display = 'none';
    syncSlidersToState();
    syncFromVertex();
    updateStudioUI();
  });

  document.getElementById('btnFormGeneral').addEventListener('click', function () {
    state.form = 'general';
    this.classList.add('active');
    document.getElementById('btnFormVertex').classList.remove('active');
    document.getElementById('controlsVertex').style.display = 'none';
    document.getElementById('controlsGeneral').style.display = 'block';
    syncSlidersToState();
    syncFromGeneral();
    updateStudioUI();
  });

  [sVa, sVh, sVk].forEach(function (el) {
    el.addEventListener('input', function () {
      syncFromVertex();
      updateStudioUI();
    });
  });

  [sGa, sGb, sGc].forEach(function (el) {
    el.addEventListener('input', function () {
      syncFromGeneral();
      updateStudioUI();
    });
  });

  // Presets
  var presets = lessonExamples.presets();

  document.querySelectorAll('[data-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var p = presets[btn.getAttribute('data-preset')];
      if (!p) return;
      state.form = p.form;
      document.getElementById('btnFormVertex').classList.toggle('active', p.form === 'vertex');
      document.getElementById('btnFormGeneral').classList.toggle('active', p.form === 'general');
      document.getElementById('controlsVertex').style.display = p.form === 'vertex' ? 'block' : 'none';
      document.getElementById('controlsGeneral').style.display = p.form === 'general' ? 'block' : 'none';
      if (p.form === 'vertex') {
        sVa.value = p.a; sVh.value = p.h; sVk.value = p.k;
        syncFromVertex();
      } else {
        sGa.value = p.a; sGb.value = p.b; sGc.value = p.c;
        syncFromGeneral();
      }
      updateStudioUI();
    });
  });

  // Graph Toggles & Zoom
  document.getElementById('btnCompareRef').addEventListener('click', function () {
    state.compareRef = !state.compareRef;
    this.classList.toggle('active', state.compareRef);
    updateStudioUI();
  });

  document.getElementById('btnToggleSym').addEventListener('click', function () {
    state.showSym = !state.showSym;
    this.classList.toggle('active', state.showSym);
    drawExploreGraph();
  });

  document.getElementById('btnTogglePoints').addEventListener('click', function () {
    state.showPoints = !state.showPoints;
    this.classList.toggle('active', state.showPoints);
    drawExploreGraph();
  });

  document.getElementById('btnZoomIn').addEventListener('click', function () {
    state.zoom = Math.min(2.5, state.zoom * 1.25);
    drawExploreGraph();
  });
  document.getElementById('btnZoomOut').addEventListener('click', function () {
    state.zoom = Math.max(0.4, state.zoom / 1.25);
    drawExploreGraph();
  });
  document.getElementById('btnZoomReset').addEventListener('click', function () {
    state.zoom = 1; state.panX = 0; state.panY = 0;
    drawExploreGraph();
  });

  // SVG Pan
  var exploreSvg = document.getElementById('parabolaSvg');
  var panning = false;
  var panStart = { x: 0, y: 0, px: 0, py: 0 };

  exploreSvg.addEventListener('pointerdown', function (e) {
    panning = true;
    panStart = { x: e.clientX, y: e.clientY, px: state.panX, py: state.panY };
    exploreSvg.setPointerCapture(e.pointerId);
  });
  exploreSvg.addEventListener('pointermove', function (e) {
    if (!panning) return;
    var rect = exploreSvg.getBoundingClientRect();
    var scale = 40 * state.zoom * (rect.width / 640);
    state.panX = panStart.px - (e.clientX - panStart.x) / scale;
    state.panY = panStart.py + (e.clientY - panStart.y) / scale;
    drawExploreGraph();
  });
  exploreSvg.addEventListener('pointerup', function () { panning = false; });
  exploreSvg.addEventListener('pointercancel', function () { panning = false; });

  function buildVertexEqTex(a, h, k) {
    var aStr = a === 1 ? '' : (a === -1 ? '-' : fmtNum(a));
    var hPart = Math.abs(h) < 1e-9 ? 'x^2' : '(x ' + (h > 0 ? '- ' + fmtNum(h) : '+ ' + fmtNum(-h)) + ')^2';
    var kPart = Math.abs(k) < 1e-9 ? '' : ' ' + fmtSigned(k);
    return 'y = ' + aStr + hPart + kPart;
  }

  function buildGeneralEqTex(a, b, c) {
    if (Math.abs(a) < 1e-9) {
      var bTerm = Math.abs(b) < 1e-9 ? '' : (b === 1 ? 'x' : (b === -1 ? '-x' : fmtNum(b) + 'x'));
      var cTerm = Math.abs(c) < 1e-9 ? (bTerm ? '' : '0') : (bTerm ? ' ' + fmtSigned(c) : fmtNum(c));
      return 'y = ' + bTerm + cTerm;
    }
    var aTerm = (a === 1 ? '' : (a === -1 ? '-' : fmtNum(a))) + 'x^2';
    var bTerm2 = Math.abs(b) < 1e-9 ? '' : (b === 1 ? ' + x' : (b === -1 ? ' - x' : ' ' + fmtSigned(b) + 'x'));
    var cTerm2 = Math.abs(c) < 1e-9 ? '' : ' ' + fmtSigned(c);
    return 'y = ' + aTerm + bTerm2 + cTerm2;
  }

  function updateStudioUI() {
    document.getElementById('val-va').textContent = fmtNum(state.a);
    document.getElementById('val-vh').textContent = fmtNum(state.h);
    document.getElementById('val-vk').textContent = fmtNum(state.k);
    document.getElementById('val-ga').textContent = fmtNum(state.a);
    document.getElementById('val-gb').textContent = fmtNum(state.b);
    document.getElementById('val-gc').textContent = fmtNum(state.c);

    var vTex = buildVertexEqTex(state.a, state.h, state.k);
    var gTex = buildGeneralEqTex(state.a, state.b, state.c);
    var eqMainEl = document.getElementById('eqDisplayMain');
    var eqAltEl = document.getElementById('eqDisplayAlt');

    if (Math.abs(state.a) < 1e-9) {
      eqMainEl.textContent = '$' + gTex + '$';
      eqAltEl.textContent = 'คำเตือน: เมื่อ $a = 0$ กราฟจะเป็นเส้นตรง ไม่ใช่ฟังก์ชันกำลังสอง';
    } else if (state.form === 'vertex') {
      eqMainEl.textContent = '$' + vTex + '$';
      eqAltEl.textContent = 'รูปทั่วไป: $' + gTex + '$';
    } else {
      eqMainEl.textContent = '$' + gTex + '$';
      eqAltEl.textContent = 'รูปจุดยอด: $' + vTex + '$';
    }

    // Properties
    var propType = document.getElementById('propType');
    var propVertex = document.getElementById('propVertex');
    var propAxis = document.getElementById('propAxis');
    var propExtrema = document.getElementById('propExtrema');
    var propYInt = document.getElementById('propYInt');
    var propXInt = document.getElementById('propXInt');

    if (Math.abs(state.a) < 1e-9) {
      propType.innerHTML = '<span class="badge-warn">เส้นตรง (a = 0)</span>';
      propVertex.textContent = 'ไม่มีจุดยอด';
      propAxis.textContent = 'ไม่มีแกนสมมาตร';
      propExtrema.textContent = '-';
      propYInt.textContent = '$(0, ' + fmtNum(state.c) + ')$';
      propXInt.textContent = Math.abs(state.b) < 1e-9 ? (Math.abs(state.c) < 1e-9 ? 'ทั้งแกน X' : 'ไม่มี') : '$(' + fmtNum(-state.c / state.b) + ', 0)$';
    } else {
      var widthTxt = Math.abs(state.a) > 1 ? 'แคบกว่า $y=x^2$' : (Math.abs(state.a) < 1 ? 'กว้างกว่า $y=x^2$' : 'กว้างเท่า $y=x^2$');
      if (state.a > 0) {
        propType.innerHTML = '<span class="badge-up">พาราโบลาหงาย</span> (' + widthTxt + ')';
        propExtrema.innerHTML = '<span class="badge-up">ต่ำสุด</span> $y = ' + fmtNum(state.k) + '$';
      } else {
        propType.innerHTML = '<span class="badge-down">พาราโบลาคว่ำ</span> (' + widthTxt + ')';
        propExtrema.innerHTML = '<span class="badge-down">สูงสุด</span> $y = ' + fmtNum(state.k) + '$';
      }
      propVertex.textContent = '$(' + fmtNum(state.h) + ', ' + fmtNum(state.k) + ')$';
      propAxis.textContent = '$x = ' + fmtNum(state.h) + '$';
      propYInt.textContent = '$(0, ' + fmtNum(state.c) + ')$';

      var disc = state.b * state.b - 4 * state.a * state.c;
      if (disc > 1e-7) {
        var r1 = (-state.b - Math.sqrt(disc)) / (2 * state.a);
        var r2 = (-state.b + Math.sqrt(disc)) / (2 * state.a);
        if (r1 > r2) { var tmp = r1; r1 = r2; r2 = tmp; }
        propXInt.textContent = '$(' + fmtNum(r1) + ', 0), (' + fmtNum(r2) + ', 0)$';
      } else if (Math.abs(disc) <= 1e-7) {
        propXInt.textContent = '$(' + fmtNum(state.h) + ', 0)$ (1 จุด)';
      } else {
        propXInt.textContent = 'ไม่ตัดแกน $X$';
      }
    }

    // Shift banner
    var shiftBanner = document.getElementById('shiftBanner');
    if (state.compareRef && Math.abs(state.a) > 1e-9) {
      var hMsg = Math.abs(state.h) < 1e-9 ? 'ไม่เลื่อนแนวนอน' : (state.h > 0 ? 'เลื่อนขวา ' + fmtNum(state.h) + ' หน่วย' : 'เลื่อนซ้าย ' + fmtNum(-state.h) + ' หน่วย');
      var kMsg = Math.abs(state.k) < 1e-9 ? 'ไม่เลื่อนแนวตั้ง' : (state.k > 0 ? 'เลื่อนขึ้น ' + fmtNum(state.k) + ' หน่วย' : 'เลื่อนลง ' + fmtNum(-state.k) + ' หน่วย');
      var aMsg = state.a === 1 ? '' : (state.a < 0 ? ' • พลิกคว่ำ' : '') + (Math.abs(state.a) !== 1 ? ' • ยืด/หด $|a| = ' + fmtNum(Math.abs(state.a)) + '$' : '');
      shiftBanner.textContent = 'เทียบกับ $y = x^2$: ' + hMsg + ' • ' + kMsg + aMsg;
      shiftBanner.classList.add('visible');
    } else {
      shiftBanner.classList.remove('visible');
    }

    // Value Table
    var tbl = document.getElementById('valueTable');
    var center = Math.round(state.h * 2) / 2;
    var xs = [center - 2, center - 1, center, center + 1, center + 2];
    var rowX = '<tr><th>$x$</th>';
    var rowY = '<tr><th>$y$</th>';
    xs.forEach(function (xv, idx) {
      var yv = state.a * xv * xv + state.b * xv + state.c;
      var cls = idx === 2 ? ' class="vertex-col"' : '';
      rowX += '<td' + cls + '>' + fmtNum(xv) + '</td>';
      rowY += '<td' + cls + '>' + fmtNum(yv) + '</td>';
    });
    rowX += '</tr>';
    rowY += '</tr>';
    tbl.innerHTML = rowX + rowY;

    renderMath(document.getElementById('panel-explore'));
    drawExploreGraph();
  }

  // ---------- SVG Coordinate Plotter ----------
  function renderParabolaSVG(svgEl, cfg) {
    var W = cfg.width;
    var H = cfg.height;
    var baseUnit = cfg.baseUnit * cfg.zoom;
    var cx = W / 2 - cfg.panX * baseUnit;
    var cy = H / 2 + cfg.panY * baseUnit;

    function toPxX(x) { return cx + x * baseUnit; }
    function toPxY(y) { return cy - y * baseUnit; }

    var styles = getComputedStyle(document.documentElement);
    var cGrid = styles.getPropertyValue('--grid-line').trim() || '#E2E8F0';
    var cAxis = styles.getPropertyValue('--grid-axis').trim() || '#64748B';
    var cText = styles.getPropertyValue('--text').trim() || '#0F172A';
    var cPrimary = styles.getPropertyValue('--primary').trim() || '#2563EB';
    var cRef = styles.getPropertyValue('--ref-curve').trim() || '#94A3B8';
    var cSuccess = styles.getPropertyValue('--success').trim() || '#059669';
    var cWarn = styles.getPropertyValue('--warning').trim() || '#D97706';
    var cPurple = styles.getPropertyValue('--accent-purple').trim() || '#7C3AED';
    var cSurface = styles.getPropertyValue('--surface').trim() || '#FFFFFF';

    var xMin = Math.floor((0 - cx) / baseUnit) - 1;
    var xMax = Math.ceil((W - cx) / baseUnit) + 1;
    var yMin = Math.floor((cy - H) / baseUnit) - 1;
    var yMax = Math.ceil(cy / baseUnit) + 1;

    var out = [];

    // Grid lines
    var step = cfg.zoom < 0.65 ? 2 : 1;
    for (var gx = Math.floor(xMin / step) * step; gx <= xMax; gx += step) {
      var px = toPxX(gx);
      out.push('<line x1="' + px.toFixed(1) + '" y1="0" x2="' + px.toFixed(1) + '" y2="' + H + '" stroke="' + cGrid + '" stroke-width="1" />');
      if (gx !== 0) {
        var ly = Math.min(H - 12, Math.max(16, cy + 16));
        out.push('<text x="' + px.toFixed(1) + '" y="' + ly.toFixed(1) + '" fill="' + cAxis + '" font-size="11" font-weight="600" text-anchor="middle">' + gx + '</text>');
      }
    }
    for (var gy = Math.floor(yMin / step) * step; gy <= yMax; gy += step) {
      var py = toPxY(gy);
      out.push('<line x1="0" y1="' + py.toFixed(1) + '" x2="' + W + '" y2="' + py.toFixed(1) + '" stroke="' + cGrid + '" stroke-width="1" />');
      if (gy !== 0) {
        var lx = Math.min(W - 18, Math.max(18, cx - 8));
        out.push('<text x="' + lx.toFixed(1) + '" y="' + (py + 4).toFixed(1) + '" fill="' + cAxis + '" font-size="11" font-weight="600" text-anchor="end">' + gy + '</text>');
      }
    }

    // Axes
    out.push('<line x1="0" y1="' + cy.toFixed(1) + '" x2="' + W + '" y2="' + cy.toFixed(1) + '" stroke="' + cAxis + '" stroke-width="2" />');
    out.push('<line x1="' + cx.toFixed(1) + '" y1="0" x2="' + cx.toFixed(1) + '" y2="' + H + '" stroke="' + cAxis + '" stroke-width="2" />');
    out.push('<text x="' + (W - 12) + '" y="' + Math.min(H - 10, Math.max(16, cy - 8)).toFixed(1) + '" fill="' + cText + '" font-size="13" font-weight="700" text-anchor="end">X</text>');
    out.push('<text x="' + Math.min(W - 14, Math.max(16, cx + 10)).toFixed(1) + '" y="16" fill="' + cText + '" font-size="13" font-weight="700">Y</text>');

    // Reference y = x^2
    if (cfg.compareRef) {
      var refPts = [];
      for (var i = 0; i <= 200; i++) {
        var rx = xMin + (xMax - xMin) * (i / 200);
        var ry = rx * rx;
        var rpx = toPxX(rx);
        var rpy = toPxY(ry);
        if (rpy >= -100 && rpy <= H + 100) {
          refPts.push(rpx.toFixed(1) + ',' + rpy.toFixed(1));
        }
      }
      if (refPts.length > 1) {
        out.push('<polyline fill="none" stroke="' + cRef + '" stroke-width="2.5" stroke-dasharray="6,5" points="' + refPts.join(' ') + '" />');
      }
      // Shift arrows
      if (Math.abs(cfg.a) > 1e-9) {
        var ox = toPxX(0), oy = toPxY(0);
        var hx = toPxX(cfg.h), ky = toPxY(cfg.k);
        if (Math.abs(cfg.h) > 1e-9) {
          out.push('<line x1="' + ox + '" y1="' + oy + '" x2="' + hx + '" y2="' + oy + '" stroke="' + cWarn + '" stroke-width="2.5" stroke-dasharray="4,3" />');
        }
        if (Math.abs(cfg.k) > 1e-9) {
          out.push('<line x1="' + hx + '" y1="' + oy + '" x2="' + hx + '" y2="' + ky + '" stroke="' + cWarn + '" stroke-width="2.5" stroke-dasharray="4,3" />');
        }
      }
    }

    // Axis of symmetry
    if (cfg.showSym && Math.abs(cfg.a) > 1e-9) {
      var sx = toPxX(cfg.h);
      out.push('<line x1="' + sx.toFixed(1) + '" y1="0" x2="' + sx.toFixed(1) + '" y2="' + H + '" stroke="' + cPurple + '" stroke-width="2" stroke-dasharray="7,5" />');
      out.push('<rect x="' + (sx + 5).toFixed(1) + '" y="8" width="66" height="22" rx="6" fill="' + cSurface + '" stroke="' + cPurple + '" stroke-width="1" />');
      out.push('<text x="' + (sx + 38).toFixed(1) + '" y="23" fill="' + cPurple + '" font-size="11.5" font-weight="700" text-anchor="middle">x = ' + fmtNum(cfg.h) + '</text>');
    }

    // Main curve
    var curvePts = [];
    for (var j = 0; j <= 240; j++) {
      var x = xMin + (xMax - xMin) * (j / 240);
      var y = cfg.a * x * x + cfg.b * x + cfg.c;
      var cpx = toPxX(x);
      var cpy = toPxY(y);
      if (cpy >= -250 && cpy <= H + 250) {
        curvePts.push(cpx.toFixed(1) + ',' + cpy.toFixed(1));
      }
    }
    if (curvePts.length > 1) {
      out.push('<polyline fill="none" stroke="' + cPrimary + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="' + curvePts.join(' ') + '" />');
    }

    if (cfg.showPoints && Math.abs(cfg.a) > 1e-9) {
      // Sample points
      var center = Math.round(cfg.h * 2) / 2;
      [-2, -1, 1, 2].forEach(function (d) {
        var pxv = center + d;
        var pyv = cfg.a * pxv * pxv + cfg.b * pxv + cfg.c;
        out.push('<circle cx="' + toPxX(pxv).toFixed(1) + '" cy="' + toPxY(pyv).toFixed(1) + '" r="4" fill="' + cSurface + '" stroke="' + cPrimary + '" stroke-width="2" />');
      });

      // Y-intercept
      out.push('<circle cx="' + toPxX(0).toFixed(1) + '" cy="' + toPxY(cfg.c).toFixed(1) + '" r="5" fill="' + cWarn + '" stroke="' + cSurface + '" stroke-width="1.5" />');

      // X-intercepts
      var disc = cfg.b * cfg.b - 4 * cfg.a * cfg.c;
      if (disc >= -1e-7) {
        var roots = disc > 1e-7
          ? [(-cfg.b - Math.sqrt(disc)) / (2 * cfg.a), (-cfg.b + Math.sqrt(disc)) / (2 * cfg.a)]
          : [cfg.h];
        roots.forEach(function (r) {
          out.push('<circle cx="' + toPxX(r).toFixed(1) + '" cy="' + toPxY(0).toFixed(1) + '" r="5" fill="' + cSuccess + '" stroke="' + cSurface + '" stroke-width="1.5" />');
        });
      }

      // Vertex
      var vx = toPxX(cfg.h);
      var vy = toPxY(cfg.k);
      out.push('<circle cx="' + vx.toFixed(1) + '" cy="' + vy.toFixed(1) + '" r="7" fill="' + cPrimary + '" stroke="' + cSurface + '" stroke-width="2.5" />');
      var labelY = cfg.a > 0 ? vy + 22 : vy - 12;
      out.push('<rect x="' + (vx - 44).toFixed(1) + '" y="' + (labelY - 14).toFixed(1) + '" width="88" height="20" rx="6" fill="' + cPrimary + '" />');
      out.push('<text x="' + vx.toFixed(1) + '" y="' + labelY.toFixed(1) + '" fill="#FFFFFF" font-size="11.5" font-weight="700" text-anchor="middle">(' + fmtNum(cfg.h) + ', ' + fmtNum(cfg.k) + ')</text>');
    }

    svgEl.innerHTML = out.join('');
  }

  function drawExploreGraph() {
    renderParabolaSVG(exploreSvg, {
      width: 640,
      height: 520,
      baseUnit: 40,
      zoom: state.zoom,
      panX: state.panX,
      panY: state.panY,
      a: state.a,
      b: state.b,
      c: state.c,
      h: state.h,
      k: state.k,
      compareRef: state.compareRef,
      showSym: state.showSym,
      showPoints: state.showPoints
    });
  }

  // ---------- MODE 2: CLASSROOM QUIZ ----------
  var quizBank = lessonExamples.quizBank();

  var quizState = {
    cat: 'all',
    idx: 0,
    count: 1,
    revealed: false
  };

  function getFilteredQuestions() {
    if (quizState.cat === 'all') return quizBank;
    return quizBank.filter(function (q) { return q.cat === quizState.cat; });
  }

  function loadQuizQuestion(randomPick) {
    var list = getFilteredQuestions();
    if (randomPick && list.length > 1) {
      var nextIdx = quizState.idx;
      while (nextIdx === quizState.idx) {
        nextIdx = Math.floor(Math.random() * list.length);
      }
      quizState.idx = nextIdx;
    } else {
      quizState.idx = quizState.idx % list.length;
    }
    quizState.revealed = false;
    updateQuizUI();
  }

  function updateQuizUI() {
    var list = getFilteredQuestions();
    var item = list[quizState.idx] || quizBank[0];
    document.getElementById('quizCounter').textContent = 'ข้อที่ ' + quizState.count;
    document.getElementById('quizCategoryBadge').textContent = item.catLabel;
    document.getElementById('quizQuestion').innerHTML = item.q;
    document.getElementById('quizAnswerMain').innerHTML = 'คำตอบ: ' + item.ans;
    document.getElementById('quizAnswerSteps').innerHTML = item.steps;
    document.getElementById('quizAnswerPanel').classList.toggle('revealed', quizState.revealed);
    document.getElementById('btnToggleAnswer').textContent = quizState.revealed ? 'ซ่อนเฉลย' : 'เฉลยคำตอบ';
    document.getElementById('quizGraphStatus').textContent = quizState.revealed ? 'แสดงกราฟประกอบเฉลย' : 'ซ่อนกราฟเฉลยอยู่';
    renderMath(document.getElementById('panel-quiz'));
    drawQuizGraph();
  }

  function drawQuizGraph() {
    var svg = document.getElementById('quizSvg');
    var list = getFilteredQuestions();
    var item = list[quizState.idx] || quizBank[0];
    if (!quizState.revealed) {
      var styles = getComputedStyle(document.documentElement);
      var cMuted = styles.getPropertyValue('--text-muted').trim() || '#64748B';
      svg.innerHTML = '<text x="240" y="190" fill="' + cMuted + '" font-size="16" font-weight="700" text-anchor="middle">กด "เฉลยคำตอบ" หรือ Space</text>' +
        '<text x="240" y="218" fill="' + cMuted + '" font-size="13" text-anchor="middle">เพื่อแสดงกราฟพาราโบลาประกอบคำอธิบาย</text>';
      return;
    }
    var g = item.graph;
    renderParabolaSVG(svg, {
      width: 480,
      height: 400,
      baseUnit: 32,
      zoom: g.zoom || 1,
      panX: g.h * 0.5,
      panY: g.k * 0.5,
      a: g.a,
      b: g.b,
      c: g.c,
      h: g.h,
      k: g.k,
      compareRef: false,
      showSym: true,
      showPoints: true
    });
  }

  document.querySelectorAll('[data-qcat]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-qcat]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      quizState.cat = btn.getAttribute('data-qcat');
      quizState.idx = 0;
      quizState.count += 1;
      loadQuizQuestion(false);
    });
  });

  document.getElementById('btnToggleAnswer').addEventListener('click', function () {
    quizState.revealed = !quizState.revealed;
    updateQuizUI();
  });

  document.getElementById('btnNextQuestion').addEventListener('click', function () {
    quizState.count += 1;
    loadQuizQuestion(true);
  });

  // Keyboard shortcuts for Quiz Mode
  document.addEventListener('keydown', function (e) {
    if (currentTab !== 'quiz') return;
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') {
      e.preventDefault();
      quizState.revealed = !quizState.revealed;
      updateQuizUI();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      quizState.count += 1;
      loadQuizQuestion(true);
    }
  });

  // ---------- Init ----------
  syncFromVertex();
  updateStudioUI();
  loadQuizQuestion(false);
  renderMath(document.body);
})();

window.KruLessonLoaded = true;
