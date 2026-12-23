// Southline HDR renderer. Three.js r170 / WebGL2, no external runtime dependencies.
// World is rendered once to linear HDR + hardware depth. AO/contact, reprojection,
// motion vectors, bloom and output are separate, bounded-resolution GPU passes.
import {THREE as T} from '../assets/vendor/engine.js';
import {prepareSurfaces} from './surface.js?v=8';
export const FX_DEFAULTS={taa:true,ao:true,bloom:true,motion:true,reflections:true,adaptive:true};
const PRESETS={
 low:{scale:.72,min:.48,max:.9,shadow:768,span:25,shadowHz:12,aoScale:.36,aoSamples:6,bloomScale:.23,motionScale:0,probe:0,target:30},
 medium:{scale:.90,min:.62,max:1,shadow:1536,span:39,shadowHz:20,aoScale:.5,aoSamples:9,bloomScale:.30,motionScale:.45,probe:0,target:45},
 high:{scale:1,min:.70,max:1,shadow:2048,span:54,shadowHz:30,aoScale:.65,aoSamples:12,bloomScale:.38,motionScale:.65,probe:128,target:60}
};
const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const depthGLSL=`
uniform sampler2D uDepth; uniform mat4 uInvProj; uniform float uNear,uFar;
float zview(float d){return uNear*uFar/max(.00001,uFar-d*(uFar-uNear));}
float logDepth(float d){return log2(1.+zview(d))/log2(1.+uFar);}
vec3 viewAt(vec2 uv,float d){vec4 p=uInvProj*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
bool inside(vec2 uv){return all(greaterThanEqual(uv,vec2(.001)))&&all(lessThanEqual(uv,vec2(.999)));}
`;
const reprojectionGLSL=`
uniform mat4 uInvVP,uPreviousVP,uCurrentVP;
uniform sampler2D uVelocity;uniform bool uHasVelocity;
uniform vec2 uJitter,uPrevJitter;
vec4 worldAt(vec2 uv,float d){vec4 w=uInvVP*vec4(uv*2.-1.,d*2.-1.,1.);return vec4(w.xyz/w.w,1.);}
vec3 projectAt(mat4 m,vec4 w){vec4 p=m*w;if(p.w<=.0001)return vec3(-2.,-2.,2.);return p.xyz/p.w*.5+.5;}
vec3 reprojection(vec2 uv,float d){vec4 w=worldAt(uv,d);vec3 old=projectAt(uPreviousVP,w);vec4 mv=texture2D(uVelocity,uv);if(uHasVelocity&&mv.a>.8)return vec3(uv-mv.xy+uPrevJitter-uJitter,mv.z);return vec3(old.xy+uPrevJitter,old.z);}
vec2 velocityAt(vec2 uv,float d){vec4 mv=texture2D(uVelocity,uv);if(uHasVelocity&&mv.a>.8)return mv.xy;vec4 w=worldAt(uv,d);return projectAt(uCurrentVP,w).xy-projectAt(uPreviousVP,w).xy;}
`;
const aoShader=`
varying vec2 vUv;${depthGLSL}
uniform mat4 uProj;uniform vec2 uPixel;uniform vec3 uSunView;uniform int uSamples;uniform bool uContact;
void main(){
 float d=texture2D(uDepth,vUv).r;if(d>.99996){gl_FragColor=vec4(1.);return;}
 vec3 p=viewAt(vUv,d);float z=-p.z;
 if(z>125.){gl_FragColor=vec4(1.);return;}
 // Use closest depth derivatives rather than crossing a silhouette.
 vec3 dx1=viewAt(vUv+vec2(uPixel.x,0.),texture2D(uDepth,vUv+vec2(uPixel.x,0.)).r)-p;
 vec3 dx2=p-viewAt(vUv-vec2(uPixel.x,0.),texture2D(uDepth,vUv-vec2(uPixel.x,0.)).r);
 vec3 dy1=viewAt(vUv+vec2(0.,uPixel.y),texture2D(uDepth,vUv+vec2(0.,uPixel.y)).r)-p;
 vec3 dy2=p-viewAt(vUv-vec2(0.,uPixel.y),texture2D(uDepth,vUv-vec2(0.,uPixel.y)).r);
 vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2)+vec3(0.,0.,1.e-8));
 if(dot(n,-p)<0.)n=-n;
 float radius=mix(.64,1.55,smoothstep(6.,45.,z)),occ=0.,sum=0.;
 float rot=6.2831853*fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
 vec2 screenRadius=vec2(uProj[0][0],uProj[1][1])*.5*radius/max(z,.3);
 for(int i=0;i<12;i++){
  if(i>=uSamples)break;
  float f=(float(i)+.65)/float(uSamples),angle=float(i)*2.399963+rot;
  vec2 q=vUv+vec2(cos(angle),sin(angle))*sqrt(f)*screenRadius;
  if(!inside(q))continue;
  float ds=texture2D(uDepth,q).r;if(ds>.99996)continue;
  vec3 delta=viewAt(q,ds)-p;float l=length(delta);if(l<.025||l>radius*1.6)continue;
  float h=max(dot(n,delta/l)-.095,0.);
  occ+=h*(1.-smoothstep(radius*.3,radius*1.5,l));sum+=1.;
 }
 float ambient=1.-clamp(occ/max(sum,1.)*2.25,0.,.47)*(1.-smoothstep(75.,125.,z));
 // Screen-space short directional shadow ray; actual sun shadow map handles longer rays.
 float contact=0.;
 if(uContact&&z<55.&&dot(n,uSunView)>.18){
  for(int j=1;j<=6;j++){
   vec3 q=p+n*.035+uSunView*(float(j)*.16);
   vec4 clip=uProj*vec4(q,1.);vec2 uv=clip.xy/clip.w*.5+.5;if(!inside(uv))break;
   float sd=texture2D(uDepth,uv).r;if(sd>.99996)continue;
   float separation=(-q.z)-zview(sd);
   contact=max(contact,smoothstep(.035,.10,separation)*(1.-smoothstep(.18,.42,separation))*(1.-float(j)*.10));
  }
 }
 gl_FragColor=vec4(ambient,1.-contact*.22,0.,1.);
}`;
const resolveShader=`
varying vec2 vUv;${depthGLSL}${reprojectionGLSL}
uniform sampler2D uColor,uAO,uHistory;
uniform vec2 uPixel,uAOPixel;uniform bool uUseAO,uHistoryValid;uniform vec3 uHaze;uniform float uAtmosphere;
float filteredAO(vec2 uv,float depth){
 float z=zview(depth),sum=0.,w=0.;
 for(int i=0;i<5;i++){
  vec2 off=i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(0.,1.):vec2(0.,-1.);
  vec2 q=clamp(uv+off*uAOPixel*.68,vec2(0.),vec2(1.));float nz=zview(texture2D(uDepth,q).r);
  float weight=(i==0?2.:1.)*exp(-abs(nz-z)/max(.10,z*.035));vec2 a=texture2D(uAO,q).rg;
  sum+=a.r*a.g*weight;w+=weight;
 }
 return sum/max(w,.0001);
}
vec3 currentColor(vec2 uv,float dep){
 vec3 c=texture2D(uColor,uv).rgb;if(dep>.99996)return c;
 if(uUseAO)c*=filteredAO(uv,dep);
 vec4 world=worldAt(uv,dep);float distance=zview(dep);
 float haze=(1.-exp(-distance*uAtmosphere))*exp(-max(world.y-2.,0.)*.025);c=mix(c,uHaze,min(.27,haze));
 return c;
}
void main(){
 float d=texture2D(uDepth,vUv).r;vec3 c=currentColor(vUv,d);float ld=logDepth(d);
 if(uHistoryValid){
  vec3 prev=reprojection(vUv,d);
  if(inside(prev.xy)&&prev.z>=0.&&prev.z<=1.){
   vec4 h=texture2D(uHistory,prev.xy);
   float expected=logDepth(prev.z),tol=.011+min(.025,zview(d)*.00012);
   if(abs(h.a-expected)<tol){
    // RGB neighborhood clipping suppresses ghosts on occlusions and moving silhouettes.
    vec3 lo=c,hi=c;
    for(int i=0;i<8;i++){
     vec2 off=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):i==3?vec2(0.,-1.):i==4?vec2(1.,1.):i==5?vec2(-1.,1.):i==6?vec2(1.,-1.):vec2(-1.,-1.);
     vec2 q=clamp(vUv+off*uPixel,vec2(0.),vec2(1.));float nd=texture2D(uDepth,q).r;
     vec3 n=texture2D(uColor,q).rgb;
     if(uUseAO&&nd<.99996)n*=texture2D(uAO,q).r;
     lo=min(lo,n);hi=max(hi,n);
    }
    vec3 pad=vec3(.035)+max(c,vec3(0.))*.045;
    vec3 old=clamp(h.rgb,lo-pad,hi+pad);
    float motion=length((prev.xy-vUv)/uPixel);
    float weight=clamp(.86-motion*.027,.28,.86);
    weight*=1.-smoothstep(tol*.35,tol,abs(h.a-expected));
    c=mix(c,old,weight);
   }
  }
 }
 gl_FragColor=vec4(max(c,vec3(0.)),ld);
}`;
const bloomExtract=`
varying vec2 vUv;uniform sampler2D uInput;uniform vec2 uPixel;uniform float uThreshold;
void main(){vec3 c=(texture2D(uInput,vUv+uPixel*vec2(-.5,-.5)).rgb+texture2D(uInput,vUv+uPixel*vec2(.5,-.5)).rgb+texture2D(uInput,vUv+uPixel*vec2(-.5,.5)).rgb+texture2D(uInput,vUv+uPixel*vec2(.5,.5)).rgb)*.25;
float l=max(c.r,max(c.g,c.b)),k=.52,t=clamp(l-uThreshold+k,0.,2.*k);float w=max(l-uThreshold,t*t/(4.*k+.00001))/max(l,.0001);gl_FragColor=vec4(c*max(w,0.),1.);}
`;
const blurShader=`
varying vec2 vUv;uniform sampler2D uInput;uniform vec2 uStep;
void main(){vec3 c=texture2D(uInput,vUv).rgb*.227027;
c+=(texture2D(uInput,vUv+uStep*1.384615).rgb+texture2D(uInput,vUv-uStep*1.384615).rgb)*.316216;
c+=(texture2D(uInput,vUv+uStep*3.230769).rgb+texture2D(uInput,vUv-uStep*3.230769).rgb)*.070270;gl_FragColor=vec4(c,1.);}
`;
const finalShader=`
varying vec2 vUv;${depthGLSL}${reprojectionGLSL}
uniform sampler2D uInput,uBloom;uniform vec2 uPixel;uniform bool uMotion,uBloomOn,uSpatial;uniform float uShutter,uBloomStrength;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 spatial(vec2 uv){vec3 c=texture2D(uInput,uv).rgb;if(!uSpatial)return c;
 vec3 n=texture2D(uInput,uv+vec2(0.,uPixel.y)).rgb,s=texture2D(uInput,uv-vec2(0.,uPixel.y)).rgb,e=texture2D(uInput,uv+vec2(uPixel.x,0.)).rgb,w=texture2D(uInput,uv-vec2(uPixel.x,0.)).rgb;
 float l=lum(c),ln=lum(n),ls=lum(s),le=lum(e),lw=lum(w);float contrast=max(max(max(max(ln,ls),le),lw),l)-min(min(min(min(ln,ls),le),lw),l);
 if(contrast<max(.055,l*.10))return c;
 float h=abs(ln+ls-2.*l),v=abs(le+lw-2.*l);
 return mix(c,h>v?(n+s)*.5:(e+w)*.5,clamp(contrast/(max(l,.2)*2.),.12,.46));
}
void main(){
 vec3 c=spatial(vUv);float d=texture2D(uDepth,vUv).r;
 if(uMotion){
  vec2 vel=velocityAt(vUv,d)*uShutter;float lengthPx=length(vel/uPixel);vel*=min(1.,17./max(lengthPx,.01));
  if(lengthPx>.5){vec3 accum=c;float sum=1.,z=zview(d);
   for(int i=1;i<=4;i++){float t=(float(i)-2.5)*.28;vec2 uv=clamp(vUv+vel*t,vec2(0.),vec2(1.));float nz=zview(texture2D(uDepth,uv).r);float weight=exp(-abs(nz-z)/max(.19,z*.045));accum+=texture2D(uInput,uv).rgb*weight;sum+=weight;}
   c=accum/sum;
  }
 }
 if(uBloomOn)c+=texture2D(uBloom,vUv).rgb*uBloomStrength;
 // Mild contrast-adaptive sharpening compensates for lower internal resolution.
 if(!uSpatial){vec3 center=texture2D(uInput,vUv).rgb,avg=(texture2D(uInput,vUv+vec2(uPixel.x,0.)).rgb+texture2D(uInput,vUv-vec2(uPixel.x,0.)).rgb+texture2D(uInput,vUv+vec2(0.,uPixel.y)).rgb+texture2D(uInput,vUv-vec2(0.,uPixel.y)).rgb)*.25;c+=clamp((center-avg)*.11,vec3(-.045),vec3(.045));}
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const motionVertex=`
#include <common>
#include <skinning_pars_vertex>
uniform mat4 uPrevModel,uPrevVP,uCurVP;
varying vec4 vOld,vNow;
void main(){
 #include <skinbase_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 local=vec4(transformed,1.);
 vOld=uPrevVP*uPrevModel*local;
 vNow=uCurVP*modelMatrix*local;
 gl_Position=projectionMatrix*modelViewMatrix*local;
}`;
const motionFragment=`
uniform sampler2D uDepth;uniform vec2 uSize;uniform float uNear,uFar;
varying vec4 vOld,vNow;
float zview(float d){return uNear*uFar/max(.00001,uFar-d*(uFar-uNear));}
void main(){
 vec2 uv=gl_FragCoord.xy/uSize;
 float s=texture2D(uDepth,uv).r,z=zview(gl_FragCoord.z);
 if(abs(zview(s)-z)>max(.12,z*.025)||vOld.w<=.001||vNow.w<=.001)discard;
 vec3 old=vOld.xyz/vOld.w*.5+.5,cur=vNow.xyz/vNow.w*.5+.5;
 gl_FragColor=vec4(clamp(cur.xy-old.xy,vec2(-.5),vec2(.5)),old.z,1.);
}`;
const clamp=T.MathUtils.clamp, U=v=>({value:v});
const halton=(n,b)=>{let f=1,r=0;while(n>0){f/=b;r+=f*(n%b);n=Math.floor(n/b);}return r;};
function target(w,h,type,depth=false){
 const rt=new T.WebGLRenderTarget(w,h,{type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:depth,stencilBuffer:false,generateMipmaps:false});
 rt.texture.colorSpace=T.NoColorSpace;
 if(depth){rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);rt.depthTexture.minFilter=rt.depthTexture.magFilter=T.NearestFilter;}
 return rt;
}
export class RenderPipeline{
 constructor(renderer,scene,camera,sun){
  Object.assign(this,{renderer,scene,camera,sun});this.options={...FX_DEFAULTS};this.preset='low';this.scale=.72;
  this.hdr=renderer.extensions.has('EXT_color_buffer_float');this.type=this.hdr?T.HalfFloatType:T.UnsignedByteType;this.supported=renderer.capabilities.isWebGL2!==false;
  this.historyValid=false;this.frameIndex=0;this.frameTimes=[];this.lastAdapt=0;this.lastShadow=-Infinity;this.lastSurface=-Infinity;this.lastPos=new T.Vector3(1e5,1e5,1e5);
  this.lastQuat=new T.Quaternion();this.oldVP=new T.Matrix4();this.curVP=new T.Matrix4();this.jitter=new T.Vector2();this.prevJitter=new T.Vector2();this.inverseVP=new T.Matrix4();
  this.tempProjection=new T.Matrix4();this.sunView=new T.Vector3();this.shadowAnchor=new T.Vector3(1e5,1e5,1e5);this.previousModels=new WeakMap();
  this.quadScene=new T.Scene();this.quadCam=new T.Camera();this.quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial());this.quad.frustumCulled=false;this.quadScene.add(this.quad);
  this.black=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1,T.RGBAFormat);this.black.needsUpdate=true;
  this.base={uDepth:U(this.black),uInvProj:U(new T.Matrix4()),uNear:U(camera.near),uFar:U(camera.far)};
  this.reproject={uInvVP:U(this.inverseVP),uPreviousVP:U(this.oldVP),uCurrentVP:U(this.curVP),uVelocity:U(this.black),uHasVelocity:U(false),uJitter:U(this.jitter),uPrevJitter:U(this.prevJitter)};
  const pass=(frag,uniforms,toneMapped=false)=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader:frag,uniforms,depthTest:false,depthWrite:false,toneMapped,blending:T.NoBlending});
  this.ao=pass(aoShader,{...this.base,uProj:U(new T.Matrix4()),uPixel:U(new T.Vector2()),uSunView:U(this.sunView),uSamples:U(6),uContact:U(false)});
  this.resolve=pass(resolveShader,{...this.base,...this.reproject,uColor:U(this.black),uAO:U(this.black),uHistory:U(this.black),uPixel:U(new T.Vector2()),uAOPixel:U(new T.Vector2()),uUseAO:U(false),uHistoryValid:U(false),uHaze:U(new T.Color(0x94abbb)),uAtmosphere:U(.0013)});
  this.extract=pass(bloomExtract,{uInput:U(this.black),uPixel:U(new T.Vector2()),uThreshold:U(1.2)});
  this.blur=pass(blurShader,{uInput:U(this.black),uStep:U(new T.Vector2())});
  this.final=pass(finalShader,{...this.base,...this.reproject,uInput:U(this.black),uBloom:U(this.black),uPixel:U(new T.Vector2()),uMotion:U(false),uBloomOn:U(false),uSpatial:U(false),uShutter:U(.45),uBloomStrength:U(.15)},true);
  this.motionMat=new T.ShaderMaterial({vertexShader:motionVertex,fragmentShader:motionFragment,uniforms:{uDepth:this.base.uDepth,uNear:this.base.uNear,uFar:this.base.uFar,uSize:U(new T.Vector2()),uPrevModel:U(new T.Matrix4()),uPrevVP:U(this.oldVP),uCurVP:U(this.curVP)},side:T.DoubleSide,depthTest:true,depthWrite:true,toneMapped:false,blending:T.NoBlending});
  this.motionMat.onBeforeRender=(renderer,scene,camera,geometry,object)=>{const last=this.previousModels.get(object);this.motionMat.uniforms.uPrevModel.value.copy(last&&last.frame===this.frameIndex-1?last.matrix:object.matrixWorld);if(last){last.matrix.copy(object.matrixWorld);last.frame=this.frameIndex;}else this.previousModels.set(object,{frame:this.frameIndex,matrix:object.matrixWorld.clone()});this.motionMat.uniformsNeedUpdate=true;};
  this.counts={calls:0,triangles:0,passes:0};this.materialCounts={materials:0,normals:0,roughness:0,ao:0};
  this.renderer.shadowMap.autoUpdate=false;
  renderer.domElement.addEventListener('webglcontextrestored',()=>{this.invalidate();this.lastShadow=-Infinity;this.forceProbe=true;});
 }
 setAssets(assets){
  this.assets=assets;
  // Explicitly prefilter the two licensed HDRI light probes into roughness mip chains.
  const pmrem=new T.PMREMGenerator(this.renderer);pmrem.compileEquirectangularShader();this.env={day:pmrem.fromEquirectangular(assets.hdri.day),dusk:pmrem.fromEquirectangular(assets.hdri.dusk)};pmrem.dispose();
  this.prepareMaterials(true);
 }
 setWater(waters){
  this.waters=(waters||[]).map(mesh=>{
   const material=mesh.material,uniforms={uPlanarTex:U(this.black),uPlanarMatrix:U(new T.Matrix4()),uPlanarEnabled:U(false)};
   material.metalness=0;material.roughness=.105;material.ior=1.333;material.clearcoat=.18;material.clearcoatRoughness=.08;material.envMapIntensity=1.15;
   const original=material.onBeforeCompile;
   material.onBeforeCompile=shader=>{
    original.call(material,shader);Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 vPlanarWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvPlanarWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 vPlanarWorld;uniform sampler2D uPlanarTex;uniform mat4 uPlanarMatrix;uniform bool uPlanarEnabled;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(uPlanarEnabled){
      vec4 projected=uPlanarMatrix*vec4(vPlanarWorld,1.);
      vec2 uv=projected.xy/projected.w+normal.xy*.012;
      if(projected.w>0.&&all(greaterThan(uv,vec2(.002)))&&all(lessThan(uv,vec2(.998)))){
       float fresnel=.0204+.9796*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
       vec3 reflectance=texture2D(uPlanarTex,uv).rgb;
       outgoingLight=mix(outgoingLight,reflectance,clamp(.075+fresnel*.88,0.,.93));
      }
     }
     #include <opaque_fragment>`);
   };
   material.customProgramCacheKey=()=> 'southline-water-planar-r6';material.needsUpdate=true;return {mesh,uniforms,last:-Infinity};
  });
 }
 captureWater(now){
  if(!this.waters?.length)return;
  const c=this.camera,r=this.renderer;
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  for(const water of this.waters){
   const {mesh,uniforms}=water,dist=c.position.distanceTo(mesh.position),enabled=this.options.reflections&&this.preset!=='low'&&this.hdr&&dist<55&&frustum.intersectsObject(mesh)&&c.position.y>mesh.position.y+.15;
   uniforms.uPlanarEnabled.value=!!enabled&&!!this.waterRT&&water.last>-Infinity;
   if(!enabled||now-water.last<(this.preset==='high'?120:210)||!mesh.visible)continue;
   if(!this.waterRT){this.waterRT=target(320,Math.max(128,Math.round(320/c.aspect)),T.HalfFloatType,true);this.waterCam=new T.PerspectiveCamera();}
   let m=this.waterCam,h=mesh.position.y;const f=new T.Vector3();c.getWorldDirection(f);f.y*=-1;const up=new T.Vector3(0,1,0).applyQuaternion(c.quaternion);up.y*=-1;
   m.copy(c,false);m.position.set(c.position.x,2*h-c.position.y,c.position.z);m.up.copy(up);m.lookAt(m.position.clone().add(f));m.updateMatrixWorld(true);
   m.projectionMatrix.copy(c.projectionMatrix);
   const plane=new T.Plane(new T.Vector3(0,1,0),-h).applyMatrix4(m.matrixWorldInverse),v=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),p=m.projectionMatrix.elements;
   const q=new T.Vector4((Math.sign(v.x)+p[8])/p[0],(Math.sign(v.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
   const denom=v.dot(q);if(Math.abs(denom)<.00001)continue;v.multiplyScalar(2/denom);p[2]=v.x;p[6]=v.y;p[10]=v.z+1-.002;p[14]=v.w;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
   // Texture-space reflected view matrix; oblique clip excludes geometry below the lake.
   uniforms.uPlanarMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
   const vis=mesh.visible,shadow=r.shadowMap.needsUpdate,light=this.sun.shadow.needsUpdate;mesh.visible=false;r.shadowMap.needsUpdate=false;this.sun.shadow.needsUpdate=false;
   try{r.setRenderTarget(this.waterRT);r.render(this.scene,m);this.counts.passes++;water.last=now;uniforms.uPlanarTex.value=this.waterRT.texture;uniforms.uPlanarEnabled.value=true;}
   finally{mesh.visible=vis;r.shadowMap.needsUpdate=shadow;this.sun.shadow.needsUpdate=light;r.setRenderTarget(null);}
   break;
  }
 }
 prepareMaterials(force=false){
  const now=performance.now();if(!force&&now-this.lastSurface<900)return;this.lastSurface=now;
  prepareSurfaces(this.scene,this.assets,this.materialCounts);
 }
 setWeather(weather){
  if(this.env)this.scene.environment=this.env[weather==='day'?'day':'dusk'].texture;
  const night=weather==='night',dusk=weather==='dusk';
  this.resolve.uniforms.uHaze.value.set(night?0x293e55:dusk?0xbfa49b:0xa8c2d2);
  this.resolve.uniforms.uAtmosphere.value=night?.0018:dusk?.00135:.0011;
  this.extract.uniforms.uThreshold.value=night?.85:1.25;this.final.uniforms.uBloomStrength.value=night?.18:.12;
  this.invalidate();this.forceProbe=true;this.clearInteriorProbe();this.lastShadow=-Infinity;
 }
 configure(preset,options,force=false){
  const changed=this.preset!==preset||force;
  this.preset=PRESETS[preset]?preset:'low';this.cfg=PRESETS[this.preset];this.options={...FX_DEFAULTS,...options};
  if(changed){this.scale=this.cfg.scale;this.frameTimes=[];this.lastAdapt=performance.now();this.lastShadow=-Infinity;}
  this.renderer.shadowMap.enabled=true;
  if(this.sun.shadow.mapSize.x!==this.cfg.shadow){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;}
  this.sun.shadow.mapSize.set(this.cfg.shadow,this.cfg.shadow);this.sun.shadow.camera.left=this.sun.shadow.camera.bottom=-this.cfg.span;this.sun.shadow.camera.right=this.sun.shadow.camera.top=this.cfg.span;this.sun.shadow.camera.updateProjectionMatrix();
  this.sun.shadow.normalBias=this.preset==='low'?.045:.022;this.sun.shadow.bias=-.00012;
  this.sun.shadow.radius=2.2;
  this.resize(true);this.invalidate();
  if(!this.options.reflections||!this.cfg.probe){this.disableProbe();this.clearInteriorProbe();}
 }
 disposeTargets(){for(const rt of [this.color,this.aoRT,this.historyA,this.historyB,this.bloomA,this.bloomB,this.velocity])rt?.dispose();this.color=this.aoRT=this.historyA=this.historyB=this.bloomA=this.bloomB=this.velocity=null;}
 resize(force=false){
  const cfg=this.cfg||PRESETS.low;const size=this.renderer.getDrawingBufferSize(new T.Vector2());const w=Math.max(2,Math.round(size.x*this.scale)),h=Math.max(2,Math.round(size.y*this.scale));
  if(!force&&w===this.width&&h===this.height)return;
  this.width=w;this.height=h;this.disposeTargets();this.color=target(w,h,this.type,true);
  this.aoRT=target(Math.max(2,Math.round(w*cfg.aoScale)),Math.max(2,Math.round(h*cfg.aoScale)),T.UnsignedByteType);
  this.historyA=target(w,h,this.type);this.historyB=target(w,h,this.type);this.read=this.historyA;this.write=this.historyB;
  const bw=Math.max(2,Math.round(w*cfg.bloomScale)),bh=Math.max(2,Math.round(h*cfg.bloomScale));this.bloomA=target(bw,bh,this.type);this.bloomB=target(bw,bh,this.type);
  if(this.hdr&&cfg.motionScale&&this.options.motion||this.hdr&&cfg.motionScale&&this.options.taa)this.velocity=target(Math.max(2,Math.round(w*cfg.motionScale)),Math.max(2,Math.round(h*cfg.motionScale)),T.HalfFloatType,true);
  this.base.uDepth.value=this.color.depthTexture;for(const material of [this.ao,this.resolve,this.extract,this.final])material.uniforms.uPixel.value.set(1/w,1/h);
  this.resolve.uniforms.uAOPixel.value.set(1/this.aoRT.width,1/this.aoRT.height);
  if(this.velocity)this.motionMat.uniforms.uSize.value.set(this.velocity.width,this.velocity.height);
  this.invalidate();this.lastShadow=-Infinity;
 }
 invalidate(){this.historyValid=false;this.prevJitter.set(0,0);this.previousModels=new WeakMap();}
 adapt(dt,active=true){
  if(!this.options.adaptive||!active||!Number.isFinite(dt)||dt<=0||document.hidden)return;
  this.frameTimes.push(dt*1000);if(this.frameTimes.length>90)this.frameTimes.shift();
  const now=performance.now();if(this.frameTimes.length<35||now-this.lastAdapt<2600)return;
  const sorted=this.frameTimes.slice().sort((a,b)=>a-b),p=sorted[Math.floor(sorted.length*.75)],budget=1000/this.cfg.target;
  let next=this.scale;if(p>budget*1.15)next-=.07;else if(p<budget*.80)next+=.045;
  next=clamp(next,this.cfg.min,this.cfg.max);this.lastAdapt=now;this.frameTimes=[];
  if(Math.abs(next-this.scale)>.015){this.scale=next;this.resize(true);}
 }
 pass(material,rt){this.quad.material=material;this.renderer.setRenderTarget(rt);this.renderer.render(this.quadScene,this.quadCam);this.counts.passes++;}
 shadows(anchor,now){
  if(!anchor)return;
  const px=this.cfg.span*2/this.cfg.shadow,dx=Math.round(anchor.x/px)*px,dz=Math.round(anchor.z/px)*px;
  // Snap all three coordinates, so upper-floor rooms get the same stable shadow quality as the street.
  const dy=Math.round(Math.max(0,anchor.y||0)/px)*px;this.sun.target.position.set(dx,dy,dz);this.sun.position.set(dx-48,dy+77,dz+32);
  if(now-this.lastShadow>=1000/this.cfg.shadowHz||this.shadowAnchor.distanceToSquared(anchor)>36){
   this.renderer.shadowMap.needsUpdate=true;this.sun.shadow.needsUpdate=true;this.lastShadow=now;this.shadowAnchor.copy(anchor);
  }
 }
 disableProbe(){
  if(this.probeMaterials)for(const m of this.probeMaterials){m.envMap=null;m.needsUpdate=true;}
  this.probeCar?.visual.traverse(o=>{if(this.probeRT&&o.isMesh&&o.material?.envMap===this.probeRT.texture){o.material.envMap=null;o.material.needsUpdate=true;}});
  this.probeMaterials=[];this.probeCar=null;this.probeFace=0;this.probeReady=false;this.probeRT?.dispose();this.probeRT=null;this.probeCam=null;
 }
 captureProbe(car,now){
  if(!this.options.reflections||!this.cfg.probe||!this.hdr||!car||!car.group.visible)return;
  if(this.options.adaptive&&this.scale<=this.cfg.min+.015&&!this.probeFace)return;
  if(this.probeCar!==car){this.disableProbe();this.probeCar=car;this.forceProbe=true;}
  if(!this.probeRT){
   this.probeRT=new T.WebGLCubeRenderTarget(this.cfg.probe,{type:T.HalfFloatType,format:T.RGBAFormat,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
   this.probeCam=new T.CubeCamera(.15,100,this.probeRT);this.probeCam.coordinateSystem=this.renderer.coordinateSystem;this.probeCam.updateCoordinateSystem();this.probeOrigin=new T.Vector3(1e6,0,0);this.probeFace=0;this.lastProbe=-Infinity;
  }
  if(!this.probeFace){
   if(!this.forceProbe&&(now-this.lastProbe<5000||this.probeOrigin.distanceToSquared(car.pos)<144))return;
   this.forceProbe=false;this.probeOrigin.copy(car.pos);this.probeCam.position.copy(car.pos).add(new T.Vector3(0,1.25,0));this.probeCam.updateMatrixWorld(true);
  }
  // One cubemap face per frame, rather than a six-render hitch. Self-reflection excluded.
  const renderer=this.renderer,oldVisible=car.group.visible,shadow=renderer.shadowMap.needsUpdate,shadowLight=this.sun.shadow.needsUpdate;
  car.group.visible=false;renderer.shadowMap.needsUpdate=false;this.sun.shadow.needsUpdate=false;
  try{renderer.setRenderTarget(this.probeRT,this.probeFace);renderer.render(this.scene,this.probeCam.children[this.probeFace]);this.counts.passes++;}
  finally{car.group.visible=oldVisible;renderer.shadowMap.needsUpdate=shadow;this.sun.shadow.needsUpdate=shadowLight;renderer.setRenderTarget(null);}
  this.probeFace++;
  if(this.probeFace===6){
   this.probeFace=0;this.lastProbe=now;this.probeRT.texture.needsPMREMUpdate=true;this.probeReady=true;
   if(!this.probeMaterials.length)car.visual.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material)||!o.material?.isMeshStandardMaterial)return;
    const m=o.material;if(!/paint|body|glass|chrome|mirror|window|windscreen/i.test(m.name)&&m.metalness<.35&&!(m.clearcoat>.15))return;
    o.material=m.clone();o.material.envMap=this.probeRT.texture;o.material.envMapIntensity=.96;o.material.needsUpdate=true;this.probeMaterials.push(o.material);
   });
  }
 }
 // Interior reflection probes are separate from the outdoor vehicle probe. Only the
 // visited layout is affected; shared glTF materials in every other building stay untouched.
 setInterior(group){if(this.interiorGroup===group)return;this.clearInteriorProbe();this.interiorGroup=group||null;}
 clearInteriorProbe(){
  for(const item of this.interiorMaterials||[]){if(item.mesh.material===item.clone)item.mesh.material=item.original;item.clone.dispose();}
  this.interiorMaterials=[];this.interiorReady=false;this.interiorFace=0;this.interiorRT?.dispose();this.interiorRT=null;this.interiorCam=null;this.interiorGroup=null;
 }
 captureInterior(player){
  const group=this.interiorGroup;if(!group||!player?.onFoot||!this.options.reflections||!this.cfg.probe||!this.hdr||this.interiorReady)return;
  if(this.options.adaptive&&this.scale<=this.cfg.min+.015&&!this.interiorFace)return;
  if(!this.interiorRT){
   this.interiorRT=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,format:T.RGBAFormat,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
   this.interiorCam=new T.CubeCamera(.12,32,this.interiorRT);this.interiorCam.coordinateSystem=this.renderer.coordinateSystem;this.interiorCam.updateCoordinateSystem();this.interiorCam.position.copy(player.pos).add(new T.Vector3(0,1.5,0));this.interiorCam.updateMatrixWorld(true);this.interiorFace=0;
  }
  const r=this.renderer,shadow=r.shadowMap.needsUpdate,light=this.sun.shadow.needsUpdate;
  r.shadowMap.needsUpdate=false;this.sun.shadow.needsUpdate=false;
  try{r.setRenderTarget(this.interiorRT,this.interiorFace);r.render(this.scene,this.interiorCam.children[this.interiorFace]);this.counts.passes++;}
  finally{r.shadowMap.needsUpdate=shadow;this.sun.shadow.needsUpdate=light;r.setRenderTarget(null);}
  if(++this.interiorFace===6){
   this.interiorReady=true;this.interiorRT.texture.needsPMREMUpdate=true;
   group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.material?.isMeshStandardMaterial)return;const m=o.material;
    if(m.metalness<.28&&m.roughness>.34&&!/mirror|chrome|glass|elevator|steel|laptop|television/i.test(m.name+' '+o.name))return;
    const clone=m.clone();clone.envMap=this.interiorRT.texture;clone.envMapIntensity=.85;clone.needsUpdate=true;o.material=clone;this.interiorMaterials.push({mesh:o,original:m,clone});
   });
  }
 }
 motionPass(valid){
  const r=this.renderer,s=this.scene,c=this.camera;this.reproject.uHasVelocity.value=false;this.reproject.uVelocity.value=this.black;
  if(!valid||!this.velocity)return;
  const mask=c.layers.mask,background=s.background,override=s.overrideMaterial,oldColor=r.getClearColor(new T.Color()),oldAlpha=r.getClearAlpha(),shadow=r.shadowMap.needsUpdate;
  c.layers.set(3);s.background=null;s.overrideMaterial=this.motionMat;r.setClearColor(0,0);r.shadowMap.needsUpdate=false;
  try{r.setRenderTarget(this.velocity);r.clear(true,true,true);r.render(s,c);this.counts.passes++;this.reproject.uHasVelocity.value=true;this.reproject.uVelocity.value=this.velocity.texture;}
  finally{c.layers.mask=mask;s.background=background;s.overrideMaterial=override;r.setClearColor(oldColor,oldAlpha);r.shadowMap.needsUpdate=shadow;}
 }
 render(dt,player,active=true,allowAdapt=true){
  if(!this.cfg)this.configure('low',this.options,true);
  const r=this.renderer,c=this.camera,now=performance.now();this.counts.passes=0;
  if(allowAdapt)this.adapt(dt,active);
  this.prepareMaterials();
  this.shadows(player?.pos,now);if(active){if(player?.onFoot)this.captureInterior(player);else this.captureProbe(player?.car,now);}
  c.updateMatrixWorld(true);if(active)this.captureWater(now);this.tempProjection.copy(c.projectionMatrix);
  const moved=this.lastPos.distanceToSquared(c.position)>81||Math.abs(this.lastQuat.dot(c.quaternion))<.91||dt>.22;
  if(moved)this.invalidate();
  const valid=this.historyValid&&!moved,taa=this.options.taa&&this.hdr;
  this.curVP.multiplyMatrices(this.tempProjection,c.matrixWorldInverse);
  this.jitter.set(0,0);
  if(taa){const n=this.frameIndex%16+1;this.jitter.set((halton(n,2)-.5)/this.width,(halton(n,3)-.5)/this.height);c.projectionMatrix.elements[8]-=this.jitter.x*2;c.projectionMatrix.elements[9]-=this.jitter.y*2;}
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();this.base.uInvProj.value.copy(c.projectionMatrixInverse);this.inverseVP.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);
  this.base.uNear.value=c.near;this.base.uFar.value=c.far;this.ao.uniforms.uProj.value.copy(c.projectionMatrix);
  this.sunView.copy(this.sun.position).sub(this.sun.target.position).normalize().transformDirection(c.matrixWorldInverse);
  try{
   r.setRenderTarget(this.color);const oldReset=r.info.autoReset;r.info.autoReset=false;r.info.reset();try{r.render(this.scene,c);this.counts.calls=r.info.render.calls;this.counts.triangles=r.info.render.triangles;}finally{r.info.autoReset=oldReset;}this.counts.passes++;
   // On the first frame, populate previous rigid transforms too; history still disabled.
   this.motionPass(!!this.velocity);
   const aoOn=this.options.ao;
   if(aoOn){this.ao.uniforms.uSamples.value=this.cfg.aoSamples;this.ao.uniforms.uContact.value=this.preset!=='low';this.pass(this.ao,this.aoRT);}
   const u=this.resolve.uniforms;u.uColor.value=this.color.texture;u.uAO.value=aoOn?this.aoRT.texture:this.black;u.uUseAO.value=aoOn;u.uHistory.value=valid&&taa?this.read.texture:this.black;u.uHistoryValid.value=valid&&taa;this.pass(this.resolve,this.write);
   const bloomOn=this.options.bloom&&this.hdr;
   if(bloomOn){this.extract.uniforms.uInput.value=this.write.texture;this.pass(this.extract,this.bloomA);
    this.blur.uniforms.uInput.value=this.bloomA.texture;this.blur.uniforms.uStep.value.set(1.45/this.bloomA.width,0);this.pass(this.blur,this.bloomB);
    this.blur.uniforms.uInput.value=this.bloomB.texture;this.blur.uniforms.uStep.value.set(0,1.45/this.bloomA.height);this.pass(this.blur,this.bloomA);}
   const f=this.final.uniforms;f.uInput.value=this.write.texture;f.uBloom.value=bloomOn?this.bloomA.texture:this.black;f.uBloomOn.value=bloomOn;f.uSpatial.value=!taa;f.uMotion.value=valid&&this.options.motion&&active;f.uShutter.value=Math.min(.6,.011/Math.max(dt,.012));this.pass(this.final,null);
   [this.read,this.write]=[this.write,this.read];this.historyValid=true;this.oldVP.copy(this.curVP);this.prevJitter.copy(this.jitter);this.lastPos.copy(c.position);this.lastQuat.copy(c.quaternion);this.frameIndex++;
  }finally{r.setRenderTarget(null);c.projectionMatrix.copy(this.tempProjection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();}
 }
 stats(){return {...this.counts,hdr:this.hdr,quality:this.preset,resolution:[this.width,this.height],scale:this.scale,taa:this.options.taa&&this.hdr,ao:this.options.ao,bloom:this.options.bloom&&this.hdr,motion:this.options.motion,objectVelocity:!!this.velocity,localProbe:!!this.probeReady,interiorProbe:!!this.interiorReady,planarWater:!!this.waters?.some(w=>w.uniforms.uPlanarEnabled.value),materials:{...this.materialCounts}};}
}
