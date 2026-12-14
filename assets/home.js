const LibraryUI = (() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const icon = name => '<i data-lucide="'+name+'" class="ico '+name+'"></i>';
  const press = (el,value) => el.setAttribute('aria-pressed',String(value));
  const storage = 'kru-do-math:library:';
  function read(key,fallback) {
    try { return JSON.parse(localStorage.getItem(storage+key)) ?? fallback; }
    catch { return fallback; }
  }
  function save(key,value) {
    try { localStorage.setItem(storage+key,JSON.stringify(value)); return true; }
    catch { return false; }
  }
  async function load() {
    const response = await fetch('assets/catalog.json',{cache:'no-store'});
    if (!response.ok) throw Error('โหลดคลังไม่สำเร็จ');
    return Catalog.validate(await response.json());
  }
  let catalog = null, list = read('view','tiles')==='list', only = false, serial = 0;
  // Restore the current visit on Back. Share filters, never search text or saved items.
  const incoming = new URLSearchParams(location.search);
  const number = (key,max) => {
    const n=Number(incoming.get(key));
    return Number.isInteger(n) && n>=0 && n<=max ? n : 0;
  };
  let grade=number('grade',6), tab=number('tab',2);
  for (const key of ['term','course','order']) $(key).value=number(key,2);
  $('q').value=history.state?.query || '';
  only=history.state?.only===true;
  function remember() {
    const url=new URL(location.href);
    const filters={grade,tab,term:+$('term').value,course:+$('course').value,order:+$('order').value};
    for (const [key,value] of Object.entries(filters)) {
      if (value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    try {history.replaceState({only,query:$('q').value},'',url);}
    catch { /* Filtering also works where history changes are restricted. */ }
  }
  const initial = read('saved',[]);
  const saved = new Set(Array.isArray(initial) ? initial : []);
  const headings = ['ชุดการเรียนรู้','สื่อการสอน','ใบงานและแบบทดสอบ'];
  const fallback = $('grid').innerHTML;
  for (const e of document.querySelectorAll('[data-icon]')) {
    e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon));
  }
  for (let g=0; g<=6; g++) {
    $('grades').insertAdjacentHTML('beforeend','<button class="chip" data-grade="'+g+'">'+(g?'ม.'+g:'ทั้งหมด')+'</button>');
  }
  KruIcons.render();

  function modal(path,title,body) {
    $('path').textContent = path;
    $('inside').innerHTML = '<h2 id="caption">'+esc(title)+'</h2>'+body;
    KruIcons.render($('inside'));
    if (!$('pop').open) $('pop').showModal();
    $('pop').scrollTop=0;
    $('close').focus();
  }
  $('close').onclick = ()=>$('pop').close();

  function poster(s,r) {
    const [bg,ink,shape] = drawings[r?.cover || s.cover];
    const id = 'cover'+(++serial);
    return '<div class="poster" style="background:'+bg+'"><svg viewBox="0 0 370 156" aria-hidden="true" style="color:'+ink+'">'+
      '<defs><pattern id="'+id+'" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20V0H20" stroke="currentColor" opacity=".13" fill="none"/></pattern></defs>'+
      '<rect x="-200" width="800" height="170" fill="url(#'+id+')"/><g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" fill="none">'+shape+
      '</g></svg><span class="tag">ม.'+s.grade+'</span></div>';
  }
  const symbol = r => Catalog.kind(r)===1 ? 'monitor-play':'file-text';
  function resources(s) {
    return s.resources.map(r=>'<a class="resource" href="'+esc(r.url)+'" rel="noopener noreferrer">'+
      '<span class="type'+Catalog.kind(r)+'">'+icon(symbol(r))+'</span><span><small>'+esc(r.type)+'</small>'+
      esc(r.name)+'</span>'+icon('arrow-right')+'</a>').join('');
  }
  function card({s,r}) {
    const exercises = s.resources.filter(r=>Catalog.kind(r)===2).length;
    const title = r ? '<a class="title" href="'+esc(r.url)+'" rel="noopener noreferrer">'+esc(r.name)+'</a>' :
      '<button class="title" data-open="'+s.id+'">'+esc(s.name)+'</button>';
    const details = r ? '<span>'+icon(symbol(r))+esc(s.name)+'</span>' :
      '<span>'+icon('monitor-play')+(s.resources.length-exercises)+' สื่อ</span><span>'+icon('file-text')+exercises+' ใบงาน</span>';
    return '<article class="card">'+poster(s,r)+
      '<button class="save" title="บันทึกทั้งชุด" data-save="'+s.id+'" aria-label="บันทึกชุด '+esc(s.name)+'" aria-pressed="'+saved.has(s.id)+'">'+icon('bookmark')+'</button>'+
      '<div class="detail"><div class="meta">เทอม '+s.term+' · '+Catalog.subject(s)+(r?' · '+esc(r.type):'')+'</div>'+
      '<h3>'+title+'</h3><div class="numbers">'+details+icon('arrow-right')+'</div></div></article>';
  }

  function render() {
    remember();
    document.querySelectorAll('[data-grade]').forEach(b=>press(b,+b.dataset.grade===grade));
    document.querySelectorAll('[data-kind]').forEach(b=>press(b,+b.dataset.kind===tab));
    press($('tiles'),!list); press($('rows'),list); press($('saved'),only);
    if (!catalog) return;
    const matches = Catalog.filter(catalog,{grade,tab,term:+$('term').value,course:+$('course').value,
      query:$('q').value,order:+$('order').value,bookmarks:only?saved:null});
    $('grid').className = list?'list':'';
    $('heading').textContent = only ? ['ชุดที่บันทึก','สื่อที่บันทึก','ใบงานที่บันทึก'][tab] : headings[tab];
    $('count').textContent = matches.length+(tab?' รายการ':' ชุด');
    let html = matches.map(card).join('');
    if (matches.length===1 && !tab && !list) {
      html+='<aside class="quick"><h3>กิจกรรมในชุดนี้</h3>'+resources(matches[0].s)+'</aside>';
    }
    if (!matches.length) {
      const blank = only && !saved.size;
      const gradeEmpty = grade && !catalog.some(s=>s.grade===grade);
      const title = blank ? 'ยังไม่มีชุดที่บันทึก' : gradeEmpty ? 'ยังไม่มีชุดการเรียนรู้ ม.'+grade : 'ไม่พบรายการที่ตรงกัน';
      const hint = blank ? 'กดรูปที่คั่นบนการ์ดเพื่อเก็บชุดที่ใช้บ่อยในเบราว์เซอร์นี้' : 'เลือกชั้นเรียนอื่น หรือล้างตัวกรองเพื่อดูเนื้อหาทั้งหมด';
      html='<div class="empty"><h3>'+title+'</h3><p>'+hint+'</p><button class="btn" id="reset">'+icon('rotate-ccw')+'ดูทั้งหมด</button></div>';
    }
    $('grid').innerHTML=html;
    KruIcons.render($('grid'));
  }

  function reset() {
    tab=grade=0; only=false; $('q').value='';
    for (const id of ['term','course','order']) $(id).value='0';
    render();
  }
  $('grid').onclick=e=>{
    const b=e.target.closest('button');
    if (!b) return;
    if (b.id==='reset') {reset(); $('q').focus();return;}
    if (b.dataset.open) {
      const s=catalog.find(t=>t.id===b.dataset.open);
      modal(Catalog.path(s),s.name,'<div class="stack">'+resources(s)+'</div>');
    }
    const id=b.dataset.save;
    if (id) {
      if (saved.has(id)) saved.delete(id); else saved.add(id);
      const ok=save('saved',[...saved]);
      $('message').textContent=ok?'':'บันทึกได้เฉพาะหน้านี้ เบราว์เซอร์ไม่อนุญาตให้เก็บข้อมูล';
      if (only) {render(); ($('grid').querySelector('button')||$('saved')).focus();}
      else for (const mark of $('grid').querySelectorAll('[data-save]')) press(mark,saved.has(mark.dataset.save));
    }
  };
  $('home').onclick=reset;
  $('saved').onclick=()=>{only=!only;render()};
  $('tiles').onclick=()=>{list=false;save('view','tiles');render()};
  $('rows').onclick=()=>{list=true;save('view','list');render()};
  for (const id of ['term','course','order']) $(id).onchange=render;
  $('q').oninput=render;
  $('search').onsubmit=e=>{e.preventDefault();render();document.querySelector('.filters').scrollIntoView()};
  for (const b of document.querySelectorAll('[data-kind]')) b.onclick=()=>{tab=+b.dataset.kind;only=false;render()};
  $('grades').onclick=e=>{
    const b=e.target.closest('button');
    if (b) {grade=+b.dataset.grade;render();}
  };
  async function refresh() {
    try {
      catalog=await load();
      $('message').textContent='';
      render();
    } catch {
      catalog=null;
      $('message').innerHTML='โหลดคลังไม่สำเร็จ กรุณาเปิดผ่านเว็บไซต์แล้ว <button id="retry">ลองอีกครั้ง</button>';
      $('grid').innerHTML=fallback;
      $('retry').onclick=refresh;
    }
  }
  render();
  refresh();
  return {$,esc,icon,read,save,load,modal,resources,get catalog(){return catalog}};
})();
