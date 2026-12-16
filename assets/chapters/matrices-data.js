// Each exercise receives fresh data when it resets.
const lessonExamples = {
  geoPresets: () => ({
    identity: { a: 1, b: 0, c: 0, d: 1 },
    scale: { a: 2, b: 0, c: 0, d: 1.5 },
    rot45: { a: 0.71, b: -0.71, c: 0.71, d: 0.71 },
    rot90: { a: 0, b: -1, c: 1, d: 0 },
    reflectX: { a: 1, b: 0, c: 0, d: -1 },
    reflectDiag: { a: 0, b: 1, c: 1, d: 0 },
    shear: { a: 1, b: 1.25, c: 0, d: 1 },
    singular: { a: 2, b: 1, c: 1, d: 0.5 }
  })
};
