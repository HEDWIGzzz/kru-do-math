import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
const DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
function make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const st=sql.prepare(q);if(st.columns().length)return {results:st.all(...args)};const r=st.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}}
const env={DB,KDM_PASSWORD:crypto.randomUUID()};
const api=async(action,d={},origin='https://hedwigzzz.github.io')=>(await worker.fetch(new Request('https://test.workers.dev/api',{method:'POST',headers:{Origin:origin},body:JSON.stringify({action,...d})}),env)).json();
let v=await api('catalog');assert.equal(v.ok,true);assert.equal(v.rows.length,124);assert.equal(v.rev,1);assert.equal((await api('scores')).error,'EXPIRED');
assert.equal((await api('catalog',{},'https://others.example')).error,'ORIGIN');
assert.equal((await api('login',{password:'bad'})).error,'LOGIN');
let auth=await api('login',{password:env.KDM_PASSWORD});assert.equal(auth.ok,true);let token=auth.token,rows=auth.rows;
rows[0].t+=' ทดสอบ'; const data={token,rows,rev:1};
v=await api('save',data);assert.equal(v.ok,true);assert.equal(v.rev,2);assert.equal((await api('save',data)).error,'CONFLICT');
v=await api('restore',{token,rev:2,version:1});assert.equal(v.rev,3);assert.notEqual(v.rows[0].t,rows[0].t);
const task={id:'test-task',g:'4',k:2,term:1,t:'ทดสอบ',p:'quiz',url:'https://hedwigzzz.github.io/kru-do-math/index.html?task=test-task',task:{minutes:5,shuffle:false,mix:false,reveal:true,items:[{text:'1/2',points:1,options:[],key:'0.5',why:'half'}]}};
v=await api('save',{token,rev:3,rows:[...v.rows,task]});assert.equal(v.ok,true);
v=await api('catalog');assert.equal(v.rows.find(x=>x.id==='test-task').task.items,undefined);
const basic=await api('openExam',{id:'test-task',token})
v=await api('begin',{id:'test-task',link:basic.link,room:'4/1',code:'01',studentName:'ทดสอบ'});assert.equal(v.ok,true);assert.equal(v.items[0].key,undefined);
let ticket=v.token;v=await api('submit',{ticket,answers:['1/2']});assert.equal(v.score,1);
assert.equal((await api('submit',{ticket,answers:['0']})).score,1);
v=await api('scores',{token});assert.equal(v.scores.length,1);assert.equal(v.scores[0].score,1);

const who={id:'circle-m3-20',circle:2,room:'ม.3/1',code:'07',studentName:'ทดสอบ'}
const config={topic:'all',count:20,time:30,leaves:3,sec:15,review:0}
const denied=async(action,d={},error='EXPIRED')=>assert.equal((await api(action,d)).error,error,action)
for(const op of ['importBank','planDelete','scorePage','storage','closeRound','rounds','confirmDelete','circleBank'])await denied(op)
await denied('circleLink',{token,config},'BANK')
await denied('begin',who,'CLOSED')
const practice=(await api('practiceBank')).bank
await denied('importBank',{bank:practice,token},'INPUT')
const bank=practice.map((q,i)=>({...q,text:'Fixture Q'+i,params:[],key:i%4,options:['X','Y','Z','W']}))
assert.equal((await api('importBank',{token,bank})).version,1)
const {link}=await api('circleLink',{config,token})
assert.ok(link)
assert.equal((await api('importBank',{token,bank})).version,2)
assert.equal((await api('circleConfig',{link})).cfg.version,1)
const future=await api('circleLink',{config:{...config,opens:Date.now()+60000},token})
await denied('begin',{...who,link:future.link},'CLOSED')
const started=await api('begin',{...who,link})
assert.equal(started.items.length,20)
assert.ok(started.items.every(q=>!('key' in q)&&!('why' in q)))
const answers=started.items.map(q=>String(q.options.indexOf(bank[q.fig-1].options[bank[q.fig-1].key])))
const submitted=await api('submit',{ticket:started.token,answers,leaveCount:3})
assert.equal(submitted.score,20);assert.deepEqual(submitted.review,[])
assert.equal((await api('submit',{ticket:started.token,answers:[]})).score,20)
const results=await api('scorePage',{token})
assert.equal(results.scores.length,2)
const rec=results.scores.find(r=>r.id===who.id)
assert.equal(rec.details.length,20);assert.equal(rec.version,'C1')
assert.equal(rec.reason,'hidden')
assert.equal((await api('storage',{token})).answers,21)
const {plan,count}=await api('planDelete',{scope:{type:'ids',ids:[rec.ref]},token})
assert.equal(count,1)
await denied('confirmDelete',{plan,confirm:true,password:'bad',token},'LOGIN')
assert.equal((await api('confirmDelete',{plan,confirm:true,password:env.KDM_PASSWORD,token})).deleted,1)
await denied('confirmDelete',{plan,confirm:true,password:env.KDM_PASSWORD,token})
assert.equal((await api('storage',{token})).answers,1)
assert.equal((await api('circleBank',{token})).version,2)
assert.equal((await api('closeRound',{link,token})).ok,true)
await denied('begin',{...who,link},'CLOSED')

// Regression for the old 10k cap, multi-page reads and stale confirmations.
const sample=sql.prepare('SELECT payload FROM attempts WHERE done>0').get().payload
const add=sql.prepare('INSERT INTO attempts(key,payload,done) VALUES(?,?,?)')
sql.exec('BEGIN')
for(let i=1;i<=10010;i++){
 const a=JSON.parse(sample);a.room='sample';a.done=i
 add.run(i.toString(16).padStart(64,'0'),JSON.stringify(a),i)
}
sql.exec('COMMIT')
let before,ids=new Set()
do{
 const page=await api('scorePage',{token,before})
 assert.ok(page.ok)
 for(const r of page.scores)ids.add(r.ref)
 before=page.next
}while(before)
assert.equal(ids.size,10011)
const scope={type:'filter',room:'sample'}
const stale=await api('planDelete',{token,scope})
assert.equal(stale.count,10010)
const fresh=JSON.parse(sample);fresh.room='sample';fresh.done=20000
add.run('f'.repeat(64),JSON.stringify(fresh),fresh.done)
await denied('confirmDelete',{plan:stale.plan,confirm:true,password:env.KDM_PASSWORD,token},'CONFLICT')
assert.equal((await api('storage',{token})).n,10012)
const next=await api('planDelete',{token,scope})
assert.equal((await api('confirmDelete',{plan:next.plan,confirm:true,password:env.KDM_PASSWORD,token})).deleted,10011)
assert.equal((await api('storage',{token})).n,1)
assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0)
console.log('PASS: 10011 unique results, stale delete refused, independent room retained')
assert.equal((await api('logout',{token})).ok,true)
await denied('scorePage',{token})
console.log('PASS: permissions, versions, schedules, score, review, idempotency, cleanup and revoke')
// Independent confirmations exercise every UI scope on disposable data.
for(const mode of ['person','multiple','room','exam','dates','all']){
 const {token:session}=await api('login',{password:env.KDM_PASSWORD})
 const insert=sql.prepare('INSERT INTO attempts(key,payload,done) VALUES(?,?,?)')
 const ids=[1,2,3].map(n=>crypto.randomUUID().replaceAll('-','').repeat(2))
 ids.forEach((id,i)=>insert.run(id,JSON.stringify({...fresh,id:'demo-6',room:'ห้องทดสอบ',done:i+500}),i+500))
 const scopes={person:{type:'ids',ids:ids.slice(0,1)},multiple:{type:'ids',ids:ids.slice(0,2)},room:{type:'filter',room:'ห้องทดสอบ'},exam:{type:'filter',id:'demo-6'},dates:{type:'filter',from:500,to:503},all:{type:'all'}}
 const {count,plan}=await api('planDelete',{scope:scopes[mode],token:session})
 assert.equal(count,mode==='all'?4:mode==='person'?1:mode==='multiple'?2:3)
 const res=await api('confirmDelete',{token:session,confirm:true,password:env.KDM_PASSWORD,plan})
 assert.equal(res.deleted,count)
 assert.equal((await api('storage',{token:session})).n,4-count)
 sql.exec("DELETE FROM attempts WHERE done BETWEEN 500 AND 502")
 await api('logout',{token:session})
}
console.log('PASS: all six cleanup scopes')
// V5: password-confirmed revocation of other teacher sessions.
const current=(await api('login',{password:env.KDM_PASSWORD})).token
const other=(await api('login',{password:env.KDM_PASSWORD})).token
assert.ok(current&&other&&current!==other)
await denied('revokeSessions',{password:env.KDM_PASSWORD})
await denied('revokeSessions',{token:current,password:'incorrect'},'LOGIN')
assert.ok((await api('read',{token:other})).ok)
add.run('a'.repeat(64),JSON.stringify(fresh),fresh.done)
const oldPlan=await api('planDelete',{token:other,scope:{type:'all'}})
assert.ok(oldPlan.plan)
const revoke=await api('revokeSessions',{token:current,password:env.KDM_PASSWORD})
assert.ok(revoke.ok&&revoke.revoked>=1)
await denied('read',{token:other})
assert.ok((await api('read',{token:current})).ok)
assert.equal(sql.prepare('SELECT count(*) n FROM delete_plans').get().n,0)
assert.ok((await api('logout',{token:current})).ok)
console.log('PASS V5: reauthentication, revoke other sessions, abandon their delete plans, retain current session')
