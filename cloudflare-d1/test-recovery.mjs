import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');
const DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
function make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const st=sql.prepare(q);if(st.columns().length)return {results:st.all(...args)};const r=st.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}}
const env={DB,KDM_PASSWORD:crypto.randomUUID()};
const api=async(action,d={},origin='https://hedwigzzz.github.io')=>(await worker.fetch(new Request('https://test.workers.dev/api',{method:'POST',headers:{Origin:origin},body:JSON.stringify({action,...d})}),env)).json();
const actor=await api('login',{password:env.KDM_PASSWORD})
const token=actor.token
const task={id:'new-exam',g:'3',k:2,term:1,t:'ทดสอบ',p:'quiz',url:'https://example.test/test',task:{minutes:5,shuffle:false,mix:false,reveal:false,items:[{text:'1+1',points:1,options:[],key:'2',why:'sum'}]}}
const sheet={...task,id:'sheet',k:1,url:'https://example.test/sheet'}
const rows=[...actor.rows,task,sheet]
assert.ok((await api('save',{token,rev:1,rows})).ok)
const who={id:task.id,room:'ม.3/1',code:'1',studentName:'ทดสอบ'}
const deny=async(action,d,error)=>assert.equal((await api(action,d)).error,error,action+' '+error)
for(const name of ['openExam','watchRound','grantRetry','extendExam','examRounds','closeRound'])await deny(name,{},'EXPIRED')
assert.ok((await api('begin',{...who,id:sheet.id})).ok)
await deny('begin',who,'CLOSED')
const createRoom=async opt=>(await api('openExam',{token,id:task.id,...opt})).link
const link=await createRoom({})
const {token:ticket}=await api('begin',{...who,link})
const d={ticket,link,id:task.id,answers:['2'],pos:0,flags:[0],seq:2,leaveCount:1,totalAwaySeconds:4}
await deny('checkpoint',{...d,link:'x'.repeat(72)},'TICKET')
await deny('checkpoint',{...d,answers:[]},'INPUT')
assert.equal((await api('checkpoint',d)).seq,2)
assert.equal((await api('checkpoint',{...d,seq:1,answers:['3']})).seq,2)
const a=await api('resumeExam',d)
assert.equal(a.saved.answers[0],'2')
assert.equal(a.saved.leaveCount,1)
assert.ok(!('key' in a.items[0])&&!('why' in a.items[0]))
const clock=Date.now
Date.now=()=>clock()+400000
await deny('checkpoint',{...d,seq:3},'LATE')
assert.ok((await api('resumeExam',d)).expired)
const result=await api('submit',{ticket,answers:['3']})
assert.equal(result.score,1);assert.ok(result.fromCheckpoint)
assert.deepEqual(result,await api('submit',{ticket,answers:['4']}))
await deny('resumeExam',d,'TICKET')
Date.now=clock
console.log('PASS ticket binding, sequence, resume, expiry, server snapshot and duplicate submission')
