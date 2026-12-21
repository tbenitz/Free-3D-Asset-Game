const cell=(x,z,size)=>Math.floor(x/size)+','+Math.floor(z/size);
export class SpatialIndex{
 constructor(size=66){this.size=size;this.cells=new Map();}
 add(item,x,z){const k=cell(x,z,this.size);if(!this.cells.has(k))this.cells.set(k,new Set);this.cells.get(k).add(item);}
 around(pos,range){const out=new Set;for(let x=Math.floor((pos.x-range)/this.size);x<=Math.floor((pos.x+range)/this.size);x++)for(let z=Math.floor((pos.z-range)/this.size);z<=Math.floor((pos.z+range)/this.size);z++)for(const item of this.cells.get(x+','+z)||[])out.add(item);return out;}
}
export class PhysicsStream {
 constructor(physics,RAPIER){Object.assign(this,{physics,RAPIER,index:new SpatialIndex(48),active:new Set,total:0,last:null});}
 create(s){return this.physics.createCollider(this.RAPIER.ColliderDesc.cuboid(s.w/2,s.h/2,s.d/2).setTranslation(s.x,s.y+s.h/2,s.z).setRotation({x:0,y:Math.sin(s.a/2),z:0,w:Math.cos(s.a/2)}));}
 add(x,z,w,d,h,a,y){const s={x,z,w,d,h,a,y,collider:null};this.total++;if(Math.max(w,d)>120){s.collider=this.create(s);s.permanent=true;this.active.add(s);}else this.index.add(s,x,z);return s;}
 update(p,force=false){if(!force&&this.last&&Math.hypot(p.x-this.last.x,p.z-this.last.z)<8)return;this.last={x:p.x,z:p.z};const near=this.index.around(p,110);for(const s of this.active){if(!s.permanent&&Math.hypot(p.x-s.x,p.z-s.z)>136){this.physics.removeCollider(s.collider,true);s.collider=null;this.active.delete(s);}}for(const s of near){if(!s.collider&&Math.hypot(p.x-s.x,p.z-s.z)<110+Math.max(s.w,s.d)/2){s.collider=this.create(s);this.active.add(s);}}}
}
