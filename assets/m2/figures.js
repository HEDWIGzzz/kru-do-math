'use strict';
// New figures for the teaching board. Coordinates use a 720 by 432 viewBox.
const M2Figures = (() => {
  const blue='#1857d6',teal='#007d72', gold='#ca5909',navy='#122d56',purple='#7446c6',white='#fff',muted='#51698a';
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const rect=(x,y,w,h,c,r=8,stroke='none',sw=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const line=(a,b,c=navy,w=3,d='')=>`<path d="M${a}L${b}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}" stroke-linecap="round"/>`;
  const poly=(pts,c,fill,w=3)=>`<polygon points="${pts.join(' ')}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round"/>`;
  const dot=(x,y,c=blue,r=8)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="white" stroke-width="3"/>`;
  const text=(x,y,s,size=26,c=navy,weight=620)=>`<text x="${x}" y="${y}" dy=".36em" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="${c}">${s}</text>`;
  const tag=(x,y,s,w=86,c=blue,sz=24)=>rect(x-w/2,y-21,w,42,c,12)+text(x,y,s,sz,white);
  const box=(x,y,w,h,inside)=>rect(x,y+6,w,h,'#a2b6db45',20)+rect(x,y,w,h,'#fffffffa',20,'#d7e5f7')+inside;
  const num=n=>String(n).replace('-','−');
  const sup=n=>String(n).split('').map(d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
  const range=(key,label,value,min,max,unit='')=>({key,label,value,min,max,unit});
  const pick=(key,value,options)=>({key,value,options});
  const triads=[[3,4,5],[6,8,10],[5,12,13],[8,15,17]];
  function pyth(v,rule){
    if(rule){
      // Equal outer squares. The same four right triangles leave c² or a² + b².
      const a=104,b=152,w=a+b;
      function frame(x,split){
        const p=[0,0],q=[w,0],r=[w,w],s=[0,w];
        const u=[a,0],t=[w,a],z=[b,w],l=[0,b],m=[a,a],n=[0,a],h=[a,w];
        let g=rect(0,0,w,w,white,0,navy);
        const parts=split?[[u,q,m],[q,t,m],[n,m,s],[m,h,s]]:[[p,u,l],[u,q,t],[t,r,z],[l,z,s]];
        g+=parts.map(v=>poly(v,'#92b8ec','#d4e6ff')).join('');
        if(split)g+=rect(0,0,a,a,'#c3f1e5',0,teal)+rect(a,a,b,b,'#d9e6ff',0,blue)+text(a/2,a/2,'a²',32,teal)+text(a+b/2,a+b/2,'b²',38,blue);
        else g+=poly([u,t,z,l],gold,'#ffedc4')+text(w/2,w/2,'c²',42,gold);
        return `<g transform="translate(${x} 88)">${g+text(a/2,-24,'a',25,teal)+text(a+b/2,-24,'b',25,blue)}</g>`;
      }
      return [frame(61,false)+frame(403,true)+text(360,220,'=',45)+text(360,389,'นำสามเหลี่ยมที่เท่ากันออกฝั่งละ 4 รูป',24), 'เทียบพื้นที่ที่เหลือในกรอบขนาดเดียวกัน',[]];
    }
    const [a,b,c]=triads[v.set??0],k=Math.min(314/(2*a+b),548/(a+2*b));
    const x=360+a*k/2, y=197+b*k/2;
    const O=[x,y],A=[x-a*k,y],B=[x,y-b*k],D=[A[0]-b*k,A[1]-a*k];
    let g=poly([A,O,B],navy,white);
    const square=(a,b,d,n,fg,bg)=>{
      const u=[(b[0]-a[0])/n,(b[1]-a[1])/n],z=[(d[0]-a[0])/n,(d[1]-a[1])/n];
      const pt=(j,i)=>[a[0]+u[0]*j+z[0]*i,a[1]+u[1]*j+z[1]*i];
      const mid=pt(n/2,n/2);
      return poly([a,b,pt(n,n),d],fg,bg)+repeat(n-1,i=>line(pt(0,i+1),pt(n,i+1),fg+'4a',1.3)+line(pt(i+1,0),pt(i+1,n),fg+'4a',1.3))
         +tag(...mid,n*n,n>=10?86:58,fg,25);
    };
    g+=square(A,O,[x-a*k,y+a*k],a,teal,'#bcf1e4')+square(O,B,[x+b*k,y],b,blue,'#d3e4ff')+square(A,B,D,c,gold,'#ffedbf');
    g+=poly([[x-15,y],[x-15,y-15],[x,y-15],O],navy,'#102e6225',2);
    return [g+text(360,404,'พื้นที่ในแต่ละรูป (ตารางหน่วย)',21,muted), a+'² + '+b+'² = '+a*a+' + '+b*b+' = '+c*c+' = '+c+'²', [pick('set',v.set??0,triads.map(([a,b])=>a+' กับ '+b))]];
  }
  function parts(v,rule){
    if(rule)return [
      box(50,47,620,335,text(360,92,'ผลหารของจำนวนเต็ม',32)+text(360,130,'ตัวหารไม่เป็นศูนย์',22,muted)+line([360,159],[218,199],blue)+line([360,159],[502,199],teal)+
      rect(70,202,285,148,'#e2edff',18)+rect(365,202,285,148,'#d8f6ed',18)+text(212,239,'เศษเป็น 0',25,blue)+text(507,239,'เศษเดิมซ้ำ',25,teal)+
      text(212,284,'1/4 = 0.25',29)+text(507,284,'1/3 = 0.333…',29)+text(212,324,'ทศนิยมสิ้นสุด',22)+text(507,324,'ทศนิยมซ้ำ',22)),
      'ตัวอย่างจำนวนอตรรกยะ √2 ≈ 1.41421 มีทศนิยมไม่สิ้นสุดและไม่ซ้ำเป็นคาบ',[]];
    const d=v.d??3;
    let rem=2, digits='',saved=new Map(),g=text(360,57,'2 ÷ '+d+'  =  ?',36);
    const cells=[];
    while(!saved.has(rem)&&rem){
      saved.set(rem,digits.length);const prev=rem*10, digit=Math.floor(prev/d);rem=prev%d;
      digits+=digit;cells.push([prev,digit,rem]);
    }
    const step=Math.min(175,620/cells.length);
    cells.forEach(([a,n,r],i)=>{
      const x=360+(i-(cells.length-1)/2)*step;
      g+=box(x-step/2+4,113,step-8,175,text(x,148,a+' ÷ '+d,21,muted)+text(x,202,n,46,blue)+text(x,255,'เศษ '+r,20,(r===rem&&rem)?gold:teal));
    });
    const cycle=rem?digits.slice(saved.get(rem)):'';
    const value='0.'+digits+(cycle?cycle.repeat(cycle.length===1?2:1)+'…':'');
    return [g+text(360,357,'2/'+d+' = '+value,35,blue),rem?'กลับมาที่เศษ '+rem+' จึงเริ่มซ้ำเป็นคาบ':'หารลงตัว จึงหยุดเขียนทศนิยมได้',[range('d','ตัวหาร',d,3,9)]];
  }
  function can(v,rule){
    const r=v.r??3,h=v.h??10,s=Math.min(58/r,212/h,329/(2*Math.PI*r)),rr=s*r,H=s*h,W=2*Math.PI*rr;
    const y=210-H/2,x=155,top=y,bottom=y+H,ry=rr*.36;
    const rim=(cy,fill)=>`<ellipse cx="${x}" cy="${cy}" rx="${rr}" ry="${ry}" fill="${fill}" stroke="${navy}" stroke-width="2.5"/>`;
    const shape=rim(bottom,'#aac8fc')+rect(x-rr,y,2*rr,H,'url(#blueEdge)',0)+line([x-rr,y],[x-rr,bottom],navy,2)+line([x+rr,y],[x+rr,bottom],navy,2)+rim(top,'#f5fbff')+line([x,y],[x+rr,y],gold,5)+dot(x,y,gold,5);
    const X=493-W/2;
    const known=rule&&!v.problem;
    let g=shape+text(x,top-ry-25,v.problem?'รัศมี ?':rule?'รัศมี r':'r = '+r,25,gold)+text(x,bottom+ry+27,known?'สูง h':'h = '+h,24);
    if(v.problem)g+=text(360,48,'เส้นผ่านศูนย์กลาง '+2*r+' ซม.',26);
    g+=line([240,210],[290,210],blue,4)+line([277,198],[290,210],blue,4)+line([277,222],[290,210],blue,4);
    g+=rect(X,y,W,H,'#d4e8ff',0,blue,3)+line([X,y],[X+W,y],gold,6)+text(493,y-31,v.problem?'?':rule?'2πr':2*r+'π',29,gold)+text(493,210,v.problem?'พื้นที่ ?':rule?'2πr × h':2*r*h+'π',31,blue)+text(493,bottom+29,known?'ความสูง h':'สูง '+h,23);
    return [g+text(360,397,'ความยาวเป็นซม.  •  พื้นที่เป็นตร.ซม.',21,muted),rule?'เส้นรอบวงกลายเป็นขอบของฉลาก':'พื้นที่ผิวข้าง = '+2*r+'π × '+h+' = '+2*r*h+'π ตร.ซม.',rule?[]:[range('r','รัศมี',r,2,6),range('h','สูง',h,5,12)]];
  }
  function mirror(v,rule){
    const axis=v.axis??0, x=v.x??3,y=v.y??2,A=[360+x*50,216-y*50],B=[360+(axis?x:-x)*50,216-(axis?-y:y)*50];
    let g=box(60,28,600,376,'')+repeat(11,i=>line([110+i*50,54],[110+i*50,378],'#d5e1f5',1.5))+repeat(7,i=>line([100,66+i*50],[620,66+i*50],'#d5e1f5',1.5));
    g+=line([91,216],[629,216],axis?blue:navy,axis?5:2)+line([360,42],[360,392],axis?navy:blue,axis?2:5)+text(640,216,'x',20)+text(383,48,'y',20);
    g+=line(A,B,gold,4,'7 7')+dot(...B,gold,12)+dot(...A,blue,9);
    const same=axis?y===0:x===0;
    const label=(p,t,col)=>tag(p[0],p[1]+(p[1]>310||p[1]===166?-34:34),t, t.length>4?96:49,col,21);
    g+=label(A,same?'P = P′':'P',blue);
    if(!same)g+=label(B,'P′',gold);
    const note='P('+num(x)+', '+num(y)+')  →  P′('+num(axis?x:-x)+', '+num(axis?-y:y)+')';
    return [g,note,rule?[]:[pick('axis',axis,['สะท้อนแกน y','สะท้อนแกน x']),pick('pt',v.pt??0,['(3, 2)','(−4, 1)','(0, −2)'])],'mirror'];
  }
  function powers(v,rule){
    const n=v.n??2,divide=v.div??0,total=divide?4:4+n;
    const count=divide?4-n:total;
    const row=(length,cy,start,cut=false)=>{
      let g='';
      for(let i=0;i<length;i++){
        const x=360+(i-(total-1)/2+start)*79;
        const dim=cut&&i>=length-n;
        g+=rect(x-29,cy-32,58,64,dim?'#ffeee0':i<4?blue:teal,10)+text(x,cy,2,31,dim?gold:white);
        if(dim)g+=line([x-27,cy+30],[x+27,cy-30],gold,3);
        if(i<length-1)g+=text(x+39,cy,'×',23);
      }
      return g;
    };
    let g=text(360,70,'2⁴ '+(divide?'÷':'×')+' 2'+sup(n),45,navy);
    if(divide)g+=row(4,154,0,true)+line([192,201],[528,201],navy,3)+row(n,248,4-n,true);
    else g+=row(total,205,0)+text(360,293,'4 ตัวแรก  +  อีก '+n+' ตัว',24,muted);
    g+=tag(360,358,'2'+sup(count)+' = '+Math.pow(2,count),220,teal,27);
    return [g,'เลขชี้กำลังใหม่  4 '+(divide?'−':'+')+' '+n+' = '+count,rule?[]:[pick('div',divide,['คูณ','หาร']),range('n','กำลังหลัง',n,1,4)]];
  }
  function tiles(v,rule){
    const n=v.n??1,left=3-n;
    let g=text(360,61,'2x² + 3x'+(n?' − '+(n===1?'':n)+'x':''),35);
    const tile=(x,y,big,minus,faint)=>{
      const w=big?98:46;
      return rect(x-w/2,y-49,w,98,minus?'#ffdcc7':big?'#cfe2ff':'#b5ecdc',6,minus?gold:big?blue:teal)+text(x,y,minus?'−x':big?'x²':'x',23)+
        (faint?line([x-w/2+3,y+46],[x+w/2-3,y-46],gold,3):'');
    };
    g+=tile(130,217,true,false,false)+tile(235,217,true,false,false);
    g+=repeat(3,i=>tile(346+i*61,151,false,false,i<n))+repeat(n,i=>tile(346+i*61,271,false,true,i<3));
    g+=text(360,382,'จับคู่ได้ '+Math.min(n,3)+' คู่  •  เหลือ 2x²'+(left?(left<0?' − ':' + ')+(Math.abs(left)===1?'':Math.abs(left))+'x':''),26,navy);
    return [g,'สัมประสิทธิ์ของ x คือ 3 − '+n+' = '+num(left),rule?[]:[range('n','จำนวนแผ่น −x',n,0,6)]];
  }
  function median(v,rule){
    const k=v.k??8,vals=[2,3,3,4,k];
    const mean=(12+k)/5;
    let g=text(360,55,'จำนวนรอบที่วิ่งได้',27);
    vals.forEach((n,i)=>{
      const x=116+i*122,ht=8*n;
      g+=rect(x-36,271-ht,72,ht,i===2?teal:i===4?purple:'#76a9fa',6)+text(x,245-ht,n,27,i===2?teal:navy)+text(x,301,'ที่ '+(i+1),19,muted);
    });
    g+=line([57,273],[663,273],navy,3)+tag(189,365,'มัธยฐาน  3',246,teal)+tag(522,365,'ค่าเฉลี่ย  '+mean,246,purple);
    return [g,'ค่าเฉลี่ย = (2 + 3 + 3 + 4 + '+k+') ÷ 5 = '+mean,rule?[]:[range('k','ค่าสูงสุด',k,4,20,' รอบ')]];
  }
  function triangles(v,rule){
    const turn=v.turn??0;
    const t=Math.max(0,turn-1)/100;
    const sx=turn?1:-1;
    function triangle(x,name,color,side,show=true){
      const y=289,w=184*side,h=138;
      const A=[x,y],B=[x+w,y],C=[x,y-h];
      const mid=x+w/2;
      let g=poly([A,B,C],color,color+'22',4)+poly([A,[x+side*21,y],[x+side*21,y-21],[x,y-21]],color,'none',2);
      if(show)g+=text(x-22*side,y+16,name[0],26,color)+text(x+w+20*side,y+16,name[1],26,color)+text(x-5*side,y-h-27,name[2],26,color)+
        text(mid,y+27,4,26,color)+text(x-23*side,y-66,3,26,color)+text(mid+side*15,y-96,5,26,color);
      return g;
    }
    const moving=turn>1&&turn<101, together=turn===101;
    const px=turn?397-272*t:581;
    let g=triangle(125,'ABC',blue,1)+triangle(px,'DEF',gold,sx,!moving&&!together);
    if(together)g+=text(535,173,'A ↔ D',30)+text(535,223,'B ↔ E',30)+text(535,273,'C ↔ F',30);
    g+=text(360,60,'ความยาวด้าน (ซม.)',23,muted);
    g+=text(360,378,together?'ขอบและจุดยอดทับกันครบทั้งสามคู่':turn?'เลื่อนรูปสีส้มไปทางซ้าย':'ก่อนพลิก • เทียบด้านที่ยาวเท่ากัน',24);
    return [g,together?'△ABC ≅ △DEF':turn?'ขนาดรูปคงเดิมเมื่อเลื่อนหรือพลิก':'ด้าน AB คู่กับ DE แล้ว AC คู่กับด้านใด?',rule?[]:[pick('turnTo',turn===0?0:turn===101?2:1,['แยกกัน','พลิกรูป','ซ้อนทับ']),range('turn','เลื่อน',turn,0,101)]];
  }
  function rails(v,rule){
    const angle=v.angle??68,theta=angle*Math.PI/180,dx=86/Math.tan(theta),A=[355+dx,126],B=[355-dx,298];
    let g=repeat(2,i=>{
      const y=i?298:126;
      return line([44,y],[676,y],navy,5)+poly([[81,y-8],[95,y],[81,y+8]],navy,navy);
    });
    const span=Math.min(147,303*Math.abs(Math.tan(theta)));
    g+=line([355-span/Math.tan(theta),212+span],[355+span/Math.tan(theta),212-span],blue,5);
    const sector=([x,y],u,z,c)=>`<path d="M${x} ${y}l${Math.cos(u)*48} ${Math.sin(u)*48}A48 48 0 0 1 ${x+Math.cos(z)*48} ${y+Math.sin(z)*48}Z" fill="${c}47" stroke="${c}" stroke-width="3"/>`;
    g+=sector(A,0,Math.PI-theta,gold)+sector(B,-theta,0,teal);
    g+=tag(A[0]+(v.problem?115:93),170,v.problem?'(2x + 10)°':rule?'α':180-angle+'°',v.problem?153:85,gold)+tag(B[0]+93,254,rule?'β':angle+'°',85,teal);
    if(rule)g+=sector(B,0,Math.PI-theta,gold)+tag(B[0]+95,342,'α',75,gold);
    else g+=text(355,400,'เส้นตรงแนวนอนทั้งสองขนานกัน',23,muted);
    return [g,rule?'มุมสมนัยเท่ากัน แล้วนำ α กับ β มาประกอบเป็นมุมตรง':(180-angle)+'° + '+angle+'° = 180°',rule?[]:[range('angle','มุมล่าง',angle,30,150,'°')]];
  }
  function bisect(v,proof){
    const x=proof?360:v.x??259,y=proof?88:v.y??101, base=proof?330:222;
    const A=[153,base],B=[567,base],P=[x,y],M=[360,base];
    const eq=x===360;
    let g=line(A,B,muted,4)+line([360,45],[360,389],purple,3,'8 7');
    if(proof)g+=poly([A,P,M],blue,blue+'1b')+poly([B,P,M],teal,teal+'22');
    g+=line(A,P,blue,4)+line(B,P,teal,4)+line([251,base-10],[262,base+10],navy)+line([458,base-10],[469,base+10],navy);
    if(!v.reverse)g+=poly([[360,base-21],[381,base-21],[381,base],M],purple,'none',2.5);
    if(v.reverse)g+=text(218,198,'PA',24,blue)+text(502,198,'PB',24,teal);
    g+=dot(...A,blue)+dot(...B,teal)+dot(...M,purple,5)+text(121,base,'A',27,blue)+text(599,base,'B',27,teal)+text(387,base+25,'M',23,purple)+
        dot(x,y,purple,12)+tag(x,y>363?y-38:y<72?y+38:y-38,'P',45,purple,23);
    const note=proof?'AM = BM และ PM เป็นด้านร่วม':eq?'PA = PB':x<360?'PA < PB':'PA > PB';
    return [g,note,proof?[]:[pick('pos',eq?1:x<360?0:2,['ใกล้ A','ห่างเท่ากัน','ใกล้ B'])],'bisect'];
  }
  function area(v,rule){
    const m=v.m??2,n=v.n??3,X=131,U=29,w=X+n*U,h=X+m*U,x=360-w/2,y=207-h/2;
    let g=rect(x,y,X,X,blue,4)+text(x+X/2,y+X/2,'x²',34,white);
    for(let j=0;j<n;j++){
      const z=x+X+j*U;
      g+=rect(z,y,U,X,teal,3,white)+text(z+U/2,y+X/2,'x',21,white);
      for(let i=0;i<m;i++)g+=rect(z,y+X+i*U,U,U,'#fbbd43',4,'white')+text(z+U/2,y+X+i*U+U/2,1,16);
    }
    for(let i=0;i<m;i++)g+=rect(x,y+X+i*U,X,U,teal,3,white)+text(x+X/2,y+X+i*U+U/2,'x',20,white);
    g+=text(360,y-28,'x + '+n,27,blue)+text(x-62,y+h/2,'x + '+m,27,blue)+text(360,y+h+38,'x² + '+(m+n)+'x + '+m*n,30,navy);
    return [g,m+' + '+n+' = '+(m+n)+'     •     '+m+' × '+n+' = '+m*n,rule?[]:[range('m','แถว',m,1,6),range('n','หลัก',n,1,6)]];
  }
  const demos=[pyth,parts,can,mirror,powers,tiles,median,triangles,rails,bisect,area];
  function transfer(i){
    if(i===0)return poly([[151,336],[551,336],[551,36]],blue,'#d5e8ff',5)+poly([[521,336],[521,306],[551,306],[551,336]],navy,'white')+
      tag(351,380,'12 ม.',110)+tag(614,190,'9 ม.',87)+tag(321,145,'? ม.',103,gold,26);
    if(i===2)return can({r:5,h:7,problem:true},true)[0];
    if(i===3)return box(65,32,590,368,repeat(11,i=>line([101,66+i*30],[619,66+i*30],'#d5e1f5',1.5))+
      line([360,46],[360,384])+line([95,216],[625,216])+text(640,216,'x')+text(385,54,'y')+
      dot(360,366,blue,10)+tag(467,363,'P (0, −5)',149)+text(385,239,'0',17));
    if(i===7){
      const triangle=(x,n)=>{
        const a=[x,115],b=[x+45,305],c=[x+225,305];
        return poly([a,b,c],blue,'#d7ecff')+text(a[0],83,n[0])+text(b[0],339,n[1])+text(c[0],339,n[2])+
         line([x+10,213],[x+35,207],blue)+line([x+128,292],[x+128,318],blue)+line([x+139,292],[x+139,318],blue)+
         `<path d="M${x+35},263 A43 43 0 0 1 ${x+88} 305 L${x+45} 305Z" fill="#ffaa4590" stroke="${gold}" stroke-width="3"/>`;
      };
      return triangle(83,'ABC')+triangle(404,'PQR');
    }
    if(i===8)return rails({angle:70,problem:true},false)[0];
    if(i===9)return bisect({reverse:false},true)[0]+tag(184,191,'3x + 1',120)+tag(531,191,'16',72,teal);
    return '';
  }
  function frame(g,desc){
    return `<svg class="lessonSvg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${desc.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')}" viewBox="0 0 720 432"><defs><linearGradient id="blueEdge"><stop stop-color="#4f86ea"/><stop offset=".4" stop-color="#c8e7ff"/><stop offset="1" stop-color="#508be2"/></linearGradient></defs>${g}</svg>`;
  }
  function view(i,slide,v,step){
    const entry=M2Lessons[BOOK[i].code];
    if(slide===5||slide===6){
      const claim=slide===5, phrase=claim?entry.trap[0]:entry.exit[0];
      const graphic=claim?'':transfer(i);
      return {html:graphic?frame(graphic,phrase):
        `<div class="blackboard"><span>${claim?'ข้อเสนอของเพื่อน':'โจทย์ท้ายคาบ'}</span><strong>${phrase}</strong><i></i></div>`,
        note:claim?'จริงหรือไม่  •  ใช้เหตุผลหรือยกตัวอย่างโต้แย้ง':'เขียนคำตอบพร้อมเหตุผลลงในสมุด', controls:[]};
    }
    if(slide===0||(slide===3&&i!==7&&i!==9)||(slide===4&&i!==9)){
      const bonus=slide===4;
      const last=slide!==0&&step>=entry[bonus?'guide':'model'][1].length;
      const auto=slide===0?0:Math.min(2,step);
      const mode=v.mode??auto;
      const lab=Lab.view(i,bonus,mode,last,v.moved??null,!!v.animate);
      let html=lab.html;
      if(i===1&&bonus)html=html.replace('ขวดละ 1 ลิตร','ขวดจุ 1 ลิตร');
      return {html,note:lab.caption,controls:[pick('mode',mode,lab.buttons)],drag:lab.drag?'houses':''};
    }
    const proof=slide!==1;
    const [g,note,controls,drag]=demos[i]({...v,reverse:slide===4},proof);
    return {html:frame(g,entry.focus+' • '+note),note,controls,drag:proof?'':drag};
  }
  function change(v,key,value){
    v[key]=value;
    if(key==='mode'){v.moved=null;v.animate=true}
    if(key==='pt')[v.x,v.y]=[[3,2],[-4,1],[0,-2]][value];
    if(key==='pos'){v.x=[218,360,502][value];v.y=101}
    if(key==='turnTo')v.turn=[0,1,101][value];
  }
  function drag(v,kind,x,y){
    const clamp=(a,b,z)=>Math.max(a,Math.min(b,z));
    if(kind==='mirror'){
      v.x=clamp(-4,4,Math.round((x-360)/50));
      v.y=clamp(-3,3,Math.round((216-y)/50));
      v.pt=-1;
    }else if(kind==='bisect'){
      v.x=Math.abs(x-360)<11?360:clamp(110,610,Math.round(x));
      v.y=clamp(65,366,Math.round(y));
    }else if(kind==='houses'){
      v.moved=[Math.abs(x-360)<11?360:clamp(121,599,Math.round(x)),clamp(82,271,Math.round(y))];
    }
  }
  return {view,change,drag};
})();
