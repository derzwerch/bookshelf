// Macht die App offline nutzbar. Jede Version hat ihren eigenen Cache: Erst wenn alle Dateien geladen sind, löst sie die alte ab.
const V='1.7.0',C='buecherregal-'+V,FILES=['./','index.html','look.js','app.js','store.js','lookup.js','zxing.min.js','manifest.webmanifest','almendra.woff2','grenzegotisch.woff2','milonga.woff2','yujiboku.woff2','alegreya.woff2','youngserif.woff2','figtree.woff2','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const got=await Promise.all(FILES.map(async f=>{const r=await fetch(f,{cache:'reload'});if(!r.ok)throw Error(f);return [f,r]}));
  // Liefert der Server noch das alte Programm aus, abbrechen und später neu versuchen.
  if(!(await got.find(x=>x[0]=='app.js')[1].clone().text()).includes(`VERSION='${V}'`))throw Error('alt');
  // no-cache, damit der Browser nach einem Update keine alte Kopie aus seinem eigenen Zwischenspeicher nimmt.
  const c=await caches.open(C);await Promise.all(got.map(async([f,r])=>c.put(f,new Response(await r.blob(),{headers:{'content-type':r.headers.get('content-type')||'application/octet-stream','cache-control':'no-cache'}}))));await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('buecherregal-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!='GET'||!r.url.startsWith(self.registration.scope)||r.cache=='no-store')return;
  e.respondWith(caches.open(C).then(async c=>await c.match(r,{ignoreSearch:true})||fetch(r)));
});
