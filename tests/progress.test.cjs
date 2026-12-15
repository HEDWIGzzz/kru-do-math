const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
const base='https://hedwigzzz.github.io/kru-do-math/';
function memory(data=new Map()) {
  return {setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k),
    key:i=>[...data.keys()][i], get length(){return data.size}};
}
function progress(path,localStorage) {
  return vm.runInNewContext(read('assets/progress.js')+'\nwindow.KruProgress',
    {window:{},URL,location:{href:base+path},localStorage});
}
test('lab modes share IDs across old and new links and stay independent',()=>{
  const storage=memory();
  const home=progress('index.html?tab=1',storage);
  const lab=progress('3d-function.html?view=mapping',storage);
  const ids=['vertical','mapping','3d'].map(v=>home.identify('3d-function.html?view='+v+'#library?tab=1'));
  assert.deepEqual(ids,['vertical','mapping','3d']);
  assert.equal(home.identify('3d-function.html?activity=surface'),ids[2]);
  assert.equal(home.identify('3d-function.html'),ids[0]);
  assert.equal(home.summary(ids),'');
  assert.equal(lab.visit('mapping'),true);
  assert.equal(lab.visit('unknown'),false);
  assert.equal(home.summary([ids[1]]),'ดูแล้ว');
  assert.equal(home.summary([ids[2]]),'');
  lab.visit('surface');
  assert.match(home.summary(ids),/2\/3/);
});
test('latest score survives link changes without retaining the endpoint or affecting bookmarks',()=>{
  const data=new Map([['kru-do-math:library:saved','["m4-functions"]']]);
  const storage=memory(data);
  const home=progress('',storage);
  const sheet=progress('worksheet.html?mode=student&endpoint=https://example.org/private&exp=100',storage);
  const id=home.identify('worksheet.html?mode=student');
  assert.equal(home.opened('worksheet.html?mode=student'),false);
  assert.equal(home.summary([id]),'');
  sheet.complete(0,10);
  assert.equal(home.summary([id]),'ทำแล้ว • 0/10');
  sheet.complete(8,10);
  for(const bad of [NaN,-1,8.7,11,'9']) assert.equal(sheet.complete(bad,10),false);
  assert.equal(home.summary([id]),'ทำแล้ว • 8/10');
  assert.equal(home.opened('https://example.org/private'),true);
  assert.doesNotMatch(JSON.stringify([...data]),/private|student|endpoint/);
  assert.equal(home.has(),true);
  assert.equal(home.clear(),true);
  assert.equal(home.has(),false);
  assert.equal(data.size,1);
  assert.ok(data.has('kru-do-math:library:saved'));
});
test('storage errors and corrupted scores leave activities usable',()=>{
  const blocked=progress('index.html',new Proxy({},{get(){throw Error('blocked')}}));
  assert.equal(blocked.has(),false);
  assert.equal(blocked.visit('graph'),false);
  assert.equal(blocked.complete(5,10),false);
  assert.equal(blocked.summary(['vertical']),'');
  const data=new Map();
  const api=progress('index.html',memory(data));
  api.complete(8,10);
  for(const value of ['broken','{"at":123,"score":20,"total":10}']){
    data.set([...data.keys()][0],value);
    assert.equal(api.summary([api.identify('worksheet.html')]),'');
  }
});
const api=vm.runInNewContext(read('assets/vendor/qrcode.js')+'\n'+read('assets/qr.js')+'\nwindow.KruQR',{window:{},URL});
test('QR SVG keeps four quiet modules and supports long student URLs without embedding text',()=>{
  const urls=JSON.parse(read('assets/catalog.json'))[0].resources.map(r=>base+r.url);
  urls.push(urls[3]+'&endpoint='+encodeURIComponent('https://script.google.com/macros/s/'+'X'.repeat(114)+'/exec')+'&exp=1893456000000');
  const codes=urls.map(url=>api.encode(url));
  assert.equal(new Set(codes).size,urls.length);
  for(const svg of codes) {
    const size=Number(svg.match(/viewBox="0 0 (\d+) /)[1]);
    assert.ok(size>=29 && (size-29)%4===0);
    assert.match(svg,/fill="white"/);
    assert.doesNotMatch(svg,/script\.google|endpoint|<script|https:\/\//);
    for(const [,x,y] of svg.matchAll(/M(\d+),(\d+)l/g)) {
      assert.ok(+x>=4 && +y>=4 && +x<size-4 && +y<size-4);
    }
  }
  for(const url of ['file:///worksheet.html','javascript:void(0)','https://user@example.org/'])
    assert.throws(()=>api.encode(url));
});
test('worksheet QR uses the displayed student link and blocks unsaved or expired distribution',()=>{
  const source=read('worksheet.html');
  const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
  const nodes=new Map();
  const $=id=>{
    if(!nodes.has(id)) nodes.set(id,{value:'',checked:false,classList:{toggle(){}}});
    return nodes.get(id);
  };
  const context=vm.createContext({$,location:{protocol:'https:'},window:{location:{href:base+'worksheet.html?mode=teacher#library?tab=2'},
    KruQR:{present:items=>links.push(items[0].url)}},Worksheet:{title:'test'},URL,URLSearchParams,scriptUrl:'',expireAtMs:null});
  const links=[];
  vm.runInContext(section('function buildStudentLink()', 'function formatRemaining(')+
    section('function refreshShare()', "      $('input-script-url').oninput")+
    section("$('btn-student-qr').onclick =", "document.getElementById('btn-copy-student-link').addEventListener"),context);
  const open=()=>$('btn-student-qr').onclick();
  open();
  assert.equal(links[0],base+'worksheet.html?mode=student');
  $('input-script-url').value='https://script.google.com/macros/s/TEST/exec';
  open();
  assert.equal(links.length,1);
  context.scriptUrl=$('input-script-url').value;
  $('chk-enable-expire').checked=true;
  for (const deadline of [Date.now()-10000,Date.now()+3600000]) {
    context.expireAtMs=deadline;
    $('input-expire-at').value=context.toDatetimeLocalValue(deadline);
    open();
  }
  assert.equal(links.length,2);
  assert.equal(links[1],$('student-link-output').value);
  assert.equal(new URL(links[1]).searchParams.get('endpoint'),context.scriptUrl);
  assert.equal(new URL(links[1]).searchParams.get('exp'),String(context.expireAtMs));
  context.location.protocol='file:';
  open();
  assert.equal(links.length,2);
});

test('the second worksheet and quiz never overwrite the original score or retain return filters',()=>{
  const storage=memory(), home=progress('',storage);
  const second='media-graph-practice.html?mode=student';
  const quiz='media-quiz.html';
  const pages=['worksheet.html?mode=student',second,quiz,'media-circle.html'];
  const ids=pages.map(url=>home.identify(url));
  assert.equal(home.opened(second),false);
  assert.equal(home.opened(quiz),false);
  assert.equal(home.opened('media-circle.html#library?grade=3'),true);
  home.complete(9,10);
  home.complete(7,10,ids[1]);
  home.complete(14,20,ids[2]);
  home.opened(second+'#library?tab=2');
  assert.deepEqual(ids.map(id=>home.summary([id])),['ทำแล้ว • 9/10','ทำแล้ว • 7/10','ทำแล้ว • 14/20','ดูแล้ว']);
  assert.equal(home.summary(ids),'ทำกิจกรรมแล้ว 4/4');
});
