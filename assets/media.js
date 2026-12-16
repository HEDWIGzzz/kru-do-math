// Bridge the original 3D controls to the library preference without replacing their scene handlers.
(() => {
  const root = document.documentElement;
  const page = root.dataset.media;
  if (root.dataset.chapter) {
    // These chapters manage their own scene, toolbar and shared theme preference.
    const ready = () => {
      if (window.KruChapterReady) window.KruProgress.opened(location.href);
      else showError();
    };
    if (window.KruChapterReady || document.readyState === 'complete') ready();
    else window.addEventListener('load', ready, {once:true});
    return;
  }
  const toggle = document.querySelector('#btn-theme, #btnThemeToggle');
  let dark = root.dataset.theme === 'dark';
  if (page === 'graph-practice') toggle.textContent = dark ? '☀️' : '🌙';
  else if (page !== 'quiz' && dark) toggle.click();

  function sync() {
    root.dataset.theme = dark ? 'dark' : 'light';
    root.classList.toggle('dark', dark);
    toggle.setAttribute('aria-label', dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด');
  }
  sync();
  toggle.addEventListener('click', () => {
    dark = !dark;
    sync();
    try { localStorage.setItem('kru-do-math:theme', dark ? 'dark' : 'light'); } catch {}
  });
  if (page==='complex-lab') {
    const bar=document.querySelector('header');
    new ResizeObserver(()=>{
      root.style.setProperty('--panel-top',Math.ceil(bar.getBoundingClientRect().bottom+8)+'px');
    }).observe(bar);
  }
  if (page==='complex-lab' && matchMedia('(max-width: 900px)').matches) {
    document.querySelector('#btn-toggle-hud').click();
    document.querySelector('#btn-toggle-panel').click();
  }
  if (page!=='quiz' && page!=='graph-practice' && !window.KruSceneReady) {
    showError();
    return;
  }
  window.KruProgress.opened(location.href);

  function showError() {
    const notice=document.createElement('div');
    notice.className='scene-error';
    notice.setAttribute('role','status');
    notice.textContent=root.dataset.chapter && !['parallel-lines','pyramid-cone-sphere'].includes(page)
      ? 'โหลดบทเรียนไม่ได้ กรุณาตรวจการเชื่อมต่ออินเทอร์เน็ต'
      : 'เปิดภาพ 3 มิติไม่ได้ กรุณาตรวจอินเทอร์เน็ตและใช้เบราว์เซอร์ที่รองรับ WebGL';
    const retry=document.createElement('button');
    retry.textContent='ลองอีกครั้ง';
    retry.onclick=()=>location.reload();
    notice.append(retry);
    document.body.append(notice);
  }
})();
