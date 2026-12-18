'use strict';
const Lab=(()=>{
 const blue='#2461e6',navy='#102d56',green='#008b74',orange='#e26720',amber='#ffb42f',violet='#764dde',white='#fff';
 const {PI,cos,sin}=Math;
 const rect=(x,y,w,h,fill,r=12,stroke='none',sw=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}" stroke="${stroke}" stroke-width="${sw}"/>`;
 const line=(a,b,c=navy,t=3,dash='')=>`<path d="M${a} L${b}" fill="none" stroke="${c}" stroke-width="${t}" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
 const path=(d,c=navy,t=4,fill='none',extra='')=>`<path d="${d}" stroke="${c}" stroke-width="${t}" stroke-linejoin="round" fill="${fill}" stroke-linecap="round" ${extra}/>`;
 const dot=(p,r,c,stroke=white,sw=3)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
 const txt=(x,y,value,size=24,fill=navy,weight=650)=>`<text x="${x}" y="${y}" fill="${fill}" font-weight="${weight}" font-size="${size}" text-anchor="middle" dy=".35em">${value}</text>`;
 const chip=(x,y,str,w=102,bg=white,fg=navy,size=24)=>`<g class="tag">${rect(x-w/2,y-22,w,44,bg,14)}${txt(x,y,str,size,fg)}</g>`;
 const image=(name,x,y,w,h=w)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" class="${name==='stadium'?'stadium':'prop'}" href="${ART[name]}"/>`;
 const point=(p,title,c=blue)=>dot(p,9,c,white,4)+line([p[0],p[1]-7],[p[0],p[1]-26],white,4)+
   `<g class="tag">${dot([p[0],p[1]-39],21,c,white,3)}${txt(p[0],p[1]-39,title,24,white,700)}</g>`;
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const panel=(x=48,y=62,w=624,h=336)=>rect(x,y,w,h,'#ffffffed',23,'#cbdff9');
 const sprite=(c,d,seconds)=>`<circle r="8" fill="${c}" stroke="#fff" stroke-width="3"><animateMotion dur="${seconds}s" repeatCount="1" path="${d}" fill="freeze"/></circle>`;
 function view(idx,bonus,mode,solved,moved,animate){
  let v=mode,s='',buttons=[],labels=[],names=['compare','route','diagonal'],desc='',drag=false;
  const active=moved!==null,repeatMotion=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(idx===0&&!bonus){
    const {A,B,C,R,S,T}=FIELD;
    const outer=`M${A} L${C} L${B}`,cut=`M${A} L${B}`;
    s=image('stadium',0,0,720,432);
    if(v!==2)s+=path(outer,'#1237718c',11)+path(outer,'#fdfefe',8)+path(outer,blue,5);
    if(v!==1)s+=path(cut,'#69440680',10)+path(cut,'#fff5bf',7)+path(cut,'#ffb613',5,'none','stroke-dasharray="10 7"');
    if(v===0)s+=path(`M${R}L${S}L${T}`,'#fff',3);
    if(repeatMotion&&v!==2)s+=sprite(blue,outer,2.8);
    if(repeatMotion&&v!==1)s+=sprite('#ffac07',cut,2);
    s+=point(A,'A',blue)+point(B,'B','#f77715')+chip(412,365,'8 ม.',92)+chip(641,181,'6 ม.',90);
    if(v!==1)s+=chip(362,225,solved?'10 ม.':'? ม.',94,'#ffdc63','#593602',25);
    if(v===1)s+=chip(360,182,'8 + 6 = 14 ม.',184);
    buttons=['เทียบสองทาง','เลียบขอบ','เดินลัด'];
    labels=['แตะเลือกเส้นทาง แล้วสังเกตด้านตรงข้ามมุมฉาก','เดินเลียบขอบ 8 เมตร แล้วเลี้ยวอีก 6 เมตร','ทางลัดเป็นด้านตรงข้ามมุมฉากของสามเหลี่ยม'];
    desc='สนามสี่เหลี่ยมผืนผ้า กว้าง 6 เมตร ยาว 8 เมตร จุด A และ B อยู่มุมตรงข้ามกัน';
  }else if(idx===0){
    const A=[440,373],B=[440,61],C=[310,373];
    s=rect(440,47,125,339,'#99b8ea',9)+rect(452,59,101,307,'#c5ddff',5)+
      repeat(7,i=>line([452,85+42*i],[554,85+42*i],'white',3)+line([483+i%2*35,85+42*i],[483+i%2*35,127+42*i],'white',3))+
      rect(100,373,523,14,'#86aaa7',7)+rect(136,387,445,14,'#a7e4c9',6);
    s+=path('M310 373L440 61L440 373Z','#214e92',3,'#7cc7ff36');
    if(v!==1){
      s+=repeat(11,i=>line([300+11*i,351-26.4*i],[338+11*i,366.8-26.4*i],orange,8));
      for(const dx of [-17,17])s+=line([310+dx,373+dx*5/12],[440+dx,61+dx*5/12],'#ff9f23',10);
    }
    s+=path('M418 373V351H440',navy,3)+chip(495,207,solved?'12 ม.':'? ม.',88,blue,white)+chip(272,181,'13 ม.')+chip(373,398,'5 ม.',79);
    if(v===2)s+=chip(219,98,'13² = 5² + h²',224);
    buttons=['ดูบันได','ดูสามเหลี่ยม','ตั้งสมการ'];labels=['กำแพงตั้งฉากกับพื้นด้านล่าง','ด้านที่ต้องการหาคือด้านประกอบมุมฉาก','ให้ h แทนความสูง ลองย้าย 5² ไปอีกข้าง'];desc='บันได 13 เมตร พาดกำแพงห่าง 5 เมตร';names=['box','triangle','math'];
  }else if(idx===1&&!bonus){
    for(const x of [205,515]){
      s+=image('pizza',x-146,79,292);
      if(v>0){
        for(let j=0;j<3;j++){
          const t=-PI/2+2*PI*j/3;
          s+=line([x,225],[x+134*cos(t),225+134*sin(t)],white,6);
        }
        if(v===2)s+=path(`M${x},225 V91 A134,134 0 0,1 ${x+116.05},292Z`,blue,6,'#4577fc4d')+chip(x+56,190,'⅓',56,blue,white,28);
      }
    }
    s+=chip(360,390,['2 ถาด • 3 คน','ถาดละ 3 ส่วนเท่า ๆ กัน','1 ส่วนจากแต่ละถาด'][v],292);
    buttons=['ดูทั้งถาด','แบ่งสามส่วน','ส่วนของฉัน'];labels=['แบ่งให้เพื่อน 3 คนอย่างไรให้ทุกคนได้เท่ากัน?','แต่ละถาดถูกแบ่งเป็นสามส่วนเท่า ๆ กัน','เขียนเศษส่วนที่ได้ แล้วลองหารต่อเป็นทศนิยม'];names=['circle','cut','user'];desc='พิซซ่าเท่ากันสองถาด แบ่งให้เพื่อนสามคน';
  }else if(idx===1){
    s+=chip(360,87,v===0?'5 ลิตร → 6 ขวด':v===1?'50 ÷ 6 ได้ 8 เศษ 2':'20 ÷ 6 ได้ 3 เศษ 2',294);
    for(let j=0;j<6;j++){
      const x=81+j*97;
      s+=rect(x,161,73,179,'#ffffffb0',18,'#7192d0',3)+rect(x+18,136,37,27,'#8dafef',8)+rect(x+14,127,45,18,blue,5)+rect(x+5,335-(v===0?0:v===1?129:134),63,v===0?0:v===1?129:134,'#ffb336',12)+txt(x+36,265,j+1,27);
    }
    s+=chip(360,384,v===0?'ขวดละ 1 ลิตร':v===1?'ขวดละ 0.8 ลิตร ยังเหลือน้ำ':'เศษ 2 กลับมาอีกครั้ง',345);
    buttons=['เตรียมขวด','หารหลักแรก','หารต่อ'];labels=['ขวดมีขนาดเท่ากันทั้งหกใบ','เติมศูนย์หลังเศษ 2 แล้วหารอีกครั้ง','ถ้าเหลือเศษเท่าเดิม หลักถัดไปจะเป็นเลขอะไร?'];names=['box','divide','plus'];desc='แบ่งน้ำผลไม้ห้าลิตรเท่า ๆ กันในหกขวด';
  }else if(idx===2){
    const r=bonus?4:3,h=bonus?5:10;
    const w=v===0?344:226,x=v===0?317:147;
    s=image('can',x-w/2,218-w/2,w);
    if(v===0){
      const top=218-w*.326;
      s+=line([x-(bonus?69:0),top],[x+69,top],'#ffb000',5)+dot([x,top],5,navy)+chip(x+126,77,bonus?'d = 8 ซม.':'r = 3 ซม.',148);
      s+=line([439,113],[439,334],blue,3,'7 6')+chip(506,226,h+' ซม.',109);
    }else{
      const width=365,height=365*h/(2*PI*r),x0=284,y0=219-height/2;
      s+=line([211,220],[267,220],blue,3,'6 6')+path('M252 210l15 10-15 10',blue,3);
      s+=rect(x0,y0,width,height,'url(#ocean)',4)+line([x0,y0],[x0+width,y0],'#ffad21',7);
      s+=chip(462,y0-29,v===1?'ยาวเท่าไร?':bonus?'π × 8':'2 × π × 3',164)+txt(468,218,h+' ซม.',25,white)+line([x0+width+10,y0],[x0+width+10,y0+height],blue,3);
    }
    names=['box','sheet','math'];buttons=['ดูกระป๋อง','คลี่ฉลาก','เทียบความยาว'];
    labels=['สังเกตวงกลมที่ขอบกระป๋อง','ขอบบนของฉลากยาวเท่ากับเส้นรอบวงของฐาน',bonus?'พื้นที่ฉลาก = ความยาวรอบฐาน × ความสูง':'ความยาวฉลาก = 2 × π × รัศมี'];desc='ผิวข้างของทรงกระบอกเมื่อคลี่ออกเป็นรูปสี่เหลี่ยมผืนผ้า';
  }else if(idx===3){
    const axis=bonus?'x':'y',ox=360,oy=230,g=40;
    const px=bonus?-4:3,py=bonus?3:2,flip=v===2?(bonus?'y':'x'):axis;
    const pos=(x,y)=>[ox+x*g,oy-y*g],P=pos(px,py),Q=pos(flip==='y'?-px:px,flip==='x'?-py:py);
    s=panel(86,49,548,359)+repeat(13,k=>line([120+g*k,67],[120+g*k,393],'#dee8f7',1.6))+repeat(9,k=>line([117,70+g*k],[602,70+g*k],'#dee8f7',1.6));
    s+=line([108,oy],[612,oy],flip==='x'?blue:navy,3)+line([ox,61],[ox,397],flip==='y'?blue:navy,3)+txt(631,230,'x',21)+txt(380,63,'y',21);
    for(let i=-5;i<=5;i++){if(i)s+=txt(360+40*i,249,i,16);if(i&&Math.abs(i)<4)s+=txt(340,230-40*i,i,16)}
    if(v!==0)s+=line(P,Q,orange,4,'7 7')+dot(Q,11,orange)+chip(Q[0],Q[1]+(Q[1]>260?26:-32),solved&&v===1?'P′ '+BOOK[idx].tasks[+bonus].answer:'P′',solved&&v===1?141:57,'#fff2cb',navy,22);
    s+=dot(P,11,blue)+chip(P[0],P[1]-32,`P (${px}, ${py})`,135,blue,white,22);
    buttons=['จุดเริ่มต้น','สะท้อนแกน '+axis,'เทียบอีกแกน'];names=['point','flip','compare'];
    labels=['นับช่องจาก P ไปถึงแกน '+axis,'มองระยะจาก P และ P′ ถึงแกน '+axis,'เมื่อเปลี่ยนแกน พิกัดที่กลับเครื่องหมายก็เปลี่ยนด้วย'];desc='ระนาบพิกัด แสดงการสะท้อนจุด P ข้ามแกน '+flip;
  }else if(idx===4){
    const data=bonus?[['3⁵ ÷ 3²','แบ่งเป็นกลุ่ม'],['3 × 3 × 3 × 3 × 3','ตัวตั้งมี 3 อยู่ห้าตัว'],['3 × 3 × 3','ตัด 3 ออกสองตัว']]:[['2³ × 2²','สองรอบการแชร์'],['2 × 2 × 2','รอบแรก'],['2 × 2 × 2 × 2 × 2','รวมทั้งสองรอบ']];
    s+=chip(360,90,data[v][1],276)+txt(360,176,data[v][0],48,'var(--brand)');
    const n=bonus?(v===2?3:5):(v===1?3:5),size=78;
    for(let k=0;k<n;k++){
      const x=360+(k-(n-1)/2)*103,fill=bonus?(k<3?blue:orange):(k<3?blue:violet);
      s+=rect(x-39,253,size,size,fill,18)+txt(x,290,bonus?'3':'2',37,white);
      if(k<n-1)s+=txt(x+51.5,292,'×',20,'var(--ink)');
      if(bonus&&v===1&&k>2)s+=line([x-39,331],[x+39,253],navy,6);
    }
    buttons=bonus?['ตั้งต้น','ตัดตัวร่วม','ดูที่เหลือ']:['ดูผลคูณ','รอบแรก','รอบสอง'];names=['math','one','two'];
    labels=bonus?['ตัวหารมี 3 เป็นตัวประกอบกี่ตัว?','ตัดตัวประกอบที่ซ้ำกันในตัวตั้งและตัวหาร','คูณตัวประกอบที่ยังเหลืออยู่']:['เลขชี้กำลังบอกจำนวนตัวประกอบที่ซ้ำกัน','มี 2 เป็นตัวประกอบสามตัว','คูณเพิ่มด้วย 2 อีกสองตัว แล้วนับทั้งหมด'];desc=data[v].join(' ');
  }
  else if(idx===5){
    const squares=bonus?4:2,bars=bonus?5:3;
    s+=chip(360,82,bonus?'(4x² + 2x) + (−x² + 3x)':'2x² + 3x − x',348);
    function tile(x,y,wide,neg=false){
      const width=wide?88:45,c=neg?orange:wide?blue:green;
      return rect(x,y+6,width,88,navy,9)+rect(x,y,width,88,c,9)+txt(x+width/2,y+44,(neg?'−':'')+(wide?'x²':'x'),23,white);
    }
    const total=squares-Number(bonus&&v===2),cnt=bars-Number(!bonus&&v===2);
    if(bonus)s+='<g transform="translate(54 34) scale(.85)">';
    const x0=360-((total+(bonus&&v!==2?1:0))*98+cnt*56+(!bonus&&v!==2?56:0)+12)/2;
    for(let j=0;j<total;j++)s+=tile(x0+98*j,158,true);
    const start=x0+total*98;
    let end=start+12;
    if(bonus&&v!==2){s+=tile(start,158,true,true);end+=98}
    for(let j=0;j<cnt;j++)s+=tile(end+56*j,158,false);
    if(!bonus&&v!==2)s+=tile(end+56*cnt,158,false,true);
    if(v===1){
      const a=bonus?start-98:end+56*(cnt-1),b=bonus?186:101;
      s+=path(`M${a},271v13h${b}v-13`,orange,4)+chip(a+b/2,321,'รวมเป็น 0',152,white,orange);
    }else s+=chip(360,334,v===2?'เหลือพจน์ใดบ้าง?':'สีส้มคือแผ่นค่าลบ',268,white,orange);
    if(bonus)s+='</g>';
    buttons=['วางแผ่น','จับคู่ตรงข้าม','นำคู่ออก'];names=['grid','compare','cut'];
    labels=['แยกแผ่นกำลังสองออกจากแผ่น x','แผ่นที่มีค่าตรงข้ามกันรวมได้ศูนย์','นับแผ่นแต่ละชนิดที่ยังเหลืออยู่'];desc='แผ่นสี่เหลี่ยมแทนพจน์กำลังสอง แผ่นยาวแทนพจน์กำลังหนึ่ง';
  }else if(idx===6){
    let vals=bonus?[14,9,27,10]:[8,3,2,4,3];
    if(v)vals.sort((a,b)=>a-b);
    const n=vals.length;
    s+=chip(360,79,bonus?'เวลาวิ่ง (วินาที)':'จำนวนรอบที่วิ่งได้',255);
    vals.forEach((value,i)=>{
      const x=360+113*(i-(n-1)/2),mid=Math.abs(i-(n-1)/2)<1;
      const focus=v===2&&mid,fill=focus?amber:v===2?'#bbcee9':blue;
      s+=rect(x-46,213,92,92,'#233b8225',20)+rect(x-46,207,92,92,fill,20)+txt(x,254,value,38,focus||v===2?navy:white);
      const ht=value*79/(bonus?27:8);
      s+=rect(x-17,192-ht,34,ht,fill,7)+chip(x,350,'ที่ '+(i+1),83,white,navy,20);
    });
    buttons=['ก่อนเรียง','เรียงข้อมูล','หาตรงกลาง'];names=['shuffle','sort','point'];
    labels=['ตำแหน่งกลางก่อนเรียง อาจไม่ใช่มัธยฐาน','เรียงจากค่าน้อยไปมาก แล้วตัดหัวท้ายทีละคู่',bonus?'เหลือสองค่ากลาง ลองหาค่าเฉลี่ยของสองค่านี้':'เหลือค่าเดียวตรงกลาง ค่านั้นคือมัธยฐาน'];desc='ข้อมูลชุด '+vals.join(', ');
  }else if(idx===7){
    const a=bonus?188:184,h=bonus?117.5:138;
    const triangle=(x,y,dir,fill,alpha=1)=>{
      const A=[x,y],B=[x+a*dir,y],C=[x,y-h];
      return `<g opacity="${alpha}">`+path(`M${A}L${B}L${C}Z`,fill,5,fill+'24')+
       path(`M${x},${y-26}h${dir*26}v26`,fill,3)+dot(A,6,fill)+dot(B,6,fill)+dot(C,6,fill)+'</g>';
    };
    const start=v===2?270:120;
    s+=triangle(start,290,1,blue);
    if(v!==2)s+=triangle(v===0?600:416,290,v===0?-1:1,orange);
    else s+=triangle(start,290,1,orange,.56);
    for(const [x,d] of [[start,1],...(v===2?[]:[[v===0?600:416,v===0?-1:1]])]){
      s+=chip(x+d*a/2,328,bonus?'8':'4',58)+chip(x-d*33,290-h/2,bonus?'5':'3',52);
      if(!bonus)s+=chip(x+d*(a/2+12),183,'5',52);
    }
    s+=chip(360,84,bonus?'มุมระหว่างด้านเท่ากัน':'ความยาวด้าน (ซม.)',285);
    buttons=['ดูป้ายคู่','พลิกป้าย','ซ้อนทับ'];names=['triangle','flip','stack'];
    labels=['เทียบความยาวของด้านคู่สมนัย','พลิกด้านแล้วขนาดของป้ายเปลี่ยนไหม?','เมื่อซ้อนแล้ว ขอบทุกด้านทับกันพอดี'];desc='ป้ายสามเหลี่ยมคู่หนึ่งอยู่ในตำแหน่งที่ต่างกัน';
  }else if(idx===8){
    const theta=(bonus?57:68)*PI/180;
    const dx=90/Math.tan(theta),a=[360+dx,133],b=[360-dx,313];
    s+=panel(43,56,634,327);
    for(const y of [133,313]){
      s+=repeat(18,i=>rect(84+32*i,y-15,10,30,'#c7a786',3));
      s+=line([79,y],[641,y],'#163c6a',10)+line([79,y],[641,y],'#588bbb',3);
    }
    s+=line([360-160/Math.tan(theta),383],[360+160/Math.tan(theta),63],blue,6);
    const sector=(p,from,to,color)=>path(`M${p}l${cos(from)*46},${sin(from)*46}A46 46 0 0 1 ${p[0]+cos(to)*46} ${p[1]+sin(to)*46}Z`,color,3,color+'40');
    s+=sector(a,0,PI-theta,orange)+sector(b,-theta,0,green);
    if(v===1)s+=sector(b,0,PI-theta,orange)+line([a[0]+44,a[1]+22],[b[0]+44,b[1]+22],orange,3,'6 6');
    s+=chip(a[0]+86,194,bonus?'123°':solved?'112°':'?',98,'#fff1da','#a74405');
    s+=chip(b[0]+96,263,bonus?(solved?'57°':'?'):'68°',90,'#d8fbef',green);
    if(v===2)s+=chip(214,202,bonus?'123° + ? = 180°':'? + 68° = 180°',210,'#dfe9ff',navy,22);
    buttons=['ดูคู่มุม','เทียบมุม','ตั้งสมการ'];names=['angle','compare','math'];
    labels=['สังเกตมุมภายในฝั่งเดียวกันของเส้นตัด','มุมสีส้มทั้งสองเป็นมุมสมนัย จึงมีขนาดเท่ากัน','มุมสีส้มกับมุมสีเขียวที่จุดตัดเดียวกันรวมเป็นมุมตรง'];
    desc='รางขนานแนวนอนสองราง มีเส้นเอียงตัดเกิดมุมภายในข้างเดียวกัน';
  }else if(idx===9){
    const x=active?moved[0]:[310,360,486][v],y=active?moved[1]:[132,105,175][v],P=[x,y],A=[149,301],B=[571,301];
    drag=true;
    s+=line(A,B,'#7d9fca',3,'6 6');
    if(v===1||solved)s+=line([360,54],[360,370],blue,3,'8 8')+path('M360 279h22v22',blue,3);
    s+=image('house',48,201,174)+image('house',498,201,174);
    s+=line(A,P,blue,5,'9 7')+line(P,B,orange,5,'9 7')+dot(A,7,blue)+dot(B,7,orange);
    const distances=[A,B].map(([ax,ay])=>Math.hypot(ax-x,ay-y));

    if(bonus&&!active&&v===1)s+=chip(216,166,'7 ซม.',107,white,blue);
    s+=chip(146,380,'บ้าน A',122)+chip(574,380,'บ้าน B',122)+
    `<g class="draggable">${point(P,'P',violet)}${dot(P,24,'transparent','none')}</g>`;
    buttons=['ขยับซ้าย','ตั้งกึ่งกลาง','ขยับขวา'];names=['left','point','right'];
    const difference=distances[0]-distances[1];
    const result=Math.abs(difference)<.01?'PA = PB':difference<0?'PA < PB':'PA > PB';
    labels=[0,1,2].map(()=>bonus?
     (!active&&v===1?'จุด P อยู่บนเส้นประ ลองเปรียบเทียบระยะ PA และ PB':result+' · กดตั้งกึ่งกลางเพื่อกลับสู่โจทย์'):
     result+' · ลาก P เพื่อเทียบระยะจากบ้านทั้งสอง');
    desc='บ้าน A และ B มีจุดนัดพบ P อยู่ระหว่างกลาง '+result;
  }else{
    const p=bonus?3:2,q=bonus?5:3,unit=bonus?24:30,main=154,gap=v===1?14:0;
    const x=360-(main+q*unit+gap)/2,y=225-(main+p*unit+gap)/2;
    function block(x,y,w,h,color,t){
      return rect(x,y+6,w,h,'#11345b',6)+rect(x,y,w,h,color,5,'white',2)+txt(x+w/2,y+h/2,t,25,white);
    }
    s+=block(x,y,main,main,blue,'x²');
    if(v===0){
      s+=block(x+main,y,q*unit,main,green,q+'x')+block(x,y+main,main,p*unit,green,p+'x');
    }else{
      for(let j=0;j<p;j++)s+=block(x,y+main+gap+j*unit,main,unit,green,'x');
      for(let j=0;j<q;j++)s+=block(x+main+gap+j*unit,y,unit,main,green,'x');
    }
    for(let i=0;i<p;i++)for(let j=0;j<q;j++)s+=rect(x+main+gap+j*unit,y+main+gap+i*unit,unit,unit,amber,4,'#fff',1.8);
    s+=chip(360,60,bonus?'x² + 8x + 15':'x² + 5x + 6',215);
    if(v===2)s+=chip(360,383,'x + '+q,120)+chip(x-77,226,'x + '+p,119);
    else s+=chip(360,388,'ส่วนสีเหลือง '+p*q+' ช่อง',275);
    buttons=['ดูพื้นที่','แยกชิ้น','อ่านด้าน'];names=['box','grid','math'];
    labels=['สี่เหลี่ยมจัตุรัสด้าน x มีพื้นที่ x²','นับแถบสีเขียวกับช่องสีเหลือง','ลองคูณความยาวด้านทั้งสองแล้วเทียบกับโจทย์'];desc='แบบจำลองพื้นที่แบ่งเป็นส่วน x² แถบ x และช่องหน่วย';
  }
  const defs='<defs><linearGradient id="ocean"><stop stop-color="#264dde"/><stop offset="1" stop-color="#69aaff"/></linearGradient></defs>';
  return {html:`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${desc}" viewBox="0 0 720 432">${defs}${s}</svg>`,buttons,names,caption:labels[v],drag};
 }
 return {view};
})();
