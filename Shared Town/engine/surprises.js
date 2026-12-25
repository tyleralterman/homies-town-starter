// Local to the stage. Each effect is built once per visit, then animated by its clock.
function surpriseProps(parent,kind){
 const g=group(parent,.96,0,0)
 const ink='#122739',sun='#ffc13f'
 if(kind==='ducks'){
  for(let i=0;i<5;i++){
   const duck=group(g),size=i?.57:.9
   duck.scale.setScalar(size)
   ball(duck,sun,0,.23,0,.25,.21,.34)
   ball(duck,'#ffda49',0,.48,.17,.218)
   ball(duck,'#ff691e',0,.442,.385,.134,.058,.14)
   for(const side of [-1,1]){
    ball(duck,ink,side*.144,.52,.303,.033)
    ball(duck,'#ffe977',side*.21,.26,-.06,.063,.114,.19)
   }
  }
 }else if(kind==='rain'){
  const cloud=group(g)
  for(let j=0;j<6;j++)ball(cloud,j%2?'#9cbdd5':'#c7e0ee',(j-2.5)*.218,.19*sin(j*1.9),0,.38,.31,.3)
  for(let j=0;j<33;j++)ball(g,'#52dbff',0,0,0,.026,.1,.026)
 }else{
  for(let i=0;i<62;i++)box(g,['#ff5470','#ffcb3b','#4ceada','#fdf6d3','#dd7aff'][i%5],0,0,0,.068,.19,.028)
 }
 g.visible=false
 return g
}
function surpriseMotion(g,kind,age,still){
 const u=still?.56:age
 g.visible=u>=0&&u<4.7
 if(!g.visible)return
 g.children.forEach((o,i)=>{
  if(kind==='ducks'){
   const v=(u-i*.19)*1.95
   o.visible=v>=0&&v<6.7
   const a=v-1.8
   o.position.set(1.01*cos(a),.03+.13*Math.abs(sin(6*v)),.95*sin(a))
   o.rotation.set(0,-a,.17*cos(6*v))
   if(still){o.visible=true;o.position.set(i*.48-1.68,.06,1.05);o.rotation.y=-1}
   return
  }
  if(kind==='rain'){
   if(!i){
    o.position.set(0,3.23+.05*sin(4*u),0)
    o.scale.setScalar(curve(u/.37)*curve((3.9-u)/.38));return
   }
   const t=(u-.31-i*.025)
   o.visible=t>=0&&u<3.58
   o.position.set(.75*sin(i*8.9),3-2.84*((t*1.27)%1)**1.65,.49*cos(i*1.47))
   return
  }
  const t=u-.011*(i%13),a=i*2.4
  const r=(.49+i%8*.16)*(1-Math.exp(-t*3))
  const height=1.35+(3.5+i%11*.39)*t-4.25*t*t
  o.visible=t>=0&&height>.06
  o.position.set(r*cos(a)+.12*sin(t*7+i),height,r*sin(a))
  o.rotation.set(a+8*t,i+4*t,t*9.3)
 })
}
function surprisePose(h,second,age,still){
 const u=still?.45:age
 if(u<-.5||u>4.6)return
 const pulse=(start,span)=>sin(PI*clamp((u-start)/span))
 const startle=pulse(0,.83),wind=pulse(-.46,.43)
 const laugh=curve((u-(second?.87:.22))/.5)*curve((4.6-u)/.85)
 const bounce=still?.48:.5+.5*sin(u*13.5)
 h.upper.rotation.x+=(second?-.36*startle:.25*wind)+laugh*(.18+.21*bounce)
 h.head.rotation.x-=(second?.27*startle:0)+laugh*.23
 h.upper.position.y-=laugh*bounce*.062
 h.head.rotation.z+=laugh*.12
 h.arms.forEach(({shoulder,elbow},i)=>{
  shoulder.rotation.z+=(i?1:-1)*(second?startle*1.15:.18*wind)
  shoulder.rotation.x-=(second?.6:1.12)*startle
  elbow.rotation.x-=.72*startle+1.06*laugh
 })
}
