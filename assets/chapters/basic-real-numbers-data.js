// Each exercise receives fresh data when it resets.
const lessonExamples = {
  quizBank: () => ([
    {
      cat: 'decimal',
      catLabel: 'ทศนิยมซ้ำ',
      prompt: 'จงเขียน $0.\\dot{7}$ ในรูปเศษส่วนอย่างต่ำ',
      answer: '$\\dfrac{7}{9}$',
      solution: 'ให้ $N = 0.777\\dots$ จะได้ $10N = 7.777\\dots$ นำมาลบกันได้ $9N = 7 \\implies N = \\dfrac{7}{9}$'
    },
    {
      cat: 'decimal',
      catLabel: 'ทศนิยมซ้ำ',
      prompt: 'จงเขียน $0.\\dot{2}\\dot{4}$ ในรูปเศษส่วนอย่างต่ำ',
      answer: '$\\dfrac{8}{33}$',
      solution: 'ซ้ำ 2 หลักใช้ส่วน $99$: $0.\\dot{2}\\dot{4} = \\dfrac{24}{99} = \\dfrac{8}{33}$'
    },
    {
      cat: 'decimal',
      catLabel: 'ทศนิยมซ้ำ',
      prompt: 'จงเขียน $0.1\\dot{6}$ ในรูปเศษส่วนอย่างต่ำ',
      answer: '$\\dfrac{1}{6}$',
      solution: 'ใช้สูตรลัด: $\\dfrac{16 - 1}{90} = \\dfrac{15}{90} = \\dfrac{1}{6}$'
    },
    {
      cat: 'classify',
      catLabel: 'ตรรกยะ / อตรรกยะ',
      prompt: 'จำนวน $\\dfrac{22}{7}$ เป็นจำนวนตรรกยะหรืออตรรกยะ?',
      answer: 'จำนวนตรรกยะ ($\\mathbb{Q}$)',
      solution: 'เขียนในรูปเศษส่วน $\\frac{a}{b}$ โดยที่ $a, b$ เป็นจำนวนเต็มและ $b \\neq 0$ ได้ จึงเป็นจำนวนตรรกยะ'
    },
    {
      cat: 'classify',
      catLabel: 'ตรรกยะ / อตรรกยะ',
      prompt: 'จำนวน $\\sqrt{12}$ เป็นจำนวนตรรกยะหรืออตรรกยะ?',
      answer: 'จำนวนอตรรกยะ ($\\mathbb{Q}\'$)',
      solution: '$\\sqrt{12} = 2\\sqrt{3}$ ถอดรากไม่ลงตัว จึงเป็นทศนิยมไม่รู้จบและไม่ซ้ำ'
    },
    {
      cat: 'classify',
      catLabel: 'ตรรกยะ / อตรรกยะ',
      prompt: 'จำนวน $\\dfrac{\\sqrt{18}}{\\sqrt{2}}$ เป็นจำนวนตรรกยะหรืออตรรกยะ?',
      answer: 'จำนวนตรรกยะ ($\\mathbb{Q}$)',
      solution: '$\\dfrac{\\sqrt{18}}{\\sqrt{2}} = \\sqrt{\\dfrac{18}{2}} = \\sqrt{9} = 3$ ซึ่งเป็นจำนวนเต็ม'
    },
    {
      cat: 'roots',
      catLabel: 'รากที่ 2 และรากที่ 3',
      prompt: 'จงหารากที่สองของ $0.09$',
      answer: '$0.3$ และ $-0.3$ (หรือ $\\pm 0.3$)',
      solution: 'เพราะ $(0.3)^2 = 0.09$ และ $(-0.3)^2 = 0.09$'
    },
    {
      cat: 'roots',
      catLabel: 'รากที่ 2 และรากที่ 3',
      prompt: 'จงหาค่าของ $\\sqrt{\\dfrac{25}{49}}$',
      answer: '$\\dfrac{5}{7}$',
      solution: 'สัญลักษณ์ $\\sqrt{\\phantom{x}}$ หมายถึงค่าหลัก (ค่าบวกเท่านั้น) และ $\\left(\\dfrac{5}{7}\\right)^2 = \\dfrac{25}{49}$'
    },
    {
      cat: 'roots',
      catLabel: 'รากที่ 2 และรากที่ 3',
      prompt: 'จงหาค่าของ $\\sqrt[3]{-0.008}$',
      answer: '$-0.2$',
      solution: 'เพราะ $(-0.2)^3 = (-0.2)(-0.2)(-0.2) = -0.008$'
    },
    {
      cat: 'equations',
      catLabel: 'แก้สมการ $x^2, x^3$',
      prompt: 'จงแก้สมการ $x^2 = 121$',
      answer: '$x = 11$ หรือ $x = -11$',
      solution: '$x = \\pm\\sqrt{121} = \\pm 11$'
    },
    {
      cat: 'equations',
      catLabel: 'แก้สมการ $x^2, x^3$',
      prompt: 'จงแก้สมการ $x^2 = 10$',
      answer: '$x = \\sqrt{10}$ หรือ $x = -\\sqrt{10}$',
      solution: '10 ไม่ใช่กำลังสองสมบูรณ์ จึงติดในรูปกรณฑ์ $\\pm\\sqrt{10}$'
    },
    {
      cat: 'equations',
      catLabel: 'แก้สมการ $x^2, x^3$',
      prompt: 'จงแก้สมการ $x^3 = \\dfrac{8}{125}$',
      answer: '$x = \\dfrac{2}{5}$',
      solution: '$x = \\sqrt[3]{\\dfrac{8}{125}} = \\dfrac{2}{5}$ เพราะ $\\left(\\dfrac{2}{5}\\right)^3 = \\dfrac{8}{125}$'
    }
  ])
};
