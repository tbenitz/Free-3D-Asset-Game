const CACHE='southline-v6-20261222';
const core=['./','./index.html','./style.css?v=6','./src/main.js?v=6','./src/config.js?v=6','./src/assets.js?v=6','./src/actors.js?v=6','./src/world.js?v=6','./src/incidents.js?v=6','./src/phone.js?v=6','./src/neighborhood.js?v=6','./src/combat.js?v=6','./src/services.js?v=6','./assets/catalog.json?v=6','./src/roads.js?v=6','./src/houses.js?v=6','./src/residents.js?v=6','./src/life.js?v=6','./src/citylife-ui.js?v=6','./src/save.js?v=6','./src/showcase.js?v=6','./src/streaming.js?v=6','./src/outskirts.js?v=6','./src/rendering.js?v=6','./src/surface.js?v=6'];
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
