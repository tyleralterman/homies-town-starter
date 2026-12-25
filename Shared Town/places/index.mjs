import {own} from './own.mjs'
// Append a venue on a free plot 30–39. These plots are never assigned to homes.
// Build in a 3.2 m square. Return a tick function for an animated prop.
export const places = [
 {id:'star-hill', plot:33, name:'Star Hill', about:'A pocket observatory with a moving orrery.', action:'Spin the planets', activity:'wave',
  build({root,box,ball,tube,group}){
   tube(root,'#184c64',0,.75,0,1.36,1.5,1.33)
   ball(root,'#1c7673',0,1.47,0,1.4,1.34,1.4)
   for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9
    ball(root,'#ffeabc',Math.sin(a)*1.32,.94,Math.cos(a)*1.32,.15,.27,.15)
   }
   tube(root,'#e5a948',0,1.5,0,1.44,.14)
   box(root,'#663344',0,.51,1.32,.76,1.04,.1)
   const orbit=group(root,0,3,0)
   ball(orbit,'#ffc247',0,0,0,.36)
   box(orbit,'#ffd68a',0,0,0,2.55,.045,.05)
   ball(orbit,'#f69085',1.25,0,0,.21)
   ball(orbit,'#6bdfe4',-1.25,0,0,.29)
   return (time,active)=>{orbit.rotation.y=time*.6+(active?active*5:0)}
  }},
 {id:'dream-meadow', plot:34, name:'Dream Meadow', about:'Every dream shared in town becomes a wish light here.', action:'Make a wish', activity:'meditate',
  build({root,ball,tube,ring,group}){
   tube(root,'#4d8d57',0,.06,0,1.55,.12,1.5)
   ring(root,'#e7c572',0,.14,0,1.43,.04,true)
   const lights=[]
   for(let i=0;i<9;i++){
    const a=i*2.4,r=.25+.13*i,h=.7+.21*((i*4)%7)
    const stem=group(root,Math.sin(a)*r,.1,Math.cos(a)*r)
    tube(stem,'#2f6f53',0,h/2,0,.028,h,.02,7)
    const bud=group(stem,0,h,0)
    for(let j=0;j<5;j++){const b=j*Math.PI*.4;ball(bud,['#ff9dc8','#caaaff','#ffd56d'][i%3],Math.sin(b)*.13,.03,Math.cos(b)*.13,.1,.07,.1)}
    ball(bud,'#fff6c9',0,.09,0,.11)
    lights.push(bud)
   }
   return (time,active)=>lights.forEach((b,i)=>{
    b.scale.setScalar(1+.12*Math.sin(time*1.7+i))
    const lift=active?Math.max(0,active-1-i*.14):0
    b.position.y=.7+.21*((i*4)%7)+(lift<3.4?Math.sin(Math.min(1,lift/3.4)*Math.PI)*1.4:0)
   })
  }},
 {id:'tabletop-terrace', plot:35, name:'Tabletop Terrace', about:'An open table for cards, dice and board games.', action:'Deal the cards', activity:'chat',
  build({root,box,ball,tube,ring,group}){
   const cream='#fff0cd',brass='#e8a044',cedar='#914638',blue='#163953',teal='#127967',coral='#de4d37'
   tube(root,'#cbb48a',0,.05,0,1.58,.1,1.55)
   tube(root,cedar,0,.15,0,.48,.16,.42,8)
   tube(root,brass,0,.49,0,.17,.62,.22,8)
   tube(root,cedar,0,.85,0,.86,.16,.86,8)
   tube(root,teal,0,.95,0,.78,.04,.78,8)
   ring(root,brass,0,.98,0,.54,.013,true)
   for(const s of [-1,1]){
    tube(root,cedar,s*1.16,.3,.2,.24,.5,.27)
    tube(root,coral,s*1.16,.58,.2,.3,.1)
    for(let i=0;i<4;i++)tube(root,i%2?cream:coral,s*.4,1+i*.045,.36,.09,.04)
    const die=group(root,s*1.02,2.45,-1.02);die.rotation.set(-.16,.25,s*.21)
    box(die,s>0?coral:cream,0,0,0,.66,.66,.66,.08)
    for(const [x,y] of [[-.17,-.17],[0,0],[.17,.17]])ball(die,s>0?cream:blue,x,y,.335,.066,.066,.02)
    tube(root,blue,s*1.02,1.1,-1.02,.05,2.1)
   }
   const cards=[-1,1].map(s=>{
    const card=group(root,s*.3,1,0)
    box(card,cream,0,0,0,.26,.024,.36);box(card,s>0?coral:blue,0,.015,0,.12,.01,.12)
    return card
   })
   return (time,active)=>cards.forEach((c,i)=>{
    const p=((active?active*1.8:time*.35)+i*.5)%2,s=i?1:-1,k=Math.min(1,p)
    c.position.set(s*(.62-.44*k),1+.32*Math.sin(Math.PI*k),.2*(1-k));c.rotation.y=s*(.5-.3*k)
   })
  }},
 {id:'climate-lab', plot:36, name:'Climate Lab', about:'A tiny wind and solar workshop with seedlings to share.', action:'Catch the wind', activity:'wave',
  build({root,box,ball,tube,group}){
   const cream='#fff0cd',brass='#e8a044',teal='#127967',coral='#de4d37'
   tube(root,'#8fae62',0,.05,0,1.58,.1,1.55)
   tube(root,teal,-.72,.2,-.5,.32,.25,.27)
   tube(root,cream,-.72,1.7,-.5,.13,3.1,.07)
   const rotor=group(root,-.72,3.25,-.2)
   for(let i=0;i<3;i++){
    const blade=group(rotor);blade.rotation.z=i*Math.PI*2/3
    box(blade,cream,0,.62,0,.16,1.05,.05);box(blade,coral,0,1.17,0,.13,.14,.05)
   }
   ball(rotor,brass,0,0,.05,.17)
   for(const x of [.42,1.1]){
    tube(root,'#163953',x,.55,-.62,.06,1)
    const panel=group(root,x,1.12,-.62);panel.rotation.x=-.85
    box(panel,cream,0,0,0,.64,1.06,.07)
    for(let i=0;i<2;i++)for(let j=0;j<3;j++)box(panel,(i+j)%2?'#245494':'#243877',i*.29-.145,(j-1)*.33,.045,.26,.3,.03)
   }
   box(root,'#914638',.4,.36,.72,1.3,.5,.52);box(root,'#412534',.4,.63,.72,1.18,.05,.42)
   for(const x of [0,.4,.8])for(const s of [-1,1])ball(root,s>0?'#91bf44':'#329662',x+s*.07,.8,.72,.08,.17,.07)
   return (time,active)=>{rotor.rotation.z=-time*1.1-(active?active*active*.9:0)}
  }},
 {id:'launch-pad', plot:37, name:'Launch Pad', about:'A small rocket with big plans.', action:'Lift off', activity:'wave',
  build({root,box,ball,tube,ring,group}){
   tube(root,'#87919c',0,.1,0,1.5,.2,1.45);ring(root,'#ffd464',0,.21,0,1.14,.05,true)
   box(root,'#c6472f',-1.02,1.5,-.3,.2,2.8,.2);box(root,'#e8a044',-.72,2.1,-.3,.55,.1,.1)
   const ship=group(root,.1,.28,0)
   tube(ship,'#fff6e2',0,1.35,0,.42,1.9,.36);tube(ship,'#de4d37',0,2.72,0,.36,.86,.02)
   tube(ship,'#163953',0,.32,0,.33,.18,.4);ball(ship,'#6bdfe4',0,1.75,.34,.17,.17,.09)
   for(let i=0;i<3;i++){const fin=group(ship);fin.rotation.y=i*Math.PI*2/3;box(fin,'#de4d37',0,.55,.5,.07,.75,.36)}
   const fire=group(ship);ball(fire,'#ffb13a',0,.05,0,.24,.5,.24);ball(fire,'#fff3b0',0,.1,0,.12,.33,.12);fire.visible=false
   return (time,active)=>{
    const t=active||0,up=Math.max(0,t-2.2)
    fire.visible=t>1.2&&t<9
    fire.scale.setScalar(1+.25*Math.sin(t*31))
    // Up, over the top, then a gentle landing on the same pad.
    const f=t<9?Math.sin(Math.min(1,up/6.8)*Math.PI):0
    ship.position.y=.28+f*f*13
    ship.position.x=.1+(t>1.2&&t<2.2?.03*Math.sin(t*60):0)
   }
  }}
]
// Landmarks that belong to this town alone.
places.push(...own)
export function validatePlaces(items){
 const ids=new Set(), plots=new Set()
 for(const item of items){
  if(!/^[a-z][a-z0-9-]+$/.test(item.id)||ids.has(item.id)||plots.has(item.plot)||!Number.isInteger(item.plot)||item.plot<30||item.plot>39||!item.name||!item.action||typeof item.build!=='function')throw Error('Invalid venue or plot collision')
  ids.add(item.id);plots.add(item.plot)
 }
}
export const publicPlaces=places.map(({build,...metadata})=>metadata)
export const homePlot=n=>n<30?n:n+46
export const homePlots=Array.from({length:172},(_,i)=>homePlot(i))
// The wards downstream, where the land grows (engine/wards.js). Only ever added to at the end.
export const farPlots=Array.from({length:308},(_,i)=>218+i)
export const freePlots=Array.from({length:36},(_,i)=>40+i)
// Ten open plots are kept for clubhouses (original/adapter.js draws them). Members
// build on the rest. 68 and 75 stand under trees, so no clubhouse goes there.
export const clubPlots=[64,65,66,67,69,70,71,72,73,74]
export const buildPlots=freePlots.filter(n=>!clubPlots.includes(n))
