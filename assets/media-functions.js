// =========================================================
    // 1. Math Rendering (KaTeX + clean HTML offline fallback)
    // =========================================================
    function texToHtml(tex) {
      return String(tex)
        .replace(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
        .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
        .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
        .replace(/\\lfloor\s*x\s*\\rfloor/g, '⌊x⌋')
        .replace(/\\\{/g, '{')
        .replace(/\\\}/g, '}')
        .replace(/\\mid/g, '|')
        .replace(/\\mathbb\{R\}/g, 'ℝ')
        .replace(/\\in/g, '∈')
        .replace(/\\leftrightarrow/g, '↔')
        .replace(/\\circ/g, '∘')
        .replace(/\\to/g, '→')
        .replace(/\\neq/g, '≠')
        .replace(/\\ge/g, '≥')
        .replace(/\\le/g, '≤')
        .replace(/\\infty/g, '∞')
        .replace(/\\log_\{?([^{}\s]+)\}?/g, 'log<sub>$1</sub>')
        .replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>')
        .replace(/\^([0-9a-zA-Z\-]+)/g, '<sup>$1</sup>')
        .replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>')
        .replace(/_([0-9a-zA-Z])/g, '<sub>$1</sub>')
        .replace(/\\text\{([^{}]+)\}/g, '$1')
        .replace(/[{}]/g, '');
    }

    function renderMath(el, tex) {
      if (!el) return;
      if (window.katex && typeof window.katex.render === 'function') {
        try {
          window.katex.render(tex, el, { throwOnError: false, displayMode: false });
          return;
        } catch (_) {}
      }
      el.innerHTML = texToHtml(tex);
    }

    function fmt(n) {
      if (Math.abs(n) < 1e-6) return '0';
      const r = Math.round(n * 100) / 100;
      return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/\.?0+$/, '');
    }

    // =========================================================
    // 2. Application State
    // =========================================================
    const state = {
      unit: 1,
      theme: 'light',
      revealedThisTurn: false,
      guideOpen: true,
      penActive: false,
      penColor: '#e11d48',
      camMode: 'iso',

      // Unit 1
      u1Ex: 'circle',
      u1ShowDR: false,
      u1X: 1.5,

      // Unit 2
      u2Mode: 'graph',
      u2Graph: 'cubic',
      u2Map: '1to1',
      u2X: 1.0,

      // Unit 3
      u3Ex: 'quad',
      u3A: 0.5, u3H: 1, u3K: -2,
      u3M: 1, u3C: 1,

      // Unit 4
      u4Ex: 'abs',
      u4Base: 2,
      u4Shift: 0,

      // Unit 5
      u5Ex: 'cubic',
      u5Fold: 0,
      u5Play: false,
      u5HLine: true,
      u5Y: 2,

      // Unit 6
      u6Ex: 'lin_quad',
      u6X: 1.5,
      u6ShowFog: true
    };

    // =========================================================
    // 3. Three.js Engine + Raycast Probe Dragging
    // =========================================================
    const stageEl = document.getElementById('stage');
    const threeCanvas = document.getElementById('three-canvas');
    const drawCanvas = document.getElementById('draw-canvas');
    const drawCtx = drawCanvas.getContext('2d');
    const labelsLayer = document.getElementById('labels-layer');

    const renderer = new THREE.WebGLRenderer({ canvas: threeCanvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 200);

    const cam = {
      theta: 0.45, phi: 1.18, radius: 15,
      gTheta: 0.45, gPhi: 1.18, gRadius: 15
    };

    function setCam(mode) {
      state.camMode = mode;
      document.querySelectorAll('.cam-pill[data-cam]').forEach(b => b.classList.toggle('active', b.dataset.cam === mode));
      if (mode === 'front') {
        cam.gTheta = 0; cam.gPhi = Math.PI / 2; cam.gRadius = 14.5;
      } else if (mode === 'top') {
        cam.gTheta = 0; cam.gPhi = 0.22; cam.gRadius = 15.5;
      } else {
        cam.gTheta = state.unit === 6 ? 0.48 : 0.42;
        cam.gPhi = 1.18;
        cam.gRadius = state.unit === 6 ? 16.5 : 14.8;
      }
    }

    // Raycaster for direct probe dragging
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    const xyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let draggableMeshes = [];
    let draggingProbe = false;

    function getNDC(e) {
      const r = threeCanvas.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    }

    let dragging = false, lastP = { x: 0, y: 0 }, pinchD = 0;
    threeCanvas.addEventListener('pointerdown', e => {
      getNDC(e);
      raycaster.setFromCamera(pointerNDC, camera);
      if (draggableMeshes.length > 0 && raycaster.intersectObjects(draggableMeshes, false).length > 0) {
        draggingProbe = true;
        threeCanvas.setPointerCapture(e.pointerId);
        return;
      }
      dragging = true;
      lastP = { x: e.clientX, y: e.clientY };
      threeCanvas.setPointerCapture(e.pointerId);
    });

    threeCanvas.addEventListener('pointermove', e => {
      getNDC(e);
      if (draggingProbe) {
        raycaster.setFromCamera(pointerNDC, camera);
        const hit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(xyPlane, hit)) {
          const clamped = Math.round(Math.max(-3.5, Math.min(3.5, hit.x)) * 20) / 20;
          if (state.unit === 1 && state.u1Ex === 'circle') {
            state.u1X = Math.max(-3, Math.min(3, clamped));
            syncSlider('u1-x', state.u1X);
          } else if (state.unit === 2 && state.u2Mode === 'graph') {
            state.u2X = clamped;
            syncSlider('u2-x', state.u2X);
          } else if (state.unit === 6) {
            state.u6X = Math.max(-3, Math.min(3, clamped));
            syncSlider('u6-x', state.u6X);
          }
          rebuildScene();
        }
        return;
      }

      if (!dragging) {
        raycaster.setFromCamera(pointerNDC, camera);
        const isHover = draggableMeshes.length > 0 && raycaster.intersectObjects(draggableMeshes, false).length > 0;
        threeCanvas.classList.toggle('hover-probe', isHover);
        return;
      }

      cam.gTheta -= (e.clientX - lastP.x) * 0.008;
      cam.gPhi = Math.max(0.12, Math.min(Math.PI - 0.12, cam.gPhi - (e.clientY - lastP.y) * 0.008));
      lastP = { x: e.clientX, y: e.clientY };
    });

    function syncSlider(role, val) {
      const sl = document.querySelector(`input[data-role="${role}"]`);
      if (sl) {
        sl.value = val;
        if (sl.nextElementSibling) sl.nextElementSibling.textContent = fmt(val);
      }
    }

    threeCanvas.addEventListener('pointerup', e => {
      dragging = false;
      draggingProbe = false;
      try { threeCanvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });
    threeCanvas.addEventListener('wheel', e => {
      e.preventDefault();
      cam.gRadius = Math.max(6, Math.min(28, cam.gRadius + e.deltaY * 0.012));
    }, { passive: false });
    threeCanvas.addEventListener('touchstart', e => {
      if (e.touches.length === 2) {
        dragging = false; draggingProbe = false;
        pinchD = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    }, { passive: true });
    threeCanvas.addEventListener('touchmove', e => {
      if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinchD > 0) cam.gRadius = Math.max(6, Math.min(28, cam.gRadius - (d - pinchD) * 0.04));
        pinchD = d;
      }
    }, { passive: true });

    // Whiteboard Drawing Layer
    let isInking = false;
    drawCanvas.addEventListener('pointerdown', e => {
      if (!state.penActive) return;
      isInking = true;
      const r = drawCanvas.getBoundingClientRect();
      drawCtx.beginPath();
      drawCtx.moveTo(e.clientX - r.left, e.clientY - r.top);
      drawCtx.strokeStyle = state.penColor;
      drawCtx.lineWidth = 4;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCanvas.setPointerCapture(e.pointerId);
    });
    drawCanvas.addEventListener('pointermove', e => {
      if (!isInking || !state.penActive) return;
      const r = drawCanvas.getBoundingClientRect();
      drawCtx.lineTo(e.clientX - r.left, e.clientY - r.top);
      drawCtx.stroke();
    });
    drawCanvas.addEventListener('pointerup', e => {
      isInking = false;
      try { drawCanvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dl = new THREE.DirectionalLight(0xffffff, 0.65);
    dl.position.set(8, 12, 10);
    scene.add(dl);

    const envGroup = new THREE.Group();
    const contentGroup = new THREE.Group();
    scene.add(envGroup, contentGroup);

    let pins = [];
    function clearLabels() { labelsLayer.innerHTML = ''; pins = []; }
    function addPin(html, pos3, cls = '') {
      const el = document.createElement('div');
      el.className = 'pin' + (cls ? ' ' + cls : '');
      el.innerHTML = html;
      labelsLayer.appendChild(el);
      pins.push({ el, pos: pos3.clone() });
    }
    function updatePins() {
      const w = stageEl.clientWidth, h = stageEl.clientHeight;
      const v = new THREE.Vector3();
      for (const p of pins) {
        v.copy(p.pos).project(camera);
        if (v.z > 1 || v.z < -1) { p.el.style.opacity = '0'; continue; }
        const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
        p.el.style.opacity = (x < -40 || x > w + 40 || y < -30 || y > h + 30) ? '0' : '1';
        p.el.style.left = x + 'px'; p.el.style.top = y + 'px';
      }
    }

    function clearGroup(g) {
      while (g.children.length) {
        const o = g.children[0];
        g.remove(o);
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
      }
    }

    function buildGrid(range = 6) {
      clearGroup(envGroup);
      const dark = state.theme === 'dark';
      scene.background = new THREE.Color(dark ? 0x091020 : 0xf4f7fc);

      // Subtle translucent coordinate board
      const boardGeo = new THREE.PlaneGeometry(range * 2, range * 2);
      const boardMat = new THREE.MeshBasicMaterial({
        color: dark ? 0x0f172a : 0xffffff,
        transparent: true,
        opacity: dark ? 0.55 : 0.72,
        side: THREE.DoubleSide
      });
      const board = new THREE.Mesh(boardGeo, boardMat);
      board.position.z = -0.04;
      envGroup.add(board);

      const grid = new THREE.GridHelper(range * 2, range * 2, dark ? 0x223354 : 0xd5dfed, dark ? 0x17253e : 0xe8eef7);
      grid.rotation.x = Math.PI / 2;
      grid.position.z = -0.02;
      envGroup.add(grid);

      const axColor = dark ? 0x94a3b8 : 0x334155;
      const axMat = new THREE.LineBasicMaterial({ color: axColor });
      envGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-range - 0.3, 0, 0), new THREE.Vector3(range + 0.5, 0, 0)]), axMat));
      envGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -range - 0.3, 0), new THREE.Vector3(0, range + 0.5, 0)]), axMat));

      // 3D Arrow Cones at +X and +Y
      const coneGeo = new THREE.ConeGeometry(0.14, 0.4, 14);
      const coneMat = new THREE.MeshBasicMaterial({ color: axColor });
      const xCone = new THREE.Mesh(coneGeo, coneMat);
      xCone.rotation.z = -Math.PI / 2;
      xCone.position.set(range + 0.55, 0, 0);
      const yCone = new THREE.Mesh(coneGeo, coneMat);
      yCone.position.set(0, range + 0.55, 0);
      envGroup.add(xCone, yCone);

      // Coordinate Tick Numbers (-4, -2, 2, 4)
      [-4, -2, 2, 4].forEach(n => {
        addPin(String(n), new THREE.Vector3(n, -0.32, 0.02), 'tick');
        addPin(String(n), new THREE.Vector3(-0.36, n, 0.02), 'tick');
      });
    }

    function tube(pts, color, r = 0.07) {
      if (pts.length < 2) return null;
      return new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(24, pts.length * 2), r, 10, false),
        new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.08 })
      );
    }
    function dot(pos, color, r = 0.17) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 20), new THREE.MeshStandardMaterial({ color, roughness: 0.25 }));
      m.position.copy(pos);
      return m;
    }
    function dashed(p1, p2, color) {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), new THREE.LineDashedMaterial({ color, dashSize: 0.24, gapSize: 0.14 }));
      l.computeLineDistances();
      return l;
    }

    // =========================================================
    // 4. Teaching HUD & Unit Builders
    // =========================================================
    function setHUD(unit, statusHtml, cls, eq, note) {
      document.getElementById('hud-unit').textContent = unit;
      const question = state.unit === 6 ? '(g \\circ f)(x) = ?' : eq;
      renderMath(document.getElementById('hud-eq'), state.revealedThisTurn ? eq : question);

      const revBtn = document.getElementById('btn-reveal');
      const noteEl = document.getElementById('hud-note');
      const masked = !state.revealedThisTurn;
      const control = document.getElementById('btn-quiz-mode');
      control.classList.toggle('primary-active', masked);
      control.textContent = masked ? 'เปิดเฉลย' : 'ซ่อนเฉลย';
      control.setAttribute('aria-expanded', String(!masked));
      if (masked) {
        revBtn.textContent = '❓ ให้นักเรียนทายก่อน (คลิกเพื่อเฉลย)';
        revBtn.className = 'reveal-btn hidden-ans';
        noteEl.textContent = 'โหมดถาม-ตอบหน้าชั้น: ให้นักเรียนสังเกตกราฟแล้วทายคำตอบก่อนกดเฉลย';
      } else {
        revBtn.innerHTML = statusHtml;
        revBtn.className = 'reveal-btn ' + cls;
        noteEl.innerHTML = note;
      }
    }

    function rebuildScene() {
      clearGroup(contentGroup);
      clearLabels();
      draggableMeshes = [];

      const C = { blue: 0x2563eb, green: 0x059669, red: 0xe11d48, amber: 0xd97706, violet: 0x7c3aed };

      if (state.unit === 1) {
        buildGrid(6);
        addPin('X', new THREE.Vector3(6.9, 0, 0));
        addPin('Y', new THREE.Vector3(0, 6.9, 0));

        if (state.u1Ex === 'circle') {
          const pts = [];
          for (let i = 0; i <= 80; i++) { const t = (i / 80) * Math.PI * 2; pts.push(new THREE.Vector3(3 * Math.cos(t), 3 * Math.sin(t), 0)); }
          contentGroup.add(tube(pts, C.blue));
          if (state.u1ShowDR) {
            contentGroup.add(tube([new THREE.Vector3(-3, 0, 0.08), new THREE.Vector3(3, 0, 0.08)], C.green, 0.06));
            contentGroup.add(tube([new THREE.Vector3(0, -3, 0.08), new THREE.Vector3(0, 3, 0.08)], C.red, 0.06));
            if (state.revealedThisTurn) addPin('D<sub>r</sub> = [-3, 3]', new THREE.Vector3(0, -0.75, 0.15), 'emerald');
            if (state.revealedThisTurn) addPin('R<sub>r</sub> = [-3, 3]', new THREE.Vector3(-1.5, 2.3, 0.15), 'rose');
          }
          const x = Math.max(-3, Math.min(3, state.u1X)), y = Math.sqrt(Math.max(0, 9 - x * x));
          contentGroup.add(dashed(new THREE.Vector3(x, -4.5, 0), new THREE.Vector3(x, 4.5, 0), C.amber));
          const probe = dot(new THREE.Vector3(x, y, 0.07), C.amber, 0.21);
          contentGroup.add(probe);
          draggableMeshes.push(probe);
          if (y > 0.05) contentGroup.add(dot(new THREE.Vector3(x, -y, 0.07), C.amber, 0.17));
          setHUD('บทที่ 1 : ความสัมพันธ์', 'D<sub>r</sub> = [-3, 3], R<sub>r</sub> = [-3, 3]', 'warn', `x^2 + y^2 = 9`, `ที่ x = ${fmt(x)} ได้ค่า y = ±${fmt(y)} (เป็นความสัมพันธ์ แต่ไม่เป็นฟังก์ชัน)`);
        } else if (state.u1Ex === 'parabola') {
          const pts = [];
          for (let y = -3.2; y <= 3.2; y += 0.15) pts.push(new THREE.Vector3(0.5 * y * y - 2, y, 0));
          contentGroup.add(tube(pts, C.blue));
          if (state.u1ShowDR) {
            contentGroup.add(tube([new THREE.Vector3(-2, 0, 0.08), new THREE.Vector3(5, 0, 0.08)], C.green, 0.06));
            if (state.revealedThisTurn) addPin('D<sub>r</sub> = [-2, ∞)', new THREE.Vector3(2.1, -0.7, 0.15), 'emerald');
            if (state.revealedThisTurn) addPin('R<sub>r</sub> = ℝ', new THREE.Vector3(-0.9, 3.2, 0.15), 'rose');
          }
          setHUD('บทที่ 1 : ความสัมพันธ์', 'D<sub>r</sub> = [-2, ∞), R<sub>r</sub> = ℝ', 'warn', `x = \\frac{1}{2}y^2 - 2`, 'กราฟเริ่มต้นทางซ้ายสุดที่ x = -2 และเปิดกว้างขึ้น-ลงไม่จำกัด');
        } else if (state.u1Ex === 'line') {
          contentGroup.add(tube([new THREE.Vector3(-4, -3, 0), new THREE.Vector3(4, 5, 0)], C.blue));
          if (state.u1ShowDR) {
            if (state.revealedThisTurn) addPin('D<sub>r</sub> = ℝ', new THREE.Vector3(3.2, -0.7, 0.15), 'emerald');
            if (state.revealedThisTurn) addPin('R<sub>r</sub> = ℝ', new THREE.Vector3(-1.0, 3.2, 0.15), 'rose');
          }
          setHUD('บทที่ 1 : ความสัมพันธ์', 'เป็นฟังก์ชัน (D=ℝ, R=ℝ)', 'ok', `y = x + 1`, 'x 1 ค่าให้ค่า y เพียง 1 ค่าเสมอ');
        } else {
          const pairs = [[-3, 2], [-1, 4], [1, 1], [3, 4], [4, -2]];
          pairs.forEach(([px, py]) => {
            contentGroup.add(dot(new THREE.Vector3(px, py, 0.06), C.blue, 0.2));
            addPin(`(${px}, ${py})`, new THREE.Vector3(px, py + 0.5, 0.1), 'primary');
            if (state.u1ShowDR) {
              contentGroup.add(dashed(new THREE.Vector3(px, py, 0), new THREE.Vector3(px, 0, 0), C.green));
              contentGroup.add(dashed(new THREE.Vector3(px, py, 0), new THREE.Vector3(0, py, 0), C.red));
            }
          });
          setHUD('บทที่ 1 : ความสัมพันธ์แบบแจกแจง', 'D<sub>r</sub> = {-3,-1,1,3,4}', 'ok', `r = \\{(-3,2), (-1,4), (1,1), (3,4), (4,-2)\\}`, 'ดูเงาจุดที่แกน X เพื่อหาโดเมน และเงาที่แกน Y เพื่อหาเรนจ์');
        }
      } else if (state.unit === 2) {
        if (state.u2Mode === 'graph') {
          buildGrid(6);
          addPin('X', new THREE.Vector3(6.9, 0, 0));
          addPin('Y', new THREE.Vector3(0, 6.9, 0));
          const x0 = state.u2X, pts = [];
          let hits = [], eq = '', isFunc = true;
          if (state.u2Graph === 'cubic') {
            for (let x = -2.3; x <= 2.3; x += 0.1) pts.push(new THREE.Vector3(x, 0.5 * x * x * x - x, 0));
            hits = [0.5 * x0 * x0 * x0 - x0]; eq = 'y = 0.5x^3 - x';
          } else if (state.u2Graph === 'abs') {
            for (let x = -4.5; x <= 4.5; x += 0.1) pts.push(new THREE.Vector3(x, Math.abs(x) - 1, 0));
            hits = [Math.abs(x0) - 1]; eq = 'y = |x| - 1';
          } else if (state.u2Graph === 'circle') {
            for (let i = 0; i <= 80; i++) { const t = (i / 80) * Math.PI * 2; pts.push(new THREE.Vector3(3 * Math.cos(t), 3 * Math.sin(t), 0)); }
            if (Math.abs(x0) === 3) hits = [0];
            else if (Math.abs(x0) < 3) { const y = Math.sqrt(9 - x0 * x0); hits = [y, -y]; }
            isFunc = false; eq = 'x^2 + y^2 = 9';
          } else {
            for (let y = -3.2; y <= 3.2; y += 0.15) pts.push(new THREE.Vector3(0.5 * y * y - 2, y, 0));
            if (x0 === -2) hits = [0];
            else if (x0 > -2) { const y = Math.sqrt(2 * (x0 + 2)); hits = [y, -y]; }
            isFunc = false; eq = 'x = 0.5y^2 - 2';
          }
          contentGroup.add(tube(pts, C.blue));
          contentGroup.add(tube([new THREE.Vector3(x0, -5, 0.03), new THREE.Vector3(x0, 5, 0.03)], C.amber, 0.045));
          const handle = dot(new THREE.Vector3(x0, 0, 0.1), C.amber, 0.22);
          contentGroup.add(handle);
          draggableMeshes.push(handle);
          addPin(`x = ${fmt(x0)}`, new THREE.Vector3(x0, 5.3, 0.1), 'amber');
          hits.forEach((yv, i) => {
            contentGroup.add(dot(new THREE.Vector3(x0, yv, 0.08), hits.length > 1 ? C.red : C.green, 0.19));
            addPin(`จุดตัด ${i + 1}`, new THREE.Vector3(x0 + 1.15, yv + (i === 0 ? 0.35 : -0.4), 0.12), hits.length > 1 ? 'rose' : 'emerald');
          });
          setHUD('บทที่ 2 : ทดสอบเส้นขนานแกน Y', isFunc ? 'เป็นฟังก์ชัน (ตัด ≤ 1 จุด)' : 'ไม่เป็นฟังก์ชัน (มีบางเส้นตัด 2 จุด)', isFunc ? 'ok' : 'warn', eq, `ที่ x = ${fmt(x0)} เส้นแนวตั้งตัดกราฟ ${hits.length} จุด`);
        } else {
          clearGroup(envGroup);
          scene.background = new THREE.Color(state.theme === 'dark' ? 0x091020 : 0xf4f7fc);
          const pGeo = new THREE.BoxGeometry(2.1, 5.2, 0.16);
          const bA = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ color: C.blue, transparent: true, opacity: 0.18 }));
          const bB = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ color: C.green, transparent: true, opacity: 0.18 }));
          bA.position.set(-3.2, 0, 0); bB.position.set(3.2, 0, 0);
          contentGroup.add(bA, bB);
          addPin('เซต A', new THREE.Vector3(-3.2, 3.1, 0), 'primary');
          addPin('เซต B', new THREE.Vector3(3.2, 3.1, 0), 'emerald');
          const ys = [1.5, 0, -1.5];
          ['1', '2', '3'].forEach((t, i) => { contentGroup.add(dot(new THREE.Vector3(-3.2, ys[i], 0.1), C.blue, 0.22)); addPin(t, new THREE.Vector3(-3.8, ys[i], 0.15), 'primary'); });
          ['a', 'b', 'c'].forEach((t, i) => { contentGroup.add(dot(new THREE.Vector3(3.2, ys[i], 0.1), C.green, 0.22)); addPin(t, new THREE.Vector3(3.8, ys[i], 0.15), 'emerald'); });

          let edges = [[0, 0], [1, 1], [2, 2]], st = 'ฟังก์ชัน 1-1', cls = 'ok', eq = 'f = \\{(1,a),(2,b),(3,c)\\}', note = 'จับคู่ 1 ต่อ 1 ไม่ซ้ำกัน';
          if (state.u2Map === 'many1') { edges = [[0, 0], [1, 0], [2, 2]]; st = 'เป็นฟังก์ชัน (ไม่ 1-1)'; cls = 'info'; eq = 'f = \\{(1,a),(2,a),(3,c)\\}'; note = '1 และ 2 ชี้ไปที่ a ตัวเดียวกันได้'; }
          if (state.u2Map === 'notfunc') { edges = [[0, 0], [0, 1], [1, 1], [2, 2]]; st = 'ไม่เป็นฟังก์ชัน!'; cls = 'warn'; eq = 'r = \\{(1,a),(1,b),(2,b),(3,c)\\}'; note = 'สมาชิก 1 แตกออก 2 เส้น → ผิดนิยามฟังก์ชัน'; }
          edges.forEach(([a, b], idx) => {
            const p1 = new THREE.Vector3(-3.2, ys[a], 0.1), p2 = new THREE.Vector3(3.2, ys[b], 0.1);
            const mid = new THREE.Vector3(0, (ys[a] + ys[b]) / 2 + (idx % 2 ? -0.3 : 0.35), 0.7);
            contentGroup.add(tube([p1, mid, p2], (state.u2Map === 'notfunc' && a === 0) ? C.red : C.amber, 0.055));
          });
          setHUD('บทที่ 2 : แผนภาพลูกศร 3 มิติ', st, cls, eq, note);
        }
      } else if (state.unit === 3) {
        buildGrid(6);
        addPin('X', new THREE.Vector3(6.9, 0, 0));
        addPin('Y', new THREE.Vector3(0, 6.9, 0));
        if (state.u3Ex === 'quad') {
          const a = Math.abs(state.u3A) < 0.1 ? 0.25 : state.u3A, h = state.u3H, k = state.u3K, pts = [];
          for (let x = -5.5; x <= 5.5; x += 0.1) { const y = a * (x - h) * (x - h) + k; if (y >= -6.5 && y <= 6.5) pts.push(new THREE.Vector3(x, y, 0)); }
          if (pts.length > 1) contentGroup.add(tube(pts, C.blue));
          contentGroup.add(dashed(new THREE.Vector3(h, -5.5, 0), new THREE.Vector3(h, 5.5, 0), C.amber));
          contentGroup.add(dot(new THREE.Vector3(h, k, 0.08), C.red, 0.21));
          if (state.revealedThisTurn) addPin(`จุดยอด (${fmt(h)}, ${fmt(k)})`, new THREE.Vector3(h + 1.35, k - 0.5, 0.15), 'rose');
          setHUD('บทที่ 3 : ฟังก์ชันกำลังสอง', a > 0 ? `หงาย (ค่าต่ำสุด y = ${fmt(k)})` : `คว่ำ (ค่าสูงสุด y = ${fmt(k)})`, 'ok', `f(x) = ${fmt(a)}(x ${h >= 0 ? '- ' + fmt(h) : '+ ' + fmt(-h)})^2 ${k >= 0 ? '+ ' + fmt(k) : '- ' + fmt(-k)}`, `แกนสมมาตรอยู่ที่ x = ${fmt(h)}`);
        } else {
          const m = state.u3M, c = state.u3C, pts = [];
          for (let x = -5.5; x <= 5.5; x += 0.5) { const y = m * x + c; if (y >= -6.5 && y <= 6.5) pts.push(new THREE.Vector3(x, y, 0)); }
          if (pts.length > 1) contentGroup.add(tube(pts, C.blue));
          // Slope triangle (1 unit right, m units up)
          contentGroup.add(dashed(new THREE.Vector3(0, c, 0.03), new THREE.Vector3(1, c, 0.03), C.amber));
          contentGroup.add(dashed(new THREE.Vector3(1, c, 0.03), new THREE.Vector3(1, c + m, 0.03), C.amber));
          contentGroup.add(dot(new THREE.Vector3(0, c, 0.08), C.green, 0.18));
          if (state.revealedThisTurn) addPin(`(0, ${fmt(c)})`, new THREE.Vector3(-0.9, c + 0.35, 0.15), 'emerald');
          if (state.revealedThisTurn) addPin(`ชัน m=${fmt(m)}`, new THREE.Vector3(1.6, c + m / 2, 0.15), 'amber');
          setHUD('บทที่ 3 : ฟังก์ชันเชิงเส้น', m > 0 ? 'ฟังก์ชันเพิ่ม (ชันขึ้น)' : (m < 0 ? 'ฟังก์ชันลด (ชันลง)' : 'ฟังก์ชันคงตัว'), 'info', `f(x) = ${fmt(m)}x ${c >= 0 ? '+ ' + fmt(c) : '- ' + fmt(-c)}`, `ความชัน m = ${fmt(m)} และจุดตัดแกน Y คือ (0, ${fmt(c)})`);
        }
      } else if (state.unit === 4) {
        buildGrid(6);
        addPin('X', new THREE.Vector3(6.9, 0, 0));
        addPin('Y', new THREE.Vector3(0, 6.9, 0));
        const sh = state.u4Shift, b = state.u4Base, pts = [];
        if (state.u4Ex === 'abs') {
          for (let x = -5.5; x <= 5.5; x += 0.1) { const y = Math.abs(x - sh); if (y <= 6) pts.push(new THREE.Vector3(x, y, 0)); }
          contentGroup.add(tube(pts, C.blue), dot(new THREE.Vector3(sh, 0, 0.08), C.red, 0.19));
          if (state.revealedThisTurn) addPin(`(${fmt(sh)}, 0)`, new THREE.Vector3(sh, -0.65, 0.15), 'rose');
          setHUD('บทที่ 4 : ฟังก์ชันค่าสัมบูรณ์', 'กราฟรูปตัว V (R<sub>f</sub> = [0, ∞))', 'info', `f(x) = |x ${sh === 0 ? '' : (sh > 0 ? '- ' + fmt(sh) : '+ ' + fmt(-sh))}|`, `จุดหักมุมอยู่ที่ (${fmt(sh)}, 0)`);
        } else if (state.u4Ex === 'exp') {
          for (let x = -5; x <= 5; x += 0.1) { const y = Math.pow(b, x) + sh; if (y >= -5.5 && y <= 6) pts.push(new THREE.Vector3(x, y, 0)); }
          contentGroup.add(tube(pts, C.blue), dashed(new THREE.Vector3(-5.5, sh, 0), new THREE.Vector3(5.5, sh, 0), C.red), dot(new THREE.Vector3(0, 1 + sh, 0.08), C.green, 0.18));
          if (state.revealedThisTurn) addPin(`(0, ${fmt(1 + sh)})`, new THREE.Vector3(1.15, 1 + sh + 0.35, 0.15), 'emerald');
          setHUD('บทที่ 4 : เอกซ์โพเนนเชียล', b > 1 ? 'ฟังก์ชันเพิ่ม (a > 1)' : 'ฟังก์ชันลด (0 < a < 1)', 'info', `f(x) = ${fmt(b)}^x ${sh === 0 ? '' : (sh > 0 ? '+ ' + fmt(sh) : '- ' + fmt(-sh))}`, `มีเส้นกำกับแนวนอน y = ${fmt(sh)}`);
        } else if (state.u4Ex === 'log') {
          for (let x = 0.06; x <= 5.5; x += 0.08) { const y = Math.log(x) / Math.log(b) + sh; if (y >= -5.5 && y <= 6) pts.push(new THREE.Vector3(x, y, 0)); }
          contentGroup.add(tube(pts, C.blue), dot(new THREE.Vector3(1, sh, 0.08), C.green, 0.18));
          if (state.revealedThisTurn) addPin(`(1, ${fmt(sh)})`, new THREE.Vector3(1.75, sh + 0.4, 0.15), 'emerald');
          setHUD('บทที่ 4 : ลอการิทึม', 'D<sub>f</sub> = (0, ∞) อยู่ฝั่งขวาแกน Y', 'info', `f(x) = \\log_{${fmt(b)}} x ${sh === 0 ? '' : (sh > 0 ? '+ ' + fmt(sh) : '- ' + fmt(-sh))}`, 'เป็นฟังก์ชันผกผันของเอกซ์โพเนนเชียล');
        } else {
          for (let k = -4; k <= 3; k++) {
            const y = k + sh;
            contentGroup.add(tube([new THREE.Vector3(k, y, 0), new THREE.Vector3(k + 0.96, y, 0)], C.blue));
            contentGroup.add(dot(new THREE.Vector3(k, y, 0.05), C.green, 0.13));
            const hRing = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.14, 18), new THREE.MeshBasicMaterial({ color: C.red, side: THREE.DoubleSide }));
            hRing.position.set(k + 1, y, 0.05); contentGroup.add(hRing);
          }
          setHUD('บทที่ 4 : ฟังก์ชันขั้นบันได', 'ปัดเศษลง (⌊x⌋)', 'info', `f(x) = \\lfloor x \\rfloor ${sh === 0 ? '' : (sh > 0 ? '+ ' + fmt(sh) : '- ' + fmt(-sh))}`, 'จุดทึบคือรวมปลายซ้าย จุดโปร่งคือไม่รวมปลายขวา');
        }
      } else if (state.unit === 5) {
        buildGrid(6);
        addPin('X', new THREE.Vector3(6.9, 0, 0));
        addPin('Y', new THREE.Vector3(0, 6.9, 0));

        // Translucent 3D Mirror Plane along y = x
        const mirrorGeo = new THREE.PlaneGeometry(15.5, 4.2);
        const mirrorMat = new THREE.MeshBasicMaterial({ color: C.amber, transparent: true, opacity: 0.11, side: THREE.DoubleSide });
        const mirror = new THREE.Mesh(mirrorGeo, mirrorMat);
        mirror.rotation.x = Math.PI / 2;
        mirror.rotation.y = Math.PI / 4;
        contentGroup.add(mirror);

        contentGroup.add(dashed(new THREE.Vector3(-5.5, -5.5, 0), new THREE.Vector3(5.5, 5.5, 0), C.amber));
        addPin('กระจกสมมาตร y = x', new THREE.Vector3(4.5, 5.0, 0.15), 'amber');

        const basePts = [];
        let eq = '', is1to1 = true;
        if (state.u5Ex === 'cubic') {
          for (let x = -2.2; x <= 2.2; x += 0.08) basePts.push(new THREE.Vector3(x, 0.45 * x * x * x, 0));
          eq = 'f(x) = 0.45x^3';
        } else if (state.u5Ex === 'quad_ok') {
          for (let x = 0; x <= 3.1; x += 0.08) basePts.push(new THREE.Vector3(x, 0.5 * x * x, 0));
          eq = 'f(x) = 0.5x^2 \\text{ (} x \\ge 0 \\text{)}';
        } else if (state.u5Ex === 'quad_bad') {
          for (let x = -3.1; x <= 3.1; x += 0.08) basePts.push(new THREE.Vector3(x, 0.5 * x * x, 0));
          eq = 'f(x) = 0.5x^2 \\text{ (ทุก } x \\in \\mathbb{R} \\text{)}'; is1to1 = false;
        } else {
          for (let x = -3.5; x <= 2.4; x += 0.08) basePts.push(new THREE.Vector3(x, Math.pow(2, x), 0));
          eq = 'f(x) = 2^x \\leftrightarrow f^{-1}(x) = \\log_2 x';
        }
        contentGroup.add(tube(basePts, C.blue));
        const ax = new THREE.Vector3(1, 1, 0).normalize();
        const folded = basePts.map(p => p.clone().applyAxisAngle(ax, (state.u5Fold * Math.PI) / 180));
        contentGroup.add(tube(folded, is1to1 ? C.green : C.red));
        const endP = folded[folded.length - 1];
        if (state.revealedThisTurn) addPin(is1to1 ? 'f<sup>-1</sup>(x)' : 'ไม่เป็นฟังก์ชัน', new THREE.Vector3(endP.x + 0.45, endP.y - 0.45, endP.z + 0.15), is1to1 ? 'emerald' : 'rose');

        if (state.u5HLine) {
          contentGroup.add(tube([new THREE.Vector3(-5.5, state.u5Y, 0.02), new THREE.Vector3(5.5, state.u5Y, 0.02)], C.red, 0.035));
          addPin(`เส้นแนวนอน y = ${fmt(state.u5Y)}`, new THREE.Vector3(-4.2, state.u5Y + 0.38, 0.1), 'rose');
        }
        setHUD('บทที่ 5 : ฟังก์ชันผกผัน (f<sup>-1</sup>)', is1to1 ? 'เป็น 1-1 → มีฟังก์ชันผกผัน' : 'ไม่เป็น 1-1 → f<sup>-1</sup> ไม่เป็นฟังก์ชัน', is1to1 ? 'ok' : 'warn', eq, `มุมพับ 3 มิติ ${Math.round(state.u5Fold)}° (180° = สลับ (x,y) เป็น (y,x))`);
      } else {
        buildGrid(6);
        addPin('X', new THREE.Vector3(6.9, 0, 0));
        addPin('Y', new THREE.Vector3(0, 6.9, 0));

        // 3D Input & Intermediate Stage Planes
        const stagePlaneGeo = new THREE.PlaneGeometry(9, 7);
        const fStage = new THREE.Mesh(stagePlaneGeo, new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.06, side: THREE.DoubleSide }));
        fStage.position.z = 1.2;
        contentGroup.add(fStage);

        let fFn, gFn, gofStr;
        if (state.u6Ex === 'lin_quad') { fFn = x => x + 1; gFn = u => 0.5 * u * u; gofStr = '0.5(x+1)^2'; }
        else if (state.u6Ex === 'quad_lin') { fFn = x => 0.5 * x * x - 1; gFn = u => 2 * u + 1; gofStr = 'x^2 - 1'; }
        else { fFn = x => x + 2; gFn = u => u >= 0 ? Math.sqrt(u) : NaN; gofStr = '\\sqrt{x+2}'; }

        const gofPts = [];
        for (let x = -4.5; x <= 4.5; x += 0.1) { const y = gFn(fFn(x)); if (!Number.isNaN(y) && y >= -6 && y <= 6) gofPts.push(new THREE.Vector3(x, y, 0)); }
        if (gofPts.length > 1) contentGroup.add(tube(gofPts, C.green, 0.075));

        if (state.u6ShowFog) {
          const fogPts = [];
          for (let x = -4.5; x <= 4.5; x += 0.1) { const gx = gFn(x); const y = Number.isNaN(gx) ? NaN : fFn(gx); if (!Number.isNaN(y) && y >= -6 && y <= 6) fogPts.push(new THREE.Vector3(x, y, -0.35)); }
          if (fogPts.length > 1) contentGroup.add(tube(fogPts, C.violet, 0.06));
        }

        const x0 = state.u6X, uVal = fFn(x0), yVal = gFn(uVal);
        const p0 = new THREE.Vector3(x0, 0, 2.4), p1 = new THREE.Vector3(x0, Math.max(-5, Math.min(5, uVal)), 1.2);
        const p0Mesh = dot(p0, C.amber, 0.2);
        contentGroup.add(p0Mesh, dot(p1, C.blue, 0.18), tube([p0, p1], C.amber, 0.045));
        draggableMeshes.push(p0Mesh);
        addPin(`x = ${fmt(x0)}`, new THREE.Vector3(x0, 0.48, 2.4), 'amber');
        if (state.revealedThisTurn) addPin(`f(x) = ${fmt(uVal)}`, new THREE.Vector3(x0 + 1.05, p1.y, 1.2), 'primary');
        if (!Number.isNaN(yVal)) {
          const p2 = new THREE.Vector3(x0, Math.max(-5.5, Math.min(5.5, yVal)), 0);
          contentGroup.add(dot(p2, C.green, 0.2), tube([p1, p2], C.green, 0.05));
          if (state.revealedThisTurn) addPin(`g(f(x)) = ${fmt(yVal)}`, new THREE.Vector3(x0 + 1.25, p2.y + 0.45, 0.1), 'emerald');
        }
        setHUD('บทที่ 6 : ฟังก์ชันประกอบ (g∘f)', '(g∘f) ≠ (f∘g) โดยทั่วไป', 'ok', `(g \\circ f)(x) = ${gofStr}`, Number.isNaN(yVal) ? `ค่า f(x)=${fmt(uVal)} ไม่อยู่ในโดเมนของ g` : `ส่งค่า: ${fmt(x0)} → ${fmt(uVal)} → ${fmt(yVal)}`);
      }
    }

    // =========================================================
    // 5. 3-Step Teaching Guide & Bottom Dock Controls
    // =========================================================
    const GUIDES = {
      1: {
        steps: [
          'ชี้ให้ดู<strong>เงาบนแกน X</strong> (โดเมน) และ<strong>เงาบนแกน Y</strong> (เรนจ์)',
          'ลากจุดสีส้มบนกราฟวงกลมเพื่อพิสูจน์ว่า x 1 ค่าให้ค่า y ถึง 2 ค่า',
          'สลับตัวอย่างเป็นเส้นตรงและแบบ 5 จุดเพื่อเทียบความต่าง'
        ],
        q: '<strong>คำถามหน้าชั้น:</strong> กราฟวงกลมนี้เป็นความสัมพันธ์หรือไม่ และเหตุใดจึงไม่เป็นฟังก์ชัน?'
      },
      2: {
        steps: [
          'ลองทายคำตอบก่อนเปิดเฉลย แล้วลากเส้นแนวตั้ง x ตัดกราฟจากซ้ายไปขวา',
          'สรุปกฎ: ตัดไม่เกิน 1 จุด = ฟังก์ชัน, ตัด ≥ 2 จุด = ไม่เป็น',
          'สลับเป็น<b>แผนภาพลูกศร</b>เพื่อย้ำว่าสมาชิก A ห้ามแตก 2 เส้น'
        ],
        q: '<strong>คำถามหน้าชั้น:</strong> ถ้าจุด 1 และ 2 ชี้ไปที่ a ตัวเดียวกัน ยังเป็นฟังก์ชันอยู่ไหม?'
      },
      3: {
        steps: [
          'ปรับค่า <b>a</b> ให้เห็นพาราโบลาหงาย (a &gt; 0) และคว่ำ (a &lt; 0)',
          'เลื่อน <b>h, k</b> เพื่อย้ายจุดยอดและแกนสมมาตร',
          'สลับเป็นเส้นตรงเพื่อดูสามเหลี่ยมความชัน (m) และจุดตัดแกน Y'
        ],
        q: '<strong>คำถามหน้าชั้น:</strong> ถ้าเปลี่ยนค่า a จาก +0.5 เป็น -0.5 กราฟจะเปลี่ยนอย่างไร?'
      },
      4: {
        steps: [
          'เริ่มจากค่าสัมบูรณ์รูปตัว V เพื่อดูจุดหักมุมและเรนจ์ [0, ∞)',
          'เทียบ <b>aˣ</b> ฐาน a=2 (เพิ่ม) กับ a=0.5 (ลด) และเส้นกำกับแนวนอน',
          'ชี้จุดทึบ-จุดโปร่งในฟังก์ชันขั้นบันไดเพื่อกันสับสนตอนสอบ'
        ],
        q: '<strong>คำถามหน้าชั้น:</strong> ทำไมกราฟ y = 2ˣ ถึงไม่เคยตัดแกน X (y = 0) เลย?'
      },
      5: {
        steps: [
          'เปิดเส้นแนวนอนตรวจ 1-1 ก่อนกดเล่นแอนิเมชันพลิกกราฟ 180°',
          'สังเกตกระจกสมมาตร <b>y = x</b> ที่สลับพิกัด (x, y) ↔ (y, x)',
          'เทียบพาราโบลาจำกัดโดเมน (x ≥ 0) กับแบบเต็มรูป'
        ],
        q: '<strong>คำถามหน้าชั้น:</strong> เมื่อพลิกกราฟพาราโบลาเต็มรูปข้ามเส้น y=x แล้ว จะยังเป็นฟังก์ชันไหม?'
      },
      6: {
        steps: [
          'ลากจุดสีส้ม (x) เพื่อตามเส้นทางส่งค่า <b>x → f(x) → g(f(x))</b>',
          'สังเกตชั้นระนาบ 3 มิติที่ส่งผลลัพธ์จาก f ไปยัง g',
          'ติ๊กเปิดเส้นสีม่วง <b>(f∘g)(x)</b> เพื่อพิสูจน์ว่าสลับลำดับแล้วไม่เท่ากัน'
        ],
        q: '<strong>คำถามหน้าชั้น:</strong> ในสัญลักษณ์ (g∘f)(x) ฟังก์ชันตัวไหนทำงานก่อน?'
      }
    };

    const prompts = {
      1: 'จุดซ้ายสุดและขวาสุดอยู่ที่ไหน ลองทายโดเมนกับเรนจ์',
      2: 'มีตัวเข้าค่าไหนที่จับคู่กับผลลัพธ์ได้มากกว่าหนึ่งค่าหรือเปล่า',
      3: 'ลองปรับค่าหนึ่งตัวแล้วทายว่ากราฟจะเปลี่ยนอย่างไร',
      4: 'จุดใดใช้เป็นจุดอ้างอิงเพื่อดูว่ากราฟเลื่อนเท่าไร',
      5: 'ถ้าสลับพิกัดทุกคู่ กราฟใหม่จะยังเป็นฟังก์ชันไหม',
      6: 'ผลจากเครื่องแรกเป็นข้อมูลเข้าของเครื่องไหน ลองคำนวณทีละขั้น'
    };

    function renderGuide() {
      if (!state.revealedThisTurn) {
        document.getElementById('guide-list').textContent = prompts[state.unit];
        document.getElementById('guide-q').textContent = 'ลองหาหลักฐานจากภาพก่อนเปิดเฉลย';
        return;
      }
      const g = GUIDES[state.unit];
      document.getElementById('guide-list').innerHTML = g.steps.map((s, i) => `<div class="step-item"><span class="step-num">${i + 1}</span><span>${s}</span></div>`).join('');
      document.getElementById('guide-q').innerHTML = g.q;
    }

    function renderDock() {
      const dock = document.getElementById('bottom-dock');
      dock.innerHTML = '';

      const mkGroup = (lbl) => {
        const g = document.createElement('div');
        g.className = 'dock-group';
        if (lbl) {
          const s = document.createElement('span');
          s.className = 'dock-label';
          s.textContent = lbl;
          g.appendChild(s);
        }
        dock.appendChild(g);
        return g;
      };

      const addEx = (g, items, cur, onSel) => {
        items.forEach(it => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ex-btn' + (cur === it.id ? ' active' : '');
          b.textContent = it.label;
          b.addEventListener('click', () => { state.revealedThisTurn = false; onSel(it.id); renderGuide(); renderDock(); rebuildScene(); });
          g.appendChild(b);
        });
      };

      const addSlider = (g, lbl, val, min, max, step, onIn, role = '') => {
        const w = document.createElement('div');
        w.className = 'slider-pill';
        const s1 = document.createElement('span'); s1.textContent = lbl;
        const inp = document.createElement('input');
        inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
        if (role) inp.dataset.role = role;
        const s2 = document.createElement('span'); s2.className = 'slider-val'; s2.textContent = fmt(val);
        inp.addEventListener('input', () => { const v = parseFloat(inp.value); s2.textContent = fmt(v); onIn(v); });
        w.append(s1, inp, s2);
        g.appendChild(w);
      };

      const addChk = (g, lbl, val, onChg) => {
        const l = document.createElement('label');
        l.className = 'chk-pill';
        const c = document.createElement('input');
        c.type = 'checkbox'; c.checked = val;
        c.addEventListener('change', () => onChg(c.checked));
        const s = document.createElement('span'); s.textContent = lbl;
        l.append(c, s);
        g.appendChild(l);
      };

      if (state.unit === 1) {
        const g1 = mkGroup('ตัวอย่าง');
        addEx(g1, [{ id: 'circle', label: 'วงกลม' }, { id: 'parabola', label: 'พาราโบลาตะแคง' }, { id: 'line', label: 'เส้นตรง' }, { id: 'discrete', label: '5 จุด' }], state.u1Ex, v => state.u1Ex = v);
        const g2 = mkGroup('ปรับค่า');
        if (state.u1Ex === 'circle') addSlider(g2, 'x =', state.u1X, -3, 3, 0.25, v => state.u1X = v, 'u1-x');
        addChk(g2, 'แสดงเงา Dᵣ / Rᵣ', state.u1ShowDR, v => { state.u1ShowDR = v; rebuildScene(); });
      } else if (state.unit === 2) {
        const g1 = mkGroup('รูปแบบ');
        addEx(g1, [{ id: 'graph', label: 'กราฟ (เส้นตั้ง)' }, { id: 'mapping', label: 'แผนภาพลูกศร' }], state.u2Mode, v => { state.u2Mode = v; setCam('iso'); });
        const g2 = mkGroup('เลือกโจทย์');
        if (state.u2Mode === 'graph') {
          addEx(g2, [{ id: 'cubic', label: 'กำลังสาม' }, { id: 'abs', label: '|x|-1' }, { id: 'circle', label: 'วงกลม' }, { id: 'side', label: 'ตะแคง' }], state.u2Graph, v => state.u2Graph = v);
          addSlider(g2, 'เส้น x =', state.u2X, -3.5, 3.5, 0.1, v => state.u2X = v, 'u2-x');
        } else {
          addEx(g2, [{ id: '1to1', label: '1-1' }, { id: 'many1', label: 'หลายต่อ 1' }, { id: 'notfunc', label: 'แตก 2 เส้น' }], state.u2Map, v => state.u2Map = v);
        }
      } else if (state.unit === 3) {
        const g1 = mkGroup('ประเภท');
        addEx(g1, [{ id: 'quad', label: 'กำลังสอง' }, { id: 'linear', label: 'เชิงเส้น' }], state.u3Ex, v => state.u3Ex = v);
        const g2 = mkGroup('ปรับพารามิเตอร์');
        if (state.u3Ex === 'quad') {
          addSlider(g2, 'a =', state.u3A, -2, 2, 0.25, v => state.u3A = v);
          addSlider(g2, 'h =', state.u3H, -3, 3, 0.5, v => state.u3H = v);
          addSlider(g2, 'k =', state.u3K, -3, 3, 0.5, v => state.u3K = v);
        } else {
          addSlider(g2, 'm =', state.u3M, -3, 3, 0.5, v => state.u3M = v);
          addSlider(g2, 'c =', state.u3C, -3, 3, 0.5, v => state.u3C = v);
        }
      } else if (state.unit === 4) {
        const g1 = mkGroup('ฟังก์ชัน');
        addEx(g1, [{ id: 'abs', label: '|x|' }, { id: 'exp', label: 'aˣ' }, { id: 'log', label: 'logₐx' }, { id: 'step', label: '⌊x⌋' }], state.u4Ex, v => state.u4Ex = v);
        const g2 = mkGroup('ปรับค่า');
        if (state.u4Ex === 'exp' || state.u4Ex === 'log') {
          addEx(g2, [{ id: '0.5', label: 'a=0.5' }, { id: '2', label: 'a=2' }, { id: '3', label: 'a=3' }], String(state.u4Base), v => state.u4Base = parseFloat(v));
        }
        addSlider(g2, 'เลื่อนกราฟ', state.u4Shift, -3, 3, 0.5, v => state.u4Shift = v);
      } else if (state.unit === 5) {
        const g1 = mkGroup('ตัวอย่าง');
        addEx(g1, [{ id: 'cubic', label: '0.45x³' }, { id: 'quad_ok', label: '0.5x² (x≥0)' }, { id: 'quad_bad', label: '0.5x² (ทุก x)' }, { id: 'exp', label: '2ˣ ↔ log₂x' }], state.u5Ex, v => { state.u5Ex = v; state.u5Fold = 0; state.u5Play = false; });
        const g2 = mkGroup('พับ 3 มิติ');
        const playBtn = document.createElement('button');
        playBtn.type = 'button'; playBtn.className = 'play-btn';
        playBtn.textContent = state.u5Play ? '⏸ หยุด' : '▶ พลิก 180°';
        playBtn.addEventListener('click', () => { if (!state.u5Play && state.u5Fold >= 179) state.u5Fold = 0; state.u5Play = !state.u5Play; renderDock(); });
        g2.appendChild(playBtn);
        addSlider(g2, 'มุม °', state.u5Fold, 0, 180, 2, v => { state.u5Fold = v; state.u5Play = false; rebuildScene(); }, 'u5-fold');
        addChk(g2, 'เส้นแนวนอน', state.u5HLine, v => { state.u5HLine = v; rebuildScene(); });
      } else {
        const g1 = mkGroup('คู่ฟังก์ชัน');
        addEx(g1, [{ id: 'lin_quad', label: 'x+1 และ 0.5x²' }, { id: 'quad_lin', label: '0.5x²-1 และ 2x+1' }, { id: 'sqrt_lin', label: 'x+2 และ √x' }], state.u6Ex, v => state.u6Ex = v);
        const g2 = mkGroup('ส่งค่า');
        addSlider(g2, 'x =', state.u6X, -3, 3, 0.25, v => state.u6X = v, 'u6-x');
        addChk(g2, 'เทียบ (f∘g)(x)', state.u6ShowFog, v => { state.u6ShowFog = v; rebuildScene(); });
      }
    }

    // =========================================================
    // 6. Top Button & Resize Events
    // =========================================================
    document.querySelectorAll('.unit-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.unit = parseInt(btn.dataset.unit, 10);
        state.u5Play = false;
        state.revealedThisTurn = false;
        document.querySelectorAll('.unit-pill').forEach(b => b.classList.toggle('active', b === btn));
        setCam('iso');
        renderGuide();
        renderDock();
        rebuildScene();
      });
    });

    document.querySelectorAll('.cam-pill[data-cam]').forEach(b => b.addEventListener('click', () => setCam(b.dataset.cam)));

    function toggleAnswer() {
      state.revealedThisTurn = !state.revealedThisTurn;
      renderGuide();
      rebuildScene();
    }

    document.getElementById('btn-quiz-mode').addEventListener('click', toggleAnswer);
    document.getElementById('btn-reveal').addEventListener('click', toggleAnswer);

    document.getElementById('btn-pen').addEventListener('click', e => {
      state.penActive = !state.penActive;
      e.currentTarget.classList.toggle('active', state.penActive);
      drawCanvas.classList.toggle('drawing', state.penActive);
      document.getElementById('pen-bar').classList.toggle('show', state.penActive);
    });

    document.querySelectorAll('.ink-dot').forEach(d => {
      d.addEventListener('click', () => {
        state.penColor = d.dataset.ink;
        document.querySelectorAll('.ink-dot').forEach(x => x.classList.toggle('active', x === d));
      });
    });
    document.getElementById('btn-clear-ink').addEventListener('click', () => {
      drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    });

    const toggleGuide = (open) => {
      state.guideOpen = open;
      document.getElementById('guide-card').classList.toggle('hidden', !open);
      document.getElementById('btn-guide').classList.toggle('primary-active', open);
    };
    document.getElementById('btn-guide').addEventListener('click', () => toggleGuide(!state.guideOpen));
    document.getElementById('btn-close-guide').addEventListener('click', () => toggleGuide(false));

    document.getElementById('btn-theme').addEventListener('click', e => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', state.theme);
      e.currentTarget.textContent = state.theme === 'light' ? '🌙 มืด' : '☀️ สว่าง';
      rebuildScene();
    });

    function onResize() {
      const w = stageEl.clientWidth || 800, h = stageEl.clientHeight || 500;
      camera.aspect = w / h;
      camera.zoom = Math.min(1, camera.aspect / 1.02);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      drawCanvas.width = w;
      drawCanvas.height = h;
    }
    window.addEventListener('resize', onResize);
    new ResizeObserver(onResize).observe(stageEl);

    function loop() {
      requestAnimationFrame(loop);
      if (state.unit === 5 && state.u5Play) {
        state.u5Fold += 1.6;
        if (state.u5Fold >= 180) { state.u5Fold = 180; state.u5Play = false; renderDock(); }
        else { syncSlider('u5-fold', state.u5Fold); }
        rebuildScene();
      }
      cam.theta += (cam.gTheta - cam.theta) * 0.14;
      cam.phi += (cam.gPhi - cam.phi) * 0.14;
      cam.radius += (cam.gRadius - cam.radius) * 0.14;
      const s = Math.sin(cam.phi);
      camera.position.set(cam.radius * s * Math.sin(cam.theta), cam.radius * Math.cos(cam.phi), cam.radius * s * Math.cos(cam.theta));
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      updatePins();
    }

    if (matchMedia('(max-width: 820px)').matches) toggleGuide(false);
    onResize();
    setCam('iso');
    renderGuide();
    renderDock();
    rebuildScene();
    loop();
window.KruSceneReady = true;
