// Step inside anyone's home. It is the same cutaway the shops use, opened on two
// floors with furniture from interiors.mjs. Added to the engine by import.cjs.
// Everything here is reusable shapes: no pictures are fetched or drawn by AI.
const homeInside=(()=>{
 const H=3.5,W=4.4,floorY=[0,H]
 const ladder=[-4.08,-1.25]
 const red='#c8434f',navy='#1f3650',leafy='#3f8f58',sky='#69a9c4',rose='#e88a9a',paper='#fff6e2',steel='#9fb0b5',coal='#23222f'
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.76})
 const people=new Map();let me=null,home=null,draft=null,editing=false,busy=false,shell,guests=[],enteredAt=0,lampSet=[]
 // Small helpers. o holds still things, which become one mesh. m holds moving ones.
 const legs=(o,c,x,z,w,d,h,r=.05)=>{for(const i of [-1,1])for(const j of [-1,1])box(o,c,x+i*(w/2-r),h/2,z+j*(d/2-r),r*2,h,r*2)}
 const desk=(o,w=2.2,d=.85,h=.98,c=maple)=>{box(o,c,0,h,0,w,.09,d);legs(o,wood,0,0,w,d,h)}
 const rows=(n,f)=>{for(let i=0;i<n;i++)f(i,i-(n-1)/2)}
 const chair=(p,x,z,turn,c=red)=>{const q=group(p,x,0,z);q.rotation.y=turn;box(q,c,0,.46,0,.46,.09,.46,.03);box(q,wood,0,.82,-.21,.44,.66,.06);legs(q,wood,0,0,.44,.44,.44,.03);return q}
 const armchair=(p,x,z,turn,c)=>{const q=group(p,x,0,z);q.rotation.y=turn;box(q,c,0,.34,0,.92,.4,.82,.1);box(q,c,0,.82,-.32,.92,.86,.24,.1);for(const s of [-1,1])box(q,c,s*.43,.56,.03,.18,.4,.8,.07);box(q,cream,0,.58,.02,.6,.12,.6,.05);for(const s of [-1,1])for(const f of [-1,1])tube(q,wood,s*.34,.07,f*.3,.04,.14)}
 const glass=(c,a=.28)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:a,depthWrite:false})
 const steam=(m,x,y,z)=>{const puffs=[0,1,2].map(()=>{const b=geo(m,unitBall,new T.MeshBasicMaterial({color:'#fff8ee',transparent:true,opacity:0,depthWrite:false}),x,y,z);return b});return t=>puffs.forEach((b,i)=>{const f=(t*.34+i/3)%1;b.position.set(x+.07*sin(t*1.3+i*2)*f,y+f*.62,z);b.scale.setScalar(.05+.1*f);b.material.opacity=.42*sin(f*PI)})}
 const picture=(p,draw,x,y,z,w,h,px=192)=>{const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*h/w);draw(c.getContext('2d'),c.width,c.height);const q=geo(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(c)}),x,y,z);return q}
 const flame=(m,x,y,z,s=1)=>{const f=[-1,0,1,-.5,.5].map((k,i)=>[tube(m,hot(i<3?'#ff6a24':'#ffcf4d',1.6),x+k*.24*s,y,z+(i<3?0:.07),(i<3?.15:.1)*s,1,.004,9),(i===1?.62:i<3?.42:.3)*s,x+k*.24*s]);return t=>f.forEach(([b,h,at],i)=>{const v=h*(1+.16*sin(t*6+i*2.1)+.08*sin(t*13+i));b.scale.set(1,v,.6);b.position.y=y+v/2;b.rotation.z=.08*sin(t*4+i*1.7)})}
 const glow=(m,c,x,y,z,s)=>{const g=put(m,new T.Sprite(new T.SpriteMaterial({map:bloomMap,color:c,blending:T.AdditiveBlending,opacity:.4,depthWrite:false})),x,y,z);g.scale.setScalar(s);return g}
 const couch=(o,w,c,n)=>{box(o,c,0,.33,.02,w,.34,.86,.09);box(o,c,0,.78,-.33,w,.82,.24,.1);for(const s of [-1,1])box(o,c,s*(w/2-.09),.55,.03,.2,.42,.84,.08);rows(n+ +(n<2),(i,k)=>box(o,cream,k*(w-.42)/max(2,n),.55,.06,(w-.46)/max(2,n),.14,.62,.05));for(const s of [-1,1])for(const f of [-1,1])tube(o,wood,s*(w/2-.14),.07,f*.3,.04,.14)}
 const star=(g,c,r)=>{const s=new T.Shape();for(let i=0;i<11;i++){const a=i*PI/5,d=i%2?r*.45:r;s[i?'lineTo':'moveTo'](d*sin(a),d*cos(a))}const q=geo(g,new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),hot(c,1.4),0,0,-.025);return q}
 const wash=(c,w,h,list,from=0)=>{const g=c.createLinearGradient(0,from,0,h);list.forEach((k,i)=>g.addColorStop(i/(list.length-1),k));c.fillStyle=g;c.fillRect(0,from,w,h-from)}
 const disc=(c,x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 const art=(o,w,h,frame,draw)=>{box(o,frame,0,1.95,.03,w,h,.08,.02);box(o,paper,0,1.95,.066,w-.12,h-.12,.02);picture(o,draw,0,1.95,.08,w-.24,h-.24,Math.round(400*Math.sqrt((w-.24)/(h-.24))))}
 // Cats, dogs and a fox are one body with different numbers.
 const beast=(m,k)=>{
  const g=group(m),f=k.fur,L=k.len/2,y=k.leg+k.fat*.8,b=group(g);ball(b,f,0,y,-.02,k.fat,k.fat*.95,L);ball(b,f,0,y+.02,L*.55,k.fat*.92,k.fat*1.02,L*.45);ball(b,f,0,y,-L*.6,k.fat*.96,k.fat,L*.42)
  if(k.bib)ball(b,k.soft,0,y,L*.8,k.fat*.72,k.fat*.86,L*.28);if(k.mark)for(const z of [-.5,-.15,.2])ball(b,k.mark,0,y+k.fat*.62,L*z,k.fat*.72,k.fat*.4,.032)
  if(k.spots)for(let i=0;i<13;i++){const a=i*2.4,z=-.85+i*.14;ball(b,k.spots,k.fat*.88*sin(a),y+k.fat*.86*abs(cos(a)),L*z,.045,.045,.05)}
  kit.fuse(b,paint)
  const h=group(g,0,y+k.fat*.95+k.head*.35,L*.95),hb=group(h),r=k.head;ball(hb,f,0,0,0,r,r*.92,r*.92)
  if(k.snout){ball(hb,k.soft,0,-r*.22,r*.8,r*.46,r*.38,k.snout);ball(hb,ink,0,-r*.08,r*.8+k.snout*.92,.03,.024,.022)}else{ball(hb,k.soft,0,-r*.3,r*.72,r*.44,r*.3,r*.32);ball(hb,'#d9808a',0,-r*.14,r*1.02,.02,.015,.012);for(const s of [-1,1])for(const d of [-.03,.02])line(hb,'#f7efe0',[s*r*.3,-r*.28,r*.9],[s*r*1.15,-r*.25+d,r*.75],.004)}
  if(k.spots)ball(hb,k.spots,r*.45,r*.2,r*.55,r*.36,r*.36,r*.3);if(k.mark)for(const s of [-1,0,1])ball(hb,k.mark,s*r*.28,r*.72,r*.42,.018,.03,.07)
  for(const s of [-1,1]){if(k.eye)ball(hb,k.eye,s*r*.4,r*.14,r*.82,.034,.036,.02);ball(hb,ink,s*r*.4,r*.14,r*(k.eye?.93:.84),k.eye?.013:.026,k.eye?.028:.03,.018)}
  if(k.collar){const c=ring(hb,k.collar,0,-r*.82,-r*.18,r*.72,.026,true);c.rotation.x+=.35;ball(hb,metal,0,-r*1.02,r*.52,.032)}
  const ears=[-1,1].map(s=>{const q=group(h,s*r*.62,r*.62,-r*.05);if(k.ear==='point'){const e=tube(q,f,0,r*.36,0,r*.36,r*.85,.006,4);e.scale.z=.5;e.rotation.z=-s*.16;const n=tube(q,'#f0b7a4',0,r*.32,r*.09,r*.2,r*.55,.004,4);n.scale.z=.35;n.rotation.z=-s*.16}else{const e=ball(q,k.earFur||f,s*r*.32,-r*.42,.02,r*.24,r*.56,r*.34);e.rotation.z=s*.22}return q});kit.fuse(hb,paint)
  const feet=[-1,1].flatMap(s=>[L*.62,-L*.68].map(z=>{const q=group(g,s*k.fat*.58,k.leg+.04,z),w=k.fat*.3;tube(q,k.sock||f,0,-k.leg*.5,0,w*.86,k.leg+.06,w);ball(q,k.sock||k.soft,0,-k.leg,.025,w*1.1,.04,w*1.35);return q}))
  const tail=group(g,0,y+k.fat*.35,-L*.95),T0=k.tail
  if(T0==='long')path(tail,f,[[0,0,0],[0,.06,-.16],[0,.22,-.24],[0,.38,-.2]],.034);else if(T0==='stub')ball(tail,k.soft,0,.04,-.04,.07,.07,.08);else if(T0==='thin')path(tail,f,[[0,0,0],[0,.1,-.18],[0,.24,-.26]],.024)
  else{const q=ball(tail,f,0,.06,-.2,.085,.09,.25);q.rotation.x=.35;ball(tail,k.soft,0,.15,-.42,.055,.055,.09)}
  let blink=1.5
  return (t,walk)=>{const s=t*(k.len>.8?8:10);feet.forEach((q,i)=>q.rotation.x=walk?.62*sin(s+(i===0||i===3?0:PI)):0);b.position.y=walk?.014*sin(s*2):.006*sin(t*2.2);h.position.y=y+k.fat*.95+k.head*.35+(walk?.012*sin(s*2+1):.008*sin(t*2.2));h.rotation.y=walk?0:.4*sin(t*.55)*(sin(t*.23)>0?1:.3);h.rotation.z=!walk&&sin(t*.4)>.88?.28:0;tail.rotation.y=(k.cat?.35:.6)*sin(t*(k.cat?1.5:walk?9:sin(t*.3)>.1?11:2));ears.forEach((q,i)=>q.rotation.x=sin(t*.9+i*2)>.97?-.3:0)}
 }
 const make={
  // Large pieces
  piano(o,m){box(o,coal,0,.72,-.3,2.1,1.42,.55,.05);box(o,coal,0,.86,.12,2.1,.12,.5,.03);box(o,paper,0,.935,.17,1.86,.03,.3);rows(18,(i,k)=>{if(![2,6,9,13,16].includes(i))box(o,ink,k*.1,.965,.1,.045,.04,.17)});box(o,paper,0,1.68,-.18,.7,.46,.03).rotation.x=-.2;box(o,red,0,.52,.85,.95,.13,.4,.05);legs(o,wood,0,.85,.95,.4,.48,.03);const notes=[0,1,2].map(i=>{const g=group(m);ball(g,hot('#ffd37a',1.2),0,0,0,.07,.055,.04);box(g,hot('#ffd37a',1.2),.06,.14,0,.02,.28,.02);return g});return t=>notes.forEach((g,i)=>{const f=(t*.22+i/3)%1;g.position.set(-.6+i*.6+.12*sin(t+i),1.75+f*.95,.1);g.scale.setScalar(sin(f*PI))})},
  decks(o,m){box(o,ink,0,.52,0,1.75,1.04,.75,.05);box(o,metal,0,1.06,0,1.82,.05,.8);const d=[-1,1].map(s=>{const g=group(m,s*.55,1.12,.02);tube(g,coal,0,0,0,.31,.04);tube(g,hot(s<0?'#ff4f87':'#4fd8ff',1.2),0,.025,0,.1,.02);box(g,paper,.2,.03,0,.09,.012,.03);return g});for(const s of [-1,1]){box(o,ink,s*1.2,.85,-.25,.5,1.7,.6,.04);ring(o,metal,s*1.2,1.25,.07,.16,.03);ring(o,metal,s*1.2,.6,.07,.2,.03)}const c=[-1,1].flatMap(s=>[1.25,.6].map(y=>ball(m,'#5b5a78',s*1.2,y,.07,.14,.14,.05)));const bars=Array.from({length:9},(_,i)=>box(m,hot(i%2?'#ff4f87':'#ffb74f',1.2),(i-4)*.16,.5,.39,.09,.2,.02));return t=>{d.forEach((g,i)=>g.rotation.y=-t*2.4*(i?1:.93));bars.forEach((b,i)=>{b.scale.y=.12+.6*abs(sin(t*4+i*1.7)*cos(t*1.7+i));b.position.y=.16+b.scale.y/2});c.forEach(b=>b.scale.setScalar(.13+.016*sin(t*8.4)))}},
  drums(o,m){const k=tube(o,red,0,.55,-.05,.52,.5);k.rotation.x=PI/2;const h=tube(o,paper,0,.55,.215,.46,.02);h.rotation.x=PI/2;for(const [x,y,z,r] of [[-.38,1.2,-.1,.24],[.38,1.2,-.1,.24],[.95,.62,.25,.34],[-.95,.72,.25,.27]]){tube(o,red,x,y,z,r,.28);tube(o,paper,x,y+.15,z,r,.02);ring(o,metal,x,y+.14,z,r,.02,true);if(y<1)tube(o,steel,x,y/2,z,.03,y)}for(const s of [-1,1])tube(o,steel,s*1.08,.85,-.35,.025,1.7);const c=[-1,1].map(s=>tube(m,metal,s*1.08,1.7,-.35,.36,.03,.05));tube(o,ink,0,.42,-.62,.24,.1);return t=>c.forEach((q,i)=>q.rotation.z=.1*sin(t*5+i)*max(0,sin(t*.7+i*2)))},
  guitars(o,m){const one=(p,c,x)=>{const g=group(p,x,0,-.45);ball(g,c,0,.72,0,.29,.3,.09);ball(g,c,0,1.08,0,.22,.23,.09);tube(g,ink,0,.82,.09,.1,.02).rotation.x=PI/2;box(g,wood,0,1.6,.03,.08,1,.05);box(g,maple,0,2.16,.02,.15,.24,.06);return g};one(o,'#d9822f',-.85);one(o,red,0);one(o,teal,.85);box(o,wood,0,.26,-.45,2.2,.09,.3);box(o,wood,0,1.86,-.6,2.2,.09,.08);box(o,ink,.75,.32,.35,.75,.62,.42,.05);box(o,'#6b5a4d',.75,.28,.57,.6,.42,.02);const l=ball(m,hot('#ff5a4f',1.6),1.03,.56,.58,.03);return t=>l.scale.setScalar(.03+.008*sin(t*3))},
  barre(o){box(o,metal,0,1.38,-.68,2.5,2.36,.06);picture(o,(c,w,h)=>{const sh=new T.Color(home.plan.wall),lit='#'+sh.clone().lerp(new T.Color('#dff3f5'),.5).getHexString();c.fillStyle=lit;c.fillRect(0,0,w,h);c.fillStyle='#d9925f';c.fillRect(0,h*.8,w,h*.2);c.fillStyle='#fff3d2';c.fillRect(0,h*.77,w,h*.03);for(const x of [.25,.75]){const g=c.createRadialGradient(w*x,h*.2,2,w*x,h*.2,h*.22);g.addColorStop(0,'#fff0b8');g.addColorStop(1,'#fff0b800');c.fillStyle=g;c.fillRect(0,0,w,h)}c.fillStyle='#ffffff66';for(const [x,k] of [[.12,.1],[.27,.03],[.7,.13]]){c.beginPath();c.moveTo(w*(x+.12),0);c.lineTo(w*(x+.12+k),0);c.lineTo(w*(x+k-.06),h);c.lineTo(w*(x-.06),h);c.fill()}},0,1.38,-.62,2.36,2.22,256);box(o,maple,0,1.08,-.2,2.5,.07,.07);for(const s of [-1,0,1]){box(o,wood,s*1.15,.54,-.2,.07,1.08,.07);box(o,wood,s*1.15,.04,-.2,.1,.08,.5)}for(const s of [-1,1]){const q=group(o,.75+s*.1,.86,-.14);ball(q,rose,0,0,0,.055,.15,.045);line(q,rose,[0,.13,0],[-s*.06,.25,0],.012)}},
  disco(o,m){for(const [r,c,h] of [[1.2,'#40285f',.14],[1.06,'#64408c',.2]])tube(o,c,0,h/2,-.05,r,h,r,40).scale.z=.62;box(o,'#40285f',0,1.45,-.7,2.3,2.4,.05);rows(8,(i,k)=>box(o,hot(i%2?'#ff5a9d':'#ffb74f',1.05),k*.27,.32+.5+.45*abs(k)/4,-.66,.05,1+.9*abs(k)/4,.02));const b=group(m,0,2.05,-.05);tube(b,metal,0,.8,0,.012,1.2);const s=geo(b,new T.IcosahedronGeometry(.33,2),new T.MeshStandardMaterial({color:'#e8eef7',roughness:.15,metalness:.55,flatShading:true}),0,0,0);const dots=Array.from({length:10},()=>geo(m,new T.CircleGeometry(.07,12),new T.MeshBasicMaterial({color:'#ffe6b8',transparent:true,opacity:.55,depthWrite:false}),0,0,-.6));return t=>{s.rotation.y=t*.7;dots.forEach((d,i)=>{const a=t*.35+i*tau/10;d.position.x=1.05*sin(a);d.position.y=1.5+.85*cos(a*1.7+i)})}},
  zen(o,m){for(const s of [-1,0,1]){const q=group(o,s*.82,0,-.55+.06*(s?0:1));box(q,paper,0,1.12,0,.76,2.1,.03);for(const x of [-.38,0,.38])box(q,wood,x,1.12,.02,.035,2.16,.04);for(const y of [.08,.75,1.45,2.16])box(q,wood,0,y,.02,.8,.035,.04)}tube(o,'#e6d9bd',.1,.06,.3,1.05,.09,1.05,36).scale.z=.45;for(const r of [.28,.4,.52])ring(o,'#c9b894',-.25,.11,.3,r,.012,true).scale.y=.5;for(const [x,z,r] of [[-.25,.3,.2],[.55,.22,.14],[.75,.42,.09]])ball(o,'#6d7276',x,.16,z,r*1.2,r,r,true);const b=group(m,.95,.1,-.1);line(b,wood,[0,0,0],[-.12,.75,0],.04,.025);line(b,wood,[-.12,.75,0],[-.5,1.2,.05],.025,.012);line(b,wood,[-.12,.75,0],[.2,1.35,0],.022,.01);for(let i=0;i<9;i++)ball(b,i%3?rose:'#ffd9dd',-.12+.62*sin(i*2.1)*.6,.95+.055*i,.06*cos(i),.055,.055,.04);return t=>b.rotation.z=.025*sin(t*.9)},
  mats(o,m){for(const [i,c] of ['#5fa8c4','#f0c05a','#5fa8c4'].entries())box(o,c,(i-1)*.83,.08,.05,.8,.16,1.25,.05);const r=tube(o,rose,-.7,.38,-.35,.22,.95);r.rotation.z=PI/2;const b=ball(m,'#e8664f',.55,.6,.15,.44);return t=>{const h=abs(sin(t*1.5))*.16;b.position.y=.58+h;b.scale.set(.44+.05*(.16-h),.44-.09*(.16-h),.44+.05*(.16-h));b.position.x=.55+.12*sin(t*.4)}},
  theatre(o,m){box(o,wood,0,.17,0,2.5,.34,1.1,.03);box(o,metal,0,.33,.54,2.5,.05,.05);for(const s of [-1,1])box(o,metal,s*1.2,1.4,.1,.13,2.2,.16);box(o,metal,0,2.5,.1,2.55,.22,.18);box(o,'#2f2350',0,1.35,-.55,2.35,2.1,.05);ball(o,hot('#ffe9a8',1.1),.5,1.85,-.51,.22,.22,.02);const f=[-1,1].map(s=>{const g=group(m,s*1.12,2.4,.1);for(let i=0;i<5;i++)tube(g,i%2?'#a32439':'#c9364a',-s*(i*.115),-1.02,.02*(i%2),.072,2.04);return g});for(let i=0;i<7;i++)ball(o,'#c9364a',(i-3)*.34,2.36,.16,.19,.17,.08);const st=ball(m,hot('#fff0b8',1.4),0,1.1,-.2,.09,.09,.04);return t=>{const k=.72+.28*sin(t*.55);f.forEach(g=>g.scale.x=1+.7*max(0,-sin(t*.55)));st.position.set(.45*sin(t*.8),1.2+.2*sin(t*1.9),-.2);st.scale.setScalar(.08*k)}},
  puppets(o,m){box(o,'#d6504f',0,.65,0,1.7,1.3,.6);rows(5,(i,k)=>box(o,cream,k*.34,.65,.31,.13,1.28,.02));for(const s of [-1,1])box(o,'#d6504f',s*.78,1.75,0,.14,.95,.6);box(o,metal,0,2.28,0,1.9,.2,.7);rows(6,(i,k)=>ball(o,i%2?cream:'#d6504f',k*.31,2.15,.36,.15,.13,.04));box(o,'#2b2447',0,1.75,-.28,1.5,.9,.03);const p=[-1,1].map(s=>{const g=group(m,s*.36,1.45,.12);tube(g,s<0?teal:'#f2a93c',0,0,0,.17,.42,.09);ball(g,s<0?'#f0c08c':'#9a6243',0,.32,0,.15);ball(g,s<0?red:navy,0,.46,-.02,.13,.09,.13);for(const e of [-1,1])ball(g,ink,e*.05,.34,.14,.018);return g});return t=>p.forEach((g,i)=>{g.position.y=1.42+.07*abs(sin(t*3+i*1.6));g.rotation.z=.16*sin(t*2.2+i*2)})},
  wardrobe(o,m){for(const s of [-1,1]){box(o,metal,s*.95-.25,1,-.3,.05,2,.05);box(o,wood,s*.95-.25,.06,-.3,.1,.08,.6)}box(o,metal,-.25,2,-.3,1.95,.05,.05);const c=[red,'#f2a93c',teal,'#7a4b9a',rose,leafy].map((k,i)=>{const g=group(m,-1+i*.3,1.98,-.3);tube(g,k,0,-.72,0,.25,.98,.1,12).scale.z=.55;ball(g,k,0,-.26,0,.14,.09,.1);return g});box(o,wood,1.02,1.15,-.35,.72,1.5,.07);box(o,'#a9cdd3',1.02,1.15,-.31,.58,1.36,.02);for(const s of [-1,1])for(let i=0;i<5;i++)ball(o,hot('#ffdf9c',1.5),1.02+s*.33,.6+i*.28,-.29,.045);ball(o,navy,1.02,.28,.1,.34,.09,.28);tube(o,navy,1.02,.4,.1,.17,.24);return t=>c.forEach((g,i)=>g.rotation.z=.03*sin(t*1.1+i))},
  books(o){box(o,wood,0,1.27,-.55,2.5,2.5,.42);for(let j=0;j<4;j++){box(o,maple,0,.12+j*.6,-.42,2.48,.06,.5);let x=-1.12,i=j*7;while(x<1.12){const w=.09+.05*abs(sin(i*7.3)),h=.3+.17*abs(sin(i*3.1));if(i%11!==5)box(o,['#c13043','#0d727e','#d19942','#355a7a','#df6841','#e3caa0','#5f7f4c'][(i*5+j)%7],x+w/2,.15+j*.6+h/2,-.36,w-.012,h,.32);else ball(o,leafy,x+.05,.27+j*.6,-.33,.09,.1,.09,true);x+=w;i++}}const q=group(o,.7,0,.05);q.rotation.x=-.17;for(const s of [-1,1])box(q,metal,s*.22,1.2,0,.05,2.4,.05);for(let i=0;i<7;i++)box(q,maple,0,.25+i*.32,0,.42,.04,.07)},
  writing(o,m){desk(o,2.1,.85);chair(o,0,.72,PI,teal);box(o,teal,0,1.12,-.05,.62,.18,.46,.05);box(o,coal,0,1.24,-.17,.66,.12,.16,.04);for(let j=0;j<3;j++)rows(8,(i,k)=>ball(o,cream,k*.065,1.23-.02*j,-.01+j*.075,.022,.014,.022));const p=box(m,paper,0,1.48,-.2,.42,.42,.02);for(const [x,h] of [[.72,.3],[-.75,.18]])box(o,paper,x,1.03+h/2,-.05,.42,h,.5);ball(o,maple,.72,1.4,-.05,.09,.1,.09);tube(o,metal,-.75,1.45,-.2,.02,.55);tube(o,leafy,-.68,1.73,-.12,.22,.16,.1);ball(o,hot('#ffd98d',1.5),-.68,1.63,-.12,.09);return t=>{const f=(t*.11)%1;p.position.y=1.32+.26*Math.floor(f*9)/9;p.position.x=.05*((t*3)%1-.5)}},
  easel(o,m){for(const s of [-1,1])box(o,wood,-.25+s*.42,1.05,-.2,.07,2.25,.07).rotation.z=s*.13;box(o,wood,-.25,.78,-.1,1.05,.07,.16);picture(o,(c,w,h)=>{c.fillStyle='#fbe9c6';c.fillRect(0,0,w,h);for(const [k,x,y,r] of [['#ef7d4f',.68,.3,.17],['#2f7f86',.3,.78,.42],['#1f5566',.82,.92,.4],['#e8b04a',.2,.35,.07]]){c.fillStyle=k;c.beginPath();c.arc(x*w,y*h,r*w,0,7);c.fill()}},-.25,1.42,-.075,1.15,1.15);box(o,paper,-.25,1.42,-.11,1.2,1.2,.05);for(const [x,y,z,c,r] of [[.95,.6,-.45,'#2f7f86',.12],[.75,.5,-.62,'#ef7d4f',-.1]]){box(o,paper,x,y,z,.8,1.1,.05).rotation.z=r*.4;box(o,c,x,y,z+.03,.62,.9,.02).rotation.z=r*.4}tube(o,wood,.8,.35,.35,.23,.7);rows(4,(i,k)=>tube(o,[red,metal,sky,leafy][i],.8+k*.11,.76,.35+.05*(i%2),.05,.12));const b=group(m,.18,1.4,.05);line(b,maple,[0,0,0],[.28,-.22,.12],.018);ball(b,'#ef7d4f',0,0,0,.035,.035,.05);return t=>b.position.set(.1+.16*sin(t*1.4),1.4+.2*sin(t*.9),.05)},
  pottery(o,m){tube(o,wood,-.4,.3,.05,.42,.6,.34);const w=group(m,-.4,.62,.05);tube(w,steel,0,0,0,.36,.05);const pot=geo(w,new T.LatheGeometry([[.13,0],[.24,.1],[.27,.24],[.17,.4],[.13,.46],[.18,.54]].map(a=>new T.Vector2(...a)),20),new T.MeshStandardMaterial({color:'#c47a4d',roughness:.6,side:T.DoubleSide}),0,.03,0);for(let j=0;j<3;j++){box(o,wood,.2,1.15+j*.62,-.55,2.3,.06,.36);for(let i=0;i<5;i++){const c=['#c47a4d','#e6d5b8','#5b8d94','#b9553f','#7f9a63'][(i*2+j)%5],x=-.72+i*.46,r=.11+.03*((i+j)%3);ball(o,c,x,1.3+j*.62,-.52,r,r*1.15,r);tube(o,c,x,1.32+j*.62+r,-.52,r*.5,.1,r*.7)}}for(const s of [-1,1])box(o,wood,.2+s*1.1,1.3,-.55,.07,2.6,.34);tube(o,red,.75,.25,.3,.24,.5);return t=>{w.rotation.y=t*3;pot.scale.y=1+.08*sin(t*.8);pot.scale.x=pot.scale.z=1-.05*sin(t*.8)}},
  photos(o,m){for(const [a,b] of [[-.32,.25],[.32,.25],[0,-.35]])line(o,ink,[-.55,1.25,0],[-.55+a,0,b],.035);box(o,coal,-.55,1.42,0,.48,.34,.26,.04);const l=tube(o,steel,-.55,1.42,.2,.12,.2);l.rotation.x=PI/2;ball(o,'#67b9d4',-.55,1.42,.3,.09,.09,.02);path(o,wood,[[-1.2,2.35,-.6],[0,2.15,-.6],[1.2,2.35,-.6]],.012);const cards=[-.95,-.45,.05,.55,1].map((x,i)=>{const g=group(m,x,2.2-.06*(2-abs(i-2)),-.57);box(g,paper,0,-.22,0,.34,.42,.015);box(g,['#ef7d4f','#2f7f86','#e8b04a','#7a4b9a','#5f8f5a'][i],0,-.19,.012,.27,.28,.01);box(g,red,0,0,.01,.04,.09,.03);return g});box(o,ink,.75,1,-.1,.7,1,.06);box(o,paper,.75,1,-.06,.6,.88,.02);const f=ball(m,hot('#ffffff',2.4),-.35,1.66,.1,.06);return t=>{cards.forEach((g,i)=>g.rotation.z=.06*sin(t*1.2+i));f.scale.setScalar(t%6<.12?.24:.001)}},
  sewing(o,m){desk(o,1.6,.7,.9);const q=group(o,-.05,.95,0);box(q,teal,0,.06,0,.85,.12,.3,.03);box(q,teal,.3,.3,0,.2,.5,.2,.05);box(q,teal,-.02,.5,0,.8,.17,.18,.05);const n=box(m,steel,-.37,1.2,0,.025,.3,.025),w=group(m,.4,1.4,0);ring(w,metal,0,0,.12,.12,.025);box(w,metal,0,0,.12,.22,.02,.02);box(o,rose,-.2,.965,.12,.9,.02,.45);const d=group(o,1.02,0,-.15);tube(d,wood,0,.4,0,.03,.8);tube(d,wood,0,.03,0,.26,.05);ball(d,cream,0,1.35,0,.25,.32,.2);ball(d,cream,0,1.02,0,.27,.22,.22);tube(d,red,0,.72,0,.42,.62,.2,16);tube(d,wood,0,1.72,0,.06,.12);rows(5,(i,k)=>tube(o,[red,metal,teal,rose,leafy][i],-.6+k*.17,1.95,-.62,.055,.18));box(o,wood,-.6,1.84,-.62,1.05,.05,.2);return t=>{n.position.y=1.17+.05*sin(t*11);w.rotation.z=t*3}},
  cinema(o,m){box(o,ink,0,1.72,-.64,2.5,1.56,.06);const s=picture(m,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2b3f7a');g.addColorStop(.6,'#f08a5b');g.addColorStop(1,'#ffd58a');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff3c9';c.beginPath();c.arc(w*.62,h*.55,h*.13,0,7);c.fill();c.fillStyle='#1d2647';c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.72);c.lineTo(w*.25,h*.5);c.lineTo(w*.5,h*.78);c.lineTo(w*.72,h*.6);c.lineTo(w,h*.8);c.lineTo(w,h);c.fill()},0,1.72,-.6,2.34,1.4,320);box(o,red,0,.3,.35,1.7,.34,.55,.1);box(o,red,0,.6,.6,1.7,.4,.16,.07);tube(o,'#f5e2bd',1.12,.52,.3,.16,.32,.2);rows(4,(i,k)=>ball(o,paper,1.12+k*.07,.72+.03*(i%2),.3,.06));return t=>{const f=.9+.07*sin(t*9)*sin(t*2.3);s.material.color.setScalar(f)}},
  kitchen(o,m){box(o,teal,0,.5,-.2,2.5,1,.85,.03);box(o,cream,0,1.03,-.2,2.56,.08,.92);box(o,coal,.65,.5,.235,.8,.72,.03);box(o,hot('#ff9b4a',.9),.65,.48,.255,.56,.34,.02);for(const s of [-1,1])for(const x of [-.95,-.35])box(o,metal,x+s*.0,.62,.24,.2,.035,.03);for(const x of [.45,.88])tube(o,coal,x,1.09,-.2,.17,.04);tube(o,red,.88,1.23,-.2,.19,.26);tube(o,ink,.88,1.38,-.2,.03,.05);const k=group(o,.45,1.12,-.2);ball(k,metal,0,.13,0,.17,.15,.17);line(k,metal,[.13,.13,0],[.28,.24,0],.035,.02);box(o,maple,-.65,1.1,-.05,.62,.05,.4);ball(o,'#e06b3a',-.75,1.19,-.05,.09);ball(o,leafy,-.55,1.17,.02,.11,.06,.07);box(o,wood,0,2.05,-.6,2.4,.07,.3);const pans=[-.85,-.45,0].map((x,i)=>{const g=group(m,x,2,-.42);box(g,ink,0,-.16,0,.04,.32,.03);tube(g,[metal,red,steel][i],0,-.42,0,.15+.02*i,.06).rotation.x=PI/2;return g});rows(4,(i,q)=>tube(o,[red,leafy,cream,navy][i],.7+q*.24,2.2,-.6,.08,.22));const s=steam(m,.72,1.45,-.2);return t=>{s(t);pans.forEach((g,i)=>g.rotation.z=.05*sin(t*1.3+i))}},
  coffee(o,m){box(o,wood,0,.52,0,2.3,1.04,.75,.03);rows(9,(i,k)=>box(o,maple,k*.25,.52,.385,.05,.98,.03));box(o,cream,0,1.07,0,2.42,.07,.86);box(o,red,-.45,1.42,-.1,.95,.6,.5,.07);box(o,steel,-.45,1.17,.15,.8,.05,.25);for(const s of [-1,1]){tube(o,ink,-.45+s*.22,1.36,.18,.045,.1);tube(o,paper,-.45+s*.22,1.24,.18,.06,.09,.075)}rows(4,(i,k)=>tube(o,paper,-.45+k*.2,1.77,-.1,.07,.09,.09));tube(o,glass('#d8f3ee',.4),.55,1.3,0,.13,.4);tube(o,'#5a3020',.55,1.22,0,.12,.22);ball(o,'#c98142',.95,1.17,.1,.13,.07,.1);for(const x of [-.6,.4]){tube(o,metal,x,.35,.75,.03,.7);tube(o,red,x,.72,.75,.21,.08)}const s=steam(m,-.35,1.32,.24);return s},
  feast(o,m){box(o,maple,0,.82,.05,2.55,.09,.85);legs(o,wood,0,.05,2.4,.75,.8);box(o,red,0,.875,.05,.5,.02,.86);for(const x of [-.9,0,.9])chair(o,x,-.52,0,teal);for(const x of [-.85,.85])tube(o,paper,x,.89,.22,.17,.02);for(const x of [-.85,.85])ball(o,x<0?'#e39a43':leafy,x,.93,.22,.11,.06,.11);ball(o,'#b4703c',-.38,.95,-.02,.2,.1,.13);tube(o,cream,.35,.93,-.02,.2,.1,.13);for(let i=0;i<5;i++)ball(o,['#e06b3a','#e8b04a',red][i%3],.35+.09*cos(i*1.3),1.02,-.02+.09*sin(i*1.3),.065);const f=[-.08,.1].map(x=>{tube(o,cream,x,1.02,.2,.03,.28);return ball(m,hot('#ffcf66',1.9),x,1.21,.2,.028,.06,.028)});return t=>f.forEach((b,i)=>b.scale.y=.055+.014*sin(t*8+i*2))},
  computer(o,m){desk(o,2.3,.85,.96,'#c98a52');chair(o,0,.75,PI,navy);const s=[[-.72,.75,.25],[0,.95,0],[.75,.62,-.28]].map(([x,w,r],i)=>{const g=group(o,x,1.36,-.15);g.rotation.y=r;box(g,coal,0,.02,0,w,.56,.05,.02);box(g,coal,0,-.31,-.02,.08,.16,.08);return picture(g,(c,W,H)=>{c.fillStyle=['#10263a','#14213a','#1d1838'][i];c.fillRect(0,0,W,H);for(let j=0;j<9;j++){c.fillStyle=['#6fe3d2','#ffb35c','#ff7f9d','#9fc2ff'][(j*3+i)%4];c.fillRect(W*(.08+.05*((j*2)%4)),H*(.1+j*.09),W*(.2+.5*abs(sin(j*3+i))),H*.04)}},0,.02,.03,w-.08,.48)});box(o,paper,0,1.02,.2,.62,.03,.2);const l=box(m,hot('#7ff0cf',1.4),0,1.24,-.1,.04,.03,.01);tube(o,red,.95,1.07,.15,.06,.12);return t=>{l.position.set(-.3+((t*.35)%1)*.5,1.2+.06*Math.floor((t*.35)%4),-.085);l.visible=t%1<.6;s[1].material.color.setScalar(.95+.05*sin(t*3))}},
  robot(o,m){desk(o,2.4,.85,.9);const g=group(m,-.35,.95,0);box(g,'#f2a93c',0,.34,0,.5,.44,.36,.08);box(g,cream,0,.8,0,.6,.4,.42,.12);for(const s of [-1,1])ball(g,hot('#51ffea',1.6),s*.13,.82,.21,.05,.07,.03);line(g,steel,[0,1,0],[0,1.16,0],.02);ball(g,red,0,1.2,0,.055);const a=[-1,1].map(s=>{const q=group(g,s*.31,.46,0);tube(q,steel,0,-.14,0,.045,.3);ball(q,'#f2a93c',0,-.32,0,.08);return q});for(const s of [-1,1])tube(g,steel,s*.13,.08,0,.06,.16);const c=tube(o,metal,.6,1.02,.1,.14,.05);c.rotation.x=.3;box(o,red,.95,1.05,-.1,.35,.2,.26,.03);line(o,steel,[.3,.97,.25],[.62,.97,.32],.025);box(o,wood,0,1.95,-.62,2.2,.9,.04);for(const [x,l] of [[-.8,.5],[-.5,.38],[-.2,.55],[.15,.4],[.5,.5],[.8,.3]]){box(o,steel,x,1.95,-.58,.05,l,.03);box(o,red,x,1.95-l/2,-.58,.08,.16,.05)}return t=>{a[0].rotation.z=-.2;a[1].rotation.z=t%8<2.6?2.4+.4*sin(t*7):.2;g.rotation.y=.2*sin(t*.7);g.position.y=.95+.015*sin(t*3)}},
  lab(o,m){desk(o,2.4,.8,.98,'#d8d5c8');const cols=['#5ad0b0','#ff8f6b','#9b8bff','#ffd25e'];const liquid=(x,r,h,c)=>{tube(o,glass('#dff6f5',.38),x,1.03+h/2,0,r,h);tube(o,hot(c,.85),x,1.03+h*.3,0,r*.86,h*.55)};liquid(-.95,.1,.42,cols[0]);liquid(-.65,.1,.32,cols[1]);ball(o,glass('#dff6f5',.4),-.05,1.3,0,.26);ball(o,hot(cols[2],.8),-.05,1.24,0,.21,.17,.21);tube(o,glass('#dff6f5',.4),-.05,1.65,0,.07,.26);path(o,glass('#dff6f5',.55),[[-.05,1.75,0],[.15,1.95,0],[.45,1.7,0],[.62,1.35,0]],.03);liquid(.65,.14,.34,cols[3]);const q=group(o,1.02,1.02,.05);box(q,navy,0,.04,0,.3,.08,.34);line(q,navy,[0,.08,-.12],[0,.46,-.1],.04);line(q,steel,[0,.55,-.1],[0,.2,.08],.05);const b=Array.from({length:6},()=>ball(m,hot(cols[2],1.25),0,1.2,.1,.03));return t=>b.forEach((p,i)=>{const f=(t*.5+i/6)%1;p.position.set(-.05+.1*sin(i*4+t),1.18+f*.6,.12);p.scale.setScalar(.018+.02*(1-f))})},
  model(o,m){desk(o,2.3,1,.85,'#e9ddc3');box(o,'#8fb27a',0,.905,0,2.1,.03,.85);path(o,'#69a9c4',[[-1.05,.93,.1],[-.4,.93,.22],[.2,.93,-.02],[1.05,.93,.15]],.05);for(let i=0;i<19;i++){const x=-.95+(i%7)*.31,z=-.32+Math.floor(i/7)*.28,h=.14+.5*abs(sin(i*5.7));if(abs(z-.1)<.1&&i%2)continue;box(o,[paper,cream,'#e2a27c','#a9c2c4','#d6bfa0'][i%5],x,.92+h/2,z,.19,h,.17);if(i%4===0)ball(o,leafy,x+.15,.98,z+.1,.05,.07,.05)}const lights=[0,1,2,3,4].map(i=>box(m,hot('#ffd27a',1.7),-.8+i*.4,1.05,-.225,.05,.05,.02));const c=[0,1].map(i=>box(m,[red,metal][i],0,.96,.3,.12,.05,.06));tube(o,metal,1.05,1.45,-.4,.02,1.1);tube(o,red,.95,1.98,-.35,.2,.14,.08);return t=>{c.forEach((b,i)=>b.position.x=i?1-((t*.22+.4)%1)*2:-1+((t*.18)%1)*2);c[1].position.z=.38;lights.forEach((l,i)=>l.visible=sin(t*.6+i*2.2)>-.4)}},
  ideas(o,m){box(o,wood,0,1.5,-.62,2.5,1.7,.06);box(o,paper,0,1.5,-.58,2.36,1.56,.03);const cs=['#ffd45e','#ff9aa8','#8fe0c4','#9cc6ff'];for(let i=0;i<13;i++)box(o,cs[(i*3)%4],-.95+(i%5)*.45+.05*sin(i*3),2.02-Math.floor(i/5)*.45,-.555,.27,.27,.015).rotation.z=.13*sin(i*5);path(o,red,[[-.7,1.95,-.53],[-.1,1.55,-.53],[.55,1.7,-.53],[.85,1.2,-.53]],.012);const b=group(m,0,2.62,-.4);ball(b,hot('#ffdf7a',1.35),0,0,0,.17,.2,.17);tube(b,steel,0,-.22,0,.08,.12);desk(o,1.3,.5,.62);box(o,navy,-.25,.69,.05,.42,.03,.3);tube(o,red,.3,.74,.05,.06,.14);return t=>{b.scale.setScalar(1+.06*sin(t*2.2));b.rotation.z=.07*sin(t)}},
  chalk(o,m){box(o,maple,0,1.6,-.62,2.4,1.5,.07);picture(o,(c,w,h)=>{c.fillStyle='#22483f';c.fillRect(0,0,w,h);c.strokeStyle='#f4f2e4';c.lineWidth=3;c.lineCap='round';c.beginPath();c.arc(w*.2,h*.35,h*.14,0,7);c.stroke();for(let i=0;i<8;i++){const a=i*PI/4;c.beginPath();c.moveTo(w*.2+cos(a)*h*.18,h*.35+sin(a)*h*.18);c.lineTo(w*.2+cos(a)*h*.25,h*.35+sin(a)*h*.25);c.stroke()}c.strokeStyle='#ffd98a';c.beginPath();c.moveTo(w*.42,h*.75);c.lineTo(w*.58,h*.3);c.lineTo(w*.74,h*.75);c.closePath();c.stroke();c.strokeStyle='#ffb0bd';c.beginPath();for(let x=0;x<60;x++)c.lineTo(w*(.08+x*.0145),h*(.87+.04*sin(x/3)));c.stroke()},0,1.6,-.575,2.24,1.34,320);box(o,maple,0,.83,-.52,2.2,.05,.16);desk(o,1.35,.55,.72);for(let i=0;i<3;i++)box(o,[red,teal,metal][i],-.35,.8+i*.085,0,.42,.08,.3);const a=ball(m,red,.3,.88,.02,.11,.1,.11);line(o,wood,[.3,.96,.02],[.33,1.06,.02],.012);return t=>a.scale.y=.1+.004*sin(t*2)},
  circle(o,m){armchair(o,-.72,-.05,.5,'#c96a4a');armchair(o,.72,-.05,-.5,teal);tube(o,wood,0,.45,.12,.26,.05);tube(o,metal,0,.22,.12,.035,.44);for(const s of [-1,1])tube(o,paper,s*.11,.53,.12,.05,.1);tube(o,metal,0,1.05,-.6,.025,2.1);tube(o,cream,0,2.15,-.6,.34,.34,.2);ball(o,hot('#ffd98d',1.4),0,2,-.6,.1);tube(o,metal,0,.03,-.6,.22,.05);return steam(m,.11,.6,.12)},
  plants(o,m){for(let j=0;j<3;j++){box(o,wood,0,.5+j*.78,-.5,2.4,.07,.42);for(let i=0;i<4;i++)potplant(o,-.9+i*.6,.53+j*.78,-.48,.62+.12*sin(i*3+j*2))}for(const s of [-1,1])box(o,wood,s*1.18,1.25,-.5,.07,2.5,.4);potplant(o,-.95,0,.25,1.15);const b=[0,1].map(i=>{const g=group(m);for(const s of [-1,1])ball(g,i?'#ffb648':'#ff87a8',s*.06,0,0,.065,.045,.02);return g});tube(o,steel,.85,.2,.25,.16,.34,.13);line(o,steel,[1,.2,.25],[1.22,.42,.25],.025);return t=>b.forEach((g,i)=>{const a=t*.6+i*3;g.position.set(.9*sin(a),1.6+.5*sin(a*1.7),.15+.15*cos(a));for(const [k,w] of g.children.entries())w.rotation.y=(k?1:-1)*(.3+.9*abs(sin(t*9)))})},
  energy(o,m){box(o,'#8fb27a',0,.42,0,2.4,.12,1,.05);box(o,wood,0,.18,0,2.3,.36,.9);const w=[[-.7,1.75,.52],[.05,1.35,.4],[.62,1.6,.45]].map(([x,h,r])=>{tube(o,paper,x,.48+h/2,-.2,.05,h,.03);const g=group(m,x,.48+h,-.13);ball(g,paper,0,0,0,.06);for(let i=0;i<3;i++){const b=group(g);b.rotation.z=i*tau/3;ball(b,paper,0,r/2,0,.045,r/2,.015)}return g});for(const x of [-.55,.1,.75]){const p=group(o,x,.62,.25);p.rotation.x=-.75;box(p,navy,0,0,0,.52,.36,.03);for(const k of [-.13,.0,.13])box(p,sky,k,0,.02,.012,.34,.01);box(p,sky,0,0,.02,.5,.012,.01)}ball(o,hot('#ffd05e',1.2),1.02,2.25,-.55,.22,.22,.06);return t=>w.forEach((g,i)=>g.rotation.z=-t*(1.3+.3*i))},
  fish(o,m){box(o,wood,0,.42,-.15,2.2,.84,.75,.04);box(o,hot('#1f86a5',.62),0,1.42,-.3,2.1,1.1,.4);box(o,glass('#8fe6f0',.16),0,1.42,-.05,2.1,1.1,.1);for(const y of [.88,2])box(o,ink,0,y,-.15,2.2,.09,.72);box(o,'#e3c88f',0,.96,-.05,2.08,.1,.2);for(const [x,h] of [[-.8,.6],[-.68,.4],[.75,.7],[.88,.45]])for(let i=0;i<5;i++)ball(o,leafy,x+.04*sin(i*2),1+h*i/5,.0,.04,.09,.03);const f=['#ff8f3c','#ffd35e','#ff7f9f','#f7f1dd'].map((c,i)=>{const g=group(m);ball(g,c,0,0,0,.13,.085,.04);const q=ball(g,c,-.15,0,0,.06,.08,.02);ball(g,ink,.07,.02,.04,.014);return g});const b=[0,1,2,3].map(()=>ball(m,'#d9fbff',.3,1,.06,.025));return t=>{f.forEach((g,i)=>{const a=t*(.4+.07*i)+i*1.9;g.position.set(.78*sin(a),1.2+.17*i+.05*sin(t*1.5+i),.07);g.rotation.y=cos(a)>0?0:PI;g.children[1].rotation.y=.6*sin(t*9+i)});b.forEach((q,i)=>q.position.set(.35+.03*sin(t*3+i),1+((t*.35+i/4)%1)*.92,.07))}},
  arcade(o,m){box(o,'#5a2f86',0,.6,-.1,1.05,1.2,.8,.03);box(o,'#5a2f86',0,1.62,-.32,1.05,1.1,.36);const s=picture(m,(c,w,h)=>{c.fillStyle='#0d1030';c.fillRect(0,0,w,h);c.fillStyle='#ffd34d';for(let i=0;i<7;i++)c.fillRect(w*(.1+i*.12),h*.2,8,8);c.fillStyle='#ff5a9d';c.fillRect(w*.3,h*.42,w*.36,10);c.fillRect(w*.12,h*.62,w*.3,10);c.fillStyle='#57e0ff';c.fillRect(0,h*.86,w,h*.14)},0,1.62,-.125,.82,.7);box(o,hot('#ff5a9d',1.1),0,2.28,-.24,1.05,.24,.5);const p=box(o,ink,0,1.22,.16,1,.07,.42);p.rotation.x=.18;const j=group(m,-.25,1.27,.2);tube(j,steel,0,.08,0,.018,.18);ball(j,red,0,.19,0,.055);for(let i=0;i<3;i++)tube(o,hot(['#ffd34d','#57e0ff','#7ff08f'][i],1.1),.05+i*.15,1.27,.2,.045,.03);const d=box(m,hot('#ffffff',1.4),0,1.4,-.11,.06,.06,.01);tube(o,ink,.95,.5,.1,.24,.1);tube(o,steel,.95,.24,.1,.03,.48);return t=>{j.rotation.z=.35*sin(t*2.3);const f=(t*.6)%1;d.position.set(-.33+.66*f,1.37+.28*abs(sin(f*PI*3)),-.11);s.material.color.setScalar(.92+.08*sin(t*5))}},
  magic(o,m){tube(o,'#4a2a6e',0,.45,0,.72,.9,.62,28);tube(o,'#6b3f98',0,.92,0,.76,.06,.76,28);ring(o,metal,0,.89,0,.76,.022,true);tube(o,ink,-.2,1.2,0,.23,.5,.25);tube(o,ink,-.2,.97,0,.38,.03);tube(o,red,-.2,1.05,0,.245,.08);const r=group(m,-.2,1.4,0);ball(r,paper,0,.12,0,.15,.16,.13);for(const s of [-1,1]){ball(r,paper,s*.07,.37,0,.04,.17,.035);ball(r,rose,s*.07,.37,.03,.02,.12,.012);ball(r,ink,s*.05,.15,.12,.017)}ball(r,rose,0,.1,.13,.02);const c=[0,1,2,3,4].map(i=>{const g=group(m);box(g,paper,0,0,0,.16,.24,.01);box(g,i%2?red:ink,0,0,.008,.07,.08,.005);return g});return t=>{const h=t%7;r.position.y=1.05+.38*curve((h-1)/.6)*(1-curve((h-5)/.6));r.visible=r.position.y>1.1;c.forEach((g,i)=>{const a=t*.8+i*tau/5;g.position.set(.42+.42*cos(a),1.5+.14*sin(a*2)+.42*sin(a),.12);g.rotation.z=a})}},
  horse(o,m){const g=group(m,0,0,0);for(const s of [-1,1])path(g,red,Array.from({length:13},(_,i)=>{const a=-1+i/6;return [a*.95,.1+.2*a*a,s*.24]}),.045);for(const x of [-.4,.4])for(const s of [-1,1])line(g,cream,[x*.8,.85,s*.14],[x*1.3,.18,s*.24],.075,.05);ball(g,cream,0,.98,0,.58,.3,.27);line(g,cream,[.4,1.05,0],[.72,1.55,0],.19,.13);ball(g,cream,.86,1.6,0,.25,.15,.13);for(let i=0;i<5;i++)ball(g,wood,.38+i*.07,1.28+i*.11,0,.1,.1,.06);for(const s of [-1,1]){ball(g,ink,.86,1.65,s*.12,.025);ball(g,cream,.7,1.77,s*.07,.04,.09,.03)}path(g,wood,[[-.52,1.08,0],[-.75,1,0],[-.82,.7,0]],.07);box(g,red,0,1.26,0,.42,.09,.42,.04);return t=>g.rotation.z=.085*sin(t*1.8)},
  bike(o,m){const w=[-.62,.62].map(x=>{const g=group(m,x,.5,0);ring(g,ink,0,0,0,.45,.035);for(let i=0;i<6;i++){const s=box(g,steel,0,0,0,.012,.86,.012);s.rotation.z=i*PI/6}return g});const f=[[-.62,.5],[-.12,.5],[.42,1.12],[-.28,1.08]];for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[1,3]])line(o,'#2aa39a',[...f[a],0],[...f[b],0],.035);line(o,'#2aa39a',[.62,.5,0],[.38,1.3,0],.035);line(o,ink,[-.28,1.08,0],[-.32,1.24,0],.025);box(o,wood,-.34,1.27,0,.32,.07,.16,.03);line(o,steel,[.38,1.3,-.22],[.38,1.3,.22],.022);box(o,maple,.72,1.12,0,.32,.26,.34,.03);for(let i=0;i<5;i++)ball(o,[rose,cream,red][i%3],.62+.05*i,1.33+.03*(i%2),.08*sin(i*2),.065);box(o,wood,-.1,.05,-.1,1.9,.08,.3);return t=>w.forEach(g=>g.rotation.z=-t*.5)},
  boat(o,m){const g=group(m,0,.55,0);const hull=ball(g,'#b5502f',0,0,0,1.18,.36,.42);hull.position.y=.05;ball(g,'#e7b878',0,.17,0,1.08,.26,.34);box(g,cream,0,.29,0,2.25,.05,.05);for(const x of [-.42,.32])box(g,wood,x,.36,0,.14,.05,.72);for(const s of [-1,1]){line(g,maple,[.0,.44,s*.3],[s*.55,.95,s*.62],.03);ball(g,red,s*.6,1,s*.64,.09,.17,.03)}for(const x of [-.75,.75]){box(o,wood,x,.16,0,.12,.32,.8);box(o,wood,x,.04,0,.3,.08,.9)}ring(o,paper,.0,1.95,-.62,.3,.085);for(let i=0;i<4;i++){const a=i*PI/2+.78;ball(o,red,.3*cos(a),1.95+.3*sin(a),-.6,.1,.1,.09)}return t=>{g.rotation.z=.03*sin(t*1.2);g.position.y=.55+.02*sin(t*1.7)}},
  climb(o,m){const w=group(o,0,0,-.45);w.rotation.x=.07;box(w,'#c9a678',0,1.5,0,2.4,3,.12);for(let i=0;i<22;i++)ball(w,['#ff6b5e','#ffc44d','#3fb79c','#5f8de0','#e07ac0'][(i*3)%5],-1+((i*.77)%2),.3+(i*.127)%2.6,.09,.09+.03*(i%3),.07+.02*(i%2),.08,true);box(o,navy,0,.1,.25,2.4,.2,.85,.07);const r=group(m,.65,2.9,-.2);for(let i=0;i<9;i++)tube(r,i%2?red:cream,0,-.14-i*.27,0,.025,.27);ring(r,steel,0,-2.5,0,.08,.02);return t=>r.rotation.z=.045*sin(t*1.1)},
  scent(o,m){for(let j=0;j<3;j++){const w=2.3-.3*j,z=-.1-.22*j,y=.85+.38*j;box(o,wood,0,y/2,z,w,y,.3);box(o,cream,0,y+.02,z,w+.05,.05,.34);const n=7-j;rows(n,(i,k)=>{const c=['#f2a0b5','#e8b04a','#8fc9a8','#a98bd6','#f08a5b','#7fc1d6'][(i*2+j)%6],h=.12+.05*((i+j)%3),x=k*.3;box(o,c,x,y+.05+h/2,z,.13,h,.1,.02);tube(o,metal,x,y+.09+h,z,.03,.05);ball(o,i%2?paper:metal,x,y+.14+h,z,.035)})}const p=Array.from({length:7},()=>ball(m,hot('#ffc4d2',1.1),0,0,0,.02));return t=>p.forEach((b,i)=>{const f=(t*.2+i/7)%1;b.position.set(-.6+i*.2+.2*sin(t*.7+i),1.95+f*.75,.05);b.scale.setScalar(.035*sin(f*PI))})},
  fire(o,m){box(o,'#8a3f35',0,1.42,-.35,1.9,2.84,.65);for(let j=0;j<9;j++)for(let i=0;i<5;i++)if((i+j)%3===0)box(o,'#a65243',-.76+i*.38+(j%2)*.05,.2+j*.31,-.015,.32,.13,.03);box(o,wood,0,1.42,-.12,2.2,.13,.62);box(o,'#1f1420',0,.6,-.03,1.1,1,.08);box(o,'#a9785c',0,.05,.22,1.6,.1,.6);for(const s of [-1,1]){const l=tube(o,wood,s*.12,.18,.08,.075,.75);l.rotation.z=PI/2+s*.13}tube(o,metal,-.75,1.6,-.1,.07,.22);ball(o,cream,.72,1.6,-.1,.12,.14,.1);ring(o,metal,0,2.1,.0,.3,.035);const f=flame(m,0,.2,.08,1.2);return f},
  hammock(o,m){for(const s of [-1,1]){line(o,wood,[s*1.15,0,-.1],[s*1.15,2.1,-.1],.07,.05);line(o,wood,[s*1.15,.05,-.45],[s*1.15,.05,.3],.05)}const g=group(m,0,1.75,-.1);const c=['#ef7d4f',cream,'#2f8f8a',cream,'#e8b04a'];for(let i=0;i<5;i++)path(g,c[i],Array.from({length:13},(_,k)=>{const x=-1+k/6;return [x*.92,-1.05+.62*x*x,(i-2)*.13*(1-.55*x*x)]}),.075);for(const s of [-1,1])for(const z of [-1,0,1])line(g,cream,[s*.92,-.43,z*.1],[s*1.12,.05,0],.012);ball(g,red,-.6,-.68,0,.24,.12,.2);box(g,teal,.2,-.93,.05,.26,.05,.2);return t=>g.rotation.x=.1*sin(t*1.3)},
  // Small pieces, in the middle of the floor
  table(o,m){tube(o,maple,0,.4,0,.58,.07,.58,28).scale.z=.7;for(const s of [-1,1])tube(o,wood,s*.3,.19,0,.045,.38);for(let i=0;i<3;i++)box(o,[red,teal,metal][i],-.2,.47+i*.06,0,.36,.055,.26).rotation.y=i*.3;tube(o,paper,.25,.49,.02,.06,.1);return steam(m,.25,.56,.02)},
  chess(o,m){tube(o,wood,0,.3,0,.09,.6);tube(o,wood,0,.04,0,.3,.07);box(o,wood,0,.62,0,.92,.06,.7);for(let i=0;i<8;i++)for(let j=0;j<6;j++)box(o,(i+j)%2?cream:'#5c3a2e',-.35+i*.1,.66,-.25+j*.1,.1,.02,.1);for(let i=0;i<9;i++){const c=i%2?paper:coal,x=-.35+((i*3)%8)*.1,z=-.25+((i*2)%6)*.1;tube(o,c,x,.73,z,.03,.12,.018);ball(o,c,x,.8,z,.028)}const k=group(m,.05,.67,.05);tube(k,red,0,.07,0,.038,.14,.02);ball(k,red,0,.17,0,.036);return t=>{const f=Math.floor(t/2.5)%4,p=curve((t%2.5)/.7),x=[-.05,.05,.15,.05],z=[.05,.05,-.05,-.05];k.position.set(mix(x[f],x[(f+1)%4],p),.67+.12*sin(p*PI),mix(z[f],z[(f+1)%4],p))}},
  cards(o,m){tube(o,leafy,0,.62,0,.6,.06,.6,28).scale.z=.75;tube(o,wood,0,.3,0,.08,.6);tube(o,wood,0,.03,0,.28,.06);const c=[];for(let i=0;i<5;i++){const g=group(m,-.3+i*.15,.67,.12);g.rotation.y=.3-.15*i;box(g,paper,0,0,0,.13,.012,.19);box(g,[red,'#3f6fb0',leafy,'#f2c94c',ink][i],0,.009,0,.07,.006,.09);c.push(g)}for(const s of [-1,1])box(o,'#6b3f98',s*.25,.69,-.2,.14,.07,.2);return t=>c.forEach((g,i)=>g.position.y=.665+.12*max(0,sin(t*1.6-i*.5))**4)},
  tea(o,m){box(o,wood,0,.3,0,1,.07,.62,.03);legs(o,wood,0,0,.9,.55,.28,.035);ball(o,teal,-.05,.45,0,.16,.13,.16);line(o,teal,[.08,.44,0],[.23,.54,0],.03,.02);ring(o,wood,-.05,.57,0,.1,.015);for(const x of [-.35,.35])tube(o,paper,x,.38,.1,.06,.08,.075);for(const s of [-1,1])ball(o,s<0?red:'#e8b04a',s*.72,.1,.05,.24,.1,.24);const a=steam(m,-.35,.45,.1),b=steam(m,.35,.45,.1);return t=>{a(t);b(t+1.4)}},
  globe(o,m){tube(o,wood,0,.05,0,.3,.08);tube(o,metal,0,.3,0,.04,.5);const a=ring(o,metal,0,.95,0,.42,.025);a.rotation.z=.4;const g=group(m,0,.95,0);g.rotation.z=.4;const s=group(g);ball(s,'#3f8fb0',0,0,0,.38);for(const [x,y,r] of [[0,.1,.2],[1.7,-.05,.24],[3,.15,.17],[4.4,-.12,.22],[5.4,.2,.13]])ball(s,'#7fae62',.27*sin(x),y,.27*cos(x),r*.7,r*.8,r*.7);return t=>s.rotation.y=t*.4},
  cat(o,m){ball(o,'#c96a4a',0,.12,0,.6,.13,.42);ring(o,cream,0,.2,0,.42,.035,true).scale.y=.7;const g=group(m,0,.2,0);ball(g,'#e39a43',0,.14,0,.34,.17,.23);ball(g,'#e39a43',.3,.2,.08,.15);for(const s of [-1,1]){const e=tube(g,'#e39a43',.3+s*.075,.34,.07,.045,.1,.005,4);ball(g,ink,.3+s*.05,.21,.22,.022,.007,.01)}for(const x of [-.12,0,.12])ball(g,'#b9702c',x,.24,0,.03,.075,.2);const q=group(g,-.3,.1,.05);path(q,'#e39a43',[[0,0,0],[-.15,.02,.12],[-.1,.03,.28],[.12,.03,.3]],.045);return t=>{g.scale.y=1+.045*sin(t*1.7);q.rotation.y=.16*sin(t*.9)}},
  mic(o,m){tube(o,ink,0,.03,0,.28,.05);tube(o,steel,0,.75,0,.022,1.45);ball(o,steel,0,1.53,.03,.085,.11,.085);tube(o,ink,0,1.4,.02,.045,.14);const r=[0,1,2].map(()=>{const q=geo(m,new T.TorusGeometry(1,.035,5,30),new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,depthWrite:false}),0,1.53,.05);return q});return t=>r.forEach((q,i)=>{const f=(t*.45+i/3)%1;q.scale.setScalar(.12+.42*f);q.material.opacity=.7*(1-f)})},
  steps(o,m){const s=[[-.55,.2,.3],[-.25,-.02,.1],[-.08,.32,-.2],[.2,.05,-.5],[.42,.35,.2],[.66,.08,.5]].map(([x,z,r],i)=>{const g=group(m,x,.03,z);g.rotation.y=r;const c=hot(i%2?'#ff9db0':'#ffd27a',1);ball(g,c,0,0,-.05,.055,.01,.1);ball(g,c,0,0,.1,.04,.01,.04);return g});return t=>s.forEach((g,i)=>g.scale.setScalar(.85+.55*max(0,cos(t*2.2-i*1.05))**5))},
  telescope(o,m){for(let i=0;i<3;i++){const a=i*tau/3;line(o,wood,[0,.9,0],[.36*cos(a),0,.36*sin(a)],.03)}const g=group(m,0,1,0);const q=group(g);q.rotation.z=.65;const b=tube(q,metal,0,0,0,.09,.95,.12);b.rotation.z=-PI/2;const c=tube(q,ink,.5,0,0,.135,.08);c.rotation.z=PI/2;const d=tube(q,ink,-.52,0,0,.05,.14);d.rotation.z=PI/2;return t=>g.rotation.y=-.5+.35*sin(t*.35)},
  juggling(o,m){tube(o,'#d6504f',0,.18,0,.36,.36,.3);ring(o,cream,0,.34,0,.31,.025,true);const b=[red,metal,sky].map(c=>ball(m,c,0,.6,0,.085));return t=>b.forEach((q,i)=>{const f=(t*.62+i/3)%1;q.position.set(-.3+.6*f,.55+1.15*4*f*(1-f)*.8,0)})},
  gramophone(o,m){box(o,wood,0,.22,0,.72,.44,.6,.03);const d=group(m,0,.47,0);tube(d,coal,0,0,0,.25,.03);tube(d,red,0,.02,0,.08,.02);box(d,paper,.15,.02,0,.07,.01,.02);const g=group(m,-.22,.5,-.2);path(g,metal,[[0,0,0],[-.05,.3,0],[.05,.5,.1],[.12,.6,.2]],.035);const h=geo(g,new T.ConeGeometry(.34,.5,18,1,true),new T.MeshStandardMaterial({color:metal,side:T.DoubleSide,roughness:.4}),.25,.78,.34);h.rotation.set(-1.05,0,-.45);return t=>{d.rotation.y=-t*2;g.rotation.z=.03*sin(t*4);h.scale.setScalar(1+.025*sin(t*8))}},
  clapper(o,m){for(let i=0;i<3;i++){tube(o,[steel,metal,steel][i],-.3,.06+i*.1,0,.32,.08);tube(o,ink,-.3,.105+i*.1,0,.08,.03)}const g=group(m,.42,.02,.05);box(g,ink,0,.26,0,.6,.46,.05);for(const y of [.2,.32])box(g,paper,0,y,.03,.46,.025,.01);const a=group(g,-.3,.53,0);box(a,ink,.3,.04,0,.6,.09,.05);for(let i=0;i<4;i++)box(a,paper,.1+i*.15,.04,.03,.06,.09,.01).rotation.z=-.4;return t=>{const f=t%4;a.rotation.z=f<.25?.55*(1-f/.25):f<3?.0:.55*curve((f-3)/.8)}},
  paints(o,m){for(const [x,z,c,h] of [[-.4,0,red,.3],[-.08,.12,'#f2a93c',.24],[.24,-.02,'#2f8f8a',.32],[.52,.14,'#7a4b9a',.22]]){tube(o,steel,x,h/2,z,.15,h);tube(o,c,x,h+.01,z,.13,.02);ball(o,c,x+.11,h-.07,z+.09,.035,.08,.03)}const b=group(m,.24,.3,-.02);line(b,maple,[0,0,0],[.12,.45,0],.02);return t=>{b.rotation.y=t*.9;b.position.y=.3+.02*sin(t*2)}},
  helper(o,m){tube(o,teal,0,.03,.05,.55,.05,.55,28).scale.z=.6;const g=group(m);for(const s of [-1,1]){const w=tube(g,ink,s*.17,.1,0,.1,.07);w.rotation.z=PI/2}box(g,paper,0,.27,0,.3,.26,.26,.06);box(g,sky,0,.5,.01,.34,.22,.26,.07);for(const s of [-1,1])ball(g,hot('#fff3b0',1.5),s*.08,.51,.145,.03,.045,.02);line(g,steel,[0,.6,0],[.04,.75,0],.012);ball(g,red,.04,.77,0,.03);return t=>{const a=t*.7;g.position.set(.34*cos(a),.05,.05+.17*sin(a));g.rotation.y=Math.atan2(-.34*sin(a),.17*cos(a))}},
  candles(o,m){tube(o,metal,0,.04,0,.45,.05,.45,28).scale.z=.7;const f=[[-.22,.3,0],[0,.45,-.08],[.2,.22,.05],[.02,.16,.16]].map(([x,h,z])=>{tube(o,cream,x,.06+h/2,z,.06,h);return ball(m,hot('#ffcf66',1.9),x,.13+h,z,.028,.06,.028)});return t=>f.forEach((b,i)=>{b.scale.y=.058+.014*sin(t*8+i*2);b.scale.x=.026+.004*sin(t*11+i)})},
  terrarium(o,m){tube(o,wood,0,.32,0,.36,.64,.3);tube(o,wood,0,.67,0,.46,.06);ball(o,'#5f4632',0,.76,0,.33,.08,.33);for(let i=0;i<7;i++)ball(o,i%2?leafy:'#86b85c',.17*cos(i*2.1),.88+.05*(i%3),.17*sin(i*2.1),.08,.13,.08,true);ball(o,red,.05,.87,.2,.06,.04,.06);ball(o,glass('#d5fbf0',.22),0,.98,0,.42);const b=ball(m,hot('#e9ff8f',1.7),0,1,0,.022);return t=>b.position.set(.2*sin(t*.9),1.05+.1*sin(t*1.7),.2*cos(t*1.1))},
  cushions(o,m){for(const [x,z,c] of [[-.5,.05,red],[.5,.05,'#e8b04a'],[0,.3,'#7a4b9a'],[0,-.25,teal]]){ball(o,c,x,.11,z,.27,.11,.22);ball(o,cream,x,.21,z,.03,.02,.03)}tube(m,metal,0,.14,.03,.15,.12,.09);const r=geo(m,new T.TorusGeometry(1,.03,5,30),new T.MeshBasicMaterial({color:'#ffe1a0',transparent:true,depthWrite:false}),0,.24,.03);r.rotation.x=PI/2;return t=>{const f=(t*.3)%1;r.scale.setScalar(.14+.45*f);r.material.opacity=.6*(1-f)}},
  rocket(o,m){tube(o,steel,0,.05,0,.32,.1);const g=group(m,0,.1,0);tube(g,paper,0,.55,0,.17,.75,.15);tube(g,red,0,1.06,0,.15,.3,.005);for(let i=0;i<3;i++){const f=group(g);f.rotation.y=i*tau/3;box(f,red,.2,.25,0,.17,.3,.04)}ball(g,sky,0,.72,.14,.07,.07,.03);ring(g,metal,0,.72,.155,.075,.015);const p=[0,1,2,3].map(()=>ball(m,'#fff3e0',0,.1,0,.05));return t=>{const f=t%9,h=f<6?0:f<7.5?.55*curve((f-6)/1.5):.55*(1-curve((f-7.5)/1.4));g.position.y=.12+h;g.rotation.y=t*.2;p.forEach((b,i)=>{b.position.set(.2*cos(i*1.6),.12,.2*sin(i*1.6));b.scale.setScalar(h>.02?.05+.05*sin(t*9+i):.001)})}},
  // On the wall
  window(o,m){box(o,wood,0,1.95,0,1.75,1.75,.1);const night=darkness>.45,s=picture(m,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);(night?['#111d46','#2c3d78','#61588c']:['#6fb7dd','#b9e2ea','#ffe8bd']).forEach((k,i)=>g.addColorStop(i/2,k));c.fillStyle=g;c.fillRect(0,0,w,h);if(night){c.fillStyle='#fff6d8';for(let i=0;i<26;i++)c.fillRect((i*73)%w,(i*41)%(h*.7),2.5,2.5);c.beginPath();c.arc(w*.7,h*.28,h*.11,0,7);c.fill();c.fillStyle='#1d2b5e';c.beginPath();c.arc(w*.75,h*.25,h*.09,0,7);c.fill()}c.fillStyle=night?'#1c3550':'#79a870';c.beginPath();c.ellipse(w*.25,h*1.05,w*.5,h*.3,0,0,7);c.ellipse(w*.8,h*1.1,w*.5,h*.33,0,0,7);c.fill()},0,1.95,.06,1.56,1.56,256);box(o,wood,0,1.95,.09,.07,1.6,.05);box(o,wood,0,1.95,.09,1.6,.07,.05);box(o,cream,0,1.04,.16,1.95,.1,.32);for(const k of [-1,1])for(let i=0;i<3;i++)tube(o,i%2?'#d9675c':'#e98a72',k*(.86+i*.1),1.95,.17+.02*i,.07,1.85);tube(o,metal,0,2.92,.17,.03,2.4).rotation.z=PI/2},
  prints(o){const k=home?.plan.icons||[],list=k.length?k:['Home'];list.forEach((w,i)=>{const n=list.length,x=(i-(n-1)/2)*.68,y=1.95+(n>1?.12*(i%2?-1:1):0);box(o,[metal,wood,teal][i%3],x,y,.03,.62,.76,.06);picture(o,(c,W,h)=>{c.fillStyle=['#fff1d2','#ffe0d4','#dcefe6'][i%3];c.fillRect(0,0,W,h);c.font=Math.round(W*.56)+'px system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';c.textAlign='center';c.textBaseline='middle';c.fillText(k.length?window.parent?.TownUI?.icon?.(w)||window.TownUI?.icon?.(w)||'✦':'🏡',W/2,h*.52)},x,y,.07,.52,.66)})},
  masks(o,m){const g=[-1,1].map(s=>{const q=group(m,s*.42,1.95,.12);ball(q,s<0?'#f6e2bd':'#d6504f',0,0,0,.36,.44,.1);for(const e of [-1,1])ball(q,ink,e*.13,.1,.09,.06,.035,.03);path(q,ink,Array.from({length:9},(_,i)=>{const a=(i-4)/4;return [a*.17,-.17-s*(.09*(1-a*a)-.045),.1]}),.022);for(const e of [-1,1])path(q,s<0?red:metal,[[e*.3,-.2,0],[e*.42,-.5,0],[e*.34,-.8,0]],.025);return q});return t=>g.forEach((q,i)=>q.rotation.z=.06*sin(t*.9+i*2))},
  discs(o,m){const d=[[-.62,2.2],[0,1.75],[.62,2.2]].map(([x,y],i)=>{box(o,paper,x,y,.02,.66,.66,.04);const g=group(m,x,y,.07);tube(g,coal,0,0,0,.29,.03).rotation.x=PI/2;tube(g,[red,metal,sky][i],0,0,.01,.1,.03).rotation.x=PI/2;box(g,steel,.19,0,.02,.1,.012,.01);return g});return t=>d.forEach((g,i)=>g.rotation.z=-t*(.6+.1*i))},
  map(o){box(o,wood,0,1.95,.02,2.1,1.35,.05);picture(o,(c,w,h)=>{c.fillStyle='#dcb877';c.fillRect(0,0,w,h);c.fillStyle='#4f8a6b';for(const [x,y,a,b] of [[.24,.35,.16,.2],[.32,.72,.08,.2],[.56,.32,.12,.14],[.57,.64,.09,.2],[.78,.36,.17,.2],[.86,.76,.08,.09]]){c.beginPath();c.ellipse(x*w,y*h,a*w,b*h,x*3,0,7);c.fill()}c.strokeStyle='#b5493f';c.lineWidth=3;c.setLineDash([8,7]);c.beginPath();c.moveTo(w*.25,h*.4);c.quadraticCurveTo(w*.45,h*.1,w*.58,h*.5);c.quadraticCurveTo(w*.7,h*.8,w*.82,h*.4);c.stroke()},0,1.95,.055,1.96,1.22,320);for(const s of [-1,1]){tube(o,metal,0,1.95+s*.68,.05,.05,2.2).rotation.z=PI/2}},
  lights(o,m){const b=[];for(let r=0;r<2;r++){const p=Array.from({length:11},(_,i)=>{const a=i/5-1;return [a*1.15,2.42-r*.5-.3*(1-a*a),.08]});path(o,wood,p,.01);p.forEach((q,i)=>b.push(ball(m,hot(['#ffd27a','#ff9d7a','#9fe6c8','#ffb3c8'][(i+r)%4],1.6),q[0],q[1]-.07,q[2],.052)))}return t=>b.forEach((q,i)=>q.scale.setScalar(.045+.012*sin(t*2+i*1.9)))},
  moons(o,m){const g=[-2,-1,0,1,2].map(i=>{const x=i*.46,y=2.15-.1*i*i*.5;ball(o,navy,x,y,.03,.19,.19,.04);const b=ball(m,hot('#fff0c4',1.05),x+i*.045,y,.06,.17-.028*abs(i),.17,.03);b.scale.x=.17*(1-.36*abs(i));return b});return t=>g.forEach((b,i)=>b.scale.y=.165+.006*sin(t+i))},
  clock(o,m){box(o,wood,0,1.75,.06,.62,1.7,.16,.05);tube(o,paper,0,2.2,.15,.25,.03).rotation.x=PI/2;ring(o,metal,0,2.2,.16,.25,.03);const h=group(m,0,2.2,.18),n=group(m,0,2.2,.19);box(h,ink,0,.06,0,.03,.14,.01);box(n,ink,0,.09,0,.02,.2,.01);const p=group(m,0,1.85,.16);box(p,metal,0,-.3,0,.02,.6,.01);tube(p,metal,0,-.62,0,.1,.03).rotation.x=PI/2;const f=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'numeric',hourCycle:'h23'});let at=-99;return t=>{p.rotation.z=.2*sin(t*2.6);if(abs(t-at)>20){at=t;const [a,b]=f.format(new Date()).split(':').map(Number);n.rotation.z=-b/60*tau;h.rotation.z=-(a%12+b/60)/12*tau}}},
  bunting(o,m){const f=[];for(let r=0;r<2;r++)for(let i=0;i<8;i++){const a=i/3.5-1,x=a*1.12,y=2.42-r*.55-.26*(1-a*a);const g=group(m,x,y,.08);const s=new T.Shape();s.moveTo(-.12,0);s.lineTo(.12,0);s.lineTo(0,-.3);geo(g,new T.ShapeGeometry(s),new T.MeshStandardMaterial({color:[red,'#e8b04a','#2f8f8a',cream][(i+r)%4],side:T.DoubleSide,roughness:.8}),0,0,0);f.push(g)}for(let r=0;r<2;r++)path(o,cream,Array.from({length:9},(_,i)=>{const a=i/4-1;return [a*1.16,2.42-r*.55-.26*(1-a*a),.08]}),.012);return t=>f.forEach((g,i)=>g.rotation.x=.16*sin(t*2+i*.8))},
  quilt(o,m){const g=group(m,0,2.5,.05);tube(g,wood,0,.03,0,.035,2).rotation.z=PI/2;const c=['#c8434f','#e8b04a','#2f8f8a','#f3dfb8','#7a4b9a'];for(let i=0;i<6;i++)for(let j=0;j<5;j++){box(g,c[(i*2+j*3)%5],-.75+i*.3,-.18-j*.3,0,.29,.29,.03);const d=box(g,c[(i+j*2+1)%5],-.75+i*.3,-.18-j*.3,.012,.15,.15,.02);d.rotation.z=PI/4}return t=>g.rotation.x=.012*sin(t)},
  shelf(o,m){const v=[];for(const [y,w] of [[1.55,1.9],[2.35,1.5]]){box(o,maple,0,y,.17,w,.06,.32);for(let i=0;i<4;i++){const x=(i-1.5)*w*.25;tube(o,[red,cream,teal,'#e8b04a'][(i+Math.round(y))%4],x,y+.13,.17,.09,.2,.11);for(let k=0;k<4;k++)ball(o,k%2?leafy:'#86b85c',x+.07*cos(k*1.6),y+.3+.04*k,.17+.06*sin(k*1.6),.06,.1,.06,true);if(i%2){const g=group(m,x+.09,y+.2,.28);for(let k=0;k<5;k++)ball(g,k%2?leafy:'#86b85c',.03*sin(k*2),-.1*k,0,.045,.055,.03,true);v.push(g)}}}return t=>v.forEach((g,i)=>g.rotation.z=.07*sin(t*1.1+i))},
  neon(o,m){const p=Array.from({length:11},(_,i)=>{const a=i*PI/5,d=i%2?.33:.74;return [d*sin(a),1.88+d*cos(a),.1]});const q=path(m,hot('#ffb84d',1.9).clone(),p,.035);const g=put(m,new T.Sprite(new T.SpriteMaterial({map:bloomMap,color:'#ffb347',blending:T.AdditiveBlending,opacity:.5,depthWrite:false})),0,1.85,.12);g.scale.set(2.6,2.4,1);return t=>{const f=t%11<.16||t%11>.3&&t%11<.38?.35:1;g.material.opacity=f*(.45+.05*sin(t*2));q.visible=f>.5}},
  //THINGS
 }
 // What someone does when they stand by a thing.
 const acts={piano:'listen',decks:'dance',drums:'dance',guitars:'listen',barre:'dance',disco:'dance',zen:'bow',mats:'dance',theatre:'wave',puppets:'wave',books:'read',writing:'read',kitchen:'sip',coffee:'sip',feast:'sip',circle:'chat',chalk:'chat',ideas:'chat',tea:'sip',table:'read',gramophone:'dance',discs:'listen',steps:'dance',mic:'wave',candles:'bow',cushions:'bow',fire:'sip',sofa:'read',loveseat:'chat',armchair:'read',dining:'sip',round:'sip',marble:'sip',stove:'sip'}
 const flat=id=>id.startsWith('rug'),pets=new Set(roomShelf.find(s=>s[1]==='Pets')[2]),still=new Set(['cat','fish','parrot']),roams=id=>pets.has(id)&&!still.has(id)
 // Small things that sit on a table, and how high each table is.
 const small=new Set(['vase','bonsai','tablelamp','candles']),tops={dining:.84,round:.835,marble:.87,side:.625,low:.38,console:.95,table:.435,feast:.865,tea:.335,writing:1.025,computer:1.005}
 function clear(g){
  if(!g)return
  const keep=new Set(cache.values());keep.add(paint);keep.add(gleam);keep.add(seen)
  g.traverse(n=>{if(n.isMesh&&![unitCube,unitBall,rockShape].includes(n.geometry))n.geometry.dispose();if(n.material&&!keep.has(n.material)){if(n.material.map!==bloomMap)n.material.map?.dispose();n.material.dispose()}})
  g.removeFromParent()
 }
 const gleam=new T.MeshBasicMaterial({color:'#ffad1f'}),seen=new T.MeshBasicMaterial({color:'#ffad1f',depthTest:false,transparent:true})
 const planOf=()=>planRoom({...home.person,room:draft||home.person.room})
 // Builds one thing on its own, and measures it.
 function model(id,parent){
  const g=group(parent),turn=group(g),quiet=group(turn),moving=group(turn),tick=make[id]?.(quiet,moving);kit.fuse(quiet,paint)
  return {g,turn,tick}
 }
 const sized=new T.Box3(),part=new T.Box3()
 function measure(o){
  o.updateMatrixWorld(true);sized.makeEmpty()
  o.traverse(n=>{if(!n.isMesh||n.material.transparent&&!n.material.map)return;n.geometry.boundingBox||n.geometry.computeBoundingBox();sized.union(part.copy(n.geometry.boundingBox).applyMatrix4(n.matrixWorld))})
  return sized
 }
 function furnish(v){
  const q={id:v[0],wall:onWall(v[0]),bounce:-9,lift:0,...model(v[0],casework)}
  q.tick?.(t);q.area=geo(q.g,unitCube,new T.MeshBasicMaterial(),0,0,0);q.area.visible=false;q.area.userData.item=q
  turnTo(q,v[4]);q.v=v;lay(q);return q
 }
 function turnTo(q,r){
  q.r=r;q.turn.rotation.y=q.wall?0:r*PI/4;const at=q.g.position.clone(),s=q.g.scale.x;q.g.position.set(0,0,0);q.g.scale.setScalar(1);q.g.updateWorldMatrix(true,false);const b=measure(q.turn)
  q.box=[b.min.x,b.max.x,b.min.y,b.max.y,b.min.z,b.max.z];q.area.scale.set(max(.5,b.max.x-b.min.x),max(q.wall?.5:flat(q.id)?.06:.45,b.max.y-b.min.y),q.wall?.1:max(.4,b.max.z-b.min.z));q.area.position.set((b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,q.wall?.05:(b.min.z+b.max.z)/2)
  q.g.position.copy(at);q.g.scale.setScalar(s)
 }
 // Where a thing stands, from its saved row.
 function lay(q){
  const [,i,x,p]=q.v;q.i=i;q.x=x/100;q.p=p/100;q.on=0
  if(small.has(q.id))for(const s of items)if(s!==q&&s.i===i&&tops[s.id]&&under(s,q.x,q.p))q.on=max(q.on,tops[s.id])
  q.g.position.set(q.x,floorY[i]+.03+(q.wall?q.p:q.on)+q.lift,q.wall?-1.68:q.p)
  if(q.pet)Object.assign(q.pet,{x:q.x,z:q.p,way:null,next:t+2+random()*4})
 }
 const under=(s,x,z)=>x>s.x+s.box[0]&&x<s.x+s.box[1]&&z>s.p+s.box[4]&&z<s.p+s.box[5]
 const settleTops=()=>{for(const q of items)if(small.has(q.id))lay(q)}
 function walls(){
  clear(shell);shell=group(casework);lampSet=[]
  const {wall,floor,light}=home.plan,o=group(shell),shade=new T.Color(wall),dim='#'+shade.clone().multiplyScalar(.72).getHexString(),lamp=roomLights[light]
  const {roof:top,paint:skin}=home.look
  for(const i of [0,1]){
   const y=floorY[i]
   box(o,wood,0,y-.12,0,9.1,.24,4.3)
   box(o,metal,0,y-.02,2.17,9.1,.06,.05)
   if(floor==='wood'||floor==='dark')rows(16,(j,k)=>box(o,(floor==='wood'?['#d98e57','#cf7f4b','#e09b63']:['#6e4236','#7b4b3b','#643b31'])[j%3],k*.55,y+.012,0,.542,.03,4.25))
   else if(floor==='tile')rows(16,(j,k)=>rows(8,(n,q)=>box(o,(j+n)%2?'#f0dcb6':'#4d8587',k*.55,y+.012,q*.53,.53,.03,.51)))
   else if(floor==='mat')rows(5,(j,k)=>rows(2,(n,q)=>{box(o,'#5f7a4c',k*1.76,y+.008,q*2.12,1.74,.025,2.1);box(o,(j+n)%2?'#d9c98d':'#cfbd7d',k*1.76,y+.014,q*2.12,1.6,.03,2.04)}))
   else rows(12,(j,k)=>rows(6,(n,q)=>box(o,['#8d8a8a','#9b9793','#7f8084'][(j*2+n)%3],k*.735+(n%2?.1:-.1),y+.012,q*.71,.7,.03,.68,.02)))
   box(o,wall,0,y+H/2,-1.86,8.9,H,.16)
   rows(23,(j,k)=>box(o,dim,k*.38,y+.52,-1.765,.34,.96,.03))
   box(o,cream,0,y+1.04,-1.745,8.75,.08,.07);box(o,cream,0,y+.08,-1.745,8.75,.13,.07);box(o,cream,0,y+H-.2,-1.745,8.75,.1,.08)
   for(const s of [-1,1]){box(o,dim,s*4.47,y+H/2,0,.16,H,3.9);box(o,skin,s*4.47,y+H/2,2.02,.22,H,.2);box(o,cream,s*4.47,y+H/2,2.14,.08,H,.05)}
   for(const s of [-1,1]){tube(shell,metal,s*1.5,y+H-.35,.5,.014,.6);if(home.plan.lamp===0)tube(shell,skin,s*1.5,y+H-.68,.5,.27,.17,.1);else if(home.plan.lamp===1)ball(shell,hot(lamp,.95),s*1.5,y+H-.8,.5,.21,.19,.21);else{tube(shell,skin,s*1.5,y+H-.7,.5,.2,.2,.2);ring(shell,metal,s*1.5,y+H-.79,.5,.2,.018,true)}const b=ball(shell,hot(lamp,1.7),s*1.5,y+H-.79,.5,.1);const halo=put(shell,new T.Sprite(new T.SpriteMaterial({map:bloomMap,color:lamp,blending:T.AdditiveBlending,opacity:.55,depthWrite:false})),s*1.5,y+H-.8,.6);halo.scale.setScalar(1.7);lampSet.push(halo)}
   put(shell,new T.PointLight(lamp,9,7.5,1.5),0,y+2.75,1.15)
  }
  // The ladder joins the floors, against the left wall.
  for(const s of [-1,1])box(o,maple,ladder[0]+s*.17,H/2+.35,ladder[1],.06,H+.9,.06)
  for(let j=0;j<11;j++)box(o,maple,ladder[0],.3+j*.36,ladder[1],.34,.05,.07)
  box(o,'#2c1b22',ladder[0]+.02,H+.035,ladder[1]+.1,.56,.03,.8)
  // Their own roof, in their own colours, with a lit attic window.
  const y=2*H;box(o,cream,0,y+.02,0,9.5,.16,4.5)
  const gable=new T.Shape();gable.moveTo(-4.6,0);gable.lineTo(4.6,0);gable.lineTo(0,1.95);gable.closePath()
  geo(o,new T.ExtrudeGeometry(gable,{depth:.2,bevelEnabled:false}),skin,0,y+.1,1.85)
  for(const s of [-1,1]){const r=box(o,top,s*2.42,y+1.12,0,5.35,.2,4.75);r.rotation.z=-s*.4;for(const e of [0])box(o,cream,s*2.42,y+1.12,2.4,5.35,.24,.06).rotation.z=-s*.4}
  tube(o,cream,0,y+.93,2.07,.5,.08,.5,28).rotation.x=PI/2
  const pane=tube(shell,hot(lamp,1.15),0,y+.93,2.11,.4,.04);pane.rotation.x=PI/2
  box(o,cream,0,y+.93,2.15,.05,.82,.03);box(o,cream,0,y+.93,2.15,.82,.05,.03)
  box(o,'#8a3f35',2.6,y+1.75,-.7,.6,1.5,.6);box(o,cream,2.6,y+2.5,-.7,.75,.12,.75)
  // A little garden along the front.
  box(o,'#54784d',0,-.36,.35,11,.28,6);rows(5,(j,k)=>tube(o,'#d9c9a6',-3.55+.16*sin(j*3),-.2,2.45+j*.2,.24,.04))
  for(const x of [-4.95,4.95])potplant(o,x,-.2,1.9,1.15)
  for(let j=0;j<16;j++){const x=-4.6+j*.6;if(abs(x+3.55)<.5)continue;ball(o,leafy,x,-.12,2.75+.12*sin(j*2),.2,.17,.18,true);if(j%2)ball(o,[rose,cream,'#f2a93c'][j%3],x+.05,.05,2.85,.06)}
  kit.fuse(o,paint)
 }
 function resident(key,x){
  const c=guestKey.get(key);if(!c)return null
  const h=person(casework,c.look,undefined,c.features);h.obj.scale.multiplyScalar(1)
  return {c,h,key,spot:null,x,z:1.42,i:0,yaw:.1,way:[],dist:0,act:'idle',from:t,next:t+9}
 }
 // Somewhere clear to stand by a thing. The very front of each floor is always kept free.
 const lane=1.85,blocked=(i,x,z,r=.24,but)=>items.some(q=>q!==but&&q.i===i&&!q.wall&&!flat(q.id)&&!roams(q.id)&&x>q.x+q.box[0]-r&&x<q.x+q.box[1]+r&&z>q.p+q.box[4]-r&&z<q.p+q.box[5]+r)
 function stand(q){
  if(!q)return {i:0,x:.2,z:1.5}
  const wide=q.box[1]-q.box[0]>1.8,first=wide?(q.x<0?1.15:-1.15):.85
  for(const z of [wide?1.28:1.5,1.6])for(const d of [first,-first,0,first*1.7,-first*1.7]){const x=q.x+d;if(abs(x)<4&&!blocked(q.i,x,z))return {i:q.i,x,z}}
  return {i:q.i,x:max(-3.6,min(4,q.x+first)),z:lane}
 }
 const visits=()=>items.filter(q=>!q.wall&&!flat(q.id)&&!small.has(q.id))
 function send(g,q){
  const to=stand(q),other=guests.find(o=>o!==g),aim=other&&(other.way.length?other.way.at(-1):other)
  // Two people at one place stand side by side.
  if(aim&&aim.i===to.i&&abs(aim.x-to.x)<.85)to.x=max(-3.7,min(4.1,aim.x+(to.x<=aim.x?-.95:.95)))
  g.spot=q;g.next=t+12+random()*9
  if(paused||reduced){Object.assign(g,to,{way:[]});return}
  const walk=(i,a,b)=>abs(a.x-b.x)<.3?[b]:[{i,x:a.x,z:lane},{i,x:b.x,z:lane},b]
  const foot=ladder[1]+.32,low={x:-3.95,z:1.2}
  g.way=g.i===to.i?walk(g.i,g,to):[...walk(g.i,g,{i:g.i,...low}),{i:g.i,x:ladder[0],z:foot},{i:to.i,climb:true},{i:to.i,...low},...walk(to.i,low,to)]
 }
 function stepPerson(g,dt){
  const h=g.h;h.obj.visible=!editing;if(h.shadow)h.shadow.visible=!editing;if(editing)return
  let n=g.way[0]
  if(n){
   if(n.climb){
    const y0=floorY[g.i],y1=floorY[n.i],dir=Math.sign(y1-y0);g.up=(g.up??0)+dt*1.7
    const y=y0+dir*min(g.up,abs(y1-y0));pose(h,t,'walk',g.x,y+.05,g.z,PI,g.up*1.2)
    if(g.up>=abs(y1-y0)){g.i=n.i;delete g.up;g.way.shift()}
    return
   }
   const dx=n.x-g.x,dz=n.z-g.z,d=Math.hypot(dx,dz),s=dt*1.75
   if(d>s){g.x+=dx/d*s;g.z+=dz/d*s;g.dist+=s;g.yaw=Math.atan2(dx,dz);pose(h,t,'walk',g.x,floorY[g.i]+.05,g.z,g.yaw,g.dist);return}
   g.x=n.x;g.z=n.z;g.way.shift();g.since=t
   if(g.way.length)return
  }
  const other=guests.find(q=>q!==g),near=other&&!other.way.length&&other.i===g.i&&abs(other.x-g.x)<1.35
  let act=pets.has(g.spot?.id)?'wave':acts[g.spot?.id]||'idle',yaw=clamp(.5+((g.spot?.x??0)-g.x)*.12)*.8-.4
  if(real-enteredAt<4.2&&g.host&&other)act='wave'
  else if(near){const mine=Math.floor(t/3.4)%2===(g.host?0:1);if(act==='chat'||act==='idle'||act==='wave'||act==='read'||act==='listen')act=mine?'chat':'idle';yaw=(other.x>g.x?1:-1)*.85}
  if(g.host&&!g.leaving&&t>g.next&&!paused){const all=visits().filter(q=>q!==g.spot);if(all.length)send(g,all[Math.floor(random()*all.length)]);else g.next=t+9}
  g.yaw+=Math.atan2(sin(yaw-g.yaw),cos(yaw-g.yaw))*min(1,dt*6)
  pose(h,t,act,g.x,floorY[g.i]+.05,g.z,g.yaw)
 }
 // Pets potter about near where their owner put them, and never through the furniture.
 function stepPet(q,dt){
  const a=q.pet||={x:q.x,z:q.p,yaw:q.r*PI/4,next:t+1+random()*5,way:null}
  if(editing||reduced||paused){if(editing&&(a.x!==q.x||a.z!==q.p||a.way)){Object.assign(a,{x:q.x,z:q.p,way:null,yaw:q.r*PI/4});q.g.position.set(q.x,floorY[q.i]+.03+q.lift,q.p);q.turn.rotation.y=q.r*PI/4}return q.tick?.(t,false)}
  if(!a.way&&t>a.next){
   for(let k=0;k<7&&!a.way;k++){
    const x=max(-3.6,min(4.1,q.x+(random()-.5)*3.6)),z=max(-1.2,min(1.75,q.p+(random()-.5)*1.8));let ok=Math.hypot(x-a.x,z-a.z)>.5
    for(let f=.2;f<=1&&ok;f+=.2)ok=!blocked(q.i,mix(a.x,x,f),mix(a.z,z,f),.16,q)
    if(ok)a.way={x,z}
   }
   a.next=t+3+random()*7
  }
  let walk=false
  if(a.way){
   const dx=a.way.x-a.x,dz=a.way.z-a.z,d=Math.hypot(dx,dz),s=dt*(q.id==='tortoise'?.16:q.id==='hedgehog'?.35:.75),to=Math.atan2(dx,dz)
   if(d<=s){a.way=null;a.next=t+3+random()*8}
   else{const off=Math.atan2(sin(to-a.yaw),cos(to-a.yaw));a.yaw+=off*min(1,dt*7);if(abs(off)<.7){a.x+=dx/d*s;a.z+=dz/d*s;walk=true}}
  }else{const to=.35,off=Math.atan2(sin(to-a.yaw),cos(to-a.yaw));if(abs(off)>1.2)a.yaw+=off*min(1,dt*1.6)}
  q.g.position.set(a.x,floorY[q.i]+.03,a.z);q.turn.rotation.y=a.yaw;q.tick?.(t,walk)
 }
 // A little love for whoever gets stroked.
 let hearts=[],heartMap
 function love(q){
  if(!heartMap){const c=document.createElement('canvas');c.width=c.height=64;const k=c.getContext('2d');k.fillStyle='#ff6f88';k.beginPath();k.moveTo(32,56);k.bezierCurveTo(-8,28,8,2,32,20);k.bezierCurveTo(56,2,72,28,32,56);k.fill();heartMap=texture(c)}
  const p=q.g.position
  for(let i=0;i<3;i++){const s=put(casework,new T.Sprite(new T.SpriteMaterial({map:heartMap.clone(),transparent:true,depthTest:false})),p.x,p.y+q.box[3],p.z+.3);hearts.push({s,x:p.x+(i-1)*.16,y:p.y+q.box[3]+.05,at:real+i*.16})}
 }
 function stepHearts(){hearts=hearts.filter(h=>{const f=(real-h.at)/1.3;h.s.visible=f>0;if(f>=1){h.s.material.map.dispose();h.s.material.dispose();h.s.removeFromParent();return false}if(f>0){h.s.position.set(h.x+.07*sin(f*7),h.y+.75*f,h.s.position.z);h.s.scale.setScalar(.24*min(1,f*6)*(1-.4*f));h.s.material.opacity=1-f*f}return true})}
 function build(){
  home.plan=planOf();items=[];hearts=[];shell=null;guests=[];marker=null
  walls();for(const v of home.plan.things)items.push(furnish([...v]));settleTops()
  const best=visits().find(q=>q.box[1]-q.box[0]>1.8&&q.i===0)||visits()[0]||null
  const host=resident(home.key,0);if(host){host.host=true;host.spot=best;Object.assign(host,stand(best));guests.push(host)}
  if(me&&me!==home.key){const g=resident(me,0);if(g){Object.assign(g,{x:-4.05,z:1.6});guests.push(g);send(g,visits().find(q=>q!==best&&q.i===0)||best)}}
  before=t
 }
 let before=0
 function step(){
  if(!home)return
  const dt=max(0,min(.1,t-before));before=t
  for(const g of guests)stepPerson(g,dt)
  for(const q of items){
   if(roams(q.id))stepPet(q,dt);else q.tick?.(t)
   const a=real-q.bounce;q.g.scale.setScalar(!reduced&&a<.7?1+.09*sin(a*18)*Math.exp(-a*5):1)
  }
  stepHearts();mark()
 }
 function frame(){
  if(editing)shoot()
  camera.clearViewOffset()
  // The whole home fits, whatever the shape of the map.
  const wide=innerWidth>760,age=reduced?9:real-enteredAt,under=((editing?tray:bar).offsetHeight+10)/max(1,$('stage').clientHeight),size=max(wide?10.7:9.85,wide?11.7*1.5/heightScale:editing?7.7*1.5/heightScale/max(.3,1-under):0)*(1+.16*(1-curve(age/.7))),shift=wide&&editing?size*broad*.5*min(.5,344/max(1,$('stage').clientWidth)):0
  const tall=size*heightScale*2/3,mid=wide?(editing?4.15:3.95):min(3.75,tall*(.5-under)-(editing?.6:.35))
  Object.assign(camera,{left:-size*broad/2,right:size*broad/2,top:size*heightScale/3,bottom:-size*heightScale/3})
  uniforms.detail.value=reduced?1:curve(age/.476)
  camera.position.set(shift+5.5,mid+5.4,25);camera.lookAt(shift,mid,0)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  updateRooms(t,1,room)
 }
 const ray=new T.Raycaster()
 const aimAt=(x,y)=>ray.setFromCamera({x:x*2-1,y:1-y*2},camera)
 const centre=q=>coords(q.area.getWorldPosition(V()),camera)
 function found(x,y,near=0){
  aimAt(x,y)
  if(!editing){
   const g=guests.map(q=>[q,coords(q.h.anchor.getWorldPosition(V()),camera)]).filter(([,[u,v]])=>abs(u-x)*canvas.clientWidth<24&&abs(v-y)*canvas.clientHeight<44)[0]
   if(g)return {person:g[0]}
  }
  // A rug is only picked when nothing stands on it there.
  const hits=ray.intersectObjects(items.map(q=>q.area),false).map(h=>h.object.userData.item),hit=hits.find(q=>!flat(q.id))||hits[0]
  if(hit&&(!near||!flat(hit.id)))return {item:hit}
  // Fingers are bigger than teacups.
  const by=near?items.filter(q=>!flat(q.id)).map(q=>{const [u,v]=centre(q);return [Math.hypot((u-x)*canvas.clientWidth,(v-y)*canvas.clientHeight),q]}).sort((a,b)=>a[0]-b[0])[0]:null
  return by&&by[0]<near?{item:by[1]}:hit?{item:hit}:{}
 }
 function tap(x,y){
  if(editing)return
  const f=found(x,y,matchMedia('(pointer:coarse)').matches?22:0)
  if(f.person)return openActorProfile(f.person.c)
  const q=f.item;if(!q)return
  q.bounce=real;window.impact?.()
  if(pets.has(q.id))love(q)
  const g=guests.find(q=>q.key===me);if(g&&!q.wall&&!flat(q.id))send(g,q)
 }
 // ---- Decorating. Drag a picture off the shelf into the house, drag anything to move
 // it, tap to pick it up or turn it, and drop it back on the shelf to put it away. ----
 let items=[],chosen=null,drag=null,shelf=0,past=[],marker=null,touched=0,asked=false,hinted=false,lastFloor=0
 const phone=()=>innerWidth<=760
 const rowsOf=()=>items.map(q=>[...q.v])
 function remember(){past.push(JSON.stringify(draft));if(past.length>60)past.shift();touched++;asked=false}
 function store(){delete draft.pieces;draft.things=rowsOf();home.plan=planOf();drawEnd()}
 function limits(q){
  const [a,b,lo,hi,c,d]=q.box,fit=(v,l,h)=>l>h?(l+h)/2:max(l,min(h,v)),round=(v,s)=>Math.round(v/s)*s
  const left=flat(q.id)?-4.25:q.wall?-3.75:-3.85
  q.p=q.wall?fit(round(q.p,.05),.2-lo,max(.2-lo,H-.82-hi)):fit(round(q.p,.05),-1.74-c,(flat(q.id)?2.1:1.62)-d)
  // The right wall hides more of the room the further back something stands.
  q.x=fit(round(q.x,.05),left-a,(flat(q.id)?4.36:min(4.3,3.86+.22*(q.wall?-1.68:q.p+(c+d)/2)))-b)
  q.v=[q.id,q.i,Math.round(q.x*100),Math.round(q.p*100),q.r]
 }
 // Furniture steps in front of what is already there instead of sinking into it. If
 // there is no room at all it may overlap: nobody is ever told no.
 const solid=q=>!q.wall&&!flat(q.id)&&!small.has(q.id)
 const clash=(q,o)=>min(q.x+q.box[1],o.x+o.box[1])-max(q.x+q.box[0],o.x+o.box[0])>.08&&min(q.p+q.box[5],o.p+o.box[5])-max(q.p+q.box[4],o.p+o.box[4])>.08
 function clearOf(q){
  if(!solid(q))return
  const near=items.filter(o=>o!==q&&o.i===q.i&&solid(o)),free=()=>!near.some(o=>clash(q,o)),was=q.p;if(free())return
  const tries=near.filter(o=>min(q.x+q.box[1],o.x+o.box[1])-max(q.x+q.box[0],o.x+o.box[0])>.08).flatMap(o=>[o.p+o.box[5]-q.box[4],o.p+o.box[4]-q.box[5]]).sort((a,b)=>abs(a-was)-abs(b-was))
  for(const p of tries){q.p=p;limits(q);if(abs(q.p-p)<.05&&free())return}
  q.p=was;limits(q)
 }
 const spotOn=(n,c)=>{const p=new T.Plane(n,-c),v=V();return ray.ray.intersectPlane(p,v)}
 // Turns a place on the screen into a place in the house.
 function moveTo(q,x,y){
  aimAt(x,y);const mid=spotOn(V(0,0,1),q.wall?-1.68:0);if(!mid)return
  if(q.wall){q.i=mid.y>H?1:0;q.x=mid.x-(q.box[0]+q.box[1])/2;q.p=mid.y-floorY[q.i]-.03-(q.box[2]+q.box[3])/2}
  else{
   q.i=mid.y>H-.5?1:0;let on=null
   if(small.has(q.id))for(const s of items)if(s!==q&&tops[s.id]){const v=spotOn(Y,floorY[s.i]+tops[s.id]);if(v&&under(s,v.x,v.z)&&(!on||v.z>on.z)){on=v;q.i=s.i}}
   const v=on||spotOn(Y,floorY[q.i]+.03);if(!v)return
   q.x=v.x;q.p=v.z
  }
  limits(q);clearOf(q);lastFloor=q.i;lay(q)
 }
 const baseOf=q=>coords(q.wall?q.area.getWorldPosition(V()):q.g.localToWorld(V(0,0,0)),camera)
 const within=(e,n)=>{const r=n.getBoundingClientRect();return e.clientX>=r.x&&e.clientX<=r.right&&e.clientY>=r.y&&e.clientY<=r.bottom}
 function pick(q){chosen=q;if(q){q.bounce=real;lastFloor=q.i}drawTools()}
 function lift(q){for(const o of items)o.lift=0;if(q){q.lift=reduced?0:q.wall?0:.1;drag.riders=riding(q).map(s=>[s,s.x-q.x,s.p-q.p])}}
 function carry(q){for(const [s,dx,dz] of drag?.riders||[]){s.i=q.i;s.x=q.x+dx;s.p=q.p+dz;s.v=[s.id,s.i,Math.round(s.x*100),Math.round(s.p*100),s.r];lay(s)}}
 function drop(){
  const d=drag;drag=null;tray.classList.remove('bin');ghost.hidden=true
  if(!d)return
  for(const o of items)o.lift=0
  if(d.item){
   if(d.away){for(const o of [d.item,...(d.riders||[]).map(s=>s[0])]){const i=items.indexOf(o);if(i>=0){clear(o.g);items.splice(i,1)}}d.riders=[];if(chosen===d.item)chosen=null;if(d.fresh&&!d.placed){past.pop();touched--;settleTops();return store(),drawTools()}}
   else{lay(d.item);d.item.bounce=real;window.impact?.();chosen=d.item}
   for(const [s] of d.riders||[])lay(s);settleTops();store()
  }
  hinted=true;drawTools()
 }
 function cancelDrag(){if(!drag)return;const moved=drag.item&&drag.moving;drag=null;tray.classList.remove('bin');ghost.hidden=true;for(const o of items)o.lift=0;if(moved)undo();else drawTools()}
 function create(id,i,x,p){
  if(items.length>=roomMost){say('Your home is full. Put something away first.');return null}
  const q=furnish([id,i,Math.round(x*100),Math.round(p*100),roams(id)?1:0]);items.push(q);return q
 }
 // Which bits of the back wall furniture or a lamp hides from where we look, in quarter-metre squares.
 function hiddenWall(i){
  const out=[],from=camera.getWorldPosition(V()),things=items.filter(q=>q.i===i&&!q.wall&&!flat(q.id)&&!roams(q.id)).map(q=>q.turn),size=casework.getWorldScale(V()).x
  casework.updateWorldMatrix(true,true);const lamps=[-1.5,1.5].map(x=>new T.Sphere(casework.localToWorld(V(x,floorY[i]+H-.72,.5)),.28*size))
  for(let x=-4.25;x<4.4;x+=.25)for(let y=.95;y<H;y+=.25){
   const to=casework.localToWorld(V(x,floorY[i]+y,-1.62)),far=to.distanceTo(from);ray.set(from,to.sub(from).normalize());ray.camera=camera;ray.far=far-.05
   if(lamps.some(l=>ray.ray.intersectsSphere(l))||ray.intersectObjects(things,true).some(h=>h.object.isMesh&&!h.object.material.transparent))out.push([x-.125,x+.125,y-.155,y+.095])
  }
  ray.far=Infinity;return out
 }
 const airy=new Set(['lights','bunting'])
 // Tapping a picture instead of dragging it finds the clearest place by itself.
 function add(id){
  remember();const q=create(id,lastFloor,0,onWall(id)?0:-.6);if(!q){past.pop();touched--;return}
  let best=null
  for(const i of [lastFloor,1-lastFloor]){if(best&&best[0]<.6)break;const hidden=q.wall?hiddenWall(i):[];for(const p of q.wall?[0,.2,.4,-.2,-.4,-.6]:flat(id)?[.85,.4]:[-.7,.2,.9])for(let x=-3.4;x<4;x+=.4){
   Object.assign(q,{i,x,p});limits(q);let bad=(i===lastFloor?0:.6)+abs(q.x)*.01+(q.wall||flat(id)?0:max(0,p+.7)*.25)
   for(const o of items)if(o!==q&&o.i===i&&o.wall===q.wall&&flat(o.id)===flat(id)){
    const w=min(q.x+q.box[1],o.x+o.box[1])-max(q.x+q.box[0],o.x+o.box[0]),d=q.wall?min(q.p+q.box[3],o.p+o.box[3])-max(q.p+q.box[2],o.p+o.box[2]):min(q.p+q.box[5],o.p+o.box[5])-max(q.p+q.box[4],o.p+o.box[4])
    if(w>0&&d>0)bad+=q.wall?(w*d+.05)*(airy.has(o.id)||airy.has(id)?.2:3):w*d+.05
   }
   for(const [a,b,lo,hi] of hidden){
    const w=min(q.x+q.box[1],b)-max(q.x+q.box[0],a),d=min(q.p+q.box[3],hi)-max(q.p+q.box[2],lo)
    if(w>0&&d>0)bad+=3*w*d
   }
   if(!best||bad<best[0]-.001)best=[bad,[...q.v]]
  }}
  q.v=best[1];lay(q);store();hinted=true;pick(q);window.impact?.()
 }
 function turn(q=chosen){if(!q||q.wall)return;remember();turnTo(q,(q.r+1)%8);limits(q);if(q.pet)q.pet.yaw=q.r*PI/4;lay(q);settleTops();store();q.bounce=real;window.impact?.();drawTools()}
 const riding=q=>tops[q.id]?items.filter(s=>small.has(s.id)&&s.i===q.i&&s.on&&under(q,s.x,s.p)):[]
 function putAway(q=chosen){if(!q)return;remember();for(const o of [...riding(q),q]){clear(o.g);items.splice(items.indexOf(o),1)};settleTops();store();chosen=null;drawTools()}
 function copy(q=chosen){
  if(!q)return;remember();const n=create(q.id,q.i,q.x,q.p);if(!n){past.pop();touched--;return}
  turnTo(n,q.r);n.i=q.i;const w=min(1.2,max(.5,q.box[1]-q.box[0]));n.x=q.x+(q.x+q.box[1]+w>4.3?-w:w);n.p=q.p;limits(n);lay(n);store();pick(n)
 }
 function nudge(dx,dp){const q=chosen;if(!q)return;remember();q.x+=dx;q.p+=dp;if(q.wall&&dp>0&&q.p+q.box[3]>H-.3&&!q.i){q.i=1;q.p=.2-q.box[2]}else if(q.wall&&dp<0&&q.p+q.box[2]<.15&&q.i){q.i=0;q.p=9}limits(q);lay(q);settleTops();store()}
 function undo(){if(!past.length)return;draft=JSON.parse(past.pop());touched=max(0,touched-1);refresh();chosen=null;asked=false;drawTray()}
 canvas.addEventListener('pointerdown',e=>{
  if(!editing)return
  e.stopImmediatePropagation();e.preventDefault();if(drag||e.button)return
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.x)/r.width,y=(e.clientY-r.y)/r.height,q=found(x,y,e.pointerType==='mouse'?0:24).item
  asked=false
  if(!q){pick(null);return}
  canvas.setPointerCapture(e.pointerId);const [u,v]=baseOf(q)
  drag={id:e.pointerId,item:q,x:e.clientX,y:e.clientY,du:u-x,dv:v-y,was:chosen===q,from:[q.i,q.x,q.p],shelf:false};pick(q)
 },true)
 function track(e){
  if(!drag||e.pointerId!==drag.id)return
  const r=canvas.getBoundingClientRect(),d=drag
  if(!d.moving){
   const dx=e.clientX-d.x,dy=e.clientY-d.y,far=Math.hypot(dx,dy)
   if(far<(e.pointerType==='mouse'?4:8))return
   if(d.shelf&&e.pointerType!=='mouse'&&(phone()?abs(dy)<abs(dx):abs(dx)<abs(dy)))return
   remember();d.moving=true;note.hidden=true;d.tile&&(d.tile.dataset.dragged='1')
   if(!d.shelf){lift(d.item);tray.classList.add('bin')}
   else if(items.length>=roomMost){past.pop();touched--;drag=null;return say('Your home is full. Put something away first.')}
   drawTools()
  }
  const over=within(e,tray),x=(e.clientX-r.x)/r.width,y=(e.clientY-r.y)/r.height
  if(d.shelf&&!d.item){
   ghost.hidden=!over;ghost.style.left=e.clientX-$('stage').getBoundingClientRect().x+'px';ghost.style.top=e.clientY-$('stage').getBoundingClientRect().y+'px'
   if(over)return
   d.item=create(d.kind,lastFloor,0,0);d.fresh=true;if(!d.item)return void(drag=null)
   lift(d.item);chosen=d.item
   // The picture is held by its middle, so the thing is too.
   const [bu,bv]=baseOf(d.item),[cu,cv]=centre(d.item);d.du=bu-cu;d.dv=bv-cv;ghost.hidden=true
  }
  d.away=over;if(over)tray.classList.add('bin');else if(d.fresh)tray.classList.remove('bin');tray.classList.toggle('over',over);d.item.g.visible=!over;if(over){ghost.replaceChildren(face(d.item.id));ghost.hidden=false;ghost.style.left=e.clientX-$('stage').getBoundingClientRect().x+'px';ghost.style.top=e.clientY-$('stage').getBoundingClientRect().y+'px';for(const [s] of d.riders||[])s.g.visible=false;return}
  for(const [s] of d.riders||[])s.g.visible=true
  ghost.hidden=true
  if(!over)d.placed=true
  moveTo(d.item,x+d.du,y+d.dv);carry(d.item)
 }
 function letGo(e){
  if(!drag||e.pointerId!==drag.id)return
  const d=drag;tray.classList.remove('over')
  if(!d.moving){drag=null;if(!d.shelf&&d.was)turn(d.item);else drawTools();return}
  if(d.item)d.item.g.visible=true
  if(d.shelf&&!d.item){past.pop();touched--;drag=null;ghost.hidden=true;return}
  drop()
 }
 canvas.addEventListener('pointermove',e=>{if(!editing)return;e.stopImmediatePropagation();if(drag)return track(e);if(e.pointerType==='mouse'){const r=canvas.getBoundingClientRect();canvas.style.cursor=found((e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height).item?'grab':'default'}},true)
 for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{if(!editing&&!drag)return;if(n!=='lostpointercapture')e.stopImmediatePropagation();if(n==='pointercancel')cancelDrag();else letGo(e)},true)
 addEventListener('keydown',e=>{
  if(!editing||e.target.closest?.('input,textarea,select'))return
  const k=e.key,move={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,chosen?.wall?.2:-.2],ArrowDown:[0,chosen?.wall?-.2:.2]}[k]
  if((e.metaKey||e.ctrlKey)&&k.toLowerCase()==='z')undo()
  else if(e.metaKey||e.ctrlKey||e.altKey)return
  else if(k==='Escape'){if(drag)cancelDrag();else if(chosen)pick(null);else cancel()}
  else if(!chosen)return
  else if(move)nudge(...move)
  else if(k==='r'||k==='R')turn()
  else if(k==='Delete'||k==='Backspace')putAway()
  else return
  e.preventDefault();e.stopImmediatePropagation()
 },true)
 // A gold outline shows what is picked up and where it will stand.
 function mark(){
  if(!editing||!chosen||!items.includes(chosen)){if(marker)marker.visible=false;return}
  if(!marker){marker=group(casework);marker.userData.sides=[0,1,2,3].map(()=>{const m=geo(marker,unitCube,gleam,0,0,0);m.castShadow=m.receiveShadow=false;return m})}
  const q=chosen,[a,b,lo,hi,c,d]=q.box,k=.09,s=marker.userData.sides;marker.visible=q.g.visible;for(const m of s){m.material=q.wall?seen:gleam;m.renderOrder=q.wall?9:0}
  if(q.wall){marker.position.set(q.x+(a+b)/2,floorY[q.i]+.03+q.p+(lo+hi)/2,-1.6);const w=b-a+.16,h=hi-lo+.16;for(const i of [0,1]){s[i].position.set(0,(i-.5)*h,0);s[i].scale.set(w+.05,.05,.03);s[i+2].position.set((i-.5)*w,0,0);s[i+2].scale.set(.05,h,.03)}}
  else{marker.position.set(q.x+(a+b)/2,floorY[q.i]+.075+q.on,q.p+(c+d)/2);const w=b-a+k,h=d-c+k;for(const i of [0,1]){s[i].position.set(0,0,(i-.5)*h);s[i].scale.set(w+.05,.02,.07);s[i+2].position.set((i-.5)*w,0,0);s[i+2].scale.set(.05,.02,h)}}
 }
 // Every picture on the shelf is the real thing, photographed once.
 const faces=new Map(),wanted=[]
 let darkroom,eye
 function shoot(){
  if(!wanted.length)return
  if(!darkroom){darkroom=new T.Scene();eye=new T.OrthographicCamera(-1,1,1,-1,.1,60);darkroom.add(new T.HemisphereLight('#fff6e6','#8d7f8f',2.1));const l=new T.DirectionalLight('#fff1d8',2.6);l.position.set(3,6,7);darkroom.add(l)}
  const px=min(168,canvas.width,canvas.height),old=renderer.getViewport(new T.Vector4()),colour=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),target=renderer.getRenderTarget(),auto=renderer.autoClear,ratio=renderer.getPixelRatio()
  renderer.setRenderTarget(null);renderer.autoClear=true;renderer.setClearColor('#1b4a55',1);renderer.setViewport(0,0,px/ratio,px/ratio)
  for(let n=0;n<3&&wanted.length;n++){
   const id=wanted.shift(),m=model(id,darkroom);m.tick?.(1.1,false);if(roams(id))m.turn.rotation.y=.7
   const b=measure(m.turn),c=b.getCenter(V()),s=b.getSize(V()),half=max(s.x*.98+s.z*.3,s.y+s.z*.42,.5)*.56
   Object.assign(eye,{left:-half,right:half,top:half,bottom:-half});eye.position.set(c.x+5,c.y+7.5,c.z+16);eye.lookAt(c);eye.updateProjectionMatrix();eye.updateMatrixWorld()
   renderer.render(darkroom,eye);const f=faces.get(id);f.width=f.height=px;f.getContext('2d').drawImage(canvas,0,canvas.height-px,px,px,0,0,px,px)
   for(const o of document.querySelectorAll('canvas[data-face="'+id+'"]'))show(o,f)
   clear(m.g)
  }
  renderer.setViewport(old);renderer.setClearColor(colour,alpha);renderer.setRenderTarget(target);renderer.autoClear=auto
 }
 const show=(o,f)=>{o.width=f.width;o.height=f.height;if(f.width>1)o.getContext('2d').drawImage(f,0,0)}
 function face(id){
  const o=document.createElement('canvas');o.width=o.height=1;o.dataset.face=id;o.setAttribute('aria-hidden','true')
  // What is in the picture depends on this home: its rug colours and its interests.
  if(!faces.has(id)){const f=document.createElement('canvas');f.width=f.height=1;faces.set(id,f);wanted.push(id)}
  show(o,faces.get(id));return o
 }
 // The little bar under the room, and the decorating shelf.
 const css=document.createElement('style');css.textContent=`
 #homeBar{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:#0d2733ee;border:1px solid #b8d6cf44;border-radius:16px;padding:8px 10px 8px 16px;max-width:calc(100% - 20px);z-index:6}
 #homeBar b{font:italic 20px Georgia,serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #homeBar button,#homeTray .do button{background:#ffda8d;color:#102b30;border:0;border-radius:11px;font-weight:650;min-height:42px;padding:8px 14px;white-space:nowrap;font-size:14px}
 #homeTray{position:absolute;right:12px;top:12px;bottom:12px;width:332px;display:flex;flex-direction:column;background:#0d2733f7;border:1px solid #b8d6cf44;border-radius:18px;z-index:7;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
 #homeTray .tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:10px 10px 8px}
 #homeTray .tabs button{min-height:54px;border-radius:12px;background:none;border:0;color:#d9e8e2;font-size:12.5px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
 #homeTray .tabs i{font-style:normal;font-size:20px;line-height:1.1}#homeTray .tabs button[aria-pressed=true]{background:#24545f;color:#fff3d6}
 #homeTray .list{flex:1;min-height:0;overflow-y:auto;padding:4px 10px 12px;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:max-content;gap:8px;overscroll-behavior:contain;border-top:1px solid #b8d6cf22}
 #homeTray .tile{background:#1b4a55;border:2px solid transparent;border-radius:14px;padding:0 0 7px;font-size:12.5px;line-height:1.15;display:flex;flex-direction:column;align-items:center;gap:3px;overflow:hidden;cursor:grab;touch-action:pan-y;color:#fff3d6}
 #homeTray .tile canvas{width:100%;aspect-ratio:1;height:auto!important;border-radius:0;pointer-events:none;cursor:inherit;touch-action:inherit}#homeTray .tile:hover{border-color:#ffda8d88}
 #homeTray .looks{grid-template-columns:repeat(6,1fr);padding-top:12px}#homeTray .looks button{min-height:44px;border-radius:12px;background:#17404b;border:2px solid transparent;font-size:14px;padding:4px}#homeTray .looks button.word{grid-column:span 2}
 #homeTray .looks button[aria-pressed=true]{border-color:#ffda8d;box-shadow:inset 0 0 0 2px #0d2733}
 #homeTray .do{display:flex;gap:8px;padding:10px;border-top:1px solid #b8d6cf33}#homeTray .do button{flex:1}#homeTray .do button.quiet{background:#17404b;color:#fff3d6}#homeTray .do button.mini{flex:none;width:46px;padding:0;font-size:20px}#homeTray .do button:disabled{opacity:.4}
 #homeTray:after{content:'Put away';position:absolute;inset:0;display:none;align-items:flex-start;padding-top:18px;justify-content:center;font-size:19px;font-weight:650;background:#0d2733d9;color:#fff3d6;border:3px dashed #ffda8d88;border-radius:18px}#homeTray.bin:after{display:flex}#homeTray.over:after{background:#5b2a33ee;border-color:#ffda8d}
 #homeTools{position:absolute;z-index:6;display:flex;gap:4px;padding:4px;border-radius:15px;background:#0d2733f2;border:1px solid #ffda8d66;transform:translate(-50%,-100%)}
 #homeTools button{width:44px;height:44px;border-radius:11px;border:0;background:#17404b;color:#fff3d6;display:grid;place-items:center;padding:0}#homeTools button:hover{background:#24545f}#homeTray .floor.wood{background:repeating-linear-gradient(100deg,#d98e57 0 9px,#c97a47 9px 18px,#e09b63 18px 27px)}#homeTray .floor.dark{background:repeating-linear-gradient(100deg,#6e4236 0 9px,#5a3229 9px 18px,#7b4b3b 18px 27px)}#homeTray .floor.tile{background:repeating-conic-gradient(#f0dcb6 0 25%,#4d8587 0 50%) 0 0/20px 20px}#homeTray .floor.mat{background:repeating-linear-gradient(0deg,#d9c98d 0 3px,#c8b670 3px 5px)}#homeTray .floor.stone{background:repeating-linear-gradient(0deg,#5f5d5e 0 2px,#0000 2px 15px),repeating-linear-gradient(90deg,#6c6a6b 0 2px,#96928f 2px 19px)}
 #homeTray .lamp{background:radial-gradient(circle at 50% 62%,var(--glow),#17404b 78%) border-box!important}#homeTray .lamp svg{display:block;margin:auto;width:22px;height:22px;fill:#fff3d6;stroke:#102b30;stroke-width:1.5;stroke-linejoin:round}
 #homeTools svg,#homeTray .mini svg{display:block;margin:auto;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
 #homeGhost{position:absolute;z-index:9;width:84px;height:84px;margin:-42px;border-radius:16px;overflow:hidden;pointer-events:none;box-shadow:0 8px 24px #0008;opacity:.94}#homeGhost canvas{width:100%;height:100%!important;border-radius:0;aspect-ratio:1}
 #homeSay{position:absolute;left:14px;top:14px;z-index:6;max-width:min(340px,calc(100% - 28px));background:#0d2733ee;border:1px solid #b8d6cf44;border-radius:13px;padding:9px 13px;font-size:14px;pointer-events:none}
 @media(min-width:761px){#homeTray .looks button.word.wide{grid-column:span 3}#homeTray .looks button.lamp.first{grid-column-start:1}#homeTray .looks button.lamp+button.word.wide{grid-column:1/span 3}}
 @media(max-width:760px){#stage.choosing,#homeTray,#homeTray *{touch-action:pan-x}#homeTray{left:8px;right:8px;top:auto;bottom:8px;width:auto}#homeTray .tabs{display:flex;overflow:auto hidden;scrollbar-width:none;padding:7px 8px 5px;gap:3px}#homeTray .tabs button{flex:none;min-width:62px;min-height:48px;padding:3px 6px}#homeTray .list{flex:none;grid-template-columns:none;grid-auto-flow:column;grid-auto-rows:auto;grid-template-rows:112px;grid-auto-columns:86px;overflow:auto hidden;scrollbar-width:none;padding:8px 10px}#homeTray .tile{touch-action:pan-x;font-size:12.5px;padding-bottom:4px}#homeTray .tile canvas{aspect-ratio:auto;height:78px!important;object-fit:cover}#homeTray .looks{grid-template-rows:repeat(2,52px);grid-auto-columns:52px;padding-top:8px}#homeTray .looks button{min-height:0}#homeTray .do{padding:7px 8px}#homeBar b{font-size:18px}#homeSay{left:50%;transform:translateX(-50%);width:max-content;text-align:center}}
 html.embedded #stage.choosing canvas#art{height:max(var(--portrait-height),var(--decorating,0px))}
 #stage.choosing~*{visibility:hidden}#stage.choosing canvas#art{touch-action:none}
 #stage.atHome #mapTools,#stage.atHome #caption,#stage.atHome #card,#stage.atHome #quickTrip,#stage.atHome #pin,#stage.choosing #back{display:none!important}`
 document.head.append(css)
 const el=(tag,id,parent=$('stage'))=>{const n=document.createElement(tag);n.id=id;n.hidden=true;parent.append(n);return n}
 const bar=el('div','homeBar'),tools=el('div','homeTools'),tray=el('div','homeTray'),ghost=el('div','homeGhost'),note=el('div','homeSay')
 for(const [n,l] of [[tray,'Decorate your home'],[tools,'This thing']]){n.setAttribute('role','group');n.setAttribute('aria-label',l)}note.setAttribute('role','status')
 let saying=0
 function say(text,s=3.2){note.textContent=text;note.hidden=false;saying=real+s}
 const button=(p,text,act,o={})=>{const b=document.createElement('button');b.type='button';if(o.icon){const i=document.createElement('i');i.textContent=o.icon;i.setAttribute('aria-hidden','true');b.append(i)}b.append(text);b.onclick=act;if(o.label)b.setAttribute('aria-label',o.label);if(o.on!=null)b.setAttribute('aria-pressed',String(o.on));if(o.cls)b.className=o.cls;if(o.color)b.style.background=o.color;p.append(b);return b}
 const sign=(b,d)=>{b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';return b}
 const turnTool=sign(button(tools,'',()=>turn(),{label:'Turn'}),'M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5')
 sign(button(tools,'',()=>copy(),{label:'Add another'}),'M9 9h11v11H9zM5 15H4V4h11v1');sign(button(tools,'',()=>putAway(),{label:'Put away'}),'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5')
 function drawTools(){tools.hidden=!editing||!chosen||!!drag?.moving;turnTool.hidden=!!chosen?.wall}
 function drawBar(){
  bar.replaceChildren();const n=document.createElement('b');n.textContent=home.name;bar.append(n)
  if(home.key===me&&window.onRoomSave)button(bar,'Decorate',start)
 }
 function start(){
  draft=structuredClone(home.person.room||{});past=[];touched=0;asked=false;hinted=false;chosen=null;editing=true;shelf=0
  // While decorating on a phone the house may use the whole screen between the bars.
  let room=0;try{if(parent!==window)room=parent.innerHeight-148}catch{}
  document.documentElement.style.setProperty('--decorating',room+'px')
  for(const id of ['prints','barre','rugRound','rugStripe','rugRings'])faces.delete(id)
  for(const q of items)if(q.pet)q.pet.way=null
  drawTray();say('Drag something into your home',phone()?4:9)
 }
 function drawTray(){
  const was=tray.querySelector('.list'),same=was?.dataset.shelf===String(shelf)?[was.scrollTop,was.scrollLeft]:[0,0],slid=tray.querySelector('.tabs')?.scrollLeft||0
  tray.replaceChildren()
  const tabs=document.createElement('div');tabs.className='tabs';tray.append(tabs)
  const go=i=>()=>{shelf=i;chosen=null;drawTray()}
  roomShelf.forEach(([icon,name],i)=>button(tabs,name,go(i),{icon,on:shelf===i}));button(tabs,'Room',go(-1),{icon:'🏠',on:shelf===-1})
  tabs.scrollLeft=slid
  const list=document.createElement('div');list.className='list'+(shelf<0?' looks':'');list.dataset.shelf=shelf;tray.append(list)
  const p=home.plan
  if(shelf<0){
   roomWalls.forEach((c,i)=>button(list,'',()=>set({wall:c}),{color:c,on:p.wall===c,label:'Wall colour '+(i+1)}))
   for(const [id,n] of Object.entries(roomFloors))button(list,'',()=>set({floor:id}),{on:p.floor===id,cls:'floor '+id,label:n+' floor'}).title=n
   for(const [id,c] of Object.entries(roomLights))sign(button(list,'',()=>set({light:id}),{on:p.light===id,cls:id===Object.keys(roomLights)[0]?'lamp first':'lamp',label:'Lamp light: '+id}),'M8 4h8l4 9H4zM10 13a2 2 0 0 0 4 0').style.setProperty('--glow',c)
   button(list,'Surprise me',shuffle,{cls:'word wide'});button(list,'Empty it',()=>{remember();draft={...draft,things:[]};delete draft.pieces;refresh();chosen=null;drawTray()},{cls:'word wide'})
  }else for(const id of roomShelf[shelf][2]){
   const b=button(list,'',()=>{if(b.dataset.dragged)return void delete b.dataset.dragged;if(performance.now()-(b.added||-999)<450)return;b.added=performance.now();add(id)},{cls:'tile'}),n=document.createElement('span');n.textContent=roomThing(id)[1]
   b.append(face(id),n)
   b.onpointerdown=e=>{if(e.button||drag)return;delete b.dataset.dragged;drag={id:e.pointerId,shelf:true,kind:id,tile:b,x:e.clientX,y:e.clientY};ghost.replaceChildren(face(id));if(e.pointerType==='mouse')b.setPointerCapture(e.pointerId)}
   b.onpointermove=e=>{if(!b.hasPointerCapture(e.pointerId)&&drag?.moving)b.setPointerCapture(e.pointerId);track(e)};b.onpointerup=letGo;b.onpointercancel=()=>{if(drag?.moving)cancelDrag();else drag=null}
  }
  [list.scrollTop,list.scrollLeft]=same
  const end=document.createElement('div');end.className='do';tray.append(end);drawEnd()
  tray.hidden=false;bar.hidden=true;drawTools()
 }
 function drawEnd(){
  const end=tray.querySelector('.do');if(!end)return
  end.replaceChildren();sign(button(end,'',undo,{cls:'quiet mini',label:'Undo'}),'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3').disabled=!past.length||busy
  button(end,asked?'Lose changes?':'Cancel',cancel,{cls:'quiet'}).disabled=busy;button(end,busy?'Saving…':'Save',()=>stop(true)).disabled=busy
 }
 // One slip shouldn't lose a whole evening's decorating.
 function cancel(){if(busy)return;if(touched>1&&!asked){asked=true;return drawEnd()}stop(false)}
 function refresh(){
  const old=home.plan,next=home.plan=planOf();if(['wall','floor','light'].some(q=>old[q]!==next[q]))walls()
  // Whatever hasn't changed stays exactly where it is.
  const left=items;items=[];const made=next.things.map(v=>{const i=left.findIndex(q=>q.id===v[0]&&String(q.v)===String(v)),j=i<0?left.findIndex(q=>q.id===v[0]):i;return [v,j<0?null:left.splice(j,1)[0]]})
  for(const [v,q] of made){if(!q){const n=furnish([...v]);n.bounce=real;items.push(n);continue}if(q.r!==v[4])turnTo(q,v[4]);q.v=[...v];items.push(q);lay(q)}
  for(const q of left)clear(q.g)
  settleTops();for(const g of guests)if(!items.includes(g.spot)){g.spot=visits()[0]||null;g.way=[];delete g.up;Object.assign(g,stand(g.spot));if(guests[0]!==g&&abs(g.x-guests[0].x)<.8&&g.i===guests[0].i)g.x+=g.x>2?-.95:.95}
 }
 function set(v){remember();Object.assign(draft,v);refresh();drawTray()}
 function shuffle(){
  const any=l=>l[Math.floor(Math.random()*l.length)],pieces={};remember()
  for(const [k,kind] of Object.entries(roomSpots))pieces[k]=any((kind==='wall'?[...Object.keys(roomKinds.wall),...roomShelf[2][2],...roomShelf[2][2]]:Object.keys(roomKinds[kind])).filter(v=>!Object.values(pieces).includes(v)))
  const pet=any(roomShelf[3][2].filter(roams));draft={wall:any(roomWalls),floor:any(Object.keys(roomFloors)),light:any(Object.keys(roomLights)),things:[...furnished(pieces,any(['rugRound','rugStripe','rugRings','rugSun'])),[pet,0,80,100,1]]};refresh();chosen=null;window.impact?.();drawTray()
 }
 async function stop(keep){
  if(busy||drag?.moving)return
  if(keep){
   busy=true;drawEnd()
   let ok=false;try{ok=await window.onRoomSave(draft)}catch{}
   busy=false;if(!home||!room?.home)return
   // Nothing is lost if saving fails: the choices stay open to try again.
   if(!ok)return drawEnd()
   home.person.room=structuredClone(draft)
  }
  editing=false;draft=null;chosen=null;drag=null;past=[];wanted.length=0;for(const [k,f] of faces)if(f.width<2)faces.delete(k)
  tray.hidden=tools.hidden=ghost.hidden=note.hidden=true;refresh();for(const q of items)if(q.pet)q.pet.next=t+1+random()*4
  // Nobody is left standing inside something that has just been moved.
  for(const g of guests)if(blocked(g.i,g.x,g.z)){g.way=[];Object.assign(g,stand(g.spot))}
  drawBar();bar.hidden=false
  if(direct){leave();window.onDecorated?.()}
 }
 // Straight to decorating, for someone who came to change their house.
 let direct=false
 function decorate(){
  if(home?.key!==me||!editing){if(!go(me))return false;start()}
  return direct=true
 }
 function ui(){
  if(!home)return
  $('stage').classList.toggle('choosing',!!editing);if($('back').textContent!=='← Outside')$('back').textContent='← Outside'
  if(!note.hidden&&(real>saying||hinted&&note.textContent.startsWith('Drag')))note.hidden=true
  if(editing&&chosen&&!tools.hidden){
   const q=chosen,[a,b,lo,h1]=q.box,hi=max(h1,...riding(q).map(o=>o.on+o.box[3])),g=q.g.position,s=$('stage'),w=s.clientWidth,h=s.clientHeight,right=innerWidth>760?w-352:w,half=tools.offsetWidth/2+6
   const [u,v]=coords(V(g.x+(a+b)/2,g.y+hi,g.z),camera),[,low]=coords(V(g.x,g.y+lo,g.z),camera)
   let y=v*h-12;if(y<62)y=min(h-10,low*h+66)
   tools.style.left=max(half,min(right-half,u*w))+'px';tools.style.top=y+'px'
  }
 }
 function can(key){return !!key&&!justLooking&&people.has(key)&&!people.get(key).spot}
 function go(key,quiet=false){
  if(!can(key))return false
  const place=addresses.get(key)?.place,p=people.get(key);if(!place)return false
  reset()
  const was=p.original?.blueprint,s=p.style||{}
  home={key,person:p,name:p.house||p.name+'’s house',place,look:{roof:was?.roof||s.roof||'#20746a',paint:was?.wall||s.paint||'#eba56a'}}
  enteredAt=quiet?real-9:real;before=t;editing=false;draft=null
  enter({home:true,id:'home',key,name:home.name,floors:['home','home'],place})
  $('stage').classList.add('atHome');drawBar();bar.hidden=false;tray.hidden=true
  window.onInside?.(key);return true
 }
 function left(){
  if(!home)return
  home=null;direct=false;editing=false;draft=null;drag=null;chosen=null;guests=[];items=[];hearts=[];shell=null;marker=null;wanted.length=0;for(const [k,f] of faces)if(f.width<2)faces.delete(k)
  clear(casework);casework=null
  bar.hidden=tray.hidden=tools.hidden=ghost.hidden=note.hidden=true;$('stage').classList.remove('atHome','choosing');$('back').textContent='← Town'
  window.onOutside?.()
 }
 function leave(){if(editing)return void cancel();const p=home?.place;reset();if(p)focusPlace(p)}
 function know(profiles,self){
  people.clear();me=self||null;for(const p of profiles)people.set(p.id,p)
  if(home&&!editing&&people.has(home.key)&&JSON.stringify(people.get(home.key).room||{})!==JSON.stringify(home.person.room||{})){home.person=people.get(home.key);refresh()}
 }
 return {build,step,frame,tap,found,ui,can,go,decorate,left,leave,know,at:()=>home?.key,editing:()=>!!editing}
})()
window.enterHome=key=>homeInside.go(key)
window.decorateHome=()=>homeInside.decorate()
window.homeOpen=()=>homeInside.at()||''
$('back').onclick=()=>homeInside.at()?homeInside.leave():reset()
