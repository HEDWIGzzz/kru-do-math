// Each exercise receives fresh data when it resets.
const lessonExamples = {
  PRESETS: () => ({
    default: {
      U: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10',
      A: '1, 2, 3, 4, 5',
      B: '4, 5, 6, 7',
      C: '2, 5, 7, 8'
    },
    prime_even: {
      U: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10',
      A: '2, 4, 6, 8, 10',
      B: '2, 3, 5, 7',
      C: '1, 3, 5, 7, 9'
    },
    disjoint: {
      U: '1, 2, 3, 4, 5, 6, 7, 8',
      A: '1, 2, 3',
      B: '5, 6, 7',
      C: '3, 4, 8'
    },
    subset: {
      U: '1, 2, 3, 4, 5, 6, 7, 8',
      A: '1, 2, 3, 4, 5',
      B: '2, 4',
      C: '4, 6, 7'
    }
  }),
  OPS_2: () => ([
    { id: 'A_union_B', tex: 'A \\cup B', regions: ['10', '11', '01'] },
    { id: 'A_inter_B', tex: 'A \\cap B', regions: ['11'] },
    { id: 'A_minus_B', tex: 'A - B', regions: ['10'] },
    { id: 'B_minus_A', tex: 'B - A', regions: ['01'] },
    { id: 'A_comp', tex: "A'", regions: ['00', '01'] },
    { id: 'B_comp', tex: "B'", regions: ['00', '10'] },
    { id: 'union_comp', tex: "(A \\cup B)'", regions: ['00'] },
    { id: 'inter_comp', tex: "(A \\cap B)'", regions: ['00', '10', '01'] },
    { id: 'dm1_rhs', tex: "A' \\cap B'", regions: ['00'] },
    { id: 'dm2_rhs', tex: "A' \\cup B'", regions: ['00', '10', '01'] },
    { id: 'only_A', tex: 'A', regions: ['10', '11'] },
    { id: 'only_B', tex: 'B', regions: ['01', '11'] }
  ]),
  OPS_3: () => ([
    { id: '3_union', tex: 'A \\cup B \\cup C', regions: ['100', '010', '001', '110', '101', '011', '111'] },
    { id: '3_inter', tex: 'A \\cap B \\cap C', regions: ['111'] },
    { id: '3_ab', tex: 'A \\cap B', regions: ['110', '111'] },
    { id: '3_a_only', tex: 'A - (B \\cup C)', regions: ['100'] },
    { id: '3_ab_c', tex: '(A \\cup B) \\cap C', regions: ['101', '011', '111'] },
    { id: '3_ab_notc', tex: "(A \\cap B) \\cap C'", regions: ['110'] },
    { id: '3_outside', tex: "(A \\cup B \\cup C)'", regions: ['000'] },
    { id: '3_exact2', tex: '\\text{อยู่ในเซตพอดี } 2 \\text{ เซต}', regions: ['110', '101', '011'] }
  ])
};
