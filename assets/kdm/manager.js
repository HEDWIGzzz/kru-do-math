let tab=0,filter='',deadline=0,session='',rev=0,versions=[],serverRows=[],busy=false,epoch=0
const errors={EXPIRED:'หมดเวลาใช้งาน กรุณาเข้าสู่ระบบอีกครั้ง',LOGIN:'รหัสผ่านไม่ถูกต้อง',WAIT:'ลองใหม่อีกครั้งใน 5 นาที',SETUP:'ยังไม่ได้ตั้งค่าระบบครู',BUSY:'มีรายการกำลังบันทึก กรุณาลองอีกครั้ง',CONFLICT:'มีการแก้ไขจากเครื่องอื่น โหลดข้อมูลล่าสุดก่อนบันทึกใหม่',DUPLICATE:'มีลิงก์นี้ในคลังแล้ว',LINK:'กรุณาใช้ลิงก์ https ที่เปิดได้',INPUT:'ตรวจชื่อ ลิงก์ และความยาวของรายละเอียด',MISSING:'รายการไม่ครบ กรุณาโหลดใหม่'}
const clone=a=>JSON.parse(JSON.stringify(a))
function snapshot(data){
 rev=data.rev;versions=data.history||[];serverRows=clone(data.rows);rows=clone(data.rows);render()
}
async function api(action,d={}){
 if(DEMO)return simulate(action,d)
 if(staticMode&&action==='catalog')return {rows:DB,rev:0}
 const endpoint=window.KDM_ENDPOINT
 if(!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/api$/.test(endpoint||''))throw Error('SETUP')
 const active=session
 const r=await fetch(endpoint,{method:'POST',keepalive:['submit','logout'].includes(action),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...d,action,token:session,rev}),signal:AbortSignal.timeout(30000)})
 const v=await r.json()
 if(active&&session===active&&action!=='logout'){
  if(v.error==='EXPIRED'){session='';signout();note(errors.EXPIRED)}
  else if(v.ok&&!['catalog','begin','submit','watchRound','examClock','resolveRound'].includes(action))deadline=Date.now()+600000
 }
 if(active&&action!=='logout'&&session!==active)throw Error('EXPIRED')
 if(!v.ok)throw Error(v.error)
 return v
}
function signout(){
 epoch++
 if(session){api('logout').catch(()=>{});session=''}
 admin=false;busy=false;versions=[];rows=(serverRows.length?serverRows:rows).filter(r=>!r.trash&&!r.hidden&&!r.draft).map(overview_)
 serverRows=[];if(dlg.open)dlg.close()
 render()
}
window.addEventListener('pagehide',()=>{if(admin)signout()})
function teacher(){
 if(staticMode)return modal('พื้นที่ครู','<p>ยังไม่ได้เชื่อมระบบจัดการคลัง จึงยังแก้ไขรายการหรือบันทึกคะแนนไม่ได้</p><div class="actions">'+btn('guest','เปิดกระดานสอน','primary')+btn('close','ปิด','outline')+'</div>')
 if(admin&&Date.now()<deadline)return dashboard()
 if(admin){signout();return}
 modal('พื้นที่ครู','<p>'+(DEMO?'โหมดทดลอง · ใช้รหัสสมมติ ข้อมูลเก็บไว้ในเครื่องนี้':'เข้าสู่ระบบเพื่อจัดการคลังสื่อ')+'</p><form id="login"><label>'+(DEMO&&!demoPass?'ตั้งรหัสทดลองสำหรับครั้งนี้':'รหัสผ่าน')+'<input type="password" maxlength="128" required minlength="'+(DEMO?4:1)+'" autocomplete="'+(DEMO?'off':'current-password')+'" id="pw"></label><button class="primary">เข้าพื้นที่ครู</button><small id="reason" role="alert">'+(DEMO?'อย่างน้อย 4 ตัวอักษร รหัสจะหายเมื่อโหลดหน้าใหม่':'ออกจากระบบเมื่อไม่ได้ใช้งาน 10 นาที')+'</small></form>')
 $('#login').onsubmit=async e=>{
 e.preventDefault();if(busy)return
 let request=++epoch;busy=true;let pw=$('#pw'),v=pw.value;pw.value='';$('#reason').textContent='กำลังตรวจสอบ…'
 try{
 let data=await api('login',{password:v});if(request!==epoch||!dlg.open)return
 session=data.token;admin=true;deadline=Date.now()+600000;tab=0;filter='';snapshot(data);if(new URLSearchParams(location.search).get('teacher')==='results')report();else dashboard()
 }catch(err){if($('#reason'))$('#reason').textContent=errors[err.message]||'ติดต่อระบบครูไม่ได้'}finally{if(request===epoch)busy=false}
 }
}
setInterval(()=>{if(admin&&Date.now()>=deadline){signout();note(errors.EXPIRED)}},2000)
async function commit(action='save',version){
 if(!admin||busy)return
 if(Date.now()>=deadline){signout();return}
 busy=true;let request=epoch
 modal('กำลังบันทึก','<p>รอสักครู่…</p>')
 try{
 let data=await api(action,action==='save'?{rows}:{version})
 if(request!==epoch||!admin)return
 snapshot(data);deadline=Date.now()+600000;dashboard();note(action==='read'?'โหลดข้อมูลล่าสุดแล้ว':'บันทึกแล้ว')
 }catch(e){
 if(request!==epoch)return
 rows=clone(serverRows)
 if(e.message==='EXPIRED'){signout();note(errors.EXPIRED);return}
 modal('ยังไม่ได้ยืนยันการบันทึก','<p>'+esc(errors[e.message]||'ตรวจการเชื่อมต่อแล้วโหลดข้อมูลอีกครั้ง')+'</p><div class="actions">'+btn('refresh','โหลดข้อมูลล่าสุด','primary')+btn('back','กลับ','outline')+'</div>')
 }finally{if(request===epoch)busy=false}
}
const menus=['ภาพรวม','สื่อการสอน','ใบงาน','ข้อสอบ','เกม','เครื่องมือสอน','ถังขยะ','การเชื่อมต่อ','ฉบับร่าง','ประวัติการแก้ไข','ผลคะแนน']
function dashboard(){
 if(!admin)return teacher()
 let body=''
 if(!tab)body='<div class="bar"><h3>คลังของครู</h3>'+btn('refresh',ico('rotate-ccw')+' โหลดล่าสุด','link')+'</div><div class="stats">'+cats.slice(0,4).map((t,i)=>btn('tab:'+(i+1),ico(['book-open','file-text','sheet','award'][i])+'<strong>'+live().filter(r=>r.k===i).length+'</strong>'+t,'stat')).join('')+'</div><h3>รายการที่ซ่อนไว้</h3>'+ (rows.filter(r=>r.hidden&&!r.trash&&!r.draft).map(r=>'<div class="rowcard"><div>'+esc(r.t)+'</div>'+btn('hide:'+r.id,'แสดงในคลัง','link')+'</div>').join('')||'<p>ไม่มีรายการ</p>')
 else if(tab===5)body='<h3>สอนหน้าห้อง</h3><div id="toolShelf">'+btn('board',ico('pencil')+'กระดาน'+'<small>เขียนหลายหน้า เปิดหรือปิดตาราง</small>')+btn('timer',ico('clock')+'จับเวลา'+'<small>ตั้งเวลาแล้วกลับไปสอนต่อ</small>')+btn('random',ico('shuffle')+'สุ่มชื่อ'+'<small>สุ่มทีละคนจนครบห้อง</small>')+btn('tab:3',ico('sheet')+'เฉลยข้อสอบ'+'<small>เลือกชุดที่ครูสร้างแล้วกดสอน</small>')+'</div><h3>โจทย์ตัวอย่าง</h3>'+Object.keys(worked).map(find).filter(r=>r&&!r.trash&&!r.hidden).map(r=>'<div class="rowcard"><div>'+esc(r.t)+'<small>'+grade(r.g)+'</small></div>'+btn('board:'+r.id,'กดสอน','link')+'</div>').join('')
 else if(tab===7)body=(DEMO?'':'<h3>บัญชีครู</h3><p>ใช้เมื่อลืมออกจากระบบบนเครื่องอื่น แท็บนี้จะยังใช้งานได้</p><button type="button" class="outline" id="otherSessions">ออกจากระบบที่อื่น</button>')+
 '<h3>คลังสื่อ</h3><div class="actions">'+btn('tab:9','ประวัติและกู้คืน','outline')+btn('backup','ดาวน์โหลดคลังสื่อ (.json)','outline')+'</div>'+
 '<h3>ฐานข้อมูล</h3><p>'+(DEMO?'กำลังใช้ข้อมูลตัวอย่างในเครื่อง':'Cloudflare D1 · คลังรุ่นที่ '+rev)+'</p>'
 else if(tab===9)body='<h3>ประวัติการแก้ไข</h3><p>กู้คืนแล้วจะบันทึกเป็นรุ่นใหม่</p>'+versions.map(([v,stamp,title])=>'<div class="rowcard"><div>รุ่น '+Number(v)+' · '+esc(title)+'<small>'+esc(new Date(stamp).toLocaleString('th-TH'))+'</small></div>'+(v===rev?'รุ่นปัจจุบัน':btn('rollback:'+v,'กู้คืน','outline'))+'</div>').join('')
 else body='<div class="bar"><h3>'+menus[tab]+'</h3>'+(tab===2||tab===3?btn('make',ico('plus')+' สร้าง'+taskName(tab-1),'primary')+btn('edit','เพิ่มลิงก์','link'):[6,8].includes(tab)?'':btn('edit',ico('plus')+' เพิ่มรายการ','primary'))+'</div><input id="filter" type="search" placeholder="ค้นหาในหมวดนี้" aria-label="ค้นหาในหมวดนี้" value="'+esc(filter)+'"><div id="manage"></div>'
 const areas=[[0,'หน้าหลัก','layout-grid'],[1,'คลังสื่อ','book-open'],[3,'ข้อสอบ','award'],[10,'ผลสอบ','sheet'],[5,'เครื่องมือสอน','pencil'],[7,'ตั้งค่า','settings-2']]
 const library=[1,2,4,8,6]
 const parent=library.includes(tab)?1:tab===9?7:tab
 if(parent===1)body='<div class="tabs4">'+library.map(i=>btn('tab:'+i,menus[i]+([6,8].includes(i)?' ('+rows.filter(r=>i===6?r.trash:r.draft&&!r.trash).length+')':''),tab===i?'on':'')).join('')+'</div>'+body
 if(tab===9)body=btn('tab:7','กลับไปตั้งค่า','link')+body
 modal(DEMO?'พื้นที่ครู · ทดลอง':'พื้นที่ครู','<div class="panel"><aside class="areas4">'+areas.map(([i,title,image])=>btn('tab:'+i,ico(image)+title,parent===i?'on':'')).join('')+btn('close','ออกจากระบบ')+'</aside><div>'+body+'</div></div>',true)
 if(tab===7&&!DEMO)$('#otherSessions').onclick=confirmOtherSessions
 if(tab===3&&!DEMO)$('#filter').insertAdjacentHTML('beforebegin','<div class="actions"><a class="outline" href="circle-m3.html">วงกลม ม.3 · คลังส่วนตัวและรอบสอบ</a></div>')
 libraryTools()
 if($('#filter')){$('#filter').oninput=e=>{filter=e.target.value;manage()};manage()}
}
function manage(){
 let a=rows.filter(r=>(tab===6?r.trash:!r.trash&&(tab===8?r.draft:!r.draft&&r.k===tab-1))&&match(r,filter))
 if($('#libFilters')){
  const g=$('#libGrade').value,t=$('#libTerm').value,k=$('#libKind')?.value,s=$('#libStatus')?.value
  a=a.filter(r=>(!g||g===r.g)&&(!t||t===String(r.term))&&(!k||k===String(r.k))&&(!s||!!r.hidden===(s==='hidden')))
 }
 $('#manage').innerHTML=a.map(r=>'<div class="rowcard" draggable="true" data-id="'+r.id+'"><div>'+esc(r.t)+'<small>'+grade(r.g)+' · '+cats[r.k]+(r.hidden?' · ซ่อนไว้':'')+'</small></div>'+(tab===6?btn('restore:'+r.id,'กู้คืน','link'):(r.task&&!r.draft&&!r.hidden?btn('give:'+r.id,ico('qr-code')+(DEMO?' ลองทำ':r.k===2?' จัดการรอบสอบ':' แจกงาน'),'link'):'')+btn('board:'+r.id,ico('presentation')+' สอน','link')+(r.task&&r.k===2&&r.id!=='circle-m3-20'?btn('copyExam:'+r.id,'คัดลอกชุด','link'):'')+(r.task?btn('edit:'+r.id,'ตั้งค่าและแก้ไข','link'):icon('edit:'+r.id,'pencil','แก้ไข'))+(r.draft?btn('publish:'+r.id,'เผยแพร่','link'):btn('hide:'+r.id,r.hidden?'แสดง':'ซ่อน','link'))+btn('trash:'+r.id,'ลบ','link'))+'</div>').join('')||'<p>ไม่มีรายการ</p>'
 KruIcons.render($('#manage'))
 bindLibrary(a)
 for(let el of dlg.querySelectorAll('[data-id]')){
 el.ondragstart=e=>e.dataTransfer.setData('text/plain',el.dataset.id);el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();let a=find(e.dataTransfer.getData('text/plain')),b=find(el.dataset.id);if(admin&&!busy&&a&&b&&a!==b&&a.k===b.k&&$('#manage').querySelector('[data-id="'+a.id+'"]')){const i=rows.indexOf(b);rows.splice(rows.indexOf(a),1);rows.splice(i,0,a);commit()}}}
}
function edit(r){
if(r?.task)return compose(r)
 let x=r||{g:'p1',term:1,k:tab>=1&&tab<=4?tab-1:0}
 modal(r?(r.id?'แก้ไขรายการ':'คัดลอกรายการ'):'เพิ่มรายการ','<form id="edit"><label>ชื่อ<input required name="t" maxlength="150" value="'+esc(x.t)+'"></label><div class="row"><label>ชั้น<select name="g">'+opts(['0',...grades],grade,x.g)+'</select></label><label>เทอม<select name="term">'+opts([0,1,2],i=>i||'ทั้งปี',x.term)+'</select></label></div><label>หมวด<select name="k">'+opts([0,1,2,3],i=>cats[i],x.k)+'</select></label><label>ลิงก์ไฟล์หรือเว็บไซต์<input aria-describedby="linkHelp" placeholder="https://" name="url" type="url" required maxlength="2048" pattern="https://.+" value="'+esc(x.url)+'"></label><small id="linkHelp">วางลิงก์จาก Google Drive หรือเว็บไซต์อื่น ตรวจสิทธิ์ให้นักเรียนเปิดไฟล์ได้ก่อนเผยแพร่</small><label>รายละเอียด<textarea maxlength="2000" name="d">'+esc(x.d)+'</textarea></label><div class="actions"><button class="primary">ดูตัวอย่าง</button>'+btn('back','ยกเลิก','outline')+'</div></form>')
 $('#edit').onsubmit=e=>{
 e.preventDefault();if(!admin)return
 let d=Object.fromEntries(new FormData(e.target));d.k=+d.k;d.term=+d.term;d.url=d.url.trim();d.t=d.t.trim()
 try{if(new URL(d.url).protocol!=='https:')throw Error()}catch{return note('กรุณาใส่ลิงก์ https:// ที่ถูกต้อง')}
 if(!d.t||!/^https:\/\/[a-z0-9.-]+(?::\d{1,5})?(?:[/?#][^\s\\]*)?$/i.test(d.url))return note('ตรวจชื่อและลิงก์อีกครั้ง')
 if(rows.some(y=>y.id!==x.id&&!y.trash&&!y.draft&&y.url===d.url))return note(errors.DUPLICATE)
 let y={...x,...d};if(!y.id){y.id='local'+Date.now();y.p=['graph','paper','quiz','trophy'][d.k]}
 modal('ตรวจรายการก่อนบันทึก','<h3>'+esc(y.t)+'</h3><small>'+classOf(y)+' · '+cats[y.k]+'</small><p>'+esc(y.d)+'</p><a target="_blank" rel="noopener noreferrer" class="link" href="'+esc(y.url)+'">ลองเปิดลิงก์ ↗</a><div class="actions">'+btn('confirm',y.hidden?'บันทึกแบบซ่อน':'แสดงในคลัง','primary')+btn('draft','เก็บเป็นร่าง','outline')+btn('resume','แก้ไข','link')+'</div>')
 const apply=draft=>{if(!admin||busy)return;y.draft=draft;let i=rows.findIndex(v=>v.id===y.id);if(i<0)rows.unshift(y);else rows[i]=y;tab=draft?8:y.k+1;filter='';commit()}
 $('[data-a=confirm]').onclick=()=>apply(false);$('[data-a=draft]').onclick=()=>apply(true);$('[data-a=resume]').onclick=()=>edit(y)
 }
}

function confirmOtherSessions(){
 if(!admin||busy||DEMO)return
 if(Date.now()>=deadline){signout();note(errors.EXPIRED);return}
 modal('ออกจากระบบที่อื่น','<p>เครื่องและแท็บอื่นจะต้องเข้าสู่พื้นที่ครูใหม่ งานที่ยังไม่ได้บันทึกอาจหาย การสอบของนักเรียนจะดำเนินต่อไป</p><form id="revokeForm"><label>รหัสผ่านครู<input type="password" id="revokePassword" required maxlength="128" autocomplete="current-password"></label><div class="actions"><button type="submit" id="revokeSubmit" class="primary">ยืนยันออกจากระบบที่อื่น</button><button type="button" id="revokeCancel" class="outline">ยกเลิก</button></div><p role="status" id="revokeStatus"></p></form>')
 const form=$('#revokeForm'),field=$('#revokePassword'),submit=$('#revokeSubmit'),cancel=$('#revokeCancel'),status=$('#revokeStatus'),request=epoch
 cancel.onclick=()=>{field.value='';dashboard()}
 field.focus()
 form.onsubmit=async event=>{
  event.preventDefault()
  if(!admin||busy||request!==epoch||!field.value||!form.isConnected)return
  if(Date.now()>=deadline){signout();note(errors.EXPIRED);return}
  const password=field.value
  field.value=''
  busy=submit.disabled=cancel.disabled=field.disabled=true
  status.textContent='กำลังตรวจสอบ…'
  try{
   const result=await api('revokeSessions',{password})
   if(!admin||request!==epoch||!form.isConnected)return
   if(!Number.isSafeInteger(result.revoked)||result.revoked<0)throw Error('SERVER')
   dashboard()
   note(result.revoked?'ออกจากระบบที่อื่นแล้ว':'ไม่มีการเข้าสู่ระบบอื่น')
  }catch(e){
   if(admin&&request===epoch&&form.isConnected)status.textContent=errors[e.message]||'ยังยืนยันผลไม่ได้ กรุณาตรวจการเชื่อมต่อแล้วลองอีกครั้ง'
  }finally{
   if(request===epoch){
    busy=submit.disabled=cancel.disabled=field.disabled=false
    if(form.isConnected)field.focus()
   }
  }
 }
}
function libraryTools(){
 const host=$('#manage')
 if(!host?.ownerDocument||![1,2,4,6,8].includes(tab))return
 const select=(id,label,values,format)=>'<label>'+label+'<select id="'+id+'"><option value="">ทั้งหมด</option>'+opts(values,format,'')+'</select></label>'
 const state=tab===6||tab===8?select('libKind','หมวด',[0,1,2,3],k=>cats[k]):select('libStatus','สถานะ',['visible','hidden'],v=>v==='visible'?'เผยแพร่แล้ว':'ซ่อนไว้')
 host.insertAdjacentHTML('beforebegin','<div class="compose-row" id="libFilters">'+select('libGrade','ชั้น',['0',...grades],grade)+select('libTerm','ภาคเรียน',[0,1,2],t=>t||'ทั้งปี')+state+'</div><div class="actions"><button type="button" class="link" id="libReset">ล้างตัวกรอง</button><button type="button" class="outline" id="libAll"></button><span id="libCount" role="status"></span></div><div class="actions" id="libActions"></div>')
 $('#libFilters').onchange=manage
 $('#libReset').onclick=()=>{
  for(const el of $('#libFilters').querySelectorAll('select'))el.value=''
  $('#filter').value=filter='';manage()
 }
}
function copyResource(r){
 if(!admin||busy||!r||r.trash||r.k===2)return
 const x=clone(r)
 x.id='';x.t=('สำเนา '+x.t).slice(0,150);x.draft=true;x.hidden=false
 if(x.task)return compose(x)
 x.url=''
 edit(x)
 $('#linkHelp').textContent='ใส่ลิงก์ใหม่สำหรับสำเนา ลิงก์เดิมยังอยู่ที่ต้นฉบับ'
}
function bindLibrary(list){
 const root=$('#manage')
 if(!$('#libFilters'))return
 const selected=new Set(),scope=tab,current=epoch,version=rev
 const controls=$('#libActions'),all=$('#libAll')
 const choices=tab===6?{restore:'กู้คืน'}:tab===8?{publish:'เผยแพร่',trash:'ย้ายไปถังขยะ'}:{hide:'ซ่อน',show:'แสดงในคลัง',trash:'ย้ายไปถังขยะ'}
 function paint(){
  $('#libCount').textContent='เลือก '+selected.size+' จาก '+list.length+' รายการ'
  all.disabled=!list.length
  all.textContent=list.length&&selected.size===list.length?'ยกเลิกการเลือก':'เลือกทั้งหมดที่แสดง'
  controls.replaceChildren()
  if(!selected.size)return
  for(const [op,title] of Object.entries(choices)){
   const affected=list.filter(r=>selected.has(r.id)&&(op==='hide'?!r.hidden:op==='show'?!!r.hidden:true))
   if(!affected.length)continue
   const b=document.createElement('button')
   b.type='button';b.className='outline';b.textContent=title+' ('+affected.length+')';b.dataset.batch=op
   b.onclick=()=>{
    if(!admin||busy||epoch!==current||version!==rev||tab!==scope||!root.isConnected)return
    const ids=new Set(affected.map(r=>r.id))
    const next=rows.map(r=>!ids.has(r.id)?r:{...r,...({restore:{trash:false},publish:{draft:false,hidden:false},hide:{hidden:true},show:{hidden:false},trash:{trash:true}}[op])})
    const seen=new Set()
    for(const r of next)if(!r.trash&&!r.draft){
     if(seen.has(r.url))return note(errors.DUPLICATE)
     seen.add(r.url)
    }
    modal(title+' '+ids.size+' รายการ','<ol>'+affected.map(r=>'<li>'+esc(r.t)+' · '+grade(r.g)+' · '+esc(cats[r.k])+'</li>').join('')+'</ol><div class="actions"><button type="button" id="libConfirm" class="primary">ยืนยัน</button>'+btn('back','ยกเลิก','outline')+'</div>')
    $('#libConfirm').onclick=()=>{
     if(!admin||busy||epoch!==current||version!==rev||tab!==scope)return
     if(Date.now()>=deadline)return signout()
     rows=next;commit()
    }
   }
   controls.append(b)
  }
 }
 const boxes=[]
 for(const [i,card] of [...root.querySelectorAll('[data-id]')].entries()){
  const r=list[i],box=document.createElement('input')
  box.type='checkbox';box.setAttribute('aria-label','เลือก '+r.t);box.style.cssText='width:24px;height:24px;flex:none;cursor:pointer'
  box.onchange=()=>{if(box.checked)selected.add(r.id);else selected.delete(r.id);paint()}
  card.firstElementChild.prepend(box);boxes.push(box)
  if(tab!==6&&r.k!==2){
   const copy=document.createElement('button');copy.type='button';copy.className='link';copy.textContent='คัดลอก';copy.dataset.copy=r.id
   copy.onclick=()=>copyResource(r);card.append(copy)
  }
 }
 all.onclick=()=>{
  const value=selected.size!==list.length
  selected.clear();boxes.forEach((b,i)=>{b.checked=value;if(value)selected.add(list[i].id)});paint()
 }
 paint()
}
