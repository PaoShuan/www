'use strict';

(() => {
  const path=location.pathname;
  const root=path==='/' || path==='/index.html';
  const portfolio=path==='/works/' || path==='/works/index.html';
  const embedded=window!==parent && name==='zhawu-horizon';
  const connection=navigator.connection || {};
  const projects=['llm-index-2030','rainy-night-shop','lake-garden','black-hole-game','wireframe-cube','particle-emblem','chen'];
  const shared=['works/loading.js','works/passage.js','works/horizon.js','works/instrument.js','works/orbital.js','works/rotor.js'];
  const queue=new Set();
  const state={mode:'',shown:0,timer:0,done:0,total:0,session:0};
  let workerRegistration;
  const holder=document.createElement('div');
  holder.className='site-load';
  holder.setAttribute('role','status');
  holder.setAttribute('aria-live','polite');
  holder.innerHTML='<div class="site-load__mark" aria-hidden="true"><svg viewBox="0 0 100 100"><g class="site-load__outer"><circle cx="50" cy="50" r="30" pathLength="100" stroke-dasharray="86 100"></circle><circle cx="69.8" cy="50" r="1.6"></circle><circle cx="30.2" cy="50" r="1.6"></circle></g><g class="site-load__inner"><circle cx="50" cy="50" r="10.2" pathLength="100" stroke-dasharray="86 100"></circle></g><circle class="site-load__spark" cx="50" cy="16" r="1.15"></circle></svg></div><div class="site-load__text">正在建立链路</div><div class="site-load__detail">ARCHIVE NETWORK · 00</div>';
  const style=document.createElement('style');
  style.textContent='.site-load{--load-ink:#9be14a;--load-muted:#969d9c;position:fixed;z-index:2147483000;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px;background:#05090cf5;color:#eff4e9;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .28s ease,visibility .28s}.site-load[data-visible="true"]{opacity:1;visibility:visible;pointer-events:auto}.site-load[data-mode="progress"]{inset:auto auto max(22px,env(safe-area-inset-bottom));left:50%;display:flex;flex-direction:row;gap:11px;width:max-content;max-width:calc(100vw - 28px);padding:9px 15px;border:1px solid #9be14a45;background:#081014ef;box-shadow:0 8px 26px #0008;transform:translateX(-50%);pointer-events:none}.site-load__mark{width:72px;height:72px}.site-load[data-mode="progress"] .site-load__mark{width:26px;height:26px}.site-load svg{width:100%;height:100%;overflow:visible}.site-load svg g{transform-box:view-box;transform-origin:50px 50px}.site-load__outer{animation:site-orbit 10.472s linear infinite}.site-load__inner{animation:site-orbit-reverse 4.488s linear infinite}.site-load__outer circle,.site-load__inner circle,.site-load__spark{fill:none;stroke:var(--load-ink);stroke-width:2;stroke-linecap:round}.site-load__outer circle:not(:first-child){fill:var(--load-ink);stroke:none}.site-load__inner circle{stroke:var(--load-muted);stroke-width:1.2}.site-load__spark{fill:var(--load-ink);stroke:none;animation:site-spark 1.8s ease-in-out infinite}.site-load__text{font:600 13px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.12em}.site-load__detail{color:#858d92;font:10px/1.3 ui-monospace,Consolas,monospace;letter-spacing:.1em}.site-load[data-mode="progress"] .site-load__detail{display:none}.site-load[data-visible="false"]{transition-delay:.35s}@keyframes site-orbit{to{transform:rotate(360deg)}}@keyframes site-orbit-reverse{to{transform:rotate(-360deg)}}@keyframes site-spark{0%,100%{opacity:.35;transform:scale(.72)}50%{opacity:1;transform:scale(1.3)}}@media(prefers-reduced-motion:reduce){.site-load *{animation:none!important;transition:none!important}.site-load__spark{opacity:1}}';
  document.documentElement.append(style,holder);

  function label(text){
    const prefix=state.mode==='progress' ? '预载节点' : text;
    holder.querySelector('.site-load__text').textContent=prefix;
    holder.querySelector('.site-load__detail').textContent=state.mode==='progress' ? `${String(state.done).padStart(2,'0')} / ${String(state.total).padStart(2,'0')} · ARCHIVE NETWORK` : 'ARCHIVE NETWORK · 00';
  }

  function show(text='正在载入作品',mode='full'){
    clearTimeout(state.timer);
    state.session++;
    state.mode=mode;
    state.shown=performance.now();
    holder.dataset.mode=mode;
    holder.dataset.visible='false';
    label(text);
    state.timer=setTimeout(()=>holder.dataset.visible='true',mode==='progress' ? 650 : mode==='full' ? 0 : 160);
  }

  function hide(){
    clearTimeout(state.timer);
    const session=state.session;
    const wait=Math.max(0,520-(performance.now()-state.shown));
    setTimeout(()=>{if(session===state.session)holder.dataset.visible='false';},wait);
  }

  function worker(){
    if(!('serviceWorker' in navigator) || location.protocol==='file:' || workerRegistration)return workerRegistration;
    workerRegistration=navigator.serviceWorker.register('/works/cache-worker.js',{scope:'/'}).catch(error=>{
      workerRegistration=null;
      console.warn('本地缓存不可用',error);
      return null;
    });
    workerRegistration=workerRegistration.then(async registration=>{
      if(!registration)return null;
      await Promise.race([navigator.serviceWorker.ready,new Promise(resolve=>setTimeout(resolve,2200))]);
      return registration;
    });
    return workerRegistration;
  }

  async function prefetch(urls){
    const unique=[...new Set(urls.map(url=>new URL(url,location.origin).href))].filter(url=>new URL(url).origin===location.origin);
    unique.forEach(url=>queue.add(url));
    state.total=queue.size;state.done=0;
    if(!queue.size)return;
    if(connection.saveData)return;
    let session=state.session;
    if(root || portfolio){
      show('正在预取作品','progress');
      session=state.session;
    }
    const pending=[...queue];queue.clear();
    const registration=await worker();
    const controller=registration?.active || navigator.serviceWorker.controller;
    if(controller){
      function onProgress(event){
        const progress=event.data || {};
        if(progress.type!=='PRECACHE_PROGRESS' && progress.type!=='PRECACHE_DONE')return;
        state.done=progress.finished;state.total=progress.total;
        if(state.session===session){label('正在预取作品');if(progress.type==='PRECACHE_DONE' && (root || portfolio))hide();}
        if(progress.type==='PRECACHE_DONE'){
          navigator.serviceWorker.removeEventListener('message',onProgress);
        }
      }
      navigator.serviceWorker.addEventListener('message',onProgress);
      controller.postMessage({type:'PRECACHE',urls:pending});
    }else{
      const small=pending.slice(0,8);
      await Promise.all(small.map(async url=>{
        try{const response=await fetch(url,{credentials:'same-origin',cache:'force-cache',priority:'low'});if(response.ok)await response.arrayBuffer();}catch{}
        state.done++;
        if(state.session===session)label('正在预取作品');
      }));
    }
  }

  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    const link=event.target.closest('a[href]');
    if(!link || link.target==='_blank' || link.hasAttribute('download') || link.matches('.choice,.back,#back,.open,.work'))return;
    const destination=new URL(link.href,location.href);
    if(destination.origin!==location.origin || destination.pathname===location.pathname)return;
    event.preventDefault();
    if(embedded){parent.postMessage({type:'horizon:navigate',href:destination.href},location.origin);return;}
    show('正在接驳作品','full');
    setTimeout(()=>location.assign(destination.href),120);
  });

  addEventListener('load',()=>{
    if(state.mode==='full')hide();
  },{once:true});
  setTimeout(()=>{
    if(state.mode==='full')hide();
  },9000);

  if(!root && !portfolio && !embedded && !path.includes('/particle-emblem/') && document.referrer){
    try{if(new URL(document.referrer).origin===location.origin)show('正在接驳作品','full');}catch{}
  }

  const idle=(callback,timeout)=>'requestIdleCallback' in window ? requestIdleCallback(callback,{timeout}) : setTimeout(callback,timeout);
  if(root){
    idle(()=>{
      worker();
      const archive=document.querySelector('.choice[href]')?.href;
      const targets=['/',...shared,archive,...projects.map(slug=>`${slug}/index.html`)];
      prefetch(targets);
      prefetchThree();
    },650);
  }else if(portfolio){
    idle(async()=>{
      await prefetch([...document.querySelectorAll('.work[href]')].map(link=>link.href));
      prefetchThree();
    },850);
  }

  function prefetchThree(){
    if(connection.saveData || connection.effectiveType==='slow-2g' || connection.effectiveType==='2g')return;
    for(const path of ['build/three.module.js','examples/jsm/controls/OrbitControls.js','examples/jsm/postprocessing/EffectComposer.js','examples/jsm/postprocessing/RenderPass.js','examples/jsm/postprocessing/UnrealBloomPass.js','examples/jsm/postprocessing/OutputPass.js']){
      const preload=document.createElement('link');
      preload.rel='prefetch';preload.as='script';preload.crossOrigin='anonymous';preload.fetchPriority='low';
      preload.href=`https://unpkg.com/three@0.160.0/${path}`;
      document.head.append(preload);
    }
  }

  window.siteLoading={begin:show,end:hide,prefetch};
  worker();
})();
