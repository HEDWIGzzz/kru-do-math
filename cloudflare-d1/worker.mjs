function check_(value,msg){if(!value)throw Object.assign(new Error(msg),{tag:msg})}

function plain_(v,n){return typeof v==='string'&&v.length<=n}
function validate_(a){
 check_(Array.isArray(a)&&a.length&&a.length<=800&&JSON.stringify(a).length<=MAX,'INPUT')
 const ids=new Set(),seen=new Set()
 for(const r of a){
 check_(r&&Object.keys(r).every(k=>'id set g term ch k t sub d tags p url hidden trash draft task'.split(' ').includes(k)),'INPUT')
 check_(plain_(r.id,90)&&/^[a-z0-9-]+$/.test(r.id)&&!ids.has(r.id),'INPUT');ids.add(r.id)
 check_(plain_(r.g,2)&&/^(0|p?[1-6])$/.test(r.g)&&[0,1,2].includes(r.term)&&[0,1,2,3].includes(r.k),'INPUT')
 check_(plain_(r.t,150)&&r.t.trim()&&plain_(r.p,55)&&/^[a-z0-9-]+$/i.test(r.p),'INPUT')
 for(const k of ['hidden','trash','draft'])check_(r[k]===undefined||typeof r[k]==='boolean','INPUT')
 for(const k of ['sub','tags','d','ch','set'])check_(r[k]===undefined||plain_(r[k],2000),'INPUT')
 if(r.task){validTask_(r);validDates(r.task)}
 check_(plain_(r.url,2048)&&/^https:\/\/[a-z0-9.-]+(?::\d{1,5})?(?:[/?#][^\s\\]*)?$/i.test(r.url),'LINK')
 if(!r.trash&&!r.draft){check_(!seen.has(r.url),'DUPLICATE');seen.add(r.url)}
 }
 return a
}

function verify_(v,k='INPUT'){if(!v)throw Object.assign(new Error(k),{tag:k})}
function numeric_(s){
 const t=String(s).trim().replace(/−/g,'-').replace(/[๐-๙]/g,c=>c.charCodeAt(0)-3664)
 if(/^[-+]?(?:\d{1,9}(?:\.\d{0,8})?|\.\d{1,8})$/.test(t)){
 let part=t.replace(/^[-+]/,'').split('.'),d=part[1]||''
 return [(t.startsWith('-')?-1:1)*Number(part[0]+d),10**d.length].every(Number.isSafeInteger)?[(t.startsWith('-')?-1:1)*Number(part[0]+d),10**d.length]:null
 }
 let pair=t.match(/^([-+]?\d{1,9})\s*\/\s*([-+]?\d{1,9})$/)
 return pair&&Number(pair[2])?[Number(pair[1]),Number(pair[2])]:null
}
function same_(v,w){
 let a=numeric_(v),b=numeric_(w);if(!a||!b)return false
 function reduce([n,d]){let x=Math.abs(n),y=Math.abs(d);while(y){let r=x%y;x=y;y=r}return [Math.sign(d)*n/x,Math.abs(d)/x].join('/')}
 return reduce(a)===reduce(b)
}
function examKey(text,image=''){
 return JSON.stringify([text.normalize('NFC').trim().replace(/\s+/gu,' '),image.trim()])
}
function examChecks(items){
 const seen=new Set()
 for(const q of items){
  if(q.image!==undefined){
   verify_(typeof q.image==='string'&&q.image.length<=500&&/^https:\/\/hedwigzzz\.github\.io\/kru-do-math\/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp)$/i.test(q.image)&&typeof q.alt==='string'&&q.alt.trim()&&q.alt.length<=180,'IMAGE')
  }
  const key=examKey(q.text,q.image)
  verify_(!seen.has(key),'REPEAT');seen.add(key)
  for(let i=0;i<q.options.length;i++)for(let j=0;j<i;j++){
   const a=q.options[i].trim(),b=q.options[j].trim()
   verify_(examKey(a)!==examKey(b)&&!same_(a,b),'CHOICES')
  }
 }
}
function validTask_(r){
 let t=r.task
 verify_([1,2].includes(r.k)&&t&&Number.isInteger(t.minutes)&&t.minutes>=0&&t.minutes<=180)
 verify_(['shuffle','mix','reveal'].every(k=>typeof t[k]==='boolean'))
 verify_(Array.isArray(t.items)&&t.items.length>0&&t.items.length<=40&&JSON.stringify(t).length<34000)
 const str=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n
 for(let x of t.items){
 verify_(x&&str(x.text,500)&&Number.isInteger(x.points)&&x.points>=1&&x.points<=100&&typeof x.why==='string'&&x.why.length<=500)
 verify_(Array.isArray(x.options))
 if(!x.options.length)verify_(str(x.key,32)&&numeric_(x.key),'NUMBER')
 else verify_(x.options.length===4&&x.options.every(o=>str(o,180))&&new Set(x.options.map(o=>o.trim())).size===4&&Number.isInteger(x.key)&&x.key>=0&&x.key<4,'CHOICES')
 }
}
function overview_(r){
 if(!r.task)return r
 let t=r.task
 return {id:r.id,t:r.t,k:r.k,g:r.g,term:r.term,p:r.p,d:r.d,task:{guard:!!t.guard,minutes:t.minutes,total:t.items.reduce((s,q)=>s+q.points,0),count:t.items.length,reveal:t.reveal}}
}
function shuffle_(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function begin_(r,d,token,now){
 verify_(r&&r.task&&!r.draft&&!r.hidden&&!r.trash,'CLOSED');validTask_(r)
 for(let v of [d.room,d.code])verify_(typeof v==='string'&&/^[ก-๙A-Za-z0-9.\/_ -]{1,24}$/.test(v)&&v===v.trim())
 const studentName=typeof d.studentName==='string'?d.studentName.trim().replace(/ +/g,' '):''
 if(r.k===2){
   verify_(studentName.length<=100&&/^[\p{L}\p{M} .’'-]+$/u.test(studentName)&&/\p{L}/u.test(studentName),'INPUT')
   verify_(/^[0-9]{1,3}$/.test(d.code)&&Number(d.code)>0&&/[ก-๙A-Za-z0-9]/.test(d.room),'INPUT')
 }else if(studentName)verify_(studentName.length<=100,'INPUT')
 let items=JSON.parse(JSON.stringify(r.task.items));items.forEach((x,i)=>x.qid=x.fig||i+1)
 if(r.task.shuffle)shuffle_(items)
 for(let x of items)if(r.task.mix&&x.options.length){let correct=x.options[x.key];shuffle_(x.options);x.key=x.options.indexOf(correct)}
 return {guard:!!r.task.guard,token,start:now,end:r.task.minutes?now+r.task.minutes*60000:0,id:r.id,title:r.t,room:d.room,code:d.code,studentName,kind:r.k,reveal:r.task.reveal,items}
}
function student_(a){
 return {guard:a.guard,token:a.token,seconds:a.end?(a.end-a.start)/1000:0,items:a.items.map(({text,points,options,fig,topic,params,image,alt})=>({text,points,options,fig,topic,params,image,alt}))}
}
function finish_(a,d,now){
 if(a.result)return a.result
 verify_(!a.end||now<=a.end+15000,'LATE')
 verify_(Array.isArray(d.answers)&&a.items.length===d.answers.length)
 let score=0,total=0,review=[]
 a.items.forEach((x,i)=>{
 let v=d.answers[i];verify_(typeof v==='string'&&v.length<=32)
 let ok=x.options.length?v===String(x.key):same_(v,x.key)
 if(ok)score+=x.points
 total+=x.points
 if(a.reveal)review.push({text:x.text,ok,answer:x.options.length?x.options[x.key]:x.key,why:x.why})
 })
 a.reason=a.guard&&['hidden','blur','exit'].includes(d.reason)?d.reason:(a.end&&now>=a.end?'time':'manual');a.result={score,total,review};a.done=now
 return a.result
}
function studentResult(a){
 if(a.circle?.showScore===false)return {receipt:a.result.receipt,hidden:true,review:[],...(a.fromCheckpoint?{fromCheckpoint:true}:{})}
 return a.result
}
function scoreRow_(a){return {pass:a.circle?.pass??a.pass??null,fromCheckpoint:!!a.fromCheckpoint,leaveCount:a.leaveCount,totalAwaySeconds:a.totalAwaySeconds,used:a.used,link:a.link,reason:a.reason,id:a.id,title:a.title,kind:a.kind,room:a.room,code:a.code,studentName:a.studentName||'',done:a.done,score:a.result.score,total:a.result.total}}

function seed_(){return [{"id":"m4-functions-0","set":"m4-functions","g":"4","term":2,"ch":"","k":0,"t":"กราฟและเส้นทดสอบแนวตั้ง","sub":"ความสัมพันธ์และฟังก์ชัน","d":"เลื่อนเส้นแนวตั้งเพื่อนับจุดตัด แล้วดูว่ากราฟใดเป็นฟังก์ชัน","tags":"ฟังก์ชั่น ฟังก์ชัน 3D ความสัมพันธ์และฟังก์ชัน พาราโบลา วงกลม จุดตัด","p":"curve","url":"https://hedwigzzz.github.io/kru-do-math/3d-function.html?view=vertical"},{"id":"m4-functions-1","set":"m4-functions","g":"4","term":2,"ch":"","k":0,"t":"แผนภาพการจับคู่","sub":"ความสัมพันธ์และฟังก์ชัน","d":"จับคู่สมาชิกของสองเซต แล้วดูว่าแบบใดเป็นฟังก์ชัน","tags":"ฟังก์ชั่น ฟังก์ชัน 3D ความสัมพันธ์และฟังก์ชัน คู่อันดับ เซต ลูกศร","p":"sets","url":"https://hedwigzzz.github.io/kru-do-math/3d-function.html?view=mapping"},{"id":"m4-functions-2","set":"m4-functions","g":"4","term":2,"ch":"","k":0,"t":"พื้นผิว 3 มิติ","sub":"ความสัมพันธ์และฟังก์ชัน","d":"หมุนกราฟและเลื่อนจุดเพื่อดูว่าค่า x และ y ส่งผลต่อความสูง z อย่างไร","tags":"ฟังก์ชั่น ฟังก์ชัน 3D ความสัมพันธ์และฟังก์ชัน กราฟสามมิติ พิกัด","p":"graph","url":"https://hedwigzzz.github.io/kru-do-math/3d-function.html?view=3d"},{"id":"m4-functions-3","set":"m4-functions","g":"4","term":2,"ch":"","k":1,"t":"กราฟใดเป็นฟังก์ชัน","sub":"ความสัมพันธ์และฟังก์ชัน","d":"ทดลองเลื่อนเส้นทดสอบ ตอบคำถาม แล้วอ่านคำอธิบายรายข้อ","tags":"ฟังก์ชั่น ฟังก์ชัน 3D ความสัมพันธ์และฟังก์ชัน พาราโบลา วงกลม จุดตัด ฝึก ตรวจคำตอบ","p":"paper","url":"https://hedwigzzz.github.io/kru-do-math/worksheet.html?mode=student"},{"id":"m4-functions-4","set":"m4-functions","g":"4","term":2,"ch":"","k":0,"t":"ห้องเรียนฟังก์ชัน 3 มิติ","sub":"ความสัมพันธ์และฟังก์ชัน","d":"ลากจุดบนกราฟ สำรวจฟังก์ชันผกผันผ่านเส้น y = x และทดลองฟังก์ชันประกอบ","tags":"ฟังก์ชั่น ฟังก์ชัน 3D ความสัมพันธ์และฟังก์ชัน เชิงเส้น กำลังสอง ค่าสัมบูรณ์ เอกซ์โพเนนเชียล ลอการิทึม 3D","p":"log","url":"https://hedwigzzz.github.io/kru-do-math/media-functions.html"},{"id":"m4-functions-5","set":"m4-functions","g":"4","term":2,"ch":"","k":1,"t":"กราฟใดเป็นฟังก์ชัน · ชุดที่ 2","sub":"ความสัมพันธ์และฟังก์ชัน","d":"ใช้เส้นแนวตั้งหาหลักฐาน ลองสลับพิกัดและเลือกส่วนของกราฟที่เป็นฟังก์ชัน","tags":"ฟังก์ชั่น ฟังก์ชัน 3D ความสัมพันธ์และฟังก์ชัน กราฟ จุดตัด ตรวจคำตอบ ใบงาน 2","p":"paper","url":"https://hedwigzzz.github.io/kru-do-math/media-graph-practice.html?mode=student"},{"id":"m2-pythagoras-0","set":"m2-pythagoras","g":"2","term":1,"ch":"บทที่ 1","k":0,"t":"ทฤษฎีบทพีทาโกรัส","sub":"ทฤษฎีบทพีทาโกรัส","d":"ปรับด้านของสามเหลี่ยมมุมฉาก แล้วเทียบผลรวมพื้นที่บนด้านประกอบมุมฉากกับพื้นที่บนด้านตรงข้ามมุมฉาก","tags":" พีทากอรัส บทกลับ สามเหลี่ยม","p":"pyth","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=1"},{"id":"m2-basic-real-numbers-0","set":"m2-basic-real-numbers","g":"2","term":1,"ch":"บทที่ 2","k":0,"t":"ความรู้เบื้องต้นเกี่ยวกับจำนวนจริง","sub":"ความรู้เบื้องต้นเกี่ยวกับจำนวนจริง","d":"แปลงเศษส่วนเป็นทศนิยมและย้อนกลับ แล้วฝึกแยกจำนวนตรรกยะกับจำนวนอตรรกยะ","tags":" จำนวนจริง รากที่สอง รากที่สาม","p":"real","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=2"},{"id":"m2-prism-cylinder-0","set":"m2-prism-cylinder","g":"2","term":1,"ch":"บทที่ 3","k":0,"t":"ปริซึมและทรงกระบอก","sub":"ปริซึมและทรงกระบอก","d":"หมุนปริซึมและทรงกระบอก คลี่ผิวด้านข้าง แล้วปรับขนาดฐานและความสูงเพื่อเปรียบเทียบพื้นที่ผิวกับปริมาตร","tags":" 3D รูปคลี่","p":"prisms","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=3"},{"id":"m2-transformations-0","set":"m2-transformations","g":"2","term":1,"ch":"บทที่ 4","k":0,"t":"การแปลงทางเรขาคณิต","sub":"การแปลงทางเรขาคณิต","d":"เปรียบเทียบจุดเดิมกับภาพที่ได้จากการเลื่อนขนาน การสะท้อน และการหมุนบนระนาบพิกัด","tags":" จุดหมุน เส้นสะท้อน พิกัด","p":"transform","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=4"},{"id":"m2-exponents-0","set":"m2-exponents","g":"2","term":1,"ch":"บทที่ 5","k":0,"t":"สมบัติของเลขยกกำลัง","sub":"สมบัติของเลขยกกำลัง","d":"เปลี่ยนฐานและเลขชี้กำลังเพื่อตรวจสมบัติการคูณและหาร แล้วฝึกเขียนจำนวนในรูปสัญกรณ์วิทยาศาสตร์","tags":" เลขชี้กำลัง สัญกรณ์","p":"exp","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=5"},{"id":"m2-polynomials-0","set":"m2-polynomials","g":"2","term":1,"ch":"บทที่ 6","k":0,"t":"พหุนาม","sub":"พหุนาม","d":"ใช้แผ่นพีชคณิตรวมพจน์ที่คล้ายกัน สำรวจการคูณด้วยตารางพื้นที่ และฝึกหารพหุนาม","tags":" เอกนาม การบวก การลบ","p":"poly","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=6"},{"id":"m2-statistics-0","set":"m2-statistics","g":"2","term":2,"ch":"บทที่ 1","k":0,"t":"สถิติ (2)","sub":"สถิติ (2)","d":"สร้างแผนภาพจุดและต้น–ใบ ปรับช่วงชั้นของฮิสโทแกรม แล้วดูว่าค่าผิดปกติเปลี่ยนค่าเฉลี่ยอย่างไร","tags":" แผนภาพต้นใบ ค่าเฉลี่ย มัธยฐาน ฐานนิยม ความถี่ สถิติ2 ฮิสโตแกรม","p":"stats","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=7"},{"id":"m2-congruence-0","set":"m2-congruence","g":"2","term":2,"ch":"บทที่ 2","k":0,"t":"ความเท่ากันทุกประการ","sub":"ความเท่ากันทุกประการ","d":"ทดลองทับรูป เปรียบเทียบด้านและมุม แล้วสรุปบนกระดานพิสูจน์ทีละขั้น","tags":" เรขาคณิต สามเหลี่ยม ด้าน มุม 3D","p":"congruent","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=8"},{"id":"m2-parallel-lines-0","set":"m2-parallel-lines","g":"2","term":2,"ch":"บทที่ 3","k":0,"t":"เส้นขนาน","sub":"เส้นขนาน","d":"ลากเส้นตัดเพื่อเปรียบเทียบมุมแย้งและมุมภายใน แล้วทดลองรวมมุมของสามเหลี่ยมให้ได้ 180°","tags":" เรขาคณิต เส้นตรง มุมภายนอก มุมแย้ง Z F 3D","p":"parallel","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=9"},{"id":"m2-geometric-reasoning-0","set":"m2-geometric-reasoning","g":"2","term":2,"ch":"บทที่ 4","k":0,"t":"การให้เหตุผลทางเรขาคณิต","sub":"การให้เหตุผลทางเรขาคณิต","d":"ตรวจบทกลับด้วยตัวอย่างโต้แย้ง ใช้วงเวียนและสันตรงเสมือน แล้วฝึกพิสูจน์ทีละขั้น","tags":" ประโยคเงื่อนไข ทฤษฎีบท สามเหลี่ยม สี่เหลี่ยม การสร้างทางเรขาคณิต","p":"proof","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=10"},{"id":"m2-factoring-quadratic-0","set":"m2-factoring-quadratic","g":"2","term":2,"ch":"บทที่ 5","k":0,"t":"การแยกตัวประกอบของพหุนามดีกรีสอง","sub":"การแยกตัวประกอบของพหุนามดีกรีสอง","d":"จัดแผ่นพีชคณิตเป็นรูปสี่เหลี่ยม แล้วใช้ความยาวด้านอธิบายกำลังสองสมบูรณ์และผลต่างของกำลังสอง","tags":" ดึงตัวร่วม การแจกแจง สมบัติการแจกแจง พหุนามตัวแปรเดียว Algebra Tiles","p":"fact","url":"https://hedwigzzz.github.io/kru-do-math/m2.html?chapter=11"},{"id":"m3-linear-inequalities-0","set":"m3-linear-inequalities","g":"3","term":1,"ch":"บทที่ 1","k":0,"t":"อสมการเชิงเส้นตัวแปรเดียว","sub":"อสมการเชิงเส้นตัวแปรเดียว","d":"ปรับอสมการและดูช่วงคำตอบบนเส้นจำนวน ทดลองคูณด้วยจำนวนลบเพื่อดูว่าต้องกลับเครื่องหมายเมื่อใด","tags":" มากกว่า น้อยกว่า จุดทึบ จุดโปร่ง","p":"ineq","url":"https://hedwigzzz.github.io/kru-do-math/media-linear-inequalities.html"},{"id":"m3-higher-factoring-0","set":"m3-higher-factoring","g":"3","term":1,"ch":"บทที่ 2","k":0,"t":"การแยกตัวประกอบของพหุนามที่มีดีกรีสูงกว่าสอง","sub":"การแยกตัวประกอบของพหุนามที่มีดีกรีสูงกว่าสอง","d":"เชื่อมแบบจำลองปริมาตรกับสูตรกำลังสาม แล้วฝึกแยกตัวประกอบพหุนามดีกรีสูง","tags":" ลูกบาศก์ ดีกรีสาม","p":"high","url":"https://hedwigzzz.github.io/kru-do-math/media-higher-factoring.html"},{"id":"m3-quadratic-equations-0","set":"m3-quadratic-equations","g":"3","term":1,"ch":"บทที่ 3","k":0,"t":"สมการกำลังสองตัวแปรเดียว","sub":"สมการกำลังสองตัวแปรเดียว","d":"ปรับสัมประสิทธิ์แล้วดูว่าค่าดิสคริมิแนนต์สัมพันธ์กับจำนวนคำตอบจริงอย่างไร","tags":" รากสมการ แยกตัวประกอบ สูตรกำลังสอง","p":"quad","url":"https://hedwigzzz.github.io/kru-do-math/media-quadratic-equations.html"},{"id":"m3-similarity-0","set":"m3-similarity","g":"3","term":1,"ch":"บทที่ 4","k":0,"t":"ความคล้าย","sub":"ความคล้าย","d":"จับคู่ด้านสมนัยของสามเหลี่ยมคล้าย แล้วใช้อัตราส่วนความยาวเงาหาความสูงที่วัดตรง ๆ ได้ยาก","tags":" อัตราส่วน รูปคล้าย","p":"similar","url":"https://hedwigzzz.github.io/kru-do-math/media-similarity.html"},{"id":"m3-quadratic-functions-0","set":"m3-quadratic-functions","g":"3","term":1,"ch":"บทที่ 5","k":0,"t":"กราฟของฟังก์ชันกำลังสอง","sub":"กราฟของฟังก์ชันกำลังสอง","d":"เปลี่ยนพารามิเตอร์เพื่อดูทิศทางการเปิด ความกว้าง จุดยอด และแกนสมมาตรของกราฟ","tags":" กราฟพาราโบลา จุดสูงสุด จุดต่ำสุด","p":"curve","url":"https://hedwigzzz.github.io/kru-do-math/media-quadratic-functions.html"},{"id":"m3-statistics-box-plot-0","set":"m3-statistics-box-plot","g":"3","term":1,"ch":"บทที่ 6","k":0,"t":"สถิติ (3)","sub":"สถิติ (3)","d":"เปรียบเทียบมัธยฐาน ควอร์ไทล์ และการกระจายของข้อมูลสองชุดผ่านแผนภาพกล่อง","tags":" box plot พิสัย","p":"boxplot","url":"https://hedwigzzz.github.io/kru-do-math/media-statistics-box-plot.html"},{"id":"m3-linear-systems-0","set":"m3-linear-systems","g":"3","term":2,"ch":"บทที่ 1","k":0,"t":"ระบบสมการเชิงเส้นสองตัวแปร","sub":"ระบบสมการเชิงเส้นสองตัวแปร","d":"ปรับสมการให้เส้นตรงตัดกัน ขนานกัน หรือทับกัน แล้วลองแก้โจทย์ด้วยวิธีแทนค่าและกำจัดตัวแปร","tags":" กราฟ เส้นตรง จุดตัด แทนค่า กำจัดตัวแปร โจทย์ปัญหา","p":"linear","url":"https://hedwigzzz.github.io/kru-do-math/media-linear-systems.html"},{"id":"m3-circle-0","set":"m3-circle","g":"3","term":2,"ch":"บทที่ 2","k":0,"t":"วงกลม","sub":"วงกลม","d":"ขยับจุดบนวงกลม ทายขนาดของมุม แล้วเปิดดูเหตุผลทีละขั้น","tags":" เส้นสัมผัส มุม คอร์ด ทฤษฎีบท 3D","p":"circle","url":"https://hedwigzzz.github.io/kru-do-math/media-circle.html"},{"id":"m3-pyramid-cone-sphere-0","set":"m3-pyramid-cone-sphere","g":"3","term":2,"ch":"บทที่ 3","k":0,"t":"พีระมิด กรวย และทรงกลม","sub":"พีระมิด กรวย และทรงกลม","d":"หมุนและคลี่รูปเพื่อหาพื้นที่ผิว ทดลองเติมน้ำเทียบปริมาตรพีระมิดกับปริซึม และกรวยกับทรงกระบอก","tags":" รูปคลี่ ทรงกลม 3D สูงเอียง ปริมาตร พื้นที่ผิว","p":"solids","url":"https://hedwigzzz.github.io/kru-do-math/media-pyramid-cone-sphere.html"},{"id":"m3-probability-0","set":"m3-probability","g":"3","term":2,"ch":"บทที่ 4","k":0,"t":"ความน่าจะเป็น","sub":"ความน่าจะเป็น","d":"โยนเหรียญ ทอดลูกเต๋า หรือหยิบลูกบอล แล้วเทียบความถี่ที่เกิดขึ้นกับความน่าจะเป็นตามทฤษฎี","tags":" ปริภูมิตัวอย่าง แผนภาพต้นไม้ เหตุการณ์ ลูกเต๋า การทดลองสุ่ม","p":"dice","url":"https://hedwigzzz.github.io/kru-do-math/media-probability.html"},{"id":"m3-trigonometry-0","set":"m3-trigonometry","g":"3","term":2,"ch":"บทที่ 5","k":0,"t":"อัตราส่วนตรีโกณมิติ","sub":"อัตราส่วนตรีโกณมิติ","d":"ย่อขยายสามเหลี่ยมมุมฉากเพื่อดูว่าอัตราส่วนใดคงที่ แล้วใช้มุมเงยและมุมก้มคำนวณความสูงหรือระยะทาง","tags":" sin cos tan ไซน์ โคไซน์ แทนเจนต์ มุมพิเศษ 30 45 60","p":"trig","url":"https://hedwigzzz.github.io/kru-do-math/media-trigonometry.html"},{"id":"m4-sets-0","set":"m4-sets","g":"4","term":1,"ch":"บทที่ 1","k":0,"t":"เซต","sub":"เซต","d":"เลือกส่วนของแผนภาพเวนน์แล้วตรวจสมาชิกของยูเนียน อินเตอร์เซกชัน และส่วนเติมเต็ม","tags":" สับเซต เพาเวอร์เซต คอมพลีเมนต์","p":"sets","url":"https://hedwigzzz.github.io/kru-do-math/media-sets.html"},{"id":"m4-logic-0","set":"m4-logic","g":"4","term":1,"ch":"บทที่ 2","k":0,"t":"ตรรกศาสตร์","sub":"ตรรกศาสตร์","d":"เปลี่ยนค่าความจริงและตัวเชื่อม แล้วเปรียบเทียบตารางเพื่อหาประพจน์ที่สมมูลกัน","tags":" นิเสธ สัจนิรันดร์ ตัวบ่งปริมาณ","p":"logic","url":"https://hedwigzzz.github.io/kru-do-math/media-logic.html"},{"id":"m4-advanced-real-numbers-0","set":"m4-advanced-real-numbers","g":"4","term":1,"ch":"บทที่ 3","k":0,"t":"จำนวนจริง","sub":"จำนวนจริง","d":"ทดลองแบ่งช่วงบนเส้นจำนวนเพื่อวิเคราะห์เครื่องหมายของพหุนามและแก้อสมการค่าสัมบูรณ์","tags":" จำนวนจริง อสมการพหุนาม","p":"numbers","url":"https://hedwigzzz.github.io/kru-do-math/media-advanced-real-numbers.html"},{"id":"m4-expo-log-0","set":"m4-expo-log","g":"4","term":2,"ch":"บทที่ 2","k":0,"t":"ฟังก์ชันเอกซ์โพเนนเชียลและฟังก์ชันลอการิทึม","sub":"ฟังก์ชันเอกซ์โพเนนเชียลและฟังก์ชันลอการิทึม","d":"เปลี่ยนฐานและเปรียบเทียบกราฟของฟังก์ชันผกผันทั้งคู่กับเส้นตรง y = x","tags":" exponential log ล็อก ลอการิทึม","p":"log","url":"https://hedwigzzz.github.io/kru-do-math/media-expo-log.html"},{"id":"m4-analytic-conics-0","set":"m4-analytic-conics","g":"4","term":2,"ch":"บทที่ 3","k":0,"t":"เรขาคณิตวิเคราะห์และภาคตัดกรวย","sub":"เรขาคณิตวิเคราะห์และภาคตัดกรวย","d":"ปรับค่าบนระนาบพิกัดเพื่อเปรียบเทียบวงกลม พาราโบลา วงรี และไฮเพอร์โบลา","tags":" โฟกัส ระยะทาง กรวย","p":"conics","url":"https://hedwigzzz.github.io/kru-do-math/media-analytic-conics.html"},{"id":"m5-trig-functions-0","set":"m5-trig-functions","g":"5","term":1,"ch":"บทที่ 1","k":0,"t":"ฟังก์ชันตรีโกณมิติ","sub":"ฟังก์ชันตรีโกณมิติ","d":"เปลี่ยนมุมบนวงกลมหนึ่งหน่วยแล้วดูการเปลี่ยนแปลงของค่าไซน์ โคไซน์ และกราฟคลื่น","tags":" sin cos tan เรเดียน ตรีโกณ","p":"wave","url":"https://hedwigzzz.github.io/kru-do-math/media-trig-functions.html"},{"id":"m5-matrices-0","set":"m5-matrices","g":"5","term":1,"ch":"บทที่ 2","k":0,"t":"เมทริกซ์","sub":"เมทริกซ์","d":"ติดตามที่มาของสมาชิกในเมทริกซ์ผลคูณ แล้วสำรวจดีเทอร์มิแนนต์และเมทริกซ์ผกผัน","tags":" matrix อินเวอร์ส ระบบสมการ","p":"matrix","url":"https://hedwigzzz.github.io/kru-do-math/media-matrices.html"},{"id":"m5-vectors-0","set":"m5-vectors","g":"5","term":1,"ch":"บทที่ 3","k":0,"t":"เวกเตอร์ในสามมิติ","sub":"เวกเตอร์ในสามมิติ","d":"เปลี่ยนองค์ประกอบของเวกเตอร์สองตัว หมุนแกนพิกัด และสำรวจกรณีขนานหรือตั้งฉาก","tags":" 3D ผลคูณเชิงสเกลาร์ ดอต ครอส","p":"vectors","url":"https://hedwigzzz.github.io/kru-do-math/media-vectors.html"},{"id":"m5-complex-0","set":"m5-complex","g":"5","term":2,"ch":"บทที่ 1","k":0,"t":"จำนวนเชิงซ้อน 3 มิติ","sub":"จำนวนเชิงซ้อน","d":"เรียนตั้งแต่กำลังของ i จนถึงรากที่ n และสมการพหุนาม พร้อมวิธีคิดทีละขั้น","tags":" พีชคณิต สังยุค ราก รูปเชิงขั้ว เดอมัวฟ์ 3D","p":"complex","url":"https://hedwigzzz.github.io/kru-do-math/media-complex.html"},{"id":"m5-complex-1","set":"m5-complex","g":"5","term":2,"ch":"บทที่ 1","k":0,"t":"ห้องทดลองจำนวนเชิงซ้อน","sub":"จำนวนเชิงซ้อน","d":"ลากจุด z บนระนาบ แล้วดูการหมุนเมื่อยกกำลังและตำแหน่งของรากที่ n","tags":" กำลังของ i เดอมัวฟ์ Lab 3D","p":"complex2","url":"https://hedwigzzz.github.io/kru-do-math/media-complex-lab.html"},{"id":"m5-counting-0","set":"m5-counting","g":"5","term":2,"ch":"บทที่ 2","k":0,"t":"หลักการนับเบื้องต้น","sub":"หลักการนับเบื้องต้น","d":"นับทางเลือกจากแผนภาพต้นไม้ แล้วเปรียบเทียบจำนวนวิธีเมื่อสนใจและไม่สนใจลำดับ","tags":" แฟกทอเรียล nPr nCr","p":"count","url":"https://hedwigzzz.github.io/kru-do-math/media-counting.html"},{"id":"m5-advanced-probability-0","set":"m5-advanced-probability","g":"5","term":2,"ch":"บทที่ 3","k":0,"t":"ความน่าจะเป็น","sub":"ความน่าจะเป็น","d":"เปรียบเทียบจำนวนผลลัพธ์ที่สนใจกับผลลัพธ์ทั้งหมด แล้วใช้แผนภาพเวนน์วิเคราะห์เหตุการณ์ที่ซ้อนกัน","tags":" เหตุการณ์ ยูเนียน การจัดหมู่","p":"prob2","url":"https://hedwigzzz.github.io/kru-do-math/media-advanced-probability.html"},{"id":"m6-sequences-series-0","set":"m6-sequences-series","g":"6","term":1,"ch":"บทที่ 1","k":0,"t":"ลำดับและอนุกรม","sub":"ลำดับและอนุกรม","d":"เปลี่ยนพจน์แรกและอัตราส่วนร่วม ดูผลรวมย่อยเข้าใกล้ขีดจำกัด แล้วทดลองคำนวณดอกเบี้ยทบต้น","tags":" ลำดับเลขคณิต ลำดับเรขาคณิต ลิมิต","p":"series","url":"https://hedwigzzz.github.io/kru-do-math/media-sequences-series.html"},{"id":"m6-calculus-0","set":"m6-calculus","g":"6","term":1,"ch":"บทที่ 2","k":0,"t":"แคลคูลัสเบื้องต้น","sub":"แคลคูลัสเบื้องต้น","d":"เลื่อนสองจุดเข้าใกล้กันเพื่อดูความชันของเส้นสัมผัส แล้วใช้ผลรวมรีมันน์ประมาณพื้นที่ใต้กราฟ","tags":" ลิมิต อนุพันธ์ ปริพันธ์ อินทิกรัล","p":"calculus","url":"https://hedwigzzz.github.io/kru-do-math/media-calculus.html"},{"id":"m6-statistics-intro-0","set":"m6-statistics-intro","g":"6","term":2,"ch":"บทที่ 1","k":0,"t":"ความหมายของสถิติศาสตร์และข้อมูล","sub":"ความหมายของสถิติศาสตร์และข้อมูล","d":"ปรับขนาดกลุ่มตัวอย่าง เปรียบเทียบกับประชากร และฝึกจำแนกข้อมูลจากสถานการณ์จริง","tags":" ประชากร ตัวอย่าง ข้อมูล มาตราการวัด","p":"stats2","url":"https://hedwigzzz.github.io/kru-do-math/media-statistics-intro.html"},{"id":"m6-qualitative-data-0","set":"m6-qualitative-data","g":"6","term":2,"ch":"บทที่ 2","k":0,"t":"การวิเคราะห์และนำเสนอข้อมูลเชิงคุณภาพ","sub":"การวิเคราะห์และนำเสนอข้อมูลเชิงคุณภาพ","d":"อ่านตารางความถี่และร้อยละ แล้วเปรียบเทียบแผนภูมิเพื่อสังเกตการนำเสนอที่ทำให้เข้าใจผิด","tags":" แผนภูมิแท่ง แผนภูมิวงกลม ฐานนิยม","p":"pie","url":"https://hedwigzzz.github.io/kru-do-math/media-qualitative-data.html"},{"id":"m6-quantitative-data-0","set":"m6-quantitative-data","g":"6","term":2,"ch":"บทที่ 3","k":0,"t":"การวิเคราะห์และนำเสนอข้อมูลเชิงปริมาณ","sub":"การวิเคราะห์และนำเสนอข้อมูลเชิงปริมาณ","d":"ปรับข้อมูลแล้วดูฮิสโทแกรม ค่าเฉลี่ย มัธยฐาน และผลของค่านอกเกณฑ์ต่อการสรุปข้อมูล","tags":" ฮิสโตแกรม ส่วนเบี่ยงเบนมาตรฐาน คะแนนมาตรฐาน","p":"rv","url":"https://hedwigzzz.github.io/kru-do-math/media-quantitative-data.html"},{"id":"m6-random-variables-0","set":"m6-random-variables","g":"6","term":2,"ch":"บทที่ 4","k":0,"t":"ตัวแปรสุ่มและการแจกแจงความน่าจะเป็น","sub":"ตัวแปรสุ่มและการแจกแจงความน่าจะเป็น","d":"เปรียบเทียบตารางกับกราฟของตัวแปรสุ่ม แล้วปรับพารามิเตอร์เพื่อดูการแจกแจงทวินามและการแจกแจงปกติ","tags":" ค่าคาดหมาย การแจกแจงปกติ โค้งปกติ","p":"normal","url":"https://hedwigzzz.github.io/kru-do-math/media-random-variables.html"},{"id":"math-practice-0","set":"math-practice","g":"0","term":0,"ch":"","k":2,"t":"ทบทวนคณิตศาสตร์มัธยม","sub":"ทบทวนคณิตศาสตร์มัธยม","d":"ฝึกทำโจทย์แบบสุ่ม ปักหมุดข้อที่อยากทบทวน แล้วเปิดดูเฉลยพร้อมเหตุผล","tags":" ทบทวน รวมระดับ ข้อสอบ พีชคณิต เรขาคณิต สถิติ","p":"quiz","url":"https://hedwigzzz.github.io/kru-do-math/media-quiz.html"},{"id":"p1-01-0","set":"p1-01","g":"p1","term":1,"ch":"บทที่ 1","k":0,"t":"จำนวนนับ 1 ถึง 10 และ 0","sub":"","d":"ลองคิด • นับดาวให้หน่อย  ★ ★ ★ ★  มีกี่ดวง","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 1 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 1","p":"count","url":"https://hedwigzzz.github.io/kru-do-math/p1-01-numbers-0-to-10.html"},{"id":"p1-02-0","set":"p1-02","g":"p1","term":1,"ch":"บทที่ 2","k":0,"t":"การบวกผลบวกไม่เกิน 10","sub":"","d":"ลองคิด • 2 + 3 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 2 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 2","p":"add","url":"https://hedwigzzz.github.io/kru-do-math/p1-02-addition-within-10.html"},{"id":"p1-03-0","set":"p1-03","g":"p1","term":1,"ch":"บทที่ 3","k":0,"t":"การลบตัวตั้งไม่เกิน 10","sub":"","d":"ลองคิด • 5 − 2 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 3 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 3","p":"sub","url":"https://hedwigzzz.github.io/kru-do-math/p1-03-subtraction-within-10.html"},{"id":"p1-04-0","set":"p1-04","g":"p1","term":1,"ch":"บทที่ 4","k":0,"t":"จำนวนนับ 11 ถึง 20","sub":"","d":"ลองคิด • 10 กับอีก 4 เป็นจำนวนใด","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 4 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 4","p":"tens","url":"https://hedwigzzz.github.io/kru-do-math/p1-04-numbers-11-to-20.html"},{"id":"p1-05-0","set":"p1-05","g":"p1","term":1,"ch":"บทที่ 5","k":0,"t":"การบวก การลบไม่เกิน 20","sub":"","d":"ลองคิด • 9 + 2 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 5 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 5","p":"mixed","url":"https://hedwigzzz.github.io/kru-do-math/p1-05-add-sub-within-20.html"},{"id":"p1-06-0","set":"p1-06","g":"p1","term":1,"ch":"บทที่ 6","k":0,"t":"แผนภูมิรูปภาพ","sub":"","d":"ลองคิด • ในแผนภูมิ ดาว 1 ดวงแทนหนังสือ 1 เล่ม มีดาว 3 ดวง แทนหนังสือกี่เล่ม","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 6 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 6","p":"stats","url":"https://hedwigzzz.github.io/kru-do-math/p1-06-pictogram.html"},{"id":"p1-07-0","set":"p1-07","g":"p1","term":1,"ch":"บทที่ 7","k":0,"t":"การวัดน้ำหนัก","sub":"","d":"ลองคิด • ฟักทองหนัก 3 กิโลกรัม แตงโมหนัก 2 กิโลกรัม ฟักทองหนักกว่ากี่กิโลกรัม","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 7 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 7","p":"weigh","url":"https://hedwigzzz.github.io/kru-do-math/p1-07-weight.html"},{"id":"p1-08-0","set":"p1-08","g":"p1","term":2,"ch":"บทที่ 8","k":0,"t":"การบอกตำแหน่งและอันดับที่","sub":"","d":"ลองคิด • มีเพื่อนอยู่ข้างหน้า 4 คน เราอยู่ลำดับที่เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 8 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 8","p":"rank","url":"https://hedwigzzz.github.io/kru-do-math/p1-08-position-ordinal.html"},{"id":"p1-09-0","set":"p1-09","g":"p1","term":2,"ch":"บทที่ 9","k":0,"t":"รูปเรขาคณิต","sub":"","d":"ลองคิด • รูปสามเหลี่ยมมีด้านกี่ด้าน","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 9 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 9","p":"shapes","url":"https://hedwigzzz.github.io/kru-do-math/p1-09-geometry.html"},{"id":"p1-10-0","set":"p1-10","g":"p1","term":2,"ch":"บทที่ 10","k":0,"t":"จำนวนนับ 21 ถึง 100","sub":"","d":"ลองคิด • 3 สิบ 2 หน่วย คือจำนวนใด","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 10 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 10","p":"hundred","url":"https://hedwigzzz.github.io/kru-do-math/p1-10-numbers-21-to-100.html"},{"id":"p1-11-0","set":"p1-11","g":"p1","term":2,"ch":"บทที่ 11","k":0,"t":"การวัดความยาว","sub":"","d":"ลองคิด • ดินสอเริ่มที่ขีด 2 ซม. ปลายอยู่ที่ขีด 7 ซม. ยาวกี่ซม.","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 11 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 11","p":"ruler","url":"https://hedwigzzz.github.io/kru-do-math/p1-11-length.html"},{"id":"p1-12-0","set":"p1-12","g":"p1","term":2,"ch":"บทที่ 12","k":0,"t":"การบวกที่ผลบวกไม่เกิน 100","sub":"","d":"ลองคิด • 26 + 32 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 12 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 12","p":"add","url":"https://hedwigzzz.github.io/kru-do-math/p1-12-addition-within-100.html"},{"id":"p1-13-0","set":"p1-13","g":"p1","term":2,"ch":"บทที่ 13","k":0,"t":"การลบจำนวนที่ตัวตั้งไม่เกิน 100","sub":"","d":"ลองคิด • 59 − 23 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 13 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 13","p":"sub","url":"https://hedwigzzz.github.io/kru-do-math/p1-13-subtraction-within-100.html"},{"id":"p1-14-0","set":"p1-14","g":"p1","term":2,"ch":"บทที่ 14","k":0,"t":"โจทย์ปัญหาการบวกและโจทย์ปัญหาการลบ","sub":"","d":"ลองคิด • มีปลา 4 ตัว ได้เพิ่มอีก 3 ตัว รวมกี่ตัว","tags":"ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 14 ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 14","p":"coins","url":"https://hedwigzzz.github.io/kru-do-math/p1-14-word-problems.html"},{"id":"p2-01-0","set":"p2-01","g":"p2","term":1,"ch":"บทที่ 1","k":0,"t":"จำนวนนับไม่เกิน 1,000 และ 0","sub":"","d":"ลองคิด • เลข 2 ใน 211 มีค่าเท่าไร","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 1 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 1","p":"hundred","url":"https://hedwigzzz.github.io/kru-do-math/p2-01-numbers-1000.html"},{"id":"p2-02-0","set":"p2-02","g":"p2","term":1,"ch":"บทที่ 2","k":0,"t":"การบวกและการลบจำนวนนับไม่เกิน 1,000","sub":"","d":"ลองคิด • 217 + 92 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 2 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 2","p":"mixed","url":"https://hedwigzzz.github.io/kru-do-math/p2-02-add-sub-1000.html"},{"id":"p2-03-0","set":"p2-03","g":"p2","term":1,"ch":"บทที่ 3","k":0,"t":"การวัดความยาว","sub":"","d":"ลองคิด • 2 เมตร 12 เซนติเมตร เท่ากับกี่เซนติเมตร","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 3 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 3","p":"ruler","url":"https://hedwigzzz.github.io/kru-do-math/p2-03-length.html"},{"id":"p2-04-0","set":"p2-04","g":"p2","term":1,"ch":"บทที่ 4","k":0,"t":"การวัดน้ำหนัก","sub":"","d":"ลองคิด • 2 กิโลกรัม 200 กรัม เท่ากับกี่กรัม","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 4 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 4","p":"weigh","url":"https://hedwigzzz.github.io/kru-do-math/p2-04-weight.html"},{"id":"p2-05-0","set":"p2-05","g":"p2","term":1,"ch":"บทที่ 5","k":0,"t":"การคูณ","sub":"","d":"ลองคิด • ขนม 3 ถุง ถุงละ 2 ชิ้น รวมกี่ชิ้น","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 5 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 5","p":"times","url":"https://hedwigzzz.github.io/kru-do-math/p2-05-multiplication.html"},{"id":"p2-06-0","set":"p2-06","g":"p2","term":2,"ch":"บทที่ 6","k":0,"t":"การหาร","sub":"","d":"ลองคิด • แบ่งส้ม 12 ผล ให้เด็ก 3 คนเท่า ๆ กัน คนละกี่ผล","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 6 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 6","p":"divide","url":"https://hedwigzzz.github.io/kru-do-math/p2-06-division.html"},{"id":"p2-07-0","set":"p2-07","g":"p2","term":2,"ch":"บทที่ 7","k":0,"t":"เวลา","sub":"","d":"ลองคิด • เริ่มอ่านเวลา 08:30 น. หยุดเวลา 10:00 น. อ่านกี่นาที","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 7 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 7","p":"clock","url":"https://hedwigzzz.github.io/kru-do-math/p2-07-time.html"},{"id":"p2-08-0","set":"p2-08","g":"p2","term":2,"ch":"บทที่ 8","k":0,"t":"การวัดปริมาตร","sub":"","d":"ลองคิด • 3 ลิตร 300 มิลลิลิตร เท่ากับกี่มิลลิลิตร","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 8 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 8","p":"volume","url":"https://hedwigzzz.github.io/kru-do-math/p2-08-volume.html"},{"id":"p2-09-0","set":"p2-09","g":"p2","term":2,"ch":"บทที่ 9","k":0,"t":"รูปเรขาคณิต","sub":"","d":"ลองคิด • รูปห้าเหลี่ยมมีด้านกี่ด้าน","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 9 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 9","p":"shapes","url":"https://hedwigzzz.github.io/kru-do-math/p2-09-geometry.html"},{"id":"p2-10-0","set":"p2-10","g":"p2","term":2,"ch":"บทที่ 10","k":0,"t":"การบวก ลบ คูณ หารระคน","sub":"","d":"ลองคิด • (2 + 3) × 2 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 10 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 10","p":"mixed","url":"https://hedwigzzz.github.io/kru-do-math/p2-10-mixed-operations.html"},{"id":"p2-11-0","set":"p2-11","g":"p2","term":2,"ch":"บทที่ 11","k":0,"t":"แผนภูมิรูปภาพ","sub":"","d":"ลองคิด • ในแผนภูมิ ดาว 1 ดวงแทนหนังสือ 4 เล่ม มีดาว 3 ดวง แทนหนังสือกี่เล่ม","tags":"ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 11 ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 11","p":"stats2","url":"https://hedwigzzz.github.io/kru-do-math/p2-11-pictogram.html"},{"id":"p3-01-0","set":"p3-01","g":"p3","term":1,"ch":"บทที่ 1","k":0,"t":"จำนวนนับไม่เกิน 100,000","sub":"","d":"ลองคิด • เลข 2 ใน 20,011 มีค่าเท่าไร","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 1 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 1","p":"hundredK","url":"https://hedwigzzz.github.io/kru-do-math/p3-01-numbers-100000.html"},{"id":"p3-02-0","set":"p3-02","g":"p3","term":1,"ch":"บทที่ 2","k":0,"t":"การบวกและการลบจำนวนนับไม่เกิน 100,000","sub":"","d":"ลองคิด • 20,017 + 9,992 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 2 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 2","p":"mixed","url":"https://hedwigzzz.github.io/kru-do-math/p3-02-add-sub-100000.html"},{"id":"p3-03-0","set":"p3-03","g":"p3","term":1,"ch":"บทที่ 3","k":0,"t":"เวลา","sub":"","d":"ลองคิด • เริ่มอ่านเวลา 08:30 น. หยุดเวลา 10:00 น. อ่านกี่นาที","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 3 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 3","p":"clock","url":"https://hedwigzzz.github.io/kru-do-math/p3-03-time.html"},{"id":"p3-04-0","set":"p3-04","g":"p3","term":1,"ch":"บทที่ 4","k":0,"t":"รูปเรขาคณิต","sub":"","d":"ลองคิด • สี่เหลี่ยมจัตุรัส มีแกนสมมาตรกี่แกน","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 4 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 4","p":"shapes","url":"https://hedwigzzz.github.io/kru-do-math/p3-04-geometry.html"},{"id":"p3-05-0","set":"p3-05","g":"p3","term":1,"ch":"บทที่ 5","k":0,"t":"แผนภูมิรูปภาพและตารางทางเดียว","sub":"","d":"ลองคิด • ในแผนภูมิ ดาว 1 ดวงแทนหนังสือ 6 เล่ม มีดาว 3 ดวง แทนหนังสือกี่เล่ม","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 5 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 5","p":"stats","url":"https://hedwigzzz.github.io/kru-do-math/p3-05-pictogram-table.html"},{"id":"p3-06-0","set":"p3-06","g":"p3","term":1,"ch":"บทที่ 6","k":0,"t":"เศษส่วน","sub":"","d":"ลองคิด • แบ่งเค้กเป็น 4 ชิ้นเท่ากัน กินไป 3 ชิ้น เศษส่วนที่กินไปมีตัวส่วนเท่าไร","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 6 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 6","p":"quarters","url":"https://hedwigzzz.github.io/kru-do-math/p3-06-fractions.html"},{"id":"p3-07-0","set":"p3-07","g":"p3","term":1,"ch":"บทที่ 7","k":0,"t":"การคูณ","sub":"","d":"ลองคิด • ขนม 3 ถุง ถุงละ 26 ชิ้น รวมกี่ชิ้น","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 7 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 7","p":"times","url":"https://hedwigzzz.github.io/kru-do-math/p3-07-multiplication.html"},{"id":"p3-08-0","set":"p3-08","g":"p3","term":2,"ch":"บทที่ 8","k":0,"t":"การหาร","sub":"","d":"ลองคิด • แบ่งส้ม 72 ผล ให้เด็ก 3 คนเท่า ๆ กัน คนละกี่ผล","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 8 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 8","p":"divide","url":"https://hedwigzzz.github.io/kru-do-math/p3-08-division.html"},{"id":"p3-09-0","set":"p3-09","g":"p3","term":2,"ch":"บทที่ 9","k":0,"t":"การวัดความยาว","sub":"","d":"ลองคิด • 2 เมตร 12 เซนติเมตร เท่ากับกี่เซนติเมตร","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 9 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 9","p":"ruler","url":"https://hedwigzzz.github.io/kru-do-math/p3-09-length.html"},{"id":"p3-10-0","set":"p3-10","g":"p3","term":2,"ch":"บทที่ 10","k":0,"t":"การวัดน้ำหนัก","sub":"","d":"ลองคิด • 2 กิโลกรัม 200 กรัม เท่ากับกี่กรัม","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 10 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 10","p":"weigh","url":"https://hedwigzzz.github.io/kru-do-math/p3-10-weight.html"},{"id":"p3-11-0","set":"p3-11","g":"p3","term":2,"ch":"บทที่ 11","k":0,"t":"การวัดปริมาตร","sub":"","d":"ลองคิด • 3 ลิตร 300 มิลลิลิตร เท่ากับกี่มิลลิลิตร","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 11 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 11","p":"volume","url":"https://hedwigzzz.github.io/kru-do-math/p3-11-volume.html"},{"id":"p3-12-0","set":"p3-12","g":"p3","term":2,"ch":"บทที่ 12","k":0,"t":"เงินและบันทึกรายรับรายจ่าย","sub":"","d":"ลองคิด • มี 40 บาท ซื้อขนม 15 บาท เหลือกี่บาท","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 12 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 12","p":"coins","url":"https://hedwigzzz.github.io/kru-do-math/p3-12-money.html"},{"id":"p3-13-0","set":"p3-13","g":"p3","term":2,"ch":"บทที่ 13","k":0,"t":"การบวก ลบ คูณ หารระคน","sub":"","d":"ลองคิด • (22 + 3) × 2 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 13 ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 13","p":"mixed","url":"https://hedwigzzz.github.io/kru-do-math/p3-13-mixed-operations.html"},{"id":"p4-01-0","set":"p4-01","g":"p4","term":1,"ch":"บทที่ 1","k":0,"t":"จำนวนนับที่มากกว่า 100,000","sub":"","d":"ลองคิด • เลข 2 ใน 200,011 มีค่าเท่าไร","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 1 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 1","p":"hundredK","url":"https://hedwigzzz.github.io/kru-do-math/p4-01-numbers-over-100k.html"},{"id":"p4-02-0","set":"p4-02","g":"p4","term":1,"ch":"บทที่ 2","k":0,"t":"การบวกและการลบจำนวนนับที่มากกว่า 100,000","sub":"","d":"ลองคิด • 200,017 + 99,992 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 2 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 2","p":"mixed","url":"https://hedwigzzz.github.io/kru-do-math/p4-02-add-sub-over-100k.html"},{"id":"p4-03-0","set":"p4-03","g":"p4","term":1,"ch":"บทที่ 3","k":0,"t":"การคูณและการหาร","sub":"","d":"ลองคิด • ขนม 3 ถุง ถุงละ 26 ชิ้น รวมกี่ชิ้น","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 3 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 3","p":"divide","url":"https://hedwigzzz.github.io/kru-do-math/p4-03-mul-div.html"},{"id":"p4-04-0","set":"p4-04","g":"p4","term":1,"ch":"บทที่ 4","k":0,"t":"การบวก ลบ คูณ หารจำนวนนับ","sub":"","d":"ลองคิด • (22 + 3) × 2 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 4 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 4","p":"mixed","url":"https://hedwigzzz.github.io/kru-do-math/p4-04-mixed-operations.html"},{"id":"p4-05-0","set":"p4-05","g":"p4","term":1,"ch":"บทที่ 5","k":0,"t":"เวลา","sub":"","d":"ลองคิด • เริ่มอ่านเวลา 08:30 น. หยุดเวลา 10:00 น. อ่านกี่นาที","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 5 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 5","p":"clock","url":"https://hedwigzzz.github.io/kru-do-math/p4-05-time.html"},{"id":"p4-06-0","set":"p4-06","g":"p4","term":2,"ch":"บทที่ 6","k":0,"t":"เศษส่วน","sub":"","d":"ลองคิด • 2/10 + 3/10 = ?/10 ตัวเศษที่หายไปคือเท่าไร","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 6 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 6","p":"quarters","url":"https://hedwigzzz.github.io/kru-do-math/p4-06-fractions.html"},{"id":"p4-07-0","set":"p4-07","g":"p4","term":2,"ch":"บทที่ 7","k":0,"t":"ทศนิยม","sub":"","d":"ลองคิด • 2.5 + 3.5 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 7 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 7","p":"decimal","url":"https://hedwigzzz.github.io/kru-do-math/p4-07-decimals.html"},{"id":"p4-08-0","set":"p4-08","g":"p4","term":2,"ch":"บทที่ 8","k":0,"t":"มุม","sub":"","d":"ลองคิด • มุม 20 องศา ต้องเพิ่มกี่องศาจึงเป็นมุมฉาก","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 8 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 8","p":"angle","url":"https://hedwigzzz.github.io/kru-do-math/p4-08-angles.html"},{"id":"p4-09-0","set":"p4-09","g":"p4","term":2,"ch":"บทที่ 9","k":0,"t":"รูปสี่เหลี่ยมมุมฉาก","sub":"","d":"ลองคิด • พื้นสี่เหลี่ยมผืนผ้ากว้าง 2 ม. ยาว 4 ม. มีพื้นที่กี่ตารางเมตร","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 9 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 9","p":"rect","url":"https://hedwigzzz.github.io/kru-do-math/p4-09-rectangles.html"},{"id":"p4-10-0","set":"p4-10","g":"p4","term":2,"ch":"บทที่ 10","k":0,"t":"การนำเสนอข้อมูล","sub":"","d":"ลองคิด • แผนภูมิแท่งแสดงยอดขาย ขนม 30 ชิ้น น้ำ 16 ขวด ขายขนมมากกว่าน้ำกี่หน่วย","tags":"ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 10 ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 10","p":"stats2","url":"https://hedwigzzz.github.io/kru-do-math/p4-10-data-presentation.html"},{"id":"p5-01-0","set":"p5-01","g":"p5","term":1,"ch":"บทที่ 1","k":0,"t":"เศษส่วน","sub":"","d":"ลองคิด • 1/2 + 1/4 = ?/4 ตัวเศษคือเท่าไร","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 1 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 1","p":"eighths","url":"https://hedwigzzz.github.io/kru-do-math/p5-01-fractions.html"},{"id":"p5-02-0","set":"p5-02","g":"p5","term":1,"ch":"บทที่ 2","k":0,"t":"ทศนิยม","sub":"","d":"ลองคิด • 2.5 × 4 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 2 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 2","p":"decimal","url":"https://hedwigzzz.github.io/kru-do-math/p5-02-decimals.html"},{"id":"p5-03-0","set":"p5-03","g":"p5","term":1,"ch":"บทที่ 3","k":0,"t":"การนำเสนอข้อมูล","sub":"","d":"ลองคิด • กราฟเส้นแสดงยอดขาย ขนม 30 ชิ้น น้ำ 16 ขวด ขายขนมมากกว่าน้ำกี่หน่วย","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 3 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 3","p":"stats","url":"https://hedwigzzz.github.io/kru-do-math/p5-03-data-presentation.html"},{"id":"p5-04-0","set":"p5-04","g":"p5","term":2,"ch":"บทที่ 4","k":0,"t":"บัญญัติไตรยางศ์","sub":"","d":"ลองคิด • ปากกา 2 ด้ามราคา 4 บาท ถ้าราคาต่อด้ามเท่ากัน 3 ด้ามกี่บาท","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 4 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 4","p":"ratio","url":"https://hedwigzzz.github.io/kru-do-math/p5-04-rule-of-three.html"},{"id":"p5-05-0","set":"p5-05","g":"p5","term":2,"ch":"บทที่ 5","k":0,"t":"ร้อยละ","sub":"","d":"ลองคิด • ลดราคา 20% จากราคา 300 บาท ลดกี่บาท","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 5 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 5","p":"percent","url":"https://hedwigzzz.github.io/kru-do-math/p5-05-percentage.html"},{"id":"p5-06-0","set":"p5-06","g":"p5","term":2,"ch":"บทที่ 6","k":0,"t":"เส้นขนาน","sub":"","d":"ลองคิด • เส้นตัดเส้นขนานคู่หนึ่ง มุมภายในมุมหนึ่งวัดได้ 40° มุมภายในอีกมุมที่อยู่ข้างเดียวกันของเส้นตัดวัดได้กี่องศา","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 6 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 6","p":"parallel","url":"https://hedwigzzz.github.io/kru-do-math/p5-06-parallel-lines.html"},{"id":"p5-07-0","set":"p5-07","g":"p5","term":2,"ch":"บทที่ 7","k":0,"t":"รูปสี่เหลี่ยม","sub":"","d":"ลองคิด • รูปสี่เหลี่ยมด้านขนาน ฐาน 4 ซม. สูง 3 ซม. พื้นที่กี่ตารางซม.","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 7 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 7","p":"rect","url":"https://hedwigzzz.github.io/kru-do-math/p5-07-quadrilaterals.html"},{"id":"p5-08-0","set":"p5-08","g":"p5","term":2,"ch":"บทที่ 8","k":0,"t":"ปริมาตรและความจุของทรงสี่เหลี่ยมมุมฉาก","sub":"","d":"ลองคิด • กล่องกว้าง 2 ยาว 3 สูง 3 ซม. มีปริมาตรกี่ลูกบาศก์ซม.","tags":"ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 8 ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 8","p":"tiles","url":"https://hedwigzzz.github.io/kru-do-math/p5-08-volume.html"},{"id":"p6-01-0","set":"p6-01","g":"p6","term":1,"ch":"บทที่ 1","k":0,"t":"ห.ร.ม. และ ค.ร.น.","sub":"","d":"ลองคิด • ห.ร.ม. ของ 4 กับ 6 คือเท่าไร","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 1 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 1","p":"gcd","url":"https://hedwigzzz.github.io/kru-do-math/p6-01-gcd-lcm.html"},{"id":"p6-02-0","set":"p6-02","g":"p6","term":1,"ch":"บทที่ 2","k":0,"t":"เศษส่วน","sub":"","d":"ลองคิด • 2/3 ÷ 1/3 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 2 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 2","p":"eighths","url":"https://hedwigzzz.github.io/kru-do-math/p6-02-fractions.html"},{"id":"p6-03-0","set":"p6-03","g":"p6","term":1,"ch":"บทที่ 3","k":0,"t":"ทศนิยม","sub":"","d":"ลองคิด • 4.0 ÷ 0.5 ได้เท่าไร","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 3 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 3","p":"decimal","url":"https://hedwigzzz.github.io/kru-do-math/p6-03-decimals.html"},{"id":"p6-04-0","set":"p6-04","g":"p6","term":1,"ch":"บทที่ 4","k":0,"t":"ร้อยละและอัตราส่วน","sub":"","d":"ลองคิด • ลดราคา 20% จากราคา 300 บาท ลดกี่บาท","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 4 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 4","p":"percent","url":"https://hedwigzzz.github.io/kru-do-math/p6-04-percentage-ratio.html"},{"id":"p6-05-0","set":"p6-05","g":"p6","term":1,"ch":"บทที่ 5","k":0,"t":"แบบรูป","sub":"","d":"ลองคิด • 2, 6, 10, 14, … จำนวนถัดไปคืออะไร","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 5 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 5","p":"sequence","url":"https://hedwigzzz.github.io/kru-do-math/p6-05-patterns.html"},{"id":"p6-06-0","set":"p6-06","g":"p6","term":2,"ch":"บทที่ 6","k":0,"t":"รูปสามเหลี่ยม","sub":"","d":"ลองคิด • สามเหลี่ยมมีมุม 50° กับ 40° มุมที่เหลือกี่องศา","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 6 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 6","p":"angle","url":"https://hedwigzzz.github.io/kru-do-math/p6-06-triangles.html"},{"id":"p6-07-0","set":"p6-07","g":"p6","term":2,"ch":"บทที่ 7","k":0,"t":"รูปหลายเหลี่ยม","sub":"","d":"ลองคิด • รูปเจ็ดเหลี่ยมมีด้านกี่ด้าน","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 7 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 7","p":"shapes","url":"https://hedwigzzz.github.io/kru-do-math/p6-07-polygons.html"},{"id":"p6-08-0","set":"p6-08","g":"p6","term":2,"ch":"บทที่ 8","k":0,"t":"วงกลม","sub":"","d":"ลองคิด • วงกลมรัศมี 14 ซม. เส้นรอบวงกี่ซม. ใช้ π = 22/7","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 8 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 8","p":"circle","url":"https://hedwigzzz.github.io/kru-do-math/p6-08-circles.html"},{"id":"p6-09-0","set":"p6-09","g":"p6","term":2,"ch":"บทที่ 9","k":0,"t":"รูปเรขาคณิตสามมิติ","sub":"","d":"ลองคิด • ลูกบาศก์มีหน้ากี่หน้า","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 9 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 9","p":"tiles","url":"https://hedwigzzz.github.io/kru-do-math/p6-09-3d-shapes.html"},{"id":"p6-10-0","set":"p6-10","g":"p6","term":2,"ch":"บทที่ 10","k":0,"t":"การนำเสนอข้อมูล","sub":"","d":"ลองคิด • แผนภูมิวงกลมแสดงยอดขาย ขนม 30 ชิ้น น้ำ 16 ขวด ขายขนมมากกว่าน้ำกี่หน่วย","tags":"ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 10 ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 10","p":"pie","url":"https://hedwigzzz.github.io/kru-do-math/p6-10-data-presentation.html"},{"id":"m1-t1-01-0","set":"m1-t1-01","g":"1","term":1,"ch":"บทที่ 1","k":0,"t":"จำนวนเต็ม","sub":"","d":"เลื่อนบนเส้นจำนวน เปรียบเทียบจำนวนเต็ม แล้วลองบวกและลบด้วยตัวเอง","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 1 เส้นจำนวน ค่าสัมบูรณ์ จำนวนลบ ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 1 เส้นจำนวน ค่าสัมบูรณ์ จำนวนลบ","p":"coordinates","url":"https://hedwigzzz.github.io/kru-do-math/m1-t1-01-integers.html"},{"id":"m1-t1-02-0","set":"m1-t1-02","g":"1","term":1,"ch":"บทที่ 2","k":0,"t":"การสร้างทางเรขาคณิต","sub":"","d":"ฝึกใช้วงเวียนและสันตรง สร้างเส้นตั้งฉากและแบ่งครึ่งมุมทีละขั้น","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 2 วงเวียน สันตรง เส้นตั้งฉาก แบ่งครึ่งมุม ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 2 วงเวียน สันตรง เส้นตั้งฉาก แบ่งครึ่งมุม","p":"proof","url":"https://hedwigzzz.github.io/kru-do-math/m1-t1-02-geometric-constructions.html"},{"id":"m1-t1-03-0","set":"m1-t1-03","g":"1","term":1,"ch":"บทที่ 3","k":0,"t":"เลขยกกำลัง","sub":"","d":"แกะเลขยกกำลังเป็นการคูณซ้ำ แล้วเปรียบเทียบผลเมื่อเปลี่ยนวงเล็บ","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 3 ฐาน กำลัง สัญกรณ์วิทยาศาสตร์ ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 3 ฐาน กำลัง สัญกรณ์วิทยาศาสตร์","p":"exp","url":"https://hedwigzzz.github.io/kru-do-math/m1-t1-03-exponents.html"},{"id":"m1-t1-04-0","set":"m1-t1-04","g":"1","term":1,"ch":"บทที่ 4","k":0,"t":"ทศนิยมและเศษส่วน","sub":"","d":"จับคู่เศษส่วนกับทศนิยมบนเส้นจำนวนและแถบพื้นที่","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 4 จำนวนตรรกยะ เศษส่วนติดลบ แถบเศษส่วน ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 4 จำนวนตรรกยะ เศษส่วนติดลบ แถบเศษส่วน","p":"quarters","url":"https://hedwigzzz.github.io/kru-do-math/m1-t1-04-decimals-fractions.html"},{"id":"m1-t1-05-0","set":"m1-t1-05","g":"1","term":1,"ch":"บทที่ 5","k":0,"t":"รูปเรขาคณิต 2 มิติและ 3 มิติ","sub":"","d":"หมุนรูปทรง สำรวจหน้าตัด แล้วฝึกมองภาพจากด้านหน้า ด้านข้าง และด้านบน","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 5 หน้าตัด ลูกบาศก์ ภาพฉาย มองด้านบน ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 5 หน้าตัด ลูกบาศก์ ภาพฉาย มองด้านบน","p":"tiles","url":"https://hedwigzzz.github.io/kru-do-math/m1-t1-05-shapes-2d-3d.html"},{"id":"m1-t2-01-0","set":"m1-t2-01","g":"1","term":2,"ch":"บทที่ 1","k":0,"t":"สมการเชิงเส้นตัวแปรเดียว","sub":"","d":"ลองแทนค่าในสมการ แล้วรักษาสมดุลของตาชั่งขณะแก้สมการ","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 1 พีชคณิต ตาชั่ง แทนค่า ตัวแปร ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 1 พีชคณิต ตาชั่ง แทนค่า ตัวแปร","p":"balance","url":"https://hedwigzzz.github.io/kru-do-math/m1-t2-01-linear-equations.html"},{"id":"m1-t2-02-0","set":"m1-t2-02","g":"1","term":2,"ch":"บทที่ 2","k":0,"t":"อัตราส่วน สัดส่วน และร้อยละ","sub":"","d":"ปรับสัดส่วนส่วนผสมในแผนภาพแท่ง แล้วนำร้อยละไปคิดส่วนลด","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 2 สัดส่วน เปอร์เซ็นต์ ส่วนลด ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 2 สัดส่วน เปอร์เซ็นต์ ส่วนลด","p":"ratio","url":"https://hedwigzzz.github.io/kru-do-math/m1-t2-02-ratio-proportion-percent.html"},{"id":"m1-t2-03-0","set":"m1-t2-03","g":"1","term":2,"ch":"บทที่ 3","k":0,"t":"กราฟและความสัมพันธ์เชิงเส้น","sub":"","d":"ลากจุดบนระนาบพิกัด แล้วเปลี่ยนสมการเพื่อดูทิศทางของเส้นตรง","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 3 กราฟ จตุภาค พิกัด คู่อันดับ ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 3 กราฟ จตุภาค พิกัด คู่อันดับ","p":"linear","url":"https://hedwigzzz.github.io/kru-do-math/m1-t2-03-linear-graphs.html"},{"id":"m1-t2-04-0","set":"m1-t2-04","g":"1","term":2,"ch":"บทที่ 4","k":0,"t":"สถิติ (1)","sub":"","d":"แยกคำถามทางสถิติ เลือกวิธีเก็บข้อมูล แล้วทดลองนำเสนอข้อมูลด้วยแผนภูมิ","tags":"ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 4 ข้อมูล แผนภูมิ แผนภาพ เก็บข้อมูล ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 4 ข้อมูล แผนภูมิ แผนภาพ เก็บข้อมูล","p":"stats","url":"https://hedwigzzz.github.io/kru-do-math/m1-t2-04-statistics-1.html"},{"id":"exam","set":"m3-circle","g":"3","term":2,"k":2,"t":"วงกลม","d":"มุมในวงกลม คอร์ด และเส้นสัมผัส · 20 ข้อ 30 นาที","p":"circle","url":"https://hedwigzzz.github.io/kru-do-math/circle_exam_m3.html?student=1&topic=all&count=20&time=30&leaves=3&sec=15&review=1"},{"id":"team","g":"0","term":0,"k":3,"t":"เกมแข่งทีม","p":"trophy","d":"เลือกชั้นแล้วแบ่งทีมก่อนเริ่มเล่น","url":"https://hedwigzzz.github.io/kru-do-math/missions.html?mode=teams"}]}
const ORIGIN = 'https://hedwigzzz.github.io', TTL_MS=600000, MAX=380000;
const schema=[
 'CREATE TABLE IF NOT EXISTS revisions (rev INTEGER PRIMARY KEY, stamp TEXT NOT NULL, change TEXT NOT NULL, rows TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, expires INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, payload TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)',
 'CREATE INDEX IF NOT EXISTS completed_attempts ON attempts(done)',
 'CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)'
];
const query=(db,sql,...values)=>db.prepare(sql).bind(...values);
const first=(db,sql,...values)=>query(db,sql,...values).first();
const all=async(db,sql,...values)=>(await query(db,sql,...values).all()).results;
const run=(db,sql,...values)=>query(db,sql,...values).run();
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')}
function eq(a,b){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
const token=()=>crypto.randomUUID()+crypto.randomUUID();
async function initialize(db){
 await db.batch(schema.map(s=>db.prepare(s)));
 await run(db,'INSERT OR IGNORE INTO revisions VALUES (1,?,?,?)',new Date().toISOString(),'เริ่มต้นคลัง',JSON.stringify(validate_(seed_())));
}
async function latest(db){
 const s=await first(db,'SELECT rev,rows FROM revisions ORDER BY rev DESC LIMIT 1');
 check_(s,'SETUP');return {rev:s.rev,rows:JSON.parse(s.rows)};
}
async function catalog(db,full=false){
 const a=await latest(db);
 if(!full)return {circleVersion:2,studentNames:true,rev:a.rev,rows:a.rows.filter(r=>!r.hidden&&!r.trash&&!r.draft).map(overview_)};
 return {...a,history:(await all(db,'SELECT rev,stamp,change FROM revisions ORDER BY rev DESC LIMIT 20')).map(v=>[v.rev,v.stamp,v.change])};
}
// Separate classroom traffic from normal assignments and teacher sign-in.
const classroomLimits = Object.freeze({network:240,round:180,seat:3})
async function classroomSeat(db,run,room,code){
 // Match Thai digits and common room formats, without altering the saved label.
 const normalized=room.normalize('NFC').replace(/[๐-๙]/g,d=>d.charCodeAt(0)-3664)
  .replace(/[.\s]/g,'').replace(/[-_]/g,'/').toLowerCase()
 const seat=await hash(JSON.stringify([run,normalized,Number(code)]))
 await limit(db,'seat:'+seat,classroomLimits.seat,60000)
 await limit(db,'round:'+run,classroomLimits.round,60000)
}
async function limit(db,key,n,ms){
 const now=Date.now();
 const r=await first(db,'INSERT INTO limits(key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires<=? THEN 1 ELSE count+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING count,expires',key,now+ms,now,now);
 if(r.count>n)throw Object.assign(new Error('WAIT'),{
  tag:'WAIT',retryAfter:Math.max(1,Math.ceil((r.expires-now)/1000))
 })
}
async function login(db,env,d,req){
 const bucket='teacher:'+await hash(req.headers.get('CF-Connecting-IP')||'unknown')
 check_(typeof env.KDM_PASSWORD==='string'&&env.KDM_PASSWORD.length>=16&&env.KDM_PASSWORD.length<=128,'SETUP');
 await limit(db,bucket,5,300000);
 check_(typeof d.password==='string'&&d.password.length<=128&&eq(await hash(d.password),await hash(env.KDM_PASSWORD)),'LOGIN');
 const t=token(),key=await hash(env.KDM_PASSWORD+'\n'+t);
 await db.batch([query(db,'DELETE FROM limits WHERE key=? OR expires<=?',bucket,Date.now()),query(db,'DELETE FROM sessions WHERE expires<=?',Date.now()),query(db,'INSERT INTO sessions VALUES (?,?)',key,Date.now()+TTL_MS)]);
 return {...await catalog(db,true),token:t};
}
async function authorize(db,env,d){
 check_(typeof env.KDM_PASSWORD==='string'&&env.KDM_PASSWORD.length>=16&&typeof d.token==='string'&&/^[a-f0-9-]{72}$/i.test(d.token),'EXPIRED');
 const key=await hash(env.KDM_PASSWORD+'\n'+d.token),now=Date.now();
 if(d.action==='watchRound'){
  check_(await first(db,'SELECT 1 FROM sessions WHERE key=? AND expires>?',key,now),'EXPIRED')
  return
 }
 const r=await run(db,d.action==='logout'?'DELETE FROM sessions WHERE key=? AND expires>?':'UPDATE sessions SET expires=? WHERE key=? AND expires>?',...(d.action==='logout'?[key,now]:[now+TTL_MS,key,now]));
 check_(r.meta.changes===1,'EXPIRED');
}
function circleBank(){
 const rows=[]
 function q(topic,level,text,values,why,unit='°'){
 const options=values.map(x=>x+unit)
 rows.push({fig:rows.length+1,topic,level,text,options,key:0,why,points:1})
 }
 const a='angle',b='chord',c='tangent',cm=' ซม.'
 q(a,1,'AB เป็นเส้นผ่านศูนย์กลาง จุด C อยู่บนวงกลม $\\angle ACB$ มีขนาดเท่าใด',[90,180,45,60],'มุมในครึ่งวงกลมเป็นมุมฉาก จึงเท่ากับ 90°')
 q(a,1,'O เป็นจุดศูนย์กลาง $\\angle AOB=112^\\circ$ และ C อยู่บนส่วนโค้งใหญ่ AB จงหา $\\angle ACB$',[56,112,124,68],'มุมบนเส้นรอบวงรองรับส่วนโค้งเดียวกับมุมที่จุดศูนย์กลาง จึงได้ 112 ÷ 2 = 56°')
 q(a,1,'C และ D อยู่บนส่วนโค้งใหญ่ AB ถ้า $\\angle ACB=38^\\circ$ จงหา $\\angle ADB$',[38,76,142,19],'ทั้งสองมุมรองรับส่วนโค้ง AB เดียวกัน จึงเท่ากัน คือ 38°')
 q(a,1,'รูปสี่เหลี่ยม ABCD แนบในวงกลม ผลบวกของมุม A และมุม C เท่ากับเท่าใด',[180,90,360,270],'มุมตรงข้ามของรูปสี่เหลี่ยมแนบในวงกลมรวมกันได้ 180°')
 q(a,2,'O เป็นจุดศูนย์กลาง C อยู่บนส่วนโค้งใหญ่ AB ถ้า $\\angle ACB=41^\\circ$ จงหามุมเล็ก AOB',[82,41,139,98],'มุมที่จุดศูนย์กลางเป็นสองเท่าของมุมบนเส้นรอบวง ได้ 2 × 41 = 82°')
 q(a,2,'AB เป็นเส้นผ่านศูนย์กลาง ถ้า $\\angle BAC=32^\\circ$ จงหา $\\angle ABC$',[58,148,64,32],'มุม ACB เป็นมุมในครึ่งวงกลม จึงได้ 180 − 90 − 32 = 58°')
 q(a,2,'ABCD แนบในวงกลม ถ้า $\\angle DAB=74^\\circ$ จงหา $\\angle BCD$',[106,16,74,148],'มุมตรงข้ามรวมกันได้ 180° ดังนั้น 180 − 74 = 106°')
 q(a,2,'จุด C อยู่บนส่วนโค้งเล็ก AB ซึ่งมีขนาด 96° จงหา $\\angle ACB$',[132,48,84,264],'มุม ACB รองรับส่วนโค้งใหญ่ AB ขนาด 360 − 96 = 264° จึงได้ 264 ÷ 2 = 132°')
 q(a,3,'O เป็นจุดศูนย์กลาง $\\angle OAB=37^\\circ$ และ C อยู่บนส่วนโค้งใหญ่ AB จงหา $\\angle ACB$',[53,106,37,74],'OA = OB จึงได้มุม AOB = 180 − 2 × 37 = 106° มุม ACB จึงเท่ากับ 106 ÷ 2 = 53°')
 q(a,3,'ABCD แนบในวงกลม มุม A เท่ากับ 2x° และมุม C เท่ากับ (3x + 10)° จงหาขนาดมุม A',[68,34,76,112],'มุมตรงข้ามรวมกันได้ 180° จึงมี 5x + 10 = 180 ได้ x = 34 ดังนั้นมุม A = 68°')
 q(b,1,'O เป็นจุดศูนย์กลาง OM ตั้งฉากกับคอร์ด AB ถ้า AB ยาว 18 ซม. แล้ว AM ยาวเท่าใด',[9,18,36,4.5],'เส้นตั้งฉากจากจุดศูนย์กลางแบ่งครึ่งคอร์ด จึงได้ AM = 18 ÷ 2 = 9 ซม.',cm)
 q(b,2,'วงกลมศูนย์กลาง O รัศมี 13 ซม. OM ตั้งฉากกับคอร์ด AB และ OM ยาว 5 ซม. จงหาความยาว AB',[24,12,16,26],'M แบ่งครึ่งคอร์ด ใช้พีทาโกรัสได้ AM = √(13² − 5²) = 12 จึงได้ AB = 24 ซม.',cm)
 q(b,2,'คอร์ด AB ยาว 16 ซม. ในวงกลมรัศมี 10 ซม. จงหาระยะตั้งฉากจาก O ถึง AB',[6,8,2,12],'ครึ่งคอร์ดยาว 8 ซม. ใช้พีทาโกรัสได้ OM = √(10² − 8²) = 6 ซม.',cm)
 q(b,2,'คอร์ด AB ยาว 24 ซม. อยู่ห่างจากจุดศูนย์กลาง O เป็นระยะ 9 ซม. จงหาความยาวเส้นผ่านศูนย์กลาง',[30,15,42,24],'ครึ่งคอร์ดยาว 12 ซม. รัศมี = √(12² + 9²) = 15 ซม. เส้นผ่านศูนย์กลางยาว 30 ซม.',cm)
 q(b,3,'คอร์ดขนาน AB และ CD อยู่คนละด้านของ O ในวงกลมรัศมี 25 ซม. ถ้าคอร์ดยาว 40 และ 48 ซม. ตามลำดับ จงหาระยะระหว่างคอร์ด',[22,8,15,7],'ครึ่งคอร์ดยาว 20 และ 24 ซม. พีทาโกรัสให้ระยะจาก O เท่ากับ 15 และ 7 ซม. อยู่คนละด้านจึงบวกได้ 22 ซม.',cm)
 q(c,1,'เส้น PT สัมผัสวงกลมศูนย์กลาง O ที่ T จงหา $\\angle OTP$',[90,180,45,0],'รัศมีตั้งฉากกับเส้นสัมผัสที่จุดสัมผัส จึงได้ 90°')
 q(c,2,'PT สัมผัสวงกลมที่ T ถ้า OP ยาว 17 ซม. และรัศมี OT ยาว 8 ซม. จงหาความยาว PT',[15,9,25,16],'OT ตั้งฉากกับ PT ใช้พีทาโกรัสได้ PT = √(17² − 8²) = 15 ซม.',cm)
 q(c,2,'PA และ PB สัมผัสวงกลมเดียวกันที่ A และ B ถ้า PA = 3x + 2 และ PB = x + 18 หน่วย จงหาค่า x',[8,10,16,4],'เส้นสัมผัสจากจุดภายนอกเดียวกันยาวเท่ากัน จึงได้ 3x + 2 = x + 18 และ x = 8','')
 q(c,2,'PA และ PB สัมผัสวงกลมที่ A และ B ถ้ามุมเล็ก AOB เท่ากับ 104° จงหา $\\angle APB$',[76,52,104,38],'มุมที่จุดสัมผัสทั้งสองเป็นมุมฉาก จึงได้มุม APB = 360 − 180 − 104 = 76°')
 q(c,3,'PA และ PB สัมผัสวงกลมที่ A และ B ถ้า $\\angle APB=84^\\circ$ และ C อยู่บนส่วนโค้งใหญ่ AB จงหา $\\angle ACB$',[48,96,42,132],'รัศมีตั้งฉากกับเส้นสัมผัส จึงได้มุม AOB = 180 − 84 = 96° แล้วหารสองได้มุม ACB = 48°')
 return rows
}

function configOf({topic,count,time,leaves,sec,review,sheet='',points=1,pass=50,shuffle=true,mix=true,showScore=true}) {
 check_(['angle','chord','tangent','all'].includes(topic)&&[5,10,15,20].includes(count)&&count<=({angle:10,chord:5,tangent:5,all:20})[topic]&&[10,15,20,30,45].includes(time)&&Number.isInteger(leaves)&&leaves>=1&&leaves<=50&&Number.isInteger(sec)&&sec>0&&sec<=600&&[0,1].includes(review),'INPUT')
 check_(typeof sheet==='string'&&(!sheet||/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{15,200}\/exec$/.test(sheet)),'LINK')
 check_(Number.isInteger(points)&&points>=1&&points<=100&&Number.isInteger(pass)&&pass>=0&&pass<=100,'INPUT')
 check_([shuffle,mix,showScore].every(v=>typeof v==='boolean')&&(showScore||!review),'INPUT')
 return {topic,count,time,leaves,sec,review,sheet,points,pass,shuffle,mix,showScore}
}
// Additive migration. Legacy submissions never acquire invented item data.
const migrate5 = async db=>{
 try {await first(db,'SELECT version FROM kdm_schema WHERE version=5').then(v=>check_(v,'SETUP'));return}catch{}
 await db.batch([
 'CREATE TABLE IF NOT EXISTS kdm_schema(version INTEGER PRIMARY KEY)',
 'CREATE TABLE IF NOT EXISTS circle_links(id TEXT PRIMARY KEY,config TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS question_banks(version INTEGER PRIMARY KEY,items TEXT NOT NULL,created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS answer_rows(attempt TEXT NOT NULL REFERENCES attempts(key) ON DELETE CASCADE,position INTEGER NOT NULL,detail TEXT NOT NULL,PRIMARY KEY(attempt,position))',
 'CREATE TABLE IF NOT EXISTS delete_plans(id TEXT PRIMARY KEY,owner TEXT NOT NULL,expires INTEGER NOT NULL,scope TEXT NOT NULL,stamp TEXT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS attempt_page ON attempts(done DESC,key DESC)',
 'INSERT OR IGNORE INTO kdm_schema VALUES(5)'
 ].map(s=>db.prepare(s)))
}
const completed="done>0 AND COALESCE(json_extract(payload,'$.practice'),0)=0 AND json_extract(payload,'$.id')!='circle-practice'"
async function getBank(db,version){
 const b=version?await first(db,'SELECT * FROM question_banks WHERE version=?',version):await first(db,'SELECT * FROM question_banks ORDER BY version DESC LIMIT 1')
 return b?{version:b.version,bank:JSON.parse(b.items)}:{version:0,bank:[]}
}
function windowOK(c){
 const now=Date.now()
 check_(!c.closed&&(!c.opens||now>=c.opens)&&(!c.closes||now<c.closes),'CLOSED')
}
function validDates(c){
 for(const t of [c.opens,c.closes])check_(t==null||Number.isSafeInteger(t)&&t>=0&&t<8640000000000000,'INPUT')
 check_(!c.opens||!c.closes||c.opens<c.closes,'INPUT')
}
async function roomConfig(db,key){
 check_(typeof key==='string'&&/^[a-f0-9-]{72}$/i.test(key),'CLOSED')
 const row=await first(db,'SELECT config FROM circle_links WHERE id=?',key)
 check_(row,'CLOSED')
 const c=JSON.parse(row.config)
 check_(c.version,'CLOSED');windowOK(c);return c
}
function answerDetails(a,d){
 return a.items.map((x,i)=>{
  const v=d.answers[i],mc=x.options.length>0
  if(mc)check_(v===''||/^[0-3]$/.test(v),'INPUT')
  const correct=mc?v===String(x.key):same_(v,x.key)
  return {qid:x.qid||i+1,text:x.text,answer:v===''?'':mc?x.options[Number(v)]:v,correct:mc?x.options[x.key]:x.key,points:x.points,earned:correct?x.points:0,options:x.options}
 })
}
async function scorePage(db,d){
 const before=d.before||[Number.MAX_SAFE_INTEGER,'']
 check_(Array.isArray(before)&&before.length===2&&Number.isSafeInteger(before[0])&&typeof before[1]==='string','INPUT')
 const items=await all(db,'SELECT key,done,payload FROM attempts WHERE '+completed+' AND (done,key)<(?,?) ORDER BY done DESC,key DESC LIMIT 101',...before)
 const more=items.length>100
 if(more)items.pop()
 const scores=items.map(({key,payload})=>{
  const a=JSON.parse(payload)
  return {...scoreRow_(a),receipt:a.receipt||'',ref:key,version:a.version||'',run:a.run||'',link:undefined,details:[]}
 })
 if(items.length){
  const links=new Map(scores.map(s=>[s.ref,s]))
  const details=await all(db,'SELECT attempt,detail FROM answer_rows WHERE attempt IN (SELECT value FROM json_each(?)) ORDER BY attempt,position',JSON.stringify([...links.keys()]))
  for(const v of details)links.get(v.attempt).details.push(JSON.parse(v.detail))
 }
 const tail=items.at(-1)
 return {scores,next:more?[tail.done,tail.key]:null}
}
function scopeSQL(s){
 const fragments=[completed],args=[]
 check_(s&&typeof s==='object'&&['ids','filter','all'].includes(s.type),'INPUT')
 if(s.type==='ids'){
  check_(Array.isArray(s.ids)&&s.ids.length&&s.ids.every(k=>typeof k==='string'&&/^[0-9a-f]{64}$/.test(k)),'INPUT')
  fragments.push('key IN (SELECT value FROM json_each(?))');args.push(JSON.stringify(s.ids))
 }else if(s.type==='filter'){
  for(const name of ['room','id','run','code','studentName','version'])if(s[name]){
   check_(typeof s[name]==='string','INPUT')
   fragments.push("json_extract(payload,'$."+name+"')=?");args.push(s[name])
  }
  for(const f of ['from','to'])if(s[f]){
   check_(Number.isSafeInteger(s[f]),'INPUT');fragments.push(f==='from'?'done>=?':'done<?');args.push(s[f])
  }
  check_(args.length,'INPUT')
 }
 return {sql:fragments.join(' AND '),args}
}
async function purge(db,d,env,req){
 const owner=await hash(d.token),now=Date.now()
 if(d.action==='planDelete'){
  await limit(db,'plan:'+owner,15,60000)
  const {sql,args}=scopeSQL(d.scope)
  const rows=await all(db,'SELECT key,done,(SELECT count(*) FROM answer_rows WHERE attempt=attempts.key) n FROM attempts WHERE '+sql+' ORDER BY key',...args)
  check_(rows.length,'MISSING')
  const plan=token()
  await db.batch([query(db,'DELETE FROM delete_plans WHERE expires<=?',now),query(db,'INSERT INTO delete_plans VALUES(?,?,?,?,?)',plan,owner,now+120000,JSON.stringify(d.scope),await hash(JSON.stringify(rows)))])
  return {plan,count:rows.length,answers:rows.reduce((s,r)=>s+r.n,0)}
 }
 check_(d.confirm===true&&typeof d.plan==='string','INPUT')
 await limit(db,'reauth:'+owner,5,300000)
 check_(typeof d.password==='string'&&d.password.length<=128&&eq(await hash(d.password),await hash(env.KDM_PASSWORD)),'LOGIN')
 const p=await first(db,'SELECT * FROM delete_plans WHERE id=? AND owner=? AND expires>?',d.plan,owner,now)
 check_(p,'EXPIRED')
 const {sql,args}=scopeSQL(JSON.parse(p.scope))
 const rows=await all(db,'SELECT key,done,(SELECT count(*) FROM answer_rows WHERE attempt=attempts.key) n FROM attempts WHERE '+sql+' ORDER BY key',...args)
 check_(await hash(JSON.stringify(rows))===p.stamp,'CONFLICT')
 // Same transaction: recheck the exact set, consume the confirmation and verify cascades.
 const ids=JSON.stringify(rows.map(r=>r.key))
 const [deleted,used,left,orphans]=await db.batch([
 query(db,'DELETE FROM attempts WHERE '+sql+' AND key IN (SELECT value FROM json_each(?)) AND (SELECT count(*) FROM attempts WHERE '+sql+')=? AND NOT EXISTS(SELECT key FROM attempts WHERE '+sql+' EXCEPT SELECT value FROM json_each(?)) AND EXISTS(SELECT 1 FROM delete_plans WHERE id=? AND owner=? AND expires>?)',...args,ids,...args,rows.length,...args,ids,d.plan,owner,Date.now()),
 query(db,'DELETE FROM delete_plans WHERE id=?',d.plan),
 query(db,'SELECT count(*) n FROM attempts WHERE key IN (SELECT value FROM json_each(?))',ids),
 query(db,'SELECT count(*) n FROM answer_rows WHERE attempt IN (SELECT value FROM json_each(?))',ids)
 ])
 check_(deleted.meta.changes===rows.length&&used.meta.changes===1&&!left.results[0].n&&!orphans.results[0].n,'CONFLICT')
 return {deleted:deleted.meta.changes}
}
// Teacher-only archives. A per-database key survives changes to the login password.
async function archiveKey9(db,create){
 if(create){
  await run(db,'CREATE TABLE IF NOT EXISTS kdm_archive_key (id INTEGER PRIMARY KEY CHECK(id=1), material TEXT NOT NULL)')
  await run(db,'INSERT OR IGNORE INTO kdm_archive_key VALUES(1,?)',btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))))
 }
 let row
 try{row=await first(db,'SELECT material FROM kdm_archive_key WHERE id=1')}catch{}
 check_(row,'ARCHIVE')
 return crypto.subtle.importKey('raw',Uint8Array.from(atob(row.material),c=>c.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt'])
}
async function seal9(key,body){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const stream=new Blob([JSON.stringify(body)]).stream().pipeThrough(new CompressionStream('gzip'))
 const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,await new Response(stream).arrayBuffer()))
 let binary=String.fromCharCode(...iv)
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 const encoded=btoa(binary)
 check_(encoded.length<=350000,'LARGE')
 return encoded
}
async function unseal9(key,input){
 try{
  if(typeof input!=='string'||input.length>350000)throw Error()
  const bytes=Uint8Array.from(atob(input),c=>c.charCodeAt(0))
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
  return await new Response(new Blob([clear]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 }catch{check_(false,'ARCHIVE')}
}
async function rows9(db,ids){
 const keys=JSON.stringify(ids)
 const [{results:records},{results:answers}]=await db.batch([
  query(db,'SELECT key,done,payload FROM attempts WHERE key IN (SELECT value FROM json_each(?)) AND '+completed+' ORDER BY key',keys),
  query(db,'SELECT attempt,position,detail FROM answer_rows WHERE attempt IN (SELECT value FROM json_each(?)) ORDER BY attempt,position',keys)
 ])
 for(const x of records)x.answers=answers.filter(a=>a.attempt===x.key).map(a=>[a.position,a.detail])
 return records
}
async function archive9(db,d,env){
 const owner=await hash(d.token)
 if(d.action==='storageInfo'){
  const time=Date.now()
  const stat=await first(db,"SELECT count(*) pending, count(CASE WHEN json_extract(payload,'$.end')>0 AND json_extract(payload,'$.end')+15000<? THEN 1 END) expired FROM attempts WHERE done=0",time)
  const temporary=await first(db,"SELECT (SELECT count(*) FROM limits WHERE expires<=?)+(SELECT count(*) FROM sessions WHERE expires<=?)+(SELECT count(*) FROM delete_plans WHERE expires<=?) n",time,time,time)
  return {...stat,temporary:temporary.n}
 }
 if(d.action==='clearExpired'){
  check_(d.confirm===true,'INPUT')
  const deleted=await db.batch(['sessions','delete_plans','limits'].map(t=>query(db,'DELETE FROM '+t+' WHERE expires<=?',Date.now())))
  return {removed:deleted.reduce((n,x)=>n+x.meta.changes,0)}
 }
 check_(typeof d.group==='string'&&/^[a-f0-9-]{36}$/.test(d.group)&&Number.isInteger(d.parts)&&d.parts>=1&&d.parts<=5000,'INPUT')
 if(d.action==='allowRecovery'){
  await limit(db,'reauth:'+owner,5,300000)
  check_(d.confirm===true&&typeof d.password==='string'&&d.password.length<=128&&eq(await hash(d.password),await hash(env.KDM_PASSWORD)),'LOGIN')
  const key=await archiveKey9(db,false)
  return {permit:await seal9(key,{type:'permit',owner,group:d.group,parts:d.parts,until:Date.now()+300000})}
 }
 check_(Number.isInteger(d.index)&&d.index>=0&&d.index<d.parts,'INPUT')
 if(d.action==='archiveScores'){
  check_(Array.isArray(d.ids)&&d.ids.length>0&&d.ids.length<=10&&d.ids.every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)),'INPUT')
  const data=await rows9(db,d.ids)
  check_(data.length===d.ids.length,'CONFLICT')
  const key=await archiveKey9(db,d.index===0)
  return {part:await seal9(key,{type:'scores9',group:d.group,parts:d.parts,index:d.index,data})}
 }
 const key=await archiveKey9(db,false),part=await unseal9(key,d.part)
 check_(part.type==='scores9'&&part.group===d.group&&part.parts===d.parts&&part.index===d.index,'ARCHIVE')
 const data=part.data
 const existing=await rows9(db,data.map(x=>x.key))
 const missing=[]
 for(const r of data){
  const old=existing.find(x=>x.key===r.key)
  if(old)check_(old.payload===r.payload&&old.done===r.done&&JSON.stringify(old.answers)===JSON.stringify(r.answers),'CONFLICT')
  else missing.push(r)
 }
 if(d.action==='inspectScores'){
  const labels=data.map(r=>{const x=JSON.parse(r.payload);return [x.title,x.room]})
  return {labels,ids:data.map(r=>r.key),missing:missing.length,answers:data.reduce((n,r)=>n+r.answers.length,0),from:Math.min(...data.map(r=>r.done)),to:Math.max(...data.map(r=>r.done))}
 }
 const permit=await unseal9(key,d.permit)
 check_(permit.type==='permit'&&permit.owner===owner&&permit.group===d.group&&permit.parts===d.parts&&permit.until>Date.now(),'PERMIT')
 const statements=[]
 for(const r of missing){
  statements.push(query(db,'INSERT INTO attempts(key,payload,done) VALUES(?,?,?)',r.key,r.payload,r.done))
  if(r.answers.length)statements.push(query(db,"INSERT INTO answer_rows(attempt,position,detail) SELECT ?, json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)",r.key,JSON.stringify(r.answers)))
 }
 if(statements.length)await db.batch(statements)
 return {restored:missing.length}
}
async function teacher5(db,d,env,req){
 if(d.action==='scorePage')return scorePage(db,d)
 if(['planDelete','confirmDelete'].includes(d.action))return purge(db,d,env,req)
 if(d.action==='storage'){
 const r=await query(db,'SELECT count(*) n,min(done) oldest,max(done) newest,(SELECT count(*) FROM answer_rows) answers,(SELECT count(*) FROM question_banks) versions FROM attempts WHERE '+completed).all()
 return {...r.results[0],bytes:r.meta?.size_after??null}
 }
 if(d.action==='circleBank')return getBank(db)
 if(d.action==='importBank'){
 await limit(db,'bank:'+await hash(d.token),8,60000)
 const bank=d.bank
 check_(Array.isArray(bank)&&bank.length===20&&bank.every(q=>q&&Object.keys(q).every(k=>['text','options','key','fig','topic','level','why','points','params'].includes(k))),'INPUT')
 validTask_({k:2,task:{items:bank,minutes:30,mix:true,shuffle:true,reveal:false}})
 check_(new Set(bank.map(q=>q.text.trim())).size===20,'INPUT')
 const practice=circleBank()
 bank.forEach((q,i)=>check_(q.fig===i+1&&q.level===practice[i].level&&q.topic===practice[i].topic&&q.points===1&&q.options.length===4&&q.why.trim()&&!practice.some(p=>p.text===q.text)&&Array.isArray(q.params)&&q.params.length<=6&&q.params.every(v=>Number.isFinite(v)&&v>=0&&v<=360),'INPUT'))
 const result=await run(db,'INSERT INTO question_banks(items,created) VALUES(?,?)',JSON.stringify(bank),Date.now())
 return {version:result.meta.last_row_id}
 }
 if(d.action==='circleLink'){
 check_(d.config&&typeof d.config==='object','INPUT')
 const config=configOf(d.config),link=token(),{version}=await getBank(db)
 check_(version,'BANK');validDates(d.config)
 Object.assign(config,policy6(d.config),{version,opens:d.config.opens||0,closes:d.config.closes||0,run:crypto.randomUUID()})
 await run(db,'INSERT INTO circle_links VALUES (?,?)',link,JSON.stringify(config))
 return {link}
 }
 if(d.action==='rounds'){
 const rows=await all(db,"SELECT id,config FROM circle_links WHERE json_extract(config,'$.version') IS NOT NULL ORDER BY rowid DESC")
 return {roundSettings:1,rounds:rows.map(({id,config})=>{const {version,run,opens,closes,closed,count,pass,points,showScore}=JSON.parse(config);return {id,version,run,opens,closes,closed,count,pass,points,showScore}})}
 }
 if(d.action==='closeRound'){
 check_((await run(db,"UPDATE circle_links SET config=json_set(config,'$.closed',1) WHERE id=?",d.link)).meta.changes===1,'MISSING')
 return {}
 }
 check_(false,'INPUT')
}
function pickBank(c,bank){
 const pick=a=>c.shuffle===false?a:shuffle_(a)
 const group=bank.filter(q=>c.topic==='all'||c.topic===q.topic)
 if(c.topic!=='all')return pick(group).slice(0,c.count)
 const plan={5:[2,2,1],10:[3,5,2],15:[4,8,3],20:[6,10,4]}[c.count]
 return plan.flatMap((n,i)=>pick(group.filter(q=>q.level===i+1)).slice(0,n)).sort((a,b)=>a.fig-b.fig)
}
function normRoom(room){
 return room.normalize('NFC').replace(/[๐-๙]/g,d=>d.charCodeAt(0)-3664).replace(/[.\s]/g,'').replace(/[-_]/g,'/').toLowerCase().replace(/^มัธยม(?:ศึกษา)?(?:ปีที่)?|^m/,'ม').replace(/^ประถม(?:ศึกษา)?(?:ปีที่)?|^p/,'ป').replace(/^(ม|ป)?0*(\d+)\/0*(\d+)$/,(_,level,g,h)=>(level||'')+Number(g)+'/'+Number(h))
}
function policy6(d){
 const room=d.room??'',maxStarts=d.maxStarts??1
 check_(typeof room==='string'&&room.length<=24&&(!room||/^[ปม]?[1-6]\/\d{1,3}$/.test(normRoom(room))),'INPUT')
 check_(Number.isInteger(maxStarts)&&maxStarts>0&&maxStarts<=5,'INPUT')
 return {room:room.trim(),maxStarts}
}
async function roundRow(db,link){
 check_(typeof link==='string'&&/^[a-f0-9-]{72}$/i.test(link),'CLOSED')
 const row=await first(db,'SELECT config FROM circle_links WHERE id=?',link)
 check_(row,'CLOSED')
 const cfg=JSON.parse(row.config)
 check_(cfg.run&&(cfg.version||cfg.taskId),'CLOSED')
 return {raw:row.config,cfg}
}
async function teacherRounds(db,d){
 if(d.action==='openExam'){
  const a=await latest(db),r=a.rows.find(x=>x.id===d.id)
  check_(r?.task&&r.k===2&&r.id!=='circle-m3-20'&&!r.draft&&!r.trash&&!r.hidden,'CLOSED')
  validDates(d)
  const opens=Math.max(d.opens||0,r.task.opens||0)
  const closes=Math.min(d.closes||Infinity,r.task.closes||Infinity)
  check_(closes>Math.max(Date.now(),opens),'INPUT')
  const pass=d.pass??50
  check_(Number.isInteger(pass)&&pass>=0&&pass<=100,'INPUT')
  const link=token(),cfg={...policy6(d),pass,taskId:r.id,stamp:await hash(JSON.stringify(r.task)),run:crypto.randomUUID(),opens,closes:Number.isFinite(closes)?closes:0}
  await run(db,'INSERT INTO circle_links VALUES (?,?)',link,JSON.stringify(cfg))
  return {link}
 }
 if(d.action==='examRounds'){
  const result=await all(db,"SELECT id,config FROM circle_links WHERE json_extract(config,'$.taskId')=? ORDER BY rowid DESC",d.id)
  const task=(await latest(db)).rows.find(r=>r.id===d.id)?.task
  const stamp=task?await hash(JSON.stringify(task)):''
  return {rounds:result.map(x=>{const c=JSON.parse(x.config);return {link:x.id,opens:c.opens,closes:c.closes,room:c.room,pass:c.pass,maxStarts:c.maxStarts,closed:!!c.closed,changed:c.stamp!==stamp}})}
 }
 const {cfg,raw}=await roundRow(db,d.link)
 if(d.action==='watchRound'){
  const people=await all(db,"SELECT key AS ref,json_extract(payload,'$.studentName') AS name,json_extract(payload,'$.room') AS room,json_extract(payload,'$.code') AS code,json_extract(payload,'$.end') AS end,done FROM attempts WHERE json_extract(payload,'$.run')=? ORDER BY done DESC",cfg.run)
  return {people}
 }
 check_(typeof d.ref==='string'&&/^[a-f0-9]{64}$/.test(d.ref),'INPUT')
 const row=await first(db,'SELECT payload,done FROM attempts WHERE key=?',d.ref)
 check_(row,'MISSING')
 const a=JSON.parse(row.payload)
 check_(a.run===cfg.run&&a.seat,'INPUT')
 if(d.action==='grantRetry'){
  windowOK(cfg)
  cfg.extra=cfg.extra||{}
  check_(!cfg.extra[d.ref],'CONFLICT')
  cfg.extra[d.ref]=a.seat
  check_((await run(db,'UPDATE circle_links SET config=? WHERE id=? AND config=?',JSON.stringify(cfg),d.link,raw)).meta.changes===1,'CONFLICT')
  return {}
 }
 check_(!row.done&&a.end>Date.now()&&Number.isInteger(d.minutes)&&d.minutes>0&&d.minutes<=60,'INPUT')
 const end=Math.min(a.end+d.minutes*60000,cfg.closes||Infinity)
 check_(end>a.end,'CLOSED')
 a.end=end
 check_((await run(db,'UPDATE attempts SET payload=? WHERE key=? AND done=0 AND payload=?',JSON.stringify(a),d.ref,row.payload)).meta.changes===1,'CONFLICT')
 return {end}
}
async function action(db,env,d,req){
 if(d?.action==='checkpoint'||d?.action==='resumeExam'){
  check_(typeof d.ticket==='string'&&/^[a-f0-9-]{72}$/i.test(d.ticket),'TICKET')
  const key=await hash(d.ticket),row=await first(db,'SELECT payload,done FROM attempts WHERE key=?',key)
  check_(row&&!row.done,'TICKET')
  const a=JSON.parse(row.payload),now=Date.now(),prev=a.saved
  check_(a.kind===2&&a.roundHash&&typeof d.link==='string'&&d.link.length===72&&a.roundHash===await hash(d.link)&&a.id===d.id,'TICKET')
  if(d.action==='resumeExam'){
   if(a.end&&now>=a.end)return {expired:true,saved:!!prev}
   const c=a.circle
   return {...student_({...a,token:d.ticket,start:now}),saved:prev,policy:c?{topic:c.topic,count:c.count,time:c.time,leaves:c.leaves,sec:c.sec,review:c.review,points:c.points,closes:c.closes}:undefined}
  }
  check_(!a.end||now<a.end,'LATE')
  const {seq,answers,flags,pos,leaveCount,totalAwaySeconds}=d,n=a.items.length
  const index=i=>Number.isInteger(i)&&i>=0&&i<n
  check_(Number.isSafeInteger(seq)&&seq>0&&index(pos)&&Array.isArray(flags)&&flags.length<=n&&flags.every(index),'INPUT')
  check_(Array.isArray(answers)&&answers.length===n&&answers.every((v,i)=>typeof v==='string'&&v.length<=32&&(!a.items[i].options.length||/^[0-3]?$/.test(v))),'INPUT')
  check_(Number.isInteger(leaveCount)&&leaveCount>=0&&leaveCount<=9999&&Number.isFinite(totalAwaySeconds)&&totalAwaySeconds>=0&&totalAwaySeconds<=86400,'INPUT')
  if(prev&&seq<=prev.seq)return {seq:prev.seq}
  const saved={seq,answers,flags,pos,leaveCount:Math.max(leaveCount,prev?.leaveCount||0),totalAwaySeconds:Math.max(totalAwaySeconds,prev?.totalAwaySeconds||0),at:now}
  const changed=await run(db,"UPDATE attempts SET payload=json_set(payload,'$.saved',json(?)) WHERE key=? AND done=0 AND payload=?",JSON.stringify(saved),key,row.payload)
  check_(changed.meta.changes===1,'CONFLICT')
  return {seq}
 }
 if(d?.action==='examClock'){
  check_(typeof d.ticket==='string'&&d.ticket.length===72,'TICKET')
  const row=await first(db,"SELECT json_extract(payload,'$.end') AS deadline FROM attempts WHERE key=? AND done=0",await hash(d.ticket))
  check_(row,'TICKET')
  return {remaining:Math.max(0,row.deadline-Date.now())}
 }
 if(d?.action==='resolveRound'){
  check_(typeof d.code==='string'&&/^[a-f0-9]{8}$/.test(d.code),'CLOSED')
  await limit(db,'lookup:'+await hash(req.headers.get('CF-Connecting-IP')||'unknown'),180,60000)
  const links=await all(db,"SELECT id,config FROM circle_links WHERE substr(id,1,8)=?",d.code)
  check_(links.length===1,'CLOSED')
  const c=JSON.parse(links[0].config)
  check_(c.taskId===d.id&&c.taskId,'CLOSED');windowOK(c)
  return {link:links[0].id}
 }
 check_(d&&typeof d.action==='string','INPUT');
 if(d.action==='catalog')return catalog(db);
 if(d.action==='login')return login(db,env,d,req);
 if(d.action==='practiceBank')return {bank:circleBank()}
 if(d.action==='circleConfig'){
 const {sheet,extra,...cfg}=await roomConfig(db,d.link)
 return {cfg,linked:!!sheet}
 }
 if(d.action==='begin'){
  const ip=req.headers.get('CF-Connecting-IP')||'unknown';
  const classroom=!!d.link
  const network=await hash((env.KDM_PASSWORD||'')+ip)
  await limit(db,(classroom?'class:':'begin:')+network,classroom?classroomLimits.network:45,60000)
  const a=await latest(db),t=token()
 let r=a.rows.find(r=>r.id===d.id),c
 if(d.id==='circle-m3-20'){
   check_(d.circle===2&&!d.practice,'CLOSED')
   c=await roomConfig(db,d.link)
   const {bank}=await getBank(db,c.version)
   check_(bank.length===20,'BANK')
   if(!r)r={id:d.id,k:2,t:'วงกลม ม.3'}
   r={...r,task:{items:pickBank(c,bank).map(q=>({...q,points:c.points??1})),minutes:c.time,guard:true,reveal:!!c.review,shuffle:c.shuffle??true,mix:c.mix??true}}
 }
 check_(r?.task,'CLOSED');windowOK(r.task)
 let gate
 if(r.k===2){
  gate=await roundRow(db,d.link)
  windowOK(gate.cfg)
  if(c)check_(gate.cfg.version&&gate.cfg.run===c.run,'CLOSED')
  else check_(gate.cfg.taskId===r.id&&gate.cfg.stamp===await hash(JSON.stringify(r.task)),'CLOSED')
 }
 const v=begin_(r,d,t,Date.now())
 if(c){
  await classroomSeat(db,c.run,v.room,v.code)
  windowOK(c)
  delete c.extra;v.circle=c;v.run=c.run;v.version='C'+c.version
 }
 else v.version='R'+a.rev
 if(gate){
  const g=gate.cfg
  const level=c?'ม':r.g.startsWith('p')?'ป':'ม'
  const canonical=label=>normRoom(label).replace(/^(?=\d+\/)/,level)
  const normalized=canonical(v.room)
  check_(!g.room||normalized===canonical(g.room),'ROOM')
  if(!c)v.pass=g.pass??50
  v.run=g.run;v.roundHash=await hash(d.link)
  v.seat=await hash(JSON.stringify([g.run,normalized,Number(v.code)]))
  if(!c)await classroomSeat(db,g.run,v.room,v.code)
 }
 const stop=gate?.cfg.closes||r.task.closes
 if(stop)v.end=Math.min(v.end||stop,stop)
 check_(!v.end||v.end>v.start,'CLOSED')
  const key=await hash(t);
  delete v.token;
  if(gate){
   const max=(gate.cfg.maxStarts||1)+Object.values(gate.cfg.extra||{}).filter(x=>x===v.seat).length
   windowOK(gate.cfg)
   const inserted=await run(db,`INSERT INTO attempts(key,payload)
    SELECT ?,? WHERE EXISTS (SELECT 1 FROM circle_links WHERE id=? AND config=?)
    AND (SELECT MAX(rev) FROM revisions)=?
    AND (SELECT count(*) FROM attempts WHERE json_extract(payload,'$.seat')=?)<?`,
    key,JSON.stringify(v),d.link,gate.raw,a.rev,v.seat,max)
   if(!inserted.meta.changes){
    const current=await roundRow(db,d.link);windowOK(current.cfg)
    check_(current.raw===gate.raw&&(await latest(db)).rev===a.rev,'CONFLICT')
    check_(false,'ATTEMPTS')
   }
  }else await run(db,'INSERT INTO attempts(key,payload) VALUES (?,?)',key,JSON.stringify(v));
  return student_({...v,token:t});
 }
 if(d.action==='submit'){
  check_(typeof d.ticket==='string'&&/^[a-f0-9-]{72}$/i.test(d.ticket),'TICKET');
  const key=await hash(d.ticket),row=await first(db,'SELECT payload,done FROM attempts WHERE key=?',key);
  check_(row,'TICKET');const a=JSON.parse(row.payload);
  if(row.done)return studentResult(a);
  const previous=a.saved
  const late=!!(a.end&&Date.now()>a.end+15000)
  if(late||d.savedOnly===true){
   check_(previous&&a.end&&Date.now()>=a.end,'LATE')
   d.answers=previous.answers;d.reason='time';a.fromCheckpoint=true
  }
  if(a.kind===2){
 a.leaveCount=Math.min(9999,Math.max(previous?.leaveCount||0,parseInt(d.leaveCount)||0))
 a.totalAwaySeconds=Math.min(86400,Math.max(previous?.totalAwaySeconds||0,Number(d.totalAwaySeconds)||0))
 if(a.guard&&(a.leaveCount>=(a.circle?.leaves??3)||a.totalAwaySeconds>(a.circle?.sec??15)))d.reason='hidden'
 }
 delete a.saved;delete a.roundHash
 const out=finish_(a,d,a.fromCheckpoint?a.end:Date.now())
 if(a.fromCheckpoint)out.fromCheckpoint=true
 const details=answerDetails(a,d)
 delete a.items;a.used=Math.round((a.done-a.start)/1000)
 const sheet=a.circle?.sheet
 if(a.circle)delete a.circle.sheet
 delete a.link
 
 const receipt=crypto.randomUUID();a.receipt=receipt;out.receipt=receipt
 
  const [changed]=await db.batch([
   query(db,'UPDATE attempts SET payload=?,done=? WHERE key=? AND done=0',JSON.stringify(a),a.done,key),
   query(db,"INSERT INTO answer_rows(attempt,position,detail) SELECT ?,CAST(key AS INTEGER),value FROM json_each(?) WHERE EXISTS(SELECT 1 FROM attempts WHERE key=? AND json_extract(payload, '$.receipt')=?)",key,JSON.stringify(details),key,receipt)
  ])
  if(changed.meta.changes&&sheet&&!a.practice){
 try{
 const res=await fetch(sheet,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...scoreRow_(a),key}),signal:AbortSignal.timeout(12000)})
 out.synced=res.ok&&(await res.text()).trim()==='OK'
 }catch{out.synced=false}
 }
 return studentResult(changed.meta.changes?a:JSON.parse((await first(db,'SELECT payload FROM attempts WHERE key=?',key)).payload));
 }
 await authorize(db,env,d);
 if(['archiveScores','inspectScores','allowRecovery','restoreScores','clearExpired','storageInfo'].includes(d.action))return archive9(db,d,env)
 if(['openExam','examRounds','watchRound','grantRetry','extendExam'].includes(d.action))return teacherRounds(db,d)
 if(d.action==='revokeSessions'){
  // Keep only the authenticated session; require the existing secret again.
  const bucket='revoke:'+await hash(req.headers.get('CF-Connecting-IP')||'unknown');
  await limit(db,bucket,5,300000);
  check_(typeof d.password==='string'&&d.password.length<=128&&eq(await hash(d.password),await hash(env.KDM_PASSWORD)),'LOGIN');
  const owner=await hash(d.token),key=await hash(env.KDM_PASSWORD+'\n'+d.token);
  const now=Date.now()
  const [valid,revoked]=await db.batch([
   query(db,'UPDATE sessions SET expires=? WHERE key=? AND expires>?',now+TTL_MS,key,now),
   query(db,'DELETE FROM sessions WHERE key<>? AND expires>? AND EXISTS(SELECT 1 FROM sessions WHERE key=? AND expires>?)',key,now,key,now),
   query(db,'DELETE FROM delete_plans WHERE owner<>? AND EXISTS(SELECT 1 FROM sessions WHERE key=? AND expires>?)',owner,key,now)
  ]);
  check_(valid.meta.changes===1,'EXPIRED');
  return {revoked:revoked.meta.changes};
 }
 if(d.action==='logout'){
  const owner=await hash(d.token)
  await run(db,'DELETE FROM delete_plans WHERE owner=?',owner)
  return {}
 }
 if(['storage','scorePage','planDelete','confirmDelete','circleBank','circleLink','importBank','rounds','closeRound'].includes(d.action))return teacher5(db,d,env,req)
 if(d.action==='scores')return {scores:(await all(db,'SELECT payload FROM attempts WHERE '+completed+' ORDER BY done DESC')).map(r=>scoreRow_(JSON.parse(r.payload)))};
 if(d.action==='read')return catalog(db,true);
 check_(d.action==='save'||d.action==='restore','INPUT');
 const old=await latest(db);
 check_(old.rev===d.rev,'CONFLICT');
 let rows,change;
 if(d.action==='restore'){
  check_(Number.isInteger(d.version)&&d.version>=1&&d.version<=old.rev,'VERSION');
  const r=await first(db,'SELECT rows FROM revisions WHERE rev=?',d.version);
  check_(r,'VERSION');rows=validate_(JSON.parse(r.rows));change='กู้คืนรุ่น '+d.version;
 }else{
  rows=validate_(d.rows);
  const previous=new Map(old.rows.map(r=>[r.id,r]))
  for(const r of rows)if(r.task){
   const prior=previous.get(r.id)
   if(r.k===2&&(prior?.k!==2||JSON.stringify(r.task.items)!==JSON.stringify(prior?.task?.items)))examChecks(r.task.items)
   if(r.k===1)verify_(r.task.items.every(q=>q.image===undefined&&q.alt===undefined),'IMAGE')
  }
  const ids=new Set(rows.map(r=>r.id));
  check_(old.rows.every(r=>ids.has(r.id)),'MISSING');change='บันทึกคลัง';
 }
 const write=await run(db,'INSERT OR IGNORE INTO revisions SELECT ?,?,?,? WHERE (SELECT MAX(rev) FROM revisions)=?',old.rev+1,new Date().toISOString(),change,JSON.stringify(rows),old.rev);
 check_(write.meta.changes===1,'CONFLICT');return catalog(db,true);
}
function response(v,status=200){
 return new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json;charset=UTF-8','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'}});
}
export default {async fetch(req,env){
 const origin=req.headers.get('Origin');
 if(origin&&origin!==ORIGIN)return response({ok:false,error:'ORIGIN'},403);
 if(req.method==='OPTIONS')return response({ok:true});
 if(new URL(req.url).pathname!=='/api')return response({ok:false,error:'NOT_FOUND'},404);
 if(!env.DB)return response({ok:false,error:'SETUP'},503);
 try{
  if(!['GET','POST'].includes(req.method))return response({ok:false,error:'METHOD'},405);
  let d={action:'catalog'};
  if(req.method==='POST'){
   const reader=req.body?.getReader();check_(reader,'INPUT');
   const chunks=[];let size=0;
   for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1200000){await reader.cancel();check_(false,'INPUT')}chunks.push(value)}
   d=JSON.parse(await new Blob(chunks).text());check_(JSON.stringify(d).length<=MAX+2048,'INPUT');
  }
  // One SQL read on normal requests, table creation only on initial deployment.
  try{await first(env.DB,'SELECT rev FROM revisions LIMIT 1')}catch{await initialize(env.DB)}
  await migrate5(env.DB);return response({ok:true,...await action(env.DB,env,d,req)});
 }catch(e){
  if(e.tag==='WAIT'&&e.retryAfter)return response({ok:false,error:'WAIT',retryAfter:e.retryAfter})
  return response({ok:false,error:e.tag||'SERVER'})
 }
}};
