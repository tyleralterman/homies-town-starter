// The board is fixed under the feet. Only the turntable and drum turn.
function artBoard(k,root,pulses,blades){
 if(k==='leaf'){
  const blade=group(root)
  for(const s of [-1,1]){
   const pts=[],tri=[]
   for(let j=0;j<=18;j++){
    const u=j/18,z=u*1.77-.885,w=.495*Math.pow(sin(u*PI),.76)*(1.18-.43*u)
    const y=.23*z*z+.092*z
    pts.push(0,y,z,s*w,y+.28*w,z-.038*w)
    if(j){const a=2*j;tri.push(a-2,a-1,a,a-1,a+1,a)}
    if(j>2&&j<16&&j%3===0)line(blade,'#9fd043',[0,y+.01,z],[s*w*.81,y+.24*w+.046,z+.108],.012,.004)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(tri);g.computeVertexNormals()
   geo(blade,g,new T.MeshStandardMaterial({color:s===1?'#3bb63a':'#079665',side:T.DoubleSide}),0,0,0)
  }
  path(blade,'#a2c948',[[0,.2,-1.07],[0,.09,-.81],[0,0,-.34],[0,0,0],[0,.086,.44],[0,.25,.88]],.021)
  for(const [x,y,z] of [[-.22,.12,.29],[.18,.099,-.4],[.13,.133,.38]])ball(blade,'#aeffff',x,y,z,.042)
 }else if(k==='record'){
  const disc=group(root)
  blades.push(disc)
  tube(disc,'#141025',0,-.043,0,.79,.085)
  for(let i=0;i<6;i++)ring(disc,'#484166',0,.001,0,.304+.084*i,.006,true)
  tube(disc,'#ff5478',0,0,0,.241,.02)
  tube(disc,'#fff6c0',0,.014,0,.056,.018)
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)box(disc,i?'#635c81':'#b0a6d7',s*.52,.009,.043*i,.43,.012,.018).rotation.y=-i*.071*s
   ball(disc,'#ffd464',s*.152,.015,0,.05,.012,.05)
  }
 }else if(k==='roller'){
  const drum=group(root,0,-.207,0)
  blades.push(drum)
  tube(drum,'#f2477e',0,0,0,.207,1.03).rotation.z=PI/2
  for(let i=0;i<8;i++){
   const u=PI*i/4
   box(drum,i%2?'#fb7056':'#ffb13a',0,.202*cos(u),.202*sin(u),1.027,.018,.055).rotation.x=u
  }
  for(const s of [-1,1])tube(drum,milk,s*.52,0,0,.179,.016).rotation.z=PI/2
  path(root,'#597e88',[[.48,-.206,0],[.578,-.206,0],[.572,-.09,.37],[.199,.015,.38],[.199,.78,.36]],.026)
  tube(root,'#086367',.199,.955,.36,.054,.49)
  for(let j=0;j<12;j++){
   const m=new T.MeshBasicMaterial({color:'#ff4079',transparent:true,opacity:.64,depthWrite:false})
   pulses.push(box(root,m,0,-.411,-.104*j-.053,.99,.01,.117))
  }
 }
}
function artPose(k,r,obj,upper,head,t,beat,sway){
 if(k==='leaf'){r.root.position.y=-.066;r.root.rotation.z=.092*sway;r.root.rotation.x=-.105+.075*beat;upper.rotation.y=.61;head.rotation.y=-.52}
 if(k==='record'){r.blades[0].rotation.y=5.7*t;upper.rotation.y=.29*beat}
 if(k==='roller'){
  r.blades[0].rotation.x=t*11
  r.pulses.forEach((stripe,i)=>{
   const f=i/12
   stripe.material.color.setHSL((t*.31-f*.19)%1,.8,.57)
   stripe.material.opacity=.81*(1-f)**.7
   stripe.scale.x=.99-.14*f+.04*sin(t*5-f*4)
  })
 }
 if(k==='moonwalk'){
  obj.rotation.y+=PI
  upper.rotation.set(-.116,.16*beat,.087*beat)
  head.rotation.set(.18,-.38+.076*sway,-.099*beat)
 }
}
