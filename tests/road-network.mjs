import assert from 'node:assert/strict';
import {nodes,edges,roadRoute,streets,nearestRoad} from '../src/roads.js';
const seen=new Set([0]),stack=[0];
while(stack.length){for(const {to} of nodes[stack.pop()].links){if(!seen.has(to)){seen.add(to);stack.push(to);}}}
assert.equal(seen.size,nodes.length,'all street graph nodes must be mutually reachable');
assert.equal(streets.length,10);
const a={x:-300,z:130},b={x:304,z:-224},p=roadRoute(a,b);
assert.deepEqual(p[0],a);assert.deepEqual(p.at(-1),b);
assert(p.length>10);
for(const q of p.slice(1,-1))assert(nearestRoad(q).d<0.1,'routing points must be on connected roads');
console.log('Road network connected:',nodes.length,'vertices,',edges.length,'edges');
