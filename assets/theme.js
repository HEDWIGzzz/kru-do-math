// Apply the saved choice before first paint, including when storage is blocked.
(() => {
  const key = 'kru-do-math:theme';
  const root = document.documentElement;
  try {
    root.dataset.theme = localStorage.getItem(key) === 'dark' ? 'dark' : 'light';
  } catch { root.dataset.theme = 'light'; }

  function syncLabel() {
    const dark = root.dataset.theme === 'dark';
    for (const button of document.querySelectorAll('.theme')) {
      button.title = dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด';
      button.setAttribute('aria-label', button.title);
    }
  }
  document.addEventListener('DOMContentLoaded', syncLabel);
  document.addEventListener('click', event => {
    if (!event.target.closest('.theme')) return;
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(key, root.dataset.theme); } catch {}
    syncLabel();
    document.dispatchEvent(new Event('kdm-theme'));
  });
})();

// Only restore known filters. A copied activity link has no return fragment.
document.addEventListener('DOMContentLoaded',()=>{
  if (!location.hash.startsWith('#library?')) return;
  const from = new URLSearchParams(location.hash.slice('#library?'.length));
  const target = new URL('index.html',location.href);
  for (const key of ['grade','tab','term','course','order']) {
    const value=from.get(key);
    if (key==='grade' && /^p[1-6]$/.test(value) || /^[1-6]$/.test(value) && (key==='grade' || +value<=(key==='order'?3:2))) target.searchParams.set(key,value);
  }
  document.querySelectorAll('.back-library').forEach(a=>a.href=target.href);
});
