// Global State
var appState = {
  mode: 'explore',
  sublab: 'seq',
  fontScaleStep: 0,
  dark: false,
  penActive: false,
  penColor: '#DC2626',
  seriesPlaying: false,
  seriesTimer: null,
  quizIndex: 0,
  quizRevealed: false,
  quizCount: 1,
  currentQuiz: null,
  seqPoints: [],
  serPoints: [],
  finBars: []
};

var FONT_SCALES = [1, 1.12, 1.25];

function safeGetStorage(key, fallback) {
  try {
    var val = window.localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch (e) {
    return fallback;
  }
}

function safeSetStorage(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch (e) {
    // Ignore storage errors in sandboxed frames
  }
}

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

function formatNum(num) {
  if (!isFinite(num)) return String(num);
  if (Math.abs(num) >= 1000) {
    return num.toLocaleString('th-TH', { maximumFractionDigits: 2 });
  }
  var rounded = Math.round(num * 10000) / 10000;
  return String(rounded);
}

function formatMoney(num) {
  if (!isFinite(num)) return '-';
  return num.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Topbar Controls
function switchMode(mode) {
  appState.mode = mode;
  var tabs = document.querySelectorAll('.mode-tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].classList.toggle('active', tabs[i].getAttribute('data-mode') === mode);
  }
  var secs = document.querySelectorAll('.mode-section');
  for (var j = 0; j < secs.length; j++) {
    secs[j].classList.toggle('active', secs[j].id === 'mode-' + mode);
  }
  if (mode === 'explore') {
    redrawActiveSublab();
  } else if (mode === 'summary') {
    renderMath(document.getElementById('mode-summary'));
  } else if (mode === 'quiz') {
    renderMath(document.getElementById('mode-quiz'));
  }
}

function switchSublab(sub) {
  appState.sublab = sub;
  var btns = document.querySelectorAll('.sublab-btn');
  for (var i = 0; i < btns.length; i++) {
    btns[i].classList.toggle('active', btns[i].getAttribute('data-sublab') === sub);
  }
  var panels = document.querySelectorAll('.sublab-panel');
  for (var j = 0; j < panels.length; j++) {
    panels[j].classList.toggle('active', panels[j].id === 'sublab-' + sub);
  }
  redrawActiveSublab();
}

function redrawActiveSublab() {
  if (appState.sublab === 'seq') updateSeqLab();
  else if (appState.sublab === 'series') updateSeriesLab();
  else if (appState.sublab === 'finance') updateFinanceLab();
}

function cycleFontSize() {
  appState.fontScaleStep = (appState.fontScaleStep + 1) % FONT_SCALES.length;
  var scale = FONT_SCALES[appState.fontScaleStep];
  document.documentElement.style.setProperty('--font-scale', String(scale));
  var btn = document.getElementById('btnFontScale');
  btn.textContent = appState.fontScaleStep === 0 ? 'A+' : (appState.fontScaleStep === 1 ? 'A++' : 'A');
  safeSetStorage('kd_m6_seq_font', String(appState.fontScaleStep));
  redrawActiveSublab();
}

function toggleTheme() {
  appState.dark = !appState.dark;
  document.documentElement.classList.toggle('dark', appState.dark);
  document.getElementById('btnTheme').textContent = appState.dark ? '☀️' : '🌙';
  safeSetStorage('kru-do-math:theme', appState.dark ? 'dark' : 'light');
  redrawActiveSublab();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(function () {});
    }
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }
}

// Screen Pen Overlay
var penCtx = null;
var isDrawing = false;
var lastPenX = 0;
var lastPenY = 0;

function initPenCanvas() {
  var canvas = document.getElementById('penCanvas');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  penCtx = canvas.getContext('2d');

  canvas.addEventListener('pointerdown', function (e) {
    if (!appState.penActive) return;
    isDrawing = true;
    lastPenX = e.clientX;
    lastPenY = e.clientY;
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!appState.penActive || !isDrawing) return;
    penCtx.strokeStyle = appState.penColor;
    penCtx.lineWidth = 3.5;
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    penCtx.beginPath();
    penCtx.moveTo(lastPenX, lastPenY);
    penCtx.lineTo(e.clientX, e.clientY);
    penCtx.stroke();
    lastPenX = e.clientX;
    lastPenY = e.clientY;
  });

  window.addEventListener('pointerup', function () {
    isDrawing = false;
  });
}

function togglePenMode() {
  appState.penActive = !appState.penActive;
  var canvas = document.getElementById('penCanvas');
  var palette = document.getElementById('penPalette');
  var btn = document.getElementById('btnPen');
  canvas.classList.toggle('drawing-active', appState.penActive);
  palette.classList.toggle('open', appState.penActive);
  btn.classList.toggle('active', appState.penActive);
}

function setPenColor(color, el) {
  appState.penColor = color;
  var dots = document.querySelectorAll('.color-dot');
  for (var i = 0; i < dots.length; i++) {
    dots[i].classList.remove('selected');
  }
  if (el) el.classList.add('selected');
}

function clearPenCanvas() {
  var canvas = document.getElementById('penCanvas');
  if (penCtx) {
    penCtx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

// Canvas Drawing Helper
function setupHiDPICanvas(canvas) {
  var rect = canvas.parentElement.getBoundingClientRect();
  var w = Math.max(300, Math.floor(rect.width));
  var h = Math.max(260, Math.floor(rect.height));
  var dpr = window.devicePixelRatio || 1;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  var ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx: ctx, w: w, h: h };
}

function getThemeColors() {
  var cs = getComputedStyle(document.documentElement);
  return {
    bg: cs.getPropertyValue('--surface').trim(),
    grid: cs.getPropertyValue('--grid-line').trim(),
    axis: cs.getPropertyValue('--axis-line').trim(),
    text: cs.getPropertyValue('--text').trim(),
    muted: cs.getPropertyValue('--text-muted').trim(),
    primary: cs.getPropertyValue('--primary').trim(),
    success: cs.getPropertyValue('--success').trim(),
    danger: cs.getPropertyValue('--danger').trim(),
    warning: cs.getPropertyValue('--warning').trim()
  };
}

// SUBLAB 1: SEQUENCES & LIMITS
function onSeqTypeChange() {
  var type = document.getElementById('seqType').value;
  var g1 = document.getElementById('seqParam1Group');
  var g2 = document.getElementById('seqParam2Group');
  var g3 = document.getElementById('seqParam3Group');
  var g4 = document.getElementById('seqParam4Group');
  var p1 = document.getElementById('seqParam1');
  var p2 = document.getElementById('seqParam2');
  var p3 = document.getElementById('seqParam3');
  var p4 = document.getElementById('seqParam4');

  g1.classList.remove('hidden-el');
  g2.classList.add('hidden-el');
  g3.classList.add('hidden-el');
  g4.classList.add('hidden-el');

  if (type === 'arith') {
    document.getElementById('seqParam1Name').textContent = 'พจน์แรก (a₁)';
    p1.min = -10; p1.max = 10; p1.step = 1; p1.value = 2;
    g2.classList.remove('hidden-el');
    document.getElementById('seqParam2Name').textContent = 'ผลต่างร่วม (d)';
    p2.min = -3; p2.max = 3; p2.step = 0.5; p2.value = 1.5;
  } else if (type === 'geom') {
    document.getElementById('seqParam1Name').textContent = 'พจน์แรก (a₁)';
    p1.min = -5; p1.max = 8; p1.step = 0.5; p1.value = 4;
    g2.classList.remove('hidden-el');
    document.getElementById('seqParam2Name').textContent = 'อัตราส่วนร่วม (r)';
    p2.min = -1.3; p2.max = 1.4; p2.step = 0.05; p2.value = 0.7;
  } else if (type === 'recip') {
    document.getElementById('seqParam1Name').textContent = 'ตัวเศษ (c)';
    p1.min = 1; p1.max = 10; p1.step = 1; p1.value = 3;
    g2.classList.remove('hidden-el');
    document.getElementById('seqParam2Name').textContent = 'เลขชี้กำลัง (p)';
    p2.min = -0.5; p2.max = 2.5; p2.step = 0.25; p2.value = 1;
  } else if (type === 'rational') {
    document.getElementById('seqParam1Name').textContent = 'สัมประสิทธิ์ a (ตัวเศษ)';
    p1.min = -5; p1.max = 8; p1.step = 0.5; p1.value = 2;
    g2.classList.remove('hidden-el');
    document.getElementById('seqParam2Name').textContent = 'ค่าคงตัว b (ตัวเศษ)';
    p2.min = -5; p2.max = 8; p2.step = 1; p2.value = 1;
    g3.classList.remove('hidden-el');
    document.getElementById('seqParam3Name').textContent = 'สัมประสิทธิ์ c (ตัวส่วน)';
    p3.min = 1; p3.max = 5; p3.step = 0.5; p3.value = 1;
    g4.classList.remove('hidden-el');
    document.getElementById('seqParam4Name').textContent = 'ค่าคงตัว d (ตัวส่วน)';
    p4.min = 0; p4.max = 8; p4.step = 1; p4.value = 0;
  } else if (type === 'alt') {
    document.getElementById('seqParam1Name').textContent = 'พจน์แรก (a₁)';
    p1.min = 1; p1.max = 6; p1.step = 0.5; p1.value = 3;
    g2.classList.remove('hidden-el');
    document.getElementById('seqParam2Name').textContent = 'ขนาดอัตราส่วน (r)';
    p2.min = 0.2; p2.max = 1.2; p2.step = 0.05; p2.value = 0.8;
  }
  updateSeqLab();
}

function applySeqPreset(key) {
  var sel = document.getElementById('seqType');
  if (key === '2n1_n') {
    sel.value = 'rational';
    onSeqTypeChange();
    document.getElementById('seqParam1').value = 2;
    document.getElementById('seqParam2').value = 1;
    document.getElementById('seqParam3').value = 1;
    document.getElementById('seqParam4').value = 0;
  } else if (key === 'geom_conv') {
    sel.value = 'geom';
    onSeqTypeChange();
    document.getElementById('seqParam1').value = 6;
    document.getElementById('seqParam2').value = 0.6;
  } else if (key === 'geom_div') {
    sel.value = 'geom';
    onSeqTypeChange();
    document.getElementById('seqParam1').value = 1;
    document.getElementById('seqParam2').value = 1.15;
  }
  updateSeqLab();
}

function updateSeqLab() {
  var type = document.getElementById('seqType').value;
  var p1 = parseFloat(document.getElementById('seqParam1').value);
  var p2 = parseFloat(document.getElementById('seqParam2').value);
  var p3 = parseFloat(document.getElementById('seqParam3').value);
  var p4 = parseFloat(document.getElementById('seqParam4').value);
  var nMax = parseInt(document.getElementById('seqN').value, 10);

  document.getElementById('seqParam1Val').textContent = formatNum(p1);
  document.getElementById('seqParam2Val').textContent = formatNum(p2);
  document.getElementById('seqParam3Val').textContent = formatNum(p3);
  document.getElementById('seqParam4Val').textContent = formatNum(p4);
  document.getElementById('seqNVal').textContent = String(nMax);

  var values = [];
  var convergent = false;
  var limitVal = null;
  var reason = '';
  var formulaLatex = '';

  for (var n = 1; n <= nMax; n++) {
    var val = 0;
    if (type === 'arith') {
      val = p1 + (n - 1) * p2;
    } else if (type === 'geom') {
      val = p1 * Math.pow(p2, n - 1);
    } else if (type === 'recip') {
      val = p1 / Math.pow(n, p2);
    } else if (type === 'rational') {
      var denom = p3 * n + p4;
      val = denom !== 0 ? (p1 * n + p2) / denom : 0;
    } else if (type === 'alt') {
      val = p1 * Math.pow(-p2, n - 1);
    }
    values.push({ n: n, y: val });
  }

  if (type === 'arith') {
    formulaLatex = '$$a_n = ' + formatNum(p1) + ' + (n-1)(' + formatNum(p2) + ')$$';
    if (p2 === 0) {
      convergent = true;
      limitVal = p1;
      reason = '$\\lim_{n\\to\\infty} a_n = ' + formatNum(p1) + '$ (ลำดับคงตัว)';
    } else {
      convergent = false;
      reason = p2 > 0 ? '$\\lim_{n\\to\\infty} a_n = +\\infty$ (ลู่ออก)' : '$\\lim_{n\\to\\infty} a_n = -\\infty$ (ลู่ออก)';
    }
  } else if (type === 'geom') {
    formulaLatex = '$$a_n = ' + formatNum(p1) + ' \\cdot (' + formatNum(p2) + ')^{n-1}$$';
    if (p1 === 0) {
      convergent = true;
      limitVal = 0;
      reason = '$\\lim_{n\\to\\infty} a_n = 0$';
    } else if (Math.abs(p2) < 1) {
      convergent = true;
      limitVal = 0;
      reason = '$|r| < 1 \\implies \\lim_{n\\to\\infty} a_n = 0$';
    } else if (p2 === 1) {
      convergent = true;
      limitVal = p1;
      reason = '$r = 1 \\implies \\lim_{n\\to\\infty} a_n = ' + formatNum(p1) + '$';
    } else {
      convergent = false;
      reason = p2 <= -1 ? 'แกว่งกวัด (Oscillating Divergent)' : 'ค่าเพิ่มขึ้นไม่จำกัด (ลู่ออก)';
    }
  } else if (type === 'recip') {
    formulaLatex = '$$a_n = \\frac{' + formatNum(p1) + '}{n^{' + formatNum(p2) + '}}$$';
    if (p2 > 0) {
      convergent = true;
      limitVal = 0;
      reason = '$p > 0 \\implies \\lim_{n\\to\\infty} a_n = 0$';
    } else if (p2 === 0) {
      convergent = true;
      limitVal = p1;
      reason = '$p = 0 \\implies \\lim_{n\\to\\infty} a_n = ' + formatNum(p1) + '$';
    } else {
      convergent = false;
      reason = '$p < 0 \\implies \\lim_{n\\to\\infty} a_n = +\\infty$ (ลู่ออก)';
    }
  } else if (type === 'rational') {
    var bSign = p2 >= 0 ? ' + ' + formatNum(p2) : ' - ' + formatNum(Math.abs(p2));
    var dSign = p4 >= 0 ? ' + ' + formatNum(p4) : ' - ' + formatNum(Math.abs(p4));
    formulaLatex = '$$a_n = \\frac{' + formatNum(p1) + 'n' + bSign + '}{' + formatNum(p3) + 'n' + dSign + '}$$';
    convergent = true;
    limitVal = p1 / p3;
    reason = '$\\lim_{n\\to\\infty} a_n = \\frac{' + formatNum(p1) + '}{' + formatNum(p3) + '} = ' + formatNum(limitVal) + '$';
  } else if (type === 'alt') {
    formulaLatex = '$$a_n = ' + formatNum(p1) + ' \\cdot (-' + formatNum(p2) + ')^{n-1}$$';
    if (p2 < 1) {
      convergent = true;
      limitVal = 0;
      reason = '$|-r| < 1 \\implies \\lim_{n\\to\\infty} a_n = 0$';
    } else {
      convergent = false;
      reason = '$|-r| \\ge 1 \\implies$ แกว่งกวัด ลู่ออก (Divergent)';
    }
  }

  var banner = document.getElementById('seqStatusBanner');
  banner.className = 'status-banner ' + (convergent ? 'convergent' : 'divergent');
  document.getElementById('seqStatusText').textContent = convergent ? 'ลู่เข้า (Convergent)' : 'ลู่ออก (Divergent)';
  var limitEl = document.getElementById('seqLimitText');
  limitEl.innerHTML = reason;
  var fBox = document.getElementById('seqFormulaBox');
  fBox.innerHTML = formulaLatex;
  renderMath(banner);
  renderMath(fBox);

  var strip = document.getElementById('seqTermsStrip');
  var stripHtml = '';
  var showCount = Math.min(6, values.length);
  for (var i = 0; i < showCount; i++) {
    stripHtml += '<span class="term-chip">a<sub>' + values[i].n + '</sub> = ' + formatNum(values[i].y) + '</span>';
  }
  if (values.length > 6) {
    var last = values[values.length - 1];
    stripHtml += '<span class="term-chip">… a<sub>' + last.n + '</sub> = ' + formatNum(last.y) + '</span>';
  }
  strip.innerHTML = stripHtml;

  drawSeqPlot(values, convergent ? limitVal : null);
}

function drawSeqPlot(values, limitVal) {
  var canvas = document.getElementById('seqCanvas');
  var setup = setupHiDPICanvas(canvas);
  var ctx = setup.ctx;
  var w = setup.w;
  var h = setup.h;
  var col = getThemeColors();

  ctx.clearRect(0, 0, w, h);

  var padL = 56, padR = 24, padT = 24, padB = 38;
  var plotW = w - padL - padR;
  var plotH = h - padT - padB;

  var yVals = values.map(function (pt) { return pt.y; });
  if (limitVal !== null) yVals.push(limitVal);
  yVals.push(0);
  var minY = Math.min.apply(null, yVals);
  var maxY = Math.max.apply(null, yVals);
  if (Math.abs(maxY - minY) < 1e-6) {
    maxY += 2;
    minY -= 2;
  } else {
    var margin = (maxY - minY) * 0.15;
    maxY += margin;
    minY -= margin;
  }

  var nMax = values.length;
  function mapX(n) {
    return padL + ((n - 0.5) / Math.max(1, nMax)) * plotW;
  }
  function mapY(y) {
    return padT + (1 - (y - minY) / (maxY - minY)) * plotH;
  }

  // Grid lines
  ctx.strokeStyle = col.grid;
  ctx.lineWidth = 1;
  ctx.font = '12px Noto Sans Thai, sans-serif';
  ctx.fillStyle = col.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  var yTicks = 5;
  for (var t = 0; t <= yTicks; t++) {
    var yVal = minY + (t / yTicks) * (maxY - minY);
    var py = mapY(yVal);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(w - padR, py);
    ctx.stroke();
    ctx.fillText(formatNum(yVal), padL - 8, py);
  }

  // X-axis zero line if inside range
  if (minY <= 0 && maxY >= 0) {
    var y0 = mapY(0);
    ctx.strokeStyle = col.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, y0);
    ctx.lineTo(w - padR, y0);
    ctx.stroke();
  }

  // Y-axis
  ctx.strokeStyle = col.axis;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, h - padB);
  ctx.stroke();

  // Limit line
  if (limitVal !== null) {
    var ly = mapY(limitVal);
    ctx.save();
    ctx.strokeStyle = col.success;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(padL, ly);
    ctx.lineTo(w - padR, ly);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = col.success;
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px Noto Sans Thai, sans-serif';
    ctx.fillText('L = ' + formatNum(limitVal), padL + 8, Math.max(padT + 10, ly - 10));
  }

  // Points & connecting subtle line
  appState.seqPoints = [];
  ctx.strokeStyle = col.primary;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (var i = 0; i < values.length; i++) {
    var px = mapX(values[i].n);
    var py = mapY(values[i].y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  var stepLabel = Math.max(1, Math.ceil(nMax / 10));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (var j = 0; j < values.length; j++) {
    var pt = values[j];
    var cx = mapX(pt.n);
    var cy = mapY(pt.y);
    appState.seqPoints.push({ x: cx, y: cy, n: pt.n, val: pt.y });

    ctx.fillStyle = col.primary;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    if (pt.n === 1 || pt.n % stepLabel === 0 || pt.n === nMax) {
      ctx.fillStyle = col.muted;
      ctx.font = '12px Noto Sans Thai, sans-serif';
      ctx.fillText(String(pt.n), cx, h - padB + 8);
    }
  }

  ctx.fillStyle = col.muted;
  ctx.textAlign = 'right';
  ctx.fillText('n', w - padR, h - padB + 22);
}

// SUBLAB 2: INFINITE SERIES
function onSeriesTypeChange() {
  var type = document.getElementById('serType').value;
  var a1Group = document.getElementById('serA1Group');
  var rGroup = document.getElementById('serRGroup');
  if (type === 'geom') {
    a1Group.classList.remove('hidden-el');
    rGroup.classList.remove('hidden-el');
  } else {
    a1Group.classList.add('hidden-el');
    rGroup.classList.add('hidden-el');
  }
  updateSeriesLab();
}

function setSeriesPreset(a1, r) {
  document.getElementById('serType').value = 'geom';
  onSeriesTypeChange();
  document.getElementById('serA1').value = a1;
  document.getElementById('serR').value = r;
  updateSeriesLab();
}

function toggleSeriesPlay() {
  appState.seriesPlaying = !appState.seriesPlaying;
  var btn = document.getElementById('btnSeriesPlay');
  if (appState.seriesPlaying) {
    btn.textContent = '⏸ หยุดชั่วคราว';
    var nInput = document.getElementById('serN');
    if (parseInt(nInput.value, 10) >= 30) {
      nInput.value = '1';
    }
    if (appState.seriesTimer) clearInterval(appState.seriesTimer);
    appState.seriesTimer = setInterval(function () {
      var cur = parseInt(nInput.value, 10);
      if (cur >= 30) {
        toggleSeriesPlay();
        return;
      }
      nInput.value = String(cur + 1);
      updateSeriesLab();
    }, 320);
  } else {
    btn.textContent = '▶ เล่นแอนิเมชัน Sₙ';
    if (appState.seriesTimer) {
      clearInterval(appState.seriesTimer);
      appState.seriesTimer = null;
    }
  }
}

function updateSeriesLab() {
  var type = document.getElementById('serType').value;
  var a1 = parseFloat(document.getElementById('serA1').value);
  var r = parseFloat(document.getElementById('serR').value);
  var N = parseInt(document.getElementById('serN').value, 10);

  document.getElementById('serA1Val').textContent = formatNum(a1);
  document.getElementById('serRVal').textContent = formatNum(r);
  document.getElementById('serNVal').textContent = String(N);

  var terms = [];
  var sum = 0;
  var convergent = false;
  var sInf = null;
  var formulaLatex = '';

  for (var n = 1; n <= N; n++) {
    var an = 0;
    if (type === 'geom') {
      an = a1 * Math.pow(r, n - 1);
    } else if (type === 'tele1') {
      an = 1 / (n * (n + 1));
    } else if (type === 'tele2') {
      an = 1 / (n * (n + 2));
    }
    sum += an;
    terms.push({ n: n, an: an, sn: sum });
  }

  if (type === 'geom') {
    formulaLatex = '$$\\sum_{n=1}^{\\infty} ' + formatNum(a1) + ' (' + formatNum(r) + ')^{n-1}$$';
    if (Math.abs(r) < 1) {
      convergent = true;
      sInf = a1 / (1 - r);
    } else {
      convergent = false;
    }
  } else if (type === 'tele1') {
    convergent = true;
    sInf = 1;
    formulaLatex = '$$\\sum_{n=1}^{\\infty} \\frac{1}{n(n+1)} = \\sum_{n=1}^{\\infty} \\left(\\frac{1}{n} - \\frac{1}{n+1}\\right) = 1$$';
  } else if (type === 'tele2') {
    convergent = true;
    sInf = 0.75;
    formulaLatex = '$$\\sum_{n=1}^{\\infty} \\frac{1}{n(n+2)} = \\frac{1}{2}\\sum_{n=1}^{\\infty} \\left(\\frac{1}{n} - \\frac{1}{n+2}\\right) = \\frac{3}{4}$$';
  }

  var banner = document.getElementById('serStatusBanner');
  banner.className = 'status-banner ' + (convergent ? 'convergent' : 'divergent');
  document.getElementById('serStatusText').textContent = convergent ? 'อนุกรมลู่เข้า (Convergent)' : 'อนุกรมลู่ออก (Divergent)';
  var limEl = document.getElementById('serLimitText');
  if (convergent) {
    limEl.innerHTML = '$|r| < 1 \\implies S_\\infty = ' + formatNum(sInf) + '$';
  } else {
    limEl.innerHTML = '$|r| \\ge 1 \\implies$ ไม่มีผลบวกอนันต์';
  }
  var fBox = document.getElementById('serFormulaBox');
  fBox.innerHTML = formulaLatex;
  renderMath(banner);
  renderMath(fBox);

  var last = terms[terms.length - 1];
  document.getElementById('serKpiAn').textContent = formatNum(last.an);
  document.getElementById('serKpiSn').textContent = formatNum(last.sn);
  document.getElementById('serKpiSinf').textContent = convergent ? formatNum(sInf) : 'ลู่ออก (ไม่มีค่า)';

  drawSeriesPlot(terms, convergent ? sInf : null);
}

function drawSeriesPlot(terms, sInf) {
  var canvas = document.getElementById('serCanvas');
  var setup = setupHiDPICanvas(canvas);
  var ctx = setup.ctx;
  var w = setup.w;
  var h = setup.h;
  var col = getThemeColors();

  ctx.clearRect(0, 0, w, h);

  var padL = 56, padR = 24, padT = 26, padB = 38;
  var plotW = w - padL - padR;
  var plotH = h - padT - padB;

  var yVals = [0];
  for (var i = 0; i < terms.length; i++) {
    yVals.push(terms[i].sn);
    yVals.push(terms[i].an);
  }
  if (sInf !== null) yVals.push(sInf);

  var minY = Math.min.apply(null, yVals);
  var maxY = Math.max.apply(null, yVals);
  var margin = Math.max(0.5, (maxY - minY) * 0.15);
  maxY += margin;
  minY -= margin;

  var N = terms.length;
  function mapX(n) {
    return padL + ((n - 0.5) / Math.max(1, N)) * plotW;
  }
  function mapY(y) {
    return padT + (1 - (y - minY) / (maxY - minY)) * plotH;
  }

  // Grid
  ctx.strokeStyle = col.grid;
  ctx.lineWidth = 1;
  ctx.font = '12px Noto Sans Thai, sans-serif';
  ctx.fillStyle = col.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (var t = 0; t <= 5; t++) {
    var yVal = minY + (t / 5) * (maxY - minY);
    var py = mapY(yVal);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(w - padR, py);
    ctx.stroke();
    ctx.fillText(formatNum(yVal), padL - 8, py);
  }

  // Axes
  ctx.strokeStyle = col.axis;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, h - padB);
  ctx.stroke();
  if (minY <= 0 && maxY >= 0) {
    var y0 = mapY(0);
    ctx.beginPath();
    ctx.moveTo(padL, y0);
    ctx.lineTo(w - padR, y0);
    ctx.stroke();
  }

  // Limit line S_inf
  if (sInf !== null) {
    var ly = mapY(sInf);
    ctx.save();
    ctx.strokeStyle = col.success;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(padL, ly);
    ctx.lineTo(w - padR, ly);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = col.success;
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px Noto Sans Thai, sans-serif';
    ctx.fillText('S∞ = ' + formatNum(sInf), padL + 8, Math.max(padT + 10, ly - 10));
  }

  // Bars for a_n
  var barW = Math.max(4, Math.min(18, (plotW / Math.max(1, N)) * 0.45));
  var baseY = mapY(0);
  for (var k = 0; k < terms.length; k++) {
    var bx = mapX(terms[k].n) - barW / 2;
    var by = mapY(terms[k].an);
    ctx.fillStyle = col.warning;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(bx, Math.min(baseY, by), barW, Math.abs(baseY - by));
  }
  ctx.globalAlpha = 1;

  // Line + Points for S_n
  appState.serPoints = [];
  ctx.strokeStyle = col.primary;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (var m = 0; m < terms.length; m++) {
    var px = mapX(terms[m].n);
    var py = mapY(terms[m].sn);
    if (m === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  var stepLbl = Math.max(1, Math.ceil(N / 10));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (var p = 0; p < terms.length; p++) {
    var pt = terms[p];
    var cx = mapX(pt.n);
    var cy = mapY(pt.sn);
    appState.serPoints.push({ x: cx, y: cy, n: pt.n, sn: pt.sn, an: pt.an });

    ctx.fillStyle = col.primary;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    if (pt.n === 1 || pt.n % stepLbl === 0 || pt.n === N) {
      ctx.fillStyle = col.muted;
      ctx.font = '12px Noto Sans Thai, sans-serif';
      ctx.fillText(String(pt.n), cx, h - padB + 8);
    }
  }
}

// SUBLAB 3: FINANCE & ANNUITY
function updateFinanceLab() {
  var mode = document.getElementById('finMode').value;
  var amount = parseFloat(document.getElementById('finAmount').value);
  var ratePct = parseFloat(document.getElementById('finRate').value);
  var n = parseInt(document.getElementById('finPeriods').value, 10);
  var r = ratePct / 100;

  document.getElementById('finAmountVal').textContent = amount.toLocaleString('th-TH');
  document.getElementById('finRateVal').textContent = formatNum(ratePct) + '%';
  document.getElementById('finPeriodsVal').textContent = n + ' งวด';

  var fBox = document.getElementById('finFormulaBox');
  var rows = [];
  var kpi1 = 0, kpi2 = 0, kpi3 = 0;

  if (mode === 'fv_end' || mode === 'fv_begin') {
    document.getElementById('finAmountLabel').textContent = 'เงินฝากต่องวด (บาท)';
    document.getElementById('finKpi1Label').textContent = 'เงินต้นรวมที่ฝาก';
    document.getElementById('finKpi2Label').textContent = 'มูลค่าอนาคตรวม (FV)';
    document.getElementById('finKpi3Label').textContent = 'ดอกเบี้ยรวมที่ได้รับ';
    document.getElementById('finCol2').textContent = 'เงินต้นสะสม (บาท)';
    document.getElementById('finCol3').textContent = 'ดอกเบี้ยสะสม (บาท)';
    document.getElementById('finCol4').textContent = 'ยอดรวมปลายงวด (บาท)';

    var factor = mode === 'fv_begin' ? (1 + r) : 1;
    fBox.innerHTML = mode === 'fv_end'
      ? '$$FV = P \\cdot \\frac{(1+r)^n - 1}{r}$$'
      : '$$FV = P(1+r) \\cdot \\frac{(1+r)^n - 1}{r}$$';

    for (var k = 1; k <= n; k++) {
      var fv = r > 0 ? amount * factor * ((Math.pow(1 + r, k) - 1) / r) : amount * k;
      var principal = amount * k;
      var interest = fv - principal;
      rows.push({ period: k, col2: principal, col3: interest, col4: fv });
    }
    var lastRow = rows[rows.length - 1];
    kpi1 = lastRow.col2;
    kpi2 = lastRow.col4;
    kpi3 = lastRow.col3;
  } else {
    document.getElementById('finAmountLabel').textContent = 'ยอดเงินกู้ / ราคาสินค้า (บาท)';
    document.getElementById('finKpi1Label').textContent = 'ค่างวดต่องวด (R)';
    document.getElementById('finKpi2Label').textContent = 'ยอดจ่ายรวมทั้งหมด';
    document.getElementById('finKpi3Label').textContent = 'ดอกเบี้ยรวมที่จ่าย';
    document.getElementById('finCol2').textContent = 'ตัดเงินต้น (บาท)';
    document.getElementById('finCol3').textContent = 'จ่ายดอกเบี้ย (บาท)';
    document.getElementById('finCol4').textContent = 'หนี้คงเหลือ (บาท)';

    fBox.innerHTML = '$$R = \\frac{PV \\cdot r}{1 - (1+r)^{-n}}$$';
    var R = r > 0 ? (amount * r) / (1 - Math.pow(1 + r, -n)) : amount / n;
    var balance = amount;
    for (var p = 1; p <= n; p++) {
      var intPay = balance * r;
      var prinPay = R - intPay;
      balance = Math.max(0, balance - prinPay);
      rows.push({ period: p, col2: prinPay, col3: intPay, col4: balance });
    }
    kpi1 = R;
    kpi2 = R * n;
    kpi3 = R * n - amount;
  }

  renderMath(fBox);

  document.getElementById('finKpi1Val').textContent = formatMoney(kpi1) + ' ฿';
  document.getElementById('finKpi2Val').textContent = formatMoney(kpi2) + ' ฿';
  document.getElementById('finKpi3Val').textContent = formatMoney(kpi3) + ' ฿';

  var tbody = document.getElementById('finTableBody');
  var html = '';
  for (var i = 0; i < rows.length; i++) {
    html += '<tr><td>' + rows[i].period + '</td><td>' + formatMoney(rows[i].col2) + '</td><td>' + formatMoney(rows[i].col3) + '</td><td><strong>' + formatMoney(rows[i].col4) + '</strong></td></tr>';
  }
  tbody.innerHTML = html;

  drawFinancePlot(rows, mode);
}

function drawFinancePlot(rows, mode) {
  var canvas = document.getElementById('finCanvas');
  var setup = setupHiDPICanvas(canvas);
  var ctx = setup.ctx;
  var w = setup.w;
  var h = setup.h;
  var col = getThemeColors();

  ctx.clearRect(0, 0, w, h);

  var padL = 68, padR = 20, padT = 26, padB = 38;
  var plotW = w - padL - padR;
  var plotH = h - padT - padB;

  var maxVal = 1;
  for (var i = 0; i < rows.length; i++) {
    var v = mode === 'pv_loan' ? (rows[i].col2 + rows[i].col3) : rows[i].col4;
    if (v > maxVal) maxVal = v;
  }
  maxVal *= 1.12;

  function mapY(y) {
    return padT + (1 - y / maxVal) * plotH;
  }

  ctx.strokeStyle = col.grid;
  ctx.lineWidth = 1;
  ctx.font = '11px Noto Sans Thai, sans-serif';
  ctx.fillStyle = col.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (var t = 0; t <= 4; t++) {
    var yv = (t / 4) * maxVal;
    var py = mapY(yv);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(w - padR, py);
    ctx.stroke();
    ctx.fillText(Math.round(yv).toLocaleString('th-TH'), padL - 8, py);
  }

  var n = rows.length;
  var slotW = plotW / Math.max(1, n);
  var barW = Math.max(6, slotW * 0.65);
  var baseY = mapY(0);
  var stepLbl = Math.max(1, Math.ceil(n / 10));

  appState.finBars = [];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (var j = 0; j < n; j++) {
    var row = rows[j];
    var bx = padL + j * slotW + (slotW - barW) / 2;

    if (mode === 'pv_loan') {
      var hPrin = baseY - mapY(row.col2);
      var hInt = baseY - mapY(row.col3);
      ctx.fillStyle = col.primary;
      ctx.fillRect(bx, baseY - hPrin, barW, hPrin);
      ctx.fillStyle = col.danger;
      ctx.fillRect(bx, baseY - hPrin - hInt, barW, hInt);
      appState.finBars.push({
        x: bx, y: baseY - hPrin - hInt, w: barW, h: hPrin + hInt,
        label: 'งวด ' + row.period + ': เงินต้น ' + formatMoney(row.col2) + ' + ดอกเบี้ย ' + formatMoney(row.col3)
      });
    } else {
      var hP = baseY - mapY(row.col2);
      var hI = baseY - mapY(row.col3);
      ctx.fillStyle = col.primary;
      ctx.fillRect(bx, baseY - hP, barW, hP);
      ctx.fillStyle = col.success;
      ctx.fillRect(bx, baseY - hP - hI, barW, hI);
      appState.finBars.push({
        x: bx, y: baseY - hP - hI, w: barW, h: hP + hI,
        label: 'งวด ' + row.period + ': รวม ' + formatMoney(row.col4) + ' ฿ (ดอกเบี้ย ' + formatMoney(row.col3) + ')'
      });
    }

    if (row.period === 1 || row.period % stepLbl === 0 || row.period === n) {
      ctx.fillStyle = col.muted;
      ctx.fillText(String(row.period), bx + barW / 2, baseY + 8);
    }
  }

  // Legend
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px Noto Sans Thai, sans-serif';
  ctx.fillStyle = col.primary;
  ctx.fillText('■ เงินต้น', padL + 8, padT + 2);
  ctx.fillStyle = mode === 'pv_loan' ? col.danger : col.success;
  ctx.fillText('■ ดอกเบี้ย', padL + 85, padT + 2);
}

// Canvas Hover Tooltips
function bindCanvasTooltip(canvasId, tooltipId, getItems) {
  var canvas = document.getElementById(canvasId);
  var tooltip = document.getElementById(tooltipId);
  canvas.addEventListener('mousemove', function (e) {
    var rect = canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;
    var items = getItems();
    var found = null;
    var bestDist = 18;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (typeof it.w === 'number') {
        if (mx >= it.x && mx <= it.x + it.w && my >= it.y && my <= it.y + it.h) {
          found = { x: it.x + it.w / 2, y: it.y, text: it.label };
          break;
        }
      } else {
        var d = Math.hypot(mx - it.x, my - it.y);
        if (d < bestDist) {
          bestDist = d;
          found = {
            x: it.x,
            y: it.y,
            text: it.sn !== undefined
              ? ('n=' + it.n + ', aₙ=' + formatNum(it.an) + ', Sₙ=' + formatNum(it.sn))
              : ('(' + it.n + ', ' + formatNum(it.val) + ')')
          };
        }
      }
    }
    if (found) {
      tooltip.textContent = found.text;
      tooltip.style.left = Math.min(rect.width - 140, Math.max(8, found.x + 10)) + 'px';
      tooltip.style.top = Math.max(8, found.y - 28) + 'px';
      tooltip.style.opacity = '1';
    } else {
      tooltip.style.opacity = '0';
    }
  });
  canvas.addEventListener('mouseleave', function () {
    tooltip.style.opacity = '0';
  });
}

// MODE 2: CLASSROOM QUIZ
var QUIZ_BANK = lessonExamples.QUIZ_BANK();

function nextQuizQuestion() {
  var cat = document.getElementById('quizCategory').value;
  var pool = QUIZ_BANK.filter(function (item) {
    return cat === 'all' || item.cat === cat;
  });
  var nextIdx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && appState.currentQuiz === pool[nextIdx]) {
    nextIdx = (nextIdx + 1) % pool.length;
  }
  appState.currentQuiz = pool[nextIdx];
  appState.quizRevealed = false;
  appState.quizCount += 1;

  document.getElementById('quizCounterBadge').textContent = 'ข้อที่ ' + appState.quizCount;
  var qBox = document.getElementById('quizQuestionBox');
  qBox.innerHTML = appState.currentQuiz.q;
  document.getElementById('quizFinalAns').innerHTML = appState.currentQuiz.ans;
  document.getElementById('quizSteps').innerHTML = appState.currentQuiz.steps;
  document.getElementById('quizAnswerBox').classList.add('hidden');
  renderMath(document.getElementById('mode-quiz'));
}

function toggleQuizAnswer() {
  appState.quizRevealed = !appState.quizRevealed;
  var box = document.getElementById('quizAnswerBox');
  box.classList.toggle('hidden', !appState.quizRevealed);
  if (appState.quizRevealed) {
    renderMath(box);
  }
}

// Keyboard Shortcuts for Quiz
window.addEventListener('keydown', function (e) {
  if (appState.mode !== 'quiz') return;
  var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (e.code === 'Space') {
    e.preventDefault();
    toggleQuizAnswer();
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    nextQuizQuestion();
  }
});

// Resize handling
window.addEventListener('resize', function () {
  var pen = document.getElementById('penCanvas');
  pen.width = window.innerWidth;
  pen.height = window.innerHeight;
  if (appState.mode === 'explore') {
    redrawActiveSublab();
  }
});

// Initialize
window.addEventListener('DOMContentLoaded', function () {
  var savedTheme = safeGetStorage('kru-do-math:theme', 'light');
  if (savedTheme === 'dark') {
    appState.dark = true;
    document.documentElement.classList.add('dark');
    document.getElementById('btnTheme').textContent = '☀️';
  }

  var savedFont = parseInt(safeGetStorage('kd_m6_seq_font', '0'), 10);
  if (savedFont > 0 && savedFont < FONT_SCALES.length) {
    appState.fontScaleStep = savedFont;
    document.documentElement.style.setProperty('--font-scale', String(FONT_SCALES[savedFont]));
    document.getElementById('btnFontScale').textContent = savedFont === 1 ? 'A++' : 'A';
  }

  initPenCanvas();
  bindCanvasTooltip('seqCanvas', 'seqTooltip', function () { return appState.seqPoints; });
  bindCanvasTooltip('serCanvas', 'serTooltip', function () { return appState.serPoints; });
  bindCanvasTooltip('finCanvas', 'finTooltip', function () { return appState.finBars; });

  onSeqTypeChange();
  onSeriesTypeChange();
  updateFinanceLab();

  appState.quizCount = 0;
  nextQuizQuestion();
  renderMath(document.body);
});

window.KruLessonLoaded = true;
