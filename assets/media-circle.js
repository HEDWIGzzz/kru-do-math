// Keep the classroom usable on devices where 3D acceleration is unavailable.
const circleSurface=document.createElement('canvas')
const circleContext=window.THREE && (circleSurface.getContext('webgl2',{alpha:true,antialias:true}) || circleSurface.getContext('webgl',{alpha:true,antialias:true}))
if(!circleContext){
 const fallback=document.createElement('section')
 fallback.style.cssText='margin:0 auto;padding:16px;max-width:800px;overflow:auto;width:100%;font-size:17px'
 fallback.innerHTML=`<style>#flat-mode button,#flat-mode a{display:inline-flex;align-items:center;padding:8px 12px;min-height:44px;border:1px solid #8097b5;border-radius:10px;margin:3px}#flat-mode button[aria-pressed=true]{background:#1d4ed8;color:white}#flat-mode input{width:100%;height:44px}#flat-mode svg{background:#f8fafc;width:100%;max-height:48vh;border-radius:16px}#flat-mode h1{font-size:26px;font-weight:bold;margin-top:16px}#flat-mode p{margin:8px 0}html.dark #flat-mode{background:#111827;color:white}</style>
 <a class="back-library" href="index.html?grade=m3">กลับคลังสื่อ</a><button id="btn-theme">สลับธีม</button>
 <h1>วงกลม ม.3</h1><p>อุปกรณ์นี้เปิดภาพ 3 มิติไม่ได้ ลองปรับรูป 2 มิติด้านล่าง</p>
 <div id="flat-tabs"><button>ส่วนประกอบ</button><button>มุมในวงกลม</button><button>คอร์ด</button><button>เส้นสัมผัส</button></div>
 <svg id="flat-view" viewBox="0 0 420 320" role="img" aria-label="ภาพวงกลมประกอบคำอธิบาย"></svg>
 <label><span id="flat-label"></span><input id="flat-slider" type="range" min="10" max="80" value="45"></label>
 <p id="flat-caption" aria-live="polite"></p><button id="retry-3d">ลองเปิดภาพ 3 มิติอีกครั้ง</button>`
 fallback.id='flat-mode'
 document.body.replaceChildren(fallback)
 const slider=fallback.querySelector('input'),buttons=[...fallback.querySelectorAll('#flat-tabs button')]
 let lesson=0
 function updateFlat(){
  const v=Number(slider.value),theta=v*Math.PI/180
  const x=210+116*Math.cos(theta),y=160-116*Math.sin(theta)
  const p=210-116*Math.cos(theta)
  const shapes=[
   'M94 160H326 M210 160L'+x+' '+y,
   'M'+p+' '+(320-y)+'L210 44L'+x+' '+(320-y)+'L210 160Z',
   'M'+p+' '+y+'H'+x+'L210 160V'+y,
   'M210 160L'+x+' '+y+'m'+(-80*Math.sin(theta))+' '+(-80*Math.cos(theta))+'l'+160*Math.sin(theta)+' '+160*Math.cos(theta)
  ]
  const captions=['เส้นผ่านศูนย์กลางยาวสองเท่าของรัศมี','มุมที่ศูนย์กลาง '+(180-2*v)+'° และมุมที่เส้นรอบวง '+(90-v)+'° รองรับส่วนโค้งเดียวกัน','เส้นจากศูนย์กลางที่ตั้งฉากกับคอร์ดจะแบ่งครึ่งคอร์ด คอร์ดจะสั้นลงเมื่อห่างจากศูนย์กลางมากขึ้น','ที่จุดสัมผัส รัศมีกับเส้นสัมผัสทำมุม 90° เสมอ']
  fallback.querySelector('#flat-view').innerHTML='<circle cx="210" cy="160" r="116" stroke="#183558" fill="none" stroke-width="3"/><path d="'+shapes[lesson]+'" stroke="#1d4ed8" stroke-width="3" fill="none"/><circle cx="210" cy="160" r="5" fill="#c25a00"/><text x="199" y="152" fill="#12233f">O</text>'
  fallback.querySelector('#flat-caption').textContent=captions[lesson]
  fallback.querySelector('#flat-label').textContent=['หมุนรัศมี','เปลี่ยนขนาดส่วนโค้ง','เลื่อนคอร์ด','ย้ายจุดสัมผัส'][lesson]
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===lesson)))
 }
 buttons.forEach((b,i)=>b.onclick=()=>{lesson=i;updateFlat()})
 slider.oninput=updateFlat
 fallback.querySelector('#retry-3d').onclick=()=>location.reload()
 updateFlat()
 window.KruSceneReady=true
}else{
// =========================================================
    // 1. Built-in CSS2DRenderer & CSS2DObject (pointer-events: none)
    // =========================================================
    class CSS2DObject extends THREE.Object3D {
      constructor(element) {
        super();
        this.element = element;
        this.element.style.position = 'absolute';
        this.element.style.pointerEvents = 'none';
      }
    }
    class CSS2DRenderer {
      constructor() {
        this.domElement = document.createElement('div');
        this.domElement.style.position = 'absolute';
        this.domElement.style.top = '0'; this.domElement.style.left = '0';
        this.domElement.style.overflow = 'hidden';
        this.domElement.style.pointerEvents = 'none';
        this._w = 0; this._h = 0;
        this._vec = new THREE.Vector3();
      }
      setSize(w, h) {
        this._w = w; this._h = h;
        this.domElement.style.width = w + 'px';
        this.domElement.style.height = h + 'px';
      }
      render(scene, camera) {
        scene.updateMatrixWorld();
        const hw = this._w * 0.5, hh = this._h * 0.5;
        scene.traverse(obj => {
          if (obj instanceof CSS2DObject) {
            this._vec.setFromMatrixPosition(obj.matrixWorld);
            this._vec.project(camera);
            if (this._vec.z > 1) {
              obj.element.style.opacity = '0';
            } else {
              obj.element.style.opacity = '1';
              obj.element.style.left = `${this._vec.x * hw + hw}px`;
              obj.element.style.top = `${-this._vec.y * hh + hh}px`;
            }
          }
        });
      }
    }

    // =========================================================
    // 2. KaTeX + Clean HTML Fallback
    // =========================================================
    function texToCleanHtml(tex) {
      return tex
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;font-size:0.82em;line-height:1.05;margin:0 2px;"><span style="border-bottom:1.5px solid currentColor;padding:0 3px;">$1</span><span style="padding:0 3px;">$2</span></span>')
        .replace(/\\widehat\{([^}]+)\}/g, '∠$1')
        .replace(/\\overline\{([^}]+)\}/g, '<span style="text-decoration:overline;">$1</span>')
        .replace(/\\overleftrightarrow\{([^}]+)\}/g, '↔$1')
        .replace(/\\triangle/g, '△')
        .replace(/\\cong/g, '≅')
        .replace(/\\text\{([^}]+)\}/g, '$1')
        .replace(/\\left\(|\\right\)/g, m => m.includes('(') ? '(' : ')')
        .replace(/\^\\circ/g, '°')
        .replace(/\^2/g, '²')
        .replace(/\\times/g, '×')
        .replace(/\\perp/g, '⊥')
        .replace(/\\le/g, '≤')
        .replace(/\\Rightarrow/g, '⇒')
        .replace(/\\iff/g, '⇔')
        .replace(/\\quad|\\;|\\,/g, ' ');
    }
    function renderKaTeX(el, tex) {
      if (window.katex) {
        try { window.katex.render(tex, el, { throwOnError: false, displayMode: false }); return; } catch (e) {}
      }
      el.innerHTML = texToCleanHtml(tex);
    }

    // =========================================================
    // 3. Classroom State (Clean Integer Values for Mental Math!)
    // =========================================================
    const R = 5.0; // Radius = 5 units so d=3 -> halfChord=4, AB=8 (Clean 3-4-5 Pythagorean triple!)
    const SCALE = 0.8; // Visual scale factor in 3D space (5 * 0.8 = 4.0 radius)
    const R_VIS = R * SCALE;
    const Y_BASE = 0.40;

    const state = {
      lesson: '2.1',
      teachStep: 'explore', // 'explore' | 'quiz' | 'summary'
      quizRevealed: false,
      part: 'all',
      sub21: 'central',
      arcDeg: 110,        // step 2° -> always clean integer inscribed angle!
      vertexCDeg: 170,
      showProof: false,
      cycA: 28, cycB: 122, cycC: 218, cycD: 308,
      sub22: 'bisect',
      chordDist: 3.0,     // 3-4-5 default! r=5, d=3 -> AB=8
      sub23: 'perp',
      tangentDeg: 315,
      extDist: 7.5,
      camPreset: '3d',
      isPlaying: false,
      showLabels: true,
      dark: false,
      sidebarOpen: true,
      penMode: false,
      inkColor: '#e11d48'
    };

    const PROMPTS = {
      intro: 'เส้นผ่านศูนย์กลางถือเป็นคอร์ดหรือไม่? แล้วคอร์ดที่ยาวที่สุดในวงกลมยาวเป็นกี่เท่าของรัศมี?',
      '2.1_central': 'ลองลากจุด C ไปรอบๆ ส่วนโค้งใหญ่ นักเรียนสังเกตเห็นความสัมพันธ์ระหว่าง ∠AOB กับ ∠ACB อย่างไร?',
      '2.1_same_arc': 'เมื่อไม่ขยับจุด A และ B แต่ลากจุด C ไปตำแหน่งต่างๆ ขนาดของ ∠ACB เท่ากับ ∠ADB เสมอหรือไม่?',
      '2.1_cyclic': 'ลองบวกขนาดมุมตรงข้าม ∠A + ∠C และ ∠B + ∠D ไม่ว่าจะลากจุดยอดไปที่ใด ผลบวกได้กี่องศาเสมอ?',
      '2.2_bisect': 'เมื่อรัศมี r = 5 และระยะห่าง d = 3 ใช้ทฤษฎีบทพีทาโกรัสหาความยาวครึ่งคอร์ด AM และคอร์ด AB ได้เท่าไร?',
      '2.2_equal_chords': 'ถ้าคอร์ด AB และ CD อยู่ห่างจากจุดศูนย์กลางเท่ากัน (d เท่ากัน) ความยาวของคอร์ดทั้งสองจะเท่ากันหรือไม่?',
      '2.3_perp': 'ไม่ว่าจะหมุนจุดสัมผัส T ไปที่ตำแหน่งใด มุมระหว่างรัศมี OT กับเส้นสัมผัส ST มีขนาดเท่าใดเสมอ?',
      '2.3_two_tangents': 'ในรูปสี่เหลี่ยม OAPB มีมุมฉาก 2 มุมที่จุด A และ B ดังนั้น ∠AOB + ∠APB ต้องรวมกันได้กี่องศา?',
      '2.3_alt_segment': 'เปรียบเทียบมุมที่คอร์ด TA ทำกับเส้นสัมผัส ST กับมุมในส่วนโค้ง ∠ABT ที่อยู่ตรงข้ามกัน มีขนาดเท่ากันหรือไม่?'
    };

    // =========================================================
    // 4. Three.js Classroom Studio Setup
    // =========================================================
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 100);
    const camSph = { theta: 0.42, phi: 0.86, radius: 13.5 };
    const camTarget = { theta: 0.42, phi: 0.86, radius: 13.5 };

    function applyCamera() {
      const sp = Math.sin(camSph.phi);
      camera.position.set(
        camSph.radius * sp * Math.sin(camSph.theta),
        camSph.radius * Math.cos(camSph.phi) + 0.3,
        camSph.radius * sp * Math.cos(camSph.theta)
      );
      camera.lookAt(0, Y_BASE * 0.65, 0);
    }
    applyCamera();

    const renderer = new THREE.WebGLRenderer({ canvas:circleSurface, context:circleContext, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(labelRenderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.92));
    const keyLight = new THREE.DirectionalLight(0xfffdf8, 0.88);
    keyLight.position.set(6, 15, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    const dS = 8.5;
    keyLight.shadow.camera.left = -dS; keyLight.shadow.camera.right = dS;
    keyLight.shadow.camera.top = dS; keyLight.shadow.camera.bottom = -dS;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
    fillLight.position.set(-8, 6, -6);
    scene.add(fillLight);

    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.10 }));
    floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.y = -0.1; floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Subtle Precision Degree Reticle
    const tickMajor = new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.38 });
    const tickMinor = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.20 });
    for (let deg = 0; deg < 360; deg += 15) {
      const isMajor = deg % 45 === 0;
      const len = isMajor ? 0.28 : 0.14;
      const rad = (deg * Math.PI) / 180;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, isMajor ? 0.026 : 0.015), isMajor ? tickMajor : tickMinor);
      const rMid = R_VIS + 0.55 + len * 0.5;
      tick.position.set(Math.cos(rad) * rMid, -0.08, Math.sin(rad) * rMid);
      tick.rotation.y = -rad;
      scene.add(tick);
    }
    const outerReticle = new THREE.Mesh(
      new THREE.RingGeometry(R_VIS + 0.52, R_VIS + 0.55, 128),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    outerReticle.rotation.x = -Math.PI / 2; outerReticle.position.y = -0.085;
    scene.add(outerReticle);

    const discMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.20, roughness: 0.25 });
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(R_VIS - 0.04, R_VIS - 0.04, 0.04, 80), discMat);
    baseDisc.position.y = Y_BASE - 0.03; baseDisc.receiveShadow = true;
    scene.add(baseDisc);

    const mainCircle = new THREE.Mesh(
      new THREE.TorusGeometry(R_VIS, 0.095, 24, 128),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1e3a8a, emissiveIntensity: 0.12, roughness: 0.22, metalness: 0.2 })
    );
    mainCircle.rotation.x = Math.PI / 2; mainCircle.position.y = Y_BASE; mainCircle.castShadow = true;
    scene.add(mainCircle);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    let dragTargets = [], pulseRings = [];

    function clearDynamic() {
      while (dynamicGroup.children.length > 0) {
        const obj = dynamicGroup.children[0];
        dynamicGroup.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      }
      labelRenderer.domElement.innerHTML = '';
      dragTargets = []; pulseRings = [];
    }

    function ptOnCircle(deg, rVis = R_VIS, y = Y_BASE) {
      const rad = (deg * Math.PI) / 180;
      return new THREE.Vector3(Math.cos(rad) * rVis, y, Math.sin(rad) * rVis);
    }

    function addMathLabel(pos, tex, dotHex = '#2563eb') {
      const el = document.createElement('div');
      el.className = 'css2d-label';
      const dot = document.createElement('span');
      dot.className = 'dot-swatch';
      dot.style.backgroundColor = dotHex;
      const span = document.createElement('span');
      renderKaTeX(span, tex);
      el.appendChild(dot); el.appendChild(span);
      labelRenderer.domElement.appendChild(el);
      const labelObj = new CSS2DObject(el);
      labelObj.position.copy(pos);
      dynamicGroup.add(labelObj);
    }

    function addPoint(pos, colorHex, size = 0.19, texLabel = '', dotHex = '#2563eb', dragKey = null) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(size, 24, 24),
        new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.18, roughness: 0.2 })
      );
      mesh.position.copy(pos); mesh.castShadow = true;
      dynamicGroup.add(mesh);

      if (dragKey) {
        const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(matchMedia("(pointer: coarse)").matches ? 1.12 : 0.88, 12, 12), new THREE.MeshBasicMaterial({ visible: false }));
        hitMesh.position.copy(pos); hitMesh.userData.dragKey = dragKey;
        dynamicGroup.add(hitMesh); dragTargets.push(hitMesh);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(size * 1.45, size * 1.95, 32),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
        );
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.02;
        mesh.add(ring); pulseRings.push(ring);
      }
      if (texLabel) addMathLabel(pos.clone().add(new THREE.Vector3(0, 0.52, 0)), texLabel, dotHex);
      return mesh;
    }

    function addTube(p1, p2, colorHex, radius = 0.064, texLabel = '', dotHex = '#2563eb') {
      const dist = p1.distanceTo(p2);
      if (dist < 0.001) return null;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, dist, 18),
        new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.12, roughness: 0.25 })
      );
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mesh.position.copy(mid);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(p2, p1).normalize());
      mesh.castShadow = true;
      dynamicGroup.add(mesh);
      if (texLabel) addMathLabel(mid.clone().add(new THREE.Vector3(0, 0.36, 0)), texLabel, dotHex);
      return mesh;
    }

    function addDashedLine(p1, p2, colorHex, segments = 12) {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      for (let i = 0; i < segments; i += 2) {
        addTube(p1.clone().addScaledVector(dir, i / segments), p1.clone().addScaledVector(dir, Math.min(1, (i + 1) / segments)), colorHex, 0.044);
      }
    }

    function addRightAngle(vertex, d1, d2, colorHex = 0xd97706, size = 0.46) {
      const u = d1.clone().normalize().multiplyScalar(size);
      const v = d2.clone().normalize().multiplyScalar(size);
      const a = vertex.clone().add(u), b = a.clone().add(v), c = vertex.clone().add(v);
      addTube(a, b, colorHex, 0.036); addTube(b, c, colorHex, 0.036);
    }

    function addSector(center, startRad, endRad, radius, colorHex, yOffset = 0.03, opacity = 0.36) {
      let sweep = endRad - startRad;
      while (sweep < 0) sweep += Math.PI * 2;
      if (sweep > Math.PI * 2) sweep %= Math.PI * 2;
      if (sweep <= 0.01) return;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      for (let i = 0; i <= 48; i++) {
        const a = startRad + (sweep * i) / 48;
        shape.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      }
      shape.lineTo(0, 0);
      const mesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }),
        new THREE.MeshStandardMaterial({ color: colorHex, transparent: true, opacity, roughness: 0.28, side: THREE.DoubleSide })
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.copy(center); mesh.position.y += yOffset + 0.04;
      dynamicGroup.add(mesh);
    }

    function addAngleBetween(v, p1, p2, radius, colorHex, yOffset = 0.03) {
      const d1 = new THREE.Vector3().subVectors(p1, v);
      const d2 = new THREE.Vector3().subVectors(p2, v);
      const a1 = Math.atan2(d1.z, d1.x), a2 = Math.atan2(d2.z, d2.x);
      let diff = a2 - a1;
      while (diff < 0) diff += Math.PI * 2;
      if (diff > Math.PI) addSector(v, a2, a1, radius, colorHex, yOffset);
      else addSector(v, a1, a2, radius, colorHex, yOffset);
    }

    function addArcTube(startRad, endRad, colorHex) {
      let sweep = endRad - startRad;
      while (sweep < 0) sweep += Math.PI * 2;
      const pts = [];
      for (let i = 0; i <= 56; i++) {
        const a = startRad + (sweep * i) / 56;
        pts.push(new THREE.Vector3(Math.cos(a) * R_VIS, Y_BASE + 0.04, Math.sin(a) * R_VIS));
      }
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.13, 14, false),
        new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.22, roughness: 0.2 })
      );
      mesh.castShadow = true;
      dynamicGroup.add(mesh);
    }

    function interiorAngle(v, p1, p2) {
      const u = new THREE.Vector3().subVectors(p1, v).normalize();
      const w = new THREE.Vector3().subVectors(p2, v).normalize();
      return Math.round((Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * 180) / Math.PI);
    }

    // =========================================================
    // 5. Classroom Whiteboard Pen Overlay
    // =========================================================
    const drawCanvas = document.getElementById('draw-canvas');
    const drawCtx = drawCanvas.getContext('2d');
    let isDrawingInk = false;

    function resizeDrawCanvas() {
      const w = container.clientWidth, h = container.clientHeight;
      if (w > 0 && h > 0) {
        drawCanvas.width = w;
        drawCanvas.height = h;
      }
    }
    resizeDrawCanvas();

    drawCanvas.addEventListener('pointerdown', e => {
      if (!state.penMode) return;
      isDrawingInk = true;
      const rect = drawCanvas.getBoundingClientRect();
      drawCtx.beginPath();
      drawCtx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    });
    drawCanvas.addEventListener('pointermove', e => {
      if (!isDrawingInk || !state.penMode) return;
      const rect = drawCanvas.getBoundingClientRect();
      drawCtx.strokeStyle = state.inkColor;
      drawCtx.lineWidth = state.inkColor === '#eab308' ? 14 : 4;
      drawCtx.globalAlpha = state.inkColor === '#eab308' ? 0.35 : 0.92;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCtx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
      drawCtx.stroke();
    });
    window.addEventListener('pointerup', () => { isDrawingInk = false; });

    function togglePenMode(forceState) {
      state.penMode = typeof forceState === 'boolean' ? forceState : !state.penMode;
      drawCanvas.classList.toggle('drawing-active', state.penMode);
      document.getElementById('pen-toolbar').classList.toggle('hidden', !state.penMode);
      const penBtn = document.getElementById('btn-pen');
      penBtn.className = state.penMode
        ? 'px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold transition'
        : (state.dark ? 'px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition' : 'px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition');
    }

    document.getElementById('btn-pen').addEventListener('click', () => togglePenMode());
    document.getElementById('btn-exit-pen').addEventListener('click', () => togglePenMode(false));
    document.getElementById('btn-clear-ink').addEventListener('click', () => {
      drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    });
    document.querySelectorAll('.ink-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.inkColor = btn.dataset.ink;
        document.querySelectorAll('.ink-btn').forEach(b => b.classList.remove('ring-2', 'ring-offset-1', 'ring-slate-900'));
        btn.classList.add('ring-2', 'ring-offset-1', 'ring-slate-900');
      });
    });

    // =========================================================
    // 6. Render Sidebar Controls
    // =========================================================
    function renderSidebarControls() {
      const subBox = document.getElementById('subtopic-box');
      const ctrlBox = document.getElementById('context-controls');
      const ctrlSec = document.getElementById('controls-section');
      subBox.innerHTML = ''; ctrlBox.innerHTML = '';

      const subCls = active => `w-full px-3 py-2 rounded-lg text-xs font-semibold text-left border transition ${
        active
          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
          : (state.dark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100')
      }`;
      const actCls = active => `px-2.5 py-2 rounded-lg text-xs font-bold border transition text-center ${
        active
          ? 'bg-blue-600 border-blue-600 text-white'
          : (state.dark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100')
      }`;

      if (state.lesson === 'intro') {
        subBox.className = 'grid grid-cols-2 gap-1.5';
        [
          { id: 'all', label: 'ภาพรวมทั้งหมด' },
          { id: 'radius', label: 'รัศมี (r)' },
          { id: 'diameter', label: 'เส้นผ่านศูนย์กลาง' },
          { id: 'chord', label: 'คอร์ด' },
          { id: 'tangent', label: 'เส้นสัมผัส' },
          { id: 'secant', label: 'เส้นตัดวงกลม' }
        ].forEach(it => {
          const b = document.createElement('button');
          b.textContent = it.label; b.className = subCls(state.part === it.id);
          b.addEventListener('click', () => { state.part = it.id; renderSidebarControls(); renderScene(); });
          subBox.appendChild(b);
        });
        ctrlSec.classList.add('hidden');
      }

      else if (state.lesson === '2.1') {
        subBox.className = 'grid grid-cols-1 gap-1.5';
        [
          { id: 'central', label: 'มุมจุดศูนย์กลาง = 2 เท่ามุมส่วนโค้ง (รวมมุมกลับ)' },
          { id: 'same_arc', label: 'มุมในส่วนโค้งเดียวกันมีขนาดเท่ากัน' },
          { id: 'cyclic', label: 'สี่เหลี่ยมแนบในวงกลม (มุมตรงข้าม 180°)' }
        ].forEach(it => {
          const b = document.createElement('button');
          b.textContent = it.label; b.className = subCls(state.sub21 === it.id);
          b.addEventListener('click', () => { state.sub21 = it.id; state.quizRevealed = false; renderSidebarControls(); renderScene(); });
          subBox.appendChild(b);
        });

        ctrlSec.classList.remove('hidden');
        if (state.sub21 === 'central' || state.sub21 === 'same_arc') {
          const maxArc = state.sub21 === 'central' ? 240 : 180;
          if (state.arcDeg > maxArc) state.arcDeg = 120;
          ctrlBox.innerHTML = `
            <div>
              <div class="flex justify-between text-xs mb-1.5">
                <span class="font-semibold">มุมที่จุดศูนย์กลาง (∠AOB)</span>
                <span class="font-bold text-emerald-600" id="sl-arc-val">${state.arcDeg}°</span>
              </div>
              <input id="sl-arc" type="range" min="40" max="${maxArc}" step="2" value="${state.arcDeg}" class="w-full">
            </div>
            <div class="grid grid-cols-2 gap-2 pt-0.5">
              <button id="btn-semi" class="${actCls(state.arcDeg === 180)}">มุมครึ่งวงกลม 90°</button>
              ${state.sub21 === 'central'
                ? `<button id="btn-proof" class="${actCls(state.showProof)}">เส้นพิสูจน์ (หน้าจั่ว)</button>`
                : `<button id="btn-reset-21" class="${actCls(false)}">รีเซ็ตมุม 110°</button>`}
            </div>
          `;
          document.getElementById('sl-arc').addEventListener('input', e => {
            state.arcDeg = Number(e.target.value);
            document.getElementById('sl-arc-val').textContent = `${state.arcDeg}°`;
            renderScene();
          });
          document.getElementById('btn-semi').addEventListener('click', () => {
            state.arcDeg = 180; state.vertexCDeg = 165;
            renderSidebarControls(); renderScene();
          });
          const pBtn = document.getElementById('btn-proof');
          if (pBtn) pBtn.addEventListener('click', () => { state.showProof = !state.showProof; renderSidebarControls(); renderScene(); });
          const rBtn = document.getElementById('btn-reset-21');
          if (rBtn) rBtn.addEventListener('click', () => { state.arcDeg = 110; state.vertexCDeg = 170; renderSidebarControls(); renderScene(); });
        } else {
          const bRand = document.createElement('button');
          bRand.textContent = '🎲 สุ่มรูปสี่เหลี่ยมแนบในใหม่';
          bRand.className = `w-full ${actCls(false)}`;
          bRand.addEventListener('click', () => { randomizeProblem(); });
          ctrlBox.appendChild(bRand);
        }
      }

      else if (state.lesson === '2.2') {
        subBox.className = 'grid grid-cols-1 gap-1.5';
        [
          { id: 'bisect', label: 'ตั้งฉากแบ่งครึ่งคอร์ด + พีทาโกรัส (r = 5)' },
          { id: 'equal_chords', label: 'คอร์ดห่างจุดศูนย์กลางเท่ากัน (AB = CD)' }
        ].forEach(it => {
          const b = document.createElement('button');
          b.textContent = it.label; b.className = subCls(state.sub22 === it.id);
          b.addEventListener('click', () => { state.sub22 = it.id; state.quizRevealed = false; renderSidebarControls(); renderScene(); });
          subBox.appendChild(b);
        });

        ctrlSec.classList.remove('hidden');
        ctrlBox.innerHTML = `
          <div>
            <div class="flex justify-between text-xs mb-1.5">
              <span class="font-semibold">ระยะห่าง d (รัศมี r = 5 หน่วย)</span>
              <span class="font-bold text-blue-600" id="sl-chord-val">${state.chordDist.toFixed(1)} หน่วย</span>
            </div>
            <input id="sl-chord" type="range" min="1.0" max="4.5" step="0.5" value="${state.chordDist}" class="w-full">
          </div>
          <div class="grid grid-cols-2 gap-2 pt-0.5">
            <button id="btn-triple-345" class="${actCls(state.chordDist === 3.0)}">เลขลงตัว: d=3 (3-4-5)</button>
            <button id="btn-triple-435" class="${actCls(state.chordDist === 4.0)}">เลขลงตัว: d=4 (4-3-5)</button>
          </div>
        `;
        document.getElementById('sl-chord').addEventListener('input', e => {
          state.chordDist = Number(e.target.value);
          document.getElementById('sl-chord-val').textContent = `${state.chordDist.toFixed(1)} หน่วย`;
          renderScene();
        });
        document.getElementById('btn-triple-345').addEventListener('click', () => { state.chordDist = 3.0; renderSidebarControls(); renderScene(); });
        document.getElementById('btn-triple-435').addEventListener('click', () => { state.chordDist = 4.0; renderSidebarControls(); renderScene(); });
      }

      else if (state.lesson === '2.3') {
        subBox.className = 'grid grid-cols-1 gap-1.5';
        [
          { id: 'perp', label: 'เส้นสัมผัสตั้งฉากรัศมีที่จุดสัมผัส (90°)' },
          { id: 'two_tangents', label: 'เส้นสัมผัส 2 เส้นจากจุดภายนอก (PA = PB)' },
          { id: 'alt_segment', label: 'มุมคอร์ด-เส้นสัมผัส = มุมส่วนโค้งตรงข้าม' }
        ].forEach(it => {
          const b = document.createElement('button');
          b.textContent = it.label; b.className = subCls(state.sub23 === it.id);
          b.addEventListener('click', () => { state.sub23 = it.id; state.quizRevealed = false; renderSidebarControls(); renderScene(); });
          subBox.appendChild(b);
        });

        ctrlSec.classList.remove('hidden');
        ctrlBox.innerHTML = `
          <div>
            <div class="flex justify-between text-xs mb-1.5">
              <span class="font-semibold">หมุนตำแหน่งจุดสัมผัส (หรือลากบน 3D)</span>
              <span class="font-bold text-emerald-600" id="sl-tan-val">${Math.round(state.tangentDeg)}°</span>
            </div>
            <input id="sl-tan" type="range" min="0" max="360" step="5" value="${Math.round(state.tangentDeg)}" class="w-full">
          </div>
        `;
        document.getElementById('sl-tan').addEventListener('input', e => {
          state.tangentDeg = Number(e.target.value);
          document.getElementById('sl-tan-val').textContent = `${state.tangentDeg}°`;
          renderScene();
        });
      }
    }

    function randomizeProblem() {
      state.quizRevealed = false;
      if (state.lesson === '2.1' && (state.sub21 === 'central' || state.sub21 === 'same_arc')) {
        const cleanAngles = state.sub21 === 'central' ? [60, 80, 96, 110, 124, 140, 160, 180, 210, 220] : [64, 84, 100, 116, 130, 150];
        state.arcDeg = cleanAngles[Math.floor(Math.random() * cleanAngles.length)];
        renderSidebarControls();
      } else if (state.lesson === '2.1' && state.sub21 === 'cyclic') {
        state.cycA = 15 + Math.floor(Math.random() * 60);
        state.cycB = 100 + Math.floor(Math.random() * 65);
        state.cycC = 190 + Math.floor(Math.random() * 65);
        state.cycD = 280 + Math.floor(Math.random() * 65);
      } else if (state.lesson === '2.2') {
        state.chordDist = state.chordDist === 3.0 ? 4.0 : 3.0;
        renderSidebarControls();
      } else if (state.lesson === '2.3') {
        state.tangentDeg = (state.tangentDeg + 55) % 360;
        renderSidebarControls();
      }
      syncUI();
      renderScene();
    }

    // =========================================================
    // 7. Render 3D Scene + Step-Aware Teaching Board
    // =========================================================
    function renderScene() {
      clearDynamic();
      const O = new THREE.Vector3(0, Y_BASE, 0);
      const formulaEl = document.getElementById('hud-formula');
      const descEl = document.getElementById('hud-desc');
      const badgeEl = document.getElementById('board-badge');
      const quizActions = document.getElementById('quiz-actions');

      const promptKey = state.lesson === 'intro' ? 'intro'
        : state.lesson === '2.1' ? `2.1_${state.sub21}`
        : state.lesson === '2.2' ? `2.2_${state.sub22}`
        : `2.3_${state.sub23}`;
      document.getElementById('prompt-text').textContent = PROMPTS[promptKey] || '';

      const isQuizHide = state.teachStep === 'quiz' && !state.quizRevealed;
      const isExplore = state.teachStep === 'explore';
      quizActions.classList.toggle('hidden', state.teachStep !== 'quiz');

      if (state.teachStep === 'explore') badgeEl.textContent = 'ขั้นที่ 1: สำรวจและสังเกตค่าจริง';
      else if (state.teachStep === 'quiz') badgeEl.textContent = state.quizRevealed ? 'ขั้นที่ 2: เฉลยคำตอบ' : 'ขั้นที่ 2: โจทย์ทายมุมหน้าห้อง';
      else badgeEl.textContent = 'ขั้นที่ 3: สรุปทฤษฎีบท (สสวท.)';

      const setBoard = (exploreTex, quizTex, summaryTex, summaryDesc) => {
        if (isExplore) {
          renderKaTeX(formulaEl, exploreTex);
          descEl.textContent = 'ให้นักเรียนสังเกตค่ามุม/ความยาวบนวงกลม 3 มิติ แล้วลองลากจุดเพื่อสร้างข้อความคาดการณ์ก่อนกดขั้นสรุป';
        } else if (isQuizHide) {
          renderKaTeX(formulaEl, quizTex);
          descEl.textContent = 'ให้นักเรียนช่วยกันคิดคำตอบจากข้อมูลบนรูป 3 มิติ แล้วกด "🔓 เฉลย" เพื่อตรวจคำตอบ';
        } else {
          renderKaTeX(formulaEl, summaryTex);
          descEl.textContent = summaryDesc;
        }
      };

      if (state.lesson === 'intro') {
        const p = state.part;
        addPoint(O, 0x0f172a, 0.2, 'O', '#0f172a');
        if (p === 'all' || p === 'radius') {
          const pA = ptOnCircle(35);
          addTube(O, pA, 0xe11d48, p === 'radius' ? 0.09 : 0.06, '\\overline{OA} = r', '#e11d48');
          addPoint(pA, 0xe11d48, 0.16, 'A', '#e11d48');
        }
        if (p === 'all' || p === 'diameter') {
          const d1 = ptOnCircle(155), d2 = ptOnCircle(335);
          addTube(d1, d2, 0x7c3aed, p === 'diameter' ? 0.09 : 0.06, '\\overline{DE} = 2r', '#7c3aed');
          addPoint(d1, 0x7c3aed, 0.15, 'D', '#7c3aed'); addPoint(d2, 0x7c3aed, 0.15, 'E', '#7c3aed');
        }
        if (p === 'all' || p === 'chord') {
          const c1 = ptOnCircle(208), c2 = ptOnCircle(276);
          addTube(c1, c2, 0xd97706, p === 'chord' ? 0.09 : 0.06, '\\overline{PQ}', '#d97706');
          addPoint(c1, 0xd97706, 0.15); addPoint(c2, 0xd97706, 0.15);
        }
        if (p === 'all' || p === 'tangent') {
          const pT = ptOnCircle(80);
          const rad = (80 * Math.PI) / 180;
          const dir = new THREE.Vector3(-Math.sin(rad), 0, Math.cos(rad));
          addTube(pT.clone().addScaledVector(dir, 3.2), pT.clone().addScaledVector(dir, -3.2), 0x059669, p === 'tangent' ? 0.09 : 0.06, '\\overleftrightarrow{TS}', '#059669');
          addPoint(pT, 0x059669, 0.18, 'T', '#059669');
          if (p === 'tangent') { addTube(O, pT, 0xe11d48, 0.055, 'r', '#e11d48'); addRightAngle(pT, O.clone().sub(pT), dir); }
        }
        if (p === 'all' || p === 'secant') {
          const s1 = ptOnCircle(115), s2 = ptOnCircle(190);
          const dir = new THREE.Vector3().subVectors(s2, s1).normalize();
          addTube(s1.clone().addScaledVector(dir, -1.6), s2.clone().addScaledVector(dir, 1.6), 0x0284c7, p === 'secant' ? 0.09 : 0.055, '\\overleftrightarrow{MN}', '#0284c7');
          addPoint(s1, 0x0284c7, 0.14); addPoint(s2, 0x0284c7, 0.14);
        }
        const meta = {
          all: ['d = 2r', 'วงกลมคือเซตของจุดทุกจุดบนระนาบที่อยู่ห่างจากจุดศูนย์กลาง O เป็นระยะเท่ากับรัศมี r'],
          radius: ['\\overline{OA} = r', 'รัศมี คือ ส่วนของเส้นตรงที่เชื่อมจุดศูนย์กลาง O กับจุดใดๆ บนเส้นรอบวง'],
          diameter: ['\\overline{DE} = 2r', 'เส้นผ่านศูนย์กลาง คือ คอร์ดที่ลากผ่านจุดศูนย์กลาง O และยาวที่สุด'],
          chord: ['\\overline{PQ} \\le 2r', 'คอร์ด คือ ส่วนของเส้นตรงที่มีจุดปลายทั้งสองอยู่บนเส้นรอบวง'],
          tangent: ['\\overline{OT} \\perp \\overleftrightarrow{TS}', 'เส้นสัมผัสวงกลม คือ เส้นตรงที่ตัดวงกลมเพียงจุดเดียว (จุดสัมผัส T)'],
          secant: ['\\overleftrightarrow{MN} \\text{ ตัดวงกลม } 2 \\text{ จุด}', 'เส้นตัดวงกลม คือ เส้นตรงที่ลากตัดผ่านเส้นรอบวง 2 จุด']
        };
        renderKaTeX(formulaEl, meta[p][0]);
        descEl.textContent = meta[p][1];
      }

      else if (state.lesson === '2.1') {
        if (state.sub21 === 'central' || state.sub21 === 'same_arc') {
          const half = state.arcDeg / 2;
          const degA = -half, degB = half;
          let degC = state.vertexCDeg;
          const minC = half + 12, maxC = 360 - half - 12;
          if (degC < minC) degC = minC;
          if (degC > maxC) degC = maxC;

          const pA = ptOnCircle(degA), pB = ptOnCircle(degB), pC = ptOnCircle(degC);
          addArcTube((degA * Math.PI) / 180, (degB * Math.PI) / 180, 0xd97706);

          addTube(O, pA, 0x059669, 0.068); addTube(O, pB, 0x059669, 0.068);
          addSector(O, (degA * Math.PI) / 180, (degB * Math.PI) / 180, 1.25, 0x059669, 0.02, 0.36);
          addMathLabel(new THREE.Vector3(1.65, Y_BASE + 0.45, 0), `\\widehat{AOB} = ${state.arcDeg}^\\circ`, '#059669');

          const pCUp = pC.clone().add(new THREE.Vector3(0, 0.04, 0));
          addTube(pCUp, pA, 0x2563eb, 0.062); addTube(pCUp, pB, 0x2563eb, 0.062);
          addAngleBetween(pCUp, pA, pB, 1.08, 0x2563eb, 0.04);
          if (state.arcDeg === 180) addRightAngle(pCUp, new THREE.Vector3().subVectors(pA, pCUp), new THREE.Vector3().subVectors(pB, pCUp));

          if (state.sub21 === 'central' && state.showProof) {
            addDashedLine(O, pCUp, 0xe11d48, 14);
            addMathLabel(O.clone().lerp(pCUp, 0.5).add(new THREE.Vector3(0, 0.35, 0)), 'OA = OB = OC = r', '#e11d48');
          }

          const ins = Math.round(state.arcDeg / 2);
          addPoint(O, 0x0f172a, 0.18, 'O', '#0f172a');
          addPoint(pA, 0xd97706, 0.18, 'A', '#d97706'); addPoint(pB, 0xd97706, 0.18, 'B', '#d97706');
          addPoint(pCUp, 0x2563eb, 0.22, isQuizHide ? '\\widehat{ACB} = ?' : `\\widehat{ACB} = ${ins}^\\circ`, '#2563eb', 'vertexC');

          if (state.sub21 === 'same_arc') {
            const degD = degC > 200 ? Math.max(minC, 145) : Math.min(maxC, 235);
            const pD = ptOnCircle(degD, R_VIS, Y_BASE + 0.08);
            addTube(pD, pA, 0x7c3aed, 0.052); addTube(pD, pB, 0x7c3aed, 0.052);
            addAngleBetween(pD, pA, pB, 0.96, 0x7c3aed, 0.05);
            addPoint(pD, 0x7c3aed, 0.2, isQuizHide ? '\\widehat{ADB} = ?' : `\\widehat{ADB} = ${ins}^\\circ`, '#7c3aed');
            setBoard(
              `\\widehat{ACB} = ${ins}^\\circ, \\quad \\widehat{ADB} = ${ins}^\\circ`,
              `\\widehat{AOB} = ${state.arcDeg}^\\circ \\Rightarrow \\widehat{ACB} = ?, \\; \\widehat{ADB} = ?`,
              `\\widehat{ACB} = \\widehat{ADB} = ${ins}^\\circ`,
              'ในวงกลมเดียวกัน มุมในส่วนโค้งที่รองรับด้วยส่วนโค้งเดียวกันมีขนาดเท่ากันเสมอ'
            );
          } else {
            setBoard(
              `\\widehat{AOB} = ${state.arcDeg}^\\circ, \\quad \\widehat{ACB} = ${ins}^\\circ`,
              `\\widehat{AOB} = ${state.arcDeg}^\\circ \\Rightarrow \\widehat{ACB} = ?`,
              `\\widehat{AOB} = 2\\widehat{ACB} \\;\\; (${state.arcDeg}^\\circ = 2 \\times ${ins}^\\circ)`,
              state.showProof
                ? 'เส้นประ OC แบ่งเป็นสามเหลี่ยมหน้าจั่ว △OAC และ △OBC ทำให้มุมที่จุดศูนย์กลางเป็น 2 เท่าเสมอ'
                : (state.arcDeg === 180 ? 'มุมในครึ่งวงกลมมีขนาด 90° (หนึ่งมุมฉาก) เสมอ' : 'มุมที่จุดศูนย์กลางมีขนาดเป็นสองเท่าของมุมในส่วนโค้งที่รองรับด้วยส่วนโค้งเดียวกัน')
            );
          }
        } else {
          const pA = ptOnCircle(state.cycA), pB = ptOnCircle(state.cycB);
          const pC = ptOnCircle(state.cycC), pD = ptOnCircle(state.cycD);
          addTube(pA, pB, 0x334155, 0.062); addTube(pB, pC, 0x334155, 0.062);
          addTube(pC, pD, 0x334155, 0.062); addTube(pD, pA, 0x334155, 0.062);
          const aA = interiorAngle(pA, pD, pB), aB = interiorAngle(pB, pA, pC);
          const aC = interiorAngle(pC, pB, pD), aD = interiorAngle(pD, pC, pA);
          addAngleBetween(pA, pD, pB, 1.0, 0x2563eb); addAngleBetween(pC, pB, pD, 1.0, 0x2563eb);
          addAngleBetween(pB, pA, pC, 1.0, 0xd97706); addAngleBetween(pD, pC, pA, 1.0, 0xd97706);
          addPoint(pA, 0x2563eb, 0.21, `\\widehat{A} = ${aA}^\\circ`, '#2563eb', 'cycA');
          addPoint(pB, 0xd97706, 0.21, `\\widehat{B} = ${aB}^\\circ`, '#d97706', 'cycB');
          addPoint(pC, 0x2563eb, 0.21, isQuizHide ? '\\widehat{C} = ?' : `\\widehat{C} = ${aC}^\\circ`, '#2563eb', 'cycC');
          addPoint(pD, 0xd97706, 0.21, isQuizHide ? '\\widehat{D} = ?' : `\\widehat{D} = ${aD}^\\circ`, '#d97706', 'cycD');
          setBoard(
            `\\widehat{A} = ${aA}^\\circ, \\; \\widehat{C} = ${aC}^\\circ \\;\\; | \\;\\; \\widehat{B} = ${aB}^\\circ, \\; \\widehat{D} = ${aD}^\\circ`,
            `\\widehat{A} = ${aA}^\\circ, \\; \\widehat{B} = ${aB}^\\circ \\Rightarrow \\widehat{C} = ?, \\; \\widehat{D} = ?`,
            `\\widehat{A} + \\widehat{C} = ${aA + aC}^\\circ, \\quad \\widehat{B} + \\widehat{D} = ${aB + aD}^\\circ`,
            'ผลบวกของขนาดของมุมตรงข้ามของรูปสี่เหลี่ยมที่แนบในวงกลมเท่ากับ 180° เสมอ'
          );
        }
      }

      else if (state.lesson === '2.2') {
        const d = state.chordDist;
        const halfC = Math.sqrt(Math.max(0.01, R * R - d * d));
        const dVis = d * SCALE, halfVis = halfC * SCALE;
        const pM = new THREE.Vector3(0, Y_BASE, dVis);
        const pA = new THREE.Vector3(-halfVis, Y_BASE, dVis);
        const pB = new THREE.Vector3(halfVis, Y_BASE, dVis);
        const fmt = v => Number.isInteger(Number(v.toFixed(2))) ? Math.round(v) : v.toFixed(2);
        const abStr = fmt(2 * halfC), halfStr = fmt(halfC);

        addTube(pA, pB, 0xd97706, 0.078);
        addTube(O, pM, 0x2563eb, 0.068, `d = ${fmt(d)}`, '#2563eb');
        addTube(O, pA, 0xe11d48, 0.058, `r = ${R}`, '#e11d48');
        addTube(O, pB, 0xe11d48, 0.044);
        addRightAngle(pM, new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0));
        addPoint(O, 0x0f172a, 0.18, 'O', '#0f172a');
        addPoint(pM, 0x2563eb, 0.17, isQuizHide ? 'M \\;(AM = ?)' : `M \\;(AM = ${halfStr})`, '#2563eb');
        addPoint(pA, 0xd97706, 0.17, 'A', '#d97706'); addPoint(pB, 0xd97706, 0.17, 'B', '#d97706');

        if (state.sub22 === 'equal_chords') {
          const pN = new THREE.Vector3(0, Y_BASE, -dVis);
          const pC = new THREE.Vector3(-halfVis, Y_BASE, -dVis), pD = new THREE.Vector3(halfVis, Y_BASE, -dVis);
          const ang = Math.atan2(dVis, halfVis);
          addArcTube(ang, Math.PI - ang, 0xd97706); addArcTube(Math.PI + ang, 2 * Math.PI - ang, 0x059669);
          addTube(pC, pD, 0x059669, 0.078, isQuizHide ? 'CD = ?' : `CD = ${abStr}`, '#059669');
          addTube(O, pN, 0x2563eb, 0.062, `d = ${fmt(d)}`, '#2563eb');
          addTube(O, pC, 0xe11d48, 0.042); addTube(O, pD, 0xe11d48, 0.042);
          addRightAngle(pN, new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
          addPoint(pN, 0x2563eb, 0.15, 'N', '#2563eb');
          addPoint(pC, 0x059669, 0.16, 'C', '#059669'); addPoint(pD, 0x059669, 0.16, 'D', '#059669');
          setBoard(
            `OM = ON = ${fmt(d)}, \\quad AB = ${abStr}, \\; CD = ${abStr}`,
            `OM = ON = ${fmt(d)}, \\; AB = ${abStr} \\Rightarrow CD = ?`,
            `OM = ON \\iff AB = CD = ${abStr}`,
            'คอร์ดสองเส้นยาวเท่ากันก็ต่อเมื่ออยู่ห่างจากจุดศูนย์กลางเป็นระยะเท่ากัน และรองรับส่วนโค้งน้อยยาวเท่ากัน'
          );
        } else {
          setBoard(
            `r = ${R}, \\; d = ${fmt(d)}, \\; AM = ${halfStr}, \\; AB = ${abStr}`,
            `r = ${R}, \\; d = ${fmt(d)} \\Rightarrow AB = ?`,
            `r^2 = d^2 + \\left(\\frac{AB}{2}\\right)^2 \\Rightarrow AB = ${abStr}`,
            'ส่วนของเส้นตรงที่ผ่านจุดศูนย์กลางและตั้งฉากกับคอร์ด จะแบ่งครึ่งคอร์ดนั้น (AM = MB) เสมอ'
          );
        }
      }

      else if (state.lesson === '2.3') {
        const rad = (state.tangentDeg * Math.PI) / 180;
        const pT = ptOnCircle(state.tangentDeg);
        const dir = new THREE.Vector3(-Math.sin(rad), 0, Math.cos(rad));

        if (state.sub23 === 'perp') {
          addTube(O, pT, 0xe11d48, 0.068, '\\overline{OT} = r', '#e11d48');
          addTube(pT.clone().addScaledVector(dir, -3.5), pT.clone().addScaledVector(dir, 3.5), 0x059669, 0.072, '\\overleftrightarrow{ST}', '#059669');
          addRightAngle(pT, O.clone().sub(pT), dir);
          addPoint(O, 0x0f172a, 0.18, 'O', '#0f172a');
          addPoint(pT, 0x059669, 0.22, isQuizHide ? 'T \\;(?)' : 'T \\;(90^\\circ)', '#059669', 'tangentT');
          setBoard(
            '\\widehat{OTS} = 90^\\circ',
            '\\overline{OT} \\text{ เป็นรัศมี, } \\overleftrightarrow{ST} \\text{ เป็นเส้นสัมผัส} \\Rightarrow \\widehat{OTS} = ?',
            '\\overline{OT} \\perp \\overleftrightarrow{ST} \\;\\; (\\widehat{OTS} = 90^\\circ)',
            'เส้นสัมผัสวงกลมจะตั้งฉากกับรัศมีของวงกลมที่จุดสัมผัส T เสมอ'
          );
        } else if (state.sub23 === 'two_tangents') {
          const op = state.extDist;
          const opVis = op * SCALE;
          const pP = new THREE.Vector3(Math.cos(rad) * opVis, Y_BASE, Math.sin(rad) * opVis);
          const alpha = Math.acos(R / op);
          const degAOB = Math.round((2 * alpha * 180) / Math.PI);
          const degAPB = 180 - degAOB;
          const pA = ptOnCircle(state.tangentDeg + (alpha * 180) / Math.PI);
          const pB = ptOnCircle(state.tangentDeg - (alpha * 180) / Math.PI);
          const tanLen = Math.sqrt(op * op - R * R).toFixed(1);
          addTube(O, pA, 0xe11d48, 0.058, 'r=5', '#e11d48'); addTube(O, pB, 0xe11d48, 0.058, 'r=5', '#e11d48');
          addTube(pP, pA, 0x059669, 0.072, `PA = ${tanLen}`, '#059669');
          addTube(pP, pB, 0x059669, 0.072, isQuizHide ? 'PB = ?' : `PB = ${tanLen}`, '#059669');
          addRightAngle(pA, O.clone().sub(pA), pP.clone().sub(pA), 0xd97706, 0.4);
          addRightAngle(pB, O.clone().sub(pB), pP.clone().sub(pB), 0xd97706, 0.4);
          addAngleBetween(O, pB, pA, 1.0, 0x2563eb); addAngleBetween(pP, pA, pB, 1.0, 0x2563eb);
          addPoint(O, 0x0f172a, 0.18, `\\widehat{AOB} = ${degAOB}^\\circ`, '#0f172a');
          addPoint(pP, 0x2563eb, 0.22, isQuizHide ? '\\widehat{APB} = ?' : `\\widehat{APB} = ${degAPB}^\\circ`, '#2563eb', 'tangentT');
          addPoint(pA, 0x059669, 0.17, 'A \\;(90^\\circ)', '#059669'); addPoint(pB, 0x059669, 0.17, 'B \\;(90^\\circ)', '#059669');
          setBoard(
            `PA = PB = ${tanLen}, \\; \\widehat{AOB} = ${degAOB}^\\circ, \\; \\widehat{APB} = ${degAPB}^\\circ`,
            `PA = ${tanLen}, \\; \\widehat{AOB} = ${degAOB}^\\circ \\Rightarrow PB = ?, \\; \\widehat{APB} = ?`,
            `PA = PB = ${tanLen}, \\quad \\widehat{AOB} + \\widehat{APB} = 180^\\circ`,
            'ส่วนของเส้นสัมผัส 2 เส้นจากจุดภายนอก P ยาวเท่ากัน และมุม ∠AOB + ∠APB รวมกันได้ 180° เสมอ'
          );
        } else {
          const pA = ptOnCircle(state.tangentDeg + 115), pB = ptOnCircle(state.tangentDeg + 235);
          const tanEnd = pT.clone().addScaledVector(dir, 3.5), tanStart = pT.clone().addScaledVector(dir, -3.5);
          addTube(tanStart, tanEnd, 0x059669, 0.072, '\\overleftrightarrow{ST}', '#059669');
          addTube(pT, pA, 0x2563eb, 0.062); addTube(pA, pB, 0x2563eb, 0.055); addTube(pB, pT, 0x2563eb, 0.055);
          const angB = interiorAngle(pB, pT, pA);
          addAngleBetween(pT, pA, tanEnd, 1.05, 0xd97706); addAngleBetween(pB, pT, pA, 1.05, 0xd97706);
          addPoint(O, 0x0f172a, 0.14, 'O', '#0f172a');
          addPoint(pT, 0x059669, 0.22, `\\widehat{ATS} = ${angB}^\\circ`, '#059669', 'tangentT');
          addPoint(pA, 0x2563eb, 0.16, 'A', '#2563eb');
          addPoint(pB, 0xd97706, 0.18, isQuizHide ? '\\widehat{ABT} = ?' : `\\widehat{ABT} = ${angB}^\\circ`, '#d97706');
          setBoard(
            `\\widehat{ATS} = ${angB}^\\circ, \\quad \\widehat{ABT} = ${angB}^\\circ`,
            `\\widehat{ATS} = ${angB}^\\circ \\Rightarrow \\widehat{ABT} = ?`,
            `\\widehat{ATS} = \\widehat{ABT} = ${angB}^\\circ`,
            'มุมที่เกิดจากคอร์ดและเส้นสัมผัสที่จุดสัมผัส มีขนาดเท่ากับมุมในส่วนโค้งที่อยู่ตรงข้ามกับคอร์ดนั้น'
          );
        }
      }
    }

    // =========================================================
    // 8. Sync & Events
    // =========================================================
    function syncUI() {
      document.querySelectorAll('.tab-btn').forEach(btn => {
        const active = btn.dataset.lesson === state.lesson;
        btn.className = `tab-btn px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
          active ? 'bg-blue-600 text-white shadow-sm' : (state.dark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100')
        }`;
      });
      document.querySelectorAll('.step-btn').forEach(btn => {
        const active = btn.dataset.step === state.teachStep;
        btn.className = `step-btn py-1.5 px-2 rounded-lg text-xs font-bold transition ${
          active ? 'bg-white text-blue-700 shadow-sm' : (state.dark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
        }`;
      });
      const camMap = { '3d': 'cam-3d', 'top': 'cam-top', 'side': 'cam-side' };
      Object.entries(camMap).forEach(([k, id]) => {
        const el = document.getElementById(id);
        const active = state.camPreset === k;
        el.className = `cam-btn px-2.5 py-1 rounded-lg text-xs font-bold transition ${
          active ? 'bg-blue-600 text-white' : (state.dark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100')
        }`;
      });
      const revBtn = document.getElementById('btn-reveal');
      revBtn.textContent = state.quizRevealed ? '👁 ซ่อนอีกครั้ง' : '🔓 เฉลย';
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lesson = btn.dataset.lesson;
        state.quizRevealed = false;
        syncUI(); renderSidebarControls(); renderScene();
      });
    });

    document.querySelectorAll('.step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.teachStep = btn.dataset.step;
        state.quizRevealed = false;
        if (state.teachStep === 'summary' && state.lesson === '2.1' && state.sub21 === 'central') {
          state.showProof = true;
          renderSidebarControls();
        }
        syncUI(); renderScene();
      });
    });

    document.getElementById('btn-rand-quiz').addEventListener('click', randomizeProblem);
    document.getElementById('btn-reveal').addEventListener('click', () => {
      state.quizRevealed = !state.quizRevealed;
      syncUI(); renderScene();
    });

    document.getElementById('btn-play').addEventListener('click', () => {
      state.isPlaying = !state.isPlaying;
      document.getElementById('play-icon').textContent = state.isPlaying ? '⏸' : '▶';
      document.getElementById('play-label').textContent = state.isPlaying ? 'หยุด' : 'สาธิต';
    });

    document.getElementById('cam-3d').addEventListener('click', () => { state.camPreset = '3d'; camTarget.theta = 0.42; camTarget.phi = 0.86; camTarget.radius = 13.5; syncUI(); });
    document.getElementById('cam-top').addEventListener('click', () => { state.camPreset = 'top'; camTarget.theta = 0; camTarget.phi = 0.04; camTarget.radius = 13.3; syncUI(); });
    document.getElementById('cam-side').addEventListener('click', () => { state.camPreset = 'side'; camTarget.theta = 0.15; camTarget.phi = 1.32; camTarget.radius = 13.8; syncUI(); });
    document.getElementById('cam-reset').addEventListener('click', () => { state.camPreset = '3d'; camTarget.theta = 0.42; camTarget.phi = 0.86; camTarget.radius = 13.5; syncUI(); });

    document.getElementById('btn-labels').addEventListener('click', e => {
      state.showLabels = !state.showLabels;
      e.target.textContent = `ป้าย: ${state.showLabels ? 'เปิด' : 'ปิด'}`;
      labelRenderer.domElement.style.display = state.showLabels ? 'block' : 'none';
    });

    document.getElementById('btn-sidebar').addEventListener('click', e => {
      state.sidebarOpen = !state.sidebarOpen;
      document.getElementById('side-panel').classList.toggle('hidden', !state.sidebarOpen);
      e.target.textContent = state.sidebarOpen ? 'ซ่อนแผง' : 'เปิดแผงสอน';
      setTimeout(handleResize, 30);
    });

    document.getElementById('btn-theme').addEventListener('click', e => {
      state.dark = !state.dark;
      e.target.textContent = state.dark ? '☀️' : '🌙';
      const body = document.getElementById('app-body');
      const header = document.getElementById('top-header');
      const side = document.getElementById('side-panel');
      const camBar = document.getElementById('cam-bar');
      const dragTip = document.getElementById('drag-tip');
      const thCard = document.getElementById('theorem-card');
      const ctrlSec = document.getElementById('controls-section');
      const hudForm = document.getElementById('hud-formula');
      const stepBar = document.getElementById('step-bar');

      if (state.dark) {
        body.className = 'theme-dark h-screen w-screen flex flex-col bg-slate-950 text-slate-100';
        header.className = 'z-20 border-b border-slate-800 bg-slate-900 px-4 py-2 flex flex-wrap items-center justify-between gap-2';
        container.className = 'w-full h-full stage-dark transition-colors duration-300';
        side.className = `w-full lg:w-[360px] xl:w-[385px] border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900 flex flex-col overflow-y-auto ${state.sidebarOpen ? '' : 'hidden'}`;
        camBar.className = 'absolute bottom-3 left-3 z-20 flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 backdrop-blur border border-slate-700 shadow-sm';
        dragTip.className = 'absolute bottom-3 right-3 z-10 hidden sm:block px-2.5 py-1 rounded-lg bg-slate-900/85 border border-slate-700 text-[11px] text-slate-300';
        thCard.className = 'rounded-xl border border-slate-700 bg-slate-800/80 p-3.5 space-y-2';
        ctrlSec.className = 'rounded-xl border border-slate-700 bg-slate-800/40 p-3.5 space-y-2.5';
        hudForm.className = 'py-1 font-bold text-white overflow-x-auto';
        stepBar.className = 'grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-800';
        discMat.color.setHex(0x1d4ed8); discMat.opacity = 0.14; floorMesh.material.opacity = 0.34;
      } else {
        body.className = 'theme-light h-screen w-screen flex flex-col bg-slate-50 text-slate-900';
        header.className = 'z-20 border-b border-slate-200 bg-white px-4 py-2 flex flex-wrap items-center justify-between gap-2';
        container.className = 'w-full h-full stage-light transition-colors duration-300';
        side.className = `w-full lg:w-[360px] xl:w-[385px] border-t lg:border-t-0 lg:border-l border-slate-200 bg-white flex flex-col overflow-y-auto ${state.sidebarOpen ? '' : 'hidden'}`;
        camBar.className = 'absolute bottom-3 left-3 z-20 flex items-center gap-1 p-1 rounded-xl bg-white/90 backdrop-blur border border-slate-200 shadow-sm';
        dragTip.className = 'absolute bottom-3 right-3 z-10 hidden sm:block px-2.5 py-1 rounded-lg bg-white/85 border border-slate-200 text-[11px] text-slate-600';
        thCard.className = 'rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 space-y-2';
        ctrlSec.className = 'rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5';
        hudForm.className = 'py-1 font-bold text-slate-900 overflow-x-auto';
        stepBar.className = 'grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100';
        discMat.color.setHex(0xdbeafe); discMat.opacity = 0.20; floorMesh.material.opacity = 0.10;
      }
      syncUI(); renderSidebarControls();
    });

    // =========================================================
    // 9. Raycasting Drag & Orbit
    // =========================================================
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -Y_BASE);
    const hitPoint = new THREE.Vector3();
    let isOrbiting = false, activeDrag = null, prevX = 0, prevY = 0;

    function setNDC(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    renderer.domElement.addEventListener('pointerdown', e => {
      if (state.penMode) return;
      setNDC(e); raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(dragTargets, false);
      if (hits.length > 0) { activeDrag = hits[0].object.userData.dragKey; renderer.domElement.style.cursor = 'grabbing'; return; }
      isOrbiting = true; prevX = e.clientX; prevY = e.clientY;
    });

    window.addEventListener('pointermove', e => {
      if (state.penMode) return;
      if (activeDrag) {
        setNDC(e); raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
          let deg = (Math.atan2(hitPoint.z, hitPoint.x) * 180) / Math.PI;
          if (deg < 0) deg += 360;
          if (activeDrag === 'vertexC') state.vertexCDeg = deg;
          else if (activeDrag === 'tangentT') {
            state.tangentDeg = deg;
            const sl = document.getElementById('sl-tan'), vl = document.getElementById('sl-tan-val');
            if (sl) sl.value = Math.round(deg);
            if (vl) vl.textContent = `${Math.round(deg)}°`;
          }
          else if (activeDrag === 'cycA') state.cycA = Math.max(10, Math.min(80, deg));
          else if (activeDrag === 'cycB') state.cycB = Math.max(95, Math.min(170, deg));
          else if (activeDrag === 'cycC') state.cycC = Math.max(185, Math.min(260, deg));
          else if (activeDrag === 'cycD') state.cycD = Math.max(275, Math.min(350, deg));
          renderScene();
        }
        return;
      }
      if (isOrbiting) {
        const dx = e.clientX - prevX, dy = e.clientY - prevY;
        prevX = e.clientX; prevY = e.clientY;
        camTarget.theta -= dx * 0.008;
        camTarget.phi = Math.max(0.04, Math.min(Math.PI / 2 - 0.06, camTarget.phi - dy * 0.008));
        camSph.theta = camTarget.theta; camSph.phi = camTarget.phi;
        applyCamera(); return;
      }
      setNDC(e); raycaster.setFromCamera(pointerNDC, camera);
      renderer.domElement.style.cursor = raycaster.intersectObjects(dragTargets, false).length > 0 ? 'grab' : 'default';
    });

    window.addEventListener('pointerup', () => { isOrbiting = false; activeDrag = null; renderer.domElement.style.cursor = 'default'; });
    container.addEventListener('wheel', e => { e.preventDefault(); camTarget.radius = Math.max(7.5, Math.min(22, camTarget.radius + e.deltaY * 0.01)); }, { passive: false });

    function handleResize() {
      const w = container.clientWidth, h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h; camera.zoom = Math.min(1, camera.aspect / 1.26);
      camera.updateProjectionMatrix();
        renderer.setSize(w, h); labelRenderer.setSize(w, h);
        resizeDrawCanvas();
      }
    }
    window.addEventListener('resize', handleResize);
    new ResizeObserver(handleResize).observe(container);

    // =========================================================
    // 10. Animation Loop
    // =========================================================
    let demoT = 0, pulseT = 0;
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
    let inView=true
    if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting}).observe(container)
    function animate() {
      requestAnimationFrame(animate);
      if(!inView||document.hidden||document.documentElement.classList.contains('mission-open'))return
      pulseT = reducedMotion.matches ? 0 : pulseT+0.05;
      const ps = 1 + Math.sin(pulseT) * 0.12;
      pulseRings.forEach(r => r.scale.set(ps, ps, 1));

      if (state.isPlaying && !activeDrag) {
        demoT += 0.018;
        if (state.lesson === '2.1' && (state.sub21 === 'central' || state.sub21 === 'same_arc')) {
          const half = state.arcDeg / 2;
          const span = Math.max(10, 180 - half - 18);
          state.vertexCDeg = 180 + Math.sin(demoT) * span;
          renderScene();
        } else if (state.lesson === '2.1' && state.sub21 === 'cyclic') {
          state.cycA = 45 + Math.sin(demoT) * 28; state.cycC = 225 + Math.cos(demoT) * 28;
          renderScene();
        } else if (state.lesson === '2.2') {
          state.chordDist = 2.5 + Math.sin(demoT) * 1.5;
          const sl = document.getElementById('sl-chord'), vl = document.getElementById('sl-chord-val');
          if (sl) sl.value = state.chordDist.toFixed(1);
          if (vl) vl.textContent = `${state.chordDist.toFixed(1)} หน่วย`;
          renderScene();
        } else if (state.lesson === '2.3') {
          state.tangentDeg = (state.tangentDeg + 0.65) % 360;
          const sl = document.getElementById('sl-tan'), vl = document.getElementById('sl-tan-val');
          if (sl) sl.value = Math.round(state.tangentDeg);
          if (vl) vl.textContent = `${Math.round(state.tangentDeg)}°`;
          renderScene();
        } else {
          camTarget.theta += 0.008;
        }
      }

      camSph.theta += (camTarget.theta - camSph.theta) * 0.14;
      camSph.phi += (camTarget.phi - camSph.phi) * 0.14;
      camSph.radius += (camTarget.radius - camSph.radius) * 0.14;
      applyCamera();

      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    }

    syncUI();
    renderSidebarControls();
    renderScene();
    animate();
window.KruSceneReady = true;

}
