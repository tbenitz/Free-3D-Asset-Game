import {THREE,RAPIER} from '../assets/vendor/engine.js';
import {GRID,BOUND,STEP,dist,nearGrid,clamp} from './config.js';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);const rng=(()=>{let s=24681;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;}})();
export class City{
 constructor(scene,assets,physics){this.scene=scene;this.assets=assets;this.physics=physics;this.batches=new Map();this.chunks=[];this.buildings=[];this.walkways=[];this.parked=[];this.lights=[];this.materialPool=new Map();}
 staticCollider(x,z,w,d,height=5,angle=0){return this.physics.createCollider(RAPIER.ColliderDesc.cuboid(w/2,height/2,d/2).setTranslation(x,height/2,z).setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)}));}
 queue(name,x,z,y=0,a=0,sx=1,sy=sx,sz=sx,center=false,sector=null){const cell=sector&&(sector.startsWith('road')||name.startsWith('Building'))?sector:Math.floor((x+198)/132)+','+Math.floor((z+198)/132);const key=name+'|'+cell+'|'+center;let b=this.batches.get(key);if(!b){b={name,cell,center,transforms:[]};this.batches.set(key,b);}const obj=new THREE.Object3D();obj.position.set(x,y,z);obj.rotation.y=a;obj.scale.set(sx,sy,sz);obj.updateMatrix();b.transforms.push(obj.matrix.clone());}
 floor(w,h,x,z,mat,y=-.17){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;this.scene.add(m);return m;}
 build(){
  const stone=new THREE.MeshStandardMaterial({color:0x777a78,roughness:.94,metalness:0});const src=this.assets.models.Street_4Lane.scene;src.traverse(o=>{if(o.isMesh&&o.material.name?.includes('Trim_MetalConcrete')){if(o.material.map){stone.map=o.material.map.clone();stone.map.wrapS=stone.map.wrapT=THREE.RepeatWrapping;stone.map.repeat.set(80,80);stone.map.needsUpdate=true;stone.color.set(0xc0beb5);}}});
  this.floor(390,390,0,0,stone);
  for(const x of GRID)for(const z of GRID)this.queue('Street_4WayIntersection',x,z,0,0,1,1,1,false,'road'+Math.floor(x/100)+','+Math.floor(z/100));
  // Actual kit road meshes integrate pavement, gutter, lane paint and kerbs. Fill between intersection ends precisely.
  const gap=STEP-24.66,n=Math.ceil(gap/6),seg=gap/n;
  for(const x of GRID)for(let i=0;i<GRID.length-1;i++)for(let k=0;k<n;k++){const z=GRID[i]+12.33+seg*(k+.5);this.queue('Street_4Lane',x,z,0,Math.PI/2,seg/6,1,1,false,'road'+Math.floor(x/100)+','+Math.floor(z/100));}
  for(const z of GRID)for(let i=0;i<GRID.length-1;i++)for(let k=0;k<n;k++){const x=GRID[i]+12.33+seg*(k+.5);this.queue('Street_4Lane',x,z,0,0,seg/6,1,1,false,'road'+Math.floor(x/100)+','+Math.floor(z/100));}
  this.roadMarkings();
  const types=['Building_Small_1','Building_Medium_2_001','Building_Large_2'];
  // Dense perimeter blocks assembled using the artist's prebuilt detailed buildings.
  for(let i=0;i<GRID.length-1;i++)for(let j=0;j<GRID.length-1;j++){
   let cx=(GRID[i]+GRID[i+1])/2,cz=(GRID[j]+GRID[j+1])/2,park=(i===1&&j===1)||(i===3&&j===3),sector=i+','+j;
   this.floor(47.8,47.8,cx,cz,stone,.012);
   if(!park){
    for(let side=0;side<4;side++){
     const a=side*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a),tx=dz,tz=-dx,off=(side%2===0?-1:1)*6.5;
     let name=types[(i*5+j*3+side)%3],dim=this.assets.dimensions(name).size,scale=name==='Building_Large_2'?.88:1,depth=dim.z*scale,width=dim.x*scale;
     let x=cx+dx*(23-depth/2)+tx*off,z=cz+dz*(23-depth/2)+tz*off;
     this.queue(name,x,z,.03,a,scale,scale,scale,true,sector);
     const rotW=Math.abs(Math.cos(a))>.5?width:depth,rotD=Math.abs(Math.cos(a))>.5?depth:width;
     this.staticCollider(x,z,width*.91,depth*.91,dim.y*scale,a);
     this.buildings.push({x,z,w:rotW,d:rotD,name});
    }
    // One small infill building in selected blocks, set back in the court rather than overlapping roads.
    if((i+j)%3===0){let name='Building_Small_1',d=this.assets.dimensions(name).size,s=.68;this.queue(name,cx,cz,.04,Math.PI/2,s,s,s,true,sector);this.staticCollider(cx,cz,d.x*s*.9,d.z*s*.9,d.y*s,Math.PI/2);this.buildings.push({x:cx,z:cz,w:d.z*s,d:d.x*s,name});}
   }else{
    // A real city plaza: paved grid, planters, glTF trees and street furniture.
    const mat=new THREE.MeshStandardMaterial({color:0x69786d,roughness:.95});
    this.floor(32,32,cx,cz,mat,.023);
    for(let a of [-14,0,14])for(let b of [-14,0,14])if(a||b){this.placeSized('tree_small_02',cx+a,cz+b,5+rng()*2,0,sector);this.queue('Prop_Planter_Single',cx+a,cz+b,.06,rng()*6.28,1,1,1,true,sector);}
   }
   for(let side=0;side<4;side++){
    const a=side*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a),tx=dz,tz=-dx;
    for(let offset of [-17,17]){
     const x=cx+dx*25+tx*offset,z=cz+dz*25+tz*offset;this.placeSized('street_lamp_01',x,z,6.2,a,sector);this.lights.push({x,z});
     if((i+j+side)%2===0)this.queue('Prop_Bollard',x+tx*1.4,z+tz*1.4,.02,a,1,1,1,true,sector);
    }
    const q1={x:cx+dx*23+tx*-20,z:cz+dz*23+tz*-20},q2={x:cx+dx*23+tx*20,z:cz+dz*23+tz*20};this.walkways.push([q1,q2]);
   }
   if((i+j)%2===0)this.parked.push({x:GRID[i]+6.1,z:cz,yaw:0,id:(i+j)%3===0?'black-city-taxi':(i+j)%3===1?'compact-cargo-van':'matte-black-coupe'});
  }
  // Boundary beyond the outer curb. The surrounding skyline uses the same real architectural kit.
  for(let i=0;i<GRID.length-1;i++){const c=(GRID[i]+GRID[i+1])/2;for(const [x,z,a]of [[-184,c,Math.PI/2],[184,c,-Math.PI/2],[c,-184,0],[c,184,Math.PI]]){let nm=types[i%3],d=this.assets.dimensions(nm).size;this.queue(nm,x,z,.04,a,1.1,1.1,1.1,true,'sky'+i);}}
  for(const [x,z,w,d] of [[-185,0,6,390],[185,0,6,390],[0,-185,390,6],[0,185,390,6]])this.staticCollider(x,z,w,d,10);
  this.flush();return this;
 }
 roadMarkings(){const g=new THREE.PlaneGeometry(.14,3.6);g.rotateX(-Math.PI/2);const mat=new THREE.MeshStandardMaterial({color:0xe7ce8a,roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:-2});const mesh=new THREE.InstancedMesh(g,mat,6*5*6*2);let k=0;const m=new THREE.Object3D();for(const a of GRID)for(let j=0;j<5;j++)for(let l=0;l<6;l++){const b=GRID[j]+16+l*6.5;m.position.set(a,.036,b);m.rotation.y=0;m.updateMatrix();mesh.setMatrixAt(k++,m.matrix);m.position.set(b,.036,a);m.rotation.y=Math.PI/2;m.updateMatrix();mesh.setMatrixAt(k++,m.matrix);}mesh.count=k;mesh.computeBoundingSphere();this.scene.add(mesh);}
 placeSized(name,x,z,height,a,sector){const d=this.assets.dimensions(name).size;const s=height/d.y;this.queue(name,x,z,.02,a,s,s,s,true,sector);}
 flush(){for(const b of this.batches.values()){for(const lod of b.name.startsWith('Building')?[false,true]:[false]){
   const model=this.assets.get(b.name+(lod?'_lod':'')),box=new THREE.Box3().setFromObject(this.assets.get(b.name)),center=box.getCenter(v(0,0,0));model.updateMatrixWorld(true);const off=new THREE.Matrix4();if(b.center)off.makeTranslation(-center.x,-box.min.y,-center.z);
   const group=new THREE.Group();group.name=b.name+' @ '+b.cell;let allCenter=v(0,0,0);const chunkBox=new THREE.Box3();
   for(const mat of b.transforms){const q=new THREE.Vector3().setFromMatrixPosition(mat);allCenter.add(q);chunkBox.expandByPoint(q);}allCenter.divideScalar(b.transforms.length);
   model.traverse(o=>{if(!o.isMesh)return;const mat=o.material;let material=mat;
    // Reuse the pack's identical named PBR materials and texture objects between modules.
    if(b.name.startsWith('Building')||b.name.startsWith('Street')||b.name.startsWith('Prop')||b.name.startsWith('Sidewalk')){const k=mat.name;if(k){if(!this.materialPool.has(k)){mat.vertexColors=false;mat.needsUpdate=true;if(k.includes('Asphalt')){mat.roughness=.77;mat.metalness=0;mat.envMapIntensity=.22;}if(k.includes('Glass')){mat.depthWrite=false;mat.roughness=.24;mat.envMapIntensity=1.1;}this.materialPool.set(k,mat);}material=this.materialPool.get(k);}}
    const m=new THREE.InstancedMesh(o.geometry,material,b.transforms.length);const local=off.clone().multiply(o.matrixWorld);for(let i=0;i<b.transforms.length;i++)m.setMatrixAt(i,b.transforms[i].clone().multiply(local));
    m.computeBoundingSphere();m.receiveShadow=true;m.castShadow=b.name.startsWith('Building')||b.name==='street_lamp_01';group.add(m);
   });
   this.scene.add(group);chunkBox.expandByScalar(22);this.chunks.push({group,center:allCenter,bounds:chunkBox,lod,road:b.name.startsWith('Street'),kind:b.name.startsWith('Building')?'building':b.name});
  }}this.batches.clear();
 }
 update(pos,quality){const range=quality==='low'?95:quality==='medium'?150:245;for(const c of this.chunks){const d=dist(c.center,pos),rangeD=c.bounds.distanceToPoint(v(pos.x,0,pos.z));const detailed=d<(quality==='low'?48:quality==='medium'?82:128);c.group.visible=rangeD<(c.road?range+40:range) && (c.kind!=='building'||c.lod!==detailed);for(const m of c.group.children)if(m.isMesh)m.castShadow=quality!=='low'&&d<(quality==='high'?65:38)&&(c.kind==='building'||c.kind==='street_lamp_01');}}
}
