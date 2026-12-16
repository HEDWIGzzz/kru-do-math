// KRU DO MATH · paste into a script bound to a private spreadsheet.
// Set TEACHER_PIN in Script Properties, run setup(), then deploy as a Web App.
const COLUMNS = {
  resources: ['id','title','grade','term','subject','unit','type','url','description','tags','pinned','updatedAt'],
  submissions: ['timestamp','studentName','classRoom','studentNo','worksheetId','score','total','answersJson']
};
const SUBJECTS = ['คณิตพื้นฐาน','คณิตเพิ่มเติม','คณิตรวม'];
const TYPES = ['สื่อโต้ตอบ','สไลด์','วิดีโอ','เอกสาร','ใบงานออนไลน์','ใบงาน PDF','แบบทดสอบ'];
const KEYS = {'m4-functions-graph':['yes','no','yes','no','yes','no','yes','no','B','C']};
const STARTER = [
  ['vertical','กราฟและเส้นทดสอบแนวตั้ง','เลื่อนเส้นแนวตั้งเพื่อนับจุดตัด แล้วดูว่ากราฟใดเป็นฟังก์ชัน','พาราโบลา วงกลม จุดตัด'],
  ['mapping','แผนภาพการจับคู่','จับคู่สมาชิกของสองเซต แล้วดูว่าแบบใดเป็นฟังก์ชัน','คู่อันดับ เซต ลูกศร'],
  ['3d','พื้นผิว 3 มิติ','หมุนกราฟและเลื่อนจุดเพื่อดูว่าค่า x และ y ส่งผลต่อความสูง z อย่างไร','กราฟสามมิติ พิกัด'],
  ['worksheet','กราฟใดเป็นฟังก์ชัน','ทดลองเลื่อนเส้นทดสอบ ตอบคำถาม แล้วอ่านคำอธิบายรายข้อ','พาราโบลา วงกลม จุดตัด ฝึก ตรวจคำตอบ']
];

const MEDIA_ROWS = [
  ["media-functions", "ห้องเรียนฟังก์ชัน 3 มิติ", 4, 2, "คณิตพื้นฐาน", "ความสัมพันธ์และฟังก์ชัน", "สื่อโต้ตอบ", "media-functions.html", "ลากจุดบนกราฟ สำรวจฟังก์ชันผกผันผ่านเส้น y = x และทดลองฟังก์ชันประกอบ", "เชิงเส้น กำลังสอง ค่าสัมบูรณ์ เอกซ์โพเนนเชียล ลอการิทึม 3D", false],
  ["media-graph-practice", "กราฟใดเป็นฟังก์ชัน · ชุดที่ 2", 4, 2, "คณิตพื้นฐาน", "ความสัมพันธ์และฟังก์ชัน", "ใบงานออนไลน์", "media-graph-practice.html?mode=student", "เลื่อนเส้นทดสอบ สำรวจกราฟรูปตัว S และแยกจุดโปร่งกับจุดทึบบนกราฟแบ่งช่วง", "กราฟ จุดตัด ตรวจคำตอบ ใบงาน 2", false],
  ["media-statistics", "สำรวจข้อมูลและค่ากลาง", 2, 2, "คณิตพื้นฐาน", "สถิติ (2)", "สื่อโต้ตอบ", "media-statistics.html", "สร้างแผนภาพจุดและต้น–ใบ ปรับช่วงชั้นของฮิสโทแกรม แล้วดูว่าค่าผิดปกติเปลี่ยนค่าเฉลี่ยอย่างไร", "แผนภาพต้นใบ ค่าเฉลี่ย มัธยฐาน ฐานนิยม ความถี่ สถิติ2 ฮิสโตแกรม", false],
  ["media-congruence", "พิสูจน์ความเท่ากันทุกประการ", 2, 2, "คณิตพื้นฐาน", "ความเท่ากันทุกประการ", "สื่อโต้ตอบ", "media-congruence.html", "ทดลองทับรูป เปรียบเทียบด้านและมุม แล้วสรุปบนกระดานพิสูจน์ทีละขั้น", "เรขาคณิต สามเหลี่ยม ด้าน มุม 3D", false],
  ["media-parallel-lines", "เส้นขนานและมุม 3 มิติ", 2, 2, "คณิตพื้นฐาน", "เส้นขนาน", "สื่อโต้ตอบ", "media-parallel-lines.html", "ลากเส้นตัดเพื่อเปรียบเทียบมุมแย้งและมุมภายใน แล้วทดลองรวมมุมของสามเหลี่ยมให้ได้ 180°", "เรขาคณิต เส้นตรง มุมภายนอก มุมแย้ง Z F 3D", false],
  ["media-geometric-reasoning", "ฝึกสร้างรูปและพิสูจน์", 2, 2, "คณิตพื้นฐาน", "การให้เหตุผลทางเรขาคณิต", "สื่อโต้ตอบ", "media-geometric-reasoning.html", "ตรวจบทกลับด้วยตัวอย่างโต้แย้ง ใช้วงเวียนและสันตรงเสมือน แล้วฝึกพิสูจน์ทีละขั้น", "ประโยคเงื่อนไข ทฤษฎีบท สามเหลี่ยม สี่เหลี่ยม การสร้างทางเรขาคณิต", false],
  ["media-factoring-quadratic", "แยกตัวประกอบด้วยแบบจำลองพื้นที่", 2, 2, "คณิตพื้นฐาน", "การแยกตัวประกอบของพหุนามดีกรีสอง", "สื่อโต้ตอบ", "media-factoring-quadratic.html", "จัดแผ่นพีชคณิตเป็นรูปสี่เหลี่ยม แล้วใช้ความยาวด้านอธิบายกำลังสองสมบูรณ์และผลต่างของกำลังสอง", "ดึงตัวร่วม การแจกแจง สมบัติการแจกแจง พหุนามตัวแปรเดียว Algebra Tiles", false],
  ["media-linear-systems", "หาคำตอบจากจุดตัดของกราฟ", 3, 2, "คณิตพื้นฐาน", "ระบบสมการเชิงเส้นสองตัวแปร", "สื่อโต้ตอบ", "media-linear-systems.html", "ปรับสมการให้เส้นตรงตัดกัน ขนานกัน หรือทับกัน แล้วลองแก้โจทย์ด้วยวิธีแทนค่าและกำจัดตัวแปร", "กราฟ เส้นตรง จุดตัด แทนค่า กำจัดตัวแปร โจทย์ปัญหา", false],
  ["media-circle", "สำรวจทฤษฎีบทวงกลม", 3, 2, "คณิตพื้นฐาน", "วงกลม", "สื่อโต้ตอบ", "media-circle.html", "ขยับจุดบนวงกลม ทายขนาดของมุม แล้วเปิดดูเหตุผลทีละขั้น", "เส้นสัมผัส มุม คอร์ด ทฤษฎีบท 3D", false],
  ["media-pyramid-cone-sphere", "สำรวจพื้นที่ผิวและปริมาตร 3 มิติ", 3, 2, "คณิตพื้นฐาน", "พีระมิด กรวย และทรงกลม", "สื่อโต้ตอบ", "media-pyramid-cone-sphere.html", "หมุนและคลี่รูปเพื่อหาพื้นที่ผิว ทดลองเติมน้ำเทียบปริมาตรพีระมิดกับปริซึม และกรวยกับทรงกระบอก", "รูปคลี่ ทรงกลม 3D สูงเอียง ปริมาตร พื้นที่ผิว", false],
  ["media-probability", "จำลองการสุ่มและนับผลลัพธ์", 3, 2, "คณิตพื้นฐาน", "ความน่าจะเป็น", "สื่อโต้ตอบ", "media-probability.html", "โยนเหรียญ ทอดลูกเต๋า หรือหยิบลูกบอล แล้วเทียบความถี่ที่เกิดขึ้นกับความน่าจะเป็นตามทฤษฎี", "ปริภูมิตัวอย่าง แผนภาพต้นไม้ เหตุการณ์ ลูกเต๋า การทดลองสุ่ม", false],
  ["media-trigonometry", "วัดความสูงด้วยมุมเงยและมุมก้ม", 3, 2, "คณิตพื้นฐาน", "อัตราส่วนตรีโกณมิติ", "สื่อโต้ตอบ", "media-trigonometry.html", "ย่อขยายสามเหลี่ยมมุมฉากเพื่อดูว่าอัตราส่วนใดคงที่ แล้วใช้มุมเงยและมุมก้มคำนวณความสูงหรือระยะทาง", "sin cos tan ไซน์ โคไซน์ แทนเจนต์ มุมพิเศษ 30 45 60", false],
  ["media-complex", "จำนวนเชิงซ้อน 3 มิติ", 5, 2, "คณิตเพิ่มเติม", "จำนวนเชิงซ้อน", "สื่อโต้ตอบ", "media-complex.html", "เรียนตั้งแต่กำลังของ i จนถึงรากที่ n และสมการพหุนาม พร้อมวิธีคิดทีละขั้น", "พีชคณิต สังยุค ราก รูปเชิงขั้ว เดอมัวฟ์ 3D", false],
  ["media-complex-lab", "ห้องทดลองจำนวนเชิงซ้อน", 5, 2, "คณิตเพิ่มเติม", "จำนวนเชิงซ้อน", "สื่อโต้ตอบ", "media-complex-lab.html", "ลากจุด z บนระนาบ แล้วดูการหมุนเมื่อยกกำลังและตำแหน่งของรากที่ n", "กำลังของ i เดอมัวฟ์ Lab 3D", false],
  ["media-pythagoras", "พิสูจน์ด้วยพื้นที่สี่เหลี่ยมจัตุรัส", 2, 1, "คณิตพื้นฐาน", "ทฤษฎีบทพีทาโกรัส", "สื่อโต้ตอบ", "media-pythagoras.html", "ปรับด้านของสามเหลี่ยมมุมฉาก แล้วเทียบผลรวมพื้นที่บนด้านประกอบมุมฉากกับพื้นที่บนด้านตรงข้ามมุมฉาก", "พีทากอรัส บทกลับ สามเหลี่ยม", false],
  ["media-basic-real-numbers", "จากเศษส่วนสู่ทศนิยมซ้ำ", 2, 1, "คณิตพื้นฐาน", "ความรู้เบื้องต้นเกี่ยวกับจำนวนจริง", "สื่อโต้ตอบ", "media-basic-real-numbers.html", "แปลงเศษส่วนเป็นทศนิยมและย้อนกลับ แล้วฝึกแยกจำนวนตรรกยะกับจำนวนอตรรกยะ", "จำนวนจริง รากที่สอง รากที่สาม", false],
  ["media-prism-cylinder", "คลี่รูปทรง 3 มิติ", 2, 1, "คณิตพื้นฐาน", "ปริซึมและทรงกระบอก", "สื่อโต้ตอบ", "media-prism-cylinder.html", "หมุนปริซึมและทรงกระบอก คลี่ผิวด้านข้าง แล้วปรับขนาดฐานและความสูงเพื่อเปรียบเทียบพื้นที่ผิวกับปริมาตร", "3D รูปคลี่", false],
  ["media-transformations", "เลื่อน สะท้อน และหมุนรูป", 2, 1, "คณิตพื้นฐาน", "การแปลงทางเรขาคณิต", "สื่อโต้ตอบ", "media-transformations.html", "เปรียบเทียบจุดเดิมกับภาพที่ได้จากการเลื่อนขนาน การสะท้อน และการหมุนบนระนาบพิกัด", "จุดหมุน เส้นสะท้อน พิกัด", false],
  ["media-exponents", "ทดลองใช้กฎเลขยกกำลัง", 2, 1, "คณิตพื้นฐาน", "สมบัติของเลขยกกำลัง", "สื่อโต้ตอบ", "media-exponents.html", "เปลี่ยนฐานและเลขชี้กำลังเพื่อตรวจสมบัติการคูณและหาร แล้วฝึกเขียนจำนวนในรูปสัญกรณ์วิทยาศาสตร์", "เลขชี้กำลัง สัญกรณ์", false],
  ["media-polynomials", "คำนวณด้วยแผ่นพีชคณิต", 2, 1, "คณิตพื้นฐาน", "พหุนาม", "สื่อโต้ตอบ", "media-polynomials.html", "ใช้แผ่นพีชคณิตรวมพจน์ที่คล้ายกัน สำรวจการคูณด้วยตารางพื้นที่ และฝึกหารพหุนาม", "เอกนาม การบวก การลบ", false],
  ["media-linear-inequalities", "หาเซตคำตอบบนเส้นจำนวน", 3, 1, "คณิตพื้นฐาน", "อสมการเชิงเส้นตัวแปรเดียว", "สื่อโต้ตอบ", "media-linear-inequalities.html", "ปรับอสมการและดูช่วงคำตอบบนเส้นจำนวน ทดลองคูณด้วยจำนวนลบเพื่อดูว่าต้องกลับเครื่องหมายเมื่อใด", "มากกว่า น้อยกว่า จุดทึบ จุดโปร่ง", false],
  ["media-higher-factoring", "สำรวจผลบวกและผลต่างกำลังสาม", 3, 1, "คณิตพื้นฐาน", "การแยกตัวประกอบของพหุนามที่มีดีกรีสูงกว่าสอง", "สื่อโต้ตอบ", "media-higher-factoring.html", "เชื่อมแบบจำลองปริมาตรกับสูตรกำลังสาม แล้วฝึกแยกตัวประกอบพหุนามดีกรีสูง", "ลูกบาศก์ ดีกรีสาม", false],
  ["media-quadratic-equations", "สำรวจจำนวนคำตอบของสมการกำลังสอง", 3, 1, "คณิตพื้นฐาน", "สมการกำลังสองตัวแปรเดียว", "สื่อโต้ตอบ", "media-quadratic-equations.html", "ปรับสัมประสิทธิ์แล้วดูว่าค่าดิสคริมิแนนต์สัมพันธ์กับจำนวนคำตอบจริงอย่างไร", "รากสมการ แยกตัวประกอบ สูตรกำลังสอง", false],
  ["media-similarity", "วัดความสูงจากเงา", 3, 1, "คณิตพื้นฐาน", "ความคล้าย", "สื่อโต้ตอบ", "media-similarity.html", "จับคู่ด้านสมนัยของสามเหลี่ยมคล้าย แล้วใช้อัตราส่วนความยาวเงาหาความสูงที่วัดตรง ๆ ได้ยาก", "อัตราส่วน รูปคล้าย", false],
  ["media-quadratic-functions", "เลื่อนและปรับรูปพาราโบลา", 3, 1, "คณิตพื้นฐาน", "กราฟของฟังก์ชันกำลังสอง", "สื่อโต้ตอบ", "media-quadratic-functions.html", "เปลี่ยนพารามิเตอร์เพื่อดูทิศทางการเปิด ความกว้าง จุดยอด และแกนสมมาตรของกราฟ", "กราฟพาราโบลา จุดสูงสุด จุดต่ำสุด", false],
  ["media-statistics-box-plot", "อ่านและเปรียบเทียบแผนภาพกล่อง", 3, 1, "คณิตพื้นฐาน", "สถิติ (3)", "สื่อโต้ตอบ", "media-statistics-box-plot.html", "เปรียบเทียบมัธยฐาน ควอร์ไทล์ และการกระจายของข้อมูลสองชุดผ่านแผนภาพกล่อง", "box plot พิสัย", false],
  ["media-sets", "สำรวจเซตด้วยแผนภาพเวนน์", 4, 1, "คณิตเพิ่มเติม", "เซต", "สื่อโต้ตอบ", "media-sets.html", "เลือกส่วนของแผนภาพเวนน์แล้วตรวจสมาชิกของยูเนียน อินเตอร์เซกชัน และส่วนเติมเต็ม", "สับเซต เพาเวอร์เซต คอมพลีเมนต์", false],
  ["media-logic", "ตรวจค่าความจริงของประพจน์", 4, 1, "คณิตเพิ่มเติม", "ตรรกศาสตร์", "สื่อโต้ตอบ", "media-logic.html", "เปลี่ยนค่าความจริงและตัวเชื่อม แล้วเปรียบเทียบตารางเพื่อหาประพจน์ที่สมมูลกัน", "นิเสธ สัจนิรันดร์ ตัวบ่งปริมาณ", false],
  ["media-advanced-real-numbers", "วิเคราะห์ช่วงคำตอบของอสมการ", 4, 1, "คณิตเพิ่มเติม", "จำนวนจริง", "สื่อโต้ตอบ", "media-advanced-real-numbers.html", "ทดลองแบ่งช่วงบนเส้นจำนวนเพื่อวิเคราะห์เครื่องหมายของพหุนามและแก้อสมการค่าสัมบูรณ์", "จำนวนจริง อสมการพหุนาม", false],
  ["media-expo-log", "เปรียบเทียบกราฟเลขชี้กำลังกับลอการิทึม", 4, 2, "คณิตเพิ่มเติม", "ฟังก์ชันเอกซ์โพเนนเชียลและฟังก์ชันลอการิทึม", "สื่อโต้ตอบ", "media-expo-log.html", "เปลี่ยนฐานและเปรียบเทียบกราฟของฟังก์ชันผกผันทั้งคู่กับเส้นตรง y = x", "exponential log ล็อก ลอการิทึม", false],
  ["media-analytic-conics", "สำรวจเส้นโค้งจากสมการ", 4, 2, "คณิตเพิ่มเติม", "เรขาคณิตวิเคราะห์และภาคตัดกรวย", "สื่อโต้ตอบ", "media-analytic-conics.html", "ปรับค่าบนระนาบพิกัดเพื่อเปรียบเทียบวงกลม พาราโบลา วงรี และไฮเพอร์โบลา", "โฟกัส ระยะทาง กรวย", false],
  ["media-trig-functions", "เชื่อมวงกลมหนึ่งหน่วยกับกราฟ", 5, 1, "คณิตเพิ่มเติม", "ฟังก์ชันตรีโกณมิติ", "สื่อโต้ตอบ", "media-trig-functions.html", "เปลี่ยนมุมบนวงกลมหนึ่งหน่วยแล้วดูการเปลี่ยนแปลงของค่าไซน์ โคไซน์ และกราฟคลื่น", "sin cos tan เรเดียน ตรีโกณ", false],
  ["media-matrices", "คูณเมทริกซ์ทีละแถวและหลัก", 5, 1, "คณิตเพิ่มเติม", "เมทริกซ์", "สื่อโต้ตอบ", "media-matrices.html", "ติดตามที่มาของสมาชิกในเมทริกซ์ผลคูณ แล้วสำรวจดีเทอร์มิแนนต์และเมทริกซ์ผกผัน", "matrix อินเวอร์ส ระบบสมการ", false],
  ["media-vectors", "หมุนสำรวจเวกเตอร์ 3 มิติ", 5, 1, "คณิตเพิ่มเติม", "เวกเตอร์ในสามมิติ", "สื่อโต้ตอบ", "media-vectors.html", "เปลี่ยนองค์ประกอบของเวกเตอร์สองตัว หมุนแกนพิกัด และสำรวจกรณีขนานหรือตั้งฉาก", "3D ผลคูณเชิงสเกลาร์ ดอต ครอส", false],
  ["media-counting", "เรียงสับเปลี่ยนหรือจัดหมู่", 5, 2, "คณิตเพิ่มเติม", "หลักการนับเบื้องต้น", "สื่อโต้ตอบ", "media-counting.html", "นับทางเลือกจากแผนภาพต้นไม้ แล้วเปรียบเทียบจำนวนวิธีเมื่อสนใจและไม่สนใจลำดับ", "แฟกทอเรียล nPr nCr", false],
  ["media-advanced-probability", "นับผลลัพธ์และรวมเหตุการณ์", 5, 2, "คณิตเพิ่มเติม", "ความน่าจะเป็น", "สื่อโต้ตอบ", "media-advanced-probability.html", "เปรียบเทียบจำนวนผลลัพธ์ที่สนใจกับผลลัพธ์ทั้งหมด แล้วใช้แผนภาพเวนน์วิเคราะห์เหตุการณ์ที่ซ้อนกัน", "เหตุการณ์ ยูเนียน การจัดหมู่", false],
  ["media-sequences-series", "จากลำดับสู่ผลรวมอนันต์", 6, 1, "คณิตเพิ่มเติม", "ลำดับและอนุกรม", "สื่อโต้ตอบ", "media-sequences-series.html", "เปลี่ยนพจน์แรกและอัตราส่วนร่วม ดูผลรวมย่อยเข้าใกล้ขีดจำกัด แล้วทดลองคำนวณดอกเบี้ยทบต้น", "ลำดับเลขคณิต ลำดับเรขาคณิต ลิมิต", false],
  ["media-calculus", "จากเส้นตัดสู่เส้นสัมผัส", 6, 1, "คณิตเพิ่มเติม", "แคลคูลัสเบื้องต้น", "สื่อโต้ตอบ", "media-calculus.html", "เลื่อนสองจุดเข้าใกล้กันเพื่อดูความชันของเส้นสัมผัส แล้วใช้ผลรวมรีมันน์ประมาณพื้นที่ใต้กราฟ", "ลิมิต อนุพันธ์ ปริพันธ์ อินทิกรัล", false],
  ["media-statistics-intro", "สุ่มตัวอย่างจากประชากร", 6, 2, "คณิตเพิ่มเติม", "ความหมายของสถิติศาสตร์และข้อมูล", "สื่อโต้ตอบ", "media-statistics-intro.html", "ปรับขนาดกลุ่มตัวอย่าง เปรียบเทียบกับประชากร และฝึกจำแนกข้อมูลจากสถานการณ์จริง", "ประชากร ตัวอย่าง ข้อมูล มาตราการวัด", false],
  ["media-qualitative-data", "เลือกแผนภูมิให้เหมาะกับข้อมูล", 6, 2, "คณิตเพิ่มเติม", "การวิเคราะห์และนำเสนอข้อมูลเชิงคุณภาพ", "สื่อโต้ตอบ", "media-qualitative-data.html", "อ่านตารางความถี่และร้อยละ แล้วเปรียบเทียบแผนภูมิเพื่อสังเกตการนำเสนอที่ทำให้เข้าใจผิด", "แผนภูมิแท่ง แผนภูมิวงกลม ฐานนิยม", false],
  ["media-quantitative-data", "สำรวจการกระจายและค่ากลาง", 6, 2, "คณิตเพิ่มเติม", "การวิเคราะห์และนำเสนอข้อมูลเชิงปริมาณ", "สื่อโต้ตอบ", "media-quantitative-data.html", "ปรับข้อมูลแล้วดูฮิสโทแกรม ค่าเฉลี่ย มัธยฐาน และผลของค่านอกเกณฑ์ต่อการสรุปข้อมูล", "ฮิสโตแกรม ส่วนเบี่ยงเบนมาตรฐาน คะแนนมาตรฐาน", false],
  ["media-random-variables", "สำรวจกราฟการแจกแจงความน่าจะเป็น", 6, 2, "คณิตเพิ่มเติม", "ตัวแปรสุ่มและการแจกแจงความน่าจะเป็น", "สื่อโต้ตอบ", "media-random-variables.html", "เปรียบเทียบตารางกับกราฟของตัวแปรสุ่ม แล้วปรับพารามิเตอร์เพื่อดูการแจกแจงทวินามและการแจกแจงปกติ", "ค่าคาดหมาย การแจกแจงปกติ โค้งปกติ", false],
  ["media-quiz", "แบบทดสอบคณิตศาสตร์จับเวลา", 0, 0, "คณิตรวม", "ทบทวนคณิตศาสตร์มัธยม", "แบบทดสอบ", "media-quiz.html", "ฝึกทำโจทย์แบบสุ่ม ปักหมุดข้อที่อยากทบทวน แล้วเปิดดูเฉลยพร้อมเหตุผล", "ทบทวน รวมระดับ ข้อสอบ พีชคณิต เรขาคณิต สถิติ", false]
];
// Run once on an existing sheet. Never overwrite teacher edits or duplicate a URL.
function addLibraryMedia() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('resources');
  checkHeader_(sheet,'resources');
  const rows = sheet.getRange(1,1,sheet.getLastRow(),COLUMNS.resources.length).getValues();
  const missing = MEDIA_ROWS.filter(item=>!rows.some(r=>r[0]===item[0] || r[7]===item[7]));
  if (missing.length) sheet.getRange(rows.length+1,1,missing.length,COLUMNS.resources.length)
    .setNumberFormat('@').setValues(missing.map(row=>row.concat(new Date().toISOString())));
}

function require_(ok, code) {
  if (!ok) {
    const error = new Error(code);
    error.publicCode = code;
    throw error;
  }
}

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();
  require_(/^[0-9]{6,12}$/.test(props.getProperty('TEACHER_PIN') || ''), 'SET_TEACHER_PIN');
  for (const name of Object.keys(COLUMNS)) {
    const sheet = book.getSheetByName(name) || book.insertSheet(name);
    if (sheet.getLastRow()) {
      checkHeader_(sheet, name);
      continue;
    }
    const rows = [COLUMNS[name]];
    if (name === 'resources') {
      for (const [view,title,description,tags] of STARTER) {
        const task = view === 'worksheet';
        rows.push(['m4-'+view,title,4,2,SUBJECTS[0],'ความสัมพันธ์และฟังก์ชัน',
          task?'ใบงานออนไลน์':'สื่อโต้ตอบ',task?'worksheet.html?mode=student':'3d-function.html?view='+view,
          description,tags,false,new Date().toISOString()]);
      }
      for (const media of MEDIA_ROWS) rows.push(media.concat(new Date().toISOString()));
    }
    sheet.getRange(1,1,rows.length,rows[0].length).setNumberFormat('@').setValues(rows);
    sheet.setFrozenRows(1);
  }
  props.setProperty('SPREADSHEET_ID',book.getId());
}

function checkHeader_(sheet,name) {
  const fields = COLUMNS[name];
  require_(sheet && sheet.getLastRow()>0, 'SETUP');
  const header = sheet.getRange(1,1,1,fields.length).getValues()[0];
  require_(fields.every((key,i)=>key===header[i]), 'HEADER');
}

function table_(name) {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  require_(id,'SETUP');
  const sheet = SpreadsheetApp.openById(id).getSheetByName(name);
  checkHeader_(sheet,name);
  return sheet;
}

function readRows_(sheet,name) {
  const fields = COLUMNS[name];
  const n = sheet.getLastRow()-1;
  if (!n) return [];
  return sheet.getRange(2,1,n,fields.length).getValues().map(row=>{
    const result = {};
    fields.forEach((key,i)=>result[key]=row[i] instanceof Date ? row[i].toISOString() : row[i]);
    return result;
  });
}

function writeRow_(sheet,name,row,value) {
  const data = COLUMNS[name].map(key=>{
    const v = value[key];
    return typeof v==='string' && /^[=+@'-]/.test(v) ? "'"+v : v;
  });
  sheet.getRange(row,1,1,data.length).setNumberFormat('@').setValues([data]);
}

function teacher_(pin) {
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty('TEACHER_PIN');
  require_(/^\d{6,12}$/.test(secret || ''),'SETUP');
  const now = Date.now();
  const until = Number(props.getProperty('PIN_UNTIL') || 0);
  const failed = until>now ? Number(props.getProperty('PIN_ERRORS')) : 0;
  require_(failed<5,'WAIT');
  if (typeof pin!=='string' || pin!==secret) {
    props.setProperty('PIN_UNTIL',String(failed ? until : now+60000));
    props.setProperty('PIN_ERRORS',String(failed+1));
    require_(false,'PIN');
  }
  if (failed) props.deleteProperty('PIN_ERRORS');
}

function text_(value,max,optional) {
  require_(typeof value==='string' && value.length<=max && !/[\x00-\x1f]/.test(value) &&
    (optional || value.trim().length),'INPUT');
  return value.trim();
}

function destination_(url) {
  return url.replace(/^(3d-function\.html\?view=mapping)&activity=mapping$/,'$1')
    .replace(/^(3d-function\.html\?view=3d)&activity=surface$/,'$1');
}

function resource_(raw) {
  const url = destination_(text_(raw.url,2048));
  const internal = /^(media-pythagoras\.html|media-basic-real-numbers\.html|media-prism-cylinder\.html|media-transformations\.html|media-exponents\.html|media-polynomials\.html|media-linear-inequalities\.html|media-higher-factoring\.html|media-quadratic-equations\.html|media-similarity\.html|media-quadratic-functions\.html|media-statistics-box-plot\.html|media-sets\.html|media-logic\.html|media-advanced-real-numbers\.html|media-expo-log\.html|media-analytic-conics\.html|media-trig-functions\.html|media-matrices\.html|media-vectors\.html|media-counting\.html|media-advanced-probability\.html|media-sequences-series\.html|media-calculus\.html|media-statistics-intro\.html|media-qualitative-data\.html|media-quantitative-data\.html|media-random-variables\.html|media-linear-systems\.html|media-pyramid-cone-sphere\.html|media-probability\.html|media-trigonometry\.html|media-statistics\.html|media-parallel-lines\.html|media-geometric-reasoning\.html|media-factoring-quadratic\.html|media-functions\.html|media-graph-practice\.html\?mode=student|media-congruence\.html|media-circle\.html|media-complex\.html|media-complex-lab\.html|media-quiz\.html|3d-function\.html(\?view=(vertical|mapping|3d)|\?activity=(graph|mapping|surface))?|worksheet\.html\?mode=student)$/;
  const file = /^materials\/[\p{L}\p{M}0-9_/-]+\.pdf$/iu;
  const web = /^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,4})?(?:[/?#][^\s\\]*)?$/i;
  require_(internal.test(url) || file.test(url) || web.test(url),'URL');
  const grade = Number(raw.grade), term = Number(raw.term);
  require_(((Number.isInteger(grade) && grade>=1 && grade<=6 && [1,2].includes(term) && SUBJECTS.slice(0,2).includes(raw.subject)) ||
    (raw.grade!=='' && raw.term!=='' && grade===0 && term===0 && raw.subject===SUBJECTS[2])) && TYPES.includes(raw.type) && typeof raw.pinned==='boolean','INPUT');
  return {title:text_(raw.title,120),grade,term,subject:raw.subject,unit:text_(raw.unit,120),type:raw.type,
    url,description:text_(raw.description,160,true),tags:text_(raw.tags,250,true),pinned:raw.pinned};
}

function resources_(sheet) {
  const ids = new Set();
  return readRows_(sheet,'resources').map(row=>{
    const id = text_(row.id,80);
    require_(!ids.has(id) && Number.isFinite(Date.parse(row.updatedAt)),'INPUT');
    ids.add(id);
    require_(/^(true|false|)$/i.test(String(row.pinned)),'INPUT');
    row.pinned = String(row.pinned).toLowerCase()==='true';
    return Object.assign(resource_(row),{id,updatedAt:row.updatedAt});
  });
}

function change_(request) {
  const sheet = table_('resources');
  const rows = resources_(sheet);
  const creating = request.action==='create';
  const index = creating ? -1 : rows.findIndex(row=>row.id===request.id);
  require_(creating || (index>=0 && rows[index].updatedAt===request.updatedAt),'CONFLICT');
  if (request.action==='delete') {
    sheet.deleteRow(index+2);
    rows.splice(index,1);
  } else {
    const row = resource_(request.resource);
    const keys = ['grade','term','subject','unit','url'];
    require_(!rows.some((other,i)=>i!==index && keys.every(k=>row[k]===other[k])),'DUPLICATE');
    row.id = creating ? Utilities.getUuid() : rows[index].id;
    row.updatedAt = new Date(Math.max(Date.now(),creating ? 0 : Date.parse(rows[index].updatedAt)+1)).toISOString();
    const target = creating ? rows.length : index;
    writeRow_(sheet,'resources',target+2,row);
    rows[target] = row;
  }
  return {resources:rows};
}

function submit_(data) {
  const worksheetId = text_(data.worksheetId,80);
  require_(Object.prototype.hasOwnProperty.call(KEYS,worksheetId),'INPUT');
  const key = KEYS[worksheetId];
  const studentName = text_(data.studentName,100);
  const classRoom = text_(data.classRoom,15);
  const studentNo = Number(data.studentNo);
  require_(Number.isInteger(studentNo) && studentNo>=1 && studentNo<=60 &&
    ![studentName,classRoom].some(s=>/^[=+@-]/.test(s)),'INPUT');
  const answers = data.answers;
  require_(Array.isArray(answers) && answers.length===key.length &&
    answers.every((a,i)=>typeof a==='string' && (i<8?/^(yes|no)$/:/^[A-D]$/).test(a)),'INPUT');
  const score = key.reduce((total,a,i)=>total+Number(a===answers[i]),0);
  const sheet = table_('submissions');
  const count = sheet.getLastRow()-1;
  if (count) {
    const existing = sheet.getRange(2,3,count,3).getValues();
    require_(!existing.some(([room,no,id])=>room===classRoom && Number(no)===studentNo && id===worksheetId),'ALREADY');
  }
  writeRow_(sheet,'submissions',count+2,{timestamp:new Date().toISOString(),studentName,classRoom,studentNo,
    worksheetId,score,total:key.length,answersJson:JSON.stringify(answers)});
  return {score,total:key.length};
}

function handlePost_(event) {
  const raw = event.postData.contents;
  require_(raw.length<=12000,'INPUT');
  const request = JSON.parse(raw);
  const lock = LockService.getScriptLock();
  require_(lock.tryLock(15000),'BUSY');
  try {
    if (request.action==='submit') return submit_(request);
    teacher_(request.pin);
    if (request.action==='login') return {resources:resources_(table_('resources'))};
    if (request.action==='scores') return {submissions:readRows_(table_('submissions'),'submissions')};
    require_(['create','update','delete'].includes(request.action),'ACTION');
    return change_(request);
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
}

function respond_(operation) {
  let data;
  try { data = Object.assign({ok:true},operation()); }
  catch (err) { data = {ok:false,error:err.publicCode || 'SERVER'}; }
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  return respond_(()=>{
    require_(!e || !e.parameter || !e.parameter.action || e.parameter.action==='resources','ACTION');
    return {resources:resources_(table_('resources'))};
  });
}

function doPost(e) {
  return respond_(()=>handlePost_(e));
}
