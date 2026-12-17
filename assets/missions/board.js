'use strict';
(() => {
  const api=window.KruBoard;
  const page=location.pathname.split('/').pop();
  if (!api?.lessons[page] || !api.figure || !window.HTMLDialogElement?.prototype.showModal) return;
  const studio=page==='3d-function.html';
  if(studio){
    for(const [view,lesson] of Object.entries(api.studio))mount(lesson,view);
  }else mount(api.lessons[page]);

  function mount(lesson,view){
    const {id,g,title,topic,q,caption,answer,bad,worse,hint,why,second,key2}=lesson;
    const params=new URLSearchParams(location.search);
    const surface=id===3;
    const trials=api.experiments;
    const extra=trials?.extra[id]||[];
    if(!api.controls[id])return;
    const spec=api.controls[id], buttons=Array.isArray(spec);
    const host=document.createElement('kru-mission');
    host.dataset.activity=id;
    const root=host.attachShadow({mode:'open'});
    const get=selector=>root.querySelector(selector);
    const all=selector=>[...root.querySelectorAll(selector)];
    const icon=d=>`<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const redo=icon('M3 4v6h6M4 9a9 9 0 1 1 1 9');
    const full=icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
    const closeText=id===1?'กลับหน้ากราฟ':id===2?'กลับหน้าลูกศร':surface?'หมุนผิว 3 มิติ':'เปิดบทเรียนเต็ม';
    const back=document.querySelector('a.back-library')?.href||'index.html';
    root.innerHTML=`
      <link rel="stylesheet" href="assets/missions/board.css">
      <dialog aria-labelledby="title" lang="th">
        <header>
          <a href="${back}">${icon('M15 5l-7 7 7 7')}คลังสื่อ</a>
          <div class="mode" role="group" aria-label="วิธีเรียน">
            <button id="solo">ฝึกเอง</button><button id="class">ฉายหน้าห้อง</button>
          </div>
          <button id="theme" title="สลับโหมดมืดและสว่าง" aria-label="สลับโหมดมืดและสว่าง">${icon('M21 13a9 9 0 1 1-10-10 7.4 7.4 0 0 0 10 10Z')}</button>
          <button id="full" title="เต็มจอ" aria-label="เต็มจอ">${full}</button>
          <button class="primary" id="exit">${closeText} ${icon('M4 12h16m-6-6 6 6-6 6')}</button>
        </header>
        <main>
          <div class="heading">
            <div class="tag"><b>ม.${g}${surface?' ต่อยอด':''}</b> ${topic}</div>
            <h1 id="title" tabindex="-1" autofocus>${title}</h1>
          </div>
          <div class="columns">
            <section class="lab" aria-label="พื้นที่ทดลอง">
              <div class="cap"><strong>${caption}</strong><button id="reset" aria-label="เริ่มทดลองใหม่" title="เริ่มทดลองใหม่"><span hidden>คืนค่าโจทย์</span>${redo}</button></div>
              <div id="figure"></div>
              <div id="note" aria-live="polite"></div>
              ${[18,31].includes(id)?'<div class="ends"><button data-closed="false">○ จุดโปร่ง</button><button data-closed="true">● จุดทึบ</button></div>':''}
              ${id===27?`<label class="guess">ทายว่าเกิน 4 กี่ครั้งใน 10 ครั้ง
                <select aria-label="ทายจำนวนครั้งก่อนทอย"><option value="">เลือก</option>${Array.from({length:11},(_,i)=>`<option>${i}</option>`).join('')}</select>
              </label>`:''}
              ${extra.length?`<div class="extras">${extra.map((x,i)=>`<button data-extra="${i}">${x}</button>`).join('')}</div>`:''}
              <div class="controls">${buttons?
                spec.map((s,i)=>`<button data-v="${i}">${s}</button>`).join(''):
                `<label for="range">${spec.label} <output for="range"></output></label>
                 <div class="range"><button id="minus" aria-label="ลดค่า">−</button>
                 <input type="range" id="range" min="${spec.min}" max="${spec.max}" step="${spec.step}" value="${spec.start}">
                 <button id="plus" aria-label="เพิ่มค่า">+</button></div>`}
              </div>
            </section>
            <section class="task" aria-label="ภารกิจ">
              <div class="step"><span></span><i></i><i></i>
                <a id="myStars" href="missions.html?grade=${g}" title="ดูดาวสะสม"></a>
                <a id="teamLink" href="missions.html?mode=teams&amp;activity=${id}" hidden>แข่งทีม ↗</a>
              </div>
              <h2 id="ask" tabindex="-1"></h2>
              <div id="choices"></div>
              <div id="feedback" role="status"></div>
              <div id="earn" role="status"></div>
              <div class="actions">
                <button id="hint">ขอคำใบ้</button><button id="show" class="primary"></button>
                <button id="next">คิดต่อ →</button><button id="again">เริ่มรอบใหม่</button>
                <a id="bonus" href="missions.html?activity=${id}">โจทย์ท้าทาย →</a>
              </div>
            </section>
          </div>
        </main>
      </dialog>`;
    const dialog=get('dialog'), theme=document.querySelector('header button[id*=heme],header button[id*=ark],header button.theme');
    let teacher=false,round=1,selected=null,revealed=false,help=false,options=[],ownFull=false;
    const rewards=window.KruProgress;
    const code=view||rewards?.identify(location.href);
    function starUI(fresh=false){
      get('#myStars').hidden=teacher||!rewards;
      get('#teamLink').hidden=!teacher;
      get('#bonus').hidden=teacher||(!revealed&&round===1);
      if(teacher||!rewards){get('#earn').textContent='';return}
      const won=rewards.marks(code);
      tried=won[0];
      const count=won.filter(Boolean).length;
      const link=get('#myStars');
      link.textContent='★ '+count+'/3';
      link.setAttribute('aria-label',`ได้ ${count} จาก 3 ดาว ดูภารกิจของฉัน`);
      if(fresh){
        link.classList.remove('shine');
        void link.offsetWidth;
        link.classList.add('shine');
      }
      get('#earn').textContent=(rewards.limited()?'ดาวอาจอยู่ได้เฉพาะครั้งนี้ · ':'')+
        (!won[0]?'ลองปรับภาพเพื่อรับดาวทดลอง':!won[1]?'ทดลองแล้ว · ตอบถูกเพื่อรับดาวต่อไป':!won[2]?'ผ่านโจทย์หลักแล้ว · ลองโจทย์ท้าทาย':'เก็บดาวครบทั้ง 3 ดวงแล้ว');
      get('#bonus').textContent=won[2]?'ทบทวนโจทย์ →':'พิชิตดาวท้าทาย →';
    }
    function grant(n){
      if(!teacher&&dialog.open&&rewards?.award(code,n))starUI(true);
    }
    window.addEventListener('pageshow',()=>{if(dialog.open)starUI()});
    window.addEventListener('storage',e=>{if(dialog.open&&rewards?.changed(e.key))starUI()});
    const initial=buttons?0:spec.start;
    let current=initial,closed=null,previousFigure='';
    let tried=false;
    let state;
    function resetPlot(){
      state=trials?.create();
      closed=null;
      plot(initial,true);
    }
    function update(v){
      if(trials?.controls[id])trials.change(state,id,v);
      plot(v);
    }
    function plot(v,reset=false){
      const currentValue=current;
      const {svg,note}=api.figure(id,v,closed,state);
      if(id===1||id===20)get('[data-extra]').textContent=state.touched?'ซ่อนผลตรวจ':extra[0];
      if(id===46){
        const more=get('[data-v="1"]');
        more.textContent=state.bars===3?'กราฟโอกาส':'เพิ่มแท่งกราฟ';
      }
      if(id===32)get('[data-extra]').textContent=state.swap?'ซ่อนกราฟผกผัน':extra[0];
      current=v;
      if(trials?.controls[id]){
        const changed=trials.activeCaption(id,v,caption);
        get('.cap strong').textContent=changed;
        get('#reset span').hidden=![13,20,45].includes(id)||v===initial;
      }
      if(id===27){
        const guess=get('.guess select');
        guess.value=state.prediction??'';
        guess.disabled=state.total>0;
      }
      all('[data-closed]').forEach(b=>b.setAttribute('aria-pressed',String(closed)===b.dataset.closed));
      if(!reset&&!tried&&(v!==currentValue||previousFigure!==svg||get('#note').textContent!==note))grant(0);
      previousFigure=svg;
      get('#figure').innerHTML=svg;
      get('#note').textContent=note;
      if(buttons){
        all('[data-v]').forEach(b=>{
          const k=+b.dataset.v;
          if(id!==27)b.setAttribute('aria-pressed',id===2?state.edges[k]:k===v);
        });
      }else{
        get('#range').value=v;
        get('output').value=v;
        get('#minus').disabled=v<=spec.min;
        get('#plus').disabled=v>=spec.max;
      }
    }
    function paint(){
      const first=round===1;
      dialog.classList.toggle('teacher',teacher);
      dialog.classList.toggle('second',!first);
      get('#class').setAttribute('aria-pressed',teacher);
      get('#solo').setAttribute('aria-pressed',!teacher);
      get('.step span').textContent=first?(teacher?'ชวนทั้งห้องโหวต':'ลองหาคำตอบ'):'คิดต่ออีกนิด';
      get('#ask').textContent=first?q:second;
      get('#choices').hidden=!first;
      all('#choices button').forEach((b,i)=>{
        const active=i===selected;
        b.setAttribute('aria-pressed',active);
        b.className=revealed&&options[i]===answer?'correct':active&&!teacher?'retry':'';
        b.disabled=revealed;
        b.lastChild.textContent=revealed&&options[i]===answer?'✓':active?(teacher?'●':'↺'):'';
      });
      const feedback=get('#feedback');
      feedback.className=revealed?'success':'';
      feedback.textContent=revealed?(first?(teacher?'เฉลย · ':'ถูกต้อง · ')+why:key2):
        help?(selected===null?'คำใบ้ · ':'ลองอีกครั้ง · ')+hint:
        teacher&&first?'เลือกตามผลโหวต แล้วค่อยเปิดเฉลย':'';
      get('#hint').hidden=teacher||!first||revealed||help;
      get('#show').hidden=first&&!teacher;
      get('#show').textContent=revealed?'ซ่อนเฉลย':first?'เปิดเฉลย':'ดูแนวคิด';
      get('#next').hidden=!first||!revealed;
      get('#again').hidden=first;
      starUI();
    }
    function begin(isTeacher){
      teacher=isTeacher;
      round=1;selected=null;revealed=false;help=false;
      options=api.shuffle([answer,bad,worse]);
      get('#choices').replaceChildren();
      options.forEach((option,i)=>{
        const b=document.createElement('button');
        b.innerHTML=`<b>${i+1}</b><span></span><strong></strong>`;
        b.querySelector('span').textContent=option;
        b.onclick=()=>{
          if(revealed)return;
          selected=teacher&&selected===i?null:i;
          if(!teacher){
            revealed=option===answer;
            if(revealed)grant(1);
            help=!revealed;
          }
          paint();
          if(!teacher)get('#feedback').scrollIntoView({block:'nearest'});
        };
        get('#choices').append(b);
      });
      resetPlot();paint();dialog.scrollTop=0;
    }
    get('#solo').onclick=()=>{if(teacher)begin(false)};
    get('#class').onclick=()=>{if(!teacher)begin(true)};
    get('#again').onclick=()=>begin(teacher);
    get('#next').onclick=()=>{
      round=2;selected=null;revealed=false;help=false;paint();get('#ask').focus();
    };
    get('#show').onclick=()=>{
      revealed=!revealed;
      if(!revealed)selected=null;
      paint();
    };
    get('#hint').onclick=()=>{help=true;paint()};
    all('[data-extra]').forEach(b=>b.onclick=()=>{
      trials.extraAction(state,id,+b.dataset.extra);
      plot(id===10?0:current);
    });
    all('[data-v]').forEach(b=>b.onclick=()=>update(+b.dataset.v));
    if(!buttons){
      const range=get('#range');
      range.oninput=()=>update(range.valueAsNumber);
      get('#minus').onclick=()=>{range.stepDown();update(range.valueAsNumber)};
      get('#plus').onclick=()=>{range.stepUp();update(range.valueAsNumber)};
    }
    get('#reset').onclick=resetPlot;
    if(id===27)get('.guess select').onchange=e=>{
      state.prediction=e.target.value===''?null:Number(e.target.value);
    };
    all('[data-closed]').forEach(b=>b.onclick=()=>{closed=b.dataset.closed==='true';plot(current)});
    const stage=get('#figure');
    const point=e=>{
      const svg=stage.querySelector('svg');
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      return [p.x,p.y];
    };
    if(trials?.controls[id])trials.attach(stage,point,id,()=>state,update,()=>current);
    if([12,16,18,22,25,31].includes(id)){
      stage.classList.add('drag');
      let active=null;
      const move=e=>{
        const [x,y]=point(e);
        if(id===12){
          if(x>=235&&x<343&&y>53&&y<182)plot(1);
          return;
        }
        const raw={
          16:(x-200)/20,18:(x-24)*12/352-6,22:(x-48)/76,
          25:(Math.atan2(120-y,x-200)*180/Math.PI+360)%360,31:(x-24)*9/352-4
        }[id];
        plot(Math.min(spec.max,Math.max(spec.min,Math.round(raw/spec.step)*spec.step)));
      };
      stage.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        const [x,y]=point(e);
        if(id===12&&(x<335||x>390||y<52||y>183||current===2))return;
        active=e.pointerId;
        stage.setPointerCapture(active);
        move(e);
      };
      stage.onpointermove=e=>{if(active===e.pointerId)move(e)};
      stage.onlostpointercapture=()=>{active=null};
    }else if([8,11,29,39].includes(id)){
      stage.classList.add('tap');
      stage.onclick=e=>{
        if(id===29){
          const [x,y]=point(e);
          const inside=a=>Math.hypot(x-a,y-120)<=98;
          if(inside(145)&&inside(255))plot(1);
          else{plot(0);get('#note').textContent='ลองหาบริเวณที่อยู่ในวงกลมทั้งสองวง'}
        }else if(id===39)plot(current===0?1:0);
        else plot((current+1)%(id===8?7:3));
      };
    }
    function syncTheme(){
      dialog.classList.toggle('dark',document.documentElement.dataset.theme==='dark'||document.documentElement.classList.contains('dark'));
    }
    new MutationObserver(syncTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
    get('#theme').onclick=()=>theme?.click();
    get('#theme').hidden=!theme;
    get('#full').hidden=!document.fullscreenEnabled;
    function syncFullscreen(){
      const text=document.fullscreenElement?'ออกจากเต็มจอ':'เต็มจอ';
      get('#full').title=text;
      get('#full').setAttribute('aria-label',text);
      if(!document.fullscreenElement)ownFull=false;
    }
    document.addEventListener('fullscreenchange',syncFullscreen);
    get('#full').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else{await document.documentElement.requestFullscreen();ownFull=true}
      }catch{get('#feedback').textContent='อุปกรณ์นี้ไม่อนุญาตให้เปิดเต็มจอ'}
    };
    get('#exit').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      document.documentElement.classList.remove('mission-open');
      if(ownFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
      window.dispatchEvent(new Event('resize'));
    });
    window.addEventListener('keydown',e=>{if(dialog.open)e.stopImmediatePropagation()},true);
    function show(){
      if(dialog.open)return;
      if(surface)document.querySelector('[data-surf="saddle"]')?.click();
      syncTheme();syncFullscreen();
      begin(teacher);
      dialog.showModal();
      document.documentElement.classList.add('mission-open');
      dialog.scrollTop=0;
    }
    function install(){
      let launcher=studio?document.getElementById((surface?'slice':view)+'-mission'):null;
      if(!studio&&theme){
        const bar=theme.parentElement;
        bar.classList.add('mission-bar');
        for(const el of bar.children){
          if(el.matches('button')&&/font|theme|dark|pen|full|draw|labels/i.test(el.id))el.classList.add('mission-tool');
        }
        launcher=document.createElement('button');
        launcher.type='button';launcher.textContent='ลองภารกิจ';launcher.className='mission-launch';
        const more=document.createElement('button');
        more.type='button';more.className='mission-more';more.textContent='เครื่องมือ';
        more.setAttribute('aria-expanded','false');
        more.onclick=()=>{
          const open=bar.classList.toggle('mission-expanded');
          more.setAttribute('aria-expanded',open);
          more.textContent=open?'ย่อเครื่องมือ':'เครื่องมือ';
          window.dispatchEvent(new Event('resize'));
        };
        bar.prepend(launcher,more);
      }
      if(launcher){launcher.hidden=false;launcher.onclick=show}
      if(studio?params.get('mission')==='1'&&params.get('view')===view:params.get('lesson')!=='full')show();
    }
    get('link').onload=install;
    document.addEventListener('DOMContentLoaded',()=>{
      get('a').href=document.querySelector('a.back-library')?.href||back;
      document.body.append(host);
    },{once:true});
  }
})();
