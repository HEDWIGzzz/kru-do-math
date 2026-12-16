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
