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

function figure(id,v,closed=null) {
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
