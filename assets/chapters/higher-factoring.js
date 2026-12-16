(function () {
  'use strict';

  // ---------- Safe Storage ----------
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
      // Ignore storage restrictions
    }
  }

  // ---------- KaTeX Helper ----------
  function renderMath(el) {
    if (!el || typeof window.renderMathInElement !== 'function') return;
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  }

  // ---------- Toast ----------
  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  // ---------- Theme, Font Scale, Fullscreen ----------
  const themeBtn = document.getElementById('themeBtn');
  const fontBtn = document.getElementById('fontBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const fontScales = [1, 1.12, 1.24];
  const fontLabels = ['A+', 'A++', 'A'];
  let fontIdx = parseInt(safeGet('krudomath_font_idx', '0'), 10);
  if (isNaN(fontIdx) || fontIdx < 0 || fontIdx >= fontScales.length) fontIdx = 0;

  function applyFont() {
    document.documentElement.style.setProperty('--font-scale', fontScales[fontIdx]);
    fontBtn.textContent = fontLabels[fontIdx];
  }
  applyFont();

  fontBtn.addEventListener('click', () => {
    fontIdx = (fontIdx + 1) % fontScales.length;
    safeSet('krudomath_font_idx', String(fontIdx));
    applyFont();
    showToast('ขนาดตัวอักษร: ' + Math.round(fontScales[fontIdx] * 100) + '%');
  });

  let isDark = safeGet('kru-do-math:theme', 'light') === 'dark';
  function applyTheme() {
    document.documentElement.classList.toggle('dark', isDark);
    themeBtn.textContent = isDark ? '☀️ สว่าง' : '🌙 มืด';
  }
  applyTheme();

  themeBtn.addEventListener('click', () => {
    isDark = !isDark;
    safeSet('kru-do-math:theme', isDark ? 'dark' : 'light');
    applyTheme();
    renderCubeLab();
  });

  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  });

  // ---------- Mode Tabs ----------
  const modeTabs = document.querySelectorAll('.mode-tab');
  const panels = {
    explore: document.getElementById('panel-explore'),
    quiz: document.getElementById('panel-quiz'),
    summary: document.getElementById('panel-summary')
  };

  modeTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.mode;
      modeTabs.forEach((b) => {
        const active = b.dataset.mode === target;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      Object.keys(panels).forEach((k) => {
        panels[k].classList.toggle('active', k === target);
      });
      renderMath(panels[target]);
    });
  });

  // ---------- Lab Switcher (1A / 1B) ----------
  const subPills = document.querySelectorAll('.sub-pill');
  const labCubes = document.getElementById('lab-cubes');
  const labGrouping = document.getElementById('lab-grouping');

  subPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      subPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      const lab = pill.dataset.lab;
      labCubes.style.display = lab === 'cubes' ? 'grid' : 'none';
      labGrouping.style.display = lab === 'grouping' ? 'grid' : 'none';
      renderMath(lab === 'cubes' ? labCubes : labGrouping);
    });
  });

  // ---------- Lab 1A: Sum & Difference of Cubes ----------
  let cubeState = { op: 'plus', a: 1, b: 2 };

  function fmtTerm(coef, suffix) {
    if (coef === 1) return suffix;
    return coef + suffix;
  }

  function renderCubeLab() {
    const { op, a, b } = cubeState;
    const aCubed = a * a * a;
    const bCubed = b * b * b;
    const aSq = a * a;
    const ab = a * b;
    const bSq = b * b;

    const A_str = fmtTerm(a, 'x');
    const A_wrap = a === 1 ? 'x' : `(${a}x)`;
    const A3_str = aCubed === 1 ? 'x^3' : `${aCubed}x^3`;
    const A2_str = aSq === 1 ? 'x^2' : `${aSq}x^2`;
    const AB_str = `${ab}x`;

    const signSame = op === 'plus' ? '+' : '-';
    const signOpp = op === 'plus' ? '-' : '+';

    document.getElementById('labelA').textContent = `$A = ${A_str}$`;
    document.getElementById('labelB').textContent = `$B = ${b}$`;
    renderMath(document.getElementById('labelA'));
    renderMath(document.getElementById('labelB'));

    const setupLatex = `$$${A3_str} ${signSame} ${bCubed} = ${A_wrap}^3 ${signSame} ${b}^3$$`;
    const factoredLatex = `$$(${A_str} ${signSame} ${b})(${A2_str} ${signOpp} ${AB_str} + ${bSq})$$`;

    const setupEl = document.getElementById('cubeSetupMath');
    const factoredEl = document.getElementById('cubeFactoredMath');
    setupEl.textContent = setupLatex;
    factoredEl.textContent = factoredLatex;
    renderMath(setupEl);
    renderMath(factoredEl);

    // SOAP visual token row
    const tokenRow = document.getElementById('soapTokenRow');
    tokenRow.innerHTML = `
      <span>(</span>
      <span>${a === 1 ? 'x' : a + 'x'}</span>
      <span class="sign-badge soap-s" title="Same: เหมือนเครื่องหมายโจทย์">${signSame}</span>
      <span>${b}</span>
      <span>)(</span>
      <span>${aSq === 1 ? 'x²' : aSq + 'x²'}</span>
      <span class="sign-badge soap-o" title="Opposite: ตรงข้ามเครื่องหมายโจทย์">${signOpp}</span>
      <span>${ab}x</span>
      <span class="sign-badge soap-ap" title="Always Positive: บวกเสมอ">+</span>
      <span>${bSq}</span>
      <span>)</span>
    `;

    document.getElementById('soapDescS').textContent = op === 'plus' ? 'โจทย์เป็น + จึงใช้ +' : 'โจทย์เป็น − จึงใช้ −';
    document.getElementById('soapDescO').textContent = op === 'plus' ? 'ตรงข้าม + จึงใช้ −' : 'ตรงข้าม − จึงใช้ +';

    drawCubeSVG(op, a, b);
  }

  function drawCubeSVG(op, a, b) {
    const svg = document.getElementById('cubeSvg');
    const caption = document.getElementById('geoCaption');
    const dark = document.documentElement.classList.contains('dark');
    const stroke = dark ? '#E2E8F0' : '#0F172A';
    const cTop = dark ? '#3B82F6' : '#93C5FD';
    const cLeft = dark ? '#2563EB' : '#60A5FA';
    const cRight = dark ? '#1D4ED8' : '#3B82F6';
    const bTop = dark ? '#F87171' : '#FCA5A5';
    const bLeft = dark ? '#EF4444' : '#F87171';
    const bRight = dark ? '#DC2626' : '#EF4444';

    // Isometric helper
    function isoBox(cx, cy, w, d, h, topCol, leftCol, rightCol, dashed) {
      const dx = 0.866;
      const dy = 0.5;
      // Top face
      const p0 = [cx, cy];
      const p1 = [cx + w * dx, cy - w * dy];
      const p2 = [cx + (w - d) * dx, cy - (w + d) * dy];
      const p3 = [cx - d * dx, cy - d * dy];
      // Bottom offsets
      const b0 = [p0[0], p0[1] + h];
      const b1 = [p1[0], p1[1] + h];
      const b3 = [p3[0], p3[1] + h];
      const dashAttr = dashed ? 'stroke-dasharray="5,4"' : '';
      return `
        <polygon points="${p0} ${p1} ${p2} ${p3}" fill="${topCol}" stroke="${stroke}" stroke-width="1.6" ${dashAttr}/>
        <polygon points="${p3} ${p0} ${b0} ${b3}" fill="${leftCol}" stroke="${stroke}" stroke-width="1.6" ${dashAttr}/>
        <polygon points="${p0} ${p1} ${b1} ${b0}" fill="${rightCol}" stroke="${stroke}" stroke-width="1.6" ${dashAttr}/>
      `;
    }

    const scaleA = 72 + a * 12;
    const scaleB = 26 + b * 7;

    if (op === 'minus') {
      // Show Big Cube A^3 with small corner cube B^3 cut away
      const cx = 195;
      const cy = 155;
      const big = isoBox(cx, cy, scaleA, scaleA, scaleA, cTop, cLeft, cRight, false);
      const cutX = cx + (scaleA - scaleB) * 0.866 * 0.35;
      const cutY = cy - (scaleA - scaleB) * 0.5 * 0.35;
      const small = isoBox(cx, cy - (scaleA - scaleB) * 0.55, scaleB, scaleB, scaleB, bTop, bLeft, bRight, true);

      svg.innerHTML = `
        ${big}
        ${small}
        <text x="22" y="34" fill="${stroke}" font-size="14" font-weight="700">แนวคิดปริมาตร: A³ − B³</text>
        <text x="22" y="54" fill="${dark ? '#94A3B8' : '#475569'}" font-size="12">หักลูกบาศก์สีแดง (B³) ออกจากลูกบาศก์ใหญ่ (A³)</text>
        <rect x="22" y="278" width="14" height="14" rx="3" fill="${cRight}" />
        <text x="42" y="290" fill="${stroke}" font-size="13" font-weight="600">ส่วนที่เหลือ = (A−B)(A² + AB + B²)</text>
        <rect x="275" y="278" width="14" height="14" rx="3" fill="${bRight}" />
        <text x="295" y="290" fill="${stroke}" font-size="13" font-weight="600">ตัดออก B³ = ${b * b * b}</text>
      `;
      caption.innerHTML = `เมื่อตัดลูกบาศก์ $B^3$ ออกจากมุมของ $A^3$ เนื้อปริมาตรที่เหลือแบ่งเป็น 3 แท่งปริซึมฐาน $A^2, AB, B^2$ ที่มีความสูงเท่ากันคือ $(A-B)$ รวมได้ $(A-B)(A^2+AB+B^2)$`;
    } else {
      // Show A^3 + B^3 side by side
      const leftCube = isoBox(135, 175, scaleA, scaleA, scaleA, cTop, cLeft, cRight, false);
      const rightCube = isoBox(310, 195, scaleB, scaleB, scaleB, bTop, bLeft, bRight, false);

      svg.innerHTML = `
        ${leftCube}
        <text x="216" y="180" fill="${stroke}" font-size="28" font-weight="800">+</text>
        ${rightCube}
        <text x="22" y="34" fill="${stroke}" font-size="14" font-weight="700">แนวคิดปริมาตร: A³ + B³</text>
        <text x="22" y="54" fill="${dark ? '#94A3B8' : '#475569'}" font-size="12">รวมปริมาตรลูกบาศก์ด้าน A และลูกบาศก์ด้าน B</text>
        <text x="95" y="290" fill="${stroke}" font-size="13" font-weight="700">A = ${fmtTerm(a, 'x')}</text>
        <text x="290" y="290" fill="${stroke}" font-size="13" font-weight="700">B = ${b}</text>
      `;
      caption.innerHTML = `ผลบวกปริมาตร $A^3 + B^3$ แทน $(${fmtTerm(a, 'x')})^3 + ${b}^3$ จัดรูปเป็น $(${fmtTerm(a, 'x')} + ${b})(${a * a === 1 ? 'x^2' : a * a + 'x^2'} - ${a * b}x + ${b * b})$`;
    }
    renderMath(caption);
  }

  document.querySelectorAll('.op-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.op-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      cubeState.op = btn.dataset.op;
      renderCubeLab();
    });
  });

  document.querySelectorAll('#chipsA .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#chipsA .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      cubeState.a = parseInt(btn.dataset.a, 10);
      renderCubeLab();
    });
  });

  document.querySelectorAll('#chipsB .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#chipsB .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      cubeState.b = parseInt(btn.dataset.b, 10);
      renderCubeLab();
    });
  });

  // ---------- Lab 1B: Grouping & Substitution ----------
  const higherExamples = lessonExamples.higherExamples();

  let exIdx = 0;
  let exStep = 1;

  function renderExampleSelector() {
    const container = document.getElementById('exampleSelector');
    container.innerHTML = '';
    higherExamples.forEach((ex, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (i === exIdx ? ' active' : '');
      btn.textContent = ex.label;
      btn.addEventListener('click', () => {
        exIdx = i;
        exStep = 1;
        renderExampleSelector();
        renderGroupingLab();
      });
      container.appendChild(btn);
    });
  }

  function renderGroupingLab() {
    const ex = higherExamples[exIdx];
    document.getElementById('exCategory').textContent = ex.category;
    document.getElementById('exTitleMath').textContent = ex.titleLatex;
    document.getElementById('exHint').textContent = 'แนวคิด: ' + ex.hint;
    document.getElementById('stepProgress').textContent = `${exStep} / ${ex.steps.length}`;

    const list = document.getElementById('stepListContainer');
    list.innerHTML = '';
    for (let i = 0; i < exStep; i++) {
      const st = ex.steps[i];
      const div = document.createElement('div');
      div.className = 'step-item' + (i === exStep - 1 ? ' current' : '');
      div.innerHTML = `
        <div class="step-header">
          <span class="step-tag">ขั้นที่ ${i + 1}</span>
          <span class="step-technique">${st.tech}</span>
        </div>
        <div class="step-math">${st.math}</div>
        <div class="step-note">${st.note}</div>
      `;
      list.appendChild(div);
    }

    document.getElementById('prevStepBtn').disabled = exStep <= 1;
    document.getElementById('nextStepBtn').disabled = exStep >= ex.steps.length;
    renderMath(document.getElementById('lab-grouping'));
  }

  document.getElementById('prevStepBtn').addEventListener('click', () => {
    if (exStep > 1) { exStep--; renderGroupingLab(); }
  });
  document.getElementById('nextStepBtn').addEventListener('click', () => {
    const total = higherExamples[exIdx].steps.length;
    if (exStep < total) { exStep++; renderGroupingLab(); }
  });
  document.getElementById('allStepsBtn').addEventListener('click', () => {
    exStep = higherExamples[exIdx].steps.length;
    renderGroupingLab();
  });
  document.getElementById('resetStepBtn').addEventListener('click', () => {
    exStep = 1;
    renderGroupingLab();
  });

  // ---------- Mode 2: Classroom Quiz ----------
  const quizBank = lessonExamples.quizBank();

  let quizCat = 'all';
  let quizIdx = 0;
  let answerRevealed = false;

  function getFilteredQuiz() {
    return quizCat === 'all' ? quizBank : quizBank.filter((q) => q.cat === quizCat);
  }

  function renderQuiz() {
    const list = getFilteredQuiz();
    if (quizIdx >= list.length) quizIdx = 0;
    if (quizIdx < 0) quizIdx = list.length - 1;
    const item = list[quizIdx];

    document.getElementById('quizMeta').textContent = `ข้อที่ ${quizIdx + 1} / ${list.length} • ${item.catName}`;
    document.getElementById('quizQuestionMath').textContent = item.q;

    const ansBox = document.getElementById('quizAnswerBox');
    const ansContent = document.getElementById('quizAnswerContent');
    const toggleBtn = document.getElementById('toggleAnswerBtn');

    if (answerRevealed) {
      ansBox.classList.remove('hidden-state');
      ansContent.innerHTML = `
        <div style="font-size:0.92rem;font-weight:600;margin-bottom:0.35rem;">แนวคิด: ${item.steps}</div>
        <div style="font-size:1.45rem;font-weight:700;">${item.ans}</div>
      `;
      toggleBtn.textContent = '🙈 ซ่อนคำตอบ (Space)';
    } else {
      ansBox.classList.add('hidden-state');
      ansContent.innerHTML = 'กดปุ่ม <strong>เฉลยคำตอบ</strong> หรือกด <kbd>Space</kbd> เพื่อแสดงวิธีทำและคำตอบ';
      toggleBtn.textContent = '👁️ เฉลยคำตอบ (Space)';
    }

    renderMath(document.getElementById('panel-quiz'));
  }

  function toggleQuizAnswer() {
    answerRevealed = !answerRevealed;
    renderQuiz();
  }

  function randomizeQuiz() {
    const list = getFilteredQuiz();
    if (list.length > 1) {
      let next = Math.floor(Math.random() * list.length);
      if (next === quizIdx) next = (quizIdx + 1) % list.length;
      quizIdx = next;
    }
    answerRevealed = false;
    renderQuiz();
  }

  document.querySelectorAll('#quizFilterRow .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#quizFilterRow .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      quizCat = btn.dataset.qcat;
      quizIdx = 0;
      answerRevealed = false;
      renderQuiz();
    });
  });

  document.getElementById('toggleAnswerBtn').addEventListener('click', toggleQuizAnswer);
  document.getElementById('randomQuizBtn').addEventListener('click', randomizeQuiz);
  document.getElementById('prevQuizBtn').addEventListener('click', () => {
    quizIdx--;
    answerRevealed = false;
    renderQuiz();
  });
  document.getElementById('nextQuizBtn').addEventListener('click', () => {
    quizIdx++;
    answerRevealed = false;
    renderQuiz();
  });

  // Keyboard Shortcuts (Space & R)
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const quizActive = panels.quiz.classList.contains('active');
    if (!quizActive) return;

    if (e.code === 'Space') {
      e.preventDefault();
      toggleQuizAnswer();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      randomizeQuiz();
    }
  });

  // ---------- Annotation Pen Overlay ----------
  const drawCanvas = document.getElementById('drawCanvas');
  const ctx = drawCanvas.getContext('2d');
  const penBtn = document.getElementById('penBtn');
  const penBar = document.getElementById('penBar');
  const clearPenBtn = document.getElementById('clearPenBtn');
  const closePenBtn = document.getElementById('closePenBtn');
  let penEnabled = false;
  let drawing = false;
  let penColor = '#DC2626';

  function resizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    drawCanvas.width = window.innerWidth * ratio;
    drawCanvas.height = window.innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function togglePen(forceState) {
    penEnabled = typeof forceState === 'boolean' ? forceState : !penEnabled;
    drawCanvas.classList.toggle('drawing-active', penEnabled);
    penBtn.classList.toggle('active', penEnabled);
    penBar.classList.toggle('visible', penEnabled);
  }

  penBtn.addEventListener('click', () => togglePen());
  closePenBtn.addEventListener('click', () => togglePen(false));
  clearPenBtn.addEventListener('click', () => {
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  });

  document.querySelectorAll('.color-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      penColor = dot.dataset.penColor;
    });
  });

  drawCanvas.addEventListener('pointerdown', (e) => {
    if (!penEnabled) return;
    drawing = true;
    drawCanvas.setPointerCapture(e.pointerId);
    ctx.beginPath();
    ctx.moveTo(e.clientX, e.clientY);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  });

  drawCanvas.addEventListener('pointermove', (e) => {
    if (!drawing || !penEnabled) return;
    ctx.lineTo(e.clientX, e.clientY);
    ctx.stroke();
  });

  drawCanvas.addEventListener('pointerup', () => { drawing = false; });
  drawCanvas.addEventListener('pointercancel', () => { drawing = false; });

  // ---------- Initial Render ----------
  renderExampleSelector();
  renderGroupingLab();
  renderCubeLab();
  renderQuiz();
  window.addEventListener('load', () => {
    renderMath(document.body);
  });
})();

window.KruLessonLoaded = true;
