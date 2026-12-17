const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=s=>fs.readFileSync(require.resolve('../'+s),'utf8');
function storage(data=new Map()){
  return {get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
function start(localStorage=storage(),sessionStorage=storage()){
  const context=vm.createContext({localStorage,sessionStorage,location:{href:'https://school.example/kru-do-math/missions.html'},URL});
  context.window=context;
  for(const f of ['progress','missions/bank','missions/challenges','missions/rounds']){
    vm.runInContext(read('assets/'+f+'.js'),context);
  }
  return {p:context.KruProgress,r:context.KruRounds};
}
test('Each of the 122 catalog activities has three distinct goals and a stable route',()=>{
  const {p,r}=start();
  const ids=JSON.parse(read('assets/catalog.json')).flatMap(s=>s.resources.map(a=>p.identify(a.url)));
  assert.deepEqual(Array.from(r.list,a=>a.code).sort(),ids.sort());
  assert.equal(new Set(ids).size,122);
  assert.equal(new Set(r.list.map(a=>a.id)).size,122);
  assert.equal(r.list.filter(a=>a.lab).length,40);
  assert.equal(r.list.flatMap(a=>a.tasks.filter(Boolean)).length,326);
  assert.deepEqual([1,2,3,4,5,6,0].map(g=>r.subset(g).length),[9,11,11,11,7,6,1]);
  for(const item of r.list){
    for(const q of item.tasks.filter(Boolean)){
      assert.ok(q.q.trim()&&q.why.trim());
      const options=r.choice(q);
      assert.equal(new Set(options).size,3);
      assert.ok(options.includes(q.answer));
    }
    assert.equal(p.identify(item.url),item.code);
    for(let i=0;i<3;i++){
      assert.equal(r.status(item).next,i);
      assert.equal(p.award(item.code,i),true);
      assert.equal(p.award(item.code,i),false);
    }
    assert.equal(r.status(item).count,3);
  }
  assert.equal(p.starCount(),366);
});
test('Stars merge across tabs and clearing does not remove bookmarks or sheet settings',()=>{
  const data=new Map([['kru-do-math:library:saved','[1]'],['example','untouched']]);
  const store=storage(data),a=start(store).p,b=start(store).p;
  a.complete(8,10);a.award('vertical',0);b.award('vertical',1);a.award('mapping',2);
  assert.equal(b.summary(['m4-functions-graph']),'ทำแล้ว • 8/10');
  assert.deepEqual(Array.from(a.marks('vertical')),[true,true,false]);
  assert.equal(b.starCount(),3);
  assert.equal(a.award('vertical',4),false);
  assert.equal(b.award('https://example.org/',1),false);
  assert.equal(a.clear(),true);
  assert.equal(b.starCount(),0);
  assert.equal(data.size,2);
});
test('Blocked storage falls back to a tab or page and warns the user',()=>{
  const denied=new Proxy({},{get(){throw Error('blocked')}});
  const tab=storage(),a=start(denied,tab).p;
  assert.equal(a.award('mapping',2),true);
  assert.equal(a.limited(),true);
  const b=start(denied,tab).p;
  assert.equal(b.starCount(),1);
  assert.equal(b.clear(),true);
  assert.equal(a.starCount(),0);
  const c=start(denied,denied).p;
  c.award('vertical',0);assert.equal(c.starCount(),1);c.clear();assert.equal(c.starCount(),0);
});
test('Score only once, after every team answers, independently of personal achievements',()=>{
  const {p,r}=start();
  for(const size of [2,3,4]){
    const m=r.match(r.list,5,size);
    for(let k=0;k<5;k++){
      const {card,step,picks}=m.current();
      assert.equal(step,k);
      assert.ok(picks.every(v=>v===null));
      assert.equal(m.reveal(),false);
      assert.equal(m.advance(),false);
      const right=card.options.indexOf(card.q.answer);
      m.pick(0,(right+2)%3);
      m.pick(0,right);
      for(let j=1;j<size;j++)m.pick(j,(right+1)%3);
      assert.equal(m.reveal(),true);assert.equal(m.reveal(),false);
      m.pick(0,(right+1)%3);
      assert.equal(m.current().picks[0],right);
      assert.equal(m.advance(),true);
    }
    const s=m.current();
    assert.equal(s.phase,'done');
    assert.deepEqual([...s.winners],[0]);
    assert.equal(s.totals[0],5);
    assert.equal(s.totals[1],0);
  }
  assert.equal(p.has(),false);
});
test('Same result for tied teams and no duplicate questions in short or mixed matches',()=>{
  const {r}=start();
  for(const a of r.list){
    const deck=r.deck([a],15);
    assert.equal(deck.length,a.lab?2:3);
    assert.equal(new Set(deck.map(c=>c.q.q)).size,deck.length);
  }
  const m=r.match(r.list,15,4),seen=new Set();
  for(let i=0;i<15;i++){
    const {card}=m.current();seen.add(card.a.id);
    const correct=card.options.indexOf(card.q.answer);
    for(const t of [0,1,2,3])m.pick(t,t<2?correct:(correct+1)%3);
    m.reveal();m.advance();
  }
  assert.equal(seen.size,15);
  assert.deepEqual([...m.current().winners],[0,1]);
});

test('primary team pools stay inside their grade and use the same progress IDs',()=>{
  const {p,r}=start();
  for(const [i,count] of [14,11,13,10,8,10].entries()){
    const grade='p'+(i+1),pool=r.subset(grade);
    assert.equal(pool.length,count);
    for(const item of pool){
      assert.equal(item.g,grade);
      assert.equal(item.code,item.url.slice(0,5));
      assert.equal(p.opened(item.url+'#library?grade='+grade),true);
      assert.equal(p.summary([item.code]),'ดูแล้ว');
      assert.equal(new Set(item.tasks.map(t=>t.q)).size,3);
    }
  }
});

test('grade 7 stars and visited marks stay separate from primary grades and other terms',()=>{
  const {p,r}=start();
  const pool=r.subset('1');
  assert.equal(pool.length,9);
  for(const [i,a] of pool.entries()){
    assert.equal(a.id,701+i);
    assert.equal(a.code,a.url.slice(0,8));
    assert.equal(p.opened(a.url+'#library?grade=1'),true);
    assert.equal(p.summary([a.code]),'ดูแล้ว');
    assert.equal(new Set(a.tasks.map(t=>t.q)).size,3);
    assert.equal(r.status(a).count,0);
    assert.equal(p.award(a.code,0),true);
  }
  assert.equal(p.starCount(),9);
  assert.ok(r.subset('p1').every(a=>r.status(a).count===0));
});
