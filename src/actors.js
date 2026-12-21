import {THREE,RAPIER} from '../assets/vendor/engine.js';
import {cars,GRID,START,BOUND,clamp,lerp,dist,angle,wrap,isRoad} from './config.js';
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),ease=(dt,k)=>1-Math.exp(-dt*k);
export class Vehicle{
 constructor(scene,assets,id,detail=false){this.scene=scene;this.assets=assets;this.id=id;this.detail=detail;this.group=new THREE.Group();this.visual=assets.normalized(id,id==='compact-cargo-van'?4.8:id==='black-city-taxi'?4.65:4.65);let size=this.visual.userData.size;if(size.x>size.z)this.visual.rotation.y=Math.PI/2;this.group.add(this.visual);scene.add(this.group);this.group.userData.vehicle=this;this.pos=this.group.position;this.yaw=0;this.speed=0;this.wheels=[];
 const root=this.visual.userData.root;if(id==='car-concept'){root.updateMatrixWorld(true);for(const name of ['WheelFrontL','WheelFrontR','WheelRearL','WheelRearR']){const node=root.getObjectByName(name);if(!node)continue;const box=new THREE.Box3().setFromObject(node),worldCenter=box.getCenter(v());const parent=node.parent,local=parent.worldToLocal(worldCenter.clone()),pivot=new THREE.Group();pivot.position.copy(local);parent.add(pivot);pivot.updateMatrixWorld(true);pivot.attach(node);this.wheels.push({pivot,front:name.includes('Front'),axis:size.x>size.z?'z':'x'});} }
 this.visual.traverse(o=>{if(o.isMesh){o.castShadow=detail;o.receiveShadow=true;if(detail&&o.material?.name?.startsWith('Paint')){o.material=o.material.clone();o.material.clearcoat=.95;o.material.roughness=.25;}}});
 if(detail){const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(48,48,7,48,48,46);grad.addColorStop(0,'#000a');grad.addColorStop(.65,'#0006');grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.2,6.0),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.8}));sh.position.y=.018;sh.rotation.x=-Math.PI/2;this.group.add(sh);this.shadow=sh;
  this.lamps=new THREE.Group();for(let x of [-.73,.73]){let l=new THREE.SpotLight(0xeff4ff,135,42,.39,.58,1.7);l.position.set(x,.55,2);l.target.position.set(x,-.35,22);this.lamps.add(l,l.target);}this.group.add(this.lamps);this.lamps.visible=false;
 }}
 place(p,yaw){this.pos.set(p.x,.035,p.z);this.yaw=yaw;this.group.rotation.y=yaw;}
 color(color){this.visual.traverse(o=>{if(o.isMesh&&o.material?.name?.startsWith('Paint')){o.material.color.set(color);}});}
 updateVisual(speed,steering,dt){this.speed=speed;this.group.rotation.y=this.yaw;for(const w of this.wheels){w.pivot.rotation[w.axis]+=speed*dt/.36;if(w.front)w.pivot.rotation.y=steering*.28;}if(this.detail){this.visual.rotation.z=lerp(this.visual.rotation.z,-steering*Math.min(Math.abs(speed)/22,1)*.036,ease(dt,6));}}
 dispose(){this.scene.remove(this.group);}
}
export class Person{
 constructor(scene,assets,id,pos,role='pedestrian'){this.scene=scene;this.assets=assets;this.id=id;this.group=assets.normalized(id,1.76,'height',true);this.group.position.set(pos.x,.035,pos.z);scene.add(this.group);this.pos=this.group.position;this.mix=new THREE.AnimationMixer(this.group.userData.root);this.actions={};for(const clip of assets.models[id].animations)this.actions[clip.name.toLowerCase()]=this.mix.clipAction(clip);this.current='';this.role=role;this.group.traverse(o=>{if(o.isMesh){o.castShadow=role==='player'||role==='passenger';o.receiveShadow=true;}});this.anim('idle');}
 anim(name,rate=1){const action=this.actions[name]||this.actions.idle;if(!action)return;if(this.current!==name){this.actions[this.current]?.fadeOut(.18);action.reset().fadeIn(.18).play();this.current=name;}action.setEffectiveTimeScale(rate);}
 move(t,speed,dt){const d=dist(this.pos,t);if(d<.15){this.anim('idle');return true;}const a=angle(this.pos,t);this.group.rotation.y+=wrap(a-this.group.rotation.y)*ease(dt,9);const n=Math.min(d,speed*dt);this.pos.x+=(t.x-this.pos.x)*n/d;this.pos.z+=(t.z-this.pos.z)*n/d;this.anim('walk',clamp(speed/1.3,.7,2.2));return d<.45;}
 update(dt){this.mix.update(dt);}
 dispose(){this.scene.remove(this.group);this.mix.stopAllAction();}
}
export class Player{
 constructor(scene,assets,physics,carDef){this.scene=scene;this.assets=assets;this.physics=physics;this.controller=physics.createCharacterController(.035);this.controller.setSlideEnabled(true);this.controller.setApplyImpulsesToDynamicBodies(false);this.body=physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(START.x,.72,START.z));this.collider=physics.createCollider(RAPIER.ColliderDesc.cuboid(.95,.65,2.12),this.body);this.velocity=v();this.car=null;this.walker=null;this.onFoot=false;this.condition=100;this.boost=100;this.cargo=100;this.driftScore=0;this.steer=0;this.lastImpact=0;this.setCar(carDef,START,START.yaw);}
 get pos(){return this.onFoot?this.walker.pos:this.car.pos;}get yaw(){return this.onFoot?this.walker.group.rotation.y:this.car.yaw;}
 setCar(def,p=this.car?.pos||START,yaw=this.car?.yaw??START.yaw){const where={x:p.x,z:p.z};if(this.car)this.car.dispose();this.carDef=def;this.car=new Vehicle(this.scene,this.assets,def.id,true);if(def.color)this.car.color(def.color);this.car.place(where,yaw);this.velocity.set(0,0,0);this.car.speed=0;this.syncBody(where,yaw);}
 syncBody(p,yaw){this.body.setTranslation({x:p.x,y:.72,z:p.z},true);this.body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true);}
 reset(def,p,yaw){if(this.walker){this.walker.dispose();this.walker=null;}this.onFoot=false;this.collider.setShape(new RAPIER.Cuboid(.95,.65,2.12));this.setCar(def,p,yaw);this.condition=this.boost=this.cargo=100;this.driftScore=0;}
 leave(){if(this.onFoot||Math.abs(this.car.speed)>2.2)return false;let a=this.car.yaw,p={x:this.car.pos.x+Math.cos(a)*2,z:this.car.pos.z-Math.sin(a)*2};this.car.speed=0;this.walker=new Person(this.scene,this.assets,'andre_casual',p,'player');this.walker.group.rotation.y=a;this.onFoot=true;this.collider.setShape(new RAPIER.Capsule(.45,.29));this.syncBody(p,a);return true;}
 enter(vehicle=null){if(!this.onFoot)return false;const target=vehicle||this.car;if(dist(this.walker.pos,target.pos)>4.3)return false;const pos={x:target.pos.x,z:target.pos.z},yaw=target.yaw;let id=target.id;if(vehicle&&vehicle!==this.car){vehicle.group.visible=false;this.setCar(cars.find(c=>c.id===id)||cars[0],pos,yaw);}this.walker.dispose();this.walker=null;this.onFoot=false;this.collider.setShape(new RAPIER.Cuboid(.95,.65,2.12));this.syncBody(this.car.pos,this.car.yaw);this.velocity.set(0,0,0);return true;}
 recover(){if(this.onFoot){this.walker.dispose();this.walker=null;this.onFoot=false;this.collider.setShape(new RAPIER.Cuboid(.95,.65,2.12));}const p=this.car.pos;let x=nearGrid(p.x),z=nearGrid(p.z);const target=Math.abs(p.x-x)<Math.abs(p.z-z)?{x,z:p.z}:{x:p.x,z};this.car.place(target,this.car.yaw);this.syncBody(target,this.car.yaw);this.velocity.set(0,0,0);this.car.speed=0;this.condition=Math.max(40,this.condition-5);}
 move(keys,dt,up,isBusy=false,fragile=false){this.lastImpact=0;const has=(...a)=>a.some(x=>keys.has(x)),forward=(has('KeyW','ArrowUp')?1:0)-(has('KeyS','ArrowDown')?1:0),turn=(has('KeyA','ArrowLeft')?1:0)-(has('KeyD','ArrowRight')?1:0);
 if(this.onFoot){let dir=this.walker.group.rotation.y;dir+=turn*dt*2.8;this.walker.group.rotation.y=dir;const speed=has('ShiftLeft','ShiftRight')?3.0:1.45;let movement=v(Math.sin(dir)*forward*speed*dt,0,Math.cos(dir)*forward*speed*dt);this.controller.computeColliderMovement(this.collider,{x:movement.x,y:0,z:movement.z});const m=this.controller.computedMovement();this.walker.pos.x+=m.x;this.walker.pos.z+=m.z;this.walker.anim(forward?'walk':'idle',speed/1.45);this.walker.update(dt);this.body.setNextKinematicTranslation({x:this.walker.pos.x,y:.72,z:this.walker.pos.z});return;}
 let car=this.car,def=this.carDef,road=isRoad(car.pos),hand=has('Space'),boosting=forward>0&&has('ShiftLeft','ShiftRight')&&this.boost>0&&!isBusy,top=def.top*(1+up[0]*.085)*(road?1:.62)*(this.condition<30?.7:1)+(boosting?13:0),acc=def.accel*(1+up[0]*.13)*(boosting?1.7:1);
 if(isBusy){car.speed*=Math.exp(-dt*4);}
 else if(forward>0)car.speed+=acc*dt;else if(forward<0)car.speed-=(car.speed>0?23:acc*.62)*dt;else car.speed*=Math.exp(-dt*(road?.47:.94));
 if(hand)car.speed*=Math.exp(-dt*1.35);car.speed=clamp(car.speed,-8.5,top);this.steer=lerp(this.steer,isBusy?0:turn,ease(dt,9));
 const grip=def.grip*(1+up[1]*.14)*(road?1:.7)*(hand?.40:1),steerRate=(.68+Math.min(Math.abs(car.speed)/7,1)*1.03)*(1-Math.min(Math.abs(car.speed)/100,.33))*grip;
 if(Math.abs(car.speed)>.23&&!isBusy)car.yaw+=this.steer*Math.sign(car.speed)*dt*steerRate;
 const aim=v(Math.sin(car.yaw)*car.speed,0,Math.cos(car.yaw)*car.speed);this.velocity.lerp(aim,ease(dt,hand?1.75:grip*10));const dp=this.velocity.clone().multiplyScalar(dt);
 this.body.setRotation({x:0,y:Math.sin(car.yaw/2),z:0,w:Math.cos(car.yaw/2)},true);
 this.controller.computeColliderMovement(this.collider,{x:dp.x,y:0,z:dp.z});const m=this.controller.computedMovement(),ratio=dp.length()>.002?Math.hypot(m.x,m.z)/dp.length():1;
 if(ratio<.83&&Math.abs(car.speed)>3.2){const impact=Math.abs(car.speed)*(1-ratio);this.lastImpact=impact;this.condition=clamp(this.condition-Math.min(18,impact*3.7)*dt/(def.armor*(1+up[2]*.22)),0,100);if(fragile)this.cargo=clamp(this.cargo-impact*dt*3.8,0,100);this.velocity.multiplyScalar(.63);car.speed*=Math.max(.2,ratio*.84);}
 car.pos.x+=m.x;car.pos.z+=m.z;this.body.setNextKinematicTranslation({x:car.pos.x,y:.72,z:car.pos.z});this.body.setNextKinematicRotation({x:0,y:Math.sin(car.yaw/2),z:0,w:Math.cos(car.yaw/2)});
 car.updateVisual(car.speed,this.steer,dt);this.boost=clamp(this.boost+dt*(boosting?-24:8.5),0,100);
 let slip=Math.abs(this.velocity.x*Math.cos(car.yaw)-this.velocity.z*Math.sin(car.yaw));if(hand&&Math.abs(car.speed)>7&&Math.abs(this.steer)>.2){this.driftScore+=dt*(5+slip*4+Math.abs(car.speed)*.45);if(fragile)this.cargo=clamp(this.cargo-dt*1.8,0,100);}
 }
}
export const linePath=pts=>new THREE.CatmullRomCurve3(pts.map(p=>v(p.x,0,p.z)),false,'centripetal');
export class Traffic{
 constructor(scene,assets,city){this.scene=scene;this.assets=assets;this.city=city;this.cars=[];this.parked=[];this.people=[];this.rivals=[];this.seed=12;}
 build(){const names=['black-city-taxi','compact-cargo-van','matte-black-coupe','green-sports-car','jdm-tuner-sports-car'];const G=GRID;
 // Closed traffic circuits. Lane offsets make opposing directions visibly separate.
 const paths=[
 [{x:G[0]+3,z:G[1]},{x:G[0]+3,z:G[4]},{x:G[4],z:G[4]-3},{x:G[4]-3,z:G[1]},{x:G[0],z:G[1]+3}],
 [{x:G[1],z:G[0]+3},{x:G[4],z:G[0]+3},{x:G[4]-3,z:G[3]},{x:G[1],z:G[3]-3},{x:G[1]+3,z:G[0]}],
 [{x:G[2]+3,z:G[0]},{x:G[2]+3,z:G[5]},{x:G[3],z:G[5]-3},{x:G[3]-3,z:G[0]},{x:G[2],z:G[0]+3}],
 [{x:G[0],z:G[2]+3},{x:G[5],z:G[2]+3},{x:G[5]-3,z:G[3]},{x:G[0],z:G[3]-3},{x:G[0]+3,z:G[2]}]];
 // Use a polyline with rounded corners, not a spline that sweeps through buildings.
 for(let i=0;i<18;i++){const path=paths[i%paths.length],route=this.pathSegments(path,true),car=new Vehicle(this.scene,this.assets,names[i%names.length]);let t=(i*47)%route.len;this.cars.push({car,route,t,speed:8+(i%5)*1.6,actual:0});this.positionTraffic(this.cars.at(-1),0);}
 for(const b of this.city.parked.slice(0,12)){let car=new Vehicle(this.scene,this.assets,b.id);car.place(b,b.yaw);this.parked.push(car);}
 const people=['andre_casual','emma_casual','ethan_casual','marcus_formal'];for(let i=0;i<28;i++){const path=this.city.walkways[(i*7+4)%this.city.walkways.length],u=(i*.163)%1,place={x:lerp(path[0].x,path[1].x,u),z:lerp(path[0].z,path[1].z,u)};let person=new Person(this.scene,this.assets,people[i%4],place);this.people.push({person,path,u,dir:i%2?1:-1,wait:(i%4)*.4,phone:i%6===0});}
 }
 pathSegments(pts,closed=false){let points=pts.map(p=>({x:p.x,z:p.z}));if(closed)points.push(points[0]);let segs=[],len=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],d=dist(a,b);if(d>.001){segs.push({a,b,start:len,d});len+=d;}}return{segs,len};}
 sample(route,t){t=clamp(t,0,route.len);const q=route.segs.find(s=>t<=s.start+s.d)||route.segs.at(-1);const u=clamp((t-q.start)/q.d,0,1);return {x:lerp(q.a.x,q.b.x,u),z:lerp(q.a.z,q.b.z,u),yaw:angle(q.a,q.b)};}
 positionTraffic(t,dt){let q=this.sample(t.route,t.t);t.car.pos.set(q.x,.035,q.z);t.car.yaw+=wrap(q.yaw-t.car.yaw)*(dt?ease(dt,7):1);t.car.updateVisual(t.actual||t.speed,0,dt);}
 update(dt,player,quality,active){for(const t of this.cars){const p=player.pos;let d=dist(t.car.pos,p),desired=t.speed;if(d<10){const ahead=this.sample(t.route,(t.t+4)%t.route.len);if(dist(ahead,p)<d+1.2)desired*=clamp((d-3.8)/6,.05,.75);}t.actual=lerp(t.actual,desired,ease(dt,3));t.t=(t.t+t.actual*dt)%t.route.len;this.positionTraffic(t,dt);
  t.car.group.visible=dist(t.car.pos,p)<(quality==='low'?75:quality==='medium'?110:160);if(!player.onFoot&&d<2.5&&Math.abs(player.car.speed)>3){player.condition=clamp(player.condition-dt*Math.min(Math.abs(player.car.speed)*.55,10),0,100);player.car.speed*=.94;player.velocity.multiplyScalar(.92);if(active?.type==='CARGO')player.cargo=Math.max(0,player.cargo-dt*4);}}
 for(const a of this.people){const person=a.person,d=dist(person.pos,player.pos),visible=d<(quality==='low'?68:quality==='medium'?105:160);person.group.visible=visible;if(!visible)continue;
  if(d<3.2){const away=angle(player.pos,person.pos);const step={x:person.pos.x+Math.sin(away)*1.6,z:person.pos.z+Math.cos(away)*1.6};person.move(step,1.3,dt);}
  else if(a.wait>0){a.wait-=dt;person.anim(a.phone?'phone':'idle');}
  else {const target=a.path[a.dir>0?1:0];if(person.move(target,1.15+(a.phone?.1:.24),dt)){a.dir*=-1;a.wait=.8+(a.phone?2:0);}}
  person.update(dt*(quality==='low'&&d>45?.5:1));}
 for(const p of this.parked)p.group.visible=!p.taken&&dist(p.pos,player.pos)<(quality==='low'?80:140);
 }
 startRivals(job){this.clearRivals();if(!['RACE','TAIL'].includes(job.type))return;const pts=[job.start,...job.route],r=this.pathSegments(pts);for(let i=0;i<(job.type==='RACE'?2:1);i++){const id=i===0?'jdm-tuner-sports-car':'green-sports-car',car=new Vehicle(this.scene,this.assets,id);const t=job.type==='TAIL'?16:i===0?1:0;let q=this.sample(r,t);car.place(q,q.yaw);car.pos.x+=i===0?-2.8:2.8;this.rivals.push({car,route:r,t,speed:job.type==='TAIL'?17:job.id==='first'?15.6:job.id==='night'?18.5:20+i,actual:0,lane:i===0?-2.4:2.4,done:false});}}
 updateRivals(dt){for(const t of this.rivals){if(t.done)continue;let q=this.sample(t.route,t.t),next=this.sample(t.route,Math.min(t.route.len,t.t+9)),turn=Math.abs(wrap(next.yaw-q.yaw)),desired=t.speed*(turn>.3?.49:1);t.actual=lerp(t.actual,desired,ease(dt,3));t.t+=t.actual*dt;if(t.t>=t.route.len){t.t=t.route.len;t.done=true;}q=this.sample(t.route,t.t);const lane=t.lane;t.car.pos.set(q.x+Math.cos(q.yaw)*lane,.035,q.z-Math.sin(q.yaw)*lane);t.car.yaw+=wrap(q.yaw-t.car.yaw)*ease(dt,6);t.car.updateVisual(t.actual,0,dt);}}
 clearRivals(){for(const r of this.rivals)r.car.dispose();this.rivals=[];}
}
