(function () {
  'use strict';

  /* =====================================================================
     1. UTILITIES: SAFE STORAGE, TOAST, KATEX RENDERING
     ===================================================================== */
  function safeGetStorage(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage restrictions
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function renderMath(target) {
    const root = target || document.body;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(root, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch (e) {
        // graceful fallback
      }
    }
  }

  /* =====================================================================
     2. PROPOSITIONAL LOGIC PARSER & EVALUATOR (AST + SUB-EXPRESSIONS)
     ===================================================================== */
  function tokenize(raw) {
    const s = raw
      .replace(/<->|↔|<=>/g, '↔')
      .replace(/->|→|=>/g, '→')
      .replace(/&&|&|\^|∧/g, '∧')
      .replace(/\|\||\||∨/g, '∨')
      .replace(/!|¬|~/g, '~');

    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if ('pqrPQR'.includes(ch)) {
        tokens.push({ type: 'VAR', value: ch.toLowerCase() });
        i++;
      } else if (ch === 'T' || ch === 'F') {
        tokens.push({ type: 'CONST', value: ch === 'T' });
        i++;
      } else if ('~∧∨→↔()'.includes(ch)) {
        tokens.push({ type: ch, value: ch });
        i++;
      } else {
        throw new Error('พบสัญลักษณ์ที่ไม่รองรับ: "' + ch + '" (ใช้ได้เฉพาะ p, q, r, ~, ∧, ∨, →, ↔ และวงเล็บ)');
      }
    }
    return tokens;
  }

  function parseLogic(raw) {
    const tokens = tokenize(raw);
    if (tokens.length === 0) {
      throw new Error('กรุณาป้อนรูปแบบประพจน์ เช่น p → q หรือ ~(p ∧ q)');
    }
    let pos = 0;

    function peek() { return tokens[pos] || null; }
    function consume(expected) {
      const tok = tokens[pos];
      if (!tok || (expected && tok.type !== expected)) {
        throw new Error('รูปแบบประพจน์ไม่สมบูรณ์ กรุณาตรวจสอบวงเล็บหรือตัวเชื่อม');
      }
      pos++;
      return tok;
    }

    // Precedence: ↔ (lowest) < → (right-assoc) < ∨ < ∧ < ~ (highest) < atom
    function parseIff() {
      let left = parseImp();
      while (peek() && peek().type === '↔') {
        consume('↔');
        const right = parseImp();
        left = makeBin('↔', left, right);
      }
      return left;
    }

    function parseImp() {
      let left = parseOr();
      if (peek() && peek().type === '→') {
        consume('→');
        const right = parseImp(); // right-associative
        return makeBin('→', left, right);
      }
      return left;
    }

    function parseOr() {
      let left = parseAnd();
      while (peek() && peek().type === '∨') {
        consume('∨');
        const right = parseAnd();
        left = makeBin('∨', left, right);
      }
      return left;
    }

    function parseAnd() {
      let left = parseNot();
      while (peek() && peek().type === '∧') {
        consume('∧');
        const right = parseNot();
        left = makeBin('∧', left, right);
      }
      return left;
    }

    function parseNot() {
      if (peek() && peek().type === '~') {
        consume('~');
        const child = parseNot();
        const needParen = child.type === 'bin';
        return {
          type: 'not',
          child,
          expr: needParen ? `~(${child.expr})` : `~${child.expr}`,
          latex: needParen ? `\\sim(${child.latex})` : `\\sim ${child.latex}`
        };
      }
      return parseAtom();
    }

    function parseAtom() {
      const tok = peek();
      if (!tok) throw new Error('รูปแบบประพจน์ไม่สมบูรณ์ (ขาดประพจน์ต่อท้ายตัวเชื่อม)');
      if (tok.type === 'VAR') {
        consume('VAR');
        return { type: 'var', name: tok.value, expr: tok.value, latex: tok.value };
      }
      if (tok.type === 'CONST') {
        consume('CONST');
        const sym = tok.value ? 'T' : 'F';
        return { type: 'const', value: tok.value, expr: sym, latex: `\\text{${sym}}` };
      }
      if (tok.type === '(') {
        consume('(');
        const node = parseIff();
        if (!peek() || peek().type !== ')') {
          throw new Error('วงเล็บปิด ")" ไม่ครบ');
        }
        consume(')');
        return node;
      }
      throw new Error('ลำดับตัวเชื่อมไม่ถูกต้องบริเวณ "' + tok.value + '"');
    }

    function wrapIfNeeded(node, parentOp, isRight) {
      const prec = { '↔': 1, '→': 2, '∨': 3, '∧': 4 };
      if (node.type !== 'bin') return { expr: node.expr, latex: node.latex };
      const pChild = prec[node.op];
      const pParent = prec[parentOp];
      const need = pChild < pParent || (pChild === pParent && (parentOp === '→' ? !isRight : isRight && parentOp !== node.op));
      return {
        expr: need ? `(${node.expr})` : node.expr,
        latex: need ? `(${node.latex})` : node.latex
      };
    }

    function makeBin(op, left, right) {
      const opLatex = { '∧': '\\wedge', '∨': '\\vee', '→': '\\rightarrow', '↔': '\\leftrightarrow' }[op];
      const l = wrapIfNeeded(left, op, false);
      const r = wrapIfNeeded(right, op, true);
      return {
        type: 'bin',
        op,
        left,
        right,
        expr: `${l.expr} ${op} ${r.expr}`,
        latex: `${l.latex} ${opLatex} ${r.latex}`
      };
    }

    const ast = parseIff();
    if (pos < tokens.length) {
      throw new Error('พบสัญลักษณ์เกินมาบริเวณ "' + tokens[pos].value + '"');
    }
    return ast;
  }

  function getVariables(ast, set) {
    const vars = set || new Set();
    if (!ast) return vars;
    if (ast.type === 'var') vars.add(ast.name);
    else if (ast.type === 'not') getVariables(ast.child, vars);
    else if (ast.type === 'bin') {
      getVariables(ast.left, vars);
      getVariables(ast.right, vars);
    }
    return vars;
  }

  function collectSubExpressions(ast) {
    const list = [];
    const seen = new Set();
    function walk(node) {
      if (node.type === 'var' || node.type === 'const') return;
      if (node.type === 'not') {
        walk(node.child);
      } else if (node.type === 'bin') {
        walk(node.left);
        walk(node.right);
      }
      if (!seen.has(node.expr)) {
        seen.add(node.expr);
        list.push(node);
      }
    }
    walk(ast);
    if (list.length === 0) list.push(ast);
    return list;
  }

  function evalAST(node, env) {
    if (node.type === 'var') return !!env[node.name];
    if (node.type === 'const') return node.value;
    if (node.type === 'not') return !evalAST(node.child, env);
    const l = evalAST(node.left, env);
    const r = evalAST(node.right, env);
    switch (node.op) {
      case '∧': return l && r;
      case '∨': return l || r;
      case '→': return (!l) || r;
      case '↔': return l === r;
    }
    return false;
  }

  function generateAssignments(vars) {
    const count = 1 << vars.length;
    const rows = [];
    for (let i = 0; i < count; i++) {
      const env = {};
      for (let j = 0; j < vars.length; j++) {
        // Standard IPST order: T first, then F
        const bit = (i >> (vars.length - 1 - j)) & 1;
        env[vars[j]] = bit === 0;
      }
      rows.push(env);
    }
    return rows;
  }

  function classifyTruthValues(vals) {
    const allT = vals.every(Boolean);
    const allF = vals.every(v => !v);
    if (allT) return { type: 'tautology', label: 'สัจนิรันดร์ (Tautology)', badgeClass: 'badge-emerald' };
    if (allF) return { type: 'contradiction', label: 'ขัดแย้งกัน (Contradiction)', badgeClass: 'badge-rose' };
    return { type: 'contingency', label: 'เป็นได้ทั้งจริงและเท็จ (Contingency)', badgeClass: 'badge-primary' };
  }

  /* =====================================================================
     3. STUDIO 1.1: TRUTH TABLE LAB
     ===================================================================== */
  const ttState = {
    forcedVars: 2,
    expr: 'p → q',
    selectedRow: 1 // Default highlight T -> F row!
  };

  const CONNECTIVE_TIPS = lessonExamples.CONNECTIVE_TIPS();

  function updateTruthLab() {
    const input = document.getElementById('tt-input');
    const errBox = document.getElementById('tt-error');
    const preview = document.getElementById('tt-katex-preview');
    const varCountBadge = document.getElementById('tt-var-count-badge');
    const tableContainer = document.getElementById('tt-table-container');
    const statusBadge = document.getElementById('tt-status-badge');
    const countsBadge = document.getElementById('tt-counts-badge');
    const titleMath = document.getElementById('tt-title-math');
    const tipBox = document.getElementById('tt-connective-tip');

    ttState.expr = input.value;

    let ast;
    try {
      ast = parseLogic(ttState.expr);
      errBox.style.display = 'none';
    } catch (err) {
      errBox.textContent = err.message;
      errBox.style.display = 'block';
      return;
    }

    const usedVars = getVariables(ast);
    let vars = [];
    if (usedVars.has('r') || ttState.forcedVars === 3) {
      vars = ['p', 'q', 'r'];
      ttState.forcedVars = 3;
      document.getElementById('vars-2-btn').classList.remove('active');
      document.getElementById('vars-3-btn').classList.add('active');
    } else if (usedVars.size === 1 && usedVars.has('p') && ttState.expr.trim() === '~p') {
      vars = ['p'];
    } else {
      vars = ['p', 'q'];
    }

    const rows = generateAssignments(vars);
    if (ttState.selectedRow >= rows.length) ttState.selectedRow = 0;

    preview.innerHTML = `$${ast.latex}$`;
    titleMath.innerHTML = `$${ast.latex}$`;
    varCountBadge.textContent = `${rows.length} แถว`;

    const subExprs = collectSubExpressions(ast);
    const finalVals = rows.map(env => evalAST(ast, env));
    const tCount = finalVals.filter(Boolean).length;
    const fCount = finalVals.length - tCount;

    const cls = classifyTruthValues(finalVals);
    statusBadge.className = `badge ${cls.badgeClass}`;
    statusBadge.textContent = cls.label;
    countsBadge.textContent = `T: ${tCount} | F: ${fCount}`;

    const normExpr = ttState.expr.trim();
    if (CONNECTIVE_TIPS[normExpr]) {
      tipBox.innerHTML = CONNECTIVE_TIPS[normExpr];
    } else if (cls.type === 'tautology') {
      tipBox.innerHTML = '<strong>ผลวิเคราะห์:</strong> ประพจน์นี้มีค่าความจริงเป็น <strong>จริง (T) ทุกกรณี</strong> จึงเป็น <strong>สัจนิรันดร์ (Tautology)</strong>';
    } else if (cls.type === 'contradiction') {
      tipBox.innerHTML = '<strong>ผลวิเคราะห์:</strong> ประพจน์นี้มีค่าความจริงเป็น <strong>เท็จ (F) ทุกกรณี</strong> จึงเป็น <strong>ประพจน์ขัดแย้ง (Contradiction)</strong>';
    } else {
      tipBox.innerHTML = '<strong>เคล็ดลับหน้าชั้น:</strong> คลิกที่แถวใดก็ได้ในตารางเพื่อดูการแทนค่าความจริงทีละขั้นตอนด้านล่าง กรณีพิเศษ $T \\rightarrow F \\equiv F$ จะไฮไลต์สีแดงเด่นชัด';
    }

    // Build Truth Table HTML
    let html = '<table class="truth-table"><thead><tr><th>แถว</th>';
    vars.forEach(v => { html += `<th>$${v}$</th>`; });
    subExprs.forEach((node, idx) => {
      const isFinal = idx === subExprs.length - 1;
      html += `<th class="${isFinal ? 'final-col' : ''}">$${node.latex}$</th>`;
    });
    html += '</tr></thead><tbody>';

    rows.forEach((env, rIdx) => {
      const sel = rIdx === ttState.selectedRow ? 'selected-row' : '';
      html += `<tr class="${sel}" data-row="${rIdx}">`;
      html += `<td style="color:var(--subtle); font-size:0.84rem;">${rIdx + 1}</td>`;
      vars.forEach(v => {
        const val = env[v];
        html += `<td><span class="tv-pill ${val ? 'tv-T' : 'tv-F'}">${val ? 'T' : 'F'}</span></td>`;
      });
      subExprs.forEach((node) => {
        const val = evalAST(node, env);
        let pillClass = val ? 'tv-T' : 'tv-F';
        let titleAttr = '';
        // Highlight special cases
        if (node.type === 'bin' && node.op === '→') {
          const lVal = evalAST(node.left, env);
          const rVal = evalAST(node.right, env);
          if (lVal === true && rVal === false) {
            pillClass = 'tv-special-tf';
            titleAttr = 'กรณีพิเศษ: T → F ≡ F';
          }
        } else if (node.type === 'bin' && node.op === '∧' && normExpr === 'p ∧ q' && val) {
          pillClass = 'tv-special-match';
          titleAttr = 'กรณีพิเศษ: T ∧ T ≡ T';
        } else if (node.type === 'bin' && node.op === '∨' && normExpr === 'p ∨ q' && !val) {
          pillClass = 'tv-special-tf';
          titleAttr = 'กรณีพิเศษ: F ∨ F ≡ F';
        }
        html += `<td title="${titleAttr}"><span class="tv-pill ${pillClass}">${val ? 'T' : 'F'}</span></td>`;
      });
      html += '</tr>';
    });
    html += '</tbody></table>';
    tableContainer.innerHTML = html;

    // Bind row click
    tableContainer.querySelectorAll('tbody tr').forEach(tr => {
      tr.addEventListener('click', () => {
        ttState.selectedRow = parseInt(tr.dataset.row, 10);
        tableContainer.querySelectorAll('tbody tr').forEach(r => r.classList.remove('selected-row'));
        tr.classList.add('selected-row');
        renderRowInspector(vars, rows[ttState.selectedRow], subExprs, ttState.selectedRow);
      });
    });

    renderRowInspector(vars, rows[ttState.selectedRow], subExprs, ttState.selectedRow);
    renderMath(document.getElementById('studio-truth-lab'));
  }

  function renderRowInspector(vars, env, subExprs, rowIndex) {
    const badge = document.getElementById('tt-selected-row-badge');
    const container = document.getElementById('tt-inspector-steps');
    const assignText = vars.map(v => `${v} = ${env[v] ? 'T' : 'F'}`).join(', ');
    badge.textContent = `แถวที่ ${rowIndex + 1} (${assignText})`;

    let html = '';
    subExprs.forEach((node, idx) => {
      const val = evalAST(node, env);
      let detail = '';
      let isSpecialTF = false;

      if (node.type === 'not') {
        const cVal = evalAST(node.child, env);
        detail = `$\\sim(${cVal ? 'T' : 'F'}) \\equiv ${val ? 'T' : 'F'}$`;
      } else if (node.type === 'bin') {
        const lVal = evalAST(node.left, env);
        const rVal = evalAST(node.right, env);
        const opLatex = { '∧': '\\wedge', '∨': '\\vee', '→': '\\rightarrow', '↔': '\\leftrightarrow' }[node.op];
        detail = `$${lVal ? 'T' : 'F'} ${opLatex} ${rVal ? 'T' : 'F'} \\equiv ${val ? 'T' : 'F'}$`;
        if (node.op === '→' && lVal === true && rVal === false) {
          isSpecialTF = true;
        }
      } else {
        detail = `$${val ? 'T' : 'F'}$`;
      }

      html += `
        <div class="step-item ${isSpecialTF ? 'special-highlight' : ''}">
          <div>
            <span class="badge badge-primary" style="margin-right:8px;">ขั้นที่ ${idx + 1}</span>
            <strong>$${node.latex}$</strong>
            <span style="margin:0 8px; color:var(--subtle);">⇒</span>
            <span>${detail}</span>
            ${isSpecialTF ? '<span class="badge badge-rose" style="margin-left:8px;">กรณีพิเศษ T → F ≡ F</span>' : ''}
          </div>
          <span class="tv-pill ${isSpecialTF ? 'tv-special-tf' : (val ? 'tv-T' : 'tv-F')}">${val ? 'T' : 'F'}</span>
        </div>
      `;
    });

    container.innerHTML = html;
    renderMath(container);
  }

  /* =====================================================================
     4. STUDIO 1.2: EQUIVALENCE & TAUTOLOGY COMPARATOR
     ===================================================================== */
  const EQUIV_PRESETS = lessonExamples.EQUIV_PRESETS();

  function initEquivPresets() {
    const container = document.getElementById('eq-presets');
    container.innerHTML = EQUIV_PRESETS.map((p, idx) =>
      `<button class="chip-btn ${idx === 0 ? 'active' : ''}" data-eq-idx="${idx}">${p.label}</button>`
    ).join('');

    container.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const preset = EQUIV_PRESETS[parseInt(btn.dataset.eqIdx, 10)];
        document.getElementById('eq-input-a').value = preset.a;
        document.getElementById('eq-input-b').value = preset.b;
        updateEquivComparator();
      });
    });
    renderMath(container);
  }

  function updateEquivComparator() {
    const rawA = document.getElementById('eq-input-a').value;
    const rawB = document.getElementById('eq-input-b').value;
    const errBox = document.getElementById('eq-error');
    const verdictBox = document.getElementById('eq-verdict-badges');
    const tableContainer = document.getElementById('eq-table-container');
    const summaryText = document.getElementById('eq-summary-text');

    let astA, astB;
    try {
      astA = parseLogic(rawA);
      astB = parseLogic(rawB);
      errBox.style.display = 'none';
    } catch (err) {
      errBox.textContent = err.message;
      errBox.style.display = 'block';
      return;
    }

    document.getElementById('eq-preview-a').innerHTML = `$${astA.latex}$`;
    document.getElementById('eq-preview-b').innerHTML = `$${astB.latex}$`;

    const varsSet = new Set([...getVariables(astA), ...getVariables(astB)]);
    const vars = varsSet.has('r') ? ['p', 'q', 'r'] : (varsSet.size === 1 && varsSet.has('p') ? ['p'] : ['p', 'q']);
    const rows = generateAssignments(vars);

    const valsA = rows.map(env => evalAST(astA, env));
    const valsB = rows.map(env => evalAST(astB, env));
    const valsIff = rows.map((_, i) => valsA[i] === valsB[i]);

    const clsA = classifyTruthValues(valsA);
    const clsB = classifyTruthValues(valsB);
    const clsIff = classifyTruthValues(valsIff);

    const badgeA = document.getElementById('eq-a-badge');
    badgeA.className = `badge ${clsA.badgeClass}`;
    badgeA.textContent = clsA.label;

    const badgeB = document.getElementById('eq-b-badge');
    badgeB.className = `badge ${clsB.badgeClass}`;
    badgeB.textContent = clsB.label;

    const isEquiv = valsIff.every(Boolean);
    const isOpposite = valsIff.every(v => !v);
    const diffCount = valsIff.filter(v => !v).length;

    let verdictHtml = '';
    if (isEquiv) {
      verdictHtml += '<span class="badge badge-emerald">สมมูลกัน ($A \\equiv B$)</span>';
      verdictHtml += '<span class="badge badge-emerald">$A \\leftrightarrow B$ เป็นสัจนิรันดร์ (Tautology)</span>';
      summaryText.textContent = `ค่าความจริงตรงกันครบทุกแถว (${rows.length}/${rows.length} แถว)`;
    } else if (isOpposite) {
      verdictHtml += '<span class="badge badge-rose">ไม่สมมูลกัน (นิเสธซึ่งกันและกัน)</span>';
      verdictHtml += '<span class="badge badge-rose">$A \\leftrightarrow B$ ขัดแย้งกัน (Contradiction)</span>';
      summaryText.textContent = `ค่าความจริงตรงข้ามกันทุกแถว (${diffCount}/${rows.length} แถว)`;
    } else {
      verdictHtml += '<span class="badge badge-rose">ไม่สมมูลกัน ($A \\not\\equiv B$)</span>';
      verdictHtml += `<span class="badge badge-amber">พบกรณีที่ต่างกัน ${diffCount} แถว</span>`;
      summaryText.textContent = `ต่างกัน ${diffCount} จาก ${rows.length} แถว (ไฮไลต์สีแดง)`;
    }
    verdictBox.innerHTML = verdictHtml;

    let html = '<table class="truth-table"><thead><tr><th>แถว</th>';
    vars.forEach(v => { html += `<th>$${v}$</th>`; });
    html += `<th class="final-col">$A: ${astA.latex}$</th>`;
    html += `<th class="final-col">$B: ${astB.latex}$</th>`;
    html += `<th>$A \\leftrightarrow B$</th>`;
    html += '</tr></thead><tbody>';

    rows.forEach((env, idx) => {
      const a = valsA[idx];
      const b = valsB[idx];
      const same = a === b;
      html += `<tr class="${same ? '' : 'row-diff'}">`;
      html += `<td style="color:var(--subtle); font-size:0.84rem;">${idx + 1}</td>`;
      vars.forEach(v => {
        html += `<td><span class="tv-pill ${env[v] ? 'tv-T' : 'tv-F'}">${env[v] ? 'T' : 'F'}</span></td>`;
      });
      html += `<td><span class="tv-pill ${a ? 'tv-T' : 'tv-F'}">${a ? 'T' : 'F'}</span></td>`;
      html += `<td><span class="tv-pill ${b ? 'tv-T' : 'tv-F'}">${b ? 'T' : 'F'}</span></td>`;
      html += `<td><span class="tv-pill ${same ? 'tv-special-match' : 'tv-special-tf'}">${same ? 'T (ตรงกัน)' : 'F (ต่างกัน)'}</span></td>`;
      html += '</tr>';
    });
    html += '</tbody></table>';
    tableContainer.innerHTML = html;

    renderMath(document.getElementById('studio-equiv-lab'));
  }

  /* =====================================================================
     5. STUDIO 1.3: QUANTIFIER LAB
     ===================================================================== */
  const UNIVERSES = lessonExamples.UNIVERSES();

  const PREDICATES = [
    {
      id: 'x2ge0',
      label: '$x^2 \\ge 0$',
      latex: 'x^2 \\ge 0',
      negLatex: 'x^2 < 0',
      thai: '$x^2$ มากกว่าหรือเท่ากับ $0$',
      test: x => x * x >= 0,
      subText: x => `(${x})^2 = ${+(x * x).toFixed(2)} \\ge 0`,
      infiniteEval: {
        N: { forall: true, exists: true, witness: 1, reason: 'จำนวนนับทุกตัวยกกำลังสองมีค่ามากกว่า 0 เสมอ' },
        Z: { forall: true, exists: true, witness: 0, reason: 'จำนวนเต็มทุกตัวยกกำลังสองมีค่า $\\ge 0$ เสมอ' },
        R: { forall: true, exists: true, witness: 0, reason: 'สมบัติจำนวนจริง: $x^2 \\ge 0$ สำหรับทุก $x \\in \\mathbb{R}$' }
      }
    },
    {
      id: 'x2gt0',
      label: '$x^2 > 0$',
      latex: 'x^2 > 0',
      negLatex: 'x^2 \\le 0',
      thai: '$x^2$ มากกว่า $0$',
      test: x => x * x > 0,
      subText: x => `(${x})^2 = ${+(x * x).toFixed(2)} > 0`,
      infiniteEval: {
        N: { forall: true, exists: true, witness: 1, reason: 'ใน $\\mathbb{N}$ ไม่มี $0$ ดังนั้น $x^2 > 0$ เป็นจริงทุกตัว' },
        Z: { forall: false, exists: true, counter: 0, witness: 1, reason: 'พบตัวอย่างค้าน $x = 0 \\in \\mathbb{Z}$ เพราะ $0^2 = 0 \\not> 0$' },
        R: { forall: false, exists: true, counter: 0, witness: 1, reason: 'พบตัวอย่างค้าน $x = 0 \\in \\mathbb{R}$ เพราะ $0^2 = 0 \\not> 0$' }
      }
    },
    {
      id: 'xplus1eq0',
      label: '$x + 1 = 0$',
      latex: 'x + 1 = 0',
      negLatex: 'x + 1 \\neq 0',
      thai: '$x + 1$ เท่ากับ $0$',
      test: x => x + 1 === 0,
      subText: x => `${x} + 1 = ${+(x + 1).toFixed(2)} = 0`,
      infiniteEval: {
        N: { forall: false, exists: false, counter: 1, reason: 'คำตอบเดียวคือ $x = -1$ ซึ่งไม่อยู่ใน $\\mathbb{N}$ จึงเป็นเท็จทั้ง $\\forall$ และ $\\exists$' },
        Z: { forall: false, exists: true, counter: 0, witness: -1, reason: 'มีพยานยืนยันคือ $x = -1 \\in \\mathbb{Z}$ แต่ไม่จริงทุกตัว (เช่น $x = 0$)' },
        R: { forall: false, exists: true, counter: 0, witness: -1, reason: 'มีพยานยืนยันคือ $x = -1 \\in \\mathbb{R}$ แต่ไม่จริงทุกตัว (เช่น $x = 0$)' }
      }
    },
    {
      id: 'x2eqx',
      label: '$x^2 = x$',
      latex: 'x^2 = x',
      negLatex: 'x^2 \\neq x',
      thai: '$x^2$ เท่ากับ $x$',
      test: x => x * x === x,
      subText: x => `(${x})^2 = ${+(x * x).toFixed(2)} \\stackrel{?}{=} ${x}`,
      infiniteEval: {
        N: { forall: false, exists: true, counter: 2, witness: 1, reason: 'เป็นจริงเมื่อ $x = 1$ (พยาน) แต่เท็จเมื่อ $x = 2$ (ตัวอย่างค้าน)' },
        Z: { forall: false, exists: true, counter: 2, witness: 0, reason: 'เป็นจริงเมื่อ $x \\in \\{0, 1\\}$ แต่เท็จเมื่อ $x = 2$' },
        R: { forall: false, exists: true, counter: 2, witness: 1, reason: 'เป็นจริงเฉพาะ $x = 0$ หรือ $x = 1$ เท่านั้น' }
      }
    },
    {
      id: '2xgtx',
      label: '$2x > x$',
      latex: '2x > x',
      negLatex: '2x \\le x',
      thai: '$2x$ มากกว่า $x$',
      test: x => 2 * x > x,
      subText: x => `2(${x}) = ${+(2 * x).toFixed(2)} > ${x}`,
      infiniteEval: {
        N: { forall: true, exists: true, witness: 1, reason: 'อสมการ $2x > x \\Leftrightarrow x > 0$ ซึ่งเป็นจริงสำหรับจำนวนนับทุกตัว' },
        Z: { forall: false, exists: true, counter: 0, witness: 1, reason: 'เมื่อ $x = 0$ จะได้ $0 > 0$ (เท็จ) หรือจำนวนเต็มลบก็เป็นเท็จ' },
        R: { forall: false, exists: true, counter: 0, witness: 1, reason: 'เป็นจริงเฉพาะ $x > 0$ จึงไม่จริงเมื่อ $x \\le 0$' }
      }
    },
    {
      id: 'x2plus1eq0',
      label: '$x^2 + 1 = 0$',
      latex: 'x^2 + 1 = 0',
      negLatex: 'x^2 + 1 \\neq 0',
      thai: '$x^2 + 1$ เท่ากับ $0$',
      test: x => x * x + 1 === 0,
      subText: x => `(${x})^2 + 1 = ${+(x * x + 1).toFixed(2)} = 0`,
      infiniteEval: {
        N: { forall: false, exists: false, counter: 1, reason: 'ไม่มีจำนวนจริงใดที่ $x^2 = -1$ จึงเป็นเท็จทุกตัว' },
        Z: { forall: false, exists: false, counter: 0, reason: 'ไม่มีจำนวนเต็มใดที่ $x^2 = -1$ จึงเป็นเท็จทุกตัว' },
        R: { forall: false, exists: false, counter: 0, reason: 'สำหรับทุก $x \\in \\mathbb{R}$ จะได้ $x^2 + 1 \\ge 1 > 0$ จึงไม่มีพยานยืนยัน' }
      }
    }
  ];

  const quantState = {
    q: 'forall',
    uId: 'u1',
    pId: 'x2gt0'
  };

  function initQuantLab() {
    const uGroup = document.getElementById('quant-universe-group');
    uGroup.innerHTML = UNIVERSES.map(u =>
      `<button class="chip-btn ${u.id === quantState.uId ? 'active' : ''}" data-u="${u.id}">${u.label}</button>`
    ).join('');
    uGroup.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        uGroup.querySelectorAll('.chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        quantState.uId = btn.dataset.u;
        updateQuantLab();
      });
    });

    const pGroup = document.getElementById('quant-pred-group');
    pGroup.innerHTML = PREDICATES.map(p =>
      `<button class="chip-btn ${p.id === quantState.pId ? 'active' : ''}" data-p="${p.id}">${p.label}</button>`
    ).join('');
    pGroup.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        pGroup.querySelectorAll('.chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        quantState.pId = btn.dataset.p;
        updateQuantLab();
      });
    });

    const qGroup = document.getElementById('quant-type-group');
    qGroup.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        qGroup.querySelectorAll('.chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        quantState.q = btn.dataset.q;
        updateQuantLab();
      });
    });

    updateQuantLab();
  }

  function updateQuantLab() {
    const u = UNIVERSES.find(item => item.id === quantState.uId);
    const p = PREDICATES.find(item => item.id === quantState.pId);
    const isForall = quantState.q === 'forall';

    const qSym = isForall ? '\\forall' : '\\exists';
    const negQSym = isForall ? '\\exists' : '\\forall';

    document.getElementById('quant-expr-display').innerHTML = `$${qSym} x\\,[${p.latex}],\\quad \\mathcal{U} = ${u.latex}$`;
    document.getElementById('quant-reading-thai').innerHTML =
      `อ่านว่า: "${isForall ? 'สำหรับ $x$ ทุกตัว' : 'สำหรับ $x$ บางตัว'} ในเอกภพสัมพัทธ์ $\\mathcal{U}$ จะได้ว่า ${p.thai}"`;

    let isTrue, witness = null, counter = null, reasonText = '';
    const listToRender = u.finite ? u.elements : u.sample;

    if (u.finite) {
      const results = u.elements.map(x => ({ x, ok: p.test(x) }));
      const firstTrue = results.find(r => r.ok);
      const firstFalse = results.find(r => !r.ok);
      witness = firstTrue ? firstTrue.x : null;
      counter = firstFalse ? firstFalse.x : null;

      if (isForall) {
        isTrue = !firstFalse;
        reasonText = isTrue
          ? `สมาชิกทุกตัวใน $\\mathcal{U}$ ทำให้ $P(x)$ เป็นจริงทั้งหมด (${u.elements.length}/${u.elements.length} ตัว)`
          : `พบ <strong>ตัวอย่างค้าน (Counterexample)</strong> คือ $x = ${counter}$ ที่ทำให้ $${p.subText(counter)}$ เป็นเท็จ!`;
      } else {
        isTrue = !!firstTrue;
        reasonText = isTrue
          ? `พบ <strong>พยานยืนยัน (Witness)</strong> คือ $x = ${witness}$ ที่ทำให้ $${p.subText(witness)}$ เป็นจริง!`
          : `ไม่พบสมาชิกใดใน $\\mathcal{U}$ ที่ทำให้ $P(x)$ เป็นจริงเลย (เท็จทั้ง ${u.elements.length} ตัว)`;
      }
    } else {
      const info = p.infiniteEval[u.id];
      isTrue = isForall ? info.forall : info.exists;
      witness = info.witness !== undefined ? info.witness : null;
      counter = info.counter !== undefined ? info.counter : null;
      reasonText = info.reason;
    }

    document.getElementById('quant-result-badge').innerHTML = isTrue
      ? '<span class="badge badge-emerald" style="font-size:1.05rem; padding:7px 16px;">จริง (True)</span>'
      : '<span class="badge badge-rose" style="font-size:1.05rem; padding:7px 16px;">เท็จ (False)</span>';

    const spotlightEl = document.getElementById('quant-spotlight');
    const spotClass = isTrue ? 'witness' : 'counterexample';
    const spotTitle = isForall
      ? (isTrue ? 'ยืนยันครบทุกสมาชิก (No Counterexample)' : `ตัวอย่างค้าน (Counterexample): $x = ${counter}$`)
      : (isTrue ? `พยานยืนยัน (Witness): $x = ${witness}$` : 'ไม่พบพยานยืนยัน (No Witness)');

    spotlightEl.innerHTML = `
      <div class="spotlight-box ${spotClass}">
        <div style="font-size:1.3rem;">${isTrue ? '✓' : '✕'}</div>
        <div>
          <div style="font-weight:700; margin-bottom:2px;">${spotTitle}</div>
          <div style="font-size:0.92rem;">${reasonText}</div>
        </div>
      </div>
    `;

    document.getElementById('quant-negation-box').innerHTML = `
      <strong>นิเสธของข้อความนี้:</strong><br />
      $\\sim(${qSym} x\\,[${p.latex}]) \\equiv ${negQSym} x\\,[${p.negLatex}]$<br />
      <span style="font-size:0.86rem; color:var(--muted);">ค่าความจริงของนิเสธจะเป็น <strong>${isTrue ? 'เท็จ (F)' : 'จริง (T)'}</strong> (ตรงข้ามเสมอ)</span>
    `;

    document.getElementById('quant-members-title').textContent = u.finite
      ? `ผลการทดสอบสมาชิกทุกตัวในเอกภพสัมพัทธ์ (${u.elements.length} ตัว)`
      : 'ตัวอย่างการทดสอบสมาชิกในเซตอนันต์ (Sample Test)';

    const grid = document.getElementById('quant-member-grid');
    grid.innerHTML = listToRender.map(x => {
      const ok = p.test(x);
      const isKey = (isForall && !isTrue && x === counter) || (!isForall && isTrue && x === witness);
      return `
        <div class="member-card ${ok ? 'is-true' : 'is-false'} ${isKey ? 'is-spotlight' : ''}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong>$x = ${x}$</strong>
            <span class="tv-pill ${ok ? 'tv-T' : 'tv-F'}">${ok ? 'T' : 'F'}</span>
          </div>
          <div style="font-size:0.9rem;">$${p.subText(x)}$</div>
          ${isKey ? `<div style="margin-top:6px;"><span class="badge ${ok ? 'badge-emerald' : 'badge-rose'}">${ok ? 'Witness' : 'Counterexample'}</span></div>` : ''}
        </div>
      `;
    }).join('');

    renderMath(document.getElementById('studio-quant-lab'));
  }

  /* =====================================================================
     6. MODE 2: CLASSROOM QUIZ & ARGUMENT VALIDITY TRAINER
     ===================================================================== */
  const QUIZ_BANK = lessonExamples.QUIZ_BANK();

  const quizState = {
    cat: 'all',
    filtered: [...QUIZ_BANK],
    index: 0,
    revealedSteps: 0,
    answered: false,
    score: 0,
    shuffledChoices: []
  };

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function filterQuiz(cat) {
    quizState.cat = cat;
    quizState.filtered = cat === 'all' ? [...QUIZ_BANK] : QUIZ_BANK.filter(q => q.cat === cat);
    quizState.index = 0;
    loadQuizQuestion();
  }

  function loadQuizQuestion() {
    const q = quizState.filtered[quizState.index];
    if (!q) return;
    quizState.revealedSteps = 0;
    quizState.answered = false;
    quizState.shuffledChoices = shuffleArray(q.choices);

    document.getElementById('quiz-counter-badge').textContent = `ข้อที่ ${quizState.index + 1} / ${quizState.filtered.length}`;
    document.getElementById('quiz-topic-badge').textContent = q.topic;
    document.getElementById('quiz-question-content').innerHTML = q.questionHtml;

    const choicesEl = document.getElementById('quiz-choices-container');
    choicesEl.innerHTML = quizState.shuffledChoices.map((c, idx) =>
      `<button class="choice-btn" data-cidx="${idx}">${String.fromCharCode(65 + idx)}. ${c.text}</button>`
    ).join('');

    choicesEl.querySelectorAll('.choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cIdx = parseInt(btn.dataset.cidx, 10);
        const chosen = quizState.shuffledChoices[cIdx];
        if (!quizState.answered) {
          quizState.answered = true;
          if (chosen.correct) {
            quizState.score++;
            document.getElementById('quiz-score-badge').textContent = `ตอบถูก: ${quizState.score}`;
            btn.classList.add('selected-correct');
            showToast('ถูกต้อง! เยี่ยมมาก');
          } else {
            btn.classList.add('selected-wrong');
            // highlight correct choice
            choicesEl.querySelectorAll('.choice-btn').forEach((b, i) => {
              if (quizState.shuffledChoices[i].correct) b.classList.add('selected-correct');
            });
            showToast('ยังไม่ถูก ลองดูเฉลยทีละขั้นด้านล่าง');
          }
        }
      });
    });

    renderQuizSteps();
    renderMath(document.getElementById('mode-quiz'));
  }

  function renderQuizSteps() {
    const q = quizState.filtered[quizState.index];
    const container = document.getElementById('quiz-reveal-steps');
    const stepBtn = document.getElementById('quiz-reveal-step-btn');

    if (quizState.revealedSteps === 0) {
      container.innerHTML = '<div style="font-size:0.9rem; color:var(--subtle); text-align:center; padding:8px 0;">กดปุ่ม <strong>"เฉลยทีละขั้น"</strong> หรือกด <kbd>Space</kbd> เพื่อแสดงวิธีคิดทีละขั้นตอน</div>';
      stepBtn.textContent = `เฉลยขั้นที่ 1 / ${q.steps.length} (Space)`;
      return;
    }

    let html = '';
    for (let i = 0; i < quizState.revealedSteps; i++) {
      const isFinal = i === q.steps.length - 1;
      html += `
        <div class="reveal-step-card ${isFinal ? 'final-answer' : ''}">
          <span class="badge ${isFinal ? 'badge-emerald' : 'badge-primary'}" style="margin-right:8px;">
            ${isFinal ? 'คำตอบสรุป' : `ขั้นที่ ${i + 1}`}
          </span>
          <span>${q.steps[i]}</span>
        </div>
      `;
    }
    container.innerHTML = html;

    if (quizState.revealedSteps >= q.steps.length) {
      stepBtn.textContent = 'ซ่อนเฉลยทั้งหมด (Space)';
    } else {
      stepBtn.textContent = `เฉลยขั้นที่ ${quizState.revealedSteps + 1} / ${q.steps.length} (Space)`;
    }
    renderMath(container);
  }

  function revealNextOrToggle() {
    const q = quizState.filtered[quizState.index];
    if (!q) return;
    if (quizState.revealedSteps < q.steps.length) {
      quizState.revealedSteps++;
    } else {
      quizState.revealedSteps = 0;
    }
    renderQuizSteps();
  }

  function pickRandomQuiz() {
    if (quizState.filtered.length <= 1) {
      loadQuizQuestion();
      return;
    }
    let nextIdx = quizState.index;
    while (nextIdx === quizState.index) {
      nextIdx = Math.floor(Math.random() * quizState.filtered.length);
    }
    quizState.index = nextIdx;
    loadQuizQuestion();
    showToast('สุ่มโจทย์ข้อใหม่แล้ว');
  }

  /* =====================================================================
     7. WHITEBOARD PEN OVERLAY (TOUCH-ACTION: NONE)
     ===================================================================== */
  const pen = {
    active: false,
    drawing: false,
    color: '#E11D48',
    sizeIdx: 1,
    sizes: [
      { label: 'เส้น: เล็ก', width: 2.5 },
      { label: 'เส้น: กลาง', width: 4.5 },
      { label: 'เส้น: ใหญ่', width: 8 }
    ],
    strokes: [],
    currentStroke: null
  };

  function setupPen() {
    const canvas = document.getElementById('draw-canvas');
    const ctx = canvas.getContext('2d');
    const dock = document.getElementById('pen-dock');
    const btnPen = document.getElementById('btn-pen');

    function resizeCanvas() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redrawStrokes();
    }

    function redrawStrokes() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const st of pen.strokes) {
        if (st.points.length < 2) continue;
        ctx.strokeStyle = st.color;
        ctx.lineWidth = st.width;
        ctx.beginPath();
        ctx.moveTo(st.points[0].x, st.points[0].y);
        for (let i = 1; i < st.points.length; i++) {
          ctx.lineTo(st.points[i].x, st.points[i].y);
        }
        ctx.stroke();
      }
    }

    function setPenActive(on) {
      pen.active = on;
      canvas.classList.toggle('active', on);
      dock.classList.toggle('visible', on);
      btnPen.classList.toggle('active', on);
    }

    btnPen.addEventListener('click', () => setPenActive(!pen.active));
    document.getElementById('pen-close-btn').addEventListener('click', () => setPenActive(false));

    dock.querySelectorAll('.pen-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        dock.querySelectorAll('.pen-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        pen.color = sw.dataset.color;
      });
    });

    document.getElementById('pen-size-btn').addEventListener('click', (e) => {
      pen.sizeIdx = (pen.sizeIdx + 1) % pen.sizes.length;
      e.currentTarget.textContent = pen.sizes[pen.sizeIdx].label;
    });

    document.getElementById('pen-undo-btn').addEventListener('click', () => {
      pen.strokes.pop();
      redrawStrokes();
    });

    document.getElementById('pen-clear-btn').addEventListener('click', () => {
      pen.strokes = [];
      redrawStrokes();
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (!pen.active) return;
      canvas.setPointerCapture(e.pointerId);
      pen.drawing = true;
      pen.currentStroke = {
        color: pen.color,
        width: pen.sizes[pen.sizeIdx].width,
        points: [{ x: e.clientX, y: e.clientY }]
      };
      pen.strokes.push(pen.currentStroke);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!pen.drawing || !pen.currentStroke) return;
      const pts = pen.currentStroke.points;
      const prev = pts[pts.length - 1];
      const curr = { x: e.clientX, y: e.clientY };
      pts.push(curr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pen.currentStroke.color;
      ctx.lineWidth = pen.currentStroke.width;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    });

    function endStroke() {
      pen.drawing = false;
      pen.currentStroke = null;
    }
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
  }

  /* =====================================================================
     8. NAVIGATION, TOOLBAR, & EVENT BINDINGS
     ===================================================================== */
  let currentMode = 'explore';

  function switchMode(mode) {
    currentMode = mode;
    document.querySelectorAll('.mode-tab').forEach(t => {
      const isAct = t.dataset.mode === mode;
      t.classList.toggle('active', isAct);
      t.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    document.querySelectorAll('.mode-panel').forEach(p => {
      p.classList.toggle('active', p.id === `mode-${mode}`);
    });
    renderMath(document.getElementById(`mode-${mode}`));
  }

  function switchStudio(studioId) {
    document.querySelectorAll('.sub-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.studio === studioId);
    });
    document.querySelectorAll('.studio-section').forEach(s => {
      s.classList.toggle('active', s.id === `studio-${studioId}`);
    });
    renderMath(document.getElementById(`studio-${studioId}`));
  }

  function initToolbar() {
    // Theme (Light default)
    const savedTheme = safeGetStorage('kru-do-math:theme', 'light');
    const btnTheme = document.getElementById('btn-theme');
    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      btnTheme.textContent = theme === 'dark' ? '☀ สว่าง' : '☾ มืด';
      safeSetStorage('kru-do-math:theme', theme);
    }
    applyTheme(savedTheme);
    btnTheme.addEventListener('click', () => {
      const curr = document.documentElement.getAttribute('data-theme');
      applyTheme(curr === 'dark' ? 'light' : 'dark');
    });

    // Font Scale (A+)
    const scales = [1, 1.14, 1.28];
    let scaleIdx = parseInt(safeGetStorage('krudo_logic_font_idx', '0'), 10);
    if (isNaN(scaleIdx) || scaleIdx < 0 || scaleIdx >= scales.length) scaleIdx = 0;
    const btnFont = document.getElementById('btn-font');
    function applyScale(idx) {
      scaleIdx = idx;
      document.documentElement.style.setProperty('--font-scale', scales[idx]);
      btnFont.textContent = idx === 0 ? 'A+' : (idx === 1 ? 'A++' : 'A ↺');
      btnFont.classList.toggle('accent-active', idx > 0);
      safeSetStorage('krudo_logic_font_idx', String(idx));
    }
    applyScale(scaleIdx);
    btnFont.addEventListener('click', () => {
      applyScale((scaleIdx + 1) % scales.length);
    });

    // Fullscreen
    const btnFs = document.getElementById('btn-fullscreen');
    btnFs.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    });
    document.addEventListener('fullscreenchange', () => {
      btnFs.textContent = document.fullscreenElement ? '✕ ออกเต็มจอ' : '⛶ เต็มจอ';
    });
  }

  function bindEvents() {
    // Mode tabs
    document.querySelectorAll('.mode-tab').forEach(tab => {
      tab.addEventListener('click', () => switchMode(tab.dataset.mode));
    });

    // Studio sub-tabs
    document.querySelectorAll('.sub-pill').forEach(pill => {
      pill.addEventListener('click', () => switchStudio(pill.dataset.studio));
    });

    // Truth Table Lab controls
    const ttInput = document.getElementById('tt-input');
    ttInput.addEventListener('input', () => {
      ttState.selectedRow = 0;
      updateTruthLab();
    });

    document.getElementById('vars-2-btn').addEventListener('click', () => {
      ttState.forcedVars = 2;
      document.getElementById('vars-2-btn').classList.add('active');
      document.getElementById('vars-3-btn').classList.remove('active');
      if (ttInput.value.toLowerCase().includes('r')) {
        ttInput.value = 'p → q';
      }
      ttState.selectedRow = 0;
      updateTruthLab();
    });

    document.getElementById('vars-3-btn').addEventListener('click', () => {
      ttState.forcedVars = 3;
      document.getElementById('vars-3-btn').classList.add('active');
      document.getElementById('vars-2-btn').classList.remove('active');
      ttState.selectedRow = 0;
      updateTruthLab();
    });

    document.getElementById('tt-keypad').querySelectorAll('.key-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.action === 'clear') {
          ttInput.value = '';
        } else if (btn.dataset.action === 'backspace') {
          ttInput.value = ttInput.value.trimEnd().slice(0, -1).trimEnd();
        } else if (btn.dataset.insert) {
          ttInput.value += btn.dataset.insert;
        }
        ttInput.focus();
        updateTruthLab();
      });
    });

    function bindPresetGroup(groupId) {
      document.getElementById(groupId).querySelectorAll('.chip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#tt-basic-connectives .chip-btn, #tt-presets .chip-btn')
            .forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          ttInput.value = btn.dataset.expr;
          ttState.forcedVars = btn.dataset.expr.includes('r') ? 3 : 2;
          document.getElementById('vars-2-btn').classList.toggle('active', ttState.forcedVars === 2);
          document.getElementById('vars-3-btn').classList.toggle('active', ttState.forcedVars === 3);
          ttState.selectedRow = btn.dataset.expr === 'p → q' ? 1 : 0;
          updateTruthLab();
        });
      });
    }
    bindPresetGroup('tt-basic-connectives');
    bindPresetGroup('tt-presets');

    // Equivalence Comparator controls
    document.getElementById('eq-compare-btn').addEventListener('click', updateEquivComparator);
    document.getElementById('eq-input-a').addEventListener('input', updateEquivComparator);
    document.getElementById('eq-input-b').addEventListener('input', updateEquivComparator);

    // Cheat Sheet "ทดลองเทียบ" shortcut buttons
    document.querySelectorAll('.mini-try-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('eq-input-a').value = btn.dataset.tryA;
        document.getElementById('eq-input-b').value = btn.dataset.tryB;
        switchMode('explore');
        switchStudio('equiv-lab');
        updateEquivComparator();
        showToast('เปิดในตัวเทียบสมมูลแล้ว');
      });
    });

    // Quiz controls
    document.getElementById('quiz-cat-filters').querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('quiz-cat-filters').querySelectorAll('.chip-btn')
          .forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        filterQuiz(btn.dataset.cat);
      });
    });

    document.getElementById('quiz-reveal-step-btn').addEventListener('click', revealNextOrToggle);
    document.getElementById('quiz-reveal-all-btn').addEventListener('click', () => {
      const q = quizState.filtered[quizState.index];
      if (q) {
        quizState.revealedSteps = q.steps.length;
        renderQuizSteps();
      }
    });
    document.getElementById('quiz-hide-btn').addEventListener('click', () => {
      quizState.revealedSteps = 0;
      renderQuizSteps();
    });
    document.getElementById('quiz-random-btn').addEventListener('click', pickRandomQuiz);
    document.getElementById('quiz-prev-btn').addEventListener('click', () => {
      quizState.index = (quizState.index - 1 + quizState.filtered.length) % quizState.filtered.length;
      loadQuizQuestion();
    });
    document.getElementById('quiz-next-btn').addEventListener('click', () => {
      quizState.index = (quizState.index + 1) % quizState.filtered.length;
      loadQuizQuestion();
    });

    // Global Classroom Keyboard Shortcuts (Mode 2: Space & R)
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      if (currentMode !== 'quiz') return;

      if (e.code === 'Space') {
        e.preventDefault();
        revealNextOrToggle();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        pickRandomQuiz();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        quizState.index = (quizState.index + 1) % quizState.filtered.length;
        loadQuizQuestion();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        quizState.index = (quizState.index - 1 + quizState.filtered.length) % quizState.filtered.length;
        loadQuizQuestion();
      }
    });
  }

  /* =====================================================================
     9. BOOTSTRAP
     ===================================================================== */
  function init() {
    initToolbar();
    setupPen();
    bindEvents();
    updateTruthLab();
    initEquivPresets();
    updateEquivComparator();
    initQuantLab();
    loadQuizQuestion();
    renderMath(document.body);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', () => renderMath(document.body));
})();

window.KruLessonLoaded = true;
