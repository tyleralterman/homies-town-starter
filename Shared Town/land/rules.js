// The rules that lay out new wards. They run once, in the workshop, and write
// engine/wards.js, so every screen and every restart reads the very same plots.
// The first 218 plots are the original survey and are not touched.
//
// Each ward is a main road on both banks with a bridge between, looping lanes,
// and plots placed by the original's own rules: along a lane, off the road, well
// spaced, tried in a seeded order. To add a fifth ward later, raise growth.wards
// in engine/growth.js. Never change a rule or a seed for a ward that is already
// live: people live there.
// Each ward follows its own slow bend, so none is a straight band.
const wardBend=(u,k)=>(k?1:.5)*(9.4*Math.sin(u*.027+k*1.35+.6)+3.1*Math.sin(u*.071+k*2.3))
// Is this spot open meadow in one of the wards, or woods?
function openWard(u,d){
 const e=d-growth.edge
 if(e>growth.step*growth.wards-12||Math.abs(u)>127+4*Math.sin(d*.13))return false
 const k=Math.max(0,Math.floor((e-wardBend(u,Math.max(0,Math.round(e/growth.step-.3)))+6)/growth.step)),f=e-k*growth.step-wardBend(u,k)
 return f>(k?-1:-16)+3.2*Math.sin(u*.097+k*2.1)+1.6*Math.sin(u*.23+k)&&f<32.5+2.6*Math.sin(u*.121+k*1.7)+1.7*Math.sin(u*.31+k*3)
}
function growLand(base,lineOf,riverAt){
 const wards=[]
 let above=null
 for(let k=0;k<growth.wards;k++){
  let state=9176+k*733
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296),top=growth.edge+growth.step*k,mid=top+(k?14:10),ways=[],low=[],high=[]
  const lane=(w,...keys)=>ways.push({w,path:lineOf(keys)}),spot=(u,d)=>[Math.round(u),Math.round(d)]
  const inner=[],ends=[],centre=riverAt(mid)
  // The main roads run right up to the planks of the bridge between them.
  const banks=[centre-11,centre+11].map(Math.round),planks=[.16,.84].map(t=>banks[0]+(banks[1]-banks[0])*t),level=Math.round(mid)
  for(const s of [-1,1]){
   const main=[],end=s*(113-random()*6),start=centre+s*11,count=2*Math.round(Math.abs(end-start)/21)
   for(let i=0;i<=count;i++){const u=start+(end-start)*i/count+(i&&i<count?(random()-.5)*4:0);main.push(spot(u,i?mid+wardBend(u,k)+(random()-.5)*3.4:mid))}
   lane(2.48,[planks[s<0?0:1],level],...main);inner.push(main[0]);ends.push(main.at(-1))
   // Loops either side of the main road, like the original's side streets. The
   // two sides meet it at different corners.
   for(const [up,list,reach] of [[true,high,k?10.5:13.5],[false,low,13]]){
    let last=null
    for(let i=up?0:1;i+2<=count;i+=2){
     const a=main[i],b=main[i+2],m=main[i+1],p=spot(m[0]+(random()-.5)*7,m[1]+(up?-1:1)*(reach+(random()-.5)*3.6))
     // Now and then a gap, so the lanes don't read as a grid.
     if(i>1&&i<count-3&&random()<.2){last=null;continue}
     const bow=(random()-.5)*4,side=a=>spot((a[0]*1.55+p[0]*.45)/2+bow*.5,a[1]*.42+p[1]*.58)
     const both=!last||random()<.6
     // One sweep up and round, so a loop has no corner at its far end.
     if(both)lane(1.12+random()*.33,a,side(a),p,side(b),b)
     else lane(1.12+random()*.33,a,side(a),p)
     // A lane always leads somewhere.
     if(last&&(!both||random()<.7))lane(1.1+random()*.25,last,spot((last[0]+p[0])/2,(last[1]+p[1])/2+(up?-1:1)*(.5+random()*2.5)),p)
     list.push(p);last=p
    }
   }
  }
  // Two lanes on each bank lead back through the woods to the streets above.
  const from=above||[[-84,87],[-37,90],[52,92],[79,87]],doors=[]
  for(const s of [-1,1]){
   const mine=from.filter(p=>s<0?p[0]<riverAt(p[1]):p[0]>riverAt(p[1])).sort((a,b)=>a[0]-b[0]),tops=high.filter(p=>s<0?p[0]<centre:p[0]>centre)
   const picks=above?[mine[Math.floor((mine.length-1)*.2)],mine[Math.ceil((mine.length-1)*.75)]]:mine
   const used=new Set()
   for(const p of picks){
    const q=tops.filter(e=>!used.has(e)).sort((a,b)=>Math.abs(a[0]-p[0])-Math.abs(b[0]-p[0]))[0];used.add(q);doors.push(q)
    const m=n=>spot(p[0]+(q[0]-p[0])*n+(random()-.5)*5,p[1]+(q[1]-p[1])*n)
    lane(1.62,p,m(.33),m(.68),q)
   }
  }
  above=low
  // A bridge joins the two main roads.
  const [w,e]=inner,at=t=>[w[0]+(e[0]-w[0])*t,w[1]+(e[1]-w[1])*t]
  const bridge={a:at(.16),b:at(.84),from:w,to:e}
  // Plots, by the original's rules: along a lane, off the road, well spaced.
  const every=[...base.paths,...wards.flatMap(w=>w.paths),...ways],near=(u,d)=>{let best=Infinity,w=0;for(const l of every)for(const [x,z] of l.path){const r=(u-x)**2+(d-z)**2;if(r<best){best=r;w=l.w}}return {dist:Math.sqrt(best),w}}
  const candidates=[],plots=[]
  for(const l of ways)for(let i=1;i<l.path.length-1;i++){
   const [x,z]=l.path[i],a=l.path[i-1],b=l.path[i+1],theta=Math.atan2(b[1]-a[1],b[0]-a[0])
   for(const sign of [-1,1]){
    const delta=sign*(3.45+random()*1.54+l.w*.48),u=x-delta*Math.sin(theta),d=z+delta*Math.cos(theta),f=d-top-wardBend(u,k)
    const p=random()+(d<z?.35:0)
    if(f<(k?2.5:-12)||f>28.5||Math.abs(u)>121||Math.abs(u-riverAt(d))<9.5||Math.abs(u-centre)<17&&Math.abs(d-level)<8)continue
    candidates.push({u,d,gate:[x,z],p,face:Math.max(-.66,Math.min(.66,(x-u)*.18))})
   }
  }
  for(const spacing of [4.84,4.22])for(const {u,d,gate,face} of candidates.sort((a,b)=>b.p-a.p)){
   if(plots.some(p=>Math.hypot(p.u-u,(p.d-d)*.74)<spacing+.35))continue
   const n=near(u,d);if(n.dist<(spacing<4.84?1.8:2.38)+n.w/2)continue
   plots.push({u,d,gate,face,zone:u<riverAt(d)?4:3,ward:k+1})
  }
  // Homes nearest the bridge fill up first, so a new ward grows outward and never looks scattered.
  const far=p=>Math.hypot(p.u-centre,(p.d-mid)*.8)
  plots.sort((a,b)=>far(a)-far(b))
  wards.push({paths:ways.map(l=>({...l,ward:k+1})),plots,bridge,doors,ends})
 }
 let id=growth.first
 for(const w of wards)for(const p of w.plots)p.id=id++
 return wards
}
