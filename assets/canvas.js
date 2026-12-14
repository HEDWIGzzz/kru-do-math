// Keep the original Three.js scene, camera, math and picking on devices without WebGL.
// Canvas draws only the primitives used in this lesson, without lighting or a depth buffer.
function createStudioRenderer() {
  const canvas = document.createElement('canvas');
  const options = {antialias: true, powerPreference: 'high-performance'};
  const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (context) return new THREE.WebGLRenderer({...options, canvas, context});

  const ctx = canvas.getContext('2d');
  let width, height, ratio = 1, camera;
  const point = new THREE.Vector3();
  function project(v, obj) {
    point.copy(v).applyMatrix4(obj.matrixWorld).project(camera);
    return [(1 + point.x) * width / 2, (1 - point.y) * height / 2, point.z];
  }
  function path(points, color, weight, fill = false) {
    if (points.some(p => p[2] > 1 || p[2] < -1)) return;
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  // Draw the loaded height mesh from back to front.
  function surface(obj) {
    const geo = obj.geometry;
    const positions = geo.attributes.position;
    const colors = geo.attributes.color;
    const stride = geo.parameters.widthSegments + 1;
    const vertices = [];
    const cells = [];
    const color = new THREE.Color();
    for (let i=0; i<positions.count; i++) {
      vertices.push(project(point.fromBufferAttribute(positions, i), obj));
      if (i < stride || i % stride === 0) continue;
      const corners = [vertices[i-stride-1],vertices[i-stride],vertices[i],vertices[i-1]];
      const paint = color.fromBufferAttribute(colors, i).getStyle();
      cells.push({corners, paint, depth: corners[0][2]+corners[2][2]});
    }
    cells.sort((a,b) => b.depth - a.depth);
    for (const cell of cells) path(cell.corners, cell.paint, 1, !obj.material.wireframe);
  }

  function paint(obj) {
    const geo = obj.geometry;
    if (!geo) return;
    const p = geo.parameters;
    const mat = obj.material;
    const color = mat.color.getStyle();
    const at = (x,y,z=0) => project(point.set(x,y,z), obj);
    ctx.globalAlpha = mat.opacity;
    ctx.setLineDash([]);
    if (obj.isLine) {
      if (mat.isLineDashedMaterial) ctx.setLineDash([6,4]);
      const pos = geo.attributes.position;
      for (let i=0; i<pos.count-1; i+=2) {
        const a = project(point.fromBufferAttribute(pos,i), obj);
        const b = project(point.fromBufferAttribute(pos,i+1), obj);
        const stroke = geo.attributes.color
          ? new THREE.Color().fromBufferAttribute(geo.attributes.color,i).getStyle()
          : color;
        path([a,b], stroke, 1.3);
      }
    } else if (geo.type === 'SphereGeometry') {
      const [x,y,z] = at(0,0);
      if (z > 1 || z < -1) return;
      const depth = point.setFromMatrixPosition(obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
      const radius = Math.max(3, p.radius * height * camera.projectionMatrix.elements[5] / (-2*depth));
      ctx.beginPath();
      ctx.arc(x,y,radius,0,2*Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (geo.type === 'TubeGeometry') {
      path(p.path.getPoints(p.tubularSegments).map(v => project(v,obj)),color,4.5);
    } else if (geo.type === 'CylinderGeometry') {
      path([at(0,-p.height/2),at(0,p.height/2)],color,2.8);
    } else if (geo.type === 'ConeGeometry') {
      const [x,y] = at(0,p.height/2);
      const [a,b] = at(0,-p.height/2);
      const angle = Math.atan2(y-b,x-a);
      const wing = t => [x-11*Math.cos(angle+t), y-11*Math.sin(angle+t)];
      path([[x,y],wing(.45),wing(-.45)],color,1,true);
    } else if (geo.attributes.color) {
      surface(obj);
    } else if (p && p.width && p.height) {
      const w = p.width/2, h = p.height/2;
      path([at(-w,-h),at(w,-h),at(w,h),at(-w,h)],color,1,true);
    }
  }

  let lastPaint = -Infinity;
  return {
    domElement: canvas,
    setPixelRatio(value) {ratio = value},
    setSize(w,h) {
      width = w;
      height = h;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.lineJoin = 'round';
      lastPaint = -Infinity;
    },
    render(scene, view) {
      camera = view;
      camera.updateMatrixWorld();
      scene.updateMatrixWorld();
      const now = performance.now();
      if (now - lastPaint < 30) return;
      lastPaint = now;
      ctx.globalAlpha = 1;
      ctx.drawImage(scene.background.image,0,0,width,height);
      const handles = [];
      scene.traverseVisible(obj => {
        if (obj.userData.draggable) handles.push(obj);
        else paint(obj);
      });
      handles.forEach(paint);
    }
  };
}
