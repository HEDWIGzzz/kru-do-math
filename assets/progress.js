// Store one last result per activity. Never persist names, answers or raw URLs here.
window.KruProgress = (() => {
  const root=new URL('.',location.href);
  const prefix='kru-do-math:progress:v1:'+root.pathname+':';
  const views={graph:'vertical',mapping:'mapping',surface:'3d'};
  const worksheet='m4-functions-graph';
  const scored=new Set([worksheet,'media-graph-practice','media-quiz']);
  function identify(raw) {
    const url=new URL(raw,root);
    if (url.origin===root.origin) {
      const page=url.pathname.slice(root.pathname.length);
      if(url.pathname.startsWith(root.pathname) && /^m1-t[12]-0[1-5]-[a-z0-9-]+\.html$/.test(page)) return page.slice(0,8);
      if(url.pathname.startsWith(root.pathname) && /^p[1-6]-\d{2}-[a-z0-9-]+\.html$/.test(page)) return page.slice(0,5);
      if (url.pathname.startsWith(root.pathname) && /^media-[a-z-]+\.html$/.test(page)) return page.slice(0,-5);
      if (url.pathname===root.pathname+'m2.html') {
        const lesson=globalThis.KruM2?.file(url.searchParams.get('chapter') || 1);
        if(lesson) return lesson.slice(0,-5);
      }
      if (url.pathname===root.pathname+'worksheet.html') return worksheet;
      if (url.pathname===root.pathname+'3d-function.html') {
        const view=url.searchParams.get('view');
        if (Object.values(views).includes(view)) return view;
        const legacy=url.searchParams.get('activity');
        return Object.hasOwn(views,legacy)?views[legacy]:views.graph;
      }
    }
    // A stable local identifier for links to PDFs and external resources.
    let hash=2166136261;
    for (const char of url.href) hash=Math.imul(hash^char.charCodeAt(0),16777619);
    return 'link-'+(hash>>>0).toString(36);
  }
  function save(id,value) {
    try {
      localStorage.setItem(prefix+id,JSON.stringify({...value,at:Date.now()}));
      return true;
    } catch { return false; }
  }
  function visit(mode) {
    if (Object.hasOwn(views,mode)) return save(views[mode],{});
    return false;
  }
  function opened(url) {
    const id=identify(url);
    return (id.startsWith('m1-t') || id.startsWith('p') || id.startsWith('link-') || (id.startsWith('media-') && !scored.has(id))) && save(id,{});
  }
  function valid(score,total) {
    return Number.isInteger(total) && total>0 && Number.isInteger(score) && score>=0 && score<=total;
  }
  function complete(score,total,id=worksheet) {
    return scored.has(id) && valid(score,total) && save(id,{score,total});
  }
  function label(id) {
    try {
      const value=JSON.parse(localStorage.getItem(prefix+id));
      if (!value || !Number.isFinite(value.at)) return '';
      if (!scored.has(id)) return 'ดูแล้ว';
      return valid(value.score,value.total)?'ทำแล้ว • '+value.score+'/'+value.total:'';
    } catch { return ''; }
  }
  function summary(ids) {
    const results=ids.map(label);
    const count=results.filter(Boolean).length;
    if (!count) return '';
    if (ids.length===1) return results[0];
    const scores=results.filter(t=>t.startsWith('ทำแล้ว'));
    const score=scores.length===1 && scores[0];
    return 'ทำกิจกรรมแล้ว '+count+'/'+ids.length+(score?' · ใบงาน '+score.split(' • ')[1]:'');
  }
  function keys() {
    try {
      return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k?.startsWith(prefix));
    } catch { return []; }
  }
  // Each achievement has its own key so repeated attempts and parallel tabs are safe.
  const starPrefix=prefix+'star:';
  const memory=new Set();
  let limited=false;
  const validKey=id=>/^(?:m1-t[12]-0[1-5]|p[1-6]-\d{2}|vertical|mapping|3d|media-[a-z-]+|m4-functions-graph)$/.test(id);
  function starKey(id,n){return starPrefix+id+':'+n}
  function hasStar(key) {
    if(memory.has(key))return true;
    try { if(localStorage.getItem(key)==='1')return true; }
    catch { limited=true; }
    try {
      if(sessionStorage.getItem(key)==='1'){limited=true;return true}
    }catch {}
    return false;
  }
  function marks(id){
    return [0,1,2].map(n=>validKey(id)&&hasStar(starKey(id,n)));
  }
  function award(id,n) {
    if(!validKey(id)||![0,1,2].includes(n))return false;
    const k=starKey(id,n);
    if(hasStar(k))return false;
    try { localStorage.setItem(k,'1'); }
    catch {
      limited=true;
      try { sessionStorage.setItem(k,'1'); }catch { memory.add(k); }
    }
    return true;
  }
  function tempKeys(){
    try{
      return Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)).filter(k=>k?.startsWith(starPrefix));
    }catch{return []}
  }
  function starCount(){
    const all=new Set([...keys(),...tempKeys(),...memory]);
    return [...all].filter(k=>{
      if(!k.startsWith(starPrefix))return false;
      const [id,n,...more]=k.slice(starPrefix.length).split(':');
      return !more.length&&validKey(id)&&/^[012]$/.test(n)&&hasStar(k);
    }).length;
  }
  function clear() {
    try {
      for (const key of keys()) localStorage.removeItem(key);
      for (const key of tempKeys()) sessionStorage.removeItem(key);
      memory.clear();
      return true;
    } catch { return false; }
  }
  return {identify,visit,opened,complete,summary,clear,has:()=>keys().length>0||memory.size>0||tempKeys().length>0,
    marks,award,starCount,limited:()=>limited,
    changed:key=>key===null || key.startsWith(prefix)};
})();
