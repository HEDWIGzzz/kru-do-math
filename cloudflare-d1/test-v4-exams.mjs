import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
const DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
function make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const st=sql.prepare(q);if(st.columns().length)return {results:st.all(...args)};const r=st.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}}
const env={DB,KDM_PASSWORD:crypto.randomUUID()};
const api=async(action,d={},origin='https://hedwigzzz.github.io')=>(await worker.fetch(new Request('https://test.workers.dev/api',{method:'POST',headers:{Origin:origin},body:JSON.stringify({action,...d})}),env)).json();
// No external requests or live data. Run with node --experimental-sqlite test-v4-exams.mjs
const password=env.KDM_PASSWORD
const {token}=await api('login',{password})
assert.ok(token)
const bank=(await api('practiceBank')).bank.map((q,i)=>({...q,text:'Synthetic item '+i,options:['A','B','C','D'],key:i%4,params:[]}))
assert.equal((await api('importBank',{bank,token})).version,1)
const config={topic:'all',count:20,time:30,leaves:3,sec:15,review:0,pass:75,points:2,showScore:false,mix:false,shuffle:false}
for(const invalid of [{points:0},{pass:101},{mix:4},{review:1},{opens:20,closes:19}])
 assert.equal((await api('circleLink',{token,config:{...config,...invalid}})).error,'INPUT')
const {link}=await api('circleLink',{token,config})
const results=[]
for(const room of ['ม.3/1','ม.3/2','ม.4/1']){
 const start=await api('begin',{id:'circle-m3-20',link,circle:2,room,studentName:'ทดสอบ',code:'007'})
 assert.ok(start.items.every((q,i)=>q.fig===i+1&&q.points===2&&!('key' in q)&&!('why' in q)&&q.options.join('')==='ABCD'))
 const ticket=start.token,answers=bank.map((q,i)=>i<15?String(q.key):'')
 const result=await api('submit',{ticket,answers})
 assert.deepEqual(Object.keys(result).sort(),['hidden','ok','receipt','review'])
 assert.ok(result.receipt&&result.hidden&&!result.review.length)
 assert.deepEqual(await api('submit',{ticket,answers:answers.map(()=>'' )}),result)
 results.push(result.receipt)
}
const {scores}=await api('scorePage',{token})
assert.equal(scores.length,3)
assert.ok(scores.every(x=>x.total===40&&x.score===30&&x.pass===75&&x.details.length===20))
const scope={type:'ids',ids:scores.filter(r=>r.room.startsWith('ม.3/')).map(x=>x.ref)}
const plan=await api('planDelete',{token,scope})
assert.equal(plan.count,2)
assert.equal(plan.answers,40)
assert.equal((await api('confirmDelete',{token,plan:plan.plan,confirm:true,password:'incorrect'})).error,'LOGIN')
assert.equal((await api('storage',{token})).n,3)
assert.equal((await api('confirmDelete',{token,plan:plan.plan,confirm:true,password})).deleted,2)
assert.equal((await api('scorePage',{token})).scores[0].room,'ม.4/1')
assert.equal((await api('storage',{token})).answers,20)
assert.equal((await api('circleBank',{token})).bank.length,20)
assert.ok((await api('circleConfig',{link})).ok)
await api('planDelete',{token,scope:{type:'all'}})
assert.ok((await api('logout',{token})).ok)
assert.equal(sql.prepare('SELECT count(*) n FROM delete_plans').get().n,0)
for(const action of ['storage','circleBank','scorePage','confirmDelete','planDelete','rounds'])
 assert.equal((await api(action,{token})).error,'EXPIRED')
sql.close()
console.log('PASS: scoring, disclosure, retries, selected deletion, session termination')
