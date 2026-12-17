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
  assert.equal(results({tab:1,query:'จับคู่'})[0].r.url,'3d-function.html?view=mapping');
  assert.equal(results({tab:1,query:'พื้นผิว'})[0].r.url,'3d-function.html?view=3d');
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

test('grade buttons count sets once per tab and activate on the first matching lesson',()=>{
  assert.deepEqual([...catalog.gradeCounts([functions],1)],[1,0,0,0,1,0,0]);
  assert.deepEqual([...catalog.gradeCounts([functions],2)],[1,0,0,0,1,0,0]);
  assert.equal(catalog.gradeCounts(library)[4],2);
  const mediaOnly={...demo,grade:5,resources:[demo.resources[0]]};
  assert.equal(catalog.gradeCounts([functions,mediaOnly],1)[5],1);
  assert.equal(catalog.gradeCounts([functions,mediaOnly],2)[5],0);
  assert.equal(catalog.gradeCounts([functions,{...demo,grade:5}],2)[5],1);
});

test('copy links keep the site directory and only the destination parameters',()=>{
  const base='https://example.org/kru-do-math/index.html?grade=4&tab=2&term=2#old';
  const share=r=>catalog.shareURL(base,functions,r);
  assert.equal(share(),'https://example.org/kru-do-math/?set=m4-functions');
  assert.equal(share({url:'3d-function.html?activity=surface'}),'https://example.org/kru-do-math/3d-function.html?activity=surface');
  assert.equal(share({url:'worksheet.html?mode=student'}),'https://example.org/kru-do-math/worksheet.html?mode=student');
  assert.equal(share(demo.resources[0]),demo.resources[0].url);
});

test('old drafts remain valid and descriptions and badges are searchable and bounded',()=>{
  catalog.validate([demo]);
  const withText=props=>[{...demo,description:'ทดสอบการค้นหาชุด',resources:[{...demo.resources[1],...props}]}];
  const sets=catalog.validate(withText({description:'ฝึกวาดแผนภาพ',badge:'12 ข้อ'}));
  for (const query of ['ฝึกวาด','12 ข้อ','ทดสอบการค้นหาชุด']) assert.equal(catalog.filter(sets,{query}).length,1);
  for (const props of [{description:1},{description:'x'.repeat(161)},{badge:'x'.repeat(61)}])
    assert.throws(()=>catalog.validate(withText(props)));
});

test('the three media cards and their share URLs use the same view and preserve studio compatibility',()=>{
  const base='https://example.org/kru-do-math/index.html?tab=1&grade=4&term=2&set=old#old';
  const media=functions.resources.filter(r=>catalog.kind(r)===1 && r.url.startsWith('3d-function.html'));
  assert.deepEqual(media.map(r=>r.url),['vertical','mapping','3d'].map(v=>'3d-function.html?view='+v));
  for(const r of media) {
    const href=catalog.destination(r.url);
    assert.ok(catalog.validUrl(href));
    assert.equal(catalog.destination(href),href);
    assert.ok(r.description.trim());
    const url=new URL(catalog.shareURL(base,functions,r));
    assert.equal(url.href,new URL(href,base).href);
    assert.equal(href,r.url);
    assert.deepEqual([...url.searchParams.keys()],['view']);
  }
  for(const view of ['invalid','3d&activity=mapping','3d&mode=teacher','constructor','vertical#x']){
    assert.equal(catalog.validUrl('3d-function.html?view='+view),false);
  }
  assert.equal(functions.resources.find(r=>catalog.kind(r)===2).badge,'10 ข้อ • ตรวจอัตโนมัติ');
});

test('teacher drafts may still contain legacy studio links',()=>{
  for(const path of ['3d-function.html','3d-function.html?activity=mapping','3d-function.html?activity=surface']){
    assert.ok(catalog.validUrl(path));
    assert.equal(catalog.destination(path),path);
  }
});
test('back links restore only supported filters and always stay on the same site',()=>{
  const links=[{},{}], callbacks=[];
  const document={documentElement:{dataset:{}},querySelectorAll:s=>s==='.back-library'?links:[],
    addEventListener:(event,fn)=>{if(event==='DOMContentLoaded') callbacks.push(fn)}};
  const hash='#library?tab=2&grade=4&term=1&course=2&order=9&q=test&mode=teacher&redirect=https://other.example/';
  const location={hash,href:'https://example.org/kru-do-math/worksheet.html?mode=student'+hash};
  vm.runInNewContext(source('assets/theme.js'),{document,location,URL,URLSearchParams});
  callbacks.forEach(fn=>fn());
  for (const link of links) assert.equal(link.href,'https://example.org/kru-do-math/index.html?grade=4&tab=2&term=1&course=2');
});

test('the published library counts the cross-grade quiz once and keeps student links public',()=>{
  assert.deepEqual([...catalog.gradeCounts(live)],[116,9,11,11,6,6,6]);
  assert.deepEqual([...catalog.gradeCounts(live,1)],[115,9,11,11,6,6,6]);
  assert.deepEqual([...catalog.gradeCounts(live,2)],[2,0,0,0,1,0,0]);
  assert.equal(catalog.filter(live,{tab:1}).length,119);
  assert.equal(catalog.filter(live,{tab:2}).length,3);
  assert.equal(catalog.filter(live,{tab:2,grade:4}).length,2);
  const links=live.flatMap(s=>s.resources.map(r=>r.url));
  assert.equal(new Set(links).size,122);
  for (const link of links.filter(u=>u.startsWith('media-'))) {
    const html=source(link.split('?')[0]);
    assert.match(html,/class="back-library" href="index.html"/);
    for (const [,asset] of html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)) assert.ok(source(asset));
    assert.match(html,/src="assets\/media.js"/);
    assert.match(html,/src="assets\/progress.js"/);
    assert.doesNotMatch(html,/cdn\.tailwindcss\.com/);
  }
  for(const path of ['media-graph-practice.html?mode=teacher','media-quiz.html?pin=1','media-unknown.html','../media-circle.html'])
    assert.equal(catalog.validUrl(path),false);
});
test('practice quiz has 20 complete tasks without a published teacher PIN',()=>{
  const {bank,config}=vm.runInNewContext(source('assets/quiz-data.js')+'\n({bank:DEFAULT_QUESTIONS,config:DEFAULT_CONFIG})');
  assert.equal(config.pinHash,'');
  assert.equal(config.googleScriptUrl,'');
  assert.equal(bank.length,20);
  assert.equal(new Set(bank.map(q=>q.id)).size,20);
  for(const q of bank) {
    assert.equal(new Set(q.options).size,4);
    assert.ok(q.explanation && q.options[q.answerIndex]);
  }
});

test('grade 8 term 2 keeps chapter order, original bookmarks and distinct classroom links',()=>{
  const chapters=live.filter(s=>s.grade===2 && s.term===2 && s.course===1);
  const ids=['m2-statistics','m2-congruence','m2-parallel-lines','m2-geometric-reasoning','m2-factoring-quadratic'];
  assert.deepEqual(chapters.map(s=>s.id),ids);
  assert.deepEqual(chapters.map(catalog.chapterLabel),ids.map((_,i)=>'บทที่ '+(i+1)));
  assert.deepEqual(chapters.map(s=>s.resources[0].url),ids.map(id=>id.replace('m2-','media-')+'.html'));
  assert.equal(new Set(chapters.map(s=>s.cover)).size,5);
  const reversed=[...chapters].reverse();
  assert.deepEqual(catalog.sequence(reversed).map(s=>s.id),ids);
  const pinned={...reversed[0],pinned:true};
  assert.deepEqual(catalog.sequence([pinned,functions,...reversed.slice(1)]),[pinned,functions,...chapters.slice(0,4)]);
  assert.equal(catalog.chapterLabel({...chapters[0],term:1}),'');
});

test('grade 9 has five term 2 chapters, independent of grade 8 ordering, bookmarks and pins',()=>{
  const m3=live.filter(s=>s.grade===3 && s.term===2 && s.course===1);
  const m2=live.filter(s=>s.grade===2);
  const ids=['m3-linear-systems','m3-circle','m3-pyramid-cone-sphere','m3-probability','m3-trigonometry'];
  assert.deepEqual(m3.map(s=>s.id),ids);
  assert.deepEqual(m3.map(catalog.chapterLabel),ids.map((_,i)=>'บทที่ '+(i+1)));
  assert.deepEqual(m3.map(s=>s.resources[0].url),ids.map(id=>id.replace('m3-','media-')+'.html'));
  assert.equal(new Set(m3.map(s=>s.cover)).size,5);
  const pin={...m3[4],pinned:true};
  const mixed=[pin,m2[3],m3[2],functions,m3[0],m2[1]];
  assert.deepEqual(catalog.sequence(mixed),[pin,m2[1],m3[0],functions,m3[2],m2[3]]);
  const saved=catalog.filter(live,{grade:3,term:2,bookmarks:new Set(['m3-circle'])});
  assert.equal(saved.length,1);
  assert.equal(saved[0].s,m3[1]);
  assert.equal(catalog.chapterLabel({...m3[0],grade:2}),'');
});

test('new chapter records match their grade, semester, cover and unique public destination',()=>{
  const lessons=Object.entries(catalog.lessons);
  assert.equal(lessons.length,28);
  assert.equal(new Set(lessons.map(([,record])=>record[6])).size,lessons.length);
  const resources=live.flatMap(s=>s.resources);
  for(const [id,[grade,term,course,n,unit,slug,art]] of lessons){
    const set=live.find(s=>s.id===id);
    assert.ok(set,id);
    assert.equal(catalog.chapterLabel(set),'บทที่ '+n);
    assert.deepEqual([set.grade,set.term,set.course,set.name,set.cover],[grade,term,course,unit,art]);
    const url='media-'+slug+'.html';
    assert.equal(set.resources[0].url,url);
    assert.equal(resources.filter(r=>r.url===url).length,1);
  }
});

test('primary levels preserve separate counts, chapter order and direct links',()=>{
  for(const [i,total] of [14,11,13,10,8,10].entries()){
    const grade='p'+(i+1);
    assert.equal(catalog.parseGrade(grade),grade);
    assert.equal(catalog.parseGrade(String(i+1)),i+1);
    assert.equal(catalog.gradeName(grade),'ป.'+(i+1));
    assert.equal(catalog.gradeCounts(live)[grade],total);
    const results=catalog.filter(live,{grade,tab:1});
    assert.equal(results.length,total);
    for(const [index,{s,r}] of results.entries()){
      assert.equal(catalog.chapterLabel(s),'บทที่ '+(index+1));
      assert.equal(s.term,index<[7,5,7,5,3,5][i]?1:2);
      assert.ok(r.url.startsWith(s.id+'-'));
      assert.ok(source(r.url).includes('missions.html?activity='+((i+1)*100+index+1)));
    }
  }
  assert.equal(catalog.parseGrade('p7'),0);
  assert.equal(catalog.validUrl('p1-99-nothing.html'),false);
});

test('grade 7 has five and four playable chapters numbered separately by book',()=>{
  const sets=catalog.filter(live,{grade:1,tab:1});
  assert.equal(sets.length,9);
  const sorted=catalog.sequence(sets.map(item=>item.s).reverse());
  assert.deepEqual(Array.from(sorted,s=>s.id),Array.from(sets,({s})=>s.id));
  for(const [i,{s,r}] of sets.entries()){
    const n=i<5?i+1:i-4;
    assert.equal(s.term,i<5?1:2);
    assert.equal(catalog.chapterLabel(s),'บทที่ '+n);
    assert.equal(s.id,'m1-t'+s.term+'-0'+n);
    assert.equal(catalog.standalone[s.id][5],r.url);
    const chapter=source(r.url);
    assert.ok(chapter.includes('missions.html?activity='+(701+i)));
    assert.ok(chapter.includes('index.html?grade=1&amp;term='+s.term));
    assert.ok(!chapter.includes('window.history.back()'));
  }
});
