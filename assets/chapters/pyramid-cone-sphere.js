(function () {
  'use strict';

  // ---------- Safe Storage ----------
  function safeGetStorage(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage restrictions
    }
  }

  // ---------- Toast Helper ----------
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  // ---------- KaTeX Helper ----------
  function prettyTexFallback(tex) {
    let s = String(tex || '');
    s = s.replace(/\\text\{([^}]*)\}/g, '$1');
    s = s.replace(/\\left\(|\\right\)/g, (m) => m.includes('(') ? '(' : ')');
    s = s.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1/$2)');
    s = s.replace(/\\sqrt\{([^}]*)\}/g, '√($1)');
    s = s.replace(/\\ell/g, 'ℓ')
         .replace(/\\pi/g, 'π')
         .replace(/\\times/g, '×')
         .replace(/\\approx/g, '≈')
         .replace(/\^2/g, '²')
         .replace(/\^3/g, '³')
         .replace(/_\{([^}]*)\}/g, '($1)');
    return s;
  }

  function renderTex(el, tex, displayMode) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, {
          throwOnError: false,
          displayMode: !!displayMode
        });
        return;
      } catch (e) {
        // fallback to readable math text
      }
    }
    el.textContent = prettyTexFallback(tex);
  }

  function texHtml(tex, displayMode) {
    if (window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(tex, {
          throwOnError: false,
          displayMode: !!displayMode
        });
      } catch (e) {
        return prettyTexFallback(tex);
      }
    }
    return prettyTexFallback(tex);
  }

  function fmtNum(n, digits) {
    const d = typeof digits === 'number' ? digits : 2;
    if (!Number.isFinite(n)) return '0';
    const rounded = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
      return String(Math.round(rounded));
    }
    return rounded.toFixed(d).replace(/\.?0+$/, '');
  }

  // ---------- App State ----------
  const state = {
    topic: 'pyramid', // 'pyramid' | 'cone' | 'sphere'
    step: 'explore',  // 'explore' | 'predict' | 'summary'
    dark: document.documentElement.dataset.theme === 'dark',
    fontStep: Number(safeGetStorage('kd_m3t2c3_font', '0')) || 0,
    piMode: '3.14',   // '3.14' | '22/7'
    revealed: false,
    showLabels: true,
    camLocked: false,
    camPreset: 'iso',
    panelCollapsed: false,
    penActive: false,
    penColor: '#E11D48',

    // Pyramid (Square base side a, height h)
    pyrA: 6,
    pyrH: 4,
    pyrUnfold: 0, // 0..1
    pyrShowTri: true,
    pyrShowPrism: false,
    pyrCups: 1, // 0..3
    pyrCupsTarget: 1,

    // Cone (radius r, height h)
    coneR: 3,
    coneH: 4,
    coneUnfold: 0, // 0..1
    coneShowTri: true,
    coneShowCyl: false,
    coneCups: 1, // 0..3
    coneCupsTarget: 1,

    // Sphere (radius r)
    sphR: 3,
    sphCut: 0, // 0..1
    sphShowGreat: true,
    sphShowFour: false,
    sphShowCyl: false
  };

  const {PRESETS} = lessonData();

  function getPiVal() {
    return state.piMode === '22/7' ? (22 / 7) : 3.14;
  }

  // ---------- Three.js Setup ----------
  const canvas = document.getElementById('threeCanvas');
  const labelsLayer = document.getElementById('labelsLayer');

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const orbit = {
    theta: 0.72,
    phi: 1.08,
    radius: 17,
    targetTheta: 0.72,
    targetPhi: 1.08,
    targetRadius: 17,
    targetCenter: new THREE.Vector3(0, 2.2, 0),
    center: new THREE.Vector3(0, 2.2, 0)
  };

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.68);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.78);
  dirLight.position.set(10, 18, 12);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
  rimLight.position.set(-12, 8, -10);
  scene.add(rimLight);

  // Subtle Grid Helper
  let gridHelper = new THREE.GridHelper(28, 28, 0x94a3b8, 0xcbd5e1);
  gridHelper.position.y = -0.02;
  gridHelper.material.opacity = 0.38;
  gridHelper.material.transparent = true;
  scene.add(gridHelper);

  function updateGridTheme() {
    scene.remove(gridHelper);
    gridHelper.geometry.dispose();
    gridHelper.material.dispose();
    const c1 = state.dark ? 0x475569 : 0x94a3b8;
    const c2 = state.dark ? 0x1e293b : 0xcbd5e1;
    gridHelper = new THREE.GridHelper(28, 28, c1, c2);
    gridHelper.position.y = -0.02;
    gridHelper.material.opacity = state.dark ? 0.55 : 0.38;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);
  }

  // Root group for active 3D model
  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  // Active 3D Pinned Labels: [{ pos: Vector3, tex: string, cls: string, el: HTMLElement }]
  let pinnedLabels = [];

  function clearPinnedLabels() {
    pinnedLabels = [];
    labelsLayer.innerHTML = '';
  }

  function addPinnedLabel(x, y, z, tex, cls) {
    const div = document.createElement('div');
    div.className = 'pin-label ' + (cls || '');
    renderTex(div, tex, false);
    labelsLayer.appendChild(div);
    pinnedLabels.push({
      pos: new THREE.Vector3(x, y, z),
      el: div
    });
  }

  function clearGroup(group) {
    while (group.children.length > 0) {
      const obj = group.children[0];
      group.remove(obj);
      if (obj.traverse) {
        obj.traverse((child) => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
      }
    }
  }

  // Helper: Cylinder-based thick line segment between two 3D points
  function makeThickLine(p1, p2, radius, colorHex) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-5) return new THREE.Group();
    const geo = new THREE.CylinderGeometry(radius, radius, len, 12);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.35,
      metalness: 0.1
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  }

  // Helper: Dashed line
  function makeDashedLine(p1, p2, colorHex) {
    const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
    const mat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: 0.28,
      gapSize: 0.16
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    return line;
  }

  // Helper: Right-angle marker at corner O along unit directions u and v
  function makeRightAngleMarker(origin, uDir, vDir, size, colorHex) {
    const p1 = origin.clone().addScaledVector(uDir, size);
    const p2 = p1.clone().addScaledVector(vDir, size);
    const p3 = origin.clone().addScaledVector(vDir, size);
    const geo = new THREE.BufferGeometry().setFromPoints([p1, p2, p3]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex });
    return new THREE.Line(geo, mat);
  }

  // ---------- BUILD 3.1 PYRAMID ----------
  let pyrWaterMesh = null;
  function buildPyramidScene() {
    clearGroup(modelRoot);
    clearPinnedLabels();
    pyrWaterMesh = null;

    const a = state.pyrA;
    const h = state.pyrH;
    const b = a / 2;
    const l = Math.sqrt(h * h + b * b);
    const u = state.pyrUnfold; // 0..1

    const maskVal = (state.step === 'predict' && !state.revealed);

    // Base square on y = 0
    const baseGeo = new THREE.PlaneGeometry(a, a);
    baseGeo.rotateX(-Math.PI / 2);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.36,
      roughness: 0.4,
      side: THREE.DoubleSide
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.01;
    modelRoot.add(baseMesh);

    // Base border wireframe
    const baseEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(a, 0.02, a));
    const baseWire = new THREE.LineSegments(
      baseEdges,
      new THREE.LineBasicMaterial({ color: 0x1d4ed8 })
    );
    baseWire.position.y = 0.01;
    modelRoot.add(baseWire);

    // 4 Triangular Lateral Faces with exact pivot along each base edge
    const alpha = Math.atan2(h, b); // interior dihedral angle
    const foldAngle = (1 - u) * (alpha - Math.PI); // 0 when flat outward, (alpha - pi) when closed

    // Build one local triangle geometry lying flat outward from z=0 to z=+l
    const triShape = new THREE.BufferGeometry();
    const verts = new Float32Array([
      -b, 0, 0,
       b, 0, 0,
       0, 0, l
    ]);
    triShape.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    triShape.computeVertexNormals();

    const triEdgeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-b, 0, 0),
      new THREE.Vector3(b, 0, 0),
      new THREE.Vector3(0, 0, l),
      new THREE.Vector3(-b, 0, 0)
    ]);

    const faceOpacity = (state.pyrShowTri || state.pyrShowPrism) && u < 0.15 ? 0.34 : 0.72;
    const faceMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: faceOpacity,
      roughness: 0.32,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x1e40af });

    for (let i = 0; i < 4; i++) {
      const rotYGroup = new THREE.Group();
      rotYGroup.rotation.y = i * (Math.PI / 2);

      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(0, 0, b);
      pivotGroup.rotation.x = foldAngle;

      const faceMesh = new THREE.Mesh(triShape.clone(), faceMat.clone());
      const faceEdge = new THREE.Line(triEdgeGeo.clone(), edgeMat.clone());
      pivotGroup.add(faceMesh);
      pivotGroup.add(faceEdge);

      // Slant height highlight on front face (i === 0)
      if (i === 0 && (state.pyrShowTri || u > 0.05)) {
        const slLine = makeThickLine(
          new THREE.Vector3(0, 0.03, 0),
          new THREE.Vector3(0, 0.03, l),
          0.055,
          0xd97706
        );
        pivotGroup.add(slLine);
      }

      rotYGroup.add(pivotGroup);
      modelRoot.add(rotYGroup);
    }

    // Right Triangle Inside (h, a/2, l) when not fully unfolded
    if (state.pyrShowTri && u < 0.25) {
      const O = new THREE.Vector3(0, 0.03, 0);
      const Top = new THREE.Vector3(0, h, 0);
      const MidEdge = new THREE.Vector3(0, 0.03, b);

      // Filled translucent right triangle
      const rtGeo = new THREE.BufferGeometry();
      rtGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        0, 0.03, 0,
        0, h, 0,
        0, 0.03, b
      ]), 3));
      rtGeo.computeVertexNormals();
      const rtMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide
      });
      modelRoot.add(new THREE.Mesh(rtGeo, rtMat));

      // Height h (emerald)
      modelRoot.add(makeThickLine(O, Top, 0.06, 0x059669));
      // Half base a/2 (rose)
      modelRoot.add(makeThickLine(O, MidEdge, 0.055, 0xe11d48));
      // Slant height l (amber)
      modelRoot.add(makeThickLine(Top, MidEdge, 0.06, 0xd97706));
      // Right angle marker
      modelRoot.add(makeRightAngleMarker(
        O,
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 1),
        Math.min(0.65, b * 0.25, h * 0.25),
        0x0f172a
      ));

      // Pinned 3D labels
      addPinnedLabel(0, h * 0.52, -0.35, `h = ${fmtNum(h)}`, 'pin-emerald');
      addPinnedLabel(0, 0.35, b * 0.5, `\\frac{a}{2} = ${fmtNum(b)}`, 'pin-rose');
      addPinnedLabel(0.25, h * 0.55, b * 0.58, maskVal ? `\\ell = ?` : `\\ell = ${fmtNum(l)}`, 'pin-amber');
    } else {
      // Base side label & unfolded slant height label
      const apexZ = b + l * Math.cos(foldAngle);
      const apexY = -l * Math.sin(foldAngle);
      addPinnedLabel(0, apexY * 0.55 + 0.35, (b + apexZ) * 0.5, maskVal ? `\\ell = ?` : `\\ell = ${fmtNum(l)}`, 'pin-amber');
    }

    // Base side label
    addPinnedLabel(b + 0.5, 0.2, 0, `a = ${fmtNum(a)}`, 'pin-primary');

    // Prism Volume Comparison (1/3) + Water Simulation
    if (state.pyrShowPrism && u < 0.08) {
      const prismGeo = new THREE.BoxGeometry(a, h, a);
      const prismMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.10,
        roughness: 0.2,
        depthWrite: false
      });
      const prismMesh = new THREE.Mesh(prismGeo, prismMat);
      prismMesh.position.y = h / 2;
      modelRoot.add(prismMesh);

      const prismWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(prismGeo),
        new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.65 })
      );
      prismWire.position.y = h / 2;
      modelRoot.add(prismWire);

      // Water volume inside prism
      const fillRatio = Math.max(0, Math.min(1, state.pyrCups / 3));
      if (fillRatio > 0.005) {
        const wh = Math.max(0.05, h * fillRatio);
        const waterGeo = new THREE.BoxGeometry(a - 0.08, wh, a - 0.08);
        const waterMat = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.42,
          roughness: 0.15,
          metalness: 0.1,
          depthWrite: false
        });
        pyrWaterMesh = new THREE.Mesh(waterGeo, waterMat);
        pyrWaterMesh.position.y = wh / 2 + 0.02;
        modelRoot.add(pyrWaterMesh);
      }

      // 1/3, 2/3, 3/3 level ticks on corner
      for (let k = 1; k <= 3; k++) {
        const yTick = (h * k) / 3;
        modelRoot.add(makeDashedLine(
          new THREE.Vector3(-b, yTick, b),
          new THREE.Vector3(b, yTick, b),
          0x0284c7
        ));
      }
      addPinnedLabel(-b - 0.7, (h * Math.max(0.3, state.pyrCups)) / 3, b, `\\frac{${fmtNum(state.pyrCups, 1)}}{3} V_{\\text{ปริซึม}}`, 'pin-primary');
    }
  }

  // ---------- BUILD 3.2 CONE ----------
  let coneWaterMesh = null;
  function buildConeScene() {
    clearGroup(modelRoot);
    clearPinnedLabels();
    coneWaterMesh = null;

    const r = state.coneR;
    const h = state.coneH;
    const l = Math.sqrt(r * r + h * h);
    const t = state.coneUnfold; // 0..1
    const maskVal = (state.step === 'predict' && !state.revealed);

    // Base Circle: centered at (0, 0, 0) when closed, slides smoothly to (0, 0, +2r) when unfolded so it touches the sector rim at (0, 0, +r) with zero overlap
    const baseZ = 2 * r * t;
    const baseGeo = new THREE.CircleGeometry(r, 64);
    baseGeo.rotateX(-Math.PI / 2);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.36,
      roughness: 0.4,
      side: THREE.DoubleSide
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(0, 0.01, baseZ);
    modelRoot.add(baseMesh);

    // Base circle rim line
    const rimPts = [];
    for (let i = 0; i <= 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      rimPts.push(new THREE.Vector3(r * Math.cos(ang), 0.02, baseZ + r * Math.sin(ang)));
    }
    modelRoot.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(rimPts),
      new THREE.LineBasicMaterial({ color: 0x1d4ed8 })
    ));

    // Isometric Unfolding Lateral Surface of Cone -> Circular Sector of radius l and arc 2*pi*r
    const R = r + (l - r) * t;
    const Phi = (2 * Math.PI * r) / R; // preserves arc length 2*pi*r exactly
    const H = Math.sqrt(Math.max(0, l * l - R * R));
    const segU = 18;
    const segV = 64;

    const positions = [];
    const indices = [];
    for (let iu = 0; iu <= segU; iu++) {
      const uFrac = iu / segU;
      for (let iv = 0; iv <= segV; iv++) {
        const vFrac = (iv / segV) - 0.5;
        const psi = vFrac * Phi;
        const x = uFrac * R * Math.sin(psi);
        const y = (1 - uFrac) * H + 0.02;
        const z = uFrac * R * Math.cos(psi) - (R - r);
        positions.push(x, y, z);
      }
    }
    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const aIdx = iu * (segV + 1) + iv;
        const bIdx = (iu + 1) * (segV + 1) + iv;
        const cIdx = (iu + 1) * (segV + 1) + (iv + 1);
        const dIdx = iu * (segV + 1) + (iv + 1);
        indices.push(aIdx, bIdx, dIdx);
        indices.push(bIdx, cIdx, dIdx);
      }
    }
    const latGeo = new THREE.BufferGeometry();
    latGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    latGeo.setIndex(indices);
    latGeo.computeVertexNormals();

    const coneOpacity = (state.coneShowTri || state.coneShowCyl) && t < 0.15 ? 0.34 : 0.74;
    const latMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: coneOpacity,
      roughness: 0.3,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    modelRoot.add(new THREE.Mesh(latGeo, latMat));

    // Sector outline edges (two straight slant edges + outer arc)
    const apexPt = new THREE.Vector3(0, H + 0.03, -(R - r));
    const edgeLeftPt = new THREE.Vector3(R * Math.sin(-Phi / 2), 0.03, R * Math.cos(-Phi / 2) - (R - r));
    const edgeRightPt = new THREE.Vector3(R * Math.sin(Phi / 2), 0.03, R * Math.cos(Phi / 2) - (R - r));

    modelRoot.add(makeThickLine(apexPt, edgeRightPt, 0.045, 0xd97706));
    if (t > 0.02) {
      modelRoot.add(makeThickLine(apexPt, edgeLeftPt, 0.045, 0xd97706));
      const arcPts = [];
      for (let iv = 0; iv <= segV; iv++) {
        const psi = ((iv / segV) - 0.5) * Phi;
        arcPts.push(new THREE.Vector3(R * Math.sin(psi), 0.03, R * Math.cos(psi) - (R - r)));
      }
      modelRoot.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(arcPts),
        new THREE.LineBasicMaterial({ color: 0x1e40af })
      ));
    }

    // Right Triangle Inside (r, h, l)
    if (state.coneShowTri && t < 0.15) {
      const O = new THREE.Vector3(0, 0.03, 0);
      const Top = new THREE.Vector3(0, h, 0);
      const RimX = new THREE.Vector3(r, 0.03, 0);

      const rtGeo = new THREE.BufferGeometry();
      rtGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        0, 0.03, 0,
        0, h, 0,
        r, 0.03, 0
      ]), 3));
      rtGeo.computeVertexNormals();
      modelRoot.add(new THREE.Mesh(rtGeo, new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide
      })));

      modelRoot.add(makeThickLine(O, Top, 0.06, 0x059669));
      modelRoot.add(makeThickLine(O, RimX, 0.055, 0xe11d48));
      modelRoot.add(makeThickLine(Top, RimX, 0.06, 0xd97706));
      modelRoot.add(makeRightAngleMarker(
        O,
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(1, 0, 0),
        Math.min(0.65, r * 0.25, h * 0.25),
        0x0f172a
      ));

      addPinnedLabel(-0.35, h * 0.52, 0, `h = ${fmtNum(h)}`, 'pin-emerald');
      addPinnedLabel(r * 0.52, 0.35, 0.25, `r = ${fmtNum(r)}`, 'pin-rose');
      addPinnedLabel(r * 0.56 + 0.35, h * 0.55, 0, maskVal ? `\\ell = ?` : `\\ell = ${fmtNum(l)}`, 'pin-amber');
    } else {
      // Labels when unfolded
      const midEdge = apexPt.clone().add(edgeRightPt).multiplyScalar(0.5);
      addPinnedLabel(midEdge.x + 0.3, midEdge.y + 0.4, midEdge.z, maskVal ? `\\ell = ?` : `\\ell = ${fmtNum(l)}`, 'pin-amber');
      addPinnedLabel(0, 0.35, baseZ, `r = ${fmtNum(r)}`, 'pin-rose');
      if (t > 0.6) {
        addPinnedLabel(0, 0.35, r - 0.5, `\\text{โค้ง} = 2\\pi r`, 'pin-primary');
      }
    }

    // Cylinder Volume Comparison (1/3) + Water Simulation
    if (state.coneShowCyl && t < 0.08) {
      const cylGeo = new THREE.CylinderGeometry(r, r, h, 48, 1, false);
      const cylMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.11,
        roughness: 0.2,
        depthWrite: false
      });
      const cylMesh = new THREE.Mesh(cylGeo, cylMat);
      cylMesh.position.y = h / 2;
      modelRoot.add(cylMesh);

      // Top & bottom rings of cylinder
      const topRingPts = [];
      for (let i = 0; i <= 64; i++) {
        const ang = (i / 64) * Math.PI * 2;
        topRingPts.push(new THREE.Vector3(r * Math.cos(ang), h, r * Math.sin(ang)));
      }
      modelRoot.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(topRingPts),
        new THREE.LineBasicMaterial({ color: 0x0284c7 })
      ));

      // Vertical guide lines
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2;
        modelRoot.add(makeDashedLine(
          new THREE.Vector3(r * Math.cos(ang), 0, r * Math.sin(ang)),
          new THREE.Vector3(r * Math.cos(ang), h, r * Math.sin(ang)),
          0x0284c7
        ));
      }

      // Water volume
      const fillRatio = Math.max(0, Math.min(1, state.coneCups / 3));
      if (fillRatio > 0.005) {
        const wh = Math.max(0.05, h * fillRatio);
        const wGeo = new THREE.CylinderGeometry(r - 0.06, r - 0.06, wh, 48);
        const wMat = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.42,
          roughness: 0.15,
          depthWrite: false
        });
        coneWaterMesh = new THREE.Mesh(wGeo, wMat);
        coneWaterMesh.position.y = wh / 2 + 0.02;
        modelRoot.add(coneWaterMesh);
      }

      addPinnedLabel(-r - 0.8, (h * Math.max(0.3, state.coneCups)) / 3, 0, `\\frac{${fmtNum(state.coneCups, 1)}}{3} V_{\\text{ทรงกระบอก}}`, 'pin-primary');
    }
  }

  // ---------- BUILD 3.3 SPHERE ----------
  function buildSphereScene() {
    clearGroup(modelRoot);
    clearPinnedLabels();

    const r = state.sphR;
    const cut = state.sphCut; // 0..1
    const centerY = r + 0.05;
    const splitOffset = cut * r * 0.95;

    const sphereOpacity = (state.sphShowGreat || state.sphShowCyl) ? 0.56 : 0.86;
    const sphMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: sphereOpacity,
      roughness: 0.25,
      metalness: 0.08,
      side: THREE.DoubleSide
    });

    // Bottom Hemisphere
    const botGeo = new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const botMesh = new THREE.Mesh(botGeo, sphMat);
    botMesh.position.y = centerY;
    modelRoot.add(botMesh);

    // Top Hemisphere (lifts up when cut > 0)
    const topGeo = new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const topMesh = new THREE.Mesh(topGeo, sphMat.clone());
    topMesh.position.y = centerY + splitOffset;
    modelRoot.add(topMesh);

    // Equator / Great Circle Plane (pi * r^2)
    if (state.sphShowGreat || cut > 0.05) {
      const gcGeo = new THREE.CircleGeometry(r, 64);
      gcGeo.rotateX(-Math.PI / 2);
      const gcMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.45,
        roughness: 0.35,
        side: THREE.DoubleSide
      });
      const gcMesh = new THREE.Mesh(gcGeo, gcMat);
      gcMesh.position.y = centerY;
      modelRoot.add(gcMesh);

      // Rim of great circle
      const gcPts = [];
      for (let i = 0; i <= 64; i++) {
        const ang = (i / 64) * Math.PI * 2;
        gcPts.push(new THREE.Vector3(r * Math.cos(ang), centerY + 0.02, r * Math.sin(ang)));
      }
      modelRoot.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(gcPts),
        new THREE.LineBasicMaterial({ color: 0xd97706 })
      ));

      // Radius line r on great circle
      const O = new THREE.Vector3(0, centerY + 0.03, 0);
      const Rim = new THREE.Vector3(r, centerY + 0.03, 0);
      modelRoot.add(makeThickLine(O, Rim, 0.06, 0xe11d48));

      // Center dot
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xe11d48 })
      );
      dot.position.copy(O);
      modelRoot.add(dot);

      addPinnedLabel(r * 0.52, centerY + 0.45, 0.25, `r = ${fmtNum(r)}`, 'pin-rose sphere-radius');
      addPinnedLabel(-r * 0.45, centerY + 0.35, r * 0.35, `\\text{วงกลมใหญ่} = \\pi r^2`, 'pin-amber sphere-equator');
    } else {
      const O = new THREE.Vector3(0, centerY, 0);
      const Rim = new THREE.Vector3(r, centerY, 0);
      modelRoot.add(makeThickLine(O, Rim, 0.055, 0xe11d48));
      addPinnedLabel(r * 0.55, centerY + 0.4, 0, `r = ${fmtNum(r)}`, 'pin-rose');
    }

    // 4 Great Circles Surface Area Visual (4 * pi * r^2)
    if (state.sphShowFour) {
      const gap = r * 2.25;
      const startX = -1.5 * gap;
      const zRow = r + 1.8 + r;
      for (let i = 0; i < 4; i++) {
        const cx = startX + i * gap;
        const cGeo = new THREE.CircleGeometry(r, 48);
        cGeo.rotateX(-Math.PI / 2);
        const cMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide
        });
        const cMesh = new THREE.Mesh(cGeo, cMat);
        cMesh.position.set(cx, 0.03, zRow);
        modelRoot.add(cMesh);

        const ringPts = [];
        for (let k = 0; k <= 48; k++) {
          const ang = (k / 48) * Math.PI * 2;
          ringPts.push(new THREE.Vector3(cx + r * Math.cos(ang), 0.05, zRow + r * Math.sin(ang)));
        }
        modelRoot.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(ringPts),
          new THREE.LineBasicMaterial({ color: 0xb45309 })
        ));
      }
      addPinnedLabel(0, 0.5, zRow, `\\text{พื้นที่ผิวทรงกลม} = 4 \\times \\pi r^2`, 'pin-amber');
    }

    // Circumscribed Cylinder (radius r, height 2r) -> Volume comparison 2/3
    if (state.sphShowCyl) {
      const cylH = 2 * r;
      const cylGeo = new THREE.CylinderGeometry(r, r, cylH, 48, 1, false);
      const cylMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.12,
        roughness: 0.2,
        depthWrite: false
      });
      const cylMesh = new THREE.Mesh(cylGeo, cylMat);
      cylMesh.position.y = centerY;
      modelRoot.add(cylMesh);

      // Top & bottom rings
      [0.05, 0.05 + cylH].forEach((yy) => {
        const pts = [];
        for (let i = 0; i <= 64; i++) {
          const ang = (i / 64) * Math.PI * 2;
          pts.push(new THREE.Vector3(r * Math.cos(ang), yy, r * Math.sin(ang)));
        }
        modelRoot.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: 0x0284c7 })
        ));
      });

      // Water level at 2/3 of cylinder height (exact sphere volume)
      const waterH = (2 / 3) * cylH;
      const wGeo = new THREE.CylinderGeometry(r - 0.06, r - 0.06, waterH, 48);
      const wMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.28,
        roughness: 0.15,
        depthWrite: false
      });
      const wMesh = new THREE.Mesh(wGeo, wMat);
      wMesh.position.y = 0.05 + waterH / 2;
      modelRoot.add(wMesh);

      // Height 2r marker on side
      modelRoot.add(makeThickLine(
        new THREE.Vector3(-r - 0.45, 0.05, 0),
        new THREE.Vector3(-r - 0.45, 0.05 + cylH, 0),
        0.045,
        0x059669
      ));
      addPinnedLabel(-r - 1.0, centerY, 0, `h = 2r = ${fmtNum(cylH)}`, 'pin-emerald');
      addPinnedLabel(r + 1.0, 0.05 + waterH, 0, `V_{\\text{ทรงกลม}} = \\frac{2}{3} V_{\\text{ทรงกระบอก}}`, 'pin-primary');
    }
  }

  function rebuildScene() {
    if (state.topic === 'pyramid') {
      buildPyramidScene();
    } else if (state.topic === 'cone') {
      buildConeScene();
    } else {
      buildSphereScene();
    }
    updateHUD();
  }

  // ---------- Calculations ----------
  function getMetrics() {
    const pi = getPiVal();
    if (state.topic === 'pyramid') {
      const a = state.pyrA;
      const h = state.pyrH;
      const b = a / 2;
      const l = Math.sqrt(h * h + b * b);
      const baseArea = a * a;
      const latArea = 2 * a * l; // 4 * (1/2 * a * l)
      const totalArea = baseArea + latArea;
      const vol = (1 / 3) * baseArea * h;
      const prismVol = baseArea * h;
      return { a, h, b, l, baseArea, latArea, totalArea, vol, prismVol };
    }
    if (state.topic === 'cone') {
      const r = state.coneR;
      const h = state.coneH;
      const l = Math.sqrt(r * r + h * h);
      const sectorDeg = (r / l) * 360;
      const basePi = r * r;
      const latPi = r * l;
      const totalPi = basePi + latPi;
      const volPi = (1 / 3) * r * r * h;
      return {
        r, h, l, sectorDeg,
        basePi, latPi, totalPi, volPi,
        baseApprox: basePi * pi,
        latApprox: latPi * pi,
        totalApprox: totalPi * pi,
        volApprox: volPi * pi,
        cylApprox: (r * r * h) * pi
      };
    }
    // Sphere
    const r = state.sphR;
    const greatPi = r * r;
    const surfPi = 4 * r * r;
    const volPi = (4 / 3) * r * r * r;
    const cylVolPi = 2 * r * r * r;
    return {
      r,
      greatPi, surfPi, volPi, cylVolPi,
      greatApprox: greatPi * pi,
      surfApprox: surfPi * pi,
      volApprox: volPi * pi,
      cylVolApprox: cylVolPi * pi
    };
  }

  // ---------- UI & HUD Updates ----------
  function updateHUD() {
    const tagEl = document.getElementById('hudTag');
    const formEl = document.getElementById('hudFormula');
    const subEl = document.getElementById('hudSub');
    const m = getMetrics();
    const hide = (state.step === 'predict' && !state.revealed);

    if (state.topic === 'pyramid') {
      tagEl.textContent = '3.1 พีระมิดฐานสี่เหลี่ยมจัตุรัส';
      if (state.pyrShowPrism && state.pyrUnfold < 0.08) {
        renderTex(formEl, hide
          ? `V = \\frac{1}{3} \\times a^2 \\times h = \\text{?}`
          : `V = \\frac{1}{3}(${fmtNum(m.a)}^2)(${fmtNum(m.h)}) = ${fmtNum(m.vol)}`, false);
        subEl.textContent = `เทียบปริซึม: ตวงได้ ${fmtNum(state.pyrCups, 1)} / 3 ถ้วย`;
      } else if (state.pyrUnfold > 0.05) {
        renderTex(formEl, hide
          ? `A_{\\text{ผิว}} = a^2 + 2a\\ell = \\text{?}`
          : `A_{\\text{ผิว}} = ${fmtNum(m.baseArea)} + ${fmtNum(m.latArea)} = ${fmtNum(m.totalArea)}`, false);
        subEl.textContent = `คลี่รูป 2D: ${Math.round(state.pyrUnfold * 100)}% • 4 สามเหลี่ยมหน้าจั่ว`;
      } else {
        renderTex(formEl, hide
          ? `\\ell = \\sqrt{h^2 + \\left(\\frac{a}{2}\\right)^2} = \\text{?}`
          : `\\ell = \\sqrt{${fmtNum(m.h)}^2 + ${fmtNum(m.b)}^2} = ${fmtNum(m.l)}`, false);
        subEl.textContent = `a = ${fmtNum(m.a)} หน่วย • h = ${fmtNum(m.h)} หน่วย`;
      }
    } else if (state.topic === 'cone') {
      tagEl.textContent = '3.2 กรวยตรง';
      if (state.coneShowCyl && state.coneUnfold < 0.08) {
        renderTex(formEl, hide
          ? `V = \\frac{1}{3}\\pi r^2 h = \\text{?}`
          : `V = \\frac{1}{3}\\pi(${fmtNum(m.r)}^2)(${fmtNum(m.h)}) = ${fmtNum(m.volPi)}\\pi \\approx ${fmtNum(m.volApprox)}`, false);
        subEl.textContent = `เทียบทรงกระบอก: ตวงได้ ${fmtNum(state.coneCups, 1)} / 3 ถ้วย`;
      } else if (state.coneUnfold > 0.05) {
        renderTex(formEl, hide
          ? `A_{\\text{ผิวข้าง}} = \\pi r\\ell = \\text{?}`
          : `A_{\\text{ผิวข้าง}} = \\pi(${fmtNum(m.r)})(${fmtNum(m.l)}) = ${fmtNum(m.latPi)}\\pi \\approx ${fmtNum(m.latApprox)}`, false);
        subEl.textContent = `คลี่เป็นเซกเตอร์มุม ${fmtNum(m.sectorDeg, 1)}° • คลี่ ${Math.round(state.coneUnfold * 100)}%`;
      } else {
        renderTex(formEl, hide
          ? `\\ell = \\sqrt{r^2 + h^2} = \\text{?}`
          : `\\ell = \\sqrt{${fmtNum(m.r)}^2 + ${fmtNum(m.h)}^2} = ${fmtNum(m.l)}`, false);
        subEl.textContent = `r = ${fmtNum(m.r)} หน่วย • h = ${fmtNum(m.h)} หน่วย`;
      }
    } else {
      tagEl.textContent = '3.3 ทรงกลม';
      if (state.sphShowCyl) {
        renderTex(formEl, hide
          ? `V = \\frac{4}{3}\\pi r^3 = \\frac{2}{3} V_{\\text{ทรงกระบอก}} = \\text{?}`
          : `V = \\frac{4}{3}\\pi(${fmtNum(m.r)}^3) = ${fmtNum(m.volPi)}\\pi \\approx ${fmtNum(m.volApprox)}`, false);
        subEl.textContent = `ทรงกระบอกสูง 2r = ${fmtNum(2 * m.r)} หน่วย`;
      } else {
        renderTex(formEl, hide
          ? `A_{\\text{ผิว}} = 4\\pi r^2 = \\text{?}`
          : `A_{\\text{ผิว}} = 4\\pi(${fmtNum(m.r)}^2) = ${fmtNum(m.surfPi)}\\pi \\approx ${fmtNum(m.surfApprox)}`, false);
        subEl.textContent = `r = ${fmtNum(m.r)} หน่วย • พื้นที่วงกลมใหญ่ = ${hide ? '?' : fmtNum(m.greatPi) + 'π'}`;
      }
    }
  }

  function updateExploreLabels() {
    const m = getMetrics();
    if (state.topic === 'pyramid') {
      document.getElementById('valPyrA').textContent = `${fmtNum(m.a)} หน่วย`;
      document.getElementById('valPyrH').textContent = `${fmtNum(m.h)} หน่วย`;
      renderTex(document.getElementById('pyrSlantBadge'), `\\ell = ${fmtNum(m.l)}`, false);
      document.getElementById('valPyrUnfold').textContent = `${Math.round(state.pyrUnfold * 100)}%`;
      document.getElementById('valPyrCups').textContent = `${fmtNum(state.pyrCups, 1)} / 3 ถ้วย`;
      document.getElementById('pyrWaterBox').style.display = state.pyrShowPrism ? 'block' : 'none';
      document.getElementById('togPyrTri').classList.toggle('active', state.pyrShowTri);
      document.getElementById('togPyrPrism').classList.toggle('active', state.pyrShowPrism);
    } else if (state.topic === 'cone') {
      document.getElementById('valConeR').textContent = `${fmtNum(m.r)} หน่วย`;
      document.getElementById('valConeH').textContent = `${fmtNum(m.h)} หน่วย`;
      renderTex(document.getElementById('coneSlantBadge'), `\\ell = ${fmtNum(m.l)}`, false);
      document.getElementById('valConeUnfold').textContent = `${Math.round(state.coneUnfold * 100)}%`;
      document.getElementById('valConeCups').textContent = `${fmtNum(state.coneCups, 1)} / 3 ถ้วย`;
      document.getElementById('coneWaterBox').style.display = state.coneShowCyl ? 'block' : 'none';
      document.getElementById('togConeTri').classList.toggle('active', state.coneShowTri);
      document.getElementById('togConeCyl').classList.toggle('active', state.coneShowCyl);
      document.getElementById('coneSectorNote').innerHTML =
        `เมื่อคลี่ผิวข้างออก จะได้เซกเตอร์รัศมี ${texHtml(`\\ell = ${fmtNum(m.l)}`)} มุมที่จุดศูนย์กลางประมาณ <strong>${fmtNum(m.sectorDeg, 1)}°</strong> พื้นที่ ${texHtml(`\\pi r \\ell`)}`;
    } else {
      document.getElementById('valSphR').textContent = `${fmtNum(m.r)} หน่วย`;
      document.getElementById('sphDiamBadge').textContent = `d = ${fmtNum(2 * m.r)} หน่วย`;
      document.getElementById('valSphCut').textContent = `${Math.round(state.sphCut * 100)}%`;
      document.getElementById('togSphGreat').classList.toggle('active', state.sphShowGreat);
      document.getElementById('togSphFourCircles').classList.toggle('active', state.sphShowFour);
      document.getElementById('togSphCyl').classList.toggle('active', state.sphShowCyl);
      document.getElementById('sphWaterBox').style.display = state.sphShowCyl ? 'block' : 'none';
      document.getElementById('sphCylNote').innerHTML =
        `ทรงกระบอกครอบสูง ${texHtml('2r')} มีปริมาตร ${texHtml(`\\pi r^2(2r) = 2\\pi r^3`)} ดังนั้นทรงกลมมีปริมาตร ${texHtml(`\\frac{2}{3} \\times 2\\pi r^3 = \\frac{4}{3}\\pi r^3`)}`;
    }
  }

  function renderPredictPane() {
    const grid = document.getElementById('presetGrid');
    const list = PRESETS[state.topic];
    grid.innerHTML = '';
    list.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      const isMatch =
        (state.topic === 'pyramid' && state.pyrA === p.a && state.pyrH === p.h) ||
        (state.topic === 'cone' && state.coneR === p.r && state.coneH === p.h) ||
        (state.topic === 'sphere' && state.sphR === p.r);
      if (isMatch) btn.classList.add('active');
      btn.innerHTML = `<div>${p.label}</div><div style="font-size:0.82em; opacity:0.8">${p.sub}</div>`;
      btn.addEventListener('click', () => {
        if (state.topic === 'pyramid') {
          state.pyrA = p.a;
          state.pyrH = p.h;
          document.getElementById('rngPyrA').value = p.a;
          document.getElementById('rngPyrH').value = p.h;
        } else if (state.topic === 'cone') {
          state.coneR = p.r;
          state.coneH = p.h;
          document.getElementById('rngConeR').value = p.r;
          document.getElementById('rngConeH').value = p.h;
        } else {
          state.sphR = p.r;
          document.getElementById('rngSphR').value = p.r;
          if (p.r === 7) {
            state.piMode = '22/7';
            updatePiButtons();
          }
        }
        state.revealed = false;
        syncAll();
        showToast(`โหลดชุดโจทย์ ${p.label} (ซ่อนคำตอบแล้ว)`);
      });
      grid.appendChild(btn);
    });

    const m = getMetrics();
    const qEl = document.getElementById('predictQuestion');
    if (state.topic === 'pyramid') {
      qEl.innerHTML = `พีระมิดฐานสี่เหลี่ยมจัตุรัสยาวด้านละ <strong>${fmtNum(m.a)}</strong> หน่วย และสูงตรง <strong>${fmtNum(m.h)}</strong> หน่วย — ลองทาย <strong>สูงเอียง (${texHtml('\\ell')})</strong>, <strong>พื้นที่ผิวรวม</strong> และ <strong>ปริมาตร</strong> ก่อนกดเฉลย!`;
    } else if (state.topic === 'cone') {
      qEl.innerHTML = `กรวยตรงรัศมี <strong>${fmtNum(m.r)}</strong> หน่วย และสูงตรง <strong>${fmtNum(m.h)}</strong> หน่วย — ลองทาย <strong>สูงเอียง (${texHtml('\\ell')})</strong>, <strong>พื้นที่ผิวข้าง</strong> และ <strong>ปริมาตร</strong> (ตอบติด ${texHtml('\\pi')} ได้)`;
    } else {
      qEl.innerHTML = `ทรงกลมรัศมี <strong>${fmtNum(m.r)}</strong> หน่วย — ลองทาย <strong>พื้นที่วงกลมใหญ่</strong>, <strong>พื้นที่ผิวทรงกลม (${texHtml('4\\pi r^2')})</strong> และ <strong>ปริมาตร (${texHtml('\\frac{4}{3}\\pi r^3')})</strong>`;
    }

    const revealBtn = document.getElementById('btnToggleReveal');
    const revealText = document.getElementById('revealBtnText');
    const statusBadge = document.getElementById('revealStatusBadge');
    revealBtn.classList.toggle('revealed', state.revealed);
    revealText.textContent = state.revealed ? '🙈 ซ่อนตัวเลขคำตอบ' : '👁️ เฉลยตัวเลขคำตอบ';
    statusBadge.textContent = state.revealed ? 'เฉลยแล้ว' : 'ซ่อนคำตอบ';
    statusBadge.className = 'badge ' + (state.revealed ? 'badge-emerald' : 'badge-amber');

    const container = document.getElementById('predictMetrics');
    let rows = [];
    if (state.topic === 'pyramid') {
      rows = [
        { label: 'สูงเอียง (ℓ)', tex: `${fmtNum(m.l)} \\text{ หน่วย}` },
        { label: 'พื้นที่ฐาน (a²)', tex: `${fmtNum(m.baseArea)} \\text{ ตร.หน่วย}` },
        { label: 'พื้นที่ผิวข้าง (2aℓ)', tex: `${fmtNum(m.latArea)} \\text{ ตร.หน่วย}` },
        { label: 'พื้นที่ผิวรวม', tex: `${fmtNum(m.totalArea)} \\text{ ตร.หน่วย}` },
        { label: 'ปริมาตร (⅓ a²h)', tex: `${fmtNum(m.vol)} \\text{ ลบ.หน่วย}` }
      ];
    } else if (state.topic === 'cone') {
      rows = [
        { label: 'สูงเอียง (ℓ)', tex: `${fmtNum(m.l)} \\text{ หน่วย}` },
        { label: 'พื้นที่ฐาน (πr²)', tex: `${fmtNum(m.basePi)}\\pi \\approx ${fmtNum(m.baseApprox)}` },
        { label: 'พื้นที่ผิวข้าง (πrℓ)', tex: `${fmtNum(m.latPi)}\\pi \\approx ${fmtNum(m.latApprox)}` },
        { label: 'พื้นที่ผิวรวม', tex: `${fmtNum(m.totalPi)}\\pi \\approx ${fmtNum(m.totalApprox)}` },
        { label: 'ปริมาตร (⅓ πr²h)', tex: `${fmtNum(m.volPi)}\\pi \\approx ${fmtNum(m.volApprox)}` }
      ];
    } else {
      rows = [
        { label: 'พื้นที่วงกลมใหญ่ (πr²)', tex: `${fmtNum(m.greatPi)}\\pi \\approx ${fmtNum(m.greatApprox)}` },
        { label: 'พื้นที่ผิวทรงกลม (4πr²)', tex: `${fmtNum(m.surfPi)}\\pi \\approx ${fmtNum(m.surfApprox)}` },
        { label: 'ปริมาตรทรงกลม (⁴⁄₃ πr³)', tex: `${fmtNum(m.volPi)}\\pi \\approx ${fmtNum(m.volApprox)}` },
        { label: 'ปริมาตรทรงกระบอกครอบ (2πr³)', tex: `${fmtNum(m.cylVolPi)}\\pi \\approx ${fmtNum(m.cylVolApprox)}` }
      ];
    }

    container.innerHTML = rows.map((row) => {
      const valHtml = state.revealed
        ? `<div class="metric-value">${texHtml(row.tex)}</div>`
        : `<div class="metric-value masked">? ? ?</div>`;
      return `<div class="metric-item"><div class="metric-label">${row.label}</div>${valHtml}</div>`;
    }).join('');
  }

  function renderSummaryPane() {
    const m = getMetrics();
    const piTex = state.piMode === '22/7' ? '\\frac{22}{7}' : '3.14';
    const fEl = document.getElementById('summaryFormulas');
    const sEl = document.getElementById('summarySteps');
    const titleEl = document.getElementById('summaryMainTitle');

    if (state.topic === 'pyramid') {
      titleEl.textContent = '3.1 สรุปสูตรพีระมิด (สสวท.)';
      fEl.innerHTML = `
        <div class="formula-box amber">
          <div class="formula-caption">ความสัมพันธ์สูงตรงและสูงเอียง (พีทาโกรัส)</div>
          ${texHtml(`\\ell = \\sqrt{h^2 + \\left(\\frac{a}{2}\\right)^2}`, true)}
        </div>
        <div class="formula-box">
          <div class="formula-caption">พื้นที่ผิวของพีระมิด</div>
          ${texHtml(`\\text{พื้นที่ผิว} = \\text{พื้นที่ฐาน} + \\text{พื้นที่ผิวข้าง} = a^2 + 4\\left(\\frac{1}{2}a\\ell\\right)`, true)}
        </div>
        <div class="formula-box emerald">
          <div class="formula-caption">ปริมาตรของพีระมิด</div>
          ${texHtml(`V = \\frac{1}{3} \\times \\text{พื้นที่ฐาน} \\times \\text{ความสูง} = \\frac{1}{3}a^2 h`, true)}
        </div>
      `;
      sEl.innerHTML = `
        <div class="formula-box amber">
          <div class="formula-caption">ขั้นที่ 1 หาสูงเอียง (a = ${fmtNum(m.a)}, h = ${fmtNum(m.h)})</div>
          ${texHtml(`\\ell = \\sqrt{${fmtNum(m.h)}^2 + ${fmtNum(m.b)}^2} = \\sqrt{${fmtNum(m.h * m.h + m.b * m.b)}} = ${fmtNum(m.l)}`)}
        </div>
        <div class="formula-box">
          <div class="formula-caption">ขั้นที่ 2 หาพื้นที่ผิวรวม</div>
          ${texHtml(`A = ${fmtNum(m.a)}^2 + 2(${fmtNum(m.a)})(${fmtNum(m.l)}) = ${fmtNum(m.baseArea)} + ${fmtNum(m.latArea)} = ${fmtNum(m.totalArea)} \\text{ ตร.หน่วย}`)}
        </div>
        <div class="formula-box emerald">
          <div class="formula-caption">ขั้นที่ 3 หาปริมาตร</div>
          ${texHtml(`V = \\frac{1}{3} \\times ${fmtNum(m.baseArea)} \\times ${fmtNum(m.h)} = ${fmtNum(m.vol)} \\text{ ลบ.หน่วย}`)}
        </div>
      `;
    } else if (state.topic === 'cone') {
      titleEl.textContent = '3.2 สรุปสูตรกรวยตรง (สสวท.)';
      fEl.innerHTML = `
        <div class="formula-box amber">
          <div class="formula-caption">ความสัมพันธ์สูงตรง รัศมี และสูงเอียง</div>
          ${texHtml(`\\ell = \\sqrt{r^2 + h^2}`, true)}
        </div>
        <div class="formula-box">
          <div class="formula-caption">พื้นที่ผิวของกรวย</div>
          ${texHtml(`A_{\\text{ผิว}} = \\pi r^2 + \\pi r\\ell = \\pi r(r + \\ell)`, true)}
        </div>
        <div class="formula-box emerald">
          <div class="formula-caption">ปริมาตรของกรวย (⅓ ของทรงกระบอก)</div>
          ${texHtml(`V = \\frac{1}{3}\\pi r^2 h`, true)}
        </div>
      `;
      sEl.innerHTML = `
        <div class="formula-box amber">
          <div class="formula-caption">ขั้นที่ 1 หาสูงเอียง (r = ${fmtNum(m.r)}, h = ${fmtNum(m.h)})</div>
          ${texHtml(`\\ell = \\sqrt{${fmtNum(m.r)}^2 + ${fmtNum(m.h)}^2} = ${fmtNum(m.l)}`)}
        </div>
        <div class="formula-box">
          <div class="formula-caption">ขั้นที่ 2 หาพื้นที่ผิวรวม (ใช้ π ≈ ${state.piMode})</div>
          ${texHtml(`A = \\pi(${fmtNum(m.r)})(${fmtNum(m.r)} + ${fmtNum(m.l)}) = ${fmtNum(m.totalPi)}\\pi \\approx ${fmtNum(m.totalPi)} \\times ${piTex} \\approx ${fmtNum(m.totalApprox)}`)}
        </div>
        <div class="formula-box emerald">
          <div class="formula-caption">ขั้นที่ 3 หาปริมาตร</div>
          ${texHtml(`V = \\frac{1}{3}\\pi(${fmtNum(m.r)}^2)(${fmtNum(m.h)}) = ${fmtNum(m.volPi)}\\pi \\approx ${fmtNum(m.volApprox)}`)}
        </div>
      `;
    } else {
      titleEl.textContent = '3.3 สรุปสูตรทรงกลม (สสวท.)';
      fEl.innerHTML = `
        <div class="formula-box amber">
          <div class="formula-caption">พื้นที่วงกลมใหญ่</div>
          ${texHtml(`A_{\\text{วงกลมใหญ่}} = \\pi r^2`, true)}
        </div>
        <div class="formula-box">
          <div class="formula-caption">พื้นที่ผิวของทรงกลม (4 เท่าของวงกลมใหญ่)</div>
          ${texHtml(`A_{\\text{ผิว}} = 4\\pi r^2`, true)}
        </div>
        <div class="formula-box emerald">
          <div class="formula-caption">ปริมาตรของทรงกลม (⅔ ของทรงกระบอกสูง 2r)</div>
          ${texHtml(`V = \\frac{4}{3}\\pi r^3`, true)}
        </div>
      `;
      sEl.innerHTML = `
        <div class="formula-box">
          <div class="formula-caption">พื้นที่ผิว (r = ${fmtNum(m.r)}, π ≈ ${state.piMode})</div>
          ${texHtml(`A = 4\\pi(${fmtNum(m.r)}^2) = ${fmtNum(m.surfPi)}\\pi \\approx ${fmtNum(m.surfPi)} \\times ${piTex} \\approx ${fmtNum(m.surfApprox)}`)}
        </div>
        <div class="formula-box emerald">
          <div class="formula-caption">ปริมาตรทรงกลม</div>
          ${texHtml(`V = \\frac{4}{3}\\pi(${fmtNum(m.r)}^3) = ${fmtNum(m.volPi)}\\pi \\approx ${fmtNum(m.volApprox)}`)}
        </div>
      `;
    }
  }

  function updatePiButtons() {
    document.getElementById('btnPi314').classList.toggle('active', state.piMode === '3.14');
    document.getElementById('btnPi227').classList.toggle('active', state.piMode === '22/7');
  }

  function syncAll() {
    // Topic tabs
    document.querySelectorAll('.topic-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.topic === state.topic);
    });
    document.getElementById('ctrlPyramid').style.display = state.topic === 'pyramid' ? 'block' : 'none';
    document.getElementById('ctrlCone').style.display = state.topic === 'cone' ? 'block' : 'none';
    document.getElementById('ctrlSphere').style.display = state.topic === 'sphere' ? 'block' : 'none';

    // Step tabs
    document.querySelectorAll('.step-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.step === state.step);
    });
    document.getElementById('paneExplore').style.display = state.step === 'explore' ? 'block' : 'none';
    document.getElementById('panePredict').style.display = state.step === 'predict' ? 'block' : 'none';
    document.getElementById('paneSummary').style.display = state.step === 'summary' ? 'block' : 'none';

    updateExploreLabels();
    renderPredictPane();
    renderSummaryPane();
    rebuildScene();
  }

  // ---------- Camera Presets & Orbit Controls ----------
  function setCameraPreset(preset) {
    state.camPreset = preset;
    document.querySelectorAll('.cam-btn[data-cam]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cam === preset);
    });

    frameModel();
    if (preset === 'iso') {
      orbit.targetTheta = 0.72;
      orbit.targetPhi = 1.06;
    } else if (preset === 'top') {
      orbit.targetTheta = 0;
      orbit.targetPhi = 0.04;
    } else if (preset === 'side') {
      orbit.targetTheta = 0;
      orbit.targetPhi = Math.PI / 2 - 0.02;
    }
  }

  // Recenter on a changed solid without undoing the student's viewing angle.
  function frameModel() {
    let centerY = 2.2;
    let dist = 16.5;
    if (state.topic === 'pyramid') {
      centerY = state.pyrUnfold > 0.5 ? 0.2 : state.pyrH * 0.45;
      dist = Math.max(13, state.pyrA * 1.65 + state.pyrH * 0.7 + state.pyrUnfold * 6);
    } else if (state.topic === 'cone') {
      centerY = state.coneUnfold > 0.5 ? 0.2 : state.coneH * 0.45;
      dist = Math.max(12, state.coneR * 2.5 + state.coneH * 0.8 + state.coneUnfold * 5);
    } else {
      centerY = state.sphR * (1 + 0.475 * state.sphCut) + 0.05;
      dist = Math.max(11, state.sphR * (3.8 + 1.25 * state.sphCut) + (state.sphShowFour ? 6 : 0));
    }

    orbit.targetCenter.set(0, centerY, 0);
    orbit.targetRadius = dist;
  }

  // Pointer & Touch Orbit Handling
  const pointers = new Map();
  let prevPinchDist = 0;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (state.penActive) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    } else if (pointers.size === 2) {
      isDragging = false;
      const pts = Array.from(pointers.values());
      prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (prevPinchDist > 0) {
        const delta = prevPinchDist - dist;
        orbit.targetRadius = Math.max(5, Math.min(48, orbit.targetRadius + delta * 0.05));
      }
      prevPinchDist = dist;
      return;
    }

    if (!isDragging || state.camLocked) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    orbit.targetTheta -= dx * 0.0085;
    orbit.targetPhi = Math.max(0.04, Math.min(Math.PI - 0.08, orbit.targetPhi - dy * 0.0085));
  });

  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) prevPinchDist = 0;
    if (pointers.size === 0) isDragging = false;
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    orbit.targetRadius = Math.max(5, Math.min(48, orbit.targetRadius + e.deltaY * 0.015));
  }, { passive: false });

  // ---------- Annotation Pen Canvas ----------
  const drawCanvas = document.getElementById('drawCanvas');
  const drawCtx = drawCanvas.getContext('2d');
  let penDrawing = false;
  let penLastX = 0;
  let penLastY = 0;

  function resizeCanvases() {
    const wrap = canvas.parentElement;
    if (!wrap) return;
    const w = Math.max(1, wrap.clientWidth);
    const h = Math.max(1, wrap.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();

    // Preserve pen drawing on resize if possible
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (drawCanvas.width !== Math.floor(w * dpr) || drawCanvas.height !== Math.floor(h * dpr)) {
      drawCanvas.width = Math.floor(w * dpr);
      drawCanvas.height = Math.floor(h * dpr);
      drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function setPenMode(active) {
    state.penActive = active;
    drawCanvas.classList.toggle('drawing-enabled', active);
    document.getElementById('penBar').classList.toggle('open', active);
    document.getElementById('btnPen').classList.toggle('pen-active', active);
    if (active) {
      showToast('เปิดโหมดปากกาแล้ว — วาดทับฉาก 3D ได้เลย');
    }
  }

  drawCanvas.addEventListener('pointerdown', (e) => {
    if (!state.penActive) return;
    drawCanvas.setPointerCapture(e.pointerId);
    const rect = drawCanvas.getBoundingClientRect();
    penDrawing = true;
    penLastX = e.clientX - rect.left;
    penLastY = e.clientY - rect.top;
  });

  drawCanvas.addEventListener('pointermove', (e) => {
    if (!state.penActive || !penDrawing) return;
    const rect = drawCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    drawCtx.strokeStyle = state.penColor;
    drawCtx.lineWidth = 3.5;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.beginPath();
    drawCtx.moveTo(penLastX, penLastY);
    drawCtx.lineTo(x, y);
    drawCtx.stroke();
    penLastX = x;
    penLastY = y;
  });

  drawCanvas.addEventListener('pointerup', () => { penDrawing = false; });
  drawCanvas.addEventListener('pointercancel', () => { penDrawing = false; });

  // ---------- Event Listeners ----------
  // Topic tabs
  document.querySelectorAll('.topic-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.topic = btn.dataset.topic;
      state.revealed = false;
      setCameraPreset('iso');
      syncAll();
    });
  });

  // Step tabs
  document.querySelectorAll('.step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.step = btn.dataset.step;
      syncAll();
    });
  });

  // Pyramid controls
  document.getElementById('rngPyrA').addEventListener('input', (e) => {
    state.pyrA = Number(e.target.value);
    syncAll();
  });
  document.getElementById('rngPyrH').addEventListener('input', (e) => {
    state.pyrH = Number(e.target.value);
    syncAll();
  });
  document.getElementById('rngPyrUnfold').addEventListener('input', (e) => {
    state.pyrUnfold = Number(e.target.value) / 100;
    if (state.pyrUnfold > 0.05 && state.pyrShowPrism) {
      state.pyrShowPrism = false;
    }
    syncAll();
  });
  document.getElementById('btnPyrFold').addEventListener('click', () => {
    state.pyrUnfold = 0;
    document.getElementById('rngPyrUnfold').value = 0;
    setCameraPreset('iso');
    syncAll();
  });
  document.getElementById('btnPyrUnfoldFull').addEventListener('click', () => {
    state.pyrUnfold = 1;
    state.pyrShowPrism = false;
    document.getElementById('rngPyrUnfold').value = 100;
    setCameraPreset('top');
    syncAll();
  });
  document.getElementById('togPyrTri').addEventListener('click', () => {
    state.pyrShowTri = !state.pyrShowTri;
    if (state.pyrShowTri && state.pyrUnfold > 0.1) {
      state.pyrUnfold = 0;
      document.getElementById('rngPyrUnfold').value = 0;
    }
    syncAll();
  });
  document.getElementById('togPyrPrism').addEventListener('click', () => {
    state.pyrShowPrism = !state.pyrShowPrism;
    if (state.pyrShowPrism) {
      state.pyrUnfold = 0;
      document.getElementById('rngPyrUnfold').value = 0;
    }
    syncAll();
  });
  document.getElementById('rngPyrCups').addEventListener('input', (e) => {
    state.pyrCups = Number(e.target.value);
    state.pyrCupsTarget = state.pyrCups;
    syncAll();
  });
  document.getElementById('btnPyrPour').addEventListener('click', () => {
    const next = Math.min(3, Math.floor(state.pyrCupsTarget + 0.01) + 1);
    state.pyrCupsTarget = next;
    if (next === 3) showToast('ตวงครบ 3 ครั้ง = เต็มปริซึมพอดี! (V = 1/3 ของปริซึม)');
  });
  document.getElementById('btnPyrEmpty').addEventListener('click', () => {
    state.pyrCupsTarget = 0;
  });

  // Cone controls
  document.getElementById('rngConeR').addEventListener('input', (e) => {
    state.coneR = Number(e.target.value);
    syncAll();
  });
  document.getElementById('rngConeH').addEventListener('input', (e) => {
    state.coneH = Number(e.target.value);
    syncAll();
  });
  document.getElementById('rngConeUnfold').addEventListener('input', (e) => {
    state.coneUnfold = Number(e.target.value) / 100;
    if (state.coneUnfold > 0.05 && state.coneShowCyl) {
      state.coneShowCyl = false;
    }
    syncAll();
  });
  document.getElementById('btnConeFold').addEventListener('click', () => {
    state.coneUnfold = 0;
    document.getElementById('rngConeUnfold').value = 0;
    setCameraPreset('iso');
    syncAll();
  });
  document.getElementById('btnConeUnfoldFull').addEventListener('click', () => {
    state.coneUnfold = 1;
    state.coneShowCyl = false;
    document.getElementById('rngConeUnfold').value = 100;
    setCameraPreset('top');
    syncAll();
  });
  document.getElementById('togConeTri').addEventListener('click', () => {
    state.coneShowTri = !state.coneShowTri;
    if (state.coneShowTri && state.coneUnfold > 0.1) {
      state.coneUnfold = 0;
      document.getElementById('rngConeUnfold').value = 0;
    }
    syncAll();
  });
  document.getElementById('togConeCyl').addEventListener('click', () => {
    state.coneShowCyl = !state.coneShowCyl;
    if (state.coneShowCyl) {
      state.coneUnfold = 0;
      document.getElementById('rngConeUnfold').value = 0;
    }
    syncAll();
  });
  document.getElementById('rngConeCups').addEventListener('input', (e) => {
    state.coneCups = Number(e.target.value);
    state.coneCupsTarget = state.coneCups;
    syncAll();
  });
  document.getElementById('btnConePour').addEventListener('click', () => {
    const next = Math.min(3, Math.floor(state.coneCupsTarget + 0.01) + 1);
    state.coneCupsTarget = next;
    if (next === 3) showToast('ตวงครบ 3 ครั้ง = เต็มทรงกระบอกพอดี! (V = 1/3 πr²h)');
  });
  document.getElementById('btnConeEmpty').addEventListener('click', () => {
    state.coneCupsTarget = 0;
  });

  // Sphere controls
  document.getElementById('rngSphR').addEventListener('input', (e) => {
    state.sphR = Number(e.target.value);
    frameModel();
    syncAll();
  });
  document.getElementById('rngSphCut').addEventListener('input', (e) => {
    state.sphCut = Number(e.target.value) / 100;
    frameModel();
    syncAll();
  });
  document.getElementById('btnSphWhole').addEventListener('click', () => {
    state.sphCut = 0;
    document.getElementById('rngSphCut').value = 0;
    frameModel();
    syncAll();
  });
  document.getElementById('btnSphHalf').addEventListener('click', () => {
    state.sphCut = 1;
    state.sphShowGreat = true;
    document.getElementById('rngSphCut').value = 100;
    frameModel();
    syncAll();
  });
  document.getElementById('togSphGreat').addEventListener('click', () => {
    state.sphShowGreat = !state.sphShowGreat;
    syncAll();
  });
  document.getElementById('togSphFourCircles').addEventListener('click', () => {
    state.sphShowFour = !state.sphShowFour;
    setCameraPreset(state.sphShowFour ? 'iso' : state.camPreset);
    syncAll();
  });
  document.getElementById('togSphCyl').addEventListener('click', () => {
    state.sphShowCyl = !state.sphShowCyl;
    syncAll();
  });

  // Predict Reveal
  function toggleReveal() {
    state.revealed = !state.revealed;
    renderPredictPane();
    rebuildScene();
    showToast(state.revealed ? 'เฉลยคำตอบแล้ว' : 'ซ่อนคำตอบแล้ว');
  }
  document.getElementById('btnToggleReveal').addEventListener('click', toggleReveal);

  // Summary Pi Toggle
  document.getElementById('btnPi314').addEventListener('click', () => {
    state.piMode = '3.14';
    updatePiButtons();
    syncAll();
  });
  document.getElementById('btnPi227').addEventListener('click', () => {
    state.piMode = '22/7';
    updatePiButtons();
    syncAll();
  });

  // Camera Toolbar
  document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
  });
  document.getElementById('camLock').addEventListener('click', () => {
    state.camLocked = !state.camLocked;
    const btn = document.getElementById('camLock');
    btn.classList.toggle('locked', state.camLocked);
    btn.textContent = state.camLocked ? '🔒 ล็อกแล้ว' : '🔓 ล็อกมุม';
    showToast(state.camLocked ? 'ล็อกมุมหมุนกล้องแล้ว' : 'ปลดล็อกมุมหมุนกล้องแล้ว');
  });
  document.getElementById('camReset').addEventListener('click', () => {
    state.camLocked = false;
    const btn = document.getElementById('camLock');
    btn.classList.remove('locked');
    btn.textContent = '🔓 ล็อกมุม';
    setCameraPreset('iso');
  });
  document.getElementById('camLabels').addEventListener('click', () => {
    state.showLabels = !state.showLabels;
    document.getElementById('camLabels').classList.toggle('active', state.showLabels);
    labelsLayer.style.display = state.showLabels ? 'block' : 'none';
  });

  // Panel Collapse
  document.getElementById('btnTogglePanel').addEventListener('click', () => {
    state.panelCollapsed = !state.panelCollapsed;
    document.getElementById('sidebar').classList.toggle('collapsed', state.panelCollapsed);
    document.getElementById('btnTogglePanel').textContent = state.panelCollapsed ? 'เปิดแผงควบคุม' : 'ซ่อนแผง';
    setTimeout(resizeCanvases, 240);
  });

  // Topbar Tools
  document.getElementById('btnPen').addEventListener('click', () => setPenMode(!state.penActive));
  document.getElementById('btnPenClose').addEventListener('click', () => setPenMode(false));
  document.getElementById('btnPenClear').addEventListener('click', () => {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    showToast('ล้างเส้นปากกาแล้ว');
  });
  document.querySelectorAll('.pen-swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      state.penColor = sw.dataset.color;
      document.querySelectorAll('.pen-swatch').forEach((s) => s.classList.remove('active'));
      sw.classList.add('active');
    });
  });

  function applyTheme() {
    document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
    document.body.classList.toggle('dark', state.dark);
    document.getElementById('btnTheme').textContent = state.dark ? '☀️ สว่าง' : '🌙 มืด';
    updateGridTheme();
  }
  document.getElementById('btnTheme').addEventListener('click', () => {
    state.dark = !state.dark;
    safeSetStorage('kru-do-math:theme', state.dark ? 'dark' : 'light');
    applyTheme();
  });

  function applyFontScale() {
    document.body.classList.remove('font-lg', 'font-xl');
    if (state.fontStep === 1) document.body.classList.add('font-lg');
    if (state.fontStep === 2) document.body.classList.add('font-xl');
    const labels = ['A+', 'A++', 'A ปกติ'];
    document.getElementById('btnFontScale').textContent = labels[state.fontStep];
  }
  document.getElementById('btnFontScale').addEventListener('click', () => {
    state.fontStep = (state.fontStep + 1) % 3;
    safeSetStorage('kd_m3t2c3_font', String(state.fontStep));
    applyFontScale();
  });

  document.getElementById('btnFullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {
          showToast('เบราว์เซอร์จำกัดโหมดเต็มจอในหน้าต่างนี้');
        });
      } else {
        showToast('อุปกรณ์นี้ไม่รองรับการเปิดเต็มจออัตโนมัติ');
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Keyboard Shortcuts (Space or R to toggle Reveal)
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
      if (state.step === 'predict') {
        e.preventDefault();
        toggleReveal();
      }
    } else if (e.key === 'Escape') {
      if (state.penActive) setPenMode(false);

    }
  });

  // ---------- Animation Loop ----------
  const tempVec = new THREE.Vector3();
  function animate() {
    requestAnimationFrame(animate);

    // Smooth water pouring animation
    let needRebuild = false;
    if (state.topic === 'pyramid' && state.pyrShowPrism) {
      const diff = state.pyrCupsTarget - state.pyrCups;
      if (Math.abs(diff) > 0.01) {
        state.pyrCups += diff * 0.14;
        document.getElementById('rngPyrCups').value = state.pyrCups.toFixed(2);
        document.getElementById('valPyrCups').textContent = `${fmtNum(state.pyrCups, 1)} / 3 ถ้วย`;
        needRebuild = true;
      }
    }
    if (state.topic === 'cone' && state.coneShowCyl) {
      const diff = state.coneCupsTarget - state.coneCups;
      if (Math.abs(diff) > 0.01) {
        state.coneCups += diff * 0.14;
        document.getElementById('rngConeCups').value = state.coneCups.toFixed(2);
        document.getElementById('valConeCups').textContent = `${fmtNum(state.coneCups, 1)} / 3 ถ้วย`;
        needRebuild = true;
      }
    }
    if (needRebuild) {
      rebuildScene();
    }

    // Smooth camera orbit damping
    orbit.theta += (orbit.targetTheta - orbit.theta) * 0.12;
    orbit.phi += (orbit.targetPhi - orbit.phi) * 0.12;
    orbit.radius += (orbit.targetRadius - orbit.radius) * 0.12;
    orbit.center.lerp(orbit.targetCenter, 0.12);

    const sinPhi = Math.sin(orbit.phi);
    camera.position.set(
      orbit.center.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
      orbit.center.y + orbit.radius * Math.cos(orbit.phi),
      orbit.center.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
    );
    camera.lookAt(orbit.center);

    renderer.render(scene, camera);

    // Project 3D Pinned Labels
    if (state.showLabels && pinnedLabels.length > 0) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      for (let i = 0; i < pinnedLabels.length; i++) {
        const item = pinnedLabels[i];
        tempVec.copy(item.pos).project(camera);
        if (tempVec.z > 1) {
          item.el.style.opacity = '0';
        } else {
          const x = (tempVec.x * 0.5 + 0.5) * w;
          const y = (-tempVec.y * 0.5 + 0.5) * h;
          item.el.style.left = x + 'px';
          item.el.style.top = y + 'px';
          item.el.style.opacity = '1';
        }
      }
    }
  }

  // ---------- Init Static Inline KaTeX Labels ----------
  function initStaticKatex() {
    renderTex(document.getElementById('lblPyrA'), 'a', false);
    renderTex(document.getElementById('lblPyrH'), 'h', false);
    renderTex(document.getElementById('lblPyrTriFormula'), '\\ell = \\sqrt{h^2 + (a/2)^2}', false);
    renderTex(document.getElementById('lblConeR'), 'r', false);
    renderTex(document.getElementById('lblConeH'), 'h', false);
    renderTex(document.getElementById('lblConeTriFormula'), '\\ell = \\sqrt{r^2 + h^2}', false);
    renderTex(document.getElementById('lblSphR'), 'r', false);
    renderTex(document.getElementById('lblSphGreat'), '\\pi r^2', false);
    renderTex(document.getElementById('lblSph4Pi'), '4\\pi r^2', false);
    renderTex(document.getElementById('lblPiTitle'), '\\pi', false);
  }

  window.addEventListener('resize', resizeCanvases);
  if (window.ResizeObserver) new ResizeObserver(resizeCanvases).observe(canvas.parentElement);
  window.addEventListener('load', () => {
    initStaticKatex();
    applyTheme();
    applyFontScale();
    updatePiButtons();
    resizeCanvases();
    setCameraPreset('iso');
    syncAll();
    animate();
    window.KruChapterReady = true;
  });
})();
