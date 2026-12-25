// Everyone keeps their own face and clothes at every zoom level.
// The camera never turns, only slides and zooms, so a small picture of a
// resident taken from that angle is exact wherever they stand. Pictures are
// taken a few at a time and shared between frames. One draw shows the town.
const likeness=(()=>{
 const cell=96,cols=weakDevice?21:42,capacity=1024
 let rows=weakDevice?21:32
 const headings=weakDevice?8:12,strides=weakDevice?2:6
 const poses={dance:[4,.36],wave:[3,.2],chat:[2,1.4],listening:[2,1.4],sip:[2,1.9],flow:[4,.4],yoga:[2,3],drums:[3,.24],keys:[2,.5],sing:[2,.8],cheer:[3,.25],hug:[1,1]}
 const darkroom=new T.Scene()
 darkroom.add(new T.HemisphereLight('#f1ebff','#ffbdaa',1.9))
 put(darkroom,new T.DirectionalLight('#ffe2ab',2.6),-3,5,3)
 put(darkroom,new T.DirectionalLight('#ffc065',1.81),2,3,-4)
 const eye=new T.OrthographicCamera(-1,1,1,-1,.01,120),view3=V()
 const plate=new T.WebGLRenderTarget(cell,cell,{samples:4,type:T.HalfFloatType})
 const atlas=new T.WebGLRenderTarget(cols*cell,rows*cell,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,colorSpace:T.SRGBColorSpace})
 const copy=new T.ShaderMaterial({uniforms:{map:{value:plate.texture}},depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D map;varying vec2 p;void main(){gl_FragColor=texture2D(map,p);}'})
 const printer=new T.Scene(),sheet=new T.Mesh(new T.PlaneGeometry(2,2),copy)
 sheet.frustumCulled=false;printer.add(sheet)
 const quad=new T.InstancedBufferGeometry()
 quad.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3))
 quad.setIndex([0,1,2,0,2,3])
 const spots=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4),frames=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
 spots.setUsage(T.DynamicDrawUsage);frames.setUsage(T.DynamicDrawUsage)
 quad.setAttribute('spot',spots);quad.setAttribute('frame',frames);quad.instanceCount=0
 const shade={value:1}
 const crowd=new T.Mesh(quad,new T.ShaderMaterial({uniforms:{...lamps,map:{value:atlas.texture},shade,grid:{value:new T.Vector2(1/cols,1/rows)}},transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:lampGLSL+`attribute vec4 spot;attribute vec2 frame;uniform vec2 grid;varying vec2 p;varying vec3 near;
   void main(){p=(frame+position.xy*.98+.5)*grid;near=lampAt(spot.xyz+vec3(0.,0.,.7))*.55;vec4 at=viewMatrix*vec4(spot.xyz,1.);at.xy+=position.xy*spot.w;gl_Position=projectionMatrix*at;}`,
  fragmentShader:`uniform sampler2D map;uniform float shade;varying vec2 p;varying vec3 near;
   void main(){
    vec2 a=dFdx(p)*.25,b=dFdy(p)*.25;
    vec4 c=.25*(texture2D(map,p+a+b)+texture2D(map,p+a-b)+texture2D(map,p-a+b)+texture2D(map,p-a-b));
    if(c.a<.02)discard;
    gl_FragColor=vec4(c.rgb/c.a*(shade+near),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*c.a,c.a);
   }`}))
 crowd.frustumCulled=false;crowd.visible=false;crowd.renderOrder=5;town.add(crowd)
 const facing=V(0,0,1).applyQuaternion(skyCam.quaternion)
 // Oldest first, so the least recently shown picture is replaced.
 const album=new Map(),free=Array.from({length:cols*rows},(_,i)=>cols*rows-1-i)
 let wanted=new Map(),shown=[],serial=0,tick=0
 const drawn=new Map(),rigLimit=weakDevice?36:Infinity
 function throwAway(h){
  for(const part of [h.obj,h.shadow])part.traverse(o=>{
   if(o.geometry&&![unitCube,unitBall,rockShape].includes(o.geometry))o.geometry.dispose()
   for(const m of [o.material].flat())if(m&&![...cache.values()].includes(m)){m.map?.dispose();m.dispose()}
  })
 }
 function rig(c){
  if(c.h.placeholder){
   c.h=person(town,c.look,undefined,c.features)
   dress(c.h,c.features);c.h.dressed=true;shareShapes(c.h)
   c.h.obj.removeFromParent();c.h.shadow.removeFromParent()
  }
  drawn.delete(c);drawn.set(c,c.h)
  if(drawn.size>rigLimit)for(const [old,h] of drawn){
   if(drawn.size<=rigLimit)break
   if(old===c)continue
   if(old.h!==h){drawn.delete(old);continue}
   if(!old.simple||h.obj.parent)continue
   drawn.delete(old);throwAway(h)
   old.h={placeholder:true,obj:new T.Group(),shadow:new T.Group()}
  }
  return c.h
 }
 function studio(c,then){
  const h=rig(c),parents=[h.obj.parent,h.shadow.parent],visible=h.obj.visible
  const saved=[renderer.getRenderTarget(),renderer.autoClear,renderer.getClearAlpha()],colour=renderer.getClearColor(new T.Color())
  darkroom.add(h.obj,h.shadow);h.obj.visible=h.shadow.visible=true
  h.lastMode=null;h.transition=null
  try{return then(h)}
  finally{
   h.lastMode=null;h.transition=null
   h.obj.removeFromParent();h.shadow.removeFromParent()
   if(parents[0])parents[0].add(h.obj)
   if(parents[1])parents[1].add(h.shadow)
   h.obj.visible=h.shadow.visible=visible
   renderer.setRenderTarget(saved[0]);renderer.autoClear=saved[1];renderer.setClearColor(colour,saved[2])
  }
 }
 // How much room this body needs, including wings, rides and tall hats.
 function measure(c,h){
  const b=new T.Box3().setFromObject(h.obj),r=max(abs(b.min.x),abs(b.max.x),abs(b.min.z),abs(b.max.z),.5)
  const low=min(0,b.min.y),high=min(7,max(1.9,b.max.y)),cy=(low+high)/2
  c.frame={fit:c.fit,cy,size:2*min(4.4,max(1.22,r*.95,(high-low)*.43+r*.4))}
 }
 function take(key,{c,a,time}){
  studio(c,h=>{
   moveLocal({...c,h,offset:0},a,time)
   h.shadow.visible=true
   if(c.frame?.fit!==c.fit)measure(c,h)
   const {cy,size}=c.frame,half=size/2
   Object.assign(eye,{left:-half,right:half,top:half,bottom:-half})
   eye.quaternion.copy(skyCam.quaternion);eye.position.copy(view3.set(0,cy,0).addScaledVector(facing,60));eye.updateProjectionMatrix();eye.updateMatrixWorld()
   renderer.autoClear=true;renderer.setClearColor('#000',0)
   renderer.setRenderTarget(plate);renderer.render(darkroom,eye)
   let slot=free.pop()
   if(slot===undefined){
    const [old,entry]=album.entries().next().value
    album.delete(old);slot=entry.slot;entry.slot=-1
   }
   const x=slot%cols,y=Math.floor(slot/cols)
   atlas.viewport.set(x*cell,y*cell,cell,cell)
   renderer.autoClear=false;renderer.setRenderTarget(atlas);renderer.render(printer,eye)
   album.set(key,{slot,x,y,size,cy})
  })
 }
 function draw(c,a){
  c.bakeId??=++serial
  if(c.bakeFit!==c.fit){c.bakeFit=c.fit;c.bakeId=++serial;c.lastPicture=null}
  const mode=a.action,step=tau/headings,heading=((Math.round((a.a||0)/step)%headings)+headings)%headings
  let time=1+c.bakeId%3,n=0,dist=0
  if(mode==='walk'||mode==='carry'){
   n=Math.floor((((a.dist||0)/walkStride)%1+1)%1*strides);dist=(n+(weakDevice?0:.5))/strides*walkStride
   if(c.features?.travelForm&&c.features.travelForm!=='walk')n=n%2
  }else if(!reduced&&!weakDevice){
   const [count,every]=poses[mode]||[1,1]
   n=Math.floor((t+c.bakeId*.37)/every)%count;time+=n*every
  }
  const key=[c.bakeId,mode,a.programme||'',c.greenSlot??'',heading,n].join('|')
  let picture=album.get(key)
  if(picture){album.delete(key);album.set(key,picture);c.lastPicture=picture}
  else{
   wanted.set(key,{c,a:{...a,x:0,y:0,z:0,a:heading*step,dist},time,urgent:!(c.lastPicture?.slot>=0)})
   picture=c.lastPicture
  }
  if(!(picture?.slot>=0)||shown.length>=capacity)return false
  picture.seen=tick+1
  shown.push([a.x,a.y+picture.cy,a.z,picture])
  return true
 }
 // A bigger town needs more pictures at once.
 function grow(){
  if(rows>=32)return
  rows=32;atlas.setSize(cols*cell,rows*cell);crowd.material.uniforms.grid.value.set(1/cols,1/rows)
  for(const p of album.values())p.slot=-1
  album.clear();free.splice(0,free.length,...Array.from({length:cols*rows},(_,i)=>cols*rows-1-i))
 }
 function begin(){shown=[];wanted.clear()}
 function flush(){
  tick++
  crowd.visible=shown.length>0
  if(shown.length){
   const depth=p=>p[0]*facing.x+p[1]*facing.y+p[2]*facing.z
   shown.sort((a,b)=>depth(a)-depth(b))
   shown.forEach(([x,y,z,p],i)=>{spots.setXYZW(i,x,y,z,p.size);frames.setXY(i,p.x,p.y)})
   spots.needsUpdate=frames.needsUpdate=true
  }
  quad.instanceCount=shown.length
  shade.value=mix(1.02,.5,darkness)
  if(!wanted.size||weakDevice&&tick%2)return
  // New faces come first. Everyone else keeps their last picture meanwhile.
  const list=[...wanted].sort((a,b)=>Number(b[1].urgent)-Number(a[1].urgent)||Number(!!a[1].c.h.placeholder)-Number(!!b[1].c.h.placeholder)),until=performance.now()+(weakDevice?5:8)
  for(const [key,job] of list.slice(0,weakDevice?2:6)){
   // Every picture is on show. A new one would only push out somebody else's.
   if(!free.length&&album.values().next().value.seen===tick)break
   take(key,job)
   if(performance.now()>until)break
  }
 }
 // Small head-and-shoulders pictures for Find, cards and lists.
 const prints=new Map(),queue=new Map()
 let pumping=false
 function shoot(c){
  return studio(c,h=>{
   pose(h,1.3,'idle',0,0,0,.36);h.shadow.visible=false
   h.obj.updateMatrixWorld(true)
   const at=h.head.getWorldPosition(V()),half=.52,size=144
   Object.assign(eye,{left:-half,right:half,top:half,bottom:-half})
   eye.position.set(at.x,at.y+.5,at.z+12);eye.lookAt(at.x,at.y-.04,at.z);eye.updateProjectionMatrix();eye.updateMatrixWorld()
   const old=renderer.getViewport(new T.Vector4())
   renderer.setRenderTarget(null);renderer.autoClear=true;renderer.setClearColor('#f6d9a4',1)
   renderer.setViewport(0,0,size,size);renderer.render(darkroom,eye)
   const out=document.createElement('canvas');out.width=out.height=size
   out.getContext('2d').drawImage(canvas,0,canvas.height-size,size,size,0,0,size,size)
   renderer.setViewport(old)
   return out.toDataURL('image/jpeg',.86)
  })
 }
 function pump(){
  const next=queue.entries().next().value
  if(!next){pumping=false;return}
  const [id]=next,c=guestKey.get(id);queue.delete(id)
  if(c)try{const url=shoot(c);prints.set(id,{fit:c.fit,url});window.onPortrait?.(id,url)}catch(e){console.warn('No portrait',e)}
  setTimeout(pump,12)
 }
 // Whole figures and homes on a clear background, for the Homies page.
 function cutout(scene,box,w,h,tilt){
  if(canvas.width<w||canvas.height<h)return ''
  const mid=box.getCenter(V()),span=box.getSize(V())
  const tall=min(7,max((span.y+tilt*span.z*.5)*1.1,(span.x+tilt*span.z*.25)*1.1*h/w,2))/2,wide=tall*w/h
  Object.assign(eye,{left:-wide,right:wide,top:tall,bottom:-tall})
  eye.position.set(mid.x+tilt*7,mid.y+2+tilt*13,mid.z+30);eye.lookAt(mid);eye.updateProjectionMatrix();eye.updateMatrixWorld()
  const saved=[renderer.getRenderTarget(),renderer.autoClear,renderer.getClearAlpha()],colour=renderer.getClearColor(new T.Color()),old=renderer.getViewport(new T.Vector4()),ratio=renderer.getPixelRatio()
  const flat=back=>{
   renderer.setRenderTarget(null);renderer.autoClear=true;renderer.setClearColor(back,1)
   renderer.setViewport(0,0,w/ratio,h/ratio);renderer.render(scene,eye)
   const out=document.createElement('canvas');out.width=w;out.height=h
   const ctx=out.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,canvas.height-h,w,h,0,0,w,h)
   return [out,ctx,ctx.getImageData(0,0,w,h)]
  }
  const [out,ctx,dark]=flat('#000'),light=flat('#fff')[2],a=dark.data,b=light.data
  renderer.setViewport(old);renderer.setRenderTarget(saved[0]);renderer.autoClear=saved[1];renderer.setClearColor(colour,saved[2])
  for(let i=0;i<a.length;i+=4){
   const clear=clamp((b[i]-a[i]+b[i+1]-a[i+1]+b[i+2]-a[i+2])/765),solid=1-clear
   if(solid>.004)for(let k=0;k<3;k++)a[i+k]=min(255,a[i+k]/solid)
   a[i+3]=255*solid
  }
  ctx.putImageData(dark,0,0)
  return out.toDataURL('image/webp',.9)
 }
 // plain draws a fresh body, without whatever they happen to be holding right now.
 window.residentFigure=(id,w=360,h=450,plain=false)=>{
  const c=guestKey.get(id)
  if(!c)return ''
  const now=c.h,had=drawn.has(c)
  if(plain)c.h={placeholder:true,obj:new T.Group(),shadow:new T.Group()}
  try{return studio(c,b=>{
   pose(b,1.3,'idle',0,0,0,.36);b.shadow.visible=false;b.obj.updateMatrixWorld(true)
   const box=new T.Box3().setFromObject(b.obj),mid=(box.min.x+box.max.x)/2
   // Wide rides and wings may touch the edge. The person stays large.
   box.min.x=max(box.min.x,-1.5);box.max.x=min(box.max.x,1.5);box.max.y=min(box.max.y,4)
   return cutout(darkroom,box,w,h,0)
  })}finally{
   if(plain){if(!c.h.placeholder)throwAway(c.h);c.h=now;had?drawn.set(c,now):drawn.delete(c)}
  }
 }
 window.residentHome=(id,w=480,h=400)=>{
  const c=guestKey.get(id)
  if(!c?.features?.shape)return ''
  const home=new T.Group();cottage(home,c.features);homeSign(home,c.features);fuse(home)
  const was=settle.amount.value;settle.amount.value=0
  darkroom.add(home);home.updateMatrixWorld(true)
  try{return cutout(darkroom,new T.Box3().setFromObject(home),w,h,1)}
  finally{settle.amount.value=was;home.removeFromParent();home.traverse(o=>{if(o.geometry&&![unitCube,unitBall,rockShape].includes(o.geometry))o.geometry.dispose()})}
 }
 window.residentPortrait=id=>{
  const c=guestKey.get(id),print=prints.get(id)
  if(!c)return ''
  if(print?.fit===c.fit)return print.url
  queue.set(id,true)
  if(!pumping){pumping=true;setTimeout(pump,0)}
  return ''
 }
 window.likenessStats=()=>({pictures:album.size,waiting:wanted.size,shown:shown.length,rigs:drawn.size})
 return {begin,draw,flush,rig,grow}
})()
