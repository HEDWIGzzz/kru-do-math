'use strict';
(() => {
  const range=(label,min,max,start,step=1)=>({label,min,max,start,step});
  const controls={
    1:range('เลื่อนเส้น x',-4,4,0,.5),
    2:['กาย → น้ำเงิน','กาย → แดง','ฟ้า → น้ำเงิน','ฟ้า → แดง'],
    7:['ทางลัด','เทียบขอบสนาม','เปิดตาราง'],
    9:['กระป๋อง','คลี่ฉลาก','แยกฝาและก้น'],
    10:['จุดเริ่ม','สะท้อนแกน y','หมุน 180°'],
    13:range('จำนวนรอบคนสุดท้าย',5,18,8),
    17:['ดูชิ้นส่วน','ต่อเป็นแปลง','วัดความยาวด้าน'],
    20:range('พจน์คงตัว c',7,11,9),
    21:['ดูเงา','ลากแนวแสง','จับคู่ด้าน'],
    23:['เทียบสองทีม','ทาบขอบซ้าย','ดู IQR'],
    24:range('จำนวนเหรียญ 10 บาท',0,8,0),
    26:range('จำนวนกรวยที่เท',0,3,0),
    27:['ทอย 1 ครั้ง','สุ่มชุด 10 ครั้ง','เทียบ 10 กับ 100'],
    28:['ดูมุมเงย','เส้นระดับตา','รวมความสูง'],
    32:range('จำนวนรอบ',0,5,0),
    33:range('ปรับรัศมี',1,5,2),
    35:['ดูรายการ','จับคู่ขนม','จับคู่น้ำ','รวมยอด'],
    38:range('จำนวนครั้งที่คูณด้วย i',0,4,0),
    42:range('ช่วงเวลา h (วินาที)',-1,1,1,.1),
    45:range('ค่าขนมคนสุดท้าย (บาท)',40,500,390,10),
    46:['ตาราง','เพิ่มแท่งกราฟ','ลอง 1 เกม','ลอง 100 เกม']
  };
  const extra={
    1:['นับจุดตัด'],10:['ปัก (−3, 2)','ปัก (3, −2)','ปัก (−3, −2)'],
    20:['ตรวจจุดตัดและ Δ'],32:['สลับพิกัด'],
    33:['(2, −3)','(−2, 3)','(2, 3)']
  };
  function create(){
    return {touched:false,edges:[false,false,false,false],pin:null,swap:false,
      tally:[0,0,0,0,0,0],total:0,last:null,firstTen:null,prediction:null,bars:0};
  }
  function sample(s,id,n,rng=Math.random){
    for(let i=0;i<n;i++){
      const k=id===27?Math.floor(rng()*6):Number(rng()<.5)+Number(rng()<.5);
      s.tally[k]++;
      s.last=k;
      s.total++;
      if(s.total===10)s.firstTen=s.tally.slice();
    }
  }
  function change(s,id,v,rng=Math.random){
    s.touched=true;
    if(id===2)s.edges[v]=!s.edges[v];
    if(id===27){
      if(v===1 || (v===2 && s.total!==10)){
        const prediction=s.prediction;
        Object.assign(s,create(),{prediction});
      }
      sample(s,id,v===0?1:v===1?10:100-s.total,rng);
    }
    if(id===46){
      if(v===0)s.bars=0;
      if(v===1)s.bars=Math.min(s.bars+1,3);
      if(v>=2)sample(s,id,v===2?1:100,rng);
    }
  }
  function activeCaption(id,v,caption){
    switch(id){
      case 13: return '2 · 3 · 3 · 4 · '+v;
      case 20: return 'y = x² − 6x + '+v;
      case 32: return '2'+String(v).replace(/[0-5]/g,n=>'⁰¹²³⁴⁵'[n])+' = '+2**v;
      case 45: return '20 · 25 · 30 · 35 · '+v;
      default: return caption;
    }
  }
  function extraAction(s,id,k){
    if(id===10)s.pin=[[-3,2],[3,-2],[-3,-2]][k];
    if(id===33)s.pin=[[2,-3],[-2,3],[2,3]][k];
    if(id===32)s.swap=!s.swap;
    if(id===1||id===20)s.touched=!s.touched;
  }
  function attach(stage,point,id,getState,update,current){
    if(![1,2,10,20,24,26,33,38,45].includes(id))return;
    const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
    if(id===2){
      let source=null;
      stage.classList.add('drag');
      stage.onpointerdown=e=>{
        if(!e.isPrimary)return;
        const [x,y]=point(e);
        if(x>145)return;
        source=y<120?0:2;
        stage.setPointerCapture(e.pointerId);
      };
      stage.onpointermove=e=>{
        if(source===null||!e.isPrimary)return;
        const [x,y]=point(e);
        const guide=stage.querySelector('.guide');
        guide.setAttribute('d',`M100 ${source?173:67} L${x} ${y}`);
      };
      stage.onpointerup=e=>{
        if(source===null||!e.isPrimary)return;
        const [x,y]=point(e);
        stage.querySelector('.guide').setAttribute('d','');
        if(x>242)update(source+(y<120?0:1));
        source=null;
      };
      stage.onlostpointercapture=()=>{source=null;stage.querySelector('.guide')?.setAttribute('d','')};
    }else if(id===24||id===26||id===38){
      stage.classList.add('tap');
      stage.onclick=e=>{
        const [x,y]=point(e);
        if(id===24){
          const i=Math.round((x-74)/84)+4*Number(y>=102);
          if(i>=0&&i<8)update(current()===i+1?i:i+1);
        }else update((current()+1)%(id===26?4:5));
      };
    }else{
      stage.classList.add('drag');
      const move=e=>{
        const [x,y]=point(e);
        if(id===1)update(clip(Math.round((x-200)/15)/2,-4,4));
        if(id===20)update(clip(9+Math.round((151-y)/21),7,11));
        if(id===45)update(clip(Math.round((179-y)/3)*10,40,500));
        if(id===10||id===33){
          const u=id===10?30:13;
          const cx=id===10?200:174,cy=id===10?120:110;
          getState().pin=[clip(Math.round((x-cx)/u),-5,5),clip(Math.round((cy-y)/u),-3,3)];
          update(id===10?0:current());
        }
      };
      stage.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        stage.setPointerCapture(e.pointerId);
        move(e);
      };
      stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId))move(e)};
    }
  }
  window.KruBoard.experiments={controls,extra,create,sample,change,extraAction,activeCaption,attach};
})();
