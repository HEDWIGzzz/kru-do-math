const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const root = 'https://school.example/kru-do-math/';
const state = new Map();
const context = vm.createContext({
  URL, location:{href:root+'index.html?grade=2&tab=1'},
  localStorage:{
    getItem:key=>state.get(key)??null,
    setItem:(key,value)=>state.set(key,value),
    key:i=>[...state.keys()][i],
    get length(){return state.size}
  }
});
context.window=context;
for(const file of ['m2/routes','catalog','progress','missions/bank','missions/challenges',
                   'missions/rounds','m2/topics','m2/scenes']){
  vm.runInContext(read('assets/'+file+'.js'),context);
}
const {BOOK,ART,Catalog,Lab,KruM2,KruProgress,KruRounds}=vm.runInContext(
  '({BOOK,ART,Catalog,Lab,KruM2,KruProgress,KruRounds})',context);
const sets=Catalog.sequence(Catalog.validate(JSON.parse(read('assets/catalog.json'))));

test('All 11 Grade 8 links resolve to the intended topic and keep their original star keys',()=>{
  const chapters=sets.filter(set=>set.grade===2);
  assert.equal(chapters.length,11);
  assert.equal(BOOK.length,chapters.length);
  for(const [i,item] of BOOK.entries()){
    const set=chapters[i], resource=set.resources[0];
    assert.equal(item.url,resource.url);
    assert.equal(item.term,set.term);
    assert.equal(Catalog.chapterLabel(set),'บทที่ '+item.unit);
    assert.equal(KruRounds.find(item.id).url,item.url);
    assert.equal(KruM2.file(i+1),item.url);
    const route='m2.html?chapter='+(i+1);
    assert.equal(Catalog.destination(item.url),route);
    assert.equal(Catalog.destination(route),route);
    assert.equal(Catalog.shareURL(context.location.href,set,resource),root+route);
    assert.equal(KruM2.link(item.url,true),route+'&task=2');
    assert.equal(KruProgress.identify(route+'&mode=teacher#library?grade=2'),item.code);
    assert.equal(KruProgress.identify(item.url+'?lesson=full'),item.code);
    assert.match(read(item.url),/src="assets\/m2\/routes.js" data-m2-entry/);
    for(let n=0;n<3;n++){
      assert.equal(KruProgress.award(KruProgress.identify(item.url),n),true);
      assert.equal(KruProgress.award(KruProgress.identify(route),n),false);
    }
  }
  assert.equal(KruProgress.starCount(),33);
  for(const s of sets.filter(set=>set.grade!==2)){
    for(const r of s.resources)assert.equal(KruM2.link(r.url),'');
  }
});

test('Old class links preserve library filters, while full lessons and deep links stay on their pages',()=>{
  for(const topic of BOOK){
    for(const suffix of ['','#library?grade=2&tab=1','?lesson=full','?lesson=full#library?grade=2','?tab=2','#section']){
      const location=new URL(root+topic.url+suffix);
      let target='';
      location.replace=to=>{target=to};
      vm.runInNewContext(read('assets/m2/routes.js'),{
        document:{currentScript:{hasAttribute:key=>key==='data-m2-entry'}},location
      });
      assert.equal(target,!suffix||suffix.startsWith('#library?')?KruM2.link(topic.url)+suffix:'');
    }
  }
});

test('Every task has two targeted hints and three drawable states with local artwork',()=>{
  for(const image of [...Object.values(ART), ...BOOK.map(s=>s.cover)]){
    const bytes=fs.readFileSync(path.join(__dirname,'..',image));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
  }
  for(const [i,item] of BOOK.entries()){
    assert.equal(item.tasks.length,2);
    for(const [j,q] of item.tasks.entries()){
      assert.equal(new Set([q.bad,q.worse,q.answer]).size,3);
      assert.ok(q.q.trim() && q.hint.trim() && q.why.trim());
      assert.ok(q.explain.length===2 && q.explain.every(text=>text.trim()));
      assert.notEqual(q.explain[0],q.explain[1]);
      for(let mode=0;mode<3;mode++){
        const view=Lab.view(i,!!j,mode,false,null,false);
        assert.equal(view.buttons.length,3);
        assert.match(view.html,/<svg/);
        assert.doesNotMatch(view.html,/NaN|undefined|Infinity/);
      }
    }
  }
});
