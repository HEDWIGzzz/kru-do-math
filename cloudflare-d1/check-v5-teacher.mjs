import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
const DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
function make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const st=sql.prepare(q);if(st.columns().length)return {results:st.all(...args)};const r=st.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}}
const env={DB,KDM_PASSWORD:crypto.randomUUID()};
const api=async(action,d={},origin='https://hedwigzzz.github.io')=>(await worker.fetch(new Request('https://test.local.workers.dev/api',{method:'POST',headers:{Origin:origin},body:JSON.stringify({action,...d})}),env)).json();
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
// Pass the paired Pages manager script. This harness uses no real credentials or network.
const script=readFileSync(process.argv[2],'utf8')
let nodes={},html='',message='',calls=0
function modal(title,body){
 for(const el of Object.values(nodes))el.isConnected=false
 nodes={};html=body
 for(const [,id] of body.matchAll(/id="([^"]+)"/g))nodes['#'+id]={isConnected:true,value:'',focus(){},insertAdjacentHTML(){}}
}
const context=vm.createContext({
 window:{KDM_ENDPOINT:'https://test.local.workers.dev/api',addEventListener(){}},
 AbortSignal,DEMO:false,staticMode:false,admin:false,rows:[],render(){},setInterval(){},
 dlg:{open:true,close(){this.open=false},querySelectorAll(){return []}},
 modal,$:id=>nodes[id],note:s=>message=s,esc:String,ico:String,
 btn:(a,t)=>'<button data-a="'+a+'">'+t+'</button>',cats:['สื่อ','ใบงาน','ข้อสอบ','เกม'],
 live:()=>[],KruIcons:{render(){}},match:()=>true,grade:String,icon:String,taskName:String,
 worked:{},find(){},overview_:r=>r,location:{search:''},URLSearchParams,
 fetch:async(url,opts)=>{
  const d=JSON.parse(opts.body)
  if(d.action==='revokeSessions')calls++
  return worker.fetch(new Request(url,{...opts,headers:{Origin:'https://hedwigzzz.github.io'}}),env)
 }
})
const run=s=>vm.runInContext(s,context)
run(script)
const login=()=>api('login',{password:env.KDM_PASSWORD})
const a=await login(),b=await login()
assert.ok(a.token&&b.token)
context.data=a
run('session=data.token;admin=true;deadline=Date.now()+600000;snapshot(data)')
for(const i of [0,1,2,3,4,5,6,8,9,7]){
 run('tab='+i+';dashboard()')
 const aside=html.split('</aside>')[0]
 assert.deepEqual([...aside.matchAll(/data-a="tab:(\d+)"/g)].map(m=>+m[1]),[0,1,3,10,5,7])
 if(i===1)assert.ok(html.includes('ฉบับร่าง')&&html.includes('ถังขยะ'))
 if(i===7)assert.ok(html.includes('ประวัติและกู้คืน'))
}
nodes['#otherSessions'].onclick()
nodes['#revokePassword'].value='test'
nodes['#revokeCancel'].onclick()
assert.equal(calls,0)
nodes['#otherSessions'].onclick()
const submit=()=>nodes['#revokeForm'].onsubmit({preventDefault(){}})
const field=nodes['#revokePassword']
field.value='incorrect'
await submit()
assert.equal(field.value,'')
assert.match(nodes['#revokeStatus'].textContent,/ไม่ถูกต้อง/)
assert.ok((await api('read',{token:b.token})).ok)
field.value=env.KDM_PASSWORD
await Promise.all([submit(),submit()])
assert.equal(calls,2)
assert.equal(field.value,'')
assert.equal((await api('read',{token:b.token})).error,'EXPIRED')
assert.ok((await run("api('read')")).ok)
assert.equal(message,'ออกจากระบบที่อื่นแล้ว')
assert.ok(nodes['#otherSessions'])
nodes['#otherSessions'].onclick()
nodes['#revokePassword'].value=env.KDM_PASSWORD
await submit()
assert.equal(message,'ไม่มีการเข้าสู่ระบบอื่น')
await api('logout',{token:a.token})
nodes['#otherSessions'].onclick()
nodes['#revokePassword'].value=env.KDM_PASSWORD
await submit()
assert.equal(run('admin'),false)
assert.equal(run('session'),'')
assert.equal(context.dlg.open,false)
console.log('PASS V5 teacher manager + SQLite Worker: menus, cancellation, wrong password, double submit, revocation, no other sessions and expiry')
// Revocation must not proceed if the caller signs out before the transaction.
const caller=await login(),survivor=await login()
const batch=DB.batch
DB.batch=async statements=>{
 DB.batch=batch
 const key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.KDM_PASSWORD+'\n'+caller.token))
 sql.prepare('DELETE FROM sessions WHERE key=?').run(Buffer.from(key).toString('hex'))
 return batch(statements)
}
assert.equal((await api('revokeSessions',{token:caller.token,password:env.KDM_PASSWORD})).error,'EXPIRED')
assert.ok((await api('read',{token:survivor.token})).ok)
console.log('PASS V5 stale session cannot revoke a newer login')
