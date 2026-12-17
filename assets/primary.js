// Reuse each chapter's own theme control, including its canvas redraw.
(() => {
  const root=document.documentElement;
  const key='kru-do-math:theme';
  const back=document.querySelector('.kdm-route .back-library');
  if(location.hash.startsWith('#library?')){
    const params=new URLSearchParams(location.hash.slice(9));
    const target=new URL('index.html',location.href);
    for(const name of ['grade','tab','order','term','course']){
      const value=params.get(name);
      if((name==='grade'?/^p?[1-6]$/:name==='order'?/^[123]$/:/^[12]$/).test(value)) target.searchParams.set(name,value);
    }
    back.href=target.href;
  }
  window.addEventListener('load',()=>{
    const toggle=document.querySelector('button[id*="theme" i],button[id*="dark" i]');
    if(!root.dataset.theme){
      const sync=()=>{root.dataset.theme=root.classList.contains('dark')||document.body.classList.contains('dark')?'dark':'light'};
      sync();
      const watch=new MutationObserver(sync);
      for(const el of [root,document.body])watch.observe(el,{attributes:true,attributeFilter:['class']});
    }
    try{
      const saved=localStorage.getItem(key);
      if((saved==='dark'||saved==='light') && saved!==root.dataset.theme) toggle?.click();
    }catch{}
    new MutationObserver(()=>{
      try{localStorage.setItem(key,root.dataset.theme)}catch{}
    }).observe(root,{attributes:true,attributeFilter:['data-theme']});
    KruProgress.opened(location.href);
  });
})();
