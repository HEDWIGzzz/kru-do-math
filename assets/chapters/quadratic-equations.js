(function () {
  'use strict';

  // ---------- Safe Storage & Toast ----------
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

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2000);
  }

  // ---------- Math Formatting Helpers ----------
  function gcd(x, y) {
    x = Math.abs(Math.round(x));
    y = Math.abs(Math.round(y));
    while (y) {
      var t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  function fmtNum(n) {
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    return Number(n.toFixed(2)).toString();
  }

  function fmtFracTex(num, den) {
    if (den === 0) return '0';
    if (num === 0) return '0';
    if (den < 0) {
      num = -num;
      den = -den;
    }
    var g = gcd(num, den);
    num = num / g;
    den = den / g;
    if (den === 1) return String(num);
    if (num < 0) return '-\\frac{' + Math.abs(num) + '}{' + den + '}';
    return '\\frac{' + num + '}{' + den + '}';
  }

  function fmtSignedFracTex(num, den) {
    if (num === 0) return '';
    var tex = fmtFracTex(Math.abs(num), Math.abs(den));
    var sign = (num * den < 0) ? '-' : '+';
    return ' ' + sign + ' ' + tex;
  }

  function formatQuadraticTex(a, b, c) {
    var parts = [];
    if (a !== 0) {
      if (a === 1) parts.push('x^2');
      else if (a === -1) parts.push('-x^2');
      else parts.push(a + 'x^2');
    }
    if (b !== 0) {
      if (parts.length === 0) {
        if (b === 1) parts.push('x');
        else if (b === -1) parts.push('-x');
        else parts.push(b + 'x');
      } else {
        if (b === 1) parts.push('+ x');
        else if (b === -1) parts.push('- x');
        else if (b > 0) parts.push('+ ' + b + 'x');
        else parts.push('- ' + Math.abs(b) + 'x');
      }
    }
    if (c !== 0 || parts.length === 0) {
      if (parts.length === 0) {
        parts.push(String(c));
      } else if (c > 0) {
        parts.push('+ ' + c);
      } else if (c < 0) {
        parts.push('- ' + Math.abs(c));
      }
    }
    return parts.join(' ') + ' = 0';
  }

  function simplifyRadical(n) {
    if (n < 0) return { out: 0, inside: n };
    if (n === 0) return { out: 0, inside: 0 };
    var out = 1;
    var inside = n;
    for (var i = 2; i * i <= inside; i++) {
      while (inside % (i * i) === 0) {
        out *= i;
        inside /= (i * i);
      }
    }
    return { out: out, inside: inside };
  }

  function renderMathInContainer(el) {
    if (!el || typeof window.renderMathInElement !== 'function') return;
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  }

  function renderTex(el, tex, displayMode) {
    if (!el) return;
    if (typeof window.katex !== 'undefined') {
      window.katex.render(tex, el, { throwOnError: false, displayMode: !!displayMode });
    } else {
      el.textContent = tex;
    }
  }

  // ---------- App State ----------
  var state = {
    mode: 'explore',
    a: 1,
    b: -5,
    c: 6,
    solverSynced: true,
    sa: 1,
    sb: -5,
    sc: 6,
    solverMethod: 'factor',
    quizCat: 'all',
    quizIdx: 0,
    quizShowAnswer: false,
    quizShowHint: false
  };

  // ---------- Theme, Font, Fullscreen ----------
  var savedTheme = safeGet('kru-do-math:theme', 'light');
  document.documentElement.setAttribute('data-theme', savedTheme);
  var btnTheme = document.getElementById('btnTheme');
  btnTheme.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  btnTheme.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    btnTheme.textContent = next === 'dark' ? '☀️' : '🌙';
    safeSet('kru-do-math:theme', next);
    drawGraph();
    renderSolver();
  });

  var btnFont = document.getElementById('btnFont');
  btnFont.addEventListener('click', function () {
    var active = document.documentElement.classList.toggle('large-font');
    btnFont.classList.toggle('active', active);
    showToast(active ? 'ขยายขนาดตัวอักษรสำหรับห้องเรียนแล้ว' : 'กลับสู่ขนาดตัวอักษรปกติ');
  });

  var btnFullscreen = document.getElementById('btnFullscreen');
  btnFullscreen.addEventListener('click', function () {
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
      showToast('ไม่สามารถสลับเต็มหน้าจอได้');
    }
  });

  // ---------- Mode Tabs ----------
  var modeTabs = document.querySelectorAll('.mode-tab');
  var modePanels = document.querySelectorAll('.mode-panel');
  function switchMode(mode) {
    state.mode = mode;
    modeTabs.forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-mode') === mode);
    });
    modePanels.forEach(function (p) {
      p.classList.toggle('active', p.id === 'mode-' + mode);
    });
    if (mode === 'explore') {
      setTimeout(drawGraph, 40);
    }
    renderMathInContainer(document.getElementById('mode-' + mode));
  }

  modeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      switchMode(tab.getAttribute('data-mode'));
    });
  });

  // ---------- Screen Annotation Pen ----------
  var drawCanvas = document.getElementById('drawCanvas');
  var drawCtx = drawCanvas.getContext('2d');
  var btnPen = document.getElementById('btnPen');
  var drawPalette = document.getElementById('drawPalette');
  var penActive = false;
  var penColor = '#EF4444';
  var isDrawing = false;

  function resizeDrawCanvas() {
    var dpr = window.devicePixelRatio || 1;
    drawCanvas.width = window.innerWidth * dpr;
    drawCanvas.height = window.innerHeight * dpr;
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeDrawCanvas();
  window.addEventListener('resize', function () {
    resizeDrawCanvas();
    drawGraph();
  });

  function setPenActive(on) {
    penActive = on;
    drawCanvas.classList.toggle('drawing-active', on);
    drawPalette.classList.toggle('visible', on);
    btnPen.classList.toggle('active', on);
  }

  btnPen.addEventListener('click', function () {
    setPenActive(!penActive);
  });

  document.getElementById('btnCloseDraw').addEventListener('click', function () {
    setPenActive(false);
  });

  document.getElementById('btnClearDraw').addEventListener('click', function () {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    showToast('ล้างเส้นวาดบนหน้าจอแล้ว');
  });

  document.querySelectorAll('.color-swatch').forEach(function (sw) {
    sw.addEventListener('click', function () {
      document.querySelectorAll('.color-swatch').forEach(function (s) { s.classList.remove('active'); });
      sw.classList.add('active');
      penColor = sw.getAttribute('data-color');
    });
  });

  drawCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    isDrawing = true;
    drawCtx.beginPath();
    drawCtx.moveTo(e.clientX, e.clientY);
    drawCtx.strokeStyle = penColor;
    drawCtx.lineWidth = 3.5;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
  });

  drawCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !isDrawing) return;
    drawCtx.lineTo(e.clientX, e.clientY);
    drawCtx.stroke();
  });

  window.addEventListener('pointerup', function () {
    isDrawing = false;
  });

  // ---------- Mode 1: Parabola Graph & Discriminant ----------
  var sliderA = document.getElementById('sliderA');
  var sliderB = document.getElementById('sliderB');
  var sliderC = document.getElementById('sliderC');
  var valA = document.getElementById('valA');
  var valB = document.getElementById('valB');
  var valC = document.getElementById('valC');

  function drawGraph() {
    var canvas = document.getElementById('parabolaCanvas');
    if (!canvas || !canvas.parentElement) return;
    var rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    var dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var W = rect.width;
    var H = rect.height;
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    var bgCol = isDark ? '#0F172A' : '#F8FAFC';
    var gridCol = isDark ? '#1E293B' : '#E2E8F0';
    var axisCol = isDark ? '#64748B' : '#475569';
    var textCol = isDark ? '#CBD5E1' : '#334155';

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, W, H);

    // Coordinate mapping: x in [-10, 10], y in [-10, 10]
    var xRange = 10;
    var scale = Math.min(W, H) / (xRange * 2);
    var cx = W / 2;
    var cy = H / 2;

    function toPxX(x) { return cx + x * scale; }
    function toPxY(y) { return cy - y * scale; }

    // Grid
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1;
    var maxGridX = Math.ceil(W / (2 * scale));
    var maxGridY = Math.ceil(H / (2 * scale));
    for (var gx = -maxGridX; gx <= maxGridX; gx++) {
      ctx.beginPath();
      ctx.moveTo(toPxX(gx), 0);
      ctx.lineTo(toPxX(gx), H);
      ctx.stroke();
    }
    for (var gy = -maxGridY; gy <= maxGridY; gy++) {
      ctx.beginPath();
      ctx.moveTo(0, toPxY(gy));
      ctx.lineTo(W, toPxY(gy));
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = axisCol;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(W, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, H);
    ctx.stroke();

    // Axis Ticks
    ctx.fillStyle = textCol;
    ctx.font = '600 11px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    for (var tx = -maxGridX; tx <= maxGridX; tx += 2) {
      if (tx === 0) continue;
      ctx.fillText(String(tx), toPxX(tx), cy + 14);
    }
    ctx.textAlign = 'right';
    for (var ty = -maxGridY; ty <= maxGridY; ty += 2) {
      if (ty === 0) continue;
      ctx.fillText(String(ty), cx - 6, toPxY(ty) + 4);
    }
    ctx.fillText('0', cx - 6, cy + 14);

    var a = state.a;
    var b = state.b;
    var c = state.c;

    // Curve
    ctx.strokeStyle = isDark ? '#60A5FA' : '#2563EB';
    ctx.lineWidth = 3;
    ctx.beginPath();
    var started = false;
    for (var px = 0; px <= W; px += 2) {
      var xVal = (px - cx) / scale;
      var yVal = a * xVal * xVal + b * xVal + c;
      var py = toPxY(yVal);
      if (py >= -500 && py <= H + 500) {
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        started = false;
      }
    }
    ctx.stroke();

    // Vertex & Roots
    if (a !== 0) {
      var vx = -b / (2 * a);
      var vy = a * vx * vx + b * vx + c;

      // Axis of symmetry dashed
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = isDark ? '#F59E0B' : '#D97706';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(toPxX(vx), 0);
      ctx.lineTo(toPxX(vx), H);
      ctx.stroke();
      ctx.restore();

      // Vertex dot
      var vpx = toPxX(vx);
      var vpy = toPxY(vy);
      if (vpy >= -20 && vpy <= H + 20) {
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.arc(vpx, vpy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Roots dots
      var disc = b * b - 4 * a * c;
      if (disc >= 0) {
        var roots = disc === 0
          ? [-b / (2 * a)]
          : [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)];
        roots.forEach(function (r) {
          var rx = toPxX(r);
          ctx.fillStyle = '#059669';
          ctx.beginPath();
          ctx.arc(rx, cy, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = isDark ? '#6EE7B7' : '#047857';
          ctx.font = '700 12px "Noto Sans Thai", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('(' + fmtNum(r) + ', 0)', rx, cy - 12);
        });
      }
    } else if (b !== 0) {
      var lx = -c / b;
      ctx.fillStyle = '#7C3AED';
      ctx.beginPath();
      ctx.arc(toPxX(lx), cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function updateExploreUI() {
    var a = state.a;
    var b = state.b;
    var c = state.c;

    valA.textContent = a;
    valB.textContent = b;
    valC.textContent = c;

    renderTex(document.getElementById('liveEquationBanner'), formatQuadraticTex(a, b, c), false);

    var discBox = document.getElementById('discStatusBox');
    var discBadge = document.getElementById('discBadge');
    var discDetail = document.getElementById('discDetail');
    var discValEl = document.getElementById('discValue');
    var rootsValEl = document.getElementById('rootsValue');
    var vertexEl = document.getElementById('vertexReadout');

    discBox.className = 'disc-box';

    if (a === 0) {
      discBox.classList.add('linear-case');
      discBadge.textContent = 'ไม่ใช่สมการกำลังสอง (a = 0)';
      discDetail.innerHTML = 'เมื่อ $a = 0$ สมการจะลดรูปเป็นสมการเชิงเส้น $bx + c = 0$ กราฟที่ได้เป็นเส้นตรง';
      renderTex(discValEl, '\\text{ไม่นิยาม } (a = 0)', false);
      if (b !== 0) {
        renderTex(rootsValEl, 'x = ' + fmtFracTex(-c, b), false);
      } else {
        renderTex(rootsValEl, c === 0 ? '\\text{ทุกจำนวนจริง}' : '\\text{ไม่มีคำตอบ}', false);
      }
      vertexEl.textContent = 'กราฟเส้นตรง';
    } else {
      var disc = b * b - 4 * a * c;
      var vx = -b / (2 * a);
      var vy = a * vx * vx + b * vx + c;
      vertexEl.textContent = 'จุดยอด: (' + fmtNum(vx) + ', ' + fmtNum(vy) + ')';

      renderTex(discValEl, '(' + b + ')^2 - 4(' + a + ')(' + c + ') = ' + disc, false);

      if (disc > 0) {
        discBox.classList.add('two-roots');
        discBadge.textContent = 'มี 2 คำตอบที่เป็นจำนวนจริง';
        discDetail.innerHTML = 'เนื่องจาก $b^2 - 4ac = ' + disc + ' > 0$ กราฟพาราโบลาจึง<strong>ตัดแกน $X$ 2 จุด</strong>';
        var r1 = (-b - Math.sqrt(disc)) / (2 * a);
        var r2 = (-b + Math.sqrt(disc)) / (2 * a);
        renderTex(rootsValEl, 'x \\approx ' + fmtNum(r1) + ',\\; ' + fmtNum(r2), false);
      } else if (disc === 0) {
        discBox.classList.add('one-root');
        discBadge.textContent = 'มี 1 คำตอบที่เป็นจำนวนจริง';
        discDetail.innerHTML = 'เนื่องจาก $b^2 - 4ac = 0$ กราฟพาราโบลาจึง<strong>สัมผัสแกน $X$ 1 จุด</strong> ที่จุดยอด';
        renderTex(rootsValEl, 'x = ' + fmtFracTex(-b, 2 * a), false);
      } else {
        discBox.classList.add('no-roots');
        discBadge.textContent = 'ไม่มีคำตอบที่เป็นจำนวนจริง';
        discDetail.innerHTML = 'เนื่องจาก $b^2 - 4ac = ' + disc + ' < 0$ กราฟพาราโบลาจึง<strong>ไม่ตัดแกน $X$</strong>';
        renderTex(rootsValEl, '\\text{ไม่มีคำตอบจริง}', false);
      }
    }

    renderMathInContainer(discDetail);
    drawGraph();

    if (state.solverSynced) {
      state.sa = a;
      state.sb = b;
      state.sc = c;
      renderSolver();
    }
  }

  sliderA.addEventListener('input', function () {
    state.a = parseInt(sliderA.value, 10);
    updateExploreUI();
  });
  sliderB.addEventListener('input', function () {
    state.b = parseInt(sliderB.value, 10);
    updateExploreUI();
  });
  sliderC.addEventListener('input', function () {
    state.c = parseInt(sliderC.value, 10);
    updateExploreUI();
  });

  document.querySelectorAll('[data-abc]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var parts = btn.getAttribute('data-abc').split(',').map(Number);
      state.a = parts[0];
      state.b = parts[1];
      state.c = parts[2];
      sliderA.value = state.a;
      sliderB.value = state.b;
      sliderC.value = state.c;
      state.solverSynced = true;
      updateSyncButtons('sync');
      updateExploreUI();
    });
  });

  // ---------- 3-Method Solver Lab ----------
  function updateSyncButtons(activeKey) {
    document.getElementById('btnSyncLab').classList.toggle('active', activeKey === 'sync');
    document.querySelectorAll('.solver-preset').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-sabc') === activeKey);
    });
  }

  document.getElementById('btnSyncLab').addEventListener('click', function () {
    state.solverSynced = true;
    state.sa = state.a;
    state.sb = state.b;
    state.sc = state.c;
    updateSyncButtons('sync');
    renderSolver();
  });

  document.querySelectorAll('.solver-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-sabc');
      var parts = key.split(',').map(Number);
      state.solverSynced = false;
      state.sa = parts[0];
      state.sb = parts[1];
      state.sc = parts[2];
      updateSyncButtons(key);
      renderSolver();
    });
  });

  document.querySelectorAll('.method-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      state.solverMethod = tab.getAttribute('data-method');
      document.querySelectorAll('.method-tab').forEach(function (t) {
        t.classList.toggle('active', t === tab);
      });
      renderSolver();
    });
  });

  function formatLinearFactor(q, p) {
    // represents (q*x - p)
    var xPart = q === 1 ? 'x' : q + 'x';
    if (p === 0) return xPart;
    if (p > 0) return '(' + xPart + ' - ' + p + ')';
    return '(' + xPart + ' + ' + Math.abs(p) + ')';
  }

  function renderCTSDiagram(a, b, c) {
    var svg = document.getElementById('ctsSvg');
    var cap = document.getElementById('ctsCaption');
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    var bOverA = b / a;
    var halfB = bOverA / 2;
    var absHalf = Math.abs(halfB);

    var xBoxFill = isDark ? 'rgba(59, 130, 246, 0.32)' : '#DBEAFE';
    var xBoxStroke = '#2563EB';
    var rectFill = isDark ? 'rgba(16, 185, 129, 0.28)' : '#D1FAE5';
    var rectStroke = '#059669';
    var addFill = isDark ? 'rgba(245, 158, 11, 0.32)' : '#FEF3C7';
    var addStroke = '#D97706';
    var txtCol = isDark ? '#F8FAFC' : '#0F172A';

    var xSize = 140;
    var wSize = Math.min(95, Math.max(42, absHalf * 26));
    var ox = 55;
    var oy = 45;

    var labelHalf = fmtFracTex(Math.abs(b), Math.abs(2 * a));
    var signWord = bOverA >= 0 ? '+' : '-';

    svg.innerHTML =
      '<rect x="' + ox + '" y="' + oy + '" width="' + xSize + '" height="' + xSize + '" fill="' + xBoxFill + '" stroke="' + xBoxStroke + '" stroke-width="2.5" rx="4" />' +
      '<text x="' + (ox + xSize / 2) + '" y="' + (oy + xSize / 2 + 6) + '" text-anchor="middle" fill="' + txtCol + '" font-size="18" font-weight="700">x²</text>' +

      '<rect x="' + (ox + xSize) + '" y="' + oy + '" width="' + wSize + '" height="' + xSize + '" fill="' + rectFill + '" stroke="' + rectStroke + '" stroke-width="2" rx="4" />' +
      '<text x="' + (ox + xSize + wSize / 2) + '" y="' + (oy + xSize / 2 + 5) + '" text-anchor="middle" fill="' + txtCol + '" font-size="13" font-weight="700">(' + fmtNum(absHalf) + ')x</text>' +

      '<rect x="' + ox + '" y="' + (oy + xSize) + '" width="' + xSize + '" height="' + wSize + '" fill="' + rectFill + '" stroke="' + rectStroke + '" stroke-width="2" rx="4" />' +
      '<text x="' + (ox + xSize / 2) + '" y="' + (oy + xSize + wSize / 2 + 5) + '" text-anchor="middle" fill="' + txtCol + '" font-size="13" font-weight="700">(' + fmtNum(absHalf) + ')x</text>' +

      '<rect x="' + (ox + xSize) + '" y="' + (oy + xSize) + '" width="' + wSize + '" height="' + wSize + '" fill="' + addFill + '" stroke="' + addStroke + '" stroke-width="2.5" stroke-dasharray="6 4" rx="4" />' +
      '<text x="' + (ox + xSize + wSize / 2) + '" y="' + (oy + xSize + wSize / 2 + 5) + '" text-anchor="middle" fill="' + addStroke + '" font-size="13" font-weight="700">(' + fmtNum(absHalf) + ')²</text>' +

      '<text x="' + (ox + xSize / 2) + '" y="' + (oy - 12) + '" text-anchor="middle" fill="' + txtCol + '" font-size="14" font-weight="700">x</text>' +
      '<text x="' + (ox + xSize + wSize / 2) + '" y="' + (oy - 12) + '" text-anchor="middle" fill="' + rectStroke + '" font-size="13" font-weight="700">' + signWord + ' ' + fmtNum(absHalf) + '</text>' +
      '<text x="' + (ox - 16) + '" y="' + (oy + xSize / 2 + 5) + '" text-anchor="middle" fill="' + txtCol + '" font-size="14" font-weight="700">x</text>' +
      '<text x="' + (ox - 24) + '" y="' + (oy + xSize + wSize / 2 + 5) + '" text-anchor="middle" fill="' + rectStroke + '" font-size="13" font-weight="700">' + signWord + ' ' + fmtNum(absHalf) + '</text>';

    cap.innerHTML = 'แบ่งครึ่งสัมประสิทธิ์หน้า $x$ เป็นสองส่วน ส่วนละ $' + labelHalf + '$ แล้วเติมมุมสี่เหลี่ยมจัตุรัสพื้นที่ $\\left(' + labelHalf + '\\right)^2$ เพื่อสร้างเป็นสี่เหลี่ยมจัตุรัสใหญ่';
    renderMathInContainer(cap);
  }

  function renderSolver() {
    var a = state.sa;
    var b = state.sb;
    var c = state.sc;

    renderTex(document.getElementById('solverEqBanner'), formatQuadraticTex(a, b, c), false);

    var stepsEl = document.getElementById('solverSteps');
    var solverBody = document.getElementById('solverBody');
    var ctsBox = document.getElementById('ctsDiagramContainer');

    if (a === 0) {
      solverBody.classList.remove('with-diagram');
      ctsBox.style.display = 'none';
      stepsEl.innerHTML =
        '<div class="step-item"><div class="step-head">หมายเหตุ</div>' +
        'เมื่อ $a = 0$ สมการไม่ใช่สมการกำลังสอง แต่เป็นสมการเชิงเส้น $' + formatQuadraticTex(0, b, c) + '$<br/>' +
        (b !== 0 ? 'แก้ได้ทันที: $x = ' + fmtFracTex(-c, b) + '$' : 'กรุณาปรับค่า $a \\neq 0$') +
        '</div>';
      renderMathInContainer(stepsEl);
      return;
    }

    var disc = b * b - 4 * a * c;
    var method = state.solverMethod;
    var html = '';

    if (method === 'factor') {
      solverBody.classList.remove('with-diagram');
      ctsBox.style.display = 'none';

      var sq = Math.round(Math.sqrt(Math.max(0, disc)));
      if (disc < 0 || sq * sq !== disc) {
        html += '<div class="step-item"><div class="step-head">ไม่สามารถแยกตัวประกอบเป็นจำนวนตรรกยะได้</div>';
        if (disc < 0) {
          html += 'เนื่องจาก $b^2 - 4ac = ' + disc + ' < 0$ สมการนี้ไม่มีคำตอบที่เป็นจำนวนจริง จึงแยกตัวประกอบในระบบจำนวนจริงไม่ได้</div>';
        } else {
          html += 'เนื่องจาก $b^2 - 4ac = ' + disc + '$ ไม่เป็นกำลังสองสมบูรณ์ คำตอบติดเครื่องหมายกรณฑ์ แนะนำให้กดสลับไปดู <strong>วิธีที่ 2 (กำลังสองสมบูรณ์)</strong> หรือ <strong>วิธีที่ 3 (ใช้สูตร)</strong></div>';
        }
      } else {
        // Exact rational roots
        var n1 = -b - sq;
        var n2 = -b + sq;
        var d = 2 * a;
        var g1 = gcd(n1, d);
        var q1 = d / g1, p1 = n1 / g1;
        if (q1 < 0) { q1 = -q1; p1 = -p1; }
        var g2 = gcd(n2, d);
        var q2 = d / g2, p2 = n2 / g2;
        if (q2 < 0) { q2 = -q2; p2 = -p2; }

        var leadG = a / (q1 * q2);
        var leadStr = leadG === 1 ? '' : (leadG === -1 ? '-' : String(leadG));

        html += '<div class="step-item"><div class="step-head">ขั้นที่ 1: แยกตัวประกอบพหุนาม</div>' +
          '$$ ' + leadStr + formatLinearFactor(q1, p1) + formatLinearFactor(q2, p2) + ' = 0 $$</div>';

        if (disc === 0) {
          html += '<div class="step-item"><div class="step-head">ขั้นที่ 2: จับตัวประกอบเท่ากับศูนย์</div>' +
            '$$ ' + (q1 === 1 ? 'x' : q1 + 'x') + (p1 > 0 ? ' - ' + p1 : (p1 < 0 ? ' + ' + Math.abs(p1) : '')) + ' = 0 $$</div>';
          html += '<div class="step-item"><div class="step-head">ขั้นที่ 3: คำตอบของสมการ (รากซ้ำ 1 คำตอบ)</div>' +
            '$$ x = ' + fmtFracTex(p1, q1) + ' $$</div>';
        } else {
          html += '<div class="step-item"><div class="step-head">ขั้นที่ 2: จับแต่ละวงเล็บเท่ากับศูนย์</div>' +
            '$$ ' + (q1 === 1 ? 'x' : q1 + 'x') + (p1 > 0 ? ' - ' + p1 : (p1 < 0 ? ' + ' + Math.abs(p1) : '')) + ' = 0 \\quad \\text{หรือ} \\quad ' +
            (q2 === 1 ? 'x' : q2 + 'x') + (p2 > 0 ? ' - ' + p2 : (p2 < 0 ? ' + ' + Math.abs(p2) : '')) + ' = 0 $$</div>';
          html += '<div class="step-item"><div class="step-head">ขั้นที่ 3: คำตอบของสมการ</div>' +
            '$$ x = ' + fmtFracTex(p1, q1) + ' \\quad \\text{หรือ} \\quad x = ' + fmtFracTex(p2, q2) + ' $$</div>';
        }
      }
    } else if (method === 'cts') {
      solverBody.classList.add('with-diagram');
      ctsBox.style.display = 'flex';
      renderCTSDiagram(a, b, c);

      var step1 = a === 1
        ? 'สมการมีสัมประสิทธิ์หน้า $x^2$ เป็น $1$ อยู่แล้ว: $$x^2' + fmtSignedFracTex(b, a) + 'x' + fmtSignedFracTex(c, a) + ' = 0$$'
        : 'หารตลอดด้วย $' + a + '$: $$x^2' + fmtSignedFracTex(b, a) + 'x' + fmtSignedFracTex(c, a) + ' = 0$$';

      html += '<div class="step-item"><div class="step-head">ขั้นที่ 1: ทำให้สัมประสิทธิ์หน้า $x^2$ เป็น 1</div>' + step1 + '</div>';
      html += '<div class="step-item"><div class="step-head">ขั้นที่ 2: ย้ายค่าคงตัวไปด้านขวา</div>' +
        '$$x^2' + fmtSignedFracTex(b, a) + 'x = ' + fmtFracTex(-c, a) + '$$</div>';

      var halfTex = fmtFracTex(b, 2 * a);
      var halfAbsTex = fmtFracTex(Math.abs(b), Math.abs(2 * a));
      var sqNum = b * b;
      var sqDen = 4 * a * a;
      var rhsNum = disc;
      var rhsDen = 4 * a * a;

      html += '<div class="step-item"><div class="step-head">ขั้นที่ 3: บวก $\\left(\\frac{b}{2a}\\right)^2 = \\left(' + halfAbsTex + '\\right)^2$ ทั้งสองข้าง</div>' +
        '$$x^2' + fmtSignedFracTex(b, a) + 'x + \\left(' + halfAbsTex + '\\right)^2 = ' + fmtFracTex(-c, a) + ' + ' + fmtFracTex(sqNum, sqDen) + '$$</div>';

      html += '<div class="step-item"><div class="step-head">ขั้นที่ 4: ยุบเป็นกำลังสองสมบูรณ์</div>' +
        '$$\\left(x' + fmtSignedFracTex(b, 2 * a) + '\\right)^2 = ' + fmtFracTex(rhsNum, rhsDen) + '$$</div>';

      if (disc < 0) {
        html += '<div class="step-item"><div class="step-head">ขั้นที่ 5: สรุปผล</div>' +
          'เนื่องจากกำลังสองของจำนวนจริงใดๆ ต้องมากกว่าหรือเท่ากับ $0$ แต่ด้านขวาเป็น $' + fmtFracTex(rhsNum, rhsDen) + ' < 0$ ดังนั้น <strong>ไม่มีคำตอบที่เป็นจำนวนจริง</strong></div>';
      } else if (disc === 0) {
        html += '<div class="step-item"><div class="step-head">ขั้นที่ 5: ถอดรากที่สอง</div>' +
          '$$x' + fmtSignedFracTex(b, 2 * a) + ' = 0 \\implies x = ' + fmtFracTex(-b, 2 * a) + '$$</div>';
      } else {
        var rad = simplifyRadical(disc);
        var abs2a = Math.abs(2 * a);
        var rhsRootTex = rad.inside === 1
          ? fmtFracTex(rad.out, abs2a)
          : (rad.out === 1 ? '\\frac{\\sqrt{' + rad.inside + '}}{' + abs2a + '}' : '\\frac{' + rad.out + '\\sqrt{' + rad.inside + '}}{' + abs2a + '}');
        html += '<div class="step-item"><div class="step-head">ขั้นที่ 5: ถอดรากที่สองและหาค่า $x$</div>' +
          '$$x' + fmtSignedFracTex(b, 2 * a) + ' = \\pm ' + rhsRootTex + '$$';
        if (rad.inside === 1) {
          html += '$$x = ' + fmtFracTex(-b - rad.out, 2 * a) + ' \\quad \\text{หรือ} \\quad x = ' + fmtFracTex(-b + rad.out, 2 * a) + '$$';
        } else {
          html += '$$x = ' + fmtFracTex(-b, 2 * a) + ' \\pm ' + rhsRootTex + '$$';
        }
        html += '</div>';
      }
    } else {
      solverBody.classList.remove('with-diagram');
      ctsBox.style.display = 'none';

      html += '<div class="step-item"><div class="step-head">ขั้นที่ 1: ระบุสัมประสิทธิ์และสูตร</div>' +
        'จาก $a = ' + a + ',\\; b = ' + b + ',\\; c = ' + c + '$ ใช้สูตร $$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$</div>';

      html += '<div class="step-item"><div class="step-head">ขั้นที่ 2: แทนค่าและคำนวณ $b^2 - 4ac$</div>' +
        '$$x = \\frac{-(' + b + ') \\pm \\sqrt{(' + b + ')^2 - 4(' + a + ')(' + c + ')}}{2(' + a + ')}$$' +
        '$$\\Delta = b^2 - 4ac = ' + (b * b) + ' - (' + (4 * a * c) + ') = ' + disc + '$$</div>';

      if (disc < 0) {
        html += '<div class="step-item"><div class="step-head">ขั้นที่ 3: สรุปคำตอบ</div>' +
          'เนื่องจาก $b^2 - 4ac = ' + disc + ' < 0$ ไม่สามารถหา $\\sqrt{' + disc + '}$ ในระบบจำนวนจริงได้ ดังนั้น <strong>ไม่มีคำตอบที่เป็นจำนวนจริง</strong></div>';
      } else if (disc === 0) {
        html += '<div class="step-item"><div class="step-head">ขั้นที่ 3: สรุปคำตอบ (1 คำตอบ)</div>' +
          '$$x = \\frac{' + (-b) + ' \\pm 0}{' + (2 * a) + '} = ' + fmtFracTex(-b, 2 * a) + '$$</div>';
      } else {
        var radF = simplifyRadical(disc);
        var sqStr = radF.inside === 1
          ? String(radF.out)
          : (radF.out === 1 ? '\\sqrt{' + radF.inside + '}' : radF.out + '\\sqrt{' + radF.inside + '}');
        html += '<div class="step-item"><div class="step-head">ขั้นที่ 3: คำนวณคำตอบทั้ง 2 ค่า</div>' +
          '$$x = \\frac{' + (-b) + ' \\pm ' + sqStr + '}{' + (2 * a) + '}$$';
        if (radF.inside === 1) {
          html += '$$x_1 = ' + fmtFracTex(-b - radF.out, 2 * a) + ', \\quad x_2 = ' + fmtFracTex(-b + radF.out, 2 * a) + '$$';
        } else {
          var r1d = (-b - Math.sqrt(disc)) / (2 * a);
          var r2d = (-b + Math.sqrt(disc)) / (2 * a);
          html += '$$x_1 \\approx ' + fmtNum(r1d) + ', \\quad x_2 \\approx ' + fmtNum(r2d) + '$$';
        }
        html += '</div>';
      }
    }

    stepsEl.innerHTML = html;
    renderMathInContainer(stepsEl);
  }

  // ---------- Mode 2: Classroom Quiz ----------
  var quizBank = lessonExamples.quizBank();

  function getFilteredQuiz() {
    if (state.quizCat === 'all') return quizBank;
    return quizBank.filter(function (q) { return q.cat === state.quizCat; });
  }

  function renderQuiz() {
    var list = getFilteredQuiz();
    if (state.quizIdx >= list.length) state.quizIdx = 0;
    if (state.quizIdx < 0) state.quizIdx = list.length - 1;

    var item = list[state.quizIdx];
    document.getElementById('quizCatBadge').textContent = item.catLabel;
    document.getElementById('quizIndexLabel').textContent = 'ข้อที่ ' + (state.quizIdx + 1) + ' / ' + list.length;

    var qBox = document.getElementById('quizQuestionBox');
    var hBox = document.getElementById('quizHintBox');
    var aBox = document.getElementById('quizAnswerBox');
    var btnAns = document.getElementById('btnToggleAnswer');

    qBox.innerHTML = item.q;
    hBox.innerHTML = '<strong>คำใบ้:</strong> ' + item.hint;
    aBox.innerHTML = item.ans;

    hBox.classList.toggle('visible', state.quizShowHint);
    aBox.classList.toggle('visible', state.quizShowAnswer);
    btnAns.textContent = state.quizShowAnswer ? 'ซ่อนเฉลย (Space)' : 'เฉลยคำตอบ (Space)';

    renderMathInContainer(qBox);
    renderMathInContainer(hBox);
    renderMathInContainer(aBox);
  }

  document.querySelectorAll('.quiz-filter').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.quiz-filter').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.quizCat = btn.getAttribute('data-cat');
      state.quizIdx = 0;
      state.quizShowAnswer = false;
      state.quizShowHint = false;
      renderQuiz();
    });
  });

  function toggleQuizAnswer() {
    state.quizShowAnswer = !state.quizShowAnswer;
    renderQuiz();
  }

  function randomQuizQuestion() {
    var list = getFilteredQuiz();
    if (list.length <= 1) return;
    var next = state.quizIdx;
    while (next === state.quizIdx) {
      next = Math.floor(Math.random() * list.length);
    }
    state.quizIdx = next;
    state.quizShowAnswer = false;
    state.quizShowHint = false;
    renderQuiz();
  }

  document.getElementById('btnToggleAnswer').addEventListener('click', toggleQuizAnswer);
  document.getElementById('btnToggleHint').addEventListener('click', function () {
    state.quizShowHint = !state.quizShowHint;
    renderQuiz();
  });
  document.getElementById('btnRandomQuiz').addEventListener('click', randomQuizQuestion);
  document.getElementById('btnPrevQuiz').addEventListener('click', function () {
    state.quizIdx -= 1;
    state.quizShowAnswer = false;
    state.quizShowHint = false;
    renderQuiz();
  });
  document.getElementById('btnNextQuiz').addEventListener('click', function () {
    state.quizIdx += 1;
    state.quizShowAnswer = false;
    state.quizShowHint = false;
    renderQuiz();
  });

  // Keyboard Shortcuts (Space = Reveal/Hide, R = Random)
  document.addEventListener('keydown', function (e) {
    if (state.mode !== 'quiz') return;
    var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      toggleQuizAnswer();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      randomQuizQuestion();
    }
  });

  // ---------- Initial Render ----------
  window.addEventListener('load', function () {
    updateExploreUI();
    renderQuiz();
    renderMathInContainer(document.body);
  });

  // Immediate render in case KaTeX is already ready
  updateExploreUI();
  renderQuiz();
})();

window.KruLessonLoaded = true;
