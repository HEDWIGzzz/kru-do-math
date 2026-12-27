import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const sql=new DatabaseSync(':memory:');
const DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
function make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const r=sql.prepare(q).run(...args);return {meta:{changes:Number(r.changes)}}}}}
const env={DB,KDM_PASSWORD:'TEST ONLY mock secret 1234'};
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
v=await api('begin',{id:'test-task',room:'4/1',code:'T01'});assert.equal(v.ok,true);assert.equal(v.items[0].key,undefined);
let ticket=v.token;v=await api('submit',{ticket,answers:['1/2']});assert.equal(v.score,1);
assert.equal((await api('submit',{ticket,answers:['0']})).score,1);
v=await api('scores',{token});assert.equal(v.scores.length,1);assert.equal(v.scores[0].score,1);
const exam={...task,id:'circle-m3-20',url:task.url+'2'}
v=await api('read',{token})
assert.equal((await api('save',{token,rev:v.rev,rows:[exam,...v.rows]})).ok,true)
const who={id:exam.id,room:'ม.3/1',code:'07'}
assert.equal((await api('begin',who)).error,'INPUT')
const start=await api('begin',{...who,studentName:'ตัวอย่าง ทดสอบ'})
assert.equal(start.ok,true)
assert.equal((await api('submit',{ticket:start.token,answers:['1/2']})).score,1)
assert.equal((await api('scores',{token})).scores.find(x=>x.id===exam.id).studentName,'ตัวอย่าง ทดสอบ')
assert.equal(JSON.stringify(await api('catalog')).includes('ตัวอย่าง ทดสอบ'),false)
const config={topic:'all',count:20,time:30,leaves:3,sec:15,review:1}
const {link}=await api('circleLink',{token,config})
assert.ok(link)
assert.equal((await api('circleBank')).ok,false)
assert.equal((await api('circleConfig',{link})).cfg.count,20)
const bank=(await api('circleBank',{token})).bank
const expected=[90,112/2,38,180,41*2,90-32,180-74,(360-96)/2,(180-2*37)/2,2*(180-10)/5,18/2,2*Math.sqrt(169-25),Math.sqrt(100-64),2*Math.hypot(9,12),Math.sqrt(625-400)+Math.sqrt(625-576),90,Math.sqrt(289-64),(18-2)/2,180-104,(180-84)/2]
bank.forEach((q,i)=>{assert.equal(new Set(q.options).size,4);assert.equal(parseFloat(q.options[q.key]),expected[i])})
for(const count of [5,10,15,20]){
 const l=(await api('circleLink',{token,config:{...config,count}})).link
 const run=await api('begin',{...who,circle:2,link:l,studentName:'ทดสอบ'})
 assert.equal(run.items.length,count)
 assert.ok(!run.items.some(x=>x.why||x.key!=null))
 const answers=run.items.map(q=>String(q.options.findIndex(x=>parseFloat(x)===expected[q.fig-1])))
 const fin=await api('submit',{ticket:run.token,answers,leaveCount:3,totalAwaySeconds:5})
 assert.equal(fin.score,count);assert.equal(fin.review.length,count)
}
assert.equal((await api('scores',{token})).scores.filter(x=>x.leaveCount===3).length,4)
assert.equal((await api('logout',{token})).ok,true);assert.equal((await api('read',{token})).error,'EXPIRED');
console.log('PASS 124 resources / login / unauthorized / origin / save / conflict / restore / hidden keys / scoring / replay / logout');
