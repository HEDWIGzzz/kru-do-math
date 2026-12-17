(function () {
  'use strict';

  // ---------- Safe Storage & Toast ----------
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
      // Ignore storage restrictions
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
    }, 2400);
  }

  // ---------- KaTeX Render Helper ----------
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

  function texInline(tex) {
    if (typeof window.katex !== 'undefined') {
      try {
        return window.katex.renderToString(tex, { displayMode: false, throwOnError: false });
      } catch (e) {
        return '$' + tex + '$';
      }
    }
    return '$' + tex + '$';
  }

  function texDisplay(tex) {
    if (typeof window.katex !== 'undefined') {
      try {
        return window.katex.renderToString(tex, { displayMode: true, throwOnError: false });
      } catch (e) {
        return '$$' + tex + '$$';
      }
    }
    return '$$' + tex + '$$';
  }

  // Format polynomial terms: array of {c: coeff, p: power}
  function formatPolyTex(terms) {
    var parts = [];
    for (var i = 0; i < terms.length; i++) {
      var c = terms[i].c;
      var p = terms[i].p;
      if (c === 0) continue;
      var sign = '';
      var absC = Math.abs(c);
      if (parts.length === 0) {
        sign = c < 0 ? '-' : '';
      } else {
        sign = c < 0 ? ' - ' : ' + ';
      }
      var body = '';
      if (p === 0) {
        body = String(absC);
      } else if (p === 1) {
        body = (absC === 1 ? '' : String(absC)) + 'x';
      } else {
        body = (absC === 1 ? '' : String(absC)) + 'x^{' + p + '}';
      }
      parts.push(sign + body);
    }
    return parts.length > 0 ? parts.join('') : '0';
  }

  function formatMonomialTex(c, p) {
    if (c === 0) return '0';
    var sign = c < 0 ? '-' : '';
    var absC = Math.abs(c);
    if (p === 0) return sign + String(absC);
    if (p === 1) return sign + (absC === 1 ? '' : String(absC)) + 'x';
    return sign + (absC === 1 ? '' : String(absC)) + 'x^{' + p + '}';
  }

  // ---------- Topbar Controls: Theme, Font Size, Fullscreen, Pen ----------
  var isDark = safeGet('kru-do-math:theme', 'light') === 'dark';
  function applyTheme() {
    document.documentElement.classList.toggle('dark', isDark);
    var btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = isDark ? 'โหมดสว่าง' : 'โหมดมืด';
  }
  applyTheme();

  document.getElementById('btn-theme').addEventListener('click', function () {
    isDark = !isDark;
    safeSet('kru-do-math:theme', isDark ? 'dark' : 'light');
    applyTheme();
  });

  var fontSizes = ['', 'font-lg', 'font-xl'];
  var fontIdx = parseInt(safeGet('krudomath_font', '0'), 10) || 0;
  if (fontIdx < 0 || fontIdx > 2) fontIdx = 0;
  function applyFont() {
    document.documentElement.classList.remove('font-lg', 'font-xl');
    if (fontSizes[fontIdx]) document.documentElement.classList.add(fontSizes[fontIdx]);
    var btn = document.getElementById('btn-font');
    if (btn) btn.textContent = fontIdx === 0 ? 'A+' : fontIdx === 1 ? 'A++' : 'A';
  }
  applyFont();

  document.getElementById('btn-font').addEventListener('click', function () {
    fontIdx = (fontIdx + 1) % 3;
    safeSet('krudomath_font', String(fontIdx));
    applyFont();
  });

  document.getElementById('btn-fullscreen').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(function () {
            showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้');
          });
        } else {
          showToast('อุปกรณ์นี้ไม่รองรับโหมดเต็มจอ');
        }
      } else {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('ไม่สามารถสลับโหมดเต็มจอได้');
    }
  });

  // ---------- Screen Pen Canvas (touch-action: none) ----------
  var canvas = document.getElementById('draw-canvas');
  var ctx = canvas.getContext('2d');
  var penActive = false;
  var drawing = false;
  var penColor = '#DC2626';

  function resizeCanvas() {
    var dpr = window.devicePixelRatio || 1;
    var w = window.innerWidth;
    var h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function togglePen(force) {
    penActive = typeof force === 'boolean' ? force : !penActive;
    canvas.classList.toggle('drawing-active', penActive);
    document.getElementById('btn-pen').classList.toggle('active', penActive);
    document.getElementById('pen-palette').classList.toggle('visible', penActive);
    if (penActive) {
      showToast('เปิดโหมดปากกา: วาดเขียนบนหน้าจอได้เลย');
    }
  }

  document.getElementById('btn-pen').addEventListener('click', function () {
    togglePen();
  });
  document.getElementById('btn-pen-close').addEventListener('click', function () {
    togglePen(false);
  });
  document.getElementById('btn-pen-clear').addEventListener('click', function () {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    showToast('ล้างเส้นปากกาแล้ว');
  });

  var swatches = document.querySelectorAll('.pen-swatch');
  for (var sIdx = 0; sIdx < swatches.length; sIdx++) {
    swatches[sIdx].addEventListener('click', function () {
      for (var j = 0; j < swatches.length; j++) swatches[j].classList.remove('active');
      this.classList.add('active');
      penColor = this.getAttribute('data-color') || '#DC2626';
    });
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    ctx.beginPath();
    ctx.moveTo(e.clientX, e.clientY);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!penActive || !drawing) return;
    ctx.lineTo(e.clientX, e.clientY);
    ctx.stroke();
  });

  canvas.addEventListener('pointerup', function () {
    drawing = false;
  });
  canvas.addEventListener('pointercancel', function () {
    drawing = false;
  });

  // ---------- Mode & Subtab Switching ----------
  var currentMode = 'explore';
  var modeBtns = document.querySelectorAll('.mode-tab');
  for (var m = 0; m < modeBtns.length; m++) {
    modeBtns[m].addEventListener('click', function () {
      var target = this.getAttribute('data-mode');
      currentMode = target;
      for (var k = 0; k < modeBtns.length; k++) {
        modeBtns[k].classList.toggle('active', modeBtns[k].getAttribute('data-mode') === target);
      }
      var panels = document.querySelectorAll('.mode-panel');
      for (var p = 0; p < panels.length; p++) {
        panels[p].classList.toggle('active', panels[p].id === 'mode-' + target);
      }
      renderMathIn(document.getElementById('mode-' + target));
    });
  }

  var subtabBtns = document.querySelectorAll('.subtab-btn');
  for (var st = 0; st < subtabBtns.length; st++) {
    subtabBtns[st].addEventListener('click', function () {
      var lab = this.getAttribute('data-lab');
      for (var k = 0; k < subtabBtns.length; k++) {
        subtabBtns[k].classList.toggle('active', subtabBtns[k].getAttribute('data-lab') === lab);
      }
      var labs = document.querySelectorAll('.lab-section');
      for (var l = 0; l < labs.length; l++) {
        labs[l].classList.toggle('active', labs[l].id === 'lab-' + lab);
      }
      renderMathIn(document.getElementById('lab-' + lab));
    });
  }

  // ==========================================================
  // LAB 1: INTERACTIVE ALGEBRA TILES
  // ==========================================================
  var tileState = lessonExamples.tileState();

  function countGroup(arr) {
    var c = { x2: 0, x: 0, n1: 0 };
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].term === 'x2') c.x2 += arr[i].sign;
      else if (arr[i].term === 'x') c.x += arr[i].sign;
      else c.n1 += arr[i].sign;
    }
    return c;
  }

  function countPairables(arrA, arrB) {
    var all = arrA.concat(arrB);
    var pos = { x2: 0, x: 0, n1: 0 };
    var neg = { x2: 0, x: 0, n1: 0 };
    for (var i = 0; i < all.length; i++) {
      var k = all[i].term === '1' ? 'n1' : all[i].term;
      if (all[i].sign > 0) pos[k]++;
      else neg[k]++;
    }
    return {
      x2: Math.min(pos.x2, neg.x2),
      x: Math.min(pos.x, neg.x),
      n1: Math.min(pos.n1, neg.n1)
    };
  }

  function renderTileList(containerEl, list, groupName, pairBudget) {
    containerEl.innerHTML = '';
    if (list.length === 0) {
      var empty = document.createElement('span');
      empty.style.color = 'var(--text-subtle)';
      empty.style.fontSize = '0.9em';
      empty.textContent = 'ยังไม่มีแผ่นกระเบื้อง (กดปุ่มด้านบนเพื่อเพิ่ม)';
      containerEl.appendChild(empty);
      return;
    }
    // Sort nicely: x2, x, 1; positive first
    var order = { x2: 0, x: 1, '1': 2 };
    var indexed = list.map(function (item, idx) {
      return { item: item, idx: idx };
    });
    indexed.sort(function (a, b) {
      if (order[a.item.term] !== order[b.item.term]) return order[a.item.term] - order[b.item.term];
      return b.item.sign - a.item.sign;
    });

    var usedPos = { x2: 0, x: 0, n1: 0 };
    var usedNeg = { x2: 0, x: 0, n1: 0 };

    for (var i = 0; i < indexed.length; i++) {
      var entry = indexed[i];
      var t = entry.item;
      var btn = document.createElement('button');
      btn.type = 'button';
      var sizeClass = t.term === 'x2' ? 'size-x2' : t.term === 'x' ? 'size-x' : 'size-1';
      var colorClass = t.sign < 0 ? 't-neg' : (t.term === 'x2' ? 't-pos-x2' : t.term === 'x' ? 't-pos-x' : 't-pos-1');
      btn.className = 'alg-tile ' + sizeClass + ' ' + colorClass;

      var key = t.term === '1' ? 'n1' : t.term;
      var maxP = pairBudget[key] || 0;
      if (t.sign > 0 && usedPos[key] < maxP) {
        btn.classList.add('zero-pairable');
        usedPos[key]++;
      } else if (t.sign < 0 && usedNeg[key] < maxP) {
        btn.classList.add('zero-pairable');
        usedNeg[key]++;
      }

      btn.textContent = (t.sign > 0 ? '+' : '-') + (t.term === 'x2' ? 'x²' : t.term);
      btn.title = 'คลิกเพื่อลบแผ่นนี้ออก';
      (function (gName, rawIndex) {
        btn.addEventListener('click', function () {
          tileState[gName].splice(rawIndex, 1);
          renderTiles();
        });
      })(groupName, entry.idx);
      containerEl.appendChild(btn);
    }
  }

  function renderTiles() {
    var opBtns = document.querySelectorAll('[data-tile-op]');
    for (var i = 0; i < opBtns.length; i++) {
      var active = opBtns[i].getAttribute('data-tile-op') === tileState.op;
      opBtns[i].classList.toggle('btn-primary', active);
    }

    var showB = tileState.op !== 'single';
    document.getElementById('group-b-controls').style.display = showB ? 'block' : 'none';
    document.getElementById('zone-b-wrap').style.display = showB ? 'block' : 'none';
    document.getElementById('tiles-stage').classList.toggle('two-col', showB);

    var flipBar = document.getElementById('sub-flip-bar');
    flipBar.style.display = tileState.op === 'sub' ? 'block' : 'none';
    document.getElementById('flip-status-text').textContent = tileState.flippedB
      ? 'กลับเครื่องหมาย B แล้ว (ตอนนี้เป็นการบวก A + (-B))'
      : 'ยังไม่ได้กระจายเครื่องหมายลบเข้า B';

    var effectiveB = tileState.B;
    if (tileState.op === 'sub' && !tileState.flippedB) {
      // Pairables only after flipping in subtraction, or show A/B separately
      var pairsSingle = countPairables(tileState.A, []);
      renderTileList(document.getElementById('zone-a-tiles'), tileState.A, 'A', pairsSingle);
      renderTileList(document.getElementById('zone-b-tiles'), tileState.B, 'B', { x2: 0, x: 0, n1: 0 });
    } else {
      var activeB = showB ? effectiveB : [];
      var pairs = countPairables(tileState.A, activeB);
      renderTileList(document.getElementById('zone-a-tiles'), tileState.A, 'A', pairs);
      if (showB) {
        renderTileList(document.getElementById('zone-b-tiles'), tileState.B, 'B', pairs);
      }
    }

    var cA = countGroup(tileState.A);
    var texA = formatPolyTex([{ c: cA.x2, p: 2 }, { c: cA.x, p: 1 }, { c: cA.n1, p: 0 }]);
    document.getElementById('zone-a-expr').innerHTML = texInline(texA);

    var cB = countGroup(tileState.B);
    var texB = formatPolyTex([{ c: cB.x2, p: 2 }, { c: cB.x, p: 1 }, { c: cB.n1, p: 0 }]);
    document.getElementById('zone-b-expr').innerHTML = texInline(texB);
    document.getElementById('zone-b-title').textContent =
      tileState.op === 'sub' && tileState.flippedB ? 'พหุนาม -B (กลับเครื่องหมายแล้ว)' : 'พหุนาม B';

    // Zero pairs info
    var pairableNow = (tileState.op === 'sub' && !tileState.flippedB)
      ? countPairables(tileState.A, [])
      : countPairables(tileState.A, showB ? tileState.B : []);
    var totalPairs = pairableNow.x2 + pairableNow.x + pairableNow.n1;
    document.getElementById('zero-pair-info').textContent = totalPairs > 0
      ? 'พบคู่หักล้างศูนย์ (กรอบสีส้ม) จำนวน ' + totalPairs + ' คู่'
      : 'ไม่มีคู่หักล้างศูนย์เหลืออยู่ (อยู่ในรูปผลสำเร็จ)';

    // Result calculation
    var resX2 = cA.x2 + (showB ? (tileState.op === 'sub' && !tileState.flippedB ? -cB.x2 : cB.x2) : 0);
    var resX = cA.x + (showB ? (tileState.op === 'sub' && !tileState.flippedB ? -cB.x : cB.x) : 0);
    var res1 = cA.n1 + (showB ? (tileState.op === 'sub' && !tileState.flippedB ? -cB.n1 : cB.n1) : 0);
    var texRes = formatPolyTex([{ c: resX2, p: 2 }, { c: resX, p: 1 }, { c: res1, p: 0 }]);

    var outHtml = '';
    if (tileState.op === 'single') {
      outHtml += '<div class="math-row"><span class="math-label">พหุนามรูปผลสำเร็จ:</span><span>' + texInline(texRes) + '</span></div>';
    } else if (tileState.op === 'add') {
      outHtml += '<div class="math-row"><span class="math-label">โจทย์การบวก:</span><span>' + texInline('(' + texA + ') + (' + texB + ')') + '</span></div>';
      outHtml += '<div class="math-row"><span class="math-label">ผลลัพธ์หลังรวมพจน์คล้าย:</span><span>' + texInline(texRes) + '</span></div>';
    } else {
      outHtml += '<div class="math-row"><span class="math-label">โจทย์การลบ:</span><span>' +
        texInline(tileState.flippedB ? '(' + texA + ') + (' + texB + ')' : '(' + texA + ') - (' + texB + ')') + '</span></div>';
      outHtml += '<div class="math-row"><span class="math-label">ผลลัพธ์:</span><span>' + texInline(texRes) + '</span></div>';
    }
    document.getElementById('tile-math-output').innerHTML = outHtml;
  }

  var opButtons = document.querySelectorAll('[data-tile-op]');
  for (var ob = 0; ob < opButtons.length; ob++) {
    opButtons[ob].addEventListener('click', function () {
      tileState.op = this.getAttribute('data-tile-op');
      tileState.flippedB = false;
      renderTiles();
    });
  }

  var addTileButtons = document.querySelectorAll('[data-add-group]');
  for (var ab = 0; ab < addTileButtons.length; ab++) {
    addTileButtons[ab].addEventListener('click', function () {
      var g = this.getAttribute('data-add-group');
      var term = this.getAttribute('data-term');
      var sign = parseInt(this.getAttribute('data-sign'), 10);
      tileState[g].push({ term: term, sign: sign });
      renderTiles();
    });
  }

  document.getElementById('btn-clear-a').addEventListener('click', function () {
    tileState.A = [];
    renderTiles();
  });
  document.getElementById('btn-clear-b').addEventListener('click', function () {
    tileState.B = [];
    tileState.flippedB = false;
    renderTiles();
  });
  document.getElementById('btn-tile-reset').addEventListener('click', function () {
    tileState.A = [];
    tileState.B = [];
    tileState.flippedB = false;
    renderTiles();
  });

  document.getElementById('btn-flip-b').addEventListener('click', function () {
    if (tileState.B.length === 0) {
      showToast('กรุณาเพิ่มแผ่นกระเบื้องในกลุ่ม B ก่อน');
      return;
    }
    for (var i = 0; i < tileState.B.length; i++) {
      tileState.B[i].sign *= -1;
    }
    tileState.flippedB = !tileState.flippedB;
    renderTiles();
    showToast('กลับเครื่องหมายทุกแผ่นใน B เรียบร้อยแล้ว');
  });

  function removePairsFromArray(arr, term, count) {
    var posNeed = count;
    var negNeed = count;
    var next = [];
    for (var i = 0; i < arr.length; i++) {
      var t = arr[i];
      if (t.term === term && t.sign > 0 && posNeed > 0) {
        posNeed--;
      } else if (t.term === term && t.sign < 0 && negNeed > 0) {
        negNeed--;
      } else {
        next.push(t);
      }
    }
    return { arr: next, posLeft: posNeed, negLeft: negNeed };
  }

  document.getElementById('btn-zero-pairs').addEventListener('click', function () {
    if (tileState.op === 'sub' && !tileState.flippedB) {
      showToast('กดปุ่ม "กระจายเครื่องหมายลบเข้า B" ก่อนจับคู่หักล้างศูนย์');
      return;
    }
    var showB = tileState.op !== 'single';
    var pairs = countPairables(tileState.A, showB ? tileState.B : []);
    var total = pairs.x2 + pairs.x + pairs.n1;
    if (total === 0) {
      showToast('ไม่มีคู่หักล้างศูนย์เหลืออยู่แล้ว');
      return;
    }
    var terms = [
      { t: 'x2', c: pairs.x2 },
      { t: 'x', c: pairs.x },
      { t: '1', c: pairs.n1 }
    ];
    for (var k = 0; k < terms.length; k++) {
      var count = terms[k].c;
      if (count === 0) continue;
      var posRem = count;
      var negRem = count;
      tileState.A = tileState.A.filter(function (item) {
        if (item.term === terms[k].t && item.sign > 0 && posRem > 0) { posRem--; return false; }
        if (item.term === terms[k].t && item.sign < 0 && negRem > 0) { negRem--; return false; }
        return true;
      });
      if (showB) {
        tileState.B = tileState.B.filter(function (item) {
          if (item.term === terms[k].t && item.sign > 0 && posRem > 0) { posRem--; return false; }
          if (item.term === terms[k].t && item.sign < 0 && negRem > 0) { negRem--; return false; }
          return true;
        });
      }
    }
    renderTiles();
    showToast('หักล้างคู่ศูนย์ออก ' + total + ' คู่เรียบร้อย!');
  });

  function loadTilePreset(op, arrA, arrB) {
    tileState.op = op;
    tileState.flippedB = false;
    tileState.A = arrA;
    tileState.B = arrB;
    renderTiles();
  }

  function makeTiles(x2, x, n1) {
    var res = [];
    var i;
    for (i = 0; i < Math.abs(x2); i++) res.push({ term: 'x2', sign: x2 >= 0 ? 1 : -1 });
    for (i = 0; i < Math.abs(x); i++) res.push({ term: 'x', sign: x >= 0 ? 1 : -1 });
    for (i = 0; i < Math.abs(n1); i++) res.push({ term: '1', sign: n1 >= 0 ? 1 : -1 });
    return res;
  }

  document.getElementById('preset-tile-1').addEventListener('click', function () {
    loadTilePreset('add', makeTiles(2, 3, -1), makeTiles(1, -2, 4));
  });
  document.getElementById('preset-tile-2').addEventListener('click', function () {
    loadTilePreset('sub', makeTiles(3, -2, 1), makeTiles(1, 1, -2));
  });
  document.getElementById('preset-tile-3').addEventListener('click', function () {
    loadTilePreset('add', makeTiles(0, 2, -3), makeTiles(0, -1, 5));
  });

  // ==========================================================
  // LAB 2: AREA MODEL MULTIPLIER
  // ==========================================================
  var areaState = lessonExamples.areaState();

  function renderAreaSliders() {
    var box = document.getElementById('area-sliders');
    if (areaState.mode === 'binomial') {
      var defs = lessonExamples.defs();
      box.innerHTML = defs.map(function (item) {
        return '<div class="slider-box">' +
          '<div class="slider-head"><span>' + item.label + '</span><span>' + areaState[item.key] + '</span></div>' +
          '<input type="range" min="' + item.min + '" max="' + item.max + '" value="' + areaState[item.key] + '" data-area-slider="' + item.key + '" />' +
          '</div>';
      }).join('');
    } else {
      var mDefs = lessonExamples.mDefs();
      box.innerHTML = mDefs.map(function (item) {
        return '<div class="slider-box">' +
          '<div class="slider-head"><span>' + item.label + '</span><span>' + areaState[item.key] + '</span></div>' +
          '<input type="range" min="' + item.min + '" max="' + item.max + '" value="' + areaState[item.key] + '" data-area-slider="' + item.key + '" />' +
          '</div>';
      }).join('');
    }

    var inputs = box.querySelectorAll('[data-area-slider]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('input', function () {
        var k = this.getAttribute('data-area-slider');
        areaState[k] = parseInt(this.value, 10);
        this.previousElementSibling.lastElementChild.textContent = areaState[k];
        renderAreaView();
      });
    }
  }

  function renderAreaView() {
    var modeButtons = document.querySelectorAll('[data-area-mode]');
    for (var i = 0; i < modeButtons.length; i++) {
      modeButtons[i].classList.toggle('btn-primary', modeButtons[i].getAttribute('data-area-mode') === areaState.mode);
    }

    var tbl = document.getElementById('area-table-container');
    var out = document.getElementById('area-math-output');

    if (areaState.mode === 'binomial') {
      var a = areaState.a, b = areaState.b, c = areaState.c, d = areaState.d;
      var ac = a * c, ad = a * d, bc = b * c, bd = b * d;
      var mid = ad + bc;

      tbl.innerHTML = '<div class="area-grid cols-3">' +
        '<div class="area-corner">×</div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(c, 1)) + '</div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(d, 0)) + '</div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(a, 1)) + '</div>' +
        '<div class="area-cell cell-x2"><span class="area-cell-tag">หน้า × หน้า (F)</span><span class="area-cell-val">' + texInline(formatMonomialTex(ac, 2)) + '</span></div>' +
        '<div class="area-cell cell-mid"><span class="area-cell-tag">นอก × นอก (O)</span><span class="area-cell-val">' + texInline(formatMonomialTex(ad, 1)) + '</span></div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(b, 0)) + '</div>' +
        '<div class="area-cell cell-mid"><span class="area-cell-tag">ใน × ใน (I)</span><span class="area-cell-val">' + texInline(formatMonomialTex(bc, 1)) + '</span></div>' +
        '<div class="area-cell cell-const"><span class="area-cell-tag">หลัง × หลัง (L)</span><span class="area-cell-val">' + texInline(formatMonomialTex(bd, 0)) + '</span></div>' +
        '</div>';

      var p1 = formatPolyTex([{ c: a, p: 1 }, { c: b, p: 0 }]);
      var p2 = formatPolyTex([{ c: c, p: 1 }, { c: d, p: 0 }]);
      var expanded = formatPolyTex([{ c: ac, p: 2 }]) +
        (ad >= 0 ? ' + ' : ' - ') + formatMonomialTex(Math.abs(ad), 1) +
        (bc >= 0 ? ' + ' : ' - ') + formatMonomialTex(Math.abs(bc), 1) +
        (bd >= 0 ? ' + ' : ' - ') + Math.abs(bd);
      var simplified = formatPolyTex([{ c: ac, p: 2 }, { c: mid, p: 1 }, { c: bd, p: 0 }]);

      out.innerHTML =
        '<div class="math-row"><span class="math-label">1. โจทย์การคูณ:</span><span>' + texInline('(' + p1 + ')(' + p2 + ')') + '</span></div>' +
        '<div class="math-row"><span class="math-label">2. ผลคูณ 4 ช่อง:</span><span>' + texInline(expanded) + '</span></div>' +
        '<div class="math-row"><span class="math-label">3. รวมพจน์คล้าย (สีส้ม):</span><span>' + texInline(simplified) + '</span></div>';
    } else {
      var ma = areaState.a, mp = areaState.monoPow;
      var mc = areaState.c, md = areaState.d, me = areaState.e;
      var t1 = ma * mc, t2 = ma * md, t3 = ma * me;

      tbl.innerHTML = '<div class="area-grid cols-4">' +
        '<div class="area-corner">×</div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(mc, 2)) + '</div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(md, 1)) + '</div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(me, 0)) + '</div>' +
        '<div class="area-header">' + texInline(formatMonomialTex(ma, mp)) + '</div>' +
        '<div class="area-cell cell-x2"><span class="area-cell-tag">พจน์ที่ 1</span><span class="area-cell-val">' + texInline(formatMonomialTex(t1, mp + 2)) + '</span></div>' +
        '<div class="area-cell cell-extra"><span class="area-cell-tag">พจน์ที่ 2</span><span class="area-cell-val">' + texInline(formatMonomialTex(t2, mp + 1)) + '</span></div>' +
        '<div class="area-cell cell-const"><span class="area-cell-tag">พจน์ที่ 3</span><span class="area-cell-val">' + texInline(formatMonomialTex(t3, mp)) + '</span></div>' +
        '</div>';

      var monoTex = formatMonomialTex(ma, mp);
      var polyTex = formatPolyTex([{ c: mc, p: 2 }, { c: md, p: 1 }, { c: me, p: 0 }]);
      var resTex = formatPolyTex([{ c: t1, p: mp + 2 }, { c: t2, p: mp + 1 }, { c: t3, p: mp }]);

      out.innerHTML =
        '<div class="math-row"><span class="math-label">1. โจทย์การคูณ:</span><span>' + texInline(monoTex + '(' + polyTex + ')') + '</span></div>' +
        '<div class="math-row"><span class="math-label">2. คูณแจกแจงทุกพจน์:</span><span>' + texInline(resTex) + '</span></div>';
    }
  }

  var areaModeBtns = document.querySelectorAll('[data-area-mode]');
  for (var am = 0; am < areaModeBtns.length; am++) {
    areaModeBtns[am].addEventListener('click', function () {
      areaState.mode = this.getAttribute('data-area-mode');
      renderAreaSliders();
      renderAreaView();
    });
  }

  // ==========================================================
  // LAB 3: POLYNOMIAL DIVISION BY MONOMIAL
  // ==========================================================
  var divState = {
    c1: 6, p1: 3,
    c2: -9, p2: 2,
    c3: 3, p3: 1,
    dc: 3, dp: 1
  };

  var divPresets = lessonExamples.divPresets();

  function renderDivControls() {
    var box = document.getElementById('div-controls');
    var ctrls = [
      { key: 'c1', label: 'สัมประสิทธิ์พจน์ 1', min: -18, max: 18 },
      { key: 'p1', label: 'ดีกรีพจน์ 1 (x^p)', min: 1, max: 5 },
      { key: 'c2', label: 'สัมประสิทธิ์พจน์ 2', min: -18, max: 18 },
      { key: 'p2', label: 'ดีกรีพจน์ 2 (x^p)', min: 0, max: 4 },
      { key: 'c3', label: 'สัมประสิทธิ์พจน์ 3', min: -18, max: 18 },
      { key: 'p3', label: 'ดีกรีพจน์ 3 (x^p)', min: 0, max: 3 },
      { key: 'dc', label: 'สัมประสิทธิ์ตัวหาร D', min: -6, max: 6 },
      { key: 'dp', label: 'ดีกรีตัวหาร (x^q)', min: 0, max: 2 }
    ];
    box.innerHTML = ctrls.map(function (item) {
      return '<div class="slider-box">' +
        '<div class="slider-head"><span>' + item.label + '</span><span>' + divState[item.key] + '</span></div>' +
        '<input type="range" min="' + item.min + '" max="' + item.max + '" value="' + divState[item.key] + '" data-div-slider="' + item.key + '" />' +
        '</div>';
    }).join('');

    var inputs = box.querySelectorAll('[data-div-slider]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('input', function () {
        var k = this.getAttribute('data-div-slider');
        var val = parseInt(this.value, 10);
        if (k === 'dc' && val === 0) {
          val = 1;
          this.value = 1;
          showToast('ตัวหารต้องไม่เป็น 0');
        }
        divState[k] = val;
        this.previousElementSibling.lastElementChild.textContent = val;
        renderDivisionView();
      });
    }
  }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = b; b = a % b; a = t; }
    return a || 1;
  }

  function formatDivTermTex(numC, numP, denC, denP) {
    if (numC === 0) return { tex: '0', validPoly: true };
    var diffP = numP - denP;
    var g = gcd(numC, denC);
    var n = numC / g;
    var d = denC / g;
    if (d < 0) { n = -n; d = -d; }
    var frac = d === 1 ? String(Math.abs(n)) : '\\frac{' + Math.abs(n) + '}{' + d + '}';
    var sign = n < 0 ? '-' : '';
    var xPart = '';
    if (diffP > 1) xPart = 'x^{' + diffP + '}';
    else if (diffP === 1) xPart = 'x';
    else if (diffP < 0) xPart = '\\frac{1}{x^{' + Math.abs(diffP) + '}}';
    var body = diffP === 0 ? frac : (d === 1 && Math.abs(n) === 1 && diffP > 0 ? xPart : frac + (diffP < 0 ? ' \\cdot ' : '') + xPart);
    return { tex: sign + body, validPoly: diffP >= 0 };
  }

  function renderDivisionView() {
    var tA = formatMonomialTex(divState.c1, divState.p1);
    var tB = formatMonomialTex(divState.c2, divState.p2);
    var tC = formatMonomialTex(divState.c3, divState.p3);
    var tD = formatMonomialTex(divState.dc, divState.dp);

    var numFull = formatPolyTex([
      { c: divState.c1, p: divState.p1 },
      { c: divState.c2, p: divState.p2 },
      { c: divState.c3, p: divState.p3 }
    ]);

    document.getElementById('div-problem-banner').innerHTML =
      '<div class="math-row"><span class="math-label">ขั้นที่ 1 แยกหารทีละพจน์:</span><span>' +
      texInline('\\frac{' + numFull + '}{' + tD + '} = \\frac{' + tA + '}{' + tD + '} + \\frac{' + tB + '}{' + tD + '} + \\frac{' + tC + '}{' + tD + '}') +
      '</span></div>';

    var terms = [
      { name: 'พจน์ที่ 1 (A ÷ D)', c: divState.c1, p: divState.p1 },
      { name: 'พจน์ที่ 2 (B ÷ D)', c: divState.c2, p: divState.p2 },
      { name: 'พจน์ที่ 3 (C ÷ D)', c: divState.c3, p: divState.p3 }
    ];

    var stepsHtml = '';
    var outTerms = [];
    var allValidPoly = true;

    for (var i = 0; i < terms.length; i++) {
      var item = terms[i];
      var orig = '\\frac{' + formatMonomialTex(item.c, item.p) + '}{' + tD + '}';
      var calc = formatDivTermTex(item.c, item.p, divState.dc, divState.dp);
      if (!calc.validPoly && item.c !== 0) allValidPoly = false;
      outTerms.push(calc.tex);
      stepsHtml += '<div class="div-step-card">' +
        '<div class="div-step-badge">' + item.name + '</div>' +
        '<div style="font-size:1.15em;margin:6px 0;">' + texInline(orig) + '</div>' +
        '<div style="color:var(--text-muted);font-size:0.86em;">เลขชี้กำลัง: ' + item.p + ' − ' + divState.dp + ' = ' + (item.p - divState.dp) + '</div>' +
        '<div style="font-size:1.22em;font-weight:700;margin-top:8px;color:var(--primary);">= ' + texInline(calc.tex) + '</div>' +
        '</div>';
    }
    document.getElementById('div-steps-container').innerHTML = stepsHtml;

    var combined = '';
    for (var j = 0; j < outTerms.length; j++) {
      var s = outTerms[j];
      if (s === '0') continue;
      if (!combined) combined = s;
      else if (s.charAt(0) === '-') combined += ' - ' + s.slice(1);
      else combined += ' + ' + s;
    }
    if (!combined) combined = '0';

    var noteHtml = allValidPoly
      ? '<span style="color:var(--pos-1);font-weight:700;">ผลหารทุกพจน์เป็นเอกนาม (เลขชี้กำลัง $\\ge 0$) ดังนั้นผลหารเป็นพหุนาม</span>'
      : '<span style="color:var(--neg);font-weight:700;">สังเกต: มีพจน์ที่ดีกรีตัวตั้งน้อยกว่าตัวหาร เลขชี้กำลังติดลบ จึงไม่เป็นพหุนาม</span>';

    document.getElementById('div-result-banner').innerHTML =
      '<div class="math-row"><span class="math-label">คำตอบผลหาร:</span><span style="font-size:1.2em;">' + texInline(combined) + '</span></div>' +
      '<div class="math-row" style="font-size:0.92em;">' + noteHtml + '</div>';
    renderMathIn(document.getElementById('div-result-banner'));
  }

  var divPresetBtns = document.querySelectorAll('[data-div-preset]');
  for (var dp = 0; dp < divPresetBtns.length; dp++) {
    divPresetBtns[dp].addEventListener('click', function () {
      var idx = parseInt(this.getAttribute('data-div-preset'), 10);
      var p = divPresets[idx];
      if (!p) return;
      for (var k in p) {
        if (Object.prototype.hasOwnProperty.call(p, k)) divState[k] = p[k];
      }
      renderDivControls();
      renderDivisionView();
    });
  }

  // ==========================================================
  // MODE 2: CLASSROOM QUIZ
  // ==========================================================
  var quizBank = lessonExamples.quizBank();
  if (window.KruBoard) {
    const balanced = window.KruBoard.distribute(quizBank, 'correct');
    quizBank.splice(0, balanced.length, ...balanced);
  }

  var quizState = {
    cat: 'all',
    idx: 0,
    revealed: false,
    chosen: null,
    doneCount: 0
  };

  function getFilteredQuestions() {
    if (quizState.cat === 'all') return quizBank;
    return quizBank.filter(function (q) { return q.cat === quizState.cat; });
  }

  function renderQuiz() {
    var catBtns = document.querySelectorAll('[data-qcat]');
    for (var i = 0; i < catBtns.length; i++) {
      catBtns[i].classList.toggle('btn-primary', catBtns[i].getAttribute('data-qcat') === quizState.cat);
    }

    var list = getFilteredQuestions();
    if (quizState.idx >= list.length) quizState.idx = 0;
    var q = list[quizState.idx];

    document.getElementById('quiz-counter').textContent = 'ข้อที่ ' + (quizState.idx + 1) + ' / ' + list.length;
    document.getElementById('quiz-score-badge').textContent = 'ทำแล้ว: ' + quizState.doneCount + ' ข้อ';

    document.getElementById('quiz-question-box').innerHTML =
      '<div class="quiz-prompt-text">' + q.prompt + '</div>' +
      '<div class="quiz-math-big">' + texDisplay(q.math) + '</div>';

    var optLabels = ['ก.', 'ข.', 'ค.', 'ง.'];
    var optsEl = document.getElementById('quiz-options-grid');
    optsEl.innerHTML = '';
    for (var j = 0; j < q.options.length; j++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt-btn';
      if (quizState.revealed) {
        if (j === q.correct) btn.classList.add('correct');
        else if (quizState.chosen === j) btn.classList.add('wrong');
      } else if (quizState.chosen === j) {
        btn.classList.add(j === q.correct ? 'correct' : 'wrong');
      }
      btn.innerHTML = '<strong style="color:var(--primary);">' + optLabels[j] + '</strong> <span>' + texInline(q.options[j]) + '</span>';
      (function (optIdx) {
        btn.addEventListener('click', function () {
          if (quizState.chosen === null) quizState.doneCount++;
          quizState.chosen = optIdx;
          quizState.revealed = true;
          renderQuiz();
        });
      })(j);
      optsEl.appendChild(btn);
    }

    var ansPanel = document.getElementById('quiz-answer-panel');
    ansPanel.classList.toggle('visible', quizState.revealed);
    document.getElementById('btn-quiz-toggle').textContent = quizState.revealed ? 'ซ่อนคำตอบ (Space)' : 'เฉลยคำตอบ (Space)';

    if (quizState.revealed) {
      ansPanel.innerHTML =
        '<div style="font-weight:700;font-size:1.05em;margin-bottom:6px;color:var(--pos-1);">เฉลย: ' +
        optLabels[q.correct] + ' ' + texInline(q.options[q.correct]) + '</div>' +
        '<div>' + q.explain + '</div>';
      renderMathIn(ansPanel);
    } else {
      ansPanel.innerHTML = '';
    }
  }

  var qCatBtns = document.querySelectorAll('[data-qcat]');
  for (var qc = 0; qc < qCatBtns.length; qc++) {
    qCatBtns[qc].addEventListener('click', function () {
      quizState.cat = this.getAttribute('data-qcat');
      quizState.idx = 0;
      quizState.revealed = false;
      quizState.chosen = null;
      renderQuiz();
    });
  }

  document.getElementById('btn-quiz-prev').addEventListener('click', function () {
    var list = getFilteredQuestions();
    quizState.idx = (quizState.idx - 1 + list.length) % list.length;
    quizState.revealed = false;
    quizState.chosen = null;
    renderQuiz();
  });

  document.getElementById('btn-quiz-next').addEventListener('click', function () {
    var list = getFilteredQuestions();
    quizState.idx = (quizState.idx + 1) % list.length;
    quizState.revealed = false;
    quizState.chosen = null;
    renderQuiz();
  });

  function randomQuizQuestion() {
    var list = getFilteredQuestions();
    if (list.length <= 1) return;
    var nextIdx = quizState.idx;
    while (nextIdx === quizState.idx) {
      nextIdx = Math.floor(Math.random() * list.length);
    }
    quizState.idx = nextIdx;
    quizState.revealed = false;
    quizState.chosen = null;
    renderQuiz();
  }

  document.getElementById('btn-quiz-random').addEventListener('click', randomQuizQuestion);

  document.getElementById('btn-quiz-toggle').addEventListener('click', function () {
    quizState.revealed = !quizState.revealed;
    renderQuiz();
  });

  // Keyboard Shortcuts: Space (toggle answer), R (random question)
  window.addEventListener('keydown', function (e) {
    if (currentMode !== 'quiz') return;
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') {
      e.preventDefault();
      quizState.revealed = !quizState.revealed;
      renderQuiz();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      randomQuizQuestion();
    }
  });

  // ---------- Initial Render ----------
  function initAll() {
    renderTiles();
    renderAreaSliders();
    renderAreaView();
    renderDivControls();
    renderDivisionView();
    renderQuiz();
    renderMathIn(document.body);
  }

  initAll();
  window.addEventListener('load', function () {
    initAll();
  });
})();

window.KruLessonLoaded = true;
