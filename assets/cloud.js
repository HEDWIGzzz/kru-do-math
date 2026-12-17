// Public resource adapter. Do not persist private API responses.
const Cloud = (() => {
  const endpoint = window.KruSheetsUrl;
  const subjects = ['คณิตพื้นฐาน','คณิตเพิ่มเติม','คณิตรวม'];
  const covers = new Map([
    ['3d-function.html?view=mapping','mapping'],['3d-function.html?view=3d','surface'],
    ['worksheet.html?mode=student','slope']
  ]);
  const media={
    "media-linear-systems.html": ["intersect", "3 หัวข้อ"],
    "media-pyramid-cone-sphere.html": ["solids", "3 หัวข้อ"],
    "media-probability.html": ["dice", "3 หัวข้อ"],
    "media-trigonometry.html": ["rightAngle", "3 หัวข้อ"],
    "media-functions.html": [
      "inverse",
      "6 บทเรียน"
    ],
    "media-graph-practice.html?mode=student": [
      "piecewise",
      "10 ข้อ • ตรวจอัตโนมัติ"
    ],
    "media-congruence.html": [
      "congruent",
      "10 สไลด์"
    ],
    "media-circle.html": [
      "circle",
      "3 หัวข้อ"
    ],
    "media-complex.html": [
      "complex",
      "7 หัวข้อ"
    ],
    "media-complex-lab.html": [
      "roots",
      "4 โหมด"
    ],
    "media-quiz.html": [
      "quiz",
      "20 ข้อตั้งต้น • มีคำใบ้"
    ],
    "media-statistics.html": [
      "dotPlot",
      "4 หัวข้อ"
    ],
    "media-parallel-lines.html": [
      "parallel",
      "4 หัวข้อ"
    ],
    "media-geometric-reasoning.html": [
      "compass",
      "3 หัวข้อ"
    ],
    "media-factoring-quadratic.html": [
      "tiles",
      "4 หัวข้อ"
    ]
  };
  const topics=new Map([
    ["[3,2,1,\"ระบบสมการเชิงเส้นสองตัวแปร\"]", ["m3-linear-systems", "intersect"]],
    ["[3,2,1,\"พีระมิด กรวย และทรงกลม\"]", ["m3-pyramid-cone-sphere", "solids"]],
    ["[3,2,1,\"ความน่าจะเป็น\"]", ["m3-probability", "dice"]],
    ["[3,2,1,\"อัตราส่วนตรีโกณมิติ\"]", ["m3-trigonometry", "rightAngle"]],
    ["[2,2,1,\"สถิติ (2)\"]", ["m2-statistics", "dotPlot"]],
    ["[2,2,1,\"เส้นขนาน\"]", ["m2-parallel-lines", "parallel"]],
    ["[2,2,1,\"การให้เหตุผลทางเรขาคณิต\"]", ["m2-geometric-reasoning", "compass"]],
    ["[2,2,1,\"การแยกตัวประกอบของพหุนามดีกรีสอง\"]", ["m2-factoring-quadratic", "tiles"]],
    ["[2,2,1,\"ความเท่ากันทุกประการ\"]", ["m2-congruence", "congruent"]],
    ["[3,2,1,\"วงกลม\"]", ["m3-circle", "circle"]],
    ["[5,2,2,\"จำนวนเชิงซ้อน\"]", ["m5-complex", "complex"]],
    ["[0,0,3,\"ทบทวนคณิตศาสตร์มัธยม\"]", ["math-practice", "quiz"]]
  ]);
  for (const [id,row] of Object.entries(Catalog.lessons)) {
    const [grade,term,course,,unit,slug,cover,badge]=row;
    topics.set(JSON.stringify([grade,term,course,unit]),[id,cover]);
    media['media-'+slug+'.html']=[cover,badge];
  }
  for(const [id,[grade,term,course,,unit,url,cover,badge]] of Object.entries(Catalog.standalone)){
    topics.set(JSON.stringify([grade,term,course,unit]),[id,cover]);
    media[url]=[cover,badge];
  }
  const messages = {
    PIN:'PIN ไม่ถูกต้อง กรุณาลองอีกครั้ง', WAIT:'กรอก PIN ผิดหลายครั้ง กรุณารอ 1 นาที',
    SETUP:'ตรวจการตั้งค่า PIN และรัน setup ใน Apps Script', HEADER:'ชื่อคอลัมน์ในชีตไม่ตรงกับ Code.gs',
    INPUT:'ตรวจข้อมูลให้ครบตามรูปแบบในคู่มือ', URL:'ใช้ลิงก์ HTTPS หรือเส้นทางไฟล์ในคลัง',
    DUPLICATE:'มีลิงก์นี้ในชุดแล้ว', CONFLICT:'รายการเปลี่ยนแล้ว กรุณากลับไปโหลดข้อมูลล่าสุด',
    BUSY:'ชีตมีการใช้งานอยู่ กรุณาลองใหม่'
  };

  // Group by curriculum dimensions. The set ID survives row sorting, pinning and link edits.
  function topicId(key) {
    let hash=2166136261;
    for (let i=0;i<key.length;i++) hash=Math.imul(hash^key.charCodeAt(i),16777619);
    return 'unit-'+(hash>>>0).toString(36);
  }
  function catalog(rows) {
    if (!Array.isArray(rows)) throw Error(messages.INPUT);
    const groups=new Map(), ids=new Set();
    for (const row of [...rows].sort((a,b)=>Number(b.pinned)-Number(a.pinned))) {
      const {id,title,grade,term,subject,unit,type,url,description,tags,pinned,updatedAt}=row;
      if (typeof id!=='string' || !id.trim() || ids.has(id) || typeof pinned!=='boolean' ||
          !Number.isFinite(Date.parse(updatedAt))) throw Error(messages.INPUT);
      ids.add(id);
      const course=subjects.indexOf(subject)+1;
      const key=JSON.stringify([grade,term,course,unit]);
      const original=grade===4 && term===2 && course===1 && unit==='ความสัมพันธ์และฟังก์ชัน';
      const [setId,art]=topics.get(key)||[topicId(key),'graph'];
      const [cover,badge]=media[url]||[covers.get(url)||'graph',url==='worksheet.html?mode=student'?'10 ข้อ • ตรวจอัตโนมัติ':''];
      if (!groups.has(key)) groups.set(key,{
        id:original?'m4-functions':setId,name:unit,grade,term,course,cover:art,pinned,
        tags:original?'ฟังก์ชั่น ฟังก์ชัน 3D ความสัมพันธ์และฟังก์ชัน':'',
        description:original?'ใช้กราฟและแผนภาพตรวจว่าความสัมพันธ์ใดเป็นฟังก์ชัน':description,
        resources:[]
      });
      groups.get(key).resources.push({name:title,type,url,description,tags,cover,badge});
    }
    return Catalog.sequence(Catalog.validate([...groups.values()]));
  }

  async function request(action,body) {
    if (!endpoint) throw Error(messages.SETUP);
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),30000);
    let data;
    try {
      const options={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal};
      if (body) Object.assign(options,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({...body,action})});
      const response=await fetch(endpoint+(body?'':'?action=resources'),options);
      if (!response.ok) throw Error();
      data=await response.json();
    } catch {
      throw Error('ติดต่อชีตไม่ได้ ตรวจการเชื่อมต่อและโหลดข้อมูลล่าสุดก่อนลองใหม่');
    } finally { clearTimeout(timer); }
    if (data?.ok!==true) throw Error(messages[data?.error] || 'ตรวจ URL และการตั้งค่า Apps Script');
    if (action==='scores') {
      if (!Array.isArray(data.submissions)) throw Error(messages.INPUT);
      return data.submissions;
    }
    catalog(data.resources);
    return data.resources;
  }

  // The cache key is scoped to the deployment. An empty result is authoritative.
  function source({read,save,load,display,status}) {
    const key='resources-v1:'+endpoint;
    let revision=0;
    function publish(rows) {
      const sets=catalog(rows);
      revision++;
      display(sets,true);
      status(save(key,rows)?'':'แสดงข้อมูลล่าสุดแล้ว แต่เบราว์เซอร์ไม่อนุญาตให้เก็บแคช');
    }
    async function refresh() {
      const current=++revision;
      if (!endpoint) {
        try { display(await load(),true); status(''); }
        catch { status('โหลดคลังไม่ได้',true); }
        return;
      }
      let provisional=null;
      try { provisional=catalog(read(key,null)); } catch {}
      if (provisional) display(provisional,false);
      const local=provisional ? Promise.resolve(provisional) : load().then(sets=>{
        if (current===revision) display(sets,false);
        return sets;
      }).catch(()=>null);
      try {
        const rows=await request('resources');
        if (current===revision) publish(rows);
      } catch {
        const fallback=await local;
        if (current!==revision) return;
        if (fallback) display(fallback,true);
        status(fallback?'เชื่อมชีตไม่ได้ กำลังแสดง'+(provisional?'ข้อมูลที่บันทึกไว้':'คลังเริ่มต้น'):'โหลดคลังไม่ได้',true);
      }
    }
    return {refresh,publish};
  }

  function csv(rows) {
    const fields=['timestamp','studentName','classRoom','studentNo','worksheetId','score','total','answersJson'];
    function cell(value) {
      const text=String(value??'');
      return '"' + (/^\s*[=+@-]/.test(text)?"'":'') + text.replaceAll('"','""') + '"';
    }
    return '\uFEFF'+[fields,...rows.map(row=>fields.map(field=>row[field]))]
      .map(line=>line.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  return {endpoint,subjects,catalog,request,source,csv};
})();
