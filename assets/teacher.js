// PIN and submissions live only for the lifetime of the open teacher dialog.
const SheetsUI = (() => {
  const {$,esc,modal,load,publish,toast,icon}=LibraryUI;
  const error='<p id="problem" role="alert"></p>';
  function open({manager,field,pick,pairs,button,checkDraft}) {
    const dialog=$('pop');
    let pin='',rows=[],closed=false,busy=false;
    function clear() {
      closed=true;
      pin='';
      rows=[];
      dialog.removeEventListener('close',clear);
      window.removeEventListener('pagehide',clear);
      $('inside').replaceChildren();
    }
    function logout() {
      if ($('draft-check').open) $('draft-check').close();
      dialog.close();
      clear();
    }
    dialog.addEventListener('close',clear);
    window.addEventListener('pagehide',logout);
    async function run(operation,done) {
      if (busy || closed) return;
      busy=true;
      const root=$('inside');
      const form=root.querySelector('form');
      const problem=$('problem');
      problem.textContent='';
      const controls=[...root.querySelectorAll('button:not(:disabled),input,select')];
      controls.forEach(el=>el.disabled=true);
      root.setAttribute('aria-busy','true');
      const progress=document.createElement('p');
      progress.setAttribute('role','status');
      progress.textContent='กำลังติดต่อ Google Sheets…';
      problem.before(progress);
      try {
        const data=await operation();
        if (!closed && dialog.open) done(data);
      } catch (err) {
        if (closed) return;
        problem.textContent=err.message;
        if (form?.elements.pin) form.elements.pin.value='';
        problem.scrollIntoView({block:'nearest'});
      } finally {
        busy=false;
        root.removeAttribute('aria-busy');
        progress.remove();
        controls.forEach(el=>el.disabled=false);
      }
    }
    function page(title,content) {
      modal('พื้นที่ครู · Google Sheets',title,
        '<div class="cloud-nav"><button id="library-admin">จัดการสื่อ</button>'+
        '<button id="scores">คะแนนใบงาน</button><button id="logout">ออกจากระบบ</button></div>'+error+content);
      $('library-admin').onclick=list;
      $('scores').onclick=()=>run(()=>Cloud.request('scores',{pin}),scores);
      $('logout').onclick=logout;
    }
    function update(data) {
      publish(data);
      rows=data;
      list();
    }
    function list() {
      page('จัดการสื่อและใบงาน',
        '<div class="tools">'+button('new','เพิ่มรายการ','plus','primary')+
        '<a class="btn" href="worksheet.html?mode=teacher">'+icon('graduation-cap')+'แจกใบงาน</a>'+
        button('catalog-qr','QR สื่อและใบงาน','qr-code')+button('reload','โหลดล่าสุด','rotate-ccw')+'</div>'+
        '<p class="notice">บันทึกลงชีตแล้วนักเรียนจะเห็นเมื่อเปิดคลังใหม่ ระบบรวมรายการที่ชั้น เทอม วิชา และชื่อชุดตรงกัน</p>'+
        '<h3>ทั้งหมด '+rows.length+' รายการ</h3>'+
        rows.map((r,i)=>'<div class="res cloud-row"><div><small>'+(r.pinned?'ปักหมุด · ':'')+(r.grade?'ม.'+r.grade+' · เทอม '+r.term:'รวมระดับ')+' · '+esc(r.subject)+' · '+esc(r.unit)+'</small><b>'+esc(r.title)+'</b></div>'+
          '<div><button data-change="'+i+'" class="btn">แก้ไข</button>'+
          '<button data-delete="'+i+'" class="btn remove">ลบ</button></div></div>').join('')+
        '<div class="tools">'+button('drafts','เปิดร่างและคลังไฟล์เดิม','folder-open')+'</div>');
      $('new').onclick=()=>edit();
      $('catalog-qr').onclick=LibraryUI.shareCatalog;
      $('reload').onclick=()=>run(()=>Cloud.request('login',{pin}),update);
      $('drafts').onclick=()=>run(load,sets=>{clear();manager(sets)});
      for (const btn of $('inside').querySelectorAll('[data-change]')) btn.onclick=()=>edit(rows[btn.dataset.change]);
      for (const btn of $('inside').querySelectorAll('[data-delete]')) {
        const row=rows[btn.dataset.delete];
        btn.onclick=()=>checkDraft('ลบรายการออกจากชีตหรือไม่',row.title+' จะหายจากคลังสาธารณะ ไฟล์ต้นฉบับยังอยู่','ลบรายการ',
          ()=>save('delete',row));
      }
    }
    function edit(row={}) {
      page(row.id?'แก้ไขรายการ':'เพิ่มรายการ',
        '<form id="editor">'+field('ชื่อสื่อหรือใบงาน','title',row.title)+
        '<div class="fields">'+pick('ระดับชั้น','grade',{0:'รวมระดับ',1:'ม.1',2:'ม.2',3:'ม.3',4:'ม.4',5:'ม.5',6:'ม.6'},row.grade??4)+
        pick('ภาคเรียน','term',{0:'ทุกเทอม',1:'เทอม 1',2:'เทอม 2'},row.term??2)+
        pick('รายวิชา','subject',pairs(Cloud.subjects),row.subject)+
        pick('ประเภท','type',pairs(Catalog.types),row.type)+'</div>'+
        field('ชื่อชุดการเรียนรู้','unit',row.unit)+field('ลิงก์ HTTPS หรือไฟล์ในคลัง','url',row.url,2048)+
        field('คำอธิบายสั้น (ถ้ามี)','description',row.description,160,true)+
        field('คำค้น (ถ้ามี)','tags',row.tags,250,true)+
        '<label class="pin-row"><input type="checkbox" name="pinned" '+(row.pinned?'checked':'')+'>ปักหมุดไว้ด้านบน</label>'+
        '<div class="tools"><button class="btn primary">บันทึกลงชีต</button>'+button('cancel','ยกเลิก','x')+'</div></form>');
      $('cancel').onclick=list;
      $('editor').onsubmit=e=>{
        e.preventDefault();
        const form=new FormData(e.currentTarget);
        const resource=Object.fromEntries([...form].map(([key,value])=>[key,value.trim()]));
        Object.assign(resource,{grade:+resource.grade,term:+resource.term,pinned:form.has('pinned')});
        if (!Catalog.validUrl(resource.url)) {
          $('problem').textContent='ตรวจลิงก์ HTTPS หรือเส้นทางไฟล์ในคลัง';
          e.currentTarget.elements.url.focus();
          return;
        }
        save(row.id?'update':'create',row,resource);
      };
    }
    function save(action,{id,updatedAt},resource) {
      run(()=>Cloud.request(action,{pin,id,updatedAt,resource}),data=>{
        update(data);
        toast(action==='delete'?'ลบรายการแล้ว':'บันทึกลงชีตแล้ว');
      });
    }
    function scores(records) {
      const entries=[...records].reverse();
      page('คะแนนใบงาน',
        '<div class="tools">'+button('download','ดาวน์โหลด CSV','download','primary')+
        '<a class="btn" href="worksheet.html?mode=teacher&amp;panel=records">วิเคราะห์ไฟล์ CSV</a></div>'+
        '<p class="notice">'+entries.length+' รายการ · แสดงรายการล่าสุดก่อน เก็บไฟล์คะแนนไว้ในที่ส่วนตัว</p>'+
        entries.map(r=>'<div class="res cloud-row"><div><small>'+esc(r.classRoom)+' · เลขที่ '+esc(r.studentNo)+'</small>'+
          '<b>'+esc(r.studentName)+'</b><small>'+esc(r.worksheetId)+' · '+
          esc(new Date(r.timestamp).toLocaleString('th-TH'))+'</small></div><strong>'+esc(r.score)+' / '+esc(r.total)+'</strong></div>').join(''));
      $('download').disabled=!records.length;
      $('download').onclick=()=>{
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([Cloud.csv(records)],{type:'text/csv;charset=utf-8'}));
        link.download='kru-do-math-submissions.csv';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      };
    }
    modal('KRU DO MATH · Google Sheets','พื้นที่ครู',
      '<p class="notice">ใส่ PIN เพื่อแก้ไขคลังและดูคะแนน ปิดหน้าต่างนี้เพื่อออกจากระบบ</p>'+
      '<form id="editor"><label>PIN ครู<input name="pin" type="password" inputmode="numeric" autocomplete="off" required pattern="[0-9]{6,12}" maxlength="12" placeholder="ตัวเลข 6–12 หลัก"></label>'+
      error+'<button class="btn primary">เข้าสู่พื้นที่ครู</button></form>');
    const input=$('editor').elements.pin;
    input.focus();
    $('editor').onsubmit=e=>{
      e.preventDefault();
      const value=input.value;
      run(()=>Cloud.request('login',{pin:value}),data=>{pin=value;input.value='';update(data)});
    };
  }
  return {open};
})();
