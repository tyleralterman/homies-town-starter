// Reads the painted terrain once and sorts its pixels, so a skin can repaint
// the land without new art. Red: open ground. Green: leaves. Blue: how much
// would settle on top (roofs, treetops, bushes). It also surveys where lights
// can hang on the painted trees and rooflines, in valley metres. Whatever shines
// by itself after dark (the moon on Moonrise House, windows, stage lights) is marked
// red and green together, so a skin leaves it alone and it lights its surroundings.
// The wards south of the old town get the same treatment in one long strip, kept in
// cover-land.webp and marks-land.json. The first files don't change when a ward is added.
import fs from 'node:fs'
import * as T from 'three'
import sharp from 'sharp'
const W=2700
// Rows of the small pictures: the old town is 0 to 1000, each ward adds 250, and the
// first ward's own picture starts at 785, under the trees.
export const landTop=785,wardRows=250
let H=1000
// The land's shape, with the hills and river carried on south for the wards.
export const farGround=code=>{
 const swap=(a,b)=>{if(!code.includes(a))throw Error('The ground has changed: '+a);code=code.replace(a,()=>b)}
 swap('function channel(z){','function channel(z){const old=nearChannel(z);return z<116?old:farRiver(z,old)}\nfunction nearChannel(z){')
 swap('let edge=abs(x-channel(z))-streamWidth(z)','if(d>116)h=farLand(u,d,h);let edge=abs(x-channel(z))-streamWidth(z)')
 return fs.readFileSync('engine/growth.js','utf8')+code
}
export async function cover(){await strip('dist/cover.webp','dist/marks.json',0);await strip('dist/cover-land.webp','dist/marks-land.json',4)}
async function strip(target,survey,wards){
 const first=wards?landTop:0,each=n=>wards?Array.from({length:wards},(_,i)=>'terrain/'+n.replace('.','-'+(i+1)+'.')):['terrain/'+n]
 const sources=[...each('bg1.webp'),...each('bg4.webp'),...each('depth.png'),'terrain/ids.png','engine/geography.js','skins/cover.mjs',...(wards?['engine/growth.js',survey.replace('-land','')]:[])]
 if(fs.existsSync(survey)&&fs.existsSync(target)&&sources.every(f=>fs.statSync(f).mtimeMs<=fs.statSync(target).mtimeMs))return
 H=wards?1000-first+wardRows*wards:1000
 const read=async(f,k='nearest')=>{
  const files=each(f),rows=i=>!wards?1000:i?wardRows:1000-first+wardRows
  const parts=await Promise.all(files.map((f,i)=>sharp(f).removeAlpha().resize(W,rows(i),{fit:'fill',kernel:k}).toColourspace('srgb').raw().toBuffer({resolveWithObject:true})))
  return {data:Buffer.concat(parts.map(p=>p.data)),info:parts[0].info}
 }
 const [day,dep,ids]=[await read('bg1.webp','lanczos3'),await read('depth.png'),wards?{data:Buffer.alloc(W*H),info:{channels:1}}:await read('ids.png')]
 const dusk=await read('bg4.webp','lanczos3')
 let geography=fs.readFileSync('engine/geography.js','utf8').replace(/^const atlas=.*$/m,'')
 if(wards)geography=farGround(geography)
 const river=new Function('curve','mix','abs','sin',geography+';return {landY,channel,streamWidth}')(v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)},(a,b,t)=>a+(b-a)*t,Math.abs,Math.sin)
 const {landY}=river
 const cam=new T.OrthographicCamera(-30.75,30.75,20.5,-20.5,.01,260)
 cam.position.set(12,54,80);cam.lookAt(0,3.688,0);cam.translateZ(100);cam.updateMatrixWorld()
 const e=cam.matrixWorld.elements,pos=new Float32Array(W*H*3)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const n=j*W+i,vx=((i+.5)/W-.5)*4.5*61.5,vy=-(.5+((j+first+.5)/1000-.5)*2.5)*41,k=n*dep.info.channels
  const vz=-(75+164*(dep.data[k]/255+dep.data[k+1]/65025-(first?dep.data[k+2]:0))+.033)
  for(let a=0;a<3;a++)pos[n*3+a]=e[a]*vx+e[4+a]*vy+e[8+a]*vz+e[12+a]
 }
 const out=Buffer.alloc(W*H*3),clamp=v=>Math.max(0,Math.min(1,v)),step=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
  const n=j*W+i,p=n*3,x=pos[p],y=pos[p+1],z=pos[p+2]
  if(!first&&(z<-32&&j<150&&y>40||dep.data[n*dep.info.channels]>250))continue
  const land=landY(x,z),rise=y-land,c=day.data,q=n*day.info.channels,r=c[q]/255,g=c[q+1]/255,b=c[q+2]/255
  const lum=.25*r+.62*g+.13*b,top=Math.max(r,g,b),sat=(top-Math.min(r,g,b))/(top+.001)
  const id=ids.data[n*ids.info.channels]
  const water=b>r*1.18&&b>g*.9&&sat>.25
  const ground=land>.1&&rise<.34&&rise>-.6&&!water&&!(id&&id<36)
  if(ground){
   // Paths and plazas stay readable, with a dusting.
   const path=step(.0,.055,r-g)
   out[p]=255*(1-.62*path)*step(.3,.5,lum+.12)
   continue
  }
  if(water||land<.05&&y<.4)continue
  const ax=pos[p+3]-pos[p-3],ay=pos[p+4]-pos[p-2],az=pos[p+5]-pos[p-1]
  const up=W*3,bx=pos[p-up]-pos[p+up],by=pos[p-up+1]-pos[p+up+1],bz=pos[p-up+2]-pos[p+up+2]
  let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
  const len=Math.hypot(nx,ny,nz)||1;ny=Math.abs(ny/len)
  // Bridges are painted in the colours of autumn leaves. Go by where they are.
  const span=Math.abs(x-river.channel(z))-river.streamWidth(z)
  if(!(id&&id<36)&&span<6&&rise<3.4&&(span<1||r>g*1.03)){out[p]=255*.45*step(.6,.9,ny)*step(-.4,.3,y);continue}
  // Streets and decks sit above the land. Sweep them like paths.
  if(!(id&&id<36)&&(ny>.9&&rise<1.3&&sat<.45||land<.3)){out[p]=255*(.3+.7*step(-.01,.03,g-r))*step(.4,.8,ny);continue}
  const leaf=!id&&sat>.3&&rise>.3&&!(r>.75&&b>.6)
  if(leaf){out[p+1]=255;out[p+2]=255*clamp(step(.3,.66,lum)*(.55+.45*step(.2,.8,ny)))}
  else out[p+2]=255*step(.5,.82,ny)*(id?.95:.7)
 }
 const lamps=new Map()
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
  const n=j*W+i,p=n*3,q=n*day.info.channels,s=n*dusk.info.channels,x=pos[p],y=pos[p+1],z=pos[p+2]
  if(!first&&(z<-32&&j<150&&y>40||dep.data[n*dep.info.channels]>250))continue
  const id=ids.data[n*ids.info.channels],rise=y-landY(x,z)
  // Pools of light painted on the lawn are ground, not lamps.
  if(rise<(id===36||id===37?.45:id?-9:1.7)||y<.1)continue
  const c=[0,1,2].map(a=>dusk.data[s+a]/255),d=[0,1,2].map(a=>day.data[q+a]/255),top=Math.max(...c)
  const lit=step(.44,.6,top)*step(.62,.82,top/(Math.max(...d)+.02))
  if(lit<.5)continue
  out[p]=out[p+1]=255;out[p+2]=0
  const key=[x/2.4,y/2.4,z/2.4].map(Math.floor).join(),l=lamps.get(key)||[0,0,0,0,0,0,0,id];lamps.set(key,l)
  ;[x,y,z,...c].forEach((v,a)=>l[a]+=v);l[6]++
 }
 const found=marks(out,pos,ids)
 found.lamps=[...lamps.values()].filter(l=>l[6]>(l[7]?5:1)).map(l=>[...[0,1,2].map(a=>Math.round(l[a]/l[6]*20)),'#'+[3,4,5].map(a=>Math.round(l[a]/l[6]*255).toString(16).padStart(2,'0')).join(''),l[6],l[7]])
 found.crowns=crowns(out,pos,day,first)
 if(first){
  // Trees the first picture already shows keep their number, so they keep their colour.
  const old=JSON.parse(fs.readFileSync(survey.replace('-land',''),'utf8')).crowns,grid=new Uint16Array(old.w*old.h);let n=0;for(let i=0;i<old.runs.length;i+=2){grid.fill(old.runs[i+1],n,n+old.runs[i]);n+=old.runs[i]}
  const c=found.crowns,mine=new Uint16Array(c.w*c.h);n=0;for(let i=0;i<c.runs.length;i+=2){mine.fill(c.runs[i+1],n,n+c.runs[i]);n+=c.runs[i]}
  const votes=new Map();for(let j=0;j<8;j++)for(let i=0;i<c.w;i++){const a=mine[j*c.w+i],b=grid[(j+c.top)*c.w+i];if(a>1&&b>1){const v=votes.get(a)||new Map();votes.set(a,v);v.set(b,(v.get(b)||0)+1)}}
  c.same=[...votes].map(([a,v])=>[a,[...v].sort((p,q)=>q[1]-p[1])[0][0]])
 }
 fs.writeFileSync(survey,JSON.stringify(found))
 // Small enough to travel inside map.js, so a skin never waits for a second file.
 await sharp(out,{raw:{width:W,height:H,channels:3}}).resize(1800).webp({quality:55,smartSubsample:true}).toFile(target)
}
// Which painted tree each leaf belongs to, so a season can colour whole trees.
// Seen from above, every crown has a top; a leaf belongs to the nearest one.
// 1 is open grass, clear of paths, 0 is anything else, trees count up from 2.
// Rows are run-length coded: how many, then which.
export const crownW=720,crownH=267
function crowns(out,pos,day,top){
 const from=top?Math.ceil(top*crownH/1000):0,crownRows=top?Math.floor((top+H)*crownH/1000)-from:crownH
 const cell=.3,X0=-150,Z0=top?50:-110,GW=1100,GH=top?1240:800,tall=new Float32Array(GW*GH).fill(-9),spot=(x,z)=>[Math.floor((x-X0)/cell),Math.floor((z-Z0)/cell)]
 const leaf=n=>out[n*3+1]>200&&!out[n*3]
 for(let n=0;n<W*H;n++)if(leaf(n)){const [a,b]=spot(pos[n*3],pos[n*3+2]);if(a>0&&b>0&&a<GW-1&&b<GH-1)tall[b*GW+a]=Math.max(tall[b*GW+a],pos[n*3+1])}
 const list=[]
 for(let i=0;i<tall.length;i++)if(tall[i]>-9)list.push(i)
 list.sort((a,b)=>tall[b]-tall[a])
 const seeds=[],near=new Map(),R=2.8,key=(x,z)=>Math.floor(x/R)*4096+Math.floor(z/R)
 const nearest=(x,z)=>{let best=1e9,hit=-1;for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)for(const s of near.get(key(x+a*R,z+b*R))||[]){const d=(seeds[s][0]-x)**2+(seeds[s][1]-z)**2;if(d<best){best=d;hit=s}}return [best,hit]}
 for(const i of list){const x=X0+(i%GW+.5)*cell,z=Z0+(Math.floor(i/GW)+.5)*cell;if(nearest(x,z)[0]<R*R)continue;const k=key(x,z);if(!near.has(k))near.set(k,[]);near.get(k).push(seeds.length);seeds.push([x,z,0,0,0])}
 const grid=new Uint16Array(crownW*crownRows)
 for(let j=0;j<crownRows;j++)for(let i=0;i<crownW;i++){
  const n=Math.min(H-1,Math.max(0,Math.floor((j+from+.5)*1000/crownH)-top))*W+Math.min(W-1,Math.floor((i+.5)*W/crownW)),q=n*day.info.channels
  if(leaf(n))grid[j*crownW+i]=nearest(pos[n*3],pos[n*3+2])[1]+2
  else if(out[n*3]>150&&!out[n*3+1]&&day.data[q+1]-day.data[q]>5)grid[j*crownW+i]=1
 }
 // Tidy single specks into the tree or lawn round them.
 for(let pass=0;pass<2;pass++){const was=grid.slice();for(let j=1;j<crownRows-1;j++)for(let i=1;i<crownW-1;i++){
  const n=j*crownW+i,votes=new Map();for(const d of [0,-1,1,-crownW,crownW,-crownW-1,-crownW+1,crownW-1,crownW+1])votes.set(was[n+d],(votes.get(was[n+d])||0)+(d?1:1.5))
  let best=0;for(const [k,v] of votes)if(v>best){best=v;grid[n]=k}
 }}
 // Only trees that show, numbered as they come.
 const names=new Map(),runs=[];let last=-1,count=0
 for(let n=0;n<grid.length;n++){
  let v=grid[n];if(v>1){if(!names.has(v))names.set(v,names.size+2);v=names.get(v);const t=seeds[grid[n]-2];t[2]+=n%crownW;t[3]+=Math.floor(n/crownW);t[4]++}
  if(v===last)count++;else{if(count)runs.push(count,last);last=v;count=1}
 }
 runs.push(count,last)
 return {w:crownW,h:crownRows,...(top?{top:from}:{}),runs,at:[...names.keys()].map(v=>{const s=seeds[v-2];return [Math.round(s[2]/s[4]),Math.round(s[3]/s[4])]})}
}
function marks(out,pos,ids){
 let seed=7
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const id=n=>ids.data[n*ids.info.channels],leaf=n=>out[n*3+1]>200&&!out[n*3]
 const at=n=>[0,1,2].map(a=>Math.round(pos[n*3+a]*20))
 const trees=[],roofs=[]
 // One light per small cell. Deep woods stay sparse, trees in town are full.
 for(let j=8;j<H-8;j+=8)for(let i=8;i<W-8;i+=8){
  const n=(j+Math.floor(random()*8)-4)*W+i+Math.floor(random()*8)-4
  if(!leaf(n))continue
  let near=0
  for(let a=0;a<8;a++){const x=i+Math.round(48*Math.cos(a*.785)),y=j+Math.round(34*Math.sin(a*.785));if(x>0&&y>0&&x<W&&y<H&&leaf(y*W+x))near++}
  if(random()<(near>4?.2:near>2?.45:.95))trees.push([...at(n),near>4?1:0])
 }
 const used=new Uint8Array(W*H)
 const depth=n=>-.126*pos[n*3]-.528*pos[n*3+1]-.84*pos[n*3+2]
 for(let j=6;j<H-6;j++)for(let i=6;i<W-6;i++){
  const n=j*W+i,k=id(n)
  if(!k||k>95||pos[n*3+1]<0||k>=36&&k<=48||used[n]||out[n*3]&&!out[n*3+1])continue
  const up=n-2*W,edge=id(up)!==k||depth(up)-depth(n)>1.6
  if(!edge||id(n+2*W)!==k)continue
  roofs.push([...at(n),k])
  for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++)used[n+y*W+x]=1
 }
 return {trees,roofs}
}
if(process.argv[1]?.endsWith('cover.mjs')){
 await cover()
 for(let i=0;i<6;i++){
  const {data,info}=await sharp('dist/small-bg'+i+'.webp').removeAlpha().raw().toBuffer({resolveWithObject:true}),m=await sharp('dist/cover.webp').raw().toBuffer()
  const s=[[0,0,0,0],[0,0,0,0]]
  for(let n=0;n<W*H;n+=7)for(const k of [0,1])if(m[n*3+k]>235){const t=s[k];for(let a=0;a<3;a++)t[a]+=data[n*info.channels+a]/255;t[3]++}
  console.log(i,s.map(t=>t.slice(0,3).map(v=>(v/t[3]).toFixed(3))))
 }
}
