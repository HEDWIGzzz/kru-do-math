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
    "v"
  ],
  "dice": [
    "dice",
    "g"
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

function lookup(s,r){
  const key=r?.cover||s.cover;
  if(key==='graph' && r) return ['curve','b'];
  return Object.hasOwn(images,key)?images[key]:null;
}
function rank(s){
  if(s.pinned) return -1;
  const n=promoted.indexOf(lookup(s)?.[0]);
  return n<0?promoted.length:n;
}
return {lookup,rank,summaries};
})();
