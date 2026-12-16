function lessonData() {
  var quiz51Bank = [
    { a: 3, b: 4, c: 5, ref: 'A', fn: 'sin', ans: '\\frac{3}{5}', explain: 'มองจากมุม A: ด้านตรงข้ามมุม (ข้าม) = BC = 3 และด้านตรงข้ามมุมฉาก (ฉาก) = AB = 5' },
    { a: 3, b: 4, c: 5, ref: 'B', fn: 'cos', ans: '\\frac{3}{5}', explain: 'มองจากมุม B: ด้านประชิดมุม (ชิด) = BC = 3 และด้านตรงข้ามมุมฉาก (ฉาก) = AB = 5' },
    { a: 5, b: 12, c: 13, ref: 'A', fn: 'tan', ans: '\\frac{5}{12}', explain: 'มองจากมุม A: ข้าม = BC = 5 และ ชิด = AC = 12 ดังนั้น tan A = 5/12' },
    { a: 8, b: 15, c: 17, ref: 'B', fn: 'sin', ans: '\\frac{15}{17}', explain: 'มองจากมุม B: ด้านตรงข้ามมุม B คือ AC = 15 และ ฉาก = AB = 17' },
    { a: 6, b: 8, c: 10, ref: 'A', fn: 'cos', ans: '\\frac{4}{5}', explain: 'มองจากมุม A: ชิด = AC = 8, ฉาก = AB = 10 → 8/10 ตัดทอนเป็นเศษส่วนอย่างต่ำได้ 4/5' },
    { a: 7, b: 24, c: 25, ref: 'B', fn: 'tan', ans: '\\frac{24}{7}', explain: 'มองจากมุม B: ข้าม = AC = 24 และ ชิด = BC = 7 ดังนั้น tan B = 24/7' }
  ];

  var specialTableData = [
    {
      fn: 'sin', label: '\\sin \\theta',
      vals: {
        30: { tex: '\\frac{1}{2}', note: 'สามเหลี่ยม 30°-60°-90°: ข้าม (1) ÷ ฉาก (2) = 1/2' },
        45: { tex: '\\frac{\\sqrt{2}}{2}', note: 'สามเหลี่ยม 45°-45°-90°: 1/√2 คูณ √2/√2 ได้ √2/2' },
        60: { tex: '\\frac{\\sqrt{3}}{2}', note: 'สามเหลี่ยม 30°-60°-90°: ข้าม (√3) ÷ ฉาก (2) = √3/2' }
      }
    },
    {
      fn: 'cos', label: '\\cos \\theta',
      vals: {
        30: { tex: '\\frac{\\sqrt{3}}{2}', note: 'สามเหลี่ยม 30°-60°-90°: ชิด (√3) ÷ ฉาก (2) = √3/2' },
        45: { tex: '\\frac{\\sqrt{2}}{2}', note: 'สามเหลี่ยม 45°-45°-90°: 1/√2 คูณ √2/√2 ได้ √2/2' },
        60: { tex: '\\frac{1}{2}', note: 'สามเหลี่ยม 30°-60°-90°: ชิด (1) ÷ ฉาก (2) = 1/2' }
      }
    },
    {
      fn: 'tan', label: '\\tan \\theta',
      vals: {
        30: { tex: '\\frac{\\sqrt{3}}{3}', note: 'สามเหลี่ยม 30°-60°-90°: 1/√3 ทำส่วนไม่ติดกรณฑ์ได้ √3/3' },
        45: { tex: '1', note: 'สามเหลี่ยม 45°-45°-90°: ข้าม (1) ÷ ชิด (1) = 1' },
        60: { tex: '\\sqrt{3}', note: 'สามเหลี่ยม 30°-60°-90°: ข้าม (√3) ÷ ชิด (1) = √3' }
      }
    }
  ];

  var quiz52Bank = [
    {
      tag: 'แทนค่ามุมพิเศษ — เลขลงตัว',
      expr: '2\\sin 30^\\circ + \\tan 45^\\circ',
      prompt: 'จงหาค่าของนิพจน์ตรีโกณมิติต่อไปนี้',
      ans: '2',
      steps: '2\\left(\\frac{1}{2}\\right) + 1 = 1 + 1 = 2'
    },
    {
      tag: 'แทนค่ามุมพิเศษ — เลขลงตัว',
      expr: '4\\cos 60^\\circ + 3\\tan^2 45^\\circ',
      prompt: 'จงหาค่าของนิพจน์ตรีโกณมิติต่อไปนี้',
      ans: '5',
      steps: '4\\left(\\frac{1}{2}\\right) + 3(1)^2 = 2 + 3 = 5'
    },
    {
      tag: 'สมบัติตรีโกณมิติพื้นฐาน',
      expr: '\\sin^2 30^\\circ + \\cos^2 30^\\circ',
      prompt: 'จงหาค่าของผลบวกกำลังสองต่อไปนี้',
      ans: '1',
      steps: '\\left(\\frac{1}{2}\\right)^2 + \\left(\\frac{\\sqrt{3}}{2}\\right)^2 = \\frac{1}{4} + \\frac{3}{4} = 1'
    },
    {
      tag: 'การคูณค่าแทนเจนต์',
      expr: '\\tan 60^\\circ \\cdot \\tan 30^\\circ + 2\\sin 30^\\circ',
      prompt: 'จงหาค่าของนิพจน์ต่อไปนี้',
      ans: '2',
      steps: '\\left(\\sqrt{3} \\cdot \\frac{\\sqrt{3}}{3}\\right) + 2\\left(\\frac{1}{2}\\right) = 1 + 1 = 2'
    },
    {
      tag: 'มุม 45° กับกรณฑ์ที่สอง',
      expr: '\\sqrt{2}\\sin 45^\\circ + \\sqrt{2}\\cos 45^\\circ',
      prompt: 'จงหาค่าของนิพจน์ต่อไปนี้',
      ans: '2',
      steps: '\\sqrt{2}\\left(\\frac{\\sqrt{2}}{2}\\right) + \\sqrt{2}\\left(\\frac{\\sqrt{2}}{2}\\right) = 1 + 1 = 2'
    },
    {
      tag: 'หาความยาวด้านจากมุม 30°',
      expr: '\\sin 30^\\circ = \\frac{x}{12}',
      prompt: 'สามเหลี่ยมมุมฉากมีด้านตรงข้ามมุมฉากยาว 12 ซม. ด้านตรงข้ามมุม 30° ยาวเท่าใด',
      ans: 'x = 6 \\text{ ซม.}',
      steps: '\\frac{1}{2} = \\frac{x}{12} \\;\\Longrightarrow\\; x = 12 \\times \\frac{1}{2} = 6 \\text{ ซม.}'
    }
  ];

  var quiz53Bank = [
    {
      type: 'elev', angle: 45, distLabel: '18 ม.', eyeLabel: '1.5 ม.',
      prompt: 'นักเรียนสูงระดับสายตา 1.5 เมตร ยืนห่างจากโคนเสาธง 18 เมตร มองยอดเสาธงเป็นมุมเงย 45° เสาธงต้นนี้สูงกี่เมตร',
      ans: '19.5 \\text{ เมตร}',
      steps: '\\tan 45^\\circ = \\frac{y}{18} \\Rightarrow y = 18 \\text{ ม.} \\quad\\text{ดังนั้นความสูงเสาธง} = 18 + 1.5 = 19.5 \\text{ เมตร}'
    },
    {
      type: 'elev', angle: 60, distLabel: '10 ม.', eyeLabel: '0 ม.',
      prompt: 'จุดสังเกตบนพื้นดินอยู่ห่างจากโคนต้นไม้ 10 เมตร มองขึ้นไปยังยอดต้นไม้เป็นมุมเงย 60° ต้นไม้สูงกี่เมตร (ตอบติดกรณฑ์และค่าประมาณ)',
      ans: '10\\sqrt{3} \\approx 17.32 \\text{ เมตร}',
      steps: '\\tan 60^\\circ = \\frac{H}{10} \\Rightarrow \\sqrt{3} = \\frac{H}{10} \\Rightarrow H = 10\\sqrt{3} \\approx 17.32 \\text{ เมตร}'
    },
    {
      type: 'dep', angle: 45, hLabel: '40 ม.',
      prompt: 'ผู้สังเกตบนยอดประภาคารสูง 40 เมตร มองลงไปยังเรือลำหนึ่งเป็นมุมก้ม 45° เรือลำนี้อยู่ห่างจากฐานประภาคารกี่เมตร',
      ans: '40 \\text{ เมตร}',
      steps: '\\text{มุมแย้งที่เรือ} = 45^\\circ \\Rightarrow \\tan 45^\\circ = \\frac{40}{d} \\Rightarrow 1 = \\frac{40}{d} \\Rightarrow d = 40 \\text{ เมตร}'
    },
    {
      type: 'dep', angle: 30, hLabel: '25 ม.',
      prompt: 'จากยอดประภาคารสูง 25 เมตร มองเห็นเรือจอดทอดสมอเป็นมุมก้ม 30° เรืออยู่ห่างจากฐานประภาคารกี่เมตร (ตอบติดกรณฑ์)',
      ans: '25\\sqrt{3} \\approx 43.30 \\text{ เมตร}',
      steps: '\\tan 30^\\circ = \\frac{25}{d} \\Rightarrow \\frac{1}{\\sqrt{3}} = \\frac{25}{d} \\Rightarrow d = 25\\sqrt{3} \\approx 43.30 \\text{ เมตร}'
    },
    {
      type: 'elev', angle: 30, distLabel: '30 ม.', eyeLabel: '1.6 ม.',
      prompt: 'ครูยืนห่างจากตึกเรียน 30 เมตร วัดมุมเงยจากระดับสายตาสูง 1.6 เมตร ไปยังยอดตึกได้ 30° ตึกเรียนสูงประมาณกี่เมตร (ให้ √3 ≈ 1.732)',
      ans: '10\\sqrt{3} + 1.6 \\approx 18.92 \\text{ เมตร}',
      steps: '\\tan 30^\\circ = \\frac{y}{30} \\Rightarrow y = \\frac{30\\sqrt{3}}{3} = 10\\sqrt{3} \\approx 17.32 \\Rightarrow H \\approx 17.32 + 1.6 = 18.92 \\text{ ม.}'
    }
  ];
  return {quiz51Bank, specialTableData, quiz52Bank, quiz53Bank};
}
