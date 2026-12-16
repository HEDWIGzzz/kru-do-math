(function () {
  'use strict';

  /* =======================================================
     SAFE STORAGE & MATH HELPERS
     ======================================================= */
  function storageGet(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      // ignore storage errors in restricted environments
    }
  }

  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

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
        // fallback to plain text below
      }
    }
    el.textContent = tex;
  }

  function renderAllInlineKatex(root) {
    const scope = root || document;
    const nodes = scope.querySelectorAll('.katex-inline[data-tex]');
    nodes.forEach(function (node) {
      renderTex(node, node.getAttribute('data-tex'), false);
    });
  }

  function buildProbLatex(ne, ns) {
    if (ns <= 0) return 'P(E) = 0';
    if (ne === 0) return 'P(E) = \\frac{0}{' + ns + '} = 0';
    if (ne === ns) return 'P(E) = \\frac{' + ns + '}{' + ns + '} = 1';
    const d = gcd(ne, ns);
    const sn = ne / d;
    const sd = ns / d;
    if (d > 1) {
      return 'P(E) = \\frac{' + ne + '}{' + ns + '} = \\frac{' + sn + '}{' + sd + '}';
    }
    return 'P(E) = \\frac{' + ne + '}{' + ns + '}';
  }

  let toastTimer = null;
  function showToast(msg) {
    const toastEl = document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2600);
  }

  /* =======================================================
     APP GLOBAL STATE
     ======================================================= */
  const state = {
    topic: '41',
    step: 1,
    theme: storageGet('kru-do-math:theme', 'light'),
    fontScaleIdx: Number(storageGet('krudomath_prob_font_idx', '0')) || 0,
    // 4.1 state
    selectedCardId: 'c1',
    cardGuesses: {},   // cardId -> 0..1
    cardRevealed: {},  // cardId -> boolean
    // 4.2 state
    expType: 'coins',  // 'coins' | 'dice' | 'balls'
    coinCount: 2,      // 2 | 3
    ballReplace: true, // true | false
    activePresetId: 'atleast1H',
    customSelection: new Set(),
    useCustomSelection: false,
    // 4.3 state
    simScenarioId: 'coin1',
    simN: 0,
    simHits: 0,
    simHistory: [],    // array of { n, freq }
    simRecent: [],     // array of { label, hit }
    // Quiz state per topic
    quizIndex: { '41': 0, '42': 0, '43': 0 },
    quizRevealed: { '41': false, '42': false, '43': false }
  };

  const FONT_SCALES = [
    { val: 1, label: '100%' },
    { val: 1.15, label: '115%' },
    { val: 1.3, label: '130%' }
  ];

  /* =======================================================
     QUIZ DATA (STEP 2 FOR ALL 3 TABS)
     ======================================================= */
  const {QUIZ_DATA, SCALE_CARDS, COIN_PRESETS, DICE_PRESETS, BALLS, BALL_PRESETS, SIM_SCENARIOS} = lessonData();

  /* =======================================================
     UI NAVIGATION: THEME, FONT, FULLSCREEN, TABS, STEPS
     ======================================================= */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const btn = document.getElementById('btnTheme');
    if (btn) {
      btn.textContent = state.theme === 'dark' ? '☀️ โหมดสว่าง' : '🌙 โหมดมืด';
    }
    drawLlnChart();
  }

  function applyFontScale() {
    const cfg = FONT_SCALES[state.fontScaleIdx % FONT_SCALES.length];
    document.documentElement.style.setProperty('--font-scale', String(cfg.val));
    const lbl = document.getElementById('fontScaleLabel');
    if (lbl) lbl.textContent = cfg.label;
  }

  function updateTopicAndStepUI() {
    ['41', '42', '43'].forEach(function (t) {
      const sec = document.getElementById('topic-' + t);
      const tabBtn = document.getElementById('tabBtn-' + t);
      const active = state.topic === t;
      if (sec) sec.classList.toggle('hidden', !active);
      if (tabBtn) tabBtn.classList.toggle('active', active);

      [1, 2, 3].forEach(function (s) {
        const panel = document.getElementById('t' + t + '-step-' + s);
        if (panel) panel.classList.toggle('hidden', !(active && state.step === s));
      });
    });

    [1, 2, 3].forEach(function (s) {
      const pill = document.getElementById('stepBtn-' + s);
      if (pill) pill.classList.toggle('active', state.step === s);
    });

    if (state.step === 2) {
      renderQuizPanel(state.topic);
    }
    if (state.topic === '43' && state.step === 1) {
      requestAnimationFrame(drawLlnChart);
    }
    renderAllInlineKatex(document.getElementById('topic-' + state.topic));
  }

  /* =======================================================
     TAB 4.1 IMPLEMENTATION: PROBABILITY SCALE
     ======================================================= */
  function getScaleLevelText(v) {
    if (v <= 0.03) return 'เป็นไปไม่ได้ (0)';
    if (v < 0.42) return 'มีโอกาสน้อย';
    if (v <= 0.58) return 'ครึ่งๆ (ประมาณ 0.5)';
    if (v < 0.97) return 'มีโอกาสมาก';
    return 'เกิดขึ้นแน่นอน (1)';
  }

  function renderScaleCards() {
    const grid = document.getElementById('eventCardsGrid');
    if (!grid) return;
    grid.innerHTML = '';

    SCALE_CARDS.forEach(function (card) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'event-card' +
        (state.selectedCardId === card.id ? ' selected' : '') +
        (state.cardRevealed[card.id] ? ' checked-ok' : '');

      const guessed = state.cardGuesses[card.id];
      const revealed = state.cardRevealed[card.id];
      let statusHtml = '<span class="event-status">ยังไม่วาง</span>';
      if (revealed) {
        statusHtml = '<span class="event-status revealed">เฉลยแล้ว (' + card.actual.toFixed(2) + ')</span>';
      } else if (typeof guessed === 'number') {
        statusHtml = '<span class="event-status placed">ทายไว้: ' + guessed.toFixed(2) + '</span>';
      }

      btn.innerHTML =
        '<div class="event-card-top">' +
          '<span class="event-code">' + card.code + '</span>' +
          statusHtml +
        '</div>' +
        '<div class="event-text">' + card.text + '</div>';

      btn.addEventListener('click', function () {
        state.selectedCardId = card.id;
        renderScaleCards();
        updateScaleVisuals();
      });
      grid.appendChild(btn);
    });
  }

  function updateScaleVisuals() {
    const card = SCALE_CARDS.find(function (c) { return c.id === state.selectedCardId; }) || SCALE_CARDS[0];
    const guess = state.cardGuesses[card.id];
    const revealed = Boolean(state.cardRevealed[card.id]);

    const pinGuess = document.getElementById('pinGuess');
    const pinGuessLabel = document.getElementById('pinGuessLabel');
    const pinActual = document.getElementById('pinActual');
    const pinActualLabel = document.getElementById('pinActualLabel');
    const titleEl = document.getElementById('scaleSelectedTitle');
    const detailEl = document.getElementById('scaleSelectedDetail');
    const mathBadge = document.getElementById('scaleMathBadge');
    const trackArea = document.getElementById('scaleTrackArea');

    if (typeof guess === 'number') {
      pinGuess.classList.remove('hidden');
      pinGuess.style.left = (guess * 100).toFixed(1) + '%';
      pinGuessLabel.textContent = 'ทาย: ' + guess.toFixed(2);
      trackArea.setAttribute('aria-valuenow', guess.toFixed(2));
    } else {
      pinGuess.classList.add('hidden');
    }

    if (revealed) {
      pinActual.classList.remove('hidden');
      pinActual.style.left = (card.actual * 100).toFixed(1) + '%';
      pinActualLabel.textContent = 'จริง: ' + card.actual.toFixed(2);
    } else {
      pinActual.classList.add('hidden');
    }

    titleEl.textContent = card.code + ': ' + card.text;

    if (revealed) {
      let accuracyText = '';
      if (typeof guess === 'number') {
        const diff = Math.abs(guess - card.actual);
        accuracyText = diff <= 0.12 ? ' 🎯 ทายใกล้เคียงมาก! ' : ' (ต่างจากค่าจริง ' + diff.toFixed(2) + ') ';
      }
      detailEl.textContent = 'ระดับ: ' + card.level + ' — ' + card.reason + accuracyText;
      renderTex(mathBadge, card.tex, false);
    } else if (typeof guess === 'number') {
      detailEl.textContent = 'ตำแหน่งที่ทาย: ' + guess.toFixed(2) + ' (' + getScaleLevelText(guess) + ') — กดปุ่ม "เฉลยตำแหน่งการ์ดนี้" เพื่อตรวจคำตอบ';
      mathBadge.textContent = '';
    } else {
      detailEl.textContent = 'แตะหรือลากบนเส้นสเกลสีรุ้งด้านบนเพื่อวางตำแหน่งคำทายของการ์ดนี้';
      mathBadge.textContent = '';
    }
  }

  function setupScaleInteraction() {
    const track = document.getElementById('scaleTrackArea');
    if (!track) return;
    let dragging = false;

    function setFromPointer(clientX) {
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      let ratio = (clientX - rect.left) / rect.width;
      ratio = Math.max(0, Math.min(1, ratio));
      ratio = Math.round(ratio * 20) / 20; // snap to 0.05 steps for clean classroom use
      state.cardGuesses[state.selectedCardId] = ratio;
      renderScaleCards();
      updateScaleVisuals();
    }

    track.addEventListener('pointerdown', function (e) {
      dragging = true;
      track.setPointerCapture(e.pointerId);
      setFromPointer(e.clientX);
    });

    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      setFromPointer(e.clientX);
    });

    track.addEventListener('pointerup', function (e) {
      dragging = false;
      try { track.releasePointerCapture(e.pointerId); } catch (err) {}
    });

    track.addEventListener('keydown', function (e) {
      const cur = typeof state.cardGuesses[state.selectedCardId] === 'number'
        ? state.cardGuesses[state.selectedCardId]
        : 0.5;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        state.cardGuesses[state.selectedCardId] = Math.min(1, Math.round((cur + 0.05) * 20) / 20);
        renderScaleCards();
        updateScaleVisuals();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        state.cardGuesses[state.selectedCardId] = Math.max(0, Math.round((cur - 0.05) * 20) / 20);
        renderScaleCards();
        updateScaleVisuals();
      }
    });
  }

  /* =======================================================
     TAB 4.2 IMPLEMENTATION: SAMPLE SPACE & EVENTS
     ======================================================= */
  function getCoinOutcomes(n) {
    if (n === 2) return ['HH', 'HT', 'TH', 'TT'];
    return ['HHH', 'HHT', 'HTH', 'HTT', 'THH', 'THT', 'TTH', 'TTT'];
  }

  function getCurrentExperimentSummary() {
    let outcomes = [];
    let matched = [];
    let note = '';

    if (state.expType === 'coins') {
      outcomes = getCoinOutcomes(state.coinCount);
      const presets = COIN_PRESETS[state.coinCount];
      const preset = presets.find(function (p) { return p.id === state.activePresetId; });
      outcomes.forEach(function (o) {
        const isHit = state.useCustomSelection
          ? state.customSelection.has(o)
          : (preset ? preset.fn(o) : false);
        if (isHit) matched.push(o);
      });
      note = 'โยนเหรียญ ' + state.coinCount + ' เหรียญ แต่ละเหรียญออกได้ 2 หน้า (H = หัว, T = ก้อย) จึงมีผลลัพธ์ทั้งหมด 2^' + state.coinCount + ' = ' + outcomes.length + ' แบบ (คลิกที่ผลลัพธ์ปลายกิ่งเพื่อเลือกเองได้)';
    } else if (state.expType === 'dice') {
      const preset = DICE_PRESETS.find(function (p) { return p.id === state.activePresetId; });
      for (let a = 1; a <= 6; a++) {
        for (let b = 1; b <= 6; b++) {
          const key = '(' + a + ',' + b + ')';
          outcomes.push(key);
          const isHit = state.useCustomSelection
            ? state.customSelection.has(key)
            : (preset ? preset.fn(a, b) : false);
          if (isHit) matched.push(key);
        }
      }
      note = 'ตาราง 6×6 แสดงคู่ลำดับ (ลูกที่ 1, ลูกที่ 2) ครบทั้ง 36 คู่ พร้อมผลรวมแต้มในช่อง คลิกที่ช่องใดก็ได้เพื่อเลือกหรือยกเลิกสมาชิกของเหตุการณ์ E';
    } else {
      const preset = BALL_PRESETS.find(function (p) { return p.id === state.activePresetId; });
      BALLS.forEach(function (b1) {
        BALLS.forEach(function (b2) {
          if (!state.ballReplace && b1.id === b2.id) return;
          const key = '(' + b1.id + ',' + b2.id + ')';
          outcomes.push(key);
          const isHit = state.useCustomSelection
            ? state.customSelection.has(key)
            : (preset ? preset.fn(b1, b2) : false);
          if (isHit) matched.push(key);
        });
      });
      note = state.ballReplace
        ? 'โหมด "หยิบแบบใส่คืน": หยิบลูกแรกแล้วใส่กลับคืนกล่องก่อนหยิบลูกที่ 2 จึงหยิบซ้ำลูกเดิมได้ (4 × 4 = 16 แบบ)'
        : 'โหมด "หยิบแบบไม่ใส่คืน": ไม่ใส่ลูกแรกกลับคืน ช่องแนวทแยง (ลูกเดิมซ้ำ) จึงเกิดขึ้นไม่ได้ เหลือ 4 × 3 = 12 แบบ';
    }

    return { outcomes: outcomes, matched: matched, note: note };
  }

  function renderExperimentVariantControls() {
    const container = document.getElementById('expVariantControls');
    if (!container) return;
    container.innerHTML = '';

    if (state.expType === 'coins') {
      [2, 3].forEach(function (cnt) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-sm ' + (state.coinCount === cnt ? 'btn-primary' : '');
        btn.textContent = 'โยน ' + cnt + ' เหรียญ (n(S) = ' + Math.pow(2, cnt) + ')';
        btn.addEventListener('click', function () {
          state.coinCount = cnt;
          state.useCustomSelection = false;
          state.customSelection.clear();
          state.activePresetId = COIN_PRESETS[cnt][0].id;
          renderExperimentAll();
        });
        container.appendChild(btn);
      });
    } else if (state.expType === 'dice') {
      const span = document.createElement('span');
      span.style.fontSize = '0.88rem';
      span.style.fontWeight = '600';
      span.style.color = 'var(--text-muted)';
      span.textContent = 'ตารางผลลัพธ์ลูกเต๋า 2 ลูก: แถว = ลูกที่ 1 (1–6), คอลัมน์ = ลูกที่ 2 (1–6)';
      container.appendChild(span);
    } else {
      [
        { val: true, label: 'หยิบแบบใส่คืน (n(S) = 16)' },
        { val: false, label: 'หยิบแบบไม่ใส่คืน (n(S) = 12)' }
      ].forEach(function (opt) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-sm ' + (state.ballReplace === opt.val ? 'btn-primary' : '');
        btn.textContent = opt.label;
        btn.addEventListener('click', function () {
          state.ballReplace = opt.val;
          state.useCustomSelection = false;
          state.customSelection.clear();
          renderExperimentAll();
        });
        container.appendChild(btn);
      });
    }
  }

  function renderExperimentEventChips() {
    const container = document.getElementById('expEventChips');
    if (!container) return;
    container.innerHTML = '';

    let presets = [];
    if (state.expType === 'coins') presets = COIN_PRESETS[state.coinCount];
    else if (state.expType === 'dice') presets = DICE_PRESETS;
    else presets = BALL_PRESETS;

    presets.forEach(function (p) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (!state.useCustomSelection && state.activePresetId === p.id ? ' active' : '');
      btn.textContent = p.label;
      btn.addEventListener('click', function () {
        state.useCustomSelection = false;
        state.activePresetId = p.id;
        renderExperimentAll();
      });
      container.appendChild(btn);
    });
  }

  function toggleCustomOutcome(key) {
    if (!state.useCustomSelection) {
      const current = getCurrentExperimentSummary();
      state.customSelection = new Set(current.matched);
      state.useCustomSelection = true;
    }
    if (state.customSelection.has(key)) {
      state.customSelection.delete(key);
    } else {
      state.customSelection.add(key);
    }
    renderExperimentAll();
  }

  function renderCoinTreeDiagram(matchedSet) {
    const is3 = state.coinCount === 3;
    const w = 560;
    const h = is3 ? 370 : 250;
    const rootX = 48;
    const rootY = h / 2;

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('class', 'tree-svg');

    const outcomes = getCoinOutcomes(state.coinCount);
    const colX = is3 ? [48, 175, 310, 440, 515] : [60, 210, 365, 475];

    // Stage headers
    const headers = is3
      ? ['เริ่มต้น', 'เหรียญ 1', 'เหรียญ 2', 'เหรียญ 3', 'ผลลัพธ์']
      : ['เริ่มต้น', 'เหรียญ 1', 'เหรียญ 2', 'ผลลัพธ์'];
    headers.forEach(function (text, idx) {
      const t = document.createElementNS(svgNS, 'text');
      t.setAttribute('x', String(colX[idx]));
      t.setAttribute('y', '20');
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('fill', 'var(--text-muted)');
      t.setAttribute('font-size', '12');
      t.setAttribute('font-weight', '700');
      t.textContent = text;
      svg.appendChild(t);
    });

    const topPad = 42;
    const availH = h - topPad - 18;
    const leafY = outcomes.map(function (_, i) {
      return topPad + (availH / (outcomes.length - 1)) * i;
    });

    function hasMatchedPrefix(prefix) {
      for (const m of matchedSet) {
        if (m.startsWith(prefix)) return true;
      }
      return false;
    }

    function drawLine(x1, y1, x2, y2, highlight) {
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', String(x1));
      line.setAttribute('y1', String(y1));
      line.setAttribute('x2', String(x2));
      line.setAttribute('y2', String(y2));
      line.setAttribute('stroke', highlight ? 'var(--primary)' : 'var(--border-strong)');
      line.setAttribute('stroke-width', highlight ? '3.2' : '1.8');
      svg.appendChild(line);
    }

    function drawNode(x, y, text, highlight) {
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', String(x));
      circle.setAttribute('cy', String(y));
      circle.setAttribute('r', '15');
      circle.setAttribute('fill', highlight ? 'var(--primary)' : 'var(--surface)');
      circle.setAttribute('stroke', highlight ? 'var(--primary)' : 'var(--border-strong)');
      circle.setAttribute('stroke-width', '2');
      svg.appendChild(circle);

      const label = document.createElementNS(svgNS, 'text');
      label.setAttribute('x', String(x));
      label.setAttribute('y', String(y + 5));
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', highlight ? '#FFFFFF' : 'var(--text)');
      label.setAttribute('font-size', '13');
      label.setAttribute('font-weight', '700');
      label.textContent = text;
      svg.appendChild(label);
    }

    if (!is3) {
      // 2 Coins Tree
      const lvl1Y = [(leafY[0] + leafY[1]) / 2, (leafY[2] + leafY[3]) / 2];
      const faces = ['H', 'T'];
      faces.forEach(function (f1, i) {
        drawLine(colX[0], rootY, colX[1], lvl1Y[i], hasMatchedPrefix(f1));
        faces.forEach(function (f2, j) {
          const idx = i * 2 + j;
          const out = f1 + f2;
          const hit = matchedSet.has(out);
          drawLine(colX[1], lvl1Y[i], colX[2], leafY[idx], hit);
          drawNode(colX[2], leafY[idx], f2, hit);

          // Interactive Outcome Pill
          const g = document.createElementNS(svgNS, 'g');
          g.setAttribute('class', 'tree-node-btn');
          const rect = document.createElementNS(svgNS, 'rect');
          rect.setAttribute('x', String(colX[3] - 32));
          rect.setAttribute('y', String(leafY[idx] - 15));
          rect.setAttribute('width', '64');
          rect.setAttribute('height', '30');
          rect.setAttribute('rx', '8');
          rect.setAttribute('fill', hit ? 'var(--primary)' : 'var(--surface)');
          rect.setAttribute('stroke', hit ? 'var(--primary)' : 'var(--border-strong)');
          rect.setAttribute('stroke-width', '1.8');
          g.appendChild(rect);

          const t = document.createElementNS(svgNS, 'text');
          t.setAttribute('x', String(colX[3]));
          t.setAttribute('y', String(leafY[idx] + 5));
          t.setAttribute('text-anchor', 'middle');
          t.setAttribute('fill', hit ? '#FFFFFF' : 'var(--text)');
          t.setAttribute('font-size', '13');
          t.setAttribute('font-weight', '700');
          t.textContent = out;
          g.appendChild(t);

          g.addEventListener('click', function () {
            toggleCustomOutcome(out);
          });
          svg.appendChild(g);
        });
        drawNode(colX[1], lvl1Y[i], f1, hasMatchedPrefix(f1));
      });
      drawNode(colX[0], rootY, 'เริ่ม', matchedSet.size > 0);
    } else {
      // 3 Coins Tree
      const lvl1Y = [(leafY[0] + leafY[3]) / 2, (leafY[4] + leafY[7]) / 2];
      const lvl2Y = [
        (leafY[0] + leafY[1]) / 2,
        (leafY[2] + leafY[3]) / 2,
        (leafY[4] + leafY[5]) / 2,
        (leafY[6] + leafY[7]) / 2
      ];
      const faces = ['H', 'T'];
      faces.forEach(function (f1, i) {
        drawLine(colX[0], rootY, colX[1], lvl1Y[i], hasMatchedPrefix(f1));
        faces.forEach(function (f2, j) {
          const p2 = f1 + f2;
          const l2Idx = i * 2 + j;
          drawLine(colX[1], lvl1Y[i], colX[2], lvl2Y[l2Idx], hasMatchedPrefix(p2));
          faces.forEach(function (f3, k) {
            const idx = i * 4 + j * 2 + k;
            const out = p2 + f3;
            const hit = matchedSet.has(out);
            drawLine(colX[2], lvl2Y[l2Idx], colX[3], leafY[idx], hit);
            drawNode(colX[3], leafY[idx], f3, hit);

            const g = document.createElementNS(svgNS, 'g');
            g.setAttribute('class', 'tree-node-btn');
            const rect = document.createElementNS(svgNS, 'rect');
            rect.setAttribute('x', String(colX[4] - 32));
            rect.setAttribute('y', String(leafY[idx] - 14));
            rect.setAttribute('width', '64');
            rect.setAttribute('height', '28');
            rect.setAttribute('rx', '8');
            rect.setAttribute('fill', hit ? 'var(--primary)' : 'var(--surface)');
            rect.setAttribute('stroke', hit ? 'var(--primary)' : 'var(--border-strong)');
            rect.setAttribute('stroke-width', '1.8');
            g.appendChild(rect);

            const t = document.createElementNS(svgNS, 'text');
            t.setAttribute('x', String(colX[4]));
            t.setAttribute('y', String(leafY[idx] + 5));
            t.setAttribute('text-anchor', 'middle');
            t.setAttribute('fill', hit ? '#FFFFFF' : 'var(--text)');
            t.setAttribute('font-size', '12.5');
            t.setAttribute('font-weight', '700');
            t.textContent = out;
            g.appendChild(t);

            g.addEventListener('click', function () {
              toggleCustomOutcome(out);
            });
            svg.appendChild(g);
          });
          drawNode(colX[2], lvl2Y[l2Idx], f2, hasMatchedPrefix(p2));
        });
        drawNode(colX[1], lvl1Y[i], f1, hasMatchedPrefix(f1));
      });
      drawNode(colX[0], rootY, 'เริ่ม', matchedSet.size > 0);
    }

    return svg;
  }

  function renderDiceTable(matchedSet) {
    const table = document.createElement('table');
    table.className = 'dice-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const corner = document.createElement('th');
    corner.textContent = 'ลูก1 \\ ลูก2';
    headRow.appendChild(corner);
    for (let b = 1; b <= 6; b++) {
      const th = document.createElement('th');
      th.textContent = '🎲 ' + b;
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (let a = 1; a <= 6; a++) {
      const tr = document.createElement('tr');
      const rowTh = document.createElement('th');
      rowTh.textContent = '🎲 ' + a;
      tr.appendChild(rowTh);

      for (let b = 1; b <= 6; b++) {
        const key = '(' + a + ',' + b + ')';
        const td = document.createElement('td');
        const hit = matchedSet.has(key);
        td.className = 'dice-cell' + (hit ? ' match' : '');
        td.innerHTML = '<span class="dice-pair">' + key + '</span><span class="dice-sum">รวม ' + (a + b) + '</span>';
        td.addEventListener('click', function () {
          toggleCustomOutcome(key);
        });
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    return table;
  }

  function renderBallBoxAndTable(matchedSet) {
    const frag = document.createDocumentFragment();

    const box = document.createElement('div');
    box.className = 'ball-visual-box';
    box.innerHTML =
      '<span style="font-size:0.86rem; font-weight:700; color:var(--text-muted);">ลูกบอลในกล่อง (4 ลูก):</span>' +
      '<span class="ball-token ball-red">R1</span>' +
      '<span class="ball-token ball-red">R2</span>' +
      '<span class="ball-token ball-blue">B1</span>' +
      '<span class="ball-token ball-blue">B2</span>';
    frag.appendChild(box);

    const table = document.createElement('table');
    table.className = 'dice-table';
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    const c0 = document.createElement('th');
    c0.textContent = 'ครั้งที่ 1 \\ ครั้งที่ 2';
    hr.appendChild(c0);
    BALLS.forEach(function (b) {
      const th = document.createElement('th');
      th.textContent = b.id;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    BALLS.forEach(function (b1) {
      const tr = document.createElement('tr');
      const rth = document.createElement('th');
      rth.textContent = b1.id;
      tr.appendChild(rth);

      BALLS.forEach(function (b2) {
        const td = document.createElement('td');
        const key = '(' + b1.id + ',' + b2.id + ')';
        if (!state.ballReplace && b1.id === b2.id) {
          td.className = 'dice-cell ball-cell-disabled';
          td.innerHTML = '<span class="dice-pair">✕</span><span class="dice-sum">ไม่ใส่คืน</span>';
        } else {
          const hit = matchedSet.has(key);
          td.className = 'dice-cell' + (hit ? ' match' : '');
          const c1 = b1.color === 'R' ? '#EF4444' : '#3B82F6';
          const c2 = b2.color === 'R' ? '#EF4444' : '#3B82F6';
          td.innerHTML =
            '<span class="dice-pair">' + key + '</span>' +
            '<span class="dice-sum">' +
              '<span class="ball-dot-sm" style="background:' + c1 + '; border:1px solid #fff;"></span>' +
              '<span class="ball-dot-sm" style="background:' + c2 + '; border:1px solid #fff;"></span>' +
            '</span>';
          td.addEventListener('click', function () {
            toggleCustomOutcome(key);
          });
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    frag.appendChild(table);
    return frag;
  }

  function renderExperimentAll() {
    ['coins', 'dice', 'balls'].forEach(function (k) {
      const btn = document.getElementById('expBtn-' + k);
      if (btn) btn.classList.toggle('active', state.expType === k);
    });

    renderExperimentVariantControls();
    renderExperimentEventChips();

    const summary = getCurrentExperimentSummary();
    const matchedSet = new Set(summary.matched);
    const visualArea = document.getElementById('expVisualArea');
    if (visualArea) {
      visualArea.innerHTML = '';
      if (state.expType === 'coins') {
        visualArea.appendChild(renderCoinTreeDiagram(matchedSet));
      } else if (state.expType === 'dice') {
        visualArea.appendChild(renderDiceTable(matchedSet));
      } else {
        visualArea.appendChild(renderBallBoxAndTable(matchedSet));
      }
    }

    const ne = summary.matched.length;
    const ns = summary.outcomes.length;
    document.getElementById('statNE').textContent = String(ne);
    document.getElementById('statNS').textContent = String(ns);

    const formulaEl = document.getElementById('expFormulaDisplay');
    renderTex(formulaEl, buildProbLatex(ne, ns), false);

    const dec = ns > 0 ? ne / ns : 0;
    document.getElementById('expDecimalDisplay').textContent =
      'ทศนิยม ≈ ' + dec.toFixed(4).replace(/\.?0+$/, '') + '  |  ร้อยละ ' + (dec * 100).toFixed(1) + '%';

    document.getElementById('expEventList').textContent =
      ne > 0 ? 'E = { ' + summary.matched.join(', ') + ' }' : 'E = ∅ (ยังไม่มีผลลัพธ์ที่ตรงเงื่อนไข)';
    document.getElementById('expTeachingNote').textContent = summary.note;
  }

  /* =======================================================
     TAB 4.3 IMPLEMENTATION: SIMULATION & LLN LINE CHART
     ======================================================= */
  function getSimScenario() {
    return SIM_SCENARIOS.find(function (s) { return s.id === state.simScenarioId; }) || SIM_SCENARIOS[0];
  }

  function renderSimScenarioChips() {
    const container = document.getElementById('simScenarioChips');
    if (!container) return;
    container.innerHTML = '';

    SIM_SCENARIOS.forEach(function (sc) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (state.simScenarioId === sc.id ? ' active' : '');
      btn.textContent = sc.label;
      btn.addEventListener('click', function () {
        state.simScenarioId = sc.id;
        resetSimulation();
        renderSimScenarioChips();
      });
      container.appendChild(btn);
    });
  }

  function resetSimulation() {
    state.simN = 0;
    state.simHits = 0;
    state.simHistory = [];
    state.simRecent = [];
    updateSimUI();
  }

  function runSimulation(count) {
    const sc = getSimScenario();
    for (let i = 0; i < count; i++) {
      const res = sc.run();
      state.simN += 1;
      if (res.hit) state.simHits += 1;
      state.simHistory.push({
        n: state.simN,
        freq: state.simHits / state.simN
      });
      state.simRecent.unshift(res);
      if (state.simRecent.length > 24) {
        state.simRecent.pop();
      }
    }
    updateSimUI();
  }

  function updateSimUI() {
    const sc = getSimScenario();
    const theoryP = sc.ne / sc.ns;
    const empP = state.simN > 0 ? state.simHits / state.simN : 0;

    renderTex(
      document.getElementById('simTheoryFormula'),
      buildProbLatex(sc.ne, sc.ns) + ' \\approx ' + theoryP.toFixed(3),
      false
    );

    const empTex = state.simN > 0
      ? '\\frac{' + state.simHits + '}{' + state.simN + '} \\approx ' + empP.toFixed(3)
      : '\\frac{0}{0} \\; (\\text{ยังไม่ได้ทดลอง})';
    renderTex(document.getElementById('simEmpiricalFormula'), empTex, false);

    document.getElementById('simTotalN').textContent = String(state.simN);
    document.getElementById('simHitCount').textContent = String(state.simHits);
    document.getElementById('simEmpVal').textContent = state.simN > 0 ? empP.toFixed(3) : '0.000';
    document.getElementById('simDiffVal').textContent = state.simN > 0 ? Math.abs(empP - theoryP).toFixed(3) : '-';

    const recentBox = document.getElementById('simRecentTrials');
    if (state.simRecent.length === 0) {
      recentBox.innerHTML = '<span style="color: var(--text-light); font-size: 0.86rem;">กดปุ่ม +1 ครั้ง, +10 ครั้ง หรือ +100 ครั้ง เพื่อเริ่มจำลองการทดลองสุ่ม</span>';
    } else {
      recentBox.innerHTML = '';
      state.simRecent.forEach(function (item) {
        const span = document.createElement('span');
        span.className = 'trial-pill' + (item.hit ? ' hit' : '');
        span.textContent = item.label;
        recentBox.appendChild(span);
      });
    }

    drawLlnChart();
  }

  function drawLlnChart() {
    const canvas = document.getElementById('llnCanvas');
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const dpr = window.devicePixelRatio || 1;
    const w = Math.floor(rect.width - 16);
    const h = Math.floor(rect.height - 16);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const styles = getComputedStyle(document.documentElement);
    const textMuted = styles.getPropertyValue('--text-muted').trim() || '#475569';
    const borderCol = styles.getPropertyValue('--border-strong').trim() || '#CBD5E1';
    const primaryCol = styles.getPropertyValue('--primary').trim() || '#2563EB';
    const successCol = styles.getPropertyValue('--success').trim() || '#10B981';

    ctx.clearRect(0, 0, w, h);

    const padL = 52;
    const padR = 24;
    const padT = 26;
    const padB = 38;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    // Grid lines (Y: 0 to 1)
    ctx.font = '600 12px "Noto Sans Thai", KruThai, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (val) {
      const y = padT + plotH * (1 - val);
      ctx.beginPath();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.setLineDash(val === 0 ? [] : [3, 3]);
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.fillText(val.toFixed(2), padL - 8, y);
    });
    ctx.setLineDash([]);

    // Y-axis line
    ctx.beginPath();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.5;
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.stroke();

    // Theoretical P(E) horizontal dashed line
    const sc = getSimScenario();
    const theoryP = sc.ne / sc.ns;
    const ty = padT + plotH * (1 - theoryP);
    ctx.beginPath();
    ctx.strokeStyle = successCol;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.moveTo(padL, ty);
    ctx.lineTo(padL + plotW, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    // Legend top-right
    ctx.textAlign = 'left';
    ctx.fillStyle = successCol;
    ctx.fillText('--- ทฤษฎี P(E) = ' + theoryP.toFixed(3), padL + 8, 12);
    ctx.fillStyle = primaryCol;
    ctx.fillText('— ความถี่สัมพัทธ์จากการทดลอง', padL + 175, 12);

    // X-axis label
    ctx.textAlign = 'center';
    ctx.fillStyle = textMuted;
    const maxN = Math.max(10, state.simN);
    ctx.fillText('จำนวนครั้งที่ทดลอง (N = ' + state.simN + ')', padL + plotW / 2, h - 10);

    // X-axis ticks
    ctx.font = '500 11px "Noto Sans Thai", KruThai, sans-serif';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (r) {
      const x = padL + plotW * r;
      const nVal = Math.round(maxN * r);
      ctx.fillText(String(nVal), x, padT + plotH + 14);
    });

    // Plot empirical curve
    if (state.simHistory.length === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = textMuted;
      ctx.font = '600 14px "Noto Sans Thai", KruThai, sans-serif';
      ctx.fillText('กด "+1 ครั้ง", "+10 ครั้ง" หรือ "+100 ครั้ง" เพื่อดูกราฟลู่เข้าหาค่าทฤษฎี', padL + plotW / 2, padT + plotH / 2);
      return;
    }

    // Downsample for smooth rendering when N is large
    const pts = state.simHistory;
    const step = Math.max(1, Math.floor(pts.length / 400));

    ctx.beginPath();
    ctx.strokeStyle = primaryCol;
    ctx.lineWidth = 2.5;
    let first = true;
    for (let i = 0; i < pts.length; i += step) {
      const pt = pts[i];
      const x = padL + (pt.n / maxN) * plotW;
      const y = padT + plotH * (1 - pt.freq);
      if (first) {
        ctx.moveTo(x, y);
        first = false;
      } else {
        ctx.lineTo(x, y);
      }
    }
    // Always include very last point
    const last = pts[pts.length - 1];
    const lastX = padL + (last.n / maxN) * plotW;
    const lastY = padT + plotH * (1 - last.freq);
    ctx.lineTo(lastX, lastY);
    ctx.stroke();

    // Current point dot
    ctx.beginPath();
    ctx.fillStyle = primaryCol;
    ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /* =======================================================
     STEP 2 IMPLEMENTATION: PREDICT / QUIZ (ALL TABS)
     ======================================================= */
  function renderQuizPanel(topicKey) {
    const container = document.getElementById('t' + topicKey + '-step-2');
    if (!container) return;

    const list = QUIZ_DATA[topicKey] || [];
    const idx = state.quizIndex[topicKey] || 0;
    const item = list[idx];
    const revealed = Boolean(state.quizRevealed[topicKey]);

    container.innerHTML =
      '<div class="quiz-card">' +
        '<div class="quiz-nav">' +
          '<div style="font-weight:700; color:var(--primary);">โจทย์ชวนคิดหน้าชั้นเรียน ข้อที่ ' + (idx + 1) + ' / ' + list.length + '</div>' +
          '<div class="chip-group">' +
            '<button id="qPrev-' + topicKey + '" class="btn btn-sm" type="button">← ข้อก่อนหน้า</button>' +
            '<button id="qNext-' + topicKey + '" class="btn btn-sm" type="button">ข้อถัดไป →</button>' +
          '</div>' +
        '</div>' +
        '<div class="quiz-question">' + item.q + '</div>' +
        '<div style="font-size:0.9rem; color:var(--text-muted); margin-bottom:1rem;">💡 คำใบ้ครู: ' + item.hint + '</div>' +
        '<div style="display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap;">' +
          '<button id="qToggle-' + topicKey + '" class="btn ' + (revealed ? '' : 'btn-primary') + '" type="button">' +
            (revealed ? '🙈 ซ่อนเฉลย' : '👀 เฉลยคำตอบ') + ' (Space / R)' +
          '</button>' +
          '<span style="font-size:0.84rem; color:var(--text-light);">คีย์ลัด: กด <span class="kbd-hint">Space</span> หรือ <span class="kbd-hint">R</span> เพื่อซ่อน/เฉลยได้ทันที</span>' +
        '</div>' +
        '<div class="quiz-reveal-box ' + (revealed ? 'revealed' : '') + '">' +
          (revealed
            ? '<div style="font-weight:700; margin-bottom:0.5rem; color:var(--success-text);">คำตอบและวิธีคิด:</div>' +
              '<div id="qAnswerTex-' + topicKey + '" style="font-size:1.2rem; margin-bottom:0.65rem; overflow-x:auto;"></div>' +
              '<div style="font-size:0.95rem; line-height:1.55;">' + item.explain + '</div>'
            : '<div class="quiz-hidden-placeholder">ซ่อนคำตอบอยู่ — ให้นักเรียนร่วมกันอภิปรายและทายคำตอบก่อนกดเฉลย</div>') +
        '</div>' +
      '</div>';

    if (revealed) {
      renderTex(document.getElementById('qAnswerTex-' + topicKey), item.answerTex, false);
    }

    document.getElementById('qPrev-' + topicKey).addEventListener('click', function () {
      state.quizIndex[topicKey] = (idx - 1 + list.length) % list.length;
      state.quizRevealed[topicKey] = false;
      renderQuizPanel(topicKey);
    });

    document.getElementById('qNext-' + topicKey).addEventListener('click', function () {
      state.quizIndex[topicKey] = (idx + 1) % list.length;
      state.quizRevealed[topicKey] = false;
      renderQuizPanel(topicKey);
    });

    document.getElementById('qToggle-' + topicKey).addEventListener('click', function () {
      state.quizRevealed[topicKey] = !state.quizRevealed[topicKey];
      renderQuizPanel(topicKey);
    });
  }

  /* =======================================================
     PEN ANNOTATION OVERLAY (TOUCH & MOUSE)
     ======================================================= */
  const pen = {
    active: false,
    drawing: false,
    color: '#EF4444',
    sizeIdx: 1,
    sizes: [
      { w: 3, label: 'เล็ก' },
      { w: 5, label: 'กลาง' },
      { w: 9, label: 'ใหญ่' }
    ],
    strokes: [],
    currentStroke: null
  };

  function resizePenCanvas() {
    const canvas = document.getElementById('penCanvas');
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    redrawPenStrokes();
  }

  function redrawPenStrokes() {
    const canvas = document.getElementById('penCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    pen.strokes.forEach(function (st) {
      if (st.pts.length < 2) return;
      ctx.beginPath();
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(st.pts[0].x, st.pts[0].y);
      for (let i = 1; i < st.pts.length; i++) {
        ctx.lineTo(st.pts[i].x, st.pts[i].y);
      }
      ctx.stroke();
    });
  }

  function setPenMode(enabled) {
    pen.active = enabled;
    const canvas = document.getElementById('penCanvas');
    const dock = document.getElementById('penDock');
    const btn = document.getElementById('btnPenMode');
    canvas.classList.toggle('drawing-active', enabled);
    dock.classList.toggle('hidden', !enabled);
    btn.classList.toggle('active', enabled);
    if (enabled) {
      resizePenCanvas();
      showToast('เปิดโหมดปากกาแล้ว — ขีดเขียนทับหน้าจอได้ทันที');
    }
  }

  function setupPenCanvas() {
    const canvas = document.getElementById('penCanvas');
    if (!canvas) return;

    canvas.addEventListener('pointerdown', function (e) {
      if (!pen.active) return;
      pen.drawing = true;
      canvas.setPointerCapture(e.pointerId);
      pen.currentStroke = {
        color: pen.color,
        width: pen.sizes[pen.sizeIdx].w,
        pts: [{ x: e.clientX, y: e.clientY }]
      };
      pen.strokes.push(pen.currentStroke);
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!pen.active || !pen.drawing || !pen.currentStroke) return;
      pen.currentStroke.pts.push({ x: e.clientX, y: e.clientY });
      redrawPenStrokes();
    });

    canvas.addEventListener('pointerup', function (e) {
      if (!pen.drawing) return;
      pen.drawing = false;
      pen.currentStroke = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    });

    document.querySelectorAll('#penDock .color-dot').forEach(function (dot) {
      dot.addEventListener('click', function () {
        pen.color = dot.getAttribute('data-color');
        document.querySelectorAll('#penDock .color-dot').forEach(function (d) {
          d.classList.toggle('active', d === dot);
        });
      });
    });

    document.getElementById('btnPenSize').addEventListener('click', function () {
      pen.sizeIdx = (pen.sizeIdx + 1) % pen.sizes.length;
      document.getElementById('btnPenSize').textContent = 'เส้น: ' + pen.sizes[pen.sizeIdx].label;
    });

    document.getElementById('btnPenUndo').addEventListener('click', function () {
      pen.strokes.pop();
      redrawPenStrokes();
    });

    document.getElementById('btnPenClear').addEventListener('click', function () {
      pen.strokes = [];
      redrawPenStrokes();
    });

    document.getElementById('btnPenClose').addEventListener('click', function () {
      setPenMode(false);
    });
  }

  /* =======================================================
     BIND ALL EVENTS & INITIALIZE
     ======================================================= */
  function initEvents() {
    // Theme toggle
    document.getElementById('btnTheme').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      storageSet('kru-do-math:theme', state.theme);
      applyTheme();
    });

    // Font scale toggle
    document.getElementById('btnFontScale').addEventListener('click', function () {
      state.fontScaleIdx = (state.fontScaleIdx + 1) % FONT_SCALES.length;
      storageSet('krudomath_prob_font_idx', String(state.fontScaleIdx));
      applyFontScale();
      showToast('ขนาดตัวอักษร: ' + FONT_SCALES[state.fontScaleIdx].label);
    });

    // Fullscreen toggle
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
        showToast('อุปกรณ์นี้ไม่รองรับโหมดเต็มจออัตโนมัติ');
      }
    });

    // Pen Mode toggle
    document.getElementById('btnPenMode').addEventListener('click', function () {
      setPenMode(!pen.active);
    });

    // Topic tabs
    ['41', '42', '43'].forEach(function (t) {
      document.getElementById('tabBtn-' + t).addEventListener('click', function () {
        state.topic = t;
        updateTopicAndStepUI();
      });
    });

    // 3-Step teaching rhythm buttons
    [1, 2, 3].forEach(function (s) {
      document.getElementById('stepBtn-' + s).addEventListener('click', function () {
        state.step = s;
        updateTopicAndStepUI();
      });
    });

    // 4.1 Scale buttons
    document.getElementById('btnScaleCheck').addEventListener('click', function () {
      state.cardRevealed[state.selectedCardId] = true;
      renderScaleCards();
      updateScaleVisuals();
    });

    document.getElementById('btnScaleRevealAll').addEventListener('click', function () {
      SCALE_CARDS.forEach(function (c) { state.cardRevealed[c.id] = true; });
      renderScaleCards();
      updateScaleVisuals();
      showToast('เฉลยตำแหน่งการ์ดครบทั้ง 8 เหตุการณ์แล้ว');
    });

    document.getElementById('btnScaleReset').addEventListener('click', function () {
      state.cardGuesses = {};
      state.cardRevealed = {};
      renderScaleCards();
      updateScaleVisuals();
      showToast('รีเซ็ตสเกลเรียบร้อยแล้ว');
    });

    // 4.2 Experiment selector buttons
    ['coins', 'dice', 'balls'].forEach(function (expKey) {
      document.getElementById('expBtn-' + expKey).addEventListener('click', function () {
        state.expType = expKey;
        state.useCustomSelection = false;
        state.customSelection.clear();
        if (expKey === 'coins') state.activePresetId = COIN_PRESETS[state.coinCount][0].id;
        else if (expKey === 'dice') state.activePresetId = DICE_PRESETS[0].id;
        else state.activePresetId = BALL_PRESETS[0].id;
        renderExperimentAll();
      });
    });

    document.getElementById('btnClearEvent').addEventListener('click', function () {
      state.useCustomSelection = true;
      state.customSelection.clear();
      renderExperimentAll();
    });

    // 4.3 Simulation buttons
    document.getElementById('btnSim1').addEventListener('click', function () { runSimulation(1); });
    document.getElementById('btnSim10').addEventListener('click', function () { runSimulation(10); });
    document.getElementById('btnSim100').addEventListener('click', function () { runSimulation(100); });
    document.getElementById('btnSimReset').addEventListener('click', function () {
      resetSimulation();
      showToast('รีเซ็ตผลการทดลองจำลองแล้ว');
    });

    // Keyboard shortcuts: Space or R to hide/reveal answer on Step 2
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (state.step === 2 && (e.code === 'Space' || e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        state.quizRevealed[state.topic] = !state.quizRevealed[state.topic];
        renderQuizPanel(state.topic);
      }
    });

    window.addEventListener('resize', function () {
      if (state.topic === '43' && state.step === 1) drawLlnChart();
      if (pen.active) resizePenCanvas();
    });
  }

  function bootstrap() {
    applyTheme();
    applyFontScale();
    initEvents();
    setupScaleInteraction();
    setupPenCanvas();
    renderScaleCards();
    updateScaleVisuals();
    renderExperimentAll();
    renderSimScenarioChips();
    updateSimUI();
    updateTopicAndStepUI();
    renderAllInlineKatex(document);
    window.KruChapterReady = true;
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
  window.addEventListener('load', function () {
    renderAllInlineKatex(document);
    updateScaleVisuals();
    renderExperimentAll();
    updateSimUI();
    if (state.step === 2) renderQuizPanel(state.topic);
  });
})();
