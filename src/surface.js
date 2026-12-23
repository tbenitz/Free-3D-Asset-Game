// Preserve authored GLTF PBR data. Add only missing, subtle micro-surface detail.
// Photographic road/building maps are paired using their shared image sources.
import {THREE} from '../assets/vendor/engine.js';
const processed=new WeakSet(), cache=new WeakMap();
let micro;
function noiseTextures(){
 if(micro)return micro;
 const n=64,normal=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4),h=new Float32Array(n*n);let s=1237;
 for(let i=0;i<h.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;h[i]=(s/4294967296-.5)*.3;}
 const value=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let q=(y*n+x)*4,dx=(value(x+1,y)-value(x-1,y))*.65,dy=(value(x,y+1)-value(x,y-1))*.65,L=Math.hypot(dx,dy,1);normal.set([Math.round(127.5*(1-dx/L)),Math.round(127.5*(1-dy/L)),Math.round(127.5*(1+1/L)),255],q);let v=Math.round(240+value(x,y)*65);rough.set([v,v,v,255],q);}
 const make=data=>{const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,6);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.name='Southline micro detail';t.userData.southlineShared=true;return t;};
 return micro={normal:make(normal),rough:make(rough)};
}
function copyTransform(texture,source){
 if(!texture||!source)return texture;
 let list=cache.get(source);if(!list){list=new Map();cache.set(source,list);}if(list.has(texture))return list.get(texture);
 const t=texture.clone();t.wrapS=source.wrapS;t.wrapT=source.wrapT;t.repeat.copy(source.repeat);t.offset.copy(source.offset);t.center.copy(source.center);t.rotation=source.rotation;t.flipY=source.flipY;t.channel=source.channel||0;t.anisotropy=Math.max(texture.anisotropy||1,source.anisotropy||1);t.needsUpdate=true;list.set(texture,t);return t;
}
export function prepareSurfaces(root,assets,stats=null){
 const pairs=assets?.houseTextures?Object.values(assets.houseTextures):[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  // Enforce receiving shadows on all physically lit solid meshes, including streamed props.
  const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.some(m=>m?.isMeshStandardMaterial&&!m.transparent))o.receiveShadow=true;
  for(const m of mats){
   if(!m?.isMeshStandardMaterial||processed.has(m))continue;
   processed.add(m);
   if(stats)stats.materials++;
   if(!o.geometry?.attributes?.uv)continue;
   const pair=pairs.find(p=>m.map&&p.diff?.source?.data===m.map.source?.data);
   const name=(m.name+' '+o.name).toLowerCase(),smooth=/glass|window|mirror|windscreen|windshield|chrome|lens|eye|cornea|water/.test(name)||m.transparent||m.transmission>0;
   if(pair){
    if(!m.normalMap&&pair.normal){m.normalMap=copyTransform(pair.normal,m.map);m.normalScale.set(.55,.55);}
    if(!m.roughnessMap&&pair.rough){m.roughnessMap=copyTransform(pair.rough,m.map);m.roughness=1;}
    if(!m.aoMap&&pair.ao){m.aoMap=copyTransform(pair.ao,m.map);m.aoMapIntensity=.65;}
   }else if(!smooth){
    const d=noiseTextures();
    if(!m.normalMap&&!m.bumpMap){m.normalMap=d.normal;m.normalScale.set(.16,.16);}
    if(!m.roughnessMap){m.roughnessMap=d.rough;}
   }
   m.roughness=THREE.MathUtils.clamp(Number.isFinite(m.roughness)?m.roughness:.8,.045,1);
   if(m.map){m.map.anisotropy=Math.min(8,Math.max(2,m.map.anisotropy||1));}
   if(stats){stats.normals+=!!m.normalMap;stats.roughness+=!!m.roughnessMap;stats.ao+=!!m.aoMap;}
   m.needsUpdate=true;
  }
 });
}
