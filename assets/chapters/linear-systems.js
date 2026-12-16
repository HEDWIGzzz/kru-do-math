(function () {
  'use strict';

  // ---------- Safe Storage Helper ----------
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
      window.localStorage.setItem(key, String(val));
    } catch (e) {
      // Ignore storage restrictions
    }
  }

  // ---------- Toast Notification (No alert/confirm/prompt) ----------
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2400);
  }

  // ---------- Math Formatting & KaTeX Helpers ----------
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

  function lcm(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    if (a === 0 || b === 0) return 0;
    return (a * b) / gcd(a, b);
  }

  function fracTex(num, den) {
    if (den === 0) return '\\text{ไม่นิยาม}';
    if (num === 0) return '0';
    const sign = (num < 0) !== (den < 0) ? '-' : '';
    const n = Math.abs(Math.round(num));
    const d = Math.abs(Math.round(den));
    const g = gcd(n, d);
    const rn = n / g;
    const rd = d / g;
    if (rd === 1) return sign + rn;
    return sign + '\\frac{' + rn + '}{' + rd + '}';
  }

  function numTex(val) {
    if (Math.abs(val - Math.round(val)) < 1e-9) {
      return String(Math.round(val));
    }
    return val.toFixed(2).replace(/\.?0+$/, '');
  }

  function eqTex(a, b, c) {
    const parts = [];
    if (a !== 0) {
      if (a === 1) parts.push('x');
      else if (a === -1) parts.push('-x');
      else parts.push(a + 'x');
    }
    if (b !== 0) {
      if (parts.length === 0) {
        if (b === 1) parts.push('y');
        else if (b === -1) parts.push('-y');
        else parts.push(b + 'y');
      } else {
        if (b === 1) parts.push('+ y');
        else if (b === -1) parts.push('- y');
        else if (b > 0) parts.push('+ ' + b + 'y');
        else parts.push('- ' + Math.abs(b) + 'y');
      }
    }
    if (parts.length === 0) parts.push('0');
    return parts.join(' ') + ' = ' + c;
  }

  function fallbackMathText(tex) {
    return tex
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\Rightarrow/g, '⇒')
      .replace(/\\times/g, '×')
      .replace(/\\left\(/g, '(')
      .replace(/\\right\)/g, ')')
      .replace(/\\quad/g, '  ')
      .replace(/\\;|\\,/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function renderMath(tex, displayMode) {
    if (window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(tex, {
          throwOnError: false,
          displayMode: Boolean(displayMode)
        });
      } catch (e) {
        return '<span style="font-weight:600;">' + fallbackMathText(tex) + '</span>';
      }
    }
    const tag = displayMode ? 'div' : 'span';
    const style = displayMode ? ' style="font-weight:600; margin:0.2rem 0;"' : ' style="font-weight:600;"';
    return '<' + tag + style + '>' + fallbackMathText(tex) + '</' + tag + '>';
  }

  function solveSystem(sys) {
    const a1 = sys.a1, b1 = sys.b1, c1 = sys.c1;
    const a2 = sys.a2, b2 = sys.b2, c2 = sys.c2;
    if ((a1 === 0 && b1 === 0) || (a2 === 0 && b2 === 0)) {
      return { type: 'invalid', D: 0, Dx: 0, Dy: 0 };
    }
    const D = a1 * b2 - a2 * b1;
    const Dx = c1 * b2 - c2 * b1;
    const Dy = a1 * c2 - a2 * c1;
    if (D !== 0) {
      return {
        type: 'unique',
        D: D,
        Dx: Dx,
        Dy: Dy,
        x: Dx / D,
        y: Dy / D,
        xTex: fracTex(Dx, D),
        yTex: fracTex(Dy, D)
      };
    }
    if (Dx === 0 && Dy === 0) {
      return { type: 'coincident', D: 0, Dx: 0, Dy: 0 };
    }
    return { type: 'parallel', D: 0, Dx: Dx, Dy: Dy };
  }

  // ---------- App State ----------
  const state = {
    activeTab: 1,       // 1, 2, 3
    rhythm: 1,          // 1: สำรวจกราฟ, 2: ทายคำตอบ, 3: สรุปวิธีทำทีละขั้น
    revealed: true,
    fontScale: Number(safeGet('krudo_font_scale', '1')) || 1,
    theme: safeGet('kru-do-math:theme', 'light'),
    // Tab 1.1 system
    tab1: { a1: 1, b1: 1, c1: 5, a2: 2, b2: -1, c2: 1 },
    // Tab 1.2 system & method
    tab2Preset: 0,
    tab2Method: 'sub',  // 'sub' or 'elim'
    tab2Step: 4,
    tab2: { a1: 1, b1: 1, c1: 7, a2: 2, b2: -1, c2: 2 },
    // Tab 1.3 word problem
    tab3Story: 0,
    tab3Step: 4,
    tab3Data: null,
    // Graph viewport
    view: { cx: 0, cy: 0, range: 9 },
    hoverWorld: null
  };

  const {tab2Presets, buildStory} = lessonData();

  state.tab3Data = buildStory(0, false);

  function getCurrentSystem() {
    if (state.activeTab === 1) return state.tab1;
    if (state.activeTab === 2) return state.tab2;
    return state.tab3Data.sys;
  }

  // ---------- Auto-Fit Graph Viewport ----------
  function fitGraphToSystem() {
    const sys = getCurrentSystem();
    const sol = solveSystem(sys);
    if (sol.type === 'unique') {
      const maxCoord = Math.max(Math.abs(sol.x), Math.abs(sol.y));
      if (state.activeTab === 3) {
        state.view.cx = sol.x * 0.55;
        state.view.cy = sol.y * 0.55;
        state.view.range = Math.max(10, Math.ceil(maxCoord * 0.85) + 3);
      } else {
        state.view.cx = Math.abs(sol.x) > 5 ? sol.x * 0.5 : 0;
        state.view.cy = Math.abs(sol.y) > 5 ? sol.y * 0.5 : 0;
        state.view.range = Math.max(8, Math.ceil(maxCoord) + 4);
      }
    } else {
      state.view.cx = 0;
      state.view.cy = 0;
      state.view.range = 9;
    }
  }

  // ---------- Graph Canvas Rendering ----------
  const graphCanvas = document.getElementById('graphCanvas');
  const gCtx = graphCanvas.getContext('2d');

  function resizeGraphCanvas() {
    const rect = graphCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    graphCanvas.width = Math.max(300, Math.floor(rect.width * dpr));
    graphCanvas.height = Math.max(240, Math.floor(rect.height * dpr));
    drawGraph();
  }

  function worldToScreen(wx, wy, w, h) {
    const scale = Math.min(w, h) / (2 * state.view.range);
    return {
      sx: w / 2 + (wx - state.view.cx) * scale,
      sy: h / 2 - (wy - state.view.cy) * scale,
      scale: scale
    };
  }

  function screenToWorld(sx, sy, w, h) {
    const scale = Math.min(w, h) / (2 * state.view.range);
    return {
      wx: state.view.cx + (sx - w / 2) / scale,
      wy: state.view.cy - (sy - h / 2) / scale
    };
  }

  function drawLineEquation(a, b, c, color, lineWidth, dashed, w, h, labelText) {
    if (a === 0 && b === 0) return;
    const tl = screenToWorld(0, 0, w, h);
    const br = screenToWorld(w, h, w, h);
    const minX = tl.wx - 2;
    const maxX = br.wx + 2;
    const minY = br.wy - 2;
    const maxY = tl.wy + 2;

    let p1, p2;
    if (Math.abs(b) >= Math.abs(a)) {
      p1 = worldToScreen(minX, (c - a * minX) / b, w, h);
      p2 = worldToScreen(maxX, (c - a * maxX) / b, w, h);
    } else {
      p1 = worldToScreen((c - b * minY) / a, minY, w, h);
      p2 = worldToScreen((c - b * maxY) / a, maxY, w, h);
    }

    gCtx.save();
    gCtx.strokeStyle = color;
    gCtx.lineWidth = lineWidth;
    gCtx.lineCap = 'round';
    if (dashed) gCtx.setLineDash([10, 7]);
    gCtx.beginPath();
    gCtx.moveTo(p1.sx, p1.sy);
    gCtx.lineTo(p2.sx, p2.sy);
    gCtx.stroke();
    gCtx.restore();

    // Draw equation tag near visible edge
    if (labelText) {
      gCtx.save();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      gCtx.font = '700 ' + Math.round(12 * dpr) + 'px "Noto Sans Thai", KruThai, sans-serif';
      const midX = (p1.sx + p2.sx) * 0.5;
      const midY = (p1.sy + p2.sy) * 0.5;
      const lx = Math.max(24 * dpr, Math.min(w - 50 * dpr, midX + 12 * dpr));
      const ly = Math.max(30 * dpr, Math.min(h - 24 * dpr, midY - 10 * dpr));
      gCtx.fillStyle = color;
      gCtx.fillText(labelText, lx, ly);
      gCtx.restore();
    }
  }

  function drawGraph() {
    const w = graphCanvas.width;
    const h = graphCanvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const isDark = state.theme === 'dark';

    gCtx.clearRect(0, 0, w, h);
    gCtx.fillStyle = isDark ? '#0B1220' : '#F8FAFC';
    gCtx.fillRect(0, 0, w, h);

    const tl = screenToWorld(0, 0, w, h);
    const br = screenToWorld(w, h, w, h);
    const span = br.wx - tl.wx;
    let step = 1;
    if (span > 22) step = 2;
    if (span > 44) step = 5;
    if (span > 100) step = 10;

    // Grid lines
    gCtx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
    gCtx.lineWidth = 1 * dpr;

    const startX = Math.floor(tl.wx / step) * step;
    const endX = Math.ceil(br.wx / step) * step;
    for (let gx = startX; gx <= endX; gx += step) {
      const pt = worldToScreen(gx, 0, w, h);
      gCtx.beginPath();
      gCtx.moveTo(pt.sx, 0);
      gCtx.lineTo(pt.sx, h);
      gCtx.stroke();
    }

    const startY = Math.floor(br.wy / step) * step;
    const endY = Math.ceil(tl.wy / step) * step;
    for (let gy = startY; gy <= endY; gy += step) {
      const pt = worldToScreen(0, gy, w, h);
      gCtx.beginPath();
      gCtx.moveTo(0, pt.sy);
      gCtx.lineTo(w, pt.sy);
      gCtx.stroke();
    }

    // Axes
    const origin = worldToScreen(0, 0, w, h);
    gCtx.strokeStyle = isDark ? '#94A3B8' : '#334155';
    gCtx.lineWidth = 1.8 * dpr;

    if (origin.sy >= 0 && origin.sy <= h) {
      gCtx.beginPath();
      gCtx.moveTo(0, origin.sy);
      gCtx.lineTo(w, origin.sy);
      gCtx.stroke();
    }
    if (origin.sx >= 0 && origin.sx <= w) {
      gCtx.beginPath();
      gCtx.moveTo(origin.sx, 0);
      gCtx.lineTo(origin.sx, h);
      gCtx.stroke();
    }

    // Tick labels
    gCtx.fillStyle = isDark ? '#CBD5E1' : '#475569';
    gCtx.font = '600 ' + Math.round(11 * dpr) + 'px "Noto Sans Thai", KruThai, sans-serif';
    gCtx.textAlign = 'center';
    gCtx.textBaseline = 'top';
    const axisYClamped = Math.max(8 * dpr, Math.min(h - 22 * dpr, origin.sy + 5 * dpr));
    for (let gx = startX; gx <= endX; gx += step) {
      if (gx === 0) continue;
      const pt = worldToScreen(gx, 0, w, h);
      if (pt.sx > 16 * dpr && pt.sx < w - 16 * dpr) {
        gCtx.fillText(String(gx), pt.sx, axisYClamped);
      }
    }

    gCtx.textAlign = 'right';
    gCtx.textBaseline = 'middle';
    const axisXClamped = Math.max(24 * dpr, Math.min(w - 8 * dpr, origin.sx - 6 * dpr));
    for (let gy = startY; gy <= endY; gy += step) {
      if (gy === 0) continue;
      const pt = worldToScreen(0, gy, w, h);
      if (pt.sy > 16 * dpr && pt.sy < h - 16 * dpr) {
        gCtx.fillText(String(gy), axisXClamped, pt.sy);
      }
    }

    // Axis names X, Y
    gCtx.font = '700 ' + Math.round(13 * dpr) + 'px "Noto Sans Thai", KruThai, sans-serif';
    gCtx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    if (origin.sy >= 12 * dpr && origin.sy <= h - 12 * dpr) {
      gCtx.textAlign = 'right';
      gCtx.fillText('X', w - 10 * dpr, origin.sy - 12 * dpr);
    }
    if (origin.sx >= 12 * dpr && origin.sx <= w - 12 * dpr) {
      gCtx.textAlign = 'left';
      gCtx.fillText('Y', origin.sx + 10 * dpr, 16 * dpr);
    }

    // Draw Equations
    const sys = getCurrentSystem();
    const sol = solveSystem(sys);
    const col1 = isDark ? '#60A5FA' : '#2563EB';
    const col2 = isDark ? '#FB923C' : '#EA580C';

    drawLineEquation(sys.a1, sys.b1, sys.c1, col1, 3.2 * dpr, false, w, h, '(1)');
    drawLineEquation(sys.a2, sys.b2, sys.c2, col2, 3.2 * dpr, sol.type === 'coincident', w, h, '(2)');

    // Draw Intersection Point if unique and revealed
    if (sol.type === 'unique' && state.revealed) {
      const pt = worldToScreen(sol.x, sol.y, w, h);
      // Dashed guide lines to axes
      gCtx.save();
      gCtx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.5)' : 'rgba(5, 150, 105, 0.45)';
      gCtx.lineWidth = 1.4 * dpr;
      gCtx.setLineDash([5 * dpr, 4 * dpr]);
      gCtx.beginPath();
      gCtx.moveTo(pt.sx, pt.sy);
      gCtx.lineTo(pt.sx, origin.sy);
      gCtx.moveTo(pt.sx, pt.sy);
      gCtx.lineTo(origin.sx, pt.sy);
      gCtx.stroke();
      gCtx.restore();

      // Glowing marker
      gCtx.save();
      gCtx.beginPath();
      gCtx.arc(pt.sx, pt.sy, 11 * dpr, 0, Math.PI * 2);
      gCtx.fillStyle = isDark ? 'rgba(52, 211, 153, 0.25)' : 'rgba(5, 150, 105, 0.2)';
      gCtx.fill();

      gCtx.beginPath();
      gCtx.arc(pt.sx, pt.sy, 6 * dpr, 0, Math.PI * 2);
      gCtx.fillStyle = isDark ? '#34D399' : '#059669';
      gCtx.fill();
      gCtx.lineWidth = 2 * dpr;
      gCtx.strokeStyle = '#FFFFFF';
      gCtx.stroke();

      // Coordinate pill
      const label = '(' + numTex(sol.x) + ', ' + numTex(sol.y) + ')';
      gCtx.font = '700 ' + Math.round(13 * dpr) + 'px "Noto Sans Thai", KruThai, sans-serif';
      const tw = gCtx.measureText(label).width;
      const bx = Math.min(w - tw - 22 * dpr, Math.max(8 * dpr, pt.sx + 12 * dpr));
      const by = Math.max(28 * dpr, pt.sy - 28 * dpr);
      gCtx.fillStyle = isDark ? '#065F46' : '#059669';
      gCtx.beginPath();
      gCtx.roundRect(bx, by, tw + 16 * dpr, 24 * dpr, 8 * dpr);
      gCtx.fill();
      gCtx.fillStyle = '#FFFFFF';
      gCtx.textAlign = 'left';
      gCtx.textBaseline = 'middle';
      gCtx.fillText(label, bx + 8 * dpr, by + 12 * dpr);
      gCtx.restore();
    } else if (sol.type === 'unique' && !state.revealed) {
      // Question mark pulsing ring in Predict Mode
      const pt = worldToScreen(sol.x, sol.y, w, h);
      gCtx.save();
      gCtx.beginPath();
      gCtx.arc(pt.sx, pt.sy, 12 * dpr, 0, Math.PI * 2);
      gCtx.fillStyle = '#F59E0B';
      gCtx.fill();
      gCtx.fillStyle = '#FFFFFF';
      gCtx.font = '700 ' + Math.round(14 * dpr) + 'px "Noto Sans Thai", KruThai, sans-serif';
      gCtx.textAlign = 'center';
      gCtx.textBaseline = 'middle';
      gCtx.fillText('?', pt.sx, pt.sy + 1);
      gCtx.restore();
    }

    // Hover crosshair
    if (state.hoverWorld) {
      const hp = worldToScreen(state.hoverWorld.wx, state.hoverWorld.wy, w, h);
      gCtx.save();
      gCtx.beginPath();
      gCtx.arc(hp.sx, hp.sy, 4 * dpr, 0, Math.PI * 2);
      gCtx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      gCtx.fill();
      gCtx.restore();
    }
  }

  // Graph Pointer Panning & Hover Readout
  let isPanning = false;
  let panStart = null;
  graphCanvas.addEventListener('pointerdown', function (e) {
    isPanning = true;
    panStart = { x: e.clientX, y: e.clientY, cx: state.view.cx, cy: state.view.cy };
    graphCanvas.setPointerCapture(e.pointerId);
  });

  graphCanvas.addEventListener('pointermove', function (e) {
    const rect = graphCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sx = (e.clientX - rect.left) * dpr;
    const sy = (e.clientY - rect.top) * dpr;
    const world = screenToWorld(sx, sy, graphCanvas.width, graphCanvas.height);

    if (isPanning && panStart) {
      const scale = Math.min(graphCanvas.width, graphCanvas.height) / (2 * state.view.range);
      const dx = (e.clientX - panStart.x) * dpr / scale;
      const dy = (e.clientY - panStart.y) * dpr / scale;
      state.view.cx = panStart.cx - dx;
      state.view.cy = panStart.cy + dy;
      drawGraph();
      return;
    }

    const rx = Math.round(world.wx * 2) / 2;
    const ry = Math.round(world.wy * 2) / 2;
    state.hoverWorld = { wx: rx, wy: ry };
    document.getElementById('coordReadout').textContent = 'พิกัดใกล้เคียง: (' + rx + ', ' + ry + ')  |  ลากเพื่อเลื่อนกราฟ';
    drawGraph();
  });

  graphCanvas.addEventListener('pointerup', function () {
    isPanning = false;
    panStart = null;
  });

  graphCanvas.addEventListener('pointerleave', function () {
    isPanning = false;
    state.hoverWorld = null;
    document.getElementById('coordReadout').textContent = 'เลื่อนเมาส์หรือแตะบนกราฟเพื่ออ่านพิกัด (x, y)';
    drawGraph();
  });

  // ---------- Build Step-by-Step Solutions for Tab 1.2 ----------
  function buildSubstitutionSteps(sys) {
    const a1 = sys.a1, b1 = sys.b1, c1 = sys.c1;
    const a2 = sys.a2, b2 = sys.b2, c2 = sys.c2;
    const sol = solveSystem(sys);
    const steps = [];

    steps.push({
      title: 'ขั้นที่ 1: พิจารณาระบบสมการที่กำหนด',
      body: renderMath(eqTex(a1, b1, c1) + ' \\quad \\text{--- (1)}', true) +
            renderMath(eqTex(a2, b2, c2) + ' \\quad \\text{--- (2)}', true)
    });

    if (sol.type !== 'unique') {
      steps.push({
        title: 'ขั้นที่ 2: วิเคราะห์ผลจากการแทนค่า',
        body: sol.type === 'parallel'
          ? 'เมื่อแทนค่าตัวแปรจะได้สมการที่เป็นเท็จ เช่น ' + renderMath('0 = ' + (c1 * a2 - c2 * a1)) + ' จึงสรุปได้ว่า <strong>ไม่มีคำตอบ</strong> (เส้นตรงขนานกัน)'
          : 'เมื่อแทนค่าตัวแปรจะได้สมการที่เป็นจริงเสมอ ' + renderMath('0 = 0') + ' จึงสรุปได้ว่า <strong>มีคำตอบมากมายไม่จำกัด</strong> (เส้นตรงทับกัน)'
      });
      return steps;
    }

    // Choose best variable to isolate (prefer |coeff| === 1, else smallest non-zero)
    const candidates = [
      { eq: 1, varName: 'x', coeff: a1, other: b1, rhs: c1, otherName: 'y' },
      { eq: 1, varName: 'y', coeff: b1, other: a1, rhs: c1, otherName: 'x' },
      { eq: 2, varName: 'x', coeff: a2, other: b2, rhs: c2, otherName: 'y' },
      { eq: 2, varName: 'y', coeff: b2, other: a2, rhs: c2, otherName: 'x' }
    ].filter(function (c) { return c.coeff !== 0; });

    candidates.sort(function (u, v) { return Math.abs(u.coeff) - Math.abs(v.coeff); });
    const pick = candidates[0];
    const targetEq = pick.eq === 1 ? 2 : 1;

    // Express pick.varName in terms of pick.otherName
    let exprTex;
    if (pick.coeff === 1) {
      const signOther = -pick.other;
      exprTex = pick.rhs + (signOther >= 0 ? ' + ' + (signOther === 1 ? '' : signOther) : ' - ' + (Math.abs(signOther) === 1 ? '' : Math.abs(signOther))) + pick.otherName;
      if (signOther === 0) exprTex = String(pick.rhs);
    } else if (pick.coeff === -1) {
      const signOther = pick.other;
      exprTex = (-pick.rhs) + (signOther >= 0 ? ' + ' + (signOther === 1 ? '' : signOther) : ' - ' + (Math.abs(signOther) === 1 ? '' : Math.abs(signOther))) + pick.otherName;
      if (signOther === 0) exprTex = String(-pick.rhs);
    } else {
      const numExpr = pick.rhs + (-pick.other >= 0 ? ' + ' + (-pick.other) : ' - ' + Math.abs(pick.other)) + pick.otherName;
      exprTex = '\\frac{' + numExpr + '}{' + pick.coeff + '}';
    }

    steps.push({
      title: 'ขั้นที่ 2: จัดรูปตัวแปร ' + pick.varName + ' จากสมการ (' + pick.eq + ')',
      body: renderMath(pick.varName + ' = ' + exprTex + ' \\quad \\text{--- (3)}', true)
    });

    const foundFirstVar = pick.otherName;
    const foundFirstTex = foundFirstVar === 'x' ? sol.xTex : sol.yTex;
    const foundSecondVar = pick.varName;
    const foundSecondTex = foundSecondVar === 'x' ? sol.xTex : sol.yTex;

    // Substitute into targetEq
    const ta = targetEq === 1 ? a1 : a2;
    const tb = targetEq === 1 ? b1 : b2;
    const tc = targetEq === 1 ? c1 : c2;
    let subLine;
    if (pick.varName === 'x') {
      subLine = (ta === 1 ? '' : ta) + '\\left(' + exprTex + '\\right)' + (tb >= 0 ? ' + ' + (tb === 1 ? '' : tb) : ' - ' + (Math.abs(tb) === 1 ? '' : Math.abs(tb))) + 'y = ' + tc;
    } else {
      subLine = (ta === 1 ? '' : ta) + 'x' + (tb >= 0 ? ' + ' + (tb === 1 ? '' : tb) : ' - ' + (Math.abs(tb) === 1 ? '' : Math.abs(tb))) + '\\left(' + exprTex + '\\right) = ' + tc;
    }

    steps.push({
      title: 'ขั้นที่ 3: แทน (3) ลงในสมการ (' + targetEq + ') แล้วแก้หาค่า ' + foundFirstVar,
      body: renderMath(subLine, true) +
            renderMath('\\Rightarrow ' + foundFirstVar + ' = ' + foundFirstTex, true)
    });

    steps.push({
      title: 'ขั้นที่ 4: แทนค่า ' + foundFirstVar + ' ใน (3) เพื่อหาค่า ' + foundSecondVar + ' และสรุปคำตอบ',
      body: renderMath('\\text{แทน } ' + foundFirstVar + ' = ' + foundFirstTex + ' \\text{ ใน (3) จะได้ } ' + foundSecondVar + ' = ' + foundSecondTex, true) +
            renderMath('\\text{ดังนั้น คำตอบของระบบสมการคือ } (' + sol.xTex + ',\\, ' + sol.yTex + ')', true)
    });

    return steps;
  }

  function buildEliminationSteps(sys) {
    const a1 = sys.a1, b1 = sys.b1, c1 = sys.c1;
    const a2 = sys.a2, b2 = sys.b2, c2 = sys.c2;
    const sol = solveSystem(sys);
    const steps = [];

    steps.push({
      title: 'ขั้นที่ 1: พิจารณาระบบสมการที่กำหนด',
      body: renderMath(eqTex(a1, b1, c1) + ' \\quad \\text{--- (1)}', true) +
            renderMath(eqTex(a2, b2, c2) + ' \\quad \\text{--- (2)}', true)
    });

    if (sol.type !== 'unique') {
      steps.push({
        title: 'ขั้นที่ 2: กำจัดตัวแปรแล้วพิจารณาผลลัพธ์',
        body: sol.type === 'parallel'
          ? 'เมื่อกำจัดตัวแปรทั้งสองพร้อมกันจะได้สมการที่เป็นเท็จ จึง <strong>ไม่มีคำตอบ</strong> (เส้นตรงขนานกัน)'
          : 'เมื่อกำจัดตัวแปรจะได้ ' + renderMath('0 = 0') + ' ซึ่งเป็นจริงเสมอ จึง <strong>มีคำตอบมากมายไม่จำกัด</strong> (เส้นตรงทับกัน)'
      });
      return steps;
    }

    // Choose variable to eliminate (x or y) with smaller LCM
    const lcmX = (a1 !== 0 && a2 !== 0) ? lcm(a1, a2) : 9999;
    const lcmY = (b1 !== 0 && b2 !== 0) ? lcm(b1, b2) : 9999;
    const elimVar = lcmY <= lcmX ? 'y' : 'x';
    const targetLcm = elimVar === 'y' ? lcmY : lcmX;
    const m1 = elimVar === 'y' ? targetLcm / Math.abs(b1) : targetLcm / Math.abs(a1);
    const m2 = elimVar === 'y' ? targetLcm / Math.abs(b2) : targetLcm / Math.abs(a2);

    const na1 = a1 * m1, nb1 = b1 * m1, nc1 = c1 * m1;
    const na2 = a2 * m2, nb2 = b2 * m2, nc2 = c2 * m2;

    let multDesc = '';
    if (m1 === 1 && m2 === 1) {
      multDesc = 'สัมประสิทธิ์ของ ' + elimVar + ' มีค่าสัมบูรณ์เท่ากันอยู่แล้วคือ ' + targetLcm;
    } else {
      const lines = [];
      if (m1 > 1) lines.push('(1) \\times ' + m1 + ': \\; ' + eqTex(na1, nb1, nc1) + ' \\quad \\text{--- (3)}');
      else lines.push('(1): \\; ' + eqTex(na1, nb1, nc1));
      if (m2 > 1) lines.push('(2) \\times ' + m2 + ': \\; ' + eqTex(na2, nb2, nc2) + ' \\quad \\text{--- (4)}');
      else lines.push('(2): \\; ' + eqTex(na2, nb2, nc2));
      multDesc = lines.map(function (l) { return renderMath(l, true); }).join('');
    }

    steps.push({
      title: 'ขั้นที่ 2: ทำสัมประสิทธิ์ของ ' + elimVar + ' ให้มีค่าสัมบูรณ์เท่ากัน (' + targetLcm + ')',
      body: multDesc
    });

    const sameSign = elimVar === 'y' ? ((nb1 > 0) === (nb2 > 0)) : ((na1 > 0) === (na2 > 0));
    const opSign = sameSign ? '-' : '+';
    const opWord = sameSign ? 'ลบกัน' : 'บวกกัน';
    const keepVar = elimVar === 'y' ? 'x' : 'y';
    const keepCoeff = elimVar === 'y' ? (sameSign ? na1 - na2 : na1 + na2) : (sameSign ? nb1 - nb2 : nb1 + nb2);
    const keepRhs = sameSign ? nc1 - nc2 : nc1 + nc2;
    const keepTex = keepVar === 'x' ? sol.xTex : sol.yTex;
    const otherTex = elimVar === 'x' ? sol.xTex : sol.yTex;

    steps.push({
      title: 'ขั้นที่ 3: นำสมการทั้งสองมา' + opWord + 'เพื่อกำจัดตัวแปร ' + elimVar,
      body: renderMath('\\text{นำสมการมา} ' + opWord + ' \\; (' + opSign + '): \\quad ' + keepCoeff + keepVar + ' = ' + keepRhs, true) +
            renderMath('\\Rightarrow ' + keepVar + ' = ' + keepTex, true)
    });

    steps.push({
      title: 'ขั้นที่ 4: แทนค่า ' + keepVar + ' ในสมการ (1) เพื่อหาค่า ' + elimVar + ' และสรุปคำตอบ',
      body: renderMath('\\text{แทน } ' + keepVar + ' = ' + keepTex + ' \\text{ ใน (1) จะได้ } ' + elimVar + ' = ' + otherTex, true) +
            renderMath('\\text{ดังนั้น คำตอบของระบบสมการคือ } (' + sol.xTex + ',\\, ' + sol.yTex + ')', true)
    });

    return steps;
  }

  // ---------- UI Renderers ----------
  function renderAll() {
    const sys = getCurrentSystem();
    const sol = solveSystem(sys);

    // Update equation badges on graph
    document.getElementById('badgeEq1').innerHTML = renderMath('(1):\\; ' + eqTex(sys.a1, sys.b1, sys.c1), false);
    document.getElementById('badgeEq2').innerHTML = renderMath('(2):\\; ' + eqTex(sys.a2, sys.b2, sys.c2), false);

    // Update Answer Banner
    const banner = document.getElementById('answerBanner');
    const tag = document.getElementById('answerTag');
    const val = document.getElementById('answerValue');
    banner.className = 'answer-banner';

    if (!state.revealed) {
      banner.classList.add('hidden-state');
      tag.textContent = 'โหมดซ่อนคำตอบ (กด Space หรือ R เพื่อเฉลย)';
      val.innerHTML = 'ให้นักเรียนสังเกตกราฟหรือลองคำนวณ แล้วทายคำตอบก่อนเฉลย';
    } else if (sol.type === 'unique') {
      banner.classList.add('case-unique');
      tag.textContent = 'กรณีที่ 1: กราฟตัดกัน 1 จุด — มีคำตอบเดียว';
      val.innerHTML = 'คำตอบของระบบสมการคือ ' + renderMath('(x, y) = (' + sol.xTex + ',\\, ' + sol.yTex + ')', false);
    } else if (sol.type === 'parallel') {
      banner.classList.add('case-parallel');
      tag.textContent = 'กรณีที่ 2: กราฟขนานกัน — ไม่มีคำตอบ';
      val.innerHTML = 'เส้นตรงทั้งสองมีความชันเท่ากันแต่ระยะตัดแกน Y ต่างกัน จึงไม่มีจุดตัดร่วมกัน';
    } else if (sol.type === 'coincident') {
      banner.classList.add('case-coincident');
      tag.textContent = 'กรณีที่ 3: กราฟทับกันเป็นเส้นตรงเดียวกัน — มีคำตอบมากมายไม่จำกัด';
      val.innerHTML = 'ทุกจุดบนเส้นตรง ' + renderMath(eqTex(sys.a1, sys.b1, sys.c1), false) + ' ล้วนเป็นคำตอบของระบบสมการ';
    } else {
      banner.classList.add('case-parallel');
      tag.textContent = 'ตรวจสอบค่าสัมประสิทธิ์';
      val.innerHTML = 'สัมประสิทธิ์หน้า x และ y ไม่ควรเป็น 0 พร้อมกัน';
    }

    // Reveal button label
    document.getElementById('btnToggleReveal').textContent = state.revealed ? '🙈 ซ่อนคำตอบ' : '👁️ เฉลยคำตอบ';

    // Guess Box visibility (only in rhythm 2)
    const guessBox = document.getElementById('guessBox');
    if (state.rhythm === 2) {
      guessBox.classList.remove('hidden');
      document.getElementById('guessTypeRow').classList.toggle('hidden', state.activeTab !== 1);
    } else {
      guessBox.classList.add('hidden');
    }

    // Update Tab-Specific Panels
    if (state.activeTab === 1) renderTab1(sys, sol);
    if (state.activeTab === 2) renderTab2(sys);
    if (state.activeTab === 3) renderTab3();

    drawGraph();
  }

  function renderTab1(sys, sol) {
    document.getElementById('eq1Preview').innerHTML = renderMath(eqTex(sys.a1, sys.b1, sys.c1), false);
    document.getElementById('eq2Preview').innerHTML = renderMath(eqTex(sys.a2, sys.b2, sys.c2), false);

    const ids = [
      ['sA1', 'vA1', sys.a1], ['sB1', 'vB1', sys.b1], ['sC1', 'vC1', sys.c1],
      ['sA2', 'vA2', sys.a2], ['sB2', 'vB2', sys.b2], ['sC2', 'vC2', sys.c2]
    ];
    ids.forEach(function (item) {
      document.getElementById(item[0]).value = item[2];
      document.getElementById(item[1]).textContent = item[2];
    });

    const box = document.getElementById('tab1VerifyContent');
    if (!state.revealed) {
      box.innerHTML = '<div class="step-item"><strong>ซ่อนการตรวจคำตอบอยู่</strong> — กดปุ่ม "เฉลยคำตอบ" หรือกด <kbd>Space</kbd> เพื่อดูการแทนค่าตรวจคำตอบ</div>';
      return;
    }

    if (sol.type === 'unique') {
      const lhs1 = sys.a1 * sol.x + sys.b1 * sol.y;
      const lhs2 = sys.a2 * sol.x + sys.b2 * sol.y;
      box.innerHTML =
        '<div class="step-item">' +
          '<div class="step-item-head"><span>แทนจุดตัดในสมการ (1)</span><span>จริง ✓</span></div>' +
          '<div class="step-math">' + renderMath(sys.a1 + '(' + sol.xTex + ') + ' + (sys.b1 < 0 ? '(' + sys.b1 + ')' : sys.b1) + '(' + sol.yTex + ') = ' + numTex(lhs1) + ' = ' + sys.c1, false) + '</div>' +
        '</div>' +
        '<div class="step-item">' +
          '<div class="step-item-head"><span>แทนจุดตัดในสมการ (2)</span><span>จริง ✓</span></div>' +
          '<div class="step-math">' + renderMath(sys.a2 + '(' + sol.xTex + ') + ' + (sys.b2 < 0 ? '(' + sys.b2 + ')' : sys.b2) + '(' + sol.yTex + ') = ' + numTex(lhs2) + ' = ' + sys.c2, false) + '</div>' +
        '</div>';
    } else if (sol.type === 'parallel') {
      const m1 = sys.b1 !== 0 ? fracTex(-sys.a1, sys.b1) : '\\text{แนวดิ่ง}';
      const m2 = sys.b2 !== 0 ? fracTex(-sys.a2, sys.b2) : '\\text{แนวดิ่ง}';
      box.innerHTML =
        '<div class="step-item">' +
          '<div class="step-item-head"><span>เปรียบเทียบความชัน (m)</span><span>ขนานกัน</span></div>' +
          '<div class="step-math">ความชันเส้นที่ (1): ' + renderMath('m_1 = ' + m1, false) + ' เท่ากับความชันเส้นที่ (2): ' + renderMath('m_2 = ' + m2, false) + ' แต่จุดตัดแกน Y ต่างกัน จึง <strong>ไม่มีคำตอบ</strong></div>' +
        '</div>';
    } else if (sol.type === 'coincident') {
      box.innerHTML =
        '<div class="step-item">' +
          '<div class="step-item-head"><span>สมการทั้งสองสมมูลกัน</span><span>ทับกันสนิท</span></div>' +
          '<div class="step-math">สัมประสิทธิ์ของสมการ (1) และ (2) เป็นอัตราส่วนเดียวกันทั้งหมด จึงเป็นเส้นตรงเดียวกัน มีคำตอบมากมายไม่จำกัด</div>' +
        '</div>';
    } else {
      box.innerHTML = '<div class="step-item">กรุณาปรับค่าสัมประสิทธิ์หน้า x หรือ y อย่างน้อย 1 ตัวไม่ให้เป็น 0</div>';
    }
  }

  function renderTab2(sys) {
    const steps = state.tab2Method === 'sub' ? buildSubstitutionSteps(sys) : buildEliminationSteps(sys);
    const container = document.getElementById('tab2StepsContainer');
    const visibleCount = state.rhythm === 2 && !state.revealed ? 1 : state.tab2Step;

    container.innerHTML = steps.map(function (st, idx) {
      const dimmed = (idx + 1) > visibleCount;
      return '<div class="step-item' + (dimmed ? ' dimmed' : '') + '">' +
        '<div class="step-item-head"><span>' + st.title + '</span><span>ขั้นที่ ' + (idx + 1) + '/' + steps.length + '</span></div>' +
        '<div class="step-math">' + st.body + '</div>' +
      '</div>';
    }).join('');
  }

  function renderTab3() {
    const d = state.tab3Data;
    const sol = solveSystem(d.sys);
    document.getElementById('storyText').innerHTML = '<strong>โจทย์ปัญหา (' + d.title + '):</strong> ' + d.text;

    const steps = [
      {
        title: '1. กำหนดตัวแปร x, y',
        body: 'ให้ ' + renderMath('x', false) + ' แทน ' + d.xMeaning + '<br/>ให้ ' + renderMath('y', false) + ' แทน ' + d.yMeaning
      },
      {
        title: '2. สร้าง 2 สมการจากเงื่อนไขโจทย์',
        body: renderMath(eqTex(d.sys.a1, d.sys.b1, d.sys.c1) + ' \\quad \\text{--- (1)}', true) +
              '<div style="font-size:0.84rem; color:var(--text-muted); margin-bottom:0.35rem;">(' + d.eq1Explain + ')</div>' +
              renderMath(eqTex(d.sys.a2, d.sys.b2, d.sys.c2) + ' \\quad \\text{--- (2)}', true) +
              '<div style="font-size:0.84rem; color:var(--text-muted);">(' + d.eq2Explain + ')</div>'
      },
      {
        title: '3. แก้ระบบสมการ',
        body: d.solveTex.map(function (t) { return renderMath(t, true); }).join('')
      },
      {
        title: '4. ตรวจคำตอบและยืนยันบนกราฟ',
        body: '<div>' + d.verifyText + '</div>' +
              '<div style="margin-top:0.35rem; font-weight:700; color:var(--success);">จุดตัดบนกราฟคือ ' + renderMath('(' + sol.xTex + ',\\, ' + sol.yTex + ')', false) + '</div>'
      }
    ];

    const visibleCount = state.rhythm === 2 && !state.revealed ? 1 : state.tab3Step;
    document.getElementById('tab3StepsContainer').innerHTML = steps.map(function (st, idx) {
      const dimmed = (idx + 1) > visibleCount;
      return '<div class="step-item' + (dimmed ? ' dimmed' : '') + '">' +
        '<div class="step-item-head"><span>' + st.title + '</span><span>ขั้นที่ ' + (idx + 1) + '/4</span></div>' +
        '<div class="step-math">' + st.body + '</div>' +
      '</div>';
    }).join('');
  }

  // ---------- Random Integer-Solution Generator ----------
  function generateRandomIntegerSystem() {
    const x0 = Math.floor(Math.random() * 9) - 4; // -4..4
    const y0 = Math.floor(Math.random() * 9) - 4;
    const nonZero = [-3, -2, -1, 1, 2, 3];
    let a1, b1, a2, b2;
    let tries = 0;
    do {
      a1 = state.activeTab === 2 && state.tab2Preset === 0 ? 1 : nonZero[Math.floor(Math.random() * nonZero.length)];
      b1 = nonZero[Math.floor(Math.random() * nonZero.length)];
      a2 = nonZero[Math.floor(Math.random() * nonZero.length)];
      b2 = nonZero[Math.floor(Math.random() * nonZero.length)];
      tries++;
    } while ((a1 * b2 - a2 * b1 === 0 || Math.abs(a1 * x0 + b1 * y0) > 12 || Math.abs(a2 * x0 + b2 * y0) > 12) && tries < 60);

    if (a1 * b2 - a2 * b1 === 0) {
      a1 = 1; b1 = 1; a2 = 1; b2 = -1;
    }
    return {
      a1: a1, b1: b1, c1: a1 * x0 + b1 * y0,
      a2: a2, b2: b2, c2: a2 * x0 + b2 * y0
    };
  }

  // ---------- Tab & Rhythm Switching ----------
  function setTab(tabNum) {
    state.activeTab = tabNum;
    [1, 2, 3].forEach(function (n) {
      document.getElementById('tab' + n).classList.toggle('active', n === tabNum);
      document.getElementById('tab' + n).setAttribute('aria-selected', n === tabNum ? 'true' : 'false');
      document.getElementById('panelTab' + n).classList.toggle('hidden', n !== tabNum);
    });
    document.getElementById('guessFeedback').textContent = '';
    fitGraphToSystem();
    renderAll();
  }

  function setRhythm(r) {
    state.rhythm = r;
    [1, 2, 3].forEach(function (n) {
      document.getElementById('rhythm' + n).classList.toggle('active', n === r);
    });
    if (r === 1) {
      state.revealed = true;
    } else if (r === 2) {
      state.revealed = false;
      document.getElementById('guessX').value = '';
      document.getElementById('guessY').value = '';
      document.getElementById('guessFeedback').textContent = '';
    } else if (r === 3) {
      state.revealed = true;
      state.tab2Step = 4;
      state.tab3Step = 4;
    }
    renderAll();
  }

  function toggleReveal() {
    state.revealed = !state.revealed;
    renderAll();
  }

  // ---------- Event Wiring ----------
  document.getElementById('tab1').addEventListener('click', function () { setTab(1); });
  document.getElementById('tab2').addEventListener('click', function () { setTab(2); });
  document.getElementById('tab3').addEventListener('click', function () { setTab(3); });

  document.getElementById('rhythm1').addEventListener('click', function () { setRhythm(1); });
  document.getElementById('rhythm2').addEventListener('click', function () { setRhythm(2); });
  document.getElementById('rhythm3').addEventListener('click', function () { setRhythm(3); });

  document.getElementById('btnToggleReveal').addEventListener('click', toggleReveal);

  document.getElementById('btnRandom').addEventListener('click', function () {
    if (state.activeTab === 1) {
      state.tab1 = generateRandomIntegerSystem();
    } else if (state.activeTab === 2) {
      state.tab2 = generateRandomIntegerSystem();
      state.tab2Step = state.rhythm === 3 ? 4 : 1;
    } else {
      state.tab3Data = buildStory(state.tab3Story, true);
      state.tab3Step = state.rhythm === 3 ? 4 : 1;
    }
    if (state.rhythm === 2) {
      state.revealed = false;
      document.getElementById('guessX').value = '';
      document.getElementById('guessY').value = '';
      document.getElementById('guessFeedback').textContent = '';
    }
    fitGraphToSystem();
    renderAll();
    showToast('สุ่มโจทย์เลขลงตัวใหม่แล้ว');
  });

  // Graph zoom & reset
  document.getElementById('btnZoomIn').addEventListener('click', function () {
    state.view.range = Math.max(3, state.view.range * 0.8);
    drawGraph();
  });
  document.getElementById('btnZoomOut').addEventListener('click', function () {
    state.view.range = Math.min(60, state.view.range * 1.25);
    drawGraph();
  });
  document.getElementById('btnResetView').addEventListener('click', function () {
    fitGraphToSystem();
    drawGraph();
  });

  // Tab 1.1 Case Presets & Sliders
  function setCaseButtons(activeId) {
    ['btnCase1', 'btnCase2', 'btnCase3'].forEach(function (id) {
      document.getElementById(id).classList.toggle('btn-active', id === activeId);
    });
  }

  document.getElementById('btnCase1').addEventListener('click', function () {
    state.tab1 = { a1: 1, b1: 1, c1: 5, a2: 2, b2: -1, c2: 1 };
    setCaseButtons('btnCase1');
    fitGraphToSystem();
    renderAll();
  });
  document.getElementById('btnCase2').addEventListener('click', function () {
    state.tab1 = { a1: 1, b1: 1, c1: 4, a2: 2, b2: 2, c2: 2 };
    setCaseButtons('btnCase2');
    fitGraphToSystem();
    renderAll();
  });
  document.getElementById('btnCase3').addEventListener('click', function () {
    state.tab1 = { a1: 1, b1: 1, c1: 3, a2: 2, b2: 2, c2: 6 };
    setCaseButtons('btnCase3');
    fitGraphToSystem();
    renderAll();
  });

  [
    ['sA1', 'a1'], ['sB1', 'b1'], ['sC1', 'c1'],
    ['sA2', 'a2'], ['sB2', 'b2'], ['sC2', 'c2']
  ].forEach(function (pair) {
    document.getElementById(pair[0]).addEventListener('input', function (e) {
      state.tab1[pair[1]] = Number(e.target.value);
      setCaseButtons('');
      renderAll();
    });
  });

  // Tab 1.2 Controls
  function selectTab2Preset(idx) {
    state.tab2Preset = idx;
    state.tab2 = Object.assign({}, tab2Presets[idx]);
    state.tab2Step = state.rhythm === 3 ? 4 : 2;
    ['btnSolveEasy', 'btnSolveMed', 'btnSolveHard'].forEach(function (id, i) {
      document.getElementById(id).classList.toggle('btn-active', i === idx);
    });
    fitGraphToSystem();
    renderAll();
  }
  document.getElementById('btnSolveEasy').addEventListener('click', function () { selectTab2Preset(0); });
  document.getElementById('btnSolveMed').addEventListener('click', function () { selectTab2Preset(1); });
  document.getElementById('btnSolveHard').addEventListener('click', function () { selectTab2Preset(2); });

  document.getElementById('btnMethodSub').addEventListener('click', function () {
    state.tab2Method = 'sub';
    document.getElementById('btnMethodSub').classList.add('active');
    document.getElementById('btnMethodElim').classList.remove('active');
    renderAll();
  });
  document.getElementById('btnMethodElim').addEventListener('click', function () {
    state.tab2Method = 'elim';
    document.getElementById('btnMethodElim').classList.add('active');
    document.getElementById('btnMethodSub').classList.remove('active');
    renderAll();
  });

  document.getElementById('btnPrevStep2').addEventListener('click', function () {
    state.tab2Step = Math.max(1, state.tab2Step - 1);
    renderAll();
  });
  document.getElementById('btnNextStep2').addEventListener('click', function () {
    state.tab2Step = Math.min(4, state.tab2Step + 1);
    state.revealed = true;
    renderAll();
  });
  document.getElementById('btnAllSteps2').addEventListener('click', function () {
    state.tab2Step = 4;
    state.revealed = true;
    renderAll();
  });

  // Tab 1.3 Controls
  function selectStory(idx) {
    state.tab3Story = idx;
    state.tab3Data = buildStory(idx, false);
    state.tab3Step = state.rhythm === 3 ? 4 : 2;
    [0, 1, 2, 3].forEach(function (i) {
      document.getElementById('btnStory' + i).classList.toggle('btn-active', i === idx);
    });
    fitGraphToSystem();
    renderAll();
  }
  document.getElementById('btnStory0').addEventListener('click', function () { selectStory(0); });
  document.getElementById('btnStory1').addEventListener('click', function () { selectStory(1); });
  document.getElementById('btnStory2').addEventListener('click', function () { selectStory(2); });
  document.getElementById('btnStory3').addEventListener('click', function () { selectStory(3); });

  document.getElementById('btnPrevStep3').addEventListener('click', function () {
    state.tab3Step = Math.max(1, state.tab3Step - 1);
    renderAll();
  });
  document.getElementById('btnNextStep3').addEventListener('click', function () {
    state.tab3Step = Math.min(4, state.tab3Step + 1);
    state.revealed = true;
    renderAll();
  });
  document.getElementById('btnAllSteps3').addEventListener('click', function () {
    state.tab3Step = 4;
    state.revealed = true;
    renderAll();
  });

  // Predict / Guess Checking
  function checkCaseGuess(guessedType) {
    const sol = solveSystem(getCurrentSystem());
    const fb = document.getElementById('guessFeedback');
    if (sol.type === guessedType) {
      fb.style.color = 'var(--success)';
      fb.textContent = '✓ ถูกต้อง! รูปแบบกราฟตรงกับที่ทายไว้' + (sol.type === 'unique' ? ' ลองทายพิกัด (x, y) ต่อได้เลย' : '');
      if (sol.type !== 'unique') {
        state.revealed = true;
        renderAll();
      }
    } else {
      fb.style.color = 'var(--danger)';
      fb.textContent = '✗ ยังไม่ตรง ลองสังเกตความชันหรือจุดตัดบนกราฟอีกครั้ง';
    }
  }

  document.getElementById('guessCaseUnique').addEventListener('click', function () { checkCaseGuess('unique'); });
  document.getElementById('guessCaseParallel').addEventListener('click', function () { checkCaseGuess('parallel'); });
  document.getElementById('guessCaseCoincident').addEventListener('click', function () { checkCaseGuess('coincident'); });

  document.getElementById('btnCheckGuess').addEventListener('click', function () {
    const sol = solveSystem(getCurrentSystem());
    const fb = document.getElementById('guessFeedback');
    if (sol.type !== 'unique') {
      fb.style.color = 'var(--warning)';
      fb.textContent = 'ระบบสมการนี้ไม่ได้มีคำตอบเดียว ลองเลือกทายประเภทกราฟด้านบน';
      return;
    }
    const gx = parseFloat(document.getElementById('guessX').value);
    const gy = parseFloat(document.getElementById('guessY').value);
    if (Number.isNaN(gx) || Number.isNaN(gy)) {
      fb.style.color = 'var(--danger)';
      fb.textContent = 'กรุณากรอกค่า x และ y ที่ต้องการทายก่อน';
      return;
    }
    if (Math.abs(gx - sol.x) < 0.05 && Math.abs(gy - sol.y) < 0.05) {
      fb.style.color = 'var(--success)';
      fb.textContent = '🎉 ยอดเยี่ยม! คำตอบ (' + numTex(sol.x) + ', ' + numTex(sol.y) + ') ถูกต้อง';
      state.revealed = true;
      renderAll();
    } else {
      fb.style.color = 'var(--danger)';
      fb.textContent = 'ยังไม่ถูกต้อง ลองแทนค่า (' + gx + ', ' + gy + ') กลับลงในสมการดูอีกครั้ง';
    }
  });

  // ---------- Topbar Controls: Theme, Font, Fullscreen ----------
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.getElementById('btnTheme').textContent = state.theme === 'dark' ? '☀️ โหมดสว่าง' : '🌙 โหมดมืด';
    safeSet('kru-do-math:theme', state.theme);
    drawGraph();
  }

  document.getElementById('btnTheme').addEventListener('click', function () {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });

  function applyFontScale() {
    document.documentElement.setAttribute('data-font-scale', String(state.fontScale));
    const pct = state.fontScale === 1 ? '100%' : state.fontScale === 2 ? '115%' : '130%';
    document.getElementById('btnFont').textContent = 'A+ ' + pct;
    safeSet('krudo_font_scale', state.fontScale);
  }

  document.getElementById('btnFont').addEventListener('click', function () {
    state.fontScale = state.fontScale >= 3 ? 1 : state.fontScale + 1;
    applyFontScale();
  });

  document.getElementById('btnFullscreen').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(function () {
          showToast('เบราว์เซอร์ไม่อนุญาตให้ขยายเต็มจอในโหมดนี้');
        });
      } else {
        document.exitFullscreen().catch(function () {});
      }
    } catch (e) {
      showToast('ไม่สามารถสลับเต็มจอได้ในสภาพแวดล้อมนี้');
    }
  });

  // ---------- Screen Annotation Pen Overlay ----------
  const penCanvas = document.getElementById('penCanvas');
  const pCtx = penCanvas.getContext('2d');
  const penDock = document.getElementById('penDock');
  const penState = {
    active: false,
    drawing: false,
    color: '#DC2626',
    size: 3.5,
    strokes: [],
    current: null
  };

  function resizePenCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    penCanvas.width = Math.floor(window.innerWidth * dpr);
    penCanvas.height = Math.floor(window.innerHeight * dpr);
    redrawPen();
  }

  function redrawPen() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    pCtx.clearRect(0, 0, penCanvas.width, penCanvas.height);
    pCtx.lineCap = 'round';
    pCtx.lineJoin = 'round';
    penState.strokes.forEach(function (st) {
      if (st.pts.length < 2) return;
      pCtx.strokeStyle = st.color;
      pCtx.lineWidth = st.size * dpr;
      pCtx.beginPath();
      pCtx.moveTo(st.pts[0].x * dpr, st.pts[0].y * dpr);
      for (let i = 1; i < st.pts.length; i++) {
        pCtx.lineTo(st.pts[i].x * dpr, st.pts[i].y * dpr);
      }
      pCtx.stroke();
    });
  }

  function setPenActive(on) {
    penState.active = on;
    penCanvas.classList.toggle('active', on);
    penDock.classList.toggle('visible', on);
    document.getElementById('btnPen').classList.toggle('btn-active', on);
    if (on) showToast('เปิดโหมดปากกาขีดเขียนทับหน้าจอ (กด Esc เพื่อปิด)');
  }

  document.getElementById('btnPen').addEventListener('click', function () {
    setPenActive(!penState.active);
  });
  document.getElementById('btnPenClose').addEventListener('click', function () {
    setPenActive(false);
  });
  document.getElementById('btnPenUndo').addEventListener('click', function () {
    penState.strokes.pop();
    redrawPen();
  });
  document.getElementById('btnPenClear').addEventListener('click', function () {
    penState.strokes = [];
    redrawPen();
  });
  document.getElementById('btnPenSize').addEventListener('click', function () {
    if (penState.size < 4) {
      penState.size = 7;
      document.getElementById('btnPenSize').textContent = 'เส้นหนา';
    } else {
      penState.size = 3.5;
      document.getElementById('btnPenSize').textContent = 'เส้นปกติ';
    }
  });

  document.querySelectorAll('.color-swatch').forEach(function (btn) {
    btn.addEventListener('click', function () {
      penState.color = btn.getAttribute('data-color');
      document.querySelectorAll('.color-swatch').forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
    });
  });

  penCanvas.addEventListener('pointerdown', function (e) {
    if (!penState.active) return;
    penState.drawing = true;
    penState.current = { color: penState.color, size: penState.size, pts: [{ x: e.clientX, y: e.clientY }] };
    penState.strokes.push(penState.current);
    penCanvas.setPointerCapture(e.pointerId);
  });

  penCanvas.addEventListener('pointermove', function (e) {
    if (!penState.drawing || !penState.current) return;
    penState.current.pts.push({ x: e.clientX, y: e.clientY });
    redrawPen();
  });

  penCanvas.addEventListener('pointerup', function () {
    penState.drawing = false;
    penState.current = null;
  });

  // ---------- Keyboard Shortcuts ----------
  window.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      toggleReveal();
    } else if (e.key === 'd' || e.key === 'D') {
      setPenActive(!penState.active);
    } else if (e.key === 'Escape' && penState.active) {
      setPenActive(false);
    } else if (e.key === '1') {
      setRhythm(1);
    } else if (e.key === '2') {
      setRhythm(2);
    } else if (e.key === '3') {
      setRhythm(3);
    }
  });

  // ---------- Init ----------
  window.addEventListener('resize', function () {
    resizeGraphCanvas();
    resizePenCanvas();
  });

  window.addEventListener('load', function () {
    applyTheme();
    applyFontScale();
    fitGraphToSystem();
    resizeGraphCanvas();
    resizePenCanvas();
    renderAll();
  });

  // Immediate initial render before defer scripts settle
  applyTheme();
  applyFontScale();
  fitGraphToSystem();
  resizeGraphCanvas();
  resizePenCanvas();
  renderAll();
  window.KruChapterReady = true;
})();
