(function () {
  'use strict';

  /* ================= Safe Storage & Helpers ================= */
  function safeGet(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage errors in restricted contexts
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function renderMathIn(el) {
    if (!el) return;
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  function renderLatex(el, tex, displayMode) {
    if (!el) return;
    if (typeof window.katex !== 'undefined' && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, { displayMode: !!displayMode, throwOnError: false });
        return;
      } catch (e) {
        // fallback below
      }
    }
    el.textContent = tex;
  }

  function degToRad(d) { return (d * Math.PI) / 180; }
  function radToDeg(r) { return (r * 180) / Math.PI; }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  function formatRadExact(deg) {
    const d = Math.round(deg);
    if (d === 0) return '0';
    const g = gcd(d, 180);
    const num = d / g;
    const den = 180 / g;
    const sign = num < 0 ? '-' : '';
    const absN = Math.abs(num);
    if (den === 1) return sign + (absN === 1 ? '\\pi' : absN + '\\pi');
    return sign + '\\frac{' + (absN === 1 ? '' : absN) + '\\pi}{' + den + '}';
  }

  function formatRadPlain(deg) {
    const d = Math.round(deg);
    if (d === 0) return '0';
    const g = gcd(d, 180);
    const num = d / g;
    const den = 180 / g;
    const sign = num < 0 ? '-' : '';
    const absN = Math.abs(num);
    if (den === 1) return sign + (absN === 1 ? 'π' : absN + 'π');
    return sign + (absN === 1 ? '' : absN) + 'π/' + den;
  }

  /* Exact value lookup for multiples of 15/30/45 deg */
  const EXACT_SIN = lessonExamples.EXACT_SIN();
  const EXACT_COS = lessonExamples.EXACT_COS();
  const EXACT_TAN = lessonExamples.EXACT_TAN();
  const EXACT_CSC = lessonExamples.EXACT_CSC();
  const EXACT_SEC = lessonExamples.EXACT_SEC();
  const EXACT_COT = lessonExamples.EXACT_COT();

  function norm360(deg) {
    return ((Math.round(deg) % 360) + 360) % 360;
  }

  /* ================= Theme, Font Scale, Fullscreen ================= */
  const htmlEl = document.documentElement;
  const btnTheme = document.getElementById('btn-theme');
  const btnFont = document.getElementById('btn-font');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    htmlEl.classList.toggle('dark', isDark);
    btnTheme.textContent = isDark ? '☀️ สว่าง' : '🌙 มืด';
    safeSet('kru-do-math:theme', theme);
  }

  const savedTheme = safeGet('kru-do-math:theme', 'light');
  applyTheme(savedTheme);

  btnTheme.addEventListener('click', () => {
    const next = htmlEl.classList.contains('dark') ? 'light' : 'dark';
    applyTheme(next);
    drawLab1();
    drawLab2Inv();
    drawLab3();
  });

  let fontStep = parseInt(safeGet('krudo_m5_trig_font', '0'), 10) || 0;
  function applyFont(step) {
    htmlEl.classList.remove('scale-lg', 'scale-xl');
    if (step === 1) htmlEl.classList.add('scale-lg');
    if (step === 2) htmlEl.classList.add('scale-xl');
    btnFont.textContent = step === 0 ? 'A+' : step === 1 ? 'A++' : 'A';
    btnFont.classList.toggle('primary-on', step > 0);
    safeSet('krudo_m5_trig_font', String(step));
  }
  applyFont(fontStep);

  btnFont.addEventListener('click', () => {
    fontStep = (fontStep + 1) % 3;
    applyFont(fontStep);
  });

  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {
          showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้');
        });
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  /* ================= Top Mode Tabs & Sub-Lab Tabs ================= */
  let activeMode = 'explore';
  const modeTabs = document.querySelectorAll('.mode-tab');
  const modePanels = {
    explore: document.getElementById('panel-explore'),
    quiz: document.getElementById('panel-quiz'),
    summary: document.getElementById('panel-summary')
  };

  modeTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-mode');
      activeMode = target;
      modeTabs.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      Object.keys(modePanels).forEach((k) => {
        modePanels[k].classList.toggle('active', k === target);
      });
      if (target === 'summary') renderMathIn(modePanels.summary);
    });
  });

  const sublabBtns = document.querySelectorAll('.sublab-btn');
  const labSections = {
    lab1: document.getElementById('lab1'),
    lab2: document.getElementById('lab2'),
    lab3: document.getElementById('lab3')
  };

  sublabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-lab');
      sublabBtns.forEach((b) => b.classList.toggle('active', b === btn));
      Object.keys(labSections).forEach((k) => {
        labSections[k].classList.toggle('active', k === target);
      });
      if (target === 'lab1') drawLab1();
      if (target === 'lab2') { drawLab2Inv(); updateIdentityLab(); }
      if (target === 'lab3') drawLab3();
    });
  });

  /* ================= Whiteboard Pen Overlay ================= */
  const drawCanvas = document.getElementById('draw-canvas');
  const drawCtx = drawCanvas.getContext('2d');
  const btnPen = document.getElementById('btn-pen');
  const penDock = document.getElementById('pen-dock');
  let penEnabled = false;
  let penDrawing = false;
  let penColor = '#DC2626';
  let penStrokes = [];
  let currentStroke = null;

  function resizeDrawCanvas() {
    const dpr = window.devicePixelRatio || 1;
    drawCanvas.width = Math.floor(window.innerWidth * dpr);
    drawCanvas.height = Math.floor(window.innerHeight * dpr);
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawPenStrokes();
  }

  function redrawPenStrokes() {
    drawCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    penStrokes.forEach((s) => {
      if (s.pts.length < 2) return;
      drawCtx.strokeStyle = s.color;
      drawCtx.lineWidth = s.width;
      drawCtx.beginPath();
      drawCtx.moveTo(s.pts[0].x, s.pts[0].y);
      for (let i = 1; i < s.pts.length; i++) {
        drawCtx.lineTo(s.pts[i].x, s.pts[i].y);
      }
      drawCtx.stroke();
    });
  }

  function setPenMode(on) {
    penEnabled = on;
    drawCanvas.classList.toggle('active', on);
    penDock.classList.toggle('open', on);
    btnPen.classList.toggle('active', on);
    if (on) showToast('เปิดปากกาวาดบนหน้าจอแล้ว');
  }

  btnPen.addEventListener('click', () => setPenMode(!penEnabled));
  document.getElementById('pen-close').addEventListener('click', () => setPenMode(false));
  document.getElementById('pen-clear').addEventListener('click', () => {
    penStrokes = [];
    redrawPenStrokes();
  });
  document.getElementById('pen-undo').addEventListener('click', () => {
    penStrokes.pop();
    redrawPenStrokes();
  });

  document.querySelectorAll('.pen-swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('.pen-swatch').forEach((s) => s.classList.remove('active'));
      sw.classList.add('active');
      penColor = sw.getAttribute('data-color');
    });
  });

  drawCanvas.addEventListener('pointerdown', (e) => {
    if (!penEnabled) return;
    drawCanvas.setPointerCapture(e.pointerId);
    penDrawing = true;
    currentStroke = { color: penColor, width: 3.5, pts: [{ x: e.clientX, y: e.clientY }] };
    penStrokes.push(currentStroke);
  });
  drawCanvas.addEventListener('pointermove', (e) => {
    if (!penEnabled || !penDrawing || !currentStroke) return;
    currentStroke.pts.push({ x: e.clientX, y: e.clientY });
    redrawPenStrokes();
  });
  drawCanvas.addEventListener('pointerup', () => { penDrawing = false; currentStroke = null; });
  drawCanvas.addEventListener('pointercancel', () => { penDrawing = false; currentStroke = null; });
  window.addEventListener('resize', resizeDrawCanvas);
  resizeDrawCanvas();

  /* ================= LAB 1: UNIT CIRCLE + WAVE SYNC ================= */
  const lab1State = lessonExamples.lab1State();

  const SPECIAL_ANGLES = lessonExamples.SPECIAL_ANGLES();

  const specialWrap = document.getElementById('special-angle-pills');
  SPECIAL_ANGLES.forEach((deg) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pill-btn';
    b.setAttribute('data-deg', String(deg));
    b.textContent = deg === 0 ? '0°' : formatRadPlain(deg);
    b.title = deg + '°';
    b.addEventListener('click', () => {
      lab1State.deg = deg;
      document.getElementById('angle-slider').value = String(deg);
      drawLab1();
    });
    specialWrap.appendChild(b);
  });

  const unitSvg = document.getElementById('unit-wave-svg');
  const angleSlider = document.getElementById('angle-slider');
  const btnPlayAngle = document.getElementById('btn-play-angle');

  angleSlider.addEventListener('input', () => {
    lab1State.deg = parseFloat(angleSlider.value);
    drawLab1();
  });

  document.getElementById('btn-angle-reset').addEventListener('click', () => {
    stopAngleAnim();
    lab1State.deg = 30;
    angleSlider.value = '30';
    drawLab1();
  });

  function stopAngleAnim() {
    lab1State.playing = false;
    if (lab1State.rafId) {
      cancelAnimationFrame(lab1State.rafId);
      lab1State.rafId = null;
    }
    btnPlayAngle.textContent = '▶ เล่นแอนิเมชัน';
  }

  function tickAngleAnim(ts) {
    if (!lab1State.playing) return;
    if (!lab1State.lastTs) lab1State.lastTs = ts;
    const dt = (ts - lab1State.lastTs) / 1000;
    lab1State.lastTs = ts;
    lab1State.deg += dt * 48;
    if (lab1State.deg > 360) lab1State.deg -= 720;
    angleSlider.value = String(Math.round(lab1State.deg));
    drawLab1();
    lab1State.rafId = requestAnimationFrame(tickAngleAnim);
  }

  btnPlayAngle.addEventListener('click', () => {
    if (lab1State.playing) {
      stopAngleAnim();
    } else {
      lab1State.playing = true;
      lab1State.lastTs = 0;
      btnPlayAngle.textContent = '⏸ หยุดแอนิเมชัน';
      lab1State.rafId = requestAnimationFrame(tickAngleAnim);
    }
  });

  // Wave visibility toggles
  const btnToggleSin = document.getElementById('toggle-sin');
  const btnToggleCos = document.getElementById('toggle-cos');
  const btnToggleTan = document.getElementById('toggle-tan');
  const btnToggleTransform = document.getElementById('toggle-transform');

  btnToggleSin.addEventListener('click', () => {
    lab1State.showSin = !lab1State.showSin;
    btnToggleSin.classList.toggle('sin-on', lab1State.showSin);
    drawLab1();
  });
  btnToggleCos.addEventListener('click', () => {
    lab1State.showCos = !lab1State.showCos;
    btnToggleCos.classList.toggle('cos-on', lab1State.showCos);
    drawLab1();
  });
  btnToggleTan.addEventListener('click', () => {
    lab1State.showTan = !lab1State.showTan;
    btnToggleTan.classList.toggle('tan-on', lab1State.showTan);
    drawLab1();
  });
  btnToggleTransform.addEventListener('click', () => {
    lab1State.showTransform = !lab1State.showTransform;
    btnToggleTransform.classList.toggle('active', lab1State.showTransform);
    drawLab1();
  });

  // Wave parameter sliders
  const waveA = document.getElementById('wave-a');
  const waveB = document.getElementById('wave-b');
  const waveC = document.getElementById('wave-c');
  const waveD = document.getElementById('wave-d');

  function onWaveParamChange() {
    lab1State.A = parseFloat(waveA.value);
    lab1State.B = parseFloat(waveB.value);
    lab1State.C_quarters = parseInt(waveC.value, 10);
    lab1State.D = parseFloat(waveD.value);
    if (!lab1State.showTransform) {
      lab1State.showTransform = true;
      btnToggleTransform.classList.add('active');
    }
    drawLab1();
  }
  [waveA, waveB, waveC, waveD].forEach((el) => el.addEventListener('input', onWaveParamChange));

  document.getElementById('btn-wave-reset').addEventListener('click', () => {
    waveA.value = '1'; waveB.value = '1'; waveC.value = '0'; waveD.value = '0';
    lab1State.A = 1; lab1State.B = 1; lab1State.C_quarters = 0; lab1State.D = 0;
    drawLab1();
  });

  // Pointer drag on Unit Circle
  let draggingCircle = false;
  const UC_CX = 175, UC_CY = 200, UC_R = 84;

  function updateAngleFromPointer(evt) {
    const rect = unitSvg.getBoundingClientRect();
    const svgX = ((evt.clientX - rect.left) / rect.width) * 920;
    const svgY = ((evt.clientY - rect.top) / rect.height) * 400;
    const dx = svgX - UC_CX;
    const dy = UC_CY - svgY; // math y up
    let deg = radToDeg(Math.atan2(dy, dx));
    // Snap within 3 degrees to nearest 15-degree multiple
    const nearest15 = Math.round(deg / 15) * 15;
    if (Math.abs(deg - nearest15) < 3) deg = nearest15;
    if (deg < 0 && lab1State.deg > 180) deg += 360;
    lab1State.deg = Math.round(deg);
    angleSlider.value = String(lab1State.deg);
    drawLab1();
  }

  unitSvg.addEventListener('pointerdown', (e) => {
    const rect = unitSvg.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 920;
    if (svgX <= 360) {
      stopAngleAnim();
      draggingCircle = true;
      unitSvg.setPointerCapture(e.pointerId);
      updateAngleFromPointer(e);
    }
  });
  unitSvg.addEventListener('pointermove', (e) => {
    if (!draggingCircle) return;
    updateAngleFromPointer(e);
  });
  unitSvg.addEventListener('pointerup', () => { draggingCircle = false; });
  unitSvg.addEventListener('pointercancel', () => { draggingCircle = false; });

  function getCssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function drawLab1() {
    const deg = lab1State.deg;
    const rad = degToRad(deg);
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    const t = Math.abs(c) < 1e-9 ? null : s / c;
    const csc = Math.abs(s) < 1e-9 ? null : 1 / s;
    const sec = Math.abs(c) < 1e-9 ? null : 1 / c;
    const cot = Math.abs(s) < 1e-9 ? null : c / s;

    const colGrid = getCssVar('--svg-grid');
    const colAxis = getCssVar('--svg-axis');
    const colText = getCssVar('--svg-text');
    const colCircle = getCssVar('--svg-circle');
    const colSin = getCssVar('--sin-color');
    const colCos = getCssVar('--cos-color');
    const colTan = getCssVar('--tan-color');
    const colViolet = getCssVar('--violet');
    const colAmber = getCssVar('--amber');

    // Point on Unit Circle
    const px = UC_CX + UC_R * c;
    const py = UC_CY - UC_R * s;

    // Wave plot region
    const WX0 = 385, WX1 = 895, W_W = WX1 - WX0;
    const WY_MID = 200;
    const WY_SCALE = 84; // matches UC_R so P -> sin(theta) projection is strictly horizontal
    const X_MIN = -2 * Math.PI, X_MAX = 2 * Math.PI;
    const mapX = (x) => WX0 + ((x - X_MIN) / (X_MAX - X_MIN)) * W_W;
    const mapY = (y) => WY_MID - y * WY_SCALE;

    let html = '';

    // Divider between Unit Circle and Wave
    html += `<line x1="355" y1="16" x2="355" y2="384" stroke="${colGrid}" stroke-width="1.5" stroke-dasharray="5,5" />`;

    // --- UNIT CIRCLE ---
    // Quadrant labels
    html += `<text x="${UC_CX + 62}" y="${UC_CY - 78}" fill="${colAxis}" font-size="11" font-weight="700" opacity="0.72">Q1 (A)</text>`;
    html += `<text x="${UC_CX - 98}" y="${UC_CY - 78}" fill="${colAxis}" font-size="11" font-weight="700" opacity="0.72">Q2 (S)</text>`;
    html += `<text x="${UC_CX - 98}" y="${UC_CY + 88}" fill="${colAxis}" font-size="11" font-weight="700" opacity="0.72">Q3 (T)</text>`;
    html += `<text x="${UC_CX + 62}" y="${UC_CY + 88}" fill="${colAxis}" font-size="11" font-weight="700" opacity="0.72">Q4 (C)</text>`;

    // Axes
    html += `<line x1="${UC_CX - UC_R - 26}" y1="${UC_CY}" x2="${UC_CX + UC_R + 26}" y2="${UC_CY}" stroke="${colAxis}" stroke-width="1.4" />`;
    html += `<line x1="${UC_CX}" y1="${UC_CY - UC_R - 26}" x2="${UC_CX}" y2="${UC_CY + UC_R + 26}" stroke="${colAxis}" stroke-width="1.4" />`;
    html += `<text x="${UC_CX + UC_R + 14}" y="${UC_CY - 8}" fill="${colText}" font-size="12" font-weight="700">1</text>`;
    html += `<text x="${UC_CX - UC_R - 24}" y="${UC_CY - 8}" fill="${colText}" font-size="12" font-weight="700">-1</text>`;
    html += `<text x="${UC_CX + 8}" y="${UC_CY - UC_R - 10}" fill="${colText}" font-size="12" font-weight="700">1</text>`;
    html += `<text x="${UC_CX + 8}" y="${UC_CY + UC_R + 18}" fill="${colText}" font-size="12" font-weight="700">-1</text>`;

    // Unit Circle stroke
    html += `<circle cx="${UC_CX}" cy="${UC_CY}" r="${UC_R}" fill="none" stroke="${colCircle}" stroke-width="2" />`;

    // Angle arc
    const arcR = 32;
    const clampedArcRad = Math.max(-2 * Math.PI + 0.001, Math.min(2 * Math.PI - 0.001, rad));
    if (Math.abs(clampedArcRad) > 0.02) {
      const ax1 = UC_CX + arcR;
      const ay1 = UC_CY;
      const ax2 = UC_CX + arcR * Math.cos(clampedArcRad);
      const ay2 = UC_CY - arcR * Math.sin(clampedArcRad);
      const largeArc = Math.abs(clampedArcRad) > Math.PI ? 1 : 0;
      const sweep = clampedArcRad > 0 ? 0 : 1;
      html += `<path d="M ${UC_CX} ${UC_CY} L ${ax1} ${ay1} A ${arcR} ${arcR} 0 ${largeArc} ${sweep} ${ax2} ${ay2} Z" fill="${colAmber}" fill-opacity="0.18" stroke="${colAmber}" stroke-width="2" />`;
    }

    // Right-angle marker at foot of perpendicular
    if (Math.abs(c) > 0.12 && Math.abs(s) > 0.12) {
      const sx = c > 0 ? -9 : 9;
      const sy = s > 0 ? -9 : 9;
      html += `<path d="M ${px + sx} ${UC_CY} L ${px + sx} ${UC_CY + sy} L ${px} ${UC_CY + sy}" fill="none" stroke="${colAxis}" stroke-width="1.2" />`;
    }

    // Cosine segment (blue horizontal)
    html += `<line x1="${UC_CX}" y1="${UC_CY}" x2="${px}" y2="${UC_CY}" stroke="${colCos}" stroke-width="4" stroke-linecap="round" />`;
    // Sine segment (red vertical)
    html += `<line x1="${px}" y1="${UC_CY}" x2="${px}" y2="${py}" stroke="${colSin}" stroke-width="4" stroke-linecap="round" />`;
    // Tangent segment if enabled and finite
    if (lab1State.showTan && t !== null && Math.abs(t) <= 2.4) {
      const tx = UC_CX + UC_R;
      const ty = UC_CY - UC_R * t;
      html += `<line x1="${tx}" y1="${UC_CY}" x2="${tx}" y2="${ty}" stroke="${colTan}" stroke-width="3.2" stroke-linecap="round" />`;
      html += `<line x1="${UC_CX}" y1="${UC_CY}" x2="${tx}" y2="${ty}" stroke="${colTan}" stroke-width="1.3" stroke-dasharray="4,3" />`;
    }
    // Radius OP
    html += `<line x1="${UC_CX}" y1="${UC_CY}" x2="${px}" y2="${py}" stroke="${colText}" stroke-width="2.2" />`;

    // Draggable point P
    html += `<circle cx="${px}" cy="${py}" r="11" fill="${colCos}" fill-opacity="0.22" />`;
    html += `<circle cx="${px}" cy="${py}" r="6.5" fill="${colCos}" stroke="#FFFFFF" stroke-width="2.2" />`;
    html += `<text x="${UC_CX - 150}" y="26" fill="${colText}" font-size="13" font-weight="700">วงกลมหนึ่งหน่วย (r = 1)</text>`;

    // --- WAVE GRAPH ---
    html += `<text x="${WX0 + 6}" y="26" fill="${colText}" font-size="13" font-weight="700">กราฟคลื่นตรีโกณมิติบนช่วง [-2π, 2π]</text>`;

    // Vertical grid at multiples of pi/2
    const piTicks = [
      { x: -2 * Math.PI, lbl: '-2π' },
      { x: -1.5 * Math.PI, lbl: '-3π/2' },
      { x: -Math.PI, lbl: '-π' },
      { x: -0.5 * Math.PI, lbl: '-π/2' },
      { x: 0, lbl: '0' },
      { x: 0.5 * Math.PI, lbl: 'π/2' },
      { x: Math.PI, lbl: 'π' },
      { x: 1.5 * Math.PI, lbl: '3π/2' },
      { x: 2 * Math.PI, lbl: '2π' }
    ];
    piTicks.forEach((tk) => {
      const gx = mapX(tk.x);
      const isZero = tk.x === 0;
      html += `<line x1="${gx}" y1="36" x2="${gx}" y2="365" stroke="${isZero ? colAxis : colGrid}" stroke-width="${isZero ? 1.5 : 1}" />`;
      html += `<text x="${gx}" y="383" text-anchor="middle" fill="${colText}" font-size="11" font-weight="600">${tk.lbl}</text>`;
    });

    // Horizontal grid at -2, -1, 0, 1, 2
    [-2, -1, 0, 1, 2].forEach((yv) => {
      const gy = mapY(yv);
      const isZero = yv === 0;
      html += `<line x1="${WX0}" y1="${gy}" x2="${WX1}" y2="${gy}" stroke="${isZero ? colAxis : colGrid}" stroke-width="${isZero ? 1.5 : 1}" />`;
      if (yv !== 0) {
        html += `<text x="${WX0 - 8}" y="${gy + 4}" text-anchor="end" fill="${colAxis}" font-size="11" font-weight="600">${yv}</text>`;
      }
    });

    // Helper to build polyline path
    function buildCurvePath(fn, clipY) {
      let d = '';
      let penDown = false;
      const steps = 260;
      for (let i = 0; i <= steps; i++) {
        const xv = X_MIN + (i / steps) * (X_MAX - X_MIN);
        const yv = fn(xv);
        if (!Number.isFinite(yv) || Math.abs(yv) > clipY) {
          penDown = false;
          continue;
        }
        const sx = mapX(xv).toFixed(1);
        const sy = mapY(yv).toFixed(1);
        d += (penDown ? ' L ' : ' M ') + sx + ' ' + sy;
        penDown = true;
      }
      return d;
    }

    // Standard curves
    if (lab1State.showSin) {
      html += `<path d="${buildCurvePath(Math.sin, 2.5)}" fill="none" stroke="${colSin}" stroke-width="2.5" opacity="${lab1State.showTransform ? 0.35 : 0.95}" />`;
    }
    if (lab1State.showCos) {
      html += `<path d="${buildCurvePath(Math.cos, 2.5)}" fill="none" stroke="${colCos}" stroke-width="2.5" opacity="${lab1State.showTransform ? 0.3 : 0.9}" />`;
    }
    if (lab1State.showTan) {
      html += `<path d="${buildCurvePath(Math.tan, 2.45)}" fill="none" stroke="${colTan}" stroke-width="2" opacity="0.85" />`;
    }

    // Transformed wave y = A sin(Bx + C) + D
    if (lab1State.showTransform) {
      const A = lab1State.A, B = lab1State.B, C = lab1State.C_quarters * (Math.PI / 4), D = lab1State.D;
      const dMid = mapY(D);
      html += `<line x1="${WX0}" y1="${dMid}" x2="${WX1}" y2="${dMid}" stroke="${colViolet}" stroke-width="1.2" stroke-dasharray="4,4" opacity="0.7" />`;
      html += `<path d="${buildCurvePath((x) => A * Math.sin(B * x + C) + D, 2.6)}" fill="none" stroke="${colViolet}" stroke-width="3.2" />`;
    }

    // Live sync vertical line at current theta
    const wxNow = mapX(rad);
    html += `<line x1="${wxNow}" y1="36" x2="${wxNow}" y2="365" stroke="${colAmber}" stroke-width="1.6" stroke-dasharray="4,4" />`;

    // Sync dashed projection from unit circle P to wave sin(theta) (mapped to same y when scale matches, or visual connector)
    if (lab1State.showSin) {
      const wySin = mapY(s);
      html += `<line x1="${px}" y1="${py}" x2="${wxNow}" y2="${wySin}" stroke="${colSin}" stroke-width="1.3" stroke-dasharray="5,4" opacity="0.65" />`;
      html += `<circle cx="${wxNow}" cy="${wySin}" r="6" fill="${colSin}" stroke="#FFFFFF" stroke-width="2" />`;
    }
    if (lab1State.showCos) {
      const wyCos = mapY(c);
      html += `<circle cx="${wxNow}" cy="${wyCos}" r="5.5" fill="${colCos}" stroke="#FFFFFF" stroke-width="2" />`;
    }
    if (lab1State.showTransform) {
      const A = lab1State.A, B = lab1State.B, C = lab1State.C_quarters * (Math.PI / 4), D = lab1State.D;
      const yTr = A * Math.sin(B * rad + C) + D;
      if (Math.abs(yTr) <= 2.55) {
        html += `<circle cx="${wxNow}" cy="${mapY(yTr)}" r="6" fill="${colViolet}" stroke="#FFFFFF" stroke-width="2" />`;
      }
    }

    unitSvg.innerHTML = html;

    // --- UPDATE READOUTS ---
    const dRound = Math.round(deg);
    const n360 = norm360(dRound);
    document.getElementById('angle-slider-label').textContent = `${dRound}° (${formatRadPlain(dRound)} ≈ ${rad.toFixed(3)} rad)`;
    document.getElementById('lab1-angle-pill').textContent = `${dRound}°`;

    // Highlight active special angle pill
    specialWrap.querySelectorAll('.pill-btn').forEach((b) => {
      b.classList.toggle('active', parseInt(b.getAttribute('data-deg'), 10) === dRound);
    });

    // Quadrant badge
    let qText = 'บนแกนพิกัด';
    if (n360 > 0 && n360 < 90) qText = 'จตุภาคที่ 1 (All +)';
    else if (n360 > 90 && n360 < 180) qText = 'จตุภาคที่ 2 (Sin +)';
    else if (n360 > 180 && n360 < 270) qText = 'จตุภาคที่ 3 (Tan +)';
    else if (n360 > 270 && n360 < 360) qText = 'จตุภาคที่ 4 (Cos +)';
    document.getElementById('lab1-quad-badge').textContent = qText;

    const isExact = Object.prototype.hasOwnProperty.call(EXACT_SIN, n360);
    const sinTex = isExact ? EXACT_SIN[n360] : s.toFixed(3);
    const cosTex = isExact ? EXACT_COS[n360] : c.toFixed(3);
    const tanTex = isExact ? EXACT_TAN[n360] : (t === null ? '\\text{ไม่นิยาม}' : t.toFixed(3));
    const cscTex = isExact ? EXACT_CSC[n360] : (csc === null ? '\\text{ไม่นิยาม}' : csc.toFixed(3));
    const secTex = isExact ? EXACT_SEC[n360] : (sec === null ? '\\text{ไม่นิยาม}' : sec.toFixed(3));
    const cotTex = isExact ? EXACT_COT[n360] : (cot === null ? '\\text{ไม่นิยาม}' : cot.toFixed(3));

    renderLatex(document.getElementById('lab1-coord-readout'), `\\theta = ${formatRadExact(dRound)} \\implies P(\\cos\\theta, \\sin\\theta) = \\left(${cosTex},\\; ${sinTex}\\right)`);
    renderLatex(document.getElementById('val-sin-exact'), sinTex);
    renderLatex(document.getElementById('val-cos-exact'), cosTex);
    renderLatex(document.getElementById('val-tan-exact'), tanTex);
    renderLatex(document.getElementById('val-csc-exact'), cscTex);
    renderLatex(document.getElementById('val-sec-exact'), secTex);
    renderLatex(document.getElementById('val-cot-exact'), cotTex);

    document.getElementById('val-sin-dec').textContent = s.toFixed(4);
    document.getElementById('val-cos-dec').textContent = c.toFixed(4);
    document.getElementById('val-tan-dec').textContent = t === null ? 'undefined' : t.toFixed(4);
    document.getElementById('val-csc-dec').textContent = csc === null ? 'undefined' : csc.toFixed(4);
    document.getElementById('val-sec-dec').textContent = sec === null ? 'undefined' : sec.toFixed(4);
    document.getElementById('val-cot-dec').textContent = cot === null ? 'undefined' : cot.toFixed(4);

    // Update Wave Transform labels
    const A = lab1State.A, B = lab1State.B, cq = lab1State.C_quarters, D = lab1State.D;
    document.getElementById('wave-a-val').textContent = A.toFixed(2);
    document.getElementById('wave-b-val').textContent = B.toFixed(1);
    document.getElementById('wave-d-val').textContent = D.toFixed(2);

    function fmtC(q) {
      if (q === 0) return '';
      const sign = q > 0 ? ' + ' : ' - ';
      const aq = Math.abs(q);
      const g = gcd(aq, 4);
      const n = aq / g, d = 4 / g;
      if (d === 1) return sign + (n === 1 ? '\\pi' : n + '\\pi');
      return sign + '\\frac{' + (n === 1 ? '' : n) + '\\pi}{' + d + '}';
    }
    document.getElementById('wave-c-val').textContent = cq === 0 ? '0' : (cq > 0 ? '+' : '-') + Math.abs(cq) + 'π/4';

    const aStr = A === 1 ? '' : A === -1 ? '-' : String(A);
    const bStr = B === 1 ? '' : String(B);
    const dStr = D === 0 ? '' : (D > 0 ? ' + ' + D : ' - ' + Math.abs(D));
    const eqTex = `y = ${aStr}\\sin\\left(${bStr}x${fmtC(cq)}\\right)${dStr}`;
    renderLatex(document.getElementById('wave-eq-box'), eqTex);

    document.getElementById('wave-amp-out').textContent = Math.abs(A).toFixed(2).replace(/\.00$/, '');
    // Period 2pi / B
    const bInt = Math.round(B * 2); // B = bInt / 2 -> 2pi/B = 4pi / bInt
    const gp = gcd(4, bInt);
    const pNum = 4 / gp, pDen = bInt / gp;
    const pTex = pDen === 1 ? (pNum === 1 ? '\\pi' : pNum + '\\pi') : `\\frac{${pNum === 1 ? '' : pNum}\\pi}{${pDen}}`;
    renderLatex(document.getElementById('wave-period-out'), pTex);

    const rMin = (D - Math.abs(A)).toFixed(2).replace(/\.00$/, '');
    const rMax = (D + Math.abs(A)).toFixed(2).replace(/\.00$/, '');
    document.getElementById('wave-range-out').textContent = `[${rMin}, ${rMax}]`;
  }

  /* ================= LAB 2: INVERSE TRIG & IDENTITIES ================= */
  const invState = { fn: 'asin', x: 0.5 };
  const invSlider = document.getElementById('inv-x-slider');
  const invPresetsWrap = document.getElementById('inv-preset-pills');

  const INV_PRESETS = {
    asin: [
      { lbl: '-1', val: -1, tex: '-1', outTex: '-\\frac{\\pi}{2}' },
      { lbl: '-√3/2', val: -Math.sqrt(3) / 2, tex: '-\\frac{\\sqrt{3}}{2}', outTex: '-\\frac{\\pi}{3}' },
      { lbl: '-√2/2', val: -Math.SQRT1_2, tex: '-\\frac{\\sqrt{2}}{2}', outTex: '-\\frac{\\pi}{4}' },
      { lbl: '-1/2', val: -0.5, tex: '-\\frac{1}{2}', outTex: '-\\frac{\\pi}{6}' },
      { lbl: '0', val: 0, tex: '0', outTex: '0' },
      { lbl: '1/2', val: 0.5, tex: '\\frac{1}{2}', outTex: '\\frac{\\pi}{6}' },
      { lbl: '√2/2', val: Math.SQRT1_2, tex: '\\frac{\\sqrt{2}}{2}', outTex: '\\frac{\\pi}{4}' },
      { lbl: '√3/2', val: Math.sqrt(3) / 2, tex: '\\frac{\\sqrt{3}}{2}', outTex: '\\frac{\\pi}{3}' },
      { lbl: '1', val: 1, tex: '1', outTex: '\\frac{\\pi}{2}' }
    ],
    acos: [
      { lbl: '-1', val: -1, tex: '-1', outTex: '\\pi' },
      { lbl: '-√3/2', val: -Math.sqrt(3) / 2, tex: '-\\frac{\\sqrt{3}}{2}', outTex: '\\frac{5\\pi}{6}' },
      { lbl: '-√2/2', val: -Math.SQRT1_2, tex: '-\\frac{\\sqrt{2}}{2}', outTex: '\\frac{3\\pi}{4}' },
      { lbl: '-1/2', val: -0.5, tex: '-\\frac{1}{2}', outTex: '\\frac{2\\pi}{3}' },
      { lbl: '0', val: 0, tex: '0', outTex: '\\frac{\\pi}{2}' },
      { lbl: '1/2', val: 0.5, tex: '\\frac{1}{2}', outTex: '\\frac{\\pi}{3}' },
      { lbl: '√2/2', val: Math.SQRT1_2, tex: '\\frac{\\sqrt{2}}{2}', outTex: '\\frac{\\pi}{4}' },
      { lbl: '√3/2', val: Math.sqrt(3) / 2, tex: '\\frac{\\sqrt{3}}{2}', outTex: '\\frac{\\pi}{6}' },
      { lbl: '1', val: 1, tex: '1', outTex: '0' }
    ],
    atan: [
      { lbl: '-√3', val: -Math.sqrt(3), tex: '-\\sqrt{3}', outTex: '-\\frac{\\pi}{3}' },
      { lbl: '-1', val: -1, tex: '-1', outTex: '-\\frac{\\pi}{4}' },
      { lbl: '-√3/3', val: -Math.sqrt(3) / 3, tex: '-\\frac{\\sqrt{3}}{3}', outTex: '-\\frac{\\pi}{6}' },
      { lbl: '0', val: 0, tex: '0', outTex: '0' },
      { lbl: '√3/3', val: Math.sqrt(3) / 3, tex: '\\frac{\\sqrt{3}}{3}', outTex: '\\frac{\\pi}{6}' },
      { lbl: '1', val: 1, tex: '1', outTex: '\\frac{\\pi}{4}' },
      { lbl: '√3', val: Math.sqrt(3), tex: '\\sqrt{3}', outTex: '\\frac{\\pi}{3}' }
    ]
  };

  function buildInvPresets() {
    invPresetsWrap.innerHTML = '';
    INV_PRESETS[invState.fn].forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill-btn';
      b.textContent = p.lbl;
      b.addEventListener('click', () => {
        invState.x = p.val;
        invSlider.value = String(p.val);
        drawLab2Inv();
      });
      invPresetsWrap.appendChild(b);
    });
  }

  document.querySelectorAll('#inv-fn-pills .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#inv-fn-pills .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      invState.fn = btn.getAttribute('data-inv');
      if (invState.fn === 'atan') {
        invSlider.min = '-4'; invSlider.max = '4'; invSlider.step = '0.02';
        invState.x = 1;
      } else {
        invSlider.min = '-1'; invSlider.max = '1'; invSlider.step = '0.01';
        invState.x = 0.5;
      }
      invSlider.value = String(invState.x);
      buildInvPresets();
      drawLab2Inv();
    });
  });

  invSlider.addEventListener('input', () => {
    invState.x = parseFloat(invSlider.value);
    drawLab2Inv();
  });

  function drawLab2Inv() {
    const svg = document.getElementById('inv-svg');
    const colGrid = getCssVar('--svg-grid');
    const colAxis = getCssVar('--svg-axis');
    const colText = getCssVar('--svg-text');
    const colPrimary = getCssVar('--primary');
    const colSin = getCssVar('--sin-color');
    const colTan = getCssVar('--tan-color');

    const fn = invState.fn;
    const xVal = invState.x;
    let yVal = 0;
    let xMin = -1.4, xMax = 1.4, yMin = -Math.PI * 0.75, yMax = Math.PI * 1.15;
    let bandMin = -Math.PI / 2, bandMax = Math.PI / 2;
    let fnName = '\\arcsin';

    if (fn === 'asin') {
      yVal = Math.asin(Math.max(-1, Math.min(1, xVal)));
      bandMin = -Math.PI / 2; bandMax = Math.PI / 2;
      fnName = '\\arcsin';
      document.getElementById('inv-domain-range').innerHTML =
        'โดเมน $[-1, 1]$ · <strong>เรนจ์ถูกจำกัดในช่วง $\\left[-\\frac{\\pi}{2}, \\frac{\\pi}{2}\\right]$</strong> (แถบสีไฮไลต์)';
    } else if (fn === 'acos') {
      yVal = Math.acos(Math.max(-1, Math.min(1, xVal)));
      bandMin = 0; bandMax = Math.PI;
      fnName = '\\arccos';
      document.getElementById('inv-domain-range').innerHTML =
        'โดเมน $[-1, 1]$ · <strong>เรนจ์ถูกจำกัดในช่วง $[0, \\pi]$</strong> (แถบสีไฮไลต์)';
    } else {
      yVal = Math.atan(xVal);
      xMin = -4.5; xMax = 4.5;
      bandMin = -Math.PI / 2; bandMax = Math.PI / 2;
      fnName = '\\arctan';
      document.getElementById('inv-domain-range').innerHTML =
        'โดเมน $(-\\infty, \\infty)$ · <strong>เรนจ์ถูกจำกัดในช่วง $\\left(-\\frac{\\pi}{2}, \\frac{\\pi}{2}\\right)$</strong> พร้อมเส้นกำกับแนวนอน $y=\\pm\\frac{\\pi}{2}$';
    }
    renderMathIn(document.getElementById('inv-domain-range'));

    const L = 58, R = 536, T = 24, B = 286;
    const mapX = (x) => L + ((x - xMin) / (xMax - xMin)) * (R - L);
    const mapY = (y) => B - ((y - yMin) / (yMax - yMin)) * (B - T);

    let html = '';
    // Restricted range highlight band
    const byTop = mapY(bandMax);
    const byBot = mapY(bandMin);
    html += `<rect x="${L}" y="${byTop}" width="${R - L}" height="${byBot - byTop}" fill="${colPrimary}" fill-opacity="0.11" />`;

    // Horizontal ticks for y
    const yTicks = [
      { y: -Math.PI / 2, lbl: '-π/2' },
      { y: 0, lbl: '0' },
      { y: Math.PI / 2, lbl: 'π/2' },
      { y: Math.PI, lbl: 'π' }
    ];
    yTicks.forEach((tk) => {
      const gy = mapY(tk.y);
      const isZero = tk.y === 0;
      const isAsym = fn === 'atan' && Math.abs(Math.abs(tk.y) - Math.PI / 2) < 0.01;
      html += `<line x1="${L}" y1="${gy}" x2="${R}" y2="${gy}" stroke="${isAsym ? colSin : isZero ? colAxis : colGrid}" stroke-width="${isZero ? 1.5 : 1.1}" ${isAsym ? 'stroke-dasharray="6,4"' : ''} />`;
      html += `<text x="${L - 8}" y="${gy + 4}" text-anchor="end" fill="${colText}" font-size="11.5" font-weight="600">${tk.lbl}</text>`;
    });

    // Vertical ticks for x
    const xTicks = fn === 'atan' ? [-4, -2, -1, 0, 1, 2, 4] : [-1, -0.5, 0, 0.5, 1];
    xTicks.forEach((xv) => {
      const gx = mapX(xv);
      const isZero = xv === 0;
      html += `<line x1="${gx}" y1="${T}" x2="${gx}" y2="${B}" stroke="${isZero ? colAxis : colGrid}" stroke-width="${isZero ? 1.5 : 1}" />`;
      html += `<text x="${gx}" y="${B + 18}" text-anchor="middle" fill="${colText}" font-size="11.5" font-weight="600">${xv}</text>`;
    });

    // Curve path
    let d = '';
    const steps = 160;
    const cMin = fn === 'atan' ? -4.4 : -1;
    const cMax = fn === 'atan' ? 4.4 : 1;
    for (let i = 0; i <= steps; i++) {
      const xv = cMin + (i / steps) * (cMax - cMin);
      const yv = fn === 'asin' ? Math.asin(xv) : fn === 'acos' ? Math.acos(xv) : Math.atan(xv);
      d += (i === 0 ? 'M ' : ' L ') + mapX(xv).toFixed(1) + ' ' + mapY(yv).toFixed(1);
    }
    html += `<path d="${d}" fill="none" stroke="${colPrimary}" stroke-width="3.2" />`;

    // Active point & guide lines
    const px = mapX(xVal), py = mapY(yVal);
    html += `<line x1="${px}" y1="${mapY(0)}" x2="${px}" y2="${py}" stroke="${colTan}" stroke-width="1.5" stroke-dasharray="4,4" />`;
    html += `<line x1="${mapX(0)}" y1="${py}" x2="${px}" y2="${py}" stroke="${colTan}" stroke-width="1.5" stroke-dasharray="4,4" />`;
    html += `<circle cx="${px}" cy="${py}" r="6.5" fill="${colSin}" stroke="#FFFFFF" stroke-width="2.2" />`;

    svg.innerHTML = html;

    // Readout
    document.getElementById('inv-x-label').textContent = xVal.toFixed(3);
    const matched = INV_PRESETS[fn].find((p) => Math.abs(p.val - xVal) < 0.008);
    const degOut = radToDeg(yVal).toFixed(1).replace(/\.0$/, '');
    let resTex = '';
    if (matched) {
      resTex = `${fnName}\\left(${matched.tex}\\right) = ${matched.outTex}\\;\\text{rad} = ${degOut}^\\circ`;
    } else {
      resTex = `${fnName}(${xVal.toFixed(2)}) \\approx ${yVal.toFixed(4)}\\;\\text{rad} \\approx ${degOut}^\\circ`;
    }
    renderLatex(document.getElementById('inv-result-box'), resTex);
  }

  // --- Part B: Identity Verifier ---
  const idState = { type: 'sin_add', A: 45, B: 30 };
  const idASlider = document.getElementById('id-a-slider');
  const idBSlider = document.getElementById('id-b-slider');

  const ID_PRESET_ANGLES = [15, 30, 45, 60, 90, 120, 135];
  ['a', 'b'].forEach((which) => {
    const wrap = document.getElementById('id-' + which + '-presets');
    ID_PRESET_ANGLES.forEach((deg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill-btn';
      b.textContent = deg + '°';
      b.addEventListener('click', () => {
        if (which === 'a') { idState.A = deg; idASlider.value = String(deg); }
        else { idState.B = deg; idBSlider.value = String(deg); }
        updateIdentityLab();
      });
      wrap.appendChild(b);
    });
  });

  document.querySelectorAll('#id-formula-pills .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#id-formula-pills .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      idState.type = btn.getAttribute('data-id');
      updateIdentityLab();
    });
  });

  idASlider.addEventListener('input', () => { idState.A = parseFloat(idASlider.value); updateIdentityLab(); });
  idBSlider.addEventListener('input', () => { idState.B = parseFloat(idBSlider.value); updateIdentityLab(); });

  function updateIdentityLab() {
    const A = idState.A, B = idState.B;
    const rA = degToRad(A), rB = degToRad(B);
    const sA = Math.sin(rA), cA = Math.cos(rA);
    const sB = Math.sin(rB), cB = Math.cos(rB);
    const isDouble = idState.type === 'sin_2a' || idState.type === 'cos_2a';

    document.getElementById('id-a-label').textContent = `${A}°`;
    document.getElementById('id-b-label').textContent = `${B}°`;
    document.getElementById('id-b-wrap').style.display = isDouble ? 'none' : 'flex';

    let formulaTex = '', lhsTex = '', rhsTex = '', lhs = 0, rhs = 0;
    const extraBox = document.getElementById('id-extra-cos2a');
    extraBox.style.display = 'none';

    if (idState.type === 'sin_add') {
      formulaTex = '\\sin(A+B) = \\sin A\\cos B + \\cos A\\sin B';
      lhs = Math.sin(rA + rB);
      rhs = sA * cB + cA * sB;
      lhsTex = `\\sin(${A}^\\circ + ${B}^\\circ) = \\sin(${A + B}^\\circ)`;
      rhsTex = `(${sA.toFixed(3)})(${cB.toFixed(3)}) + (${cA.toFixed(3)})(${sB.toFixed(3)})`;
    } else if (idState.type === 'sin_sub') {
      formulaTex = '\\sin(A-B) = \\sin A\\cos B - \\cos A\\sin B';
      lhs = Math.sin(rA - rB);
      rhs = sA * cB - cA * sB;
      lhsTex = `\\sin(${A}^\\circ - ${B}^\\circ) = \\sin(${A - B}^\\circ)`;
      rhsTex = `(${sA.toFixed(3)})(${cB.toFixed(3)}) - (${cA.toFixed(3)})(${sB.toFixed(3)})`;
    } else if (idState.type === 'cos_add') {
      formulaTex = '\\cos(A+B) = \\cos A\\cos B - \\sin A\\sin B';
      lhs = Math.cos(rA + rB);
      rhs = cA * cB - sA * sB;
      lhsTex = `\\cos(${A}^\\circ + ${B}^\\circ) = \\cos(${A + B}^\\circ)`;
      rhsTex = `(${cA.toFixed(3)})(${cB.toFixed(3)}) - (${sA.toFixed(3)})(${sB.toFixed(3)})`;
    } else if (idState.type === 'cos_sub') {
      formulaTex = '\\cos(A-B) = \\cos A\\cos B + \\sin A\\sin B';
      lhs = Math.cos(rA - rB);
      rhs = cA * cB + sA * sB;
      lhsTex = `\\cos(${A}^\\circ - ${B}^\\circ) = \\cos(${A - B}^\\circ)`;
      rhsTex = `(${cA.toFixed(3)})(${cB.toFixed(3)}) + (${sA.toFixed(3)})(${sB.toFixed(3)})`;
    } else if (idState.type === 'sin_2a') {
      formulaTex = '\\sin 2A = 2\\sin A\\cos A';
      lhs = Math.sin(2 * rA);
      rhs = 2 * sA * cA;
      lhsTex = `\\sin(2 \\times ${A}^\\circ) = \\sin(${2 * A}^\\circ)`;
      rhsTex = `2(${sA.toFixed(3)})(${cA.toFixed(3)})`;
    } else {
      formulaTex = '\\cos 2A = \\cos^2 A - \\sin^2 A = 2\\cos^2 A - 1 = 1 - 2\\sin^2 A';
      lhs = Math.cos(2 * rA);
      rhs = cA * cA - sA * sA;
      lhsTex = `\\cos(2 \\times ${A}^\\circ) = \\cos(${2 * A}^\\circ)`;
      rhsTex = `(${cA.toFixed(3)})^2 - (${sA.toFixed(3)})^2`;
      const alt1 = 2 * cA * cA - 1;
      const alt2 = 1 - 2 * sA * sA;
      extraBox.style.display = 'block';
      extraBox.innerHTML = `รูปเทียบเท่าอื่นของ $\\cos 2A$: &nbsp; $2\\cos^2 A - 1 = ${alt1.toFixed(6)}$ &nbsp;|&nbsp; $1 - 2\\sin^2 A = ${alt2.toFixed(6)}$`;
      renderMathIn(extraBox);
    }

    renderLatex(document.getElementById('id-formula-display'), formulaTex);
    renderLatex(document.getElementById('id-lhs-expr'), lhsTex);
    renderLatex(document.getElementById('id-rhs-expr'), rhsTex);
    document.getElementById('id-lhs-val').textContent = lhs.toFixed(6);
    document.getElementById('id-rhs-val').textContent = rhs.toFixed(6);
    document.getElementById('id-diff-badge').textContent = `${Math.abs(lhs - rhs).toFixed(6)} ✓ เท่ากันทุกประการ`;
  }

  /* ================= LAB 3: LAW OF SINES & COSINES ================= */
  const triState = lessonExamples.triState();

  document.querySelectorAll('#tri-mode-pills .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#tri-mode-pills .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      triState.mode = btn.getAttribute('data-trimode');
      document.getElementById('tri-controls-sss').style.display = triState.mode === 'sss' ? 'block' : 'none';
      document.getElementById('tri-controls-sas').style.display = triState.mode === 'sas' ? 'block' : 'none';
      document.getElementById('tri-controls-asa').style.display = triState.mode === 'asa' ? 'block' : 'none';
      drawLab3();
    });
  });

  document.getElementById('btn-tri-preset-right').addEventListener('click', () => {
    triState.mode = 'sss';
    document.querySelectorAll('#tri-mode-pills .pill-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-trimode') === 'sss');
    });
    document.getElementById('tri-controls-sss').style.display = 'block';
    document.getElementById('tri-controls-sas').style.display = 'none';
    document.getElementById('tri-controls-asa').style.display = 'none';
    triState.sss = { a: 6, b: 8, c: 10 };
    document.getElementById('tri-sss-a').value = '6';
    document.getElementById('tri-sss-b').value = '8';
    document.getElementById('tri-sss-c').value = '10';
    drawLab3();
  });

  ['tri-sss-a', 'tri-sss-b', 'tri-sss-c'].forEach((id) => {
    document.getElementById(id).addEventListener('input', (e) => {
      triState.sss[id.slice(-1)] = parseFloat(e.target.value);
      drawLab3();
    });
  });
  ['tri-sas-a', 'tri-sas-b', 'tri-sas-C'].forEach((id) => {
    document.getElementById(id).addEventListener('input', (e) => {
      triState.sas[id.slice(-1)] = parseFloat(e.target.value);
      drawLab3();
    });
  });
  ['tri-asa-A', 'tri-asa-B', 'tri-asa-c'].forEach((id) => {
    document.getElementById(id).addEventListener('input', (e) => {
      triState.asa[id.slice(-1)] = parseFloat(e.target.value);
      drawLab3();
    });
  });

  function solveTriangle() {
    let a, b, c, A, B, C;
    if (triState.mode === 'sss') {
      a = triState.sss.a; b = triState.sss.b; c = triState.sss.c;
      if (a + b <= c + 0.05 || a + c <= b + 0.05 || b + c <= a + 0.05) {
        return { valid: false, reason: 'ความยาวด้านทั้งสามไม่เป็นไปตามอสมการสามเหลี่ยม (ผลบวกสองด้านต้องมากกว่าด้านที่สาม)' };
      }
      A = radToDeg(Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)))));
      B = radToDeg(Math.acos(Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)))));
      C = 180 - A - B;
    } else if (triState.mode === 'sas') {
      a = triState.sas.a; b = triState.sas.b; C = triState.sas.C;
      c = Math.sqrt(Math.max(1e-6, a * a + b * b - 2 * a * b * Math.cos(degToRad(C))));
      A = radToDeg(Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)))));
      B = 180 - A - C;
    } else {
      A = triState.asa.A; B = triState.asa.B; c = triState.asa.c;
      if (A + B >= 175) {
        return { valid: false, reason: 'ผลรวมมุม A + B ต้องน้อยกว่า 180° เพื่อสร้างรูปสามเหลี่ยมได้' };
      }
      C = 180 - A - B;
      const k = c / Math.sin(degToRad(C));
      a = k * Math.sin(degToRad(A));
      b = k * Math.sin(degToRad(B));
    }
    return { valid: true, a, b, c, A, B, C };
  }

  function drawLab3() {
    // Sync slider labels
    document.getElementById('tri-sss-a-val').textContent = triState.sss.a.toFixed(1);
    document.getElementById('tri-sss-b-val').textContent = triState.sss.b.toFixed(1);
    document.getElementById('tri-sss-c-val').textContent = triState.sss.c.toFixed(1);
    document.getElementById('tri-sas-a-val').textContent = triState.sas.a.toFixed(1);
    document.getElementById('tri-sas-b-val').textContent = triState.sas.b.toFixed(1);
    document.getElementById('tri-sas-C-val').textContent = triState.sas.C + '°';
    document.getElementById('tri-asa-A-val').textContent = triState.asa.A + '°';
    document.getElementById('tri-asa-B-val').textContent = triState.asa.B + '°';
    document.getElementById('tri-asa-c-val').textContent = triState.asa.c.toFixed(1);

    const sol = solveTriangle();
    const warnEl = document.getElementById('tri-warning');
    const svg = document.getElementById('tri-svg');

    if (!sol.valid) {
      warnEl.textContent = sol.reason;
      warnEl.style.display = 'block';
      svg.innerHTML = `<text x="300" y="190" text-anchor="middle" fill="${getCssVar('--sin-color')}" font-size="16" font-weight="700">ไม่สามารถสร้างสามเหลี่ยมได้ — กรุณาปรับค่าด้านหรือมุม</text>`;
      return;
    }
    warnEl.style.display = 'none';

    const { a, b, c, A, B, C } = sol;
    const maxAngle = Math.max(A, B, C);
    const typeEl = document.getElementById('tri-type-badge');
    if (Math.abs(maxAngle - 90) < 0.25) typeEl.textContent = 'สามเหลี่ยมมุมฉาก';
    else if (maxAngle > 90) typeEl.textContent = 'สามเหลี่ยมมุมป้าน';
    else typeEl.textContent = 'สามเหลี่ยมมุมแหลม';

    // Compute coordinates with A at (0,0), B at (c,0), C at (b cos A, b sin A)
    const rawA = { x: 0, y: 0 };
    const rawB = { x: c, y: 0 };
    const rawC = { x: b * Math.cos(degToRad(A)), y: b * Math.sin(degToRad(A)) };

    const minX = Math.min(rawA.x, rawB.x, rawC.x);
    const maxX = Math.max(rawA.x, rawB.x, rawC.x);
    const minY = Math.min(rawA.y, rawB.y, rawC.y);
    const maxY = Math.max(rawA.y, rawB.y, rawC.y);
    const w = Math.max(0.1, maxX - minX);
    const h = Math.max(0.1, maxY - minY);
    const pad = 74;
    const scale = Math.min((600 - pad * 2) / w, (380 - pad * 2) / h);
    const offX = (600 - w * scale) / 2 - minX * scale;
    const offY = (380 + h * scale) / 2 + minY * scale;

    const ptA = { x: offX + rawA.x * scale, y: offY - rawA.y * scale };
    const ptB = { x: offX + rawB.x * scale, y: offY - rawB.y * scale };
    const ptC = { x: offX + rawC.x * scale, y: offY - rawC.y * scale };

    const colPrimary = getCssVar('--primary');
    const colSin = getCssVar('--sin-color');
    const colCos = getCssVar('--cos-color');
    const colTan = getCssVar('--tan-color');
    const colText = getCssVar('--svg-text');

    // Centroid for pushing labels outward
    const cx = (ptA.x + ptB.x + ptC.x) / 3;
    const cy = (ptA.y + ptB.y + ptC.y) / 3;
    function pushOut(p, dist) {
      const dx = p.x - cx, dy = p.y - cy;
      const len = Math.hypot(dx, dy) || 1;
      return { x: p.x + (dx / len) * dist, y: p.y + (dy / len) * dist };
    }
    function midPush(p1, p2, dist) {
      const m = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      return pushOut(m, dist);
    }

    const lA = pushOut(ptA, 26);
    const lB = pushOut(ptB, 26);
    const lC = pushOut(ptC, 24);
    const mSideA = midPush(ptB, ptC, 20);
    const mSideB = midPush(ptA, ptC, 20);
    const mSideC = midPush(ptA, ptB, 22);

    let html = '';
    html += `<polygon points="${ptA.x.toFixed(1)},${ptA.y.toFixed(1)} ${ptB.x.toFixed(1)},${ptB.y.toFixed(1)} ${ptC.x.toFixed(1)},${ptC.y.toFixed(1)}" fill="${colPrimary}" fill-opacity="0.10" stroke="none" />`;
    // Sides with distinct colors matching a, b, c
    html += `<line x1="${ptB.x}" y1="${ptB.y}" x2="${ptC.x}" y2="${ptC.y}" stroke="${colSin}" stroke-width="3.2" stroke-linecap="round" />`;
    html += `<line x1="${ptA.x}" y1="${ptA.y}" x2="${ptC.x}" y2="${ptC.y}" stroke="${colCos}" stroke-width="3.2" stroke-linecap="round" />`;
    html += `<line x1="${ptA.x}" y1="${ptA.y}" x2="${ptB.x}" y2="${ptB.y}" stroke="${colTan}" stroke-width="3.2" stroke-linecap="round" />`;

    // Vertices
    [
      { p: ptA, c: colSin },
      { p: ptB, c: colCos },
      { p: ptC, c: colTan }
    ].forEach((v) => {
      html += `<circle cx="${v.p.x}" cy="${v.p.y}" r="5.5" fill="${v.c}" stroke="#FFFFFF" stroke-width="2" />`;
    });

    // Labels
    html += `<text x="${lA.x}" y="${lA.y}" text-anchor="middle" fill="${colSin}" font-size="13.5" font-weight="700">A (${A.toFixed(1)}°)</text>`;
    html += `<text x="${lB.x}" y="${lB.y}" text-anchor="middle" fill="${colCos}" font-size="13.5" font-weight="700">B (${B.toFixed(1)}°)</text>`;
    html += `<text x="${lC.x}" y="${lC.y}" text-anchor="middle" fill="${colTan}" font-size="13.5" font-weight="700">C (${C.toFixed(1)}°)</text>`;

    html += `<text x="${mSideA.x}" y="${mSideA.y}" text-anchor="middle" fill="${colText}" font-size="13" font-weight="700">a = ${a.toFixed(2)}</text>`;
    html += `<text x="${mSideB.x}" y="${mSideB.y}" text-anchor="middle" fill="${colText}" font-size="13" font-weight="700">b = ${b.toFixed(2)}</text>`;
    html += `<text x="${mSideC.x}" y="${mSideC.y}" text-anchor="middle" fill="${colText}" font-size="13" font-weight="700">c = ${c.toFixed(2)}</text>`;

    svg.innerHTML = html;

    // Readouts
    document.getElementById('tri-out-a').textContent = `a = ${a.toFixed(2)}, A = ${A.toFixed(1)}°`;
    document.getElementById('tri-out-b').textContent = `b = ${b.toFixed(2)}, B = ${B.toFixed(1)}°`;
    document.getElementById('tri-out-c').textContent = `c = ${c.toFixed(2)}, C = ${C.toFixed(1)}°`;

    const ratio = Math.sin(degToRad(A)) / a;
    const area = 0.5 * a * b * Math.sin(degToRad(C));
    const cosCVal = Math.cos(degToRad(C));

    renderLatex(
      document.getElementById('tri-law-sines'),
      `\\frac{\\sin A}{a} = \\frac{\\sin B}{b} = \\frac{\\sin C}{c} = ${ratio.toFixed(4)}`,
      false
    );
    renderLatex(
      document.getElementById('tri-law-cosines'),
      `c^2 = a^2 + b^2 - 2ab\\cos C = ${a.toFixed(1)}^2 + ${b.toFixed(1)}^2 - 2(${a.toFixed(1)})(${b.toFixed(1)})(${cosCVal.toFixed(3)}) = ${(c * c).toFixed(2)}`,
      false
    );
    renderLatex(
      document.getElementById('tri-area-box'),
      `\\text{พื้นที่ } \\Delta = \\frac{1}{2}ab\\sin C = ${area.toFixed(2)}\\;\\text{ตร.หน่วย} \\quad|\\quad \\text{เส้นรอบรูป } = ${(a + b + c).toFixed(2)}`,
      false
    );
  }

  /* ================= MODE 2: CLASSROOM QUIZ ================= */
  // Keep the order stable while navigating a session. Track answers by their source index.
  function shuffled(values) {
    const out = values.slice();
    for (let k = out.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [out[k], out[j]] = [out[j], out[k]];
    }
    return out;
  }

  function prepareQuiz(bank) {
    const start = Math.floor(Math.random() * 4);
    const positions = shuffled(bank.map((_, i) => (start + i) % 4));
    return bank.map((q, i) => {
      const order = shuffled(q.choices.map((_, j) => j).filter(j => j !== q.ans));
      order.splice(positions[i], 0, q.ans);
      return { ...q, choices: order.map(j => q.choices[j]), ans: order.indexOf(q.ans) };
    });
  }

  const QUIZ_BANK = prepareQuiz(lessonExamples.QUIZ_BANK());
  const firstAttempts = new Set();
  const hints = {
    unit: 'หาจตุภาคและเครื่องหมายก่อน แล้วเทียบกับมุมอ้างอิง',
    wave: 'แยกตัวคูณหน้าฟังก์ชันออกจากตัวคูณของ x ระวังคาบของแทนเจนต์',
    inverse: 'ตรวจช่วงค่าหลักของฟังก์ชันผกผันก่อนเลือกมุม',
    equation: 'แยกตัวประกอบแล้วลองแทนค่าทุกคำตอบในช่วงที่กำหนด',
    triangle: 'จับคู่แต่ละด้านกับมุมตรงข้ามก่อนเลือกกฎไซน์หรือโคไซน์'
  };

  const quizState = {
    cat: 'all',
    filtered: QUIZ_BANK.slice(),
    idx: 0,
    revealed: false,
    picked: -1,
    projecting: false,
    correctCount: 0,
    totalAnswered: 0
  };

  const quizQEl = document.getElementById('quiz-question-text');
  const quizChoicesWrap = document.getElementById('quiz-choices-wrap');
  const quizSolBox = document.getElementById('quiz-solution-box');
  const btnReveal = document.getElementById('btn-quiz-reveal');

  function filterQuiz(cat) {
    quizState.cat = cat;
    quizState.filtered = cat === 'all' ? QUIZ_BANK.slice() : QUIZ_BANK.filter((q) => q.cat === cat);
    quizState.idx = 0;
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const item = quizState.filtered[quizState.idx];
    if (!item) return;
    quizState.revealed = false;
    quizState.picked = -1;

    document.getElementById('quiz-progress-badge').textContent = `ข้อ ${quizState.idx + 1} / ${quizState.filtered.length}`;
    document.getElementById('quiz-topic-tag').textContent = item.topic;
    document.getElementById('quiz-score-badge').textContent = `ตอบถูก ${quizState.correctCount} / ${quizState.totalAnswered}`;

    quizQEl.innerHTML = item.q;
    renderMathIn(quizQEl);

    quizChoicesWrap.innerHTML = '';
    const letters = ['ก', 'ข', 'ค', 'ง'];
    item.choices.forEach((ch, ci) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-letter">${letters[ci]}</span><span>${ch}</span>`;
      btn.addEventListener('click', () => {
        if (quizState.revealed) return;
        quizState.picked = ci;
        if (quizState.projecting) {
          quizChoicesWrap.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(ci === i)));
          return;
        }
        if (!firstAttempts.has(item)) {
          firstAttempts.add(item);
          quizState.totalAnswered++;
          if (ci === item.ans) quizState.correctCount++;
          document.getElementById('quiz-score-badge').textContent = `ตอบถูก ${quizState.correctCount} / ${quizState.totalAnswered}`;
        }
        if (ci === item.ans) setQuizReveal(true);
        else {
          btn.classList.add('wrong');
          document.getElementById('quiz-coach').textContent = 'ลองอีกครั้ง · ' + hints[item.cat];
        }
      });
      quizChoicesWrap.appendChild(btn);
    });
    renderMathIn(quizChoicesWrap);

    document.getElementById('quiz-answer-line').innerHTML = `คำตอบที่ถูกต้อง: ข้อ ${letters[item.ans]}. ${item.choices[item.ans]}`;
    document.getElementById('quiz-solution-steps').innerHTML = item.steps;
    renderMathIn(quizSolBox);
    setQuizReveal(false);
  }

  function setQuizReveal(show) {
    quizState.revealed = show;
    quizSolBox.classList.toggle('open', show);
    btnReveal.textContent = show ? '🙈 ซ่อนคำตอบ (Space)' : '👁️ เฉลยคำตอบ (Space)';
    const item = quizState.filtered[quizState.idx];
    quizSolBox.hidden = !show;
    btnReveal.setAttribute('aria-expanded', String(show));
    if (!show) quizState.picked = -1;
    else if (!quizState.projecting) firstAttempts.add(item);
    document.getElementById('quiz-coach').textContent = show ? 'เทียบวิธีคิดกับเหตุผลด้านล่าง' :
      quizState.projecting ? 'ให้ทั้งห้องโหวต แตะตัวเลือกแล้วกดเฉลยเมื่อพร้อม' : 'คิดคะแนนครั้งแรกของแต่ละข้อ · ลองแก้ได้โดยไม่เสียคะแนนเพิ่ม';
    quizChoicesWrap.querySelectorAll('.choice-btn').forEach((b, bi) => {
      b.classList.toggle('correct', show && bi === item.ans);
      b.classList.toggle('wrong', show && bi === quizState.picked && bi !== item.ans);
      b.removeAttribute('aria-pressed');
    });
  }

  document.getElementById('quiz-project').addEventListener('click', e => {
    quizState.projecting = !quizState.projecting;
    e.currentTarget.textContent = quizState.projecting ? 'กลับไปเล่นเอง' : 'ฉายหน้าห้อง';
    e.currentTarget.setAttribute('aria-pressed', String(quizState.projecting));
    document.querySelector('.quiz-shell').classList.toggle('projecting', quizState.projecting);
    document.getElementById('quiz-score-badge').hidden = quizState.projecting;
    document.getElementById('btn-quiz-reset-score').hidden = quizState.projecting;
    setQuizReveal(false);
  });

  function randomQuizQuestion() {
    if (quizState.filtered.length <= 1) {
      renderQuizQuestion();
      return;
    }
    let next = quizState.idx;
    while (next === quizState.idx) {
      next = Math.floor(Math.random() * quizState.filtered.length);
    }
    quizState.idx = next;
    renderQuizQuestion();
  }

  document.querySelectorAll('#quiz-cat-pills .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#quiz-cat-pills .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      filterQuiz(btn.getAttribute('data-cat'));
    });
  });

  btnReveal.addEventListener('click', () => setQuizReveal(!quizState.revealed));
  document.getElementById('btn-quiz-random').addEventListener('click', randomQuizQuestion);
  document.getElementById('btn-quiz-prev').addEventListener('click', () => {
    quizState.idx = (quizState.idx - 1 + quizState.filtered.length) % quizState.filtered.length;
    renderQuizQuestion();
  });
  document.getElementById('btn-quiz-next').addEventListener('click', () => {
    quizState.idx = (quizState.idx + 1) % quizState.filtered.length;
    renderQuizQuestion();
  });
  document.getElementById('btn-quiz-reset-score').addEventListener('click', () => {
    firstAttempts.clear();
    setQuizReveal(false);
    quizState.correctCount = 0;
    quizState.totalAnswered = 0;
    document.getElementById('quiz-score-badge').textContent = 'ตอบถูก 0 / 0';
    showToast('ล้างคะแนนเรียบร้อย');
  });

  /* Keyboard Shortcuts for Classroom Quiz */
  document.addEventListener('keydown', (e) => {
    if (activeMode !== 'quiz') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (e.code === 'Space') {
      e.preventDefault();
      setQuizReveal(!quizState.revealed);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      randomQuizQuestion();
    }
  });

  /* ================= Initial Boot ================= */
  function boot() {
    buildInvPresets();
    drawLab1();
    drawLab2Inv();
    updateIdentityLab();
    drawLab3();
    renderQuizQuestion();
    renderMathIn(document.body);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 60));
  } else {
    setTimeout(boot, 60);
  }
  window.addEventListener('load', () => {
    drawLab1();
    drawLab2Inv();
    updateIdentityLab();
    drawLab3();
    renderQuizQuestion();
    renderMathIn(document.body);
  });
})();

window.KruLessonLoaded = true;
