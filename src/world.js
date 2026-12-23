import {buildOutskirts} from './outskirts.js?v=6';
import {SpatialIndex,PhysicsStream} from './streaming.js?v=6';
import {Showcase} from './showcase.js?v=6';
import {THREE,RAPIER} from '../assets/vendor/engine.js';
import {GRID,BOUND,STEP,dist,nearGrid,clamp,districtAt,DISTRICTS,terrainHeight,LANDSCAPES} from './config.js?v=6';
import {setupNeighborhood,galleryBlock,landscapeBlock,interiorBlock,visualSuburb,prop,closestDoor,toggleDoor,updateNeighborhood} from './neighborhood.js?v=6';
import {gridIntersectionAllowed,gridLinkAllowed,regionAt,neighborhoodBuffer} from './roads.js?v=6';
import {buildResidential,updateHouses} from './houses.js?v=6';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);const rng=(()=>{let s=24681;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;}})();
const districtStyle={
 'CIVIC CENTER':{types:['Building_Midrise','Building_Large_2','Building_Medium_2_001'],density:4,ground:0xa7aca9},
 'MIDTOWN':{types:['Building_Midrise','Building_Brownstone','Building_Large_2'],density:4,ground:0xa2acae},
 'OLD QUARTER':{types:['Building_Brownstone','Building_Small_1','Building_Medium_2_001'],density:4,ground:0xb2a59a},
 'NORTH HEIGHTS':{types:['Building_Midrise','Building_Brownstone','Building_Large_2'],density:3,ground:0xafb1ac},
 'GARDEN DISTRICT':{types:['Building_Brownstone','Building_Small_1'],density:2,ground:0x75846e,green:true},
 'WESTFIELD':{types:['Building_Small_1','Building_Brownstone'],density:2,ground:0x7c886e,green:true},
 'RIVERSIDE':{types:['Building_Brownstone','Building_Medium_2_001'],density:3,ground:0x94a4a1,green:true},
 'EAST MARKET':{types:['Building_Brownstone','Building_Large_2','Building_Midrise'],density:4,ground:0xb7ada2},
 'HARBOR WORKS':{types:['Building_Works','Building_Works','Building_Medium_2_001'],density:2,ground:0x777e80,industrial:true}
};
export class City{
 constructor(scene,assets,physics){this.scene=scene;this.assets=assets;this.physics=physics;this.batches=new Map();this.chunks=[];this.buildings=[];this.walkways=[];this.parked=[];this.lights=[];this.materialPool=new Map();this.templates=new Map();this.grounds=new Map();this.signs=[];this.facilities=[];this.facilityRoofs=[];this.activeChunks=new Set;this.chunkIndex=new SpatialIndex(66);this.physicsStream=new PhysicsStream(physics,RAPIER);setupNeighborhood(this);}
 staticCollider(x,z,w,d,height=5,angle=0,y=0){return this.physicsStream.add(x,z,w,d,height,angle,y);}
 doorCollider(x,z,w,d,height=5,angle=0,y=0){return this.physics.createCollider(RAPIER.ColliderDesc.cuboid(w/2,height/2,d/2).setTranslation(x,y+height/2,z).setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)}));}
 queue(name,x,z,y=0,a=0,sx=1,sy=sx,sz=sx,center=false,sector=null){if(!this.assets.models[name])return;const cell=sector??Math.floor((x+BOUND)/66)+','+Math.floor((z+BOUND)/66);const key=name+'|'+cell+'|'+center;let b=this.batches.get(key);if(!b){b={name,cell,center,transforms:[]};this.batches.set(key,b);}const obj=new THREE.Object3D();obj.position.set(x,y,z);obj.rotation.y=a;obj.scale.set(sx,sy,sz);obj.updateMatrix();b.transforms.push(obj.matrix.clone());}
 floor(w,h,x,z,mat,y=-.17){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;this.scene.add(m);return m;}
 groundMat(color,stone,green=false){const key=color;if(this.grounds.has(key))return this.grounds.get(key);const m=stone.clone();m.color.setHex(color);if(m.map){m.map=m.map.clone();m.map.repeat.set(green?12:9,green?12:9);m.map.needsUpdate=true;}if(green){m.roughness=1;if(this.assets.grass){m.map=this.assets.grass;m.normalMap=this.assets.grassNormal;m.normalScale.set(.6,.6);m.color.set(0xc5d0b0);}}this.grounds.set(key,m);return m;}
 build(){
  const stone=new THREE.MeshStandardMaterial({color:0x777a78,roughness:.94,metalness:0});this.assets.models.Street_4Lane.scene.traverse(o=>{if(o.isMesh&&o.material.name?.includes('Trim_MetalConcrete')&&o.material.map){stone.map=o.material.map.clone();stone.map.wrapS=stone.map.wrapT=THREE.RepeatWrapping;stone.map.repeat.set(150,150);stone.map.needsUpdate=true;stone.color.set(0xb4b3ab);}});
  this.floor(BOUND*2+100,BOUND*2+100,0,0,stone,-.18);
  for(const x of GRID)for(const z of GRID)if(gridIntersectionAllowed(x,z))this.queue('Street_4WayIntersection',x,z,0,0,1,1,1,false,'road'+Math.floor(x/110)+','+Math.floor(z/110));
  const gap=STEP-24.66,n=Math.ceil(gap/6),seg=gap/n;
  for(const x of GRID)for(let i=0;i<GRID.length-1;i++)for(let k=0;k<n;k++){if(!gridLinkAllowed({x,z:GRID[i]},{x,z:GRID[i+1]}))continue;const z=GRID[i]+12.33+seg*(k+.5);this.queue('Street_4Lane',x,z,0,Math.PI/2,seg/6,1,1,false,'road'+Math.floor(x/110)+','+Math.floor(z/110));}
  for(const z of GRID)for(let i=0;i<GRID.length-1;i++)for(let k=0;k<n;k++){if(!gridLinkAllowed({x:GRID[i],z},{x:GRID[i+1],z}))continue;const x=GRID[i]+12.33+seg*(k+.5);this.queue('Street_4Lane',x,z,0,0,seg/6,1,1,false,'road'+Math.floor(x/110)+','+Math.floor(z/110));}
  this.roadMarkings();
  for(let i=0;i<GRID.length-1;i++)for(let j=0;j<GRID.length-1;j++){
   const cx=(GRID[i]+GRID[i+1])/2,cz=(GRID[j]+GRID[j+1])/2,sector=i+','+j;if(regionAt({x:cx,z:cz}))continue;const buffer=neighborhoodBuffer({x:cx,z:cz});const style=buffer<85?{types:['Building_Small_1','Building_Brownstone'],density:2,ground:0x8a9581,green:true}:districtStyle[districtAt({x:cx,z:cz})];const facility=([7,8,2,4].includes(i)&&j===({7:6,8:8,2:3,4:1})[i]);const park=(i*5+j*7)%13===0||style.green&&(i+j)%4===0;
   this.floor(47.8,47.8,cx,cz,this.groundMat(style.ground,stone,style.green),.012);
   const land=LANDSCAPES.find(q=>q.x===cx&&q.z===cz),review=j===10&&i>=1&&i<=3,facilityKind=({'6,7':'dmv','6,6':'market','5,5':'clinic','4,6':'cafe','5,8':'library','9,8':'repair','7,5':'lobby','3,6':'market','9,9':'warehouse'})[i+','+j]||null,suburban=['GARDEN DISTRICT','WESTFIELD'].includes(districtAt({x:cx,z:cz}));
   if(review){this.floor(47.8,47.8,cx,cz,this.groundMat(0x87938d,stone),.029);}
   else if(land){landscapeBlock(this,cx,cz,sector,stone,land.kind);}
   else if(facilityKind){interiorBlock(this,cx,cz,i,j,sector,stone,facilityKind);}
   else if(facility){this.bank(cx,cz,sector,GRID[i]);}
   else if(!park){
    const sides=style.density===2?[0,2]:style.density===3?[0,1,2]:[0,1,2,3];
    for(const side of sides){
     const a=side*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a),tx=dz,tz=-dx,off=(side%2===0?-1:1)*(style.density===4?7.4:3.5);
     const name=style.types[(i*5+j*3+side)%style.types.length],dim=this.assets.dimensions(name).size;let sy=1,s= Math.min(1.1,19.5/dim.x,17/dim.z);if(name==='Building_Midrise'&&(i+j)%3===0)sy=1.23;if(buffer<85)sy=Math.min(sy,(buffer<48?8.5:13)/(dim.y*s));
     let depth=dim.z*s,width=dim.x*s;const x=cx+dx*(23-depth/2)+tx*off,z=cz+dz*(23-depth/2)+tz*off;
     this.queue(name,x,z,.034,a,s,s*sy,s,true,sector);this.staticCollider(x,z,width*.91,depth*.91,dim.y*s*sy,a);
     const rw=Math.abs(Math.cos(a))>.5?width:depth,rd=Math.abs(Math.cos(a))>.5?depth:width;this.buildings.push({x,z,w:rw,d:rd,name});
     if(style.industrial){this.placeSized('wooden_crate_01',cx+tx*12,cz+tz*12,1.1,a,sector);this.placeSized('covered_car',cx+tx*6,cz+tz*6,1.6,a,sector);}
     else if((i+j+side)%3===0)this.placeSized('outdoor_table_chair_set_01',cx+dx*24+tx*12,cz+dz*24+tz*12,1.05,a,sector);
    }
    if(style.green){for(const [x,z] of [[-14,-12],[14,12],[0,0]])this.placeSized('tree_small_02',cx+x,cz+z,6+rng()*3,rng()*6.28,sector);}
   }else{
    this.floor(35,35,cx,cz,this.groundMat(0x78876b,stone,true),.025);
    this.floor(5,47,cx,cz,this.groundMat(0xa5a59b,stone),.039);this.floor(47,5,cx,cz,this.groundMat(0xa5a59b,stone),.04);
    for(let a of [-15,0,15])for(let b of [-15,0,15])if(a&&b){this.placeSized('tree_small_02',cx+a,cz+b,6+rng()*4,0,sector);this.placeSized('painted_wooden_bench',cx+a*.72,cz+b*.72,1.05,Math.atan2(a,b),sector);}
    this.placeSized('outdoor_table_chair_set_01',cx-9,cz+8,1.15,0,sector);this.placeSized('metal_trash_can',cx+10,cz+9,1.05,0,sector);
   }
   if(!review&&!land){const extras=['utility_box_01','utility_box_02','planter_box_03','trashbag','hand_truck','concrete_road_barrier','power_box_01','korean_public_payphone_01','exterior_aircon_unit','modular_street_seating'];const n=extras[(i*7+j*3)%extras.length];prop(this,n,cx+20,cz-20,.4,undefined,sector);}
   for(let side=0;side<4;side++){
    const a=side*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a),tx=dz,tz=-dx;
    for(let offset of [-17,17]){const x=cx+dx*25+tx*offset,z=cz+dz*25+tz*offset;this.placeSized('street_lamp_01',x,z,6.2,a,sector);this.lights.push({x,z});}
    const x=cx+dx*25+tx*6,z=cz+dz*25+tz*6;if((i+j+side)%2===0)this.placeSized('fire_hydrant',x,z,.88,a,sector);else this.placeSized('metal_trash_can',x,z,.93,a,sector);
    if(style.green&&side%2===0)this.placeSized('tree_small_02',cx+dx*23+tx*10,cz+dz*23+tz*10,5.7,a,sector);
    if(style.industrial&&side%2===1)this.placeSized('modular_chainlink_fence',cx+dx*20,cz+dz*20,2,a,sector);
    this.walkways.push([{x:cx+dx*24+tx*-19,z:cz+dz*24+tz*-19},{x:cx+dx*24+tx*19,z:cz+dz*24+tz*19}]);
   }
   if((i+j)%2===0)this.parked.push({x:GRID[i]+6.1,z:cz,yaw:0,id:['black-city-taxi','compact-cargo-van','matte-black-coupe','purple-sedan-car','executive-sedan'][(i+j*2)%5]});
  }
  buildResidential(this,stone);buildOutskirts(this,stone);this.showcase=new Showcase(this);this.showcase.build();
  // Actual district signs create visual landmarks at neighborhood entrances.
  for(const d of DISTRICTS){if(Math.abs(d.x)>380||Math.abs(d.z)>380||['WESTFIELD','GARDEN DISTRICT'].includes(d.name))continue;const p={x:nearGrid(d.x)+10.8,z:nearGrid(d.z)+12};this.sign(d.name,p.x,p.z,d.color);}
  for(const [x,z,w,d] of [[-BOUND,0,6,2*BOUND+24],[BOUND,0,6,2*BOUND+24],[0,-BOUND,2*BOUND+24,6],[0,BOUND,2*BOUND+24,6]])this.staticCollider(x,z,w,d,15);
  this.flush();return this;
 }
 bank(cx,cz,sector,roadX){
 const x=cx-7,z=cz,w=18,d=22,h=4.25;const facility={id:'bank-'+this.facilities.length,name:'CIVIC EXCHANGE',site:{x:roadX,z},entry:{x:x-w/2-.6,z},inside:{x:x+2.4,z},x,z,w,d};this.facilities.push(facility);
 // An actual walk-in branch built from the downloaded downtown kit, with an open entry, marble floor and separate collision walls.
 const floormat=new THREE.MeshStandardMaterial({color:0xd1cfc8,roughness:.45,metalness:0});const marble=this.assets.models.Building_Small_1.scene;marble.traverse(o=>{if(o.isMesh&&o.material.name?.includes('InteriorFloor')&&o.material.map){floormat.map=o.material.map.clone();floormat.map.wrapS=floormat.map.wrapT=THREE.RepeatWrapping;floormat.map.repeat.set(5,6);floormat.map.needsUpdate=true;floormat.color.set(0xe4e0d9);}});
 this.floor(w,d,x,z,floormat,.045);
 const wall=(a,b,length,rot,model='Brick_Plain_3')=>{let size=this.assets.dimensions(model).size,sx=length/Math.max(.2,size.x),sy=h/Math.max(.2,size.y),sz=Math.min(1,.38/Math.max(.05,size.z));this.queue(model,a,b,.045,rot,sx,sy,sz,true,sector);this.staticCollider(a,b,length,.35,h,rot);};
 wall(x+w/2,z,d,Math.PI/2);wall(x,z-d/2,w,0);wall(x,z+d/2,w,0);
 // Split the street-facing façade into glass bays and leave a continuous 4.6 m opening.
 wall(x-w/2,z-7.2,7.2,Math.PI/2,'Trim_FirstFloor_Window_001');wall(x-w/2,z+7.2,7.2,Math.PI/2,'Trim_FirstFloor_Window_001');
 // A reception line, customer seating and side office use real Poly Haven furniture.
 for(let k of [-5.8,0,5.8]){this.placeSized('metal_office_desk',x+5.65,z+k,1.05,-Math.PI/2,sector);this.staticCollider(x+5.65,z+k,1.3,2.4,1);}
 for(let k of [-7,7]){this.placeSized('painted_wooden_bench',x-3,z+k,1,0,sector);this.placeSized('metal_trash_can',x+7.6,z+k,.9,0,sector);}
 const roof=new THREE.Group(),roofMat=new THREE.MeshStandardMaterial({color:0x465052,roughness:.9});const g=new THREE.Mesh(new THREE.BoxGeometry(w+.55,.48,d+.55),roofMat);g.position.set(x,h+.25,z);roof.add(g);this.scene.add(roof);this.facilityRoofs.push({roof,x,z,w,d});
 // Real 4x4 roof units on the branch roof; simple cutaway permits third-person interior play.
 this.sign('CIVIC EXCHANGE',x-w/2-.36,z+4.8,'#b9ae8c',Math.PI/2,4.0);
 this.placeSized('tree_small_02',cx+12,cz-12,6,0,sector);this.placeSized('tree_small_02',cx+12,cz+12,6,0,sector);
 }
 sign(name,x,z,color,rotation=0,height=3.4){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;let c=canvas.getContext('2d');c.fillStyle='#142b32';c.fillRect(0,0,512,128);c.strokeStyle=color;c.lineWidth=12;c.strokeRect(6,6,500,116);c.font='bold 42px system-ui';c.textAlign='center';c.fillStyle='#edf4ef';c.fillText(name,256,80);let tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;let m=new THREE.Mesh(new THREE.PlaneGeometry(4.6,1.15),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));m.position.set(x,height,z);m.rotation.y=rotation;this.scene.add(m);let post=new THREE.Mesh(new THREE.CylinderGeometry(.065,.08,3.5,6),new THREE.MeshStandardMaterial({color:0x475555,roughness:.5}));post.position.set(x,1.75,z);this.scene.add(post);}
 roadMarkings(){const g=new THREE.PlaneGeometry(.14,3.6);g.rotateX(-Math.PI/2);const mat=new THREE.MeshStandardMaterial({color:0xe7ce8a,roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:-2});const mesh=new THREE.InstancedMesh(g,mat,GRID.length*(GRID.length-1)*6*2);let k=0;const m=new THREE.Object3D();for(const a of GRID)for(let j=0;j<GRID.length-1;j++)for(let l=0;l<6;l++){const b=GRID[j]+16+l*6.5;if(gridLinkAllowed({x:a,z:GRID[j]},{x:a,z:GRID[j+1]})){m.position.set(a,.036,b);m.rotation.y=0;m.updateMatrix();mesh.setMatrixAt(k++,m.matrix);}if(gridLinkAllowed({x:GRID[j],z:a},{x:GRID[j+1],z:a})){m.position.set(b,.036,a);m.rotation.y=Math.PI/2;m.updateMatrix();mesh.setMatrixAt(k++,m.matrix);}}mesh.count=k;mesh.computeBoundingSphere();this.scene.add(mesh);}
 placeSized(name,x,z,height,a,sector){if(!this.assets.models[name])return;const d=this.assets.dimensions(name).size;const s=height/Math.max(.1,d.y);this.queue(name,x,z,.025,a,s,s,s,true,sector);}
 template(name,center){const key=name+'|'+center;if(this.templates.has(key))return this.templates.get(key);const model=this.assets.get(name),b=this.assets.dimensions(name.replace(/_lod$/,'')).box,mid=b.getCenter(v(0,0,0)),off=new THREE.Matrix4();if(center)off.makeTranslation(-mid.x,-b.min.y,-mid.z);model.updateMatrixWorld(true);const parts=[];
 model.traverse(o=>{if(!o.isMesh)return;const mat=o.material;let material=mat;
 if((name.startsWith('Building_')&&!name.includes('Brownstone')&&!name.includes('Midrise')&&!name.includes('Works'))||name.startsWith('Street')||name.startsWith('Prop')){const k=mat.name;if(k){if(!this.materialPool.has(k)){mat.vertexColors=false;if(k.includes('Asphalt')){mat.roughness=.77;mat.metalness=0;mat.envMapIntensity=.22;}if(k.includes('Glass')){mat.depthWrite=false;mat.roughness=.24;}this.materialPool.set(k,mat);}material=this.materialPool.get(k);}}
 parts.push({geometry:o.geometry,material,local:off.clone().multiply(o.matrixWorld)});});
 this.templates.set(key,parts);return parts;
 }
 flush(){for(const b of this.batches.values()){const center=v(0,0,0),bounds=new THREE.Box3();for(const m of b.transforms){let p=v(0,0,0).setFromMatrixPosition(m);center.add(p);bounds.expandByPoint(p);}center.divideScalar(b.transforms.length);bounds.expandByScalar(20);this.chunks.push({...b,mid:center,bounds,building:/^Building|^Brick_|^Trim_|^Metal_FullWindow|house|bungalow/i.test(b.name),road:b.name.startsWith('Street')||b.name.startsWith('Sidewalk'),interior:b.cell.includes(':int'),gallery:b.cell.includes(':gallery'),group:null,lod:null});}this.batches.clear();for(const c of this.chunks)this.chunkIndex.add(c,c.mid.x,c.mid.z);}
 materialize(c,lod){if(c.group){this.scene.remove(c.group);for(const m of c.group.children)m.dispose?.();}const group=new THREE.Group(),n=c.name+(lod?'_lod':'');for(const p of this.template(n,c.center)){const m=new THREE.InstancedMesh(p.geometry,p.material,c.transforms.length);for(let i=0;i<c.transforms.length;i++)m.setMatrixAt(i,c.transforms[i].clone().multiply(p.local));m.computeBoundingSphere();m.receiveShadow=true;group.add(m);}this.scene.add(group);c.group=group;c.lod=lod;this.activeChunks.add(c);}
 closestDoor(p,r=3.5){return closestDoor(this,p,r);}
 toggleDoor(d,player){return toggleDoor(this,d,player);}
 update(pos,quality,dt=.09,velocity=null){this.lastPos={x:pos.x,z:pos.z};this.physicsStream.update(pos);this.showcase?.update(pos,quality,dt);updateNeighborhood(this,pos,dt);updateHouses(this,pos,quality);for(const f of this.facilityRoofs)f.roof.visible=dist(pos,f)<(quality==='low'?102:quality==='medium'?155:245)&&!(Math.abs(pos.x-f.x)<f.w/2+.15&&Math.abs(pos.z-f.z)<f.d/2+.15);const range=quality==='low'?88:quality==='medium'?135:225,p=v(pos.x,0,pos.z);const ahead=velocity?{x:pos.x+velocity.x*1.5,z:pos.z+velocity.z*1.5}:pos,candidates=new Set([...this.chunkIndex.around(pos,range+85),...this.chunkIndex.around(ahead,range+50),...this.activeChunks]);for(const c of candidates){const d=Math.min(dist(c.mid,pos),dist(c.mid,ahead)),rangeD=Math.min(c.bounds.distanceToPoint(p),Math.hypot(c.mid.x-ahead.x,c.mid.z-ahead.z)-20)-(c.group?14:0),low=quality==='low',med=quality==='medium';let draw;if(c.interior)draw=d<(low?24:med?38:55);else if(c.gallery)draw=d<(low?40:med?58:76);else if(c.building||c.road)draw=rangeD<(c.road?range+25:range);else draw=d<(low?49:med?85:145);if(!draw){if(c.group){this.scene.remove(c.group);for(const m of c.group.children)m.dispose?.();c.group=null;this.activeChunks.delete(c);}continue;}const lod=c.building&&!!this.assets.models[c.name+'_lod']&&d>(quality==='low'?30:quality==='medium'?60:103);if(!c.group||c.lod!==lod)this.materialize(c,lod);for(const m of c.group.children)m.castShadow=d<(quality==='low'?22:quality==='medium'?42:65)&&(c.building||/tree|street_lamp|fence|bench/i.test(c.name)||c.interior);}}
}
