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
    return Catalog.sequence(Catalog.validate(await response.json()));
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
  const grades = [];
  for (let g=0; g<=6; g++) {
    const b = document.createElement('button');
    b.dataset.grade=g;
    b.className='chip';
    b.disabled=true;
    b.textContent=g?'ม.'+g:'ทั้งหมด';
    $('grades').append(b);
    grades.push(b);
  }
  KruIcons.render();

  // Carry only public filters on internal visits. Clipboard links stay independent.
  function syncLibraryLinks(root) {
    const values={grade,tab,term:+$('term').value,course:+$('course').value,order:+$('order').value};
    const filters=new URLSearchParams(Object.entries(values).filter(([,v])=>v)).toString();
    for (const link of root.querySelectorAll('a[href^="3d-function.html"],a[href^="worksheet.html"],a[href^="media-"]')) {
      const path=link.getAttribute('href').split('#')[0];
      link.setAttribute('href',path+(filters?'#library?'+filters:''));
    }
  }

  function syncFilters(totals) {
    const count=['term','course','order'].filter(k=>+$(k).value).length;
    $('active-count').textContent=count;
    $('active-count').hidden=!count;
    $('more').setAttribute('aria-label','ตัวกรองเพิ่มเติม'+(count?' ใช้อยู่ '+count+' รายการ':''));
    if (!catalog) return;
    const all=Catalog.gradeCounts(catalog);
    grades.forEach((btn,g)=>{
      const title=g?'ม.'+g:'ทั้งหมด';
      btn.disabled=!!g && !totals[g];
      const empty=all[g] ? (tab===2?'ยังไม่มีใบงาน':'ยังไม่มีสื่อ') : 'เร็วๆ นี้';
      btn.innerHTML=btn.disabled ? title+' <small>'+empty+'</small>' : title+' <span>('+totals[g]+')</span>';
      btn.title=title+' · '+totals[g]+' ชุดการเรียนรู้';
      press(btn,g===grade);
    });
  }

  function toggleFilters(open) {
    $('more').setAttribute('aria-expanded',String(open));
    $('advanced').hidden=!open;
  }
  $('more').onclick=()=>toggleFilters($('advanced').hidden);
  $('clear').onclick=()=>{
    for (const k of ['term','course','order']) $(k).value='0';
    render();
  };
  $('advanced').onkeydown=e=>{
    if (e.key==='Escape') {toggleFilters(false);$('more').focus();}
  };

  // Keep status messages inside the current top-level dialog for assistive technology.
  let timer;
  function toast(message) {
    const el=$('toast');
    const parent=$('pop').open ? $('pop') : document.body;
    if (el.parentNode!==parent) parent.append(el);
    el.textContent=message;
    clearTimeout(timer);
    timer=setTimeout(()=>{el.textContent=''},2600);
  }
  $('done').onclick=()=>$('manual').close();
  async function copy(url) {
    try {
      await navigator.clipboard.writeText(url);
      toast('คัดลอกลิงก์แล้ว');
    } catch {
      $('manual-url').value=url;
      $('manual').showModal();
      $('manual-url').focus();
      $('manual-url').select();
      let copied=false;
      try {copied=document.execCommand('copy')} catch {}
      if (copied) {
        $('manual').close();
        toast('คัดลอกลิงก์แล้ว');
      }
    }
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('button[data-copy]');
    if (btn) copy(btn.dataset.copy);
  });

  function modal(path,title,body) {
    $('path').textContent = path;
    $('inside').innerHTML = '<h2 id="caption">'+esc(title)+'</h2>'+body;
    KruIcons.render($('inside'));
    syncLibraryLinks($('inside'));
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
      '</g></svg><span class="tag">'+(s.grade?'ม.'+s.grade:'รวมระดับ')+'</span></div>';
  }
  const symbol = r => Catalog.kind(r)===1 ? 'monitor-play':'file-text';
  function copyButton(s,r,compact=false) {
    const address=Catalog.shareURL(location.href,s,r);
    const title='คัดลอกลิงก์ '+(r||s).name;
    return '<button type="button" class="copy-link'+(compact?' compact':'')+'" data-copy="'+esc(address)+
      '" aria-label="'+esc(title)+'" title="'+esc(title)+'">'+icon('copy')+'<span>คัดลอกลิงก์</span></button>';
  }
  function badge(r) {
    return r?.badge ? '<span class="badge">'+esc(r.badge)+'</span>' : '';
  }
  function progress(items) {
    const ids=items.map(r=>KruProgress.identify(Catalog.destination(r.url)));
    const label=KruProgress.summary(ids);
    return '<span class="activity-progress" data-progress="'+esc(ids.join(' '))+'"'+
      (label?'':' hidden')+'>'+esc(label)+'</span>';
  }
  function syncProgress() {
    for (const node of document.querySelectorAll('[data-progress]')) {
      const label=KruProgress.summary(node.dataset.progress.split(' '));
      node.hidden=!label;
      node.textContent=label;
    }
    $('clear-progress').hidden=!KruProgress.has();
  }
  $('clear-progress').onclick=()=>$('clear-dialog').showModal();
  $('erase-progress').onclick=()=>{
    const ok=KruProgress.clear();
    syncProgress();
    toast(ok?'ล้างป้ายความคืบหน้าแล้ว':'ล้างไม่ได้ กรุณาตรวจสิทธิ์จัดเก็บข้อมูล');
  };
  window.addEventListener('pageshow',syncProgress);
  window.addEventListener('storage',event=>{if (KruProgress.changed(event.key)) syncProgress()});
  function trackLink(event) {
    if (event.defaultPrevented || event.button>1) return;
    const link=event.target.closest('a.resource,a.title');
    if (link && KruProgress.opened(link.href)) syncProgress();
  }
  document.addEventListener('click',trackLink);
  document.addEventListener('auxclick',trackLink);
  function shareCatalog() {
    const items=(catalog||[]).flatMap(s=>s.resources.map(r=>({
      title:r.name,group:(s.grade?'ม.'+s.grade+' · เทอม '+s.term:'รวมระดับ')+' · '+(Catalog.chapterLabel(s)?Catalog.chapterLabel(s)+' · ':'')+s.name,
      note:r.url.endsWith('?mode=student')?'ฝึกในเครื่อง · หากต้องการเก็บคะแนน ให้ใช้เมนูแจกใบงาน':Catalog.path(s),
      url:Catalog.shareURL(location.href,s,r)
    })));
    if (!items.length) return toast('ยังไม่มีรายการให้สร้าง QR Code');
    if (!window.KruQR) return toast('โหลดเครื่องมือ QR ไม่สำเร็จ');
    window.KruQR.present(items);
  }
  function resources(s) {
    return s.resources.map(r=>'<div class="resource-row"><a class="resource" href="'+esc(Catalog.destination(r.url))+'" rel="noopener noreferrer">'+
      '<span class="type'+Catalog.kind(r)+'">'+icon(symbol(r))+'</span><div class="resource-copy">'+
      '<b>'+esc(r.name)+'</b>'+badge(r)+progress([r])+(r.description?'<small>'+esc(r.description)+'</small>':'<small>'+esc(r.type)+'</small>')+
      '</div>'+icon('arrow-right')+'</a>'+copyButton(s,r,true)+'</div>').join('');
  }
  function card({s,r}) {
    const exercises=s.resources.filter(r=>Catalog.kind(r)===2).length;
    const title=r ? '<a class="title" href="'+esc(Catalog.destination(r.url))+'" rel="noopener noreferrer">'+esc(r.name)+'</a>' :
      '<button class="title" data-open="'+s.id+'">'+esc(s.name)+'</button>';
    const details=r ? '<span>'+icon(symbol(r))+esc(s.name)+'</span>' :
      (s.resources.length>exercises?'<span>'+icon('monitor-play')+(s.resources.length-exercises)+' สื่อ</span>':'')+
      (exercises?'<span>'+icon('file-text')+exercises+(s.resources.every(a=>a.type==='แบบทดสอบ')?' แบบทดสอบ':' ใบงาน')+'</span>':'');
    const desc=(r||s).description;
    return '<article class="card">'+poster(s,r)+
      '<button class="save" title="บันทึกทั้งชุด" data-save="'+s.id+'" aria-label="บันทึกชุด '+esc(s.name)+'" aria-pressed="'+saved.has(s.id)+'">'+icon('bookmark')+'</button>'+
      '<div class="detail"><div class="meta">'+(s.grade?(Catalog.chapterLabel(s)?Catalog.chapterLabel(s)+' · ':'')+'เทอม '+s.term+' · '+Catalog.subject(s):'รวมระดับ')+(r?' · '+esc(r.type):'')+'</div>'+
      '<h3>'+title+'</h3>'+badge(r)+progress(r?[r]:s.resources)+(desc?'<p class="description">'+esc(desc)+'</p>':'')+
      '<div class="numbers">'+details+copyButton(s,r)+'</div></div></article>';
  }

  function openSet(s) {
    modal(Catalog.path(s),s.name,'<div class="stack">'+resources(s)+'</div>'+copyButton(s,null));
  }
  $('pop').addEventListener('close',()=>{
    const url=new URL(location.href);
    if (url.searchParams.has('set')) {
      url.searchParams.delete('set');
      try {history.replaceState(history.state,'',url);} catch { /* Closing the dialog still works. */ }
    }
  });

  function render(final=true) {
    const totals=catalog && Catalog.gradeCounts(catalog,tab);
    if (final && grade && totals && !totals[grade]) grade=0;
    remember();

    document.querySelectorAll('[data-kind]').forEach(b=>press(b,+b.dataset.kind===tab));
    press($('tiles'),!list); press($('rows'),list); press($('saved'),only);
    syncFilters(totals);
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
      const title = blank ? 'ยังไม่มีชุดที่บันทึก' : 'ไม่พบรายการที่ตรงกัน';
      const hint = blank ? 'กดรูปที่คั่นบนการ์ดเพื่อเก็บชุดที่ใช้บ่อยในเบราว์เซอร์นี้' : 'เลือกชั้นเรียนอื่น หรือล้างตัวกรองเพื่อดูเนื้อหาทั้งหมด';
      html='<div class="empty"><h3>'+title+'</h3><p>'+hint+'</p><button class="btn" id="reset">'+icon('rotate-ccw')+'ดูทั้งหมด</button></div>';
    }
    $('grid').innerHTML=html;
    KruIcons.render($('grid'));
    syncLibraryLinks($('grid'));
    syncLibraryLinks(document.querySelector('.shortcuts'));
  }

  function reset() {
    toggleFilters(false);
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
      openSet(s);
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
  for (const b of document.querySelectorAll('[data-kind]')) b.onclick=()=>{
    tab=+b.dataset.kind;
    only=false;
    render();
  };
  $('grades').onclick=e=>{
    const b=e.target.closest('button');
    if (b && !b.disabled) {grade=+b.dataset.grade;render();}
  };
  let shared=incoming.get('set');
  function display(sets,final) {
    catalog=sets;
    render(final);
    if (!shared || !final) return;
    const found=catalog.find(s=>s.id===shared);
    shared=null;
    if ($('pop').open) return;
    if (found) openSet(found);
    else $('message').textContent='ไม่พบชุดที่แชร์ไว้ เลือกชุดจากคลังด้านล่างได้เลย';
  }
  function status(text,retry=false) {
    $('connection').textContent=text;
    if (!retry) return;
    if (!catalog) $('grid').innerHTML=fallback;
    const button=document.createElement('button');
    button.textContent='ลองอีกครั้ง';
    button.onclick=()=>{button.disabled=true;source.refresh()};
    $('connection').append(' ',button);
  }
  const source=Cloud.source({read,save,load,display,status});
  render();
  source.refresh();
  return {$,esc,icon,read,save,load,modal,resources,toast,shareCatalog,publish:source.publish,get catalog(){return catalog}};
})();
