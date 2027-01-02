// Keeps the app working with weak signal: big files are saved once, the rest is refreshed whenever there is a connection.
const SHELL='raglo-shell-11',BIG='raglo-big-1',FILES=['./','index.html','app.js','matcher.js','eye.js','looks.json','known.json','reader.js','prices.json','brands.json','estimates.json','style.css','icon.png','fonts/sofia.woff2','fonts/sofia-condensed.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('raglo-')&&n!==SHELL&&n!==BIG).map(n=>caches.delete(n)))).then(()=>caches.open(BIG)).then(c=>c.keys().then(k=>Promise.all(k.filter(r=>/models\/(top-[123]|rec|keys)\./.test(r.url)).map(r=>c.delete(r))))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const big=/\/(models|vendor)\//.test(u.pathname);
  e.respondWith((async()=>{
    const c=await caches.open(big?BIG:SHELL),old=await c.match(e.request,{ignoreSearch:true});
    if(big&&old)return old;
    const net=fetch(e.request).then(r=>{if(r.status===200){const copy=r.clone();e.waitUntil(c.put(e.request,copy).catch(()=>{}))}return r});
    if(!old)return net;
    net.catch(()=>{});
    return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(ok,3000,old))]);
  })());
});
