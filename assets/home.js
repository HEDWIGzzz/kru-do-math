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
    const local=Catalog.sequence(Catalog.validate(await response.json()));
    for(const s of local)originals.set(s.id,s);
    return local;
  }

  let catalog=null,serial=0;
  const fallback=$('grid').innerHTML;
  const q=$('q'),popup=$('popup');
  for (const e of document.querySelectorAll('[data-icon]')) e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon));
  function syncLibraryLinks(root) {
    const {grade,tab,term,course,order}=state;
    const values={grade,tab:tab===3?0:tab,term,course,order};
    const filters=new URLSearchParams(Object.entries(values).filter(([,v])=>v)).toString();
    for (const link of root.querySelectorAll('a[href^="3d-function.html"],a[href^="worksheet.html"],a[href^="media-"],a[href^="m1-t"],a[href^="p"][href$=".html"]')) {
      const path=link.getAttribute('href').split('#')[0];
      link.setAttribute('href',path+(filters?'#library?'+filters:''));
    }
  }

  // Keep status messages inside the current top-level dialog for assistive technology.
  let timer;
  function toast(message) {
    const el=$('toast');
    const parent=$('pop').open ? $('pop') : document.body;
    if (el.parentNode!==parent) parent.append(el);
    el.hidden=false;el.textContent=message;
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
  function activityLabel(ids){
    const status=KruProgress.summary(ids);
    const stars=[...new Set(ids)].reduce((n,id)=>n+KruProgress.marks(id).filter(Boolean).length,0);
    return [status,stars?'★ '+stars+' ดาว':''].filter(Boolean).join(' · ');
  }
  function progress(items) {
    const ids=items.map(r=>KruProgress.identify(Catalog.destination(r.url)));
    const label=activityLabel(ids);
    return '<span class="activity-progress" data-progress="'+esc(ids.join(' '))+'"'+
      (label?'':' hidden')+'>'+esc(label)+'</span>';
  }
  function syncProgress() {
    $('star-total').textContent=KruProgress.starCount()+' ดาว';
    for (const node of document.querySelectorAll('[data-progress]')) {
      const label=activityLabel(node.dataset.progress.split(' '));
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
      title:r.name,group:(s.grade?Catalog.gradeName(s.grade)+' · เทอม '+s.term:'รวมระดับ')+' · '+(Catalog.chapterLabel(s)?Catalog.chapterLabel(s)+' · ':'')+s.name,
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
      '</div>'+icon('arrow-right')+'</a>'+copyButton(s,r,true)+
      '<button type="button" class="icon" data-resource-qr="'+esc(Catalog.shareURL(location.href,s,r))+'" aria-label="QR Code '+esc(r.name)+'">'+icon('qr-code')+'</button></div>').join('');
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


  const terms=['ทุกเทอม','เทอม 1','เทอม 2'],courses=['ทุกวิชา','คณิตพื้นฐาน','คณิตเพิ่มเติม'];
  const titles=['ชุดการเรียนรู้','สื่อการสอน','ใบงานและข้อสอบ','บันทึกไว้'];
  const initial=read('saved',[]),saved=new Set(Array.isArray(initial)?initial:[]);
  const params=new URLSearchParams(location.search);



  q.value=history.state?.query||'';
function param(k,max=2){const n=Number(params.get(k));return Number.isInteger(n)&&n>=0&&n<=max?n:0}
// UI state is independent of the catalog, teacher drafts and progress records.
const state={grade:Catalog.parseGrade(params.get('grade')),tab:history.state?.only?3:param('tab'),course:param('course'),term:param('term'),order:param('order',3),query:q.value.trim(),view:read('view','grid')==='list'?'list':'grid',limit:12};
let hits=[];
function results(candidate=state){
 const cfg={...candidate,tab:candidate.tab===3?0:candidate.tab,bookmarks:candidate.tab===3?saved:null};
 const result=Catalog.filter(catalog||[],cfg);
 if(!cfg.grade&&!cfg.order){
   const rank=({s})=>Gallery.rank(s);
   result.sort((a,b)=>rank(a)-rank(b));
 }
 return result;
}
function remember(){
 try{
   const url=new URL(location.href);
   for(const k of ['tab','grade','order','term','course']){
     if(state[k]&&!(k==='tab'&&state[k]===3))url.searchParams.set(k,state[k]);else url.searchParams.delete(k)
   }
   if(!shared&&!$('pop').open)url.searchParams.delete('set');
   history.replaceState({only:state.tab===3,query:q.value},'',url);
 }catch{}
}
const nameOf=({s,r})=>(r||s).name;
const urlOf=({s,r})=>Catalog.shareURL(location.href,s,r||(s.resources.length===1?s.resources[0]:null));
const level=s=>s.grade?Catalog.gradeName(s.grade):'รวมชั้น';
const iconButton=(glyph,label,action,more='')=>'<button class="icon '+more+'" '+action+' title="'+esc(label)+'" aria-label="'+esc(label)+'">'+icon(glyph)+'</button>';

function destination(r,txt,cls=''){
 return '<a class="title '+cls+'" href="'+esc(Catalog.destination(r.url))+'" rel="noopener noreferrer">'+txt+'</a>';
}
const gradeLabel=s=>'<span class="mark">'+level(s)+'</span>';
// Use the 3D gallery where available and keep editable SVG covers for other units.
function picture(s,r){
 const chapter=Catalog.primary[s.id];
 if(chapter&&chapter[6]===s.cover&&(!r||r.url===chapter[5])){
   const tint=['blue','mint','violet','amber'][(chapter[3]-1)%4];
   return '<div aria-hidden="true" class="art cover flash '+tint+'"><span>'+esc(chapter[8])+'</span></div>';
 }
 const image=Gallery.lookup(s,r);
 if(image)return '<div class="art cover '+image[1]+'"><img loading="lazy" decoding="async" width="608" height="352" src="assets/art/'+image[0]+'.webp" alt=""></div>';
    const [bg,ink,shape] = drawings[r?.cover || s.cover];
    const id = 'cover'+(++serial);
    return '<div class="art cover" style="background:'+bg+'"><svg viewBox="0 0 370 156" aria-hidden="true" style="color:'+ink+'">'+
      '<defs><pattern id="'+id+'" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20V0H20" stroke="currentColor" opacity=".13" fill="none"/></pattern></defs>'+
      '<rect x="-200" width="800" height="170" fill="url(#'+id+')"/><g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" fill="none">'+shape+
      '</g></svg></div>';
}
function actions(i){
 const item=hits[i];
 return '<div class="share">'+iconButton('link','คัดลอกลิงก์ '+nameOf(item),'data-copy="'+esc(urlOf(item))+'"')+iconButton('qr-code','แสดง QR Code '+nameOf(item),'data-qr="'+i+'"')+'</div>';
}
function card({s,r},index){
 const isList=state.view==='list',single=r||s.resources.length===1&&s.resources[0];
 const title=esc(nameOf({s,r})),active=saved.has(s.id),meta=s.grade?[Catalog.subject(s),terms[s.term]]:['คณิตรวม','ทุกระดับ'];
 if(state.grade&&Catalog.chapterLabel(s))meta.unshift(Catalog.chapterLabel(s));
 const short=!Object.hasOwn(Catalog.standalone,s.id)&&Gallery.summaries[Gallery.lookup(s)?.[0]];
 const body=esc((r?r.description||r.name:(originals.get(s.id)?.cover===s.cover&&originals.get(s.id)?.description===s.description&&short)||s.description)||s.resources[0].description||'');

 const link=single?destination(single,title,'open'):'<button class="open" data-choice="'+index+'">'+title+'</button>';
 const isWorksheet=single&&Catalog.kind(single)===2,quiz=single&&single.type==='แบบทดสอบ';
 const start=single?(isWorksheet?(quiz?'ทำแบบทดสอบ':'ทำใบงาน'):'เปิดบทเรียน'):s.resources.length+' กิจกรรม';
 const note=single&&single.badge&&(r||isWorksheet)?'<span class="done">'+icon('check-circle-2')+esc(single.badge)+'</span>':'';
 const status=progress(r?[r]:s.resources);
 return '<article class="card '+(Gallery.lookup(s,r)?.[1]||"b")+'">'+picture(s,r)+(isList?'':gradeLabel(s))+
 iconButton('bookmark',active?'นำออกจากรายการที่บันทึก':'บันทึกชุดนี้','data-save="'+s.id+'" aria-pressed="'+active+'"','save')+
 '<div class="info"><div class="meta">'+(isList?gradeLabel(s):'')+meta.join('<i></i>')+'</div><h3>'+link+'</h3>'+
 '<p class="desc">'+body+'</p>'+note+status+
 '<div class="bottom"><span class="start">'+icon(single?isWorksheet?'file-text':'monitor-play':'layout-grid')+start+'</span>'+actions(index)+'</div></div></article>';
}
// Render only the requested page of results, without changing the totals.
function renderCards(){
 const container=$('grid');container.className=state.view;
 const list=hits.slice(0,state.limit);
 container.innerHTML=list.map(card).join('');
 if(!list.length){
  const blank=state.tab===3&&!saved.size;
  container.innerHTML='<div class="empty">'+icon(blank?'bookmark':'search')+'<h3>'+(blank?'ยังไม่มีชุดที่บันทึกไว้':'ไม่พบบทเรียนที่ตรงกัน')+'</h3><p>'+(blank?'แตะที่คั่นบนการ์ดเพื่อเก็บบทเรียนไว้ในเบราว์เซอร์นี้':'ลองใช้คำค้นที่สั้นลง หรือเปลี่ยนระดับชั้นและตัวกรอง')+'</p><button class="softbtn" data-reset>'+(blank?'เลือกบทเรียน':'ล้างการค้นหาและตัวกรอง')+'</button></div>';
 }
 const remain=hits.length-list.length;
 $('moreBox').hidden=!remain;
 $('loadMore').innerHTML='ดูเพิ่มอีก '+Math.min(12,remain)+(state.tab===1||state.tab===2?' รายการ':' ชุด')+icon('chevron-down');
 syncLibraryLinks(container);syncLibraryLinks(document.querySelector('.shortcuts'));syncProgress();KruIcons.render(container);KruIcons.render($('loadMore'));
}
function render(){
 if(!catalog)return;
 const gradeParam=state.grade?'grade='+state.grade:'';
 const returnParams=new URLSearchParams();
 for(const k of ['grade','tab','term','course','order']){
   if(state[k]&&!(k==='tab'&&state.tab===3))returnParams.set(k,state[k]);
 }
 const returnHash=returnParams.size?'#library?'+returnParams:'';
 $('my-stars').href='missions.html'+(gradeParam?'?'+gradeParam:'')+returnHash;
 $('play-teams').href='missions.html?mode=teams'+(gradeParam?'&'+gradeParam:'')+returnHash;
 hits=results();
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tab===state.tab)));
 document.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===state.view)));
 const counts=Catalog.gradeCounts(catalog);
 const tabCounts=Array(7).fill(0);
 const unit=state.tab===1||state.tab===2?' รายการ':' ชุด';
 for(const {s} of results({...state,grade:0})){tabCounts[0]++;if(s.grade)tabCounts[s.grade]=(tabCounts[s.grade]||0)+1}
 const gradeBar=$('grades');
 for(const g of Catalog.grades)tabCounts[g]??=0;
 gradeBar.innerHTML=Catalog.grades.map(i=>{
   const n=counts[i]||0;
   const unavailable=n===0,noMatch=i!==0&&!tabCounts[i];
   const label=i?Catalog.gradeName(i):'ทั้งหมด';
   return '<button class="grade" data-grade="'+i+'" aria-pressed="'+(state.grade===i)+'" '+((unavailable||noMatch&&i!==state.grade)?'disabled':'')+' aria-label="'+label+(unavailable?' เร็ว ๆ นี้':' '+tabCounts[i]+unit)+'">'+label+(unavailable?'<span class="soon">เร็ว ๆ นี้</span>':'<span class="count">'+tabCounts[i]+'</span>')+'</button>';
 }).join('');
 $('heading').textContent=titles[state.tab];
 $('total').textContent=hits.length+unit;
 const tokens=[['term',terms[state.term]],['course',courses[state.course]],['query',state.query]].filter(([k])=>state[k]);
 const filters=Number(!!state.term)+Number(!!state.course);
 $('nFilters').textContent=filters;$('nFilters').hidden=!filters;$('filters').classList.toggle('on',!!filters);
 $('active').innerHTML=tokens.map(([k,v])=>'<button class="pill" data-remove="'+k+'">'+esc(v)+icon('x')+'</button>').join('')+(tokens.length?'<button class="reset" data-reset>ล้างทั้งหมด</button>':'');
 $('sort').value=state.order;$('orderTxt').textContent=$('sort').selectedOptions[0].textContent;
 $('clearQ').hidden=!q.value;document.querySelector('#search kbd').hidden=!!q.value;
 KruIcons.render($('active'));renderCards();remember();
}
function update(changes){Object.assign(state,{limit:12},changes);if(q.value.trim()!==state.query)q.value=state.query;render()}
function jump(){ $('library').scrollIntoView({block:'start'}) }
function showFilters(title,body){
 $('toast').hidden=true;$('popstatus').textContent='';popup.classList.remove('expand');
 $('filter-title').textContent=title;$('filter-body').innerHTML=body;KruIcons.render($('filter-body'));
 if(!popup.open)popup.showModal();else popup.querySelector('[data-close]').focus();
 popup.scrollTop=0;
}
function filterMenu(){
 const options=(key,label,values)=>'<fieldset><legend>'+label+'</legend><div class="options">'+values.map((v,i)=>'<label><input name="'+key+'" type="radio" value="'+i+'" '+(state[key]===i?'checked':'')+'>'+v+'</label>').join('')+'</div></fieldset>';
 showFilters('ตัวกรองเพิ่มเติม','<form id="settings">'+options('term','ภาคเรียน',terms)+options('course','รายวิชา',courses)+'<div class="poptools"><button type="button" id="zero" class="outlined">ล้างตัวกรอง</button><button type="submit" class="primary" id="apply"></button></div></form>');
 const form=$('settings');
 const selected=()=>({term:+form.elements.term.value,course:+form.elements.course.value});
 const refresh=()=>{$('apply').textContent='ดูผลลัพธ์ ('+results({...state,...selected()}).length+')'};
 $('zero').onclick=()=>{form.elements.term.value=0;form.elements.course.value=0;refresh()};
 form.onchange=refresh;form.onsubmit=e=>{e.preventDefault();popup.close();update(selected());jump()};refresh()
}
function reset(full){
 q.value='';update({grade:0,term:0,course:0,query:'',tab:full?0:state.tab,order:0})
}
$('home').onclick=()=>{reset(true);window.scrollTo(0,0)};
$('search').onsubmit=e=>{e.preventDefault();update({query:q.value.trim()});q.blur();jump();$('library').focus({preventScroll:true})};
q.oninput=()=>update({query:q.value.trim()});
$('clearQ').onclick=()=>{q.value='';update({query:''});q.focus()};
$('sort').onchange=e=>update({order:+e.target.value});
$('filters').onclick=filterMenu;
$('loadMore').onclick=()=>{const n=state.limit;state.limit+=12;renderCards();$('grid').children[n]?.querySelector('.open')?.focus({preventScroll:true})};
popup.onclick=e=>{if(e.target===popup){const b=popup.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)popup.close()}};
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='/'&&e.target!==q&&!e.target.matches('input,select')){e.preventDefault();q.focus()}
 if(e.key==='Escape'&&e.target===q){q.value='';update({query:''})}
});
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');if(!el)return;
 const d=el.dataset;
 if(d.resourceQr){
   const label=el.closest('.resource-row').querySelector('b').textContent;
   KruQR.present([{title:label,url:d.resourceQr,note:$('path').textContent}]);
   return;
 }
 if(el.closest('#pop,#manual,#clear-dialog,#draft-check,#qr-display'))return;
 if(d.tab!==undefined){update({tab:+d.tab===3&&state.tab===3?0:+d.tab,term:0,grade:0,course:0,query:''});jump();return}
 if(d.grade!==undefined){update({grade:Catalog.parseGrade(d.grade)});$('grades').querySelector('[data-grade="'+d.grade+'"]').focus({preventScroll:true});return}
 if(d.layout){state.view=d.layout;save('view',d.layout==='list'?'list':'tiles');render();return}
 if(d.reset!==undefined){reset(state.tab===3&&!saved.size);return}
 if(d.remove){update({[d.remove]:d.remove==='query'?'':0});return}
 if(d.save){
  const id=d.save;
  if(saved.has(id))saved.delete(id);else saved.add(id);
  const persisted=save('saved',Array.from(saved));
  const active=saved.has(id);
  if(state.tab===3){if(!saved.size)reset(false);else render();document.querySelector('[data-tab="3"]').focus({preventScroll:true})}
  else for(const button of document.querySelectorAll('[data-save="'+id+'"]')){
   button.setAttribute('aria-pressed',String(active));button.title=active?'นำออกจากรายการที่บันทึก':'บันทึกชุดนี้';button.setAttribute('aria-label',button.title)
  }
  toast((active?'บันทึกชุดการเรียนรู้แล้ว':'นำออกจากรายการที่บันทึกแล้ว')+(persisted?'':' · เฉพาะครั้งนี้'));return
 }
 if(d.close!==undefined){popup.close();return}

 if(d.choice!==undefined){openSet(hits[+d.choice].s);return}

 if(d.qr!==undefined){
   const hit=hits[+d.qr],r=hit.r||hit.s.resources[0];
   KruQR.present([{title:nameOf(hit),group:Catalog.path(hit.s),url:urlOf(hit),note:r.url.endsWith('?mode=student')?'ฝึกในเครื่อง · ใช้พื้นที่ครูหากต้องการเก็บคะแนน':''}]);
   return;
 }

});
const hero=document.querySelector('.hero');
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 hero.addEventListener('pointermove',e=>{
   const b=hero.getBoundingClientRect();hero.style.setProperty('--mx',((e.clientX-b.left)/b.width-.5)*15+'px');hero.style.setProperty('--my',((e.clientY-b.top)/b.height-.5)*11+'px');
 });
 hero.addEventListener('pointerleave',()=>{hero.style.removeProperty('--mx');hero.style.removeProperty('--my')})
}
const small=matchMedia('(max-width:740px)');
function placeholder(){q.placeholder=small.matches?'ค้นหาสื่อและใบงาน':'ค้นหาบทเรียน เช่น ฟังก์ชัน พีทาโกรัส'}
small.addEventListener('change',placeholder);placeholder();KruIcons.render();

  const originals=new Map();
  let shared=params.get('set');
  function display(sets,final){
    catalog=sets;
    if(final&&state.grade&&!Catalog.gradeCounts(catalog,state.tab===3?0:state.tab)[state.grade])state.grade=0;
    render();
    if(!shared||!final)return;
    const found=catalog.find(s=>s.id===shared);
    shared=null;
    if($('pop').open)return;
    if(found)openSet(found);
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
