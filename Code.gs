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
  ["media-graph-practice", "กราฟใดเป็นฟังก์ชัน · ชุดที่ 2", 4, 2, "คณิตพื้นฐาน", "ความสัมพันธ์และฟังก์ชัน", "ใบงานออนไลน์", "media-graph-practice.html?mode=student", "ใช้เส้นแนวตั้งหาหลักฐาน ลองสลับพิกัดและเลือกส่วนของกราฟที่เป็นฟังก์ชัน", "กราฟ จุดตัด ตรวจคำตอบ ใบงาน 2", false],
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
  ["media-quiz", "ฝึกตามบทเรียนและสอบจับเวลา", 0, 0, "คณิตรวม", "ทบทวนคณิตศาสตร์มัธยม", "แบบทดสอบ", "media-quiz.html", "ฝึกทำโจทย์แบบสุ่ม ปักหมุดข้อที่อยากทบทวน แล้วเปิดดูเฉลยพร้อมเหตุผล", "ทบทวน รวมระดับ ข้อสอบ พีชคณิต เรขาคณิต สถิติ", false],
  ["p1-01", "จำนวนนับ 1 ถึง 10 และ 0", "p1", 1, "คณิตพื้นฐาน", "จำนวนนับ 1 ถึง 10 และ 0", "สื่อโต้ตอบ", "p1-01-numbers-0-to-10.html", "ลองคิด • นับดาวให้หน่อย  ★ ★ ★ ★  มีกี่ดวง", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 1", false],
  ["p1-02", "การบวกผลบวกไม่เกิน 10", "p1", 1, "คณิตพื้นฐาน", "การบวกผลบวกไม่เกิน 10", "สื่อโต้ตอบ", "p1-02-addition-within-10.html", "ลองคิด • 2 + 3 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 2", false],
  ["p1-03", "การลบตัวตั้งไม่เกิน 10", "p1", 1, "คณิตพื้นฐาน", "การลบตัวตั้งไม่เกิน 10", "สื่อโต้ตอบ", "p1-03-subtraction-within-10.html", "ลองคิด • 5 − 2 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 3", false],
  ["p1-04", "จำนวนนับ 11 ถึง 20", "p1", 1, "คณิตพื้นฐาน", "จำนวนนับ 11 ถึง 20", "สื่อโต้ตอบ", "p1-04-numbers-11-to-20.html", "ลองคิด • 10 กับอีก 4 เป็นจำนวนใด", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 4", false],
  ["p1-05", "การบวก การลบไม่เกิน 20", "p1", 1, "คณิตพื้นฐาน", "การบวก การลบไม่เกิน 20", "สื่อโต้ตอบ", "p1-05-add-sub-within-20.html", "ลองคิด • 9 + 2 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 5", false],
  ["p1-06", "แผนภูมิรูปภาพ", "p1", 1, "คณิตพื้นฐาน", "แผนภูมิรูปภาพ", "สื่อโต้ตอบ", "p1-06-pictogram.html", "ลองคิด • ในแผนภูมิ ดาว 1 ดวงแทนหนังสือ 1 เล่ม มีดาว 3 ดวง แทนหนังสือกี่เล่ม", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 6", false],
  ["p1-07", "การวัดน้ำหนัก", "p1", 1, "คณิตพื้นฐาน", "การวัดน้ำหนัก", "สื่อโต้ตอบ", "p1-07-weight.html", "ลองคิด • ฟักทองหนัก 3 กิโลกรัม แตงโมหนัก 2 กิโลกรัม ฟักทองหนักกว่ากี่กิโลกรัม", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 7", false],
  ["p1-08", "การบอกตำแหน่งและอันดับที่", "p1", 2, "คณิตพื้นฐาน", "การบอกตำแหน่งและอันดับที่", "สื่อโต้ตอบ", "p1-08-position-ordinal.html", "ลองคิด • มีเพื่อนอยู่ข้างหน้า 4 คน เราอยู่ลำดับที่เท่าไร", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 8", false],
  ["p1-09", "รูปเรขาคณิต", "p1", 2, "คณิตพื้นฐาน", "รูปเรขาคณิต", "สื่อโต้ตอบ", "p1-09-geometry.html", "ลองคิด • รูปสามเหลี่ยมมีด้านกี่ด้าน", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 9", false],
  ["p1-10", "จำนวนนับ 21 ถึง 100", "p1", 2, "คณิตพื้นฐาน", "จำนวนนับ 21 ถึง 100", "สื่อโต้ตอบ", "p1-10-numbers-21-to-100.html", "ลองคิด • 3 สิบ 2 หน่วย คือจำนวนใด", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 10", false],
  ["p1-11", "การวัดความยาว", "p1", 2, "คณิตพื้นฐาน", "การวัดความยาว", "สื่อโต้ตอบ", "p1-11-length.html", "ลองคิด • ดินสอเริ่มที่ขีด 2 ซม. ปลายอยู่ที่ขีด 7 ซม. ยาวกี่ซม.", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 11", false],
  ["p1-12", "การบวกที่ผลบวกไม่เกิน 100", "p1", 2, "คณิตพื้นฐาน", "การบวกที่ผลบวกไม่เกิน 100", "สื่อโต้ตอบ", "p1-12-addition-within-100.html", "ลองคิด • 26 + 32 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 12", false],
  ["p1-13", "การลบจำนวนที่ตัวตั้งไม่เกิน 100", "p1", 2, "คณิตพื้นฐาน", "การลบจำนวนที่ตัวตั้งไม่เกิน 100", "สื่อโต้ตอบ", "p1-13-subtraction-within-100.html", "ลองคิด • 59 − 23 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 13", false],
  ["p1-14", "โจทย์ปัญหาการบวกและโจทย์ปัญหาการลบ", "p1", 2, "คณิตพื้นฐาน", "โจทย์ปัญหาการบวกและโจทย์ปัญหาการลบ", "สื่อโต้ตอบ", "p1-14-word-problems.html", "ลองคิด • มีปลา 4 ตัว ได้เพิ่มอีก 3 ตัว รวมกี่ตัว", "ประถม ประถมศึกษาปีที่ 1 ป.1 บทที่ 14", false],
  ["p2-01", "จำนวนนับไม่เกิน 1,000 และ 0", "p2", 1, "คณิตพื้นฐาน", "จำนวนนับไม่เกิน 1,000 และ 0", "สื่อโต้ตอบ", "p2-01-numbers-1000.html", "ลองคิด • เลข 2 ใน 211 มีค่าเท่าไร", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 1", false],
  ["p2-02", "การบวกและการลบจำนวนนับไม่เกิน 1,000", "p2", 1, "คณิตพื้นฐาน", "การบวกและการลบจำนวนนับไม่เกิน 1,000", "สื่อโต้ตอบ", "p2-02-add-sub-1000.html", "ลองคิด • 217 + 92 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 2", false],
  ["p2-03", "การวัดความยาว", "p2", 1, "คณิตพื้นฐาน", "การวัดความยาว", "สื่อโต้ตอบ", "p2-03-length.html", "ลองคิด • 2 เมตร 12 เซนติเมตร เท่ากับกี่เซนติเมตร", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 3", false],
  ["p2-04", "การวัดน้ำหนัก", "p2", 1, "คณิตพื้นฐาน", "การวัดน้ำหนัก", "สื่อโต้ตอบ", "p2-04-weight.html", "ลองคิด • 2 กิโลกรัม 200 กรัม เท่ากับกี่กรัม", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 4", false],
  ["p2-05", "การคูณ", "p2", 1, "คณิตพื้นฐาน", "การคูณ", "สื่อโต้ตอบ", "p2-05-multiplication.html", "ลองคิด • ขนม 3 ถุง ถุงละ 2 ชิ้น รวมกี่ชิ้น", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 5", false],
  ["p2-06", "การหาร", "p2", 2, "คณิตพื้นฐาน", "การหาร", "สื่อโต้ตอบ", "p2-06-division.html", "ลองคิด • แบ่งส้ม 12 ผล ให้เด็ก 3 คนเท่า ๆ กัน คนละกี่ผล", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 6", false],
  ["p2-07", "เวลา", "p2", 2, "คณิตพื้นฐาน", "เวลา", "สื่อโต้ตอบ", "p2-07-time.html", "ลองคิด • เริ่มอ่านเวลา 08:30 น. หยุดเวลา 10:00 น. อ่านกี่นาที", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 7", false],
  ["p2-08", "การวัดปริมาตร", "p2", 2, "คณิตพื้นฐาน", "การวัดปริมาตร", "สื่อโต้ตอบ", "p2-08-volume.html", "ลองคิด • 3 ลิตร 300 มิลลิลิตร เท่ากับกี่มิลลิลิตร", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 8", false],
  ["p2-09", "รูปเรขาคณิต", "p2", 2, "คณิตพื้นฐาน", "รูปเรขาคณิต", "สื่อโต้ตอบ", "p2-09-geometry.html", "ลองคิด • รูปห้าเหลี่ยมมีด้านกี่ด้าน", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 9", false],
  ["p2-10", "การบวก ลบ คูณ หารระคน", "p2", 2, "คณิตพื้นฐาน", "การบวก ลบ คูณ หารระคน", "สื่อโต้ตอบ", "p2-10-mixed-operations.html", "ลองคิด • (2 + 3) × 2 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 10", false],
  ["p2-11", "แผนภูมิรูปภาพ", "p2", 2, "คณิตพื้นฐาน", "แผนภูมิรูปภาพ", "สื่อโต้ตอบ", "p2-11-pictogram.html", "ลองคิด • ในแผนภูมิ ดาว 1 ดวงแทนหนังสือ 4 เล่ม มีดาว 3 ดวง แทนหนังสือกี่เล่ม", "ประถม ประถมศึกษาปีที่ 2 ป.2 บทที่ 11", false],
  ["p3-01", "จำนวนนับไม่เกิน 100,000", "p3", 1, "คณิตพื้นฐาน", "จำนวนนับไม่เกิน 100,000", "สื่อโต้ตอบ", "p3-01-numbers-100000.html", "ลองคิด • เลข 2 ใน 20,011 มีค่าเท่าไร", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 1", false],
  ["p3-02", "การบวกและการลบจำนวนนับไม่เกิน 100,000", "p3", 1, "คณิตพื้นฐาน", "การบวกและการลบจำนวนนับไม่เกิน 100,000", "สื่อโต้ตอบ", "p3-02-add-sub-100000.html", "ลองคิด • 20,017 + 9,992 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 2", false],
  ["p3-03", "เวลา", "p3", 1, "คณิตพื้นฐาน", "เวลา", "สื่อโต้ตอบ", "p3-03-time.html", "ลองคิด • เริ่มอ่านเวลา 08:30 น. หยุดเวลา 10:00 น. อ่านกี่นาที", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 3", false],
  ["p3-04", "รูปเรขาคณิต", "p3", 1, "คณิตพื้นฐาน", "รูปเรขาคณิต", "สื่อโต้ตอบ", "p3-04-geometry.html", "ลองคิด • สี่เหลี่ยมจัตุรัส มีแกนสมมาตรกี่แกน", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 4", false],
  ["p3-05", "แผนภูมิรูปภาพและตารางทางเดียว", "p3", 1, "คณิตพื้นฐาน", "แผนภูมิรูปภาพและตารางทางเดียว", "สื่อโต้ตอบ", "p3-05-pictogram-table.html", "ลองคิด • ในแผนภูมิ ดาว 1 ดวงแทนหนังสือ 6 เล่ม มีดาว 3 ดวง แทนหนังสือกี่เล่ม", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 5", false],
  ["p3-06", "เศษส่วน", "p3", 1, "คณิตพื้นฐาน", "เศษส่วน", "สื่อโต้ตอบ", "p3-06-fractions.html", "ลองคิด • แบ่งเค้กเป็น 4 ชิ้นเท่ากัน กินไป 3 ชิ้น เศษส่วนที่กินไปมีตัวส่วนเท่าไร", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 6", false],
  ["p3-07", "การคูณ", "p3", 1, "คณิตพื้นฐาน", "การคูณ", "สื่อโต้ตอบ", "p3-07-multiplication.html", "ลองคิด • ขนม 3 ถุง ถุงละ 26 ชิ้น รวมกี่ชิ้น", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 7", false],
  ["p3-08", "การหาร", "p3", 2, "คณิตพื้นฐาน", "การหาร", "สื่อโต้ตอบ", "p3-08-division.html", "ลองคิด • แบ่งส้ม 72 ผล ให้เด็ก 3 คนเท่า ๆ กัน คนละกี่ผล", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 8", false],
  ["p3-09", "การวัดความยาว", "p3", 2, "คณิตพื้นฐาน", "การวัดความยาว", "สื่อโต้ตอบ", "p3-09-length.html", "ลองคิด • 2 เมตร 12 เซนติเมตร เท่ากับกี่เซนติเมตร", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 9", false],
  ["p3-10", "การวัดน้ำหนัก", "p3", 2, "คณิตพื้นฐาน", "การวัดน้ำหนัก", "สื่อโต้ตอบ", "p3-10-weight.html", "ลองคิด • 2 กิโลกรัม 200 กรัม เท่ากับกี่กรัม", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 10", false],
  ["p3-11", "การวัดปริมาตร", "p3", 2, "คณิตพื้นฐาน", "การวัดปริมาตร", "สื่อโต้ตอบ", "p3-11-volume.html", "ลองคิด • 3 ลิตร 300 มิลลิลิตร เท่ากับกี่มิลลิลิตร", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 11", false],
  ["p3-12", "เงินและบันทึกรายรับรายจ่าย", "p3", 2, "คณิตพื้นฐาน", "เงินและบันทึกรายรับรายจ่าย", "สื่อโต้ตอบ", "p3-12-money.html", "ลองคิด • มี 40 บาท ซื้อขนม 15 บาท เหลือกี่บาท", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 12", false],
  ["p3-13", "การบวก ลบ คูณ หารระคน", "p3", 2, "คณิตพื้นฐาน", "การบวก ลบ คูณ หารระคน", "สื่อโต้ตอบ", "p3-13-mixed-operations.html", "ลองคิด • (22 + 3) × 2 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 3 ป.3 บทที่ 13", false],
  ["p4-01", "จำนวนนับที่มากกว่า 100,000", "p4", 1, "คณิตพื้นฐาน", "จำนวนนับที่มากกว่า 100,000", "สื่อโต้ตอบ", "p4-01-numbers-over-100k.html", "ลองคิด • เลข 2 ใน 200,011 มีค่าเท่าไร", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 1", false],
  ["p4-02", "การบวกและการลบจำนวนนับที่มากกว่า 100,000", "p4", 1, "คณิตพื้นฐาน", "การบวกและการลบจำนวนนับที่มากกว่า 100,000", "สื่อโต้ตอบ", "p4-02-add-sub-over-100k.html", "ลองคิด • 200,017 + 99,992 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 2", false],
  ["p4-03", "การคูณและการหาร", "p4", 1, "คณิตพื้นฐาน", "การคูณและการหาร", "สื่อโต้ตอบ", "p4-03-mul-div.html", "ลองคิด • ขนม 3 ถุง ถุงละ 26 ชิ้น รวมกี่ชิ้น", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 3", false],
  ["p4-04", "การบวก ลบ คูณ หารจำนวนนับ", "p4", 1, "คณิตพื้นฐาน", "การบวก ลบ คูณ หารจำนวนนับ", "สื่อโต้ตอบ", "p4-04-mixed-operations.html", "ลองคิด • (22 + 3) × 2 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 4", false],
  ["p4-05", "เวลา", "p4", 1, "คณิตพื้นฐาน", "เวลา", "สื่อโต้ตอบ", "p4-05-time.html", "ลองคิด • เริ่มอ่านเวลา 08:30 น. หยุดเวลา 10:00 น. อ่านกี่นาที", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 5", false],
  ["p4-06", "เศษส่วน", "p4", 2, "คณิตพื้นฐาน", "เศษส่วน", "สื่อโต้ตอบ", "p4-06-fractions.html", "ลองคิด • 2/10 + 3/10 = ?/10 ตัวเศษที่หายไปคือเท่าไร", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 6", false],
  ["p4-07", "ทศนิยม", "p4", 2, "คณิตพื้นฐาน", "ทศนิยม", "สื่อโต้ตอบ", "p4-07-decimals.html", "ลองคิด • 2.5 + 3.5 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 7", false],
  ["p4-08", "มุม", "p4", 2, "คณิตพื้นฐาน", "มุม", "สื่อโต้ตอบ", "p4-08-angles.html", "ลองคิด • มุม 20 องศา ต้องเพิ่มกี่องศาจึงเป็นมุมฉาก", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 8", false],
  ["p4-09", "รูปสี่เหลี่ยมมุมฉาก", "p4", 2, "คณิตพื้นฐาน", "รูปสี่เหลี่ยมมุมฉาก", "สื่อโต้ตอบ", "p4-09-rectangles.html", "ลองคิด • พื้นสี่เหลี่ยมผืนผ้ากว้าง 2 ม. ยาว 4 ม. มีพื้นที่กี่ตารางเมตร", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 9", false],
  ["p4-10", "การนำเสนอข้อมูล", "p4", 2, "คณิตพื้นฐาน", "การนำเสนอข้อมูล", "สื่อโต้ตอบ", "p4-10-data-presentation.html", "ลองคิด • แผนภูมิแท่งแสดงยอดขาย ขนม 30 ชิ้น น้ำ 16 ขวด ขายขนมมากกว่าน้ำกี่หน่วย", "ประถม ประถมศึกษาปีที่ 4 ป.4 บทที่ 10", false],
  ["p5-01", "เศษส่วน", "p5", 1, "คณิตพื้นฐาน", "เศษส่วน", "สื่อโต้ตอบ", "p5-01-fractions.html", "ลองคิด • 1/2 + 1/4 = ?/4 ตัวเศษคือเท่าไร", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 1", false],
  ["p5-02", "ทศนิยม", "p5", 1, "คณิตพื้นฐาน", "ทศนิยม", "สื่อโต้ตอบ", "p5-02-decimals.html", "ลองคิด • 2.5 × 4 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 2", false],
  ["p5-03", "การนำเสนอข้อมูล", "p5", 1, "คณิตพื้นฐาน", "การนำเสนอข้อมูล", "สื่อโต้ตอบ", "p5-03-data-presentation.html", "ลองคิด • กราฟเส้นแสดงยอดขาย ขนม 30 ชิ้น น้ำ 16 ขวด ขายขนมมากกว่าน้ำกี่หน่วย", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 3", false],
  ["p5-04", "บัญญัติไตรยางศ์", "p5", 2, "คณิตพื้นฐาน", "บัญญัติไตรยางศ์", "สื่อโต้ตอบ", "p5-04-rule-of-three.html", "ลองคิด • ปากกา 2 ด้ามราคา 4 บาท ถ้าราคาต่อด้ามเท่ากัน 3 ด้ามกี่บาท", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 4", false],
  ["p5-05", "ร้อยละ", "p5", 2, "คณิตพื้นฐาน", "ร้อยละ", "สื่อโต้ตอบ", "p5-05-percentage.html", "ลองคิด • ลดราคา 20% จากราคา 300 บาท ลดกี่บาท", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 5", false],
  ["p5-06", "เส้นขนาน", "p5", 2, "คณิตพื้นฐาน", "เส้นขนาน", "สื่อโต้ตอบ", "p5-06-parallel-lines.html", "ลองคิด • เส้นตัดเส้นขนานคู่หนึ่ง มุมภายในมุมหนึ่งวัดได้ 40° มุมภายในอีกมุมที่อยู่ข้างเดียวกันของเส้นตัดวัดได้กี่องศา", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 6", false],
  ["p5-07", "รูปสี่เหลี่ยม", "p5", 2, "คณิตพื้นฐาน", "รูปสี่เหลี่ยม", "สื่อโต้ตอบ", "p5-07-quadrilaterals.html", "ลองคิด • รูปสี่เหลี่ยมด้านขนาน ฐาน 4 ซม. สูง 3 ซม. พื้นที่กี่ตารางซม.", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 7", false],
  ["p5-08", "ปริมาตรและความจุของทรงสี่เหลี่ยมมุมฉาก", "p5", 2, "คณิตพื้นฐาน", "ปริมาตรและความจุของทรงสี่เหลี่ยมมุมฉาก", "สื่อโต้ตอบ", "p5-08-volume.html", "ลองคิด • กล่องกว้าง 2 ยาว 3 สูง 3 ซม. มีปริมาตรกี่ลูกบาศก์ซม.", "ประถม ประถมศึกษาปีที่ 5 ป.5 บทที่ 8", false],
  ["p6-01", "ห.ร.ม. และ ค.ร.น.", "p6", 1, "คณิตพื้นฐาน", "ห.ร.ม. และ ค.ร.น.", "สื่อโต้ตอบ", "p6-01-gcd-lcm.html", "ลองคิด • ห.ร.ม. ของ 4 กับ 6 คือเท่าไร", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 1", false],
  ["p6-02", "เศษส่วน", "p6", 1, "คณิตพื้นฐาน", "เศษส่วน", "สื่อโต้ตอบ", "p6-02-fractions.html", "ลองคิด • 2/3 ÷ 1/3 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 2", false],
  ["p6-03", "ทศนิยม", "p6", 1, "คณิตพื้นฐาน", "ทศนิยม", "สื่อโต้ตอบ", "p6-03-decimals.html", "ลองคิด • 4.0 ÷ 0.5 ได้เท่าไร", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 3", false],
  ["p6-04", "ร้อยละและอัตราส่วน", "p6", 1, "คณิตพื้นฐาน", "ร้อยละและอัตราส่วน", "สื่อโต้ตอบ", "p6-04-percentage-ratio.html", "ลองคิด • ลดราคา 20% จากราคา 300 บาท ลดกี่บาท", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 4", false],
  ["p6-05", "แบบรูป", "p6", 1, "คณิตพื้นฐาน", "แบบรูป", "สื่อโต้ตอบ", "p6-05-patterns.html", "ลองคิด • 2, 6, 10, 14, … จำนวนถัดไปคืออะไร", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 5", false],
  ["p6-06", "รูปสามเหลี่ยม", "p6", 2, "คณิตพื้นฐาน", "รูปสามเหลี่ยม", "สื่อโต้ตอบ", "p6-06-triangles.html", "ลองคิด • สามเหลี่ยมมีมุม 50° กับ 40° มุมที่เหลือกี่องศา", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 6", false],
  ["p6-07", "รูปหลายเหลี่ยม", "p6", 2, "คณิตพื้นฐาน", "รูปหลายเหลี่ยม", "สื่อโต้ตอบ", "p6-07-polygons.html", "ลองคิด • รูปเจ็ดเหลี่ยมมีด้านกี่ด้าน", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 7", false],
  ["p6-08", "วงกลม", "p6", 2, "คณิตพื้นฐาน", "วงกลม", "สื่อโต้ตอบ", "p6-08-circles.html", "ลองคิด • วงกลมรัศมี 14 ซม. เส้นรอบวงกี่ซม. ใช้ π = 22/7", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 8", false],
  ["p6-09", "รูปเรขาคณิตสามมิติ", "p6", 2, "คณิตพื้นฐาน", "รูปเรขาคณิตสามมิติ", "สื่อโต้ตอบ", "p6-09-3d-shapes.html", "ลองคิด • ลูกบาศก์มีหน้ากี่หน้า", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 9", false],
  ["p6-10", "การนำเสนอข้อมูล", "p6", 2, "คณิตพื้นฐาน", "การนำเสนอข้อมูล", "สื่อโต้ตอบ", "p6-10-data-presentation.html", "ลองคิด • แผนภูมิวงกลมแสดงยอดขาย ขนม 30 ชิ้น น้ำ 16 ขวด ขายขนมมากกว่าน้ำกี่หน่วย", "ประถม ประถมศึกษาปีที่ 6 ป.6 บทที่ 10", false],
  ["m1-t1-01", "จำนวนเต็ม", 1, 1, "คณิตพื้นฐาน", "จำนวนเต็ม", "สื่อโต้ตอบ", "m1-t1-01-integers.html", "เลื่อนบนเส้นจำนวน เปรียบเทียบจำนวนเต็ม แล้วลองบวกและลบด้วยตัวเอง", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 1 เส้นจำนวน ค่าสัมบูรณ์ จำนวนลบ", false],
  ["m1-t1-02", "การสร้างทางเรขาคณิต", 1, 1, "คณิตพื้นฐาน", "การสร้างทางเรขาคณิต", "สื่อโต้ตอบ", "m1-t1-02-geometric-constructions.html", "ฝึกใช้วงเวียนและสันตรง สร้างเส้นตั้งฉากและแบ่งครึ่งมุมทีละขั้น", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 2 วงเวียน สันตรง เส้นตั้งฉาก แบ่งครึ่งมุม", false],
  ["m1-t1-03", "เลขยกกำลัง", 1, 1, "คณิตพื้นฐาน", "เลขยกกำลัง", "สื่อโต้ตอบ", "m1-t1-03-exponents.html", "แกะเลขยกกำลังเป็นการคูณซ้ำ แล้วเปรียบเทียบผลเมื่อเปลี่ยนวงเล็บ", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 3 ฐาน กำลัง สัญกรณ์วิทยาศาสตร์", false],
  ["m1-t1-04", "ทศนิยมและเศษส่วน", 1, 1, "คณิตพื้นฐาน", "ทศนิยมและเศษส่วน", "สื่อโต้ตอบ", "m1-t1-04-decimals-fractions.html", "จับคู่เศษส่วนกับทศนิยมบนเส้นจำนวนและแถบพื้นที่", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 4 จำนวนตรรกยะ เศษส่วนติดลบ แถบเศษส่วน", false],
  ["m1-t1-05", "รูปเรขาคณิต 2 มิติและ 3 มิติ", 1, 1, "คณิตพื้นฐาน", "รูปเรขาคณิต 2 มิติและ 3 มิติ", "สื่อโต้ตอบ", "m1-t1-05-shapes-2d-3d.html", "หมุนรูปทรง สำรวจหน้าตัด แล้วฝึกมองภาพจากด้านหน้า ด้านข้าง และด้านบน", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 1 บทที่ 5 หน้าตัด ลูกบาศก์ ภาพฉาย มองด้านบน", false],
  ["m1-t2-01", "สมการเชิงเส้นตัวแปรเดียว", 1, 2, "คณิตพื้นฐาน", "สมการเชิงเส้นตัวแปรเดียว", "สื่อโต้ตอบ", "m1-t2-01-linear-equations.html", "ลองแทนค่าในสมการ แล้วรักษาสมดุลของตาชั่งขณะแก้สมการ", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 1 พีชคณิต ตาชั่ง แทนค่า ตัวแปร", false],
  ["m1-t2-02", "อัตราส่วน สัดส่วน และร้อยละ", 1, 2, "คณิตพื้นฐาน", "อัตราส่วน สัดส่วน และร้อยละ", "สื่อโต้ตอบ", "m1-t2-02-ratio-proportion-percent.html", "ปรับสัดส่วนส่วนผสมในแผนภาพแท่ง แล้วนำร้อยละไปคิดส่วนลด", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 2 สัดส่วน เปอร์เซ็นต์ ส่วนลด", false],
  ["m1-t2-03", "กราฟและความสัมพันธ์เชิงเส้น", 1, 2, "คณิตพื้นฐาน", "กราฟและความสัมพันธ์เชิงเส้น", "สื่อโต้ตอบ", "m1-t2-03-linear-graphs.html", "ลากจุดบนระนาบพิกัด แล้วเปลี่ยนสมการเพื่อดูทิศทางของเส้นตรง", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 3 กราฟ จตุภาค พิกัด คู่อันดับ", false],
  ["m1-t2-04", "สถิติ (1)", 1, 2, "คณิตพื้นฐาน", "สถิติ (1)", "สื่อโต้ตอบ", "m1-t2-04-statistics-1.html", "แยกคำถามทางสถิติ เลือกวิธีเก็บข้อมูล แล้วทดลองนำเสนอข้อมูลด้วยแผนภูมิ", "ม.1 มัธยมศึกษาปีที่ 1 เล่ม 2 บทที่ 4 ข้อมูล แผนภูมิ แผนภาพ เก็บข้อมูล", false]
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
  require_(internal.test(url) || MEDIA_ROWS.some(row=>row[7]===url) || file.test(url) || web.test(url),'URL');
  const grade = /^p[1-6]$/.test(raw.grade) ? raw.grade : Number(raw.grade), term = Number(raw.term);
  require_((((/^p[1-6]$/.test(grade) || Number.isInteger(grade) && grade>=1 && grade<=6) && [1,2].includes(term) && SUBJECTS.slice(0,2).includes(raw.subject)) ||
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
  if (request.action==='driveAudit') {
    try { teacher_(request.pin); } finally { lock.releaseLock(); }
    return driveAudit_();
  }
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

// The browser and Apps Script inspect the central directory only. No extraction or HTML execution.
function readKruZip_(b,decode) {
  const fail=()=>{throw Error('ZIP')};
  const u16=i=>(b[i]&255)|((b[i+1]&255)<<8), u32=i=>(u16(i)+65536*u16(i+2));
  if(b.length<22||b.length>8388608)fail();
  let end=b.length-22;
  for(;end>=Math.max(0,b.length-65557);end--)if(u32(end)===0x06054b50&&end+22+u16(end+20)===b.length)break;
  if(end<0||u32(end)!==0x06054b50||u32(end+4)||end+22+u16(end+20)!==b.length)fail();
  let p=u32(end+16),total=0;
  const count=u16(end+10),seen=new Set(),entries=[];
  if(count>256||count!==u16(end+8)||p+u32(end+12)!==end)fail();
  for(let j=0;j<count;j++){
    if(p+46>end||u32(p)!==0x02014b50||u16(p+34)!==0)fail();
    const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),size=u32(p+24),
       pathLength=u16(p+28),start=u32(p+42),next=p+46+pathLength+u16(p+30)+u16(p+32);
    if(!pathLength||pathLength>1900||next>end||flags&1||![0,8].includes(method)||size>4194304||(total+=size)>33554432)fail();
    if(start+30>u32(end+16)||u32(start)!==0x04034b50||u16(start+6)!==flags||u16(start+8)!==method||u16(start+26)!==pathLength||start+30+pathLength+u16(start+28)+packed>u32(end+16))fail();
    for(let i=0;i<pathLength;i++)if(b[p+46+i]!==b[start+30+i])fail();
    const name=decode(b.slice(p+46,p+46+pathLength)).normalize('NFC');
    if(name.length>650||/^(\/|[a-z]:)|[\\\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069\ufffd]/i.test(name)||name.split('/').includes('..')||seen.has(name))fail();
    seen.add(name);
    if(!name.endsWith('/'))entries.push({name,size,crc});
    p=next;
  }
  if(p!==end)fail();
  return entries;
}


// Read-only teacher action. Folder scope comes exclusively from Script Properties.
// Never return a file body, sheet row, member HTML, credential or access token.
function driveAudit_() {
  const folder=PropertiesService.getScriptProperties().getProperty('KRU_DRIVE_FOLDER_ID');
  require_(/^[A-Za-z0-9_-]{12,120}$/.test(folder||''),'DRIVE_SETUP');
  const iter=DriveApp.getFolderById(folder).getFiles();
  const files=[];
  let bytes=0,inspected=0;
  while(iter.hasNext()) {
    require_(++inspected<=500,'LIMIT');
    const file=iter.next(),title=file.getName();
    if(!/^kru_do_math_[a-z0-9_-]{1,120}\.zip$/i.test(title)||!['application/zip','application/x-zip-compressed','application/octet-stream'].includes(file.getMimeType()))continue;
    const size=file.getSize();
    require_(files.length<40&&(bytes+=size)<=25165824,'LIMIT');
    const record={id:file.getId(),title,size,modified:file.getLastUpdated().toISOString(),entries:[]};
    if(size>8388608){record.issue='LIMIT';files.push(record);continue}
    try{
      const buf=file.getBlob().getBytes();
      if(buf.length!==size)throw Error('changed');
      record.sha256=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,buf)
          .map(n=>('0'+(n&255).toString(16)).slice(-2)).join('');
      record.entries=readKruZip_(buf,part=>Utilities.newBlob(part).getDataAsString('UTF-8'));
    }catch(ignore){record.issue='ZIP'}
    files.push(record);
  }
  return {drive:{folder,files}};
}

