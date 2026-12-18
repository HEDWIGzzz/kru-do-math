const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const file=name=>path.join(__dirname,'../assets',name);
const sets=JSON.parse(fs.readFileSync(file('catalog.json'),'utf8'));
const gallery=vm.runInNewContext(fs.readFileSync(file('gallery.js'),'utf8')+'\nGallery');
test('all featured covers resolve to locally hosted WebP images',()=>{
  const images=new Set(['hero']);
  for(const s of sets){
    for(const r of [null,...s.resources]){
      const art=gallery.lookup(s,r);
      if(art) images.add(art[0]);
    }
  }
  assert.ok(images.size>=42);
  for(const name of images){
    const data=fs.readFileSync(file('art/'+name+'.webp'));
    assert.equal(data.toString('ascii',8,12),'WEBP',name);
  }
});
test('teacher pins take precedence and other covers keep their SVG fallback',()=>{
  const custom={cover:'balance'};
  assert.equal(gallery.lookup(custom),null);
  assert.ok(gallery.rank({...custom,pinned:true})<gallery.rank(sets[0]));
});

test('each standard primary and M.1 chapter uses its local art in both library views',()=>{
  const chapters=sets.filter(s=>/^(p[1-6]|m1-t[12])-\d+$/.test(s.id));
  assert.ok(chapters.length>0);
  for(const s of chapters){
    const art=gallery.lookup(s);
    assert.ok(art,s.id);
    assert.deepEqual(gallery.lookup(s,s.resources[0]),art,s.id);
  }
});
test('a custom resource and a replaced link do not inherit a built-in chapter illustration',()=>{
  const s=sets.find(s=>s.id==='p1-01');
  const resource={...s.resources[0],url:'https://example.org/math',cover:'balance'};
  assert.equal(gallery.lookup(s,resource),null);
  assert.equal(gallery.lookup({...s,cover:'balance',resources:[resource]}),null);
});
test('the opening recommendations offer distinct illustrations before filtering',()=>{
  const featured=sets.filter(s=>!s.pinned).sort((a,b)=>gallery.rank(a)-gallery.rank(b)).slice(0,4);
  assert.equal(new Set(featured.map(s=>gallery.lookup(s)[0])).size,4);
});
test('the mission trophy and the shared mark ship with the static site',()=>{
  assert.equal(fs.readFileSync(file('art/trophy.webp')).toString('ascii',8,12),'WEBP');
  assert.match(fs.readFileSync(file('art/knot.svg'),'utf8'),/<svg\s/);
  for(const entry of ['primary.css','media.css']){
    assert.ok(fs.readFileSync(file(entry),'utf8').includes('lesson-look.css'),entry);
  }
  assert.ok(fs.existsSync(file('lesson-look.css')));
});
