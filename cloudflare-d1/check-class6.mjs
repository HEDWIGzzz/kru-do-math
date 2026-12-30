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
const config={maxStarts:5,topic:'all',count:20,time:30,leaves:3,sec:15,review:0,pass:75,points:2,showScore:false,mix:true,shuffle:true}
const {link}=await call('circleLink',{token,config})
assert.ok(link)
const group=Array.from({length:90},(_,i)=>({id:'circle-m3-20',link,circle:2,room:'ม.3/'+(1+Math.floor(i/30)),code:String(i%30+1),studentName:'นักเรียน ทดสอบ'}))
for(const same of [true,false]){
 const roomLink=same?link:(await call('circleLink',{token,config})).link
 const start=await Promise.all(group.map((x,i)=>call('begin',{...x,link:roomLink},same?2:3+Math.floor(i/30))))
 const ok=start.filter(x=>x.ok)
 assert.equal(ok.length,90)
 assert.equal(start.filter(x=>x.error==='WAIT').length,0)
 console.log(same?'Shared IP':'Separate IPs',ok.length,'accepted of 90')
 if(!same)continue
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
// One shared network and a larger round. No real API calls.
const newRound=async()=> (await call('circleLink',{token,config})).link
const startMany=async(n,link,ip)=>Promise.all(Array.from({length:n},(_,i)=>call('begin',{
 ...group[0],link,room:'ม.3/'+(1+Math.floor(i/30)),code:String(i%30+1)
},ip)))
const school=await newRound()
const before=()=>sql.prepare('SELECT COUNT(*) n FROM attempts').get().n
const initial=before()
const schoolStarts=await startMany(137,school,20)
assert.equal(schoolStarts.filter(s=>s.ok).length,137)
assert.equal(before()-initial,137)
const papers=schoolStarts.map(x=>({ticket:x.token,answers:x.items.map(q=>String(q.options.indexOf(bank[q.fig-1].options[bank[q.fig-1].key])))}))
const schoolResults=await Promise.all(papers.map(data=>call('submit',data,20)))
assert.ok(schoolResults.every(v=>v.ok&&v.hidden&&v.receipt&&!v.review.length&&v.score==null))
const receipts=new Set(schoolResults.map(r=>r.receipt))
assert.equal(receipts.size,137)
let cursor
const report=[]
do{
 const page=await call('scorePage',{token,before:cursor})
 report.push(...page.scores.filter(s=>receipts.has(s.receipt)))
 cursor=page.next
}while(cursor)
assert.equal(new Set(report.map(x=>x.receipt)).size,137)
assert.equal(report.length,137)
assert.ok(report.every(x=>x.score===40&&x.total===40&&x.details.length===20))
console.log('Shared IP: 137 starts, 137 scores, 2740 details verified across pages')
const distinct=await newRound()
const atLimit=await startMany(181,distinct,21)
assert.equal(atLimit.filter(s=>s.ok).length,180)
const waiting=atLimit.filter(s=>s.error==='WAIT')
assert.equal(waiting.length,1)
assert.ok(waiting[0].retryAfter>0&&waiting[0].retryAfter<=60)
const next=await newRound()
const networkStarts=await startMany(60,next,21)
assert.equal(networkStarts.filter(s=>s.ok).length,59)
assert.equal(networkStarts.filter(s=>s.error==='WAIT').length,1)
assert.ok((await call('begin',{...group[0],link:next},22)).ok)
console.log('Run cap 180 and shared IP cap 240 enforced')
const retryRound=await newRound()
const duplicate={...group[0],link:retryRound}
const started=before()
const now=Date.now()
try{
 Date.now=()=>now
 for(let i=0;i<3;i++)assert.ok((await call('begin',duplicate,23)).ok)
 const again=await call('begin',{...duplicate,room:'ม๓/๑',code:'001'},24)
 assert.equal(again.error,'WAIT')
 assert.equal(again.retryAfter,60)
 Date.now=()=>now+59000
 assert.equal((await call('begin',duplicate,23)).retryAfter,1)
 assert.equal(before()-started,3)
 Date.now=()=>now+60000
 assert.ok((await call('begin',duplicate,23)).ok)
 assert.equal(before()-started,4)
}finally{Date.now=clock}
assert.ok((await call('closeRound',{link:retryRound,token})).ok)
assert.equal((await call('begin',duplicate,23)).error,'CLOSED')
assert.equal((await call('storage',{token})).n,228)
assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0)
console.log('Seat cooldown and expiry, round closure and retained scores verified')
sql.close()
