// Draws 3D gifts. One small WebGL picture is shared by every gift on screen and copied
// into ordinary canvases, so a shelf of gifts costs a phone one graphics context, not nine.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
const PI=Math.PI,rad=PI/180,loop=4.8
const still=matchMedia('(prefers-reduced-motion: reduce)')
let quality=1,slow=0,last=0,gl=null,env=null,frame=0,idle=0,watch=0,failed=0
const shown=new Map(),built=new Map(),geometry=new Map()

function lathe(points,n=36){return new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),n)}
function flat(draw){
 const s=new T.Shape();draw(s)
 const g=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelThickness:.18,bevelSize:.07,bevelSegments:4,curveSegments:18})
 g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3()),c=g.boundingBox.getCenter(new T.Vector3())
 g.translate(-c.x,-c.y,-c.z);g.scale(1/size.x,1/size.y,1/size.z);return g
}
const round=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const unit={
 ball:()=>new T.SphereGeometry(.5,36,24),
 bead:()=>new T.SphereGeometry(.5,16,11),
 tube:()=>lathe([[0,-.5],[.44,-.5],[.485,-.485],[.5,-.45],[.5,.45],[.485,.485],[.44,.5],[0,.5]]),
 cone:()=>lathe([[0,-.5],[.46,-.5],[.5,-.47],[.485,-.43],[.05,.45],[.025,.49],[0,.5]]),
 dome:()=>lathe([[0,-.5],...round(16,u=>[.5*Math.cos(u*PI/2),-.5+Math.sin(u*PI/2)])]),
 drop:()=>lathe(round(28,u=>{const a=u*PI;return [.5*Math.sin(a)*Math.pow(Math.sin(a/2+PI/2),1.1)*1.3,-.5*Math.cos(a)]}).map(([x,y])=>[Math.max(0,Math.min(.5,x)),y])),
 cup:()=>lathe([[0,-.5],[.3,-.5],[.36,-.47],[.5,.46],[.49,.5],[.455,.5],[.44,.46],[.31,-.38],[0,-.4]]),
 heart:()=>flat(s=>{s.moveTo(0,-1);s.bezierCurveTo(-.35,-.6,-1.1,-.15,-1.1,.42);s.bezierCurveTo(-1.1,.95,-.35,1.12,0,.5);s.bezierCurveTo(.35,1.12,1.1,.95,1.1,.42);s.bezierCurveTo(1.1,-.15,.35,-.6,0,-1)}),
 star:()=>flat(s=>{for(let i=0;i<10;i++){const a=PI/2+i*PI/5,r=i%2?.48:1;s[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}s.closePath()}),
 wedge:()=>flat(s=>{s.moveTo(-1,-.8);s.lineTo(1,-.8);s.lineTo(0,.9);s.closePath()}),
 leaf:()=>flat(s=>{s.moveTo(0,-1);s.quadraticCurveTo(-.95,-.1,0,1);s.quadraticCurveTo(.95,-.1,0,-1)})
}
function shapeFor(kind,w,h,d){
 const sized={box:1,capsule:1,ring:1,arc:1}[kind],key=sized?[kind,w,h,d].join():kind
 if(geometry.has(key))return geometry.get(key)
 let g
 if(kind==='box')g=new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d)*.2)
 else if(kind==='capsule'){const r=Math.min(w,h)/2;g=new T.CapsuleGeometry(r,Math.max(.001,h-2*r),8,22);g.scale(w/(2*r),1,d/(2*r))}
 else if(kind==='ring'||kind==='arc'){
  // The size is the outside edge, and d is how thick the hoop is.
  const t=Math.min(d,Math.min(w,h)*.9)/2,r=Math.max(.02,w/2-t)
  g=new T.TorusGeometry(r,t,14,44,kind==='arc'?PI:2*PI)
  if(kind==='arc')g.translate(0,-w/4,0)
  g.scale(1,kind==='arc'?h/(w/2):h/w,1)
 }else g=unit[kind]()
 geometry.set(key,g);return g
}
function paint(color,finish){
 const c=new T.Color(color)
 if(finish==='glow')return new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.15,roughness:.5})
 if(finish==='metal')return new T.MeshStandardMaterial({color:c,metalness:.72,roughness:.26,envMapIntensity:1.9})
 if(finish==='glass')return new T.MeshPhysicalMaterial({color:c,transparent:true,opacity:.17,roughness:.04,clearcoat:1,envMapIntensity:1.9,depthWrite:false,side:T.DoubleSide})
 if(finish==='gloss')return new T.MeshPhysicalMaterial({color:c,roughness:.26,clearcoat:.75,clearcoatRoughness:.2,envMapIntensity:.8})
 if(finish==='soft')return new T.MeshPhysicalMaterial({color:c,roughness:.95,sheen:1,sheenRoughness:.5,sheenColor:c.clone().lerp(new T.Color('#fff'),.55),envMapIntensity:.5})
 return new T.MeshStandardMaterial({color:c,roughness:.72,envMapIntensity:.55})
}
const sprites=new Map()
function sprite(kind){
 if(sprites.has(kind))return sprites.get(kind)
 const cv=document.createElement('canvas');cv.width=cv.height=64
 const x=cv.getContext('2d');x.translate(32,32);x.fillStyle=x.strokeStyle='#fff'
 if(kind==='notes'){x.font='bold 52px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('♪',0,2)}
 else if(kind==='hearts'){x.beginPath();x.moveTo(0,22);x.bezierCurveTo(-40,-4,-20,-34,0,-12);x.bezierCurveTo(20,-34,40,-4,0,22);x.fill()}
 else if(kind==='sparkles'){x.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?5:29;x.lineTo(r*Math.sin(a),-r*Math.cos(a))}x.fill()}
 else if(kind==='confetti')x.fillRect(-15,-24,30,48)
 else if(kind==='bubbles'){x.lineWidth=4;x.globalAlpha=.85;x.beginPath();x.arc(0,0,26,0,2*PI);x.stroke();x.beginPath();x.arc(-9,-10,6,0,2*PI);x.fill()}
 else{const f=x.createRadialGradient(0,0,0,0,0,31);f.addColorStop(0,'#fff');f.addColorStop(kind==='steam'?.2:.32,kind==='steam'?'#ffffff88':'#ffffffd9');f.addColorStop(1,'#fff0');x.fillStyle=f;x.fillRect(-32,-32,64,64)}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;sprites.set(kind,t);return t
}
const party=['#ff5d73','#ffd34e','#4bc9b0','#5a9bff','#c77dff']
const tints={sparkles:['#fff3b0','#ffe07a'],fireflies:['#ffd21f','#ffe65c'],snow:['#a9d6f5','#d3ebfb'],bubbles:['#e2fbff','#ffe4fb'],notes:['#ffd34e','#ff7d9c','#6fd8c8'],hearts:['#ff5d86','#ff94ac'],confetti:party,steam:['#ffffff']}
function particles(kind){
 const g=new T.Group(),count={steam:7,confetti:26,snow:24,notes:7,hearts:9,bubbles:11}[kind]||14
 for(let i=0;i<count;i++){
  const m=new T.SpriteMaterial({map:sprite(kind),color:tints[kind][i%tints[kind].length],transparent:true,depthWrite:false,blending:T.NormalBlending})
  g.add(new T.Sprite(m))
 }
 return g
}
// Everything repeats with the loop, so a gift never jumps.
function drift(g,kind,t){
 g.children.forEach((s,i)=>{
  const a=(i*.618034)%1,b=(i*.754878)%1,rise=(t/loop+a)%1,fade=Math.sin(PI*rise),spin=2*PI*(b+t/loop)
  const wide=.5+.32*b
  let x=wide*Math.cos(2*PI*a+i),z=wide*Math.sin(2*PI*a+i),y=.1+1.02*rise,size=.07,alpha=fade
  if(kind==='sparkles'){y=.12+.95*b;alpha=Math.max(0,Math.sin(2*PI*(2*t/loop+a)));size=.045+.075*alpha}
  else if(kind==='fireflies'){y=.2+.75*b+.05*Math.sin(spin*1);x+=.08*Math.cos(spin);z+=.08*Math.sin(spin);alpha=.35+.65*Math.abs(Math.sin(2*PI*(t/loop+a)));size=.075}
  else if(kind==='snow'||kind==='confetti'){y=1.18-1.12*rise;x=(.12+.62*b)*Math.cos(2*PI*a+i)+.05*Math.sin(spin);z=(.12+.62*b)*Math.sin(2*PI*a+i);size=kind==='snow'?.045:.05;alpha=Math.min(1,fade*4)}
  else if(kind==='steam'){x=.1*Math.sin(2*PI*(rise+a));z=.05;y=.72+.5*rise;size=.12+.2*rise;alpha=.42*fade}
  else if(kind==='notes'||kind==='hearts'){x+=.06*Math.sin(spin);size=kind==='notes'?.17:.11}
  else if(kind==='bubbles'){size=.05+.08*b;x*=.8;z*=.8}
  s.position.set(x,y,z);s.material.opacity=alpha
  s.scale.set(kind==='confetti'?size*Math.cos(spin*3):size,size,1)
  s.material.rotation=kind==='confetti'?spin:kind==='notes'?.25*Math.sin(spin):0
 })
}
const ease=v=>v*v*(3-2*v)
function wave(kind,times,phase,t){
 const u=t/loop,a=2*PI*(times*u+phase)
 if(kind==='swing')return Math.sin(a)
 if(kind==='bounce')return Math.abs(Math.sin(a/2))
 if(kind==='snap')return Math.tanh(4*Math.sin(a))/Math.tanh(4)
 return 0
}
function pose(b,t){
 for(const {g,at,moves} of b.joints){
  g.position.copy(at);g.rotation.set(0,0,0);let size=1
  for(const [axis,kind,amount,times,phase] of moves){
   const turns=axis==='turn'||axis==='nod'||axis==='tilt'
   let v
   if(kind==='spin')v=turns?360*Math.sign(amount||1)*(times*t/loop+phase):amount*Math.sin(2*PI*(times*t/loop+phase))
   else if(kind==='finale'){const f=Math.max(0,(t/loop-.7)/.3);v=turns&&Math.abs(amount)>=360?360*Math.round(amount/360)*ease(f):amount*Math.sin(PI*ease(f))}
   else v=amount*wave(kind,times,phase,t)
   if(axis==='turn')g.rotation.y+=v*rad
   else if(axis==='nod')g.rotation.x+=v*rad
   else if(axis==='tilt')g.rotation.z+=v*rad
   else if(axis==='up')g.position.y+=v
   else if(axis==='side')g.position.x+=v
   else if(axis==='forward')g.position.z+=v
   else size+=v
  }
  g.scale.setScalar(Math.max(.1,size))
 }
}
function dark(hex,k){return new T.Color(hex).lerp(new T.Color(k<0?'#0b1f26':'#fff4d8'),Math.abs(k))}
function build(model,color){
 const scene=new T.Scene();scene.environment=env;scene.environmentIntensity=.5
 scene.add(new T.HemisphereLight('#fff7ea','#b98f7a',.85))
 const sun=new T.DirectionalLight('#fff0d8',2.15);sun.position.set(-1.5,2.9,2.4);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;sun.shadow.bias=-.0008;sun.shadow.normalBias=.02
 Object.assign(sun.shadow.camera,{left:-1,right:1,top:1.3,bottom:-1,near:.5,far:7});scene.add(sun)
 const rim=new T.DirectionalLight('#a9dcff',1.5);rim.position.set(2,1.6,-2.4);scene.add(rim)
 const table=new T.Group();scene.add(table)
 // The stand takes the wrapping colour, with a gold edge.
 const own=[],stand=new T.Group();table.add(stand)
 const disc=(c,f,w,h,y)=>{const m=new T.Mesh(shapeFor('tube'),paint(c,f));m.scale.set(w,h,w);m.position.y=y;m.receiveShadow=true;own.push(m.material);stand.add(m);return m}
 disc(dark(color,-.25),'gloss',1.0,.05,-.07);disc('#f0c063','metal',.955,.024,-.04);disc(dark(color,.06),'matte',.915,.03,-.015)
 const holder=new T.Group();table.add(holder)
 const base=new T.Group();holder.add(base)
 const joints=[]
 for(const [parent,x,y,z,moves] of model.joints){
  const g=new T.Group(),up=parent<0?null:joints[parent]
  ;(up?.g||base).add(g)
  const world=new T.Vector3(x,y,z)
  joints.push({g,world,at:world.clone().sub(up?.world||new T.Vector3()),moves})
 }
 const paints=new Map(),meshes=[]
 for(const [on,kind,c,finish,x,y,z,w,h,d,rx,ry,rz,twin] of model.parts){
  const key=c+finish;if(!paints.has(key)){paints.set(key,paint(c,finish));own.push(paints.get(key))}
  for(const k of twin?[1,-1]:[1]){
   const m=new T.Mesh(shapeFor(kind==='ball'&&Math.max(w,h,d)<2.2?'bead':kind,w,h,d),paints.get(key)),home=joints[on]
   if(!['box','capsule','ring','arc'].includes(kind))m.scale.set(w,h,d)
   m.position.set(x*k,y,z);if(home)m.position.sub(home.world)
   m.rotation.set(rx*rad,ry*k*rad,rz*k*rad)
   m.castShadow=finish!=='glass'&&finish!=='glow';m.receiveShadow=finish!=='glass'
   if(finish==='glass')m.renderOrder=2
   ;(home?.g||base).add(m);meshes.push(m)
  }
 }
 const b={scene,table,joints,own,holder,meshes}
 // Fit the whole dance, not only the first pose.
 const all=new T.Box3(),one=new T.Box3();let low=Infinity
 for(let i=0;i<12;i++){pose(b,i*loop/12);base.updateMatrixWorld(true);one.setFromObject(base,true);all.union(one);if(!i)low=one.min.y}
 let reach=.1
 for(const x of [all.min.x,all.max.x])for(const z of [all.min.z,all.max.z])reach=Math.max(reach,Math.hypot(x,z)*.86)
 // What touches the stand has to fit on it.
 pose(b,0);base.updateMatrixWorld(true);let foot=.1
 for(const m of b.meshes){one.setFromObject(m,true);if(one.min.y<low+1.2)for(const x of [one.min.x,one.max.x])for(const z of [one.min.z,one.max.z])foot=Math.max(foot,Math.hypot(x,z)*.9)}
 const k=Math.min(1.02/Math.max(.1,all.max.y-low),.6/reach,.47/foot)
 holder.scale.setScalar(k);holder.position.y=-Math.min(low,all.min.y+.02/k)*k
 b.size=k
 b.still=model.show==='turn'?.35:-.12
 b.turns=model.show==='turn'
 if(model.fx!=='none'){b.fx=particles(model.fx);b.kind=model.fx;scene.add(b.fx);b.fx.children.forEach(s=>own.push(s.material))}
 return b
}
// The wrapped box a gift bursts out of, in the paper its maker picked.
function parcel(color,own){
 const g=new T.Group(),lid=new T.Group(),paper=paint(color,'gloss'),ribbon=paint(color.toLowerCase()==='#f0c063'?'#c8324f':'#f0c063','gloss')
 own.push(paper,ribbon)
 const add=(to,kind,m,x,y,z,w,h,d,rz=0)=>{const o=new T.Mesh(shapeFor(kind,w,h,d),m);if(kind!=='box'&&kind!=='ring')o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.z=rz;o.castShadow=o.receiveShadow=true;to.add(o)}
 add(g,'box',paper,0,.23,0,.58,.46,.58);add(g,'box',ribbon,0,.23,0,.1,.464,.6);add(g,'box',ribbon,0,.23,0,.6,.464,.1)
 add(lid,'box',paper,0,.5,0,.66,.13,.66);add(lid,'box',ribbon,0,.5,0,.11,.136,.68);add(lid,'box',ribbon,0,.5,0,.68,.136,.11)
 for(const k of [1,-1])add(lid,'ring',ribbon,k*.1,.63,0,.22,.15,.06,k*.45)
 add(lid,'ball',ribbon,0,.59,0,.1,.09,.1)
 g.add(lid);return {g,lid}
}
const opens=1.25
function unwrapping(b,s,age){
 if(!b.box){b.box=parcel(s.color,b.own);b.table.add(b.box.g)}
 const {g,lid}=b.box,k=b.size,u=Math.max(0,age-opens)
 const shake=age<opens?Math.sin(age*34)*Math.max(0,Math.sin(age/opens*PI*2.5))*.09:0
 g.visible=u<.75;g.rotation.z=shake;g.position.y=age<opens?Math.abs(shake)*.35:0
 const shrink=ease(Math.min(1,u/.55));g.scale.set(1+.15*shrink,Math.max(.01,1-shrink),1+.15*shrink)
 lid.position.set(u*.9,u*3.1-u*u*2.2,-u*.4);lid.rotation.z=-u*4.2
 lid.scale.set(1/g.scale.x,1/g.scale.y,1/g.scale.z)
 const p=Math.min(1,u/.75),q=p-1,spring=p?1+2.4*q*q*q+1.4*q*q:0
 b.holder.visible=p>0;b.holder.scale.setScalar(k*Math.max(.001,spring))
 if(b.fx)b.fx.visible=p>=1
 if(u>0&&!s.burst){s.burst=true;s.canvas.dispatchEvent(new Event('giftburst',{bubbles:true}))}
 if(u>.8){s.wrapped=false;b.box.g.removeFromParent();b.box=null;b.holder.scale.setScalar(k);b.holder.visible=true;s.from=performance.now()}
}
const camera=new T.PerspectiveCamera(27,1,.1,20)
function start(){
 if(gl)return true
 if(failed>2)return false
 try{
  gl=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
  gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.setClearColor(0,0)
  const maker=new T.PMREMGenerator(gl);env=maker.fromScene(new RoomEnvironment(),.04).texture;maker.dispose()
  // Phones drop graphics to save memory. Start again rather than leave a hole.
  gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(gl){failed++;stop();setTimeout(refresh,400)}})
  return true
 }catch{failed=3;gl=null;return false}
}
function stop(){
 cancelAnimationFrame(frame);frame=0;clearTimeout(idle);idle=0
 for(const b of built.values())b.own.forEach(m=>m.dispose())
 for(const g of geometry.values())g.dispose()
 for(const t of sprites.values())t.dispose()
 built.clear();geometry.clear();sprites.clear();env?.dispose();env=null
 const old=gl;gl=null
 if(old){old.dispose();if(!old.getContext().isContextLost())old.forceContextLoss()}
 for(const s of shown.values())s.drawn=false
}
function modelOf(s){
 if(!built.has(s.key)){
  // Keep the last couple of dozen, so paging through the shelf stays quick.
  if(built.size>24){
   const [k,b]=built.entries().next().value;b.own.forEach(m=>m.dispose());built.delete(k)
   const used=new Set();for(const o of built.values())o.scene.traverse(m=>m.geometry&&used.add(m.geometry))
   for(const [n,g] of geometry)if(!used.has(g)){g.dispose();geometry.delete(n)}
  }
  built.set(s.key,build(s.model,s.color))
 }
 return built.get(s.key)
}
function draw(s,now){
 const box=s.canvas.clientWidth;if(!box)return false
 const px=Math.min(720,Math.round(box*Math.min(2.5,devicePixelRatio||1)*(s.live?quality:1.25)))
 const b=modelOf(s),moving=s.live&&!still.matches,t=moving?((now-s.from)/1000)%loop:loop*.06
 pose(b,t);if(b.fx)drift(b.fx,b.kind,t)
 const age=(now-s.from)/1000
 if(s.wrapped)unwrapping(b,s,age)
 b.table.rotation.y=(moving?b.turns?b.still+age*2*PI/12:b.still+.42*Math.sin(age*2*PI/9.6):b.still)+s.spin
 if(s.wrapped)b.table.rotation.y=.38
 const mid=.45;camera.position.set(0,mid+.66,3.2);camera.lookAt(0,mid,0)
 if(s.canvas.width!==px)s.canvas.width=s.canvas.height=px
 const size=gl.getSize(new T.Vector2());if(size.x!==px)gl.setSize(px,px,false)
 gl.render(b.scene,camera)
 const x=s.canvas.getContext('2d');x.clearRect(0,0,px,px);x.drawImage(gl.domElement,0,0)
 if(!s.drawn){s.drawn=true;s.canvas.classList.add('ready')}
 return true
}
function step(now){
 frame=0
 if(document.hidden)return
 // Closed or hidden pictures stop. Whoever shows them again asks again.
 for(const [c] of shown)if(!c.isConnected||!c.getClientRects().length)shown.delete(c)
 if(!shown.size){idle||=setTimeout(()=>{idle=0;if(!shown.size)stop()},4000);return}
 if(!start()){for(const c of shown.keys())c.dispatchEvent(new Event('giftfail',{bubbles:true}));shown.clear();return}
 clearTimeout(idle);idle=0
 // An older phone gets a softer picture rather than a slow one.
 const gap=now-last;last=now
 // A long pause is usually a closed tab, so each one counts for a little.
 if(gap<2000){slow=slow*.95+Math.min(gap,400)*.05;if(slow>32&&quality>.5){quality-=.25;slow=16}}
 let still1=0,more=false
 for(const s of shown.values()){
  try{
   if(s.live){draw(s,now);more||=!still.matches||!s.drawn}
   // Still pictures come in one or two a frame, so opening the shelf never stutters.
   else if(!s.drawn){if(still1<2){draw(s,now);still1++}more||=!s.drawn}
  }catch(e){console.error(e);shown.delete(s.canvas);s.canvas.dispatchEvent(new Event('giftfail',{bubbles:true}))}
 }
 // Keep watch slowly when nothing moves, to notice a closed dialog.
 if(more)frame=requestAnimationFrame(step);else{clearTimeout(watch);watch=setTimeout(refresh,700)}
}
function refresh(){if(!frame&&!document.hidden)frame=requestAnimationFrame(step)}
document.addEventListener('visibilitychange',refresh)
window.Gift3D={
 show(canvas,model,color,live=false,wrapped=false){
  const key=color+JSON.stringify(model),had=shown.get(canvas)
  if(had){if(had.key===key&&had.live===live)return;had.drawn=false;had.live=live;had.key=key;had.model=model;had.color=color;return refresh()}
  const s={canvas,model,color,key,live,from:performance.now(),spin:0,drawn:false,wrapped:wrapped&&live&&!still.matches};shown.set(canvas,s)
  // Drag to turn it round. Up and down still scrolls the page.
  if(canvas.dataset.turn!==undefined){
   let x=null
   canvas.onpointerdown=e=>{x=e.clientX;canvas.setPointerCapture(e.pointerId)}
   canvas.onpointermove=e=>{if(x===null)return;s.spin+=(e.clientX-x)*.012;x=e.clientX;if(still.matches){draw(s,performance.now())}}
   canvas.onpointerup=canvas.onpointercancel=()=>{x=null}
  }
  refresh()
 },
 // For tests: a gift at one moment of its loop.
 at(canvas,seconds,spin=0){const s=shown.get(canvas);if(!s||!start())return false;const was=s.from;s.live=true;s.spin=spin;s.from=performance.now()-seconds*1000;const ok=draw(s,performance.now());s.from=was;return ok},
 info:()=>({on:!!gl,shown:shown.size,calls:gl?.info.render.calls,triangles:gl?.info.render.triangles})
}
