// Each exercise receives fresh data when it resets.
const lessonExamples = {
  PRESETS: () => ({
    exam_ab: {
      a: [42, 48, 52, 55, 58, 60, 62, 65, 68, 72, 78],
      b: [30, 35, 40, 45, 50, 62, 70, 78, 84, 90, 95],
      la: 'ห้อง ม.3/1 (ชุด A)',
      lb: 'ห้อง ม.3/2 (ชุด B)',
      showB: true
    },
    reading: {
      a: [15, 20, 22, 25, 30, 32, 35, 38, 40, 45],
      b: [25, 30, 35, 38, 42, 45, 48, 50, 55, 60],
      la: 'สัปดาห์ที่ 1 (นาที)',
      lb: 'สัปดาห์ที่ 2 (นาที)',
      showB: true
    },
    skew: {
      a: [20, 32, 40, 46, 50, 54, 60, 68, 80],
      b: [12, 15, 18, 20, 22, 26, 35, 52, 75, 92],
      la: 'ข้อมูลสมมาตร',
      lb: 'ข้อมูลเบ้ขวา',
      showB: true
    },
    single: {
      a: [12, 15, 18, 20, 21, 24, 26, 28, 30, 34, 38],
      b: [15, 18, 22, 25, 28, 30, 35],
      la: 'คะแนนเก็บ (N = 11)',
      lb: 'ชุดข้อมูล B',
      showB: false
    }
  }),
  quizState: () => ({
    filter: 'all',
    current: null,
    selectedIdx: null,
    revealed: false,
    correctCount: 0,
    totalAnswered: 0
  })
};
