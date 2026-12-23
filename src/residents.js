import {Person,Vehicle} from './actors.js?v=7';
import {dist,angle,wrap,terrainHeight,clamp} from './config.js?v=7';
import {roadRoute,lanePath,nearestRoad} from './roads.js?v=7';
import {people as avatars} from './assets.js?v=7';
const models=['priya_casual','arjun_smart','mei_casual','noah_smart','olivia_smart','sophia_formal','andre_casual','emma_casual','ethan_casual','aisha_formal','kenji_formal','carlos_casual','hannah_casual','marcus_formal'];
const names=['Priya Shah','Arjun Patel','Mei Lin','Noah Carter','Olivia Park','Sophia Diaz','Andre Brooks','Emma Foster','Ethan Wright','Aisha Brown','Kenji Tanaka','Carlos Reyes','Hannah Scott','Marcus Green','Maya Singh','Ravi Kumar','Lily Chen','Alex Reed','Zoe Price','Mia Lewis','Jordan Cole','Grace Young','Liam Bell','Amara King','Daniel Kim','Mateo Silva','Anna Moore','Leo Hall','Sana Khan','Isaac Clark'];
const ids=['purple-sedan-car','executive-sedan','matte-black-coupe','compact-cargo-van','black-city-taxi','green-sports-car'];
const copy=p=>({x:p.x,z:p.z}),way=(p,door=null)=>({...copy(p),door});
const unique=arr=>arr.filter((p,i)=>i===0||dist(p,arr[i-1])>.16||p.door);
function path(from,to){
 const a=nearestRoad(from),b=nearestRoad(to);const middle=roadRoute(a,b);if(middle.length<2)return unique([from,to]);const lane=lanePath(middle,1.65);return unique([from,...lane,to]);
}
const workNames={dmv:'Registration clerk',market:'Shop assistant',clinic:'Clinic worker',cafe:'Café staff',library:'Librarian',lobby:'Building concierge',repair:'Mechanic',warehouse:'Logistics worker'};
export class Residents{
 constructor(city,scene,assets,traffic){
  this.city=city;this.scene=scene;this.assets=assets;this.traffic=traffic;this.cycle=0;this.clock=0;
  const jobs=city.interiors.filter(f=>f.kind!=='house'),market=jobs.filter(j=>j.kind==='market'||j.kind==='cafe');
  this.list=city.residences.map((home,i)=>{
   const job=jobs[i%jobs.length],shop=market[(i*3+1)%market.length]||job,room=home.rooms[(i%3===0)?1:0],parking=this.parking(job,i);
   const r={i,name:i<names.length?names[i]:names[i%names.length].split(' ')[0]+' '+['Morgan','Garcia','Cooper','Miller','Santos','Bennett','Lee','Hayes','Fisher','Lopez','Sullivan','Ramos','Chen','West','Thomas','Baker','Hill','Davis','Cruz','Ward','Evans','Reed','Kim','Long','Flores','Gray','Nelson'][i-names.length],avatar:models[i%models.length],home,job,shop,room,carId:ids[i%ids.length],pos:copy(room.anchor),yaw:home.yaw,carPos:copy(home.parking),carYaw:home.yaw,workParking:parking,status:'At home',state:'home',timer:5+(i*7.93)%65,route:[],step:0,visual:null,car:null,clock:0,speed:0,stopped:0,visits:0,trips:0,activity:0,pendingDoor:null};
   home.resident=r;return r;
  });
 }
 parking(site,i){const road=nearestRoad(site.entry),dx=site.entry.x-road.x,dz=site.entry.z-road.z,len=Math.hypot(dx,dz)||1;let q={x:road.x+dx/len*5.65,z:road.z+dz/len*5.65};const offset=((i%4)-1.5)*6;return {x:q.x+Math.sin(road.yaw)*offset,z:q.z+Math.cos(road.yaw)*offset,yaw:road.yaw};}
 activeCars(){return this.list.filter(r=>r.car?.group.visible).map(r=>r.car);}
 nearest(pos,radius=3){return this.list.filter(r=>!r.state.startsWith('drive')&&!r.state.startsWith('park')&&dist(r.pos,pos)<radius).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];}
 info(r){return r.name+' · '+(workNames[r.job.kind]||'Resident')+' · '+r.status+' · '+r.home.name;}
 setState(r,state,status,route=[],timer=0){r.state=state;r.status=status;r.route=unique(route);r.step=0;r.timer=timer;r.stopped=0;}
 fromRoom(r){const room=r.room,h=r.home;return [way(room.anchor),way(room.door,room.door),way(room.hall),way(h.inside),way(h.frontDoor,h.frontDoor),way(h.entry),way(h.parking)];}
 toRoom(r){const room=r.room,h=r.home;return [way(h.entry),way(h.frontDoor,h.frontDoor),way(h.inside),way(room.hall),way(room.door,room.door),way(room.anchor)];}
 walkToSite(r,site){const door=site.doors?.find(d=>d.kind==='entry');return [way(site.entry),...(door?[way(door,door)]:[]),way({x:site.x-3.1,z:site.entry.z})];}
 walkFromSite(r,site,park){const door=site.doors?.find(d=>d.kind==='entry');return [...(door?[way(door,door)]:[]),way(site.entry),way(park)];}
 beginDrive(r,target,state,status){const dest=target;const near=nearestRoad(r.carPos),end=nearestRoad(dest);
  // Leave the drive in reverse, roll onto the connected street network, then pull into the destination's curb/drive.
  const route=path(r.carPos,dest);this.setState(r,state,status,route);r.inCar=true;r.speed=0;this.cycle++;
 }
 door(r,d,player){if(!d)return;if(!d.open){this.city.toggleDoor(d,{pos:{x:Infinity,z:Infinity}});}if(r.pendingDoor!==d){if(r.pendingDoor)r.closeDoor=r.pendingDoor;r.pendingDoor=d;}}
 walk(r,dt,player){
  const t=r.route[r.step];if(!t)return true;if(t.door&&dist(r.pos,t)<1.35)this.door(r,t.door,player);
  const d=dist(r.pos,t);if(d<.11){r.pos=copy(t);r.step++;return r.step>=r.route.length;}
  const a=angle(r.pos,t);r.yaw+=wrap(a-r.yaw)*Math.min(1,dt*7);
  const step=Math.min(d,dt*1.8);if(player.onFoot&&dist(r.pos,player.pos)<.72&&dist({x:r.pos.x+Math.sin(a)*step,z:r.pos.z+Math.cos(a)*step},player.pos)<dist(r.pos,player.pos))return false;
  r.pos.x+=Math.sin(a)*step;r.pos.z+=Math.cos(a)*step;
  return false;
 }
 drive(r,dt,player,race){
  const t=r.route[r.step];if(!t){r.inCar=false;r.speed=0;return true;}const d=dist(r.carPos,t);if(d<.24){r.carPos=copy(t);r.step++;return r.step>=r.route.length;}
  const a=angle(r.carPos,t),last=r.step>=r.route.length-1;let desired=last||r.step<2?3.8:11.3;
  const next={x:r.carPos.x+Math.sin(a)*Math.min(d,desired*dt),z:r.carPos.z+Math.cos(a)*Math.min(d,desired*dt)};
  const close=dist(player.pos,r.carPos)<95;
  if(close&&!race){
    const obs=[...this.traffic.cars.map(t=>t.car),...this.traffic.parked,player.car,...this.list.filter(x=>x!==r&&x.car?.group.visible).map(x=>x.car)];
    for(const ob of obs){if(!ob||ob===r.car)continue;const dd=dist(r.carPos,ob.pos),pred=dist(next,ob.pos);if(dd<7.2&&pred<dd-.001)desired=Math.min(desired,11*Math.max(0,(dd-3.7)/3.5));}
    if(player.onFoot&&dist(player.pos,r.carPos)<5.7&&dist(next,player.pos)<dist(r.carPos,player.pos))desired=Math.min(desired,Math.max(0,(dist(player.pos,r.carPos)-1.6)*3));
  }
  r.speed+=(desired-r.speed)*Math.min(1,dt*3);let n=Math.min(d,r.speed*dt);
  r.carPos.x+=Math.sin(a)*n;r.carPos.z+=Math.cos(a)*n;r.carYaw+=wrap(a-r.carYaw)*Math.min(1,dt*5.5);r.pos=copy(r.carPos);return false;
 }
 transition(r,player){
  switch(r.state){
   case'home':this.setState(r,'walkCar','Leaving home',this.fromRoom(r));break;
   case'walkCar':r.present=false;this.beginDrive(r,r.workParking,'driveWork','Driving to '+r.job.name);break;
   case'driveWork':r.inCar=false;r.pos=copy(r.carPos);r.visits++;r.trips++;this.setState(r,'walkWork','Arriving at work',this.walkToSite(r,r.job));break;
   case'walkWork':this.setState(r,'work','Working · '+workNames[r.job.kind],[],42+(r.i*13)%48);break;
   case'work':if(r.trips%2===1&&r.shop!==r.job)this.setState(r,'walkShopCar','Leaving for shops',this.walkFromSite(r,r.job,r.workParking));else this.setState(r,'walkReturnCar','Leaving work',this.walkFromSite(r,r.job,r.workParking));break;
   case'walkShopCar':r.shopParking=this.parking(r.shop,r.i+1);this.beginDrive(r,r.shopParking,'driveShop','Driving to '+r.shop.name);break;
   case'driveShop':r.inCar=false;r.pos=copy(r.carPos);this.setState(r,'walkShop','Entering '+r.shop.name,this.walkToSite(r,r.shop));break;
   case'walkShop':this.setState(r,'shop','Shopping · '+r.shop.name,[],22+r.i%16);break;
   case'shop':this.setState(r,'walkReturnCar','Heading home',this.walkFromSite(r,r.shop,r.shopParking));break;
   case'walkReturnCar':this.beginDrive(r,r.home.parking,'driveHome','Returning to '+r.home.name);break;
   case'driveHome':r.inCar=false;r.pos=copy(r.carPos);r.carYaw=r.home.parkingYaw;r.trips++;this.setState(r,'walkHome','Entering home',this.toRoom(r));break;
   case'walkHome':this.setState(r,'home','At home',[],35+(r.i*9)%65);break;
  }
 }
 update(dt,player,quality,active){
  this.clock+=dt;const range=quality==='low'?49:quality==='medium'?76:115,carRange=quality==='low'?82:quality==='medium'?125:166,race=active?.type==='RACE';
  for(const r of this.list){
   if(r.pendingDoor&&dist(r.pos,r.pendingDoor)>2.0){const d=r.pendingDoor;r.pendingDoor=null;if(d.open&&dist(player.pos,d)>2.1&&!this.list.some(x=>x!==r&&dist(x.pos,d)<1.65))this.city.toggleDoor(d,player);}
   if(r.closeDoor){const d=r.closeDoor;r.closeDoor=null;if(d.open&&dist(player.pos,d)>2.1&&!this.list.some(x=>dist(x.pos,d)<1.65))this.city.toggleDoor(d,player);}
   if(r.state.startsWith('walk')){if(this.walk(r,dt,player))this.transition(r,player);}
   else if(r.state.startsWith('drive')){if(this.drive(r,dt,player,race))this.transition(r,player);}
   else {r.timer-=dt;r.activity+=dt;if(r.timer<=0){if(r.state==='home'&&dist(r.pos,r.room.anchor)>.45)r.room=r.home.rooms.reduce((b,q)=>dist(q.anchor,r.pos)<dist(b.anchor,r.pos)?q:b,r.home.rooms[0]);this.transition(r,player);}}
   const carDist=dist(r.carPos,player.pos),personDist=dist(r.pos,player.pos),showCar=!race&&carDist<carRange,showPerson=!race&&!r.inCar&&personDist<range;
   if(carDist<carRange&& !r.car){r.car=new Vehicle(this.scene,this.assets,r.carId);r.car.place(r.carPos,r.carYaw);}
   if(r.car){if(carDist>carRange+32){r.car.dispose();r.car=null;}else {r.car.group.visible=showCar;if(showCar){r.car.enableCollision();r.car.place(r.carPos,r.carYaw);r.car.updateVisual(r.speed,0,dt);}else r.car.disableCollision();}}
   if(showPerson&&!r.visual){r.visual=new Person(this.scene,this.assets,this.assets.models[r.avatar]?r.avatar:avatars[r.i%avatars.length],r.pos,'resident');r.visual.group.rotation.y=r.yaw;r.visual.group.traverse(o=>{if(o.isMesh)o.castShadow=quality!=='low';});}
   if(r.visual){if(personDist>range+22){r.visual.dispose();r.visual=null;}else {r.visual.group.visible=showPerson;if(showPerson){r.visual.pos.set(r.pos.x,.035+terrainHeight(r.pos.x,r.pos.z),r.pos.z);r.visual.group.rotation.y=r.yaw;
    const neighbor=this.list.find(x=>x!==r&&!x.inCar&&!x.state.startsWith('walk')&&dist(x.pos,r.pos)<2.35);
    let action=r.greetUntil>this.clock?'wave':r.state.startsWith('walk')?'walk':neighbor&&r.state!=='home'?'talk':r.state==='work'?'think':r.state==='shop'?'phone':(r.i%3===0&&Math.floor(this.clock/8)%3===0?'phone':'idle');
    if(neighbor&&action==='talk'){r.visual.group.rotation.y=angle(r.pos,neighbor.pos);}
    r.visual.anim(action,action==='walk'?1.13:1);r.clock+=dt;if(r.clock>(personDist<15?.035:quality==='low'?.13:.07)){r.visual.update(r.clock);r.clock=0;}}}}
  }
 }
 stats(){return this.list.map(r=>({name:r.name,home:r.home.name,homeId:r.home.id,job:r.job.name,room:r.room.name,state:r.state,status:r.status,x:r.pos.x,z:r.pos.z,car:{...r.carPos},trips:r.trips,visits:r.visits,visible:!!r.visual?.group.visible,vehicleVisible:!!r.car?.group.visible,collider:!!r.car?.collision,step:r.step,route:r.route.length}));}
}
