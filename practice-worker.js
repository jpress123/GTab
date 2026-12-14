// The static site builder supplies only the public app and instrument samples.
const cacheName='gtab-practice-__VERSION__';
const files=__FILES__;
self.addEventListener('message',event=>{
  if(event.data!=='verify-practice')return;
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const urls=new Set((await cache.keys()).map(r=>r.url));
    event.ports[0].postMessage(files.every(f=>urls.has(new URL(f,self.registration.scope).href)));
  })());
});
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(files);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('gtab-practice-')&&key!==cacheName)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  const base=new URL(self.registration.scope);
  const home=url.origin===base.origin&&[base.pathname,base.pathname+'index.html'].includes(url.pathname);
  if(home){
    event.respondWith(fetch(request).then(r=>r.ok?r:Promise.reject()).catch(()=>caches.match('./index.html')));
  }else if(files.some(file=>new URL(file,base).href===url.href)){
    event.respondWith(caches.match(request).then(hit=>hit||fetch(request)));
  }
});
