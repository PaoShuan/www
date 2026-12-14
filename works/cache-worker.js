'use strict';

const cacheName='zhawu-archive-v2';

self.addEventListener('install',event=>{
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith('zhawu-archive-') && key!==cacheName)await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message',event=>{
  const data=event.data || {};
  if(data.type!=='PRECACHE' || !event.source || !Array.isArray(data.urls))return;
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const urls=[...new Set(data.urls)].filter(value=>{
      try{
        const url=new URL(value,self.location.origin);
        return url.origin===self.location.origin && /^\/(|works|llm-index-2030|rainy-night-shop|lake-garden|black-hole-game|wireframe-cube|particle-emblem|chen)(\/|$)/.test(url.pathname);
      }catch{return false;}
    });
    const connection=self.navigator.connection || {};
    const limit=connection.saveData ? 3 : connection.effectiveType==='slow-2g' ? 4 : connection.effectiveType==='2g' ? 5 : 9;
    const selected=urls.slice(0,limit);
    let cursor=0,finished=0;
    async function worker(){
      while(cursor<selected.length){
        const url=selected[cursor++];
        try{
          const response=await fetch(url,{cache:'reload',credentials:'same-origin'});
          if(response.ok)await cache.put(url,response);
        }catch{}
        finished++;
        event.source.postMessage({type:'PRECACHE_PROGRESS',finished,total:selected.length,url});
      }
    }
    await Promise.all(Array.from({length:connection.effectiveType==='2g'||connection.effectiveType==='slow-2g'?1:2},worker));
    event.source.postMessage({type:'PRECACHE_DONE',finished,total:selected.length});
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET' || url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      const network=fetch(request).then(async response=>{
        if(response.ok && /^\/(|works|llm-index-2030|rainy-night-shop|lake-garden|black-hole-game|wireframe-cube|particle-emblem|chen)(\/|$)/.test(url.pathname))await cache.put(new Request(url.href,{credentials:'same-origin'}),response.clone());
        return response;
      });
      event.waitUntil(network.catch(()=>{}));
      try{
        if(self.navigator.onLine===false){
          for(const path of [url.href,url.pathname,url.pathname.endsWith('/')?`${url.pathname}index.html`:`${url.pathname}/`]){
            const saved=await cache.match(path);if(saved)return saved;
          }
        }
        return await Promise.race([network,new Promise((_,reject)=>setTimeout(()=>reject(Error('network timeout')),2200))]);
      }catch{
        for(const path of [url.href,url.pathname,url.pathname.endsWith('/')?`${url.pathname}index.html`:`${url.pathname}/`]){
          const saved=await cache.match(path);if(saved)return saved;
        }
        throw Error('页面暂时无法连接');
      }
    })());
    return;
  }
  if(/\.(js|css)$/.test(url.pathname))event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    const saved=await cache.match(request);
    const network=fetch(request).then(response=>{
      if(response.ok)cache.put(request,response.clone()).catch(()=>{});
      return response;
    });
    event.waitUntil(network.catch(()=>{}));
    try{return await Promise.race([network,new Promise((_,reject)=>setTimeout(()=>reject(Error('network timeout')),850))]);}
    catch{return saved || Response.error();}
  })());
});
