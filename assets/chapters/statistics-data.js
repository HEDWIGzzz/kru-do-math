function lessonData() {
  var DOT_PRESETS = {
    scores: {
      label: 'คะแนนสอบ (เต็ม 20)',
      unit: 'คะแนน',
      minAxis: 10,
      maxAxis: 20,
      data: [12, 14, 15, 15, 16, 16, 16, 17, 18, 18, 19, 20]
    },
    heights: {
      label: 'ส่วนสูง (ซม.)',
      unit: 'ซม.',
      minAxis: 150,
      maxAxis: 164,
      data: [152, 154, 155, 155, 156, 156, 156, 157, 158, 159, 160, 162]
    },
    ages: {
      label: 'อายุสมาชิกชมรม (ปี)',
      unit: 'ปี',
      minAxis: 12,
      maxAxis: 18,
      data: [13, 13, 14, 14, 14, 14, 15, 15, 15, 16, 16, 17]
    }
  };

  var STEM_PRESETS = {
    scores: {
      label: 'คะแนนสอบ ม.2',
      unit: 'คะแนน',
      nameA: 'ห้อง ม.2/1',
      nameB: 'ห้อง ม.2/2',
      dataA: [52, 55, 58, 61, 64, 64, 67, 70, 72, 75, 78, 82, 85],
      dataB: [54, 59, 62, 65, 68, 71, 73, 76, 76, 80, 84, 88, 91]
    },
    weight: {
      label: 'น้ำหนักนักเรียน (กก.)',
      unit: 'กก.',
      nameA: 'กลุ่มชาย',
      nameB: 'กลุ่มหญิง',
      dataA: [44, 48, 51, 53, 55, 58, 60, 62, 65, 68],
      dataB: [38, 41, 43, 45, 45, 48, 50, 52, 54, 57]
    },
    reading: {
      label: 'เวลาอ่านหนังสือ (นาที)',
      unit: 'นาที',
      nameA: 'สัปดาห์ที่ 1',
      nameB: 'สัปดาห์ที่ 2',
      dataA: [20, 25, 28, 30, 32, 35, 35, 40, 42, 48],
      dataB: [25, 30, 34, 36, 40, 42, 45, 48, 50, 55]
    }
  };

  var HIST_PRESETS = {
    midterm: {
      label: 'คะแนนสอบกลางภาค (n=24)',
      unit: 'คะแนน',
      binWidth: 5,
      data: [52, 54, 56, 58, 59, 60, 61, 62, 63, 64, 65, 66, 66, 67, 68, 69, 70, 71, 72, 74, 76, 78, 81, 84]
    },
    commute: {
      label: 'เวลาเดินทางมา รร. (นาที)',
      unit: 'นาที',
      binWidth: 5,
      data: [5, 7, 8, 9, 10, 11, 12, 12, 13, 14, 15, 16, 18, 19, 21, 23, 25, 28, 32, 36]
    },
    height: {
      label: 'ส่วนสูงนักเรียน (ซม.)',
      unit: 'ซม.',
      binWidth: 4,
      data: [148, 150, 151, 152, 153, 154, 155, 155, 156, 157, 158, 158, 159, 160, 161, 162, 164, 165, 167, 170]
    }
  };

  var CENTRAL_PRESETS = {
    quiz: {
      label: 'คะแนนควิซ (เต็ม 10)',
      unit: 'คะแนน',
      minAxis: 0,
      maxAxis: 24,
      outlierVal: 22,
      data: [4, 5, 6, 6, 6, 7, 8]
    },
    saving: {
      label: 'เงินออมรายวัน (บาท)',
      unit: 'บาท',
      minAxis: 10,
      maxAxis: 120,
      outlierVal: 110,
      step: 5,
      data: [20, 25, 30, 30, 30, 35, 40]
    },
    books: {
      label: 'หนังสือที่อ่าน/เทอม (เล่ม)',
      unit: 'เล่ม',
      minAxis: 0,
      maxAxis: 20,
      outlierVal: 18,
      data: [2, 3, 4, 4, 5, 6]
    }
  };
  return {DOT_PRESETS, STEM_PRESETS, HIST_PRESETS, CENTRAL_PRESETS};
}
