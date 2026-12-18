const CACHE='jyll-scanner-v1';
const FILES=['./','./index.html','./style.css','./scanner.js','./produits.json','./manifest.json','./vendor/zxing.min.js','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jyll-scanner-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const stored=await cache.match(event.request,{ignoreSearch:true});
    if(stored)return stored;
    try{return await fetch(event.request)}catch(e){if(event.request.mode==='navigate')return (await cache.match('./index.html'))||Response.error();return Response.error()}
  }));
});
