// ================= STATE =================
    const TOPIC_ORDER = ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7'];

    const state = {
      topic: '1.1',
      activeStep: 0,
      theme: 'light',
      largeFont: false,
      hideAnswer: true, // Classroom prediction mode!
      showSteps: false,
      guideTab: 'think',
      a: 3,
      b: 2,
      c: -1,
      d: 3,
      iPower: 1,
      showIPower: true,
      op12: 'add',
      conjFlip: 0,
      locus14: 'vector',
      radius14: 2.5,
      pow15: 3,
      rootN16: 4,
      poly17: 'quad_complex',
      showSurface17: true
    };

    const TOPIC_META = {
      '1.1': {
        badge: '1.1 จำนวนเชิงซ้อน & กำลังของ i',
        hint: 'ลากจุด z แล้วทายตำแหน่งของกำลังของ i ก่อนเปิดเฉลย',
        note: 'จำนวนเชิงซ้อน z = a + bi แทนจุด (a, b) บนระนาบเชิงซ้อน โดยมี Re(z) = a และ Im(z) = b ส่วนกำลังของ i หมุนทวนเข็มนาฬิกาทีละ 90° วนรอบทุก 4 ค่า (i, -1, -i, 1)',
        think: 'ลองซ่อนคำตอบแล้วปรับ n เป็น 15 นักเรียนคิดจากเศษหาร 4 ได้ไหมว่า i¹⁵ อยู่บนแกนใด ก่อนกดเฉลย?',
        steps: [
          { title: 'ขั้นที่ 1: รู้จักแกนจริง-แกนจินตภาพ', desc: 'ชี้ให้ดูจุด z = 3 + 2i ว่าเทียบได้กับคู่อันดับ (3, 2)', apply: { a: 3, b: 2, iPower: 1, showIPower: false }, cam: 'top' },
          { title: 'ขั้นที่ 2: ดูการหมุนของ iⁿ ทีละ 90°', desc: 'เปิดวงกลมหนึ่งหน่วยและเลื่อน n = 1, 2, 3, 4 ให้เห็นการวนรอบ', apply: { a: 3, b: 2, iPower: 2, showIPower: true }, cam: 'top' },
          { title: 'ขั้นที่ 3: ทดสอบหารด้วย 4 (n = 15)', desc: 'กด "ซ่อนคำตอบ" ให้นักเรียนทายค่า i¹⁵ แล้วค่อยกดเฉลย', apply: { a: 3, b: 2, iPower: 15, showIPower: true }, cam: '3d' }
        ],
        presets: [
          { label: '-3 + 4i (Q2)', apply: { a: -3, b: 4, iPower: 1 } },
          { label: '0 - 3i (จินตภาพแท้)', apply: { a: 0, b: -3, iPower: 3 } },
          { label: 'i⁴ = 1', apply: { a: 2, b: 2, iPower: 4, showIPower: true } }
        ]
      },
      '1.2': {
        badge: '1.2 พีชคณิตและสังยุค',
        hint: 'ลาก z₁ (ฟ้า) และ z₂ (ม่วง) หรือพลิกสังยุค 3 มิติ',
        note: 'การบวกใช้กฎสี่เหลี่ยมด้านขนาน สังยุค z̄ = a - bi คือภาพสะท้อนข้ามแกนจริง (พลิก 180° รอบแกน Re) และผลคูณ z·z̄ = a² + b² เป็นจำนวนจริงเสมอ',
        think: 'ก่อนเลื่อนมุมพลิก 3 มิติไปที่ 180° นักเรียนลองทายว่าสังยุคของ 3 + 2i จะตกที่จตุภาคใด และ z·z̄ มีค่าเท่าไร?',
        steps: [
          { title: 'ขั้นที่ 1: การบวกแบบสี่เหลี่ยมด้านขนาน', desc: 'นำส่วนจริงบวกส่วนจริง ส่วนจินตภาพบวกส่วนจินตภาพ', apply: { op12: 'add', a: 3, b: 2, c: -1, d: 3 }, cam: 'top' },
          { title: 'ขั้นที่ 2: พลิก 3 มิติหาสังยุค (z̄)', desc: 'หมุนมุมพลิกจาก 0° → 180° ข้ามแกนจริงให้เห็นภาพสะท้อน', apply: { op12: 'conj', a: 3, b: 2, conjFlip: 180 }, cam: '3d' },
          { title: 'ขั้นที่ 3: การคูณและหารจำนวนเชิงซ้อน', desc: 'สาธิตการหาร (4+2i)/(1+i) โดยคูณด้วยสังยุคของตัวส่วน', apply: { op12: 'div', a: 4, b: 2, c: 1, d: 1 }, cam: 'top' }
        ],
        presets: [
          { label: 'ลบ: (3+2i)-(1+3i)', apply: { op12: 'sub', a: 3, b: 2, c: 1, d: 3 } },
          { label: 'คูณ: (2+i)(1+2i)', apply: { op12: 'mul', a: 2, b: 1, c: 1, d: 2 } }
        ]
      },
      '1.3': {
        badge: '1.3 รากที่สองของจำนวนเชิงซ้อน',
        hint: 'สังเกตว่ารากที่สอง w₁, w₂ อยู่ตรงข้ามกัน 180° เสมอ',
        note: 'รากที่สองของ z ≠ 0 มี 2 ค่าเสมอคือ w₁ และ w₂ = -w₁ อยู่ตรงข้ามกันผ่านจุดกำเนิด มีขนาดเท่ากับ √|z| ใช้สูตร r = √(a²+b²) แยกกรณี b ≥ 0 และ b < 0',
        think: 'เมื่อเปลี่ยน z = 3 + 4i เป็น z = 3 - 4i (b ติดลบ) เครื่องหมายตรงกลางของรากที่สองเปลี่ยนไปอย่างไร?',
        steps: [
          { title: 'ขั้นที่ 1: กรณี b ≥ 0 (z = 3 + 4i)', desc: 'เลขลงตัว r = 5 ได้รากที่สอง ±(2 + i) พร้อมเปิดดูวิธีคิด', apply: { a: 3, b: 4 }, cam: 'top' },
          { title: 'ขั้นที่ 2: กรณี b < 0 (z = 3 - 4i)', desc: 'เปรียบเทียบเครื่องหมายลบตรงกลางได้ ±(2 - i)', apply: { a: 3, b: -4 }, cam: 'top' },
          { title: 'ขั้นที่ 3: รากที่สองของจำนวนจริงลบ (z = -4)', desc: 'แสดงให้เห็นว่า √(-4) = ±2i อยู่บนแกนจินตภาพ', apply: { a: -4, b: 0 }, cam: 'top' }
        ],
        presets: [
          { label: 'z = 0 + 2i', apply: { a: 0, b: 2 } },
          { label: 'z = -3 + 4i', apply: { a: -3, b: 4 } }
        ]
      },
      '1.4': {
        badge: '1.4 กราฟและค่าสัมบูรณ์',
        hint: 'เชื่อมโยง |z| กับระยะห่าง วงกลม และเส้นแบ่งครึ่งตั้งฉาก',
        note: 'ค่าสัมบูรณ์ |z| = √(a²+b²) คือระยะห่างจากจุดกำเนิด สมการ |z - z₀| ≤ R คือบริเวณวงกลมรัศมี R และ |z - z₁| = |z - z₂| คือเส้นแบ่งครึ่งตั้งฉาก',
        think: 'ลองซ่อนคำตอบแล้วให้โจทย์ |z - (2 + i)| ≤ 2.5 ให้นักเรียนบอกจุดศูนย์กลางและรัศมีก่อนกดเฉลย',
        steps: [
          { title: 'ขั้นที่ 1: ความหมาย |z| ด้วยพีทาโกรัส', desc: 'z = 3 + 4i เกิดสามเหลี่ยมมุมฉาก 3-4-5 ระยะห่างคือ 5', apply: { locus14: 'vector', a: 3, b: 4 }, cam: 'top' },
          { title: 'ขั้นที่ 2: กราฟวงกลม |z - z₀| ≤ R', desc: 'ลากจุดศูนย์กลาง z₀ และปรับรัศมี R ดูพื้นที่สีเขียว', apply: { locus14: 'circle', a: 2, b: 1, radius14: 2.5 }, cam: 'top' },
          { title: 'ขั้นที่ 3: เส้นแบ่งครึ่งตั้งฉาก |z-z₁|=|z-z₂|', desc: 'จุดทุกจุดบนเส้นสีเขียวอยู่ห่างจาก z₁ และ z₂ เท่ากัน', apply: { locus14: 'bisector', a: -2, b: 0, c: 2, d: 2 }, cam: 'top' }
        ],
        presets: [
          { label: 'วงกลมศูนย์กลาง (0,0)', apply: { locus14: 'circle', a: 0, b: 0, radius14: 3 } },
          { label: 'z = -3 - 4i', apply: { locus14: 'vector', a: -3, b: -4 } }
        ]
      },
      '1.5': {
        badge: '1.5 รูปเชิงขั้วและเดอมัวฟ์',
        hint: 'ดูมุม θ ที่วัดจากแกนจริงบวก และการหมุนยกกำลัง zⁿ',
        note: 'รูปเชิงขั้ว z = r(cos θ + i sin θ) ต้องเช็กจตุภาคจากเครื่องหมาย (a, b) เสมอ ทฤษฎีบทเดอมัวฟ์ zⁿ = rⁿ(cos nθ + i sin nθ) คือขนาดยกกำลัง n และมุมคูณ n',
        think: 'หาก z = 1 + i มีมุม 45° นักเรียนลองทายว่า z⁴ จะหมุนไปตกที่มุมกี่องศา และอยู่บนแกนใด?',
        steps: [
          { title: 'ขั้นที่ 1: แปลง z = 1 + i เป็นรูปเชิงขั้ว', desc: 'ขนาด r = √2 มุม 45° ลองยกกำลัง n = 4 จะได้มุม 180° (-4)', apply: { a: 1, b: 1, pow15: 4 }, cam: '3d' },
          { title: 'ขั้นที่ 2: ระวังจตุภาค Q2 (z = -1 + i)', desc: 'จุดอยู่จตุภาคที่ 2 มุมจริงคือ 135° ไม่ใช่ -45°', apply: { a: -1, b: 1, pow15: 3 }, cam: 'top' },
          { title: 'ขั้นที่ 3: เมื่อ |z| < 1 เกลียวจะวนเข้า', desc: 'z = 0.5 + 0.5i ยิ่งยกกำลังสูง ยิ่งเข้าใกล้จุดกำเนิด', apply: { a: 0.5, b: 0.5, pow15: 5 }, cam: '3d' }
        ],
        presets: [
          { label: 'z = 1 - i (Q4, 315°)', apply: { a: 1, b: -1, pow15: 2 } },
          { label: 'z = -1 - i (Q3, 225°)', apply: { a: -1, b: -1, pow15: 3 } }
        ]
      },
      '1.6': {
        badge: '1.6 รากที่ n ของจำนวนเชิงซ้อน',
        hint: 'สังเกตรูป n เหลี่ยมด้านเท่ามุมเท่าและระยะห่างมุม 360°/n',
        note: 'รากที่ n ของ z ≠ 0 มีครบ n ค่า เรียงตัวบนวงกลมรัศมี r^(1/n) ห่างกันมุมละ 360°/n เป็นจุดยอดรูป n เหลี่ยมด้านเท่า และผลบวกรากทั้งหมดเท่ากับ 0',
        think: 'รากที่ 4 ของ -4 ห่างกันมุมละกี่องศา และเมื่อนำรากทั้ง 4 ค่ามาบวกกันจะได้เท่าไร?',
        steps: [
          { title: 'ขั้นที่ 1: รากที่ 3 ของ 1 (สามเหลี่ยมด้านเท่า)', desc: 'มุมเริ่ม 0° ห่างกันทีละ 120° เกิดจุดยอด 3 จุดสมมาตร', apply: { a: 1, b: 0, rootN16: 3 }, cam: 'top' },
          { title: 'ขั้นที่ 2: รากที่ 4 ของ -4 (สี่เหลี่ยมจัตุรัส)', desc: 'z = -4 มีมุม 180° รากแรกจึงเริ่มที่ 45° แล้วบวกทีละ 90°', apply: { a: -4, b: 0, rootN16: 4 }, cam: 'top' },
          { title: 'ขั้นที่ 3: รากที่ 6 ของ 1 (หกเหลี่ยมด้านเท่า)', desc: 'ห่างกันมุมละ 60° เห็นความสมมาตรชัดเจนทั้ง 6 ราก', apply: { a: 1, b: 0, rootN16: 6 }, cam: 'top' }
        ],
        presets: [
          { label: 'รากที่ 5 ของ 1', apply: { a: 1, b: 0, rootN16: 5 } },
          { label: 'รากที่ 3 ของ 8i', apply: { a: 0, b: 4, rootN16: 3 } }
        ]
      },
      '1.7': {
        badge: '1.7 สมการพหุนามตัวแปรเดียว (3D)',
        hint: 'หมุนฉาก 3D ดูจุดสีแดงที่พื้นผิว |P(z)| แตะระนาบศูนย์',
        note: 'ความสูงของพื้นผิวคือ |P(z)| จุดที่กรวยแตะพื้น (|P(z)| = 0) คือรากของสมการ พหุนามสัมประสิทธิ์จำนวนจริงจะมีรากเชิงซ้อนมาเป็นคู่สังยุค (a ± bi) เสมอ',
        think: 'ลองหมุนดูมุมด้านข้าง (Side View) แล้วสังเกตว่าทำไมกราฟของ z² + 4 = 0 จึงไม่แตะแกนจริงเลย แต่แตะแกนจินตภาพที่ ±2i?',
        steps: [
          { title: 'ขั้นที่ 1: สมการที่ไม่มีรากจริง (z² + 4 = 0)', desc: 'เห็นกรวย 2 ยอดลงแตะพื้นตรง 2i และ -2i บนแกนจินตภาพ', apply: { poly17: 'quad_complex', showSurface17: true }, cam: '3d' },
          { title: 'ขั้นที่ 2: รากสังยุค (z² - 2z + 5 = 0)', desc: 'รากคือ 1 + 2i และ 1 - 2i สมมาตรข้ามแกนจริงเสมอ', apply: { poly17: 'quad_shifted', showSurface17: true }, cam: '3d' },
          { title: 'ขั้นที่ 3: ดีกรี 3 มีครบ 3 ราก (z³ - 8 = 0)', desc: 'มีรากจริง 1 ค่า (z = 2) และคู่รากสังยุคเชิงซ้อน 2 ค่า', apply: { poly17: 'cubic_unity', showSurface17: true }, cam: '3d' }
        ],
        presets: [
          { label: 'z³ - 2z² + 4z - 8 = 0', apply: { poly17: 'cubic_mixed', showSurface17: true } }
        ]
      }
    };

    const POLYS_17 = {
      quad_complex: {
        name: 'z² + 4 = 0',
        latex: 'P(z) = z^2 + 4 = 0',
        eval: (x, y) => [x * x - y * y + 4, 2 * x * y],
        roots: [{ re: 0, im: 2, label: '2i' }, { re: 0, im: -2, label: '-2i' }],
        factorLatex: '(z - 2i)(z + 2i) = 0',
        steps: [
          'z^2 = -4',
          'z = \\pm\\sqrt{-4} = \\pm 2i',
          '\\text{คำตอบทั้ง 2 ค่าคือ } 2i \\text{ และ } -2i \\text{ (เป็นสังยุคกัน)}'
        ]
      },
      quad_shifted: {
        name: 'z² - 2z + 5 = 0',
        latex: 'P(z) = z^2 - 2z + 5 = 0',
        eval: (x, y) => [x * x - y * y - 2 * x + 5, 2 * x * y - 2 * y],
        roots: [{ re: 1, im: 2, label: '1+2i' }, { re: 1, im: -2, label: '1-2i' }],
        factorLatex: '(z - (1+2i))(z - (1-2i)) = 0',
        steps: [
          '\\text{ใช้สูตรกำลังสอง: } z = \\frac{2 \\pm \\sqrt{(-2)^2 - 4(1)(5)}}{2}',
          'z = \\frac{2 \\pm \\sqrt{-16}}{2} = \\frac{2 \\pm 4i}{2}',
          'z = 1 + 2i \\text{ และ } z = 1 - 2i'
        ]
      },
      cubic_unity: {
        name: 'z³ - 8 = 0',
        latex: 'P(z) = z^3 - 8 = 0',
        eval: (x, y) => [x * x * x - 3 * x * y * y - 8, 3 * x * x * y - y * y * y],
        roots: [
          { re: 2, im: 0, label: '2' },
          { re: -1, im: Math.sqrt(3), label: '-1+\\sqrt{3}i' },
          { re: -1, im: -Math.sqrt(3), label: '-1-\\sqrt{3}i' }
        ],
        factorLatex: '(z - 2)(z^2 + 2z + 4) = 0',
        steps: [
          '\\text{แยกผลต่างกำลังสาม: } (z - 2)(z^2 + 2z + 4) = 0',
          '\\text{ได้รากจริง } z = 2 \\text{ และแก้ } z^2 + 2z + 4 = 0',
          'z = \\frac{-2 \\pm \\sqrt{-12}}{2} = -1 \\pm \\sqrt{3}i'
        ]
      },
      cubic_mixed: {
        name: 'z³ - 2z² + 4z - 8 = 0',
        latex: 'P(z) = z^3 - 2z^2 + 4z - 8 = 0',
        eval: (x, y) => {
          const r2 = x * x - y * y, i2 = 2 * x * y;
          const r3 = r2 * x - i2 * y, i3 = r2 * y + i2 * x;
          return [r3 - 2 * r2 + 4 * x - 8, i3 - 2 * i2 + 4 * y];
        },
        roots: [
          { re: 2, im: 0, label: '2' },
          { re: 0, im: 2, label: '2i' },
          { re: 0, im: -2, label: '-2i' }
        ],
        factorLatex: '(z - 2)(z - 2i)(z + 2i) = 0',
        steps: [
          '\\text{จับคู่ดึงตัวร่วม: } z^2(z - 2) + 4(z - 2) = 0',
          '(z - 2)(z^2 + 4) = 0',
          '\\text{ได้คำตอบครบ 3 ค่าคือ } z = 2,\\; 2i,\\; -2i'
        ]
      }
    };

    // ================= THREE.JS SETUP =================
    const container = document.getElementById('scene-container');
    const labelLayer = document.getElementById('label-layer');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camera.position.set(7.5, 8.5, 9.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    function resizeStage() {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.zoom = Math.min(1, camera.aspect / 1.19);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updatePinnedLabels();
    }

    const controls = {
      enabled: true,
      target: new THREE.Vector3(0, 0, 0),
      spherical: new THREE.Spherical().setFromVector3(camera.position.clone()),
      targetSpherical: new THREE.Spherical().setFromVector3(camera.position.clone()),
      isDragging: false,
      lastX: 0,
      lastY: 0,
      lastPinchDist: 0,
      setFromPosition(x, y, z, tx = 0, ty = 0, tz = 0) {
        this.target.set(tx, ty, tz);
        const offset = new THREE.Vector3(x - tx, y - ty, z - tz);
        this.targetSpherical.setFromVector3(offset);
        this.spherical.copy(this.targetSpherical);
        this.apply();
      },
      apply() {
        this.spherical.radius = Math.max(4, Math.min(30, this.spherical.radius));
        this.spherical.phi = Math.max(0.03, Math.min(Math.PI / 2 - 0.03, this.spherical.phi));
        camera.position.setFromSpherical(this.spherical).add(this.target);
        camera.lookAt(this.target);
      },
      update() {
        this.spherical.theta += (this.targetSpherical.theta - this.spherical.theta) * 0.14;
        this.spherical.phi += (this.targetSpherical.phi - this.spherical.phi) * 0.14;
        this.spherical.radius += (this.targetSpherical.radius - this.spherical.radius) * 0.14;
        this.apply();
      }
    };

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(8, 14, 10);
    scene.add(dirLight);

    function cToVec(re, im, y = 0) { return new THREE.Vector3(re, y, -im); }

    const baseGroup = new THREE.Group();
    const dynamicGroup = new THREE.Group();
    scene.add(baseGroup);
    scene.add(dynamicGroup);

    let draggables = [];
    const pinnedLabels = [];

    function updatePinnedLabels() {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w < 10 || h < 10) return;
      const v = new THREE.Vector3();
      for (const item of pinnedLabels) {
        v.copy(item.pos).project(camera);
        if (v.z > 1) {
          item.el.style.display = 'none';
        } else {
          item.el.style.display = 'block';
          const sx = (v.x * 0.5 + 0.5) * w;
          const sy = (-v.y * 0.5 + 0.5) * h;
          item.el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        }
      }
    }

    function clearGroup(group) {
      while (group.children.length > 0) {
        const obj = group.children[0];
        group.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      }
      for (let i = pinnedLabels.length - 1; i >= 0; i--) {
        if (pinnedLabels[i].group === group) {
          pinnedLabels[i].el.remove();
          pinnedLabels.splice(i, 1);
        }
      }
    }

    // ================= MATH RENDERING =================
    function texToHtmlFallback(tex) {
      return tex
        .replace(/\\text\{([^}]*)\}/g, '$1')
        .replace(/\\operatorname\{([^}]*)\}/g, '$1')
        .replace(/\\bar\{([^}]*)\}/g, '$1\u0304')
        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
        .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
        .replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>')
        .replace(/_\{([^}]*)\}/g, '<sub>$1</sub>')
        .replace(/\\quad/g, '&nbsp;&nbsp;')
        .replace(/\\;/g, '&nbsp;')
        .replace(/\\!/g, '')
        .replace(/\\Rightarrow/g, '⇒')
        .replace(/\\cdot/g, '·')
        .replace(/\\pm/g, '±')
        .replace(/\\le/g, '≤')
        .replace(/\\approx/g, '≈')
        .replace(/\\dots/g, '…')
        .replace(/\\sum/g, '∑')
        .replace(/\\in/g, '∈')
        .replace(/\\mathbb\{R\}/g, 'ℝ')
        .replace(/\\cos/g, 'cos')
        .replace(/\\sin/g, 'sin')
        .replace(/\\left/g, '')
        .replace(/\\right/g, '')
        .replace(/\^\\circ/g, '°')
        .replace(/\\,/g, ' ');
    }

    function renderMathInto(el, tex) {
      if (typeof katex !== 'undefined') {
        try { katex.render(tex, el, { throwOnError: false, displayMode: false }); return; } catch (e) {}
      }
      el.innerHTML = texToHtmlFallback(tex);
    }

    function renderKaTeX(elId, tex) {
      const el = document.getElementById(elId);
      if (el) renderMathInto(el, tex);
    }

    function renderWorkedSteps(stepsArr) {
      const list = document.getElementById('steps-list');
      list.innerHTML = '';
      if (state.hideAnswer) {
        const li = document.createElement('li');
        li.style.color = 'var(--accent-warn)';
        li.textContent = 'กำลังอยู่ในโหมดซ่อนคำตอบ — กดปุ่ม "เฉลยคำตอบ" (หรือ Space) เพื่อแสดงวิธีคิด';
        list.appendChild(li);
        return;
      }
      stepsArr.forEach(tex => {
        const li = document.createElement('li');
        const span = document.createElement('span');
        renderMathInto(span, tex);
        li.appendChild(span);
        list.appendChild(li);
      });
    }

    function addLabel(latexStr, pos, extraClass = '') {
      const div = document.createElement('div');
      div.className = `pin-label ${extraClass}`.trim();
      renderMathInto(div, latexStr);
      labelLayer.appendChild(div);
      pinnedLabels.push({ el: div, pos: pos.clone(), group: dynamicGroup });
      return div;
    }

    function addBaseLabel(text, pos) {
      const div = document.createElement('div');
      div.className = 'pin-label axis';
      div.textContent = text;
      labelLayer.appendChild(div);
      pinnedLabels.push({ el: div, pos: pos.clone(), group: baseGroup });
    }

    function buildBaseGrid() {
      clearGroup(baseGroup);
      const isDark = state.theme === 'dark';
      scene.background = new THREE.Color(isDark ? 0x0b1120 : 0xeef2f6);

      const grid = new THREE.GridHelper(12, 12, isDark ? 0x334155 : 0x94a3b8, isDark ? 0x1e293b : 0xcbd5e1);
      grid.position.y = -0.01;
      baseGroup.add(grid);

      const axisMat = new THREE.LineBasicMaterial({ color: isDark ? 0x94a3b8 : 0x334155 });
      baseGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-6.3, 0, 0), new THREE.Vector3(6.3, 0, 0)]), axisMat));
      baseGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 6.3), new THREE.Vector3(0, 0, -6.3)]), axisMat));

      const unitPts = [];
      for (let i = 0; i <= 64; i++) {
        const t = (i / 64) * Math.PI * 2;
        unitPts.push(cToVec(Math.cos(t), Math.sin(t), 0.005));
      }
      const ucLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(unitPts),
        new THREE.LineDashedMaterial({ color: isDark ? 0x475569 : 0x94a3b8, dashSize: 0.15, gapSize: 0.12 })
      );
      ucLine.computeLineDistances();
      baseGroup.add(ucLine);

      addBaseLabel('Re (แกนจริง)', new THREE.Vector3(6.7, 0.1, 0));
      addBaseLabel('Im (แกนจินตภาพ)', new THREE.Vector3(0, 0.1, -6.7));
    }

    function addVector(from, to, colorHex, radius = 0.055) {
      const dir = new THREE.Vector3().subVectors(to, from);
      const len = dir.length();
      if (len < 0.02) return;
      dynamicGroup.add(new THREE.ArrowHelper(dir.clone().normalize(), from, len, colorHex, Math.min(0.35, len * 0.25), 0.18));
      const shaftLen = Math.max(0.01, len - Math.min(0.32, len * 0.22));
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, shaftLen, 12),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.1 })
      );
      cyl.position.copy(from).addScaledVector(dir.clone().normalize(), shaftLen / 2);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      dynamicGroup.add(cyl);
    }

    function addPointSphere(pos, colorHex, size = 0.2, dragKey = null) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(size, 24, 24),
        new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.2, roughness: 0.25 })
      );
      mesh.position.copy(pos);
      dynamicGroup.add(mesh);
      if (dragKey) draggables.push({ mesh, key: dragKey });
      return mesh;
    }

    function addDashedLine(p1, p2, colorHex) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([p1, p2]),
        new THREE.LineDashedMaterial({ color: colorHex, dashSize: 0.18, gapSize: 0.12 })
      );
      line.computeLineDistances();
      dynamicGroup.add(line);
    }

    function addCircleXZ(cx, cy, r, colorHex, filled = false) {
      if (r <= 0.01) return;
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        pts.push(cToVec(cx + r * Math.cos(t), cy + r * Math.sin(t), 0.02));
      }
      dynamicGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: colorHex })));
      if (filled) {
        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(r, 64),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.15, side: THREE.DoubleSide })
        );
        disc.rotation.x = -Math.PI / 2;
        disc.position.copy(cToVec(cx, cy, 0.01));
        dynamicGroup.add(disc);
      }
    }

    function addAngleArc(thetaRad, radius, colorHex) {
      if (thetaRad <= 0.02) return;
      const steps = Math.max(16, Math.ceil((thetaRad / (Math.PI * 2)) * 64));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * thetaRad;
        pts.push(cToVec(radius * Math.cos(t), radius * Math.sin(t), 0.03));
      }
      dynamicGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: colorHex })));
    }

    function fmt(v) {
      const r = Math.round(v * 100) / 100;
      if (Math.abs(r) < 0.005) return '0';
      return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/\.?0+$/, '');
    }

    function fmtComplexTex(re, im) {
      const r = Math.round(re * 100) / 100;
      const m = Math.round(im * 100) / 100;
      if (Math.abs(m) < 0.005) return fmt(r);
      const absM = Math.abs(m);
      const imPart = Math.abs(absM - 1) < 0.005 ? 'i' : `${fmt(absM)}i`;
      if (Math.abs(r) < 0.005) return m < 0 ? `-${imPart}` : imPart;
      return m < 0 ? `${fmt(r)} - ${imPart}` : `${fmt(r)} + ${imPart}`;
    }

    function getPolar(re, im) {
      const r = Math.hypot(re, im);
      let theta = r < 1e-6 ? 0 : Math.atan2(im, re);
      if (theta < 0) theta += 2 * Math.PI;
      return { r, theta, deg: (theta * 180) / Math.PI };
    }

    // ================= SCENE UPDATER =================
    function updateGuideBox() {
      const meta = TOPIC_META[state.topic];
      document.getElementById('guide-content').textContent = state.guideTab === 'note' ? meta.note : meta.think;
      document.getElementById('tab-guide-note').classList.toggle('active', state.guideTab === 'note');
      document.getElementById('tab-guide-think').classList.toggle('active', state.guideTab === 'think');
    }

    function updateScene() {
      clearGroup(dynamicGroup);
      draggables = [];

      const C_BLUE = state.theme === 'dark' ? 0x38bdf8 : 0x0284c7;
      const C_PURPLE = state.theme === 'dark' ? 0xa855f7 : 0x7c3aed;
      const C_GREEN = state.theme === 'dark' ? 0x34d399 : 0x059669;
      const C_AMBER = state.theme === 'dark' ? 0xfbbf24 : 0xd97706;
      const C_ROSE = 0xe11d48;
      const origin = new THREE.Vector3(0, 0, 0);

      const { a, b, c, d, hideAnswer } = state;
      const meta = TOPIC_META[state.topic];
      document.getElementById('hud-badge').textContent = meta.badge;
      document.getElementById('hud-hint').textContent = meta.hint;
      updateGuideBox();

      let steps = [];

      if (state.topic === '1.1') {
        const pZ = cToVec(a, b);
        addDashedLine(cToVec(a, 0), pZ, C_BLUE);
        addDashedLine(cToVec(0, b), pZ, C_BLUE);
        addVector(origin, pZ, C_BLUE);
        addPointSphere(pZ, C_BLUE, 0.22, 'z1');
        addLabel(`z = ${fmtComplexTex(a, b)}`, cToVec(a, b, 0.48));

        const n = state.iPower;
        const rem = ((n % 4) + 4) % 4;
        const q = Math.floor(n / 4);
        const iCoords = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        const iTex = ['1', 'i', '-1', '-i'];
        if (state.showIPower) {
          addCircleXZ(0, 0, 1, C_AMBER, false);
          if (!hideAnswer) {
            const [ix, iy] = iCoords[rem];
            const pI = cToVec(ix, iy, 0.05);
            addVector(origin, pI, C_AMBER, 0.045);
            addPointSphere(pI, C_AMBER, 0.16);
            addLabel(`i^{${n}} = ${iTex[rem]}`, cToVec(ix, iy, 0.45), 'amber');
          }
        }

        renderKaTeX('hud-formula-main', `z = ${fmtComplexTex(a, b)} \\quad (\\operatorname{Re}=${fmt(a)},\\; \\operatorname{Im}=${fmt(b)})`);
        renderKaTeX('hud-formula-sub', hideAnswer ? `i^{${n}} = \\text{? (ทายคำตอบ)}` : `i^{${n}} = ${iTex[rem]} \\;(\\text{เศษ } ${rem})`);
        steps = [
          `\\text{นำเลขชี้กำลัง } ${n} \\text{ หารด้วย } 4: \\; ${n} = 4(${q}) + ${rem}`,
          `i^{${n}} = (i^4)^{${q}} \\cdot i^{${rem}} = 1^{${q}} \\cdot i^{${rem}} = ${iTex[rem]}`
        ];
      }

      else if (state.topic === '1.2') {
        const p1 = cToVec(a, b);
        addVector(origin, p1, C_BLUE);
        addPointSphere(p1, C_BLUE, 0.22, 'z1');
        addLabel(`z_1 = ${fmtComplexTex(a, b)}`, cToVec(a, b, 0.48));

        if (state.op12 === 'conj') {
          const rad = (state.conjFlip * Math.PI) / 180;
          const pFlip = cToVec(a, b * Math.cos(rad), Math.abs(b) * Math.sin(rad));
          const pConj = cToVec(a, -b, 0);

          const arcPts = [];
          for (let i = 0; i <= 36; i++) {
            const t = (i / 36) * Math.PI;
            arcPts.push(cToVec(a, b * Math.cos(t), Math.abs(b) * Math.sin(t)));
          }
          dynamicGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), new THREE.LineBasicMaterial({ color: C_AMBER })));

          if (!hideAnswer) {
            addVector(origin, pConj, C_PURPLE, 0.045);
            addPointSphere(pConj, C_PURPLE, 0.18);
            addLabel(`\\bar{z}_1 = ${fmtComplexTex(a, -b)}`, cToVec(a, -b, 0.45), 'purple');
          }
          if (state.conjFlip > 0 && state.conjFlip < 180) {
            addVector(origin, pFlip, C_AMBER, 0.045);
            addPointSphere(pFlip, C_AMBER, 0.18);
          }

          const prod = a * a + b * b;
          renderKaTeX('hud-formula-main', hideAnswer ? `\\bar{z}_1 = \\text{?}` : `\\bar{z}_1 = ${fmtComplexTex(a, -b)}`);
          renderKaTeX('hud-formula-sub', hideAnswer ? `z_1 \\cdot \\bar{z}_1 = \\text{?}` : `z_1 \\cdot \\bar{z}_1 = ${fmt(prod)} \\in \\mathbb{R}`);
          steps = [
            `\\text{กลับเครื่องหมายหน้าส่วนจินตภาพ: } \\bar{z}_1 = ${fmtComplexTex(a, -b)}`,
            `z_1 \\cdot \\bar{z}_1 = (${fmt(a)})^2 + (${fmt(b)})^2 = ${fmt(a * a)} + ${fmt(b * b)} = ${fmt(prod)}`
          ];
        } else {
          const p2 = cToVec(c, d);
          addVector(origin, p2, C_PURPLE);
          addPointSphere(p2, C_PURPLE, 0.22, 'z2');
          addLabel(`z_2 = ${fmtComplexTex(c, d)}`, cToVec(c, d, 0.48), 'purple');

          let rx = 0, ry = 0, opTex = '', qTex = '';
          if (state.op12 === 'add') {
            rx = a + c; ry = b + d;
            qTex = `z_1 + z_2 = \\text{?}`;
            opTex = `z_1 + z_2 = ${fmtComplexTex(rx, ry)}`;
            steps = [`(${fmt(a)} + (${fmt(c)})) + (${fmt(b)} + (${fmt(d)}))i = ${fmtComplexTex(rx, ry)}`];
            if (!hideAnswer) { addDashedLine(p1, cToVec(rx, ry), C_GREEN); addDashedLine(p2, cToVec(rx, ry), C_GREEN); }
          } else if (state.op12 === 'sub') {
            rx = a - c; ry = b - d;
            qTex = `z_1 - z_2 = \\text{?}`;
            opTex = `z_1 - z_2 = ${fmtComplexTex(rx, ry)}`;
            steps = [`(${fmt(a)} - (${fmt(c)})) + (${fmt(b)} - (${fmt(d)}))i = ${fmtComplexTex(rx, ry)}`];
            if (!hideAnswer) addDashedLine(p2, p1, C_GREEN);
          } else if (state.op12 === 'mul') {
            rx = a * c - b * d; ry = a * d + b * c;
            qTex = `z_1 z_2 = \\text{?}`;
            opTex = `z_1 z_2 = ${fmtComplexTex(rx, ry)}`;
            steps = [
              `(${fmtComplexTex(a, b)})(${fmtComplexTex(c, d)})`,
              `\\text{ส่วนจริง } = (${fmt(a)})(${fmt(c)}) - (${fmt(b)})(${fmt(d)}) = ${fmt(rx)}`,
              `\\text{ส่วนจินตภาพ } = (${fmt(a)})(${fmt(d)}) + (${fmt(b)})(${fmt(c)}) = ${fmt(ry)}`
            ];
          } else {
            const denom = c * c + d * d;
            qTex = `\\frac{z_1}{z_2} = \\text{?}`;
            if (denom > 1e-6) {
              rx = (a * c + b * d) / denom;
              ry = (b * c - a * d) / denom;
              opTex = `\\frac{z_1}{z_2} = ${fmtComplexTex(rx, ry)}`;
              steps = [
                `\\text{คูณด้วยสังยุค } \\bar{z}_2 = ${fmtComplexTex(c, -d)} \\text{ ทั้งเศษและส่วน}`,
                `\\text{ตัวส่วน } = (${fmt(c)})^2 + (${fmt(d)})^2 = ${fmt(denom)}`,
                `\\text{ผลลัพธ์ } = \\frac{${fmtComplexTex(a * c + b * d, b * c - a * d)}}{${fmt(denom)}} = ${fmtComplexTex(rx, ry)}`
              ];
            } else {
              opTex = `\\text{ตัวหาร } z_2 = 0`;
              steps = [`\\text{ไม่สามารถหารด้วย } 0 \\text{ ได้}`];
            }
          }
          if (!hideAnswer) {
            const pRes = cToVec(rx, ry);
            addVector(origin, pRes, C_GREEN);
            addPointSphere(pRes, C_GREEN, 0.2);
            addLabel(fmtComplexTex(rx, ry), cToVec(rx, ry, 0.55), 'green');
          }

          renderKaTeX('hud-formula-main', hideAnswer ? qTex : opTex);
          renderKaTeX('hud-formula-sub', `z_1=${fmtComplexTex(a, b)},\\; z_2=${fmtComplexTex(c, d)}`);
        }
      }

      else if (state.topic === '1.3') {
        const pZ = cToVec(a, b);
        const r = Math.hypot(a, b);
        addVector(origin, pZ, C_BLUE);
        addPointSphere(pZ, C_BLUE, 0.22, 'z1');
        addLabel(`z = ${fmtComplexTex(a, b)}`, cToVec(a, b, 0.48));

        const xRoot = Math.sqrt(Math.max(0, (r + a) / 2));
        const yMag = Math.sqrt(Math.max(0, (r - a) / 2));
        const yRoot = b >= 0 ? yMag : -yMag;

        if (!hideAnswer) {
          const w1 = cToVec(xRoot, yRoot);
          const w2 = cToVec(-xRoot, -yRoot);
          addCircleXZ(0, 0, Math.sqrt(r), C_GREEN, false);
          addVector(origin, w1, C_GREEN);
          addVector(origin, w2, C_GREEN);
          addPointSphere(w1, C_GREEN, 0.18);
          addPointSphere(w2, C_GREEN, 0.18);
          addDashedLine(w1, w2, C_GREEN);
          addLabel(`w_1 = ${fmtComplexTex(xRoot, yRoot)}`, cToVec(xRoot, yRoot, 0.45), 'green');
          addLabel(`w_2 = ${fmtComplexTex(-xRoot, -yRoot)}`, cToVec(-xRoot, -yRoot, 0.45), 'green');
        }

        const signStr = b >= 0 ? '+' : '-';
        renderKaTeX('hud-formula-main', hideAnswer ? `\\text{รากที่สองของ } ${fmtComplexTex(a, b)} = \\text{?}` : `w = \\pm\\left(${fmtComplexTex(xRoot, yRoot)}\\right)`);
        renderKaTeX('hud-formula-sub', `r = |z| = ${fmt(r)}`);
        steps = [
          `\\text{หาค่าสัมบูรณ์: } r = \\sqrt{(${fmt(a)})^2 + (${fmt(b)})^2} = ${fmt(r)}`,
          `\\text{เนื่องจาก } b ${b >= 0 ? '\\ge' : '<'} 0 \\text{ ใช้เครื่องหมาย } (${signStr})`,
          `w = \\pm\\left(\\sqrt{\\frac{${fmt(r)}+(${fmt(a)})}{2}} ${signStr} \\sqrt{\\frac{${fmt(r)}-(${fmt(a)})}{2}}\\,i\\right) = \\pm(${fmtComplexTex(xRoot, yRoot)})`
        ];
      }

      else if (state.topic === '1.4') {
        if (state.locus14 === 'vector') {
          const pZ = cToVec(a, b);
          const r = Math.hypot(a, b);
          addVector(origin, pZ, C_BLUE);
          addPointSphere(pZ, C_BLUE, 0.22, 'z1');
          addDashedLine(cToVec(a, 0), pZ, C_AMBER);
          addDashedLine(origin, cToVec(a, 0), C_GREEN);
          addLabel(`z = ${fmtComplexTex(a, b)}`, cToVec(a, b, 0.48));
          if (!hideAnswer) {
            addCircleXZ(0, 0, r, C_BLUE, false);
            addLabel(`|z| = ${fmt(r)}`, cToVec(a / 2, b / 2, 0.35), 'amber');
          }

          renderKaTeX('hud-formula-main', hideAnswer ? `|${fmtComplexTex(a, b)}| = \\text{?}` : `|z| = \\sqrt{(${fmt(a)})^2 + (${fmt(b)})^2} = ${fmt(r)}`);
          renderKaTeX('hud-formula-sub', `\\text{จุด } (${fmt(a)}, ${fmt(b)})`);
          steps = [
            `|z| = \\sqrt{a^2 + b^2} = \\sqrt{(${fmt(a)})^2 + (${fmt(b)})^2}`,
            `|z| = \\sqrt{${fmt(a * a)} + ${fmt(b * b)}} = \\sqrt{${fmt(a * a + b * b)}} = ${fmt(r)}`
          ];
        } else if (state.locus14 === 'circle') {
          const p0 = cToVec(a, b);
          const R = state.radius14;
          addPointSphere(p0, C_BLUE, 0.22, 'z1');
          addLabel(`z_0 = ${fmtComplexTex(a, b)}`, cToVec(a, b, 0.48));
          if (!hideAnswer) {
            addCircleXZ(a, b, R, C_GREEN, true);
            addDashedLine(p0, cToVec(a + R, b), C_AMBER);
            addLabel(`R = ${fmt(R)}`, cToVec(a + R / 2, b, 0.3), 'amber');
          }
          renderKaTeX('hud-formula-main', `|z - (${fmtComplexTex(a, b)})| \\le ${fmt(R)}`);
          renderKaTeX('hud-formula-sub', hideAnswer ? `\\text{กราฟคือรูปใด?}` : `\\text{วงกลมศูนย์กลาง } (${fmt(a)}, ${fmt(b)}),\\; R = ${fmt(R)}`);
          steps = [
            `\\text{เปรียบเทียบกับรูปมาตรฐาน } |z - z_0| \\le R`,
            `\\text{จุดศูนย์กลางคือ } z_0 = (${fmt(a)}, ${fmt(b)}) \\text{ และรัศมี } R = ${fmt(R)}`
          ];
        } else {
          const p1 = cToVec(a, b);
          const p2 = cToVec(c, d);
          addPointSphere(p1, C_BLUE, 0.22, 'z1');
          addPointSphere(p2, C_PURPLE, 0.22, 'z2');
          addDashedLine(p1, p2, C_AMBER);
          addLabel(`z_1`, cToVec(a, b, 0.45));
          addLabel(`z_2`, cToVec(c, d, 0.45), 'purple');

          const mx = (a + c) / 2, my = (b + d) / 2;
          const dx = c - a, dy = d - b;
          const dist = Math.hypot(dx, dy);
          if (!hideAnswer && dist > 0.05) {
            const nx = -dy / dist, ny = dx / dist;
            dynamicGroup.add(new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([cToVec(mx - nx * 7, my - ny * 7, 0.03), cToVec(mx + nx * 7, my + ny * 7, 0.03)]),
              new THREE.LineBasicMaterial({ color: C_GREEN })
            ));
            addPointSphere(cToVec(mx, my), C_GREEN, 0.12);
          }

          renderKaTeX('hud-formula-main', `|z - (${fmtComplexTex(a, b)})| = |z - (${fmtComplexTex(c, d)})|`);
          renderKaTeX('hud-formula-sub', hideAnswer ? `\\text{กราฟคือเส้นตรงแบบใด?}` : `\\text{เส้นแบ่งครึ่งตั้งฉากผ่าน } (${fmt(mx)}, ${fmt(my)})`);
          steps = [
            `\\text{จุด } z \\text{ อยู่ห่างจาก } z_1(${fmt(a)},${fmt(b)}) \\text{ และ } z_2(${fmt(c)},${fmt(d)}) \\text{ เท่ากัน}`,
            `\\text{จุดกึ่งกลาง } M = \\left(\\frac{${fmt(a)}+(${fmt(c)})}{2}, \\frac{${fmt(b)}+(${fmt(d)})}{2}\\right) = (${fmt(mx)}, ${fmt(my)})`
          ];
        }
      }

      else if (state.topic === '1.5') {
        const { r, theta, deg } = getPolar(a, b);
        const n = state.pow15;
        const pZ = cToVec(a, b);

        addVector(origin, pZ, C_BLUE);
        addPointSphere(pZ, C_BLUE, 0.22, 'z1');
        addAngleArc(theta, Math.min(1.1, r * 0.45), C_AMBER);
        addLabel(`z`, cToVec(a, b, 0.45));

        if (!hideAnswer) {
          const trailPts = [];
          for (let k = 1; k <= n; k++) {
            const rk = Math.pow(r, k);
            const tk = theta * k;
            const visR = Math.min(5.6, rk);
            const pk = cToVec(visR * Math.cos(tk), visR * Math.sin(tk), k * 0.16);
            trailPts.push(pk);
            if (k > 1) {
              const isLast = k === n;
              addVector(new THREE.Vector3(0, k * 0.16, 0), pk, isLast ? C_GREEN : C_PURPLE, isLast ? 0.055 : 0.035);
              addPointSphere(pk, isLast ? C_GREEN : C_PURPLE, isLast ? 0.2 : 0.13);
              if (isLast) addLabel(`z^{${n}}`, pk.clone().add(new THREE.Vector3(0, 0.45, 0)), 'green');
            }
          }
          if (trailPts.length > 1) {
            dynamicGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(trailPts), new THREE.LineBasicMaterial({ color: C_AMBER })));
          }
        }

        const rn = Math.pow(r, n);
        const znRe = rn * Math.cos(theta * n);
        const znIm = rn * Math.sin(theta * n);
        renderKaTeX('hud-formula-main', `z = ${fmt(r)}(\\cos ${deg.toFixed(1)}^\\circ + i\\sin ${deg.toFixed(1)}^\\circ)`);
        renderKaTeX('hud-formula-sub', hideAnswer ? `z^{${n}} = \\text{?}` : `z^{${n}} = ${fmt(rn)}\\operatorname{cis}(${(deg * n).toFixed(1)}^\\circ)`);
        steps = [
          `\\text{แปลงเป็นเชิงขั้ว: } r = ${fmt(r)},\\; \\theta = ${deg.toFixed(1)}^\\circ`,
          `\\text{เดอมัวฟ์: } z^{${n}} = (${fmt(r)})^{${n}}\\operatorname{cis}(${n} \\cdot ${deg.toFixed(1)}^\\circ) = ${fmt(rn)}\\operatorname{cis}(${(deg * n).toFixed(1)}^\\circ)`,
          `\\text{แปลงกลับเป็นรูปมาตรฐาน } \\approx ${fmtComplexTex(znRe, znIm)}`
        ];
      }

      else if (state.topic === '1.6') {
        const { r, theta, deg } = getPolar(a, b);
        const n = state.rootN16;
        const pZ = cToVec(a, b);

        addDashedLine(origin, pZ, C_BLUE);
        addPointSphere(pZ, C_BLUE, 0.2, 'z1');
        addLabel(`z`, cToVec(a, b, 0.45));

        const rootR = r < 1e-6 ? 0 : Math.pow(r, 1 / n);
        const visR = Math.max(1.2, rootR * 1.65);

        if (!hideAnswer) {
          addCircleXZ(0, 0, visR, C_GREEN, false);
          const polyPts = [];
          for (let k = 0; k < n; k++) {
            const ang = (theta + 2 * Math.PI * k) / n;
            const pk = cToVec(visR * Math.cos(ang), visR * Math.sin(ang), 0.04);
            polyPts.push(pk);
            addVector(origin, pk, C_GREEN, 0.04);
            addPointSphere(pk, C_GREEN, 0.16);
            addLabel(`z_{${k}}`, cToVec((visR + 0.55) * Math.cos(ang), (visR + 0.55) * Math.sin(ang), 0.25), 'green');
          }
          if (polyPts.length > 2) {
            polyPts.push(polyPts[0].clone());
            dynamicGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(polyPts), new THREE.LineBasicMaterial({ color: C_AMBER })));
          }
        }

        const stepDeg = 360 / n;
        renderKaTeX('hud-formula-main', hideAnswer ? `\\text{หารากที่ } ${n} \\text{ ของ } ${fmtComplexTex(a, b)}` : `z_k = ${fmt(rootR)}\\operatorname{cis}\\!\\left(${(deg / n).toFixed(1)}^\\circ + ${stepDeg.toFixed(1)}^\\circ k\\right)`);
        renderKaTeX('hud-formula-sub', hideAnswer ? `\\text{ห่างกันมุมละกี่องศา?}` : `k = 0 \\dots ${n - 1},\\; \\sum z_k = 0`);
        steps = [
          `\\text{เขียนเชิงขั้ว: } z = ${fmt(r)}\\operatorname{cis}(${deg.toFixed(1)}^\\circ)`,
          `\\text{รัศมีราก: } r^{1/${n}} = ${fmt(rootR)}, \\text{ มุมแรก } \\theta_0 = \\frac{${deg.toFixed(1)}^\\circ}{${n}} = ${(deg / n).toFixed(1)}^\\circ`,
          `\\text{บวกมุมเพิ่มทีละ } \\frac{360^\\circ}{${n}} = ${stepDeg.toFixed(1)}^\\circ \\text{ จนครบ } ${n} \\text{ ค่า}`
        ];
      }

      else if (state.topic === '1.7') {
        const poly = POLYS_17[state.poly17];

        if (state.showSurface17) {
          const seg = 52;
          const geo = new THREE.PlaneGeometry(6.4, 6.4, seg, seg);
          geo.rotateX(-Math.PI / 2);

          const posAttr = geo.attributes.position;
          const colors = [];
          const colLow = new THREE.Color(0x10b981);
          const colMid = new THREE.Color(0x0284c7);
          const colHigh = new THREE.Color(0x7c3aed);

          for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const im = -posAttr.getZ(i);
            const [pr, pi] = poly.eval(x, im);
            const h = Math.min(4.6, Math.log1p(Math.hypot(pr, pi)) * 1.15);
            posAttr.setY(i, h);
            const t = Math.min(1, h / 4.0);
            const cOut = t < 0.45 ? colLow.clone().lerp(colMid, t / 0.45) : colMid.clone().lerp(colHigh, (t - 0.45) / 0.55);
            colors.push(cOut.r, cOut.g, cOut.b);
          }
          geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
          geo.computeVertexNormals();

          dynamicGroup.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
            vertexColors: true, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.35
          })));
          dynamicGroup.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
            color: state.theme === 'dark' ? 0xffffff : 0x0f172a, wireframe: true, transparent: true, opacity: 0.08
          })));
        }

        if (!hideAnswer) {
          poly.roots.forEach(rt => {
            addPointSphere(cToVec(rt.re, rt.im, 0.08), C_ROSE, 0.22);
            addLabel(`z = ${rt.label}`, cToVec(rt.re, rt.im, 0.68), 'amber');
          });
        }

        renderKaTeX('hud-formula-main', poly.latex);
        renderKaTeX('hud-formula-sub', hideAnswer ? `\\text{หาคำตอบทั้งหมดใน } \\mathbb{C}` : poly.factorLatex);
        steps = poly.steps;
      }

      renderWorkedSteps(steps);
      updatePinnedLabels();
    }

    // ================= CONTROLS, STEPS & PRESETS BUILDER =================
    const sliderRefs = {};

    function sliderHTML(key, label, min, max, step, val) {
      return `
        <div>
          <div class="flex justify-between items-center mb-1">
            <span class="font-medium text-xs">${label}</span>
            <span data-val-for="${key}" class="font-mono text-xs px-1.5 py-0.5 rounded" style="background: var(--bg-header); border: 1px solid var(--border);">${val}</span>
          </div>
          <input data-slider="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${val}">
        </div>`;
    }

    function buildPresetsAndControls() {
      const idx = TOPIC_ORDER.indexOf(state.topic);
      document.getElementById('topic-select').value = state.topic;
      document.getElementById('step-counter').textContent = `${idx + 1} / ${TOPIC_ORDER.length}`;
      document.getElementById('btn-prev').disabled = idx === 0;
      document.getElementById('btn-prev').style.opacity = idx === 0 ? '0.45' : '1';
      document.getElementById('btn-next').disabled = idx === TOPIC_ORDER.length - 1;
      document.getElementById('btn-next').style.opacity = idx === TOPIC_ORDER.length - 1 ? '0.45' : '1';

      document.querySelectorAll('#topic-pills [data-topic]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.topic === state.topic);
      });

      // Render 3-Step Guided Teaching Flow
      const stepsBox = document.getElementById('lesson-steps');
      const lessonSteps = TOPIC_META[state.topic].steps || [];
      stepsBox.innerHTML = lessonSteps.map((st, i) => `
        <button type="button" data-lstep="${i}" class="step-card ${state.activeStep === i ? 'active' : ''} w-full rounded-xl px-3 py-2">
          <div class="text-xs font-bold leading-snug">${st.title}</div>
          <div class="text-[11px] leading-snug mt-0.5" style="color: var(--text-muted);">${st.desc}</div>
        </button>
      `).join('');
      stepsBox.querySelectorAll('[data-lstep]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = parseInt(btn.dataset.lstep, 10);
          const st = lessonSteps[i];
          if (!st) return;
          state.activeStep = i;
          state.hideAnswer = true;
          syncQuizMode();
          if (st.apply) Object.assign(state, st.apply);
          if (st.cam) setCameraView(st.cam);
          buildPresetsAndControls();
          updateScene();
        });
      });

      // Render extra presets
      const presetBox = document.getElementById('preset-buttons');
      const presets = TOPIC_META[state.topic].presets || [];
      presetBox.innerHTML = presets.map((p, i) =>
        `<button type="button" data-preset-idx="${i}" class="preset-chip rounded-lg px-2.5 py-1 text-xs font-medium">${p.label}</button>`
      ).join('');
      presetBox.querySelectorAll('[data-preset-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = presets[parseInt(btn.dataset.presetIdx, 10)];
          if (p && p.apply) {
            state.activeStep = -1;
            Object.assign(state, p.apply);
            buildPresetsAndControls();
            updateScene();
          }
        });
      });

      // Render sliders & topic options
      const box = document.getElementById('topic-controls');
      const t = state.topic;
      let html = '';

      if (t !== '1.7') {
        const lbl1 = (t === '1.2' || (t === '1.4' && state.locus14 === 'bisector')) ? 'z₁' : (t === '1.4' && state.locus14 === 'circle' ? 'จุดศูนย์กลาง z₀' : 'z');
        html += sliderHTML('a', `ส่วนจริงของ ${lbl1} (a)`, -5, 5, 0.5, state.a);
        html += sliderHTML('b', `ส่วนจินตภาพของ ${lbl1} (b)`, -5, 5, 0.5, state.b);
      }

      if (t === '1.1') {
        html += sliderHTML('iPower', 'เลขชี้กำลังของ i (n)', 1, 20, 1, state.iPower);
        html += `<label class="flex items-center gap-2 pt-1 cursor-pointer text-xs">
          <input data-chk="showIPower" type="checkbox" ${state.showIPower ? 'checked' : ''} class="rounded">
          <span>แสดงการหมุนของ iⁿ บนวงกลมหนึ่งหน่วย</span>
        </label>`;
      }

      if (t === '1.2') {
        const ops = [['add', 'บวก (+)'], ['sub', 'ลบ (−)'], ['mul', 'คูณ (×)'], ['div', 'หาร (÷)'], ['conj', 'สังยุค (z̄)']];
        html += `<div class="grid grid-cols-3 gap-1.5">` +
          ops.map(([k, lbl]) => `<button type="button" data-op12="${k}" class="btn-subtle ${state.op12 === k ? 'active' : ''} rounded-lg py-1.5 text-xs">${lbl}</button>`).join('') +
          `</div>`;
        if (state.op12 === 'conj') {
          html += sliderHTML('conjFlip', 'มุมพลิก 3 มิติข้ามแกนจริง (°)', 0, 180, 5, state.conjFlip);
        } else {
          html += `<div class="pt-2 border-t" style="border-color: var(--border);"></div>`;
          html += sliderHTML('c', 'ส่วนจริงของ z₂ (c)', -5, 5, 0.5, state.c);
          html += sliderHTML('d', 'ส่วนจินตภาพของ z₂ (d)', -5, 5, 0.5, state.d);
        }
      }

      if (t === '1.4') {
        const modes = [['vector', 'ค่าสัมบูรณ์ |z|'], ['circle', 'วงกลม |z-z₀|≤R'], ['bisector', '|z-z₁|=|z-z₂|']];
        html += `<div class="grid grid-cols-3 gap-1.5">` +
          modes.map(([k, lbl]) => `<button type="button" data-l14="${k}" class="btn-subtle ${state.locus14 === k ? 'active' : ''} rounded-lg py-1.5 text-[11px]">${lbl}</button>`).join('') +
          `</div>`;
        if (state.locus14 === 'circle') {
          html += sliderHTML('radius14', 'รัศมีวงกลม (R)', 0.5, 4.5, 0.5, state.radius14);
        } else if (state.locus14 === 'bisector') {
          html += sliderHTML('c', 'ส่วนจริงของ z₂ (c)', -5, 5, 0.5, state.c);
          html += sliderHTML('d', 'ส่วนจินตภาพของ z₂ (d)', -5, 5, 0.5, state.d);
        }
      }

      if (t === '1.5') html += sliderHTML('pow15', 'เลขชี้กำลังเดอมัวฟ์ (n)', 1, 6, 1, state.pow15);
      if (t === '1.6') html += sliderHTML('rootN16', 'อันดับรากที่ n', 2, 8, 1, state.rootN16);

      if (t === '1.7') {
        html += `<label class="flex items-center gap-2 cursor-pointer text-xs">
          <input data-chk="showSurface17" type="checkbox" ${state.showSurface17 ? 'checked' : ''} class="rounded">
          <span>แสดงพื้นผิว 3 มิติความสูง |P(z)|</span>
        </label>`;
      }

      box.innerHTML = html;

      Object.keys(sliderRefs).forEach(k => delete sliderRefs[k]);
      box.querySelectorAll('[data-slider]').forEach(inp => {
        const key = inp.dataset.slider;
        const valEl = box.querySelector(`[data-val-for="${key}"]`);
        sliderRefs[key] = { inp, valEl };
        inp.addEventListener('input', () => {
          const isInt = ['iPower', 'conjFlip', 'pow15', 'rootN16'].includes(key);
          state[key] = isInt ? parseInt(inp.value, 10) : parseFloat(inp.value);
          if (valEl) valEl.textContent = state[key];
          updateScene();
        });
      });

      box.querySelectorAll('[data-chk]').forEach(chk => {
        chk.addEventListener('change', () => { state[chk.dataset.chk] = chk.checked; updateScene(); });
      });
      box.querySelectorAll('[data-op12]').forEach(btn => {
        btn.addEventListener('click', () => { state.op12 = btn.dataset.op12; buildPresetsAndControls(); updateScene(); });
      });
      box.querySelectorAll('[data-l14]').forEach(btn => {
        btn.addEventListener('click', () => { state.locus14 = btn.dataset.l14; buildPresetsAndControls(); updateScene(); });
      });
    }

    function syncSliderUI(key, val) {
      if (sliderRefs[key]) {
        sliderRefs[key].inp.value = val;
        if (sliderRefs[key].valEl) sliderRefs[key].valEl.textContent = val;
      }
    }

    // ================= RAYCASTING DRAG + ORBIT =================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const intersectPt = new THREE.Vector3();
    let activeDragKey = null;

    function setPointerFromEvent(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
    }

    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (draggables.length > 0) {
        setPointerFromEvent(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(draggables.map(d => d.mesh), false);
        if (hits.length > 0) {
          const found = draggables.find(d => d.mesh === hits[0].object);
          if (found) { activeDragKey = found.key; controls.enabled = false; return; }
        }
      }
      if (!controls.enabled) return;
      controls.isDragging = true;
      controls.lastX = e.clientX;
      controls.lastY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (activeDragKey) {
        setPointerFromEvent(e);
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(dragPlane, intersectPt)) {
          const snap = v => Math.max(-5, Math.min(5, Math.round(v * 2) / 2));
          const re = snap(intersectPt.x);
          const im = snap(-intersectPt.z);
          if (activeDragKey === 'z1') { state.a = re; state.b = im; syncSliderUI('a', re); syncSliderUI('b', im); }
          else if (activeDragKey === 'z2') { state.c = re; state.d = im; syncSliderUI('c', re); syncSliderUI('d', im); }
          updateScene();
        }
        return;
      }
      if (!controls.isDragging || !controls.enabled) return;
      const dx = e.clientX - controls.lastX;
      const dy = e.clientY - controls.lastY;
      controls.lastX = e.clientX;
      controls.lastY = e.clientY;
      controls.targetSpherical.theta -= dx * 0.007;
      controls.targetSpherical.phi = Math.max(0.03, Math.min(Math.PI / 2 - 0.03, controls.targetSpherical.phi - dy * 0.007));
    });

    window.addEventListener('pointerup', () => { activeDragKey = null; controls.enabled = true; controls.isDragging = false; });

    renderer.domElement.addEventListener('wheel', (e) => {
      e.preventDefault();
      controls.targetSpherical.radius = Math.max(4, Math.min(30, controls.targetSpherical.radius + e.deltaY * 0.012));
    }, { passive: false });

    renderer.domElement.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (controls.lastPinchDist > 0) {
          controls.targetSpherical.radius = Math.max(4, Math.min(30, controls.targetSpherical.radius - (dist - controls.lastPinchDist) * 0.03));
        }
        controls.lastPinchDist = dist;
      }
    }, { passive: true });
    renderer.domElement.addEventListener('touchend', () => { controls.lastPinchDist = 0; });

    // ================= NAVIGATION & CLASSROOM SHORTCUTS =================
    function selectTopic(topicId) {
      if (!TOPIC_META[topicId]) return;
      state.topic = topicId;
      state.hideAnswer = true;
      syncQuizMode();
      state.activeStep = 0;
      const firstStep = TOPIC_META[topicId].steps && TOPIC_META[topicId].steps[0];
      if (firstStep && firstStep.apply) Object.assign(state, firstStep.apply);
      if (firstStep && firstStep.cam) setCameraView(firstStep.cam);
      buildPresetsAndControls();
      updateScene();
    }

    function setCameraView(preset) {
      ['cam-3d', 'cam-top', 'cam-side'].forEach(id => document.getElementById(id).classList.remove('active'));
      if (preset === 'top') {
        controls.setFromPosition(0, 14.5, 0.45, 0, 0, 0);
        document.getElementById('cam-top').classList.add('active');
      } else if (preset === 'side') {
        controls.setFromPosition(0, 3.2, 12.5, 0, 1.2, 0);
        document.getElementById('cam-side').classList.add('active');
      } else {
        controls.setFromPosition(7.5, 8.5, 9.5, 0, 0, 0);
        document.getElementById('cam-3d').classList.add('active');
      }
    }

    function toggleQuizMode() {
      state.hideAnswer = !state.hideAnswer;
      syncQuizMode();
      updateScene();
    }

    function syncQuizMode() {
      if (state.hideAnswer) {
        state.guideTab = 'think';
        state.showSteps = false;
        syncSteps();
      }
      const btn = document.getElementById('btn-quiz-mode');
      btn.textContent = state.hideAnswer ? 'เฉลยคำตอบ' : 'ซ่อนคำตอบ';
      btn.classList.toggle('revealed', !state.hideAnswer);
      btn.setAttribute('aria-expanded', String(!state.hideAnswer));
    }

    document.getElementById('cam-3d').addEventListener('click', () => setCameraView('3d'));
    document.getElementById('cam-top').addEventListener('click', () => setCameraView('top'));
    document.getElementById('cam-side').addEventListener('click', () => setCameraView('side'));
    document.getElementById('cam-reset').addEventListener('click', () => setCameraView('3d'));

    document.getElementById('topic-select').addEventListener('change', (e) => selectTopic(e.target.value));
    document.getElementById('btn-prev').addEventListener('click', () => {
      const i = TOPIC_ORDER.indexOf(state.topic);
      if (i > 0) selectTopic(TOPIC_ORDER[i - 1]);
    });
    document.getElementById('btn-next').addEventListener('click', () => {
      const i = TOPIC_ORDER.indexOf(state.topic);
      if (i < TOPIC_ORDER.length - 1) selectTopic(TOPIC_ORDER[i + 1]);
    });
    document.querySelectorAll('#topic-pills [data-topic]').forEach(btn => {
      btn.addEventListener('click', () => selectTopic(btn.dataset.topic));
    });

    document.getElementById('btn-quiz-mode').addEventListener('click', toggleQuizMode);

    document.getElementById('btn-toggle-steps').addEventListener('click', () => {
      if (state.hideAnswer) toggleQuizMode();
      state.showSteps = !state.showSteps;
      syncSteps();
    });

    function syncSteps() {
      document.getElementById('worked-steps-panel').classList.toggle('hidden', !state.showSteps);
      document.getElementById('btn-toggle-steps').textContent = state.showSteps ? 'ซ่อนวิธีคิด' : 'แสดงวิธีคิด';
      document.getElementById('btn-toggle-steps').classList.toggle('active', state.showSteps);
    }

    document.getElementById('btn-font-size').addEventListener('click', () => {
      state.largeFont = !state.largeFont;
      document.documentElement.classList.toggle('large-font', state.largeFont);
      document.getElementById('btn-font-size').classList.toggle('active', state.largeFont);
    });

    document.getElementById('tab-guide-note').addEventListener('click', () => { state.guideTab = 'note'; updateGuideBox(); });
    document.getElementById('tab-guide-think').addEventListener('click', () => { state.guideTab = 'think'; updateGuideBox(); });

    const btnTheme = document.getElementById('btn-theme');
    btnTheme.addEventListener('click', () => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', state.theme);
      btnTheme.textContent = state.theme === 'light' ? 'โหมดมืด' : 'โหมดสว่าง';
      buildBaseGrid();
      updateScene();
    });

    const drawer = document.getElementById('control-drawer');
    const btnDrawer = document.getElementById('btn-toggle-drawer');
    btnDrawer.addEventListener('click', () => {
      const isCollapsed = drawer.classList.toggle('collapsed');
      btnDrawer.textContent = isCollapsed ? 'แสดงแถบ' : 'ซ่อนแถบ';
      setTimeout(resizeStage, 220);
    });

    // Keyboard shortcuts for classroom presentation
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); toggleQuizMode(); }
      else if (e.key === 'ArrowRight') {
        const i = TOPIC_ORDER.indexOf(state.topic);
        if (i < TOPIC_ORDER.length - 1) selectTopic(TOPIC_ORDER[i + 1]);
      } else if (e.key === 'ArrowLeft') {
        const i = TOPIC_ORDER.indexOf(state.topic);
        if (i > 0) selectTopic(TOPIC_ORDER[i - 1]);
      }
    });

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(resizeStage).observe(container);
    }
    window.addEventListener('resize', resizeStage);

    function animate() {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
      updatePinnedLabels();
    }

    resizeStage();
    buildBaseGrid();
    buildPresetsAndControls();
    updateScene();
    animate();
    window.addEventListener('load', updateScene);
window.KruSceneReady = true;
