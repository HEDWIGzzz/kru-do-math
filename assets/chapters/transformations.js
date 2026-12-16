(function () {
  'use strict';

  // ---------- Safe Storage & Toast ----------
  function safeGet(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function safeSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {}
  }

  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // ---------- KaTeX Helper ----------
  function renderMathIn(el) {
    if (typeof renderMathInElement === 'function' && el) {
      renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  // ---------- Theme, Font Scale, Fullscreen ----------
  const btnTheme = document.getElementById('btnTheme');
  const btnFontScale = document.getElementById('btnFontScale');
  const btnFullscreen = document.getElementById('btnFullscreen');

  let isDark = safeGet('kru-do-math:theme', 'light') === 'dark';
  function applyTheme() {
    document.documentElement.classList.toggle('dark', isDark);
    btnTheme.textContent = isDark ? '☀️ สว่าง' : '🌙 มืด';
  }
  applyTheme();
  btnTheme.addEventListener('click', () => {
    isDark = !isDark;
    safeSet('kru-do-math:theme', isDark ? 'dark' : 'light');
    applyTheme();
  });

  const fontModes = ['normal', 'lg', 'xl'];
  let fontIdx = parseInt(safeGet('krudo_font_idx', '0'), 10) || 0;
  function applyFont() {
    document.documentElement.classList.remove('font-lg', 'font-xl');
    if (fontModes[fontIdx] === 'lg') document.documentElement.classList.add('font-lg');
    if (fontModes[fontIdx] === 'xl') document.documentElement.classList.add('font-xl');
    btnFontScale.textContent = fontIdx === 0 ? 'A+' : (fontIdx === 1 ? 'A++' : 'A');
  }
  applyFont();
  btnFontScale.addEventListener('click', () => {
    fontIdx = (fontIdx + 1) % fontModes.length;
    safeSet('krudo_font_idx', String(fontIdx));
    applyFont();
  });

  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอ'));
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  });

  // ---------- Tabs ----------
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  let activeTab = 'explore';

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      tabBtns.forEach(b => b.classList.toggle('active', b === btn));
      tabPanels.forEach(p => p.classList.toggle('active', p.id === 'tab-' + activeTab));
      renderMathIn(document.getElementById('tab-' + activeTab));
    });
  });

  // ---------- Screen Pen Overlay ----------
  const penCanvas = document.getElementById('penCanvas');
  const penCtx = penCanvas.getContext('2d');
  const btnPen = document.getElementById('btnPen');
  const penPalette = document.getElementById('penPalette');
  const btnClearPen = document.getElementById('btnClearPen');
  const btnClosePen = document.getElementById('btnClosePen');
  let penActive = false;
  let penDrawing = false;
  let penColor = '#EF4444';

  function resizePenCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Preserve existing drawing if possible
    const temp = document.createElement('canvas');
    temp.width = penCanvas.width;
    temp.height = penCanvas.height;
    if (temp.width > 0 && temp.height > 0) {
      temp.getContext('2d').drawImage(penCanvas, 0, 0);
    }
    penCanvas.width = w * dpr;
    penCanvas.height = h * dpr;
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (temp.width > 0 && temp.height > 0) {
      penCtx.drawImage(temp, 0, 0, w, h);
    }
  }
  resizePenCanvas();
  window.addEventListener('resize', resizePenCanvas);

  function togglePen(force) {
    penActive = typeof force === 'boolean' ? force : !penActive;
    penCanvas.classList.toggle('drawing-active', penActive);
    penPalette.classList.toggle('visible', penActive);
    btnPen.classList.toggle('active', penActive);
  }

  btnPen.addEventListener('click', () => togglePen());
  btnClosePen.addEventListener('click', () => togglePen(false));
  btnClearPen.addEventListener('click', () => {
    penCtx.clearRect(0, 0, penCanvas.width, penCanvas.height);
  });

  document.querySelectorAll('.swatch-btn').forEach(sw => {
    sw.addEventListener('click', () => {
      penColor = sw.dataset.color;
      document.querySelectorAll('.swatch-btn').forEach(s => s.classList.toggle('active', s === sw));
    });
  });

  penCanvas.addEventListener('pointerdown', (e) => {
    if (!penActive) return;
    penDrawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    penCtx.beginPath();
    penCtx.moveTo(e.clientX, e.clientY);
    penCtx.strokeStyle = penColor;
    penCtx.lineWidth = 3.5;
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
  });
  penCanvas.addEventListener('pointermove', (e) => {
    if (!penDrawing) return;
    penCtx.lineTo(e.clientX, e.clientY);
    penCtx.stroke();
  });
  penCanvas.addEventListener('pointerup', () => { penDrawing = false; });
  penCanvas.addEventListener('pointercancel', () => { penDrawing = false; });

  // ---------- SVG Coordinate Plane Utilities ----------
  const SVG_SIZE = 600;
  const MIN_COORD = -8;
  const MAX_COORD = 8;
  const PAD = 34;
  const STEP = (SVG_SIZE - 2 * PAD) / (MAX_COORD - MIN_COORD);

  function toSvgX(x) { return PAD + (x - MIN_COORD) * STEP; }
  function toSvgY(y) { return PAD + (MAX_COORD - y) * STEP; }
  function toMathX(sx) { return MIN_COORD + (sx - PAD) / STEP; }
  function toMathY(sy) { return MAX_COORD - (sy - PAD) / STEP; }

  function roundCoord(val) {
    const r = Math.round(val * 100) / 100;
    return Math.abs(r) < 1e-9 ? 0 : r;
  }

  function fmtNum(n) {
    const r = Math.round(n * 100) / 100;
    if (Math.abs(r - Math.round(r)) < 0.01) return String(Math.round(r));
    return r.toFixed(1);
  }

  function svgEl(tag, attrs = {}, text = '') {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    if (text !== '') el.textContent = text;
    return el;
  }

  function drawGrid(svg, defsIdPrefix) {
    svg.innerHTML = '';
    const defs = svgEl('defs');
    // Arrowhead markers
    const mkAxis = svgEl('marker', { id: defsIdPrefix + '-axisArrow', markerWidth: 8, markerHeight: 8, refX: 6, refY: 4, orient: 'auto' });
    mkAxis.appendChild(svgEl('path', { d: 'M0,1 L7,4 L0,7 Z', fill: 'var(--axis-line)' }));
    defs.appendChild(mkAxis);

    const mkVec = svgEl('marker', { id: defsIdPrefix + '-vecArrow', markerWidth: 8, markerHeight: 8, refX: 6, refY: 4, orient: 'auto' });
    mkVec.appendChild(svgEl('path', { d: 'M0,1 L7,4 L0,7 Z', fill: 'var(--aux-color)' }));
    defs.appendChild(mkVec);

    const mkRot = svgEl('marker', { id: defsIdPrefix + '-rotArrow', markerWidth: 7, markerHeight: 7, refX: 5, refY: 3.5, orient: 'auto' });
    mkRot.appendChild(svgEl('path', { d: 'M0,1 L6,3.5 L0,6 Z', fill: 'var(--rot-color)' }));
    defs.appendChild(mkRot);

    svg.appendChild(defs);

    const gridGroup = svgEl('g');
    for (let i = MIN_COORD; i <= MAX_COORD; i++) {
      const sx = toSvgX(i);
      const sy = toSvgY(i);
      const isZero = i === 0;
      gridGroup.appendChild(svgEl('line', {
        x1: sx, y1: PAD - 8, x2: sx, y2: SVG_SIZE - PAD + 8,
        stroke: isZero ? 'var(--axis-line)' : 'var(--grid-line)',
        'stroke-width': isZero ? 2 : 1
      }));
      gridGroup.appendChild(svgEl('line', {
        x1: PAD - 8, y1: sy, x2: SVG_SIZE - PAD + 8, y2: sy,
        stroke: isZero ? 'var(--axis-line)' : 'var(--grid-line)',
        'stroke-width': isZero ? 2 : 1
      }));

      if (i !== 0 && i % 2 === 0) {
        gridGroup.appendChild(svgEl('text', {
          x: sx, y: toSvgY(0) + 15,
          'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600,
          fill: 'var(--text-muted)'
        }, String(i)));
        gridGroup.appendChild(svgEl('text', {
          x: toSvgX(0) - 10, y: sy + 4,
          'text-anchor': 'end', 'font-size': 11, 'font-weight': 600,
          fill: 'var(--text-muted)'
        }, String(i)));
      }
    }

    // Axis arrows & labels
    gridGroup.appendChild(svgEl('line', {
      x1: PAD - 12, y1: toSvgY(0), x2: SVG_SIZE - PAD + 18, y2: toSvgY(0),
      stroke: 'var(--axis-line)', 'stroke-width': 2.2,
      'marker-end': `url(#${defsIdPrefix}-axisArrow)`
    }));
    gridGroup.appendChild(svgEl('line', {
      x1: toSvgX(0), y1: SVG_SIZE - PAD + 12, x2: toSvgX(0), y2: PAD - 18,
      stroke: 'var(--axis-line)', 'stroke-width': 2.2,
      'marker-end': `url(#${defsIdPrefix}-axisArrow)`
    }));

    gridGroup.appendChild(svgEl('text', {
      x: SVG_SIZE - PAD + 22, y: toSvgY(0) + 4,
      'font-size': 13, 'font-weight': 700, fill: 'var(--text)'
    }, 'X'));
    gridGroup.appendChild(svgEl('text', {
      x: toSvgX(0) + 8, y: PAD - 14,
      'font-size': 13, 'font-weight': 700, fill: 'var(--text)'
    }, 'Y'));
    gridGroup.appendChild(svgEl('text', {
      x: toSvgX(0) - 10, y: toSvgY(0) + 14,
      'text-anchor': 'end', 'font-size': 11, 'font-weight': 700, fill: 'var(--text-muted)'
    }, 'O'));

    svg.appendChild(gridGroup);
  }

  // ---------- Mode 1: Explore State ----------
  const PRESETS = lessonExamples.PRESETS();

  const state = {
    preset: 'tri1',
    vertices: JSON.parse(JSON.stringify(PRESETS.tri1)),
    type: 'translation', // translation | reflection | rotation
    tx: 3,
    ty: -2,
    reflectLine: 'xAxis', // xAxis | yAxis | yEqX | yEqNegX | xEqA | yEqB
    reflectK: 1,
    rotDir: 'ccw', // ccw | cw
    rotAngleMode: '90', // 90 | 180 | 270 | custom
    rotFreeAngle: 45,
    rotCenterMode: 'origin', // origin | custom
    rotCx: 1,
    rotCy: 1,
    animT: 1,
    animRaf: null
  };

  function getRotationDeg() {
    const base = state.rotAngleMode === 'custom' ? state.rotFreeAngle : parseInt(state.rotAngleMode, 10);
    return state.rotDir === 'ccw' ? base : -base;
  }

  function transformPoint(p, t = 1) {
    if (state.type === 'translation') {
      return {
        x: p.x + state.tx * t,
        y: p.y + state.ty * t
      };
    }
    if (state.type === 'reflection') {
      let tx = p.x, ty = p.y;
      switch (state.reflectLine) {
        case 'xAxis': tx = p.x; ty = -p.y; break;
        case 'yAxis': tx = -p.x; ty = p.y; break;
        case 'yEqX': tx = p.y; ty = p.x; break;
        case 'yEqNegX': tx = -p.y; ty = -p.x; break;
        case 'xEqA': tx = 2 * state.reflectK - p.x; ty = p.y; break;
        case 'yEqB': tx = p.x; ty = 2 * state.reflectK - p.y; break;
      }
      return {
        x: p.x + (tx - p.x) * t,
        y: p.y + (ty - p.y) * t
      };
    }
    // rotation
    const cx = state.rotCenterMode === 'origin' ? 0 : state.rotCx;
    const cy = state.rotCenterMode === 'origin' ? 0 : state.rotCy;
    const deg = getRotationDeg() * t;
    const rad = (deg * Math.PI) / 180;
    const dx = p.x - cx;
    const dy = p.y - cy;
    return {
      x: cx + dx * Math.cos(rad) - dy * Math.sin(rad),
      y: cy + dx * Math.sin(rad) + dy * Math.cos(rad)
    };
  }

  const exploreSvg = document.getElementById('exploreSvg');
  let draggingVertexIdx = -1;

  function renderExplore() {
    drawGrid(exploreSvg, 'exp');
    const auxLayer = svgEl('g');
    const preLayer = svgEl('g');
    const imgLayer = svgEl('g');

    const t = state.animT;
    const finalPts = state.vertices.map(v => ({ label: v.label + "'", ...transformPoint(v, 1) }));
    const currPts = state.vertices.map(v => ({ label: v.label + "'", ...transformPoint(v, t) }));

    // Auxiliary visuals
    if (state.type === 'translation') {
      state.vertices.forEach((v, idx) => {
        const fp = finalPts[idx];
        if (Math.hypot(fp.x - v.x, fp.y - v.y) > 0.05) {
          auxLayer.appendChild(svgEl('line', {
            x1: toSvgX(v.x), y1: toSvgY(v.y),
            x2: toSvgX(fp.x), y2: toSvgY(fp.y),
            stroke: 'var(--aux-color)', 'stroke-width': 2, 'stroke-dasharray': '5 4',
            'marker-end': 'url(#exp-vecArrow)'
          }));
        }
      });
    } else if (state.type === 'reflection') {
      // Draw mirror line
      let x1, y1, x2, y2, lineLabel = '';
      if (state.reflectLine === 'xAxis') { x1 = -8; y1 = 0; x2 = 8; y2 = 0; lineLabel = 'แกน X (y=0)'; }
      else if (state.reflectLine === 'yAxis') { x1 = 0; y1 = -8; x2 = 0; y2 = 8; lineLabel = 'แกน Y (x=0)'; }
      else if (state.reflectLine === 'yEqX') { x1 = -8; y1 = -8; x2 = 8; y2 = 8; lineLabel = 'y = x'; }
      else if (state.reflectLine === 'yEqNegX') { x1 = -8; y1 = 8; x2 = 8; y2 = -8; lineLabel = 'y = -x'; }
      else if (state.reflectLine === 'xEqA') { x1 = state.reflectK; y1 = -8; x2 = state.reflectK; y2 = 8; lineLabel = `x = ${state.reflectK}`; }
      else if (state.reflectLine === 'yEqB') { x1 = -8; y1 = state.reflectK; x2 = 8; y2 = state.reflectK; lineLabel = `y = ${state.reflectK}`; }

      auxLayer.appendChild(svgEl('line', {
        x1: toSvgX(x1), y1: toSvgY(y1), x2: toSvgX(x2), y2: toSvgY(y2),
        stroke: 'var(--mirror-color)', 'stroke-width': 2.8, 'stroke-dasharray': '8 5'
      }));
      auxLayer.appendChild(svgEl('text', {
        x: toSvgX(x2) - 8, y: toSvgY(y2) + (y2 === 8 ? 16 : -8),
        'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: 'var(--mirror-color)'
      }, lineLabel));

      // Perpendicular segments + equal ticks
      state.vertices.forEach((v, idx) => {
        const fp = finalPts[idx];
        const dist = Math.hypot(fp.x - v.x, fp.y - v.y);
        if (dist > 0.1) {
          const sx1 = toSvgX(v.x), sy1 = toSvgY(v.y);
          const sx2 = toSvgX(fp.x), sy2 = toSvgY(fp.y);
          auxLayer.appendChild(svgEl('line', {
            x1: sx1, y1: sy1, x2: sx2, y2: sy2,
            stroke: 'var(--aux-color)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3'
          }));
          // Midpoint tick marks on each half
          const mx = (sx1 + sx2) / 2;
          const my = (sy1 + sy2) / 2;
          const ux = (sx2 - sx1) / Math.hypot(sx2 - sx1, sy2 - sy1);
          const uy = (sy2 - sy1) / Math.hypot(sx2 - sx1, sy2 - sy1);
          const nx = -uy, ny = ux;
          // Right angle box at midpoint
          auxLayer.appendChild(svgEl('path', {
            d: `M ${mx + ux * 7} ${my + uy * 7} L ${mx + ux * 7 + nx * 7} ${my + uy * 7 + ny * 7} L ${mx + nx * 7} ${my + ny * 7}`,
            fill: 'none', stroke: 'var(--mirror-color)', 'stroke-width': 1.4
          }));
          // Equal tick on quarter points
          [0.25, 0.75].forEach(frac => {
            const qx = sx1 + (sx2 - sx1) * frac;
            const qy = sy1 + (sy2 - sy1) * frac;
            auxLayer.appendChild(svgEl('line', {
              x1: qx - nx * 4.5, y1: qy - ny * 4.5,
              x2: qx + nx * 4.5, y2: qy + ny * 4.5,
              stroke: 'var(--aux-color)', 'stroke-width': 1.8
            }));
          });
        }
      });
    } else if (state.type === 'rotation') {
      const cx = state.rotCenterMode === 'origin' ? 0 : state.rotCx;
      const cy = state.rotCenterMode === 'origin' ? 0 : state.rotCy;
      const scx = toSvgX(cx), scy = toSvgY(cy);
      const deg = getRotationDeg();

      // Draw arcs for vertices
      state.vertices.forEach((v, idx) => {
        const fp = finalPts[idx];
        const rMath = Math.hypot(v.x - cx, v.y - cy);
        if (rMath > 0.1 && Math.abs(deg) > 0) {
          const rSvg = rMath * STEP;
          const svx = toSvgX(v.x), svy = toSvgY(v.y);
          const sfx = toSvgX(fp.x), sfy = toSvgY(fp.y);
          auxLayer.appendChild(svgEl('line', {
            x1: scx, y1: scy, x2: svx, y2: svy,
            stroke: 'var(--rot-color)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3', opacity: 0.65
          }));
          auxLayer.appendChild(svgEl('line', {
            x1: scx, y1: scy, x2: sfx, y2: sfy,
            stroke: 'var(--rot-color)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3', opacity: 0.65
          }));
          if (Math.abs(deg) < 360) {
            const largeArc = Math.abs(deg) > 180 ? 1 : 0;
            // In SVG, y points down, so CCW in math is sweep=0
            const sweep = deg > 0 ? 0 : 1;
            auxLayer.appendChild(svgEl('path', {
              d: `M ${svx} ${svy} A ${rSvg} ${rSvg} 0 ${largeArc} ${sweep} ${sfx} ${sfy}`,
              fill: 'none', stroke: 'var(--rot-color)', 'stroke-width': 1.6,
              opacity: idx === 0 ? 0.95 : 0.45,
              'marker-end': idx === 0 ? 'url(#exp-rotArrow)' : ''
            }));
          }
        }
      });

      // Center of rotation point
      auxLayer.appendChild(svgEl('circle', {
        cx: scx, cy: scy, r: 5.5, fill: 'var(--rot-color)', stroke: '#FFFFFF', 'stroke-width': 1.8
      }));
      auxLayer.appendChild(svgEl('text', {
        x: scx + 8, y: scy - 8, 'font-size': 12, 'font-weight': 700, fill: 'var(--rot-color)'
      }, `จุดหมุน (${cx},${cy})`));
    }

    // Pre-image polygon
    const prePolyPts = state.vertices.map(v => `${toSvgX(v.x)},${toSvgY(v.y)}`).join(' ');
    preLayer.appendChild(svgEl('polygon', {
      points: prePolyPts, fill: 'var(--pre-fill)', stroke: 'var(--pre-color)', 'stroke-width': 2.5
    }));

    // Image polygon (animated)
    const imgPolyPts = currPts.map(v => `${toSvgX(v.x)},${toSvgY(v.y)}`).join(' ');
    imgLayer.appendChild(svgEl('polygon', {
      points: imgPolyPts, fill: 'var(--img-fill)', stroke: 'var(--img-color)', 'stroke-width': 2.5
    }));

    // Image vertices
    currPts.forEach(v => {
      const sx = toSvgX(v.x), sy = toSvgY(v.y);
      imgLayer.appendChild(svgEl('circle', {
        cx: sx, cy: sy, r: 5, fill: 'var(--img-color)', stroke: '#FFFFFF', 'stroke-width': 1.5
      }));
      imgLayer.appendChild(svgEl('text', {
        x: sx + 8, y: Math.abs(v.y) < 0.4 ? sy - 10 : sy + 14, 'font-size': 12, 'font-weight': 700, fill: 'var(--img-color)'
      }, `${v.label}(${fmtNum(v.x)},${fmtNum(v.y)})`));
    });

    // Draggable Pre-image vertices
    state.vertices.forEach((v, idx) => {
      const sx = toSvgX(v.x), sy = toSvgY(v.y);
      const circle = svgEl('circle', {
        cx: sx, cy: sy, r: 7.5, fill: 'var(--pre-color)', stroke: '#FFFFFF', 'stroke-width': 2,
        style: 'cursor: grab;'
      });
      circle.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        draggingVertexIdx = idx;
        exploreSvg.setPointerCapture(e.pointerId);
      });
      preLayer.appendChild(circle);
      preLayer.appendChild(svgEl('text', {
        x: sx + 9, y: sy - 9, 'font-size': 12, 'font-weight': 700, fill: 'var(--pre-color)'
      }, `${v.label}(${v.x},${v.y})`));
    });

    exploreSvg.appendChild(auxLayer);
    exploreSvg.appendChild(imgLayer);
    exploreSvg.appendChild(preLayer);

    updateFormulaAndTable(finalPts);
  }

  exploreSvg.addEventListener('pointermove', (e) => {
    if (draggingVertexIdx < 0) return;
    const rect = exploreSvg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * SVG_SIZE;
    const sy = ((e.clientY - rect.top) / rect.height) * SVG_SIZE;
    const mx = Math.max(MIN_COORD, Math.min(MAX_COORD, Math.round(toMathX(sx))));
    const my = Math.max(MIN_COORD, Math.min(MAX_COORD, Math.round(toMathY(sy))));
    state.vertices[draggingVertexIdx].x = mx;
    state.vertices[draggingVertexIdx].y = my;
    state.animT = 1;
    renderExplore();
  });
  exploreSvg.addEventListener('pointerup', () => { draggingVertexIdx = -1; });
  exploreSvg.addEventListener('pointercancel', () => { draggingVertexIdx = -1; });

  function updateFormulaAndTable(finalPts) {
    const titleEl = document.getElementById('formulaTitle');
    const latexEl = document.getElementById('formulaLatex');
    let title = '';
    let latex = '';

    if (state.type === 'translation') {
      title = 'กฎพิกัดการเลื่อนขนาน';
      const hStr = state.tx >= 0 ? `+ ${state.tx}` : `- ${Math.abs(state.tx)}`;
      const kStr = state.ty >= 0 ? `+ ${state.ty}` : `- ${Math.abs(state.ty)}`;
      latex = `$$\\vec{v} = \\begin{pmatrix} ${state.tx} \\\\ ${state.ty} \\end{pmatrix} \\implies (x, y) \\mapsto (x ${hStr},\\; y ${kStr})$$`;
    } else if (state.type === 'reflection') {
      title = 'กฎพิกัดการสะท้อน';
      if (state.reflectLine === 'xAxis') latex = `$$\\text{สะท้อนข้ามแกน } X: \\quad (x, y) \\mapsto (x,\\; -y)$$`;
      else if (state.reflectLine === 'yAxis') latex = `$$\\text{สะท้อนข้ามแกน } Y: \\quad (x, y) \\mapsto (-x,\\; y)$$`;
      else if (state.reflectLine === 'yEqX') latex = `$$\\text{สะท้อนข้าม } y = x: \\quad (x, y) \\mapsto (y,\\; x)$$`;
      else if (state.reflectLine === 'yEqNegX') latex = `$$\\text{สะท้อนข้าม } y = -x: \\quad (x, y) \\mapsto (-y,\\; -x)$$`;
      else if (state.reflectLine === 'xEqA') latex = `$$\\text{สะท้อนข้าม } x = ${state.reflectK}: \\quad (x, y) \\mapsto (${2 * state.reflectK} - x,\\; y)$$`;
      else if (state.reflectLine === 'yEqB') latex = `$$\\text{สะท้อนข้าม } y = ${state.reflectK}: \\quad (x, y) \\mapsto (x,\\; ${2 * state.reflectK} - y)$$`;
    } else {
      title = 'กฎพิกัดการหมุน';
      const cx = state.rotCenterMode === 'origin' ? 0 : state.rotCx;
      const cy = state.rotCenterMode === 'origin' ? 0 : state.rotCy;
      const deg = getRotationDeg();
      const normDeg = ((deg % 360) + 360) % 360;
      const dirLabel = state.rotDir === 'ccw' ? 'ทวนเข็ม' : 'ตามเข็ม';
      const absAng = state.rotAngleMode === 'custom' ? state.rotFreeAngle : parseInt(state.rotAngleMode, 10);

      if (cx === 0 && cy === 0) {
        if (normDeg === 90) latex = `$$\\text{หมุนรอบ }(0,0)\\text{ }${absAng}^\\circ\\text{ ${dirLabel}}: \\quad (x, y) \\mapsto (-y,\\; x)$$`;
        else if (normDeg === 180) latex = `$$\\text{หมุนรอบ }(0,0)\\text{ }180^\\circ: \\quad (x, y) \\mapsto (-x,\\; -y)$$`;
        else if (normDeg === 270) latex = `$$\\text{หมุนรอบ }(0,0)\\text{ }${absAng}^\\circ\\text{ ${dirLabel}}: \\quad (x, y) \\mapsto (y,\\; -x)$$`;
        else if (normDeg === 0) latex = `$$\\text{หมุนรอบ }(0,0)\\text{ }${absAng}^\\circ: \\quad (x, y) \\mapsto (x,\\; y)$$`;
        else latex = `$$x' = x\\cos(${deg}^\\circ) - y\\sin(${deg}^\\circ), \\quad y' = x\\sin(${deg}^\\circ) + y\\cos(${deg}^\\circ)$$`;
      } else {
        latex = `$$\\text{หมุนรอบ }(${cx},${cy})\\text{ }${absAng}^\\circ\\text{ ${dirLabel}: เลื่อน }(-${cx},-${cy})\\text{ แล้วหมุน แล้วเลื่อนกลับ}$$`;
      }
    }

    titleEl.textContent = title;
    latexEl.textContent = latex;
    renderMathIn(latexEl);

    const tbody = document.getElementById('coordTableBody');
    tbody.innerHTML = '';
    state.vertices.forEach((v, idx) => {
      const fp = finalPts[idx];
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${v.label} &rarr; ${v.label}'</strong></td>
        <td class="badge-pre">(${v.x}, ${v.y})</td>
        <td>&rarr;</td>
        <td class="badge-img">(${fmtNum(fp.x)}, ${fmtNum(fp.y)})</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Explore Controls Wiring
  document.querySelectorAll('#presetPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.preset = btn.dataset.preset;
      state.vertices = JSON.parse(JSON.stringify(PRESETS[state.preset]));
      state.animT = 1;
      document.querySelectorAll('#presetPills .pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderExplore();
    });
  });

  document.querySelectorAll('#transformTypeGroup .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.type = btn.dataset.type;
      state.animT = 1;
      document.querySelectorAll('#transformTypeGroup .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      document.getElementById('ctrl-translation').style.display = state.type === 'translation' ? 'flex' : 'none';
      document.getElementById('ctrl-reflection').style.display = state.type === 'reflection' ? 'flex' : 'none';
      document.getElementById('ctrl-rotation').style.display = state.type === 'rotation' ? 'flex' : 'none';
      renderExplore();
    });
  });

  // Translation sliders
  const rangeTx = document.getElementById('rangeTx');
  const rangeTy = document.getElementById('rangeTy');
  rangeTx.addEventListener('input', () => {
    state.tx = parseInt(rangeTx.value, 10);
    document.getElementById('valTx').textContent = (state.tx >= 0 ? '+' : '') + state.tx;
    state.animT = 1;
    renderExplore();
  });
  rangeTy.addEventListener('input', () => {
    state.ty = parseInt(rangeTy.value, 10);
    document.getElementById('valTy').textContent = (state.ty >= 0 ? '+' : '') + state.ty;
    state.animT = 1;
    renderExplore();
  });

  // Reflection controls
  const reflectCustomRow = document.getElementById('reflectCustomRow');
  const reflectCustomLabel = document.getElementById('reflectCustomLabel');
  const rangeReflectK = document.getElementById('rangeReflectK');
  document.querySelectorAll('#reflectLinePills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.reflectLine = btn.dataset.line;
      state.animT = 1;
      document.querySelectorAll('#reflectLinePills .pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      const isCustom = state.reflectLine === 'xEqA' || state.reflectLine === 'yEqB';
      reflectCustomRow.style.display = isCustom ? 'flex' : 'none';
      if (state.reflectLine === 'xEqA') reflectCustomLabel.textContent = 'ค่าคงตัว a (เส้น x = a)';
      if (state.reflectLine === 'yEqB') reflectCustomLabel.textContent = 'ค่าคงตัว b (เส้น y = b)';
      renderExplore();
    });
  });
  rangeReflectK.addEventListener('input', () => {
    state.reflectK = parseInt(rangeReflectK.value, 10);
    document.getElementById('valReflectK').textContent = state.reflectK;
    state.animT = 1;
    renderExplore();
  });

  // Rotation controls
  document.querySelectorAll('#rotDirPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.rotDir = btn.dataset.dir;
      state.animT = 1;
      document.querySelectorAll('#rotDirPills .pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderExplore();
    });
  });
  const rotFreeRow = document.getElementById('rotFreeRow');
  const rangeRotFree = document.getElementById('rangeRotFree');
  document.querySelectorAll('#rotAnglePills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.rotAngleMode = btn.dataset.ang;
      state.animT = 1;
      document.querySelectorAll('#rotAnglePills .pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      rotFreeRow.style.display = state.rotAngleMode === 'custom' ? 'flex' : 'none';
      renderExplore();
    });
  });
  rangeRotFree.addEventListener('input', () => {
    state.rotFreeAngle = parseInt(rangeRotFree.value, 10);
    document.getElementById('valRotFree').textContent = state.rotFreeAngle + '°';
    state.animT = 1;
    renderExplore();
  });

  const rotCenterSliders = document.getElementById('rotCenterSliders');
  const rangeRotCx = document.getElementById('rangeRotCx');
  const rangeRotCy = document.getElementById('rangeRotCy');
  document.querySelectorAll('#rotCenterPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.rotCenterMode = btn.dataset.center;
      state.animT = 1;
      document.querySelectorAll('#rotCenterPills .pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      rotCenterSliders.style.display = state.rotCenterMode === 'custom' ? 'grid' : 'none';
      renderExplore();
    });
  });
  rangeRotCx.addEventListener('input', () => {
    state.rotCx = parseInt(rangeRotCx.value, 10);
    document.getElementById('valRotCx').textContent = state.rotCx;
    state.animT = 1;
    renderExplore();
  });
  rangeRotCy.addEventListener('input', () => {
    state.rotCy = parseInt(rangeRotCy.value, 10);
    document.getElementById('valRotCy').textContent = state.rotCy;
    state.animT = 1;
    renderExplore();
  });

  // Animation & Reset
  document.getElementById('btnAnimate').addEventListener('click', () => {
    if (state.animRaf) cancelAnimationFrame(state.animRaf);
    const start = performance.now();
    const dur = 1100;
    const statusEl = document.getElementById('animStatusText');
    statusEl.textContent = 'กำลังแสดงการแปลง...';

    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      // easeInOutCubic
      state.animT = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      renderExplore();
      if (p < 1) {
        state.animRaf = requestAnimationFrame(step);
      } else {
        state.animT = 1;
        state.animRaf = null;
        statusEl.textContent = '';
      }
    }
    state.animRaf = requestAnimationFrame(step);
  });

  document.getElementById('btnResetExplore').addEventListener('click', () => {
    if (state.animRaf) cancelAnimationFrame(state.animRaf);
    state.vertices = JSON.parse(JSON.stringify(PRESETS[state.preset]));
    state.animT = 1;
    document.getElementById('animStatusText').textContent = '';
    renderExplore();
    showToast('รีเซ็ตพิกัดรูปต้นแบบแล้ว');
  });

  // ---------- Mode 2: Classroom Quiz ----------
  const quizSvg = document.getElementById('quizSvg');
  const quizQuestionText = document.getElementById('quizQuestionText');
  const quizOptionsContainer = document.getElementById('quizOptionsContainer');
  const quizAnswerBox = document.getElementById('quizAnswerBox');
  const quizCounterEl = document.getElementById('quizCounter');
  const quizScoreBadge = document.getElementById('quizScoreBadge');

  const quizState = lessonExamples.quizState();

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function generateQuizQuestion() {
    quizState.count += 1;
    quizState.revealed = false;
    quizState.selectedOptIdx = -1;

    let qType = quizState.filter;
    if (qType === 'all') {
      const pool = ['findImage', 'findPre', 'identify'];
      qType = pool[randInt(0, pool.length - 1)];
    }

    let q = {};
    if (qType === 'findImage') {
      const px = randInt(-4, 4);
      const py = randInt(-4, 4);
      const kind = randInt(0, 2);
      if (kind === 0) {
        const hx = randInt(-3, 3) || 2;
        const ky = randInt(-3, 3) || -2;
        const ans = [px + hx, py + ky];
        q = {
          type: 'findImage',
          prompt: `กำหนดจุด $P(${px}, ${py})$ เลื่อนขนานด้วยเวกเตอร์ $\\vec{v} = (${hx}, ${ky})$ จะได้จุดภาพ $P'$ ตรงกับข้อใด?`,
          prePt: { x: px, y: py, label: 'P' },
          imgPt: { x: ans[0], y: ans[1], label: "P'" },
          answerStr: `(${ans[0]}, ${ans[1]})`,
          options: makeCoordOptions(ans[0], ans[1]),
          explain: `ใช้สูตร $(x, y) \\mapsto (x+h, y+k)$ จะได้ $P'(${px}+(${hx}),\\; ${py}+(${ky})) = (${ans[0]}, ${ans[1]})$`
        };
      } else if (kind === 1) {
        const lines = [
          { name: 'แกน $X$', fn: (x, y) => [x, -y], rule: '(x, -y)' },
          { name: 'แกน $Y$', fn: (x, y) => [-x, y], rule: '(-x, y)' },
          { name: 'เส้นตรง $y = x$', fn: (x, y) => [y, x], rule: '(y, x)' },
          { name: 'เส้นตรง $y = -x$', fn: (x, y) => [-y, -x], rule: '(-y, -x)' }
        ];
        const pick = lines[randInt(0, lines.length - 1)];
        const ans = pick.fn(px, py);
        q = {
          type: 'findImage',
          prompt: `กำหนดจุด $P(${px}, ${py})$ สะท้อนข้าม${pick.name} จะได้จุดภาพ $P'$ ตรงกับข้อใด?`,
          prePt: { x: px, y: py, label: 'P' },
          imgPt: { x: ans[0], y: ans[1], label: "P'" },
          answerStr: `(${ans[0]}, ${ans[1]})`,
          options: makeCoordOptions(ans[0], ans[1]),
          explain: `สะท้อนข้าม${pick.name} ใช้กฎ $(x, y) \\mapsto ${pick.rule}$ ดังนั้น $P' = (${ans[0]}, ${ans[1]})$`
        };
      } else {
        const rots = [
          { name: '$90^\\circ$ ทวนเข็มนาฬิกา', fn: (x, y) => [-y, x], rule: '(-y, x)' },
          { name: '$180^\\circ$', fn: (x, y) => [-x, -y], rule: '(-x, -y)' },
          { name: '$90^\\circ$ ตามเข็มนาฬิกา', fn: (x, y) => [y, -x], rule: '(y, -x)' }
        ];
        const pick = rots[randInt(0, rots.length - 1)];
        const ans = pick.fn(px, py);
        q = {
          type: 'findImage',
          prompt: `หมุนจุด $P(${px}, ${py})$ รอบจุดกำเนิด $(0,0)$ เป็นมุม ${pick.name} จะได้จุดภาพ $P'$ ตรงกับข้อใด?`,
          prePt: { x: px, y: py, label: 'P' },
          imgPt: { x: ans[0], y: ans[1], label: "P'" },
          answerStr: `(${ans[0]}, ${ans[1]})`,
          options: makeCoordOptions(ans[0], ans[1]),
          explain: `หมุนรอบ $(0,0)$ ${pick.name} ใช้กฎ $(x, y) \\mapsto ${pick.rule}$ ได้ $P' = (${ans[0]}, ${ans[1]})$`
        };
      }
    } else if (qType === 'findPre') {
      const px = randInt(-4, 4);
      const py = randInt(-4, 4);
      const hx = randInt(-3, 3) || 3;
      const ky = randInt(-3, 3) || -1;
      const imgX = px + hx;
      const imgY = py + ky;
      q = {
        type: 'findPre',
        prompt: `จุดภาพ $P'(${imgX}, ${imgY})$ เกิดจากการเลื่อนขนานด้วยเวกเตอร์ $\\vec{v} = (${hx}, ${ky})$ จุดต้นแบบ $P$ มีพิกัดใด?`,
        prePt: { x: px, y: py, label: 'P' },
        imgPt: { x: imgX, y: imgY, label: "P'" },
        answerStr: `(${px}, ${py})`,
        options: makeCoordOptions(px, py),
        explain: `ย้อนกลับจากภาพ: $x = ${imgX} - (${hx}) = ${px}$ และ $y = ${imgY} - (${ky}) = ${py}$ ดังนั้น $P(${px}, ${py})$`
      };
    } else {
      // identify transformation from polygon on SVG
      const tri = [
        { label: 'A', x: 1, y: 2 },
        { label: 'B', x: 4, y: 2 },
        { label: 'C', x: 2, y: 5 }
      ];
      const cases = [
        {
          label: 'การเลื่อนขนานด้วยเวกเตอร์ (-5, -4)',
          fn: p => ({ x: p.x - 5, y: p.y - 4 }),
          explain: 'จุดยอดทุกจุดเลื่อนไปทางซ้าย 5 หน่วย และลง 4 หน่วยเท่ากันหมด จึงเป็นการเลื่อนขนานด้วย $\\vec{v}=(-5,-4)$'
        },
        {
          label: 'การสะท้อนข้ามแกน Y',
          fn: p => ({ x: -p.x, y: p.y }),
          explain: 'พิกัด $x$ เปลี่ยนเครื่องหมายเป็นตรงข้าม ส่วน $y$ คงเดิม $(x,y)\\mapsto(-x,y)$ เป็นการสะท้อนข้ามแกน $Y$'
        },
        {
          label: 'การสะท้อนข้ามแกน X',
          fn: p => ({ x: p.x, y: -p.y }),
          explain: 'พิกัด $y$ เปลี่ยนเครื่องหมายเป็นตรงข้าม ส่วน $x$ คงเดิม $(x,y)\\mapsto(x,-y)$ เป็นการสะท้อนข้ามแกน $X$'
        },
        {
          label: 'การหมุนรอบ (0,0) มุม 90° ทวนเข็มนาฬิกา',
          fn: p => ({ x: -p.y, y: p.x }),
          explain: 'พิกัดเปลี่ยนจาก $(x,y)$ เป็น $(-y,x)$ เช่น $A(1,2)\\mapsto A\'(-2,1)$ เป็นการหมุน $90^\\circ$ ทวนเข็มรอบ $(0,0)$'
        },
        {
          label: 'การหมุนรอบ (0,0) มุม 180°',
          fn: p => ({ x: -p.x, y: -p.y }),
          explain: 'พิกัดเปลี่ยนเป็น $(-x,-y)$ อยู่ตรงข้ามจุดกำเนิด $(0,0)$ เป็นการหมุนมุม $180^\\circ$'
        }
      ];
      const pick = cases[randInt(0, cases.length - 1)];
      const imgTri = tri.map(p => ({ label: p.label + "'", ...pick.fn(p) }));
      const distractors = shuffle(cases.filter(c => c.label !== pick.label)).slice(0, 3).map(c => c.label);
      q = {
        type: 'identify',
        prompt: 'จากรูปบนระนาบพิกัด รูปภาพสีส้ม ($\\triangle A\'B\'C\'$) เกิดจากการแปลงชนิดใดของรูปต้นแบบสีน้ำเงิน ($\\triangle ABC$)?',
        prePoly: tri,
        imgPoly: imgTri,
        answerStr: pick.label,
        options: shuffle([pick.label, ...distractors]),
        explain: pick.explain
      };
    }

    quizState.current = q;
    renderQuiz();
  }

  function makeCoordOptions(cx, cy) {
    const set = new Set([`(${cx}, ${cy})`]);
    const candidates = [
      `(${-cx}, ${cy})`,
      `(${cx}, ${-cy})`,
      `(${cy}, ${cx})`,
      `(${-cy}, ${-cx})`,
      `(${cx + 1}, ${cy - 1})`,
      `(${cx - 2}, ${cy + 1})`
    ];
    for (const c of candidates) {
      if (set.size >= 4) break;
      set.add(c);
    }
    return shuffle(Array.from(set));
  }

  function renderQuiz() {
    const q = quizState.current;
    quizCounterEl.textContent = `ข้อที่ ${quizState.count}`;
    quizQuestionText.innerHTML = q.prompt;
    renderMathIn(quizQuestionText);

    // Render options
    quizOptionsContainer.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt-btn';
      btn.textContent = `${['ก.', 'ข.', 'ค.', 'ง.'][idx]} ${opt}`;
      if (quizState.selectedOptIdx === idx) btn.classList.add('selected');
      if (quizState.revealed) {
        if (opt === q.answerStr) btn.classList.add('correct');
        else if (quizState.selectedOptIdx === idx) btn.classList.add('wrong');
      }
      btn.addEventListener('click', () => {
        if (quizState.revealed) return;
        quizState.selectedOptIdx = idx;
        document.querySelectorAll('.quiz-opt-btn').forEach((b, i) => b.classList.toggle('selected', i === idx));
      });
      quizOptionsContainer.appendChild(btn);
    });

    // Answer reveal box
    if (quizState.revealed) {
      quizAnswerBox.classList.remove('hidden-ans');
      quizAnswerBox.innerHTML = `<div style="font-weight:700;color:#16A34A;margin-bottom:0.3rem;">✅ คำตอบที่ถูกต้อง: ${q.answerStr}</div><div>${q.explain}</div>`;
      renderMathIn(quizAnswerBox);
    } else {
      quizAnswerBox.classList.add('hidden-ans');
      quizAnswerBox.innerHTML = 'กดปุ่ม <strong>เฉลยคำตอบ</strong> หรือกดแป้น <span class="kbd">Space</span> เพื่อแสดงวิธีคิดและคำตอบ';
    }

    // Draw Quiz SVG
    drawGrid(quizSvg, 'quiz');
    const g = svgEl('g');
    if (q.type === 'identify') {
      g.appendChild(svgEl('polygon', {
        points: q.prePoly.map(p => `${toSvgX(p.x)},${toSvgY(p.y)}`).join(' '),
        fill: 'var(--pre-fill)', stroke: 'var(--pre-color)', 'stroke-width': 2.5
      }));
      q.prePoly.forEach(p => {
        g.appendChild(svgEl('circle', { cx: toSvgX(p.x), cy: toSvgY(p.y), r: 5, fill: 'var(--pre-color)' }));
        g.appendChild(svgEl('text', { x: toSvgX(p.x) + 7, y: toSvgY(p.y) - 7, 'font-size': 12, 'font-weight': 700, fill: 'var(--pre-color)' }, `${p.label}(${p.x},${p.y})`));
      });
      g.appendChild(svgEl('polygon', {
        points: q.imgPoly.map(p => `${toSvgX(p.x)},${toSvgY(p.y)}`).join(' '),
        fill: 'var(--img-fill)', stroke: 'var(--img-color)', 'stroke-width': 2.5
      }));
      q.imgPoly.forEach(p => {
        g.appendChild(svgEl('circle', { cx: toSvgX(p.x), cy: toSvgY(p.y), r: 5, fill: 'var(--img-color)' }));
        g.appendChild(svgEl('text', { x: toSvgX(p.x) + 7, y: toSvgY(p.y) + 14, 'font-size': 12, 'font-weight': 700, fill: 'var(--img-color)' }, `${p.label}(${p.x},${p.y})`));
      });
    } else {
      const showPre = q.type === 'findImage' || quizState.revealed;
      const showImg = q.type === 'findPre' || quizState.revealed;
      if (showPre && q.prePt) {
        g.appendChild(svgEl('circle', { cx: toSvgX(q.prePt.x), cy: toSvgY(q.prePt.y), r: 7, fill: 'var(--pre-color)', stroke: '#FFFFFF', 'stroke-width': 2 }));
        g.appendChild(svgEl('text', { x: toSvgX(q.prePt.x) + 10, y: toSvgY(q.prePt.y) - 8, 'font-size': 13, 'font-weight': 700, fill: 'var(--pre-color)' }, `${q.prePt.label}(${q.prePt.x},${q.prePt.y})`));
      }
      if (showImg && q.imgPt) {
        g.appendChild(svgEl('circle', { cx: toSvgX(q.imgPt.x), cy: toSvgY(q.imgPt.y), r: 7, fill: 'var(--img-color)', stroke: '#FFFFFF', 'stroke-width': 2 }));
        g.appendChild(svgEl('text', { x: toSvgX(q.imgPt.x) + 10, y: toSvgY(q.imgPt.y) + 15, 'font-size': 13, 'font-weight': 700, fill: 'var(--img-color)' }, `${q.imgPt.label}(${q.imgPt.x},${q.imgPt.y})`));
      }
    }
    quizSvg.appendChild(g);
  }

  function toggleQuizAnswer() {
    const wasRevealed = quizState.revealed;
    quizState.revealed = !wasRevealed;
    if (quizState.revealed && quizState.selectedOptIdx >= 0) {
      quizState.answeredTotal += 1;
      if (quizState.current.options[quizState.selectedOptIdx] === quizState.current.answerStr) {
        quizState.correctCount += 1;
      }
      quizScoreBadge.textContent = `ตอบถูก: ${quizState.correctCount} / ${quizState.answeredTotal}`;
    }
    document.getElementById('btnToggleAnswer').textContent = quizState.revealed ? '🙈 ซ่อนคำตอบ (Space)' : '👁️ เฉลยคำตอบ (Space)';
    renderQuiz();
  }

  document.getElementById('btnToggleAnswer').addEventListener('click', toggleQuizAnswer);
  document.getElementById('btnNextQuiz').addEventListener('click', () => {
    document.getElementById('btnToggleAnswer').textContent = '👁️ เฉลยคำตอบ (Space)';
    generateQuizQuestion();
  });

  document.querySelectorAll('#quizFilterPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      quizState.filter = btn.dataset.qtype;
      document.querySelectorAll('#quizFilterPills .pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      document.getElementById('btnToggleAnswer').textContent = '👁️ เฉลยคำตอบ (Space)';
      generateQuizQuestion();
    });
  });

  // Keyboard Shortcuts (Space = Reveal/Hide, R = Next Question)
  document.addEventListener('keydown', (e) => {
    if (activeTab !== 'quiz') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggleQuizAnswer();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      document.getElementById('btnToggleAnswer').textContent = '👁️ เฉลยคำตอบ (Space)';
      generateQuizQuestion();
    }
  });

  // ---------- Init ----------
  window.addEventListener('load', () => {
    renderExplore();
    generateQuizQuestion();
    renderMathIn(document.body);
  });
})();

window.KruLessonLoaded = true;
