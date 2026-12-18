'use strict';
(()=>{
 const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
 const paths={
  notes:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h5M9 8h1',
  qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM15 14v3h3v4M14 21h1M20 14h1v3M21 21h.1M6.5 6.5h.1M17.5 6.5h.1M6.5 17.5h.1',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  down:'m6 9 6 6 6-6',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
  user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  users:'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2M17 4a4 4 0 0 1 0 7m2 4a5 5 0 0 1 3 5',
  screen:'M3 3h18v13H3zM12 16v5m-4 0h8M7 11l3-3 3 3 4-4',
  star:'m12 2 3.2 6.37 7 1.05-5.11 5 1.23 7.04-6.32-3.31-6.32 3.31 1.23-7.04-5.11-5 7-1.05Z',
  moon:'M21 13A9 9 0 1 1 11 3a7.5 7.5 0 0 0 10 10Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  full:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',small:'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
  timer:'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 14l3-4M10 2h4m4 6 2-2',
  pen:'M3 21l1-5L17 3a2.8 2.8 0 0 1 4 4L8 20zM14 6l4 4',
  undo:'M3 12l6-6M3 12l6 6M3 12h11a7 7 0 0 1 7 7',
  erase:'m3 14 11-11 7 7-11 11H8zM8 9l7 7M8 21h13',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5Q16 3 12 6v15',
  launch:'M5 19 19 5M7 5h12v12',reset:'M3 4v6h6M4 10a8.5 8.5 0 1 1 1 8',
  flag:'M5 22V4q3-3 8-1.2T21 3v11q-3 2.5-8 .5T5 15',
  bulb:'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 22h4',
  close:'m5 5 14 14M5 19 19 5',arrow:'M4 12h16m-6-6 6 6-6 6',check:'m4 12 5 5L20 6',
  hand:'M8 12V5a2 2 0 1 1 4 0v5a1.7 1.7 0 0 1 3.4 0v1a1.7 1.7 0 0 1 3.4 0v1a1.5 1.5 0 0 1 3 .5V16a6 6 0 0 1-6 6h-3.5a6 6 0 0 1-4.5-2l-5-6a2 2 0 0 1 3-2.5L8 14z',
  compare:'M4 6h15l-3-3m3 3-3 3m4 9H5l3 3m-3-3 3-3',
  route:'M4 16V5h11m1 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0zm-14 2a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM18 8v5m-2-8a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z',
  diagonal:'M4 20 20 4M9 4h11v11',triangle:'M3 20h18L3 4zM3 15h5v5',angle:'M3 20h18M3 20 16 3M12 20q0-4-3-6',
  math:'M4 8h16M4 16h16',plus:'M4 12h16M12 4v16',circle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  cut:'M12 3a9 9 0 1 1-9 9h9ZM8 2v6H2q2-5 6-6Z',divide:'M4 12h16M11 6a1 1 0 1 1 2 0 1 1 0 1 1-2 0M11 18a1 1 0 1 1 2 0 1 1 0 1 1-2 0',
  sheet:'M4 3h16v18H4zM8 9h8m-8 5h6',box:'m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10',
  point:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  flip:'M12 2v20M3 18h6V5zM21 18h-6V5z',one:'m8 8 4-4v16m-4 0h8',two:'M6 9a6 6 0 1 1 10 4L6 21h12',
  shuffle:'M3 5q6 0 9 7t9 7m-4-4 4 4-4 3M3 19q4 0 6-4m6-7q2-3 6-3m-4-3 4 3-4 4',
  sort:'M5 6h7m-7 6h11M5 18h15',stack:'m12 2 10 6-10 6L2 8zM2 13l10 6 10-6M2 17l10 6 10-6',
  trophy:'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3q0 7 4 7m10-7h4q0 7-4 7m-5 3v6m-4 0h8',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
 };
 const icon=k=>`<svg class="i ${k}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
 all('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i));
 const pressed=(e,v)=>e.setAttribute('aria-pressed',String(!!v));
 const params=new URLSearchParams(location.search);
 const initialMode=KruTeaching.entry(params);
 let teacher=initialMode!=='student',projecting=initialMode==='quiz';
 const lecturing=()=>teacher&&!projecting;
 let idx=0,bonus=false,mode=0,selection=null,help=false,miss=false,solved=false,show=false,moved=null;
 let answers=[],ticker=0,seconds=30,notice=0,pen=false,dragId=null,color='#ea3465',strokes=[],inkPointer=null;
 const lesson=()=>BOOK[idx],task=()=>lesson().tasks[+bonus],marks=()=>KruProgress.marks(lesson().code);
 const total=()=>BOOK.reduce((n,s)=>n+KruProgress.marks(s.code).filter(Boolean).length,0);
 const dialogOpen=()=>document.querySelector('dialog[open]');
 const toast=t=>{
   clearTimeout(notice);$('toast').textContent=t;$('toast').hidden=false;
   notice=setTimeout(()=>$('toast').hidden=true,2150);
 };
 function displayStars(){
   const count=marks().filter(Boolean).length;
   $('earned').innerHTML=marks().map(on=>`<span class="${on?'filled':''}">${icon('star')}</span>`).join('');
   $('earned').setAttribute('aria-label',`ดาวประจำบท ${count} จาก 3 ดวง ดูวิธีสะสมดาว`);
   $('balance').textContent=total()+' / '+(BOOK.length*3);
   $('total').setAttribute('aria-label',`ดาวสะสม ม.2 จำนวน ${total()} จาก ${BOOK.length*3} ดวง`);
   $('track').innerHTML=BOOK.map((s,i)=>`<button data-jump="${i}" class="${KruProgress.marks(s.code).every(Boolean)?'passed':''}" title="${s.topic}" aria-label="${s.topic}" aria-current="${idx===i}"><span></span></button>`).join('');
 }
 function earn(n){
   if(teacher)return;
   if(KruProgress.award(lesson().code,n)){
     displayStars();
     toast(marks().every(Boolean)?'ครบ 3 ดาวแล้ว เก่งมาก!':n===0?'ได้ 1 ดาวจากการทดลอง':'ตอบถูก รับอีก 1 ดาว');
   }
 }
 function draw(animate=false,keepControls=false){
   const data=Lab.view(idx,bonus,mode,teacher?show:solved,moved,animate);
   $('scene').innerHTML=data.html;
   if(animate&&!data.drag&&idx!==0&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
     $('scene').firstElementChild.animate?.([{opacity:.7,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:175});
   $('scene').classList.toggle('drag',data.drag);
   if(!keepControls)$('controls').innerHTML=data.buttons.map((text,j)=>`<button data-view="${j}" aria-pressed="${mode===j}">${icon(data.names[j])}${text}</button>`).join('');
   else all('#controls button').forEach((btn,j)=>pressed(btn,!moved&&j===mode));
   $('caption').textContent=data.caption;
 }
 function paint(){
   const q=task();
   const reveal=teacher?show:solved;
   document.querySelector('.task').classList.toggle('explained',reveal);
   $('stage').textContent=bonus?'โจทย์ท้าทาย':'โจทย์หลัก';
   $('question').textContent=q.q;
   if(!idx&&!bonus&&q.q.includes('A ไป B')){
     const [before,after]=q.q.split('A ไป B');
     const highlight=document.createElement('b');
     highlight.textContent='A ไป B';
     $('question').replaceChildren(before,highlight,after);
   }
   $('choices').innerHTML=answers.map((a,j)=>{
      const chosen=selection===j,good=reveal&&a===q.answer,bad=chosen&&miss;
      const tail=good?icon('check'):bad?icon('close'):chosen?icon('check'):'';
      return `<button class="choice ${good?'correct':bad?'retry':''}" aria-pressed="${chosen}" data-choice="${j}" ${reveal?'disabled':''}>
        <span class="letter">${'กขค'[j]}</span><span>${a}</span><span class="tail">${tail}</span></button>`;
   }).join('');
   const f=$('feedback');
   f.hidden=!(help||miss||reveal);f.className=reveal?'ok':miss?'retry':'';
   if(reveal)f.innerHTML=`<b>${teacher?'คำตอบคือ '+q.answer:'ถูกต้อง! '+q.answer}</b>${q.why}`;
   else if(miss||help)f.innerHTML=`<b>${miss?'ลองอีกครั้ง':'คำใบ้'}</b>${miss?q.explain[answers[selection]===q.bad?0:1]:q.hint}`;
   else f.textContent='';
   $('hint').hidden=reveal;
   $('hint').querySelector('span').textContent=help?'ซ่อนคำใบ้':'ขอคำใบ้';
   $('verify').innerHTML=teacher?icon('eye')+(show?'ซ่อนเฉลย':'เปิดเฉลย'):
     solved?(bonus?(idx===BOOK.length-1?'ดูดาวทุกบท':'ไปบทถัดไป'):'ลองโจทย์ท้าทาย')+icon('arrow'):
     (miss?'เลือกคำตอบใหม่':'ตรวจคำตอบ')+icon('arrow');
   $('switchTask').innerHTML=bonus?icon('left')+'โจทย์หลัก':icon('trophy')+'โจทย์ท้าทาย';
   if(solved&&!teacher)$('switchTask').innerHTML=icon('reset')+'ลองอีกครั้ง';
   $('switchTask').title=teacher?'สลับโจทย์':'';
 }
 function choose(j){
   if(solved||show)return;
   const was=document.activeElement?.matches('[data-choice]');
   selection=j;miss=false;
   paint();
   if(was)$('choices').children[j].focus({preventScroll:true});
 }
 const inView=e=>{
   const rect=e.getBoundingClientRect();
   if(rect.bottom>innerHeight-14||rect.top<8)e.scrollIntoView({block:'nearest',behavior:'instant'});
 };
 function check(){
   if(teacher){
     show=!show;selection=null;help=false;paint();draw(false,true);
     if(show)inView($('feedback'));return;
   }
   if(solved){
     if(!bonus)return begin(idx,true);
     if(idx===BOOK.length-1)return openMenu(2);
     return begin(idx+1,false);
   }
   if(selection===null||miss){
     if(miss){miss=false;selection=null;help=false;paint()}
     else toast('เลือกคำตอบหนึ่งข้อก่อนนะ');
     $('choices').firstElementChild.focus();
     return;
   }
   if(answers[selection]!==task().answer){
     miss=true;help=false;paint();inView($('feedback'));return;
   }
   solved=true;help=false;earn(bonus?2:1);draw(false,true);paint();inView($('verify'));
 }
 function timerUI(){
   $('timer').classList.toggle('running',!!ticker);
   $('timer').classList.toggle('done',seconds===0);
   $('timer').querySelector('span').textContent='00:'+String(seconds).padStart(2,'0');
   $('timer').title=ticker?'หยุดเวลา':seconds===0?'เริ่ม 30 วินาทีใหม่':'เริ่มจับเวลา';
   $('timer').setAttribute('aria-label',$('timer').title+' เหลือ '+seconds+' วินาที');
 }
 function stopTimer(reset=false){
    clearInterval(ticker);ticker=0;
    if(reset)seconds=30;
    timerUI();
 }
 $('timer').onclick=()=>{
   if(ticker)return stopTimer();
   if(!seconds)seconds=30;
   const due=Date.now()+seconds*1000;
   ticker=setInterval(()=>{
     seconds=Math.max(0,Math.ceil((due-Date.now())/1000));
     if(!seconds){stopTimer();toast('หมดเวลาแล้ว ลองอธิบายวิธีคิดกัน')}
     timerUI();
   },200);timerUI();
 };
 function penMode(on){
   pen=on;pressed($('pen'),pen);$('penbar').hidden=!on;
   $('ink').classList.toggle('active',on);
   $('ink').style.pointerEvents=on?'auto':'none';
   if(!on)inkPointer=null;
 }
 function renderInk(){
    $('ink').innerHTML=strokes.map(stroke=>`<path d="${stroke.points}" stroke="${stroke.color}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`).join('');
    $('undo').disabled=$('clear').disabled=!strokes.length;
    $('ink').toggleAttribute('hidden',!teacher);
 }
 const xy=(svg,e)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 const position=e=>{const p=xy($('ink'),e);return Math.round(p.x)+' '+Math.round(p.y)};
 $('ink').onpointerdown=e=>{
    if(!pen||!e.isPrimary||e.button!==0)return;
    inkPointer=e.pointerId;$('ink').setPointerCapture(e.pointerId);
    const p=position(e);
    strokes.push({points:'M'+p+' L'+p,color});renderInk();
 };
 $('ink').onpointermove=e=>{
    if(!pen||inkPointer!==e.pointerId)return;
    strokes.at(-1).points+=' L'+position(e);renderInk();
 };
 $('ink').onlostpointercapture=()=>inkPointer=null;
 function clearInk(){strokes=[];inkPointer=null;renderInk()}
 $('pen').onclick=()=>penMode(!pen);
 $('clear').onclick=clearInk;
 $('undo').onclick=()=>{inkPointer=null;strokes.pop();renderInk()};
 for(const btn of all('[data-color]')){
   btn.style.background=btn.dataset.color;pressed(btn,btn.dataset.color===color);
   btn.onclick=()=>{color=btn.dataset.color;all('[data-color]').forEach(b=>pressed(b,b===btn))};
 }
 const move=e=>{
    if(dragId!==e.pointerId)return;
    if(lecturing())return board.drag(xy($('scene').firstElementChild,e));
    if(idx!==9)return;
    const p=xy($('scene').firstElementChild,e);
    let x=Math.round(Math.max(121,Math.min(p.x,599)));
    if(Math.abs(x-360)<10)x=360;
    const y=Math.round(Math.max(82,Math.min(p.y,271)));
    moved=[x,y];earn(0);draw(false,true);
 };
 $('scene').onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||pen)return;
   if(lecturing()?!board.canDrag():idx!==9)return;
   dragId=e.pointerId;$('scene').setPointerCapture(dragId);move(e);
 };
 $('scene').onpointermove=move;
 $('scene').onlostpointercapture=()=>dragId=null;
 function selectView(v){
   const different=v!==mode||moved!==null;
   mode=v;moved=null;
   if(different)earn(0);
   draw(true,true);
 }
 $('controls').onclick=e=>{if(lecturing())return;const b=e.target.closest('[data-view]');if(b)selectView(+b.dataset.view)};
 $('choices').onclick=e=>{const b=e.target.closest('[data-choice]');if(b)choose(+b.dataset.choice)};
 $('reset').onclick=()=>{if(lecturing())return board.reset();mode=idx===9&&bonus?1:0;moved=null;clearInk();draw(false,true);toast('คืนค่าภาพเริ่มต้นแล้ว')};
 $('hint').onclick=()=>{help=!help;miss=false;paint();if(help)inView($('feedback'))};
 $('verify').onclick=check;
 $('switchTask').onclick=()=>begin(idx,solved&&!teacher?bonus:!bonus);
 const board=KruTeaching.create({
   icon,toast,refresh:()=>{stopTimer(true);penMode(false);clearInk();dragId=null},
   openMenu:()=>openMenu(lesson().term),
   practice:()=>switchTo('student')
 });
 let resume=null;
 function begin(i,next=false,initial=false){
    if(!Number.isInteger(i)||i<0||i>=BOOK.length)i=0;
    idx=i;bonus=next;mode=0;moved=null;dragId=null;selection=null;miss=solved=show=help=false;
    if(idx===9&&bonus)mode=1;
    clearTimeout(notice);$('toast').hidden=true;
    stopTimer(true);penMode(false);clearInk();
    if(dialogOpen())dialogOpen().close();
    const s=lesson(),q=task();
    answers=Math.random()<.5?[q.bad,q.worse]:[q.worse,q.bad];
    answers.splice(Math.floor(Math.random()*3),0,q.answer);
    $('title').textContent=lecturing()?s.topic:q.title;
    document.body.classList.toggle('classroom',lecturing());
    $('term').textContent='เทอม '+s.term;
    $('unit').textContent='บทที่ '+s.unit;
    $('subject').textContent=s.topic;
    $('previous').disabled=idx===0;
    $('next').disabled=idx===BOOK.length-1;
    const back=location.hash.startsWith('#library?')?location.hash:'#library?grade=2&term='+s.term;
    $('deep').href=s.url+'?lesson=full'+back;
    $('team').href='missions.html?mode=teams&activity='+s.id;
    document.title=(lecturing()?s.topic:q.title)+' · คณิตศาสตร์ ม.2 | KRU DO MATH';
    document.body.classList.toggle('teaching',teacher);
    document.querySelector('.teacherTools').hidden=!teacher;
    $('earned').hidden=teacher;
    $('total').hidden=teacher;
    pressed($('class'),lecturing());pressed($('solo'),!teacher);
    $('manual').hidden=$('give').hidden=!teacher;
    $('quizBoard').hidden=!teacher;
    $('quizBoard').innerHTML=projecting?icon('left')+'<span>กลับหน้าสอน</span>':icon('flag')+'<span>ฉายโจทย์</span>';
    $('quizBoard').title=projecting?'กลับหน้าสอน':'ฉายโจทย์แบบเลือกตอบ';
    $('quizBoard').setAttribute('aria-label',$('quizBoard').title);
    document.querySelector('.foot').hidden=lecturing();
    document.querySelector('.task').hidden=lecturing();
    $('teachText').hidden=$('lessonControls').hidden=!lecturing();
    if(!teacher)KruProgress.opened(s.url);
    displayStars();
    if(lecturing()){
      const slide=initial?Number(params.get('slide')||(next?5:1))-1:resume?.idx===idx?resume.slide:0;
      resume=null;
      board.start(idx,slide);
    }else{
      board.leave();draw();paint();
    }
    try{
      const url=new URL(location.href);
      // The fragment carries only the library filters, even after switching tasks.
      if(url.hash.startsWith('#m2-'))url.hash='';
      url.searchParams.set('chapter',i+1);
      if(!lecturing())url.searchParams.delete('slide');
      if(!lecturing()&&bonus)url.searchParams.set('task','2');else url.searchParams.delete('task');
      if(lecturing())url.searchParams.delete('mode');
      else url.searchParams.set('mode',teacher?'quiz':'student');
      history.replaceState(null,'',url);
    }catch{}
    if(!initial){scrollTo(0,0);$('title').focus({preventScroll:true})}
 }
 function switchTo(target){
    const teaching=lecturing();
    if(teaching)resume={idx,slide:board.current()};
    const second=teaching?target==='quiz'&&board.current()===4:bonus;
    teacher=target!=='student';projecting=target==='quiz';
    begin(idx,second);
 }
 $('class').onclick=()=>{if(!lecturing())switchTo('teacher')};
 $('solo').onclick=()=>{if(teacher)switchTo('student')};
 $('quizBoard').onclick=()=>switchTo(projecting?'teacher':'quiz');
 $('manual').onclick=()=>board.guide(idx);
 $('give').onclick=()=>board.give(idx);
 $('next').onclick=()=>begin(idx+1);
 $('previous').onclick=()=>begin(idx-1);
 $('track').onclick=e=>{const btn=e.target.closest('[data-jump]');if(btn)begin(+btn.dataset.jump)};
 function menu(term){
   all('[data-term]').forEach(b=>pressed(b,+b.dataset.term===term));
   $('libraryGrid').innerHTML=BOOK.map((s,j)=>s.term!==term?'':`<button data-jump="${j}" aria-current="${idx===j}">
    <img alt="" src="${s.cover}"><span><small>บทที่ ${s.unit} · ${icon('star')} ${KruProgress.marks(s.code).filter(Boolean).length}/3</small>${s.topic}</span></button>`).join('');
 }
 function openMenu(term){
   if(dialogOpen())dialogOpen().close();
   menu(term);$('picker').showModal();
 }
 $('libraryGrid').onclick=e=>{const b=e.target.closest('[data-jump]');if(b)begin(+b.dataset.jump)};
 all('[data-term]').forEach(b=>b.onclick=()=>menu(+b.dataset.term));
 $('chapters').onclick=$('total').onclick=$('allStars').onclick=()=>openMenu(lesson().term);
 $('earned').onclick=()=>{
   $('checks').innerHTML=['ลองเปลี่ยนภาพหรือปรับค่าด้วยตัวเอง','ตอบโจทย์หลักถูกต้อง','ตอบโจทย์ท้าทายถูกต้อง'].map((name,j)=>`<div class="${marks()[j]?'filled':''}">${icon('star')}${name}</div>`).join('');
   $('storage').textContent='ฝึกเองได้บทละ 3 ดาว การฉายหน้าห้องไม่เพิ่มดาว '+(KruProgress.limited()?'เบราว์เซอร์นี้อาจเก็บดาวได้เฉพาะครั้งนี้':'ดาวสะสมเก็บไว้ในเบราว์เซอร์ของอุปกรณ์นี้');
   $('awards').showModal();
 };
 all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 all('dialog').forEach(d=>d.onclick=e=>{
   const r=d.getBoundingClientRect();
   if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
 });
 function fullLabel(){
   const on=!!document.fullscreenElement||document.body.classList.contains('focus');
   $('full').title=on?'ย่อจอ':'เต็มจอ';$('full').setAttribute('aria-label',$('full').title);
   $('full').innerHTML=icon(on?'small':'full');
 }
 document.addEventListener('fullscreenchange',fullLabel);
 $('full').onclick=async()=>{
    try{
      if(document.body.classList.contains('focus'))document.body.classList.remove('focus');
      else if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
      else document.body.classList.add('focus');
    }catch{document.body.classList.toggle('focus')}
    if(document.body.classList.contains('focus'))toast('อุปกรณ์นี้เปิดได้เฉพาะแบบขยายพื้นที่');
    fullLabel();
 };
 document.addEventListener('keydown',e=>{
   if(dialogOpen()||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
   if(e.key==='Escape'){penMode(false);document.body.classList.remove('focus');fullLabel()}
   if(e.target.closest('input,textarea,select'))return;
   if(lecturing()){
     if(e.key==='ArrowRight'||e.key==='PageDown'||e.code==='Space'&&!e.target.closest('button,a')){
       e.preventDefault();board.forward();
     }else if(e.key==='ArrowLeft'||e.key==='PageUp'){
       e.preventDefault();board.back();
     }
     return;
   }
   if(['1','2','3'].includes(e.key))choose(+e.key-1);
   if(e.key==='Enter'&&!e.target.closest('button,a'))check();
 });
 addEventListener('pageshow',displayStars);
 addEventListener('storage',e=>{if(KruProgress.changed(e.key))displayStars()});
 const hash=location.hash.match(/^#m2-(\d+)(-challenge)?(-teach)?$/);
 if(hash){teacher=!!hash[3];projecting=false}
 begin(hash?Number(hash[1])-1:Number(params.get('chapter')||1)-1,hash?!!hash[2]:params.get('task')==='2',true);
})();
