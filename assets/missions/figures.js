'use strict';
(() => {
const blue='#2563eb',aqua='#077c70',orange='#d05518',ink='#142e5c',grid='#cadcf3';
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const line=(a,b,c,d,color=ink,w=2,dash='')=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash}"/>`;
const dot=(x,y,r=5,c=blue)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="white" stroke-width="2"/>`;
const label=(x,y,t,n=18,c=ink,align='middle')=>`<text x="${x}" y="${y}" font-size="${n}" fill="${c}" font-weight="700" text-anchor="${align}">${t}</text>`;
const rect=(x,y,w,h,c,r=7)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const path=(d,c=blue,w=4,f='none',dash='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="${f}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash}"/>`;
const curve=(fn,from,to,n=80)=>times(n+1,i=>{const [x,y]=fn(from+(to-from)*i/n);return (i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)+' '});
function canvasPic(str,alt){
 return `<svg class="sketch" role="img" aria-label="${alt}" viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg">${str}</svg>`;
}
const axis=(cx=200,cy=120,u=25,x='x',y='y',uy=u)=>{
 let a='';
 for(let i=cx%u;i<=400;i+=u)a+=line(i,0,i,240,grid,1);
 for(let j=cy%uy;j<=240;j+=uy)a+=line(0,j,400,j,grid,1);
 return a+path(`M10 ${cy}H391l-7 -5m7 5l-7 5M${cx} 231V9l-5 7m5 -7l5 7`,'#6981a6',2)+label(388,cy-12,x,16)+label(cx+12,18,y,16);
};

const range=(label,min,max,start,step=1)=>({label,min,max,start,step});
const controls={
  3:['ตามแกน x','ตามแกน y'],8:range('หารต่อทีละหลัก',0,6,0),
  11:['เริ่มต้น','รอบแรก','รอบถัดไป'],12:['วางแผ่น','จับคู่ตรงข้าม','ตัดคู่ศูนย์'],
  15:['ข้างเดียวกัน','มุมแย้ง'],16:range('เลื่อนจุด P',-5,5,-3),
  18:range('ลองแทน x',-6,6,-3),19:range('ความยาว x',3,7,4),
  22:range('เวลา (วินาที)',0,4,0,0.25),25:range('เลื่อนจุด P (°)',105,255,180),
  29:['ทั้งสองชมรม','เน้นส่วนซ้ำ'],30:['ครบ / ได้','ครบ / ไม่ได้','ไม่ครบ / ได้','ไม่ครบ / ไม่ได้'],
  31:range('ลองแทน x',-4,5,0,0.5),36:['มองจากด้านบน','เพิ่มความสูง'],
  39:['ก กับ ข','สลับชื่อ','แยกตำแหน่ง'],40:['ก่อนหยิบ','ไม่คืน','ใส่คืน'],
  41:range('จำนวนวัน',1,8,1),43:['ห้องเดียว','สุ่มทุกชั้น'],
  44:['เทียบกราฟ','เน้นจุดเริ่มแกน']
};


function explore(id,v,s){
 let g='',note='';
 const ring=(x,y,r,c=blue,f='none')=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="3" fill="${f}"/>`;
 const oval=(x,y,a,b,c,f)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${c}" stroke-width="2"/>`;
 const number=x=>Number(x.toFixed(3));
 if(id===1){
  const x=200+30*v,r=9-v*v;
  g=axis(200,120,30,'x','')+label(188,16,'y',16)+ring(200,120,90)+line(x,13,x,227,orange,4)+
    label(44,24,'x = '+v,16,orange);
  if(s.touched&&r>=0){
    const y=30*Math.sqrt(r);
    g+=dot(x,120-y,8,aqua)+(y?dot(x,120+y,8,aqua):'');
  }
  note=s.touched?`x = ${v} · พบ ${r<0?0:r===0?1:2} จุดตัด`:'ทายก่อน แล้วลากเส้นสีส้มเพื่อตรวจ';
 }else if(id===2){
  const names=['กาย','ฟ้า'],colors=['น้ำเงิน','แดง'];
  g=times(2,i=>{
    const y=i?173:67;
    return rect(26,y-33,98,66,'#d5e6ff',21)+label(75,y+8,names[i],22)+
      rect(277,y-33,104,66,i?'#be2847':blue,21)+label(329,y+8,colors[i],21,'white');
  });
  s.edges.forEach((on,i)=>{
    if(!on)return;
    const a=i<2?67:173,b=i%2?173:67,c=i%2?'#be2847':blue;
    g+=line(123,a,268,b,c,4)+path(`M254 ${b-8}l16 8 -16 8Z`,c,2,c);
  });
  g+='<path class="guide" stroke="#077c70" stroke-dasharray="5 5" stroke-width="4" fill="none"/>';
  note=s.edges.some(Boolean)?'ลูกศรจากกาย '+(+s.edges[0]+s.edges[1])+' เส้น · จากฟ้า '+(+s.edges[2]+s.edges[3])+' เส้น':'ลากจากชื่อไปหาสี หรือกดปุ่มเพื่อโยงและลบ';
 }else if(id===7){
  g=rect(68,22,272,200,'#126f63',12)+rect(84,32,240,180,'#4ab592',2);
  g+=times(4,i=>rect(84+i*60,32,30,180,'#5bc39f',0));
  g+=path('M84 32H324V212H84ZM204 32V212M84 86H120V158H84M324 86H288V158H324','white',2)+ring(204,122,33,'white');
  if(v===2)g+=times(7,i=>line(114+i*30,32,114+i*30,212,ink,1))+times(5,i=>line(84,62+30*i,324,62+30*i,ink,1));
  if(v)g+=path('M84 212V32H324','#ffce45',7,'none','10 6')+path('M84 51h19V32',ink,2);
  g+=line(84,212,324,32,ink,8)+line(84,212,324,32,'white',3,'8 7')+
    dot(84,212,9,blue)+dot(324,32,9,orange)+label(52,222,'A',24,blue)+label(355,38,'B',24,orange)+label(204,19,'8 ม.')+label(41,126,'6 ม.');
  note=['เส้นประสีขาวคือทางลัด','สีเหลืองคือทางเลียบขอบสนาม','หนึ่งช่องกว้าง 1 เมตร ยาว 1 เมตร'][v];
 }else if(id===9){
  if(!v){
   g=path('M138 39V200C138 226 262 226 262 200V39Z',ink,2,'#b4dcff')+
     oval(200,39,62,20,ink,'#eff7ff')+line(200,39,262,39,orange,4)+dot(200,39,4,orange)+label(304,45,'3 ซม.')+
     line(115,39,115,200,ink,2)+label(66,125,'10 ซม.')+rect(139,97,122,58,blue,0)+label(200,135,'ฉลาก',25,'white');
  }else{
   const x=v===1?77:22;
   g=rect(x,57,245,130,'#b8ddff',0)+path(`M${x} 57h245v130h-245Z`,blue,3)+line(x,57,x+245,57,orange,5)+
     label(x+122,42,'ยาวเท่าไร',21,orange)+label(x+122,129,'ผิวข้าง',25,blue)+label(x+122,214,'สูง 10 ซม.');
   if(v===2)g+=times(2,i=>ring(332,68+i*105,39,aqua,'#c4f3e8')+label(332,76+i*105,i?'ก้น':'ฝา',20));
  }
  note=['เส้นสีส้มแสดงรัศมีของฝา','ขอบสีส้มพันรอบปากกระป๋องพอดี','ลองแยกว่าส่วนไหนต้องใช้กระดาษฉลาก'][v];
 }else if(id===10){
  g=axis(200,120,30)+dot(290,60,9)+label(304,48,'P',20);
  if(s.pin){
   const [x,y]=s.pin;
   g+=ring(200+30*x,120-30*y,13,orange);
  }
  if(v===1)g+=line(110,60,281,60,aqua,2,'6 4')+dot(110,60,8,aqua)+label(93,45,'P′',20,aqua);
  if(v===2)g+=path('M290 60A108.17 108.17 0 0 0 110 180',aqua,3,'none','5 4')+dot(110,180,8,aqua)+label(91,207,'P′',20,aqua);
  note=s.pin?'หมุดของคุณ ('+s.pin.join(', ')+')'+(v?' · เทียบกับจุดสีเขียว':''):(v?['','เทียบระยะจากจุดทั้งสองถึงแกน y','สังเกตพิกัดหลังหมุนครึ่งรอบ'][v]:'แตะตารางเพื่อทายตำแหน่งก่อนลองแปลง');
 }else if(id===13||id===45){
  const vals=id===13?[2,3,3,4,v]:[20,25,30,35,v],mean=vals.reduce((a,b)=>a+b,0)/5;
  if(id===45){
   g=times(5,i=>{
    const h=vals[i]*.30,x=47+66*i;
    return rect(x,179-h,44,h,i===4?orange:blue,2)+label(x+22,170-h,vals[i],18);
   })+line(30,179,370,179,ink,2);
  }else{
   const X=x=>38+18*x;
   g=line(38,164,362,164)+times(10,i=>label(X(i*2),187,i*2,15))+
    label(200,36,vals.join('   ·   '),21)+times(5,i=>dot(X(vals[i]),i===2?127:150,10,i===4?orange:blue));
  }
  g+=label(200,222,s.touched?'ค่าเฉลี่ย '+number(mean)+'   •   มัธยฐาน '+vals[2]:'ลองทายค่ากลางก่อนปรับข้อมูล',18,aqua);
  note=id===13?'จุดสีส้มแทนคนสุดท้าย · แต่ละจุดแทนหนึ่งคน':'ลากแท่งสีส้มเพื่อเปลี่ยนค่าคนสุดท้าย';
 }else if(id===17){
  const pos=(a,b)=>v?[100+a*100,49+b*100]:[54+a*179,29+b*144];
  const tile=(a,b,w,h,c,t)=>{
    const [x,y]=pos(a,b);
    return rect(x,y,w-2,h-2,c,3)+label(x+w/2,y+h/2+6,t,21);
  };
  g=tile(0,0,100,100,'#98c5ff','x²')+tile(1,0,75,100,'#a8e9d7','3x')+
    tile(0,1,100,50,'#a8e9d7','2x')+tile(1,1,75,50,'#ffcc87','6');
  if(v===2)g+=label(150,35,'x')+label(237,35,'3')+label(80,105,'x')+label(80,180,'2');
  note=['จับคู่แผ่นที่มีขอบยาวเท่ากัน','นับความยาวรวมแนวตั้งและแนวนอน','ตัวเลขที่ขอบบอกความยาวแต่ละช่วง'][v];
 }else if(id===20){
  const d=v-9,X=x=>74+x*42,Y=y=>151-y*21;
  g=axis(74,151,42,'x','y',21)+path(curve(x=>[X(x),Y((x-3)**2+d)],.75,5.25))+
    times(6,i=>label(X(i+1),173,i+1,16))+dot(X(3),Y(d),7,orange);
  if(s.touched&&d<=0)g+=times(d?2:1,i=>dot(X(3+(i?1:-1)*Math.sqrt(-d)),151,7,aqua));
  note=s.touched?`Δ = ${-4*d} · จุดร่วม ${d>0?0:d===0?1:2} จุด`:'ทายจำนวนจุดร่วมก่อนเปิดค่า Δ';
 }else if(id===21){
  g=line(20,196,380,196,aqua,3)+line(315,55,315,196,blue,7)+line(127,196,315,196,ink,4)+label(221,225,'8 ม.')+
   line(86,160.75,86,196,blue,5)+line(39,196,86,196,ink,4)+label(61,225,'2 ม.')+label(70,145,'1.5 ม.')+path('M315 55h45l-11 11 11 11h-45Z',orange,2,'#ffbc67');
  if(v)g+=line(39,196,86,160.75,orange,3,'5 4')+line(127,196,315,55,orange,3,'5 4');
  if(v===2)g+=line(39,196,86,196,aqua,6)+line(127,196,315,196,aqua,6)+label(341,139,'?',27,blue);
  note=['เงาทั้งสองวัดบนพื้นราบเวลาเดียวกัน','เส้นประสีส้มขนานกัน','เทียบความสูงสีน้ำเงินกับเงาสีเขียว'][v];
 }else if(id===23){
  g=times(2,i=>{
   const lo=i?13:12,hi=i?17:18,x=v?86:86+(lo-12)*39,y=31+105*i;
   return label(43,y+32,i?'B':'A',24)+rect(x,y,39*(hi-lo),49,i?'#66d5b9':'#9abffc',4)+
    (v===1?'':label(x,y+73,lo,17)+label(x+39*(hi-lo),y+73,hi,17))+
    (v===2?label(x+39*(hi-lo)/2,y+32,`IQR = ${hi-lo}`,20):'');
  });
  note=v?'เทียบความกว้างของข้อมูลครึ่งกลางเท่านั้น':'ขอบซ้ายคือ Q₁ · ขอบขวาคือ Q₃';
 }else if(id===24){
  g=times(8,i=>{const x=74+(i%4)*84,y=57+Math.floor(i/4)*78;return dot(x,y,34,i<v?'#ffc853':'#bdd4ef')+label(x,y+8,i<v?10:5,22)})+label(200,214,'รวม '+(40+v*5)+' บาท',22);
  note=`เหรียญสิบ ${v} เหรียญ · เหรียญห้า ${8-v} เหรียญ`;
 }else if(id===26){
  const h=150*v/3;
  g=path('M43 191L103 41 163 191Z',blue,3,'#b9e1ff')+oval(103,191,60,13,blue,'#9ed3ff')+
    path('M231 41V191C231 209 351 209 351 191V41',ink,3,'#e9f4ff')+oval(291,41,60,13,ink,'#f2faff');
  if(v)g+=rect(233,191-h,116,h,'#58b8eb',0)+oval(291,191,58,12,'#58b8eb','#58b8eb')+oval(291,191-h,58,12,blue,'#96e3ff');
  g+=line(178,41,178,191,ink,2,'5 4')+label(200,124,'h',21)+label(103,229,'กรวย')+label(291,229,'ทรงกระบอก');
  note=v===3?'เต็มพอดี · ทั้งสองรูปมีฐานและความสูงเท่ากัน':'แตะภาพเพื่อเทน้ำเพิ่มทีละกรวย';
 }else if(id===27){
  const t=s.tally,total=s.total,max=Math.max(1,...t),hits=t[4]+t[5];
  g=times(6,i=>{
   const x=24+60*i,h=106*t[i]/max;
   return rect(x,153-h,48,h,i>3?aqua:blue,3)+label(x+24,144-h,t[i],17)+
    rect(x,162,48,48,s.last===i?'#ffcc70':'#d0e2f9',10)+
    [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][i].map(j=>dot(x+12+j%3*12,174+Math.floor(j/3)*12,5,ink)).join('');
  })+label(200,23,'จำนวนครั้งที่ออกแต่ละหน้า',17);
  const ten=s.firstTen;
  if(ten&&s.prediction!==null)g+=label(200,233,`ทาย ${s.prediction} ครั้ง · 10 ครั้งแรกออกเกิน 4 จริง ${ten[4]+ten[5]} ครั้ง`,15,aqua);
  note=total===0?'ทายก่อนทอย · มากกว่า 4 มีหน้าไหนบ้าง':
   (ten&&total>=100?`10 ครั้งแรก ${ten[4]+ten[5]}/10 · `:'มากกว่า 4 ') + `${hits}/${total} ครั้ง`;
 }else if(id===28){
  g=rect(299,29,58,162,'#afcdfd',2)+times(4,i=>rect(310,43+i*36,36,16,blue,2))+
   line(30,191,377,191,ink,3)+line(155,173,299,29,orange,3,'6 4')+dot(155,173,6)+label(85,170,'ตา 1.5 ม.')+label(225,221,'12 ม.')+label(222,151,'45°',18);
  if(v)g+=line(155,173,357,173,aqua,3)+path('M187 173A32 32 0 0 0 177.63 150.37',orange,3)+line(299,29,299,173,blue,4);
  if(v===2)g+=line(299,173,299,191,orange,5)+label(260,87,'12 ม.',17,blue);
  note=['มุมเงยวัดจากแนวระดับสายตา','เส้นสีเขียวขนานกับพื้น','สีน้ำเงินอยู่เหนือระดับตา · สีส้มอยู่ใต้ระดับตา'][v];
 }else if(id===32){
  const X=x=>104+5*x,Y=y=>208-5*y,n=2**v;
  const graph=(t,swap)=>swap?[X(2**t),Y(t)]:[X(t),Y(2**t)];
  g=axis(104,208,40)+line(X(-2),Y(-2),X(37),Y(37),aqua,2,'6 5')+
    label(296,37,'y = x',17,aqua)+path(curve(t=>graph(t,false),-3,5.2),blue,3)+dot(X(v),Y(n),7,blue)+
    label(213,21,`(${v}, ${n})`,18,blue);
  if(s.swap)g+=path(curve(t=>graph(t,true),-3,5.2),orange,3)+line(X(v),Y(n),X(n),Y(v),orange,2,'3 4')+
    dot(X(n),Y(v),7,orange)+label(315,137,`(${n}, ${v})`,19,orange);
  note=s.swap?'กราฟสีส้มคือ y = log₂ x':`ครบ ${v} รอบ · ${n} แชร์`;
 }else if(id===33){
  const [x,y]=s.pin||[0,0],cx=174+13*x,cy=110-13*y;
  g=axis(174,110,13)+ring(cx,cy,13*v,blue)+line(cx,cy,cx+13*v,cy,orange,3)+
    dot(cx,cy,6,orange)+label(329,32,`(${x}, ${y})`,20)+label(329,61,`r = ${v}`,18,blue);
  note='แตะเพื่อปักศูนย์กลาง · 1 ช่องเท่ากับ 1 หน่วย';
 }else if(id===35){
  g=label(79,40,'สินค้า')+label(201,40,'จำนวน')+label(315,40,'ราคา/ชิ้น')+
   times(2,i=>{
    const y=57+65*i,active=v===3||v===i+1;
    return rect(22,y,356,56,active?'#c4f3e7':'#e0ecff',11)+label(79,y+35,i?'น้ำ':'ขนม',20)+
      label(201,y+35,i?2:3,22,blue)+label(315,y+35,i?15:10,22,orange)+(active?label(260,y+36,'×',24):'');
   })+label(200,218,['จับคู่สินค้าชนิดเดียวกัน','3 × 10','2 × 15','3 × 10 + 2 × 15'][v],21,ink);
  note='อ่านจำนวนและราคาของสินค้าให้ตรงกันทีละแถว';
 }else if(id===38){
  const pairs=[[2,1],[-1,2],[-2,-1],[1,-2],[2,1]],[x,y]=pairs[v],X=a=>200+42*a,Y=b=>120-42*b;
  g=axis(200,120,42,'Re','Im')+ring(200,120,42*Math.sqrt(5),'#9ebce8')+
    line(200,120,X(2),Y(1),ink,2,'5 4')+dot(X(2),Y(1),6,ink)+label(310,72,'z',19)+
    line(200,120,X(x),Y(y),blue,4)+dot(X(x),Y(y),9,orange);
  if(v)g+=path(curve(t=>[X(2*Math.cos(t)-Math.sin(t)),Y(Math.cos(t)+2*Math.sin(t))],0,v*Math.PI/2),blue,3);
  note=`ตำแหน่ง (${x}, ${y}) · หมุนทวนเข็ม ${v*90}°`;
 }else if(id===42){
  const h=v,t=3+h,X=x=>56+48*x,Y=y=>219-11*y;
  g=axis(56,219,48,'t','s',44)+path(curve(x=>[X(x),Y(x*x)],0,4.4))+
    path(curve(x=>[X(x),Y(9+(x-3)*(6+h))],3-9/(6+h),3+10/(6+h)),orange,3)+
    dot(200,120,7,blue)+(h?dot(X(t),Y(t*t),6,orange):'')+
    label(129,33,`t = ${number(t)}`,18);
  note=h?`ความชันเส้นตัด ${number(6+h)} · ลองเข้าใกล้ 0 ทั้งสองด้าน`:'ที่ h = 0 หารตรง ๆ ไม่ได้ · เส้นสัมผัสมาจากลิมิต';
 }else if(id===46){
  const total=s.total;
  if(v===0){
   g=times(4,i=>{
    const x=31+174*(i%2),y=20+108*Math.floor(i/2);
    return rect(x,y,164,94,'#d9e9ff',14)+label(x+82,y+37,['ก้อย ก้อย','ก้อย หัว','หัว ก้อย','หัว หัว'][i],19)+label(x+82,y+73,[0,1,1,2][i]+' แต้ม',21,blue);
   });
   note='ผลลัพธ์ทั้ง 4 แบบมีโอกาสเท่ากัน';
  }else{
   const empirical=v>1&&total>0;
   g=times(3,i=>{
    const x=42+i*115,h=empirical?145*s.tally[i]/total:145*[.25,.5,.25][i];
    if(!empirical&&i>=s.bars)return label(x+42,211,i+' แต้ม')+label(x+42,150,'?',24);
    return rect(x,178-h,84,h,i===1?aqua:blue,6)+label(x+42,169-h,empirical?s.tally[i]:['1/4','1/2','1/4'][i],19)+label(x+42,211,i+' แต้ม');
   })+line(22,179,378,179);
   note=empirical?`${total} เกม · เฉลี่ย ${number((s.tally[1]+2*s.tally[2])/total)} แต้มต่อเกม`:s.bars<3?'ทายความสูงแท่งถัดไป แล้วกดเพิ่มแท่งกราฟ':'ความน่าจะเป็นตามทฤษฎี';
  }
 }
 return {svg:canvasPic(g,note),note};
}


const trials=window.KruBoard.experiments;
if(trials)Object.assign(controls,trials.controls);
function figure(id,v,closed=null,state) {
 if(trials?.controls[id])return explore(id,v,state||trials.create());
 let g='',note='';
 if(id===3){
  g=axis(200,120,25,v?'y':'x','z')+path(curve(t=>[200+t*25,120+(v?1:-1)*4.25*t*t],-5.2,5.2))+dot(200,120,6,orange);
  note=v?'ตัดที่ x = 0  ·  มองตามแกน y':'ตัดที่ y = 0  ·  มองตามแกน x';
 }else if(id===8){
  for(const x of [111,289]){
   g+=dot(x,96,78,'#df8736')+dot(x,96,71,'#ffe2a7')+
    path(`M${x} 96v-71a71 71 0 0 1 61.49 106.5Z`,'white',3,'#ffb741')+
    line(x,96,x-61.49,131.5,'white',3)+times(3,i=>{
     const t=Math.PI*(i*2/3-1/6);
     return dot(x+43*Math.cos(t),96+43*Math.sin(t),11,i?'#f7be8e':'#c73538');
    });
  }
  g+=label(200,214,v?'0.'+'6'.repeat(v)+'…':'คนละ 1 ชิ้นจากแต่ละถาด',22);
  note=v?'20 ÷ 3 ได้ 6 เศษ 2 · เลื่อนต่อแล้วดูเศษ':'2 ÷ 3 ได้ 0 เศษ 2 · ลองเติมศูนย์';
 }else if(id===11){
  g=times([1,8,32][v],i=>{
   const x=v?34+i%8*42:0,y=v===2?21+Math.floor(i/8)*42:v?80:0;
   const thumbnail=rect(x,y,37,36,['#bedaff','#96ead7','#ffd3a9','#cfcbff'][i>>3])+dot(x+25,y+10,4,orange)+path(`M${x+5} ${y+29}l9 -13 6 8 5 -4 7 9Z`,ink,1,ink);
   return v?thumbnail:'<g transform="translate(145 43) scale(3)">'+thumbnail+'</g>';
  })+label(200,221,['1','2 × 2 × 2','(2 × 2 × 2) × (2 × 2)'][v],22);

  note=['แตะภาพเพื่อเพิ่มจำนวน','เพิ่มเป็นสองเท่า 3 ครั้ง','แต่ละสีมีจำนวนภาพเท่ารอบแรก'][v];
 }else if(id===12){
  g=times(2,i=>rect(30+i*98,74,89,89,'#b4d3ff')+label(74+i*98,127,'x²',24))+
    times(v===2?2:4,i=>rect(241+34*i,74,29,89,i===3?'#ffd3bd':'#95e4d1')+label(255+34*i,125,i===3?'−x':'x',17));
  if(v===1)g+=path('M304 65H378V172H304Z',orange,3,'none','6 4');
  note=['ลากแผ่น −x ไปหาแผ่น x หรือกดจับคู่','x กับ −x รวมกันได้ศูนย์','นับแผ่นที่เหลือแยกตามชนิด'][v];
 }else if(id===15){
  const dx=104/Math.tan(68*Math.PI/180),x=180+dx;
  g=line(30,68,370,68,ink,4)+line(30,172,370,172,ink,4)+
    path('M180 68h43a43 43 0 0 1 -26.89 39.87Z',blue,2,'#adceff')+
    path(`M${x} 172h${v?-43:43}a43 43 0 0 ${v?1:0} ${v?26.89:-59.11} -39.87Z`,orange,2,'#ffdaaf')+
    line(180-dx/2,16,x+dx/2,224,aqua,4)+label(241,104,'68°',21,blue)+label(v?161:264,127,'?',25,orange);
  note=v?'สังเกตมุมที่อยู่คนละข้างของเส้นตัด':'สังเกตมุมสีฟ้าและสีส้มทางด้านขวา';
 }else if(id===16){
  const x=200+v*20;
  g=line(100,180,300,180,ink,2,'6 5')+line(100,180,x,60,blue,4)+line(300,180,x,60,aqua,4);
  if(!v)g+=line(200,15,200,222,orange,3,'6 5')+path('M200 165h15v15',orange,2);
  g+=times(2,i=>{const a=100+200*i;return rect(a-18,164,36,29,i?aqua:blue,3)+path(`M${a-23} 164l23 -20 23 20Z`,ink,2,ink)+label(a,222,i?'B':'A',21)})+dot(x,60,8,orange)+label(x-16,41,'P',21);
  note='PA ≈ '+(Math.hypot(5+v,6)).toFixed(2)+'  ·  PB ≈ '+Math.hypot(5-v,6).toFixed(2);
 }else if(id===18 || id===31){
  const basic=id===18,min=basic?-6:-4,max=basic?6:5,X=t=>24+(t-min)*352/(max-min);
  const val=basic?-2*v:(v-2)*(v+1),pass=basic?val<6:val<=0,c=pass?aqua:orange;
  g=label(200,45,basic?`−2 × (${v}) = ${val}`:`(${v-2}) × (${v+1}) = ${val}`,25)+line(15,142,385,142,ink,3)+
    times(max-min+1,i=>line(X(min+i),135,X(min+i),149)+label(X(min+i),172,min+i,16))+
    (basic?[-3]:[-1,2]).map(t=>dot(X(t),142,10,blue)+dot(X(t),142,6,closed===null?'#b0c8ef':closed?blue:'white')).join('')+
    path(`M${X(v)} 91v32l-7 -8m7 8l7 -8`,c,4)+label(X(v),81,v,18,c)+label(200,216,pass?'ผ่านเงื่อนไข':'ไม่ผ่านเงื่อนไข',21,c);
  note=closed===null?(basic?'ลากลูกศรไปลองค่า แล้วเลือกชนิดจุดที่ −3':'ลองแทนค่าราก แล้วเลือกชนิดจุดที่ −1 และ 2'):
    (closed?'จุดทึบ · รวม':'จุดโปร่ง · ไม่รวม')+(basic?' −3':' −1 และ 2')+' ตรงกับผลที่ลองไหม';
 }else if(id===19){
  function cube(x,y,a,c){
   const d=a*.36;
   return path(`M${x} ${y}h${a}v${-a}h${-a}Z`,ink,2,c)+
    path(`M${x} ${y-a}l${d} ${-d*.72}h${a}l${-d} ${d*.72}Z`,ink,2,'#e7f1ff')+
    path(`M${x+a} ${y}l${d} ${-d*.72}v${-a}l${-d} ${d*.72}Z`,ink,2,c);
  }
  g=cube(117-v*13.6,195,v*20,'#adceff')+cube(295,195,40,'#ffb874')+label(250,143,'−',34)+label(117,224,'ด้าน '+v)+label(322,224,'ด้าน 2');
  note=`ปริมาตรที่เหลือ ${v**3} − 8 = ${v**3-8} ลูกบาศก์หน่วย`;
 }else if(id===22){
  const X=t=>48+76*t,Y=t=>206-35*(5-(t-2)**2);
  g=axis(48,206,76,'t','h',35)+times(5,i=>label(X(i),227,i,16))+
    times(5,i=>label(29,176-35*i,i+1,16))+path(curve(t=>[X(t),Y(t)],0,4))+
    line(X(v),Y(v),X(v),206,orange,2,'4 5')+dot(X(v),Y(v),10,orange);
  note=`ที่เวลา ${v} วินาที สูง ${5-(v-2)**2} เมตร`;
 }else if(id===25){
 const pt=t=>[200+96*Math.cos(t*Math.PI/180),120-96*Math.sin(t*Math.PI/180)],P=pt(v),A=pt(50),B=pt(-50);
 g=`<circle cx="200" cy="120" r="96" fill="#e0ecff" stroke="${blue}" stroke-width="3"/>`+path(`M${A.join(' ')}A96 96 0 0 1 ${B.join(' ')}`,orange,6)+line(...A,...P,aqua,3)+line(...B,...P,aqua,3)+line(...A,200,120,orange,3)+line(...B,200,120,orange,3)+dot(...P,10,aqua)+dot(200,120,5,orange)+label(185,126,'O')+label(239,126,'100°',16,orange)+label(280,43,'A')+label(280,207,'B')+label(P[0]<200?P[0]-16:P[0]+15,P[1]+7,'P',18,aqua);
 note='ลากจุด P แล้วสังเกตส่วนโค้ง AB สีส้ม';
 }else if(id===29){
 g=`<circle cx="145" cy="120" r="98" fill="#aacdff" stroke="${blue}" stroke-width="3"/><circle cx="255" cy="120" r="98" fill="#38b79e" fill-opacity=".42" stroke="${aqua}" stroke-width="3"/>`+(v?path('M200 38.9A98 98 0 0 0 200 201.1A98 98 0 0 0 200 38.9',orange,2,'#ffd078'):'')+label(103,126,'ดนตรี',18)+label(294,126,'กีฬา',18)+label(200,128,'5',24);
 note=v?'ส่วนซ้ำมี 5 คน · แต่ละคนควรนับกี่ครั้ง':'แตะส่วนที่อยู่ทั้งสองชมรม';

 }else if(id===30){
  const sent=v<2,badge=v%2===0;
  g=rect(22,40,148,160,'#d7e7ff',18)+rect(229,40,148,160,'#cbf2eb',18)+
    path('M180 120h39l-8 -8m8 8l-8 8',ink,4)+rect(69,65,55,68,'white')+
    times(sent?3:2,i=>line(81,83+i*16,112,83+i*16,blue,4))+
    path('M282 131l7 -40h28l7 40 -21 -10Z',aqua,2,aqua)+dot(303,89,29,badge?'#ffbe43':'#a7beca')+
    label(303,97,badge?'✓':'×',26)+label(96,173,sent?'ส่งครบ':'ส่งไม่ครบ',20)+label(303,173,badge?'ได้ตรา':'ไม่ได้ตรา',20);
  note='p คือส่งงานครบ · q คือได้ตรา';
 }else if(id===36){
  if(!v)g=path('M88 196H312V28Z',ink,3,'#d9e9ff')+path('M295 196v-17h17',ink,2)+line(88,196,312,28,blue,5)+dot(88,196,7,aqua)+dot(312,28,8,orange)+
    label(200,223,'4',21)+label(333,124,'3',21)+label(159,92,'ระยะบนพื้น',19,blue);
  if(v)g=path('M156 200H226V32Z',ink,3,'#d9e9ff')+path('M212 200v-14h14',ink,2)+line(156,200,226,32,blue,5)+dot(156,200,7,aqua)+dot(226,32,8,orange)+label(191,227,'พื้น 5',19)+label(267,119,'สูง 12',20)+label(157,111,'?',26,blue);
  note=v?'ระยะบินตรงเป็นด้านตรงข้ามมุมฉาก':'ภาพบนพื้น · เดินทางตามแกน 4 และ 3 หน่วย';
 }else if(id===39){
  g=times(5,i=>dot(60+70*i,41,24,i<2?'#8ebafa':'#d5e3f7')+label(60+70*i,48,'กขคงจ'[i],20))+
    times(2,i=>rect(59+150*i,89,132,124,i&&v===2?'#ffdfbf':'#c9f0e7',16)+label(125+150*i,149,(v?'ขก':'กข')[i],37)+label(125+150*i,188,v===2?(i?'ผู้ช่วย':'หัวหน้า'):'ตัวแทน',18));
  note=v===2?'ถ้าหน้าที่ต่างกัน สลับชื่อแล้วยังเหมือนเดิมไหม':'สลับชื่อแล้วสมาชิกในทีมเปลี่ยนไหม';
 }else if(id===40){
  g=path('M18 91V198Q18 211 31 211H148Q162 211 162 198V91',ink,4,'#e3ecff')+
    times(5,i=>dot(i===0&&v===1?84:i<3?48+42*i:69+42*(i-3),i===0&&v===1?49:i<3?135:178,19,i<3?'#cc314a':blue))+
    line(186,120,246,74,'#cc314a',4)+line(186,120,246,166,blue,4)+dot(186,120)+dot(246,74,9,'#cc314a')+dot(246,166,9)+
    label(216,68,'3/5')+label(215,188,'2/5');
  if(v)g+=line(246,74,310,30,'#cc314a',4)+line(246,74,310,118,blue,4)+dot(310,30,9,'#cc314a')+dot(310,118,9)+label(352,37,v===1?'2/4':'3/5')+label(352,125,v===1?'2/4':'2/5');
  note=['เริ่มจาก 5 ลูก · สมมติว่าหยิบได้สีแดง','เหลือ 4 ลูก · แดง 2 ฟ้า 2','กลับมามี 5 ลูก · แดง 3 ฟ้า 2'][v];
 }else if(id===41){
  let sum=0;
  g=rect(24,69,352,81,'#d9e6fb',0)+times(v,i=>{const p=rect(24+sum*22,69,176/(2**i),81,[blue,aqua,orange][i%3],0);sum+=8/(2**i);return p})+label(200,43,'ระยะสะสม '+sum+' กม.',20)+label(200,192,'วันถัดไปเพิ่ม '+8/2**v+' กม.',18);
  note='เติมแถบทีละครึ่งของส่วนที่เหลือ';
 }else if(id===43){
  g=times(6,i=>{
   const y=29+36*i;
   return label(48,y+6,'ม.'+(i+1),17)+times(12,j=>dot(91+24*j,y,10,(v?j===(i*5+1)%12:i===0&&j<6)?blue:'#ccdbf1'));
  });
  note=v?'ตัวอย่างชั้นละ 1 คน · สมมติทุกชั้นมีขนาดเท่ากัน':'เลือก 6 คนจากห้องเดียว · ใครยังไม่มีเสียง';
 }else if(id===44){
  g=times(2,i=>{
   const x=20+i*196,b=i?47:0,u=150/(53-b);
   return rect(x,13,164,212,'white',14)+line(x+34,26,x+34,186)+line(x+34,186,x+154,186)+
    (v?dot(x+16,185,15,'#ffce83'):'')+label(x+16,191,b,15)+
    times(2,j=>{const y=186-([48,52][j]-b)*u,X=x+46+j*56;
      return rect(X,y,40,186-y,j?aqua:blue,3)+label(X+20,y-8,j?52:48,18)+label(X+20,211,j?'B':'A',17);
    });
  });
  note=v?'ซ้ายเริ่มที่ 0 · ขวาตัดแกนที่ 47':'ทั้งสองกราฟใช้ข้อมูลชุดเดียวกัน · ดูความสูงของแท่ง';
 }
 return {svg:canvasPic(g,note),note};
}
Object.assign(window.KruBoard,{controls,figure});
})();
