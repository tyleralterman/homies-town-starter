// Holiday village. Christmas, Hanukkah, Kwanzaa and New Year's share the public
// places. Private homes get plain winter lights, so nothing guesses what the
// person living there celebrates.
import {bareGround} from './seasons.mjs'
const warm=['#ffd27a','#ffc35c','#ffe3a6']
const party=['#ff4b4b','#ffd05a','#49d07a','#5aa9ff','#ff8ad0']
const rosy=['#ff7a59','#ffb25a','#ff6f9c']
const ember='#ff8a34',jewels=['#ffa62e','#ff4b35','#ff4f93','#b45cff','#25c7a0','#ffc93d']
// Each place keeps to two or three colours of its own.
const candle=['#ffbd5e','#ffc877','#ffae4a'],ivory=['#ffe9c4','#ffdca6'],frost=['#dcebff','#fff4e2','#b9d6ff'],hanukkah=['#5b93ff','#e6efff','#84b0ff'],champagne=['#ffe3a0','#fff6df','#ffcf6b'],mint=['#ff4d4d','#fff1e6'],alpine=['#ff5a45','#ffd9a0','#ffd9a0'],disco=['#ff6fae','#ffcf6b','#d9c4ff']
const wood='#7a4630',snow='#f3f7ff',pine='#1f6a4b',red='#cf2f3c',gold='#f0b541',blue='#2f62c4'
const tau=Math.PI*2

function star(k,g,x,y,z,r,colour,points=5){
 const {T}=k,s=new T.Shape()
 for(let i=0;i<points*2;i++){const a=i*Math.PI/points,q=i%2?r*.45:r;s[i?'lineTo':'moveTo'](Math.sin(a)*q,Math.cos(a)*q)}
 const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:r*.22,bevelEnabled:false}),new T.MeshBasicMaterial({color:colour}))
 m.position.set(x,y,z);g.add(m);return m
}
function tree(k,g,h,colours,size=.12){
 const R=h*.3,tiers=h>4?6:3,sides=h>4?18:7
 k.tube(g,wood,0,h*.06,0,h*.035,h*.14,h*.03,8)
 for(let i=0;i<tiers;i++){
  const f=i/tiers,y=h*(.1+.78*f),r=R*(1-.86*f),t=h*.9/tiers*1.45
  k.tube(g,i%2?'#247654':pine,0,y+t/2,0,r,t,r*.12,sides)
  k.tube(g,snow,0,y+t*.82,0,r*.36,t*.42,r*.08,sides)
 }
 const n=Math.round(h>4?h*17:h*13),turns=h>4?7:4
 for(let i=0;i<n;i++){
  const f=(i+.5)/n,v=1-Math.sqrt(1-f*.97),a=f*turns*tau
  const r=R*(1.03-.93*v)
  k.on(g,Math.sin(a)*r,h*(.13+.82*v),Math.cos(a)*r,colours[i%colours.length],size*(i%4?1:1.35))
 }
 if(h>4)for(let i=0;i<42;i++){
  const v=(i+.5)/46,a=i*2.4,r=R*(1-.92*v)
  k.ball(g,[red,gold,'#d9e8ff',blue][i%4],Math.sin(a)*r,h*(.13+.8*v),Math.cos(a)*r,.2)
 }
}
// A full fir: drooping boughs with side twigs and snow, beaded garland, ribbon,
// glass balls and a star that throws light.
function fir(k,g,h,{lights,glass,ribbon,garland='#ffd98a'}){
 const R=h*.33,greens=['#1c5a41','#246b4a','#174a3a','#2f7a50'],tiers=k.weak?10:15
 const rad=f=>R*(1-f)**.86*(1+.06*Math.sin(f*tiers*tau)),at=(f,a,out=1)=>[Math.sin(a)*rad(f)*out,h*(.1+.86*f),Math.cos(a)*rad(f)*out]
 k.tube(g,wood,0,h*.06,0,h*.03,h*.16,h*.026,9)
 k.tube(g,'#123b30',0,h*.5,0,R*.72,h*.8,.05,14)
 for(let t=0;t<tiers;t++){
  const f=t/tiers,n=Math.round(9+(k.weak?9:15)*(1-f)),r=rad(f),y=h*(.12+.86*f)
  for(let j=0;j<n;j++){
   const a=(j+.5*(t%2))/n*tau+Math.sin(j*7.3+t)*.07,l=r*(.93+.13*Math.sin(j*3.7+t*2.1)),dx=Math.sin(a),dz=Math.cos(a),c=greens[(j*3+t)%4]
   const p=q=>[dx*l*q,y-r*.3*q*q+.05*h*(1-q)*.4,dz*l*q],w=h*.026*(1-f*.5)
   k.line(g,c,p(.3),p(1),w,w*.18,5)
   for(const q of k.weak?[.72]:[.5,.72,.88])for(const s of [-1,1]){const o=p(q),b=a+s*.75,m=l*.2*(1.25-q);k.line(g,greens[(j+t+s+4)%4],o,[o[0]+Math.sin(b)*m,o[1]-m*.32,o[2]+Math.cos(b)*m],w*.62,w*.1,4)}
   if((j*5+t*3)%7<3)k.line(g,snow,lift(p(.55),w*.75),lift(p(.95),w*.4),w*.75,w*.22,5)
  }
 }
 const spiral=(turns,out,shift,n)=>Array.from({length:n},(_,i)=>{const f=.02+.93*(1-Math.sqrt(1-(i/(n-1))*.985)),a=(i/(n-1))*turns*tau+shift;return at(f,a,out)})
 k.path(g,ribbon,spiral(5,1.02,.8,60),h*.0085)
 spiral(5,1.04,3.9,k.weak?60:110).forEach(p=>k.on(g,...p,garland,h*.0085))
 spiral(8,1.05,0,k.weak?70:130).forEach((p,i)=>k.on(g,...p,lights[i%lights.length],h*(i%5?.0135:.02)))
 for(let i=0;i<(k.weak?34:64);i++){const f=.93*(1-Math.sqrt(1-(i+.5)/66)),a=i*2.4,p=at(f,a,1.02),q=h*(.017-.007*f);k.tube(g,gold,p[0],p[1]-q*.35,p[2],q*.28,q*.5,q*.28,5);k.ball(g,glass[i%glass.length],p[0],p[1]-q*1.4,p[2],q)}
}
function present(k,g,x,z,s,c,ribbon,y=0){
 k.box(g,c,x,y+s*.4,z,s,s*.8,s)
 k.box(g,ribbon,x,y+s*.41,z,s*.2,s*.82,s*1.03);k.box(g,ribbon,x,y+s*.41,z,s*1.03,s*.82,s*.2)
 for(const d of [-1,1])k.ball(g,ribbon,x+d*s*.16,y+s*.88,z,s*.18,s*.1,s*.1)
}
function gifts(k,g,r,n){
 const c=[red,'#2f8f6b',blue,gold,'#8b4bb0','#e9eef8']
 for(let i=0;i<n;i++){const a=i*tau/n+.3;present(k,g,Math.sin(a)*r,Math.cos(a)*r,.75+.35*((i*7)%4)/3,c[i%6],c[(i+3)%6])}
}
function menorah(k,g){
 k.box(g,'#e7edf7',0,.2,0,5.4,.4,2.2);k.box(g,blue,0,.55,0,3.6,.34,1.5)
 k.tube(g,gold,0,2.6,0,.17,4,.15,12)
 k.ball(g,gold,0,1.7,0,.32);k.ball(g,gold,0,4.55,0,.26)
 const candle=(x,y)=>{
  k.tube(g,gold,x,y,0,.24,.2,.3,12);k.tube(g,'#f8fbff',x,y+.52,0,.12,.86,.12,10)
  k.on(g,x,y+1.16,0,'#ffb648',.27);k.on(g,x,y+1.1,.03,'#fff2c0',.13)
 }
 for(let i=1;i<=4;i++){
  const r=i*.82,arc=k.ring(g,gold,0,4.4,0,r,.1)
  arc.geometry.dispose();arc.geometry=new k.T.TorusGeometry(r,.1,8,30,Math.PI);arc.rotation.z=Math.PI
  for(const s of [-1,1])candle(s*r,4.5)
 }
 candle(0,5.1)
}
function kinara(k,g){
 k.box(g,wood,0,.25,0,5,.5,1.4)
 for(let i=0;i<7;i++){
  const x=(i-3)*.66,y=.5+(3-Math.abs(i-3))*.34
  k.box(g,i%2?'#8b5236':wood,x,y/2+.25,0,.62,y,.9)
  k.tube(g,i<3?'#c8303a':i>3?'#2f8a4f':'#23222b',x,y+.95,0,.15,1.4,.15,12)
  k.on(g,x,y+1.86,0,'#ffb648',.24);k.on(g,x,y+1.8,.03,'#fff2c0',.12)
 }
}
function dreidel(k,g,c,letters=true){
 const {T}=k
 k.box(g,c,0,1.55,0,1.4,1.3,1.4)
 const tip=k.tube(g,c,0,.5,0,.03,.8,.99,4);tip.rotation.y=Math.PI/4
 k.tube(g,gold,0,2.6,0,.13,.85,.13,10);k.ball(g,gold,0,3.06,0,.18)
 if(letters)for(const [i,l] of ['נ','ג','ה','ש'].entries()){
  const cv=document.createElement('canvas');cv.width=cv.height=96
  const x=cv.getContext('2d');x.fillStyle='#fff3cf';x.font='bold 82px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(l,48,52)
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(1.1,1.1),new T.MeshBasicMaterial({map,transparent:true})),a=i*Math.PI/2
  m.position.set(Math.sin(a)*.715,1.55,Math.cos(a)*.715);m.rotation.y=a;g.add(m)
 }
}
function snowman(k,g,c){
 k.ball(g,snow,0,.62,0,.8,.72,.8);k.ball(g,snow,0,1.6,0,.58);k.ball(g,snow,0,2.36,0,.42)
 k.tube(g,c,0,2.02,0,.45,.18,.42,14);k.box(g,c,.3,1.72,.46,.2,.6,.1).rotation.z=.15
 k.tube(g,'#20283a',0,2.7,0,.56,.07,.56,16);k.tube(g,'#20283a',0,2.98,0,.36,.55,.36,16)
 k.line(g,'#f08a35',[0,2.36,.38],[0,2.32,.86],.08,.01,8)
 for(const s of [-1,1]){k.ball(g,'#20283a',s*.14,2.48,.38,.05);k.line(g,wood,[s*.5,1.7,0],[s*1.3,2.15,.1],.045,.03,6)}
 for(let i=0;i<3;i++)k.ball(g,'#20283a',0,1.3+i*.24,.56-Math.abs(i-1)*.02,.055)
}
function cane(k,g,x,z,h=2.2,flip=1){
 for(let i=0;i<8;i++)k.tube(g,i%2?red:snow,x,h*(i+.5)/8,z,.1,h/8,.1,8)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/6,b=(i+1)*Math.PI/6,p=q=>[x+flip*.32*(1-Math.cos(q)),h+.32*Math.sin(q),z]
  k.line(g,i%2?red:snow,p(a),p(b),.1,.1,8)
 }
}
function gingerbread(k,g){
 k.box(g,'#b06a3b',0,1.4,0,3.6,2.8,3)
 for(const s of [-1,1]){
  k.box(g,snow,s*.98,3.45,0,2.7,.26,3.7).rotation.z=-s*.68
  for(let i=0;i<7;i++){const f=i/6;k.ball(g,party[i%5],s*(.12+1.85*f),4.42-1.52*f,1.92,.17)}
  for(let j=0;j<5;j++){const n=1-(j+.5)/5;k.box(g,'#b06a3b',s*(1-n)*.9,2.8+n*1.4,0,1.8*n,.3,2.9)}
  k.box(g,snow,s*1.05,1.6,1.52,.86,.98,.06);k.box(g,'#ffd98a',s*1.05,1.6,1.56,.66,.78,.06)
  k.box(g,snow,s*1.05,1.6,1.6,.07,.8,.04)
  cane(k,g,s*2.3,1.7,1.7,-s)
  k.stringOn(g,[0,4.72,1.95],[s*2.05,2.8,1.95],{sag:.03,gap:.3,colours:party,size:.13,wire:null})
 }
 k.box(g,snow,0,.95,1.52,1,1.9,.06);k.box(g,'#7a3c22',0,.88,1.56,.8,1.74,.08);k.ball(g,gold,.24,.85,1.63,.07)
 k.box(g,'#b06a3b',1.05,4.1,-.7,.55,1.4,.55);k.box(g,snow,1.05,4.85,-.7,.72,.18,.72)
}
function sleigh(k,g){
 for(const s of [-1,1])k.path(g,gold,[[-2,.18,s*.7],[1.6,.18,s*.7],[2.3,.5,s*.7],[2.2,1.1,s*.7]],.08)
 k.box(g,red,0,.8,0,3.2,.8,1.7);k.box(g,red,-1.6,1.5,0,.35,1.6,1.7);k.box(g,gold,-1.6,2.32,0,.45,.12,1.8)
 k.box(g,red,1.6,1.05,0,.3,.9,1.7);k.box(g,gold,0,1.22,0,3.2,.08,1.8)
 for(const [x,z,s,c,r] of [[-.8,-.3,1,blue,snow],[.2,.25,1.1,'#2f8f6b',gold],[.9,-.35,.8,gold,red],[-.5,.45,.7,'#8b4bb0',snow]])present(k,g,x,z,s,c,r,1.1)
}
const font={'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111']}
function yearSign(k,g,year){
 for(const s of [-1,1])k.tube(g,wood,s*4.5,2.2,0,.14,4.4,.12,8)
 k.box(g,'#1d2c4a',0,3.5,0,9.6,3.7,.22);k.box(g,gold,0,5.4,0,9.8,.14,.32);k.box(g,gold,0,1.6,0,9.8,.14,.32)
 ;[...String(year)].forEach((d,n)=>font[d].forEach((row,j)=>[...row].forEach((v,i)=>{
  if(v==='1')for(const [a,b] of [[-.15,.15],[.15,.15],[-.15,-.15],[.15,-.15]])k.on(g,(n-1.5)*2.25+(i-1)*.6+a,3.5+(2-j)*.6+b,.17,n<2?'#ffe2a0':'#ffc24a',.14)
 })))
}

// Log seats around a fire. The flames are live, so they flicker.
function bonfire(k,g,n){
 for(let i=0;i<9;i++){const a=i*tau/9;k.ball(g,'#6b5550',Math.sin(a)*1.05,.14,Math.cos(a)*1.05,.27,.2,.25)}
 for(let i=0;i<5;i++){const a=i*tau/5;k.line(g,wood,[Math.sin(a)*.75,.1,Math.cos(a)*.75],[-Math.sin(a)*.1,1.05,-Math.cos(a)*.1],.12,.1,6)}
 for(const a of [.6,2.5,4.4]){const p=[Math.sin(a)*2.5,Math.cos(a)*2.1];k.line(g,'#7a4a33',[p[0]-.7*Math.cos(a),.3,p[1]+.7*Math.sin(a)],[p[0]+.7*Math.cos(a),.3,p[1]-.7*Math.sin(a)],.25,.25,8)}
 const [x,y,z]=g.position.toArray(),live=k.group(k.live,x,y,z),tongues=[]
 for(let i=0;i<6;i++){
  const a=i*tau/5,o=i===5?0:.32,m=new k.T.Mesh(new k.T.ConeGeometry(.4-(i===5?.02:.12),1.7+(i===5?.9:.1*i),7),flames[i%3])
  m.geometry.translate(0,.85,0);m.position.set(Math.sin(a)*o,.2,Math.cos(a)*o);live.add(m);tongues.push(m)
 }
 k.moving.push(t=>tongues.forEach((m,i)=>{m.scale.set(1,.8+.25*Math.sin(t*(7+i)+i*2+n)+.12*Math.sin(t*13+i),1);m.rotation.z=.12*Math.sin(t*5+i*1.7+n);m.rotation.y=t+i}))
 for(let i=0;i<3;i++)k.light(x,y+.8+i*.75,z+.3,['#ff6a2a','#ff9a3a','#ffd070'][i],[.75,.6,.35][i],0)
 k.glow(x,y+1.9,z+.2,ember,15,4.2)
 k.drift(k.weak?5:12,(i,t)=>{const f=(i*.37+t*.32)%1;return [x+.7*Math.sin(i*5+t*1.4)*f,y+1+f*5,z+.4*Math.cos(i*3+t)]},['#ffb45a','#ff7a3a'],.09)
}
const moon=[-41.8,6.5,28.6]
// Push a painted colour away from grey, so its light reads.
const vivid=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),m=Math.min(...v)*.7,t=Math.max(...v)-m;return '#'+v.map(a=>Math.round(255*(a-m)/t).toString(16).padStart(2,'0')).join('')}
const lift=([x,y,z],h)=>[x,y+h,z]
const flames=[]

export default {
 id:'holiday',name:'Holiday village',
 // The lights come on when New York gets dark, which in December is early.
 dates:{from:'12-01',to:'01-03'},time:-1,
 // Golden hour, midday, morning, sunset, blue hour, moonlight.
 land:{tones:['#c1b9bf','#bfc8d2','#c5c3c1','#b98f86','#74698a','#5b5a7c'],amount:.95},
 // The lights stay whatever the weather. Snow lies and falls only when it does in New York.
 bare:bareGround,
 leaf:{tones:['#5d7a52','#568a62','#577f5a','#4c4a3c','#2c4437','#22362f'],amount:.72},
 cap:.62,settle:{tones:['#fdeedd','#faf4ea','#faf2e6','#e6c9b6','#a895ab','#8b7a92'],amount:.5},
 // Warm the painted valley, dim it after dark, and let the lamps do the rest.
 grade:[[1.03,.99,.9],[1.02,1,.95],[1.03,1,.92],[1.03,.93,.82],[.86,.7,.62],[.78,.64,.58]],
 air:{sky:'#ffe0c4',ground:'#ffa983',dim:.72},glow:1.75,
 falling:{colour:'#fff3e2',count:420,speed:.045,drift:.012,size:6},
 night(now){
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',month:'2-digit',day:'2-digit'}).format(now)
  return /12.31|01.01/.test(p)?'fireworks':null
 },
 decorate(k){
  if(!flames.length){for(const c of ['#ff5a1f','#ff9a2e','#ffe08a'])flames.push(new k.T.MeshBasicMaterial({color:c,toneMapped:false}))}
  const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<r
  const W=(x,z,h=0)=>[x,k.land(x,z)+h,z]
  // Trees belong to the place they stand in. Out in the open they stay dark.
  const places=[[-44,-8,19,ivory],[-41,29,10,hanukkah],[-20,49,11,candle],[20,14,9,alpine],[42,39,12,disco],[-33,71,12,candle],[36,74,11,frost],[-19,-18,8,hanukkah],[-8,-17,6,mint],[14,-19,10,ivory],[42,-15,13,champagne],[47,8,10,champagne]]
  k.trees.forEach((p,i)=>{
   const c=places.find(([x,z,r])=>near(p,x,z,r))?.[3]||(p.z>-10&&p.z<9&&Math.abs(p.x)<33?party:null)
   if(c&&i%5<3)k.light(p.x,p.y,p.z,c[i%c.length],p.deep?.11:.13,i%3?0:1.2)
   else if(!c&&i%31===0)k.light(p.x,p.y,p.z,'#ffc877',.1,1.5)
  })
  // Rooflines: candle bulbs, icicles or chasing colours, one kind to a place.
  const trim={1:warm,2:ivory,3:mint,4:warm,5:ivory,6:warm,7:rosy,8:warm,9:mint,10:ivory,31:mint,32:hanukkah,33:ivory,34:ivory,61:ivory,62:ivory,63:ivory,64:ivory,65:ivory,11:mint,70:disco,71:disco,72:disco,73:disco,74:disco,90:mint,91:mint,92:mint,93:champagne,94:champagne,95:frost}
  k.roofs.forEach((p,i)=>{
   const c=trim[p.id]||(p.id>=80&&p.id<90?candle:p.id>11&&p.id<17?alpine:candle),h=c[i%c.length]
   k.light(p.x,p.y+.05,p.z,h,.12,i%2)
   if(c===alpine||c===frost)for(let j=1;j<4-i%2;j++)k.light(p.x+(j%2-.5)*.3,p.y-.24*j,p.z+.1,'#eaf2ff',.075,0)
  })
  // Windows and painted lamps keep their own colour and spill a little of it.
  for(const p of k.lamps){k.glow(p.x,p.y,p.z+.9,vivid(p.c),2.4+Math.min(2.4,p.n/50),Math.min(.9,.15+p.n/90));if(!p.id&&p.n<40)k.light(p.x,p.y,p.z+.2,'#ffc873',.2,1.4)}

  // College: candles in paper bags along the walk, and the great red and gold tree.
  for(const [x0,z0,x1,z1] of [[-46.6,1.5,-46,5.6],[-42.6,1.2,-43.4,5.4]])for(let i=0;i<5;i++){const f=i/4,p=W(x0+(x1-x0)*f,z0+(z1-z0)*f,.22);k.box(k.root,'#ffe2ad',...p,.3,.44,.3);k.light(p[0],p[1]+.12,p[2]+.17,candle[i%3],.2,2)}
  for(let i=0;i<14;i++){const a=i*tau/14,p=W(-45.3+4.5*Math.sin(a),9.9+3.3*Math.cos(a),.22);k.box(k.root,'#ffe2ad',...p,.28,.42,.28);k.light(p[0],p[1]+.12,p[2]+.16,candle[i%3],.18,1.2)}
  const trees=[[-46.4,3.6,13,{lights:['#ffd27a','#ffe3a6','#ff5a45'],glass:['#c8202f',gold,'#9e1626','#ffd98a'],ribbon:'#8c1624'},'#ffb75a'],[1,61.2,11,{lights:['#fff0d0','#ffd98f'],glass:['#e9eef8','#b9c9e6',gold,'#7f9ed6'],ribbon:'#dfe8fb',garland:'#fff3d6'},'#ffe0ad']]
  for(const [u,d,h,look,c] of trees){
   const g=k.place(u,d),[x,y,z]=g.position.toArray(),top=y+h*1.0;fir(k,g,h,look);gifts(k,g,h*.36,9)
   const s=star(k,k.live,x,top,z,h*.075,'#ffe9a8');s.geometry.center();k.moving.push(t=>{s.rotation.y=Math.sin(t*.6)*.6})
   k.halo(x,top,z+.3,'#ffd98c',1.5)
   for(let i=0;i<8;i++){const a=i*tau/8+.2,l=i%2?1.7:3;k.beam([x,top,z],[x+Math.sin(a)*l,top+Math.cos(a)*l,z],'#ffe2a0',{w0:.09,w1:.3,p:.55})}
   for(let i=0;i<4;i++){const a=(i-1.5)*.7;k.glow(x+Math.sin(a)*h*.36,y+h*.16,z+Math.cos(a)*h*.36,c,8,1.4)}
   k.glow(x,y+h*.45,z+h*.3,c,13,1.5)
  }

  // Main Street: the coloured strings and paper lanterns, and only here.
  const pole=i=>[-28.4+i*4.75,i%2?7.9:.7]
  for(let i=0;i<13;i++){
   const [x,z]=pole(i)
   for(let j=0;j<7;j++)k.tube(k.root,j%2?red:snow,x,.65+j*.7,z,.1,.7,.1,8)
   k.ball(k.root,gold,x,5.3,z,.2);k.light(x,5.4,z,'#ffd27a',.3)
   if(i===12)break
   const [X,Z]=pole(i+1)
   k.string([x,5.1,z],[X,5.1,Z],{sag:1,gap:.42,colours:party,size:.15})
   for(let j=1;j<4;j++){const f=j/4;k.lantern(x+(X-x)*f,4.55-4*f*(1-f),z+(Z-z)*f,jewels[(i*3+j)%6],.38)}
  }

  // Moonrise House: Hanukkah under the moon. Silver light falls from it to the yard.
  k.halo(moon[0],moon[1],moon[2]+1,'#ffd98c',.7);k.glow(moon[0],moon[1]+.6,moon[2]+1.6,'#ffe2a0',4,1.6);k.glow(moon[0],moon[1],moon[2]+2.5,'#ffd07a',11,1.6)
  for(const [dx,dz,w] of [[-4.6,6.4,1.5],[-1,8.4,1.7],[3.4,8.2,1.4]])k.beam([moon[0],moon[1],moon[2]+.8],W(moon[0]+dx,moon[2]+dz),'#ffe6b0',{w0:.5,w1:w,p:.3})
  for(const [x,z,s] of [[-46.6,34.6,1.05],[-41.6,37.4,1.3],[-36.4,35.8,1]])k.cast('star',x,z,s*1.15,s*1.05,'#3f74ff',.95,.2)
  for(const x of [-47.4,-35.6])k.string(W(x,31.4,3),W(-41.5,35.6,2.6),{sag:.5,gap:.45,colours:hanukkah,size:.14})

  // Lantern Grove: a ring of oil lamps for the eight nights.
  for(let i=0;i<9;i++){const a=(i-4)*.34,x=-19.9+4.7*Math.sin(a),z=-14.6+3*Math.cos(a);k.light(...W(x,z,.5),i===4?'#ffe2a0':'#ffbd5e',i===4?.3:.22,2)}
  k.glow(-19.7,5,-15,'#4f86ff',9,1.3);k.cast('star',-19.7,-15.8,2.6,1.9,'#8fb4ff',.55,0,2.45)

  // Greenhouse: poinsettias under glass, breathing green light into the cold.
  for(const [dx,l] of [[-2,5],[.4,6.4],[2.6,4.8]])k.beam([-8.2+dx,3.4,-16.4],[-8.2+dx*1.7,3.4+l,-18],'#8dffb0',{w0:.6,w1:1.5,p:.2})
  for(let i=0;i<12;i++){const x=-13+i*.86,p=W(x,-11.4-.5*Math.sin(i*2),.25);k.ball(k.root,'#d1263a',...p,.24,.13,.24);k.ball(k.root,'#ffd25e',p[0],p[1]+.12,p[2],.06)}

  // Observatory: one star of wonder, its light standing on the water.
  const wonder=[14.8,12.4,-19.5]
  k.light(...wonder,'#fff3cf',.55,0);k.halo(...wonder,'#ffe6ae',1.7)
  for(const [dx,dy,p] of [[0,2.6,.7],[0,-5.4,.75],[1.7,0,.6],[-1.7,0,.6],[.8,.9,.3],[-.8,.9,.3],[.8,-.9,.3],[-.8,-.9,.3]])k.beam(wonder,[wonder[0]+dx,wonder[1]+dy,wonder[2]],'#fff0c8',{w0:.13,w1:.05,p})
  for(const dx of [-2.2,.3,2.6])k.beam(wonder,[14.9+dx,1.9,-16],'#ffeab8',{w0:.1,w1:.95,p:.26})
  k.glow(14.9,5,-15,'#ffe2a8',9,1.1)

  // Theatre: New Year's Eve opening night, with searchlights over the hills.
  for(const [x,z,tx,s] of [[37.6,-10.5,31,1],[48.4,-10.5,55,-1]]){
   const p=W(x,z);k.tube(k.root,'#2a2733',p[0],p[1]+.35,p[2],.5,.7,.6,14);k.light(p[0],p[1]+.85,p[2],'#fff3d0',.34,2)
   k.beam([p[0],p[1]+.8,p[2]],[tx,p[1]+27,z-7],'#ffe9bd',{w0:.35,w1:2.3,p:.42,sway:5.5*s,speed:.17})
  }
  for(let i=0;i<13;i++){const x=39+i*.6;k.light(...W(x,-12.6-.12*Math.abs(i-6),.3),champagne[i%3],.13,1.6)}
  k.glow(42.3,3,-11.5,'#ffc55e',10,2)

  // Laboratory: midnight countdown. A glass ball climbs down its mast.
  const mast=[48.3,8.6,6]
  k.tube(k.root,'#cfd6e6',mast[0],mast[1]+3.2,mast[2],.07,6.4,.05,8)
  const ball=k.group(k.live,...mast),skinBall=new k.T.Mesh(new k.T.IcosahedronGeometry(.95,1),new k.T.MeshBasicMaterial({color:'#ffedc0',toneMapped:false}));ball.add(skinBall)
  const facets=new k.T.LineSegments(new k.T.EdgesGeometry(skinBall.geometry),new k.T.LineBasicMaterial({color:'#c98a34'}));facets.scale.setScalar(1.01);ball.add(facets)
  const drop=t=>mast[1]+5.9-4.2*((t/60)%1)
  k.moving.push(t=>{ball.position.y=drop(t);ball.rotation.y=t*.5});ball.position.y=drop(0)
  k.drift(9,(i,t)=>{const a=i*tau/9+t*.5;return [mast[0]+1.05*Math.cos(a),drop(t)+.6*Math.sin(i*2.3),mast[2]+1.05*Math.sin(a)+.2]},champagne,.2)
  k.glow(48,1.8,13,'#ffdf9e',9,1.3)

  // Dance village: a mirror ball turns over the floor.
  const mirror=[41.9,6.8,42.1]
  k.ball(k.root,'#dfe4f2',...mirror,.62);k.light(...mirror,'#fff4ee',.3,0);k.halo(...mirror,'#ffc0da',1.1)
  k.cast('spots',41.9,42.1,5.8,4.3,'#ffb6d2',.85,0,1.02)
  for(let i=0;i<6;i++){const a=i*tau/6;k.beam(mirror,[mirror[0]+4*Math.sin(a),1,mirror[2]+2.8*Math.cos(a)],['#ffc7dd','#ffe0a2','#e2d2ff'][i%3],{w0:.05,w1:.5,p:.36,sway:1.5,speed:.5})}
  for(const [x,z] of [[36.4,34.4],[48.6,34.4],[36,44.4],[49.4,43.6]])k.string([...mirror],W(x,z,3.6),{sag:.4,gap:.5,colours:disco,size:.12})
  k.glow(41.9,3.2,43,'#ff7fb0',9,1.2)

  // Chapel quarter: Christmas Eve. Window light lies across the snow.
  k.cast('glass',-31.6,81.2,1.5,2.9,'#ffffff',.7,.3);k.cast('glass',-28.6,69.3,.95,1.7,'#ffffff',.5,-.1)
  k.beam([-38.6,4.9,71.9],W(-31.7,80.6),'#ffd0a0',{w0:.5,w1:1.5,p:.45})
  for(let i=0;i<22;i++){const a=i*tau/22;k.light(-30.9+3.5*Math.sin(a),1.12,73.8+2.7*Math.cos(a),candle[i%3],.17,1.4)}
  for(let i=0;i<9;i++){const p=W(-41.5+i*1.55,80.6+Math.sin(i)*.4,.22);k.box(k.root,'#ffe2ad',...p,.28,.42,.28);k.light(p[0],p[1]+.12,p[2]+.16,candle[i%3],.2,1.8)}

  // Reading rooms: lamplight from tall windows, and a fire to read by.
  for(const [x,z,p] of [[-22.4,52.6,.5],[-13.2,54.4,.44]])k.cast('frame',x,z,1.1,2.2,'#ffb75a',p,.42)
  k.glow(-17,3,51,'#ffb04f',9,1.6)

  // Alpine cabins: red and cream, with bright doorways round the court.
  for(const [x,z] of [[17,13.4],[22.8,14],[16.4,21.6],[23.8,22.6]])k.glow(x,1.8,z,'#ffb35c',4.6,1.3)
  for(const [a,b] of [[[14.6,12.6],[20,17.4]],[[25,13],[20,17.4]],[[15.4,21.4],[20,17.4]],[[25,22],[20,17.4]]])k.string(W(...a,3.3),W(...b,4.2),{sag:.5,gap:.48,colours:alpine,size:.13})
  {const g=k.spot(20,17.4);fir(k,g,4.2,{lights:['#ff5a45','#ffe3a6'],glass:['#c8202f','#f6ead8'],ribbon:'#f6ead8'});k.light(20,k.land(20,17.4)+4.35,17.5,'#ffe2a0',.36)}

  // Fairground: peppermint, with lights that run around the rides.
  k.drift(26,(i,t)=>{const a=i*tau/26+t*.35;return [6.9+3*Math.sin(a),3.5,77.2+2.5*Math.cos(a)]},mint,.2)
  k.glow(3,3,83,'#ff8a7a',9,1.1);k.glow(-1,4,75,'#ffd9a0',9,1.1)

  // Boathouse: the pond is a skating rink in ice light.
  {const x=37.6,z=79.6;k.cast('ice',x,z,8.2,5.6,'#cfe4ff',.8,0,1.02)
   for(let i=0;i<48;i++){const a=i*tau/48;k.light(x+8.9*Math.sin(a),.95,z+6.2*Math.cos(a),frost[i%3],.15,1.5)}
   k.glow(x,2.4,z,'#a9ccff',10,.9)
   for(const [dx,dz] of [[-4,2],[4.6,1]])k.cast('flake',x+dx,z+dz,1.5,1.2,'#eaf4ff',.6,0,1.06)}

  // The Green: a winter concert. Three spotlights cut through the haze, and one
  // great snowflake turns slowly on the lawn.
  k.cast('flake',-1.4,37,8.2,8.6,'#ffe9cf',.2,0,.9);k.glow(-1.4,5,37,'#ffd9a8',15,1.1)
  for(const [x,z,c,tx,ty,tz] of [[-10.4,20.6,'#7fe6ff',-9.7,1.4,22],[-7,20,'#ffd58a',-6.4,1.4,21.4],[-3.6,19.2,'#ff6f9f',-3,1.4,20.4]])k.beam([x*.72-2,7.1,z+1.2],[tx,ty,tz+1],c,{w0:.1,w1:1.15,p:.85,sway:.35,speed:.35})
  for(const [x,c] of [[-12.6,'#8fe0ff'],[-1.2,'#ff8fb4']])k.beam([x*.6-2.8,6.6,21.6],[x,.9,31],c,{w0:.12,w1:1.9,p:.26,sway:2,speed:.21})
  const rim=i=>{const a=i*tau/16;return [-7.6+11.6*Math.sin(a),39+15.4*Math.cos(a)]}
  for(let i=0;i<16;i++)if(i<6||i>10){
   const [x,z]=k.at(...rim(i)).filter((_,j)=>j!==1),y=k.land(x,z),[X,,Z]=k.at(...rim(i+1))
   k.tube(k.root,wood,x,y+1.9,z,.07,3.8,.09,7);k.light(x,y+3.9,z,'#ffe0a0',.26,1)
   if(i!==5)k.string([x,y+3.7,z],[X,k.land(X,Z)+3.7,Z],{sag:.8,gap:.55,colours:ivory,size:.12})
  }

  // The river carries candles, and its lanterns stand on their own reflections.
  for(let z=10,i=0;z<96;z+=7.4,i++){
   const s=i%2?1:-1,x=k.channel(z)+s*(k.stream(z)+1.15),y=k.land(x,z)
   if(y<.1)continue
   k.tube(k.root,wood,x,y+.8,z,.05,1.6,.06,6);k.lantern(x,y+1.85,z,'#ffb04a',.34,1.2)
   k.cast('ripple',k.channel(z)+s*(k.stream(z)-.55),z+2.2,.55,2,'#ffb65a',.8,0,-.5)
  }
  k.drift(k.weak?16:26,(i,t)=>{const z=9+(i*17.3+t*.55)%92;return [k.channel(z)+Math.sin(i*9.7)*1.1,-.12,z]},['#ffbf5e','#ffd98f'],.18)

  // The woods: moonlight between the trunks, low mist and a few fireflies.
  for(const [x,z,w,p] of [[-54,112,1.9,.34],[-46,114,1.2,.26],[-27,113,2.1,.34],[-17,115,1.2,.24],[8,117,1.7,.3],[47,107,2,.34],[56,106,1.3,.26]])k.beam([x-8,24,z],[x+1.5,3.5,z+2],'#ffe3bd',{w0:w*.6,w1:w*1.7,p:p*1.7})
  for(const [x,z,w,l] of [[-40,112,16,6],[-4,115,15,6],[50,106,13,6]])k.cast('mist',x,z,w,l,'#d9a9b0',.3,0,8.5)
  k.drift(k.weak?16:46,(i,t)=>{const x=-62+(i*41.3)%122;return [x+1.6*Math.sin(t*.4+i*2.3),9+2*Math.sin(t*.55+i*1.7)+(i%4),108+(i*7.7)%12+Math.cos(t*.3+i)]},['#ffe08a','#ffd06a'],.17)

  // A few real fires, with log seats. They throw the longest shadows.
  for(const [i,[u,d]] of [[-39.7,27.4],[47,82],[-25,47.5]].entries())bonfire(k,k.place(u,d,i,1.15),i)
  // A handful of sky lanterns drift off over the hills.
  k.drift(k.weak?7:13,(i,t)=>{const f=(i*.618+t*(.006+.002*(i%3)))%1;return [-60+((i*37.7)%120)+2.4*Math.sin(t*.13+i*2.1),3+f*17,-24-((i*13)%14)]},['#ffb04a','#ff9a4d'],.42)

  // Hanukkah square, between the Green and the fair.
  k.glow(...lift(k.at(-8.2,64),3.4),'#ffb44d',12,2);k.glow(...lift(k.at(-26,63.5),2),'#5b8dff',8,1.6)
  for(const [u,d] of [[-19,63.4]])k.cast('star',...k.at(u,d).filter((_,j)=>j!==1),1.25,1.1,'#4f80ff',.9,.1)
  k.glow(...lift(k.at(19.2,69),2),'#ffa03c',8,1.5)
  menorah(k,k.place(-8.2,61.6,.05,1.05))
  kinara(k,k.place(19.2,66.6,-.1,1.05))
  for(const [i,[u,d,s,c]] of [[-26.1,61.4,1.2,blue],[-24,63.2,.75,'#8b4bb0'],[-28.3,62.9,.85,'#2f8f8a']].entries()){
   const g=k.group(k.live,...k.at(u,d)),spin=k.group(g);g.scale.setScalar(s);dreidel(k,spin,c)
   k.moving.push(t=>{spin.rotation.y=t*(1.1+i*.35)+i;g.rotation.z=.1*Math.sin(t*1.3+i);g.rotation.x=.08*Math.cos(t*1.1+i)})
   for(let j=0;j<5;j++){const q=k.place(u+Math.sin(j*2.4+i)*1.9,d+1.1+Math.cos(j*2.4)*.7);k.tube(q,gold,0,.06,0,.28,.1,.28,14)}
  }
  gingerbread(k,k.place(53,53.2,-.12,1.1))
  sleigh(k,k.place(-29.4,78,.2,1.1))
  yearSign(k,k.place(46.7,28.4,-.05,.72),(()=>{const [m,y]=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric',year:'numeric'}).format(new Date()).split('/').map(Number);return m>6?y+1:y})())
  for(const [i,[u,d]] of [[-67,42.5],[63,40],[-40,48],[41,77.5],[-23.5,16.9]].entries())snowman(k,k.place(u,d,.2-.1*i,1.05),[red,blue,'#2f8f6b','#8b4bb0',gold,red][i])
  for(let i=0;i<5;i++)for(const s of [-1,1]){const g=k.place(-43.2+s*1.7,-5.5+i*1.9);cane(k,g,0,0,2.1,-s);k.on(g,-s*.3,2.5,.12,i%2?'#ff6b6b':'#fff1cf',.2)}
 },
 // Buildings that aren't in the painting. The lights follow each roofline.
 venue(k,key,line){
  const looks=[ivory,candle,frost,warm,rosy],c={circus:party,launch:jewels,arcade:jewels,cinema:candle,music:rosy}[key]||looks[[...key].reduce((n,x)=>n+x.charCodeAt(0),0)%looks.length]
  line.forEach(([x,y,z],i)=>k.light(x,y,z,c[i%c.length],.13,.3))
  if(line.length>2){const [x,y,z]=line[line.length>>1];k.glow(x,y-1.4,z+1.6,'#ffb45e',4.5,.9)}
 },
 home(k,n){
  const g=k.root,c=[ivory,warm,candle,frost,warm,party][n%6],s=k.style,o={colours:c,size:.12,wire:null}
  const simple=['cottage','tower','dome','shop'].includes(s.shape)&&!s.structure?.length&&s.foundation!=='dog',h=s.shape==='tower'?4.3:2.88
  if(simple){
   if(s.shape==='cottage'||s.shape==='tower')for(const d of [-1,1])k.stringOn(g,[0,h+1.28,1.86],[d*1.82,h-.12,1.86],{...o,sag:.02,gap:.36})
   else if(s.shape==='dome')for(let i=0;i<15;i++){const a=(i-7)*.24;k.on(g,Math.sin(a)*1.98,h+.05,Math.cos(a)*1.93,c[i%c.length],.12)}
   else k.stringOn(g,[-1.82,h+.24,1.7],[1.82,h+.24,1.7],{...o,sag:.02,gap:.33})
   if(!s.windows||s.windows==='classic'){const w=new k.T.Mesh(new k.T.TorusGeometry(.25,.085,5,12),new k.T.MeshStandardMaterial({color:'#24734f',roughness:.73}));w.position.set(0,1.45,1.8);g.add(w);k.ball(g,red,0,1.2,1.88,.08)}
  }
  // Firelight in every window. Gardens differ, so no two neighbours match.
  if(simple)for(const x of [-1.04,1.04])for(let y=1.32;y<h-.5;y+=1.69)for(const a of [-.18,.18])for(const b of [-.21,.21])k.pane(g,x+a,y+b,1.65,.3,.38,['#ffc466','#ffb24a','#ffd58a'][n%3])
  k.glowOn(g,0,1.5,3,'#ffa648',5,1.3);k.on(g,-.62,2.05,1.95,'#ffc06a',.17)
  const kind=n%4,posts=[-1,1].map(d=>[d*2.12,1.35,1.55])
  if(kind===0)for(const p of posts){k.tube(g,'#e9eef8',p[0],.65,p[2],.06,1.3,.05,5);k.on(g,p[0],1.42,p[2],'#ffb85c',.28)}
  if(kind===1)for(let i=0;i<4;i++)for(const s of [-1,1]){k.box(g,'#ffe2ad',s*.75,.2,2.3+i*.55,.2,.32,.2);k.on(g,s*.75,.3,2.42+i*.55,'#ffb85c',.13)}
  if(kind===2)k.stringOn(g,posts[0],posts[1].map((v,i)=>i===1?1.2:v+(i===2?.9:0)),{colours:ivory,size:.11,sag:.35,gap:.34})
  if(kind===3)return
  const t=k.group(g,n%2?2.02:-2.02,0,.45);t.updateMatrixWorld(true);tree(k,t,2.1,ivory,.1)
 }
}
