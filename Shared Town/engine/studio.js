renderer.shadowMap.enabled=false
renderer.setClearColor('#cde1d6')
root.add(new T.HemisphereLight('#fff4e2','#ffdeba',2.3))
put(root,new T.DirectionalLight('#ffeada',2.64),-3,5,4)
const turntable=group(root)
let last,turn=0,model,loop
const stillPreview=matchMedia('(prefers-reduced-motion: reduce)')
function previewStep(ms){
 if(!canvas.isConnected||!canvas.getClientRects().length)return
 const t=ms*.001
 pose(model,t,'walk',0,0,0,0,t*1.58)
 renderer.render(root,camera)
 if(!stillPreview.matches)loop=requestAnimationFrame(previewStep)
}
window.previewStyle=(s,mode,rotation=turn)=>{
 cancelAnimationFrame(loop)
 turn=rotation
 const key=JSON.stringify([mode,s])
 if(key!==last){
  turntable.traverse(o=>{
   if(o.geometry&&![unitCube,unitBall,rockShape].includes(o.geometry))o.geometry.dispose()
   if(o.material&&![...cache.values()].includes(o.material))o.material.dispose()
  })
  turntable.clear();last=key;model=null
  if(mode==='house'){cottage(turntable,s);homeSign(turntable,s)}
  else{
   const h=person(turntable,s.look,undefined,s);dress(h,s)
   model=h
   pose(h,1,'idle',0,0,0,0)
  }
 }
 const house=mode==='house',height=house?(s.structure?.length||s.foundation==='dog'||['tower','castle','pagoda','lighthouse','custom'].includes(s.shape)?8:6.6):s.sculpt?.length&&!model?.travelForm?2.77:model?.travelForm==='custom'?4.4:model?.travelForm?3.78:s.mask==='devil'||s.hat==='wizard'||s.hatArt?.length?3.7:3.24
 const w=canvas.clientWidth||320,h=canvas.clientHeight||190
 renderer.setSize(Math.round(w*1.6),Math.round(h*1.6),false)
 const half=height*.5
 Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half})
 const y=house?height*.375:model?.travelForm==='custom'?1.72:model?.travelForm?1.37:height*.4
 camera.position.set(0,y+(house?4:1.4),14);camera.lookAt(0,y,0);camera.updateProjectionMatrix()
 turntable.rotation.y=turn-(model?.travelForm ? .78 : (s.sculpt?.length||s.structure?.length) ? .19 : .32)
 if(model)return previewStep(0)
 renderer.render(root,camera)
}

// The fitting room uses the same cuts and fabric accents as the live model.
window.outfitRecipes=looks.map((_,i)=>recipe(i))

// Lets the page notice dropped graphics and hand their memory back before starting again.
window.previewLost=()=>renderer.getContext().isContextLost()
window.previewStop=()=>{cancelAnimationFrame(loop);renderer.dispose();renderer.forceContextLoss()}
