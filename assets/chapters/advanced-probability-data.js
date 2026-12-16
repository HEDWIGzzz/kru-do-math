// Each exercise receives fresh data when it resets.
const lessonExamples = {
  combState: () => ({
    scen: 'balls',
    red: 4,
    blue: 3,
    green: 2,
    ballR: 3,
    cardR: 3,
    men: 5,
    women: 4,
    commR: 3,
    eventKey: 'atLeast1Red',
    kVal: 2,
    trials: 0,
    hits: 0,
    history: [],
    lastSample: null,
    lastHit: null
  }),
  EVENT_DEFS: () => ({
    balls: [
      { key: 'atLeast1Red', label: 'ได้ลูกบอลสีแดงอย่างน้อย 1 ลูก' },
      { key: 'exactRed', label: 'ได้ลูกบอลสีแดงพอดี k ลูก', needsK: true, kLabel: 'จำนวนสีแดงที่ต้องการ (k)' },
      { key: 'allSame', label: 'ได้ลูกบอลสีเดียวกันทั้งหมด' },
      { key: 'noRed', label: 'ไม่ได้ลูกบอลสีแดงเลย' }
    ],
    cards: [
      { key: 'atLeast1Ace', label: 'ได้ไพ่ Ace อย่างน้อย 1 ใบ' },
      { key: 'allHearts', label: 'ได้ไพ่โพแดง (♥) ทุกใบ' },
      { key: 'atLeast1Face', label: 'ได้ไพ่หน้าคน (J, Q, K) อย่างน้อย 1 ใบ' },
      { key: 'allRedCards', label: 'ได้ไพ่สีแดง (♥, ♦) ทุกใบ' }
    ],
    committee: [
      { key: 'atLeast1Woman', label: 'มีนักเรียนหญิงอย่างน้อย 1 คน' },
      { key: 'exactWomen', label: 'มีนักเรียนหญิงพอดี k คน', needsK: true, kLabel: 'จำนวนนักเรียนหญิง (k)' },
      { key: 'bothGenders', label: 'มีทั้งชายและหญิงอย่างน้อยเพศละ 1 คน' },
      { key: 'allMen', label: 'ได้นักเรียนชายทั้งหมด' }
    ]
  }),
  combSliderMap: () => ([
    ['sl-red', 'red'],
    ['sl-blue', 'blue'],
    ['sl-green', 'green'],
    ['sl-ball-r', 'ballR'],
    ['sl-card-r', 'cardR'],
    ['sl-men', 'men'],
    ['sl-women', 'women'],
    ['sl-comm-r', 'commR'],
    ['sl-comb-k', 'kVal']
  ]),
  vennState: () => ({
    pA: 0.50,
    pB: 0.45,
    pAB: 0.20,
    mutuallyExclusive: false,
    region: 'union'
  }),
  quizState: () => ({
    cat: 'all',
    qNum: 0,
    score: 0,
    answered: 0,
    current: null,
    selectedIdx: -1,
    revealed: false
  })
};
