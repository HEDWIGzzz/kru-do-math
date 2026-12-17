const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const read = file => fs.readFileSync(require.resolve('../' + file), 'utf8');
function extract(file, from, until) {
  const source = read(file);
  const start = source.indexOf(from);
  const end = source.indexOf(until, start);
  assert.ok(start >= 0 && end > start);
  return source.slice(start, end);
}

test('trigonometry retains the right formula while balancing answer positions', () => {
  const ctx = vm.createContext({});
  const bank = vm.runInContext(read('assets/chapters/trig-functions-data.js') + '\nlessonExamples.QUIZ_BANK()',ctx);
  const prepare = vm.runInContext(extract('assets/chapters/trig-functions.js','function shuffled(', 'const QUIZ_BANK =') + 'prepareQuiz',ctx);
  for (let r=0;r<80;r++){
    const paper=prepare(bank);
    const counts=[0,0,0,0];
    paper.forEach((item,i)=>{
      assert.equal(item.choices[item.ans],bank[i].choices[bank[i].ans]);
      assert.equal(new Set(item.choices).size,4);
      counts[item.ans]++;
    });
    assert.deepEqual(counts.sort(),[3,4,4,4]);
  }
});

test('worksheet display sequences are permutations and never alternate yes and no',()=>{
  const orders=vm.runInNewContext(extract('worksheet.html','const graphOrders =','function chooseGraphOrder')+'graphOrders');
  for (const ids of orders){
    assert.deepEqual(Array.from(ids).sort(),[1,2,3,4,5,6,7,8]);
    assert.ok(ids.some((id,i)=>i>0 && ids[i-1]%2===id%2));
  }
});

test('the second worksheet asks for graph evidence and grades each choice',()=>{
  const rules = extract('media-graph-practice.html','const evidence =','function buildCurveSvg(');
  const {items, hits} = vm.runInNewContext(rules+'({items:QUESTIONS, hits:getIntersections})',{m:x=>x});
  assert.equal(items.length,10);
  assert.deepEqual(Array.from(items,q=>q.ans),[2,1,3,0,3,1,0,2,1,0]);
  items.forEach((q,i)=>{
    assert.equal(q.id,i+1);
    assert.equal(new Set(q.choices).size,4);
    assert.ok(q.explain && q.choices[q.ans]);
  });
  assert.equal(hits('circle',3).length,1);
  assert.equal(hits('circle',0).length,2);
  assert.equal(hits('circle',3.5).length,0);
  assert.equal(hits('parabola_side',-2).length,1);
  assert.equal(hits('scurve',0).length,3);
});

test('practice starts without a timer and fixed layouts also distribute correct answers',()=>{
  const {bank,config}=vm.runInNewContext(read('assets/quiz-data.js')+'\n({bank:DEFAULT_QUESTIONS,config:DEFAULT_CONFIG})');
  assert.equal(config.timed,false);
  const fn=vm.runInNewContext(extract('assets/media-quiz.js','function arrangeAnswers(', 'function getEffectiveQuestionCount(')+'arrangeAnswers',{fisherYatesShuffle:arr=>arr.reverse()});
  for(const random of [true,false]){
    const prepared=bank.map(q=>({options:q.options.map((text,i)=>({text,isCorrect:q.answerIndex===i}))}));
    fn(prepared,random);
    const counts=[0,0,0,0];
    prepared.forEach((q,i)=>{
      const slot=q.options.findIndex(o=>o.isCorrect);
      assert.equal(q.options[slot].text,bank[i].options[bank[i].answerIndex]);
      counts[slot]++;
    });
    assert.deepEqual(counts,[5,5,5,5]);
  }
});


test('practice topic filtering never changes the teacher exam length',()=>{
  const scope = {examConfig:{timed:false,questionCount:20}, practiceCount:5, questionBank:Array(20), activeBank:()=>Array(2)};
  const count = vm.runInNewContext(extract('assets/media-quiz.js','function getEffectiveQuestionCount(', 'function syncLobbyUI(')+'getEffectiveQuestionCount',scope);
  assert.equal(count(),2);
  assert.equal(count(true),20);
  assert.match(read('assets/media-quiz.js'),/cfgQuestionCount'\).value = getEffectiveQuestionCount\(true\)/);
});
