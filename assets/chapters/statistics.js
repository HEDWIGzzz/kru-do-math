(function () {
  'use strict';

  // =========================================================
  // Safe Storage & Toast Utilities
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
      window.localStorage.setItem(key, val);
    } catch (e) {
      // Ignore storage errors in sandboxed frames
    }
  }

  var toastTimer = null;
  function showToast(msg) {
    var box = document.getElementById('toast-box');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      box.classList.remove('show');
    }, 2600);
  }

  function renderKatex(tex, displayMode) {
    if (window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(tex, {
          displayMode: Boolean(displayMode),
          throwOnError: false,
          strict: false
        });
      } catch (e) {
        return '<span>' + tex + '</span>';
      }
    }
    return '<span>' + tex + '</span>';
  }

  function fmtNum(n) {
    if (n === null || n === undefined || Number.isNaN(n)) return '—';
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    return Number(n.toFixed(2)).toString();
  }

  // =========================================================
  // Math Statistics Core (IPST 2560)
  // =========================================================
  function computeStats(values) {
    if (!values || values.length === 0) {
      return {
        n: 0, sorted: [], sum: 0, min: null, max: null, range: null,
        mean: null, median: null, medianPos: null,
        modes: [], modeFreq: 0, modeText: 'ไม่มีข้อมูล'
      };
    }
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var n = sorted.length;
    var sum = sorted.reduce(function (acc, v) { return acc + v; }, 0);
    var min = sorted[0];
    var max = sorted[n - 1];
    var range = max - min;
    var mean = sum / n;
    var medianPos = (n + 1) / 2;
    var median;
    if (n % 2 === 1) {
      median = sorted[(n - 1) / 2];
    } else {
      median = (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    }

    // Frequency map for Mode (IPST: if maxFreq === 1 or >2 modes, no mode)
    var freq = new Map();
    sorted.forEach(function (v) {
      freq.set(v, (freq.get(v) || 0) + 1);
    });
    var maxFreq = 0;
    freq.forEach(function (c) {
      if (c > maxFreq) maxFreq = c;
    });
    var modeVals = [];
    freq.forEach(function (c, v) {
      if (c === maxFreq) modeVals.push(v);
    });

    var modes = [];
    var modeText = 'ไม่มีฐานนิยม';
    if (maxFreq > 1 && modeVals.length <= 2) {
      modes = modeVals;
      modeText = modeVals.map(fmtNum).join(' และ ');
    } else if (maxFreq === 1) {
      modeText = 'ไม่มีฐานนิยม (ทุกค่าซ้ำ 1 ครั้ง)';
    } else {
      modeText = 'ไม่มีฐานนิยม (ซ้ำสูงสุดเกิน 2 ค่า)';
    }

    return {
      n: n, sorted: sorted, sum: sum, min: min, max: max, range: range,
      mean: mean, median: median, medianPos: medianPos,
      modes: modes, modeFreq: maxFreq, modeText: modeText
    };
  }

  // =========================================================
  // Application State
  // =========================================================
  var nextId = 1;
  function makeItems(arr, group) {
    return arr.map(function (v) {
      return { id: nextId++, value: v, group: group || 'A', isOutlier: false };
    });
  }

  const {DOT_PRESETS, STEM_PRESETS, HIST_PRESETS, CENTRAL_PRESETS} = lessonData();

  var state = {
    tab: 'dot', // 'dot' | 'stem' | 'hist' | 'central'
    stage: 'explore', // 'explore' | 'predict' | 'summary'
    theme: safeGet('kru-do-math:theme', 'light'),
    fontStep: Number(safeGet('krudo_stat_font', '0')) || 0,
    quizRevealed: false,
    quizIndex: 0,

    // 1.1 Dot Plot
    dotPreset: 'scores',
    dotMode: 'drag', // 'drag' | 'delete'
    dotItems: makeItems(DOT_PRESETS.scores.data, 'A'),

    // 1.2 Stem-and-Leaf
    stemPreset: 'scores',
    stemCompare: false,
    stemItemsA: makeItems(STEM_PRESETS.scores.dataA, 'A'),
    stemItemsB: makeItems(STEM_PRESETS.scores.dataB, 'B'),
    stemSelectedId: null,

    // 1.3 Histogram
    histPreset: 'midterm',
    histBinWidth: HIST_PRESETS.midterm.binWidth,
    histShowPolygon: false,
    histData: HIST_PRESETS.midterm.data.slice(),

    // 1.4 Central Tendency
    centralPreset: 'quiz',
    centralItems: makeItems(CENTRAL_PRESETS.quiz.data, 'A'),
    centralHasOutlier: false
  };

  var FONT_SCALES = [
    { scale: 1, label: '100%' },
    { scale: 1.14, label: '115%' },
    { scale: 1.28, label: '130%' }
  ];

  // =========================================================
  // Theme, Font & Fullscreen Controls
  // =========================================================
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    var btn = document.getElementById('btn-theme');
    if (btn) {
      btn.textContent = state.theme === 'dark' ? '☀️ โหมดสว่าง' : '🌙 โหมดมืด';
    }
    safeSet('kru-do-math:theme', state.theme);
  }

  function applyFontScale() {
    var idx = state.fontStep % FONT_SCALES.length;
    var item = FONT_SCALES[idx];
    document.documentElement.style.setProperty('--font-scale', String(item.scale));
    var lbl = document.getElementById('font-label');
    if (lbl) lbl.textContent = item.label;
    safeSet('krudo_stat_font', String(idx));
  }

  // =========================================================
  // Tab 1.1: Dot Plot Renderer & Pointer Dragging
  // =========================================================
  function buildDotPlotSVG(items, minAxis, maxAxis, options) {
    var opts = options || {};
    var width = 760;
    var height = opts.showMarkers ? 320 : 280;
    var padL = 44;
    var padR = 44;
    var axisY = opts.showMarkers ? 248 : 225;
    var span = Math.max(1, maxAxis - minAxis);
    var plotW = width - padL - padR;

    function xOf(val) {
      return padL + ((val - minAxis) / span) * plotW;
    }

    // Group dots by value
    var buckets = new Map();
    items.forEach(function (it) {
      if (!buckets.has(it.value)) buckets.set(it.value, []);
      buckets.get(it.value).push(it);
    });

    var maxStack = 1;
    buckets.forEach(function (list) {
      if (list.length > maxStack) maxStack = list.length;
    });

    var dotR = opts.compact ? 8.5 : 10;
    var gapY = Math.min(24, Math.max(15, (axisY - 58) / Math.max(maxStack, 1)));

    var svgParts = [];
    svgParts.push('<svg class="plot-svg touch-area" id="' + opts.svgId + '" viewBox="0 0 ' + width + ' ' + height + '" data-min="' + minAxis + '" data-max="' + maxAxis + '" data-padl="' + padL + '" data-padr="' + padR + '" data-step="' + (opts.step || 1) + '">');

    // Background subtle grid lines
    var tickStep = span > 30 ? Math.ceil(span / 12) : (span > 18 ? 2 : 1);
    if (opts.step && opts.step > 1) tickStep = Math.max(opts.step, tickStep);

    for (var v = minAxis; v <= maxAxis; v += tickStep) {
      var gx = xOf(v);
      svgParts.push('<line x1="' + gx.toFixed(1) + '" y1="30" x2="' + gx.toFixed(1) + '" y2="' + axisY + '" stroke="var(--border)" stroke-dasharray="3 4" stroke-width="1" />');
    }

    // Central Tendency Marker Lines (if Tab 1.4)
    if (opts.showMarkers && items.length > 0) {
      var st = computeStats(items.map(function (i) { return i.value; }));
      var mx = xOf(st.mean);
      var mdx = xOf(st.median);

      // Mean line (Blue)
      svgParts.push('<line x1="' + mx.toFixed(1) + '" y1="26" x2="' + mx.toFixed(1) + '" y2="' + axisY + '" stroke="var(--primary)" stroke-width="3" stroke-dasharray="6 4" />');
      svgParts.push('<rect x="' + (mx - 42).toFixed(1) + '" y="4" width="84" height="24" rx="8" fill="var(--primary)" />');
      svgParts.push('<text x="' + mx.toFixed(1) + '" y="20" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="700">x̄ = ' + fmtNum(st.mean) + '</text>');

      // Median line (Green)
      var medLabelY = Math.abs(mx - mdx) < 88 ? 32 : 4;
      svgParts.push('<line x1="' + mdx.toFixed(1) + '" y1="' + (medLabelY + 24) + '" x2="' + mdx.toFixed(1) + '" y2="' + axisY + '" stroke="var(--green)" stroke-width="3" />');
      svgParts.push('<rect x="' + (mdx - 46).toFixed(1) + '" y="' + medLabelY + '" width="92" height="24" rx="8" fill="var(--green)" />');
      svgParts.push('<text x="' + mdx.toFixed(1) + '" y="' + (medLabelY + 16) + '" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="700">Med = ' + fmtNum(st.median) + '</text>');

      // Mode highlight arrows (Amber)
      st.modes.forEach(function (mv) {
        var mox = xOf(mv);
        svgParts.push('<polygon points="' + mox.toFixed(1) + ',' + (axisY + 28) + ' ' + (mox - 6).toFixed(1) + ',' + (axisY + 38) + ' ' + (mox + 6).toFixed(1) + ',' + (axisY + 38) + '" fill="var(--amber)" />');
        svgParts.push('<text x="' + mox.toFixed(1) + '" y="' + (axisY + 52) + '" text-anchor="middle" fill="var(--amber)" font-size="11.5" font-weight="700">ฐานนิยม ' + fmtNum(mv) + '</text>');
      });
    }

    // Number line axis
    svgParts.push('<line x1="' + (padL - 14) + '" y1="' + axisY + '" x2="' + (width - padR + 14) + '" y2="' + axisY + '" stroke="var(--text)" stroke-width="2.5" stroke-linecap="round" />');

    // Ticks & labels
    for (var tv = minAxis; tv <= maxAxis; tv += tickStep) {
      var tx = xOf(tv);
      svgParts.push('<line x1="' + tx.toFixed(1) + '" y1="' + (axisY - 6) + '" x2="' + tx.toFixed(1) + '" y2="' + (axisY + 6) + '" stroke="var(--text)" stroke-width="2" />');
      svgParts.push('<text x="' + tx.toFixed(1) + '" y="' + (axisY + 23) + '" text-anchor="middle" fill="var(--text-muted)" font-size="12.5" font-weight="600">' + tv + '</text>');
    }

    // Unit label
    svgParts.push('<text x="' + (width / 2) + '" y="' + (opts.showMarkers ? axisY + 66 : axisY + 46) + '" text-anchor="middle" fill="var(--text-soft)" font-size="12.5" font-weight="600">' + (opts.unit ? 'หน่วย: ' + opts.unit : '') + '</text>');

    // Dots
    buckets.forEach(function (list, val) {
      var cx = xOf(val);
      list.forEach(function (it, idx) {
        var cy = axisY - 18 - idx * gapY;
        var isOut = Boolean(it.isOutlier);
        var fillColor = isOut ? 'var(--red)' : 'var(--primary)';
        svgParts.push(
          '<circle class="dot-circle' + (isOut ? ' outlier-dot' : '') + '" ' +
          'data-dot-id="' + it.id + '" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + dotR + '" ' +
          'fill="' + fillColor + '" stroke="var(--surface)" stroke-width="2.2">' +
          '<title>ค่าข้อมูล: ' + it.value + '</title></circle>'
        );
      });
      // Count badge above stack
      if (list.length > 0 && !opts.showMarkers) {
        var topY = axisY - 18 - (list.length - 1) * gapY - dotR - 6;
        svgParts.push('<text x="' + cx.toFixed(1) + '" y="' + Math.max(16, topY).toFixed(1) + '" text-anchor="middle" fill="var(--text-soft)" font-size="11.5" font-weight="700">' + list.length + '</text>');
      }
    });

    if (items.length === 0) {
      svgParts.push('<text x="' + (width / 2) + '" y="' + (axisY / 2) + '" text-anchor="middle" fill="var(--text-soft)" font-size="15" font-weight="600">คลิกบนเส้นจำนวนเพื่อเพิ่มจุดข้อมูล หรือเลือกชุดข้อมูลตัวอย่าง</text>');
    }

    svgParts.push('</svg>');
    return svgParts.join('');
  }

  function attachDotPlotInteractions(svgId, getItems, onChange, allowDeleteClick) {
    var svg = document.getElementById(svgId);
    if (!svg) return;

    var draggingId = null;
    var dragMoved = false;
    var startX = 0;

    var minAxis = Number(svg.getAttribute('data-min'));
    var maxAxis = Number(svg.getAttribute('data-max'));
    var padL = Number(svg.getAttribute('data-padl'));
    var padR = Number(svg.getAttribute('data-padr'));
    var step = Number(svg.getAttribute('data-step')) || 1;

    function clientXToValue(clientX) {
      var rect = svg.getBoundingClientRect();
      var relX = ((clientX - rect.left) / rect.width) * 760;
      var plotW = 760 - padL - padR;
      var ratio = (relX - padL) / plotW;
      var raw = minAxis + ratio * (maxAxis - minAxis);
      var snapped = Math.round(raw / step) * step;
      return Math.max(minAxis, Math.min(maxAxis, snapped));
    }

    svg.addEventListener('pointerdown', function (e) {
      var target = e.target;
      if (target && target.classList && target.classList.contains('dot-circle')) {
        var id = Number(target.getAttribute('data-dot-id'));
        if (allowDeleteClick && state.tab === 'dot' && state.dotMode === 'delete') {
          var next = getItems().filter(function (it) { return it.id !== id; });
          onChange(next);
          return;
        }
        draggingId = id;
        dragMoved = false;
        startX = e.clientX;
        if (svg.setPointerCapture) {
          try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
      } else {
        // Clicked empty space -> add a dot at snapped value
        if (state.tab === 'dot' && state.dotMode === 'delete') return;
        var val = clientXToValue(e.clientX);
        var list = getItems().slice();
        list.push({ id: nextId++, value: val, group: 'A', isOutlier: false });
        onChange(list);
      }
    });

    svg.addEventListener('pointermove', function (e) {
      if (draggingId === null) return;
      if (Math.abs(e.clientX - startX) > 4) dragMoved = true;
      var newVal = clientXToValue(e.clientX);
      var items = getItems();
      var target = items.find(function (it) { return it.id === draggingId; });
      if (target && target.value !== newVal) {
        target.value = newVal;
        onChange(items, true);
      }
    });

    function endDrag() {
      if (draggingId !== null) {
        draggingId = null;
        if (dragMoved) {
          onChange(getItems(), false);
        }
      }
    }

    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);
  }

  // =========================================================
  // Tab 1.2: Stem-and-Leaf Helpers
  // =========================================================
  function buildStemGroups(itemsA, itemsB, compareMode) {
    var stemsSet = new Set();
    itemsA.forEach(function (it) { stemsSet.add(Math.floor(it.value / 10)); });
    if (compareMode) {
      itemsB.forEach(function (it) { stemsSet.add(Math.floor(it.value / 10)); });
    }
    var stems = Array.from(stemsSet).sort(function (a, b) { return a - b; });
    if (stems.length > 1) {
      var full = [];
      for (var s = stems[0]; s <= stems[stems.length - 1]; s++) full.push(s);
      stems = full;
    }

    return stems.map(function (stem) {
      var leavesA = itemsA
        .filter(function (it) { return Math.floor(it.value / 10) === stem; })
        .sort(function (a, b) { return (a.value % 10) - (b.value % 10); });
      var leavesB = compareMode
        ? itemsB
            .filter(function (it) { return Math.floor(it.value / 10) === stem; })
            .sort(function (a, b) { return (a.value % 10) - (b.value % 10); })
        : [];
      return { stem: stem, leavesA: leavesA, leavesB: leavesB };
    });
  }

  // =========================================================
  // Tab 1.3: Histogram Helpers
  // =========================================================
  function computeHistogramBins(data, binWidth) {
    if (!data.length) return [];
    var minV = Math.min.apply(null, data);
    var maxV = Math.max.apply(null, data);
    var start = Math.floor(minV / binWidth) * binWidth;
    var bins = [];
    for (var low = start; low <= maxV; low += binWidth) {
      var high = low + binWidth - 1;
      var count = data.filter(function (v) { return v >= low && v <= high; }).length;
      var lowerBound = low - 0.5;
      var upperBound = high + 0.5;
      var midpoint = (lowerBound + upperBound) / 2;
      bins.push({
        low: low,
        high: high,
        label: low + '–' + high,
        lowerBound: lowerBound,
        upperBound: upperBound,
        midpoint: midpoint,
        freq: count,
        relFreq: (count / data.length) * 100
      });
    }
    return bins;
  }

  function describeShape(data) {
    var st = computeStats(data);
    if (st.n < 3) return 'ข้อมูลน้อยเกินไป';
    var diff = st.mean - st.median;
    if (Math.abs(diff) <= 0.8) return 'ใกล้เคียงสมมาตร (Symmetric)';
    return diff > 0 ? 'เบ้ขวา (Right-Skewed)' : 'เบ้ซ้าย (Left-Skewed)';
  }

  function buildHistogramSVG(bins, showPolygon, unit) {
    var width = 760;
    var height = 300;
    var padL = 56;
    var padR = 28;
    var padT = 30;
    var padB = 56;
    var plotW = width - padL - padR;
    var plotH = height - padT - padB;
    var maxF = Math.max(1, Math.max.apply(null, bins.map(function (b) { return b.freq; })));
    var yMax = Math.max(4, Math.ceil(maxF * 1.18));

    var parts = [];
    parts.push('<svg class="plot-svg" viewBox="0 0 ' + width + ' ' + height + '">');

    // Horizontal grid & Y labels
    var ySteps = Math.min(6, yMax);
    for (var i = 0; i <= ySteps; i++) {
      var val = Math.round((yMax / ySteps) * i);
      var y = padT + plotH - (val / yMax) * plotH;
      parts.push('<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (width - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-dasharray="3 4" />');
      parts.push('<text x="' + (padL - 10) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" fill="var(--text-soft)" font-size="12" font-weight="600">' + val + '</text>');
    }

    // Y-axis title
    parts.push('<text x="16" y="' + (padT + plotH / 2) + '" text-anchor="middle" fill="var(--text-muted)" font-size="12.5" font-weight="700" transform="rotate(-90 16 ' + (padT + plotH / 2) + ')">ความถี่ (คน)</text>');

    // Bars (touching — true Histogram!)
    var barW = plotW / Math.max(1, bins.length);
    var polyPoints = [];

    bins.forEach(function (b, idx) {
      var bx = padL + idx * barW;
      var bh = (b.freq / yMax) * plotH;
      var by = padT + plotH - bh;
      var midX = bx + barW / 2;

      parts.push(
        '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" ' +
        'fill="var(--primary)" fill-opacity="0.82" stroke="var(--surface)" stroke-width="1.5">' +
        '<title>ชั้น ' + b.label + ' ' + unit + ' | จุดกึ่งกลาง ' + fmtNum(b.midpoint) + ' | ความถี่ ' + b.freq + '</title></rect>'
      );

      if (b.freq > 0) {
        parts.push('<text x="' + midX.toFixed(1) + '" y="' + (by - 6).toFixed(1) + '" text-anchor="middle" fill="var(--text)" font-size="12.5" font-weight="700">' + b.freq + '</text>');
      }

      // Boundary tick on left edge
      parts.push('<text x="' + bx.toFixed(1) + '" y="' + (padT + plotH + 18) + '" text-anchor="middle" fill="var(--text-soft)" font-size="11" font-weight="600">' + fmtNum(b.lowerBound) + '</text>');
      if (idx === bins.length - 1) {
        parts.push('<text x="' + (bx + barW).toFixed(1) + '" y="' + (padT + plotH + 18) + '" text-anchor="middle" fill="var(--text-soft)" font-size="11" font-weight="600">' + fmtNum(b.upperBound) + '</text>');
      }

      // Midpoint label
      if (bins.length <= 12) {
        parts.push('<text x="' + midX.toFixed(1) + '" y="' + (padT + plotH + 36) + '" text-anchor="middle" fill="var(--primary)" font-size="11" font-weight="700">' + fmtNum(b.midpoint) + '</text>');
      }

      polyPoints.push({ x: midX, y: by });
    });

    // Frequency Polygon overlay
    if (showPolygon && polyPoints.length > 0) {
      var ptsStr = polyPoints.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
      parts.push('<polyline points="' + ptsStr + '" fill="none" stroke="var(--amber)" stroke-width="3" stroke-linejoin="round" />');
      polyPoints.forEach(function (p) {
        parts.push('<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" fill="var(--amber)" stroke="var(--surface)" stroke-width="1.5" />');
      });
    }

    // Axes
    parts.push('<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + plotH) + '" stroke="var(--text)" stroke-width="2" />');
    parts.push('<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (width - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--text)" stroke-width="2" />');
    parts.push('<text x="' + (padL + plotW / 2) + '" y="' + (height - 4) + '" text-anchor="middle" fill="var(--text-muted)" font-size="12" font-weight="600">ขอบชั้น (บน) และ จุดกึ่งกลางชั้นสีน้ำเงิน (' + unit + ')</text>');

    parts.push('</svg>');
    return parts.join('');
  }

  // =========================================================
  // Dynamic Classroom Quizzes (Clean Round Numbers)
  // =========================================================
  function getQuizForTab(tab) {
    if (tab === 'dot') {
      var preset = DOT_PRESETS[state.dotPreset];
      var st = computeStats(state.dotItems.map(function (i) { return i.value; }));
      var pool = [
        {
          q: 'จากแผนภาพจุดชุด "' + preset.label + '" ข้อมูลทั้งหมดมีกี่ตัว และพิสัย (สูงสุด − ต่ำสุด) เท่ากับเท่าใด?',
          ans: 'มีข้อมูล ' + st.n + ' ตัว และพิสัย = ' + fmtNum(st.range) + ' ' + preset.unit,
          detail: 'ค่าสูงสุด = ' + fmtNum(st.max) + ', ค่าต่ำสุด = ' + fmtNum(st.min) + ' ดังนั้น พิสัย = ' + fmtNum(st.max) + ' − ' + fmtNum(st.min) + ' = ' + fmtNum(st.range)
        },
        {
          q: 'จากแผนภาพจุดปัจจุบัน ข้อมูลค่าใดมีความถี่สูงที่สุด (จุดซ้อนกันสูงที่สุด) และซ้ำกี่ครั้ง?',
          ans: st.modes.length > 0 ? ('ค่า ' + st.modeText + ' ' + preset.unit + ' (ซ้ำ ' + st.modeFreq + ' ครั้ง)') : st.modeText,
          detail: 'สังเกตแท่งจุดที่สูงที่สุดบนเส้นจำนวน จะเห็นความถี่สูงสุดได้ทันทีโดยไม่ต้องคำนวณ'
        },
        {
          q: 'ถ้าข้อมูลจุดบนเส้นจำนวนมี 5 ค่า คือ 10, 12, 12, 14, 17 ค่าเฉลี่ยเลขคณิตเท่ากับเท่าใด?',
          ans: '13',
          detail: 'ผลรวม = 10 + 12 + 12 + 14 + 17 = 65 แล้วหารด้วย 5 จะได้ 65 ÷ 5 = 13'
        }
      ];
      return pool[state.quizIndex % pool.length];
    }

    if (tab === 'stem') {
      var sp = STEM_PRESETS[state.stemPreset];
      var stA = computeStats(state.stemItemsA.map(function (i) { return i.value; }));
      var poolStem = [
        {
          q: 'จากแผนภาพต้น–ใบของ ' + sp.nameA + ' ค่าต่ำสุดและค่าสูงสุดเท่ากับเท่าใด?',
          ans: 'ต่ำสุด = ' + fmtNum(stA.min) + ' ' + sp.unit + ', สูงสุด = ' + fmtNum(stA.max) + ' ' + sp.unit,
          detail: 'อ่านจากใบตัวแรกของลำต้นบนสุด (' + fmtNum(stA.min) + ') และใบตัวสุดท้ายของลำต้นล่างสุด (' + fmtNum(stA.max) + ')'
        },
        {
          q: 'ถ้าแผนภาพต้น–ใบมีแถวลำต้น 6 | 2  5  5  8  โดยสัญลักษณ์ 6 | 2 หมายถึง 62 ข้อมูลแถวนี้มีกี่ตัว และผลรวมเท่ากับเท่าใด?',
          ans: 'มี 4 ตัว (62, 65, 65, 68) และผลรวม = 260',
          detail: '62 + 65 + 65 + 68 = 260 (เฉลี่ยของแถวนี้เท่ากับ 65 พอดี)'
        },
        {
          q: 'ในแผนภาพต้น–ใบแบบเปรียบเทียบ 2 กลุ่ม (Back-to-Back) ลำดับของใบฝั่งซ้ายควรเรียงอย่างไร?',
          ans: 'เรียงจากน้อยไปมากโดยเริ่มจากด้านที่ติดกับลำต้นออกไปทางซ้าย',
          detail: 'เช่น 9 5 2 | 6 | 1 3 8 ฝั่งซ้ายคือ 62, 65, 69 (เลข 2 อยู่ติดลำต้น 6)'
        }
      ];
      return poolStem[state.quizIndex % poolStem.length];
    }

    if (tab === 'hist') {
      var hp = HIST_PRESETS[state.histPreset];
      var bins = computeHistogramBins(state.histData, state.histBinWidth);
      var topBin = bins.reduce(function (best, b) { return b.freq > best.freq ? b : best; }, bins[0] || { label: '-', freq: 0, midpoint: 0 });
      var poolHist = [
        {
          q: 'เมื่อความกว้างอันตรภาคชั้นเท่ากับ ' + state.histBinWidth + ' อันตรภาคชั้นใดมีความถี่สูงที่สุด และมีจุดกึ่งกลางชั้นเท่ากับเท่าใด?',
          ans: 'ชั้น ' + topBin.label + ' ' + hp.unit + ' (ความถี่ ' + topBin.freq + ') จุดกึ่งกลางชั้น = ' + fmtNum(topBin.midpoint),
          detail: 'จุดกึ่งกลางชั้น = (ขอบล่าง + ขอบบน) ÷ 2 = (' + fmtNum(topBin.lowerBound) + ' + ' + fmtNum(topBin.upperBound) + ') ÷ 2 = ' + fmtNum(topBin.midpoint)
        },
        {
          q: 'อันตรภาคชั้น 60–69 มีขอบล่าง ขอบบน และจุดกึ่งกลางชั้นเท่ากับเท่าใด?',
          ans: 'ขอบล่าง = 59.5, ขอบบน = 69.5, จุดกึ่งกลางชั้น = 64.5',
          detail: 'ความกว้างอันตรภาคชั้น = 69.5 − 59.5 = 10 และจุดกึ่งกลางชั้น = (59.5 + 69.5) ÷ 2 = 64.5'
        },
        {
          q: 'ฮิสโทแกรมแตกต่างจากแผนภูมิแท่งทั่วไปอย่างไร?',
          ans: 'แท่งของฮิสโทแกรมเรียงชิดติดกัน (ไม่มีช่องว่าง) เพื่อแสดงความต่อเนื่องของข้อมูลเชิงปริมาณ',
          detail: 'แกนนอนของฮิสโทแกรมเป็นช่วงตัวเลขต่อเนื่อง ส่วนแผนภูมิแท่งใช้เปรียบเทียบข้อมูลเชิงคุณภาพแยกหมวดหมู่'
        }
      ];
      return poolHist[state.quizIndex % poolHist.length];
    }

    // Central Tendency
    var cp = CENTRAL_PRESETS[state.centralPreset];
    var stC = computeStats(state.centralItems.map(function (i) { return i.value; }));
    var poolCentral = [
      {
        q: 'จากชุดข้อมูลปัจจุบัน (' + cp.label + ') ค่าเฉลี่ยเลขคณิต (x̄), มัธยฐาน และฐานนิยม เท่ากับเท่าใด?',
        ans: 'x̄ = ' + fmtNum(stC.mean) + ' | มัธยฐาน = ' + fmtNum(stC.median) + ' | ฐานนิยม = ' + stC.modeText,
        detail: 'ผลรวม = ' + fmtNum(stC.sum) + ', จำนวน n = ' + stC.n + ' ดังนั้น x̄ = ' + fmtNum(stC.sum) + ' ÷ ' + stC.n + ' = ' + fmtNum(stC.mean)
      },
      {
        q: 'ชุดข้อมูล 4, 5, 6, 6, 6, 7, 8 มีค่ากลางทั้ง 3 ค่าเท่ากับ 6 หากเพิ่มค่าผิดปกติ (Outlier) คือ 22 เข้าไปอีก 1 ตัว ค่าเฉลี่ยเลขคณิตใหม่และมัธยฐานใหม่เป็นเท่าใด?',
        ans: 'ค่าเฉลี่ยใหม่ = 8 (เพิ่มขึ้น +2) แต่มัธยฐานยังคงเท่ากับ 6 (ไม่ขยับเลย!)',
        detail: 'ผลรวมใหม่ = 42 + 22 = 64 หารด้วย 8 ได้ 8 ส่วนมัธยฐานคือค่าเฉลี่ยของตัวที่ 4 และ 5 คือ (6 + 6) ÷ 2 = 6'
      },
      {
        q: 'หากชุดข้อมูลมีค่าผิดปกติสูงหรือต่ำกว่ากลุ่มมาก ค่ากลางใดเหมาะสมที่สุดในการเป็นตัวแทนข้อมูล?',
        ans: 'มัธยฐาน (Median)',
        detail: 'เพราะมัธยฐานพิจารณาจากตำแหน่งกึ่งกลางของข้อมูลที่เรียงลำดับแล้ว จึงไม่ได้รับผลกระทบจากค่าสุดโต่งเหมือนค่าเฉลี่ยเลขคณิต'
      }
    ];
    return poolCentral[state.quizIndex % poolCentral.length];
  }

  // =========================================================
  // Renderers for Each Stage
  // =========================================================
  function renderExploreDot() {
    var preset = DOT_PRESETS[state.dotPreset];
    var vals = state.dotItems.map(function (i) { return i.value; });
    var st = computeStats(vals);

    var presetBtns = Object.keys(DOT_PRESETS).map(function (key) {
      var active = state.dotPreset === key ? ' active' : '';
      return '<button type="button" class="btn btn-soft' + active + '" data-dot-preset="' + key + '">' + DOT_PRESETS[key].label + '</button>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">1.1 แผนภาพจุด (Dot Plot)</h2>' +
            '<p class="card-subtitle">คลิกบนพื้นที่เส้นจำนวนเพื่อเพิ่มจุด • ลากจุดซ้าย–ขวาเพื่อเปลี่ยนค่าสดๆ • สลับโหมดแตะเพื่อลบจุดได้</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft' + (state.dotMode === 'drag' ? ' active' : '') + '" data-dot-mode="drag">✋ เพิ่ม / ลากจุด</button>' +
            '<button type="button" class="btn btn-soft' + (state.dotMode === 'delete' ? ' active' : '') + '" data-dot-mode="delete">🗑️ แตะเพื่อลบจุด</button>' +
            '<button type="button" class="btn" id="btn-dot-random">+ สุ่ม 1 จุด</button>' +
            '<button type="button" class="btn" id="btn-dot-clear">ล้างจุด</button>' +
          '</div>' +
        '</div>' +

        '<div class="btn-row" style="margin-bottom:0.85rem;">' +
          '<span style="font-size:0.84rem;font-weight:700;color:var(--text-soft);">ชุดข้อมูลตัวอย่าง:</span>' +
          presetBtns +
        '</div>' +

        '<div class="plot-frame">' +
          buildDotPlotSVG(state.dotItems, preset.minAxis, preset.maxAxis, {
            svgId: 'dot-plot-svg',
            unit: preset.unit,
            showMarkers: false
          }) +
        '</div>' +

        '<div class="kpi-grid" style="margin-top:0.9rem;">' +
          '<div class="kpi-box blue"><div class="kpi-label">จำนวนข้อมูล (n)</div><div class="kpi-val">' + st.n + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">ค่าต่ำสุด</div><div class="kpi-val">' + fmtNum(st.min) + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">ค่าสูงสุด</div><div class="kpi-val">' + fmtNum(st.max) + '</div></div>' +
          '<div class="kpi-box green"><div class="kpi-label">พิสัย (สูงสุด − ต่ำสุด)</div><div class="kpi-val">' + fmtNum(st.range) + '</div></div>' +
          '<div class="kpi-box amber"><div class="kpi-label">ค่าที่ซ้ำมากที่สุด</div><div class="kpi-val" style="font-size:1.05rem;">' + (st.modes.length ? st.modeText : 'ไม่มี') + '</div></div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderExploreStem() {
    var preset = STEM_PRESETS[state.stemPreset];
    var rows = buildStemGroups(state.stemItemsA, state.stemItemsB, state.stemCompare);

    var presetBtns = Object.keys(STEM_PRESETS).map(function (key) {
      var active = state.stemPreset === key ? ' active' : '';
      return '<button type="button" class="btn btn-soft' + active + '" data-stem-preset="' + key + '">' + STEM_PRESETS[key].label + '</button>';
    }).join('');

    // Selected highlight info
    var allItems = state.stemCompare ? state.stemItemsA.concat(state.stemItemsB) : state.stemItemsA;
    var selItem = allItems.find(function (it) { return it.id === state.stemSelectedId; });
    var selBanner = selItem
      ? '<div class="badge-pill badge-amber" style="margin-bottom:0.65rem;">ไฮไลต์ที่เลือก: ' +
          (selItem.group === 'A' ? preset.nameA : preset.nameB) +
          ' → ลำต้น ' + Math.floor(selItem.value / 10) + ' | ใบ ' + (selItem.value % 10) +
          ' = <strong>' + selItem.value + ' ' + preset.unit + '</strong></div>'
      : '<div style="font-size:0.84rem;color:var(--text-soft);margin-bottom:0.65rem;">คลิกที่ชิปข้อมูลดิบ หรือคลิกที่ตัวเลขใบในตาราง เพื่อไฮไลต์เชื่อมโยงกัน</div>';

    // Raw chips A
    var chipsA = state.stemItemsA.map(function (it) {
      var hl = it.id === state.stemSelectedId ? ' highlighted' : '';
      return '<span class="data-chip group-a' + hl + '" data-stem-select="' + it.id + '">' +
        '<span>' + it.value + '</span>' +
        '<button type="button" class="chip-del" data-stem-del-a="' + it.id + '" aria-label="ลบ ' + it.value + '">×</button>' +
      '</span>';
    }).join('');

    // Raw chips B (if compare)
    var chipsBSection = '';
    if (state.stemCompare) {
      var chipsB = state.stemItemsB.map(function (it) {
        var hl = it.id === state.stemSelectedId ? ' highlighted' : '';
        return '<span class="data-chip group-b' + hl + '" data-stem-select="' + it.id + '">' +
          '<span>' + it.value + '</span>' +
          '<button type="button" class="chip-del" data-stem-del-b="' + it.id + '" aria-label="ลบ ' + it.value + '">×</button>' +
        '</span>';
      }).join('');
      chipsBSection =
        '<div style="margin-top:0.85rem;padding-top:0.85rem;border-top:1px solid var(--border);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.45rem;">' +
            '<strong style="color:var(--green);">' + preset.nameB + ' (n = ' + state.stemItemsB.length + ')</strong>' +
          '</div>' +
          '<div class="chips-wrap">' + (chipsB || '<span style="color:var(--text-soft)">ไม่มีข้อมูล</span>') + '</div>' +
        '</div>';
    }

    // Stem-and-Leaf Table HTML
    var tableHTML = '';
    if (!state.stemCompare) {
      var bodyRows = rows.map(function (r) {
        var leavesHTML = r.leavesA.map(function (it) {
          var hl = it.id === state.stemSelectedId ? ' highlighted' : '';
          return '<button type="button" class="leaf-btn' + hl + '" data-stem-select="' + it.id + '">' + (it.value % 10) + '</button>';
        }).join('');
        return '<tr><td class="stem-cell single-mode">' + r.stem + '</td><td class="leaf-cell-right">' + (leavesHTML || '<span style="color:var(--text-soft)">—</span>') + '</td></tr>';
      }).join('');

      tableHTML =
        '<table class="stem-table">' +
          '<thead><tr><th style="width:90px;">ลำต้น</th><th style="text-align:left;">ใบ (' + preset.nameA + ')</th></tr></thead>' +
          '<tbody>' + bodyRows + '</tbody>' +
        '</table>';
    } else {
      // Back-to-Back: Left leaves reversed so smallest digit is closest to stem!
      var b2bRows = rows.map(function (r) {
        var leftHTML = r.leavesA.slice().reverse().map(function (it) {
          var hl = it.id === state.stemSelectedId ? ' highlighted' : '';
          return '<button type="button" class="leaf-btn' + hl + '" data-stem-select="' + it.id + '">' + (it.value % 10) + '</button>';
        }).join('');
        var rightHTML = r.leavesB.map(function (it) {
          var hl = it.id === state.stemSelectedId ? ' highlighted' : '';
          return '<button type="button" class="leaf-btn group-b' + hl + '" data-stem-select="' + it.id + '">' + (it.value % 10) + '</button>';
        }).join('');
        return '<tr>' +
          '<td class="leaf-cell-left">' + (leftHTML || '<span style="color:var(--text-soft)">—</span>') + '</td>' +
          '<td class="stem-cell">' + r.stem + '</td>' +
          '<td class="leaf-cell-right">' + (rightHTML || '<span style="color:var(--text-soft)">—</span>') + '</td>' +
        '</tr>';
      }).join('');

      tableHTML =
        '<table class="stem-table">' +
          '<thead><tr>' +
            '<th style="text-align:right;color:var(--primary);">ใบ (' + preset.nameA + ') ← อ่านจากลำต้นออกซ้าย</th>' +
            '<th style="width:84px;">ลำต้น</th>' +
            '<th style="text-align:left;color:var(--green);">ใบ (' + preset.nameB + ') อ่านออกขวา →</th>' +
          '</tr></thead>' +
          '<tbody>' + b2bRows + '</tbody>' +
        '</table>';
    }

    var sampleVal = state.stemItemsA[0] ? state.stemItemsA[0].value : 64;
    var keyText = Math.floor(sampleVal / 10) + ' | ' + (sampleVal % 10) + ' หมายถึง ' + sampleVal + ' ' + preset.unit;

    return (
      '<div class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">1.2 แผนภาพต้น–ใบ (Stem-and-Leaf Plot)</h2>' +
            '<p class="card-subtitle">เรียงใบจากน้อยไปมากอัตโนมัติ • รองรับโหมดเปรียบเทียบ 2 กลุ่ม (Back-to-Back)</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft' + (!state.stemCompare ? ' active' : '') + '" data-stem-compare="0">1 กลุ่มเดี่ยว</button>' +
            '<button type="button" class="btn btn-soft' + (state.stemCompare ? ' active' : '') + '" data-stem-compare="1">เปรียบเทียบ 2 กลุ่ม</button>' +
          '</div>' +
        '</div>' +

        '<div class="btn-row" style="margin-bottom:0.9rem;">' +
          '<span style="font-size:0.84rem;font-weight:700;color:var(--text-soft);">ชุดข้อมูล:</span>' +
          presetBtns +
        '</div>' +

        '<div class="grid-2">' +
          '<div class="card" style="padding:0.95rem;background:var(--surface-2);">' +
            selBanner +
            '<div class="table-scroll" style="background:var(--surface);border-radius:10px;border:1px solid var(--border);">' +
              tableHTML +
            '</div>' +
            '<div style="margin-top:0.65rem;font-size:0.84rem;color:var(--text-muted);font-weight:600;">' +
              'สัญลักษณ์: ' + keyText +
            '</div>' +
          '</div>' +

          '<div class="card" style="padding:0.95rem;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.55rem;">' +
              '<strong style="color:var(--primary);">ข้อมูลดิบ: ' + preset.nameA + ' (n = ' + state.stemItemsA.length + ')</strong>' +
            '</div>' +
            '<div class="chips-wrap">' + (chipsA || '<span style="color:var(--text-soft)">ไม่มีข้อมูล</span>') + '</div>' +
            chipsBSection +
            '<form id="stem-add-form" class="input-group" style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--border);">' +
              '<input type="number" id="stem-add-input" class="num-input" min="10" max="199" placeholder="เช่น 74" required />' +
              (state.stemCompare
                ? '<select id="stem-add-group" class="num-input" style="width:auto;"><option value="A">' + preset.nameA + '</option><option value="B">' + preset.nameB + '</option></select>'
                : '') +
              '<button type="submit" class="btn btn-primary">+ เพิ่มข้อมูล</button>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderExploreHist() {
    var preset = HIST_PRESETS[state.histPreset];
    var bins = computeHistogramBins(state.histData, state.histBinWidth);
    var shape = describeShape(state.histData);

    var presetBtns = Object.keys(HIST_PRESETS).map(function (key) {
      var active = state.histPreset === key ? ' active' : '';
      return '<button type="button" class="btn btn-soft' + active + '" data-hist-preset="' + key + '">' + HIST_PRESETS[key].label + '</button>';
    }).join('');

    var tableRows = bins.map(function (b) {
      return '<tr>' +
        '<td><strong>' + b.label + '</strong></td>' +
        '<td>' + fmtNum(b.lowerBound) + ' – ' + fmtNum(b.upperBound) + '</td>' +
        '<td style="color:var(--primary);font-weight:700;">' + fmtNum(b.midpoint) + '</td>' +
        '<td><strong>' + b.freq + '</strong></td>' +
        '<td>' + b.relFreq.toFixed(1) + '%</td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">1.3 ฮิสโทแกรม (Histogram)</h2>' +
            '<p class="card-subtitle">เลื่อนสไลเดอร์ความกว้างอันตรภาคชั้นเพื่อดูรูปทรงการแจกแจงและตารางความถี่เปลี่ยนทันที</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<span class="badge-pill badge-blue">รูปทรง: ' + shape + '</span>' +
            '<button type="button" class="btn btn-soft' + (state.histShowPolygon ? ' active' : '') + '" id="btn-hist-poly">📈 รูปหลายเหลี่ยมความถี่</button>' +
          '</div>' +
        '</div>' +

        '<div class="btn-row" style="margin-bottom:0.85rem;justify-content:space-between;">' +
          '<div class="btn-row">' +
            '<span style="font-size:0.84rem;font-weight:700;color:var(--text-soft);">ชุดข้อมูล:</span>' +
            presetBtns +
          '</div>' +
          '<div class="input-group" style="background:var(--surface-2);padding:0.45rem 0.8rem;border-radius:10px;border:1px solid var(--border);">' +
            '<label for="hist-bin-slider" style="font-weight:700;font-size:0.88rem;">ความกว้างอันตรภาคชั้น (I): <span id="hist-bin-val" style="color:var(--primary);font-size:1.05rem;">' + state.histBinWidth + '</span></label>' +
            '<input type="range" id="hist-bin-slider" class="range-slider" min="2" max="15" step="1" value="' + state.histBinWidth + '" />' +
          '</div>' +
        '</div>' +

        '<div class="grid-2">' +
          '<div class="plot-frame">' +
            buildHistogramSVG(bins, state.histShowPolygon, preset.unit) +
          '</div>' +

          '<div class="card" style="padding:0.9rem;">' +
            '<h3 style="font-size:0.95rem;font-weight:700;margin-bottom:0.55rem;">ตารางแจกแจงความถี่ (n = ' + state.histData.length + ', จำนวน ' + bins.length + ' ชั้น)</h3>' +
            '<div class="table-scroll">' +
              '<table class="math-table">' +
                '<thead><tr><th>อันตรภาคชั้น</th><th>ขอบล่าง–ขอบบน</th><th>จุดกึ่งกลางชั้น</th><th>ความถี่ (f)</th><th>ร้อยละ</th></tr></thead>' +
                '<tbody>' + tableRows + '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderExploreCentral() {
    var preset = CENTRAL_PRESETS[state.centralPreset];
    var vals = state.centralItems.map(function (i) { return i.value; });
    var st = computeStats(vals);

    // Compare with baseline (without outlier)
    var baseVals = state.centralItems.filter(function (i) { return !i.isOutlier; }).map(function (i) { return i.value; });
    var baseSt = computeStats(baseVals);

    var presetBtns = Object.keys(CENTRAL_PRESETS).map(function (key) {
      var active = state.centralPreset === key ? ' active' : '';
      return '<button type="button" class="btn btn-soft' + active + '" data-central-preset="' + key + '">' + CENTRAL_PRESETS[key].label + '</button>';
    }).join('');

    var outlierCallout = '';
    if (state.centralHasOutlier && baseSt.n > 0 && st.n > baseSt.n) {
      var dMean = st.mean - baseSt.mean;
      var dMed = st.median - baseSt.median;
      outlierCallout =
        '<div class="outlier-banner" style="margin-bottom:0.85rem;">' +
          '<div>' +
            '<strong>ผลของค่าผิดปกติ (Outlier สีแดง):</strong> ค่าเฉลี่ยเลขคณิตถูกดึงเปลี่ยนไป ' +
            '<span class="badge-pill badge-red">' + (dMean >= 0 ? '+' : '') + fmtNum(dMean) + ' ' + preset.unit + '</span> ' +
            'แต่มัธยฐานเปลี่ยนเพียง ' +
            '<span class="badge-pill badge-green">' + (dMed >= 0 ? '+' : '') + fmtNum(dMed) + ' ' + preset.unit + '</span>' +
          '</div>' +
          '<span style="font-size:0.82rem;color:var(--text-muted);">ลองลากจุดสีแดงซ้าย–ขวาดูแรงดึงของเส้น x̄ สดๆ ได้!</span>' +
        '</div>';
    }

    return (
      '<div class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">1.4 ค่ากลางของข้อมูล (ค่าเฉลี่ยเลขคณิต, มัธยฐาน, ฐานนิยม)</h2>' +
            '<p class="card-subtitle">เปรียบเทียบตำแหน่งทั้ง 3 ค่าพร้อมกันบนเส้นจำนวน • ลากจุดหรือกดเพิ่มค่าผิดปกติเพื่อสังเกตผลกระทบ</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn ' + (state.centralHasOutlier ? 'btn-red' : 'btn-amber') + '" id="btn-toggle-outlier">' +
              (state.centralHasOutlier ? '↩️ ลบค่าผิดปกติ (Outlier)' : '⚡ เพิ่มค่าผิดปกติ (Outlier)') +
            '</button>' +
            '<button type="button" class="btn" id="btn-central-reset">รีเซ็ตชุดเดิม</button>' +
          '</div>' +
        '</div>' +

        '<div class="btn-row" style="margin-bottom:0.85rem;">' +
          '<span style="font-size:0.84rem;font-weight:700;color:var(--text-soft);">ชุดข้อมูลเลขลงตัว:</span>' +
          presetBtns +
        '</div>' +

        outlierCallout +

        '<div class="plot-frame">' +
          buildDotPlotSVG(state.centralItems, preset.minAxis, preset.maxAxis, {
            svgId: 'central-plot-svg',
            unit: preset.unit,
            step: preset.step || 1,
            showMarkers: true
          }) +
        '</div>' +

        '<div class="kpi-grid" style="margin-top:0.9rem;">' +
          '<div class="kpi-box blue">' +
            '<div class="kpi-label">ค่าเฉลี่ยเลขคณิต (' + renderKatex('\\bar{x}', false) + ')</div>' +
            '<div class="kpi-val">' + fmtNum(st.mean) + ' <span style="font-size:0.8rem;font-weight:600;">' + preset.unit + '</span></div>' +
          '</div>' +
          '<div class="kpi-box green">' +
            '<div class="kpi-label">มัธยฐาน (Median)</div>' +
            '<div class="kpi-val">' + fmtNum(st.median) + ' <span style="font-size:0.8rem;font-weight:600;">' + preset.unit + '</span></div>' +
          '</div>' +
          '<div class="kpi-box amber">' +
            '<div class="kpi-label">ฐานนิยม (Mode)</div>' +
            '<div class="kpi-val" style="font-size:1.05rem;">' + st.modeText + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">จำนวนข้อมูล (n) / ผลรวม</div>' +
            '<div class="kpi-val" style="font-size:1.05rem;">n = ' + st.n + ' | Σx = ' + fmtNum(st.sum) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPredictStage() {
    var quiz = getQuizForTab(state.tab);
    var ansBlock = state.quizRevealed
      ? '<div class="answer-box">' +
          '<div class="answer-big">เฉลย: ' + quiz.ans + '</div>' +
          '<p style="color:var(--text);font-size:0.95rem;">' + quiz.detail + '</p>' +
        '</div>'
      : '<div class="answer-box hidden-state">' +
          '<p style="font-weight:700;font-size:1rem;margin-bottom:0.3rem;">ซ่อนคำตอบอยู่ — ให้นักเรียนช่วยกันทายก่อน!</p>' +
          '<p style="font-size:0.86rem;">กดปุ่ม <strong>เฉลยคำตอบ</strong> หรือกดปุ่ม <kbd>Space</kbd> / <kbd>R</kbd> บนคีย์บอร์ด</p>' +
        '</div>';

    return (
      '<div class="quiz-card">' +
        '<div class="card-header">' +
          '<span class="quiz-badge">🎯 จังหวะที่ 2: ทายคำตอบหน้าชั้นเรียน (ข้อที่ ' + ((state.quizIndex % 3) + 1) + '/3)</span>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn" id="btn-quiz-next">🎲 เปลี่ยนข้อถัดไป</button>' +
            '<button type="button" class="btn btn-primary" id="btn-quiz-reveal">' +
              (state.quizRevealed ? '🙈 ซ่อนคำตอบ' : '💡 เฉลยคำตอบ (Space)') +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="quiz-question">' + quiz.q + '</div>' +
        ansBlock +
      '</div>'
    );
  }

  function renderSummaryStage() {
    var steps = [];
    var title = '';

    if (state.tab === 'dot') {
      var dp = DOT_PRESETS[state.dotPreset];
      var stD = computeStats(state.dotItems.map(function (i) { return i.value; }));
      title = 'สรุปวิธีคิด 1.1 แผนภาพจุด (จากข้อมูลปัจจุบัน ' + stD.n + ' ตัว)';
      steps = [
        {
          t: 'เรียงข้อมูลจากน้อยไปมากและนับจำนวนทั้งหมด',
          body: 'ข้อมูลปัจจุบัน (' + stD.n + ' ตัว): ' + (stD.sorted.join(', ') || 'ไม่มีข้อมูล')
        },
        {
          t: 'หาพิสัยเพื่อดูการกระจายของข้อมูล',
          math: '\\text{พิสัย} = \\text{ค่าสูงสุด} - \\text{ค่าต่ำสุด} = ' + fmtNum(stD.max) + ' - ' + fmtNum(stD.min) + ' = ' + fmtNum(stD.range) + '\\text{ ' + dp.unit + '}'
        },
        {
          t: 'อ่านการกระจุกตัวและความถี่สูงสุดจากความสูงของจุด',
          body: 'ค่าที่ซ้ำมากที่สุด: <strong>' + stD.modeText + '</strong> (ความถี่ ' + stD.modeFreq + ' ครั้ง) — แผนภาพจุดเหมาะกับข้อมูลชุดไม่ใหญ่มากและช่วยให้เห็นการกระจุกตัวหรือช่องว่างของข้อมูลได้ทันที'
        }
      ];
    } else if (state.tab === 'stem') {
      var sp = STEM_PRESETS[state.stemPreset];
      var stA = computeStats(state.stemItemsA.map(function (i) { return i.value; }));
      title = 'สรุปวิธีคิด 1.2 แผนภาพต้น–ใบ (จากข้อมูลปัจจุบัน)';
      steps = [
        {
          t: 'แยกเลขโดดเป็น "ลำต้น (หลักสิบ)" และ "ใบ (หลักหน่วย)"',
          body: 'สำหรับข้อมูล 2 หลัก เช่น ' + (stA.sorted[0] || 64) + ' แยกเป็นลำต้น ' + Math.floor((stA.sorted[0] || 64) / 10) + ' และใบ ' + ((stA.sorted[0] || 64) % 10)
        },
        {
          t: 'เรียงลำดับใบในแต่ละแถวจากน้อยไปมาก',
          body: sp.nameA + ' มีข้อมูล n = ' + stA.n + ' ตัว ตั้งแต่ ' + fmtNum(stA.min) + ' ถึง ' + fmtNum(stA.max) + ' ' + sp.unit + ' (พิสัย = ' + fmtNum(stA.range) + ')'
        },
        {
          t: 'การเปรียบเทียบ 2 กลุ่ม (Back-to-Back Stem-and-Leaf)',
          body: 'ใช้ลำต้นร่วมกันตรงกลาง โดยใบฝั่งซ้ายและฝั่งขวาต่างเรียงจากน้อยไปมากออกจากลำต้น เพื่อให้เทียบการกระจายและค่ากลางของ 2 กลุ่มได้โดยไม่สูญเสียค่าข้อมูลดิบ'
        }
      ];
    } else if (state.tab === 'hist') {
      var hp = HIST_PRESETS[state.histPreset];
      var bins = computeHistogramBins(state.histData, state.histBinWidth);
      var firstBin = bins[0] || { low: 50, high: 54, lowerBound: 49.5, upperBound: 54.5, midpoint: 52 };
      title = 'สรุปวิธีคิด 1.3 ฮิสโทแกรม (ความกว้างชั้น I = ' + state.histBinWidth + ')';
      steps = [
        {
          t: 'กำหนดความกว้างอันตรภาคชั้นและขอบชั้น (ตัวอย่างชั้นแรก: ' + firstBin.label + ')',
          math: '\\text{ความกว้างอันตรภาคชั้น} = \\text{ขอบบน} - \\text{ขอบล่าง} = ' + fmtNum(firstBin.upperBound) + ' - ' + fmtNum(firstBin.lowerBound) + ' = ' + state.histBinWidth
        },
        {
          t: 'คำนวณจุดกึ่งกลางชั้น (Midpoint)',
          math: '\\text{จุดกึ่งกลางชั้น} = \\dfrac{\\text{ขอบล่าง} + \\text{ขอบบน}}{2} = \\dfrac{' + fmtNum(firstBin.lowerBound) + ' + ' + fmtNum(firstBin.upperBound) + '}{2} = ' + fmtNum(firstBin.midpoint)
        },
        {
          t: 'แปลความหมายรูปทรงการแจกแจง',
          body: 'ข้อมูลชุดนี้ (' + hp.label + ') มีจำนวน ' + bins.length + ' อันตรภาคชั้น รูปทรงการแจกแจงคือ <strong>' + describeShape(state.histData) + '</strong> โดยแท่งกราฟชิดติดกันตามขอบล่าง–ขอบบน'
        }
      ];
    } else {
      var cp = CENTRAL_PRESETS[state.centralPreset];
      var stC = computeStats(state.centralItems.map(function (i) { return i.value; }));
      title = 'สรุปวิธีคิด 1.4 ค่ากลางของข้อมูล (คำนวณสดจากข้อมูลปัจจุบัน ' + stC.n + ' ตัว)';
      var medFormula = stC.n === 0
        ? '\\text{ไม่มีข้อมูล}'
        : (stC.n % 2 === 1
            ? '\\text{ตำแหน่งมัธยฐาน} = \\dfrac{n+1}{2} = \\dfrac{' + stC.n + '+1}{2} = ' + fmtNum(stC.medianPos) + ' \\implies \\text{มัธยฐาน} = ' + fmtNum(stC.median)
            : '\\text{ตำแหน่งมัธยฐาน} = \\dfrac{' + stC.n + '+1}{2} = ' + fmtNum(stC.medianPos) + ' \\implies \\text{มัธยฐาน} = \\dfrac{' + fmtNum(stC.sorted[stC.n / 2 - 1]) + ' + ' + fmtNum(stC.sorted[stC.n / 2]) + '}{2} = ' + fmtNum(stC.median));
      steps = [
        {
          t: '1) ค่าเฉลี่ยเลขคณิต (Arithmetic Mean)',
          math: '\\bar{x} = \\dfrac{\\sum x}{n} = \\dfrac{' + fmtNum(stC.sum) + '}{' + stC.n + '} = ' + fmtNum(stC.mean) + '\\text{ ' + cp.unit + '}'
        },
        {
          t: '2) มัธยฐาน (Median) — เรียงข้อมูล: ' + stC.sorted.join(', '),
          math: medFormula
        },
        {
          t: '3) ฐานนิยม (Mode) และการเลือกใช้ค่ากลาง',
          body: 'ฐานนิยม = <strong>' + stC.modeText + '</strong> • จำง่ายๆ: ถ้าข้อมูลไม่มีค่าผิดปกติใช้ <strong>ค่าเฉลี่ยเลขคณิต</strong> แต่ถ้ามีค่าผิดปกติ (Outlier) โดดไปไกล ให้ใช้ <strong>มัธยฐาน</strong> เพราะไม่โดนดึงตามค่าสุดโต่ง'
        }
      ];
    }

    var itemsHTML = steps.map(function (s, idx) {
      return '<div class="step-item">' +
        '<div class="step-num">' + (idx + 1) + '</div>' +
        '<div class="step-body">' +
          '<div class="step-title">' + s.t + '</div>' +
          (s.body ? '<p style="font-size:0.94rem;color:var(--text-muted);">' + s.body + '</p>' : '') +
          (s.math ? '<div class="math-block">' + renderKatex(s.math, true) + '</div>' : '') +
        '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-header">' +
          '<h2 class="card-title">📝 ' + title + '</h2>' +
          '<button type="button" class="btn btn-soft" id="btn-back-explore">← กลับไปปรับข้อมูลในขั้นสำรวจ</button>' +
        '</div>' +
        '<div class="step-list">' + itemsHTML + '</div>' +
      '</div>'
    );
  }

  // =========================================================
  // Main Render Dispatcher
  // =========================================================
  function renderWorkspace() {
    // Update tab active styles
    document.querySelectorAll('.topic-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === state.tab);
    });
    document.querySelectorAll('.stage-pill').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-stage') === state.stage);
    });

    var root = document.getElementById('workspace-root');
    if (!root) return;

    var exploreHTML = '';
    if (state.tab === 'dot') exploreHTML = renderExploreDot();
    else if (state.tab === 'stem') exploreHTML = renderExploreStem();
    else if (state.tab === 'hist') exploreHTML = renderExploreHist();
    else exploreHTML = renderExploreCentral();

    if (state.stage === 'explore') {
      root.innerHTML = exploreHTML;
    } else if (state.stage === 'predict') {
      root.innerHTML = renderPredictStage() + exploreHTML;
    } else {
      root.innerHTML = renderSummaryStage() + exploreHTML;
    }

    bindDynamicEvents();
  }

  function bindDynamicEvents() {
    // Dot Plot SVG interactions
    if (state.tab === 'dot') {
      attachDotPlotInteractions(
        'dot-plot-svg',
        function () { return state.dotItems; },
        function (nextItems) {
          state.dotItems = nextItems;
          renderWorkspace();
        },
        true
      );
    }

    // Central Tendency SVG interactions
    if (state.tab === 'central') {
      attachDotPlotInteractions(
        'central-plot-svg',
        function () { return state.centralItems; },
        function (nextItems) {
          state.centralItems = nextItems;
          renderWorkspace();
        },
        false
      );
    }

    // Histogram slider
    var slider = document.getElementById('hist-bin-slider');
    if (slider) {
      slider.addEventListener('input', function (e) {
        state.histBinWidth = Number(e.target.value);
        renderWorkspace();
      });
    }

    // Stem add form
    var stemForm = document.getElementById('stem-add-form');
    if (stemForm) {
      stemForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = document.getElementById('stem-add-input');
        var grpSel = document.getElementById('stem-add-group');
        var v = Number(inp ? inp.value : NaN);
        if (!Number.isFinite(v) || v < 10 || v > 199) {
          showToast('กรุณากรอกจำนวนเต็มระหว่าง 10 ถึง 199');
          return;
        }
        var g = grpSel ? grpSel.value : 'A';
        var newItem = { id: nextId++, value: Math.round(v), group: g, isOutlier: false };
        if (g === 'B') state.stemItemsB.push(newItem);
        else state.stemItemsA.push(newItem);
        state.stemSelectedId = newItem.id;
        renderWorkspace();
      });
    }
  }

  // =========================================================
  // Delegated Click Handling on Workspace
  // =========================================================
  document.getElementById('workspace-root').addEventListener('click', function (e) {
    var el = e.target.closest('button, [data-stem-select]');
    if (!el) return;

    // Dot plot controls
    if (el.hasAttribute('data-dot-preset')) {
      var pk = el.getAttribute('data-dot-preset');
      state.dotPreset = pk;
      state.dotItems = makeItems(DOT_PRESETS[pk].data, 'A');
      state.quizRevealed = false;
      renderWorkspace();
      return;
    }
    if (el.hasAttribute('data-dot-mode')) {
      state.dotMode = el.getAttribute('data-dot-mode');
      renderWorkspace();
      return;
    }
    if (el.id === 'btn-dot-random') {
      var dp = DOT_PRESETS[state.dotPreset];
      var rv = Math.floor(Math.random() * (dp.maxAxis - dp.minAxis + 1)) + dp.minAxis;
      state.dotItems.push({ id: nextId++, value: rv, group: 'A', isOutlier: false });
      renderWorkspace();
      return;
    }
    if (el.id === 'btn-dot-clear') {
      state.dotItems = [];
      renderWorkspace();
      return;
    }

    // Stem controls
    if (el.hasAttribute('data-stem-preset')) {
      var spk = el.getAttribute('data-stem-preset');
      state.stemPreset = spk;
      state.stemItemsA = makeItems(STEM_PRESETS[spk].dataA, 'A');
      state.stemItemsB = makeItems(STEM_PRESETS[spk].dataB, 'B');
      state.stemSelectedId = null;
      state.quizRevealed = false;
      renderWorkspace();
      return;
    }
    if (el.hasAttribute('data-stem-compare')) {
      state.stemCompare = el.getAttribute('data-stem-compare') === '1';
      state.stemSelectedId = null;
      renderWorkspace();
      return;
    }
    if (el.hasAttribute('data-stem-del-a')) {
      e.stopPropagation();
      var delA = Number(el.getAttribute('data-stem-del-a'));
      state.stemItemsA = state.stemItemsA.filter(function (i) { return i.id !== delA; });
      if (state.stemSelectedId === delA) state.stemSelectedId = null;
      renderWorkspace();
      return;
    }
    if (el.hasAttribute('data-stem-del-b')) {
      e.stopPropagation();
      var delB = Number(el.getAttribute('data-stem-del-b'));
      state.stemItemsB = state.stemItemsB.filter(function (i) { return i.id !== delB; });
      if (state.stemSelectedId === delB) state.stemSelectedId = null;
      renderWorkspace();
      return;
    }
    if (el.hasAttribute('data-stem-select')) {
      var sid = Number(el.getAttribute('data-stem-select'));
      state.stemSelectedId = state.stemSelectedId === sid ? null : sid;
      renderWorkspace();
      return;
    }

    // Histogram controls
    if (el.hasAttribute('data-hist-preset')) {
      var hpk = el.getAttribute('data-hist-preset');
      state.histPreset = hpk;
      state.histBinWidth = HIST_PRESETS[hpk].binWidth;
      state.histData = HIST_PRESETS[hpk].data.slice();
      state.quizRevealed = false;
      renderWorkspace();
      return;
    }
    if (el.id === 'btn-hist-poly') {
      state.histShowPolygon = !state.histShowPolygon;
      renderWorkspace();
      return;
    }

    // Central Tendency controls
    if (el.hasAttribute('data-central-preset')) {
      var cpk = el.getAttribute('data-central-preset');
      state.centralPreset = cpk;
      state.centralItems = makeItems(CENTRAL_PRESETS[cpk].data, 'A');
      state.centralHasOutlier = false;
      state.quizRevealed = false;
      renderWorkspace();
      return;
    }
    if (el.id === 'btn-toggle-outlier') {
      var cp = CENTRAL_PRESETS[state.centralPreset];
      if (!state.centralHasOutlier) {
        state.centralItems.push({ id: nextId++, value: cp.outlierVal, group: 'A', isOutlier: true });
        state.centralHasOutlier = true;
        showToast('เพิ่มค่าผิดปกติ ' + cp.outlierVal + ' ' + cp.unit + ' — สังเกตเส้น x̄ โดนดึงทันที!');
      } else {
        state.centralItems = state.centralItems.filter(function (i) { return !i.isOutlier; });
        state.centralHasOutlier = false;
        showToast('ลบค่าผิดปกติออกแล้ว');
      }
      renderWorkspace();
      return;
    }
    if (el.id === 'btn-central-reset') {
      var cpR = CENTRAL_PRESETS[state.centralPreset];
      state.centralItems = makeItems(cpR.data, 'A');
      state.centralHasOutlier = false;
      renderWorkspace();
      return;
    }

    // Quiz & Summary buttons
    if (el.id === 'btn-quiz-reveal') {
      state.quizRevealed = !state.quizRevealed;
      renderWorkspace();
      return;
    }
    if (el.id === 'btn-quiz-next') {
      state.quizIndex += 1;
      state.quizRevealed = false;
      renderWorkspace();
      return;
    }
    if (el.id === 'btn-back-explore') {
      state.stage = 'explore';
      renderWorkspace();
    }
  });

  // =========================================================
  // Tab & Stage Navigation Listeners
  // =========================================================
  document.querySelectorAll('.topic-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.tab = btn.getAttribute('data-tab');
      state.quizRevealed = false;
      state.quizIndex = 0;
      renderWorkspace();
    });
  });

  document.querySelectorAll('.stage-pill').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.stage = btn.getAttribute('data-stage');
      renderWorkspace();
    });
  });

  // Topbar Controls
  document.getElementById('btn-font').addEventListener('click', function () {
    state.fontStep = (state.fontStep + 1) % FONT_SCALES.length;
    applyFontScale();
    showToast('ปรับขนาดฟอนต์เป็น ' + FONT_SCALES[state.fontStep].label);
  });

  document.getElementById('btn-theme').addEventListener('click', function () {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });

  document.getElementById('btn-fullscreen').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(function () {
            showToast('เบราว์เซอร์จำกัดโหมดเต็มจอในหน้าต่างนี้');
          });
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    } catch (err) {
      showToast('ไม่สามารถสลับโหมดเต็มจอได้ในหน้าต่างนี้');
    }
  });

  // Keyboard Shortcuts: Space or R to reveal/hide answer in Predict stage
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
      if (state.stage === 'predict') {
        e.preventDefault();
        state.quizRevealed = !state.quizRevealed;
        renderWorkspace();
      }
    }
  });

  // =========================================================
  // Screen Pen Annotation Overlay (Touch & Mouse)
  // =========================================================
  var penCanvas = document.getElementById('pen-canvas');
  var penCtx = penCanvas.getContext('2d');
  var penDock = document.getElementById('pen-dock');
  var penBtn = document.getElementById('btn-pen');
  var penActive = false;
  var penDrawing = false;
  var penColor = '#EF4444';

  function resizePenCanvas() {
    var dpr = window.devicePixelRatio || 1;
    penCanvas.width = Math.floor(window.innerWidth * dpr);
    penCanvas.height = Math.floor(window.innerHeight * dpr);
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setPenMode(on) {
    penActive = on;
    penCanvas.classList.toggle('active', on);
    penDock.classList.toggle('visible', on);
    penBtn.classList.toggle('active', on);
    if (on) showToast('เปิดโหมดปากกาขีดเขียนทับหน้าจอแล้ว');
  }

  penBtn.addEventListener('click', function () {
    setPenMode(!penActive);
  });

  document.getElementById('btn-pen-close').addEventListener('click', function () {
    setPenMode(false);
  });

  document.getElementById('btn-pen-clear').addEventListener('click', function () {
    penCtx.clearRect(0, 0, penCanvas.width, penCanvas.height);
    showToast('ล้างเส้นปากกาทั้งหมดแล้ว');
  });

  document.querySelectorAll('.pen-swatch').forEach(function (sw) {
    sw.addEventListener('click', function () {
      penColor = sw.getAttribute('data-pen-color');
      document.querySelectorAll('.pen-swatch').forEach(function (other) {
        other.classList.toggle('active', other === sw);
      });
    });
  });

  penCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    penDrawing = true;
    penCtx.beginPath();
    penCtx.moveTo(e.clientX, e.clientY);
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    penCtx.strokeStyle = penColor;
    penCtx.globalAlpha = penColor === '#EAB308' ? 0.42 : 0.92;
    penCtx.lineWidth = penColor === '#EAB308' ? 16 : 4;
  });

  penCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !penDrawing) return;
    penCtx.lineTo(e.clientX, e.clientY);
    penCtx.stroke();
  });

  function stopPen() {
    if (!penDrawing) return;
    penDrawing = false;
    penCtx.closePath();
  }

  penCanvas.addEventListener('pointerup', stopPen);
  penCanvas.addEventListener('pointercancel', stopPen);
  window.addEventListener('resize', resizePenCanvas);

  // =========================================================
  // Initial Boot
  // =========================================================
  resizePenCanvas();
  applyTheme();
  applyFontScale();
  renderWorkspace();

  // Re-render once KaTeX script finishes loading (defer)
  window.addEventListener('load', function () {
    renderWorkspace();
  });
})();

window.KruChapterReady = true;
