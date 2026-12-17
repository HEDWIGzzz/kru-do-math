// =========================================================
// DATA: 14 Classification Scenarios (สสวท. ม.6 เพิ่มเติม เล่ม 2)
// =========================================================
const SCENARIOS = lessonExamples.SCENARIOS();

// =========================================================
// DATA: 16 Classroom Quiz Questions
// =========================================================
const QUIZ_BANK = lessonExamples.QUIZ_BANK();
  if (window.KruBoard) {
    const balanced = window.KruBoard.distribute(QUIZ_BANK, 'ans');
    QUIZ_BANK.splice(0, balanced.length, ...balanced);
  }

// =========================================================
// STATE
// =========================================================
const state = {
  mode: "explore",
  exploreLab: "classify",
  classifyFilter: "all",
  userAnswers: {}, // id -> { type: null, scale: null, checked: false }
  sampling: {
    N: 60,
    n: 12,
    method: "simple",
    popValues: [],
    sampledIndices: []
  },
  quiz: {
    cat: "all",
    list: [],
    index: 0,
    picked: null,
    revealed: false,
    correctCount: 0,
    answeredIds: {}
  },
  pen: {
    active: false,
    drawing: false,
    color: "#DC2626",
    lastX: 0,
    lastY: 0
  },
  fontIdx: 0
};

const FONT_SCALES = ["1", "1.15", "1.3"];

// =========================================================
// STORAGE HELPERS (Safe try/catch)
// =========================================================
function savePref(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch (e) {
    // Ignore storage errors in restricted environments
  }
}

function loadPref(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? v : fallback;
  } catch (e) {
    return fallback;
  }
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => {
    el.classList.remove("show");
  }, 2200);
}

function renderMathIn(el) {
  if (typeof renderMathInElement === "function" && el) {
    renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}

// =========================================================
// TOPBAR CONTROLS
// =========================================================
function switchMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });
  document.querySelectorAll(".mode-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === "mode-" + mode);
  });
  renderMathIn(document.getElementById("mode-" + mode));
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
  html.setAttribute("data-theme", next);
  document.getElementById("btnTheme").textContent = next === "dark" ? "โหมดสว่าง" : "โหมดมืด";
  savePref("kru-do-math:theme", next);
}

function cycleFontSize() {
  state.fontIdx = (state.fontIdx + 1) % FONT_SCALES.length;
  const scale = FONT_SCALES[state.fontIdx];
  document.documentElement.setAttribute("data-font-scale", scale);
  const labels = ["A+", "A++", "A"];
  document.getElementById("btnFontScale").textContent = labels[state.fontIdx];
  showToast("ขนาดตัวอักษร: " + Math.round(parseFloat(scale) * 100) + "%");
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {
        showToast("เบราว์เซอร์ไม่อนุญาตโหมดเต็มจอในหน้าต่างนี้");
      });
    }
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
}

// =========================================================
// PEN OVERLAY (touch-action: none)
// =========================================================
function resizePenCanvas() {
  const canvas = document.getElementById("drawCanvas");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

function togglePenMode() {
  state.pen.active = !state.pen.active;
  const canvas = document.getElementById("drawCanvas");
  const btn = document.getElementById("btnPen");
  const bar = document.getElementById("penBar");
  canvas.classList.toggle("drawing-active", state.pen.active);
  btn.classList.toggle("active", state.pen.active);
  bar.classList.toggle("visible", state.pen.active);
}

function setPenColor(color, el) {
  state.pen.color = color;
  document.querySelectorAll(".pen-swatch").forEach((s) => s.classList.remove("active"));
  if (el) el.classList.add("active");
}

function clearPenCanvas() {
  const canvas = document.getElementById("drawCanvas");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function initPenEvents() {
  const canvas = document.getElementById("drawCanvas");
  const ctx = canvas.getContext("2d");
  resizePenCanvas();
  window.addEventListener("resize", resizePenCanvas);

  canvas.addEventListener("pointerdown", (e) => {
    if (!state.pen.active) return;
    state.pen.drawing = true;
    state.pen.lastX = e.clientX;
    state.pen.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state.pen.active || !state.pen.drawing) return;
    ctx.strokeStyle = state.pen.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(state.pen.lastX, state.pen.lastY);
    ctx.lineTo(e.clientX, e.clientY);
    ctx.stroke();
    state.pen.lastX = e.clientX;
    state.pen.lastY = e.clientY;
  });

  const stopDraw = () => { state.pen.drawing = false; };
  canvas.addEventListener("pointerup", stopDraw);
  canvas.addEventListener("pointercancel", stopDraw);
}

// =========================================================
// MODE 1A: DATA CLASSIFICATION LAB
// =========================================================
function switchExploreLab(lab) {
  state.exploreLab = lab;
  document.getElementById("subtabClassify").classList.toggle("active", lab === "classify");
  document.getElementById("subtabSampling").classList.toggle("active", lab === "sampling");
  document.getElementById("lab-classify").style.display = lab === "classify" ? "block" : "none";
  document.getElementById("lab-sampling").style.display = lab === "sampling" ? "block" : "none";
  renderMathIn(document.getElementById("mode-explore"));
}

function setClassifyFilter(f, btn) {
  state.classifyFilter = f;
  document.querySelectorAll("#lab-classify .filter-chip[data-filter]").forEach((c) => {
    c.classList.toggle("active", c.dataset.filter === f);
  });
  renderScenarios();
}

function selectClassifyChoice(id, field, val) {
  if (!state.userAnswers[id]) {
    state.userAnswers[id] = { type: null, scale: null, checked: false };
  }
  state.userAnswers[id][field] = val;
  if (state.userAnswers[id].type && state.userAnswers[id].scale) {
    state.userAnswers[id].checked = true;
  }
  renderScenarios();
}

function resetClassifyLab() {
  state.userAnswers = {};
  renderScenarios();
  showToast("รีเซ็ตคำตอบห้องทดลองจำแนกข้อมูลแล้ว");
}

function renderScenarios() {
  const grid = document.getElementById("scenarioGrid");
  let doneCount = 0;
  let correctCount = 0;

  SCENARIOS.forEach((sc) => {
    const ans = state.userAnswers[sc.id];
    if (ans && ans.checked) {
      doneCount++;
      if (ans.type === sc.type && ans.scale === sc.scale) {
        correctCount++;
      }
    }
  });

  document.getElementById("labProgressPill").textContent =
    `ความคืบหน้า: ${doneCount} / ${SCENARIOS.length} ข้อ (ถูก ${correctCount} ข้อ)`;

  const filtered = SCENARIOS.filter((sc) => {
    const ans = state.userAnswers[sc.id];
    const isDone = ans && ans.checked;
    if (state.classifyFilter === "todo") return !isDone;
    if (state.classifyFilter === "done") return isDone;
    return true;
  });

  const scaleLabels = lessonExamples.scaleLabels();

  grid.innerHTML = filtered.map((sc) => {
    const ans = state.userAnswers[sc.id] || { type: null, scale: null, checked: false };
    const isAllCorrect = ans.checked && ans.type === sc.type && ans.scale === sc.scale;

    const typeBtnClass = (k) => {
      if (!ans.checked) return ans.type === k ? "choice-btn selected" : "choice-btn";
      if (k === sc.type) return "choice-btn correct";
      if (ans.type === k && k !== sc.type) return "choice-btn wrong";
      return "choice-btn";
    };

    const scaleBtnClass = (k) => {
      if (!ans.checked) return ans.scale === k ? "choice-btn selected" : "choice-btn";
      if (k === sc.scale) return "choice-btn correct";
      if (ans.scale === k && k !== sc.scale) return "choice-btn wrong";
      return "choice-btn";
    };

    return `
      <article class="scenario-card ${isAllCorrect ? "done-correct" : ""}">
        <div class="scenario-header">
          <span class="scenario-num">สถานการณ์ที่ ${sc.id}</span>
          ${ans.checked ? `<span class="scenario-num" style="background:${isAllCorrect ? "var(--success-soft)" : "var(--danger-soft)"};color:var(--text);">${isAllCorrect ? "ถูกต้อง" : "ทบทวนอีกครั้ง"}</span>` : ""}
        </div>
        <div class="scenario-title">${sc.title}</div>
        <div class="scenario-example">${sc.example}</div>

        <div>
          <div class="choice-group-label">1) ลักษณะข้อมูล:</div>
          <div class="btn-group">
            <button type="button" class="${typeBtnClass("qual")}" onclick="selectClassifyChoice(${sc.id}, 'type', 'qual')">เชิงคุณภาพ</button>
            <button type="button" class="${typeBtnClass("quant")}" onclick="selectClassifyChoice(${sc.id}, 'type', 'quant')">เชิงปริมาณ</button>
          </div>
        </div>

        <div>
          <div class="choice-group-label">2) มาตรวัด 4 ระดับ:</div>
          <div class="btn-group">
            ${scaleLabels.map((s) => `<button type="button" class="${scaleBtnClass(s.k)}" onclick="selectClassifyChoice(${sc.id}, 'scale', '${s.k}')">${s.label}</button>`).join("")}
          </div>
        </div>

        <div class="feedback-box ${ans.checked ? "visible " + (isAllCorrect ? "ok" : "err") : ""}">
          <div><strong>เหตุผล:</strong> ${sc.reason}</div>
          <div class="meta-tags">
            <span class="meta-tag">แหล่งที่มา: ${sc.source}</span>
            <span class="meta-tag">ระยะเวลา: ${sc.time}</span>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

// =========================================================
// MODE 1B: POPULATION, SAMPLE & PARAMETER VS STATISTIC LAB
// =========================================================
function generatePopulation(N) {
  const vals = [];
  for (let i = 0; i < N; i++) {
    const stratum = Math.floor((i * 3) / N); // 0, 1, 2
    const base = stratum === 0 ? 64 : stratum === 1 ? 74 : 82;
    const jitter = Math.round((Math.sin(i * 1.73) * 8) + (Math.cos(i * 0.91) * 5));
    const score = Math.max(40, Math.min(100, base + jitter));
    vals.push({ id: i + 1, stratum, score });
  }
  return vals;
}

function setSamplingMethod(method, btn) {
  state.sampling.method = method;
  document.querySelectorAll(".method-btn").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  runSampling();
}

function updateSamplingConfig() {
  const N = parseInt(document.getElementById("rangePop").value, 10);
  const n = parseInt(document.getElementById("rangeSample").value, 10);
  state.sampling.N = N;
  state.sampling.n = Math.min(n, N - 3);
  document.getElementById("lblPopSize").textContent = N + " คน";
  document.getElementById("lblSampleSize").textContent = state.sampling.n + " คน";
  state.sampling.popValues = generatePopulation(N);
  runSampling();
}

function runSampling() {
  const { N, n, method, popValues } = state.sampling;
  if (!popValues.length) {
    state.sampling.popValues = generatePopulation(N);
  }
  const pop = state.sampling.popValues;
  let picked = [];
  let stepNote = "";

  if (method === "simple") {
    const pool = pop.map((_, idx) => idx);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    picked = pool.slice(0, n);
    stepNote = `สุ่มอย่างง่าย: เลือกสุ่มจากทั้ง ${N} คน`;
  } else if (method === "stratified") {
    const perStratum = Math.floor(n / 3);
    const rem = n % 3;
    for (let s = 0; s < 3; s++) {
      const group = [];
      pop.forEach((p, idx) => { if (p.stratum === s) group.push(idx); });
      for (let i = group.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = group[i];
        group[i] = group[j];
        group[j] = tmp;
      }
      const take = perStratum + (s < rem ? 1 : 0);
      picked = picked.concat(group.slice(0, take));
    }
    stepNote = `แบ่งชั้นภูมิ: สุ่มชั้นภูมิละ ${perStratum} คน`;
  } else {
    const k = Math.max(1, Math.floor(N / n));
    const start = Math.floor(Math.random() * k);
    for (let i = 0; i < n; i++) {
      picked.push((start + i * k) % N);
    }
    stepNote = `สุ่มมีระบบ: เริ่มที่ลำดับ ${start + 1} นับเพิ่มทีละ k = ${k}`;
  }

  state.sampling.sampledIndices = picked;
  document.getElementById("samplingStepInfo").textContent = stepNote;

  // Render Grid
  const sampledSet = new Set(picked);
  const grid = document.getElementById("popGrid");
  grid.innerHTML = pop.map((p, idx) => {
    const isSampled = sampledSet.has(idx);
    return `<div class="pop-node stratum-${p.stratum} ${isSampled ? "sampled" : ""}" title="คนที่ ${p.id}: ${p.score} คะแนน">${p.score}</div>`;
  }).join("");

  // Compute Parameter (mu, sigma) & Statistic (xbar, s)
  const allScores = pop.map((p) => p.score);
  const mu = allScores.reduce((a, b) => a + b, 0) / N;
  const sigma = Math.sqrt(allScores.reduce((a, x) => a + Math.pow(x - mu, 2), 0) / N);

  const sampleScores = picked.map((idx) => pop[idx].score);
  const xbar = sampleScores.reduce((a, b) => a + b, 0) / sampleScores.length;
  const s = sampleScores.length > 1
    ? Math.sqrt(sampleScores.reduce((a, x) => a + Math.pow(x - xbar, 2), 0) / (sampleScores.length - 1))
    : 0;

  document.getElementById("valMu").textContent = mu.toFixed(2);
  document.getElementById("valSigma").textContent = sigma.toFixed(2);
  document.getElementById("valXbar").textContent = xbar.toFixed(2);
  document.getElementById("valS").textContent = s.toFixed(2);

  const diff = Math.abs(xbar - mu).toFixed(2);
  document.getElementById("samplingInsight").innerHTML =
    `<strong>ข้อสังเกตเชิงอนุมาน:</strong> ค่าสถิติ $\\bar{x} = ${xbar.toFixed(2)}$ ใช้ประมาณค่าพารามิเตอร์ $\\mu = ${mu.toFixed(2)}$ มีความคลาดเคลื่อนจากการสุ่ม $|\\bar{x} - \\mu| = ${diff}$ คะแนน (ลองเพิ่มขนาดตัวอย่าง $n$ หรือกดสุ่มใหม่เพื่อดูความคลาดเคลื่อนที่เปลี่ยนแปลง)`;

  renderMathIn(document.getElementById("lab-sampling"));
}

// =========================================================
// MODE 2: CLASSROOM QUIZ
// =========================================================
function setQuizCategory(cat, btn) {
  state.quiz.cat = cat;
  document.querySelectorAll("#mode-quiz .filter-chip").forEach((c) => c.classList.remove("active"));
  if (btn) btn.classList.add("active");
  state.quiz.list = cat === "all" ? QUIZ_BANK : QUIZ_BANK.filter((q) => q.cat === cat);
  state.quiz.index = 0;
  state.quiz.picked = null;
  state.quiz.revealed = false;
  renderQuiz();
}

function renderQuiz() {
  const qList = state.quiz.list;
  if (!qList.length) return;
  const item = qList[state.quiz.index];

  document.getElementById("quizCatBadge").textContent = item.catLabel;
  document.getElementById("quizCounter").textContent = `ข้อ ${state.quiz.index + 1} / ${qList.length}`;
  document.getElementById("quizQuestionText").textContent = item.q;
  document.getElementById("quizScorePill").textContent = `คะแนนทายถูก: ${state.quiz.correctCount} ข้อ`;

  const optWrap = document.getElementById("quizOptions");
  const letters = ["ก.", "ข.", "ค.", "ง."];
  optWrap.innerHTML = item.options.map((opt, idx) => {
    let cls = "quiz-opt-btn";
    if (state.quiz.revealed) {
      if (idx === item.ans) cls += " reveal-correct";
      else if (state.quiz.picked === idx) cls += " reveal-wrong";
    } else if (state.quiz.picked === idx) {
      cls += " picked";
    }
    return `<button type="button" class="${cls}" onclick="pickQuizOption(${idx})">${letters[idx]} ${opt}</button>`;
  }).join("");

  const ansPanel = document.getElementById("quizAnswerPanel");
  ansPanel.classList.toggle("visible", state.quiz.revealed);
  document.getElementById("quizCorrectTitle").textContent = `เฉลย: ${letters[item.ans]} ${item.options[item.ans]}`;
  document.getElementById("quizExplanationText").textContent = item.exp;

  document.getElementById("btnToggleAnswer").textContent =
    state.quiz.revealed ? "ซ่อนคำตอบ (Space)" : "เฉลยคำตอบ (Space)";

  renderMathIn(document.getElementById("mode-quiz"));
}

function pickQuizOption(idx) {
  state.quiz.picked = idx;
  if (!state.quiz.revealed) {
    state.quiz.revealed = true;
    const item = state.quiz.list[state.quiz.index];
    const key = item.q;
    if (!state.quiz.answeredIds[key]) {
      state.quiz.answeredIds[key] = true;
      if (idx === item.ans) {
        state.quiz.correctCount++;
      }
    }
  }
  renderQuiz();
}

function toggleQuizAnswer() {
  state.quiz.revealed = !state.quiz.revealed;
  renderQuiz();
}

function stepQuiz(delta) {
  const len = state.quiz.list.length;
  state.quiz.index = (state.quiz.index + delta + len) % len;
  state.quiz.picked = null;
  state.quiz.revealed = false;
  renderQuiz();
}

function randomQuiz() {
  const len = state.quiz.list.length;
  if (len <= 1) return;
  let next = state.quiz.index;
  while (next === state.quiz.index) {
    next = Math.floor(Math.random() * len);
  }
  state.quiz.index = next;
  state.quiz.picked = null;
  state.quiz.revealed = false;
  renderQuiz();
}

// =========================================================
// KEYBOARD SHORTCUTS (Space / R)
// =========================================================
document.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (state.mode !== "quiz") return;

  if (e.code === "Space") {
    e.preventDefault();
    toggleQuizAnswer();
  } else if (e.key === "r" || e.key === "R") {
    e.preventDefault();
    randomQuiz();
  }
});

// =========================================================
// INIT
// =========================================================
window.addEventListener("DOMContentLoaded", () => {
  const savedTheme = loadPref("kru-do-math:theme", "light");
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.getElementById("btnTheme").textContent = savedTheme === "dark" ? "โหมดสว่าง" : "โหมดมืด";

  initPenEvents();
  renderScenarios();
  updateSamplingConfig();
  state.quiz.list = QUIZ_BANK;
  renderQuiz();
  renderMathIn(document.body);
});

window.KruLessonLoaded = true;
