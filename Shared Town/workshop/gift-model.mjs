// A 3D gift is plain data: a few joints that move, and solid pieces hung on them.
// Nothing here is ever run. Every value is a listed word, a colour or a bounded number.
export const shapes=['box','ball','capsule','tube','cone','dome','ring','arc','heart','star','drop','cup','wedge','leaf']
export const finishes=['matte','gloss','metal','glass','glow','soft']
export const axes=['turn','nod','tilt','up','side','forward','size']
export const waves=['swing','bounce','snap','spin','finale']
export const effects=['none','sparkles','fireflies','snow','bubbles','notes','hearts','confetti','steam']
export const shows=['face','turn']
export const most={joints:18,moves:4,parts:72}
export const fewest=5
const num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi
const tidy=v=>Math.round(v*100)/100||0
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)
// joint: [parent (-1 is the stand), x, y, z, [[axis, wave, amount, times, phase], ...]]
function joint(j,i){
 if(!Array.isArray(j)||j.length!==5||!Number.isInteger(j[0])||j[0]<-1||j[0]>=i)return
 if(!j.slice(1,4).every(v=>num(v,-30,30))||!Array.isArray(j[4])||j[4].length>most.moves)return
 const moves=j[4].map(move)
 return moves.every(Boolean)?[j[0],...j.slice(1,4).map(tidy),moves]:undefined
}
function move(m){
 if(!Array.isArray(m)||m.length!==5||!axes.includes(m[0])||!waves.includes(m[1]))return
 const reach=m[0]==='size'?.6:['turn','nod','tilt'].includes(m[0])?720:12
 if(!num(m[2],-reach,reach)||!Number.isInteger(m[3])||!num(m[3],1,16)||!num(m[4],0,1))return
 return [m[0],m[1],tidy(m[2]),m[3],tidy(m[4])]
}
// part: [joint (-1 is the stand), shape, colour, finish, x, y, z, w, h, d, rx, ry, rz, twin]
function part(p,joints){
 if(!Array.isArray(p)||p.length!==14||!Number.isInteger(p[0])||p[0]<-1||p[0]>=joints)return
 if(!shapes.includes(p[1])||typeof p[2]!=='string'||!/^#[0-9a-f]{6}$/i.test(p[2])||!finishes.includes(p[3]))return
 if(!p.slice(4,7).every(v=>num(v,-30,30))||!p.slice(7,10).every(v=>num(v,.05,40))||!p.slice(10,13).every(v=>num(v,-360,360))||typeof p[13]!=='boolean')return
 return [p[0],p[1],p[2].toLowerCase(),p[3],...p.slice(4,13).map(tidy),p[13]]
}
// Returns a clean copy, or nothing at all.
export function giftModel(m){
 if(!plain(m)||!Array.isArray(m.joints)||!Array.isArray(m.parts)||m.joints.length>most.joints||m.parts.length<fewest||m.parts.length>most.parts)return
 if(!effects.includes(m.fx)||!shows.includes(m.show))return
 const joints=m.joints.map(joint)
 if(!joints.every(Boolean))return
 const parts=m.parts.map(p=>part(p,joints.length))
 if(!parts.every(Boolean))return
 return {joints,parts,fx:m.fx,show:m.show}
}
const words=s=>typeof s==='string'&&s.length<400?s.trim().split(/\s+/):[]
const numbers=list=>list.map(v=>/^[-+]?\d*\.?\d+$/.test(v)?Number(v):NaN)
const near=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
// Reads Claude's short lines. A broken line is left out, never guessed at.
export function readModel(raw){
 const joints=[],names=new Map([['stand',-1]])
 for(const line of (Array.isArray(raw?.joints)?raw.joints:[]).slice(0,most.joints)){
  if(typeof line!=='string')continue
  const [head,...rest]=line.split(';'),[name,parent,...at]=words(head)
  if(!name||names.has(name)||!names.has(parent))continue
  const moves=rest.map(words).map(([axis,wave,...n])=>{
   const [amount,times,phase]=numbers(n)
   return move([axis,wave,amount,Math.round(near(times,1,16)),near(phase||0,0,1)])
  }).filter(Boolean).slice(0,most.moves)
  const made=joint([names.get(parent),...numbers(at),moves],joints.length)
  if(made){names.set(name,joints.length);joints.push(made)}
 }
 const parts=[]
 for(const line of (Array.isArray(raw?.parts)?raw.parts:[]).slice(0,most.parts)){
  const w=words(line),twin=w.at(-1)==='twin'
  if(twin)w.pop()
  const [on,shape,color,finish,...n]=w,v=numbers(n)
  if(n.length<6||n.length>9)continue
  while(v.length<9)v.push(0)
  const made=names.has(on)&&part([names.get(on),shape,color,finish,...v,twin],joints.length)
  if(made)parts.push(made)
 }
 return giftModel({joints,parts,fx:effects.includes(raw?.fx)?raw.fx:'none',show:shows.includes(raw?.show)?raw.show:'face'})
}
