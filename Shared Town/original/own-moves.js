// Small animations and objects made for particular interests: a guitar to strum, an
// easel to paint at, a typewriter, juggling balls and so on. They are extra entries
// for the original's own "personal scene" system (partsList, makeStudio, studioBeat),
// so they play in the same slots, with the same captions and fade, as the existing ones.
// original/import.cjs pastes this file in just before partsList. Nothing here knows
// about any person: behaviors.mjs decides who gets which, from their own profile.
// Each row: mode, default caption, object.
const ownParts={
 guitar:['Playing guitar','guitar'],bass:['Playing bass','guitar'],violin:['Playing violin','violin'],cello:['Playing cello','cello'],
 mic:['At the microphone','mic'],typing:['Typing','typewriter'],easel:['Painting','easel'],juggle:['Juggling','balls'],
 fence:['Fencing','sword'],pieces:['Playing a board game','gameboard'],wheel:['Throwing a pot','wheel'],hat:['Conjuring','hat'],
 drum:['Drumming','drum'],clapper:['Calling action','clapper']
}
// Build the object. k has the group g (sits in front of the chest), the list of
// moving parts, the original's helpers and its six colours.
const ownMake={
 guitar({g,parts,mode,ink,wood,golden,cream,red}){
  const bass=mode==='bass',body=bass?red:wood,len=bass?.56:.44
  ball(g,body,0,0,0,.17,.2,.055);ball(g,body,0,.2,0,.13,.14,.055)
  const hole=tube(g,ink,0,.07,.05,.05,.012);hole.rotation.x=PI/2
  box(g,'#5b3a24',0,.3+len/2,.01,.05,len,.03);box(g,ink,0,.34+len,.01,.075,.1,.03)
  box(g,cream,0,.1+len/2,.045,.028,.36+len,.004);box(g,golden,0,-.09,.05,.1,.02,.012)
  g.rotation.z=1.02
 },
 violin({g,parts,ink,wood,golden,cream}){
  ball(g,wood,0,0,0,.1,.04,.12);ball(g,wood,0,0,.15,.085,.04,.1)
  box(g,ink,0,.022,.3,.024,.018,.3);box(g,golden,0,.03,.46,.04,.04,.05)
  const bow=group(g);line(bow,cream,[-.3,0,0],[.3,0,0],.008);line(bow,wood,[-.3,.015,0],[.3,.015,0],.006);parts.push(bow)
 },
 cello({g,parts,ink,wood,golden,cream}){
  ball(g,wood,0,-.28,0,.2,.26,.08);ball(g,wood,0,.02,0,.15,.17,.08)
  box(g,ink,0,.42,.03,.04,.56,.035);box(g,golden,0,.72,.03,.06,.09,.05)
  line(g,ink,[0,-.52,0],[0,-.84,0],.012);box(g,cream,0,.06,.085,.03,.8,.004)
  const bow=group(g);line(bow,cream,[-.34,0,0],[.34,0,0],.009);line(bow,wood,[-.34,.018,0],[.34,.018,0],.007);parts.push(bow)
 },
 mic({g,ink,golden,red}){
  line(g,ink,[0,-1.12,0],[0,.36,0],.016);tube(g,ink,0,-1.11,0,.17,.03)
  ball(g,'#3c4852',0,.43,-.01,.06,.075,.06);ring(g,golden,0,.385,-.01,.05,.012,true);box(g,red,0,.3,0,.03,.05,.03)
 },
 typewriter({g,parts,plate,cube,dot,ink,golden,cream,red}){
  plate();box(g,'#2f6f73',0,.085,.02,.44,.11,.3,.03);cube(0,.15,-.09,.36,.08,.1,ink)
  for(let r=0;r<3;r++)for(let j=-3;j<=3;j++)parts.push(dot(j*.052+(r%2)*.02,.15-r*.012,.06+r*.045,.019,r===1?golden:cream))
  parts.push(cube(0,.215,-.1,.5,.035,.05,ink));parts.push(cube(0,.33,-.12,.27,.24,.008,cream));parts.push(cube(.27,.23,-.1,.03,.07,.03,red))
 },
 easel({g,parts,ink,wood,golden,cream,green,red}){
  const face=group(g,0,.2,0);face.rotation.x=.12
  box(face,cream,0,0,0,.52,.62,.03);box(face,wood,0,-.33,-.03,.58,.035,.08)
  for(const s of [-1,1])line(g,wood,[s*.2,.5,.05],[s*.3,-1.15,.02],.017)
  line(g,wood,[0,.5,.05],[0,-1.15,.36],.017)
  const tints=[red,golden,'#4989bf',green,'#eb74aa','#ff8e81']
  tints.forEach((c,j)=>parts.push(ball(face,c,(j%3-1)*.14,.14-Math.floor(j/3)*.24,-.02,.07,.07,.012)))
  const brush=group(g);line(brush,wood,[0,0,0],[.02,-.04,-.2],.011);ball(brush,red,0,0,0,.022);parts.push(brush)
  const pal=group(g);ball(pal,wood,0,0,0,.13,.015,.1);tints.slice(0,4).forEach((c,j)=>ball(pal,c,-.06+j*.04,.015,.03*(j%2),.022,.012,.022));parts.push(pal)
 },
 balls({g,parts,golden,red}){for(const c of [red,golden,'#4989bf'])parts.push(ball(g,c,0,0,0,.05))},
 sword({g,golden,ink}){
  line(g,'#9fb0bf',[0,0,0],[-.62,.2,.3],.014,.007);ball(g,golden,-.01,.02,.04,.07,.07,.03);line(g,ink,[.03,-.05,-.09],[0,0,0],.018)
 },
 gameboard({g,parts,plate,cube,golden,cream,green,red}){
  plate();cube(0,.04,0,.56,.02,.36,'#2f7a5a')
  for(let j=0;j<8;j++)cube(-.21+(j%4)*.14,.052,j<4?-.1:.1,.1,.006,.1,j%2?cream:golden)
  for(const c of [red,'#4989bf',golden,cream]){const m=group(g);tube(m,c,0,.035,0,.03,.07,.018);ball(m,c,0,.085,0,.026);parts.push(m)}
  const die=group(g,.2,.075,0);box(die,cream,0,0,0,.05,.05,.05);parts.push(die)
 },
 wheel({g,parts,ink,wood,golden}){
  tube(g,wood,0,-.5,0,.14,.95,.11);tube(g,ink,0,0,0,.22,.05);tube(g,golden,0,.028,0,.2,.008)
  const pot=group(g,0,.04,0),clay='#b8643c'
  tube(pot,clay,0,.07,0,.09,.14,.075);tube(pot,clay,0,.17,0,.075,.07,.095);tube(pot,'#8f4a2a',0,.205,0,.085,.012,.085);parts.push(pot)
 },
 hat({g,parts,ink,cream,red,golden}){
  tube(g,ink,0,0,0,.1,.18,.13);tube(g,ink,0,.09,0,.2,.016);tube(g,red,0,.06,0,.127,.03,.132)
  const rabbit=group(g);ball(rabbit,cream,0,0,0,.075,.07,.07)
  for(const s of [-1,1]){ball(rabbit,cream,s*.035,.11,0,.022,.075,.022).rotation.z=-s*.2;ball(rabbit,ink,s*.028,.012,.06,.011)}
  ball(rabbit,'#eb74aa',0,-.012,.07,.012);parts.push(rabbit)
  const wand=group(g);line(wand,ink,[0,0,0],[0,.3,0],.012);line(wand,cream,[0,.26,0],[0,.31,0],.0125);parts.push(wand)
  for(let j=0;j<5;j++)parts.push(ball(g,hot(golden,1.4),0,0,0,.016))
 },
 drum({g,wood,cream,ink,golden}){
  tube(g,wood,0,0,0,.09,.34,.17);tube(g,wood,0,-.26,0,.14,.2,.09);tube(g,cream,0,.175,0,.172,.018)
  ring(g,ink,0,.16,0,.172,.012,true);ring(g,golden,0,-.16,0,.095,.012,true)
  for(let j=0;j<8;j++)line(g,ink,[.17*cos(j*PI/4),.16,.17*sin(j*PI/4)],[.095*cos(j*PI/4+.4),-.16,.095*sin(j*PI/4+.4)],.005)
 },
 clapper({g,parts,ink,cream}){
  box(g,ink,0,0,0,.42,.26,.03);for(let j=0;j<3;j++)box(g,cream,0,.06-j*.07,.017,.36,.012,.004)
  const arm=group(g,-.21,.15,0),stick=group(arm,.21,.02,0);box(stick,ink,0,0,0,.42,.05,.032)
  for(let j=0;j<4;j++)box(stick,cream,-.15+j*.1,0,.018,.05,.05,.004).rotation.z=.5
  parts.push(arm)
 }
}
// Move it. k has the body h, the object g and its parts p, the clock t, this
// person's place in a group i, the original's three rhythms v, beat and w, and
// the two helpers that put hands somewhere: arm(0 left or 1 right,x,y,z) and both(x,y,z).
const ownBeat={
 guitar({h,g,t,v,beat,mode,arm}){
  const rate=mode==='bass'?5:9,s=sin(t*rate)
  g.position.set(.03,.3,.4);g.rotation.y=-.12
  arm(1,.1+.03*s,.31+.05*s,.47);arm(0,mode==='bass'?-.4:-.33,mode==='bass'?.56:.5+.02*sin(t*1.3),.42)
  h.head.rotation.set(.16+.06*beat,-.14,0);h.upper.rotation.z=.05*v
 },
 violin({h,g,p,t,v,arm}){
  const s=sin(t*3.1)
  g.position.set(-.13,.6,.27);g.rotation.set(-.12,-.55,.1)
  p[0].position.set(.06+.15*s,.05,.13);p[0].rotation.y=.5
  arm(0,-.35,.6,.5);arm(1,.16+.16*s,.66,.36)
  h.head.rotation.set(.1,-.2,.2);h.upper.rotation.z=.04*v
 },
 cello({h,g,p,t,v,arm}){
  const s=sin(t*2.6)
  g.position.set(.02,0,.4);g.rotation.x=-.1
  p[0].position.set(.1*s,-.1,.11)
  arm(0,-.05,.52+.04*sin(t*.9),.44);arm(1,.3+.1*s,-.08,.5)
  h.head.rotation.set(.2,.12,-.08);h.upper.rotation.set(.1,0,.04*v)
 },
 mic({h,g,v,beat,w,arm}){
  g.position.set(.02,.29,.43)
  arm(1,.05,.63,.41);arm(0,-.36,.4+.16*v,.3+.1*w)
  h.head.rotation.set(.03+.05*beat,.1*v,0);h.upper.rotation.set(.07,.1*v,0)
 },
 typewriter({h,g,p,t,arm}){
  g.position.set(0,.27,.45)
  const line=(t*.22)%1,row=Math.floor(t*.22)%4
  for(let j=0;j<21;j++)p[j].position.y=.15-Math.floor(j/7)*.012-.014*max(0,sin(t*11+j*2.4))
  p[21].position.x=p[22].position.x=.13-.26*line;p[23].position.x=p[21].position.x+.27
  p[22].position.y=.3+.03*row+.03*line
  for(let j=0;j<2;j++)arm(j,(j?1:-1)*(.1+.07*sin(t*5+j)),.44+.025*sin(t*15+j*PI),.47)
  h.head.rotation.set(.3,.08*sin(t*.7),0)
 },
 easel({h,g,p,t,arm}){
  // The easel stands to one side, turned so the picture shows to the painter and to whoever is watching.
  const turn=2.3,cx=.5,cy=.33,cz=.3,out=(x,y,z)=>[cx+x*cos(turn)+z*sin(turn),cy+y,cz-x*sin(turn)+z*cos(turn)]
  const back=(X,Y,Z)=>[(X-cx)*cos(turn)-(Z-cz)*sin(turn),Y-cy,(X-cx)*sin(turn)+(Z-cz)*cos(turn)]
  g.position.set(cx,cy,cz);g.rotation.y=turn
  const x=.17*sin(t*1.7),y=.2+.2*sin(t*2.3),step=(t*.7)%8
  for(let j=0;j<6;j++)p[j].scale.set(.1,.1,.012).multiplyScalar(.2+.8*curve(step-j))
  p[6].position.set(x,y,-.08);arm(1,...out(x,y,-.14));p[7].position.set(...back(-.24,.3,.38));p[7].rotation.y=-turn;arm(0,-.24,.28,.38)
  h.upper.rotation.y=.45;h.head.rotation.set(-.1*(y-.2)/.2,.35,0)
 },
 balls({h,g,p,t,arm}){
  g.position.set(0,0,.42)
  for(let j=0;j<3;j++){const ph=(t*.75+j/3)%1,side=ph<.5?1:-1,u=(ph*2)%1;p[j].position.set(side*(.24-.48*u),.42+.86*sin(PI*u),.06)}
  arm(0,-.24,.42+.06*sin(t*tau*1.5),.46);arm(1,.24,.42-.06*sin(t*tau*1.5),.46)
  h.head.rotation.set(-.24,.1*sin(t*tau*.75),0)
 },
 sword({h,g,t,arm}){
  const cyc=(t*.55)%1,L=curve(cyc/.18)*(1-curve((cyc-.45)/.3)),x=.16,y=.47+.05*L,z=.3+.3*L
  g.position.set(x,y,z);g.rotation.set(-.08*L,-.1,0)
  arm(1,x,y,z);arm(0,-.4,.62-.3*L,-.05)
  h.upper.rotation.set(.16*L,-.35,0);h.head.rotation.set(0,.3,0)
  h.legs[1].rotation.x=-.5*L;h.legs[0].rotation.x=.28*L
 },
 gameboard({h,g,p,t,i,arm}){
  g.position.set(0,.27,.45)
  const clock=max(0,t-i*.9)/2.2,n=Math.floor(clock)%4,u=clock%1,hop=sin(PI*curve(u*1.6))
  for(let j=0;j<4;j++){const at=(Math.floor(clock/4)+j)%4,moving=j===n,from=-.21+at*.14,to=-.21+((at+1)%4)*.14
   p[j].position.set(moving?mix(from,to,curve(u*1.6)):j<n?to:from,.05+(moving?.12*hop:0),j%2?.1:-.1)}
  p[4].rotation.set(t*5*(u<.3),t*4*(u<.3),0);p[4].position.y=.075+.1*max(0,sin(PI*u/.3))*(u<.3)
  arm(0,-.3,.3,.42);arm(1,p[n].position.x,.42+p[n].position.y,.45+p[n].position.z*.5)
  h.head.rotation.set(.34,.5*p[n].position.x,0)
 },
 wheel({h,g,p,t,w,both}){
  g.position.set(0,.14,.5);g.rotation.x=-.14
  p[0].rotation.y=t*7;p[0].scale.set(1-.16*w,1+.4*w,1-.16*w)
  both(.1-.012*w,.25+.07*w,.5);h.upper.rotation.x=.14;h.head.rotation.x=.36
 },
 hat({h,g,p,t,beat,arm}){
  const up=curve(sin(t*1.25)*1.6-.3)
  g.position.set(-.14,.3,.42)
  p[0].position.y=-.02+.25*up;p[0].rotation.y=.4*sin(t*2.5)*up
  p[1].position.set(.3,.1+.06*beat,0);p[1].rotation.z=.7+.25*beat
  for(let j=0;j<5;j++){const a=t*3+j*1.26;p[2+j].position.set(.16*cos(a),.22+.1*sin(a*1.3)+.1*up,.16*sin(a));p[2+j].visible=up>.25}
  arm(0,-.14,.3,.42);arm(1,.2,.44+.06*beat,.42)
  h.head.rotation.set(.2-.1*up,-.1,0)
 },
 drum({h,g,t,arm}){
  g.position.set(0,.05,.43);g.rotation.x=.12
  for(let j=0;j<2;j++)arm(j,(j?1:-1)*.09,.27+.09*max(0,sin(t*8+j*PI)),.44)
  h.upper.rotation.z=.05*sin(t*4);h.head.rotation.set(.2,0,.07*sin(t*4))
 },
 clapper({h,g,p,t,both}){
  const open=curve(sin(t*1.5)*1.4+.2)
  g.position.set(0,.5,.46);p[0].rotation.z=.6*open
  both(.2,.44,.44);h.head.rotation.x=.05
 }
}
