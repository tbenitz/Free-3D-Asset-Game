import {THREE} from '../assets/vendor/engine.js';
import {Person} from './actors.js?v=7';
import {dist,districtAt,terrainHeight} from './config.js?v=7';
const LEVEL=3.6, cash=n=>'$'+Math.round(n).toLocaleString(), near=(a,b,r=2.6)=>dist(a,b)<r, $=id=>document.getElementById(id);
const safe=(n,min,max)=>Math.min(max,Math.max(min,Number(n)||0));
export const PLACE_BLOCKS={'5,4':['tower','The Meridian',7,0],'6,4':['tower','Harbor View Residences',6,1],'7,4':['tower','Parkside Lofts',8,2],'8,5':['tower','The Sterling',6,3],'4,4':['gun','Southline Sporting & Security',1,0],'8,6':['gun','Eastside Equipment',1,1],'3,4':['cafe','Juniper Coffee House',1,0],'4,5':['furniture','Oak & Stone Home',1,0],'6,5':['office','Meridian Business Centre',1,0],'7,7':['market','Market Hall',1,0],'8,7':['hotel','The Noonday Hotel',1,0],'5,6':['library','Southline Reading Room',1,0]};
const material=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const GEOM=new THREE.BoxGeometry(1,1,1);
function textured(city,id,color,roughness=.8,repeat=1){const t=city.assets.houseTextures[id];const m=material(color,roughness);if(t){for(const [src,dst] of [['diff','map'],['normal','normalMap'],['rough','roughnessMap'],['ao','aoMap']]){if(!t[src])continue;const v=t[src].clone();v.repeat.set(repeat,repeat);v.needsUpdate=true;m[dst]=v;}m.normalScale.set(.65,.65);m.aoMapIntensity=.45;}return m;}
function palette(city){return city.placeMats??=( {wall:textured(city,'white_plaster_02',0xe2ded3,.85),brick:textured(city,'brick_wall_02',0xc9b7a7,.9,2),panel:textured(city,'white_plaster_02',0xb7c1c4,.8),dark:material(0x34434a,.38,.46),trim:material(0xb8c0c1,.43,.3),glass:new THREE.MeshStandardMaterial({color:0x91adbb,roughness:.15,metalness:.25,transparent:true,opacity:.48,depthWrite:false,envMapIntensity:1.1}),wood:textured(city,'oak_wood_planks',0xc5af91,.8,4),tile:textured(city,'interior_tiles',0xddd6c6,.58,4),ceiling:material(0xe6e2da,.91),light:new THREE.MeshStandardMaterial({color:0xfff1db,emissive:0xffe6bc,emissiveIntensity:.7}),vault:material(0x66777b,.29,.7),floor:material(0xa5a7a0,.95)});}
class Batch{
 constructor(group){this.group=group;this.batches=new Map();}
 box(m,w,h,d,x,y,z){if(w<=0||d<=0||h<=0)return;const a=this.batches.get(m)||[];a.push([w,h,d,x,y,z]);this.batches.set(m,a);}
 flush(){const o=new THREE.Object3D();for(const [m,items] of this.batches){let mesh=new THREE.InstancedMesh(GEOM,m,items.length);items.forEach(([w,h,d,x,y,z],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.computeBoundingSphere();mesh.castShadow=!m.transparent;mesh.receiveShadow=true;this.group.add(mesh);}}
}
function worldSign(group,title,w,x,y,z){const c=document.createElement('canvas');c.width=1024;c.height=192;const ctx=c.getContext('2d');ctx.fillStyle='#24363b';ctx.fillRect(0,0,1024,192);ctx.strokeStyle='#d3b78c';ctx.lineWidth=5;ctx.strokeRect(15,15,994,162);ctx.fillStyle='#fff2da';ctx.font='bold 52px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title.toUpperCase(),512,96,950);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,1.1),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));m.rotation.y=-Math.PI/2;m.position.set(x,y,z);group.add(m);}
export function buildPlace(city,cx,cz,sector,roadX,def){
 const [kind,name,stories,variant]=def, x=cx-5,z=cz,w=kind==='tower'?22:20,d=kind==='tower'?26:24,H=stories*LEVEL, m=palette(city), group=new THREE.Group(),b=new Batch(group),id=kind+'-'+sector.replace(',','-');
 const p={id,kind,name,stories,variant,x,z,w,d,H,group,site:{x:roadX,z},entry:{x:x-w/2-1,z},inside:{x:x-w/2+3,z},elevator:{x:x-w/2+3,z:z+5},desk:{x:x-1,z:z-3},vault:{x:x+7,z:z},node:{x:x-3,z:z+6},exit:{x:x-w/2-4,z},units:[]};
 city.newPlaces??=[];city.newPlaces.push(p);city.buildings.push({x,z,w,d,name,interior:true});
 const exterior=variant%2?m.brick:m.panel;
 // Separate physical floors, columns, mullions, full-height wall collision with an open entrance.
 b.box(m.floor,w+.45,.10,d+.45,x,-.015,z);
 for(let f=0;f<stories;f++){
  const y=f*LEVEL; b.box(m.dark,w+.30,.25,d+.30,x,y+LEVEL-.125,z);b.box(m.ceiling,w-.24,.06,d-.24,x,y+LEVEL-.28,z);
  b.box(f===0?m.tile:m.wood,w-.22,.055,d-.22,x,y+.004,z);
  for(const side of [-1,1]){
   const xx=x+side*w/2,zz=z+side*d/2;
   for(let k=0;k<6;k++){const seg=d/6,mid=z-d/2+(k+.5)*seg,door=side===-1&&f===0&&(k===2||k===3);if(door){b.box(exterior,.24,.7,seg,xx,y+3.1,mid);if(k===2)b.box(m.dark,.28,2.65,.19,xx,y+1.33,z-2.02);if(k===3)b.box(m.dark,.28,2.65,.19,xx,y+1.33,z+2.02);continue;}
    b.box(exterior,.24,.85,seg,xx,y+.425,mid);b.box(exterior,.24,.53,seg,xx,y+3.055,mid);b.box(m.glass,.085,1.94,seg-.48,xx,y+1.83,mid);b.box(m.dark,.27,2.17,.16,xx,y+1.83,mid-seg/2+.09);b.box(m.trim,.29,.10,seg,xx,y+.91,mid);
   }
   for(let k=0;k<5;k++){const seg=w/5,mid=x-w/2+(k+.5)*seg;b.box(exterior,seg,.85,.24,mid,y+.425,zz);b.box(exterior,seg,.54,.24,mid,y+3.06,zz);b.box(m.glass,seg-.44,1.94,.085,mid,y+1.83,zz);b.box(m.dark,.16,2.17,.27,mid-seg/2+.09,y+1.83,zz);}
  }
  for(const a of [-1,1])for(const c of [-1,1])b.box(m.dark,.37,LEVEL,.37,x+a*w/2,y+LEVEL/2,z+c*d/2);
  if(f>0)p.units.push({id:id+'-'+f,name:name+' · '+(f+1)+'01',kind:'condo',tower:p,floor:f,price:13500+variant*1800+f*1100,entry:p.entry,layout:['Skyline','Corner','Gallery'][ (variant+f)%3]});
 }
 b.box(m.dark,w+.65,.35,d+.65,x,H+.12,z);b.box(exterior,w*.64,.8,d*.44,x,H+.6,z);b.flush();
 city.staticCollider(x+w/2,z,.27,d,H);city.staticCollider(x,z-d/2,w,.27,H);city.staticCollider(x,z+d/2,w,.27,H);
 const gap=d/3;for(const s of [-1,1])city.staticCollider(x-w/2,z+s*(d+gap)/4,.27,(d-gap)/2,H);
 // The front opening only exists at street level; higher levels cannot walk out.
 if(stories>1)city.staticCollider(x-w/2,z,.27,gap,H-LEVEL,0,LEVEL);
 city.staticCollider(x-w/2,z,.27,gap,LEVEL-2.65,0,2.65);
 for(let f=0;f<stories;f++)city.staticCollider(x,z,w,d,.18,0,(f+1)*LEVEL-.23);
 worldSign(group,name,9,x-w/2-.17,3.10,z);city.scene.add(group);
 // Sidewalk garden and recognizable real assets.
 for(const s of [-1,1]){city.placeSized('planter_box_02',x-w/2-1.4,z+s*7,.53,0,sector);city.placeSized('tree_small_02',cx+13,z+s*13,5.6,0,sector);}
 if(kind==='bank')city.facilities.push({...p,id:'bank-'+city.facilities.length,placeId:id});
 return p;
}
const slot=(label,id,x,z,w,h,d,a=0,solid=true,y=.045,choices=null)=>({label,id,x,z,w,h,d,a,solid,y,choices:choices||[id],customizable:!!choices});
const OPTIONS={'double-bed-with-headboard':['double-bed-with-headboard','old_bed_frame'],sofa_02:['sofa_02','sofa_03'],modern_arm_chair_01:['modern_arm_chair_01','mid_century_lounge_chair'],modern_coffee_table_01:['modern_coffee_table_01','modern_coffee_table_02'],potted_plant_01:['potted_plant_01','potted_plant_02','potted_plant_04','fern_02'], 'area-rug':['area-rug'],drawer_cabinet:['drawer_cabinet','modern_wooden_cabinet'],wooden_bookshelf_worn:['wooden_bookshelf_worn','painted_wooden_shelves'],television_02:['television_02']};
export const homeChoices=id=>OPTIONS[id]||null;
const nice=id=>id.replaceAll('_',' ').replaceAll('-',' ').replace(/\b\d+\b/g,'').trim().replace(/\b\w/g,c=>c.toUpperCase());
function addProp(city,group,s,id,colliders,base=0){
 if(!id||!city.assets.models[id])return null;const g=city.assets.get(id),dim=city.assets.dimensions(id),root=new THREE.Group();g.position.set(-dim.center.x,-dim.box.min.y,-dim.center.z);root.add(g);root.scale.set(s.w/Math.max(.03,dim.size.x),s.h/Math.max(.03,dim.size.y),s.d/Math.max(.03,dim.size.z)); // rotate outside the scaled local asset
 const q=new THREE.Group();q.add(root);q.position.set(s.x,base+s.y,s.z);q.rotation.y=s.a||0;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});group.add(q);
 if(s.solid&&s.h>.15)colliders.push(city.doorCollider(s.x,s.z,s.w*.9,s.d*.9,s.h*.88,s.a||0,base+s.y));return q;
}
function roomLayout(city,p,unit){
 const x=p.x,z=p.z,w=p.w,d=p.d,base=unit.floor*LEVEL, group=new THREE.Group(),batch=new Batch(group),m=palette(city),colliders=[],items=[];
 const wall=(dx,dz,ww,dd)=>{batch.box(m.wall,ww,3.12,dd,x+dx,base+1.57,z+dz);colliders.push(city.doorCollider(x+dx,z+dz,ww,dd,3.12,0,base+.02));};
 // Central passage with door-width gaps, separate bedroom, bath, kitchen and living space.
 const split=unit.layout==='Corner'?1:-1;
 wall(0,-8.5,.18,8.8);wall(0,8.3,.18,8.6);wall(0,-.1,.18,4.0);
 wall(-7.2,0,7.5,.18);wall(7.2,0,7.5,.18);
 const s=(label,id,dx,dz,ww,hh,dd,a=0,solid=true,y=.045,custom=false)=>items.push(slot(label,id,x+dx,z+dz,ww,hh,dd,a,solid,y,custom?(OPTIONS[id]||[id]):null));
 // Four full-sized furnished rooms; layout alternates between orientations.
 const L=split;
 s('Living room sofa','sofa_02',-7*L,-8,2.65,1,.94,Math.PI/2,true,.05,true);
 s('Living room coffee table','modern_coffee_table_01',-4.8*L,-8,1.4,.48,.85,Math.PI/2,true,.05,true);
 s('Living room rug','area-rug',-5.6*L,-8,3.0,.02,4.2,0,false,.045,true);
 s('Living room chair','modern_arm_chair_01',-7.2*L,-4,1.0,.95,.9,0,true,.05,true);
 s('Media cabinet','drawer_cabinet',-1.25*L,-9,1.75,.65,.5,Math.PI/2,true,.05,true);
 s('TV','television_02',-1.25*L,-9,1.45,.85,.24,Math.PI/2,false,.72,true);
 s('Indoor plant','potted_plant_01',-8.8*L,-10.5,.65,1.1,.65,0,false,.05,true);
 s('Kitchen fridge','white-top-freezer-refrigerator',8.6*L,-10.1,.83,1.89,.86,Math.PI/2);
 s('Kitchen cabinets','modern_wooden_cabinet',8.6*L,-7.8,2.4,.92,.7,Math.PI/2);
 s('Sink','stainless-steel-kitchen-sink',8.6*L,-7.9,.76,.25,.55,Math.PI/2,false,.96);
 s('Stove','electric_stove',8.6*L,-5.8,.85,.91,.72,Math.PI/2);
 s('Dining table','dining_table',4.8*L,-6,1.8,.76,1.08);
 for(const a of [-1,1])for(const c of [-1,1])s('Dining chair','dining_chair_02',4.8*L+a*.85,-6+c*.94,.53,.91,.56,c<0?0:Math.PI);
 s('Primary bed','double-bed-with-headboard',-6.8*L,8,2.0,1.08,2.23,0,true,.05,true);
 s('Nightstand','painted_wooden_nightstand',-8.25*L,8,.55,.61,.5);
 s('Wardrobe','bedroom-wardrobe',-8.7*L,3.2,1.8,2.0,.65,Math.PI/2);
 s('Bedroom rug','area-rug',-6*L,8,3.4,.02,3.9,0,false,.045);
 s('Bedroom cabinet','drawer_cabinet',-3.2*L,10,1.25,.82,.55,0,true,.05,true);
 s('Bathroom tub','modern-freestanding-bathtub',8.6*L,10,2.0,.65,.87);
 s('Bathroom toilet','white-porcelain-toilet',8.7*L,6,.55,.85,.75,Math.PI/2);
 s('Bathroom vanity','wooden-bathroom-vanity',8.6*L,3.2,1.25,.92,.56,Math.PI/2);
 // Separate study from the tiled bathroom with a normal walk-through doorway.
 wall(5.7*L,1.6,.18,3.0);wall(5.7*L,9.6,.18,6.7);
 s('Reading shelf','wooden_bookshelf_worn',3*L,10,1.12,1.95,.43,0,true,.05,true);
 s('Study desk','metal_office_desk',3.9*L,7,1.45,.76,.72,Math.PI/2);
 s('Study chair','modern_arm_chair_01',2.1*L,7,.83,.9,.85,Math.PI/2,true,.05,true);
 s('Desk lamp','desk_lamp_arm_01',3.9*L,7,.28,.51,.23,0,false,.82);
 if(unit.layout==='Gallery'){s('Reading chair','modern_arm_chair_01',-8.2*L,-1.6,.94,.95,.95,0,true,.05,true);s('Reading plant','potted_plant_02',-8.6*L,-2.9,.52,.94,.52,0,false,.05,true);}
 // A clear approach to the elevator and all room openings.
 batch.box(m.tile,w/2-.22,.025,d/2-.15,x+L*w/4,base+.046,z-d/4);
 batch.box(m.tile,w/2-5.85,.025,d/2-.15,x+L*(w/2+5.7)/2,base+.046,z+d/4);
 for(const dx of [-5.5,5.5])for(const dz of [-6.5,6.5])batch.box(m.light,1.55,.07,.48,x+dx,base+3.14,z+dz);
 batch.box(m.dark,2.1,2.45,.11,x-2.1,base+1.24,z-12.72);batch.box(m.trim,.045,2.45,.13,x-2.1,base+1.24,z-12.64);
 batch.flush();return {group,colliders,items,base,elevator:{x:x-2.1,z:z-11.1},unit};
}
function groundLayout(city,p){
 const {x,z,kind}=p,m=palette(city),group=new THREE.Group(),b=new Batch(group),colliders=[],items=[],s=(id,dx,dz,w,h,d,a=0,solid=true,y=.045)=>items.push(slot(nice(id),id,x+dx,z+dz,w,h,d,a,solid,y));
 const wall=(dx,dz,w,d)=>{b.box(m.wall,w,3.05,d,x+dx,1.55,z+dz);colliders.push(city.doorCollider(x+dx,z+dz,w,d,3.05,0,.025));};
 for(const dx of [-5,5])for(const dz of [-7,0,7])b.box(m.light,1.7,.07,.55,x+dx,3.15,z+dz);
 if(kind==='tower'||kind==='hotel'){
  s('metal_office_desk',1.6,-5.4,2.3,.98,1.0,Math.PI/2);s('dining_chair_02',3.2,-5.4,.65,.95,.65);
  for(const zz of [-8,8]){s('sofa_03',-5,zz,2.65,1,.9,Math.PI/2);s('modern_coffee_table_02',-3,zz,1.25,.48,.75);s('potted_plant_01',-8,zz,.65,1.25,.65,0,false);}
  s('wooden_bookshelf_worn',8,-8,1.6,2,.42,Math.PI/2);s('modern_arm_chair_01',3.4,7,1,.95,.9);
  b.box(m.dark,.14,2.9,3.1,x-8.8,1.45,z+5);b.box(m.trim,.18,2.45,1.85,x-8.6,1.25,z+5);b.box(m.dark,.20,2.45,.04,x-8.48,1.25,z+5);
 }else if(kind==='bank'){
  for(const dz of [-8,0,8]){s('metal_office_desk',1,dz,2.0,1.0,.84,Math.PI/2);s('dining_chair_02',2.6,dz,.6,.92,.6,Math.PI/2);s('modern_arm_chair_01',-1.0,dz,.82,.9,.75,Math.PI/2);s('classic_laptop',1,dz,.35,.25,.30,Math.PI/2,false,1.04);}
  for(const dz of [-8,8]){s('painted_wooden_bench',-6,dz,2.2,1.0,.68,Math.PI/2);s('potted_plant_02',-8,dz+1,.56,1.1,.56,0,false);s('modern_coffee_table_02',-4.3,dz,1.05,.45,.68);s('area-rug',-5.7,dz,3.3,.02,3.0,0,false,.05);}
  wall(4,-6.825,.25,10.35);wall(4,6.825,.25,10.35);wall(7,4.1,6.0,.25);wall(7,-4.1,6.0,.25);
  // Fictional prize room, not a replica of real bank security.
  const gate=new THREE.Mesh(GEOM,m.vault);gate.scale.set(.28,2.95,3.3);gate.position.set(x+4,1.49,z);group.add(gate);p.gateMesh=gate;
  s('wooden_crate_01',7.5,0,1.2,.95,1.05,0,false);
  s('security_camera_01',-6,-7,.4,.24,.38,0,false,2.72);s('security_camera_01',2,7,.4,.24,.38,Math.PI,false,2.72);
  s('fire_alarm',-8,-2,.22,.29,.10,Math.PI/2,false,2.2);
  const panel=new THREE.Mesh(GEOM,m.dark);panel.scale.set(.45,1.30,.50);panel.position.set(p.node.x,.7,p.node.z);group.add(panel);
  const screen=new THREE.Mesh(GEOM,m.light);screen.scale.set(.49,.035,.48);screen.position.set(p.node.x,1.37,p.node.z);group.add(screen);
  p.cameraLights=[];for(const [dx,dz] of [[-6,-7],[2,7]]){const lamp=new THREE.Mesh(GEOM,new THREE.MeshStandardMaterial({color:0x6ddaa2,emissive:0x3bff83,emissiveIntensity:1.2}));lamp.scale.set(.11,.07,.11);lamp.position.set(x+dx,2.68,z+dz);group.add(lamp);p.cameraLights.push(lamp);}
  p.alarmLight=new THREE.Mesh(GEOM,new THREE.MeshStandardMaterial({color:0x703029,emissive:0xff2c21,emissiveIntensity:0}));p.alarmLight.scale.set(.30,.32,.3);p.alarmLight.position.set(x,2.9,z);group.add(p.alarmLight);
 }else if(kind==='gun'){
  s('metal_office_desk',3,-3,2.6,.96,1.1,Math.PI/2);
  for(let j=0;j<4;j++){s('steel_frame_shelves_01',7.7,-8+j*5,2.4,2,.55,Math.PI/2);s('wooden_crate_01',7.7,-8+j*5,.72,.52,.61,Math.PI/2,false,.55);}
  s('metal_tool_chest',3,7,1.4,.9,.65);s('service_pistol',3,-3,.32,.16,.12,0,false,1.05);
  s('medical_box',2.5,-2,.45,.28,.28,0,false,1.02);s('modern_arm_chair_01',-5,8,1,.95,.9);
 }else if(kind==='cafe'||kind==='market'){
  s('modern_wooden_cabinet',6,-1,3.2,1.0,.82,Math.PI/2);s('vintage_electric_kettle',6,-1,.28,.3,.23,0,false,1.03);s('white-top-freezer-refrigerator',8,-7,.92,1.9,.82);
  for(const dx of [-5,0])for(const dz of [-7,5]){s('dining_table',dx,dz,1.36,.76,.95);for(const a of [-1,1])s('dining_chair_02',dx,dz+a*1.05,.55,.9,.55,a===1?Math.PI:0);}
  if(kind==='market')for(const dz of [-7,6])s('steel_frame_shelves_01',7.6,dz,2.4,1.9,.65,Math.PI/2);
 }else if(kind==='furniture'){
  for(const dx of [-4,4])for(const dz of [-7,7]){s(dx<0?'sofa_02':'sofa_03',dx,dz,2.5,.95,.95);s('modern_coffee_table_01',dx,dz+1.7,1.25,.45,.72);s('area-rug',dx,dz+1,3.3,.018,3.4,0,false);s('modern_arm_chair_01',dx-2,dz+1,1,.9,.9);}
 }else{
  for(const dx of [-4,4])for(const dz of [-7,7]){s(kind==='library'?'wooden_bookshelf_worn':'metal_office_desk',dx,dz,1.8,kind==='library'?2:.85,.65,Math.PI/2);s('dining_chair_02',dx+1.3,dz,.6,.95,.6,Math.PI/2);if(kind==='office')s('classic_laptop',dx,dz,.36,.25,.34,0,false,.88);}
  s('sofa_02',6,0,2.4,.92,.88,Math.PI/2);s('potted_plant_04',-7,7,.55,1.05,.55,0,false);
 }
 b.flush();for(const item of items)addProp(city,group,item,item.id,colliders);
 const staffPos=kind==='bank'?{x:x+2.8,z:z-7.8}:kind==='tower'||kind==='hotel'?{x:x+3.2,z:z-5.4}:kind==='gun'?{x:x+4.6,z:z-3}:kind==='cafe'||kind==='market'?{x:x+7.1,z:z-1.4}:{x:x+2.1,z:z-2};
 const staff=new Person(city.scene,city.assets,['marcus_formal','aisha_formal','emma_casual','kenji_formal'][p.variant%4],staffPos,'staff');staff.group.rotation.y=-Math.PI/2;staff.anim('idle');
 return {group,colliders,staff};
}
export class Places{
 constructor(ctx){Object.assign(this,ctx);this.all=this.city.newPlaces||[];this.towers=this.all.filter(p=>p.kind==='tower');this.banks=this.all.filter(p=>p.kind==='bank');this.homes=this.city.residences.map((h,i)=>({id:h.id,name:h.name,kind:'house',layout:h.layout,price:8500+i%9*650,entry:h.entry,home:h}));this.properties=[...this.towers.flatMap(t=>t.units),...this.homes];if(!this.profile.places||typeof this.profile.places!=='object')this.profile.places={};const d=this.profile.places;d.owned??={};d.furnish??={};d.completed??=0;d.protected??=0;d.equipment??={};this.data=d;this.live=new Map();this.homeLive=new Map();this.floor=null;this.active=null;this.clock=0;this.view='directory';this.filter='condos';this.housePage=0;this.shop=null;this.selected=null;this.puzzle=null;this.backMode='play';this.panel=$('placesPanel');$('placesClose').onclick=()=>this.close();$('placesTabs').onclick=e=>{const b=e.target.closest('button[data-view]');if(b){this.filter=b.dataset.view;this.housePage=0;this.directory();}};}
 get unit(){return this.floor?.unit||null;}
 insideAt(pos){if(this.player.floorY>0&&this.floor)return this.floor.unit.tower;return this.all.find(p=>Math.abs(pos.x-p.x)<p.w/2-.04&&Math.abs(pos.z-p.z)<p.d/2-.04);}
 currentProperty(){if(!this.player.onFoot)return null;if(this.floor)return this.floor.unit;const p=this.player.pos;return this.homes.find(h=>{const q=h.home.toLocal(p);return Math.abs(q.x)<(h.home.w-3.8)/2&&Math.abs(q.z)<h.home.d/2;})||null;}
 mapPoints(){return this.all.map(p=>({kind:'place',id:p.id,title:p.name,p:p.entry,desc:p.kind==='tower'?p.units.length+' furnished condos · walk in and use elevator':p.kind==='bank'?'Walk-in bank · fictional vault challenge':p.kind==='gun'?'Equipment and ammunition':nice(p.kind)+' · furnished interior'}));}
 restore(snapshot){let q=snapshot?.position,id=this.data.floor;if(q?.onFoot&&q.floorY>0&&id){const u=this.properties.find(p=>p.id===id&&p.kind==='condo');if(u&&Math.abs(q.x-u.tower.x)<u.tower.w/2&&Math.abs(q.z-u.tower.z)<u.tower.d/2){this.openFloor(u,false);this.teleport(q,q.yaw,u.floor*LEVEL);this.save();return;}}this.data.floor=null;this.player.floorY=0;}
 teleport(pos,yaw,y=0){if(!this.player.onFoot)return;this.player.floorY=y;this.player.jumpHeight=this.player.jumpVelocity=0;this.player.walker.pos.set(pos.x,.035+terrainHeight(pos.x,pos.z)+y,pos.z);this.player.walker.group.rotation.y=yaw;this.player.syncBody(this.player.walker.pos,yaw);this.player.walker.update(.016);this.city.physicsStream.update(this.player.pos);this.refresh(true);}
 disposeLayout(l){if(!l)return;l.staff?.dispose();l.group.removeFromParent();l.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});for(const c of l.colliders)this.city.physics.removeCollider(c,true);}
 openFloor(u,move=true){if(!this.player.onFoot)return;this.disposeLayout(this.floor);this.floor=roomLayout(this.city,u.tower,u);this.scene.add(this.floor.group);this.applySlots(this.floor,u);this.data.floor=u.id;if(move)this.teleport(this.floor.elevator,0,u.floor*LEVEL);this.save();}
 leaveFloor(move=true){if(!this.floor)return;let p=this.floor.unit.tower;this.disposeLayout(this.floor);this.floor=null;this.data.floor=null;this.player.floorY=0;if(move&&this.player.onFoot)this.teleport({x:p.elevator.x+1.1,z:p.elevator.z},Math.PI/2,0);this.save();}
 applySlots(l,property){let saved=this.data.furnish[property.id]||{};for(let i=0;i<l.items.length;i++){const s=l.items[i],v=saved[i],id=v?.id===null?null:v?.id&&s.choices.includes(v.id)?v.id:s.id;addProp(this.city,l.group,{...s,a:s.a+(v?.rotate?Math.PI/2:0)},id,l.colliders,l.base||0);}}
 ensureHome(property){if(this.homeLive.has(property.id))return this.homeLive.get(property.id);const h=property.home,items=h.customSlots||[],l={group:new THREE.Group(),items,colliders:[],base:0};this.scene.add(l.group);this.applySlots(l,property);this.homeLive.set(property.id,l);return l;}
 updateWorld(){const pos=this.player.pos,range=this.profile.quality==='low'?120:this.profile.quality==='medium'?175:245;
 if(this.floor&&(!this.player.onFoot||!this.player.floorY)){this.leaveFloor(false);}
 for(const p of this.all){let distance=dist(p,pos);p.group.visible=distance<range+24;let l=this.live.get(p.id);if(distance<40&&!l){l=groundLayout(this.city,p);this.live.set(p.id,l);this.scene.add(l.group);}else if(distance>57&&l){this.disposeLayout(l);this.live.delete(p.id);p.gateMesh=null;p.alarmLight=null;p.cameraLights=null;l=null;}if(p.kind==='bank'&&l){const opened=this.active?.bank===p&&this.active.phase!=='security';if(p.gateMesh){p.gateMesh.position.y=opened?4.8:1.49;p.gateMesh.visible=!opened;}if(!opened&&!l.gate){l.gate=this.city.doorCollider(p.x+4,p.z,.28,3.3,2.95,0,.035);l.colliders.push(l.gate);}else if(opened&&l.gate){this.city.physics.removeCollider(l.gate,true);l.colliders.splice(l.colliders.indexOf(l.gate),1);l.gate=null;}if(p.cameraLights)for(const light of p.cameraLights){const paused=this.active?.bank===p&&this.active.disabled;light.material.emissiveIntensity=paused?0:1.2;light.material.color.setHex(paused?0x465056:0x6ddaa2);}if(p.alarmLight)p.alarmLight.material.emissiveIntensity=this.active?.bank===p&&this.active.alarm?1.8+Math.sin(this.clock*10):0;}}
 for(const h of this.homes){const d=dist(pos,h.home);if(d<25)this.ensureHome(h);else if(d>36&&this.homeLive.has(h.id)){this.disposeLayout(this.homeLive.get(h.id));this.homeLive.delete(h.id);}}
 }
 update(dt){this.clock+=dt;if(this.clock-(this.lastWorld||-1)>.25){this.lastWorld=this.clock;this.updateWorld();}
 for(const [id,l] of this.live){if(!l.staff)continue;const p=this.all.find(p=>p.id===id);if(dist(p,this.player.pos)<28){l.staff.anim(this.active?.bank===p&&this.active.alarm?'argue':Math.sin(this.clock*.27+p.variant)>0.94?'wave':'idle');l.staff.update(dt);}}
 const a=this.active;if(!a)return;a.time-=dt;if(a.time<=0){this.finish(false,'Challenge timer expired.');return;}if(a.phase==='security'&&this.player.onFoot&&this.insideAt(this.player.pos)===a.bank&&!a.disabled&&a.role==='heist'){a.scan=Math.min(100,a.scan+dt*7.5);if(a.scan>=100&&!a.alarm){a.alarm=true;a.time=Math.min(a.time,55);this.sound('siren');this.notify('ALARM · Complete the arcade challenge before time expires');}}if(a.alarm&&(a.sirenAt||0)<this.clock){a.sirenAt=this.clock+5;this.sound('siren');}
 }
 heistTarget(){const a=this.active;if(!a)return null;if(a.phase==='security')return a.bank.node;if(a.phase==='prize')return a.bank.vault;return a.bank.exit;}
 info(){const a=this.active;if(!a)return null;return {title:a.role==='protect'?'Branch protection challenge':'Vault challenge',text:a.phase==='security'?'At the marked game console, match three abstract symbols. '+(a.alarm?'ALARM ACTIVE':a.disabled?'Cameras paused':'Camera meter '+Math.floor(a.scan)+'%'):a.phase==='prize'?(a.role==='protect'?'Retrieve the missing game token from the prize room.':'Collect the marked game token from the prize room.'):'Leave through the main doors and reach the marked finish point.',time:Math.ceil(a.time),stage:a.phase==='security'?'1/3':a.phase==='prize'?'2/3':'3/3',progress:a.phase==='security'?.2:a.phase==='prize'?.55:.85};}
 startHeist(bank,role='heist'){if(this.busy()||this.active||this.player.floorY>0){this.notify('Finish your current job or challenge first');return false;}this.active={bank,role,phase:'security',time:135,scan:0,disabled:false,alarm:false};this.puzzle=null;this.route(bank.entry,bank.name);this.close();this.notify('Challenge started · Marked game console');this.save();return true;}
 puzzlePanel(){const a=this.active;if(!a||!this.player.onFoot||!near(this.player.pos,a.bank.node,3.0))return;this.puzzle??={pattern:Array.from({length:3},()=>Math.floor(Math.random()*4)),input:[]};this.open('puzzle','Branch arcade console','Match the three symbols shown below. This is a fictional game puzzle, not a real security system.');const p=this.puzzle;this.body.innerHTML='<div class="place-banner">MATCH '+p.pattern.map(k=>['◆','●','▲','■'][k]).join(' &nbsp; ')+'</div><div class="place-puzzle">'+[0,1,2,3].map(k=>'<button data-symbol="'+k+'">'+['◆','●','▲','■'][k]+'</button>').join('')+'</div><p id="puzzleProgress">0 / 3 matched</p>';this.body.querySelectorAll('[data-symbol]').forEach(b=>b.onclick=()=>{const k=+b.dataset.symbol;if(k===p.pattern[p.input.length]){p.input.push(k);$('puzzleProgress').textContent=p.input.length+' / 3 matched';if(p.input.length===3){a.disabled=true;a.phase='prize';this.puzzle=null;this.sound('secure');this.notify(a.role==='protect'?'Game security restored · Prize room available':'Game cameras paused · Prize room available');this.close();this.updateWorld();}}else{p.input=[];a.time=Math.max(1,a.time-7);a.scan=Math.min(100,a.scan+24);$('puzzleProgress').textContent='Try again · 7 second penalty';}});}
 finish(win,reason=''){const a=this.active;if(!a)return;const reward=win?(a.role==='protect'?2400:a.alarm?3300:4300):0;if(win){this.profile.money+=reward;this.profile.rep+=a.role==='protect'?18:12;if(a.role==='protect')this.profile.law=(this.profile.law||0)+1;else this.profile.crew=(this.profile.crew||0)+1;if(a.role==='protect')this.data.protected++;else this.data.completed++;}this.active=null;this.puzzle=null;this.clearRoute();this.updateWorld();this.save();this.open('result',win?'Challenge complete':'Challenge ended',win?'You earned '+cash(reward)+(a.alarm?' · Alarm bonus forfeited':' · Clean completion bonus'):reason);this.body.innerHTML='<div class="place-banner">'+(win?cash(reward):'Try again')+'</div><p>'+ (a.role==='protect'?'Public safety':'Underground')+' · '+a.bank.name+'</p>';this.action('RETURN TO CITY',()=>this.close());this.sound(win?'secure':'alert');}
 prompt(){if(!this.player.onFoot)return null;const pos=this.player.pos,a=this.active;if(a){const t=this.heistTarget();if(near(pos,t,3))return [a.phase==='security'?'Game console':a.phase==='prize'?'Collect game token':'Finish challenge','E · '+(a.phase==='security'?'match symbols':'interact')];}if(this.floor){if(near(pos,this.floor.elevator,2.8))return ['Elevator · Floor '+(this.floor.unit.floor+1),'E · choose a floor'];return null;}
 const p=this.insideAt(pos);if(p?.kind==='tower'&&near(pos,p.elevator,3))return ['Residential elevator','E · tour a furnished condo'];if(p?.kind==='gun'&&near(pos,p.desk,5))return ['Equipment counter','E · shop'];if(p?.kind==='bank'&&!a&&near(pos,p.desk,5))return ['Branch challenge','E · choose a vault or protection challenge'];if(p?.kind==='furniture'&&near(pos,p.desk,6))return ['Oak & Stone Home','E · browse property & furnishings'];return null;}
 interact(){if(!this.player.onFoot)return false;const pos=this.player.pos,a=this.active;if(a&&near(pos,this.heistTarget(),2.8)){if(a.phase==='security')this.puzzlePanel();else if(a.phase==='prize'){a.phase='exit';this.sound('secure');this.notify('Game token secured · reach the finish marker');}else this.finish(true);return true;}
 if(this.floor&&near(pos,this.floor.elevator,2.8)){this.elevator(this.floor.unit.tower);return true;}const p=this.floor?null:this.insideAt(pos);
 if(p?.kind==='tower'&&near(pos,p.elevator,3)){this.elevator(p);return true;}if(p?.kind==='gun'&&near(pos,p.desk,5)){this.gunShop(p);return true;}if(p?.kind==='bank'&&!a&&!this.busy()&&near(pos,p.desk,5)){this.bankMenu(p);return true;}if(p?.kind==='furniture'&&near(pos,p.desk,6)){this.directory();return true;}return false;}
 open(view,title,subtitle=''){if(this.mode()!=='places')this.backMode=this.mode()==='menu'?'menu':'play';this.view=view;this.setMode('places');$('placesTitle').textContent=title;$('placesSub').textContent=subtitle;$('placesBalance').textContent=cash(this.profile.money);$('placesTabs').hidden=view!=='directory';this.body=$('placesBody');this.body.replaceChildren();}
 close(){if(this.mode()==='places')this.setMode(this.backMode);this.refresh();}
 action(label,fn,disabled=false,container=this.body){const b=document.createElement('button');b.className='place-action';b.textContent=label;b.disabled=disabled;b.onclick=fn;container.append(b);return b;}
 card(title,desc,meta=''){const c=document.createElement('article');c.className='place-card';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=desc;c.append(h,p);if(meta){const m=document.createElement('strong');m.textContent=meta;c.append(m);}this.body.append(c);return c;}
 directory(){this.open('directory','Southline property & places','Explore, buy and furnish homes, or find local businesses.');if(this.active){const c=this.card('Active vault challenge',this.active.bank.name);this.action('RESUME CHALLENGE',()=>this.close(),false,c);this.action('ABANDON CHALLENGE',()=>this.finish(false,'Challenge abandoned.'),false,c);}const f=this.filter;for(const b of $('placesTabs').querySelectorAll('button'))b.classList.toggle('selected',b.dataset.view===f);
 if(['all','business'].includes(f))for(const p of this.all.filter(x=>x.kind!=='tower')){const c=this.card(p.name,districtAt(p)+' · '+nice(p.kind),p.kind==='bank'?'Vault & protection challenges':p.kind==='gun'?'Equipment shop':'Walk-in interior');this.action('SET ROUTE',()=>{this.route(p.entry,p.name);this.backMode='play';this.close();},false,c);}
 if(['all','condos','owned'].includes(f))for(const t of this.towers){const units=t.units.filter(u=>f!=='owned'||this.data.owned[u.id]);if(!units.length)continue;const c=this.card(t.name,districtAt(t)+' · '+t.units.length+' fully furnished units',cash(t.units[0].price)+' and up');this.action('VIEW UNITS',()=>this.unitList(t),false,c);this.action('SET ROUTE',()=>{this.route(t.entry,t.name);this.backMode='play';this.close();},false,c);}
 if(['all','houses','owned'].includes(f)){const homes=this.homes.filter(h=>f!=='owned'||this.data.owned[h.id]);const pages=Math.max(1,Math.ceil(homes.length/9));this.housePage=safe(this.housePage,0,pages-1);for(const h of homes.slice(this.housePage*9,(this.housePage+1)*9)){const c=this.card(h.name,h.layout+' · '+districtAt(h.home),this.data.owned[h.id]?'OWNED':cash(h.price));this.action(this.data.owned[h.id]?'MANAGE':'BUY PROPERTY',()=>this.propertyMenu(h),false,c);this.action('SET ROUTE',()=>{this.route(h.entry,h.name);this.backMode='play';this.close();},false,c);}if(pages>1){const c=this.card('House listings','Page '+(this.housePage+1)+' of '+pages+' · '+homes.length+' homes');this.action('PREVIOUS',()=>{this.housePage--;this.directory();},this.housePage===0,c);this.action('NEXT',()=>{this.housePage++;this.directory();},this.housePage===pages-1,c);}}
 }
 unitList(t){this.open('units',t.name,'Tour a unit using the elevator in the lobby. Purchase from this listing or during a viewing.');for(const u of t.units){const c=this.card(u.name,u.layout+' · Floor '+(u.floor+1),this.data.owned[u.id]?'OWNED':cash(u.price));this.action(this.data.owned[u.id]?'MANAGE':'VIEW LISTING',()=>this.propertyMenu(u),false,c);}this.action('BACK TO DIRECTORY',()=>this.directory());}
 elevator(t){this.open('elevator',t.name+' · Elevator','Select any floor for a walk-through. Ownership is not required to tour.');this.action('GROUND FLOOR · LOBBY',()=>{if(this.floor)this.leaveFloor();this.close();});for(const u of t.units){const c=this.card('Floor '+(u.floor+1)+' · '+u.layout,u.name,this.data.owned[u.id]?'OWNED':cash(u.price));this.action('ENTER UNIT',()=>{this.openFloor(u);this.close();this.notify('Explore the furnished unit · H listings · I purchase or furnish');},false,c);}}
 propertyMenu(p){const owned=!!this.data.owned[p.id];this.open('property',p.name,p.layout+' · '+(p.kind==='condo'?'Condominium':'Detached house'));this.card(owned?'Your property':'For sale',owned?'Furniture changes persist in your save.':'Fully furnished at purchase; tour before buying.',owned?'OWNED':cash(p.price));if(!owned)this.action('BUY FOR '+cash(p.price),()=>{if(this.profile.money<p.price)return;this.profile.money-=p.price;this.data.owned[p.id]=true;this.save();this.notify('Property purchased: '+p.name);this.propertyMenu(p);},this.profile.money<p.price);if(owned&&this.currentProperty()?.id===p.id)this.action('CUSTOMIZE FURNITURE',()=>this.furnish(p));if(owned)this.action('SELL FOR '+cash(p.price*.65),()=>{if(!confirm('Sell this property?'))return;this.profile.money+=Math.floor(p.price*.65);delete this.data.owned[p.id];this.save();this.propertyMenu(p);});this.action('SET ROUTE',()=>{this.route(p.entry,p.name);this.backMode='play';this.close();});if(p.kind==='condo')this.action('BACK TO UNITS',()=>this.unitList(p.tower));else this.action('BACK TO DIRECTORY',()=>this.directory());}
 furnishCurrent(){if(!this.player.onFoot){this.notify('Walk inside a home or condo first');return;}const p=this.currentProperty();if(!p){this.notify('Walk inside a property to furnish it');return;}if(!this.data.owned[p.id])this.propertyMenu(p);else this.furnish(p);}
 furnish(p){if(!this.data.owned[p.id]||this.currentProperty()?.id!==p.id)return;const layout=p.kind==='condo'?this.floor:this.ensureHome(p);this.open('furnish',p.name+' · Furniture','Replace, rotate, remove or restore furniture in designated room slots.');for(let i=0;i<layout.items.length;i++){const item=layout.items[i];if(p.kind==='condo'&&!item.customizable)continue;const current=this.data.furnish[p.id]?.[i],id=current?.id===null?null:current?.id||item.id,c=this.card(item.label,id?nice(id):'Empty slot');for(const choice of item.choices){const cost=choice===item.id?0:120;this.action(nice(choice)+(choice===id?' · SELECTED':cost?' · '+cash(cost):' · RESTORE'),()=>this.change(p,i,choice,current?.rotate||false,cost),choice===id||this.profile.money<cost,c);}if(id){this.action('ROTATE 90°',()=>this.change(p,i,id,!current?.rotate,0),false,c);this.action('REMOVE',()=>this.change(p,i,null,false,0),false,c);}}}
 change(p,i,id,rotate,cost){if(!this.data.owned[p.id]||this.profile.money<cost||this.currentProperty()?.id!==p.id)return false;this.profile.money-=cost;this.data.furnish[p.id]??={};this.data.furnish[p.id][i]={id,rotate};if(p.kind==='condo'){const l=this.floor;this.disposeLayout(l);this.floor=roomLayout(this.city,p.tower,p);this.scene.add(this.floor.group);this.applySlots(this.floor,p);}else{this.disposeLayout(this.homeLive.get(p.id));this.homeLive.delete(p.id);this.ensureHome(p);}this.save();this.refresh(true);this.furnish(p);return true;}
 gunShop(p){this.open('shop',p.name,'In-game equipment for fictional city missions.');const products=[['Sidearm kit','Refill your equipped sidearm and reserve ammunition.',240,()=>{this.combat().equip('sidearm');this.combat().rounds=12;this.combat().reserve=Math.min(180,this.combat().reserve+36);}],['Ammunition refill','Add 36 reserve rounds.',100,()=>this.combat().reserve=Math.min(180,this.combat().reserve+36)],['Stun tool','Equip the nonlethal tool.',75,()=>this.combat().equip('stun')],['Medical kit','Restore player health.',90,()=>this.incidents().health=100]];for(const [name,desc,price,buy] of products){const c=this.card(name,desc,cash(price));this.action('BUY',()=>{if(this.profile.money<price)return;this.profile.money-=price;buy();this.data.equipment.ammo=this.combat().reserve;this.save();this.notify(name+' purchased');this.gunShop(p);},this.profile.money<price,c);}}
 bankMenu(p){this.open('bank',p.name,'Choose a fictional arcade challenge. Cameras, the alarm and the prize room respond to your actions.');this.card('Vault challenge','Match the abstract game symbols, collect a prize token, then reach the finish marker. The camera meter triggers an alarm and a shorter timer.','Up to '+cash(4300));this.action('START VAULT CHALLENGE',()=>this.startHeist(p,'heist'));this.card('Protect the branch','Restore the simulated security console, recover a missing token, and return it to the exit point.',cash(2400));this.action('START PROTECTION CHALLENGE',()=>this.startHeist(p,'protect'));}
}
