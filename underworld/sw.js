const CACHE='psychkarma-overload-02-network';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('psychkarma-overload-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin||e.request.headers.has('Range'))return;e.respondWith(fetch(e.request).then(async r=>{if(r.ok){try{const c=await caches.open(CACHE);await c.put(e.request,r.clone())}catch{}}return r}).catch(()=>caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||Response.error())))});
