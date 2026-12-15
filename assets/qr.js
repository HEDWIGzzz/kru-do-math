// Encode locally. Link contents never go to a QR service.
window.KruQR = (() => {
  function encode(value) {
    const url=new URL(value);
    if (!['https:','http:'].includes(url.protocol) || url.username || url.password)
      throw Error('กรุณาเปิดคลังผ่านเว็บไซต์ก่อนสร้าง QR Code');
    // URL.href percent-encodes non-ASCII paths and query parameters.
    try {
      const code=qrcode(0,'M');
      code.addData(url.href,'Byte');
      code.make();
      return code.createSvgTag({cellSize:1,margin:4,scalable:true,title:'QR Code สำหรับนักเรียน'});
    } catch { throw Error('สร้าง QR Code ไม่ได้ กรุณาคัดลอกลิงก์ให้นักเรียนแทน'); }
  }

  function present(items,{deadline,onExpire}={}) {
    if (!items.length) return;
    const dialog=document.createElement('dialog');
    dialog.id='qr-display';
    dialog.setAttribute('aria-labelledby','qr-heading');
    dialog.innerHTML=
      '<div class="qr-controls"><b>KRU DO MATH</b><button type="button" class="qr-full">เต็มจอ</button>'+
      '<button type="button" class="qr-close" autofocus>ปิด</button></div>'+
      '<div class="qr-stage"><div class="qr-frame"></div><div class="qr-info">'+
      '<p class="qr-action">สแกนเพื่อเปิดกิจกรรม</p><h2 id="qr-heading"></h2>'+
      '<p class="qr-note"></p><p class="qr-host" dir="ltr"></p>'+
      '<label>เลือกสื่อหรือใบงาน<select></select></label>'+
      '<p class="qr-status" role="status"></p></div></div>';
    const find=selector=>dialog.querySelector(selector);
    const picker=find('select'),frame=find('.qr-frame'),full=find('.qr-full'),status=find('.qr-status');
    picker.parentElement.hidden=items.length<2;
    items.forEach(({title,group},i)=>picker.add(new Option((group?group+' · ':'')+title,String(i))));
    const display=()=>{
      const item=items[picker.selectedIndex];
      find('h2').textContent=item.title;
      find('.qr-note').textContent=item.note;
      find('.qr-host').textContent='';
      frame.replaceChildren();
      full.disabled=false;
      status.textContent='';
      try {
        frame.innerHTML=encode(item.url);
        find('.qr-host').textContent=new URL(item.url).host;
      } catch (error) { full.disabled=true;status.textContent=error.message; }
    };
    picker.onchange=display;
    let ownsScreen=false;
    const root=document.documentElement;
    const current=()=>document.fullscreenElement || document.webkitFullscreenElement;
    const request=root.requestFullscreen || root.webkitRequestFullscreen;
    const exit=document.exitFullscreen || document.webkitExitFullscreen;
    // Keep the enlarged layout usable in embedded browsers and on tablets
    // where requesting native fullscreen is unsupported or refused.
    function zoom(active) {
      dialog.classList.toggle('qr-zoom',active);
      full.textContent=active?'ออกจากเต็มจอ':'เต็มจอ';
      full.setAttribute('aria-pressed',String(active));
      dialog.scrollTop=0;
    }
    const sync=()=>{
      if (ownsScreen && !current()) {
        ownsScreen=false;
        zoom(false);
      }
    };
    async function release() {
      if (ownsScreen && current()===root) {
        try { await exit.call(document); } catch { /* Browser controls can still exit fullscreen. */ }
      }
      ownsScreen=false;
    }
    full.onclick=async()=>{
      const expand=!dialog.classList.contains('qr-zoom');
      zoom(expand);
      if (!expand) return release();
      if (!request || !exit || current()) return;
      try {
        await request.call(root);
        ownsScreen=true;
        if (!dialog.open || !dialog.classList.contains('qr-zoom')) await release();
      } catch { /* The full-viewport QR remains available. */ }
    };
    const close=()=>dialog.close();
    find('.qr-close').onclick=close;
    const checkTime=()=>{
      if (deadline && Date.now()>=deadline) {
        close();
        onExpire?.();
      }
    };
    let timer;
    dialog.onclose=()=>{
      clearInterval(timer);
      document.removeEventListener('fullscreenchange',sync);
      document.removeEventListener('webkitfullscreenchange',sync);
      document.removeEventListener('visibilitychange',checkTime);
      window.removeEventListener('pagehide',close);
      dialog.remove();
      release();
    };
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('webkitfullscreenchange',sync);
    window.addEventListener('pagehide',close);
    document.body.append(dialog);
    display();
    dialog.showModal();
    if (deadline) {
      timer=setInterval(checkTime,1000);
      document.addEventListener('visibilitychange',checkTime);
      checkTime();
    }
  }
  return {encode,present};
})();
