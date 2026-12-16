// Each exercise receives fresh data when it resets.
const lessonExamples = {
  PRESETS: () => ({
    tri1: [
      { label: 'A', x: 1, y: 2 },
      { label: 'B', x: 4, y: 2 },
      { label: 'C', x: 2, y: 5 }
    ],
    triRight: [
      { label: 'A', x: -4, y: 1 },
      { label: 'B', x: -1, y: 1 },
      { label: 'C', x: -4, y: 4 }
    ],
    triCross: [
      { label: 'A', x: -2, y: 1 },
      { label: 'B', x: 2, y: 1 },
      { label: 'C', x: 0, y: 4 }
    ],
    quad: [
      { label: 'A', x: 1, y: 1 },
      { label: 'B', x: 4, y: 1 },
      { label: 'C', x: 4, y: 3 },
      { label: 'D', x: 2, y: 4 }
    ]
  }),
  quizState: () => ({
    filter: 'all',
    count: 0,
    correctCount: 0,
    answeredTotal: 0,
    revealed: false,
    selectedOptIdx: -1,
    current: null
  })
};
