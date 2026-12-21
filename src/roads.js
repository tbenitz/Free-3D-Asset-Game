// Continuous residential street splines connected to the city arterial network.
export const roadGrid=Array.from({length:12},(_,i)=>-363+i*66);
export const neighborhoods=[
 {id:'westfield',name:'WESTFIELD',x0:-363,x1:-165,z0:99,z1:297,arrival:{x:-297,z:99},color:'#86a078',streets:[
  ['Willow Lane',[[-297,99],[-300,130],[-313,164],[-288,195],[-272,232],[-295,264],[-297,297]]],
  ['Juniper Way',[[-363,165],[-336,167],[-313,164],[-273,150],[-234,155],[-198,179],[-165,165]]],
  ['Meadow Drive',[[-363,231],[-336,237],[-306,233],[-272,232],[-239,245],[-203,228],[-165,231]]],
  ['Aspen Court',[[-234,155],[-218,120],[-200,124]],true],
  ['Brook Court',[[-239,245],[-225,276],[-208,282]],true]]},
 {id:'garden',name:'GARDEN DISTRICT',x0:99,x1:363,z0:-363,z1:-165,arrival:{x:99,z:-297},color:'#75a18c',streets:[
  ['Magnolia Drive',[[99,-297],[125,-291],[145,-310],[180,-325],[230,-324],[278,-314],[321,-295],[363,-297]]],
  ['Parkside Avenue',[[99,-231],[145,-222],[178,-235],[220,-222],[258,-212],[304,-224],[363,-231]]],
  ['Orchard Lane',[[230,-324],[250,-300],[248,-273],[239,-245],[258,-212]]],
  ['Cedar Court',[[304,-224],[325,-202],[341,-200]],true],
  ['Hawthorn Court',[[278,-314],[301,-341],[334,-338]],true]]}
];
const eps=.005,inside=(p,r)=>p.x>r.x0+eps&&p.x<r.x1-eps&&p.z>r.z0+eps&&p.z<r.z1-eps;
export const regionAt=p=>neighborhoods.find(r=>inside(p,r));
export const gridIntersectionAllowed=(x,z)=>!regionAt({x,z});
export const gridLinkAllowed=(a,b)=>!regionAt({x:(a.x+b.x)/2,z:(a.z+b.z)/2});
export const neighborhoodBuffer=p=>Math.min(...neighborhoods.map(r=>Math.hypot(Math.max(r.x0-p.x,0,p.x-r.x1),Math.max(r.z0-p.z,0,p.z-r.z1))));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pt=(x,z)=>({x,z});
function spline(coords){
 const a=coords.map(([x,z])=>pt(x,z)),res=[a[0]];
 for(let i=0;i<a.length-1;i++){const p=a[Math.max(0,i-1)],q=a[i],r=a[i+1],s=a[Math.min(i+2,a.length-1)],n=Math.ceil(distance(q,r)/4);
 for(let k=1;k<=n;k++){if(k===n){res.push(r);continue;}const t=k/n,curve=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);res.push(pt(curve(p.x,q.x,r.x,s.x),curve(p.z,q.z,r.z,s.z)));}}
 return res;
}
export const streets=neighborhoods.flatMap(region=>region.streets.map(([name,coordinates,deadEnd])=>({region,name,points:spline(coordinates),deadEnd:!!deadEnd,width:7.6})));
export const outerStreets=[
 ['North Scenic Road',[[-363,-363],[-400,-393],[-329,-430],[-210,-448],[-90,-442],[33,-416],[99,-363]]],
 ['Airfield Parkway',[[363,-297],[409,-299],[435,-230],[442,-135],[435,-40],[408,20],[363,33]]],
 ['Logistics Loop',[[363,231],[418,249],[444,317],[420,400],[297,413],[297,363]]],
 ['Country Ridge Road',[[-363,-231],[-414,-210],[-448,-124],[-440,-32],[-400,66],[-363,99]]]
].map(([name,coords])=>({name,points:spline(coords),width:10.5}));
export const nodes=[],edges=[];const byKey=new Map();
function node(p){const key=p.x.toFixed(4)+','+p.z.toFixed(4);if(!byKey.has(key)){byKey.set(key,nodes.length);nodes.push({...p,links:[]});}return byKey.get(key);}
function edge(a,b,w,name){const u=node(a),v=node(b),d=distance(a,b);if(d<.001)return;const e={a:nodes[u],b:nodes[v],u,v,d,w,name};edges.push(e);nodes[u].links.push({to:v,d});nodes[v].links.push({to:u,d});}
for(const x of roadGrid)for(let j=0;j<roadGrid.length-1;j++){const a=pt(x,roadGrid[j]),b=pt(x,roadGrid[j+1]);if(gridLinkAllowed(a,b))edge(a,b,18,'Arterial');}
for(const z of roadGrid)for(let i=0;i<roadGrid.length-1;i++){const a=pt(roadGrid[i],z),b=pt(roadGrid[i+1],z);if(gridLinkAllowed(a,b))edge(a,b,18,'Arterial');}
for(const street of [...streets,...outerStreets]){for(let i=1;i<street.points.length;i++)edge(street.points[i-1],street.points[i],street.width,street.name);}
export function nearestRoad(p){let best=null,min=Infinity;for(const e of edges){const dx=e.b.x-e.a.x,dz=e.b.z-e.a.z,t=Math.max(0,Math.min(1,((p.x-e.a.x)*dx+(p.z-e.a.z)*dz)/(e.d*e.d))),q=pt(e.a.x+dx*t,e.a.z+dz*t),d=(p.x-q.x)**2+(p.z-q.z)**2;if(d<min){min=d;best={...q,e,t,d:Math.sqrt(d),yaw:Math.atan2(dx,dz),width:e.w};}}return best;}
export function roadRoute(from,to){
 const first=nearestRoad(from),last=nearestRoad(to);if(!first||!last)return [from,to];
 const clean=a=>a.filter((p,i)=>i===0||distance(p,a[i-1])>.025).map(p=>pt(p.x,p.z));
 if(first.e===last.e)return clean([from,first,last,to]);
 const n=nodes.length,ds=new Float64Array(n).fill(Infinity),par=new Int32Array(n).fill(-1),seen=new Uint8Array(n);
 ds[first.e.u]=first.t*first.e.d;ds[first.e.v]=(1-first.t)*first.e.d;
 for(let count=0;count<n;count++){let u=-1,best=Infinity;for(let i=0;i<n;i++)if(!seen[i]&&ds[i]<best){best=ds[i];u=i;}if(u<0)break;seen[u]=1;for(const {to:v,d}of nodes[u].links){const val=ds[u]+d;if(val<ds[v]){ds[v]=val;par[v]=u;}}}
 const v=ds[last.e.u]+last.t*last.e.d<ds[last.e.v]+(1-last.t)*last.e.d?last.e.u:last.e.v;
 if(!Number.isFinite(ds[v]))return clean([from,first,last,to]);
 const chain=[];for(let i=v;i>=0;i=par[i])chain.push(nodes[i]);return clean([from,first,...chain.reverse(),last,to]);
}
export const onRoad=p=>{const q=nearestRoad(p);return !!q&&q.d<q.width*.5+.15;};
export function lanePath(path,lane=1.7){
 // The projected centerline is converted to a driving lane; shared intersection
 // vertices are beveled with a capped tangent average instead of sharp offsets.
 return path.map((p,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],l=distance(a,b)||1;return {x:p.x+(b.z-a.z)/l*lane,z:p.z-(b.x-a.x)/l*lane};});
}
