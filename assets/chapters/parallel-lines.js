(function () {
  'use strict';

  /* =====================================================================
     1. STATE & CONSTANTS
  ===================================================================== */
  const FONT_SCALES = [1, 1.16, 1.32];
  const FONT_LABELS = ['A+', 'A++', 'A+++'];

  const state = {
    tab: '3.1',          // '3.1' | '3.2' | '3.3' | '3.4'
    step: 'explore',     // 'explore' | 'quiz' | 'proof'
    theme: 'light',      // 'light' | 'dark'
    fontScaleIdx: 0,
    cameraMode: '3d',    // '3d' | 'top'
    cameraLocked: false,
    panelCollapsed: false,

    // Pen annotation
    penActive: false,
    penColor: '#2563EB',

    // Tab 3.1: Co-interior angles
    t31TransDeg: 65,     // 35..145
    t31TiltDeg: 0,       // -20..20 (0 = parallel)
    t31Side: 'right',    // 'right' | 'left'

    // Tab 3.2: Alternate interior angles (Z)
    t32TransDeg: 62,     // 35..145
    t32Pair: 'z1',       // 'z1' (normal Z) | 'z2' (reverse Z)
    t32ShowZ: true,
    t32Anim: 0,          // 0..1
    t32Playing: false,

    // Tab 3.3: Corresponding angles (F)
    t33TransDeg: 60,     // 35..145
    t33Pair: 'f1',       // 'f1' (top-right) | 'f2' (top-left) | 'f3' (bottom-right) | 'f4' (bottom-left)
    t33ShowF: true,
    t33Anim: 0,          // 0..1
    t33Playing: false,

    // Tab 3.4: Triangle 180 deg
    triA: { x: 0.4, y: 2.2 },
    triB: { x: -3.2, y: -1.8 },
    triC: { x: 3.1, y: -1.8 },
    t34ShowAux: true,
    t34Anim: 0,          // 0..1
    t34Playing: false,

    // Quiz (Step 2)
    quizRevealed: false,
    quizTarget: 'angle2',
    quizFeedback: '',

    // Proof (Step 3)
    proofStep: 0
  };

  // Load saved preferences safely
  try {
    const savedTheme = localStorage.getItem('kru-do-math:theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      state.theme = savedTheme;
    }
    const savedFont = parseInt(localStorage.getItem('krudomath_parallel_font') || '0', 10);
    if (!isNaN(savedFont) && savedFont >= 0 && savedFont < FONT_SCALES.length) {
      state.fontScaleIdx = savedFont;
    }
  } catch (err) {
    // Storage unavailable in sandboxed iframe
  }

  /* =====================================================================
     2. UTILITY HELPERS
  ===================================================================== */
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function toWorld(x, y2d, elev) {
    return new THREE.Vector3(x, elev || 0, -y2d);
  }

  function lineIntersect2D(p1, d1, p2, d2) {
    const det = d1.x * d2.y - d1.y * d2.x;
    if (Math.abs(det) < 1e-6) return null;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const t = (dx * d2.y - dy * d2.x) / det;
    return { x: p1.x + t * d1.x, y: p1.y + t * d1.y };
  }

  function normAngle(a) {
    let r = a % (Math.PI * 2);
    if (r < 0) r += Math.PI * 2;
    return r;
  }

  function ccwSweep(startA, endA) {
    return normAngle(endA - startA);
  }

  function roundAnglesSumTo(values, targetSum) {
    const floors = values.map(v => Math.floor(v));
    let rem = targetSum - floors.reduce((a, b) => a + b, 0);
    const fracs = values.map((v, i) => ({ i, f: v - floors[i] }));
    fracs.sort((a, b) => b.f - a.f);
    for (let k = 0; k < rem && k < fracs.length; k++) {
      floors[fracs[k].i] += 1;
    }
    return floors;
  }

  function texToReadable(tex) {
    return String(tex)
      .replace(/\\overleftrightarrow\{([^}]+)\}/g, '$1')
      .replace(/\\overline\{([^}]+)\}/g, '$1')
      .replace(/\\hat\{([^}]+)\}/g, '$1̂')
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\\triangle\s*/g, '△')
      .replace(/\\parallel/g, '∥')
      .replace(/\\nparallel/g, '∦')
      .replace(/\\perp/g, '⊥')
      .replace(/\\angle/g, '∠')
      .replace(/\\iff/g, '⇔')
      .replace(/\\implies/g, '⇒')
      .replace(/\\neq/g, '≠')
      .replace(/\^\\circ/g, '°')
      .replace(/\\quad/g, '  ')
      .replace(/\\;/g, ' ')
      .replace(/\\%/g, '%')
      .replace(/[{}]/g, '')
      .trim();
  }

  function renderLatex(el, tex, displayMode) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, {
          throwOnError: false,
          displayMode: !!displayMode
        });
        return;
      } catch (e) {
        // Fallback to readable Unicode math
      }
    }
    el.textContent = texToReadable(tex);
  }

  function latexHtml(tex) {
    if (window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(tex, { throwOnError: false, displayMode: false });
      } catch (e) {
        return texToReadable(tex);
      }
    }
    return '<strong>' + texToReadable(tex) + '</strong>';
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 2300);
  }

  /* =====================================================================
     3. THREE.JS SCENE SETUP & CUSTOM SMOOTH CAMERA
  ===================================================================== */
  const canvas = document.getElementById('webglCanvas');
  const labelsLayer = document.getElementById('labelsLayer');

  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.78);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
  dirLight.position.set(6, 14, 8);
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.25);
  rimLight.position.set(-8, 6, -8);
  scene.add(rimLight);

  // Board & Grid
  let boardMesh = null;
  let gridHelper = null;

  function buildStageBoard() {
    if (boardMesh) scene.remove(boardMesh);
    if (gridHelper) scene.remove(gridHelper);

    const isDark = state.theme === 'dark';
    scene.background = new THREE.Color(isDark ? 0x0F172A : 0xF8FAFC);

    const boardGeo = new THREE.BoxGeometry(14.6, 0.12, 9.6);
    const boardMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x1E293B : 0xFFFFFF,
      roughness: 0.72,
      metalness: 0.05
    });
    boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.position.set(0, -0.09, 0);
    scene.add(boardMesh);

    gridHelper = new THREE.GridHelper(
      14,
      14,
      isDark ? 0x334155 : 0xCBD5E1,
      isDark ? 0x1E293B : 0xE2E8F0
    );
    gridHelper.position.set(0, -0.025, 0);
    scene.add(gridHelper);
  }

  // Dynamic geometry root group
  const dynamicGroup = new THREE.Group();
  scene.add(dynamicGroup);

  // Draggable handle registry
  let dragHandles = []; // [{ mesh, id, onDrag(x, y2d) }]

  // Camera spherical orbit state
  function getIdealTargetX() {
    return (!state.panelCollapsed && window.innerWidth > 820) ? 1.55 : 0;
  }

  const camCtrl = {
    theta: 0.18,
    phi: 0.68,
    radius: 15.2,
    target: new THREE.Vector3(getIdealTargetX(), 0, 0.2),
    goalTheta: 0.18,
    goalPhi: 0.68,
    goalRadius: 15.2,
    goalTarget: new THREE.Vector3(getIdealTargetX(), 0, 0.2)
  };

  function setCameraPreset(mode) {
    state.cameraMode = mode;
    const tx = getIdealTargetX();
    if (mode === 'top') {
      camCtrl.goalTheta = 0;
      camCtrl.goalPhi = 0.001;
      camCtrl.goalRadius = 14.6;
      camCtrl.goalTarget.set(tx, 0, 0.2);
    } else {
      camCtrl.goalTheta = 0.18;
      camCtrl.goalPhi = 0.68;
      camCtrl.goalRadius = 15.2;
      camCtrl.goalTarget.set(tx, 0, 0.2);
    }
    updateCameraButtons();
  }

  function updateCameraFromSpherical() {
    camCtrl.theta = lerp(camCtrl.theta, camCtrl.goalTheta, 0.14);
    camCtrl.phi = lerp(camCtrl.phi, camCtrl.goalPhi, 0.14);
    camCtrl.radius = lerp(camCtrl.radius, camCtrl.goalRadius, 0.14);
    camCtrl.target.lerp(camCtrl.goalTarget, 0.14);

    const sinPhi = Math.sin(camCtrl.phi);
    const cosPhi = Math.cos(camCtrl.phi);
    const x = camCtrl.target.x + camCtrl.radius * sinPhi * Math.sin(camCtrl.theta);
    const y = camCtrl.target.y + camCtrl.radius * cosPhi;
    const z = camCtrl.target.z + camCtrl.radius * sinPhi * Math.cos(camCtrl.theta);

    camera.position.set(x, y, z);
    camera.lookAt(camCtrl.target);
  }

  /* =====================================================================
     4. 3D GEOMETRY BUILDER PRIMITIVES
  ===================================================================== */
  function clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  }

  function addTubeLine(parent, p1, p2, radius, colorHex, elev) {
    const v1 = toWorld(p1.x, p1.y, elev || 0.04);
    const v2 = toWorld(p2.x, p2.y, elev || 0.04);
    const dist = v1.distanceTo(v2);
    if (dist < 1e-4) return null;

    const geo = new THREE.CylinderGeometry(radius, radius, dist, 16);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.35,
      metalness: 0.1
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      v2.clone().sub(v1).normalize()
    );
    parent.add(mesh);
    return mesh;
  }

  function addDashedLine(parent, p1, p2, colorHex, elev) {
    const v1 = toWorld(p1.x, p1.y, elev || 0.04);
    const v2 = toWorld(p2.x, p2.y, elev || 0.04);
    const geo = new THREE.BufferGeometry().setFromPoints([v1, v2]);
    const mat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: 0.28,
      gapSize: 0.18
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    parent.add(line);
    return line;
  }

  function addArrowHead(parent, pos, dir2D, colorHex, size, elev) {
    const len = Math.hypot(dir2D.x, dir2D.y) || 1;
    const ux = dir2D.x / len;
    const uy = dir2D.y / len;
    const geo = new THREE.ConeGeometry(size * 0.48, size * 1.15, 14);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3 });
    const cone = new THREE.Mesh(geo, mat);
    cone.position.copy(toWorld(pos.x, pos.y, elev || 0.04));
    const dir3 = new THREE.Vector3(ux, 0, -uy).normalize();
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir3);
    parent.add(cone);
    return cone;
  }

  function addParallelChevrons(parent, pos, dir2D, colorHex, elev) {
    const len = Math.hypot(dir2D.x, dir2D.y) || 1;
    const ux = dir2D.x / len;
    const uy = dir2D.y / len;
    const offsets = [-0.15, 0.15];
    offsets.forEach(off => {
      const cx = pos.x + ux * off;
      const cy = pos.y + uy * off;
      addArrowHead(parent, { x: cx, y: cy }, { x: ux, y: uy }, colorHex, 0.24, elev || 0.06);
    });
  }

  function createSectorMesh(radius, startAngle2D, sweepAngle2D, colorHex, opacity, thickness) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    const segs = Math.max(12, Math.ceil(Math.abs(sweepAngle2D) / (4 * DEG)));
    for (let i = 0; i <= segs; i++) {
      const a = startAngle2D + (sweepAngle2D * i) / segs;
      shape.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    }
    shape.lineTo(0, 0);

    const extrudeSettings = {
      depth: thickness || 0.05,
      bevelEnabled: false
    };
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    // Rotate XY shape to XZ plane so (x, y_2d) -> (x, 0, -y_2d)
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity !== undefined ? opacity : 0.42,
      roughness: 0.22,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);

    // Crisp arc rim on top of sector
    const rimPts = [];
    for (let i = 0; i <= segs; i++) {
      const a = startAngle2D + (sweepAngle2D * i) / segs;
      rimPts.push(new THREE.Vector3(Math.cos(a) * radius, (thickness || 0.05) + 0.01, -Math.sin(a) * radius));
    }
    const rimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
    const rimMat = new THREE.LineBasicMaterial({ color: colorHex });
    const rimLine = new THREE.Line(rimGeo, rimMat);
    mesh.add(rimLine);

    return mesh;
  }

  function addPointDot(parent, p, radius, colorHex, elev) {
    const geo = new THREE.SphereGeometry(radius, 18, 18);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3 });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(toWorld(p.x, p.y, elev || 0.06));
    parent.add(m);
    return m;
  }

  function addDraggableHandle(parent, id, p, colorHex, onDrag) {
    const outerGeo = new THREE.SphereGeometry(0.24, 22, 22);
    const outerMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.25,
      metalness: 0.1,
      emissive: colorHex,
      emissiveIntensity: 0.22
    });
    const sphere = new THREE.Mesh(outerGeo, outerMat);
    sphere.position.copy(toWorld(p.x, p.y, 0.12));

    // Subtle ring halo
    const ringGeo = new THREE.RingGeometry(0.29, 0.37, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = -0.07;
    sphere.add(ring);

    parent.add(sphere);
    dragHandles.push({ mesh: sphere, id: id, onDrag: onDrag });
    return sphere;
  }

  /* =====================================================================
     5. PROJECTED 3D HTML LABELS ENGINE
  ===================================================================== */
  let labelSpecs = []; // [{ key, pos: THREE.Vector3, latex, cls }]
  const labelDomMap = new Map();

  function clearLabels() {
    labelSpecs = [];
  }

  function pushLabel(key, pos3D, latex, cls) {
    labelSpecs.push({ key: key, pos: pos3D, latex: latex, cls: cls || 'label-point' });
  }

  function syncLabelDom() {
    const activeKeys = new Set(labelSpecs.map(s => s.key));
    for (const [k, entry] of labelDomMap.entries()) {
      if (!activeKeys.has(k)) {
        entry.el.remove();
        labelDomMap.delete(k);
      }
    }

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;

    for (const spec of labelSpecs) {
      let entry = labelDomMap.get(spec.key);
      if (!entry) {
        const el = document.createElement('div');
        el.className = 'label-3d ' + spec.cls;
        labelsLayer.appendChild(el);
        entry = { el: el, latex: '', cls: spec.cls };
        labelDomMap.set(spec.key, entry);
      }
      if (entry.cls !== spec.cls) {
        entry.el.className = 'label-3d ' + spec.cls;
        entry.cls = spec.cls;
      }
      if (entry.latex !== spec.latex) {
        renderLatex(entry.el, spec.latex, false);
        entry.latex = spec.latex;
      }

      const proj = spec.pos.clone().project(camera);
      if (proj.z > 1 || proj.z < -1) {
        entry.el.style.opacity = '0';
      } else {
        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;
        entry.el.style.opacity = '1';
        entry.el.style.transform = 'translate(-50%, -50%) translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
      }
    }
  }

  /* =====================================================================
     6. SCENE BUILDERS FOR ALL 4 IPST SUBTOPICS
  ===================================================================== */
  function getLineColors() {
    const isDark = state.theme === 'dark';
    return {
      mainLine: isDark ? 0xCBD5E1 : 0x1E293B,
      transLine: isDark ? 0x60A5FA : 0x2563EB,
      blue: 0x2563EB,
      orange: 0xEA580C,
      emerald: 0x059669,
      gold: 0xF59E0B,
      red: 0xDC2626,
      triFill: isDark ? 0x334155 : 0xE2E8F0
    };
  }

  function computeParallelIntersections(transDeg, tiltDeg) {
    const yTop = 1.75;
    const yBot = -1.75;
    const tiltRad = tiltDeg * DEG;
    const transRad = transDeg * DEG;

    const dTop = { x: Math.cos(tiltRad), y: Math.sin(tiltRad) };
    const dBot = { x: 1, y: 0 };
    const dTrans = { x: Math.cos(transRad), y: Math.sin(transRad) };

    const P = lineIntersect2D({ x: 0, y: yTop }, dTop, { x: 0, y: 0 }, dTrans) || { x: 0, y: yTop };
    const Q = lineIntersect2D({ x: 0, y: yBot }, dBot, { x: 0, y: 0 }, dTrans) || { x: 0, y: yBot };

    return { yTop, yBot, tiltRad, transRad, dTop, dBot, dTrans, P, Q };
  }

  // ---------- TAB 3.1: CO-INTERIOR ANGLES ----------
  function buildTab31() {
    const C = getLineColors();
    const isParallel = Math.abs(state.t31TiltDeg) < 0.05;
    const g = computeParallelIntersections(state.t31TransDeg, state.t31TiltDeg);

    const lenH = 4.6;
    const A = { x: -lenH * g.dTop.x, y: g.yTop - lenH * g.dTop.y };
    const B = { x: lenH * g.dTop.x, y: g.yTop + lenH * g.dTop.y };
    const Cpt = { x: -lenH, y: g.yBot };
    const Dpt = { x: lenH, y: g.yBot };

    const lenT = 3.8;
    const E = { x: lenT * g.dTrans.x, y: lenT * g.dTrans.y };
    const F = { x: -lenT * g.dTrans.x, y: -lenT * g.dTrans.y };

    // Draw lines
    const topColor = isParallel ? C.mainLine : C.red;
    addTubeLine(dynamicGroup, A, B, 0.055, topColor, 0.05);
    addTubeLine(dynamicGroup, Cpt, Dpt, 0.055, C.mainLine, 0.05);
    addTubeLine(dynamicGroup, F, E, 0.05, C.transLine, 0.07);

    // End arrowheads
    addArrowHead(dynamicGroup, A, { x: -g.dTop.x, y: -g.dTop.y }, topColor, 0.26, 0.05);
    addArrowHead(dynamicGroup, B, g.dTop, topColor, 0.26, 0.05);
    addArrowHead(dynamicGroup, Cpt, { x: -1, y: 0 }, C.mainLine, 0.26, 0.05);
    addArrowHead(dynamicGroup, Dpt, { x: 1, y: 0 }, C.mainLine, 0.26, 0.05);
    addArrowHead(dynamicGroup, E, g.dTrans, C.transLine, 0.26, 0.07);
    addArrowHead(dynamicGroup, F, { x: -g.dTrans.x, y: -g.dTrans.y }, C.transLine, 0.26, 0.07);

    // Parallel chevrons only when parallel
    if (isParallel) {
      addParallelChevrons(dynamicGroup, { x: -3.2, y: g.yTop }, g.dTop, C.emerald, 0.06);
      addParallelChevrons(dynamicGroup, { x: -3.2, y: g.yBot }, g.dBot, C.emerald, 0.06);
    }

    // Intersection dots
    addPointDot(dynamicGroup, g.P, 0.10, C.mainLine, 0.08);
    addPointDot(dynamicGroup, g.Q, 0.10, C.mainLine, 0.08);

    // Co-interior angles
    // At P: ray PQ points along (-dTrans.x, -dTrans.y), angle = transRad + PI
    // Ray PB points along dTop (angle = tiltRad), Ray PA points along -dTop (angle = tiltRad + PI)
    // At Q: ray QP points along dTrans (angle = transRad)
    // Ray QD points along (1, 0) (angle = 0), Ray QC points along (-1, 0) (angle = PI)
    let s1Start, s1Sweep, s2Start, s2Sweep;
    if (state.t31Side === 'right') {
      s1Start = normAngle(g.transRad + Math.PI);
      s1Sweep = ccwSweep(s1Start, normAngle(g.tiltRad));
      s2Start = 0;
      s2Sweep = ccwSweep(0, normAngle(g.transRad));
    } else {
      s1Start = normAngle(g.tiltRad + Math.PI);
      s1Sweep = ccwSweep(s1Start, normAngle(g.transRad + Math.PI));
      s2Start = normAngle(g.transRad);
      s2Sweep = ccwSweep(s2Start, Math.PI);
    }

    const deg1 = Math.round(s1Sweep * RAD);
    const deg2 = Math.round(s2Sweep * RAD);
    const sumDeg = deg1 + deg2;

    const sec1 = createSectorMesh(1.18, s1Start, s1Sweep, C.blue, 0.42, 0.07);
    sec1.position.copy(toWorld(g.P.x, g.P.y, 0.04));
    dynamicGroup.add(sec1);

    const sec2 = createSectorMesh(1.18, s2Start, s2Sweep, C.orange, 0.42, 0.07);
    sec2.position.copy(toWorld(g.Q.x, g.Q.y, 0.04));
    dynamicGroup.add(sec2);

    // Draggable Handles
    const handleEPos = { x: 3.1 * g.dTrans.x, y: 3.1 * g.dTrans.y };
    addDraggableHandle(dynamicGroup, 'trans31', handleEPos, C.transLine, (x, y) => {
      let ang = Math.atan2(y, x) * RAD;
      if (ang < 0) ang += 180;
      state.t31TransDeg = Math.round(clamp(ang, 35, 145));
      refreshAll(false);
    });

    const handleTiltPos = { x: 3.3 * g.dTop.x, y: g.yTop + 3.3 * g.dTop.y };
    addDraggableHandle(dynamicGroup, 'tilt31', handleTiltPos, isParallel ? C.emerald : C.red, (x, y) => {
      const dy = y - g.yTop;
      let tilt = Math.atan2(dy, Math.max(1.5, x)) * RAD;
      tilt = Math.round(clamp(tilt, -20, 20));
      if (Math.abs(tilt) <= 1) tilt = 0;
      state.t31TiltDeg = tilt;
      refreshAll(false);
    });

    // 3D Labels
    pushLabel('ptA', toWorld(A.x, A.y + 0.42, 0.16), 'A', 'label-point');
    pushLabel('ptB', toWorld(B.x, B.y + 0.42, 0.16), 'B', 'label-point');
    pushLabel('ptC', toWorld(Cpt.x, Cpt.y - 0.45, 0.16), 'C', 'label-point');
    pushLabel('ptD', toWorld(Dpt.x, Dpt.y - 0.45, 0.16), 'D', 'label-point');
    pushLabel('ptE', toWorld(E.x + 0.3, E.y + 0.25, 0.16), 'E', 'label-point');
    pushLabel('ptF', toWorld(F.x - 0.3, F.y - 0.25, 0.16), 'F', 'label-point');

    const mid1 = s1Start + s1Sweep * 0.5;
    const mid2 = s2Start + s2Sweep * 0.5;
    const isQuiz = state.step === 'quiz' && !state.quizRevealed;

    pushLabel(
      'ang1',
      toWorld(g.P.x + Math.cos(mid1) * 1.55, g.P.y + Math.sin(mid1) * 1.55, 0.22),
      '\\hat{1} = ' + deg1 + '^\\circ',
      'label-angle-blue'
    );
    pushLabel(
      'ang2',
      toWorld(g.Q.x + Math.cos(mid2) * 1.55, g.Q.y + Math.sin(mid2) * 1.55, 0.22),
      isQuiz ? '\\hat{2} = ?' : '\\hat{2} = ' + deg2 + '^\\circ',
      isQuiz ? 'label-angle-quiz' : 'label-angle-orange'
    );

    // HUD Update
    document.getElementById('hudTitle').textContent = '3.1 เส้นขนานและมุมภายในบนข้างเดียวกันของเส้นตัด';
    const badge = document.getElementById('hudBadge');
    if (isParallel) {
      badge.className = 'hud-badge badge-ok';
      badge.textContent = 'ขนานกัน (AB ∥ CD)';
    } else {
      badge.className = 'hud-badge badge-warn';
      badge.textContent = 'ไม่ขนานกัน (เอียง ' + (state.t31TiltDeg > 0 ? '+' : '') + state.t31TiltDeg + '°)';
    }

    const hudMathEl = document.getElementById('hudMath');
    if (isQuiz) {
      renderLatex(hudMathEl, '\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}, \\quad \\hat{1} = ' + deg1 + '^\\circ \\implies \\hat{2} = \\text{?}', false);
    } else if (isParallel) {
      renderLatex(hudMathEl, '\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD} \\iff \\hat{1} + \\hat{2} = ' + deg1 + '^\\circ + ' + deg2 + '^\\circ = 180^\\circ', false);
    } else {
      renderLatex(hudMathEl, '\\overleftrightarrow{AB} \\nparallel \\overleftrightarrow{CD} \\implies \\hat{1} + \\hat{2} = ' + deg1 + '^\\circ + ' + deg2 + '^\\circ = ' + sumDeg + '^\\circ \\neq 180^\\circ', false);
    }

    document.getElementById('hudHint').textContent = isQuiz
      ? 'โหมดทายมุม: กดปุ่ม "เฉลยค่ามุม" หรือกด Space / R เพื่อตรวจคำตอบ'
      : 'ลากจุดสีฟ้าบนเส้นตัด EF เพื่อหมุนมุม หรือลากจุดสีเขียว/แดงบนเส้น AB เพื่อทดสอบกรณีไม่ขนาน';
  }

  // ---------- TAB 3.2: ALTERNATE INTERIOR ANGLES (Z-PATTERN) ----------
  function buildTab32() {
    const C = getLineColors();
    const g = computeParallelIntersections(state.t32TransDeg, 0);

    const lenH = 4.6;
    const A = { x: -lenH, y: g.yTop };
    const B = { x: lenH, y: g.yTop };
    const Cpt = { x: -lenH, y: g.yBot };
    const Dpt = { x: lenH, y: g.yBot };
    const lenT = 3.8;
    const E = { x: lenT * g.dTrans.x, y: lenT * g.dTrans.y };
    const F = { x: -lenT * g.dTrans.x, y: -lenT * g.dTrans.y };

    addTubeLine(dynamicGroup, A, B, 0.05, C.mainLine, 0.05);
    addTubeLine(dynamicGroup, Cpt, Dpt, 0.05, C.mainLine, 0.05);
    addTubeLine(dynamicGroup, F, E, 0.05, C.transLine, 0.07);

    addArrowHead(dynamicGroup, A, { x: -1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, B, { x: 1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, Cpt, { x: -1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, Dpt, { x: 1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, E, g.dTrans, C.transLine, 0.25, 0.07);
    addArrowHead(dynamicGroup, F, { x: -g.dTrans.x, y: -g.dTrans.y }, C.transLine, 0.25, 0.07);

    addParallelChevrons(dynamicGroup, { x: -3.8, y: g.yTop }, { x: 1, y: 0 }, C.emerald, 0.06);
    addParallelChevrons(dynamicGroup, { x: -3.8, y: g.yBot }, { x: 1, y: 0 }, C.emerald, 0.06);

    addPointDot(dynamicGroup, g.P, 0.10, C.mainLine, 0.08);
    addPointDot(dynamicGroup, g.Q, 0.10, C.mainLine, 0.08);

    // Z-pair sectors
    let s1Start, s1Sweep, s2Start, s2Sweep, zPts;
    if (state.t32Pair === 'z1') {
      // Upper-left interior at P & Lower-right interior at Q (Classic Z)
      s1Start = Math.PI;
      s1Sweep = ccwSweep(Math.PI, normAngle(g.transRad + Math.PI));
      s2Start = 0;
      s2Sweep = ccwSweep(0, normAngle(g.transRad));
      zPts = [{ x: g.P.x - 2.8, y: g.yTop }, g.P, g.Q, { x: g.Q.x + 2.8, y: g.yBot }];
    } else {
      // Upper-right interior at P & Lower-left interior at Q (Reverse Z)
      s1Start = normAngle(g.transRad + Math.PI);
      s1Sweep = ccwSweep(s1Start, 0);
      s2Start = normAngle(g.transRad);
      s2Sweep = ccwSweep(s2Start, Math.PI);
      zPts = [{ x: g.P.x + 2.8, y: g.yTop }, g.P, g.Q, { x: g.Q.x - 2.8, y: g.yBot }];
    }

    const degVal = Math.round(s1Sweep * RAD);

    // Glowing Z-highlight tube
    if (state.t32ShowZ) {
      addTubeLine(dynamicGroup, zPts[0], zPts[1], 0.095, C.gold, 0.09);
      addTubeLine(dynamicGroup, zPts[1], zPts[2], 0.095, C.gold, 0.09);
      addTubeLine(dynamicGroup, zPts[2], zPts[3], 0.095, C.gold, 0.09);
    }

    // Static base sectors
    const sec1 = createSectorMesh(1.18, s1Start, s1Sweep, C.blue, 0.36, 0.06);
    sec1.position.copy(toWorld(g.P.x, g.P.y, 0.04));
    dynamicGroup.add(sec1);

    const sec2 = createSectorMesh(1.18, s2Start, s2Sweep, C.orange, 0.36, 0.06);
    sec2.position.copy(toWorld(g.Q.x, g.Q.y, 0.04));
    dynamicGroup.add(sec2);

    // 3D Lift & 180-degree Rotate Superposition Clone around Midpoint M of PQ
    const tEase = easeInOutCubic(state.t32Anim);
    if (state.t32Anim > 0.005) {
      const M = { x: (g.P.x + g.Q.x) * 0.5, y: (g.P.y + g.Q.y) * 0.5 };
      const liftY = 1.65 * Math.sin(Math.PI * tEase);
      const pivotGroup = new THREE.Group();
      pivotGroup.position.copy(toWorld(M.x, M.y, 0.14 + liftY));
      pivotGroup.rotation.y = tEase * Math.PI; // Exact 180 deg rotation in XZ plane!

      const ghostSec = createSectorMesh(1.18, s1Start, s1Sweep, C.blue, 0.62, 0.11);
      ghostSec.position.copy(toWorld(g.P.x - M.x, g.P.y - M.y, 0));
      pivotGroup.add(ghostSec);
      dynamicGroup.add(pivotGroup);

      // Midpoint rotation axis indicator during motion
      if (state.t32Anim < 0.99) {
        addPointDot(dynamicGroup, M, 0.12, C.gold, 0.14 + liftY);
        pushLabel('rotHint', toWorld(M.x, M.y, 0.55 + liftY), '\\text{หมุน } ' + Math.round(tEase * 180) + '^\\circ', 'label-ghost');
      }
    }

    // Draggable transversal handle
    const handleEPos = { x: 3.1 * g.dTrans.x, y: 3.1 * g.dTrans.y };
    addDraggableHandle(dynamicGroup, 'trans32', handleEPos, C.transLine, (x, y) => {
      let ang = Math.atan2(y, x) * RAD;
      if (ang < 0) ang += 180;
      state.t32TransDeg = Math.round(clamp(ang, 35, 145));
      refreshAll(false);
    });

    // Labels
    pushLabel('ptA', toWorld(A.x, A.y + 0.42, 0.16), 'A', 'label-point');
    pushLabel('ptB', toWorld(B.x, B.y + 0.42, 0.16), 'B', 'label-point');
    pushLabel('ptC', toWorld(Cpt.x, Cpt.y - 0.45, 0.16), 'C', 'label-point');
    pushLabel('ptD', toWorld(Dpt.x, Dpt.y - 0.45, 0.16), 'D', 'label-point');
    pushLabel('ptE', toWorld(E.x + 0.3, E.y + 0.25, 0.16), 'E', 'label-point');
    pushLabel('ptF', toWorld(F.x - 0.3, F.y - 0.25, 0.16), 'F', 'label-point');

    const mid1 = s1Start + s1Sweep * 0.5;
    const mid2 = s2Start + s2Sweep * 0.5;
    const isQuiz = state.step === 'quiz' && !state.quizRevealed;

    pushLabel(
      'ang1',
      toWorld(g.P.x + Math.cos(mid1) * 1.55, g.P.y + Math.sin(mid1) * 1.55, 0.24),
      '\\hat{1} = ' + degVal + '^\\circ',
      'label-angle-blue'
    );
    pushLabel(
      'ang2',
      toWorld(g.Q.x + Math.cos(mid2) * 1.55, g.Q.y + Math.sin(mid2) * 1.55, 0.24),
      isQuiz ? '\\hat{2} = ?' : '\\hat{2} = ' + degVal + '^\\circ',
      isQuiz ? 'label-angle-quiz' : 'label-angle-orange'
    );

    // HUD
    document.getElementById('hudTitle').textContent = '3.2 เส้นขนานและมุมแย้งภายใน (รูปตัว Z)';
    const badge = document.getElementById('hudBadge');
    badge.className = 'hud-badge badge-ok';
    badge.textContent = state.t32Anim > 0.98 ? 'ซ้อนทับกันสนิท!' : 'AB ∥ CD • มุมแย้งเท่ากัน';

    const hudMathEl = document.getElementById('hudMath');
    if (isQuiz) {
      renderLatex(hudMathEl, '\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}, \\quad \\hat{1} = ' + degVal + '^\\circ \\implies \\hat{2} = \\text{?}', false);
    } else {
      renderLatex(hudMathEl, '\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD} \\iff \\hat{1} = \\hat{2} = ' + degVal + '^\\circ', false);
    }
    document.getElementById('hudHint').textContent = isQuiz
      ? 'สังเกตแนวตัว Z ของมุมแย้ง แล้วกด Space / R เพื่อเฉลยค่ามุม'
      : 'กดปุ่ม "เล่นแอนิเมชันหมุน 180°" หรือเลื่อนสไลเดอร์เพื่อยกแผ่นมุมใน 3D ไปซ้อนทับมุมแย้ง';
  }

  // ---------- TAB 3.3: CORRESPONDING ANGLES (F-PATTERN) ----------
  function buildTab33() {
    const C = getLineColors();
    const g = computeParallelIntersections(state.t33TransDeg, 0);

    const lenH = 4.6;
    const A = { x: -lenH, y: g.yTop };
    const B = { x: lenH, y: g.yTop };
    const Cpt = { x: -lenH, y: g.yBot };
    const Dpt = { x: lenH, y: g.yBot };
    const lenT = 4.0;
    const E = { x: lenT * g.dTrans.x, y: lenT * g.dTrans.y };
    const F = { x: -lenT * g.dTrans.x, y: -lenT * g.dTrans.y };

    addTubeLine(dynamicGroup, A, B, 0.05, C.mainLine, 0.05);
    addTubeLine(dynamicGroup, Cpt, Dpt, 0.05, C.mainLine, 0.05);
    addTubeLine(dynamicGroup, F, E, 0.05, C.transLine, 0.07);

    addArrowHead(dynamicGroup, A, { x: -1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, B, { x: 1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, Cpt, { x: -1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, Dpt, { x: 1, y: 0 }, C.mainLine, 0.25, 0.05);
    addArrowHead(dynamicGroup, E, g.dTrans, C.transLine, 0.25, 0.07);
    addArrowHead(dynamicGroup, F, { x: -g.dTrans.x, y: -g.dTrans.y }, C.transLine, 0.25, 0.07);

    addParallelChevrons(dynamicGroup, { x: -3.8, y: g.yTop }, { x: 1, y: 0 }, C.emerald, 0.06);
    addParallelChevrons(dynamicGroup, { x: -3.8, y: g.yBot }, { x: 1, y: 0 }, C.emerald, 0.06);

    addPointDot(dynamicGroup, g.P, 0.10, C.mainLine, 0.08);
    addPointDot(dynamicGroup, g.Q, 0.10, C.mainLine, 0.08);

    // Corresponding angle pairs (exterior + interior on same side)
    let sStart, sSweep, fromPt, toPt, fArmTop, fArmBot, fSpineStart, fSpineEnd;
    const dxArm = 2.8;
    if (state.t33Pair === 'f1') {
      // Upper-right exterior at P -> Upper-right interior at Q (Classic F upside-up / right-facing)
      sStart = 0;
      sSweep = ccwSweep(0, normAngle(g.transRad));
      fromPt = g.P;
      toPt = g.Q;
      fSpineStart = { x: g.P.x + 1.65 * g.dTrans.x, y: g.P.y + 1.65 * g.dTrans.y };
      fSpineEnd = g.Q;
      fArmTop = { x: g.P.x + dxArm, y: g.yTop };
      fArmBot = { x: g.Q.x + dxArm, y: g.yBot };
    } else {
      // Upper-left exterior at P -> Upper-left interior at Q (Mirrored F)
      sStart = normAngle(g.transRad);
      sSweep = ccwSweep(sStart, Math.PI);
      fromPt = g.P;
      toPt = g.Q;
      fSpineStart = { x: g.P.x + 1.65 * g.dTrans.x, y: g.P.y + 1.65 * g.dTrans.y };
      fSpineEnd = g.Q;
      fArmTop = { x: g.P.x - dxArm, y: g.yTop };
      fArmBot = { x: g.Q.x - dxArm, y: g.yBot };
    }

    const degVal = Math.round(sSweep * RAD);

    // Glowing F-highlight
    if (state.t33ShowF) {
      addTubeLine(dynamicGroup, fSpineStart, fSpineEnd, 0.095, C.gold, 0.09);
      addTubeLine(dynamicGroup, g.P, fArmTop, 0.095, C.gold, 0.09);
      addTubeLine(dynamicGroup, g.Q, fArmBot, 0.095, C.gold, 0.09);
    }

    const sec1 = createSectorMesh(1.18, sStart, sSweep, C.blue, 0.36, 0.06);
    sec1.position.copy(toWorld(fromPt.x, fromPt.y, 0.04));
    dynamicGroup.add(sec1);

    const sec2 = createSectorMesh(1.18, sStart, sSweep, C.orange, 0.36, 0.06);
    sec2.position.copy(toWorld(toPt.x, toPt.y, 0.04));
    dynamicGroup.add(sec2);

    // 3D Lift & Slide along transversal
    const tEase = easeInOutCubic(state.t33Anim);
    if (state.t33Anim > 0.005) {
      const curX = lerp(fromPt.x, toPt.x, tEase);
      const curY = lerp(fromPt.y, toPt.y, tEase);
      const liftY = 1.25 * Math.sin(Math.PI * tEase);

      const ghostSec = createSectorMesh(1.18, sStart, sSweep, C.blue, 0.62, 0.11);
      ghostSec.position.copy(toWorld(curX, curY, 0.14 + liftY));
      dynamicGroup.add(ghostSec);

      if (state.t33Anim < 0.99) {
        pushLabel('slideHint', toWorld(curX, curY, 0.55 + liftY), '\\text{เลื่อนขนาน } ' + Math.round(tEase * 100) + '\\%', 'label-ghost');
      }
    }

    // Draggable handle
    const handleEPos = { x: 3.3 * g.dTrans.x, y: 3.3 * g.dTrans.y };
    addDraggableHandle(dynamicGroup, 'trans33', handleEPos, C.transLine, (x, y) => {
      let ang = Math.atan2(y, x) * RAD;
      if (ang < 0) ang += 180;
      state.t33TransDeg = Math.round(clamp(ang, 35, 145));
      refreshAll(false);
    });

    // Labels
    pushLabel('ptA', toWorld(A.x, A.y + 0.42, 0.16), 'A', 'label-point');
    pushLabel('ptB', toWorld(B.x, B.y + 0.42, 0.16), 'B', 'label-point');
    pushLabel('ptC', toWorld(Cpt.x, Cpt.y - 0.45, 0.16), 'C', 'label-point');
    pushLabel('ptD', toWorld(Dpt.x, Dpt.y - 0.45, 0.16), 'D', 'label-point');
    pushLabel('ptE', toWorld(E.x + 0.3, E.y + 0.25, 0.16), 'E', 'label-point');
    pushLabel('ptF', toWorld(F.x - 0.3, F.y - 0.25, 0.16), 'F', 'label-point');

    const mid = sStart + sSweep * 0.5;
    const isQuiz = state.step === 'quiz' && !state.quizRevealed;

    pushLabel(
      'ang1',
      toWorld(fromPt.x + Math.cos(mid) * 1.55, fromPt.y + Math.sin(mid) * 1.55, 0.24),
      '\\hat{1} = ' + degVal + '^\\circ',
      'label-angle-blue'
    );
    pushLabel(
      'ang2',
      toWorld(toPt.x + Math.cos(mid) * 1.55, toPt.y + Math.sin(mid) * 1.55, 0.24),
      isQuiz ? '\\hat{2} = ?' : '\\hat{2} = ' + degVal + '^\\circ',
      isQuiz ? 'label-angle-quiz' : 'label-angle-orange'
    );

    // HUD
    document.getElementById('hudTitle').textContent = '3.3 มุมภายนอกและมุมภายในบนข้างเดียวกัน (รูปตัว F)';
    const badge = document.getElementById('hudBadge');
    badge.className = 'hud-badge badge-ok';
    badge.textContent = state.t33Anim > 0.98 ? 'เลื่อนซ้อนทับกันสนิท!' : 'AB ∥ CD • มุมสมนัยเท่ากัน';

    const hudMathEl = document.getElementById('hudMath');
    if (isQuiz) {
      renderLatex(hudMathEl, '\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}, \\quad \\hat{1} = ' + degVal + '^\\circ \\implies \\hat{2} = \\text{?}', false);
    } else {
      renderLatex(hudMathEl, '\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD} \\iff \\hat{1} = \\hat{2} = ' + degVal + '^\\circ', false);
    }
    document.getElementById('hudHint').textContent = isQuiz
      ? 'สังเกตรูปตัว F แล้วทายขนาดมุมภายในที่อยู่ตรงข้าม (กด Space หรือ R เพื่อเฉลย)'
      : 'กด "เล่นแอนิเมชันเลื่อนซ้อนทับ" เพื่อเลื่อนแผ่นมุมภายนอกลงมาตามแนวเส้นตัด';
  }

  // ---------- TAB 3.4: PARALLEL LINES & TRIANGLE (180 DEG) ----------
  function buildTab34() {
    const C = getLineColors();
    const A = state.triA;
    const B = state.triB;
    const Cpt = state.triC;

    // Ensure counter-clockwise orientation (A top, B left, C right)
    // Base direction vector uBC from B to C
    const bcLen = Math.hypot(Cpt.x - B.x, Cpt.y - B.y) || 1;
    const uBC = { x: (Cpt.x - B.x) / bcLen, y: (Cpt.y - B.y) / bcLen };

    // Translucent triangle surface
    const triShape = new THREE.Shape();
    triShape.moveTo(A.x, A.y);
    triShape.lineTo(B.x, B.y);
    triShape.lineTo(Cpt.x, Cpt.y);
    triShape.closePath();
    const triGeo = new THREE.ShapeGeometry(triShape);
    triGeo.rotateX(-Math.PI / 2);
    const triMat = new THREE.MeshStandardMaterial({
      color: C.triFill,
      transparent: true,
      opacity: 0.55,
      roughness: 0.7,
      side: THREE.DoubleSide
    });
    const triMesh = new THREE.Mesh(triGeo, triMat);
    triMesh.position.y = 0.015;
    dynamicGroup.add(triMesh);

    // Triangle edges
    addTubeLine(dynamicGroup, A, B, 0.06, C.mainLine, 0.05);
    addTubeLine(dynamicGroup, B, Cpt, 0.06, C.mainLine, 0.05);
    addTubeLine(dynamicGroup, Cpt, A, 0.06, C.mainLine, 0.05);

    // Auxiliary parallel line XY through A parallel to BC
    const auxLen = 4.2;
    const Xpt = { x: A.x - auxLen * uBC.x, y: A.y - auxLen * uBC.y };
    const Ypt = { x: A.x + auxLen * uBC.x, y: A.y + auxLen * uBC.y };

    if (state.t34ShowAux || state.t34Anim > 0.01) {
      addTubeLine(dynamicGroup, Xpt, Ypt, 0.05, C.gold, 0.06);
      addArrowHead(dynamicGroup, Xpt, { x: -uBC.x, y: -uBC.y }, C.gold, 0.25, 0.06);
      addArrowHead(dynamicGroup, Ypt, uBC, C.gold, 0.25, 0.06);

      // Parallel chevrons on XY and BC
      const midAuxL = { x: A.x - 2.6 * uBC.x, y: A.y - 2.6 * uBC.y };
      const midBase = { x: (B.x + Cpt.x) * 0.5, y: (B.y + Cpt.y) * 0.5 };
      addParallelChevrons(dynamicGroup, midAuxL, uBC, C.emerald, 0.07);
      addParallelChevrons(dynamicGroup, midBase, uBC, C.emerald, 0.07);

      pushLabel('ptX', toWorld(Xpt.x - 0.25, Xpt.y + 0.35, 0.16), 'X', 'label-point');
      pushLabel('ptY', toWorld(Ypt.x + 0.25, Ypt.y + 0.35, 0.16), 'Y', 'label-point');
    }

    // Exact angles at A, B, C
    const angAB = Math.atan2(B.y - A.y, B.x - A.x);
    const angAC = Math.atan2(Cpt.y - A.y, Cpt.x - A.x);
    const sweepA = ccwSweep(angAB, angAC);

    const angBC = Math.atan2(Cpt.y - B.y, Cpt.x - B.x);
    const angBA = Math.atan2(A.y - B.y, A.x - B.x);
    const sweepB = ccwSweep(angBC, angBA);

    const angCA = Math.atan2(A.y - Cpt.y, A.x - Cpt.x);
    const angCB = Math.atan2(B.y - Cpt.y, B.x - Cpt.x);
    const sweepC = ccwSweep(angCA, angCB);

    const [degA, degB, degC] = roundAnglesSumTo([sweepA * RAD, sweepB * RAD, sweepC * RAD], 180);

    const secRadius = 0.98;
    // Static interior sectors
    const secA = createSectorMesh(secRadius, angAB, sweepA, C.emerald, 0.52, 0.07);
    secA.position.copy(toWorld(A.x, A.y, 0.04));
    dynamicGroup.add(secA);

    const secB = createSectorMesh(secRadius, angBC, sweepB, C.blue, 0.42, 0.06);
    secB.position.copy(toWorld(B.x, B.y, 0.04));
    dynamicGroup.add(secB);

    const secC = createSectorMesh(secRadius, angCA, sweepC, C.orange, 0.42, 0.06);
    secC.position.copy(toWorld(Cpt.x, Cpt.y, 0.04));
    dynamicGroup.add(secC);

    // 3D Animation: Rotate B around midpoint(A, B) by 180 deg, and C around midpoint(A, C) by 180 deg!
    const tEase = easeInOutCubic(state.t34Anim);
    if (state.t34Anim > 0.005) {
      const liftY = 1.45 * Math.sin(Math.PI * tEase);

      // Left base angle (2) -> rotates 180 deg around Mab to sit between AX and AB!
      const Mab = { x: (A.x + B.x) * 0.5, y: (A.y + B.y) * 0.5 };
      const pivB = new THREE.Group();
      pivB.position.copy(toWorld(Mab.x, Mab.y, 0.05 + liftY));
      pivB.rotation.y = tEase * Math.PI;
      const ghostB = createSectorMesh(secRadius, angBC, sweepB, C.blue, 0.62, 0.09);
      ghostB.position.copy(toWorld(B.x - Mab.x, B.y - Mab.y, 0));
      pivB.add(ghostB);
      dynamicGroup.add(pivB);

      // Right base angle (3) -> rotates 180 deg around Mac to sit between AC and AY!
      const Mac = { x: (A.x + Cpt.x) * 0.5, y: (A.y + Cpt.y) * 0.5 };
      const pivC = new THREE.Group();
      pivC.position.copy(toWorld(Mac.x, Mac.y, 0.05 + liftY));
      pivC.rotation.y = -tEase * Math.PI;
      const ghostC = createSectorMesh(secRadius, angCA, sweepC, C.orange, 0.62, 0.09);
      ghostC.position.copy(toWorld(Cpt.x - Mac.x, Cpt.y - Mac.y, 0));
      pivC.add(ghostC);
      dynamicGroup.add(pivC);

      // When landed, label the copied alternate angles at apex A
      if (state.t34Anim > 0.88) {
        const angAX = normAngle(angBC + Math.PI);
        const midBTop = angAX + sweepB * 0.5;
        const midCTop = angAC + sweepC * 0.5;
        pushLabel('ang2Top', toWorld(A.x + Math.cos(midBTop) * 1.45, A.y + Math.sin(midBTop) * 1.45, 0.25), '\\hat{2} = ' + degB + '^\\circ', 'label-angle-blue');
        pushLabel('ang3Top', toWorld(A.x + Math.cos(midCTop) * 1.45, A.y + Math.sin(midCTop) * 1.45, 0.25), '\\hat{3} = ' + degC + '^\\circ', 'label-angle-orange');
      }
    }

    // Draggable 3 vertices of triangle
    addDraggableHandle(dynamicGroup, 'triA', A, C.emerald, (x, y) => {
      state.triA.x = clamp(x, -3.5, 3.5);
      state.triA.y = clamp(y, 0.65, 3.1);
      refreshAll(false);
    });
    addDraggableHandle(dynamicGroup, 'triB', B, C.blue, (x, y) => {
      state.triB.x = clamp(x, -4.6, Math.min(-0.8, state.triC.x - 2.0));
      state.triB.y = clamp(y, -2.6, -0.7);
      refreshAll(false);
    });
    addDraggableHandle(dynamicGroup, 'triC', Cpt, C.orange, (x, y) => {
      state.triC.x = clamp(x, Math.max(0.8, state.triB.x + 2.0), 4.6);
      state.triC.y = clamp(y, -2.6, -0.7);
      refreshAll(false);
    });

    // Vertex labels
    pushLabel('ptA', toWorld(A.x, A.y + 0.52, 0.22), 'A', 'label-point');
    pushLabel('ptB', toWorld(B.x - 0.45, B.y - 0.40, 0.22), 'B', 'label-point');
    pushLabel('ptC', toWorld(Cpt.x + 0.45, Cpt.y - 0.40, 0.22), 'C', 'label-point');

    const midA = angAB + sweepA * 0.5;
    const midB = angBC + sweepB * 0.5;
    const midC = angCA + sweepC * 0.5;
    const isQuiz = state.step === 'quiz' && !state.quizRevealed;

    pushLabel(
      'angA',
      toWorld(A.x + Math.cos(midA) * 1.38, A.y + Math.sin(midA) * 1.38, 0.22),
      isQuiz ? '\\hat{1} = ?' : '\\hat{1} = ' + degA + '^\\circ',
      isQuiz ? 'label-angle-quiz' : 'label-angle-emerald'
    );
    pushLabel(
      'angB',
      toWorld(B.x + Math.cos(midB) * 1.38, B.y + Math.sin(midB) * 1.38, 0.22),
      '\\hat{2} = ' + degB + '^\\circ',
      'label-angle-blue'
    );
    pushLabel(
      'angC',
      toWorld(Cpt.x + Math.cos(midC) * 1.38, Cpt.y + Math.sin(midC) * 1.38, 0.22),
      '\\hat{3} = ' + degC + '^\\circ',
      'label-angle-orange'
    );

    // HUD
    document.getElementById('hudTitle').textContent = '3.4 เส้นขนานและผลบวกมุมภายในของรูปสามเหลี่ยม';
    const badge = document.getElementById('hudBadge');
    badge.className = 'hud-badge badge-ok';
    badge.textContent = state.t34Anim > 0.96 ? 'ประกบเป็นมุมตรง 180°!' : 'XY ∥ BC • △ABC';

    const hudMathEl = document.getElementById('hudMath');
    if (isQuiz) {
      renderLatex(hudMathEl, '\\triangle ABC: \\quad \\hat{2} = ' + degB + '^\\circ, \\; \\hat{3} = ' + degC + '^\\circ \\implies \\hat{1} = \\text{?}', false);
    } else {
      renderLatex(hudMathEl, '\\hat{1} + \\hat{2} + \\hat{3} = ' + degA + '^\\circ + ' + degB + '^\\circ + ' + degC + '^\\circ = 180^\\circ', false);
    }
    document.getElementById('hudHint').textContent = isQuiz
      ? 'หามุมยอดที่หายไปจากสมบัติผลบวกมุมภายในรูปสามเหลี่ยม (กด Space / R เพื่อเฉลย)'
      : 'ลากจุดยอด A, B, C เพื่อเปลี่ยนรูปสามเหลี่ยมได้สดๆ แล้วกด "เล่นแอนิเมชันประกบ 180°"';
  }

  function rebuildScene() {
    clearGroup(dynamicGroup);
    dragHandles = [];
    clearLabels();

    if (state.tab === '3.1') buildTab31();
    else if (state.tab === '3.2') buildTab32();
    else if (state.tab === '3.3') buildTab33();
    else buildTab34();
  }

  /* =====================================================================
     7. RIGHT PANEL RENDERER (1. สำรวจ / 2. ทายมุม / 3. สรุป-พิสูจน์)
  ===================================================================== */
  function getCurrentQuizData() {
    if (state.tab === '3.1') {
      const g = computeParallelIntersections(state.t31TransDeg, 0);
      const s1Sweep = state.t31Side === 'right'
        ? ccwSweep(normAngle(g.transRad + Math.PI), 0)
        : ccwSweep(Math.PI, normAngle(g.transRad + Math.PI));
      const deg1 = Math.round(s1Sweep * RAD);
      const ans = 180 - deg1;
      return {
        prompt: 'กำหนดให้ ' + latexHtml('\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}') + ' และ ' + latexHtml('\\hat{1} = ' + deg1 + '^\\circ') + ' จงหาขนาดของ ' + latexHtml('\\hat{2}'),
        answer: ans,
        solutionLatex: '\\hat{1} + \\hat{2} = 180^\\circ \\implies \\hat{2} = 180^\\circ - ' + deg1 + '^\\circ = ' + ans + '^\\circ',
        thinkQ: 'ชวนคิดหน้าห้อง: ถ้านักเรียนเอียงเส้น AB ขึ้นเพียง 5° ผลรวมของมุมภายในข้างเดียวกันจะยังเท่ากับ 180° หรือไม่?'
      };
    }
    if (state.tab === '3.2') {
      const g = computeParallelIntersections(state.t32TransDeg, 0);
      const s1Sweep = state.t32Pair === 'z1'
        ? ccwSweep(Math.PI, normAngle(g.transRad + Math.PI))
        : ccwSweep(normAngle(g.transRad + Math.PI), 0);
      const deg1 = Math.round(s1Sweep * RAD);
      return {
        prompt: 'กำหนดให้ ' + latexHtml('\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}') + ' และ ' + latexHtml('\\hat{1} = ' + deg1 + '^\\circ') + ' จงหาขนาดของมุมแย้ง ' + latexHtml('\\hat{2}'),
        answer: deg1,
        solutionLatex: '\\text{มุมแย้งมีขนาดเท่ากัน} \\implies \\hat{2} = \\hat{1} = ' + deg1 + '^\\circ',
        thinkQ: 'ชวนคิดหน้าห้อง: ทำไมการหมุนแผ่นมุม 180° รอบจุดกึ่งกลางเส้นตัด จึงพิสูจน์ได้ว่ามุมแย้งเท่ากันทุกประการ?'
      };
    }
    if (state.tab === '3.3') {
      const g = computeParallelIntersections(state.t33TransDeg, 0);
      const sSweep = state.t33Pair === 'f1'
        ? ccwSweep(0, normAngle(g.transRad))
        : ccwSweep(normAngle(g.transRad), Math.PI);
      const deg1 = Math.round(sSweep * RAD);
      return {
        prompt: 'กำหนดให้ ' + latexHtml('\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}') + ' และมุมภายนอก ' + latexHtml('\\hat{1} = ' + deg1 + '^\\circ') + ' จงหาขนาดของ ' + latexHtml('\\hat{2}'),
        answer: deg1,
        solutionLatex: '\\text{มุมภายนอกและมุมภายในตรงข้ามบนข้างเดียวกันเท่ากัน} \\implies \\hat{2} = ' + deg1 + '^\\circ',
        thinkQ: 'ชวนคิดหน้าห้อง: นอกจากรูปตัว F นี้แล้ว ในรูปยังมีคู่มุมภายนอก-ภายในที่เท่ากันอีกกี่คู่?'
      };
    }
    // Tab 3.4
    const A = state.triA, B = state.triB, Cpt = state.triC;
    const sweepA = ccwSweep(Math.atan2(B.y - A.y, B.x - A.x), Math.atan2(Cpt.y - A.y, Cpt.x - A.x));
    const sweepB = ccwSweep(Math.atan2(Cpt.y - B.y, Cpt.x - B.x), Math.atan2(A.y - B.y, A.x - B.x));
    const sweepC = ccwSweep(Math.atan2(A.y - Cpt.y, A.x - Cpt.x), Math.atan2(B.y - Cpt.y, B.x - Cpt.x));
    const [degA, degB, degC] = roundAnglesSumTo([sweepA * RAD, sweepB * RAD, sweepC * RAD], 180);
    return {
      prompt: 'ใน ' + latexHtml('\\triangle ABC') + ' มีมุมที่ฐาน ' + latexHtml('\\hat{2} = ' + degB + '^\\circ') + ' และ ' + latexHtml('\\hat{3} = ' + degC + '^\\circ') + ' จงหาขนาดมุมยอด ' + latexHtml('\\hat{1}'),
      answer: degA,
      solutionLatex: '\\hat{1} = 180^\\circ - (' + degB + '^\\circ + ' + degC + '^\\circ) = 180^\\circ - ' + (degB + degC) + '^\\circ = ' + degA + '^\\circ',
      thinkQ: 'ชวนคิดหน้าห้อง: ถ้าลากจุดยอด A ให้เอียงไปทางขวามากๆ ผลบวกของทั้งสามมุมจะยังคงเท่ากับ 180° หรือไม่ เพราะเหตุใด?'
    };
  }

  function getProofSteps() {
    if (state.tab === '3.1') {
      return {
        theorem: 'ถ้าเส้นตรงสองเส้นขนานกันและมีเส้นตัด แล้วขนาดของมุมภายในที่อยู่บนข้างเดียวกันของเส้นตัดรวมกันเท่ากับ 180° (และบทกลับก็เป็นจริง)',
        steps: [
          { title: 'ขั้นที่ 1: กำหนดเส้นขนานและเส้นตัด', html: 'ให้ ' + latexHtml('\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}') + ' โดยมีเส้นตรง ' + latexHtml('\\overleftrightarrow{EF}') + ' เป็นเส้นตัดขวาง' },
          { title: 'ขั้นที่ 2: สังเกตมุมภายในข้างเดียวกัน', html: 'มุม ' + latexHtml('\\hat{1}') + ' และ ' + latexHtml('\\hat{2}') + ' อยู่ระหว่างเส้นขนานและอยู่บนข้างเดียวกันของเส้นตัด' },
          { title: 'ขั้นที่ 3: ทดสอบความสัมพันธ์', html: 'เมื่อ ' + latexHtml('\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}') + ' จะได้ ' + latexHtml('\\hat{1} + \\hat{2} = 180^\\circ') + ' เสมอ แต่ถ้าเอียงไม่ขนาน ผลรวมจะ ' + latexHtml('\\neq 180^\\circ') }
        ]
      };
    }
    if (state.tab === '3.2') {
      return {
        theorem: 'ถ้าเส้นตรงสองเส้นขนานกันและมีเส้นตัด แล้วมุมแย้งมีขนาดเท่ากัน (และบทกลับ: ถ้ามุมแย้งเท่ากัน เส้นตรงสองเส้นนั้นจะขนานกัน)',
        steps: [
          { title: 'ขั้นที่ 1: ระบุคู่มุมแย้ง (รูปตัว Z)', html: 'จาก ' + latexHtml('\\overleftrightarrow{AB} \\parallel \\overleftrightarrow{CD}') + ' มุม ' + latexHtml('\\hat{1}') + ' และ ' + latexHtml('\\hat{2}') + ' อยู่คนละข้างของเส้นตัดเป็นรูปตัว <strong>Z</strong>' },
          { title: 'ขั้นที่ 2: พิสูจน์ด้วยการหมุน 180° ใน 3D', html: 'ยกแผ่นมุม ' + latexHtml('\\hat{1}') + ' หมุน ' + latexHtml('180^\\circ') + ' รอบจุดกึ่งกลางเส้นตัด จะลงมาซ้อนทับ ' + latexHtml('\\hat{2}') + ' ได้สนิทพอดี' },
          { title: 'ขั้นที่ 3: สรุปด้วยมุมภายใน + มุมตรง', html: 'มุมประชิดบนเส้นตรงรวมได้ ' + latexHtml('180^\\circ') + ' และมุมภายในข้างเดียวกันรวมได้ ' + latexHtml('180^\\circ') + ' จึงสรุปได้ว่า ' + latexHtml('\\hat{1} = \\hat{2}') }
        ]
      };
    }
    if (state.tab === '3.3') {
      return {
        theorem: 'ถ้าเส้นตรงสองเส้นขนานกันและมีเส้นตัด แล้วมุมภายนอกและมุมภายในที่อยู่ตรงข้ามบนข้างเดียวกันของเส้นตัดมีขนาดเท่ากัน (รูปตัว F)',
        steps: [
          { title: 'ขั้นที่ 1: ระบุตำแหน่งรูปตัว F', html: 'มุม ' + latexHtml('\\hat{1}') + ' เป็นมุมภายนอก ส่วน ' + latexHtml('\\hat{2}') + ' เป็นมุมภายในที่อยู่ตรงข้ามบนข้างเดียวกันของเส้นตัด' },
          { title: 'ขั้นที่ 2: เลื่อนขนานตามแนวเส้นตัด', html: 'เลื่อนแผ่นมุม ' + latexHtml('\\hat{1}') + ' ลงมาตามแนวเส้นตัด ' + latexHtml('\\overleftrightarrow{EF}') + ' โดยไม่หมุน จะซ้อนทับ ' + latexHtml('\\hat{2}') + ' พอดี' },
          { title: 'ขั้นที่ 3: เชื่อมโยงมุมตรงข้ามและมุมแย้ง', html: 'มุมภายนอกเท่ากับมุมตรงข้ามด้านใน และมุมนั้นแย้งกับ ' + latexHtml('\\hat{2}') + ' จึงได้ว่า ' + latexHtml('\\hat{1} = \\hat{2}') }
        ]
      };
    }
    return {
      theorem: 'ขนาดของมุมภายในทั้งสามมุมของรูปสามเหลี่ยมรวมกันเท่ากับ 180° เสมอ',
      steps: [
        { title: 'ขั้นที่ 1: สร้างเส้นช่วยขนานฐาน', html: 'ลากเส้นตรง ' + latexHtml('\\overleftrightarrow{XY}') + ' ผ่านจุดยอด ' + latexHtml('A') + ' ให้ขนานกับฐาน ' + latexHtml('\\overline{BC}') + ' (' + latexHtml('\\overleftrightarrow{XY} \\parallel \\overline{BC}') + ')' },
        { title: 'ขั้นที่ 2: ใช้สมบัติมุมแย้ง (ตัว Z)', html: 'ย้ายมุมฐาน ' + latexHtml('\\hat{2}') + ' และ ' + latexHtml('\\hat{3}') + ' ขึ้นมาประกบข้างมุมยอด ' + latexHtml('\\hat{1}') + ' ด้วยสมบัติมุมแย้งที่มีขนาดเท่ากัน' },
        { title: 'ขั้นที่ 3: รวมกันเป็นมุมตรง 180°', html: 'ทั้งสามมุมเรียงต่อกันบนเส้นตรง ' + latexHtml('\\overleftrightarrow{XY}') + ' พอดี จึงพิสูจน์ได้ว่า ' + latexHtml('\\hat{1} + \\hat{2} + \\hat{3} = 180^\\circ') }
      ]
    };
  }

  function randomizeQuiz() {
    state.quizRevealed = false;
    state.quizFeedback = '';
    if (state.tab === '3.1') {
      state.t31TiltDeg = 0; // Ensure parallel for quiz
      const choices = [45, 50, 55, 60, 65, 70, 75, 80, 100, 110, 115, 120, 125, 130];
      state.t31TransDeg = choices[Math.floor(Math.random() * choices.length)];
    } else if (state.tab === '3.2') {
      const choices = [45, 50, 55, 60, 65, 70, 75, 105, 115, 120, 125, 130];
      state.t32TransDeg = choices[Math.floor(Math.random() * choices.length)];
      state.t32Anim = 0;
      state.t32Playing = false;
    } else if (state.tab === '3.3') {
      const choices = [45, 50, 55, 60, 65, 70, 75, 105, 115, 120, 125, 130];
      state.t33TransDeg = choices[Math.floor(Math.random() * choices.length)];
      state.t33Anim = 0;
      state.t33Playing = false;
    } else {
      // Clean varied triangle presets
      const presets = [
        { a: { x: 0.4, y: 2.3 }, b: { x: -3.2, y: -1.8 }, c: { x: 3.0, y: -1.8 } },
        { a: { x: -1.4, y: 2.5 }, b: { x: -3.4, y: -1.8 }, c: { x: 3.3, y: -1.8 } },
        { a: { x: 1.9, y: 2.4 }, b: { x: -3.5, y: -1.7 }, c: { x: 3.1, y: -1.7 } },
        { a: { x: 0.0, y: 1.5 }, b: { x: -3.8, y: -1.8 }, c: { x: 3.8, y: -1.8 } },
        { a: { x: -0.6, y: 2.8 }, b: { x: -2.6, y: -1.8 }, c: { x: 2.8, y: -1.8 } }
      ];
      const pick = presets[Math.floor(Math.random() * presets.length)];
      state.triA = { x: pick.a.x, y: pick.a.y };
      state.triB = { x: pick.b.x, y: pick.b.y };
      state.triC = { x: pick.c.x, y: pick.c.y };
      state.t34Anim = 0;
      state.t34Playing = false;
    }
    refreshAll(true);
    showToast('สุ่มโจทย์ใหม่แล้ว!');
  }

  function toggleQuizReveal() {
    state.quizRevealed = !state.quizRevealed;
    if (state.quizRevealed) {
      if (state.tab === '3.2') { state.t32Playing = true; }
      if (state.tab === '3.3') { state.t33Playing = true; }
      if (state.tab === '3.4') { state.t34ShowAux = true; state.t34Playing = true; }
    }
    refreshAll(true);
  }

  function applyProofSceneSync() {
    const s = state.proofStep;
    if (state.tab === '3.1') {
      state.t31TiltDeg = 0;
    } else if (state.tab === '3.2') {
      state.t32ShowZ = true;
      if (s === 0) { state.t32Anim = 0; state.t32Playing = false; }
      else if (s >= 1) { state.t32Playing = true; }
    } else if (state.tab === '3.3') {
      state.t33ShowF = true;
      if (s === 0) { state.t33Anim = 0; state.t33Playing = false; }
      else if (s >= 1) { state.t33Playing = true; }
    } else if (state.tab === '3.4') {
      state.t34ShowAux = true;
      if (s === 0) { state.t34Anim = 0; state.t34Playing = false; }
      else if (s >= 1) { state.t34Playing = true; }
    }
  }

  function renderPanel() {
    const body = document.getElementById('panelBody');
    if (!body) return;

    // Update step tab active states
    document.querySelectorAll('.step-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.step === state.step);
    });

    // STEP 1: EXPLORE
    if (state.step === 'explore') {
      if (state.tab === '3.1') {
        body.innerHTML =
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>มุมเส้นตัดขวาง EF</span><span id="val31Trans" class="ctrl-val">' + state.t31TransDeg + '°</span></div>' +
            '<input id="rng31Trans" type="range" min="35" max="145" step="1" value="' + state.t31TransDeg + '" />' +
          '</div>' +
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>ความเอียงเส้นตรง AB (ทดสอบไม่ขนาน)</span><span id="val31Tilt" class="ctrl-val">' + (state.t31TiltDeg === 0 ? '0° (ขนาน)' : (state.t31TiltDeg > 0 ? '+' : '') + state.t31TiltDeg + '°') + '</span></div>' +
            '<input id="rng31Tilt" type="range" min="-20" max="20" step="1" value="' + state.t31TiltDeg + '" />' +
            '<div class="btn-row">' +
              '<button id="btn31Parallel" class="action-btn emerald" type="button">ตั้งให้ขนาน (0°)</button>' +
              '<button id="btn31NonParallel" class="action-btn outline" type="button">ลองเอียง (+12°)</button>' +
            '</div>' +
          '</div>' +
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>เลือกข้างของเส้นตัดขวาง</span></div>' +
            '<div class="btn-row">' +
              '<button id="btn31Right" class="action-btn outline ' + (state.t31Side === 'right' ? 'selected' : '') + '" type="button">ข้างขวา</button>' +
              '<button id="btn31Left" class="action-btn outline ' + (state.t31Side === 'left' ? 'selected' : '') + '" type="button">ข้างซ้าย</button>' +
            '</div>' +
          '</div>' +
          '<div class="prompt-tip"><strong>จุดเน้น สสวท.:</strong> ลองเลื่อนความเอียงออกนอก 0° เพื่อให้นักเรียนเห็นทันทีว่าเมื่อไม่ขนาน ผลรวมมุมภายในข้างเดียวกันจะไม่เท่ากับ 180°</div>';

        document.getElementById('rng31Trans').addEventListener('input', e => {
          state.t31TransDeg = parseInt(e.target.value, 10);
          document.getElementById('val31Trans').textContent = state.t31TransDeg + '°';
          rebuildScene();
        });
        document.getElementById('rng31Tilt').addEventListener('input', e => {
          state.t31TiltDeg = parseInt(e.target.value, 10);
          document.getElementById('val31Tilt').textContent = state.t31TiltDeg === 0 ? '0° (ขนาน)' : (state.t31TiltDeg > 0 ? '+' : '') + state.t31TiltDeg + '°';
          rebuildScene();
        });
        document.getElementById('btn31Parallel').addEventListener('click', () => {
          state.t31TiltDeg = 0;
          refreshAll(true);
        });
        document.getElementById('btn31NonParallel').addEventListener('click', () => {
          state.t31TiltDeg = 12;
          refreshAll(true);
        });
        document.getElementById('btn31Right').addEventListener('click', () => {
          state.t31Side = 'right';
          refreshAll(true);
        });
        document.getElementById('btn31Left').addEventListener('click', () => {
          state.t31Side = 'left';
          refreshAll(true);
        });
      } else if (state.tab === '3.2') {
        body.innerHTML =
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>แอนิเมชันยกแผ่นมุมหมุน 180° ซ้อนทับ</span><span id="val32Anim" class="ctrl-val">' + Math.round(state.t32Anim * 180) + '°</span></div>' +
            '<input id="rng32Anim" type="range" min="0" max="100" step="1" value="' + Math.round(state.t32Anim * 100) + '" />' +
            '<div class="btn-row">' +
              '<button id="btn32Play" class="action-btn primary" type="button">' + (state.t32Playing ? 'หยุดชั่วคราว' : 'เล่นหมุน 180° ซ้อนทับ') + '</button>' +
              '<button id="btn32ResetAnim" class="action-btn outline" type="button">เริ่มใหม่</button>' +
            '</div>' +
          '</div>' +
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>มุมเส้นตัดขวาง EF</span><span id="val32Trans" class="ctrl-val">' + state.t32TransDeg + '°</span></div>' +
            '<input id="rng32Trans" type="range" min="35" max="145" step="1" value="' + state.t32TransDeg + '" />' +
            '<div class="btn-row">' +
              '<button id="btn32Z1" class="action-btn outline ' + (state.t32Pair === 'z1' ? 'selected' : '') + '" type="button">คู่ตัว Z ปกติ</button>' +
              '<button id="btn32Z2" class="action-btn outline ' + (state.t32Pair === 'z2' ? 'selected' : '') + '" type="button">คู่ตัว Z กลับด้าน</button>' +
            '</div>' +
            '<button id="btn32ToggleZ" class="action-btn outline ' + (state.t32ShowZ ? 'selected' : '') + '" type="button">' + (state.t32ShowZ ? 'ซ่อนเส้นไฮไลต์ตัว Z' : 'แสดงเส้นไฮไลต์ตัว Z') + '</button>' +
          '</div>' +
          '<div class="prompt-tip"><strong>จุดเน้น 3D:</strong> แผ่นมุมสีน้ำเงินจะลอยขึ้นใน 3 มิติแล้วหมุน 180° รอบจุดกึ่งกลางเส้นตัด ลงมาซ้อนทับมุมสีส้มสนิทพอดี</div>';

        document.getElementById('rng32Anim').addEventListener('input', e => {
          state.t32Playing = false;
          state.t32Anim = parseInt(e.target.value, 10) / 100;
          document.getElementById('val32Anim').textContent = Math.round(state.t32Anim * 180) + '°';
          rebuildScene();
        });
        document.getElementById('btn32Play').addEventListener('click', () => {
          if (state.t32Anim >= 0.99) state.t32Anim = 0;
          state.t32Playing = !state.t32Playing;
          renderPanel();
        });
        document.getElementById('btn32ResetAnim').addEventListener('click', () => {
          state.t32Playing = false;
          state.t32Anim = 0;
          refreshAll(true);
        });
        document.getElementById('rng32Trans').addEventListener('input', e => {
          state.t32TransDeg = parseInt(e.target.value, 10);
          document.getElementById('val32Trans').textContent = state.t32TransDeg + '°';
          rebuildScene();
        });
        document.getElementById('btn32Z1').addEventListener('click', () => {
          state.t32Pair = 'z1';
          refreshAll(true);
        });
        document.getElementById('btn32Z2').addEventListener('click', () => {
          state.t32Pair = 'z2';
          refreshAll(true);
        });
        document.getElementById('btn32ToggleZ').addEventListener('click', () => {
          state.t32ShowZ = !state.t32ShowZ;
          refreshAll(true);
        });
      } else if (state.tab === '3.3') {
        body.innerHTML =
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>แอนิเมชันเลื่อนแผ่นมุมตามแนวเส้นตัด</span><span id="val33Anim" class="ctrl-val">' + Math.round(state.t33Anim * 100) + '%</span></div>' +
            '<input id="rng33Anim" type="range" min="0" max="100" step="1" value="' + Math.round(state.t33Anim * 100) + '" />' +
            '<div class="btn-row">' +
              '<button id="btn33Play" class="action-btn primary" type="button">' + (state.t33Playing ? 'หยุดชั่วคราว' : 'เล่นเลื่อนซ้อนทับ (F)') + '</button>' +
              '<button id="btn33ResetAnim" class="action-btn outline" type="button">เริ่มใหม่</button>' +
            '</div>' +
          '</div>' +
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>มุมเส้นตัดขวาง EF</span><span id="val33Trans" class="ctrl-val">' + state.t33TransDeg + '°</span></div>' +
            '<input id="rng33Trans" type="range" min="35" max="145" step="1" value="' + state.t33TransDeg + '" />' +
            '<div class="btn-row">' +
              '<button id="btn33F1" class="action-btn outline ' + (state.t33Pair === 'f1' ? 'selected' : '') + '" type="button">ตัว F ด้านขวา</button>' +
              '<button id="btn33F2" class="action-btn outline ' + (state.t33Pair === 'f2' ? 'selected' : '') + '" type="button">ตัว F ด้านซ้าย</button>' +
            '</div>' +
            '<button id="btn33ToggleF" class="action-btn outline ' + (state.t33ShowF ? 'selected' : '') + '" type="button">' + (state.t33ShowF ? 'ซ่อนเส้นไฮไลต์ตัว F' : 'แสดงเส้นไฮไลต์ตัว F') + '</button>' +
          '</div>' +
          '<div class="prompt-tip"><strong>จุดเน้น 3D:</strong> แผ่นมุมภายนอกจะเลื่อนลงมาตามแนวเส้นตัดโดยไม่ต้องหมุน ซ้อนทับมุมภายในด้านล่างได้พอดี</div>';

        document.getElementById('rng33Anim').addEventListener('input', e => {
          state.t33Playing = false;
          state.t33Anim = parseInt(e.target.value, 10) / 100;
          document.getElementById('val33Anim').textContent = Math.round(state.t33Anim * 100) + '%';
          rebuildScene();
        });
        document.getElementById('btn33Play').addEventListener('click', () => {
          if (state.t33Anim >= 0.99) state.t33Anim = 0;
          state.t33Playing = !state.t33Playing;
          renderPanel();
        });
        document.getElementById('btn33ResetAnim').addEventListener('click', () => {
          state.t33Playing = false;
          state.t33Anim = 0;
          refreshAll(true);
        });
        document.getElementById('rng33Trans').addEventListener('input', e => {
          state.t33TransDeg = parseInt(e.target.value, 10);
          document.getElementById('val33Trans').textContent = state.t33TransDeg + '°';
          rebuildScene();
        });
        document.getElementById('btn33F1').addEventListener('click', () => {
          state.t33Pair = 'f1';
          refreshAll(true);
        });
        document.getElementById('btn33F2').addEventListener('click', () => {
          state.t33Pair = 'f2';
          refreshAll(true);
        });
        document.getElementById('btn33ToggleF').addEventListener('click', () => {
          state.t33ShowF = !state.t33ShowF;
          refreshAll(true);
        });
      } else {
        body.innerHTML =
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>ย้ายมุมที่ฐานขึ้นประกบมุมยอด</span><span id="val34Anim" class="ctrl-val">' + Math.round(state.t34Anim * 100) + '%</span></div>' +
            '<input id="rng34Anim" type="range" min="0" max="100" step="1" value="' + Math.round(state.t34Anim * 100) + '" />' +
            '<div class="btn-row">' +
              '<button id="btn34Play" class="action-btn primary" type="button">' + (state.t34Playing ? 'หยุดชั่วคราว' : 'เล่นประกบมุมตรง 180°') + '</button>' +
              '<button id="btn34ResetAnim" class="action-btn outline" type="button">เริ่มใหม่</button>' +
            '</div>' +
          '</div>' +
          '<div class="ctrl-group">' +
            '<div class="ctrl-label-row"><span>เส้นช่วยขนานและรูปทรงสามเหลี่ยม</span></div>' +
            '<button id="btn34ToggleAux" class="action-btn outline ' + (state.t34ShowAux ? 'selected' : '') + '" type="button">' + (state.t34ShowAux ? 'ซ่อนเส้นขนาน XY ∥ BC' : 'แสดงเส้นขนาน XY ∥ BC') + '</button>' +
            '<div class="btn-row">' +
              '<button id="btn34Acute" class="action-btn outline" type="button">มุมแหลม</button>' +
              '<button id="btn34Right" class="action-btn outline" type="button">มุมฉาก</button>' +
              '<button id="btn34Obtuse" class="action-btn outline" type="button">มุมป้าน</button>' +
            '</div>' +
          '</div>' +
          '<div class="prompt-tip"><strong>ลากจุดยอดสดๆ:</strong> ใช้นิ้วหรือเมาส์ลากจุด A (เขียว), B (น้ำเงิน), C (ส้ม) เพื่อพิสูจน์ว่าสามเหลี่ยมทุกรูปมีผลรวมมุมภายใน 180° เสมอ</div>';

        document.getElementById('rng34Anim').addEventListener('input', e => {
          state.t34Playing = false;
          state.t34Anim = parseInt(e.target.value, 10) / 100;
          document.getElementById('val34Anim').textContent = Math.round(state.t34Anim * 100) + '%';
          if (state.t34Anim > 0.02) state.t34ShowAux = true;
          rebuildScene();
        });
        document.getElementById('btn34Play').addEventListener('click', () => {
          state.t34ShowAux = true;
          if (state.t34Anim >= 0.99) state.t34Anim = 0;
          state.t34Playing = !state.t34Playing;
          renderPanel();
        });
        document.getElementById('btn34ResetAnim').addEventListener('click', () => {
          state.t34Playing = false;
          state.t34Anim = 0;
          refreshAll(true);
        });
        document.getElementById('btn34ToggleAux').addEventListener('click', () => {
          state.t34ShowAux = !state.t34ShowAux;
          refreshAll(true);
        });
        document.getElementById('btn34Acute').addEventListener('click', () => {
          state.triA = { x: 0.3, y: 2.3 };
          state.triB = { x: -3.0, y: -1.8 };
          state.triC = { x: 3.0, y: -1.8 };
          refreshAll(true);
        });
        document.getElementById('btn34Right').addEventListener('click', () => {
          state.triA = { x: -2.8, y: 2.2 };
          state.triB = { x: -2.8, y: -1.8 };
          state.triC = { x: 3.2, y: -1.8 };
          refreshAll(true);
        });
        document.getElementById('btn34Obtuse').addEventListener('click', () => {
          state.triA = { x: 2.7, y: 1.8 };
          state.triB = { x: -3.5, y: -1.8 };
          state.triC = { x: 1.1, y: -1.8 };
          refreshAll(true);
        });
      }
      return;
    }

    // STEP 2: QUIZ (ทายมุม)
    if (state.step === 'quiz') {
      const q = getCurrentQuizData();
      body.innerHTML =
        '<div class="quiz-card">' +
          '<div class="quiz-q">' + q.prompt + '</div>' +
          '<div class="quiz-input-row">' +
            '<input id="inpQuizAns" class="quiz-input" type="number" inputmode="numeric" placeholder="พิมพ์คำตอบ (องศา)" />' +
            '<button id="btnCheckQuiz" class="action-btn primary" style="flex:0 0 auto;min-width:74px;" type="button">ตรวจ</button>' +
          '</div>' +
          '<div id="quizFeedback" class="quiz-feedback">' + state.quizFeedback + '</div>' +
          '<div class="btn-row">' +
            '<button id="btnToggleReveal" class="action-btn amber" type="button">' + (state.quizRevealed ? 'ซ่อนค่ามุม (Space / R)' : 'เฉลยค่ามุม (Space / R)') + '</button>' +
            '<button id="btnRandomQuiz" class="action-btn outline" type="button">สุ่มโจทย์ใหม่</button>' +
          '</div>' +
          (state.quizRevealed
            ? '<div class="quiz-answer-box"><strong>เฉลยละเอียด:</strong><div id="quizSolMath" style="margin-top:6px;"></div></div>'
            : '') +
        '</div>' +
        '<div class="prompt-tip">' + q.thinkQ + '</div>';

      if (state.quizRevealed) {
        renderLatex(document.getElementById('quizSolMath'), q.solutionLatex, false);
      }

      document.getElementById('btnCheckQuiz').addEventListener('click', () => {
        const val = parseInt(document.getElementById('inpQuizAns').value, 10);
        const fb = document.getElementById('quizFeedback');
        if (isNaN(val)) {
          state.quizFeedback = 'กรุณากรอกตัวเลของศา';
          fb.style.color = 'var(--amber)';
          fb.textContent = state.quizFeedback;
          return;
        }
        if (val === q.answer) {
          state.quizFeedback = 'ถูกต้อง! คำตอบคือ ' + q.answer + '°';
          state.quizRevealed = true;
          refreshAll(true);
          showToast('เยี่ยมมาก! ตอบถูกต้อง ' + q.answer + '°');
        } else {
          state.quizFeedback = 'ยังไม่ถูก ลองสังเกตสมบัติของเส้นขนานอีกครั้งนะ';
          fb.style.color = 'var(--red)';
          fb.textContent = state.quizFeedback;
        }
      });
      document.getElementById('btnToggleReveal').addEventListener('click', toggleQuizReveal);
      document.getElementById('btnRandomQuiz').addEventListener('click', randomizeQuiz);
      return;
    }

    // STEP 3: PROOF (สรุป/พิสูจน์ทีละขั้น)
    const pData = getProofSteps();
    let stepsHtml = '';
    pData.steps.forEach((st, idx) => {
      const unlocked = idx <= state.proofStep;
      const current = idx === state.proofStep;
      stepsHtml +=
        '<div class="proof-step-item ' + (unlocked ? 'unlocked ' : '') + (current ? 'current' : '') + '">' +
          '<div class="proof-step-num">' + st.title + '</div>' +
          '<div class="proof-step-text">' + st.html + '</div>' +
        '</div>';
    });

    body.innerHTML =
      '<div class="proof-box">' +
        stepsHtml +
        '<div class="btn-row">' +
          '<button id="btnProofPrev" class="action-btn outline" type="button"' + (state.proofStep <= 0 ? ' disabled' : '') + '>ขั้นก่อนหน้า</button>' +
          '<button id="btnProofNext" class="action-btn primary" type="button">' + (state.proofStep < pData.steps.length - 1 ? 'ขั้นถัดไป' : 'เริ่มพิสูจน์ใหม่') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="theorem-card">' +
        '<div class="theorem-title">สรุปทฤษฎีบท (สสวท.)</div>' +
        '<div>' + pData.theorem + '</div>' +
      '</div>';

    document.getElementById('btnProofPrev').addEventListener('click', () => {
      if (state.proofStep > 0) {
        state.proofStep -= 1;
        applyProofSceneSync();
        refreshAll(true);
      }
    });
    document.getElementById('btnProofNext').addEventListener('click', () => {
      if (state.proofStep < pData.steps.length - 1) {
        state.proofStep += 1;
      } else {
        state.proofStep = 0;
      }
      applyProofSceneSync();
      refreshAll(true);
    });
  }

  function refreshAll(rerenderPanel) {
    rebuildScene();
    if (rerenderPanel) renderPanel();
  }

  /* =====================================================================
     8. POINTER / TOUCH INTERACTION (ORBIT + ZOOM + 3D HANDLE DRAG)
  ===================================================================== */
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); // XZ plane y=0
  const hitPoint = new THREE.Vector3();

  let activePointers = new Map();
  let draggingHandle = null;
  let isOrbiting = false;
  let lastPointer = { x: 0, y: 0 };
  let lastPinchDist = 0;

  function getNDC(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function pickHandle(clientX, clientY) {
    getNDC(clientX, clientY);
    raycaster.setFromCamera(pointerNDC, camera);
    const meshes = dragHandles.map(h => h.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      return dragHandles.find(h => h.mesh === hits[0].object) || null;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', e => {
    if (state.penActive) return;
    canvas.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      const hit = pickHandle(e.clientX, e.clientY);
      if (hit) {
        draggingHandle = hit;
        canvas.classList.add('dragging');
      } else if (!state.cameraLocked) {
        isOrbiting = true;
        lastPointer = { x: e.clientX, y: e.clientY };
        canvas.classList.add('dragging');
      }
    } else if (activePointers.size === 2) {
      draggingHandle = null;
      isOrbiting = false;
      const pts = Array.from(activePointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (state.penActive) return;
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        const delta = (lastPinchDist - dist) * 0.035;
        camCtrl.goalRadius = clamp(camCtrl.goalRadius + delta, 7.2, 24);
      }
      lastPinchDist = dist;
      return;
    }

    if (draggingHandle) {
      getNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
        draggingHandle.onDrag(hitPoint.x, -hitPoint.z);
        // Update slider readouts in panel if visible
        if (state.step === 'explore') {
          const r31 = document.getElementById('rng31Trans');
          if (r31) { r31.value = state.t31TransDeg; document.getElementById('val31Trans').textContent = state.t31TransDeg + '°'; }
          const t31 = document.getElementById('rng31Tilt');
          if (t31) { t31.value = state.t31TiltDeg; document.getElementById('val31Tilt').textContent = state.t31TiltDeg === 0 ? '0° (ขนาน)' : (state.t31TiltDeg > 0 ? '+' : '') + state.t31TiltDeg + '°'; }
          const r32 = document.getElementById('rng32Trans');
          if (r32) { r32.value = state.t32TransDeg; document.getElementById('val32Trans').textContent = state.t32TransDeg + '°'; }
          const r33 = document.getElementById('rng33Trans');
          if (r33) { r33.value = state.t33TransDeg; document.getElementById('val33Trans').textContent = state.t33TransDeg + '°'; }
        }
      }
      return;
    }

    if (isOrbiting && !state.cameraLocked) {
      const dx = e.clientX - lastPointer.x;
      const dy = e.clientY - lastPointer.y;
      lastPointer = { x: e.clientX, y: e.clientY };
      camCtrl.goalTheta -= dx * 0.0075;
      camCtrl.goalPhi = clamp(camCtrl.goalPhi - dy * 0.0075, 0.001, 1.38);
      return;
    }

    // Hover feedback
    const hover = pickHandle(e.clientX, e.clientY);
    canvas.classList.toggle('hover-handle', !!hover);
  });

  function endPointer(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = 0;
    if (activePointers.size === 0) {
      draggingHandle = null;
      isOrbiting = false;
      canvas.classList.remove('dragging');
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', e => {
    if (state.penActive) return;
    e.preventDefault();
    camCtrl.goalRadius = clamp(camCtrl.goalRadius + e.deltaY * 0.008, 7.2, 24);
  }, { passive: false });

  /* =====================================================================
     9. PEN ANNOTATION OVERLAY CANVAS
  ===================================================================== */
  const drawCanvas = document.getElementById('drawCanvas');
  const drawCtx = drawCanvas.getContext('2d');
  let isDrawing = false;
  let lastDrawPt = null;

  function resizeDrawCanvas() {
    const rect = drawCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    drawCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    drawCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
  }

  drawCanvas.addEventListener('pointerdown', e => {
    if (!state.penActive) return;
    drawCanvas.setPointerCapture(e.pointerId);
    isDrawing = true;
    const rect = drawCanvas.getBoundingClientRect();
    lastDrawPt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });

  drawCanvas.addEventListener('pointermove', e => {
    if (!state.penActive || !isDrawing || !lastDrawPt) return;
    const rect = drawCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    drawCtx.strokeStyle = state.penColor;
    drawCtx.lineWidth = 4;
    drawCtx.beginPath();
    drawCtx.moveTo(lastDrawPt.x, lastDrawPt.y);
    drawCtx.lineTo(x, y);
    drawCtx.stroke();
    lastDrawPt = { x: x, y: y };
  });

  function endDraw() {
    isDrawing = false;
    lastDrawPt = null;
  }
  drawCanvas.addEventListener('pointerup', endDraw);
  drawCanvas.addEventListener('pointercancel', endDraw);

  function clearPenStrokes() {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  }

  /* =====================================================================
     10. UI EVENT WIRING (TABS, STEPS, CAMERA, THEME, FONT, FULLSCREEN)
  ===================================================================== */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const btn = document.getElementById('btnTheme');
    btn.textContent = state.theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    try {
      localStorage.setItem('kru-do-math:theme', state.theme);
    } catch (e) {}
    buildStageBoard();
    rebuildScene();
  }

  function applyFontScale() {
    document.documentElement.style.setProperty('--ui-scale', String(FONT_SCALES[state.fontScaleIdx]));
    document.getElementById('btnFontScale').textContent = FONT_LABELS[state.fontScaleIdx];
    try {
      localStorage.setItem('krudomath_parallel_font', String(state.fontScaleIdx));
    } catch (e) {}
  }

  function updateCameraButtons() {
    document.getElementById('cam3D').classList.toggle('active', state.cameraMode === '3d');
    document.getElementById('camTop').classList.toggle('active', state.cameraMode === 'top');
    const lockBtn = document.getElementById('camLock');
    lockBtn.classList.toggle('lock-active', state.cameraLocked);
    lockBtn.textContent = state.cameraLocked ? 'ปลดล็อกมุม' : 'ล็อกมุม';
  }

  // Topic Tabs
  document.querySelectorAll('.topic-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      state.quizRevealed = false;
      state.quizFeedback = '';
      state.proofStep = 0;
      state.t32Playing = false;
      state.t33Playing = false;
      state.t34Playing = false;
      document.querySelectorAll('.topic-tab').forEach(b => b.classList.toggle('active', b === btn));
      if (state.step === 'proof') applyProofSceneSync();
      refreshAll(true);
    });
  });

  // Teaching Steps (1. สำรวจ / 2. ทายมุม / 3. สรุป-พิสูจน์)
  document.querySelectorAll('.step-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.step = btn.dataset.step;
      state.quizRevealed = false;
      state.quizFeedback = '';
      state.proofStep = 0;
      if (state.step === 'quiz' && state.tab === '3.1') {
        state.t31TiltDeg = 0;
      }
      if (state.step === 'proof') {
        applyProofSceneSync();
      }
      refreshAll(true);
    });
  });

  // Camera Controls
  document.getElementById('cam3D').addEventListener('click', () => setCameraPreset('3d'));
  document.getElementById('camTop').addEventListener('click', () => setCameraPreset('top'));
  document.getElementById('camLock').addEventListener('click', () => {
    state.cameraLocked = !state.cameraLocked;
    updateCameraButtons();
    showToast(state.cameraLocked ? 'ล็อกมุมกล้องแล้ว (ลากจุดได้สะดวก)' : 'ปลดล็อกมุมกล้องแล้ว');
  });
  document.getElementById('camReset').addEventListener('click', () => {
    state.cameraLocked = false;
    state.t31TiltDeg = 0;
    state.t32Anim = 0; state.t32Playing = false;
    state.t33Anim = 0; state.t33Playing = false;
    state.t34Anim = 0; state.t34Playing = false;
    setCameraPreset('3d');
    refreshAll(true);
    showToast('รีเซ็ตมุมกล้องและฉากแล้ว');
  });

  // Panel Collapse / Expand
  document.getElementById('btnHidePanel').addEventListener('click', () => {
    state.panelCollapsed = true;
    document.getElementById('controlPanel').classList.add('collapsed');
    document.getElementById('btnShowPanel').classList.add('visible');
    camCtrl.goalTarget.x = getIdealTargetX();
  });
  document.getElementById('btnShowPanel').addEventListener('click', () => {
    state.panelCollapsed = false;
    document.getElementById('controlPanel').classList.remove('collapsed');
    document.getElementById('btnShowPanel').classList.remove('visible');
    camCtrl.goalTarget.x = getIdealTargetX();
  });

  // Pen Mode
  document.getElementById('btnPen').addEventListener('click', () => {
    state.penActive = !state.penActive;
    document.getElementById('btnPen').classList.toggle('pen-active', state.penActive);
    drawCanvas.classList.toggle('drawing-enabled', state.penActive);
    document.getElementById('penBar').classList.toggle('visible', state.penActive);
    showToast(state.penActive ? 'เปิดโหมดปากกา: ขีดเขียนทับฉาก 3D ได้เลย' : 'ปิดโหมดปากกา (หมุนฉาก 3D ได้ปกติ)');
  });

  document.querySelectorAll('.pen-swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      state.penColor = sw.dataset.color;
      document.querySelectorAll('.pen-swatch').forEach(b => b.classList.toggle('active', b === sw));
    });
  });
  document.getElementById('btnClearPen').addEventListener('click', () => {
    clearPenStrokes();
    showToast('ล้างเส้นปากกาแล้ว');
  });

  // Theme, Font Scale, Fullscreen
  document.getElementById('btnTheme').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme();
  });

  document.getElementById('btnFontScale').addEventListener('click', () => {
    state.fontScaleIdx = (state.fontScaleIdx + 1) % FONT_SCALES.length;
    applyFontScale();
    showToast('ขนาดตัวอักษร: ' + ['ปกติ', 'ใหญ่', 'จอทีวีห้องเรียน'][state.fontScaleIdx]);
  });

  document.getElementById('btnFullscreen').addEventListener('click', () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {
          showToast('เบราว์เซอร์จำกัดโหมดเต็มจอในกรอบแสดงผลนี้');
        });
      } else {
        document.exitFullscreen().catch(() => {});
      }
    } catch (err) {
      showToast('ไม่สามารถสลับโหมดเต็มจอได้ในขณะนี้');
    }
  });

  // Keyboard Shortcuts (Space / R to reveal or hide quiz angle)
  window.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
      if (state.step === 'quiz') {
        e.preventDefault();
        toggleQuizReveal();
      } else if (e.code === 'Space') {
        if (state.tab === '3.2') {
          e.preventDefault();
          if (state.t32Anim >= 0.99) state.t32Anim = 0;
          state.t32Playing = !state.t32Playing;
          renderPanel();
        } else if (state.tab === '3.3') {
          e.preventDefault();
          if (state.t33Anim >= 0.99) state.t33Anim = 0;
          state.t33Playing = !state.t33Playing;
          renderPanel();
        } else if (state.tab === '3.4') {
          e.preventDefault();
          state.t34ShowAux = true;
          if (state.t34Anim >= 0.99) state.t34Anim = 0;
          state.t34Playing = !state.t34Playing;
          renderPanel();
        }
      }
    }
  });

  /* =====================================================================
     11. RESIZE & ANIMATION LOOP
  ===================================================================== */
  let viewWidth=0,viewHeight=0;
  function handleResize() {
    const wrap = canvas.parentElement;
    const w = wrap.clientWidth || window.innerWidth;
    const h = wrap.clientHeight || window.innerHeight;
    viewWidth=w; viewHeight=h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = Math.min(1, camera.aspect / 1.22);
    camera.updateProjectionMatrix();
    resizeDrawCanvas();
  }
  window.addEventListener('resize', handleResize);
  const header = document.querySelector('.topbar');
  const resizeObserver = new ResizeObserver(() => {
    canvas.closest(".stage-wrap").style.top = header.offsetHeight+'px';
    if (canvas.clientWidth!==viewWidth || canvas.clientHeight!==viewHeight) handleResize();
  });
  resizeObserver.observe(header);
  resizeObserver.observe(canvas.parentElement);

  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Advance active 3D proof animations
    let needRebuild = false;
    if (state.tab === '3.2' && state.t32Playing) {
      state.t32Anim = Math.min(1, state.t32Anim + dt * 0.55);
      needRebuild = true;
      const r = document.getElementById('rng32Anim');
      const v = document.getElementById('val32Anim');
      if (r) r.value = String(Math.round(state.t32Anim * 100));
      if (v) v.textContent = Math.round(state.t32Anim * 180) + '°';
      if (state.t32Anim >= 1) {
        state.t32Playing = false;
        if (state.step === 'explore') renderPanel();
      }
    }
    if (state.tab === '3.3' && state.t33Playing) {
      state.t33Anim = Math.min(1, state.t33Anim + dt * 0.62);
      needRebuild = true;
      const r = document.getElementById('rng33Anim');
      const v = document.getElementById('val33Anim');
      if (r) r.value = String(Math.round(state.t33Anim * 100));
      if (v) v.textContent = Math.round(state.t33Anim * 100) + '%';
      if (state.t33Anim >= 1) {
        state.t33Playing = false;
        if (state.step === 'explore') renderPanel();
      }
    }
    if (state.tab === '3.4' && state.t34Playing) {
      state.t34Anim = Math.min(1, state.t34Anim + dt * 0.52);
      needRebuild = true;
      const r = document.getElementById('rng34Anim');
      const v = document.getElementById('val34Anim');
      if (r) r.value = String(Math.round(state.t34Anim * 100));
      if (v) v.textContent = Math.round(state.t34Anim * 100) + '%';
      if (state.t34Anim >= 1) {
        state.t34Playing = false;
        if (state.step === 'explore') renderPanel();
      }
    }

    if (needRebuild) rebuildScene();

    updateCameraFromSpherical();
    renderer.render(scene, camera);
    syncLabelDom();
  }

  /* =====================================================================
     12. INITIALIZATION
  ===================================================================== */
  applyFontScale();
  applyTheme();
  updateCameraButtons();
  handleResize();
  renderPanel();
  requestAnimationFrame(animate);
  window.addEventListener('load', () => {
    labelDomMap.forEach(entry => { entry.latex = ''; });
    refreshAll(true);
  });
})();

window.KruChapterReady = true;
