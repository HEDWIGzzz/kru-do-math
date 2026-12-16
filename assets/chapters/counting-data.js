// Each exercise receives fresh data when it resets.
const lessonExamples = {
  treePresets: () => ({
    outfit: {
      labels: ['ขั้นที่ 1 (เสื้อ)', 'ขั้นที่ 2 (กางเกง)', 'ขั้นที่ 3 (รองเท้า)'],
      items: [
        ['ส1', 'ส2', 'ส3', 'ส4'],
        ['ก1', 'ก2', 'ก3', 'ก4'],
        ['ร1', 'ร2', 'ร3']
      ],
      stages: 3,
      counts: [3, 2, 2]
    },
    code: {
      labels: ['หลักร้อย', 'หลักสิบ', 'หลักหน่วย'],
      items: [
        ['1', '2', '3', '4'],
        ['1', '2', '3', '4'],
        ['1', '2', '3', '4']
      ],
      stages: 3,
      counts: [3, 3, 2]
    },
    route: {
      labels: ['เส้นทาง A → B', 'เส้นทาง B → C', 'เส้นทาง C → D'],
      items: [
        ['สาย1', 'สาย2', 'สาย3', 'สาย4'],
        ['ทางA', 'ทางB', 'ทางC', 'ทางD'],
        ['สะพาน1', 'สะพาน2', 'สะพาน3']
      ],
      stages: 2,
      counts: [3, 3, 2]
    },
    menu: {
      labels: ['จานหลัก', 'เครื่องดื่ม', 'ของหวาน'],
      items: [
        ['ข้าวผัด', 'ก๋วยเตี๋ยว', 'กะเพรา', 'ราดหน้า'],
        ['น้ำเปล่า', 'ชาเย็น', 'น้ำส้ม', 'นมสด'],
        ['ไอติม', 'เค้ก', 'ผลไม้']
      ],
      stages: 2,
      counts: [3, 3, 2]
    }
  }),
  treeState: () => ({
    rule: 'mult',
    preset: 'outfit',
    codeRep: 'allow',
    stages: 3,
    c1: 3,
    c2: 2,
    c3: 2,
    selectedLeaf: -1
  }),
  pcSets: () => ({
    letters: ['A', 'B', 'C', 'D', 'E', 'F'],
    numbers: ['1', '2', '3', '4', '5', '6'],
    emoji: ['★', '●', '▲', '■', '◆', '♣']
  }),
  quizState: () => ({
    cat: 'all',
    current: null,
    revealed: false,
    hintShown: false,
    count: 0,
    solved: 0
  })
};
