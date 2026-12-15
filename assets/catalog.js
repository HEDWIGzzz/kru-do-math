// Pure catalog rules shared by the public index, teacher drafts and regression tests.
const Catalog = (() => {
  const types = ['สื่อโต้ตอบ','สไลด์','วิดีโอ','เอกสาร','ใบงานออนไลน์','ใบงาน PDF','แบบทดสอบ'];
  const covers = { mapping:'การจับคู่', surface:'พื้นผิว', graph:'กราฟ', circle:'วงกลม', bars:'สถิติ', sets:'เซต', tree:'แผนภาพ',
    prism:'รูปทรง 3 มิติ', line:'เส้นจำนวน', slope:'เส้นสัมผัส', complex:'ระนาบ',
    balance:'สมการ', tri:'สามเหลี่ยม', bell:'โค้งปกติ' };
  const kind = r => r.type.startsWith('ใบงาน') || r.type === 'แบบทดสอบ' ? 2 : 1;
  const subject = s => s.course === 1 ? 'คณิตพื้นฐาน' : 'คณิตเพิ่มเติม';
  const path = s => 'ม.'+s.grade+' · เทอม '+s.term+' · '+subject(s);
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
      counts[s.grade]++;
    }
    return counts;
  }
  // The current studio reads activity. Keep published view links and older drafts usable together.
  const studioLinks = new Map([
    ['3d-function.html?view=vertical', '3d-function.html?view=vertical'],
    ['3d-function.html?view=mapping', '3d-function.html?view=mapping&activity=mapping'],
    ['3d-function.html?view=3d', '3d-function.html?view=3d&activity=surface']
  ]);
  const studioURLs=new Set([...studioLinks.keys(), ...studioLinks.values()]);
  const destination=url=>studioLinks.get(url) || url;

  function shareURL(base,s,r) {
    if (r) return new URL(destination(r.url),base).href;
    const url=new URL('./',base);
    url.searchParams.set('set',s.id);
    return url.href;
  }

  function validUrl(url) {
    if (typeof url !== 'string' || !url || /[\x00-\x20\\]/.test(url)) return false;
    if (studioURLs.has(url)) return true;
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
      if (!optionalText(s.description,160) || !validName(s.name) || !validTags(s.tags) || ![1,2,3,4,5,6].includes(s.grade) ||
          ![1,2].includes(s.term) || ![1,2].includes(s.course) || !Object.hasOwn(covers,s.cover))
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
    if (order===1) results.sort((a,b)=>a.s.grade-b.s.grade || a.s.term-b.s.term || a.s.course-b.s.course);
    if (order===2) results.sort((a,b)=>(a.r||a.s).name.localeCompare((b.r||b.s).name,'th'));
    return results;
  }

  // Publish only one selected draft, preserving any unrelated changes in the live file.
  function combine(current,draft) {
    const original = current.find(s=>s.id===draft.item.id) || null;
    if (JSON.stringify(original)!==JSON.stringify(draft.base))
      throw Error('ชุดนี้มีการเปลี่ยนแปลงบนเว็บแล้ว กรุณาเปิดฉบับล่าสุดเพื่อตรวจทานอีกครั้ง');
    return validate([draft.item,...current.filter(s=>s.id!==draft.item.id)]);
  }
  return {types,covers,kind,subject,path,validate,validUrl,filter,combine,gradeCounts,destination,shareURL};
})();
