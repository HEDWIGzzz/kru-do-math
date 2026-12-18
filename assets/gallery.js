// Each key is a catalog cover. Other covers use the existing SVG illustrations.
const Gallery = (()=>{
const images={
  "graph": [
    "graph",
    "b"
  ],
  "mathPythagoras": [
    "pyth",
    "o"
  ],
  "mathBasicRealNumbers": [
    "real",
    "g"
  ],
  "mathPrismCylinder": [
    "prisms",
    "b"
  ],
  "mathTransformations": [
    "transform",
    "v"
  ],
  "mathExponents": [
    "exp",
    "v"
  ],
  "mathPolynomials": [
    "poly",
    "b"
  ],
  "dotPlot": [
    "stats",
    "o"
  ],
  "congruent": [
    "congruent",
    "g"
  ],
  "parallel": [
    "parallel",
    "g"
  ],
  "compass": [
    "proof",
    "o"
  ],
  "tiles": [
    "fact",
    "g"
  ],
  "mathLinearInequalities": [
    "ineq",
    "v"
  ],
  "mathHigherFactoring": [
    "high",
    "b"
  ],
  "mathQuadraticEquations": [
    "quad",
    "v"
  ],
  "mathSimilarity": [
    "similar",
    "o"
  ],
  "mathQuadraticFunctions": [
    "curve",
    "b"
  ],
  "mathStatisticsBoxPlot": [
    "boxplot",
    "v"
  ],
  "intersect": [
    "linear",
    "b"
  ],
  "circle": [
    "circle",
    "o"
  ],
  "solids": [
    "solids",
    "g"
  ],
  "dice": [
    "dice",
    "v"
  ],
  "rightAngle": [
    "trig",
    "o"
  ],
  "mathSets": [
    "sets",
    "b"
  ],
  "mathLogic": [
    "logic",
    "b"
  ],
  "mathAdvancedRealNumbers": [
    "numbers",
    "o"
  ],
  "mathExpoLog": [
    "log",
    "b"
  ],
  "mathAnalyticConics": [
    "conics",
    "v"
  ],
  "mathTrigFunctions": [
    "wave",
    "b"
  ],
  "mathMatrices": [
    "matrix",
    "b"
  ],
  "mathVectors": [
    "vectors",
    "b"
  ],
  "complex": [
    "complex",
    "b"
  ],
  "mathCounting": [
    "count",
    "g"
  ],
  "mathAdvancedProbability": [
    "prob2",
    "v"
  ],
  "mathSequencesSeries": [
    "series",
    "v"
  ],
  "mathCalculus": [
    "calculus",
    "b"
  ],
  "mathStatisticsIntro": [
    "stats2",
    "g"
  ],
  "mathQualitativeData": [
    "pie",
    "b"
  ],
  "mathQuantitativeData": [
    "rv",
    "v"
  ],
  "mathRandomVariables": [
    "normal",
    "v"
  ],
  "quiz": [
    "quiz",
    "b"
  ],
  "mapping": [
    "sets",
    "g"
  ],
  "surface": [
    "graph",
    "b"
  ],
  "inverse": [
    "log",
    "o"
  ],
  "slope": [
    "paper",
    "b"
  ],
  "piecewise": [
    "paper",
    "v"
  ],
  "roots": [
    "complex2",
    "v"
  ]
};
const promoted=['graph','solids','dice','pyth','sets','vectors','circle','normal','count','wave','prisms','quiz'];
const summaries={
 graph:'ทดลองลากเส้นบนกราฟ จับคู่สมาชิก และหมุนดูพื้นผิว 3 มิติ',
 solids:'หมุนรูปทรงและปรับขนาด เพื่อดูพื้นที่ผิวและปริมาตร',
 dice:'ทดลองสุ่มผลลัพธ์ แล้วเทียบกับความน่าจะเป็นที่คำนวณได้',
 pyth:'ปรับด้านของสามเหลี่ยมมุมฉาก แล้วเทียบพื้นที่ของสี่เหลี่ยมทั้งสาม',
 sets:'สำรวจสมาชิกและการดำเนินการของเซตผ่านแผนภาพเวนน์',
 vectors:'เปลี่ยนองค์ประกอบของเวกเตอร์ แล้วหมุนแกนพิกัดเพื่อดูผล',
 circle:'ลากจุดบนวงกลมเพื่อสำรวจมุมและความยาวของคอร์ด',
 normal:'ปรับค่าตัวแปรแล้วดูว่ากราฟการแจกแจงเปลี่ยนไปอย่างไร',
 quiz:'ฝึกเองพร้อมคำใบ้ หรือเปิดสอบจับเวลาผ่านพื้นที่ครู'
};

// Chapter covers follow the book sequence. Hand-edited links and custom covers
// still fall back to the teacher's selected cover.
const chapterArt = {
  p1:'count add sub tens mixed stats weigh rank shapes hundred ruler add sub coins',
  p2:'hundred mixed ruler weigh times divide clock volume shapes mixed stats2',
  p3:'hundredK mixed clock shapes stats quarters times divide ruler weigh volume coins mixed',
  p4:'hundredK mixed divide mixed clock quarters decimal angle rect stats2',
  p5:'eighths decimal stats ratio percent parallel rect tiles',
  p6:'gcd eighths decimal percent sequence angle shapes circle tiles pie',
  'm1-t1':'coordinates proof exp quarters tiles',
  'm1-t2':'balance ratio linear stats'
};
const chapters = new Map();
for (const [book,names] of Object.entries(chapterArt)){
  names.split(' ').forEach((name,i)=>{
    const id=book+'-'+String(i+1).padStart(2,'0');
    chapters.set(id,[name,'bgvo'[i%4]]);
  });
}
function lookup(s,r){
  const first=s.resources?.[0];
  if(chapters.has(s.id) && first?.url?.startsWith(s.id+'-') && s.cover===first.cover &&
    (!r || (r.url===first.url && r.cover===s.cover))) return chapters.get(s.id);
  const key=r?.cover||s.cover;
  if(key==='graph' && r) return ['curve','b'];
  return Object.hasOwn(images,key)?images[key]:null;
}
function rank(s){
  if(s.pinned) return -1;
  if(chapters.has(s.id)) return promoted.length;
  const n=promoted.indexOf(lookup(s)?.[0]);
  return n<0?promoted.length:n;
}
return {lookup,rank,summaries};
})();
