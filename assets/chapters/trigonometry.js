(function () {
  'use strict';

  // =========================================================
  // Safe Storage & Toast Helpers
  // =========================================================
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
      window.localStorage.setItem(key, String(val));
    } catch (e) {
      // Ignore storage restrictions
    }
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2300);
  }

  // =========================================================
  // KaTeX Safe Renderer (with clean HTML fallback if offline)
  // =========================================================
  function texToReadableHTML(tex) {
    var out = String(tex)
      .replace(/\\left\(/g, '(')
      .replace(/\\right\)/g, ')')
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\angle/g, '∠')
      .replace(/\^\\circ/g, '°')
      .replace(/\\circ/g, '°')
      .replace(/\\theta/g, 'θ')
      .replace(/\\leftrightarrow/g, '↔')
      .replace(/\\Longrightarrow/g, '⇒')
      .replace(/\\Rightarrow/g, '⇒')
      .replace(/\\approx/g, '≈')
      .replace(/\\times/g, '×')
      .replace(/\\cdot/g, '·')
      .replace(/\\sin/g, 'sin')
      .replace(/\\cos/g, 'cos')
      .replace(/\\tan/g, 'tan')
      .replace(/\\qquad/g, ' &nbsp; ')
      .replace(/\\quad/g, ' &nbsp; ')
      .replace(/\\;/g, ' ')
      .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
      .replace(/√\(([0-9A-Za-z]+)\)/g, '√$1')
      .replace(/\^2/g, '²')
      .replace(/_\{([^}]*)\}/g, '<sub>$1</sub>');
    // Replace simple \frac{a}{b} with stacked HTML fraction
    var prev = '';
    while (prev !== out) {
      prev = out;
      out = out.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '<span class="fb-frac"><span class="fb-num">$1</span><span class="fb-den">$2</span></span>');
    }
    return out;
  }

  function renderMath(el, tex, displayMode) {
    if (!el) return;
    if (typeof window.katex !== 'undefined') {
      try {
        window.katex.render(tex, el, {
          throwOnError: false,
          displayMode: Boolean(displayMode)
        });
        return;
      } catch (e) {
        // Fallback below
      }
    }
    el.innerHTML = texToReadableHTML(tex);
  }

  function mathHTML(tex) {
    if (typeof window.katex !== 'undefined') {
      try {
        return window.katex.renderToString(tex, { throwOnError: false });
      } catch (e) {
        // Fallback below
      }
    }
    return texToReadableHTML(tex);
  }

  function renderAllStaticMath() {
    var nodes = document.querySelectorAll('.k-inline[data-tex]');
    for (var i = 0; i < nodes.length; i++) {
      renderMath(nodes[i], nodes[i].getAttribute('data-tex'), false);
    }
  }

  // =========================================================
  // Global App State
  // =========================================================
  var state = {
    tab: '51',
    phase: 'explore',
    fontScale: parseInt(safeGet('krudo_trig_font', '1'), 10) || 1,
    theme: safeGet('kru-do-math:theme', 'light'),

    // 5.1
    angle51: 37,
    scale51: 1.0,
    refAngle51: 'A', // 'A' or 'B'
    q51Idx: 0,
    q51Revealed: false,
    s51Unlocked: 1,

    // 5.2
    shape52: 'eq', // 'eq' or 'sq'
    cut52: 100,
    focus52: 30, // 30 or 60 (for eq)
    hiddenCells52: {}, // key: 'sin-30' -> true
    activeCell52: null,
    q52Idx: 0,
    q52Revealed: false,
    s52Unlocked: 1,

    // 5.3
    mode53: 'elevation', // 'elevation' or 'depression'
    angle53: 30,
    dist53: 30, // d for elevation, H for depression
    eye53: 1.5,
    obj53: 'building', // 'building' | 'flagpole' | 'tree'
    q53Idx: 0,
    q53Revealed: false,
    s53Unlocked: 1
  };

  // =========================================================
  // Theme, Font Scale, Fullscreen
  // =========================================================
  function applyTheme(t) {
    state.theme = t === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    document.getElementById('theme-label').textContent = state.theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    safeSet('kru-do-math:theme', state.theme);
  }

  function applyFontScale(lvl) {
    if (lvl < 1 || lvl > 3) lvl = 1;
    state.fontScale = lvl;
    document.documentElement.setAttribute('data-font-scale', String(lvl));
    var btn = document.getElementById('btn-font');
    btn.textContent = 'A+ ' + [100,115,130][lvl-1] + '%';
    safeSet('krudo_trig_font', lvl);
  }

  document.getElementById('btn-theme').addEventListener('click', function () {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    render51();
    render52();
    render53();
  });

  document.getElementById('btn-font').addEventListener('click', function () {
    var next = state.fontScale >= 3 ? 1 : state.fontScale + 1;
    applyFontScale(next);
    showToast(next === 1 ? 'ขนาดฟอนต์ปกติ (100%)' : (next === 2 ? 'ขยายฟอนต์หน้าชั้นเรียน (115%)' : 'ขยายฟอนต์ใหญ่พิเศษ (130%)'));
  });

  document.getElementById('btn-fullscreen').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        var p = document.documentElement.requestFullscreen();
        if (p && typeof p.catch === 'function') {
          p.catch(function () { showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้'); });
        }
      } else {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('ไม่สามารถสลับโหมดเต็มจอได้ในสภาพแวดล้อมนี้');
    }
  });

  document.addEventListener('fullscreenchange', function () {
    document.getElementById('fs-label').textContent = document.fullscreenElement ? 'ออกเต็มจอ' : 'เต็มจอ';
  });

  // =========================================================
  // Navigation: Tabs & 3-Step Teaching Rhythm
  // =========================================================
  function updateNavUI() {
    var tabBtns = document.querySelectorAll('.main-tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].classList.toggle('active', tabBtns[i].getAttribute('data-tab') === state.tab);
    }
    var tabPanels = document.querySelectorAll('.tab-panel');
    for (var j = 0; j < tabPanels.length; j++) {
      tabPanels[j].classList.toggle('active', tabPanels[j].id === 'tab-' + state.tab);
    }
    var phaseBtns = document.querySelectorAll('.phase-pill');
    for (var k = 0; k < phaseBtns.length; k++) {
      phaseBtns[k].classList.toggle('active', phaseBtns[k].getAttribute('data-phase') === state.phase);
    }
    var activeTabEl = document.getElementById('tab-' + state.tab);
    if (activeTabEl) {
      var phases = activeTabEl.querySelectorAll('.phase-panel');
      for (var m = 0; m < phases.length; m++) {
        phases[m].classList.toggle('active', phases[m].id === 'panel-' + state.tab + '-' + state.phase);
      }
    }
  }

  document.querySelectorAll('.main-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.tab = btn.getAttribute('data-tab');
      updateNavUI();
      if (state.tab === '51') { render51(); renderQuiz51(); }
      if (state.tab === '52') { render52(); renderQuiz52(); }
      if (state.tab === '53') { render53(); renderQuiz53(); }
    });
  });

  document.querySelectorAll('.phase-pill').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.phase = btn.getAttribute('data-phase');
      updateNavUI();
      if (state.phase === 'quiz') {
        if (state.tab === '51') renderQuiz51();
        if (state.tab === '52') renderQuiz52();
        if (state.tab === '53') renderQuiz53();
      }
    });
  });

  // =========================================================
  // TAB 5.1: Interactive Right Triangle ABC
  // =========================================================
  function pulseRatioCards() {
    var ids = ['rcard-sin', 'rcard-cos', 'rcard-tan'];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('pulse');
      void el.offsetWidth;
      el.classList.add('pulse');
    });
    setTimeout(function () {
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('pulse');
      });
    }, 420);
  }

  function render51() {
    var thetaA = state.angle51;
    var thetaB = 90 - thetaA;
    var isA = state.refAngle51 === 'A';
    var activeDeg = isA ? thetaA : thetaB;
    var radA = thetaA * Math.PI / 180;
    var scale = state.scale51;

    // Base hypotenuse = 10 units at scale 1.0
    var hypVal = 10 * scale;
    var bcVal = hypVal * Math.sin(radA); // opposite of A, adjacent of B
    var acVal = hypVal * Math.cos(radA); // adjacent of A, opposite of B

    var oppVal = isA ? bcVal : acVal;
    var adjVal = isA ? acVal : bcVal;

    var sinV = oppVal / hypVal;
    var cosV = adjVal / hypVal;
    var tanV = oppVal / adjVal;

    // Update labels
    document.getElementById('val-51-angle').textContent = thetaA + '°';
    document.getElementById('val-51-scale').textContent = scale.toFixed(1) + '×';
    document.getElementById('lbl-51-ref').textContent = state.refAngle51 + ' (' + activeDeg + '°)';
    document.getElementById('lbl-51-ratio-head').textContent = state.refAngle51 + ' = ' + activeDeg + '°';
    renderMath(document.getElementById('lbl-51-theta-name'), '\\angle A');

    // Formulas & values
    var sym = state.refAngle51;
    renderMath(document.getElementById('math-51-sin'), '\\sin ' + sym + ' = \\frac{\\text{ข้าม}}{\\text{ฉาก}}');
    renderMath(document.getElementById('math-51-cos'), '\\cos ' + sym + ' = \\frac{\\text{ชิด}}{\\text{ฉาก}}');
    renderMath(document.getElementById('math-51-tan'), '\\tan ' + sym + ' = \\frac{\\text{ข้าม}}{\\text{ชิด}}');

    document.getElementById('frac-51-sin').textContent = oppVal.toFixed(2) + ' ÷ ' + hypVal.toFixed(2);
    document.getElementById('frac-51-cos').textContent = adjVal.toFixed(2) + ' ÷ ' + hypVal.toFixed(2);
    document.getElementById('frac-51-tan').textContent = oppVal.toFixed(2) + ' ÷ ' + adjVal.toFixed(2);

    document.getElementById('dec-51-sin').textContent = '= ' + sinV.toFixed(4);
    document.getElementById('dec-51-cos').textContent = '= ' + cosV.toFixed(4);
    document.getElementById('dec-51-tan').textContent = '= ' + tanV.toFixed(4);

    // Draw SVG Triangle ABC
    // Pixel scale: fit cleanly inside 600x400 even at scale=2.0
    var maxPx = 155 * scale; // at scale 2.0 => 310px hyp
    if (maxPx > 330) maxPx = 330;
    var dx = maxPx * Math.cos(radA);
    var dy = maxPx * Math.sin(radA);

    var cx = 300 + dx * 0.48;
    var cy = 225 + dy * 0.45;
    if (cx > 505) cx = 505;
    if (cy > 335) cy = 335;
    var ax = cx - dx;
    var ay = cy;
    var bx = cx;
    var by = cy - dy;

    // Colors based on active ref angle
    var colorBC = isA ? 'var(--opp)' : 'var(--adj)';
    var colorAC = isA ? 'var(--adj)' : 'var(--opp)';
    var labelBC = isA ? 'ข้าม' : 'ชิด';
    var labelAC = isA ? 'ชิด' : 'ข้าม';
    var fillBC = isA ? 'var(--opp-soft)' : 'var(--adj-soft)';
    var fillAC = isA ? 'var(--adj-soft)' : 'var(--opp-soft)';

    // Arc path for active angle
    var arcR = Math.max(24, Math.min(42, maxPx * 0.2));
    var arcPath = '';
    var angLabelX = 0;
    var angLabelY = 0;
    if (isA) {
      var p1x = ax + arcR;
      var p1y = ay;
      var p2x = ax + arcR * Math.cos(radA);
      var p2y = ay - arcR * Math.sin(radA);
      arcPath = 'M ' + ax + ' ' + ay + ' L ' + p1x + ' ' + p1y + ' A ' + arcR + ' ' + arcR + ' 0 0 0 ' + p2x + ' ' + p2y + ' Z';
      angLabelX = ax + (arcR + 22) * Math.cos(radA / 2);
      angLabelY = ay - (arcR + 18) * Math.sin(radA / 2);
    } else {
      var radB = thetaB * Math.PI / 180;
      var b1x = bx;
      var b1y = by + arcR;
      var b2x = bx - arcR * Math.sin(radB);
      var b2y = by + arcR * Math.cos(radB);
      arcPath = 'M ' + bx + ' ' + by + ' L ' + b1x + ' ' + b1y + ' A ' + arcR + ' ' + arcR + ' 0 0 1 ' + b2x + ' ' + b2y + ' Z';
      angLabelX = bx - (arcR + 24) * Math.sin(radB / 2);
      angLabelY = by + (arcR + 22) * Math.cos(radB / 2);
    }

    // Hypotenuse label position (offset perpendicular outward)
    var midHx = (ax + bx) / 2;
    var midHy = (ay + by) / 2;
    var nx = -Math.sin(radA);
    var ny = -Math.cos(radA);
    var hypLx = midHx + nx * 32;
    var hypLy = midHy + ny * 32;

    var rightSq = Math.max(12, Math.min(18, maxPx * 0.08));

    var svg = ''
      + '<defs>'
      + '  <pattern id="grid51" width="25" height="25" patternUnits="userSpaceOnUse">'
      + '    <path d="M 25 0 L 0 0 0 25" fill="none" stroke="var(--svg-grid)" stroke-width="1"/>'
      + '  </pattern>'
      + '</defs>'
      + '<rect width="600" height="400" fill="url(#grid51)"/>'
      + '<polygon points="' + ax + ',' + ay + ' ' + cx + ',' + cy + ' ' + bx + ',' + by + '" fill="var(--primary-soft)" opacity="0.55"/>'
      + '<path d="' + arcPath + '" fill="var(--angle-soft)" stroke="var(--angle)" stroke-width="2.5"/>'
      + '<path d="M ' + (cx - rightSq) + ' ' + cy + ' L ' + (cx - rightSq) + ' ' + (cy - rightSq) + ' L ' + cx + ' ' + (cy - rightSq) + '" fill="none" stroke="var(--text-muted)" stroke-width="2"/>'
      // Sides
      + '<line x1="' + ax + '" y1="' + ay + '" x2="' + cx + '" y2="' + cy + '" stroke="' + colorAC + '" stroke-width="5" stroke-linecap="round"/>'
      + '<line x1="' + cx + '" y1="' + cy + '" x2="' + bx + '" y2="' + by + '" stroke="' + colorBC + '" stroke-width="5" stroke-linecap="round"/>'
      + '<line x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" stroke="var(--hyp)" stroke-width="5" stroke-linecap="round"/>'
      // Vertices
      + '<circle cx="' + ax + '" cy="' + ay + '" r="5.5" fill="var(--text)"/>'
      + '<circle cx="' + bx + '" cy="' + by + '" r="5.5" fill="var(--text)"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="var(--text)"/>'
      + '<text x="' + (ax - 18) + '" y="' + (ay + 14) + '" font-size="18" font-weight="700" fill="var(--text)">A</text>'
      + '<text x="' + (bx + 10) + '" y="' + (by - 10) + '" font-size="18" font-weight="700" fill="var(--text)">B</text>'
      + '<text x="' + (cx + 12) + '" y="' + (cy + 16) + '" font-size="18" font-weight="700" fill="var(--text)">C</text>'
      // Active angle value
      + '<text x="' + angLabelX + '" y="' + angLabelY + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--angle)">' + activeDeg + '°</text>'
      // Side Badge AC (bottom)
      + '<g transform="translate(' + ((ax + cx) / 2) + ',' + (cy + 30) + ')">'
      + '  <rect x="-56" y="-15" width="112" height="28" rx="8" fill="' + fillAC + '" stroke="' + colorAC + '" stroke-width="1.5"/>'
      + '  <text x="0" y="4" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + colorAC + '">' + labelAC + ' = ' + acVal.toFixed(2) + '</text>'
      + '</g>'
      // Side Badge BC (right)
      + '<g transform="translate(' + (cx + 66) + ',' + ((cy + by) / 2) + ')">'
      + '  <rect x="-54" y="-15" width="108" height="28" rx="8" fill="' + fillBC + '" stroke="' + colorBC + '" stroke-width="1.5"/>'
      + '  <text x="0" y="4" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + colorBC + '">' + labelBC + ' = ' + bcVal.toFixed(2) + '</text>'
      + '</g>'
      // Side Badge AB (hypotenuse)
      + '<g transform="translate(' + hypLx + ',' + hypLy + ')">'
      + '  <rect x="-56" y="-15" width="112" height="28" rx="8" fill="var(--hyp-soft)" stroke="var(--hyp)" stroke-width="1.5"/>'
      + '  <text x="0" y="4" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--hyp)">ฉาก = ' + hypVal.toFixed(2) + '</text>'
      + '</g>'
      // Scale indicator pill inside SVG
      + '<g transform="translate(16,16)">'
      + '  <rect x="0" y="0" width="136" height="30" rx="8" fill="var(--surface)" stroke="var(--border)"/>'
      + '  <text x="68" y="20" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-muted)">Scale: ' + scale.toFixed(1) + '×</text>'
      + '</g>';

    document.getElementById('svg-51').innerHTML = svg;
  }

  document.getElementById('slider-51-angle').addEventListener('input', function (e) {
    state.angle51 = parseInt(e.target.value, 10);
    document.querySelectorAll('#chips-51-angle .chip').forEach(function (c) {
      c.classList.toggle('active', parseInt(c.getAttribute('data-angle51'), 10) === state.angle51);
    });
    render51();
  });

  document.querySelectorAll('#chips-51-angle .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      state.angle51 = parseInt(c.getAttribute('data-angle51'), 10);
      document.getElementById('slider-51-angle').value = state.angle51;
      document.querySelectorAll('#chips-51-angle .chip').forEach(function (x) { x.classList.remove('active'); });
      c.classList.add('active');
      render51();
    });
  });

  document.getElementById('slider-51-scale').addEventListener('input', function (e) {
    state.scale51 = parseFloat(e.target.value);
    document.querySelectorAll('#chips-51-scale .chip').forEach(function (c) {
      c.classList.toggle('active', Math.abs(parseFloat(c.getAttribute('data-scale51')) - state.scale51) < 0.01);
    });
    render51();
    pulseRatioCards();
  });

  document.querySelectorAll('#chips-51-scale .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      state.scale51 = parseFloat(c.getAttribute('data-scale51'));
      document.getElementById('slider-51-scale').value = state.scale51;
      document.querySelectorAll('#chips-51-scale .chip').forEach(function (x) { x.classList.remove('active'); });
      c.classList.add('active');
      render51();
      pulseRatioCards();
    });
  });

  document.getElementById('btn-51-swap').addEventListener('click', function () {
    state.refAngle51 = state.refAngle51 === 'A' ? 'B' : 'A';
    render51();
    pulseRatioCards();
    showToast('สลับมุมอ้างอิงเป็นมุม ' + state.refAngle51 + ' — ป้าย "ข้าม" และ "ชิด" สลับตำแหน่งแล้ว!');
  });

  // Quiz 5.1 Bank (Clean Pythagorean Triples)
  const {quiz51Bank, specialTableData, quiz52Bank, quiz53Bank} = lessonData();

  function renderQuiz51() {
    var q = quiz51Bank[state.q51Idx];
    document.getElementById('q51-counter').textContent = 'ข้อที่ ' + (state.q51Idx + 1) + ' / ' + quiz51Bank.length;
    document.getElementById('q51-prompt').innerHTML =
      'จากรูปสามเหลี่ยมมุมฉาก ABC ที่มีมุม C เป็นมุมฉาก จงหาค่าของ ' + mathHTML('\\' + q.fn + ' ' + q.ref) + ' (ตอบเป็นเศษส่วนอย่างต่ำ)';

    // Draw SVG
    var ax = 90, ay = 270, cx = 370, cy = 270, bx = 370, by = 80;
    var isA = q.ref === 'A';
    var svg = ''
      + '<rect width="500" height="340" fill="var(--svg-bg)"/>'
      + '<polygon points="' + ax + ',' + ay + ' ' + cx + ',' + cy + ' ' + bx + ',' + by + '" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="3.5" stroke-linejoin="round"/>'
      + '<path d="M ' + (cx - 18) + ' ' + cy + ' L ' + (cx - 18) + ' ' + (cy - 18) + ' L ' + cx + ' ' + (cy - 18) + '" fill="none" stroke="var(--text-muted)" stroke-width="2"/>'
      + (isA
        ? '<path d="M ' + ax + ' ' + ay + ' L ' + (ax + 44) + ' ' + ay + ' A 44 44 0 0 0 ' + (ax + 36) + ' ' + (ay - 25) + ' Z" fill="var(--angle-soft)" stroke="var(--angle)" stroke-width="2.5"/>'
        : '<path d="M ' + bx + ' ' + by + ' L ' + bx + ' ' + (by + 44) + ' A 44 44 0 0 1 ' + (bx - 36) + ' ' + (by + 25) + ' Z" fill="var(--angle-soft)" stroke="var(--angle)" stroke-width="2.5"/>')
      + '<text x="' + (ax - 22) + '" y="' + (ay + 12) + '" font-size="20" font-weight="700" fill="' + (isA ? 'var(--angle)' : 'var(--text)') + '">A</text>'
      + '<text x="' + (bx + 12) + '" y="' + (by - 8) + '" font-size="20" font-weight="700" fill="' + (!isA ? 'var(--angle)' : 'var(--text)') + '">B</text>'
      + '<text x="' + (cx + 12) + '" y="' + (cy + 14) + '" font-size="20" font-weight="700" fill="var(--text)">C</text>'
      + '<text x="' + ((ax + cx) / 2) + '" y="' + (cy + 30) + '" text-anchor="middle" font-size="18" font-weight="700" fill="var(--text)">' + q.b + '</text>'
      + '<text x="' + (cx + 26) + '" y="' + ((cy + by) / 2 + 6) + '" font-size="18" font-weight="700" fill="var(--text)">' + q.a + '</text>'
      + '<text x="' + ((ax + bx) / 2 - 22) + '" y="' + ((ay + by) / 2 - 12) + '" text-anchor="middle" font-size="18" font-weight="700" fill="var(--primary)">' + q.c + '</text>';
    document.getElementById('svg-51-quiz').innerHTML = svg;

    var curtain = document.getElementById('q51-curtain');
    var btnToggle = document.getElementById('btn-q51-toggle');
    if (state.q51Revealed) {
      curtain.classList.add('revealed');
      curtain.innerHTML =
        '<div class="answer-big">' + mathHTML('\\' + q.fn + ' ' + q.ref + ' = ' + q.ans) + '</div>'
        + '<div style="font-size:0.92rem;color:var(--text);">' + q.explain + '</div>';
      btnToggle.textContent = 'ซ่อนคำตอบ (Space / R)';
    } else {
      curtain.classList.remove('revealed');
      curtain.innerHTML =
        '<div style="font-size:2rem;margin-bottom:0.35rem;">🔒</div>'
        + '<div style="font-weight:700;color:var(--text-muted);">ซ่อนคำตอบอยู่ — ให้นักเรียนช่วยกันตอบก่อน</div>'
        + '<div style="font-size:0.84rem;color:var(--text-soft);margin-top:0.2rem;">กดปุ่มด้านล่าง หรือกด <kbd>Space</kbd> / <kbd>R</kbd> เพื่อเฉลย</div>';
      btnToggle.textContent = 'เฉลยคำตอบ (Space / R)';
    }
  }

  document.getElementById('btn-q51-toggle').addEventListener('click', function () {
    state.q51Revealed = !state.q51Revealed;
    renderQuiz51();
  });
  document.getElementById('btn-q51-next').addEventListener('click', function () {
    state.q51Idx = (state.q51Idx + 1) % quiz51Bank.length;
    state.q51Revealed = false;
    renderQuiz51();
  });

  // =========================================================
  // TAB 5.2: Special Angles 30°, 45°, 60°
  // =========================================================

  function render52Table() {
    var tbody = document.getElementById('tbody-52-table');
    var html = '';
    for (var i = 0; i < specialTableData.length; i++) {
      var row = specialTableData[i];
      html += '<tr><th>' + mathHTML(row.label) + '</th>';
      [30, 45, 60].forEach(function (ang) {
        var key = row.fn + '-' + ang;
        var isHidden = Boolean(state.hiddenCells52[key]);
        var isActive = state.activeCell52 === key;
        var cell = row.vals[ang];
        html += '<td><button type="button" class="trig-cell-btn'
          + (isHidden ? ' hidden-cell' : '')
          + (isActive ? ' active-cell' : '')
          + '" data-cell52="' + key + '" data-ang52="' + ang + '">'
          + (isHidden
            ? '<span style="font-size:1.25rem;">?</span><span class="cell-hint">คลิกเพื่อเฉลย</span>'
            : '<span>' + mathHTML(cell.tex) + '</span>')
          + '</button></td>';
      });
      html += '</tr>';
    }
    tbody.innerHTML = html;

    tbody.querySelectorAll('.trig-cell-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-cell52');
        var ang = parseInt(btn.getAttribute('data-ang52'), 10);
        state.hiddenCells52[key] = !state.hiddenCells52[key];
        state.activeCell52 = key;
        // Sync geometric view to the clicked angle
        if (ang === 45) {
          state.shape52 = 'sq';
        } else {
          state.shape52 = 'eq';
          state.focus52 = ang;
        }
        state.cut52 = 100;
        document.getElementById('slider-52-cut').value = 100;

        var parts = key.split('-');
        var rowObj = specialTableData.find(function (r) { return r.fn === parts[0]; });
        if (rowObj) {
          var info = rowObj.vals[ang];
          document.getElementById('text-52-explain').innerHTML =
            '<strong>' + mathHTML('\\' + parts[0] + ' ' + ang + '^\\circ = ' + info.tex) + '</strong> — ' + info.note;
        }
        render52();
      });
    });
  }

  function render52() {
    var isEq = state.shape52 === 'eq';
    var t = state.cut52 / 100; // 0 = whole shape, 1 = split apart

    document.querySelectorAll('#seg-52-shape .seg-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-shape52') === state.shape52);
    });
    document.getElementById('btn-52-focus30').style.display = isEq ? 'inline-flex' : 'none';
    document.getElementById('btn-52-focus60').style.display = isEq ? 'inline-flex' : 'none';
    document.getElementById('btn-52-focus30').classList.toggle('active', state.focus52 === 30);
    document.getElementById('btn-52-focus60').classList.toggle('active', state.focus52 === 60);

    document.getElementById('lbl-52-cut-title').textContent = isEq
      ? 'ตัดครึ่งสามเหลี่ยมด้านเท่ายาวด้านละ 2 หน่วย'
      : 'ตัดครึ่งสี่เหลี่ยมจัตุรัสยาวด้านละ 1 หน่วย';
    document.getElementById('val-52-cut').textContent = t === 0
      ? 'รูปเต็ม (0%)'
      : (t === 1 ? 'ตัดครึ่งสมบูรณ์ (100%)' : 'กำลังแยกชิ้น (' + state.cut52 + '%)');

    if (isEq) {
      renderMath(document.getElementById('math-52-pythag'), 'h = \\sqrt{2^2 - 1^2} = \\sqrt{3}');
    } else {
      renderMath(document.getElementById('math-52-pythag'), 'd = \\sqrt{1^2 + 1^2} = \\sqrt{2}');
    }

    var svg = '<rect width="600" height="370" fill="var(--svg-bg)"/>';

    if (isEq) {
      // Equilateral triangle split vertically along altitude
      var side = 240;
      var h = side * Math.sqrt(3) / 2; // ~207.8
      var cx = 300;
      var baseY = 305;
      var topY = baseY - h;
      var sep = t * 48; // horizontal separation

      // Left half (ghosted as t increases)
      var lx = cx - sep;
      svg += '<g opacity="' + (1 - t * 0.62).toFixed(2) + '">'
        + '<polygon points="' + (lx - side / 2) + ',' + baseY + ' ' + lx + ',' + baseY + ' ' + lx + ',' + topY + '" fill="var(--surface-alt)" stroke="var(--border-strong)" stroke-width="2.5" stroke-dasharray="' + (t > 0.1 ? '6,4' : 'none') + '"/>'
        + '<text x="' + (lx - side * 0.25 - 16) + '" y="' + (baseY - h * 0.5) + '" font-size="16" font-weight="700" fill="var(--text-soft)">2</text>'
        + '<text x="' + (lx - side * 0.25) + '" y="' + (baseY + 22) + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text-soft)">' + (t > 0.2 ? '1' : '') + '</text>'
        + '</g>';

      // Right half (Active 30-60-90 right triangle)
      var rx = cx + sep;
      var isF30 = state.focus52 === 30;
      var colBase = isF30 ? 'var(--opp)' : 'var(--adj)';
      var colAlt = isF30 ? 'var(--adj)' : 'var(--opp)';
      var lblBase = isF30 ? 'ข้าม = 1' : 'ชิด = 1';
      var lblAlt = isF30 ? 'ชิด = √3' : 'ข้าม = √3';

      svg += '<g>'
        + '<polygon points="' + rx + ',' + baseY + ' ' + (rx + side / 2) + ',' + baseY + ' ' + rx + ',' + topY + '" fill="var(--primary-soft)" opacity="0.7"/>'
        // Right angle box
        + (t > 0.1 ? '<path d="M ' + (rx + 16) + ' ' + baseY + ' L ' + (rx + 16) + ' ' + (baseY - 16) + ' L ' + rx + ' ' + (baseY - 16) + '" fill="none" stroke="var(--text-muted)" stroke-width="2"/>' : '')
        // Sides
        + '<line x1="' + rx + '" y1="' + baseY + '" x2="' + (rx + side / 2) + '" y2="' + baseY + '" stroke="' + (t > 0.2 ? colBase : 'var(--primary)') + '" stroke-width="4.5" stroke-linecap="round"/>'
        + '<line x1="' + rx + '" y1="' + baseY + '" x2="' + rx + '" y2="' + topY + '" stroke="' + (t > 0.2 ? colAlt : 'var(--border-strong)') + '" stroke-width="' + (t > 0.2 ? '4.5' : '2') + '" stroke-dasharray="' + (t > 0.2 ? 'none' : '6,4') + '" stroke-linecap="round"/>'
        + '<line x1="' + rx + '" y1="' + topY + '" x2="' + (rx + side / 2) + '" y2="' + baseY + '" stroke="var(--hyp)" stroke-width="4.5" stroke-linecap="round"/>'
        // Angles
        + '<text x="' + (rx + 14) + '" y="' + (topY + 46) + '" font-size="16" font-weight="700" fill="' + (isF30 ? 'var(--angle)' : 'var(--text-muted)') + '">' + (t > 0.2 ? '30°' : '60°') + '</text>'
        + '<text x="' + (rx + side / 2 - 42) + '" y="' + (baseY - 12) + '" font-size="16" font-weight="700" fill="' + (!isF30 ? 'var(--angle)' : 'var(--text-muted)') + '">60°</text>'
        // Side labels
        + '<text x="' + (rx + side / 4 + 28) + '" y="' + (baseY - h / 2 - 6) + '" font-size="16" font-weight="700" fill="var(--hyp)">ฉาก = 2</text>'
        + '<text x="' + (rx + side / 4) + '" y="' + (baseY + 26) + '" text-anchor="middle" font-size="15.5" font-weight="700" fill="' + (t > 0.2 ? colBase : 'var(--text)') + '">' + (t > 0.2 ? lblBase : 'ฐานยาว 2') + '</text>'
        + (t > 0.2 ? '<text x="' + (rx - 12) + '" y="' + (baseY - h / 2 + 6) + '" text-anchor="end" font-size="15.5" font-weight="700" fill="' + colAlt + '">' + lblAlt + '</text>' : '')
        + '</g>';
    } else {
      // Unit square split along diagonal
      var s = 210;
      var x0 = 195;
      var y0 = 80;
      var dSep = t * 34;

      // Upper-left half (ghosted)
      svg += '<g transform="translate(' + (-dSep) + ',' + (-dSep * 0.7) + ')" opacity="' + (1 - t * 0.65).toFixed(2) + '">'
        + '<polygon points="' + x0 + ',' + y0 + ' ' + (x0 + s) + ',' + y0 + ' ' + x0 + ',' + (y0 + s) + '" fill="var(--surface-alt)" stroke="var(--border-strong)" stroke-width="2.5" stroke-dasharray="' + (t > 0.1 ? '6,4' : 'none') + '"/>'
        + '<text x="' + (x0 + s / 2) + '" y="' + (y0 - 10) + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text-soft)">1</text>'
        + '<text x="' + (x0 - 14) + '" y="' + (y0 + s / 2) + '" text-anchor="end" font-size="15" font-weight="700" fill="var(--text-soft)">1</text>'
        + '</g>';

      // Lower-right half (Active 45-45-90 right triangle)
      svg += '<g transform="translate(' + dSep + ',' + (dSep * 0.4) + ')">'
        + '<polygon points="' + (x0 + s) + ',' + y0 + ' ' + (x0 + s) + ',' + (y0 + s) + ' ' + x0 + ',' + (y0 + s) + '" fill="var(--primary-soft)" opacity="0.72"/>'
        + '<path d="M ' + (x0 + s - 18) + ' ' + (y0 + s) + ' L ' + (x0 + s - 18) + ' ' + (y0 + s - 18) + ' L ' + (x0 + s) + ' ' + (y0 + s - 18) + '" fill="none" stroke="var(--text-muted)" stroke-width="2"/>'
        // Sides
        + '<line x1="' + x0 + '" y1="' + (y0 + s) + '" x2="' + (x0 + s) + '" y2="' + (y0 + s) + '" stroke="var(--adj)" stroke-width="4.5" stroke-linecap="round"/>'
        + '<line x1="' + (x0 + s) + '" y1="' + y0 + '" x2="' + (x0 + s) + '" y2="' + (y0 + s) + '" stroke="var(--opp)" stroke-width="4.5" stroke-linecap="round"/>'
        + '<line x1="' + x0 + '" y1="' + (y0 + s) + '" x2="' + (x0 + s) + '" y2="' + y0 + '" stroke="var(--hyp)" stroke-width="4.5" stroke-linecap="round"/>'
        // Angles
        + '<text x="' + (x0 + 38) + '" y="' + (y0 + s - 14) + '" font-size="16" font-weight="700" fill="var(--angle)">45°</text>'
        + '<text x="' + (x0 + s - 38) + '" y="' + (y0 + 50) + '" font-size="16" font-weight="700" fill="var(--text-muted)">45°</text>'
        // Labels
        + '<text x="' + (x0 + s / 2) + '" y="' + (y0 + s + 26) + '" text-anchor="middle" font-size="15.5" font-weight="700" fill="var(--adj)">ชิด = 1</text>'
        + '<text x="' + (x0 + s + 14) + '" y="' + (y0 + s / 2 + 5) + '" font-size="15.5" font-weight="700" fill="var(--opp)">ข้าม = 1</text>'
        + '<text x="' + (x0 + s / 2 - 26) + '" y="' + (y0 + s / 2 - 12) + '" text-anchor="end" font-size="16" font-weight="700" fill="var(--hyp)">ฉาก = √2</text>'
        + '</g>';
    }

    document.getElementById('svg-52').innerHTML = svg;
    render52Table();
  }

  document.querySelectorAll('#seg-52-shape .seg-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.shape52 = b.getAttribute('data-shape52');
      render52();
    });
  });
  document.getElementById('slider-52-cut').addEventListener('input', function (e) {
    state.cut52 = parseInt(e.target.value, 10);
    render52();
  });
  document.getElementById('btn-52-toggle-cut').addEventListener('click', function () {
    state.cut52 = state.cut52 >= 50 ? 0 : 100;
    document.getElementById('slider-52-cut').value = state.cut52;
    render52();
  });
  document.getElementById('btn-52-focus30').addEventListener('click', function () {
    state.focus52 = 30;
    render52();
  });
  document.getElementById('btn-52-focus60').addEventListener('click', function () {
    state.focus52 = 60;
    render52();
  });

  document.getElementById('btn-52-hide-all').addEventListener('click', function () {
    ['sin', 'cos', 'tan'].forEach(function (fn) {
      [30, 45, 60].forEach(function (ang) { state.hiddenCells52[fn + '-' + ang] = true; });
    });
    render52Table();
    showToast('ซ่อนทุกช่องในตารางแล้ว คลิกทีละช่องเพื่อเฉลย');
  });
  document.getElementById('btn-52-show-all').addEventListener('click', function () {
    state.hiddenCells52 = {};
    render52Table();
  });
  document.getElementById('btn-52-hide-rand').addEventListener('click', function () {
    var keys = [];
    ['sin', 'cos', 'tan'].forEach(function (fn) {
      [30, 45, 60].forEach(function (ang) { keys.push(fn + '-' + ang); });
    });
    state.hiddenCells52 = {};
    // Deterministic-safe shuffle
    for (var i = keys.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = keys[i]; keys[i] = keys[j]; keys[j] = tmp;
    }
    for (var k = 0; k < 4; k++) state.hiddenCells52[keys[k]] = true;
    render52Table();
    showToast('ซ่อนสุ่ม 4 ช่องสำหรับฝึกจำหน้าชั้นเรียน');
  });

  // Quiz 5.2 Bank (Clean exact answers)

  function renderQuiz52() {
    var q = quiz52Bank[state.q52Idx];
    document.getElementById('q52-counter').textContent = 'ข้อที่ ' + (state.q52Idx + 1) + ' / ' + quiz52Bank.length;
    document.getElementById('q52-tag').textContent = q.tag;
    renderMath(document.getElementById('q52-expr'), q.expr, true);
    document.getElementById('q52-subnote').textContent = 'ใช้ตารางค่ามุม 30°, 45°, 60° (ตอบเป็นค่าแม่นตรง)';
    document.getElementById('q52-prompt').textContent = q.prompt;

    var curtain = document.getElementById('q52-curtain');
    var btnToggle = document.getElementById('btn-q52-toggle');
    if (state.q52Revealed) {
      curtain.classList.add('revealed');
      curtain.innerHTML =
        '<div class="answer-big">' + mathHTML(q.ans) + '</div>'
        + '<div style="font-size:0.95rem;overflow-x:auto;">' + mathHTML(q.steps) + '</div>';
      btnToggle.textContent = 'ซ่อนคำตอบ (Space / R)';
    } else {
      curtain.classList.remove('revealed');
      curtain.innerHTML =
        '<div style="font-size:2rem;margin-bottom:0.35rem;">🔒</div>'
        + '<div style="font-weight:700;color:var(--text-muted);">ซ่อนคำตอบอยู่ — ให้นักเรียนช่วยกันแทนค่าก่อน</div>'
        + '<div style="font-size:0.84rem;color:var(--text-soft);margin-top:0.2rem;">กดปุ่มด้านล่าง หรือกด <kbd>Space</kbd> / <kbd>R</kbd> เพื่อเฉลย</div>';
      btnToggle.textContent = 'เฉลยคำตอบ (Space / R)';
    }
  }

  document.getElementById('btn-q52-toggle').addEventListener('click', function () {
    state.q52Revealed = !state.q52Revealed;
    renderQuiz52();
  });
  document.getElementById('btn-q52-next').addEventListener('click', function () {
    state.q52Idx = (state.q52Idx + 1) % quiz52Bank.length;
    state.q52Revealed = false;
    renderQuiz52();
  });

  // =========================================================
  // TAB 5.3: Applications (Elevation & Depression)
  // =========================================================
  function exactTanTex(deg) {
    if (deg === 30) return '\\frac{\\sqrt{3}}{3}';
    if (deg === 45) return '1';
    if (deg === 60) return '\\sqrt{3}';
    return null;
  }

  function render53() {
    var isElev = state.mode53 === 'elevation';
    var deg = state.angle53;
    var rad = deg * Math.PI / 180;
    var tanVal = Math.tan(rad);
    var exactTex = exactTanTex(deg);

    document.querySelectorAll('#seg-53-mode .seg-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode53') === state.mode53);
    });
    document.getElementById('lbl-53-angle-title').textContent = isElev ? 'มุมเงย (θ)' : 'มุมก้ม (θ)';
    document.getElementById('val-53-angle').textContent = deg + '°';
    document.getElementById('lbl-53-dist-title').textContent = isElev ? 'ระยะห่างจากฐาน (d)' : 'ความสูงประภาคาร (H)';
    document.getElementById('val-53-dist').textContent = state.dist53 + ' ม.';
    document.getElementById('val-53-eye').textContent = state.eye53.toFixed(1) + ' ม.';
    document.getElementById('row-53-elev-opts').style.display = isElev ? 'flex' : 'none';
    document.getElementById('row-53-eye').style.display = isElev ? 'block' : 'none';
    document.getElementById('badge-53-tag').textContent = isElev ? 'มุมเงย (Elevation)' : 'มุมก้ม (Depression)';

    var svg = '';
    var stepsHtml = '';

    if (isElev) {
      var d = state.dist53;
      var eye = state.eye53;
      var yVal = d * tanVal;
      var totalH = yVal + eye;
      var objName = state.obj53 === 'building' ? 'ตึก' : (state.obj53 === 'flagpole' ? 'เสาธง' : 'ต้นไม้');

      // Draw SVG Elevation Scene
      var groundY = 335;
      var obsX = 120;
      var objX = 485;
      var eyePx = eye > 0 ? Math.max(22, eye * 22) : 0;
      var eyeY = groundY - eyePx;
      // Visual height proportional to tan(rad) clamped cleanly
      var visH = Math.max(70, Math.min(235, (objX - obsX) * tanVal * 0.55));
      var topY = eyeY - visH;
      if (topY < 45) topY = 45;

      svg += '<defs>'
        + '<linearGradient id="sky53" x1="0" y1="0" x2="0" y2="1">'
        + '  <stop offset="0%" stop-color="var(--svg-sky-top)"/>'
        + '  <stop offset="100%" stop-color="var(--svg-sky-bot)"/>'
        + '</linearGradient></defs>'
        + '<rect width="640" height="' + groundY + '" fill="url(#sky53)"/>'
        + '<rect y="' + groundY + '" width="640" height="' + (400 - groundY) + '" fill="var(--svg-ground)"/>'
        + '<line x1="0" y1="' + groundY + '" x2="640" y2="' + groundY + '" stroke="var(--svg-ground-line)" stroke-width="3"/>';

      // Target object
      if (state.obj53 === 'building') {
        svg += '<rect x="' + objX + '" y="' + topY + '" width="92" height="' + (groundY - topY) + '" rx="4" fill="var(--svg-building)" stroke="var(--svg-building-stroke)" stroke-width="2"/>';
        for (var wy = topY + 18; wy < groundY - 26; wy += 32) {
          svg += '<rect x="' + (objX + 14) + '" y="' + wy + '" width="18" height="16" rx="2" fill="var(--svg-window)"/>'
            + '<rect x="' + (objX + 42) + '" y="' + wy + '" width="18" height="16" rx="2" fill="var(--svg-window)"/>'
            + '<rect x="' + (objX + 68) + '" y="' + wy + '" width="14" height="16" rx="2" fill="var(--svg-window)"/>';
        }
      } else if (state.obj53 === 'flagpole') {
        svg += '<line x1="' + objX + '" y1="' + topY + '" x2="' + objX + '" y2="' + groundY + '" stroke="var(--svg-building-stroke)" stroke-width="6" stroke-linecap="round"/>'
          + '<rect x="' + (objX - 14) + '" y="' + (groundY - 12) + '" width="28" height="12" rx="2" fill="var(--svg-building-stroke)"/>'
          + '<polygon points="' + objX + ',' + topY + ' ' + (objX + 68) + ',' + (topY + 18) + ' ' + objX + ',' + (topY + 38) + '" fill="var(--opp)" opacity="0.9"/>';
      } else {
        var trunkH = Math.max(40, (groundY - topY) * 0.45);
        svg += '<rect x="' + (objX - 9) + '" y="' + (groundY - trunkH) + '" width="18" height="' + trunkH + '" fill="#92400E"/>'
          + '<ellipse cx="' + objX + '" cy="' + (topY + (groundY - topY - trunkH) * 0.55) + '" rx="52" ry="' + Math.max(38, (groundY - topY - trunkH) * 0.62) + '" fill="#16A34A" opacity="0.88"/>'
          + '<circle cx="' + (objX - 24) + '" cy="' + (topY + 38) + '" r="26" fill="#22C55E" opacity="0.85"/>'
          + '<circle cx="' + (objX + 22) + '" cy="' + (topY + 42) + '" r="24" fill="#15803D" opacity="0.8"/>';
      }

      // Observer stick figure
      if (eye > 0) {
        svg += '<circle cx="' + obsX + '" cy="' + (eyeY - 2) + '" r="8" fill="var(--primary)"/>'
          + '<line x1="' + obsX + '" y1="' + (eyeY + 6) + '" x2="' + obsX + '" y2="' + (groundY - 12) + '" stroke="var(--primary)" stroke-width="3.5" stroke-linecap="round"/>'
          + '<line x1="' + obsX + '" y1="' + (groundY - 12) + '" x2="' + (obsX - 8) + '" y2="' + groundY + '" stroke="var(--primary)" stroke-width="3"/>'
          + '<line x1="' + obsX + '" y1="' + (groundY - 12) + '" x2="' + (obsX + 8) + '" y2="' + groundY + '" stroke="var(--primary)" stroke-width="3"/>';
      } else {
        svg += '<circle cx="' + obsX + '" cy="' + groundY + '" r="6" fill="var(--primary)"/>';
      }

      // Triangle lines: eye-level horizontal, vertical y, line of sight
      var sightAngle = Math.atan2(eyeY - topY, objX - obsX);
      var arcR = 54;
      var aEndX = obsX + arcR * Math.cos(sightAngle);
      var aEndY = eyeY - arcR * Math.sin(sightAngle);

      svg += '<polygon points="' + obsX + ',' + eyeY + ' ' + objX + ',' + eyeY + ' ' + objX + ',' + topY + '" fill="var(--primary-soft)" opacity="0.45"/>'
        + '<line x1="' + obsX + '" y1="' + eyeY + '" x2="' + objX + '" y2="' + eyeY + '" stroke="var(--adj)" stroke-width="2.8" stroke-dasharray="7,5"/>'
        + '<line x1="' + objX + '" y1="' + eyeY + '" x2="' + objX + '" y2="' + topY + '" stroke="var(--opp)" stroke-width="3.5"/>'
        + '<line x1="' + obsX + '" y1="' + eyeY + '" x2="' + objX + '" y2="' + topY + '" stroke="var(--hyp)" stroke-width="3" stroke-linecap="round"/>'
        // Right angle box
        + '<path d="M ' + (objX - 15) + ' ' + eyeY + ' L ' + (objX - 15) + ' ' + (eyeY - 15) + ' L ' + objX + ' ' + (eyeY - 15) + '" fill="none" stroke="var(--text-muted)" stroke-width="2"/>'
        // Angle of elevation arc
        + '<path d="M ' + obsX + ' ' + eyeY + ' L ' + (obsX + arcR) + ' ' + eyeY + ' A ' + arcR + ' ' + arcR + ' 0 0 0 ' + aEndX + ' ' + aEndY + ' Z" fill="var(--angle-soft)" stroke="var(--angle)" stroke-width="2.5"/>'
        + '<text x="' + (obsX + arcR + 18) + '" y="' + (eyeY - 10) + '" font-size="15" font-weight="700" fill="var(--angle)">มุมเงย ' + deg + '°</text>'
        // Dimension labels
        + '<text x="' + ((obsX + objX) / 2) + '" y="' + (groundY + 26) + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--adj)">ระยะห่าง d = ' + d + ' ม.</text>'
        + '<text x="' + (objX - 12) + '" y="' + ((eyeY + topY) / 2 + 5) + '" text-anchor="end" font-size="15" font-weight="700" fill="var(--opp)">y ≈ ' + yVal.toFixed(2) + ' ม.</text>'
        + (eye > 0
          ? '<text x="' + (obsX - 14) + '" y="' + ((eyeY + groundY) / 2 + 5) + '" text-anchor="end" font-size="13.5" font-weight="700" fill="var(--primary)">hตา = ' + eye.toFixed(1) + ' ม.</text>'
          : '')
        + '<g transform="translate(16,16)">'
        + '  <rect width="232" height="32" rx="8" fill="var(--surface)" stroke="var(--border)"/>'
        + '  <text x="116" y="21" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--text)">ความสูง' + objName + 'ทั้งหมด ≈ ' + totalH.toFixed(2) + ' ม.</text>'
        + '</g>';

      // Line-by-line KaTeX equations
      var step2Tex = exactTex
        ? '\\tan ' + deg + '^\\circ = \\frac{y}{' + d + '} \\;\\Longrightarrow\\; ' + exactTex + ' = \\frac{y}{' + d + '}'
        : '\\tan ' + deg + '^\\circ = \\frac{y}{' + d + '} \\;\\Longrightarrow\\; ' + tanVal.toFixed(3) + ' \\approx \\frac{y}{' + d + '}';

      var yExactStr = '';
      if (deg === 30) yExactStr = '\\frac{' + d + '\\sqrt{3}}{3} \\approx ' + yVal.toFixed(2);
      else if (deg === 45) yExactStr = String(d);
      else if (deg === 60) yExactStr = d + '\\sqrt{3} \\approx ' + yVal.toFixed(2);
      else yExactStr = d + ' \\times ' + tanVal.toFixed(3) + ' \\approx ' + yVal.toFixed(2);

      stepsHtml = ''
        + '<div class="eq-step"><span class="eq-step-num">1</span><div class="eq-step-body">'
        + '  <div class="eq-step-title">ตั้งสมการจากอัตราส่วนแทนเจนต์ (ข้าม ÷ ชิด)</div>'
        + '  <div class="eq-step-math">' + mathHTML('\\tan \\theta = \\frac{\\text{ความสูงเหนือระดับสายตา } (y)}{\\text{ระยะห่างแนวนอน } (d)}') + '</div>'
        + '</div></div>'
        + '<div class="eq-step"><span class="eq-step-num">2</span><div class="eq-step-body">'
        + '  <div class="eq-step-title">แทนค่ามุมเงย ' + deg + '° และระยะห่าง ' + d + ' เมตร</div>'
        + '  <div class="eq-step-math">' + mathHTML(step2Tex) + '</div>'
        + '</div></div>'
        + '<div class="eq-step"><span class="eq-step-num">3</span><div class="eq-step-body">'
        + '  <div class="eq-step-title">แก้สมการหาความสูงเหนือระดับสายตา (y)</div>'
        + '  <div class="eq-step-math">' + mathHTML('y = ' + yExactStr + ' \\text{ เมตร}') + '</div>'
        + '</div></div>'
        + '<div class="eq-step"><span class="eq-step-num">4</span><div class="eq-step-body">'
        + '  <div class="eq-step-title">บวกความสูงระดับสายตา เพื่อหาความสูง' + objName + 'ทั้งหมด</div>'
        + '  <div class="eq-step-math">' + mathHTML('H = y + h_{\\text{ตา}} \\approx ' + yVal.toFixed(2) + ' + ' + eye.toFixed(1) + ' = ' + totalH.toFixed(2) + ' \\text{ เมตร}') + '</div>'
        + '</div></div>';

      document.getElementById('note-53-live').innerHTML =
        '<span class="callout-icon">👀</span><div><strong>จุดที่นักเรียนมักลืม:</strong> เมื่อวัดมุมเงยจากระดับสายตา ค่า ' + mathHTML('y') + ' ที่คำนวณได้คือความสูง<em>เหนือเส้นระดับสายตา</em> ต้องบวก ' + mathHTML('h_{\\text{ตา}}') + ' เข้าไปด้วยจึงจะได้ความสูงจริงของ' + objName + '</div>';
    } else {
      // Angle of Depression: Lighthouse looking down at Boat
      var H = state.dist53;
      var distBoat = H / tanVal;

      var seaY = 330;
      var lhX = 115;
      var topLhY = 92;
      var boatX = Math.max(255, Math.min(555, lhX + (seaY - topLhY) / tanVal * 0.62));

      svg += '<defs>'
        + '<linearGradient id="sky53d" x1="0" y1="0" x2="0" y2="1">'
        + '  <stop offset="0%" stop-color="var(--svg-sky-top)"/>'
        + '  <stop offset="100%" stop-color="var(--svg-sky-bot)"/>'
        + '</linearGradient></defs>'
        + '<rect width="640" height="' + seaY + '" fill="url(#sky53d)"/>'
        + '<rect y="' + seaY + '" width="640" height="' + (400 - seaY) + '" fill="var(--svg-sea)"/>'
        + '<line x1="0" y1="' + seaY + '" x2="640" y2="' + seaY + '" stroke="var(--svg-sea-line)" stroke-width="3"/>'
        // Cliff & Lighthouse
        + '<polygon points="0,330 148,330 132,270 0,270" fill="var(--svg-building-stroke)" opacity="0.55"/>'
        + '<polygon points="82,270 116,270 110,115 88,115" fill="var(--surface)" stroke="var(--svg-building-stroke)" stroke-width="2.5"/>'
        + '<rect x="88" y="155" width="22" height="26" fill="var(--opp)" opacity="0.85"/>'
        + '<rect x="85" y="212" width="28" height="26" fill="var(--opp)" opacity="0.85"/>'
        + '<rect x="82" y="92" width="34" height="23" rx="3" fill="var(--angle)" opacity="0.85"/>'
        + '<polygon points="78,92 120,92 99,70" fill="var(--opp)"/>'
        // Boat
        + '<g transform="translate(' + boatX + ',' + seaY + ')">'
        + '  <polygon points="-28,-2 28,-2 20,10 -20,10" fill="var(--primary)"/>'
        + '  <polygon points="0,-32 0,-4 22,-4" fill="var(--surface)" stroke="var(--primary)" stroke-width="2"/>'
        + '  <line x1="0" y1="-34" x2="0" y2="-2" stroke="var(--text)" stroke-width="2.5"/>'
        + '</g>';

      // Horizontal eye-level line at top of lighthouse (parallel to sea)
      var sightAng = Math.atan2(seaY - topLhY, boatX - lhX);
      var rArc = 58;
      var topArcX = lhX + rArc * Math.cos(sightAng);
      var topArcY = topLhY + rArc * Math.sin(sightAng);
      var botArcX = boatX - rArc * Math.cos(sightAng);
      var botArcY = seaY - rArc * Math.sin(sightAng);

      svg += '<polygon points="' + lhX + ',' + topLhY + ' ' + lhX + ',' + seaY + ' ' + boatX + ',' + seaY + '" fill="var(--primary-soft)" opacity="0.4"/>'
        // Top horizontal eye line (parallel)
        + '<line x1="' + lhX + '" y1="' + topLhY + '" x2="585" y2="' + topLhY + '" stroke="var(--angle)" stroke-width="2.5" stroke-dasharray="8,5"/>'
        + '<text x="580" y="' + (topLhY - 8) + '" text-anchor="end" font-size="13" font-weight="700" fill="var(--angle)">เส้นระดับสายตาแนวนอน (ขนานกับผิวน้ำ)</text>'
        // Triangle legs & line of sight
        + '<line x1="' + lhX + '" y1="' + topLhY + '" x2="' + lhX + '" y2="' + seaY + '" stroke="var(--opp)" stroke-width="3.5"/>'
        + '<line x1="' + lhX + '" y1="' + seaY + '" x2="' + boatX + '" y2="' + seaY + '" stroke="var(--adj)" stroke-width="3.5"/>'
        + '<line x1="' + lhX + '" y1="' + topLhY + '" x2="' + boatX + '" y2="' + seaY + '" stroke="var(--hyp)" stroke-width="3" stroke-linecap="round"/>'
        // Right angle box
        + '<path d="M ' + (lhX + 16) + ' ' + seaY + ' L ' + (lhX + 16) + ' ' + (seaY - 16) + ' L ' + lhX + ' ' + (seaY - 16) + '" fill="none" stroke="var(--text-muted)" stroke-width="2"/>'
        // Top angle of depression arc
        + '<path d="M ' + lhX + ' ' + topLhY + ' L ' + (lhX + rArc) + ' ' + topLhY + ' A ' + rArc + ' ' + rArc + ' 0 0 1 ' + topArcX + ' ' + topArcY + ' Z" fill="var(--angle-soft)" stroke="var(--angle)" stroke-width="2.5"/>'
        + '<text x="' + (lhX + rArc + 14) + '" y="' + (topLhY + 24) + '" font-size="14.5" font-weight="700" fill="var(--angle)">มุมก้ม ' + deg + '°</text>'
        // Alternate interior angle arc at boat
        + '<path d="M ' + boatX + ' ' + seaY + ' L ' + (boatX - rArc) + ' ' + seaY + ' A ' + rArc + ' ' + rArc + ' 0 0 1 ' + botArcX + ' ' + botArcY + ' Z" fill="var(--angle-soft)" stroke="var(--angle)" stroke-width="2.5"/>'
        + '<text x="' + (boatX - rArc - 10) + '" y="' + (seaY - 12) + '" text-anchor="end" font-size="14.5" font-weight="700" fill="var(--angle)">มุมแย้ง = ' + deg + '°</text>'
        // Labels
        + '<text x="' + (lhX + 12) + '" y="' + ((topLhY + seaY) / 2 + 5) + '" font-size="15" font-weight="700" fill="var(--opp)">H = ' + H + ' ม.</text>'
        + '<text x="' + ((lhX + boatX) / 2) + '" y="' + (seaY + 28) + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--adj)">ระยะห่างเรือ d ≈ ' + distBoat.toFixed(2) + ' ม.</text>'
        + '<g transform="translate(16,16)">'
        + '  <rect width="235" height="32" rx="8" fill="var(--surface)" stroke="var(--border)"/>'
        + '  <text x="117" y="21" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--text)">เรืออยู่ห่างประภาคาร ≈ ' + distBoat.toFixed(2) + ' ม.</text>'
        + '</g>';

      var step2dTex = exactTex
        ? '\\tan ' + deg + '^\\circ = \\frac{' + H + '}{d} \\;\\Longrightarrow\\; ' + exactTex + ' = \\frac{' + H + '}{d}'
        : '\\tan ' + deg + '^\\circ = \\frac{' + H + '}{d} \\;\\Longrightarrow\\; ' + tanVal.toFixed(3) + ' \\approx \\frac{' + H + '}{d}';

      var dExactStr = '';
      if (deg === 30) dExactStr = H + '\\sqrt{3} \\approx ' + distBoat.toFixed(2);
      else if (deg === 45) dExactStr = String(H);
      else if (deg === 60) dExactStr = '\\frac{' + H + '\\sqrt{3}}{3} \\approx ' + distBoat.toFixed(2);
      else dExactStr = '\\frac{' + H + '}{' + tanVal.toFixed(3) + '} \\approx ' + distBoat.toFixed(2);

      stepsHtml = ''
        + '<div class="eq-step"><span class="eq-step-num">1</span><div class="eq-step-body">'
        + '  <div class="eq-step-title">ใช้สมบัติเส้นขนานย้ายมุมก้มลงมาเป็นมุมแย้งในสามเหลี่ยม</div>'
        + '  <div class="eq-step-math">' + mathHTML('\\text{มุมที่เรือ} = \\text{มุมก้ม} = ' + deg + '^\\circ') + '</div>'
        + '</div></div>'
        + '<div class="eq-step"><span class="eq-step-num">2</span><div class="eq-step-body">'
        + '  <div class="eq-step-title">ตั้งสมการแทนเจนต์ (ความสูงประภาคาร ÷ ระยะห่างเรือ)</div>'
        + '  <div class="eq-step-math">' + mathHTML(step2dTex) + '</div>'
        + '</div></div>'
        + '<div class="eq-step"><span class="eq-step-num">3</span><div class="eq-step-body">'
        + '  <div class="eq-step-title">ย้ายข้างแก้สมการหาระยะห่างเรือ (d)</div>'
        + '  <div class="eq-step-math">' + mathHTML('d = \\frac{' + H + '}{\\tan ' + deg + '^\\circ} = ' + dExactStr + ' \\text{ เมตร}') + '</div>'
        + '</div></div>';

      document.getElementById('note-53-live').innerHTML =
        '<span class="callout-icon">⚓</span><div><strong>หลักการสำคัญของมุมก้ม:</strong> เส้นระดับสายตาด้านบนขนานกับผิวน้ำด้านล่างเสมอ ทำให้ <strong>มุมก้ม = มุมแย้ง</strong> ที่ตำแหน่งเรือ จึงสามารถนำมุม ' + deg + '° ไปใช้ในรูปสามเหลี่ยมมุมฉากได้ทันที</div>';
    }

    document.getElementById('svg-53').innerHTML = svg;
    document.getElementById('steps-53-live').innerHTML = stepsHtml;
  }

  document.querySelectorAll('#seg-53-mode .seg-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.mode53 = b.getAttribute('data-mode53');
      render53();
    });
  });
  document.getElementById('slider-53-angle').addEventListener('input', function (e) {
    state.angle53 = parseInt(e.target.value, 10);
    document.querySelectorAll('#chips-53-angle .chip').forEach(function (c) {
      c.classList.toggle('active', parseInt(c.getAttribute('data-angle53'), 10) === state.angle53);
    });
    render53();
  });
  document.querySelectorAll('#chips-53-angle .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      state.angle53 = parseInt(c.getAttribute('data-angle53'), 10);
      document.getElementById('slider-53-angle').value = state.angle53;
      document.querySelectorAll('#chips-53-angle .chip').forEach(function (x) { x.classList.remove('active'); });
      c.classList.add('active');
      render53();
    });
  });
  document.getElementById('slider-53-dist').addEventListener('input', function (e) {
    state.dist53 = parseInt(e.target.value, 10);
    render53();
  });
  document.getElementById('slider-53-eye').addEventListener('input', function (e) {
    state.eye53 = parseFloat(e.target.value);
    render53();
  });
  document.querySelectorAll('#row-53-elev-opts .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      state.obj53 = c.getAttribute('data-obj53');
      document.querySelectorAll('#row-53-elev-opts .chip').forEach(function (x) { x.classList.remove('active'); });
      c.classList.add('active');
      render53();
    });
  });

  // Quiz 5.3 Bank (Word problems with clean numbers)

  function renderQuiz53() {
    var q = quiz53Bank[state.q53Idx];
    document.getElementById('q53-counter').textContent = 'ข้อที่ ' + (state.q53Idx + 1) + ' / ' + quiz53Bank.length;
    document.getElementById('q53-prompt').textContent = q.prompt;

    var svg = '<rect width="500" height="340" fill="var(--svg-bg)"/>';
    if (q.type === 'elev') {
      svg += '<line x1="30" y1="285" x2="470" y2="285" stroke="var(--svg-ground-line)" stroke-width="3"/>'
        + '<polygon points="90,245 385,245 385,75" fill="var(--primary-soft)" opacity="0.5"/>'
        + '<line x1="90" y1="245" x2="385" y2="245" stroke="var(--adj)" stroke-width="2.5" stroke-dasharray="6,4"/>'
        + '<line x1="385" y1="245" x2="385" y2="75" stroke="var(--opp)" stroke-width="4"/>'
        + '<line x1="385" y1="245" x2="385" y2="285" stroke="var(--border-strong)" stroke-width="4"/>'
        + '<line x1="90" y1="245" x2="385" y2="75" stroke="var(--hyp)" stroke-width="3"/>'
        + '<text x="155" y="233" font-size="16" font-weight="700" fill="var(--angle)">' + q.angle + '°</text>'
        + '<text x="238" y="312" text-anchor="middle" font-size="16" font-weight="700" fill="var(--adj)">' + q.distLabel + '</text>'
        + '<text x="400" y="165" font-size="17" font-weight="700" fill="var(--opp)">y = ?</text>'
        + (q.eyeLabel !== '0 ม.' ? '<text x="76" y="270" text-anchor="end" font-size="14" font-weight="700" fill="var(--primary)">' + q.eyeLabel + '</text>' : '');
    } else {
      svg += '<line x1="30" y1="285" x2="470" y2="285" stroke="var(--svg-sea-line)" stroke-width="3"/>'
        + '<polygon points="105,85 105,285 405,285" fill="var(--primary-soft)" opacity="0.5"/>'
        + '<line x1="105" y1="85" x2="445" y2="85" stroke="var(--angle)" stroke-width="2.5" stroke-dasharray="6,4"/>'
        + '<line x1="105" y1="85" x2="105" y2="285" stroke="var(--opp)" stroke-width="4"/>'
        + '<line x1="105" y1="285" x2="405" y2="285" stroke="var(--adj)" stroke-width="3.5"/>'
        + '<line x1="105" y1="85" x2="405" y2="285" stroke="var(--hyp)" stroke-width="3"/>'
        + '<text x="180" y="108" font-size="15" font-weight="700" fill="var(--angle)">มุมก้ม ' + q.angle + '°</text>'
        + '<text x="330" y="272" text-anchor="end" font-size="15" font-weight="700" fill="var(--angle)">มุมแย้ง ' + q.angle + '°</text>'
        + '<text x="90" y="190" text-anchor="end" font-size="16" font-weight="700" fill="var(--opp)">' + q.hLabel + '</text>'
        + '<text x="255" y="312" text-anchor="middle" font-size="17" font-weight="700" fill="var(--adj)">d = ?</text>';
    }
    document.getElementById('svg-53-quiz').innerHTML = svg;

    var curtain = document.getElementById('q53-curtain');
    var btnToggle = document.getElementById('btn-q53-toggle');
    if (state.q53Revealed) {
      curtain.classList.add('revealed');
      curtain.innerHTML =
        '<div class="answer-big">' + mathHTML(q.ans) + '</div>'
        + '<div style="font-size:0.93rem;overflow-x:auto;">' + mathHTML(q.steps) + '</div>';
      btnToggle.textContent = 'ซ่อนคำตอบ (Space / R)';
    } else {
      curtain.classList.remove('revealed');
      curtain.innerHTML =
        '<div style="font-size:2rem;margin-bottom:0.35rem;">🔒</div>'
        + '<div style="font-weight:700;color:var(--text-muted);">ซ่อนคำตอบอยู่ — ให้นักเรียนช่วยกันตั้งสมการก่อน</div>'
        + '<div style="font-size:0.84rem;color:var(--text-soft);margin-top:0.2rem;">กดปุ่มด้านล่าง หรือกด <kbd>Space</kbd> / <kbd>R</kbd> เพื่อเฉลย</div>';
      btnToggle.textContent = 'เฉลยคำตอบ (Space / R)';
    }
  }

  document.getElementById('btn-q53-toggle').addEventListener('click', function () {
    state.q53Revealed = !state.q53Revealed;
    renderQuiz53();
  });
  document.getElementById('btn-q53-next').addEventListener('click', function () {
    state.q53Idx = (state.q53Idx + 1) % quiz53Bank.length;
    state.q53Revealed = false;
    renderQuiz53();
  });

  // =========================================================
  // Phase 3 Step-by-Step Reveal Controls (All 3 Tabs)
  // =========================================================
  function bindSummaryStepper(tabKey) {
    var stateKey = 's' + tabKey + 'Unlocked';
    var container = document.getElementById('steps-' + tabKey);
    function syncSteps() {
      var steps = container.querySelectorAll('.eq-step');
      for (var i = 0; i < steps.length; i++) {
        steps[i].classList.toggle('step-locked', i >= state[stateKey]);
      }
    }
    document.getElementById('btn-s' + tabKey + '-step').addEventListener('click', function () {
      var total = container.querySelectorAll('.eq-step').length;
      if (state[stateKey] < total) state[stateKey]++;
      syncSteps();
    });
    document.getElementById('btn-s' + tabKey + '-all').addEventListener('click', function () {
      state[stateKey] = container.querySelectorAll('.eq-step').length;
      syncSteps();
    });
    document.getElementById('btn-s' + tabKey + '-reset').addEventListener('click', function () {
      state[stateKey] = 1;
      syncSteps();
    });
    syncSteps();
  }
  bindSummaryStepper('51');
  bindSummaryStepper('52');
  bindSummaryStepper('53');

  // =========================================================
  // Keyboard Shortcut: Space / R to Reveal/Hide in Phase 2
  // =========================================================
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (state.phase !== 'quiz') return;

    if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      if (state.tab === '51') { state.q51Revealed = !state.q51Revealed; renderQuiz51(); }
      if (state.tab === '52') { state.q52Revealed = !state.q52Revealed; renderQuiz52(); }
      if (state.tab === '53') { state.q53Revealed = !state.q53Revealed; renderQuiz53(); }
    }
  });

  // =========================================================
  // Pen Annotation Overlay (Pointer Events + Touch Support)
  // =========================================================
  var penCanvas = document.getElementById('pen-canvas');
  var penCtx = penCanvas.getContext('2d');
  var penDock = document.getElementById('pen-dock');
  var btnPen = document.getElementById('btn-pen');
  var penActive = false;
  var penDrawing = false;
  var penColor = '#E11D48';
  var penWidthIdx = 1;
  var penWidths = [2.5, 4.5, 8];
  var penWidthLabels = ['เล็ก', 'กลาง', 'ใหญ่'];
  var strokes = [];
  var currentStroke = null;

  function resizePenCanvas() {
    var dpr = window.devicePixelRatio || 1;
    penCanvas.width = Math.floor(window.innerWidth * dpr);
    penCanvas.height = Math.floor(window.innerHeight * dpr);
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawStrokes();
  }

  function redrawStrokes() {
    penCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    for (var i = 0; i < strokes.length; i++) {
      var s = strokes[i];
      if (s.pts.length < 2) continue;
      penCtx.beginPath();
      penCtx.strokeStyle = s.color;
      penCtx.lineWidth = s.width;
      penCtx.moveTo(s.pts[0].x, s.pts[0].y);
      for (var j = 1; j < s.pts.length; j++) {
        penCtx.lineTo(s.pts[j].x, s.pts[j].y);
      }
      penCtx.stroke();
    }
  }

  function setPenMode(on) {
    penActive = on;
    penCanvas.classList.toggle('drawing', on);
    penDock.classList.toggle('visible', on);
    btnPen.classList.toggle('active', on);
    if (on) showToast('เปิดโหมดปากกาแล้ว — เขียนทับหน้าจอด้วยเมาส์หรือนิ้วได้เลย');
  }

  btnPen.addEventListener('click', function () {
    setPenMode(!penActive);
  });
  document.getElementById('btn-pen-close').addEventListener('click', function () {
    setPenMode(false);
  });
  document.getElementById('btn-pen-size').addEventListener('click', function () {
    penWidthIdx = (penWidthIdx + 1) % penWidths.length;
    document.getElementById('btn-pen-size').textContent = 'เส้น: ' + penWidthLabels[penWidthIdx];
  });
  document.getElementById('btn-pen-undo').addEventListener('click', function () {
    strokes.pop();
    redrawStrokes();
  });
  document.getElementById('btn-pen-clear').addEventListener('click', function () {
    strokes = [];
    redrawStrokes();
  });
  document.querySelectorAll('.ink-swatch').forEach(function (sw) {
    sw.addEventListener('click', function () {
      penColor = sw.getAttribute('data-ink');
      document.querySelectorAll('.ink-swatch').forEach(function (x) { x.classList.remove('active'); });
      sw.classList.add('active');
    });
  });

  penCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    penDrawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    currentStroke = { color: penColor, width: penWidths[penWidthIdx], pts: [{ x: e.clientX, y: e.clientY }] };
    strokes.push(currentStroke);
  });
  penCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !penDrawing || !currentStroke) return;
    var pt = { x: e.clientX, y: e.clientY };
    var prev = currentStroke.pts[currentStroke.pts.length - 1];
    currentStroke.pts.push(pt);
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    penCtx.strokeStyle = currentStroke.color;
    penCtx.lineWidth = currentStroke.width;
    penCtx.beginPath();
    penCtx.moveTo(prev.x, prev.y);
    penCtx.lineTo(pt.x, pt.y);
    penCtx.stroke();
  });
  function endPenStroke() {
    penDrawing = false;
    currentStroke = null;
  }
  penCanvas.addEventListener('pointerup', endPenStroke);
  penCanvas.addEventListener('pointercancel', endPenStroke);
  window.addEventListener('resize', resizePenCanvas);

  // =========================================================
  // Init
  // =========================================================
  function initApp() {
    applyTheme(state.theme);
    applyFontScale(state.fontScale);
    resizePenCanvas();
    renderAllStaticMath();
    updateNavUI();
    render51();
    renderQuiz51();
    render52();
    renderQuiz52();
    render53();
    renderQuiz53();
    window.KruChapterReady = true;
  }

  if (document.readyState === 'complete') {
    initApp();
  } else {
    window.addEventListener('load', initApp);
  }
})();
