const CACHE='southline-v4-20261221';
const core=['./','./index.html','./style.css?v=4','./src/main.js?v=4','./src/config.js?v=4','./src/assets.js?v=4','./src/actors.js?v=4','./src/world.js?v=4','./src/incidents.js?v=4','./src/phone.js?v=4','./src/neighborhood.js?v=4','./src/combat.js?v=4','./src/services.js?v=4','./assets/catalog.json?v=4','./src/roads.js?v=4','./src/houses.js?v=4','./src/residents.js?v=4'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(core)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('southline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(new URL('./',self.location.href).pathname))return;
 e.respondWith(caches.open(CACHE).then(async c=>{
  const network=async()=>{const r=await fetch(e.request);if(r.ok&&r.type==='basic')await c.put(e.request,r.clone());return r;};
  const code=e.request.mode==='navigate'||/\.(html|js|css|json)$/.test(u.pathname);
  if(code){try{return await network()}catch(err){const hit=await c.match(e.request);if(hit)return hit;throw err;}}
  const hit=await c.match(e.request);return hit||network();
 }));
});
