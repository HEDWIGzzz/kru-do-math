(function () {
  'use strict';

  /* ==================== SAFE STORAGE & UTILITIES ==================== */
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
      // Ignore storage errors in restricted environments
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  function renderTex(el, tex, displayMode) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, {
          displayMode: Boolean(displayMode),
          throwOnError: false,
          strict: false
        });
        return;
      } catch (e) {
        // Fallback below
      }
    }
    el.textContent = tex;
  }

  function renderAutoMath(root) {
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(root || document.body, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        // Ignore render error
      }
    }
  }

  function fmtNum(n) {
    if (n === Infinity) return '\\infty';
    if (n === -Infinity) return '-\\infty';
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    return Number(n.toFixed(2)).toString();
  }

  function fmtFactorTex(root, power) {
    let inner = 'x';
    if (root > 0) inner = `x - ${fmtNum(root)}`;
    else if (root < 0) inner = `x + ${fmtNum(-root)}`;
    if (power === 1) return root === 0 ? 'x' : `(${inner})`;
    return root === 0 ? `x^{${power}}` : `(${inner})^{${power}}`;
  }

  /* ==================== INTERVAL ALGEBRA ENGINE ==================== */
  function isIntervalEmpty(iv) {
    return iv.l > iv.r || (iv.l === iv.r && !(iv.lc && iv.rc));
  }

  function normalizeIntervals(list) {
    const clean = list
      .filter(iv => !isIntervalEmpty(iv))
      .map(iv => ({
        l: iv.l,
        r: iv.r,
        lc: iv.l === -Infinity ? false : Boolean(iv.lc),
        rc: iv.r === Infinity ? false : Boolean(iv.rc)
      }))
      .sort((a, b) => {
        if (a.l !== b.l) return a.l - b.l;
        if (a.lc !== b.lc) return a.lc ? -1 : 1;
        if (a.r !== b.r) return a.r - b.r;
        return a.rc ? 1 : -1;
      });

    const merged = [];
    for (const iv of clean) {
      if (merged.length === 0) {
        merged.push({ ...iv });
        continue;
      }
      const prev = merged[merged.length - 1];
      if (iv.l < prev.r || (iv.l === prev.r && (prev.rc || iv.lc))) {
        if (iv.r > prev.r) {
          prev.r = iv.r;
          prev.rc = iv.rc;
        } else if (iv.r === prev.r) {
          prev.rc = prev.rc || iv.rc;
        }
      } else {
        merged.push({ ...iv });
      }
    }
    return merged;
  }

  function complementIntervals(list) {
    const norm = normalizeIntervals(list);
    if (norm.length === 0) {
      return [{ l: -Infinity, r: Infinity, lc: false, rc: false }];
    }
    const res = [];
    let curL = -Infinity;
    let curLC = false;

    for (const iv of norm) {
      if (iv.l > curL || (iv.l === curL && curLC && !iv.lc)) {
        res.push({ l: curL, r: iv.l, lc: curLC, rc: !iv.lc });
      }
      curL = iv.r;
      curLC = !iv.rc;
    }
    if (curL < Infinity) {
      res.push({ l: curL, r: Infinity, lc: curLC, rc: false });
    }
    return normalizeIntervals(res);
  }

  function unionIntervals(a, b) {
    return normalizeIntervals([...a, ...b]);
  }

  function intersectIntervals(a, b) {
    const na = normalizeIntervals(a);
    const nb = normalizeIntervals(b);
    const res = [];
    for (const x of na) {
      for (const y of nb) {
        let l, lc, r, rc;
        if (x.l > y.l) { l = x.l; lc = x.lc; }
        else if (y.l > x.l) { l = y.l; lc = y.lc; }
        else { l = x.l; lc = x.lc && y.lc; }

        if (x.r < y.r) { r = x.r; rc = x.rc; }
        else if (y.r < x.r) { r = y.r; rc = y.rc; }
        else { r = x.r; rc = x.rc && y.rc; }

        res.push({ l, r, lc, rc });
      }
    }
    return normalizeIntervals(res);
  }

  function subtractIntervals(a, b) {
    return intersectIntervals(a, complementIntervals(b));
  }

  function intervalsToTex(list) {
    const norm = normalizeIntervals(list);
    if (norm.length === 0) return '\\emptyset';
    if (norm.length === 1 && norm[0].l === -Infinity && norm[0].r === Infinity) {
      return '(-\\infty, \\infty) = \\mathbb{R}';
    }
    return norm.map(iv => {
      if (iv.l === iv.r && iv.lc && iv.rc) {
        return `\\{${fmtNum(iv.l)}\\}`;
      }
      const lb = iv.lc ? '[' : '(';
      const rb = iv.rc ? ']' : ')';
      return `${lb}${fmtNum(iv.l)},\\, ${fmtNum(iv.r)}${rb}`;
    }).join(' \\cup ');
  }

  function intervalsToSetTex(list) {
    const norm = normalizeIntervals(list);
    if (norm.length === 0) return '\\emptyset';
    if (norm.length === 1 && norm[0].l === -Infinity && norm[0].r === Infinity) {
      return '\\{ x \\in \\mathbb{R} \\}';
    }
    const parts = norm.map(iv => {
      if (iv.l === iv.r && iv.lc && iv.rc) return `x = ${fmtNum(iv.l)}`;
      if (iv.l === -Infinity) return `x ${iv.rc ? '\\le' : '<'} ${fmtNum(iv.r)}`;
      if (iv.r === Infinity) return `x ${iv.lc ? '\\ge' : '>'} ${fmtNum(iv.l)}`;
      return `${fmtNum(iv.l)} ${iv.lc ? '\\le' : '<'} x ${iv.rc ? '\\le' : '<'} ${fmtNum(iv.r)}`;
    });
    return `\\{ x \\in \\mathbb{R} \\mid ${parts.join(' \\text{ หรือ } ')} \\}`;
  }

  /* ==================== SVG HELPER ==================== */
  function svgEl(tag, attrs, text) {
    const ns = 'http://www.w3.org/2000/svg';
    const el = document.createElementNS(ns, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
      }
    }
    if (text !== undefined) el.textContent = String(text);
    return el;
  }

  function drawIntervalTrack(svg, intervals, y, color, xMap, minVal, maxVal, strokeW) {
    const norm = normalizeIntervals(intervals);
    const sw = strokeW || 6;

    for (const iv of norm) {
      if (iv.l === iv.r && iv.lc && iv.rc) {
        if (iv.l >= minVal && iv.l <= maxVal) {
          svg.appendChild(svgEl('circle', {
            cx: xMap(iv.l), cy: y, r: 7,
            fill: color, stroke: 'var(--surface)', 'stroke-width': 2
          }));
        }
        continue;
      }

      const isLeftInf = iv.l < minVal;
      const isRightInf = iv.r > maxVal;
      const x1 = isLeftInf ? xMap(minVal) - 24 : xMap(iv.l);
      const x2 = isRightInf ? xMap(maxVal) + 24 : xMap(iv.r);

      svg.appendChild(svgEl('line', {
        x1, y1: y, x2, y2: y,
        stroke: color, 'stroke-width': sw, 'stroke-linecap': 'round'
      }));

      if (isLeftInf) {
        svg.appendChild(svgEl('polygon', {
          points: `${x1 - 10},${y} ${x1 + 3},${y - 7} ${x1 + 3},${y + 7}`,
          fill: color
        }));
      } else {
        svg.appendChild(svgEl('circle', {
          cx: x1, cy: y, r: 7,
          fill: iv.lc ? color : 'var(--surface)',
          stroke: color, 'stroke-width': 3
        }));
      }

      if (isRightInf) {
        svg.appendChild(svgEl('polygon', {
          points: `${x2 + 10},${y} ${x2 - 3},${y - 7} ${x2 - 3},${y + 7}`,
          fill: color
        }));
      } else {
        svg.appendChild(svgEl('circle', {
          cx: x2, cy: y, r: 7,
          fill: iv.rc ? color : 'var(--surface)',
          stroke: color, 'stroke-width': 3
        }));
      }
    }
  }

  /* ==================== LAB 1.1: NUMBER LINE & INTERVALS ==================== */
  const intState = lessonExamples.intState();

  function getIntervalArr(cfg) {
    return normalizeIntervals([{
      l: cfg.lInf ? -Infinity : cfg.l,
      r: cfg.rInf ? Infinity : cfg.r,
      lc: cfg.lInf ? false : cfg.lc,
      rc: cfg.rInf ? false : cfg.rc
    }]);
  }

  function syncIntervalButtons() {
    ['a', 'b'].forEach(key => {
      const cfg = intState[key.toUpperCase()];
      const activeClass = key === 'a' ? 'active' : 'active-violet';

      document.getElementById(`${key}-l-inf`).className = 'pill-btn' + (cfg.lInf ? ` ${activeClass}` : '');
      document.getElementById(`${key}-l-open`).className = 'pill-btn' + (!cfg.lInf && !cfg.lc ? ` ${activeClass}` : '');
      document.getElementById(`${key}-l-closed`).className = 'pill-btn' + (!cfg.lInf && cfg.lc ? ` ${activeClass}` : '');
      document.getElementById(`${key}-l-slider`).disabled = cfg.lInf;
      document.getElementById(`${key}-l-slider`).value = cfg.l;
      document.getElementById(`${key}-l-val-label`).textContent = cfg.lInf ? '-∞' : String(cfg.l);

      document.getElementById(`${key}-r-inf`).className = 'pill-btn' + (cfg.rInf ? ` ${activeClass}` : '');
      document.getElementById(`${key}-r-open`).className = 'pill-btn' + (!cfg.rInf && !cfg.rc ? ` ${activeClass}` : '');
      document.getElementById(`${key}-r-closed`).className = 'pill-btn' + (!cfg.rInf && cfg.rc ? ` ${activeClass}` : '');
      document.getElementById(`${key}-r-slider`).disabled = cfg.rInf;
      document.getElementById(`${key}-r-slider`).value = cfg.r;
      document.getElementById(`${key}-r-val-label`).textContent = cfg.rInf ? '+∞' : String(cfg.r);
    });
  }

  function updateIntervalLab() {
    // Ensure l <= r when finite
    ['A', 'B'].forEach(k => {
      const cfg = intState[k];
      if (!cfg.lInf && !cfg.rInf && cfg.l > cfg.r) {
        cfg.r = cfg.l;
      }
    });
    syncIntervalButtons();

    const arrA = getIntervalArr(intState.A);
    const arrB = getIntervalArr(intState.B);
    let res = [];
    let opLabelTex = 'A \\cup B';

    if (intState.op === 'union') { res = unionIntervals(arrA, arrB); opLabelTex = 'A \\cup B'; }
    else if (intState.op === 'intersect') { res = intersectIntervals(arrA, arrB); opLabelTex = 'A \\cap B'; }
    else if (intState.op === 'diffAB') { res = subtractIntervals(arrA, arrB); opLabelTex = 'A - B'; }
    else if (intState.op === 'diffBA') { res = subtractIntervals(arrB, arrA); opLabelTex = 'B - A'; }
    else if (intState.op === 'compA') { res = complementIntervals(arrA); opLabelTex = "A'"; }

    renderTex(document.getElementById('out-int-A'), intervalsToTex(arrA), false);
    renderTex(document.getElementById('out-set-A'), intervalsToSetTex(arrA), false);
    renderTex(document.getElementById('out-int-B'), intervalsToTex(arrB), false);
    renderTex(document.getElementById('out-set-B'), intervalsToSetTex(arrB), false);

    const resLabelEl = document.getElementById('out-res-label');
    resLabelEl.innerHTML = 'ผลลัพธ์ ';
    const sp = document.createElement('span');
    renderTex(sp, opLabelTex, false);
    resLabelEl.appendChild(sp);

    renderTex(document.getElementById('out-int-Res'), intervalsToTex(res), false);
    renderTex(document.getElementById('out-set-Res'), intervalsToSetTex(res), false);

    // Draw SVG
    const svg = document.getElementById('svg-interval');
    svg.innerHTML = '';
    const minV = -9, maxV = 9;
    const padL = 95, padR = 55;
    const xMap = v => padL + ((v - minV) / (maxV - minV)) * (920 - padL - padR);

    // Vertical dashed guide lines for finite endpoints
    const guides = new Set();
    [...arrA, ...arrB].forEach(iv => {
      if (isFinite(iv.l)) guides.add(iv.l);
      if (isFinite(iv.r)) guides.add(iv.r);
    });
    guides.forEach(v => {
      svg.appendChild(svgEl('line', {
        x1: xMap(v), y1: 28, x2: xMap(v), y2: 215,
        stroke: 'var(--border-strong)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4'
      }));
    });

    // Track labels
    svg.appendChild(svgEl('text', { x: 18, y: 54, fill: 'var(--primary)', 'font-weight': '700', 'font-size': 15 }, 'ช่วง A'));
    svg.appendChild(svgEl('text', { x: 18, y: 112, fill: 'var(--secondary)', 'font-weight': '700', 'font-size': 15 }, 'ช่วง B'));
    svg.appendChild(svgEl('text', { x: 18, y: 178, fill: 'var(--success)', 'font-weight': '700', 'font-size': 15 }, 'ผลลัพธ์'));

    // Subtle guide rails for each track
    [48, 106, 172].forEach(y => {
      svg.appendChild(svgEl('line', {
        x1: xMap(minV) - 20, y1: y, x2: xMap(maxV) + 20, y2: y,
        stroke: 'var(--border)', 'stroke-width': 2
      }));
    });

    drawIntervalTrack(svg, arrA, 48, 'var(--primary)', xMap, minV, maxV, 6);
    drawIntervalTrack(svg, arrB, 106, 'var(--secondary)', xMap, minV, maxV, 6);
    drawIntervalTrack(svg, res, 172, 'var(--success)', xMap, minV, maxV, 8);

    if (res.length === 0) {
      svg.appendChild(svgEl('text', {
        x: xMap(0), y: 162, 'text-anchor': 'middle',
        fill: 'var(--danger)', 'font-weight': '700', 'font-size': 14
      }, 'เซตว่าง (∅) — ไม่มีจำนวนจริงที่สอดคล้อง'));
    }

    // Main axis at y = 225
    const axisY = 225;
    svg.appendChild(svgEl('line', {
      x1: xMap(minV) - 28, y1: axisY, x2: xMap(maxV) + 28, y2: axisY,
      stroke: 'var(--text)', 'stroke-width': 2.2
    }));
    svg.appendChild(svgEl('polygon', {
      points: `${xMap(minV) - 36},${axisY} ${xMap(minV) - 24},${axisY - 5} ${xMap(minV) - 24},${axisY + 5}`,
      fill: 'var(--text)'
    }));
    svg.appendChild(svgEl('polygon', {
      points: `${xMap(maxV) + 36},${axisY} ${xMap(maxV) + 24},${axisY - 5} ${xMap(maxV) + 24},${axisY + 5}`,
      fill: 'var(--text)'
    }));

    for (let v = minV; v <= maxV; v++) {
      const x = xMap(v);
      svg.appendChild(svgEl('line', {
        x1: x, y1: axisY - 6, x2: x, y2: axisY + 6,
        stroke: v === 0 ? 'var(--primary)' : 'var(--text-muted)',
        'stroke-width': v === 0 ? 2.5 : 1.5
      }));
      svg.appendChild(svgEl('text', {
        x: x, y: axisY + 24, 'text-anchor': 'middle',
        fill: v === 0 ? 'var(--primary)' : 'var(--text-muted)',
        'font-size': 13, 'font-weight': v === 0 ? '700' : '500'
      }, v));
    }
  }

  function initIntervalLab() {
    ['a', 'b'].forEach(key => {
      const cfg = intState[key.toUpperCase()];
      document.getElementById(`${key}-l-inf`).addEventListener('click', () => { cfg.lInf = true; updateIntervalLab(); });
      document.getElementById(`${key}-l-open`).addEventListener('click', () => { cfg.lInf = false; cfg.lc = false; updateIntervalLab(); });
      document.getElementById(`${key}-l-closed`).addEventListener('click', () => { cfg.lInf = false; cfg.lc = true; updateIntervalLab(); });
      document.getElementById(`${key}-l-slider`).addEventListener('input', e => {
        cfg.lInf = false;
        cfg.l = Number(e.target.value);
        if (!cfg.rInf && cfg.l > cfg.r) cfg.r = cfg.l;
        updateIntervalLab();
      });

      document.getElementById(`${key}-r-inf`).addEventListener('click', () => { cfg.rInf = true; updateIntervalLab(); });
      document.getElementById(`${key}-r-open`).addEventListener('click', () => { cfg.rInf = false; cfg.rc = false; updateIntervalLab(); });
      document.getElementById(`${key}-r-closed`).addEventListener('click', () => { cfg.rInf = false; cfg.rc = true; updateIntervalLab(); });
      document.getElementById(`${key}-r-slider`).addEventListener('input', e => {
        cfg.rInf = false;
        cfg.r = Number(e.target.value);
        if (!cfg.lInf && cfg.r < cfg.l) cfg.l = cfg.r;
        updateIntervalLab();
      });
    });

    document.querySelectorAll('#interval-op-group .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#interval-op-group .pill-btn').forEach(b => b.classList.remove('active-emerald'));
        btn.classList.add('active-emerald');
        intState.op = btn.dataset.op;
        updateIntervalLab();
      });
    });

    document.querySelectorAll('#interval-presets .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.preset;
        if (p === 'overlap') {
          intState.A = { l: -3, r: 4, lc: true, rc: false, lInf: false, rInf: false };
          intState.B = { l: 1, r: 6, lc: false, rc: true, lInf: false, rInf: false };
        } else if (p === 'disjoint') {
          intState.A = { l: -6, r: -1, lc: true, rc: true, lInf: false, rInf: false };
          intState.B = { l: 2, r: 7, lc: false, rc: true, lInf: false, rInf: false };
        } else if (p === 'infinite') {
          intState.A = { l: -8, r: 2, lc: false, rc: true, lInf: true, rInf: false };
          intState.B = { l: -2, r: 8, lc: false, rc: false, lInf: false, rInf: true };
        } else if (p === 'subset') {
          intState.A = { l: -5, r: 6, lc: false, rc: true, lInf: false, rInf: false };
          intState.B = { l: -1, r: 3, lc: true, rc: false, lInf: false, rInf: false };
        }
        updateIntervalLab();
      });
    });

    updateIntervalLab();
  }

  /* ==================== LAB 1.2: SIGN-CHART INEQUALITY LAB ==================== */
  const scState = {
    tpl: 'poly2',
    op: '>=',
    a: -2,
    b: 3,
    c: 1,
    k: 2,
    testX: 0
  };

  function getSignChartFactors() {
    const { tpl, a, b, c, k } = scState;
    if (tpl === 'poly2') {
      return { num: [{ root: a, pow: 1 }, { root: b, pow: 1 }], den: [] };
    }
    if (tpl === 'poly3') {
      return { num: [{ root: a, pow: 1 }, { root: b, pow: 1 }, { root: c, pow: 1 }], den: [] };
    }
    if (tpl === 'even') {
      return { num: [{ root: a, pow: 1 }, { root: k, pow: 2 }], den: [] };
    }
    if (tpl === 'rational') {
      return { num: [{ root: a, pow: 1 }, { root: b, pow: 1 }], den: [{ root: c, pow: 1 }] };
    }
    return { num: [{ root: a, pow: 1 }, { root: k, pow: 2 }], den: [{ root: c, pow: 1 }] };
  }

  function evalSignChartAt(x, factors) {
    let denVal = 1;
    for (const f of factors.den) {
      denVal *= Math.pow(x - f.root, f.pow);
    }
    if (Math.abs(denVal) < 1e-12) return { undefined: true, val: NaN };

    let numVal = 1;
    for (const f of factors.num) {
      numVal *= Math.pow(x - f.root, f.pow);
    }
    return { undefined: false, val: numVal / denVal };
  }

  function satisfiesOp(val, op) {
    if (Number.isNaN(val)) return false;
    if (op === '>') return val > 1e-12;
    if (op === '>=') return val > -1e-12;
    if (op === '<') return val < -1e-12;
    if (op === '<=') return val < 1e-12;
    return false;
  }

  function renderSignChartSliders() {
    const box = document.getElementById('sc-sliders-container');
    const tpl = scState.tpl;
    const defs = [];
    if (tpl === 'poly2') {
      defs.push({ key: 'a', label: 'ค่าวิกฤต a (ตัวเศษ)' }, { key: 'b', label: 'ค่าวิกฤต b (ตัวเศษ)' });
    } else if (tpl === 'poly3') {
      defs.push({ key: 'a', label: 'ค่าวิกฤต a' }, { key: 'b', label: 'ค่าวิกฤต b' }, { key: 'c', label: 'ค่าวิกฤต c' });
    } else if (tpl === 'even') {
      defs.push({ key: 'a', label: 'ค่าวิกฤต a (กำลัง 1)' }, { key: 'k', label: 'ค่าวิกฤต k (กำลังคู่!)' });
    } else if (tpl === 'rational') {
      defs.push({ key: 'a', label: 'ตัวเศษ a' }, { key: 'b', label: 'ตัวเศษ b' }, { key: 'c', label: 'ตัวส่วน c (ห้ามเป็น 0!)' });
    } else {
      defs.push({ key: 'a', label: 'ตัวเศษ a (กำลัง 1)' }, { key: 'k', label: 'ตัวเศษ k (กำลังคู่!)' }, { key: 'c', label: 'ตัวส่วน c (ห้ามเป็น 0!)' });
    }

    box.innerHTML = '';
    defs.forEach(d => {
      const wrap = document.createElement('div');
      wrap.style.marginBottom = '0.65rem';
      wrap.innerHTML = `
        <div class="control-row" style="margin-bottom:0.2rem;">
          <span class="control-label">${d.label}</span>
          <strong id="sc-val-${d.key}">${scState[d.key]}</strong>
        </div>
        <input type="range" id="sc-sl-${d.key}" min="-6" max="6" step="1" value="${scState[d.key]}" />
      `;
      box.appendChild(wrap);
      wrap.querySelector('input').addEventListener('input', e => {
        scState[d.key] = Number(e.target.value);
        document.getElementById(`sc-val-${d.key}`).textContent = String(scState[d.key]);
        updateSignChartLab();
      });
    });
  }

  function updateSignChartLab() {
    const factors = getSignChartFactors();
    const opTexMap = { '>=': '\\ge', '>': '>', '<=': '\\le', '<': '<' };
    const opTex = opTexMap[scState.op];

    const numTex = factors.num.map(f => fmtFactorTex(f.root, f.pow)).join('');
    const denTex = factors.den.map(f => fmtFactorTex(f.root, f.pow)).join('');
    const exprTex = denTex ? `\\dfrac{${numTex}}{${denTex}}` : numTex;
    renderTex(document.getElementById('sc-equation'), `${exprTex} ${opTex} 0`, true);

    // Aggregate distinct critical points
    const map = new Map();
    factors.num.forEach(f => {
      if (!map.has(f.root)) map.set(f.root, { root: f.root, numPow: 0, denPow: 0 });
      map.get(f.root).numPow += f.pow;
    });
    factors.den.forEach(f => {
      if (!map.has(f.root)) map.set(f.root, { root: f.root, numPow: 0, denPow: 0 });
      map.get(f.root).denPow += f.pow;
    });
    const crits = Array.from(map.values()).sort((u, v) => u.root - v.root);

    // Build open segments & compute signs
    const bounds = [-Infinity, ...crits.map(c => c.root), Infinity];
    const segments = [];
    const solParts = [];

    for (let i = 0; i < bounds.length - 1; i++) {
      const l = bounds[i];
      const r = bounds[i + 1];
      let mid;
      if (l === -Infinity && r === Infinity) mid = 0;
      else if (l === -Infinity) mid = r - 1;
      else if (r === Infinity) mid = l + 1;
      else mid = (l + r) / 2;

      const ev = evalSignChartAt(mid, factors);
      const sign = ev.val > 0 ? 1 : -1;
      const ok = satisfiesOp(ev.val, scState.op);
      segments.push({ l, r, sign, ok });
      if (ok) {
        solParts.push({ l, r, lc: false, rc: false });
      }
    }

    // Check each critical point inclusion
    const specialNotes = [];
    crits.forEach(cp => {
      const isDen = cp.denPow > 0;
      const totalPow = cp.numPow + cp.denPow;
      const isEvenSwitch = totalPow % 2 === 0;
      cp.isDen = isDen;
      cp.isEvenSwitch = isEvenSwitch;
      cp.included = !isDen && (scState.op === '>=' || scState.op === '<=');

      if (cp.included) {
        solParts.push({ l: cp.root, r: cp.root, lc: true, rc: true });
      }
      if (isDen) {
        specialNotes.push(`• $x = ${cp.root}$ ทำให้ตัวส่วนเป็น $0$ จึงต้องเป็น <strong>จุดโปร่งเสมอ</strong> (ไม่รวมในคำตอบ)`);
      }
      if (isEvenSwitch) {
        specialNotes.push(`• ที่ $x = ${cp.root}$ มีดีกรีรวมเป็นเลขคู่ (${totalPow}) → <strong>เครื่องหมายซ้าย-ขวาไม่สลับ</strong>`);
      }
    });

    const solIntervals = normalizeIntervals(solParts);
    renderTex(document.getElementById('sc-solution'), intervalsToTex(solIntervals), false);

    const notesEl = document.getElementById('sc-special-notes');
    notesEl.innerHTML = specialNotes.length
      ? specialNotes.join('<br>')
      : '• ทุกค่าวิกฤตมีดีกรีคี่ เครื่องหมายจึงสลับจากขวาไปซ้าย (+ , - , + , ...)';
    renderAutoMath(notesEl);

    // Draw Sign-Chart SVG
    const svg = document.getElementById('svg-signchart');
    svg.innerHTML = '';
    const minV = -8, maxV = 8;
    const padL = 55, padR = 55;
    const xMap = v => padL + ((v - minV) / (maxV - minV)) * (920 - padL - padR);
    const axisY = 128;

    // Shaded solution zones & +/- sign badges
    segments.forEach(seg => {
      const x1 = seg.l === -Infinity ? xMap(minV) - 24 : xMap(seg.l);
      const x2 = seg.r === Infinity ? xMap(maxV) + 24 : xMap(seg.r);
      const cx = (x1 + x2) / 2;

      if (seg.ok) {
        svg.appendChild(svgEl('rect', {
          x: x1, y: 48, width: Math.max(0, x2 - x1), height: axisY - 48,
          fill: 'var(--success)', opacity: 0.14
        }));
      }

      const badgeColor = seg.sign > 0 ? 'var(--success)' : 'var(--danger)';
      const badgeBg = seg.sign > 0 ? 'var(--success-soft)' : 'var(--danger-soft)';
      svg.appendChild(svgEl('rect', {
        x: cx - 18, y: 66, width: 36, height: 30, rx: 8,
        fill: badgeBg, stroke: badgeColor, 'stroke-width': 2
      }));
      svg.appendChild(svgEl('text', {
        x: cx, y: 87, 'text-anchor': 'middle',
        fill: badgeColor, 'font-size': 20, 'font-weight': '700'
      }, seg.sign > 0 ? '+' : '−'));
    });

    // Main axis
    svg.appendChild(svgEl('line', {
      x1: xMap(minV) - 26, y1: axisY, x2: xMap(maxV) + 26, y2: axisY,
      stroke: 'var(--text)', 'stroke-width': 2.2
    }));
    svg.appendChild(svgEl('polygon', {
      points: `${xMap(minV) - 34},${axisY} ${xMap(minV) - 22},${axisY - 5} ${xMap(minV) - 22},${axisY + 5}`,
      fill: 'var(--text)'
    }));
    svg.appendChild(svgEl('polygon', {
      points: `${xMap(maxV) + 34},${axisY} ${xMap(maxV) + 22},${axisY - 5} ${xMap(maxV) + 22},${axisY + 5}`,
      fill: 'var(--text)'
    }));

    // Solution bold line on axis
    drawIntervalTrack(svg, solIntervals, axisY, 'var(--success)', xMap, minV, maxV, 7);

    // Integer ticks
    for (let v = minV; v <= maxV; v++) {
      const x = xMap(v);
      svg.appendChild(svgEl('line', {
        x1: x, y1: axisY - 5, x2: x, y2: axisY + 5,
        stroke: 'var(--text-subtle)', 'stroke-width': 1.2
      }));
      svg.appendChild(svgEl('text', {
        x: x, y: axisY + 24, 'text-anchor': 'middle',
        fill: 'var(--text-subtle)', 'font-size': 12
      }, v));
    }

    // Critical points markers & warning labels
    crits.forEach(cp => {
      const cx = xMap(cp.root);
      svg.appendChild(svgEl('line', {
        x1: cx, y1: 42, x2: cx, y2: axisY - 8,
        stroke: cp.isDen ? 'var(--danger)' : 'var(--primary)',
        'stroke-width': 1.8, 'stroke-dasharray': '4 3'
      }));
      svg.appendChild(svgEl('circle', {
        cx, cy: axisY, r: 8,
        fill: cp.included ? 'var(--success)' : 'var(--surface)',
        stroke: cp.isDen ? 'var(--danger)' : 'var(--success)',
        'stroke-width': 3
      }));

      if (cp.isDen) {
        svg.appendChild(svgEl('text', {
          x: cx, y: 34, 'text-anchor': 'middle',
          fill: 'var(--danger)', 'font-size': 11.5, 'font-weight': '700'
        }, 'ส่วน≠0 (โปร่ง)'));
      } else if (cp.isEvenSwitch) {
        svg.appendChild(svgEl('text', {
          x: cx, y: 34, 'text-anchor': 'middle',
          fill: 'var(--amber)', 'font-size': 11.5, 'font-weight': '700'
        }, 'กำลังคู่ (ไม่สลับ)'));
      }
    });

    // Test point pin
    const tx = xMap(scState.testX);
    svg.appendChild(svgEl('line', {
      x1: tx, y1: axisY + 34, x2: tx, y2: axisY + 10,
      stroke: 'var(--amber)', 'stroke-width': 3
    }));
    svg.appendChild(svgEl('polygon', {
      points: `${tx},${axisY + 8} ${tx - 7},${axisY + 20} ${tx + 7},${axisY + 20}`,
      fill: 'var(--amber)'
    }));
    svg.appendChild(svgEl('rect', {
      x: tx - 38, y: axisY + 34, width: 76, height: 26, rx: 8,
      fill: 'var(--amber)'
    }));
    svg.appendChild(svgEl('text', {
      x: tx, y: axisY + 51, 'text-anchor': 'middle',
      fill: '#FFFFFF', 'font-size': 12.5, 'font-weight': '700'
    }, `x = ${scState.testX}`));

    // Update Test Point Inspector
    document.getElementById('sc-test-x-badge').textContent = `x = ${scState.testX}`;
    const evTest = evalSignChartAt(scState.testX, factors);
    const verdictEl = document.getElementById('sc-test-verdict');

    if (evTest.undefined) {
      verdictEl.innerHTML = '<span class="badge-tag badge-rose" style="font-size:0.9rem;">หาค่าไม่ได้ (ตัวส่วนเป็น 0) ✗</span>';
    } else {
      const ok = satisfiesOp(evTest.val, scState.op);
      const valStr = fmtNum(evTest.val);
      verdictEl.innerHTML = ok
        ? `<span class="badge-tag badge-emerald" style="font-size:0.9rem;">ค่าทั้งหมด = ${valStr} → จริง ✓ (อยู่ในคำตอบ)</span>`
        : `<span class="badge-tag badge-rose" style="font-size:0.9rem;">ค่าทั้งหมด = ${valStr} → เท็จ ✗ (ไม่อยู่ในคำตอบ)</span>`;
    }

    const pillsEl = document.getElementById('sc-factor-pills');
    pillsEl.innerHTML = '';
    const allFactors = [
      ...factors.num.map(f => ({ ...f, role: 'เศษ' })),
      ...factors.den.map(f => ({ ...f, role: 'ส่วน' }))
    ];
    allFactors.forEach(f => {
      const val = Math.pow(scState.testX - f.root, f.pow);
      const pill = document.createElement('div');
      pill.className = 'factor-pill';
      const mathSpan = document.createElement('span');
      renderTex(mathSpan, fmtFactorTex(f.root, f.pow), false);

      const sClass = Math.abs(val) < 1e-12 ? 'sign-zero' : (val > 0 ? 'sign-pos' : 'sign-neg');
      const sChar = Math.abs(val) < 1e-12 ? '0' : (val > 0 ? '+' : '−');

      pill.appendChild(document.createTextNode(`[${f.role}] `));
      pill.appendChild(mathSpan);
      pill.appendChild(document.createTextNode(` = ${fmtNum(val)} `));
      const b = document.createElement('span');
      b.className = `sign-badge ${sClass}`;
      b.textContent = sChar;
      pill.appendChild(b);
      pillsEl.appendChild(pill);
    });
  }

  function initSignChartLab() {
    document.querySelectorAll('#sc-template-group .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#sc-template-group .pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        scState.tpl = btn.dataset.tpl;
        renderSignChartSliders();
        updateSignChartLab();
      });
    });

    document.querySelectorAll('#sc-op-group .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#sc-op-group .pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        scState.op = btn.dataset.op;
        updateSignChartLab();
      });
    });

    const testSlider = document.getElementById('sc-test-slider');
    testSlider.addEventListener('input', e => {
      scState.testX = Number(e.target.value);
      updateSignChartLab();
    });

    // Click / drag on Sign-Chart SVG
    const svg = document.getElementById('svg-signchart');
    let dragging = false;
    function pickXFromEvent(e) {
      const rect = svg.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const svgX = ((clientX - rect.left) / rect.width) * 920;
      const padL = 55, padR = 55;
      const norm = (svgX - padL) / (920 - padL - padR);
      const raw = -8 + norm * 16;
      const snapped = Math.max(-8, Math.min(8, Math.round(raw * 2) / 2));
      scState.testX = snapped;
      testSlider.value = snapped;
      updateSignChartLab();
    }
    svg.addEventListener('pointerdown', e => { dragging = true; pickXFromEvent(e); });
    window.addEventListener('pointermove', e => { if (dragging) pickXFromEvent(e); });
    window.addEventListener('pointerup', () => { dragging = false; });

    renderSignChartSliders();
    updateSignChartLab();
  }

  /* ==================== LAB 1.3A: ABSOLUTE VALUE DISTANCE LAB ==================== */
  const absState = {
    mode: 'lt',
    c: 2,
    r: 3,
    a: 2,
    b: -4,
    rhs: 6
  };

  function renderAbsControls() {
    const box = document.getElementById('abs-controls-box');
    if (absState.mode !== 'linear') {
      box.innerHTML = `
        <div class="control-row">
          <strong>ปรับจุดกึ่งกลาง $c$ และระยะห่าง $r$</strong>
        </div>
        <div class="control-row" style="margin-top:0.5rem;">
          <span class="control-label">จุดกึ่งกลาง $c$:</span>
          <strong id="abs-c-lbl">${absState.c}</strong>
        </div>
        <input type="range" id="abs-c-sl" min="-5" max="5" step="1" value="${absState.c}" />
        <div class="control-row" style="margin-top:0.75rem;">
          <span class="control-label">ระยะห่าง $r$ (ลองปรับ $r \le 0$ เพื่อดูกรณีพิเศษ!):</span>
          <strong id="abs-r-lbl">${absState.r}</strong>
        </div>
        <input type="range" id="abs-r-sl" min="-2" max="6" step="1" value="${absState.r}" />
      `;
      renderAutoMath(box);
      document.getElementById('abs-c-sl').addEventListener('input', e => {
        absState.c = Number(e.target.value);
        document.getElementById('abs-c-lbl').textContent = String(absState.c);
        updateAbsLab();
      });
      document.getElementById('abs-r-sl').addEventListener('input', e => {
        absState.r = Number(e.target.value);
        document.getElementById('abs-r-lbl').textContent = String(absState.r);
        updateAbsLab();
      });
    } else {
      box.innerHTML = `
        <div class="control-row">
          <strong>ปรับค่าสัมประสิทธิ์ในสมการ $|ax + b| = c$</strong>
        </div>
        <div class="control-row" style="margin-top:0.45rem;">
          <span class="control-label">ค่า $a$ ($a \neq 0$):</span>
          <strong id="abs-a-lbl">${absState.a}</strong>
        </div>
        <input type="range" id="abs-a-sl" min="1" max="4" step="1" value="${absState.a}" />
        <div class="control-row" style="margin-top:0.55rem;">
          <span class="control-label">ค่า $b$:</span>
          <strong id="abs-b-lbl">${absState.b}</strong>
        </div>
        <input type="range" id="abs-b-sl" min="-8" max="8" step="1" value="${absState.b}" />
        <div class="control-row" style="margin-top:0.55rem;">
          <span class="control-label">ค่า $c$ (ขวามือ):</span>
          <strong id="abs-rhs-lbl">${absState.rhs}</strong>
        </div>
        <input type="range" id="abs-rhs-sl" min="-2" max="10" step="1" value="${absState.rhs}" />
      `;
      renderAutoMath(box);
      document.getElementById('abs-a-sl').addEventListener('input', e => {
        absState.a = Number(e.target.value);
        document.getElementById('abs-a-lbl').textContent = String(absState.a);
        updateAbsLab();
      });
      document.getElementById('abs-b-sl').addEventListener('input', e => {
        absState.b = Number(e.target.value);
        document.getElementById('abs-b-lbl').textContent = String(absState.b);
        updateAbsLab();
      });
      document.getElementById('abs-rhs-sl').addEventListener('input', e => {
        absState.rhs = Number(e.target.value);
        document.getElementById('abs-rhs-lbl').textContent = String(absState.rhs);
        updateAbsLab();
      });
    }
  }

  function updateAbsLab() {
    const mode = absState.mode;
    let center, radius, opSym, eqTex;

    if (mode === 'linear') {
      const { a, b, rhs } = absState;
      center = -b / a;
      radius = rhs / Math.abs(a);
      opSym = '=';
      const axStr = a === 1 ? 'x' : `${a}x`;
      const bStr = b === 0 ? '' : (b > 0 ? ` + ${b}` : ` - ${-b}`);
      eqTex = `|${axStr}${bStr}| = ${rhs}`;
    } else {
      center = absState.c;
      radius = absState.r;
      const map = { lt: '<', le: '\\le', gt: '>', ge: '\\ge', eq: '=' };
      opSym = map[mode];
      const inner = center === 0 ? 'x' : (center > 0 ? `x - ${center}` : `x + ${-center}`);
      eqTex = `|${inner}| ${opSym} ${radius}`;
    }

    renderTex(document.getElementById('abs-equation'), eqTex, true);

    // Compute solution intervals & explanation
    let sol = [];
    let geoText = '';
    let stepsHtml = '';
    const L = center - radius;
    const R = center + radius;

    if (radius < 0) {
      if (mode === 'gt' || mode === 'ge') {
        sol = [{ l: -Infinity, r: Infinity, lc: false, rc: false }];
        geoText = `เนื่องจากค่าสัมบูรณ์ไม่ติดลบเสมอ ($\\ge 0 > ${fmtNum(radius)}$) จึงเป็นจริงทุกจำนวนจริง`;
        stepsHtml = `ค่าสัมบูรณ์ $\\ge 0$ เสมอ ซึ่งมากกว่า $${fmtNum(radius)}$ ทุกค่า $x$<br><strong>เซตคำตอบ:</strong> $\\mathbb{R}$`;
      } else {
        sol = [];
        geoText = `ระยะห่างติดลบไม่ได้! ไม่มีจำนวนจริงใดที่ค่าสัมบูรณ์ ${mode === 'eq' || mode === 'linear' ? 'เท่ากับ' : 'น้อยกว่า'} $${fmtNum(radius)}$`;
        stepsHtml = `ค่าสัมบูรณ์เป็นจำนวนลบไม่ได้<br><strong>เซตคำตอบ:</strong> $\\emptyset$`;
      }
    } else if (radius === 0) {
      if (mode === 'eq' || mode === 'linear' || mode === 'le') {
        sol = [{ l: center, r: center, lc: true, rc: true }];
        geoText = `ระยะห่างจากจุดกึ่งกลาง $${fmtNum(center)}$ เท่ากับ $0$ หน่วย คือจุด $x = ${fmtNum(center)}$ เพียงจุดเดียว`;
        stepsHtml = `มีคำตอบเดียวที่ $x = ${fmtNum(center)}$<br><strong>เซตคำตอบ:</strong> $\\{${fmtNum(center)}\\}$`;
      } else if (mode === 'lt') {
        sol = [];
        geoText = `ระยะห่างน้อยกว่า $0$ เป็นไปไม่ได้`;
        stepsHtml = `ค่าสัมบูรณ์น้อยกว่า $0$ ไม่ได้<br><strong>เซตคำตอบ:</strong> $\\emptyset$`;
      } else if (mode === 'ge') {
        sol = [{ l: -Infinity, r: Infinity, lc: false, rc: false }];
        geoText = `ระยะห่างจาก $${fmtNum(center)}$ มากกว่าหรือเท่ากับ $0$ เสมอ`;
        stepsHtml = `เป็นจริงสำหรับทุกจำนวนจริง<br><strong>เซตคำตอบ:</strong> $\\mathbb{R}$`;
      } else if (mode === 'gt') {
        sol = [
          { l: -Infinity, r: center, lc: false, rc: false },
          { l: center, r: Infinity, lc: false, rc: false }
        ];
        geoText = `ระยะห่างจาก $${fmtNum(center)}$ มากกว่า $0$ คือทุกจุดยกเว้น $${fmtNum(center)}$`;
        stepsHtml = `ทุกจำนวนจริงยกเว้น $x = ${fmtNum(center)}$<br><strong>เซตคำตอบ:</strong> $\\mathbb{R} - \\{${fmtNum(center)}\\}$`;
      }
    } else {
      // radius > 0
      if (mode === 'lt' || mode === 'le') {
        const closed = mode === 'le';
        sol = [{ l: L, r: R, lc: closed, rc: closed }];
        geoText = `ระยะห่างจากจุดกึ่งกลาง $${fmtNum(center)}$ ไปทางซ้ายและขวา${closed ? 'ไม่เกิน' : 'น้อยกว่า'} $${fmtNum(radius)}$ หน่วย`;
        const s = closed ? '\\le' : '<';
        stepsHtml = `$-${fmtNum(radius)} ${s} x - (${fmtNum(center)}) ${s} ${fmtNum(radius)}$<br>` +
          `$${fmtNum(L)} ${s} x ${s} ${fmtNum(R)}$<br>` +
          `<strong>เซตคำตอบ:</strong> $${intervalsToTex(sol)}$`;
      } else if (mode === 'gt' || mode === 'ge') {
        const closed = mode === 'ge';
        sol = [
          { l: -Infinity, r: L, lc: false, rc: closed },
          { l: R, r: Infinity, lc: closed, rc: false }
        ];
        geoText = `ระยะห่างจากจุดกึ่งกลาง $${fmtNum(center)}$ ไปทางซ้ายหรือขวา${closed ? 'อย่างน้อย' : 'มากกว่า'} $${fmtNum(radius)}$ หน่วย`;
        const sL = closed ? '\\le' : '<';
        const sR = closed ? '\\ge' : '>';
        stepsHtml = `$x - (${fmtNum(center)}) ${sL} -${fmtNum(radius)}$ หรือ $x - (${fmtNum(center)}) ${sR} ${fmtNum(radius)}$<br>` +
          `$x ${sL} ${fmtNum(L)}$ หรือ $x ${sR} ${fmtNum(R)}$<br>` +
          `<strong>เซตคำตอบ:</strong> $${intervalsToTex(sol)}$`;
      } else {
        sol = [
          { l: L, r: L, lc: true, rc: true },
          { l: R, r: R, lc: true, rc: true }
        ];
        geoText = `จุดที่อยู่ห่างจากจุดกึ่งกลาง $${fmtNum(center)}$ เป็นระยะทางเท่ากับ $${fmtNum(radius)}$ หน่วยพอดี`;
        if (mode === 'linear') {
          const { a, b, rhs } = absState;
          stepsHtml = `จัดรูปหารด้วย $|${a}|$: $|x - (${fmtNum(center)})| = ${fmtNum(radius)}$<br>` +
            `ได้ $x = ${fmtNum(center)} - ${fmtNum(radius)} = ${fmtNum(L)}$ หรือ $x = ${fmtNum(center)} + ${fmtNum(radius)} = ${fmtNum(R)}$<br>` +
            `<strong>เซตคำตอบ:</strong> $\\{${fmtNum(L)},\\, ${fmtNum(R)}\\}$`;
        } else {
          stepsHtml = `$x - (${fmtNum(center)}) = -${fmtNum(radius)}$ หรือ $x - (${fmtNum(center)}) = ${fmtNum(radius)}$<br>` +
            `ได้ $x = ${fmtNum(L)}$ หรือ $x = ${fmtNum(R)}$<br>` +
            `<strong>เซตคำตอบ:</strong> $\\{${fmtNum(L)},\\, ${fmtNum(R)}\\}$`;
        }
      }
    }

    const geoEl = document.getElementById('abs-geo-desc');
    geoEl.innerHTML = geoText;
    renderAutoMath(geoEl);

    const stepsEl = document.getElementById('abs-solution-steps');
    stepsEl.innerHTML = stepsHtml;
    renderAutoMath(stepsEl);

    // Draw SVG Number Line
    const svg = document.getElementById('svg-abs');
    svg.innerHTML = '';
    const minV = -10, maxV = 10;
    const padL = 55, padR = 55;
    const xMap = v => padL + ((v - minV) / (maxV - minV)) * (920 - padL - padR);
    const axisY = 128;

    // Axis
    svg.appendChild(svgEl('line', {
      x1: xMap(minV) - 24, y1: axisY, x2: xMap(maxV) + 24, y2: axisY,
      stroke: 'var(--text)', 'stroke-width': 2.2
    }));
    svg.appendChild(svgEl('polygon', {
      points: `${xMap(minV) - 32},${axisY} ${xMap(minV) - 20},${axisY - 5} ${xMap(minV) - 20},${axisY + 5}`,
      fill: 'var(--text)'
    }));
    svg.appendChild(svgEl('polygon', {
      points: `${xMap(maxV) + 32},${axisY} ${xMap(maxV) + 20},${axisY - 5} ${xMap(maxV) + 20},${axisY + 5}`,
      fill: 'var(--text)'
    }));

    for (let v = minV; v <= maxV; v++) {
      const x = xMap(v);
      svg.appendChild(svgEl('line', {
        x1: x, y1: axisY - 5, x2: x, y2: axisY + 5,
        stroke: 'var(--text-subtle)', 'stroke-width': 1.2
      }));
      svg.appendChild(svgEl('text', {
        x: x, y: axisY + 24, 'text-anchor': 'middle',
        fill: 'var(--text-subtle)', 'font-size': 12
      }, v));
    }

    // Draw solution track
    drawIntervalTrack(svg, sol, axisY, 'var(--success)', xMap, minV, maxV, 8);

    // Draw center point c
    if (center >= minV && center <= maxV) {
      const cx = xMap(center);
      svg.appendChild(svgEl('line', {
        x1: cx, y1: 42, x2: cx, y2: axisY,
        stroke: 'var(--amber)', 'stroke-width': 2, 'stroke-dasharray': '4 3'
      }));
      svg.appendChild(svgEl('circle', {
        cx, cy: axisY, r: 6,
        fill: 'var(--amber)', stroke: 'var(--surface)', 'stroke-width': 2
      }));
      svg.appendChild(svgEl('rect', {
        x: cx - 44, y: 14, width: 88, height: 24, rx: 8,
        fill: 'var(--amber)'
      }));
      svg.appendChild(svgEl('text', {
        x: cx, y: 30, 'text-anchor': 'middle',
        fill: '#FFFFFF', 'font-size': 12, 'font-weight': '700'
      }, `จุดกึ่งกลาง ${fmtNum(center)}`));
    }

    // Distance arcs when r > 0
    if (radius > 0 && center >= minV && center <= maxV) {
      const cx = xMap(center);
      const lx = xMap(Math.max(minV, L));
      const rx = xMap(Math.min(maxV, R));

      // Left distance arc
      if (L >= minV) {
        const midL = (cx + lx) / 2;
        svg.appendChild(svgEl('path', {
          d: `M ${cx} ${axisY - 14} Q ${midL} ${axisY - 58} ${lx} ${axisY - 14}`,
          fill: 'none', stroke: 'var(--primary)', 'stroke-width': 2.2
        }));
        svg.appendChild(svgEl('text', {
          x: midL, y: axisY - 42, 'text-anchor': 'middle',
          fill: 'var(--primary)', 'font-size': 12.5, 'font-weight': '700'
        }, `r = ${fmtNum(radius)}`));
      }

      // Right distance arc
      if (R <= maxV) {
        const midR = (cx + rx) / 2;
        svg.appendChild(svgEl('path', {
          d: `M ${cx} ${axisY - 14} Q ${midR} ${axisY - 58} ${rx} ${axisY - 14}`,
          fill: 'none', stroke: 'var(--primary)', 'stroke-width': 2.2
        }));
        svg.appendChild(svgEl('text', {
          x: midR, y: axisY - 42, 'text-anchor': 'middle',
          fill: 'var(--primary)', 'font-size': 12.5, 'font-weight': '700'
        }, `r = ${fmtNum(radius)}`));
      }
    }
  }

  function initAbsLab() {
    document.querySelectorAll('#abs-mode-group .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#abs-mode-group .pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        absState.mode = btn.dataset.absmode;
        renderAbsControls();
        updateAbsLab();
      });
    });

    document.querySelectorAll('#lab3-subswitch .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#lab3-subswitch .pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.dataset.sub3;
        document.getElementById('abs-section').style.display = target === 'abs-section' ? 'block' : 'none';
        document.getElementById('syn-section').style.display = target === 'syn-section' ? 'block' : 'none';
      });
    });

    renderAbsControls();
    updateAbsLab();
  }

  /* ==================== LAB 1.3B: SYNTHETIC DIVISION STEPPER ==================== */
  const synState = {
    a3: 1, a2: -4, a1: 1, a0: 6, c: 2,
    step: 0
  };

  function formatPolyTex(coeffs) {
    const deg = coeffs.length - 1;
    const parts = [];
    coeffs.forEach((coef, idx) => {
      if (coef === 0) return;
      const p = deg - idx;
      const sign = coef > 0 ? (parts.length ? ' + ' : '') : (parts.length ? ' - ' : '-');
      const absC = Math.abs(coef);
      let term = '';
      if (p === 0) term = `${absC}`;
      else if (p === 1) term = absC === 1 ? 'x' : `${absC}x`;
      else term = absC === 1 ? `x^{${p}}` : `${absC}x^{${p}}`;
      parts.push(sign + term);
    });
    return parts.length ? parts.join('') : '0';
  }

  function updateSynLab() {
    const { a3, a2, a1, a0, c, step } = synState;
    const b2 = a3;
    const m1 = c * b2;
    const b1 = a2 + m1;
    const m2 = c * b1;
    const b0 = a1 + m2;
    const m3 = c * b0;
    const rem = a0 + m3;

    // Preview equation
    const pTex = formatPolyTex([a3, a2, a1, a0]);
    const dTex = c === 0 ? 'x' : (c > 0 ? `x - ${c}` : `x + ${-c}`);
    renderTex(document.getElementById('syn-poly-preview'), `P(x) = ${pTex} \\quad \\text{หารด้วย} \\quad (${dTex})`, false);

    document.getElementById('syn-step-badge').textContent = `ขั้นที่ ${step} / 7`;
    document.getElementById('syn-prev').disabled = step <= 0;
    document.getElementById('syn-next').disabled = step >= 7;

    const explains = [
      `ตั้งสัมประสิทธิ์ของ $P(x)$ เรียงดีกรีจากมากไปน้อย: $${a3},\\; ${a2},\\; ${a1},\\; ${a0}$ และวางค่าตัวหาร $c = ${c}$ ไว้ทางซ้าย`,
      `ดึงสัมประสิทธิ์ตัวแรก ($${a3}$) ลงมาไว้ที่แถวล่างสุดทันที`,
      `นำตัวหาร $c = ${c}$ คูณกับ $${b2}$ ได้ $(${c})(${b2}) = ${m1}$ แล้วนำไปวางใต้ $${a2}$`,
      `บวกแนวตั้งในคอลัมน์ที่ 2: $${a2} + (${m1}) = ${b1}$`,
      `นำ $c = ${c}$ คูณกับ $${b1}$ ได้ $(${c})(${b1}) = ${m2}$ แล้วนำไปวางใต้ $${a1}$`,
      `บวกแนวตั้งในคอลัมน์ที่ 3: $${a1} + (${m2}) = ${b0}$`,
      `นำ $c = ${c}$ คูณกับ $${b0}$ ได้ $(${c})(${b0}) = ${m3}$ แล้วนำไปวางใต้ $${a0}$`,
      `บวกคอลัมน์สุดท้าย: $${a0} + (${m3}) = ${rem}$ → ได้เศษเหลือ $R = ${rem}$ เสร็จสมบูรณ์!`
    ];
    const expEl = document.getElementById('syn-step-explain');
    expEl.innerHTML = explains[step];
    renderAutoMath(expEl);

    // Render Table
    const tbl = document.getElementById('syn-table');
    const cellClass = targetStep => (step === targetStep ? 'syn-cell-active' : '');
    const remClass = step >= 7 ? (rem === 0 ? 'syn-remainder' : 'syn-remainder-nonzero') : '';

    tbl.innerHTML = `
      <tr>
        <td class="syn-divisor">${c}</td>
        <td>${a3}</td>
        <td>${a2}</td>
        <td>${a1}</td>
        <td>${a0}</td>
      </tr>
      <tr>
        <td></td>
        <td class="syn-line" style="color:var(--text-subtle);">↓</td>
        <td class="syn-line ${cellClass(2)}">${step >= 2 ? m1 : ''}</td>
        <td class="syn-line ${cellClass(4)}">${step >= 4 ? m2 : ''}</td>
        <td class="syn-line ${cellClass(6)}">${step >= 6 ? m3 : ''}</td>
      </tr>
      <tr>
        <td style="font-size:0.82rem;color:var(--text-subtle);">ผลหาร/เศษ</td>
        <td class="${cellClass(1)}">${step >= 1 ? b2 : ''}</td>
        <td class="${cellClass(3)}">${step >= 3 ? b1 : ''}</td>
        <td class="${cellClass(5)}">${step >= 5 ? b0 : ''}</td>
        <td class="${remClass}">${step >= 7 ? rem : ''}</td>
      </tr>
    `;

    // Quotient & Remainder Theorem Verification
    const qEl = document.getElementById('syn-result-quotient');
    const tEl = document.getElementById('syn-theorem-check');
    const tCard = document.getElementById('syn-theorem-card');

    if (step < 7) {
      qEl.innerHTML = `<span style="color:var(--text-subtle);">กดปุ่ม <strong>ขั้นถัดไป</strong> หรือ <strong>แสดงทั้งหมด</strong> เพื่อดูผลหารและเศษเหลือ</span>`;
      tEl.innerHTML = `<span style="color:var(--text-subtle);">รอผลการหารขั้นสุดท้ายเพื่อตรวจสอบ $P(${c})$</span>`;
      tCard.className = 'math-card emerald';
      renderAutoMath(tEl);
    } else {
      const qTex = formatPolyTex([b2, b1, b0]);
      const remTerm = rem === 0 ? '' : (rem > 0 ? ` + ${rem}` : ` - ${-rem}`);
      qEl.innerHTML = `
        <div>ผลหาร $Q(x) = ${qTex}$ และเศษเหลือ $R = ${rem}$</div>
        <div style="margin-top:0.35rem;">$P(x) = (${dTex})(${qTex})${remTerm}</div>
      `;
      renderAutoMath(qEl);

      const isFactor = rem === 0;
      tCard.className = isFactor ? 'math-card emerald' : 'math-card rose';
      tEl.innerHTML = `
        <div>แทนค่า $P(${c}) = (${a3})(${c})^3 + (${a2})(${c})^2 + (${a1})(${c}) + (${a0}) = \\mathbf{${rem}}$</div>
        <div style="margin-top:0.35rem;font-weight:700;color:${isFactor ? 'var(--success)' : 'var(--danger)'};">
          ${isFactor
            ? `✓ เนื่องจาก $P(${c}) = 0$ ดังนั้น $(${dTex})$ <strong>เป็นตัวประกอบ</strong>ของ $P(x)$`
            : `✗ เนื่องจาก $P(${c}) = ${rem} \\neq 0$ ดังนั้น $(${dTex})$ <strong>ไม่เป็นตัวประกอบ</strong>ของ $P(x)$`
          }
        </div>
      `;
      renderAutoMath(tEl);
    }
  }

  function initSynLab() {
    const bindInput = (id, key) => {
      document.getElementById(id).addEventListener('input', e => {
        const val = parseInt(e.target.value, 10);
        synState[key] = Number.isNaN(val) ? 0 : val;
        synState.step = 0;
        updateSynLab();
      });
    };
    bindInput('syn-a3', 'a3');
    bindInput('syn-a2', 'a2');
    bindInput('syn-a1', 'a1');
    bindInput('syn-a0', 'a0');
    bindInput('syn-c', 'c');

    document.getElementById('syn-reset').addEventListener('click', () => { synState.step = 0; updateSynLab(); });
    document.getElementById('syn-prev').addEventListener('click', () => { if (synState.step > 0) { synState.step--; updateSynLab(); } });
    document.getElementById('syn-next').addEventListener('click', () => { if (synState.step < 7) { synState.step++; updateSynLab(); } });
    document.getElementById('syn-all').addEventListener('click', () => { synState.step = 7; updateSynLab(); });

    document.querySelectorAll('#syn-presets .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.syn;
        if (p === 'factor') Object.assign(synState, { a3: 1, a2: -4, a1: 1, a0: 6, c: 2, step: 0 });
        else if (p === 'remainder') Object.assign(synState, { a3: 2, a2: -3, a1: 4, a0: -5, c: 2, step: 0 });
        else if (p === 'missing') Object.assign(synState, { a3: 1, a2: 0, a1: -7, a0: 6, c: 2, step: 0 });

        ['a3', 'a2', 'a1', 'a0', 'c'].forEach(k => {
          document.getElementById(`syn-${k}`).value = synState[k];
        });
        updateSynLab();
      });
    });

    updateSynLab();
  }

  /* ==================== MODE 2: CLASSROOM QUIZ ==================== */
  const QUIZ_BANK = [
    {
      cat: 'ineq', catLabel: 'อสมการพหุนาม', diff: 'พื้นฐาน',
      text: 'จงหาเซตคำตอบของอสมการพหุนามต่อไปนี้',
      math: 'x^2 - x - 6 \\ge 0',
      ans: '(-\\infty, -2] \\cup [3, \\infty)',
      steps: [
        'แยกตัวประกอบได้ $(x - 3)(x + 2) \\ge 0$',
        'หาค่าวิกฤตได้ $x = -2$ และ $x = 3$',
        'ใส่เครื่องหมายจากขวาไปซ้ายได้ $+ , - , +$ และเนื่องจากเป็น $\\ge 0$ จึงเลือกช่วงบวกพร้อมจุดทึบ'
      ],
      intervals: [{ l: -Infinity, r: -2, lc: false, rc: true }, { l: 3, r: Infinity, lc: true, rc: false }],
      crits: [-2, 3]
    },
    {
      cat: 'ineq', catLabel: 'อสมการพหุนามกำลังคู่', diff: 'ระดับกลาง',
      text: 'จงหาเซตคำตอบของอสมการ (ระวังวงเล็บกำลังคู่!)',
      math: '(x + 1)(x - 2)^2 \\le 0',
      ans: '(-\\infty, -1] \\cup \\{2\\}',
      steps: [
        'ค่าวิกฤตคือ $x = -1$ (กำลังคี่) และ $x = 2$ (กำลังคู่ → เครื่องหมายไม่สลับ)',
        'ช่วงเครื่องหมายจากขวาไปซ้ายคือ $+ \\; (\\text{ที่ } 2) \\; + \\; (\\text{ที่ } -1) \\; -$',
        'ต้องการ $\\le 0$ จึงเลือกช่วงลบ $(-\\infty, -1]$ และ<strong>อย่าลืมรวมจุด $x = 2$</strong> เพราะทำให้ซ้ายมือเท่ากับ $0$'
      ],
      intervals: [{ l: -Infinity, r: -1, lc: false, rc: true }, { l: 2, r: 2, lc: true, rc: true }],
      crits: [-1, 2]
    },
    {
      cat: 'ineq', catLabel: 'อสมการเศษส่วนพหุนาม', diff: 'ระดับกลาง',
      text: 'จงหาเซตคำตอบของอสมการเศษส่วนพหุนาม',
      math: '\\dfrac{x - 4}{x + 2} \\le 0',
      ans: '(-2, 4]',
      steps: [
        'ค่าวิกฤตคือ $x = 4$ (จากตัวเศษ) และ $x = -2$ (จากตัวส่วน)',
        'เงื่อนไขสำคัญ: ตัวส่วนห้ามเป็นศูนย์ ดังนั้น $x \\neq -2$ ต้องเป็น<strong>จุดโปร่งเสมอ</strong>',
        'เลือกช่วงลบจะได้ $(-2, 4]$'
      ],
      intervals: [{ l: -2, r: 4, lc: false, rc: true }],
      crits: [-2, 4]
    },
    {
      cat: 'ineq', catLabel: 'อสมการเศษส่วนพหุนาม', diff: 'ท้าทาย',
      text: 'จงหาเซตคำตอบของอสมการต่อไปนี้',
      math: '\\dfrac{(x + 3)(x - 1)}{x - 4} > 0',
      ans: '(-3, 1) \\cup (4, \\infty)',
      steps: [
        'ค่าวิกฤตทั้งสามคือ $-3, 1, 4$ (ทุกวงเล็บกำลัง 1 และสัมประสิทธิ์หน้า $x$ เป็นบวกแล้ว)',
        'ใส่เครื่องหมายจากขวาไปซ้าย: $+ , - , + , -$',
        'ต้องการ $> 0$ จึงเลือกช่วงบวกทั้งหมดด้วยจุดโปร่ง: $(-3, 1) \\cup (4, \\infty)$'
      ],
      intervals: [{ l: -3, r: 1, lc: false, rc: false }, { l: 4, r: Infinity, lc: false, rc: false }],
      crits: [-3, 1, 4]
    },
    {
      cat: 'ineq', catLabel: 'อสมการพหุนาม', diff: 'ท้าทาย',
      text: 'จงหาเซตคำตอบของอสมการ (ระวังสัมประสิทธิ์หน้า $x$ ติดลบ!)',
      math: '(5 - x)(x + 2) > 0',
      ans: '(-2, 5)',
      steps: [
        'คูณ $-1$ ทั้งสองข้างเพื่อเปลี่ยน $(5 - x)$ เป็น $(x - 5)$ พร้อม<strong>กลับเครื่องหมายอสมการ</strong>',
        'ได้ $(x - 5)(x + 2) < 0$ มีค่าวิกฤต $-2$ และ $5$',
        'เลือกช่วงลบได้ $(-2, 5)$'
      ],
      intervals: [{ l: -2, r: 5, lc: false, rc: false }],
      crits: [-2, 5]
    },
    {
      cat: 'abs', catLabel: 'สมการค่าสัมบูรณ์', diff: 'พื้นฐาน',
      text: 'จงหาเซตคำตอบของสมการค่าสัมบูรณ์',
      math: '|2x - 3| = 5',
      ans: '\\{-1, 4\\}',
      steps: [
        'แยกเป็น 2 กรณี: $2x - 3 = 5$ หรือ $2x - 3 = -5$',
        'กรณีที่ 1: $2x = 8 \\implies x = 4$',
        'กรณีที่ 2: $2x = -2 \\implies x = -1$ ดังนั้นเซตคำตอบคือ $\\{-1, 4\\}$'
      ],
      intervals: [{ l: -1, r: -1, lc: true, rc: true }, { l: 4, r: 4, lc: true, rc: true }],
      crits: [-1, 4]
    },
    {
      cat: 'abs', catLabel: 'อสมการค่าสัมบูรณ์', diff: 'พื้นฐาน',
      text: 'จงหาเซตคำตอบของอสมการค่าสัมบูรณ์',
      math: '|x - 2| < 4',
      ans: '(-2, 6)',
      steps: [
        'ใช้สมบัติ $|u| < a \\iff -a < u < a$ จะได้ $-4 < x - 2 < 4$',
        'บวก $2$ ตลอดทั้งอสมการได้ $-2 < x < 6$',
        'มองเชิงเรขาคณิต: จุดกึ่งกลางอยู่ที่ $2$ ยืดซ้ายขวา $4$ หน่วย ได้ช่วงเปิด $(-2, 6)$'
      ],
      intervals: [{ l: -2, r: 6, lc: false, rc: false }],
      crits: [-2, 2, 6]
    },
    {
      cat: 'abs', catLabel: 'อสมการค่าสัมบูรณ์', diff: 'ระดับกลาง',
      text: 'จงหาเซตคำตอบของอสมการค่าสัมบูรณ์',
      math: '|2x + 1| \\ge 5',
      ans: '(-\\infty, -3] \\cup [2, \\infty)',
      steps: [
        'ใช้สมบัติ $|u| \\ge a \\iff u \\le -a$ หรือ $u \\ge a$',
        'ได้ $2x + 1 \\le -5 \\implies x \\le -3$ หรือ $2x + 1 \\ge 5 \\implies x \\ge 2$',
        'เซตคำตอบคือ $(-\\infty, -3] \\cup [2, \\infty)$'
      ],
      intervals: [{ l: -Infinity, r: -3, lc: false, rc: true }, { l: 2, r: Infinity, lc: true, rc: false }],
      crits: [-3, 2]
    },
    {
      cat: 'abs', catLabel: 'สมการค่าสัมบูรณ์', diff: 'ท้าทาย',
      text: 'จงหาเซตคำตอบของสมการ (อย่าลืมตรวจเงื่อนไขขวามือ $\\ge 0$!)',
      math: '|x - 1| = 2x - 5',
      ans: '\\{4\\}',
      steps: [
        'เงื่อนไขบังคับ: $2x - 5 \\ge 0 \\implies x \\ge 2.5$',
        'แยก 2 กรณี: $x - 1 = 2x - 5 \\implies x = 4$ (ใช้ได้) หรือ $x - 1 = -(2x - 5) \\implies 3x = 6 \\implies x = 2$ (ใช้ไม่ได้เพราะ $2 < 2.5$)',
        'ดังนั้นเซตคำตอบคือ $\\{4\\}$ เพียงตัวเดียว'
      ],
      intervals: [{ l: 4, r: 4, lc: true, rc: true }],
      crits: [4]
    },
    {
      cat: 'poly', catLabel: 'ทฤษฎีบทเศษเหลือ', diff: 'พื้นฐาน',
      text: 'จงหาเศษเหลือจากการหารพหุนาม $P(x)$ ด้วย $(x - 2)$',
      math: 'P(x) = x^3 - 3x^2 + 4x - 5',
      ans: '-1',
      steps: [
        'โดยทฤษฎีบทเศษเหลือ เมื่อหารด้วย $(x - 2)$ เศษเหลือจะเท่ากับ $P(2)$',
        'แทน $x = 2$: $P(2) = (2)^3 - 3(2)^2 + 4(2) - 5$',
        'คำนวณได้ $8 - 12 + 8 - 5 = -1$'
      ]
    },
    {
      cat: 'poly', catLabel: 'ทฤษฎีบทตัวประกอบ', diff: 'ระดับกลาง',
      text: 'ถ้า $(x + 1)$ เป็นตัวประกอบของ $P(x)$ จงหาค่าของ $k$',
      math: 'P(x) = 2x^3 + kx^2 - 3x + 1',
      ans: 'k = -2',
      steps: [
        'โดยทฤษฎีบทตัวประกอบ $(x + 1)$ เป็นตัวประกอบของ $P(x)$ ก็ต่อเมื่อ $P(-1) = 0$',
        'แทน $x = -1$: $2(-1)^3 + k(-1)^2 - 3(-1) + 1 = 0$',
        'ได้ $-2 + k + 3 + 1 = 0 \\implies k + 2 = 0 \\implies k = -2$'
      ]
    },
    {
      cat: 'poly', catLabel: 'แยกตัวประกอบดีกรี 3', diff: 'ท้าทาย',
      text: 'จงแยกตัวประกอบของพหุนามต่อไปนี้ให้สมบูรณ์',
      math: 'P(x) = x^3 - 6x^2 + 11x - 6',
      ans: '(x - 1)(x - 2)(x - 3)',
      steps: [
        'ทดลองแทนตัวประกอบของ $-6$: พบว่า $P(1) = 1 - 6 + 11 - 6 = 0$ ดังนั้น $(x - 1)$ เป็นตัวประกอบ',
        'ใช้การหารสังเคราะห์ด้วย $c = 1$ ได้ผลหาร $Q(x) = x^2 - 5x + 6$',
        'แยกตัวประกอบต่อได้ $Q(x) = (x - 2)(x - 3)$ จึงได้ $P(x) = (x - 1)(x - 2)(x - 3)$'
      ]
    }
  ];

  const quizState = {
    cat: 'all',
    idx: 0,
    revealed: false
  };

  function getFilteredQuiz() {
    if (quizState.cat === 'all') return QUIZ_BANK;
    return QUIZ_BANK.filter(q => q.cat === quizState.cat);
  }

  function renderQuizVisual(q) {
    const wrap = document.getElementById('quiz-visual-wrap');
    wrap.innerHTML = '';
    if (!q.intervals) return;

    const stage = document.createElement('div');
    stage.className = 'svg-stage';
    const svg = svgEl('svg', { viewBox: '0 0 860 95' });
    const minV = -7, maxV = 7;
    const padL = 45, padR = 45;
    const xMap = v => padL + ((v - minV) / (maxV - minV)) * (860 - padL - padR);
    const axisY = 48;

    svg.appendChild(svgEl('line', {
      x1: xMap(minV) - 20, y1: axisY, x2: xMap(maxV) + 20, y2: axisY,
      stroke: 'var(--text)', 'stroke-width': 2
    }));
    for (let v = minV; v <= maxV; v++) {
      const x = xMap(v);
      svg.appendChild(svgEl('line', { x1: x, y1: axisY - 4, x2: x, y2: axisY + 4, stroke: 'var(--text-subtle)', 'stroke-width': 1.2 }));
      svg.appendChild(svgEl('text', { x, y: axisY + 24, 'text-anchor': 'middle', fill: 'var(--text-subtle)', 'font-size': 12 }, v));
    }
    drawIntervalTrack(svg, q.intervals, axisY, 'var(--success)', xMap, minV, maxV, 7);
    stage.appendChild(svg);
    wrap.appendChild(stage);
  }

  function updateQuizUI() {
    const list = getFilteredQuiz();
    if (quizState.idx >= list.length) quizState.idx = 0;
    if (quizState.idx < 0) quizState.idx = list.length - 1;
    const q = list[quizState.idx];

    document.getElementById('quiz-counter').textContent = `ข้อที่ ${quizState.idx + 1} / ${list.length}`;
    document.getElementById('quiz-cat-badge').textContent = q.catLabel;
    document.getElementById('quiz-diff-badge').textContent = q.diff;

    const qText = document.getElementById('quiz-question-text');
    qText.innerHTML = q.text;
    renderAutoMath(qText);
    renderTex(document.getElementById('quiz-question-math'), q.math, true);

    const ansBox = document.getElementById('quiz-answer-box');
    const toggleBtn = document.getElementById('quiz-toggle-ans');
    if (quizState.revealed) {
      ansBox.classList.remove('hidden');
      toggleBtn.textContent = '🙈 ซ่อนเฉลย (Space)';
      renderTex(document.getElementById('quiz-final-ans'), q.ans, false);
      const ol = document.getElementById('quiz-steps-list');
      ol.innerHTML = q.steps.map(s => `<li>${s}</li>`).join('');
      renderAutoMath(ol);
      renderQuizVisual(q);
    } else {
      ansBox.classList.add('hidden');
      toggleBtn.textContent = '👁️ แสดงเฉลย (Space)';
    }
  }

  function randomQuiz() {
    const list = getFilteredQuiz();
    if (list.length <= 1) return;
    let next = quizState.idx;
    while (next === quizState.idx) {
      next = Math.floor(Math.random() * list.length);
    }
    quizState.idx = next;
    quizState.revealed = false;
    updateQuizUI();
    showToast('สุ่มโจทย์ข้อใหม่แล้ว');
  }

  function initQuiz() {
    document.querySelectorAll('#quiz-cat-group .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#quiz-cat-group .pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        quizState.cat = btn.dataset.cat;
        quizState.idx = 0;
        quizState.revealed = false;
        updateQuizUI();
      });
    });

    document.getElementById('quiz-prev').addEventListener('click', () => {
      quizState.idx--;
      quizState.revealed = false;
      updateQuizUI();
    });
    document.getElementById('quiz-next').addEventListener('click', () => {
      quizState.idx++;
      quizState.revealed = false;
      updateQuizUI();
    });
    document.getElementById('quiz-random').addEventListener('click', randomQuiz);
    document.getElementById('quiz-toggle-ans').addEventListener('click', () => {
      quizState.revealed = !quizState.revealed;
      updateQuizUI();
    });

    window.addEventListener('keydown', e => {
      const quizActive = document.getElementById('mode-quiz').classList.contains('active');
      if (!quizActive) return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.code === 'Space') {
        e.preventDefault();
        quizState.revealed = !quizState.revealed;
        updateQuizUI();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        randomQuiz();
      } else if (e.key === 'ArrowRight') {
        quizState.idx++;
        quizState.revealed = false;
        updateQuizUI();
      } else if (e.key === 'ArrowLeft') {
        quizState.idx--;
        quizState.revealed = false;
        updateQuizUI();
      }
    });

    updateQuizUI();
  }

  /* ==================== CLASSROOM CHROME (TABS, THEME, A+, FULLSCREEN, PEN) ==================== */
  function initChrome() {
    // Main mode tabs
    document.querySelectorAll('.main-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.main-tab-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        const mode = btn.dataset.mode;
        document.querySelectorAll('.mode-panel').forEach(p => p.classList.remove('active'));
        document.getElementById(`mode-${mode}`).classList.add('active');
      });
    });

    // Mode 1 Lab subtabs
    document.querySelectorAll('.subtab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.subtab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const lab = btn.dataset.lab;
        document.querySelectorAll('.lab-panel').forEach(p => p.classList.remove('active'));
        document.getElementById(lab).classList.add('active');
      });
    });

    // Theme toggle (Light default)
    const btnTheme = document.getElementById('btn-theme');
    function applyTheme(t) {
      document.documentElement.setAttribute('data-theme', t);
      btnTheme.textContent = t === 'dark' ? '☀️ สว่าง' : '🌙 มืด';
      safeSet('kru-do-math:theme', t);
    }
    applyTheme(safeGet('kru-do-math:theme', 'light'));
    btnTheme.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });

    // Font scale A+
    const scales = [1, 1.12, 1.24];
    let scaleIdx = Number(safeGet('krudo_m4_real_font', '0')) || 0;
    if (scaleIdx < 0 || scaleIdx >= scales.length) scaleIdx = 0;
    const btnFont = document.getElementById('btn-font');
    function applyScale() {
      document.documentElement.style.setProperty('--font-scale', String(scales[scaleIdx]));
      btnFont.classList.toggle('active', scaleIdx > 0);
      btnFont.textContent = scaleIdx === 0 ? 'A+' : (scaleIdx === 1 ? 'A++' : 'A↺');
      safeSet('krudo_m4_real_font', String(scaleIdx));
    }
    applyScale();
    btnFont.addEventListener('click', () => {
      scaleIdx = (scaleIdx + 1) % scales.length;
      applyScale();
    });

    // Fullscreen
    const btnFs = document.getElementById('btn-fullscreen');
    btnFs.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    });

    // Screen Annotation Pen (touch-action: none)
    const canvas = document.getElementById('pen-canvas');
    const ctx = canvas.getContext('2d');
    const dock = document.getElementById('pen-dock');
    const btnPen = document.getElementById('btn-pen');
    let penActive = false;
    let penColor = '#2563EB';
    let isDrawing = false;
    const strokes = [];
    let currentStroke = null;

    function resizeCanvas() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redrawStrokes();
    }

    function redrawStrokes() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const s of strokes) {
        if (s.pts.length < 2) continue;
        ctx.beginPath();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 3.5;
        ctx.moveTo(s.pts[0].x, s.pts[0].y);
        for (let i = 1; i < s.pts.length; i++) {
          ctx.lineTo(s.pts[i].x, s.pts[i].y);
        }
        ctx.stroke();
      }
    }

    function setPenActive(on) {
      penActive = on;
      canvas.classList.toggle('drawing', on);
      dock.classList.toggle('visible', on);
      btnPen.classList.toggle('active', on);
    }

    btnPen.addEventListener('click', () => setPenActive(!penActive));
    document.getElementById('pen-close').addEventListener('click', () => setPenActive(false));
    document.getElementById('pen-clear').addEventListener('click', () => { strokes.length = 0; redrawStrokes(); });
    document.getElementById('pen-undo').addEventListener('click', () => { strokes.pop(); redrawStrokes(); });

    document.querySelectorAll('#pen-dock .swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        document.querySelectorAll('#pen-dock .swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        penColor = sw.dataset.color;
      });
    });

    canvas.addEventListener('pointerdown', e => {
      if (!penActive) return;
      isDrawing = true;
      canvas.setPointerCapture(e.pointerId);
      currentStroke = { color: penColor, pts: [{ x: e.clientX, y: e.clientY }] };
      strokes.push(currentStroke);
    });
    canvas.addEventListener('pointermove', e => {
      if (!isDrawing || !currentStroke) return;
      currentStroke.pts.push({ x: e.clientX, y: e.clientY });
      redrawStrokes();
    });
    canvas.addEventListener('pointerup', () => { isDrawing = false; currentStroke = null; });
    canvas.addEventListener('pointercancel', () => { isDrawing = false; currentStroke = null; });

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
  }

  /* ==================== BOOTSTRAP ==================== */
  function boot() {
    initChrome();
    initIntervalLab();
    initSignChartLab();
    initAbsLab();
    initSynLab();
    initQuiz();
    renderAutoMath(document.body);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      // Wait briefly for deferred KaTeX scripts if still loading
      window.addEventListener('load', boot, { once: true });
    });
  } else {
    window.addEventListener('load', boot, { once: true });
  }
})();

window.KruLessonLoaded = true;
