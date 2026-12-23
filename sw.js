const CACHE='southline-v7-20261223';
const core=['./','./index.html','./style.css?v=7','./src/main.js?v=7','./src/config.js?v=7','./src/assets.js?v=7','./src/actors.js?v=7','./src/world.js?v=7','./src/incidents.js?v=7','./src/phone.js?v=7','./src/neighborhood.js?v=7','./src/combat.js?v=7','./src/services.js?v=7','./assets/catalog.json?v=7','./src/roads.js?v=7','./src/houses.js?v=7','./src/residents.js?v=7','./src/life.js?v=7','./src/citylife-ui.js?v=7','./src/save.js?v=7','./src/showcase.js?v=7','./src/streaming.js?v=7','./src/outskirts.js?v=7','./src/rendering.js?v=7','./src/surface.js?v=7','./src/places.js?v=7'];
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
