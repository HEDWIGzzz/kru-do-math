// Pure catalog rules shared by the public index, teacher drafts and regression tests.
const Catalog = (() => {
  const localMedia=/^(media-linear-systems\.html|media-pyramid-cone-sphere\.html|media-probability\.html|media-trigonometry\.html|media-statistics\.html|media-parallel-lines\.html|media-geometric-reasoning\.html|media-factoring-quadratic\.html|media-functions\.html|media-graph-practice\.html\?mode=student|media-congruence\.html|media-circle\.html|media-complex\.html|media-complex-lab\.html|media-quiz\.html)$/;
  const types = ['สื่อโต้ตอบ','สไลด์','วิดีโอ','เอกสาร','ใบงานออนไลน์','ใบงาน PDF','แบบทดสอบ'];
  const covers = { decimalParts:"เศษส่วนและทศนิยม",ratioParts:"แผนภาพอัตราส่วน", intersect:'กราฟเส้นตรงตัดกัน',solids:'กรวยและทรงกลม',dice:'ลูกเต๋า',rightAngle:'สามเหลี่ยมมุมฉาก', dotPlot:'แผนภาพจุด',parallel:'เส้นขนาน',compass:'วงเวียน',tiles:'แผ่นพีชคณิต', congruent:'สามเหลี่ยมเท่ากัน',inverse:'กราฟผกผัน',piecewise:'กราฟแบ่งช่วง',roots:'รากที่หก',quiz:'แบบทดสอบ', mapping:'การจับคู่', surface:'พื้นผิว', graph:'กราฟ', circle:'วงกลม', bars:'สถิติ', sets:'เซต', tree:'แผนภาพ',
    prism:'รูปทรง 3 มิติ', line:'เส้นจำนวน', slope:'เส้นสัมผัส', complex:'ระนาบ',
    balance:'สมการ', tri:'สามเหลี่ยม', bell:'โค้งปกติ' };
  const kind = r => r.type.startsWith('ใบงาน') || r.type === 'แบบทดสอบ' ? 2 : 1;
  const subject = s => s.course===3 ? 'คณิตรวม' : s.course === 1 ? 'คณิตพื้นฐาน' : 'คณิตเพิ่มเติม';
  // Shared metadata for chapter order, local links, covers and Google Sheets.
  // Each entry stores grade, term, course, chapter, unit, slug, illustration and badge.
  const lessons = {
    "m2-pythagoras": [2, 1, 1, 1, "ทฤษฎีบทพีทาโกรัส", "pythagoras", "mathPythagoras", "สำรวจ • ทายคำตอบ • สรุป"],
    "m2-basic-real-numbers": [2, 1, 1, 2, "ความรู้เบื้องต้นเกี่ยวกับจำนวนจริง", "basic-real-numbers", "mathBasicRealNumbers", "สำรวจ • ทายคำตอบ • สรุป"],
    "m2-prism-cylinder": [2, 1, 1, 3, "ปริซึมและทรงกระบอก", "prism-cylinder", "mathPrismCylinder", "โต้ตอบ 3 มิติ"],
    "m2-transformations": [2, 1, 1, 4, "การแปลงทางเรขาคณิต", "transformations", "mathTransformations", "สำรวจ • ทายคำตอบ • สรุป"],
    "m2-exponents": [2, 1, 1, 5, "สมบัติของเลขยกกำลัง", "exponents", "mathExponents", "สำรวจ • ทายคำตอบ • สรุป"],
    "m2-polynomials": [2, 1, 1, 6, "พหุนาม", "polynomials", "mathPolynomials", "สำรวจ • ทายคำตอบ • สรุป"],
    "m3-linear-inequalities": [3, 1, 1, 1, "อสมการเชิงเส้นตัวแปรเดียว", "linear-inequalities", "mathLinearInequalities", "สำรวจ • ทายคำตอบ • สรุป"],
    "m3-higher-factoring": [3, 1, 1, 2, "การแยกตัวประกอบของพหุนามที่มีดีกรีสูงกว่าสอง", "higher-factoring", "mathHigherFactoring", "สำรวจ • ทายคำตอบ • สรุป"],
    "m3-quadratic-equations": [3, 1, 1, 3, "สมการกำลังสองตัวแปรเดียว", "quadratic-equations", "mathQuadraticEquations", "สำรวจ • ทายคำตอบ • สรุป"],
    "m3-similarity": [3, 1, 1, 4, "ความคล้าย", "similarity", "mathSimilarity", "สำรวจ • ทายคำตอบ • สรุป"],
    "m3-quadratic-functions": [3, 1, 1, 5, "กราฟของฟังก์ชันกำลังสอง", "quadratic-functions", "mathQuadraticFunctions", "สำรวจ • ทายคำตอบ • สรุป"],
    "m3-statistics-box-plot": [3, 1, 1, 6, "สถิติ (3)", "statistics-box-plot", "mathStatisticsBoxPlot", "สำรวจ • ทายคำตอบ • สรุป"],
    "m4-sets": [4, 1, 2, 1, "เซต", "sets", "mathSets", "สำรวจ • ทายคำตอบ • สรุป"],
    "m4-logic": [4, 1, 2, 2, "ตรรกศาสตร์", "logic", "mathLogic", "สำรวจ • ทายคำตอบ • สรุป"],
    "m4-advanced-real-numbers": [4, 1, 2, 3, "จำนวนจริง", "advanced-real-numbers", "mathAdvancedRealNumbers", "สำรวจ • ทายคำตอบ • สรุป"],
    "m4-expo-log": [4, 2, 2, 2, "ฟังก์ชันเอกซ์โพเนนเชียลและฟังก์ชันลอการิทึม", "expo-log", "mathExpoLog", "สำรวจ • ทายคำตอบ • สรุป"],
    "m4-analytic-conics": [4, 2, 2, 3, "เรขาคณิตวิเคราะห์และภาคตัดกรวย", "analytic-conics", "mathAnalyticConics", "สำรวจ • ทายคำตอบ • สรุป"],
    "m5-trig-functions": [5, 1, 2, 1, "ฟังก์ชันตรีโกณมิติ", "trig-functions", "mathTrigFunctions", "สำรวจ • ทายคำตอบ • สรุป"],
    "m5-matrices": [5, 1, 2, 2, "เมทริกซ์", "matrices", "mathMatrices", "สำรวจ • ทายคำตอบ • สรุป"],
    "m5-vectors": [5, 1, 2, 3, "เวกเตอร์ในสามมิติ", "vectors", "mathVectors", "โต้ตอบ 3 มิติ"],
    "m5-counting": [5, 2, 2, 2, "หลักการนับเบื้องต้น", "counting", "mathCounting", "สำรวจ • ทายคำตอบ • สรุป"],
    "m5-advanced-probability": [5, 2, 2, 3, "ความน่าจะเป็น", "advanced-probability", "mathAdvancedProbability", "สำรวจ • ทายคำตอบ • สรุป"],
    "m6-sequences-series": [6, 1, 2, 1, "ลำดับและอนุกรม", "sequences-series", "mathSequencesSeries", "สำรวจ • ทายคำตอบ • สรุป"],
    "m6-calculus": [6, 1, 2, 2, "แคลคูลัสเบื้องต้น", "calculus", "mathCalculus", "สำรวจ • ทายคำตอบ • สรุป"],
    "m6-statistics-intro": [6, 2, 2, 1, "ความหมายของสถิติศาสตร์และข้อมูล", "statistics-intro", "mathStatisticsIntro", "สำรวจ • ทายคำตอบ • สรุป"],
    "m6-qualitative-data": [6, 2, 2, 2, "การวิเคราะห์และนำเสนอข้อมูลเชิงคุณภาพ", "qualitative-data", "mathQualitativeData", "สำรวจ • ทายคำตอบ • สรุป"],
    "m6-quantitative-data": [6, 2, 2, 3, "การวิเคราะห์และนำเสนอข้อมูลเชิงปริมาณ", "quantitative-data", "mathQuantitativeData", "สำรวจ • ทายคำตอบ • สรุป"],
    "m6-random-variables": [6, 2, 2, 4, "ตัวแปรสุ่มและการแจกแจงความน่าจะเป็น", "random-variables", "mathRandomVariables", "สำรวจ • ทายคำตอบ • สรุป"]
  };
  const chapterMap = new Map();
  const lessonLinks = new Set();
  for (const [id,record] of Object.entries(lessons)) {
    const [grade,term,course,number,unit,slug,art] = record;
    chapterMap.set(id,{grade,term,course,number});
    lessonLinks.add('media-'+slug+'.html');
    covers[art]=unit;
  }
  const priorChapters = {
    2: ['m2-statistics','m2-congruence','m2-parallel-lines','m2-geometric-reasoning','m2-factoring-quadratic'],
    3: ['m3-linear-systems','m3-circle','m3-pyramid-cone-sphere','m3-probability','m3-trigonometry'],
    5: ['m5-complex']
  };
  for (const [grade,ids] of Object.entries(priorChapters)) {
    ids.forEach((id,i)=>chapterMap.set(id,{grade:Number(grade),term:2,course:grade==='5'?2:1,number:i+1}));
  }
  // Primary codes are distinct from legacy numeric secondary grades.
  const primary = {
    "p1-01": ["p1", 1, 1, 1, "จำนวนนับ 1 ถึง 10 และ 0", "p1-01-numbers-0-to-10.html", "line", "เก็บดาวได้ 3 ดวง", "1 2 3"],
    "p1-02": ["p1", 1, 1, 2, "การบวกผลบวกไม่เกิน 10", "p1-02-addition-within-10.html", "line", "เก็บดาวได้ 3 ดวง", "3 + 4"],
    "p1-03": ["p1", 1, 1, 3, "การลบตัวตั้งไม่เกิน 10", "p1-03-subtraction-within-10.html", "line", "เก็บดาวได้ 3 ดวง", "8 − 3"],
    "p1-04": ["p1", 1, 1, 4, "จำนวนนับ 11 ถึง 20", "p1-04-numbers-11-to-20.html", "line", "เก็บดาวได้ 3 ดวง", "10 + 6"],
    "p1-05": ["p1", 1, 1, 5, "การบวก การลบไม่เกิน 20", "p1-05-add-sub-within-20.html", "line", "เก็บดาวได้ 3 ดวง", "9 + 8"],
    "p1-06": ["p1", 1, 1, 6, "แผนภูมิรูปภาพ", "p1-06-pictogram.html", "bars", "เก็บดาวได้ 3 ดวง", "★★★"],
    "p1-07": ["p1", 1, 1, 7, "การวัดน้ำหนัก", "p1-07-weight.html", "balance", "เก็บดาวได้ 3 ดวง", "1 kg"],
    "p1-08": ["p1", 2, 1, 8, "การบอกตำแหน่งและอันดับที่", "p1-08-position-ordinal.html", "line", "เก็บดาวได้ 3 ดวง", "1 2 3"],
    "p1-09": ["p1", 2, 1, 9, "รูปเรขาคณิต", "p1-09-geometry.html", "line", "เก็บดาวได้ 3 ดวง", "△ □ ○"],
    "p1-10": ["p1", 2, 1, 10, "จำนวนนับ 21 ถึง 100", "p1-10-numbers-21-to-100.html", "line", "เก็บดาวได้ 3 ดวง", "50 + 4"],
    "p1-11": ["p1", 2, 1, 11, "การวัดความยาว", "p1-11-length.html", "line", "เก็บดาวได้ 3 ดวง", "10 cm"],
    "p1-12": ["p1", 2, 1, 12, "การบวกที่ผลบวกไม่เกิน 100", "p1-12-addition-within-100.html", "line", "เก็บดาวได้ 3 ดวง", "36 + 12"],
    "p1-13": ["p1", 2, 1, 13, "การลบจำนวนที่ตัวตั้งไม่เกิน 100", "p1-13-subtraction-within-100.html", "line", "เก็บดาวได้ 3 ดวง", "79 − 25"],
    "p1-14": ["p1", 2, 1, 14, "โจทย์ปัญหาการบวกและโจทย์ปัญหาการลบ", "p1-14-word-problems.html", "line", "เก็บดาวได้ 3 ดวง", "6 + ?"],
    "p2-01": ["p2", 1, 1, 1, "จำนวนนับไม่เกิน 1,000 และ 0", "p2-01-numbers-1000.html", "line", "เก็บดาวได้ 3 ดวง", "100"],
    "p2-02": ["p2", 1, 1, 2, "การบวกและการลบจำนวนนับไม่เกิน 1,000", "p2-02-add-sub-1000.html", "line", "เก็บดาวได้ 3 ดวง", "315 − 28"],
    "p2-03": ["p2", 1, 1, 3, "การวัดความยาว", "p2-03-length.html", "line", "เก็บดาวได้ 3 ดวง", "1 m"],
    "p2-04": ["p2", 1, 1, 4, "การวัดน้ำหนัก", "p2-04-weight.html", "balance", "เก็บดาวได้ 3 ดวง", "1 kg"],
    "p2-05": ["p2", 1, 1, 5, "การคูณ", "p2-05-multiplication.html", "line", "เก็บดาวได้ 3 ดวง", "3 × 4"],
    "p2-06": ["p2", 2, 1, 6, "การหาร", "p2-06-division.html", "line", "เก็บดาวได้ 3 ดวง", "12 ÷ 3"],
    "p2-07": ["p2", 2, 1, 7, "เวลา", "p2-07-time.html", "circle", "เก็บดาวได้ 3 ดวง", "10:30"],
    "p2-08": ["p2", 2, 1, 8, "การวัดปริมาตร", "p2-08-volume.html", "prism", "เก็บดาวได้ 3 ดวง", "1 L"],
    "p2-09": ["p2", 2, 1, 9, "รูปเรขาคณิต", "p2-09-geometry.html", "line", "เก็บดาวได้ 3 ดวง", "△ □ ○"],
    "p2-10": ["p2", 2, 1, 10, "การบวก ลบ คูณ หารระคน", "p2-10-mixed-operations.html", "line", "เก็บดาวได้ 3 ดวง", "2 × (3 + 4)"],
    "p2-11": ["p2", 2, 1, 11, "แผนภูมิรูปภาพ", "p2-11-pictogram.html", "bars", "เก็บดาวได้ 3 ดวง", "★★★★"],
    "p3-01": ["p3", 1, 1, 1, "จำนวนนับไม่เกิน 100,000", "p3-01-numbers-100000.html", "line", "เก็บดาวได้ 3 ดวง", "10,000"],
    "p3-02": ["p3", 1, 1, 2, "การบวกและการลบจำนวนนับไม่เกิน 100,000", "p3-02-add-sub-100000.html", "line", "เก็บดาวได้ 3 ดวง", "42,000"],
    "p3-03": ["p3", 1, 1, 3, "เวลา", "p3-03-time.html", "circle", "เก็บดาวได้ 3 ดวง", "09:30"],
    "p3-04": ["p3", 1, 1, 4, "รูปเรขาคณิต", "p3-04-geometry.html", "line", "เก็บดาวได้ 3 ดวง", "◇"],
    "p3-05": ["p3", 1, 1, 5, "แผนภูมิรูปภาพและตารางทางเดียว", "p3-05-pictogram-table.html", "bars", "เก็บดาวได้ 3 ดวง", "★★★"],
    "p3-06": ["p3", 1, 1, 6, "เศษส่วน", "p3-06-fractions.html", "tiles", "เก็บดาวได้ 3 ดวง", "3/4"],
    "p3-07": ["p3", 1, 1, 7, "การคูณ", "p3-07-multiplication.html", "line", "เก็บดาวได้ 3 ดวง", "13 × 3"],
    "p3-08": ["p3", 2, 1, 8, "การหาร", "p3-08-division.html", "line", "เก็บดาวได้ 3 ดวง", "36 ÷ 4"],
    "p3-09": ["p3", 2, 1, 9, "การวัดความยาว", "p3-09-length.html", "line", "เก็บดาวได้ 3 ดวง", "100 cm"],
    "p3-10": ["p3", 2, 1, 10, "การวัดน้ำหนัก", "p3-10-weight.html", "balance", "เก็บดาวได้ 3 ดวง", "1,000 g"],
    "p3-11": ["p3", 2, 1, 11, "การวัดปริมาตร", "p3-11-volume.html", "prism", "เก็บดาวได้ 3 ดวง", "1,000 ml"],
    "p3-12": ["p3", 2, 1, 12, "เงินและบันทึกรายรับรายจ่าย", "p3-12-money.html", "line", "เก็บดาวได้ 3 ดวง", "฿ 50"],
    "p3-13": ["p3", 2, 1, 13, "การบวก ลบ คูณ หารระคน", "p3-13-mixed-operations.html", "line", "เก็บดาวได้ 3 ดวง", "8 + 3 × 2"],
    "p4-01": ["p4", 1, 1, 1, "จำนวนนับที่มากกว่า 100,000", "p4-01-numbers-over-100k.html", "line", "เก็บดาวได้ 3 ดวง", "100,000"],
    "p4-02": ["p4", 1, 1, 2, "การบวกและการลบจำนวนนับที่มากกว่า 100,000", "p4-02-add-sub-over-100k.html", "line", "เก็บดาวได้ 3 ดวง", "250,000"],
    "p4-03": ["p4", 1, 1, 3, "การคูณและการหาร", "p4-03-mul-div.html", "line", "เก็บดาวได้ 3 ดวง", "24 × 12"],
    "p4-04": ["p4", 1, 1, 4, "การบวก ลบ คูณ หารจำนวนนับ", "p4-04-mixed-operations.html", "line", "เก็บดาวได้ 3 ดวง", "8 ÷ (2 + 2)"],
    "p4-05": ["p4", 1, 1, 5, "เวลา", "p4-05-time.html", "circle", "เก็บดาวได้ 3 ดวง", "13:45"],
    "p4-06": ["p4", 2, 1, 6, "เศษส่วน", "p4-06-fractions.html", "tiles", "เก็บดาวได้ 3 ดวง", "2/5 + 1/5"],
    "p4-07": ["p4", 2, 1, 7, "ทศนิยม", "p4-07-decimals.html", "line", "เก็บดาวได้ 3 ดวง", "0.25"],
    "p4-08": ["p4", 2, 1, 8, "มุม", "p4-08-angles.html", "rightAngle", "เก็บดาวได้ 3 ดวง", "90°"],
    "p4-09": ["p4", 2, 1, 9, "รูปสี่เหลี่ยมมุมฉาก", "p4-09-rectangles.html", "tiles", "เก็บดาวได้ 3 ดวง", "4 × 6"],
    "p4-10": ["p4", 2, 1, 10, "การนำเสนอข้อมูล", "p4-10-data-presentation.html", "bars", "เก็บดาวได้ 3 ดวง", "▂ ▅ ▇"],
    "p5-01": ["p5", 1, 1, 1, "เศษส่วน", "p5-01-fractions.html", "tiles", "เก็บดาวได้ 3 ดวง", "1/2 + 1/4"],
    "p5-02": ["p5", 1, 1, 2, "ทศนิยม", "p5-02-decimals.html", "line", "เก็บดาวได้ 3 ดวง", "1.5 × 3"],
    "p5-03": ["p5", 1, 1, 3, "การนำเสนอข้อมูล", "p5-03-data-presentation.html", "bars", "เก็บดาวได้ 3 ดวง", "▂ ▅ ▇"],
    "p5-04": ["p5", 2, 1, 4, "บัญญัติไตรยางศ์", "p5-04-rule-of-three.html", "line", "เก็บดาวได้ 3 ดวง", "2 : 5"],
    "p5-05": ["p5", 2, 1, 5, "ร้อยละ", "p5-05-percentage.html", "line", "เก็บดาวได้ 3 ดวง", "25%"],
    "p5-06": ["p5", 2, 1, 6, "เส้นขนาน", "p5-06-parallel-lines.html", "parallel", "เก็บดาวได้ 3 ดวง", "∥"],
    "p5-07": ["p5", 2, 1, 7, "รูปสี่เหลี่ยม", "p5-07-quadrilaterals.html", "tiles", "เก็บดาวได้ 3 ดวง", "▱"],
    "p5-08": ["p5", 2, 1, 8, "ปริมาตรและความจุของทรงสี่เหลี่ยมมุมฉาก", "p5-08-volume.html", "prism", "เก็บดาวได้ 3 ดวง", "3 × 4 × 5"],
    "p6-01": ["p6", 1, 1, 1, "ห.ร.ม. และ ค.ร.น.", "p6-01-gcd-lcm.html", "line", "เก็บดาวได้ 3 ดวง", "12 • 18"],
    "p6-02": ["p6", 1, 1, 2, "เศษส่วน", "p6-02-fractions.html", "tiles", "เก็บดาวได้ 3 ดวง", "1/2 ÷ 3"],
    "p6-03": ["p6", 1, 1, 3, "ทศนิยม", "p6-03-decimals.html", "line", "เก็บดาวได้ 3 ดวง", "4 ÷ 0.5"],
    "p6-04": ["p6", 1, 1, 4, "ร้อยละและอัตราส่วน", "p6-04-percentage-ratio.html", "line", "เก็บดาวได้ 3 ดวง", "3 : 4"],
    "p6-05": ["p6", 1, 1, 5, "แบบรูป", "p6-05-patterns.html", "line", "เก็บดาวได้ 3 ดวง", "2 4 8 …"],
    "p6-06": ["p6", 2, 1, 6, "รูปสามเหลี่ยม", "p6-06-triangles.html", "tri", "เก็บดาวได้ 3 ดวง", "△"],
    "p6-07": ["p6", 2, 1, 7, "รูปหลายเหลี่ยม", "p6-07-polygons.html", "tiles", "เก็บดาวได้ 3 ดวง", "⬡"],
    "p6-08": ["p6", 2, 1, 8, "วงกลม", "p6-08-circles.html", "circle", "เก็บดาวได้ 3 ดวง", "2πr"],
    "p6-09": ["p6", 2, 1, 9, "รูปเรขาคณิตสามมิติ", "p6-09-3d-shapes.html", "prism", "เก็บดาวได้ 3 ดวง", "3D"],
    "p6-10": ["p6", 2, 1, 10, "การนำเสนอข้อมูล", "p6-10-data-presentation.html", "bars", "เก็บดาวได้ 3 ดวง", "75%"]
  };
  // Self-contained chapters use the original filenames from the teaching packs.
  const standalone = {
    ...primary,
    "m1-t1-01": [1, 1, 1, 1, "จำนวนเต็ม", "m1-t1-01-integers.html", "line", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t1-02": [1, 1, 1, 2, "การสร้างทางเรขาคณิต", "m1-t1-02-geometric-constructions.html", "compass", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t1-03": [1, 1, 1, 3, "เลขยกกำลัง", "m1-t1-03-exponents.html", "mathExponents", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t1-04": [1, 1, 1, 4, "ทศนิยมและเศษส่วน", "m1-t1-04-decimals-fractions.html", "decimalParts", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t1-05": [1, 1, 1, 5, "รูปเรขาคณิต 2 มิติและ 3 มิติ", "m1-t1-05-shapes-2d-3d.html", "solids", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t2-01": [1, 2, 1, 1, "สมการเชิงเส้นตัวแปรเดียว", "m1-t2-01-linear-equations.html", "balance", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t2-02": [1, 2, 1, 2, "อัตราส่วน สัดส่วน และร้อยละ", "m1-t2-02-ratio-proportion-percent.html", "ratioParts", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t2-03": [1, 2, 1, 3, "กราฟและความสัมพันธ์เชิงเส้น", "m1-t2-03-linear-graphs.html", "intersect", "3 ขั้น • เก็บดาวได้ 3 ดวง"],
    "m1-t2-04": [1, 2, 1, 4, "สถิติ (1)", "m1-t2-04-statistics-1.html", "dotPlot", "3 ขั้น • เก็บดาวได้ 3 ดวง"]
  };
  for(const [id,[grade,term,course,number,,url]] of Object.entries(standalone)){
    chapterMap.set(id,{grade,term,course,number});
    lessonLinks.add(url);
  }
  const grades=[0,'p1','p2','p3','p4','p5','p6',1,2,3,4,5,6];
  const gradeName=g=>typeof g==='string'?'ป.'+g[1]:g?'ม.'+g:'รวมระดับ';
  const gradeOptions=Object.fromEntries(grades.map(g=>[g,gradeName(g)]));
  const parseGrade=value=>grades.find(g=>String(g)===String(value))||0;
  function chapter(s) {
    const entry=chapterMap.get(s.id);
    return entry && entry.grade===s.grade && entry.term===s.term && entry.course===s.course ? entry.number : 0;
  }
  const chapterLabel = s => chapter(s) ? 'บทที่ '+chapter(s) : '';
  function sequence(sets) {
    // Respect pins and custom units. Sort curriculum slots independently for each grade.
    const result=sets.slice(), groups=new Map();
    sets.forEach((s,i)=>{
      if (s.pinned || !chapter(s)) return;
      if (!groups.has(s.grade)) groups.set(s.grade,[]);
      groups.get(s.grade).push(i);
    });
    for (const positions of groups.values()) {
      const sorted=positions.map(i=>sets[i]).sort((a,b)=>a.term-b.term || chapter(a)-chapter(b));
      positions.forEach((position,i)=>{result[position]=sorted[i]});
    }
    return result;
  }
  const path = s => !s.grade ? 'รวมระดับ · คณิตศาสตร์มัธยม' : gradeName(s.grade)+' · เทอม '+s.term+' · '+subject(s)+(chapter(s)?' · '+chapterLabel(s):'');
  const norm = s => s.normalize('NFC').toLowerCase().replace(/[.\s–-]/g,'');
  const validName = s => typeof s === 'string' && s.trim() && s.length <= 120;
  const validTags = s => s === undefined || typeof s === 'string' && s.length <= 250;

  const optionalText = (v,max) => v === undefined || typeof v === 'string' && v.length<=max;

  // Count distinct topics, never individual activities. A topic with 3 media is still 1 set.
  function gradeCounts(sets,tab=0) {
    const counts=Array(7).fill(0);
    for (const s of sets) {
      if (tab && !s.resources.some(r=>kind(r)===tab)) continue;
      counts[0]++;
      if (s.grade) counts[s.grade]=(counts[s.grade]||0)+1;
    }
    return counts;
  }
  // Normalize links copied during the transition to the view parameter.
  const previousLinks = new Map([
    ['3d-function.html?view=mapping&activity=mapping', '3d-function.html?view=mapping'],
    ['3d-function.html?view=3d&activity=surface', '3d-function.html?view=3d']
  ]);
  const destination=url=>globalThis.KruM2?.link(url) || previousLinks.get(url) || url;

  function shareURL(base,s,r) {
    if (r) return new URL(destination(r.url),base).href;
    const url=new URL('./',base);
    url.searchParams.set('set',s.id);
    return url.href;
  }

  function validUrl(url) {
    if (typeof url !== 'string' || !url || /[\x00-\x20\\]/.test(url)) return false;
    if (lessonLinks.has(url) || localMedia.test(url)) return true;
    if (/^3d-function\.html\?view=(vertical|mapping|3d)$/.test(destination(url))) return true;
    if (/^(3d-function\.html(\?activity=(graph|mapping|surface))?|worksheet\.html\?mode=student)$/.test(url)) return true;
    if (/^materials\/[\p{L}\p{M}0-9_/-]+\.pdf$/iu.test(url)) return true;
    try {
      const parsed = new URL(url);
      return /^https:\/\//i.test(url) && parsed.protocol === 'https:' && !parsed.username && !parsed.password;
    } catch {return false;}
  }

  function validate(sets) {
    if (!Array.isArray(sets)) throw Error('รูปแบบคลังไม่ถูกต้อง');
    const ids = new Set();
    for (const s of sets) {
      if (!s || typeof s.id !== 'string' || !/^[a-z0-9-]{1,70}$/.test(s.id) || ids.has(s.id))
        throw Error('รหัสชุดการเรียนรู้ไม่ถูกต้องหรือซ้ำกัน');
      ids.add(s.id);
      if (!optionalText(s.description,160) || !validName(s.name) || !validTags(s.tags) || (!(s.grade===0 && s.term===0 && s.course===3) && (!s.grade || !grades.includes(s.grade) ||
          ![1,2].includes(s.term) || ![1,2].includes(s.course))) || !Object.hasOwn(covers,s.cover))
        throw Error('ตรวจชื่อชุด ระดับชั้น เทอม วิชา และภาพปก');
      if (!Array.isArray(s.resources) || !s.resources.length) throw Error('เพิ่มอย่างน้อย 1 รายการ');
      const links = new Set();
      for (const r of s.resources) {
        if (!optionalText(r.description,160) || !optionalText(r.badge,60) ||
            !validName(r.name) || !validTags(r.tags) || !types.includes(r.type) ||
            (r.cover !== undefined && !Object.hasOwn(covers,r.cover))) throw Error('ตรวจชื่อและประเภทของสื่อ');
        if (!validUrl(r.url)) throw Error('ตรวจลิงก์ของ “'+r.name+'” ใช้ลิงก์ https หรือไฟล์ในคลัง');
        if (links.has(destination(r.url))) throw Error('มีลิงก์ซ้ำในชุดเดียวกัน');
        links.add(destination(r.url));
      }
    }
    return sets;
  }

  function filter(sets, {grade,term,course,tab=0,bookmarks,query='',order=0}) {
    const words = query.trim().split(/\s+/).map(norm);
    const results = [];
    for (const s of sets) {
      if ((grade && s.grade!==grade) || (term && s.term!==term) || (course && s.course!==course)
          || (bookmarks && !bookmarks.has(s.id))) continue;
      for (const r of s.resources) {
        if (tab && kind(r)!==tab) continue;
        const text = norm([s.name,path(s),s.tags,s.description,r.name,r.type,r.tags,r.description,r.badge].join(' '));
        if (!words.every(w => text.includes(w))) continue;
        results.push({s, r:tab ? r : null});
        if (!tab) break;
      }
    }
    if (order===1) results.sort((a,b)=>(grades.indexOf(a.s.grade)||13)-(grades.indexOf(b.s.grade)||13) || a.s.term-b.s.term || a.s.course-b.s.course);
    if (order===2) results.sort((a,b)=>(a.r||a.s).name.localeCompare((b.r||b.s).name,'th'));
    return results;
  }

  // Publish only one selected draft, preserving any unrelated changes in the live file.
  function combine(current,draft) {
    const original = current.find(s=>s.id===draft.item.id) || null;
    if (JSON.stringify(original)!==JSON.stringify(draft.base))
      throw Error('ชุดนี้มีการเปลี่ยนแปลงบนเว็บแล้ว กรุณาเปิดฉบับล่าสุดเพื่อตรวจทานอีกครั้ง');
    return sequence(validate([draft.item,...current.filter(s=>s.id!==draft.item.id)]));
  }
  return {primary,standalone,grades,gradeName,gradeOptions,parseGrade,types,covers,lessons,kind,subject,path,chapterLabel,sequence,validate,validUrl,filter,combine,gradeCounts,destination,shareURL};
})();
