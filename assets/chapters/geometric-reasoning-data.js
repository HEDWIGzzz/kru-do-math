function lessonData(mathSpan) {
  const FOUNDATIONS = [
    {
      title: 'คำอนิยาม (Undefined Terms)',
      desc: 'คำพื้นฐานในเรขาคณิตที่ทุกคนเข้าใจความหมายตรงกันโดยไม่ต้องให้ความหมายหรือคำจำกัดความ เพื่อใช้เป็นจุดตั้งต้นในการสร้างคำอื่น ๆ',
      examples: [
        'จุด (Point), เส้นตรง (Line), ระนาบ (Plane)',
        'การอยู่บน (On), การอยู่ระหว่าง (Between)'
      ],
      note: 'เปรียบเหมือน “ตัวอักษรพื้นฐาน” ที่ใช้ประกอบเป็นคำศัพท์ใหม่ในระบบเรขาคณิต'
    },
    {
      title: 'บทนิยาม (Definitions)',
      desc: 'ข้อความที่ให้ความหมายของคำศัพท์ทางคณิตศาสตร์อย่างชัดเจนและรัดกุม โดยอาศัยคำอนิยามหรือบทนิยามที่มีอยู่ก่อนแล้ว',
      examples: [
        `รูปสามเหลี่ยมหน้าจั่ว คือ รูปสามเหลี่ยมที่มีด้านยาวเท่ากันอย่างน้อยสองด้าน`,
        `ส่วนของเส้นตรง ${mathSpan('\\overline{AB}')} คือ ส่วนหนึ่งของเส้นตรงที่มีจุดปลายสองจุดคือจุด ${mathSpan('A')} และ ${mathSpan('B')}`
      ],
      note: 'บทนิยามสามารถใช้ได้ทั้งไปและกลับ (มีลักษณะเป็นประโยค “ก็ต่อเมื่อ”)'
    },
    {
      title: 'สัจพจน์ (Axioms / Postulates)',
      desc: 'ข้อความที่ยอมรับร่วมกันว่าเป็นจริงโดยไม่ต้องพิสูจน์ เพื่อใช้เป็นฐานอ้างอิงในการพิสูจน์ข้อความอื่น ๆ ต่อไป',
      examples: [
        'มีเส้นตรงเพียงเส้นเดียวเท่านั้นที่ผ่านจุดสองจุดที่กำหนดให้',
        'เส้นตรงสองเส้นที่ตัดกันจะตัดกันที่จุดเพียงจุดเดียวเท่านั้น'
      ],
      note: 'หากไม่มีสัจพจน์ การพิสูจน์จะย้อนเหตุผลกลับไปอย่างไม่มีที่สิ้นสุด'
    },
    {
      title: 'ทฤษฎีบท (Theorems)',
      desc: 'ข้อความทางคณิตศาสตร์ที่ได้รับการพิสูจน์แล้วว่าเป็นจริง โดยใช้การให้เหตุผลแบบนิรนัยจากคำอนิยาม บทนิยาม สัจพจน์ หรือทฤษฎีบทก่อนหน้า',
      examples: [
        'มุมที่ฐานของรูปสามเหลี่ยมหน้าจั่วมีขนาดเท่ากัน',
        'เส้นทแยงมุมของรูปสี่เหลี่ยมด้านขนานแบ่งครึ่งซึ่งกันและกัน'
      ],
      note: 'เมื่อพิสูจน์เป็นทฤษฎีบทแล้ว สามารถนำไปอ้างอิงเพื่อพิสูจน์สมบัติขั้นสูงต่อไปได้'
    }
  ];

  const SORT_QUIZ = [
    {
      text: '“จุด เส้นตรง และระนาบ”',
      ans: 0,
      explain: 'เป็นคำอนิยาม เพราะเป็นคำพื้นฐานในเรขาคณิตที่ตกลงเข้าใจตรงกันโดยไม่นิยาม'
    },
    {
      text: '“มีเส้นตรงเพียงเส้นเดียวเท่านั้นที่ผ่านจุดสองจุดที่กำหนดให้”',
      ans: 2,
      explain: 'เป็นสัจพจน์ทางเรขาคณิต เพราะยอมรับว่าเป็นจริงโดยไม่ต้องพิสูจน์'
    },
    {
      text: '“รูปสี่เหลี่ยมด้านขนาน คือ รูปสี่เหลี่ยมที่มีด้านตรงข้ามขนานกันสองคู่”',
      ans: 1,
      explain: 'เป็นบทนิยาม เพราะให้ความหมายที่ชัดเจนของคำว่า “รูปสี่เหลี่ยมด้านขนาน”'
    },
    {
      text: '“ขนาดของมุมภายนอกของรูปสามเหลี่ยมเท่ากับผลบวกของขนาดมุมภายในที่ไม่ใช่ประชิด”',
      ans: 3,
      explain: 'เป็นทฤษฎีบท เพราะต้องพิสูจน์จากสมบัติมุมตรงและผลรวมมุมภายในของรูปสามเหลี่ยม'
    },
    {
      text: '“มุมฉาก คือ มุมที่มีขนาดเท่ากับ 90 องศา”',
      ans: 1,
      explain: 'เป็นบทนิยาม เพราะระบุความหมายของคำว่ามุมฉากอย่างชัดเจน'
    },
    {
      text: '“ถ้าเส้นตรงสองเส้นขนานกันและมีเส้นตัด แล้วมุมแย้งมีขนาดเท่ากัน”',
      ans: 3,
      explain: 'เป็นทฤษฎีบททางเรขาคณิตเกี่ยวกับเส้นขนานที่สามารถพิสูจน์ได้'
    }
  ];

  const CONDITIONALS = [
    {
      short: '1. สามเหลี่ยมด้านเท่า',
      p: `${mathSpan('\\triangle ABC')} เป็นรูปสามเหลี่ยมด้านเท่า`,
      q: `${mathSpan('\\triangle ABC')} เป็นรูปสามเหลี่ยมหน้าจั่ว`,
      forwardTrue: true,
      forwardExplain: 'เป็นจริง เพราะสามเหลี่ยมด้านเท่ามีด้านเท่ากันทั้ง 3 ด้าน จึงมีด้านเท่ากันอย่างน้อย 2 ด้านตามบทนิยามสามเหลี่ยมหน้าจั่ว',
      converseTrue: false,
      converseExplain: 'เป็นเท็จ! ตัวอย่างโต้แย้ง: รูปสามเหลี่ยมหน้าจั่วที่มีด้านยาว 5, 5 และ 3 หน่วย ไม่ใช่รูปสามเหลี่ยมด้านเท่า',
      svgType: 'tri_iso'
    },
    {
      short: '2. สี่เหลี่ยมจัตุรัส',
      p: 'รูปสี่เหลี่ยมนี้เป็นรูปสี่เหลี่ยมจัตุรัส',
      q: 'รูปสี่เหลี่ยมนี้เป็นรูปสี่เหลี่ยมผืนผ้า',
      forwardTrue: true,
      forwardExplain: 'เป็นจริง เพราะรูปสี่เหลี่ยมจัตุรัสมีมุมทุกมุมเป็นมุมฉาก ตรงตามบทนิยามรูปสี่เหลี่ยมผืนผ้า',
      converseTrue: false,
      converseExplain: 'เป็นเท็จ! ตัวอย่างโต้แย้ง: รูปสี่เหลี่ยมผืนผ้ากว้าง 3 หน่วย ยาว 6 หน่วย มีมุมฉากทุกมุมแต่ด้านไม่เท่ากันทุกด้าน',
      svgType: 'rect_sq'
    },
    {
      short: '3. เส้นขนานกับมุมแย้ง',
      p: `เส้นตรง ${mathSpan('\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}')} และมีเส้นตัด`,
      q: `มุมแย้งมีขนาดเท่ากัน (${mathSpan('\\angle 1 = \\angle 2')})`,
      forwardTrue: true,
      forwardExplain: 'เป็นจริง ตามทฤษฎีบทเส้นขนานและมุมแย้ง',
      converseTrue: true,
      converseExplain: 'เป็นจริงเช่นกัน! เมื่อทั้งประโยคเงื่อนไขและบทกลับเป็นจริง สามารถเขียนเป็นประโยค “ก็ต่อเมื่อ” (' + mathSpan('p \\leftrightarrow q') + ') ได้',
      svgType: 'parallel_alt'
    },
    {
      short: '4. มุมฉากสองมุม',
      p: `${mathSpan('\\angle A')} และ ${mathSpan('\\angle B')} ต่างเป็นมุมฉาก`,
      q: `${mathSpan('\\angle A = \\angle B')}`,
      forwardTrue: true,
      forwardExplain: 'เป็นจริง เพราะมุมฉากทุกมุมมีขนาด 90° เท่ากัน',
      converseTrue: false,
      converseExplain: 'เป็นเท็จ! ตัวอย่างโต้แย้ง: มุมขนาด 45° สองมุมมีขนาดเท่ากัน แต่ไม่ใช่มุมฉาก',
      svgType: 'angle_45'
    },
    {
      short: '5. เท่ากันทุกประการกับพื้นที่',
      p: `${mathSpan('\\triangle ABC \\cong \\triangle DEF')}`,
      q: `${mathSpan('\\triangle ABC')} และ ${mathSpan('\\triangle DEF')} มีพื้นที่เท่ากัน`,
      forwardTrue: true,
      forwardExplain: 'เป็นจริง เพราะรูปที่เท่ากันทุกประการสามารถทับกันได้สนิท จึงมีพื้นที่เท่ากันเสมอ',
      converseTrue: false,
      converseExplain: 'เป็นเท็จ! ตัวอย่างโต้แย้ง: สามเหลี่ยมฐาน 6 สูง 4 กับฐาน 8 สูง 3 มีพื้นที่ 12 ตร.หน่วยเท่ากัน แต่ไม่เท่ากันทุกประการ',
      svgType: 'area_tri'
    }
  ];

  /* ================= Curriculum Data: 4.2 Constructions ================= */
  const CONSTRUCTIONS = {
    bisect_angle: {
      title: '(ก) การแบ่งครึ่งมุม ∠ABC ด้วยวงเวียนและสันตรง',
      badge: 'ด.ด.ด. (SSS)',
      steps: [
        { title: 'กำหนดมุม ∠ABC', desc: 'มีแขนของมุมคือรังสี BA และ BC ต้องการสร้างรังสีแบ่งครึ่งมุม', tool: 'จุดเริ่มต้น' },
        { title: 'เขียนส่วนโค้งตัดแขนทั้งสอง', desc: 'ใช้จุด B เป็นจุดศูนย์กลาง กางวงเวียนรัศมีพอเหมาะ วาดส่วนโค้งตัด BA ที่ D และตัด BC ที่ E', tool: 'วงเวียน (จุดหมุน B)' },
        { title: 'เขียนส่วนโค้งจากจุด D', desc: 'ใช้จุด D เป็นจุดศูนย์กลาง กางวงเวียนรัศมีเท่าเดิม (หรือมากกว่าระยะครึ่ง DE) วาดส่วนโค้งภายในมุม', tool: 'วงเวียน (จุดหมุน D)' },
        { title: 'เขียนส่วนโค้งจากจุด E ตัดกันที่ F', desc: 'ใช้จุด E เป็นจุดศูนย์กลาง รัศมีเท่าขั้นที่ 3 วาดส่วนโค้งตัดส่วนโค้งเดิมที่จุด F', tool: 'วงเวียน (จุดหมุน E)' },
        { title: 'ลากรังสี BF แบ่งครึ่งมุม', desc: 'ใช้สันตรงลากรังสี BF จะได้ ∠ABF = ∠CBF แบ่งครึ่งมุม ABC พอดี', tool: 'สันตรง (Straightedge)' }
      ],
      proofHtml: `
        <p style="margin:0 0 0.45rem;">ลากเส้นประเชื่อม ${mathSpan('\\overline{DF}')} และ ${mathSpan('\\overline{EF}')} พิจารณา ${mathSpan('\\triangle BDF')} และ ${mathSpan('\\triangle BEF')}:</p>
        <ol style="margin:0; padding-left:1.25rem; font-size:0.92em;">
          <li>${mathSpan('\\overline{BD} = \\overline{BE}')} (รัศมีของส่วนโค้งเดียวกันในขั้นที่ 2)</li>
          <li>${mathSpan('\\overline{DF} = \\overline{EF}')} (รัศมีเท่ากันในขั้นที่ 3 และ 4)</li>
          <li>${mathSpan('\\overline{BF} = \\overline{BF}')} (ด้านร่วมของรูปสามเหลี่ยมทั้งสอง)</li>
        </ol>
        <p style="margin:0.5rem 0 0; font-weight:700; color:var(--emerald);">
          ดังนั้น ${mathSpan('\\triangle BDF \\cong \\triangle BEF')} แบบ ด.ด.ด. ส่งผลให้มุมคู่สมนัย ${mathSpan('\\angle DBF = \\angle EBF')}
        </p>
      `
    },
    perp_bisector: {
      title: '(ข) การแบ่งครึ่งและตั้งฉากส่วนของเส้นตรง AB',
      badge: 'ด.ด.ด. → ด.ม.ด.',
      steps: [
        { title: 'กำหนดส่วนของเส้นตรง AB', desc: 'มีส่วนของเส้นตรง AB ต้องการสร้างเส้นแบ่งครึ่งและตั้งฉากที่จุดกึ่งกลาง M', tool: 'จุดเริ่มต้น' },
        { title: 'วาดส่วนโค้งบน-ล่างจากจุด A', desc: 'ใช้ A เป็นจุดศูนย์กลาง กางวงเวียนรัศมีมากกว่าครึ่งหนึ่งของ AB วาดส่วนโค้งด้านบนและด้านล่าง', tool: 'วงเวียน (จุดหมุน A)' },
        { title: 'วาดส่วนโค้งบน-ล่างจากจุด B', desc: 'ใช้ B เป็นจุดศูนย์กลาง รัศมีเท่าเดิม วาดส่วนโค้งตัดกับส่วนโค้งเดิมที่จุด C และ D', tool: 'วงเวียน (จุดหมุน B)' },
        { title: 'ลากเส้นตรง CD ตัด AB ที่ M', desc: 'ใช้สันตรงลากเส้นตรงผ่านจุด C และ D ตัดกับ AB ที่จุด M', tool: 'สันตรง (Straightedge)' },
        { title: 'ได้เส้นแบ่งครึ่งและตั้งฉาก', desc: 'จะได้ AM = BM และ CD ⊥ AB (มุมที่จุด M เป็น 90°)', tool: 'ตรวจสอบสมบัติ' }
      ],
      proofHtml: `
        <p style="margin:0 0 0.45rem;">เชื่อม ${mathSpan('\\overline{AC}, \\overline{BC}, \\overline{AD}, \\overline{BD}')}:</p>
        <ol style="margin:0; padding-left:1.25rem; font-size:0.92em;">
          <li>${mathSpan('\\triangle ACD \\cong \\triangle BCD')} แบบ <strong>ด.ด.ด.</strong> (รัศมีเท่ากันและ ${mathSpan('\\overline{CD}')} เป็นด้านร่วม) ทำให้ ${mathSpan('\\angle ACM = \\angle BCM')}</li>
          <li>พิจารณา ${mathSpan('\\triangle ACM')} และ ${mathSpan('\\triangle BCM')}: มี ${mathSpan('\\overline{AC}=\\overline{BC}')}, ${mathSpan('\\angle ACM=\\angle BCM')}, และ ${mathSpan('\\overline{CM}')} ร่วมกัน</li>
          <li>ดังนั้น ${mathSpan('\\triangle ACM \\cong \\triangle BCM')} แบบ <strong>ด.ม.ด.</strong></li>
        </ol>
        <p style="margin:0.5rem 0 0; font-weight:700; color:var(--emerald);">
          ได้ ${mathSpan('\\overline{AM} = \\overline{BM}')} และ ${mathSpan('\\angle AMC = \\angle BMC = 90^\\circ')} นั่นคือ ${mathSpan('\\overleftrightarrow{CD} \\perp \\overline{AB}')}
        </p>
      `
    },
    parallel_line: {
      title: '(ค) การสร้างเส้นขนานผ่านจุด P (สร้างมุมแย้งเท่ากัน)',
      badge: 'ด.ด.ด. → มุมแย้ง',
      steps: [
        { title: 'กำหนดเส้นตรง AB และจุด P', desc: 'ลากเส้นตัดตรงผ่านจุด P ตัดกับเส้นตรง AB ที่จุด Q เกิดมุม ∠PQB', tool: 'สันตรง (เส้นตัด PQ)' },
        { title: 'วาดส่วนโค้งอ้างอิงที่จุด Q', desc: 'ใช้ Q เป็นจุดศูนย์กลาง กางวงเวียนรัศมี r วาดส่วนโค้งตัด QP ที่ D และตัด QB ที่ E', tool: 'วงเวียน (จุดหมุน Q)' },
        { title: 'วาดส่วนโค้งรัศมีเท่าเดิมที่จุด P', desc: 'ใช้ P เป็นจุดศูนย์กลาง รัศมี r เท่าเดิม วาดส่วนโค้งตัดเส้นตัด PQ ที่จุด F (ฝั่งแย้ง)', tool: 'วงเวียน (จุดหมุน P)' },
        { title: 'วัดความกว้าง DE มาตัดที่จุด G', desc: 'กางวงเวียนเท่ากับระยะ DE แล้วใช้จุด F เป็นจุดศูนย์กลาง วาดส่วนโค้งตัดที่จุด G', tool: 'วงเวียน (วัดระยะ DE)' },
        { title: 'ลากเส้นตรง PG ขนานกับ AB', desc: 'ใช้สันตรงลากเส้นตรงผ่าน P และ G จะได้มุมแย้ง ∠FPG = ∠DQE ดังนั้น PG ∥ AB', tool: 'สันตรง (Straightedge)' }
      ],
      proofHtml: `
        <p style="margin:0 0 0.45rem;">เชื่อม ${mathSpan('\\overline{DE}')} และ ${mathSpan('\\overline{FG}')} พิจารณา ${mathSpan('\\triangle QDE')} และ ${mathSpan('\\triangle PFG')}:</p>
        <ol style="margin:0; padding-left:1.25rem; font-size:0.92em;">
          <li>${mathSpan('\\overline{QD} = \\overline{PF}')} และ ${mathSpan('\\overline{QE} = \\overline{PG}')} (รัศมีวงเวียนเท่ากันจากขั้นที่ 2–3)</li>
          <li>${mathSpan('\\overline{DE} = \\overline{FG}')} (วัดความกว้างด้วยวงเวียนเท่ากันในขั้นที่ 4)</li>
          <li>ดังนั้น ${mathSpan('\\triangle QDE \\cong \\triangle PFG')} แบบ <strong>ด.ด.ด.</strong></li>
        </ol>
        <p style="margin:0.5rem 0 0; font-weight:700; color:var(--emerald);">
          ได้มุมแย้ง ${mathSpan('\\angle FPG = \\angle DQE')} ดังนั้น ${mathSpan('\\overleftrightarrow{PG} \\parallel \\overleftrightarrow{AB}')}
        </p>
      `
    }
  };

  /* ================= Curriculum Data: 4.3 Proofs ================= */
  const PROOFS = {
    isosceles: {
      title: '1. สมบัติรูปสามเหลี่ยมหน้าจั่ว (มุมที่ฐานเท่ากัน)',
      given: `${mathSpan('\\triangle ABC')} มี ${mathSpan('\\overline{AB} = \\overline{AC}')} และ ${mathSpan('\\overline{AD}')} แบ่งครึ่ง ${mathSpan('\\angle BAC')}`,
      goal: `${mathSpan('\\angle B = \\angle C')}`,
      steps: [
        {
          stmt: `${mathSpan('\\overline{AB} = \\overline{AC}')}`,
          reason: 'กำหนดให้ (ด้านประกอบมุมยอดของสามเหลี่ยมหน้าจั่ว)',
          note: 'ไฮไลต์คู่ด้าน AB และ AC ที่มีความยาวเท่ากัน (สีน้ำเงินกระพริบ)'
        },
        {
          stmt: `${mathSpan('\\angle BAD = \\angle CAD')}`,
          reason: `กำหนดให้ (${mathSpan('\\overline{AD}')} แบ่งครึ่งมุมยอด ${mathSpan('\\angle BAC')})`,
          note: 'ไฮไลต์คู่มุมยอด ∠BAD และ ∠CAD ที่มีขนาดเท่ากัน (สีม่วงกระพริบ)'
        },
        {
          stmt: `${mathSpan('\\overline{AD} = \\overline{AD}')}`,
          reason: 'ด้านร่วมของรูปสามเหลี่ยมทั้งสอง',
          note: 'ไฮไลต์ด้านร่วม AD ตรงกลาง (สีส้มกระพริบ) ครบเงื่อนไข ด้าน-มุม-ด้าน (ด.ม.ด.)'
        },
        {
          stmt: `${mathSpan('\\triangle ABD \\cong \\triangle ACD')} ดังนั้น ${mathSpan('\\angle B = \\angle C')}`,
          reason: 'ความเท่ากันทุกประการแบบ ด.ม.ด. และมุมคู่สมนัยมีขนาดเท่ากัน',
          note: 'ระบายสีรูปสามเหลี่ยมทั้งสองที่เท่ากันทุกประการ และเน้นมุมที่ฐาน ∠B = ∠C (สีเขียว)'
        }
      ]
    },
    parallelogram: {
      title: '2. เส้นทแยงมุมรูปสี่เหลี่ยมด้านขนานแบ่งครึ่งซึ่งกันและกัน',
      given: `${mathSpan('\\square ABCD')} เป็นสี่เหลี่ยมด้านขนาน เส้นทแยงมุมตัดกันที่ ${mathSpan('O')}`,
      goal: `${mathSpan('\\overline{AO} = \\overline{CO}')} และ ${mathSpan('\\overline{BO} = \\overline{DO}')}`,
      steps: [
        {
          stmt: `${mathSpan('\\angle OAB = \\angle OCD')}`,
          reason: `มุมแย้งมีขนาดเท่ากัน เพราะ ${mathSpan('\\overline{AB} \\parallel \\overline{DC}')}`,
          note: 'ไฮไลต์คู่มุมแย้ง ∠OAB และ ∠OCD (สีม่วงกระพริบ)'
        },
        {
          stmt: `${mathSpan('\\overline{AB} = \\overline{DC}')}`,
          reason: 'ด้านตรงข้ามของรูปสี่เหลี่ยมด้านขนานยาวเท่ากัน',
          note: 'ไฮไลต์คู่ด้านตรงข้าม AB และ DC (สีน้ำเงินกระพริบ)'
        },
        {
          stmt: `${mathSpan('\\angle OBA = \\angle ODC')}`,
          reason: `มุมแย้งมีขนาดเท่ากัน เพราะ ${mathSpan('\\overline{AB} \\parallel \\overline{DC}')}`,
          note: 'ไฮไลต์คู่มุมแย้ง ∠OBA และ ∠ODC (สีส้มกระพริบ) ครบเงื่อนไข มุม-ด้าน-มุม (ม.ด.ม.)'
        },
        {
          stmt: `${mathSpan('\\triangle AOB \\cong \\triangle COD')} ดังนั้น ${mathSpan('\\overline{AO}=\\overline{CO}')} และ ${mathSpan('\\overline{BO}=\\overline{DO}')}`,
          reason: 'ความเท่ากันทุกประการแบบ ม.ด.ม. และด้านคู่สมนัยยาวเท่ากัน',
          note: 'ไฮไลต์สามเหลี่ยม AOB ≅ COD และแสดงเส้นทแยงมุมที่ถูกแบ่งครึ่งเท่ากัน (สีเขียว)'
        }
      ]
    },
    exterior_angle: {
      title: '3. มุมภายนอกรูปสามเหลี่ยมเท่ากับผลบวกมุมภายในตรงข้าม',
      given: `${mathSpan('\\triangle ABC')} ต่อด้าน ${mathSpan('\\overline{BC}')} ออกไปทางจุด ${mathSpan('C')} ถึงจุด ${mathSpan('D')}`,
      goal: `${mathSpan('\\angle ACD = \\angle A + \\angle B')}`,
      steps: [
        {
          stmt: `${mathSpan('\\angle A + \\angle B + \\angle ACB = 180^\\circ')}`,
          reason: 'ขนาดของมุมภายในทั้งสามของรูปสามเหลี่ยมรวมกันเท่ากับ 180°',
          note: 'ไฮไลต์มุมภายในทั้งสาม ∠A, ∠B และ ∠ACB ของ △ABC'
        },
        {
          stmt: `${mathSpan('\\angle ACD + \\angle ACB = 180^\\circ')}`,
          reason: 'ขนาดของมุมตรงเท่ากับ 180° (มุมประชิดบนเส้นตรง BD)',
          note: 'ไฮไลต์มุมตรง ∠ACD และ ∠ACB บนเส้นตรง BCD'
        },
        {
          stmt: `${mathSpan('\\angle ACD + \\angle ACB = \\angle A + \\angle B + \\angle ACB')}`,
          reason: 'สมบัติการถ่ายทอด (ทั้งสองข้างมีค่าเท่ากับ 180°)',
          note: 'เปรียบเทียบมุมร่วม ∠ACB ที่อยู่ทั้งสองฝั่งของสมการ'
        },
        {
          stmt: `${mathSpan('\\angle ACD = \\angle A + \\angle B')}`,
          reason: `นำ ${mathSpan('\\angle ACB')} ลบออกทั้งสองข้างของสมการ`,
          note: 'ไฮไลต์มุมภายนอก ∠ACD (สีเขียว) เท่ากับผลบวกของ ∠A + ∠B (สีน้ำเงิน+ม่วง)'
        }
      ]
    }
  };

  /* ================= Curriculum Data: Phase 3 Summaries ================= */
  const SUMMARIES = {
    t41: {
      badge: 'สรุปหัวข้อ 4.1 ความรู้พื้นฐาน',
      cards: [
        {
          h: 'ระบบคณิตศาสตร์ 4 ขั้น',
          b: 'เริ่มจาก <strong>คำอนิยาม</strong> (จุด เส้นตรง ระนาบ) → สร้าง <strong>บทนิยาม</strong> และยอมรับ <strong>สัจพจน์</strong> → พิสูจน์จนได้ <strong>ทฤษฎีบท</strong>'
        },
        {
          h: 'ประโยคเงื่อนไขและบทกลับ',
          b: `ประโยค ${mathSpan('p \\to q')} มีบทกลับคือ ${mathSpan('q \\to p')} ซึ่งบทกลับ<strong>ไม่จำเป็นต้องเป็นจริงเสมอไป</strong> หากจริงทั้งคู่จึงใช้คำว่า “ก็ต่อเมื่อ” (${mathSpan('p \\leftrightarrow q')})`
        },
        {
          h: 'พลังของตัวอย่างโต้แย้ง',
          b: 'การพิสูจน์ว่าข้อความเป็นเท็จ ทำได้โดยยก <strong>ตัวอย่างโต้แย้ง (Counterexample)</strong> เพียง 1 กรณีที่เหตุจริงแต่ผลเป็นเท็จ'
        }
      ]
    },
    t42: {
      badge: 'สรุปหัวข้อ 4.2 การสร้างทางเรขาคณิต',
      cards: [
        {
          h: 'หัวใจของวงเวียน',
          b: 'รัศมีของส่วนโค้งวงกลมเดียวกันย่อมยาวเท่ากันเสมอ จึงเกิด<strong>คู่ด้านที่ยาวเท่ากัน</strong>เพื่อนำไปพิสูจน์ความเท่ากันทุกประการ'
        },
        {
          h: 'แบ่งครึ่งมุม & สร้างเส้นขนาน',
          b: 'ใช้ความเท่ากันทุกประการแบบ <strong>ด.ด.ด. (SSS)</strong> พิสูจน์ว่ามุมคู่สมนัยมีขนาดเท่ากัน (แบ่งครึ่งมุม หรือสร้างมุมแย้งเท่ากัน)'
        },
        {
          h: 'แบ่งครึ่งและตั้งฉากส่วนของเส้นตรง',
          b: `ใช้ <strong>ด.ด.ด.</strong> ต่อด้วย <strong>ด.ม.ด.</strong> จึงได้ทั้งจุดกึ่งกลาง (${mathSpan('\\overline{AM}=\\overline{BM}')}) และมุมฉาก (${mathSpan('90^\\circ')})`
        }
      ]
    },
    t43: {
      badge: 'สรุปหัวข้อ 4.3 รูปสามเหลี่ยมและสี่เหลี่ยม',
      cards: [
        {
          h: 'ทฤษฎีบทสามเหลี่ยมหน้าจั่ว',
          b: `ถ้า ${mathSpan('\\overline{AB}=\\overline{AC}')} แล้วมุมที่ฐานเท่ากัน (${mathSpan('\\angle B = \\angle C')}) และเส้นแบ่งครึ่งมุมยอดจะตั้งฉากและแบ่งครึ่งฐานด้วย`
        },
        {
          h: 'ทฤษฎีบทสี่เหลี่ยมด้านขนาน',
          b: 'ด้านตรงข้ามยาวเท่ากัน มุมตรงข้ามมีขนาดเท่ากัน และ<strong>เส้นทแยงมุมแบ่งครึ่งซึ่งกันและกัน</strong> (พิสูจน์ด้วย ม.ด.ม.)'
        },
        {
          h: 'ทฤษฎีบทมุมภายนอกสามเหลี่ยม',
          b: `มุมภายนอก ${mathSpan('\\angle ACD = \\angle A + \\angle B')} เสมอ เป็นผลโดยตรงจากมุมภายในรวม ${mathSpan('180^\\circ')} และมุมตรง ${mathSpan('180^\\circ')}`
        }
      ]
    }
  };
  return {FOUNDATIONS, SORT_QUIZ, CONDITIONALS, CONSTRUCTIONS, PROOFS, SUMMARIES};
}
