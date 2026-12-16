(function () {
  'use strict';

  /* ---------- Safe LocalStorage ---------- */
  function safeGet(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage errors in restricted environments
    }
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  /* ---------- KaTeX Helpers ---------- */
  function renderMathIn(el) {
    if (!el) return;
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  function texToReadableUnicode(tex) {
    return String(tex)
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\mathcal\{U\}/g, '𝒰')
      .replace(/\\emptyset/g, '∅')
      .replace(/\\cup/g, '∪')
      .replace(/\\cap/g, '∩')
      .replace(/\\cdot/g, '·')
      .replace(/\\in/g, '∈')
      .replace(/\\notin/g, '∉')
      .replace(/\\subset/g, '⊂')
      .replace(/\\not\\subset/g, '⊄')
      .replace(/\\;/g, ' ')
      .replace(/\\\{/g, '{')
      .replace(/\\\}/g, '}');
  }

  function renderKatexTo(el, tex, displayMode) {
    if (!el) return;
    if (typeof window.katex !== 'undefined' && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, { displayMode: !!displayMode, throwOnError: false });
        return;
      } catch (e) {
        // fallback below
      }
    }
    el.textContent = texToReadableUnicode(tex);
  }

  /* ---------- Geometry: Exact Disjoint SVG Paths for 2-Set & 3-Set Venn ---------- */
  function circleIntersections(c1, c2) {
    const dx = c2.x - c1.x;
    const dy = c2.y - c1.y;
    const d = Math.hypot(dx, dy);
    const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
    const mx = c1.x + (a * dx) / d;
    const my = c1.y + (a * dy) / d;
    const rx = (-dy * h) / d;
    const ry = (dx * h) / d;
    return [
      { x: +(mx + rx).toFixed(2), y: +(my + ry).toFixed(2) },
      { x: +(mx - rx).toFixed(2), y: +(my - ry).toFixed(2) }
    ];
  }

  function buildTwoSetGeometry() {
    const r = 92;
    const A = { x: 180, y: 155, r };
    const B = { x: 280, y: 155, r };
    const [p1, p2] = circleIntersections(A, B);
    // pTop has smaller y, pBot has larger y
    const pTop = p1.y < p2.y ? p1 : p2;
    const pBot = p1.y < p2.y ? p2 : p1;

    const rectPath = 'M 14 14 H 446 V 296 H 14 Z';
    const unionOuter =
      `M ${pTop.x} ${pTop.y} ` +
      `A ${r} ${r} 0 1 1 ${pBot.x} ${pBot.y} ` +
      `A ${r} ${r} 0 1 1 ${pTop.x} ${pTop.y} Z`;

    return {
      circles: { A, B },
      regions: {
        '00': {
          d: `${rectPath} ${unionOuter}`,
          fillRule: 'evenodd',
          cx: 56, cy: 52,
          labelPos: { x: 422, y: 278 }
        },
        '10': {
          d: `M ${pBot.x} ${pBot.y} A ${r} ${r} 0 1 1 ${pTop.x} ${pTop.y} A ${r} ${r} 0 0 0 ${pBot.x} ${pBot.y} Z`,
          cx: 138, cy: 155
        },
        '11': {
          d: `M ${pTop.x} ${pTop.y} A ${r} ${r} 0 0 1 ${pBot.x} ${pBot.y} A ${r} ${r} 0 0 1 ${pTop.x} ${pTop.y} Z`,
          cx: 230, cy: 155
        },
        '01': {
          d: `M ${pTop.x} ${pTop.y} A ${r} ${r} 0 1 1 ${pBot.x} ${pBot.y} A ${r} ${r} 0 0 0 ${pTop.x} ${pTop.y} Z`,
          cx: 322, cy: 155
        }
      }
    };
  }

  function buildThreeSetGeometry() {
    const r = 80;
    const A = { x: 186, y: 122, r };
    const B = { x: 274, y: 122, r };
    const C = { x: 230, y: 198, r };

    function splitOuterInner(pts, third) {
      const d0 = Math.hypot(pts[0].x - third.x, pts[0].y - third.y);
      const d1 = Math.hypot(pts[1].x - third.x, pts[1].y - third.y);
      return d0 > d1 ? { outer: pts[0], inner: pts[1] } : { outer: pts[1], inner: pts[0] };
    }

    const ab = splitOuterInner(circleIntersections(A, B), C);
    const bc = splitOuterInner(circleIntersections(B, C), A);
    const ca = splitOuterInner(circleIntersections(C, A), B);

    const rectPath = 'M 14 12 H 446 V 298 H 14 Z';
    const unionOuter =
      `M ${ca.outer.x} ${ca.outer.y} ` +
      `A ${r} ${r} 0 1 1 ${ab.outer.x} ${ab.outer.y} ` +
      `A ${r} ${r} 0 1 1 ${bc.outer.x} ${bc.outer.y} ` +
      `A ${r} ${r} 0 1 1 ${ca.outer.x} ${ca.outer.y} Z`;

    return {
      circles: { A, B, C },
      regions: {
        '000': {
          d: `${rectPath} ${unionOuter}`,
          fillRule: 'evenodd',
          cx: 56, cy: 272
        },
        '100': {
          d: `M ${ca.outer.x} ${ca.outer.y} A ${r} ${r} 0 1 1 ${ab.outer.x} ${ab.outer.y} A ${r} ${r} 0 0 0 ${bc.inner.x} ${bc.inner.y} A ${r} ${r} 0 0 0 ${ca.outer.x} ${ca.outer.y} Z`,
          cx: 152, cy: 108
        },
        '010': {
          d: `M ${ab.outer.x} ${ab.outer.y} A ${r} ${r} 0 1 1 ${bc.outer.x} ${bc.outer.y} A ${r} ${r} 0 0 0 ${ca.inner.x} ${ca.inner.y} A ${r} ${r} 0 0 0 ${ab.outer.x} ${ab.outer.y} Z`,
          cx: 308, cy: 108
        },
        '001': {
          d: `M ${bc.outer.x} ${bc.outer.y} A ${r} ${r} 0 1 1 ${ca.outer.x} ${ca.outer.y} A ${r} ${r} 0 0 0 ${ab.inner.x} ${ab.inner.y} A ${r} ${r} 0 0 0 ${bc.outer.x} ${bc.outer.y} Z`,
          cx: 230, cy: 238
        },
        '110': {
          d: `M ${ab.outer.x} ${ab.outer.y} A ${r} ${r} 0 0 1 ${ca.inner.x} ${ca.inner.y} A ${r} ${r} 0 0 0 ${bc.inner.x} ${bc.inner.y} A ${r} ${r} 0 0 1 ${ab.outer.x} ${ab.outer.y} Z`,
          cx: 230, cy: 96
        },
        '101': {
          d: `M ${ca.outer.x} ${ca.outer.y} A ${r} ${r} 0 0 1 ${bc.inner.x} ${bc.inner.y} A ${r} ${r} 0 0 0 ${ab.inner.x} ${ab.inner.y} A ${r} ${r} 0 0 1 ${ca.outer.x} ${ca.outer.y} Z`,
          cx: 184, cy: 175
        },
        '011': {
          d: `M ${bc.outer.x} ${bc.outer.y} A ${r} ${r} 0 0 1 ${ab.inner.x} ${ab.inner.y} A ${r} ${r} 0 0 0 ${ca.inner.x} ${ca.inner.y} A ${r} ${r} 0 0 1 ${bc.outer.x} ${bc.outer.y} Z`,
          cx: 276, cy: 175
        },
        '111': {
          d: `M ${bc.inner.x} ${bc.inner.y} A ${r} ${r} 0 0 1 ${ca.inner.x} ${ca.inner.y} A ${r} ${r} 0 0 1 ${ab.inner.x} ${ab.inner.y} A ${r} ${r} 0 0 1 ${bc.inner.x} ${bc.inner.y} Z`,
          cx: 230, cy: 147
        }
      }
    };
  }

  const GEOM_2 = buildTwoSetGeometry();
  const GEOM_3 = buildThreeSetGeometry();

  /* ---------- State ---------- */
  const state = {
    activeTab: 'explore',
    vennMode: '2', // '2' | '3' | 'demorgan'
    selectedRegions: new Set(['11']), // default A ∩ B
    activeOpId: 'A_inter_B',
    dmLaw: 1, // 1 or 2
    dmStep: 2, // 0, 1, 2
    powersetN: 3,
    sets: {
      U: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
      A: ['1', '2', '3', '4', '5'],
      B: ['4', '5', '6', '7'],
      C: ['2', '5', '7', '8']
    },
    quiz: {
      filter: 'all',
      current: null,
      step: 0,
      revealed: false
    }
  };

  /* ---------- Presets & Operations ---------- */
  const PRESETS = lessonExamples.PRESETS();

  const OPS_2 = lessonExamples.OPS_2();

  const OPS_3 = lessonExamples.OPS_3();

  function parseSetInput(str) {
    const items = str
      .split(/[,，\s]+/)
      .map(s => s.trim())
      .filter(Boolean);
    const seen = new Set();
    const unique = [];
    for (const item of items) {
      if (!seen.has(item)) {
        seen.add(item);
        unique.push(item);
      }
    }
    return unique;
  }

  function sortElements(arr) {
    return [...arr].sort((a, b) => {
      const na = Number(a);
      const nb = Number(b);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b, 'th');
    });
  }

  function syncSetsFromInputs() {
    const uRaw = parseSetInput(document.getElementById('inputU').value);
    const aRaw = parseSetInput(document.getElementById('inputA').value);
    const bRaw = parseSetInput(document.getElementById('inputB').value);
    const cRaw = parseSetInput(document.getElementById('inputC').value);

    const uSet = new Set(uRaw);
    aRaw.forEach(x => uSet.add(x));
    bRaw.forEach(x => uSet.add(x));
    if (state.vennMode === '3') {
      cRaw.forEach(x => uSet.add(x));
    }

    state.sets.U = sortElements([...uSet]);
    state.sets.A = sortElements(aRaw);
    state.sets.B = sortElements(bRaw);
    state.sets.C = sortElements(cRaw);
  }

  function getRegionBuckets(isThree) {
    const A = new Set(state.sets.A);
    const B = new Set(state.sets.B);
    const C = new Set(state.sets.C);
    const buckets = isThree
      ? { '000': [], '100': [], '010': [], '001': [], '110': [], '101': [], '011': [], '111': [] }
      : { '00': [], '10': [], '01': [], '11': [] };

    for (const el of state.sets.U) {
      const key = isThree
        ? `${A.has(el) ? '1' : '0'}${B.has(el) ? '1' : '0'}${C.has(el) ? '1' : '0'}`
        : `${A.has(el) ? '1' : '0'}${B.has(el) ? '1' : '0'}`;
      if (buckets[key]) buckets[key].push(el);
    }
    return buckets;
  }

  function formatRosterTex(arr) {
    if (!arr || arr.length === 0) return '\\emptyset';
    return `\\{ ${arr.join(',\\; ')} \\}`;
  }

  function identifyExpression(selectedSet, isThree) {
    const ops = isThree ? OPS_3 : OPS_2;
    const sortedSel = [...selectedSet].sort().join(',');
    if (!sortedSel) return '\\emptyset';
    const allKeys = isThree
      ? ['000', '001', '010', '011', '100', '101', '110', '111']
      : ['00', '01', '10', '11'];
    if (sortedSel === allKeys.join(',')) return '\\mathcal{U}';
    for (const op of ops) {
      if ([...op.regions].sort().join(',') === sortedSel) {
        return op.tex;
      }
    }
    return '\\text{พื้นที่ที่เลือกเอง}';
  }

  /* ---------- Render Mode 1: Standard Venn ---------- */
  function renderSvgVenn(svgEl, isThree, selectedSet, buckets, options) {
    const opts = options || {};
    const geom = isThree ? GEOM_3 : GEOM_2;
    const ns = 'http://www.w3.org/2000/svg';
    svgEl.innerHTML = '';

    // Background rect for U
    const bgRect = document.createElementNS(ns, 'rect');
    bgRect.setAttribute('x', '14');
    bgRect.setAttribute('y', isThree ? '12' : '14');
    bgRect.setAttribute('width', '432');
    bgRect.setAttribute('height', isThree ? '286' : '282');
    bgRect.setAttribute('rx', '12');
    bgRect.setAttribute('fill', 'var(--venn-u-bg)');
    svgEl.appendChild(bgRect);

    // Disjoint regions
    for (const [key, reg] of Object.entries(geom.regions)) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', reg.d);
      if (reg.fillRule) path.setAttribute('fill-rule', reg.fillRule);
      path.setAttribute('class', 'venn-region' + (selectedSet.has(key) ? (opts.altColor ? ' selected-alt' : ' selected') : ''));
      path.dataset.region = key;
      if (!opts.readonly) {
        path.addEventListener('click', () => {
          if (state.selectedRegions.has(key)) {
            state.selectedRegions.delete(key);
          } else {
            state.selectedRegions.add(key);
          }
          state.activeOpId = null;
          renderExplore();
        });
      } else {
        path.style.cursor = 'default';
      }
      svgEl.appendChild(path);
    }

    // Outer U border
    const frame = document.createElementNS(ns, 'rect');
    frame.setAttribute('x', '14');
    frame.setAttribute('y', isThree ? '12' : '14');
    frame.setAttribute('width', '432');
    frame.setAttribute('height', isThree ? '286' : '282');
    frame.setAttribute('rx', '12');
    frame.setAttribute('class', 'venn-u-frame');
    svgEl.appendChild(frame);

    // Circle outlines
    const circleColors = { A: 'var(--set-a)', B: 'var(--set-b)', C: 'var(--set-c)' };
    for (const [name, c] of Object.entries(geom.circles)) {
      const circ = document.createElementNS(ns, 'circle');
      circ.setAttribute('cx', c.x);
      circ.setAttribute('cy', c.y);
      circ.setAttribute('r', c.r);
      circ.setAttribute('class', 'venn-outline');
      circ.setAttribute('stroke', circleColors[name]);
      svgEl.appendChild(circ);
    }

    // Labels U, A, B, C
    const labelData = isThree
      ? [
          { text: '𝒰', x: 32, y: 36, color: 'var(--text)' },
          { text: opts.labelA || 'A', x: 108, y: 50, color: 'var(--set-a)' },
          { text: opts.labelB || 'B', x: 344, y: 50, color: 'var(--set-b)' },
          { text: opts.labelC || 'C', x: 316, y: 274, color: 'var(--set-c)' }
        ]
      : [
          { text: '𝒰', x: 32, y: 38, color: 'var(--text)' },
          { text: opts.labelA || 'A', x: 112, y: 66, color: 'var(--set-a)' },
          { text: opts.labelB || 'B', x: 342, y: 66, color: 'var(--set-b)' }
        ];

    for (const lb of labelData) {
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', lb.x);
      t.setAttribute('y', lb.y);
      t.setAttribute('fill', lb.color);
      t.setAttribute('class', 'venn-label');
      t.textContent = lb.text;
      svgEl.appendChild(t);
    }

    // Region text (elements or quiz numbers)
    if (buckets) {
      for (const [key, reg] of Object.entries(geom.regions)) {
        const val = buckets[key];
        if (opts.quizMode) {
          if (val !== undefined && val !== null) {
            const t = document.createElementNS(ns, 'text');
            t.setAttribute('x', reg.cx);
            t.setAttribute('y', reg.cy);
            t.setAttribute('class', 'venn-quiz-num' + (opts.highlightKey === key ? ' highlight-step' : ''));
            t.textContent = String(val);
            svgEl.appendChild(t);
          }
        } else if (Array.isArray(val) && val.length > 0) {
          // Wrap elements into lines of 3 items so text stays inside region
          const chunkSize = isThree ? 2 : 3;
          const lines = [];
          for (let i = 0; i < val.length; i += chunkSize) {
            lines.push(val.slice(i, i + chunkSize).join(', '));
          }
          const lineH = 15;
          const startY = reg.cy - ((lines.length - 1) * lineH) / 2 + 4;
          lines.forEach((line, idx) => {
            const t = document.createElementNS(ns, 'text');
            t.setAttribute('x', reg.cx);
            t.setAttribute('y', startY + idx * lineH);
            t.setAttribute('class', 'venn-elem-text');
            t.textContent = line;
            svgEl.appendChild(t);
          });
        }
      }
    }
  }

  function renderOpButtons() {
    const wrap = document.getElementById('opButtons');
    const isThree = state.vennMode === '3';
    const ops = isThree ? OPS_3 : OPS_2;
    wrap.innerHTML = '';

    for (const op of ops) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'op-btn' + (state.activeOpId === op.id ? ' active' : '');
      renderKatexTo(btn, op.tex, false);
      btn.addEventListener('click', () => {
        state.activeOpId = op.id;
        state.selectedRegions = new Set(op.regions);
        renderExplore();
      });
      wrap.appendChild(btn);
    }

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'op-btn danger-soft';
    clearBtn.textContent = 'ล้างการระบาย';
    clearBtn.addEventListener('click', () => {
      state.activeOpId = null;
      state.selectedRegions = new Set();
      renderExplore();
    });
    wrap.appendChild(clearBtn);
  }

  function renderDeMorganView() {
    const buckets = getRegionBuckets(false);
    const law = state.dmLaw;
    const step = state.dmStep;

    const leftTitleEl = document.getElementById('dmLeftTitle');
    const rightTitleEl = document.getElementById('dmRightTitle');
    const leftSvg = document.getElementById('dmLeftSvg');
    const rightSvg = document.getElementById('dmRightSvg');
    const leftRosterEl = document.getElementById('dmLeftRoster');
    const rightRosterEl = document.getElementById('dmRightRoster');
    const bannerEl = document.getElementById('dmProofBanner');

    let leftReg, rightReg, leftTex, rightTex, bannerText;

    if (law === 1) {
      // (A U B)' = A' ∩ B'
      if (step === 0) {
        leftTex = '\\text{ขั้น 1: } A \\cup B';
        rightTex = "\\text{ขั้น 1: } A'";
        leftReg = new Set(['10', '11', '01']);
        rightReg = new Set(['00', '01']);
        bannerText = 'ขั้นที่ 1: ฝั่งซ้ายพิจารณา $A \\cup B$ ส่วนฝั่งขวาพิจารณาคอมพลีเมนต์ $A\'$';
      } else if (step === 1) {
        leftTex = "\\text{ขั้น 2: } (A \\cup B)'";
        rightTex = "\\text{ขั้น 2: } B'";
        leftReg = new Set(['00']);
        rightReg = new Set(['00', '10']);
        bannerText = 'ขั้นที่ 2: ฝั่งซ้ายหาส่วนนอกของ $A \\cup B$ ได้ $(A \\cup B)\'$ ส่วนฝั่งขวาดูพื้นที่ $B\'$';
      } else {
        leftTex = "(A \\cup B)'";
        rightTex = "A' \\cap B'";
        leftReg = new Set(['00']);
        rightReg = new Set(['00']);
        bannerText = 'สรุปพิสูจน์ด้วยตา: พื้นที่แรเงาและสมาชิกของ $(A \\cup B)\'$ และ $A\' \\cap B\'$ ตรงกันทุกประการ!';
      }
    } else {
      // (A ∩ B)' = A' U B'
      if (step === 0) {
        leftTex = '\\text{ขั้น 1: } A \\cap B';
        rightTex = "\\text{ขั้น 1: } A'";
        leftReg = new Set(['11']);
        rightReg = new Set(['00', '01']);
        bannerText = 'ขั้นที่ 1: ฝั่งซ้ายพิจารณาส่วนซ้ำ $A \\cap B$ ส่วนฝั่งขวาพิจารณา $A\'$';
      } else if (step === 1) {
        leftTex = "\\text{ขั้น 2: } (A \\cap B)'";
        rightTex = "\\text{ขั้น 2: } B'";
        leftReg = new Set(['00', '10', '01']);
        rightReg = new Set(['00', '10']);
        bannerText = 'ขั้นที่ 2: ฝั่งซ้ายได้ $(A \\cap B)\'$ (ทุกส่วนยกเว้นตรงกลาง) ส่วนฝั่งขวาดูพื้นที่ $B\'$';
      } else {
        leftTex = "(A \\cap B)'";
        rightTex = "A' \\cup B'";
        leftReg = new Set(['00', '10', '01']);
        rightReg = new Set(['00', '10', '01']);
        bannerText = 'สรุปพิสูจน์ด้วยตา: พื้นที่แรเงาและสมาชิกของ $(A \\cap B)\'$ และ $A\' \\cup B\'$ ตรงกันทุกประการ!';
      }
    }

    renderKatexTo(leftTitleEl, leftTex, false);
    renderKatexTo(rightTitleEl, rightTex, false);
    renderSvgVenn(leftSvg, false, leftReg, buckets, { readonly: true });
    renderSvgVenn(rightSvg, false, rightReg, buckets, { readonly: true, altColor: true });

    const leftEls = sortElements([...leftReg].flatMap(k => buckets[k] || []));
    const rightEls = sortElements([...rightReg].flatMap(k => buckets[k] || []));

    leftRosterEl.innerHTML = `สมาชิก: $${formatRosterTex(leftEls)}$ ($n = ${leftEls.length}$)`;
    rightRosterEl.innerHTML = `สมาชิก: $${formatRosterTex(rightEls)}$ ($n = ${rightEls.length}$)`;
    bannerEl.innerHTML = bannerText;
    renderMathIn(leftRosterEl);
    renderMathIn(rightRosterEl);
    renderMathIn(bannerEl);

    // Also update right-hand result readout to reflect final De Morgan law
    const exprEl = document.getElementById('activeExprMath');
    const badgeEl = document.getElementById('activeCountBadge');
    const rosterEl = document.getElementById('activeRosterMath');
    const finalTex = law === 1 ? "(A \\cup B)' = A' \\cap B'" : "(A \\cap B)' = A' \\cup B'";
    const finalReg = law === 1 ? ['00'] : ['00', '10', '01'];
    const finalEls = sortElements(finalReg.flatMap(k => buckets[k] || []));
    renderKatexTo(exprEl, finalTex, false);
    renderKatexTo(badgeEl, `n = ${finalEls.length}`, false);
    renderKatexTo(rosterEl, formatRosterTex(finalEls), false);
  }

  function renderExplore() {
    syncSetsFromInputs();
    const isThree = state.vennMode === '3';
    const isDeMorgan = state.vennMode === 'demorgan';

    document.getElementById('standardVennWrap').style.display = isDeMorgan ? 'none' : 'block';
    document.getElementById('demorganWrap').style.display = isDeMorgan ? 'block' : 'none';
    document.getElementById('inputCRow').style.display = isThree ? 'grid' : 'none';

    const buckets = getRegionBuckets(isThree);

    if (isDeMorgan) {
      renderDeMorganView();
    } else {
      renderSvgVenn(document.getElementById('vennSvg'), isThree, state.selectedRegions, buckets, {});
      renderOpButtons();

      const exprTex = identifyExpression(state.selectedRegions, isThree);
      const resultEls = sortElements([...state.selectedRegions].flatMap(k => buckets[k] || []));

      renderKatexTo(document.getElementById('activeExprMath'), exprTex, false);
      renderKatexTo(document.getElementById('activeCountBadge'), `n(\\cdot) = ${resultEls.length}`, false);
      renderKatexTo(document.getElementById('activeRosterMath'), formatRosterTex(resultEls), false);
    }

    // Cardinality stats & Inclusion-Exclusion live verification
    const nU = state.sets.U.length;
    const nA = state.sets.A.length;
    const nB = state.sets.B.length;
    const nC = state.sets.C.length;

    const statRow = document.getElementById('cardinalityStats');
    const statItems = isThree
      ? [
          { label: '$n(\\mathcal{U})$', val: nU },
          { label: '$n(A)$', val: nA },
          { label: '$n(B)$', val: nB },
          { label: '$n(C)$', val: nC }
        ]
      : [
          { label: '$n(\\mathcal{U})$', val: nU },
          { label: '$n(A)$', val: nA },
          { label: '$n(B)$', val: nB }
        ];

    statRow.innerHTML = statItems
      .map(
        it =>
          `<div class="mini-stat"><div class="mini-stat-label">${it.label}</div><div class="mini-stat-val">${it.val}</div></div>`
      )
      .join('');
    renderMathIn(statRow);

    const incBox = document.getElementById('inclusionCheckBox');
    if (!isThree) {
      const b2 = getRegionBuckets(false);
      const nInter = b2['11'].length;
      const nUnion = b2['10'].length + b2['11'].length + b2['01'].length;
      incBox.innerHTML = `
        <div class="formula-title">ตรวจสอบสูตรจำนวนสมาชิกแบบเรียลไทม์</div>
        <div style="font-size:0.92rem;">
          $n(A \\cup B) = n(A) + n(B) - n(A \\cap B) = ${nA} + ${nB} - ${nInter} = ${nUnion}$
        </div>
      `;
    } else {
      const b3 = getRegionBuckets(true);
      const nAB = b3['110'].length + b3['111'].length;
      const nAC = b3['101'].length + b3['111'].length;
      const nBC = b3['011'].length + b3['111'].length;
      const nABC = b3['111'].length;
      const nUnion3 = nU - b3['000'].length;
      incBox.innerHTML = `
        <div class="formula-title">ตรวจสอบสูตร 3 เซตแบบเรียลไทม์</div>
        <div style="font-size:0.88rem;">
          $n(A \\cup B \\cup C) = ${nA} + ${nB} + ${nC} - ${nAB} - ${nAC} - ${nBC} + ${nABC} = ${nUnion3}$
        </div>
      `;
    }
    renderMathIn(incBox);
  }

  /* ---------- Render Power Set Explorer ---------- */
  function renderPowerSet() {
    const n = state.powersetN;
    const baseElements = ['1', '2', '3', '4'].slice(0, n);
    const total = Math.pow(2, n);
    const properCount = total - 1;

    const summaryEl = document.getElementById('powersetSummary');
    summaryEl.innerHTML = `
      <div class="ps-chip">เซต $A = ${formatRosterTex(baseElements)}$ &nbsp;($n(A) = ${n}$)</div>
      <div class="ps-chip">จำนวนสับเซตทั้งหมด $n(P(A)) = 2^{${n}} = ${total}$</div>
      <div class="ps-chip proper">สับเซตแท้ $= 2^{${n}} - 1 = ${properCount}$</div>
      <div class="ps-chip improper">สับเซตไม่แท้ (ตัวเซต $A$ เอง) $= 1$</div>
    `;
    renderMathIn(summaryEl);

    // Generate all subsets grouped by size k = 0..n
    const groups = Array.from({ length: n + 1 }, () => []);
    for (let mask = 0; mask < total; mask++) {
      const sub = [];
      for (let i = 0; i < n; i++) {
        if (mask & (1 << i)) sub.push(baseElements[i]);
      }
      groups[sub.length].push(sub);
    }

    const groupsEl = document.getElementById('powersetGroups');
    groupsEl.innerHTML = groups
      .map((subs, k) => {
        const pills = subs
          .map(sub => {
            const isSelf = sub.length === n;
            const tex = formatRosterTex(sub);
            return `<span class="subset-pill ${isSelf ? 'is-self' : 'is-proper'}" title="${isSelf ? 'สับเซตไม่แท้ (เท่ากับ A)' : 'สับเซตแท้'}">$${tex}$</span>`;
          })
          .join('');
        return `
          <div class="subset-group-row">
            <span class="subset-group-label">ขนาด ${k} สมาชิก (${subs.length})</span>
            ${pills}
          </div>
        `;
      })
      .join('');
    renderMathIn(groupsEl);
  }

  /* ---------- Mode 2: Quiz Generator (2-Set & 3-Set Word Problems) ---------- */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateTwoSetProblem() {
    const themes = [
      { A: 'ฟุตบอล', B: 'บาสเกตบอล', unit: 'คน', context: 'จากการสำรวจนักเรียนชั้น ม.4 จำนวน' },
      { A: 'ดนตรี', B: 'ศิลปะ', unit: 'คน', context: 'จากการสำรวจความชอบกิจกรรมชมรมของนักเรียนจำนวน' },
      { A: 'คณิตศาสตร์', B: 'ฟิสิกส์', unit: 'คน', context: 'จากการสอบวัดผลนักเรียนจำนวน' },
      { A: 'ชาเขียว', B: 'กาแฟ', unit: 'คน', context: 'จากการสอบถามลูกค้าในร้านเครื่องดื่มจำนวน' }
    ];
    const t = themes[randInt(0, themes.length - 1)];
    const r11 = randInt(8, 22);
    const r10 = randInt(10, 28);
    const r01 = randInt(8, 25);
    const r00 = randInt(4, 16);

    const nA = r10 + r11;
    const nB = r01 + r11;
    const nUnion = r10 + r11 + r01;
    const nU = nUnion + r00;

    return {
      type: 2,
      labelA: 'A',
      labelB: 'B',
      title: `${t.A} (A) และ ${t.B} (B)`,
      statement: `${t.context} <strong>${nU} ${t.unit}</strong> พบว่ามีผู้ชอบ${t.A} ($A$) จำนวน <strong>${nA} ${t.unit}</strong> ชอบ${t.B} ($B$) จำนวน <strong>${nB} ${t.unit}</strong> และชอบทั้งสองอย่าง ($A \\cap B$) จำนวน <strong>${r11} ${t.unit}</strong>`,
      givens: [
        `$n(\\mathcal{U}) = ${nU}$`,
        `$n(A) = ${nA}$`,
        `$n(B) = ${nB}$`,
        `$n(A \\cap B) = ${r11}$`
      ],
      steps: [
        {
          key: '11',
          val: r11,
          title: 'ขั้นที่ 1: เติมวงในสุด $n(A \\cap B)$',
          desc: `ผู้ที่ชอบทั้ง${t.A}และ${t.B} มีจำนวน $n(A \\cap B) = ${r11}$ ${t.unit}`
        },
        {
          key: '10',
          val: r10,
          title: 'ขั้นที่ 2: เติมส่วนเฉพาะ $A$ ($A - B$)',
          desc: `$n(A - B) = n(A) - n(A \\cap B) = ${nA} - ${r11} = ${r10}$ ${t.unit}`
        },
        {
          key: '01',
          val: r01,
          title: 'ขั้นที่ 3: เติมส่วนเฉพาะ $B$ ($B - A$)',
          desc: `$n(B - A) = n(B) - n(A \\cap B) = ${nB} - ${r11} = ${r01}$ ${t.unit}`
        },
        {
          key: '00',
          val: r00,
          title: 'ขั้นที่ 4: เติมส่วนด้านนอก $(A \\cup B)\'$',
          desc: `$n(A \\cup B) = ${r10} + ${r11} + ${r01} = ${nUnion}$ ดังนั้นไม่ชอบเลย $= ${nU} - ${nUnion} = ${r00}$ ${t.unit}`
        }
      ],
      questions: [
        { q: `จำนวนผู้ที่ชอบอย่างน้อยหนึ่งอย่าง $n(A \\cup B)$`, ans: `${nUnion} ${t.unit}` },
        { q: `จำนวนผู้ที่ชอบ${t.A}เพียงอย่างเดียว $n(A - B)$`, ans: `${r10} ${t.unit}` },
        { q: `จำนวนผู้ที่ชอบเพียงอย่างเดียวเท่านั้น`, ans: `${r10 + r01} ${t.unit}` },
        { q: `จำนวนผู้ที่ไม่ชอบทั้งสองอย่าง $n((A \\cup B)')$`, ans: `${r00} ${t.unit}` }
      ]
    };
  }

  function generateThreeSetProblem() {
    const themes = [
      { A: 'กีฬา', B: 'ดนตรี', C: 'ศิลปะ', unit: 'คน', context: 'จากการสำรวจความสนใจนักเรียน ม.4 จำนวน' },
      { A: 'คณิตฯ', B: 'ฟิสิกส์', C: 'เคมี', unit: 'คน', context: 'จากการสำรวจนักเรียนที่ลงเรียนพิเศษจำนวน' },
      { A: 'หนังสือ', B: 'ภาพยนตร์', C: 'เกม', unit: 'คน', context: 'จากการสำรวจงานอดิเรกของนักเรียนจำนวน' }
    ];
    const t = themes[randInt(0, themes.length - 1)];

    const r111 = randInt(4, 10);
    const r110 = randInt(4, 10);
    const r101 = randInt(3, 9);
    const r011 = randInt(3, 9);
    const r100 = randInt(8, 18);
    const r010 = randInt(7, 16);
    const r001 = randInt(6, 15);
    const r000 = randInt(4, 12);

    const nAB = r110 + r111;
    const nAC = r101 + r111;
    const nBC = r011 + r111;
    const nA = r100 + r110 + r101 + r111;
    const nB = r010 + r110 + r011 + r111;
    const nC = r001 + r101 + r011 + r111;
    const nUnion = r100 + r010 + r001 + r110 + r101 + r011 + r111;
    const nU = nUnion + r000;

    return {
      type: 3,
      labelA: 'A',
      labelB: 'B',
      labelC: 'C',
      title: `${t.A} (A), ${t.B} (B) และ ${t.C} (C)`,
      statement: `${t.context} <strong>${nU} ${t.unit}</strong> พบว่าชอบ${t.A} ($A$) ${nA} ${t.unit}, ชอบ${t.B} ($B$) ${nB} ${t.unit}, ชอบ${t.C} ($C$) ${nC} ${t.unit} โดยชอบทั้ง $A, B$ จำนวน ${nAB} ${t.unit}, ชอบทั้ง $A, C$ จำนวน ${nAC} ${t.unit}, ชอบทั้ง $B, C$ จำนวน ${nBC} ${t.unit} และชอบครบทั้ง 3 อย่าง ($A \\cap B \\cap C$) จำนวน <strong>${r111} ${t.unit}</strong>`,
      givens: [
        `$n(\\mathcal{U}) = ${nU}$`,
        `$n(A) = ${nA}$`,
        `$n(B) = ${nB}$`,
        `$n(C) = ${nC}$`,
        `$n(A \\cap B) = ${nAB}$`,
        `$n(A \\cap C) = ${nAC}$`,
        `$n(B \\cap C) = ${nBC}$`,
        `$n(A \\cap B \\cap C) = ${r111}$`
      ],
      steps: [
        {
          key: '111',
          val: r111,
          title: 'ขั้นที่ 1: เติมวงในสุด $n(A \\cap B \\cap C)$',
          desc: `เริ่มจากจุดกึ่งกลางเสมอ: ชอบครบทั้ง 3 อย่าง $= ${r111}$ ${t.unit}`
        },
        {
          key: '110',
          val: r110,
          title: 'ขั้นที่ 2: เติมส่วน $A \\cap B$ ที่ไม่รวม $C$',
          desc: `$n(A \\cap B) - n(A \\cap B \\cap C) = ${nAB} - ${r111} = ${r110}$ ${t.unit}`
        },
        {
          key: '101',
          val: r101,
          title: 'ขั้นที่ 3: เติมส่วน $A \\cap C$ ที่ไม่รวม $B$',
          desc: `$n(A \\cap C) - n(A \\cap B \\cap C) = ${nAC} - ${r111} = ${r101}$ ${t.unit}`
        },
        {
          key: '011',
          val: r011,
          title: 'ขั้นที่ 4: เติมส่วน $B \\cap C$ ที่ไม่รวม $A$',
          desc: `$n(B \\cap C) - n(A \\cap B \\cap C) = ${nBC} - ${r111} = ${r011}$ ${t.unit}`
        },
        {
          key: '100',
          val: r100,
          title: 'ขั้นที่ 5: เติมส่วนเฉพาะ $A$ อย่างเดียว',
          desc: `$${nA} - (${r110} + ${r101} + ${r111}) = ${r100}$ ${t.unit}`
        },
        {
          key: '010',
          val: r010,
          title: 'ขั้นที่ 6: เติมส่วนเฉพาะ $B$ อย่างเดียว',
          desc: `$${nB} - (${r110} + ${r011} + ${r111}) = ${r010}$ ${t.unit}`
        },
        {
          key: '001',
          val: r001,
          title: 'ขั้นที่ 7: เติมส่วนเฉพาะ $C$ อย่างเดียว',
          desc: `$${nC} - (${r101} + ${r011} + ${r111}) = ${r001}$ ${t.unit}`
        },
        {
          key: '000',
          val: r000,
          title: 'ขั้นที่ 8: เติมส่วนด้านนอก $(A \\cup B \\cup C)\'$',
          desc: `$n(A \\cup B \\cup C) = ${nUnion}$ ดังนั้นไม่ชอบเลย $= ${nU} - ${nUnion} = ${r000}$ ${t.unit}`
        }
      ],
      questions: [
        { q: `จำนวนผู้ที่ชอบอย่างน้อย 1 อย่าง $n(A \\cup B \\cup C)$`, ans: `${nUnion} ${t.unit}` },
        { q: `จำนวนผู้ที่ชอบเพียงอย่างเดียวเท่านั้น`, ans: `${r100 + r010 + r001} ${t.unit}` },
        { q: `จำนวนผู้ที่ชอบพอดี 2 อย่าง`, ans: `${r110 + r101 + r011} ${t.unit}` },
        { q: `จำนวนผู้ที่ไม่ชอบเลยทั้ง 3 อย่าง`, ans: `${r000} ${t.unit}` }
      ]
    };
  }

  function loadNewQuizProblem() {
    const f = state.quiz.filter;
    const pickThree = f === '3' ? true : f === '2' ? false : Math.random() < 0.5;
    state.quiz.current = pickThree ? generateThreeSetProblem() : generateTwoSetProblem();
    state.quiz.step = 0;
    state.quiz.revealed = false;
    renderQuiz();
  }

  function renderQuiz() {
    const prob = state.quiz.current;
    if (!prob) return;

    // Statement
    const stEl = document.getElementById('quizStatementBox');
    stEl.innerHTML = `
      <div style="font-size:0.84rem;font-weight:700;color:var(--primary);margin-bottom:0.35rem;">
        โจทย์ปัญหา ${prob.type} เซต • ${prob.title}
      </div>
      <div>${prob.statement}</div>
      <div class="quiz-given-list">
        ${prob.givens.map(g => `<span class="given-tag">${g}</span>`).join('')}
      </div>
    `;
    renderMathIn(stEl);

    // Reveal toggle button & status
    const toggleBtn = document.getElementById('quizToggleAnsBtn');
    const statusLbl = document.getElementById('quizStatusLabel');
    if (state.quiz.revealed) {
      toggleBtn.innerHTML = '🙈 ซ่อนคำตอบ <span class="kbd" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);">Space</span>';
      statusLbl.textContent = 'สถานะ: แสดงเฉลยแล้ว';
    } else {
      toggleBtn.innerHTML = '👁️ เฉลยคำตอบ <span class="kbd" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);">Space</span>';
      statusLbl.textContent = 'สถานะ: ซ่อนคำตอบ (กด Space เพื่อเฉลย)';
    }

    // Sub-questions
    const qaEl = document.getElementById('quizQaList');
    qaEl.innerHTML = prob.questions
      .map((item, idx) => {
        const cls = state.quiz.revealed ? 'qa-ans revealed-ans' : 'qa-ans hidden-ans';
        const txt = state.quiz.revealed ? item.ans : 'คลิกหรือกด Space';
        return `
          <div class="qa-item">
            <div><strong>${idx + 1}.</strong> ${item.q}</div>
            <div class="${cls}" data-qa-toggle="1">${txt}</div>
          </div>
        `;
      })
      .join('');
    qaEl.querySelectorAll('[data-qa-toggle]').forEach(el => {
      el.addEventListener('click', () => {
        state.quiz.revealed = !state.quiz.revealed;
        if (state.quiz.revealed && state.quiz.step === 0) {
          state.quiz.step = prob.steps.length;
        }
        renderQuiz();
      });
    });
    renderMathIn(qaEl);

    // Step-by-step Venn numbers
    const totalSteps = prob.steps.length;
    const step = state.quiz.step;
    document.getElementById('quizStepCounter').textContent = `ขั้นที่ ${step} / ${totalSteps}`;
    document.getElementById('quizStepPrevBtn').disabled = step <= 0;
    document.getElementById('quizStepNextBtn').disabled = step >= totalSteps;

    const filled = {};
    const activeRegions = new Set();
    let highlightKey = null;

    for (let i = 0; i < step; i++) {
      const s = prob.steps[i];
      filled[s.key] = s.val;
      if (i === step - 1) {
        activeRegions.add(s.key);
        highlightKey = s.key;
      }
    }

    renderSvgVenn(document.getElementById('quizVennSvg'), prob.type === 3, activeRegions, filled, {
      readonly: true,
      quizMode: true,
      highlightKey,
      labelA: prob.labelA,
      labelB: prob.labelB,
      labelC: prob.labelC
    });

    const expEl = document.getElementById('quizStepExplain');
    if (step === 0) {
      expEl.innerHTML = `
        <div class="step-indicator">พร้อมเริ่มต้นเติมแผนภาพเวนน์</div>
        <div style="font-size:0.92rem;color:var(--muted);">
          กด <strong>ขั้นถัดไป →</strong> เพื่อเริ่มเติมตัวเลขจากวงในสุด ($${prob.type === 3 ? 'n(A \\cap B \\cap C)' : 'n(A \\cap B)'}$) ออกสู่ด้านนอกทีละขั้น
        </div>
      `;
    } else {
      const cur = prob.steps[step - 1];
      expEl.innerHTML = `
        <div class="step-indicator">${cur.title}</div>
        <div style="font-size:0.95rem;">${cur.desc}</div>
      `;
    }
    renderMathIn(expEl);
  }

  /* ---------- Classroom Utilities: Theme, Font Scale, Fullscreen, Drawing Pen ---------- */
  function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    document.getElementById('themeToggleBtn').textContent = dark ? '☀️' : '🌙';
    safeSet('kru-do-math:theme', dark ? 'dark' : 'light');
  }

  const FONT_SCALES = ['', 'scale-lg', 'scale-xl'];
  const FONT_LABELS = ['A+', 'A++', 'A↺'];
  let fontScaleIdx = 0;

  function applyFontScale(idx) {
    fontScaleIdx = idx % FONT_SCALES.length;
    document.documentElement.classList.remove('scale-lg', 'scale-xl');
    if (FONT_SCALES[fontScaleIdx]) {
      document.documentElement.classList.add(FONT_SCALES[fontScaleIdx]);
    }
    document.getElementById('fontScaleBtn').textContent = FONT_LABELS[fontScaleIdx];
    safeSet('krudo_sets_scale', String(fontScaleIdx));
  }

  /* ---------- Drawing Canvas Overlay ---------- */
  const drawCanvas = document.getElementById('drawCanvas');
  const drawCtx = drawCanvas.getContext('2d');
  const penDock = document.getElementById('penDock');
  const penToggleBtn = document.getElementById('penToggleBtn');

  const penState = {
    active: false,
    drawing: false,
    color: '#EF4444',
    widths: [3, 6, 10],
    widthLabels: ['เส้นบาง', 'เส้นกลาง', 'เส้นหนา'],
    widthIdx: 1,
    strokes: [],
    currentStroke: null
  };

  function resizeDrawCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    drawCanvas.width = Math.floor(window.innerWidth * dpr);
    drawCanvas.height = Math.floor(window.innerHeight * dpr);
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawStrokes();
  }

  function redrawStrokes() {
    drawCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const stroke of penState.strokes) {
      if (stroke.points.length < 2) continue;
      drawCtx.beginPath();
      drawCtx.strokeStyle = stroke.color;
      drawCtx.lineWidth = stroke.width;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCtx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        drawCtx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      drawCtx.stroke();
    }
  }

  function setPenActive(on) {
    penState.active = on;
    drawCanvas.classList.toggle('drawing-active', on);
    penDock.classList.toggle('visible', on);
    penToggleBtn.classList.toggle('active', on);
    if (on) {
      showToast('เปิดโหมดปากกาวาดบนหน้าจอแล้ว');
    }
  }

  drawCanvas.addEventListener('pointerdown', e => {
    if (!penState.active) return;
    e.preventDefault();
    drawCanvas.setPointerCapture(e.pointerId);
    penState.drawing = true;
    penState.currentStroke = {
      color: penState.color,
      width: penState.widths[penState.widthIdx],
      points: [{ x: e.clientX, y: e.clientY }]
    };
    penState.strokes.push(penState.currentStroke);
  });

  drawCanvas.addEventListener('pointermove', e => {
    if (!penState.active || !penState.drawing || !penState.currentStroke) return;
    e.preventDefault();
    const pts = penState.currentStroke.points;
    const prev = pts[pts.length - 1];
    const cur = { x: e.clientX, y: e.clientY };
    pts.push(cur);

    drawCtx.beginPath();
    drawCtx.strokeStyle = penState.currentStroke.color;
    drawCtx.lineWidth = penState.currentStroke.width;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.moveTo(prev.x, prev.y);
    drawCtx.lineTo(cur.x, cur.y);
    drawCtx.stroke();
  });

  function endStroke() {
    penState.drawing = false;
    penState.currentStroke = null;
  }

  drawCanvas.addEventListener('pointerup', endStroke);
  drawCanvas.addEventListener('pointercancel', endStroke);

  /* ---------- Event Wiring ---------- */
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.mode-tab').forEach(btn => {
      const isAct = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    document.querySelectorAll('.mode-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `tab-${tabName}`);
    });
    if (tabName === 'reference') {
      renderMathIn(document.getElementById('tab-reference'));
    }
  }

  function initEvents() {
    // Tabs
    document.querySelectorAll('.mode-tab').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Venn Mode switcher
    document.querySelectorAll('[data-venn-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = btn.dataset.vennMode;
        state.vennMode = m;
        document.querySelectorAll('[data-venn-mode]').forEach(b => b.classList.toggle('active', b === btn));
        if (m === '2') {
          state.activeOpId = 'A_inter_B';
          state.selectedRegions = new Set(['11']);
        } else if (m === '3') {
          state.activeOpId = '3_inter';
          state.selectedRegions = new Set(['111']);
        }
        renderExplore();
      });
    });

    // De Morgan controls
    document.querySelectorAll('[data-dm-law]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.dmLaw = Number(btn.dataset.dmLaw);
        state.dmStep = 2;
        document.querySelectorAll('[data-dm-law]').forEach(b => b.classList.toggle('active', b === btn));
        renderExplore();
      });
    });

    document.getElementById('dmStepBtn').addEventListener('click', () => {
      state.dmStep = (state.dmStep + 1) % 3;
      renderExplore();
    });

    document.getElementById('dmResetBtn').addEventListener('click', () => {
      state.dmStep = 0;
      renderExplore();
    });

    // Set member inputs & presets
    ['inputU', 'inputA', 'inputB', 'inputC'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => renderExplore());
    });

    document.getElementById('presetSelect').addEventListener('change', e => {
      const p = PRESETS[e.target.value];
      if (!p) return;
      document.getElementById('inputU').value = p.U;
      document.getElementById('inputA').value = p.A;
      document.getElementById('inputB').value = p.B;
      document.getElementById('inputC').value = p.C;
      renderExplore();
      showToast('โหลดชุดข้อมูลตัวอย่างแล้ว');
    });

    // Power Set selector
    document.querySelectorAll('.n-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.powersetN = Number(btn.dataset.n);
        document.querySelectorAll('.n-btn').forEach(b => b.classList.toggle('active', b === btn));
        renderPowerSet();
      });
    });

    // Quiz controls
    document.querySelectorAll('[data-quiz-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.quiz.filter = btn.dataset.quizFilter;
        document.querySelectorAll('[data-quiz-filter]').forEach(b => b.classList.toggle('active', b === btn));
        loadNewQuizProblem();
      });
    });

    document.getElementById('quizRandomBtn').addEventListener('click', () => {
      loadNewQuizProblem();
      showToast('สุ่มโจทย์ใหม่แล้ว');
    });

    document.getElementById('quizToggleAnsBtn').addEventListener('click', () => {
      state.quiz.revealed = !state.quiz.revealed;
      if (state.quiz.revealed && state.quiz.current && state.quiz.step === 0) {
        state.quiz.step = state.quiz.current.steps.length;
      }
      renderQuiz();
    });

    document.getElementById('quizStepPrevBtn').addEventListener('click', () => {
      if (state.quiz.step > 0) {
        state.quiz.step--;
        renderQuiz();
      }
    });

    document.getElementById('quizStepNextBtn').addEventListener('click', () => {
      if (state.quiz.current && state.quiz.step < state.quiz.current.steps.length) {
        state.quiz.step++;
        renderQuiz();
      }
    });

    document.getElementById('quizStepAllBtn').addEventListener('click', () => {
      if (state.quiz.current) {
        state.quiz.step = state.quiz.current.steps.length;
        renderQuiz();
      }
    });

    document.getElementById('quizStepResetBtn').addEventListener('click', () => {
      state.quiz.step = 0;
      renderQuiz();
    });

    // Jump to De Morgan visual proof from Reference tab
    document.getElementById('jumpDemorganBtn').addEventListener('click', () => {
      switchTab('explore');
      state.vennMode = 'demorgan';
      state.dmLaw = 1;
      state.dmStep = 2;
      document.querySelectorAll('[data-venn-mode]').forEach(b => {
        b.classList.toggle('active', b.dataset.vennMode === 'demorgan');
      });
      renderExplore();
    });

    // Topbar utilities
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      const nextDark = !document.documentElement.classList.contains('dark');
      applyTheme(nextDark);
    });

    document.getElementById('fontScaleBtn').addEventListener('click', () => {
      applyFontScale(fontScaleIdx + 1);
      showToast(fontScaleIdx === 0 ? 'ขนาดตัวอักษรปกติ' : fontScaleIdx === 1 ? 'ขยายตัวอักษรระดับ 1 (จอทีวี)' : 'ขยายตัวอักษรระดับ 2 (หลังห้อง)');
    });

    document.getElementById('fullscreenBtn').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้'));
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    });

    // Pen controls
    penToggleBtn.addEventListener('click', () => setPenActive(!penState.active));
    document.getElementById('penCloseBtn').addEventListener('click', () => setPenActive(false));
    document.getElementById('penClearBtn').addEventListener('click', () => {
      penState.strokes = [];
      redrawStrokes();
    });
    document.getElementById('penUndoBtn').addEventListener('click', () => {
      penState.strokes.pop();
      redrawStrokes();
    });
    document.getElementById('penWidthBtn').addEventListener('click', e => {
      penState.widthIdx = (penState.widthIdx + 1) % penState.widths.length;
      e.currentTarget.textContent = penState.widthLabels[penState.widthIdx];
    });
    document.querySelectorAll('.color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        penState.color = dot.dataset.color;
        document.querySelectorAll('.color-dot').forEach(d => d.classList.toggle('active', d === dot));
      });
    });

    // Keyboard Shortcuts for Classroom Quiz: Space (Reveal/Hide) & R (Random)
    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (state.activeTab !== 'quiz') return;

      if (e.code === 'Space') {
        e.preventDefault();
        state.quiz.revealed = !state.quiz.revealed;
        if (state.quiz.revealed && state.quiz.current && state.quiz.step === 0) {
          state.quiz.step = state.quiz.current.steps.length;
        }
        renderQuiz();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        loadNewQuizProblem();
        showToast('สุ่มโจทย์ใหม่แล้ว (R)');
      }
    });

    window.addEventListener('resize', resizeDrawCanvas);
  }

  /* ---------- Bootstrap ---------- */
  function initApp() {
    // Restore preferences safely (Light Mode default)
    const savedTheme = safeGet('kru-do-math:theme', 'light');
    applyTheme(savedTheme === 'dark');

    const savedScale = parseInt(safeGet('krudo_sets_scale', '0'), 10);
    applyFontScale(Number.isNaN(savedScale) ? 0 : savedScale);

    resizeDrawCanvas();
    initEvents();
    renderExplore();
    renderPowerSet();
    loadNewQuizProblem();
    renderMathIn(document.body);
  }

  window.addEventListener('DOMContentLoaded', () => {
    // Wait briefly for deferred KaTeX scripts if still loading
    if (typeof window.katex !== 'undefined') {
      initApp();
    } else {
      window.addEventListener('load', initApp, { once: true });
    }
  });
})();

window.KruLessonLoaded = true;
