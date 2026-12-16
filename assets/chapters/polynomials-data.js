// Each exercise receives fresh data when it resets.
const lessonExamples = {
  tileState: () => ({
    op: 'single', // 'single' | 'add' | 'sub'
    flippedB: false,
    A: [
      { term: 'x2', sign: 1 },
      { term: 'x2', sign: 1 },
      { term: 'x', sign: 1 },
      { term: 'x', sign: 1 },
      { term: 'x', sign: -1 },
      { term: '1', sign: 1 },
      { term: '1', sign: -1 },
      { term: '1', sign: -1 }
    ],
    B: []
  }),
  areaState: () => ({
    mode: 'binomial', // 'binomial' | 'monomial'
    a: 2,
    b: 3,
    c: 1,
    d: -4,
    e: 2,
    monoPow: 1
  }),
  defs: () => ([
        { key: 'a', label: 'a (หน้า x วงเล็บแรก)', min: -5, max: 5 },
        { key: 'b', label: 'b (ค่าคงตัววงเล็บแรก)', min: -6, max: 6 },
        { key: 'c', label: 'c (หน้า x วงเล็บหลัง)', min: -5, max: 5 },
        { key: 'd', label: 'd (ค่าคงตัววงเล็บหลัง)', min: -6, max: 6 }
      ]),
  mDefs: () => ([
        { key: 'a', label: 'สัมประสิทธิ์เอกนาม (a)', min: -5, max: 5 },
        { key: 'monoPow', label: 'ดีกรีเอกนาม (x^n)', min: 0, max: 2 },
        { key: 'c', label: 'พจน์ x² ของพหุนาม (c)', min: -4, max: 4 },
        { key: 'd', label: 'พจน์ x ของพหุนาม (d)', min: -5, max: 5 },
        { key: 'e', label: 'ค่าคงตัวของพหุนาม (e)', min: -6, max: 6 }
      ]),
  divPresets: () => ([
    { c1: 6, p1: 3, c2: -9, p2: 2, c3: 3, p3: 1, dc: 3, dp: 1 },
    { c1: 8, p1: 4, c2: 4, p2: 3, c3: -12, p3: 2, dc: -4, dp: 2 },
    { c1: 10, p1: 2, c2: -15, p2: 1, c3: 5, p3: 0, dc: 5, dp: 0 }
  ]),
  quizBank: () => ([
    {
      cat: 'degree',
      prompt: 'ระบุสัมประสิทธิ์ และดีกรีของเอกนามต่อไปนี้',
      math: '-7x^3y^2',
      options: ['สัมประสิทธิ์ -7, ดีกรี 5', 'สัมประสิทธิ์ -7, ดีกรี 3', 'สัมประสิทธิ์ 7, ดีกรี 6', 'สัมประสิทธิ์ -7, ดีกรี 2'],
      correct: 0,
      explain: 'สัมประสิทธิ์คือค่าคงตัวด้านหน้า $= -7$ และดีกรีคือผลบวกเลขชี้กำลังของตัวแปร $= 3 + 2 = 5$'
    },
    {
      cat: 'degree',
      prompt: 'พหุนามต่อไปนี้มีดีกรีเท่าใด',
      math: '4x^3 - 9x^2y^4 + 2xy - 5',
      options: ['ดีกรี 3', 'ดีกรี 4', 'ดีกรี 6', 'ดีกรี 11'],
      correct: 2,
      explain: 'พจน์แต่ละพจน์มีดีกรี $3, (2+4)=6, (1+1)=2, 0$ ตามลำดับ ค่าสูงสุดคือ $6$'
    },
    {
      cat: 'degree',
      prompt: 'คู่ใดต่อไปนี้เป็น "เอกนามคล้าย"',
      math: '5x^2y \\text{ คล้ายกับข้อใด?}',
      options: ['5xy^2', '-3x^2y', '5x^2', '5x^2yz'],
      correct: 1,
      explain: 'เอกนามคล้ายต้องมีตัวแปรชุดเดียวกันและเลขชี้กำลังตรงกันทุกตัว คือ $x^2y$ จึงคล้ายกับ $-3x^2y$'
    },
    {
      cat: 'addsub',
      prompt: 'จงหาผลบวกของพหุนาม (ระวังพจน์คล้าย)',
      math: '(3x^2 - 4x + 5) + (-x^2 + 6x - 2)',
      options: ['2x^2 + 2x + 3', '4x^2 + 2x + 3', '2x^2 - 10x + 7', '2x^2 + 2x - 3'],
      correct: 0,
      explain: 'รวมพจน์คล้าย: $(3-1)x^2 + (-4+6)x + (5-2) = 2x^2 + 2x + 3$'
    },
    {
      cat: 'addsub',
      prompt: 'จงหาผลลบของพหุนาม (ระวังเครื่องหมายลบหน้าวงเล็บ!)',
      math: '(5x^2 - 2x + 3) - (2x^2 - 5x - 1)',
      options: ['3x^2 - 7x + 2', '3x^2 + 3x + 4', '3x^2 + 3x + 2', '3x^2 - 7x + 4'],
      correct: 1,
      explain: 'กระจายลบเข้าวงเล็บหลัง: $5x^2 - 2x + 3 - 2x^2 + 5x + 1 = 3x^2 + 3x + 4$'
    },
    {
      cat: 'addsub',
      prompt: 'จุดหลอก! ผลลัพธ์ของนิพจน์นี้คือข้อใด',
      math: '(4x - 7) - (4x - 3)',
      options: ['-10', '-4', '8x - 10', '4'],
      correct: 1,
      explain: 'กระจายลบ: $4x - 7 - 4x + 3 = (4x-4x) + (-7+3) = -4$'
    },
    {
      cat: 'mul',
      prompt: 'จงหาผลคูณของเอกนามกับพหุนาม',
      math: '-3x(2x^2 - 4x + 1)',
      options: ['-6x^3 - 12x^2 - 3x', '-6x^3 + 12x^2 - 3x', '-6x^2 + 12x - 3', '6x^3 - 12x^2 + 3x'],
      correct: 1,
      explain: 'คูณแจกแจงทีละพจน์: $(-3x)(2x^2) = -6x^3$, $(-3x)(-4x) = +12x^2$, $(-3x)(1) = -3x$'
    },
    {
      cat: 'mul',
      prompt: 'จงหาผลคูณของทวินาม (ใช้ Area Model หรือ FOIL)',
      math: '(x + 5)(x - 2)',
      options: ['x^2 + 3x - 10', 'x^2 - 3x - 10', 'x^2 + 7x - 10', 'x^2 + 3x + 10'],
      correct: 0,
      explain: '$x^2 + (-2x + 5x) - 10 = x^2 + 3x - 10$'
    },
    {
      cat: 'mul',
      prompt: 'จงหาผลคูณของทวินามต่อไปนี้',
      math: '(2x - 3)(3x + 4)',
      options: ['6x^2 - x - 12', '6x^2 + x - 12', '6x^2 - 17x - 12', '5x^2 - x - 12'],
      correct: 0,
      explain: '$6x^2 + 8x - 9x - 12 = 6x^2 - x - 12$'
    },
    {
      cat: 'div',
      prompt: 'จงหาผลหารของพหุนามด้วยเอกนาม',
      math: '\\frac{12x^3 - 8x^2 + 4x}{4x}',
      options: ['3x^2 - 2x', '3x^2 - 2x + 1', '3x^3 - 2x^2 + 1', '8x^2 - 4x + 1'],
      correct: 1,
      explain: 'แยกหารทีละพจน์: $\\frac{12x^3}{4x} - \\frac{8x^2}{4x} + \\frac{4x}{4x} = 3x^2 - 2x + 1$ (อย่าลืม $\\frac{4x}{4x} = 1$!)'
    },
    {
      cat: 'div',
      prompt: 'จงหาผลหารเมื่อตัวหารมีเครื่องหมายลบ',
      math: '\\frac{-15x^4 + 10x^3 - 5x^2}{-5x^2}',
      options: ['3x^2 + 2x - 1', '3x^2 - 2x + 1', '-3x^2 - 2x + 1', '3x^2 - 2x'],
      correct: 1,
      explain: 'หารทีละพจน์: $\\frac{-15x^4}{-5x^2} = 3x^2$, $\\frac{10x^3}{-5x^2} = -2x$, $\\frac{-5x^2}{-5x^2} = +1$'
    },
    {
      cat: 'div',
      prompt: 'พหุนามใดคูณกับ $3x^2$ แล้วได้ $9x^4 - 6x^3 + 12x^2$',
      math: '(9x^4 - 6x^3 + 12x^2) \\div 3x^2',
      options: ['3x^2 - 2x + 4', '3x^2 - 6x + 4', '6x^2 - 3x + 9', '3x^2 + 2x + 4'],
      correct: 0,
      explain: 'แยกหารด้วย $3x^2$: $\\frac{9x^4}{3x^2} - \\frac{6x^3}{3x^2} + \\frac{12x^2}{3x^2} = 3x^2 - 2x + 4$'
    }
  ])
};
