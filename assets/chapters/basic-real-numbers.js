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
    } catch (e) {}
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toastMsg');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2200);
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

  // ---------- Math Helpers ----------
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  // ---------- Toolbar Controls ----------
  var darkModeBtn = document.getElementById('darkModeBtn');
  var savedTheme = safeGet('kru-do-math:theme', 'light');
  if (savedTheme === 'dark') {
    document.documentElement.classList.add('dark');
    darkModeBtn.textContent = '☀️';
  }

  darkModeBtn.addEventListener('click', function () {
    var isDark = document.documentElement.classList.toggle('dark');
    darkModeBtn.textContent = isDark ? '☀️' : '🌙';
    safeSet('kru-do-math:theme', isDark ? 'dark' : 'light');
    drawNumberLine();
  });

  var fontScales = [1, 1.12, 1.25];
  var fontIdx = 0;
  var fontScaleBtn = document.getElementById('fontScaleBtn');
  fontScaleBtn.addEventListener('click', function () {
    fontIdx = (fontIdx + 1) % fontScales.length;
    document.documentElement.style.setProperty('--font-scale', fontScales[fontIdx]);
    fontScaleBtn.classList.toggle('active', fontIdx > 0);
    showToast('ขนาดตัวอักษร: ' + Math.round(fontScales[fontIdx] * 100) + '%');
  });

  var fullscreenBtn = document.getElementById('fullscreenBtn');
  fullscreenBtn.addEventListener('click', function () {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {
          showToast('ไม่สามารถเปิดเต็มหน้าจอได้ในหน้าต่างนี้');
        });
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    }
  });

  // ---------- Mode & Sublab Tabs ----------
  var modeTabs = document.querySelectorAll('.mode-tab');
  var panels = document.querySelectorAll('.panel');
  var currentMode = 'explore';

  modeTabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentMode = btn.getAttribute('data-mode');
      modeTabs.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      panels.forEach(function (p) { p.classList.remove('active'); });
      var target = document.getElementById('panel-' + currentMode);
      if (target) {
        target.classList.add('active');
        renderMathIn(target);
      }
      if (currentMode === 'explore') {
        drawNumberLine();
      }
    });
  });

  var sublabBtns = document.querySelectorAll('.sublab-btn');
  var sublabPanels = document.querySelectorAll('.sublab-panel');
  sublabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-sublab');
      sublabBtns.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      sublabPanels.forEach(function (p) { p.classList.remove('active'); });
      var target = document.getElementById('sublab-' + id);
      if (target) {
        target.classList.add('active');
        renderMathIn(target);
      }
      if (id === 'lab2') {
        drawNumberLine();
      }
    });
  });

  // ---------- Screen Annotation Pen (touch-action: none) ----------
  var drawCanvas = document.getElementById('drawCanvas');
  var ctx = drawCanvas.getContext('2d');
  var penToggleBtn = document.getElementById('penToggleBtn');
  var penPalette = document.getElementById('penPalette');
  var penClearBtn = document.getElementById('penClearBtn');
  var penActive = false;
  var isDrawing = false;
  var penColor = '#DC2626';

  function resizeCanvas() {
    var imgData = null;
    if (drawCanvas.width > 0 && drawCanvas.height > 0) {
      try {
        imgData = ctx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
      } catch (e) {}
    }
    drawCanvas.width = window.innerWidth;
    drawCanvas.height = window.innerHeight;
    if (imgData) {
      try {
        ctx.putImageData(imgData, 0, 0);
      } catch (e) {}
    }
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  penToggleBtn.addEventListener('click', function () {
    penActive = !penActive;
    penToggleBtn.classList.toggle('active', penActive);
    drawCanvas.classList.toggle('drawing-active', penActive);
    penPalette.classList.toggle('visible', penActive);
    showToast(penActive ? 'เปิดโหมดปากกา: วาดบนหน้าจอได้เลย' : 'ปิดโหมดปากกา');
  });

  document.querySelectorAll('.pen-color-dot').forEach(function (dot) {
    dot.addEventListener('click', function () {
      document.querySelectorAll('.pen-color-dot').forEach(function (d) { d.classList.remove('selected'); });
      dot.classList.add('selected');
      penColor = dot.getAttribute('data-color');
    });
  });

  penClearBtn.addEventListener('click', function () {
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  });

  drawCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    isDrawing = true;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX, e.clientY);
  });

  drawCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !isDrawing) return;
    ctx.lineTo(e.clientX, e.clientY);
    ctx.stroke();
  });

  window.addEventListener('pointerup', function () {
    isDrawing = false;
  });

  // ==================== SUBLAB 1: FRACTION <-> REPEATING DECIMAL ====================
  var fracNumInput = document.getElementById('fracNumInput');
  var fracDenInput = document.getElementById('fracDenInput');
  var fracToDecResult = document.getElementById('fracToDecResult');
  var longDivBody = document.getElementById('longDivBody');

  function computeFractionToDecimal() {
    var num = parseInt(fracNumInput.value, 10);
    var den = parseInt(fracDenInput.value, 10);
    if (isNaN(num)) num = 1;
    if (isNaN(den) || den === 0) {
      den = 1;
      fracDenInput.value = '1';
      showToast('ตัวส่วนต้องไม่เป็น 0');
    }

    var sign = (num * den < 0) ? '-' : '';
    var a = Math.abs(num);
    var b = Math.abs(den);
    var intPart = Math.floor(a / b);
    var rem = a % b;

    var remIndex = {};
    var digits = [];
    var steps = [];
    var repeatStart = -1;
    var maxSteps = 28;

    for (var i = 0; i < maxSteps; i++) {
      if (rem === 0) break;
      if (Object.prototype.hasOwnProperty.call(remIndex, rem)) {
        repeatStart = remIndex[rem];
        break;
      }
      remIndex[rem] = i;
      var dividend = rem * 10;
      var q = Math.floor(dividend / b);
      var nextRem = dividend % b;
      digits.push(q);
      steps.push({
        step: i + 1,
        dividend: dividend,
        q: q,
        rem: nextRem,
        isRepeatTrigger: false
      });
      rem = nextRem;
    }

    // Mark repeat trigger
    if (repeatStart >= 0 && steps.length > 0) {
      steps[steps.length - 1].isRepeatTrigger = true;
    }

    var decTex = '';
    var plainStr = '';
    if (digits.length === 0) {
      decTex = sign + intPart;
      plainStr = sign + intPart + ' (จำนวนเต็ม)';
    } else if (repeatStart === -1 && rem === 0) {
      decTex = sign + intPart + '.' + digits.join('');
      plainStr = 'ทศนิยมรู้จบ (หรือซ้ำศูนย์: ' + decTex + '\\dot{0})';
    } else if (repeatStart === -1) {
      decTex = sign + intPart + '.' + digits.join('') + '\\dots';
      plainStr = 'ทศนิยมซ้ำยาวเกิน 28 หลัก';
    } else {
      var nonRep = digits.slice(0, repeatStart).join('');
      var rep = digits.slice(repeatStart).join('');
      var repTex = '';
      if (rep.length === 1) {
        repTex = '\\dot{' + rep + '}';
      } else {
        repTex = '\\dot{' + rep[0] + '}' + rep.slice(1, -1) + '\\dot{' + rep[rep.length - 1] + '}';
      }
      decTex = sign + intPart + '.' + nonRep + repTex;
      var expanded = sign + intPart + '.' + nonRep + rep + rep + '\\dots';
      plainStr = 'ทศนิยมซ้ำชุด <strong>' + rep + '</strong> ($' + expanded + '$)';
    }

    fracToDecResult.innerHTML =
      '<div style="font-size:1.35rem; font-weight:700;">' +
      '$\\dfrac{' + num + '}{' + den + '} = ' + decTex + '$' +
      '</div>' +
      '<div style="font-size:0.9rem; color:var(--text-muted); margin-top:0.35rem;">' + plainStr + '</div>';

    if (steps.length === 0) {
      longDivBody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">หารลงตัว (เศษ 0) ไม่เหลือเศษทศนิยม</td></tr>';
    } else {
      longDivBody.innerHTML = steps.map(function (st, idx) {
        var badgeClass = (idx === repeatStart || st.isRepeatTrigger) ? 'rem-badge repeat' : 'rem-badge';
        return '<tr>' +
          '<td>ขั้น ' + st.step + '</td>' +
          '<td>' + st.dividend + ' ÷ ' + b + '</td>' +
          '<td><strong>' + st.q + '</strong></td>' +
          '<td><span class="' + badgeClass + '">' + st.rem + (st.isRepeatTrigger ? ' (ซ้ำ!)' : '') + '</span></td>' +
          '</tr>';
      }).join('');
    }
    renderMathIn(fracToDecResult);
  }

  document.getElementById('calcFracBtn').addEventListener('click', computeFractionToDecimal);
  document.querySelectorAll('.frac-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      fracNumInput.value = btn.getAttribute('data-num');
      fracDenInput.value = btn.getAttribute('data-den');
      computeFractionToDecimal();
    });
  });

  // Repeating Decimal to Fraction
  var decIntInput = document.getElementById('decIntInput');
  var decNonRepInput = document.getElementById('decNonRepInput');
  var decRepInput = document.getElementById('decRepInput');
  var decToFracSteps = document.getElementById('decToFracSteps');

  function computeDecimalToFraction() {
    var intPart = parseInt(decIntInput.value, 10);
    if (isNaN(intPart) || intPart < 0) intPart = 0;
    var nonRep = (decNonRepInput.value || '').replace(/[^0-9]/g, '');
    var rep = (decRepInput.value || '').replace(/[^0-9]/g, '');
    if (!rep) {
      rep = '3';
      decRepInput.value = '3';
    }

    var m = nonRep.length;
    var r = rep.length;

    var repDot = rep.length === 1
      ? '\\dot{' + rep + '}'
      : '\\dot{' + rep[0] + '}' + rep.slice(1, -1) + '\\dot{' + rep[rep.length - 1] + '}';
    var origTex = intPart + '.' + nonRep + repDot;

    // Build equation steps
    var p1 = Math.pow(10, m);
    var p2 = Math.pow(10, m + r);

    var shift1Int = intPart + nonRep; // string
    var shift1Val = parseInt(shift1Int, 10);
    var shift2Int = intPart + nonRep + rep;
    var shift2Val = parseInt(shift2Int, 10);

    var num = shift2Val - shift1Val;
    var den = p2 - p1;
    var g = gcd(num, den);
    var simpNum = num / g;
    var simpDen = den / g;

    var eq1Left = (m === 0) ? 'N' : (p1 + 'N');
    var eq1Right = shift1Val + '.' + rep + rep + '\\dots';
    var eq2Left = p2 + 'N';
    var eq2Right = shift2Val + '.' + rep + rep + '\\dots';

    var html = '';
    html += '<div class="step-line">กำหนดให้ $N = ' + origTex + ' = ' + intPart + '.' + nonRep + rep + rep + '\\dots$</div>';
    if (m > 0) {
      html += '<div class="step-line">คูณด้วย $10^{' + m + '} = ' + p1 + '$: &nbsp; $' + eq1Left + ' = ' + eq1Right + '$ &nbsp; $\\cdots (1)$</div>';
    } else {
      html += '<div class="step-line">สมการตั้งต้น: &nbsp; $N = ' + intPart + '.' + rep + rep + '\\dots$ &nbsp; $\\cdots (1)$</div>';
    }
    html += '<div class="step-line">คูณด้วย $10^{' + (m + r) + '} = ' + p2 + '$: &nbsp; $' + eq2Left + ' = ' + eq2Right + '$ &nbsp; $\\cdots (2)$</div>';
    html += '<div class="step-line">นำ $(2) - (1)$: &nbsp; $(' + p2 + ' - ' + p1 + ')N = ' + shift2Val + ' - ' + shift1Val + '$</div>';
    html += '<div class="step-line highlight"><strong>จะได้:</strong> &nbsp; $' + den + 'N = ' + num + ' \\implies N = \\dfrac{' + num + '}{' + den + '}' +
      (g > 1 ? ' = \\dfrac{' + simpNum + '}{' + simpDen + '}' : '') + '$</div>';

    decToFracSteps.innerHTML = html;
    renderMathIn(decToFracSteps);
  }

  document.getElementById('calcDecBtn').addEventListener('click', computeDecimalToFraction);
  document.querySelectorAll('.dec-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      decIntInput.value = btn.getAttribute('data-int');
      decNonRepInput.value = btn.getAttribute('data-non');
      decRepInput.value = btn.getAttribute('data-rep');
      computeDecimalToFraction();
    });
  });

  // ==================== SUBLAB 2: CLASSIFIER & SVG NUMBER LINE ====================
  var classifierItems = [
    {
      id: 'c1',
      tex: '\\dfrac{22}{7}',
      label: '22/7',
      val: 22 / 7,
      type: 'Q',
      reason: 'เป็นเศษส่วนของจำนวนเต็ม ($\\frac{22}{7}$) จึงเป็นจำนวนตรรกยะ (ใช้เพียงประมาณค่า $\\pi$)',
      color: '#059669'
    },
    {
      id: 'c2',
      tex: '\\pi',
      label: 'π',
      val: Math.PI,
      type: 'Qp',
      reason: '$\\pi \\approx 3.14159265\\dots$ เป็นทศนิยมไม่รู้จบและไม่ซ้ำ จึงเป็นจำนวนอตรรกยะ',
      color: '#7C3AED'
    },
    {
      id: 'c3',
      tex: '\\sqrt{2}',
      label: '√2',
      val: Math.SQRT2,
      type: 'Qp',
      reason: '$\\sqrt{2} \\approx 1.4142135\\dots$ ถอดรากไม่ลงตัว เป็นทศนิยมไม่ซ้ำ จึงเป็นจำนวนอตรรกยะ',
      color: '#DC2626'
    },
    {
      id: 'c4',
      tex: '\\sqrt{9}',
      label: '√9 = 3',
      val: 3,
      type: 'Q',
      reason: '$\\sqrt{9} = 3 = \\frac{3}{1}$ ถอดรากได้จำนวนเต็ม จึงเป็นจำนวนตรรกยะ',
      color: '#059669'
    },
    {
      id: 'c5',
      tex: '0.1010010001\\dots',
      label: '0.101001...',
      val: 0.1010010001,
      type: 'Qp',
      reason: 'จำนวนเลข 0 เพิ่มขึ้นเรื่อยๆ ไม่ซ้ำเป็นชุดเดิม จึงเป็นจำนวนอตรรกยะ',
      color: '#7C3AED'
    },
    {
      id: 'c6',
      tex: '-3',
      label: '-3',
      val: -3,
      type: 'Q',
      reason: '$-3 = \\frac{-3}{1}$ จำนวนเต็มทุกจำนวนเป็นจำนวนตรรกยะ',
      color: '#059669'
    },
    {
      id: 'c7',
      tex: '1.\\dot{4}',
      label: '1.444...',
      val: 13 / 9,
      type: 'Q',
      reason: '$1.\\dot{4} = \\frac{13}{9}$ เป็นทศนิยมซ้ำ เขียนในรูปเศษส่วนได้ จึงเป็นจำนวนตรรกยะ',
      color: '#2563EB'
    }
  ];

  var classifierState = {}; // id -> { choice: 'Q'|'Qp'|null, pinned: bool }
  classifierItems.forEach(function (it) {
    classifierState[it.id] = { choice: null, pinned: true };
  });

  var classifierGrid = document.getElementById('classifierGrid');
  var classifierScoreEl = document.getElementById('classifierScore');

  function renderClassifier() {
    var correctCount = 0;
    classifierGrid.innerHTML = classifierItems.map(function (it) {
      var st = classifierState[it.id];
      var cls = 'num-card';
      var feedback = '';
      if (st.choice) {
        if (st.choice === it.type) {
          correctCount++;
          cls += (it.type === 'Q' ? ' correct-q' : ' correct-qprime');
          feedback = '<div style="font-size:0.82rem; color:var(--text);">✅ ' + it.reason + '</div>';
        } else {
          cls += ' wrong';
          feedback = '<div style="font-size:0.82rem; color:var(--danger);">❌ ลองดูนิยามใหม่อีกครั้ง!</div>';
        }
      }
      return '<div class="' + cls + '">' +
        '<div class="num-card-expr">$' + it.tex + '$</div>' +
        '<div style="display:grid; grid-template-columns:1fr 1fr; gap:0.4rem;">' +
          '<button type="button" class="btn btn-sm ' + (st.choice === 'Q' ? 'btn-success' : '') + '" data-cid="' + it.id + '" data-pick="Q">ตรรกยะ ($\\mathbb{Q}$)</button>' +
          '<button type="button" class="btn btn-sm ' + (st.choice === 'Qp' ? 'btn-primary' : '') + '" data-cid="' + it.id + '" data-pick="Qp">อตรรกยะ ($\\mathbb{Q}\'$)</button>' +
        '</div>' +
        feedback +
        '<button type="button" class="btn btn-sm" data-pin="' + it.id + '">' +
          (st.pinned ? '📌 ปักหมุดแล้ว' : '📍 ปักหมุดบนเส้นจำนวน') +
        '</button>' +
      '</div>';
    }).join('');

    classifierScoreEl.textContent = 'จำแนกถูก ' + correctCount + ' / ' + classifierItems.length;
    renderMathIn(classifierGrid);
  }

  classifierGrid.addEventListener('click', function (e) {
    var pickBtn = e.target.closest('[data-pick]');
    if (pickBtn) {
      var id = pickBtn.getAttribute('data-cid');
      var pick = pickBtn.getAttribute('data-pick');
      classifierState[id].choice = pick;
      classifierState[id].pinned = true;
      renderClassifier();
      drawNumberLine();
      return;
    }
    var pinBtn = e.target.closest('[data-pin]');
    if (pinBtn) {
      var pid = pinBtn.getAttribute('data-pin');
      classifierState[pid].pinned = !classifierState[pid].pinned;
      renderClassifier();
      drawNumberLine();
    }
  });

  document.getElementById('resetClassifierBtn').addEventListener('click', function () {
    classifierItems.forEach(function (it) {
      classifierState[it.id] = { choice: null, pinned: true };
    });
    renderClassifier();
    drawNumberLine();
  });

  // SVG Number Line
  var nlMin = -4;
  var nlMax = 4;
  var numberLineSvg = document.getElementById('numberLineSvg');
  var nlLegend = document.getElementById('nlLegend');

  function drawNumberLine() {
    var W = 960;
    var H = 220;
    var padL = 50;
    var padR = 50;
    var axisY = 135;
    var span = nlMax - nlMin;
    if (span <= 0) return;

    var isDark = document.documentElement.classList.contains('dark');
    var axisColor = isDark ? '#94A3B8' : '#334155';
    var gridColor = isDark ? '#334155' : '#E2E8F0';
    var textColor = isDark ? '#F8FAFC' : '#0F172A';

    function xOf(v) {
      return padL + ((v - nlMin) / span) * (W - padL - padR);
    }

    // Choose tick step
    var rawStep = span / 8;
    var mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    var norm = rawStep / mag;
    var step = mag;
    if (norm >= 5) step = 5 * mag;
    else if (norm >= 2) step = 2 * mag;
    else if (norm >= 1) step = 1 * mag;
    else step = 0.5 * mag;

    var svg = '';
    // Main axis
    svg += '<line x1="' + (padL - 20) + '" y1="' + axisY + '" x2="' + (W - padR + 20) + '" y2="' + axisY + '" stroke="' + axisColor + '" stroke-width="2.5" />';
    // Arrows
    svg += '<polygon points="' + (padL - 26) + ',' + axisY + ' ' + (padL - 16) + ',' + (axisY - 5) + ' ' + (padL - 16) + ',' + (axisY + 5) + '" fill="' + axisColor + '" />';
    svg += '<polygon points="' + (W - padR + 26) + ',' + axisY + ' ' + (W - padR + 16) + ',' + (axisY - 5) + ' ' + (W - padR + 16) + ',' + (axisY + 5) + '" fill="' + axisColor + '" />';

    // Ticks
    var firstTick = Math.ceil(nlMin / step) * step;
    var decimals = step < 0.05 ? 3 : (step < 0.5 ? 2 : (step < 1 ? 1 : 0));
    for (var t = firstTick; t <= nlMax + step * 0.001; t += step) {
      var tx = xOf(t);
      if (tx < padL - 5 || tx > W - padR + 5) continue;
      svg += '<line x1="' + tx.toFixed(1) + '" y1="20" x2="' + tx.toFixed(1) + '" y2="' + axisY + '" stroke="' + gridColor + '" stroke-width="1" stroke-dasharray="3,3" />';
      svg += '<line x1="' + tx.toFixed(1) + '" y1="' + (axisY - 7) + '" x2="' + tx.toFixed(1) + '" y2="' + (axisY + 7) + '" stroke="' + axisColor + '" stroke-width="2" />';
      svg += '<text x="' + tx.toFixed(1) + '" y="' + (axisY + 26) + '" text-anchor="middle" font-size="13" font-weight="600" fill="' + textColor + '">' + Number(t.toFixed(decimals)) + '</text>';
    }

    // Reference ticks 1.4 and 1.5 when zoomed near sqrt(2)
    if (nlMin >= 1 && nlMax <= 2) {
      [1.4, 1.5].forEach(function (refVal) {
        if (refVal >= nlMin && refVal <= nlMax) {
          var rx = xOf(refVal);
          svg += '<line x1="' + rx.toFixed(1) + '" y1="' + (axisY - 12) + '" x2="' + rx.toFixed(1) + '" y2="' + (axisY + 12) + '" stroke="#D97706" stroke-width="2.5" />';
          svg += '<text x="' + rx.toFixed(1) + '" y="' + (axisY + 44) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#D97706">' + refVal + '</text>';
        }
      });
    }

    // Pinned items
    var visibleCount = 0;
    var visibleNames = [];
    classifierItems.forEach(function (it, idx) {
      if (!classifierState[it.id].pinned) return;
      if (it.val < nlMin || it.val > nlMax) return;
      visibleCount++;
      visibleNames.push(it.label + ' ≈ ' + it.val.toFixed(4));
      var px = xOf(it.val);
      var labelY = (visibleCount % 2 === 1) ? 44 : 80;
      svg += '<line x1="' + px.toFixed(1) + '" y1="' + (labelY + 8) + '" x2="' + px.toFixed(1) + '" y2="' + axisY + '" stroke="' + it.color + '" stroke-width="2" />';
      svg += '<circle cx="' + px.toFixed(1) + '" cy="' + axisY + '" r="6" fill="' + it.color + '" stroke="#FFFFFF" stroke-width="2" />';
      svg += '<rect x="' + (px - 44).toFixed(1) + '" y="' + (labelY - 18) + '" width="88" height="24" rx="6" fill="' + it.color + '" />';
      svg += '<text x="' + px.toFixed(1) + '" y="' + (labelY - 2) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">' + it.label + '</text>';
    });

    numberLineSvg.innerHTML = svg;
    nlLegend.textContent = visibleNames.length > 0
      ? 'หมุดที่แสดงในช่วงนี้: ' + visibleNames.join('  |  ')
      : 'ไม่มีหมุดในช่วง [' + nlMin.toFixed(2) + ', ' + nlMax.toFixed(2) + '] — ลองซูมออกหรือเปลี่ยนช่วง';
  }

  document.querySelectorAll('.nl-zoom-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.nl-zoom-preset').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      nlMin = parseFloat(btn.getAttribute('data-min'));
      nlMax = parseFloat(btn.getAttribute('data-max'));
      drawNumberLine();
    });
  });

  document.getElementById('nlZoomInBtn').addEventListener('click', function () {
    var mid = (nlMin + nlMax) / 2;
    var half = (nlMax - nlMin) * 0.35;
    if (half < 0.01) return;
    nlMin = mid - half;
    nlMax = mid + half;
    drawNumberLine();
  });

  document.getElementById('nlZoomOutBtn').addEventListener('click', function () {
    var mid = (nlMin + nlMax) / 2;
    var half = (nlMax - nlMin) * 0.85;
    if (half > 10) return;
    nlMin = mid - half;
    nlMax = mid + half;
    drawNumberLine();
  });

  // ==================== SUBLAB 3: SQUARE ROOT & CUBE ROOT LAB ====================
  var rootSlider = document.getElementById('rootSlider');
  var rootNumberInput = document.getElementById('rootNumberInput');
  var rootKpiGrid = document.getElementById('rootKpiGrid');
  var rootFactorBox = document.getElementById('rootFactorBox');
  var rootApproxBox = document.getElementById('rootApproxBox');

  function factorizeInt(n) {
    var res = {};
    var temp = n;
    for (var d = 2; d * d <= temp; d++) {
      while (temp % d === 0) {
        res[d] = (res[d] || 0) + 1;
        temp = temp / d;
      }
    }
    if (temp > 1) res[temp] = (res[temp] || 0) + 1;
    return res;
  }

  function updateRootLab(val) {
    var x = parseFloat(val);
    if (isNaN(x)) x = 0;

    var sqPrincipal = '';
    var sqAll = '';
    if (x < 0) {
      sqPrincipal = 'ไม่มีค่าใน $\\mathbb{R}$';
      sqAll = 'ไม่มีรากที่สองที่เป็นจำนวนจริง';
    } else if (x === 0) {
      sqPrincipal = '$0$';
      sqAll = '$0$ (มี 1 ค่า)';
    } else {
      var s = Math.sqrt(x);
      var isExact = Math.abs(s - Math.round(s)) < 1e-9;
      var sStr = isExact ? String(Math.round(s)) : s.toFixed(4);
      sqPrincipal = (isExact ? '$' + sStr + '$' : '$\\approx ' + sStr + '$');
      sqAll = (isExact ? '$\\pm ' + sStr + '$' : '$\\approx \\pm ' + sStr + '$');
    }

    var c = Math.cbrt(x);
    var cExact = Math.abs(c - Math.round(c)) < 1e-9;
    var cStr = cExact ? String(Math.round(c)) : c.toFixed(4);
    var cbTex = cExact ? ('$' + cStr + '$') : ('$\\approx ' + cStr + '$');

    rootKpiGrid.innerHTML =
      '<div class="kpi-box"><div class="kpi-label">ค่าหลักรากที่สอง ($\\sqrt{' + x + '}$)</div><div class="kpi-value">' + sqPrincipal + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">รากที่สองของ ' + x + ' ($\\pm\\sqrt{' + x + '}$)</div><div class="kpi-value">' + sqAll + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">รากที่สาม ($\\sqrt[3]{' + x + '}$)</div><div class="kpi-value">' + cbTex + '</div></div>';

    // Prime Factorization & Simplification
    if (Number.isInteger(x) && Math.abs(x) >= 2 && Math.abs(x) <= 100000) {
      var absX = Math.abs(x);
      var factors = factorizeInt(absX);
      var primes = Object.keys(factors).map(Number).sort(function (a, b) { return a - b; });
      var factorStr = primes.map(function (p) {
        return factors[p] === 1 ? String(p) : (p + '^{' + factors[p] + '}');
      }).join(' \\times ');

      // Simplify sqrt
      var out2 = 1, in2 = 1;
      var out3 = 1, in3 = 1;
      primes.forEach(function (p) {
        var e = factors[p];
        out2 *= Math.pow(p, Math.floor(e / 2));
        if (e % 2 === 1) in2 *= p;
        out3 *= Math.pow(p, Math.floor(e / 3));
        if (e % 3 !== 0) in3 *= Math.pow(p, e % 3);
      });

      var simp2 = '';
      if (x < 0) {
        simp2 = 'จำนวนลบถอดรากที่สองใน $\\mathbb{R}$ ไม่ได้';
      } else if (in2 === 1) {
        simp2 = '$\\sqrt{' + x + '} = ' + out2 + '$';
      } else if (out2 === 1) {
        simp2 = '$\\sqrt{' + x + '}$ เป็นรูปอย่างง่ายแล้ว';
      } else {
        simp2 = '$\\sqrt{' + x + '} = ' + out2 + '\\sqrt{' + in2 + '}$';
      }

      var sign3 = x < 0 ? '-' : '';
      var simp3 = '';
      if (in3 === 1) {
        simp3 = '$\\sqrt[3]{' + x + '} = ' + sign3 + out3 + '$';
      } else if (out3 === 1) {
        simp3 = '$\\sqrt[3]{' + x + '} = ' + sign3 + '\\sqrt[3]{' + in3 + '}$ (รูปอย่างง่ายแล้ว)';
      } else {
        simp3 = '$\\sqrt[3]{' + x + '} = ' + sign3 + out3 + '\\sqrt[3]{' + in3 + '}$';
      }

      rootFactorBox.innerHTML =
        '<div style="font-weight:700; margin-bottom:0.4rem;">🧩 แยกตัวประกอบเฉพาะ &amp; ถอดรากอย่างง่าย</div>' +
        '<div>$' + absX + ' = ' + factorStr + '$</div>' +
        '<div style="margin-top:0.35rem;">• ' + simp2 + '</div>' +
        '<div style="margin-top:0.25rem;">• ' + simp3 + '</div>';
    } else {
      rootFactorBox.innerHTML =
        '<div style="font-weight:700; margin-bottom:0.4rem;">🧩 การถอดราก</div>' +
        '<div>สำหรับ $x = ' + x + '$' +
        (x >= 0 ? ' จะได้ $\\sqrt{' + x + '} \\approx ' + Math.sqrt(x).toFixed(4) + '$' : '') +
        ' และ $\\sqrt[3]{' + x + '} \\approx ' + Math.cbrt(x).toFixed(4) + '$</div>';
    }

    // Integer Bounding
    if (x >= 0) {
      var fl2 = Math.floor(Math.sqrt(x));
      var ce2 = fl2 + 1;
      var bound2 = (fl2 * fl2 === x)
        ? '$\\sqrt{' + x + '} = ' + fl2 + '$ (กำลังสองสมบูรณ์)'
        : '$' + fl2 + '^2 = ' + (fl2 * fl2) + ' < ' + x + ' < ' + (ce2 * ce2) + ' = ' + ce2 + '^2 \\implies ' + fl2 + ' < \\sqrt{' + x + '} < ' + ce2 + '$';
      rootApproxBox.innerHTML =
        '<div style="font-weight:700; margin-bottom:0.4rem;">📏 การประมาณค่าด้วยจำนวนเต็ม</div>' +
        '<div>' + bound2 + '</div>' +
        '<div style="margin-top:0.35rem; font-size:0.9rem; color:var(--text-muted);">ค่าประมาณทศนิยม 4 ตำแหน่ง: $\\sqrt{' + x + '} \\approx ' + Math.sqrt(x).toFixed(4) + '$</div>';
    } else {
      rootApproxBox.innerHTML =
        '<div style="font-weight:700; margin-bottom:0.4rem;">📏 ข้อสังเกตจำนวนลบ</div>' +
        '<div>รากที่สามของจำนวนลบยังคงหาค่าได้เสมอ เช่น $\\sqrt[3]{' + x + '} \\approx ' + Math.cbrt(x).toFixed(4) + '$</div>';
    }

    renderMathIn(rootKpiGrid);
    renderMathIn(rootFactorBox);
    renderMathIn(rootApproxBox);
  }

  rootSlider.addEventListener('input', function () {
    rootNumberInput.value = rootSlider.value;
    updateRootLab(rootSlider.value);
  });

  rootNumberInput.addEventListener('input', function () {
    var v = parseFloat(rootNumberInput.value);
    if (!isNaN(v) && v >= -64 && v <= 200) {
      rootSlider.value = v;
    }
    updateRootLab(rootNumberInput.value);
  });

  document.querySelectorAll('.root-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var v = btn.getAttribute('data-val');
      rootNumberInput.value = v;
      if (parseFloat(v) >= -64 && parseFloat(v) <= 200) {
        rootSlider.value = v;
      }
      updateRootLab(v);
    });
  });

  // ==================== MODE 2: CLASSROOM QUIZ ====================
  var quizBank = lessonExamples.quizBank();

  var activeCat = 'all';
  var filteredQuiz = quizBank.slice();
  var quizIdx = 0;
  var quizRevealed = false;

  var quizCounterBadge = document.getElementById('quizCounterBadge');
  var quizCatLabel = document.getElementById('quizCatLabel');
  var quizPrompt = document.getElementById('quizPrompt');
  var quizAnswerArea = document.getElementById('quizAnswerArea');
  var quizToggleRevealBtn = document.getElementById('quizToggleRevealBtn');

  function renderQuiz() {
    if (filteredQuiz.length === 0) return;
    var q = filteredQuiz[quizIdx];
    quizCounterBadge.textContent = 'ข้อที่ ' + (quizIdx + 1) + ' / ' + filteredQuiz.length;
    quizCatLabel.textContent = 'หมวด: ' + q.catLabel;
    quizPrompt.innerHTML = q.prompt;

    if (quizRevealed) {
      quizToggleRevealBtn.textContent = '🙈 ซ่อนคำตอบ (Space)';
      quizAnswerArea.innerHTML =
        '<div class="answer-reveal-box">' +
          '<div style="font-size:1.25rem; font-weight:700; color:var(--success); margin-bottom:0.4rem;">คำตอบ: ' + q.answer + '</div>' +
          '<div><strong>วิธีคิด:</strong> ' + q.solution + '</div>' +
        '</div>';
    } else {
      quizToggleRevealBtn.textContent = '👁️ เฉลยคำตอบ (Space)';
      quizAnswerArea.innerHTML =
        '<div class="answer-hidden-placeholder">🔒 คำตอบถูกซ่อนอยู่ — กด <span class="kbd-hint">Space</span> หรือคลิกปุ่มด้านบนเพื่อเฉลย</div>';
    }
    renderMathIn(document.getElementById('panel-quiz'));
  }

  document.getElementById('quizFilterGroup').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-cat]');
    if (!btn) return;
    document.querySelectorAll('#quizFilterGroup .chip').forEach(function (c) { c.classList.remove('active'); });
    btn.classList.add('active');
    activeCat = btn.getAttribute('data-cat');
    filteredQuiz = activeCat === 'all'
      ? quizBank.slice()
      : quizBank.filter(function (q) { return q.cat === activeCat; });
    quizIdx = 0;
    quizRevealed = false;
    renderQuiz();
  });

  function toggleQuizReveal() {
    quizRevealed = !quizRevealed;
    renderQuiz();
  }

  function nextRandomQuiz() {
    if (filteredQuiz.length <= 1) return;
    var next = Math.floor(Math.random() * filteredQuiz.length);
    if (next === quizIdx) next = (quizIdx + 1) % filteredQuiz.length;
    quizIdx = next;
    quizRevealed = false;
    renderQuiz();
  }

  quizToggleRevealBtn.addEventListener('click', toggleQuizReveal);
  document.getElementById('quizRandomBtn').addEventListener('click', nextRandomQuiz);
  document.getElementById('quizPrevBtn').addEventListener('click', function () {
    quizIdx = (quizIdx - 1 + filteredQuiz.length) % filteredQuiz.length;
    quizRevealed = false;
    renderQuiz();
  });
  document.getElementById('quizNextBtn').addEventListener('click', function () {
    quizIdx = (quizIdx + 1) % filteredQuiz.length;
    quizRevealed = false;
    renderQuiz();
  });

  // Keyboard Shortcuts for Quiz Mode (Space = reveal/hide, R = random)
  document.addEventListener('keydown', function (e) {
    if (currentMode !== 'quiz') return;
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (e.code === 'Space') {
      e.preventDefault();
      toggleQuizReveal();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      nextRandomQuiz();
    }
  });

  // ---------- Initial Render ----------
  window.addEventListener('load', function () {
    computeFractionToDecimal();
    computeDecimalToFraction();
    renderClassifier();
    drawNumberLine();
    updateRootLab(72);
    renderQuiz();
    renderMathIn(document.body);
  });
})();

window.KruLessonLoaded = true;
