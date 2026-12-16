// Each exercise receives fresh data when it resets.
const lessonExamples = {
  EXACT_SIN: () => ({
    0: '0', 30: '\\frac{1}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: '\\frac{\\sqrt{3}}{2}',
    90: '1', 120: '\\frac{\\sqrt{3}}{2}', 135: '\\frac{\\sqrt{2}}{2}', 150: '\\frac{1}{2}',
    180: '0', 210: '-\\frac{1}{2}', 225: '-\\frac{\\sqrt{2}}{2}', 240: '-\\frac{\\sqrt{3}}{2}',
    270: '-1', 300: '-\\frac{\\sqrt{3}}{2}', 315: '-\\frac{\\sqrt{2}}{2}', 330: '-\\frac{1}{2}'
  }),
  EXACT_COS: () => ({
    0: '1', 30: '\\frac{\\sqrt{3}}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: '\\frac{1}{2}',
    90: '0', 120: '-\\frac{1}{2}', 135: '-\\frac{\\sqrt{2}}{2}', 150: '-\\frac{\\sqrt{3}}{2}',
    180: '-1', 210: '-\\frac{\\sqrt{3}}{2}', 225: '-\\frac{\\sqrt{2}}{2}', 240: '-\\frac{1}{2}',
    270: '0', 300: '\\frac{1}{2}', 315: '\\frac{\\sqrt{2}}{2}', 330: '\\frac{\\sqrt{3}}{2}'
  }),
  EXACT_TAN: () => ({
    0: '0', 30: '\\frac{\\sqrt{3}}{3}', 45: '1', 60: '\\sqrt{3}',
    90: '\\text{ไม่นิยาม}', 120: '-\\sqrt{3}', 135: '-1', 150: '-\\frac{\\sqrt{3}}{3}',
    180: '0', 210: '\\frac{\\sqrt{3}}{3}', 225: '1', 240: '\\sqrt{3}',
    270: '\\text{ไม่นิยาม}', 300: '-\\sqrt{3}', 315: '-1', 330: '-\\frac{\\sqrt{3}}{3}'
  }),
  EXACT_CSC: () => ({
    0: '\\text{ไม่นิยาม}', 30: '2', 45: '\\sqrt{2}', 60: '\\frac{2\\sqrt{3}}{3}',
    90: '1', 120: '\\frac{2\\sqrt{3}}{3}', 135: '\\sqrt{2}', 150: '2',
    180: '\\text{ไม่นิยาม}', 210: '-2', 225: '-\\sqrt{2}', 240: '-\\frac{2\\sqrt{3}}{3}',
    270: '-1', 300: '-\\frac{2\\sqrt{3}}{3}', 315: '-\\sqrt{2}', 330: '-2'
  }),
  EXACT_SEC: () => ({
    0: '1', 30: '\\frac{2\\sqrt{3}}{3}', 45: '\\sqrt{2}', 60: '2',
    90: '\\text{ไม่นิยาม}', 120: '-2', 135: '-\\sqrt{2}', 150: '-\\frac{2\\sqrt{3}}{3}',
    180: '-1', 210: '-\\frac{2\\sqrt{3}}{3}', 225: '-\\sqrt{2}', 240: '-2',
    270: '\\text{ไม่นิยาม}', 300: '2', 315: '\\sqrt{2}', 330: '\\frac{2\\sqrt{3}}{3}'
  }),
  EXACT_COT: () => ({
    0: '\\text{ไม่นิยาม}', 30: '\\sqrt{3}', 45: '1', 60: '\\frac{\\sqrt{3}}{3}',
    90: '0', 120: '-\\frac{\\sqrt{3}}{3}', 135: '-1', 150: '-\\sqrt{3}',
    180: '\\text{ไม่นิยาม}', 210: '\\sqrt{3}', 225: '1', 240: '\\frac{\\sqrt{3}}{3}',
    270: '0', 300: '-\\frac{\\sqrt{3}}{3}', 315: '-1', 330: '-\\sqrt{3}'
  }),
  lab1State: () => ({
    deg: 30,
    showSin: true,
    showCos: true,
    showTan: false,
    showTransform: false,
    playing: false,
    rafId: null,
    lastTs: 0,
    A: 1,
    B: 1,
    C_quarters: 0, // multiples of pi/4
    D: 0
  }),
  SPECIAL_ANGLES: () => ([
    -90, -45, 0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360
  ]),
  triState: () => ({
    mode: 'sss',
    sss: { a: 7, b: 8, c: 9 },
    sas: { a: 7, b: 9, C: 60 },
    asa: { A: 50, B: 65, c: 10 }
  }),
  QUIZ_BANK: () => ([
    {
      cat: 'unit', topic: 'มุมเรเดียน / วงกลมหนึ่งหน่วย',
      q: 'จงหาค่าของ $\\sin\\left(\\frac{5\\pi}{6}\\right) + \\cos\\left(\\frac{2\\pi}{3}\\right)$',
      choices: ['$0$', '$1$', '$\\frac{\\sqrt{3}}{2}$', '$-1$'],
      ans: 0,
      steps: 'มุม $\\frac{5\\pi}{6}$ อยู่ใน Q2 ได้ $\\sin\\frac{5\\pi}{6} = \\frac{1}{2}$ และมุม $\\frac{2\\pi}{3}$ อยู่ใน Q2 ได้ $\\cos\\frac{2\\pi}{3} = -\\frac{1}{2}$ ดังนั้น $\\frac{1}{2} + \\left(-\\frac{1}{2}\\right) = 0$'
    },
    {
      cat: 'unit', topic: 'มุมเรเดียน / วงกลมหนึ่งหน่วย',
      q: 'จงหาค่าของ $\\tan\\left(-\\frac{3\\pi}{4}\\right)$',
      choices: ['$-1$', '$1$', '$\\sqrt{3}$', '$-\\sqrt{3}$'],
      ans: 1,
      steps: 'เนื่องจาก $\\tan(-\\theta) = -\\tan\\theta$ จะได้ $\\tan\\left(-\\frac{3\\pi}{4}\\right) = -\\tan\\left(\\frac{3\\pi}{4}\\right) = -(-1) = 1$ (หรือสังเกตว่า $-\\frac{3\\pi}{4}$ อยู่ใน Q3 ซึ่ง $\\tan > 0$)'
    },
    {
      cat: 'unit', topic: 'มุมเรเดียน / วงกลมหนึ่งหน่วย',
      q: 'จงหาค่าของ $\\sec\\left(\\frac{7\\pi}{6}\\right)$',
      choices: ['$-\\frac{2\\sqrt{3}}{3}$', '$\\frac{2\\sqrt{3}}{3}$', '$-2$', '$2$'],
      ans: 0,
      steps: 'มุม $\\frac{7\\pi}{6} = \\pi + \\frac{\\pi}{6}$ อยู่ใน Q3 จึงได้ $\\cos\\frac{7\\pi}{6} = -\\frac{\\sqrt{3}}{2}$ ดังนั้น $\\sec\\frac{7\\pi}{6} = \\frac{1}{-\\sqrt{3}/2} = -\\frac{2\\sqrt{3}}{3}$'
    },
    {
      cat: 'wave', topic: 'แอมพลิจูดและคาบ',
      q: 'ฟังก์ชัน $y = -3\\sin(2x - \\pi) + 1$ มีแอมพลิจูดและคาบเท่าใดตามลำดับ',
      choices: ['แอมพลิจูด $3$, คาบ $\\pi$', 'แอมพลิจูด $-3$, คาบ $\\pi$', 'แอมพลิจูด $3$, คาบ $2\\pi$', 'แอมพลิจูด $4$, คาบ $\\frac{\\pi}{2}$'],
      ans: 0,
      steps: 'จาก $y = A\\sin(Bx+C)+D$ ได้ $A=-3, B=2$ ดังนั้นแอมพลิจูด $= |A| = |-3| = 3$ และคาบ $T = \\frac{2\\pi}{|B|} = \\frac{2\\pi}{2} = \\pi$'
    },
    {
      cat: 'wave', topic: 'แอมพลิจูดและคาบ',
      q: 'ฟังก์ชัน $y = 4\\cos\\left(\\frac{x}{2}\\right) - 2$ มีคาบและเรนจ์เท่าใด',
      choices: ['คาบ $4\\pi$, เรนจ์ $[-6, 2]$', 'คาบ $\\pi$, เรนจ์ $[-4, 4]$', 'คาบ $4\\pi$, เรนจ์ $[-2, 6]$', 'คาบ $2\\pi$, เรนจ์ $[-6, 2]$'],
      ans: 0,
      steps: 'ค่า $B = \\frac{1}{2} \\Rightarrow T = \\frac{2\\pi}{1/2} = 4\\pi$ และจาก $-1 \\le \\cos\\le 1$ จะได้ $-4 - 2 \\le y \\le 4 - 2 \\Rightarrow$ เรนจ์คือ $[-6, 2]$'
    },
    {
      cat: 'wave', topic: 'แอมพลิจูดและคาบ',
      q: 'กราฟ $y = 2\\sin\\left(3x + \\frac{\\pi}{2}\\right)$ มีคาบเท่ากับข้อใด',
      choices: ['$\\frac{2\\pi}{3}$', '$\\frac{\\pi}{3}$', '$6\\pi$', '$\\frac{3\\pi}{2}$'],
      ans: 0,
      steps: 'สัมประสิทธิ์หน้า $x$ คือ $B = 3$ ดังนั้นคาบ $T = \\frac{2\\pi}{|B|} = \\frac{2\\pi}{3}$'
    },
    {
      cat: 'inverse', topic: 'ฟังก์ชันผกผัน',
      q: 'จงหาค่าของ $\\arcsin\\left(-\\frac{\\sqrt{3}}{2}\\right)$',
      choices: ['$-\\frac{\\pi}{3}$', '$\\frac{4\\pi}{3}$', '$\\frac{5\\pi}{3}$', '$-\\frac{\\pi}{6}$'],
      ans: 0,
      steps: 'เรนจ์ของ $\\arcsin$ คือ $\\left[-\\frac{\\pi}{2}, \\frac{\\pi}{2}\\right]$ มุมในช่วงนี้ที่มีค่าไซน์เท่ากับ $-\\frac{\\sqrt{3}}{2}$ คือ $-\\frac{\\pi}{3}$'
    },
    {
      cat: 'inverse', topic: 'ฟังก์ชันผกผัน',
      q: 'จงหาค่าของ $\\arccos\\left(-\\frac{1}{2}\\right)$',
      choices: ['$\\frac{2\\pi}{3}$', '$-\\frac{\\pi}{3}$', '$\\frac{4\\pi}{3}$', '$\\frac{5\\pi}{6}$'],
      ans: 0,
      steps: 'เรนจ์ของ $\\arccos$ คือ $[0, \\pi]$ มุมใน Q2 ที่มี $\\cos\\theta = -\\frac{1}{2}$ คือ $\\pi - \\frac{\\pi}{3} = \\frac{2\\pi}{3}$'
    },
    {
      cat: 'inverse', topic: 'ฟังก์ชันผกผัน',
      q: 'จงหาค่าของ $\\sin\\left(\\arccos\\frac{3}{5}\\right)$',
      choices: ['$\\frac{4}{5}$', '$\\frac{3}{4}$', '$-\\frac{4}{5}$', '$\\frac{2}{5}$'],
      ans: 0,
      steps: 'ให้ $\\theta = \\arccos\\frac{3}{5} \\in [0, \\frac{\\pi}{2}]$ จะได้ $\\cos\\theta = \\frac{3}{5}$ จากพีทาโกรัสใน Q1 ได้ $\\sin\\theta = \\sqrt{1 - \\frac{9}{25}} = \\frac{4}{5}$'
    },
    {
      cat: 'inverse', topic: 'ฟังก์ชันผกผัน',
      q: 'จงหาค่าของ $\\arcsin\\left(\\sin\\frac{5\\pi}{6}\\right)$',
      choices: ['$\\frac{\\pi}{6}$', '$\\frac{5\\pi}{6}$', '$-\\frac{\\pi}{6}$', '$\\frac{\\pi}{3}$'],
      ans: 0,
      steps: 'เนื่องจาก $\\sin\\frac{5\\pi}{6} = \\frac{1}{2}$ ดังนั้น $\\arcsin\\left(\\frac{1}{2}\\right) = \\frac{\\pi}{6}$ (ต้องตอบในช่วง $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$)'
    },
    {
      cat: 'equation', topic: 'สมการตรีโกณมิติ',
      q: 'จงหาเซตคำตอบของสมการ $2\\sin x - 1 = 0$ เมื่อ $x \\in [0, 2\\pi)$',
      choices: ['$\\left\\{\\frac{\\pi}{6}, \\frac{5\\pi}{6}\\right\\}$', '$\\left\\{\\frac{\\pi}{3}, \\frac{2\\pi}{3}\\right\\}$', '$\\left\\{\\frac{\\pi}{6}, \\frac{11\\pi}{6}\\right\\}$', '$\\left\\{\\frac{7\\pi}{6}, \\frac{11\\pi}{6}\\right\\}$'],
      ans: 0,
      steps: 'จัดรูปได้ $\\sin x = \\frac{1}{2}$ ซึ่งไซน์เป็นบวกใน Q1 และ Q2 ได้คำตอบ $x = \\frac{\\pi}{6}$ และ $\\pi - \\frac{\\pi}{6} = \\frac{5\\pi}{6}$'
    },
    {
      cat: 'equation', topic: 'สมการตรีโกณมิติ',
      q: 'จงหาเซตคำตอบของสมการ $2\\cos^2 x - \\cos x = 0$ เมื่อ $x \\in [0, \\pi]$',
      choices: ['$\\left\\{\\frac{\\pi}{3}, \\frac{\\pi}{2}\\right\\}$', '$\\left\\{0, \\frac{\\pi}{3}\\right\\}$', '$\\left\\{\\frac{\\pi}{6}, \\frac{\\pi}{2}\\right\\}$', '$\\left\\{\\frac{\\pi}{2}, \\frac{2\\pi}{3}\\right\\}$'],
      ans: 0,
      steps: 'แยกตัวประกอบได้ $\\cos x(2\\cos x - 1) = 0 \\Rightarrow \\cos x = 0$ หรือ $\\cos x = \\frac{1}{2}$ ในช่วง $[0, \\pi]$ ได้ $x = \\frac{\\pi}{2}$ และ $x = \\frac{\\pi}{3}$'
    },
    {
      cat: 'triangle', topic: 'กฎไซน์และโคไซน์',
      q: 'ใน $\\triangle ABC$ กำหนด $a = 6, b = 10$ และมุม $C = 60^\\circ$ จงหาความยาวด้าน $c$',
      choices: ['$\\sqrt{76}$ (หรือ $2\\sqrt{19}$)', '$\\sqrt{136}$', '$8$', '$\\sqrt{196}$'],
      ans: 0,
      steps: 'ใช้กฎของโคไซน์ $c^2 = a^2 + b^2 - 2ab\\cos C = 6^2 + 10^2 - 2(6)(10)\\left(\\frac{1}{2}\\right) = 36 + 100 - 60 = 76 \\Rightarrow c = \\sqrt{76} = 2\\sqrt{19}$'
    },
    {
      cat: 'triangle', topic: 'กฎไซน์และโคไซน์',
      q: 'ใน $\\triangle ABC$ กำหนดมุม $A = 30^\\circ$, มุม $B = 45^\\circ$ และด้าน $a = 8$ จงหาความยาวด้าน $b$',
      choices: ['$8\\sqrt{2}$', '$4\\sqrt{2}$', '$8\\sqrt{3}$', '$16$'],
      ans: 0,
      steps: 'ใช้กฎของไซน์ $\\frac{b}{\\sin B} = \\frac{a}{\\sin A} \\Rightarrow \\frac{b}{\\sin 45^\\circ} = \\frac{8}{\\sin 30^\\circ} \\Rightarrow b = \\frac{8(\\sqrt{2}/2)}{1/2} = 8\\sqrt{2}$'
    },
    {
      cat: 'triangle', topic: 'กฎไซน์และโคไซน์',
      q: 'สามเหลี่ยมที่มีความยาวด้าน $a = 5, b = 7, c = 8$ มีค่า $\\cos C$ เท่าใด',
      choices: ['$\\frac{1}{7}$', '$\\frac{1}{2}$', '$-\\frac{1}{7}$', '$\\frac{5}{14}$'],
      ans: 0,
      steps: 'จากกฎของโคไซน์ $\\cos C = \\frac{a^2 + b^2 - c^2}{2ab} = \\frac{25 + 49 - 64}{2(5)(7)} = \\frac{10}{70} = \\frac{1}{7}$'
    }
  ])
};
