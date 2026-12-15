(function () {
      'use strict';

      const state = {
        mode: 'plane', // 'plane' | 'ipowers' | 'demoivre' | 'roots'
        dark: false,
        showLabels: true,
        panelOpen: true,
        hudOpen: true,
        cameraLocked: false,
        activeCamPreset: '3d',

        // Mode 1: Guided 3-step plane
        planeStep: 1, // 1 = Plot point, 2 = Distance & Angle, 3 = Mirror Conjugate
        a: 3,
        b: 4,

        // Mode 2: Powers of i (interactive stepper)
        ipN: 1,
        ipDisplayN: 1,
        ipPlaying: false,

        // Mode 3: De Moivre (stepper)
        dmR: 1.2,
        dmTheta: 45,
        dmN: 4,
        dmDisplayN: 4,
        dmPlaying: false,

        // Mode 4: n-th roots (cake slices)
        rtR: 8,
        rtTheta: 0,
        rtN: 3
      };

      // ---------- Three.js Setup ----------
      const container = document.getElementById('viewport');
      const labelLayer = document.getElementById('label-layer');
      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.zoom = Math.min(1, camera.aspect / 1.02);
    camera.updateProjectionMatrix();
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      container.appendChild(renderer.domElement);

      // ---------- Built-in Smooth Orbit Controller ----------
      const camCtrl = {
        target: new THREE.Vector3(0, 0.4, 0),
        spherical: new THREE.Spherical(16.5, 0.88, 0.48),
        targetSpherical: new THREE.Spherical(16.5, 0.88, 0.48),
        targetGoal: new THREE.Vector3(0, 0.4, 0),
        minRadius: 4.5,
        maxRadius: 34.0,
        dragging: false,
        panning: false,
        lastX: 0,
        lastY: 0,
        pinchDist: 0,

        setFromPosition: function (pos, lookTarget) {
          const offset = new THREE.Vector3().subVectors(pos, lookTarget);
          this.targetGoal.copy(lookTarget);
          this.targetSpherical.setFromVector3(offset);
          this.targetSpherical.phi = Math.max(0.02, Math.min(Math.PI * 0.495, this.targetSpherical.phi));
          this.targetSpherical.radius = Math.max(this.minRadius, Math.min(this.maxRadius, this.targetSpherical.radius));
        },

        snapToGoal: function () {
          this.target.copy(this.targetGoal);
          this.spherical.copy(this.targetSpherical);
          this.applyCamera();
        },

        applyCamera: function () {
          const offset = new THREE.Vector3().setFromSpherical(this.spherical);
          camera.position.copy(this.target).add(offset);
          camera.lookAt(this.target);
        },

        update: function () {
          const k = 0.14;
          this.target.lerp(this.targetGoal, k);
          this.spherical.radius += (this.targetSpherical.radius - this.spherical.radius) * k;
          this.spherical.phi += (this.targetSpherical.phi - this.spherical.phi) * k;
          let dTheta = this.targetSpherical.theta - this.spherical.theta;
          while (dTheta > Math.PI) dTheta -= Math.PI * 2;
          while (dTheta < -Math.PI) dTheta += Math.PI * 2;
          this.spherical.theta += dTheta * k;
          this.applyCamera();
        }
      };

      camCtrl.setFromPosition(new THREE.Vector3(6.8, 10.6, 13.8), new THREE.Vector3(0, 0.4, 0));
      camCtrl.snapToGoal();

      // Direct 3D Point Dragging (Raycaster on Argand Plane)
      const raycaster = new THREE.Raycaster();
      const pointerNDC = new THREE.Vector2();
      const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05);
      const dragHitPoint = new THREE.Vector3();
      let draggableZHitMesh = null;
      let isDraggingPoint = false;

      function updatePointerNDC(e) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }

      renderer.domElement.addEventListener('pointerdown', function (e) {
        if (state.mode === 'plane' && draggableZHitMesh && e.button === 0) {
          updatePointerNDC(e);
          raycaster.setFromCamera(pointerNDC, camera);
          if (raycaster.intersectObject(draggableZHitMesh, false).length > 0) {
            isDraggingPoint = true;
            container.style.cursor = 'grabbing';
            try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
            return;
          }
        }
        if (state.cameraLocked) return;
        camCtrl.dragging = true;
        camCtrl.panning = (e.button === 2 || e.shiftKey);
        camCtrl.lastX = e.clientX;
        camCtrl.lastY = e.clientY;
        try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
      });

      renderer.domElement.addEventListener('pointermove', function (e) {
        if (isDraggingPoint && state.mode === 'plane') {
          updatePointerNDC(e);
          raycaster.setFromCamera(pointerNDC, camera);
          if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
            const rawA = Math.max(-5, Math.min(5, dragHitPoint.x));
            const rawB = Math.max(-5, Math.min(5, -dragHitPoint.z));
            const snappedA = Math.round(rawA * 2) / 2;
            const snappedB = Math.round(rawB * 2) / 2;
            if (snappedA !== state.a || snappedB !== state.b) {
              state.a = snappedA;
              state.b = snappedB;
              syncPlaneInputs();
            }
          }
          return;
        }

        if (!camCtrl.dragging) {
          if (state.mode === 'plane' && draggableZHitMesh) {
            updatePointerNDC(e);
            raycaster.setFromCamera(pointerNDC, camera);
            const overZ = raycaster.intersectObject(draggableZHitMesh, false).length > 0;
            container.style.cursor = overZ ? 'move' : (state.cameraLocked ? 'default' : 'grab');
          }
          return;
        }

        if (state.cameraLocked) return;
        const dx = e.clientX - camCtrl.lastX;
        const dy = e.clientY - camCtrl.lastY;
        camCtrl.lastX = e.clientX;
        camCtrl.lastY = e.clientY;

        if (camCtrl.panning) {
          const panScale = camCtrl.spherical.radius * 0.0014;
          const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
          const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
          camCtrl.targetGoal.addScaledVector(right, -dx * panScale);
          camCtrl.targetGoal.addScaledVector(up, dy * panScale);
        } else {
          camCtrl.targetSpherical.theta -= dx * 0.0075;
          camCtrl.targetSpherical.phi = Math.max(0.02, Math.min(Math.PI * 0.495, camCtrl.targetSpherical.phi - dy * 0.0075));
        }
      });

      function endPointerDrag() {
        isDraggingPoint = false;
        camCtrl.dragging = false;
        camCtrl.panning = false;
        container.style.cursor = state.cameraLocked ? 'default' : 'grab';
      }
      renderer.domElement.addEventListener('pointerup', endPointerDrag);
      renderer.domElement.addEventListener('pointercancel', endPointerDrag);

      renderer.domElement.addEventListener('contextmenu', function (e) { e.preventDefault(); });

      renderer.domElement.addEventListener('wheel', function (e) {
        e.preventDefault();
        const factor = 1 + Math.sign(e.deltaY) * 0.09;
        camCtrl.targetSpherical.radius = Math.max(camCtrl.minRadius, Math.min(camCtrl.maxRadius, camCtrl.targetSpherical.radius * factor));
      }, { passive: false });

      renderer.domElement.addEventListener('touchstart', function (e) {
        if (e.touches.length === 2) {
          camCtrl.dragging = false;
          camCtrl.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });

      renderer.domElement.addEventListener('touchmove', function (e) {
        if (e.touches.length === 2 && camCtrl.pinchDist > 0) {
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          if (dist > 0) {
            camCtrl.targetSpherical.radius = Math.max(camCtrl.minRadius, Math.min(camCtrl.maxRadius, camCtrl.targetSpherical.radius * (camCtrl.pinchDist / dist)));
            camCtrl.pinchDist = dist;
          }
        }
      }, { passive: true });

      // Lighting
      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
      const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
      dirLight.position.set(10, 18, 12);
      scene.add(dirLight);

      const envGroup = new THREE.Group();
      const dynamicGroup = new THREE.Group();
      scene.add(envGroup);
      scene.add(dynamicGroup);

      const pinnedLabels = [];
      const projVec = new THREE.Vector3();

      function getColors() {
        if (state.dark) {
          return {
            bg: 0x0b1120,
            gridMajor: 0x334155,
            gridMinor: 0x1e293b,
            planeFill: 0x111c33,
            re: 0x60a5fa,
            im: 0xfb923c,
            polar: 0x2dd4bf,
            conj: 0xc084fc,
            gold: 0xfacc15,
            rose: 0xfb7185,
            neutral: 0x94a3b8
          };
        }
        return {
          bg: 0xf8fafc,
          gridMajor: 0x94a3b8,
          gridMinor: 0xe2e8f0,
          planeFill: 0xffffff,
          re: 0x1e3a8a,
          im: 0xea580c,
          polar: 0x0d9488,
          conj: 0x7c3aed,
          gold: 0xd97706,
          rose: 0xe11d48,
          neutral: 0x64748b
        };
      }

      function cToVec3(a, b, h) {
        return new THREE.Vector3(a, h || 0, -b);
      }

      function renderTex(el, tex, fallbackHtml) {
        if (!el) return;
        try {
          if (window.katex && typeof window.katex.render === 'function') {
            window.katex.render(tex, el, { throwOnError: false, displayMode: false });
          } else {
            el.innerHTML = fallbackHtml || tex;
          }
        } catch (_) {
          el.innerHTML = fallbackHtml || tex;
        }
      }

      function clearLabels() {
        pinnedLabels.length = 0;
        labelLayer.innerHTML = '';
      }

      function addPinnedLabel(tex, fallbackHtml, pos, extraClass) {
        if (!state.showLabels) return;
        const div = document.createElement('div');
        div.className = 'label-3d' + (extraClass ? ' ' + extraClass : '');
        renderTex(div, tex, fallbackHtml);
        labelLayer.appendChild(div);
        pinnedLabels.push({ el: div, pos: pos.clone() });
      }

      function updateProjectedLabels() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        for (let i = 0; i < pinnedLabels.length; i++) {
          const item = pinnedLabels[i];
          projVec.copy(item.pos).project(camera);
          if (projVec.z > 1 || projVec.z < -1) {
            item.el.style.display = 'none';
          } else {
            const x = (projVec.x * 0.5 + 0.5) * w;
            const y = (-projVec.y * 0.5 + 0.5) * h;
            item.el.style.display = 'block';
            item.el.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px) translate(-50%, -50%)';
          }
        }
      }

      function clearGroup(group) {
        while (group.children.length > 0) {
          const child = group.children[0];
          if (child.children && child.children.length > 0) clearGroup(child);
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(function (m) { m.dispose(); });
            else child.material.dispose();
          }
          group.remove(child);
        }
      }

      function addArrow(group, from, to, color, radius) {
        const dir = new THREE.Vector3().subVectors(to, from);
        const len = dir.length();
        if (len < 0.001) return;
        const r = radius || 0.06;
        const headLen = Math.min(0.42, len * 0.35);
        const shaftLen = Math.max(0.001, len - headLen);

        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.35, metalness: 0.1 });

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, shaftLen, 16), mat);
        shaft.position.y = shaftLen / 2;
        g.add(shaft);

        const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 2.5, headLen, 18), mat);
        cone.position.y = shaftLen + headLen / 2;
        g.add(cone);

        g.position.copy(from);
        g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        group.add(g);
      }

      function addDot(group, pos, color, radius) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(radius || 0.2, 24, 24),
          new THREE.MeshStandardMaterial({ color: color, roughness: 0.25, emissive: color, emissiveIntensity: 0.16 })
        );
        mesh.position.copy(pos);
        group.add(mesh);
        return mesh;
      }

      function addDashed(group, p1, p2, color) {
        const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
        const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: color, dashSize: 0.22, gapSize: 0.14 }));
        line.computeLineDistances();
        group.add(line);
      }

      function addSolidLine(group, points, color, opacity) {
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color, transparent: opacity < 1, opacity: opacity })));
      }

      function addCircle(group, radius, y, color, opacity, dashed) {
        const pts = [];
        for (let i = 0; i <= 96; i++) {
          const ang = (i / 96) * Math.PI * 2;
          pts.push(cToVec3(radius * Math.cos(ang), radius * Math.sin(ang), y));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        if (dashed) {
          const l = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: color, dashSize: 0.25, gapSize: 0.15, transparent: true, opacity: opacity }));
          l.computeLineDistances();
          group.add(l);
        } else {
          group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity })));
        }
      }

      function addSectorWedge(group, radius, startAngle, endAngle, y, color, opacity) {
        const span = endAngle - startAngle;
        if (Math.abs(span) < 0.01) return;
        const steps = Math.max(16, Math.ceil(Math.abs(span) * 28));
        const pts = [cToVec3(0, 0, y)];
        for (let i = 0; i <= steps; i++) {
          const ang = startAngle + (span * i) / steps;
          pts.push(cToVec3(radius * Math.cos(ang), radius * Math.sin(ang), y));
        }
        const verts = [];
        for (let i = 1; i < pts.length - 1; i++) {
          verts.push(
            pts[0].x, pts[0].y, pts[0].z,
            pts[i].x, pts[i].y, pts[i].z,
            pts[i + 1].x, pts[i + 1].y, pts[i + 1].z
          );
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        group.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: opacity,
          side: THREE.DoubleSide
        })));

        // Outer arc border
        addSolidLine(group, pts.slice(1), color, 0.95);
      }

      function fmtNum(val) {
        const r = Math.round(val * 100) / 100;
        if (Math.abs(r) < 1e-9) return '0';
        return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/\.?0+$/, '');
      }

      function fmtComplex(a, b) {
        const ar = Math.round(a * 100) / 100;
        const br = Math.round(b * 100) / 100;
        if (Math.abs(ar) < 1e-9 && Math.abs(br) < 1e-9) return '0';
        if (Math.abs(br) < 1e-9) return fmtNum(ar);
        const absB = Math.abs(br);
        const bStr = Math.abs(absB - 1) < 1e-9 ? 'i' : fmtNum(absB) + 'i';
        if (Math.abs(ar) < 1e-9) return br < 0 ? '-' + bStr : bStr;
        return fmtNum(ar) + (br < 0 ? ' - ' : ' + ') + bStr;
      }

      // ---------- Environment ----------
      function buildEnvironment() {
        clearGroup(envGroup);
        const C = getColors();
        scene.background = new THREE.Color(C.bg);

        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(12, 12),
          new THREE.MeshStandardMaterial({ color: C.planeFill, transparent: true, opacity: state.dark ? 0.55 : 0.85, roughness: 0.9, side: THREE.DoubleSide })
        );
        plane.rotation.x = -Math.PI / 2;
        plane.position.y = -0.02;
        envGroup.add(plane);

        const grid = new THREE.GridHelper(12, 12, C.gridMajor, C.gridMinor);
        grid.position.y = -0.01;
        envGroup.add(grid);

        addArrow(envGroup, cToVec3(-6, 0, 0), cToVec3(6.3, 0, 0), C.re, 0.04);
        addArrow(envGroup, cToVec3(0, -6, 0), cToVec3(0, 6.3, 0), C.im, 0.04);

        addPinnedLabel('\\operatorname{Re}\\;(\\text{แกนจริง})', 'แกนจริง (Re)', cToVec3(6.8, 0, 0.2), 'label-axis label-re');
        addPinnedLabel('\\operatorname{Im}\\;(\\text{แกนจินตภาพ})', 'แกนจินตภาพ (Im)', cToVec3(0, 6.8, 0.2), 'label-axis label-im');

        // Show vertical height pole only in 3D staircase modes (ipowers / demoivre)
        if (state.mode === 'ipowers' || state.mode === 'demoivre') {
          addArrow(envGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 5.8, 0), C.neutral, 0.025);
          addPinnedLabel('\\text{ชั้นที่ } n', 'ชั้นที่ n', new THREE.Vector3(0, 6.2, 0), 'label-axis');
        }
      }

      // ---------- MODE 1: Guided 3-Step Complex Plane ----------
      function renderPlaneMode() {
        const C = getColors();
        const a = state.a;
        const b = state.b;
        const step = state.planeStep;
        const r = Math.hypot(a, b);
        let thetaRad = Math.atan2(b, a);
        if (thetaRad < 0) thetaRad += Math.PI * 2;
        const thetaDeg = Math.round((thetaRad * 180) / Math.PI);

        const zStr = fmtComplex(a, b);
        const zPos = cToVec3(a, b, 0.05);
        const origin = cToVec3(0, 0, 0.05);

        // Pin marker at z with glowing drag ring & generous touch hit area
        addDot(dynamicGroup, zPos, C.polar, 0.25);
        const haloRing = new THREE.Mesh(
          new THREE.RingGeometry(0.32, 0.44, 32),
          new THREE.MeshBasicMaterial({ color: C.polar, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
        );
        haloRing.rotation.x = -Math.PI / 2;
        haloRing.position.copy(cToVec3(a, b, 0.03));
        dynamicGroup.add(haloRing);

        const hitMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.62, 16, 16),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.copy(zPos);
        dynamicGroup.add(hitMesh);
        draggableZHitMesh = hitMesh;

        addPinnedLabel('z = ' + zStr, 'z = ' + zStr, cToVec3(a, b, 0.76), 'label-polar');

        if (step === 1) {
          // Step 1: Just walking along Re then Im like a map!
          const corner = cToVec3(a, 0, 0.05);
          if (Math.abs(a) > 0.01) {
            addArrow(dynamicGroup, origin, corner, C.re, 0.075);
            const dirRe = a > 0 ? 'เดินขวา ' + a : 'เดินซ้าย ' + Math.abs(a);
            addPinnedLabel('\\text{' + dirRe + '}', dirRe, cToVec3(a / 2, b >= 0 ? -0.55 : 0.55, 0.2), 'label-re');
          }
          if (Math.abs(b) > 0.01) {
            addArrow(dynamicGroup, corner, zPos, C.im, 0.075);
            const dirIm = b > 0 ? 'เดินขึ้น ' + b : 'เดินลง ' + Math.abs(b);
            addPinnedLabel('\\text{' + dirIm + '}', dirIm, cToVec3(a + (a >= 0 ? 0.95 : -0.95), b / 2, 0.2), 'label-im');
          }

          document.getElementById('hud-badge').textContent = 'ขั้นที่ 1 · ปักหมุดบนแผนที่';
          document.getElementById('hud-plain').textContent = 'มอง z = a + bi เหมือนพิกัด (a, b): ตัวหน้าเดินซ้าย–ขวา ตัวหลังเดินขึ้น–ลง';
          renderTex(document.getElementById('hud-eq-1'), 'z = ' + zStr + ' \\;\\Longleftrightarrow\\; \\text{จุด } (' + a + ',\\,' + b + ')', 'z = ' + zStr + '  ↔  จุด (' + a + ', ' + b + ')');
          renderTex(document.getElementById('hud-eq-2'), '\\operatorname{Re}(z) = ' + a + ' \\quad , \\quad \\operatorname{Im}(z) = ' + b, 'ส่วนจริง a = ' + a + ' ,  ส่วนจินตภาพ b = ' + b);
          document.getElementById('hud-tip').textContent = '💡 ลากจุดสีเขียว z บนกระดานด้วยนิ้วหรือเมาส์ได้โดยตรง (แม้ตอนล็อกมุมกล้องก็ลากได้)';
        } else if (step === 2) {
          // Step 2: Distance |z| (Pythagoras) + Angle theta
          addArrow(dynamicGroup, origin, zPos, C.polar, 0.075);
          if (r > 0.01) {
            addCircle(dynamicGroup, r, 0.02, C.polar, 0.32, true);
            const corner = cToVec3(a, 0, 0.03);
            addSolidLine(dynamicGroup, [origin, corner], C.re, 0.85);
            addSolidLine(dynamicGroup, [corner, zPos], C.im, 0.85);

            // Right triangle fill
            const triGeo = new THREE.BufferGeometry();
            triGeo.setAttribute('position', new THREE.Float32BufferAttribute([
              origin.x, 0.02, origin.z,
              corner.x, 0.02, corner.z,
              zPos.x, 0.02, zPos.z
            ], 3));
            dynamicGroup.add(new THREE.Mesh(triGeo, new THREE.MeshBasicMaterial({ color: C.polar, transparent: true, opacity: 0.14, side: THREE.DoubleSide })));

            const arcR = Math.min(1.25, r * 0.45);
            addSectorWedge(dynamicGroup, arcR, 0, thetaRad, 0.04, C.gold, 0.28);
            const midAng = thetaRad / 2;
            addPinnedLabel('\\theta = ' + thetaDeg + '^\\circ', 'มุม θ = ' + thetaDeg + '°', cToVec3((arcR + 0.6) * Math.cos(midAng), (arcR + 0.6) * Math.sin(midAng), 0.25), '');
            addPinnedLabel('r = ' + fmtNum(r), 'ยาว r = ' + fmtNum(r), cToVec3(a * 0.48, b * 0.48, 0.52), 'label-polar');
          }

          document.getElementById('hud-badge').textContent = 'ขั้นที่ 2 · ระยะห่าง (r) และมุม (θ)';
          document.getElementById('hud-plain').textContent = 'ค่าสัมบูรณ์ |z| คือความยาวเส้นตรงจากจุด (0,0) ใช้พีทาโกรัสหาได้ทันที';
          renderTex(document.getElementById('hud-eq-1'), 'r = |z| = \\sqrt{(' + a + ')^2 + (' + b + ')^2} = ' + fmtNum(r), 'r = |z| = √(' + a + '² + ' + b + '²) = ' + fmtNum(r));
          renderTex(document.getElementById('hud-eq-2'), 'z = ' + fmtNum(r) + '(\\cos ' + thetaDeg + '^\\circ + i\\sin ' + thetaDeg + '^\\circ)', 'รูปเชิงขั้ว: ' + fmtNum(r) + '(cos ' + thetaDeg + '° + i sin ' + thetaDeg + '°)');
          document.getElementById('hud-tip').textContent = '💡 มุม θ วัดทวนเข็มนาฬิกาจากแกนจริงฝั่งบวก (ขวา) เสมอ';
        } else {
          // Step 3: Conjugate Mirror Plane on Real Axis!
          addArrow(dynamicGroup, origin, zPos, C.polar, 0.07);

          // Translucent vertical glass mirror along the Real Axis!
          const mirrorGeo = new THREE.PlaneGeometry(11.6, 2.2);
          const mirrorMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.2,
            roughness: 0.1,
            metalness: 0.2,
            side: THREE.DoubleSide
          });
          const mirror = new THREE.Mesh(mirrorGeo, mirrorMat);
          mirror.position.set(0, 1.1, 0);
          dynamicGroup.add(mirror);
          addPinnedLabel('\\text{กระจกเงา (แกนจริง)}', 'กระจกเงา (แกนจริง)', new THREE.Vector3(-4.2, 1.75, 0), 'label-re');

          const conjPos = cToVec3(a, -b, 0.05);
          const conjStr = fmtComplex(a, -b);
          addArrow(dynamicGroup, origin, conjPos, C.conj, 0.07);
          addDot(dynamicGroup, conjPos, C.conj, 0.22);
          addDashed(dynamicGroup, zPos, conjPos, C.conj);
          addPinnedLabel('\\bar{z} = ' + conjStr, '<span class="overline-z">z</span> = ' + conjStr, cToVec3(a, -b, 0.72), '');

          document.getElementById('hud-badge').textContent = 'ขั้นที่ 3 · สังยุค = ภาพสะท้อนกระจก';
          document.getElementById('hud-plain').textContent = 'สังยุคคือการส่องกระจกข้ามแกนจริง: ค่าหน้า (a) เท่าเดิม แค่กลับเครื่องหมายหน้า i';
          renderTex(document.getElementById('hud-eq-1'), 'z = ' + zStr + ' \\quad \\longrightarrow \\quad \\bar{z} = ' + conjStr, 'z = ' + zStr + '  →  <span class="overline-z">z</span> = ' + conjStr);
          renderTex(document.getElementById('hud-eq-2'), '|\\bar{z}| = |z| = ' + fmtNum(r), 'ความยาวเท่าเดิม: |<span class="overline-z">z</span>| = |z| = ' + fmtNum(r));
          document.getElementById('hud-tip').textContent = '💡 สังเกตเส้นประสีม่วง: จุด z และสังยุคอยู่ห่างจากกระจกแกนจริงเท่ากันพอดี';
        }
      }

      // ---------- MODE 2: Multiply by i = Rotate 90 degrees ----------
      function renderIPowersMode() {
        const C = getColors();
        const curN = state.ipDisplayN;
        const intN = Math.floor(curN + 1e-6);
        const radius = 2.8;
        const stepH = 0.42;

        addCircle(dynamicGroup, radius, 0.02, C.neutral, 0.75, false);

        const cycleColors = [C.polar, C.im, C.re, C.rose];
        const cycleLabels = ['1', 'i', '-1', '-i'];

        // 4 Clear Compass Stations on the floor
        for (let r = 0; r < 4; r++) {
          const ang = (r * Math.PI) / 2;
          const p = cToVec3(radius * Math.cos(ang), radius * Math.sin(ang), 0.03);
          addDot(dynamicGroup, p, cycleColors[r], 0.16);
          addPinnedLabel(cycleLabels[r], cycleLabels[r], cToVec3((radius + 0.75) * Math.cos(ang), (radius + 0.75) * Math.sin(ang), 0.2), '');
        }

        // 3D Staircase Spiral up to curN
        const pts = [];
        const samples = Math.max(16, Math.ceil(curN * 24));
        for (let i = 0; i <= samples; i++) {
          const k = (curN * i) / samples;
          const ang = (k * Math.PI) / 2;
          pts.push(cToVec3(radius * Math.cos(ang), radius * Math.sin(ang), 0.12 + k * stepH));
        }

        if (pts.length >= 2) {
          const curve = new THREE.CatmullRomCurve3(pts);
          dynamicGroup.add(new THREE.Mesh(
            new THREE.TubeGeometry(curve, Math.max(20, samples), 0.06, 10, false),
            new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.3 })
          ));
        }

        for (let k = 0; k <= intN; k++) {
          const rem = k % 4;
          const ang = (k * Math.PI) / 2;
          const h = 0.12 + k * stepH;
          const pos = cToVec3(radius * Math.cos(ang), radius * Math.sin(ang), h);
          const isTop = k === intN;
          addDot(dynamicGroup, pos, cycleColors[rem], isTop ? 0.24 : 0.13);

          if (isTop) {
            addArrow(dynamicGroup, new THREE.Vector3(0, h, 0), pos, cycleColors[rem], 0.06);
            addDashed(dynamicGroup, pos, cToVec3(radius * Math.cos(ang), radius * Math.sin(ang), 0.03), cycleColors[rem]);
            addPinnedLabel('i^{' + k + '} = ' + cycleLabels[rem], 'i^' + k + ' = ' + cycleLabels[rem], cToVec3(radius * Math.cos(ang), radius * Math.sin(ang), h + 0.55), '');
          }
        }

        const q = Math.floor(state.ipN / 4);
        const rem = state.ipN % 4;
        document.getElementById('hud-badge').textContent = 'บทที่ 2 · คูณ i หนึ่งครั้ง = หมุน 90°';
        document.getElementById('hud-plain').textContent = 'ทุกครั้งที่กดคูณด้วย i ลูกศรจะหมุนทวนเข็ม 90° ครบ 4 ครั้งจะกลับมาที่เลข 1 เดิม';
        renderTex(document.getElementById('hud-eq-1'), 'i^{' + state.ipN + '} = i^{4(' + q + ') + ' + rem + '} = ' + cycleLabels[rem], 'i^' + state.ipN + ' (หาร 4 เหลือเศษ ' + rem + ') = ' + cycleLabels[rem]);
        renderTex(document.getElementById('hud-eq-2'), '\\text{มุมสะสม} = ' + state.ipN + ' \\times 90^\\circ = ' + (state.ipN * 90) + '^\\circ', 'หมุนไปแล้ว ' + state.ipN + ' × 90° = ' + (state.ipN * 90) + '°');
        document.getElementById('hud-tip').textContent = '💡 ลองกด "มุมบน (2D)" จะเห็นว่าจุดทุกชั้นซ้อนทับกันอยู่แค่ 4 ตำแหน่งเดิมเสมอ!';
      }

      // ---------- MODE 3: De Moivre (Stretch + Rotate) ----------
      function renderDeMoivreMode() {
        const C = getColors();
        const r = state.dmR;
        const thetaDeg = state.dmTheta;
        const thetaRad = (thetaDeg * Math.PI) / 180;
        const curN = state.dmDisplayN;
        const intN = Math.floor(curN + 1e-6);
        const stepH = 0.72;

        addCircle(dynamicGroup, 1, 0.02, C.neutral, 0.45, true);

        const curvePts = [];
        const shadowPts = [];
        const samples = Math.max(20, Math.ceil(curN * 32));
        for (let i = 0; i <= samples; i++) {
          const k = (curN * i) / samples;
          const rk = Math.pow(r, k);
          const ang = k * thetaRad;
          curvePts.push(cToVec3(rk * Math.cos(ang), rk * Math.sin(ang), k * stepH));
          shadowPts.push(cToVec3(rk * Math.cos(ang), rk * Math.sin(ang), 0.02));
        }

        if (curvePts.length >= 2) {
          const curve = new THREE.CatmullRomCurve3(curvePts);
          dynamicGroup.add(new THREE.Mesh(
            new THREE.TubeGeometry(curve, Math.max(20, samples), 0.055, 10, false),
            new THREE.MeshStandardMaterial({ color: C.polar, roughness: 0.3 })
          ));
          addSolidLine(dynamicGroup, shadowPts, C.im, 0.55);
        }

        for (let k = 0; k <= intN; k++) {
          const rk = Math.pow(r, k);
          const ang = k * thetaRad;
          const px = rk * Math.cos(ang);
          const py = rk * Math.sin(ang);
          const h = k * stepH;
          const pos = cToVec3(px, py, h);
          const isTop = k === intN;
          const col = k === 0 ? C.re : (isTop ? C.im : C.polar);

          addDot(dynamicGroup, pos, col, isTop ? 0.22 : 0.13);
          addArrow(dynamicGroup, new THREE.Vector3(0, h, 0), pos, col, isTop ? 0.055 : 0.03);

          if (k === 1 || isTop) {
            addPinnedLabel('z^{' + k + '}', 'z^' + k, cToVec3(px, py, h + 0.48), isTop ? 'label-im' : 'label-polar');
          }
        }

        const finalR = Math.pow(r, state.dmN);
        const finalDeg = state.dmN * thetaDeg;
        document.getElementById('hud-badge').textContent = 'บทที่ 3 · ยกกำลัง = ยืดขนาด + หมุนมุม';
        document.getElementById('hud-plain').textContent = 'จำง่ายๆ 2 อย่าง: ความยาวจับยกกำลัง (rⁿ) แต่มุมจับมาคูณ (nθ)';
        renderTex(document.getElementById('hud-eq-1'), 'z^n = r^n(\\cos n\\theta + i\\sin n\\theta)', 'zⁿ = rⁿ(cos nθ + i sin nθ)');
        renderTex(document.getElementById('hud-eq-2'), 'z^{' + state.dmN + '} = ' + fmtNum(finalR) + '(\\cos ' + finalDeg + '^\\circ + i\\sin ' + finalDeg + '^\\circ)', 'z^' + state.dmN + ' : ยาว ' + fmtNum(finalR) + ' , มุม ' + finalDeg + '°');
        document.getElementById('hud-tip').textContent = r > 1
          ? '💡 เพราะ r > 1 เกลียวจึงค่อยๆ ขยายบานออก ลองปรับ r ให้น้อยกว่า 1 ดูเกลียวหดเข้า!'
          : (r < 1 ? '💡 เพราะ r < 1 ยิ่งยกกำลังสูง เกลียวยิ่งหดเข้าหาจุดศูนย์กลาง' : '💡 เพราะ r = 1 ขนาดไม่เปลี่ยน เกลียวจึงหมุนเป็นทรงกระบอกเท่าเดิม');
      }

      // ---------- MODE 4: n-th Roots (Cake / Pizza Slicing!) ----------
      function renderRootsMode() {
        const C = getColors();
        const r = state.rtR;
        const thetaDeg = state.rtTheta;
        const n = state.rtN;

        const rootR = Math.pow(r, 1 / n);
        const baseDeg = thetaDeg / n;
        const stepDeg = 360 / n;
        const visualR = Math.max(2.2, Math.min(rootR * 1.35, 4.4));

        // Cake base circle
        addCircle(dynamicGroup, visualR, 0.04, C.polar, 0.9, false);

        // Alternating translucent pie slices so students literally see 360° / n!
        const slicePalette = [0x0d9488, 0x3b82f6, 0xf59e0b, 0xec4899, 0x8b5cf6, 0x10b981, 0xf97316, 0x06b6d4];
        const polyPts = [];

        for (let k = 0; k < n; k++) {
          const deg1 = baseDeg + k * stepDeg;
          const deg2 = baseDeg + (k + 1) * stepDeg;
          const rad1 = (deg1 * Math.PI) / 180;
          const rad2 = (deg2 * Math.PI) / 180;

          addSectorWedge(dynamicGroup, visualR, rad1, rad2, 0.03, slicePalette[k % slicePalette.length], state.dark ? 0.26 : 0.2);

          const px = visualR * Math.cos(rad1);
          const py = visualR * Math.sin(rad1);
          const p = cToVec3(px, py, 0.06);
          polyPts.push(p);

          const col = k === 0 ? C.re : C.polar;
          addArrow(dynamicGroup, cToVec3(0, 0, 0.06), p, col, 0.06);
          addDot(dynamicGroup, p, col, 0.2);

          // 3D candle / pin on each cake vertex
          const pin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 1.0, 12),
            new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.65 })
          );
          pin.position.copy(cToVec3(px, py, 0.56));
          dynamicGroup.add(pin);
          addDot(dynamicGroup, cToVec3(px, py, 1.08), C.gold, 0.13);

          const cleanDeg = Math.round(deg1 * 10) / 10;
          addPinnedLabel('z_' + k + '\\,(' + cleanDeg + '^\\circ)', 'z' + k + ' (' + cleanDeg + '°)', cToVec3(px * 1.18, py * 1.18, 1.45), k === 0 ? 'label-re' : 'label-polar');
        }

        // Connect vertices into regular n-gon
        if (polyPts.length >= 2) {
          addSolidLine(dynamicGroup, polyPts.concat([polyPts[0]]), C.re, 0.95);
        }

        document.getElementById('hud-badge').textContent = 'บทที่ 4 · แบ่งเค้กวงกลมเป็น ' + n + ' ชิ้นเท่ากัน';
        document.getElementById('hud-plain').textContent = 'หารากที่ ' + n + ' คือการแบ่งวงกลม 360° ออกเป็น ' + n + ' ชิ้นเท่าๆ กัน ชิ้นละ ' + fmtNum(stepDeg) + '°';
        renderTex(document.getElementById('hud-eq-1'), '|z_k| = \\sqrt[' + n + ']{' + r + '} = ' + fmtNum(rootR) + ' \\quad , \\quad \\text{รากแรก } z_0 \\text{ อยู่ที่ } ' + fmtNum(baseDeg) + '^\\circ', 'รัศมี = ' + fmtNum(rootR) + ' ,  รากแรกอยู่ที่มุม ' + fmtNum(baseDeg) + '°');
        renderTex(document.getElementById('hud-eq-2'), '\\text{บวกมุมเพิ่มทีละ } \\frac{360^\\circ}{' + n + '} = ' + fmtNum(stepDeg) + '^\\circ \\text{ จนครบ } ' + n + ' \\text{ คำตอบ}', 'บวกมุมเพิ่มทีละ 360° ÷ ' + n + ' = ' + fmtNum(stepDeg) + '°');
        document.getElementById('hud-tip').textContent = '💡 เชื่อมจุดปลายรากทุกตัวจะได้รูป ' + n + ' เหลี่ยมด้านเท่ามุมเท่าเสมอ!';
      }

      // ---------- Master Rebuild ----------
      function rebuildScene() {
        draggableZHitMesh = null;
        clearLabels();
        buildEnvironment();
        clearGroup(dynamicGroup);
        if (state.mode === 'plane') renderPlaneMode();
        else if (state.mode === 'ipowers') renderIPowersMode();
        else if (state.mode === 'demoivre') renderDeMoivreMode();
        else if (state.mode === 'roots') renderRootsMode();
        updateProjectedLabels();
      }

      function setCameraPreset(preset) {
        state.activeCamPreset = preset;
        document.querySelectorAll('.cam-btn').forEach(function (b) { b.classList.remove('active'); });
        const btn = document.getElementById('cam-' + preset);
        if (btn) btn.classList.add('active');

        if (preset === '3d') {
          const yT = (state.mode === 'ipowers' || state.mode === 'demoivre') ? 1.6 : 0.4;
          camCtrl.setFromPosition(new THREE.Vector3(6.8, 10.6, 13.8), new THREE.Vector3(0, yT, 0));
        } else if (preset === 'top') {
          camCtrl.setFromPosition(new THREE.Vector3(0, 16.0, 0.25), new THREE.Vector3(0, 0, 0));
        } else if (preset === 'side') {
          const yT = (state.mode === 'ipowers' || state.mode === 'demoivre') ? 2.0 : 1.0;
          camCtrl.setFromPosition(new THREE.Vector3(0, yT, 14.0), new THREE.Vector3(0, yT, 0));
        }
      }

      function switchMode(mode) {
        state.mode = mode;
        state.ipPlaying = false;
        state.dmPlaying = false;
        updatePlayButtons();

        document.querySelectorAll('.tab-btn').forEach(function (btn) {
          btn.classList.toggle('active', btn.dataset.mode === mode);
        });
        ['plane', 'ipowers', 'demoivre', 'roots'].forEach(function (m) {
          document.getElementById('panel-' + m).classList.toggle('hidden', m !== mode);
        });

        rebuildScene();
        if (state.activeCamPreset === '3d') setCameraPreset('3d');
      }

      function updatePlayButtons() {
        document.getElementById('btn-ip-play').textContent = state.ipPlaying ? '⏸ หยุดชั่วคราว' : '▶ เล่นหมุนต่อเนื่อง 0 → 8';
        document.getElementById('btn-dm-play').textContent = state.dmPlaying ? '⏸ หยุดชั่วคราว' : '▶ เล่นเกลียวทีละชั้น (z¹ → zⁿ)';
      }

      function syncPlaneInputs() {
        document.getElementById('slider-a').value = state.a;
        document.getElementById('slider-b').value = state.b;
        document.getElementById('val-a').textContent = state.a;
        document.getElementById('val-b').textContent = state.b;
        rebuildScene();
      }

      function syncIPInputs() {
        document.getElementById('slider-ip-n').value = state.ipN;
        document.getElementById('val-ip-badge').textContent = 'i^' + state.ipN;
        state.ipDisplayN = state.ipN;
        rebuildScene();
      }

      function syncDMInputs() {
        document.getElementById('slider-dm-n').value = state.dmN;
        document.getElementById('val-dm-n').textContent = 'n = ' + state.dmN;
        state.dmDisplayN = state.dmN;
        rebuildScene();
      }

      // ---------- UI Listeners ----------
      document.querySelectorAll('.tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () { switchMode(btn.dataset.mode); });
      });

      document.getElementById('btn-theme').addEventListener('click', function () {
        state.dark = !state.dark;
        document.body.classList.toggle('dark', state.dark);
        this.textContent = state.dark ? '☀️ โหมดสว่าง' : '🌙 โหมดมืด';
        rebuildScene();
      });

      document.getElementById('btn-labels').addEventListener('click', function () {
        state.showLabels = !state.showLabels;
        this.textContent = state.showLabels ? '🏷️ ป้าย: เปิด' : '🏷️ ป้าย: ปิด';
        rebuildScene();
      });

      document.getElementById('btn-toggle-panel').addEventListener('click', function () {
        state.panelOpen = !state.panelOpen;
        document.getElementById('control-drawer').classList.toggle('hidden', !state.panelOpen);
        this.textContent = state.panelOpen ? '🎛️ ซ่อนแผง' : '🎛️ แผงควบคุม';
      });

      document.getElementById('btn-toggle-hud').addEventListener('click', function () {
        state.hudOpen = !state.hudOpen;
        document.getElementById('hud-body').classList.toggle('hidden', !state.hudOpen);
        this.textContent = state.hudOpen ? 'ย่อ' : 'ขยาย';
      });

      document.getElementById('cam-3d').addEventListener('click', function () { setCameraPreset('3d'); });
      document.getElementById('cam-top').addEventListener('click', function () { setCameraPreset('top'); });
      document.getElementById('cam-side').addEventListener('click', function () { setCameraPreset('side'); });
      document.getElementById('cam-reset').addEventListener('click', function () { setCameraPreset('3d'); });
      document.getElementById('cam-lock').addEventListener('click', function () {
        state.cameraLocked = !state.cameraLocked;
        this.textContent = state.cameraLocked ? '🔒 ล็อกมุม' : '🔓 อิสระ';
      });

      // Mode 1 listeners
      document.querySelectorAll('.step-pill').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.planeStep = parseInt(btn.dataset.step, 10);
          document.querySelectorAll('.step-pill').forEach(function (b) { b.classList.toggle('active', b === btn); });
          rebuildScene();
        });
      });

      document.getElementById('slider-a').addEventListener('input', function () { state.a = parseFloat(this.value); syncPlaneInputs(); });
      document.getElementById('slider-b').addEventListener('input', function () { state.b = parseFloat(this.value); syncPlaneInputs(); });
      document.getElementById('btn-a-minus').addEventListener('click', function () { state.a = Math.max(-5, state.a - 1); syncPlaneInputs(); });
      document.getElementById('btn-a-plus').addEventListener('click', function () { state.a = Math.min(5, state.a + 1); syncPlaneInputs(); });
      document.getElementById('btn-b-minus').addEventListener('click', function () { state.b = Math.max(-5, state.b - 1); syncPlaneInputs(); });
      document.getElementById('btn-b-plus').addEventListener('click', function () { state.b = Math.min(5, state.b + 1); syncPlaneInputs(); });

      document.querySelectorAll('.preset-plane').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.a = parseInt(btn.dataset.a, 10);
          state.b = parseInt(btn.dataset.b, 10);
          syncPlaneInputs();
        });
      });

      // Mode 2 listeners
      document.getElementById('btn-ip-prev').addEventListener('click', function () {
        state.ipPlaying = false; updatePlayButtons();
        state.ipN = Math.max(0, state.ipN - 1);
        syncIPInputs();
      });
      document.getElementById('btn-ip-next').addEventListener('click', function () {
        state.ipPlaying = false; updatePlayButtons();
        state.ipN = Math.min(12, state.ipN + 1);
        syncIPInputs();
      });
      document.getElementById('slider-ip-n').addEventListener('input', function () {
        state.ipPlaying = false; updatePlayButtons();
        state.ipN = parseInt(this.value, 10);
        syncIPInputs();
      });
      document.getElementById('btn-ip-play').addEventListener('click', function () {
        if (!state.ipPlaying) {
          state.ipDisplayN = 0;
          state.ipN = 8;
        }
        state.ipPlaying = !state.ipPlaying;
        updatePlayButtons();
      });

      // Mode 3 listeners
      document.getElementById('btn-dm-minus').addEventListener('click', function () {
        state.dmPlaying = false; updatePlayButtons();
        state.dmN = Math.max(1, state.dmN - 1);
        syncDMInputs();
      });
      document.getElementById('btn-dm-plus').addEventListener('click', function () {
        state.dmPlaying = false; updatePlayButtons();
        state.dmN = Math.min(8, state.dmN + 1);
        syncDMInputs();
      });
      document.getElementById('slider-dm-n').addEventListener('input', function () {
        state.dmPlaying = false; updatePlayButtons();
        state.dmN = parseInt(this.value, 10);
        syncDMInputs();
      });
      document.getElementById('slider-dm-r').addEventListener('input', function () {
        state.dmR = parseFloat(this.value);
        document.getElementById('val-dm-r').textContent = state.dmR.toFixed(2);
        rebuildScene();
      });
      document.getElementById('slider-dm-theta').addEventListener('input', function () {
        state.dmTheta = parseInt(this.value, 10);
        document.getElementById('val-dm-theta').textContent = state.dmTheta + '°';
        rebuildScene();
      });
      document.getElementById('btn-dm-play').addEventListener('click', function () {
        if (!state.dmPlaying) state.dmDisplayN = 0;
        state.dmPlaying = !state.dmPlaying;
        updatePlayButtons();
      });

      // Mode 4 listeners
      document.getElementById('slider-rt-n').addEventListener('input', function () {
        state.rtN = parseInt(this.value, 10);
        document.getElementById('val-rt-n').textContent = state.rtN + ' ส่วน';
        rebuildScene();
      });
      document.getElementById('slider-rt-r').addEventListener('input', function () {
        state.rtR = parseInt(this.value, 10);
        document.getElementById('val-rt-r').textContent = state.rtR;
        rebuildScene();
      });
      document.getElementById('slider-rt-theta').addEventListener('input', function () {
        state.rtTheta = parseInt(this.value, 10);
        document.getElementById('val-rt-theta').textContent = state.rtTheta + '°';
        rebuildScene();
      });
      document.querySelectorAll('.preset-root').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.rtR = parseInt(btn.dataset.r, 10);
          state.rtTheta = parseInt(btn.dataset.theta, 10);
          state.rtN = parseInt(btn.dataset.n, 10);
          document.getElementById('slider-rt-r').value = state.rtR;
          document.getElementById('slider-rt-theta').value = state.rtTheta;
          document.getElementById('slider-rt-n').value = state.rtN;
          document.getElementById('val-rt-r').textContent = state.rtR;
          document.getElementById('val-rt-theta').textContent = state.rtTheta + '°';
          document.getElementById('val-rt-n').textContent = state.rtN + ' ส่วน';
          rebuildScene();
        });
      });

      window.addEventListener('resize', function () {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.zoom = Math.min(1, camera.aspect / 1.02);
      camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        updateProjectedLabels();
      });

      // ---------- Animation Loop ----------
      let lastTime = performance.now();
      function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (state.ipPlaying && state.mode === 'ipowers') {
          state.ipDisplayN = Math.min(8, state.ipDisplayN + dt * 1.8);
          state.ipN = Math.floor(state.ipDisplayN + 0.01);
          document.getElementById('slider-ip-n').value = state.ipN;
          document.getElementById('val-ip-badge').textContent = 'i^' + state.ipN;
          rebuildScene();
          if (state.ipDisplayN >= 8) {
            state.ipPlaying = false;
            updatePlayButtons();
          }
        }

        if (state.dmPlaying && state.mode === 'demoivre') {
          state.dmDisplayN = Math.min(state.dmN, state.dmDisplayN + dt * 1.4);
          rebuildScene();
          if (state.dmDisplayN >= state.dmN) {
            state.dmPlaying = false;
            updatePlayButtons();
          }
        }

        camCtrl.update();
        renderer.render(scene, camera);
        updateProjectedLabels();
      }

      rebuildScene();
      requestAnimationFrame(animate);
    })();
window.KruSceneReady = true;
