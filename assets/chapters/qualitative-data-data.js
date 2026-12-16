// Each exercise receives fresh data when it resets.
const lessonExamples = {
  PRESETS: () => ({
    hobby: {
      title: 'งานอดิเรกของนักเรียน ม.6',
      groupA: 'ชาย',
      groupB: 'หญิง',
      rows: [
        { id: 'h1', label: 'เล่นกีฬา', a: 18, b: 8 },
        { id: 'h2', label: 'ฟังเพลง/ดูหนัง', a: 10, b: 16 },
        { id: 'h3', label: 'เล่นเกม', a: 15, b: 5 },
        { id: 'h4', label: 'อ่านหนังสือ', a: 4, b: 12 },
        { id: 'h5', label: 'วาดรูป/งานฝีมือ', a: 3, b: 9 }
      ]
    },
    commute: {
      title: 'ช่องทางเดินทางมาโรงเรียน',
      groupA: 'ม.ต้น',
      groupB: 'ม.ปลาย',
      rows: [
        { id: 'c1', label: 'รถจักรยานยนต์', a: 12, b: 28 },
        { id: 'c2', label: 'ผู้ปกครองมาส่ง', a: 26, b: 14 },
        { id: 'c3', label: 'รถรับส่งนักเรียน', a: 22, b: 16 },
        { id: 'c4', label: 'รถโดยสารประจำทาง', a: 8, b: 14 },
        { id: 'c5', label: 'เดินเท้า/จักรยาน', a: 6, b: 4 }
      ]
    },
    satisfaction: {
      title: 'ผลสำรวจความพึงพอใจกิจกรรมวิชาการ',
      groupA: 'นักเรียน',
      groupB: 'ครู',
      rows: [
        { id: 's1', label: 'มากที่สุด', a: 42, b: 14 },
        { id: 's2', label: 'มาก', a: 36, b: 10 },
        { id: 's3', label: 'ปานกลาง', a: 14, b: 4 },
        { id: 's4', label: 'น้อย', a: 8, b: 2 }
      ]
    }
  })
};
