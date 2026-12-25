// The town's four everyday looks. Each follows the calendar by itself, and the
// day of the year decides how far along it is: blossom opens and falls, leaves
// turn and thin out. The weather on top comes from weather.mjs. A holiday look
// goes first while its dates last.
const clamp=v=>Math.max(0,Math.min(1,v)),step=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const hill=(a,b,c,d,v)=>step(a,b,v)*step(d,c,v)
const tau=Math.PI*2
// Average open ground in the painting at golden hour, midday, morning, sunset,
// blue hour and moonlight. A tint keeps the painter's light and shifts its colour.
const ground=[[.585,.548,.356],[.684,.747,.537],[.614,.648,.434],[.395,.287,.213],[.188,.225,.273],[.151,.245,.248]]
const hex=c=>'#'+c.map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0')).join('')
const tint=(r,g,b)=>ground.map(c=>hex([c[0]*r,c[1]*g,c[2]*b]))
// What a leaf's own colour becomes in each light.
const leafLight=[[1.02,.92,.78],[1,1,1],[1.02,.98,.9],[.8,.64,.6],[.42,.46,.6],[.3,.38,.5]].map(hex)
export const snow={tones:['#bfbac1','#bcc8d4','#c4c6c8','#b8968f','#8792b5','#6c7ca6'],settle:['#f0e6e2','#e2e9f1','#e6e5e3','#e2c5b8','#a3aeca','#8491b6']}
// Which bloom a tree gets. r and s are its own lucky numbers, x and y where it
// stands on the map. Nothing leaves the painter's colour as it was.
const pick=(r,list)=>{for(const [share,colour] of list){if(r<share)return colour;r-=share}return null}
// The river bank, a little way up from the water, away from the bridges.
function bank(k,gap,off,use){
 for(let z=9,i=0;z<100;z+=gap,i++)for(const s of [-1,1]){
  const wob=Math.sin(i*2.4+s)*.5,X=k.channel(z)+s*(k.stream(z)+off+wob),y=k.land(X,z)
  if(y>.25)use(X,y,z+Math.sin(i*5.1)*.3,i,s)
 }
}
// A small bed of flowers, if the spot is clear of paths, bridges and doors.
const bed=(k,list,x,z,colours,i,n=6)=>{if(!k.clear(x,z,.75))return;for(let j=0;j<n;j++){const a=j*2.4+i,r=.16+.17*Math.sqrt(j),X=x+Math.sin(a)*r*1.35,Z=z+Math.cos(a)*r;list.push([X,k.land(X,Z),Z,colours[(i+(j>3))%colours.length],.8+.35*((i*j*7)%5)/5])}}
// Round the foot of the trees out in the open, never in the woods.
const shade=(k,n,use)=>{const open=k.trees.filter(p=>!p.deep&&p.z>8&&p.z<96&&Math.abs(p.x)<60);for(let i=0;i<n;i++){const p=open[(i*7919)%open.length];if(!p)return;const x=p.x+Math.sin(i*2.4)*1.7,z=p.z+1.1+Math.cos(i*3.1)*.9;use(x,k.land(x,z),z,i)}}

const spring={
 id:'spring',name:'Spring',dates:{from:'03-16',to:'05-31'},peak:'04-16',time:-1,
 at(d){
  const bloom=hill(84,99,113,132,d),fresh=step(75,120,d)
  return {bloom,
   land:{tones:tint(.88+.04*(1-fresh),1.01,.84),amount:.3+.32*fresh},
   // Cherry trees stand by the river and round the Green, with others dotted about.
   leaves(r,s,x,y){
    const river=Math.abs(x-(.53+.1*(y-.75)))<.11&&y<1.7,green=Math.hypot((x-.44)/.17,(y-.92)/.3)<1
    const share=(river||green?.8:y>1.55?.36:.5)*bloom
    if(r<share)return pick(s,[[.45,'#ff9fb6'],[.33,'#ffbdc9'],[.22,'#ffd2d6']])
    return pick(s,[[.4,'#7fae4e'],[.35,'#95bd58'],[.25,'#6c9f56']])
   },leafy:.62+.3*bloom,
   falling:{kind:'petal',colours:['#f9c3d3','#fff0f3'],count:150,amount:bloom*.55,speed:.05,drift:.03,size:8},
   river:{colours:['#fbd0dc','#fff2f5'],amount:bloom},flowers:step(76,90,d)}
 },
 decorate(k,d){
  const {flowers,bloom}=this.at(d);if(!flowers)return
  const list=[],early=['#ffd84d','#ffe88a','#fff6df'],late=['#ff7d8f','#ffb25c','#fff2dc','#c79be8']
  bank(k,k.weak?2.2:1.35,1.5,(x,y,z,i,s)=>{if((i*7+s)%5<3)bed(k,list,x,z,d>118?late:early,i)})
  for(let i=0;i<(k.weak?26:46);i++){const a=i*tau/(k.weak?26:46),[x,,z]=k.at(-7.6+15.4*Math.sin(a),39+19.6*Math.cos(a));bed(k,list,x,z,late,i,7)}
  shade(k,k.weak?18:44,(x,y,z,i)=>bed(k,list,x,z,early,i,5))
  k.scatter('flower',list)
  // Petals gather under the trees once they start to fall.
  const down=[];if(bloom>.3)shade(k,k.weak?120:320,(x,y,z,i)=>down.push([x,y+.06,z,i%3?'#f9c9d6':'#fff0f3',.12]))
  k.scatter('leaf',down)
 }
}
const summer={
 id:'summer',name:'Summer',dates:{from:'06-01',to:'09-14'},peak:'07-08',time:-1,
 at(d){
  const high=hill(150,170,225,262,d)
  return {
   land:{tones:tint(.84,.98,.66),amount:.42},
   leaves:(r,s)=>pick(s,[[.42,'#3f8a4c'],[.33,'#57994a'],[.25,'#2f7a52']]),leafy:.72,
   fireflies:.35+.65*high,flowers:1}
 },
 decorate(k){
  const list=[],c=['#fff4d2','#ffcf4a','#ff8f6b','#b58ae0']
  bank(k,k.weak?3:1.9,1.7,(x,y,z,i,s)=>{if((i*5+s)%4<2)bed(k,list,x,z,c,i)})
  k.scatter('flower',list)
 }
}
const autumn={
 id:'autumn',name:'Autumn',dates:{from:'09-15',to:'11-30'},peak:'10-24',time:-1,
 at(d){
  // Turning works through the trees one by one, then the crowns thin and brown.
  const turn=step(256,296,d),late=step(306,334,d),peak=hill(268,290,316,336,d)
  return {turn,late,
   land:{tones:tint(1.04,.93,.68),amount:.3+.32*turn},
   leaves(r,s){
    if(r>turn*.94)return pick(s,[[.5,'#5d8f49'],[.5,'#7b9a48']])
    if(s<late*.62)return '#8a6a50'
    return pick((s*7.3)%1,[[.27,'#d8772f'],[.24,'#c4452f'],[.27,'#e0a63a'],[.12,'#a8383a'],[.1,'#4d8049']])
   },leafy:.8,
   falling:{kind:'leaf',colours:['#e08a35','#c9482f'],count:90,amount:.2+.8*peak,speed:.06,drift:.045,size:13},
   river:{colours:['#e79a3c','#cf5435'],amount:peak*.8},
   fireflies:.25*step(274,258,d),litter:turn}
 },
 decorate(k,d){
  const {litter}=this.at(d),down=[],c=['#d9792e','#c2472e','#e3a93c','#a65b32']
  if(litter>.15)shade(k,Math.round((k.weak?200:560)*litter),(x,y,z,i)=>down.push([x,y+.07,z,c[i%4],.15]))
  k.scatter('leaf',down)
  // Pumpkins by the fair and along the market side of the Green.
  if(d>265&&d<334)for(const [i,[u,dd,s]] of [[-21.9,28.4,1],[-20.8,29,.72],[-22.7,29.4,.6],[8.6,58.8,.9],[9.7,59.6,.65],[-20.6,70,.9],[-19.7,70.8,.62],[18.6,30.6,.8]].entries()){
   const g=k.place(u,dd,i,s);for(let j=0;j<6;j++){const a=j*tau/6;k.ball(g,j%2?'#e9812a':'#d86f20',Math.sin(a)*.26,.36,Math.cos(a)*.26,.34,.36,.34)}
   k.tube(g,'#5d7340',0,.78,0,.05,.26,.08,6)
  }
 }
}
// Winter grass with no snow on it.
export const bareGround={tones:tint(.98,.93,.92),amount:.42}
const winter={
 id:'winter',name:'Winter',dates:{from:'12-01',to:'03-15'},peak:'01-22',time:-1,
 at(d){
  const thaw=step(46,75,d)*step(200,90,d)
  return {snowy:true,
   land:bareGround,
   leaves:(r,s)=>r<.3+.25*thaw?pick(s,[[.6,'#3f6c55'],[.4,'#4d7a5b']]):pick(s,[[.5,'#86756f'],[.3,'#776a6b'],[.2,'#95836f']]),leafy:.82,
   glow:.95}
 },
 decorate(k){
  // Windows and street lamps warm the snow around them.
  for(const p of k.lamps)k.glow(p.x,p.y,p.z+.9,p.c,2.2+Math.min(2.2,p.n/55),Math.min(.6,.12+p.n/130))
 }
}
export default [spring,summer,autumn,winter]
export {leafLight}
