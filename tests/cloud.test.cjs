const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
const endpoint='https://script.google.com/macros/s/TEST/exec';
const pin='012345';
const answers=['yes','no','yes','no','yes','no','yes','no','B','C'];
const attempt={action:'submit',worksheetId:'m4-functions-graph',studentName:'นักเรียน "ทดสอบ", ก',
  classRoom:'ม.4/2',studentNo:'09',score:0,answers};

function mockServices(pin) {
  const props=new Map([['TEACHER_PIN',pin]]);
  const tables={};
  let held=false,id=0;
  function insertSheet(name) {
    const rows=[];
    tables[name]={rows,getLastRow:()=>rows.length,setFrozenRows(){},deleteRow:i=>rows.splice(i-1,1),
      getRange(r,c,n,m) {
        return {
          setNumberFormat(){return this},
          getValues:()=>rows.slice(r-1,r-1+n).map(row=>row.slice(c-1,c-1+m)),
          setValues(data) {
            if (data.length!==n || data.some(row=>row.length!==m)) throw Error('range');
            data.forEach((row,i)=>{rows[r-1+i]=row.map(v=>typeof v==='string'?v.replace(/^'/,''):v)});
          }
        };
      }};
    return tables[name];
  }
  const book={getId:()=>'test',getSheetByName:name=>tables[name],insertSheet};
  return {
    tables,Utilities:{getUuid:()=>'row-'+(++id)},
    LockService:{getScriptLock:()=>({tryLock(){if (held) return false;held=true;return true},releaseLock(){held=false}})},
    SpreadsheetApp:{getActiveSpreadsheet:()=>book,openById:()=>book,flush(){}},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:data=>({setMimeType:()=>JSON.parse(data)})}
  };
}

function server() {
  const context=mockServices(pin);
  vm.runInNewContext(read('Code.gs'),context);
  context.setup();
  return {...context,get:action=>context.doGet({parameter:{action}}),
    post:body=>context.doPost({postData:{contents:JSON.stringify(body)}})};
}
function client(fetch,url=endpoint) {
  return vm.runInNewContext(read('assets/catalog.js')+'\n'+read('assets/cloud.js')+'\nCloud',
    {window:{KruSheetsUrl:url},fetch,URL,setTimeout,clearTimeout,AbortController});
}
const response=data=>({ok:true,json:async()=>data});
test('setup preserves existing sheets, rejects header drift, keeps only the catalog public',()=>{
  const s=server();
  s.setup();
  assert.equal(s.get().resources.length,122);
  assert.equal(s.get('scores').ok,false);
  assert.equal(s.post(attempt).ok,true);
  assert.doesNotMatch(JSON.stringify(s.get()),/นักเรียน|submissions|012345/);
  assert.equal(s.tables.resources.rows[0].join(),'id,title,grade,term,subject,unit,type,url,description,tags,pinned,updatedAt');
  assert.equal(s.tables.submissions.rows[0].join(),'timestamp,studentName,classRoom,studentNo,worksheetId,score,total,answersJson');
  s.tables.resources.rows[0][0]='other';
  assert.throws(()=>s.setup(),/HEADER/);
  assert.equal(s.get().error,'HEADER');
});
test('every private operation needs PIN and excess failures are throttled',()=>{
  const s=server();
  for(const action of ['login','scores','create','update','delete']) assert.equal(s.post({action,pin:'wrong'}).error,'PIN');
  assert.equal(s.post({action:'login',pin}).error,'WAIT');
  assert.equal(s.get().resources.length,122);
  assert.equal(s.post(attempt).score,10);
});
test('browser API to Apps Script CRUD preserves deep links, rejects duplicates and stale edits',async()=>{
  const s=server();
  const api=client(async(url,options)=>{
    assert.equal(url,endpoint);
    assert.equal(options.method,'POST');
    assert.match(options.headers['Content-Type'],/^text\/plain/);
    return response(s.post(JSON.parse(options.body)));
  });
  const rows=await api.request('login',{pin});
  const sets=api.catalog(rows);
  assert.equal(sets[0].id,'m4-functions');
  const initial=JSON.parse(read('assets/catalog.json'))[0];
  for (const [i,r] of initial.resources.entries()) {
    for (const k of Object.keys(r)) assert.equal(sets[0].resources[i][k],r[k]);
  }
  const resource={...rows[0],grade:3,unit:'วงกลม',pinned:true,url:'https://example.org/lesson'};
  const created=await api.request('create',{pin,resource});
  assert.equal(api.catalog(created)[0].grade,3);
  const added=created.at(-1);
  const update={id:added.id,updatedAt:added.updatedAt,pin,resource:{...resource,title:'=1+1'}};
  const edited=(await api.request('update',update)).at(-1);
  assert.equal(edited.title,'=1+1');
  assert.equal(s.get().resources.at(-1).title,'=1+1');
  await assert.rejects(api.request('create',{pin,resource}),/ซ้ำ|มีลิงก์/);
  await assert.rejects(api.request('create',{pin,resource:{...resource,url:'javascript:void(0)'}}));
  await assert.rejects(api.request('delete',update),/เปลี่ยน/);
  assert.equal((await api.request('delete',{...update,updatedAt:edited.updatedAt})).length,122);
  assert.equal(s.get().resources.length,122);
});
test('grade from actual answers, reject duplicates, export Thai CSV and re-import into item analysis',async()=>{
  const s=server();
  const api=client(async(url,options)=>response(s.post(JSON.parse(options.body))));
  const result=s.post({...attempt,answers:[...answers.slice(0,9),'D']});
  assert.equal(result.score,9);
  assert.equal(s.post({...attempt,studentNo:9}).error,'ALREADY');
  assert.equal(s.post({...attempt,studentNo:10,answers:[]}).ok,false);
  assert.equal(s.post({...attempt,studentNo:10,studentName:'=1+1'}).ok,false);
  const data=await api.request('scores',{pin});
  assert.equal(data.length,1);
  const csv=api.csv(data);
  assert.equal(csv[0],'\uFEFF');
  const worksheet=vm.runInNewContext(read('worksheet.html').match(/<script id="worksheet-rules">([\s\S]+?)<\/script>/)[1]+'\nWorksheet',{URL});
  const imported=worksheet.parse(csv,answers);
  assert.equal(imported.records[0].name,attempt.studentName);
  assert.equal(imported.records[0].score,9);
  assert.equal(imported.records[0].details[9],'D(0)');
  assert.match(api.csv([{studentName:'   =1+1'}]),/"'   =1\+1"/);
});
test('cache paints synchronously, empty response wins and delayed reads cannot undo a write',async()=>{
  const s=server(), saved=[],draws=[];
  let resolve;
  const api=client(()=>new Promise(done=>{resolve=done}));
  const source=api.source({read:key=>key.endsWith(endpoint)?s.get().resources:null,
    save:(key,rows)=>saved.push(rows),load:()=>{throw Error('unneeded')},
    display:sets=>draws.push(sets.length),status(){}});
  const refresh=source.refresh();
  assert.deepEqual(draws,[116]);
  resolve(response({ok:true,resources:[]}));
  await refresh;
  assert.deepEqual(draws,[116,0]);
  assert.deepEqual(saved,[[]]);
  const stale=source.refresh();
  source.publish([]);
  resolve(response(s.get()));
  await stale;
  assert.deepEqual(draws,[116,0,116,0]);
});
test('unconfigured, offline and invalid remote catalog fall back without losing existing data',async()=>{
  const rows=server().get().resources;
  for (const [url,cached,expected] of [['',null,0],[endpoint,rows,0],[endpoint,[{}],1]]) {
    let loaded=0,requests=0,last;
    const api=client(async()=>{requests++;if(cached===rows) throw Error('offline');return response({ok:true,resources:[{}]})},url);
    const source=api.source({read:()=>cached,save:()=>assert.fail('must not overwrite cache'),
      load:async()=>{loaded++;return JSON.parse(read('assets/catalog.json'))},status(){},display:sets=>{last=sets}});
    await source.refresh();
    assert.equal(requests,url?1:0);
    assert.equal(loaded,url?expected:1);
    assert.equal(last[0].id,'m4-functions');
  }
});

test('upgrade a four-row sheet twice, preserve teacher changes and retain set IDs for saved topics',()=>{
  const s=server();
  const rows=s.tables.resources.rows;
  rows.splice(5);
  rows[1][1]='บทของครู';
  s.addLibraryMedia();
  s.addLibraryMedia();
  assert.equal(rows.length,123);
  assert.equal(rows[1][1],'บทของครู');
  const live=JSON.parse(read('assets/catalog.json'));
  const remote=client().catalog(s.get().resources);
  assert.equal(remote.length,live.length);
  for(const set of live) {
    const match=remote.find(x=>x.id===set.id);
    assert.equal(match.cover,set.cover);
    assert.equal(match.resources.length,set.resources.length);
    set.resources.forEach((item,i)=>{
      for(const key of ['url','type','cover','badge']) assert.equal(match.resources[i][key]||'',item[key]||'');
    });
  }
});

test('upgrade eleven existing activities without replacing chapter 2 or duplicating new rows',()=>{
  const s=server(),rows=s.tables.resources.rows;
  removeNewLessons(rows);
  for(let i=rows.length-1;i>0;i--){
    if([2,3].includes(rows[i][2]) && !['media-congruence','media-circle'].includes(rows[i][0])) rows.splice(i,1);
  }
  assert.equal(rows.length,12);
  const original=rows.find(row=>row[0]==='media-congruence');
  original[1]='บทที่ครูปรับเอง';
  s.addLibraryMedia();s.addLibraryMedia();
  assert.equal(rows.length,123);
  const sets=Array.from(client().catalog(s.get().resources)).filter(set=>set.grade===2);
  assert.deepEqual(sets.map(set=>set.id),JSON.parse(read('assets/catalog.json')).filter(set=>set.grade===2).map(set=>set.id));
  assert.equal(sets.find(set=>set.id==='m2-congruence').resources[0].name,'บทที่ครูปรับเอง');
});

test('upgrade the 15-activity sheet twice and keep the original circle lesson and title',()=>{
  const s=server(),rows=s.tables.resources.rows;
  removeNewLessons(rows);
  for(let i=rows.length-1;i>0;i--){
    if(rows[i][2]===3 && rows[i][0]!=='media-circle') rows.splice(i,1);
  }
  assert.equal(rows.length,16);
  rows.find(row=>row[0]==='media-circle')[1]='วงกลมของครู';
  s.addLibraryMedia();
  s.addLibraryMedia();
  assert.equal(rows.length,123);
  const grade3=Array.from(client().catalog(s.get().resources)).filter(set=>set.grade===3);
  assert.deepEqual(grade3.map(set=>set.id),JSON.parse(read('assets/catalog.json')).filter(set=>set.grade===3).map(set=>set.id));
  assert.equal(grade3.find(set=>set.id==='m3-circle').resources[0].name,'วงกลมของครู');
  assert.equal(grade3.find(set=>set.id==='m3-circle').resources[0].url,'media-circle.html');
});

function removeNewLessons(rows) {
  const {lessons,standalone}=vm.runInNewContext(read('assets/catalog.js')+'\nCatalog',{URL});
  const inserted=new Set(Object.values(lessons).map(row=>'media-'+row[5]+'.html'));
  for(let i=rows.length-1;i>0;i--) if(inserted.has(rows[i][7]) || Object.hasOwn(standalone,rows[i][0])) rows.splice(i,1);
}
test('upgrade a 19-activity catalog without replacing prior resources or creating duplicates',()=>{
  const s=server(),rows=s.tables.resources.rows;
  removeNewLessons(rows);
  assert.equal(rows.length,20);
  const before=JSON.stringify(rows);
  s.addLibraryMedia();
  s.addLibraryMedia();
  assert.equal(rows.length,123);
  assert.equal(JSON.stringify(rows.slice(0,20)),before);
  assert.equal(new Set(rows.slice(1).map(r=>r[7])).size,122);
  const sets=Array.from(client().catalog(s.get().resources));
  assert.equal(sets.length,116);
  assert.equal(sets.find(set=>set.id==='m4-functions').resources.length,6);
  assert.equal(sets.find(set=>set.id==='m5-complex').resources.length,2);
});
