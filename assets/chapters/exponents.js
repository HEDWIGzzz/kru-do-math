(function () {
  'use strict';

  // ---------------- Utilities & KaTeX ----------------
  function renderMathIn(el) {
    if (!el) return;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        // fail silently
      }
    }
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function safeGetStorage(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage errors in restricted iframes
    }
  }

  // ---------------- Theme, Font Size, Fullscreen ----------------
  const htmlEl = document.documentElement;
  const themeBtn = document.getElementById('themeBtn');
  const fontScaleBtn = document.getElementById('fontScaleBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
    safeSetStorage('kru-do-math:theme', theme);
  }

  applyTheme(safeGetStorage('kru-do-math:theme', 'light'));

  themeBtn.addEventListener('click', () => {
    const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  const scales = [1, 1.15, 1.3];
  let scaleIdx = 0;
  fontScaleBtn.addEventListener('click', () => {
    scaleIdx = (scaleIdx + 1) % scales.length;
    htmlEl.style.setProperty('--font-scale', scales[scaleIdx]);
    fontScaleBtn.textContent = scaleIdx === 0 ? 'A+' : `A+${scaleIdx}`;
    showToast(`ขนาดตัวอักษร: ${Math.round(scales[scaleIdx] * 100)}%`);
  });

  fullscreenBtn.addEventListener('click', () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('เบราว์เซอร์ไม่รองรับโหมดเต็มหน้าจอในหน้าต่างนี้');
    }
  });

  // ---------------- Mode & Sub-Lab Switching ----------------
  document.querySelectorAll('.mode-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      document.querySelectorAll('.mode-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.mode-panel').forEach(p => p.classList.remove('active'));
      const target = document.getElementById(`mode-${mode}`);
      if (target) {
        target.classList.add('active');
        renderMathIn(target);
      }
    });
  });

  document.querySelectorAll('.subtab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const labId = btn.getAttribute('data-lab');
      document.querySelectorAll('.subtab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.lab-panel').forEach(p => p.classList.remove('active'));
      const target = document.getElementById(labId);
      if (target) {
        target.classList.add('active');
        renderMathIn(target);
      }
    });
  });

  // ---------------- Screen Pen (Annotation Canvas) ----------------
  const drawCanvas = document.getElementById('drawCanvas');
  const ctx = drawCanvas.getContext('2d');
  const penBtn = document.getElementById('penBtn');
  const penPalette = document.getElementById('penPalette');
  const clearCanvasBtn = document.getElementById('clearCanvasBtn');
  const closePenBtn = document.getElementById('closePenBtn');

  let penActive = false;
  let isDrawing = false;
  let penColor = '#DC2626';

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    drawCanvas.width = window.innerWidth * dpr;
    drawCanvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function togglePen(force) {
    penActive = typeof force === 'boolean' ? force : !penActive;
    drawCanvas.classList.toggle('drawing-active', penActive);
    penBtn.classList.toggle('active', penActive);
    penPalette.classList.toggle('visible', penActive);
  }

  penBtn.addEventListener('click', () => togglePen());
  closePenBtn.addEventListener('click', () => togglePen(false));
  clearCanvasBtn.addEventListener('click', () => {
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  });

  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      penColor = dot.getAttribute('data-color');
    });
  });

  drawCanvas.addEventListener('pointerdown', (e) => {
    if (!penActive) return;
    isDrawing = true;
    ctx.strokeStyle = penColor;
    ctx.beginPath();
    ctx.moveTo(e.clientX, e.clientY);
  });

  drawCanvas.addEventListener('pointermove', (e) => {
    if (!penActive || !isDrawing) return;
    ctx.lineTo(e.clientX, e.clientY);
    ctx.stroke();
  });

  window.addEventListener('pointerup', () => {
    isDrawing = false;
  });

  // ---------------- LAB 1: Visual Expansion Power Lab ----------------
  const lab1State = {
    law: 'mul',
    a: '2',
    b: '3',
    m: 3,
    n: 2
  };

  const lab1Formula = document.getElementById('lab1Formula');
  const lab1Stage = document.getElementById('lab1Stage');
  const lab1Explain = document.getElementById('lab1Explain');
  const baseBRow = document.getElementById('baseBRow');
  const expMRow = document.getElementById('expMRow');
  const expNRow = document.getElementById('expNRow');
  const expMRange = document.getElementById('expMRange');
  const expNRange = document.getElementById('expNRange');
  const expMVal = document.getElementById('expMVal');
  const expNVal = document.getElementById('expNVal');
  const baseAVal = document.getElementById('baseAVal');
  const baseBVal = document.getElementById('baseBVal');

  function fmtBase(b) {
    return Number(b) < 0 ? `(${b})` : `${b}`;
  }

  function fmtVal(b, exp) {
    const num = Number(b);
    if (Number.isNaN(num)) return '';
    if (exp >= 0) return `= ${Math.pow(num, exp)}`;
    return `= \\frac{1}{${Math.pow(num, -exp)}}`;
  }

  function makeChips(count, label, cls) {
    let html = '';
    for (let i = 0; i < count; i++) {
      if (i > 0) html += '<span style="font-weight:700; color:var(--text-subtle);">×</span>';
      html += `<span class="factor-chip ${cls}">${label}</span>`;
    }
    return html;
  }

  function renderLab1() {
    const { law, a, b, m, n } = lab1State;
    const fa = fmtBase(a);
    const fb = fmtBase(b);

    // Toggle visible controls per law
    baseBRow.style.display = law === 'prod' ? 'block' : 'none';
    expMRow.style.display = (law === 'mul' || law === 'div' || law === 'pow') ? 'block' : 'none';
    expNRow.style.display = law === 'zero' ? 'none' : 'block';

    expMVal.textContent = m;
    expNVal.textContent = n;
    baseAVal.textContent = a;
    baseBVal.textContent = b;

    if (law === 'mul') {
      const sum = m + n;
      lab1Formula.innerHTML = `$${fa}^{${m}} \\times ${fa}^{${n}} = ${fa}^{${m}+(${n})} = ${fa}^{${sum}} ${fmtVal(a, sum)}$`;

      if (m >= 0 && n >= 0) {
        const left = m === 0 ? '<span class="factor-chip chip-one">1</span>' : makeChips(m, fa, 'chip-m');
        const right = n === 0 ? '<span class="factor-chip chip-one">1</span>' : makeChips(n, fa, 'chip-n');
        lab1Stage.innerHTML = `
          <div class="factor-row">${left} <span style="font-weight:700; margin:0 6px;">×</span> ${right}</div>
          <div style="font-weight:700; color:var(--text-muted);">รวมตัวคูณทั้งหมด ${m} + ${n} = ${sum} ตัว</div>
        `;
        lab1Explain.innerHTML = `เมื่อฐานเท่ากัน ($${fa}$) นำมาคูณกัน ให้นำเลขชี้กำลังมา <strong>บวกกัน</strong>: $${m} + ${n} = ${sum}$`;
      } else {
        // At least one negative exponent: show fraction cancellation
        const topCount = (m > 0 ? m : 0) + (n > 0 ? n : 0);
        const botCount = (m < 0 ? -m : 0) + (n < 0 ? -n : 0);
        const cancelCount = Math.min(topCount, botCount);
        let topHtml = '';
        let botHtml = '';
        if (topCount === 0) {
          topHtml = '<span class="factor-chip chip-one">1</span>';
        } else {
          for (let i = 0; i < topCount; i++) {
            if (i > 0) topHtml += '<span style="font-weight:700;">×</span>';
            topHtml += `<span class="factor-chip ${i < cancelCount ? 'chip-cancel' : 'chip-m'}">${fa}</span>`;
          }
        }
        if (botCount === 0) {
          botHtml = '<span class="factor-chip chip-one">1</span>';
        } else {
          for (let i = 0; i < botCount; i++) {
            if (i > 0) botHtml += '<span style="font-weight:700;">×</span>';
            botHtml += `<span class="factor-chip ${i < cancelCount ? 'chip-cancel' : 'chip-n'}">${fa}</span>`;
          }
        }
        lab1Stage.innerHTML = `
          <div class="factor-row">${topHtml}</div>
          <div class="frac-bar"></div>
          <div class="factor-row">${botHtml}</div>
          <div style="font-weight:700; color:var(--text-muted);">ตัดทอนคู่ที่ซ้ำกัน ${cancelCount} คู่ → เหลือเลขชี้กำลังสุทธิ ${sum}</div>
        `;
        lab1Explain.innerHTML = `เลขชี้กำลังติดลบคือตัวหาร เมื่อนำมาคูณกันจึงเกิดการตัดทอนเศษส่วน ซึ่งตรงกับกฎ $${fa}^{${m}+(${n})} = ${fa}^{${sum}}$`;
      }
    } else if (law === 'div') {
      const diff = m - n;
      lab1Formula.innerHTML = `$\\frac{${fa}^{${m}}}{${fa}^{${n}}} = ${fa}^{${m}-(${n})} = ${fa}^{${diff}} ${fmtVal(a, diff)}$`;

      if (m >= 0 && n >= 0) {
        const cancelCount = Math.min(m, n);
        let topHtml = m === 0 ? '<span class="factor-chip chip-one">1</span>' : '';
        for (let i = 0; i < m; i++) {
          if (i > 0) topHtml += '<span style="font-weight:700;">×</span>';
          topHtml += `<span class="factor-chip ${i < cancelCount ? 'chip-cancel' : 'chip-m'}">${fa}</span>`;
        }
        let botHtml = n === 0 ? '<span class="factor-chip chip-one">1</span>' : '';
        for (let i = 0; i < n; i++) {
          if (i > 0) botHtml += '<span style="font-weight:700;">×</span>';
          botHtml += `<span class="factor-chip ${i < cancelCount ? 'chip-cancel' : 'chip-n'}">${fa}</span>`;
        }
        lab1Stage.innerHTML = `
          <div class="factor-row">${topHtml}</div>
          <div class="frac-bar"></div>
          <div class="factor-row">${botHtml}</div>
          <div style="font-weight:700; color:var(--text-muted);">ตัดทอนบน-ล่าง ${cancelCount} คู่ → ${diff >= 0 ? `เหลือบน ${diff} ตัว` : `เหลือล่าง ${-diff} ตัว (ได้ $${fa}^{${diff}}$)`}</div>
        `;
        lab1Explain.innerHTML = `การหารเลขยกกำลังฐานเดียวกัน ให้นำเลขชี้กำลังตัวตั้ง <strong>ลบ</strong> ด้วยเลขชี้กำลังตัวหาร: $${m} - ${n} = ${diff}$`;
      } else {
        lab1Stage.innerHTML = `
          <div style="font-size:1.15rem; font-weight:700; text-align:center;">
            $\\frac{${fa}^{${m}}}{${fa}^{${n}}} = ${fa}^{${m}} \\times ${fa}^{${-n}} = ${fa}^{${m}+(${-n})} = ${fa}^{${diff}}$
          </div>
        `;
        lab1Explain.innerHTML = `เปลี่ยนการหารด้วย $${fa}^{${n}}$ เป็นการคูณด้วย $${fa}^{${-n}}$ แล้วนำเลขชี้กำลังมาบวกกันได้ $${m} - (${n}) = ${diff}$`;
      }
    } else if (law === 'pow') {
      const prod = m * n;
      lab1Formula.innerHTML = `$(${fa}^{${m}})^{${n}} = ${fa}^{${m} \\times (${n})} = ${fa}^{${prod}} ${fmtVal(a, prod)}$`;

      if (m > 0 && n > 0 && n <= 5 && m <= 5) {
        let groupsHtml = '';
        for (let g = 0; g < n; g++) {
          if (g > 0) groupsHtml += '<span style="font-weight:700;">×</span>';
          groupsHtml += `<div class="group-box">${makeChips(m, fa, 'chip-m')}</div>`;
        }
        lab1Stage.innerHTML = `
          <div class="factor-row">${groupsHtml}</div>
          <div style="font-weight:700; color:var(--text-muted);">มี ${n} กลุ่ม กลุ่มละ ${m} ตัว → รวม ${n} × ${m} = ${prod} ตัว</div>
        `;
      } else {
        lab1Stage.innerHTML = `
          <div style="font-size:1.15rem; font-weight:700; text-align:center;">
            $(${fa}^{${m}})^{${n}} = ${fa}^{${m} \\times (${n})} = ${fa}^{${prod}}$
          </div>
        `;
      }
      lab1Explain.innerHTML = `เลขยกกำลังซ้อนกัน ให้นำเลขชี้กำลังมา <strong>คูณกัน</strong>: $${m} \\times (${n}) = ${prod}$`;
    } else if (law === 'prod') {
      lab1Formula.innerHTML = `$(${fa} \\cdot ${fb})^{${n}} = ${fa}^{${n}} \\cdot ${fb}^{${n}}$`;
      if (n > 0) {
        let pairsHtml = '';
        for (let i = 0; i < n; i++) {
          if (i > 0) pairsHtml += '<span style="font-weight:700;">×</span>';
          pairsHtml += `<div class="group-box"><span class="factor-chip chip-m">${fa}</span><span class="factor-chip chip-b">${fb}</span></div>`;
        }
        lab1Stage.innerHTML = `
          <div class="factor-row">${pairsHtml}</div>
          <div style="font-weight:700; color:var(--text-muted);">จัดกลุ่มฐานเดียวกันใหม่:</div>
          <div class="factor-row">${makeChips(n, fa, 'chip-m')} <span style="font-weight:700; margin:0 6px;">×</span> ${makeChips(n, fb, 'chip-b')}</div>
        `;
      } else if (n === 0) {
        lab1Stage.innerHTML = `<div class="factor-row"><span class="factor-chip chip-one">1</span></div>`;
      } else {
        lab1Stage.innerHTML = `
          <div class="factor-row"><span class="factor-chip chip-one">1</span></div>
          <div class="frac-bar"></div>
          <div class="factor-row">${makeChips(-n, fa, 'chip-m')} <span style="font-weight:700; margin:0 6px;">×</span> ${makeChips(-n, fb, 'chip-b')}</div>
        `;
      }
      lab1Explain.innerHTML = `เลขยกกำลังของผลคูณ สามารถกระจายเลขชี้กำลัง $${n}$ เข้าไปที่ตัวประกอบแต่ละตัวได้เป็น $${fa}^{${n}} \\cdot ${fb}^{${n}}$`;
    } else if (law === 'zero') {
      lab1Formula.innerHTML = `$${fa}^0 = 1$ (เมื่อ $${fa} \\ne 0$)`;
      const k = 3;
      let rows = '';
      for (let e = 3; e >= 0; e--) {
        const valStr = Number.isNaN(Number(a)) ? (e === 0 ? '1' : `${fa}^{${e}}`) : Math.pow(Number(a), e);
        rows += `<tr class="${e === 0 ? 'pattern-row-highlight' : ''}">
          <td>$${fa}^{${e}}$</td>
          <td>${e === 0 ? 'หารด้วย $' + fa + '$ อีกครั้ง' : (e < 3 ? '÷ $' + fa + '$' : 'เริ่มต้น')}</td>
          <td>$${valStr}$</td>
        </tr>`;
      }
      lab1Stage.innerHTML = `
        <div style="font-weight:700;">พิสูจน์จากการตัดทอน: $\\frac{${fa}^{${k}}}{${fa}^{${k}}} = ${fa}^{${k}-${k}} = ${fa}^0 = 1$</div>
        <table class="pattern-table">
          <thead><tr><th>เลขยกกำลัง</th><th>แบบรูป</th><th>ค่าที่ได้</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      `;
      lab1Explain.innerHTML = `จำนวนใดๆ ที่ไม่เท่ากับ 0 เมื่อยกกำลัง 0 จะมีค่าเท่ากับ <strong>1</strong> เสมอ (เพราะเกิดจากการหารตัวมันเอง)`;
    } else if (law === 'neg') {
      const absN = Math.abs(n) || 2;
      lab1Formula.innerHTML = `$${fa}^{-${absN}} = \\frac{1}{${fa}^{${absN}}}$ (เมื่อ $${fa} \\ne 0$)`;
      let rows = '';
      for (let e = 1; e >= -3; e--) {
        const num = Number(a);
        let valStr = '';
        if (Number.isNaN(num)) {
          valStr = e > 0 ? `${fa}` : (e === 0 ? '1' : `\\frac{1}{${fa}^{${-e}}}`);
        } else {
          valStr = e >= 0 ? `${Math.pow(num, e)}` : `\\frac{1}{${Math.pow(num, -e)}}`;
        }
        rows += `<tr class="${e === -absN ? 'pattern-row-highlight' : ''}">
          <td>$${fa}^{${e}}$</td>
          <td>÷ $${fa}$</td>
          <td>$${valStr}$</td>
        </tr>`;
      }
      lab1Stage.innerHTML = `
        <div class="factor-row"><span class="factor-chip chip-one">1</span></div>
        <div class="frac-bar"></div>
        <div class="factor-row">${makeChips(absN, fa, 'chip-n')}</div>
        <table class="pattern-table">
          <thead><tr><th>เลขยกกำลัง</th><th>ลดลงทีละ 1</th><th>ค่าที่ได้</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      `;
      lab1Explain.innerHTML = `เมื่อเลขชี้กำลังเป็นลบ ($-${absN}$) คือส่วนกลับของเลขยกกำลังบวก: $${fa}^{-${absN}} = \\frac{1}{${fa}^{${absN}}}$`;
    }

    renderMathIn(document.getElementById('lab1'));
  }

  document.querySelectorAll('#lawPresets .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#lawPresets .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lab1State.law = btn.getAttribute('data-law');
      if (lab1State.law === 'neg' && lab1State.n >= 0) {
        lab1State.n = -2;
        expNRange.value = -2;
      }
      renderLab1();
    });
  });

  document.querySelectorAll('#baseAPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#baseAPills .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lab1State.a = btn.getAttribute('data-val');
      renderLab1();
    });
  });

  document.querySelectorAll('#baseBPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#baseBPills .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lab1State.b = btn.getAttribute('data-val');
      renderLab1();
    });
  });

  expMRange.addEventListener('input', () => {
    lab1State.m = parseInt(expMRange.value, 10);
    renderLab1();
  });

  expNRange.addEventListener('input', () => {
    lab1State.n = parseInt(expNRange.value, 10);
    renderLab1();
  });

  document.querySelectorAll('#lab1QuickExamples .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      lab1State.m = parseInt(btn.getAttribute('data-m'), 10);
      lab1State.n = parseInt(btn.getAttribute('data-n'), 10);
      expMRange.value = lab1State.m;
      expNRange.value = lab1State.n;
      renderLab1();
    });
  });

  // ---------------- LAB 2: Scientific Notation Stepper ----------------
  const sciInput = document.getElementById('sciInput');
  const sciApplyBtn = document.getElementById('sciApplyBtn');
  const sciSnapBtn = document.getElementById('sciSnapBtn');
  const sciPlayBtn = document.getElementById('sciPlayBtn');
  const sciLeftBtn = document.getElementById('sciLeftBtn');
  const sciRightBtn = document.getElementById('sciRightBtn');
  const sciSlider = document.getElementById('sciSlider');
  const sciDigitsWrap = document.getElementById('sciDigitsWrap');
  const sciShiftReadout = document.getElementById('sciShiftReadout');
  const sciResultBanner = document.getElementById('sciResultBanner');
  const sciStatusPill = document.getElementById('sciStatusPill');

  let sciRawStr = '149600000';
  let sciShift = 0; // + means moved left (exponent +), - means moved right (exponent -)
  let sciAnimTimer = null;

  function parseSciNumber(str) {
    let s = (str || '').trim().replace(/,/g, '');
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    if (parseFloat(s) === 0) return null;
    return s;
  }

  function computeTargetShift(str) {
    const val = parseFloat(str);
    if (!val || val <= 0) return 0;
    return Math.floor(Math.log10(val));
  }

  function getDigitsModel(str, shift) {
    // Represent digits and original dot position
    const dotIdx = str.indexOf('.');
    const cleanDigits = str.replace('.', '').split('');
    const origDotPos = dotIdx === -1 ? cleanDigits.length : dotIdx; // index in slots [0..len]
    const targetPos = origDotPos - shift;

    // Pad zeros if targetPos < 1 or targetPos > cleanDigits.length
    let leftPad = 0;
    let rightPad = 0;
    if (targetPos < 1) leftPad = 1 - targetPos;
    if (targetPos > cleanDigits.length) rightPad = targetPos - cleanDigits.length;

    const padded = [];
    for (let i = 0; i < leftPad; i++) padded.push('0');
    cleanDigits.forEach(d => padded.push(d));
    for (let i = 0; i < rightPad; i++) padded.push('0');

    const activeSlot = targetPos + leftPad;
    const origSlot = origDotPos + leftPad;

    // Compute A string
    let intPart = padded.slice(0, activeSlot).join('') || '0';
    intPart = intPart.replace(/^0+(?=\d)/, '');
    let fracPart = padded.slice(activeSlot).join('').replace(/0+$/, '');
    const aStr = fracPart ? `${intPart}.${fracPart}` : intPart;
    const aNum = parseFloat(aStr);

    return { padded, activeSlot, origSlot, aStr, aNum };
  }

  function renderLab2() {
    const model = getDigitsModel(sciRawStr, sciShift);
    const { padded, activeSlot, origSlot, aStr, aNum } = model;

    // Render digit boxes and dot slots
    let html = '';
    for (let i = 0; i <= padded.length; i++) {
      const isOrig = i === origSlot;
      const isActive = i === activeSlot;
      let badge = '';
      if (isActive && sciShift !== 0) {
        badge = `<span class="step-badge-top">${sciShift > 0 ? '+' + sciShift : sciShift}</span>`;
      }
      html += `
        <div class="dot-slot">
          ${badge}
          <div class="dot-marker ${isOrig ? 'orig' : ''} ${isActive ? 'active' : ''}" title="${isActive ? 'จุดทศนิยมปัจจุบัน' : (isOrig ? 'จุดทศนิยมเดิม' : '')}"></div>
        </div>
      `;
      if (i < padded.length) {
        const isSig = padded[i] !== '0' || (i > padded.findIndex(d => d !== '0') && i <= padded.length - 1);
        html += `
          <div class="digit-cell">
            <div class="digit-box ${isSig && padded[i] !== '0' ? 'sig' : ''}">${padded[i]}</div>
          </div>
        `;
      }
    }
    sciDigitsWrap.innerHTML = html;

    const dirLabel = sciShift === 0
      ? 'ยังไม่เลื่อนจุด (0 ตำแหน่ง)'
      : (sciShift > 0 ? `เลื่อนไปทางซ้าย ${sciShift} ตำแหน่ง (+${sciShift})` : `เลื่อนไปทางขวา ${-sciShift} ตำแหน่ง (${sciShift})`);
    sciShiftReadout.textContent = dirLabel;
    sciSlider.value = sciShift;

    sciResultBanner.innerHTML = `$${sciRawStr} = ${aStr} \\times 10^{${sciShift}}$`;
    const isStd = aNum >= 1 && aNum < 10;
    sciStatusPill.className = `status-pill ${isStd ? 'status-ok' : 'status-wait'}`;
    sciStatusPill.textContent = isStd
      ? '✅ เป็นสัญกรณ์วิทยาศาสตร์มาตรฐานแล้ว (1 ≤ A < 10)'
      : `⏳ เลื่อนจุดต่อเพื่อให้ค่า A (ตอนนี้คือ ${aStr}) อยู่ระหว่าง 1 ถึงน้อยกว่า 10`;

    renderMathIn(document.getElementById('lab2'));
  }

  function setSciNumber(raw) {
    const parsed = parseSciNumber(raw);
    if (!parsed) {
      showToast('กรุณาป้อนตัวเลขบวกที่ถูกต้อง เช่น 149600000 หรือ 0.00012');
      return;
    }
    clearInterval(sciAnimTimer);
    sciRawStr = parsed;
    sciShift = 0;
    const target = computeTargetShift(parsed);
    const maxBound = Math.max(10, Math.abs(target) + 2);
    sciSlider.min = -maxBound;
    sciSlider.max = maxBound;
    renderLab2();
  }

  sciApplyBtn.addEventListener('click', () => setSciNumber(sciInput.value));
  document.querySelectorAll('#sciPresets .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#sciPresets .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const num = btn.getAttribute('data-num');
      sciInput.value = num;
      setSciNumber(num);
    });
  });

  sciSlider.addEventListener('input', () => {
    clearInterval(sciAnimTimer);
    sciShift = parseInt(sciSlider.value, 10);
    renderLab2();
  });

  sciLeftBtn.addEventListener('click', () => {
    clearInterval(sciAnimTimer);
    if (sciShift < parseInt(sciSlider.max, 10)) {
      sciShift += 1;
      renderLab2();
    }
  });

  sciRightBtn.addEventListener('click', () => {
    clearInterval(sciAnimTimer);
    if (sciShift > parseInt(sciSlider.min, 10)) {
      sciShift -= 1;
      renderLab2();
    }
  });

  sciSnapBtn.addEventListener('click', () => {
    clearInterval(sciAnimTimer);
    sciShift = computeTargetShift(sciRawStr);
    renderLab2();
  });

  sciPlayBtn.addEventListener('click', () => {
    clearInterval(sciAnimTimer);
    const target = computeTargetShift(sciRawStr);
    sciShift = 0;
    renderLab2();
    if (target === 0) return;
    const step = target > 0 ? 1 : -1;
    sciAnimTimer = setInterval(() => {
      if (sciShift === target) {
        clearInterval(sciAnimTimer);
        return;
      }
      sciShift += step;
      renderLab2();
    }, 380);
  });

  // ---------------- LAB 3: Exponent Expression Simplifier ----------------
  const simpPresetList = lessonExamples.simpPresetList();

  let currentSimpProblem = simpPresetList[0];
  let revealedSimpSteps = 1;

  const simpPresetsEl = document.getElementById('simpPresets');
  const simpTargetBanner = document.getElementById('simpTargetBanner');
  const simpStepsContainer = document.getElementById('simpStepsContainer');

  function buildSimpPresets() {
    simpPresetsEl.innerHTML = '';
    simpPresetList.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn ${idx === 0 ? 'active' : ''}`;
      btn.innerHTML = p.label;
      btn.addEventListener('click', () => {
        document.querySelectorAll('#simpPresets .pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentSimpProblem = p;
        revealedSimpSteps = 1;
        renderLab3();
      });
      simpPresetsEl.appendChild(btn);
    });
  }

  function renderLab3() {
    simpTargetBanner.innerHTML = currentSimpProblem.expr;
    let html = '';
    for (let i = 0; i < revealedSimpSteps && i < currentSimpProblem.steps.length; i++) {
      const st = currentSimpProblem.steps[i];
      html += `
        <div class="step-card">
          <span class="step-num">${i + 1}</span>
          <div>
            <div style="font-weight:700; margin-bottom:4px;">${st.title}</div>
            <div style="font-size:1.1rem;">${st.math}</div>
          </div>
        </div>
      `;
    }
    simpStepsContainer.innerHTML = html;
    renderMathIn(document.getElementById('lab3'));
  }

  document.getElementById('simpNextBtn').addEventListener('click', () => {
    if (revealedSimpSteps < currentSimpProblem.steps.length) {
      revealedSimpSteps += 1;
      renderLab3();
    }
  });

  document.getElementById('simpAllBtn').addEventListener('click', () => {
    revealedSimpSteps = currentSimpProblem.steps.length;
    renderLab3();
  });

  document.getElementById('simpResetBtn').addEventListener('click', () => {
    revealedSimpSteps = 1;
    renderLab3();
  });

  function parseBaseFactor(b) {
    if (b === '4') return { base: '2', mult: 2 };
    if (b === '8') return { base: '2', mult: 3 };
    if (b === '9') return { base: '3', mult: 2 };
    return { base: b, mult: 1 };
  }

  document.getElementById('applyCustomSimpBtn').addEventListener('click', () => {
    const b1 = document.getElementById('customB1').value;
    const e1 = parseInt(document.getElementById('customE1').value, 10) || 0;
    const op = document.getElementById('customOp').value;
    const b2 = document.getElementById('customB2').value;
    const e2 = parseInt(document.getElementById('customE2').value, 10) || 0;

    const opTex = op === 'mul' ? '\\times' : '\\div';
    const expr = `$${b1}^{${e1}} ${opTex} ${b2}^{${e2}}$`;

    const f1 = parseBaseFactor(b1);
    const f2 = parseBaseFactor(b2);
    const steps = [];

    if (f1.mult > 1 || f2.mult > 1) {
      steps.push({
        title: 'แปลงฐานประกอบให้เป็นฐานเฉพาะ',
        math: `$${b1}^{${e1}} = ${f1.base}^{${f1.mult * e1}}$ และ $${b2}^{${e2}} = ${f2.base}^{${f2.mult * e2}}$`
      });
    }

    const effE1 = f1.mult * e1;
    const effE2 = f2.mult * e2;

    if (f1.base === f2.base) {
      const finalE = op === 'mul' ? effE1 + effE2 : effE1 - effE2;
      const signStr = op === 'mul' ? '+' : '-';
      steps.push({
        title: `ฐานเดียวกัน (${f1.base}) รวมเลขชี้กำลัง`,
        math: `$= ${f1.base}^{${effE1} ${signStr} (${effE2})} = ${f1.base}^{${finalE}}$`
      });
      if (finalE < 0) {
        steps.push({
          title: 'จัดรูปเลขชี้กำลังเป็นบวก',
          math: `$= \\frac{1}{${f1.base}^{${-finalE}}}$`
        });
      } else if (finalE === 0) {
        steps.push({
          title: 'สมบัติเลขชี้กำลังเป็นศูนย์',
          math: `$= 1$`
        });
      }
    } else {
      const finalE2 = op === 'mul' ? effE2 : -effE2;
      steps.push({
        title: 'ฐานต่างกัน (รวมไม่ได้)',
        math: `$= ${f1.base}^{${effE1}} \\cdot ${f2.base}^{${finalE2}}$`
      });
      if (effE1 < 0 || finalE2 < 0) {
        const numParts = [];
        const denParts = [];
        if (effE1 > 0) numParts.push(`${f1.base}^{${effE1}}`);
        if (effE1 < 0) denParts.push(`${f1.base}^{${-effE1}}`);
        if (finalE2 > 0) numParts.push(`${f2.base}^{${finalE2}}`);
        if (finalE2 < 0) denParts.push(`${f2.base}^{${-finalE2}}`);
        const numTex = numParts.length ? numParts.join(' \\cdot ') : '1';
        const denTex = denParts.length ? denParts.join(' \\cdot ') : '1';
        steps.push({
          title: 'จัดรูปเลขชี้กำลังเป็นบวก',
          math: denParts.length ? `$= \\frac{${numTex}}{${denTex}}$` : `$= ${numTex}$`
        });
      }
    }

    document.querySelectorAll('#simpPresets .pill-btn').forEach(b => b.classList.remove('active'));
    currentSimpProblem = { label: expr, expr, steps };
    revealedSimpSteps = 1;
    renderLab3();
  });

  // ---------------- MODE 2: Classroom Quiz ----------------
  const quizBank = lessonExamples.quizBank();
  if (window.KruBoard) {
    const balanced = window.KruBoard.distribute(quizBank, 'ans');
    quizBank.splice(0, balanced.length, ...balanced);
  }

  let quizCat = 'all';
  let quizIdx = 0;
  let quizRevealed = false;
  let quizSelected = null;
  let scoreCorrect = 0;
  let scoreTotal = 0;

  function getFilteredQuiz() {
    return quizCat === 'all' ? quizBank : quizBank.filter(q => q.cat === quizCat);
  }

  const quizMeta = document.getElementById('quizMeta');
  const quizQuestionBox = document.getElementById('quizQuestionBox');
  const quizOptionsGrid = document.getElementById('quizOptionsGrid');
  const quizAnswerBox = document.getElementById('quizAnswerBox');
  const quizToggleRevealBtn = document.getElementById('quizToggleRevealBtn');
  const quizScoreBadge = document.getElementById('quizScoreBadge');

  function renderQuiz() {
    const list = getFilteredQuiz();
    if (quizIdx >= list.length) quizIdx = 0;
    if (quizIdx < 0) quizIdx = list.length - 1;
    const item = list[quizIdx];

    quizMeta.textContent = `ข้อที่ ${quizIdx + 1} / ${list.length} • ระดับ: ${item.level}`;
    quizQuestionBox.innerHTML = item.q;
    quizScoreBadge.textContent = `คะแนน: ${scoreCorrect} / ${scoreTotal}`;

    const letters = ['ก', 'ข', 'ค', 'ง'];
    quizOptionsGrid.innerHTML = '';
    item.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      let cls = 'option-btn';
      if (quizRevealed) {
        if (i === item.ans) cls += ' correct';
        else if (i === quizSelected) cls += ' wrong';
      } else if (i === quizSelected) {
        cls += ' selected';
      }
      btn.className = cls;
      btn.innerHTML = `<span class="option-letter">${letters[i]}</span><span>${opt}</span>`;
      btn.addEventListener('click', () => {
        if (quizRevealed) return;
        quizSelected = i;
        scoreTotal += 1;
        if (i === item.ans) {
          scoreCorrect += 1;
          showToast('🎉 ถูกต้อง!');
        } else {
          showToast('ลองดูเฉลยด้านล่างได้เลย');
        }
        quizRevealed = true;
        renderQuiz();
      });
      quizOptionsGrid.appendChild(btn);
    });

    quizToggleRevealBtn.textContent = quizRevealed ? '🙈 ซ่อนเฉลย (Space)' : '👁️ เฉลยคำตอบ (Space)';
    quizAnswerBox.className = `answer-box ${quizRevealed ? 'visible' : ''}`;
    quizAnswerBox.innerHTML = `
      <div style="font-weight:700; color:var(--success); margin-bottom:6px;">
        ✅ เฉลย: ข้อ ${letters[item.ans]} (${item.options[item.ans]})
      </div>
      <div>${item.explain}</div>
    `;

    renderMathIn(document.getElementById('mode-quiz'));
  }

  document.querySelectorAll('#quizCategories .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#quizCategories .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      quizCat = btn.getAttribute('data-cat');
      quizIdx = 0;
      quizRevealed = false;
      quizSelected = null;
      renderQuiz();
    });
  });

  document.getElementById('quizPrevBtn').addEventListener('click', () => {
    quizIdx -= 1;
    quizRevealed = false;
    quizSelected = null;
    renderQuiz();
  });

  document.getElementById('quizNextBtn').addEventListener('click', () => {
    quizIdx += 1;
    quizRevealed = false;
    quizSelected = null;
    renderQuiz();
  });

  function pickRandomQuiz() {
    const list = getFilteredQuiz();
    if (list.length > 1) {
      let next = quizIdx;
      while (next === quizIdx) {
        next = Math.floor(Math.random() * list.length);
      }
      quizIdx = next;
    }
    quizRevealed = false;
    quizSelected = null;
    renderQuiz();
  }

  document.getElementById('quizRandomBtn').addEventListener('click', pickRandomQuiz);
  quizToggleRevealBtn.addEventListener('click', () => {
    quizRevealed = !quizRevealed;
    renderQuiz();
  });

  document.getElementById('quizResetScoreBtn').addEventListener('click', () => {
    scoreCorrect = 0;
    scoreTotal = 0;
    renderQuiz();
  });

  // Keyboard shortcuts for Quiz Mode
  window.addEventListener('keydown', (e) => {
    const quizPanel = document.getElementById('mode-quiz');
    if (!quizPanel || !quizPanel.classList.contains('active')) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      quizRevealed = !quizRevealed;
      renderQuiz();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      pickRandomQuiz();
    }
  });

  // ---------------- MODE 3: Summary & Proofs ----------------
  const summaryLaws = lessonExamples.summaryLaws();

  const summarySci = lessonExamples.summarySci();

  const summaryPitfalls = lessonExamples.summaryPitfalls();

  function renderSummaryCards() {
    const lawsGrid = document.getElementById('summaryLawsGrid');
    lawsGrid.innerHTML = summaryLaws.map(item => `
      <div class="law-card">
        <span class="law-num">${item.num}</span>
        <h3 style="margin:0 0 6px; font-size:1.05rem;">${item.title}</h3>
        <div class="law-math">${item.math}</div>
        <p style="margin:0; font-size:0.93rem; color:var(--text-muted);">${item.desc}</p>
      </div>
    `).join('');

    const sciGrid = document.getElementById('summarySciGrid');
    sciGrid.innerHTML = summarySci.map(item => `
      <div class="law-card sci">
        <span class="law-num">${item.num}</span>
        <h3 style="margin:0 0 6px; font-size:1.05rem;">${item.title}</h3>
        <div class="law-math">${item.math}</div>
        <p style="margin:0; font-size:0.93rem; color:var(--text-muted);">${item.desc}</p>
      </div>
    `).join('');

    const pitGrid = document.getElementById('summaryPitfallsGrid');
    pitGrid.innerHTML = summaryPitfalls.map(item => `
      <div class="law-card warn">
        <span class="law-num">${item.num}</span>
        <h3 style="margin:0 0 6px; font-size:1.05rem;">${item.title}</h3>
        <div class="law-math">${item.math}</div>
        <p style="margin:0; font-size:0.93rem; color:var(--text-muted);">${item.desc}</p>
      </div>
    `).join('');
  }

  // ---------------- Initial Render ----------------
  buildSimpPresets();
  renderSummaryCards();
  renderLab1();
  setSciNumber('149600000');
  renderLab3();
  renderQuiz();

  window.addEventListener('load', () => {
    renderMathIn(document.body);
  });
})();

window.KruLessonLoaded = true;
