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
      refreshExpirationState() {}, showToast() {}, isSubmitted:false, invalidLink:false,
      isExpired:false, navigator:{onLine:false}, scriptUrl:'', questions,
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
      assert.ok(read(path).length > 0);
    }
  }
});
