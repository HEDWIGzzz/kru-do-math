function lessonData() {
  const tab2Presets = [
    { label: 'พื้นฐาน', a1: 1, b1: 1, c1: 7, a2: 2, b2: -1, c2: 2 },      // (3, 4)
    { label: 'กลาง', a1: 2, b1: 3, c1: 12, a2: 1, b2: -2, c2: -1 },      // (3, 2)
    { label: 'ท้าทาย', a1: 3, b1: 2, c1: 1, a2: 2, b2: -3, c2: 18 }       // (3, -4)
  ];

  function buildStory(idx, randomize) {
    if (idx === 0) {
      const x = randomize ? Math.floor(Math.random() * 8) + 3 : 9;
      const y = randomize ? Math.floor(Math.random() * 8) + 3 : 6;
      const totalCoins = x + y;
      const totalBaht = 5 * x + 10 * y;
      return {
        title: 'เหรียญ 5 บาท และเหรียญ 10 บาท',
        text: 'แก้วมีเหรียญ 5 บาท และเหรียญ 10 บาท รวมกัน ' + totalCoins + ' เหรียญ คิดเป็นเงินทั้งหมด ' + totalBaht + ' บาท จงหาว่าแก้วมีเหรียญ 5 บาท และเหรียญ 10 บาท อย่างละกี่เหรียญ',
        xMeaning: 'จำนวนเหรียญ 5 บาท (เหรียญ)',
        yMeaning: 'จำนวนเหรียญ 10 บาท (เหรียญ)',
        sys: { a1: 1, b1: 1, c1: totalCoins, a2: 5, b2: 10, c2: totalBaht },
        eq1Explain: 'จำนวนเหรียญรวมกันเท่ากับ ' + totalCoins + ' เหรียญ',
        eq2Explain: 'มูลค่าเงินรวมกันเท่ากับ ' + totalBaht + ' บาท',
        solveTex: [
          '\\text{นำสมการ (2) หารด้วย } 5 \\text{ จะได้ } x + 2y = ' + (totalBaht / 5) + ' \\quad \\text{--- (3)}',
          '\\text{นำ (3) } - \\text{ (1): } (x + 2y) - (x + y) = ' + (totalBaht / 5) + ' - ' + totalCoins + ' \\Rightarrow y = ' + y,
          '\\text{แทน } y = ' + y + ' \\text{ ใน (1): } x + ' + y + ' = ' + totalCoins + ' \\Rightarrow x = ' + x
        ],
        verifyText: 'ตรวจคำตอบ: เหรียญ 5 บาท ' + x + ' เหรียญ + เหรียญ 10 บาท ' + y + ' เหรียญ = ' + totalCoins + ' เหรียญ และคิดเป็นเงิน 5(' + x + ') + 10(' + y + ') = ' + (5 * x) + ' + ' + (10 * y) + ' = ' + totalBaht + ' บาท (ถูกต้อง)',
        unitX: 'เหรียญ',
        unitY: 'เหรียญ'
      };
    }
    if (idx === 1) {
      const x = randomize ? Math.floor(Math.random() * 7) + 2 : 4;
      const y = randomize ? Math.floor(Math.random() * 7) + 2 : 6;
      const totalTickets = x + y;
      const totalPrice = 80 * x + 50 * y;
      return {
        title: 'บัตรเข้าชมพิพิธภัณฑ์',
        text: 'พิพิธภัณฑ์วิทยาศาสตร์ขายบัตรผู้ใหญ่ใบละ 80 บาท และบัตรเด็กใบละ 50 บาท กลุ่มครอบครัวหนึ่งซื้อบัตรรวม ' + totalTickets + ' ใบ จ่ายเงินทั้งหมด ' + totalPrice + ' บาท จงหาจำนวนบัตรผู้ใหญ่และบัตรเด็กที่ซื้อ',
        xMeaning: 'จำนวนบัตรผู้ใหญ่ (ใบ)',
        yMeaning: 'จำนวนบัตรเด็ก (ใบ)',
        sys: { a1: 1, b1: 1, c1: totalTickets, a2: 80, b2: 50, c2: totalPrice },
        eq1Explain: 'จำนวนบัตรทั้งหมดรวม ' + totalTickets + ' ใบ',
        eq2Explain: 'ราคารวมทั้งหมด ' + totalPrice + ' บาท',
        solveTex: [
          '\\text{จาก (1) จัดรูปได้ } y = ' + totalTickets + ' - x \\quad \\text{--- (3)}',
          '\\text{แทน (3) ใน (2): } 80x + 50(' + totalTickets + ' - x) = ' + totalPrice,
          '30x + ' + (50 * totalTickets) + ' = ' + totalPrice + ' \\Rightarrow 30x = ' + (30 * x) + ' \\Rightarrow x = ' + x,
          '\\text{แทน } x = ' + x + ' \\text{ ใน (3): } y = ' + totalTickets + ' - ' + x + ' = ' + y
        ],
        verifyText: 'ตรวจคำตอบ: บัตรผู้ใหญ่ ' + x + ' ใบ + บัตรเด็ก ' + y + ' ใบ = ' + totalTickets + ' ใบ และจ่ายเงิน 80(' + x + ') + 50(' + y + ') = ' + (80 * x) + ' + ' + (50 * y) + ' = ' + totalPrice + ' บาท (ถูกต้อง)',
        unitX: 'ใบ',
        unitY: 'ใบ'
      };
    }
    if (idx === 2) {
      const y = randomize ? Math.floor(Math.random() * 7) + 2 : 5;
      const diff = randomize ? Math.floor(Math.random() * 6) + 2 : 4;
      const x = y + diff;
      const sum = x + y;
      return {
        title: 'ผลบวกและผลต่างของสองจำนวน',
        text: 'ผลบวกของจำนวนสองจำนวนเท่ากับ ' + sum + ' และผลต่างของจำนวนทั้งสองเท่ากับ ' + diff + ' จงหาจำนวนทั้งสองนั้น (ให้ x เป็นจำนวนที่มากกว่า)',
        xMeaning: 'จำนวนที่มากกว่า',
        yMeaning: 'จำนวนที่น้อยกว่า',
        sys: { a1: 1, b1: 1, c1: sum, a2: 1, b2: -1, c2: diff },
        eq1Explain: 'ผลบวกของสองจำนวนเท่ากับ ' + sum,
        eq2Explain: 'ผลต่างของสองจำนวนเท่ากับ ' + diff,
        solveTex: [
          '\\text{นำ (1) } + \\text{ (2): } (x + y) + (x - y) = ' + sum + ' + ' + diff,
          '2x = ' + (sum + diff) + ' \\Rightarrow x = ' + x,
          '\\text{แทน } x = ' + x + ' \\text{ ใน (1): } ' + x + ' + y = ' + sum + ' \\Rightarrow y = ' + y
        ],
        verifyText: 'ตรวจคำตอบ: ผลบวก ' + x + ' + ' + y + ' = ' + sum + ' และผลต่าง ' + x + ' - ' + y + ' = ' + diff + ' (ถูกต้อง)',
        unitX: '',
        unitY: ''
      };
    }
    // Story 3: Age problem
    const y = randomize ? Math.floor(Math.random() * 6) + 6 : 8;
    const yearsAhead = randomize ? [2, 4, 5][Math.floor(Math.random() * 3)] : 4;
    const mult = 3;
    const x = mult * (y + yearsAhead) - yearsAhead;
    const diffAge = x - y;
    const c2 = (mult - 1) * yearsAhead;
    return {
      title: 'โจทย์ปัญหาอายุ',
      text: 'ปัจจุบันคุณแม่มีอายุมากกว่าลูก ' + diffAge + ' ปี และอีก ' + yearsAhead + ' ปีข้างหน้า คุณแม่จะมีอายุเป็น ' + mult + ' เท่าของอายุลูก จงหาอายุปัจจุบันของคุณแม่และลูก',
      xMeaning: 'อายุปัจจุบันของคุณแม่ (ปี)',
      yMeaning: 'อายุปัจจุบันของลูก (ปี)',
      sys: { a1: 1, b1: -1, c1: diffAge, a2: 1, b2: -mult, c2: c2 },
      eq1Explain: 'ปัจจุบันแม่มีอายุมากกว่าลูก ' + diffAge + ' ปี',
      eq2Explain: 'อีก ' + yearsAhead + ' ปี: x + ' + yearsAhead + ' = ' + mult + '(y + ' + yearsAhead + ') จัดรูปได้ x - ' + mult + 'y = ' + c2,
      solveTex: [
        '\\text{นำ (1) } - \\text{ (2): } (x - y) - (x - ' + mult + 'y) = ' + diffAge + ' - ' + c2,
        (mult - 1) + 'y = ' + (diffAge - c2) + ' \\Rightarrow y = ' + y,
        '\\text{แทน } y = ' + y + ' \\text{ ใน (1): } x - ' + y + ' = ' + diffAge + ' \\Rightarrow x = ' + x
      ],
      verifyText: 'ตรวจคำตอบ: ปัจจุบันแม่ ' + x + ' ปี ลูก ' + y + ' ปี (ต่างกัน ' + diffAge + ' ปี) อีก ' + yearsAhead + ' ปี แม่ ' + (x + yearsAhead) + ' ปี ลูก ' + (y + yearsAhead) + ' ปี ซึ่ง ' + (x + yearsAhead) + ' = ' + mult + ' × ' + (y + yearsAhead) + ' (ถูกต้อง)',
      unitX: 'ปี',
      unitY: 'ปี'
    };
  }
  return {tab2Presets, buildStory};
}
