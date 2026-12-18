'use strict';
// Teacher presentation state never awards stars or submits student answers.
const KruTeaching = (() => {
  function entry(params){
    const mode=params.get('mode');
    if(mode==='quiz'||mode==='student')return mode;
    return mode!=='teacher'&&params.get('task')==='2'?'student':'teacher';
  }
  function content(p,page){
    const [hook,lab,rule]=[p.hook,p.lab,p.rule];
    switch(page){
      case 0:return {title:hook[0],text:hook[1],ask:hook[2]};
      case 1:return {title:lab[0],text:lab[1]};
      case 2:return {title:rule[0],formula:rule[1],text:rule[2]};
      case 3:return {title:'ตัวอย่างที่ 1',text:p.model[0],lines:p.model[1]};
      case 4:return {title:'ตัวอย่างที่ 2',text:p.guide[0],lines:p.guide[1]};
      case 5:return {title:'ตรงไหนที่ต้องคิดอีกที?',text:p.trap[1],lines:p.trap.slice(2)};
      case 6:return {title:'คิดเองก่อนเปิดวิธีทำ',text:p.exit[1],lines:p.exit[2]};
      case 7:return {title:'จำสามข้อนี้ไว้',list:p.recap,ask:p.reflect};
    }
  }
  const $=id=>document.getElementById(id);
  const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const num=n=>String(n).padStart(2,'0');
  const mark=(i,current)=>i===current?' aria-current="step"':'';
  const Q=(title,step)=>'<li><b>'+esc(title)+'</b>'+esc(step)+'</li>';
  function guide(i){
    const b=BOOK[i],p=M2Lessons[b.code];
    const list=[p.hook[3],p.lab[2],p.rule[3],p.model[2],p.guide[2],p.trap[2],p.exit[3],p.reflect];
    $('lessonGuide').dataset.chapter=i;
    $('guideTitle').textContent=b.topic+' · '+p.focus;
    const minutes=M2Phases.reduce((m,phase)=>m+phase[1],0);
    $('lessonGuide').innerHTML='<p class="aim"><b>เป้าหมาย · แผนตัวอย่าง '+minutes+' นาที</b>'+esc(p.goal)+'</p>'+
      '<p class="tips">ใช้ปุ่มลูกศร ← → บนแป้นพิมพ์เพื่อถอยหรือเปิดทีละขั้น กดหมายเลขช่วงเพื่อข้ามไปสอนเฉพาะส่วน</p>'+
      '<ol class="notes">'+M2Phases.map(([name,time],s)=>{
        const c=content(p,s);
        const prompt=[p.hook[1]+' '+p.hook[2],p.lab[1],p.rule[1],p.model[0],p.guide[0],p.trap[0]+' • '+p.trap[1],p.exit[0]+' • '+p.exit[1],p.recap.join(' • ')][s];
        const lines=s===5?c.lines.slice(1):c.lines;
        return '<li><h3>'+num(s+1)+'　'+name+' <small>'+time+' นาที</small></h3><p>'+esc(prompt)+'</p><p>'+esc(list[s])+'</p>'+
          (lines?'<details><summary>แนวคำตอบ</summary><div>'+lines.map(esc).join(' → ')+'</div></details>':'')+'</li>';
      }).join('')+'</ol>';
    $('guide').showModal();$('guide').scrollTop=0;
  }
  function studentURL(i,base){
    const url=new URL(KruM2.practice(BOOK[i].url),base);
    return url.href;
  }
  function create({icon,toast,refresh,openMenu,practice}){
    let i=0,page=0,level=0,v={},figure=null,active=false;
    const plan=()=>M2Lessons[BOOK[i].code];
    const talk=()=>content(plan(),page);
    const steps=()=>talk().lines?.length||0;
    const logURL=()=>{
      try{
        const url=new URL(location.href);
        if(page)url.searchParams.set('slide',page+1);else url.searchParams.delete('slide');
        history.replaceState(history.state,'',url);
      }catch{}
    };
    function give(index){
      if(!window.KruQR)return toast('ไม่สามารถโหลดเครื่องมือ QR ได้');
      const url=studentURL(index,location.href);
      window.KruQR.present([{title:BOOK[index].topic,url,note:'ม.2 · ฝึกเอง 2 ข้อ · ดาวบันทึกในเบราว์เซอร์ของนักเรียน'}]);
    }
    function controls(data){
      if(data.options){
        return '<div class="options">'+data.options.map((option,n)=>
          '<button data-setting="'+data.key+'" data-value="'+n+'" aria-pressed="'+(data.value===n)+'">'+esc(option)+'</button>').join('')+'</div>';
      }
      return '<label class="slideRange">'+esc(data.label)+'<input type="range" data-setting="'+data.key+'" value="'+data.value+'" min="'+data.min+'" max="'+data.max+'" step="1" aria-label="'+esc(data.label)+'"><output>'+data.value+esc(data.unit)+'</output></label>';
    }
    function illustrate(rebuild=false){
      figure=M2Figures.view(i,page,v,level);
      v.animate=false;
      const scene=$('scene'),panel=$('controls');
      scene.innerHTML=figure.html;
      scene.classList.toggle('drag',!!figure.drag);
      $('caption').textContent=figure.note;
      $('labName').textContent=['ภาพชวนคิด','ปรับค่าได้','สังเกตภาพ','ตัวอย่างที่ 1','ตัวอย่างที่ 2','ชวนวิเคราะห์','ลองทำ','ภาพทบทวน'][page];
      panel.hidden=!figure.controls.length;
      if(rebuild){
        panel.innerHTML=figure.controls.map(controls).join('');
      }else{
        for(const c of figure.controls){
          for(const el of panel.querySelectorAll('[data-setting="'+c.key+'"]')){
            if(c.options)el.setAttribute('aria-pressed',String(c.value===Number(el.dataset.value)));
            else{el.value=c.value;el.nextElementSibling.textContent=c.value+c.unit}
          }
        }
      }
      if(page===1)$('liveMath').textContent=figure.note;
    }
    function write(){
      const c=talk(),n=steps();
      $('phaseLabel').innerHTML=icon(['bulb','hand','book','pen','users','eye','flag','check'][page])+' '+M2Phases[page][0];
      $('pageNumber').textContent=num(page+1)+' / '+num(M2Phases.length);
      $('teachText').dataset.page=page+1;
      $('teachText').classList.toggle('worked',!!n);
      let html='<h2 id="talkTitle">'+esc(c.title)+'</h2>';
      if(c.formula)html+='<div class="mainMath">'+esc(c.formula)+'</div>';
      if(c.text)html+='<p class="lead">'+esc(c.text)+'</p>';
      if(page===1)html+='<div class="mainMath" id="liveMath" role="status"></div>';
      if(c.list)html+='<ol class="review">'+c.list.map((s,k)=>Q(k+1,s)).join('')+'</ol>';
      if(c.ask)html+='<div class="ask"><b>'+icon('bulb')+(page?'อธิบายด้วยคำของเรา':'ลองคาดคะเน')+'</b>'+esc(c.ask)+'</div>';
      if(n){
        html+='<ol class="workings" aria-label="วิธีคิด">'+c.lines.slice(0,level).map((s,k)=>Q(k+1,s)).join('')+'</ol>';
        if(!level)html+='<div class="pause">'+icon('timer')+(page===5?'ให้เวลาคุยกับเพื่อน':'ลองอธิบายวิธีคิดก่อน')+'</div>';
      }
      $('talk').innerHTML=html;
      if(n){
        $('talkFoot').innerHTML='<div class="reveals"><span>'+Array.from({length:n},(_,j)=>'<i class="'+(j<level?'shown':'')+'"></i>').join('')+'</span> '+level+' / '+n+' ขั้น</div>'+
          '<button data-hide-work '+(!level?'disabled':'')+'>'+icon('reset')+'ซ่อนวิธีคิด</button>';
      }else if(page===7){
        $('talkFoot').innerHTML='<button class="tool" data-share>'+icon('qr')+'แจกแบบฝึก</button><button class="tool" data-solo>'+icon('user')+'ฝึกเอง</button>';
      }else $('talkFoot').replaceChildren();
      $('prevStep').disabled=page===0&&!level;
      const label=level<n?(page===5&&!level?'เปิดคำใบ้':'เปิดขั้นที่ '+(level+1)):
        ['เริ่มทดลอง','ดูหลักการ','ดูตัวอย่าง','ทำด้วยกัน','ชวนจับผิด','ลองเอง','ดูสรุป','เลือกบทเรียน'][page];
      $('nextStep').innerHTML=label+icon(page===7?'grid':'arrow');
    }
    function show(p,r=0){
      if(p<0||p>=M2Phases.length)return;
      page=p;level=r;v={};
      refresh();
      $('steps').innerHTML=M2Phases.map(([title],k)=>
        '<button data-part="'+k+'" aria-label="ช่วงที่ '+(k+1)+' '+title+'" title="'+title+'"'+mark(k,page)+'><b>'+(k+1)+'</b><span>'+title+'</span></button>').join('');
      write();illustrate(true);logURL();
      if(matchMedia('(max-width: 940px)').matches&&window.scrollY>20){
        $('title').scrollIntoView({block:'start'});
      }
    }
    function reveal(n){
      level=n;v={};write();illustrate(false);
      if(matchMedia('(max-width: 740px)').matches)$('teachText').scrollIntoView({block:'nearest'});
    }
    function forward(){
      if(level<steps())reveal(level+1);
      else if(page===M2Phases.length-1)openMenu();
      else show(page+1);
    }
    function back(){
      if(level)reveal(level-1);
      else if(page)show(page-1);
    }
    function reset(){show(page);toast('เริ่มช่วงนี้ใหม่แล้ว')}
    $('steps').onclick=e=>{
      const b=e.target.closest('[data-part]');
      if(b){show(Number(b.dataset.part));$('steps').querySelector('[aria-current]').focus({preventScroll:true})}
    };
    $('talkFoot').onclick=e=>{
      if(e.target.closest('[data-hide-work]'))reveal(0);
      if(e.target.closest('[data-share]'))give(i);
      if(e.target.closest('[data-solo]'))practice();
    };
    $('controls').addEventListener('input',e=>{
      if(!active||!e.target.matches('input[data-setting]'))return;
      M2Figures.change(v,e.target.dataset.setting,Number(e.target.value));illustrate();
    });
    $('controls').addEventListener('click',e=>{
      const b=e.target.closest('button[data-setting]');
      if(!active||!b)return;
      M2Figures.change(v,b.dataset.setting,Number(b.dataset.value));illustrate();
    });
    // Print all solutions, while the interactive guide keeps its previous disclosure state.
    window.addEventListener('beforeprint',()=>{
      if(!$('guide').open)return;
      $('paperPlan')?.remove();
      const sheet=$('lessonGuide').cloneNode(true);
      sheet.id='paperPlan';
      const he=document.createElement('header');
      const chapter=Number(sheet.dataset.chapter);
      const subject=BOOK[chapter], unit='เทอม '+subject.term+' · บทที่ '+subject.unit;
      he.innerHTML='<div><b>KRU DO MATH　 /　 คณิตศาสตร์ ม.2　 /　 '+unit+'</b><h2>'+esc(subject.topic)+'</h2><p>'+esc(M2Lessons[subject.code].focus)+'</p></div>';
      if(/^https?:$/.test(location.protocol)){
        const url=studentURL(chapter,location.href);
        const links=document.createElement('div');
        links.innerHTML='<a href="'+esc(new URL(KruM2.link(subject.url),location.href).href)+'">เปิดสื่อครู</a><a href="'+esc(url)+'">นักเรียนฝึกเอง</a>';
        he.append(links);
        try{
          const qr=document.createElement('a');
          qr.href=url;qr.innerHTML=window.KruQR.encode(url);
          qr.setAttribute('aria-label','สแกนเพื่อฝึกเอง');
          he.append(qr);
        }catch{ /* Text links remain printable with the optional QR script offline. */ }
      }
      sheet.prepend(he);
      sheet.querySelectorAll('details').forEach(el=>{
        const ans=document.createElement('p');
        ans.textContent='แนวคำตอบ  '+el.querySelector('div').textContent;
        el.replaceWith(ans);
      });
      document.body.append(sheet);
    });
    window.addEventListener('afterprint',()=>$('paperPlan')?.remove());
    $('printPlan').onclick=()=>window.print();
    $('prevStep').onclick=back;$('nextStep').onclick=forward;
    return {
      start(index,p){i=index;active=true;show(Number.isInteger(p)&&p>=0&&p<M2Phases.length?p:0)},
      leave(){active=false;$('controls').hidden=false;$('labName').textContent='พื้นที่ทดลอง'},
      current:()=>page,canDrag:()=>!!figure?.drag,
      drag(point){M2Figures.drag(v,figure.drag,point.x,point.y);illustrate()},
      give,guide,back,forward,reset
    };
  }
  return {create,content,entry,studentURL};
})();
