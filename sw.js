// Macht die App offline nutzbar. Neue Fassungen werden im Hintergrund geladen und gelten ab dem nächsten Öffnen.
const C='buecherregal-10',FILES=['./','index.html','look.js','app.js','store.js','lookup.js','zxing.min.js','manifest.webmanifest','almendra.woff2','alegreya.woff2','youngserif.woff2','figtree.woff2','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('buecherregal-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true}),net=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net;
  }));
});
