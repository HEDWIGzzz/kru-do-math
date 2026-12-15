(function () {
  'use strict';

  // ============================================================
  // Safe Storage & Toast Utilities
  // ============================================================
  function safeGetStorage(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, String(val));
    } catch (e) {
      // Ignore storage errors in sandboxed frames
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
    }, 2600);
  }

  // ============================================================
  // KaTeX Rendering Helper (IPST-compliant, no raw ^ or *)
  // ============================================================
  function renderTex(el, tex, displayMode) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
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
    el.textContent = tex
      .replace(/\^2/g, '²')
      .replace(/\\times/g, '×')
      .replace(/\\cdot/g, '·')
      .replace(/\\neq/g, '≠')
      .replace(/\\pm/g, '±')
      .replace(/\{|\}/g, '');
  }

  function texSpan(tex) {
    var span = document.createElement('span');
    renderTex(span, tex, false);
    return span;
  }

  // ============================================================
  // Math Formatting Helpers (Clean IPST Thai/LaTeX notation)
  // ============================================================
  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b !== 0) {
      var t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function formatLeadTerm(coef, sym) {
    if (coef === 0) return '';
    if (sym === '') return String(coef);
    if (coef === 1) return sym;
    if (coef === -1) return '-' + sym;
    return coef + sym;
  }

  function formatNextTerm(coef, sym) {
    if (coef === 0) return '';
    var sign = coef > 0 ? ' + ' : ' - ';
    var absC = Math.abs(coef);
    if (sym === '') return sign + absC;
    if (absC === 1) return sign + sym;
    return sign + absC + sym;
  }

  function formatQuadraticTex(a, b, c) {
    var parts = [];
    if (a !== 0) parts.push(formatLeadTerm(a, 'x^2'));
    if (b !== 0) parts.push(parts.length ? formatNextTerm(b, 'x') : formatLeadTerm(b, 'x'));
    if (c !== 0) parts.push(parts.length ? formatNextTerm(c, '') : String(c));
    return parts.length ? parts.join('') : '0';
  }

  function formatLinearFactor(r, p) {
    var s = formatLeadTerm(r, 'x');
    if (p !== 0) s += formatNextTerm(p, '');
    return '(' + s + ')';
  }

  function formatLinearPlain(r, p) {
    var xPart = r === 1 ? 'x' : (r === -1 ? '-x' : r + 'x');
    if (p === 0) return xPart;
    return xPart + (p > 0 ? ' + ' + p : ' − ' + Math.abs(p));
  }

  // Integer factorizer for ax^2 + bx + c (a > 0)
  function factorQuadratic(a, b, c) {
    if (a <= 0) return null;
    var disc = b * b - 4 * a * c;
    if (disc < 0) return { factorable: false, disc: disc };
    var sqrtD = Math.round(Math.sqrt(disc));
    if (sqrtD * sqrtD !== disc) return { factorable: false, disc: disc };

    // Factor out overall numeric GCD first if needed, or find (rx + p)(sx + q)
    for (var r = 1; r <= a; r++) {
      if (a % r !== 0) continue;
      var s = a / r;
      // Need r*q + s*p = b and p*q = c
      if (c === 0) {
        // ax^2 + bx = x(ax + b) -> r=1, p=0, s=a, q=b
        return { factorable: true, r: 1, p: 0, s: a, q: b, disc: disc };
      }
      var absC = Math.abs(c);
      for (var pAbs = 1; pAbs <= absC; pAbs++) {
        if (absC % pAbs !== 0) continue;
        var qAbs = absC / pAbs;
        var pairs = [
          [pAbs, c > 0 ? qAbs : -qAbs],
          [-pAbs, c > 0 ? -qAbs : qAbs]
        ];
        for (var i = 0; i < pairs.length; i++) {
          var p = pairs[i][0];
          var q = pairs[i][1];
          if (r * q + s * p === b) {
            return { factorable: true, r: r, p: p, s: s, q: q, disc: disc };
          }
        }
      }
    }
    return { factorable: false, disc: disc };
  }

  // ============================================================
  // Application State
  // ============================================================
  var state = {
    tab: 't1',          // 't1' | 't2' | 't3' | 't4'
    step: 1,            // 1: explore, 2: quiz, 3: steps
    revealed: false,    // for Step 2 (hide/reveal)
    theme: safeGetStorage('kru-do-math:theme', 'light'),
    fontScale: Number(safeGetStorage('krudo_m2ch5_font', '1')) || 1,

    // 5.1 Distributive Property: k*(a*x + b) or k*x*(a*x + b)
    t1: {
      k: 3,
      a: 2,
      b: 3,
      hasVar: true,
      mergePct: 100
    },

    // 5.2 Quadratic ax^2 + bx + c
    t2: {
      mode: 'a1',       // 'a1' | 'anot1'
      view: 'tiles',    // 'tiles' | 'box'
      assembled: true,
      a: 1,
      b: 5,
      c: 6
    },

    // 5.3 Perfect Square: (k*x ± b)^2
    t3: {
      sign: '+',        // '+' | '-'
      k: 1,
      aVis: 5,
      b: 3,
      highlightTrap: true
    },

    // 5.4 Difference of Squares: (k*x)^2 - b^2
    t4: {
      k: 1,
      aVis: 7,
      b: 3,
      animPct: 0
    }
  };

  // Presets per tab (all clean IPST integer examples)
  const {PRESETS} = lessonData();

  // ============================================================
  // Animation Loop Controller (for 5.1 and 5.4)
  // ============================================================
  var animRaf = null;
  var animPlaying = false;

  function stopAnim() {
    if (animRaf !== null) {
      cancelAnimationFrame(animRaf);
      animRaf = null;
    }
    animPlaying = false;
    var btn = document.getElementById('btn-anim-play');
    if (btn) btn.textContent = '▶ เล่นแอนิเมชัน';
  }

  function toggleAnimPlay() {
    if (animPlaying) {
      stopAnim();
      return;
    }
    var targetKey = state.tab === 't1' ? 'mergePct' : 'animPct';
    var obj = state.tab === 't1' ? state.t1 : state.t4;
    if (obj[targetKey] >= 100) {
      obj[targetKey] = 0;
    }
    animPlaying = true;
    var btn = document.getElementById('btn-anim-play');
    if (btn) btn.textContent = '⏸ หยุดชั่วคราว';

    var lastTime = performance.now();
    var duration = state.tab === 't1' ? 1400 : 2800;

    function tick(now) {
      if (!animPlaying) return;
      var dt = now - lastTime;
      lastTime = now;
      obj[targetKey] = Math.min(100, obj[targetKey] + (dt / duration) * 100);
      syncAnimUI();
      renderSVG();
      if (obj[targetKey] >= 100) {
        stopAnim();
      } else {
        animRaf = requestAnimationFrame(tick);
      }
    }
    animRaf = requestAnimationFrame(tick);
  }

  function syncAnimUI() {
    var slider = document.getElementById('anim-slider');
    var pctEl = document.getElementById('anim-pct');
    var val = state.tab === 't1' ? Math.round(state.t1.mergePct) : Math.round(state.t4.animPct);
    if (slider) slider.value = String(val);
    if (pctEl) pctEl.textContent = val + '%';
  }

  // ============================================================
  // SVG Helpers
  // ============================================================
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, text) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
      });
    }
    if (text !== undefined && text !== null) {
      el.textContent = String(text);
    }
    return el;
  }

  function drawBracketH(svg, x1, x2, y, label, above, color) {
    var dir = above ? -1 : 1;
    var mid = (x1 + x2) / 2;
    var tick = 7 * dir;
    svg.appendChild(svgEl('path', {
      d: 'M ' + x1 + ' ' + (y - tick) + ' L ' + x1 + ' ' + y + ' L ' + x2 + ' ' + y + ' L ' + x2 + ' ' + (y - tick),
      fill: 'none',
      stroke: color || 'var(--svg-label)',
      'stroke-width': '2',
      'stroke-linecap': 'round'
    }));
    svg.appendChild(svgEl('text', {
      x: mid,
      y: y + (above ? -10 : 20),
      'text-anchor': 'middle',
      fill: color || 'var(--svg-label)',
      'font-size': '16',
      'font-weight': '700'
    }, label));
  }

  function drawBracketV(svg, x, y1, y2, label, left, color) {
    var dir = left ? -1 : 1;
    var mid = (y1 + y2) / 2;
    var tick = 7 * dir;
    svg.appendChild(svgEl('path', {
      d: 'M ' + (x - tick) + ' ' + y1 + ' L ' + x + ' ' + y1 + ' L ' + x + ' ' + y2 + ' L ' + (x - tick) + ' ' + y2,
      fill: 'none',
      stroke: color || 'var(--svg-label)',
      'stroke-width': '2',
      'stroke-linecap': 'round'
    }));
    svg.appendChild(svgEl('text', {
      x: x + (left ? -14 : 14),
      y: mid + 5,
      'text-anchor': left ? 'end' : 'start',
      fill: color || 'var(--svg-label)',
      'font-size': '16',
      'font-weight': '700'
    }, label));
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  // ============================================================
  // Render SVG per Tab
  // ============================================================
  function shouldMaskLabels() {
    return state.step === 2 && !state.revealed;
  }

  function renderSVG() {
    var svg = document.getElementById('visual-svg');
    var legend = document.getElementById('visual-legend');
    if (!svg || !legend) return;
    svg.innerHTML = '';
    legend.innerHTML = '';

    if (state.tab === 't1') renderSVG_T1(svg, legend);
    else if (state.tab === 't2') renderSVG_T2(svg, legend);
    else if (state.tab === 't3') renderSVG_T3(svg, legend);
    else renderSVG_T4(svg, legend);
  }

  // --- 5.1 Distributive Property Area Model ---
  function renderSVG_T1(svg, legend) {
    var d = state.t1;
    var mask = shouldMaskLabels();
    var t = easeInOut(d.mergePct / 100);
    var absB = Math.max(1, Math.abs(d.b));
    var isNegB = d.b < 0;

    var totalUnitsW = d.a + absB;
    var maxW = 420;
    var gapMax = 64;
    var gap = gapMax * (1 - t);
    var w1 = Math.max(90, (d.a / totalUnitsW) * maxW);
    var w2 = Math.max(80, (absB / totalUnitsW) * maxW);
    var rectH = 120 + d.k * 16;
    if (rectH > 220) rectH = 220;

    var startX = (720 - (w1 + w2 + gap)) / 2 + 16;
    var startY = (370 - rectH) / 2 + 6;

    var kLabel = d.hasVar ? (d.k === 1 ? 'x' : d.k + 'x') : String(d.k);
    var aLabel = d.a === 1 ? 'x' : d.a + 'x';
    var bLabel = (isNegB ? '−' : '') + absB;
    var area1Text = (d.k * d.a === 1 ? '' : (d.k * d.a)) + (d.hasVar ? 'x²' : 'x');
    var area2Coef = d.k * d.b;
    var area2Text = (area2Coef < 0 ? '−' : '') + Math.abs(area2Coef) + (d.hasVar ? 'x' : '');

    // Left rectangle: k * a
    svg.appendChild(svgEl('rect', {
      x: startX, y: startY, width: w1, height: rectH, rx: 10,
      fill: 'rgba(37, 99, 235, 0.16)', stroke: '#2563EB', 'stroke-width': '2.5'
    }));
    svg.appendChild(svgEl('text', {
      x: startX + w1 / 2, y: startY + rectH / 2 + 8,
      'text-anchor': 'middle', fill: '#1D4ED8', 'font-size': '24', 'font-weight': '700'
    }, area1Text));

    // Right rectangle: k * b
    var x2 = startX + w1 + gap;
    var bFill = isNegB ? 'rgba(234, 88, 12, 0.16)' : 'rgba(5, 150, 105, 0.16)';
    var bStroke = isNegB ? '#EA580C' : '#059669';
    svg.appendChild(svgEl('rect', {
      x: x2, y: startY, width: w2, height: rectH, rx: 10,
      fill: bFill, stroke: bStroke, 'stroke-width': '2.5',
      'stroke-dasharray': isNegB ? '7 5' : 'none'
    }));
    svg.appendChild(svgEl('text', {
      x: x2 + w2 / 2, y: startY + rectH / 2 + 8,
      'text-anchor': 'middle', fill: bStroke, 'font-size': '24', 'font-weight': '700'
    }, area2Text));

    // Shared height k highlight
    svg.appendChild(svgEl('line', {
      x1: startX, y1: startY, x2: startX, y2: startY + rectH,
      stroke: '#7C3AED', 'stroke-width': '5', 'stroke-linecap': 'round'
    }));
    if (gap > 8) {
      svg.appendChild(svgEl('line', {
        x1: x2, y1: startY, x2: x2, y2: startY + rectH,
        stroke: '#7C3AED', 'stroke-width': '4', 'stroke-dasharray': '5 4', 'stroke-linecap': 'round'
      }));
    }

    // Dimension labels
    drawBracketV(svg, startX - 18, startY, startY + rectH, mask ? '?' : kLabel, true, '#7C3AED');
    drawBracketH(svg, startX, startX + w1, startY - 14, mask ? '?' : aLabel, true, '#2563EB');
    drawBracketH(svg, x2, x2 + w2, startY - 14, mask ? '?' : (isNegB ? '−' + absB : '+' + absB), true, bStroke);

    // Merged total width bracket on bottom when merged > 60%
    if (t > 0.55) {
      var combinedWLabel = mask ? '?' : (aLabel + (isNegB ? ' − ' + absB : ' + ' + absB));
      drawBracketH(svg, startX, x2 + w2, startY + rectH + 18, 'ด้านยาวรวม = ' + combinedWLabel, false, '#0F172A');
    } else {
      svg.appendChild(svgEl('text', {
        x: startX + w1 + gap / 2, y: startY + rectH / 2 + 8,
        'text-anchor': 'middle', fill: 'var(--svg-sub)', 'font-size': '24', 'font-weight': '700'
      }, isNegB ? '−' : '+'));
    }

    // Caption
    svg.appendChild(svgEl('text', {
      x: 360, y: 386, 'text-anchor': 'middle', fill: 'var(--svg-sub)', 'font-size': '14', 'font-weight': '600'
    }, t > 0.7 ? 'รวมบล็อกแล้ว: ความสูงร่วม (ตัวร่วม) × ความยาวรวม = พื้นที่ทั้งหมด' : 'แยกบล็อก: ทั้งสองชิ้นมีความสูงเท่ากันคือตัวร่วม ' + (mask ? '?' : kLabel)));

    addLegend(legend, '#7C3AED', 'ตัวร่วม (ด้านกว้างที่เท่ากัน)');
    addLegend(legend, '#2563EB', 'พจน์หน้า (ka)');
    addLegend(legend, bStroke, isNegB ? 'พจน์หลังติดลบ (kb)' : 'พจน์หลังบวก (kb)');
  }

  // --- 5.2 Quadratic Algebra Tiles / Area Model ---
  function renderSVG_T2(svg, legend) {
    var d = state.t2;
    var res = factorQuadratic(d.a, d.b, d.c);
    var mask = shouldMaskLabels();

    if (!res || !res.factorable) {
      svg.appendChild(svgEl('rect', {
        x: 80, y: 95, width: 560, height: 210, rx: 16,
        fill: 'rgba(217, 119, 6, 0.10)', stroke: '#D97706', 'stroke-width': '2', 'stroke-dasharray': '8 6'
      }));
      svg.appendChild(svgEl('text', {
        x: 360, y: 182, 'text-anchor': 'middle', fill: 'var(--svg-label)', 'font-size': '20', 'font-weight': '700'
      }, 'ไม่สามารถจัดเป็นสี่เหลี่ยมผืนผ้าจำนวนเต็มได้'));
      svg.appendChild(svgEl('text', {
        x: 360, y: 218, 'text-anchor': 'middle', fill: 'var(--svg-sub)', 'font-size': '15'
      }, 'ค่าดิสคริมิแนนต์ b² − 4ac = ' + (res ? res.disc : '') + ' ไม่ใช่กำลังสองสมบูรณ์'));
      svg.appendChild(svgEl('text', {
        x: 360, y: 252, 'text-anchor': 'middle', fill: '#2563EB', 'font-size': '14', 'font-weight': '600'
      }, 'กด "สุ่มโจทย์เลขลงตัว" หรือเลือกโจทย์ตัวอย่างด้านขวาเพื่อดูภาพ Algebra Tiles'));
      return;
    }

    // Decide whether to draw Algebra Tiles or 4-quadrant Box Area Model
    var tooLargeForTiles = (res.r + Math.abs(res.p) > 9) || (res.s + Math.abs(res.q) > 9);
    if (d.view === 'box' || tooLargeForTiles) {
      renderSVG_T2_Box(svg, legend, res, mask);
    } else {
      renderSVG_T2_Tiles(svg, legend, res, mask, d.assembled);
    }
  }

  function renderSVG_T2_Tiles(svg, legend, res, mask, assembled) {
    var r = res.r, p = res.p, s = res.s, q = res.q;
    var absP = Math.abs(p), absQ = Math.abs(q);

    // Tile dimensions
    var u = 22; // unit square size
    var X = 54; // x-length
    var gapTile = assembled ? 3 : 10;
    var gapGroup = assembled ? 4 : 26;

    // Calculate total width (columns = r of X, plus absP of u) and height (rows = s of X, plus absQ of u)
    var colXWidth = r * X + Math.max(0, r - 1) * gapTile;
    var colUWidth = absP > 0 ? (absP * u + Math.max(0, absP - 1) * gapTile) : 0;
    var totalW = colXWidth + (absP > 0 ? gapGroup + colUWidth : 0);

    var rowXHeight = s * X + Math.max(0, s - 1) * gapTile;
    var rowUHeight = absQ > 0 ? (absQ * u + Math.max(0, absQ - 1) * gapTile) : 0;
    var totalH = rowXHeight + (absQ > 0 ? gapGroup + rowUHeight : 0);

    // Scale down gently if exceeds viewport
    var scale = Math.min(1, 500 / Math.max(1, totalW), 265 / Math.max(1, totalH));
    var ox = (720 - totalW * scale) / 2 + 18;
    var oy = (400 - totalH * scale) / 2 + 12;

    var g = svgEl('g', { transform: 'translate(' + ox + ',' + oy + ') scale(' + scale + ')' });
    svg.appendChild(g);

    // 1) x^2 tiles (r cols x s rows)
    for (var ci = 0; ci < r; ci++) {
      for (var ri = 0; ri < s; ri++) {
        var tx = ci * (X + gapTile);
        var ty = ri * (X + gapTile);
        g.appendChild(svgEl('rect', {
          x: tx, y: ty, width: X, height: X, rx: 6,
          fill: '#2563EB', stroke: '#1E40AF', 'stroke-width': '1.8'
        }));
        g.appendChild(svgEl('text', {
          x: tx + X / 2, y: ty + X / 2 + 6,
          'text-anchor': 'middle', fill: '#FFFFFF', 'font-size': '15', 'font-weight': '700'
        }, 'x²'));
      }
    }

    // 2) Right x-tiles (absP cols x s rows) -> sign is sign(p)
    var rightStartX = colXWidth + gapGroup;
    var pNeg = p < 0;
    var pFill = pNeg ? '#F97316' : '#10B981';
    var pStroke = pNeg ? '#C2410C' : '#047857';
    for (var pi = 0; pi < absP; pi++) {
      for (var si = 0; si < s; si++) {
        var rx = rightStartX + pi * (u + gapTile);
        var ry = si * (X + gapTile);
        g.appendChild(svgEl('rect', {
          x: rx, y: ry, width: u, height: X, rx: 5,
          fill: pFill, stroke: pStroke, 'stroke-width': '1.6'
        }));
        g.appendChild(svgEl('text', {
          x: rx + u / 2, y: ry + X / 2 + 5,
          'text-anchor': 'middle', fill: '#FFFFFF', 'font-size': '11', 'font-weight': '700'
        }, pNeg ? '−x' : '+x'));
      }
    }

    // 3) Bottom x-tiles (r cols x absQ rows) -> sign is sign(q)
    var botStartY = rowXHeight + gapGroup;
    var qNeg = q < 0;
    var qFill = qNeg ? '#F97316' : '#10B981';
    var qStroke = qNeg ? '#C2410C' : '#047857';
    for (var ci2 = 0; ci2 < r; ci2++) {
      for (var qi = 0; qi < absQ; qi++) {
        var bx = ci2 * (X + gapTile);
        var by = botStartY + qi * (u + gapTile);
        g.appendChild(svgEl('rect', {
          x: bx, y: by, width: X, height: u, rx: 5,
          fill: qFill, stroke: qStroke, 'stroke-width': '1.6'
        }));
        g.appendChild(svgEl('text', {
          x: bx + X / 2, y: by + u / 2 + 4,
          'text-anchor': 'middle', fill: '#FFFFFF', 'font-size': '11', 'font-weight': '700'
        }, qNeg ? '−x' : '+x'));
      }
    }

    // 4) Unit 1-tiles (absP cols x absQ rows) -> sign is sign(p*q)
    var cNeg = (p * q) < 0;
    var cFill = cNeg ? '#EF4444' : '#F59E0B';
    var cStroke = cNeg ? '#B91C1C' : '#B45309';
    for (var pi2 = 0; pi2 < absP; pi2++) {
      for (var qi2 = 0; qi2 < absQ; qi2++) {
        var ux = rightStartX + pi2 * (u + gapTile);
        var uy = botStartY + qi2 * (u + gapTile);
        g.appendChild(svgEl('rect', {
          x: ux, y: uy, width: u, height: u, rx: 4,
          fill: cFill, stroke: cStroke, 'stroke-width': '1.5'
        }));
        g.appendChild(svgEl('text', {
          x: ux + u / 2, y: uy + u / 2 + 4,
          'text-anchor': 'middle', fill: '#FFFFFF', 'font-size': '10', 'font-weight': '700'
        }, cNeg ? '−1' : '+1'));
      }
    }

    // Outer dimension brackets
    var topLabel = mask ? '?' : formatLinearPlain(r, p);
    var leftLabel = mask ? '?' : formatLinearPlain(s, q);
    drawBracketH(svg, ox, ox + totalW * scale, oy - 16, 'ด้านยาว: ' + topLabel, true, '#2563EB');
    drawBracketV(svg, ox - 18, oy, oy + totalH * scale, leftLabel, true, '#7C3AED');

    // Summary caption
    var midTerms = (r * q) + 'x + (' + (s * p) + 'x) = ' + (r * q + s * p) + 'x';
    svg.appendChild(svgEl('text', {
      x: 360, y: 386, 'text-anchor': 'middle', fill: 'var(--svg-sub)', 'font-size': '13.5', 'font-weight': '600'
    }, assembled ? ('รวมพจน์กลาง: ' + midTerms + ' · อ่านคำตอบจาก ด้านกว้าง × ด้านยาว') : 'แผ่นกระเบื้องแยกกลุ่มตามพจน์ — กด "จัดเรียงแล้ว" เพื่อประกอบเป็นสี่เหลี่ยมผืนผ้า'));

    addLegend(legend, '#2563EB', '+x²');
    addLegend(legend, '#10B981', '+x');
    addLegend(legend, '#F97316', '−x');
    addLegend(legend, '#F59E0B', '+1');
    addLegend(legend, '#EF4444', '−1');
  }

  function renderSVG_T2_Box(svg, legend, res, mask) {
    var r = res.r, p = res.p, s = res.s, q = res.q;
    var bx = 185, by = 82, w1 = 190, w2 = 160, h1 = 120, h2 = 105;

    var rxText = r === 1 ? 'x' : r + 'x';
    var sxText = s === 1 ? 'x' : s + 'x';
    var pText = p >= 0 ? ('+' + p) : ('−' + Math.abs(p));
    var qText = q >= 0 ? ('+' + q) : ('−' + Math.abs(q));

    // Quadrant 1: rs x^2
    var q1Term = (r * s === 1 ? '' : r * s) + 'x²';
    svg.appendChild(svgEl('rect', {
      x: bx, y: by, width: w1, height: h1, rx: 10,
      fill: 'rgba(37, 99, 235, 0.16)', stroke: '#2563EB', 'stroke-width': '2.5'
    }));
    svg.appendChild(svgEl('text', {
      x: bx + w1 / 2, y: by + h1 / 2 + 8, 'text-anchor': 'middle',
      fill: '#1D4ED8', 'font-size': '24', 'font-weight': '700'
    }, q1Term));

    // Quadrant 2: s*p x
    var sp = s * p;
    var q2Color = sp < 0 ? '#EA580C' : '#059669';
    var q2Fill = sp < 0 ? 'rgba(234, 88, 12, 0.15)' : 'rgba(5, 150, 105, 0.15)';
    svg.appendChild(svgEl('rect', {
      x: bx + w1 + 8, y: by, width: w2, height: h1, rx: 10,
      fill: q2Fill, stroke: q2Color, 'stroke-width': '2.5'
    }));
    svg.appendChild(svgEl('text', {
      x: bx + w1 + 8 + w2 / 2, y: by + h1 / 2 + 8, 'text-anchor': 'middle',
      fill: q2Color, 'font-size': '22', 'font-weight': '700'
    }, (sp < 0 ? '−' : '+') + (Math.abs(sp) === 1 ? '' : Math.abs(sp)) + 'x'));

    // Quadrant 3: r*q x
    var rq = r * q;
    var q3Color = rq < 0 ? '#EA580C' : '#059669';
    var q3Fill = rq < 0 ? 'rgba(234, 88, 12, 0.15)' : 'rgba(5, 150, 105, 0.15)';
    svg.appendChild(svgEl('rect', {
      x: bx, y: by + h1 + 8, width: w1, height: h2, rx: 10,
      fill: q3Fill, stroke: q3Color, 'stroke-width': '2.5'
    }));
    svg.appendChild(svgEl('text', {
      x: bx + w1 / 2, y: by + h1 + 8 + h2 / 2 + 8, 'text-anchor': 'middle',
      fill: q3Color, 'font-size': '22', 'font-weight': '700'
    }, (rq < 0 ? '−' : '+') + (Math.abs(rq) === 1 ? '' : Math.abs(rq)) + 'x'));

    // Quadrant 4: p*q
    var pq = p * q;
    var q4Color = pq < 0 ? '#DC2626' : '#D97706';
    var q4Fill = pq < 0 ? 'rgba(220, 38, 38, 0.15)' : 'rgba(217, 119, 6, 0.15)';
    svg.appendChild(svgEl('rect', {
      x: bx + w1 + 8, y: by + h1 + 8, width: w2, height: h2, rx: 10,
      fill: q4Fill, stroke: q4Color, 'stroke-width': '2.5'
    }));
    svg.appendChild(svgEl('text', {
      x: bx + w1 + 8 + w2 / 2, y: by + h1 + 8 + h2 / 2 + 8, 'text-anchor': 'middle',
      fill: q4Color, 'font-size': '22', 'font-weight': '700'
    }, (pq < 0 ? '−' : '+') + Math.abs(pq)));

    // Edge labels
    drawBracketH(svg, bx, bx + w1, by - 14, mask ? '?' : rxText, true, '#2563EB');
    drawBracketH(svg, bx + w1 + 8, bx + w1 + 8 + w2, by - 14, mask ? '?' : pText, true, q2Color);
    drawBracketV(svg, bx - 16, by, by + h1, mask ? '?' : sxText, true, '#7C3AED');
    drawBracketV(svg, bx - 16, by + h1 + 8, by + h1 + 8 + h2, mask ? '?' : qText, true, q3Color);

    svg.appendChild(svgEl('text', {
      x: 360, y: 360, 'text-anchor': 'middle', fill: 'var(--svg-sub)', 'font-size': '14', 'font-weight': '600'
    }, 'พจน์กลางรวมแนวทแยง: (' + rq + 'x) + (' + sp + 'x) = ' + (rq + sp) + 'x'));

    addLegend(legend, '#2563EB', 'พจน์กำลังสอง (ax²)');
    addLegend(legend, '#059669', 'พจน์กลางบวก (+x)');
    addLegend(legend, '#EA580C', 'พจน์กลางลบ (−x)');
    addLegend(legend, '#D97706', 'ค่าคงตัวบวก (+c)');
    addLegend(legend, '#DC2626', 'ค่าคงตัวลบ (−c)');
  }

  // --- 5.3 Perfect Square Area Model ---
  function renderSVG_T3(svg, legend) {
    var d = state.t3;
    var mask = shouldMaskLabels();
    var aSym = d.k === 1 ? 'x' : d.k + 'x';
    var aSqSym = (d.k * d.k === 1 ? '' : d.k * d.k) + 'x²';
    var abSym = (d.k * d.b) + 'x';
    var bSqNum = d.b * d.b;

    var totalSide = 250;
    var ox = 235, oy = 74;

    if (d.sign === '+') {
      var ratioA = d.aVis / (d.aVis + d.b);
      var lenA = Math.max(105, Math.min(185, totalSide * ratioA));
      var lenB = totalSide - lenA;
      var gap = d.highlightTrap ? 8 : 3;

      // a^2
      svg.appendChild(svgEl('rect', {
        x: ox, y: oy, width: lenA, height: lenA, rx: 8,
        fill: 'rgba(37, 99, 235, 0.18)', stroke: '#2563EB', 'stroke-width': '2.5'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenA / 2, y: oy + lenA / 2 + 8, 'text-anchor': 'middle',
        fill: '#1D4ED8', 'font-size': '22', 'font-weight': '700'
      }, aSqSym));

      // top-right ab
      var abStroke = d.highlightTrap ? '#059669' : '#10B981';
      var abFill = d.highlightTrap ? 'rgba(5, 150, 105, 0.28)' : 'rgba(16, 185, 129, 0.16)';
      svg.appendChild(svgEl('rect', {
        x: ox + lenA + gap, y: oy, width: lenB, height: lenA, rx: 8,
        fill: abFill, stroke: abStroke, 'stroke-width': d.highlightTrap ? '3.5' : '2.2'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenA + gap + lenB / 2, y: oy + lenA / 2 + 7, 'text-anchor': 'middle',
        fill: '#047857', 'font-size': '18', 'font-weight': '700'
      }, '+' + abSym));

      // bottom-left ab
      svg.appendChild(svgEl('rect', {
        x: ox, y: oy + lenA + gap, width: lenA, height: lenB, rx: 8,
        fill: abFill, stroke: abStroke, 'stroke-width': d.highlightTrap ? '3.5' : '2.2'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenA / 2, y: oy + lenA + gap + lenB / 2 + 7, 'text-anchor': 'middle',
        fill: '#047857', 'font-size': '18', 'font-weight': '700'
      }, '+' + abSym));

      // bottom-right b^2
      svg.appendChild(svgEl('rect', {
        x: ox + lenA + gap, y: oy + lenA + gap, width: lenB, height: lenB, rx: 8,
        fill: 'rgba(217, 119, 6, 0.22)', stroke: '#D97706', 'stroke-width': '2.5'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenA + gap + lenB / 2, y: oy + lenA + gap + lenB / 2 + 7, 'text-anchor': 'middle',
        fill: '#B45309', 'font-size': '18', 'font-weight': '700'
      }, String(bSqNum)));

      // Side brackets
      drawBracketH(svg, ox, ox + lenA, oy - 14, mask ? '?' : aSym, true, '#2563EB');
      drawBracketH(svg, ox + lenA + gap, ox + lenA + gap + lenB, oy - 14, mask ? '?' : '+' + d.b, true, '#D97706');
      drawBracketV(svg, ox - 16, oy, oy + lenA, mask ? '?' : aSym, true, '#2563EB');
      drawBracketV(svg, ox - 16, oy + lenA + gap, oy + lenA + gap + lenB, mask ? '?' : '+' + d.b, true, '#D97706');

      if (d.highlightTrap) {
        svg.appendChild(svgEl('rect', {
          x: 525, y: 112, width: 175, height: 82, rx: 12,
          fill: 'rgba(5, 150, 105, 0.14)', stroke: '#059669', 'stroke-width': '2'
        }));
        svg.appendChild(svgEl('text', {
          x: 612, y: 140, 'text-anchor': 'middle', fill: '#047857', 'font-size': '14', 'font-weight': '700'
        }, 'จุดที่เด็กชอบลืม!'));
        svg.appendChild(svgEl('text', {
          x: 612, y: 164, 'text-anchor': 'middle', fill: 'var(--svg-label)', 'font-size': '14', 'font-weight': '600'
        }, 'มีชิ้นสีเขียว 2 ชิ้น'));
        svg.appendChild(svgEl('text', {
          x: 612, y: 184, 'text-anchor': 'middle', fill: '#047857', 'font-size': '14', 'font-weight': '700'
        }, 'รวมเป็น +2ab = +' + (2 * d.k * d.b) + 'x'));
      }

      svg.appendChild(svgEl('text', {
        x: 360, y: 382, 'text-anchor': 'middle', fill: 'var(--svg-sub)', 'font-size': '14', 'font-weight': '600'
      }, 'พื้นที่รวม 4 ชิ้น = ' + aSqSym + ' + ' + abSym + ' + ' + abSym + ' + ' + bSqNum + ' = ' + aSqSym + ' + ' + (2 * d.k * d.b) + 'x + ' + bSqNum));

      addLegend(legend, '#2563EB', 'พื้นที่ a²');
      addLegend(legend, '#059669', 'พจน์กลาง 2 ชิ้น (ab + ab = 2ab)');
      addLegend(legend, '#D97706', 'พื้นที่ b²');
    } else {
      // (a - b)^2 geometric view inside a x a square
      var safeB = Math.min(d.b, d.aVis - 1);
      var lenB2 = Math.max(58, Math.min(115, totalSide * (safeB / d.aVis)));
      var lenRem = totalSide - lenB2;

      // Full a x a outline
      svg.appendChild(svgEl('rect', {
        x: ox, y: oy, width: totalSide, height: totalSide, rx: 10,
        fill: 'none', stroke: 'var(--border-strong)', 'stroke-width': '2', 'stroke-dasharray': '6 4'
      }));

      // Inner target square (a-b)^2
      svg.appendChild(svgEl('rect', {
        x: ox, y: oy, width: lenRem, height: lenRem, rx: 8,
        fill: 'rgba(37, 99, 235, 0.20)', stroke: '#2563EB', 'stroke-width': '3'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenRem / 2, y: oy + lenRem / 2 + 7, 'text-anchor': 'middle',
        fill: '#1D4ED8', 'font-size': '19', 'font-weight': '700'
      }, mask ? '?' : '(' + aSym + ' − ' + d.b + ')²'));

      // Right strip subtracted: b*(a-b)
      var sFill = d.highlightTrap ? 'rgba(234, 88, 12, 0.25)' : 'rgba(234, 88, 12, 0.14)';
      svg.appendChild(svgEl('rect', {
        x: ox + lenRem, y: oy, width: lenB2, height: lenRem, rx: 4,
        fill: sFill, stroke: '#EA580C', 'stroke-width': d.highlightTrap ? '3' : '2', 'stroke-dasharray': '6 4'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenRem + lenB2 / 2, y: oy + lenRem / 2 + 6, 'text-anchor': 'middle',
        fill: '#C2410C', 'font-size': '15', 'font-weight': '700'
      }, 'ตัดออก'));

      // Bottom strip subtracted: b*(a-b)
      svg.appendChild(svgEl('rect', {
        x: ox, y: oy + lenRem, width: lenRem, height: lenB2, rx: 4,
        fill: sFill, stroke: '#EA580C', 'stroke-width': d.highlightTrap ? '3' : '2', 'stroke-dasharray': '6 4'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenRem / 2, y: oy + lenRem + lenB2 / 2 + 6, 'text-anchor': 'middle',
        fill: '#C2410C', 'font-size': '15', 'font-weight': '700'
      }, 'ตัดออก'));

      // Corner b^2 (subtracted twice -> add back +b^2)
      svg.appendChild(svgEl('rect', {
        x: ox + lenRem, y: oy + lenRem, width: lenB2, height: lenB2, rx: 6,
        fill: 'rgba(217, 119, 6, 0.28)', stroke: '#D97706', 'stroke-width': '2.5'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + lenRem + lenB2 / 2, y: oy + lenRem + lenB2 / 2 + 6, 'text-anchor': 'middle',
        fill: '#B45309', 'font-size': '16', 'font-weight': '700'
      }, '+' + bSqNum));

      drawBracketH(svg, ox, ox + lenRem, oy - 14, mask ? '?' : (aSym + ' − ' + d.b), true, '#2563EB');
      drawBracketH(svg, ox + lenRem, ox + totalSide, oy - 14, mask ? '?' : String(d.b), true, '#EA580C');
      drawBracketV(svg, ox - 16, oy, oy + totalSide, mask ? '?' : aSym, true, '#0F172A');

      if (d.highlightTrap) {
        svg.appendChild(svgEl('rect', {
          x: 515, y: 105, width: 190, height: 105, rx: 12,
          fill: 'rgba(234, 88, 12, 0.13)', stroke: '#EA580C', 'stroke-width': '2'
        }));
        svg.appendChild(svgEl('text', {
          x: 610, y: 132, 'text-anchor': 'middle', fill: '#C2410C', 'font-size': '13.5', 'font-weight': '700'
        }, 'ทำไมจึง −2ab แล้ว +b² ?'));
        svg.appendChild(svgEl('text', {
          x: 610, y: 156, 'text-anchor': 'middle', fill: 'var(--svg-label)', 'font-size': '13'
        }, 'ตัดแถบ ab ออก 2 แถบ'));
        svg.appendChild(svgEl('text', {
          x: 610, y: 176, 'text-anchor': 'middle', fill: 'var(--svg-label)', 'font-size': '13'
        }, 'มุม b² ถูกตัดซ้ำ 2 รอบ'));
        svg.appendChild(svgEl('text', {
          x: 610, y: 196, 'text-anchor': 'middle', fill: '#B45309', 'font-size': '13.5', 'font-weight': '700'
        }, 'จึงต้องบวก +' + bSqNum + ' คืน 1 รอบ'));
      }

      svg.appendChild(svgEl('text', {
        x: 360, y: 382, 'text-anchor': 'middle', fill: 'var(--svg-sub)', 'font-size': '14', 'font-weight': '600'
      }, aSqSym + ' − 2(' + aSym + ')(' + d.b + ') + ' + bSqNum + ' = (' + aSym + ' − ' + d.b + ')²'));

      addLegend(legend, '#2563EB', 'พื้นที่เหลือ (a − b)²');
      addLegend(legend, '#EA580C', 'แถบที่ตัดออก (−2ab)');
      addLegend(legend, '#D97706', 'มุมที่ถูกตัดซ้ำ (+b² คืน)');
    }
  }

  // --- 5.4 Difference of Squares Cut–Rotate–Slide Animation (0%–100%) ---
  function renderSVG_T4(svg, legend) {
    var d = state.t4;
    var mask = shouldMaskLabels();
    var pct = d.animPct; // 0..100
    var aSym = d.k === 1 ? 'x' : d.k + 'x';
    var bVal = Math.min(d.b, d.aVis - 1);

    // Geometry scale
    var S = 220; // length of a in px
    var B = Math.max(54, Math.min(115, S * (bVal / d.aVis))); // length of b in px
    var AminusB = S - B;

    // Center nicely for final rectangle width (S + B)
    var ox = 175;
    var oy = 86;

    // Phase 1: 0..25% -> corner b^2 fades/lifts out
    var p1 = Math.min(1, pct / 25);
    // Phase 2: 25..85% -> bottom-left piece detaches, rotates -90 deg, translates to right of top piece
    var p2 = Math.max(0, Math.min(1, (pct - 25) / 60));
    var e2 = easeInOut(p2);
    // Phase 3: 85..100% -> snap & highlight final (a-b)(a+b) brackets
    var p3 = Math.max(0, Math.min(1, (pct - 85) / 15));

    // Piece 1 (Top rectangle: width = S (a), height = AminusB (a - b))
    svg.appendChild(svgEl('rect', {
      x: ox, y: oy, width: S, height: AminusB, rx: 6,
      fill: 'rgba(37, 99, 235, 0.22)', stroke: '#2563EB', 'stroke-width': '2.5'
    }));
    svg.appendChild(svgEl('text', {
      x: ox + S / 2, y: oy + AminusB / 2 + 6, 'text-anchor': 'middle',
      fill: '#1D4ED8', 'font-size': '16', 'font-weight': '700'
    }, mask ? 'ชิ้นที่ 1' : aSym + '(' + aSym + ' − ' + d.b + ')'));

    // Corner b^2 (initially at ox + AminusB, oy + AminusB, size B x B)
    if (p1 < 0.99) {
      var lift = p1 * 48;
      var op = Math.max(0, 1 - p1 * 1.15);
      var gCorner = svgEl('g', {
        transform: 'translate(' + (ox + AminusB + lift) + ',' + (oy + AminusB + lift * 0.6) + ')',
        opacity: op.toFixed(2)
      });
      gCorner.appendChild(svgEl('rect', {
        x: 0, y: 0, width: B, height: B, rx: 6,
        fill: 'rgba(220, 38, 38, 0.20)', stroke: '#DC2626', 'stroke-width': '2.2', 'stroke-dasharray': '6 4'
      }));
      gCorner.appendChild(svgEl('text', {
        x: B / 2, y: B / 2 + 6, 'text-anchor': 'middle',
        fill: '#DC2626', 'font-size': '16', 'font-weight': '700'
      }, '−' + (d.b * d.b)));
      svg.appendChild(gCorner);
    }

    // Piece 2 (Initially bottom-left: width = AminusB, height = B, center at (ox + AminusB/2, oy + AminusB + B/2))
    // Target after -90 deg rotation: right of Piece 1, occupying x=[ox + S, ox + S + B], y=[oy, oy + AminusB]
    // Target center: (ox + S + B/2, oy + AminusB/2)
    var c1x = ox + AminusB / 2;
    var c1y = oy + AminusB + B / 2;
    var c2x = ox + S + B / 2;
    var c2y = oy + AminusB / 2;

    // Arc lift during mid-flight
    var arcY = Math.sin(e2 * Math.PI) * 35;
    var curCx = c1x + (c2x - c1x) * e2;
    var curCy = c1y + (c2y - c1y) * e2 + arcY;
    var angle = -90 * e2;

    var gPiece2 = svgEl('g', {
      transform: 'translate(' + curCx.toFixed(1) + ',' + curCy.toFixed(1) + ') rotate(' + angle.toFixed(1) + ')'
    });
    gPiece2.appendChild(svgEl('rect', {
      x: -AminusB / 2, y: -B / 2, width: AminusB, height: B, rx: 6,
      fill: 'rgba(5, 150, 105, 0.24)', stroke: '#059669', 'stroke-width': '2.5'
    }));
    gPiece2.appendChild(svgEl('text', {
      x: 0, y: 6, 'text-anchor': 'middle',
      fill: '#047857', 'font-size': '15', 'font-weight': '700',
      transform: 'rotate(' + (-angle).toFixed(1) + ')'
    }, mask ? 'ชิ้นที่ 2' : d.b + '(' + aSym + ' − ' + d.b + ')'));
    svg.appendChild(gPiece2);

    // Scissors cut indicator between 10% and 35%
    if (pct >= 8 && pct <= 38) {
      svg.appendChild(svgEl('line', {
        x1: ox - 10, y1: oy + AminusB, x2: ox + AminusB + 14, y2: oy + AminusB,
        stroke: '#D97706', 'stroke-width': '3', 'stroke-dasharray': '6 5'
      }));
      svg.appendChild(svgEl('text', {
        x: ox + AminusB + 22, y: oy + AminusB + 5,
        fill: '#D97706', 'font-size': '14', 'font-weight': '700'
      }, '✂ ตัดตามแนวนี้'));
    }

    // Dynamic Dimension Brackets
    if (p2 < 0.35) {
      drawBracketH(svg, ox, ox + S, oy - 14, mask ? '?' : aSym, true, '#2563EB');
      drawBracketV(svg, ox - 16, oy, oy + S, mask ? '?' : aSym, true, '#0F172A');
    } else {
      drawBracketH(svg, ox, ox + S, oy - 14, mask ? '?' : aSym, true, '#2563EB');
      drawBracketV(svg, ox - 16, oy, oy + AminusB, mask ? '?' : (aSym + ' − ' + d.b), true, '#7C3AED');
    }

    if (p2 > 0.72) {
      drawBracketH(svg, ox + S, ox + S + B, oy - 14, mask ? '?' : ('+' + d.b), true, '#059669');
      drawBracketH(svg, ox, ox + S + B, oy + AminusB + 22,
        'ด้านยาวใหม่ = ' + (mask ? '?' : (aSym + ' + ' + d.b)), false, '#0F172A');
    }

    // Stage indicator text
    var stageMsg = '';
    if (pct < 25) stageMsg = 'ขั้นที่ 1: เริ่มจากสี่เหลี่ยมจัตุรัส a² แล้วเจาะมุม b² ออก';
    else if (pct < 85) stageMsg = 'ขั้นที่ 2: ตัดชิ้นสีเขียวด้านล่าง หมุน 90° แล้วย้ายไปต่อด้านขวา';
    else stageMsg = 'ขั้นที่ 3: ได้สี่เหลี่ยมผืนผ้าขนาด (a − b) × (a + b) พอดี!';

    svg.appendChild(svgEl('text', {
      x: 360, y: 382, 'text-anchor': 'middle', fill: p3 > 0.5 ? '#059669' : 'var(--svg-sub)',
      'font-size': '14.5', 'font-weight': '700'
    }, stageMsg));

    addLegend(legend, '#2563EB', 'ชิ้นที่ 1: a(a − b)');
    addLegend(legend, '#059669', 'ชิ้นที่ 2 (ตัด–หมุน–ย้าย): b(a − b)');
    addLegend(legend, '#DC2626', 'มุมที่เจาะออก (−b²)');
  }

  function addLegend(container, color, label) {
    var item = document.createElement('span');
    item.className = 'legend-item';
    var sw = document.createElement('span');
    sw.className = 'legend-swatch';
    sw.style.background = color;
    item.appendChild(sw);
    item.appendChild(document.createTextNode(label));
    container.appendChild(item);
  }

  // ============================================================
  // Problem / Answer / Steps Data Builders per Tab
  // ============================================================
  function getCurrentProblemData() {
    if (state.tab === 't1') {
      var d = state.t1;
      var g = d.k;
      var c1 = g * d.a;
      var c2 = g * d.b;
      var polyTex = d.hasVar
        ? formatLeadTerm(c1, 'x^2') + formatNextTerm(c2, 'x')
        : formatLeadTerm(c1, 'x') + formatNextTerm(c2, '');
      var commonTex = d.hasVar ? (g === 1 ? 'x' : g + 'x') : String(g);
      var innerTex = formatLeadTerm(d.a, 'x') + formatNextTerm(d.b, '');
      var factoredTex = commonTex + '(' + innerTex + ')';
      return {
        title: 'แผนภาพพื้นที่สี่เหลี่ยมผืนผ้า: สมบัติการแจกแจง',
        polyTex: polyTex,
        factoredTex: factoredTex,
        factorable: true,
        subNote: 'ใช้สมบัติการแจกแจง ka + kb = k(a + b) โดยดึงตัวร่วมมาก (ห.ร.ม.) ออกนอกวงเล็บ',
        quizPrompt: 'จงแยกตัวประกอบของพหุนามต่อไปนี้โดยใช้สมบัติการแจกแจง:',
        quizHint: 'หา ห.ร.ม. ของ ' + Math.abs(c1) + ' และ ' + Math.abs(c2) + ' คือ ' + g + (d.hasVar ? ' และมีตัวแปรร่วมคือ x' : ' (ไม่มีตัวแปรร่วมในพจน์หลัง)'),
        steps: [
          {
            text: 'หา ห.ร.ม. ของสัมประสิทธิ์ทุกพจน์ (' + Math.abs(c1) + ' และ ' + Math.abs(c2) + ')',
            math: '\\text{ห.ร.ม.}(' + Math.abs(c1) + ',\\,' + Math.abs(c2) + ') = ' + g
          },
          {
            text: d.hasVar ? 'สังเกตตัวแปรร่วมที่ปรากฏทุกพจน์ (เลือกเลขชี้กำลังน้อยที่สุด)' : 'ตรวจสอบตัวแปรร่วมของทุกพจน์',
            math: d.hasVar ? '\\text{ตัวร่วมทั้งหมด} = ' + commonTex : '\\text{ไม่มีตัวแปรร่วม ดังนั้นตัวร่วม} = ' + g
          },
          {
            text: 'ดึงตัวร่วมออกนอกวงเล็บ แล้วนำแต่ละพจน์หารด้วยตัวร่วม',
            math: polyTex + ' = ' + factoredTex
          },
          {
            text: 'ตรวจคำตอบด้วยการคูณแจกแจงกลับเข้าไปในวงเล็บ',
            math: factoredTex + ' = ' + polyTex
          }
        ]
      };
    }

    if (state.tab === 't2') {
      var d2 = state.t2;
      var poly2 = formatQuadraticTex(d2.a, d2.b, d2.c);
      var res = factorQuadratic(d2.a, d2.b, d2.c);
      if (!res || !res.factorable) {
        return {
          title: 'Algebra Tiles / Area Model: พหุนามดีกรีสองตัวแปรเดียว',
          polyTex: poly2,
          factoredTex: '\\text{แยกตัวประกอบจำนวนเต็มไม่ได้}',
          factorable: false,
          subNote: 'ลองกดปุ่ม "สุ่มโจทย์เลขลงตัว" หรือเลือกโจทย์ตัวอย่างเพื่อดูการจัดเรียงแผ่นกระเบื้อง',
          quizPrompt: 'จงแยกตัวประกอบของพหุนามดีกรีสองต่อไปนี้:',
          quizHint: 'พหุนามนี้มี b² − 4ac = ' + (res ? res.disc : '') + ' ไม่ใช่กำลังสองสมบูรณ์ กดสุ่มโจทย์ใหม่ได้เลย',
          steps: [
            {
              text: 'ตรวจสอบค่าดิสคริมิแนนต์ b² − 4ac',
              math: 'b^2 - 4ac = (' + d2.b + ')^2 - 4(' + d2.a + ')(' + d2.c + ') = ' + (res ? res.disc : '')
            },
            {
              text: 'เนื่องจากไม่ใช่กำลังสองสมบูรณ์ของจำนวนเต็ม จึงแยกเป็นสองวงเล็บที่มีสัมประสิทธิ์เป็นจำนวนเต็มไม่ได้',
              math: poly2
            }
          ]
        };
      }

      var f1 = formatLinearFactor(res.r, res.p);
      var f2 = formatLinearFactor(res.s, res.q);
      var fac2 = f1 + f2;
      var isA1 = d2.a === 1;
      var steps2 = isA1 ? [
        {
          text: 'กรณี a = 1 ให้หาจำนวนเต็ม 2 จำนวนที่คูณกันได้ c และบวกกันได้ b',
          math: 'p \\times q = ' + d2.c + ', \\quad p + q = ' + d2.b
        },
        {
          text: 'คู่จำนวนที่สอดคล้องเงื่อนไขทั้งสองคือ ' + res.p + ' และ ' + res.q,
          math: '(' + res.p + ')(' + res.q + ') = ' + d2.c + ', \\quad (' + res.p + ') + (' + res.q + ') = ' + d2.b
        },
        {
          text: 'นำมาเขียนเป็นผลคูณของพหุนามดีกรีหนึ่งสองวงเล็บ (ตรงกับด้านกว้าง × ด้านยาวของแผ่นกระเบื้อง)',
          math: poly2 + ' = ' + fac2
        }
      ] : [
        {
          text: 'แยกพจน์หน้า ax² และพจน์หลัง c ออกเป็นคู่ตัวประกอบ',
          math: d2.a + 'x^2 = (' + formatLeadTerm(res.r, 'x') + ')(' + formatLeadTerm(res.s, 'x') + '), \\quad ' + d2.c + ' = (' + res.p + ')(' + res.q + ')'
        },
        {
          text: 'ตรวจสอบพจน์กลางโดยคูณใกล้×ใกล้ บวก ไกล×ไกล ให้เท่ากับ bx',
          math: '(' + (res.s * res.p) + 'x) + (' + (res.r * res.q) + 'x) = ' + formatLeadTerm(d2.b, 'x')
        },
        {
          text: 'เขียนคำตอบในรูปผลคูณสองวงเล็บตามด้านกว้าง × ด้านยาว',
          math: poly2 + ' = ' + fac2
        }
      ];

      return {
        title: 'Algebra Tiles / Area Model: พหุนามดีกรีสองตัวแปรเดียว',
        polyTex: poly2,
        factoredTex: fac2,
        factorable: true,
        subNote: isA1
          ? 'กรณี a = 1: หาสองจำนวนที่คูณกันได้ ' + d2.c + ' และบวกกันได้ ' + d2.b
          : 'กรณี a ≠ 1: จัดเรียงแผ่นกระเบื้องเป็นสี่เหลี่ยมผืนผ้าแล้วอ่านด้านกว้าง × ด้านยาว',
        quizPrompt: 'จงแยกตัวประกอบของพหุนามดีกรีสองตัวแปรเดียวต่อไปนี้:',
        quizHint: isA1
          ? 'หา 2 จำนวนที่คูณกันได้ ' + d2.c + ' และบวกกันได้ ' + d2.b
          : 'ลองแยก ' + d2.a + 'x² เป็น (' + formatLeadTerm(res.r, 'x') + ')(' + formatLeadTerm(res.s, 'x') + ') แล้วเช็คพจน์กลาง = ' + d2.b + 'x',
        steps: steps2
      };
    }

    if (state.tab === 't3') {
      var d3 = state.t3;
      var aCoef = d3.k * d3.k;
      var midCoef = (d3.sign === '+' ? 2 : -2) * d3.k * d3.b;
      var cCoef = d3.b * d3.b;
      var poly3 = formatQuadraticTex(aCoef, midCoef, cCoef);
      var frontTex = formatLeadTerm(d3.k, 'x');
      var fac3 = '(' + frontTex + (d3.sign === '+' ? ' + ' : ' - ') + d3.b + ')^2';
      var signWord = d3.sign === '+' ? ' + ' : ' - ';

      return {
        title: 'แผนภาพสี่เหลี่ยมจัตุรัส 4 ชิ้น: กำลังสองสมบูรณ์',
        polyTex: poly3,
        factoredTex: fac3,
        factorable: true,
        subNote: 'สูตร สสวท.: (หน้า)² ' + (d3.sign === '+' ? '+' : '−') + ' 2(หน้า)(หลัง) + (หลัง)² = (หน้า ' + (d3.sign === '+' ? '+' : '−') + ' หลัง)²',
        quizPrompt: 'จงแยกตัวประกอบพหุนามกำลังสองสมบูรณ์ต่อไปนี้:',
        quizHint: 'พจน์หน้าคือ ' + frontTex + ' พจน์หลังคือ ' + d3.b + ' อย่าลืมเช็คพจน์กลาง 2(หน้า)(หลัง) = ' + (2 * d3.k * d3.b) + 'x',
        steps: [
          {
            text: 'จัดพจน์หน้าและพจน์หลังให้อยู่ในรูปกำลังสอง',
            math: '(' + frontTex + ')^2' + signWord + Math.abs(midCoef) + 'x + (' + d3.b + ')^2'
          },
          {
            text: 'ตรวจสอบพจน์กลางว่าตรงกับ 2(หน้า)(หลัง) หรือไม่',
            math: '2(' + frontTex + ')(' + d3.b + ') = ' + (2 * d3.k * d3.b) + 'x \\quad \\checkmark'
          },
          {
            text: 'ยุบเข้าสูตรกำลังสองสมบูรณ์ตามเครื่องหมายของพจน์กลาง',
            math: poly3 + ' = ' + fac3
          }
        ]
      };
    }

    // Tab 5.4: Difference of Squares
    var d4 = state.t4;
    var a4 = d4.k * d4.k;
    var c4 = -(d4.b * d4.b);
    var poly4 = formatQuadraticTex(a4, 0, c4);
    var front4 = formatLeadTerm(d4.k, 'x');
    var fac4 = '(' + front4 + ' - ' + d4.b + ')(' + front4 + ' + ' + d4.b + ')';

    return {
      title: 'แอนิเมชันตัด–หมุน–ย้ายพื้นที่: ผลต่างของกำลังสอง',
      polyTex: poly4,
      factoredTex: fac4,
      factorable: true,
      subNote: 'สูตร สสวท.: (หน้า)² − (หลัง)² = (หน้า − หลัง)(หน้า + หลัง)',
      quizPrompt: 'จงแยกตัวประกอบพหุนามผลต่างของกำลังสองต่อไปนี้:',
      quizHint: 'มองเป็น (หน้า)² − (หลัง)² โดย หน้า = ' + front4 + ' และ หลัง = ' + d4.b,
      steps: [
        {
          text: 'จัดทั้งสองพจน์ให้อยู่ในรูปกำลังสองลบกัน (หน้า)² − (หลัง)²',
          math: poly4 + ' = (' + front4 + ')^2 - (' + d4.b + ')^2'
        },
        {
          text: 'เทียบสูตรผลต่างของกำลังสอง a² − b² = (a − b)(a + b) โดย a = ' + front4 + ', b = ' + d4.b,
          math: 'a = ' + front4 + ', \\quad b = ' + d4.b
        },
        {
          text: 'แทนค่าลงในสูตร (หน้า − หลัง)(หน้า + หลัง)',
          math: poly4 + ' = ' + fac4
        }
      ]
    };
  }

  // ============================================================
  // Master UI Render
  // ============================================================
  function renderAll() {
    var data = getCurrentProblemData();

    // Update tab buttons
    ['t1', 't2', 't3', 't4'].forEach(function (t) {
      var btn = document.getElementById('tab-' + t);
      if (btn) btn.classList.toggle('active', state.tab === t);
      var ctrl = document.getElementById('ctrl-' + t);
      if (ctrl) ctrl.classList.toggle('section-hidden', state.tab !== t);
    });

    // Update 3-step pills & panels
    [1, 2, 3].forEach(function (s) {
      var pill = document.getElementById('step-btn-' + s);
      if (pill) pill.classList.toggle('active', state.step === s);
      var panel = document.getElementById('panel-step-' + s);
      if (panel) panel.classList.toggle('section-hidden', state.step !== s);
    });

    var sideTitles = {
      1: 'ขั้นที่ 1: สำรวจพื้นที่และปรับค่าพารามิเตอร์',
      2: 'ขั้นที่ 2: ทายตัวประกอบ (ซ่อน/เฉลยคำตอบ)',
      3: 'ขั้นที่ 3: สรุปวิธีคิดทีละขั้น (มาตรฐาน สสวท.)'
    };
    document.getElementById('side-card-title').textContent = sideTitles[state.step];
    document.getElementById('visual-card-title').textContent = data.title;

    // Animation bar visibility (5.1 and 5.4)
    var animBar = document.getElementById('anim-bar');
    var showAnim = (state.tab === 't1' || state.tab === 't4');
    animBar.classList.toggle('section-hidden', !showAnim);
    if (showAnim) {
      document.getElementById('anim-label').textContent = state.tab === 't1'
        ? 'แยกบล็อก (0%) ↔ รวมบล็อก (100%)'
        : 'แอนิเมชันตัด–หมุน–ย้ายพื้นที่ (0%–100%)';
      syncAnimUI();
    }

    // Main equation banner
    var eqMain = document.getElementById('main-equation');
    eqMain.innerHTML = '';
    if (state.step === 2 && !state.revealed) {
      eqMain.appendChild(texSpan(data.polyTex + ' = '));
      var maskBtn = document.createElement('button');
      maskBtn.type = 'button';
      maskBtn.className = 'answer-mask';
      maskBtn.textContent = '? กดเพื่อเฉลย (Space)';
      maskBtn.addEventListener('click', toggleReveal);
      eqMain.appendChild(maskBtn);
    } else {
      renderTex(eqMain, data.polyTex + ' = ' + data.factoredTex, false);
    }
    document.getElementById('main-equation-sub').textContent = data.subNote;

    // Sync tab-specific info boxes & slider readouts
    syncTabControls(data);

    // Step 2 Quiz Panel
    document.getElementById('quiz-prompt-text').textContent = data.quizPrompt;
    var qBox = document.getElementById('quiz-answer-box');
    qBox.innerHTML = '';
    qBox.classList.toggle('revealed', state.revealed);
    if (state.revealed) {
      var badge = document.createElement('div');
      badge.style.fontSize = '0.82rem';
      badge.style.fontWeight = '700';
      badge.style.color = 'var(--emerald)';
      badge.textContent = '✓ เฉลยคำตอบ';
      qBox.appendChild(badge);
      var ansEl = document.createElement('div');
      ansEl.style.fontSize = '1.3rem';
      renderTex(ansEl, data.polyTex + ' = ' + data.factoredTex, false);
      qBox.appendChild(ansEl);
    } else {
      var qEl = document.createElement('div');
      qEl.style.fontSize = '1.25rem';
      renderTex(qEl, data.polyTex + ' = \\; ?', false);
      qBox.appendChild(qEl);
      var sub = document.createElement('div');
      sub.style.fontSize = '0.82rem';
      sub.style.color = 'var(--text-muted)';
      sub.textContent = 'ให้นักเรียนทายจากแผนภาพด้านซ้าย แล้วกดปุ่มเฉลย หรือกด Space / R';
      qBox.appendChild(sub);
    }
    var toggleBtn = document.getElementById('btn-quiz-toggle');
    toggleBtn.textContent = state.revealed ? '🙈 ซ่อนคำตอบ (Space / R)' : '👁️ เฉลยคำตอบ (Space / R)';
    var topRevealBtn = document.getElementById('btn-reveal-top');
    topRevealBtn.textContent = state.revealed ? '🙈 ซ่อนคำตอบ' : '👁️ เฉลยคำตอบ';

    var hintBox = document.getElementById('quiz-hint-box');
    hintBox.innerHTML = '<div class="callout-title">💡 แนวคิดช่วยใบ้หน้าชั้นเรียน</div><div>' + data.quizHint + '</div>';

    // Step 3 Summary Steps
    var stepsWrap = document.getElementById('steps-container');
    stepsWrap.innerHTML = '';
    data.steps.forEach(function (st, idx) {
      var item = document.createElement('div');
      item.className = 'step-item';
      var b = document.createElement('div');
      b.className = 'step-badge';
      b.textContent = String(idx + 1);
      var content = document.createElement('div');
      content.className = 'step-content';
      var txt = document.createElement('div');
      txt.textContent = st.text;
      var m = document.createElement('div');
      m.className = 'step-math';
      renderTex(m, st.math, false);
      content.appendChild(txt);
      content.appendChild(m);
      item.appendChild(b);
      item.appendChild(content);
      stepsWrap.appendChild(item);
    });

    // Render SVG
    renderSVG();
  }

  function syncTabControls(data) {
    // 5.1
    document.getElementById('val-t1-k').textContent = String(state.t1.k);
    document.getElementById('val-t1-a').textContent = String(state.t1.a);
    document.getElementById('val-t1-b').textContent = String(state.t1.b);
    document.getElementById('sl-t1-k').value = String(state.t1.k);
    document.getElementById('sl-t1-a').value = String(state.t1.a);
    document.getElementById('sl-t1-b').value = String(state.t1.b);
    var btnVar = document.getElementById('btn-t1-var');
    btnVar.classList.toggle('on', state.t1.hasVar);
    btnVar.textContent = state.t1.hasVar ? 'มีตัวแปรร่วม x' : 'ดึงเฉพาะตัวเลข';
    var c1 = state.t1.k * state.t1.a;
    var c2 = Math.abs(state.t1.k * state.t1.b);
    var realGcd = gcd(c1, c2);
    document.getElementById('t1-gcd-info').innerHTML =
      '<div class="callout-title">🔍 ตัวร่วมมาก (ห.ร.ม.)</div>' +
      '<div>ห.ร.ม. ของ ' + c1 + ' และ ' + c2 + ' คือ <strong>' + realGcd + '</strong>' +
      (state.t1.hasVar ? ' · ตัวแปรร่วมคือ <strong>x</strong>' : '') +
      '</div>';

    // 5.2
    document.getElementById('t2-case-a1').classList.toggle('active', state.t2.mode === 'a1');
    document.getElementById('t2-case-anot1').classList.toggle('active', state.t2.mode === 'anot1');
    document.getElementById('t2-view-tiles').classList.toggle('active', state.t2.view === 'tiles');
    document.getElementById('t2-view-box').classList.toggle('active', state.t2.view === 'box');
    document.getElementById('t2-assemble-row').classList.toggle('section-hidden', state.t2.view !== 'tiles');
    var btnAss = document.getElementById('btn-t2-assemble');
    btnAss.classList.toggle('on', state.t2.assembled);
    btnAss.textContent = state.t2.assembled ? 'จัดเรียงแล้ว' : 'กระจายแผ่น';
    document.getElementById('val-t2-a').textContent = String(state.t2.a);
    document.getElementById('val-t2-b').textContent = String(state.t2.b);
    document.getElementById('val-t2-c').textContent = String(state.t2.c);
    document.getElementById('sl-t2-a').value = String(state.t2.a);
    document.getElementById('sl-t2-b').value = String(state.t2.b);
    document.getElementById('sl-t2-c').value = String(state.t2.c);

    var t2Box = document.getElementById('t2-status-box');
    if (data.factorable) {
      t2Box.className = 'callout success';
      t2Box.innerHTML = '<div class="callout-title">✓ แยกตัวประกอบลงตัว</div><div>' + data.subNote + '</div>';
    } else {
      t2Box.className = 'callout warn';
      t2Box.innerHTML = '<div class="callout-title">⚠️ แยกเป็นจำนวนเต็มไม่ได้</div><div>ปรับสไลเดอร์ b, c หรือกดปุ่ม <strong>สุ่มโจทย์เลขลงตัว</strong> ด้านบน</div>';
    }

    // 5.3
    document.getElementById('t3-sign-plus').classList.toggle('active', state.t3.sign === '+');
    document.getElementById('t3-sign-minus').classList.toggle('active', state.t3.sign === '-');
    document.getElementById('val-t3-k').textContent = String(state.t3.k);
    document.getElementById('val-t3-a').textContent = String(state.t3.aVis);
    document.getElementById('val-t3-b').textContent = String(state.t3.b);
    document.getElementById('sl-t3-k').value = String(state.t3.k);
    document.getElementById('sl-t3-a').value = String(state.t3.aVis);
    document.getElementById('sl-t3-b').value = String(state.t3.b);
    var btnTrap = document.getElementById('btn-t3-trap');
    btnTrap.classList.toggle('on', state.t3.highlightTrap);
    btnTrap.textContent = state.t3.highlightTrap ? 'กำลังเน้น 2ab' : 'ปิดการเน้น';
    var frontName = state.t3.k === 1 ? 'x' : state.t3.k + 'x';
    document.getElementById('t3-trap-box').innerHTML =
      '<div class="callout-title">⚠️ จุดที่นักเรียนมักผิดพลาด</div>' +
      '<div>มักเขียนผิดว่า (' + frontName + ' ' + (state.t3.sign === '+' ? '+' : '−') + ' ' + state.t3.b + ')² = ' +
      (state.t3.k * state.t3.k === 1 ? '' : state.t3.k * state.t3.k) + 'x² + ' + (state.t3.b * state.t3.b) +
      ' โดยลืมพจน์กลาง <strong>' + (state.t3.sign === '+' ? '+' : '−') + (2 * state.t3.k * state.t3.b) + 'x</strong> จากชิ้นพื้นที่ 2ab!</div>';

    // 5.4
    document.getElementById('val-t4-k').textContent = String(state.t4.k);
    document.getElementById('val-t4-a').textContent = String(state.t4.aVis);
    document.getElementById('val-t4-b').textContent = String(state.t4.b);
    document.getElementById('sl-t4-k').value = String(state.t4.k);
    document.getElementById('sl-t4-a').value = String(state.t4.aVis);
    document.getElementById('sl-t4-b').value = String(state.t4.b);
    document.getElementById('t4-proof-note').innerHTML =
      '<div class="callout-title">✂ ที่มาของสูตรด้วยตาเปล่า</div>' +
      '<div>เลื่อนแถบแอนิเมชัน <strong>0% → 100%</strong> เพื่อดูการเจาะมุม b² ออก แล้วตัดชิ้นด้านล่างหมุน 90° ไปต่อเป็นสี่เหลี่ยมผืนผ้าขนาด (a − b)(a + b)</div>';
  }

  // ============================================================
  // Populate Preset Chips
  // ============================================================
  function buildPresets() {
    // 5.1
    var p1 = document.getElementById('presets-t1');
    p1.innerHTML = '';
    PRESETS.t1.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', function () {
        state.t1.k = item.k;
        state.t1.a = item.a;
        state.t1.b = item.b;
        state.t1.hasVar = item.hasVar;
        state.revealed = false;
        renderAll();
      });
      p1.appendChild(btn);
    });

    // 5.2
    buildT2Presets();

    // 5.3
    var p3 = document.getElementById('presets-t3');
    p3.innerHTML = '';
    PRESETS.t3.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', function () {
        state.t3.sign = item.sign;
        state.t3.k = item.k;
        state.t3.aVis = item.aVis;
        state.t3.b = item.b;
        state.revealed = false;
        renderAll();
      });
      p3.appendChild(btn);
    });

    // 5.4
    var p4 = document.getElementById('presets-t4');
    p4.innerHTML = '';
    PRESETS.t4.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', function () {
        state.t4.k = item.k;
        state.t4.aVis = item.aVis;
        state.t4.b = item.b;
        state.revealed = false;
        renderAll();
      });
      p4.appendChild(btn);
    });
  }

  function buildT2Presets() {
    var p2 = document.getElementById('presets-t2');
    p2.innerHTML = '';
    var list = state.t2.mode === 'a1' ? PRESETS.t2_a1 : PRESETS.t2_anot1;
    list.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', function () {
        state.t2.a = item.a;
        state.t2.b = item.b;
        state.t2.c = item.c;
        state.revealed = false;
        renderAll();
      });
      p2.appendChild(btn);
    });
  }

  // ============================================================
  // Random Clean-Integer Problem Generator
  // ============================================================
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function randomizeCurrentTab() {
    stopAnim();
    state.revealed = false;
    if (state.tab === 't1') {
      var k = randInt(2, 6);
      var a = randInt(1, 5);
      var b = randInt(1, 5) * (Math.random() < 0.35 ? -1 : 1);
      // Ensure gcd(a, |b|) == 1 so k is the true GCD
      while (gcd(a, Math.abs(b)) !== 1) {
        b = randInt(1, 5) * (b < 0 ? -1 : 1);
        if (a === 1) break;
        if (Math.random() < 0.5) a = 1;
      }
      state.t1.k = k;
      state.t1.a = a;
      state.t1.b = b;
      state.t1.hasVar = Math.random() < 0.65;
    } else if (state.tab === 't2') {
      var r = state.t2.mode === 'a1' ? 1 : randInt(2, 3);
      var s = state.t2.mode === 'a1' ? 1 : (r === 2 ? randInt(1, 2) : 1);
      var p = randInt(1, 4) * (Math.random() < 0.4 ? -1 : 1);
      var q = randInt(1, 4) * (Math.random() < 0.4 ? -1 : 1);
      var a = r * s;
      var b = r * q + s * p;
      var c = p * q;
      if (Math.abs(b) > 12 || Math.abs(c) > 12) {
        p = randInt(1, 3);
        q = randInt(1, 3) * (Math.random() < 0.4 ? -1 : 1);
        b = r * q + s * p;
        c = p * q;
      }
      state.t2.a = a;
      state.t2.b = b;
      state.t2.c = c;
    } else if (state.tab === 't3') {
      state.t3.sign = Math.random() < 0.5 ? '+' : '-';
      state.t3.k = randInt(1, 3);
      state.t3.b = randInt(1, 5);
      state.t3.aVis = Math.max(state.t3.b + 2, randInt(4, 7));
    } else {
      state.t4.k = randInt(1, 4);
      state.t4.b = randInt(1, 5);
      state.t4.aVis = Math.max(state.t4.b + 2, randInt(6, 9));
    }
    renderAll();
    showToast('สุ่มโจทย์เลขลงตัวใหม่แล้ว');
  }

  function toggleReveal() {
    if (state.step !== 2) {
      state.step = 2;
      state.revealed = true;
    } else {
      state.revealed = !state.revealed;
    }
    renderAll();
  }

  // ============================================================
  // Theme, Font Scale, Fullscreen, Back
  // ============================================================
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    var btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = state.theme === 'dark' ? '☀️ โหมดสว่าง' : '🌙 โหมดมืด';
    safeSetStorage('kru-do-math:theme', state.theme);
  }

  function applyFontScale() {
    document.documentElement.setAttribute('data-font-scale', String(state.fontScale));
    var labels = { 1: 'A+ 100%', 2: 'A+ 115%', 3: 'A+ 130%' };
    var btn = document.getElementById('btn-font');
    if (btn) btn.textContent = labels[state.fontScale] || 'A+ 100%';
    safeSetStorage('krudo_m2ch5_font', state.fontScale);
  }

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(function () {
            showToast('เบราว์เซอร์จำกัดโหมดเต็มจอในหน้าต่างนี้');
          });
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('ไม่สามารถสลับเต็มจอได้ในขณะนี้');
    }
  }

  // ============================================================
  // Classroom Pen Annotation Overlay (Touch + Mouse + Stylus)
  // ============================================================
  var penCanvas = document.getElementById('pen-canvas');
  var penCtx = penCanvas.getContext('2d');
  var penActive = false;
  var penDrawing = false;
  var penColor = '#EF4444';
  var penWidth = 4;
  var penAlpha = 1;
  var penStrokes = [];
  var currentStroke = null;

  function resizePenCanvas() {
    var dpr = window.devicePixelRatio || 1;
    penCanvas.width = Math.floor(window.innerWidth * dpr);
    penCanvas.height = Math.floor(window.innerHeight * dpr);
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawPenStrokes();
  }

  function redrawPenStrokes() {
    penCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    penStrokes.forEach(function (st) {
      if (st.points.length < 2) return;
      penCtx.save();
      penCtx.globalAlpha = st.alpha;
      penCtx.strokeStyle = st.color;
      penCtx.lineWidth = st.width;
      penCtx.lineCap = 'round';
      penCtx.lineJoin = 'round';
      penCtx.beginPath();
      penCtx.moveTo(st.points[0].x, st.points[0].y);
      for (var i = 1; i < st.points.length; i++) {
        penCtx.lineTo(st.points[i].x, st.points[i].y);
      }
      penCtx.stroke();
      penCtx.restore();
    });
  }

  function setPenActive(next) {
    penActive = next;
    penCanvas.classList.toggle('active', penActive);
    document.getElementById('pen-dock').classList.toggle('visible', penActive);
    document.getElementById('btn-pen').classList.toggle('active', penActive);
    if (penActive) showToast('เปิดโหมดปากกาแล้ว — ขีดเขียนทับหน้าจอได้เลย');
  }

  penCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    e.preventDefault();
    penDrawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    currentStroke = {
      color: penColor,
      width: penWidth,
      alpha: penAlpha,
      points: [{ x: e.clientX, y: e.clientY }]
    };
    penStrokes.push(currentStroke);
  });

  penCanvas.addEventListener('pointermove', function (e) {
    if (!penDrawing || !currentStroke) return;
    e.preventDefault();
    currentStroke.points.push({ x: e.clientX, y: e.clientY });
    redrawPenStrokes();
  });

  function endPenStroke() {
    penDrawing = false;
    currentStroke = null;
  }

  penCanvas.addEventListener('pointerup', endPenStroke);
  penCanvas.addEventListener('pointercancel', endPenStroke);

  // ============================================================
  // Wire All Event Listeners
  // ============================================================

  document.getElementById('btn-pen').addEventListener('click', function () {
    setPenActive(!penActive);
  });
  document.getElementById('btn-pen-close').addEventListener('click', function () {
    setPenActive(false);
  });
  document.getElementById('btn-pen-undo').addEventListener('click', function () {
    penStrokes.pop();
    redrawPenStrokes();
  });
  document.getElementById('btn-pen-clear').addEventListener('click', function () {
    penStrokes = [];
    redrawPenStrokes();
  });

  document.querySelectorAll('.pen-swatch').forEach(function (sw) {
    sw.addEventListener('click', function () {
      document.querySelectorAll('.pen-swatch').forEach(function (el) {
        el.classList.remove('active');
      });
      sw.classList.add('active');
      penColor = sw.dataset.color || '#EF4444';
      penWidth = Number(sw.dataset.width) || 4;
      penAlpha = Number(sw.dataset.alpha) || 1;
    });
  });

  document.getElementById('btn-font').addEventListener('click', function () {
    state.fontScale = state.fontScale >= 3 ? 1 : state.fontScale + 1;
    applyFontScale();
  });

  document.getElementById('btn-theme').addEventListener('click', function () {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    renderSVG();
  });

  document.getElementById('btn-fullscreen').addEventListener('click', toggleFullscreen);

  // Tabs
  ['t1', 't2', 't3', 't4'].forEach(function (t) {
    document.getElementById('tab-' + t).addEventListener('click', function () {
      stopAnim();
      state.tab = t;
      state.revealed = false;
      renderAll();
    });
  });

  // 3-Step Flow
  [1, 2, 3].forEach(function (s) {
    document.getElementById('step-btn-' + s).addEventListener('click', function () {
      state.step = s;
      if (s === 2) state.revealed = false;
      renderAll();
    });
  });

  document.getElementById('btn-random').addEventListener('click', randomizeCurrentTab);
  document.getElementById('btn-quiz-next').addEventListener('click', randomizeCurrentTab);
  document.getElementById('btn-reveal-top').addEventListener('click', toggleReveal);
  document.getElementById('btn-quiz-toggle').addEventListener('click', toggleReveal);

  // Animation controls
  document.getElementById('btn-anim-play').addEventListener('click', toggleAnimPlay);
  document.getElementById('btn-anim-reset').addEventListener('click', function () {
    stopAnim();
    if (state.tab === 't1') state.t1.mergePct = 0;
    if (state.tab === 't4') state.t4.animPct = 0;
    syncAnimUI();
    renderSVG();
  });
  document.getElementById('anim-slider').addEventListener('input', function (e) {
    stopAnim();
    var v = Number(e.target.value);
    if (state.tab === 't1') state.t1.mergePct = v;
    if (state.tab === 't4') state.t4.animPct = v;
    syncAnimUI();
    renderSVG();
  });

  // 5.1 Sliders & Toggle
  document.getElementById('sl-t1-k').addEventListener('input', function (e) {
    state.t1.k = Number(e.target.value);
    renderAll();
  });
  document.getElementById('sl-t1-a').addEventListener('input', function (e) {
    state.t1.a = Number(e.target.value);
    renderAll();
  });
  document.getElementById('sl-t1-b').addEventListener('input', function (e) {
    var v = Number(e.target.value);
    if (v === 0) v = 1;
    state.t1.b = v;
    renderAll();
  });
  document.getElementById('btn-t1-var').addEventListener('click', function () {
    state.t1.hasVar = !state.t1.hasVar;
    renderAll();
  });

  // 5.2 Controls
  document.getElementById('t2-case-a1').addEventListener('click', function () {
    state.t2.mode = 'a1';
    state.t2.a = 1;
    state.t2.b = 5;
    state.t2.c = 6;
    buildT2Presets();
    renderAll();
  });
  document.getElementById('t2-case-anot1').addEventListener('click', function () {
    state.t2.mode = 'anot1';
    state.t2.a = 2;
    state.t2.b = 7;
    state.t2.c = 3;
    buildT2Presets();
    renderAll();
  });
  document.getElementById('t2-view-tiles').addEventListener('click', function () {
    state.t2.view = 'tiles';
    renderAll();
  });
  document.getElementById('t2-view-box').addEventListener('click', function () {
    state.t2.view = 'box';
    renderAll();
  });
  document.getElementById('btn-t2-assemble').addEventListener('click', function () {
    state.t2.assembled = !state.t2.assembled;
    renderAll();
  });
  document.getElementById('sl-t2-a').addEventListener('input', function (e) {
    state.t2.a = Number(e.target.value);
    state.t2.mode = state.t2.a === 1 ? 'a1' : 'anot1';
    buildT2Presets();
    renderAll();
  });
  document.getElementById('sl-t2-b').addEventListener('input', function (e) {
    state.t2.b = Number(e.target.value);
    renderAll();
  });
  document.getElementById('sl-t2-c').addEventListener('input', function (e) {
    state.t2.c = Number(e.target.value);
    renderAll();
  });

  // 5.3 Controls
  document.getElementById('t3-sign-plus').addEventListener('click', function () {
    state.t3.sign = '+';
    renderAll();
  });
  document.getElementById('t3-sign-minus').addEventListener('click', function () {
    state.t3.sign = '-';
    if (state.t3.aVis <= state.t3.b) state.t3.aVis = Math.min(8, state.t3.b + 2);
    renderAll();
  });
  document.getElementById('sl-t3-k').addEventListener('input', function (e) {
    state.t3.k = Number(e.target.value);
    renderAll();
  });
  document.getElementById('sl-t3-a').addEventListener('input', function (e) {
    state.t3.aVis = Number(e.target.value);
    if (state.t3.sign === '-' && state.t3.b >= state.t3.aVis) {
      state.t3.b = Math.max(1, state.t3.aVis - 1);
    }
    renderAll();
  });
  document.getElementById('sl-t3-b').addEventListener('input', function (e) {
    state.t3.b = Number(e.target.value);
    if (state.t3.sign === '-' && state.t3.aVis <= state.t3.b) {
      state.t3.aVis = Math.min(8, state.t3.b + 1);
    }
    renderAll();
  });
  document.getElementById('btn-t3-trap').addEventListener('click', function () {
    state.t3.highlightTrap = !state.t3.highlightTrap;
    renderAll();
  });

  // 5.4 Controls
  document.getElementById('sl-t4-k').addEventListener('input', function (e) {
    state.t4.k = Number(e.target.value);
    renderAll();
  });
  document.getElementById('sl-t4-a').addEventListener('input', function (e) {
    state.t4.aVis = Number(e.target.value);
    if (state.t4.b >= state.t4.aVis) state.t4.b = Math.max(1, state.t4.aVis - 1);
    renderAll();
  });
  document.getElementById('sl-t4-b').addEventListener('input', function (e) {
    state.t4.b = Number(e.target.value);
    if (state.t4.aVis <= state.t4.b) state.t4.aVis = Math.min(10, state.t4.b + 1);
    renderAll();
  });

  // Keyboard Shortcuts
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      toggleReveal();
    } else if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      randomizeCurrentTab();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      setPenActive(!penActive);
    } else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
      stopAnim();
      state.tab = 't' + e.key;
      state.revealed = false;
      renderAll();
    }
  });

  window.addEventListener('resize', resizePenCanvas);

  // Initialize
  applyTheme();
  applyFontScale();
  resizePenCanvas();
  buildPresets();
  renderAll();
})();

window.KruChapterReady = true;
