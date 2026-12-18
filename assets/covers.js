// Sample the same trefoil curve as the glass cover. Render only on demand.
function createKnot(){
  const {PI,cos,sin,hypot}=Math;
  const rows=128,cols=18,vertices=[],faces=[];
  const rx=19*PI/180,ry=-16*PI/180,rz=39*PI/180;
  function point(x,y,z){
    const u=y*cos(rx)-z*sin(rx),v=y*sin(rx)+z*cos(rx);
    const w=x*cos(ry)+v*sin(ry);
    return [w*cos(rz)-u*sin(rz),w*sin(rz)+u*cos(rz),v*cos(ry)-x*sin(ry)];
  }
  for(let i=0;i<rows;i++){
    const t=2*PI*i/rows;
    const cx=.79*(sin(t)+2*sin(2*t)),cy=.79*(cos(t)-2*cos(2*t)),cz=-.91*sin(3*t);
    const x=.79*(cos(t)+4*cos(2*t)),y=.79*(-sin(t)+4*sin(2*t)),z=-2.73*cos(3*t);
    const length=hypot(x,y,z),flat=hypot(x,y);
    // Cross the tangent with the vertical, then with its perpendicular.
    for(let j=0;j<cols;j++){
      const angle=2*PI*j/cols,a=.469*cos(angle)/flat,b=.469*sin(angle)/length;
      const dx=y*a+x*z*b/flat,dy=-x*a+y*z*b/flat,dz=-flat*b;
      vertices.push(point(cx+dx,cy+dy,cz+dz));
      const here=i*cols,next=((i+1)%rows)*cols,k=(j+1)%cols;
      faces.push([here+j,next+j,next+k,here+k]);
    }
  }
  return function draw(canvas,angle){
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const c=cos(angle),s=sin(angle);
    const points=vertices.map(([x,y,z])=>[x*c+z*s,y,z*c-x*s]);
    const depth=faces.map(face=>[face,face.reduce((d,j)=>d+points[j][2],0)]);
    depth.sort((a,b)=>a[1]-b[1]);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const scale=canvas.width/11.65;
    ctx.setTransform(scale,0,0,-scale,canvas.width/2,canvas.height*.52);
    ctx.lineWidth=.009;
    ctx.lineJoin='round';
    for(const [face,d] of depth){
      const [p,q,r,u]=face.map(j=>points[j]);
      const nx=(q[1]-p[1])*(u[2]-p[2])-(q[2]-p[2])*(u[1]-p[1]);
      const ny=(q[2]-p[2])*(u[0]-p[0])-(q[0]-p[0])*(u[2]-p[2]);
      const nz=(q[0]-p[0])*(u[1]-p[1])-(q[1]-p[1])*(u[0]-p[0]);
      if(nz>=0)continue;
      const light=Math.max(0,(nx*.42-ny*.68-nz*.59)/hypot(nx,ny,nz));
      const tone=43+p[1]*6+d+22*light+17*Math.pow(light,12);
      ctx.fillStyle='hsl('+(222-10*light)+' 87% '+Math.min(92,tone)+'%)';
      ctx.strokeStyle='rgba(192,234,255,.7)';
      ctx.beginPath();
      ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(r[0],r[1]);ctx.lineTo(u[0],u[1]);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
  };
}


function torus(angle = 0){
const c=document.getElementById('mesh'),ctx=c.getContext('2d'),{sin,cos,PI}=Math;
if (!ctx) return;
ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,560,270);ctx.translate(275,132);
function line(a,b){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
ctx.strokeStyle='#c6ecff90';ctx.lineWidth=.8;ctx.setLineDash([4,5]);
line([-238,-59],[240,73]);line([-209,102],[211,-93]);line([0,-117],[0,118]);
ctx.setLineDash([]);ctx.font='italic 16px Georgia';ctx.fillStyle='#e7faff';ctx.fillText('x',246,78);ctx.fillText('y',217,-95);ctx.fillText('z',-14,-113);
function pt(u,v){const r=120+49*cos(v),x=r*cos(u),y=r*sin(u),z=49*sin(v),a=y*sin(.48+angle)-z*cos(.48+angle);
return [x*.976+a*.216,-x*.216+a*.976,y*cos(.48+angle)+z*sin(.48+angle),cos(v)*sin(u)*cos(.48+angle)+sin(v)*sin(.48+angle)]}
let faces=[],du=2*PI/76,dv=2*PI/32;
for(let i=0;i<76;i++)for(let j=0;j<32;j++){
const u=i*du,v=j*dv,m=pt(u+du/2,v+dv/2);
faces.push([m,[pt(u,v),pt(u+du,v),pt(u+du,v+dv),pt(u,v+dv)]])}
faces.sort((a,b)=>a[0][2]-b[0][2]);
for(const [[x,y,z,n],pts] of faces){
let l=38+Math.max(0,n)*21-y*.11;
ctx.beginPath();for(const [x1,y1] of pts)ctx.lineTo(x1,y1);ctx.closePath();
ctx.fillStyle='hsl('+(208+x*.139+y*.09)+' 91% '+l+'%)';ctx.fill();
ctx.strokeStyle='rgba(212,253,255,'+(.31+.49*Math.max(n,0))+')';ctx.lineWidth=.89;ctx.stroke()}
const p=pt(5.84,1.03);ctx.strokeStyle='#fff';ctx.lineWidth=1.3;line(p,[154,-90]);line([154,-90],[183,-90]);ctx.beginPath();ctx.arc(p[0],p[1],5,0,2*PI);ctx.fillStyle='#ffbd39';ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font='italic 17px Georgia';ctx.fillText('P',189,-84)
}

// Project a sampled surface onto the thumbnail without loading the 3D engine.
function surfaceGrid() {
  let lines='';
  for (let axis=0;axis<2;axis++) {
    for (let i=-10;i<=10;i++) {
      let path='';
      for (let j=-10;j<=10;j++) {
        const [x,y]=axis?[i,j]:[j,i];
        const z=Math.sin(x*.26)*Math.cos(y*.22);
        const u=185+6*(x-y), v=80+2.25*(x+y)-33*z;
        path+=(j===-10?'M':'L')+u+' '+v.toFixed(1);
      }
      lines+='<path d="'+path+'" stroke-width="1.35"/>';
    }
  }
  return lines;
}
// Small SVG illustrations use the same 370 × 156 coordinate space as the existing covers.
const thumb = {
  point(x,y,r=5,fill='#ffbd50') {
    return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  },
  caption(x,y,value,size=23) {
    return '<text x="'+x+'" y="'+y+'" text-anchor="middle" style="font-size:'+size+'px">'+value+'</text>';
  },
  bars(values,width,origin,baseline) {
    return values.map((v,i)=>'<rect x="'+(origin+i*width)+'" y="'+(baseline-v)+'" width="'+(width-3)+'" height="'+v+'" rx="3" fill="'+(i%3===1?'#ffcd73':'currentColor')+'" fill-opacity=".55"/>').join('');
  },
  axis:'<path d="M70 111H302m-6-5 6 5-6 5M154 139V16l-5 6m5-6 5 6" stroke-width="1.8"/>',
  ray:'<path d="M68 90H302l-7-6m7 6-7 6M93 84v12m46-12v12m46-12v12m46-12v12m46-12v12"/>',
  cube:'<path d="M0 24 42 2 84 24 42 46Z" fill="#fff9"/><path d="M0 24v54l42 22V46Z" fill="#83baff"/><path d="M84 24v54l-42 22V46Z" fill="#568ffc"/>'
};
const drawings={
decimalParts:['#e0f8f3','#087866','<circle cx="125" cy="80" r="52" fill="white"/><path d="M125 80V28A52 52 0 1 1 73 80Z" fill="#34ceae"/><path d="M73 80H177M125 28V132" stroke="white" stroke-width="3"/><circle cx="125" cy="80" r="52"/><text x="190" y="91" fill="currentColor" stroke="none" style="font:700 32px sans-serif">= 0.75</text>'],
ratioParts:['#fff1dc','#a54a0b','<g stroke-width="3"><rect x="82" y="34" width="80" height="33" rx="7" fill="#ffb446"/><path d="M122 34V67"/><rect x="82" y="83" width="120" height="33" rx="7" fill="#8bc9fc" stroke="#2260bd"/><path d="M122 83V116M162 83V116" stroke="#2260bd"/></g><text x="221" y="87" fill="currentColor" stroke="none" style="font:700 32px sans-serif">2 : 3</text>'],
mathPythagoras:['#dcecff','#2656ac',
  '<g transform="translate(31 17) scale(.9)"><path d="M145 85h48v-36Z" fill="white"/><path d="M145 85v48h48V85Z" fill="#89b6ff"/><path d="M193 85h36V49h-36Z" fill="#66d6bd"/><path d="M145 85l48-36-36-48-48 36Z" fill="#ffc86c"/><path d="M184 85V76h9"/></g>'],
mathBasicRealNumbers:['#ddf7f0','#076c63',thumb.ray+
  '<path d="M185 90l46-46v46M250 90a65 65 0 0 0-19-46" fill="#49cfa82e"/>'+thumb.point(250,90)+thumb.caption(185,120,'0',17)+thumb.caption(231,120,'1',17)+thumb.caption(264,62,'√2',24)],
mathPrismCylinder:['#eee7ff','#633fb2',
  '<g transform="translate(79 26)">'+thumb.cube+'</g><path d="M206 44v70a41 13 0 0 0 82 0V44" fill="#c5a9ff"/><ellipse cx="247" cy="44" rx="41" ry="13" fill="#fff"/><path d="M206 114a41 13 0 0 1 82 0M247 44v70" stroke-dasharray="4 5"/>'],
mathTransformations:['#fff0d9','#a34913',
  '<path d="M185 16V140" stroke-dasharray="5 5"/><path d="M85 110l25-74 47 74Z" fill="#ffb260"/><path d="M285 110l-25-74-47 74Z" fill="#73d5c6"/><path d="M130 33Q185 0 240 33l-10-1m10 1-5-9"/>'],
mathExponents:['#fce4ef','#a42c66',thumb.caption(184,89,'2³ = 2 × 2 × 2',34)+
  '<path d="M153 102q0 10 10 10h50l8 7 8-7h48q10 0 10-10M110 45q54-44 111 0l-9-1m9 1-3-8"/>'],
mathPolynomials:['#e2efff','#204fa7',
  '<rect x="108" y="34" width="86" height="86" rx="4" fill="#93bcff"/><rect x="199" y="34" width="28" height="86" rx="4" fill="#89dbc6"/><rect x="232" y="34" width="28" height="86" rx="4" fill="#89dbc6"/>'+thumb.caption(151,87,'x²',34)+thumb.caption(213,84,'x')+thumb.caption(246,84,'x')],
mathLinearInequalities:['#ece8ff','#633ab6',thumb.ray+
  '<path d="M139 90H301m-10-9 10 9-10 9" stroke="#9061f2" stroke-width="6"/>'+thumb.point(139,90,7,'white')+thumb.caption(185,55,'x > 2',30)+thumb.caption(139,120,'2',19)],
mathHigherFactoring:['#def6f1','#12635d',
  '<g transform="translate(81 24)">'+thumb.cube+'</g><path d="M183 77h22" stroke-width="4"/><g transform="translate(229 55) scale(.65)">'+thumb.cube+'</g>'+thumb.caption(120,88,'a³')+thumb.caption(255,98,'b³',18)],
mathQuadraticEquations:['#fff0d8','#974710',
  '<path d="M88 76H282M133 42Q188 2 241 42" opacity=".6"/>'+thumb.caption(185,63,'x² − 5x + 6 = 0',25)+thumb.caption(185,110,'(x − 2)(x − 3) = 0',22)],
mathSimilarity:['#def2ff','#155697',
  '<path d="M75 118h88L118 54Z" fill="#8ed9eb"/><path d="M177 118H309L241.5 22Z" fill="#9dadff"/><path d="M97 118a22 22 0 0 0-10-18M210 118a33 33 0 0 0-15-27" stroke="#c95a22" stroke-width="4"/>'],
mathQuadraticFunctions:['#fce2eb','#aa3858',thumb.axis+
  '<path d="M99 21Q188 241 277 21" stroke-width="4"/><path d="M188 16V140" stroke-dasharray="4 6"/>'+thumb.point(188,131)+thumb.point(150,111)+thumb.point(226,111)],
mathStatisticsBoxPlot:['#e1f5e9','#076c51',
  '<path d="M83 30v40m0-20h209m0-20v40M102 86v40m0-20h174m0-20v40"/><rect x="127" y="27" width="114" height="46" rx="3" fill="#73ddb4"/><rect x="159" y="83" width="91" height="46" rx="3" fill="#ffd37b"/><path d="M169 27v46M216 83v46" stroke-width="4"/>'],
mathSets:['#e1ecff','#2352aa',
  '<rect x="80" y="17" width="210" height="122" rx="10" fill="#fff7"/><circle cx="155" cy="78" r="49" fill="#8caeff99"/><circle cx="215" cy="78" r="49" fill="#64dfce99"/><path d="M185 39.3a49 49 0 0 1 0 77.4 49 49 0 0 1 0-77.4" fill="#ffca67"/>'+thumb.caption(135,85,'A')+thumb.caption(235,85,'B')],
mathLogic:['#fff0dd','#934612',
  '<rect x="108" y="18" width="154" height="120" rx="6" fill="#fffc"/><path d="M108 55h154M150 18v120M192 18v120"/><path d="M193 56h68v40h-68Z" fill="#67d9b0" stroke="none"/>'+thumb.caption(129,43,'p')+thumb.caption(171,43,'q')+thumb.caption(227,43,'p ∧ q',20)+thumb.caption(129,85,'T')+thumb.caption(171,85,'T')+thumb.caption(227,85,'T')+thumb.caption(129,126,'T')+thumb.caption(171,126,'F')+thumb.caption(227,126,'F')],
mathAdvancedRealNumbers:['#e1f7f2','#126f64',thumb.ray+
  '<path d="M139 90h92" stroke-width="7"/>'+thumb.point(139,90,7,'#fff')+thumb.point(231,90,7,'#fff')+thumb.caption(185,55,'|x| < 1',28)+thumb.caption(139,119,'−1',18)+thumb.caption(231,119,'1',18)],
mathExpoLog:['#eee6ff','#6432af',thumb.axis+
  '<path d="M125 140L250 15" stroke-dasharray="4 5"/><path d="M66 108C152 108 184 100 206 15" stroke-width="3.4"/><path d="M157 140C160 63 220 55 294 45" stroke="#ea6d46" stroke-width="3.4"/>'],
mathAnalyticConics:['#deefff','#174d9b',
  '<ellipse cx="185" cy="78" rx="102" ry="54" fill="#8cd2ff66"/><path d="M98.5 78 205 25 271.5 78" stroke-dasharray="5 4"/>'+thumb.point(98.5,78)+thumb.point(271.5,78)+thumb.point(205,25,5,'white')+thumb.caption(100,104,'F₁',18)+thumb.caption(268,104,'F₂',18)],
mathTrigFunctions:['#e1f6ee','#076e61',
  '<circle cx="121" cy="78" r="50" fill="#8fe2c890"/><path d="M62 78h248M121 16v124m0-62 25-43.3M146 35h56" stroke-dasharray="4 4"/><path d="M175 78C191 20 221 20 237 78S283 136 299 78" stroke-width="3.5"/>'+thumb.point(146,35)],
mathMatrices:['#e8e6ff','#5237ae',
  '<path d="M106 30H92v96h14M169 30h14v96h-14M232 30h-14v96h14M265 30h14v96h-14"/><rect x="99" y="39" width="77" height="34" rx="5" stroke="none" fill="#b6a2ff"/><rect x="230" y="35" width="38" height="86" rx="5" stroke="none" fill="#ffce89"/>'+thumb.caption(118,65,'2')+thumb.caption(156,65,'1')+thumb.caption(118,108,'3')+thumb.caption(156,108,'4')+thumb.caption(249,65,'x')+thumb.caption(249,108,'y')],
mathVectors:['#dfeeff','#134797',
  '<path d="M72 131l222-65M205 139 82 75M153 128V14" opacity=".5"/><path d="M153 107 260 76 197 36 90 67Z" fill="#8db6ff70" stroke-dasharray="5 5"/><path d="M153 107l107-31-10-4m10 4-5 9M153 107 90 67l4 10m-4-10 11-1" stroke-width="3.2"/><path d="M153 107l44-71-10 6m10-6v11" stroke="#d35432" stroke-width="4"/>'],
mathCounting:['#ffead9','#a1421f',
  '<path d="M96 78l76-34 94-24M96 78l76 34 94 24M172 44l94 15m-94 53 94-15"/>'+[[96,78],[172,44],[172,112],[266,20],[266,59],[266,97],[266,136]].map(([x,y],i)=>thumb.point(x,y,10,i>2?'#74d7c1':i?'#ffbf72':'white')).join('')],
mathAdvancedProbability:['#fce6f2','#a62a69',
  '<path d="M78 81H287"/>'+[104,185,266].map((x,i)=>thumb.point(x,81,31,i===1?'#ffca6f':'#fff')+thumb.caption(x,90,i===1?'T':'H',25)).join('')],
mathSequencesSeries:['#e3edff','#2351ab',
  '<rect x="81" y="23" width="208" height="110" fill="#fff"/><path d="M81 23h104v110H81Z" fill="#91b7ff"/><path d="M185 23h104v55H185Z" fill="#75dcc6"/><path d="M185 78h52v55h-52Z" fill="#ffd182"/><path d="M237 105h52M263 105v28"/>'+thumb.caption(133,87,'½',30)+thumb.caption(237,58,'¼',26)+thumb.caption(211,114,'⅛',21)],
mathCalculus:['#ddf6ec','#006f60',thumb.axis+
  '<path d="M78 132C124 120 137 50 191 63S249 128 296 19" stroke-width="3.5"/><path d="M94 40 287 86" stroke="#e36e35" stroke-width="3"/>'+thumb.point(191,63,6)],
mathStatisticsIntro:['#fff0d8','#9b4815',
  Array.from({length:28},(_,i)=>thumb.point(88+i%7*31,34+Math.floor(i/7)*29,8,[2,5,8,17,20,22,25].includes(i)?'#ff9a50':'#fff')).join('')],
mathQualitativeData:['#fce3ee','#a33161',
  '<circle cx="185" cy="78" r="60" fill="#f49ebe"/><path d="M185 18a60 60 0 0 1 60 60h-60Z" fill="#ffce75"/><path d="M245 78a60 60 0 0 1-102 43l42-43Z" fill="#86dfd4"/>'],
mathQuantitativeData:['#e1efff','#184c9a',thumb.bars([24,50,94,78,62,27,16],28,88,126)+'<path d="M72 126h226M82 126V20"/>'],
mathRandomVariables:['#ede7ff','#5734ac',
  '<path d="M65 124C151 124 140 26 185 26S219 124 305 124" fill="#fff9"/><path d="M150 54Q165 26 185 26T220 54V124H150Z" fill="#b7a0fa" opacity=".8"/><path d="M65 124H305M185 26V124" stroke-dasharray="4 5"/>'+thumb.caption(185,144,'μ',18)],

intersect:['#e0edff','#2455b9',
  '<path d="M78 116h217l-7-5m7 5-7 5M142 141V16l-5 7m5-7 5 7" stroke-width="1.8"/>'+
  '<path d="M142 71h60v45" stroke-dasharray="4 5" opacity=".6"/><path d="M96 124l200-100" stroke-width="3.6"/>'+
  '<path d="M104 22l190 95" stroke="#dd643e" stroke-width="3.6"/><circle cx="202" cy="71" r="7" fill="#ffce54" stroke="#fff" stroke-width="3"/>'],
solids:['#ede8ff','#6544bb',
  '<path d="M74 115l52-94 52 94a52 15 0 0 1-104 0Z" fill="#c1adff"/><path d="M126 21l-18 92a52 15 0 0 0 70 2Z" fill="#966eff" stroke="none" opacity=".35"/>'+
  '<path d="M74 115a52 15 0 0 1 104 0M126 21v94h52" stroke-dasharray="4 5" stroke-width="1.8"/>'+
  '<circle cx="247" cy="81" r="49" fill="#b2c5ff"/><circle cx="232" cy="58" r="16" fill="#fff" opacity=".32" stroke="none"/>'+
  '<path d="M198 81a49 15 0 0 0 98 0"/><path d="M198 81a49 15 0 0 1 98 0" stroke-dasharray="4 5"/><path d="M247 81l29-39"/><circle cx="247" cy="81" r="3" fill="currentColor"/>'],
dice:['#ffe7df','#ae412b',
  '<g transform="translate(132 78) rotate(-14)"><rect x="-42" y="-42" width="84" height="84" rx="15" fill="#fff8f3"/>'+
  '<g fill="currentColor"><circle cx="-22" cy="-22" r="6"/><circle r="6"/><circle cx="22" cy="22" r="6"/></g></g>'+
  '<g transform="translate(238 78) rotate(14)"><rect x="-42" y="-42" width="84" height="84" rx="15" fill="#ec7959"/>'+
  '<g fill="#fff" stroke="none"><circle cx="-22" cy="-22" r="7"/><circle cx="22" cy="-22" r="7"/><circle r="7"/><circle cx="22" cy="22" r="7"/><circle cx="-22" cy="22" r="7"/></g></g>'],
rightAngle:['#fff2cf','#98600f',
  '<path d="M89 126h186V26Z" fill="#ffdf91"/><path d="M275 109h-17v17" fill="#fff"/>'+
  '<path d="M89 126l53-28.5a60 60 0 0 1 7 28.5Z" fill="#64cabb"/><path d="M89 126L275 26" stroke="#057e77" stroke-width="3.6"/>'+
  '<text x="157" y="116" style="fill:#075e59;font:italic 22px Georgia" stroke="none">θ</text>'],
dotPlot:['#dcf7ee','#06786c',
  '<path d="M70 122H300l-7 -5m7 5-7 5"/>'+
  [1,3,4,6,3,2,1].map((height,i)=>{
    const x=95+30*i;
    return '<path d="M'+x+' 122v6"/>'+Array.from({length:height},(_,j)=>
      '<circle cx="'+x+'" cy="'+(108-15*j)+'" r="5.6" fill="'+(i===3?'#ffbf54':'#45c9ac')+'" stroke-width="1.7"/>').join('');
  }).join('')],
parallel:['#eee8ff','#6840bb',
  '<path d="M165 48h26a26 26 0 0 0-40-22Z" fill="#ffbd63"/><path d="M205 108h26a26 26 0 0 0-40-22Z" fill="#ffbd63"/>'+
  '<path d="M73 48h224M73 108h224M143 15l84 126" stroke-width="3"/><path d="m250 41 9 7-9 7m0 46 9 7-9 7"/><circle cx="165" cy="48" r="4" fill="white"/><circle cx="205" cy="108" r="4" fill="white"/>'],
compass:['#dff0ff','#15549d',
  '<path d="M95 129h183M134 129l51-90 51 90Z" stroke-dasharray="4 5" opacity=".52"/><path d="M178 37a102 102 0 0 1 58 92" stroke="#009b9d" stroke-width="3"/>'+
  '<path d="M130 121l48-87 10 6-51 83-3 6Z" fill="#91c5ff"/><path d="m180 40 11-7 49 84-4 12-9-7Z" fill="#3b85d5"/><path d="M181 30V17h8v13M157 82h56M185 76v12"/>'+
  '<circle cx="185" cy="37" r="12" fill="#fff"/><circle cx="185" cy="37" r="4" fill="currentColor"/><circle cx="134" cy="129" r="3" fill="currentColor"/>'],
tiles:['#fff0d8','#994711',
  '<rect x="129" y="22" width="80" height="80" rx="4" fill="#ffd084"/><rect x="213" y="22" width="28" height="80" rx="4" fill="#ff9f73"/><rect x="129" y="106" width="80" height="28" rx="4" fill="#ff9f73"/><rect x="213" y="106" width="28" height="28" rx="4" fill="#fff9e9"/>'+
  '<g text-anchor="middle" font-family="Georgia,serif" font-size="20" font-style="italic" stroke="none" fill="currentColor"><text x="169" y="71" font-size="30">x²</text><text x="227" y="68">x</text><text x="169" y="126">x</text><text x="227" y="127">1</text></g>'],
congruent:['#ffe7dc','#b5401f',
  '<path d="M72 124L111 35L170 124Z" fill="#ffad7380"/><path d="M298 124L259 35L200 124Z" fill="#fff6eb"/>'+
  '<path d="M185 16V140" stroke-dasharray="4 5" opacity=".45"/><path d="M85 76l12 5m176 0l12-5M116 118v12m7-12v12m124-12v12m7-12v12M85 96Q105 104 103 124M267 124Q265 104 285 96"/>'],
inverse:['#e0f2fe','#075985',
  '<path d="M95 137H293M109 145V13M109 137L234 12" stroke-width="1.5" stroke-dasharray="4 4"/>'+
  '<path d="M109 137Q235 137 235 11" stroke-width="4" stroke="#2563eb"/><path d="M109 137Q109 11 235 11" stroke-width="4" stroke="#0e9488"/><text x="251" y="94">f(x)</text>'],
piecewise:['#ffebee','#be3456',
  '<path d="M61 77H309M175 16V143" stroke-width="1.4"/><path d="M86 40H219M219 113H290" stroke-width="5"/><path d="M219 18V139" stroke-dasharray="4 5" stroke-width="1.6"/>'+
  '<circle cx="219" cy="40" r="6" fill="currentColor"/><circle cx="219" cy="113" r="6" fill="white"/><text x="233" y="63">x = 1</text>'],
roots:['#efe8ff','#7032b8',
  '<circle cx="185" cy="78" r="60" fill="#ffffff70"/><path d="M85 78H285M185 7V149" stroke-width="1.3"/>'+
  '<path d="M245 78L215 26H155L125 78L155 130H215Z" fill="#a587fc40"/>'+
  [[245,78],[215,26],[155,26],[125,78],[155,130],[215,130]].map(([x,y])=>'<path d="M185 78L'+x+' '+y+'" stroke-dasharray="3 4" stroke-width="1.4"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#995deb" stroke="white"/>').join('')],
quiz:['#dce7ff','#344ab0',
  '<rect x="116" y="24" width="104" height="112" rx="10" fill="white"/><rect x="145" y="17" width="46" height="16" rx="5" fill="#a2b7ff"/>'+
  '<path d="M132 55l5 5 9-11m-14 32 5 5 9-11m-14 32 5 5 9-11" stroke="#059669" stroke-width="4"/><path d="M156 55h43m-43 26h35m-35 26h27"/>'+
  '<circle cx="232" cy="98" r="38" fill="#ffd898"/><path d="M232 73v25l15 8" stroke-width="4"/><path d="M225 51h14m-7 0v9m28 12 7-7"/>'],
mapping:['#d9f5ed','#087d77',
  '<ellipse cx="113" cy="81" rx="34" ry="65" fill="#ffffff80"/><ellipse cx="257" cy="81" rx="34" ry="65" fill="#ffffff80"/>'+
  '<path d="M122 43L245 81M122 81L245 43M122 119L245 119"/>'+
  '<path fill="currentColor" d="M235 73L245 81L232 82ZM232 42L245 43L235 51ZM234 115L245 119L234 123Z"/>'+
  [43,81,119].map(y=>'<circle cx="113" cy="'+y+'" r="6" fill="#12cda8"/><circle cx="257" cy="'+y+'" r="6" fill="#ffc146"/>').join('')],
surface:['#eeeaff','#7141d9',surfaceGrid()],
graph:['#e3efff','#1d58da','<path d="M64 116H315M183 18V146M309 112L315 116L309 120M178 25L183 18L188 25" stroke-width="1.4"/><path d="M100 18 Q183 224 266 18" stroke-width="4"/><path d="M127 116V74H183M239 116V74H183" stroke-dasharray="4 5" stroke-width="1.3"/><circle cx="127" cy="74" r="6" fill="#2569ff" stroke="white"/><circle cx="239" cy="74" r="6" fill="#ff9e28" stroke="white"/><text x="260" y="73">f(x)</text>'],
circle:['#d9f5ed','#087d77','<circle cx="187" cy="80" r="62" fill="#ffffff70"/><path d="M158 25L131 107 242 109Z" fill="#2bd6b633"/><path d="M131 107L187 80 242 109" stroke-dasharray="4 4"/><path d="M151 46Q161 53 173 40" stroke="#ef9044" stroke-width="4"/><g fill="#087d77"><circle cx="131" cy="107" r="4"/><circle cx="242" cy="109" r="4"/><circle cx="158" cy="25" r="4"/><circle cx="187" cy="80" r="3"/></g><text x="183" y="73">O</text><text x="100" y="117">A</text><text x="256" y="120">B</text>'],
bars:['#efeaff','#6c46d7','<g stroke="none" fill="currentColor"><rect x="99" y="88" width="31" height="39" rx="4" opacity=".45"/><rect x="146" y="59" width="31" height="68" rx="4" opacity=".75"/><rect x="193" y="76" width="31" height="51" rx="4" opacity=".57"/><rect x="240" y="36" width="31" height="91" rx="4"/></g><path d="M77 33V128H299" stroke-width="1.6"/><path d="M115 73L161 44L209 61L255 21" stroke-width="2.6"/><g fill="white"><circle cx="115" cy="73" r="4"/><circle cx="161" cy="44" r="4"/><circle cx="209" cy="61" r="4"/><circle cx="255" cy="21" r="4"/></g>'],
sets:['#ffecdc','#b84a14','<circle cx="151" cy="82" r="57" fill="#ff96565e"/><circle cx="221" cy="82" r="57" fill="#ffbf4266"/><text x="123" y="88">A</text><text x="234" y="88">B</text>'],
tree:['#fce8f0','#b03676','<path d="M91 80L173 41 263 20M173 41L263 61M91 80L173 119 263 99M173 119L263 140"/><g fill="white">'+[[91,80],[173,41],[173,119],[263,20],[263,61],[263,99],[263,140]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="8"/>').join('')+'</g>'],
prism:['#ddf2fc','#1177b3','<path d="M115 48L206 64V143L115 122Z" fill="#84cfff99"/><path d="M206 64L260 30V105L206 143Z" fill="#379ada99"/><path d="M115 48L169 15L260 30L206 64Z" fill="#fff9"/><path d="M169 15V93L260 105M169 93L115 122" stroke-dasharray="4 5"/>'],
line:['#e9eeff','#4051ba','<path d="M48 92H322L314 87M322 92L314 97M112 83Q166 6 256 83L243 80M256 83L252 71"/><text x="99" y="116">−2</text><text x="179" y="116">0</text><text x="250" y="116">2</text>'],
slope:['#e3f6de','#287050','<path d="M82 124H298M131 140V17M90 24Q185 224 280 24M185 149L296 32"/><circle cx="232.5" cy="99" r="6" fill="#ec9940" stroke="white"/>'],
complex:['#fcf0cf','#9d640a','<path d="M68 122H310M111 139V17M111 122L251 37" /><path d="M251 37V122H111V37H251" stroke-dasharray="4 6"/><circle cx="251" cy="37" r="5" fill="currentColor"/><text x="197" y="29">a + bi</text>'],
balance:['#ebf4ff','#155cb5','<text x="105" y="77" style="font-size:32px">2x + 3 = 11</text><path d="M87 94H287L280 88M185 94L168 123H202Z"/>'],
tri:['#ffe4df','#bf4336','<path d="M70 121L125 55L169 121Z" fill="#ffab8380"/><path d="M184 121L265 24L330 121Z" fill="#ff947080"/>'],
bell:['#e2eaff','#3d51cb','<path d="M63 123C156 123 138 25 185 25S214 123 308 123Z" fill="#829bff8c"/><path d="M185 25V123" stroke-dasharray="5 5"/><text x="179" y="145">μ</text>']
};

// Horizontal drags and keyboard arrows rotate the knot. Shift retains the torus view.
(() => {
  const mesh=document.getElementById('mesh');
  let tilt=0,angle=0,lastX,pending,drawKnot,ring=false;
  function draw(){
    if(ring)torus(tilt);
    else {
      if(!drawKnot)drawKnot=createKnot();
      drawKnot(mesh,angle);
    }
  }
  function rotate(change){
    if(ring)tilt=Math.min(.28,Math.max(-.95,tilt+change));
    else angle=(angle+change)%(Math.PI*2);
    if(!pending)pending=requestAnimationFrame(()=>{draw();pending=0});
  }
  mesh.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    ring=e.shiftKey;
    mesh.classList.add('spinning');
    draw();
    mesh.setPointerCapture(e.pointerId);
    lastX=e.clientX;
  };
  mesh.onpointermove=e=>{
    if(!mesh.hasPointerCapture(e.pointerId)||!e.isPrimary)return;
    rotate((e.clientX-lastX)/Math.min(145,mesh.clientWidth/3));
    lastX=e.clientX;
  };
  const restore=()=>mesh.classList.remove('spinning');
  mesh.onblur=mesh.onpointercancel=mesh.onlostpointercapture=restore;
  mesh.onkeydown=e=>{
    if(e.key==='Escape'){restore();mesh.blur();return}
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();
    ring=e.shiftKey;
    mesh.classList.add('spinning');
    rotate(e.key==='Home'?-(ring?tilt:angle):e.key==='ArrowLeft'?-.13:.13);
  };
})();
