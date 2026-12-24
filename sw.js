const prefix="pocket-plan:"+self.registration.scope+":";
const version=prefix+"4";
const assets=["./","./index.html","./style.css","./ledger.js","./app.js","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll([...assets,"./products.js"])));
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()) if(name.startsWith(prefix)&&name!==version) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin) return;
  event.respondWith(caches.open(version).then(async cache=>
    (await cache.match(event.request,{ignoreSearch:true})) || fetch(event.request)));
});
