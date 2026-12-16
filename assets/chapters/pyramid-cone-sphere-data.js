function lessonData() {
  const PRESETS = {
    pyramid: [
      { label: 'a=6, h=4', sub: '3-4-5', a: 6, h: 4 },
      { label: 'a=12, h=8', sub: '6-8-10', a: 12, h: 8 },
      { label: 'a=10, h=12', sub: '5-12-13', a: 10, h: 12 }
    ],
    cone: [
      { label: 'r=3, h=4', sub: '3-4-5', r: 3, h: 4 },
      { label: 'r=6, h=8', sub: '6-8-10', r: 6, h: 8 },
      { label: 'r=5, h=12', sub: '5-12-13', r: 5, h: 12 }
    ],
    sphere: [
      { label: 'r = 3', sub: 'เลขลงตัว', r: 3 },
      { label: 'r = 6', sub: 'คูณสอง', r: 6 },
      { label: 'r = 7', sub: 'ใช้ 22/7', r: 7 }
    ]
  };
  return {PRESETS};
}
