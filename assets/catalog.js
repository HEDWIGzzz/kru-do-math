// Pure catalog rules shared by the public index, teacher drafts and regression tests.
const Catalog = (() => {
  const localMedia=/^(media-linear-systems\.html|media-pyramid-cone-sphere\.html|media-probability\.html|media-trigonometry\.html|media-statistics\.html|media-parallel-lines\.html|media-geometric-reasoning\.html|media-factoring-quadratic\.html|media-functions\.html|media-graph-practice\.html\?mode=student|media-congruence\.html|media-circle\.html|media-complex\.html|media-complex-lab\.html|media-quiz\.html)$/;
  const types = ['สื่อโต้ตอบ','สไลด์','วิดีโอ','เอกสาร','ใบงานออนไลน์','ใบงาน PDF','แบบทดสอบ'];
  const covers = { intersect:'กราฟเส้นตรงตัดกัน',solids:'กรวยและทรงกลม',dice:'ลูกเต๋า',rightAngle:'สามเหลี่ยมมุมฉาก', dotPlot:'แผนภาพจุด',parallel:'เส้นขนาน',compass:'วงเวียน',tiles:'แผ่นพีชคณิต', congruent:'สามเหลี่ยมเท่ากัน',inverse:'กราฟผกผัน',piecewise:'กราฟแบ่งช่วง',roots:'รากที่หก',quiz:'แบบทดสอบ', mapping:'การจับคู่', surface:'พื้นผิว', graph:'กราฟ', circle:'วงกลม', bars:'สถิติ', sets:'เซต', tree:'แผนภาพ',
    prism:'รูปทรง 3 มิติ', line:'เส้นจำนวน', slope:'เส้นสัมผัส', complex:'ระนาบ',
    balance:'สมการ', tri:'สามเหลี่ยม', bell:'โค้งปกติ' };
  const kind = r => r.type.startsWith('ใบงาน') || r.type === 'แบบทดสอบ' ? 2 : 1;
  const subject = s => s.course===3 ? 'คณิตรวม' : s.course === 1 ? 'คณิตพื้นฐาน' : 'คณิตเพิ่มเติม';
  // One curriculum order shared by local resources, teacher drafts and Sheets.
  const termTwo = {
    2: ["m2-statistics", "m2-congruence", "m2-parallel-lines", "m2-geometric-reasoning", "m2-factoring-quadratic"],
    3: ["m3-linear-systems", "m3-circle", "m3-pyramid-cone-sphere", "m3-probability", "m3-trigonometry"]
  };
  const chapter = s => s.term===2 && s.course===1 && Object.hasOwn(termTwo,s.grade)
    ? termTwo[s.grade].indexOf(s.id)+1 : 0;
  const chapterLabel = s => chapter(s) ? 'บทที่ '+chapter(s) : '';
  function sequence(sets) {
    // Keep pinned and unrelated sets in place. Each grade has its own chapter order.
    const result=sets.slice();
    for (const grade of Object.keys(termTwo)) {
      const positions=[];
      sets.forEach((s,i)=>{
        if (s.grade===Number(grade) && !s.pinned && chapter(s)) positions.push(i);
      });
      const ordered=positions.map(i=>sets[i]).sort((a,b)=>chapter(a)-chapter(b));
      positions.forEach((position,i)=>{result[position]=ordered[i]});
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
    if (localMedia.test(url)) return true;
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
  return {types,covers,kind,subject,path,chapterLabel,sequence,validate,validUrl,filter,combine,gradeCounts,destination,shareURL};
})();
