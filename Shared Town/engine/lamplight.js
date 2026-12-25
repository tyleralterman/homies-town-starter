// Practical lights. Every bulb, lantern and fire a skin hangs also throws its
// colour on whatever stands near it. The work happens once, when the
// decorations change: each source is painted into two small maps, one laid over
// the painted valley (using its real depth) and one seen from above for homes
// and people. A frame then costs one extra texture read, however many lights.
const bulbTime={value:0},bulbDark={value:0}
const lampBox=new T.Vector4(-92,-34,184,150)
const lampMap=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const lampPlate=lampMap(weakDevice?1024:2048,weakDevice?410:820),lampGround=lampMap(weakDevice?256:512,weakDevice?208:416)
const lamps={lampGround:{value:lampGround.texture},lampPower:{value:0},lampEye:{value:new T.Matrix4()},lampBox:{value:lampBox},lampTime:{value:0}}
uniforms.lamps.value=lampPlate.texture
let lampStrength=0
// Interiors and portraits have their own lighting, so only the town is lit.
root.onBeforeRender=(_,__,cam)=>{lamps.lampPower.value=room?0:lampStrength;lamps.lampEye.value.copy(cam.matrixWorld)}
root.onAfterRender=()=>{lamps.lampPower.value=0}
const lampGLSL=`uniform sampler2D lampGround;uniform vec4 lampBox;uniform float lampPower,lampTime;
 vec3 lampAt(vec3 p){vec2 q=(p.xz-lampBox.xy)/lampBox.zw;
  vec3 g=texture2D(lampGround,q).rgb*lampPower;
  // Many lights together should colour a thing, not bleach it.
  g*=.95/(.95+max(g.r,max(g.g,g.b)));
  return g*(1.+.07*sin(lampTime*5.3+p.x*.7)*sin(lampTime*3.1+p.z*.9));}\n`
function lampLit(s){
 Object.assign(s.uniforms,lamps)
 s.fragmentShader=lampGLSL+'uniform mat4 lampEye;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 if(lampPower>0.){vec3 lampPos=(lampEye*vec4(-vViewPosition,1.)).xyz,lampDir=mat3(lampEye)*normal;
  reflectedLight.directDiffuse+=diffuseColor.rgb*lampAt(lampPos+lampDir*1.2)*(.72+.28*lampDir.y);}`)
}
for(const kind of [T.MeshStandardMaterial,T.MeshLambertMaterial])kind.prototype.onBeforeCompile=lampLit
for(const m of [homeMaterial,padMaterial,blockMaterial]){const snowed=m.onBeforeCompile;m.onBeforeCompile=s=>{snowed(s);lampLit(s)}}
const lampQuad=new T.InstancedBufferGeometry()
lampQuad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));lampQuad.setIndex([0,1,2,0,2,3])
const lampBrush=(vertexShader,fragmentShader)=>new T.ShaderMaterial({uniforms:{depth:uniforms.depth,box:{value:lampBox},eye:{value:skyCam.matrixWorldInverse}},depthTest:false,depthWrite:false,toneMapped:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader,fragmentShader})
const falloff='float fall(float d){float e=max(0.,1.-d*d);return e*e/(1.+7.*d*d);}'
const valleyBrush=lampBrush(`attribute vec4 at;attribute vec3 hue;uniform mat4 eye;varying vec2 tex;varying vec3 lamp,col;varying float r;
 void main(){lamp=(eye*vec4(at.xyz,1.)).xyz;r=at.w;col=hue;vec2 v=lamp.xy+position.xy*r;
  tex=vec2(.5+v.x/276.75,.7+v.y/102.5);gl_Position=vec4(tex*2.-1.,0.,1.);}`,
 `uniform sampler2D depth;varying vec2 tex;varying vec3 lamp,col;varying float r;${falloff}
 vec3 seen(vec2 q){vec2 d=texture2D(depth,q).rg;return vec3((q.x-.5)*276.75,(q.y-.7)*102.5,-(75.+164.*(d.x+d.y/255.)+.033));}
 // Walk from the snow to the lamp. Anything painted in between casts a shadow.
 float shade(vec3 p){vec3 to=lamp-p;float open=1.,jig=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<STEPS;i++){float f=(float(i)+jig)/float(STEPS);vec3 q=p+to*f;float over=seen(vec2(.5+q.x/276.75,.7+q.y/102.5)).z-q.z;
   open=min(open,1.-smoothstep(.25,.8,over)*(1.-smoothstep(5.,8.,over))*smoothstep(.0,.12,f)*smoothstep(1.,.86,f));}return open;}
 void main(){vec3 p=seen(tex),to=lamp-p;float d=length(to)/r;if(d>1.)discard;
  vec2 s=vec2(.0011,.0027);vec3 n=cross(seen(tex+vec2(s.x,0.))-p,seen(tex+vec2(0.,s.y))-p);n=normalize(n+vec3(0.,0.,1e-5));
  float open=r>6.5?mix(.12,1.,shade(p)):1.;
  gl_FragColor=vec4(col*fall(d)*open*(.42+.58*max(0.,dot(n,normalize(to)))),1.);}`.replaceAll('STEPS',weakDevice?'24':'64'))
const groundBrush=lampBrush(`attribute vec4 at;attribute vec3 hue;uniform vec4 box;varying vec2 q;varying vec3 col;
 void main(){q=position.xy;col=hue;gl_Position=vec4((at.xz+q*at.w-box.xy)/box.zw*2.-1.,0.,1.);}`,
 `varying vec2 q;varying vec3 col;${falloff} void main(){float d=length(q);if(d>1.)discard;gl_FragColor=vec4(col*fall(d),1.);}`)
const lampScene=new T.Scene(),lampSheet=new T.Mesh(lampQuad,valleyBrush);lampSheet.frustumCulled=false;lampScene.add(lampSheet)
let lampJob=0
// Neighbouring bulbs merge into one pool of their average colour.
function gather(list){
 const cells=new Map(),out=[]
 for(const g of list){
  const [x,y,z,c,r,p]=g
  if(r>3.4){out.push([x,y,z,rgb(c).map(v=>v**2.2*p),r]);continue}
  const key=[x,y,z].map(v=>Math.floor(v/1.1)).join()
  const s=cells.get(key)||[0,0,0,[0,0,0],0,0];cells.set(key,s)
  s[0]+=x;s[1]+=y;s[2]+=z;rgb(c).forEach((v,i)=>s[3][i]+=v**2.2*p);s[4]=max(s[4],r);s[5]++
 }
 for(const [x,y,z,c,r,n] of cells.values())out.push([x/n,y/n,z/n,c,r])
 window.lampCount=[list.length,out.length]
 return out
}
async function bakeLamps(...lists){
 const id=++lampJob
 if(!uniforms.depth.value)await getPlate('depth').then(d=>uniforms.depth.value??=d)
 // Several changes in one go share a single repaint.
 await new Promise(requestAnimationFrame)
 if(id!==lampJob)return
 const list=gather(lists.flat()),at=new Float32Array(list.length*4),hue=new Float32Array(list.length*3)
 list.forEach(([x,y,z,c,r],i)=>{at.set([x,y,z,r],i*4);hue.set(c,i*3)})
 lampQuad.setAttribute('at',new T.InstancedBufferAttribute(at,4));lampQuad.setAttribute('hue',new T.InstancedBufferAttribute(hue,3))
 lampQuad.instanceCount=list.length
 const saved=[renderer.getRenderTarget(),renderer.autoClear,renderer.getClearAlpha()],colour=renderer.getClearColor(new T.Color())
 renderer.autoClear=true;renderer.setClearColor('#000',1)
 for(const [target,brush] of [[lampPlate,valleyBrush],[lampGround,groundBrush]]){lampSheet.material=brush;lampSheet.visible=list.length>0;renderer.setRenderTarget(target);renderer.render(lampScene,skyCam)}
 renderer.setRenderTarget(saved[0]);renderer.autoClear=saved[1];renderer.setClearColor(colour,saved[2])
}
