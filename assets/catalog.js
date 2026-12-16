// Pure catalog rules shared by the public index, teacher drafts and regression tests.
const Catalog = (() => {
  const localMedia=/^(media-linear-systems\.html|media-pyramid-cone-sphere\.html|media-probability\.html|media-trigonometry\.html|media-statistics\.html|media-parallel-lines\.html|media-geometric-reasoning\.html|media-factoring-quadratic\.html|media-functions\.html|media-graph-practice\.html\?mode=student|media-congruence\.html|media-circle\.html|media-complex\.html|media-complex-lab\.html|media-quiz\.html)$/;
  const types = ['สื่อโต้ตอบ','สไลด์','วิดีโอ','เอกสาร','ใบงานออนไลน์','ใบงาน PDF','แบบทดสอบ'];
  const covers = { intersect:'กราฟเส้นตรงตัดกัน',solids:'กรวยและทรงกลม',dice:'ลูกเต๋า',rightAngle:'สามเหลี่ยมมุมฉาก', dotPlot:'แผนภาพจุด',parallel:'เส้นขนาน',compass:'วงเวียน',tiles:'แผ่นพีชคณิต', congruent:'สามเหลี่ยมเท่ากัน',inverse:'กราฟผกผัน',piecewise:'กราฟแบ่งช่วง',roots:'รากที่หก',quiz:'แบบทดสอบ', mapping:'การจับคู่', surface:'พื้นผิว', graph:'กราฟ', circle:'วงกลม', bars:'สถิติ', sets:'เซต', tree:'แผนภาพ',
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
  const path = s => !s.grade ? 'รวมระดับ · คณิตศาสตร์มัธยม' : 'ม.'+s.grade+' · เทอม '+s.term+' · '+subject(s)+(chapter(s)?' · '+chapterLabel(s):'');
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
      if (s.grade) counts[s.grade]++;
    }
    return counts;
  }
  // Normalize links copied during the transition to the view parameter.
  const previousLinks = new Map([
    ['3d-function.html?view=mapping&activity=mapping', '3d-function.html?view=mapping'],
    ['3d-function.html?view=3d&activity=surface', '3d-function.html?view=3d']
  ]);
  const destination=url=>previousLinks.get(url) || url;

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
      if (!optionalText(s.description,160) || !validName(s.name) || !validTags(s.tags) || (!(s.grade===0 && s.term===0 && s.course===3) && (![1,2,3,4,5,6].includes(s.grade) ||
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
    if (order===1) results.sort((a,b)=>(a.s.grade||7)-(b.s.grade||7) || a.s.term-b.s.term || a.s.course-b.s.course);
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
  return {types,covers,lessons,kind,subject,path,chapterLabel,sequence,validate,validUrl,filter,combine,gradeCounts,destination,shareURL};
})();
