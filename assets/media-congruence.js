// =========================================================================
    // 1. ACCESSIBLE 60-30-10 COLOR PALETTE (Colorblind-Safe Royal Blue / Teal / Amber / Violet)
    // =========================================================================
    const COLORS = {
      triA: 0x2563eb,       // Royal Blue △ABC
      triB: 0x0d9488,       // Deep Teal △DEF
      moving: 0x38bdf8,     // Bright Sky translucent acrylic
      matchGlow: 0x059669,  // Emerald glow at 100% match
      failGlow: 0xe11d48,   // Rose red at 100% mismatch
      side1: 0xd97706,      // Vivid Amber
      side2: 0x7c3aed,      // Vivid Violet
      side3: 0x0284c7,      // Strong Blue
      angle1: 0xd97706,
      angle2: 0x7c3aed,
      angle3: 0x0284c7,
      rightAngle: 0xe11d48,
      neutralEdge: 0x64748b,
      river: 0x38bdf8,
      hinge: 0xf59e0b
    };

    const state = {
      slideIdx: 0,          // 0..9 (10 classroom slides)
      subMode: 'no-flip',   // slide 0: 'no-flip'|'flip'; slide 8: 'isosceles'|'river'|'kite'; slide 9: 'aaa'|'ssa'
      progress: 0,
      playing: false,
      answerHidden: true,  // Teacher "Hide Answer" toggle
      proofOpen: false,
      proofStepCount: 1,    // Starts at 1 step for live classroom questioning!
      drawerOpen: false,
      penActive: false,
      penColor: '#ef4444',
      camModeIdx: 0,        // 0: 3D, 1: Top, 2: Side
      showLabels: true,
      darkMode: false
    };

    // =========================================================================
    // 2. GEOMETRY HELPERS
    // =========================================================================
    function vec2(x, z) { return { x, z }; }
    function dist2D(p, q) { return Math.hypot(q.x - p.x, q.z - p.z); }
    function centroid2D(pts) {
      return { x: (pts[0].x + pts[1].x + pts[2].x) / 3, z: (pts[0].z + pts[1].z + pts[2].z) / 3 };
    }
    function centerLocalPts(pts) {
      const c = centroid2D(pts);
      return pts.map(p => ({ x: p.x - c.x, z: p.z - c.z }));
    }
    function angleAtVertex(prev, curr, next) {
      const u = { x: prev.x - curr.x, z: prev.z - curr.z };
      const v = { x: next.x - curr.x, z: next.z - curr.z };
      const dot = u.x * v.x + u.z * v.z;
      const mag = Math.hypot(u.x, u.z) * Math.hypot(v.x, v.z);
      return (Math.acos(Math.max(-1, Math.min(1, dot / (mag || 1)))) * 180) / Math.PI;
    }

    function buildScaleneTriangle() {
      const A = vec2(0, 0), B = vec2(5.6, 0);
      const angB = (60 * Math.PI) / 180;
      const C = vec2(5.6 - 3.6 * Math.cos(angB), -3.6 * Math.sin(angB));
      return centerLocalPts([A, B, C]);
    }

    function buildRightTriangle() {
      return centerLocalPts([vec2(0, 0), vec2(3.0, 0), vec2(3.0, -4.0)]);
    }

    function buildSSATriangles() {
      const deg = (34 * Math.PI) / 180;
      const AB = 5.2, BC = 3.5;
      const A = vec2(0, 0);
      const B = vec2(AB * Math.cos(deg), -AB * Math.sin(deg));
      const dx = Math.sqrt(Math.max(0.01, BC * BC - B.z * B.z));
      return {
        tri1: [A, B, vec2(B.x + dx, 0)],
        tri2: [A, B, vec2(B.x - dx, 0)],
        compassCenter: B,
        compassRadius: BC
      };
    }

    // =========================================================================
    // 3. 10 CLASSROOM TEACHING SLIDES (ASSERTION-EVIDENCE + IPST 2.1 - 2.8)
    // =========================================================================
    const SLIDE_META = [
      { id: 's1', badge: '2.1 บทนิยาม', shortTitle: '2.1 ความเท่ากันทุกประการของรูปเรขาคณิต' },
      { id: 's2', badge: '2.1 เส้นตรง & มุม', shortTitle: '2.1 ส่วนของเส้นตรงและมุมที่เท่ากันทุกประการ' },
      { id: 's3', badge: '2.2 ส่วนที่สมนัยกัน', shortTitle: '2.2 การเรียงจุดยอด & ส่วนที่สมนัยกัน 6 คู่' },
      { id: 's4', badge: '2.3 ด.ม.ด. (SAS)', shortTitle: '2.3 ความสัมพันธ์แบบ ด้าน–มุม–ด้าน' },
      { id: 's5', badge: '2.4 ม.ด.ม. (ASA)', shortTitle: '2.4 ความสัมพันธ์แบบ มุม–ด้าน–มุม' },
      { id: 's6', badge: '2.5 ด.ด.ด. (SSS)', shortTitle: '2.5 ความสัมพันธ์แบบ ด้าน–ด้าน–ด้าน' },
      { id: 's7', badge: '2.6 ม.ม.ด. (AAS)', shortTitle: '2.6 ความสัมพันธ์แบบ มุม–มุม–ด้าน' },
      { id: 's8', badge: '2.7 ฉ.ด.ด. (RHS)', shortTitle: '2.7 ความสัมพันธ์แบบ ฉาก–ด้าน–ด้าน' },
      { id: 's9', badge: '2.8 การนำไปใช้', shortTitle: '2.8 หน้าจั่ว • วัดคลอง • รูปว่าว (ด้านร่วม/มุมตรงข้าม)' },
      { id: 's10', badge: 'กับดัก! ม.ม.ม. / ด.ด.ม.', shortTitle: 'ระวัง! ทำไม ม.ม.ม. และ ด.ด.ม. จึงใช้ไม่ได้' }
    ];

    function getSlideConfig(idx, subMode) {
      const scalene = buildScaleneTriangle();
      const rightTri = buildRightTriangle();
      const ssa = buildSSATriangles();

      // Slide 1: 2.1 Definition
      if (idx === 0) {
        const flip = subMode === 'flip';
        return {
          kind: 'triangle',
          badge: '2.1 บทนิยาม',
          badgeColor: '#2563eb',
          question: flip ? 'ชวนคิด: ถ้ารูปกลับด้าน ต้องพลิก 180° ยังถือว่าเท่ากันทุกประการไหม?' : 'ชวนสังเกต: ลองเลื่อนและหมุนแผ่นใสไปทับกันดูสิ',
          assertion: flip ? 'พลิกกลับ 180° แล้วทับกันสนิท = เท่ากันทุกประการ' : 'เคลื่อนที่ไปทับกันได้สนิท = เท่ากันทุกประการ (≅)',
          formula: '\\triangle ABC \\cong \\triangle DEF',
          isCongruent: true,
          localA: scalene,
          localB: scalene,
          startPose: { x: -4.2, z: 0.4, yaw: 0.22, flip: 0 },
          targetPose: { x: 4.2, z: -0.3, yaw: flip ? -0.55 : -0.65, flip: flip ? Math.PI : 0 },
          scaleB: 1,
          highlights: { sides: [0, 1, 2], angles: [0, 1, 2] },
          subOptions: [
            { id: 'no-flip', label: 'เลื่อน + หมุน' },
            { id: 'flip', label: 'พลิกกลับ 180°' }
          ],
          proofTitle: 'บทนิยาม & สมบัติพื้นฐาน 3 ข้อ',
          proofSteps: [
            { label: 'บทนิยาม', tex: '\\text{เคลื่อนที่รูปหนึ่งไปทับอีกรูปได้สนิท} \\iff A \\cong B' },
            { label: 'สมบัติสะท้อน', tex: '\\text{รูป } A \\cong \\text{รูป } A' },
            { label: 'สมบัติสมมาตร', tex: '\\text{ถ้า } A \\cong B \\text{ แล้ว } B \\cong A' },
            { label: 'สมบัติถ่ายทอด', tex: '\\text{ถ้า } A \\cong B \\text{ และ } B \\cong C \\text{ แล้ว } A \\cong C' }
          ]
        };
      }

      // Slide 2: 2.1 Segments & Angles
      if (idx === 1) {
        return {
          kind: 'seg-angle',
          badge: '2.1 เส้นตรง & มุม',
          badgeColor: '#2563eb',
          question: 'ชวนคิด: แขนของมุม ∠PQR สั้นกว่า ∠XYZ แล้วสองมุมนี้เท่ากันทุกประการไหม?',
          assertion: 'เส้นตรงดูที่ "ความยาว" • มุมดูที่ "ขนาดองศา" (แขนยาวต่างกันได้)',
          formula: '\\overline{AB} \\cong \\overline{CD} \\quad\\text{และ}\\quad \\angle PQR \\cong \\angle XYZ',
          isCongruent: true,
          proofTitle: 'สรุปความเท่ากันของส่วนของเส้นตรงและมุม',
          proofSteps: [
            { label: 'ส่วนของเส้นตรง', tex: 'AB = CD = 4.5\\text{ ซม.} \\implies \\overline{AB} \\cong \\overline{CD}' },
            { label: 'ขนาดของมุม', tex: '\\angle PQR = \\angle XYZ = 50^\\circ' },
            { label: 'จุดที่มักเข้าใจผิด', tex: '\\text{ความยาวแขนของมุมไม่มีผลต่อขนาดมุม}' },
            { label: 'สรุป', tex: '\\angle PQR \\cong \\angle XYZ \\text{ (ทับมุมได้สนิท)}' }
          ]
        };
      }

      // Slide 3: 2.2 Triangle Congruence & Vertex Order
      if (idx === 2) {
        return {
          kind: 'triangle',
          badge: '2.2 ส่วนที่สมนัยกัน',
          badgeColor: '#0284c7',
          question: 'ชวนถาม: จุดยอด A, B, C ทับกับจุดยอดใดของอีกรูป? เขียนสลับลำดับได้ไหม?',
          assertion: 'ต้องเรียงชื่อจุดยอดให้ตรงคู่สมนัย (3 ด้าน + 3 มุม เท่ากันทุกคู่)',
          formula: '\\triangle ABC \\cong \\triangle DEF \\implies A\\leftrightarrow D,\\; B\\leftrightarrow E,\\; C\\leftrightarrow F',
          isCongruent: true,
          localA: scalene,
          localB: scalene,
          startPose: { x: -4.2, z: 0.3, yaw: 0.12, flip: 0 },
          targetPose: { x: 4.2, z: -0.2, yaw: -0.82, flip: 0 },
          scaleB: 1,
          highlights: { sides: [0, 1, 2], angles: [0, 1, 2] },
          proofTitle: 'จับคู่ส่วนที่สมนัยกัน 6 คู่',
          proofSteps: [
            { label: 'จุดยอดสมนัย', tex: 'A \\leftrightarrow D,\\quad B \\leftrightarrow E,\\quad C \\leftrightarrow F' },
            { label: 'ด้านสมนัย 3 คู่', tex: '\\overline{AB}=\\overline{DE}=5.6,\\; \\overline{BC}=\\overline{EF}=3.6,\\; \\overline{CA}=\\overline{FD}\\approx 4.9' },
            { label: 'มุมสมนัย 3 คู่', tex: '\\angle A=\\angle D\\;(39^\\circ),\\; \\angle B=\\angle E\\;(60^\\circ),\\; \\angle C=\\angle F\\;(81^\\circ)' },
            { label: 'ข้อควรระวัง', tex: '\\text{เขียน } \\triangle ABC \\cong \\triangle DEF \\text{ (ห้ามสลับเป็น } \\triangle EDF\\text{)}' }
          ]
        };
      }

      // Slide 4: 2.3 SAS
      if (idx === 3) {
        return {
          kind: 'triangle',
          badge: '2.3 ด.ม.ด. (SAS)',
          badgeColor: '#4f46e5',
          question: 'ชวนถาม: รู้ด้าน 2 คู่ และ "มุมคั่นกลาง" 1 คู่ เพียงพอจะทับกันสนิทไหม?',
          assertion: 'ด้าน 2 คู่ + มุมในระหว่าง 1 คู่ ⇒ เท่ากันทุกประการ (ด.ม.ด.)',
          formula: '\\triangle ABC \\cong \\triangle DEF \\quad (\\text{ด.ม.ด.})',
          isCongruent: true,
          localA: scalene,
          localB: scalene,
          startPose: { x: -4.2, z: 0.3, yaw: 0.15, flip: 0 },
          targetPose: { x: 4.2, z: -0.2, yaw: -0.75, flip: 0 },
          scaleB: 1,
          highlights: { sides: [0, 1], angles: [1] },
          proofTitle: 'เขียนพิสูจน์แบบ ด้าน–มุม–ด้าน (ด.ม.ด.)',
          proofSteps: [
            { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณา } \\triangle ABC \\text{ และ } \\triangle DEF' },
            { label: 'ขั้นที่ 2 เงื่อนไข 3 ข้อ', tex: 'AB=DE\\;(5.6),\\; \\angle B=\\angle E\\;(60^\\circ\\text{ มุมในระหว่าง}),\\; BC=EF\\;(3.6)' },
            { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABC \\cong \\triangle DEF \\text{ (ด.ม.ด.)}' },
            { label: 'ขั้นที่ 4 ผลที่ตามมา', tex: '\\text{จะได้ด้านและมุมที่เหลือสมนัยเท่ากันทุกคู่}' }
          ]
        };
      }

      // Slide 5: 2.4 ASA
      if (idx === 4) {
        return {
          kind: 'triangle',
          badge: '2.4 ม.ด.ม. (ASA)',
          badgeColor: '#4f46e5',
          question: 'ชวนถาม: รู้มุม 2 คู่ และ "ด้านแขนร่วม" 1 คู่ จุดยอดที่สามจะชนกันที่จุดเดิมไหม?',
          assertion: 'มุม 2 คู่ + ด้านแขนร่วมคั่นกลาง ⇒ เท่ากันทุกประการ (ม.ด.ม.)',
          formula: '\\triangle ABC \\cong \\triangle DEF \\quad (\\text{ม.ด.ม.})',
          isCongruent: true,
          localA: scalene,
          localB: scalene,
          startPose: { x: -4.2, z: 0.4, yaw: -0.1, flip: 0 },
          targetPose: { x: 4.2, z: -0.2, yaw: 0.5, flip: Math.PI },
          scaleB: 1,
          highlights: { sides: [0], angles: [0, 1] },
          proofTitle: 'เขียนพิสูจน์แบบ มุม–ด้าน–มุม (ม.ด.ม.)',
          proofSteps: [
            { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณา } \\triangle ABC \\text{ และ } \\triangle DEF' },
            { label: 'ขั้นที่ 2 เงื่อนไข 3 ข้อ', tex: '\\angle A=\\angle D\\;(39^\\circ),\\; AB=DE\\;(5.6\\text{ แขนร่วม}),\\; \\angle B=\\angle E\\;(60^\\circ)' },
            { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABC \\cong \\triangle DEF \\text{ (ม.ด.ม.)}' },
            { label: 'ขั้นที่ 4 ผลที่ตามมา', tex: '\\text{จะได้ } BC=EF,\\; CA=FD \\text{ และ } \\angle C=\\angle F' }
          ]
        };
      }

      // Slide 6: 2.5 SSS
      if (idx === 5) {
        return {
          kind: 'triangle',
          badge: '2.5 ด.ด.ด. (SSS)',
          badgeColor: '#4f46e5',
          question: 'ชวนคิด: ทำไมโครงสะพานเหล็กถึงนิยมสร้างเป็นรูปสามเหลี่ยม?',
          assertion: 'ด้านยาวเท่ากันครบ 3 คู่ ⇒ ล็อกรูปคงที่ ทับกันสนิท (ด.ด.ด.)',
          formula: '\\triangle ABC \\cong \\triangle DEF \\quad (\\text{ด.ด.ด.})',
          isCongruent: true,
          localA: scalene,
          localB: scalene,
          startPose: { x: -4.2, z: 0.3, yaw: 0.35, flip: 0 },
          targetPose: { x: 4.2, z: -0.3, yaw: -0.9, flip: 0 },
          scaleB: 1,
          highlights: { sides: [0, 1, 2], angles: [] },
          proofTitle: 'เขียนพิสูจน์แบบ ด้าน–ด้าน–ด้าน (ด.ด.ด.)',
          proofSteps: [
            { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณา } \\triangle ABC \\text{ และ } \\triangle DEF' },
            { label: 'ขั้นที่ 2 เงื่อนไข 3 ข้อ', tex: 'AB=DE\\;(5.6),\\; BC=EF\\;(3.6),\\; CA=FD\\;(4.9)' },
            { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABC \\cong \\triangle DEF \\text{ (ด.ด.ด.)}' },
            { label: 'ขั้นที่ 4 ผลที่ตามมา', tex: '\\text{จะได้มุมคู่ที่สมนัยกันมีขนาดเท่ากันทั้ง 3 คู่}' }
          ]
        };
      }

      // Slide 7: 2.6 AAS
      if (idx === 6) {
        return {
          kind: 'triangle',
          badge: '2.6 ม.ม.ด. (AAS)',
          badgeColor: '#4f46e5',
          question: 'ชวนคิด: ถ้ารู้มุมเท่ากัน 2 คู่ แล้วมุมที่ 3 จะเท่ากันด้วยไหม? (มุมภายในรวม 180°)',
          assertion: 'มุม 2 คู่ + ด้านนอกระหว่าง (ตรงข้ามมุมสมนัย) ⇒ ทับกันสนิท (ม.ม.ด.)',
          formula: '\\triangle ABC \\cong \\triangle DEF \\quad (\\text{ม.ม.ด.})',
          isCongruent: true,
          localA: scalene,
          localB: scalene,
          startPose: { x: -4.2, z: 0.3, yaw: 0.1, flip: 0 },
          targetPose: { x: 4.2, z: -0.2, yaw: 0.65, flip: 0 },
          scaleB: 1,
          highlights: { sides: [1], angles: [0, 1] },
          proofTitle: 'เขียนพิสูจน์แบบ มุม–มุม–ด้าน (ม.ม.ด.)',
          proofSteps: [
            { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณา } \\triangle ABC \\text{ และ } \\triangle DEF' },
            { label: 'ขั้นที่ 2 เงื่อนไข 3 ข้อ', tex: '\\angle A=\\angle D\\;(39^\\circ),\\; \\angle B=\\angle E\\;(60^\\circ),\\; BC=EF\\;(3.6)' },
            { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABC \\cong \\triangle DEF \\text{ (ม.ม.ด.)}' },
            { label: 'ขั้นที่ 4 ผลที่ตามมา', tex: '\\text{จะได้ } AB=DE \\text{ และ } AC=DF' }
          ]
        };
      }

      // Slide 8: 2.7 RHS
      if (idx === 7) {
        return {
          kind: 'triangle',
          badge: '2.7 ฉ.ด.ด. (RHS)',
          badgeColor: '#059669',
          question: 'ชวนระวัง: ต้องมี "ด้านตรงข้ามมุมฉาก" ยาวเท่ากันด้วย จึงจะอ้าง ฉ.ด.ด. ได้',
          assertion: 'มุมฉาก 90° + ด้านตรงข้ามมุมฉาก + ด้านประกอบ 1 คู่ ⇒ ฉ.ด.ด.',
          formula: '\\triangle ABC \\cong \\triangle DEF \\quad (\\text{ฉ.ด.ด.})',
          isCongruent: true,
          isRight: true,
          localA: rightTri,
          localB: rightTri,
          startPose: { x: -4.0, z: 0.3, yaw: 0.12, flip: 0 },
          targetPose: { x: 4.0, z: -0.2, yaw: -0.45, flip: Math.PI },
          scaleB: 1,
          highlights: { sides: [1, 2], angles: [1] },
          proofTitle: 'เขียนพิสูจน์แบบ ฉาก–ด้าน–ด้าน (ฉ.ด.ด.)',
          proofSteps: [
            { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณาสามเหลี่ยมมุมฉาก } \\triangle ABC \\text{ และ } \\triangle DEF' },
            { label: 'ขั้นที่ 2 เงื่อนไข 3 ข้อ', tex: '\\angle B=\\angle E=90^\\circ,\\; AC=DF=5\\text{ (ตรงข้ามมุมฉาก)},\\; BC=EF=4' },
            { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABC \\cong \\triangle DEF \\text{ (ฉ.ด.ด.)}' },
            { label: 'ขั้นที่ 4 ผลที่ตามมา', tex: '\\text{จะได้ด้านประกอบมุมฉากที่เหลือ } AB = DE = 3.0\\text{ ซม.}' }
          ]
        };
      }

      // Slide 9: 2.8 Applications (3 interactive classroom demos)
      if (idx === 8) {
        if (subMode === 'river') {
          return {
            kind: 'app-river',
            badge: '2.8 การนำไปใช้ (วัดคลอง)',
            badgeColor: '#0d9488',
            question: 'ชวนคิด: วัดความกว้างคลอง AB ข้ามฝั่งไม่ได้... เราใช้ "มุมตรงข้าม" ช่วยยังไง?',
            assertion: 'หมุน 180° รอบจุดตัด C ด้วย ด.ม.ด. ⇒ วัด ED บนฝั่งแทนคลอง AB ได้!',
            formula: '\\triangle ABC \\cong \\triangle EDC \\;(\\text{ด.ม.ด.}) \\implies AB = ED = 4.0\\text{ ม.}',
            isCongruent: true,
            subOptions: [
              { id: 'isosceles', label: 'พับสามเหลี่ยมหน้าจั่ว' },
              { id: 'river', label: 'วัดความกว้างคลอง' },
              { id: 'kite', label: 'ด้านร่วม (รูปว่าว)' }
            ],
            proofTitle: 'พิสูจน์โจทย์วัดความกว้างคลอง (2.8)',
            proofSteps: [
              { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณา } \\triangle ABC \\text{ และ } \\triangle EDC' },
              { label: 'ขั้นที่ 2 เหตุผลซ่อนรูป', tex: 'AC=EC,\\; \\angle ACB=\\angle ECD\\text{ (มุมตรงข้าม)},\\; BC=DC' },
              { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABC \\cong \\triangle EDC \\text{ (ด.ม.ด.)}' },
              { label: 'ขั้นที่ 4 ตอบคำถาม', tex: '\\text{จะได้ความกว้างคลอง } AB = ED = 4.0\\text{ ม.}' }
            ]
          };
        }

        if (subMode === 'kite') {
          return {
            kind: 'app-kite',
            badge: '2.8 การนำไปใช้ (ด้านร่วม)',
            badgeColor: '#0d9488',
            question: 'ชวนสังเกต: โจทย์บอกด้านเท่ากันแค่ 2 คู่... ด้านคู่ที่ 3 ซ่อนอยู่ตรงไหน?',
            assertion: 'เส้นทแยงมุม AC คือ "ด้านร่วม" ⇒ พับ 180° ทับสนิท (ด.ด.ด.)',
            formula: '\\triangle ABC \\cong \\triangle ADC \\;(\\text{ด.ด.ด.}) \\implies \\angle B = \\angle D',
            isCongruent: true,
            subOptions: [
              { id: 'isosceles', label: 'พับสามเหลี่ยมหน้าจั่ว' },
              { id: 'river', label: 'วัดความกว้างคลอง' },
              { id: 'kite', label: 'ด้านร่วม (รูปว่าว)' }
            ],
            proofTitle: 'พิสูจน์รูปสี่เหลี่ยมรูปว่าว (ด้านร่วม)',
            proofSteps: [
              { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณา } \\triangle ABC \\text{ และ } \\triangle ADC' },
              { label: 'ขั้นที่ 2 ด้านร่วม', tex: 'AB=AD,\\; CB=CD\\text{ (กำหนดให้)},\\; AC=AC\\text{ (ด้านร่วม)}' },
              { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABC \\cong \\triangle ADC \\text{ (ด.ด.ด.)}' },
              { label: 'ขั้นที่ 4 สรุปสมบัติมุม', tex: '\\text{จะได้มุมตรงข้าม } \\angle ABC = \\angle ADC' }
            ]
          };
        }

        return {
          kind: 'app-isosceles',
          badge: '2.8 การนำไปใช้ (หน้าจั่ว)',
          badgeColor: '#0d9488',
          question: 'ชวนทดลอง: กด "เล่น 3D" พับครึ่งสามเหลี่ยมหน้าจั่วตามแกนด้านร่วม AD ดูสิ!',
          assertion: 'พับครึ่งตามแกนด้านร่วม AD ⇒ พิสูจน์ว่ามุมที่ฐาน ∠B = ∠C เสมอ',
          formula: '\\triangle ABD \\cong \\triangle ACD \\;(\\text{ด.ม.ด.}) \\implies \\angle B = \\angle C',
          isCongruent: true,
          subOptions: [
            { id: 'isosceles', label: 'พับสามเหลี่ยมหน้าจั่ว' },
            { id: 'river', label: 'วัดความกว้างคลอง' },
            { id: 'kite', label: 'ด้านร่วม (รูปว่าว)' }
          ],
          proofTitle: 'พิสูจน์สมบัติรูปสามเหลี่ยมหน้าจั่ว',
          proofSteps: [
            { label: 'ขั้นที่ 1 พิจารณา', tex: '\\text{พิจารณา } \\triangle ABD \\text{ และ } \\triangle ACD' },
            { label: 'ขั้นที่ 2 เงื่อนไข 3 ข้อ', tex: 'AB=AC,\\; \\angle BAD=\\angle CAD,\\; AD=AD\\text{ (ด้านร่วม)}' },
            { label: 'ขั้นที่ 3 สรุปเกณฑ์', tex: '\\text{ดังนั้น } \\triangle ABD \\cong \\triangle ACD \\text{ (ด.ม.ด.)}' },
            { label: 'ขั้นที่ 4 สมบัติที่ได้', tex: '\\text{จะได้ } \\angle B=\\angle C \\text{ และ } BD=CD \\;(\\text{ตั้งฉากฐาน})' }
          ]
        };
      }

      // Slide 10: Counterexamples (AAA & SSA)
      const isSSA = subMode === 'ssa';
      if (!isSSA) {
        return {
          kind: 'triangle',
          badge: 'กับดัก! ม.ม.ม. (AAA)',
          badgeColor: '#dc2626',
          question: 'ชวนสังเกต: มุมเท่ากันครบ 3 คู่แล้ว... ทำไมเลื่อนไป 100% ยังทับไม่สนิท?',
          assertion: 'ม.ม.ม. (AAA) ใช้ไม่ได้! รูปแค่ "คล้ายกัน" แต่ขนาดต่างกันได้',
          formula: '\\triangle ABC \\not\\cong \\triangle DEF \\quad (\\text{ต้องมีด้านอย่างน้อย 1 คู่})',
          isCongruent: false,
          localA: scalene,
          localB: scalene,
          startPose: { x: -4.4, z: 0.2, yaw: 0.0, flip: 0 },
          targetPose: { x: 4.0, z: 0.0, yaw: 0.0, flip: 0 },
          scaleB: 1.42,
          highlights: { sides: [], angles: [0, 1, 2] },
          subOptions: [
            { id: 'aaa', label: 'ม.ม.ม. (ขนาดต่างกัน)' },
            { id: 'ssa', label: 'ด.ด.ม. (เหวี่ยง 2 จุด)' }
          ],
          proofTitle: 'สรุปท้ายคาบ: 5 เกณฑ์ที่ใช้ได้ vs 2 กับดัก',
          proofSteps: [
            { label: '5 เกณฑ์ที่ใช้ได้ ✓', tex: '\\text{ด.ม.ด.,\\; ม.ด.ม.,\\; ด.ด.ด.,\\; ม.ม.ด.,\\; ฉ.ด.ด.}' },
            { label: 'กับดักที่ 1 ✗', tex: '\\text{ม.ม.ม. (AAA) — มุมเท่ากัน 3 คู่ แต่ย่อ-ขยายขนาดได้}' },
            { label: 'กับดักที่ 2 ✗', tex: '\\text{ด.ด.ม. (SSA) — แขนเหวี่ยงตัดฐานได้ 2 รูป}' },
            { label: 'หลักจำสั้นๆ', tex: '\\text{ต้องมี "ด้าน" อย่างน้อย 1 คู่ และระวังมุมคั่นกลาง!}' }
          ]
        };
      } else {
        return {
          kind: 'triangle',
          badge: 'กับดัก! ด.ด.ม. (SSA)',
          badgeColor: '#dc2626',
          question: 'ชวนสังเกต: ดูรอยวงเวียนสีส้ม! ด้าน 3.5 ซม. เหวี่ยงไปตัดฐานได้กี่จุด?',
          assertion: 'ด.ด.ม. (SSA) ใช้ไม่ได้! มุมไม่คั่นกลางทำให้เกิดสามเหลี่ยมได้ 2 รูป',
          formula: '\\triangle ABC \\not\\cong \\triangle DEF \\quad (\\text{จุด } C \\neq F)',
          isCongruent: false,
          isSSA: true,
          localA: ssa.tri1,
          localB: ssa.tri2,
          compassCenter: ssa.compassCenter,
          compassRadius: ssa.compassRadius,
          startPose: { x: -6.0, z: 1.4, yaw: 0.0, flip: 0 },
          targetPose: { x: 1.2, z: 1.4, yaw: 0.0, flip: 0 },
          scaleB: 1,
          highlights: { sides: [0, 1], angles: [0] },
          subOptions: [
            { id: 'aaa', label: 'ม.ม.ม. (ขนาดต่างกัน)' },
            { id: 'ssa', label: 'ด.ด.ม. (เหวี่ยง 2 จุด)' }
          ],
          proofTitle: 'ทำไม ด.ด.ม. (SSA) ถึงสร้างได้ 2 รูป?',
          proofSteps: [
            { label: 'ตำแหน่งมุม', tex: '\\angle A = \\angle D = 34^\\circ \\text{ ไม่ได้อยู่ระหว่างด้าน } 5.2 \\text{ กับ } 3.5' },
            { label: 'รอยวงเวียน', tex: '\\text{วงกลมรัศมี } 3.5\\text{ ซม. ตัดฐานได้ 2 จุด (มุมแหลมกับมุมป้าน)}' },
            { label: 'ผลลัพธ์', tex: '\\triangle ABC \\not\\cong \\triangle DEF \\text{ เพราะฐานยาวไม่เท่ากัน}' },
            { label: 'ข้อยกเว้นเดียว', tex: '\\text{ใช้ได้เมื่อมุมเป็น } 90^\\circ \\text{ เท่านั้น (คือเกณฑ์ ฉ.ด.ด.)}' }
          ]
        };
      }
    }

    // =========================================================================
    // 3.5. BUILT-IN FALLBACKS FOR CSS2DRenderer & OrbitControls
    // =========================================================================
    if (typeof THREE.CSS2DObject !== 'function' || typeof THREE.CSS2DRenderer !== 'function') {
      THREE.CSS2DObject = class extends THREE.Object3D {
        constructor(element) {
          super();
          this.element = element;
          this.element.style.position = 'absolute';
          this.element.style.pointerEvents = 'none';
          this.isCSS2DObject = true;
        }
      };

      THREE.CSS2DRenderer = function () {
        const domElement = document.createElement('div');
        domElement.style.overflow = 'hidden';
        domElement.style.pointerEvents = 'none';
        this.domElement = domElement;
        let width = 0, height = 0;
        const v = new THREE.Vector3();

        this.setSize = function (w, h) {
          width = w; height = h;
          domElement.style.width = w + 'px';
          domElement.style.height = h + 'px';
        };

        this.render = function (sceneObj, cam) {
          sceneObj.updateMatrixWorld();
          if (cam.parent === null) cam.updateMatrixWorld();
          const renderObj = (obj, parentVisible) => {
            const vis = parentVisible && obj.visible;
            if (obj.isCSS2DObject) {
              if (!vis) {
                obj.element.style.display = 'none';
              } else {
                v.setFromMatrixPosition(obj.matrixWorld);
                v.project(cam);
                if (v.z > 1) {
                  obj.element.style.display = 'none';
                } else {
                  const x = (v.x * 0.5 + 0.5) * width;
                  const y = (-v.y * 0.5 + 0.5) * height;
                  obj.element.style.display = '';
                  obj.element.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
                  if (obj.element.parentNode !== domElement) domElement.appendChild(obj.element);
                }
              }
            }
            for (let i = 0; i < obj.children.length; i++) renderObj(obj.children[i], vis);
          };
          renderObj(sceneObj, true);
        };
      };
    }

    if (typeof THREE.OrbitControls !== 'function') {
      THREE.OrbitControls = function (cam, domEl) {
        this.target = new THREE.Vector3();
        this.enableDamping = true;
        this.dampingFactor = 0.08;
        this.maxPolarAngle = Math.PI / 2 - 0.03;
        this.minDistance = 6;
        this.maxDistance = 36;
        const spherical = new THREE.Spherical(), offset = new THREE.Vector3();
        let isDragging = false, prevX = 0, prevY = 0, dTheta = 0, dPhi = 0, scaleFactor = 1;

        domEl.addEventListener('pointerdown', e => { isDragging = true; prevX = e.clientX; prevY = e.clientY; });
        window.addEventListener('pointermove', e => {
          if (!isDragging) return;
          dTheta -= (e.clientX - prevX) * 0.006;
          dPhi -= (e.clientY - prevY) * 0.006;
          prevX = e.clientX; prevY = e.clientY;
        });
        window.addEventListener('pointerup', () => { isDragging = false; });
        domEl.addEventListener('wheel', e => {
          e.preventDefault();
          scaleFactor *= e.deltaY > 0 ? 1.08 : 0.92;
        }, { passive: false });

        this.update = () => {
          offset.copy(cam.position).sub(this.target);
          spherical.setFromVector3(offset);
          spherical.theta += dTheta;
          spherical.phi = Math.max(0.05, Math.min(this.maxPolarAngle, spherical.phi + dPhi));
          spherical.radius = Math.max(this.minDistance, Math.min(this.maxDistance, spherical.radius * scaleFactor));
          dTheta *= 0.8; dPhi *= 0.8; scaleFactor = 1;
          offset.setFromSpherical(spherical);
          cam.position.copy(this.target).add(offset);
          cam.lookAt(this.target);
        };
      };
    }

    // =========================================================================
    // 4. THREE.JS FULL-BLEED CLASSROOM STAGE
    // =========================================================================
    const viewportEl = document.getElementById('stage-viewport');
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.zoom = Math.min(1, camera.aspect / 1.39);
    camera.updateProjectionMatrix();
    camera.position.set(0, 12.2, 13.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    viewportEl.appendChild(renderer.domElement);

    const labelRenderer = new THREE.CSS2DRenderer();
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.domElement.style.position = 'fixed';
    labelRenderer.domElement.style.inset = '0';
    labelRenderer.domElement.style.pointerEvents = 'none';
    labelRenderer.domElement.style.zIndex = '5';
    viewportEl.appendChild(labelRenderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 6;
    controls.maxDistance = 34;
    controls.target.set(0, 0, 0);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.78));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.78);
    dirLight.position.set(8, 18, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.left = -14;
    dirLight.shadow.camera.right = 14;
    dirLight.shadow.camera.top = 14;
    dirLight.shadow.camera.bottom = -14;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
    fillLight.position.set(-10, 8, -8);
    scene.add(fillLight);

    // Studio Floor & Grid
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92, metalness: 0.02 });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.02;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    let gridHelper = new THREE.GridHelper(32, 32, 0xcbd5e1, 0xe2e8f0);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    let currentConfig = null;
    let staticGroupA = null;
    let staticGroupB = null;
    let movingGroup = null;
    let movingPlateMat = null;
    let segMovingGroup = null;
    let angMovingGroup = null;
    let allLabels = [];
    let allMarks = [];

    // =========================================================================
    // 5. KaTeX SAFE RENDERER & 3D BUILDERS
    // =========================================================================
    function texToReadableUnicode(tex) {
      return tex
        .replace(/\\triangle\s*/g, '△')
        .replace(/\\not\\cong/g, '≇')
        .replace(/\\cong/g, '≅')
        .replace(/\\iff/g, '⇔')
        .replace(/\\implies/g, '⇒')
        .replace(/\\leftrightarrow/g, '↔')
        .replace(/\\angle\s*/g, '∠')
        .replace(/\\overline\{([^}]+)\}/g, '$1')
        .replace(/\\text\{([^}]+)\}/g, '$1')
        .replace(/\^\\circ/g, '°')
        .replace(/\\approx/g, '≈')
        .replace(/\\neq/g, '≠')
        .replace(/\\quad/g, '  ')
        .replace(/\\;/g, ' ');
    }

    function renderKaTeXSafe(el, tex) {
      if (typeof katex !== 'undefined') {
        try {
          katex.render(tex, el, { displayMode: false, throwOnError: false });
          return;
        } catch (e) {}
      }
      el.textContent = texToReadableUnicode(tex);
    }

    function createCSS2DLabel(latexOrText, isLatex, extraClass) {
      const div = document.createElement('div');
      div.className = 'label-3d ' + (extraClass || '');
      if (isLatex) renderKaTeXSafe(div, latexOrText);
      else div.textContent = latexOrText;
      const obj = new THREE.CSS2DObject(div);
      allLabels.push(obj);
      return obj;
    }

    function createCylinderBetween(p1, p2, radius, color, opacity = 1) {
      const v1 = new THREE.Vector3(p1.x, 0, p1.z);
      const v2 = new THREE.Vector3(p2.x, 0, p2.z);
      const dir = new THREE.Vector3().subVectors(v2, v1);
      const geo = new THREE.CylinderGeometry(radius, radius, dir.length(), 12);
      const mat = new THREE.MeshStandardMaterial({
        color, roughness: 0.32, metalness: 0.08, transparent: opacity < 1, opacity
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return mesh;
    }

    function createTickMarks(p1, p2, count, color, yOffset) {
      const group = new THREE.Group();
      const mx = (p1.x + p2.x) / 2, mz = (p1.z + p2.z) / 2;
      const dx = p2.x - p1.x, dz = p2.z - p1.z;
      const len = Math.hypot(dx, dz) || 1;
      const tx = dx / len, tz = dz / len, nx = -tz, nz = tx;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 0.20;
        const cx = mx + tx * offset, cz = mz + tz * offset;
        const bar = createCylinderBetween(
          { x: cx - nx * 0.25, z: cz - nz * 0.25 },
          { x: cx + nx * 0.25, z: cz + nz * 0.25 },
          0.038, color
        );
        bar.position.y = yOffset;
        group.add(bar);
      }
      allMarks.push(group);
      return group;
    }

    function createAngleMarker(prev, curr, next, color, isRightAngle, arcCount, yOffset) {
      const group = new THREE.Group();
      const v1 = new THREE.Vector2(prev.x - curr.x, prev.z - curr.z).normalize();
      const v2 = new THREE.Vector2(next.x - curr.x, next.z - curr.z).normalize();

      if (isRightAngle) {
        const s = 0.58;
        const pA = { x: curr.x + v1.x * s, z: curr.z + v1.y * s };
        const pC = { x: curr.x + v2.x * s, z: curr.z + v2.y * s };
        const pB = { x: curr.x + (v1.x + v2.x) * s, z: curr.z + (v1.y + v2.y) * s };
        const seg1 = createCylinderBetween(pA, pB, 0.038, color);
        const seg2 = createCylinderBetween(pB, pC, 0.038, color);
        seg1.position.y = yOffset; seg2.position.y = yOffset;
        group.add(seg1, seg2);

        const sqShape = new THREE.Shape();
        sqShape.moveTo(0, 0);
        sqShape.lineTo(v1.x * s, -v1.y * s);
        sqShape.lineTo((v1.x + v2.x) * s, -(v1.y + v2.y) * s);
        sqShape.lineTo(v2.x * s, -v2.y * s);
        sqShape.closePath();
        const sqGeo = new THREE.ShapeGeometry(sqShape);
        sqGeo.rotateX(-Math.PI / 2);
        const sqMesh = new THREE.Mesh(sqGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
        sqMesh.position.set(curr.x, yOffset - 0.005, curr.z);
        group.add(sqMesh);
      } else {
        let a1 = Math.atan2(-v1.y, v1.x), a2 = Math.atan2(-v2.y, v2.x);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const startA = diff >= 0 ? a1 : a2, sweep = Math.abs(diff), baseR = 0.78;

        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        for (let i = 0; i <= 20; i++) {
          const ang = startA + (sweep * i) / 20;
          shape.lineTo(Math.cos(ang) * baseR, Math.sin(ang) * baseR);
        }
        shape.closePath();
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        const sector = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
        sector.position.set(curr.x, yOffset - 0.005, curr.z);
        group.add(sector);

        for (let k = 0; k < arcCount; k++) {
          const r = baseR - k * 0.14;
          const pts = [];
          for (let i = 0; i <= 24; i++) {
            const ang = startA + (sweep * i) / 24;
            pts.push(new THREE.Vector3(curr.x + Math.cos(ang) * r, yOffset, curr.z - Math.sin(ang) * r));
          }
          group.add(new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.030, 8, false),
            new THREE.MeshStandardMaterial({ color, roughness: 0.32 })
          ));
        }
      }

      allMarks.push(group);
      return group;
    }

    function buildTriangleAssembly(localPts, options) {
      const {
        fillColor, fillOpacity, vertexNames, highlights, isRight, rightVertexIdx = 1,
        scale = 1, isMoving = false, thickness = 0.07, showSideLengths = true,
        showAngleValues = true, customSideUnit = 'ซม.'
      } = options;

      const pts = localPts.map(p => ({ x: p.x * scale, z: p.z * scale }));
      const group = new THREE.Group();

      const shape = new THREE.Shape();
      shape.moveTo(pts[0].x, -pts[0].z);
      shape.lineTo(pts[1].x, -pts[1].z);
      shape.lineTo(pts[2].x, -pts[2].z);
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2
      });
      extrudeGeo.rotateX(-Math.PI / 2);
      extrudeGeo.translate(0, -thickness / 2, 0);

      const plateMat = new THREE.MeshPhysicalMaterial({
        color: fillColor, transparent: true, opacity: fillOpacity, roughness: 0.22, metalness: 0.05, side: THREE.DoubleSide
      });
      const plateMesh = new THREE.Mesh(extrudeGeo, plateMat);
      plateMesh.castShadow = !isMoving;
      plateMesh.receiveShadow = true;
      group.add(plateMesh);

      const yMark = thickness / 2 + 0.03;
      const sideColors = [COLORS.side1, COLORS.side2, COLORS.side3];
      const angleColors = [COLORS.angle1, COLORS.angle2, COLORS.angle3];

      [[0, 1], [1, 2], [2, 0]].forEach(([i, j], sIdx) => {
        const isHighlighted = highlights.sides.includes(sIdx);
        const edgeColor = isHighlighted ? sideColors[sIdx] : COLORS.neutralEdge;
        group.add(createCylinderBetween(pts[i], pts[j], isHighlighted ? 0.062 : 0.032, edgeColor, isHighlighted ? 1 : 0.52));

        if (isHighlighted) {
          group.add(createTickMarks(pts[i], pts[j], sIdx + 1, edgeColor, yMark));
          if (!isMoving && showSideLengths) {
            const lenVal = dist2D(pts[i], pts[j]);
            const mx = (pts[i].x + pts[j].x) / 2, mz = (pts[i].z + pts[j].z) / 2;
            const c = centroid2D(pts);
            const ox = mx - c.x, oz = mz - c.z, om = Math.hypot(ox, oz) || 1;
            const lbl = createCSS2DLabel(`${lenVal.toFixed(1)}\\text{ ${customSideUnit}}`, true, 'label-measure');
            lbl.position.set(mx + (ox / om) * 0.55, yMark + 0.28, mz + (oz / om) * 0.55);
            group.add(lbl);
          }
        }
      });

      const c = centroid2D(pts);
      for (let idx = 0; idx < 3; idx++) {
        const prev = pts[(idx + 2) % 3], curr = pts[idx], next = pts[(idx + 1) % 3];
        const vMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 16, 16),
          new THREE.MeshStandardMaterial({ color: isMoving ? 0x0284c7 : fillColor, roughness: 0.3 })
        );
        vMesh.position.set(curr.x, 0, curr.z);
        group.add(vMesh);

        if (vertexNames && vertexNames[idx]) {
          const ox = curr.x - c.x, oz = curr.z - c.z, om = Math.hypot(ox, oz) || 1;
          const vLabel = createCSS2DLabel(vertexNames[idx], true, 'label-vertex ' + (isMoving ? 'label-moving' : ''));
          vLabel.position.set(curr.x + (ox / om) * (isMoving ? 0.45 : 0.62), isMoving ? 0.42 : 0.32, curr.z + (oz / om) * (isMoving ? 0.45 : 0.62));
          group.add(vLabel);
        }

        if (highlights.angles.includes(idx)) {
          const rightFlag = Boolean(isRight && idx === rightVertexIdx);
          const aColor = rightFlag ? COLORS.rightAngle : angleColors[idx];
          group.add(createAngleMarker(prev, curr, next, aColor, rightFlag, idx + 1, yMark));

          if (!isMoving && showAngleValues) {
            const deg = angleAtVertex(prev, curr, next);
            const v1 = new THREE.Vector2(prev.x - curr.x, prev.z - curr.z).normalize();
            const v2 = new THREE.Vector2(next.x - curr.x, next.z - curr.z).normalize();
            const bis = v1.add(v2).normalize();
            const aLbl = createCSS2DLabel(`${Math.round(deg)}^\\circ`, true, 'label-measure');
            aLbl.position.set(curr.x + bis.x * 1.18, yMark + 0.22, curr.z + bis.y * 1.18);
            group.add(aLbl);
          }
        }
      }

      return { group, plateMat };
    }

    function buildTrajectoryArc(startPose, targetPose, maxLift) {
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        pts.push(new THREE.Vector3(
          startPose.x + (targetPose.x - startPose.x) * t,
          0.08 + Math.sin(Math.PI * t) * maxLift,
          startPose.z + (targetPose.z - startPose.z) * t
        ));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineDashedMaterial({ color: 0x0284c7, dashSize: 0.26, gapSize: 0.16, transparent: true, opacity: 0.55 })
      );
      line.computeLineDistances();
      return line;
    }

    function buildHingeAxis(z1, z2) {
      const axis = createCylinderBetween({ x: 0, z: z1 }, { x: 0, z: z2 }, 0.075, COLORS.hinge);
      axis.position.y = 0.05;
      return axis;
    }

    function buildSSACompass(center, radius, targetPose) {
      const group = new THREE.Group();
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = -0.15 + (Math.PI + 0.3) * (i / 64);
        pts.push(new THREE.Vector3(center.x + Math.cos(a) * radius, 0.05, center.z + Math.sin(a) * radius));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineDashedMaterial({ color: 0xd97706, dashSize: 0.24, gapSize: 0.14 })
      );
      line.computeLineDistances();
      group.add(line);

      const ray = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.3, 0.02, 0), new THREE.Vector3(7.6, 0.02, 0)]),
        new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.75 })
      );
      group.add(ray);
      group.position.set(targetPose.x, 0, targetPose.z);
      group.rotation.y = targetPose.yaw;
      return group;
    }

    function buildSegAngleScene() {
      const segLen = 4.6;
      const buildSeg = (xCenter, zCenter, yaw, color, names, isMoving) => {
        const g = new THREE.Group();
        const p1 = vec2(-segLen / 2, 0), p2 = vec2(segLen / 2, 0);
        g.add(createCylinderBetween(p1, p2, isMoving ? 0.085 : 0.068, color, isMoving ? 0.85 : 1));
        [p1, p2].forEach((p, i) => {
          const sp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), new THREE.MeshStandardMaterial({ color }));
          sp.position.set(p.x, 0, p.z); g.add(sp);
          const lbl = createCSS2DLabel(names[i], true, 'label-vertex ' + (isMoving ? 'label-moving' : ''));
          lbl.position.set(p.x, isMoving ? 0.46 : 0.38, p.z - 0.42); g.add(lbl);
        });
        if (!isMoving) {
          g.add(createTickMarks(p1, p2, 1, color, 0.09));
          const mLbl = createCSS2DLabel('4.5\\text{ ซม.}', true, 'label-measure');
          mLbl.position.set(0, 0.35, 0.55); g.add(mLbl);
        }
        g.position.set(xCenter, 0.08, zCenter); g.rotation.y = yaw;
        return g;
      };

      const buildAng = (xCenter, zCenter, yaw, armLen, color, names, isMoving) => {
        const g = new THREE.Group();
        const rad = (50 * Math.PI) / 180;
        const Q = vec2(0, 0), P = vec2(armLen, 0), R = vec2(armLen * Math.cos(rad), -armLen * Math.sin(rad));
        g.add(createCylinderBetween(Q, P, isMoving ? 0.072 : 0.058, color, isMoving ? 0.85 : 1));
        g.add(createCylinderBetween(Q, R, isMoving ? 0.072 : 0.058, color, isMoving ? 0.85 : 1));
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), new THREE.MeshStandardMaterial({ color })));
        g.add(createAngleMarker(P, Q, R, color, false, 1, 0.07));
        const qLbl = createCSS2DLabel(names[1], true, 'label-vertex ' + (isMoving ? 'label-moving' : ''));
        qLbl.position.set(-0.45, 0.38, 0.42); g.add(qLbl);
        if (!isMoving) {
          const degLbl = createCSS2DLabel('50^\\circ', true, 'label-measure');
          degLbl.position.set(1.25, 0.28, -0.58); g.add(degLbl);
        }
        g.position.set(xCenter, 0.08, zCenter); g.rotation.y = yaw;
        return g;
      };

      staticGroupA = new THREE.Group();
      staticGroupA.add(buildSeg(-3.4, -2.2, 0.18, COLORS.side1, ['A', 'B'], false));
      staticGroupA.add(buildAng(-4.8, 2.2, 0.1, 3.0, COLORS.triA, ['P', 'Q', 'R'], false));
      staticGroupB = new THREE.Group();
      staticGroupB.add(buildSeg(3.4, -2.2, -0.25, COLORS.triB, ['C', 'D'], false));
      staticGroupB.add(buildAng(1.8, 2.2, -0.15, 4.2, COLORS.triB, ['X', 'Y', 'Z'], false));

      segMovingGroup = buildSeg(-3.4, -2.2, 0.18, COLORS.moving, ["A'", "B'"], true);
      angMovingGroup = buildAng(-4.8, 2.2, 0.1, 3.0, COLORS.moving, ["P'", "Q'", "R'"], true);
      stageGroup.add(staticGroupA, staticGroupB, segMovingGroup, angMovingGroup);
    }

    // =========================================================================
    // 6. SCENE BUILD & ANIMATION UPDATE
    // =========================================================================
    function clearStage() {
      allLabels.forEach(lbl => { if (lbl.element && lbl.element.parentNode) lbl.element.parentNode.removeChild(lbl.element); });
      allLabels = []; allMarks = [];
      while (stageGroup.children.length > 0) stageGroup.remove(stageGroup.children[0]);
      staticGroupA = staticGroupB = movingGroup = movingPlateMat = segMovingGroup = angMovingGroup = null;
    }

    function applyPose(obj, pose, liftY = 0) {
      obj.position.set(pose.x, liftY, pose.z);
      obj.rotation.order = 'YXZ';
      obj.rotation.y = pose.yaw;
      obj.rotation.x = pose.flip;
      obj.rotation.z = 0;
    }

    function buildSlideScene() {
      clearStage();
      clearDrawingCanvas();
      currentConfig = getSlideConfig(state.slideIdx, state.subMode);

      if (currentConfig.kind === 'seg-angle') {
        buildSegAngleScene();
      } else if (currentConfig.kind === 'app-isosceles') {
        const A = vec2(0, -3.4), B = vec2(-3.4, 1.5), C = vec2(3.4, 1.5), D = vec2(0, 1.5);
        staticGroupA = buildTriangleAssembly([A, B, D], {
          fillColor: COLORS.triA, fillOpacity: 0.25, vertexNames: ['A', 'B', 'D'],
          highlights: { sides: [0, 2], angles: [0, 2] }, isRight: true, rightVertexIdx: 2,
          showSideLengths: false, showAngleValues: false
        }).group;
        staticGroupA.position.y = 0.03;

        staticGroupB = buildTriangleAssembly([A, C, D], {
          fillColor: COLORS.triB, fillOpacity: 0.25, vertexNames: ['', 'C', ''],
          highlights: { sides: [0, 2], angles: [0, 2] }, isRight: true, rightVertexIdx: 2,
          showSideLengths: false, showAngleValues: false
        }).group;
        staticGroupB.position.y = 0.03;

        const builtMov = buildTriangleAssembly([A, B, D], {
          fillColor: COLORS.moving, fillOpacity: 0.48, vertexNames: ['', "B'", ''],
          highlights: { sides: [0, 2], angles: [0, 2] }, isRight: true, rightVertexIdx: 2,
          isMoving: true, thickness: 0.08
        });
        movingGroup = builtMov.group; movingPlateMat = builtMov.plateMat;
        movingGroup.position.y = 0.05;

        stageGroup.add(buildHingeAxis(-3.8, 1.8));
        const sharedLbl = createCSS2DLabel('\\text{แกนพับ (ด้านร่วม } \\overline{AD}\\text{)}', true, 'label-accent');
        sharedLbl.position.set(0, 0.55, -0.9);
        stageGroup.add(sharedLbl, staticGroupA, staticGroupB, movingGroup);
      } else if (currentConfig.kind === 'app-river') {
        const A = vec2(-3.8, -2.2), B = vec2(-3.8, 1.8), C = vec2(0, 0), E = vec2(3.8, 2.2), D = vec2(3.8, -1.8);
        const riverMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1.8, 9.4),
          new THREE.MeshStandardMaterial({ color: COLORS.river, transparent: true, opacity: 0.30, roughness: 0.2, side: THREE.DoubleSide })
        );
        riverMesh.rotation.x = -Math.PI / 2;
        riverMesh.position.set(-3.8, 0.005, -0.2);
        stageGroup.add(riverMesh);

        const riverLbl = createCSS2DLabel('คลอง (วัด AB ข้ามฝั่งไม่ได้)', false, 'label-accent');
        riverLbl.position.set(-3.8, 0.35, -3.5);
        stageGroup.add(riverLbl);

        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 16), new THREE.MeshStandardMaterial({ color: COLORS.hinge }));
        pin.position.set(0, 0.22, 0);
        stageGroup.add(pin);

        staticGroupA = buildTriangleAssembly([A, B, C], {
          fillColor: COLORS.triA, fillOpacity: 0.25, vertexNames: ['A', 'B', 'C'],
          highlights: { sides: [1, 2], angles: [2] }, showSideLengths: true, showAngleValues: false, customSideUnit: 'ม.'
        }).group;
        staticGroupA.position.y = 0.03;

        staticGroupB = buildTriangleAssembly([E, D, C], {
          fillColor: COLORS.triB, fillOpacity: 0.25, vertexNames: ['E', 'D', ''],
          highlights: { sides: [1, 2], angles: [2] }, showSideLengths: true, showAngleValues: false, customSideUnit: 'ม.'
        }).group;
        staticGroupB.position.y = 0.03;

        const edLbl = createCSS2DLabel('ED = 4.0\\text{ ม. (วัดบนฝั่ง)}', true, 'label-measure');
        edLbl.position.set(4.8, 0.40, 0.2);
        stageGroup.add(edLbl);

        const builtMov = buildTriangleAssembly([A, B, C], {
          fillColor: COLORS.moving, fillOpacity: 0.48, vertexNames: ["A'", "B'", ''],
          highlights: { sides: [1, 2], angles: [2] }, isMoving: true, thickness: 0.08
        });
        movingGroup = builtMov.group; movingPlateMat = builtMov.plateMat;
        movingGroup.position.y = 0.06;
        stageGroup.add(staticGroupA, staticGroupB, movingGroup);
      } else if (currentConfig.kind === 'app-kite') {
        const A = vec2(0, -3.2), B = vec2(-3.4, -0.7), C = vec2(0, 3.0), D = vec2(3.4, -0.7);
        staticGroupA = buildTriangleAssembly([A, B, C], {
          fillColor: COLORS.triA, fillOpacity: 0.25, vertexNames: ['A', 'B', 'C'],
          highlights: { sides: [0, 1, 2], angles: [] }, showSideLengths: false, showAngleValues: false
        }).group;
        staticGroupA.position.y = 0.03;

        staticGroupB = buildTriangleAssembly([A, D, C], {
          fillColor: COLORS.triB, fillOpacity: 0.25, vertexNames: ['', 'D', ''],
          highlights: { sides: [0, 1, 2], angles: [] }, showSideLengths: false, showAngleValues: false
        }).group;
        staticGroupB.position.y = 0.03;

        const builtMov = buildTriangleAssembly([A, B, C], {
          fillColor: COLORS.moving, fillOpacity: 0.48, vertexNames: ['', "B'", ''],
          highlights: { sides: [0, 1, 2], angles: [] }, isMoving: true, thickness: 0.08
        });
        movingGroup = builtMov.group; movingPlateMat = builtMov.plateMat;
        movingGroup.position.y = 0.05;

        stageGroup.add(buildHingeAxis(-3.6, 3.4));
        const sharedLbl = createCSS2DLabel('\\text{แกนพับ (ด้านร่วม } \\overline{AC}\\text{)}', true, 'label-accent');
        sharedLbl.position.set(0, 0.55, 0.3);
        stageGroup.add(sharedLbl, staticGroupA, staticGroupB, movingGroup);
      } else {
        staticGroupA = buildTriangleAssembly(currentConfig.localA, {
          fillColor: COLORS.triA, fillOpacity: 0.25, vertexNames: ['A', 'B', 'C'],
          highlights: currentConfig.highlights, isRight: currentConfig.isRight, scale: 1
        }).group;
        applyPose(staticGroupA, currentConfig.startPose, 0.03);

        staticGroupB = buildTriangleAssembly(currentConfig.localB, {
          fillColor: COLORS.triB, fillOpacity: 0.25, vertexNames: ['D', 'E', 'F'],
          highlights: currentConfig.highlights, isRight: currentConfig.isRight, scale: currentConfig.scaleB
        }).group;
        applyPose(staticGroupB, currentConfig.targetPose, 0.03);

        const builtMov = buildTriangleAssembly(currentConfig.localA, {
          fillColor: COLORS.moving, fillOpacity: 0.45, vertexNames: ["A'", "B'", "C'"],
          highlights: currentConfig.highlights, isRight: currentConfig.isRight, scale: 1, isMoving: true, thickness: 0.08
        });
        movingGroup = builtMov.group; movingPlateMat = builtMov.plateMat;

        const needsFlip = Math.abs(currentConfig.targetPose.flip - currentConfig.startPose.flip) > 0.1;
        stageGroup.add(
          buildTrajectoryArc(currentConfig.startPose, currentConfig.targetPose, needsFlip ? 3.2 : 1.45),
          staticGroupA, staticGroupB, movingGroup
        );
        if (currentConfig.isSSA) {
          stageGroup.add(buildSSACompass(currentConfig.compassCenter, currentConfig.compassRadius, currentConfig.targetPose));
        }
      }

      applyLabelsVisibility();
      updateAnimationPose();
      renderTopAndOverlays();
    }

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function updateAnimationPose() {
      if (!currentConfig) return;
      const t = state.progress;
      const e = easeInOutCubic(t);
      const pct = Math.round(t * 100);

      if (currentConfig.kind === 'seg-angle') {
        const lift = 0.08 + Math.sin(Math.PI * t) * 1.4;
        if (segMovingGroup) {
          segMovingGroup.position.set(-3.4 + (3.4 - -3.4) * e, lift, -2.2);
          segMovingGroup.rotation.y = 0.18 + (-0.25 - 0.18) * e;
        }
        if (angMovingGroup) {
          angMovingGroup.position.set(-4.8 + (1.8 - -4.8) * e, lift, 2.2);
          angMovingGroup.rotation.y = 0.1 + (-0.15 - 0.1) * e;
        }
      } else if (currentConfig.kind === 'app-isosceles' || currentConfig.kind === 'app-kite') {
        if (movingGroup) {
          movingGroup.position.set(0, 0.05, 0);
          movingGroup.rotation.set(0, 0, -Math.PI * e);
        }
        if (movingPlateMat) {
          movingPlateMat.color.setHex(t >= 0.98 ? COLORS.matchGlow : COLORS.moving);
          movingPlateMat.opacity = t >= 0.98 ? 0.56 : 0.46;
        }
      } else if (currentConfig.kind === 'app-river') {
        if (movingGroup) {
          movingGroup.position.set(0, 0.06 + Math.sin(Math.PI * t) * 1.3, 0);
          movingGroup.rotation.set(0, Math.PI * e, 0);
        }
        if (movingPlateMat) {
          movingPlateMat.color.setHex(t >= 0.98 ? COLORS.matchGlow : COLORS.moving);
          movingPlateMat.opacity = t >= 0.98 ? 0.56 : 0.46;
        }
      } else if (movingGroup) {
        const s = currentConfig.startPose, d = currentConfig.targetPose;
        const x = s.x + (d.x - s.x) * e;
        const z = s.z + (d.z - s.z) * e;
        const yaw = s.yaw + (d.yaw - s.yaw) * e;
        const flip = s.flip + (d.flip - s.flip) * e;
        const needsFlip = Math.abs(d.flip - s.flip) > 0.1;
        const liftY = 0.08 + Math.sin(Math.PI * t) * (needsFlip ? 3.2 : 1.45);
        applyPose(movingGroup, { x, z, yaw, flip }, liftY);

        if (movingPlateMat) {
          movingPlateMat.color.setHex(t >= 0.98 ? (currentConfig.isCongruent ? COLORS.matchGlow : COLORS.failGlow) : COLORS.moving);
          movingPlateMat.opacity = t >= 0.98 ? 0.55 : 0.44;
        }
      }

      const dot = document.getElementById('status-dot');
      const txt = document.getElementById('status-text');
      if (t >= 0.98) {
        if (currentConfig.isCongruent) {
          dot.className = 'w-3 h-3 rounded-full bg-emerald-500';
          txt.textContent = 'ทับกันสนิท! ✓';
        } else {
          dot.className = 'w-3 h-3 rounded-full bg-rose-600';
          txt.textContent = 'ทับไม่สนิท! ✗';
        }
      } else if (t <= 0.02) {
        dot.className = 'w-3 h-3 rounded-full bg-slate-400';
        txt.textContent = 'เริ่มต้น 0%';
      } else {
        dot.className = 'w-3 h-3 rounded-full bg-sky-500';
        txt.textContent = `กำลังเคลื่อนที่ ${pct}%`;
      }
    }

    // =========================================================================
    // 7. CLASSROOM UI RENDERING (TOP ASSERTION, PROOF BOARD, SLIDE DRAWER)
    // =========================================================================
    function renderTopAndOverlays() {
      if (!currentConfig) return;
      const badgeEl = document.getElementById('slide-badge');
      badgeEl.textContent = currentConfig.badge;
      badgeEl.style.backgroundColor = currentConfig.badgeColor;

      document.getElementById('slide-question-chip').textContent = currentConfig.question;
      document.getElementById('slide-assertion').textContent = currentConfig.assertion;
      renderKaTeXSafe(document.getElementById('top-formula'), currentConfig.formula);
      syncAnswerRevealUI();

      // Submode pills
      const subBox = document.getElementById('submode-pills');
      if (currentConfig.subOptions) {
        subBox.classList.remove('hidden');
        subBox.innerHTML = '';
        currentConfig.subOptions.forEach(item => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn-teach rounded-lg px-3 py-1.5 text-xs sm:text-sm font-bold ' + (state.subMode === item.id ? 'active' : '');
          b.textContent = item.label;
          b.addEventListener('click', () => {
            state.answerHidden = true;
            state.subMode = item.id;
            state.progress = 0;
            state.playing = false;
            document.getElementById('scrubber').value = 0;
            syncPlayButton();
            buildSlideScene();
          });
          subBox.appendChild(b);
        });
      } else {
        subBox.classList.add('hidden');
      }

      document.getElementById('slide-counter').textContent = `${state.slideIdx + 1} / ${SLIDE_META.length}`;
      renderProofModal();
      renderSlideDrawer();
    }

    function syncAnswerRevealUI() {
      const formula = document.getElementById('top-formula');
      formula.hidden = state.answerHidden;
      formula.style.display = state.answerHidden ? 'none' : '';
      document.getElementById('slide-assertion').textContent = state.answerHidden
        ? 'ลองทายก่อนทาบรูป แล้วบอกว่าใช้ข้อมูลคู่ไหน' : currentConfig.assertion;
      document.getElementById('btn-reveal').setAttribute('aria-expanded', String(!state.answerHidden));
      document.getElementById('btn-reveal').textContent = state.answerHidden ? '👁️ เปิดเฉลย' : '👁️ ซ่อนเฉลย';
      document.getElementById('btn-reveal').classList.toggle('active', state.answerHidden);
    }

    function renderProofModal() {
      if (!currentConfig) return;
      document.getElementById('proof-title').textContent = currentConfig.proofTitle || '';
      const ol = document.getElementById('proof-steps-list');
      ol.innerHTML = '';
      (currentConfig.proofSteps || []).forEach((st, i) => {
        const shown = i < state.proofStepCount;
        const li = document.createElement('li');
        li.className = 'rounded-xl p-3 border transition-all ' + (shown ? 'opacity-100' : 'opacity-25');
        li.style.borderColor = 'var(--border-soft)';
        const lbl = document.createElement('div');
        lbl.className = 'text-xs font-bold text-blue-600 mb-1';
        lbl.textContent = st.label;
        const body = document.createElement('div');
        body.className = 'text-sm sm:text-base font-medium overflow-x-auto';
        if (shown) renderKaTeXSafe(body, st.tex);
        else body.textContent = 'กด "เปิดขั้นถัดไป" เพื่อเฉลย...';
        li.appendChild(lbl);
        li.appendChild(body);
        ol.appendChild(li);
      });

      const stepBtn = document.getElementById('btn-proof-step');
      const total = (currentConfig.proofSteps || []).length;
      stepBtn.textContent = state.proofStepCount >= total ? 'ครบทุกขั้นแล้ว ✓' : `เปิดขั้นที่ ${state.proofStepCount + 1}/${total} ▶`;
    }

    function renderSlideDrawer() {
      const list = document.getElementById('slide-list');
      list.innerHTML = '';
      SLIDE_META.forEach((m, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-teach w-full text-left rounded-xl px-3 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 ' + (i === state.slideIdx ? 'active' : '');
        b.innerHTML = `<span class="opacity-70 shrink-0">${i + 1}.</span><span class="truncate">${m.shortTitle}</span>`;
        b.addEventListener('click', () => {
          goToSlide(i);
          state.drawerOpen = false;
          document.getElementById('slide-drawer').classList.add('hidden');
        });
        list.appendChild(b);
      });
    }

    function goToSlide(idx) {
      state.answerHidden = true;
      state.slideIdx = (idx + SLIDE_META.length) % SLIDE_META.length;
      if (state.slideIdx === 0) state.subMode = 'no-flip';
      else if (state.slideIdx === 8) state.subMode = 'isosceles';
      else if (state.slideIdx === 9) state.subMode = 'aaa';
      state.progress = 0;
      state.playing = false;
      state.proofStepCount = 1;
      document.getElementById('scrubber').value = 0;
      syncPlayButton();
      buildSlideScene();
    }

    function applyLabelsVisibility() {
      allLabels.forEach(l => { l.visible = state.showLabels; });
      allMarks.forEach(m => { m.visible = state.showLabels; });
      document.getElementById('btn-labels').classList.toggle('active', state.showLabels);
    }

    // =========================================================================
    // 8. CLASSROOM SCREEN ANNOTATION PEN
    // =========================================================================
    const drawCanvas = document.getElementById('draw-canvas');
    const drawCtx = drawCanvas.getContext('2d');
    let isDrawing = false;

    function resizeDrawCanvas() {
      drawCanvas.width = window.innerWidth;
      drawCanvas.height = window.innerHeight;
    }
    resizeDrawCanvas();

    function clearDrawingCanvas() {
      drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    }

    function setPenMode(active) {
      state.penActive = active;
      drawCanvas.style.pointerEvents = active ? 'auto' : 'none';
      drawCanvas.style.cursor = active ? 'crosshair' : 'default';
      document.getElementById('pen-toolbar').classList.toggle('hidden', !active);
      document.getElementById('btn-pen').classList.toggle('pen-active', active);
    }

    drawCanvas.addEventListener('pointerdown', e => {
      if (!state.penActive) return;
      isDrawing = true;
      drawCtx.beginPath();
      drawCtx.moveTo(e.clientX, e.clientY);
    });
    drawCanvas.addEventListener('pointermove', e => {
      if (!state.penActive || !isDrawing) return;
      drawCtx.strokeStyle = state.penColor;
      drawCtx.lineWidth = 4.5;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCtx.lineTo(e.clientX, e.clientY);
      drawCtx.stroke();
    });
    window.addEventListener('pointerup', () => { isDrawing = false; });

    document.querySelectorAll('.pen-color').forEach(btn => {
      btn.addEventListener('click', () => {
        state.penColor = btn.dataset.color;
        document.querySelectorAll('.pen-color').forEach(b => b.classList.remove('ring-2', 'ring-blue-600'));
        btn.classList.add('ring-2', 'ring-blue-600');
      });
    });
    document.getElementById('btn-pen-clear').addEventListener('click', clearDrawingCanvas);
    document.getElementById('btn-pen-done').addEventListener('click', () => setPenMode(false));

    // =========================================================================
    // 9. CAMERA PRESETS, THEME & EVENT LISTENERS
    // =========================================================================
    let camAnim = null;
    const CAM_MODES = [
      { label: '🎥 3D', pos: [0, 12.2, 13.6], tgt: [0, 0, 0] },
      { label: '🎥 บน', pos: [0, 19.0, 0.01], tgt: [0, 0, 0] },
      { label: '🎥 ข้าง', pos: [0, 4.0, 16.5], tgt: [0, 0.8, 0] }
    ];

    function animateCameraTo(pos, tgt) {
      camAnim = {
        startPos: camera.position.clone(),
        endPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(tgt[0], tgt[1], tgt[2]),
        t: 0
      };
    }

    function applyTheme() {
      document.body.classList.toggle('dark-mode', state.darkMode);
      scene.background = new THREE.Color(state.darkMode ? 0x0b1120 : 0xf8fafc);
      floorMat.color.setHex(state.darkMode ? 0x0f172a : 0xf8fafc);

      scene.remove(gridHelper);
      gridHelper = new THREE.GridHelper(32, 32, state.darkMode ? 0x334155 : 0xcbd5e1, state.darkMode ? 0x1e293b : 0xe2e8f0);
      gridHelper.position.y = -0.01;
      scene.add(gridHelper);
      document.getElementById('btn-theme').textContent = state.darkMode ? '☀️' : '🌙';
    }

    function syncPlayButton() {
      document.getElementById('play-icon').textContent = state.playing ? '⏸' : '▶';
      document.getElementById('play-label').textContent = state.playing ? 'หยุด' : 'เล่น 3D';
    }

    document.getElementById('btn-prev').addEventListener('click', () => goToSlide(state.slideIdx - 1));
    document.getElementById('btn-next').addEventListener('click', () => goToSlide(state.slideIdx + 1));

    document.getElementById('btn-slide-menu').addEventListener('click', () => {
      state.drawerOpen = !state.drawerOpen;
      document.getElementById('slide-drawer').classList.toggle('hidden', !state.drawerOpen);
    });
    document.getElementById('btn-close-drawer').addEventListener('click', () => {
      state.drawerOpen = false;
      document.getElementById('slide-drawer').classList.add('hidden');
    });

    document.getElementById('btn-play').addEventListener('click', () => {
      if (state.progress >= 0.99) {
        state.progress = 0;
        document.getElementById('scrubber').value = 0;
      }
      state.playing = !state.playing;
      syncPlayButton();
    });

    document.getElementById('scrubber').addEventListener('input', e => {
      state.playing = false;
      syncPlayButton();
      state.progress = parseFloat(e.target.value) / 100;
      updateAnimationPose();
    });

    document.getElementById('btn-snap').addEventListener('click', () => {
      state.playing = false;
      syncPlayButton();
      state.progress = state.progress < 0.5 ? 1 : 0;
      document.getElementById('scrubber').value = state.progress * 100;
      updateAnimationPose();
    });

    document.getElementById('btn-reveal').addEventListener('click', () => {
      state.answerHidden = !state.answerHidden;
      syncAnswerRevealUI();
    });
    document.getElementById('top-formula-wrap').addEventListener('click', () => {
      state.answerHidden = !state.answerHidden;
      syncAnswerRevealUI();
    });

    document.getElementById('btn-proof').addEventListener('click', () => {
      state.proofOpen = !state.proofOpen;
      document.getElementById('proof-modal').classList.toggle('hidden', !state.proofOpen);
      document.getElementById('btn-proof').classList.toggle('active', state.proofOpen);
    });
    document.getElementById('btn-close-proof').addEventListener('click', () => {
      state.proofOpen = false;
      document.getElementById('proof-modal').classList.add('hidden');
      document.getElementById('btn-proof').classList.remove('active');
    });
    document.getElementById('btn-proof-step').addEventListener('click', () => {
      const total = (currentConfig && currentConfig.proofSteps) ? currentConfig.proofSteps.length : 4;
      if (state.proofStepCount < total) {
        state.proofStepCount += 1;
        renderProofModal();
      }
    });
    document.getElementById('btn-proof-reset').addEventListener('click', () => {
      state.proofStepCount = 1;
      renderProofModal();
    });

    document.getElementById('btn-pen').addEventListener('click', () => setPenMode(!state.penActive));

    document.getElementById('btn-cam-toggle').addEventListener('click', () => {
      state.camModeIdx = (state.camModeIdx + 1) % CAM_MODES.length;
      const m = CAM_MODES[state.camModeIdx];
      document.getElementById('btn-cam-toggle').textContent = m.label;
      animateCameraTo(m.pos, m.tgt);
    });

    document.getElementById('btn-labels').addEventListener('click', () => {
      state.showLabels = !state.showLabels;
      applyLabelsVisibility();
    });

    document.getElementById('btn-theme').addEventListener('click', () => {
      state.darkMode = !state.darkMode;
      applyTheme();
    });

    // Presenter Keyboard Shortcuts (Clicker & Keyboard Friendly!)
    window.addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') { goToSlide(state.slideIdx + 1); }
      else if (e.key === 'ArrowLeft') { goToSlide(state.slideIdx - 1); }
      else if (e.key === ' ') {
        e.preventDefault();
        document.getElementById('btn-play').click();
      } else if (e.key === 'r' || e.key === 'R') {
        state.answerHidden = !state.answerHidden;
        syncAnswerRevealUI();
      }
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.zoom = Math.min(1, camera.aspect / 1.39);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      labelRenderer.setSize(window.innerWidth, window.innerHeight);
      resizeDrawCanvas();
    });

    // =========================================================================
    // 10. ANIMATION LOOP & INIT
    // =========================================================================
    let lastTime = performance.now();

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (state.playing) {
        state.progress = Math.min(1, state.progress + dt * 0.34);
        document.getElementById('scrubber').value = (state.progress * 100).toFixed(1);
        updateAnimationPose();
        if (state.progress >= 1) {
          state.playing = false;
          syncPlayButton();
        }
      }

      if (camAnim) {
        camAnim.t = Math.min(1, camAnim.t + dt * 2.6);
        const e = easeInOutCubic(camAnim.t);
        camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, e);
        controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, e);
        if (camAnim.t >= 1) camAnim = null;
      }

      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    }

    window.addEventListener('load', () => {
      applyTheme();
      buildSlideScene();
      requestAnimationFrame(animate);
    });
window.KruSceneReady = true;
