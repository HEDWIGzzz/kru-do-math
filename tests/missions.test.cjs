const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(require.resolve('../'+path),'utf8');
const scope = vm.createContext({window:{}});
for (const name of ['bank','figures']) vm.runInContext(read('assets/missions/'+name+'.js'),scope);
const {lessons,controls,figure,shuffle,distribute} = scope.window.KruBoard;

test('Only 19 targeted activities opt in, with one answer and a discussion prompt',()=>{
  const ids = Object.values(lessons).map(x=>x.id);
  assert.deepEqual(ids,[3,8,11,12,15,16,18,19,22,25,29,30,31,36,39,40,41,43,44]);
  const grades = [2,3,4,5,6].map(g=>Object.values(lessons).filter(x=>x.g===g).length);
  assert.deepEqual(grades,[5,4,4,3,3]);
  for(const [path,item] of Object.entries(lessons)){
    const html = read(path);
    for(const file of ['lesson.css','board.css','bank.js','figures.js','board.js']){
      assert.equal(html.split('assets/missions/'+file).length,2,path+' '+file);
    }
    const choices = [item.answer,item.bad,item.worse];
    assert.equal(new Set(shuffle(choices)).size,3);
    assert.equal(item.answer,choices[0]);
    for(const k of ['topic','title','q','hint','why','second','key2']) assert.ok(item[k].trim(),path);
  }
});

test('Every control position yields a valid figure, including both endpoint styles',()=>{
  for(const {id} of Object.values(lessons)){
    const spec = controls[id];
    const states = Array.isArray(spec)?spec.map((_,i)=>i):
      Array.from({length:1+(spec.max-spec.min)/spec.step},(_,i)=>spec.min+spec.step*i);
    const variants = new Set();
    for(const v of states){
      const {svg,note} = figure(id,v);
      assert.match(svg,/^<svg .*viewBox="0 0 400 240".*<\/svg>$/);
      assert.doesNotMatch(svg,/NaN|Infinity|undefined|null/);
      assert.ok(note.length);
      variants.add(svg);
    }
    assert.ok(variants.size>1,'static diagram '+id);
  }
  for(const id of [18,31])assert.notEqual(figure(id,0,true).svg,figure(id,0,false).svg);
});

test('Geometry, signs, sample sizes and limiting sums match the prompts',()=>{
  assert.match(read('3d-function.html'),/return 0\.17 \* \(x \* x - y \* y\)/);
  assert.match(lessons['3d-function.html'].caption,/0\.17/);
  assert.match(figure(16,0).note,/7\.81.*7\.81/);
  assert.match(figure(18,-3).svg,/ไม่ผ่านเงื่อนไข/);
  assert.doesNotMatch(figure(18,-2).svg,/ไม่ผ่าน/);
  assert.match(figure(22,2).note,/สูง 5 เมตร/);
  assert.match(figure(31,2.5).svg,/ไม่ผ่าน/);
  for(const x of [-1,0,2])assert.doesNotMatch(figure(31,x).svg,/ไม่ผ่าน/);
  assert.match(figure(40,1).svg,/2\/4/);
  assert.doesNotMatch(figure(40,2).svg,/2\/4/);
  assert.match(figure(41,8).svg,/15\.9375/);
  for(const v of [0,1])assert.equal(figure(43,v).svg.split('fill="#2563eb"').length-1,6);
});

for(const [lesson,name,key,count] of [
  ['exponents','quizBank','ans',12],
  ['polynomials','quizBank','correct',12],
  ['statistics-intro','QUIZ_BANK','ans',16]
]){
  test(lesson+' preserves the correct option text and balances answer positions',()=>{
    const original=vm.runInNewContext(read('assets/chapters/'+lesson+'-data.js')+'\nlessonExamples.'+name+'()');
    const before=JSON.stringify(original);
    assert.equal(original.length,count);
    for(let round=0;round<25;round++){
      const bank=distribute(original,key);
      const counts=[0,0,0,0];
      bank.forEach((q,i)=>{
        const ref=original[i];
        assert.equal(q.options[q[key]],ref.options[ref[key]]);
        assert.deepEqual([...q.options].sort(),[...ref.options].sort());
        counts[q[key]]++;
      });
      assert.deepEqual(counts,Array(4).fill(count/4));
    }
    assert.equal(JSON.stringify(original),before);
  });
}
