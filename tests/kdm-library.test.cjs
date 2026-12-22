const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const project=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(project,name),'utf8');
const site='https://hedwigzzz.github.io/kru-do-math/';
function library(){
 const env={URL,URLSearchParams,TextDecoder,crypto:require("node:crypto").webcrypto,location:new URL(site),document:{querySelector:()=>null,documentElement:{}},window:{}};
 const js=read('assets/kdm/library.js').replace('\ninitLibrary();','\nglobalThis.rules={parseRoute,browserRoute,libraryTitle,cleanState,searchItems,canonical,ROOTS,CATALOG,SNAPSHOT,parseIndexFile,folderZips};');
 vm.runInNewContext(['m2/routes','catalog','gallery'].map(name=>read('assets/'+name+'.js')).join(';\n')+';\n'+js,env);
 return env.rules;
}
const api=library();
test('M.3 circle activity and locked exam are searchable separately and share the student URL',()=>{
 const matches=api.searchItems(api.cleanState('all',{grade:'3',term:2,tab:2,q:'ข้อสอบวงกลม'}));
 assert.equal(matches.length,1);
 const {s,idx}=matches[0];
 assert.equal(s.id,'m3-circle');
 assert.equal(s.items[0].url,'media-circle.html');
 assert.equal(s.items[idx].type,'แบบทดสอบ');
 assert.equal(api.canonical(s,idx),site+'circle_exam_m3.html?student=1&topic=all&count=20&time=30&leaves=3&sec=15&review=1');
 assert.equal(api.searchItems(api.cleanState('all',{grade:'3',tab:1,q:'ข้อสอบวงกลม'})).length,0);
});
test('Every grade chip opens a shareable index.html query and resolves to the same grade',()=>{
 for(const grade of api.ROOTS){
  const route=api.browserRoute(api.cleanState('all',{grade}),new URL(site));
  assert.equal(route,'/kru-do-math/index.html?grade='+grade);
  const parsed=api.parseRoute(new URL(route,site));
  assert.equal(parsed.grade,grade);assert.equal(parsed.mode,'all');
  const hits=api.searchItems(parsed);
  assert(hits.length>0);assert(hits.every(({s})=>s.grade===grade));
 }
 assert.equal(api.ROOTS.length,12);
});
test('The original P6 bookmark opens ten separate lessons in chapter order',()=>{
 const route=api.parseRoute(new URL(site+'index.html?grade=p6'));
 assert.equal(api.libraryTitle(route),'คลังสื่อ ป.6');
 const sets=api.searchItems(route);
 assert.deepEqual(Array.from(sets,x=>x.s.id),Array.from({length:10},(_,i)=>'p6-'+String(i+1).padStart(2,'0')));
 for(const term of [1,2])assert.equal(api.searchItems({...route,term}).length,5);
 assert.equal(api.searchItems({...route,q:'วงกลม'})[0].s.id,'p6-08');
 assert.equal(api.browserRoute(api.cleanState('home'),new URL(site+'index.html?grade=p6')),'/kru-do-math/index.html');
});
test('Legacy library hashes, tabs and deep links stay compatible',()=>{
 for(const part of ['index.html?tab=1&grade=p6','#/library?grade=p6&tab=1','?grade=p6&tab=1']){
  const a=api.parseRoute(new URL(part,site));assert.equal(api.searchItems(a).length,10);
 }
 const route=api.parseRoute(new URL('?set=m3-circle',site));assert.equal(route.mode,'detail');assert.equal(route.set,'m3-circle');
 assert.equal(api.parseRoute(new URL('index.html?grade=other',site)).grade,'');
 assert.equal(api.searchItems(api.cleanState('all',{q:'ม.3 เทอม 2'})).length,5);
});
test('The public page has no private snapshot and all local destinations are packaged',()=>{
 assert.equal(api.SNAPSHOT,null);
 assert(!read('assets/kdm/library.js').includes('https://drive.google.com/file/d/1'));
 for(const set of api.CATALOG)for(const item of set.items)for(const url of [item.url,item.practice].filter(Boolean)){
   if(/^https:\/\//.test(url))continue;
   assert(fs.statSync(path.join(project,url.split('?')[0])).size>0);
 }
 const legacy=read('classic.html');
 assert.ok(legacy.includes('location.replace("index.html"+location.search+location.hash)'));
 assert(!legacy.includes('assets/home.js'));
 assert.ok(read('index.html').includes('assets/kdm/manager.js'));
 for(const file of ['index.html','assets/kdm/library.js'])assert(!read(file).includes('classic.html'));
});

test('Only a registered teacher index can be opened. Invalid JSON, modified snapshots, and large files are rejected',async()=>{
 await assert.rejects(api.parseIndexFile(new Blob(['{"files":[{"title":"fake"}]}'])),/INDEX/);
 await assert.rejects(api.parseIndexFile({size:1048577,arrayBuffer(){throw Error('must not read large file')}}),/INDEX/);
 await assert.rejects(api.parseIndexFile(new Blob([])),/INDEX/);
});
test('Reading a synced folder ignores subfolders, sheets and unrelated ZIPs',async()=>{
 const calls=[];
 const folder={async *values(){
  for(const [kind,name] of [['directory','kru_do_math_p4_all.zip'],['file','unrelated.zip'],['file','results.gsheet'],['file','kru_do_math_p6_all.zip']]){
   yield {name,kind,getFile(){calls.push(name);return {name,size:512}}}
  }
 }};
 const result=await api.folderZips(folder);
 assert.equal(result.length,1);assert.deepEqual(calls,['kru_do_math_p6_all.zip']);
 await assert.rejects(api.folderZips(folder,()=>false),/CANCEL/);
});
test('Refuse excess archive batches before opening ZIP bodies',async()=>{
 const folder={async *values(){
  for(let i=0;i<42;i++)yield {kind:'file',name:'kru_do_math_test_'+i+'.zip',getFile(){return {size:512}}}
 }};
 await assert.rejects(api.folderZips(folder),/LIMIT/);
});

