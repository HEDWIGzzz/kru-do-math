const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require.resolve('../worksheet.html'), 'utf8');
const rules = html.match(/<script id="worksheet-rules">([\s\S]+?)<\/script>/)[1];
const sheet = vm.runInNewContext(rules + '\nWorksheet', {URL});

function attempt(name,studentNo,score) {
  return {
    name, studentNo, score, timestamp:'14/12/2569, 19:00', className:'ม.4/1',
    details:Array.from({length:10},(_,i)=>(i<8?'yes':'B')+'('+Number(i<score)+')')
  };
}
const all = [attempt('ตัวอย่าง "หนึ่ง", ก',12,9),attempt('สอง',6,6),attempt('สาม',4,2)];

test('Thai names, line breaks, commas and quotes round-trip through CSV',()=>{
  const records = [...all,attempt('ชื่อ\nตัวอย่าง',8,4)];
  const file = sheet.csv(records);
  assert.equal(file[0],'\uFEFF');
  const decoded = sheet.parse(file);
  assert.equal(decoded.skipped,0);
  assert.equal(decoded.records.length,4);
  decoded.records.forEach((row,i)=>{
    assert.equal(row.name,records[i].name);
    assert.equal(row.score,records[i].score);
    assert.equal(row.details.join(),records[i].details.join());
  });
  assert.match(sheet.csv([attempt('=1+1',3,4)]),/"'=1\+1"/);
});

test('Accept the Apps Script tab format, excluding other assignments and incomplete results',()=>{
  const header = ['เวลาส่ง','ใบงาน/เรื่อง','ชื่อ-นามสกุล','ชั้น','เลขที่','คะแนนรวม',
    ...Array.from({length:10},(_,i)=>'ข้อ'+(i+1))].join(',');
  const row = ['14/12/2569',sheet.title,'ทดสอบ','ม.4',1,'9/10',...all[0].details].join(',');
  const decoded = sheet.parse([header,row,row.replace(sheet.title,'งานอื่น'),row.replace('9/10','0/10'),row.slice(0,-6)].join('\n'));
  assert.equal(decoded.skipped,3);
  assert.equal(decoded.records[0].score,9);
  assert.throws(()=>sheet.parse('bad,headers\n1,2'));
  assert.throws(()=>sheet.parse(header+'\n"missing end quote'));
  assert.throws(()=>sheet.parse(header+'\n'+row.replace('9/10','0/10')));
});

test('Search, score bands, ordering and item statistics use the same records',()=>{
  assert.equal(sheet.filter(all,'หนึ่ง','all','latest')[0].studentNo,12);
  assert.equal(sheet.filter(all,'ม.4/1','mid','no')[0].studentNo,6);
  assert.equal(sheet.filter(all,'','high','asc').length,1);
  assert.equal(sheet.filter(all,'','low','desc')[0].studentNo,4);
  assert.equal(sheet.filter(all,'','all','no').map(x=>x.studentNo).join(),'4,6,12');
  assert.equal(sheet.filter(all,'','all','desc').map(x=>x.score).join(),'9,6,2');
  const summary = sheet.stats(all);
  assert.equal(summary.counts.join(),'3,3,2,2,2,2,1,1,1,0');
  assert.equal(summary.mean,'5.67');
  assert.equal(summary.max,9);
  assert.equal(sheet.stats([]).mean,'—');
  assert.equal(sheet.stats([]).max,'—');
});

test('Link settings support practice and Apps Script, rejecting invalid URLs',()=>{
  const endpoint='https://script.google.com/macros/s/EXAMPLE/exec?x=1&y=2';
  assert.equal(sheet.endpoint(''),'');
  assert.equal(sheet.endpoint(endpoint),endpoint);
  for (const invalid of ['http://example.org','https://','https://user:test@example.org','invalid']) {
    assert.throws(()=>sheet.endpoint(invalid));
  }
});

test('Student links and previews do not inherit previous teacher settings',()=>{
  const code = html.slice(html.indexOf('      function loadStorage()'),html.indexOf('      function updateDestination()'));
  function settings(query,force=false) {
    const scope = {
      params:new URLSearchParams(query), preview:query.includes('mode=preview'), FORCE_STUDENT_MODE:force,
      DEFAULT_EXPIRE_AT:null, DEFAULT_SCRIPT_URL:'', Worksheet:sheet,
      scriptUrl:'', expireAtMs:null, invalidLink:false, isStudentMode:false,
      STORAGE_KEY_URL:'url', STORAGE_KEY_EXPIRE:'time',
      localStorage:{getItem:key=>key==='url'?'https://example.org/old':'100'},
      loadRecords(){},updateDestination(){}, $:()=>({classList:{toggle(){}}})
    };
    vm.runInNewContext(code+'\nloadStorage()',scope);
    return scope;
  }
  const practice = settings('mode=student');
  assert.equal(practice.scriptUrl,'');
  assert.equal(practice.expireAtMs,null);
  assert.equal(settings('mode=teacher').scriptUrl,'https://example.org/old');
  assert.equal(settings('mode=preview&endpoint=https://example.org/new').scriptUrl,'');
  assert.equal(settings('mode=student&exp=bad').invalidLink,true);
  assert.equal(settings('mode=student&exp=12345').expireAtMs,12345);
  assert.equal(settings('endpoint=https://example.org/new').scriptUrl,'https://example.org/new');
  assert.equal(settings('mode=teacher&endpoint=https://example.org/new',true).scriptUrl,'');
});
