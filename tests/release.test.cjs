const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = file => fs.readFileSync(require.resolve('../' + file), 'utf8');
const html = read('worksheet.html');
function section(start, end) {
  const i = html.indexOf(start);
  const j = html.indexOf(end, i);
  assert.ok(i >= 0 && j > i, start);
  return html.slice(i, j);
}

// Exercise the same question definitions and labels that the student file embeds.
const nodes = new Map();
function element(id) {
  if (!nodes.has(id)) nodes.set(id, {setAttribute(key, value) {this[key] = value;}});
  return nodes.get(id);
}
const {graphs, questions, draw} = vm.runInNewContext(
  section('const SVG_W =', 'const STORAGE_KEY_RECORDS') +
  section('function updateVLineOnCard(', 'function renderPart1(') +
  '({graphs:part1Questions, questions:[...part1Questions,...part2Questions], draw:updateVLineOnCard})',
  {document:{getElementById:element}, $:element}
);

test('all ten answer keys and eight graph drawings are intact', () => {
  assert.equal(questions.map(q => q.answer).join(','), 'yes,no,yes,no,yes,no,yes,no,B,C');
  for (const q of graphs) {
    assert.match(q.drawSvg(), /<(path|ellipse|line) /);
    assert.doesNotMatch(q.drawSvg(), /undefined|NaN|Infinity/);
  }
});

test('intersection counts and coordinates at all 81 slider positions on 8 graphs', () => {
  const roots = n => n < 0 ? 0 : n === 0 ? 1 : 2;
  for (let step = -40; step <= 40; step++) {
    const x = step / 10;
    const expected = [1, roots(2.5 - Math.abs(x)), 1, roots(x + 2), 1,
      x === 2 ? Infinity : 0, 1, roots(3.5 - Math.abs(x))];
    const residuals = [
      y => 10*y - 7*x - 5, y => x*x + y*y - 6.25, y => 20*y - 9*x*x + 36,
      y => y*y - 2*x - 4, y => y - Math.abs(x) + 1.5, () => x - 2,
      y => y - (x <= 1 ? 1.5 : -1.2), y => 16*x*x + 49*y*y - 196
    ];
    graphs.forEach((q, i) => {
      const where = 'question ' + q.id + ', x = ' + x;
      const ys = q.intersections(x);
      assert.equal(new Set(ys).size, ys.length, where);
      if (expected[i] === Infinity) assert.ok(ys.length > 1, where);
      else assert.equal(ys.length, expected[i], where);
      for (const y of ys) assert.ok(Math.abs(residuals[i](y)) < 1e-8, where);
      draw(q, x);
      const label = expected[i] === Infinity ? 'ตัดเป็นอนันต์จุด' :
        'ตัด ' + expected[i] + ' จุด' + (ys.some(y => Math.abs(y) > 3.6) ? ' นอกกรอบ' : '');
      assert.equal(element('vbadge-' + q.id).textContent, label, where);
      assert.ok(element('vslider-' + q.id)['aria-valuetext'].endsWith(label), where);
    });
  }
});

test('submission checks expiry, invalid links and connectivity without blocking offline practice', () => {
  const validate = section('function validateSubmission()', 'function review(');
  function allowed(overrides) {
    return vm.runInNewContext(validate + 'validateSubmission()', {
      refreshExpirationState() {}, showToast() {}, isSubmitted:false, practiceOnly:false, invalidLink:false,
      isExpired:false, navigator:{onLine:false}, scriptUrl:'', questions, displayQuestions:questions,
      userAnswers:Object.fromEntries(questions.map(q => [q.id,q.answer])),
      $:() => ({value:'1', checkValidity:() => true}), ...overrides
    });
  }
  assert.equal(allowed({}), true);
  for (const state of [{isExpired:true}, {invalidLink:true}, {isSubmitted:true}, {scriptUrl:'linked'}]) {
    assert.equal(allowed(state), false);
  }
  assert.equal(allowed({scriptUrl:'linked',navigator:{onLine:true}}), true);
});

test('home and worksheet load local scripts and styles only', () => {
  for (const source of [read('index.html'), html]) {
    const assets = [...source.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)="([^"]+)"/g)];
    assert.ok(assets.length > 0);
    for (const [, path] of assets) {
      assert.match(path, /^assets\//);
      // A version query refreshes cached assets without changing their filenames.
      assert.ok(read(path.split(/[?#]/, 1)[0]).length > 0);
    }
  }
});

const rules=vm.runInNewContext(section('const Worksheet =', '</script>')+'\nWorksheet',{URL});
test('summary includes the chosen and correct answer plus a short reason for each item',()=>{
  const answers=Object.fromEntries(questions.map(q=>[q.id,q.answer]));
  assert.equal(rules.grade(questions,answers).score,10);
  answers[1]='no';
  answers[9]='D';
  const {score,rows}=rules.grade(questions,answers);
  assert.equal(score,8);
  assert.equal(rows.length,10);
  assert.equal(rows[0].chosen,'ไม่เป็นฟังก์ชัน');
  assert.equal(rows[0].solution,'เป็นฟังก์ชัน');
  assert.equal(rows[8].solution,'B');
  assert.ok(rows.every(row=>row.id && row.reason.trim() && row.solution));
});

test('pointer positions snap to the same range and step as the accessible slider',()=>{
  const x=n=>rules.probeValue(n,320,-4.5,4.5);
  assert.equal(x(-20),-4);
  assert.equal(x(160),0);
  assert.equal(x(231),2);
  assert.equal(x(340),4);
  for(let n=-40;n<=40;n++) assert.equal(x(320*(n/10+4.5)/9),n/10);
});

test('duplicate submit, reload and repeat practice never post or save the linked attempt twice',()=>{
  let writes=0,posts=0;
  const session=new Map(),elements=new Map();
  const get=id=>{
    if (!elements.has(id)) elements.set(id,{value:'test',classList:{add(){},remove(){}},focus(){},scrollIntoView(){}});
    return elements.get(id);
  };
  const context={
    Worksheet:rules,questions,userAnswers:Object.fromEntries(questions.map(q=>[q.id,q.answer])),
    isSubmitted:false,practiceOnly:false,isStudentMode:true,preview:false,invalidLink:false,
    scriptUrl:'https://example.org/submit',expireAtMs:1500,location:{pathname:'/worksheet.html'},
    sessionStorage:{setItem:(k,v)=>session.set(k,v),getItem:k=>session.get(k)},
    document:{getElementById:get,querySelectorAll:()=>[]},$:get,matchMedia:()=>({matches:true}),
    validateSubmission:()=>true,updateDestination(){},renderAnswerKey(){},updateProgress(){},
    loadRecords(){},persistRecords(){writes++;return true;},savedRecords:[],submittedRecord:null,
    fetch(){posts++;return new Promise(()=>{});}
  };
  const run=vm.createContext(context);
  vm.runInContext(section('function draftKey()', 'function saveDraft()')+
    section('function submitWorksheet()', 'function resetWorksheet()')+
    'submitWorksheet(); submitWorksheet();',run);
  for(const id of ['btn-submit-main','btn-top-submit','btn-mobile-submit','confirm-send']) {
    assert.equal(get(id).disabled,true);
  }
  assert.equal(posts,1);
  assert.equal(writes,1);
  vm.runInContext('isSubmitted=false; practiceOnly=false; restoreSubmissionLock(); submitWorksheet();',run);
  assert.equal(context.practiceOnly,true);
  assert.equal(posts,1);
  assert.equal(writes,1);
  vm.runInContext('expireAtMs=2000; practiceOnly=false; restoreSubmissionLock();',run);
  assert.equal(context.practiceOnly,false);
});
