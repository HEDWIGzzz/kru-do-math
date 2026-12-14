const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const catalog = vm.runInNewContext(source('assets/catalog.js')+'\nCatalog',{URL});
const live = JSON.parse(source('assets/catalog.json'));
const functions = live.find(s=>s.id==='m4-functions');
const demo = {id:'unit',name:'เซต',cover:'sets',grade:4,course:2,term:1,resources:[
  {name:'แผนภาพเวนน์',type:'สไลด์',url:'https://example.org/lesson'},
  {name:'ทบทวน',type:'ใบงาน PDF',url:'https://example.org/task.pdf'}
]};
const library = [functions,demo];
const results = query => catalog.filter(library,query);

test('published topics have valid resources, illustrations and local destinations',()=>{
  catalog.validate(live);
  const art=source('assets/covers.js');
  for (const name of Object.keys(catalog.covers)) assert.ok(art.includes(name+':['),name);
  for(const s of live) for(const r of s.resources){
    const link = new URL(r.url,'https://local.invalid/');
    if(link.host==='local.invalid') assert.ok(fs.existsSync(path.join(__dirname,'..',decodeURIComponent(link.pathname))));
  }
});
test('lesson search groups items and separates the worksheet from interactive activities',()=>{
  assert.equal(results({query:'ม4 ฟังก์ชัน'}).length,1);
  assert.equal(results({tab:1,query:'จับคู่'})[0].r.url,'3d-function.html?activity=mapping');
  assert.equal(results({tab:1,query:'พื้นผิว'})[0].r.url,'3d-function.html?activity=surface');
  assert.equal(results({tab:2,query:'กราฟใด'})[0].r.url,'worksheet.html?mode=student');
  assert.equal(results({tab:1,query:'ใบงาน PDF'}).length,0);
});
test('grade, semester, course, sort and saved sets combine',()=>{
  assert.equal(results({grade:1}).length,0);
  assert.equal(results({grade:4,course:2,term:1})[0].s,demo);
  assert.equal(results({order:1})[0].s,demo);
  assert.equal(results({tab:2,bookmarks:new Set(['unit'])})[0].r.type,'ใบงาน PDF');
  assert.equal(results({bookmarks:new Set()}).length,0);
});
test('invalid or duplicate links, IDs and empty topics cannot be exported',()=>{
  assert.equal(catalog.validUrl('materials/grade4/ใบงาน-1.pdf'),true);
  assert.equal(catalog.validUrl('worksheet.html?mode=teacher'),false);
  assert.equal(catalog.validUrl('file:///worksheet.html'),false);
  assert.equal(catalog.validUrl('http://example.org'),false);
  assert.throws(()=>catalog.validate([demo,demo]));
  assert.throws(()=>catalog.validate([{...demo,resources:[]}]));
  assert.throws(()=>catalog.validate([{...demo,resources:[demo.resources[0],demo.resources[0]]}]));
});
test('one draft is merged with the latest catalog without replacing unrelated sets or stale edits',()=>{
  const item={...demo,name:'พื้นฐานเซต'};
  const updated=catalog.combine(library,{base:demo,item});
  assert.equal(updated.length,2);
  assert.equal(updated[0],item);
  assert.equal(updated[1],functions);
  assert.equal(library[1],demo);
  assert.throws(()=>catalog.combine(updated,{base:demo,item}));
  assert.throws(()=>catalog.combine(library,{base:null,item}));
  assert.equal(catalog.combine([functions],{base:null,item}).length,2);
});
