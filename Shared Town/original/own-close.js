// Crisp close-ups. The ground is a painted picture, and up close it used to turn to mush.
// The same painting, made much finer, is kept as small tiles in close/. Only the tiles in view are fetched, into one fixed sheet of tiles that
// follows the camera, so the cost stays the same however long someone walks about.
// Two finenesses: 'b' for a middling view, 'a' for right up close.
// Three.js names each new texture with random numbers. Lending it its own keeps the town's luck as it was.
function ownLuck(f){const luck=Math.random;Math.random=()=>.5;try{return f()}finally{Math.random=luck}}
const closeSlots=ownLuck(()=>new T.DataTexture(new Uint8Array(4),1,1))
const closeUniforms={closeInk:{value:null},closeDepth:{value:null},closeCover:{value:null},closeSlots:{value:closeSlots},closeGrid:{value:new T.Vector4(1,1,1,0)},closeFoot:{value:99}}
const closeUp=(()=>{
 const T0=512,A=128,full={a:[36,14],b:[18,7]},scale={a:4080,b:2040} // dots across one valley width
 let set=null,next=null
 const gl=()=>renderer.getContext()
 function sheet(w,h,near,kind=T.RGBAFormat){
  const t=new T.DataTexture(null,w,h,kind);t.minFilter=t.magFilter=near?T.NearestFilter:T.LinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=false;t.source.dataReady=false;t.needsUpdate=true;renderer.initTexture(t);return t
 }
 function paste(t,x,y,image){
  const g=gl();renderer.state.activeTexture(g.TEXTURE0);renderer.state.bindTexture(g.TEXTURE_2D,renderer.properties.get(t).__webglTexture)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.pixelStorei(g.UNPACK_ALIGNMENT,4)
  g.texSubImage2D(g.TEXTURE_2D,0,x,y,t.format===T.RGFormat?g.RG:g.RGBA,g.UNSIGNED_BYTE,image);renderer.state.unbindTexture()
 }
 let tiles;const picture=async(name,signal)=>{tiles??=fetch('/close/b/0/0-0.webp').then(r=>r.ok,()=>false);if(!await tiles)throw Error('No tiles');const r=await fetch('/close/'+name+'.webp',{signal});if(!r.ok)throw Error('No tile '+name);return createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})}
 function make(level,cols,rows){
  const slots=new T.DataTexture(new Uint8Array(cols*rows*4),cols,rows,T.RGBAFormat);slots.minFilter=slots.magFilter=T.NearestFilter;slots.needsUpdate=true
  return {level,cols,rows,slots,ink:sheet(cols*T0,rows*T0),depth:sheet(cols*A*2,rows*A*2,true,T.RGFormat),cover:sheet(cols*A*2,rows*A*2),held:Array.from({length:cols*rows},()=>null)}
 }
 function drop(s){if(!s)return;for(const h of s.held)h?.stop.abort();for(const k of ['slots','ink','depth','cover'])s[k].dispose()
  // A sheet still named on the ground's material would quietly be made again.
  if(closeUniforms.closeInk.value===s.ink)Object.assign(closeUniforms.closeInk,{value:null}),closeUniforms.closeDepth.value=closeUniforms.closeCover.value=null,closeUniforms.closeSlots.value=closeSlots}
 // What the light is now: two pictures and how far between them.
 const light=()=>{const u=Math.round(uniforms.coef.value*16)/16,[v,w]=closeUp.light;return u<=0||v===w?v+'':u>=1?w+'':v+'-'+w+'-'+u}
 let blend=null
 function mixed(a,b,u){
  if(!b)return a
  blend??=Object.assign(document.createElement('canvas'),{width:T0,height:T0});const c=blend.getContext('2d')
  c.globalAlpha=1;c.drawImage(a,0,0);c.globalAlpha=u;c.drawImage(b,0,0);return blend
 }
 let ready=[]
 function want(s,x,y,look){
  const i=(y%s.rows)*s.cols+x%s.cols,h=s.held[i],same=h&&h.x===x&&h.y===y
  if(same&&(h.look===look||h.coming===look||h.failed>real))return
  // A new hour keeps the old light until the new one is here. A new place starts from the plain picture.
  h?.stop.abort();const stop=new AbortController(),n=s.held[i]=same?{...h,stop,coming:look}:{x,y,stop,coming:look,look:null,born:0,lit:0}
  const [v,w,u]=look.split('-'),at='/'+x+'-'+y,l=s.level
  Promise.all([picture(l+'/'+v+at,stop.signal),w&&picture(l+'/'+w+at,stop.signal),n.solid?null:picture(l+'/d'+at,stop.signal),n.solid?null:picture(l+'/c'+at,stop.signal)])
   .then(got=>{if(s.held[i]===n)ready.push([s,i,n,got,u])}).catch(e=>{if(e.name!=='AbortError'){n.coming=null;n.failed=real+20}})
 }
 // One tile a frame goes to the graphics card, so nothing stutters.
 function land(){
  const job=ready.shift();if(!job)return
  const [s,i,n,[a,b,d,c],u]=job;if(s.held[i]===n){
   const X=n.x%s.cols,Y=n.y%s.rows
   paste(s.ink,X*T0,Y*T0,mixed(a,b,+u));if(d){paste(s.depth,X*A*2,Y*A*2,d);paste(s.cover,X*A*2,Y*A*2,c);n.solid=true}
   n.look=n.coming;n.failed=0;if(!n.born)n.born=real
  }
  for(const p of [a,b,d,c])p?.close()
 }
 // Once the land has grown, its own pictures take over from the south woods down.
 const foot=()=>typeof land==='object'&&land.stage?10.4*T0/4080:99
 // If anything goes wrong, the town goes on with its ordinary picture.
 let broken=false
 function step(){
  if(broken)return
  try{follow()}catch(e){broken=true;console.warn('Close-ups off',e);try{drop(set);drop(next)}catch{}set=next=null;ready=[];closeUniforms.closeGrid.value.w=0}
 }
 function follow(){
  const out=canvas.width/broad*view.z,plate=sharpPlates?1560:600,start=smallScreen?1400:plate*1.25
  // Nothing to sharpen from far off, or indoors.
  const need=room||out<start?null:set?.level==='a'&&out>2900||out>3150?'a':'b'
  if(!closeUp.light||!need&&!set){closeUniforms.closeGrid.value.w=0;return}
  if(need){
   const tile=scale[need]/T0,W=broad/view.z,H=heightScale/view.z*2/3
   const cols=Math.min(full[need][0],Math.ceil(W*tile+.02)+1),rows=Math.min(full[need][1],Math.ceil(H*tile+.02)+1)
   let s=set?.level===need?set:next?.level===need?next:null
   // Rather too large a sheet than a new one at every pinch.
   if(!s||s.cols<cols||s.rows<rows){
    const z=need==='a'?2900:start,most=smallScreen?40:77
    let c=Math.min(full[need][0],Math.max(cols,Math.ceil(canvas.width/z*tile)+1)),r=Math.min(full[need][1],Math.max(rows,Math.ceil(canvas.height/z*tile)+1))
    if(c*r>most){c=cols;r=rows}
    drop(next);next=null
    if(c*r<=most)s=next=ownLuck(()=>make(need,c,r))
    else s=null
   }
   if(s){
    const look=light(),l=(view.x-W/2+1.75)*tile,t=(view.y*2/3-H/2+1/6)*tile,x0=Math.floor(l),y0=Math.floor(t),x1=Math.floor(l+W*tile),y1=Math.floor(t+H*tile)
    let all=true;const list=[]
    for(let y=Math.max(0,y0);y<=y1&&y<full[need][1]&&y<foot()*tile;y++)for(let x=Math.max(0,x0);x<=x1&&x<full[need][0];x++)list.push([Math.hypot(x+.5-l-W*tile/2,y+.5-t-H*tile/2),x,y])
    // Middle of the view first.
    for(const [,x,y] of list.sort((a,b)=>a[0]-b[0])){want(s,x,y,look);const h=s.held[(y%s.rows)*s.cols+x%s.cols];if(!h.failed&&!(h.born&&real-h.born>.3))all=false}
    if(s===next&&(all||!set)){drop(set);set=next;next=null}
   }
  }else if(next){drop(next);next=null}
  land()
  if(!set){closeUniforms.closeGrid.value.w=0;return}
  // Tiles fade in where they land, and the whole sheet fades with distance.
  const d=set.slots.image.data;let changed=false
  set.held.forEach((h,i)=>{const v=h?.born?Math.round(255*clamp((real-h.born)/.3)):0;const n=i*4;if(d[n]!==v||h&&(d[n+1]!==h.x||d[n+2]!==h.y)){d[n]=v;d[n+1]=h?.x||0;d[n+2]=h?.y||0;changed=true}})
  if(changed)set.slots.needsUpdate=true
  const w=need?clamp((out/start-1)/.25):0
  closeUniforms.closeGrid.value.set(set.cols,set.rows,scale[set.level]/T0,w)
  closeUniforms.closeFoot.value=foot()*scale[set.level]/T0;closeUniforms.closeInk.value=set.ink;closeUniforms.closeDepth.value=set.depth;closeUniforms.closeCover.value=set.cover;closeUniforms.closeSlots.value=set.slots
  if(!need&&!next&&real-(set.idle??=real)>20){drop(set);set=null;closeUniforms.closeGrid.value.w=0}else if(need)set.idle=undefined
 }
 // A phone may take the graphics card away in the background. Start the sheets afresh after that.
 canvas.addEventListener('webglcontextlost',()=>{for(const s of [set,next])for(const h of s?.held||[])h?.stop.abort();set=next=null;ready=[];closeUniforms.closeGrid.value.w=0})
 return {step,light:null,look:()=>({level:set?.level,cols:set?.cols,rows:set?.rows,shown:set?.held.filter(h=>h?.look).length,w:closeUniforms.closeGrid.value.w,next:next?.level})}
})()
// The valley's shader reads the sheet through these.
const closeShader=` uniform sampler2D closeInk,closeDepth,closeCover,closeSlots;uniform vec4 closeGrid;uniform float closeFoot;
  vec2 closeSpot(vec2 uv,out float shown){
   shown=0.;if(closeGrid.w<=0.)return vec2(0.);
   vec2 at=(vec2(uv.x+1.75,uv.y*2./3.+1./6.))*closeGrid.z,tile=floor(at),slot=mod(tile,closeGrid.xy);
   vec4 held=texture2D(closeSlots,(slot+.5)/closeGrid.xy);
   if(at.x<0.||at.y<0.||at.y>closeFoot||abs(held.g*255.-tile.x)>.5||abs(held.b*255.-tile.y)>.5)return vec2(0.);
   shown=held.r*closeGrid.w;return slot*512.+clamp((at-tile)*512.,.5,511.5);
  }
  float closeAway(vec2 spot){
   vec2 size=closeGrid.xy*256.,p=spot*.5-.5,base=floor(p),part=p-base,lo=floor(spot/512.)*256.,hi=lo+255.;
   vec2 q0=(clamp(base,lo,hi)+.5)/size,q1=(clamp(base+1.,lo,hi)+.5)/size;
   vec2 d0=texture2D(closeDepth,q0).rg,d1=texture2D(closeDepth,vec2(q1.x,q0.y)).rg,d2=texture2D(closeDepth,vec2(q0.x,q1.y)).rg,d3=texture2D(closeDepth,q1).rg;
   vec4 far4=vec4(d0.x+d0.y/255.,d1.x+d1.y/255.,d2.x+d2.y/255.,d3.x+d3.y/255.);
   vec4 share=vec4((1.-part.x)*(1.-part.y),part.x*(1.-part.y),(1.-part.x)*part.y,part.x*part.y);
   float least=min(min(far4.x,far4.y),min(far4.z,far4.w)),most=max(max(far4.x,far4.y),max(far4.z,far4.w)),away=dot(far4,share);
   if(most-least>.003){vec4 front=share*step(far4,vec4(.5*(least+most)));float f=dot(front,vec4(1.));return f>.5?dot(front,far4)/f:dot(share-front,far4)/max(1.-f,.0001)+.15/164.;}
   return away+.15/164.;
  }
`
