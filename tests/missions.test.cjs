const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(require.resolve('../'+path),'utf8');
const scope = vm.createContext({window:{}});
for (const name of ['bank','experiments','figures']) vm.runInContext(read('assets/missions/'+name+'.js'),scope);
const {lessons,studio,experiments,controls,figure,shuffle,distribute} = scope.window.KruBoard;

const all={...lessons,vertical:studio.vertical,mapping:studio.mapping};
test('40 targeted activities opt in, with one answer and a discussion prompt',()=>{
  const ids = Object.values(all).map(x=>x.id);
  assert.deepEqual(ids.sort((x,y)=>x-y),[1,2,3,7,8,9,10,11,12,13,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,35,36,38,39,40,41,42,43,44,45,46]);
  const grades = [2,3,4,5,6].map(g=>Object.values(all).filter(x=>x.g===g).length);
  assert.deepEqual(grades,[10,11,8,5,6]);
  for(const [path,item] of Object.entries(all)){
    const html = read(item.id<=3?'3d-function.html':path);
    if(experiments.controls[item.id])assert.equal(html.split('assets/missions/experiments.js').length,2,path);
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
  for(const {id} of Object.values(all)){
    const spec = controls[id];
    const states = Array.isArray(spec)?spec.map((_,i)=>i):
      Array.from({length:1+(spec.max-spec.min)/spec.step},(_,i)=>spec.min+spec.step*i);
    const variants = new Set();
    for(const v of states){
      const state=experiments.create();
      if(experiments.controls[id])experiments.change(state,id,v,()=>0.75);
      const {svg,note} = figure(id,v,null,state);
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

test('Studio routes have independent controls and keep direct views',()=>{
  assert.deepEqual(Object.keys(studio),['vertical','mapping','3d']);
  const html=read('3d-function.html');
  for(const key of ['vertical','mapping','slice'])assert.equal(html.split('id="'+key+'-mission"').length,2);
  const state=experiments.create();
  assert.doesNotMatch(figure(1,0,null,state).note,/พบ/);
  experiments.extraAction(state,1);
  for(const [x,n] of [[0,2],[-3,1],[3,1],[3.5,0]]){
    assert.ok(figure(1,x,null,state).note.includes('พบ '+n+' จุด'));
  }
  for(const i of [0,2,1])experiments.change(state,2,i);
  assert.match(figure(2,0,null,state).note,/กาย 2 เส้น .*ฟ้า 1 เส้น/);
  experiments.change(state,2,1);
  assert.match(figure(2,0,null,state).note,/กาย 1 เส้น .*ฟ้า 1 เส้น/);
});

test('Dice preserve the first ten rolls when adding ninety, without forcing expected frequencies',()=>{
  const s=experiments.create();
  s.prediction=3;
  experiments.change(s,27,1,()=>.99);
  assert.equal(s.total,10);
  assert.equal(s.prediction,3);
  experiments.change(s,27,2,()=>.1);
  assert.equal(s.total,100);
  assert.deepEqual([...s.tally],[90,0,0,0,0,10]);
  assert.equal(s.firstTen[5],10);
  assert.match(figure(27,2,null,s).note,/10\/10 .*10\/100/);
  experiments.change(s,27,1,()=>.2);
  assert.equal(s.total,10);
  assert.equal(s.tally[5],0);
});

test('Two independent tosses produce all four elementary outcomes and mean one',()=>{
  const s=experiments.create(),draws=[0,0,0,.9,.9,0,.9,.9];
  experiments.sample(s,46,4,()=>draws.shift());
  assert.deepEqual(Array.from(s.tally.slice(0,3)),[1,2,1]);
  assert.match(figure(46,2,null,s).note,/เฉลี่ย 1 แต้ม/);
  assert.equal(experiments.create().total,0);
});

test('Compare original values, live edits and both sides of a limit',()=>{
  const s=experiments.create();
  s.touched=true;
  for(const [id,x,expected] of [[13,18,'ค่าเฉลี่ย 6'],[45,390,'ค่าเฉลี่ย 100'],[45,40,'ค่าเฉลี่ย 30'],[24,3,'รวม 55 บาท']]){
    assert.ok(figure(id,x,null,s).svg.includes(expected));
  }
  for(const [c,n] of [[8,2],[9,1],[10,0]]){
    assert.ok(figure(20,c,null,s).note.includes('จุดร่วม '+n+' จุด'));
  }
  assert.match(figure(42,-.1).note,/5\.9/);
  assert.match(figure(42,0).note,/หารตรง ๆ ไม่ได้/);
  assert.match(figure(42,.1).note,/6\.1/);
  assert.match(figure(38,1).note,/\(-1, 2\)/);
  assert.match(figure(38,4).note,/\(2, 1\)/);
});

test('Predicted pins and reflected coordinates can be inspected independently',()=>{
  const s=experiments.create();
  experiments.extraAction(s,10,0);
  assert.deepEqual([...s.pin],[-3,2]);
  experiments.extraAction(s,33,0);
  assert.deepEqual([...s.pin],[2,-3]);
  assert.match(figure(33,5,null,s).svg,/r="65"/);
  experiments.extraAction(s,32);
  assert.match(figure(32,5,null,s).svg,/\(32, 5\)/);
  assert.equal(experiments.activeCaption(32,5),'2⁵ = 32');
});

test('Build the theoretical coin histogram one bar at a time without inventing samples',()=>{
  const state=experiments.create();
  for(const missing of [2,1,0,0]){
    experiments.change(state,46,1);
    assert.equal(figure(46,1,null,state).svg.split('>?</text>').length-1,missing);
    assert.equal(state.total,0);
  }
  experiments.change(state,46,0);
  assert.equal(state.bars,0);
});
