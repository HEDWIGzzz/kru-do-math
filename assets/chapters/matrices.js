(function () {
  'use strict';

  /* ================= UTILITIES ================= */
  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function safeGetStorage(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      /* ignore storage restrictions */
    }
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function formatFracLatex(num, den) {
    if (den === 0) return '\\text{ไม่นิยาม}';
    if (Math.abs(num) < 1e-9) return '0';
    const isIntNum = Math.abs(num - Math.round(num)) < 1e-6;
    const isIntDen = Math.abs(den - Math.round(den)) < 1e-6;
    if (isIntNum && isIntDen) {
      let n = Math.round(num);
      let d = Math.round(den);
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d);
      n /= g; d /= g;
      if (d === 1) return String(n);
      return n < 0 ? `-\\frac{${-n}}{${d}}` : `\\frac{${n}}{${d}}`;
    }
    const val = num / den;
    return Number(val.toFixed(2)).toString();
  }

  function fmtNum(v) {
    if (Math.abs(v) < 1e-9) return '0';
    if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
    return Number(v.toFixed(2)).toString();
  }

  function fmtSignedTerm(val, isFirst) {
    const absStr = fmtNum(Math.abs(val));
    if (isFirst) return val < 0 ? `-${absStr}` : absStr;
    return val < 0 ? ` - ${absStr}` : ` + ${absStr}`;
  }

  function matrixToLatex(M, highlightDiff) {
    const rows = M.map((row, i) =>
      row.map((val, j) => {
        const s = typeof val === 'string' ? val : fmtNum(val);
        if (highlightDiff && highlightDiff[i] && highlightDiff[i][j]) {
          return `\\textcolor{#E11D48}{\\mathbf{${s}}}`;
        }
        return s;
      }).join(' & ')
    ).join(' \\\\ ');
    return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
  }

  function renderMath(el, latex, displayMode) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
      try {
        window.katex.render(latex, el, { displayMode: !!displayMode, throwOnError: false });
      } catch (e) {
        el.textContent = latex;
      }
    } else {
      el.textContent = displayMode ? `$$${latex}$$` : `$${latex}$`;
    }
  }

  function renderAllInlineMath(root) {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(root || document.body, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        /* ignore */
      }
    }
  }

  /* ================= THEME, FONT SCALE, FULLSCREEN, MODES ================= */
  const htmlEl = document.documentElement;
  const btnTheme = document.getElementById('btnTheme');
  const btnFontScale = document.getElementById('btnFontScale');
  const btnFullscreen = document.getElementById('btnFullscreen');

  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    htmlEl.setAttribute('data-theme', t);
    btnTheme.textContent = t === 'dark' ? '☀ สว่าง' : '🌙 มืด';
    safeSetStorage('kru-do-math:theme', t);
    if (typeof drawGeoCanvas === 'function') drawGeoCanvas();
    if (typeof renderDetLab === 'function') renderDetLab();
  }

  let currentScale = Number(safeGetStorage('krudomath_scale', '1')) || 1;
  if (currentScale < 1 || currentScale > 3) currentScale = 1;
  function applyScale(sc) {
    currentScale = sc;
    htmlEl.setAttribute('data-scale', String(sc));
    btnFontScale.textContent = sc === 1 ? 'A+' : sc === 2 ? 'A++' : 'A (รีเซ็ต)';
    btnFontScale.classList.toggle('active', sc > 1);
    safeSetStorage('krudomath_scale', String(sc));
  }

  btnTheme.addEventListener('click', () => {
    const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  btnFontScale.addEventListener('click', () => {
    const next = currentScale >= 3 ? 1 : currentScale + 1;
    applyScale(next);
    showToast(next === 1 ? 'ขนาดตัวอักษรปกติ' : next === 2 ? 'ขยายตัวอักษรระดับกลาง' : 'ขยายตัวอักษรสำหรับหลังห้อง (XL)');
  });

  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอ'));
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    btnFullscreen.classList.toggle('active', !!document.fullscreenElement);
    btnFullscreen.textContent = document.fullscreenElement ? '✕ ออกเต็มจอ' : '⛶ เต็มจอ';
  });

  // Stage Tabs
  let currentMode = 'explore';
  document.querySelectorAll('.stage-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      currentMode = mode;
      document.querySelectorAll('.stage-tab').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.mode-panel').forEach(p => p.classList.toggle('active', p.id === `mode-${mode}`));
      if (mode === 'explore' && currentSublab === 'geo') {
        resizeGeoCanvas();
      }
      if (mode === 'summary') {
        renderAllInlineMath(document.getElementById('mode-summary'));
      }
    });
  });

  // Sub-lab Tabs
  let currentSublab = 'mul';
  document.querySelectorAll('.sublab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const sub = btn.dataset.sublab;
      currentSublab = sub;
      document.querySelectorAll('.sublab-btn').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.sublab-panel').forEach(p => p.classList.toggle('active', p.id === `sublab-${sub}`));
      if (sub === 'geo') {
        requestAnimationFrame(resizeGeoCanvas);
      }
    });
  });

  /* ================= ON-SCREEN PEN OVERLAY ================= */
  const drawCanvas = document.getElementById('drawCanvas');
  const drawCtx = drawCanvas.getContext('2d');
  const btnPen = document.getElementById('btnPen');
  const drawPalette = document.getElementById('drawPalette');
  let penActive = false;
  let penColor = '#E11D48';
  let isDrawing = false;
  let strokes = [];
  let currentStroke = null;

  function resizeDrawCanvas() {
    const dpr = window.devicePixelRatio || 1;
    drawCanvas.width = Math.floor(window.innerWidth * dpr);
    drawCanvas.height = Math.floor(window.innerHeight * dpr);
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawStrokes();
  }

  function redrawStrokes() {
    drawCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    for (const s of strokes) {
      if (s.points.length < 2) continue;
      drawCtx.strokeStyle = s.color;
      drawCtx.lineWidth = s.width;
      drawCtx.beginPath();
      drawCtx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        drawCtx.lineTo(s.points[i].x, s.points[i].y);
      }
      drawCtx.stroke();
    }
  }

  function setPenActive(flag) {
    penActive = flag;
    drawCanvas.classList.toggle('drawing-active', flag);
    btnPen.classList.toggle('active', flag);
    drawPalette.classList.toggle('open', flag);
  }

  btnPen.addEventListener('click', () => setPenActive(!penActive));
  document.getElementById('btnPenClose').addEventListener('click', () => setPenActive(false));
  document.getElementById('btnPenClear').addEventListener('click', () => {
    strokes = [];
    redrawStrokes();
  });
  document.getElementById('btnPenUndo').addEventListener('click', () => {
    strokes.pop();
    redrawStrokes();
  });
  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      penColor = dot.dataset.penColor;
      document.querySelectorAll('.color-dot').forEach(d => d.classList.toggle('active', d === dot));
    });
  });

  drawCanvas.addEventListener('pointerdown', (e) => {
    if (!penActive) return;
    isDrawing = true;
    drawCanvas.setPointerCapture(e.pointerId);
    currentStroke = { color: penColor, width: 3.5, points: [{ x: e.clientX, y: e.clientY }] };
    strokes.push(currentStroke);
  });
  drawCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || !currentStroke) return;
    currentStroke.points.push({ x: e.clientX, y: e.clientY });
    redrawStrokes();
  });
  drawCanvas.addEventListener('pointerup', () => {
    isDrawing = false;
    currentStroke = null;
  });
  drawCanvas.addEventListener('pointercancel', () => {
    isDrawing = false;
    currentStroke = null;
  });

  /* ================= SUB-LAB 1: MATRIX MULTIPLY & TRANSPOSE ================= */
  let mulSize = 2;
  let mulA = [[2, 1], [3, -1]];
  let mulB = [[1, 4], [-2, 3]];
  let mulSelected = { r: 0, c: 0 };
  let showCommute = false;
  let showTranspose = false;

  function matMul(A, B) {
    const n = A.length;
    const C = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        let sum = 0;
        for (let k = 0; k < n; k++) sum += A[i][k] * B[k][j];
        C[i][j] = sum;
      }
    }
    return C;
  }

  function matTranspose(M) {
    const n = M.length;
    return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => M[j][i]));
  }

  function buildMulGrids() {
    const gA = document.getElementById('mulGridA');
    const gB = document.getElementById('mulGridB');
    const gC = document.getElementById('mulGridC');
    gA.style.gridTemplateColumns = `repeat(${mulSize}, auto)`;
    gB.style.gridTemplateColumns = `repeat(${mulSize}, auto)`;
    gC.style.gridTemplateColumns = `repeat(${mulSize}, auto)`;
    gA.innerHTML = '';
    gB.innerHTML = '';
    gC.innerHTML = '';

    for (let i = 0; i < mulSize; i++) {
      for (let j = 0; j < mulSize; j++) {
        const inpA = document.createElement('input');
        inpA.type = 'number';
        inpA.className = 'matrix-input';
        inpA.value = mulA[i][j];
        inpA.dataset.r = i;
        inpA.dataset.c = j;
        inpA.addEventListener('input', () => {
          mulA[i][j] = parseFloat(inpA.value) || 0;
          updateMulResults();
        });
        gA.appendChild(inpA);

        const inpB = document.createElement('input');
        inpB.type = 'number';
        inpB.className = 'matrix-input';
        inpB.value = mulB[i][j];
        inpB.dataset.r = i;
        inpB.dataset.c = j;
        inpB.addEventListener('input', () => {
          mulB[i][j] = parseFloat(inpB.value) || 0;
          updateMulResults();
        });
        gB.appendChild(inpB);

        const btnC = document.createElement('button');
        btnC.type = 'button';
        btnC.className = 'matrix-cell-btn';
        btnC.dataset.r = i;
        btnC.dataset.c = j;
        btnC.addEventListener('click', () => {
          mulSelected = { r: i, c: j };
          updateMulResults();
        });
        gC.appendChild(btnC);
      }
    }
    updateMulResults();
  }

  function updateMulResults() {
    const C = matMul(mulA, mulB);
    const { r, c } = mulSelected;

    document.querySelectorAll('#mulGridA .matrix-input').forEach(el => {
      el.classList.toggle('hl-row', Number(el.dataset.r) === r);
    });
    document.querySelectorAll('#mulGridB .matrix-input').forEach(el => {
      el.classList.toggle('hl-col', Number(el.dataset.c) === c);
    });
    document.querySelectorAll('#mulGridC .matrix-cell-btn').forEach(btn => {
      const br = Number(btn.dataset.r);
      const bc = Number(btn.dataset.c);
      btn.classList.toggle('selected', br === r && bc === c);
      btn.innerHTML = `<span>${fmtNum(C[br][bc])}</span><span class="cell-sub">c<sub>${br + 1}${bc + 1}</sub></span>`;
    });

    const titleEl = document.getElementById('mulStepTitle');
    titleEl.innerHTML = `วิธีคิดตำแหน่ง c<sub>${r + 1}${c + 1}</sub> = แถวที่ ${r + 1} ของ A × หลักที่ ${c + 1} ของ B`;

    const pairs = [];
    const prods = [];
    for (let k = 0; k < mulSize; k++) {
      const av = mulA[r][k];
      const bv = mulB[k][c];
      pairs.push(`(\\textcolor{#2563EB}{${fmtNum(av)}})(\\textcolor{#059669}{${fmtNum(bv)}})`);
      prods.push(av * bv);
    }
    const prodStr = prods.map((v, idx) => fmtSignedTerm(v, idx === 0)).join('');
    const latex = `c_{${r + 1}${c + 1}} = ${pairs.join(' + ')} = ${prodStr} = \\mathbf{${fmtNum(C[r][c])}}`;
    renderMath(document.getElementById('mulStepFormula'), latex, true);

    if (showCommute) renderCommutePanel(C);
    if (showTranspose) renderTransposePanel(C);
  }

  function renderCommutePanel(AB) {
    const panel = document.getElementById('commutePanel');
    panel.style.display = 'block';
    const BA = matMul(mulB, mulA);
    const diff = Array.from({ length: mulSize }, (_, i) =>
      Array.from({ length: mulSize }, (_, j) => Math.abs(AB[i][j] - BA[i][j]) > 1e-9)
    );
    const isEqual = diff.every(row => row.every(v => !v));
    panel.className = isEqual ? 'callout callout-emerald' : 'callout callout-rose';
    panel.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <strong>ผลการทดสอบการสลับที่ของการคูณเมทริกซ์</strong>
        <span class="badge ${isEqual ? 'badge-emerald' : 'badge-rose'}">${isEqual ? 'AB = BA (เท่ากันในกรณีนี้)' : 'AB ≠ BA (ไม่เท่ากัน — สีแดงคือตำแหน่งที่ต่าง)'}</span>
      </div>
      <div id="commuteLatex" class="math-display"></div>
    `;
    const tex = `AB = ${matrixToLatex(AB, diff)} \\quad ${isEqual ? '=' : '\\ne'} \\quad ${matrixToLatex(BA, diff)} = BA`;
    renderMath(document.getElementById('commuteLatex'), tex, true);
  }

  function renderTransposePanel(AB) {
    const panel = document.getElementById('transposePanel');
    panel.style.display = 'block';
    const ABt = matTranspose(AB);
    const At = matTranspose(mulA);
    const Bt = matTranspose(mulB);
    const BtAt = matMul(Bt, At);
    panel.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <strong style="color:var(--violet);">ตรวจสอบสมบัติทรานสโพสของผลคูณ: $(AB)^t = B^t A^t$</strong>
        <span class="badge badge-violet">เท่ากันเสมอ!</span>
      </div>
      <div id="transposeLatex" class="math-display"></div>
    `;
    const tex = `(AB)^t = ${matrixToLatex(ABt)} = ${matrixToLatex(Bt)} ${matrixToLatex(At)} = B^t A^t`;
    renderMath(document.getElementById('transposeLatex'), tex, true);
    renderAllInlineMath(panel);
  }

  document.querySelectorAll('[data-mul-size]').forEach(btn => {
    btn.addEventListener('click', () => {
      mulSize = Number(btn.dataset.mulSize);
      document.querySelectorAll('[data-mul-size]').forEach(b => b.classList.toggle('active', b === btn));
      if (mulSize === 2) {
        mulA = [[2, 1], [3, -1]];
        mulB = [[1, 4], [-2, 3]];
      } else {
        mulA = [[1, 2, 0], [-1, 3, 1], [2, 0, -2]];
        mulB = [[2, -1, 1], [0, 1, 3], [1, 2, -1]];
      }
      mulSelected = { r: 0, c: 0 };
      buildMulGrids();
    });
  });

  document.getElementById('btnMulRandom').addEventListener('click', () => {
    const randInt = () => Math.floor(Math.random() * 9) - 4;
    mulA = Array.from({ length: mulSize }, () => Array.from({ length: mulSize }, randInt));
    mulB = Array.from({ length: mulSize }, () => Array.from({ length: mulSize }, randInt));
    buildMulGrids();
  });

  document.getElementById('btnMulSwap').addEventListener('click', () => {
    const tmp = mulA;
    mulA = mulB;
    mulB = tmp;
    buildMulGrids();
    showToast('สลับเมทริกซ์ A และ B แล้ว');
  });

  document.getElementById('btnMulIdentity').addEventListener('click', () => {
    mulB = Array.from({ length: mulSize }, (_, i) => Array.from({ length: mulSize }, (_, j) => (i === j ? 1 : 0)));
    buildMulGrids();
    showToast('ตั้งค่า B เป็นเมทริกซ์เอกลักษณ์ I');
  });

  document.getElementById('btnTestCommute').addEventListener('click', () => {
    showCommute = !showCommute;
    const panel = document.getElementById('commutePanel');
    if (!showCommute) {
      panel.style.display = 'none';
    } else {
      renderCommutePanel(matMul(mulA, mulB));
    }
  });

  document.getElementById('btnTestTranspose').addEventListener('click', () => {
    showTranspose = !showTranspose;
    const panel = document.getElementById('transposePanel');
    if (!showTranspose) {
      panel.style.display = 'none';
    } else {
      renderTransposePanel(matMul(mulA, mulB));
    }
  });

  /* ================= SUB-LAB 2: DET, INVERSE & CRAMER ================= */
  let detSize = 2;
  let detA = [[2, 3], [1, 4]];
  let detB = [11, 13];
  let detMethod = 'sarrus';
  let solveTab = 'both';

  function det2(M) {
    return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  }

  function det3(M) {
    const [a, b, c] = M[0];
    const [d, e, f] = M[1];
    const [g, h, i] = M[2];
    return a * e * i + b * f * g + c * d * h - c * e * g - a * f * h - b * d * i;
  }

  function calcDet(M) {
    return M.length === 2 ? det2(M) : det3(M);
  }

  function minorMatrix(M, r, c) {
    const res = [];
    for (let i = 0; i < M.length; i++) {
      if (i === r) continue;
      const row = [];
      for (let j = 0; j < M.length; j++) {
        if (j === c) continue;
        row.push(M[i][j]);
      }
      res.push(row);
    }
    return res;
  }

  function calcAdjoint(M) {
    const n = M.length;
    if (n === 2) {
      return [[M[1][1], -M[0][1]], [-M[1][0], M[0][0]]];
    }
    const cof = Array.from({ length: 3 }, (_, i) =>
      Array.from({ length: 3 }, (_, j) => {
        const sign = (i + j) % 2 === 0 ? 1 : -1;
        return sign * det2(minorMatrix(M, i, j));
      })
    );
    return matTranspose(cof);
  }

  function replaceCol(M, colIdx, vec) {
    return M.map((row, i) => row.map((v, j) => (j === colIdx ? vec[i] : v)));
  }

  function buildDetGrids() {
    const gA = document.getElementById('detGridA');
    const gX = document.getElementById('detGridX');
    const gB = document.getElementById('detGridB');
    gA.style.gridTemplateColumns = `repeat(${detSize}, auto)`;
    gX.style.gridTemplateColumns = 'auto';
    gB.style.gridTemplateColumns = 'auto';
    gA.innerHTML = '';
    gX.innerHTML = '';
    gB.innerHTML = '';

    const vars = detSize === 2 ? ['x', 'y'] : ['x', 'y', 'z'];

    for (let i = 0; i < detSize; i++) {
      for (let j = 0; j < detSize; j++) {
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'matrix-input';
        inp.value = detA[i][j];
        inp.addEventListener('input', () => {
          detA[i][j] = parseFloat(inp.value) || 0;
          renderDetLab();
        });
        gA.appendChild(inp);
      }

      const xBox = document.createElement('div');
      xBox.className = 'matrix-input';
      xBox.style.display = 'flex';
      xBox.style.alignItems = 'center';
      xBox.style.justifyContent = 'center';
      xBox.style.background = 'var(--primary-soft)';
      xBox.style.color = 'var(--primary)';
      xBox.style.borderColor = 'var(--primary-border)';
      xBox.textContent = vars[i];
      gX.appendChild(xBox);

      const inpB = document.createElement('input');
      inpB.type = 'number';
      inpB.className = 'matrix-input';
      inpB.value = detB[i];
      inpB.addEventListener('input', () => {
        detB[i] = parseFloat(inpB.value) || 0;
        renderDetLab();
      });
      gB.appendChild(inpB);
    }

    document.getElementById('detMethodToggle').style.display = detSize === 3 ? 'inline-flex' : 'none';
    renderDetLab();
  }

  function buildSarrusSVG2x2(M) {
    const isDark = htmlEl.getAttribute('data-theme') === 'dark';
    const ink = isDark ? '#F8FAFC' : '#0F172A';
    const downCol = isDark ? '#3B82F6' : '#2563EB';
    const upCol = isDark ? '#FB7185' : '#E11D48';
    return `
      <svg class="sarrus-svg" viewBox="0 0 260 130" width="240" height="120" aria-label="แผนภาพคูณไขว้ 2x2">
        <line x1="58" y1="32" x2="178" y2="96" stroke="${downCol}" stroke-width="5" stroke-linecap="round" opacity="0.32" />
        <line x1="58" y1="96" x2="178" y2="32" stroke="${upCol}" stroke-width="5" stroke-linecap="round" opacity="0.32" />
        <line x1="34" y1="18" x2="34" y2="112" stroke="${ink}" stroke-width="2.5" />
        <line x1="202" y1="18" x2="202" y2="112" stroke="${ink}" stroke-width="2.5" />
        <text x="68" y="42" text-anchor="middle" font-size="20" font-weight="700" fill="${ink}">${fmtNum(M[0][0])}</text>
        <text x="168" y="42" text-anchor="middle" font-size="20" font-weight="700" fill="${ink}">${fmtNum(M[0][1])}</text>
        <text x="68" y="102" text-anchor="middle" font-size="20" font-weight="700" fill="${ink}">${fmtNum(M[1][0])}</text>
        <text x="168" y="102" text-anchor="middle" font-size="20" font-weight="700" fill="${ink}">${fmtNum(M[1][1])}</text>
        <text x="230" y="104" text-anchor="middle" font-size="14" font-weight="700" fill="${downCol}">+ ลง</text>
        <text x="230" y="34" text-anchor="middle" font-size="14" font-weight="700" fill="${upCol}">− ขึ้น</text>
      </svg>
    `;
  }

  function buildSarrusSVG3x3(M) {
    const isDark = htmlEl.getAttribute('data-theme') === 'dark';
    const ink = isDark ? '#F8FAFC' : '#0F172A';
    const soft = isDark ? '#94A3B8' : '#64748B';
    const downCol = isDark ? '#3B82F6' : '#2563EB';
    const upCol = isDark ? '#FB7185' : '#E11D48';
    const xs = [46, 102, 158, 224, 280];
    const ys = [40, 82, 124];
    let cells = '';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const val = M[r][c % 3];
        const fill = c < 3 ? ink : soft;
        cells += `<text x="${xs[c]}" y="${ys[r] + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${fill}">${fmtNum(val)}</text>`;
      }
    }
    return `
      <svg class="sarrus-svg" viewBox="0 0 340 165" width="330" height="160" aria-label="แผนภาพซาร์รัส 3x3">
        <line x1="${xs[0]}" y1="${ys[0]}" x2="${xs[2]}" y2="${ys[2]}" stroke="${downCol}" stroke-width="4" stroke-linecap="round" opacity="0.28" />
        <line x1="${xs[1]}" y1="${ys[0]}" x2="${xs[3]}" y2="${ys[2]}" stroke="${downCol}" stroke-width="4" stroke-linecap="round" opacity="0.28" />
        <line x1="${xs[2]}" y1="${ys[0]}" x2="${xs[4]}" y2="${ys[2]}" stroke="${downCol}" stroke-width="4" stroke-linecap="round" opacity="0.28" />
        <line x1="${xs[0]}" y1="${ys[2]}" x2="${xs[2]}" y2="${ys[0]}" stroke="${upCol}" stroke-width="4" stroke-linecap="round" opacity="0.28" />
        <line x1="${xs[1]}" y1="${ys[2]}" x2="${xs[3]}" y2="${ys[0]}" stroke="${upCol}" stroke-width="4" stroke-linecap="round" opacity="0.28" />
        <line x1="${xs[2]}" y1="${ys[2]}" x2="${xs[4]}" y2="${ys[0]}" stroke="${upCol}" stroke-width="4" stroke-linecap="round" opacity="0.28" />
        <line x1="20" y1="20" x2="20" y2="144" stroke="${ink}" stroke-width="2.5" />
        <line x1="186" y1="20" x2="186" y2="144" stroke="${ink}" stroke-width="2.5" stroke-dasharray="4 3" />
        ${cells}
        <text x="170" y="156" text-anchor="middle" font-size="12" font-weight="600" fill="${downCol}">↘ คูณลง (บวก)   |</text>
        <text x="275" y="156" text-anchor="middle" font-size="12" font-weight="600" fill="${upCol}">↗ คูณขึ้น (ลบ)</text>
      </svg>
    `;
  }

  function renderDetLab() {
    const vars = detSize === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    const eqLines = detA.map((row, i) => {
      const lhs = row.map((coef, j) => {
        if (j === 0) return `${fmtNum(coef)}${vars[j]}`;
        return coef < 0 ? ` - ${fmtNum(-coef)}${vars[j]}` : ` + ${fmtNum(coef)}${vars[j]}`;
      }).join('');
      return `${lhs} = ${fmtNum(detB[i])}`;
    }).join(' \\\\ ');
    renderMath(document.getElementById('detSystemPreview'), `\\begin{cases} ${eqLines} \\end{cases}`, true);

    const D = calcDet(detA);
    const visBox = document.getElementById('detVisualBox');
    const calcBox = document.getElementById('detCalcBox');

    if (detSize === 2) {
      visBox.innerHTML = buildSarrusSVG2x2(detA);
      const p1 = detA[0][0] * detA[1][1];
      const p2 = detA[0][1] * detA[1][0];
      const tex = `\\det(A) = \\textcolor{#2563EB}{(${fmtNum(detA[0][0])})(${fmtNum(detA[1][1])})} - \\textcolor{#E11D48}{(${fmtNum(detA[0][1])})(${fmtNum(detA[1][0])})} = ${fmtNum(p1)} - (${fmtNum(p2)}) = \\mathbf{${fmtNum(D)}}`;
      renderMath(calcBox, tex, true);
    } else if (detMethod === 'sarrus') {
      visBox.innerHTML = buildSarrusSVG3x3(detA);
      const d1 = detA[0][0] * detA[1][1] * detA[2][2];
      const d2 = detA[0][1] * detA[1][2] * detA[2][0];
      const d3 = detA[0][2] * detA[1][0] * detA[2][1];
      const u1 = detA[2][0] * detA[1][1] * detA[0][2];
      const u2 = detA[2][1] * detA[1][2] * detA[0][0];
      const u3 = detA[2][2] * detA[1][0] * detA[0][1];
      const sumDown = d1 + d2 + d3;
      const sumUp = u1 + u2 + u3;
      const tex = `\\begin{aligned} \\text{คูณลง} &= (${fmtNum(d1)}) + (${fmtNum(d2)}) + (${fmtNum(d3)}) = \\textcolor{#2563EB}{${fmtNum(sumDown)}} \\\\ \\text{คูณขึ้น} &= (${fmtNum(u1)}) + (${fmtNum(u2)}) + (${fmtNum(u3)}) = \\textcolor{#E11D48}{${fmtNum(sumUp)}} \\\\ \\det(A) &= ${fmtNum(sumDown)} - (${fmtNum(sumUp)}) = \\mathbf{${fmtNum(D)}} \\end{aligned}`;
      renderMath(calcBox, tex, true);
    } else {
      visBox.innerHTML = '<div style="font-size:0.9em;color:var(--ink-muted);text-align:center;">กระจายตามแถวที่ 1: $\\det(A) = a_{11}C_{11} + a_{12}C_{12} + a_{13}C_{13}$</div>';
      renderAllInlineMath(visBox);
      const m11 = det2(minorMatrix(detA, 0, 0));
      const m12 = det2(minorMatrix(detA, 0, 1));
      const m13 = det2(minorMatrix(detA, 0, 2));
      const c11 = m11;
      const c12 = -m12;
      const c13 = m13;
      const tex = `\\begin{aligned} C_{11} &= +(${fmtNum(m11)}) = ${fmtNum(c11)},\\; C_{12} = -(${fmtNum(m12)}) = ${fmtNum(c12)},\\; C_{13} = +(${fmtNum(m13)}) = ${fmtNum(c13)} \\\\ \\det(A) &= (${fmtNum(detA[0][0])})(${fmtNum(c11)}) + (${fmtNum(detA[0][1])})(${fmtNum(c12)}) + (${fmtNum(detA[0][2])})(${fmtNum(c13)}) = \\mathbf{${fmtNum(D)}} \\end{aligned}`;
      renderMath(calcBox, tex, true);
    }

    // Part 2: Inverse
    const invBadge = document.getElementById('invStatusBadge');
    const invBox = document.getElementById('invResultBox');
    const isSingular = Math.abs(D) < 1e-9;

    if (isSingular) {
      invBadge.className = 'badge badge-rose';
      invBadge.textContent = 'เอกฐาน (Singular)';
      invBox.innerHTML = `
        <div class="callout callout-rose">
          <strong style="color:var(--rose);">⚠ เตือน: เมทริกซ์เอกฐาน (Singular Matrix)</strong>
          <p style="margin:6px 0 0;">เนื่องจาก $\\det(A) = 0$ จึงไม่สามารถหารด้วย $\\det(A)$ ได้ ดังนั้น <strong>ไม่มีเมทริกซ์ผกผัน $A^{-1}$</strong></p>
        </div>
      `;
      renderAllInlineMath(invBox);
    } else {
      invBadge.className = 'badge badge-emerald';
      invBadge.textContent = 'ไม่เอกฐาน (มี A⁻¹)';
      const adj = calcAdjoint(detA);
      const invFrac = adj.map(row => row.map(v => formatFracLatex(v, D)));
      invBox.innerHTML = '<div id="invStepLatex" class="math-display"></div>';
      const tex = `\\begin{aligned} \\operatorname{adj}(A) &= ${matrixToLatex(adj)} \\\\[6pt] A^{-1} &= \\frac{1}{${fmtNum(D)}}${matrixToLatex(adj)} = ${matrixToLatex(invFrac)} \\end{aligned}`;
      renderMath(document.getElementById('invStepLatex'), tex, true);
    }

    // Part 3: System Solver
    const solverOut = document.getElementById('solverOutput');
    solverOut.className = solveTab === 'both' ? 'grid-2' : '';

    if (isSingular) {
      const detsI = vars.map((_, idx) => calcDet(replaceCol(detA, idx, detB)));
      const allZero = detsI.every(v => Math.abs(v) < 1e-9);
      solverOut.innerHTML = `
        <div class="callout callout-amber" style="grid-column:1 / -1;">
          <strong style="color:var(--amber);">ไม่สามารถหาคำตอบเดียวด้วยวิธีอินเวอร์สหรือกฎของคราเมอร์ได้ (เพราะ $\\det(A) = 0$)</strong>
          <p style="margin:6px 0 0;">ค่าตัวเศษของคราเมอร์: ${vars.map((v, idx) => `$\\det(A_${idx + 1}) = ${fmtNum(detsI[idx])}$`).join(', ')} — ${allZero ? 'ทุกตัวเป็น 0 (ระบบสมการอาจมีคำตอบอนันต์หรือไม่มีคำตอบ ควรตรวจสอบด้วยการดำเนินการตามแถว)' : 'มีตัวเศษไม่เป็น 0 อย่างน้อยหนึ่งตัว จึงสรุปได้ว่า <strong>ระบบสมการนี้ไม่มีคำตอบ</strong>'}</p>
        </div>
      `;
      renderAllInlineMath(solverOut);
      return;
    }

    const adj = calcAdjoint(detA);
    const adjB = adj.map(row => row.reduce((acc, v, idx) => acc + v * detB[idx], 0));
    const solFracs = adjB.map(v => formatFracLatex(v, D));
    const detsI = vars.map((_, idx) => calcDet(replaceCol(detA, idx, detB)));

    let html = '';
    if (solveTab === 'both' || solveTab === 'inverse') {
      html += `
        <div class="callout callout-blue">
          <strong style="color:var(--primary);">วิธีที่ 1: ใช้เมทริกซ์ผกผัน ($X = A^{-1}B$)</strong>
          <div id="solveInvMath" class="math-display" style="margin-top:8px;"></div>
        </div>
      `;
    }
    if (solveTab === 'both' || solveTab === 'cramer') {
      html += `
        <div class="callout callout-emerald">
          <strong style="color:var(--emerald);">วิธีที่ 2: กฎของคราเมอร์ ($x_i = \\frac{\\det(A_i)}{\\det(A)}$)</strong>
          <div id="solveCramerMath" class="math-display" style="margin-top:8px;"></div>
        </div>
      `;
    }
    solverOut.innerHTML = html;
    renderAllInlineMath(solverOut);

    const invMathEl = document.getElementById('solveInvMath');
    if (invMathEl) {
      const vecB = detB.map(v => [v]);
      const vecAdjB = adjB.map(v => [v]);
      const vecSol = solFracs.map(v => [v]);
      const vecX = vars.map(v => [v]);
      const texInv = `${matrixToLatex(vecX)} = \\frac{1}{${fmtNum(D)}}${matrixToLatex(adj)}${matrixToLatex(vecB)} = \\frac{1}{${fmtNum(D)}}${matrixToLatex(vecAdjB)} = ${matrixToLatex(vecSol)}`;
      renderMath(invMathEl, texInv, true);
    }

    const cramerMathEl = document.getElementById('solveCramerMath');
    if (cramerMathEl) {
      const lines = vars.map((v, idx) =>
        `${v} = \\frac{\\det(A_${idx + 1})}{\\det(A)} = \\frac{${fmtNum(detsI[idx])}}{${fmtNum(D)}} = \\mathbf{${formatFracLatex(detsI[idx], D)}}`
      ).join(' \\\\[6pt] ');
      renderMath(cramerMathEl, `\\begin{aligned} ${lines} \\end{aligned}`, true);
    }
  }

  document.querySelectorAll('[data-det-size]').forEach(btn => {
    btn.addEventListener('click', () => {
      detSize = Number(btn.dataset.detSize);
      document.querySelectorAll('[data-det-size]').forEach(b => b.classList.toggle('active', b === btn));
      if (detSize === 2) {
        detA = [[2, 3], [1, 4]];
        detB = [11, 13];
      } else {
        detA = [[1, 2, -1], [2, -1, 1], [1, 1, 1]];
        detB = [2, 3, 6];
      }
      buildDetGrids();
    });
  });

  document.querySelectorAll('[data-det-method]').forEach(btn => {
    btn.addEventListener('click', () => {
      detMethod = btn.dataset.detMethod;
      document.querySelectorAll('[data-det-method]').forEach(b => b.classList.toggle('active', b === btn));
      renderDetLab();
    });
  });

  document.querySelectorAll('[data-solve-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      solveTab = btn.dataset.solveTab;
      document.querySelectorAll('[data-solve-tab]').forEach(b => b.classList.toggle('active', b === btn));
      renderDetLab();
    });
  });

  document.getElementById('btnDetNice').addEventListener('click', () => {
    const rInt = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
    let tries = 0;
    let M;
    do {
      M = Array.from({ length: detSize }, () => Array.from({ length: detSize }, () => rInt(-3, 4)));
      tries++;
    } while ((calcDet(M) === 0 || Math.abs(calcDet(M)) > 12) && tries < 60);
    const Xtrue = Array.from({ length: detSize }, () => rInt(-3, 4));
    detA = M;
    detB = M.map(row => row.reduce((acc, v, j) => acc + v * Xtrue[j], 0));
    buildDetGrids();
  });

  document.getElementById('btnDetSingular').addEventListener('click', () => {
    if (detSize === 2) {
      detA = [[2, 4], [1, 2]];
      detB = [6, 5];
    } else {
      detA = [[1, 2, 3], [2, 4, 6], [1, -1, 2]];
      detB = [5, 10, 3];
    }
    buildDetGrids();
    showToast('ตั้งค่าเป็นเมทริกซ์เอกฐาน (det = 0)');
  });

  document.getElementById('btnDetPreset').addEventListener('click', () => {
    if (detSize === 2) {
      detA = [[3, -2], [1, 4]];
      detB = [1, 19];
    } else {
      detA = [[2, 1, -1], [1, -1, 2], [3, 2, 1]];
      detB = [1, 5, 10];
    }
    buildDetGrids();
  });

  /* ================= SUB-LAB 3: 2D GEOMETRIC TRANSFORMATION ================= */
  const geoCanvas = document.getElementById('geoCanvas');
  const geoCtx = geoCanvas.getContext('2d');
  let geoTarget = { a: 2, b: 1, c: 0, d: 1.5 };
  let geoDisplay = { a: 2, b: 1, c: 0, d: 1.5 };
  let geoAnimId = null;

  const geoInputs = [
    { key: 'a', range: document.getElementById('geoA'), num: document.getElementById('geoANum') },
    { key: 'b', range: document.getElementById('geoB'), num: document.getElementById('geoBNum') },
    { key: 'c', range: document.getElementById('geoC'), num: document.getElementById('geoCNum') },
    { key: 'd', range: document.getElementById('geoD'), num: document.getElementById('geoDNum') }
  ];

  function syncGeoUI() {
    geoInputs.forEach(({ key, range, num }) => {
      range.value = geoTarget[key];
      num.value = Number(geoTarget[key].toFixed(2));
    });
    const { a, b, c, d } = geoTarget;
    const det = a * d - b * c;
    const area = Math.abs(det);
    renderMath(
      document.getElementById('geoMatrixMath'),
      `A = \\begin{bmatrix} ${fmtNum(a)} & ${fmtNum(b)} \\\\ ${fmtNum(c)} & ${fmtNum(d)} \\end{bmatrix},\\quad \\det(A) = ${fmtNum(det)}`,
      true
    );
    document.getElementById('geoDetVal').textContent = det.toFixed(2);
    document.getElementById('geoAreaVal').textContent = `${area.toFixed(2)} ตร.หน่วย`;

    const orientBadge = document.getElementById('geoOrientBadge');
    const statusVal = document.getElementById('geoStatusVal');
    if (Math.abs(det) < 1e-6) {
      orientBadge.className = 'badge badge-amber';
      orientBadge.textContent = 'เอกฐาน — ยุบมิติ (det = 0)';
      statusVal.textContent = 'ยุบมิติ (พื้นที่ 0)';
      statusVal.style.color = 'var(--amber)';
    } else if (det > 0) {
      orientBadge.className = 'badge badge-blue';
      orientBadge.textContent = 'คงทิศทาง (det > 0)';
      statusVal.textContent = 'คงทิศทาง';
      statusVal.style.color = 'var(--primary)';
    } else {
      orientBadge.className = 'badge badge-rose';
      orientBadge.textContent = 'กลับด้าน/สะท้อน (det < 0)';
      statusVal.textContent = 'กลับด้าน (สะท้อน)';
      statusVal.style.color = 'var(--rose)';
    }
  }

  geoInputs.forEach(({ key, range, num }) => {
    range.addEventListener('input', () => {
      if (geoAnimId) { cancelAnimationFrame(geoAnimId); geoAnimId = null; }
      geoTarget[key] = parseFloat(range.value) || 0;
      geoDisplay = { ...geoTarget };
      syncGeoUI();
      drawGeoCanvas();
    });
    num.addEventListener('input', () => {
      if (geoAnimId) { cancelAnimationFrame(geoAnimId); geoAnimId = null; }
      const v = Math.max(-4, Math.min(4, parseFloat(num.value) || 0));
      geoTarget[key] = v;
      geoDisplay = { ...geoTarget };
      syncGeoUI();
      drawGeoCanvas();
    });
  });

  const geoPresets = lessonExamples.geoPresets();

  document.querySelectorAll('[data-geo-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = geoPresets[btn.dataset.geoPreset];
      if (!p) return;
      geoTarget = { ...p };
      syncGeoUI();
      animateGeoFromIdentity();
    });
  });

  function animateGeoFromIdentity() {
    if (geoAnimId) cancelAnimationFrame(geoAnimId);
    const start = performance.now();
    const dur = 750;
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      geoDisplay = {
        a: 1 + (geoTarget.a - 1) * ease,
        b: 0 + geoTarget.b * ease,
        c: 0 + geoTarget.c * ease,
        d: 1 + (geoTarget.d - 1) * ease
      };
      drawGeoCanvas();
      if (t < 1) {
        geoAnimId = requestAnimationFrame(step);
      } else {
        geoAnimId = null;
      }
    }
    geoAnimId = requestAnimationFrame(step);
  }

  document.getElementById('btnGeoAnimate').addEventListener('click', animateGeoFromIdentity);

  function resizeGeoCanvas() {
    const rect = geoCanvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = window.devicePixelRatio || 1;
    geoCanvas.width = Math.floor(rect.width * dpr);
    geoCanvas.height = Math.floor(rect.height * dpr);
    geoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawGeoCanvas();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const len = Math.hypot(x2 - x1, y2 - y1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (len > 8) {
      const head = 10;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGeoCanvas() {
    const rect = geoCanvas.parentElement.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w < 10 || h < 10) return;

    const isDark = htmlEl.getAttribute('data-theme') === 'dark';
    const bg = isDark ? '#111827' : '#FFFFFF';
    const gridCol = isDark ? '#1E293B' : '#E2E8F0';
    const axisCol = isDark ? '#64748B' : '#475569';
    const textCol = isDark ? '#CBD5E1' : '#334155';

    geoCtx.clearRect(0, 0, w, h);
    geoCtx.fillStyle = bg;
    geoCtx.fillRect(0, 0, w, h);

    const unit = Math.min(w, h) / 9.2;
    const cx = w / 2;
    const cy = h / 2;
    const toPx = (x, y) => [cx + x * unit, cy - y * unit];

    // Grid
    geoCtx.strokeStyle = gridCol;
    geoCtx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      const [gx] = toPx(i, 0);
      geoCtx.beginPath(); geoCtx.moveTo(gx, 0); geoCtx.lineTo(gx, h); geoCtx.stroke();
      const [, gy] = toPx(0, i);
      geoCtx.beginPath(); geoCtx.moveTo(0, gy); geoCtx.lineTo(w, gy); geoCtx.stroke();
    }

    // Axes
    geoCtx.strokeStyle = axisCol;
    geoCtx.lineWidth = 1.6;
    geoCtx.beginPath(); geoCtx.moveTo(0, cy); geoCtx.lineTo(w, cy); geoCtx.stroke();
    geoCtx.beginPath(); geoCtx.moveTo(cx, 0); geoCtx.lineTo(cx, h); geoCtx.stroke();

    // Axis ticks
    geoCtx.fillStyle = textCol;
    geoCtx.font = '600 11px "Noto Sans Thai", sans-serif';
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      const [tx] = toPx(i, 0);
      geoCtx.fillText(String(i), tx - 4, cy + 14);
      const [, ty] = toPx(0, i);
      geoCtx.fillText(String(i), cx + 6, ty + 4);
    }

    // Original unit square (dashed)
    const origPts = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => toPx(x, y));
    geoCtx.save();
    geoCtx.setLineDash([5, 4]);
    geoCtx.strokeStyle = axisCol;
    geoCtx.lineWidth = 1.5;
    geoCtx.fillStyle = isDark ? 'rgba(148,163,184,0.10)' : 'rgba(100,116,139,0.08)';
    geoCtx.beginPath();
    geoCtx.moveTo(origPts[0][0], origPts[0][1]);
    for (let i = 1; i < origPts.length; i++) geoCtx.lineTo(origPts[i][0], origPts[i][1]);
    geoCtx.closePath();
    geoCtx.fill();
    geoCtx.stroke();
    geoCtx.restore();

    // Transformed unit square
    const { a, b, c, d } = geoDisplay;
    const det = a * d - b * c;
    const tPts = [
      [0, 0],
      [a, c],
      [a + b, c + d],
      [b, d]
    ].map(([x, y]) => toPx(x, y));

    let fillCol = 'rgba(37, 99, 235, 0.24)';
    let strokeCol = '#2563EB';
    if (Math.abs(det) < 1e-4) {
      fillCol = 'rgba(217, 119, 6, 0.28)';
      strokeCol = '#D97706';
    } else if (det < 0) {
      fillCol = 'rgba(225, 29, 72, 0.24)';
      strokeCol = '#E11D48';
    }

    geoCtx.save();
    geoCtx.fillStyle = fillCol;
    geoCtx.strokeStyle = strokeCol;
    geoCtx.lineWidth = 2.4;
    geoCtx.beginPath();
    geoCtx.moveTo(tPts[0][0], tPts[0][1]);
    for (let i = 1; i < tPts.length; i++) geoCtx.lineTo(tPts[i][0], tPts[i][1]);
    geoCtx.closePath();
    geoCtx.fill();
    geoCtx.stroke();
    geoCtx.restore();

    // Column vectors Ae1 (blue) and Ae2 (emerald)
    drawArrow(geoCtx, cx, cy, tPts[1][0], tPts[1][1], '#2563EB', 3);
    drawArrow(geoCtx, cx, cy, tPts[3][0], tPts[3][1], '#059669', 3);

    geoCtx.font = '700 12px "Noto Sans Thai", sans-serif';
    geoCtx.fillStyle = '#2563EB';
    geoCtx.fillText(`Ae₁ (${fmtNum(a)}, ${fmtNum(c)})`, tPts[1][0] + 6, tPts[1][1] - 6);
    geoCtx.fillStyle = '#059669';
    geoCtx.fillText(`Ae₂ (${fmtNum(b)}, ${fmtNum(d)})`, tPts[3][0] + 6, tPts[3][1] - 6);
  }

  /* ================= MODE 2: CLASSROOM QUIZ ================= */
  let quizCat = 'all';
  let quizNum = 0;
  let quizCorrect = 0;
  let quizTotal = 0;
  let quizRevealed = false;
  let quizJudged = false;
  let currentQuestion = null;

  function randChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function randIntRange(lo, hi) {
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
  }

  function generateQuestion(cat) {
    const pick = cat === 'all' ? randChoice(['mul', 'det', 'singular', 'inverse', 'prop']) : cat;

    if (pick === 'mul') {
      const A = [[randIntRange(-3, 4), randIntRange(-3, 4)], [randIntRange(-3, 4), randIntRange(-3, 4)]];
      const B = [[randIntRange(-3, 4), randIntRange(-3, 4)], [randIntRange(-3, 4), randIntRange(-3, 4)]];
      const C = matMul(A, B);
      const askSingle = Math.random() < 0.45;
      if (askSingle) {
        const r = randChoice([0, 1]);
        const c = randChoice([0, 1]);
        return {
          topic: 'การคูณเมทริกซ์',
          q: `กำหนดให้ $A = ${matrixToLatex(A)}$ และ $B = ${matrixToLatex(B)}$ จงหาสมาชิกตำแหน่ง $c_{${r + 1}${c + 1}}$ ของเมทริกซ์ $AB$`,
          ans: `$$c_{${r + 1}${c + 1}} = (${fmtNum(A[r][0])})(${fmtNum(B[0][c])}) + (${fmtNum(A[r][1])})(${fmtNum(B[1][c])}) = ${fmtNum(A[r][0] * B[0][c])} + (${fmtNum(A[r][1] * B[1][c])}) = \\mathbf{${fmtNum(C[r][c])}}$$`
        };
      }
      return {
        topic: 'การคูณเมทริกซ์',
        q: `กำหนดให้ $A = ${matrixToLatex(A)}$ และ $B = ${matrixToLatex(B)}$ จงหาผลคูณ $AB$`,
        ans: `$$AB = ${matrixToLatex(C)}$$ <div style="margin-top:6px;font-size:0.9em;">วิธีคิดทีละแถว×หลัก: $c_{11}=${fmtNum(C[0][0])},\\; c_{12}=${fmtNum(C[0][1])},\\; c_{21}=${fmtNum(C[1][0])},\\; c_{22}=${fmtNum(C[1][1])}$</div>`
      };
    }

    if (pick === 'det') {
      const is3 = Math.random() < 0.45;
      if (!is3) {
        const A = [[randIntRange(-4, 5), randIntRange(-4, 5)], [randIntRange(-4, 5), randIntRange(-4, 5)]];
        const d = det2(A);
        return {
          topic: 'ดีเทอร์มิแนนต์ 2×2',
          q: `จงหา $\\det(A)$ เมื่อกำหนด $A = ${matrixToLatex(A)}$`,
          ans: `$$\\det(A) = (${fmtNum(A[0][0])})(${fmtNum(A[1][1])}) - (${fmtNum(A[0][1])})(${fmtNum(A[1][0])}) = ${fmtNum(A[0][0] * A[1][1])} - (${fmtNum(A[0][1] * A[1][0])}) = \\mathbf{${fmtNum(d)}}$$`
        };
      } else {
        const A = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => randIntRange(-2, 3)));
        const d = det3(A);
        const down = A[0][0] * A[1][1] * A[2][2] + A[0][1] * A[1][2] * A[2][0] + A[0][2] * A[1][0] * A[2][1];
        const up = A[2][0] * A[1][1] * A[0][2] + A[2][1] * A[1][2] * A[0][0] + A[2][2] * A[1][0] * A[0][1];
        return {
          topic: 'ดีเทอร์มิแนนต์ 3×3',
          q: `จงหา $\\det(A)$ เมื่อกำหนด $A = ${matrixToLatex(A)}$`,
          ans: `$$\\text{คูณลง} = ${fmtNum(down)},\\quad \\text{คูณขึ้น} = ${fmtNum(up)} \\implies \\det(A) = ${fmtNum(down)} - (${fmtNum(up)}) = \\mathbf{${fmtNum(d)}}$$`
        };
      }
    }

    if (pick === 'singular') {
      const a = randChoice([-3, -2, 2, 3, 4]);
      const xVal = randIntRange(-4, 5);
      const b = randChoice([-3, -2, -1, 1, 2, 3, 4]);
      const prod = a * xVal;
      // Make c * b = a * xVal if possible, or use general equation a*x - b*c = 0
      const c = randChoice([-3, -2, -1, 1, 2, 3]);
      const rhs = b * c;
      return {
        topic: 'เมทริกซ์เอกฐาน (Singular)',
        q: `จงหาค่า $x$ ที่ทำให้เมทริกซ์ $A = \\begin{bmatrix} ${a} & ${b} \\\\ ${c} & x \\end{bmatrix}$ เป็นเมทริกซ์เอกฐาน (ไม่มีอินเวอร์ส)`,
        ans: `เงื่อนไขเมทริกซ์เอกฐานคือ $\\det(A) = 0$: $$${a}x - (${b})(${c}) = 0 \\implies ${a}x = ${rhs} \\implies x = \\mathbf{${formatFracLatex(rhs, a)}}$$`
      };
    }

    if (pick === 'inverse') {
      let A, d;
      do {
        A = [[randIntRange(-3, 4), randIntRange(-3, 4)], [randIntRange(-3, 4), randIntRange(-3, 4)]];
        d = det2(A);
      } while (d === 0 || Math.abs(d) > 8);
      const adj = calcAdjoint(A);
      const invFrac = adj.map(row => row.map(v => formatFracLatex(v, d)));
      return {
        topic: 'เมทริกซ์ผกผัน A⁻¹',
        q: `จงหาเมทริกซ์ผกผัน $A^{-1}$ ของ $A = ${matrixToLatex(A)}$`,
        ans: `$$\\det(A) = ${fmtNum(d)} \\implies A^{-1} = \\frac{1}{${fmtNum(d)}}${matrixToLatex(adj)} = ${matrixToLatex(invFrac)}$$`
      };
    }

    // Properties of det
    const n = randChoice([2, 3]);
    const dA = randChoice([-3, -2, 2, 3, 4, 5]);
    const dB = randChoice([-4, -2, 2, 3, -3]);
    const k = randChoice([-2, 2, 3]);
    const variant = randChoice([1, 2, 3]);
    if (variant === 1) {
      const ansVal = Math.pow(k, n) * dA;
      return {
        topic: 'สมบัติของดีเทอร์มิแนนต์',
        q: `กำหนดให้ $A$ เป็นเมทริกซ์ขนาด $${n} \\times ${n}$ ที่มี $\\det(A) = ${dA}$ จงหาค่าของ $\\det(${k}A)$`,
        ans: `ใช้สมบัติ $\\det(kA) = k^n \\det(A)$ โดย $n = ${n}$: $$\\det(${k}A) = (${k})^{${n}} \\cdot (${dA}) = ${Math.pow(k, n)} \\cdot (${dA}) = \\mathbf{${ansVal}}$$`
      };
    }
    if (variant === 2) {
      const ansFrac = formatFracLatex(dA * dB, 1);
      const ansInv = formatFracLatex(dA, dB);
      return {
        topic: 'สมบัติของดีเทอร์มิแนนต์',
        q: `กำหนด $A, B$ เป็นเมทริกซ์ขนาด $${n} \\times ${n}$ โดย $\\det(A) = ${dA}$ และ $\\det(B) = ${dB}$ จงหาค่าของ $\\det(AB^{-1})$`,
        ans: `ใช้สมบัติ $\\det(AB^{-1}) = \\det(A)\\det(B^{-1}) = \\dfrac{\\det(A)}{\\det(B)}$: $$\\det(AB^{-1}) = \\frac{${dA}}{${dB}} = \\mathbf{${ansInv}}$$`
      };
    }
    const ans3 = Math.pow(k, n) * dA * dB;
    return {
      topic: 'สมบัติของดีเทอร์มิแนนต์',
      q: `กำหนด $A, B$ เป็นเมทริกซ์ขนาด $${n} \\times ${n}$ โดย $\\det(A) = ${dA}$ และ $\\det(B) = ${dB}$ จงหาค่าของ $\\det(${k}A^t B)$`,
      ans: `ใช้สมบัติ $\\det(kA^t B) = k^n \\det(A^t)\\det(B) = k^n \\det(A)\\det(B)$: $$\\det(${k}A^t B) = (${k})^{${n}}(${dA})(${dB}) = \\mathbf{${ans3}}$$`
    };
  }

  function loadNewQuestion() {
    quizNum++;
    quizRevealed = false;
    quizJudged = false;
    currentQuestion = generateQuestion(quizCat);
    document.getElementById('quizCounterBadge').textContent = `ข้อที่ ${quizNum}`;
    document.getElementById('quizTopicTag').textContent = currentQuestion.topic;
    const qEl = document.getElementById('quizQuestionHtml');
    qEl.innerHTML = currentQuestion.q;
    renderAllInlineMath(qEl);
    renderQuizAnswerState();
  }

  function renderQuizAnswerState() {
    const box = document.getElementById('quizAnswerBox');
    const toggleBtn = document.getElementById('btnQuizToggle');
    const judgeBar = document.getElementById('quizJudgeBar');
    if (!quizRevealed) {
      box.className = 'quiz-ans-box hidden-ans';
      box.innerHTML = '<div style="color:var(--ink-soft);font-weight:600;">คำตอบถูกซ่อนอยู่ — กดปุ่ม "เฉลยคำตอบ" หรือกด <span class="kbd">Space</span> บนคีย์บอร์ด</div>';
      toggleBtn.textContent = '👁 เฉลยคำตอบ (Space)';
      judgeBar.style.display = 'none';
    } else {
      box.className = 'quiz-ans-box';
      box.innerHTML = `<div style="font-weight:700;color:var(--emerald);margin-bottom:6px;">เฉลยและวิธีคิด:</div><div>${currentQuestion.ans}</div>`;
      renderAllInlineMath(box);
      toggleBtn.textContent = '🙈 ซ่อนคำตอบ (Space)';
      judgeBar.style.display = quizJudged ? 'none' : 'flex';
    }
  }

  function updateScoreBadge() {
    document.getElementById('quizScoreBadge').textContent = `ถูก ${quizCorrect} / ทำแล้ว ${quizTotal}`;
  }

  document.querySelectorAll('[data-qcat]').forEach(btn => {
    btn.addEventListener('click', () => {
      quizCat = btn.dataset.qcat;
      document.querySelectorAll('[data-qcat]').forEach(b => b.classList.toggle('btn-primary', b === btn));
      loadNewQuestion();
    });
  });

  document.getElementById('btnQuizToggle').addEventListener('click', () => {
    quizRevealed = !quizRevealed;
    renderQuizAnswerState();
  });

  document.getElementById('btnQuizNext').addEventListener('click', loadNewQuestion);

  document.getElementById('btnMarkRight').addEventListener('click', () => {
    if (quizJudged) return;
    quizJudged = true;
    quizCorrect++;
    quizTotal++;
    updateScoreBadge();
    renderQuizAnswerState();
    showToast('บันทึก: ตอบถูก! (+1)');
  });

  document.getElementById('btnMarkWrong').addEventListener('click', () => {
    if (quizJudged) return;
    quizJudged = true;
    quizTotal++;
    updateScoreBadge();
    renderQuizAnswerState();
    showToast('บันทึกผลแล้ว ลองสุ่มข้อต่อไปได้เลย');
  });

  // Keyboard shortcuts for Quiz Mode
  document.addEventListener('keydown', (e) => {
    if (currentMode !== 'quiz') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space') {
      e.preventDefault();
      quizRevealed = !quizRevealed;
      renderQuizAnswerState();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      loadNewQuestion();
    }
  });

  /* ================= MODE 3: SUMMARY PROOF TOGGLES ================= */
  document.querySelectorAll('[data-proof-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.proofToggle);
      if (!target) return;
      const isOpen = target.classList.toggle('open');
      if (isOpen) renderAllInlineMath(target);
    });
  });

  /* ================= INIT ================= */
  function initApp() {
    applyTheme(safeGetStorage('kru-do-math:theme', 'light'));
    applyScale(currentScale);
    resizeDrawCanvas();
    buildMulGrids();
    buildDetGrids();
    syncGeoUI();
    resizeGeoCanvas();
    loadNewQuestion();
    renderAllInlineMath(document.body);
  }

  window.addEventListener('resize', () => {
    resizeDrawCanvas();
    if (currentMode === 'explore' && currentSublab === 'geo') {
      resizeGeoCanvas();
    }
  });

  window.addEventListener('load', initApp);
})();

window.KruLessonLoaded = true;
