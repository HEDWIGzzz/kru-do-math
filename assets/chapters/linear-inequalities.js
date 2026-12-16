(function () {
  'use strict';

  /* ==================== Safe Storage Helpers ==================== */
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
      /* ignore storage errors in restricted environments */
    }
  }

  /* ==================== KaTeX Helper ==================== */
  function renderMath(target) {
    if (!target) return;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(target, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        /* ignore math parse errors */
      }
    }
  }

  /* ==================== Math Utilities ==================== */
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function formatFractionLatex(num, den) {
    if (den === 0) return '0';
    if (num === 0) return '0';
    const sign = (num < 0) !== (den < 0) ? '-' : '';
    const an = Math.abs(num);
    const ad = Math.abs(den);
    const g = gcd(an, ad);
    const rn = an / g;
    const rd = ad / g;
    if (rd === 1) return sign + rn;
    return sign + '\\frac{' + rn + '}{' + rd + '}';
  }

  function formatNumberShort(val) {
    if (Number.isInteger(val)) return String(val);
    const r = Math.round(val * 100) / 100;
    return String(r);
  }

  function flipOp(op) {
    const map = { '<': '>', '<=': '>=', '>': '<', '>=': '<=', '!=': '!=' };
    return map[op] || op;
  }

  function opToLatex(op) {
    const map = { '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge', '!=': '\\ne' };
    return map[op] || op;
  }

  function opToSymbol(op) {
    const map = { '<': '<', '<=': '≤', '>': '>', '>=': '≥', '!=': '≠' };
    return map[op] || op;
  }

  function evalOp(lhs, op, rhs) {
    const eps = 1e-9;
    if (op === '<') return lhs < rhs - eps;
    if (op === '<=') return lhs <= rhs + eps;
    if (op === '>') return lhs > rhs + eps;
    if (op === '>=') return lhs >= rhs - eps;
    if (op === '!=') return Math.abs(lhs - rhs) > eps;
    return false;
  }

  function formatLinearLatex(a, b) {
    let s = '';
    if (a === 1) s += 'x';
    else if (a === -1) s += '-x';
    else s += a + 'x';
    if (b > 0) s += ' + ' + b;
    else if (b < 0) s += ' - ' + Math.abs(b);
    return s;
  }

  /* ==================== Toast Helper ==================== */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toastMsg');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.add('hidden');
    }, 2200);
  }

  /* ==================== App State ==================== */
  const state = {
    activeTab: 'explore',
    theme: safeGetStorage('kru-do-math:theme', 'light'),
    fontLevel: 0, // 0: normal, 1: lg, 2: xl
    penActive: false,
    penColor: '#2563EB',
    penWidth: 4,
    // Lab 1
    a: 2,
    b: 3,
    op: '<',
    c: 9,
    testX: 0,
    stepByStepMode: false,
    visibleStep: 4,
    // Lab 2 (Negative Flip)
    flipP: 2,
    flipQ: 5,
    flipFactor: 1,
    flipOp: '<',
    // Quiz
    quizCat: 'all',
    quizIdx: 0,
    quizRevealed: false,
    quizSelectedChoice: null
  };

  /* ==================== Theme, Font, Fullscreen ==================== */
  function applyTheme() {
    const root = document.documentElement;
    const icon = document.getElementById('themeIcon');
    const label = document.getElementById('themeLabel');
    if (state.theme === 'dark') {
      root.classList.add('dark');
      if (icon) icon.textContent = '☀️';
      if (label) label.textContent = 'โหมดสว่าง';
    } else {
      root.classList.remove('dark');
      if (icon) icon.textContent = '🌙';
      if (label) label.textContent = 'โหมดมืด';
    }
    renderNumberLine();
    renderFlipLab();
    renderSummaryDiagrams();
    if (state.activeTab === 'quiz' && state.quizRevealed) {
      renderQuiz();
    }
  }

  document.getElementById('themeToggleBtn').addEventListener('click', function () {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    safeSetStorage('kru-do-math:theme', state.theme);
    applyTheme();
  });

  document.getElementById('fontScaleBtn').addEventListener('click', function () {
    state.fontLevel = (state.fontLevel + 1) % 3;
    const root = document.documentElement;
    root.classList.remove('font-lg', 'font-xl');
    if (state.fontLevel === 1) {
      root.classList.add('font-lg');
      showToast('ขนาดตัวอักษร: ใหญ่');
    } else if (state.fontLevel === 2) {
      root.classList.add('font-xl');
      showToast('ขนาดตัวอักษร: ใหญ่มาก (เหมาะกับจอทีวี)');
    } else {
      showToast('ขนาดตัวอักษร: ปกติ');
    }
  });

  document.getElementById('fullscreenBtn').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(function () {
            showToast('เบราว์เซอร์ไม่รองรับโหมดเต็มจอในกรอบนี้');
          });
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    } catch (e) {
      showToast('ไม่สามารถสลับโหมดเต็มจอได้');
    }
  });

  /* ==================== Tab Switching ==================== */
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      const isTarget = btn.getAttribute('data-tab') === tabName;
      if (isTarget) {
        btn.className = 'tab-btn flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-sm font-semibold transition bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm';
      } else {
        btn.className = 'tab-btn flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-sm font-semibold transition text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
      }
    });

    ['explore', 'quiz', 'summary'].forEach(function (id) {
      const sec = document.getElementById('tab-' + id);
      if (sec) {
        if (id === tabName) sec.classList.remove('hidden');
        else sec.classList.add('hidden');
      }
    });

    if (tabName === 'quiz') renderQuiz();
    if (tabName === 'summary') {
      renderSummaryDiagrams();
      renderMath(document.getElementById('tab-summary'));
    }
  }

  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-tab'));
    });
  });

  /* ==================== Pen Drawing Overlay ==================== */
  const canvas = document.getElementById('drawCanvas');
  const ctx = canvas.getContext('2d');
  let drawing = false;
  let lastX = 0;
  let lastY = 0;

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function togglePenMode(force) {
    state.penActive = typeof force === 'boolean' ? force : !state.penActive;
    const toolbar = document.getElementById('penToolbar');
    const toggleBtn = document.getElementById('penToggleBtn');
    if (state.penActive) {
      canvas.classList.add('active');
      toolbar.classList.remove('hidden');
      toggleBtn.classList.add('bg-blue-600', 'text-white', 'border-blue-600');
      toggleBtn.classList.remove('bg-white', 'dark:bg-slate-800');
    } else {
      canvas.classList.remove('active');
      toolbar.classList.add('hidden');
      toggleBtn.classList.remove('bg-blue-600', 'text-white', 'border-blue-600');
      toggleBtn.classList.add('bg-white', 'dark:bg-slate-800');
    }
  }

  document.getElementById('penToggleBtn').addEventListener('click', function () {
    togglePenMode();
  });
  document.getElementById('penCloseBtn').addEventListener('click', function () {
    togglePenMode(false);
  });
  document.getElementById('penClearBtn').addEventListener('click', function () {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });
  document.getElementById('penWidthBtn').addEventListener('click', function () {
    if (state.penWidth === 4) {
      state.penWidth = 8;
      this.textContent = 'เส้น: หนา';
    } else if (state.penWidth === 8) {
      state.penWidth = 2;
      this.textContent = 'เส้น: เล็ก';
    } else {
      state.penWidth = 4;
      this.textContent = 'เส้น: กลาง';
    }
  });

  document.querySelectorAll('.pen-color-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.penColor = btn.getAttribute('data-pen-color');
      document.querySelectorAll('.pen-color-btn').forEach(function (b) {
        b.classList.remove('ring-2', 'ring-offset-2', 'ring-blue-600', 'ring-red-600', 'ring-green-600', 'ring-amber-600', 'dark:ring-offset-slate-900');
      });
      btn.classList.add('ring-2', 'ring-offset-2', 'ring-blue-600', 'dark:ring-offset-slate-900');
    });
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (!state.penActive) return;
    drawing = true;
    lastX = e.clientX;
    lastY = e.clientY;
    ctx.beginPath();
    ctx.arc(lastX, lastY, state.penWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = state.penColor;
    ctx.fill();
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!drawing || !state.penActive) return;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(e.clientX, e.clientY);
    ctx.strokeStyle = state.penColor;
    ctx.lineWidth = state.penWidth;
    ctx.stroke();
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('pointerup', function () {
    drawing = false;
  });

  /* ==================== SVG Number Line Builder ==================== */
  function getPalette() {
    const dark = state.theme === 'dark';
    return {
      axis: dark ? '#64748B' : '#475569',
      tickText: dark ? '#CBD5E1' : '#334155',
      zeroText: dark ? '#F8FAFC' : '#0F172A',
      ray: dark ? '#3B82F6' : '#2563EB',
      bg: dark ? '#0F172A' : '#FFFFFF',
      testTrue: '#16A34A',
      testFalse: '#DC2626',
      flipBefore: dark ? '#38BDF8' : '#0284C7',
      flipAfter: '#E11D48'
    };
  }

  function computeBounds(boundary) {
    let min = -10;
    let max = 10;
    if (boundary < -8 || boundary > 8) {
      const center = Math.round(boundary);
      min = center - 10;
      max = center + 10;
    }
    return { min: min, max: max };
  }

  function renderNumberLine() {
    const svg = document.getElementById('numberLineSvg');
    if (!svg) return;
    const pal = getPalette();

    const num = state.c - state.b;
    const den = state.a;
    const solOp = den < 0 ? flipOp(state.op) : state.op;
    const boundary = num / den;
    const isClosed = solOp === '<=' || solOp === '>=';

    const bounds = computeBounds(boundary);
    const min = bounds.min;
    const max = bounds.max;

    // Keep testX slider within bounds
    const rangeTest = document.getElementById('rangeTestX');
    if (rangeTest) {
      rangeTest.min = min;
      rangeTest.max = max;
      if (state.testX < min) state.testX = min;
      if (state.testX > max) state.testX = max;
      rangeTest.value = state.testX;
    }

    const padL = 52;
    const padR = 52;
    const width = 800;
    const axisY = 105;
    const toX = function (v) {
      return padL + ((v - min) / (max - min)) * (width - padL - padR);
    };

    const bx = toX(boundary);
    const tx = toX(state.testX);
    const testIsTrue = evalOp(state.a * state.testX + state.b, state.op, state.c);

    let html = '';

    // Defs for arrowheads
    html += `<defs>
      <marker id="arrowBlue" markerWidth="10" markerHeight="10" refX="7" refY="5" orient="auto">
        <path d="M0,1 L9,5 L0,9 Z" fill="${pal.ray}" />
      </marker>
      <marker id="arrowBlueLeft" markerWidth="10" markerHeight="10" refX="2" refY="5" orient="auto">
        <path d="M9,1 L0,5 L9,9 Z" fill="${pal.ray}" />
      </marker>
      <marker id="arrowAxisR" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
        <path d="M0,1 L7,4 L0,7 Z" fill="${pal.axis}" />
      </marker>
      <marker id="arrowAxisL" markerWidth="8" markerHeight="8" refX="1" refY="4" orient="auto">
        <path d="M7,1 L0,4 L7,7 Z" fill="${pal.axis}" />
      </marker>
    </defs>`;

    // Base axis
    html += `<line x1="${padL - 22}" y1="${axisY}" x2="${width - padR + 22}" y2="${axisY}" stroke="${pal.axis}" stroke-width="2.5" marker-start="url(#arrowAxisL)" marker-end="url(#arrowAxisR)" />`;

    // Ticks
    for (let v = min; v <= max; v++) {
      const x = toX(v);
      const isZero = v === 0;
      const tickH = isZero ? 10 : 6;
      html += `<line x1="${x}" y1="${axisY - tickH}" x2="${x}" y2="${axisY + tickH}" stroke="${pal.axis}" stroke-width="${isZero ? 2.5 : 1.5}" />`;
      if (v % 2 === 0 || isZero || (max - min <= 14)) {
        html += `<text x="${x}" y="${axisY + 26}" text-anchor="middle" font-size="${isZero ? '14' : '12'}" font-weight="${isZero ? '700' : '500'}" fill="${isZero ? pal.zeroText : pal.tickText}">${v}</text>`;
      }
    }

    // Solution Ray
    const rayY = 64;
    html += `<line x1="${bx}" y1="${axisY}" x2="${bx}" y2="${rayY}" stroke="${pal.ray}" stroke-width="2" stroke-dasharray="4 4" />`;

    if (solOp === '<' || solOp === '<=') {
      html += `<line x1="${bx}" y1="${rayY}" x2="${padL - 20}" y2="${rayY}" stroke="${pal.ray}" stroke-width="5" marker-end="url(#arrowBlue)" />`;
    } else if (solOp === '>' || solOp === '>=') {
      html += `<line x1="${bx}" y1="${rayY}" x2="${width - padR + 20}" y2="${rayY}" stroke="${pal.ray}" stroke-width="5" marker-end="url(#arrowBlue)" />`;
    } else if (solOp === '!=') {
      html += `<line x1="${bx - 7}" y1="${rayY}" x2="${padL - 20}" y2="${rayY}" stroke="${pal.ray}" stroke-width="5" marker-end="url(#arrowBlue)" />`;
      html += `<line x1="${bx + 7}" y1="${rayY}" x2="${width - padR + 20}" y2="${rayY}" stroke="${pal.ray}" stroke-width="5" marker-end="url(#arrowBlue)" />`;
    }

    // Boundary Dot (Open or Closed)
    const dotFill = isClosed ? pal.ray : pal.bg;
    html += `<circle cx="${bx}" cy="${rayY}" r="8" fill="${dotFill}" stroke="${pal.ray}" stroke-width="3.5" />`;

    // Boundary Label
    const bText = Number.isInteger(boundary) ? String(boundary) : formatNumberShort(boundary);
    html += `<rect x="${bx - 26}" y="${rayY - 34}" width="52" height="22" rx="6" fill="${pal.ray}" />`;
    html += `<text x="${bx}" y="${rayY - 19}" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">${bText}</text>`;

    // Test Point Marker
    const testColor = testIsTrue ? pal.testTrue : pal.testFalse;
    html += `<line x1="${tx}" y1="${axisY}" x2="${tx}" y2="${axisY + 46}" stroke="${testColor}" stroke-width="2.5" />`;
    html += `<polygon points="${tx},${axisY + 4} ${tx - 7},${axisY + 16} ${tx + 7},${axisY + 16}" fill="${testColor}" />`;
    html += `<rect x="${tx - 38}" y="${axisY + 42}" width="76" height="24" rx="8" fill="${testColor}" />`;
    html += `<text x="${tx}" y="${axisY + 58}" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">x = ${formatNumberShort(state.testX)}</text>`;

    svg.innerHTML = html;

    // Update Test Point UI
    document.getElementById('testXVal').textContent = formatNumberShort(state.testX);
    const badge = document.getElementById('testResultBadge');
    if (testIsTrue) {
      badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      badge.textContent = '✓ เป็นจริง (อยู่ในคำตอบ)';
    } else {
      badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300';
      badge.textContent = '✗ เป็นเท็จ (ไม่อยู่ในคำตอบ)';
    }

    const lhsVal = state.a * state.testX + state.b;
    const subEl = document.getElementById('testSubstitution');
    subEl.innerHTML = `แทนค่า $x = ${formatNumberShort(state.testX)}$: $${state.a}(${formatNumberShort(state.testX)}) ${state.b >= 0 ? '+ ' + state.b : '- ' + Math.abs(state.b)} = ${formatNumberShort(lhsVal)}$ $\\Rightarrow$ $${formatNumberShort(lhsVal)} ${opToLatex(state.op)} ${state.c}$ (${testIsTrue ? '<strong class="text-emerald-600 dark:text-emerald-400">จริง</strong>' : '<strong class="text-rose-600 dark:text-rose-400">เท็จ</strong>'})`;
    renderMath(subEl);

    // Update Summary Badge
    const ansLatex = formatFractionLatex(num, den);
    const summaryBadge = document.getElementById('ineqSummaryBadge');
    summaryBadge.innerHTML = `คำตอบ: $x ${opToLatex(solOp)} ${ansLatex}$`;
    renderMath(summaryBadge);
  }

  /* ==================== SVG Click/Drag for Test X ==================== */
  const nlSvg = document.getElementById('numberLineSvg');
  let draggingTest = false;

  function updateTestFromPointer(e) {
    const rect = nlSvg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 800;
    const boundary = (state.c - state.b) / state.a;
    const bounds = computeBounds(boundary);
    const padL = 52;
    const padR = 52;
    const ratio = Math.max(0, Math.min(1, (relX - padL) / (800 - padL - padR)));
    const rawVal = bounds.min + ratio * (bounds.max - bounds.min);
    state.testX = Math.round(rawVal * 2) / 2;
    renderNumberLine();
  }

  nlSvg.addEventListener('pointerdown', function (e) {
    if (state.penActive) return;
    draggingTest = true;
    updateTestFromPointer(e);
  });
  window.addEventListener('pointermove', function (e) {
    if (!draggingTest) return;
    updateTestFromPointer(e);
  });
  window.addEventListener('pointerup', function () {
    draggingTest = false;
  });

  /* ==================== Step-by-Step Solver ==================== */
  function renderSolverSteps() {
    const container = document.getElementById('solverStepsContainer');
    if (!container) return;

    const a = state.a;
    const b = state.b;
    const op = state.op;
    const c = state.c;
    const rhsAfterB = c - b;
    const flipped = a < 0 && op !== '!=';
    const solOp = a < 0 ? flipOp(op) : op;
    const fracLatex = formatFractionLatex(rhsAfterB, a);
    const decVal = rhsAfterB / a;
    const decStr = Number.isInteger(decVal) ? '' : ` \\approx ${formatNumberShort(decVal)}`;

    const steps = [];
    steps.push({
      title: 'ขั้นที่ 1: โจทย์ตั้งต้น',
      math: `$$${formatLinearLatex(a, b)} ${opToLatex(op)} ${c}$$`,
      note: 'เป้าหมายคือจัดรูปให้เหลือตัวแปร $x$ เพียงตัวเดียว'
    });

    if (b !== 0) {
      const actionB = b > 0 ? `ลบด้วย $${b}$ ทั้งสองข้าง` : `บวกด้วย $${Math.abs(b)}$ ทั้งสองข้าง`;
      steps.push({
        title: 'ขั้นที่ 2: กำจัดค่าคงตัว ($b$)',
        math: `$$${a === 1 ? 'x' : a === -1 ? '-x' : a + 'x'} ${opToLatex(op)} ${c} ${b > 0 ? '- ' + b : '+ ' + Math.abs(b)} = ${rhsAfterB}$$`,
        note: `${actionB} (เครื่องหมายอสมการคงเดิม)`
      });
    } else {
      steps.push({
        title: 'ขั้นที่ 2: ฝั่งซ้ายไม่มีค่าคงตัว $b$',
        math: `$$${a === 1 ? 'x' : a === -1 ? '-x' : a + 'x'} ${opToLatex(op)} ${rhsAfterB}$$`,
        note: 'พร้อมหารด้วยสัมประสิทธิ์หน้า $x$'
      });
    }

    if (a !== 1) {
      steps.push({
        title: a < 0 ? 'ขั้นที่ 3: หารด้วยจำนวนลบ (ระวัง!)' : 'ขั้นที่ 3: หารด้วยสัมประสิทธิ์ $a$',
        math: `$$x ${opToLatex(solOp)} \\frac{${rhsAfterB}}{${a}}$$`,
        note: flipped
          ? `หารทั้งสองข้างด้วย $${a}$ (จำนวนลบ) ต้อง<strong>กลับเครื่องหมาย</strong>จาก $${opToLatex(op)}$ เป็น $${opToLatex(solOp)}$`
          : `หารทั้งสองข้างด้วย $${a}$ ${a < 0 ? '(จำนวนลบ)' : '(จำนวนบวก เครื่องหมายคงเดิม)'}`,
        alert: flipped
      });
    }

    steps.push({
      title: 'สรุปคำตอบของอสมการ',
      math: `$$x ${opToLatex(solOp)} ${fracLatex}${decStr}$$`,
      note: solOp === '<' || solOp === '>' || solOp === '!='
        ? 'เขียนกราฟด้วย <strong>จุดโปร่ง ○</strong>'
        : 'เขียนกราฟด้วย <strong>จุดทึบ ●</strong>',
      final: true
    });

    const limit = state.stepByStepMode ? Math.min(state.visibleStep, steps.length) : steps.length;
    let html = '';
    for (let i = 0; i < limit; i++) {
      const st = steps[i];
      const cardCls = st.alert
        ? 'border-rose-300 dark:border-rose-700 bg-rose-50/80 dark:bg-rose-950/40'
        : st.final
          ? 'border-blue-300 dark:border-blue-700 bg-blue-50/70 dark:bg-blue-950/30'
          : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50';
      html += `<div class="p-3 rounded-xl border ${cardCls}">
        <div class="text-xs font-bold ${st.alert ? 'text-rose-700 dark:text-rose-300' : st.final ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'}">${st.title}</div>
        <div class="my-1 text-slate-900 dark:text-white">${st.math}</div>
        <div class="text-xs text-slate-600 dark:text-slate-300">${st.note}</div>
      </div>`;
    }
    container.innerHTML = html;
    renderMath(container);

    const stepControls = document.getElementById('stepRevealControls');
    const stepProg = document.getElementById('stepProgressText');
    if (state.stepByStepMode) {
      stepControls.classList.remove('hidden');
      stepProg.textContent = `ขั้นที่ ${limit} / ${steps.length}`;
    } else {
      stepControls.classList.add('hidden');
    }
  }

  /* ==================== Lab 1 Controls Binding ==================== */
  function syncLab1UI() {
    document.getElementById('valA').textContent = state.a;
    document.getElementById('valB').textContent = state.b;
    document.getElementById('valC').textContent = state.c;
    document.getElementById('rangeA').value = state.a;
    document.getElementById('rangeB').value = state.b;
    document.getElementById('rangeC').value = state.c;

    const hint = document.getElementById('opDotHint');
    if (state.op === '<=' || state.op === '>=') {
      hint.textContent = 'จุดทึบ ●';
    } else {
      hint.textContent = 'จุดโปร่ง ○';
    }

    document.querySelectorAll('.op-btn').forEach(function (btn) {
      const isSel = btn.getAttribute('data-op') === state.op;
      if (isSel) {
        btn.className = 'op-btn py-2 rounded-lg font-bold text-base border transition bg-blue-600 text-white border-blue-600';
      } else {
        btn.className = 'op-btn py-2 rounded-lg font-bold text-base border transition bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800';
      }
    });

    renderNumberLine();
    renderSolverSteps();
  }

  function stepA(delta) {
    let next = state.a + delta;
    if (next === 0) next += delta;
    if (next >= -6 && next <= 6) {
      state.a = next;
      syncLab1UI();
    }
  }

  document.getElementById('decA').addEventListener('click', function () { stepA(-1); });
  document.getElementById('incA').addEventListener('click', function () { stepA(1); });
  document.getElementById('rangeA').addEventListener('input', function () {
    let v = parseInt(this.value, 10);
    if (v === 0) v = state.a > 0 ? -1 : 1;
    state.a = v;
    syncLab1UI();
  });

  document.getElementById('decB').addEventListener('click', function () {
    if (state.b > -12) { state.b--; syncLab1UI(); }
  });
  document.getElementById('incB').addEventListener('click', function () {
    if (state.b < 12) { state.b++; syncLab1UI(); }
  });
  document.getElementById('rangeB').addEventListener('input', function () {
    state.b = parseInt(this.value, 10);
    syncLab1UI();
  });

  document.getElementById('decC').addEventListener('click', function () {
    if (state.c > -15) { state.c--; syncLab1UI(); }
  });
  document.getElementById('incC').addEventListener('click', function () {
    if (state.c < 15) { state.c++; syncLab1UI(); }
  });
  document.getElementById('rangeC').addEventListener('input', function () {
    state.c = parseInt(this.value, 10);
    syncLab1UI();
  });

  document.querySelectorAll('.op-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.op = btn.getAttribute('data-op');
      syncLab1UI();
    });
  });

  document.querySelectorAll('.preset-ineq-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.a = parseInt(btn.getAttribute('data-a'), 10);
      state.b = parseInt(btn.getAttribute('data-b'), 10);
      state.op = btn.getAttribute('data-op');
      state.c = parseInt(btn.getAttribute('data-c'), 10);
      state.testX = 0;
      syncLab1UI();
    });
  });

  document.getElementById('decTestX').addEventListener('click', function () {
    state.testX = Math.round((state.testX - 1) * 2) / 2;
    renderNumberLine();
  });
  document.getElementById('incTestX').addEventListener('click', function () {
    state.testX = Math.round((state.testX + 1) * 2) / 2;
    renderNumberLine();
  });
  document.getElementById('rangeTestX').addEventListener('input', function () {
    state.testX = parseFloat(this.value);
    renderNumberLine();
  });

  document.getElementById('toggleStepsBtn').addEventListener('click', function () {
    state.stepByStepMode = !state.stepByStepMode;
    state.visibleStep = state.stepByStepMode ? 1 : 4;
    this.textContent = state.stepByStepMode ? 'แสดงทั้งหมด' : 'ทีละขั้น';
    renderSolverSteps();
  });
  document.getElementById('prevStepBtn').addEventListener('click', function () {
    if (state.visibleStep > 1) {
      state.visibleStep--;
      renderSolverSteps();
    }
  });
  document.getElementById('nextStepBtn').addEventListener('click', function () {
    if (state.visibleStep < 4) {
      state.visibleStep++;
      renderSolverSteps();
    }
  });

  /* ==================== Lab 2: Negative Flip Visualizer ==================== */
  function renderFlipLab() {
    const svg = document.getElementById('flipSvg');
    const stmtEl = document.getElementById('flipStatement');
    const expEl = document.getElementById('flipExplanation');
    if (!svg || !stmtEl || !expEl) return;

    const pal = getPalette();
    const p = state.flipP;
    const q = state.flipQ;
    const k = state.flipFactor;
    const np = p * k;
    const nq = q * k;
    const isNeg = k < 0;
    const afterOp = isNeg ? flipOp(state.flipOp) : state.flipOp;

    // Statement
    if (k === 1) {
      stmtEl.innerHTML = `ตั้งต้น: $${p} ${opToLatex(state.flipOp)} ${q}$ <span class="text-sm font-normal text-slate-500 dark:text-slate-400">(ลองกดคูณ/หารด้วยจำนวนลบทางขวา)</span>`;
      expEl.innerHTML = `บนเส้นจำนวน $${p}$ อยู่ทางซ้ายของ $${q}$ ดังนั้น $${p} < ${q}$ เป็นจริง`;
    } else {
      const opWord = k === -0.5 ? 'หารด้วย $-2$' : k > 0 ? `คูณด้วย $+${k}$` : `คูณด้วย $${k}$`;
      stmtEl.innerHTML = `จาก $${p} ${opToLatex(state.flipOp)} ${q}$ เมื่อ${opWord} $\\Rightarrow$ <span class="${isNeg ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}">$${formatNumberShort(np)} ${opToLatex(afterOp)} ${formatNumberShort(nq)}$</span>`;
      if (isNeg) {
        expEl.innerHTML = `<strong>สังเกตการกลับข้าง:</strong> เพราะคูณ/หารด้วยจำนวนลบ ตำแหน่งบนเส้นจำนวนจะ<strong>สะท้อนข้าม $0$</strong> ทำให้ $${formatNumberShort(np)}$ ย้ายไปอยู่ทางขวาของ $${formatNumberShort(nq)}$ ดังนั้นต้องกลับเครื่องหมายจาก $${opToLatex(state.flipOp)}$ เป็น <strong>$${opToLatex(afterOp)}$</strong>`;
      } else {
        expEl.innerHTML = `<strong>เมื่อคูณด้วยจำนวนบวก ($+2$):</strong> ระยะห่างขยายออกทางเดิม ไม่มีการสลับฝั่งซ้าย-ขวา เครื่องหมายจึง<strong>คงเดิม</strong> ($${formatNumberShort(np)} < ${formatNumberShort(nq)}$)`;
      }
    }
    renderMath(stmtEl);
    renderMath(expEl);

    // SVG Drawing
    const min = -14;
    const max = 14;
    const padL = 48;
    const padR = 48;
    const width = 800;
    const toX = function (v) {
      return padL + ((v - min) / (max - min)) * (width - padL - padR);
    };

    const yTop = 55;
    const yBot = 135;

    let html = `<defs>
      <marker id="flipArrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
        <path d="M0,1 L7,4 L0,7 Z" fill="${pal.flipAfter}" />
      </marker>
    </defs>`;

    // Top axis (Before)
    html += `<text x="16" y="${yTop - 22}" font-size="12" font-weight="700" fill="${pal.tickText}">ก่อนคูณ/หาร</text>`;
    html += `<line x1="${padL - 15}" y1="${yTop}" x2="${width - padR + 15}" y2="${yTop}" stroke="${pal.axis}" stroke-width="2" />`;

    // Bottom axis (After)
    html += `<text x="16" y="${yBot - 22}" font-size="12" font-weight="700" fill="${pal.tickText}">หลังคูณ/หาร</text>`;
    html += `<line x1="${padL - 15}" y1="${yBot}" x2="${width - padR + 15}" y2="${yBot}" stroke="${pal.axis}" stroke-width="2" />`;

    // Zero mirror line
    const zeroX = toX(0);
    html += `<line x1="${zeroX}" y1="20" x2="${zeroX}" y2="165" stroke="${pal.axis}" stroke-width="1.5" stroke-dasharray="4 4" />`;

    for (let v = min; v <= max; v += 2) {
      const x = toX(v);
      html += `<line x1="${x}" y1="${yTop - 4}" x2="${x}" y2="${yTop + 4}" stroke="${pal.axis}" stroke-width="1.5" />`;
      html += `<line x1="${x}" y1="${yBot - 4}" x2="${x}" y2="${yBot + 4}" stroke="${pal.axis}" stroke-width="1.5" />`;
      html += `<text x="${x}" y="${yBot + 20}" text-anchor="middle" font-size="11" fill="${pal.tickText}">${v}</text>`;
    }

    // Before dots
    const px = toX(p);
    const qx = toX(q);
    html += `<circle cx="${px}" cy="${yTop}" r="8" fill="${pal.flipBefore}" />`;
    html += `<text x="${px}" y="${yTop - 14}" text-anchor="middle" font-size="13" font-weight="700" fill="${pal.flipBefore}">${p}</text>`;

    html += `<circle cx="${qx}" cy="${yTop}" r="8" fill="#0EA5E9" />`;
    html += `<text x="${qx}" y="${yTop - 14}" text-anchor="middle" font-size="13" font-weight="700" fill="#0EA5E9">${q}</text>`;

    // After dots & connecting arrows
    const npx = toX(np);
    const nqx = toX(nq);

    if (k !== 1) {
      html += `<path d="M ${px} ${yTop + 10} Q ${(px + npx) / 2} ${(yTop + yBot) / 2} ${npx} ${yBot - 12}" fill="none" stroke="${pal.flipAfter}" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#flipArrow)" />`;
      html += `<path d="M ${qx} ${yTop + 10} Q ${(qx + nqx) / 2} ${(yTop + yBot) / 2} ${nqx} ${yBot - 12}" fill="none" stroke="${pal.flipAfter}" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#flipArrow)" />`;
    }

    html += `<circle cx="${npx}" cy="${yBot}" r="8" fill="${pal.flipAfter}" />`;
    html += `<text x="${npx}" y="${yBot - 14}" text-anchor="middle" font-size="13" font-weight="700" fill="${pal.flipAfter}">${formatNumberShort(np)}</text>`;

    html += `<circle cx="${nqx}" cy="${yBot}" r="8" fill="#F97316" />`;
    html += `<text x="${nqx}" y="${yBot - 14}" text-anchor="middle" font-size="13" font-weight="700" fill="#F97316">${formatNumberShort(nq)}</text>`;

    svg.innerHTML = html;
  }

  document.querySelectorAll('.flip-preset-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.flipP = parseInt(btn.getAttribute('data-p'), 10);
      state.flipQ = parseInt(btn.getAttribute('data-q'), 10);
      state.flipFactor = 1;
      renderFlipLab();
    });
  });

  document.querySelectorAll('.flip-op-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.flipFactor = parseFloat(btn.getAttribute('data-factor'));
      renderFlipLab();
    });
  });

  document.getElementById('flipResetBtn').addEventListener('click', function () {
    state.flipFactor = 1;
    renderFlipLab();
  });

  /* ==================== Tab 2: Classroom Quiz ==================== */
  const quizBank = lessonExamples.quizBank();

  function getFilteredQuiz() {
    if (state.quizCat === 'all') return quizBank;
    return quizBank.filter(function (q) { return q.cat === state.quizCat; });
  }

  function renderMiniNumberLine(svgId, val, op) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const pal = getPalette();
    const isClosed = op === '<=' || op === '>=';
    const min = Math.floor(val) - 5;
    const max = Math.floor(val) + 5;
    const width = 800;
    const padL = 60;
    const padR = 60;
    const axisY = 75;
    const toX = function (v) {
      return padL + ((v - min) / (max - min)) * (width - padL - padR);
    };
    const bx = toX(val);
    const rayY = 40;

    let html = `<defs>
      <marker id="miniArrow_${svgId}" markerWidth="9" markerHeight="9" refX="6" refY="4.5" orient="auto">
        <path d="M0,1 L8,4.5 L0,8 Z" fill="${pal.ray}" />
      </marker>
    </defs>`;
    html += `<line x1="${padL - 15}" y1="${axisY}" x2="${width - padR + 15}" y2="${axisY}" stroke="${pal.axis}" stroke-width="2" />`;
    for (let v = min; v <= max; v++) {
      const x = toX(v);
      html += `<line x1="${x}" y1="${axisY - 5}" x2="${x}" y2="${axisY + 5}" stroke="${pal.axis}" stroke-width="1.5" />`;
      html += `<text x="${x}" y="${axisY + 22}" text-anchor="middle" font-size="12" font-weight="${v === val ? '700' : '500'}" fill="${pal.tickText}">${v}</text>`;
    }
    html += `<line x1="${bx}" y1="${axisY}" x2="${bx}" y2="${rayY}" stroke="${pal.ray}" stroke-width="2" stroke-dasharray="3 3" />`;
    if (op === '<' || op === '<=') {
      html += `<line x1="${bx}" y1="${rayY}" x2="${padL - 15}" y2="${rayY}" stroke="${pal.ray}" stroke-width="4.5" marker-end="url(#miniArrow_${svgId})" />`;
    } else if (op === '>' || op === '>=') {
      html += `<line x1="${bx}" y1="${rayY}" x2="${width - padR + 15}" y2="${rayY}" stroke="${pal.ray}" stroke-width="4.5" marker-end="url(#miniArrow_${svgId})" />`;
    } else if (op === '!=') {
      html += `<line x1="${bx - 6}" y1="${rayY}" x2="${padL - 15}" y2="${rayY}" stroke="${pal.ray}" stroke-width="4.5" marker-end="url(#miniArrow_${svgId})" />`;
      html += `<line x1="${bx + 6}" y1="${rayY}" x2="${width - padR + 15}" y2="${rayY}" stroke="${pal.ray}" stroke-width="4.5" marker-end="url(#miniArrow_${svgId})" />`;
    }
    html += `<circle cx="${bx}" cy="${rayY}" r="7.5" fill="${isClosed ? pal.ray : pal.bg}" stroke="${pal.ray}" stroke-width="3" />`;
    svg.innerHTML = html;
  }

  function renderQuiz() {
    const list = getFilteredQuiz();
    if (state.quizIdx >= list.length) state.quizIdx = 0;
    if (state.quizIdx < 0) state.quizIdx = list.length - 1;
    const q = list[state.quizIdx];

    document.getElementById('quizCounter').textContent = `ข้อที่ ${state.quizIdx + 1} / ${list.length}`;
    document.getElementById('quizCategoryBadge').textContent = q.catLabel;

    const promptEl = document.getElementById('quizPrompt');
    promptEl.innerHTML = q.prompt;
    renderMath(promptEl);

    const choicesEl = document.getElementById('quizChoices');
    const labels = ['ก.', 'ข.', 'ค.', 'ง.'];
    let chHtml = '';
    q.choices.forEach(function (ch, idx) {
      let cls = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/30';
      if (state.quizRevealed) {
        if (idx === q.answerIdx) {
          cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 ring-2 ring-emerald-500';
        } else if (state.quizSelectedChoice === idx) {
          cls = 'border-rose-400 bg-rose-50 dark:bg-rose-950/40';
        }
      } else if (state.quizSelectedChoice === idx) {
        cls = 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 ring-2 ring-blue-500';
      }
      chHtml += `<button type="button" data-choice="${idx}" class="quiz-choice-btn text-left p-4 rounded-xl border font-semibold text-base transition flex items-center gap-3 ${cls}">
        <span class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-sm shrink-0">${labels[idx]}</span>
        <span class="flex-1">${ch}</span>
      </button>`;
    });
    choicesEl.innerHTML = chHtml;
    renderMath(choicesEl);

    document.querySelectorAll('.quiz-choice-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.quizSelectedChoice = parseInt(btn.getAttribute('data-choice'), 10);
        const pickStatus = document.getElementById('quizPickStatus');
        pickStatus.textContent = `เลือกตัวเลือก ${labels[state.quizSelectedChoice]} แล้ว (กด Space หรือปุ่มเพื่อเฉลย)`;
        renderQuiz();
      });
    });

    const revealBtn = document.getElementById('quizRevealBtn');
    const expBox = document.getElementById('quizExplanationBox');
    const expText = document.getElementById('quizExplanationText');
    const nlWrap = document.getElementById('quizNumberLineWrap');

    if (state.quizRevealed) {
      revealBtn.textContent = '🙈 ซ่อนเฉลย (Space)';
      expBox.classList.remove('hidden');
      expText.innerHTML = q.explanation;
      renderMath(expText);
      if (q.nl) {
        nlWrap.classList.remove('hidden');
        renderMiniNumberLine('quizNumberLineSvg', q.nl.val, q.nl.op);
      } else {
        nlWrap.classList.add('hidden');
      }
    } else {
      revealBtn.textContent = '👁️ เฉลยคำตอบ (Space)';
      expBox.classList.add('hidden');
    }
  }

  document.querySelectorAll('.quiz-cat-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.quizCat = btn.getAttribute('data-cat');
      state.quizIdx = 0;
      state.quizRevealed = false;
      state.quizSelectedChoice = null;
      document.querySelectorAll('.quiz-cat-btn').forEach(function (b) {
        const active = b.getAttribute('data-cat') === state.quizCat;
        b.className = active
          ? 'quiz-cat-btn px-3 py-1.5 rounded-xl text-sm font-semibold bg-blue-600 text-white transition'
          : 'quiz-cat-btn px-3 py-1.5 rounded-xl text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition';
      });
      renderQuiz();
    });
  });

  document.getElementById('quizPrevBtn').addEventListener('click', function () {
    state.quizIdx--;
    state.quizRevealed = false;
    state.quizSelectedChoice = null;
    renderQuiz();
  });

  document.getElementById('quizNextBtn').addEventListener('click', function () {
    state.quizIdx++;
    state.quizRevealed = false;
    state.quizSelectedChoice = null;
    renderQuiz();
  });

  function randomizeQuiz() {
    const list = getFilteredQuiz();
    if (list.length <= 1) return;
    let next = state.quizIdx;
    while (next === state.quizIdx) {
      next = Math.floor(Math.random() * list.length);
    }
    state.quizIdx = next;
    state.quizRevealed = false;
    state.quizSelectedChoice = null;
    renderQuiz();
  }

  document.getElementById('quizRandomBtn').addEventListener('click', randomizeQuiz);
  document.getElementById('quizRevealBtn').addEventListener('click', function () {
    state.quizRevealed = !state.quizRevealed;
    renderQuiz();
  });

  /* ==================== Keyboard Shortcuts (Quiz) ==================== */
  window.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (state.activeTab !== 'quiz') return;

    if (e.code === 'Space') {
      e.preventDefault();
      state.quizRevealed = !state.quizRevealed;
      renderQuiz();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      randomizeQuiz();
    }
  });

  /* ==================== Tab 3: Summary Mini SVGs ==================== */
  function renderSummaryDiagrams() {
    const openSvg = document.getElementById('summaryOpenSvg');
    const closedSvg = document.getElementById('summaryClosedSvg');
    if (!openSvg || !closedSvg) return;
    const pal = getPalette();

    function drawMini(svgEl, isClosed, label) {
      const y = 45;
      let html = `<defs>
        <marker id="sumArr_${isClosed}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7 Z" fill="${pal.ray}" />
        </marker>
      </defs>`;
      html += `<line x1="30" y1="${y}" x2="370" y2="${y}" stroke="${pal.axis}" stroke-width="2" />`;
      for (let i = 0; i <= 6; i++) {
        const x = 60 + i * 46;
        html += `<line x1="${x}" y1="${y - 4}" x2="${x}" y2="${y + 4}" stroke="${pal.axis}" stroke-width="1.5" />`;
        html += `<text x="${x}" y="${y + 18}" text-anchor="middle" font-size="11" fill="${pal.tickText}">${i}</text>`;
      }
      const bx = 60 + 3 * 46;
      html += `<line x1="${bx}" y1="${y - 20}" x2="365" y2="${y - 20}" stroke="${pal.ray}" stroke-width="4" marker-end="url(#sumArr_${isClosed})" />`;
      html += `<line x1="${bx}" y1="${y}" x2="${bx}" y2="${y - 20}" stroke="${pal.ray}" stroke-width="1.5" stroke-dasharray="3 3" />`;
      html += `<circle cx="${bx}" cy="${y - 20}" r="6.5" fill="${isClosed ? pal.ray : pal.bg}" stroke="${pal.ray}" stroke-width="3" />`;
      html += `<text x="200" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="${pal.ray}">${label}</text>`;
      svgEl.innerHTML = html;
    }

    drawMini(openSvg, false, 'x > 3 (ไม่รวม 3)');
    drawMini(closedSvg, true, 'x ≥ 3 (รวม 3 ด้วย)');
  }

  /* ==================== Initial Boot ==================== */
  function initApp() {
    applyTheme();
    syncLab1UI();
    renderFlipLab();
    renderSummaryDiagrams();
    renderMath(document.body);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
  window.addEventListener('load', function () {
    renderMath(document.body);
  });
})();

window.KruLessonLoaded = true;
