(function () {
  'use strict';

  /* =====================================================================
   * 1. SAFE UTILITIES & KATEX HELPERS
   * ===================================================================== */
  function storageGet(key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      // ignore storage quota / privacy mode errors
    }
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      el.classList.remove('show');
    }, 2200);
  }

  function renderTex(el, tex, displayMode) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, {
          displayMode: !!displayMode,
          throwOnError: false,
          strict: false
        });
        return;
      } catch (e) {
        el.textContent = tex;
        return;
      }
    }
    el.textContent = tex;
  }

  function autoRenderElement(el) {
    if (!el || typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    } catch (e) {
      // ignore
    }
  }

  function fmtNum(v, maxDec) {
    var dec = maxDec === undefined ? 2 : maxDec;
    if (Math.abs(v) < 1e-9) return '0';
    var rounded = Number(v.toFixed(dec));
    return String(rounded);
  }

  function fmtShift(varName, val) {
    var v = Number(val.toFixed(2));
    if (Math.abs(v) < 1e-9) return varName;
    if (v > 0) return '(' + varName + ' - ' + fmtNum(v) + ')';
    return '(' + varName + ' + ' + fmtNum(Math.abs(v)) + ')';
  }

  function fmtShiftSq(varName, val) {
    var v = Number(val.toFixed(2));
    if (Math.abs(v) < 1e-9) return varName + '^2';
    if (v > 0) return '(' + varName + ' - ' + fmtNum(v) + ')^2';
    return '(' + varName + ' + ' + fmtNum(Math.abs(v)) + ')^2';
  }

  function fmtTerm(coeff, symbol, isFirst) {
    var c = Number(coeff.toFixed(2));
    if (Math.abs(c) < 1e-9) return '';
    var sign = c < 0 ? ' - ' : (isFirst ? '' : ' + ');
    var absC = Math.abs(c);
    if (symbol === '') {
      return sign + fmtNum(absC);
    }
    if (Math.abs(absC - 1) < 1e-9) {
      return sign + symbol;
    }
    return sign + fmtNum(absC) + symbol;
  }

  function isDarkMode() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  /* =====================================================================
   * 2. GLOBAL TOOLBAR: THEME, FONT SCALE, FULLSCREEN, PEN OVERLAY
   * ===================================================================== */
  var fontScales = [1, 1.14, 1.28];
  var fontScaleIdx = 0;

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    storageSet('kru-do-math:theme', theme);
    var btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    if (window.Cone3DLab) window.Cone3DLab.updateTheme();
    if (window.Conic2DLab) window.Conic2DLab.draw();
    if (window.AnalyticLab) window.AnalyticLab.draw();
  }

  var savedTheme = storageGet('kru-do-math:theme', 'light');
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

  document.getElementById('btn-theme').addEventListener('click', function () {
    applyTheme(isDarkMode() ? 'light' : 'dark');
  });

  document.getElementById('btn-font-scale').addEventListener('click', function () {
    fontScaleIdx = (fontScaleIdx + 1) % fontScales.length;
    var s = fontScales[fontScaleIdx];
    document.documentElement.style.setProperty('--font-scale', String(s));
    showToast('ขนาดตัวอักษร ' + Math.round(s * 100) + '%');
  });

  document.getElementById('btn-fullscreen').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    } catch (e) {
      showToast('เบราว์เซอร์ไม่รองรับโหมดเต็มจอในหน้าต่างนี้');
    }
  });

  /* Screen Annotation Pen */
  var penCanvas = document.getElementById('pen-overlay');
  var penCtx = penCanvas.getContext('2d');
  var penDock = document.getElementById('pen-dock');
  var btnPen = document.getElementById('btn-pen');
  var penActive = false;
  var penDrawing = false;
  var penColor = '#E11D48';

  function resizePenCanvas() {
    var dpr = window.devicePixelRatio || 1;
    penCanvas.width = Math.floor(window.innerWidth * dpr);
    penCanvas.height = Math.floor(window.innerHeight * dpr);
    penCanvas.style.width = window.innerWidth + 'px';
    penCanvas.style.height = window.innerHeight + 'px';
    penCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizePenCanvas();
  window.addEventListener('resize', resizePenCanvas);

  function setPenActive(active) {
    penActive = active;
    penCanvas.classList.toggle('drawing-active', active);
    penDock.classList.toggle('visible', active);
    btnPen.classList.toggle('active', active);
  }

  btnPen.addEventListener('click', function () {
    setPenActive(!penActive);
  });
  document.getElementById('pen-close').addEventListener('click', function () {
    setPenActive(false);
  });
  document.getElementById('pen-clear').addEventListener('click', function () {
    penCtx.clearRect(0, 0, penCanvas.width, penCanvas.height);
  });

  document.querySelectorAll('.pen-swatch').forEach(function (sw) {
    sw.addEventListener('click', function () {
      document.querySelectorAll('.pen-swatch').forEach(function (b) { b.classList.remove('active'); });
      sw.classList.add('active');
      penColor = sw.getAttribute('data-color') || '#E11D48';
    });
  });

  penCanvas.addEventListener('pointerdown', function (e) {
    if (!penActive) return;
    penDrawing = true;
    penCanvas.setPointerCapture(e.pointerId);
    penCtx.strokeStyle = penColor;
    penCtx.lineWidth = 3.5;
    penCtx.lineCap = 'round';
    penCtx.lineJoin = 'round';
    penCtx.beginPath();
    penCtx.moveTo(e.clientX, e.clientY);
  });
  penCanvas.addEventListener('pointermove', function (e) {
    if (!penActive || !penDrawing) return;
    penCtx.lineTo(e.clientX, e.clientY);
    penCtx.stroke();
  });
  penCanvas.addEventListener('pointerup', function () {
    penDrawing = false;
  });
  penCanvas.addEventListener('pointercancel', function () {
    penDrawing = false;
  });

  /* =====================================================================
   * 3. MODE & SUBTAB NAVIGATION
   * ===================================================================== */
  var activeMode = 'explore';
  var activeSubtab = 'cone3d';

  function switchMode(mode) {
    activeMode = mode;
    document.querySelectorAll('.mode-tab').forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-mode') === mode);
    });
    document.querySelectorAll('.mode-section').forEach(function (s) {
      s.classList.toggle('active', s.id === 'mode-' + mode);
    });
    if (mode === 'explore') {
      refreshActiveSubtab();
    } else if (mode === 'summary') {
      autoRenderElement(document.getElementById('mode-summary'));
    }
  }

  function switchSubtab(subtab) {
    activeSubtab = subtab;
    document.querySelectorAll('.subtab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-subtab') === subtab);
    });
    document.querySelectorAll('.subtab-panel').forEach(function (p) {
      p.classList.toggle('active', p.id === 'subtab-' + subtab);
    });
    refreshActiveSubtab();
  }

  function refreshActiveSubtab() {
    requestAnimationFrame(function () {
      if (activeSubtab === 'cone3d' && window.Cone3DLab) {
        window.Cone3DLab.resize();
      } else if (activeSubtab === 'conic2d' && window.Conic2DLab) {
        window.Conic2DLab.resize();
      } else if (activeSubtab === 'analytic' && window.AnalyticLab) {
        window.AnalyticLab.resize();
      }
    });
  }

  document.querySelectorAll('.mode-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchMode(btn.getAttribute('data-mode'));
    });
  });

  document.querySelectorAll('.subtab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchSubtab(btn.getAttribute('data-subtab'));
    });
  });

  /* =====================================================================
   * 4. SUBTAB 1: 3D DOUBLE-NAPPED CONE SLICER (Three.js r128)
   * ===================================================================== */
  function initCone3DLab() {
    var container = document.getElementById('cone3d-container');
    if (!container || typeof THREE === 'undefined') return null;

    var ALPHA_DEG = 60;
    var ALPHA_RAD = ALPHA_DEG * Math.PI / 180;
    var TAN_ALPHA = Math.tan(ALPHA_RAD);
    var CONE_H = 3.4;
    var CONE_R = CONE_H / TAN_ALPHA;

    var state = {
      thetaDeg: 0,
      z0: 1.5,
      wireframe: true,
      showLabels: true,
      autoRotate: false,
      showPlane: true
    };

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(6.4, 3.8, 7.2);

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    var labelRenderer = new THREE.CSS2DRenderer();
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.left = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    container.appendChild(labelRenderer.domElement);

    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4;
    controls.maxDistance = 18;
    controls.target.set(0, 0.2, 0);

    /* Lighting - Bright & Crisp */
    var ambientLight = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambientLight);

    var dirLight1 = new THREE.DirectionalLight(0xffffff, 0.82);
    dirLight1.position.set(8, 12, 10);
    scene.add(dirLight1);

    var dirLight2 = new THREE.DirectionalLight(0x93c5fd, 0.45);
    dirLight2.position.set(-8, -6, -8);
    scene.add(dirLight2);

    /* Reference Grid & Central Vertical Axis */
    var gridHelper = new THREE.GridHelper(12, 12, 0x94a3b8, 0xcbd5e1);
    gridHelper.position.y = -CONE_H - 0.02;
    scene.add(gridHelper);

    var axisGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -CONE_H - 0.5, 0),
      new THREE.Vector3(0, CONE_H + 0.6, 0)
    ]);
    var axisMat = new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.18, gapSize: 0.12 });
    var axisLine = new THREE.Line(axisGeom, axisMat);
    axisLine.computeLineDistances();
    scene.add(axisLine);

    /* Double-Napped Cone Group */
    var coneGroup = new THREE.Group();
    scene.add(coneGroup);

    var coneMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.24,
      roughness: 0.2,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    /* Upper cone: apex at (0,0,0), base at y = +CONE_H */
    var upperConeGeom = new THREE.ConeGeometry(CONE_R, CONE_H, 64, 1, true);
    upperConeGeom.rotateX(Math.PI);
    upperConeGeom.translate(0, CONE_H / 2, 0);
    var upperCone = new THREE.Mesh(upperConeGeom, coneMat);
    coneGroup.add(upperCone);

    /* Lower cone: apex at (0,0,0), base at y = -CONE_H */
    var lowerConeGeom = new THREE.ConeGeometry(CONE_R, CONE_H, 64, 1, true);
    lowerConeGeom.translate(0, -CONE_H / 2, 0);
    var lowerCone = new THREE.Mesh(lowerConeGeom, coneMat);
    coneGroup.add(lowerCone);

    /* Subtle wireframe rings & generatrix lines */
    var wireGroup = new THREE.Group();
    coneGroup.add(wireGroup);
    var wireMat = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.35 });

    function addConeRings(sign) {
      var levels = [0.25, 0.5, 0.75, 1.0];
      levels.forEach(function (frac) {
        var y = sign * CONE_H * frac;
        var r = CONE_R * frac;
        var pts = [];
        for (var i = 0; i <= 64; i++) {
          var a = (i / 64) * Math.PI * 2;
          pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
        }
        wireGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
      });
      for (var g = 0; g < 8; g++) {
        var ang = (g / 8) * Math.PI * 2;
        var gPts = [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(CONE_R * Math.cos(ang), sign * CONE_H, CONE_R * Math.sin(ang))
        ];
        wireGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(gPts), wireMat));
      }
    }
    addConeRings(1);
    addConeRings(-1);

    /* Apex marker */
    var apexMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    coneGroup.add(apexMesh);

    /* Cutting Plane */
    var planeGroup = new THREE.Group();
    scene.add(planeGroup);
    var planeW = 6.2;
    var planeD = 6.2;
    var planeGeom = new THREE.PlaneGeometry(planeW, planeD);
    planeGeom.rotateX(-Math.PI / 2);
    var planeMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.22,
      roughness: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var planeMesh = new THREE.Mesh(planeGeom, planeMat);
    planeGroup.add(planeMesh);

    var planeEdgeGeom = new THREE.EdgesGeometry(planeGeom);
    var planeEdgeMat = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.75 });
    var planeEdges = new THREE.LineSegments(planeEdgeGeom, planeEdgeMat);
    planeGroup.add(planeEdges);

    /* Intersection Curve Group */
    var curveGroup = new THREE.Group();
    scene.add(curveGroup);

    /* CSS2D Pinned Label */
    var labelDiv = document.createElement('div');
    labelDiv.className = 'css2d-label';
    var labelObj = new THREE.CSS2DObject(labelDiv);
    scene.add(labelObj);

    var apexLabelDiv = document.createElement('div');
    apexLabelDiv.className = 'css2d-label';
    apexLabelDiv.style.fontSize = '0.75rem';
    apexLabelDiv.style.opacity = '0.88';
    var apexLabelObj = new THREE.CSS2DObject(apexLabelDiv);
    apexLabelObj.position.set(CONE_R * 0.75, CONE_H * 0.75, 0);
    scene.add(apexLabelObj);

    function classifyConic(thetaDeg, z0) {
      var deg = thetaDeg;
      var eVal = Math.sin(deg * Math.PI / 180) / Math.sin(ALPHA_RAD);
      var isDegenerate = Math.abs(z0) < 0.06;

      if (isDegenerate) {
        if (deg < ALPHA_DEG) {
          return {
            key: 'degen',
            name: 'ภาคตัดกรวยลดรูป (จุด)',
            colorHex: '#64748B',
            colorInt: 0x64748b,
            condTex: 'z_0 = 0,\\; \\theta < \\alpha \\Rightarrow \\text{จุดยอดกรวย}',
            eText: fmtNum(eVal, 2),
            desc: 'ระนาบตัดผ่านจุดยอดกรวยพอดี (z₀ = 0) จึงได้รอยตัดเป็นเพียงจุด 1 จุด'
          };
        } else if (Math.abs(deg - ALPHA_DEG) < 0.5) {
          return {
            key: 'degen',
            name: 'ภาคตัดกรวยลดรูป (เส้นตรง 1 เส้น)',
            colorHex: '#64748B',
            colorInt: 0x64748b,
            condTex: 'z_0 = 0,\\; \\theta = \\alpha \\Rightarrow \\text{เส้นตรง 1 เส้น}',
            eText: '1.00',
            desc: 'ระนาบตัดผ่านจุดยอดและสัมผัสผิวกรวยพอดี ได้รอยตัดเป็นเส้นตรง 1 เส้น'
          };
        }
        return {
          key: 'degen',
          name: 'ภาคตัดกรวยลดรูป (เส้นตรงตัดกัน 2 เส้น)',
          colorHex: '#64748B',
          colorInt: 0x64748b,
          condTex: 'z_0 = 0,\\; \\theta > \\alpha \\Rightarrow \\text{เส้นตรงตัดกัน 2 เส้น}',
          eText: fmtNum(eVal, 2),
          desc: 'ระนาบตัดผ่านจุดยอดกรวยด้วยมุมชันกว่ากรวย ได้รอยตัดเป็นเส้นตรงตัดกัน 2 เส้น'
        };
      }

      if (deg < 0.5) {
        return {
          key: 'circle',
          name: 'วงกลม (Circle)',
          colorHex: '#2563EB',
          colorInt: 0x2563eb,
          condTex: '\\theta = 0^\\circ \\; (e = 0)',
          eText: '0.00',
          desc: 'ระนาบตัดตั้งฉากกับแกนกรวย (ขนานกับฐาน) รอยตัดจึงเป็นวงกลมสมบูรณ์'
        };
      } else if (deg < ALPHA_DEG - 0.5) {
        return {
          key: 'ellipse',
          name: 'วงรี (Ellipse)',
          colorHex: '#059669',
          colorInt: 0x059669,
          condTex: '0^\\circ < \\theta < \\alpha \\; (0 < e < 1)',
          eText: fmtNum(eVal, 2),
          desc: 'ระนาบตัดเอียงน้อยกว่าความชันของกรวย ตัดผ่านกรวยเพียงด้านเดียวเกิดเป็นเส้นโค้งปิด (วงรี)'
        };
      } else if (Math.abs(deg - ALPHA_DEG) <= 0.5) {
        return {
          key: 'parabola',
          name: 'พาราโบลา (Parabola)',
          colorHex: '#D97706',
          colorInt: 0xd97706,
          condTex: '\\theta = \\alpha = 60^\\circ \\; (e = 1)',
          eText: '1.00',
          desc: 'ระนาบตัดขนานกับเส้นกำเนิดกรวยพอดี (θ = α) เกิดเส้นโค้งปลายเปิด 1 กิ่ง'
        };
      } else {
        return {
          key: 'hyperbola',
          name: 'ไฮเพอร์โบลา (Hyperbola)',
          colorHex: '#E11D48',
          colorInt: 0xe11d48,
          condTex: '\\theta > \\alpha \\; (e > 1)',
          eText: fmtNum(eVal, 2),
          desc: 'ระนาบตัดชันกว่าผิวกรวย (θ > α) จึงตัดผ่านทั้งกรวยบนและกรวยล่าง เกิดเส้นโค้ง 2 กิ่ง'
        };
      }
    }

    function disposeGroup(grp) {
      while (grp.children.length > 0) {
        var child = grp.children[0];
        grp.remove(child);
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      }
    }

    function buildNappeSegments(sign, thetaRad, z0) {
      // Plane: y = z0 + x * tan(theta)
      // Cone: x = (sign * y / tan(alpha)) * cos(phi), z = (sign * y / tan(alpha)) * sin(phi)
      // => y * (1 - sign * (tan(theta)/tan(alpha)) * cos(phi)) = z0
      var k = Math.tan(thetaRad) / TAN_ALPHA;
      var steps = 320;
      var segments = [];
      var current = [];

      for (var i = 0; i <= steps; i++) {
        var phi = (i / steps) * Math.PI * 2;
        var denom = 1 - sign * k * Math.cos(phi);
        var valid = false;
        var y = 0;
        if (Math.abs(denom) > 1e-4) {
          y = z0 / denom;
          if (sign > 0 && y >= 0 && y <= CONE_H) valid = true;
          if (sign < 0 && y <= 0 && y >= -CONE_H) valid = true;
        }
        if (valid) {
          var r = Math.abs(y) / TAN_ALPHA;
          var x = r * Math.cos(phi);
          var z = r * Math.sin(phi);
          var pt = new THREE.Vector3(x, y, z);
          if (current.length > 0 && pt.distanceTo(current[current.length - 1]) > 0.65) {
            if (current.length >= 2) segments.push(current);
            current = [pt];
          } else {
            current.push(pt);
          }
        } else {
          if (current.length >= 2) segments.push(current);
          current = [];
        }
      }
      if (current.length >= 2) segments.push(current);

      // Merge wrap-around segment if closed loop
      if (segments.length >= 2) {
        var firstSeg = segments[0];
        var lastSeg = segments[segments.length - 1];
        if (firstSeg[0].distanceTo(lastSeg[lastSeg.length - 1]) < 0.25) {
          segments[0] = lastSeg.concat(firstSeg.slice(1));
          segments.pop();
        }
      }
      return segments;
    }

    function updateScene() {
      var thetaDeg = state.thetaDeg;
      var thetaRad = thetaDeg * Math.PI / 180;
      var z0 = state.z0;
      var info = classifyConic(thetaDeg, z0);

      // Position and tilt plane: y = z0 + x * tan(theta)
      // Rotating around Z by +thetaRad maps (x, 0, z) -> (x cos t, x sin t, z),
      // so y = x tan t. Add y offset z0!
      planeGroup.visible = state.showPlane;
      planeGroup.position.set(0, z0, 0);
      planeGroup.rotation.set(0, 0, thetaRad);
      planeMat.color.setHex(info.colorInt);
      planeEdgeMat.color.setHex(info.colorInt);

      // Rebuild intersection curves
      disposeGroup(curveGroup);
      var coreMat = new THREE.MeshBasicMaterial({ color: info.colorInt });
      var glowMat = new THREE.MeshBasicMaterial({
        color: info.colorInt,
        transparent: true,
        opacity: 0.28
      });

      var allSegs = buildNappeSegments(1, thetaRad, z0).concat(buildNappeSegments(-1, thetaRad, z0));
      var anchorPt = new THREE.Vector3(0, z0, 0);

      if (Math.abs(z0) < 0.06 && thetaDeg < ALPHA_DEG) {
        var dotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 18), coreMat);
        curveGroup.add(dotMesh);
        anchorPt.set(0, 0.35, 0);
      } else {
        allSegs.forEach(function (pts) {
          if (pts.length < 2) return;
          var closed = pts[0].distanceTo(pts[pts.length - 1]) < 0.12 && pts.length > 20;
          var curve = new THREE.CatmullRomCurve3(pts, closed);
          var segCount = Math.min(180, Math.max(24, pts.length * 2));
          var tubeGeom = new THREE.TubeGeometry(curve, segCount, 0.05, 10, closed);
          var glowGeom = new THREE.TubeGeometry(curve, segCount, 0.1, 8, closed);
          curveGroup.add(new THREE.Mesh(tubeGeom, coreMat));
          curveGroup.add(new THREE.Mesh(glowGeom, glowMat));
        });
        if (allSegs.length > 0 && allSegs[0].length > 0) {
          var midIdx = Math.floor(allSegs[0].length / 2);
          anchorPt.copy(allSegs[0][midIdx]);
          anchorPt.y += 0.35;
        }
      }

      // Update CSS2D labels
      labelObj.visible = state.showLabels;
      apexLabelObj.visible = state.showLabels;
      labelObj.position.copy(anchorPt);
      labelDiv.style.borderColor = info.colorHex;
      labelDiv.innerHTML = '<span style="color:' + info.colorHex + ';">' + info.name + '</span> &nbsp;<span id="lbl3d-math"></span>';
      renderTex(labelDiv.querySelector('#lbl3d-math'), info.condTex, false);
      renderTex(apexLabelDiv, '\\alpha = 60^\\circ', false);

      // Update HUD & Side Panel
      var badge = document.getElementById('cone3d-type-badge');
      if (badge) {
        badge.textContent = info.name;
        badge.style.background = info.colorHex;
      }
      renderTex(document.getElementById('cone3d-cond-math'), info.condTex, false);
      document.getElementById('val-theta').textContent = thetaDeg + '°';
      document.getElementById('val-z0').textContent = fmtNum(z0, 2);
      document.getElementById('cone3d-prop-type').textContent = info.name;
      document.getElementById('cone3d-prop-e').textContent = info.eText;
      document.getElementById('cone3d-prop-desc').textContent = info.desc;

      var tanT = Math.tan(thetaRad);
      var planeTex = 'z = ' + fmtNum(z0, 2) + (Math.abs(tanT) > 1e-3 ? ' + ' + fmtNum(tanT, 2) + 'x' : '') +
        '\\;\\;(\\theta = ' + thetaDeg + '^\\circ,\\; \\alpha = 60^\\circ)';
      renderTex(document.getElementById('cone3d-eq-plane'), planeTex, false);

      // Highlight matching preset button
      document.querySelectorAll('[data-cone-preset]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-cone-preset') === info.key);
      });
    }

    function updateTheme() {
      var dark = isDarkMode();
      scene.background = new THREE.Color(dark ? 0x0f172a : 0xf1f5f9);
      gridHelper.material.color.setHex(dark ? 0x334155 : 0xcbd5e1);
      coneMat.opacity = dark ? 0.30 : 0.24;
      wireMat.opacity = dark ? 0.42 : 0.32;
    }

    function resize() {
      var w = container.clientWidth;
      var h = container.clientHeight;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      labelRenderer.setSize(w, h);
    }

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        resize();
      });
      ro.observe(container);
    }
    window.addEventListener('resize', resize);

    /* UI Bindings */
    var slTheta = document.getElementById('slider-theta');
    var slZ0 = document.getElementById('slider-z0');

    slTheta.addEventListener('input', function () {
      state.thetaDeg = parseFloat(slTheta.value);
      updateScene();
    });
    slZ0.addEventListener('input', function () {
      state.z0 = parseFloat(slZ0.value);
      updateScene();
    });

    var presets = lessonExamples.presets();

    document.querySelectorAll('[data-cone-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = presets[btn.getAttribute('data-cone-preset')];
        if (!p) return;
        state.thetaDeg = p.theta;
        state.z0 = p.z0;
        slTheta.value = String(p.theta);
        slZ0.value = String(p.z0);
        updateScene();
      });
    });

    document.getElementById('cam-iso').addEventListener('click', function () {
      camera.position.set(6.4, 3.8, 7.2);
      controls.target.set(0, 0.2, 0);
      controls.update();
    });
    document.getElementById('cam-side').addEventListener('click', function () {
      camera.position.set(0, 0.6, 10.2);
      controls.target.set(0, 0.2, 0);
      controls.update();
    });
    document.getElementById('cam-top').addEventListener('click', function () {
      camera.position.set(0.01, 10.5, 0.01);
      controls.target.set(0, 0, 0);
      controls.update();
    });
    document.getElementById('toggle-wire').addEventListener('click', function () {
      state.wireframe = !state.wireframe;
      wireGroup.visible = state.wireframe;
      this.classList.toggle('active', state.wireframe);
    });
    document.getElementById('toggle-labels3d').addEventListener('click', function () {
      state.showLabels = !state.showLabels;
      labelObj.visible = state.showLabels;
      apexLabelObj.visible = state.showLabels;
      this.classList.toggle('active', state.showLabels);
    });
    document.getElementById('chk-auto-rotate').addEventListener('change', function () {
      state.autoRotate = this.checked;
    });
    document.getElementById('chk-plane-visible').addEventListener('change', function () {
      state.showPlane = this.checked;
      planeGroup.visible = state.showPlane;
    });

    /* Render Loop */
    function animate() {
      requestAnimationFrame(animate);
      if (activeMode === 'explore' && activeSubtab === 'cone3d') {
        if (state.autoRotate) {
          controls.autoRotate = true;
          controls.autoRotateSpeed = 1.6;
        } else {
          controls.autoRotate = false;
        }
        controls.update();
        renderer.render(scene, camera);
        labelRenderer.render(scene, camera);
      }
    }

    updateTheme();
    resize();
    updateScene();
    animate();

    return {
      resize: resize,
      updateTheme: updateTheme,
      updateScene: updateScene
    };
  }

  /* =====================================================================
   * 5. SUBTAB 2: INTERACTIVE 2D CONIC SECTIONS LAB
   * ===================================================================== */
  function initConic2DLab() {
    var canvas = document.getElementById('conic2d-canvas');
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');

    var state = {
      type: 'circle',
      orient: 'h', // 'h' = horizontal main axis (X), 'v' = vertical main axis (Y)
      h: 0,
      k: 0,
      r: 4,
      c: 2,
      a: 5,
      b: 3,
      showFoci: true,
      showAux: true,
      showLR: true,
      draggingCenter: false
    };

    var view = { w: 600, h: 500, scale: 32, cx: 300, cy: 250 };

    function toScreen(x, y) {
      return { x: view.cx + x * view.scale, y: view.cy - y * view.scale };
    }
    function toMath(sx, sy) {
      return { x: (sx - view.cx) / view.scale, y: (view.cy - sy) / view.scale };
    }

    function resize() {
      var parent = canvas.parentElement;
      if (!parent) return;
      var w = parent.clientWidth;
      var h = parent.clientHeight;
      if (w < 10 || h < 10) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      view.w = w;
      view.h = h;
      view.cx = w / 2;
      view.cy = h / 2;
      view.scale = Math.max(20, Math.min(w, h) / 18);
      draw();
    }

    function drawGrid() {
      var dark = isDarkMode();
      ctx.fillStyle = dark ? '#0F172A' : '#FFFFFF';
      ctx.fillRect(0, 0, view.w, view.h);

      var minX = Math.floor(-view.cx / view.scale) - 1;
      var maxX = Math.ceil((view.w - view.cx) / view.scale) + 1;
      var minY = Math.floor(-(view.h - view.cy) / view.scale) - 1;
      var maxY = Math.ceil(view.cy / view.scale) + 1;

      ctx.lineWidth = 1;
      ctx.strokeStyle = dark ? '#1E293B' : '#E2E8F0';
      ctx.beginPath();
      for (var gx = minX; gx <= maxX; gx++) {
        var sx = view.cx + gx * view.scale;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, view.h);
      }
      for (var gy = minY; gy <= maxY; gy++) {
        var sy = view.cy - gy * view.scale;
        ctx.moveTo(0, sy);
        ctx.lineTo(view.w, sy);
      }
      ctx.stroke();

      // Axes
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = dark ? '#64748B' : '#475569';
      ctx.beginPath();
      ctx.moveTo(0, view.cy);
      ctx.lineTo(view.w, view.cy);
      ctx.moveTo(view.cx, 0);
      ctx.lineTo(view.cx, view.h);
      ctx.stroke();

      // Axis labels & ticks
      ctx.fillStyle = dark ? '#94A3B8' : '#64748B';
      ctx.font = '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (var tx = minX; tx <= maxX; tx++) {
        if (tx === 0 || tx % 2 !== 0) continue;
        var psx = view.cx + tx * view.scale;
        ctx.fillText(String(tx), psx, view.cy + 5);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (var ty = minY; ty <= maxY; ty++) {
        if (ty === 0 || ty % 2 !== 0) continue;
        var psy = view.cy - ty * view.scale;
        ctx.fillText(String(ty), view.cx - 6, psy);
      }
      ctx.fillStyle = dark ? '#E2E8F0' : '#0F172A';
      ctx.font = '700 13px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('X', view.w - 10, view.cy - 14);
      ctx.textAlign = 'left';
      ctx.fillText('Y', view.cx + 10, 14);
    }

    function drawPoint(mx, my, color, label, offsetX, offsetY) {
      var p = toScreen(mx, my);
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isDarkMode() ? '#0F172A' : '#FFFFFF';
      ctx.stroke();

      if (label) {
        ctx.font = '700 12px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(label, p.x + (offsetX || 8), p.y + (offsetY || -6));
      }
      ctx.restore();
    }

    function drawDashedLine(x1, y1, x2, y2, color, dash) {
      var p1 = toScreen(x1, y1);
      var p2 = toScreen(x2, y2);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.setLineDash(dash || [6, 5]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    function drawSegment(x1, y1, x2, y2, color, width) {
      var p1 = toScreen(x1, y1);
      var p2 = toScreen(x2, y2);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width || 2.4;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      drawGrid();
      var h = state.h;
      var k = state.k;
      var type = state.type;
      var orient = state.orient;

      if (type === 'circle') {
        var r = state.r;
        var sc = toScreen(h, k);
        ctx.save();
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, r * view.scale, 0, Math.PI * 2);
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
        ctx.fill();
        ctx.restore();

        if (state.showAux) {
          drawDashedLine(h, k, h + r, k, '#059669', [5, 4]);
          var midR = toScreen(h + r / 2, k);
          ctx.fillStyle = '#059669';
          ctx.font = '700 12px "Noto Sans Thai", sans-serif';
          ctx.fillText('r = ' + fmtNum(r), midR.x - 14, midR.y - 8);
        }
        drawPoint(h, k, '#2563EB', 'C(' + fmtNum(h) + ', ' + fmtNum(k) + ')');
      } else if (type === 'parabola') {
        var c = state.c;
        if (Math.abs(c) < 0.1) c = 0.5;
        ctx.save();
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        var started = false;
        for (var t = -14; t <= 14; t += 0.08) {
          var px, py;
          if (orient === 'v') {
            // (x-h)^2 = 4c(y-k)
            px = h + t;
            py = k + (t * t) / (4 * c);
          } else {
            // (y-k)^2 = 4c(x-h)
            py = k + t;
            px = h + (t * t) / (4 * c);
          }
          var sp = toScreen(px, py);
          if (sp.x >= -100 && sp.x <= view.w + 100 && sp.y >= -100 && sp.y <= view.h + 100) {
            if (!started) { ctx.moveTo(sp.x, sp.y); started = true; }
            else { ctx.lineTo(sp.x, sp.y); }
          } else {
            started = false;
          }
        }
        ctx.stroke();
        ctx.restore();

        if (orient === 'v') {
          if (state.showAux) {
            drawDashedLine(-20, k - c, 20, k - c, '#7C3AED', [7, 5]);
            drawDashedLine(h, -20, h, 20, '#94A3B8', [4, 4]);
          }
          if (state.showLR) {
            drawSegment(h - 2 * c, k + c, h + 2 * c, k + c, '#059669', 2.2);
          }
          if (state.showFoci) {
            drawPoint(h, k + c, '#E11D48', 'F(' + fmtNum(h) + ', ' + fmtNum(k + c) + ')');
          }
        } else {
          if (state.showAux) {
            drawDashedLine(h - c, -20, h - c, 20, '#7C3AED', [7, 5]);
            drawDashedLine(-20, k, 20, k, '#94A3B8', [4, 4]);
          }
          if (state.showLR) {
            drawSegment(h + c, k - 2 * c, h + c, k + 2 * c, '#059669', 2.2);
          }
          if (state.showFoci) {
            drawPoint(h + c, k, '#E11D48', 'F(' + fmtNum(h + c) + ', ' + fmtNum(k) + ')');
          }
        }
        drawPoint(h, k, '#2563EB', 'V(' + fmtNum(h) + ', ' + fmtNum(k) + ')');
      } else if (type === 'ellipse') {
        var a = Math.max(state.a, state.b + 0.5);
        var b = Math.min(state.b, a - 0.5);
        var rx = orient === 'h' ? a : b;
        var ry = orient === 'h' ? b : a;
        var ce = Math.sqrt(Math.max(0, a * a - b * b));
        var scE = toScreen(h, k);

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(scE.x, scE.y, rx * view.scale, ry * view.scale, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(5, 150, 105, 0.08)';
        ctx.fill();
        ctx.restore();

        if (state.showAux) {
          drawDashedLine(h - rx, k, h + rx, k, '#94A3B8', [4, 4]);
          drawDashedLine(h, k - ry, h, k + ry, '#94A3B8', [4, 4]);
        }
        var lrHalf = (b * b) / a;
        if (orient === 'h') {
          if (state.showLR) {
            drawSegment(h + ce, k - lrHalf, h + ce, k + lrHalf, '#D97706', 2.2);
            drawSegment(h - ce, k - lrHalf, h - ce, k + lrHalf, '#D97706', 2.2);
          }
          if (state.showFoci) {
            drawPoint(h - a, k, '#059669', 'V1', -20, -6);
            drawPoint(h + a, k, '#059669', 'V2');
            drawPoint(h - ce, k, '#E11D48', 'F1', -18, 16);
            drawPoint(h + ce, k, '#E11D48', 'F2', 6, 16);
          }
        } else {
          if (state.showLR) {
            drawSegment(h - lrHalf, k + ce, h + lrHalf, k + ce, '#D97706', 2.2);
            drawSegment(h - lrHalf, k - ce, h + lrHalf, k - ce, '#D97706', 2.2);
          }
          if (state.showFoci) {
            drawPoint(h, k - a, '#059669', 'V1', 8, 12);
            drawPoint(h, k + a, '#059669', 'V2');
            drawPoint(h, k - ce, '#E11D48', 'F1', 8, 12);
            drawPoint(h, k + ce, '#E11D48', 'F2');
          }
        }
        drawPoint(h, k, '#2563EB', 'C');
      } else if (type === 'hyperbola') {
        var ah = state.a;
        var bh = state.b;
        var ch = Math.sqrt(ah * ah + bh * bh);
        var rxH = orient === 'h' ? ah : bh;
        var ryH = orient === 'h' ? bh : ah;

        if (state.showAux) {
          // Central rectangle
          var pTL = toScreen(h - rxH, k + ryH);
          var pBR = toScreen(h + rxH, k - ryH);
          ctx.save();
          ctx.strokeStyle = '#94A3B8';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.4;
          ctx.strokeRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);
          ctx.restore();

          // Asymptotes
          var slopeA = ryH / rxH;
          drawDashedLine(h - 18, k - 18 * slopeA, h + 18, k + 18 * slopeA, '#7C3AED', [7, 5]);
          drawDashedLine(h - 18, k + 18 * slopeA, h + 18, k - 18 * slopeA, '#7C3AED', [7, 5]);
        }

        // Draw two branches via parametric sec/tan or cosh/sinh
        ctx.save();
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 3;
        [-1, 1].forEach(function (sgn) {
          ctx.beginPath();
          var startedH = false;
          for (var u = -2.4; u <= 2.4; u += 0.04) {
            var hx, hy;
            if (orient === 'h') {
              hx = h + sgn * ah * Math.cosh(u);
              hy = k + bh * Math.sinh(u);
            } else {
              hx = h + bh * Math.sinh(u);
              hy = k + sgn * ah * Math.cosh(u);
            }
            var spH = toScreen(hx, hy);
            if (spH.x >= -120 && spH.x <= view.w + 120 && spH.y >= -120 && spH.y <= view.h + 120) {
              if (!startedH) { ctx.moveTo(spH.x, spH.y); startedH = true; }
              else { ctx.lineTo(spH.x, spH.y); }
            } else {
              startedH = false;
            }
          }
          ctx.stroke();
        });
        ctx.restore();

        var lrH = (bh * bh) / ah;
        if (orient === 'h') {
          if (state.showLR) {
            drawSegment(h + ch, k - lrH, h + ch, k + lrH, '#D97706', 2.2);
            drawSegment(h - ch, k - lrH, h - ch, k + lrH, '#D97706', 2.2);
          }
          if (state.showFoci) {
            drawPoint(h - ah, k, '#059669', 'V1', -20, -8);
            drawPoint(h + ah, k, '#059669', 'V2');
            drawPoint(h - ch, k, '#E11D48', 'F1', -20, 16);
            drawPoint(h + ch, k, '#E11D48', 'F2', 6, 16);
          }
        } else {
          if (state.showLR) {
            drawSegment(h - lrH, k + ch, h + lrH, k + ch, '#D97706', 2.2);
            drawSegment(h - lrH, k - ch, h + lrH, k - ch, '#D97706', 2.2);
          }
          if (state.showFoci) {
            drawPoint(h, k - ah, '#059669', 'V1', 8, 12);
            drawPoint(h, k + ah, '#059669', 'V2');
            drawPoint(h, k - ch, '#E11D48', 'F1', 8, 12);
            drawPoint(h, k + ch, '#E11D48', 'F2');
          }
        }
        drawPoint(h, k, '#2563EB', 'C');
      }

      updateMathPanel();
    }

    function updateMathPanel() {
      var h = state.h;
      var k = state.k;
      var type = state.type;
      var orient = state.orient;

      var stdTex = '';
      var genTex = '';
      var props = [];

      if (type === 'circle') {
        var r = state.r;
        var r2 = r * r;
        stdTex = fmtShiftSq('x', h) + ' + ' + fmtShiftSq('y', k) + ' = ' + fmtNum(r2);
        var D = -2 * h, E = -2 * k, F = h * h + k * k - r2;
        genTex = 'x^2 + y^2' + fmtTerm(D, 'x', false) + fmtTerm(E, 'y', false) + fmtTerm(F, '', false) + ' = 0';
        props = [
          { k: 'จุดศูนย์กลาง (h, k)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k) + ')' },
          { k: 'รัศมี (r)', v: 'r = ' + fmtNum(r) },
          { k: 'ความเยื้องศูนย์กลาง (e)', v: 'e = 0' },
          { k: 'เส้นผ่านศูนย์กลาง', v: '2r = ' + fmtNum(2 * r) }
        ];
      } else if (type === 'parabola') {
        var c = Math.abs(state.c) < 0.1 ? 0.5 : state.c;
        var fourC = 4 * c;
        if (orient === 'v') {
          stdTex = fmtShiftSq('x', h) + ' = ' + fmtNum(fourC) + fmtShift('y', k);
          var Fv = h * h + fourC * k;
          genTex = 'x^2' + fmtTerm(-2 * h, 'x', false) + fmtTerm(-fourC, 'y', false) + fmtTerm(Fv, '', false) + ' = 0';
          props = [
            { k: 'จุดยอด (V)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k) + ')' },
            { k: 'จุดโฟกัส (F)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k + c) + ')' },
            { k: 'เส้นไดเรกตริกซ์', v: 'y = ' + fmtNum(k - c) },
            { k: 'เลตัสเรกตัม (|4c|)', v: fmtNum(Math.abs(fourC)) },
            { k: 'ลักษณะกราฟ', v: c > 0 ? '\\text{พาราโบลาหงาย } (e=1)' : '\\text{พาราโบลาคว่ำ } (e=1)', full: true }
          ];
        } else {
          stdTex = fmtShiftSq('y', k) + ' = ' + fmtNum(fourC) + fmtShift('x', h);
          var Fh = k * k + fourC * h;
          genTex = 'y^2' + fmtTerm(-fourC, 'x', false) + fmtTerm(-2 * k, 'y', false) + fmtTerm(Fh, '', false) + ' = 0';
          props = [
            { k: 'จุดยอด (V)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k) + ')' },
            { k: 'จุดโฟกัส (F)', v: '(' + fmtNum(h + c) + ',\\; ' + fmtNum(k) + ')' },
            { k: 'เส้นไดเรกตริกซ์', v: 'x = ' + fmtNum(h - c) },
            { k: 'เลตัสเรกตัม (|4c|)', v: fmtNum(Math.abs(fourC)) },
            { k: 'ลักษณะกราฟ', v: c > 0 ? '\\text{พาราโบลาเปิดขวา } (e=1)' : '\\text{พาราโบลาเปิดซ้าย } (e=1)', full: true }
          ];
        }
      } else if (type === 'ellipse') {
        var a = Math.max(state.a, state.b + 0.5);
        var b = Math.min(state.b, a - 0.5);
        var a2 = a * a, b2 = b * b;
        var ce = Math.sqrt(Math.max(0, a2 - b2));
        var lrE = (2 * b2) / a;
        if (orient === 'h') {
          stdTex = '\\dfrac{' + fmtShiftSq('x', h) + '}{' + fmtNum(a2) + '} + \\dfrac{' + fmtShiftSq('y', k) + '}{' + fmtNum(b2) + '} = 1';
          var FeH = b2 * h * h + a2 * k * k - a2 * b2;
          genTex = fmtTerm(b2, 'x^2', true) + fmtTerm(a2, 'y^2', false) + fmtTerm(-2 * b2 * h, 'x', false) + fmtTerm(-2 * a2 * k, 'y', false) + fmtTerm(FeH, '', false) + ' = 0';
          props = [
            { k: 'จุดศูนย์กลาง (C)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k) + ')' },
            { k: 'จุดยอด (V)', v: '(' + fmtNum(h - a) + ', ' + fmtNum(k) + '),\\; (' + fmtNum(h + a) + ', ' + fmtNum(k) + ')' },
            { k: 'จุดโฟกัส (F)', v: '(' + fmtNum(h - ce) + ', ' + fmtNum(k) + '),\\; (' + fmtNum(h + ce) + ', ' + fmtNum(k) + ')' },
            { k: 'ค่า c และ e = c/a', v: 'c = ' + fmtNum(ce) + ',\\; e = ' + fmtNum(ce / a) },
            { k: 'เลตัสเรกตัม (2b²/a)', v: fmtNum(lrE) },
            { k: 'แกนเอก / แกนโท', v: '2a=' + fmtNum(2 * a) + ',\\; 2b=' + fmtNum(2 * b) }
          ];
        } else {
          stdTex = '\\dfrac{' + fmtShiftSq('x', h) + '}{' + fmtNum(b2) + '} + \\dfrac{' + fmtShiftSq('y', k) + '}{' + fmtNum(a2) + '} = 1';
          var FeV = a2 * h * h + b2 * k * k - a2 * b2;
          genTex = fmtTerm(a2, 'x^2', true) + fmtTerm(b2, 'y^2', false) + fmtTerm(-2 * a2 * h, 'x', false) + fmtTerm(-2 * b2 * k, 'y', false) + fmtTerm(FeV, '', false) + ' = 0';
          props = [
            { k: 'จุดศูนย์กลาง (C)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k) + ')' },
            { k: 'จุดยอด (V)', v: '(' + fmtNum(h) + ', ' + fmtNum(k - a) + '),\\; (' + fmtNum(h) + ', ' + fmtNum(k + a) + ')' },
            { k: 'จุดโฟกัส (F)', v: '(' + fmtNum(h) + ', ' + fmtNum(k - ce) + '),\\; (' + fmtNum(h) + ', ' + fmtNum(k + ce) + ')' },
            { k: 'ค่า c และ e = c/a', v: 'c = ' + fmtNum(ce) + ',\\; e = ' + fmtNum(ce / a) },
            { k: 'เลตัสเรกตัม (2b²/a)', v: fmtNum(lrE) },
            { k: 'แกนเอก / แกนโท', v: '2a=' + fmtNum(2 * a) + ',\\; 2b=' + fmtNum(2 * b) }
          ];
        }
      } else if (type === 'hyperbola') {
        var ah = state.a, bh = state.b;
        var ah2 = ah * ah, bh2 = bh * bh;
        var ch = Math.sqrt(ah2 + bh2);
        var lrH = (2 * bh2) / ah;
        if (orient === 'h') {
          stdTex = '\\dfrac{' + fmtShiftSq('x', h) + '}{' + fmtNum(ah2) + '} - \\dfrac{' + fmtShiftSq('y', k) + '}{' + fmtNum(bh2) + '} = 1';
          var FhH = bh2 * h * h - ah2 * k * k - ah2 * bh2;
          genTex = fmtTerm(bh2, 'x^2', true) + fmtTerm(-ah2, 'y^2', false) + fmtTerm(-2 * bh2 * h, 'x', false) + fmtTerm(2 * ah2 * k, 'y', false) + fmtTerm(FhH, '', false) + ' = 0';
          props = [
            { k: 'จุดศูนย์กลาง (C)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k) + ')' },
            { k: 'จุดยอด (V)', v: '(' + fmtNum(h - ah) + ', ' + fmtNum(k) + '),\\; (' + fmtNum(h + ah) + ', ' + fmtNum(k) + ')' },
            { k: 'จุดโฟกัส (F)', v: '(' + fmtNum(h - ch) + ', ' + fmtNum(k) + '),\\; (' + fmtNum(h + ch) + ', ' + fmtNum(k) + ')' },
            { k: 'ค่า c และ e = c/a', v: 'c = ' + fmtNum(ch) + ',\\; e = ' + fmtNum(ch / ah) },
            { k: 'เส้นกำกับ (Asymptotes)', v: fmtShift('y', k) + ' = \\pm\\dfrac{' + fmtNum(bh) + '}{' + fmtNum(ah) + '}' + fmtShift('x', h), full: true },
            { k: 'เลตัสเรกตัม (2b²/a)', v: fmtNum(lrH), full: true }
          ];
        } else {
          stdTex = '\\dfrac{' + fmtShiftSq('y', k) + '}{' + fmtNum(ah2) + '} - \\dfrac{' + fmtShiftSq('x', h) + '}{' + fmtNum(bh2) + '} = 1';
          var FhV = ah2 * h * h - bh2 * k * k + ah2 * bh2;
          genTex = fmtTerm(ah2, 'x^2', true) + fmtTerm(-bh2, 'y^2', false) + fmtTerm(-2 * ah2 * h, 'x', false) + fmtTerm(2 * bh2 * k, 'y', false) + fmtTerm(FhV, '', false) + ' = 0';
          props = [
            { k: 'จุดศูนย์กลาง (C)', v: '(' + fmtNum(h) + ',\\; ' + fmtNum(k) + ')' },
            { k: 'จุดยอด (V)', v: '(' + fmtNum(h) + ', ' + fmtNum(k - ah) + '),\\; (' + fmtNum(h) + ', ' + fmtNum(k + ah) + ')' },
            { k: 'จุดโฟกัส (F)', v: '(' + fmtNum(h) + ', ' + fmtNum(k - ch) + '),\\; (' + fmtNum(h) + ', ' + fmtNum(k + ch) + ')' },
            { k: 'ค่า c และ e = c/a', v: 'c = ' + fmtNum(ch) + ',\\; e = ' + fmtNum(ch / ah) },
            { k: 'เส้นกำกับ (Asymptotes)', v: fmtShift('y', k) + ' = \\pm\\dfrac{' + fmtNum(ah) + '}{' + fmtNum(bh) + '}' + fmtShift('x', h), full: true },
            { k: 'เลตัสเรกตัม (2b²/a)', v: fmtNum(lrH), full: true }
          ];
        }
      }

      renderTex(document.getElementById('c2d-eq-std'), stdTex, false);
      renderTex(document.getElementById('c2d-eq-gen'), genTex, false);

      var grid = document.getElementById('c2d-props-grid');
      grid.innerHTML = '';
      props.forEach(function (item) {
        var div = document.createElement('div');
        div.className = 'prop-item' + (item.full ? ' full' : '');
        div.innerHTML = '<div class="prop-k">' + item.k + '</div><div class="prop-v"></div>';
        grid.appendChild(div);
        renderTex(div.querySelector('.prop-v'), item.v, false);
      });
    }

    function syncControlVisibility() {
      var t = state.type;
      document.getElementById('conic-orient-wrap').style.display = t === 'circle' ? 'none' : 'block';
      document.getElementById('grp-c2d-r').style.display = t === 'circle' ? 'block' : 'none';
      document.getElementById('grp-c2d-c').style.display = t === 'parabola' ? 'block' : 'none';
      document.getElementById('grp-c2d-a').style.display = (t === 'ellipse' || t === 'hyperbola') ? 'block' : 'none';
      document.getElementById('grp-c2d-b').style.display = (t === 'ellipse' || t === 'hyperbola') ? 'block' : 'none';

      var btnH = document.getElementById('btn-orient-h');
      var btnV = document.getElementById('btn-orient-v');
      if (t === 'parabola') {
        btnH.textContent = 'แกนสมมาตรขนาน X (เปิดซ้าย/ขวา)';
        btnV.textContent = 'แกนสมมาตรขนาน Y (หงาย/คว่ำ)';
      } else if (t === 'ellipse') {
        btnH.textContent = 'แกนเอกขนานแกน X';
        btnV.textContent = 'แกนเอกขนานแกน Y';
      } else {
        btnH.textContent = 'แกนตามขวางขนานแกน X';
        btnV.textContent = 'แกนตามขวางขนานแกน Y';
      }
    }

    /* Dragging (h, k) on 2D Conic Canvas */
    function getPointerPos(e) {
      var rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', function (e) {
      var pos = getPointerPos(e);
      var cScreen = toScreen(state.h, state.k);
      var dist = Math.hypot(pos.x - cScreen.x, pos.y - cScreen.y);
      if (dist < 22) {
        state.draggingCenter = true;
        canvas.setPointerCapture(e.pointerId);
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      var pos = getPointerPos(e);
      var m = toMath(pos.x, pos.y);
      var coordEl = document.getElementById('conic2d-cursor-coords');
      if (coordEl) coordEl.textContent = 'พิกัด: (' + fmtNum(m.x, 1) + ', ' + fmtNum(m.y, 1) + ')';
      if (state.draggingCenter) {
        var nh = Math.max(-6, Math.min(6, Math.round(m.x * 2) / 2));
        var nk = Math.max(-6, Math.min(6, Math.round(m.y * 2) / 2));
        state.h = nh;
        state.k = nk;
        document.getElementById('sl-c2d-h').value = String(nh);
        document.getElementById('sl-c2d-k').value = String(nk);
        document.getElementById('val-c2d-h').textContent = fmtNum(nh);
        document.getElementById('val-c2d-k').textContent = fmtNum(nk);
        draw();
      }
    });

    canvas.addEventListener('pointerup', function () { state.draggingCenter = false; });
    canvas.addEventListener('pointercancel', function () { state.draggingCenter = false; });

    /* UI Bindings */
    document.querySelectorAll('[data-conic-type]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-conic-type]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.type = btn.getAttribute('data-conic-type');
        if (state.type === 'parabola') {
          state.orient = 'v';
          document.getElementById('btn-orient-h').classList.remove('active');
          document.getElementById('btn-orient-v').classList.add('active');
        }
        syncControlVisibility();
        draw();
      });
    });

    document.querySelectorAll('[data-orient]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-orient]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.orient = btn.getAttribute('data-orient');
        draw();
      });
    });

    function bindSlider(id, valId, prop, onChangeExtra) {
      var sl = document.getElementById(id);
      sl.addEventListener('input', function () {
        var v = parseFloat(sl.value);
        if (prop === 'c' && Math.abs(v) < 0.25) {
          v = v >= 0 ? 0.5 : -0.5;
          sl.value = String(v);
        }
        state[prop] = v;
        if (onChangeExtra) onChangeExtra(v);
        document.getElementById(valId).textContent = fmtNum(state[prop]);
        draw();
      });
    }

    bindSlider('sl-c2d-h', 'val-c2d-h', 'h');
    bindSlider('sl-c2d-k', 'val-c2d-k', 'k');
    bindSlider('sl-c2d-r', 'val-c2d-r', 'r');
    bindSlider('sl-c2d-c', 'val-c2d-c', 'c');
    bindSlider('sl-c2d-a', 'val-c2d-a', 'a', function (v) {
      if (state.type === 'ellipse' && state.b >= v) {
        state.b = Math.max(0.5, v - 0.5);
        document.getElementById('sl-c2d-b').value = String(state.b);
        document.getElementById('val-c2d-b').textContent = fmtNum(state.b);
      }
    });
    bindSlider('sl-c2d-b', 'val-c2d-b', 'b', function (v) {
      if (state.type === 'ellipse' && v >= state.a) {
        state.a = Math.min(8, v + 0.5);
        document.getElementById('sl-c2d-a').value = String(state.a);
        document.getElementById('val-c2d-a').textContent = fmtNum(state.a);
      }
    });

    document.getElementById('chk-show-foci').addEventListener('change', function () { state.showFoci = this.checked; draw(); });
    document.getElementById('chk-show-aux').addEventListener('change', function () { state.showAux = this.checked; draw(); });
    document.getElementById('chk-show-lr').addEventListener('change', function () { state.showLR = this.checked; draw(); });

    document.getElementById('btn-conic2d-reset').addEventListener('click', function () {
      state.h = 0; state.k = 0; state.r = 4; state.c = 2; state.a = 5; state.b = 3;
      document.getElementById('sl-c2d-h').value = '0'; document.getElementById('val-c2d-h').textContent = '0';
      document.getElementById('sl-c2d-k').value = '0'; document.getElementById('val-c2d-k').textContent = '0';
      document.getElementById('sl-c2d-r').value = '4'; document.getElementById('val-c2d-r').textContent = '4';
      document.getElementById('sl-c2d-c').value = '2'; document.getElementById('val-c2d-c').textContent = '2';
      document.getElementById('sl-c2d-a').value = '5'; document.getElementById('val-c2d-a').textContent = '5';
      document.getElementById('sl-c2d-b').value = '3'; document.getElementById('val-c2d-b').textContent = '3';
      draw();
    });

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas.parentElement);
    }
    window.addEventListener('resize', resize);

    syncControlVisibility();
    resize();

    return { resize: resize, draw: draw };
  }

  /* =====================================================================
   * 6. SUBTAB 3: ANALYTIC GEOMETRY SANDBOX
   * ===================================================================== */
  function initAnalyticLab() {
    var canvas = document.getElementById('analytic-canvas');
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');

    var state = {
      p1: { x: -3, y: -1 },
      p2: { x: 3, y: 3 },
      q: { x: -2, y: 4 },
      showQ: true,
      showTri: true,
      snap: true,
      dragging: null
    };

    var view = { w: 600, h: 500, scale: 34, cx: 300, cy: 250 };

    function toScreen(x, y) {
      return { x: view.cx + x * view.scale, y: view.cy - y * view.scale };
    }
    function toMath(sx, sy) {
      return { x: (sx - view.cx) / view.scale, y: (view.cy - sy) / view.scale };
    }

    function resize() {
      var parent = canvas.parentElement;
      if (!parent) return;
      var w = parent.clientWidth;
      var h = parent.clientHeight;
      if (w < 10 || h < 10) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      view.w = w;
      view.h = h;
      view.cx = w / 2;
      view.cy = h / 2;
      view.scale = Math.max(22, Math.min(w, h) / 16);
      draw();
    }

    function drawGrid() {
      var dark = isDarkMode();
      ctx.fillStyle = dark ? '#0F172A' : '#FFFFFF';
      ctx.fillRect(0, 0, view.w, view.h);

      var minX = Math.floor(-view.cx / view.scale) - 1;
      var maxX = Math.ceil((view.w - view.cx) / view.scale) + 1;
      var minY = Math.floor(-(view.h - view.cy) / view.scale) - 1;
      var maxY = Math.ceil(view.cy / view.scale) + 1;

      ctx.lineWidth = 1;
      ctx.strokeStyle = dark ? '#1E293B' : '#E2E8F0';
      ctx.beginPath();
      for (var gx = minX; gx <= maxX; gx++) {
        var sx = view.cx + gx * view.scale;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, view.h);
      }
      for (var gy = minY; gy <= maxY; gy++) {
        var sy = view.cy - gy * view.scale;
        ctx.moveTo(0, sy);
        ctx.lineTo(view.w, sy);
      }
      ctx.stroke();

      ctx.lineWidth = 1.8;
      ctx.strokeStyle = dark ? '#64748B' : '#475569';
      ctx.beginPath();
      ctx.moveTo(0, view.cy); ctx.lineTo(view.w, view.cy);
      ctx.moveTo(view.cx, 0); ctx.lineTo(view.cx, view.h);
      ctx.stroke();

      ctx.fillStyle = dark ? '#94A3B8' : '#64748B';
      ctx.font = '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (var tx = minX; tx <= maxX; tx++) {
        if (tx === 0) continue;
        ctx.fillText(String(tx), view.cx + tx * view.scale, view.cy + 5);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (var ty = minY; ty <= maxY; ty++) {
        if (ty === 0) continue;
        ctx.fillText(String(ty), view.cx - 6, view.cy - ty * view.scale);
      }
    }

    function drawHandle(pt, color, label) {
      var s = toScreen(pt.x, pt.y);
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = color + '28';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(s.x, s.y, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = isDarkMode() ? '#0F172A' : '#FFFFFF';
      ctx.stroke();

      ctx.font = '700 13px "Noto Sans Thai", sans-serif';
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, s.x + 11, s.y - 8);
      ctx.restore();
    }

    function draw() {
      drawGrid();
      var p1 = state.p1;
      var p2 = state.p2;
      var q = state.q;
      var dx = p2.x - p1.x;
      var dy = p2.y - p1.y;
      var dist = Math.hypot(dx, dy);

      // Infinite line L through P1, P2
      if (dist > 1e-4) {
        var ux = dx / dist;
        var uy = dy / dist;
        var L1 = toScreen(p1.x - ux * 30, p1.y - uy * 30);
        var L2 = toScreen(p1.x + ux * 30, p1.y + uy * 30);
        ctx.save();
        ctx.strokeStyle = isDarkMode() ? 'rgba(96, 165, 250, 0.45)' : 'rgba(37, 99, 235, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(L1.x, L1.y);
        ctx.lineTo(L2.x, L2.y);
        ctx.stroke();
        ctx.restore();
      }

      // Slope triangle (dx, dy)
      if (state.showTri && dist > 1e-4) {
        var sp1 = toScreen(p1.x, p1.y);
        var sp2 = toScreen(p2.x, p2.y);
        var corner = toScreen(p2.x, p1.y);
        ctx.save();
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sp1.x, sp1.y);
        ctx.lineTo(corner.x, corner.y);
        ctx.lineTo(sp2.x, sp2.y);
        ctx.stroke();
        ctx.fillStyle = '#D97706';
        ctx.font = '700 12px "Noto Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Δx = ' + fmtNum(dx), (sp1.x + corner.x) / 2, corner.y + 15);
        ctx.textAlign = 'left';
        ctx.fillText('Δy = ' + fmtNum(dy), corner.x + 6, (corner.y + sp2.y) / 2);
        ctx.restore();
      }

      // Segment P1-P2
      var s1 = toScreen(p1.x, p1.y);
      var s2 = toScreen(p2.x, p2.y);
      ctx.save();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.lineTo(s2.x, s2.y);
      ctx.stroke();
      ctx.restore();

      // Midpoint M
      var mx = (p1.x + p2.x) / 2;
      var my = (p1.y + p2.y) / 2;
      var sm = toScreen(mx, my);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#7C3AED';
      ctx.fill();
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.fillStyle = '#7C3AED';
      ctx.fillText('M(' + fmtNum(mx) + ', ' + fmtNum(my) + ')', sm.x + 8, sm.y - 8);
      ctx.restore();

      // Line equation Ax + By + C = 0
      // Vector (dx, dy) => normal (A, B) = (dy, -dx)
      var A = dy;
      var B = -dx;
      var C = -(A * p1.x + B * p1.y);
      var norm = Math.hypot(A, B);

      // Foot of perpendicular H from Q to L
      var foot = { x: p1.x, y: p1.y };
      var distQL = 0;
      if (state.showQ && norm > 1e-4) {
        var signed = (A * q.x + B * q.y + C) / (A * A + B * B);
        foot.x = q.x - A * signed;
        foot.y = q.y - B * signed;
        distQL = Math.abs(A * q.x + B * q.y + C) / norm;

        var sq = toScreen(q.x, q.y);
        var sh = toScreen(foot.x, foot.y);

        // Perpendicular line Q-H
        ctx.save();
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sq.x, sq.y);
        ctx.lineTo(sh.x, sh.y);
        ctx.stroke();

        // Right angle symbol at H
        if (distQL > 0.25) {
          var sz = 11;
          var vx1 = (s2.x - s1.x) / Math.hypot(s2.x - s1.x, s2.y - s1.y);
          var vy1 = (s2.y - s1.y) / Math.hypot(s2.x - s1.x, s2.y - s1.y);
          var vx2 = (sq.x - sh.x) / Math.hypot(sq.x - sh.x, sq.y - sh.y);
          var vy2 = (sq.y - sh.y) / Math.hypot(sq.x - sh.x, sq.y - sh.y);
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sh.x + vx1 * sz, sh.y + vy1 * sz);
          ctx.lineTo(sh.x + (vx1 + vx2) * sz, sh.y + (vy1 + vy2) * sz);
          ctx.lineTo(sh.x + vx2 * sz, sh.y + vy2 * sz);
          ctx.stroke();
        }

        // Foot point H
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#E11D48';
        ctx.fill();
        ctx.font = '700 12px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = '#E11D48';
        ctx.fillText('d = ' + fmtNum(distQL), (sq.x + sh.x) / 2 + 8, (sq.y + sh.y) / 2);
        ctx.restore();

        drawHandle(q, '#E11D48', 'Q(' + fmtNum(q.x) + ', ' + fmtNum(q.y) + ')');
      }

      drawHandle(p1, '#2563EB', 'P1(' + fmtNum(p1.x) + ', ' + fmtNum(p1.y) + ')');
      drawHandle(p2, '#059669', 'P2(' + fmtNum(p2.x) + ', ' + fmtNum(p2.y) + ')');

      // Update Info Panel
      document.getElementById('ag-p1-txt').textContent = '(' + fmtNum(p1.x) + ', ' + fmtNum(p1.y) + ')';
      document.getElementById('ag-p2-txt').textContent = '(' + fmtNum(p2.x) + ', ' + fmtNum(p2.y) + ')';
      document.getElementById('ag-q-txt').textContent = '(' + fmtNum(q.x) + ', ' + fmtNum(q.y) + ')';
      document.getElementById('ag-q-card').style.display = state.showQ ? 'block' : 'none';

      var distTex = 'd = \\sqrt{(' + fmtNum(dx) + ')^2 + (' + fmtNum(dy) + ')^2} = ' + fmtNum(dist) +
        '\\\\ M = \\left(' + fmtNum(mx) + ',\\; ' + fmtNum(my) + '\\right)';
      renderTex(document.getElementById('ag-eq-dist'), distTex, false);

      var slopeTex = '';
      var lineTex = '';
      if (dist < 1e-4) {
        slopeTex = '\\text{จุด } P_1 \\text{ และ } P_2 \\text{ ทับกัน}';
        lineTex = '\\text{กรุณาลากจุดให้ห่างกัน}';
      } else if (Math.abs(dx) < 1e-6) {
        slopeTex = 'm = \\text{หาค่าไม่ได้ (เส้นตั้งฉากแกน X)},\\quad m_\\perp = 0';
        lineTex = 'x = ' + fmtNum(p1.x) + '\\quad \\Longleftrightarrow \\quad x ' + fmtTerm(-p1.x, '', false) + ' = 0';
      } else if (Math.abs(dy) < 1e-6) {
        slopeTex = 'm = 0,\\quad m_\\perp = \\text{หาค่าไม่ได้}';
        lineTex = 'y = ' + fmtNum(p1.y) + '\\quad \\Longleftrightarrow \\quad y ' + fmtTerm(-p1.y, '', false) + ' = 0';
      } else {
        var m = dy / dx;
        var mPerp = -1 / m;
        var cInt = p1.y - m * p1.x;
        slopeTex = 'm = \\dfrac{' + fmtNum(dy) + '}{' + fmtNum(dx) + '} = ' + fmtNum(m) + ',\\quad m_\\perp = ' + fmtNum(mPerp);
        var genLine = fmtTerm(A, 'x', true) + fmtTerm(B, 'y', false) + fmtTerm(C, '', false) + ' = 0';
        var stdLine = 'y = ' + fmtNum(m) + 'x' + fmtTerm(cInt, '', false);
        lineTex = stdLine + ' \\\\ ' + genLine;
      }
      renderTex(document.getElementById('ag-eq-slope'), slopeTex, false);
      renderTex(document.getElementById('ag-eq-line'), lineTex, false);

      if (state.showQ && norm > 1e-4) {
        var numVal = Math.abs(A * q.x + B * q.y + C);
        var ptLineTex = 'd = \\dfrac{|(' + fmtNum(A) + ')(' + fmtNum(q.x) + ') + (' + fmtNum(B) + ')(' + fmtNum(q.y) + ') + (' + fmtNum(C) + ')|}{\\sqrt{(' + fmtNum(A) + ')^2 + (' + fmtNum(B) + ')^2}} = \\dfrac{' + fmtNum(numVal) + '}{' + fmtNum(norm) + '} = ' + fmtNum(distQL);
        renderTex(document.getElementById('ag-eq-ptline'), ptLineTex, false);
        document.getElementById('ag-foot-txt').textContent = 'H(' + fmtNum(foot.x) + ', ' + fmtNum(foot.y) + ')';
      }
    }

    function getPointerPos(e) {
      var rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', function (e) {
      var pos = getPointerPos(e);
      var targets = [
        { key: 'p1', pt: state.p1 },
        { key: 'p2', pt: state.p2 }
      ];
      if (state.showQ) targets.push({ key: 'q', pt: state.q });

      for (var i = 0; i < targets.length; i++) {
        var s = toScreen(targets[i].pt.x, targets[i].pt.y);
        if (Math.hypot(pos.x - s.x, pos.y - s.y) < 24) {
          state.dragging = targets[i].key;
          canvas.setPointerCapture(e.pointerId);
          break;
        }
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!state.dragging) return;
      var pos = getPointerPos(e);
      var m = toMath(pos.x, pos.y);
      var nx = state.snap ? Math.round(m.x * 2) / 2 : Number(m.x.toFixed(1));
      var ny = state.snap ? Math.round(m.y * 2) / 2 : Number(m.y.toFixed(1));
      nx = Math.max(-8, Math.min(8, nx));
      ny = Math.max(-7, Math.min(7, ny));
      state[state.dragging].x = nx;
      state[state.dragging].y = ny;
      draw();
    });

    canvas.addEventListener('pointerup', function () { state.dragging = null; });
    canvas.addEventListener('pointercancel', function () { state.dragging = null; });

    document.querySelectorAll('[data-ag-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-ag-preset');
        if (k === 'tri345') {
          state.p1 = { x: -2, y: -1 }; state.p2 = { x: 2, y: 2 }; state.q = { x: -2, y: 4 };
        } else if (k === 'horiz') {
          state.p1 = { x: -4, y: 1 }; state.p2 = { x: 4, y: 1 }; state.q = { x: 1, y: 5 };
        } else if (k === 'vert') {
          state.p1 = { x: 2, y: -4 }; state.p2 = { x: 2, y: 4 }; state.q = { x: -3, y: 2 };
        }
        draw();
      });
    });

    document.getElementById('ag-snap-btn').addEventListener('click', function () {
      state.snap = !state.snap;
      this.classList.toggle('active', state.snap);
    });
    document.getElementById('chk-ag-q').addEventListener('change', function () {
      state.showQ = this.checked;
      draw();
    });
    document.getElementById('chk-ag-tri').addEventListener('change', function () {
      state.showTri = this.checked;
      draw();
    });

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas.parentElement);
    }
    window.addEventListener('resize', resize);
    resize();

    return { resize: resize, draw: draw };
  }

  /* =====================================================================
   * 7. MODE 2: CLASSROOM QUIZ (WITH SPACE / R SHORTCUTS)
   * ===================================================================== */
  var QUIZ_BANK = lessonExamples.QUIZ_BANK();

  var quizState = {
    cat: 'all',
    history: [],
    pos: -1,
    revealed: false,
    hintShown: false
  };

  function getFilteredQuizIndices() {
    var list = [];
    for (var i = 0; i < QUIZ_BANK.length; i++) {
      if (quizState.cat === 'all' || QUIZ_BANK[i].cat === quizState.cat) {
        list.push(i);
      }
    }
    return list;
  }

  function renderQuizItem(idx) {
    var item = QUIZ_BANK[idx];
    if (!item) return;
    quizState.revealed = false;
    quizState.hintShown = false;

    document.getElementById('quiz-topic-badge').textContent = item.topic;
    document.getElementById('quiz-counter').textContent = String(quizState.pos + 1);

    var qEl = document.getElementById('quiz-question-text');
    qEl.innerHTML = item.q;
    autoRenderElement(qEl);

    var hintEl = document.getElementById('quiz-hint-box');
    hintEl.innerHTML = '<strong>คำใบ้:</strong> ' + item.hint;
    hintEl.classList.remove('visible');
    autoRenderElement(hintEl);

    var ansBox = document.getElementById('quiz-answer-box');
    ansBox.classList.remove('visible');
    var ansMain = document.getElementById('quiz-answer-main');
    ansMain.innerHTML = item.ans;
    autoRenderElement(ansMain);
    var ansSteps = document.getElementById('quiz-answer-steps');
    ansSteps.innerHTML = item.steps;
    autoRenderElement(ansSteps);

    document.getElementById('btn-quiz-toggle-label').textContent = 'เฉลยคำตอบ';
  }

  function nextRandomQuiz() {
    var pool = getFilteredQuizIndices();
    if (pool.length === 0) return;
    var currentIdx = quizState.pos >= 0 ? quizState.history[quizState.pos] : -1;
    var candidates = pool.filter(function (i) { return i !== currentIdx; });
    if (candidates.length === 0) candidates = pool;
    var pick = candidates[Math.floor(Math.random() * candidates.length)];
    quizState.history = quizState.history.slice(0, quizState.pos + 1);
    quizState.history.push(pick);
    quizState.pos = quizState.history.length - 1;
    renderQuizItem(pick);
  }

  function toggleQuizAnswer() {
    quizState.revealed = !quizState.revealed;
    document.getElementById('quiz-answer-box').classList.toggle('visible', quizState.revealed);
    document.getElementById('btn-quiz-toggle-label').textContent = quizState.revealed ? 'ซ่อนคำตอบ' : 'เฉลยคำตอบ';
  }

  document.querySelectorAll('[data-qcat]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-qcat]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      quizState.cat = btn.getAttribute('data-qcat');
      quizState.history = [];
      quizState.pos = -1;
      nextRandomQuiz();
    });
  });

  document.getElementById('btn-quiz-toggle').addEventListener('click', toggleQuizAnswer);
  document.getElementById('btn-quiz-hint').addEventListener('click', function () {
    quizState.hintShown = !quizState.hintShown;
    document.getElementById('quiz-hint-box').classList.toggle('visible', quizState.hintShown);
  });
  document.getElementById('btn-quiz-next').addEventListener('click', nextRandomQuiz);
  document.getElementById('btn-quiz-prev').addEventListener('click', function () {
    if (quizState.pos > 0) {
      quizState.pos -= 1;
      renderQuizItem(quizState.history[quizState.pos]);
    } else {
      showToast('อยู่ที่ข้อแรกแล้ว');
    }
  });

  /* Keyboard Shortcuts for Quiz Mode */
  window.addEventListener('keydown', function (e) {
    if (activeMode !== 'quiz') return;
    var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggleQuizAnswer();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      nextRandomQuiz();
    }
  });

  /* =====================================================================
   * 8. BOOTSTRAP APPLICATION AFTER DOM & KATEX READY
   * ===================================================================== */
  function boot() {
    autoRenderElement(document.body);
    window.Cone3DLab = initCone3DLab();
    window.Conic2DLab = initConic2DLab();
    window.AnalyticLab = initAnalyticLab();
    nextRandomQuiz();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(boot, 80);
    });
  } else {
    setTimeout(boot, 80);
  }
})();

window.KruLessonLoaded = true;
