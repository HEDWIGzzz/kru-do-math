// Pure lesson rules shared by the lab, projection mode and regression tests.
const Lesson = (() => {
  function initialMode(view, activity) {
    if (view === 'vertical') return 'graph';
    if (view === 'mapping') return 'mapping';
    if (view === '3d') return 'surface';
    return activity === 'surface' || activity === 'mapping' ? activity : 'graph';
  }

  function mapping(edges, sizeA, sizeB) {
    const outputs = Array(sizeA).fill(0);
    const images = new Set();
    for (const [a,b] of edges) {
      outputs[a]++;
      images.add(b);
    }
    const missing = outputs.indexOf(0);
    const multiple = outputs.findIndex(count => count > 1);
    const isFunc = missing === -1 && multiple === -1;
    return {
      isFunc, missing, multiple, multiOut: multiple !== -1,
      is1to1: isFunc && images.size === sizeA,
      isOnto: isFunc && images.size === sizeB
    };
  }

  function explainMap(edges, setA, setB) {
    const result = mapping(edges, setA.length, setB.length);
    if (result.multiOut) {
      const targets = edges.filter(pair => pair[0] === result.multiple).map(pair => setB[pair[1]]);
      return 'ไม่เป็นฟังก์ชัน เพราะ ' + setA[result.multiple] + ' มีลูกศรไปยังทั้ง ' + targets.slice(0,2).join(' และ ');
    }
    if (result.missing >= 0) return 'ไม่เป็นฟังก์ชัน เพราะ ' + setA[result.missing] + ' ใน A ไม่มีลูกศรไปยัง B';
    return result.is1to1
      ? 'เป็นฟังก์ชัน เพราะแต่ละตัวใน A มีลูกศรออกหนึ่งเส้น และได้ภาพไม่ซ้ำกัน'
      : 'เป็นฟังก์ชัน เพราะแต่ละตัวใน A มีลูกศรออกหนึ่งเส้น แม้บางตัวจะมีภาพเดียวกัน';
  }

  const radius = a => +(Math.abs(a)*2.2 + 1.2).toFixed(2);
  const sideways = a => Math.abs(a) < .15 ? .5 : a;
  const isFunction = preset => preset !== 'circle' && preset !== 'side_parabola';
  function witness({preset,a,h}) {
    if (preset === 'circle') return h;
    const c = sideways(a);
    // Stay on the slider's 0.1 grid even at the extremes of the horizontal shift.
    return Math.abs(h+c) <= 4.5 ? +(h+c).toFixed(1) : h + Math.sign(c);
  }
  const short = value => String(+value.toFixed(3)).replace('-', '−');

  function explainGraph(state) {
    if (isFunction(state.preset)) return 'เป็นฟังก์ชัน เพราะทุกค่า x ให้ค่า y เพียงค่าเดียว';
    const d = state.preset === 'circle' ? radius(state.a)
      : Math.sqrt((witness(state) - state.h) / sideways(state.a));
    const sign = Math.abs(d - +d.toFixed(3)) < 1e-9 ? '=' : '≈';
    return 'ไม่เป็นฟังก์ชัน เพราะเส้น x = ' + short(witness(state)) +
      ' ตัดกราฟ 2 จุด ที่ y ' + sign + ' ' + short(state.k-d) + ' และ ' + short(state.k+d);
  }

  function sample(list) { return list[Math.floor(Math.random()*list.length)]; }
  function shuffle(values) {
    const list = [...values];
    for (let i=list.length-1; i>0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [list[i],list[j]] = [list[j],list[i]];
    }
    return list;
  }

  function randomGraph(current) {
    const functions = ['parabola','linear','abs','cubic','exp','sine'];
    const relations = ['circle','side_parabola'];
    const pool = Math.random() < .5 ? functions : relations;
    const preset = sample(pool.filter(name => name !== current));
    return {
      preset, a: sample([-.5,.5,-1,1]), h: sample([-1,0,1]), k: sample([-1,0,1]),
      x0: 0, showVLine: true, autoScan: false
    };
  }

  function randomMap(size) {
    const rows = shuffle(Array.from({length: size}, (_,i) => i));
    const targets = shuffle(rows);
    const edges = rows.map((a,i) => [a,targets[i]]);
    switch (sample(['one','many','missing','multiple'])) {
      case 'many': edges[1][1] = targets[0]; break;
      case 'missing': edges.pop(); break;
      case 'multiple': edges.push([rows[0],targets[1]]); break;
    }
    return edges;
  }

  function randomSurface(current) {
    const keys = ['paraboloid','saddle','wave','ripple'];
    return {key: sample(keys.filter(key => key !== current)), sx: sample([-2,-1,1,2]), sy: sample([-2,-1,0,1,2])};
  }

  return {initialMode, mapping, explainMap, radius, sideways, isFunction, witness, explainGraph, randomGraph, randomMap, randomSurface};
})();
