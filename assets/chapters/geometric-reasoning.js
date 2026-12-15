(function () {
  'use strict';

  /* ================= Safe Storage & Helpers ================= */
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
      /* ignore storage restrictions */
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function renderMathIn(root) {
    const nodes = (root || document).querySelectorAll('.math-inline, .math-block');
    nodes.forEach((node) => {
      const tex = node.getAttribute('data-tex');
      if (!tex) return;
      if (window.katex && typeof window.katex.render === 'function') {
        try {
          window.katex.render(tex, node, {
            displayMode: node.classList.contains('math-block'),
            throwOnError: false,
            strict: false
          });
        } catch (err) {
          node.textContent = tex;
        }
      } else {
        node.textContent = tex
          .replace(/\\triangle/g, '△')
          .replace(/\\angle/g, '∠')
          .replace(/\\cong/g, '≅')
          .replace(/\\parallel/g, '∥')
          .replace(/\\perp/g, '⊥')
          .replace(/\\to/g, '→')
          .replace(/\\leftrightarrow/g, '↔')
          .replace(/\\circ/g, '°')
          .replace(/\\overline\{([^}]+)\}/g, '$1')
          .replace(/\\overrightarrow\{([^}]+)\}/g, '$1')
          .replace(/\\overleftrightarrow\{([^}]+)\}/g, '$1');
      }
    });
  }

  function mathSpan(tex) {
    const safeTex = tex.replace(/"/g, '&quot;');
    return `<span class="math-inline" data-tex="${safeTex}"></span>`;
  }

  /* ================= Global App State ================= */
  const state = {
    activeTab: 't41',
    phase: 'explore', // explore | predict | summary
    theme: safeGet('kru-do-math:theme', 'light'),
    fontScale: parseInt(safeGet('krudo_m2_ch4_font', '1'), 10) || 1,
    // 4.1
    fIdx: 0,
    sortQuizIdx: 0,
    sortQuizAnswered: null,
    sortQuizRevealed: false,
    condIdx: 0,
    condConverse: false,
    condGuess: null,
    condRevealed: false,
    // 4.2
    constId: 'bisect_angle',
    constProgress: 0, // 0..100
    constPlaying: false,
    constShowProof: false,
    constReasonRevealed: true,
    // 4.3
    proofId: 'isosceles',
    proofActiveStep: 0, // 0..3
    proofRevealedCount: 4, // 0..4
    proofDrag: {
      isosceles: { ax: 280, ay: 68 },
      parallelogram: { dx: 205, dy: 96 },
      exterior_angle: { ax: 215, ay: 82 }
    }
  };

  /* ================= Curriculum Data: 4.1 ================= */
  const {FOUNDATIONS, SORT_QUIZ, CONDITIONALS, CONSTRUCTIONS, PROOFS, SUMMARIES} = lessonData(mathSpan);

  /* ================= Theme, Font Scale & Header Controls ================= */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.getElementById('theme-label').textContent = state.theme === 'dark' ? '☀️ โหมดสว่าง' : '🌙 โหมดมืด';
    safeSet('kru-do-math:theme', state.theme);
  }

  function applyFontScale() {
    document.documentElement.setAttribute('data-font-scale', String(state.fontScale));
    const labels = { 1: 'A+ ขยายฟอนต์', 2: 'A++ ใหญ่', 3: 'A กลับปกติ' };
    document.getElementById('btn-font-scale').textContent = labels[state.fontScale] || 'A+ ขยายฟอนต์';
    safeSet('krudo_m2_ch4_font', String(state.fontScale));
  }

  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });

  document.getElementById('btn-font-scale').addEventListener('click', () => {
    state.fontScale = state.fontScale >= 3 ? 1 : state.fontScale + 1;
    applyFontScale();
  });

  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    const fsLabel = document.getElementById('fs-label');
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().then(() => {
          fsLabel.textContent = '🗗 ออกเต็มจอ';
        }).catch(() => {
          showToast('เบราว์เซอร์จำกัดการเปิดเต็มจอในหน้าต่างนี้');
        });
      } else {
        showToast('อุปกรณ์นี้ไม่รองรับโหมดเต็มจออัตโนมัติ');
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().then(() => {
        fsLabel.textContent = '⛶ เต็มจอ';
      }).catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    document.getElementById('fs-label').textContent = document.fullscreenElement ? '🗗 ออกเต็มจอ' : '⛶ เต็มจอ';
  });

  /* ================= Tab & 3-Phase Teaching Pace ================= */
  function setActiveTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `panel-${tabId}`);
    });
    renderSummary();
    if (tabId === 't42') renderConstruction();
    if (tabId === 't43') renderProofAll();
  }

  function setPhase(phase) {
    state.phase = phase;
    document.querySelectorAll('.pace-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.phase === phase);
    });

    const banner = document.getElementById('phase-banner');
    const text = document.getElementById('phase-banner-text');
    const quickBtn = document.getElementById('btn-quick-reveal');
    banner.className = 'phase-banner';

    if (phase === 'explore') {
      text.innerHTML = '<strong>ขั้นที่ 1 สำรวจ/สร้าง:</strong> ให้นักเรียนสังเกตตัวอย่าง สลับบทกลับ กดเล่นวงเวียนทีละขั้น หรือลากจุดบนรูปเรขาคณิต';
      quickBtn.style.display = 'none';
      state.condRevealed = true;
      state.constReasonRevealed = true;
      state.proofRevealedCount = 4;
    } else if (phase === 'predict') {
      banner.classList.add('phase-predict');
      text.innerHTML = '<strong>ขั้นที่ 2 ทายเหตุผล:</strong> ซ่อนเฉลยไว้ก่อนเพื่อถามนักเรียนหน้าชั้น จากนั้นกดปุ่ม <span class="kbd">Space</span> หรือ <span class="kbd">R</span> เพื่อเปิดเฉลยทีละขั้น';
      quickBtn.style.display = 'inline-flex';
      state.condRevealed = false;
      state.condGuess = null;
      state.sortQuizRevealed = false;
      state.sortQuizAnswered = null;
      state.constReasonRevealed = false;
      state.proofRevealedCount = 0;
      state.proofActiveStep = -1;
    } else {
      banner.classList.add('phase-summary');
      text.innerHTML = '<strong>ขั้นที่ 3 สรุปทฤษฎีบท:</strong> แสดงกรอบสรุปสาระสำคัญและทฤษฎีบทประจำหัวข้อด้านล่าง พร้อมจดบันทึก';
      quickBtn.style.display = 'none';
      state.condRevealed = true;
      state.constReasonRevealed = true;
      state.proofRevealedCount = 4;
    }

    renderSummary();
    render41All();
    renderConstruction();
    renderProofAll();
  }

  function renderSummary() {
    const panel = document.getElementById('summary-panel');
    if (state.phase !== 'summary') {
      panel.classList.remove('visible');
      return;
    }
    panel.classList.add('visible');
    const data = SUMMARIES[state.activeTab];
    document.getElementById('summary-topic-badge').textContent = data.badge;
    document.getElementById('summary-grid').innerHTML = data.cards.map((c) => `
      <div class="summary-card">
        <h4>${c.h}</h4>
        <div style="font-size:0.9em;">${c.b}</div>
      </div>
    `).join('');
    renderMathIn(panel);
  }

  function triggerStepReveal() {
    if (state.activeTab === 't41') {
      if (!state.condRevealed) {
        state.condRevealed = true;
        renderConditional();
        showToast('เปิดเฉลยประโยคเงื่อนไขและตัวอย่างโต้แย้งแล้ว');
      } else if (!state.sortQuizRevealed) {
        state.sortQuizRevealed = true;
        renderSortQuiz();
        showToast('เปิดเฉลยกิจกรรมคัดแยกแล้ว');
      } else {
        state.condConverse = !state.condConverse;
        state.condGuess = null;
        state.condRevealed = false;
        renderConditional();
        showToast('สลับเป็น ' + (state.condConverse ? 'บทกลับ (q → p)' : 'ประโยคเงื่อนไข (p → q)'));
      }
    } else if (state.activeTab === 't42') {
      if (!state.constShowProof) {
        state.constShowProof = true;
        state.constReasonRevealed = true;
        renderConstruction();
        showToast('แสดงสามเหลี่ยมพิสูจน์และเหตุผลแล้ว');
      } else if (!state.constReasonRevealed) {
        state.constReasonRevealed = true;
        renderConstruction();
        showToast('เปิดเฉลยเหตุผลความเท่ากันทุกประการแล้ว');
      } else {
        stepConstructionNext();
      }
    } else if (state.activeTab === 't43') {
      if (state.proofRevealedCount < 4) {
        state.proofRevealedCount += 1;
        state.proofActiveStep = state.proofRevealedCount - 1;
        renderProofAll();
        showToast(`เฉลยพิสูจน์ขั้นที่ ${state.proofRevealedCount} / 4`);
      } else {
        state.proofActiveStep = (state.proofActiveStep + 1) % 4;
        renderProofAll();
      }
    }
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  document.querySelectorAll('.pace-btn').forEach((btn) => {
    btn.addEventListener('click', () => setPhase(btn.dataset.phase));
  });

  document.getElementById('btn-quick-reveal').addEventListener('click', triggerStepReveal);

  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      triggerStepReveal();
    }
  });

  /* ================= TAB 4.1 LOGIC ================= */
  function renderFoundation() {
    document.querySelectorAll('.f-card').forEach((c) => {
      c.classList.toggle('active', Number(c.dataset.fidx) === state.fIdx);
    });
    const f = FOUNDATIONS[state.fIdx];
    const box = document.getElementById('foundation-detail');
    box.innerHTML = `
      <div style="font-weight:700; color:var(--primary); margin-bottom:0.25rem;">${f.title}</div>
      <p style="margin:0 0 0.5rem; font-size:0.92em;">${f.desc}</p>
      <ul style="margin:0 0 0.5rem; padding-left:1.25rem; font-size:0.9em;">
        ${f.examples.map((ex) => `<li>${ex}</li>`).join('')}
      </ul>
      <div style="font-size:0.84em; color:var(--text-muted);">💡 ${f.note}</div>
    `;
    renderMathIn(box);
  }

  function renderSortQuiz() {
    const q = SORT_QUIZ[state.sortQuizIdx];
    document.getElementById('sort-quiz-counter').textContent = `ข้อ ${state.sortQuizIdx + 1} / ${SORT_QUIZ.length}`;
    document.getElementById('sort-quiz-prompt').textContent = q.text;
    const fb = document.getElementById('sort-quiz-feedback');
    document.querySelectorAll('.sort-opt-btn').forEach((b) => {
      const val = Number(b.dataset.ans);
      b.className = 'btn btn-sm sort-opt-btn';
      if (state.sortQuizRevealed) {
        if (val === q.ans) b.classList.add('btn-emerald');
        else if (state.sortQuizAnswered === val) b.classList.add('btn-rose');
      } else if (state.sortQuizAnswered === val) {
        b.classList.add('btn-primary');
      }
    });

    if (state.sortQuizRevealed) {
      const ok = state.sortQuizAnswered === q.ans;
      const prefix = state.sortQuizAnswered === null ? 'เฉลย: ' : (ok ? '✓ ถูกต้อง! ' : '✗ ยังไม่ตรง — ');
      fb.innerHTML = `<span style="font-weight:700; color:${state.sortQuizAnswered === null ? 'var(--primary)' : (ok ? 'var(--emerald)' : 'var(--rose)')};">${prefix}</span>${q.explain}`;
    } else {
      fb.innerHTML = '<span style="color:var(--text-muted);">คลิกเลือกประเภทด้านบน หรือกด "เฉลยข้อนี้"</span>';
    }
  }

  document.getElementById('foundation-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.f-card');
    if (!card) return;
    state.fIdx = Number(card.dataset.fidx);
    renderFoundation();
  });

  document.getElementById('sort-quiz-options').addEventListener('click', (e) => {
    const btn = e.target.closest('.sort-opt-btn');
    if (!btn) return;
    state.sortQuizAnswered = Number(btn.dataset.ans);
    state.sortQuizRevealed = true;
    renderSortQuiz();
  });

  document.getElementById('btn-sort-reveal').addEventListener('click', () => {
    state.sortQuizRevealed = true;
    renderSortQuiz();
  });

  document.getElementById('btn-sort-next').addEventListener('click', () => {
    state.sortQuizIdx = (state.sortQuizIdx + 1) % SORT_QUIZ.length;
    state.sortQuizAnswered = null;
    state.sortQuizRevealed = false;
    renderSortQuiz();
  });

  function renderCondSelector() {
    const wrap = document.getElementById('cond-selector');
    wrap.innerHTML = CONDITIONALS.map((c, idx) => `
      <button type="button" class="seg-btn ${idx === state.condIdx ? 'active' : ''}" data-cidx="${idx}">${c.short}</button>
    `).join('');
  }

  function renderConditionalSVG(item, isConverse, showDetail) {
    const svg = document.getElementById('svg-cond');
    let content = `
      <defs>
        <pattern id="grid41" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--svg-grid)" stroke-width="0.8"/>
        </pattern>
      </defs>
      <rect width="520" height="220" fill="url(#grid41)"/>
    `;

    if (!showDetail) {
      content += `
        <text x="260" y="102" text-anchor="middle" fill="var(--text-muted)" font-size="16" font-weight="700">
          ซ่อนแผนภาพตัวอย่างไว้ (ขั้นทายเหตุผล)
        </text>
        <text x="260" y="128" text-anchor="middle" fill="var(--amber)" font-size="13" font-weight="600">
          ให้นักเรียนลองยกตัวอย่างโต้แย้งก่อนกดเฉลย (Space / R)
        </text>
      `;
      svg.innerHTML = content;
      return;
    }

    if (item.svgType === 'tri_iso') {
      if (!isConverse) {
        content += `
          <polygon points="260,34 170,178 350,178" fill="rgba(5,150,105,0.14)" stroke="#059669" stroke-width="3"/>
          <text x="200" y="108" fill="#059669" font-weight="700" font-size="14">5</text>
          <text x="315" y="108" fill="#059669" font-weight="700" font-size="14">5</text>
          <text x="260" y="198" text-anchor="middle" fill="#059669" font-weight="700" font-size="14">5 (ด้านเท่ากัน 3 ด้าน ≥ 2 ด้าน)</text>
          <text x="260" y="22" text-anchor="middle" fill="var(--text)" font-weight="700" font-size="13">สามเหลี่ยมด้านเท่า เป็นสามเหลี่ยมหน้าจั่วเสมอ</text>
        `;
      } else {
        content += `
          <polygon points="260,34 210,180 310,180" fill="rgba(220,38,38,0.14)" stroke="#DC2626" stroke-width="3"/>
          <text x="220" y="112" fill="#DC2626" font-weight="700" font-size="14">5</text>
          <text x="292" y="112" fill="#DC2626" font-weight="700" font-size="14">5</text>
          <text x="260" y="200" text-anchor="middle" fill="#DC2626" font-weight="700" font-size="14">ฐาน = 3 (ไม่เท่ากับ 5)</text>
          <text x="260" y="22" text-anchor="middle" fill="#DC2626" font-weight="700" font-size="13">ตัวอย่างโต้แย้ง: หน้าจั่ว (5, 5, 3) แต่ไม่ด้านเท่า!</text>
        `;
      }
    } else if (item.svgType === 'rect_sq') {
      if (!isConverse) {
        content += `
          <rect x="200" y="48" width="120" height="120" fill="rgba(5,150,105,0.14)" stroke="#059669" stroke-width="3"/>
          <rect x="200" y="152" width="16" height="16" fill="none" stroke="#059669" stroke-width="2"/>
          <rect x="304" y="152" width="16" height="16" fill="none" stroke="#059669" stroke-width="2"/>
          <text x="260" y="190" text-anchor="middle" fill="#059669" font-weight="700" font-size="14">4 × 4 (มุมฉากทุกมุม → เป็นสี่เหลี่ยมผืนผ้า)</text>
        `;
      } else {
        content += `
          <rect x="145" y="64" width="230" height="100" fill="rgba(220,38,38,0.14)" stroke="#DC2626" stroke-width="3"/>
          <rect x="145" y="148" width="16" height="16" fill="none" stroke="#DC2626" stroke-width="2"/>
          <text x="260" y="54" text-anchor="middle" fill="#DC2626" font-weight="700" font-size="14">ยาว 6 หน่วย</text>
          <text x="386" y="118" fill="#DC2626" font-weight="700" font-size="14">กว้าง 3</text>
          <text x="260" y="192" text-anchor="middle" fill="#DC2626" font-weight="700" font-size="13">ตัวอย่างโต้แย้ง: เป็นสี่เหลี่ยมผืนผ้า แต่ด้านไม่เท่ากันจึงไม่เป็นจัตุรัส</text>
        `;
      }
    } else if (item.svgType === 'parallel_alt') {
      content += `
        <line x1="90" y1="68" x2="430" y2="68" stroke="#059669" stroke-width="3"/>
        <line x1="90" y1="158" x2="430" y2="158" stroke="#059669" stroke-width="3"/>
        <line x1="330" y1="26" x2="190" y2="196" stroke="#2563EB" stroke-width="3"/>
        <path d="M 278 68 A 24 24 0 0 0 286 87" fill="none" stroke="#7C3AED" stroke-width="3"/>
        <path d="M 244 158 A 24 24 0 0 0 236 139" fill="none" stroke="#7C3AED" stroke-width="3"/>
        <text x="264" y="96" fill="#7C3AED" font-weight="700" font-size="14">∠1</text>
        <text x="242" y="142" fill="#7C3AED" font-weight="700" font-size="14">∠2</text>
        <text x="260" y="210" text-anchor="middle" fill="#059669" font-weight="700" font-size="13">เป็นจริงทั้งไปและกลับ (AB ∥ CD ก็ต่อเมื่อ มุมแย้งเท่ากัน)</text>
      `;
    } else if (item.svgType === 'angle_45') {
      if (!isConverse) {
        content += `
          <path d="M 110 165 L 110 75 M 110 165 L 200 165" stroke="#059669" stroke-width="3"/>
          <rect x="110" y="147" width="18" height="18" fill="none" stroke="#059669" stroke-width="2"/>
          <text x="145" y="135" fill="#059669" font-weight="700" font-size="14">∠A = 90°</text>
          <path d="M 310 165 L 310 75 M 310 165 L 400 165" stroke="#059669" stroke-width="3"/>
          <rect x="310" y="147" width="18" height="18" fill="none" stroke="#059669" stroke-width="2"/>
          <text x="345" y="135" fill="#059669" font-weight="700" font-size="14">∠B = 90°</text>
          <text x="260" y="202" text-anchor="middle" fill="#059669" font-weight="700" font-size="13">มุมฉากทุกมุมมีขนาด 90° จึงเท่ากันเสมอ</text>
        `;
      } else {
        content += `
          <path d="M 100 165 L 195 165 M 100 165 L 170 95" stroke="#DC2626" stroke-width="3"/>
          <path d="M 135 165 A 35 35 0 0 0 125 140" fill="none" stroke="#DC2626" stroke-width="2.5"/>
          <text x="145" y="150" fill="#DC2626" font-weight="700" font-size="14">45°</text>
          <path d="M 310 165 L 405 165 M 310 165 L 380 95" stroke="#DC2626" stroke-width="3"/>
          <path d="M 345 165 A 35 35 0 0 0 335 140" fill="none" stroke="#DC2626" stroke-width="2.5"/>
          <text x="355" y="150" fill="#DC2626" font-weight="700" font-size="14">45°</text>
          <text x="260" y="202" text-anchor="middle" fill="#DC2626" font-weight="700" font-size="13">ตัวอย่างโต้แย้ง: มุม 45° เท่ากัน แต่ไม่ใช่มุมฉาก!</text>
        `;
      }
    } else {
      if (!isConverse) {
        content += `
          <polygon points="100,170 220,170 140,65" fill="rgba(5,150,105,0.14)" stroke="#059669" stroke-width="3"/>
          <polygon points="300,170 420,170 340,65" fill="rgba(5,150,105,0.14)" stroke="#059669" stroke-width="3"/>
          <text x="260" y="125" text-anchor="middle" fill="#059669" font-weight="700" font-size="18">≅</text>
          <text x="260" y="202" text-anchor="middle" fill="#059669" font-weight="700" font-size="13">ทับกันสนิท → พื้นที่เท่ากันเสมอ</text>
        `;
      } else {
        content += `
          <polygon points="85,170 205,170 145,70" fill="rgba(220,38,38,0.13)" stroke="#DC2626" stroke-width="3"/>
          <text x="145" y="188" text-anchor="middle" fill="#DC2626" font-size="12" font-weight="700">ฐาน 6, สูง 4 (พท. = 12)</text>
          <polygon points="275,170 435,170 355,95" fill="rgba(220,38,38,0.13)" stroke="#DC2626" stroke-width="3"/>
          <text x="355" y="188" text-anchor="middle" fill="#DC2626" font-size="12" font-weight="700">ฐาน 8, สูง 3 (พท. = 12)</text>
          <text x="260" y="34" text-anchor="middle" fill="#DC2626" font-weight="700" font-size="13">ตัวอย่างโต้แย้ง: พื้นที่ 12 เท่ากัน แต่รูปร่างไม่เท่ากันทุกประการ!</text>
        `;
      }
    }
    svg.innerHTML = content;
  }

  function renderConditional() {
    const item = CONDITIONALS[state.condIdx];
    const isConv = state.condConverse;
    document.getElementById('btn-cond-forward').classList.toggle('active', !isConv);
    document.getElementById('btn-cond-converse').classList.toggle('active', isConv);
    document.getElementById('cond-mode-badge').textContent = isConv ? 'บทกลับ q → p' : 'ประโยคเงื่อนไข p → q';

    document.getElementById('pq-left-label').textContent = isConv ? 'เหตุใหม่ (q)' : 'เหตุ (p)';
    document.getElementById('pq-right-label').textContent = isConv ? 'ผลใหม่ (p)' : 'ผล (q)';
    document.getElementById('pq-left-text').innerHTML = 'ถ้า ' + (isConv ? item.q : item.p);
    document.getElementById('pq-right-text').innerHTML = 'แล้ว ' + (isConv ? item.p : item.q);

    const isTrue = isConv ? item.converseTrue : item.forwardTrue;
    const explain = isConv ? item.converseExplain : item.forwardExplain;
    const verdictArea = document.getElementById('cond-verdict-area');
    verdictArea.className = 'verdict-box';

    if (!state.condRevealed) {
      verdictArea.innerHTML = `<div class="masked-box" id="cond-mask-click">ให้นักเรียนทายว่า “จริง” หรือ “เท็จ” แล้วคลิกที่นี่ หรือกด Space / R เพื่อเฉลย</div>`;
      const maskBtn = document.getElementById('cond-mask-click');
      if (maskBtn) {
        maskBtn.addEventListener('click', () => {
          state.condRevealed = true;
          renderConditional();
        });
      }
    } else {
      verdictArea.classList.add(isTrue ? 'is-true' : 'is-false');
      let guessLine = '';
      if (state.condGuess !== null) {
        const correct = state.condGuess === isTrue;
        guessLine = `<div style="margin-bottom:0.35rem; font-weight:700;">${correct ? '🎉 ทายถูก!' : '💡 ลองดูเหตุผลกัน:'}</div>`;
      }
      verdictArea.innerHTML = `
        ${guessLine}
        <div style="font-weight:700; font-size:1em; margin-bottom:0.25rem; color:${isTrue ? 'var(--emerald)' : 'var(--rose)'};">
          ค่าความจริง: ${isTrue ? '✓ เป็นจริง (True)' : '✗ เป็นเท็จ (False)'}
        </div>
        <div style="font-size:0.92em;">${explain}</div>
      `;
    }

    renderConditionalSVG(item, isConv, state.condRevealed);
    renderMathIn(document.getElementById('panel-t41'));
  }

  function render41All() {
    renderFoundation();
    renderSortQuiz();
    renderCondSelector();
    renderConditional();
  }

  document.getElementById('cond-selector').addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    state.condIdx = Number(b.dataset.cidx);
    state.condConverse = false;
    state.condGuess = null;
    state.condRevealed = state.phase !== 'predict';
    renderCondSelector();
    renderConditional();
  });

  document.getElementById('btn-cond-forward').addEventListener('click', () => {
    state.condConverse = false;
    state.condGuess = null;
    state.condRevealed = state.phase !== 'predict';
    renderConditional();
  });

  document.getElementById('btn-cond-converse').addEventListener('click', () => {
    state.condConverse = true;
    state.condGuess = null;
    state.condRevealed = state.phase !== 'predict';
    renderConditional();
  });

  document.getElementById('btn-guess-true').addEventListener('click', () => {
    state.condGuess = true;
    state.condRevealed = true;
    renderConditional();
  });

  document.getElementById('btn-guess-false').addEventListener('click', () => {
    state.condGuess = false;
    state.condRevealed = true;
    renderConditional();
  });

  document.getElementById('btn-cond-reveal').addEventListener('click', () => {
    state.condRevealed = true;
    renderConditional();
  });

  /* ================= TAB 4.2 VIRTUAL COMPASS & STRAIGHTEDGE ================= */
  let constRafId = null;
  let constLastTime = 0;

  function arcPath(cx, cy, r, a1Deg, a2Deg) {
    const a1 = (a1Deg * Math.PI) / 180;
    const a2 = (a2Deg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2);
    const y2 = cy + r * Math.sin(a2);
    const largeArc = Math.abs(a2Deg - a1Deg) > 180 ? 1 : 0;
    const sweep = a2Deg >= a1Deg ? 1 : 0;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  function drawCompassSVG(cx, cy, px, py) {
    const mx = (cx + px) / 2;
    const my = (cy + py) / 2;
    const dx = px - cx;
    const dy = py - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;
    const hx = mx + nx * 64;
    const hy = my + ny * 64;
    return `
      <g opacity="0.92">
        <line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="#475569" stroke-width="4" stroke-linecap="round"/>
        <line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#2563EB" stroke-width="4" stroke-linecap="round"/>
        <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="7" fill="#1E293B" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="#DC2626"/>
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="#2563EB"/>
      </g>
    `;
  }

  function drawRulerSVG(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy * 16;
    const ny = ux * 16;
    const ax = x1 - ux * 20;
    const ay = y1 - uy * 20;
    const bx = x2 + ux * 20;
    const by = y2 + uy * 20;
    const pts = `${ax},${ay} ${bx},${by} ${bx + nx},${by + ny} ${ax + nx},${ay + ny}`;
    return `<polygon points="${pts}" fill="rgba(245, 158, 11, 0.22)" stroke="#D97706" stroke-width="2"/>`;
  }

  function renderConstructionSVG() {
    const svg = document.getElementById('svg-const');
    const p = state.constProgress; // 0..100
    // 5 steps => each step spans 20%
    const stepFloat = p / 20; // 0..5
    const stepIdx = Math.min(4, Math.floor(stepFloat));
    const localT = Math.max(0, Math.min(1, stepFloat - stepIdx));

    let g = `
      <defs>
        <pattern id="grid42" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--svg-grid)" stroke-width="0.8"/>
        </pattern>
      </defs>
      <rect width="640" height="420" fill="url(#grid42)"/>
    `;

    if (state.constId === 'bisect_angle') {
      const B = { x: 110, y: 315 };
      const A = { x: 430, y: 80 };
      const C = { x: 540, y: 315 };
      const angBA = Math.atan2(A.y - B.y, A.x - B.x) * 180 / Math.PI; // ~-36.3 deg
      const angBC = 0;
      const r1 = 155;
      const D = { x: B.x + r1 * Math.cos(angBA * Math.PI / 180), y: B.y + r1 * Math.sin(angBA * Math.PI / 180) };
      const E = { x: B.x + r1, y: B.y };
      const r2 = 165;
      // Intersection F of circles (D, r2) and (E, r2)
      const midDE = { x: (D.x + E.x) / 2, y: (D.y + E.y) / 2 };
      const dDE = Math.hypot(E.x - D.x, E.y - D.y);
      const h = Math.sqrt(Math.max(0, r2 * r2 - (dDE / 2) * (dDE / 2)));
      const ux = (E.x - D.x) / dDE;
      const uy = (E.y - D.y) / dDE;
      const F = { x: midDE.x + uy * h, y: midDE.y - ux * h };

      // Proof overlay triangles
      if (state.constShowProof && p >= 60) {
        g += `
          <polygon points="${B.x},${B.y} ${D.x},${D.y} ${F.x},${F.y}" fill="#2563EB" class="geo-fill-pulse"/>
          <polygon points="${B.x},${B.y} ${E.x},${E.y} ${F.x},${F.y}" fill="#059669" class="geo-fill-pulse"/>
          <line x1="${D.x}" y1="${D.y}" x2="${F.x}" y2="${F.y}" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="6 4"/>
          <line x1="${E.x}" y1="${E.y}" x2="${F.x}" y2="${F.y}" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="6 4"/>
        `;
      }

      // Base angle rays
      g += `
        <line x1="${B.x}" y1="${B.y}" x2="${A.x}" y2="${A.y}" stroke="var(--svg-stroke)" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="${B.x}" y1="${B.y}" x2="${C.x}" y2="${C.y}" stroke="var(--svg-stroke)" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="${B.x}" cy="${B.y}" r="5.5" fill="var(--svg-stroke)"/>
        <text x="${B.x - 22}" y="${B.y + 8}" fill="var(--text)" font-weight="700" font-size="18">B</text>
        <text x="${A.x + 8}" y="${A.y + 4}" fill="var(--text)" font-weight="700" font-size="18">A</text>
        <text x="${C.x + 10}" y="${C.y + 6}" fill="var(--text)" font-weight="700" font-size="18">C</text>
      `;

      // Step 2: Arc from B
      if (stepFloat >= 1) {
        const t1 = Math.min(1, stepFloat - 1);
        const curAng = angBA - 8 + (angBC + 12 - (angBA - 8)) * t1;
        g += `<path d="${arcPath(B.x, B.y, r1, angBA - 8, curAng)}" fill="none" stroke="#7C3AED" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t1 < 1) {
          const px = B.x + r1 * Math.cos(curAng * Math.PI / 180);
          const py = B.y + r1 * Math.sin(curAng * Math.PI / 180);
          g += drawCompassSVG(B.x, B.y, px, py);
        }
        if (t1 >= 0.2) {
          g += `<circle cx="${D.x}" cy="${D.y}" r="5" fill="#7C3AED"/><text x="${D.x - 18}" y="${D.y - 10}" fill="#7C3AED" font-weight="700" font-size="16">D</text>`;
        }
        if (t1 >= 0.85) {
          g += `<circle cx="${E.x}" cy="${E.y}" r="5" fill="#7C3AED"/><text x="${E.x - 4}" y="${E.y + 24}" fill="#7C3AED" font-weight="700" font-size="16">E</text>`;
        }
      }

      // Step 3: Arc from D
      if (stepFloat >= 2) {
        const t2 = Math.min(1, stepFloat - 2);
        const angDF = Math.atan2(F.y - D.y, F.x - D.x) * 180 / Math.PI;
        const sAng = angDF - 22;
        const eAng = angDF + 22;
        const curAng = sAng + (eAng - sAng) * t2;
        g += `<path d="${arcPath(D.x, D.y, r2, sAng, curAng)}" fill="none" stroke="#0891B2" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t2 < 1) {
          g += drawCompassSVG(D.x, D.y, D.x + r2 * Math.cos(curAng * Math.PI / 180), D.y + r2 * Math.sin(curAng * Math.PI / 180));
        }
      }

      // Step 4: Arc from E
      if (stepFloat >= 3) {
        const t3 = Math.min(1, stepFloat - 3);
        const angEF = Math.atan2(F.y - E.y, F.x - E.x) * 180 / Math.PI;
        const sAng = angEF - 22;
        const eAng = angEF + 22;
        const curAng = sAng + (eAng - sAng) * t3;
        g += `<path d="${arcPath(E.x, E.y, r2, sAng, curAng)}" fill="none" stroke="#0891B2" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t3 < 1) {
          g += drawCompassSVG(E.x, E.y, E.x + r2 * Math.cos(curAng * Math.PI / 180), E.y + r2 * Math.sin(curAng * Math.PI / 180));
        }
        if (t3 >= 0.55) {
          g += `<circle cx="${F.x}" cy="${F.y}" r="5.5" fill="#059669"/><text x="${F.x + 12}" y="${F.y + 4}" fill="#059669" font-weight="700" font-size="17">F</text>`;
        }
      }

      // Step 5: Ray BF
      if (stepFloat >= 4) {
        const t4 = Math.min(1, stepFloat - 4);
        const extX = B.x + (F.x - B.x) * 1.45;
        const extY = B.y + (F.y - B.y) * 1.45;
        const cx = B.x + (extX - B.x) * t4;
        const cy = B.y + (extY - B.y) * t4;
        if (t4 < 1) g += drawRulerSVG(B.x, B.y, extX, extY);
        g += `<line x1="${B.x}" y1="${B.y}" x2="${cx}" y2="${cy}" stroke="#059669" stroke-width="4" stroke-linecap="round"/>`;
        if (t4 >= 0.9) {
          const midAng = angBA / 2;
          g += `<path d="${arcPath(B.x, B.y, 58, angBA, midAng)}" fill="none" stroke="#059669" stroke-width="3"/>`;
          g += `<path d="${arcPath(B.x, B.y, 68, midAng, 0)}" fill="none" stroke="#059669" stroke-width="3"/>`;
        }
      }
    } else if (state.constId === 'perp_bisector') {
      const A = { x: 165, y: 215 };
      const B = { x: 475, y: 215 };
      const M = { x: 320, y: 215 };
      const r = 215;
      const half = 155;
      const h = Math.sqrt(r * r - half * half); // ~148.9
      const C = { x: M.x, y: M.y - h };
      const D = { x: M.x, y: M.y + h };

      if (state.constShowProof && p >= 60) {
        g += `
          <polygon points="${A.x},${A.y} ${C.x},${C.y} ${M.x},${M.y}" fill="#2563EB" class="geo-fill-pulse"/>
          <polygon points="${B.x},${B.y} ${C.x},${C.y} ${M.x},${M.y}" fill="#059669" class="geo-fill-pulse"/>
          <line x1="${A.x}" y1="${A.y}" x2="${C.x}" y2="${C.y}" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="6 4"/>
          <line x1="${B.x}" y1="${B.y}" x2="${C.x}" y2="${C.y}" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="6 4"/>
          <line x1="${A.x}" y1="${A.y}" x2="${D.x}" y2="${D.y}" stroke="#94A3B8" stroke-width="2" stroke-dasharray="5 4"/>
          <line x1="${B.x}" y1="${B.y}" x2="${D.x}" y2="${D.y}" stroke="#94A3B8" stroke-width="2" stroke-dasharray="5 4"/>
        `;
      }

      g += `
        <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="var(--svg-stroke)" stroke-width="4" stroke-linecap="round"/>
        <circle cx="${A.x}" cy="${A.y}" r="5.5" fill="var(--svg-stroke)"/>
        <circle cx="${B.x}" cy="${B.y}" r="5.5" fill="var(--svg-stroke)"/>
        <text x="${A.x - 24}" y="${A.y + 6}" fill="var(--text)" font-weight="700" font-size="18">A</text>
        <text x="${B.x + 12}" y="${B.y + 6}" fill="var(--text)" font-weight="700" font-size="18">B</text>
      `;

      // Step 2: Arcs from A
      if (stepFloat >= 1) {
        const t1 = Math.min(1, stepFloat - 1);
        const curAng = -62 + 124 * t1;
        g += `<path d="${arcPath(A.x, A.y, r, -62, curAng)}" fill="none" stroke="#7C3AED" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t1 < 1) {
          g += drawCompassSVG(A.x, A.y, A.x + r * Math.cos(curAng * Math.PI / 180), A.y + r * Math.sin(curAng * Math.PI / 180));
        }
      }

      // Step 3: Arcs from B
      if (stepFloat >= 2) {
        const t2 = Math.min(1, stepFloat - 2);
        const curAng = 118 + 124 * t2;
        g += `<path d="${arcPath(B.x, B.y, r, 118, curAng)}" fill="none" stroke="#0891B2" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t2 < 1) {
          g += drawCompassSVG(B.x, B.y, B.x + r * Math.cos(curAng * Math.PI / 180), B.y + r * Math.sin(curAng * Math.PI / 180));
        }
        if (t2 >= 0.25) {
          g += `<circle cx="${D.x}" cy="${D.y}" r="5" fill="#059669"/><text x="${D.x + 12}" y="${D.y + 8}" fill="#059669" font-weight="700" font-size="17">D</text>`;
        }
        if (t2 >= 0.85) {
          g += `<circle cx="${C.x}" cy="${C.y}" r="5" fill="#059669"/><text x="${C.x + 12}" y="${C.y + 4}" fill="#059669" font-weight="700" font-size="17">C</text>`;
        }
      }

      // Step 4: Line CD
      if (stepFloat >= 3) {
        const t3 = Math.min(1, stepFloat - 3);
        const yTop = C.y - 30;
        const yBot = D.y + 30;
        const curY = yTop + (yBot - yTop) * t3;
        if (t3 < 1) g += drawRulerSVG(M.x, yTop, M.x, yBot);
        g += `<line x1="${M.x}" y1="${yTop}" x2="${M.x}" y2="${curY}" stroke="#059669" stroke-width="3.8" stroke-linecap="round"/>`;
        if (t3 >= 0.5) {
          g += `<circle cx="${M.x}" cy="${M.y}" r="5.5" fill="#DC2626"/><text x="${M.x - 24}" y="${M.y - 10}" fill="#DC2626" font-weight="700" font-size="16">M</text>`;
        }
      }

      // Step 5: Right angle & tick marks
      if (stepFloat >= 4) {
        g += `
          <rect x="${M.x}" y="${M.y - 18}" width="18" height="18" fill="none" stroke="#059669" stroke-width="2.5"/>
          <line x1="${(A.x + M.x) / 2 - 4}" y1="${M.y - 8}" x2="${(A.x + M.x) / 2 + 4}" y2="${M.y + 8}" stroke="#DC2626" stroke-width="3"/>
          <line x1="${(B.x + M.x) / 2 - 4}" y1="${M.y - 8}" x2="${(B.x + M.x) / 2 + 4}" y2="${M.y + 8}" stroke="#DC2626" stroke-width="3"/>
        `;
      }
    } else {
      // parallel_line
      const A = { x: 90, y: 315 };
      const B = { x: 550, y: 315 };
      const Q = { x: 255, y: 315 };
      const P = { x: 355, y: 125 };
      const angQP = Math.atan2(P.y - Q.y, P.x - Q.x) * 180 / Math.PI; // ~-62.2 deg
      const angPQ = angQP + 180; // ~117.8 deg
      const r1 = 88;
      const D = { x: Q.x + r1 * Math.cos(angQP * Math.PI / 180), y: Q.y + r1 * Math.sin(angQP * Math.PI / 180) };
      const E = { x: Q.x + r1, y: Q.y };
      const F = { x: P.x + r1 * Math.cos(angPQ * Math.PI / 180), y: P.y + r1 * Math.sin(angPQ * Math.PI / 180) };
      const G = { x: P.x - r1, y: P.y };
      const rDE = Math.hypot(E.x - D.x, E.y - D.y);

      if (state.constShowProof && p >= 65) {
        g += `
          <polygon points="${Q.x},${Q.y} ${D.x},${D.y} ${E.x},${E.y}" fill="#2563EB" class="geo-fill-pulse"/>
          <polygon points="${P.x},${P.y} ${F.x},${F.y} ${G.x},${G.y}" fill="#059669" class="geo-fill-pulse"/>
          <line x1="${D.x}" y1="${D.y}" x2="${E.x}" y2="${E.y}" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="5 4"/>
          <line x1="${F.x}" y1="${F.y}" x2="${G.x}" y2="${G.y}" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="5 4"/>
        `;
      }

      // Base line AB and transversal PQ
      const tTopX = P.x + (P.x - Q.x) * 0.35;
      const tTopY = P.y + (P.y - Q.y) * 0.35;
      const tBotX = Q.x - (P.x - Q.x) * 0.25;
      const tBotY = Q.y - (P.y - Q.y) * 0.25;
      g += `
        <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="var(--svg-stroke)" stroke-width="3.5"/>
        <line x1="${tBotX}" y1="${tBotY}" x2="${tTopX}" y2="${tTopY}" stroke="var(--svg-muted)" stroke-width="2.5"/>
        <circle cx="${Q.x}" cy="${Q.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${P.x}" cy="${P.y}" r="5.5" fill="#DC2626"/>
        <text x="${A.x - 18}" y="${A.y + 6}" fill="var(--text)" font-weight="700" font-size="17">A</text>
        <text x="${B.x + 8}" y="${B.y + 6}" fill="var(--text)" font-weight="700" font-size="17">B</text>
        <text x="${Q.x - 22}" y="${Q.y + 24}" fill="var(--text)" font-weight="700" font-size="17">Q</text>
        <text x="${P.x + 12}" y="${P.y - 10}" fill="#DC2626" font-weight="700" font-size="17">P</text>
      `;

      // Step 2: Arc at Q
      if (stepFloat >= 1) {
        const t1 = Math.min(1, stepFloat - 1);
        const curAng = angQP - 10 + (12 - (angQP - 10)) * t1;
        g += `<path d="${arcPath(Q.x, Q.y, r1, angQP - 10, curAng)}" fill="none" stroke="#7C3AED" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t1 < 1) g += drawCompassSVG(Q.x, Q.y, Q.x + r1 * Math.cos(curAng * Math.PI / 180), Q.y + r1 * Math.sin(curAng * Math.PI / 180));
        if (t1 >= 0.25) g += `<circle cx="${D.x}" cy="${D.y}" r="4.5" fill="#7C3AED"/><text x="${D.x - 18}" y="${D.y - 6}" fill="#7C3AED" font-weight="700" font-size="15">D</text>`;
        if (t1 >= 0.85) g += `<circle cx="${E.x}" cy="${E.y}" r="4.5" fill="#7C3AED"/><text x="${E.x}" y="${E.y + 22}" fill="#7C3AED" font-weight="700" font-size="15">E</text>`;
      }

      // Step 3: Arc at P
      if (stepFloat >= 2) {
        const t2 = Math.min(1, stepFloat - 2);
        const curAng = angPQ - 10 + (192 - (angPQ - 10)) * t2;
        g += `<path d="${arcPath(P.x, P.y, r1, angPQ - 10, curAng)}" fill="none" stroke="#7C3AED" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t2 < 1) g += drawCompassSVG(P.x, P.y, P.x + r1 * Math.cos(curAng * Math.PI / 180), P.y + r1 * Math.sin(curAng * Math.PI / 180));
        if (t2 >= 0.25) g += `<circle cx="${F.x}" cy="${F.y}" r="4.5" fill="#7C3AED"/><text x="${F.x + 10}" y="${F.y + 14}" fill="#7C3AED" font-weight="700" font-size="15">F</text>`;
      }

      // Step 4: Arc from F with radius DE
      if (stepFloat >= 3) {
        const t3 = Math.min(1, stepFloat - 3);
        const angFG = Math.atan2(G.y - F.y, G.x - F.x) * 180 / Math.PI;
        const sAng = angFG - 22;
        const eAng = angFG + 22;
        const curAng = sAng + (eAng - sAng) * t3;
        g += `<path d="${arcPath(F.x, F.y, rDE, sAng, curAng)}" fill="none" stroke="#0891B2" stroke-width="2.6" stroke-dasharray="6 3"/>`;
        if (t3 < 1) g += drawCompassSVG(F.x, F.y, F.x + rDE * Math.cos(curAng * Math.PI / 180), F.y + rDE * Math.sin(curAng * Math.PI / 180));
        if (t3 >= 0.55) g += `<circle cx="${G.x}" cy="${G.y}" r="5" fill="#059669"/><text x="${G.x - 14}" y="${G.y - 10}" fill="#059669" font-weight="700" font-size="16">G</text>`;
      }

      // Step 5: Parallel Line PG
      if (stepFloat >= 4) {
        const t4 = Math.min(1, stepFloat - 4);
        const lx1 = 90;
        const lx2 = 550;
        const cx = lx1 + (lx2 - lx1) * t4;
        if (t4 < 1) g += drawRulerSVG(lx1, P.y, lx2, P.y);
        g += `<line x1="${lx1}" y1="${P.y}" x2="${cx}" y2="${P.y}" stroke="#059669" stroke-width="3.8" stroke-linecap="round"/>`;
        if (t4 >= 0.85) {
          // Parallel arrow marks
          g += `<polyline points="470,118 482,125 470,132" fill="none" stroke="#059669" stroke-width="3"/>`;
          g += `<polyline points="470,308 482,315 470,322" fill="none" stroke="#059669" stroke-width="3"/>`;
        }
      }
    }

    svg.innerHTML = g;
  }

  function renderConstruction() {
    const data = CONSTRUCTIONS[state.constId];
    document.getElementById('const-title').textContent = data.title;
    document.getElementById('const-congruence-badge').textContent = data.badge;

    const curStep = Math.min(data.steps.length - 1, Math.floor(state.constProgress / 20));
    document.getElementById('const-step-badge').textContent = `ขั้นที่ ${curStep + 1} / ${data.steps.length}`;
    document.getElementById('const-tool-hint').textContent = `เครื่องมือ: ${data.steps[curStep].tool}`;
    document.getElementById('const-slider').value = String(state.constProgress);
    document.getElementById('const-pct').textContent = `${Math.round(state.constProgress)}%`;
    document.getElementById('btn-const-play').textContent = state.constPlaying ? '⏸ หยุดชั่วคราว' : '▶ เล่นอัตโนมัติ';

    const listEl = document.getElementById('const-step-list');
    listEl.innerHTML = data.steps.map((s, idx) => {
      const done = state.constProgress >= (idx + 1) * 20;
      const active = idx === curStep;
      return `
        <button type="button" class="step-item ${active ? 'active' : ''} ${done ? 'done' : ''}" data-cstep="${idx}">
          <span class="step-num">${done ? '✓' : idx + 1}</span>
          <div>
            <div style="font-weight:700; font-size:0.93em;">${s.title}</div>
            <div style="font-size:0.84em; color:var(--text-muted);">${s.desc}</div>
          </div>
        </button>
      `;
    }).join('');

    const proofContent = document.getElementById('const-proof-content');
    if (!state.constReasonRevealed) {
      proofContent.innerHTML = `<div class="masked-box" id="const-reason-mask">ลองถามนักเรียน: ทำไมสามเหลี่ยมสองรูปนี้จึงเท่ากันทุกประการ? (คลิกหรือกด Space / R เพื่อเฉลย)</div>`;
      const m = document.getElementById('const-reason-mask');
      if (m) {
        m.addEventListener('click', () => {
          state.constShowProof = true;
          state.constReasonRevealed = true;
          renderConstruction();
        });
      }
    } else {
      proofContent.innerHTML = data.proofHtml;
      renderMathIn(proofContent);
    }

    document.getElementById('btn-const-proof-toggle').classList.toggle('active', state.constShowProof);
    renderConstructionSVG();
  }

  function stopConstAnim() {
    state.constPlaying = false;
    if (constRafId) {
      cancelAnimationFrame(constRafId);
      constRafId = null;
    }
  }

  function tickConstAnim(ts) {
    if (!state.constPlaying) return;
    if (!constLastTime) constLastTime = ts;
    const dt = (ts - constLastTime) / 1000;
    constLastTime = ts;
    state.constProgress = Math.min(100, state.constProgress + dt * 14);
    renderConstruction();
    if (state.constProgress >= 100) {
      stopConstAnim();
      renderConstruction();
      return;
    }
    constRafId = requestAnimationFrame(tickConstAnim);
  }

  function stepConstructionNext() {
    stopConstAnim();
    const curStep = Math.floor(state.constProgress / 20);
    const nextTarget = Math.min(100, (curStep + 1) * 20);
    state.constProgress = nextTarget === state.constProgress ? Math.min(100, state.constProgress + 20) : nextTarget;
    renderConstruction();
  }

  document.getElementById('const-selector').addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    stopConstAnim();
    state.constId = b.dataset.cid;
    state.constProgress = 0;
    document.querySelectorAll('#const-selector .seg-btn').forEach((el) => {
      el.classList.toggle('active', el.dataset.cid === state.constId);
    });
    renderConstruction();
  });

  document.getElementById('const-step-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.step-item');
    if (!btn) return;
    stopConstAnim();
    const idx = Number(btn.dataset.cstep);
    state.constProgress = Math.min(100, (idx + 1) * 20);
    renderConstruction();
  });

  document.getElementById('btn-const-play').addEventListener('click', () => {
    if (state.constPlaying) {
      stopConstAnim();
      renderConstruction();
    } else {
      if (state.constProgress >= 100) state.constProgress = 0;
      state.constPlaying = true;
      constLastTime = 0;
      constRafId = requestAnimationFrame(tickConstAnim);
      renderConstruction();
    }
  });

  document.getElementById('btn-const-prev').addEventListener('click', () => {
    stopConstAnim();
    const cur = Math.ceil(state.constProgress / 20);
    state.constProgress = Math.max(0, (cur - 1) * 20);
    renderConstruction();
  });

  document.getElementById('btn-const-next').addEventListener('click', stepConstructionNext);

  document.getElementById('btn-const-reset').addEventListener('click', () => {
    stopConstAnim();
    state.constProgress = 0;
    renderConstruction();
  });

  document.getElementById('const-slider').addEventListener('input', (e) => {
    stopConstAnim();
    state.constProgress = parseFloat(e.target.value) || 0;
    renderConstruction();
  });

  document.getElementById('btn-const-proof-toggle').addEventListener('click', () => {
    state.constShowProof = !state.constShowProof;
    if (state.constShowProof && state.constProgress < 65) {
      state.constProgress = 100;
    }
    renderConstruction();
  });

  document.getElementById('btn-const-reveal-reason').addEventListener('click', () => {
    state.constShowProof = true;
    state.constReasonRevealed = true;
    if (state.constProgress < 100) state.constProgress = 100;
    renderConstruction();
  });

  /* ================= TAB 4.3 INTERACTIVE PROOF BOARD + SVG ================= */
  function angleDeg(p1, vertex, p2) {
    const v1x = p1.x - vertex.x;
    const v1y = p1.y - vertex.y;
    const v2x = p2.x - vertex.x;
    const v2y = p2.y - vertex.y;
    const dot = v1x * v2x + v1y * v2y;
    const mag = (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1;
    const cos = Math.max(-1, Math.min(1, dot / mag));
    return Math.acos(cos) * 180 / Math.PI;
  }

  function angleArc(vertex, p1, p2, r) {
    let a1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x) * 180 / Math.PI;
    let a2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x) * 180 / Math.PI;
    let diff = a2 - a1;
    while (diff <= -180) diff += 360;
    while (diff > 180) diff -= 360;
    const start = a1;
    const end = a1 + diff;
    const x1 = vertex.x + r * Math.cos(start * Math.PI / 180);
    const y1 = vertex.y + r * Math.sin(start * Math.PI / 180);
    const x2 = vertex.x + r * Math.cos(end * Math.PI / 180);
    const y2 = vertex.y + r * Math.sin(end * Math.PI / 180);
    const sweep = diff >= 0 ? 1 : 0;
    return `M ${vertex.x} ${vertex.y} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  }

  function renderProofSVG() {
    const svg = document.getElementById('svg-proof');
    const step = state.proofActiveStep; // -1..3
    const metricsEl = document.getElementById('proof-live-metrics');

    let g = `
      <defs>
        <pattern id="grid43" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--svg-grid)" stroke-width="0.8"/>
        </pattern>
      </defs>
      <rect width="560" height="390" fill="url(#grid43)"/>
    `;

    if (state.proofId === 'isosceles') {
      const B = { x: 115, y: 315 };
      const C = { x: 445, y: 315 };
      const D = { x: 280, y: 315 };
      const A = { x: 280, y: state.proofDrag.isosceles.ay };

      const angB = angleDeg(A, B, C);
      const angC = angleDeg(A, C, B);
      const sideAB = (Math.hypot(A.x - B.x, A.y - B.y) / 30).toFixed(1);

      // Step 4 shaded congruent triangles
      if (step === 3) {
        g += `
          <polygon points="${A.x},${A.y} ${B.x},${B.y} ${D.x},${D.y}" fill="#2563EB" class="geo-fill-pulse"/>
          <polygon points="${A.x},${A.y} ${C.x},${C.y} ${D.x},${D.y}" fill="#059669" class="geo-fill-pulse"/>
        `;
      }

      // Base triangle & bisector
      g += `
        <polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}" fill="none" stroke="var(--svg-stroke)" stroke-width="3.2"/>
        <line x1="${A.x}" y1="${A.y}" x2="${D.x}" y2="${D.y}" stroke="var(--svg-muted)" stroke-width="2.5" stroke-dasharray="6 4"/>
      `;

      // Step highlights
      if (step === 0) {
        g += `
          <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="#2563EB" class="geo-pulse" stroke-linecap="round"/>
          <line x1="${A.x}" y1="${A.y}" x2="${C.x}" y2="${C.y}" stroke="#2563EB" class="geo-pulse" stroke-linecap="round"/>
        `;
      } else if (step === 1) {
        g += `
          <path d="${angleArc(A, B, D, 44)}" fill="#7C3AED" class="geo-fill-pulse" stroke="#7C3AED" stroke-width="2.5"/>
          <path d="${angleArc(A, D, C, 44)}" fill="#7C3AED" class="geo-fill-pulse" stroke="#7C3AED" stroke-width="2.5"/>
        `;
      } else if (step === 2) {
        g += `<line x1="${A.x}" y1="${A.y}" x2="${D.x}" y2="${D.y}" stroke="#D97706" class="geo-pulse" stroke-linecap="round"/>`;
      } else if (step === 3) {
        g += `
          <path d="${angleArc(B, A, C, 42)}" fill="#059669" fill-opacity="0.35" stroke="#059669" stroke-width="3"/>
          <path d="${angleArc(C, A, B, 42)}" fill="#059669" fill-opacity="0.35" stroke="#059669" stroke-width="3"/>
        `;
      }

      // Equal side ticks
      g += `
        <line x1="${(A.x + B.x) / 2 - 7}" y1="${(A.y + B.y) / 2 - 4}" x2="${(A.x + B.x) / 2 + 7}" y2="${(A.y + B.y) / 2 + 4}" stroke="#2563EB" stroke-width="3"/>
        <line x1="${(A.x + C.x) / 2 - 7}" y1="${(A.y + C.y) / 2 + 4}" x2="${(A.x + C.x) / 2 + 7}" y2="${(A.y + C.y) / 2 - 4}" stroke="#2563EB" stroke-width="3"/>
        <circle cx="${B.x}" cy="${B.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${C.x}" cy="${C.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${D.x}" cy="${D.y}" r="5" fill="var(--svg-muted)"/>
        <circle id="proof-drag-pt" class="drag-handle" cx="${A.x}" cy="${A.y}" r="9" fill="#2563EB" stroke="#FFFFFF" stroke-width="2.5"/>
        <text x="${A.x}" y="${A.y - 16}" text-anchor="middle" fill="#2563EB" font-weight="700" font-size="18">A (ลากขึ้น-ลง)</text>
        <text x="${B.x - 20}" y="${B.y + 20}" fill="var(--text)" font-weight="700" font-size="18">B</text>
        <text x="${C.x + 12}" y="${C.y + 20}" fill="var(--text)" font-weight="700" font-size="18">C</text>
        <text x="${D.x}" y="${D.y + 26}" text-anchor="middle" fill="var(--text-muted)" font-weight="700" font-size="17">D</text>
      `;

      metricsEl.innerHTML = `
        <span class="metric-chip">AB = AC = <strong>${sideAB}</strong> หน่วย</span>
        <span class="metric-chip" style="color:var(--emerald);">∠B = <strong>${angB.toFixed(1)}°</strong></span>
        <span class="metric-chip" style="color:var(--emerald);">∠C = <strong>${angC.toFixed(1)}°</strong></span>
      `;
    } else if (state.proofId === 'parallelogram') {
      const A = { x: 105, y: 295 };
      const B = { x: 375, y: 295 };
      const D = { x: state.proofDrag.parallelogram.dx, y: state.proofDrag.parallelogram.dy };
      const C = { x: D.x + (B.x - A.x), y: D.y };
      const O = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };

      const ao = (Math.hypot(O.x - A.x, O.y - A.y) / 30).toFixed(2);
      const bo = (Math.hypot(O.x - B.x, O.y - B.y) / 30).toFixed(2);

      if (step === 3) {
        g += `
          <polygon points="${A.x},${A.y} ${O.x},${O.y} ${B.x},${B.y}" fill="#2563EB" class="geo-fill-pulse"/>
          <polygon points="${C.x},${C.y} ${O.x},${O.y} ${D.x},${D.y}" fill="#059669" class="geo-fill-pulse"/>
        `;
      }

      g += `
        <polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}" fill="none" stroke="var(--svg-stroke)" stroke-width="3.2"/>
        <line x1="${A.x}" y1="${A.y}" x2="${C.x}" y2="${C.y}" stroke="var(--svg-muted)" stroke-width="2.5"/>
        <line x1="${B.x}" y1="${B.y}" x2="${D.x}" y2="${D.y}" stroke="var(--svg-muted)" stroke-width="2.5"/>
      `;

      if (step === 0) {
        g += `
          <path d="${angleArc(A, O, B, 40)}" fill="#7C3AED" class="geo-fill-pulse" stroke="#7C3AED" stroke-width="2.5"/>
          <path d="${angleArc(C, O, D, 40)}" fill="#7C3AED" class="geo-fill-pulse" stroke="#7C3AED" stroke-width="2.5"/>
        `;
      } else if (step === 1) {
        g += `
          <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="#2563EB" class="geo-pulse" stroke-linecap="round"/>
          <line x1="${D.x}" y1="${D.y}" x2="${C.x}" y2="${C.y}" stroke="#2563EB" class="geo-pulse" stroke-linecap="round"/>
        `;
      } else if (step === 2) {
        g += `
          <path d="${angleArc(B, A, O, 40)}" fill="#D97706" class="geo-fill-pulse" stroke="#D97706" stroke-width="2.5"/>
          <path d="${angleArc(D, C, O, 40)}" fill="#D97706" class="geo-fill-pulse" stroke="#D97706" stroke-width="2.5"/>
        `;
      } else if (step === 3) {
        g += `
          <line x1="${A.x}" y1="${A.y}" x2="${O.x}" y2="${O.y}" stroke="#059669" class="geo-pulse"/>
          <line x1="${C.x}" y1="${C.y}" x2="${O.x}" y2="${O.y}" stroke="#059669" class="geo-pulse"/>
          <line x1="${B.x}" y1="${B.y}" x2="${O.x}" y2="${O.y}" stroke="#2563EB" stroke-width="4"/>
          <line x1="${D.x}" y1="${D.y}" x2="${O.x}" y2="${O.y}" stroke="#2563EB" stroke-width="4"/>
        `;
      }

      g += `
        <circle cx="${A.x}" cy="${A.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${B.x}" cy="${B.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${C.x}" cy="${C.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${O.x}" cy="${O.y}" r="5.5" fill="#DC2626"/>
        <circle id="proof-drag-pt" class="drag-handle" cx="${D.x}" cy="${D.y}" r="9" fill="#2563EB" stroke="#FFFFFF" stroke-width="2.5"/>
        <text x="${A.x - 18}" y="${A.y + 22}" fill="var(--text)" font-weight="700" font-size="18">A</text>
        <text x="${B.x + 10}" y="${B.y + 22}" fill="var(--text)" font-weight="700" font-size="18">B</text>
        <text x="${C.x + 12}" y="${C.y - 8}" fill="var(--text)" font-weight="700" font-size="18">C</text>
        <text x="${D.x - 16}" y="${D.y - 14}" fill="#2563EB" font-weight="700" font-size="18">D (ลากได้)</text>
        <text x="${O.x}" y="${O.y - 14}" text-anchor="middle" fill="#DC2626" font-weight="700" font-size="17">O</text>
      `;

      metricsEl.innerHTML = `
        <span class="metric-chip" style="color:var(--emerald);">AO = CO = <strong>${ao}</strong></span>
        <span class="metric-chip" style="color:var(--primary);">BO = DO = <strong>${bo}</strong></span>
      `;
    } else {
      // exterior_angle
      const B = { x: 90, y: 295 };
      const C = { x: 350, y: 295 };
      const D = { x: 505, y: 295 };
      const A = { x: state.proofDrag.exterior_angle.ax, y: state.proofDrag.exterior_angle.ay };

      const angA = angleDeg(B, A, C);
      const angB = angleDeg(A, B, C);
      const angACB = angleDeg(A, C, B);
      const angACD = 180 - angACB;

      g += `
        <polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}" fill="rgba(37,99,235,0.06)" stroke="var(--svg-stroke)" stroke-width="3.2"/>
        <line x1="${C.x}" y1="${C.y}" x2="${D.x}" y2="${D.y}" stroke="var(--svg-stroke)" stroke-width="3.2"/>
      `;

      if (step === 0) {
        g += `
          <path d="${angleArc(A, B, C, 38)}" fill="#2563EB" class="geo-fill-pulse" stroke="#2563EB" stroke-width="2.5"/>
          <path d="${angleArc(B, A, C, 38)}" fill="#7C3AED" class="geo-fill-pulse" stroke="#7C3AED" stroke-width="2.5"/>
          <path d="${angleArc(C, A, B, 38)}" fill="#D97706" class="geo-fill-pulse" stroke="#D97706" stroke-width="2.5"/>
        `;
      } else if (step === 1) {
        g += `
          <path d="${angleArc(C, A, B, 40)}" fill="#D97706" class="geo-fill-pulse" stroke="#D97706" stroke-width="2.5"/>
          <path d="${angleArc(C, D, A, 46)}" fill="#059669" class="geo-fill-pulse" stroke="#059669" stroke-width="3"/>
          <line x1="${B.x}" y1="${B.y}" x2="${D.x}" y2="${D.y}" stroke="#059669" stroke-width="4" stroke-dasharray="8 4"/>
        `;
      } else if (step === 2) {
        g += `
          <path d="${angleArc(C, A, B, 44)}" fill="#DC2626" class="geo-fill-pulse" stroke="#DC2626" stroke-width="3"/>
        `;
      } else if (step === 3) {
        g += `
          <path d="${angleArc(A, B, C, 40)}" fill="#2563EB" fill-opacity="0.32" stroke="#2563EB" stroke-width="3"/>
          <path d="${angleArc(B, A, C, 40)}" fill="#7C3AED" fill-opacity="0.32" stroke="#7C3AED" stroke-width="3"/>
          <path d="${angleArc(C, D, A, 48)}" fill="#059669" class="geo-fill-pulse" stroke="#059669" stroke-width="3.5"/>
        `;
      }

      g += `
        <circle cx="${B.x}" cy="${B.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${C.x}" cy="${C.y}" r="5" fill="var(--svg-stroke)"/>
        <circle cx="${D.x}" cy="${D.y}" r="5" fill="var(--svg-stroke)"/>
        <circle id="proof-drag-pt" class="drag-handle" cx="${A.x}" cy="${A.y}" r="9" fill="#2563EB" stroke="#FFFFFF" stroke-width="2.5"/>
        <text x="${A.x}" y="${A.y - 16}" text-anchor="middle" fill="#2563EB" font-weight="700" font-size="18">A (ลากได้)</text>
        <text x="${B.x - 16}" y="${B.y + 24}" fill="var(--text)" font-weight="700" font-size="18">B</text>
        <text x="${C.x}" y="${C.y + 26}" text-anchor="middle" fill="var(--text)" font-weight="700" font-size="18">C</text>
        <text x="${D.x + 8}" y="${D.y + 24}" fill="var(--text)" font-weight="700" font-size="18">D</text>
      `;

      metricsEl.innerHTML = `
        <span class="metric-chip" style="color:var(--primary);">∠A = <strong>${angA.toFixed(1)}°</strong></span>
        <span class="metric-chip" style="color:var(--violet);">∠B = <strong>${angB.toFixed(1)}°</strong></span>
        <span class="metric-chip" style="color:var(--emerald);">∠ACD = <strong>${angACD.toFixed(1)}°</strong> (∠A + ∠B = <strong>${(angA + angB).toFixed(1)}°</strong>)</span>
      `;
    }

    svg.innerHTML = g;
  }

  function renderProofBoard() {
    const p = PROOFS[state.proofId];
    document.getElementById('proof-title').textContent = p.title;
    document.getElementById('proof-given').innerHTML = p.given;
    document.getElementById('proof-goal').innerHTML = p.goal;

    const tbody = document.getElementById('proof-tbody');
    tbody.innerHTML = p.steps.map((s, idx) => {
      const revealed = idx < state.proofRevealedCount;
      const active = idx === state.proofActiveStep && revealed;
      return `
        <tr class="proof-row ${active ? 'active' : ''} ${revealed ? '' : 'hidden-step'}" data-pstep="${idx}">
          <td>${idx + 1}</td>
          <td class="stmt-cell">${revealed ? s.stmt : 'คลิกเพื่อเปิดเฉลยข้อความขั้นที่ ' + (idx + 1)}</td>
          <td class="reason-cell">${revealed ? s.reason : 'กด Space / R หรือคลิกเพื่อดูเหตุผล'}</td>
        </tr>
      `;
    }).join('');

    const noteEl = document.getElementById('proof-active-note');
    if (state.proofActiveStep >= 0 && state.proofActiveStep < state.proofRevealedCount) {
      const activeObj = p.steps[state.proofActiveStep];
      noteEl.innerHTML = `<strong>ไฮไลต์ขั้นที่ ${state.proofActiveStep + 1}:</strong> ${activeObj.note}`;
      document.getElementById('proof-highlight-tag').textContent = `กำลังไฮไลต์ขั้นที่ ${state.proofActiveStep + 1}`;
    } else {
      noteEl.innerHTML = 'คลิกที่บรรทัดพิสูจน์ด้านบน (หรือกด <strong>Space / R</strong>) เพื่อเปิดเฉลยและไฮไลต์คู่ด้าน/คู่มุมบนรูปทันที';
      document.getElementById('proof-highlight-tag').textContent = 'รอเปิดเฉลยทีละขั้น';
    }

    renderMathIn(document.getElementById('panel-t43'));
  }

  function renderProofAll() {
    renderProofBoard();
    renderProofSVG();
  }

  document.getElementById('proof-selector').addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    state.proofId = b.dataset.pid;
    document.querySelectorAll('#proof-selector .seg-btn').forEach((el) => {
      el.classList.toggle('active', el.dataset.pid === state.proofId);
    });
    if (state.phase === 'predict') {
      state.proofRevealedCount = 0;
      state.proofActiveStep = -1;
    } else {
      state.proofRevealedCount = 4;
      state.proofActiveStep = 0;
    }
    renderProofAll();
  });

  document.getElementById('proof-tbody').addEventListener('click', (e) => {
    const row = e.target.closest('.proof-row');
    if (!row) return;
    const idx = Number(row.dataset.pstep);
    if (idx >= state.proofRevealedCount) {
      state.proofRevealedCount = idx + 1;
    }
    state.proofActiveStep = idx;
    renderProofAll();
  });

  document.getElementById('btn-proof-hide-all').addEventListener('click', () => {
    state.proofRevealedCount = 0;
    state.proofActiveStep = -1;
    renderProofAll();
  });

  document.getElementById('btn-proof-reveal-next').addEventListener('click', () => {
    if (state.proofRevealedCount < 4) {
      state.proofRevealedCount += 1;
      state.proofActiveStep = state.proofRevealedCount - 1;
    } else {
      state.proofActiveStep = (state.proofActiveStep + 1) % 4;
    }
    renderProofAll();
  });

  document.getElementById('btn-proof-reveal-all').addEventListener('click', () => {
    state.proofRevealedCount = 4;
    state.proofActiveStep = 3;
    renderProofAll();
  });

  // Pointer drag for 4.3 interactive vertex
  let draggingProof = false;
  const svgProof = document.getElementById('svg-proof');

  function clientToSvg(svgEl, clientX, clientY) {
    const rect = svgEl.getBoundingClientRect();
    const vb = svgEl.viewBox.baseVal;
    return {
      x: ((clientX - rect.left) / rect.width) * vb.width,
      y: ((clientY - rect.top) / rect.height) * vb.height
    };
  }

  svgProof.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.id === 'proof-drag-pt') {
      draggingProof = true;
      svgProof.setPointerCapture(e.pointerId);
    }
  });

  svgProof.addEventListener('pointermove', (e) => {
    if (!draggingProof) return;
    const pt = clientToSvg(svgProof, e.clientX, e.clientY);
    if (state.proofId === 'isosceles') {
      state.proofDrag.isosceles.ay = Math.max(45, Math.min(245, pt.y));
    } else if (state.proofId === 'parallelogram') {
      state.proofDrag.parallelogram.dx = Math.max(125, Math.min(265, pt.x));
      state.proofDrag.parallelogram.dy = Math.max(60, Math.min(210, pt.y));
    } else {
      state.proofDrag.exterior_angle.ax = Math.max(110, Math.min(340, pt.x));
      state.proofDrag.exterior_angle.ay = Math.max(52, Math.min(220, pt.y));
    }
    renderProofSVG();
  });

  function endProofDrag(e) {
    if (!draggingProof) return;
    draggingProof = false;
    try { svgProof.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  svgProof.addEventListener('pointerup', endProofDrag);
  svgProof.addEventListener('pointercancel', endProofDrag);

  /* ================= Screen Annotation Pen Mode ================= */
  const penCanvas = document.getElementById('pen-canvas');
  const penCtx = penCanvas.getContext('2d');
  const penToolbar = document.getElementById('pen-toolbar');
  const penState = {
    active: false,
    drawing: false,
    color: '#EF4444',
    width: 4,
    eraser: false,
    strokes: [],
    currentStroke: null
  };

  function resizePenCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    penCanvas.width = Math.floor(window.innerWidth * dpr);
    penCanvas.height = Math.floor(window.innerHeight * dpr);
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawPenStrokes();
  }

  function redrawPenStrokes() {
    penCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    penState.strokes.forEach((st) => {
      if (st.points.length < 2) return;
      penCtx.save();
      penCtx.lineCap = 'round';
      penCtx.lineJoin = 'round';
      penCtx.lineWidth = st.width;
      if (st.eraser) {
        penCtx.globalCompositeOperation = 'destination-out';
        penCtx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        penCtx.globalCompositeOperation = 'source-over';
        penCtx.strokeStyle = st.color;
      }
      penCtx.beginPath();
      penCtx.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length; i++) {
        penCtx.lineTo(st.points[i].x, st.points[i].y);
      }
      penCtx.stroke();
      penCtx.restore();
    });
  }

  function setPenMode(on) {
    penState.active = on;
    penCanvas.classList.toggle('active', on);
    penToolbar.classList.toggle('visible', on);
    document.getElementById('btn-pen-toggle').classList.toggle('active', on);
    if (on) {
      resizePenCanvas();
      showToast('เปิดโหมดปากกาแล้ว เขียนทับหน้าจอได้ทันที');
    }
  }

  document.getElementById('btn-pen-toggle').addEventListener('click', () => setPenMode(!penState.active));
  document.getElementById('btn-pen-close').addEventListener('click', () => setPenMode(false));

  penToolbar.addEventListener('click', (e) => {
    const sw = e.target.closest('.swatch');
    if (!sw) return;
    penState.eraser = false;
    penState.color = sw.dataset.penColor;
    penState.width = Number(sw.dataset.penWidth) || 4;
    penToolbar.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s === sw));
    document.getElementById('btn-pen-eraser').classList.remove('btn-primary');
  });

  document.getElementById('btn-pen-eraser').addEventListener('click', () => {
    penState.eraser = !penState.eraser;
    document.getElementById('btn-pen-eraser').classList.toggle('btn-primary', penState.eraser);
  });

  document.getElementById('btn-pen-undo').addEventListener('click', () => {
    penState.strokes.pop();
    redrawPenStrokes();
  });

  document.getElementById('btn-pen-clear').addEventListener('click', () => {
    penState.strokes = [];
    redrawPenStrokes();
  });

  penCanvas.addEventListener('pointerdown', (e) => {
    if (!penState.active) return;
    penState.drawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    penState.currentStroke = {
      color: penState.color,
      width: penState.eraser ? 24 : penState.width,
      eraser: penState.eraser,
      points: [{ x: e.clientX, y: e.clientY }]
    };
    penState.strokes.push(penState.currentStroke);
  });

  penCanvas.addEventListener('pointermove', (e) => {
    if (!penState.drawing || !penState.currentStroke) return;
    penState.currentStroke.points.push({ x: e.clientX, y: e.clientY });
    redrawPenStrokes();
  });

  function endPenStroke(e) {
    if (!penState.drawing) return;
    penState.drawing = false;
    penState.currentStroke = null;
    try { penCanvas.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  penCanvas.addEventListener('pointerup', endPenStroke);
  penCanvas.addEventListener('pointercancel', endPenStroke);
  window.addEventListener('resize', resizePenCanvas);

  /* ================= Init ================= */
  applyTheme();
  applyFontScale();
  resizePenCanvas();
  setPhase('explore');
  render41All();
  renderConstruction();
  renderProofAll();

  // Re-render KaTeX once deferred katex.min.js finishes loading
  window.addEventListener('load', () => {
    renderMathIn(document);
  });
})();

window.KruChapterReady = true;
