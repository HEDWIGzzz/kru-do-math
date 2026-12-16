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
torus();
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
const drawings={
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

// Allow the ring to tilt without intercepting vertical page scrolling on touch screens.
(() => {
  const mesh = document.getElementById('mesh');
  let tilt = 0, lastX, pending;
  function rotate(change) {
    tilt = Math.min(.28, Math.max(-.95, tilt + change));
    if (!pending) pending = requestAnimationFrame(() => { torus(tilt); pending = 0; });
  }
  mesh.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    mesh.setPointerCapture(e.pointerId);
    lastX = e.clientX;
  };
  mesh.onpointermove = e => {
    if (!mesh.hasPointerCapture(e.pointerId) || !e.isPrimary) return;
    rotate((e.clientX - lastX) / 145);
    lastX = e.clientX;
  };
  mesh.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight','Home'].includes(e.key)) return;
    e.preventDefault();
    rotate(e.key === 'Home' ? -tilt : e.key === 'ArrowLeft' ? -.1 : .1);
  };
})();
