// Each exercise receives fresh data when it resets.
const lessonExamples = {
  triState: () => ({
    k: 1.50,
    angA: 55,
    angB: 65,
    base: 6.0,
    orient: 'normal', // normal | rotate | flip
    highlight: 'all' // all | pairA | pairB | pairC
  }),
  shadowState: () => ({
    method: 'shadow', // shadow | mirror
    obj: 'tree', // tree | flag
    H: 6.0,
    h: 1.5,
    s: 2.0,
    hideH: false
  })
};
