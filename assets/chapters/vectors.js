(function () {
  'use strict';

  /* ---------------- Safe Storage & Toast ---------------- */
  function safeGetStorage(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {}
  }

  var toastTimer = null;
  function showToast(msg) {
    var box = document.getElementById('toast-box');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      box.classList.remove('show');
    }, 2000);
  }

  /* ---------------- KaTeX Helpers ---------------- */
  function renderMath(el, latex, displayMode) {
    if (!el) return;
    if (typeof katex !== 'undefined') {
      try {
        katex.render(latex, el, {
          displayMode: Boolean(displayMode),
          throwOnError: false,
          strict: false
        });
        return;
      } catch (e) {}
    }
    el.textContent = latex;
  }

  function autoRenderElement(el) {
    if (!el || typeof renderMathInElement === 'undefined') return;
    try {
      renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    } catch (e) {}
  }

  function fmtNum(n, decimals) {
    var d = typeof decimals === 'number' ? decimals : 2;
    if (Math.abs(n) < 1e-9) return '0';
    if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
    return n.toFixed(d).replace(/\.?0+$/, '');
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) {
      var t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function fmtSqrt(n) {
    n = Math.round(n);
    if (n <= 0) return '0';
    var r = Math.round(Math.sqrt(n));
    if (r * r === n) return String(r);
    var out = 1;
    var rem = n;
    for (var i = 2; i * i <= rem; i++) {
      while (rem % (i * i) === 0) {
        out *= i;
        rem /= (i * i);
      }
    }
    if (out === 1) return '\\sqrt{' + rem + '}';
    return out + '\\sqrt{' + rem + '}';
  }

  function colVecLatex(v) {
    return '\\begin{bmatrix}' + fmtNum(v.x) + '\\\\' + fmtNum(v.y) + '\\\\' + fmtNum(v.z) + '\\end{bmatrix}';
  }

  function ijkLatex(v) {
    var parts = [];
    var comps = [
      { val: v.x, sym: '\\vec{i}' },
      { val: v.y, sym: '\\vec{j}' },
      { val: v.z, sym: '\\vec{k}' }
    ];
    comps.forEach(function (c) {
      if (Math.abs(c.val) < 1e-9) return;
      var sign = c.val < 0 ? '-' : (parts.length > 0 ? '+' : '');
      var absVal = Math.abs(c.val);
      var coeff = Math.abs(absVal - 1) < 1e-9 ? '' : fmtNum(absVal);
      parts.push(sign + coeff + c.sym);
    });
    return parts.length ? parts.join(' ') : '\\vec{0}';
  }

  /* ---------------- App State ---------------- */
  var state = {
    mode: 'explore',
    submode: 'addsub',
    theme: safeGetStorage('kru-do-math:theme', 'light'),
    largeFont: safeGetStorage('krudo_vec3d_font', '0') === '1',
    sidebarCollapsed: false,
    u: { x: 3, y: 1, z: 2 },
    v: { x: 1, y: 4, z: 2 },
    showDropLines: true,
    addMode: 'para', // 'para' or 'headtail'
    showPlus: true,
    showMinus: false,
    showBox3d: true,
    showUnitVec: true,
    showUnitSphere: false,
    showAngleArc: true,
    showProj: true,
    showCrossArea: true,
    showVUCompare: false,
    autoScaleCross: true,
    quizCat: 'all',
    quizCount: 0,
    quizRevealed: false,
    currentQuiz: null,
    penActive: false,
    penColor: '#e11d48'
  };

  /* ---------------- Three.js 3D Engine ---------------- */
  var scene, camera, renderer, labelRenderer, controls;
  var staticGroup, dynamicGroup;
  var animFrameId = null;
  var resizeObs = null;

  // Right-handed Math (x=front, y=right, z=up) -> Three.js (X=y, Y=z, Z=x)
  function mathToThree(x, y, z) {
    return new THREE.Vector3(y, z, x);
  }

  function getPalette() {
    var dark = state.theme === 'dark';
    return {
      bg: dark ? 0x0b1120 : 0xeef2f6,
      gridMain: dark ? 0x334155 : 0xcbd5e1,
      gridSub: dark ? 0x1e293b : 0xdce4ee,
      axisX: dark ? 0xf87171 : 0xdc2626,
      axisY: dark ? 0x4ade80 : 0x16a34a,
      axisZ: dark ? 0x60a5fa : 0x2563eb,
      vecU: dark ? 0x38bdf8 : 0x0284c7,
      vecV: dark ? 0xa855f7 : 0x7c3aed,
      vecRes: dark ? 0x34d399 : 0x059669,
      vecWarn: dark ? 0xfbbf24 : 0xd97706,
      vecRose: dark ? 0xfb7185 : 0xe11d48,
      dropLine: dark ? 0x64748b : 0x94a3b8
    };
  }

  function clearGroup(grp) {
    if (!grp) return;
    while (grp.children.length > 0) {
      var child = grp.children[0];
      grp.remove(child);
      if (child.traverse) {
        child.traverse(function (obj) {
          if (obj.element && obj.element.parentNode) {
            obj.element.parentNode.removeChild(obj.element);
          }
          if (obj.geometry && obj.geometry.dispose) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach(function (m) { if (m.dispose) m.dispose(); });
            } else if (obj.material.dispose) {
              obj.material.dispose();
            }
          }
        });
      }
    }
  }

  function createCSS2DLabel(latex, cls, posThree) {
    var div = document.createElement('div');
    div.className = 'pin-label ' + (cls || '');
    renderMath(div, latex, false);
    var obj = new THREE.CSS2DObject(div);
    obj.position.copy(posThree);
    return obj;
  }

  function createVectorArrow(originM, dirM, colorHex, radius) {
    var group = new THREE.Group();
    var start = mathToThree(originM.x, originM.y, originM.z);
    var end = mathToThree(originM.x + dirM.x, originM.y + dirM.y, originM.z + dirM.z);
    var delta = new THREE.Vector3().subVectors(end, start);
    var len = delta.length();
    if (len < 1e-4) return group;

    var shaftR = radius || 0.065;
    var headLen = Math.min(0.42, len * 0.35);
    var headR = shaftR * 2.45;
    var shaftLen = Math.max(0.001, len - headLen);

    var mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.35,
      metalness: 0.12
    });

    var shaftGeo = new THREE.CylinderGeometry(shaftR, shaftR, shaftLen, 16);
    var shaftMesh = new THREE.Mesh(shaftGeo, mat);
    shaftMesh.position.y = shaftLen / 2;

    var coneGeo = new THREE.ConeGeometry(headR, headLen, 20);
    var coneMesh = new THREE.Mesh(coneGeo, mat);
    coneMesh.position.y = shaftLen + headLen / 2;

    var inner = new THREE.Group();
    inner.add(shaftMesh);
    inner.add(coneMesh);

    var up = new THREE.Vector3(0, 1, 0);
    var dirNorm = delta.clone().normalize();
    var quat = new THREE.Quaternion().setFromUnitVectors(up, dirNorm);
    inner.quaternion.copy(quat);
    inner.position.copy(start);

    group.add(inner);
    return group;
  }

  function createDashedSegment(p1Three, p2Three, colorHex, dashSize, gapSize) {
    var geo = new THREE.BufferGeometry().setFromPoints([p1Three, p2Three]);
    var mat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: dashSize || 0.18,
      gapSize: gapSize || 0.12,
      transparent: true,
      opacity: 0.78
    });
    var line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    return line;
  }

  function createSolidSegment(p1Three, p2Three, colorHex, opacity) {
    var geo = new THREE.BufferGeometry().setFromPoints([p1Three, p2Three]);
    var mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: opacity !== undefined && opacity < 1,
      opacity: opacity !== undefined ? opacity : 1
    });
    return new THREE.Line(geo, mat);
  }

  function createDot(posThree, colorHex, size) {
    var geo = new THREE.SphereGeometry(size || 0.085, 16, 16);
    var mat = new THREE.MeshBasicMaterial({ color: colorHex });
    var m = new THREE.Mesh(geo, mat);
    m.position.copy(posThree);
    return m;
  }

  function buildStaticScene() {
    clearGroup(staticGroup);
    var pal = getPalette();
    scene.background = new THREE.Color(pal.bg);

    // XY-Plane Grid (horizontal in Three.js at Y = 0)
    var grid = new THREE.GridHelper(12, 12, pal.gridMain, pal.gridSub);
    grid.position.y = -0.002;
    staticGroup.add(grid);

    // Subtle XY plane sheet
    var planeGeo = new THREE.PlaneGeometry(12, 12);
    var planeMat = new THREE.MeshBasicMaterial({
      color: state.theme === 'dark' ? 0x1e293b : 0xffffff,
      transparent: true,
      opacity: state.theme === 'dark' ? 0.22 : 0.32,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var plane = new THREE.Mesh(planeGeo, planeMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.005;
    staticGroup.add(plane);

    // Axes X, Y, Z from -6 to +6
    var axisLen = 6;
    // X-axis (Math X -> Three Z)
    staticGroup.add(createSolidSegment(mathToThree(-axisLen, 0, 0), mathToThree(axisLen, 0, 0), pal.axisX, 0.85));
    staticGroup.add(createVectorArrow({ x: axisLen - 0.5, y: 0, z: 0 }, { x: 0.7, y: 0, z: 0 }, pal.axisX, 0.032));
    staticGroup.add(createCSS2DLabel('X', 'axis', mathToThree(axisLen + 0.55, 0, 0)));

    // Y-axis (Math Y -> Three X)
    staticGroup.add(createSolidSegment(mathToThree(0, -axisLen, 0), mathToThree(0, axisLen, 0), pal.axisY, 0.85));
    staticGroup.add(createVectorArrow({ x: 0, y: axisLen - 0.5, z: 0 }, { x: 0, y: 0.7, z: 0 }, pal.axisY, 0.032));
    staticGroup.add(createCSS2DLabel('Y', 'axis', mathToThree(0, axisLen + 0.55, 0)));

    // Z-axis (Math Z -> Three Y)
    staticGroup.add(createSolidSegment(mathToThree(0, 0, -axisLen), mathToThree(0, 0, axisLen), pal.axisZ, 0.85));
    staticGroup.add(createVectorArrow({ x: 0, y: 0, z: axisLen - 0.5 }, { x: 0, y: 0, z: 0.7 }, pal.axisZ, 0.032));
    staticGroup.add(createCSS2DLabel('Z', 'axis', mathToThree(0, 0, axisLen + 0.55)));

    // Origin Dot & Label
    staticGroup.add(createDot(mathToThree(0, 0, 0), pal.gridMain, 0.09));
  }

  function addDropProjection(vec, colorHex) {
    if (!state.showDropLines) return;
    var pal = getPalette();
    var tip = mathToThree(vec.x, vec.y, vec.z);
    var footXY = mathToThree(vec.x, vec.y, 0);
    var footX = mathToThree(vec.x, 0, 0);
    var footY = mathToThree(0, vec.y, 0);

    if (Math.abs(vec.z) > 1e-4) {
      dynamicGroup.add(createDashedSegment(tip, footXY, colorHex, 0.14, 0.1));
    }
    if (Math.abs(vec.y) > 1e-4 && Math.abs(vec.x) > 1e-4) {
      dynamicGroup.add(createDashedSegment(footXY, footX, pal.dropLine, 0.12, 0.1));
      dynamicGroup.add(createDashedSegment(footXY, footY, pal.dropLine, 0.12, 0.1));
    }
    dynamicGroup.add(createDot(footXY, colorHex, 0.065));
  }

  function addRightAngleMarker(dirA, dirB, size, colorHex) {
    var a = mathToThree(dirA.x, dirA.y, dirA.z);
    var b = mathToThree(dirB.x, dirB.y, dirB.z);
    if (a.length() < 1e-4 || b.length() < 1e-4) return;
    a.normalize().multiplyScalar(size);
    b.normalize().multiplyScalar(size);
    var corner = new THREE.Vector3().addVectors(a, b);
    var pts = [a, corner, b];
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    var mat = new THREE.LineBasicMaterial({ color: colorHex });
    dynamicGroup.add(new THREE.Line(geo, mat));

    // Filled tiny right-angle square
    var sqGeo = new THREE.BufferGeometry();
    var verts = new Float32Array([
      0, 0, 0,
      a.x, a.y, a.z,
      corner.x, corner.y, corner.z,
      0, 0, 0,
      corner.x, corner.y, corner.z,
      b.x, b.y, b.z
    ]);
    sqGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    var sqMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    dynamicGroup.add(new THREE.Mesh(sqGeo, sqMat));
  }

  function addAngleSector(uM, vM, radius, colorHex) {
    var a = mathToThree(uM.x, uM.y, uM.z);
    var b = mathToThree(vM.x, vM.y, vM.z);
    var la = a.length(), lb = b.length();
    if (la < 1e-4 || lb < 1e-4) return;
    a.normalize();
    b.normalize();
    var dot = Math.max(-1, Math.min(1, a.dot(b)));
    var angle = Math.acos(dot);
    if (angle < 0.03 || angle > Math.PI - 0.03) return;

    var r = Math.min(radius, la * 0.55, lb * 0.55);
    var segs = 28;
    var arcPts = [];
    var fillVerts = [];
    var axis = new THREE.Vector3().crossVectors(a, b).normalize();

    for (var i = 0; i <= segs; i++) {
      var t = (i / segs) * angle;
      var p = a.clone().applyAxisAngle(axis, t).multiplyScalar(r);
      arcPts.push(p);
      if (i > 0) {
        var prev = arcPts[i - 1];
        fillVerts.push(0, 0, 0, prev.x, prev.y, prev.z, p.x, p.y, p.z);
      }
    }

    var lineGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
    var lineMat = new THREE.LineBasicMaterial({ color: colorHex });
    dynamicGroup.add(new THREE.Line(lineGeo, lineMat));

    var fillGeo = new THREE.BufferGeometry();
    fillGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fillVerts), 3));
    var fillMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    dynamicGroup.add(new THREE.Mesh(fillGeo, fillMat));

    var mid = a.clone().applyAxisAngle(axis, angle / 2).multiplyScalar(r * 1.28);
    var deg = (angle * 180 / Math.PI).toFixed(1);
    dynamicGroup.add(createCSS2DLabel('\\theta = ' + deg + '^\\circ', 'vec-warn', mid));
  }

  function addParallelogramMesh(uM, vM, colorHex, opacity) {
    var o = mathToThree(0, 0, 0);
    var pU = mathToThree(uM.x, uM.y, uM.z);
    var pV = mathToThree(vM.x, vM.y, vM.z);
    var pUV = mathToThree(uM.x + vM.x, uM.y + vM.y, uM.z + vM.z);
    var verts = new Float32Array([
      o.x, o.y, o.z,
      pU.x, pU.y, pU.z,
      pUV.x, pUV.y, pUV.z,
      o.x, o.y, o.z,
      pUV.x, pUV.y, pUV.z,
      pV.x, pV.y, pV.z
    ]);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    var mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity || 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    dynamicGroup.add(new THREE.Mesh(geo, mat));
  }

  function update3DScene() {
    if (!dynamicGroup) return;
    clearGroup(dynamicGroup);

    var pal = getPalette();
    var u = state.u;
    var v = state.v;
    var O = { x: 0, y: 0, z: 0 };
    var uLenSq = u.x * u.x + u.y * u.y + u.z * u.z;
    var vLenSq = v.x * v.x + v.y * v.y + v.z * v.z;
    var uLen = Math.sqrt(uLenSq);
    var vLen = Math.sqrt(vLenSq);

    var hudTag = document.getElementById('hud-mode-tag');
    var orthoBadge = document.getElementById('ortho-badge');
    var hudMain = document.getElementById('hud-formula-main');
    var hudSub = document.getElementById('hud-formula-sub');
    orthoBadge.classList.remove('show');

    // Always draw u
    dynamicGroup.add(createVectorArrow(O, u, pal.vecU, 0.072));
    addDropProjection(u, pal.vecU);
    if (uLen > 1e-4) {
      dynamicGroup.add(createCSS2DLabel('\\vec{u}', 'vec-u', mathToThree(u.x * 1.08, u.y * 1.08, u.z * 1.08 + 0.18)));
    }

    // Draw v in modes that use v
    if (state.submode !== 'unit') {
      if (state.submode === 'addsub' && state.addMode === 'headtail') {
        dynamicGroup.add(createVectorArrow(u, v, pal.vecV, 0.068));
        if (vLen > 1e-4) {
          dynamicGroup.add(createCSS2DLabel('\\vec{v}', 'vec-v', mathToThree(u.x + v.x * 0.5, u.y + v.y * 0.5, u.z + v.z * 0.5 + 0.35)));
        }
      } else {
        dynamicGroup.add(createVectorArrow(O, v, pal.vecV, 0.072));
        addDropProjection(v, pal.vecV);
        if (vLen > 1e-4) {
          dynamicGroup.add(createCSS2DLabel('\\vec{v}', 'vec-v', mathToThree(v.x * 1.08, v.y * 1.08, v.z * 1.08 + 0.18)));
        }
      }
    }

    /* ---- SUBMODE 1: ADD / SUB ---- */
    if (state.submode === 'addsub') {
      hudTag.textContent = '1. การบวก-ลบเวกเตอร์ใน 3 มิติ';
      var sum = { x: u.x + v.x, y: u.y + v.y, z: u.z + v.z };
      var diff = { x: u.x - v.x, y: u.y - v.y, z: u.z - v.z };

      if (state.addMode === 'para' && state.showPlus) {
        dynamicGroup.add(createDashedSegment(mathToThree(u.x, u.y, u.z), mathToThree(sum.x, sum.y, sum.z), pal.vecV));
        dynamicGroup.add(createDashedSegment(mathToThree(v.x, v.y, v.z), mathToThree(sum.x, sum.y, sum.z), pal.vecU));
        addParallelogramMesh(u, v, pal.vecRes, 0.16);
      }

      if (state.showPlus) {
        dynamicGroup.add(createVectorArrow(O, sum, pal.vecRes, 0.078));
        addDropProjection(sum, pal.vecRes);
        if (Math.hypot(sum.x, sum.y, sum.z) > 1e-4) {
          dynamicGroup.add(createCSS2DLabel('\\vec{u}+\\vec{v}', 'vec-res', mathToThree(sum.x * 1.06, sum.y * 1.06, sum.z * 1.06 + 0.25)));
        }
      }

      if (state.showMinus) {
        dynamicGroup.add(createVectorArrow(O, diff, pal.vecWarn, 0.07));
        dynamicGroup.add(createDashedSegment(mathToThree(v.x, v.y, v.z), mathToThree(u.x, u.y, u.z), pal.vecWarn));
        if (Math.hypot(diff.x, diff.y, diff.z) > 1e-4) {
          dynamicGroup.add(createCSS2DLabel('\\vec{u}-\\vec{v}', 'vec-warn', mathToThree(diff.x * 1.08, diff.y * 1.08, diff.z * 1.08 + 0.22)));
        }
      }

      renderMath(
        hudMain,
        '\\vec{u}+\\vec{v} = ' + colVecLatex(u) + ' + ' + colVecLatex(v) + ' = ' + colVecLatex(sum),
        false
      );
      renderMath(
        hudSub,
        '\\vec{u}-\\vec{v} = ' + colVecLatex(diff) + ' \\quad|\\quad |\\vec{u}+\\vec{v}| = ' + fmtSqrt(sum.x * sum.x + sum.y * sum.y + sum.z * sum.z),
        false
      );
    }

    /* ---- SUBMODE 2: MAGNITUDE & UNIT VECTOR ---- */
    if (state.submode === 'unit') {
      hudTag.textContent = '2. ขนาดและเวกเตอร์หนึ่งหน่วย';
      if (state.showBox3d && uLen > 1e-4) {
        var boxGeo = new THREE.BoxGeometry(Math.max(0.01, Math.abs(u.y)), Math.max(0.01, Math.abs(u.z)), Math.max(0.01, Math.abs(u.x)));
        var boxMat = new THREE.MeshBasicMaterial({
          color: pal.vecU,
          transparent: true,
          opacity: 0.12,
          depthWrite: false
        });
        var boxMesh = new THREE.Mesh(boxGeo, boxMat);
        boxMesh.position.copy(mathToThree(u.x / 2, u.y / 2, u.z / 2));
        dynamicGroup.add(boxMesh);

        var edges = new THREE.EdgesGeometry(boxGeo);
        var edgeLines = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: pal.vecU, transparent: true, opacity: 0.45 }));
        edgeLines.position.copy(boxMesh.position);
        dynamicGroup.add(edgeLines);

        // Floor diagonal sqrt(ux^2 + uy^2)
        var floorDiagLen = Math.hypot(u.x, u.y);
        if (floorDiagLen > 1e-4) {
          dynamicGroup.add(createSolidSegment(mathToThree(0, 0, 0), mathToThree(u.x, u.y, 0), pal.vecWarn, 0.9));
          dynamicGroup.add(createCSS2DLabel('\\sqrt{' + (u.x * u.x + u.y * u.y) + '}', 'vec-warn', mathToThree(u.x * 0.5, u.y * 0.5, -0.25)));
        }
      }

      if (state.showUnitVec && uLen > 1e-4) {
        var uHat = { x: u.x / uLen, y: u.y / uLen, z: u.z / uLen };
        dynamicGroup.add(createVectorArrow(O, uHat, pal.vecWarn, 0.095));
        dynamicGroup.add(createCSS2DLabel('\\hat{u}', 'vec-warn', mathToThree(uHat.x * 1.25, uHat.y * 1.25, uHat.z * 1.25 + 0.15)));
      }

      if (state.showUnitSphere) {
        var sphGeo = new THREE.SphereGeometry(1, 20, 16);
        var sphMat = new THREE.MeshBasicMaterial({
          color: pal.vecWarn,
          wireframe: true,
          transparent: true,
          opacity: 0.25
        });
        dynamicGroup.add(new THREE.Mesh(sphGeo, sphMat));
      }

      if (uLen > 1e-4) {
        renderMath(
          hudMain,
          '|\\vec{u}| = \\sqrt{(' + u.x + ')^2 + (' + u.y + ')^2 + (' + u.z + ')^2} = ' + fmtSqrt(uLenSq) + ' \\approx ' + fmtNum(uLen, 2),
          false
        );
        renderMath(
          hudSub,
          '\\hat{u} = \\frac{1}{' + fmtSqrt(uLenSq) + '}' + colVecLatex(u) + ' \\quad|\\quad (\\cos\\alpha, \\cos\\beta, \\cos\\gamma) \\approx (' + fmtNum(u.x / uLen, 2) + ',\\ ' + fmtNum(u.y / uLen, 2) + ',\\ ' + fmtNum(u.z / uLen, 2) + ')',
          false
        );
      } else {
        renderMath(hudMain, '|\\vec{u}| = 0 \\quad (\\text{เวกเตอร์ศูนย์ ไม่มีเวกเตอร์หนึ่งหน่วย})', false);
        hudSub.textContent = 'เลื่อนสไลเดอร์เพื่อกำหนดองค์ประกอบที่ไม่เป็นศูนย์';
      }
    }

    /* ---- SUBMODE 3: DOT PRODUCT ---- */
    if (state.submode === 'dot') {
      hudTag.textContent = '3. ผลคูณเชิงสเกลาร์และมุมระหว่างเวกเตอร์';
      var dot = u.x * v.x + u.y * v.y + u.z * v.z;
      var isOrtho = (uLen > 1e-4 && vLen > 1e-4 && Math.abs(dot) < 1e-6);

      if (isOrtho) {
        orthoBadge.classList.add('show');
        addRightAngleMarker(u, v, 0.72, pal.vecRes);
        dynamicGroup.add(createCSS2DLabel('90^\\circ', 'vec-res', mathToThree(
          (u.x / uLen + v.x / vLen) * 0.75,
          (u.y / uLen + v.y / vLen) * 0.75,
          (u.z / uLen + v.z / vLen) * 0.75
        )));
      } else if (state.showAngleArc && uLen > 1e-4 && vLen > 1e-4) {
        addAngleSector(u, v, 1.45, pal.vecWarn);
      }

      if (state.showProj && vLen > 1e-4) {
        var scalar = dot / vLenSq;
        var proj = { x: v.x * scalar, y: v.y * scalar, z: v.z * scalar };
        var projLen = Math.hypot(proj.x, proj.y, proj.z);
        if (projLen > 1e-4) {
          dynamicGroup.add(createVectorArrow(O, proj, pal.vecRes, 0.085));
          dynamicGroup.add(createCSS2DLabel('\\operatorname{proj}_{\\vec{v}}\\vec{u}', 'vec-res', mathToThree(proj.x, proj.y, proj.z - 0.35)));
        }
        // Perpendicular drop line from tip of u to proj
        dynamicGroup.add(createDashedSegment(mathToThree(u.x, u.y, u.z), mathToThree(proj.x, proj.y, proj.z), pal.vecRes, 0.15, 0.1));
      }

      var angleStr = 'ไม่นิยาม';
      if (uLen > 1e-4 && vLen > 1e-4) {
        var cosT = Math.max(-1, Math.min(1, dot / (uLen * vLen)));
        var deg = Math.acos(cosT) * 180 / Math.PI;
        angleStr = fmtNum(deg, 1) + '^\\circ';
      }

      renderMath(
        hudMain,
        '\\vec{u} \\cdot \\vec{v} = (' + u.x + ')(' + v.x + ') + (' + u.y + ')(' + v.y + ') + (' + u.z + ')(' + v.z + ') = ' + dot,
        false
      );
      if (uLen > 1e-4 && vLen > 1e-4) {
        renderMath(
          hudSub,
          '\\cos\\theta = \\frac{' + dot + '}{' + fmtSqrt(uLenSq) + ' \\cdot ' + fmtSqrt(vLenSq) + '} \\approx ' + fmtNum(dot / (uLen * vLen), 3) + ' \\implies \\theta \\approx ' + angleStr,
          false
        );
      } else {
        hudSub.textContent = 'เวกเตอร์ศูนย์ไม่สามารถหามุมระหว่างเวกเตอร์ได้';
      }
    }

    /* ---- SUBMODE 4: CROSS PRODUCT ---- */
    if (state.submode === 'cross') {
      hudTag.textContent = '4. ผลคูณเชิงเวกเตอร์และกฎมือขวา';
      var cx = u.y * v.z - u.z * v.y;
      var cy = u.z * v.x - u.x * v.z;
      var cz = u.x * v.y - u.y * v.x;
      var cLenSq = cx * cx + cy * cy + cz * cz;
      var cLen = Math.sqrt(cLenSq);

      if (state.showCrossArea && cLen > 1e-4) {
        addParallelogramMesh(u, v, pal.vecRes, 0.28);
        dynamicGroup.add(createDashedSegment(mathToThree(u.x, u.y, u.z), mathToThree(u.x + v.x, u.y + v.y, u.z + v.z), pal.vecRes));
        dynamicGroup.add(createDashedSegment(mathToThree(v.x, v.y, v.z), mathToThree(u.x + v.x, u.y + v.y, u.z + v.z), pal.vecRes));
        dynamicGroup.add(createCSS2DLabel(
          '\\text{Area} = ' + fmtSqrt(cLenSq),
          'vec-res',
          mathToThree((u.x + v.x) * 0.5, (u.y + v.y) * 0.5, (u.z + v.z) * 0.5)
        ));
      }

      if (cLen > 1e-4) {
        var scale = 1;
        if (state.autoScaleCross && cLen > 5.5) {
          scale = 5.5 / cLen;
        }
        var cDisp = { x: cx * scale, y: cy * scale, z: cz * scale };
        dynamicGroup.add(createVectorArrow(O, cDisp, pal.vecRes, 0.082));
        addDropProjection(cDisp, pal.vecRes);
        dynamicGroup.add(createCSS2DLabel('\\vec{u} \\times \\vec{v}', 'vec-res', mathToThree(cDisp.x * 1.08, cDisp.y * 1.08, cDisp.z * 1.08 + 0.25)));

        // Show perpendicularity markers to u and v
        addRightAngleMarker(u, cDisp, 0.52, pal.vecRes);
        addRightAngleMarker(v, cDisp, 0.52, pal.vecRes);

        if (state.showVUCompare) {
          var vuDisp = { x: -cDisp.x, y: -cDisp.y, z: -cDisp.z };
          dynamicGroup.add(createVectorArrow(O, vuDisp, pal.vecRose, 0.075));
          dynamicGroup.add(createCSS2DLabel('\\vec{v} \\times \\vec{u} = -(\\vec{u}\\times\\vec{v})', 'vec-rose', mathToThree(vuDisp.x * 1.08, vuDisp.y * 1.08, vuDisp.z * 1.08 - 0.25)));
        }
      }

      renderMath(
        hudMain,
        '\\vec{u} \\times \\vec{v} = \\begin{vmatrix} \\vec{i} & \\vec{j} & \\vec{k} \\\\ ' + u.x + ' & ' + u.y + ' & ' + u.z + ' \\\\ ' + v.x + ' & ' + v.y + ' & ' + v.z + ' \\end{vmatrix} = ' + colVecLatex({ x: cx, y: cy, z: cz }),
        false
      );
      if (cLen > 1e-4) {
        var scaleNote = (state.autoScaleCross && cLen > 5.5) ? ' \\text{ (ย่อความยาวแสดงผล)}' : '';
        renderMath(
          hudSub,
          '\\text{พื้นที่ }\\square = |\\vec{u}\\times\\vec{v}| = ' + fmtSqrt(cLenSq) + ' \\approx ' + fmtNum(cLen, 2) + ' \\quad|\\quad \\text{พื้นที่ }\\triangle = ' + fmtNum(cLen / 2, 2) + scaleNote,
          false
        );
      } else {
        renderMath(hudSub, '\\vec{u} \\times \\vec{v} = \\vec{0} \\implies \\text{เวกเตอร์ขนานกัน (พื้นที่ } = 0)', false);
      }
    }
  }

  function resize3D() {
    var wrap = document.getElementById('vector-frame');
    if (!wrap || !renderer || !labelRenderer || !camera) return;
    var w = wrap.clientWidth;
    var h = wrap.clientHeight;
    if (w < 10 || h < 10) return;
    camera.aspect = w / h;
    camera.zoom = Math.min(1, w / h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
  }

  function setCameraView(preset) {
    if (!camera || !controls) return;
    if (preset === 'iso') {
      camera.position.set(7.5, 6.2, 8.2);
    } else if (preset === 'xy') {
      camera.position.set(0.01, 12.5, 0.01);
    } else if (preset === 'xz') {
      camera.position.set(12.5, 0.2, 0.01);
    } else if (preset === 'yz') {
      camera.position.set(0.01, 0.2, 12.5);
    }
    controls.target.set(0, 0.5, 0);
    controls.update();
  }

  function initThree() {
    if (typeof THREE === 'undefined') return;
    var container = document.getElementById('scene-container');
    var labelLayer = document.getElementById('label-layer');
    var wrap = document.getElementById('vector-frame');

    scene = new THREE.Scene();
    var w = Math.max(300, wrap.clientWidth);
    var h = Math.max(300, wrap.clientHeight);
    camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);
    camera.position.set(7.5, 6.2, 8.2);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    labelRenderer = new THREE.CSS2DRenderer();
    labelRenderer.setSize(w, h);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.left = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    labelLayer.innerHTML = '';
    labelLayer.appendChild(labelRenderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 30;
    controls.target.set(0, 0.5, 0);
    controls.update();

    // Lighting
    var ambLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambLight);
    var dirLight1 = new THREE.DirectionalLight(0xffffff, 0.65);
    dirLight1.position.set(10, 14, 10);
    scene.add(dirLight1);
    var dirLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    dirLight2.position.set(-8, -6, -8);
    scene.add(dirLight2);

    staticGroup = new THREE.Group();
    dynamicGroup = new THREE.Group();
    scene.add(staticGroup);
    scene.add(dynamicGroup);

    buildStaticScene();
    update3DScene();

    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(function () {
        resize3D();
      });
      resizeObs.observe(wrap);
    }
    window.addEventListener('resize', resize3D);

    function animate() {
      animFrameId = requestAnimationFrame(animate);
      if (state.mode === 'explore') {
        controls.update();
        renderer.render(scene, camera);
        labelRenderer.render(scene, camera);
      }
    }
    animate();
  }

  /* ---------------- Classroom Quiz Generator ---------------- */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateQuiz(category) {
    var cats = ['mag', 'dot', 'ortho', 'cross'];
    var picked = category === 'all' ? cats[randInt(0, cats.length - 1)] : category;

    if (picked === 'mag') {
      var triples = [
        [1, 2, 2], [2, 3, 6], [2, -1, 2], [3, 4, 0], [4, 0, 3], [2, 2, 1], [-3, 2, 6], [3, -2, 1]
      ];
      var t = triples[randInt(0, triples.length - 1)];
      var sx = Math.random() < 0.5 ? 1 : -1;
      var sy = Math.random() < 0.5 ? 1 : -1;
      var u = { x: t[0] * sx, y: t[1] * sy, z: t[2] };
      var lenSq = u.x * u.x + u.y * u.y + u.z * u.z;
      return {
        cat: 'mag',
        topic: 'ขนาดเวกเตอร์ 3 มิติ และเวกเตอร์หนึ่งหน่วย',
        submode3d: 'unit',
        u: u,
        v: { x: 1, y: 0, z: 0 },
        questionHtml: 'กำหนด $\\vec{u} = ' + colVecLatex(u) + '$ จงหาขนาดของ $\\vec{u}$ ($|\\vec{u}|$) และเวกเตอร์หนึ่งหน่วยที่มีทิศทางเดียวกับ $\\vec{u}$ ($\\hat{u}$)',
        steps: [
          '1. ใช้สูตรขนาดเวกเตอร์ 3 มิติ: $|\\vec{u}| = \\sqrt{u_x^2 + u_y^2 + u_z^2}$',
          '2. แทนค่า: $|\\vec{u}| = \\sqrt{(' + u.x + ')^2 + (' + u.y + ')^2 + (' + u.z + ')^2} = \\sqrt{' + (u.x * u.x) + ' + ' + (u.y * u.y) + ' + ' + (u.z * u.z) + '} = \\sqrt{' + lenSq + '} = ' + fmtSqrt(lenSq) + '$',
          '3. หาเวกเตอร์หนึ่งหน่วยจาก $\\hat{u} = \\dfrac{\\vec{u}}{|\\vec{u}|}$'
        ],
        finalHtml: '$|\\vec{u}| = ' + fmtSqrt(lenSq) + '$ และ $\\hat{u} = \\dfrac{1}{' + fmtSqrt(lenSq) + '}' + colVecLatex(u) + '$'
      };
    }

    if (picked === 'dot') {
      var pairs = [
        { u: { x: 1, y: 1, z: 0 }, v: { x: 0, y: 1, z: 1 } }, // cos = 1/2 -> 60 deg
        { u: { x: 2, y: -1, z: 2 }, v: { x: 1, y: 4, z: 1 } }, // 0 -> 90 deg
        { u: { x: 1, y: 0, z: 1 }, v: { x: 1, y: 1, z: 0 } }, // 60 deg
        { u: { x: 2, y: 1, z: -1 }, v: { x: 1, y: 2, z: 1 } },
        { u: { x: 3, y: 0, z: 4 }, v: { x: 4, y: 0, z: -3 } }, // 90 deg
        { u: { x: 2, y: 2, z: 0 }, v: { x: 2, y: 0, z: 0 } }   // 45 deg
      ];
      var p = pairs[randInt(0, pairs.length - 1)];
      var dot = p.u.x * p.v.x + p.u.y * p.v.y + p.u.z * p.v.z;
      var luSq = p.u.x * p.u.x + p.u.y * p.u.y + p.u.z * p.u.z;
      var lvSq = p.v.x * p.v.x + p.v.y * p.v.y + p.v.z * p.v.z;
      var deg = Math.acos(Math.max(-1, Math.min(1, dot / Math.sqrt(luSq * lvSq)))) * 180 / Math.PI;
      return {
        cat: 'dot',
        topic: 'ผลคูณเชิงสเกลาร์และมุมระหว่างเวกเตอร์',
        submode3d: 'dot',
        u: p.u,
        v: p.v,
        questionHtml: 'กำหนด $\\vec{u} = ' + ijkLatex(p.u) + '$ และ $\\vec{v} = ' + ijkLatex(p.v) + '$ จงหา $\\vec{u} \\cdot \\vec{v}$ และขนาดของมุม $\\theta$ ระหว่างเวกเตอร์ทั้งสอง',
        steps: [
          '1. หาผลคูณเชิงสเกลาร์: $\\vec{u}\\cdot\\vec{v} = (' + p.u.x + ')(' + p.v.x + ') + (' + p.u.y + ')(' + p.v.y + ') + (' + p.u.z + ')(' + p.v.z + ') = ' + dot + '$',
          '2. หาขนาดแต่ละเวกเตอร์: $|\\vec{u}| = ' + fmtSqrt(luSq) + '$ และ $|\\vec{v}| = ' + fmtSqrt(lvSq) + '$',
          '3. แทนใน $\\cos\\theta = \\dfrac{\\vec{u}\\cdot\\vec{v}}{|\\vec{u}||\\vec{v}|} = \\dfrac{' + dot + '}{' + fmtSqrt(luSq) + ' \\cdot ' + fmtSqrt(lvSq) + '} \\approx ' + fmtNum(dot / Math.sqrt(luSq * lvSq), 3) + '$'
        ],
        finalHtml: '$\\vec{u}\\cdot\\vec{v} = ' + dot + '$ และ $\\theta \\approx ' + fmtNum(deg, 1) + '^\\circ$'
      };
    }

    if (picked === 'ortho') {
      var kAns = randInt(-4, 4);
      if (kAns === 0) kAns = 3;
      var ux = randInt(1, 3);
      var uy = randInt(-3, 3);
      if (uy === 0) uy = 2;
      var uz = randInt(1, 3);
      var vx = randInt(1, 3);
      var vy = randInt(-2, 3);
      if (vy === 0) vy = -1;
      // Ensure ux*vx + uy*vy + uz*kAns = 0 => make uy*vy + ux*vx divisible by uz
      var rem = -(ux * vx + uy * vy);
      if (rem % uz !== 0) {
        uz = 1;
      }
      kAns = Math.round(-(ux * vx + uy * vy) / uz);
      if (Math.abs(kAns) > 5) {
        ux = 2; uy = -1; uz = 2; vx = 1; vy = 4; kAns = 1;
      }
      return {
        cat: 'ortho',
        topic: 'หาค่า k ที่ทำให้เวกเตอร์ตั้งฉากกัน',
        submode3d: 'dot',
        u: { x: ux, y: uy, z: uz },
        v: { x: vx, y: vy, z: kAns },
        questionHtml: 'กำหนด $\\vec{u} = \\begin{bmatrix}' + ux + '\\\\' + uy + '\\\\' + uz + '\\end{bmatrix}$ และ $\\vec{v} = \\begin{bmatrix}' + vx + '\\\\' + vy + '\\\\k\\end{bmatrix}$ จงหาค่าของ $k$ ที่ทำให้ $\\vec{u}$ ตั้งฉากกับ $\\vec{v}$',
        steps: [
          '1. เงื่อนไขเวกเตอร์ตั้งฉากกัน: $\\vec{u} \\perp \\vec{v} \\iff \\vec{u} \\cdot \\vec{v} = 0$',
          '2. ตั้งสมการ: $(' + ux + ')(' + vx + ') + (' + uy + ')(' + vy + ') + (' + uz + ')(k) = 0$',
          '3. แก้สมการ: $(' + (ux * vx + uy * vy) + ') + ' + uz + 'k = 0 \\implies ' + uz + 'k = ' + (-(ux * vx + uy * vy)) + '$'
        ],
        finalHtml: '$k = ' + kAns + '$'
      };
    }

    // Cross product & area
    var cPairs = [
      { u: { x: 2, y: 1, z: 0 }, v: { x: 0, y: 3, z: 1 } },
      { u: { x: 1, y: 2, z: -1 }, v: { x: 2, y: 0, z: 1 } },
      { u: { x: 3, y: 0, z: 1 }, v: { x: 0, y: 2, z: 2 } },
      { u: { x: 1, y: -1, z: 2 }, v: { x: 2, y: 1, z: 0 } },
      { u: { x: 2, y: 0, z: 0 }, v: { x: 1, y: 3, z: 0 } }
    ];
    var cp = cPairs[randInt(0, cPairs.length - 1)];
    var cx = cp.u.y * cp.v.z - cp.u.z * cp.v.y;
    var cy = cp.u.z * cp.v.x - cp.u.x * cp.v.z;
    var cz = cp.u.x * cp.v.y - cp.u.y * cp.v.x;
    var cSq = cx * cx + cy * cy + cz * cz;
    var askTri = Math.random() < 0.5;
    return {
      cat: 'cross',
      topic: 'ผลคูณเชิงเวกเตอร์และพื้นที่รูปเรขาคณิต',
      submode3d: 'cross',
      u: cp.u,
      v: cp.v,
      questionHtml: 'กำหนด $\\vec{u} = ' + colVecLatex(cp.u) + '$ และ $\\vec{v} = ' + colVecLatex(cp.v) + '$ จงหา $\\vec{u} \\times \\vec{v}$ และพื้นที่ของ' + (askTri ? 'รูปสามเหลี่ยม' : 'รูปสี่เหลี่ยมด้านขนาน') + 'ที่มี $\\vec{u}, \\vec{v}$ เป็นด้านประชิด',
      steps: [
        '1. ตั้งดีเทอร์มิแนนต์: $\\vec{u} \\times \\vec{v} = \\begin{vmatrix} \\vec{i} & \\vec{j} & \\vec{k} \\\\ ' + cp.u.x + ' & ' + cp.u.y + ' & ' + cp.u.z + ' \\\\ ' + cp.v.x + ' & ' + cp.v.y + ' & ' + cp.v.z + ' \\end{vmatrix}$',
        '2. คำนวณแต่ละองค์ประกอบ: $\\vec{u} \\times \\vec{v} = ' + colVecLatex({ x: cx, y: cy, z: cz }) + ' = ' + ijkLatex({ x: cx, y: cy, z: cz }) + '$',
        '3. หาขนาด: $|\\vec{u} \\times \\vec{v}| = \\sqrt{(' + cx + ')^2 + (' + cy + ')^2 + (' + cz + ')^2} = ' + fmtSqrt(cSq) + '$'
      ],
      finalHtml: '$\\vec{u}\\times\\vec{v} = ' + colVecLatex({ x: cx, y: cy, z: cz }) + '$ และพื้นที่ = $' + (askTri ? '\\dfrac{' + fmtSqrt(cSq) + '}{2} \\approx ' + fmtNum(Math.sqrt(cSq) / 2, 2) : fmtSqrt(cSq) + ' \\approx ' + fmtNum(Math.sqrt(cSq), 2)) + '$ ตารางหน่วย'
    };
  }

  function renderQuiz() {
    var q = state.currentQuiz;
    if (!q) return;
    document.getElementById('quiz-badge').textContent = 'ข้อที่ ' + state.quizCount;
    document.getElementById('quiz-topic-label').textContent = q.topic;
    document.getElementById('quiz-counter').textContent = 'ฝึกแล้ว ' + state.quizCount + ' ข้อ';

    var qEl = document.getElementById('quiz-question');
    qEl.innerHTML = q.questionHtml;
    autoRenderElement(qEl);

    var stepsEl = document.getElementById('quiz-steps');
    stepsEl.innerHTML = q.steps.map(function (s) {
      return '<div class="sol-step">' + s + '</div>';
    }).join('');
    autoRenderElement(stepsEl);

    var finalEl = document.getElementById('quiz-final');
    finalEl.innerHTML = 'คำตอบ: ' + q.finalHtml;
    autoRenderElement(finalEl);

    updateQuizRevealUI();
  }

  function updateQuizRevealUI() {
    var sol = document.getElementById('quiz-solution');
    var btn = document.getElementById('btn-quiz-reveal');
    if (state.quizRevealed) {
      sol.classList.add('show');
      btn.classList.add('revealed');
      btn.textContent = 'ซ่อนเฉลย (Space)';
    } else {
      sol.classList.remove('show');
      btn.classList.remove('revealed');
      btn.textContent = 'เฉลยคำตอบ (Space)';
    }
  }

  function nextQuiz() {
    state.quizCount += 1;
    state.quizRevealed = false;
    state.currentQuiz = generateQuiz(state.quizCat);
    renderQuiz();
  }

  /* ---------------- Pen / Drawing Overlay ---------------- */
  var drawCanvas, drawCtx;
  var isDrawing = false;

  function resizeDrawCanvas() {
    if (!drawCanvas) return;
    var prevData = null;
    if (drawCanvas.width > 0 && drawCanvas.height > 0) {
      try {
        prevData = drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
      } catch (e) {}
    }
    drawCanvas.width = window.innerWidth;
    drawCanvas.height = window.innerHeight;
    if (prevData) {
      try { drawCtx.putImageData(prevData, 0, 0); } catch (e) {}
    }
  }

  function initPen() {
    drawCanvas = document.getElementById('draw-canvas');
    drawCtx = drawCanvas.getContext('2d');
    resizeDrawCanvas();
    window.addEventListener('resize', resizeDrawCanvas);

    drawCanvas.addEventListener('pointerdown', function (e) {
      if (!state.penActive) return;
      isDrawing = true;
      drawCanvas.setPointerCapture(e.pointerId);
      drawCtx.beginPath();
      drawCtx.moveTo(e.clientX, e.clientY);
      drawCtx.strokeStyle = state.penColor;
      drawCtx.lineWidth = 3.5;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
    });

    drawCanvas.addEventListener('pointermove', function (e) {
      if (!state.penActive || !isDrawing) return;
      drawCtx.lineTo(e.clientX, e.clientY);
      drawCtx.stroke();
    });

    function stopDraw() {
      isDrawing = false;
    }
    drawCanvas.addEventListener('pointerup', stopDraw);
    drawCanvas.addEventListener('pointercancel', stopDraw);
  }

  function setPenActive(on) {
    state.penActive = on;
    var btn = document.getElementById('btn-pen');
    var bar = document.getElementById('pen-toolbar');
    if (on) {
      drawCanvas.classList.add('drawing-active');
      bar.classList.add('show');
      btn.classList.add('warn-active');
      showToast('เปิดโหมดปากกาวาดบนหน้าจอแล้ว');
    } else {
      drawCanvas.classList.remove('drawing-active');
      bar.classList.remove('show');
      btn.classList.remove('warn-active');
    }
  }

  /* ---------------- UI Sync & Event Binding ---------------- */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    var btn = document.getElementById('btn-theme');
    btn.textContent = state.theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    safeSetStorage('kru-do-math:theme', state.theme);
    if (scene && staticGroup) {
      buildStaticScene();
      update3DScene();
    }
  }

  function applyFontScale() {
    document.documentElement.classList.toggle('large-font', state.largeFont);
    var btn = document.getElementById('btn-font');
    btn.classList.toggle('active', state.largeFont);
    safeSetStorage('krudo_vec3d_font', state.largeFont ? '1' : '0');
  }

  function switchMode(newMode) {
    state.mode = newMode;
    document.querySelectorAll('.tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode') === newMode);
    });
    document.getElementById('panel-explore').classList.toggle('active', newMode === 'explore');
    document.getElementById('panel-quiz').classList.toggle('active', newMode === 'quiz');
    document.getElementById('panel-summary').classList.toggle('active', newMode === 'summary');
    document.getElementById('btn-sidebar').style.display = newMode === 'explore' ? 'inline-flex' : 'none';

    if (newMode === 'explore') {
      setTimeout(resize3D, 30);
    } else if (newMode === 'quiz' && !state.currentQuiz) {
      nextQuiz();
    }
  }

  function switchSubmode(sub) {
    state.submode = sub;
    document.querySelectorAll('.submode-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-submode') === sub);
    });
    document.getElementById('opt-addsub').style.display = sub === 'addsub' ? 'flex' : 'none';
    document.getElementById('opt-unit').style.display = sub === 'unit' ? 'flex' : 'none';
    document.getElementById('opt-dot').style.display = sub === 'dot' ? 'flex' : 'none';
    document.getElementById('opt-cross').style.display = sub === 'cross' ? 'flex' : 'none';
    document.getElementById('box-vec-v').style.display = sub === 'unit' ? 'none' : 'block';
    update3DScene();
  }

  function syncSlidersFromState() {
    var ids = [
      ['sl-ux', 'out-ux', state.u.x],
      ['sl-uy', 'out-uy', state.u.y],
      ['sl-uz', 'out-uz', state.u.z],
      ['sl-vx', 'out-vx', state.v.x],
      ['sl-vy', 'out-vy', state.v.y],
      ['sl-vz', 'out-vz', state.v.z]
    ];
    ids.forEach(function (row) {
      document.getElementById(row[0]).value = String(row[2]);
      document.getElementById(row[1]).textContent = String(row[2]);
    });
    document.getElementById('val-u-tuple').textContent = '(' + state.u.x + ', ' + state.u.y + ', ' + state.u.z + ')';
    document.getElementById('val-v-tuple').textContent = '(' + state.v.x + ', ' + state.v.y + ', ' + state.v.z + ')';
  }

  function applyPreset(name) {
    if (!Object.hasOwn(vectorPresets,name)) return;
    const pair = vectorPresets[name];
    state.u = {...pair.u};
    state.v = {...pair.v};
    syncSlidersFromState();
    update3DScene();
  }

  function bindEvents() {
    // Mode tabs
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchMode(btn.getAttribute('data-mode'));
      });
    });

    // Submode buttons
    document.querySelectorAll('.submode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSubmode(btn.getAttribute('data-submode'));
      });
    });

    // Top utilities
    document.getElementById('btn-font').addEventListener('click', function () {
      state.largeFont = !state.largeFont;
      applyFontScale();
      showToast(state.largeFont ? 'ขยายขนาดฟอนต์สำหรับห้องเรียนแล้ว' : 'กลับสู่ขนาดฟอนต์ปกติ');
    });

    document.getElementById('btn-theme').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
    });

    document.getElementById('btn-pen').addEventListener('click', function () {
      setPenActive(!state.penActive);
    });

    document.getElementById('btn-pen-close').addEventListener('click', function () {
      setPenActive(false);
    });

    document.getElementById('btn-pen-clear').addEventListener('click', function () {
      if (drawCtx) drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    });

    document.querySelectorAll('.color-dot').forEach(function (dot) {
      dot.addEventListener('click', function () {
        state.penColor = dot.getAttribute('data-color');
        document.querySelectorAll('.color-dot').forEach(function (d) { d.classList.remove('active'); });
        dot.classList.add('active');
      });
    });

    document.getElementById('btn-fullscreen').addEventListener('click', function () {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(function () {});
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    });

    document.getElementById('btn-sidebar').addEventListener('click', function () {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      var sb = document.getElementById('studio-sidebar');
      sb.classList.toggle('collapsed', state.sidebarCollapsed);
      document.getElementById('btn-sidebar').textContent = state.sidebarCollapsed ? 'แสดงแผง' : 'ซ่อนแผง';
      setTimeout(resize3D, 220);
    });

    // Camera views
    document.getElementById('cam-iso').addEventListener('click', function () { setCameraView('iso'); });
    document.getElementById('cam-xy').addEventListener('click', function () { setCameraView('xy'); });
    document.getElementById('cam-xz').addEventListener('click', function () { setCameraView('xz'); });
    document.getElementById('cam-yz').addEventListener('click', function () { setCameraView('yz'); });

    // Sliders
    var sliderMap = [
      ['sl-ux', 'u', 'x'],
      ['sl-uy', 'u', 'y'],
      ['sl-uz', 'u', 'z'],
      ['sl-vx', 'v', 'x'],
      ['sl-vy', 'v', 'y'],
      ['sl-vz', 'v', 'z']
    ];
    sliderMap.forEach(function (item) {
      document.getElementById(item[0]).addEventListener('input', function (e) {
        state[item[1]][item[2]] = Number(e.target.value);
        syncSlidersFromState();
        update3DScene();
      });
    });

    // Presets
    document.querySelectorAll('.preset-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        applyPreset(chip.getAttribute('data-preset'));
      });
    });

    // Submode option toggles
    document.getElementById('toggle-para').addEventListener('click', function () {
      state.addMode = 'para';
      document.getElementById('toggle-para').classList.add('active');
      document.getElementById('toggle-headtail').classList.remove('active');
      update3DScene();
    });
    document.getElementById('toggle-headtail').addEventListener('click', function () {
      state.addMode = 'headtail';
      document.getElementById('toggle-headtail').classList.add('active');
      document.getElementById('toggle-para').classList.remove('active');
      update3DScene();
    });
    document.getElementById('toggle-show-plus').addEventListener('click', function () {
      state.showPlus = !state.showPlus;
      document.getElementById('toggle-show-plus').classList.toggle('active', state.showPlus);
      update3DScene();
    });
    document.getElementById('toggle-show-minus').addEventListener('click', function () {
      state.showMinus = !state.showMinus;
      document.getElementById('toggle-show-minus').classList.toggle('active', state.showMinus);
      update3DScene();
    });

    document.getElementById('toggle-box3d').addEventListener('click', function () {
      state.showBox3d = !state.showBox3d;
      document.getElementById('toggle-box3d').classList.toggle('active', state.showBox3d);
      update3DScene();
    });
    document.getElementById('toggle-unit-vec').addEventListener('click', function () {
      state.showUnitVec = !state.showUnitVec;
      document.getElementById('toggle-unit-vec').classList.toggle('active', state.showUnitVec);
      update3DScene();
    });
    document.getElementById('toggle-unit-sphere').addEventListener('click', function () {
      state.showUnitSphere = !state.showUnitSphere;
      document.getElementById('toggle-unit-sphere').classList.toggle('active', state.showUnitSphere);
      update3DScene();
    });

    document.getElementById('toggle-angle-arc').addEventListener('click', function () {
      state.showAngleArc = !state.showAngleArc;
      document.getElementById('toggle-angle-arc').classList.toggle('active', state.showAngleArc);
      update3DScene();
    });
    document.getElementById('toggle-proj').addEventListener('click', function () {
      state.showProj = !state.showProj;
      document.getElementById('toggle-proj').classList.toggle('active', state.showProj);
      update3DScene();
    });

    document.getElementById('toggle-cross-area').addEventListener('click', function () {
      state.showCrossArea = !state.showCrossArea;
      document.getElementById('toggle-cross-area').classList.toggle('active', state.showCrossArea);
      update3DScene();
    });
    document.getElementById('toggle-vu-compare').addEventListener('click', function () {
      state.showVUCompare = !state.showVUCompare;
      document.getElementById('toggle-vu-compare').classList.toggle('rose-active', state.showVUCompare);
      update3DScene();
    });
    document.getElementById('toggle-cross-scale').addEventListener('click', function () {
      state.autoScaleCross = !state.autoScaleCross;
      document.getElementById('toggle-cross-scale').classList.toggle('active', state.autoScaleCross);
      update3DScene();
    });

    document.getElementById('toggle-drop-lines').addEventListener('click', function () {
      state.showDropLines = !state.showDropLines;
      var btn = document.getElementById('toggle-drop-lines');
      btn.classList.toggle('active', state.showDropLines);
      btn.textContent = state.showDropLines ? 'เปิดอยู่' : 'ปิดอยู่';
      update3DScene();
    });

    // Quiz controls
    document.querySelectorAll('#quiz-cat-pills button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.quizCat = btn.getAttribute('data-qcat');
        document.querySelectorAll('#quiz-cat-pills button').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        nextQuiz();
      });
    });

    document.getElementById('btn-quiz-reveal').addEventListener('click', function () {
      state.quizRevealed = !state.quizRevealed;
      updateQuizRevealUI();
    });

    document.getElementById('btn-quiz-next').addEventListener('click', function () {
      nextQuiz();
    });

    document.getElementById('btn-quiz-to-3d').addEventListener('click', function () {
      if (!state.currentQuiz) return;
      var q = state.currentQuiz;
      state.u = { x: Math.max(-6, Math.min(6, q.u.x)), y: Math.max(-6, Math.min(6, q.u.y)), z: Math.max(-6, Math.min(6, q.u.z)) };
      state.v = { x: Math.max(-6, Math.min(6, q.v.x)), y: Math.max(-6, Math.min(6, q.v.y)), z: Math.max(-6, Math.min(6, q.v.z)) };
      syncSlidersFromState();
      switchMode('explore');
      switchSubmode(q.submode3d || 'dot');
      showToast('โหลดเวกเตอร์จากโจทย์ลงในฉาก 3 มิติแล้ว');
    });

    // Keyboard shortcuts: Space (Reveal/Hide in Quiz), R (New Question in Quiz)
    window.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (state.mode === 'quiz') {
        if (e.code === 'Space') {
          e.preventDefault();
          state.quizRevealed = !state.quizRevealed;
          updateQuizRevealUI();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          nextQuiz();
        }
      }
    });
  }

  /* ---------------- Bootstrap ---------------- */
  function initApp() {
    applyTheme();
    applyFontScale();
    renderMath(document.getElementById('lbl-vec-u-hdr'), '\\vec{u}', false);
    renderMath(document.getElementById('lbl-vec-v-hdr'), '\\vec{v}', false);
    autoRenderElement(document.getElementById('summary-cards'));
    syncSlidersFromState();
    bindEvents();
    initPen();
    initThree();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();

window.KruLessonLoaded = true;
