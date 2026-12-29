const prefix='family-ui-demo-'+self.registration.scope+'-';
const cacheName=prefix+'v4';
const files=['./','index.html','app.js','style.css','data.js','manifest.webmanifest',
 ...['icon-192','icon-512','all','auto','bot','car','docs','gpt','health','heart','home','key','loader','max','more','passport','services','story1','story2','story3','wallet'].map(name=>'assets/'+name+'.png'),
 'assets/Lato-Regular.ttf','assets/Lato-Bold.ttf'];
const allowed=new Set(files.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll([...allowed].map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 const url=new URL(req.url);
 url.search='';
 // online.json deliberately bypasses the cache. Only static resources are kept.
 if(!allowed.has(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const cached=await cache.match(url.href);
  if(cached&&url.pathname.includes('/assets/'))return cached;
  try{
   const fresh=await fetch(req,{cache:'no-cache'});
   if(fresh.ok){await cache.put(url.href,fresh.clone());return fresh}
   return cached||fresh
  }catch{return cached||Response.error()}
 })())
});
