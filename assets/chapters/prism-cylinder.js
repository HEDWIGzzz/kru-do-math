(function () {
  // Safe localStorage wrapper
  function storeGet(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function storeSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      // ignore storage errors
    }
  }

  // App State
  const state = {
    mode: 'explore',
    theme: storeGet('kru-do-math:theme', 'light'),
    fontScaleIndex: 0,
    fontScales: [1, 1.15, 1.3],
    shape: 'rect',
    unfold: 0, // 0 to 1
    animatingUnfold: false,
    unfoldDir: 1,
    showLabels: true,
    piMode: 'sym', // 'sym', '227', '314'
    dims: {
      rect: { w: 4, l: 3, h: 5 },
      tri: { b: 4, ht: 3.5, h: 5 },
      hex: { a: 2.5, h: 5 },
      cyl: { r: 2.5, h: 5 }
    },
    quizIndex: 0,
    quizRevealed: false
  };

  // Theme setup
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('btn-theme');
    btn.textContent = theme === 'dark' ? '🌙 มืด' : '☀️ สว่าง';
    storeSet('kru-do-math:theme', theme);
    updateSceneTheme();
  }

  // Font scale
  document.getElementById('btn-font').addEventListener('click', () => {
    state.fontScaleIndex = (state.fontScaleIndex + 1) % state.fontScales.length;
    document.documentElement.style.setProperty('--font-scale', state.fontScales[state.fontScaleIndex]);
  });

  document.getElementById('btn-theme').addEventListener('click', () => {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
  });

  // Fullscreen
  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  });

  // Mode Tabs
  const modeTabs = document.querySelectorAll('.mode-tab');
  function setMode(mode) {
    state.mode = mode;
    modeTabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));
    document.getElementById('view-explore').classList.toggle('active', mode === 'explore');
    document.getElementById('view-quiz').classList.toggle('active', mode === 'quiz');
    document.getElementById('view-summary').classList.toggle('active', mode === 'summary');
    if (mode === 'explore') {
      setTimeout(resizeThree, 40);
    }
    if (mode === 'summary') {
      renderMathInNode(document.getElementById('view-summary'));
    }
  }
  modeTabs.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  // Panel Collapse
  document.getElementById('btn-toggle-panel').addEventListener('click', () => {
    document.getElementById('side-panel').classList.toggle('collapsed');
    setTimeout(resizeThree, 220);
  });

  // KaTeX helper
  function renderTex(el, tex, displayMode = false) {
    if (!el || typeof katex === 'undefined') return;
    try {
      katex.render(tex, el, { displayMode: displayMode, throwOnError: false });
    } catch (e) {
      el.textContent = tex;
    }
  }

  function renderMathInNode(node) {
    if (typeof renderMathInElement === 'function' && node) {
      renderMathInElement(node, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  function fmt(n) {
    const rounded = Math.round(n * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
  }

  // =========================================================================
  // THREE.JS 3D SCENE + CSS2DRENDERER
  // =========================================================================
  const hasThree = typeof THREE !== 'undefined';
  const container = document.getElementById('three-container');
  const labelLayer = document.getElementById('label-layer');

  let scene, camera, renderer, labelRenderer, controls, gridHelper, baseMat, lateralMat, edgeMat, heightLineMat, modelRoot;
  if (hasThree) {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camera.position.set(11, 8.5, 13.5);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    labelRenderer = new THREE.CSS2DRenderer();
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0';
    labelRenderer.domElement.style.left = '0';
    labelRenderer.domElement.style.pointerEvents = 'none';
    labelLayer.appendChild(labelRenderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 45;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.65);
    dirLight1.position.set(10, 18, 12);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    dirLight2.position.set(-10, -8, -10);
    scene.add(dirLight2);

    // Grid helper
    gridHelper = new THREE.GridHelper(28, 28, 0x94a3b8, 0xe2e8f0);
    gridHelper.position.y = -4.2;
    scene.add(gridHelper);

  }
  function updateSceneTheme() {
    if (!hasThree || !scene) return;
    const isDark = state.theme === 'dark';
    scene.background = new THREE.Color(isDark ? 0x0b1120 : 0xf8fafc);
    scene.remove(gridHelper);
    gridHelper = new THREE.GridHelper(28, 28, isDark ? 0x334155 : 0x94a3b8, isDark ? 0x1e293b : 0xe2e8f0);
    gridHelper.position.y = -4.2;
    scene.add(gridHelper);
  }

  if (hasThree) {
    // Materials
    baseMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.42,
      metalness: 0.08,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    });
    lateralMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.45,
      metalness: 0.06,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.84
    });
    edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, linewidth: 2 });
    heightLineMat = new THREE.LineBasicMaterial({ color: 0xd97706, linewidth: 3 });

    // Model Root
    modelRoot = new THREE.Group();
    scene.add(modelRoot);
  }

  // Dynamic references for unfolding
  let activeRig = null;

  // 3D Labels
  function createLabel(text, cls) {
    const div = document.createElement('div');
    div.className = 'label-3d ' + cls;
    div.textContent = text;
    return new THREE.CSS2DObject(div);
  }

  function clearModel() {
    if (!hasThree || !modelRoot) return;
    while (modelRoot.children.length > 0) {
      const obj = modelRoot.children[0];
      modelRoot.remove(obj);
    }
    // Remove any leftover CSS2D DOM elements
    while (labelRenderer.domElement.firstChild) {
      labelRenderer.domElement.removeChild(labelRenderer.domElement.firstChild);
    }
    activeRig = null;
  }

  function makeQuadPanel(width, height, mat) {
    const geo = new THREE.PlaneGeometry(width, height);
    const mesh = new THREE.Mesh(geo, mat);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
    mesh.add(edges);
    return mesh;
  }

  function makePolygonPanel(points2D, mat) {
    const shape = new THREE.Shape();
    points2D.forEach((p, idx) => {
      if (idx === 0) shape.moveTo(p[0], p[1]);
      else shape.lineTo(p[0], p[1]);
    });
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geo, mat);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
    mesh.add(edges);
    return mesh;
  }

  // Build Polygon Prism Rig (unfolds lateral faces into a flat rectangle + top/bottom bases)
  function buildPrismRig(edgeLengths, basePoly2D, height) {
    const group = new THREE.Group();
    modelRoot.add(group);

    // Center face index: 0 is back face centered at x=0, y=0, z=0
    const n = edgeLengths.length;
    const pivots = [];

    // Face 0 (stationary center lateral face in XY plane at z = 0)
    const w0 = edgeLengths[0];
    const face0 = makeQuadPanel(w0, height, lateralMat);
    group.add(face0);

    // Top Base hinged at y = +height/2
    const topPivot = new THREE.Group();
    topPivot.position.set(0, height / 2, 0);
    group.add(topPivot);
    const topBase = makePolygonPanel(basePoly2D, baseMat);
    // When closed (u=0), topBase lies in XZ plane extending into +Z: rotate X by +PI/2
    // Wait: in ShapeGeometry (XY plane), if basePoly2D has y >= 0 extending upward (+Y),
    // rotating X by +PI/2 sends +Y -> +Z!
    topBase.rotation.x = Math.PI / 2;
    topPivot.add(topBase);

    // Bottom Base hinged at y = -height/2
    const botPivot = new THREE.Group();
    botPivot.position.set(0, -height / 2, 0);
    group.add(botPivot);
    const botBase = makePolygonPanel(basePoly2D, baseMat);
    // When closed (u=0), botBase lies in XZ plane extending into +Z
    botBase.rotation.x = Math.PI / 2;
    botPivot.add(botBase);

    // Build lateral chain to the RIGHT (indices 1 .. Math.floor(n/2)) and LEFT (remaining)
    const rightCount = Math.floor((n - 1) / 2);
    const leftCount = (n - 1) - rightCount;

    // Calculate exterior bend angles between consecutive edges from basePoly2D
    // basePoly2D vertices go: v0 = (-w0/2, 0), v1 = (+w0/2, 0), v2, ..., v_{n-1}
    // So edge 0 goes from v0 -> v1 along +X.
    // Interior of polygon is in +Y (when in XY plane, before rotating +PI/2 to +Z).
    const edgeAngles = [];
    for (let i = 0; i < n; i++) {
      const pA = basePoly2D[i];
      const pB = basePoly2D[(i + 1) % n];
      edgeAngles.push(Math.atan2(pB[1] - pA[1], pB[0] - pA[0]));
    }

    // Right chain: edges 1 .. rightCount
    let parentRight = face0;
    let prevWRight = w0;
    for (let k = 1; k <= rightCount; k++) {
      const edgeIdx = k;
      const w = edgeLengths[edgeIdx];
      const piv = new THREE.Group();
      piv.position.set(prevWRight / 2, 0, 0);
      parentRight.add(piv);

      const panel = makeQuadPanel(w, height, lateralMat);
      panel.position.set(w / 2, 0, 0);
      piv.add(panel);

      let dAngle = edgeAngles[edgeIdx] - edgeAngles[edgeIdx - 1];
      while (dAngle <= -Math.PI) dAngle += 2 * Math.PI;
      while (dAngle > Math.PI) dAngle -= 2 * Math.PI;

      // Since +Y in basePoly2D maps to +Z in 3D, a CCW turn (+dAngle in XY) bends into +Z,
      // which is a negative rotation around Y axis!
      pivots.push({ pivot: piv, closedRotY: -dAngle });
      parentRight = panel;
      prevWRight = w;
    }

    // Left chain: edges n-1 down to n - leftCount
    let parentLeft = face0;
    let prevWLeft = w0;
    for (let k = 0; k < leftCount; k++) {
      const edgeIdx = (n - 1 - k);
      const nextIdx = (edgeIdx + 1) % n;
      const w = edgeLengths[edgeIdx];
      const piv = new THREE.Group();
      piv.position.set(-prevWLeft / 2, 0, 0);
      parentLeft.add(piv);

      const panel = makeQuadPanel(w, height, lateralMat);
      panel.position.set(-w / 2, 0, 0);
      piv.add(panel);

      let dAngle = edgeAngles[nextIdx] - edgeAngles[edgeIdx];
      while (dAngle <= -Math.PI) dAngle += 2 * Math.PI;
      while (dAngle > Math.PI) dAngle -= 2 * Math.PI;

      // Bending on the left side in +Z is positive rotation around Y
      pivots.push({ pivot: piv, closedRotY: dAngle });
      parentLeft = panel;
      prevWLeft = w;
    }

    // Height indicator line on right edge of face0
    const hGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(w0 / 2 + 0.12, -height / 2, 0.05),
      new THREE.Vector3(w0 / 2 + 0.12, height / 2, 0.05)
    ]);
    const hLine = new THREE.Line(hGeo, heightLineMat);
    group.add(hLine);

    // Labels
    const lblBase = createLabel('ฐาน (Base)', 'is-base');
    lblBase.position.set(0, 0.15, 0);
    topBase.add(lblBase);

    const lblLat = createLabel('ผิวข้าง', 'is-lateral');
    lblLat.position.set(0, 0, 0.1);
    face0.add(lblLat);

    const lblH = createLabel('สูง h = ' + fmt(height), 'is-height');
    lblH.position.set(w0 / 2 + 0.35, 0, 0.15);
    group.add(lblH);

    const totalP = edgeLengths.reduce((a, b) => a + b, 0);
    const lblPerim = createLabel('กว้าง = ความยาวรอบฐาน (' + fmt(totalP) + ')', 'is-lateral');
    lblPerim.position.set(0, -height / 2 - 0.65, 0.15);
    group.add(lblPerim);

    // Center offset in Z when closed so it orbits nicely
    let maxZ = 0;
    basePoly2D.forEach((p) => { if (p[1] > maxZ) maxZ = p[1]; });
    const closedOffsetZ = -maxZ / 2;

    return {
      type: 'prism',
      group,
      update(u) {
        // u=0 closed, u=1 unfolded
        group.position.z = closedOffsetZ * (1 - u);
        // topPivot: at u=0, rotX = 0 (topBase is at rotX=+PI/2 -> +Z).
        // At u=1, we want topBase flat in XY plane above (+Y): rotX of topBase should be 0 -> topPivot.rotX = -PI/2!
        topPivot.rotation.x = (-Math.PI / 2) * u;
        // botPivot: at u=0, rotX = 0 (botBase is at rotX=+PI/2 -> +Z).
        // At u=1, we want botBase flat in XY plane below (-Y): rotX of botBase should be PI -> botPivot.rotX = +PI/2!
        botPivot.rotation.x = (Math.PI / 2) * u;

        pivots.forEach((p) => {
          p.pivot.rotation.y = p.closedRotY * (1 - u);
        });

        lblBase.visible = state.showLabels;
        lblLat.visible = state.showLabels;
        lblH.visible = state.showLabels;
        lblPerim.visible = state.showLabels && u > 0.72;
      }
    };
  }

  // Build Cylinder Rig (smooth parametric lateral sheet + top/bottom circles)
  function buildCylinderRig(r, height) {
    const group = new THREE.Group();
    modelRoot.add(group);

    const segsX = 64;
    const segsY = 1;
    const latGeo = new THREE.PlaneGeometry(2 * Math.PI * r, height, segsX, segsY);
    const latMesh = new THREE.Mesh(latGeo, lateralMat);
    group.add(latMesh);

    // Border lines for lateral sheet (top, bottom, left, right)
    const borderPoints = new Float32Array((segsX * 2 + 4) * 3);
    const borderGeo = new THREE.BufferGeometry();
    borderGeo.setAttribute('position', new THREE.BufferAttribute(borderPoints, 3));
    const borderLines = new THREE.LineSegments(borderGeo, edgeMat);
    group.add(borderLines);

    // Top Circle hinged at (0, +height/2, 0)
    const topPivot = new THREE.Group();
    topPivot.position.set(0, height / 2, 0);
    group.add(topPivot);

    const circleGeo = new THREE.CircleGeometry(r, 48);
    const topCircle = new THREE.Mesh(circleGeo, baseMat);
    topCircle.position.set(0, r, 0);
    const topEdge = new THREE.LineSegments(new THREE.EdgesGeometry(circleGeo), edgeMat);
    topCircle.add(topEdge);
    const topHolder = new THREE.Group();
    topHolder.rotation.x = Math.PI / 2;
    topHolder.add(topCircle);
    topPivot.add(topHolder);

    // Bottom Circle hinged at (0, -height/2, 0)
    const botPivot = new THREE.Group();
    botPivot.position.set(0, -height / 2, 0);
    group.add(botPivot);

    const botCircle = new THREE.Mesh(circleGeo, baseMat);
    botCircle.position.set(0, r, 0);
    const botEdge = new THREE.LineSegments(new THREE.EdgesGeometry(circleGeo), edgeMat);
    botCircle.add(botEdge);
    const botHolder = new THREE.Group();
    botHolder.rotation.x = Math.PI / 2;
    botHolder.add(botCircle);
    botPivot.add(botHolder);

    // Height line
    const hGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -height / 2, 0),
      new THREE.Vector3(0, height / 2, 0)
    ]);
    const hLine = new THREE.Line(hGeo, heightLineMat);
    group.add(hLine);

    // Labels
    const lblBase = createLabel('ฐานวงกลม (r = ' + fmt(r) + ')', 'is-base');
    lblBase.position.set(0, 0, 0.1);
    topCircle.add(lblBase);

    const lblLat = createLabel('ผิวข้างทรงกระบอก', 'is-lateral');
    lblLat.position.set(0, 0, 0.1);
    group.add(lblLat);

    const lblH = createLabel('สูง h = ' + fmt(height), 'is-height');
    lblH.position.set(0.35, 0, 0.15);
    group.add(lblH);

    const lblPerim = createLabel('กว้าง = 2πr (' + fmt(2 * Math.PI * r) + ')', 'is-lateral');
    lblPerim.position.set(0, -height / 2 - 0.65, 0.15);
    group.add(lblPerim);

    function updateLateralGeometry(u) {
      const pos = latGeo.attributes.position;
      const halfC = Math.PI * r;
      const kappa = (1 - u) / r;

      for (let iy = 0; iy <= segsY; iy++) {
        const y = iy === 0 ? height / 2 : -height / 2;
        for (let ix = 0; ix <= segsX; ix++) {
          const idx = iy * (segsX + 1) + ix;
          const s = -halfC + (2 * halfC * ix) / segsX;
          let x, z;
          if (kappa < 1e-4) {
            x = s;
            z = 0;
          } else {
            const R = 1 / kappa;
            const theta = s * kappa;
            x = R * Math.sin(theta);
            z = R * (1 - Math.cos(theta));
          }
          pos.setXYZ(idx, x, y, z);
        }
      }
      pos.needsUpdate = true;
      latGeo.computeVertexNormals();

      // Update border lines
      const bPos = borderGeo.attributes.position;
      let ptr = 0;
      // Top edge
      for (let ix = 0; ix < segsX; ix++) {
        bPos.setXYZ(ptr++, pos.getX(ix), pos.getY(ix), pos.getZ(ix));
        bPos.setXYZ(ptr++, pos.getX(ix + 1), pos.getY(ix + 1), pos.getZ(ix + 1));
      }
      // Bottom edge
      const rowOff = segsX + 1;
      for (let ix = 0; ix < segsX; ix++) {
        bPos.setXYZ(ptr++, pos.getX(rowOff + ix), pos.getY(rowOff + ix), pos.getZ(rowOff + ix));
        bPos.setXYZ(ptr++, pos.getX(rowOff + ix + 1), pos.getY(rowOff + ix + 1), pos.getZ(rowOff + ix + 1));
      }
      // Left vertical edge
      bPos.setXYZ(ptr++, pos.getX(0), pos.getY(0), pos.getZ(0));
      bPos.setXYZ(ptr++, pos.getX(rowOff), pos.getY(rowOff), pos.getZ(rowOff));
      // Right vertical edge
      bPos.setXYZ(ptr++, pos.getX(segsX), pos.getY(segsX), pos.getZ(segsX));
      bPos.setXYZ(ptr++, pos.getX(rowOff + segsX), pos.getY(rowOff + segsX), pos.getZ(rowOff + segsX));
      bPos.needsUpdate = true;

      // Position height line on the right edge of the cylinder
      const rx = pos.getX(segsX);
      const rz = pos.getZ(segsX);
      const hPos = hGeo.attributes.position;
      hPos.setXYZ(0, rx + 0.12, -height / 2, rz);
      hPos.setXYZ(1, rx + 0.12, height / 2, rz);
      hPos.needsUpdate = true;
      lblH.position.set(rx + 0.4, 0, rz + 0.15);
    }

    return {
      type: 'cyl',
      group,
      update(u) {
        group.position.z = -r * (1 - u);
        topPivot.rotation.x = (-Math.PI / 2) * u;
        botPivot.rotation.x = (Math.PI / 2) * u;
        updateLateralGeometry(u);

        lblBase.visible = state.showLabels;
        lblLat.visible = state.showLabels;
        lblH.visible = state.showLabels;
        lblPerim.visible = state.showLabels && u > 0.72;
      }
    };
  }

  function rebuild3DModel() {
    if (!hasThree) { updateCalculations(); return; }
    clearModel();
    const d = state.dims[state.shape];
    if (state.shape === 'rect') {
      const w = d.w, l = d.l, h = d.h;
      const poly = [[-w / 2, 0], [w / 2, 0], [w / 2, l], [-w / 2, l]];
      activeRig = buildPrismRig([w, l, w, l], poly, h);
    } else if (state.shape === 'tri') {
      const b = d.b, ht = d.ht, h = d.h;
      const side = Math.sqrt((b / 2) * (b / 2) + ht * ht);
      const poly = [[-b / 2, 0], [b / 2, 0], [0, ht]];
      activeRig = buildPrismRig([b, side, side], poly, h);
    } else if (state.shape === 'hex') {
      const a = d.a, h = d.h;
      // Regular hexagon with edge 0 from (-a/2, 0) to (+a/2, 0), interior in +Y
      const poly = [];
      let cx = -a / 2, cy = 0;
      let angle = 0;
      for (let i = 0; i < 6; i++) {
        poly.push([cx, cy]);
        cx += a * Math.cos(angle);
        cy += a * Math.sin(angle);
        angle += Math.PI / 3;
      }
      activeRig = buildPrismRig([a, a, a, a, a, a], poly, h);
    } else if (state.shape === 'cyl') {
      activeRig = buildCylinderRig(d.r, d.h);
    }

    if (activeRig) {
      activeRig.update(state.unfold);
    }
    updateCalculations();
  }

  // =========================================================================
  // CALCULATIONS & UI SLIDERS
  // =========================================================================
  function updateCalculations() {
    const d = state.dims[state.shape];
    const elLat = document.getElementById('calc-lateral');
    const elBases = document.getElementById('calc-bases');
    const elTotal = document.getElementById('calc-total');
    const elVol = document.getElementById('calc-volume');

    if (state.shape === 'rect') {
      const P = 2 * (d.w + d.l);
      const lat = P * d.h;
      const base = d.w * d.l;
      const total = lat + 2 * base;
      const vol = base * d.h;

      renderTex(elLat, `2(${fmt(d.w)} + ${fmt(d.l)}) \\times ${fmt(d.h)} = ${fmt(P)} \\times ${fmt(d.h)} = \\mathbf{${fmt(lat)}}`);
      renderTex(elBases, `2 \\times (${fmt(d.w)} \\times ${fmt(d.l)}) = 2 \\times ${fmt(base)} = \\mathbf{${fmt(2 * base)}}`);
      renderTex(elTotal, `${fmt(lat)} + ${fmt(2 * base)} = \\mathbf{${fmt(total)}}`);
      renderTex(elVol, `(${fmt(d.w)} \\times ${fmt(d.l)}) \\times ${fmt(d.h)} = \\mathbf{${fmt(vol)}}`);
    } else if (state.shape === 'tri') {
      const s = Math.sqrt((d.b / 2) * (d.b / 2) + d.ht * d.ht);
      const P = d.b + 2 * s;
      const lat = P * d.h;
      const base = 0.5 * d.b * d.ht;
      const total = lat + 2 * base;
      const vol = base * d.h;

      renderTex(elLat, `(${fmt(d.b)} + ${fmt(s)} + ${fmt(s)}) \\times ${fmt(d.h)} = ${fmt(P)} \\times ${fmt(d.h)} \\approx \\mathbf{${fmt(lat)}}`);
      renderTex(elBases, `2 \\times \\left(\\tfrac{1}{2} \\times ${fmt(d.b)} \\times ${fmt(d.ht)}\\right) = 2 \\times ${fmt(base)} = \\mathbf{${fmt(2 * base)}}`);
      renderTex(elTotal, `${fmt(lat)} + ${fmt(2 * base)} \\approx \\mathbf{${fmt(total)}}`);
      renderTex(elVol, `${fmt(base)} \\times ${fmt(d.h)} = \\mathbf{${fmt(vol)}}`);
    } else if (state.shape === 'hex') {
      const P = 6 * d.a;
      const lat = P * d.h;
      const base = (3 * Math.sqrt(3) / 2) * d.a * d.a;
      const total = lat + 2 * base;
      const vol = base * d.h;

      renderTex(elLat, `(6 \\times ${fmt(d.a)}) \\times ${fmt(d.h)} = ${fmt(P)} \\times ${fmt(d.h)} = \\mathbf{${fmt(lat)}}`);
      renderTex(elBases, `2 \\times \\left(6 \\times \\tfrac{\\sqrt{3}}{4}(${fmt(d.a)})^2\\right) \\approx \\mathbf{${fmt(2 * base)}}`);
      renderTex(elTotal, `${fmt(lat)} + ${fmt(2 * base)} \\approx \\mathbf{${fmt(total)}}`);
      renderTex(elVol, `${fmt(base)} \\times ${fmt(d.h)} \\approx \\mathbf{${fmt(vol)}}`);
    } else if (state.shape === 'cyl') {
      const r = d.r, h = d.h;
      const latCoeff = 2 * r * h;
      const base2Coeff = 2 * r * r;
      const totalCoeff = latCoeff + base2Coeff;
      const volCoeff = r * r * h;

      if (state.piMode === 'sym') {
        renderTex(elLat, `2\\pi(${fmt(r)})(${fmt(h)}) = \\mathbf{${fmt(latCoeff)}\\pi}`);
        renderTex(elBases, `2\\pi(${fmt(r)})^2 = \\mathbf{${fmt(base2Coeff)}\\pi}`);
        renderTex(elTotal, `${fmt(latCoeff)}\\pi + ${fmt(base2Coeff)}\\pi = \\mathbf{${fmt(totalCoeff)}\\pi}`);
        renderTex(elVol, `\\pi(${fmt(r)})^2(${fmt(h)}) = \\mathbf{${fmt(volCoeff)}\\pi}`);
      } else {
        const piVal = state.piMode === '227' ? 22 / 7 : 3.14;
        const piStr = state.piMode === '227' ? '\\frac{22}{7}' : '3.14';
        renderTex(elLat, `2(${piStr})(${fmt(r)})(${fmt(h)}) \\approx \\mathbf{${fmt(latCoeff * piVal)}}`);
        renderTex(elBases, `2(${piStr})(${fmt(r)})^2 \\approx \\mathbf{${fmt(base2Coeff * piVal)}}`);
        renderTex(elTotal, `${fmt(latCoeff * piVal)} + ${fmt(base2Coeff * piVal)} \\approx \\mathbf{${fmt(totalCoeff * piVal)}}`);
        renderTex(elVol, `(${piStr})(${fmt(r)})^2(${fmt(h)}) \\approx \\mathbf{${fmt(volCoeff * piVal)}}`);
      }
    }
  }

  const sliderConfigs = lessonExamples.sliderConfigs();

  function renderDimSliders() {
    const host = document.getElementById('dim-sliders');
    host.innerHTML = '';
    const cfg = sliderConfigs[state.shape];
    const d = state.dims[state.shape];

    cfg.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'slider-row';

      const lbl = document.createElement('div');
      lbl.className = 'slider-label';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = item.label;
      const valSpan = document.createElement('span');
      valSpan.style.color = 'var(--primary)';
      valSpan.textContent = fmt(d[item.key]);
      lbl.appendChild(nameSpan);
      lbl.appendChild(valSpan);

      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = item.min;
      inp.max = item.max;
      inp.step = item.step;
      inp.value = d[item.key];
      inp.addEventListener('input', () => {
        d[item.key] = parseFloat(inp.value);
        valSpan.textContent = fmt(d[item.key]);
        rebuild3DModel();
      });

      row.appendChild(lbl);
      row.appendChild(inp);
      host.appendChild(row);
    });

    document.getElementById('pi-selector').style.display = state.shape === 'cyl' ? 'flex' : 'none';
  }

  // Shape Selector
  document.querySelectorAll('.shape-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.shape = btn.dataset.shape;
      document.querySelectorAll('.shape-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderDimSliders();
      rebuild3DModel();
    });
  });

  // Pi Mode Selector
  document.querySelectorAll('#pi-selector .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.piMode = btn.dataset.pi;
      document.querySelectorAll('#pi-selector .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateCalculations();
    });
  });

  // Unfold Slider & Animation
  const unfoldSlider = document.getElementById('slider-unfold');
  const unfoldPct = document.getElementById('unfold-pct');
  const btnAnimateUnfold = document.getElementById('btn-animate-unfold');

  function setUnfold(val01) {
    state.unfold = Math.max(0, Math.min(1, val01));
    const pct = Math.round(state.unfold * 100);
    unfoldSlider.value = pct;
    unfoldPct.textContent = pct + '%';
    if (activeRig) activeRig.update(state.unfold);
  }

  unfoldSlider.addEventListener('input', () => {
    state.animatingUnfold = false;
    btnAnimateUnfold.textContent = '▶ คลี่อัตโนมัติ';
    setUnfold(parseFloat(unfoldSlider.value) / 100);
  });

  btnAnimateUnfold.addEventListener('click', () => {
    if (state.animatingUnfold) {
      state.animatingUnfold = false;
      btnAnimateUnfold.textContent = '▶ คลี่อัตโนมัติ';
    } else {
      state.unfoldDir = state.unfold > 0.95 ? -1 : 1;
      state.animatingUnfold = true;
      btnAnimateUnfold.textContent = '⏸ หยุด';
    }
  });

  // Camera Presets
  function setCamera(x, y, z) {
    if (!hasThree || !camera || !controls) return;
    camera.position.set(x, y, z);
    controls.target.set(0, 0, 0);
    controls.update();
  }
  document.getElementById('cam-iso').addEventListener('click', () => setCamera(11, 8.5, 13.5));
  document.getElementById('cam-front').addEventListener('click', () => setCamera(0, 0.5, 17));
  document.getElementById('cam-top').addEventListener('click', () => setCamera(0, 18, 0.01));
  document.getElementById('btn-labels').addEventListener('click', () => {
    state.showLabels = !state.showLabels;
    if (activeRig) activeRig.update(state.unfold);
  });

  // Resize Handling (ResizeObserver + window.resize)
  const stageEl = document.getElementById('canvas-stage');
  function resizeThree() {
    if (!hasThree || !camera || !renderer || !labelRenderer) return;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    renderer.setSize(rect.width, rect.height);
    labelRenderer.setSize(rect.width, rect.height);
  }
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => resizeThree());
    ro.observe(stageEl);
  }
  window.addEventListener('resize', resizeThree);

  // Render Loop
  function animate() {
    if (!hasThree) return;
    requestAnimationFrame(animate);
    if (state.animatingUnfold) {
      let next = state.unfold + state.unfoldDir * 0.008;
      if (next >= 1) {
        next = 1;
        state.animatingUnfold = false;
        btnAnimateUnfold.textContent = '▶ พับกลับ';
      } else if (next <= 0) {
        next = 0;
        state.animatingUnfold = false;
        btnAnimateUnfold.textContent = '▶ คลี่อัตโนมัติ';
      }
      setUnfold(next);
    }
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  }

  // =========================================================================
  // MODE 2: CLASSROOM QUIZ
  // =========================================================================
  const quizBank = lessonExamples.quizBank();

  const quizSelect = document.getElementById('quiz-select');
  quizBank.forEach((item, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = `ข้อ ${idx + 1}: ${item.tag}`;
    quizSelect.appendChild(opt);
  });

  function renderQuiz() {
    const q = quizBank[state.quizIndex];
    quizSelect.value = state.quizIndex;
    document.getElementById('quiz-tag').textContent = q.tag;
    document.getElementById('quiz-counter').textContent = `ข้อที่ ${state.quizIndex + 1} / ${quizBank.length}`;

    const qEl = document.getElementById('quiz-question');
    qEl.innerHTML = q.q.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    renderMathInNode(qEl);

    const hEl = document.getElementById('quiz-hint');
    hEl.innerHTML = '💡 <strong>คำใบ้:</strong> ' + q.hint;
    renderMathInNode(hEl);

    const sEl = document.getElementById('quiz-steps');
    sEl.innerHTML = '';
    q.steps.forEach((st) => {
      const line = document.createElement('div');
      line.innerHTML = st.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      sEl.appendChild(line);
    });
    renderMathInNode(sEl);

    const solBox = document.getElementById('quiz-solution');
    solBox.classList.toggle('visible', state.quizRevealed);
    document.getElementById('btn-toggle-answer').textContent = state.quizRevealed ? 'ซ่อนคำตอบ (Space)' : 'เฉลยคำตอบ (Space)';
  }

  function toggleQuizAnswer() {
    state.quizRevealed = !state.quizRevealed;
    renderQuiz();
  }

  function nextRandomQuiz() {
    let next = Math.floor(Math.random() * quizBank.length);
    if (quizBank.length > 1 && next === state.quizIndex) {
      next = (state.quizIndex + 1) % quizBank.length;
    }
    state.quizIndex = next;
    state.quizRevealed = false;
    renderQuiz();
  }

  quizSelect.addEventListener('change', () => {
    state.quizIndex = parseInt(quizSelect.value, 10) || 0;
    state.quizRevealed = false;
    renderQuiz();
  });

  document.getElementById('btn-toggle-answer').addEventListener('click', toggleQuizAnswer);
  document.getElementById('btn-next-random').addEventListener('click', nextRandomQuiz);
  document.getElementById('btn-prev-quiz').addEventListener('click', () => {
    state.quizIndex = (state.quizIndex - 1 + quizBank.length) % quizBank.length;
    state.quizRevealed = false;
    renderQuiz();
  });

  // Keyboard Shortcuts (Space = toggle answer, R = random quiz)
  window.addEventListener('keydown', (e) => {
    if (state.mode !== 'quiz') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggleQuizAnswer();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      nextRandomQuiz();
    }
  });

  // =========================================================================
  // SCREEN ANNOTATION PEN (touch-action: none)
  // =========================================================================
  const drawCanvas = document.getElementById('draw-canvas');
  const drawCtx = drawCanvas.getContext('2d');
  const drawPalette = document.getElementById('draw-palette');
  const btnPen = document.getElementById('btn-pen');
  let penActive = false;
  let penColor = '#EF4444';
  let isDrawing = false;

  function resizeDrawCanvas() {
    drawCanvas.width = window.innerWidth;
    drawCanvas.height = window.innerHeight;
  }
  resizeDrawCanvas();
  window.addEventListener('resize', resizeDrawCanvas);

  function setPenActive(on) {
    penActive = on;
    drawCanvas.classList.toggle('drawing-active', on);
    drawPalette.classList.toggle('visible', on);
    btnPen.classList.toggle('active', on);
  }

  btnPen.addEventListener('click', () => setPenActive(!penActive));
  document.getElementById('btn-close-draw').addEventListener('click', () => setPenActive(false));
  document.getElementById('btn-clear-draw').addEventListener('click', () => {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  });

  document.querySelectorAll('.color-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      penColor = dot.dataset.color;
      document.querySelectorAll('.color-dot').forEach((d) => d.classList.toggle('active', d === dot));
    });
  });

  drawCanvas.addEventListener('pointerdown', (e) => {
    if (!penActive) return;
    isDrawing = true;
    drawCtx.strokeStyle = penColor;
    drawCtx.lineWidth = 3.5;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.beginPath();
    drawCtx.moveTo(e.clientX, e.clientY);
  });
  drawCanvas.addEventListener('pointermove', (e) => {
    if (!penActive || !isDrawing) return;
    drawCtx.lineTo(e.clientX, e.clientY);
    drawCtx.stroke();
  });
  drawCanvas.addEventListener('pointerup', () => { isDrawing = false; });
  drawCanvas.addEventListener('pointercancel', () => { isDrawing = false; });

  // =========================================================================
  // INIT
  // =========================================================================
  applyTheme(state.theme);
  renderDimSliders();
  rebuild3DModel();
  renderQuiz();
  renderMathInNode(document.body);
  resizeThree();
  animate();
})();

window.KruLessonLoaded = true;
