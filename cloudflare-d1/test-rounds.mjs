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
const future=await createRoom({opens:Date.now()+60000})
await deny('begin',{...who,link:future},'CLOSED')
const link=await createRoom({room:'ม.3/1'})
assert.equal((await api('resolveRound',{id:task.id,code:link.slice(0,8)})).link,link)
await deny('begin',{...who,room:'ม.3/2',link},'ROOM')
await deny('begin',{...who,id:'circle-m3-20',circle:2,link},'CLOSED')
const starts=await Promise.all([api('begin',{...who,link}),api('begin',{...who,link,room:'ม๓/๑',code:'01'})])
assert.equal(starts.filter(x=>x.ok).length,1)
assert.equal(starts.filter(x=>x.error==='ATTEMPTS').length,1)
const ticket=starts.find(x=>x.ok).token
const ref=(await api('watchRound',{token,link})).people[0].ref
assert.ok((await api('extendExam',{link,token,ref,minutes:5})).ok)
assert.ok((await api('examClock',{ticket})).remaining>590000)
assert.ok((await api('grantRetry',{token,link,ref})).ok)
await deny('grantRetry',{token,link,ref},'CONFLICT')
assert.ok((await api('begin',{...who,link})).ok)
assert.ok((await api('closeRound',{token,link})).ok)
await deny('begin',{...who,code:'2',link},'CLOSED')
assert.equal((await api('submit',{ticket,answers:['2']})).score,1)
const stale=await createRoom({})
task.task.minutes=10
assert.ok((await api('save',{token,rev:2,rows})).ok)
await deny('begin',{...who,link:stale},'CLOSED')
console.log('PASS Phase 6 gate, permissions, schedule, room, duplicate race, retry, extension, manual close, submit, worksheet and version')
