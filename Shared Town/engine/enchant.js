// Light you can see in the air, and patterns light leaves on the ground. Every
// beam in the town is one mesh and every pattern another, so each kind costs a
// single draw however many there are.
const enchantUniforms={time:bulbTime,dark:bulbDark,view:{value:V(0,0,0)}}
skyCam.getWorldDirection(enchantUniforms.view.value)
const additive={transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor}
const beamMaterial=new T.ShaderMaterial({...additive,uniforms:enchantUniforms,
 vertexShader:`attribute vec3 tip,tint;attribute vec2 at,wide,sway;uniform float time;uniform vec3 view;varying vec2 q;varying vec3 col;varying float seed,len;
 void main(){vec3 end=tip+vec3(sin(time*sway.y+sway.x*2.),0.,.35*cos(time*sway.y*.7+sway.x))*sway.x;vec3 d=end-position;len=length(d);
  vec3 side=normalize(cross(d,view));q=at;col=tint;seed=position.x*.37+position.z*.71;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position+d*at.y+side*at.x*mix(wide.x,wide.y,at.y),1.);}`,
 fragmentShader:`uniform float time,dark;varying vec2 q;varying vec3 col;varying float seed,len;
 float n1(float x){float i=floor(x),f=fract(x);f*=f*(3.-2.*f);return mix(fract(sin(i*12.9)*437.5),fract(sin((i+1.)*12.9)*437.5),f);}
 void main(){float across=1.-q.x*q.x;across*=across;
  // Streaks run along the shaft, and slow dust drifts through it.
  float streak=.62+.38*n1(q.x*4.+seed*9.+time*.05),dust=.8+.2*n1(q.y*len*.5-time*.35+q.x*2.+seed);
  float along=pow(1.-q.y,1.25)*smoothstep(0.,.03,q.y);
  gl_FragColor=vec4(col*across*along*streak*dust*dark,1.);}`})
const patterns=['glass','star','flake','spots','ice','frame','mist','ripple']
const patternMaterial=new T.ShaderMaterial({...additive,uniforms:enchantUniforms,
 vertexShader:`attribute vec3 tint;attribute vec2 at,kind;varying vec2 q;varying vec3 col;varying vec2 k;
 void main(){q=at;col=tint;k=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float time,dark;varying vec2 q;varying vec3 col;varying vec2 k;
 float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
 vec3 hue(float a){return .55+.45*cos(6.283*(a+vec3(0.,.33,.67)));}
 void main(){float r=length(q),e=smoothstep(1.,.55,r);vec3 c=vec3(0.);
  if(k.x<.5){// Stained glass, thrown long across the snow.
   vec2 w=abs(q);float arch=q.y<-.35?1.-smoothstep(.0,.08,length(vec2(q.x,(q.y+.35)*1.1))-.62):1.-smoothstep(.56,.66,w.x);
   vec2 g=vec2(q.x*2.6+.5,q.y*3.4);vec2 cell=floor(g),f=abs(fract(g)-.5);float lead=smoothstep(.5,.4,max(f.x,f.y));
   vec3 pane=h2(cell+3.)<.4?vec3(1.,.5,.1):h2(cell+3.)<.62?vec3(.9,.08,.14):h2(cell+3.)<.82?vec3(.1,.25,1.):vec3(.05,.65,.35);
   c=pane*arch*(.25+.75*lead)*(1.-smoothstep(.3,1.,q.y));
  }else if(k.x<1.5){// A six-pointed star of light.
   vec2 p=abs(q)*1.15;float up=max(p.x*.866+q.y*.575,-q.y*1.15),down=max(p.x*.866-q.y*.575,q.y*1.15);
   float line=max(smoothstep(.1,.03,abs(up-.45)),smoothstep(.1,.03,abs(down-.45)));c=col*(line+.16*smoothstep(1.,.1,r));
  }else if(k.x<2.5){float a=mod(atan(q.x,q.y)+time*.06,1.0472)-.5236;vec2 p=r*vec2(sin(a),cos(a));p.x=abs(p.x);
   float d=min(p.x,min(abs(p.x-(p.y-.45)*.8)+step(p.y,.45)+step(.66,p.y),abs(p.x-(p.y-.22)*.8)+step(p.y,.22)+step(.42,p.y)));c=col*smoothstep(.055,.015,d)*step(r,.92);
  }else if(k.x<3.5){float t=time*.22;vec2 p=mat2(cos(t),-sin(t),sin(t),cos(t))*q/(.35+.65*r);vec2 g=p*5.;vec2 f=fract(g)-.5;float s=h2(floor(g));
   c=mix(col,hue(s),.35)*smoothstep(.24,.1,length(f))*step(.42,s)*e*(.6+.4*sin(time*2.+s*30.));
  }else if(k.x<4.5){float v=noise(q*vec2(9.,5.)+time*.04)*noise(q*vec2(17.,9.)-time*.03);float scratch=smoothstep(.03,.0,abs(noise(q*2.6+7.)-.5))+.6*smoothstep(.02,0.,abs(noise(q*3.7+2.)-.5));c=col*(.22+.5*v+.3*scratch)*e;
  }else if(k.x<5.5){vec2 w=abs(q);float in1=smoothstep(.95,.8,w.x)*smoothstep(1.,.5,q.y)*smoothstep(-1.,-.92,q.y);float bar=smoothstep(.03,.1,w.x)*smoothstep(.02,.07,abs(q.y+.25));c=col*in1*(.12+.88*bar);
  }else if(k.x<6.5){float v=noise(q*vec2(3.,2.)+vec2(time*.05,k.y))*.6+noise(q*vec2(7.,4.)-vec2(time*.07,0.))*.4;c=col*smoothstep(.3,.85,v)*e;
  }else{float wob=.16*sin(q.y*16.-time*1.7+k.y)*(.4+.6*(q.y*.5+.5));float s=1.-smoothstep(.12,.62,abs(q.x+wob));float cut=.45+.55*sin(q.y*30.-time*2.4+k.y);c=col*s*cut*pow(max(0.,.5-.5*q.y),1.3)*smoothstep(-1.,-.8,q.y);}
  gl_FragColor=vec4(c*dark,1.);}`})
function merged(parent,material,names,parts,order){
 if(!parts.length)return
 const g=new T.BufferGeometry(),data=Object.fromEntries(Object.keys(names).map(n=>[n,[]])),index=[]
 let base=0
 for(const p of parts){for(const n in names)data[n].push(...p[n]);for(const i of p.index)index.push(base+i);base+=p.position.length/3}
 for(const n in names)g.setAttribute(n,new T.Float32BufferAttribute(data[n],names[n]))
 g.setIndex(index)
 const m=new T.Mesh(g,material);m.frustumCulled=false;m.renderOrder=order;parent.add(m)
}
const beams=(parent,list)=>merged(parent,beamMaterial,{position:3,tip:3,tint:3,at:2,wide:2,sway:2},list.map(([from,to,c,w0,w1,p,sway,speed])=>{
 const o={position:[],tip:[],tint:[],at:[],wide:[],sway:[],index:[]},n=6
 for(let j=0;j<=n;j++)for(let i=0;i<=4;i++){o.position.push(...from);o.tip.push(...to);o.tint.push(...rgb(c).map(v=>v*p));o.at.push(i/2-1,j/n);o.wide.push(w0,w1);o.sway.push(sway,speed)
  if(j<n&&i<4){const a=j*5+i;o.index.push(a,a+1,a+5,a+1,a+6,a+5)}}
 return o
}),22)
const castPatterns=(parent,list)=>merged(parent,patternMaterial,{position:3,tint:3,at:2,kind:2},list.map(([kind,x,z,w,l,c,p,yaw,y],seed)=>{
 const o={position:[],tint:[],at:[],kind:[],index:[]},n=y==null?8:1
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const a=i/n*2-1,b=j/n*2-1,X=x+cos(yaw)*a*w+sin(yaw)*b*l,Z=z-sin(yaw)*a*w+cos(yaw)*b*l
  // Lie on the snow, whatever the slope.
  o.position.push(X,y??landY(X,Z)+.09,Z);o.tint.push(...rgb(c).map(v=>v*p));o.at.push(a,b);o.kind.push(patterns.indexOf(kind),seed*1.7)
  if(j<n&&i<n){const k=j*(n+1)+i;o.index.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)}
 }
 return o
}),3)
