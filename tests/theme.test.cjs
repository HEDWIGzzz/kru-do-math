const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file));
const pages = ['index.html','3d-function.html','worksheet.html'].map(file=>read(file).toString());
const theme = read('assets/theme.css').toString();

test('all three pages preload the local Thai variable face and share the same theme',()=>{
  const face = 'NotoSansThai-Variable.woff2';
  assert.equal(read('assets/'+face).toString('ascii',0,4),'wOF2');
  assert.match(theme,/--thai:\s*'Noto Sans Thai',/);
  assert.match(theme,/font-weight:\s*100 900/);
  for (const html of pages) {
    assert.ok(html.includes('href="assets/'+face+'"'));
    assert.ok(html.includes('href="assets/theme.css"'));
    assert.ok(html.includes('src="assets/theme.js"'));
  }
});

test('theme toggle works when reading and writing storage is blocked',()=>{
  const events = {};
  const document = {
    documentElement:{dataset:{}},
    addEventListener:(type,listener)=>{events[type]=listener},
    querySelectorAll:()=>[],
    dispatchEvent:()=>{}
  };
  const blocked = ()=>{throw Error('storage blocked')};
  vm.runInNewContext(read('assets/theme.js').toString(),{
    document, localStorage:{getItem:blocked,setItem:blocked}, Event:class {}
  });
  const state = document.documentElement.dataset;
  assert.equal(state.theme,'light');
  for (const next of ['dark','light']) {
    events.click({target:{closest:selector=>selector==='.theme'}});
    assert.equal(state.theme,next);
  }
});

test('text and primary buttons have readable contrast in both themes',()=>{
  function luminance(hex) {
    const channels=hex.match(/../g).map(s=>parseInt(s,16)/255)
      .map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4);
    return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
  }
  function check(a,b) {
    const [x,y]=[luminance(a),luminance(b)].sort((a,b)=>b-a);
    assert.ok((x+.05)/(y+.05)>=4.5,a+' on '+b);
  }
  const colors={};
  for (const selector of [':root','html[data-theme="dark"]']) {
    const block=theme.split(selector+' {')[1].split('}')[0];
    for (const [,k,v] of block.matchAll(/--(\w+):\s*#([0-9a-f]{6});/gi)) colors[k]=v;
    for (const bg of ['bg','paper']) for (const fg of ['ink','sub','blue']) check(colors[fg],colors[bg]);
    check('ffffff',colors.primary);
  }
});

test('LINE preview uses a project URL and a bundled JPEG with matching dimensions',()=>{
  const head=pages[0].split('</head>')[0];
  const og=Object.fromEntries(Array.from(head.matchAll(/property="og:([^"]+)" content="([^"]+)"/g),m=>[m[1],m[2]]));
  assert.ok(og.title && og.description);
  const url=new URL(og.image);
  assert.equal(url.origin,'https://hedwigzzz.github.io');
  assert.match(url.pathname,/^\/kru-do-math\/assets\/[\w-]+\.jpg$/);
  const jpg=read(url.pathname.slice('/kru-do-math/'.length));
  assert.equal(jpg.readUInt16BE(0),0xffd8);
  const start=jpg.indexOf(Buffer.from([0xff,0xc0]));
  assert.ok(start>0);
  assert.equal(jpg.readUInt16BE(start+5),+og['image:height']);
  assert.equal(jpg.readUInt16BE(start+7),+og['image:width']);
});

test('teacher entry points use one label and confirmation stays in the page',()=>{
  for (const id of ['teacher','teacher-footer']) {
    assert.ok(pages[0].includes('id="'+id+'"'));
    assert.match(pages[0].split('id="'+id+'"')[1].split('</button>')[0],/>พื้นที่ครู$/);
  }
  for (const source of [...pages,read('assets/editor.js').toString()]) {
    assert.doesNotMatch(source,/\b(?:alert|confirm|prompt)\s*\(/);
  }
});
