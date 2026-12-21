import {THREE,RAPIER} from '../assets/vendor/engine.js';
import {GRID,BOUND,dist,terrainHeight,LANDSCAPES} from './config.js?v=5';
const vec=(x,y,z)=>new THREE.Vector3(x,y,z), V=vec;
const C=(x,z)=>({x,z});
const labelMat=(text,subtitle='')=>{const can=document.createElement('canvas');can.width=512;can.height=128;const c=can.getContext('2d');c.fillStyle='#172a35ee';c.fillRect(0,0,512,128);c.fillStyle='#8ae3dc';c.fillRect(0,0,8,128);c.fillStyle='#eef7f4';c.textAlign='center';c.font='bold 26px system-ui';c.fillText(text.slice(0,30),256,48);c.font='22px system-ui';c.fillStyle='#adc7c9';c.fillText(subtitle.slice(0,37),256,92);let tex=new THREE.CanvasTexture(can);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:tex,depthTest:true,transparent:true});};
function marker(city,text,sub,x,z,y=3.2,scale=5){const s=new THREE.Sprite(labelMat(text,sub));s.position.set(x,y,z);s.scale.set(scale,scale*.25,1);city.scene.add(s);city.siteLabels.push(s);return s;}
let waterNormal=null;function rippleNormal(){if(waterNormal)return waterNormal;const can=document.createElement('canvas');can.width=can.height=128;const ctx=can.getContext('2d'),im=ctx.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const u=x/128*6.283185,v=y/128*6.283185,dx=.16*Math.cos(6*u+4*v)+.12*Math.cos(11*u-3*v)+.09*Math.cos(17*u+12*v),dz=.14*Math.cos(6*u+4*v)-.07*Math.cos(11*u-3*v)+.12*Math.cos(17*u+12*v),i=(y*128+x)*4;im.data[i]=127+dx*127;im.data[i+1]=127+dz*127;im.data[i+2]=247;im.data[i+3]=255;}ctx.putImageData(im,0,0);waterNormal=new THREE.CanvasTexture(can);waterNormal.wrapS=waterNormal.wrapT=THREE.RepeatWrapping;waterNormal.repeat.set(9,7);return waterNormal;}
const sizes={garden_gnome:.48,garden_hose_wall_mounted_01:.64,garden_sprinkler_01:.35,watering_can_metal_01:.43,compost_bags:.5,planter_box_01:.45,planter_box_02:.47,planter_box_03:.7,planter_pot_clay:.52,wooden_picnic_table:.86,stone_fire_pit:.5,plastic_monobloc_chair_01:.85,shrub_01:1.1,shrub_02:1.3,shrub_03:.7,shrub_04:1.05,fern_02:.6,boulder_01:1.55,rock_moss_set_01:.8,tree_stump_01:.45,potted_plant_01:.75,potted_plant_02:.9,potted_plant_04:.9,pachira_aquatica_01:1.5,street_lamp_02:5.7,utility_box_01:1.4,utility_box_02:1.1,power_box_01:1.5,concrete_road_barrier:.85,concrete_road_barrier_02:.7,trashbag:.55,security_camera_01:.45,security_light:.58,korean_public_payphone_01:1.7,exterior_aircon_unit:.75,hand_truck:1.1,flood_lights:2.1,water_manhole_cover:.06,sofa_02:.92,modern_coffee_table_01:.5,modern_arm_chair_01:.95,dining_table:.76,dining_chair_02:.92,electric_stove:.94,vintage_microwave:.34,modern_wooden_cabinet:1.7,wooden_bookshelf_worn:1.95,television_02:.6,wall_clock:.35,modern_ceiling_lamp_01:.25,old_bed_frame:.9,drawer_cabinet:1.05,ceiling_fan:.38,metal_tool_chest:1.05,tool_cart:.9,portable_generator:.7,old_tyre:.72,steel_frame_shelves_01:1.9,industrial_storage_cart:1.2,metal_jerrycan:.47,portable_welding_cart:1.0,wooden_ladder:2.4,metal_toolbox:.3,tire_pump:.7,fire_alarm:.25,korean_fire_extinguisher_01:.58,wheelchair_01:.95,medical_box:.33,modular_wooden_pier:.5,modular_street_seating:.9,modular_electricity_poles:5.2,modular_fire_escape:7.5};
export function prop(city,n,x,z,a=0,h=sizes[n]||1,sector=null,y=null,solid=false){
 if(!city.assets.models[n])return;
 const d=city.assets.dimensions(n).size,scale=h/Math.max(.06,d.y),py=y??(.028+terrainHeight(x,z));city.queue(n,x,z,py,a,scale,scale,scale,true,sector);
 if(solid&&scale*d.x>.25&&scale*d.z>.25)city.staticCollider(x,z,scale*d.x*.82,scale*d.z*.82,h*.9,a,py);
}
export function setupNeighborhood(city){city.interiors=[];city.doors=[];city.siteLabels=[];city.gallerySlots=[];city.water=[];city.galleryStart={x:-297,z:330,yaw:Math.PI/2};city.assetVotes={};}
export function galleryBlock(city,cx,cz,sector,index,stone){
 const entries=city.assets.catalog.slice(index*25,index*25+25);if(!entries.length)return;
 city.floor(46,46,cx,cz,city.groundMat(0x82948e,stone),.038);
 const mat=new THREE.MeshStandardMaterial({color:0x42555b,roughness:.91});const step=8.7;
 for(let k=0;k<entries.length;k++){
  const a=entries[k],x=cx-17.4+(k%5)*step,z=cz-17.4+Math.floor(k/5)*step,d=city.assets.dimensions(a.id).size,scale=Math.min(1.8,5.4/Math.max(.02,d.x,d.z,d.y));city.floor(7.35,7.35,x,z,mat,.054);city.queue(a.id,x,z,.09,.55,scale,scale,scale,true,sector+':gallery');const l=marker(city,a.code+' · '+a.label,a.category,x,z,.42+scale*d.y+1.05,5.8);city.gallerySlots.push({...a,x,z,h:scale*d.y,labelSprite:l});
 }
 const name='MODEL REVIEW / '+(index+1);city.sign(name,cx-19.5,cz+24.5,'#74dab7',0,3.1);
}
function turf(city,stone){let mat=city.groundMat(0x98a785,stone,true);if(city.assets.grass){mat.map=city.assets.grass;mat.normalMap=city.assets.grassNormal;mat.normalScale.set(.65,.65);mat.color.set(0xc8d5b9);}return mat;}
export function landscapeBlock(city,cx,cz,sector,stone,kind){
 const g=new THREE.PlaneGeometry(47.7,47.7,38,38);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=cx+p.getX(i),z=cz+p.getZ(i);p.setY(i,.06+terrainHeight(x,z));}g.computeVertexNormals();
 const terrain=new THREE.Mesh(g,turf(city,stone));terrain.position.set(cx,0,cz);terrain.receiveShadow=true;city.scene.add(terrain);
 if(kind==='lake'){
  const water=new THREE.Mesh(new THREE.CircleGeometry(1,96),new THREE.MeshPhysicalMaterial({color:0x386f7b,metalness:.48,roughness:.11,normalMap:rippleNormal(),normalScale:new THREE.Vector2(.7,.7),transparent:true,opacity:.93,clearcoat:1,clearcoatRoughness:.10,envMapIntensity:1.5,side:THREE.DoubleSide}));water.rotation.x=-Math.PI/2;water.scale.set(15.4,12.7,1);water.position.set(cx,.31,cz);city.scene.add(water);city.water.push(water);
  // Boardwalk, shore boulders and planted edges; water surface is decorative, not a swimming simulation.
  for(let i=0;i<12;i++){const a=i*Math.PI/6,dx=Math.cos(a)*17,dz=Math.sin(a)*14;prop(city,i%2?'rock_moss_set_01':'boulder_01',cx+dx,cz+dz,a,.75+(i%3)*.12,sector);prop(city,'fern_02',cx+dx*1.07,cz+dz*1.07,a,.45,sector);}
  prop(city,'modular_wooden_pier',cx-12,cz+3,Math.PI/2,.45,sector,.32);
 }else{for(let k=0;k<8;k++){let a=k*Math.PI/4;prop(city,'tree_small_02',cx+Math.cos(a)*15,cz+Math.sin(a)*15,a,5.6+k%3,sector);prop(city,k%2?'shrub_02':'shrub_04',cx+Math.cos(a)*12,cz+Math.sin(a)*12,a,1.1,sector);}}
 for(const [dx,dz] of [[-20,0],[0,-20],[20,0],[0,20]]){prop(city,'painted_wooden_bench',cx+dx,cz+dz,Math.atan2(dx,dz),1.05,sector);prop(city,'metal_trash_can',cx+dx*.92+1.8,cz+dz*.92,.2,.92,sector);}
 for(const [dx,dz] of [[-19,-18],[19,-18],[19,18],[-19,18]])prop(city,'tree_small_02',cx+dx,cz+dz,0,7.2,sector);
 city.sign(kind==='lake'?'WILLOW LAKE':'HILLSIDE PARK',cx-20,cz+24,'#8db786',0,3);
}
function houseWall(city,x,z,len,angle,h,sector,model='Brick_Plain_3',thick=.28){const size=city.assets.dimensions(model).size;city.queue(model,x,z,.045,angle,len/Math.max(.05,size.x),h/Math.max(.05,size.y),thick/Math.max(.025,size.z),true,sector);city.staticCollider(x,z,len,thick,h,angle,.04);}
function door(city,site,x,z,width,height,kind,model){const isGarage=kind==='garage',root=city.assets.get(model),d=city.assets.dimensions(model),g=new THREE.Group();root.position.add(vec(-d.center.x,-d.box.min.y,-d.center.z));root.scale.set(width/Math.max(.1,d.size.x),height/Math.max(.1,d.size.y),Math.min(1,.24/Math.max(.02,d.size.z)));root.position.multiply(root.scale);g.add(root);g.position.set(x,.05,z);g.rotation.y=Math.PI/2;city.scene.add(g);g.userData.root=root;
 const c=null;const a={site,x,z,width,height,kind,group:g,collider:c,open:false,fraction:0,base:.05,model};city.doors.push(a);site.doors.push(a);return a;}
function partRoof(city,site){let mat=null;city.assets.models.Roof_Slate_Center?.scene.traverse(o=>{if(!mat&&o.isMesh)mat=o.material.clone();});mat=mat||new THREE.MeshStandardMaterial({color:0x626a6a,roughness:.86});mat.side=THREE.DoubleSide;
 const g=new THREE.Group(),slope=site.kind==='house'?.31:0;for(let k of [-1,1]){const panel=new THREE.Mesh(new THREE.BoxGeometry((site.w/2+.65)/Math.cos(slope),.18,site.d+1.2),mat);panel.position.set(site.x+k*site.w/4,site.h+.15+Math.sin(slope)*site.w/4,site.z);panel.rotation.z=-k*slope;panel.castShadow=true;panel.receiveShadow=true;g.add(panel);}city.scene.add(g);city.facilityRoofs.push({roof:g,x:site.x,z:site.z,w:site.w,d:site.d});return g;}
export function interiorBlock(city,cx,cz,i,j,sector,stone,kind='house'){
 const x=cx-6,z=cz,w=18,d=24,h=kind==='house'?3.4:4.0,front=x-w/2,site={id:kind+'-'+i+'-'+j,name:kind==='dmv'?'SOUTHLINE DMV & CUSTOMS':kind==='market'?'WILLOW MARKET':kind==='clinic'?'NEIGHBORHOOD CLINIC':kind==='cafe'?'SUNRISE CAFE':kind==='library'?'SOUTHLINE LIBRARY':kind==='repair'?'RIVERSIDE AUTO REPAIR':kind==='lobby'?'MIDTOWN RESIDENCES':kind==='warehouse'?'HARBOR LOGISTICS':'WILLOW GARDEN HOME',kind,x,z,w,d,h,entry:C(front-1.2,z-6.5),inside:C(x+2.1,z-4),site:C(GRID[i],z),doors:[],counter:C(x+2,z-5)};city.interiors.push(site);if(kind==='dmv')city.dmv=site;
 const floorMat=city.groundMat(kind==='house'?0xc5b5a2:0xb8bfc0,stone);city.floor(w,d,x,z,floorMat,.052);
 houseWall(city,x+w/2,z,d,Math.PI/2,h,sector);houseWall(city,x,z-d/2,w,0,h,sector,'Brick_Window_CurvedDouble');houseWall(city,x,z+d/2,w,0,h,sector,'Brick_Window_CurvedDouble');
 // Front wall with openings: room entrance, separate garage door. Wall segments never cover openings.
 const openings=[{z:z-6.5,width:1.8,kind:'entry',model:'Door_'+(1+(i+j)%3)},{z:z+5.4,width:kind==='dmv'?5.8:4.6,kind:'garage',model:'rollershutter_door'}];let cursor=z-d/2;
 for(const a of openings){let lo=a.z-a.width/2,hi=a.z+a.width/2;if(lo>cursor+.1)houseWall(city,front,(lo+cursor)/2,lo-cursor,Math.PI/2,h,sector,'Brick_Plain_3');let dh=a.kind==='garage'?2.8:2.35;door(city,site,front,a.z,a.width,dh,a.kind,a.model);const lintel=city.assets.dimensions('Brick_Plain_3').size;city.queue('Brick_Plain_3',front,a.z,dh+.04,Math.PI/2,a.width/Math.max(.1,lintel.x),(h-dh)/Math.max(.1,lintel.y),.25/Math.max(.025,lintel.z),true,sector);cursor=hi;}
 if(cursor<z+d/2)houseWall(city,front,(cursor+z+d/2)/2,z+d/2-cursor,Math.PI/2,h,sector);
 // Partition between garage and residential/retail room, with a 2.2m passage.
 houseWall(city,x-5.9,z+.3,5.8,0,h,sector);houseWall(city,x+5.5,z+.3,6.6,0,h,sector);
 const roof=partRoof(city,site);
 const furniture=(n,dx,dz,a=0,hh=null,solid=true)=>prop(city,n,x+dx,z+dz,a,hh||sizes[n]||1,sector+':int',.065,solid);
 if(kind==='house'){
  furniture('sofa_02',-1,-9.5,0);furniture('modern_coffee_table_01',-1,-6.8,0);furniture('modern_arm_chair_01',6,-8.8,-Math.PI/2);furniture('television_02',5.8,-11,Math.PI);furniture('modern_wooden_cabinet',7.3,-4.5,Math.PI/2);furniture('dining_table',3,-2.1,0);furniture('dining_chair_02',1.7,-2.1,Math.PI/2);furniture('dining_chair_02',4.2,-2.1,-Math.PI/2);furniture('electric_stove',7.4,-.9,Math.PI/2);furniture('old_bed_frame',-5,-2.2,0);furniture('drawer_cabinet',-7.4,-.8,Math.PI/2);furniture('potted_plant_01',-7.5,-10,.2,null,false);
 }else if(kind==='market'){furniture('metal_office_desk',3,-5,Math.PI/2,1.05);for(let k of [-9,-5,-1])furniture('wooden_bookshelf_worn',7,k,Math.PI/2);furniture('drawer_cabinet',-2,-11);furniture('modern_arm_chair_01',-4,-2);}
 else if(kind==='clinic'){furniture('metal_office_desk',3,-5,Math.PI/2,1.05);furniture('old_bed_frame',5,-10);furniture('wheelchair_01',-5,-9);furniture('modern_arm_chair_01',-5,-2);furniture('medical_box',7,-2,.1,.36,false);}
 else if(kind==='cafe'){furniture('metal_office_desk',6,-6,Math.PI/2,1.05);for(const [a,b] of [[-3,-9],[2,-9],[-3,-3]]){furniture('dining_table',a,b,0,.76);furniture('dining_chair_02',a+1.3,b,Math.PI/2);furniture('dining_chair_02',a-1.3,b,-Math.PI/2);}furniture('electric_stove',7,-10,Math.PI/2);}
 else if(kind==='library'){furniture('metal_office_desk',3,-5,Math.PI/2,1.05);for(let k of [-10,-7,-2])furniture('wooden_bookshelf_worn',7.2,k,Math.PI/2);furniture('modern_arm_chair_01',-6,-10);furniture('modern_coffee_table_01',-4,-10);}
 else if(kind==='repair'||kind==='warehouse'){furniture('metal_office_desk',3,-5,Math.PI/2,1.05);furniture('industrial_storage_cart',-4,-9);furniture('steel_frame_shelves_01',7,-9,Math.PI/2);furniture('wooden_crate_01',7,-2,0,1);}
 else{furniture('metal_office_desk',3,-5,Math.PI/2,1.05);for(let k of [-9,-4])furniture('painted_wooden_bench',-2,k,0,1.0);furniture('drawer_cabinet',7,-9);furniture('potted_plant_02',7,-1,.3,.85,false);}
 // Functional work bay: clear center lane, tools and shelves against rear wall.
 furniture('metal_tool_chest',7.5,5,Math.PI/2);furniture('tool_cart',7.2,9,Math.PI/2);furniture('steel_frame_shelves_01',2,10.4,0);furniture('portable_generator',-6,10.4);furniture('old_tyre',6,1.4);furniture('metal_jerrycan',-7,1.5,.2,null,false);
 marker(city,site.name,kind==='dmv'?'Registration • Paint • Storage':kind==='house'?'Front door • Garage':'Walk-in facility',front-.8,z-6.5,h+.35,5.7);
 // authentic landscaping and driveway.
 city.floor(13.2,5.8,front-6.3,z+5.4,city.groundMat(0xb1b4b0,stone),.04);
 city.floor(13.2,1.9,front-6.3,z-6.5,city.groundMat(0xb7b9b2,stone),.041);
 for(let k of [-10,10])prop(city,'planter_box_01',front-1.4,z+k,Math.PI/2,.55,sector);
 prop(city,'garden_hose_wall_mounted_01',x+w/2+.7,z+7,Math.PI/2,.65,sector);
 prop(city,'wooden_picnic_table',cx+18,cz-12,Math.PI/2,.86,sector);
 const picks=['garden_gnome','garden_sprinkler_01','watering_can_metal_01','compost_bags','planter_box_02','planter_pot_clay','wooden_picnic_table','stone_fire_pit','plastic_monobloc_chair_01','shrub_02','shrub_03','fern_02','tree_stump_01'];if(kind==='house')for(let k=0;k<6;k++){const n=picks[(i*9+j*3+k)%picks.length];prop(city,n,cx-19+k*5.5,cz+(k%2?18:-19),k*.4,sizes[n],sector);}
 prop(city,'shrub_01',cx+20,cz-19,.3,1.2,sector);prop(city,'shrub_04',cx+20,cz+19,.6,.9,sector);
 // Back half of lot: authentic visual-only suburban exterior, gardens and parking.
 if(kind==='house'){const ids=['blue-suburban-house','house-with-garage','craftsman-bungalow-house','ranch-style-house'],n=ids[(i+j)%4],dd=city.assets.dimensions(n).size,scale=Math.min(15/dd.x,19/dd.z);const xx=cx+15;city.queue(n,xx,cz,.045,-Math.PI/2,scale,scale,scale,true,sector);city.staticCollider(xx,cz,dd.x*scale*.91,dd.z*scale*.91,dd.y*scale,Math.PI/2);city.buildings.push({x:xx,z:cz,w:dd.z*scale,d:dd.x*scale,name:n});}
 city.buildings.push({x,z,w,d,name:site.name,interior:true});
 return site;
}
export function visualSuburb(city,cx,cz,i,j,sector,stone){
 const names=['house-with-garage','blue-suburban-house','craftsman-bungalow-house','ranch-style-house'];
 for(const side of [-1,1]){let n=names[(i*3+j+(side>0?1:0))%4],dim=city.assets.dimensions(n).size,s=Math.min(19/dim.x,17/dim.z);const x=cx+side*11.8,z=cz+side*5.8,a=side*Math.PI/2;city.queue(n,x,z,.035,a,s,s,s,true,sector);city.staticCollider(x,z,dim.x*s*.88,dim.z*s*.88,dim.y*s,a);city.buildings.push({x,z,w:dim.z*s,d:dim.x*s,name:n});city.floor(10,5,x+side*10,z,city.groundMat(0xb4b6aa,stone),.04);}
 const garden=['garden_gnome','garden_sprinkler_01','watering_can_metal_01','compost_bags','planter_box_02','planter_pot_clay','wooden_picnic_table','stone_fire_pit','plastic_monobloc_chair_01','shrub_02','shrub_03','fern_02','tree_stump_01'];for(let k=0;k<8;k++){const n=garden[(i*9+j*3+k)%garden.length];prop(city,n,cx-17.5+k*5,cz+((k%2)?-19:19),k*.4,sizes[n],sector);}
 for(const k of [-1,1])prop(city,'tree_small_02',cx+k*18,cz-k*16,0,6.5,sector);
}
export function closestDoor(city,p,r=3.5){let d=null,min=r;for(const a of city.doors){let n=dist(p,a);if(n<min){min=n;d=a;}}return d;}
export function toggleDoor(city,d,player){if(d.open&&dist(d,player.pos)<1.2)return 'Move out of the doorway before closing';d.open=!d.open;if(d.open&&d.collider){city.physics.removeCollider(d.collider,true);d.collider=null;}else if(!d.open&&!d.collider)d.collider=city.doorCollider(d.x,d.z,d.width,.25,d.height,d.houseDoor?d.yaw:Math.PI/2,.04);return (d.kind==='garage'?'Garage door':d.kind==='interior'?'Room door':'Front door')+(d.open?' opening':' closing');}
export function updateNeighborhood(city,p,dt){for(const d of city.doors){const distance=dist(p,d);d.group.visible=distance<70;if(!d.open&&distance<95&&!d.collider)d.collider=city.doorCollider(d.x,d.z,d.width,.22,d.height,d.houseDoor?d.yaw:Math.PI/2,.04);else if(distance>120&&d.collider){city.physics.removeCollider(d.collider,true);d.collider=null;}d.fraction+=((d.open?1:0)-d.fraction)*Math.min(1,dt*8);if(d.houseDoor){if(d.kind==='garage'){d.group.position.y=d.base+d.height*d.fraction;d.group.rotation.y=d.yaw;}else{d.group.rotation.y=d.yaw+d.fraction*1.53;d.group.position.x=d.hingeX;d.group.position.z=d.hingeZ;}continue;}if(d.kind==='garage'){d.group.position.y=d.base+d.height*d.fraction;d.group.rotation.y=Math.PI/2;}else{const a=Math.PI/2+d.fraction*1.64;d.group.rotation.y=a;const off=d.width/2;d.group.position.x=d.x+Math.sin(d.fraction*1.64)*off;d.group.position.z=d.z+(1-Math.cos(d.fraction*1.64))*off;}}
 for(const label of city.siteLabels)label.visible=dist(label.position,p)<52;if(waterNormal){waterNormal.offset.x+=dt*.026;waterNormal.offset.y+=dt*.012;}for(const w of city.water){w.material.roughness=.13+.023*Math.sin(performance.now()*.001);w.material.envMapIntensity=1.05+.11*Math.sin(performance.now()*.0015);}
}
