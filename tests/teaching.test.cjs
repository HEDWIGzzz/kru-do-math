const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const context=vm.createContext({URL, URLSearchParams, matchMedia:()=>({matches:false})});
context.window=context;
for(const name of ['routes','topics','lessons','scenes','figures','teach']){
  const file=path.join(__dirname,'..','assets','m2',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
const {BOOK,KruM2,KruTeaching,M2Lessons,M2Figures,M2Phases}=vm.runInContext(
  '({BOOK,KruM2,KruTeaching,M2Lessons,M2Figures,M2Phases})',context);
const root='https://example.org/kru-do-math/';

test('The library enters a classroom, QR and practice links enter the same student chapter',()=>{
  const mode=query=>KruTeaching.entry(new URLSearchParams(query));
  assert.equal(mode(''),'teacher');
  assert.equal(mode('mode=teacher&task=2'),'teacher');
  assert.equal(mode('task=2'),'student');
  assert.equal(mode('mode=quiz&task=2'),'quiz');
  assert.equal(KruM2.practice('worksheet.html'),'');
  for(const [i,t] of BOOK.entries()){
    const url=new URL(KruM2.link(t.url),root);
    assert.equal(KruTeaching.entry(url.searchParams),'teacher');
    const qr=KruTeaching.studentURL(i,url.href+'&slide=4#library?grade=2');
    assert.equal(qr,root+'m2.html?chapter='+(i+1)+'&mode=student');
    assert.equal(KruTeaching.entry(new URL(qr).searchParams),'student');
    assert.equal(KruM2.practice(t.url,true),'m2.html?chapter='+(i+1)+'&task=2&mode=student');
  }
});

test('Each chapter has a full sequence, two examples, an error discussion and an exit ticket',()=>{
  assert.equal(BOOK.length,11);
  assert.equal(Object.keys(M2Lessons).length,BOOK.length);
  assert.equal(M2Phases.length,8);
  assert.equal(M2Phases.reduce((minutes,[,t])=>minutes+t,0),45);
  for(const [i,topic] of BOOK.entries()){
    const p=M2Lessons[topic.code];
    assert.ok(p.focus&&p.goal&&p.reflect);
    assert.equal(p.recap.length,3);
    assert.notEqual(p.guide[0],p.model[0]);
    assert.ok(p.hook[3]&&p.lab[2]&&p.rule[3]&&p.model[2]&&p.guide[2]&&p.exit[3]);
    for(const idx of M2Phases.keys()){
      const c=KruTeaching.content(p,idx);
      assert.ok(c.title);
      if(idx===0)assert.ok(c.ask&&c.text&&!c.lines);
      if(idx>=3&&idx<=6)assert.ok(c.lines.length>=2&&c.lines.every(s=>s.trim()));
      for(let step=0;step<=(c.lines?.length||0);step++){
        const view=M2Figures.view(i,idx,{},step);
        assert.ok(view.note&&view.html);
        assert.doesNotMatch(view.html+view.note,/undefined|NaN|Infinity/);
        if(idx===1)assert.ok(view.controls.length);
        if(idx===5)assert.ok(view.html.includes(p.trap[0]));
      }
    }
  }
});

test('Experiments update mathematical results and preserve precise pointer positions',()=>{
  const view=(i,v)=>M2Figures.view(i,1,v,0);
  for(let i=0;i<BOOK.length;i++){
    for(const c of view(i,{}).controls){
      for(const n of c.options?c.options.keys():[c.min,c.max]){
        const v={};
        M2Figures.change(v,c.key,n);
        const render=view(i,v);
        assert.doesNotMatch(render.html+render.note,/undefined|NaN|Infinity/);
        assert.equal(render.controls.find(x=>x.key===c.key).value,n);
      }
    }
  }
  assert.match(view(0,{set:3}).note,/64 \+ 225 = 289/);
  assert.match(view(1,{d:7}).html,/0\.285714285714…/);
  assert.match(view(2,{r:5,h:7}).note,/70π/);
  assert.match(view(4,{div:1,n:4}).html,/2⁰ = 1/);
  assert.match(view(5,{n:6}).html,/2x² − 3x/);
  assert.match(view(6,{k:20}).note,/6\.4/);
  assert.match(view(7,{turn:101}).note,/△ABC ≅ △DEF/);
  assert.match(view(8,{angle:68}).note,/112° \+ 68° = 180°/);
  assert.match(view(10,{m:4,n:6}).html,/x² \+ 10x \+ 24/);
  const v={};
  M2Figures.drag(v,'mirror',160,166);
  assert.equal(view(3,v).note,'P(−4, 1)  →  P′(4, 1)');
  M2Figures.drag(v,'bisect',361,315);
  assert.equal(view(9,v).note,'PA = PB');
  M2Figures.drag(v,'bisect',476,320);
  assert.equal(view(9,v).note,'PA > PB');
});
