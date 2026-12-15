function lessonData() {
  var PRESETS = {
    t1: [
      { label: '6x² + 9x', k: 3, a: 2, b: 3, hasVar: true },
      { label: '4x + 12', k: 4, a: 1, b: 3, hasVar: false },
      { label: '5x² − 10x', k: 5, a: 1, b: -2, hasVar: true },
      { label: '8x² + 12x', k: 4, a: 2, b: 3, hasVar: true },
      { label: '6x − 18', k: 6, a: 1, b: -3, hasVar: false }
    ],
    t2_a1: [
      { label: 'x² + 5x + 6', a: 1, b: 5, c: 6 },
      { label: 'x² + 7x + 12', a: 1, b: 7, c: 12 },
      { label: 'x² − 5x + 6', a: 1, b: -5, c: 6 },
      { label: 'x² + 2x − 8', a: 1, b: 2, c: -8 },
      { label: 'x² − x − 12', a: 1, b: -1, c: -12 }
    ],
    t2_anot1: [
      { label: '2x² + 7x + 3', a: 2, b: 7, c: 3 },
      { label: '2x² + 5x + 2', a: 2, b: 5, c: 2 },
      { label: '3x² − 7x + 2', a: 3, b: -7, c: 2 },
      { label: '2x² + 5x − 3', a: 2, b: 5, c: -3 },
      { label: '4x² + 4x − 3', a: 4, b: 4, c: -3 }
    ],
    t3: [
      { label: 'x² + 6x + 9', sign: '+', k: 1, aVis: 5, b: 3 },
      { label: 'x² + 8x + 16', sign: '+', k: 1, aVis: 5, b: 4 },
      { label: 'x² − 10x + 25', sign: '-', k: 1, aVis: 7, b: 5 },
      { label: '4x² + 12x + 9', sign: '+', k: 2, aVis: 5, b: 3 },
      { label: '9x² − 24x + 16', sign: '-', k: 3, aVis: 7, b: 4 }
    ],
    t4: [
      { label: 'x² − 9', k: 1, aVis: 7, b: 3 },
      { label: 'x² − 25', k: 1, aVis: 8, b: 5 },
      { label: '4x² − 9', k: 2, aVis: 7, b: 3 },
      { label: '9x² − 16', k: 3, aVis: 8, b: 4 },
      { label: '16x² − 25', k: 4, aVis: 9, b: 5 }
    ]
  };
  return {PRESETS};
}
