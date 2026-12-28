// node check-v4-classrooms.mjs /path/to/reviewed/cloudflare-d1/worker.mjs
// Run only with the paired, locally reviewed Worker. No production endpoint.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
globalThis.fetch=()=>{throw Error('Offline test')}
const {default:worker}=await import(pathToFileURL(resolve(process.argv[2])))
const sql=new DatabaseSync(':memory:')
sql.exec('PRAGMA foreign_keys=ON')
function stmt(q,args=[]){
 return {
  bind:(...args)=>stmt(q,args),
  first:async()=>sql.prepare(q).get(...args)||null,
  all:async()=>({results:sql.prepare(q).all(...args)}),
  run(){
   const dbs=sql.prepare(q)
   if(dbs.columns().length)return {results:dbs.all(...args)}
   const result=dbs.run(...args)
   return {meta:{changes:Number(result.changes),last_row_id:Number(result.lastInsertRowid)}}
  }
 }
}
const DB={prepare:stmt,async batch(stmts){
 sql.exec('BEGIN')
 try{const out=stmts.map(s=>s.run());sql.exec('COMMIT');return out}
 catch(e){sql.exec('ROLLBACK');throw e}
}}
const env={DB,KDM_PASSWORD:crypto.randomUUID()}
const call=async(action,data={},ip=1)=>{
 const res=await worker.fetch(new Request('https://example.test/api',{method:'POST',
 headers:{Origin:'https://hedwigzzz.github.io','CF-Connecting-IP':'192.0.2.'+ip},body:JSON.stringify({action,...data})}),env)
 return res.json()
}
const {token}=await call('login',{password:env.KDM_PASSWORD})
assert.ok(token)
const bank=(await call('practiceBank')).bank.map((q,i)=>({...q,text:'Fixture '+i,options:['A','B','C','D'],key:i%4,params:[]}))
assert.equal((await call('importBank',{bank,token})).version,1)
const config={topic:'all',count:20,time:30,leaves:3,sec:15,review:0,pass:75,points:2,showScore:false,mix:true,shuffle:true}
const {link}=await call('circleLink',{token,config})
assert.ok(link)
const group=Array.from({length:90},(_,i)=>({id:'circle-m3-20',link,circle:2,room:'ม.3/'+(1+Math.floor(i/30)),code:String(i%30+1),studentName:'นักเรียน ทดสอบ'}))
for(const same of [true,false]){
 const start=await Promise.all(group.map((x,i)=>call('begin',x,same?2:3+Math.floor(i/30))))
 const ok=start.filter(x=>x.ok)
 assert.equal(ok.length,same?45:90)
 assert.equal(start.filter(x=>x.error==='WAIT').length,same?45:0)
 console.log(same?'Shared IP':'Separate IPs',ok.length,'accepted of 90')
 if(same)continue
 const bodies=ok.map(x=>({ticket:x.token,answers:x.items.map(q=>String(q.options.indexOf(bank[q.fig-1].options[bank[q.fig-1].key])))}))
 const outputs=await Promise.all([...bodies,...bodies].map(data=>call('submit',data)))
 assert.ok(outputs.every(out=>out.ok&&out.hidden&&out.receipt&&!out.review.length&&out.score==null))
 assert.equal(new Set(outputs.map(out=>out.receipt)).size,90)
 const {scores}=await call('scorePage',{token})
 assert.equal(scores.length,90)
 assert.ok(scores.every(x=>x.score===40&&x.total===40&&x.details.length===20))
 for(const room of new Set(group.map(x=>x.room)))assert.equal(new Set(scores.filter(x=>x.room===room).map(x=>x.code)).size,30)
 console.log('180 submissions, 90 distinct receipts, 90 correct scores, 1800 details')
}
const plan=await call('planDelete',{token,scope:{type:'all'}})
assert.equal(plan.count,90)
const extra=await call('begin',group[0],9)
assert.ok((await call('submit',{ticket:extra.token,answers:Array(20).fill('')})).ok)
assert.equal((await call('confirmDelete',{token,password:env.KDM_PASSWORD,plan:plan.plan,confirm:true})).error,'CONFLICT')
assert.equal((await call('storage',{token})).n,91)
console.log('Stale delete cancelled, 91 records intact')
// Simulate a staggered start with one shared IP, without waiting in real time.
const clock=Date.now
const base=clock()
try{
 for(let i=0;i<3;i++){
  Date.now=()=>base+65000*i
  const batch=await Promise.all(group.slice(i*30,i*30+30).map(x=>call("begin",x,12)))
  assert.equal(batch.filter(x=>x.ok).length,30)
 }
 console.log("Staggered by 65 s, shared IP: all 90 accepted")
}finally{Date.now=clock}
sql.close()
