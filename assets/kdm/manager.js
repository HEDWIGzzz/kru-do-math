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

    return local;
  }

  function modal(path,title,body) {
    $('path').textContent = path;
    $('inside').innerHTML = '<h2 id="caption">'+esc(title)+'</h2>'+body;
    KruIcons.render($('inside'));
    $('admin-note').textContent='';
    if (!$('pop').open) $('pop').showModal();
    $('pop').scrollTop=0;
    $('close').focus();
  }
  $('close').onclick = ()=>$('pop').close();

  function shareCatalog() {
    const items=(LibraryUI.catalog||[]).flatMap(s=>s.resources.map(r=>({
      title:r.name,group:(s.grade?Catalog.gradeName(s.grade)+' · เทอม '+s.term:'รวมระดับ')+' · '+(Catalog.chapterLabel(s)?Catalog.chapterLabel(s)+' · ':'')+s.name,
      note:r.url.endsWith('?mode=student')?'ฝึกในเครื่อง · หากต้องการเก็บคะแนน ให้ใช้เมนูแจกใบงาน':Catalog.path(s),
      url:KruM2.practice(r.url)?new URL(KruM2.practice(r.url),location.href).href:Catalog.shareURL(location.href,s,r)
    })));
    if (!items.length) return toast('ยังไม่มีรายการให้สร้าง QR Code');
    if (!window.KruQR) return toast('โหลดเครื่องมือ QR ไม่สำเร็จ');
    window.KruQR.present(items);
  }
  function resources(s){
    return s.resources.map(r=>'<a class="btn" href="'+esc(Catalog.destination(r.url))+'" target="_blank" rel="noopener">'+esc(r.name)+'</a>').join('');
  }
  function toast(message){$('admin-note').textContent=message}
  for(const type of ['click','submit','change','input','keydown'])
    $('pop').addEventListener(type,e=>e.stopPropagation());
  return {$,esc,icon,read,save,load,modal,resources,toast,shareCatalog,catalog:null,publish:rows=>LibraryUI.onUpdate(rows)};
})();
