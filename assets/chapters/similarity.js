(function () {
  'use strict';

  // ---------- Utilities ----------
  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function renderMath(target) {
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(target || document.body, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        // ignore KaTeX parse errors
      }
    }
  }

  function fmt(n, dec) {
    const d = dec === undefined ? 2 : dec;
    const val = Number(n).toFixed(d);
    return val.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  }

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage errors in restricted contexts
    }
  }

  // ---------- Theme, Font Scale, Fullscreen ----------
  let currentTheme = safeGetStorage('kru-do-math:theme') || 'light';
  let fontStep = 0;
  const fontScales = [1, 1.14, 1.28];

  function applyTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    $('btn-theme').textContent = currentTheme === 'dark' ? '☀️' : '🌙';
    safeSetStorage('kru-do-math:theme', currentTheme);
  }
  applyTheme(currentTheme);

  $('btn-theme').addEventListener('click', () => {
    applyTheme(currentTheme === 'light' ? 'dark' : 'light');
    showToast(currentTheme === 'dark' ? 'เปลี่ยนเป็นโหมดมืดแล้ว' : 'เปลี่ยนเป็นโหมดสว่างแล้ว');
  });

  $('btn-font').addEventListener('click', () => {
    fontStep = (fontStep + 1) % fontScales.length;
    document.documentElement.style.setProperty('--font-scale', fontScales[fontStep]);
    const labels = ['ขนาดปกติ (100%)', 'ขนาดใหญ่ (114%)', 'ขนาดห้องเรียน (128%)'];
    showToast('ตัวอักษร: ' + labels[fontStep]);
  });

  $('btn-fullscreen').addEventListener('click', () => {
    try {
      if (!document.fullscreenElement) {
        const p = document.documentElement.requestFullscreen();
        if (p && p.catch) p.catch(() => showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้'));
      } else {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('ไม่สามารถเปิดโหมดเต็มจอได้ในขณะนี้');
    }
  });

  // ---------- Pen Annotation Overlay ----------
  const penCanvas = $('pen-canvas');
  const penCtx = penCanvas.getContext('2d');
  const penDock = $('pen-dock');
  let penActive = false;
  let penDrawing = false;
  let penColor = '#E11D48';

  function resizePenCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Preserve existing drawing if possible
    let temp = null;
    if (penCanvas.width > 0 && penCanvas.height > 0) {
      temp = document.createElement('canvas');
      temp.width = penCanvas.width;
      temp.height = penCanvas.height;
      temp.getContext('2d').drawImage(penCanvas, 0, 0);
    }
    penCanvas.width = w * dpr;
    penCanvas.height = h * dpr;
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    if (temp) {
      penCtx.drawImage(temp, 0, 0, w, h);
    }
  }
  resizePenCanvas();
  window.addEventListener('resize', resizePenCanvas);

  function togglePen(force) {
    penActive = force !== undefined ? force : !penActive;
    penCanvas.classList.toggle('drawing', penActive);
    penDock.classList.toggle('visible', penActive);
    $('btn-pen').classList.toggle('active', penActive);
    if (penActive) {
      showToast('เปิดโหมดปากกาแล้ว — วาดเขียนบนหน้าจอได้เลย');
    }
  }

  $('btn-pen').addEventListener('click', () => togglePen());
  $('btn-pen-close').addEventListener('click', () => togglePen(false));
  $('btn-pen-clear').addEventListener('click', () => {
    penCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    showToast('ล้างเส้นปากกาแล้ว');
  });

  document.querySelectorAll('.pen-color-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pen-color-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      penColor = btn.getAttribute('data-color') || '#E11D48';
    });
  });

  penCanvas.addEventListener('pointerdown', (e) => {
    if (!penActive) return;
    penDrawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    penCtx.strokeStyle = penColor;
    penCtx.lineWidth = 3.5;
    penCtx.beginPath();
    penCtx.moveTo(e.clientX, e.clientY);
  });

  penCanvas.addEventListener('pointermove', (e) => {
    if (!penActive || !penDrawing) return;
    penCtx.lineTo(e.clientX, e.clientY);
    penCtx.stroke();
  });

  penCanvas.addEventListener('pointerup', () => { penDrawing = false; });
  penCanvas.addEventListener('pointercancel', () => { penDrawing = false; });

  // ---------- Mode & Sublab Navigation ----------
  let currentMode = 'explore';
  document.querySelectorAll('.mode-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-mode');
      currentMode = mode;
      document.querySelectorAll('.mode-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.mode-panel').forEach((p) => p.classList.remove('active'));
      $('panel-' + mode).classList.add('active');
      renderMath($('panel-' + mode));
    });
  });

  document.querySelectorAll('.subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-sublab');
      document.querySelectorAll('.subtab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.sublab-panel').forEach((p) => p.classList.remove('active'));
      $('' + id).classList.add('active');
      renderMath($(id));
    });
  });

  // ---------- SUBLAB 1.1: SIMILAR TRIANGLES LAB ----------
  const triState = lessonExamples.triState();

  function svgEl(tag, attrs, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const key in attrs) {
      el.setAttribute(key, attrs[key]);
    }
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function angleArcPath(vx, vy, p1x, p1y, p2x, p2y, r) {
    const a1 = Math.atan2(p1y - vy, p1x - vx);
    const a2 = Math.atan2(p2y - vy, p2x - vx);
    let diff = a2 - a1;
    while (diff <= -Math.PI) diff += 2 * Math.PI;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    const sweep = diff >= 0 ? 1 : 0;
    const sx = vx + r * Math.cos(a1);
    const sy = vy + r * Math.sin(a1);
    const ex = vx + r * Math.cos(a2);
    const ey = vy + r * Math.sin(a2);
    return `M ${sx.toFixed(1)},${sy.toFixed(1)} A ${r},${r} 0 0,${sweep} ${ex.toFixed(1)},${ey.toFixed(1)}`;
  }

  function drawTriangleLab() {
    const svg = $('svg-triangles');
    svg.innerHTML = '';

    // Constrain angles so angC >= 20
    let A = triState.angA;
    let B = triState.angB;
    if (A + B > 160) {
      B = 160 - A;
      triState.angB = B;
      $('slider-angB').value = B;
    }
    const C = 180 - A - B;

    $('val-k').textContent = fmt(triState.k, 2);
    $('val-angA').textContent = A + '°';
    $('val-angB').textContent = B + '°';
    $('val-base').textContent = fmt(triState.base, 1) + ' หน่วย';

    const radA = (A * Math.PI) / 180;
    const radB = (B * Math.PI) / 180;
    const radC = (C * Math.PI) / 180;

    // Law of sines: c / sinC = a / sinA = b / sinB
    const c = triState.base; // AB
    const a = (c * Math.sin(radA)) / Math.sin(radC); // BC
    const b = (c * Math.sin(radB)) / Math.sin(radC); // CA

    const k = triState.k;
    const c2 = c * k; // DE
    const a2 = a * k; // EF
    const b2 = b * k; // FD

    // Fit pixel scale for both triangles nicely inside 760x410
    const maxSide = Math.max(c, b, a, c2, b2, a2);
    const pxPerUnit = Math.min(24, 215 / maxSide);

    function buildPts(sideC, sideB, angleA) {
      const ax = 0, ay = 0;
      const bx = sideC * pxPerUnit, by = 0;
      const cx = sideB * pxPerUnit * Math.cos(angleA);
      const cy = -sideB * pxPerUnit * Math.sin(angleA);
      return [{ x: ax, y: ay }, { x: bx, y: by }, { x: cx, y: cy }];
    }

    function placePts(pts, cxTarget, cyTarget, rotDeg, flipX) {
      const rad = (rotDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const transformed = pts.map((p) => {
        const px = flipX ? -p.x : p.x;
        const py = p.y;
        return {
          x: px * cos - py * sin,
          y: px * sin + py * cos
        };
      });
      const minX = Math.min(...transformed.map((p) => p.x));
      const maxX = Math.max(...transformed.map((p) => p.x));
      const minY = Math.min(...transformed.map((p) => p.y));
      const maxY = Math.max(...transformed.map((p) => p.y));
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      return transformed.map((p) => ({
        x: p.x - midX + cxTarget,
        y: p.y - midY + cyTarget
      }));
    }

    const pts1 = placePts(buildPts(c, b, radA), 190, 215, 0, false);
    let rot2 = 0, flip2 = false;
    if (triState.orient === 'rotate') rot2 = -22;
    if (triState.orient === 'flip') flip2 = true;
    const pts2 = placePts(buildPts(c2, b2, radA), 545, 215, rot2, flip2);

    // Divider line
    svg.appendChild(svgEl('line', {
      x1: 375, y1: 24, x2: 375, y2: 386,
      stroke: 'currentColor', 'stroke-opacity': '0.14', 'stroke-dasharray': '6 5', 'stroke-width': '1.5'
    }));

    const hl = triState.highlight;
    const colA = '#2563EB';
    const colB = '#059669';
    const colC = '#D97706';

    function drawOne(pts, labels, sideVals, angleVals, titleText, titleX) {
      const [P0, P1, P2] = pts;
      svg.appendChild(svgEl('text', {
        x: titleX, y: 34, 'text-anchor': 'middle',
        fill: 'currentColor', 'font-size': '15', 'font-weight': '700'
      }, titleText));

      // Fill polygon
      svg.appendChild(svgEl('polygon', {
        points: `${P0.x},${P0.y} ${P1.x},${P1.y} ${P2.x},${P2.y}`,
        fill: 'rgba(37, 99, 235, 0.08)', stroke: 'none'
      }));

      // Sides: P1-P2 (opp A), P2-P0 (opp B), P0-P1 (opp C)
      const sides = [
        { p: P1, q: P2, val: sideVals[0], col: colA, key: 'pairA' },
        { p: P2, q: P0, val: sideVals[1], col: colB, key: 'pairB' },
        { p: P0, q: P1, val: sideVals[2], col: colC, key: 'pairC' }
      ];

      sides.forEach((s) => {
        const isHL = hl === 'all' || hl === s.key;
        svg.appendChild(svgEl('line', {
          x1: s.p.x, y1: s.p.y, x2: s.q.x, y2: s.q.y,
          stroke: isHL ? s.col : 'currentColor',
          'stroke-opacity': isHL ? '1' : '0.28',
          'stroke-width': isHL && hl !== 'all' ? '4.5' : '2.8',
          'stroke-linecap': 'round'
        }));

        // Side label offset outward from centroid
        const centX = (P0.x + P1.x + P2.x) / 3;
        const centY = (P0.y + P1.y + P2.y) / 3;
        const mx = (s.p.x + s.q.x) / 2;
        const my = (s.p.y + s.q.y) / 2;
        const dx = mx - centX;
        const dy = my - centY;
        const len = Math.hypot(dx, dy) || 1;
        const lx = mx + (dx / len) * 20;
        const ly = my + (dy / len) * 20;
        svg.appendChild(svgEl('text', {
          x: lx, y: ly + 4, 'text-anchor': 'middle',
          fill: isHL ? s.col : 'currentColor',
          'fill-opacity': isHL ? '1' : '0.5',
          'font-size': '13.5', 'font-weight': '700'
        }, fmt(s.val, 2)));
      });

      // Angles
      const verts = [
        { v: P0, o1: P1, o2: P2, name: labels[0], deg: angleVals[0], col: colA, key: 'pairA' },
        { v: P1, o1: P0, o2: P2, name: labels[1], deg: angleVals[1], col: colB, key: 'pairB' },
        { v: P2, o1: P0, o2: P1, name: labels[2], deg: angleVals[2], col: colC, key: 'pairC' }
      ];

      const centX = (P0.x + P1.x + P2.x) / 3;
      const centY = (P0.y + P1.y + P2.y) / 3;

      verts.forEach((vt) => {
        const isHL = hl === 'all' || hl === vt.key;
        svg.appendChild(svgEl('path', {
          d: angleArcPath(vt.v.x, vt.v.y, vt.o1.x, vt.o1.y, vt.o2.x, vt.o2.y, 20),
          fill: 'none',
          stroke: isHL ? vt.col : 'currentColor',
          'stroke-opacity': isHL ? '1' : '0.25',
          'stroke-width': isHL && hl !== 'all' ? '3.5' : '2.5'
        }));

        svg.appendChild(svgEl('circle', {
          cx: vt.v.x, cy: vt.v.y, r: '4.5',
          fill: isHL ? vt.col : 'currentColor'
        }));

        const dx = vt.v.x - centX;
        const dy = vt.v.y - centY;
        const len = Math.hypot(dx, dy) || 1;
        const tx = vt.v.x + (dx / len) * 22;
        const ty = vt.v.y + (dy / len) * 22;
        svg.appendChild(svgEl('text', {
          x: tx, y: ty + 5, 'text-anchor': 'middle',
          fill: 'currentColor', 'font-size': '14', 'font-weight': '700'
        }, `${vt.name} (${vt.deg}°)`));
      });
    }

    drawOne(pts1, ['A', 'B', 'C'], [a, b, c], [A, B, C], '△ABC (ต้นแบบ)', 185);
    drawOne(pts2, ['D', 'E', 'F'], [a2, b2, c2], [A, B, C], `△DEF (ขยาย k = ${fmt(k, 2)})`, 560);

    // Update math readouts
    $('readout-angles').innerHTML =
      `$\\hat{A} = \\hat{D} = ${A}^\\circ,\\quad \\hat{B} = \\hat{E} = ${B}^\\circ,\\quad \\hat{C} = \\hat{F} = ${C}^\\circ$`;

    $('readout-ratios').innerHTML =
      `$$\\frac{DE}{AB} = \\frac{${fmt(c2, 2)}}{${fmt(c, 2)}} = ${fmt(k, 2)},\\quad ` +
      `\\frac{EF}{BC} = \\frac{${fmt(a2, 2)}}{${fmt(a, 2)}} = ${fmt(k, 2)},\\quad ` +
      `\\frac{FD}{CA} = \\frac{${fmt(b2, 2)}}{${fmt(b, 2)}} = ${fmt(k, 2)}$$`;

    const area1 = 0.5 * c * b * Math.sin(radA);
    const area2 = area1 * k * k;
    $('readout-area').innerHTML =
      `$\\frac{\\text{พื้นที่ }\\triangle DEF}{\\text{พื้นที่ }\\triangle ABC} = \\frac{${fmt(area2, 2)}}{${fmt(area1, 2)}} = (${fmt(k, 2)})^2 = ${fmt(k * k, 2)}$`;

    renderMath($('lab-triangles'));
  }

  $('slider-k').addEventListener('input', (e) => { triState.k = parseFloat(e.target.value); drawTriangleLab(); });
  $('slider-angA').addEventListener('input', (e) => { triState.angA = parseInt(e.target.value, 10); drawTriangleLab(); });
  $('slider-angB').addEventListener('input', (e) => { triState.angB = parseInt(e.target.value, 10); drawTriangleLab(); });
  $('slider-base').addEventListener('input', (e) => { triState.base = parseFloat(e.target.value); drawTriangleLab(); });

  ['normal', 'rotate', 'flip'].forEach((mode) => {
    $('btn-orient-' + mode).addEventListener('click', () => {
      triState.orient = mode;
      ['normal', 'rotate', 'flip'].forEach((m) => $('btn-orient-' + m).classList.remove('active-pill'));
      $('btn-orient-' + mode).classList.add('active-pill');
      drawTriangleLab();
    });
  });

  document.querySelectorAll('.pair-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.pair-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      triState.highlight = chip.getAttribute('data-hl') || 'all';
      drawTriangleLab();
    });
  });

  // ---------- SUBLAB 1.2: NESTED / BOWTIE EXPLORER ----------
  const nestedState = {
    type: 'nested', // nested | bowtie
    explode: 0, // 0..100
    k: 0.55
  };

  function drawNestedLab() {
    const svg = $('svg-nested');
    svg.innerHTML = '';
    const t = nestedState.explode / 100;
    const k = nestedState.k;
    $('val-explode').textContent = nestedState.explode + '%';
    $('val-nested-k').textContent = fmt(k, 2);

    if (nestedState.type === 'nested') {
      $('label-nested-ratio').innerHTML = 'สัดส่วน $\\frac{AD}{AB}$';
      renderMath($('label-nested-ratio'));

      // Base large triangle ABC
      const shiftBig = t * 145;
      const shiftSmall = -t * 170;

      const A = { x: 380, y: 55 };
      const B = { x: 225, y: 330 };
      const C = { x: 545, y: 330 };

      const D = { x: A.x + k * (B.x - A.x), y: A.y + k * (B.y - A.y) };
      const E = { x: A.x + k * (C.x - A.x), y: A.y + k * (C.y - A.y) };

      // Large triangle ABC (shifted right)
      const bA = { x: A.x + shiftBig, y: A.y };
      const bB = { x: B.x + shiftBig, y: B.y };
      const bC = { x: C.x + shiftBig, y: C.y };

      svg.appendChild(svgEl('polygon', {
        points: `${bA.x},${bA.y} ${bB.x},${bB.y} ${bC.x},${bC.y}`,
        fill: 'rgba(37, 99, 235, 0.08)', stroke: '#2563EB', 'stroke-width': '3'
      }));

      // Small triangle ADE (shifted left)
      const sA = { x: A.x + shiftSmall, y: A.y + t * 50 };
      const sD = { x: D.x + shiftSmall, y: D.y + t * 50 };
      const sE = { x: E.x + shiftSmall, y: E.y + t * 50 };

      svg.appendChild(svgEl('polygon', {
        points: `${sA.x},${sA.y} ${sD.x},${sD.y} ${sE.x},${sE.y}`,
        fill: 'rgba(5, 150, 105, 0.14)', stroke: '#059669', 'stroke-width': '3'
      }));

      // Parallel markers
      svg.appendChild(svgEl('text', {
        x: (bB.x + bC.x) / 2, y: bB.y + 24, 'text-anchor': 'middle',
        fill: '#2563EB', 'font-size': '14', 'font-weight': '700'
      }, '△ABC (รูปใหญ่)'));

      svg.appendChild(svgEl('text', {
        x: (sD.x + sE.x) / 2, y: sD.y + 24, 'text-anchor': 'middle',
        fill: '#059669', 'font-size': '14', 'font-weight': '700'
      }, '△ADE (รูปเล็ก)'));

      // Vertex labels
      const lbls = [
        [bA, 'A', 0, -12, '#2563EB'], [bB, 'B', -14, 14, '#2563EB'], [bC, 'C', 14, 14, '#2563EB'],
        [sA, t > 0.15 ? 'A' : '', 0, -12, '#059669'], [sD, 'D', -16, 4, '#059669'], [sE, 'E', 16, 4, '#059669']
      ];
      lbls.forEach(([pt, txt, ox, oy, col]) => {
        if (!txt) return;
        svg.appendChild(svgEl('circle', { cx: pt.x, cy: pt.y, r: '4', fill: col }));
        svg.appendChild(svgEl('text', {
          x: pt.x + ox, y: pt.y + oy, 'text-anchor': 'middle',
          fill: 'currentColor', 'font-size': '14', 'font-weight': '700'
        }, txt));
      });

      const AB = 10, AC = 12, BC = 11;
      const AD = AB * k, AE = AC * k, DE = BC * k;
      $('nested-tip').innerHTML =
        '<strong>จุดที่มักพลาด:</strong> ด้าน $AD$ ของ $\\triangle ADE$ สมนัยกับด้านเต็ม <strong>$AB$</strong> ($AD + DB$) ไม่ใช่แค่ช่วง $DB$!';

      $('nested-table-wrap').innerHTML = `
        <table class="data-table">
          <thead><tr><th>มุม / ด้านของ $\\triangle ADE$</th><th>สมนัยกับ $\\triangle ABC$</th><th>เหตุผล</th></tr></thead>
          <tbody>
            <tr><td>$\\hat{A}$</td><td>$\\hat{A}$</td><td>มุมร่วม</td></tr>
            <tr><td>$\\hat{ADE}$</td><td>$\\hat{B}$</td><td>มุมสมนัย ($DE \\parallel BC$)</td></tr>
            <tr><td>$\\hat{AED}$</td><td>$\\hat{C}$</td><td>มุมสมนัย ($DE \\parallel BC$)</td></tr>
            <tr><td>$AD = ${fmt(AD, 2)}$</td><td>$AB = ${AB}$</td><td>$\\frac{AD}{AB} = ${fmt(k, 2)}$</td></tr>
            <tr><td>$DE = ${fmt(DE, 2)}$</td><td>$BC = ${BC}$</td><td>$\\frac{DE}{BC} = ${fmt(k, 2)}$</td></tr>
          </tbody>
        </table>
      `;
    } else {
      // Bowtie mode: AB // DE, intersecting at C
      $('label-nested-ratio').innerHTML = 'สัดส่วน $\\frac{CE}{CA} = \\frac{CD}{CB}$';
      renderMath($('label-nested-ratio'));

      const C0 = { x: 380, y: 195 };
      const A0 = { x: 215, y: 75 };
      const B0 = { x: 235, y: 315 };
      // E is on extension of AC through C, D on BC through C
      const E0 = { x: C0.x + k * (C0.x - A0.x), y: C0.y + k * (C0.y - A0.y) };
      const D0 = { x: C0.x + k * (C0.x - B0.x), y: C0.y + k * (C0.y - B0.y) };

      const shiftL = -t * 75;
      const shiftR = t * 75;

      const lA = { x: A0.x + shiftL, y: A0.y };
      const lB = { x: B0.x + shiftL, y: B0.y };
      const lC = { x: C0.x + shiftL, y: C0.y };

      const rC = { x: C0.x + shiftR, y: C0.y };
      const rD = { x: D0.x + shiftR, y: D0.y };
      const rE = { x: E0.x + shiftR, y: E0.y };

      svg.appendChild(svgEl('polygon', {
        points: `${lA.x},${lA.y} ${lB.x},${lB.y} ${lC.x},${lC.y}`,
        fill: 'rgba(37, 99, 235, 0.10)', stroke: '#2563EB', 'stroke-width': '3'
      }));

      svg.appendChild(svgEl('polygon', {
        points: `${rC.x},${rC.y} ${rD.x},${rD.y} ${rE.x},${rE.y}`,
        fill: 'rgba(217, 119, 6, 0.15)', stroke: '#D97706', 'stroke-width': '3'
      }));

      const lbls = [
        [lA, 'A', -14, -6, '#2563EB'], [lB, 'B', -14, 14, '#2563EB'], [lC, 'C', 0, -14, '#2563EB'],
        [rC, t > 0.15 ? 'C' : '', 0, 22, '#D97706'], [rD, 'D', 14, -6, '#D97706'], [rE, 'E', 14, 14, '#D97706']
      ];
      lbls.forEach(([pt, txt, ox, oy, col]) => {
        if (!txt) return;
        svg.appendChild(svgEl('circle', { cx: pt.x, cy: pt.y, r: '4', fill: col }));
        svg.appendChild(svgEl('text', {
          x: pt.x + ox, y: pt.y + oy, 'text-anchor': 'middle',
          fill: 'currentColor', 'font-size': '14', 'font-weight': '700'
        }, txt));
      });

      $('nested-tip').innerHTML =
        '<strong>จุดสังเกต:</strong> เส้น $AB \\parallel DE$ ทำให้ได้<strong>มุมแย้งเท่ากัน</strong> ($\hat{A}=\\hat{E}$ และ $\\hat{B}=\\hat{D}$) ดังนั้นต้องจับคู่ด้านที่อยู่ตรงข้ามมุมที่เท่ากัน!';

      $('nested-table-wrap').innerHTML = `
        <table class="data-table">
          <thead><tr><th>มุม / ด้านของ $\\triangle EDC$</th><th>สมนัยกับ $\\triangle ABC$</th><th>เหตุผล</th></tr></thead>
          <tbody>
            <tr><td>$\\hat{ECD}$</td><td>$\\hat{ACB}$</td><td>มุมตรงข้าม</td></tr>
            <tr><td>$\\hat{E}$</td><td>$\\hat{A}$</td><td>มุมแย้ง ($AB \\parallel DE$)</td></tr>
            <tr><td>$\\hat{D}$</td><td>$\\hat{B}$</td><td>มุมแย้ง ($AB \\parallel DE$)</td></tr>
            <tr><td>ด้าน $CD$ (ตรงข้าม $\\hat{E}$)</td><td>ด้าน $CB$ (ตรงข้าม $\\hat{A}$)</td><td>อยู่ตรงข้ามมุมที่เท่ากัน</td></tr>
            <tr><td>ด้าน $DE$ (ตรงข้าม $\\hat{C}$)</td><td>ด้าน $AB$ (ตรงข้าม $\\hat{C}$)</td><td>อยู่ตรงข้ามมุมตรงข้าม</td></tr>
          </tbody>
        </table>
      `;
    }
    renderMath($('lab-nested'));
  }

  $('slider-explode').addEventListener('input', (e) => { nestedState.explode = parseInt(e.target.value, 10); drawNestedLab(); });
  $('slider-nested-k').addEventListener('input', (e) => { nestedState.k = parseFloat(e.target.value); drawNestedLab(); });
  $('btn-explode-toggle').addEventListener('click', () => {
    nestedState.explode = nestedState.explode < 50 ? 100 : 0;
    $('slider-explode').value = nestedState.explode;
    drawNestedLab();
  });
  $('btn-mode-nested').addEventListener('click', () => {
    nestedState.type = 'nested';
    $('btn-mode-nested').classList.add('active-pill');
    $('btn-mode-bowtie').classList.remove('active-pill');
    drawNestedLab();
  });
  $('btn-mode-bowtie').addEventListener('click', () => {
    nestedState.type = 'bowtie';
    $('btn-mode-bowtie').classList.add('active-pill');
    $('btn-mode-nested').classList.remove('active-pill');
    drawNestedLab();
  });

  // ---------- SUBLAB 1.3: SHADOW & MIRROR LAB ----------
  const shadowState = lessonExamples.shadowState();

  function drawShadowLab() {
    const svg = $('svg-shadow');
    svg.innerHTML = '';

    const H = shadowState.H;
    const h = shadowState.h;
    const s = shadowState.s;
    const S = (H / h) * s; // proportional shadow or distance from mirror to object

    $('val-H').textContent = shadowState.hideH ? '? ม.' : fmt(H, 1) + ' ม.';
    $('val-h').textContent = fmt(h, 1) + ' ม.';
    $('val-s').textContent = fmt(s, 1) + ' ม.';

    const groundY = 335;
    // Ground
    svg.appendChild(svgEl('line', { x1: 30, y1: groundY, x2: 730, y2: groundY, stroke: '#64748B', 'stroke-width': '3' }));

    const pxPerM = Math.min(20, 230 / Math.max(H, 6));

    if (shadowState.method === 'shadow') {
      $('label-dist-small').innerHTML = 'ความยาวเงาคน ($s$)';
      renderMath($('label-dist-small'));

      const objX = 110;
      const objH = H * pxPerM;
      const objS = Math.min(270, S * pxPerM * 0.85);
      const perX = 460;
      const perH = h * pxPerM;
      const perS = s * pxPerM * 0.85;

      // Sun
      svg.appendChild(svgEl('circle', { cx: 65, cy: 55, r: '22', fill: '#FBBF24' }));

      // Object (Tree or Flagpole)
      if (shadowState.obj === 'tree') {
        svg.appendChild(svgEl('rect', { x: objX - 7, y: groundY - objH * 0.45, width: 14, height: objH * 0.45, fill: '#92400E' }));
        svg.appendChild(svgEl('circle', { cx: objX, cy: groundY - objH * 0.68, r: Math.max(22, objH * 0.34), fill: '#10B981', 'fill-opacity': '0.85' }));
      } else {
        svg.appendChild(svgEl('line', { x1: objX, y1: groundY, x2: objX, y2: groundY - objH, stroke: '#475569', 'stroke-width': '4' }));
        svg.appendChild(svgEl('polygon', { points: `${objX},${groundY - objH} ${objX + 42},${groundY - objH + 14} ${objX},${groundY - objH + 28}`, fill: '#E11D48' }));
      }

      // Large triangle (Object + shadow)
      svg.appendChild(svgEl('polygon', {
        points: `${objX},${groundY} ${objX + objS},${groundY} ${objX},${groundY - objH}`,
        fill: 'rgba(37, 99, 235, 0.10)', stroke: '#2563EB', 'stroke-width': '2.5', 'stroke-dasharray': '6 4'
      }));

      // Shadow bar on ground
      svg.appendChild(svgEl('line', { x1: objX, y1: groundY + 4, x2: objX + objS, y2: groundY + 4, stroke: '#2563EB', 'stroke-width': '5' }));

      // Person
      svg.appendChild(svgEl('line', { x1: perX, y1: groundY, x2: perX, y2: groundY - perH + 10, stroke: '#0F172A', 'stroke-width': '4' }));
      svg.appendChild(svgEl('circle', { cx: perX, cy: groundY - perH + 6, r: '7', fill: '#0F172A' }));

      // Small triangle (Person + shadow)
      svg.appendChild(svgEl('polygon', {
        points: `${perX},${groundY} ${perX + perS},${groundY} ${perX},${groundY - perH}`,
        fill: 'rgba(5, 150, 105, 0.14)', stroke: '#059669', 'stroke-width': '2.5', 'stroke-dasharray': '6 4'
      }));
      svg.appendChild(svgEl('line', { x1: perX, y1: groundY + 4, x2: perX + perS, y2: groundY + 4, stroke: '#059669', 'stroke-width': '5' }));

      // Labels
      svg.appendChild(svgEl('text', { x: objX - 18, y: groundY - objH / 2, 'text-anchor': 'end', fill: '#2563EB', 'font-size': '14', 'font-weight': '700' },
        shadowState.hideH ? 'H = ?' : `H = ${fmt(H, 1)} ม.`));
      svg.appendChild(svgEl('text', { x: objX + objS / 2, y: groundY + 26, 'text-anchor': 'middle', fill: '#2563EB', 'font-size': '14', 'font-weight': '700' },
        `เงา S = ${fmt(S, 2)} ม.`));
      svg.appendChild(svgEl('text', { x: perX - 14, y: groundY - perH / 2, 'text-anchor': 'end', fill: '#059669', 'font-size': '13.5', 'font-weight': '700' },
        `h = ${fmt(h, 1)} ม.`));
      svg.appendChild(svgEl('text', { x: perX + perS / 2, y: groundY + 26, 'text-anchor': 'middle', fill: '#059669', 'font-size': '13.5', 'font-weight': '700' },
        `เงา s = ${fmt(s, 1)} ม.`));

      $('readout-shadow').innerHTML = shadowState.hideH
        ? `<p style="margin:0 0 6px;">วัดเงาวัตถุได้ $S = ${fmt(S, 2)}\\text{ ม.}$ และเงาคน $s = ${fmt(s, 1)}\\text{ ม.}$</p>` +
          `$$\\frac{H}{${fmt(h, 1)}} = \\frac{${fmt(S, 2)}}{${fmt(s, 1)}} \\implies H = ?$$`
        : `<p style="margin:0 0 6px;">วัดเงาวัตถุได้ $S = ${fmt(S, 2)}\\text{ ม.}$ และเงาคน $s = ${fmt(s, 1)}\\text{ ม.}$</p>` +
          `$$\\frac{H}{h} = \\frac{S}{s} \\implies \\frac{H}{${fmt(h, 1)}} = \\frac{${fmt(S, 2)}}{${fmt(s, 1)}} \\implies H = ${fmt(H, 1)}\\text{ ม.}$$`;
    } else {
      // Mirror method
      $('label-dist-small').innerHTML = 'ระยะจากคนถึงกระจก ($d_1$)';
      renderMath($('label-dist-small'));

      const objX = 120;
      const objH = H * pxPerM;
      const mirX = 430;
      const perX = 590;
      const perH = h * pxPerM;

      // Object
      if (shadowState.obj === 'tree') {
        svg.appendChild(svgEl('rect', { x: objX - 7, y: groundY - objH * 0.45, width: 14, height: objH * 0.45, fill: '#92400E' }));
        svg.appendChild(svgEl('circle', { cx: objX, cy: groundY - objH * 0.68, r: Math.max(22, objH * 0.34), fill: '#10B981', 'fill-opacity': '0.85' }));
      } else {
        svg.appendChild(svgEl('line', { x1: objX, y1: groundY, x2: objX, y2: groundY - objH, stroke: '#475569', 'stroke-width': '4' }));
        svg.appendChild(svgEl('polygon', { points: `${objX},${groundY - objH} ${objX + 42},${groundY - objH + 14} ${objX},${groundY - objH + 28}`, fill: '#E11D48' }));
      }

      // Mirror on ground
      svg.appendChild(svgEl('rect', { x: mirX - 18, y: groundY - 4, width: 36, height: 6, rx: 2, fill: '#38BDF8', stroke: '#0284C7', 'stroke-width': '1.5' }));
      svg.appendChild(svgEl('text', { x: mirX, y: groundY + 42, 'text-anchor': 'middle', fill: '#0284C7', 'font-size': '13', 'font-weight': '700' }, 'กระจกเงา'));

      // Person
      svg.appendChild(svgEl('line', { x1: perX, y1: groundY, x2: perX, y2: groundY - perH + 10, stroke: '#0F172A', 'stroke-width': '4' }));
      svg.appendChild(svgEl('circle', { cx: perX, cy: groundY - perH + 6, r: '7', fill: '#0F172A' }));

      // Two similar triangles meeting at mirror
      svg.appendChild(svgEl('polygon', {
        points: `${objX},${groundY} ${mirX},${groundY} ${objX},${groundY - objH}`,
        fill: 'rgba(37, 99, 235, 0.10)', stroke: '#2563EB', 'stroke-width': '2.5', 'stroke-dasharray': '6 4'
      }));
      svg.appendChild(svgEl('polygon', {
        points: `${perX},${groundY} ${mirX},${groundY} ${perX},${groundY - perH}`,
        fill: 'rgba(5, 150, 105, 0.14)', stroke: '#059669', 'stroke-width': '2.5', 'stroke-dasharray': '6 4'
      }));

      // Labels
      svg.appendChild(svgEl('text', { x: objX - 16, y: groundY - objH / 2, 'text-anchor': 'end', fill: '#2563EB', 'font-size': '14', 'font-weight': '700' },
        shadowState.hideH ? 'H = ?' : `H = ${fmt(H, 1)} ม.`));
      svg.appendChild(svgEl('text', { x: (objX + mirX) / 2, y: groundY + 24, 'text-anchor': 'middle', fill: '#2563EB', 'font-size': '13.5', 'font-weight': '700' },
        `d₂ = ${fmt(S, 2)} ม.`));
      svg.appendChild(svgEl('text', { x: perX + 14, y: groundY - perH / 2, 'text-anchor': 'start', fill: '#059669', 'font-size': '13.5', 'font-weight': '700' },
        `h = ${fmt(h, 1)} ม.`));
      svg.appendChild(svgEl('text', { x: (perX + mirX) / 2, y: groundY + 24, 'text-anchor': 'middle', fill: '#059669', 'font-size': '13.5', 'font-weight': '700' },
        `d₁ = ${fmt(s, 1)} ม.`));

      $('readout-shadow').innerHTML = shadowState.hideH
        ? `<p style="margin:0 0 6px;">มุมตกกระทบ = มุมสะท้อน ทำให้เกิดสามเหลี่ยมคล้าย</p>` +
          `$$\\frac{H}{${fmt(h, 1)}} = \\frac{${fmt(S, 2)}}{${fmt(s, 1)}} \\implies H = ?$$`
        : `<p style="margin:0 0 6px;">มุมตกกระทบ = มุมสะท้อน ทำให้เกิดสามเหลี่ยมคล้าย</p>` +
          `$$\\frac{H}{h} = \\frac{d_2}{d_1} \\implies \\frac{H}{${fmt(h, 1)}} = \\frac{${fmt(S, 2)}}{${fmt(s, 1)}} \\implies H = ${fmt(H, 1)}\\text{ ม.}$$`;
    }
    renderMath($('lab-shadow'));
  }

  $('slider-H').addEventListener('input', (e) => { shadowState.H = parseFloat(e.target.value); drawShadowLab(); });
  $('slider-h').addEventListener('input', (e) => { shadowState.h = parseFloat(e.target.value); drawShadowLab(); });
  $('slider-s').addEventListener('input', (e) => { shadowState.s = parseFloat(e.target.value); drawShadowLab(); });

  $('btn-app-shadow').addEventListener('click', () => {
    shadowState.method = 'shadow';
    $('btn-app-shadow').classList.add('active-pill');
    $('btn-app-mirror').classList.remove('active-pill');
    drawShadowLab();
  });
  $('btn-app-mirror').addEventListener('click', () => {
    shadowState.method = 'mirror';
    $('btn-app-mirror').classList.add('active-pill');
    $('btn-app-shadow').classList.remove('active-pill');
    drawShadowLab();
  });
  $('btn-obj-tree').addEventListener('click', () => {
    shadowState.obj = 'tree';
    $('btn-obj-tree').classList.add('active-pill');
    $('btn-obj-flag').classList.remove('active-pill');
    drawShadowLab();
  });
  $('btn-obj-flag').addEventListener('click', () => {
    shadowState.obj = 'flag';
    $('btn-obj-flag').classList.add('active-pill');
    $('btn-obj-tree').classList.remove('active-pill');
    drawShadowLab();
  });
  $('btn-hide-height').addEventListener('click', () => {
    shadowState.hideH = !shadowState.hideH;
    $('btn-hide-height').classList.toggle('active-pill', shadowState.hideH);
    $('btn-hide-height').textContent = shadowState.hideH ? '👁️ แสดงความสูง H' : '👁️ ซ่อนความสูง H เพื่อให้นักเรียนคำนวณ';
    drawShadowLab();
  });

  // ---------- MODE 2: CLASSROOM QUIZ BANK ----------
  const quizBank = [
    {
      cat: 'check',
      topic: 'ตรวจสอบความคล้าย (ม.ม.ม.)',
      question: 'กำหนดให้ $\\triangle ABC$ มี $\\hat{A} = 50^\\circ, \\hat{B} = 70^\\circ$ และ $\\triangle DEF$ มี $\\hat{E} = 70^\\circ, \\hat{F} = 60^\\circ$ รูปสามเหลี่ยมทั้งสองคล้ายกันหรือไม่ เพราะเหตุใด',
      answer: '<strong>คล้ายกัน ($\triangle ABC \sim \triangle DEF$)</strong> ด้วยเงื่อนไข <strong>ม.ม.ม.</strong>',
      steps: 'ใน $\\triangle ABC$ มุม $\\hat{C} = 180^\\circ - 50^\\circ - 70^\\circ = 60^\\circ$<br>ใน $\\triangle DEF$ มุม $\\hat{D} = 180^\\circ - 70^\\circ - 60^\\circ = 50^\\circ$<br>จะได้ $\\hat{A}=\\hat{D}=50^\\circ$, $\\hat{B}=\\hat{E}=70^\\circ$, $\\hat{C}=\\hat{F}=60^\\circ$',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="50,260 220,260 155,95" fill="rgba(37,99,235,0.12)" stroke="#2563EB" stroke-width="3"/>
          <text x="42" y="280" fill="currentColor" font-size="15" font-weight="700">A (50°)</text>
          <text x="205" y="280" fill="currentColor" font-size="15" font-weight="700">B (70°)</text>
          <text x="148" y="82" fill="currentColor" font-size="15" font-weight="700">C</text>
          <polygon points="310,275 540,275 452,55" fill="rgba(5,150,105,0.12)" stroke="#059669" stroke-width="3"/>
          <text x="302" y="296" fill="currentColor" font-size="15" font-weight="700">D</text>
          <text x="520" y="296" fill="currentColor" font-size="15" font-weight="700">E (70°)</text>
          <text x="438" y="42" fill="currentColor" font-size="15" font-weight="700">F (60°)</text>
        `;
      }
    },
    {
      cat: 'check',
      topic: 'ตรวจสอบความคล้าย (ด.ด.ด.)',
      question: 'กำหนดความยาวด้านของ $\\triangle PQR$ คือ $3, 4, 6$ และ $\\triangle XYZ$ คือ $6, 8, 12$ รูปสามเหลี่ยมทั้งสองคล้ายกันหรือไม่',
      answer: '<strong>คล้ายกัน ($\triangle PQR \sim \triangle XYZ$)</strong> ด้วยเงื่อนไข <strong>ด.ด.ด.</strong>',
      steps: 'เรียงด้านจากสั้นไปยาวแล้วเทียบอัตราส่วน:<br>$$\\frac{3}{6} = \\frac{1}{2},\\quad \\frac{4}{8} = \\frac{1}{2},\\quad \\frac{6}{12} = \\frac{1}{2}$$<br>อัตราส่วนด้านคู่ที่สมนัยกันเท่ากันทั้ง 3 คู่',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="60,250 200,250 110,130" fill="rgba(124,58,237,0.12)" stroke="#7C3AED" stroke-width="3"/>
          <text x="130" y="272" fill="currentColor" font-size="15" font-weight="700">6</text>
          <text x="72" y="185" fill="currentColor" font-size="15" font-weight="700">3</text>
          <text x="165" y="185" fill="currentColor" font-size="15" font-weight="700">4</text>
          <polygon points="270,275 535,275 365,55" fill="rgba(124,58,237,0.12)" stroke="#7C3AED" stroke-width="3"/>
          <text x="400" y="298" fill="currentColor" font-size="15" font-weight="700">12</text>
          <text x="300" y="160" fill="currentColor" font-size="15" font-weight="700">6</text>
          <text x="460" y="160" fill="currentColor" font-size="15" font-weight="700">8</text>
        `;
      }
    },
    {
      cat: 'check',
      topic: 'ตรวจสอบความคล้าย (ด.ม.ด.)',
      question: 'ตรวจสอบว่า $\\triangle ABC$ และ $\\triangle DEF$ คล้ายกันหรือไม่ เมื่อ $\\hat{B} = \\hat{E} = 60^\\circ$, $AB = 4, BC = 6$ และ $DE = 6, EF = 9$',
      answer: '<strong>คล้ายกัน ($\triangle ABC \sim \triangle DEF$)</strong> ด้วยเงื่อนไข <strong>ด.ม.ด.</strong>',
      steps: '$$\\frac{AB}{DE} = \\frac{4}{6} = \\frac{2}{3},\\quad \\frac{BC}{EF} = \\frac{6}{9} = \\frac{2}{3}$$<br>และมุมระหว่างด้านทั้งสองคือ $\\hat{B} = \\hat{E} = 60^\\circ$',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="60,255 210,255 120,120" fill="rgba(5,150,105,0.12)" stroke="#059669" stroke-width="3"/>
          <text x="135" y="276" fill="currentColor" font-size="15" font-weight="700">BC = 6</text>
          <text x="65" y="185" fill="currentColor" font-size="15" font-weight="700">4</text>
          <text x="58" y="244" fill="#E11D48" font-size="14" font-weight="700">60°</text>
          <polygon points="280,270 520,270 375,75" fill="rgba(5,150,105,0.12)" stroke="#059669" stroke-width="3"/>
          <text x="400" y="294" fill="currentColor" font-size="15" font-weight="700">EF = 9</text>
          <text x="305" y="165" fill="currentColor" font-size="15" font-weight="700">6</text>
          <text x="295" y="256" fill="#E11D48" font-size="14" font-weight="700">60°</text>
        `;
      }
    },
    {
      cat: 'check',
      topic: 'กับดัก! ตรวจสอบความคล้าย',
      question: 'กำหนด $\\triangle ABC$ มีด้านยาว $4, 5, 6$ และ $\\triangle DEF$ มีด้านยาว $8, 10, 15$ รูปสามเหลี่ยมทั้งสองคล้ายกันหรือไม่',
      answer: '<strong>ไม่คล้ายกัน</strong>',
      steps: 'ตรวจสอบอัตราส่วนด้าน:<br>$$\\frac{4}{8} = \\frac{1}{2},\\quad \\frac{5}{10} = \\frac{1}{2},\\quad \\text{แต่ } \\frac{6}{15} = \\frac{2}{5} \\neq \\frac{1}{2}$$<br>อัตราส่วนด้านไม่เท่ากันทั้ง 3 คู่ จึงไม่คล้ายกัน',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="55,250 205,250 135,120" fill="rgba(225,29,72,0.10)" stroke="#E11D48" stroke-width="3"/>
          <text x="130" y="274" fill="currentColor" font-size="15" font-weight="700">6</text>
          <text x="76" y="180" fill="currentColor" font-size="15" font-weight="700">4</text>
          <text x="178" y="180" fill="currentColor" font-size="15" font-weight="700">5</text>
          <polygon points="270,270 550,270 400,75" fill="rgba(225,29,72,0.10)" stroke="#E11D48" stroke-width="3"/>
          <text x="410" y="295" fill="currentColor" font-size="15" font-weight="700">15</text>
          <text x="315" y="165" fill="currentColor" font-size="15" font-weight="700">8</text>
          <text x="485" y="165" fill="currentColor" font-size="15" font-weight="700">10</text>
        `;
      }
    },
    {
      cat: 'missing',
      topic: 'หาความยาวด้านที่หายไป $x$',
      question: 'กำหนด $\\triangle ABC \\sim \\triangle DEF$ โดย $AB = 6, BC = 8$ และ $DE = 9$ จงหาความยาวของ $EF$ ($x$)',
      answer: '$x = 12$ หน่วย',
      steps: '$$\\frac{DE}{AB} = \\frac{EF}{BC} \\implies \\frac{9}{6} = \\frac{x}{8} \\implies x = \\frac{9 \\times 8}{6} = 12$$',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="60,255 210,255 110,125" fill="rgba(37,99,235,0.12)" stroke="#2563EB" stroke-width="3"/>
          <text x="135" y="278" fill="currentColor" font-size="15" font-weight="700">BC = 8</text>
          <text x="64" y="185" fill="currentColor" font-size="15" font-weight="700">AB = 6</text>
          <polygon points="290,275 515,275 365,80" fill="rgba(37,99,235,0.12)" stroke="#2563EB" stroke-width="3"/>
          <text x="405" y="298" fill="#E11D48" font-size="16" font-weight="700">EF = x</text>
          <text x="304" y="172" fill="currentColor" font-size="15" font-weight="700">DE = 9</text>
        `;
      }
    },
    {
      cat: 'missing',
      topic: 'สามเหลี่ยมซ้อนกัน (ระวังความยาวด้านเต็ม!)',
      question: 'ใน $\\triangle ABC$ มี $DE \\parallel BC$ ถ้า $AD = 4, DB = 6$ และ $DE = 5$ จงหาความยาวของ $BC$ ($x$)',
      answer: '$x = 12.5$ หน่วย',
      steps: '$\\triangle ADE \\sim \\triangle ABC$ และ $AB = AD + DB = 4 + 6 = 10$<br>$$\\frac{AD}{AB} = \\frac{DE}{BC} \\implies \\frac{4}{10} = \\frac{5}{x} \\implies x = \\frac{50}{4} = 12.5$$',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="300,45 140,295 460,295" fill="rgba(37,99,235,0.08)" stroke="#2563EB" stroke-width="3"/>
          <line x1="228" y1="158" x2="372" y2="158" stroke="#059669" stroke-width="3.5"/>
          <text x="296" y="34" fill="currentColor" font-size="15" font-weight="700">A</text>
          <text x="122" y="305" fill="currentColor" font-size="15" font-weight="700">B</text>
          <text x="472" y="305" fill="currentColor" font-size="15" font-weight="700">C</text>
          <text x="208" y="156" fill="currentColor" font-size="15" font-weight="700">D</text>
          <text x="385" y="156" fill="currentColor" font-size="15" font-weight="700">E</text>
          <text x="242" y="108" fill="#059669" font-size="15" font-weight="700">4</text>
          <text x="165" y="232" fill="#2563EB" font-size="15" font-weight="700">6</text>
          <text x="300" y="148" fill="#059669" font-size="15" font-weight="700">5</text>
          <text x="300" y="320" fill="#E11D48" font-size="16" font-weight="700">x</text>
        `;
      }
    },
    {
      cat: 'missing',
      topic: 'สามเหลี่ยมแบบผีเสื้อ (Bowtie)',
      question: 'เส้นตรง $AE$ และ $BD$ ตัดกันที่จุด $C$ โดย $AB \\parallel DE$ ถ้า $AC = 6, CE = 9, AB = 8$ จงหา $DE$ ($x$)',
      answer: '$x = 12$ หน่วย',
      steps: '$\\triangle ABC \\sim \\triangle EDC$ (มุมตรงข้ามและมุมแย้งเท่ากัน)<br>$$\\frac{AB}{DE} = \\frac{AC}{CE} \\implies \\frac{8}{x} = \\frac{6}{9} \\implies x = \\frac{8 \\times 9}{6} = 12$$',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="120,75 120,275 300,175" fill="rgba(37,99,235,0.10)" stroke="#2563EB" stroke-width="3"/>
          <polygon points="300,175 480,75 480,275" fill="rgba(217,119,6,0.14)" stroke="#D97706" stroke-width="3"/>
          <text x="102" y="75" fill="currentColor" font-size="15" font-weight="700">A</text>
          <text x="102" y="280" fill="currentColor" font-size="15" font-weight="700">B</text>
          <text x="296" y="155" fill="currentColor" font-size="15" font-weight="700">C</text>
          <text x="492" y="75" fill="currentColor" font-size="15" font-weight="700">D</text>
          <text x="492" y="280" fill="currentColor" font-size="15" font-weight="700">E</text>
          <text x="95" y="180" fill="#2563EB" font-size="15" font-weight="700">8</text>
          <text x="215" y="115" fill="#2563EB" font-size="15" font-weight="700">6</text>
          <text x="390" y="245" fill="#D97706" font-size="15" font-weight="700">9</text>
          <text x="495" y="180" fill="#E11D48" font-size="16" font-weight="700">x</text>
        `;
      }
    },
    {
      cat: 'missing',
      topic: 'อัตราส่วนพื้นที่ ($k^2$)',
      question: 'กำหนด $\\triangle ABC \\sim \\triangle DEF$ โดยมีด้านสมนัย $AB = 3$ ซม. และ $DE = 9$ ซม. ถ้า $\\triangle ABC$ มีพื้นที่ $10\\text{ ตร.ซม.}$ แล้ว $\\triangle DEF$ มีพื้นที่เท่าใด',
      answer: '$90\\text{ ตร.ซม.}$',
      steps: 'อัตราส่วนความยาวด้าน $k = \\frac{DE}{AB} = \\frac{9}{3} = 3$<br>อัตราส่วนพื้นที่ $= k^2 = 3^2 = 9$<br>ดังนั้น พื้นที่ $\\triangle DEF = 10 \\times 9 = 90\\text{ ตร.ซม.}$',
      draw: (svg) => {
        svg.innerHTML = `
          <polygon points="75,245 185,245 130,150" fill="rgba(37,99,235,0.16)" stroke="#2563EB" stroke-width="3"/>
          <text x="130" y="220" text-anchor="middle" fill="currentColor" font-size="14" font-weight="700">พื้นที่ 10</text>
          <text x="130" y="268" text-anchor="middle" fill="currentColor" font-size="14" font-weight="700">AB = 3</text>
          <polygon points="270,275 530,275 400,50" fill="rgba(5,150,105,0.16)" stroke="#059669" stroke-width="3"/>
          <text x="400" y="205" text-anchor="middle" fill="#E11D48" font-size="16" font-weight="700">พื้นที่ = ?</text>
          <text x="400" y="298" text-anchor="middle" fill="currentColor" font-size="14" font-weight="700">DE = 9</text>
        `;
      }
    },
    {
      cat: 'app',
      topic: 'โจทย์วัดความสูงเสาธงจากเงา',
      question: 'นักเรียนสูง $1.5$ เมตร ยืนกลางแดดทอดเงายาว $2$ เมตร ในเวลาเดียวกัน เสาธงทอดเงายาว $12$ เมตร เสาธงสูงกี่เมตร',
      answer: '$9$ เมตร',
      steps: '$$\\frac{\\text{ความสูงเสาธง}}{1.5} = \\frac{12}{2} = 6 \\implies \\text{ความสูงเสาธง} = 1.5 \\times 6 = 9\\text{ เมตร}$$',
      draw: (svg) => {
        svg.innerHTML = `
          <line x1="40" y1="280" x2="560" y2="280" stroke="#64748B" stroke-width="3"/>
          <line x1="110" y1="280" x2="110" y2="75" stroke="#2563EB" stroke-width="4"/>
          <polygon points="110,75 155,90 110,105" fill="#E11D48"/>
          <line x1="110" y1="280" x2="310" y2="280" stroke="#2563EB" stroke-width="4"/>
          <line x1="110" y1="75" x2="310" y2="280" stroke="#2563EB" stroke-width="2" stroke-dasharray="5 4"/>
          <text x="95" y="180" text-anchor="end" fill="#E11D48" font-size="16" font-weight="700">H = ?</text>
          <text x="210" y="304" text-anchor="middle" fill="#2563EB" font-size="15" font-weight="700">เงา 12 ม.</text>

          <line x1="400" y1="280" x2="400" y2="215" stroke="#059669" stroke-width="4"/>
          <circle cx="400" cy="210" r="7" fill="#059669"/>
          <line x1="400" y1="280" x2="480" y2="280" stroke="#059669" stroke-width="4"/>
          <line x1="400" y1="210" x2="480" y2="280" stroke="#059669" stroke-width="2" stroke-dasharray="5 4"/>
          <text x="385" y="248" text-anchor="end" fill="#059669" font-size="14" font-weight="700">1.5 ม.</text>
          <text x="440" y="304" text-anchor="middle" fill="#059669" font-size="14" font-weight="700">เงา 2 ม.</text>
        `;
      }
    },
    {
      cat: 'app',
      topic: 'โจทย์วัดความสูงด้วยกระจกเงา',
      question: 'วางกระจกเงาราบบนพื้นห่างจากตึก $15$ เมตร คนสายตาสูง $1.6$ เมตร ยืนห่างจากกระจก $2$ เมตร มองเห็นยอดตึกในกระจกพอดี ตึกสูงกี่เมตร',
      answer: '$12$ เมตร',
      steps: 'มุมตกกระทบ $=$ มุมสะท้อน ทำให้สามเหลี่ยมมุมฉากทั้งสองคล้ายกัน<br>$$\\frac{H}{1.6} = \\frac{15}{2} = 7.5 \\implies H = 1.6 \\times 7.5 = 12\\text{ เมตร}$$',
      draw: (svg) => {
        svg.innerHTML = `
          <line x1="40" y1="280" x2="560" y2="280" stroke="#64748B" stroke-width="3"/>
          <rect x="80" y="75" width="75" height="205" fill="rgba(37,99,235,0.12)" stroke="#2563EB" stroke-width="3"/>
          <rect x="360" y="274" width="32" height="6" fill="#38BDF8" stroke="#0284C7"/>
          <line x1="470" y1="280" x2="470" y2="215" stroke="#059669" stroke-width="4"/>
          <circle cx="470" cy="210" r="7" fill="#059669"/>
          <polyline points="155,75 376,276 470,210" fill="none" stroke="#E11D48" stroke-width="2.5" stroke-dasharray="5 4"/>
          <text x="65" y="180" text-anchor="end" fill="#E11D48" font-size="16" font-weight="700">H = ?</text>
          <text x="265" y="305" text-anchor="middle" fill="#2563EB" font-size="14" font-weight="700">15 ม.</text>
          <text x="425" y="305" text-anchor="middle" fill="#059669" font-size="14" font-weight="700">2 ม.</text>
          <text x="485" y="248" fill="#059669" font-size="14" font-weight="700">1.6 ม.</text>
        `;
      }
    },
    {
      cat: 'app',
      topic: 'โจทย์หาระยะทางข้ามแม่น้ำ',
      question: 'สำรวจความกว้างแม่น้ำ $AB$ โดยปักหลักที่ $C, D, E$ ให้ $AB \\parallel DE$ วัดได้ $BC = 20$ ม., $CD = 5$ ม. และ $DE = 8$ ม. แม่น้ำกว้างกี่เมตร',
      answer: '$32$ เมตร',
      steps: '$\\triangle ABC \\sim \\triangle EDC$ (แบบผีเสื้อ)<br>$$\\frac{AB}{DE} = \\frac{BC}{CD} \\implies \\frac{AB}{8} = \\frac{20}{5} = 4 \\implies AB = 32\\text{ เมตร}$$',
      draw: (svg) => {
        svg.innerHTML = `
          <rect x="40" y="65" width="520" height="105" fill="rgba(56,189,248,0.18)"/>
          <text x="300" y="122" text-anchor="middle" fill="#0284C7" font-size="14" font-weight="700">แม่น้ำ</text>
          <polygon points="180,65 180,170 290,170" fill="none" stroke="#2563EB" stroke-width="3"/>
          <polygon points="290,170 370,170 370,255" fill="rgba(217,119,6,0.15)" stroke="#D97706" stroke-width="3"/>
          <line x1="180" y1="65" x2="370" y2="255" stroke="#2563EB" stroke-width="2" stroke-dasharray="5 4"/>
          <text x="165" y="62" fill="currentColor" font-size="14" font-weight="700">A</text>
          <text x="165" y="185" fill="currentColor" font-size="14" font-weight="700">B</text>
          <text x="290" y="190" fill="currentColor" font-size="14" font-weight="700">C</text>
          <text x="378" y="170" fill="currentColor" font-size="14" font-weight="700">D</text>
          <text x="378" y="265" fill="currentColor" font-size="14" font-weight="700">E</text>
          <text x="145" y="120" fill="#E11D48" font-size="15" font-weight="700">AB = ?</text>
          <text x="235" y="190" fill="#2563EB" font-size="14" font-weight="700">20 ม.</text>
          <text x="330" y="160" fill="#D97706" font-size="14" font-weight="700">5 ม.</text>
          <text x="385" y="218" fill="#D97706" font-size="14" font-weight="700">8 ม.</text>
        `;
      }
    },
    {
      cat: 'missing',
      topic: 'โจทย์สามเหลี่ยมมุมฉากคล้าย',
      question: 'บันไดยาวพาดกำแพงสูง $x$ เมตร โดยวางห่างจากกำแพง $3$ เมตร ถ้าไม้ค้ำสูง $1.5$ เมตร ตั้งห่างจากปลายบันไดที่พื้น $1$ เมตร กำแพงสูงกี่เมตร',
      answer: '$4.5$ เมตร',
      steps: 'เป็นสามเหลี่ยมมุมฉากซ้อนกัน:<br>$$\\frac{x}{1.5} = \\frac{3}{1} \\implies x = 1.5 \\times 3 = 4.5\\text{ เมตร}$$',
      draw: (svg) => {
        svg.innerHTML = `
          <line x1="80" y1="280" x2="500" y2="280" stroke="#64748B" stroke-width="3"/>
          <polygon points="150,280 430,280 150,70" fill="rgba(37,99,235,0.08)" stroke="#2563EB" stroke-width="3"/>
          <line x1="336" y1="280" x2="336" y2="210" stroke="#059669" stroke-width="3.5"/>
          <text x="135" y="180" text-anchor="end" fill="#E11D48" font-size="16" font-weight="700">x</text>
          <text x="290" y="304" text-anchor="middle" fill="#2563EB" font-size="15" font-weight="700">3 ม.</text>
          <text x="322" y="248" text-anchor="end" fill="#059669" font-size="14" font-weight="700">1.5 ม.</text>
          <text x="385" y="268" text-anchor="middle" fill="#059669" font-size="14" font-weight="700">1 ม.</text>
        `;
      }
    }
  ];

  const quizState = {
    cat: 'all',
    filtered: quizBank.slice(),
    idx: 0,
    revealed: false
  };

  function renderQuiz() {
    const q = quizState.filtered[quizState.idx] || quizBank[0];
    $('quiz-badge').textContent = `ข้อที่ ${quizState.idx + 1} / ${quizState.filtered.length}`;
    $('quiz-topic').textContent = q.topic;
    $('quiz-question').innerHTML = q.question;
    q.draw($('svg-quiz'));

    const btn = $('btn-quiz-toggle');
    const area = $('quiz-answer-area');

    if (!quizState.revealed) {
      btn.textContent = '👁️ เฉลยคำตอบ (Space)';
      area.innerHTML = `
        <div class="answer-mask">
          <div style="font-size:1.05rem;font-weight:700;margin-bottom:4px;">ซ่อนคำตอบอยู่</div>
          <div style="font-size:0.9rem;color:var(--text-muted);">ให้นักเรียนคิดคำตอบก่อน แล้วกด <span class="kbd">Space</span> หรือปุ่มด้านบนเพื่อเฉลย</div>
        </div>
      `;
    } else {
      btn.textContent = '🙈 ซ่อนคำตอบ (Space)';
      area.innerHTML = `
        <div class="answer-reveal">
          <div style="font-size:1.1rem;margin-bottom:8px;">คำตอบ: ${q.answer}</div>
          <div style="font-size:0.95rem;border-top:1px solid rgba(5,150,105,0.25);padding-top:8px;">${q.steps}</div>
        </div>
      `;
    }
    renderMath($('panel-quiz'));
  }

  function filterQuiz(cat) {
    quizState.cat = cat;
    quizState.filtered = cat === 'all' ? quizBank.slice() : quizBank.filter((q) => q.cat === cat);
    quizState.idx = 0;
    quizState.revealed = false;
    renderQuiz();
  }

  document.querySelectorAll('.quiz-cat').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.quiz-cat').forEach((b) => b.classList.remove('active-pill'));
      btn.classList.add('active-pill');
      filterQuiz(btn.getAttribute('data-cat'));
    });
  });

  $('btn-quiz-toggle').addEventListener('click', () => {
    quizState.revealed = !quizState.revealed;
    renderQuiz();
  });

  $('btn-quiz-prev').addEventListener('click', () => {
    quizState.idx = (quizState.idx - 1 + quizState.filtered.length) % quizState.filtered.length;
    quizState.revealed = false;
    renderQuiz();
  });

  $('btn-quiz-next').addEventListener('click', () => {
    quizState.idx = (quizState.idx + 1) % quizState.filtered.length;
    quizState.revealed = false;
    renderQuiz();
  });

  function randomQuiz() {
    if (quizState.filtered.length <= 1) {
      quizState.revealed = false;
      renderQuiz();
      return;
    }
    let next = quizState.idx;
    while (next === quizState.idx) {
      next = Math.floor(Math.random() * quizState.filtered.length);
    }
    quizState.idx = next;
    quizState.revealed = false;
    renderQuiz();
  }

  $('btn-quiz-random').addEventListener('click', randomQuiz);

  // Keyboard shortcuts: Space (toggle answer) and R (random question)
  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (currentMode !== 'quiz') return;

    if (e.code === 'Space') {
      e.preventDefault();
      quizState.revealed = !quizState.revealed;
      renderQuiz();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      randomQuiz();
    }
  });

  // ---------- Initial Render ----------
  window.addEventListener('load', () => {
    drawTriangleLab();
    drawNestedLab();
    drawShadowLab();
    renderQuiz();
    renderMath(document.body);
  });

  // Also run immediately in case load already fired
  drawTriangleLab();
  drawNestedLab();
  drawShadowLab();
  renderQuiz();
})();

window.KruLessonLoaded = true;
