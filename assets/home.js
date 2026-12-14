// Project the wave onto the rotating coordinate grid. Depth sorting keeps the
// mesh legible as the user turns it with a pointer or the arrow keys.
function surface(canvas, theta) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  const unit = Math.min(w / 10.2, h / 6.5);
  const ink = dark ? '#d2e3ff' : '#3a5278';
  const base = -1.8;
  const {sin, cos} = Math;
  const wave = (x,y) => 1.38 * sin(1.18*x) * cos(1.18*y);
  function project(x,y,z = wave(x,y)) {
    const depth = x*sin(theta) + y*cos(theta);
    return [w/2 + unit*(x*cos(theta) - y*sin(theta)), h*.48 + unit*(.36*depth - .94*z), depth];
  }
  function path(points, stroke, width = 1, fill) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function axis(start, end, name) {
    const p = project(...start), q = project(...end);
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const wing = t => [q[0]-8*cos(a+t), q[1]-8*sin(a+t)];
    path([p,q], ink, 1.3);
    path([wing(-.44), wing(.44), q], ink, 1, ink);
    ctx.fillStyle = ink;
    ctx.font = 'italic ' + Math.max(15, unit*.34) + 'px Georgia';
    ctx.fillText(name, q[0]+11*cos(a)-3, q[1]+11*sin(a)+5);
  }
  for (let j=-3; j<=3; j+=.5) {
    const grid = dark ? '#284776' : '#bfdafa';
    path([project(-3,j,base),project(3,j,base)], grid, .7);
    path([project(j,-3,base),project(j,3,base)], grid, .7);
  }
  axis([-3.5,0,base],[4.2,0,base],'x');
  axis([0,-3.5,base],[0,4.2,base],'y');
  axis([0,0,base],[0,0,2.8],'z');

  const cells = [], n = 60, step = 6/n;
  for (let i=0; i<n; i++) {
    for (let j=0; j<n; j++) {
      const x = -3+i*step, y = -3+j*step;
      const points = [project(x,y), project(x+step,y), project(x+step,y+step), project(x,y+step)];
      const t = (wave(x,y)+1.6)/3.2;
      const light = .5 + .5*cos(1.1*x + 1.4*y);
      const color = `hsl(${226-43*t} 92% ${44+11*t+7*light}%)`;
      cells.push({points, depth: points[0][2]+points[2][2], color, i, j});
    }
  }
  cells.sort((a,b) => a.depth - b.depth);
  for (const {points, color, i, j} of cells) {
    path(points, color, .95, color);
    if (i%3 === 0) path([points[0],points[3]], '#ffffff70', .75);
    if (j%3 === 0) path([points[0],points[1]], '#ffffff70', .75);
  }
  const probe = project(1.35,-.22);
  ctx.setLineDash([5,4]);
  path([probe,project(1.35,-.22,base)], '#ff9123', 2);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(probe[0], probe[1], Math.max(5, unit*.145), 0, 2*Math.PI);
  ctx.fillStyle = '#ff8a13';
  ctx.fill();
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = 'italic ' + Math.max(17, unit*.4) + 'px Georgia';
  ctx.fillText('z = f(x, y)', w*.72, h*.16);
}

const canvas = document.getElementById('mountain');
let angle = 0.56;
let start;
let frame;
function draw() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => surface(canvas, angle));
}
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  start = {x: e.clientX, angle};
});
canvas.addEventListener('pointermove', e => {
  if (!canvas.hasPointerCapture(e.pointerId)) return;
  angle = start.angle + (e.clientX - start.x) * 0.009;
  draw();
});
canvas.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  angle += e.key === 'ArrowLeft' ? -0.1 : 0.1;
  draw();
});
document.addEventListener('kdm-theme', draw);
new ResizeObserver(draw).observe(canvas);
draw();
