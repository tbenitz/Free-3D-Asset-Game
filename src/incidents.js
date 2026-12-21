import {THREE} from '../assets/vendor/engine.js';
import {Person,Vehicle} from './actors.js?v=5';
import {GRID,BOUND,dist,angle,wrap,clamp,nearGrid,routeTo,districtAt} from './config.js?v=5';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const types=[
 {id:'bank',title:'Vault alarm',contact:'dispatch',crime:true,desc:'A crew has triggered an alarm at a fictional bank. Intercept the crew, or seize the marked loot and take over the run.',reward:1250,loot:2400,suspects:3},
 {id:'shop',title:'Market robbery',contact:'dispatch',crime:true,desc:'A shop alarm is active. A crew is preparing to flee with stolen goods.',reward:650,loot:1100,suspects:2},
 {id:'cargo',title:'Cargo hijack',contact:'dispatch',crime:true,desc:'A stolen delivery is being loaded into a waiting van. Stop the crew or recover the marked cargo for yourself.',reward:900,loot:1550,suspects:2},
 {id:'auto',title:'Stolen vehicle',contact:'dispatch',crime:true,desc:'A theft crew has taken a car and is trying to make a getaway.',reward:850,loot:1450,suspects:2},
 {id:'rescue',title:'Roadside rescue',contact:'lena',crime:false,desc:'A stranded resident needs help. Reach the scene, exit your vehicle and bring them to safety.',reward:410,loot:0,suspects:0},
 {id:'parcel',title:'Lost delivery',contact:'lena',crime:false,desc:'Recover a missing parcel and drop it off at the marked destination.',reward:480,loot:0,suspects:0},
 {id:'medical',title:'Emergency assistance',contact:'lena',crime:false,desc:'A resident needs assistance. Respond to the scene and escort them to the waiting emergency vehicle.',reward:570,loot:0,suspects:0}
];
const contacts=[
 ['dispatch','D','City Dispatch','Emergency response and public safety','#4b94c8'],
 ['mara','M','Mara Vale','Underground opportunities','#a969b1'],
 ['lena','L','Lena Park','Neighborhood assistance','#539987'],
 ['racer','R','Reed Torres','Racing and time trials','#d28e5b'],
 ['jules','J','Jules Flores','Deliveries and transport','#899cbd'],
 ['garage','G','Southline Customs','Garage and upgrades','#b19a70']
];
export const incidentTypes=types,contactList=contacts;
const rand=(a,b)=>a+Math.random()*(b-a);const choose=a=>a[Math.floor(Math.random()*a.length)];
const pos=(x,z)=>({x,z});const same=(a,b)=>dist(a,b)<.2;
export class IncidentSystem{
 constructor({scene,assets,player,traffic,city,profile,notify,message,save,sound,complete}){Object.assign(this,{scene,assets,player,traffic,city,profile,notify,message,save,sound,complete});this.events=[];this.active=null;this.tickSpawn=0;this.id=0;this.cooldown=0;this.health=100;this.wanted=0;this.pursuers=[];this.sirenClock=0;this.started=false;this.fx=[];this.lastEvent=null;this.autonomousResolved=0;}
 start(){if(this.started)return;this.started=true;this.spawn('shop',{x:-33,z:98});this.spawn('bank',{x:99,z:33});this.spawn('rescue',{x:-99,z:99});this.message('racer','Reed here. The streets are open — I have fresh events on the phone.');this.message('mara','Want a different path? I can alert you when a rival crew is working a score.');this.message('jules','I have deliveries ready whenever you want them.');this.message('garage','Your garage is open. Win events, build reputation and upgrade your rides.');}
 spawn(type=null,at=null,silent=false){
  const def=typeof type==='string'?types.find(t=>t.id===type)||choose(types):choose(types),p=this.player.pos;
  let x,z;if(at){x=at.x;z=at.z;}else{
   const valid=GRID.flatMap(x=>GRID.map(z=>({x,z}))).filter(q=>{const d=dist(q,p);return d>55&&d<260&&this.events.every(e=>e.done||dist(q,e.site)>50)});let q=choose(valid.length?valid:GRID.flatMap(x=>GRID.map(z=>({x,z}))));x=q.x;z=q.z;
  }
  let facility=null;if(def.id==='bank'&&this.city?.facilities.length){const free=this.city.facilities.filter(f=>!this.events.some(e=>!e.done&&e.facility===f));const options=free.length?free:this.city.facilities;facility=options.slice().sort((a,b)=>dist(a.site,at||p)-dist(b.site,at||p))[0];x=facility.site.x;z=facility.site.z-10;}if(def.id==='shop'){const shop=this.city.interiors?.find(f=>f.kind==='market'&&!this.events.some(e=>!e.done&&e.facility===f));if(shop&&dist(shop.site,p)<250){facility=shop;x=facility.site.x;z=facility.site.z-10;}}
 const site=pos(x,z+10),street=pos(x+3,z+15),e={id:++this.id,def,site,street,facility,origin:pos(x,z),area:districtAt(site),age:0,time:190+Math.random()*65,phase:'scene',done:false,actors:[],vehicle:null,loot:null,marker:null,materialized:false,choice:null,status:'LIVE',progress:0,approach:false,takedowns:0,health:100};
  this.events.push(e);if(!silent){this.message(def.contact,def.title+' reported in '+e.area.toLowerCase()+'. Open the phone to respond.',e.id);if(def.crime)this.message('mara','Another crew is making a move in '+e.area.toLowerCase()+'. Take the score if you want it.',e.id);this.notify((def.crime?'🚨  ':'')+def.title.toUpperCase()+' · '+e.area+' · P: PHONE');this.sound(def.crime?'alert':'message');}
  return e;
 }
 list(contact){return this.events.filter(e=>!e.done&&(contact==='mara'?e.def.crime:contact==='dispatch'?e.def.crime:contact==='lena'?!e.def.crime:false));}
 choose(id,choice){const e=this.events.find(e=>e.id===id&&!e.done);if(!e)return false;if(this.active&&this.active!==e)this.release(this.active,false);e.choice=choice;e.time=Math.max(e.time,175);e.status='TRACKED';this.active=e;this.health=100;
 if(choice==='law'){this.profile.role='patrol';this.message('dispatch','Acknowledged. Secure the suspects and recover the marked property. Nonlethal captures earn the best reward.');}
 else if(choice==='outlaw'){this.profile.role='outlaw';this.message('mara','You have the location. Claim the marked loot, then lose the response vehicles and reach the handoff.');}
 else{this.profile.role='civilian';this.message('lena','Thanks for taking the call. Reach the marked site and help out.');}
 this.notify(e.def.title.toUpperCase()+' · '+e.area);this.save();return true;}
 markerFor(e){if(e.marker)return;const g=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:e.def.crime?0xff705d:0x8befbf,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide});let ring=new THREE.Mesh(new THREE.RingGeometry(3.4,3.75,32),mat);ring.rotation.x=-Math.PI/2;ring.position.y=.09;g.add(ring);let b=new THREE.Mesh(new THREE.OctahedronGeometry(.65),mat);b.position.y=4.4;g.add(b);g.position.set(e.site.x,0,e.site.z);this.scene.add(g);e.marker=g;}
 materialize(e){if(e.materialized)return;e.materialized=true;this.markerFor(e);
  if(e.def.crime){
   const ids=['carlos_casual','ethan_casual','kenji_formal','andre_casual'];e.vehicle=new Vehicle(this.scene,this.assets,e.def.id==='auto'?'purple-sedan-car':'compact-cargo-van');e.vehicle.place(e.street,0);
   for(let i=0;i<e.def.suspects;i++){const person=new Person(this.scene,this.assets,ids[(e.id+i)%ids.length],e.facility?pos(e.facility.inside.x-2.3+i*.7,e.facility.inside.z-3+i*2.7):pos(e.site.x+7.5+i*.6,e.site.z+1.5+i*2),'suspect');person.anim('walk');e.actors.push({person,kind:'suspect',hp:100,secured:false,dead:false,goal:pos(e.street.x+1.4,e.street.z+i*.6),state:'working',clock:0});}
   e.victim=new Person(this.scene,this.assets,choose(['aisha_formal','hannah_casual','marcus_formal','emma_casual']),(e.facility?pos(e.facility.entry.x-1.3,e.facility.entry.z-3.5):pos(e.site.x+8,e.site.z-3.5)),'victim');e.victim.anim('phone');
   this.makeLoot(e,e.facility?pos(e.facility.inside.x+1.3,e.facility.inside.z+2):pos(e.site.x+6.5,e.site.z+1));
   e.police=new Vehicle(this.scene,this.assets,'black-and-white-police-car');const start=pos(nearGrid(e.site.x),clamp(nearGrid(e.site.z)-62,GRID[0],GRID.at(-1)));e.police.place(start,angle(start,e.street));e.police.group.visible=false;e.police.disableCollision();e.responders=[];e.policeRoute=null;e.responseState='dispatched';e.responseClock=0;e.witnessClock=0;
  }else{
   e.victim=new Person(this.scene,this.assets,choose(['aisha_formal','hannah_casual','marcus_formal','emma_casual']),pos(e.site.x+6.5,e.site.z+2),'victim');e.victim.anim('wave');
   if(e.def.id==='parcel')this.makeLoot(e,pos(e.site.x+6.5,e.site.z+2));
   else{e.vehicle=new Vehicle(this.scene,this.assets,e.def.id==='medical'?'box-ambulance-truck':'purple-sedan-car');e.vehicle.place(pos(e.street.x,e.street.z+3),Math.PI);}
  }
 }
 makeLoot(e,p){if(e.loot)this.scene.remove(e.loot);const g=new THREE.Group();const crate=this.assets.normalized('wooden_crate_01',.6);g.add(crate);const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.25),new THREE.MeshBasicMaterial({color:0xffd27a}));gem.position.y=1.0;g.add(gem);g.position.set(p.x,.03,p.z);this.scene.add(g);e.loot=g;e.lootPos=g.position;}
 release(e,done=true){if(!e)return;if(e.marker)this.scene.remove(e.marker);if(e.loot)this.scene.remove(e.loot);for(const a of e.actors)a.person.dispose();e.vehicle?.dispose();e.police?.dispose();for(const a of e.responders||[])a.person.dispose();e.responders=[];e.victim?.dispose();e.marker=e.vehicle=e.police=e.victim=e.loot=null;e.actors=[];e.materialized=false;if(done){e.done=true;e.status='CLOSED';}else{e.choice=null;e.status='LIVE';}if(this.active===e)this.active=null;}
 abandon(){if(this.active){this.release(this.active,false);this.notify('Incident tracking cancelled');}this.clearPursuit();this.wanted=0;this.health=100;}
 get target(){const e=this.active;if(!e)return null;if(e.phase==='handoff')return e.handoff;if(e.phase==='escort')return e.escort;if(e.phase==='getaway'&&e.vehicle)return e.vehicle.pos;
 const live=e.actors.find(a=>!a.secured);if(e.approach&&e.def.crime&&live&&this.player.onFoot){if(e.facility&&Math.abs(this.player.pos.x-e.facility.x)>e.facility.w/2+.15)return e.facility.entry;return live.person.pos;}if(e.approach&&e.loot&&!e.claimed&&e.actors.every(a=>a.secured))return e.loot.position;return e.site;}
 get tracked(){return this.active;}
 objective(){const e=this.active;if(!e)return null;const count=e.actors.filter(a=>a.secured).length,total=e.def.suspects;
 if(e.phase==='handoff')return {title:'Deliver the score',desc:this.wanted?'Lose the response units, then reach the handoff.':'Drive to the handoff with the recovered loot.',stage:'ESCAPE',progress:1-(e.escape||0)/16};
 if(e.phase==='escort')return {title:'Complete the assistance',desc:'Reach the marked destination and press E while stopped.',stage:'DELIVERY',progress:.72};
 if(e.phase==='getaway')return {title:'Intercept the getaway',desc:'Drive within 10 m of the getaway vehicle and keep close for 4 seconds.',stage:Math.floor(e.progress||0)+'/4s',progress:(e.progress||0)/4};
 if(!e.approach)return {title:e.def.title,desc:e.facility?'Reach the building. Park, unlock the entry with E if closed, and go inside.':'Reach the live incident. Stop nearby and exit your vehicle (E).',stage:'RESPOND',progress:.12};
 if(!e.def.crime)return {title:e.def.title,desc:e.def.id==='parcel'?'Approach the marked parcel and press E to collect.':'Approach the resident and press E to assist.',stage:'ASSIST',progress:.4};
 if(count<total)return {title:e.def.title,desc:e.facility&&this.player.onFoot&&this.player.pos.x<e.facility.entry.x?'Enter the bank through the open front entrance.':e.choice==='law'?'Equip a stun tool (1) or sidearm (2); click to use it. F stuns. E secures a downed suspect.':'On foot: 1 stun / 2 sidearm, click to fire. F stuns; X quick-fire. E secures.',stage:count+'/'+total+' SECURED',progress:.25+.45*(count/total)};
 return {title:e.def.title,desc:e.choice==='law'?'Approach the marked recovered property and press E.':'Secure the marked loot with E; response units will arrive.',stage:'RECOVER',progress:.82};}
 info(){const e=this.active;if(!e)return null;return {...this.objective(),time:e.time,choice:e.choice,health:this.health,wanted:this.wanted};}
 nearestActor(e,requireDown=false,requireLive=false){if(!e?.materialized)return null;let best=null,bd=Infinity;for(const a of e.actors){if(a.secured||(requireDown&&!a.person.down)||(requireLive&&a.person.down))continue;const d=dist(a.person.pos,this.player.pos);if(d<bd){best=a;bd=d;}}return best?{a:best,d:bd}:null;}
 prompt(){const e=this.active;if(!e)return null;const p=this.player;if(e.phase==='handoff'&&dist(p.pos,e.handoff)<10)return ['Handoff point',this.wanted?'Lose the response units first':'Stop and press E to deliver'];if(e.phase==='escort'&&dist(p.pos,e.escort)<10)return ['Complete assistance','Stop and press E'];
 if(!p.onFoot&&dist(p.pos,e.site)<22&&Math.abs(p.car.speed)<2.2&&e.phase!=='getaway')return ['Exit vehicle','Press E to respond on foot'];
 if(p.onFoot){const q=this.nearestActor(e,true);if(q&&q.d<3.1)return ['Secure suspect','Press E'];if(e.loot&&!e.claimed&&dist(e.loot.position,p.pos)<3.8&&e.actors.every(a=>a.secured))return ['Recover property','Press E'];if(!e.def.crime&&e.victim&&dist(e.victim.pos,p.pos)<3.5&&!e.claimed)return ['Assist resident','Press E'];const a=this.nearestActor(e);if(a&&a.d<18)return ['Hostile nearby','1 stun · 2 sidearm · click to use'];}
 return null;}
 interact(){const e=this.active,p=this.player;if(!e)return false;
 if(e.phase==='handoff'&&dist(p.pos,e.handoff)<10&&(p.onFoot||Math.abs(p.car.speed)<2.2)){if(this.wanted){this.notify('Response units still searching. Lose them first.');return true;}this.finish(e,true);return true;}
 if(e.phase==='escort'&&dist(p.pos,e.escort)<10&&(p.onFoot||Math.abs(p.car.speed)<2.2)){this.finish(e,true);return true;}
 if(!p.onFoot)return false;
 if(!e.materialized)return false;if(dist(p.pos,e.site)<34)e.approach=true;if(!e.approach)return false;
 const a=this.nearestActor(e,true);if(a&&a.d<3.6){a.a.secured=true;a.a.person.group.visible=false;this.notify(a.a.dead?'Hostile neutralized':'Suspect secured');e.takedowns++;this.sound('secure');return true;}
 if(e.loot&&!e.claimed&&dist(e.loot.position,p.pos)<4.2&&e.actors.every(a=>a.secured)){e.claimed=true;this.scene.remove(e.loot);e.loot=null;this.sound('secure');
  if(e.choice==='law'){this.finish(e,true);return true;}
  this.handoff(e);return true;
 }
 if(!e.def.crime&&e.victim&&!e.claimed&&dist(e.victim.pos,p.pos)<3.8){e.claimed=true;e.victim.anim('talk');this.notify('Resident assisted');this.sound('secure');if(e.def.id==='medical'){e.victim.dispose();e.victim=null;this.finish(e,true);}else this.escort(e);return true;}
 return false;}
 attack(lethal=false,targetIndex=null){let e=this.active;if(!e||!e.def.crime||!e.approach||!this.player.onFoot||this.cooldown>0)return false;let q=targetIndex!==null&&e.actors[targetIndex]&&!e.actors[targetIndex].secured&&!e.actors[targetIndex].person.down?{a:e.actors[targetIndex],d:dist(e.actors[targetIndex].person.pos,this.player.pos)}:this.nearestActor(e,false,true);if(!q||q.d>(lethal?19:14)||q.a.person.down)return false;const a=q.a;this.cooldown=lethal?.37:.8;a.hp-=lethal?60:52;this.effect(this.player.pos,a.person.pos,lethal?0xffc98c:0x70dfff);this.sound(lethal?'shot':'stun');if(lethal){e.lethal=(e.lethal||0)+1;const switched=e.choice==='law';this.profile.role='outlaw';e.choice='outlaw';this.wanted=Math.max(this.wanted,2);if(switched)this.notify('Lethal force changes this run to the outlaw path.');}if(a.hp<=0){a.dead=lethal;a.person.downed();this.notify(lethal?'HOSTILE DOWN · E to secure':'SUSPECT STUNNED · E to secure');}else{a.person.anim('argue');}return true;}
 effect(a,b,color){const g=new THREE.BufferGeometry().setFromPoints([V(a.x,1.3,a.z),V(b.x,1.3,b.z)]);const line=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.9}));this.scene.add(line);this.fx.push({line,life:.1});}
 escort(e){if(e.victim){e.victim.dispose();e.victim=null;}e.phase='escort';const p=e.origin;const x=nearGrid(clamp(p.x+(p.x>0?-66:66),GRID[0],GRID.at(-1))),z=nearGrid(clamp(p.z-66,GRID[0],GRID.at(-1)));e.escort=pos(x,z);this.notify('ASSISTANCE · Head to the new destination');}
 handoff(e){if(!e.def.crime){this.escort(e);return;}e.phase='handoff';e.escape=16;this.wanted=e.def.id==='bank'?3:2;const p=e.origin;const x=nearGrid(clamp(p.x+(p.x>=0?-132:132),GRID[0],GRID.at(-1))),z=nearGrid(clamp(p.z+(p.z>=0?-132:132),GRID[0],GRID.at(-1)));e.handoff=pos(x,z);e.time=Math.max(e.time,105);this.spawnPursuit(e);this.notify('SCORE CLAIMED · Lose response units and reach the handoff');this.message('mara','You have the score. Make the marked handoff after the search ends.');}
 spawnPursuit(e){this.clearPursuit();for(let i=0;i<this.wanted;i++){const p=this.player.pos,q=pos(nearGrid(p.x),nearGrid(p.z)+(i%2?36:-36));let car=new Vehicle(this.scene,this.assets,'black-and-white-police-car');car.place(q,angle(q,p));this.pursuers.push({car,speed:0,blocked:0});}}
 clearPursuit(){for(const a of this.pursuers)a.car.dispose();this.pursuers=[];}
 pursuit(dt,e){if(!this.wanted||!e)return;let nearest=999;for(const a of this.pursuers){let p=this.player.pos,car=a.car;const path=routeTo(car.pos,p),q=path.find((q,i)=>i>0&&dist(car.pos,q)>5)||p,yaw=angle(car.pos,q),turn=wrap(yaw-car.yaw);car.yaw+=clamp(turn,-dt*2,dt*2);const d=dist(car.pos,p);nearest=Math.min(nearest,d);a.speed+=(clamp(d*1.5,0,21)-a.speed)*Math.min(1,dt*1.8);let v=a.speed*Math.max(.28,1-Math.abs(turn));car.pos.x+=Math.sin(car.yaw)*v*dt;car.pos.z+=Math.cos(car.yaw)*v*dt;car.updateVisual(v,turn,dt);if(d<3.5){this.health=clamp(this.health-dt*7,0,100);if(!this.player.onFoot)this.player.car.speed*=.99;}}
 if(e.phase==='handoff'){e.escape=clamp((e.escape??16)+(nearest>36?-dt:dt*.11),0,16);if(e.escape<.02){this.wanted=0;this.clearPursuit();this.notify('SEARCH CLEARED · Reach your handoff');}}
 }
 finish(e,win){if(!e||e.done)return;let reward=0,rep=0,bonus=0;if(win){const lawful=e.choice==='law'||!e.def.crime;reward=lawful?e.def.reward:e.def.loot;bonus=lawful&&e.def.crime?Math.round(e.def.reward*.25):0;reward+=bonus;rep=lawful?10:12;this.profile.money+=reward;this.profile.rep+=rep;if(lawful)this.profile.law=(this.profile.law||0)+rep;else this.profile.crew=(this.profile.crew||0)+rep;this.profile.incidents=(this.profile.incidents||0)+1;this.profile.loot=(this.profile.loot||0)+(lawful?0:1);this.save();}
 this.lastEvent={title:e.def.title,win,reward,rep,choice:e.choice};this.clearPursuit();this.wanted=0;this.health=100;this.release(e,true);this.sound(win?'secure':'alert');this.complete(this.lastEvent);}
 autoClose(e,reason){if(e.done)return;this.autonomousResolved++;e.status=reason;this.message('dispatch',e.def.title+' · '+reason+' in '+e.area.toLowerCase()+'.',e.id);this.release(e,true);}
 moveResponseCar(e,dt,target){const car=e.police;if(!car)return false;e.responseClock=(e.responseClock||0)+dt;
  if(!e.policeRoute||e.responseClock>2.8||dist(e.policeRoute.at(-1),target)>8){e.policeRoute=routeTo(car.pos,target);e.responseClock=0;e.policeIndex=1;}
  let q=e.policeRoute[e.policeIndex]||target,dd=dist(car.pos,q);if(dd<2){e.policeIndex++;q=e.policeRoute[e.policeIndex]||target;dd=dist(car.pos,q);}
  let yaw=angle(car.pos,q),turn=wrap(yaw-car.yaw);car.yaw+=clamp(turn,-dt*3,dt*3);let amount=Math.min(dd,(Math.abs(turn)>.7?5:14)*dt);car.pos.x+=(q.x-car.pos.x)*amount/Math.max(.001,dd);car.pos.z+=(q.z-car.pos.z)*amount/Math.max(.001,dd);car.updateVisual(amount/dt,turn,dt);return dist(car.pos,target)<3.5;}
 disembarkResponse(e){if(e.responders?.length)return;for(let i=0;i<2;i++){const id=i===0?'marcus_formal':'aisha_formal',off=new Person(this.scene,this.assets,id,pos(e.police.pos.x+2.5+i*.8,e.police.pos.z-2.5+i*.9),'officer');off.anim('idle');e.responders.push({person:off,clock:0,state:'approach',target:null});}e.responseState='on scene';}
 autoRespond(e,dt,active,close){if(!e.def.crime||!e.police)return;const delay=active?65:12;if(e.age<delay)return;
  if(!e.police.group.visible&&close){e.police.group.visible=true;e.police.enableCollision();}
  if(e.phase==='getaway'){
   if(e.responders?.length){for(const a of e.responders)a.person.dispose();e.responders=[];}
   e.responseState='pursuing';this.moveResponseCar(e,dt,e.vehicle.pos);if(dist(e.police.pos,e.vehicle.pos)<9){e.policeCatch=(e.policeCatch||0)+dt;if(e.policeCatch>4&&!active){e.phase='scene';e.approach=false;e.facility=null;e.site=pos(e.vehicle.pos.x,e.vehicle.pos.z);e.street=pos(e.vehicle.pos.x+2,e.vehicle.pos.z-4);e.actors.forEach((a,i)=>{a.person.pos.set(e.site.x+3+i*1.2,.035,e.site.z+2+i);a.person.group.visible=true;a.state='fleeing';});if(e.loot){e.loot.visible=true;e.loot.position.set(e.site.x+4,.035,e.site.z+1);}}}else e.policeCatch=0;return;
  }
  if(e.phase!=='scene')return;
  if(e.responseState==='dispatched'||e.responseState==='pursuing'){e.responseState='en route';}
  if(e.responseState==='en route'){const arrived=this.moveResponseCar(e,dt,e.street);if(arrived){e.police.updateVisual(0,0,dt);this.disembarkResponse(e);this.message('dispatch','Response units have arrived at '+e.def.title.toLowerCase()+'.',e.id);}return;}
  if(e.responseState!=='on scene')return;
  const suspects=e.actors.filter(a=>!a.secured);
  for(const [i,off] of e.responders.entries()){
   let a=off.target;if(!a||a.secured){a=suspects.filter(q=>!q.secured).sort((a,b)=>dist(a.person.pos,off.person.pos)-dist(b.person.pos,off.person.pos))[i%suspects.length]||null;off.target=a;off.clock=0;}
   if(!a){off.person.anim('phone');off.person.update(dt);continue;}
   const target=a.person.pos,od=dist(off.person.pos,target);
   if(e.facility&&Math.abs(off.person.pos.x-e.facility.x)>e.facility.w/2+.6&&!off.inside){const entry=e.facility.entry;const door=e.facility.doors?.find(d=>d.kind==='entry');if(door&&!door.open&&dist(off.person.pos,door)<3.4)this.city.toggleDoor(door,this.player);if(off.person.move(entry,2.4,dt))off.inside=true;}
   else if(od>2.15){off.person.move(target,2.75,dt);off.clock=0;}
   else{off.person.group.rotation.y+=wrap(angle(off.person.pos,target)-off.person.group.rotation.y)*Math.min(1,dt*9);off.person.anim('argue');off.clock+=dt;if(off.clock>1.35&& !a.person.down){a.person.downed();a.state='surrendered';}if(off.clock>2.8&&a.person.down){a.secured=true;a.person.group.visible=false;a.state='arrested';off.target=null;}}
   off.person.update(dt);
  }
  if(e.actors.length&&e.actors.every(a=>a.secured)&&!active){e.resolvedClock=(e.resolvedClock||0)+dt;if(e.resolvedClock>4)this.autoClose(e,'Police secured the scene');}
 }
 update(dt,playingMission=false){this.cooldown=Math.max(0,this.cooldown-dt);this.tickSpawn+=dt;this.sirenClock-=dt;if(this.tickSpawn>40){this.tickSpawn=0;if(this.events.filter(e=>!e.done).length<5)this.spawn();}
 for(let i=this.fx.length-1;i>=0;i--){let f=this.fx[i];f.life-=dt;if(f.life<0){this.scene.remove(f.line);f.line.geometry.dispose();f.line.material.dispose();this.fx.splice(i,1);}}
 for(const e of this.events){if(e.done)continue;const active=this.active===e;const d=dist(this.player.pos,e.site);e.age+=dt;e.time-=dt;if(e.time<0){if(active)this.finish(e,false);else this.release(e,true);continue;}
 if((active||d<135)&&!e.materialized)this.materialize(e);if(!e.materialized){if(e.age>115&&!active)this.autoClose(e,e.def.crime?'Responders closed the report':'Resident assisted');continue;}
 e.marker.visible=d<170;e.marker.position.set(e.site.x,0,e.site.z);e.marker.children[1].rotation.y+=dt*1.7;
 if(active&&d<34)e.approach=true;
 if(e.police){this.autoRespond(e,dt,active,d<150);if(e.done)continue;}
 if(e.def.crime&&e.phase==='scene'){
  const ready=e.age>30&&!e.approach&&e.actors.every(a=>!a.secured&&!a.person.down)&&e.responseState!=='on scene';
  for(let i=0;i<e.actors.length;i++){const a=e.actors[i];if(a.secured)continue;if(a.person.down){a.person.update(dt);continue;}a.clock+=dt;
   if(ready){if(e.facility&&!a.exited){const door=e.facility.doors?.find(d=>d.kind==='entry');if(door&&!door.open&&dist(a.person.pos,door)<3.8)this.city.toggleDoor(door,this.player);a.exited=a.person.move(e.facility.entry,3.2,dt);}else a.person.move(a.goal,3.2,dt);}
   else if(!active&&e.responseState==='on scene'){const nearest=e.responders?.slice().sort((u,v)=>dist(u.person.pos,a.person.pos)-dist(v.person.pos,a.person.pos))[0];if(nearest&&dist(nearest.person.pos,a.person.pos)<5){a.state='confronted';a.person.anim('argue');}else a.person.anim('phone');}
   else if(active&&e.approach&&this.player.onFoot){const pd=dist(a.person.pos,this.player.pos);if(pd<7){let yaw=angle(this.player.pos,a.person.pos),t=pos(a.person.pos.x+Math.sin(yaw)*2,a.person.pos.z+Math.cos(yaw)*2);a.person.move(t,1.55,dt);if(pd<4.5&&a.clock>.65){a.clock=0;this.health=clamp(this.health-2.0,0,100);}}else a.person.anim('argue');}
   else{const t=e.facility?pos(e.facility.inside.x-2+Math.sin(e.age*.45+i)*1.1,e.facility.inside.z-3+i*2.7+Math.cos(e.age*.45+i)*.55):pos(e.site.x+7.0+Math.sin(e.age*.45+i)*1.4,e.site.z+1.5+i*2+Math.cos(e.age*.45+i)*.8);a.person.move(t,1.15,dt);}a.person.update(dt);}
  if(ready&&e.age>48&&(e.actors.every(a=>dist(a.person.pos,e.street)<5)||e.age>67)){e.phase='getaway';e.route=[e.vehicle.pos.clone(),pos(e.origin.x+3,nearGrid(clamp(e.origin.z+66,GRID[0],GRID.at(-1)))),pos(nearGrid(clamp(e.origin.x+66,GRID[0],GRID.at(-1))),nearGrid(clamp(e.origin.z+66,GRID[0],GRID.at(-1))))];e.routeIndex=1;e.actors.forEach(a=>a.person.group.visible=false);if(e.loot)e.loot.visible=false;if(active)this.notify('The crew is fleeing. Intercept the getaway vehicle.');}
 }
 if(e.phase==='getaway'&&e.vehicle){const q=e.route[e.routeIndex];if(q){let car=e.vehicle,dd=dist(car.pos,q),a=angle(car.pos,q);car.yaw+=wrap(a-car.yaw)*Math.min(1,dt*5);car.pos.x+=Math.sin(a)*Math.min(dd,13*dt);car.pos.z+=Math.cos(a)*Math.min(dd,13*dt);car.updateVisual(13,0,dt);if(dd<1)e.routeIndex++;}if(e.routeIndex>=e.route.length){e.routeIndex=1;e.route[1]=pos(nearGrid(e.vehicle.pos.x),nearGrid(clamp(e.vehicle.pos.z-66,GRID[0],GRID.at(-1))));e.route[2]=pos(nearGrid(clamp(e.vehicle.pos.x-66,GRID[0],GRID.at(-1))),e.route[1].z);}
  if(active&&!this.player.onFoot&&dist(this.player.pos,e.vehicle.pos)<11){e.progress+=dt;if(e.progress>=4){e.phase='scene';e.approach=true;e.facility=null;e.site=pos(e.vehicle.pos.x,e.vehicle.pos.z);e.actors.forEach((a,i)=>{a.person.pos.set(e.site.x+4+i*1.2,.035,e.site.z+2+i*1.5);a.person.group.visible=true;});if(e.loot){e.loot.visible=true;e.loot.position.set(e.site.x+4,.035,e.site.z+1);}this.notify('GETAWAY STOPPED · Exit and secure the crew');}}else if(active)e.progress=Math.max(0,e.progress-dt*.3);}
 if(e.victim){if(e.def.crime){e.witnessClock=(e.witnessClock||0)+dt;if(e.witnessClock<5)e.victim.anim('phone');else if(e.witnessClock<12){const goal=pos(e.site.x-6,e.site.z-7);e.victim.move(goal,1.7,dt);}else e.victim.anim(e.responseState==='on scene'?'talk':'phone');}e.victim.update(dt);}if(e.loot)e.loot.children.at(-1).rotation.y+=dt*2;
 if(e.def.crime&&d<115&&this.sirenClock<=0&&!playingMission){this.sound('siren');this.sirenClock=7;}
 if(active&&this.health<=0){this.finish(e,false);continue;}
 if(active&&this.wanted)this.pursuit(dt,e);
 }
 if(this.events.length>20)this.events=this.events.filter(e=>!e.done).slice(-12);
 }
}
