// Deterministic, enterable architecture. Exteriors are batched per city block;
// detailed interiors and physics are created only when visiting a building.
import {THREE} from '../assets/vendor/engine.js';
import {dist,terrainHeight,districtAt} from './config.js?v=8';
export const STORY=3.6;
const BOX=new THREE.BoxGeometry(1,1,1), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mat=(name,color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({name,color,roughness,metalness});
function photos(city,id,name,color,roughness=.85,repeat=1){const m=mat(name,color,roughness),src=city.assets.houseTextures[id];if(src){for(const [k,v] of Object.entries({diff:'map',normal:'normalMap',rough:'roughnessMap',ao:'aoMap'})){if(!src[k])continue;const t=src[k].clone();t.repeat.set(repeat,repeat);t.needsUpdate=true;m[v]=t;}m.normalScale.set(.45,.45);m.aoMapIntensity=.42;}return m;}
function materials(city){
 if(city.archMats)return city.archMats;
 const glass=new THREE.MeshPhysicalMaterial({name:'architectural window glass',color:0x9eb7c4,roughness:.16,metalness:.14,transparent:true,opacity:.58,depthWrite:false,envMapIntensity:1.12,clearcoat:.4,clearcoatRoughness:.12});
 return city.archMats={brick:photos(city,'brick_wall_02','red masonry',0xd8b5a0,.92,1),cream:photos(city,'white_plaster_02','warm limestone',0xf4e5ce,.9,1),stucco:photos(city,'white_plaster_02','warm stucco',0xf8ebcf,.86,1),stone:photos(city,'white_plaster_02','architectural concrete',0xb4c2c7,.85,1),siding:photos(city,'weathered_plank_siding','cladding',0xd5d8cf,.9,1),paint:mat('painted ivory walls',0xe4e1d7,.91),accent:mat('painted warm sand',0xbeb5a4,.88),dark:mat('powder coated frame',0x353e43,.49,.35),trim:mat('architectural trim',0xc6c6bb,.59,.15),glass,farGlass:mat('distant reflective window glass',0x58717f,.24,.48),roof:photos(city,'grey_roof_tiles','roof',0xa8a8a4,.87,2),wood:photos(city,'oak_wood_planks','parquet',0xdac0a2,.76,3),tile:photos(city,'interior_tiles','porcelain tiles',0xf1e9dc,.62,3),carpet:mat('woven carpet',0x828b88,.96),light:new THREE.MeshStandardMaterial({name:'warm fitted luminaire',color:0xfff3df,emissive:0xffe4bc,emissiveIntensity:1.1,roughness:.6}),elevator:mat('brushed elevator door',0x809093,.34,.65)};
}
class Batch{
 constructor(){this.by=new Map();}
 box(m,w,h,d,x,y,z,yaw=0){if(!(w>0&&h>0&&d>0))return;let a=this.by.get(m);if(!a)this.by.set(m,a=[]);a.push([w,h,d,x,y,z,yaw]);}
 finish(g=new THREE.Group(),shadows=true){const o=new THREE.Object3D();for(const [m,a] of this.by){const mesh=new THREE.InstancedMesh(BOX,m,a.length);a.forEach(([w,h,d,x,y,z,yaw],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,yaw,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.computeBoundingSphere();mesh.castShadow=shadows&&!m.transparent;mesh.receiveShadow=true;g.add(mesh);}return g;}
}
export function at(p,u,v){const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return {x:p.x+c*u+s*v,z:p.z-s*u+c*v};}
export function local(p,q){const c=Math.cos(p.yaw),s=Math.sin(p.yaw),x=q.x-p.x,z=q.z-p.z;return {u:c*x-s*z,v:s*x+c*z};}
export function contains(p,q,margin=0){const {u,v}=local(p,q);return Math.abs(u)<p.width/2+margin&&Math.abs(v)<p.depth/2+margin;}
// All massing, wall collision and entrance positions derive from a single measured plan.
export function registerBuilding(city,opts){
 const {x,z,yaw=0,sector,seed=0,name,kind='office'}=opts,width=clamp(opts.width||18,10,36),depth=clamp(opts.depth||18,10,34),stories=clamp(Math.round(opts.stories||1),1,14),ground=terrainHeight(x,z);
 const p={generated:true,id:opts.id||'building-'+sector+'-'+seed,name,kind,x,z,yaw,width,depth,w:Math.abs(Math.cos(yaw))*width+Math.abs(Math.sin(yaw))*depth,d:Math.abs(Math.sin(yaw))*width+Math.abs(Math.cos(yaw))*depth,stories,variant:seed%4,seed,ground,H:stories*STORY,style:opts.style||['brick','cream','stone','stucco'][seed%4],site:opts.site||at({x,z,yaw},0,-depth/2-8),units:[]};
 p.entry=at(p,0,-depth/2-1.25);p.inside=at(p,0,-depth/2+1.85);p.elevator=at(p,0,depth/2-2.25);p.desk=at(p,0,-depth/2+2.65);p.exit=at(p,0,-depth/2-4);
 // Upper floors are addresses, not teleport-only rooms with unrelated coordinates.
 for(let f=1;f<stories;f++){const residential=kind==='tower';p.units.push({id:p.id+'-f'+f,name:p.name+' · '+(residential?'Residence ':kind==='hotel'?'Guest level ':'Suite ')+(f+1),kind:residential?'condo':'commercial',tower:p,floor:f,price:residential?9500+seed%7*850+f*850:0,entry:p.entry,layout:residential?['Courtyard','Corner','Parkview'][ (seed+f)%3]:kind==='hotel'?'Guest suites':kind==='office'?'Workspaces':kind==='clinic'?'Consultation rooms':'Service floor'});}
 city.newPlaces??=[];city.newPlaces.push(p);city.generatedBuildings??=[];city.generatedBuildings.push(p);city.buildings.push({x,z,w:p.w,d:p.d,name,interior:true,generated:true,id:p.id});
 const hit=(u,v,w,h,d,base=0)=>{const q=at(p,u,v);return city.staticCollider(q.x,q.z,w,d,h,yaw,p.ground+base);};
 const W=width/2,D=depth/2,gap=width/(Math.max(3,Math.round(width/3))|1),H=p.H;
 hit(-W,0,.22,H,depth);hit(W,0,.22,H,depth);hit(0,D,width,H,.22);
 for(const sign of [-1,1])hit(sign*(gap/2+(width-gap)/4),-D,(width-gap)/2,H,.22);
 hit(0,-D,gap,H-2.65,.22,2.65);
 // Ceiling/floor are thin, physically collidable slabs on real elevations.
 for(let f=1;f<=stories;f++)hit(0,0,width-.20,.16,depth-.20,f*STORY-.20);
 const key=String(sector||Math.floor(x/64)+','+Math.floor(z/64));city.archSectors??=new Map();
 let c=city.archSectors.get(key);if(!c){c={buildings:[],x,z,group:null,lod:null};city.archSectors.set(key,c);}c.buildings.push(p);
 return p;
}
function exterior(city,p,b,far){const m=materials(city),W=p.width/2,D=p.depth/2,w=p.width,d=p.depth,ext=m[p.style]||m.cream,glass=far?m.farGlass:m.glass,variant=p.seed%4,base=p.ground;
 const box=(M,ww,hh,dd,u,y,v)=>{const q=at(p,u,v);b.box(M,ww,hh,dd,q.x,base+y,q.z,p.yaw);};
 box(m.trim,w+.34,.14,d+.34,0,-.04,0);
 for(let f=0;f<p.stories;f++){
  const y=f*STORY;
  box(m.trim,w+.28,.21,d+.28,0,y+STORY-.10,0);
  box(f===0?m.tile:m.wood,w-.2,.06,d-.2,0,y+.01,0);
  // Repeated architectural window bays, brick/concrete piers, spandrels and reveals.
  for(const s of [-1,1]){
   const nw=Math.max(3,Math.round(w/3))|1,seg=w/nw,front=s===-1;
   for(let k=0;k<nw;k++){let u=-W+(k+.5)*seg;const door=front&&f===0&&Math.abs(u)<seg*.55;
    if(door){box(ext,seg,.78,.24,u,y+3.04,s*D);if(!far){box(m.dark,.13,2.77,.28,u-seg/2+.07,y+1.39,s*D);box(m.dark,.13,2.77,.28,u+seg/2-.07,y+1.39,s*D);}continue;}
    const sill=variant===2?.35:.76;
    box(ext,seg,sill,.24,u,y+sill/2,s*D);box(ext,seg,.61,.24,u,y+3.02,s*D);
    box(glass,seg-(variant===2?.23:.52),2.72-sill,.085,u,y+(sill+2.72)/2,s*D);
    box(ext,variant===2?.24:.46,2.75-sill,.26,u-seg/2+.22,y+(sill+2.75)/2,s*D);
    if(!far){box(m.dark,.075,2.72-sill,.12,u,y+(sill+2.72)/2,s*D);box(m.trim,seg-.35,.10,.38,u,y+sill,s*D);}
   }
   const nd=Math.max(3,Math.round(d/3)),ds=d/nd;
   for(let k=0;k<nd;k++){let v=-D+(k+.5)*ds,sill=variant===2?.38:.83;box(ext,.24,sill,ds,s*W,y+sill/2,v);box(ext,.24,.6,ds,s*W,y+3.03,v);box(glass,.085,2.72-sill,ds-.49,s*W,y+(sill+2.72)/2,v);box(ext,.27,2.75-sill,.43,s*W,y+(sill+2.75)/2,v-ds/2+.2);if(!far)box(m.dark,.14,2.72-sill,.07,s*W,y+(sill+2.72)/2,v);}
  }
  for(const s of [-1,1])for(const t of [-1,1])box(ext,.38,STORY,.38,s*W,y+STORY/2,t*D);
  if(!far&&p.kind==='tower'&&f>0&&variant!==2){for(const u of [-w*.25,w*.25]){box(m.trim,w*.25,.16,1.00,u,y+.06,-D-.39);box(m.dark,w*.25,.075,.095,u,y+1.02,-D-.85);for(const k of [-1,0,1])box(m.dark,.075,1.0,.075,u+k*w*.11,y+.55,-D-.85);}}
 }
 box(m.roof,w+.37,.24,d+.37,0,p.H+.09,0);
 for(const s of [-1,1]){box(m.trim,w+.28,.52,.20,0,p.H+.35,s*D);box(m.trim,.20,.52,d+.28,s*W,p.H+.35,0);}
 if(p.stories>3)box(ext,w*.28,.95,d*.30,w*.2,p.H+.55,d*.20);
 if(!far){box(m.dark,Math.min(5,w*.46),.20,1.7,0,2.96,-D-.55);box(m.light,Math.min(4,w*.4),.055,.27,0,2.82,-D-.55);}
}
export function updateArchitecture(city,pos,quality){
 const range=quality==='low'?104:quality==='medium'?158:232;
 for(const c of city.archSectors?.values()||[]){const d=Math.hypot(c.x-pos.x,c.z-pos.z),far=d>(quality==='low'?47:quality==='medium'?83:117);
  if(d>range+36){if(c.group){c.group.removeFromParent();for(const o of c.group.children)o.dispose();c.group=null;c.lod=null;}continue;}
  if(c.group&&c.lod===far){for(const o of c.group.children)o.castShadow=d<(quality==='low'?35:75)&&!o.material.transparent;continue;}
  if(c.group){c.group.removeFromParent();for(const o of c.group.children)o.dispose();}
  const b=new Batch();for(const p of c.buildings)exterior(city,p,b,far);c.group=b.finish(new THREE.Group(),d<(quality==='low'?35:75));c.lod=far;city.scene.add(c.group);
 }
}
// Furnish each room using imported authored GLBs. Generated geometry is only architecture:
// walls, slabs, rails, frame details, counters and light fixtures.
const choices={'sofa_02':['sofa_02','sofa_03'],'modern_arm_chair_01':['modern_arm_chair_01','mid_century_lounge_chair'],'modern_coffee_table_01':['modern_coffee_table_01','modern_coffee_table_02'],'double-bed-with-headboard':['double-bed-with-headboard','old_bed_frame'],'potted_plant_01':['potted_plant_01','potted_plant_02','potted_plant_04'],'drawer_cabinet':['drawer_cabinet','modern_wooden_cabinet'],'wooden_bookshelf_worn':['wooden_bookshelf_worn','painted_wooden_shelves']};
function plaque(group,p,text,u,v,y,width,rotation,base){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const c=canvas.getContext('2d');c.fillStyle='#34434a';c.fillRect(0,0,512,96);c.strokeStyle='#d9c49e';c.lineWidth=3;c.strokeRect(6,6,500,84);c.fillStyle='#f1e7d3';c.font='bold 42px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text.toUpperCase(),256,48,470);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(width,width*.1875),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide})),q=at(p,u,v);m.position.set(q.x,base+y,q.z);m.rotation.y=p.yaw+rotation;m.userData.archOwned=true;group.add(m);}
export function generatedLayout(city,p,unit=null){
 const floor=unit?.floor||0,base=p.ground+floor*STORY,m=materials(city),group=new THREE.Group(),b=new Batch(),colliders=[],items=[],rooms=[],W=p.width/2,D=p.depth/2,res=p.kind==='tower'&&floor>0,homePlan=p.kind==='house'||res,hotel=p.kind==='hotel'&&floor>0,split=unit?.layout==='Corner'?-1:1;
 const box=(M,w,h,d,u,y,v)=>{let q=at(p,u,v);b.box(M,w,h,d,q.x,base+y,q.z,p.yaw);};
 const wall=(u,v,w,d,color=m.paint)=>{box(color,w,3.18,d,u,1.61,v);let q=at(p,u,v);colliders.push(city.doorCollider(q.x,q.z,w,d,3.18,p.yaw,base+.03));};
 const prop=(label,id,u,v,w,h,d,a=0,solid=true,y=.055,custom=res)=>{let q=at(p,u,v);items.push({label,id,x:q.x,z:q.z,w,h,d,a:p.yaw+a,solid,y,choices:custom?(choices[id]||[id]):[id],customizable:!!custom});};
 const light=(u,v)=>box(m.light,Math.min(1.5,W*.26),.06,.44,u,3.18,v);
 // A clear central corridor joins both pairs of rooms. Every opening is >=1.55m.
 const aisle=1.23,front=-D+.40,back=D-2.9;
 const roomsEnabled=(floor>0||['clinic','warehouse','office','library','hotel','house'].includes(p.kind))&&W>=6.25&&D>=6.25;
 if(roomsEnabled){
  let cut=(front+back)/2;
  for(const side of [-1,1]){
   for(const [lo,hi] of [[front,cut],[cut,back]]){let c=(lo+hi)/2,gap=1.67;let len=(hi-lo-gap)/2;if(len>.08){wall(side*aisle,lo+len/2,.16,len);wall(side*aisle,hi-len/2,.16,len);box(m.paint,.16,.67,gap,side*aisle,2.88,c);box(m.trim,.22,2.56,.085,side*aisle,1.28,c-gap/2);box(m.trim,.22,2.56,.085,side*aisle,1.28,c+gap/2);}}
   wall(side*(aisle+W-.22)/2,cut,W-.22-aisle,.16,m.accent);
  }
  for(const [side,sideName] of [[-1,'West'],[1,'East']])for(const [index,r] of [[0,[front,cut]],[1,[cut,back]]]){
    const [lo,hi]=r,u=side*(aisle+W-.3)/2,v=(lo+hi)/2,rw=W-aisle-.38,rd=hi-lo-.24;const room={u,v,w:rw,d:rd,side,index,anchor:at(p,side*(aisle+.9),v)};rooms.push(room);light(u,v);
   }
 }else{rooms.push({u:-W*.5,v:0,w:W-.4,d:D*1.63,side:-1,index:0,anchor:at(p,-2,0)},{u:W*.5,v:0,w:W-.4,d:D*1.63,side:1,index:0,anchor:at(p,2,0)});for(const u of [-W*.5,W*.5])for(const v of [-D*.45,D*.4])light(u,v);}
 // Furnish within room-relative boundaries, leaving a continuous route from each doorway.
 for(const r of rooms){
  const {u,v,w,d,side,index}=r;const edge=side*(W-.85),a=side===1?-Math.PI/2:Math.PI/2,farV=v+d*.31,nearV=v-d*.31;let type=homePlan?(index===0?(side===split?'kitchen':'living'):(side===split?'bath':'bedroom')):hotel?(index===0?'bedroom':'bath'):p.kind==='house'?(side<0?'living':'bedroom'):p.kind==='clinic'?(index===0?'clinic':'office'):p.kind==='warehouse'?'storage':p.kind==='market'||p.kind==='retail'?'retail':p.kind==='cafe'?'dining':p.kind==='library'?'study':p.kind==='tower'||p.kind==='hotel'?'lounge':index===0?'office':'meeting';
  r.type=type;if(roomsEnabled)plaque(group,p,type==='bath'?'Bathroom':type==='office'?'Workspace':type==='lounge'?'Lounge':type==='retail'?'Retail':type,side*(aisle-.025),v,2.81,1.18,side===1?-Math.PI/2:Math.PI/2,base);
  if(type==='living'||type==='lounge'){
   prop('Sofa','sofa_02',edge,v,Math.min(2.55,d*.62),.95,.82,a);prop('Coffee table','modern_coffee_table_01',u,v,1.1,.48,.66,a);prop('Rug','area-rug',u,v,Math.min(w*.75,3.8),.02,Math.min(d*.70,4),0,false,.053);
   prop('Armchair','modern_arm_chair_01',edge,nearV,.84,.94,.84,a);prop('Plant','potted_plant_01',edge,farV,.48,1.1,.48,0,false);
   if(type==='living'&&w>4.5){prop('Media cabinet','drawer_cabinet',side*(aisle+1.0),farV,1.3,.62,.43,0);prop('Television','television_02',side*(aisle+1.0),farV,1.10,.68,.23,0,false,.71);}
  }else if(type==='kitchen'){
   prop('Refrigerator','white-top-freezer-refrigerator',edge,nearV,.76,1.85,.78,a);prop('Kitchen counter','modern_wooden_cabinet',edge,v,Math.min(1.8,d*.35),.91,.61,a);prop('Sink','stainless-steel-kitchen-sink',edge,v,.62,.24,.49,a,false,.96);prop('Stove','electric_stove',edge,farV,.78,.91,.64,a);
   if(w>4.0){prop('Dining table','dining_table',u-side*.55,v,1.25,.75,.78);for(const k of [-1,1])prop('Dining chair','dining_chair_02',u-side*.55,v+k*.79,.5,.9,.52,k===1?Math.PI:0);}
  }else if(type==='bedroom'){
   prop('Bed','double-bed-with-headboard',u,v,1.65,1.03,Math.min(2.12,d*.64),0);prop('Nightstand','painted_wooden_nightstand',edge,nearV,.52,.60,.48);prop('Wardrobe','bedroom-wardrobe',edge,farV,Math.min(d*.42,1.6),2,.60,a);prop('Bedside lamp','desk_lamp_arm_01',edge,nearV,.24,.45,.24,0,false,.67);
  }else if(type==='bath'){
   box(m.tile,w+.10,.025,d+.14,u,.055,v);prop('Bathtub','modern-freestanding-bathtub',edge,nearV,1.65,.67,.78,a);prop('Toilet','white-porcelain-toilet',edge,v,.55,.86,.72,a);prop('Vanity','wooden-bathroom-vanity',edge,farV,1.03,.90,.56,a);
   if(w>5.1){prop('Study desk','metal_office_desk',u,farV,1.21,.76,.65);prop('Study chair','dining_chair_02',u,farV-.7,.5,.89,.5);}
  }else if(type==='clinic'){
   prop('Exam bed','old_bed_frame',edge,v,1.5,.95,.75,a);prop('Medical cabinet','drawer_cabinet',edge,farV,1.2,.85,.48,a);prop('Chair','dining_chair_02',u,nearV,.55,.9,.55);prop('Medical box','medical_box',edge,farV,.35,.25,.27,0,false,.92);
  }else if(type==='storage'||type==='retail'){
   for(const k of [-1,1]){prop('Stock shelving','steel_frame_shelves_01',edge,v+k*d*.25,Math.min(2.2,d*.42),1.9,.62,a);prop('Stock box','wooden_crate_01',edge,v+k*d*.25,.7,.52,.58,a,false,.45);}
   if(type==='retail')prop('Checkout','metal_office_desk',u,nearV,1.3,.94,.72);
  }else if(type==='dining'){
   for(const k of [-1,1]){prop('Dining table','dining_table',u,v+k*d*.23,1.2,.75,.8);for(const n of [-1,1])prop('Chair','dining_chair_02',u+n*.9,v+k*d*.23,.48,.88,.53,n===1?-Math.PI/2:Math.PI/2);}
   if(side===1)prop('Service cabinet','modern_wooden_cabinet',edge,farV,1.5,.92,.56,a);
  }else if(type==='meeting'){
   prop('Meeting table','dining_table',u,v,Math.min(2.1,w*.63),.76,Math.min(1.0,d*.32));for(const k of [-1,1])for(const t of [-1,1])prop('Meeting chair','dining_chair_02',u+k*.52,v+t*.93,.50,.9,.52,t===1?Math.PI:0);prop('Bookcase','wooden_bookshelf_worn',edge,farV,1.28,1.9,.45,a);prop('Plant','potted_plant_01',edge,nearV,.45,1.0,.45,0,false);
  }else{
   prop('Desk','metal_office_desk',edge,v,Math.min(1.6,d*.52),.78,.68,a);prop('Desk chair','dining_chair_02',edge-side*.88,v,.55,.9,.55,a);prop('Laptop','classic_laptop',edge,v,.36,.24,.27,a,false,.85);prop('Bookcase','wooden_bookshelf_worn',edge,farV,Math.min(1.5,d*.43),1.9,.43,a);prop('Plant','potted_plant_01',edge,nearV,.5,1.05,.5,0,false);
  }
 }
 if(!floor&&p.stories>1){prop('Reception','metal_office_desk',W*.48,-D+2.1,1.7,.9,.74);prop('Reception chair','dining_chair_02',W*.48,-D+3,.53,.9,.53);}
 // Illuminated lift door and call button at the same rear-corridor coordinate every floor.
 if(p.stories>1){box(m.dark,2.53,2.73,.15,0,1.38,D-.21);box(m.elevator,2.13,2.44,.12,0,1.27,D-.28);box(m.dark,.035,2.43,.14,0,1.26,D-.36);box(m.light,.21,.18,.085,1.41,1.39,D-.31);light(0,D-1.6);}
 if(floor===0)plaque(group,p,p.name,0,-D-.185,3.10,Math.min(5.8,p.width*.52),Math.PI,base);if(p.stories>1)plaque(group,p,'LIFT · LEVEL '+(floor+1),0,D-.39,2.79,2.3,Math.PI,base);
 const missionPoint=at(p,0,Math.min(D-3.3,1.4));light(0,-D+2);light(0,0);
 b.finish(group,true);return {group,colliders,items,base,elevator:p.elevator,unit,rooms,missionPoint,generated:p};
}
