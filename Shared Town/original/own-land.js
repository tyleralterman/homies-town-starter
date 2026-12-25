// The valley grows downstream as people move in. A ward is a strip of picture below
// the old one, with its own lanes and plots (engine/wards.js). How many wards show
// follows from the highest plot anybody lives on, so it is the same for everyone.
const oldPaths=landscape.paths.slice()
for(const w of wards)landscape.plots.push(...w.plots.map(p=>({...p,gate:[...p.gate]})))
const wardOf=plot=>plot<growth.first?0:1+wards.findIndex(w=>plot<=w.plots.at(-1).id)
const landFoot=()=>land.tall.value-.25
function setLand(stage){
 stage=max(0,min(growth.wards,stage|0))
 if(stage===land.stage)return
 land.stage=stage
 landscape.paths.splice(0,landscape.paths.length,...oldPaths,...wards.slice(0,stage).flatMap(w=>w.paths))
 // New land comes nearer than the old camera stood.
 const back=42*stage
 skyCam.translateZ(back-land.back.value);skyCam.far=260+back;land.back.value=back
 skyCam.updateProjectionMatrix();skyCam.updateMatrixWorld()
 if(ready||uniforms.first.value)lighting()
}
const plateFile=(id,small,ward)=>{const f=images[id];return (small?f.replace('/terrain/','/small-'):f).replace(/(\.\w+)$/,ward?'-'+ward+'$1':'$1')}
// One tall texture from the old picture and the wards under it. They overlap a little:
// the first ward carries its own edge of the woods.
async function joinPlate(id,small,stage){
 const parts=await Promise.all(Array.from({length:stage+1},(_,w)=>loader.loadAsync(plateFile(id,small,w))))
 const {width,height}=parts[0].image,row=height/1000,tex=new T.FramebufferTexture(width,Math.round((1000+250*stage)*row))
 tex.flipY=true
 if(id!=='depth'){tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true}
 renderer.initTexture(tex);tex.generateMipmaps=false
 const pieces=parts.map((p,w)=>({image:p.image,y:Math.round((w?w===1?785:1000+250*(w-1):0)*row)}))
 parts.forEach((p,w)=>{
  if(w===stage&&id!=='depth')tex.generateMipmaps=true
  renderer.copyTextureToTexture(p,tex,null,new T.Vector2(0,tex.image.height-pieces[w].y-p.image.height))
 })
 if(id==='depth')tex.userData.pieces=pieces
 return tex
}
// Everything but the pictures now showing goes back to the graphics card.
function dropPlates(){
 for(const [slot,job] of Object.entries(loaded))if(Number(slot.split(':land')[1]||0)!==land.stage){delete loaded[slot];job.then(t=>t.dispose(),()=>{})}
}
// Masks, tree colours and places for lights, joined the same way.
let coverJob=null,landMarks=null
function landCover(){
 const stage=land.stage
 if(coverJob?.stage!==stage)coverJob={stage,made:(async()=>{
  const old=await loader.loadAsync(coverImage)
  if(!stage)return old
  const [more,found]=await Promise.all([loader.loadAsync('/cover-land.webp'),fetch('/marks-land.json').then(r=>r.json())]);landMarks=found
  const c=document.createElement('canvas'),w=c.width=old.image.width,row=w/2700
  c.height=Math.round((1000+250*stage)*row)
  const ctx=c.getContext('2d'),k=w/more.image.width;ctx.drawImage(old.image,0,0)
  ctx.drawImage(more.image,0,2,more.image.width,more.image.height-2,0,785*row+2*k,w,(more.image.height-2)*k)
  return new T.CanvasTexture(c)
 })().catch(()=>null)}
 return coverJob.made
}
const streetAt=z=>z<101||z>119
// Homes that can't be seen aren't drawn or worked out again until they can.
const resting=[],homeSpot=V(),homeUpdate=T.Object3D.prototype.updateMatrixWorld
function restHomes(){
 resting.length=0
 const edge=1.2+view.z*.3
 for(const {h:{obj}} of villageHomes.houses){
  const p=homeSpot.copy(obj.position).project(camera);obj.resting=abs(p.x)>edge||abs(p.y)>edge
  if(!Object.hasOwn(obj,'updateMatrixWorld'))obj.updateMatrixWorld=function(force){if(!this.resting||force||this.matrixWorldNeedsUpdate)homeUpdate.call(this,force)}
  if(obj.resting&&obj.visible){obj.visible=false;resting.push(obj)}
 }
}
// Two people with the same sleeve or shoe use one copy of its shape. A big town needs far less memory.
const shapes=new Map(),shapeWords=a=>new Uint32Array(a.buffer,a.byteOffset,a.byteLength>>2)
const shapeParts=g=>[...Object.entries(g.attributes),['index',g.index]].filter(([,a])=>a)
function sharedShape(g){
 if(!g||g.userData.sways||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length)return g
 const parts=shapeParts(g);if(parts.some(([,a])=>a.isInterleavedBufferAttribute))return g
 let hash=17;for(const [,a] of parts)for(const w of shapeWords(a.array))hash=Math.imul(hash^w,16777619)
 const key=[g.type,hash,JSON.stringify([g.groups,g.drawRange.start,g.drawRange.count]),...parts.map(([n,a])=>n+a.array.length+a.array.constructor.name+a.itemSize+a.normalized)].join(),same=shapes.get(key)
 if(!same){shapes.set(key,g);return g}
 if(same===g)return g
 const theirs=shapeParts(same)
 if(parts.some(([,a],i)=>{const other=theirs[i][1].array;return a.array.some((v,n)=>v!==other[n])}))return g
 return same
}
function shareShapes(h){
 h.obj.traverse(o=>{
  if(!o.isMesh)return
  const levels=o.userData.locksLOD
  if(levels)o.userData.locksLOD=levels.map(sharedShape)
  o.geometry=sharedShape(o.geometry)
 })
 return h
}
