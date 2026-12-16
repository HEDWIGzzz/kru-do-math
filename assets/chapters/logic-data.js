// Each exercise receives fresh data when it resets.
const lessonExamples = {
  CONNECTIVE_TIPS: () => ({
    '~p': '<strong>นิเสธ ($\\sim p$):</strong> กลับค่าความจริงตรงข้ามเสมอ ($T \\mapsto F$ และ $F \\mapsto T$)',
    'p ∧ q': '<strong>ตัวเชื่อม "และ" ($\\wedge$):</strong> เป็น <strong>จริง (T)</strong> เพียงกรณีเดียวคือทั้งคู่เป็นจริง ($T \\wedge T \\equiv T$)',
    'p ∨ q': '<strong>ตัวเชื่อม "หรือ" ($\\vee$):</strong> เป็น <strong>เท็จ (F)</strong> เพียงกรณีเดียวคือทั้งคู่เป็นเท็จ ($F \\vee F \\equiv F$)',
    'p → q': '<strong>ตัวเชื่อม "ถ้า...แล้ว..." ($\\rightarrow$):</strong> เป็น <strong>เท็จ (F)</strong> เพียงกรณีเดียวคือหน้าจริง-หลังเท็จ ($T \\rightarrow F \\equiv F$)',
    'p ↔ q': '<strong>ตัวเชื่อม "ก็ต่อเมื่อ" ($\\leftrightarrow$):</strong> เป็น <strong>จริง (T)</strong> เมื่อค่าความจริงเหมือนกัน ($T \\leftrightarrow T$ และ $F \\leftrightarrow F$)'
  }),
  EQUIV_PRESETS: () => ([
    { label: 'ถ้า...แล้ว ($p \\rightarrow q \\equiv \\sim p \\vee q$)', a: 'p → q', b: '~p ∨ q' },
    { label: 'แย้งสลับที่ ($p \\rightarrow q \\equiv \\sim q \\rightarrow \\sim p$)', a: 'p → q', b: '~q → ~p' },
    { label: 'เดอมอร์แกน (และ)', a: '~(p ∧ q)', b: '~p ∨ ~q' },
    { label: 'เดอมอร์แกน (หรือ)', a: '~(p ∨ q)', b: '~p ∧ ~q' },
    { label: 'นิเสธถ้า...แล้ว', a: '~(p → q)', b: 'p ∧ ~q' },
    { label: 'บทกลับ (ไม่สมมูล!)', a: 'p → q', b: 'q → p' },
    { label: 'ก็ต่อเมื่อ', a: 'p ↔ q', b: '(p → q) ∧ (q → p)' },
    { label: 'สัจนิรันดร์ vs ขัดแย้ง', a: 'p ∨ ~p', b: 'p ∧ ~p' },
    { label: 'กฎการแจกแจง (3 ตัวแปร)', a: 'p ∧ (q ∨ r)', b: '(p ∧ q) ∨ (p ∧ r)' }
  ]),
  UNIVERSES: () => ([
    { id: 'u1', label: '$\\{-2, -1, 0, 1, 2\\}$', latex: '\\{-2, -1, 0, 1, 2\\}', finite: true, elements: [-2, -1, 0, 1, 2] },
    { id: 'u2', label: '$\\{0, 1, 2, 3, 4\\}$', latex: '\\{0, 1, 2, 3, 4\\}', finite: true, elements: [0, 1, 2, 3, 4] },
    { id: 'u3', label: '$\\{-3, -2, -1\\}$', latex: '\\{-3, -2, -1\\}', finite: true, elements: [-3, -2, -1] },
    { id: 'N', label: '$\\mathbb{N}$ (จำนวนนับ)', latex: '\\mathbb{N} = \\{1, 2, 3, \\dots\\}', finite: false, sample: [1, 2, 3, 4, 5] },
    { id: 'Z', label: '$\\mathbb{Z}$ (จำนวนเต็ม)', latex: '\\mathbb{Z}', finite: false, sample: [-2, -1, 0, 1, 2] },
    { id: 'R', label: '$\\mathbb{R}$ (จำนวนจริง)', latex: '\\mathbb{R}', finite: false, sample: [-2, -1, -0.5, 0, 0.5, 1, 2] }
  ]),
  QUIZ_BANK: () => ([
    // Category: truth (หาค่าความจริงประพจน์ย่อย)
    {
      id: 't1',
      cat: 'truth',
      topic: '(ก) หาค่าความจริงประพจน์ย่อย',
      questionHtml: 'กำหนดให้ $(p \\wedge q) \\rightarrow (r \\vee s)$ มีค่าความจริงเป็น <strong>เท็จ (F)</strong> จงหาค่าความจริงของ $p, q, r, s$ ตามลำดับ',
      choices: [
        { text: '$p=T,\\; q=T,\\; r=F,\\; s=F$', correct: true },
        { text: '$p=T,\\; q=F,\\; r=F,\\; s=F$', correct: false },
        { text: '$p=F,\\; q=F,\\; r=T,\\; s=T$', correct: false },
        { text: '$p=T,\\; q=T,\\; r=T,\\; s=F$', correct: false }
      ],
      steps: [
        'ตัวเชื่อมหลักคือ $\\rightarrow$ และมีค่าความจริงเป็น <strong>F</strong> ซึ่งเกิดได้กรณีเดียวคือ หน้าจริง-หลังเท็จ ($T \\rightarrow F$)',
        'จะได้หน้า $(p \\wedge q) \\equiv T$ ดังนั้น $p \\equiv T$ และ $q \\equiv T$ (เพราะ $\\wedge$ เป็นจริงเมื่อจริงทั้งคู่)',
        'จะได้หลัง $(r \\vee s) \\equiv F$ ดังนั้น $r \\equiv F$ และ $s \\equiv F$ (เพราะ $\\vee$ เป็นเท็จเมื่อเท็จทั้งคู่)',
        '<strong>สรุปคำตอบ:</strong> $p=T,\\; q=T,\\; r=F,\\; s=F$'
      ]
    },
    {
      id: 't2',
      cat: 'truth',
      topic: '(ก) หาค่าความจริงประพจน์ย่อย',
      questionHtml: 'กำหนดให้ $(p \\rightarrow q) \\vee (r \\wedge \\sim s)$ มีค่าความจริงเป็น <strong>เท็จ (F)</strong> และ $r$ มีค่าความจริงเป็น <strong>จริง (T)</strong> จงหาค่าความจริงของ $p, q, s$',
      choices: [
        { text: '$p=T,\\; q=F,\\; s=T$', correct: true },
        { text: '$p=T,\\; q=F,\\; s=F$', correct: false },
        { text: '$p=F,\\; q=T,\\; s=T$', correct: false },
        { text: '$p=T,\\; q=T,\\; s=F$', correct: false }
      ],
      steps: [
        'ตัวเชื่อมหลักคือ $\\vee$ เป็น <strong>F</strong> แสดงว่าทั้งสองข้างต้องเป็น <strong>F</strong> คือ $(p \\rightarrow q) \\equiv F$ และ $(r \\wedge \\sim s) \\equiv F$',
        'จาก $(p \\rightarrow q) \\equiv F$ จะได้ทันทีว่า $p \\equiv T$ และ $q \\equiv F$',
        'จาก $(r \\wedge \\sim s) \\equiv F$ และโจทย์ให้ $r \\equiv T$ แสดงว่า $\\sim s \\equiv F$ ดังนั้น $s \\equiv T$',
        '<strong>สรุปคำตอบ:</strong> $p=T,\\; q=F,\\; s=T$'
      ]
    },
    {
      id: 't3',
      cat: 'truth',
      topic: '(ก) หาค่าความจริงประพจน์ย่อย',
      questionHtml: 'กำหนดให้ $(\\sim p \\wedge q) \\rightarrow (r \\rightarrow s)$ เป็น <strong>เท็จ (F)</strong> จงหาค่าความจริงของประพจน์ $(p \\vee r) \\leftrightarrow (q \\wedge s)$',
      choices: [
        { text: 'เท็จ (F)', correct: true },
        { text: 'จริง (T)', correct: false }
      ],
      steps: [
        'เนื่องจาก $(\\sim p \\wedge q) \\rightarrow (r \\rightarrow s) \\equiv F$ จะได้ $\\sim p \\wedge q \\equiv T$ และ $r \\rightarrow s \\equiv F$',
        'จาก $\\sim p \\wedge q \\equiv T$ ได้ $p \\equiv F$ และ $q \\equiv T$ • จาก $r \\rightarrow s \\equiv F$ ได้ $r \\equiv T$ และ $s \\equiv F$',
        'แทนค่าลงใน $(p \\vee r) \\leftrightarrow (q \\wedge s)$ ได้ $(F \\vee T) \\leftrightarrow (T \\wedge F) \\equiv T \\leftrightarrow F$',
        '<strong>สรุปคำตอบ:</strong> $T \\leftrightarrow F$ มีค่าความจริงเป็น <strong>เท็จ (F)</strong>'
      ]
    },
    {
      id: 't4',
      cat: 'truth',
      topic: '(ก) หาค่าความจริงประพจน์ย่อย',
      questionHtml: 'ถ้า $(p \\wedge \\sim q) \\rightarrow r$ เป็น <strong>เท็จ (F)</strong> แล้ว ข้อใดมีค่าความจริงเป็น <strong>จริง (T)</strong>',
      choices: [
        { text: '$q \\rightarrow (p \\wedge r)$', correct: true },
        { text: '$p \\rightarrow (q \\vee r)$', correct: false },
        { text: '$\\sim p \\vee r$', correct: false },
        { text: '$p \\leftrightarrow q$', correct: false }
      ],
      steps: [
        'จาก $(p \\wedge \\sim q) \\rightarrow r \\equiv F$ จะได้ $p \\wedge \\sim q \\equiv T$ และ $r \\equiv F$',
        'ดังนั้น $p \\equiv T,\\; \\sim q \\equiv T \\Rightarrow q \\equiv F,\\; r \\equiv F$',
        'ตรวจตัวเลือก $q \\rightarrow (p \\wedge r)$: เนื่องจากตัวหน้า $q \\equiv F$ ดังนั้น $F \\rightarrow (T \\wedge F) \\equiv F \\rightarrow F \\equiv T$',
        '<strong>สรุปคำตอบ:</strong> $q \\rightarrow (p \\wedge r)$ มีค่าความจริงเป็น <strong>จริง (T)</strong>'
      ]
    },
    {
      id: 't5',
      cat: 'truth',
      topic: '(ก) หาค่าความจริงประพจน์ย่อย',
      questionHtml: 'กำหนดให้ $p \\rightarrow (q \\vee r)$ เป็น <strong>เท็จ (F)</strong> และ $q \\leftrightarrow s$ เป็น <strong>จริง (T)</strong> จงหาค่าความจริงของ $p, q, r, s$',
      choices: [
        { text: '$p=T,\\; q=F,\\; r=F,\\; s=F$', correct: true },
        { text: '$p=T,\\; q=F,\\; r=F,\\; s=T$', correct: false },
        { text: '$p=F,\\; q=F,\\; r=F,\\; s=F$', correct: false },
        { text: '$p=T,\\; q=T,\\; r=F,\\; s=T$', correct: false }
      ],
      steps: [
        'จาก $p \\rightarrow (q \\vee r) \\equiv F$ จะได้ $p \\equiv T$ และ $q \\vee r \\equiv F$',
        'จาก $q \\vee r \\equiv F$ จะได้ $q \\equiv F$ และ $r \\equiv F$',
        'จาก $q \\leftrightarrow s \\equiv T$ และ $q \\equiv F$ จะได้ $s$ ต้องเหมือน $q$ คือ $s \\equiv F$',
        '<strong>สรุปคำตอบ:</strong> $p=T,\\; q=F,\\; r=F,\\; s=F$'
      ]
    },
    {
      id: 't6',
      cat: 'truth',
      topic: '(ก) หาค่าความจริงประพจน์ย่อย',
      questionHtml: 'กำหนดให้ $\\sim(p \\rightarrow q) \\wedge (r \\leftrightarrow p)$ มีค่าความจริงเป็น <strong>จริง (T)</strong> จงหาค่าความจริงของ $p, q, r$',
      choices: [
        { text: '$p=T,\\; q=F,\\; r=T$', correct: true },
        { text: '$p=F,\\; q=T,\\; r=F$', correct: false },
        { text: '$p=T,\\; q=T,\\; r=T$', correct: false },
        { text: '$p=T,\\; q=F,\\; r=F$', correct: false }
      ],
      steps: [
        'ตัวเชื่อมหลักคือ $\\wedge$ เป็น <strong>T</strong> ดังนั้น $\\sim(p \\rightarrow q) \\equiv T$ และ $(r \\leftrightarrow p) \\equiv T$',
        'จาก $\\sim(p \\rightarrow q) \\equiv T$ แสดงว่า $(p \\rightarrow q) \\equiv F$ จึงได้ $p \\equiv T$ และ $q \\equiv F$',
        'จาก $(r \\leftrightarrow p) \\equiv T$ และ $p \\equiv T$ จึงได้ $r \\equiv T$',
        '<strong>สรุปคำตอบ:</strong> $p=T,\\; q=F,\\; r=T$'
      ]
    },

    // Category: argument (ตรวจสอบการอ้างเหตุผล)
    {
      id: 'a1',
      cat: 'argument',
      topic: '(ข) ตรวจสอบการอ้างเหตุผล — Modus Ponens',
      questionHtml: 'ตรวจสอบว่าการอ้างเหตุผลต่อไปนี้สมเหตุสมผลหรือไม่:<div class="premise-list"><div class="premise-row"><strong>เหตุ 1:</strong> $p \\rightarrow q$ (ถ้าฝนตก แล้วถนนเปียก)</div><div class="premise-row"><strong>เหตุ 2:</strong> $p$ (ฝนตก)</div><div class="premise-row premise-conclusion"><strong>ผลสรุป:</strong> $\\therefore\\; q$ (ถนนเปียก)</div></div>',
      choices: [
        { text: 'สมเหตุสมผล (Valid — Modus Ponens)', correct: true },
        { text: 'ไม่สมเหตุสมผล (Invalid / Fallacy)', correct: false }
      ],
      steps: [
        'ใช้วิธีหาข้อขัดแย้ง: สมมติให้ <strong>เหตุทุกข้อเป็น T</strong> และ <strong>ผลสรุปเป็น F</strong>',
        'จะได้ $q \\equiv F$ (จากผล) และ $p \\equiv T$ (จากเหตุ 2)',
        'แทนลงในเหตุ 1 ($p \\rightarrow q$): จะได้ $T \\rightarrow F \\equiv F$ ซึ่ง <strong>ขัดแย้ง</strong> กับที่สมมติว่าเหตุ 1 เป็น T!',
        '<strong>สรุปคำตอบ:</strong> เกิดข้อขัดแย้ง ดังนั้นการอ้างเหตุผลนี้ <strong>สมเหตุสมผล (Modus Ponens)</strong>'
      ]
    },
    {
      id: 'a2',
      cat: 'argument',
      topic: '(ข) ตรวจสอบการอ้างเหตุผล — Modus Tollens',
      questionHtml: 'ตรวจสอบว่าการอ้างเหตุผลต่อไปนี้สมเหตุสมผลหรือไม่:<div class="premise-list"><div class="premise-row"><strong>เหตุ 1:</strong> $p \\rightarrow q$ (ถ้าส่งงานครบ แล้วผ่านเกณฑ์)</div><div class="premise-row"><strong>เหตุ 2:</strong> $\\sim q$ (ไม่ผ่านเกณฑ์)</div><div class="premise-row premise-conclusion"><strong>ผลสรุป:</strong> $\\therefore\\; \\sim p$ (ส่งงานไม่ครบ)</div></div>',
      choices: [
        { text: 'สมเหตุสมผล (Valid — Modus Tollens)', correct: true },
        { text: 'ไม่สมเหตุสมผล (Invalid / Fallacy)', correct: false }
      ],
      steps: [
        'สมมติให้เหตุทุกข้อเป็น <strong>T</strong> และผลสรุป $\\sim p$ เป็น <strong>F</strong>',
        'จากผล $\\sim p \\equiv F$ ได้ $p \\equiv T$ • จากเหตุ 2 $\\sim q \\equiv T$ ได้ $q \\equiv F$',
        'แทนลงในเหตุ 1 ($p \\rightarrow q$): ได้ $T \\rightarrow F \\equiv F$ ซึ่ง <strong>ขัดแย้ง</strong> กับเหตุ 1 ที่ต้องเป็น T',
        '<strong>สรุปคำตอบ:</strong> เกิดข้อขัดแย้ง ดังนั้น <strong>สมเหตุสมผล (Modus Tollens)</strong>'
      ]
    },
    {
      id: 'a3',
      cat: 'argument',
      topic: '(ข) ตรวจสอบการอ้างเหตุผล — Fallacy (ระวังหลง!)',
      questionHtml: 'ตรวจสอบว่าการอ้างเหตุผลต่อไปนี้สมเหตุสมผลหรือไม่:<div class="premise-list"><div class="premise-row"><strong>เหตุ 1:</strong> $p \\rightarrow q$ (ถ้าฝนตก แล้วถนนเปียก)</div><div class="premise-row"><strong>เหตุ 2:</strong> $q$ (ถนนเปียก)</div><div class="premise-row premise-conclusion"><strong>ผลสรุป:</strong> $\\therefore\\; p$ (ฝนตก)</div></div>',
      choices: [
        { text: 'ไม่สมเหตุสมผล (Invalid — Affirming the Consequent)', correct: true },
        { text: 'สมเหตุสมผล (Valid)', correct: false }
      ],
      steps: [
        'สมมติให้เหตุทุกข้อเป็น <strong>T</strong> และผลสรุป $p$ เป็น <strong>F</strong>',
        'จะได้ $p \\equiv F$ (จากผล) และ $q \\equiv T$ (จากเหตุ 2)',
        'ตรวจเหตุ 1 ($p \\rightarrow q$): แทนค่าได้ $F \\rightarrow T \\equiv T$ (สอดคล้องทั้งหมด ไม่เกิดข้อขัดแย้ง! เช่น รถรดน้ำต้นไม้อาจทำถนนเปียก)',
        '<strong>สรุปคำตอบ:</strong> หาชุดค่าความจริงที่ทำให้เหตุเป็น T แต่ผลเป็น F ได้ ดังนั้น <strong>ไม่สมเหตุสมผล</strong>'
      ]
    },
    {
      id: 'a4',
      cat: 'argument',
      topic: '(ข) ตรวจสอบการอ้างเหตุผล — กฎลูกโซ่ (Hypothetical Syllogism)',
      questionHtml: 'ตรวจสอบว่าการอ้างเหตุผลต่อไปนี้สมเหตุสมผลหรือไม่:<div class="premise-list"><div class="premise-row"><strong>เหตุ 1:</strong> $p \\rightarrow q$</div><div class="premise-row"><strong>เหตุ 2:</strong> $q \\rightarrow r$</div><div class="premise-row premise-conclusion"><strong>ผลสรุป:</strong> $\\therefore\\; p \\rightarrow r$</div></div>',
      choices: [
        { text: 'สมเหตุสมผล (Valid — Hypothetical Syllogism)', correct: true },
        { text: 'ไม่สมเหตุสมผล (Invalid / Fallacy)', correct: false }
      ],
      steps: [
        'สมมติให้ผลสรุป $p \\rightarrow r \\equiv F$ จะได้ $p \\equiv T$ และ $r \\equiv F$',
        'จากเหตุ 1 ($p \\rightarrow q \\equiv T$) เมื่อ $p \\equiv T$ บังคับให้ $q$ ต้องเป็น <strong>T</strong>',
        'แทน $q \\equiv T$ และ $r \\equiv F$ ลงในเหตุ 2 ($q \\rightarrow r$): ได้ $T \\rightarrow F \\equiv F$ <strong>ขัดแย้ง!</strong>',
        '<strong>สรุปคำตอบ:</strong> เกิดข้อขัดแย้ง ดังนั้น <strong>สมเหตุสมผล (กฎลูกโซ่)</strong>'
      ]
    },
    {
      id: 'a5',
      cat: 'argument',
      topic: '(ข) ตรวจสอบการอ้างเหตุผล — Fallacy (Denying the Antecedent)',
      questionHtml: 'ตรวจสอบว่าการอ้างเหตุผลต่อไปนี้สมเหตุสมผลหรือไม่:<div class="premise-list"><div class="premise-row"><strong>เหตุ 1:</strong> $p \\rightarrow q$</div><div class="premise-row"><strong>เหตุ 2:</strong> $\\sim p$</div><div class="premise-row premise-conclusion"><strong>ผลสรุป:</strong> $\\therefore\\; \\sim q$</div></div>',
      choices: [
        { text: 'ไม่สมเหตุสมผล (Invalid — Denying the Antecedent)', correct: true },
        { text: 'สมเหตุสมผล (Valid)', correct: false }
      ],
      steps: [
        'สมมติให้เหตุทุกข้อเป็น <strong>T</strong> และผลสรุป $\\sim q \\equiv F$ จะได้ $q \\equiv T$',
        'จากเหตุ 2 ($\\sim p \\equiv T$) จะได้ $p \\equiv F$',
        'ตรวจเหตุ 1 ($p \\rightarrow q$): ได้ $F \\rightarrow T \\equiv T$ ไม่เกิดข้อขัดแย้ง!',
        '<strong>สรุปคำตอบ:</strong> กรณี $p=F, q=T$ ทำให้เหตุเป็นจริงทั้งหมดแต่ผลเป็นเท็จ จึง <strong>ไม่สมเหตุสมผล</strong>'
      ]
    },
    {
      id: 'a6',
      cat: 'argument',
      topic: '(ข) ตรวจสอบการอ้างเหตุผล — แบบหลายเหตุ (แนวข้อสอบ สสวท.)',
      questionHtml: 'ตรวจสอบว่าการอ้างเหตุผลต่อไปนี้สมเหตุสมผลหรือไม่:<div class="premise-list"><div class="premise-row"><strong>เหตุ 1:</strong> $p \\vee q$</div><div class="premise-row"><strong>เหตุ 2:</strong> $q \\rightarrow r$</div><div class="premise-row"><strong>เหตุ 3:</strong> $\\sim r$</div><div class="premise-row premise-conclusion"><strong>ผลสรุป:</strong> $\\therefore\\; p$</div></div>',
      choices: [
        { text: 'สมเหตุสมผล (Valid)', correct: true },
        { text: 'ไม่สมเหตุสมผล (Invalid)', correct: false }
      ],
      steps: [
        'สมมติเหตุทุกข้อเป็น <strong>T</strong> และผลสรุป $p \\equiv F$',
        'จากเหตุ 3 ($\\sim r \\equiv T$) ได้ $r \\equiv F$ • แทนในเหตุ 2 ($q \\rightarrow F \\equiv T$) บังคับให้ $q \\equiv F$',
        'แทน $p \\equiv F$ และ $q \\equiv F$ ลงในเหตุ 1 ($p \\vee q$): ได้ $F \\vee F \\equiv F$ <strong>ขัดแย้ง!</strong>',
        '<strong>สรุปคำตอบ:</strong> เกิดข้อขัดแย้ง ดังนั้นการอ้างเหตุผลนี้ <strong>สมเหตุสมผล</strong>'
      ]
    },

    // Category: quantifier (นิเสธตัวบ่งปริมาณ)
    {
      id: 'q1',
      cat: 'quantifier',
      topic: '(ค) นิเสธตัวบ่งปริมาณ',
      questionHtml: 'นิเสธของข้อความ $\\forall x\\,[x^2 > 0]$ ตรงกับข้อใด',
      choices: [
        { text: '$\\exists x\\,[x^2 \\le 0]$', correct: true },
        { text: '$\\exists x\\,[x^2 < 0]$', correct: false },
        { text: '$\\forall x\\,[x^2 \\le 0]$', correct: false },
        { text: '$\\exists x\\,[x^2 \\ge 0]$', correct: false }
      ],
      steps: [
        'ใช้กฎนิเสธตัวบ่งปริมาณ: $\\sim \\forall x\\,[P(x)] \\equiv \\exists x\\,[\\sim P(x)]$',
        'เปลี่ยนตัวบ่งปริมาณจาก $\\forall x$ เป็น $\\exists x$',
        'หานิเสธของอสมการ $x^2 > 0$ ซึ่งต้องรวมเครื่องหมายเท่ากับด้วยคือ $x^2 \\le 0$',
        '<strong>สรุปคำตอบ:</strong> $\\exists x\\,[x^2 \\le 0]$'
      ]
    },
    {
      id: 'q2',
      cat: 'quantifier',
      topic: '(ค) นิเสธตัวบ่งปริมาณ',
      questionHtml: 'นิเสธของข้อความ $\\exists x\\,[x + 2 = 5 \\;\\wedge\\; x > 0]$ ตรงกับข้อใด',
      choices: [
        { text: '$\\forall x\\,[x + 2 \\neq 5 \\;\\vee\\; x \\le 0]$', correct: true },
        { text: '$\\forall x\\,[x + 2 \\neq 5 \\;\\wedge\\; x \\le 0]$', correct: false },
        { text: '$\\exists x\\,[x + 2 \\neq 5 \\;\\vee\\; x \\le 0]$', correct: false },
        { text: '$\\forall x\\,[x + 2 \\neq 5 \\;\\vee\\; x < 0]$', correct: false }
      ],
      steps: [
        'เปลี่ยน $\\exists x$ เป็น $\\forall x$ แล้วกระจายนิเสธเข้าไปด้านใน: $\\forall x\\,[\\sim(x + 2 = 5 \\wedge x > 0)]$',
        'ใช้กฎเดอมอร์แกน $\\sim(A \\wedge B) \\equiv \\sim A \\vee \\sim B$ (เปลี่ยน $\\wedge$ เป็น $\\vee$)',
        'นิเสธของ $x + 2 = 5$ คือ $x + 2 \\neq 5$ และนิเสธของ $x > 0$ คือ $x \\le 0$',
        '<strong>สรุปคำตอบ:</strong> $\\forall x\\,[x + 2 \\neq 5 \\;\\vee\\; x \\le 0]$'
      ]
    },
    {
      id: 'q3',
      cat: 'quantifier',
      topic: '(ค) นิเสธตัวบ่งปริมาณ (ถ้า...แล้ว...)',
      questionHtml: 'นิเสธของข้อความ $\\forall x\\,[x > 0 \\rightarrow x^2 > 0]$ ตรงกับข้อใด',
      choices: [
        { text: '$\\exists x\\,[x > 0 \\;\\wedge\\; x^2 \\le 0]$', correct: true },
        { text: '$\\exists x\\,[x \\le 0 \\rightarrow x^2 \\le 0]$', correct: false },
        { text: '$\\exists x\\,[x > 0 \\rightarrow x^2 \\le 0]$', correct: false },
        { text: '$\\forall x\\,[x > 0 \\;\\wedge\\; x^2 \\le 0]$', correct: false }
      ],
      steps: [
        'เปลี่ยน $\\forall x$ เป็น $\\exists x$: $\\exists x\\,[\\sim(x > 0 \\rightarrow x^2 > 0)]$',
        'ใช้กฎนิเสธของถ้า...แล้ว...: $\\sim(A \\rightarrow B) \\equiv A \\wedge \\sim B$ (ตัวหน้าคงเดิม เปลี่ยนเป็น $\\wedge$ แล้วใส่นิเสธตัวหลัง)',
        'จะได้ตัวหน้า $x > 0$ คงเดิม เชื่อมด้วย $\\wedge$ และนิเสธตัวหลังคือ $x^2 \\le 0$',
        '<strong>สรุปคำตอบ:</strong> $\\exists x\\,[x > 0 \\;\\wedge\\; x^2 \\le 0]$'
      ]
    },
    {
      id: 'q4',
      cat: 'quantifier',
      topic: '(ค) นิเสธตัวบ่งปริมาณ (ข้อความภาษาไทย)',
      questionHtml: 'นิเสธของข้อความ <em>"นักเรียนทุกคนในห้องนี้สอบผ่านวิชาคณิตศาสตร์"</em> ตรงกับข้อใด',
      choices: [
        { text: 'มีนักเรียนอย่างน้อย 1 คนในห้องนี้ที่สอบไม่ผ่านวิชาคณิตศาสตร์', correct: true },
        { text: 'นักเรียนทุกคนในห้องนี้สอบไม่ผ่านวิชาคณิตศาสตร์', correct: false },
        { text: 'ไม่มีนักเรียนคนใดในห้องนี้สอบผ่านวิชาคณิตศาสตร์', correct: false },
        { text: 'มีนักเรียนบางคนในห้องนี้สอบผ่านวิชาคณิตศาสตร์', correct: false }
      ],
      steps: [
        'ข้อความเดิมอยู่ในรูป $\\forall x\\,[P(x)]$ โดย $P(x)$ คือ "$x$ สอบผ่านวิชาคณิตศาสตร์"',
        'นิเสธของ "ทุกคนเป็น..." ไม่ใช่ "ทุกคนไม่เป็น..." แต่คือ "มีบางคน (อย่างน้อย 1 คน) ไม่เป็น..."',
        'ตามกฎ $\\sim \\forall x\\,[P(x)] \\equiv \\exists x\\,[\\sim P(x)]$',
        '<strong>สรุปคำตอบ:</strong> มีนักเรียนอย่างน้อย 1 คนในห้องนี้ที่สอบไม่ผ่านวิชาคณิตศาสตร์'
      ]
    },
    {
      id: 'q5',
      cat: 'quantifier',
      topic: '(ค) นิเสธตัวบ่งปริมาณ (ตัวเชื่อมหรือ)',
      questionHtml: 'นิเสธของข้อความ $\\exists x\\,[P(x) \\vee \\sim Q(x)]$ ตรงกับข้อใด',
      choices: [
        { text: '$\\forall x\\,[\\sim P(x) \\wedge Q(x)]$', correct: true },
        { text: '$\\forall x\\,[\\sim P(x) \\vee Q(x)]$', correct: false },
        { text: '$\\exists x\\,[\\sim P(x) \\wedge Q(x)]$', correct: false },
        { text: '$\\forall x\\,[\\sim P(x) \\wedge \\sim Q(x)]$', correct: false }
      ],
      steps: [
        'เปลี่ยน $\\exists x$ เป็น $\\forall x$ และใส่นิเสธด้านใน: $\\forall x\\,[\\sim(P(x) \\vee \\sim Q(x))]$',
        'ใช้กฎเดอมอร์แกนเปลี่ยน $\\vee$ เป็น $\\wedge$: $\\sim P(x) \\wedge \\sim(\\sim Q(x))$',
        'นิเสธซ้อนนิเสธ $\\sim(\\sim Q(x)) \\equiv Q(x)$',
        '<strong>สรุปคำตอบ:</strong> $\\forall x\\,[\\sim P(x) \\wedge Q(x)]$'
      ]
    },
    {
      id: 'q6',
      cat: 'quantifier',
      topic: '(ค) ค่าความจริงและนิเสธตัวบ่งปริมาณ',
      questionHtml: 'กำหนด $\\mathcal{U} = \\{-1, 0, 1\\}$ ข้อความ $\\forall x\\,[x^2 = x]$ มีค่าความจริงเป็นอย่างไร และนิเสธคือข้อใด',
      choices: [
        { text: 'เท็จ (F) และนิเสธคือ $\\exists x\\,[x^2 \\neq x]$', correct: true },
        { text: 'จริง (T) และนิเสธคือ $\\exists x\\,[x^2 \\neq x]$', correct: false },
        { text: 'เท็จ (F) และนิเสธคือ $\\forall x\\,[x^2 \\neq x]$', correct: false },
        { text: 'จริง (T) และนิเสธคือ $\\forall x\\,[x^2 \\neq x]$', correct: false }
      ],
      steps: [
        'ทดสอบสมาชิกใน $\\mathcal{U} = \\{-1, 0, 1\\}$: เมื่อ $x = 0$ ได้ $0^2=0$ (T), เมื่อ $x = 1$ ได้ $1^2=1$ (T)',
        'แต่เมื่อ $x = -1$ ได้ $(-1)^2 = 1 \\neq -1$ (F) — พบตัวอย่างค้านทันที! ดังนั้น $\\forall x[x^2=x]$ เป็น <strong>เท็จ (F)</strong>',
        'หานิเสธ: $\\sim \\forall x\\,[x^2 = x] \\equiv \\exists x\\,[x^2 \\neq x]$',
        '<strong>สรุปคำตอบ:</strong> เท็จ (F) และนิเสธคือ $\\exists x\\,[x^2 \\neq x]$'
      ]
    }
  ])
};
