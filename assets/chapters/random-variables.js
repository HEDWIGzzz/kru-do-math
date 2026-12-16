let discItems = [
  { x: 0, p: 0.25 },
  { x: 1, p: 0.50 },
  { x: 2, p: 0.25 }
];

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
  ['discrete', 'binomial', 'normal'].forEach(s => {
    document.getElementById('sub-' + s).style.display = s === sub ? 'block' : 'none';
  });
  document.querySelectorAll('.sub-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  if (sub === 'binomial') updateBinomial();
  if (sub === 'normal') updateNormal();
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

function setDiscretePreset(key) {
  if (key === 'coin2') {
    discItems = [{ x: 0, p: 0.25 }, { x: 1, p: 0.50 }, { x: 2, p: 0.25 }];
  } else if (key === 'game') {
    discItems = [{ x: -20, p: 0.6 }, { x: 10, p: 0.3 }, { x: 50, p: 0.1 }];
  } else {
    discItems = [1, 2, 3, 4, 5, 6].map(x => ({ x, p: 1 / 6 }));
  }
  renderDiscrete();
}

function renderDiscrete() {
  const mu = discItems.reduce((a, it) => a + it.x * it.p, 0);
  const v = discItems.reduce((a, it) => a + Math.pow(it.x - mu, 2) * it.p, 0);
  const sd = Math.sqrt(v);

  document.querySelector('#discTable tbody').innerHTML = discItems.map(it =>
    `<tr><td><strong>${it.x}</strong></td><td>${it.p.toFixed(3)}</td><td>${(it.x * it.p).toFixed(3)}</td></tr>`
  ).join('');

  document.getElementById('discStats').innerHTML = [
    ['ΣP(X=x)', discItems.reduce((a, i) => a + i.p, 0).toFixed(2)],
    ['ค่าคาดหมาย μ', mu.toFixed(2)],
    ['ความแปรปรวน σ²', v.toFixed(2)],
    ['ส่วนเบี่ยงเบน σ', sd.toFixed(2)]
  ].map(([l, val]) => `<div class="stat-box"><div class="lbl">${l}</div><div class="val">${val}</div></div>`).join('');

  const svg = document.getElementById('discSvg');
  const maxP = Math.max(0.1, ...discItems.map(i => i.p));
  const padL = 45, padB = 36, padT = 20, W = 530, H = 220;
  const bw = W / discItems.length;
  let html = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + H}" stroke="currentColor" stroke-width="1.5"/>`;
  html += `<line x1="${padL}" y1="${padT + H}" x2="${padL + W}" y2="${padT + H}" stroke="currentColor" stroke-width="1.5"/>`;
  discItems.forEach((it, idx) => {
    const bh = (it.p / maxP) * (H - 18);
    const x = padL + idx * bw + bw * 0.2;
    const y = padT + H - bh;
    html += `<rect x="${x}" y="${y}" width="${bw * 0.6}" height="${bh}" fill="#2563EB" rx="6"/>`;
    html += `<text x="${x + bw * 0.3}" y="${y - 6}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${it.p.toFixed(2)}</text>`;
    html += `<text x="${x + bw * 0.3}" y="${padT + H + 18}" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">x=${it.x}</text>`;
  });
  svg.innerHTML = html;
}

function comb(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = r * (n - i + 1) / i;
  return r;
}

function updateBinomial() {
  const n = parseInt(document.getElementById('bnSlider').value, 10);
  const p = parseFloat(document.getElementById('bpSlider').value);
  const kInput = document.getElementById('bkSlider');
  kInput.max = n;
  const k = Math.min(n, parseInt(kInput.value, 10));
  kInput.value = k;

  document.getElementById('bnVal').textContent = n;
  document.getElementById('bpVal').textContent = p.toFixed(2);
  document.getElementById('bkVal').textContent = k;

  const probs = [];
  let cum = 0;
  for (let x = 0; x <= n; x++) {
    const px = comb(n, x) * Math.pow(p, x) * Math.pow(1 - p, n - x);
    probs.push({ x, px });
    if (x <= k) cum += px;
  }

  const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
  document.getElementById('binStats').innerHTML = [
    [`P(X ≤ ${k})`, cum.toFixed(4)],
    [`P(X = ${k})`, probs[k].px.toFixed(4)],
    ['μ = np', mu.toFixed(2)],
    ['σ = √(npq)', sd.toFixed(2)]
  ].map(([l, v]) => `<div class="stat-box"><div class="lbl">${l}</div><div class="val">${v}</div></div>`).join('');

  document.getElementById('binFormulaBox').innerHTML = `$$P(X=${k}) = \\binom{${n}}{${k}}(${p.toFixed(2)})^{${k}}(${(1 - p).toFixed(2)})^{${n - k}} \\approx ${probs[k].px.toFixed(4)}$$`;
  renderMath(document.getElementById('binFormulaBox'));

  const svg = document.getElementById('binSvg');
  const maxP = Math.max(0.05, ...probs.map(d => d.px));
  const padL = 40, padT = 20, W = 560, H = 220;
  const bw = W / probs.length;
  let html = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + H}" stroke="currentColor" stroke-width="1.5"/>`;
  html += `<line x1="${padL}" y1="${padT + H}" x2="${padL + W}" y2="${padT + H}" stroke="currentColor" stroke-width="1.5"/>`;
  probs.forEach((d, idx) => {
    const bh = (d.px / maxP) * (H - 16);
    const x = padL + idx * bw + 2;
    const y = padT + H - bh;
    const col = d.x <= k ? '#16A34A' : '#2563EB';
    html += `<rect x="${x}" y="${y}" width="${Math.max(3, bw - 4)}" height="${bh}" fill="${col}" fill-opacity="${d.x <= k ? 0.9 : 0.45}" rx="3"/>`;
    if (n <= 12 || idx % 2 === 0) {
      html += `<text x="${x + Math.max(3, bw - 4) / 2}" y="${padT + H + 16}" text-anchor="middle" font-size="11" fill="currentColor">${d.x}</text>`;
    }
  });
  svg.innerHTML = html;
}

function erf(x) {
  const sign = x >= 0 ? 1 : -1;
  x = Math.abs(x);
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}
function normCdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }

function updateNormal() {
  const mu = Number(document.getElementById('nMu').value);
  const sig = Number(document.getElementById('nSig').value);
  let a = Number(document.getElementById('nA').value);
  let b = Number(document.getElementById('nB').value);
  if (a > b) { const tmp = a; a = b; b = tmp; }
  document.getElementById('nMuVal').textContent = mu;
  document.getElementById('nSigVal').textContent = sig;
  document.getElementById('nAVal').textContent = a;
  document.getElementById('nBVal').textContent = b;

  const za = (a - mu) / sig, zb = (b - mu) / sig;
  const prob = normCdf(zb) - normCdf(za);

  document.getElementById('normStats').innerHTML = [
    ['z₁ = (a-μ)/σ', za.toFixed(2)],
    ['z₂ = (b-μ)/σ', zb.toFixed(2)],
    ['P(a ≤ X ≤ b)', prob.toFixed(4)],
    ['ร้อยละ', `${(prob * 100).toFixed(2)}%`]
  ].map(([l, v]) => `<div class="stat-box"><div class="lbl">${l}</div><div class="val">${v}</div></div>`).join('');

  const svg = document.getElementById('normSvg');
  const minX = mu - 3.5 * sig, maxX = mu + 3.5 * sig;
  const mapX = x => 30 + ((x - minX) / (maxX - minX)) * 560;
  const mapY = z => 235 - Math.exp(-0.5 * z * z) * 185;

  let curvePts = [];
  let areaPts = [];
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const x = minX + (i / steps) * (maxX - minX);
    const z = (x - mu) / sig;
    const px = mapX(x), py = mapY(z);
    curvePts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  const ca = Math.max(minX, a), cb = Math.min(maxX, b);
  if (cb > ca) {
    areaPts.push(`${mapX(ca).toFixed(1)},235`);
    for (let i = 0; i <= 60; i++) {
      const x = ca + (i / 60) * (cb - ca);
      areaPts.push(`${mapX(x).toFixed(1)},${mapY((x - mu) / sig).toFixed(1)}`);
    }
    areaPts.push(`${mapX(cb).toFixed(1)},235`);
  }

  let html = `<line x1="30" y1="235" x2="590" y2="235" stroke="currentColor" stroke-width="1.5"/>`;
  if (areaPts.length) html += `<polygon points="${areaPts.join(' ')}" fill="#2563EB" fill-opacity="0.35"/>`;
  html += `<polyline points="${curvePts.join(' ')}" fill="none" stroke="#2563EB" stroke-width="3"/>`;
  html += `<line x1="${mapX(mu)}" y1="45" x2="${mapX(mu)}" y2="235" stroke="#DC2626" stroke-dasharray="4,4"/>`;
  html += `<text x="${mapX(mu)}" y="254" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">μ=${mu}</text>`;
  svg.innerHTML = html;
}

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

function toggleAnswer() { document.getElementById('quizReveal').classList.toggle('hidden'); }
function nextQuestion() { qIdx = (qIdx + 1) % quizzes.length; loadQuiz(); }

document.addEventListener('keydown', e => {
  if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); toggleAnswer(); }
  if (e.key === 'r' || e.key === 'R') nextQuestion();
});

const canvas = document.getElementById('drawCanvas');
const ctx = canvas.getContext('2d');
let penOn = false, drawing = false, penColor = '#EF4444';

function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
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
  drawing = true; ctx.beginPath(); ctx.moveTo(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => {
  if (!drawing || !penOn) return;
  ctx.strokeStyle = penColor; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.lineTo(e.clientX, e.clientY); ctx.stroke();
});
window.addEventListener('pointerup', () => { drawing = false; });

try {
  if (localStorage.getItem('kru-do-math:theme') === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.getElementById('themeBtn').textContent = '☀️ โหมดสว่าง';
  }
} catch (e) {}

window.addEventListener('DOMContentLoaded', () => {
  renderDiscrete();
  loadQuiz();
  setTimeout(() => renderMath(), 150);
});

window.KruLessonLoaded = true;
