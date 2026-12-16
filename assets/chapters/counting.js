(function () {
  'use strict';

  /* ---------- Safe Storage & Utilities ---------- */
  function storageGet(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }
  function storageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      /* ignore storage errors */
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('visible');
    }, 2000);
  }

  function renderTex(el, tex, displayMode) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, {
          displayMode: Boolean(displayMode),
          throwOnError: false
        });
        return;
      } catch (e) {
        /* fallback below */
      }
    }
    el.textContent = tex;
  }

  function renderAutoMath(root) {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(root || document.body, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        /* ignore */
      }
    }
  }

  function fact(n) {
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  function factBig(n) {
    let res = 1n;
    for (let i = 2n; i <= BigInt(n); i++) res *= i;
    return res;
  }

  function nPr(n, r) {
    if (r < 0 || r > n) return 0;
    let res = 1;
    for (let i = 0; i < r; i++) res *= (n - i);
    return res;
  }

  function nCr(n, r) {
    if (r < 0 || r > n) return 0;
    r = Math.min(r, n - r);
    let num = 1;
    let den = 1;
    for (let i = 1; i <= r; i++) {
      num *= (n - r + i);
      den *= i;
    }
    return Math.round(num / den);
  }

  function formatInt(num) {
    return Number(num).toLocaleString('th-TH');
  }

  /* ---------- Theme, Font, Fullscreen ---------- */
  const btnTheme = document.getElementById('btn-theme');
  const btnFont = document.getElementById('btn-font');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    btnTheme.textContent = theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    storageSet('kru-do-math:theme', theme);
  }
  applyTheme(storageGet('kru-do-math:theme', 'light'));

  btnTheme.addEventListener('click', function () {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
    renderTree();
    renderCircular();
  });

  let largeFont = storageGet('krudo_counting_font', 'normal') === 'large';
  function applyFont() {
    document.documentElement.classList.toggle('large-font', largeFont);
    btnFont.classList.toggle('active', largeFont);
    storageSet('krudo_counting_font', largeFont ? 'large' : 'normal');
  }
  applyFont();
  btnFont.addEventListener('click', function () {
    largeFont = !largeFont;
    applyFont();
    showToast(largeFont ? 'ขยายฟอนต์ใหญ่สำหรับจอห้องเรียน' : 'กลับสู่ขนาดฟอนต์ปกติ');
  });

  btnFullscreen.addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('เบราว์เซอร์ไม่รองรับโหมดเต็มจอในหน้าต่างนี้');
    }
  });

  /* ---------- Screen Annotation Pen ---------- */
  const penCanvas = document.getElementById('pen-canvas');
  const penCtx = penCanvas.getContext('2d');
  const penToolbar = document.getElementById('pen-toolbar');
  const btnPen = document.getElementById('btn-pen');
  let penActive = false;
  let penDrawing = false;
  let penColor = '#E11D48';
  let penStrokes = [];
  let currentStroke = null;

  function resizePenCanvas() {
    const dpr = window.devicePixelRatio || 1;
    penCanvas.width = Math.floor(window.innerWidth * dpr);
    penCanvas.height = Math.floor(window.innerHeight * dpr);
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawPen();
  }

  function redrawPen() {
    penCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    for (let i = 0; i < penStrokes.length; i++) {
      const s = penStrokes[i];
      if (s.points.length < 2) continue;
      penCtx.strokeStyle = s.color;
      penCtx.lineWidth = s.width;
      penCtx.beginPath();
      penCtx.moveTo(s.points[0].x, s.points[0].y);
      for (let j = 1; j < s.points.length; j++) {
        penCtx.lineTo(s.points[j].x, s.points[j].y);
      }
      penCtx.stroke();
    }
  }

  function setPenActive(on) {
    penActive = on;
    penCanvas.classList.toggle('drawing', on);
    penToolbar.classList.toggle('visible', on);
    btnPen.classList.toggle('active', on);
  }

  btnPen.addEventListener('click', function () {
    setPenActive(!penActive);
  });
  document.getElementById('btn-pen-close').addEventListener('click', function () {
    setPenActive(false);
  });
  document.getElementById('btn-pen-clear').addEventListener('click', function () {
    penStrokes = [];
    redrawPen();
  });
  document.getElementById('btn-pen-undo').addEventListener('click', function () {
    penStrokes.pop();
    redrawPen();
  });
  document.querySelectorAll('[data-pen-color]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      penColor = btn.getAttribute('data-pen-color');
      document.querySelectorAll('[data-pen-color]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  penCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    penDrawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    currentStroke = { color: penColor, width: 3.5, points: [{ x: e.clientX, y: e.clientY }] };
    penStrokes.push(currentStroke);
  });
  penCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !penDrawing || !currentStroke) return;
    currentStroke.points.push({ x: e.clientX, y: e.clientY });
    redrawPen();
  });
  penCanvas.addEventListener('pointerup', function () {
    penDrawing = false;
    currentStroke = null;
  });
  penCanvas.addEventListener('pointercancel', function () {
    penDrawing = false;
    currentStroke = null;
  });
  window.addEventListener('resize', resizePenCanvas);
  resizePenCanvas();

  /* ---------- Main Mode & Sub-Lab Tabs ---------- */
  let activeMode = 'explore';
  document.querySelectorAll('.main-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeMode = tab.getAttribute('data-mode');
      document.querySelectorAll('.main-tab').forEach(function (t) {
        t.classList.toggle('active', t === tab);
      });
      document.querySelectorAll('.mode-section').forEach(function (sec) {
        sec.classList.toggle('active', sec.id === 'mode-' + activeMode);
      });
      if (activeMode === 'quiz') {
        renderQuiz();
      } else if (activeMode === 'summary') {
        renderAutoMath(document.getElementById('mode-summary'));
      }
    });
  });

  document.querySelectorAll('.sublab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = btn.getAttribute('data-sublab');
      document.querySelectorAll('.sublab-btn').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.querySelectorAll('.sublab-panel').forEach(function (p) {
        p.classList.toggle('active', p.id === 'sublab-' + target);
      });
      if (target === 'tree') renderTree();
      if (target === 'perm') {
        renderComparePC();
        renderCircular();
        renderRepetition();
      }
      if (target === 'pascal') renderPascal();
    });
  });

  /* ============================================================
     SUB-LAB 1: MULTIPLICATION / ADDITION RULE & TREE VISUALIZER
     ============================================================ */
  const treePresets = lessonExamples.treePresets();

  const treeState = lessonExamples.treeState();

  function syncTreeControls() {
    const p = treePresets[treeState.preset];
    document.getElementById('tree-s1-label').textContent = p.labels[0];
    document.getElementById('tree-s2-label').textContent = p.labels[1];
    document.getElementById('tree-s3-label').textContent = p.labels[2];
    document.getElementById('tree-s1').value = treeState.c1;
    document.getElementById('tree-s2').value = treeState.c2;
    document.getElementById('tree-s3').value = treeState.c3;
    document.getElementById('tree-s1-val').textContent = treeState.c1 + ' แบบ';
    document.getElementById('tree-s2-val').textContent = treeState.c2 + ' แบบ';
    document.getElementById('tree-s3-val').textContent = treeState.c3 + ' แบบ';
    document.getElementById('tree-stages-val').textContent = treeState.stages + ' ขั้นตอน';
    document.getElementById('tree-s3-wrap').style.display = treeState.stages === 3 ? 'block' : 'none';
    document.getElementById('tree-norepeat-wrap').style.display =
      (treeState.preset === 'code' && treeState.rule === 'mult') ? 'block' : 'none';
  }

  function renderTree() {
    syncTreeControls();
    const p = treePresets[treeState.preset];
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const lineColor = isDark ? '#334155' : '#CBD5E1';
    const textColor = isDark ? '#F8FAFC' : '#0F172A';
    const mutedColor = isDark ? '#94A3B8' : '#475569';
    const levelColors = ['#2563EB', '#059669', '#D97706'];

    let paths = [];
    let formulaTex = '';
    let total = 0;

    if (treeState.rule === 'add') {
      document.getElementById('tree-rule-title').textContent = 'กฎการบวก (Addition Rule — เลือกทำเพียงกรณีเดียว)';
      const counts = treeState.stages === 2 ? [treeState.c1, treeState.c2] : [treeState.c1, treeState.c2, treeState.c3];
      total = counts.reduce(function (a, b) { return a + b; }, 0);
      formulaTex = counts.join(' + ') + ' = ' + total;
      for (let g = 0; g < counts.length; g++) {
        for (let i = 0; i < counts[g]; i++) {
          paths.push(['กรณีที่ ' + (g + 1), p.items[g][i]]);
        }
      }
    } else {
      document.getElementById('tree-rule-title').textContent = 'กฎการคูณ (Multiplication Rule — ทำต่อเนื่องทุกขั้นตอน)';
      if (treeState.preset === 'code' && treeState.codeRep === 'unique') {
        const pool = p.items[0].slice(0, Math.max(treeState.c1, treeState.stages));
        const n = pool.length;
        if (treeState.stages === 2) {
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
              if (j !== i) paths.push([pool[i], pool[j]]);
            }
          }
          total = n * (n - 1);
          formulaTex = n + ' \\times ' + (n - 1) + ' = ' + total + ' \\text{ (ห้ามใช้เลขซ้ำ)}';
        } else {
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
              if (j === i) continue;
              for (let k = 0; k < n; k++) {
                if (k === i || k === j) continue;
                paths.push([pool[i], pool[j], pool[k]]);
              }
            }
          }
          total = n * (n - 1) * (n - 2);
          formulaTex = n + ' \\times ' + (n - 1) + ' \\times ' + (n - 2) + ' = ' + total + ' \\text{ (ห้ามใช้เลขซ้ำ)}';
        }
      } else {
        const c1 = treeState.c1;
        const c2 = treeState.c2;
        const c3 = treeState.c3;
        if (treeState.stages === 2) {
          for (let i = 0; i < c1; i++) {
            for (let j = 0; j < c2; j++) {
              paths.push([p.items[0][i], p.items[1][j]]);
            }
          }
          total = c1 * c2;
          formulaTex = c1 + ' \\times ' + c2 + ' = ' + total;
        } else {
          for (let i = 0; i < c1; i++) {
            for (let j = 0; j < c2; j++) {
              for (let k = 0; k < c3; k++) {
                paths.push([p.items[0][i], p.items[1][j], p.items[2][k]]);
              }
            }
          }
          total = c1 * c2 * c3;
          formulaTex = c1 + ' \\times ' + c2 + ' \\times ' + c3 + ' = ' + total;
        }
      }
    }

    renderTex(document.getElementById('tree-formula-tex'), formulaTex, false);
    document.getElementById('tree-total-num').textContent = formatInt(total) + ' วิธี';

    /* Build hierarchical tree nodes from paths */
    const depth = paths.length ? paths[0].length : 0;
    const rowH = Math.max(22, Math.min(34, Math.floor(420 / Math.max(paths.length, 1))));
    const svgH = Math.max(280, paths.length * rowH + 44);
    const svgW = 680;
    const startX = 62;
    const endX = 530;
    const colStep = depth > 0 ? (endX - startX) / depth : 120;

    /* Build unique nodes per level */
    const root = { label: 'เริ่ม', x: startX, y: svgH / 2, children: [], leafIdx: -1 };
    paths.forEach(function (path, leafIndex) {
      let cur = root;
      path.forEach(function (val, d) {
        let child = cur.children.find(function (c) { return c.label === val; });
        if (!child) {
          child = { label: val, depth: d, children: [], leafIndices: [] };
          cur.children.push(child);
        }
        child.leafIndices.push(leafIndex);
        cur = child;
      });
    });

    function layoutNode(node, d) {
      node.x = startX + d * colStep;
      if (node.children.length === 0) {
        const idx = node.leafIndices[0];
        node.y = 26 + idx * rowH;
        return node.y;
      }
      let sumY = 0;
      node.children.forEach(function (ch) {
        sumY += layoutNode(ch, d + 1);
      });
      node.y = sumY / node.children.length;
      return node.y;
    }
    layoutNode(root, 0);

    const sel = treeState.selectedLeaf >= paths.length ? -1 : treeState.selectedLeaf;
    let edgesSvg = '';
    let nodesSvg = '';

    function drawSubtree(node, d) {
      node.children.forEach(function (ch) {
        const isHi = sel >= 0 && ch.leafIndices.indexOf(sel) !== -1;
        const stroke = isHi ? '#2563EB' : lineColor;
        const sw = isHi ? 3 : 1.5;
        edgesSvg += '<path d="M' + node.x + ',' + node.y + ' C' + (node.x + colStep * 0.45) + ',' + node.y + ' ' +
          (ch.x - colStep * 0.45) + ',' + ch.y + ' ' + ch.x + ',' + ch.y +
          '" fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" />';
        drawSubtree(ch, d + 1);
      });

      const isRoot = d === 0;
      const isLeaf = node.children.length === 0;
      const isHi = isRoot ? (sel >= 0) : (sel >= 0 && node.leafIndices.indexOf(sel) !== -1);
      const fill = isRoot ? '#0F172A' : (isHi ? '#2563EB' : levelColors[(d - 1) % 3]);
      const r = isLeaf ? 11 : 13;

      if (isLeaf) {
        const leafId = node.leafIndices[0];
        const pathLabel = paths[leafId].join(' → ');
        nodesSvg += '<g class="tree-leaf" data-leaf="' + leafId + '" style="cursor:pointer;">';
        nodesSvg += '<circle cx="' + node.x + '" cy="' + node.y + '" r="' + r + '" fill="' + fill + '" />';
        nodesSvg += '<text x="' + node.x + '" y="' + (node.y + 4) + '" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">' + node.label + '</text>';
        nodesSvg += '<text x="' + (node.x + 18) + '" y="' + (node.y + 4) + '" fill="' + (isHi ? '#2563EB' : textColor) + '" font-size="11.5" font-weight="' + (isHi ? '700' : '500') + '">#' + (leafId + 1) + ': ' + pathLabel + '</text>';
        nodesSvg += '</g>';
      } else {
        nodesSvg += '<g>';
        nodesSvg += '<circle cx="' + node.x + '" cy="' + node.y + '" r="' + r + '" fill="' + fill + '" />';
        nodesSvg += '<text x="' + node.x + '" y="' + (node.y + 4) + '" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="700">' + node.label + '</text>';
        nodesSvg += '</g>';
      }
    }
    drawSubtree(root, 0);

    const svgHtml = '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" width="100%" style="max-width:' + svgW + 'px;height:auto;">' +
      '<text x="' + startX + '" y="14" text-anchor="middle" fill="' + mutedColor + '" font-size="11" font-weight="700">จุดเริ่มต้น</text>' +
      edgesSvg + nodesSvg + '</svg>';

    const container = document.getElementById('tree-svg-container');
    container.innerHTML = svgHtml;
    container.querySelectorAll('.tree-leaf').forEach(function (g) {
      g.addEventListener('click', function () {
        const idx = parseInt(g.getAttribute('data-leaf'), 10);
        treeState.selectedLeaf = (treeState.selectedLeaf === idx) ? -1 : idx;
        renderTree();
      });
    });

    const infoEl = document.getElementById('tree-selected-info');
    if (sel >= 0 && paths[sel]) {
      infoEl.innerHTML = '<b>เส้นทางที่เลือก (วิธีที่ ' + (sel + 1) + '):</b> ' + paths[sel].join(' &rarr; ');
    } else {
      infoEl.textContent = 'คลิกที่จุดปลายกิ่งใดก็ได้ในแผนภาพต้นไม้ เพื่อไฮไลต์เส้นทางที่เลือก';
    }
  }

  document.querySelectorAll('[data-tree-rule]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      treeState.rule = btn.getAttribute('data-tree-rule');
      treeState.selectedLeaf = -1;
      document.querySelectorAll('[data-tree-rule]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderTree();
    });
  });

  document.querySelectorAll('[data-tree-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.getAttribute('data-tree-preset');
      const p = treePresets[key];
      treeState.preset = key;
      treeState.stages = p.stages;
      treeState.c1 = p.counts[0];
      treeState.c2 = p.counts[1];
      treeState.c3 = p.counts[2];
      treeState.selectedLeaf = -1;
      document.querySelectorAll('[data-tree-preset]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.querySelectorAll('[data-tree-stages]').forEach(function (b) {
        b.classList.toggle('active', parseInt(b.getAttribute('data-tree-stages'), 10) === treeState.stages);
      });
      renderTree();
    });
  });

  document.querySelectorAll('[data-code-rep]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      treeState.codeRep = btn.getAttribute('data-code-rep');
      treeState.selectedLeaf = -1;
      document.querySelectorAll('[data-code-rep]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderTree();
    });
  });

  document.querySelectorAll('[data-tree-stages]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      treeState.stages = parseInt(btn.getAttribute('data-tree-stages'), 10);
      treeState.selectedLeaf = -1;
      document.querySelectorAll('[data-tree-stages]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderTree();
    });
  });

  ['tree-s1', 'tree-s2', 'tree-s3'].forEach(function (id, idx) {
    document.getElementById(id).addEventListener('input', function (e) {
      const val = parseInt(e.target.value, 10);
      if (idx === 0) treeState.c1 = val;
      if (idx === 1) treeState.c2 = val;
      if (idx === 2) treeState.c3 = val;
      treeState.selectedLeaf = -1;
      renderTree();
    });
  });

  /* ============================================================
     SUB-LAB 2: PERMUTATIONS VS COMBINATIONS, CIRCULAR, REPETITION
     ============================================================ */
  document.querySelectorAll('[data-perm-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const tab = btn.getAttribute('data-perm-tab');
      document.querySelectorAll('[data-perm-tab]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.getElementById('perm-view-compare').style.display = tab === 'compare' ? 'block' : 'none';
      document.getElementById('perm-view-circular').style.display = tab === 'circular' ? 'block' : 'none';
      document.getElementById('perm-view-repeat').style.display = tab === 'repeat' ? 'block' : 'none';
      if (tab !== 'circular' && circTimer) {
        clearInterval(circTimer);
        circTimer = null;
        document.getElementById('btn-circ-auto').textContent = 'หมุนอัตโนมัติ';
      }
      if (tab === 'compare') renderComparePC();
      if (tab === 'circular') renderCircular();
      if (tab === 'repeat') renderRepetition();
    });
  });

  /* --- 2.1 Compare P(n,r) vs C(n,r) --- */
  const pcState = { n: 4, r: 2, set: 'letters', selectedCombKey: '' };
  const pcSets = lessonExamples.pcSets();

  function generatePerms(arr, r) {
    const res = [];
    function helper(cur, used) {
      if (cur.length === r) {
        res.push(cur.slice());
        return;
      }
      for (let i = 0; i < arr.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        cur.push(arr[i]);
        helper(cur, used);
        cur.pop();
        used[i] = false;
      }
    }
    helper([], {});
    return res;
  }

  function generateCombs(arr, r) {
    const res = [];
    function helper(start, cur) {
      if (cur.length === r) {
        res.push(cur.slice());
        return;
      }
      for (let i = start; i < arr.length; i++) {
        cur.push(arr[i]);
        helper(i + 1, cur);
        cur.pop();
      }
    }
    helper(0, []);
    return res;
  }

  function renderComparePC() {
    const rSlider = document.getElementById('pc-r');
    if (pcState.r > pcState.n) pcState.r = pcState.n;
    rSlider.max = pcState.n;
    rSlider.value = pcState.r;

    document.getElementById('pc-n-val').textContent = 'n = ' + pcState.n;
    document.getElementById('pc-r-val').textContent = 'r = ' + pcState.r;

    const items = pcSets[pcState.set].slice(0, pcState.n);
    const pVal = nPr(pcState.n, pcState.r);
    const cVal = nCr(pcState.n, pcState.r);
    const rFact = fact(pcState.r);

    document.getElementById('pc-p-count').textContent = formatInt(pVal) + ' วิธี';
    document.getElementById('pc-c-count').textContent = formatInt(cVal) + ' วิธี';

    renderTex(
      document.getElementById('pc-bridge-tex'),
      'C_{' + pcState.n + ',' + pcState.r + '} = \\frac{P_{' + pcState.n + ',' + pcState.r + '}}{' + pcState.r + '!} = \\frac{' + pVal + '}{' + rFact + '} = ' + cVal,
      false
    );
    renderTex(
      document.getElementById('pc-p-formula'),
      'P_{' + pcState.n + ',' + pcState.r + '} = \\frac{' + pcState.n + '!}{(' + pcState.n + '-' + pcState.r + ')!} = ' + pVal,
      false
    );
    renderTex(
      document.getElementById('pc-c-formula'),
      'C_{' + pcState.n + ',' + pcState.r + '} = \\binom{' + pcState.n + '}{' + pcState.r + '} = \\frac{' + pcState.n + '!}{(' + pcState.n + '-' + pcState.r + ')!' + pcState.r + '!} = ' + cVal,
      false
    );

    const combs = generateCombs(items, pcState.r);
    const perms = generatePerms(items, pcState.r);

    if (!pcState.selectedCombKey || !combs.some(function (c) { return c.slice().sort().join('|') === pcState.selectedCombKey; })) {
      pcState.selectedCombKey = combs.length ? combs[0].slice().sort().join('|') : '';
    }

    const cList = document.getElementById('pc-c-list');
    cList.innerHTML = combs.map(function (c) {
      const key = c.slice().sort().join('|');
      const hi = key === pcState.selectedCombKey ? ' highlighted' : '';
      return '<button type="button" class="outcome-pill' + hi + '" data-comb-key="' + key + '">{' + c.join(', ') + '}</button>';
    }).join('');

    cList.querySelectorAll('[data-comb-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        pcState.selectedCombKey = btn.getAttribute('data-comb-key');
        renderComparePC();
      });
    });

    const pList = document.getElementById('pc-p-list');
    const maxShow = 120;
    const shownPerms = perms.slice(0, maxShow);
    pList.innerHTML = shownPerms.map(function (p) {
      const key = p.slice().sort().join('|');
      const hi = key === pcState.selectedCombKey ? ' highlighted' : '';
      return '<button type="button" class="outcome-pill' + hi + '" data-perm-key="' + key + '">' + p.join('') + '</button>';
    }).join('') + (perms.length > maxShow ? '<span class="muted" style="padding:6px;">… แสดง ' + maxShow + ' จากทั้งหมด ' + perms.length + ' วิธี</span>' : '');

    pList.querySelectorAll('[data-perm-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        pcState.selectedCombKey = btn.getAttribute('data-perm-key');
        renderComparePC();
      });
    });
  }

  document.getElementById('pc-n').addEventListener('input', function (e) {
    pcState.n = parseInt(e.target.value, 10);
    pcState.selectedCombKey = '';
    renderComparePC();
  });
  document.getElementById('pc-r').addEventListener('input', function (e) {
    pcState.r = parseInt(e.target.value, 10);
    pcState.selectedCombKey = '';
    renderComparePC();
  });
  document.querySelectorAll('[data-pc-set]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      pcState.set = btn.getAttribute('data-pc-set');
      pcState.selectedCombKey = '';
      document.querySelectorAll('[data-pc-set]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderComparePC();
    });
  });

  /* --- 2.2 Circular Permutation Visualizer --- */
  const circState = { n: 5, mode: '2d', rot: 0, flipped: false };
  let circTimer = null;
  const circPalette = ['#2563EB', '#059669', '#D97706', '#7C3AED', '#E11D48', '#0891B2', '#4F46E5', '#EA580C'];
  const circNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  function renderCircular() {
    const n = circState.n;
    document.getElementById('circ-n-val').textContent = 'n = ' + n;
    document.getElementById('btn-circ-flip').style.display = circState.mode === '3d' ? 'inline-block' : 'none';

    const ways2d = fact(n - 1);
    const ways = circState.mode === '3d' ? Math.floor(ways2d / 2) : ways2d;

    const formulaTex = circState.mode === '3d'
      ? '\\frac{(' + n + '-1)!}{2} = \\frac{' + (n - 1) + '!}{2} = \\frac{' + formatInt(ways2d) + '}{2} = ' + formatInt(ways) + ' \\text{ วิธี}'
      : '(' + n + '-1)! = ' + (n - 1) + '! = ' + formatInt(ways) + ' \\text{ วิธี}';

    renderTex(document.getElementById('circ-formula-tex'), formulaTex, false);

    const modRot = ((circState.rot % n) + n) % n;
    const flipText = circState.flipped ? ' • พลิกด้านแล้ว (แบบเดิม!)' : '';
    document.getElementById('circ-rot-badge').textContent = 'หมุน ' + modRot + ' / ' + n + ' ตำแหน่ง' + flipText;

    document.getElementById('circ-explain').innerHTML = circState.mode === '2d'
      ? '<b>หลักคิดโต๊ะกลม:</b> ตรึงคนแรก (<b>A</b>) ไว้ 1 ตำแหน่งเพื่อเป็นจุดอ้างอิง จากนั้นเรียงอีก <b>' + (n - 1) + '</b> คนที่เหลือได้ <b>' + (n - 1) + '! = ' + formatInt(ways2d) + ' วิธี</b>'
      : '<b>หลักคิดพวงกุญแจ/กำไล (3 มิติ):</b> นอกจากหมุนแล้วจะซ้ำกัน ' + n + ' แบบ ยังสามารถ <b>พลิกกลับด้าน</b> ทำให้ตามเข็มกับทวนเข็มเป็นแบบเดียวกัน จึงต้องหาร 2 เหลือ <b>' + formatInt(ways) + ' วิธี</b>';

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const tableFill = isDark ? '#1E293B' : '#EFF6FF';
    const tableStroke = isDark ? '#3B82F6' : '#93C5FD';
    const textColor = isDark ? '#F8FAFC' : '#0F172A';
    const mutedColor = isDark ? '#94A3B8' : '#64748B';

    const cx = 190;
    const cy = 175;
    const R = 108;
    let svg = '<svg viewBox="0 0 380 350" width="100%" style="max-width:380px;height:auto;">';
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R - 26) + '" fill="' + tableFill + '" stroke="' + tableStroke + '" stroke-width="3" />';
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + tableStroke + '" stroke-dasharray="5 5" stroke-width="1.5" />';
    svg += '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" fill="' + textColor + '" font-size="14" font-weight="700">' +
      (circState.mode === '3d' ? 'วงกลม 3 มิติ' : 'โต๊ะกลม') + '</text>';
    svg += '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" fill="' + mutedColor + '" font-size="11.5">' +
      (circState.flipped ? 'ทวนเข็ม (พลิกด้าน)' : 'เรียงตามเข็ม') + '</text>';

    /* Seat numbers (fixed in room) */
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const sx = cx + (R + 34) * Math.cos(angle);
      const sy = cy + (R + 34) * Math.sin(angle);
      svg += '<text x="' + sx.toFixed(1) + '" y="' + (sy + 4).toFixed(1) + '" text-anchor="middle" fill="' + mutedColor + '" font-size="10.5" font-weight="600">ที่ ' + (i + 1) + '</text>';
    }

    /* People / beads */
    for (let i = 0; i < n; i++) {
      const posIdx = circState.flipped ? (((-i + circState.rot) % n) + n) % n : ((i + circState.rot) % n + n) % n;
      const angle = -Math.PI / 2 + (2 * Math.PI * posIdx) / n;
      const px = cx + R * Math.cos(angle);
      const py = cy + R * Math.sin(angle);
      const col = circPalette[i % circPalette.length];
      const isAnchor = i === 0;
      svg += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="21" fill="' + col + '" stroke="' + (isAnchor ? '#FBBF24' : '#FFFFFF') + '" stroke-width="' + (isAnchor ? '4' : '2.5') + '" />';
      svg += '<text x="' + px.toFixed(1) + '" y="' + (py + 5).toFixed(1) + '" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="700">' + circNames[i] + '</text>';
      if (isAnchor) {
        svg += '<text x="' + px.toFixed(1) + '" y="' + (py - 25).toFixed(1) + '" text-anchor="middle" fill="#D97706" font-size="10" font-weight="700">จุดตรึง</text>';
      }
    }
    svg += '</svg>';
    document.getElementById('circ-svg-container').innerHTML = svg;
  }

  document.getElementById('circ-n').addEventListener('input', function (e) {
    circState.n = parseInt(e.target.value, 10);
    circState.rot = 0;
    renderCircular();
  });
  document.querySelectorAll('[data-circ-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      circState.mode = btn.getAttribute('data-circ-mode');
      if (circState.mode === '2d') circState.flipped = false;
      document.querySelectorAll('[data-circ-mode]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderCircular();
    });
  });
  document.getElementById('btn-circ-cw').addEventListener('click', function () {
    circState.rot += 1;
    renderCircular();
  });
  document.getElementById('btn-circ-ccw').addEventListener('click', function () {
    circState.rot -= 1;
    renderCircular();
  });
  document.getElementById('btn-circ-flip').addEventListener('click', function () {
    circState.flipped = !circState.flipped;
    renderCircular();
  });
  document.getElementById('btn-circ-reset').addEventListener('click', function () {
    circState.rot = 0;
    circState.flipped = false;
    if (circTimer) {
      clearInterval(circTimer);
      circTimer = null;
      document.getElementById('btn-circ-auto').textContent = 'หมุนอัตโนมัติ';
    }
    renderCircular();
  });
  document.getElementById('btn-circ-auto').addEventListener('click', function () {
    const btn = document.getElementById('btn-circ-auto');
    if (circTimer) {
      clearInterval(circTimer);
      circTimer = null;
      btn.textContent = 'หมุนอัตโนมัติ';
    } else {
      btn.textContent = 'หยุดหมุน';
      circTimer = setInterval(function () {
        circState.rot += 1;
        renderCircular();
      }, 950);
    }
  });

  /* --- 2.3 Permutations with Repetition --- */
  const repColors = ['#2563EB', '#059669', '#D97706', '#7C3AED', '#E11D48', '#0891B2', '#4F46E5', '#65A30D'];

  function sampleUniquePerms(chars, limit) {
    const sorted = chars.slice().sort();
    const used = new Array(sorted.length).fill(false);
    const res = [];
    function bt(cur) {
      if (res.length >= limit) return;
      if (cur.length === sorted.length) {
        res.push(cur.join(''));
        return;
      }
      for (let i = 0; i < sorted.length; i++) {
        if (used[i]) continue;
        if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue;
        used[i] = true;
        cur.push(sorted[i]);
        bt(cur);
        cur.pop();
        used[i] = false;
        if (res.length >= limit) return;
      }
    }
    bt([]);
    return res;
  }

  function renderRepetition() {
    const raw = document.getElementById('rep-input').value.trim().toUpperCase().replace(/\s+/g, '');
    const chars = Array.from(raw || 'A').slice(0, 11);
    const n = chars.length;

    const freqMap = {};
    const order = [];
    chars.forEach(function (ch) {
      if (!freqMap[ch]) {
        freqMap[ch] = 0;
        order.push(ch);
      }
      freqMap[ch] += 1;
    });

    let denomBig = 1n;
    const denomTerms = [];
    order.forEach(function (ch) {
      const c = freqMap[ch];
      denomBig *= factBig(c);
      if (c > 1) denomTerms.push(c + '!');
    });
    const totalBig = factBig(n) / denomBig;
    const denomTex = denomTerms.length ? denomTerms.join(' \\cdot ') : '1!';
    const formulaTex = '\\frac{' + n + '!}{' + denomTex + '} = ' + totalBig.toLocaleString('th-TH');

    renderTex(document.getElementById('rep-formula-tex'), formulaTex, false);
    document.getElementById('rep-total-val').textContent = totalBig.toLocaleString('th-TH') + ' วิธี';

    const colorMap = {};
    order.forEach(function (ch, idx) {
      colorMap[ch] = repColors[idx % repColors.length];
    });

    document.getElementById('rep-freq-list').innerHTML = order.map(function (ch) {
      return '<span class="chip" style="border-color:' + colorMap[ch] + ';color:' + colorMap[ch] + ';cursor:default;">' + ch + ' : ' + freqMap[ch] + ' ตัว</span>';
    }).join('');

    document.getElementById('rep-tiles').innerHTML = chars.map(function (ch) {
      return '<div class="letter-tile" style="background:' + colorMap[ch] + ';">' + ch + '</div>';
    }).join('');

    const samples = sampleUniquePerms(chars, 36);
    document.getElementById('rep-sample-note').textContent =
      totalBig > 36n ? 'แสดงตัวอย่าง 36 จาก ' + totalBig.toLocaleString('th-TH') + ' คำ' : 'แสดงครบทุกคำ (' + samples.length + ' คำ)';
    document.getElementById('rep-samples').innerHTML = samples.map(function (w) {
      return '<span class="outcome-pill" style="cursor:default;">' + w + '</span>';
    }).join('');
  }

  document.getElementById('rep-input').addEventListener('input', renderRepetition);
  document.querySelectorAll('[data-rep-word]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.getElementById('rep-input').value = btn.getAttribute('data-rep-word');
      document.querySelectorAll('[data-rep-word]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderRepetition();
    });
  });

  /* ============================================================
     SUB-LAB 3: PASCAL'S TRIANGLE & BINOMIAL THEOREM
     ============================================================ */
  const pascalState = { n: 5, r: 2, selRow: 5, selCol: 2, sign: '+' };

  function renderPascal() {
    const n = pascalState.n;
    if (pascalState.r > n) pascalState.r = n;
    if (pascalState.selRow > n) {
      pascalState.selRow = n;
      pascalState.selCol = Math.min(pascalState.selCol, n);
    }

    const rSlider = document.getElementById('pascal-r');
    rSlider.max = n;
    rSlider.value = pascalState.r;

    document.getElementById('pascal-n-val').textContent = 'n = ' + n;
    document.getElementById('pascal-r-val').textContent = 'r = ' + pascalState.r + ' (พจน์ที่ ' + (pascalState.r + 1) + ')';
    document.getElementById('pascal-row-sum').textContent = 'ผลบวกแถว = ' + Math.pow(2, n);
    document.getElementById('pascal-prop-n').textContent = n;

    const triEl = document.getElementById('pascal-triangle');
    let html = '';
    for (let row = 0; row <= n; row++) {
      html += '<div class="pascal-row"><span class="pascal-row-label">n=' + row + '</span>';
      for (let col = 0; col <= row; col++) {
        const val = nCr(row, col);
        let cls = 'pascal-cell';
        if (row === n) cls += ' active-row';
        if (row === pascalState.selRow && col === pascalState.selCol) {
          cls += ' selected';
        } else if (pascalState.selRow > 0 && row === pascalState.selRow - 1) {
          if (col === pascalState.selCol - 1) cls += ' parent-left';
          if (col === pascalState.selCol) cls += ' parent-right';
        }
        html += '<button type="button" class="' + cls + '" data-pr="' + row + '" data-pc="' + col + '" title="C(' + row + ',' + col + ')">' + val + '</button>';
      }
      html += '</div>';
    }
    triEl.innerHTML = html;

    triEl.querySelectorAll('.pascal-cell').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const pr = parseInt(btn.getAttribute('data-pr'), 10);
        const pc = parseInt(btn.getAttribute('data-pc'), 10);
        pascalState.selRow = pr;
        pascalState.selCol = pc;
        if (pr === pascalState.n) {
          pascalState.r = pc;
        }
        renderPascal();
      });
    });

    /* Pascal Identity Box */
    const sr = pascalState.selRow;
    const sc = pascalState.selCol;
    const curVal = nCr(sr, sc);
    if (sr > 0 && sc > 0 && sc < sr) {
      const leftV = nCr(sr - 1, sc - 1);
      const rightV = nCr(sr - 1, sc);
      renderTex(
        document.getElementById('pascal-identity-box'),
        '\\binom{' + sr + '}{' + sc + '} = \\binom{' + (sr - 1) + '}{' + (sc - 1) + '} + \\binom{' + (sr - 1) + '}{' + sc + '} \\iff ' + curVal + ' = ' + leftV + ' + ' + rightV,
        true
      );
    } else {
      renderTex(
        document.getElementById('pascal-identity-box'),
        '\\binom{' + sr + '}{' + sc + '} = ' + curVal + ' \\quad (\\text{ขอบของสามเหลี่ยมปาสคาลมีค่าเป็น } 1 \\text{ เสมอ})',
        true
      );
    }

    /* Binomial Expansion */
    const terms = [];
    for (let k = 0; k <= n; k++) {
      const coeff = nCr(n, k);
      const powA = n - k;
      const powB = k;
      let signStr = '';
      if (k > 0) {
        signStr = (pascalState.sign === '-' && k % 2 === 1) ? ' - ' : ' + ';
      }
      let part = '';
      if (coeff > 1 || (powA === 0 && powB === 0)) part += coeff;
      if (powA === 1) part += 'a';
      else if (powA > 1) part += 'a^{' + powA + '}';
      if (powB === 1) part += 'b';
      else if (powB > 1) part += 'b^{' + powB + '}';
      if (k === pascalState.r) {
        terms.push(signStr + '\\color{#2563EB}{\\boxed{' + part + '}}');
      } else {
        terms.push(signStr + part);
      }
    }
    const lhs = '(a ' + pascalState.sign + ' b)^{' + n + '} = ';
    renderTex(document.getElementById('binom-expansion-tex'), lhs + terms.join(''), true);

    /* General Term */
    const r = pascalState.r;
    const coeffR = nCr(n, r);
    const signFactor = (pascalState.sign === '-' && r % 2 === 1) ? '-' : '';
    const bSymbol = pascalState.sign === '-' ? '(-b)' : 'b';
    let cleanTerm = signFactor + (coeffR > 1 || (n - r === 0 && r === 0) ? coeffR : '');
    if (n - r === 1) cleanTerm += 'a';
    else if (n - r > 1) cleanTerm += 'a^{' + (n - r) + '}';
    if (r === 1) cleanTerm += 'b';
    else if (r > 1) cleanTerm += 'b^{' + r + '}';

    const genTex = 'T_{' + (r + 1) + '} = \\binom{' + n + '}{' + r + '} a^{' + (n - r) + '} ' + bSymbol + '^{' + r + '} = ' + cleanTerm;
    renderTex(document.getElementById('binom-general-tex'), genTex, true);

    /* Properties */
    const symCol = n - r;
    const propTex = '\\sum_{k=0}^{' + n + '} \\binom{' + n + '}{k} = 2^{' + n + '} = ' + Math.pow(2, n) +
      ' \\quad , \\quad \\binom{' + n + '}{' + r + '} = \\binom{' + n + '}{' + symCol + '} = ' + coeffR;
    renderTex(document.getElementById('pascal-props-tex'), propTex, false);
  }

  document.getElementById('pascal-n').addEventListener('input', function (e) {
    pascalState.n = parseInt(e.target.value, 10);
    pascalState.selRow = pascalState.n;
    pascalState.selCol = Math.min(pascalState.r, pascalState.n);
    renderPascal();
  });
  document.getElementById('pascal-r').addEventListener('input', function (e) {
    pascalState.r = parseInt(e.target.value, 10);
    pascalState.selRow = pascalState.n;
    pascalState.selCol = pascalState.r;
    renderPascal();
  });
  document.querySelectorAll('[data-binom-sign]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      pascalState.sign = btn.getAttribute('data-binom-sign');
      document.querySelectorAll('[data-binom-sign]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderPascal();
    });
  });

  /* ============================================================
     MODE 2: CLASSROOM QUIZ (PARAMETRIC + CURATED BANK)
     ============================================================ */
  const quizGenerators = [
    {
      cat: 'mult',
      label: 'กฎการคูณ/สร้างเลข',
      make: function () {
        const dCount = [5, 6, 7][Math.floor(Math.random() * 3)];
        const digits = ['1', '2', '3', '4', '5', '6', '7'].slice(0, dCount);
        const evens = digits.filter(function (d) { return parseInt(d, 10) % 2 === 0; }).length;
        const ans = evens * (dCount - 1) * (dCount - 2);
        return {
          q: 'จากเลขโดด $' + digits.join(', ') + '$ ต้องการสร้าง <b>จำนวนคู่ 3 หลัก</b> โดยแต่ละหลักห้ามใช้เลขซ้ำกัน จะสร้างได้ทั้งหมดกี่จำนวน?',
          hint: 'เริ่มเลือก <b>หลักหน่วย</b> ก่อนเพื่อให้เป็นจำนวนคู่ แล้วจึงเลือกหลักร้อยและหลักสิบ',
          sol: '1. เลือกหลักหน่วย (ต้องเป็นเลขคู่): ได้ $' + evens + '$ วิธี<br>' +
               '2. เลือกหลักร้อย (เหลือจากทั้งหมด): ได้ $' + (dCount - 1) + '$ วิธี<br>' +
               '3. เลือกหลักสิบ (เหลืออีก): ได้ $' + (dCount - 2) + '$ วิธี<br>' +
               '<b>คำตอบ:</b> $' + evens + ' \\times ' + (dCount - 1) + ' \\times ' + (dCount - 2) + ' = ' + formatInt(ans) + '$ จำนวน'
        };
      }
    },
    {
      cat: 'mult',
      label: 'กฎการคูณ/สร้างเลข',
      make: function () {
        const shirts = 3 + Math.floor(Math.random() * 4);
        const pants = 2 + Math.floor(Math.random() * 4);
        const shoes = 2 + Math.floor(Math.random() * 3);
        const ans = shirts * pants * shoes;
        return {
          q: 'นักเรียนคนหนึ่งมีเสื้อ $' + shirts + '$ ตัว กางเกง $' + pants + '$ ตัว และรองเท้า $' + shoes + '$ คู่ จะแต่งตัวได้ทั้งหมดกี่แบบที่แตกต่างกัน?',
          hint: 'การแต่งตัวต้องเลือกครบทั้ง 3 ขั้นตอนต่อเนื่องกัน ใช้กฎการคูณ',
          sol: 'เลือกเสื้อ $\\times$ เลือกกางเกง $\\times$ เลือกรองเท้า<br>' +
               '<b>คำตอบ:</b> $' + shirts + ' \\times ' + pants + ' \\times ' + shoes + ' = ' + formatInt(ans) + '$ แบบ'
        };
      }
    },
    {
      cat: 'line',
      label: 'แถวตรง (ติด/แยก)',
      make: function () {
        const total = 5 + Math.floor(Math.random() * 3);
        const tied = 2;
        const groups = total - tied + 1;
        const ans = fact(groups) * fact(tied);
        return {
          q: 'มีนักเรียน $' + total + '$ คน ยืนเรียงแถวหน้ากระดานถ่ายรูป โดยมีเพื่อนสนิท $2$ คนต้องการ <b>ยืนติดกันเสมอ</b> จะจัดแถวได้ทั้งหมดกี่วิธี?',
          hint: 'ใช้เทคนิค <b>มัดรวม</b> เพื่อนสนิท 2 คนเป็น 1 ก้อน แล้วคูณด้วยวิธีสลับกันเองในมัด',
          sol: '1. มัดเพื่อนสนิท 2 คนรวมเป็น 1 ก้อน จะเหลือเรียงทั้งหมด $' + groups + '$ ก้อน ได้ $' + groups + '! = ' + formatInt(fact(groups)) + '$ วิธี<br>' +
               '2. เพื่อนสนิท 2 คนสลับที่กันเองในมัดได้ $2! = 2$ วิธี<br>' +
               '<b>คำตอบ:</b> $' + groups + '! \\times 2! = ' + formatInt(ans) + '$ วิธี'
        };
      }
    },
    {
      cat: 'line',
      label: 'แถวตรง (ติด/แยก)',
      make: function () {
        const boys = 3 + Math.floor(Math.random() * 2);
        const girls = 2 + Math.floor(Math.random() * 2);
        const slots = boys + 1;
        const ans = fact(boys) * nPr(slots, girls);
        return {
          q: 'จัดนักเรียนชาย $' + boys + '$ คน และหญิง $' + girls + '$ คน ยืนเรียงแถวตรง โดย <b>ห้ามนักเรียนหญิงยืนติดกัน</b> จะจัดได้กี่วิธี?',
          hint: 'เรียงนักเรียนชายก่อน จะเกิดช่องว่าง $' + slots + '$ ช่อง แล้วนำนักเรียนหญิงไปแทรกในช่องว่าง',
          sol: '1. เรียงนักเรียนชาย $' + boys + '$ คน ได้ $' + boys + '! = ' + formatInt(fact(boys)) + '$ วิธี (เกิดช่องว่าง $' + slots + '$ ช่อง)<br>' +
               '2. นำนักเรียนหญิง $' + girls + '$ คนแทรกลงใน $' + slots + '$ ช่อง ได้ $P_{' + slots + ',' + girls + '} = ' + formatInt(nPr(slots, girls)) + '$ วิธี<br>' +
               '<b>คำตอบ:</b> $' + boys + '! \\times P_{' + slots + ',' + girls + '} = ' + formatInt(ans) + '$ วิธี'
        };
      }
    },
    {
      cat: 'circle',
      label: 'วงกลม',
      make: function () {
        const n = 5 + Math.floor(Math.random() * 3);
        const ans = fact(n - 1);
        return {
          q: 'จัดคน $' + n + '$ คน นั่งรับประทานอาหารรอบโต๊ะกลม จะจัดได้ทั้งหมดกี่วิธีที่แตกต่างกัน?',
          hint: 'เรียงสับเปลี่ยนเชิงวงกลม 2 มิติ ใช้สูตร $(n-1)!$',
          sol: 'ตรึงคนแรกเป็นจุดอ้างอิง เรียงอีก $' + (n - 1) + '$ คนที่เหลือรอบโต๊ะกลม<br>' +
               '<b>คำตอบ:</b> $(' + n + '-1)! = ' + (n - 1) + '! = ' + formatInt(ans) + '$ วิธี'
        };
      }
    },
    {
      cat: 'circle',
      label: 'วงกลม',
      make: function () {
        const n = 5 + Math.floor(Math.random() * 3);
        const ans = Math.floor(fact(n - 1) / 2);
        return {
          q: 'นำลูกปัดสีต่างกัน $' + n + '$ เม็ด มาร้อยเป็น <b>กำไลข้อมือ</b> จะร้อยได้ทั้งหมดกี่แบบที่แตกต่างกัน?',
          hint: 'กำไลข้อมือสามารถพลิกกลับด้านได้ (วงกลม 3 มิติ) จึงต้องหารด้วย 2',
          sol: 'ใช้สูตรเรียงเชิงวงกลมแบบพลิกได้ $\\dfrac{(n-1)!}{2}$<br>' +
               '<b>คำตอบ:</b> $\\dfrac{(' + n + '-1)!}{2} = \\dfrac{' + formatInt(fact(n - 1)) + '}{2} = ' + formatInt(ans) + '$ แบบ'
        };
      }
    },
    {
      cat: 'comb',
      label: 'จัดหมู่/กรรมการ',
      make: function () {
        const men = 5 + Math.floor(Math.random() * 3);
        const women = 4 + Math.floor(Math.random() * 3);
        const ans = nCr(men, 2) * nCr(women, 2);
        return {
          q: 'ต้องการเลือกคณะกรรมการ $4$ คน จากผู้ชาย $' + men + '$ คน และผู้หญิง $' + women + '$ คน โดยให้มี <b>ชาย 2 คน และหญิง 2 คน</b> จะเลือกได้กี่วิธี?',
          hint: 'การเลือกคณะกรรมการที่ไม่มีตำแหน่ง ลำดับไม่สำคัญ ให้ใช้การจัดหมู่ $C_{n,r}$ แล้วคูณกัน',
          sol: '1. เลือกชาย 2 คนจาก ' + men + ' คน: $\\binom{' + men + '}{2} = ' + nCr(men, 2) + '$ วิธี<br>' +
               '2. เลือกหญิง 2 คนจาก ' + women + ' คน: $\\binom{' + women + '}{2} = ' + nCr(women, 2) + '$ วิธี<br>' +
               '<b>คำตอบ:</b> $' + nCr(men, 2) + ' \\times ' + nCr(women, 2) + ' = ' + formatInt(ans) + '$ วิธี'
        };
      }
    },
    {
      cat: 'comb',
      label: 'จัดหมู่/กรรมการ',
      make: function () {
        const pts = 6 + Math.floor(Math.random() * 5);
        const ans = nCr(pts, 3);
        return {
          q: 'กำหนดจุด $' + pts + '$ จุดบนเส้นรอบวงของวงกลมวงหนึ่ง จะสร้าง <b>รูปสามเหลี่ยม</b> ที่มีจุดยอดเป็นจุดเหล่านี้ได้ทั้งหมดกี่รูป?',
          hint: 'รูปสามเหลี่ยม 1 รูปเกิดจากการเลือกจุด 3 จุด โดยลำดับการเลือกจุดไม่สำคัญ',
          sol: 'เลือกจุด 3 จุดจาก ' + pts + ' จุดบนเส้นรอบวง (ไม่มี 3 จุดใดอยู่บนเส้นตรงเดียวกัน)<br>' +
               '<b>คำตอบ:</b> $\\binom{' + pts + '}{3} = \\dfrac{' + pts + '!}{' + (pts - 3) + '!3!} = ' + formatInt(ans) + '$ รูป'
        };
      }
    },
    {
      cat: 'binom',
      label: 'ทวินาม',
      make: function () {
        const n = 5 + Math.floor(Math.random() * 3);
        const k = 2;
        const c = 2 + Math.floor(Math.random() * 2);
        const r = n - k;
        const combVal = nCr(n, r);
        const powC = Math.pow(c, r);
        const ans = combVal * powC;
        return {
          q: 'จงหา <b>สัมประสิทธิ์ของ $x^{' + k + '}$</b> จากการกระจาย $(x + ' + c + ')^{' + n + '}$',
          hint: 'ใช้สูตรพจน์ทั่วไป $T_{r+1} = \\binom{n}{r} x^{n-r} (' + c + ')^r$ แล้วเทียบเลขชี้กำลัง $n - r = ' + k + '$',
          sol: 'จาก $T_{r+1} = \\binom{' + n + '}{r} x^{' + n + '-r} (' + c + ')^r$ ต้องการ $' + n + ' - r = ' + k + ' \\Rightarrow r = ' + r + '$<br>' +
               'สัมประสิทธิ์คือ $\\binom{' + n + '}{' + r + '} \\cdot ' + c + '^{' + r + '} = ' + combVal + ' \\times ' + powC + '$<br>' +
               '<b>คำตอบ:</b> $' + formatInt(ans) + '$'
        };
      }
    },
    {
      cat: 'binom',
      label: 'ทวินาม',
      make: function () {
        const n = [4, 6][Math.floor(Math.random() * 2)];
        const r = n / 2;
        const a = 2;
        const combVal = nCr(n, r);
        const powA = Math.pow(a, n - r);
        const ans = combVal * powA;
        return {
          q: 'จงหา <b>พจน์กลาง</b> จากการกระจาย $(' + a + 'x + y)^{' + n + '}$',
          hint: 'เมื่อ $n = ' + n + '$ เป็นเลขคู่ มีทั้งหมด $' + (n + 1) + '$ พจน์ พจน์กลางคือพจน์ที่ $' + (r + 1) + '$ (ใช้ $r = ' + r + '$)',
          sol: 'พจน์กลางคือ $T_{' + (r + 1) + '} = \\binom{' + n + '}{' + r + '} (' + a + 'x)^{' + (n - r) + '} y^{' + r + '}$<br>' +
               '$= ' + combVal + ' \\cdot (' + powA + ' x^{' + (n - r) + '}) y^{' + r + '}$<br>' +
               '<b>คำตอบ:</b> $' + formatInt(ans) + ' x^{' + (n - r) + '} y^{' + r + '}$'
        };
      }
    }
  ];

  const quizState = lessonExamples.quizState();

  function nextQuizQuestion() {
    const pool = quizState.cat === 'all'
      ? quizGenerators
      : quizGenerators.filter(function (g) { return g.cat === quizState.cat; });
    const picked = pool[Math.floor(Math.random() * pool.length)];
    quizState.current = { label: picked.label, data: picked.make() };
    quizState.revealed = false;
    quizState.hintShown = false;
    quizState.count += 1;
    renderQuiz();
  }

  function renderQuiz() {
    if (!quizState.current) {
      nextQuizQuestion();
      return;
    }
    document.getElementById('quiz-tag').textContent = quizState.current.label;
    document.getElementById('quiz-counter').textContent = 'ข้อที่ ' + quizState.count + ' • เฉลยแล้ว ' + quizState.solved + ' ข้อ';

    const probEl = document.getElementById('quiz-problem');
    probEl.innerHTML = quizState.current.data.q;

    const hintEl = document.getElementById('quiz-hint');
    hintEl.innerHTML = '<b>คำใบ้:</b> ' + quizState.current.data.hint;
    hintEl.classList.toggle('visible', quizState.hintShown);
    document.getElementById('btn-quiz-hint').textContent = quizState.hintShown ? 'ซ่อนคำใบ้' : 'แสดงคำใบ้';

    const ansEl = document.getElementById('quiz-answer');
    ansEl.innerHTML = '<div style="font-weight:700;color:var(--emerald);margin-bottom:6px;">วิธีทำและเฉลย</div>' + quizState.current.data.sol;
    ansEl.classList.toggle('visible', quizState.revealed);
    document.getElementById('quiz-hidden-box').style.display = quizState.revealed ? 'none' : 'block';
    document.getElementById('btn-quiz-reveal').textContent = quizState.revealed ? 'ซ่อนคำตอบ (Space)' : 'เฉลยคำตอบ (Space)';

    renderAutoMath(document.getElementById('mode-quiz'));
  }

  function toggleQuizReveal() {
    if (!quizState.current) return;
    if (!quizState.revealed) {
      quizState.solved += 1;
    }
    quizState.revealed = !quizState.revealed;
    renderQuiz();
  }

  document.getElementById('btn-quiz-reveal').addEventListener('click', toggleQuizReveal);
  document.getElementById('btn-quiz-hint').addEventListener('click', function () {
    quizState.hintShown = !quizState.hintShown;
    renderQuiz();
  });
  document.getElementById('btn-quiz-random').addEventListener('click', nextQuizQuestion);

  document.querySelectorAll('[data-quiz-cat]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      quizState.cat = btn.getAttribute('data-quiz-cat');
      document.querySelectorAll('[data-quiz-cat]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      nextQuizQuestion();
    });
  });

  /* Keyboard Shortcuts for Classroom Quiz */
  document.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (activeMode !== 'quiz') return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggleQuizReveal();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      nextQuizQuestion();
    }
  });

  /* ---------- Initial Render ---------- */
  function initAll() {
    renderTree();
    renderComparePC();
    renderCircular();
    renderRepetition();
    renderPascal();
    nextQuizQuestion();
    renderAutoMath(document.body);
  }

  window.addEventListener('load', initAll);
  if (document.readyState === 'complete') {
    initAll();
  }
})();

window.KruLessonLoaded = true;
