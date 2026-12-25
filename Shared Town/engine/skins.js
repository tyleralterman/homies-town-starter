// One switch for how the town looks. The active skin comes from skins/.
let skin=null,skinPaint=[0,0,0],skinReady=false,dressed=null,dressItems=[],fire=null
const skinLayer=group(town),yardLayer=group(town)
// Average open ground in each painted plate, sunrise to night.
const groundBase=[[.585,.548,.356],[.684,.747,.537],[.614,.648,.434],[.395,.287,.213],[.188,.225,.273],[.151,.245,.248]]
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255)
function blend(list,v,w,u){const a=list[v],b=list[w];return a.map((x,i)=>mix(x,b[i],u))}
function paintSkin(v,w,u){
 skinPaint=[v,w,u]
 uniforms.grade.value.set(...skin?.grade?blend(skin.grade,v,w,u):[1,1,1])
 const on=skin&&uniforms.cover.value
 uniforms.base.value.set(...blend(groundBase,v,w,u))
 for(const k of ['land','leaf']){
  const p=on&&(season?.leaves?season:skin)[k]
  if(p)uniforms[k].value.set(...blend(p.tones.map(rgb),v,w,u),p.amount);else uniforms[k].value.set(0,0,0,0)
 }
 uniforms.cap.value=on&&skin.cap||0
 settle.amount.value=skin?.settle?.amount||0
 if(skin?.settle)settle.tone.value.setRGB(...blend(skin.settle.tones.map(rgb),v,w,u),T.SRGBColorSpace)
 airPainted=air.pack
 // A holiday with bare ground is only white while there is snow in New York.
 if(on&&skin.bare){
  const lies=curve(air.pack*1.25),l=uniforms.land.value,b=blend(skin.bare.tones.map(rgb),v,w,u)
  l.set(...[l.x,l.y,l.z].map((c,i)=>mix(b[i],c,lies)),mix(skin.bare.amount,l.w,lies))
  uniforms.cap.value*=lies;settle.amount.value*=lies
 }
 if(!on||!season?.leaves)return
 // Each tree has its own colour, so here the leaf uniform is only the light.
 uniforms.leaf.value.set(...blend(leafLight.map(rgb),v,w,u),1)
 // Snow covers whatever the season left on the ground.
 const deep=curve(air.pack*1.25),l=uniforms.land.value,white=blend(snow.tones.map(rgb),v,w,u)
 l.set(...white.map((c,i)=>mix([l.x,l.y,l.z][i],c,deep)),mix(l.w,.94,deep))
 uniforms.cap.value=.86*deep;settle.amount.value=.9*deep
 if(deep)settle.tone.value.setRGB(...blend(snow.settle.map(rgb),v,w,u),T.SRGBColorSpace)
}
const bulbUniforms={px:{value:1},time:bulbTime,dark:bulbDark,still:{value:0}}
const bulbMaterial=new T.ShaderMaterial({uniforms:bulbUniforms,transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
 vertexShader:`attribute vec3 tint;attribute vec2 bulb;uniform float px,time,still;varying vec3 col;varying float glow,tiny,soft;
 void main(){col=tint;soft=step(bulb.x,0.);float w=sin(time*(1.1+fract(bulb.y*7.3))+bulb.y*40.);glow=mix(.82+.3*w,1.,still);
  float s=abs(bulb.x)*px*5.6;tiny=smoothstep(9.,3.,s);gl_PointSize=clamp(s,3.4,mix(190.,420.,soft));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z-=.0024;}`,
 fragmentShader:`uniform float dark;varying vec3 col;varying float glow,tiny,soft;
 void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float core=smoothstep(mix(.27,.72,tiny),mix(.17,.3,tiny),r)*(1.-soft);
  float halo=pow(1.-r,2.4)*(.16+.78*dark)*(1.-tiny*.55);vec3 c=mix(col,vec3(1.,.98,.9),.42*smoothstep(.2,.0,r));
  gl_FragColor=vec4((c*core*(.92+.1*glow)+col*halo*glow),core*.96);}`})
function bulbs(parent,list){
 if(!list.length)return
 const g=new T.BufferGeometry(),pos=[],tint=[],b=[]
 for(const [x,y,z,c,s] of list){pos.push(x,y,z);tint.push(...rgb(c));b.push(s,(x*12.9898+z*78.233)%1)}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('tint',new T.Float32BufferAttribute(tint,3));g.setAttribute('bulb',new T.Float32BufferAttribute(b,2))
 const p=new T.Points(g,bulbMaterial);p.frustumCulled=false;p.renderOrder=20;parent.add(p);return p
}
// Decorations bring their own snow, so nothing settles on them.
const propMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.73})
function skinKit(layer){
 const lights=[],moving=[],glows=[],paper=[],panes=[],shafts=[],cast=[]
 const kit={T,group,box,ball,tube,ring,line,path,V,root:group(layer),moving,weak:weakDevice,
  // Painted trees and rooflines, and the walking paths, for skins to light up.
  trees:marks.trees.map(([x,y,z,deep])=>({x:x/20,y:y/20,z:z/20,deep:!!deep})),
  roofs:marks.roofs.map(([x,y,z,id])=>({x:x/20,y:y/20,z:z/20,id})),
  // What shines in the painting itself, with its colour and size.
  lamps:marks.lamps.map(([x,y,z,c,n,id])=>({x:x/20,y:y/20,z:z/20,c,n,id})),
  paths:surveyMap.paths,channel,stream:streamWidth,land:landY,ground:landY,
  // Animated pieces live here. Everything under root is merged into one mesh.
  live:group(layer),
  at(u,d){const [x,z]=xy(u,d);return [x,landY(x,z),z]},
  place(u,d,yaw=0,scale=1,lift=0){const g=group(kit.root,...kit.at(u,d));g.position.y+=lift;g.rotation.y=yaw;g.scale.setScalar(scale);g.updateMatrixWorld(true);return g},
  // A bulb throws a little of its colour on its surroundings. A glow is light
  // without a bulb: colour, reach in metres, strength.
  light(x,y,z,c,s=.07,p=1){lights.push([x,y,z,c,s]);if(p)glows.push([x,y,z,c,1.2+s*8,s*1.7*p])},
  // A soft halo around something that already shines.
  halo(x,y,z,c,s=1){lights.push([x,y,z,c,-s])},
  glow(x,y,z,c,reach=7,p=1){glows.push([x,y,z,c,reach,p])},
  // A shaft of light in the air, wide at the far end. sway makes it sweep.
  beam(from,to,c,{w0=.1,w1=1,p=.3,sway=0,speed=.2}={}){shafts.push([from,to,c,w0,w1,p,sway,speed])},
  // A pattern of light on the ground: glass, star, flake, spots, ice, frame, mist, ripple.
  cast(kind,x,z,w,l,c,p=.5,yaw=0,y=null){cast.push([kind,x,z,w,l,c,p,yaw,y])},
  spot(x,z,yaw=0,scale=1,lift=0){const g=group(kit.root,x,landY(x,z)+lift,z);g.rotation.y=yaw;g.scale.setScalar(scale);g.updateMatrixWorld(true);return g},
  glowOn(g,x,y,z,c,reach,p){g.updateWorldMatrix(true,false);kit.glow(...V(x,y,z).applyMatrix4(g.matrixWorld).toArray(),c,reach,p)},
  // A lit window pane.
  pane(g,x,y,z,w,h,c){g.updateWorldMatrix(true,false);panes.push([g.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).scale(V(w,h,.02)),c])},
  // A paper lantern, lit from inside.
  lantern(x,y,z,c,s=.4,p=1){paper.push([x,y,z,c,s]);lights.push([x,y,z,c,s*.95,1]);glows.push([x,y,z,c,3+s*10,s*2.4*p])},
  // Bulbs on a prop use the prop's own coordinates.
  on(g,x,y,z,c,s=.07){g.updateWorldMatrix(true,false);const p=V(x,y,z).applyMatrix4(g.matrixWorld);kit.light(p.x,p.y,p.z,c,s)},
  string(a,b,{sag=.6,gap=.7,colours=['#ffd27a'],size=.08,wire='#26352f'}={}){
   const p=V(...a),q=V(...b),n=max(2,Math.round(p.distanceTo(q)/gap)),pts=[]
   for(let i=0;i<=n;i++){const f=i/n,s=p.clone().lerp(q,f);s.y-=4*sag*f*(1-f);pts.push(s);if(i&&i<n)kit.light(s.x,s.y-.05,s.z,colours[i%colours.length],size)}
   if(wire)for(let i=0;i<n;i+=2)line(kit.root,wire,pts[i].toArray(),pts[min(n,i+2)].toArray(),.014,.014,4)
  },
  stringOn(g,a,b,options){g.updateWorldMatrix(true,false);const w=p=>V(...p).applyMatrix4(g.matrixWorld).toArray();kit.string(w(a),w(b),options)},
  // Flowers or fallen leaves: [x,y,z,colour,size] each.
  scatter(kind,list){scatter(layer,kind,list)},clear:clearGround,
  // Lights that travel. where(i,time) returns a point.
  drift(count,where,colours,size){
   const p=bulbs(layer,Array.from({length:count},(_,i)=>[...where(i,0),colours[i%colours.length],size])),a=p.geometry.attributes.position
   moving.push(t=>{for(let i=0;i<count;i++)a.setXYZ(i,...where(i,t));a.needsUpdate=true})
  },
  done(){fuse(kit.root,propMaterial);lanterns(layer,paper);windows(layer,panes);beams(layer,shafts);castPatterns(layer,cast);bulbs(layer,lights);layer.userData.glows=glows}}
 return kit
}
const paperMaterial=new T.ShaderMaterial({toneMapped:false,uniforms:{dark:bulbUniforms.dark},
 vertexShader:`varying vec3 n,tone;varying float h;void main(){n=normalize(normalMatrix*mat3(instanceMatrix)*normal);h=position.y;tone=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float dark;varying vec3 n,tone;varying float h;void main(){float f=max(0.,n.z);vec3 c=mix(tone*.7,min(vec3(1.),tone*1.12+vec3(.16,.12,.05)),f*(.55+.45*dark));
  c*=.93+.07*smoothstep(-.4,.4,sin(h*22.));if(abs(h)>.95)c=vec3(.42,.24,.13);gl_FragColor=vec4(c,1.);}`})
function lanterns(parent,list){
 if(!list.length)return
 const m=new T.InstancedMesh(new T.SphereGeometry(1,weakDevice?8:12,weakDevice?6:9),paperMaterial,list.length),o=new T.Object3D(),tint=new T.Color()
 list.forEach(([x,y,z,c,s],i)=>{o.position.set(x,y,z);o.scale.set(s,s*1.12,s);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,tint.setRGB(...rgb(c)))})
 m.frustumCulled=false;parent.add(m)
}
const paneMaterial=new T.MeshBasicMaterial({toneMapped:false})
function windows(parent,list){
 if(!list.length)return
 const m=new T.InstancedMesh(new T.BoxGeometry(),paneMaterial,list.length),tint=new T.Color()
 list.forEach(([at,c],i)=>{m.setMatrixAt(i,at);m.setColorAt(i,tint.set(c))})
 m.frustumCulled=false;parent.add(m)
}
const relight=()=>bakeLamps(skinLayer.userData.glows||[],yardLayer.userData.glows||[])
function emptyLayer(layer){
 layer.userData.glows=[]
 layer.traverse(o=>{if(o.geometry&&![unitCube,unitBall,rockShape].includes(o.geometry))o.geometry.dispose()})
 layer.clear()
}
// The top edge of a building as the camera sees it, so lights can follow any
// shape. One point about every 40 cm, always on the building itself.
function skyline(groups,step=.42){
 const right=V(),up=V(),toward=V(),best=new Map(),p=[V(),V(),V()]
 skyCam.updateMatrixWorld();skyCam.matrixWorld.extractBasis(right,up,toward)
 for(const g of groups)g.traverseVisible(o=>{
  const at=o.isMesh&&o.geometry?.attributes.position,ix=o.geometry?.index
  if(!at||o.isInstancedMesh)return
  o.updateWorldMatrix(true,false)
  for(let i=0,n=ix?ix.count:at.count;i+2<n;i+=3){
   for(let j=0;j<3;j++)p[j].fromBufferAttribute(at,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld)
   for(let j=0;j<3;j++){
    let a=p[j],b=p[(j+1)%3],r=a.dot(right),s=b.dot(right)
    if(r>s){[a,b]=[b,a];[r,s]=[s,r]}
    for(let k=Math.ceil(r/step);k*step<=s;k++){
     const q=a.clone().lerp(b,s-r<1e-6?0:(k*step-r)/(s-r)),h=q.dot(up)
     if(!(best.get(k)?.h>=h))best.set(k,{h,q})
    }
   }
  }
 })
 const keys=[...best.keys()].sort((a,b)=>a-b),h=k=>best.get(k)?.h??-Infinity
 // Flagpoles and antennae stay dark.
 return keys.filter(k=>!(h(k)-h(k-1)>1&&h(k)-h(k+1)>1)).map(k=>best.get(k).q.addScaledVector(toward,.12).toArray())
}
window.dressTown=items=>{
 dressItems=items
 if(!skinReady)return
 emptyLayer(yardLayer)
 if(!skin?.home)return relight()
 const kit=skinKit(yardLayer)
 for(const item of items){
  const p=item.style&&addresses.get(item.id)
  if(!p)continue
  const g=group(kit.root,p.x,p.y,p.depth);g.rotation.y=p.yaw;g.scale.setScalar(.75);g.updateMatrixWorld(true)
  skin.home({...kit,root:g,style:item.style},item.plot)
 }
 if(skin.venue)for(const [key,groups] of window.venueGroups||[]){const there=groups.filter(g=>g.parent);if(there.length)skin.venue(kit,key,skyline(there))}
 kit.done();relight()
}
function fireworks(on){
 if(!on){if(fire){fire.geometry.dispose();fire.material.dispose();fire.removeFromParent();fire=null}return}
 if(fire)return
 const shells=7,each=weakDevice?46:90,seed=[],kind=[],colours=['#ffd36b','#ff6b81','#7fe3ff','#c79bff','#9dffb0'],tint=[]
 for(let s=0;s<shells;s++)for(let i=0;i<each;i++){const a=i*2.399,r=.18+.82*Math.sqrt(abs(sin(i*78.233+s)*437.58)%1);seed.push(cos(a)*r,sin(a)*r,0);kind.push(s,i/each);tint.push(...rgb(colours[s%5]))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(seed,3));g.setAttribute('kind',new T.Float32BufferAttribute(kind,2));g.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
 fire=new T.Points(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{time:bulbUniforms.time,crop:uniforms.crop,dpr:{value:1}},
  vertexShader:`attribute vec2 kind;attribute vec3 tint;uniform float time,dpr;uniform vec4 crop;varying vec3 col;varying float a;
  void main(){float c=time/3.4+kind.x*.37,n=floor(c),f=fract(c);vec2 at=vec2(fract(sin(n*12.9+kind.x*78.2)*437.5)*1.7-.35,-.02+.13*fract(sin(n*39.3+kind.x*11.1)*914.7));
   float o=1.-pow(1.-f,3.);vec2 p=at+position.xy*vec2(.078,.117)*o;p.y+=.05*f*f;a=(1.-f)*smoothstep(0.,.05,f)*(.6+.4*sin(time*30.+kind.y*60.)*f);col=tint;
   vec2 q=(p-crop.xy)*crop.z;gl_Position=vec4(q.x/crop.w*2.-1.,1.-q.y*2.,-1.,1.);gl_PointSize=max(3.,6.5*crop.z*dpr);}`,
  fragmentShader:'varying vec3 col;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(col*1.5,a*smoothstep(1.,.2,r));}'}))
 fire.frustumCulled=false;fire.renderOrder=39;root.add(fire)
}
async function applySkin(next){
 if(next?.time!==skin?.time){$('time').value=String(next?.time??2);if(ready)lighting()}
 skin=next
 if(skin&&!uniforms.cover.value){
  const tex=await loader.loadAsync(coverImage).catch(()=>null)
  uniforms.cover.value=tex
  if(skin!==next)return
 }
 seasonDay=Math.floor(townDay(weatherTime()));season=skin?.at?.(seasonDay)||null;plant(season)
 readWeather();airSnap=true
 for(const k in air)air[k]=airAim[k]
 paintSkin(...skinPaint)
 emptyLayer(skinLayer);dressed=null
 if(skin?.decorate){const kit=skinKit(skinLayer);skin.decorate(kit,seasonDay);kit.done();dressed=kit}
 window.dressTown(dressItems)
 window.townSkin=skin?.id||'classic';window.townDressed=!!skin?.home
 for(const d of new Set([document,window.parent.document]))d.documentElement.dataset.skin=window.townSkin
 window.onTownSkin?.(window.townSkin)
}
const skinChoice=()=>{
 const url=new URLSearchParams(location.search).get('skin')
 let kept=null;try{kept=localStorage.getItem('homietown.look')}catch{}
 const id=url||kept
 return id==='classic'?null:townSkins.find(s=>s.id===id)||skinToday()
}
window.townWeather=()=>({...air});window.setTownSkin=id=>{
 try{if(id==='auto')localStorage.removeItem('homietown.look');else localStorage.setItem('homietown.look',id)}catch{}
 return applySkin(skinChoice())
}
function initializeSkins(){
 const pick=$('look');let kept='auto'
 try{kept=localStorage.getItem('homietown.look')||'auto'}catch{}
 if(pick){
  pick.add(new Option('In season','auto'));pick.add(new Option('Classic','classic'))
  for(const s of townSkins)pick.add(new Option(s.name,s.id))
  pick.value=[...pick.options].some(o=>o.value===kept)?kept:'auto'
  pick.onchange=()=>window.setTownSkin(pick.value)
 }
 makeWeather();skinReady=true;applySkin(skinChoice())
 // Someone may keep the town open past the last day.
 setInterval(()=>{if(skinChoice()!==skin||skin&&Math.floor(townDay(weatherTime()))!==seasonDay)applySkin(skinChoice())},60000)
}
function stepSkin(now){
 const dpr=canvas.width/(canvas.clientWidth||1)
 skinLayer.visible=yardLayer.visible=!!skin&&!room
 bulbUniforms.px.value=canvas.width*view.z/(61.5*cropWidth)
 bulbUniforms.time.value=reduced||paused?0:now;bulbUniforms.still.value=reduced||paused?1:0
 bulbUniforms.dark.value=darkness
 lamps.lampTime.value=reduced||paused?0:t
 lampStrength=uniforms.lampPower.value=skin?.glow?skin.glow*mix(.1,1,curve((darkness-.1)/.68)):0
 const air=!room&&skin?.air
 hem.color.set(air?air.sky:'#f1ebff');hem.groundColor.set(air?air.ground:'#ffbdaa')
 if(air){const d=mix(1,air.dim,darkness);hem.intensity*=d;sun.intensity*=d;rim.intensity*=d}
 stepWeather(now)
 const show=!!skin&&!room&&!reduced&&skin.night?.(new Date(),darkness)==='fireworks'
 fireworks(show);if(fire)fire.material.uniforms.dpr.value=dpr
 if(dressed&&!reduced&&!paused)for(const f of dressed.moving)f(now)
}
// A phone may drop the graphics in the background. Paint the lamps again after.
canvas.addEventListener('webglcontextrestored',()=>setTimeout(relight,300))
