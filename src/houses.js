import {homeChoices} from './places.js?v=7';
import {THREE} from '../assets/vendor/engine.js';
import {streets,neighborhoods,nearestRoad} from './roads.js?v=7';
import {dist,angle} from './config.js?v=7';
import {prop,landscapeBlock} from './neighborhood.js?v=7';
const M=(color,roughness=.85,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
const point=(x,z)=>({x,z});
const types=[
 {name:'Craftsman',w:12.6,d:13.4,wall:0xb9c4b3,brick:false,roof:0x727674,swap:false,extra:'Study',frontPorch:true},
 {name:'Brick Ranch',w:13.4,d:12.6,wall:0xc5b5a1,brick:true,roof:0x555957,swap:true,extra:'Guest bedroom',frontPorch:false},
 {name:'Coastal Cottage',w:11.8,d:13.6,wall:0xb3c6d0,brick:false,roof:0x646b71,swap:true,extra:'Study',frontPorch:true},
 {name:'Garden Bungalow',w:12.2,d:12.8,wall:0xd8c5a5,brick:false,roof:0x826f60,swap:false,extra:'Guest bedroom',frontPorch:false}
];
function material(assets,key,color,rough=.85,normal=.45){
 const maps=assets.houseTextures?.[key];return M(color,rough,maps?{map:maps.diff,normalMap:maps.normal,roughnessMap:maps.rough,aoMap:maps.ao,aoMapIntensity:.65,normalScale:new THREE.Vector2(normal,normal)}:{});
}
// Join structural surfaces by material; each house is a handful of draw calls.
class Batch{
 constructor(group){this.group=group;this.parts=new Map();}
 geom(geom,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){let g=geom.index?geom.toNonIndexed():geom;const pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,rot=new THREE.Euler(rx,ry,rz),v=new THREE.Vector3(),nn=new THREE.Vector3();let b=this.parts.get(mat);if(!b){b={p:[],n:[],u:[]};this.parts.set(mat,b);}
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);nn.fromBufferAttribute(n,i);let a,bv;if(Math.abs(nn.y)>.6){a=v.x;bv=v.z;}else if(Math.abs(nn.z)>.6){a=v.x;bv=v.y;}else{a=v.z;bv=v.y;}b.u.push(a*.65+x*.65,bv*.65+y*.65+z*.13);v.applyEuler(rot);nn.applyEuler(rot);b.p.push(v.x+x,v.y+y,v.z+z);b.n.push(nn.x,nn.y,nn.z);}g.dispose();if(g!==geom)geom.dispose();}
 box(w,h,d,mat,x,y,z,rx=0,ry=0,rz=0){if(Math.min(w,h,d)<.005)return;this.geom(new THREE.BoxGeometry(w,h,d),mat,x,y,z,rx,ry,rz);}
 end(){for(const [mat,b]of this.parts){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.computeBoundingSphere();const mesh=new THREE.Mesh(g,mat);mesh.castShadow=!mat.transparent;mesh.receiveShadow=true;this.group.add(mesh);}this.parts.clear();}
}
function ribbon(points,width,offset,mat,y,scene){
 const p=[],uv=[],indices=[];let d=0;for(let i=0;i<points.length;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)],q=points[i],len=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=(b.z-a.z)/len,nz=-(b.x-a.x)/len;if(i)d+=dist(q,points[i-1]);for(const side of [-1,1]){p.push(q.x+nx*(offset+side*width/2),y,q.z+nz*(offset+side*width/2));uv.push((side+1)*width*.22,d*.44);}if(i){const j=i*2;indices.push(j-2,j,j-1,j-1,j,j+1);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;scene.add(m);return m;
}
function roadDisc(city,p,r,mat){const g=new THREE.CircleGeometry(r,32);g.rotateX(-Math.PI/2);const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*r,a.getY(i)*r);const m=new THREE.Mesh(g,mat);m.position.set(p.x,.042,p.z);m.receiveShadow=true;city.scene.add(m);}
function buildRoads(city,mats,stone){
 // continuous grass at the edge of each residential precinct; no phantom grid streets
 for(const r of neighborhoods){const a=city.groundMat(0x648e53,stone,true).clone();a.color.set(0x597b43);if(a.map){a.map=a.map.clone();a.map.repeat.set((r.x1-r.x0)/4,(r.z1-r.z0)/4);}if(a.normalMap){a.normalMap=a.normalMap.clone();a.normalMap.repeat.set((r.x1-r.x0)/4,(r.z1-r.z0)/4);}city.floor(r.x1-r.x0-18,r.z1-r.z0-18,(r.x0+r.x1)/2,(r.z0+r.z1)/2,a,.011);}
 for(const s of streets){ribbon(s.points,s.width,0,mats.asphalt,.046,city.scene);for(const side of [-1,1]){ribbon(s.points,1.65,side*4.75,mats.concrete,.052,city.scene);ribbon(s.points,.17,side*3.92,mats.trim,.063,city.scene);}
 if(s.deadEnd){const q=s.points.at(-1);roadDisc(city,q,6.7,mats.concrete);roadDisc(city,q,5.35,mats.asphalt);}
 for(let i=5;i<s.points.length-3;i+=9){const q=s.points[i],t=s.points[i+1],yaw=angle(q,t),x=q.x+Math.cos(yaw)*6.4,z=q.z-Math.sin(yaw)*6.4;const safe=nearestRoad({x,z});if(safe.d>5.5){prop(city,'street_lamp_02',x,z,yaw,4.9);city.lights.push({x,z});}}
 }
}
function modelDoor(city,house,x,z,yaw,width,height,kind,model){
 const p=house.local(x,z),group=new THREE.Group(),a=city.assets.models[model]?model:'Door_1',dim=city.assets.dimensions(a),root=city.assets.get(a);
 root.position.set(-dim.center.x,-dim.box.min.y,-dim.center.z);const wrapper=new THREE.Group();wrapper.add(root);wrapper.scale.set(width/Math.max(.04,dim.size.x),height/Math.max(.05,dim.size.y),Math.min(1,.13/Math.max(.03,dim.size.z)));wrapper.position.x=kind==='garage'?0:width*.5;group.add(wrapper);
 const d={x:p.x,z:p.z,yaw:house.yaw+yaw,width,height,kind,model:a,houseDoor:true,base:.065,group,open:false,fraction:0,site:house,collider:null};
 const h=width/2;d.hingeX=p.x-Math.cos(d.yaw)*h;d.hingeZ=p.z+Math.sin(d.yaw)*h;group.position.set(kind==='garage'?p.x:d.hingeX,.065,kind==='garage'?p.z:d.hingeZ);group.rotation.y=d.yaw;group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});city.scene.add(group);d.collider=null;city.doors.push(d);house.doors.push(d);return d;
}
function buildHouse(city,lot,index,mats){
 const style=types[index%types.length],w=style.w,d=style.d,H=2.92,hw=w/2,hd=d/2,garageSide=index%2? -1:1,garageX=garageSide*(hw+1.85),garageW=3.5,garageD=6.45,yaw=lot.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
 const house={id:'home-'+index,kind:'house',layout:style.name,region:lot.street.region.id,name:(12+index*2)+' '+lot.street.name,street:lot.street.name,x:lot.x,z:lot.z,w:w+3.8,d,h:H,yaw,doors:[],rooms:[],site:{x:lot.road.x,z:lot.road.z},local:(x,z)=>({x:lot.x+c*x+s*z,z:lot.z-s*x+c*z}),toLocal:p=>({x:c*(p.x-lot.x)-s*(p.z-lot.z),z:s*(p.x-lot.x)+c*(p.z-lot.z)})};
 house.entry=house.local(0,-hd-1.15);house.inside=house.local(0,-hd+.9);house.parking=house.local(garageX,-hd-3.4);house.parkingYaw=yaw;house.driveway=nearestRoad(house.parking);house.front=house.local(0,-hd);house.counter=house.inside;
 const group=new THREE.Group(),roof=new THREE.Group(),inside=new THREE.Group(),outside=new THREE.Group();group.position.set(lot.x,0,lot.z);group.rotation.y=yaw;group.add(roof,inside,outside);city.scene.add(group);house.group=group;house.roof=roof;house.insideGroup=inside;
 const out=new Batch(outside),inter=new Batch(inside),top=new Batch(roof),wallMat=style.brick?mats.brick:mats.siding[index%types.length],paint=mats.paint[index%4],base=mats.base,trim=mats.trim,dark=mats.dark,wood=mats.wood,tile=mats.tile,roofMat=mats.roof[index%4],sector='home'+index+':int',yard='home'+index;
 const xy=house.local;
 const collider=(x,z,len,dep,h,rot=0,y=0)=>{const p=xy(x,z);return city.staticCollider(p.x,p.z,len,dep,h,yaw+rot,y);};
 // Wall local x-axis. The two thin inner faces provide painted drywall, while the outer face is photographed cladding.
 function wall(x,z,len,rot,openings=[],ext=false,h=H){
  const t=.19,axis=(u,v)=>({x:x+Math.cos(rot)*u+Math.sin(rot)*v,z:z-Math.sin(rot)*u+Math.cos(rot)*v});
  const section=(a,b,y0,y1,glass=false)=>{if(b-a<.025||y1-y0<.025)return;const p=axis((a+b)/2,0),m=glass?mats.glass:ext?wallMat:paint,bb=ext?out:inter;bb.box(b-a,y1-y0,glass?.075:t,m,p.x,(y1+y0)/2,p.z,0,rot);collider(p.x,p.z,b-a,glass?.09:t,y1-y0,rot,y0);
   if(!glass&&ext){const ip=axis((a+b)/2,Math.abs(x)>hw-.3?-.11:.11);inter.box(b-a,y1-y0,.024,paint,ip.x,(y1+y0)/2,ip.z,0,rot);}if(!glass&&y0<.08){for(const v of [-.12,.12]){const ip=axis((a+b)/2,v);inter.box(b-a,.11,.045,trim,ip.x,.12,ip.z,0,rot);}}};
  let cur=-len/2;for(const o of openings.sort((a,b)=>a.u-b.u)){let lo=o.u-o.width/2,hi=o.u+o.width/2;section(cur,lo,0,h);if(o.kind==='window'){const sill=o.sill??.93,head=o.head??2.23;section(lo,hi,0,sill);section(lo,hi,head,h);section(lo,hi,sill,head,true);const p=axis(o.u,0);for(const dy of [sill,head])out.box(o.width+.18,.105,.29,trim,p.x,dy,p.z,0,rot);for(const u of [lo,hi,o.u]){const pp=axis(u,0);out.box(.10,head-sill,.25,trim,pp.x,(sill+head)/2,pp.z,0,rot);}const p2=axis(o.u,.18);out.box(o.width+.22,.085,.28,trim,p2.x,sill-.062,p2.z,0,rot);}
   else{const height=o.height||2.19;section(lo,hi,height,h);const p=axis(o.u,0);const door=modelDoor(city,house,p.x,p.z,rot,o.width,height,o.kind,o.model||'Door_'+(1+index%3));o.door=door;for(const u of [lo,hi]){const pp=axis(u,0);(ext?out:inter).box(.11,height+.04,.28,trim,pp.x,height/2,pp.z,0,rot);} (ext?out:inter).box(o.width+.18,.11,.29,trim,p.x,height+.05,p.z,0,rot);}
   cur=hi;}section(cur,len/2,0,h);
 }
 const frontDoor={u:0,width:1.16,kind:'entry'};
 wall(0,-hd,w,0,[{u:-hw*.62,width:2.05,kind:'window'},frontDoor,{u:hw*.62,width:2.05,kind:'window'}],true);
 wall(0,hd,w,Math.PI,[{u:-hw*.60,width:1.6,kind:'window'},{u:hw*.60,width:1.6,kind:'window'}],true);
 wall(-hw,0,d,-Math.PI/2,[{u:-hd*.52,width:1.7,kind:'window'},{u:hd*.56,width:1.7,kind:'window'}],true);
 // Left/right flank windows and a smaller bathroom window.
 wall(hw,0,d,Math.PI/2,[{u:-hd*.61,width:1.35,kind:'window'},{u:hd*.53,width:1.45,kind:'window'}],true);
 // Four different plans: swapped social zones, variable main/rear division, dedicated study or guest room.
 const corridor=[1.05,1.20,.98,1.13][index%4],split=[-.85,1.02,.1,-.3][index%4],sideRoomW=hw-corridor-.19;
 const leftOpen=[{u:(-hd+split)/2,width:1.02,kind:'interior'},{u:(split+hd)/2,width:1.03,kind:'interior'}];
 const backSplit=split+(hd-split)*(index%4===3?.61:index%4===2?.42:.52);
 const rightOpen=[{u:-((-hd+split)/2),width:1.04,kind:'interior'},{u:-((split+backSplit)/2),width:1.02,kind:'interior'},{u:-((backSplit+hd)/2),width:1.02,kind:'interior'}];
 wall(-corridor,0,d, -Math.PI/2,leftOpen);
 wall(corridor,0,d, Math.PI/2,rightOpen);
 wall(-(hw+corridor)/2,split,hw-corridor,0,[]);
 wall((hw+corridor)/2,split,hw-corridor,0,[]);
 wall((hw+corridor)/2,backSplit,hw-corridor,0,[]);
 // floors maintain material scale across room layouts, instead of stretching a single texture
 const room=(name,side,z0,z1,doorOpening,mat)=>{
  const xx=side*(hw+corridor)/2,zz=(z0+z1)/2,dep=z1-z0;inter.box(sideRoomW,.07,dep-.12,mat,xx,.04,zz);const dp=doorOpening.door,q=xy(side*(corridor+.88),zz),hall=xy(0,zz);const rm={name,x:xx,z:zz,w:sideRoomW,d:dep,side,anchor:q,hall,door:dp};house.rooms.push(rm);return rm;
 };
 const socialLeft=room(style.swap?'Kitchen & dining':'Living room',-1,-hd,split,leftOpen[0],style.swap?tile:wood);
 const master=room('Primary bedroom',-1,split,hd,leftOpen[1],wood);
 // rightOpen is sorted in place by wall(); match actual door z locally, not array order
 const right=(z)=>rightOpen.reduce((best,o)=>Math.abs(-o.u-z)<Math.abs(-best.u-z)?o:best,rightOpen[0]);
 const socialRight=room(style.swap?'Living room':'Kitchen & dining',1,-hd,split,right((-hd+split)/2),style.swap?wood:tile);
 const rearBath=index%4===3;const bath=rearBath?room('Bathroom',1,backSplit,hd,right((backSplit+hd)/2),tile):room('Bathroom',1,split,backSplit,right((split+backSplit)/2),tile);
 const extra=rearBath?room(style.extra,1,split,backSplit,right((split+backSplit)/2),wood):room(style.extra,1,backSplit,hd,right((backSplit+hd)/2),wood);
 inter.box(2*corridor-.10,.07,d-.13,wood,0,.04,0);
 // Foundation and facade detailing
 out.box(w+.25,.20,d+.25,base,0,-.09,0);
 out.box(w+.24,.135,.18,trim,0,.23,-hd-.09);
 if(index%2===0){for(const x of [-hw*.62,hw*.62])for(const s of [-1,1]){out.box(.30,1.35,.08,dark,x+s*1.21,1.58,-hd-.135);for(let k=0;k<7;k++)out.box(.25,.025,.075,trim,x+s*1.21,1.0+k*.17,-hd-.176);}}
 out.box(.26,.31,.045,dark,1.0,1.55,-hd-.13);
 out.box(w+.24,.135,.18,trim,0,.23,hd+.09);
 for(const x of [-hw,hw])for(const z of [-hd,hd])out.box(.17,H,.18,trim,x,H/2,z);
 // Pitched roof with real tile material; gable triangles, fascia, overhang and gutters.
 const pitch=style.frontPorch?.42:.28,half=w/2+.48,rise=Math.tan(pitch)*half,roofLen=half/Math.cos(pitch),roofY=H+rise/2+.10;
 for(const side of [-1,1]){top.box(roofLen,.19,d+.94,roofMat,side*half/2,roofY,0,0,0,-side*pitch);top.box(.15,.19,d+1.05,dark,side*half,H+.05,0);top.box(.12,.18,d+1.05,trim,side*(half+.12),H-.05,0);}
 for(const z of [-hd-.02,hd+.02]){
  const shape=new THREE.Shape();shape.moveTo(-hw,0);shape.lineTo(0,rise);shape.lineTo(hw,0);shape.closePath();top.geom(new THREE.ShapeGeometry(shape),wallMat,0,H,z);if(z>0)top.geom(new THREE.ShapeGeometry(shape),wallMat,0,H,z+.01,0,Math.PI);
 }
 top.box(.22,.13,d+1.02,dark,0,H+rise+.12,0);
 if(index%3===1){top.box(.58,1.24,.64,mats.brick,-hw*.49,H+rise*.65,hd*.30);top.box(.71,.13,.76,dark,-hw*.49,H+rise*.65+.68,hd*.30);}
 // Porch, front steps, covered entry or low ranch stoop.
 out.box(style.frontPorch?4.7:2.8,.17,1.62,mats.concrete,0,.06,-hd-.77);
 if(style.frontPorch){top.box(4.9,.18,1.95,roofMat,0,2.75,-hd-.83,.09);for(const a of [-2.15,2.15])out.box(.18,2.65,.18,trim,a,1.35,-hd-1.43);}
 // Attached operating garage with a walkable bay, concrete floor, tools, and driveway.
 const gz=-hd+garageD/2,gh=2.63;wall(garageX,-hd,garageW,0,[{u:0,width:3.04,height:2.30,kind:'garage',model:'rollershutter_door'}],true,gh);
 wall(garageX,-hd+garageD,garageW,0,[],true,gh);wall(garageX+garageSide*garageW/2,gz,garageD,-Math.PI/2,[],true,gh);
 out.box(garageW,.09,garageD,mats.concrete,garageX,.03,gz);top.box(garageW+.49,.19,garageD+.46,roofMat,garageX,gh+.14,gz,0,0,-garageSide*.10);
 out.box(3.7,.065,6.25,mats.concrete,garageX,.033,-hd-3.05);
 out.box(1.25,.055,5.3,mats.concrete,0,.04,-hd-3.15);
 // Front garden, mail planter, a rear sitting area, exterior utilities and individual tree placements.
 const yardProp=(n,x,z,h,a=0)=>{const q=xy(x,z);if(nearestRoad(q).d>5.5)prop(city,n,q.x,q.z,yaw+a,h,yard);};
 yardProp('planter_box_02',-hw*.61,-hd-.55,.45);yardProp('planter_pot_clay',hw*.62,-hd-.7,.47);yardProp('shrub_02',hw*.83,-hd-1.1,.78);yardProp('shrub_03',-hw*.85,-hd-1.3,.72);
 yardProp('shrub_01',-garageSide*(hw+.9),hd-1.0,1.1);yardProp('tree_small_02',-garageSide*(hw+2),hd+1.8,6.2+(index%3)*.8);
 yardProp('wooden_picnic_table',0,hd+2.2,.9);
 // Established gardens: densely planted foundation bed and shade tree in the front setback.
 for(const side of [-1,1])for(let k=0;k<3;k++){const x=side*(2.0+k*1.15);yardProp(['shrub_01','shrub_02','shrub_04'][(index+k)%3],x,-hd-.78,.53+(k%2)*.23);}
 if(index%2===0){yardProp('tree_small_02',-garageSide*(hw+.8),-hd-2.2,5.8+(index%3)*.6);yardProp('painted_wooden_bench',-garageSide*hw*.62,hd+1.35,.95);}
 else{yardProp('garden_hose_wall_mounted_01',-garageSide*hw,-hd+1.1,.63,Math.PI/2);yardProp('planter_box_03',-garageSide*(hw+.8),-hd-1.8,.58);}
 // Dark foundation beds and concrete thresholds give house fronts a planted edge.
 for(const side of [-1,1])out.box(3.05,.055,1.05,mats.soil,side*3.13,.043,-hd-.7);
 yardProp('garden_gnome',-garageSide*(hw*.75),-hd-2.2,.39);
 const furniture=(n,x,z,ww,hh,dd,a=0,solid=true,y=.08)=>{
  if(!city.assets.models[n])return;const q=xy(x,z),size=city.assets.dimensions(n).size;const choices=homeChoices(n);if(choices){(house.customSlots??=[]).push({id:n,label:n.replaceAll('_',' '),x:q.x,z:q.z,w:ww,h:hh,d:dd,a:yaw+a,solid,y,choices});return;}city.queue(n,q.x,q.z,y,yaw+a,ww/Math.max(.03,size.x),hh/Math.max(.03,size.y),dd/Math.max(.03,size.z),true,sector);
  if(solid)city.staticCollider(q.x,q.z,ww*.89,dd*.88,Math.max(.4,hh*.92),yaw+a,y);
 };
 const furnishing=(rm)=>{
  const {x,z,w:rw,d:rd,side,name}=rm,edge=side*(hw-.65),front=z-rd/2+.64,rear=z+rd/2-.64;
  if(name==='Living room'){
   furniture('sofa_02',edge,z,2.35,.92,.83,-side*Math.PI/2);
   furniture('modern_coffee_table_01',x+side*.24,z,1.15,.47,.61,-side*Math.PI/2);
   furniture('area-rug',x,z,2.55,.019,2.9,0,false,.081);
   furniture('television_02',x-side*.77,rear,1.1,.68,.30,Math.PI,false,.63);
   furniture('drawer_cabinet',x-side*.75,rear,1.25,.54,.49,Math.PI);
   furniture('modern_arm_chair_01',edge,front,.9,.92,.82,-side*Math.PI/2);
   furniture('potted_plant_01',edge,rear,.43,.95,.46,0,false);if(rd>5.1)furniture('wooden_bookshelf_worn',x-side*.72,front,.89,1.86,.32,0);
  }else if(name==='Kitchen & dining'){
   furniture('white-top-freezer-refrigerator',edge,front,.76,1.88,.76,-side*Math.PI/2);
   furniture('electric_stove',edge,front+1.07,.72,.90,.65,-side*Math.PI/2);
   furniture('modern_wooden_cabinet',edge,z+.55,1.45,.91,.61,-side*Math.PI/2);
   furniture('stainless-steel-kitchen-sink',edge,z+.55,.66,.20,.51,-side*Math.PI/2,false,.94);
   furniture('vintage_microwave',edge,z+1.19,.49,.31,.37,-side*Math.PI/2,false,.96);
   furniture('dining_table',x-side*.48,rear-1.13,1.30,.75,.82,0);
   for(const q of [-1,1])furniture('dining_chair_02',x-side*.48,rear-1.13+q*.83,.51,.89,.54,q===1?Math.PI:0);
  }else if(name==='Bathroom'){
   furniture('white-porcelain-toilet',edge,front,.46,.83,.68,-side*Math.PI/2);
   furniture('wooden-bathroom-vanity',edge,rear,.88,.91,.53,-side*Math.PI/2);
   furniture('modern-freestanding-bathtub',x+.05,z,1.55,.61,.74,Math.PI/2);
   inter.box(.76,.61,.035,mats.mirror,edge-.40,1.61,rear,0,Math.PI/2);
  }else if(name==='Study'){
   furniture('metal_office_desk',edge,z,1.25,.76,.58,-side*Math.PI/2);
   furniture('dining_chair_02',edge-.98,z,.55,.90,.57,side*Math.PI/2);
   furniture('wooden_bookshelf_worn',edge,front,.83,1.91,.36,-side*Math.PI/2);
   furniture('potted_plant_02',edge,rear,.42,.82,.42,0,false);
  }else{
   const bed=name==='Primary bedroom'?1.72:1.30,model=city.assets.models['double-bed-with-headboard']?'double-bed-with-headboard':'old_bed_frame';
   furniture(model,edge-side*.43,z,bed,.93,2.05,-side*Math.PI/2);
   furniture('drawer_cabinet',edge,rear,.76,.70,.45,-side*Math.PI/2);
   furniture('bedroom-wardrobe',edge,front,.91,1.87,.56,-side*Math.PI/2);
   furniture('area-rug',x-side*.3,z,1.8,.021,2.21,0,false,.079);
  }
  // Small practical fixtures add character to rooms while leaving their doorway paths clear.
  furniture('modern_ceiling_lamp_01',x,z,.40,.23,.40,0,false,H-.26);
 };
 for(const rm of house.rooms)furnishing(rm);
 furniture('metal_tool_chest',garageX+garageSide*.98,gz+1.85,.88,1.04,.46,0);furniture('steel_frame_shelves_01',garageX- garageSide*.88,gz+2.62,1.0,1.8,.39,0);
 // A low warm ceiling, exposed only while the player is outside; the third-person camera sees the rooms through the cutaway.
 top.box(w,.10,d,mats.ceiling,0,H-.01,0);out.end();inter.end();top.end();
 house.frontDoor=frontDoor.door;house.garageDoor=house.doors.find(q=>q.kind==='garage');
 city.residences.push(house);city.interiors.push(house);city.buildings.push({x:house.x,z:house.z,w:w*.9,d:d*.9,name:house.name,interior:true});
 return house;
}
export function buildResidential(city,stone){
 city.residences=[];
 const a=city.assets,mats={siding:types.map(t=>material(a,'weathered_plank_siding',t.wall,.87,.43)),brick:material(a,'brick_wall_02',0xbda798,.91,.55),roof:types.map(t=>material(a,'grey_roof_tiles',t.roof,.86,.62)),paint:[0xe8dfcd,0xd6decf,0xd4e1e7,0xe7d5bc].map(c=>M(c,.94,{normalMap:a.houseTextures?.white_plaster_02?.normal,roughnessMap:a.houseTextures?.white_plaster_02?.rough,aoMap:a.houseTextures?.white_plaster_02?.ao,aoMapIntensity:.4,normalScale:new THREE.Vector2(.075,.075)})),wood:material(a,'oak_wood_planks',0xe4c59f,.78,.4),tile:material(a,'interior_tiles',0xe5e2db,.65,.28),asphalt:material(a,'clean_asphalt',0x8c9190,.91,.32),concrete:material(a,'white_plaster_02',0xa6aba5,.94,.19),trim:M(0xece7dc),dark:M(0x4a5050,.72),base:M(0xb2afa3),ceiling:M(0xf4eee4),soil:M(0x685849,.99),glass:M(0x8fadbc,.17,{metalness:.2,transparent:true,opacity:.43,depthWrite:false}),mirror:M(0xc5d9db,.11,{metalness:.83})};
 mats.asphalt.side=mats.concrete.side=mats.trim.side=THREE.DoubleSide;
 buildRoads(city,mats,stone);
 // Lake is preserved as a dedicated neighborhood park, not a buildable lot.
 landscapeBlock(city,198,-264,'garden-lake',stone,'lake');
 const lots=[];
 for(const st of streets){
  let accum=0,last=-50;
  for(let i=2;i<st.points.length-2;i++){const q=st.points[i],pr=st.points[i-1],next=st.points[i+1];accum+=dist(q,pr);if(accum-last<22.5)continue;
   const tangent=angle(pr,next);
   let added=false;for(const side of [-1,1]){const yaw=tangent+side*Math.PI/2,offset=15.1,lot={x:q.x+Math.sin(yaw)*offset,z:q.z+Math.cos(yaw)*offset,yaw,road:q,street:st},r=st.region;
    if(lot.x<r.x0+13||lot.x>r.x1-13||lot.z<r.z0+13||lot.z>r.z1-13||dist(lot,{x:198,z:-264})<33)continue;
    if(nearestRoad(lot).d<12.1||lots.some(p=>dist(p,lot)<19.8))continue;
    // Check footprint corners, including the garage, against every nearby road.
    const check=[[-9,-6],[9,-6],[-9,6],[9,6]],co=Math.cos(yaw),si=Math.sin(yaw);
    if(check.some(([u,v])=>{const p=point(lot.x+co*u+si*v,lot.z-si*u+co*v);const road=nearestRoad(p);return road.d<road.width/2+1.35;}))continue;
    lots.push(lot);added=true;
   }if(added)last=accum;
  }
 }
 for(let i=0;i<lots.length;i++)buildHouse(city,lots[i],i,mats);
 // landscaped pocket spaces along street edges and a true walkway graph for nonresident pedestrians
 for(const st of streets){for(let i=4;i<st.points.length-3;i+=8){const p=st.points[i],t=angle(st.points[i-1],st.points[i+1]);for(const side of [-1,1]){const q=point(p.x+Math.cos(t)*side*7.4,p.z-Math.sin(t)*side*7.4);if(nearestRoad(q).d>6.3&&!city.residences.some(h=>dist(q,h)<10)&&dist(q,{x:198,z:-264})>27){prop(city,'tree_small_02',q.x,q.z,t,5.4+(i%4)*.65);if(i%3===1)prop(city,'painted_wooden_bench',q.x+Math.sin(t)*2.1,q.z+Math.cos(t)*2.1,t,1.0);}}}}
 for(const st of streets){for(let i=3;i<st.points.length-4;i+=5){const a=st.points[i],b=st.points[i+3],t=angle(a,b);for(const side of [-1,1]){const pos=(q)=>point(q.x+Math.cos(t)*side*4.7,q.z-Math.sin(t)*side*4.7);city.walkways.push([pos(a),pos(b)]);}}}
 for(const r of neighborhoods){const a=r.arrival;city.sign(r.name,a.x+(r.id==='westfield'?7:8),a.z+(r.id==='westfield'?12:8),r.color,0,2.3);}
 return city.residences;
}
export function updateHouses(city,p,quality){
 const reach=quality==='low'?94:quality==='medium'?151:210;
 for(const h of city.residences||[]){const d=dist(h,p),q=h.toLocal(p),inside=Math.abs(q.x)<(h.w-3.8)/2+.12&&Math.abs(q.z)<h.d/2+.12;
 h.group.visible=d<reach;h.roof.visible=true;h.insideGroup.visible=d<38;
 for(const c of h.group.children)for(const m of c.children)m.castShadow=d<(quality==='low'?18:quality==='medium'?38:60)&&!m.material.transparent;
 }
}
