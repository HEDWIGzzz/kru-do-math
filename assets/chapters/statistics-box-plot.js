(function () {
  'use strict';

  // ---------- Safe Storage Helper ----------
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
      // ignore storage errors in restricted environments
    }
  }

  // ---------- Toast Helper ----------
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2200);
  }

  // ---------- KaTeX Auto-Render Helper ----------
  function renderMath(root) {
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
        // ignore
      }
    }
  }

  // ---------- Math: IPST (สสวท.) Quartile & Box Plot Stats ----------
  function roundNum(val) {
    return Math.round(val * 100) / 100;
  }

  function fmtNum(val) {
    var r = roundNum(val);
    return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/\.?0+$/, '');
  }

  function calcQuartile(sorted, k) {
    var n = sorted.length;
    var pos = (k * (n + 1)) / 4; // 1-indexed position
    var i = Math.floor(pos);
    var f = pos - i;
    var val;
    var detail = '';
    if (f === 0) {
      val = sorted[i - 1];
      detail = 'ตำแหน่ง ' + fmtNum(pos) + ' = x<sub>' + i + '</sub> = <strong>' + fmtNum(val) + '</strong>';
    } else {
      var v1 = sorted[i - 1];
      var v2 = sorted[i];
      val = v1 + f * (v2 - v1);
      detail = 'ตำแหน่ง ' + fmtNum(pos) + ' = ' + fmtNum(v1) + ' + ' + fmtNum(f) + '(' + fmtNum(v2) + ' - ' + fmtNum(v1) + ') = <strong>' + fmtNum(val) + '</strong>';
    }
    return { k: k, pos: pos, val: roundNum(val), i: i, f: f, detail: detail };
  }

  function computeStats(arr) {
    if (!arr || arr.length < 4) return null;
    var sorted = arr.slice().sort(function (a, b) { return a - b; });
    var n = sorted.length;
    var min = sorted[0];
    var max = sorted[n - 1];
    var q1 = calcQuartile(sorted, 1);
    var q2 = calcQuartile(sorted, 2);
    var q3 = calcQuartile(sorted, 3);
    var iqr = roundNum(q3.val - q1.val);
    var range = roundNum(max - min);

    // Skewness check
    var leftTotal = q2.val - min;
    var rightTotal = max - q2.val;
    var skew = 'สมมาตร';
    var skewClass = 'badge-emerald';
    var denom = Math.max(range, 1e-6);
    var diffRatio = (rightTotal - leftTotal) / denom;
    if (diffRatio > 0.14) {
      skew = 'เบ้ขวา (หางขวายาวกว่า)';
      skewClass = 'badge-amber';
    } else if (diffRatio < -0.14) {
      skew = 'เบ้ซ้าย (หางซ้ายยาวกว่า)';
      skewClass = 'badge-rose';
    }

    // Segment lengths
    var segs = [
      { name: 'min–Q₁', len: roundNum(q1.val - min) },
      { name: 'Q₁–Q₂', len: roundNum(q2.val - q1.val) },
      { name: 'Q₂–Q₃', len: roundNum(q3.val - q2.val) },
      { name: 'Q₃–max', len: roundNum(max - q3.val) }
    ];
    var minSeg = segs[0], maxSeg = segs[0];
    segs.forEach(function (s) {
      if (s.len < minSeg.len) minSeg = s;
      if (s.len > maxSeg.len) maxSeg = s;
    });

    return {
      sorted: sorted,
      n: n,
      min: min,
      q1: q1,
      q2: q2,
      q3: q3,
      max: max,
      iqr: iqr,
      range: range,
      skew: skew,
      skewClass: skewClass,
      minSeg: minSeg,
      maxSeg: maxSeg
    };
  }

  function parseNumberList(str) {
    var tokens = str.replace(/,/g, ' ').trim().split(/\s+/);
    var out = [];
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i] === '') continue;
      var num = Number(tokens[i]);
      if (!isNaN(num) && isFinite(num)) {
        out.push(roundNum(num));
      }
    }
    return out;
  }

  // ---------- App State ----------
  var state = {
    dataA: [42, 48, 52, 55, 58, 60, 62, 65, 68, 72, 78],
    dataB: [30, 35, 40, 45, 50, 62, 70, 78, 84, 90, 95],
    labelA: 'ห้อง ม.3/1 (ชุด A)',
    labelB: 'ห้อง ม.3/2 (ชุด B)',
    showB: true,
    showQuarters: true,
    enableDrag: true,
    scaleMin: null,
    scaleMax: null
  };

  var PRESETS = lessonExamples.PRESETS();

  // ---------- SVG Helper ----------
  function svgEl(tag, attrs, text) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // Compute clean axis bounds and step
  function getAxisBounds(statsA, statsB) {
    var lo = statsA.min;
    var hi = statsA.max;
    if (statsB && state.showB) {
      lo = Math.min(lo, statsB.min);
      hi = Math.max(hi, statsB.max);
    }
    if (state.scaleMin !== null && state.scaleMax !== null) {
      lo = Math.min(lo, state.scaleMin);
      hi = Math.max(hi, state.scaleMax);
    }
    var span = hi - lo;
    if (span < 4) span = 10;
    var pad = Math.max(2, Math.ceil(span * 0.08));
    var minTick = Math.floor((lo - pad) / 5) * 5;
    var maxTick = Math.ceil((hi + pad) / 5) * 5;
    if (maxTick <= minTick) maxTick = minTick + 10;
    return { min: minTick, max: maxTick };
  }

  // ---------- Render Explore Stage ----------
  var dragInfo = null; // { dataset: 'A'|'B', index: number, minAxis, maxAxis, xLeft, xRight }

  function renderExplore() {
    var inputA = document.getElementById('input-a');
    var inputB = document.getElementById('input-b');
    var cardB = document.getElementById('card-dataset-b');
    var legendB = document.getElementById('badge-b-legend');
    var grid = document.getElementById('datasets-grid');

    cardB.style.display = state.showB ? 'block' : 'none';
    legendB.style.display = state.showB ? 'inline-flex' : 'none';
    grid.style.gridTemplateColumns = state.showB ? '' : '1fr';

    var statsA = computeStats(state.dataA);
    var statsB = state.showB ? computeStats(state.dataB) : null;

    renderDatasetCard('A', statsA);
    if (state.showB) renderDatasetCard('B', statsB);

    renderMainSvg(statsA, statsB);
  }

  function renderDatasetCard(which, stats) {
    var isA = which === 'A';
    var suffix = isA ? 'a' : 'b';
    var nEl = document.getElementById('n-' + suffix);
    var chipsEl = document.getElementById('chips-' + suffix);
    var statsEl = document.getElementById('stats-' + suffix);
    var interpEl = document.getElementById('interp-' + suffix);
    var calcEl = document.getElementById('calc-' + suffix);

    if (!stats) {
      nEl.textContent = '0';
      chipsEl.innerHTML = '<span style="color:var(--accent-rose);font-size:0.85rem;">กรุณาป้อนตัวเลขอย่างน้อย 4 จำนวน</span>';
      statsEl.innerHTML = '';
      interpEl.innerHTML = '';
      calcEl.innerHTML = '';
      return;
    }

    nEl.textContent = String(stats.n);

    // Chips
    var pos1 = stats.q1.pos;
    var pos2 = stats.q2.pos;
    var pos3 = stats.q3.pos;
    var chipsHtml = '';
    for (var idx = 0; idx < stats.sorted.length; idx++) {
      var oneIdx = idx + 1;
      var cls = 'data-chip';
      if (Math.abs(oneIdx - pos2) < 0.6) cls += ' is-q2';
      else if (Math.abs(oneIdx - pos1) < 0.6) cls += ' is-q1';
      else if (Math.abs(oneIdx - pos3) < 0.6) cls += ' is-q3';
      chipsHtml += '<span class="' + cls + '"><span class="idx">#' + oneIdx + '</span>' + fmtNum(stats.sorted[idx]) + '</span>';
    }
    chipsEl.innerHTML = chipsHtml;

    // 5-number summary + IQR + Range
    statsEl.innerHTML =
      '<div class="stat-box"><div class="lbl">min</div><div class="val">' + fmtNum(stats.min) + '</div></div>' +
      '<div class="stat-box hl-blue"><div class="lbl">Q₁</div><div class="val">' + fmtNum(stats.q1.val) + '</div></div>' +
      '<div class="stat-box hl-amber"><div class="lbl">Q₂ (มัธยฐาน)</div><div class="val">' + fmtNum(stats.q2.val) + '</div></div>' +
      '<div class="stat-box hl-teal"><div class="lbl">Q₃</div><div class="val">' + fmtNum(stats.q3.val) + '</div></div>' +
      '<div class="stat-box"><div class="lbl">max</div><div class="val">' + fmtNum(stats.max) + '</div></div>' +
      '<div class="stat-box"><div class="lbl">IQR</div><div class="val">' + fmtNum(stats.iqr) + '</div></div>' +
      '<div class="stat-box"><div class="lbl">พิสัย</div><div class="val">' + fmtNum(stats.range) + '</div></div>';

    // Interpretation badges
    interpEl.innerHTML =
      '<span class="badge ' + stats.skewClass + '">' + stats.skew + '</span>' +
      '<span class="badge badge-blue">กระจุกตัวสุด: ' + stats.minSeg.name + ' (' + fmtNum(stats.minSeg.len) + ')</span>' +
      '<span class="badge badge-teal">กระจายตัวสุด: ' + stats.maxSeg.name + ' (' + fmtNum(stats.maxSeg.len) + ')</span>';

    // Step-by-step calculation
    calcEl.innerHTML =
      '<div style="font-weight:700;margin-bottom:4px;">ขั้นตอนหาตำแหน่ง $Q_k = \\frac{k(N+1)}{4}$ (เมื่อ $N = ' + stats.n + '$)</div>' +
      '<div>• $Q_1$: ' + stats.q1.detail + '</div>' +
      '<div>• $Q_2$: ' + stats.q2.detail + '</div>' +
      '<div>• $Q_3$: ' + stats.q3.detail + '</div>' +
      '<div>• $IQR = Q_3 - Q_1 = ' + fmtNum(stats.q3.val) + ' - ' + fmtNum(stats.q1.val) + ' = $ <strong>' + fmtNum(stats.iqr) + '</strong></div>';

    renderMath(calcEl);
  }

  function renderMainSvg(statsA, statsB) {
    var svg = document.getElementById('boxplot-svg');
    svg.innerHTML = '';
    if (!statsA) return;

    var width = 960;
    var height = state.showB ? 400 : 250;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);

    var xLeft = 80;
    var xRight = 910;
    var bounds = getAxisBounds(statsA, statsB);
    var minA = bounds.min;
    var maxA = bounds.max;
    if (!dragInfo) {
      state.scaleMin = minA;
      state.scaleMax = maxA;
    } else {
      minA = state.scaleMin;
      maxA = state.scaleMax;
    }

    function mapX(v) {
      return xLeft + ((v - minA) / (maxA - minA)) * (xRight - xLeft);
    }

    // Grid & Number Line
    var axisY = height - 42;
    var tickCount = 10;
    var rawStep = (maxA - minA) / tickCount;
    var niceSteps = [1, 2, 5, 10, 20, 25, 50, 100];
    var step = niceSteps[niceSteps.length - 1];
    for (var s = 0; s < niceSteps.length; s++) {
      if (niceSteps[s] >= rawStep) { step = niceSteps[s]; break; }
    }
    var firstTick = Math.ceil(minA / step) * step;

    for (var t = firstTick; t <= maxA + 0.0001; t += step) {
      var tx = mapX(t);
      svg.appendChild(svgEl('line', {
        x1: tx, y1: 18, x2: tx, y2: axisY,
        stroke: 'var(--border)', 'stroke-width': 1, 'stroke-dasharray': '4 4'
      }));
      svg.appendChild(svgEl('line', {
        x1: tx, y1: axisY - 5, x2: tx, y2: axisY + 6,
        stroke: 'var(--text-muted)', 'stroke-width': 2
      }));
      svg.appendChild(svgEl('text', {
        x: tx, y: axisY + 23,
        'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600, fill: 'var(--text-muted)'
      }, fmtNum(t)));
    }

    svg.appendChild(svgEl('line', {
      x1: xLeft - 15, y1: axisY, x2: xRight + 15, y2: axisY,
      stroke: 'var(--text)', 'stroke-width': 2.2
    }));

    // Draw Box Plot Function
    function drawBoxRow(which, stats, centerY, colorMain, colorFill, labelText) {
      if (!stats) return;
      var xMin = mapX(stats.min);
      var xQ1 = mapX(stats.q1.val);
      var xQ2 = mapX(stats.q2.val);
      var xQ3 = mapX(stats.q3.val);
      var xMax = mapX(stats.max);

      // Row label
      svg.appendChild(svgEl('text', {
        x: 16, y: centerY + 5,
        'font-size': 13, 'font-weight': 700, fill: colorMain
      }, labelText.length > 14 ? labelText.slice(0, 13) + '…' : labelText));

      // 25% Bands
      if (state.showQuarters) {
        var bands = [
          { x1: xMin, x2: xQ1, bg: 'rgba(37, 99, 235, 0.10)', tc: colorMain },
          { x1: xQ1, x2: xQ2, bg: 'rgba(13, 148, 136, 0.12)', tc: 'var(--secondary)' },
          { x1: xQ2, x2: xQ3, bg: 'rgba(217, 119, 6, 0.12)', tc: 'var(--accent-amber)' },
          { x1: xQ3, x2: xMax, bg: 'rgba(225, 29, 72, 0.10)', tc: 'var(--accent-rose)' }
        ];
        bands.forEach(function (b) {
          var w = Math.max(0, b.x2 - b.x1);
          if (w > 2) {
            svg.appendChild(svgEl('rect', {
              x: b.x1, y: centerY - 46, width: w, height: 92, rx: 5,
              fill: b.bg, stroke: 'var(--border)', 'stroke-dasharray': '3 3'
            }));
            if (w >= 34) {
              svg.appendChild(svgEl('text', {
                x: b.x1 + w / 2, y: centerY - 30,
                'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: b.tc
              }, '25%'));
            }
          }
        });
      }

      // Whiskers
      svg.appendChild(svgEl('line', {
        x1: xMin, y1: centerY, x2: xQ1, y2: centerY,
        stroke: colorMain, 'stroke-width': 3
      }));
      svg.appendChild(svgEl('line', {
        x1: xMin, y1: centerY - 12, x2: xMin, y2: centerY + 12,
        stroke: colorMain, 'stroke-width': 3
      }));
      svg.appendChild(svgEl('line', {
        x1: xQ3, y1: centerY, x2: xMax, y2: centerY,
        stroke: colorMain, 'stroke-width': 3
      }));
      svg.appendChild(svgEl('line', {
        x1: xMax, y1: centerY - 12, x2: xMax, y2: centerY + 12,
        stroke: colorMain, 'stroke-width': 3
      }));

      // Box Q1 -> Q3
      svg.appendChild(svgEl('rect', {
        x: xQ1, y: centerY - 22, width: Math.max(2, xQ3 - xQ1), height: 44, rx: 4,
        fill: colorFill, stroke: colorMain, 'stroke-width': 3
      }));

      // Median Q2 line
      svg.appendChild(svgEl('line', {
        x1: xQ2, y1: centerY - 22, x2: xQ2, y2: centerY + 22,
        stroke: 'var(--accent-amber)', 'stroke-width': 4
      }));

      // Value labels above key points
      var pts = [
        { x: xMin, lbl: fmtNum(stats.min), dy: 34, c: 'var(--text-muted)' },
        { x: xQ1, lbl: 'Q₁:' + fmtNum(stats.q1.val), dy: -28, c: colorMain },
        { x: xQ2, lbl: 'Q₂:' + fmtNum(stats.q2.val), dy: 38, c: 'var(--accent-amber)' },
        { x: xQ3, lbl: 'Q₃:' + fmtNum(stats.q3.val), dy: -28, c: colorMain },
        { x: xMax, lbl: fmtNum(stats.max), dy: 34, c: 'var(--text-muted)' }
      ];
      pts.forEach(function (p) {
        svg.appendChild(svgEl('text', {
          x: p.x, y: centerY + p.dy,
          'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: p.c
        }, p.lbl));
      });

      // Draggable / interactive data points track
      var rawArr = which === 'A' ? state.dataA : state.dataB;
      var dotY = centerY + 58;
      // Subtle track line
      svg.appendChild(svgEl('line', {
        x1: xLeft, y1: dotY, x2: xRight, y2: dotY,
        stroke: 'var(--border)', 'stroke-width': 1
      }));

      rawArr.forEach(function (val, idx) {
        var cx = mapX(val);
        var dot = svgEl('circle', {
          cx: cx, cy: dotY, r: 6.5,
          fill: colorMain, stroke: '#FFFFFF', 'stroke-width': 2,
          class: state.enableDrag ? 'draggable-dot' : ''
        });
        var title = svgEl('title', {}, 'จุดที่ ' + (idx + 1) + ': ' + fmtNum(val) + (state.enableDrag ? ' (ลากเพื่อปรับค่า)' : ''));
        dot.appendChild(title);

        if (state.enableDrag) {
          dot.addEventListener('pointerdown', function (ev) {
            ev.preventDefault();
            dot.classList.add('dragging');
            dot.setPointerCapture(ev.pointerId);
            dragInfo = {
              dataset: which,
              index: idx,
              minAxis: minA,
              maxAxis: maxA,
              xLeft: xLeft,
              xRight: xRight,
              pointerId: ev.pointerId
            };
          });

          dot.addEventListener('pointermove', function (ev) {
            if (!dragInfo || dragInfo.dataset !== which || dragInfo.index !== idx) return;
            var rect = svg.getBoundingClientRect();
            var svgX = ((ev.clientX - rect.left) / rect.width) * width;
            var clampedX = Math.max(dragInfo.xLeft, Math.min(dragInfo.xRight, svgX));
            var newVal = dragInfo.minAxis + ((clampedX - dragInfo.xLeft) / (dragInfo.xRight - dragInfo.xLeft)) * (dragInfo.maxAxis - dragInfo.minAxis);
            newVal = Math.round(newVal);
            if (which === 'A') {
              state.dataA[idx] = newVal;
              document.getElementById('input-a').value = state.dataA.join(', ');
            } else {
              state.dataB[idx] = newVal;
              document.getElementById('input-b').value = state.dataB.join(', ');
            }
            renderExplore();
          });

          dot.addEventListener('pointerup', function () {
            if (dragInfo) {
              dragInfo = null;
              renderExplore();
            }
          });
        }

        svg.appendChild(dot);
      });
    }

    drawBoxRow('A', statsA, 82, 'var(--primary)', 'rgba(37, 99, 235, 0.22)', state.labelA);
    if (state.showB && statsB) {
      drawBoxRow('B', statsB, 235, 'var(--secondary)', 'rgba(13, 148, 136, 0.22)', state.labelB);
    }
  }

  // ---------- Explore Event Listeners ----------
  document.getElementById('input-a').addEventListener('input', function (e) {
    var parsed = parseNumberList(e.target.value);
    if (parsed.length >= 4) {
      state.dataA = parsed;
      state.scaleMin = null;
      state.scaleMax = null;
    } else {
      state.dataA = parsed;
    }
    renderExplore();
  });

  document.getElementById('input-b').addEventListener('input', function (e) {
    var parsed = parseNumberList(e.target.value);
    if (parsed.length >= 4) {
      state.dataB = parsed;
      state.scaleMin = null;
      state.scaleMax = null;
    } else {
      state.dataB = parsed;
    }
    renderExplore();
  });

  document.getElementById('label-a').addEventListener('input', function (e) {
    state.labelA = e.target.value || 'ชุดข้อมูล A';
    renderExplore();
  });

  document.getElementById('label-b').addEventListener('input', function (e) {
    state.labelB = e.target.value || 'ชุดข้อมูล B';
    renderExplore();
  });

  document.getElementById('toggle-quarters').addEventListener('change', function (e) {
    state.showQuarters = e.target.checked;
    renderExplore();
  });

  document.getElementById('toggle-drag').addEventListener('change', function (e) {
    state.enableDrag = e.target.checked;
    renderExplore();
  });

  document.getElementById('toggle-dataset-b').addEventListener('change', function (e) {
    state.showB = e.target.checked;
    state.scaleMin = null;
    state.scaleMax = null;
    renderExplore();
  });

  document.getElementById('btn-reset-scale').addEventListener('click', function () {
    state.scaleMin = null;
    state.scaleMax = null;
    renderExplore();
    showToast('ปรับสเกลเส้นจำนวนให้พอดีกับข้อมูลแล้ว');
  });

  document.getElementById('btn-sort-a').addEventListener('click', function () {
    state.dataA.sort(function (a, b) { return a - b; });
    document.getElementById('input-a').value = state.dataA.join(', ');
    renderExplore();
  });

  document.getElementById('btn-sort-b').addEventListener('click', function () {
    state.dataB.sort(function (a, b) { return a - b; });
    document.getElementById('input-b').value = state.dataB.join(', ');
    renderExplore();
  });

  function generateRandomSet() {
    var len = 9 + Math.floor(Math.random() * 5); // 9..13
    var base = 25 + Math.floor(Math.random() * 25);
    var arr = [];
    for (var i = 0; i < len; i++) {
      arr.push(base + Math.floor(Math.random() * 55));
    }
    arr.sort(function (a, b) { return a - b; });
    return arr;
  }

  document.getElementById('btn-random-a').addEventListener('click', function () {
    state.dataA = generateRandomSet();
    state.scaleMin = null;
    state.scaleMax = null;
    document.getElementById('input-a').value = state.dataA.join(', ');
    renderExplore();
  });

  document.getElementById('btn-random-b').addEventListener('click', function () {
    state.dataB = generateRandomSet();
    state.scaleMin = null;
    state.scaleMax = null;
    document.getElementById('input-b').value = state.dataB.join(', ');
    renderExplore();
  });

  document.getElementById('preset-buttons').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-preset]');
    if (!btn) return;
    var key = btn.getAttribute('data-preset');
    var p = PRESETS[key];
    if (!p) return;

    document.querySelectorAll('#preset-buttons .pill').forEach(function (el) {
      el.classList.toggle('active', el === btn);
    });

    state.dataA = p.a.slice();
    state.dataB = p.b.slice();
    state.labelA = p.la;
    state.labelB = p.lb;
    state.showB = p.showB;
    state.scaleMin = null;
    state.scaleMax = null;

    document.getElementById('input-a').value = state.dataA.join(', ');
    document.getElementById('input-b').value = state.dataB.join(', ');
    document.getElementById('label-a').value = state.labelA;
    document.getElementById('label-b').value = state.labelB;
    document.getElementById('toggle-dataset-b').checked = state.showB;

    renderExplore();
  });

  // ==================== MODE 2: CLASSROOM QUIZ ====================
  var quizState = lessonExamples.quizState();

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildQuartileQuestion() {
    var nList = [7, 8, 9, 10, 11];
    var n = nList[Math.floor(Math.random() * nList.length)];
    var start = 10 + Math.floor(Math.random() * 15);
    var arr = [];
    for (var i = 0; i < n; i++) {
      arr.push(start + Math.floor(Math.random() * 35));
    }
    var unsorted = shuffleArray(arr);
    var stats = computeStats(unsorted);
    var askK = [1, 2, 3][Math.floor(Math.random() * 3)];
    var qObj = askK === 1 ? stats.q1 : (askK === 2 ? stats.q2 : stats.q3);
    var ans = qObj.val;

    // Plausible distractors
    var distractors = [];
    var cands = [
      roundNum(ans + 2), roundNum(ans - 2), roundNum(ans + 4),
      stats.q1.val, stats.q2.val, stats.q3.val,
      roundNum((stats.min + stats.max) / 2)
    ];
    cands.forEach(function (c) {
      if (Math.abs(c - ans) > 0.01 && distractors.indexOf(c) === -1 && distractors.length < 3) {
        distractors.push(c);
      }
    });
    while (distractors.length < 3) {
      distractors.push(roundNum(ans + distractors.length + 3));
    }

    var options = shuffleArray([ans].concat(distractors)).map(function (v) {
      return { text: fmtNum(v), isCorrect: Math.abs(v - ans) < 0.001 };
    });

    var qLabel = '$Q_' + askK + '$';
    return {
      category: 'หาค่าควอร์ไทล์จากข้อมูลดิบ',
      prompt: 'กำหนดชุดข้อมูล: ' + unsorted.join(', ') + ' &nbsp; จงหาค่า ' + qLabel + ' ของข้อมูลชุดนี้',
      svgData: null,
      options: options,
      explanation:
        '1. เรียงข้อมูลจากน้อยไปมาก ($N = ' + n + '$): <strong>' + stats.sorted.join(', ') + '</strong><br/>' +
        '2. หาตำแหน่ง $Q_' + askK + ' = \\frac{' + askK + '(' + n + '+1)}{4} = ' + fmtNum(qObj.pos) + '$<br/>' +
        '3. ' + qObj.detail
    };
  }

  function buildCompareQuestion() {
    var scenarios = [
      function () {
        var a = [40, 48, 52, 56, 60, 65, 70, 74, 78, 82, 86];
        var b = [32, 38, 44, 50, 56, 60, 64, 68, 72, 76, 80];
        var sA = computeStats(a), sB = computeStats(b);
        var threshold = 60;
        return {
          category: 'เปรียบเทียบแผนภาพกล่อง (25% / 50% / 75%)',
          prompt: 'จากแผนภาพกล่องแสดงคะแนนสอบของห้อง A และห้อง B ถ้านักเรียนที่สอบผ่านต้องได้ 60 คะแนนขึ้นไป ข้อใดกล่าวถูกต้อง?',
          svgData: { a: sA, b: sB, la: 'ห้อง A', lb: 'ห้อง B' },
          options: [
            { text: 'ห้อง A มีสัดส่วนนักเรียนสอบผ่าน 75% ส่วนห้อง B มี 50%', isCorrect: true },
            { text: 'ห้อง A มีสัดส่วนนักเรียนสอบผ่าน 50% ส่วนห้อง B มี 75%', isCorrect: false },
            { text: 'ทั้งสองห้องมีสัดส่วนนักเรียนสอบผ่าน 50% เท่ากัน', isCorrect: false },
            { text: 'ห้อง A มีสัดส่วนนักเรียนสอบผ่าน 25% ส่วนห้อง B มี 50%', isCorrect: false }
          ],
          explanation:
            '• ห้อง A มี $Q_1 = 52$ และ $Q_2 = 65$... รอสักครู่! สำหรับชุดนี้ในภาพ $Q_1 = ' + fmtNum(sA.q1.val) + '$ (ไม่ถึง 60? ถ้า $Q_1 = 52$ แปลว่า $Q_1 < 60 < Q_2$) — ที่จริง $60$ อยู่ที่ตำแหน่งใกล้ $Q_1$ หรือ $Q_2$?'
        };
      }
    ];

    // Build clean, mathematically exact comparison questions
    var variant = Math.floor(Math.random() * 3);
    if (variant === 0) {
      // 75% vs 50% above threshold
      var sA = computeStats([45, 55, 60, 64, 68, 72, 76, 80, 84, 88, 92]); // Q1=60, Q2=72, Q3=84
      var sB = computeStats([30, 38, 44, 50, 54, 60, 66, 70, 76, 82, 88]); // Q1=44, Q2=60, Q3=76
      return {
        category: 'เปรียบเทียบแผนภาพกล่อง (25% / 50% / 75%)',
        prompt: 'จากแผนภาพกล่องคะแนนสอบของห้อง A และห้อง B (เต็ม 100 คะแนน) นักเรียนที่ได้คะแนน<strong>ตั้งแต่ 60 คะแนนขึ้นไป</strong> คิดเป็นร้อยละเท่าใดในแต่ละห้อง?',
        svgData: { a: sA, b: sB, la: 'ห้อง A', lb: 'ห้อง B' },
        options: [
          { text: 'ห้อง A ร้อยละ 75 และ ห้อง B ร้อยละ 50', isCorrect: true },
          { text: 'ห้อง A ร้อยละ 50 และ ห้อง B ร้อยละ 75', isCorrect: false },
          { text: 'ห้อง A ร้อยละ 75 และ ห้อง B ร้อยละ 25', isCorrect: false },
          { text: 'ทั้งสองห้องร้อยละ 50 เท่ากัน', isCorrect: false }
        ],
        explanation:
          '• <strong>ห้อง A:</strong> $Q_1 = 60$ ดังนั้นช่วงตั้งแต่ $Q_1$ ถึง $\\max$ ($60$ ถึง $92$) คิดเป็น $25\\% + 25\\% + 25\\% = \\mathbf{75\\%}$<br/>' +
          '• <strong>ห้อง B:</strong> $Q_2 = 60$ ดังนั้นช่วงตั้งแต่ $Q_2$ ถึง $\\max$ ($60$ ถึง $88$) คิดเป็น $25\\% + 25\\% = \\mathbf{50\\%}$'
      };
    } else if (variant === 1) {
      // Compare IQR
      var sA = computeStats([35, 42, 48, 52, 55, 58, 60, 64, 68, 74, 85]); // Q1=48, Q3=68 -> IQR=20
      var sB = computeStats([20, 25, 30, 36, 45, 58, 70, 78, 84, 90, 95]); // Q1=30, Q3=84 -> IQR=54
      return {
        category: 'เปรียบเทียบการกระจาย (IQR)',
        prompt: 'จากแผนภาพกล่อง ห้องใดมี<strong>พิสัยควอร์ไทล์ ($IQR$)</strong> มากกว่า และมีค่าเท่าใด?',
        svgData: { a: sA, b: sB, la: 'ห้อง A', lb: 'ห้อง B' },
        options: [
          { text: 'ห้อง B มากกว่า โดยมี $IQR = 54$', isCorrect: true },
          { text: 'ห้อง A มากกว่า โดยมี $IQR = 20$', isCorrect: false },
          { text: 'ห้อง B มากกว่า โดยมี $IQR = 75$', isCorrect: false },
          { text: 'ห้อง A มากกว่า โดยมี $IQR = 50$', isCorrect: false }
        ],
        explanation:
          '• $IQR = Q_3 - Q_1$ (ความยาวของกล่องช่วงกลาง 50%)<br/>' +
          '• <strong>ห้อง A:</strong> $IQR = 68 - 48 = 20$<br/>' +
          '• <strong>ห้อง B:</strong> $IQR = 84 - 30 = \\mathbf{54}$ (กระจายตัวมากกว่าห้อง A)'
      };
    } else {
      // 25% concentration
      var sA = computeStats([40, 44, 48, 50, 52, 54, 56, 62, 72, 82, 92]); // Q1=48, Q2=54, Q3=72
      var sB = computeStats([25, 35, 45, 55, 62, 68, 72, 74, 76, 78, 80]); // Q1=45, Q2=68, Q3=76
      return {
        category: 'อ่านค่าและเปรียบเทียบสัดส่วน 25%',
        prompt: 'จากแผนภาพกล่องของห้อง A ช่วงคะแนนใดที่ข้อมูลมีการ<strong>กระจุกตัวหนาแน่นมากที่สุด</strong>?',
        svgData: { a: sA, b: sB, la: 'ห้อง A', lb: 'ห้อง B' },
        options: [
          { text: 'ช่วง $Q_1$ ถึง $Q_2$ (48 ถึง 54 คะแนน)', isCorrect: true },
          { text: 'ช่วง $Q_2$ ถึง $Q_3$ (54 ถึง 72 คะแนน)', isCorrect: false },
          { text: 'ช่วง $Q_3$ ถึง $\\max$ (72 ถึง 92 คะแนน)', isCorrect: false },
          { text: 'ช่วง $\\min$ ถึง $Q_1$ (40 ถึง 48 คะแนน)', isCorrect: false }
        ],
        explanation:
          'แต่ละช่วงมีข้อมูล 25% เท่ากัน ช่วงที่<strong>แคบที่สุด</strong>จึงมีข้อมูลหนาแน่นที่สุด:<br/>' +
          '• $\\min$–$Q_1 = 48 - 40 = 8$<br/>' +
          '• <strong>$Q_1$–$Q_2 = 54 - 48 = 6$ (แคบที่สุด!)</strong><br/>' +
          '• $Q_2$–$Q_3 = 72 - 54 = 18$ และ $Q_3$–$\\max = 92 - 72 = 20$'
      };
    }
  }

  function buildSkewQuestion() {
    var variant = Math.floor(Math.random() * 3);
    if (variant === 0) {
      var sA = computeStats([10, 14, 16, 18, 20, 24, 34, 48, 65, 82, 95]);
      return {
        category: 'การแปลผลลักษณะการเบ้',
        prompt: 'จากแผนภาพกล่องด้านล่าง ข้อมูลชุดนี้มีลักษณะการกระจายตัวแบบใด?',
        svgData: { a: sA, b: null, la: 'ชุดข้อมูล', lb: '' },
        options: [
          { text: 'เบ้ขวา (ข้อมูลส่วนใหญ่ค่อนไปทางค่าน้อย หางลากไปทางขวา)', isCorrect: true },
          { text: 'เบ้ซ้าย (ข้อมูลส่วนใหญ่ค่อนไปทางค่ามาก หางลากไปทางซ้าย)', isCorrect: false },
          { text: 'สมมาตร (กระจายตัวเท่ากันทั้งซ้ายและขวา)', isCorrect: false },
          { text: 'ข้อมูลมีค่าเท่ากันทุกตัว', isCorrect: false }
        ],
        explanation:
          'สังเกตว่าช่วงด้านขวาตั้งแต่ $Q_2$ ถึง $\\max$ (' + fmtNum(sA.q2.val) + ' ถึง ' + fmtNum(sA.max) + ') ยาวกว่าช่วงด้านซ้ายอย่างชัดเจน แสดงว่าข้อมูลมีลักษณะ<strong>เบ้ขวา</strong>'
      };
    } else if (variant === 1) {
      var sA = computeStats([10, 22, 38, 55, 70, 78, 82, 85, 87, 89, 90]);
      return {
        category: 'การแปลผลลักษณะการเบ้',
        prompt: 'จากแผนภาพกล่องด้านล่าง ข้อมูลชุดนี้มีลักษณะการกระจายตัวแบบใด?',
        svgData: { a: sA, b: null, la: 'ชุดข้อมูล', lb: '' },
        options: [
          { text: 'เบ้ซ้าย (หางด้านซ้ายยาวกว่าด้านขวา ข้อมูลกระจุกทางค่ามาก)', isCorrect: true },
          { text: 'เบ้ขวา (หางด้านขวายาวกว่าด้านซ้าย)', isCorrect: false },
          { text: 'สมมาตร (ซ้ายและขวาเท่ากัน)', isCorrect: false },
          { text: 'ไม่สามารถบอกได้จากแผนภาพกล่อง', isCorrect: false }
        ],
        explanation:
          'สังเกตว่าช่วงด้านซ้ายตั้งแต่ $\\min$ ถึง $Q_2$ (' + fmtNum(sA.min) + ' ถึง ' + fmtNum(sA.q2.val) + ') ยาวกว่าช่วงด้านขวามาก แสดงว่าข้อมูลมีลักษณะ<strong>เบ้ซ้าย</strong>'
      };
    } else {
      var sA = computeStats([20, 30, 36, 42, 46, 50, 54, 58, 64, 70, 80]);
      return {
        category: 'การแปลผลลักษณะการเบ้',
        prompt: 'จากแผนภาพกล่องด้านล่าง ข้อใดสรุปลักษณะการกระจายตัวได้ถูกต้องที่สุด?',
        svgData: { a: sA, b: null, la: 'ชุดข้อมูล', lb: '' },
        options: [
          { text: 'สมมาตร ($Q_2$ อยู่กึ่งกลาง หนวดซ้ายและขวายาวเท่ากัน)', isCorrect: true },
          { text: 'เบ้ขวาอย่างรุนแรง', isCorrect: false },
          { text: 'เบ้ซ้ายอย่างรุนแรง', isCorrect: false },
          { text: 'ช่วง $Q_1$ ถึง $Q_2$ มีข้อมูลมากกว่าช่วง $Q_2$ ถึง $Q_3$', isCorrect: false }
        ],
        explanation:
          'ทั้งความยาวครึ่งกล่องซ้าย–ขวา ($Q_2 - Q_1 = 50 - 36 = 14$, $Q_3 - Q_2 = 64 - 50 = 14$) และหนวดซ้าย–ขวา ($36 - 20 = 16$, $80 - 64 = 16$) เท่ากัน จึงเป็นข้อมูลแบบ<strong>สมมาตร</strong>'
      };
    }
  }

  function renderQuizSvg(svgData) {
    var wrap = document.getElementById('quiz-visual-wrap');
    var svg = document.getElementById('quiz-svg');
    if (!svgData) {
      wrap.style.display = 'none';
      svg.innerHTML = '';
      return;
    }
    wrap.style.display = 'block';
    svg.innerHTML = '';

    var width = 860;
    var height = svgData.b ? 270 : 170;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);

    var xLeft = 80, xRight = 820;
    var lo = svgData.a.min, hi = svgData.a.max;
    if (svgData.b) {
      lo = Math.min(lo, svgData.b.min);
      hi = Math.max(hi, svgData.b.max);
    }
    var minTick = Math.floor((lo - 5) / 10) * 10;
    var maxTick = Math.ceil((hi + 5) / 10) * 10;

    function mapX(v) {
      return xLeft + ((v - minTick) / (maxTick - minTick)) * (xRight - xLeft);
    }

    var axisY = height - 34;
    for (var t = minTick; t <= maxTick; t += 10) {
      var tx = mapX(t);
      svg.appendChild(svgEl('line', { x1: tx, y1: 14, x2: tx, y2: axisY, stroke: 'var(--border)', 'stroke-dasharray': '4 4' }));
      svg.appendChild(svgEl('line', { x1: tx, y1: axisY - 4, x2: tx, y2: axisY + 5, stroke: 'var(--text-muted)', 'stroke-width': 2 }));
      svg.appendChild(svgEl('text', { x: tx, y: axisY + 20, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: 'var(--text-muted)' }, String(t)));
    }
    svg.appendChild(svgEl('line', { x1: xLeft - 10, y1: axisY, x2: xRight + 10, y2: axisY, stroke: 'var(--text)', 'stroke-width': 2 }));

    function drawMiniBox(st, cy, color, fill, lbl) {
      var xm = mapX(st.min), x1 = mapX(st.q1.val), x2 = mapX(st.q2.val), x3 = mapX(st.q3.val), xM = mapX(st.max);
      svg.appendChild(svgEl('text', { x: 14, y: cy + 5, 'font-size': 13, 'font-weight': 700, fill: color }, lbl));
      svg.appendChild(svgEl('line', { x1: xm, y1: cy, x2: x1, y2: cy, stroke: color, 'stroke-width': 3 }));
      svg.appendChild(svgEl('line', { x1: xm, y1: cy - 10, x2: xm, y2: cy + 10, stroke: color, 'stroke-width': 3 }));
      svg.appendChild(svgEl('line', { x1: x3, y1: cy, x2: xM, y2: cy, stroke: color, 'stroke-width': 3 }));
      svg.appendChild(svgEl('line', { x1: xM, y1: cy - 10, x2: xM, y2: cy + 10, stroke: color, 'stroke-width': 3 }));
      svg.appendChild(svgEl('rect', { x: x1, y: cy - 18, width: Math.max(2, x3 - x1), height: 36, rx: 4, fill: fill, stroke: color, 'stroke-width': 3 }));
      svg.appendChild(svgEl('line', { x1: x2, y1: cy - 18, x2: x2, y2: cy + 18, stroke: 'var(--accent-amber)', 'stroke-width': 3.5 }));

      [
        { x: xm, t: fmtNum(st.min), dy: 30 },
        { x: x1, t: fmtNum(st.q1.val), dy: -24 },
        { x: x2, t: fmtNum(st.q2.val), dy: 32 },
        { x: x3, t: fmtNum(st.q3.val), dy: -24 },
        { x: xM, t: fmtNum(st.max), dy: 30 }
      ].forEach(function (p) {
        svg.appendChild(svgEl('text', { x: p.x, y: cy + p.dy, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: 'var(--text)' }, p.t));
      });
    }

    drawMiniBox(svgData.a, 66, 'var(--primary)', 'rgba(37, 99, 235, 0.22)', svgData.la);
    if (svgData.b) {
      drawMiniBox(svgData.b, 166, 'var(--secondary)', 'rgba(13, 148, 136, 0.22)', svgData.lb);
    }
  }

  function loadNewQuestion() {
    var type = quizState.filter;
    if (type === 'all') {
      var types = ['quartile', 'compare', 'skew'];
      type = types[Math.floor(Math.random() * types.length)];
    }
    var q;
    if (type === 'quartile') q = buildQuartileQuestion();
    else if (type === 'compare') q = buildCompareQuestion();
    else q = buildSkewQuestion();

    quizState.current = q;
    quizState.selectedIdx = null;
    quizState.revealed = false;
    quizState.countedThisQ = false;

    document.getElementById('quiz-category-tag').textContent = 'หมวด: ' + q.category;
    document.getElementById('quiz-prompt').innerHTML = q.prompt;
    document.getElementById('quiz-explanation').innerHTML = q.explanation;
    document.getElementById('quiz-answer-panel').classList.remove('visible');

    renderQuizSvg(q.svgData);
    renderQuizOptions();
    renderMath(document.getElementById('tab-quiz'));
  }

  function renderQuizOptions() {
    var wrap = document.getElementById('quiz-options');
    wrap.innerHTML = '';
    var letters = ['ก', 'ข', 'ค', 'ง'];
    quizState.current.options.forEach(function (opt, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option';
      if (quizState.selectedIdx === idx) btn.classList.add('selected');
      if (quizState.revealed) {
        if (opt.isCorrect) btn.classList.add('correct');
        else if (quizState.selectedIdx === idx) btn.classList.add('wrong');
      }
      btn.innerHTML = '<span class="option-key">' + letters[idx] + '</span><span>' + opt.text + '</span>';
      btn.addEventListener('click', function () {
        quizState.selectedIdx = idx;
        if (!quizState.revealed) {
          toggleRevealAnswer(true);
        } else {
          renderQuizOptions();
        }
      });
      wrap.appendChild(btn);
    });
    renderMath(wrap);
  }

  function toggleRevealAnswer(forceShow) {
    if (!quizState.current) return;
    quizState.revealed = typeof forceShow === 'boolean' ? forceShow : !quizState.revealed;
    var panel = document.getElementById('quiz-answer-panel');
    if (quizState.revealed) {
      panel.classList.add('visible');
      if (!quizState.countedThisQ && quizState.selectedIdx !== null) {
        quizState.totalAnswered += 1;
        if (quizState.current.options[quizState.selectedIdx].isCorrect) {
          quizState.correctCount += 1;
        }
        quizState.countedThisQ = true;
        document.getElementById('quiz-score-badge').textContent =
          'คะแนน: ' + quizState.correctCount + ' / ' + quizState.totalAnswered;
      }
    } else {
      panel.classList.remove('visible');
    }
    renderQuizOptions();
  }

  document.getElementById('btn-new-question').addEventListener('click', loadNewQuestion);
  document.getElementById('btn-toggle-answer').addEventListener('click', function () {
    toggleRevealAnswer();
  });

  document.getElementById('quiz-type-pills').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-qtype]');
    if (!btn) return;
    quizState.filter = btn.getAttribute('data-qtype');
    document.querySelectorAll('#quiz-type-pills .pill').forEach(function (el) {
      el.classList.toggle('active', el === btn);
    });
    loadNewQuestion();
  });

  // Keyboard Shortcuts: Space (Reveal/Hide) & R (New Question)
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    var quizActive = document.getElementById('tab-quiz').classList.contains('active');
    if (!quizActive) return;

    if (e.code === 'Space') {
      e.preventDefault();
      toggleRevealAnswer();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      loadNewQuestion();
    }
  });

  // ==================== TOPBAR: TABS, THEME, FONT, FULLSCREEN, PEN ====================
  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-tab');
      document.querySelectorAll('.tab-btn').forEach(function (b) {
        var act = b === btn;
        b.classList.toggle('active', act);
        b.setAttribute('aria-selected', act ? 'true' : 'false');
      });
      document.querySelectorAll('.tab-panel').forEach(function (p) {
        p.classList.toggle('active', p.id === 'tab-' + target);
      });
      if (target === 'quiz' && !quizState.current) {
        loadNewQuestion();
      }
      renderMath(document.getElementById('tab-' + target));
    });
  });

  // Theme Toggle (Light default)
  var savedTheme = safeGet('kru-do-math:theme', 'light');
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('btn-theme');
    btn.textContent = t === 'dark' ? '☀️ สว่าง' : '🌙 มืด';
    safeSet('kru-do-math:theme', t);
  }
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

  document.getElementById('btn-theme').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  // Font Size Cycle (A+)
  var fontModes = ['normal', 'large', 'xlarge'];
  var fontIdx = 0;
  document.getElementById('btn-font').addEventListener('click', function () {
    fontIdx = (fontIdx + 1) % fontModes.length;
    var mode = fontModes[fontIdx];
    document.documentElement.setAttribute('data-font', mode);
    var lbls = { normal: 'A+', large: 'A++', xlarge: 'A+++' };
    this.textContent = lbls[mode];
  });

  // Fullscreen
  document.getElementById('btn-fullscreen').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(function () {
          showToast('เบราว์เซอร์ไม่รองรับโหมดเต็มจอในหน้าต่างนี้');
        });
      } else {
        document.exitFullscreen().catch(function () {});
      }
    } catch (err) {
      showToast('ไม่สามารถสลับโหมดเต็มจอได้');
    }
  });

  // Screen Annotation Pen (touch-action: none)
  var penCanvas = document.getElementById('pen-canvas');
  var penCtx = penCanvas.getContext('2d');
  var penPalette = document.getElementById('pen-palette');
  var btnPen = document.getElementById('btn-pen');
  var penState = { active: false, drawing: false, color: '#EF4444', lastX: 0, lastY: 0 };

  function resizePenCanvas() {
    var dpr = window.devicePixelRatio || 1;
    penCanvas.width = window.innerWidth * dpr;
    penCanvas.height = window.innerHeight * dpr;
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizePenCanvas();
  window.addEventListener('resize', resizePenCanvas);

  function setPenActive(on) {
    penState.active = on;
    penCanvas.classList.toggle('active', on);
    penPalette.classList.toggle('visible', on);
    btnPen.classList.toggle('active', on);
  }

  btnPen.addEventListener('click', function () {
    setPenActive(!penState.active);
  });

  document.getElementById('pen-close-btn').addEventListener('click', function () {
    setPenActive(false);
  });

  document.getElementById('pen-clear-btn').addEventListener('click', function () {
    penCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  });

  penPalette.addEventListener('click', function (e) {
    var dot = e.target.closest('[data-color]');
    if (!dot) return;
    penState.color = dot.getAttribute('data-color');
    penPalette.querySelectorAll('.color-dot').forEach(function (d) {
      d.classList.toggle('active', d === dot);
    });
  });

  penCanvas.addEventListener('pointerdown', function (e) {
    if (!penState.active) return;
    penState.drawing = true;
    penState.lastX = e.clientX;
    penState.lastY = e.clientY;
    penCanvas.setPointerCapture(e.pointerId);
  });

  penCanvas.addEventListener('pointermove', function (e) {
    if (!penState.active || !penState.drawing) return;
    penCtx.strokeStyle = penState.color;
    penCtx.lineWidth = 3.5;
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    penCtx.beginPath();
    penCtx.moveTo(penState.lastX, penState.lastY);
    penCtx.lineTo(e.clientX, e.clientY);
    penCtx.stroke();
    penState.lastX = e.clientX;
    penState.lastY = e.clientY;
  });

  penCanvas.addEventListener('pointerup', function () {
    penState.drawing = false;
  });
  penCanvas.addEventListener('pointercancel', function () {
    penState.drawing = false;
  });

  // ---------- Init ----------
  window.addEventListener('DOMContentLoaded', function () {
    renderExplore();
    loadNewQuestion();
    renderMath(document.body);
  });
})();

window.KruLessonLoaded = true;
