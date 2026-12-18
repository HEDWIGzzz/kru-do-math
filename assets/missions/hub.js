'use strict';
(()=>{
  const R=window.KruRounds,P=window.KruProgress;
  const $=id=>document.getElementById(id);
  const app=$('app'),params=new URLSearchParams(location.search);
  const teams=params.get('mode')==='teams',active=R.find(params.get('activity'));
  const grades=[...new Set(R.list.map(a=>a.g))];
  const grade=g=>g==='all'?'ทุกชั้น':/^p[1-6]$/.test(g)?'ป.'+g[1]:Number(g)?'ม.'+g:'รวมชั้น';
  // Keep focus order in sync with the two grade rows on every screen.
  const gradeButtons=['all',...grades.filter(g=>/^p[1-6]$/.test(g)),
    ...grades.filter(g=>!Number(g)&&!/^p[1-6]$/.test(g)),...grades.filter(g=>Number(g))];
  const cup=$('trophy').innerHTML;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const star=on=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="star ${on?'on':''}"><path d="M12 2.7l3 6.1 6.8 1-4.9 4.8 1.2 6.7-6.1-3.2-6.1 3.2 1.2-6.7-4.9-4.8 6.8-1Z"/></svg>`;
  const stars=marks=>`<span class="stars" role="img" aria-label="${marks.filter(Boolean).length} จาก 3 ดาว">${marks.map(star).join('')}</span>`;
  const teamNames=['ทีมฟ้า','ทีมส้ม','ทีมเขียว','ทีมม่วง'];
  const initial=grades.map(String).includes(params.get('grade'))?params.get('grade'):'all';
  let filter=active?String(active.g):initial,pending=params.get('left')==='1';
  function syncGrade(g){
    const query=g==='all'?'':'grade='+g;
    $('solo').href='missions.html'+(query?'?'+query:'');
    $('teams').href='missions.html?mode=teams'+(query?'&'+query:'');
    if(/^p[1-6]$/.test(g))document.querySelector('.back-library').href='index.html?'+query;
    else document.querySelector('.back-library').href='index.html'+(/^[1-6]$/.test(g)?'?'+query:'');
  }
  syncGrade(filter);
  const info=()=>P.limited()?'เบราว์เซอร์จำกัดการบันทึก ดาวอาจหายเมื่อเปลี่ยนหน้าหรือปิดแท็บ':'บันทึกดาวในเบราว์เซอร์นี้ ผู้ใช้เครื่องเดียวกันจะเห็นดาวชุดเดียวกัน';
  const back=()=>`missions.html?grade=${filter}${pending?'&left=1':''}`;
  const focus=()=>{const h=app.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true});window.scrollTo(0,0)};
  $(teams?'teams':'solo').setAttribute('aria-current','page');
  if(document.fullscreenEnabled&&teams){
    $('full').hidden=false;
    $('full').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{$('full').textContent='เปิดเต็มจอไม่ได้'}
    };
    document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'ย่อจอ':'เต็มจอ'});
  }
  function dashboard(){
    const items=R.subset(filter).map(a=>({...a,...R.status(a)}));
    const sum=items.reduce((n,a)=>n+a.count,0),complete=items.filter(a=>a.count===3).length;
    const remaining=items.filter(a=>a.count<3);
    const next=remaining.find(a=>a.count)||remaining[0];
    const capacity=items.length*3;
    const cards=pending?remaining:items;
    const href=a=>esc(window.KruM2?.practice?.(a.url, a.next===2) || a.href);
    function otherActivity(a){
      const lesson=window.KruM2?.practice?.(a.url);
      if(lesson){
        const challenge=window.KruM2.practice(a.url,true);
        return a.next===2 ? `<a href="${esc(lesson)}">กลับไปทดลอง</a>` : `<a href="${esc(challenge)}">โจทย์ท้าทาย</a>`;
      }
      if(!a.lab) return `<a href="${esc(a.url)}">เปิดกิจกรรมเดิม</a>`;
      return a.next===2 ? `<a href="${esc(a.url)}">กลับไปทดลอง</a>` : `<a href="missions.html?activity=${a.id}">โจทย์ท้าทาย</a>`;
    }
    app.innerHTML=`<section class="banner">
      <div><span class="eyebrow">KRU DO MATH　 /　 ${grade(filter)}</span>
        <h1>ภารกิจของฉัน</h1>
        <div class="score">${star(true)} <b>${sum}</b> / ${capacity} ดาว</div>
        <progress value="${sum}" max="${capacity}" aria-label="ดาวสะสม"></progress>
        <p>ครบ 3 ดาวแล้ว ${complete} จาก ${items.length} กิจกรรม</p>
      </div>${cup}
      </section>
      <div class="grades" role="group" aria-label="เลือกระดับชั้น">${gradeButtons.map(g=>`<button aria-pressed="${String(g)===filter}" data-grade="${g}">${grade(g)}</button>`).join('')}</div>
      ${next?`<div class="resume"><div><small>${next.count?'เก็บดาวต่อ':'เริ่มที่บทนี้'} · ${grade(next.g)}</small><strong>${esc(next.title)}</strong></div>
        <a class="btn primary" href="${href(next)}">${next.count?'ทำต่อ':'เริ่มเลย'} →</a></div>`:'<h2>เก็บดาวครบทุกกิจกรรมในกลุ่มนี้แล้ว</h2>'}
      <div class="line"><h2>ภารกิจรายบท <small>${cards.length}</small></h2>
        <label><input id="remaining" type="checkbox" ${pending?'checked':''}> ยังไม่ครบ 3 ดาว</label></div>
      <p class="guide">รับดาวจากการทดลองหรืออุ่นเครื่อง ตอบโจทย์หลัก และทำโจทย์ท้าทายถูก ข้อละ 1 ดาว ลองใหม่ได้</p>
      <p class="device">${info()}</p>
      <div class="cards">${cards.map(a=>`<article data-id="${a.id}">
        <div class="line"><span class="grade">${grade(a.g)}</span>${stars(a.marks)}</div>
        <h3>${esc(a.title)}</h3><small>${esc(a.topic)}</small>
        <div class="steps">${[a.lab||window.KruM2?.practice?.(a.url)?'ทดลอง':'อุ่นเครื่อง','ตอบถูก','ท้าทาย'].map((t,i)=>`<span class="${a.marks[i]?'ok':''}">${a.marks[i]?'✓':'○'} ${t}</span>`).join('')}</div>
        <div class="links"><a href="${href(a)}">${a.count===3?'ทบทวน':a.next===2?'พิชิตดาวท้าทาย':a.count?'ทำต่อ':'เริ่มภารกิจ'} →</a>
        ${otherActivity(a)}</div>
      </article>`).join('')}</div>`;
    function refilter(){
      syncGrade(filter);
      history.replaceState(null,'',back());
      dashboard();
    }
    app.querySelectorAll('[data-grade]').forEach(el=>el.onclick=()=>{
      filter=el.dataset.grade;refilter();
      app.querySelector('[data-grade="'+filter+'"]').focus({preventScroll:true});
    });
    $('remaining').onchange=e=>{pending=e.target.checked;refilter();$('remaining').focus({preventScroll:true})};
  }
  function promptText(q){
    return `${q.caption?`<div class="formula">${esc(q.caption)}</div>`:''}<h2>${esc(q.q)}</h2>`;
  }
  function practice(a,n){
    const q=a.tasks[n],options=R.choice(q);
    const label=['อุ่นเครื่อง','โจทย์หลัก','โจทย์ท้าทาย'][n];
    let locked=false;
    app.innerHTML=`<section class="panel practice">
      <div class="line"><a href="${back()}">‹ ภารกิจของฉัน</a><span id="earned">${stars(P.marks(a.code))}</span></div>
      <p class="kicker">${grade(a.g)} · ${esc(a.title)}</p><h1>${label}</h1>${promptText(q)}
      <div class="answers">${options.map((t,i)=>`<button data-answer="${i}"><b>${i+1}</b>${esc(t)}</button>`).join('')}</div>
      <div id="reason" role="status"></div><div class="links" id="next"></div>
      <p class="device">${info()}</p>
    </section>`;
    const buttons=[...app.querySelectorAll('[data-answer]')];
    buttons.forEach((b,i)=>b.onclick=()=>{
      if(locked)return;
      if(options[i]!==q.answer){
        b.disabled=true;b.classList.add('miss');
        $('reason').textContent='ยังไม่ตรง ลองตัดตัวเลือกนี้ออกแล้วคิดอีกครั้ง';
        return;
      }
      locked=true;
      const fresh=P.award(a.code,n);
      b.classList.add('hit');buttons.forEach(x=>x.disabled=true);
      const status=R.status(a);
      $('earned').innerHTML=stars(status.marks);
      $('reason').className='success';
      $('reason').textContent=(fresh?'ได้เพิ่ม 1 ดาว · ':'ถูกต้อง · ')+q.why;
      app.querySelector('.device').textContent=info();
      if(status.next!==-1&&!a.lab){
        $('next').innerHTML='<button class="primary" id="continue">ข้อต่อไป →</button>';
        $('continue').onclick=()=>{practice(a,status.next);focus()};
      }else{
        $('next').innerHTML=`<a class="btn primary" href="${back()}">${status.count===3?'ครบ 3 ดาว · ดูภารกิจ':'ดูดาวสะสม'} →</a>
          <a href="${esc(a.url)}">${a.lab&&status.count<3?'กลับไปเก็บดาวที่เหลือ':'เปิดกิจกรรมเดิม'}</a>`;
      }
      $('next').scrollIntoView({block:'nearest'});
    });
  }
  let game=null,settings=null,destination=null;
  function setup(){
    game=null;
    app.innerHTML=`<section class="banner intro"><div><span class="eyebrow">KRU DO MATH　 /　 เกมหน้าห้อง</span>
      <h1>ศึกชิงดาว</h1><p>คิดพร้อมกันทุกทีม จบเกมดูคะแนนบนจอเดียว</p></div>${cup}</section>
      <form class="panel setup" id="setup">
        <h2>ตั้งค่าเกม</h2>
        <div class="fields">
        <label>ระดับชั้น<select id="grade">${['all',...grades].map(g=>`<option value="${g}">${grade(g)}</option>`).join('')}</select></label>
        <label>บทเรียน<select id="topic"></select></label>
        <label>จำนวนทีม<select id="size">${[2,3,4].map(n=>`<option value="${n}">${n} ทีม</option>`).join('')}</select></label>
        <label>จำนวนคำถาม<select id="amount"></select></label>
        </div>
        <p class="rules">ให้ทุกทีมชูหมายเลข 1–3 พร้อมกัน ครูกดบันทึกคำตอบของแต่ละทีมแล้วเปิดเฉลย ทีมที่ตอบถูกได้ 1 คะแนนต่อข้อ</p>
        <div class="line"><small>คะแนนอยู่เฉพาะเกมนี้ แยกจากดาวส่วนตัวและคะแนนใบงาน</small>
        <button class="primary" type="submit">เริ่มเกม →</button></div>
      </form>`;
    const pool=()=>$('topic').value==='all'?R.subset($('grade').value):[R.find($('topic').value)];
    function amounts(preferred){
      const count=pool().reduce((n,a)=>n+a.tasks.filter(Boolean).length,0);
      const sizes=[...new Set([2,3,5,10,Math.min(15,count)])].filter(n=>n<=count);
      $('amount').innerHTML=sizes.map(n=>`<option value="${n}">${n} ข้อ</option>`).join('');
      $('amount').value=sizes.includes(+preferred)?preferred:Math.min(5,count);
      if(!$('amount').value)$('amount').value=sizes.at(-1);
    }
    function topics(id){
      $('topic').innerHTML='<option value="all">สุ่มทุกบทในกลุ่ม</option>'+R.subset($('grade').value).map(a=>`<option value="${a.id}">${grade(a.g)} · ${esc(a.title)}</option>`).join('');
      if(id)$('topic').value=id;
      amounts(settings?.amount);
    }
    $('size').value=settings?.size||2;
    $('grade').value=settings?.grade||filter;
    topics(settings?.topic||active?.id);
    $('grade').onchange=()=>{syncGrade($('grade').value);topics()};
    $('topic').onchange=()=>amounts();
    $('setup').onsubmit=e=>{
      e.preventDefault();
      settings=Object.fromEntries(['size','amount','topic','grade'].map(k=>[k,$(k).value]));
      game=R.match(pool(),+settings.amount,+settings.size);
      play();
    };
  }
  function play(){
    const {card,phase,step,length,picks,totals,winners}=game.current();
    const {a,q,options}=card,review=phase==='review',done=phase==='done';
    const scores=totals.map((score,i)=>`<div class="team t${i}"><strong>${teamNames[i]}</strong><b>${score}</b>
      ${done?`<span>${winners.includes(i)?'★ อันดับ 1':'คะแนน'}</span>`:review?
       `<span>ตอบ ${picks[i]+1} · ${options[picks[i]]===q.answer?'✓ +1':'ไม่ได้แต้ม'}</span>`:
       `<div role="group" aria-label="${teamNames[i]}">${[0,1,2].map(k=>`<button aria-pressed="false" data-team="${i}" data-option="${k}">${k+1}</button>`).join('')}</div>`}
    </div>`).join('');
    const result=winners.length===totals.length?'เสมอกันทุกทีม':winners.map(i=>teamNames[i]).join(' และ ')+(winners.length>1?' ชนะร่วมกัน':' ชนะ');
    app.innerHTML=done?`<section class="banner"><div><span class="eyebrow">จบเกม · ${length} ข้อ</span><h1>${result}</h1><p>คะแนนสูงสุด ${Math.max(...totals)} จาก ${length} คะแนน</p></div>${cup}</section>
      <div class="scores">${scores}</div><div class="links"><button id="setupAgain">เปลี่ยนการตั้งค่า</button>
      <button class="primary" id="rematch">เล่นอีกครั้ง</button></div>`:
      `<section class="game">
        <div class="line"><h1>ข้อ ${step+1} / ${length}　<small>${grade(a.g)} · ${esc(a.title)}</small></h1>
        <button id="quit">จบเกม</button></div>
        <section class="panel gamecard">${promptText(q)}
          <div class="answers">${options.map((t,i)=>`<div class="option ${review&&t===q.answer?'hit':''}"><b>${i+1}</b>${esc(t)}${review&&t===q.answer?' ✓':''}</div>`).join('')}</div>
          ${review?`<p class="success">${esc(q.why)}</p>`:''}
        </section>
        <div class="scores">${scores}</div>
        <div class="line"><p id="state" role="status">${review?'เพิ่มคะแนนให้ทีมที่ตอบถูกแล้ว':'เลือกคำตอบให้ครบทุกทีม'}</p>
        <button id="action" class="primary" ${review?'':'disabled'}>${review?(step+1===length?'สรุปผล':'ข้อถัดไป →'):'เปิดเฉลย'}</button></div>
      </section>`;
    focus();
    if(done){
      $('setupAgain').onclick=setup;
      $('rematch').onclick=()=>{setup();$('setup').requestSubmit()};
      return;
    }
    $('quit').onclick=()=>askLeave(null);
    app.querySelectorAll('[data-team]').forEach(b=>b.onclick=()=>{
      const {team,option}=b.dataset;
      game.pick(+team,+option);
      app.querySelectorAll('[data-team="'+team+'"]').forEach(other=>other.setAttribute('aria-pressed',other===b));
      const s=game.current();
      $('action').disabled=!s.ready;
      $('state').textContent=`เลือกแล้ว ${s.picks.filter(Number.isInteger).length} / ${totals.length} ทีม`;
    });
    $('action').onclick=()=>{
      if((review?game.advance():game.reveal()))play();
    };
  }
  function askLeave(url){
    destination=url;
    $('leave').returnValue='';
    $('leave').showModal();
  }
  $('leave').onclose=()=>{
    if($('leave').returnValue!=='leave')return;
    if(destination)location.assign(destination);
    else{setup();focus()}
  };
  document.querySelector('header').addEventListener('click',e=>{
    const link=e.target.closest('a');
    if(link&&game&&game.current().phase!=='done'){
      e.preventDefault();askLeave(link.href);
    }
  });
  if(teams)setup();
  else if(active)practice(active,active.lab?2:Math.max(0,R.status(active).next));
  else{
    dashboard();
    window.addEventListener('pageshow',e=>{if(e.persisted)dashboard()});
    window.addEventListener('storage',e=>{if(P.changed(e.key))dashboard()});
  }
})();
