// Seasons and weather, drawn. The sky is New York's own, sent by the town's server,
// or a calm day if there is no news. skins/weather.mjs turns it into numbers to draw
// and what the season looks like from skins/seasons.mjs. This file only shows it:
// what falls, what glows after dark, splashes, mist and the colour of each tree.
// Everything moves on the graphics card, so a snowstorm costs one draw.
const air={cloud:0,rain:0,snow:0,wind:0,mist:0,rainbow:0,pack:0}
let airAim={...air},airAt=0,airSnap=true,season=null,seasonDay=0
const clock0=()=>Date.now()
const townDay=ms=>yearDay(ms)
const inDates=s=>{const at=skinToday.day(new Date());return !s?.dates||skinToday.inside(at,s.dates)}
// Someone trying on another season sees that season's weather.
function weatherTime(){
 const ms=clock0()
 if(!skin||inDates(skin))return ms
 const [m,d]=(skin.peak||skin.dates.from).split('-').map(Number)
 return ms+Math.round((Date.UTC(2026,m-1,d)-Date.UTC(2026,0,1))/864e5-townDay(ms))*864e5
}
// The server's latest reading, asked for every few minutes while the map is showing.
let nySky=null,skyAsked=-1e9,skyAsking=false
const skyFor=4*3600000
async function askSky(){
 if(skyAsking||document.hidden||clock0()-skyAsked<6*60000)return
 skyAsking=true;skyAsked=clock0()
 try{
  const r=await fetch('/sky.json',{signal:AbortSignal.timeout(8000)}),next=r.ok&&(await r.json()).sky
  if(next&&['at','temp','cloud','rain','snow','wind','mist','depth'].every(k=>Number.isFinite(next[k]))){if(!nySky)airSnap=true;nySky=next;airAt=0}
 }catch{}
 skyAsking=false
}
function skyNow(){
 const ms=clock0(),then=weatherTime()
 if(ms!==then&&abs(ms-then)>6e4)return townWeather(then)
 if(ms<snowKeptUntil)return keptSnow(ms)
 return nySky&&ms-nySky.at<skyFor?realWeather(nySky,ms):calmWeather(ms)
}
function readWeather(){
 airAt=real+20
 if(skin)void askSky()
 airAim=skin?skyNow():{cloud:0,rain:0,snow:0,wind:0,mist:0,rainbow:0,pack:0}
 window.townSky=skin?weatherWord(airAim):'clear'
}
// One colour for each painted tree, worked out once a day.
const crowns=marks.crowns,groveW=crowns.w,groveH=crowns.h,crownAt=new Uint16Array(groveW*groveH)
{let n=0;for(let i=0;i<crowns.runs.length;i+=2){crownAt.fill(crowns.runs[i+1],n,n+crowns.runs[i]);n+=crowns.runs[i]}}
const grove=new T.DataTexture(new Uint8Array(groveW*groveH*4),groveW,groveH,T.RGBAFormat)
grove.minFilter=grove.magFilter=T.LinearFilter;grove.generateMipmaps=false
uniforms.grove.value=grove
function plant(look){
 uniforms.groveOn.value=look?.leaves?1:0
 if(!look?.leaves)return
 const data=grove.image.data,chance=(i,n)=>{const s=Math.sin(i*127.1+n*74.7)*43758.5453;return s-Math.floor(s)}
 // The same corner of the map the valley shader calls uv.
 const paint=crowns.at.map((p,i)=>{
  const hue=p&&look.leaves(chance(i,3),chance(i,4),.5+(p[0]/groveW-.5)*4.5,1+(p[1]/groveH-.5)*2.5)
  return hue?rgb(hue).map(q=>min(255,q*255*(.9+.2*chance(i,5)))):null
 })
 for(let j=0;j<groveH;j++)for(let i=0,last=0;i<groveW;i++){
  // Leaf edges borrow from the tree beside them, so no dark rim shows.
  const at=j*groveW+i,own=crownAt[at];if(own>1)last=own
  const id=own>1?own:crownAt[at+1]>1?crownAt[at+1]:crownAt[at+groveW]>1?crownAt[at+groveW]:crownAt[at-groveW]>1?crownAt[at-groveW]:last
  const n=((groveH-1-j)*groveW+i)*4,h=id>1&&paint[id-2]
  data[n]=h?h[0]:128;data[n+1]=h?h[1]:128;data[n+2]=h?h[2]:128;data[n+3]=h?255*look.leafy:0
 }
 grove.needsUpdate=true
}
// Is this spot of the painting open grass? World metres to the painted plate.
const plateSpot=new T.Vector3()
function onGrass(x,y,z){
 plateSpot.set(x,y,z).applyMatrix4(skyCam.matrixWorldInverse)
 const i=Math.floor((.5+plateSpot.x/276.75)*groveW),j=Math.floor((.3-plateSpot.y/102.5)*groveH)
 return i>=0&&j>=0&&i<groveW&&j<groveH&&crownAt[j*groveW+i]===1
}
// What falls. One kind at a time: it thins out before the next one starts.
const fallKinds={flake:0,petal:1,leaf:2,rain:3},fallMax=weakDevice?230:560
let falling=null,fallShown=0
function fallMesh(){
 const seed=new Float32Array(fallMax*3)
 for(let i=0;i<fallMax*3;i++)seed[i]=(Math.sin(i*127.1+11.7)*43758.5453%1+1)%1
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(seed,3))
 const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{time:{value:0},crop:uniforms.crop,dpr:{value:1},kind:{value:0},wind:{value:0},dark:bulbDark,hueA:{value:V(1,1,1)},hueB:{value:V(1,1,1)},move:{value:V(.05,.012,6)}},
  vertexShader:`uniform float time,dpr,wind,kind;uniform vec4 crop;uniform vec3 move;varying float a,turn,mixer;
  void main(){float near=.45+.55*position.z;
   vec2 p=vec2(position.x+sin(time*.6+position.z*30.)*move.y*near-wind*near-crop.x*crop.z*near*.5,position.y-time*move.x*near+crop.y*crop.z*near*.5);
   p=fract(p)*1.1-.05;a=.4+.55*near;mixer=fract(position.x*37.7+position.y*11.3);turn=time*(.5+1.7*mixer)*(mixer>.5?1.:-1.)+position.x*40.;
   gl_PointSize=move.z*near*dpr;gl_Position=vec4(p*2.-1.,-1.,1.);}`,
  fragmentShader:`uniform float kind,wind,dark;uniform vec3 hueA,hueB;varying float a,turn,mixer;
  void main(){vec2 q=gl_PointCoord*2.-1.;vec3 c=mix(hueA,hueB,step(.5,mixer));float s;
   if(kind<.5)s=smoothstep(1.,.35,length(q));
   else if(kind<2.5){float co=cos(turn),si=sin(turn);q=mat2(co,-si,si,co)*q;q.y/=.35+.65*abs(cos(turn*.83+mixer*9.));
    if(kind<1.5){float r=length(q*vec2(1.,1.5)+vec2(0.,.12*q.x*q.x));s=smoothstep(.95,.7,r);c*=.93+.1*q.x;}
    else{float w=.52*(1.-q.x*q.x);s=smoothstep(.1,-.04,abs(q.y)-w);c*=.88+.2*smoothstep(.02,.12,abs(q.y));}
    c*=1.-.55*dark;}
   else{float x=q.x+q.y*.13;s=smoothstep(.075,.0,abs(x))*smoothstep(1.,.2,abs(q.y))*.72;c*=1.-.3*dark;}
   if(s<.01)discard;gl_FragColor=vec4(c,a*s);}`}))
 m.frustumCulled=false;m.renderOrder=40;m.visible=false;root.add(m);return m
}
function stepFalling(dt,now,dpr){
 const storm=air.snow>.03||airAim.snow>.05?{kind:'flake',colours:['#ffffff','#eef4ff'],count:fallMax,amount:air.snow**.7,speed:.05,drift:.014,size:7.5}
  :air.rain>.03||airAim.rain>.05?{kind:'rain',colours:['#dcecff','#c4daf2'],count:fallMax,amount:.25+.75*air.rain,speed:1.5,drift:0,size:34}:null
 // A holiday keeps its own gentle flurries between storms.
 const calm=skin?.falling&&!skin.bare?{kind:'flake',colours:[skin.falling.colour,skin.falling.colour],...skin.falling,count:min(fallMax,skin.falling.count*(weakDevice?.45:1)),amount:1}:season?.falling&&{...season.falling,count:season.falling.count*(weakDevice?.5:1)*(.75+.8*air.wind)}
 const want=storm&&(!calm||calm.kind!=='flake'||storm.count*storm.amount>calm.count)?storm:calm
 const same=falling&&want&&falling.kind===want.kind,aim=same?want.count*want.amount:0
 fallShown=airSnap?aim:mix(fallShown,aim,1-Math.exp(-dt*(same?.5:1.6)))
 if(want&&!same&&(fallShown<2||!falling)){falling=want;fallShown=airSnap?want.count*want.amount:0}
 else if(same)falling=want
 if(!fall)return
 fall.visible=!!falling&&!room&&!reduced&&fallShown>=1
 if(!fall.visible)return
 const u=fall.material.uniforms
 fall.geometry.setDrawRange(0,min(fallMax,Math.round(fallShown)))
 u.kind.value=fallKinds[falling.kind];u.dpr.value=dpr;u.time.value=now;u.move.value.set(falling.speed,falling.drift,falling.size*(1+.3*min(2.5,max(0,view.z-.6))))
 // Wind adds up over time, so a gust never makes the air jump sideways.
 u.wind.value+=dt*(falling.kind==='rain'?.2:.01+.075*air.wind)
 u.hueA.value.set(...rgb(falling.colours[0]));u.hueB.value.set(...rgb(falling.colours[1]))
}
const inWorld=`uniform float px,time,dark,amount;`
function worldDots(count,at,vertex,fragment,extra={}){
 const g=new T.BufferGeometry(),pos=[],seed=[]
 for(let i=0,n=0;n<count&&i<count*6;i++){const p=at(i);if(p){pos.push(...p);seed.push(n/count,(Math.sin(n*78.233)*43758.5453%1+1)%1);n++}}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('seed',new T.Float32BufferAttribute(seed,2))
 const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{px:bulbUniforms.px,time:bulbTime,dark:bulbDark,amount:{value:0},...extra},vertexShader:inWorld+vertex,fragmentShader:inWorld+fragment}))
 m.frustumCulled=false;m.visible=false;m.renderOrder=21;town.add(m);return m
}
let fall=null,flies=null,splashes=null,rafts=null,veil=null
const spread=(i,n)=>(Math.sin(i*n)*43758.5453%1+1)%1
function makeWeather(){
 fall=fallMesh()
 // Fireflies: slow warm blinks low over the grass, by the water and at the wood's edge.
 flies=worldDots(weakDevice?200:420,i=>{
  const woods=i%4===0,x=woods?-58+116*spread(i,12.9898):i%5===1?NaN:-55+110*spread(i,12.9898),z=woods?98+8*spread(i,39.3):9+86*spread(i,39.3)
  const X=Number.isNaN(x)?channel(z)+(i%2?1:-1)*(streamWidth(z)+1+2.4*spread(i,7.7)):x,y=landY(X,z)
  return y>.2?[X,y+.5+1.7*spread(i,3.1),z]:null},
 `attribute vec2 seed;varying float a;void main(){float f=seed.y*6.283;vec3 p=position+vec3(sin(time*.31+f*3.)*1.1,sin(time*.53+f*5.)*.45,cos(time*.27+f*2.)*.9);
  a=pow(max(0.,sin(time*(.55+.5*seed.y)+f*4.)),1.6)*step(seed.x,amount)*smoothstep(.35,.8,dark);if(time==0.)a=.7*step(seed.x,amount*.6)*smoothstep(.35,.8,dark);
  gl_PointSize=clamp(px*1.6,16.,58.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);if(a<.01)gl_Position.z=9.;}`,
 `varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float halo=pow(1.-r,2.6)*.75,core=smoothstep(.24,.1,r);gl_FragColor=vec4(mix(vec3(.8,.95,.3),vec3(1.,1.,.76),core)*(halo+core)*a,1.);}`)
 flies.material.blending=T.CustomBlending;flies.material.blendSrc=flies.material.blendDst=T.OneFactor
 // Raindrops land: rings on the river, tiny crowns on the paths.
 splashes=worldDots(weakDevice?110:260,i=>{
  if(i%5<2){const z=9+90*spread(i,12.9898);return [channel(z)+(spread(i,3.7)-.5)*1.7*streamWidth(z),-.1,z]}
  const x=-58+116*spread(i,12.9898),z=8+88*spread(i,39.3),y=landY(x,z);return y>.2?[x,y+.05,z]:null},
 `attribute vec2 seed;varying float a,age;void main(){age=fract(time*(.8+.5*seed.y)+seed.y*17.);a=(1.-age)*step(seed.x,amount);gl_PointSize=clamp(px*.9,5.,46.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(a<.01)gl_Position.z=9.;}`,
 `varying float a,age;void main(){vec2 q=(gl_PointCoord-.5)*2.;q.y*=1.8;float r=length(q),w=.12+.8*age;float ring=smoothstep(.16,.0,abs(r-w));if(ring<.02)discard;gl_FragColor=vec4(.86,.93,1.,ring*a*.55);}`)
 // Petals or leaves riding the river.
 rafts=worldDots(weakDevice?22:46,()=>[0,0,0],
 `attribute vec2 seed;varying float a,s;void main(){s=seed.y;a=step(seed.x,amount);gl_PointSize=clamp(px*.42,3.,26.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(a<.5)gl_Position.z=9.;}`,
 `uniform vec3 hueA,hueB;varying float a,s;void main(){vec2 q=(gl_PointCoord-.5)*2.;float f=s*9.;q=mat2(cos(f),-sin(f),sin(f),cos(f))*q;float r=length(q*vec2(1.,1.7));if(r>.95)discard;gl_FragColor=vec4(mix(hueA,hueB,step(.5,s))*(1.-.6*dark),smoothstep(.95,.7,r));}`,
 {hueA:{value:V(1,1,1)},hueB:{value:V(1,1,1)}})
 rafts.userData.move=t=>{const p=rafts.geometry.attributes.position;for(let i=0;i<p.count;i++){const z=9+(i*17.3+t*.55)%92;p.setXYZ(i,channel(z)+sin(i*9.7+t*.1)*.62*streamWidth(z),-.12,z)}p.needsUpdate=true}
 // Mist: one soft sheet over the whole view, thickest over the river and hills.
 veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{crop:uniforms.crop,tall:uniforms.aperture||{value:1},time:bulbTime,amount:{value:0},hue:{value:V(1,1,1)}},
  vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform vec4 crop;uniform float tall,time,amount;uniform vec3 hue;varying vec2 q;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
  void main(){vec2 uv=vec2(q.x,(1.-q.y)*tall)/crop.z+crop.xy;float v=.62*n(uv*vec2(4.,11.)+vec2(time*.021,0.))+.38*n(uv*vec2(9.,24.)-vec2(time*.03,.0));
   gl_FragColor=vec4(hue,amount*(.3+.95*smoothstep(.3,.72,v))*mix(1.,.72,smoothstep(.2,1.6,uv.y)));}`}))
 veil.frustumCulled=false;veil.renderOrder=38;veil.visible=false;root.add(veil)
}
// Small loose things on the ground: flowers, petals, fallen leaves. One draw each.
const scatterMaterial=new T.MeshLambertMaterial({side:T.DoubleSide})
function bloomShape(){// Five cupped petals round a short stem.
 const parts=[]
 for(let i=0;i<5;i++){const p=new T.SphereGeometry(.075,5,4);p.scale(.72,1.15,.42);p.rotateX(-.5);p.translate(0,.36,.062);p.rotateY(i*1.2566);parts.push(p)}
 return joined(parts)
}
function stemShape(){
 const parts=[new T.CylinderGeometry(.013,.018,.34,4).translate(0,.17,0)]
 for(const a of [.4,2.6,4.6]){const p=new T.ConeGeometry(.03,.3,3);p.scale(1,1,.35);p.translate(0,.14,0);p.rotateX(.42);p.rotateY(a);parts.push(p)}
 return joined(parts)
}
function joined(parts){
 const pos=[],norm=[]
 for(const p of parts){const g=p.toNonIndexed();pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);p.dispose();g.dispose()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));return g
}
function scatter(parent,kind,list){
 const flower=kind==='flower'
 // Every flower stands on open grass, and so does the picture behind its head.
 if(flower)list=list.filter(([x,y,z,,s])=>[[0,0],[.45,0],[-.45,0],[0,.55]].every(([a,b])=>onGrass(x+a,y+b*(s||1),z)))
 if(!list.length)return
 const o=new T.Object3D(),c=new T.Color()
 const mesh=(shape,hue)=>{
  const m=new T.InstancedMesh(shape,scatterMaterial,list.length)
  list.forEach(([x,y,z,h,s],i)=>{
   o.position.set(x,y,z)
   if(flower){o.rotation.set(.14*sin(i*3.1),i*2.1,.14*cos(i*1.7));o.scale.setScalar(s*1.25)}
   else{o.rotation.set(-1.25+.3*sin(i*2.1),i*2.4,.25*cos(i));o.scale.set(s*1.25,s*.75,1)}
   o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(hue(h,i)))
  })
  m.frustumCulled=false;parent.add(m)
 }
 if(flower){mesh(bloomShape(),h=>h);mesh(stemShape(),(_,i)=>i%2?'#4f8a4a':'#69a052')}
 else mesh(new T.CircleGeometry(1,5),h=>h)
}
// Open ground: off the paths, the bridges and the water, and away from front doors.
function clearGround(x,z,r){
 const y=landY(x,z);if(y<.2||abs(x-channel(z))<streamWidth(z)+.5)return false
 for(const {w,path} of surveyMap.paths)for(let i=1;i<path.length;i++){
  const [ax,az]=path[i-1],[bx,bz]=path[i],dx=bx-ax,dz=bz-az,f=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
  if((x-ax-dx*f)**2+(z-az-dz*f)**2<(w/2+r)**2)return false
 }
 for(const p of addresses.values())if((p.x-x)**2+(p.depth-z)**2<9)return false
 return true
}
// Called with each frame, after the lights have been set for the hour.
function stepWeather(now){
 const dt=min(.1,max(0,real-(stepWeather.last??real)));stepWeather.last=real
 if(real>=airAt)readWeather()
 let repaint=false
 for(const k in air){const v=airSnap?airAim[k]:mix(air[k],airAim[k],1-Math.exp(-dt*.35));if(k==='pack'&&abs(v-airPainted)>.004)repaint=true;air[k]=abs(v-airAim[k])<.001?airAim[k]:v}
 if(repaint)paintSkin(...skinPaint)
 stepFalling(dt,now,canvas.width/(canvas.clientWidth||1))
 airSnap=false
 const night=darkness,open=!!skin&&!room
 uniforms.weather.value.set(open?air.cloud:0,open?air.rain:0,open?air.rainbow*(1-curve(night/.3)):0,0)
 const show=(o,v)=>{o.visible=open&&v>.01;if(o.visible)o.material.uniforms.amount.value=v}
 show(flies,(season?.fireflies||0)*(1-curve(air.rain*4))*(1-.6*air.wind)*(night>.3?1:0))
 show(splashes,reduced?0:curve(air.rain*1.6))
 show(rafts,season?.river?.amount||0)
 if(rafts.visible){const u=rafts.material.uniforms;u.hueA.value.set(...rgb(season.river.colours[0]));u.hueB.value.set(...rgb(season.river.colours[1]));rafts.userData.move(reduced||paused?0:now)}
 show(veil,.62*air.mist+.13*air.rain+.16*air.snow)
 if(veil.visible)veil.material.uniforms.hue.value.set(mix(.95,.32,night),mix(.94,.38,night),mix(.93,.52,night))
 if(open){
  hem.color.lerp(greySky,air.cloud*.7);sun.intensity*=1-.42*air.cloud;hem.intensity*=1-.1*air.cloud-.08*air.rain
 }
}
const greySky=new T.Color('#c3cfe2')
let airPainted=0
