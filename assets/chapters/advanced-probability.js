(function () {
  'use strict';

  /* ================= HELPERS ================= */
  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2000);
  }

  function safeStoreGet(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeStoreSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      /* ignore storage errors in restricted iframes */
    }
  }

  function renderKatexIn(el) {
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

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function comb(n, r) {
    if (r < 0 || r > n) return 0;
    if (r === 0 || r === n) return 1;
    r = Math.min(r, n - r);
    let res = 1;
    for (let i = 1; i <= r; i++) {
      res = (res * (n - r + i)) / i;
    }
    return Math.round(res);
  }

  function fracTex(num, den) {
    if (den === 0) return '0';
    if (num === 0) return '0';
    if (num === den) return '1';
    const g = gcd(num, den);
    return '\\frac{' + (num / g) + '}{' + (den / g) + '}';
  }

  function fmtDec(x, digits) {
    return Number(x).toFixed(digits === undefined ? 3 : digits);
  }

  function round2(x) {
    return Math.round(x * 100) / 100;
  }

  /* ================= GLOBAL CLASSROOM CONTROLS ================= */
  const state = {
    mode: 'explore',
    sublab: 'comb',
    theme: safeStoreGet('kru-do-math:theme', 'light'),
    largeFont: safeStoreGet('krudo_prob_font', '0') === '1',
    penActive: false,
    penColor: '#E11D48'
  };

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    $('btn-theme').textContent = state.theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    safeStoreSet('kru-do-math:theme', state.theme);
  }

  function applyFont() {
    document.documentElement.classList.toggle('large-font', state.largeFont);
    $('btn-font').classList.toggle('active', state.largeFont);
    safeStoreSet('krudo_prob_font', state.largeFont ? '1' : '0');
  }

  function switchMode(mode) {
    state.mode = mode;
    ['explore', 'quiz', 'summary'].forEach((m) => {
      $('tab-' + m).classList.toggle('active', m === mode);
      $('panel-' + m).classList.toggle('active', m === mode);
    });
    if (mode === 'summary') renderKatexIn($('panel-summary'));
    if (mode === 'quiz') renderKatexIn($('panel-quiz'));
  }

  function switchSublab(sub) {
    state.sublab = sub;
    ['comb', 'venn', 'cond'].forEach((s) => {
      $('subtab-' + s).classList.toggle('active', s === sub);
      $('sublab-' + s).classList.toggle('active', s === sub);
    });
    renderKatexIn($('sublab-' + sub));
  }

  ['explore', 'quiz', 'summary'].forEach((m) => {
    $('tab-' + m).addEventListener('click', () => switchMode(m));
  });

  ['comb', 'venn', 'cond'].forEach((s) => {
    $('subtab-' + s).addEventListener('click', () => switchSublab(s));
  });

  $('btn-theme').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme();
    renderCombChart();
    renderVenn();
    renderCondVisuals();
  });

  $('btn-font').addEventListener('click', () => {
    state.largeFont = !state.largeFont;
    applyFont();
    showToast(state.largeFont ? 'ขยายตัวอักษรสำหรับจอหน้าห้องแล้ว' : 'กลับสู่ขนาดตัวอักษรปกติ');
  });

  $('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => showToast('เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอ'));
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  /* ================= ANNOTATION PEN ================= */
  const penCanvas = $('pen-canvas');
  const penCtx = penCanvas.getContext('2d');
  let drawing = false;

  function resizePenCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const snapshot = penCanvas.width > 0 && penCanvas.height > 0 ? penCanvas.toDataURL() : null;
    penCanvas.width = Math.floor(w * dpr);
    penCanvas.height = Math.floor(h * dpr);
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (snapshot) {
      const img = new Image();
      img.onload = () => penCtx.drawImage(img, 0, 0, w, h);
      img.src = snapshot;
    }
  }

  function togglePen(forceState) {
    state.penActive = forceState !== undefined ? forceState : !state.penActive;
    penCanvas.classList.toggle('active', state.penActive);
    $('pen-toolbar').classList.toggle('visible', state.penActive);
    $('btn-pen').classList.toggle('active', state.penActive);
    if (state.penActive) showToast('เปิดปากกาวาดบนหน้าจอแล้ว');
  }

  $('btn-pen').addEventListener('click', () => togglePen());
  $('btn-pen-close').addEventListener('click', () => togglePen(false));
  $('btn-pen-clear').addEventListener('click', () => {
    penCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    showToast('ล้างเส้นปากกาแล้ว');
  });

  ['pen-col-red', 'pen-col-blue', 'pen-col-green', 'pen-col-amber'].forEach((id) => {
    $(id).addEventListener('click', (e) => {
      state.penColor = e.currentTarget.dataset.color;
      document.querySelectorAll('.pen-swatch').forEach((b) => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
    });
  });

  penCanvas.addEventListener('pointerdown', (e) => {
    if (!state.penActive) return;
    drawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    penCtx.strokeStyle = state.penColor;
    penCtx.lineWidth = 3.5;
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    penCtx.beginPath();
    penCtx.moveTo(e.clientX, e.clientY);
  });

  penCanvas.addEventListener('pointermove', (e) => {
    if (!drawing || !state.penActive) return;
    penCtx.lineTo(e.clientX, e.clientY);
    penCtx.stroke();
  });

  function stopDraw() {
    drawing = false;
  }
  penCanvas.addEventListener('pointerup', stopDraw);
  penCanvas.addEventListener('pointercancel', stopDraw);
  window.addEventListener('resize', resizePenCanvas);
  resizePenCanvas();

  /* ================= SUB-LAB 1: COMBINATORIAL PROBABILITY ================= */
  const combState = lessonExamples.combState();

  const EVENT_DEFS = lessonExamples.EVENT_DEFS();

  function buildEventSelect() {
    const sel = $('comb-event-select');
    const list = EVENT_DEFS[combState.scen];
    sel.innerHTML = '';
    list.forEach((ev) => {
      const opt = document.createElement('option');
      opt.value = ev.key;
      opt.textContent = ev.label;
      sel.appendChild(opt);
    });
    if (!list.some((ev) => ev.key === combState.eventKey)) {
      combState.eventKey = list[0].key;
    }
    sel.value = combState.eventKey;
  }

  function computeCombTheory() {
    let N = 0, r = 0, nS = 1, nE = 0, nETex = '', nSTex = '';
    if (combState.scen === 'balls') {
      const R = combState.red, B = combState.blue, G = combState.green;
      N = R + B + G;
      r = Math.min(combState.ballR, N);
      nS = comb(N, r);
      nSTex = `\\binom{${N}}{${r}} = ${nS.toLocaleString()}`;
      if (combState.eventKey === 'atLeast1Red') {
        const noR = comb(N - R, r);
        nE = nS - noR;
        nETex = `\\binom{${N}}{${r}} - \\binom{${N - R}}{${r}} = ${nS} - ${noR} = ${nE}`;
      } else if (combState.eventKey === 'exactRed') {
        const k = Math.min(combState.kVal, Math.min(r, R));
        nE = comb(R, k) * comb(N - R, r - k);
        nETex = `\\binom{${R}}{${k}}\\binom{${N - R}}{${r - k}} = ${comb(R, k)} \\times ${comb(N - R, r - k)} = ${nE}`;
      } else if (combState.eventKey === 'allSame') {
        const cR = comb(R, r), cB = comb(B, r), cG = comb(G, r);
        nE = cR + cB + cG;
        nETex = `\\binom{${R}}{${r}} + \\binom{${B}}{${r}} + \\binom{${G}}{${r}} = ${cR} + ${cB} + ${cG} = ${nE}`;
      } else {
        nE = comb(N - R, r);
        nETex = `\\binom{${N - R}}{${r}} = ${nE}`;
      }
    } else if (combState.scen === 'cards') {
      N = 52;
      r = combState.cardR;
      nS = comb(52, r);
      nSTex = `\\binom{52}{${r}} = ${nS.toLocaleString()}`;
      if (combState.eventKey === 'atLeast1Ace') {
        const noA = comb(48, r);
        nE = nS - noA;
        nETex = `\\binom{52}{${r}} - \\binom{48}{${r}} = ${nS.toLocaleString()} - ${noA.toLocaleString()} = ${nE.toLocaleString()}`;
      } else if (combState.eventKey === 'allHearts') {
        nE = comb(13, r);
        nETex = `\\binom{13}{${r}} = ${nE.toLocaleString()}`;
      } else if (combState.eventKey === 'atLeast1Face') {
        const noF = comb(40, r);
        nE = nS - noF;
        nETex = `\\binom{52}{${r}} - \\binom{40}{${r}} = ${nS.toLocaleString()} - ${noF.toLocaleString()} = ${nE.toLocaleString()}`;
      } else {
        nE = comb(26, r);
        nETex = `\\binom{26}{${r}} = ${nE.toLocaleString()}`;
      }
    } else {
      const M = combState.men, W = combState.women;
      N = M + W;
      r = Math.min(combState.commR, N);
      nS = comb(N, r);
      nSTex = `\\binom{${N}}{${r}} = ${nS.toLocaleString()}`;
      if (combState.eventKey === 'atLeast1Woman') {
        const allM = comb(M, r);
        nE = nS - allM;
        nETex = `\\binom{${N}}{${r}} - \\binom{${M}}{${r}} = ${nS} - ${allM} = ${nE}`;
      } else if (combState.eventKey === 'exactWomen') {
        const k = Math.min(combState.kVal, Math.min(r, W));
        nE = comb(W, k) * comb(M, r - k);
        nETex = `\\binom{${W}}{${k}}\\binom{${M}}{${r - k}} = ${comb(W, k)} \\times ${comb(M, r - k)} = ${nE}`;
      } else if (combState.eventKey === 'bothGenders') {
        const allM = comb(M, r), allW = comb(W, r);
        nE = Math.max(0, nS - allM - allW);
        nETex = `\\binom{${N}}{${r}} - \\binom{${M}}{${r}} - \\binom{${W}}{${r}} = ${nS} - ${allM} - ${allW} = ${nE}`;
      } else {
        nE = comb(M, r);
        nETex = `\\binom{${M}}{${r}} = ${nE}`;
      }
    }
    const p = nS > 0 ? nE / nS : 0;
    return { N, r, nS, nE, p, nSTex, nETex };
  }

  function renderCombPool() {
    const container = $('comb-pool-items');
    container.innerHTML = '';
    if (combState.scen === 'balls') {
      const N = combState.red + combState.blue + combState.green;
      $('comb-pool-title').textContent = 'ลูกบอลในกล่อง';
      $('comb-pool-count').textContent = `รวม ${N} ลูก (หยิบพร้อมกัน ${combState.ballR} ลูก)`;
      for (let i = 1; i <= combState.red; i++) {
        container.innerHTML += `<span class="ball-dot ball-red">R${i}</span>`;
      }
      for (let i = 1; i <= combState.blue; i++) {
        container.innerHTML += `<span class="ball-dot ball-blue">B${i}</span>`;
      }
      for (let i = 1; i <= combState.green; i++) {
        container.innerHTML += `<span class="ball-dot ball-green">G${i}</span>`;
      }
    } else if (combState.scen === 'cards') {
      $('comb-pool-title').textContent = 'สำรับไพ่มาตรฐาน 52 ใบ';
      $('comb-pool-count').textContent = `4 ดอก × 13 แต้ม (หยิบพร้อมกัน ${combState.cardR} ใบ)`;
      container.innerHTML =
        '<span class="mini-card suit-red">♥ 13</span>' +
        '<span class="mini-card suit-red">♦ 13</span>' +
        '<span class="mini-card suit-black">♠ 13</span>' +
        '<span class="mini-card suit-black">♣ 13</span>' +
        '<span style="font-size:0.84em;color:var(--text-soft);align-self:center;margin-left:6px;">Ace มี 4 ใบ • หน้าคน (J,Q,K) มี 12 ใบ • สีแดง 26 ใบ</span>';
    } else {
      const N = combState.men + combState.women;
      $('comb-pool-title').textContent = 'กลุ่มผู้สมัครคณะกรรมการ';
      $('comb-pool-count').textContent = `รวม ${N} คน (เลือก ${combState.commR} คน)`;
      for (let i = 1; i <= combState.men; i++) {
        container.innerHTML += `<span class="person-pill person-m">ชาย ${i}</span>`;
      }
      for (let i = 1; i <= combState.women; i++) {
        container.innerHTML += `<span class="person-pill person-w">หญิง ${i}</span>`;
      }
    }
  }

  function renderCombUI() {
    $('comb-controls-balls').style.display = combState.scen === 'balls' ? '' : 'none';
    $('comb-controls-cards').style.display = combState.scen === 'cards' ? '' : 'none';
    $('comb-controls-committee').style.display = combState.scen === 'committee' ? '' : 'none';

    const totalBalls = combState.red + combState.blue + combState.green;
    $('sl-ball-r').max = Math.min(5, totalBalls);
    if (combState.ballR > Math.min(5, totalBalls)) {
      combState.ballR = Math.min(5, totalBalls);
      $('sl-ball-r').value = combState.ballR;
    }
    const totalPeople = combState.men + combState.women;
    $('sl-comm-r').max = Math.min(6, totalPeople);
    if (combState.commR > Math.min(6, totalPeople)) {
      combState.commR = Math.min(6, totalPeople);
      $('sl-comm-r').value = combState.commR;
    }

    $('val-red').textContent = combState.red;
    $('val-blue').textContent = combState.blue;
    $('val-green').textContent = combState.green;
    $('val-ball-r').textContent = combState.ballR;
    $('val-card-r').textContent = combState.cardR;
    $('val-men').textContent = combState.men;
    $('val-women').textContent = combState.women;
    $('val-comm-r').textContent = combState.commR;

    const evDef = EVENT_DEFS[combState.scen].find((e) => e.key === combState.eventKey);
    const kWrap = $('comb-k-wrap');
    if (evDef && evDef.needsK) {
      kWrap.style.display = '';
      $('comb-k-label').textContent = evDef.kLabel;
      const maxK = combState.scen === 'balls'
        ? Math.min(combState.ballR, combState.red)
        : Math.min(combState.commR, combState.women);
      $('sl-comb-k').max = maxK;
      if (combState.kVal > maxK) {
        combState.kVal = maxK;
        $('sl-comb-k').value = maxK;
      }
      $('val-comb-k').textContent = combState.kVal;
    } else {
      kWrap.style.display = 'none';
    }

    const th = computeCombTheory();
    $('comb-formula-box').innerHTML =
      `$$n(S) = ${th.nSTex}$$` +
      `$$n(E) = ${th.nETex}$$` +
      `$$P(E) = \\frac{n(E)}{n(S)} = ${fracTex(th.nE, th.nS)} \\approx ${fmtDec(th.p, 4)} \\; (${fmtDec(th.p * 100, 1)}\\%)$$`;
    renderKatexIn($('comb-formula-box'));

    $('comb-kpi-theo').textContent = fmtDec(th.p, 4);
    $('comb-kpi-trials').textContent = combState.trials.toLocaleString();
    $('comb-kpi-emp').textContent = combState.trials > 0 ? fmtDec(combState.hits / combState.trials, 4) : '—';
    $('comb-hits-text').textContent = `เกิดเหตุการณ์ E: ${combState.hits.toLocaleString()} ครั้ง`;

    renderCombPool();
    renderCombLastDraw();
    renderCombChart();
  }

  function renderCombLastDraw() {
    const banner = $('comb-draw-banner');
    const box = $('comb-last-items');
    const badge = $('comb-last-badge');
    if (!combState.lastSample) {
      banner.className = 'draw-result-banner';
      box.innerHTML = '';
      badge.textContent = 'กดปุ่มจำลองการสุ่มเพื่อเริ่มทดลอง';
      return;
    }
    banner.className = 'draw-result-banner ' + (combState.lastHit ? 'hit' : 'miss');
    badge.textContent = combState.lastHit ? '✓ ตรงตามเหตุการณ์ E' : '✗ ไม่ตรงตามเหตุการณ์ E';
    badge.style.color = combState.lastHit ? 'var(--emerald)' : 'var(--rose)';

    box.innerHTML = '';
    if (combState.scen === 'balls') {
      combState.lastSample.forEach((b) => {
        const cls = b.c === 'R' ? 'ball-red' : (b.c === 'B' ? 'ball-blue' : 'ball-green');
        box.innerHTML += `<span class="ball-dot ${cls}">${b.label}</span>`;
      });
    } else if (combState.scen === 'cards') {
      combState.lastSample.forEach((card) => {
        const red = card.suit === '♥' || card.suit === '♦';
        box.innerHTML += `<span class="mini-card ${red ? 'suit-red' : 'suit-black'}">${card.rank}${card.suit}</span>`;
      });
    } else {
      combState.lastSample.forEach((p) => {
        box.innerHTML += `<span class="person-pill ${p.g === 'M' ? 'person-m' : 'person-w'}">${p.label}</span>`;
      });
    }
  }

  function sampleOnce() {
    if (combState.scen === 'balls') {
      const pool = [];
      for (let i = 1; i <= combState.red; i++) pool.push({ c: 'R', label: 'R' + i });
      for (let i = 1; i <= combState.blue; i++) pool.push({ c: 'B', label: 'B' + i });
      for (let i = 1; i <= combState.green; i++) pool.push({ c: 'G', label: 'G' + i });
      const r = Math.min(combState.ballR, pool.length);
      for (let i = 0; i < r; i++) {
        const j = i + Math.floor(Math.random() * (pool.length - i));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      const picked = pool.slice(0, r);
      const rCount = picked.filter((x) => x.c === 'R').length;
      let hit = false;
      if (combState.eventKey === 'atLeast1Red') hit = rCount >= 1;
      else if (combState.eventKey === 'exactRed') hit = rCount === combState.kVal;
      else if (combState.eventKey === 'allSame') hit = picked.every((x) => x.c === picked[0].c);
      else hit = rCount === 0;
      return { picked, hit };
    } else if (combState.scen === 'cards') {
      const suits = ['♥', '♦', '♠', '♣'];
      const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      const deck = [];
      for (let s = 0; s < 4; s++) {
        for (let k = 0; k < 13; k++) {
          deck.push({ suit: suits[s], rank: ranks[k] });
        }
      }
      const r = combState.cardR;
      for (let i = 0; i < r; i++) {
        const j = i + Math.floor(Math.random() * (deck.length - i));
        const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
      }
      const picked = deck.slice(0, r);
      let hit = false;
      if (combState.eventKey === 'atLeast1Ace') hit = picked.some((c) => c.rank === 'A');
      else if (combState.eventKey === 'allHearts') hit = picked.every((c) => c.suit === '♥');
      else if (combState.eventKey === 'atLeast1Face') hit = picked.some((c) => c.rank === 'J' || c.rank === 'Q' || c.rank === 'K');
      else hit = picked.every((c) => c.suit === '♥' || c.suit === '♦');
      return { picked, hit };
    } else {
      const pool = [];
      for (let i = 1; i <= combState.men; i++) pool.push({ g: 'M', label: 'ชาย ' + i });
      for (let i = 1; i <= combState.women; i++) pool.push({ g: 'W', label: 'หญิง ' + i });
      const r = Math.min(combState.commR, pool.length);
      for (let i = 0; i < r; i++) {
        const j = i + Math.floor(Math.random() * (pool.length - i));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      const picked = pool.slice(0, r);
      const wCount = picked.filter((x) => x.g === 'W').length;
      let hit = false;
      if (combState.eventKey === 'atLeast1Woman') hit = wCount >= 1;
      else if (combState.eventKey === 'exactWomen') hit = wCount === combState.kVal;
      else if (combState.eventKey === 'bothGenders') hit = wCount >= 1 && wCount <= r - 1;
      else hit = wCount === 0;
      return { picked, hit };
    }
  }

  function simulateComb(count) {
    let last = null;
    const step = count >= 500 ? 10 : (count >= 50 ? 2 : 1);
    for (let i = 1; i <= count; i++) {
      last = sampleOnce();
      combState.trials++;
      if (last.hit) combState.hits++;
      if (i % step === 0 || i === count) {
        combState.history.push({ n: combState.trials, p: combState.hits / combState.trials });
      }
    }
    if (combState.history.length > 160) {
      const reduced = [];
      const stride = combState.history.length / 140;
      for (let i = 0; i < 140; i++) {
        reduced.push(combState.history[Math.floor(i * stride)]);
      }
      reduced.push(combState.history[combState.history.length - 1]);
      combState.history = reduced;
    }
    if (last) {
      combState.lastSample = last.picked;
      combState.lastHit = last.hit;
    }
    renderCombUI();
  }

  function resetCombSim() {
    combState.trials = 0;
    combState.hits = 0;
    combState.history = [];
    combState.lastSample = null;
    combState.lastHit = null;
    renderCombUI();
  }

  function renderCombChart() {
    const svg = $('comb-chart-svg');
    const th = computeCombTheory();
    const isDark = state.theme === 'dark';
    const gridCol = isDark ? '#334155' : '#CBD5E1';
    const textCol = isDark ? '#94A3B8' : '#475569';
    const padL = 44, padR = 16, padT = 16, padB = 28;
    const W = 520, H = 200;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yOf = (val) => padT + plotH * (1 - val);

    let html = '';
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      const y = yOf(v);
      html += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${gridCol}" stroke-width="1" stroke-dasharray="3,3"/>`;
      html += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="${textCol}" font-size="11">${v.toFixed(2)}</text>`;
    });

    // Theory line
    const yTh = yOf(th.p);
    html += `<line x1="${padL}" y1="${yTh}" x2="${W - padR}" y2="${yTh}" stroke="#2563EB" stroke-width="2" stroke-dasharray="6,4"/>`;
    html += `<text x="${W - padR - 4}" y="${Math.max(padT + 12, yTh - 5)}" text-anchor="end" fill="#2563EB" font-size="11" font-weight="700">ทฤษฎี ${fmtDec(th.p, 3)}</text>`;

    if (combState.history.length > 0) {
      const maxN = Math.max(10, combState.trials);
      const pts = combState.history.map((pt) => {
        const x = padL + (pt.n / maxN) * plotW;
        const y = yOf(pt.p);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      html += `<polyline fill="none" stroke="#059669" stroke-width="2.5" points="${pts}"/>`;
      const last = combState.history[combState.history.length - 1];
      const lx = padL + (last.n / maxN) * plotW;
      const ly = yOf(last.p);
      html += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4.5" fill="#059669"/>`;
      html += `<text x="${padL + plotW / 2}" y="${H - 6}" text-anchor="middle" fill="${textCol}" font-size="11">จำนวนครั้งที่จำลอง (0 ถึง ${combState.trials.toLocaleString()} ครั้ง)</text>`;
    } else {
      html += `<text x="${padL + plotW / 2}" y="${padT + plotH / 2 + 4}" text-anchor="middle" fill="${textCol}" font-size="12">กดปุ่ม "สุ่ม +1 / +50 / +500 ครั้ง" เพื่อดูความถี่สัมพัทธ์ลู่เข้าหาค่าทฤษฎี</text>`;
    }

    svg.innerHTML = html;
  }

  // Wire Lab 1 Controls
  ['balls', 'cards', 'committee'].forEach((sc) => {
    $('scen-' + sc).addEventListener('click', () => {
      combState.scen = sc;
      ['balls', 'cards', 'committee'].forEach((k) => $('scen-' + k).classList.toggle('active', k === sc));
      buildEventSelect();
      resetCombSim();
    });
  });

  const combSliderMap = lessonExamples.combSliderMap();
  combSliderMap.forEach(([id, prop]) => {
    $(id).addEventListener('input', (e) => {
      combState[prop] = parseInt(e.target.value, 10);
      resetCombSim();
    });
  });

  $('comb-event-select').addEventListener('change', (e) => {
    combState.eventKey = e.target.value;
    resetCombSim();
  });

  $('btn-sim-1').addEventListener('click', () => simulateComb(1));
  $('btn-sim-50').addEventListener('click', () => simulateComb(50));
  $('btn-sim-500').addEventListener('click', () => simulateComb(500));
  $('btn-sim-reset').addEventListener('click', () => {
    resetCombSim();
    showToast('รีเซ็ตผลการจำลองแล้ว');
  });

  /* ================= SUB-LAB 2: VENN & ADDITION RULE ================= */
  const vennState = lessonExamples.vennState();

  function clampVenn() {
    if (vennState.mutuallyExclusive) {
      if (vennState.pA + vennState.pB > 1.0001) {
        vennState.pB = round2(1 - vennState.pA);
      }
      vennState.pAB = 0;
    } else {
      const minAB = round2(Math.max(0, vennState.pA + vennState.pB - 1));
      const maxAB = round2(Math.min(vennState.pA, vennState.pB));
      if (vennState.pAB < minAB) vennState.pAB = minAB;
      if (vennState.pAB > maxAB) vennState.pAB = maxAB;
    }
    $('sl-pa').value = Math.round(vennState.pA * 100);
    $('sl-pb').value = Math.round(vennState.pB * 100);
    const minAB = vennState.mutuallyExclusive ? 0 : Math.round(Math.max(0, vennState.pA + vennState.pB - 1) * 100);
    const maxAB = vennState.mutuallyExclusive ? 0 : Math.round(Math.min(vennState.pA, vennState.pB) * 100);
    $('sl-pab').min = minAB;
    $('sl-pab').max = maxAB;
    $('sl-pab').value = Math.round(vennState.pAB * 100);
    $('sl-pab').disabled = vennState.mutuallyExclusive;
  }

  function renderVenn() {
    clampVenn();
    const pA = vennState.pA;
    const pB = vennState.pB;
    const pAB = vennState.pAB;
    const onlyA = round2(pA - pAB);
    const onlyB = round2(pB - pAB);
    const union = round2(pA + pB - pAB);
    const compA = round2(1 - pA);
    const neither = round2(1 - union);

    $('val-pa').textContent = fmtDec(pA, 2);
    $('val-pb').textContent = fmtDec(pB, 2);
    $('val-pab').textContent = fmtDec(pAB, 2);

    $('vkpi-union').textContent = fmtDec(union, 2);
    $('vkpi-compA').textContent = fmtDec(compA, 2);
    $('vkpi-onlyA').textContent = fmtDec(onlyA, 2);
    $('vkpi-onlyB').textContent = fmtDec(onlyB, 2);
    $('vkpi-neither').textContent = fmtDec(neither, 2);

    const isDark = state.theme === 'dark';
    const frameBg = isDark ? '#0F172A' : '#FFFFFF';
    const frameStroke = isDark ? '#334155' : '#CBD5E1';
    const txtCol = isDark ? '#F8FAFC' : '#0F172A';
    const mutedCol = isDark ? '#94A3B8' : '#475569';
    const hiFill = isDark ? 'rgba(59, 130, 246, 0.42)' : 'rgba(37, 99, 235, 0.28)';
    const hiEm = isDark ? 'rgba(16, 185, 129, 0.45)' : 'rgba(5, 150, 105, 0.30)';
    const hiAmb = isDark ? 'rgba(245, 158, 11, 0.38)' : 'rgba(217, 119, 6, 0.24)';

    const separated = vennState.mutuallyExclusive || pAB === 0;
    const cxA = separated ? 168 : 212;
    const cxB = separated ? 352 : 308;
    const cy = 160;
    const r = separated ? 82 : 94;

    let highlightLayer = '';
    if (vennState.region === 'union') {
      highlightLayer =
        `<circle cx="${cxA}" cy="${cy}" r="${r}" fill="${hiFill}"/>` +
        `<circle cx="${cxB}" cy="${cy}" r="${r}" fill="${hiFill}"/>`;
    } else if (vennState.region === 'inter') {
      if (!separated) {
        highlightLayer = `<circle cx="${cxB}" cy="${cy}" r="${r}" fill="${hiEm}" clip-path="url(#clip-circle-a)"/>`;
      }
    } else if (vennState.region === 'compA') {
      highlightLayer = `<rect x="18" y="18" width="484" height="274" rx="14" fill="${hiAmb}" mask="url(#mask-outside-a)"/>`;
    } else if (vennState.region === 'onlyA') {
      highlightLayer = `<circle cx="${cxA}" cy="${cy}" r="${r}" fill="${hiEm}" mask="url(#mask-outside-b)"/>`;
    } else if (vennState.region === 'onlyB') {
      highlightLayer = `<circle cx="${cxB}" cy="${cy}" r="${r}" fill="${hiEm}" mask="url(#mask-outside-a)"/>`;
    } else if (vennState.region === 'neither') {
      highlightLayer = `<rect x="18" y="18" width="484" height="274" rx="14" fill="${hiAmb}" mask="url(#mask-outside-both)"/>`;
    }

    const svg = $('venn-svg');
    svg.innerHTML = `
      <defs>
        <clipPath id="clip-circle-a"><circle cx="${cxA}" cy="${cy}" r="${r}"/></clipPath>
        <mask id="mask-outside-a">
          <rect x="0" y="0" width="520" height="310" fill="white"/>
          <circle cx="${cxA}" cy="${cy}" r="${r}" fill="black"/>
        </mask>
        <mask id="mask-outside-b">
          <rect x="0" y="0" width="520" height="310" fill="white"/>
          <circle cx="${cxB}" cy="${cy}" r="${r}" fill="black"/>
        </mask>
        <mask id="mask-outside-both">
          <rect x="0" y="0" width="520" height="310" fill="white"/>
          <circle cx="${cxA}" cy="${cy}" r="${r}" fill="black"/>
          <circle cx="${cxB}" cy="${cy}" r="${r}" fill="black"/>
        </mask>
      </defs>
      <rect x="18" y="18" width="484" height="274" rx="14" fill="${frameBg}" stroke="${frameStroke}" stroke-width="2"/>
      ${highlightLayer}
      <circle cx="${cxA}" cy="${cy}" r="${r}" fill="none" stroke="#2563EB" stroke-width="3"/>
      <circle cx="${cxB}" cy="${cy}" r="${r}" fill="none" stroke="#7C3AED" stroke-width="3"/>
      <text x="34" y="42" fill="${mutedCol}" font-size="14" font-weight="700">S (ปริภูมิตัวอย่าง, P(S) = 1.00)</text>
      <text x="${cxA - (separated ? 0 : 42)}" y="${cy - r - 10}" text-anchor="middle" fill="#2563EB" font-size="15" font-weight="700">A (${fmtDec(pA, 2)})</text>
      <text x="${cxB + (separated ? 0 : 42)}" y="${cy - r - 10}" text-anchor="middle" fill="#7C3AED" font-size="15" font-weight="700">B (${fmtDec(pB, 2)})</text>

      <text x="${separated ? cxA : cxA - 44}" y="${cy - 4}" text-anchor="middle" fill="${mutedCol}" font-size="12" font-weight="600">A − B</text>
      <text x="${separated ? cxA : cxA - 44}" y="${cy + 18}" text-anchor="middle" fill="${txtCol}" font-size="18" font-weight="700">${fmtDec(onlyA, 2)}</text>

      <text x="${separated ? cxB : cxB + 44}" y="${cy - 4}" text-anchor="middle" fill="${mutedCol}" font-size="12" font-weight="600">B − A</text>
      <text x="${separated ? cxB : cxB + 44}" y="${cy + 18}" text-anchor="middle" fill="${txtCol}" font-size="18" font-weight="700">${fmtDec(onlyB, 2)}</text>

      ${separated
        ? `<text x="260" y="${cy + 4}" text-anchor="middle" fill="#059669" font-size="12" font-weight="700">A ∩ B = ∅</text>`
        : `<text x="260" y="${cy - 4}" text-anchor="middle" fill="${mutedCol}" font-size="12" font-weight="600">A ∩ B</text>
           <text x="260" y="${cy + 18}" text-anchor="middle" fill="${txtCol}" font-size="18" font-weight="700">${fmtDec(pAB, 2)}</text>`}

      <text x="486" y="276" text-anchor="end" fill="${txtCol}" font-size="13" font-weight="700">นอกวง P(A' ∩ B') = ${fmtDec(neither, 2)}</text>
    `;

    let formulaTex = '';
    if (vennState.region === 'union') {
      formulaTex = separated
        ? `$$P(A \\cup B) = P(A) + P(B) = ${fmtDec(pA, 2)} + ${fmtDec(pB, 2)} = ${fmtDec(union, 2)}$$`
        : `$$P(A \\cup B) = P(A) + P(B) - P(A \\cap B) = ${fmtDec(pA, 2)} + ${fmtDec(pB, 2)} - ${fmtDec(pAB, 2)} = ${fmtDec(union, 2)}$$`;
    } else if (vennState.region === 'inter') {
      formulaTex = separated
        ? `$$P(A \\cap B) = 0 \\quad (\\text{เหตุการณ์ไม่เกิดร่วมกัน})$$`
        : `$$P(A \\cap B) = P(A) + P(B) - P(A \\cup B) = ${fmtDec(pAB, 2)}$$`;
    } else if (vennState.region === 'compA') {
      formulaTex = `$$P(A') = 1 - P(A) = 1 - ${fmtDec(pA, 2)} = ${fmtDec(compA, 2)}$$`;
    } else if (vennState.region === 'onlyA') {
      formulaTex = `$$P(A - B) = P(A) - P(A \\cap B) = ${fmtDec(pA, 2)} - ${fmtDec(pAB, 2)} = ${fmtDec(onlyA, 2)}$$`;
    } else if (vennState.region === 'onlyB') {
      formulaTex = `$$P(B - A) = P(B) - P(A \\cap B) = ${fmtDec(pB, 2)} - ${fmtDec(pAB, 2)} = ${fmtDec(onlyB, 2)}$$`;
    } else {
      formulaTex = `$$P(A' \\cap B') = P((A \\cup B)') = 1 - P(A \\cup B) = 1 - ${fmtDec(union, 2)} = ${fmtDec(neither, 2)}$$`;
    }

    $('venn-formula-active').innerHTML = formulaTex;
    $('venn-note-box').innerHTML = separated
      ? '<strong>โหมดไม่เกิดร่วมกัน:</strong> วงกลม $A$ และ $B$ แยกขาดจากกัน ($A \\cap B = \\emptyset$) จึงไม่ต้องลบส่วนซ้ำออก'
      : '<strong>ข้อสังเกต:</strong> เมื่อบวก $P(A) + P(B)$ พื้นที่ตรงกลาง $A \\cap B$ จะถูกนับซ้ำ 2 ครั้ง จึงต้องลบ $P(A \\cap B)$ ออก 1 ครั้ง';
    renderKatexIn($('sublab-venn'));
  }

  $('sl-pa').addEventListener('input', (e) => {
    vennState.pA = parseInt(e.target.value, 10) / 100;
    renderVenn();
  });
  $('sl-pb').addEventListener('input', (e) => {
    vennState.pB = parseInt(e.target.value, 10) / 100;
    renderVenn();
  });
  $('sl-pab').addEventListener('input', (e) => {
    vennState.pAB = parseInt(e.target.value, 10) / 100;
    renderVenn();
  });
  $('chk-mutually-exclusive').addEventListener('change', (e) => {
    vennState.mutuallyExclusive = e.target.checked;
    if (!vennState.mutuallyExclusive && vennState.pAB === 0) {
      vennState.pAB = round2(Math.min(0.15, Math.min(vennState.pA, vennState.pB)));
    }
    renderVenn();
  });

  ['union', 'inter', 'compA', 'onlyA', 'onlyB', 'neither'].forEach((reg) => {
    $('vreg-' + reg).addEventListener('click', () => {
      vennState.region = reg;
      ['union', 'inter', 'compA', 'onlyA', 'onlyB', 'neither'].forEach((r) => {
        $('vreg-' + r).classList.toggle('active', r === reg);
      });
      renderVenn();
    });
  });

  /* ================= SUB-LAB 3: CONDITIONAL & INDEPENDENCE ================= */
  const condState = {
    ab: 12,
    abc: 18,
    acb: 8,
    acbc: 12,
    condB: false
  };

  function renderCondVisuals() {
    const { ab, abc, acb, acbc, condB } = condState;
    const nA = ab + abc;
    const nAc = acb + acbc;
    const nB = ab + acb;
    const nBc = abc + acbc;
    const N = nA + nAc;

    $('val-nab').textContent = ab;
    $('val-nabc').textContent = abc;
    $('val-nacb').textContent = acb;
    $('val-nacbc').textContent = acbc;
    $('val-na').textContent = nA;
    $('val-nac').textContent = nAc;
    $('val-nb').textContent = nB;
    $('val-nbc').textContent = nBc;
    $('val-ntot').textContent = N;

    // Highlight / dim contingency cells when Condition on B is active
    $('btn-cond-b').classList.toggle('active', condB);
    $('btn-cond-b').textContent = condB ? 'กำลังกำหนดให้ B เกิดขึ้นแล้ว (คลิกเพื่อดูทั้งหมด)' : 'กำหนดให้ B เกิดขึ้นแล้ว';

    $('th-col-b').className = condB ? 'cell-b-focus' : '';
    $('td-ab').className = condB ? 'cell-ab-focus' : '';
    $('td-acb').className = condB ? 'cell-b-focus' : '';
    $('td-nb').className = condB ? 'cell-b-focus' : '';

    ['th-col-bc', 'th-col-tot', 'td-abc', 'td-na', 'td-acbc', 'td-nac', 'td-nbc', 'td-ntot'].forEach((id) => {
      $(id).className = condB ? 'cell-dimmed' : '';
    });

    const pA = N > 0 ? nA / N : 0;
    const pB = N > 0 ? nB / N : 0;
    const pAB = N > 0 ? ab / N : 0;
    const pAgivenB = nB > 0 ? ab / nB : 0;
    const pAgivenBc = nBc > 0 ? abc / nBc : 0;
    const pProd = pA * pB;
    const isIndep = N > 0 && (ab * N === nA * nB);

    const pill = $('indep-status-pill');
    pill.className = 'status-pill ' + (isIndep ? 'indep' : 'dep');
    pill.textContent = isIndep ? '✓ เหตุการณ์ A และ B เป็นอิสระต่อกัน' : '✕ ไม่เป็นอิสระต่อกัน (Dependent)';

    // Sample Space Shrink SVG
    const isDark = state.theme === 'dark';
    const txtCol = isDark ? '#F8FAFC' : '#0F172A';
    const mutedCol = isDark ? '#94A3B8' : '#475569';
    const bgBar = isDark ? '#1E293B' : '#E2E8F0';
    const wTotal = 460;
    const wB = N > 0 ? Math.max(40, (nB / N) * wTotal) : 40;
    const wAB = nB > 0 ? (ab / nB) * wB : 0;
    const wZoomAB = nB > 0 ? (ab / nB) * wTotal : 0;

    $('cond-visual-caption').textContent = condB
      ? `ปริภูมิตัวอย่างหดจาก S (${N} คน) เหลือเฉพาะวง B (${nB} คน) → ส่วนที่เป็น A คือ ${ab}/${nB}`
      : `ปริภูมิตัวอย่างทั้งหมด S = ${N} คน (คลิก "กำหนดให้ B เกิดขึ้นแล้ว" เพื่อหดปริภูมิตัวอย่าง)`;

    $('cond-shrink-svg').innerHTML = `
      <text x="30" y="20" fill="${mutedCol}" font-size="12" font-weight="700">ปริภูมิตัวอย่างทั้งหมด S (n(S) = ${N})</text>
      <rect x="30" y="28" width="${wTotal}" height="34" rx="8" fill="${bgBar}" opacity="${condB ? 0.35 : 1}"/>
      <rect x="30" y="28" width="${wB.toFixed(1)}" height="34" rx="8" fill="#2563EB" opacity="0.28" stroke="#2563EB" stroke-width="2"/>
      <rect x="30" y="28" width="${wAB.toFixed(1)}" height="34" rx="8" fill="#059669" opacity="0.85"/>
      <text x="${30 + wB / 2}" y="50" text-anchor="middle" fill="${txtCol}" font-size="12" font-weight="700">B (${nB})</text>
      <text x="${30 + wB + (wTotal - wB) / 2}" y="50" text-anchor="middle" fill="${mutedCol}" font-size="12" opacity="${condB ? 0.3 : 1}">B' (${nBc})</text>

      <path d="M 30 66 L 30 96 M ${(30 + wB).toFixed(1)} 66 L ${30 + wTotal} 96" stroke="#2563EB" stroke-width="1.5" stroke-dasharray="4,4" opacity="${condB ? 1 : 0.45}"/>

      <text x="30" y="92" fill="#2563EB" font-size="12" font-weight="700">เมื่อกำหนดให้ B เกิดขึ้นแล้ว → ขยายเฉพาะ B เป็น 100% (n(B) = ${nB})</text>
      <rect x="30" y="100" width="${wTotal}" height="38" rx="8" fill="#2563EB" opacity="${condB ? 0.22 : 0.12}" stroke="#2563EB" stroke-width="${condB ? 2.5 : 1.5}"/>
      <rect x="30" y="100" width="${wZoomAB.toFixed(1)}" height="38" rx="8" fill="#059669" opacity="${condB ? 0.92 : 0.65}"/>
      <text x="${30 + Math.max(48, wZoomAB / 2)}" y="124" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">A ∩ B (${ab})</text>
      ${wTotal - wZoomAB > 58 ? `<text x="${30 + wZoomAB + (wTotal - wZoomAB) / 2}" y="124" text-anchor="middle" fill="${txtCol}" font-size="12" font-weight="600">A' ∩ B (${acb})</text>` : ''}
    `;

    // Tree Diagram SVG
    const dimBc = condB ? 0.22 : 1;
    const strokeB = '#2563EB';
    const strokeBc = isDark ? '#64748B' : '#94A3B8';
    $('cond-tree-svg').innerHTML = `
      <circle cx="34" cy="112" r="7" fill="${strokeB}"/>
      <text x="20" y="116" text-anchor="end" fill="${txtCol}" font-size="12" font-weight="700">S</text>

      <!-- Branch B -->
      <line x1="41" y1="112" x2="178" y2="56" stroke="${strokeB}" stroke-width="3"/>
      <text x="104" y="72" text-anchor="middle" fill="${strokeB}" font-size="12" font-weight="700">P(B) = ${nB}/${N}</text>
      <circle cx="184" cy="56" r="14" fill="#2563EB"/>
      <text x="184" y="60" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">B</text>

      <!-- Branch B -> A -->
      <line x1="198" y1="56" x2="340" y2="28" stroke="#059669" stroke-width="3"/>
      <text x="270" y="33" text-anchor="middle" fill="#059669" font-size="12" font-weight="700">P(A|B) = ${ab}/${nB}</text>
      <rect x="344" y="14" width="166" height="28" rx="7" fill="rgba(5,150,105,0.16)" stroke="#059669" stroke-width="1.5"/>
      <text x="427" y="32" text-anchor="middle" fill="${txtCol}" font-size="12" font-weight="700">A ∩ B : ${ab}/${N} (${fmtDec(pAB, 3)})</text>

      <!-- Branch B -> A' -->
      <line x1="198" y1="56" x2="340" y2="84" stroke="${strokeB}" stroke-width="2"/>
      <text x="270" y="84" text-anchor="middle" fill="${mutedCol}" font-size="11" font-weight="600">P(A'|B) = ${acb}/${nB}</text>
      <rect x="344" y="70" width="166" height="28" rx="7" fill="${bgBar}" stroke="${strokeB}" stroke-width="1"/>
      <text x="427" y="88" text-anchor="middle" fill="${txtCol}" font-size="12" font-weight="600">A' ∩ B : ${acb}/${N}</text>

      <!-- Branch B' -->
      <g opacity="${dimBc}">
        <line x1="41" y1="112" x2="178" y2="168" stroke="${strokeBc}" stroke-width="2"/>
        <text x="104" y="156" text-anchor="middle" fill="${mutedCol}" font-size="12" font-weight="600">P(B') = ${nBc}/${N}</text>
        <circle cx="184" cy="168" r="14" fill="${strokeBc}"/>
        <text x="184" y="172" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">B'</text>

        <line x1="198" y1="168" x2="340" y2="140" stroke="${strokeBc}" stroke-width="2"/>
        <text x="270" y="146" text-anchor="middle" fill="${mutedCol}" font-size="11">P(A|B') = ${nBc > 0 ? abc + '/' + nBc : '0'}</text>
        <rect x="344" y="126" width="166" height="28" rx="7" fill="${bgBar}"/>
        <text x="427" y="144" text-anchor="middle" fill="${txtCol}" font-size="12">A ∩ B' : ${abc}/${N} (${fmtDec(pAgivenBc * (nBc / (N || 1)), 3)})</text>

        <line x1="198" y1="168" x2="340" y2="196" stroke="${strokeBc}" stroke-width="2"/>
        <text x="270" y="196" text-anchor="middle" fill="${mutedCol}" font-size="11">P(A'|B') = ${nBc > 0 ? acbc + '/' + nBc : '0'}</text>
        <rect x="344" y="182" width="166" height="28" rx="7" fill="${bgBar}"/>
        <text x="427" y="200" text-anchor="middle" fill="${txtCol}" font-size="12">A' ∩ B' : ${acbc}/${N}</text>
      </g>
    `;

    $('cond-formula-box').innerHTML =
      `$$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{${ab}/${N}}{${nB}/${N}} = ${fracTex(ab, nB)} \\approx ${fmtDec(pAgivenB, 4)}$$`;

    $('indep-formula-box').className = 'formula-box ' + (isIndep ? 'emerald' : 'amber');
    $('indep-formula-box').innerHTML =
      `<div><strong>ตรวจสอบความเป็นอิสระ:</strong> เปรียบเทียบ $P(A \\cap B)$ กับ $P(A) \\cdot P(B)$</div>` +
      `$$P(A \\cap B) = ${fracTex(ab, N)} \\approx ${fmtDec(pAB, 4)}$$` +
      `$$P(A) \\cdot P(B) = ${fracTex(nA, N)} \\times ${fracTex(nB, N)} = ${fracTex(nA * nB, N * N)} \\approx ${fmtDec(pProd, 4)}$$` +
      `<div style="font-size:0.9em;font-weight:700;">${isIndep
        ? 'สรุป: $P(A \\cap B) = P(A)P(B)$ และ $P(A \\mid B) = P(A)$ ดังนั้น A กับ B เป็นอิสระต่อกัน'
        : 'สรุป: $P(A \\cap B) \\neq P(A)P(B)$ (และ $P(A \\mid B) \\neq P(A)$) ดังนั้น A กับ B ไม่เป็นอิสระต่อกัน'}</div>`;

    renderKatexIn($('sublab-cond'));
  }

  ['dec-ab', 'inc-ab', 'dec-abc', 'inc-abc', 'dec-acb', 'inc-acb', 'dec-acbc', 'inc-acbc'].forEach((id) => {
    $(id).addEventListener('click', (e) => {
      const cell = e.currentTarget.dataset.cell;
      const delta = parseInt(e.currentTarget.dataset.delta, 10);
      const next = condState[cell] + delta;
      if (next < 0 || next > 60) return;
      // Ensure n(B) >= 1 so P(A|B) is always defined
      const nextB = (cell === 'ab' ? next : condState.ab) + (cell === 'acb' ? next : condState.acb);
      if (nextB < 1) {
        showToast('ต้องมีจำนวนในเหตุการณ์ B อย่างน้อย 1 เพื่อให้ P(B) > 0');
        return;
      }
      condState[cell] = next;
      renderCondVisuals();
    });
  });

  $('btn-cond-b').addEventListener('click', () => {
    condState.condB = !condState.condB;
    renderCondVisuals();
  });

  $('cpre-club').addEventListener('click', () => {
    condState.ab = 18; condState.abc = 12; condState.acb = 6; condState.acbc = 24;
    renderCondVisuals();
  });
  $('cpre-indep').addEventListener('click', () => {
    condState.ab = 12; condState.abc = 18; condState.acb = 8; condState.acbc = 12;
    renderCondVisuals();
  });
  $('cpre-med').addEventListener('click', () => {
    condState.ab = 9; condState.abc = 1; condState.acb = 4; condState.acbc = 36;
    renderCondVisuals();
  });

  /* ================= MODE 2: CLASSROOM QUIZ ================= */
  const quizState = lessonExamples.quizState();

  function makeWrongFracs(num, den) {
    const g = gcd(num, den);
    const rn = num / g, rd = den / g;
    const target = num / den;
    const set = new Set([`${rn}/${rd}`]);
    const candidates = [
      [Math.max(1, den - num), den],
      [Math.min(den - 1, num + 1), den],
      [Math.max(1, num - 1), den],
      [num, den + 1],
      [num + 2, den + 2],
      [Math.max(1, Math.round(num * 0.5)), den],
      [Math.min(den - 1, Math.round(num * 1.5)), den]
    ];
    const out = [];
    for (let i = 0; i < candidates.length && out.length < 3; i++) {
      let [a, b] = candidates[i];
      if (a <= 0 || b <= 0 || a >= b) continue;
      const gg = gcd(a, b);
      const key = `${a / gg}/${b / gg}`;
      if (!set.has(key) && Math.abs(a / b - target) > 0.001) {
        set.add(key);
        out.push(`$${fracTex(a, b)}$`);
      }
    }
    while (out.length < 3) {
      const a = Math.floor(Math.random() * 8) + 1;
      const b = a + Math.floor(Math.random() * 8) + 2;
      const gg = gcd(a, b);
      const key = `${a / gg}/${b / gg}`;
      if (!set.has(key)) {
        set.add(key);
        out.push(`$${fracTex(a, b)}$`);
      }
    }
    return out;
  }

  function makeWrongDecimals(val) {
    const set = new Set([fmtDec(val, 2)]);
    const deltas = [-0.15, -0.10, -0.05, 0.05, 0.10, 0.15, 0.20];
    const out = [];
    for (let i = 0; i < deltas.length && out.length < 3; i++) {
      const cand = round2(val + deltas[i]);
      if (cand > 0 && cand < 1 && !set.has(fmtDec(cand, 2))) {
        set.add(fmtDec(cand, 2));
        out.push(`$${fmtDec(cand, 2)}$`);
      }
    }
    return out;
  }

  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function generateQuizQuestion(cat) {
    const pool = cat === 'all' ? ['comb', 'add', 'cond', 'indep'] : [cat];
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    if (chosen === 'comb') {
      const R = Math.floor(Math.random() * 3) + 4; // 4..6
      const B = Math.floor(Math.random() * 3) + 3; // 3..5
      const N = R + B;
      const r = 3;
      const nS = comb(N, r);
      const nE = comb(R, 2) * comb(B, 1);
      const correctTex = `$${fracTex(nE, nS)}$`;
      const wrongs = makeWrongFracs(nE, nS);
      const opts = shuffleArr([{ tex: correctTex, ok: true }, ...wrongs.map((t) => ({ tex: t, ok: false }))]);
      return {
        tag: 'จัดหมู่ C(n,r)',
        prompt: `กล่องใบหนึ่งมีลูกบอลสีแดง ${R} ลูก และสีน้ำเงิน ${B} ลูก แตกต่างกันทั้งหมด ถ้าสุ่มหยิบลูกบอลพร้อมกัน 3 ลูก ความน่าจะเป็นที่จะได้ลูกบอลสีแดง 2 ลูก และสีน้ำเงิน 1 ลูก เท่ากับข้อใด`,
        options: opts,
        solution:
          `<p>1) หาจำนวนวิธีทั้งหมด: $n(S) = \\binom{${N}}{3} = ${nS}$</p>` +
          `<p>2) หาจำนวนวิธีที่ได้สีแดง 2 ลูก และสีน้ำเงิน 1 ลูก: $n(E) = \\binom{${R}}{2}\\binom{${B}}{1} = ${comb(R, 2)} \\times ${B} = ${nE}$</p>` +
          `<p>3) ดังนั้น $P(E) = \\frac{n(E)}{n(S)} = \\frac{${nE}}{${nS}} = ${fracTex(nE, nS)}$</p>`
      };
    }

    if (chosen === 'add') {
      if (Math.random() < 0.5) {
        const pA = [0.40, 0.45, 0.50, 0.55][Math.floor(Math.random() * 4)];
        const pB = [0.35, 0.40, 0.45][Math.floor(Math.random() * 3)];
        const pAB = [0.15, 0.20, 0.25][Math.floor(Math.random() * 3)];
        const union = round2(pA + pB - pAB);
        const neither = round2(1 - union);
        const correctTex = `$${fmtDec(neither, 2)}$`;
        const wrongs = makeWrongDecimals(neither);
        const opts = shuffleArr([{ tex: correctTex, ok: true }, ...wrongs.map((t) => ({ tex: t, ok: false }))]);
        return {
          tag: 'กฎการบวก / เติมเต็ม',
          prompt: `กำหนดให้ $P(A) = ${fmtDec(pA, 2)}$, $P(B) = ${fmtDec(pB, 2)}$ และ $P(A \\cap B) = ${fmtDec(pAB, 2)}$ จงหาค่าของ $P(A' \\cap B')$`,
          options: opts,
          solution:
            `<p>1) ใช้กฎการบวกหา $P(A \\cup B) = P(A) + P(B) - P(A \\cap B) = ${fmtDec(pA, 2)} + ${fmtDec(pB, 2)} - ${fmtDec(pAB, 2)} = ${fmtDec(union, 2)}$</p>` +
            `<p>2) จากกฎของเดอมอร์แกน $A' \\cap B' = (A \\cup B)'$ จึงได้</p>` +
            `<p>$$P(A' \\cap B') = 1 - P(A \\cup B) = 1 - ${fmtDec(union, 2)} = ${fmtDec(neither, 2)}$$</p>`
        };
      } else {
        const good = Math.floor(Math.random() * 3) + 5; // 5..7
        const bad = Math.floor(Math.random() * 2) + 3; // 3..4
        const N = good + bad;
        const nS = comb(N, 2);
        const noBad = comb(good, 2);
        const nE = nS - noBad;
        const correctTex = `$${fracTex(nE, nS)}$`;
        const wrongs = makeWrongFracs(nE, nS);
        const opts = shuffleArr([{ tex: correctTex, ok: true }, ...wrongs.map((t) => ({ tex: t, ok: false }))]);
        return {
          tag: 'กฎการบวก / อย่างน้อย 1',
          prompt: `สินค้าในกล่องมี ${N} ชิ้น เป็นสินค้าชำรุด ${bad} ชิ้น และสินค้าดี ${good} ชิ้น ถ้าสุ่มหยิบพร้อมกัน 2 ชิ้น ความน่าจะเป็นที่จะได้สินค้าชำรุด<strong>อย่างน้อย 1 ชิ้น</strong>เท่ากับข้อใด`,
          options: opts,
          solution:
            `<p>ใช้เหตุการณ์เติมเต็ม $P(\\text{ชำรุดอย่างน้อย 1}) = 1 - P(\\text{ได้สินค้าดีทั้ง 2 ชิ้น})$</p>` +
            `<p>1) $n(S) = \\binom{${N}}{2} = ${nS}$ และ $n(E') = \\binom{${good}}{2} = ${noBad}$</p>` +
            `<p>2) ดังนั้น $P(E) = 1 - \\frac{${noBad}}{${nS}} = \\frac{${nE}}{${nS}} = ${fracTex(nE, nS)}$</p>`
        };
      }
    }

    if (chosen === 'cond') {
      const ab = [6, 8, 9, 12][Math.floor(Math.random() * 4)];
      const acb = [4, 6, 8][Math.floor(Math.random() * 3)];
      const nB = ab + acb;
      const abc = [5, 7, 10][Math.floor(Math.random() * 3)];
      const acbc = [10, 12, 15][Math.floor(Math.random() * 3)];
      const N = nB + abc + acbc;
      const correctTex = `$${fracTex(ab, nB)}$`;
      const wrongs = makeWrongFracs(ab, nB);
      const opts = shuffleArr([{ tex: correctTex, ok: true }, ...wrongs.map((t) => ({ tex: t, ok: false }))]);
      return {
        tag: 'ความน่าจะเป็นแบบมีเงื่อนไข',
        prompt: `นักเรียนกลุ่มหนึ่งมี ${N} คน มีผู้ชอบคณิตศาสตร์ ($A$) จำนวน ${ab + abc} คน ชอบวิทยาศาสตร์ ($B$) จำนวน ${nB} คน และชอบทั้งสองวิชาจำนวน ${ab} คน ถ้าสุ่มนักเรียน 1 คนแล้วทราบว่าเขาชอบวิทยาศาสตร์ ความน่าจะเป็นที่เขาจะชอบคณิตศาสตร์ด้วย ($P(A \\mid B)$) เท่ากับข้อใด`,
        options: opts,
        solution:
          `<p>เมื่อทราบว่าเกิดเหตุการณ์ $B$ แล้ว ปริภูมิตัวอย่างจะหดเหลือเฉพาะกลุ่มที่ชอบวิทยาศาสตร์ $n(B) = ${nB}$ คน</p>` +
          `<p>$$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{n(A \\cap B)}{n(B)} = \\frac{${ab}}{${nB}} = ${fracTex(ab, nB)}$$</p>`
      };
    }

    // indep
    const pA = [0.40, 0.50, 0.60][Math.floor(Math.random() * 3)];
    const pB = [0.30, 0.40, 0.50][Math.floor(Math.random() * 3)];
    const pAB = round2(pA * pB);
    const union = round2(pA + pB - pAB);
    const correctTex = `$${fmtDec(union, 2)}$`;
    const wrongs = makeWrongDecimals(union);
    const opts = shuffleArr([{ tex: correctTex, ok: true }, ...wrongs.map((t) => ({ tex: t, ok: false }))]);
    return {
      tag: 'เหตุการณ์อิสระ',
      prompt: `กำหนดให้เหตุการณ์ $A$ และ $B$ เป็นอิสระต่อกัน โดยมี $P(A) = ${fmtDec(pA, 2)}$ และ $P(B) = ${fmtDec(pB, 2)}$ จงหาค่าของ $P(A \\cup B)$`,
      options: opts,
      solution:
        `<p>1) เนื่องจาก $A$ และ $B$ เป็นอิสระต่อกัน จะได้ $P(A \\cap B) = P(A) \\cdot P(B) = ${fmtDec(pA, 2)} \\times ${fmtDec(pB, 2)} = ${fmtDec(pAB, 2)}$</p>` +
        `<p>2) แทนลงในกฎการบวก:</p>` +
        `<p>$$P(A \\cup B) = P(A) + P(B) - P(A \\cap B) = ${fmtDec(pA, 2)} + ${fmtDec(pB, 2)} - ${fmtDec(pAB, 2)} = ${fmtDec(union, 2)}$$</p>`
    };
  }

  function loadNewQuestion() {
    quizState.qNum++;
    quizState.current = generateQuizQuestion(quizState.cat);
    quizState.selectedIdx = -1;
    quizState.revealed = false;
    renderQuiz();
  }

  function renderQuiz() {
    const q = quizState.current;
    if (!q) return;
    $('quiz-cat-tag').textContent = q.tag;
    $('quiz-qnum').textContent = `ข้อที่ ${quizState.qNum}`;
    $('quiz-score-badge').textContent = `คะแนน: ${quizState.score} / ${quizState.answered}`;
    $('quiz-prompt').innerHTML = q.prompt;

    const letters = ['ก', 'ข', 'ค', 'ง'];
    const optWrap = $('quiz-options');
    optWrap.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt-btn';
      if (quizState.selectedIdx === idx) btn.classList.add('selected');
      if (quizState.revealed) {
        if (opt.ok) btn.classList.add('correct');
        else if (quizState.selectedIdx === idx) btn.classList.add('wrong');
      }
      btn.innerHTML = `<span class="opt-letter">${letters[idx]}</span><span>${opt.tex}</span>`;
      btn.addEventListener('click', () => {
        if (quizState.revealed) return;
        quizState.selectedIdx = idx;
        renderQuiz();
      });
      optWrap.appendChild(btn);
    });

    $('btn-quiz-reveal').textContent = quizState.revealed ? 'ซ่อนเฉลย (Space)' : 'เฉลยคำตอบ (Space)';
    $('quiz-solution').classList.toggle('visible', quizState.revealed);
    $('quiz-solution-body').innerHTML = q.solution;

    const fb = $('quiz-feedback');
    if (!quizState.revealed) {
      fb.textContent = quizState.selectedIdx >= 0 ? `เลือกตัวเลือก ${letters[quizState.selectedIdx]} แล้ว กด Space เพื่อตรวจคำตอบ` : 'เลือกตัวเลือกหรือกด Space เพื่อเปิดเฉลยหน้าชั้น';
      fb.style.color = 'var(--text-soft)';
    } else if (quizState.selectedIdx >= 0) {
      const isOk = q.options[quizState.selectedIdx].ok;
      fb.textContent = isOk ? '✓ ยอดเยี่ยม! คำตอบถูกต้อง' : '✕ ยังไม่ถูก ดูวิธีคิดด้านล่างได้เลย';
      fb.style.color = isOk ? 'var(--emerald)' : 'var(--rose)';
    } else {
      fb.textContent = 'เปิดเฉลยคำตอบแล้ว';
      fb.style.color = 'var(--primary)';
    }

    renderKatexIn($('panel-quiz'));
  }

  function toggleQuizReveal() {
    if (!quizState.current) return;
    const wasRevealed = quizState.revealed;
    quizState.revealed = !quizState.revealed;
    if (!wasRevealed && quizState.revealed && quizState.selectedIdx >= 0 && !quizState.current._scored) {
      quizState.current._scored = true;
      quizState.answered++;
      if (quizState.current.options[quizState.selectedIdx].ok) quizState.score++;
    }
    renderQuiz();
  }

  $('btn-quiz-reveal').addEventListener('click', toggleQuizReveal);
  $('btn-quiz-new').addEventListener('click', loadNewQuestion);

  ['all', 'comb', 'add', 'cond', 'indep'].forEach((c) => {
    $('qcat-' + c).addEventListener('click', () => {
      quizState.cat = c;
      ['all', 'comb', 'add', 'cond', 'indep'].forEach((k) => $('qcat-' + k).classList.toggle('active', k === c));
      loadNewQuestion();
    });
  });

  /* ================= KEYBOARD SHORTCUTS ================= */
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') {
      if (state.mode === 'quiz') {
        e.preventDefault();
        toggleQuizReveal();
      }
    } else if (e.key === 'r' || e.key === 'R') {
      if (state.mode === 'quiz') {
        e.preventDefault();
        loadNewQuestion();
        showToast('สุ่มโจทย์ข้อใหม่แล้ว');
      }
    }
  });

  /* ================= INITIALIZATION ================= */
  function initAll() {
    applyTheme();
    applyFont();
    buildEventSelect();
    renderCombUI();
    renderVenn();
    renderCondVisuals();
    loadNewQuestion();
    renderKatexIn(document.body);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  window.addEventListener('load', () => renderKatexIn(document.body));
})();

window.KruLessonLoaded = true;
