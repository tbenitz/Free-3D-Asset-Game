import {roadRoute,onRoad,regionAt} from './roads.js?v=6';
export const GRID=Array.from({length:12},(_,i)=>-363+i*66),BOUND=500,ROAD=18,STEP=66,START={x:-33,z:130,yaw:Math.PI};
export const point=(x,z)=>({x,z});
export const cars=[
{id:'car-concept',name:'CONCEPT GT',desc:'Precision concept coupe; detailed cabin and mechanical wheels.',top:43,accel:13,grip:1.04,armor:1,rep:0,price:0,color:0xb42e35},
{id:'matte-black-coupe',name:'BLACKLINE COUPE',desc:'Balanced street coupe with forgiving handling.',top:39,accel:12,grip:1.20,armor:1,rep:15,price:550},
{id:'jdm-tuner-sports-car',name:'AERO TUNER',desc:'A light track build, built for corners and drifting.',top:43,accel:14,grip:1.13,armor:.84,rep:35,price:1250},
{id:'green-sports-car',name:'VERDANT RS',desc:'High-power grand tourer. Strong acceleration.',top:49,accel:16,grip:1.08,armor:.9,rep:60,price:2100},
{id:'compact-cargo-van',name:'CITY HAULER',desc:'Tough and stable logistics vehicle.',top:31,accel:10,grip:1.06,armor:1.55,rep:20,price:800},
{id:'black-city-taxi',name:'BLACK CAB',desc:'Classic cab with stout bodywork and passenger comfort.',top:33,accel:10.8,grip:1.05,armor:1.3,rep:15,price:700},
{id:'executive-sedan',name:'EXECUTIVE SPORT',desc:'Detailed performance sedan, textured cabin and bodywork.',top:51,accel:16,grip:1.16,armor:1.08,rep:20,price:1650},
{id:'black-and-white-police-car',name:'PATROL INTERCEPTOR',desc:'Emergency response cruiser with flashing lights.',top:43,accel:13,grip:1.15,armor:1.5,rep:0,price:900},
{id:'purple-sedan-car',name:'CITY SEDAN',desc:'Comfortable, practical city car.',top:37,accel:11.5,grip:1.12,armor:1.1,rep:0,price:350},
{id:'box-ambulance-truck',name:'RESCUE TRANSPORT',desc:'Emergency vehicle with a durable body.',top:30,accel:8.5,grip:.92,armor:1.8,rep:5,price:840}];
cars.push(...[
 ['compact-suv','TRAIL SUV',35,10,1.18,1.4,350],['compact-boxy-minivan','FAMILY MINIVAN',33,9,1.1,1.2,390],['1980s-boxy-sedan','RETRO SALOON',34,10,1.03,1,275],['1960s-fastback-coupe','CLASSIC FASTBACK',39,12,.94,1,730],['1990s-family-sedan','COMMUTER LX',36,11,1.12,1,430],['japanese-kei-truck','COMPACT WORK TRUCK',28,8,1.1,1.3,320],['electric-pickup-truck','ELECTRIC UTILITY',42,15,1.08,1.5,1400],['electric-delivery-van','ELECTRIC DELIVERY',33,12,1.05,1.4,960]
].map(([id,name,top,accel,grip,armor,price])=>({id,name,top,accel,grip,armor,price,rep:0,color:0x888888,desc:'Detailed additional vehicle · drive, own and register.'})));
const p=point;
export const jobs=[
{id:'first',type:'RACE',name:'First Light Circuit',desc:'Race two rivals through the closed downtown circuit. Brake late and finish ahead.',reward:650,rep:10,time:120,unlock:0,weather:'day',start:p(-33,130),heading:Math.PI,route:[p(-33,99),p(-33,33),p(33,33),p(99,33),p(99,-33),p(33,-33),p(-33,-33),p(-33,33)]},
{id:'express',type:'COURIER',name:'Express Dispatch',desc:'Deliver a priority parcel across town. Fast, clean driving earns a bonus.',reward:450,rep:8,time:65,unlock:0,weather:'day',start:p(-99,130),heading:Math.PI,route:[p(-99,99),p(-99,33),p(-33,33),p(33,33),p(33,-33),p(33,-99)]},
{id:'taxi',type:'TAXI',name:'Cross-town Fare',desc:'Collect a passenger, then drive to their destination without damaging the car.',reward:550,rep:10,time:100,unlock:0,weather:'day',start:p(-33,130),heading:Math.PI,route:[p(-33,33),p(99,-99)]},
{id:'drift',type:'DRIFT',name:'Corner Artist',desc:'Earn drift points through five street corners. Hold Space while steering at speed.',reward:800,rep:12,time:100,unlock:5,weather:'dusk',start:p(-99,130),heading:Math.PI,route:[p(-99,99),p(-33,99),p(-33,33),p(33,33),p(33,-33),p(99,-33)],goal:120},
{id:'night',type:'RACE',name:'After Hours Grand Prix',desc:'A longer, faster night race against upgraded rivals.',reward:1200,rep:15,time:145,unlock:10,weather:'night',start:p(99,130),heading:Math.PI,route:[p(99,99),p(99,-33),p(33,-33),p(33,-99),p(-99,-99),p(-99,33),p(-33,33),p(-33,99),p(99,99)]},
{id:'fragile',type:'CARGO',name:'Fragile Freight',desc:'Deliver delicate cargo. Collisions and hard drifting reduce its value.',reward:950,rep:12,time:115,unlock:10,weather:'dusk',start:p(-165,130),heading:Math.PI,route:[p(-165,99),p(-99,99),p(-99,-33),p(-33,-33),p(33,-33),p(33,-99),p(99,-99)]},
{id:'shadow',type:'TAIL',name:'Follow the Lead',desc:'Keep up with the club pace car and stay within scanning distance until your run is verified.',reward:1100,rep:15,time:105,unlock:15,weather:'night',start:p(-33,130),heading:Math.PI,route:[p(-33,99),p(-33,33),p(33,33),p(33,-33),p(99,-33),p(99,-99),p(-33,-99),p(-33,33),p(-33,99)],goal:20},
{id:'fare2',type:'TAXI',name:'Night Shift Double',desc:'Pick up two passengers at different intersections, then drop them at the club.',reward:1300,rep:16,time:140,unlock:20,weather:'night',start:p(33,130),heading:Math.PI,route:[p(33,33),p(-99,-33),p(99,-99)]},
{id:'sprint',type:'TIME',name:'Avenue Sprint',desc:'A technical time trial with long straights and tight turns. Beat the clock.',reward:1550,rep:18,time:72,unlock:25,weather:'day',start:p(-165,130),heading:Math.PI,route:[p(-165,99),p(-165,-99),p(-99,-99),p(-33,-99),p(-33,33),p(33,33),p(33,-33),p(99,-33),p(165,-33)]},
{id:'final',type:'RACE',name:'Southline Championship',desc:'The full city final. High-speed rivals, multiple districts and a long circuit.',reward:2500,rep:25,time:205,unlock:40,weather:'dusk',start:p(-99,130),heading:Math.PI,route:[p(-99,99),p(-165,99),p(-165,-99),p(-99,-99),p(-99,-165),p(99,-165),p(99,-99),p(165,-99),p(165,99),p(99,99),p(99,33),p(-99,33),p(-99,99)]},
{id:'harbor-run',type:'CARGO',name:'Harbor Exchange',desc:'Carry valuable cargo through the industrial waterfront and back into downtown.',reward:1800,rep:15,time:140,unlock:0,weather:'day',start:p(297,345),heading:Math.PI,route:[p(297,297),p(231,297),p(231,165),p(99,165),p(99,33),p(-33,33),p(-33,-99)]},
{id:'north-run',type:'RACE',name:'North Heights Run',desc:'Race out of the old quarter, past the gardens and into the northern avenues.',reward:1800,rep:18,time:115,unlock:10,weather:'dusk',start:p(-297,64),heading:Math.PI,route:[p(-297,-33),p(-297,-231),p(-165,-231),p(-165,-297),p(33,-297),p(33,-165),p(165,-165),p(165,-99)]}];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const nearGrid=n=>GRID.reduce((best,x)=>Math.abs(n-x)<Math.abs(n-best)?x:best,GRID[0]);
export const routeTo=roadRoute;
export const isRoad=onRoad;

export function districtAt(p){const {x,z}=p;
 if(x>380&&z<60)return "AIRFIELD";if(x<-380)return "COUNTRY RIDGE";if(z<-380)return "NORTH WOODS";if(x>380||z>380)return "OUTER LOGISTICS";const region=regionAt(p);if(region)return region.name;
 if(z>190&&x>65)return 'HARBOR WORKS';
 if(z>190&&x<=65)return 'RIVERSIDE';
 if(x<-190&&z<65)return 'OLD QUARTER';
 if(x<-190)return 'WESTFIELD';
 if(z<-190&&x<80)return 'NORTH HEIGHTS';
 if(z<-190)return 'GARDEN DISTRICT';
 if(x>190)return 'EAST MARKET';
 if(x>65&&z>-165&&z<165)return 'MIDTOWN';
 return 'CIVIC CENTER';
}
export const DISTRICTS=[{name:'OLD QUARTER',x:-265,z:-30,color:'#896756'},{name:'WESTFIELD',x:-275,z:195,color:'#727d65'},{name:'NORTH HEIGHTS',x:-75,z:-285,color:'#537582'},{name:'GARDEN DISTRICT',x:230,z:-295,color:'#658366'},{name:'EAST MARKET',x:285,z:10,color:'#957d55'},{name:'MIDTOWN',x:125,z:15,color:'#647680'},{name:'CIVIC CENTER',x:-35,z:60,color:'#627c86'},{name:'RIVERSIDE',x:-60,z:280,color:'#617877'},{name:'HARBOR WORKS',x:275,z:260,color:'#8d7572'}];

// Sculpted park terrain; road grid and building foundations stay level.
DISTRICTS.push({name:'AIRFIELD',x:453,z:-190,color:'#829699'},{name:'COUNTRY RIDGE',x:-442,z:-90,color:'#86a078'},{name:'NORTH WOODS',x:-180,z:-435,color:'#6e8663'},{name:'OUTER LOGISTICS',x:419,z:320,color:'#9a8778'});
export const LANDSCAPES=[{x:198,z:-264,kind:'lake'},{x:0,z:264,kind:'hill'},{x:-132,z:264,kind:'hill'}];
export function terrainHeight(x,z){let h=0;for(const q of LANDSCAPES){const dx=x-q.x,dz=z-q.z;if(Math.abs(dx)>=23.9||Math.abs(dz)>=23.9)continue;let edge=Math.max(0,1-Math.max(Math.abs(dx),Math.abs(dz))/23.8);edge=edge*edge*(3-2*edge);if(q.kind==='lake'){const r=Math.hypot(dx/15,dz/12);h+=edge*3.1*Math.exp(-Math.pow((r-1.18)*2.6,2));}else h+=edge*(4.6+2.3*Math.sin(dx*.13)*Math.cos(dz*.12));}const r=Math.hypot((x+440)/48,(z+348)/55);if(r<1)h+=10*Math.pow(1-r*r,2);return h;}
