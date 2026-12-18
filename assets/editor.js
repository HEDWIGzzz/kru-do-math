// Local drafts stay separate from the public catalog. Only a repository maintainer
// can publish an exported catalog by committing it on GitHub.
(() => {
  const {$,esc,icon,read,save,load,modal,resources} = LibraryUI;
  const repo='https://github.com/HEDWIGzzz/kru-do-math/';
  const key='topic-drafts-v1';
  const button=(id,label,ic,style='')=>'<button type="button" class="btn '+style+'" id="'+id+'">'+icon(ic)+label+'</button>';
  const error='<p role="alert" id="problem"></p>';
  function drafts() {
    const items=read(key,[]);
    if (!Array.isArray(items)) throw Error('อ่านแบบร่างไม่ได้');
    Catalog.validate(items.map(d=>d.item));
    return items;
  }
  function checkDraft(title,detail,action,proceed) {
    const dialog=$('draft-check');
    $('draft-title').textContent=title;
    $('draft-detail').textContent=detail;
    $('draft-continue').textContent=action;
    $('draft-cancel').onclick=()=>dialog.close();
    $('draft-continue').onclick=()=>{
      dialog.close();
      proceed();
    };
    dialog.onclose=()=>{ $('draft-continue').onclick=null; };
    dialog.showModal();
  }
  let draftCatalog;
  function manager() {
    const sets=draftCatalog || LibraryUI.catalog;
    const teacherLink='<a class="btn" href="media-graph-practice.html">'+icon('file-text')+'ตั้งค่าใบงานชุดที่ 2</a>'+
      '<a class="btn primary" href="worksheet.html?mode=teacher">'+icon('graduation-cap')+'แจกใบงานและดูคะแนน</a>';
    if (!sets) {
      modal('KRU DO MATH','พื้นที่ครู','<p class="notice">กรุณาโหลดคลังให้สำเร็จก่อนจัดการชุดการเรียนรู้</p>'+teacherLink);
      return;
    }
    let local;
    try {local=drafts()} catch {
      modal('พื้นที่ครู','อ่านร่างในเครื่องไม่ได้','<p class="notice">ข้อมูลร่างไม่สมบูรณ์ จึงยังไม่เขียนทับข้อมูลเดิม</p>'+teacherLink);
      return;
    }
    const row=(s,draft)=>'<div class="res"><div><small>'+Catalog.path(s)+'</small><b>'+esc(s.name)+'</b></div>'+
      '<button class="btn" data-'+(draft?'draft':'edit')+'="'+s.id+'">'+icon(draft?'folder-open':'pencil')+(draft?'เปิดร่าง':'แก้ไข')+'</button></div>';
    modal('KRU DO MATH','พื้นที่ครู',
      '<div class="tools teacher-actions">'+teacherLink+button('catalog-qr','QR สื่อและใบงาน','qr-code')+button('new-set','เพิ่มชุดการเรียนรู้','plus')+'</div>'+
      (!Cloud.endpoint?'<details class="sheet-guide"><summary>เชื่อมต่อ Google Sheets</summary><p class="notice">หากต้องการจัดการคลังและดูคะแนนผ่าน Google Sheets ให้ตั้งค่า Code.gs และ assets/config.js ตาม <a href="https://github.com/HEDWIGzzz/kru-do-math#google-sheets" target="_blank" rel="noreferrer">คู่มือเชื่อมชีต</a></p></details>':'')+
      '<p class="notice">ร่างเก็บในเบราว์เซอร์นี้ ผู้ใช้เครื่องเดียวกันอาจเห็นได้ อย่าใส่ข้อมูลนักเรียนหรือเฉลยที่ต้องสงวนสิทธิ์ การเผยแพร่ต้องใช้บัญชีที่แก้ไขคลังบน GitHub ได้</p>'+
      (local.length?'<h3>ฉบับร่างในเครื่อง</h3>'+local.map(d=>row(d.item,true)).join(''):'')+
      '<h3 class="subhead">ชุดที่เผยแพร่แล้ว <span id="topic-count" role="status">'+sets.length+' ชุด</span></h3>'+
      '<label class="topic-search">'+icon('search')+'<input id="topic-find" type="search" aria-label="ค้นหาชุดที่เผยแพร่แล้ว" placeholder="ค้นหาชื่อบทหรือระดับชั้น"></label>'+
      '<div id="topic-results">'+sets.map(s=>row(s,false)).join('')+'</div>'+
      '<p class="notice" id="topic-empty" hidden>ไม่พบชุดที่ตรงกับคำค้น ลองค้นด้วยชื่อบทหรือชั้นเรียน เช่น ม.1</p>');
    const rows=Array.from($('topic-results').children);
    const normalize=value=>value.replace(/\s+/g,'').toLowerCase();
    const searchIndex=sets.map(s=>normalize([Catalog.path(s),s.name,s.tags].join(' ')));
    $('topic-find').oninput=event=>{
      const query=normalize(event.target.value);
      let matches=0;
      rows.forEach((row,i)=>{
        row.hidden=!searchIndex[i].includes(query);
        if(!row.hidden) matches++;
      });
      $('topic-count').textContent=matches+' ชุด';
      $('topic-empty').hidden=matches!==0;
    };
    $('catalog-qr').onclick=LibraryUI.shareCatalog;
    $('new-set').onclick=()=>edit({base:null,item:{
      id:'set-'+crypto.randomUUID(),name:'',grade:4,term:2,course:1,cover:'graph',tags:'',resources:[]
    }});
    for (const btn of $('inside').querySelectorAll('[data-draft],[data-edit]')) {
      btn.onclick=()=>{
        const id=btn.dataset.draft||btn.dataset.edit;
        const existing=local.find(d=>d.item.id===id);
        const s=sets.find(s=>s.id===id);
        if (btn.dataset.draft) return preview(existing);
        const start=()=>edit({base:s,item:s});
        if (existing) {
          checkDraft('เริ่มจากฉบับบนเว็บหรือไม่', 'ชุดนี้มีร่างในเครื่อง เมื่อบันทึกฉบับใหม่จะแทนที่ร่างเดิม', 'ใช้ฉบับบนเว็บ', start);
        } else start();
      };
    }
  }
  const field=(label,key,value='',max=120,optional=false)=>
    '<label>'+label+'<input name="'+key+'" maxlength="'+max+'" '+(optional?'':'required')+' value="'+esc(value)+'"></label>';
  function pick(label,key,choices,value) {
    return '<label>'+label+'<select name="'+key+'">'+Object.entries(choices).map(([id,text])=>
      '<option value="'+id+'"'+(id===String(value)?' selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  }
  const pairs=values=>Object.fromEntries(values.map(v=>[v,v]));
  function addResource(r={}) {
    const row=document.createElement('fieldset');
    row.innerHTML='<legend>สื่อหรือใบงาน</legend>'+field('ชื่อรายการ','name',r.name)+
      field('คำอธิบายสั้น (ถ้ามี)','description',r.description,160,true)+
      field('ป้ายกำกับ เช่น 10 ข้อ • ตรวจอัตโนมัติ','badge',r.badge,60,true)+
      '<div class="fields">'+pick('ประเภท','type',pairs(Catalog.types),r.type)+
      pick('ภาพปก','cover',{'':'ตามชุด',...Catalog.covers},r.cover)+'</div>'+
      field('ลิงก์เปิดสื่อหรือไฟล์','url',r.url,2048)+field('คำค้นเพิ่มเติม','tags',r.tags,250,true)+
      '<button type="button" class="remove">'+icon('trash-2')+'นำออกจากร่าง</button>';
    $('material-list').append(row);
    KruIcons.render(row);
    row.querySelector('button').onclick=()=>{row.remove();$('add-resource').focus()};
    return row;
  }
  function edit(d) {
    const s=d.item;
    modal('พื้นที่ครู · ฉบับร่าง',s.name?'แก้ไขชุดการเรียนรู้':'เพิ่มชุดการเรียนรู้',
      '<form id="editor">'+field('ชื่อชุดการเรียนรู้','name',s.name)+
      field('คำอธิบายชุด (ถ้ามี)','description',s.description,160,true)+
      '<div class="fields">'+pick('ระดับชั้น','grade',Catalog.gradeOptions,s.grade)+
      pick('ภาคเรียน','term',{0:'ทุกเทอม',1:'เทอม 1',2:'เทอม 2'},s.term)+
      pick('รายวิชา','course',{1:'คณิตพื้นฐาน',2:'คณิตเพิ่มเติม',3:'คณิตรวม'},s.course)+
      pick('ภาพปกชุด','cover',Catalog.covers,s.cover)+'</div>'+
      field('คำค้นของชุด (ถ้ามี)','tags',s.tags,250,true)+
      '<p class="notice">วางลิงก์ https ที่นักเรียนเปิดได้ เช่น ไฟล์ PDF สไลด์ หรือวิดีโอ ตรวจสิทธิ์เข้าถึงไฟล์ก่อนเผยแพร่</p>'+
      '<div id="material-list"></div>'+button('add-resource','เพิ่มสื่อหรือใบงาน','plus')+error+
      '<div class="tools"><button class="btn primary">บันทึกร่างและดูตัวอย่าง</button>'+button('cancel','ยกเลิก','x')+'</div></form>');
    const form=$('editor');
    (s.resources.length?s.resources:[{}]).forEach(addResource);
    $('add-resource').onclick=()=>addResource().querySelector('input').focus();
    $('cancel').onclick=manager;
    form.onsubmit=e=>{
      e.preventDefault();
      const fields=new FormData(form);
      const items=[...form.querySelectorAll('fieldset')].map(row=>{
        const r=Object.fromEntries([...row.querySelectorAll('[name]')].map(el=>[el.name,el.value.trim()]));
        if (!r.cover) delete r.cover;
        return r;
      });
      const item={id:s.id,description:fields.get('description').trim(),name:fields.get('name').trim(),grade:Catalog.parseGrade(fields.get('grade')),term:+fields.get('term'),
        course:+fields.get('course'),cover:fields.get('cover'),tags:fields.get('tags').trim(),resources:items};
      try {
        Catalog.validate([item]);
        const draft={base:d.base,item};
        const updated=[draft,...drafts().filter(other=>other.item.id!==s.id)];
        if (!save(key,updated)) throw Error('บันทึกร่างไม่ได้ ตรวจสิทธิ์และพื้นที่จัดเก็บในเบราว์เซอร์');
        preview(draft);
      } catch(ex) {$('problem').textContent=ex.message;}
    };
  }
  function preview(d) {
    const s=d.item;
    modal('ฉบับร่าง · '+Catalog.path(s),s.name,
      '<p class="notice">เก็บในเครื่องนี้แล้ว ยังไม่แสดงในคลังนักเรียน</p><div class="stack">'+resources(s)+'</div>'+
      '<div class="tools">'+button('stage','เตรียมเผยแพร่','arrow-right','primary')+button('edit','แก้ไข','pencil')+
      button('drop','ลบร่าง','trash-2')+'</div>'+error+'<button id="back">กลับพื้นที่ครู</button>');
    $('back').onclick=manager;
    $('edit').onclick=()=>edit(d);
    $('drop').onclick=()=>checkDraft('ลบฉบับร่างในเครื่องนี้หรือไม่', 'เนื้อหาที่เผยแพร่บนเว็บจะยังอยู่', 'ลบร่าง', ()=>{
      if (save(key,drafts().filter(other=>other.item.id!==s.id))) manager();
      else $('problem').textContent='ลบร่างไม่ได้';
    });
    const trigger=$('stage');
    trigger.onclick=async()=>{
      trigger.disabled=true;
      try {
        const latest=await load();
        if (!trigger.isConnected || !$('pop').open) return;
        const live=latest.find(t=>t.id===s.id);
        if (JSON.stringify(live)===JSON.stringify(s)) {
          $('problem').textContent='ฉบับนี้ตรงกับเว็บแล้ว สามารถลบร่างในเครื่องได้';
          return;
        }
        publish(d,Catalog.combine(latest,d));
      } catch(ex) {
        if (trigger.isConnected) $('problem').textContent=ex.message+' ลองโหลดหน้าใหม่ก่อนเผยแพร่';
      } finally {trigger.disabled=false;}
    };
  }
  function publish(d,proposed) {
    const json=JSON.stringify(proposed,null,2)+'\n';
    modal('พื้นที่ครู · '+d.item.name,'เตรียมเผยแพร่ผ่าน GitHub',
      '<p class="notice">ไฟล์นี้รวมชุดที่เผยแพร่แล้วกับร่างที่เลือกเท่านั้น เนื้อหาและลิงก์ในไฟล์จะเป็นสาธารณะ</p>'+
      '<ol><li>คัดลอกข้อมูลคลังทั้งหมดด้านล่าง</li><li>เปิดไฟล์บน GitHub ด้วยบัญชีที่แก้ไขได้ ตรวจว่าไม่มีการแก้ไขใหม่ แล้วแทนที่เนื้อหาเดิมทั้งไฟล์</li>'+
      '<li>ตรวจส่วนที่เปลี่ยน กด Commit changes และรอ GitHub Pages อัปเดต หากสร้าง Pull Request ให้รวมเข้า main ก่อน</li></ol>'+
      '<textarea readonly aria-label="ข้อมูลคลัง" id="json"></textarea>'+
      '<div class="tools">'+button('copy','คัดลอกข้อมูล','copy','primary')+
      '<a class="btn" href="'+repo+'edit/main/assets/catalog.json" target="_blank" rel="noreferrer">เปิดไฟล์บน GitHub '+icon('arrow-up-right')+'</a>'+
      button('export','ดาวน์โหลด JSON','download')+'</div><p role="status" id="copy-status"></p><button id="back">กลับไปดูร่าง</button>');
    $('json').value=json;
    $('back').onclick=()=>preview(d);
    $('copy').onclick=async()=>{
      const status=$('copy-status');
      $('json').select();
      try {await navigator.clipboard.writeText(json);status.textContent='คัดลอกแล้ว เปิดไฟล์บน GitHub เพื่อดำเนินการต่อ';}
      catch {status.textContent='เลือกข้อความแล้ว กรุณากดคัดลอกบนอุปกรณ์';}
    };
    $('export').onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
      a.download='catalog.json';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  }
  function openTeacher() {
    if (Cloud.endpoint) SheetsUI.open({manager:sets=>{draftCatalog=sets;manager()},field,pick,pairs,button,checkDraft});
    else manager();
  }
  $('teacher').onclick=openTeacher;
  $('teacher-footer').onclick=openTeacher;
})();
