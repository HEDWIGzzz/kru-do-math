import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
const DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
function make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const st=sql.prepare(q);if(st.columns().length)return {results:st.all(...args)};const r=st.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}}
const env={DB,KDM_PASSWORD:crypto.randomUUID()};
const api=async(action,d={},origin='https://hedwigzzz.github.io')=>(await worker.fetch(new Request('https://test.workers.dev/api',{method:'POST',headers:{Origin:origin},body:JSON.stringify({action,...d})}),env)).json();
const password=env.KDM_PASSWORD,{token}=await api('login',{password})
const id='a'.repeat(64),live='b'.repeat(64)
const payload=JSON.stringify({id:'demo',room:'ม.3/1',title:'สอบ',studentName:'ทดสอบ',done:100,result:{score:1,total:1}})
sql.prepare('INSERT INTO attempts VALUES(?,?,?)').run(id,payload,100)
sql.prepare('INSERT INTO attempts VALUES(?,?,?)').run(live,'{"id":"demo","end":1}',0)
sql.prepare('INSERT INTO answer_rows VALUES(?,?,?)').run(id,0,'{"correct":true}')
const base={token,group:crypto.randomUUID(),parts:1,index:0}
assert.equal((await api('archiveScores',{...base,ids:[live]})).error,'CONFLICT')
assert.equal((await api('archiveScores',{...base,token:'',ids:[id]})).error,'EXPIRED')
const {part}=await api('archiveScores',{...base,ids:[id]})
assert.ok(part&&!part.includes('ทดสอบ'))
const data={...base,part}
assert.equal((await api('inspectScores',data)).missing,0)
for(const change of [{part:'X'+part.slice(3)},{group:crypto.randomUUID()},{parts:2,index:1}]){
 assert.equal((await api('inspectScores',{...data,...change})).error,'ARCHIVE')
}
assert.equal((await api('allowRecovery',{...base,password:'bad',confirm:true})).error,'LOGIN')
const {plan}=await api('planDelete',{token,scope:{type:'ids',ids:[id]}})
assert.equal((await api('confirmDelete',{token,password,plan,confirm:true})).deleted,1)
assert.equal((await api('inspectScores',data)).missing,1)
assert.equal((await api('restoreScores',data)).ok,false)
const {permit}=await api('allowRecovery',{...base,password,confirm:true})
const other=await api('login',{password})
assert.equal((await api('restoreScores',{...data,permit,token:other.token})).ok,false)
assert.equal((await api('restoreScores',{...data,permit})).restored,1)
assert.equal((await api('restoreScores',{...data,permit})).restored,0)
assert.equal(sql.prepare('SELECT payload FROM attempts WHERE key=?').get(id).payload,payload)
assert.equal(sql.prepare('SELECT detail FROM answer_rows').get().detail,'{"correct":true}')
sql.exec("UPDATE answer_rows SET detail='{}'")
assert.equal((await api('inspectScores',data)).error,'CONFLICT')
sql.exec("INSERT INTO limits VALUES('old',1,1)")
assert.equal((await api('clearExpired',{token})).ok,false)
assert.ok((await api('clearExpired',{token,confirm:true})).removed>=1)
const info=await api('storageInfo',{token})
assert.equal(info.pending,1);assert.equal(info.expired,1)
console.log('PASS archive, scope, integrity, reauth, recovery, conflict, cleanup')
