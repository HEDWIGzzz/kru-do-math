const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../assets/lesson.js'), 'utf8');
const lesson = vm.runInNewContext(source + '\nLesson');
const A = ['1','2','3','4'];
const B = ['a','b','c','d'];
const identity = [[0,0],[1,1],[2,2],[3,3]];

test('A function from A must cover every input, including when the diagram is empty', () => {
  for (const edges of [[],identity.slice(0,3)]) {
    const result = lesson.mapping(edges,4,4);
    assert.equal(result.isFunc,false);
    assert.equal(result.is1to1,false);
    assert.equal(result.isOnto,false);
    assert.match(lesson.explainMap(edges,A,B), /ไม่มีลูกศร/);
  }
});

test('Two outputs for one input differ from two inputs sharing one output', () => {
  const multiple = [...identity,[0,1]];
  assert.equal(lesson.mapping(multiple,4,4).isFunc,false);
  assert.match(lesson.explainMap(multiple,A,B), /1 .*a และ b/);
  const shared = lesson.mapping([[0,1], ...identity.slice(1)],4,4);
  assert.ok(shared.isFunc && !shared.is1to1 && !shared.isOnto);
  const bijection = lesson.mapping(identity,4,4);
  assert.ok(bijection.isFunc && bijection.is1to1 && bijection.isOnto);
});

test('Counterexamples give two distinct y values on the displayed x slider', () => {
  for (let i=-20; i<=20; i++) {
    for (let h=-3; h<=3; h+=.5) {
      for (const preset of ['side_parabola','circle']) {
        const a = i/10;
        const state = {preset,a,h,k:-1};
        const x = lesson.witness(state);
        assert.ok(Math.abs(x)<=4.5 && x===+x.toFixed(1));
        const d2 = preset==='circle' ? lesson.radius(a)**2-(x-h)**2 : (x-h)/lesson.sideways(a);
        assert.ok(d2>0);
        const text = lesson.explainGraph(state);
        const coords = text.replaceAll('−','-').match(/-?\d+(?:\.\d+)?/g).map(Number);
        assert.equal(coords[0],x);
        assert.equal(coords[1],2);
        assert.ok(Math.abs(coords[2]-(state.k-Math.sqrt(d2)))<.00051);
        assert.ok(Math.abs(coords[3]-(state.k+Math.sqrt(d2)))<.00051);
      }
    }
  }
});

test('New questions have valid inputs and start with a stationary probe', () => {
  let preset='parabola', key='saddle';
  for (let i=0; i<100; i++) {
    const graph = lesson.randomGraph(preset);
    assert.notEqual(graph.preset,preset);
    assert.ok(graph.showVLine && !graph.autoScan);
    preset = graph.preset;
    assert.equal(lesson.isFunction(preset),lesson.explainGraph(graph).startsWith('เป็น'));
    const surface = lesson.randomSurface(key);
    assert.notEqual(surface.key,key);
    assert.ok(Math.max(Math.abs(surface.sx),Math.abs(surface.sy))<=3.8);
    key = surface.key;
    const edges = lesson.randomMap(4);
    assert.ok(edges.every(([a,b])=> A[a] && B[b]));
    assert.equal(new Set(edges.map(String)).size,edges.length);
    const valid = A.every((_,i)=>edges.filter(([a])=>a===i).length===1);
    assert.equal(lesson.mapping(edges,4,4).isFunc,valid);
  }
});

test('studio opens each view and accepts old activity URLs',()=>{
  for (const [view,mode] of [['vertical','graph'],['mapping','mapping'],['3d','surface']]) {
    assert.equal(lesson.initialMode(view,null),mode);
    assert.equal(lesson.initialMode(view,'mapping'),mode);
  }
  assert.equal(lesson.initialMode(null,'surface'),'surface');
  assert.equal(lesson.initialMode(null,'mapping'),'mapping');
  assert.equal(lesson.initialMode('invalid','unknown'),'graph');
  assert.equal(lesson.initialMode(null,null),'graph');
});
