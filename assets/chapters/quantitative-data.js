let data = [42, 48, 51, 55, 58, 60, 62, 64, 65, 67, 68, 70, 72, 74, 76, 78, 81, 84, 88, 92];
let useExtra = false;
let extraVal = 95;

function renderMath(el) {
  if (typeof renderMathInElement === 'function') {
    renderMathInElement(el || document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  }
}

function switchMode(mode, btn) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + mode).classList.add('active');
  document.querySelectorAll('.step-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderMath();
}

function switchSub(sub, btn) {
  document.getElementById('sub-hist').style.display = sub === 'hist' ? 'block' : 'none';
  document.getElementById('sub-center').style.display = sub === 'center' ? 'block' : 'none';
  document.querySelectorAll('.sub-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  if (sub === 'center') updateStatsView();
  renderMath();
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('themeBtn').textContent = isDark ? '🌙 โหมดมืด' : '☀️ โหมดสว่าง';
  try { localStorage.setItem('kru-do-math:theme', isDark ? 'light' : 'dark'); } catch (e) {}
}

function toggleFont() {
  document.documentElement.classList.toggle('big-font');
  document.getElementById('fontBtn').classList.toggle('active');
}

function toggleFull() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

function loadPreset(type) {
  const map = lessonExamples.map();
  document.getElementById('dataInput').value = map[type];
  useExtra = false;
  updateAllData();
}

function parseInput() {
  const raw = document.getElementById('dataInput').value;
  const arr = raw.split(/[,\s]+/).map(Number).filter(n => !isNaN(n) && isFinite(n));
  if (arr.length >= 3) data = arr;
}

function getActiveData() {
  const arr = useExtra ? [...data, extraVal] : [...data];
  return arr.sort((a, b) => a - b);
}

function updateAllData() {
  parseInput();
  updateHistogram();
  updateStatsView();
}

function updateHistogram() {
  const sorted = getActiveData();
  const k = parseInt(document.getElementById('binsRange').value, 10);
  document.getElementById('kVal').textContent = k;
  const minV = sorted[0], maxV = sorted[sorted.length - 1];
  const width = Math.max(1, Math.ceil((maxV - minV + 1) / k));
  document.getElementById('widthInfo').textContent = `ความกว้างชั้น i = ${width}`;

  const bins = [];
  let start = minV;
  for (let i = 0; i < k; i++) {
    const end = start + width - 1;
    const count = sorted.filter(v => v >= start && (i === k - 1 ? v <= Math.max(end, maxV) : v <= end)).length;
    bins.push({
      start,
      end: i === k - 1 ? Math.max(end, maxV) : end,
      low: start - 0.5,
      high: (i === k - 1 ? Math.max(end, maxV) : end) + 0.5,
      mid: (start + (i === k - 1 ? Math.max(end, maxV) : end)) / 2,
      count
    });
    start = end + 1;
  }

  const tbody = document.querySelector('#freqTable tbody');
  let cum = 0;
  tbody.innerHTML = bins.map(b => {
    cum += b.count;
    return `<tr><td>${b.start}–${b.end}</td><td>${b.low}–${b.high}</td><td>${b.mid.toFixed(1)}</td><td><strong>${b.count}</strong></td><td>${cum}</td></tr>`;
  }).join('');

  // Draw SVG Histogram
  const svg = document.getElementById('histSvg');
  const maxC = Math.max(1, ...bins.map(b => b.count));
  const padL = 48, padR = 20, padT = 22, padB = 46;
  const W = 640 - padL - padR, H = 300 - padT - padB;
  const bw = W / bins.length;
  let html = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + H}" stroke="currentColor" stroke-width="1.5"/>`;
  html += `<line x1="${padL}" y1="${padT + H}" x2="${padL + W}" y2="${padT + H}" stroke="currentColor" stroke-width="1.5"/>`;
  bins.forEach((b, idx) => {
    const bh = (b.count / maxC) * (H - 16);
    const x = padL + idx * bw;
    const y = padT + H - bh;
    html += `<rect x="${x + 1}" y="${y}" width="${Math.max(2, bw - 2)}" height="${bh}" fill="#2563EB" fill-opacity="0.82" stroke="#1D4ED8" rx="3"/>`;
    html += `<text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">${b.count}</text>`;
    html += `<text x="${x + bw / 2}" y="${padT + H + 18}" text-anchor="middle" font-size="11" fill="currentColor">${b.start}–${b.end}</text>`;
  });
  svg.innerHTML = html;

  // Stem-and-Leaf
  const stems = {};
  sorted.forEach(v => {
    const r = Math.round(v);
    const st = Math.floor(r / 10);
    const lf = Math.abs(r % 10);
    if (!stems[st]) stems[st] = [];
    stems[st].push(lf);
  });
  const lines = Object.keys(stems).sort((a, b) => Number(a) - Number(b)).map(st => {
    return `${String(st).padStart(2, ' ')} | ${stems[st].join(' ')}`;
  });
  document.getElementById('stemLeafBox').textContent = lines.join('\n') || '-';
}

function quantile(sorted, pos) {
  const idx = pos - 1;
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function updateExtraPoint(val) {
  extraVal = Number(val);
  document.getElementById('extraValLbl').textContent = val;
  if (useExtra) updateStatsView();
}

function toggleExtra(on) {
  useExtra = on;
  updateAllData();
}

function updateStatsView() {
  const sorted = getActiveData();
  const n = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const q1 = quantile(sorted, (n + 1) / 4);
  const med = quantile(sorted, (n + 1) / 2);
  const q3 = quantile(sorted, 3 * (n + 1) / 4);
  const iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;
  const outliers = sorted.filter(x => x < lowFence || x > highFence);
  const ss = sorted.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0);
  const s2 = ss / (n - 1);
  const s = Math.sqrt(s2);

  document.getElementById('statCards').innerHTML = [
    ['จำนวน (n)', n],
    ['ค่าเฉลี่ย x̄', mean.toFixed(2)],
    ['มัธยฐาน (Q₂)', med.toFixed(2)],
    ['Q₁ / Q₃', `${q1.toFixed(1)} / ${q3.toFixed(1)}`],
    ['IQR', iqr.toFixed(2)],
    ['ส่วนเบี่ยงเบน s', s.toFixed(2)]
  ].map(([lbl, val]) => `<div class="stat-box"><div class="lbl">${lbl}</div><div class="val">${val}</div></div>`).join('');

  const ob = document.getElementById('outlierBanner');
  if (outliers.length) {
    ob.innerHTML = `<strong style="color:var(--danger);">พบค่านอกเกณฑ์ (Outlier):</strong> ${outliers.join(', ')} (ช่วงปกติ [${lowFence.toFixed(1)}, ${highFence.toFixed(1)}])`;
  } else {
    ob.innerHTML = `<strong style="color:var(--success);">ไม่พบค่านอกเกณฑ์</strong> (ช่วงปกติ [${lowFence.toFixed(1)}, ${highFence.toFixed(1)}])`;
  }

  document.getElementById('chipList').innerHTML = sorted.map(v => {
    const isOut = v < lowFence || v > highFence;
    return `<span class="chip ${isOut ? 'outlier' : ''}">${v}</span>`;
  }).join('');

  // Dot plot + Mean vs Median markers
  const svg = document.getElementById('dotSvg');
  const minA = Math.min(sorted[0], lowFence) - 5;
  const maxA = Math.max(sorted[n - 1], highFence) + 5;
  const mapX = v => 35 + ((v - minA) / Math.max(1, maxA - minA)) * 570;
  let dHtml = `<line x1="35" y1="120" x2="605" y2="120" stroke="currentColor" stroke-width="1.5"/>`;
  sorted.forEach(v => {
    const cx = mapX(v);
    const isOut = v < lowFence || v > highFence;
    dHtml += `<circle cx="${cx}" cy="105" r="5" fill="${isOut ? '#DC2626' : '#2563EB'}" fill-opacity="0.75"/>`;
  });
  const mx = mapX(mean), mdx = mapX(med);
  dHtml += `<line x1="${mx}" y1="22" x2="${mx}" y2="120" stroke="#DC2626" stroke-width="2.5" stroke-dasharray="5,3"/>`;
  dHtml += `<text x="${mx}" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#DC2626">x̄=${mean.toFixed(1)}</text>`;
  dHtml += `<line x1="${mdx}" y1="42" x2="${mdx}" y2="120" stroke="#16A34A" stroke-width="2.5"/>`;
  dHtml += `<text x="${mdx}" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="#16A34A">Med=${med.toFixed(1)}</text>`;
  svg.innerHTML = dHtml;

  document.querySelector('#zTable tbody').innerHTML = sorted.slice(0, 6).map(x => {
    const z = s > 0 ? (x - mean) / s : 0;
    return `<tr><td>${x}</td><td>${(x - mean).toFixed(2)}</td><td><strong>${z.toFixed(2)}</strong></td></tr>`;
  }).join('');
}

// Quiz
const quizzes = lessonExamples.quizzes();
let qIdx = 0;

function loadQuiz() {
  const item = quizzes[qIdx];
  document.getElementById('quizTag').textContent = item.tag;
  document.getElementById('quizPrompt').innerHTML = item.q;
  document.getElementById('quizAnswer').innerHTML = item.a;
  document.getElementById('quizReveal').classList.add('hidden');
  renderMath(document.getElementById('panel-quiz'));
}

function toggleAnswer() {
  document.getElementById('quizReveal').classList.toggle('hidden');
}

function nextQuestion() {
  qIdx = (qIdx + 1) % quizzes.length;
  loadQuiz();
}

document.addEventListener('keydown', e => {
  if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); toggleAnswer(); }
  if (e.key === 'r' || e.key === 'R') nextQuestion();
});

// Pen overlay
const canvas = document.getElementById('drawCanvas');
const ctx = canvas.getContext('2d');
let penOn = false, drawing = false, penColor = '#EF4444';

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function togglePen() {
  penOn = !penOn;
  canvas.classList.toggle('active', penOn);
  document.getElementById('penBar').classList.toggle('show', penOn);
  document.getElementById('penBtn').classList.toggle('active', penOn);
}
function setPenColor(c) { penColor = c; }
function clearCanvas() { ctx.clearRect(0, 0, canvas.width, canvas.height); }

canvas.addEventListener('pointerdown', e => {
  if (!penOn) return;
  drawing = true;
  ctx.beginPath();
  ctx.moveTo(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => {
  if (!drawing || !penOn) return;
  ctx.strokeStyle = penColor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineTo(e.clientX, e.clientY);
  ctx.stroke();
});
window.addEventListener('pointerup', () => { drawing = false; });

// Init
try {
  const saved = localStorage.getItem('kru-do-math:theme');
  if (saved === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.getElementById('themeBtn').textContent = '☀️ โหมดสว่าง';
  }
} catch (e) {}

window.addEventListener('DOMContentLoaded', () => {
  updateAllData();
  loadQuiz();
  setTimeout(() => renderMath(), 150);
});

window.KruLessonLoaded = true;
