const town=group(root),doll=group(root)
renderer.shadowMap.enabled=false
const hem=new T.HemisphereLight('#f1ebff','#ffbdaa',2.12)
root.add(hem)
const sun=put(root,new T.DirectionalLight('#ffe2ab',3.014),-3,5,3)
const rim=put(root,new T.DirectionalLight('#ffc065',2.19),2,3,-4)
const skyCam=new T.OrthographicCamera(-30.75,30.75,20.5,-20.5,.01,260)
skyCam.position.set(12,54,80);skyCam.lookAt(0,3.688,0);skyCam.translateZ(100);skyCam.updateMatrixWorld()
const images={"0":"/terrain/bg0.webp","1":"/terrain/bg1.webp","2":"/terrain/bg2.webp","3":"/terrain/bg3.webp","4":"/terrain/bg4.webp","5":"/terrain/bg5.webp","depth":"/terrain/depth.png","ids":"/terrain/ids.png"}
const uniforms={clock:{value:0},coef:{value:0},ambient:{value:0},detail:{value:0},mood:{value:0},crop:{value:new T.Vector4(0,0,1,1)},train:{value:railTexture},first:{value:null},second:{value:null},depth:{value:null},cover:{value:null},land:{value:new T.Vector4(0,0,0,0)},leaf:{value:new T.Vector4(0,0,0,0)},cap:{value:0},grove:{value:null},groveOn:{value:0},weather:{value:new T.Vector4(0,0,0,0)},lamps:{value:null},lampPower:{value:0},grade:{value:V(1,1,1)},base:{value:V(1,1,1)}}
const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:true,depthFunc:T.AlwaysDepth,vertexShader:`
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`,fragmentShader:`
 uniform sampler2D first,second,depth,train,cover,lamps;
 uniform vec3 grade;
 uniform float lampPower;
 uniform vec4 land,leaf;
 uniform vec3 base;
 uniform float cap;
 uniform sampler2D grove;
 uniform float groveOn;
 uniform vec4 weather;
 uniform float clock,coef,ambient,detail,mood;
 uniform vec4 crop;
 varying vec2 coord;
 void main(){
  vec2 uv=vec2(coord.x*crop.w,1.-coord.y)/crop.z+crop.xy;
  vec2 tex=vec2(.5+(uv.x-.5)/4.5,.5-(uv.y-1.)/2.5);if(tex.y<0.||tex.y>1.){gl_FragDepth=1.;gl_FragColor=vec4(.048,.127,.154,1.);return;}
  vec3 a=texture2D(first,tex).rgb;
  vec3 b=texture2D(second,tex).rgb;
  vec3 c=mix(a,b,coef);
  float h=dot(c,vec3(.25,.62,.13));
  // A skin repaints ground, leaves and rooftops. The painted light carries over.
  float fresh=0.,bough=0.;
  if(land.a+leaf.a+cap>0.){
   vec3 k=texture2D(cover,tex).rgb;
   // In a season every tree has its own colour, from the small map in weather.js.
   vec4 tree=leaf;if(groveOn>.5){vec4 own=texture2D(grove,tex);tree=vec4(own.rgb*leaf.rgb,own.a);}
   // Red and green together mean this shines by itself.
   float shine=smoothstep(.55,.9,min(k.r,k.g))*ambient;k.rg*=1.-smoothstep(.45,.8,min(k.r,k.g));
   // The grade is for land, trees and sky. Buildings keep their own paint and light.
   float open=max(k.r,k.g),above=1.-smoothstep(.12,.17,uv.y);
   c=mix(c*mix(mix(vec3(1.+.16*ambient),mix(vec3(1.),grade,.32),above),grade,open),min(c*1.22,vec3(1.)),shine);fresh=max(k.r*land.a,k.b*cap);bough=k.g*tree.a;
   float lit=clamp(h/dot(base,vec3(.25,.62,.13)),.42,1.9);
   // Bright paint must not clip. After dark, pools of lamplight may.
   float room=mix(1.04,1.45,ambient);
   // Deep snow hides the grass, so the painted lawn loses its green and its shine.
   float deepSnow=smoothstep(.72,.93,land.a);
   vec3 cold=land.rgb*mix(vec3(min(mix(lit,min(lit,1.+.4*(lit-1.)),deepSnow),room)),clamp(c/base,.3,room*1.25),mix(.5,.08,deepSnow));
   vec3 needles=tree.rgb*(.25+1.15*lit);
   // Trunks and the grass between leaves keep the painter's colour.
   float leafed=groveOn>.5?smoothstep(.2,.55,k.g)*smoothstep(.1,.3,lit):k.g;
   c=mix(c,needles,leafed*tree.a);
   c=mix(c,cold,k.r*land.a);
   c=mix(c,land.rgb*(.62+.38*min(lit,1.3)),smoothstep(.35,.95,k.b)*cap*(1.-.5*k.g*ambient));
  }
  if(lampPower>0.){
   vec3 glow=texture2D(lamps,tex).rgb*lampPower*(1.+.07*sin(clock*5.3+uv.x*43.)*sin(clock*3.1+uv.y*37.));
   glow*=2.2/(2.2+max(glow.r,max(glow.g,glow.b)));
   vec3 skin=mix(clamp(c*c*1.7+.025,0.,.75),vec3(.95,.9,.85),fresh);
   skin=mix(skin,vec3(.5),bough*.8);
   vec3 lit=1.-exp(-skin*glow);
   c=sqrt(c*c+(1.-c*c)*lit);
   // Fresh snow glitters where a light catches it.
   vec2 grain=floor(uv*vec2(1500.,1000.));float spark=fract(sin(dot(grain,vec2(12.9898,78.233)))*43758.5453);
   c+=glow*fresh*step(.9965,spark)*(.5+.5*sin(clock*1.6+spark*9000.))*.9;
  }
  // Weather: grey skies, wet ground, and now and then a rainbow over the hills.
  if(weather.x+weather.y+weather.z>0.){
   float grey=dot(c,vec3(.25,.62,.13));
   c=mix(c,vec3(grey)*vec3(.92,.98,1.06),weather.x*.4*(1.-.5*ambient));
   c*=1.-(weather.x*.09+weather.y*.12)*(1.-.4*ambient);
   if(weather.z>0.&&uv.y<.17){
    float band=(length((uv-vec2(.70,.42))*vec2(1.5,1.))-.39)/.034;
    vec3 bow=clamp(1.-abs(band-vec3(.78,.5,.22))*3.2,0.,1.);
    c+=bow*weather.z*.34*(1.-smoothstep(.1,.16,uv.y));
   }
  }
  float cloud=sin(uv.x*18.2+uv.y*11.2+clock*.103+sin(uv.y*20.)*.46)+.48*sin(uv.x*27.-uv.y*23.+clock*.192);
  float sun=pow(max(.0,cos((uv.x-.287)*22.-uv.y*8.+.32*sin(clock*.2))),8.);
  float land=smoothstep(.165,.36,uv.y);
  c*=mix(vec3(1.),vec3(.914,.931,.976),land*smoothstep(-.12,1.13,cloud)*(1.-ambient));
  c+=vec3(.044,.028,.009)*sun*smoothstep(.0,.16,uv.y)*(1.-smoothstep(.25,.75,uv.y))*(1.-ambient);
  vec2 rail=(uv*vec2(3000.,2000.)-vec2(1304.,264.))/vec2(1696.,62.);
  if(rail.x>0.&&rail.x<1.&&rail.y>0.&&rail.y<1.){
   vec4 trainCol=texture2D(train,vec2(rail.x,1.-rail.y));
   c=mix(c,trainCol.rgb*vec3(1.-.16*ambient,1.-.11*ambient,1.),trainCol.a);
  }
  if(detail>.001){
   vec3 bg=texture2D(first,tex,3.8).rgb;
   c=mix(c,bg*.13+vec3(.015,.049,.103),detail);
  }
  vec2 dep=texture2D(depth,tex).rg;
  gl_FragDepth=detail>.02?.9999:clamp((75.+164.*(dep.x+dep.y/255.)+.033-.01)/259.99,0.,.9999);
  gl_FragColor=vec4(c,1.);
 }
`}))
screen.frustumCulled=false;screen.renderOrder=-10000;root.add(screen)
const loader=new T.TextureLoader()
let loaded={},momentId=0,darkness=.1
function getPlate(id){
 if(!loaded[id])loaded[id]=loader.loadAsync(weakDevice||renderer.capabilities.maxTextureSize<7020?images[id].replace('/terrain/','/small-'):images[id]).then(tex=>{
  if(id==='depth'){tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false}
  return tex
 })
 return loaded[id]
}
async function lighting(){
 let id=++momentId,now=new Date(),{s,v,w,u}=sky(now),p=+$('time').value
 if(p>=0){v=w=p;u=0}
 if(u===0)w=v
 let [a,b,d]=await Promise.all([getPlate(v),getPlate(w),getPlate('depth')])
 if(id!==momentId)return
 paintSkin(v,w,u)
 uniforms.depth.value=d;uniforms.first.value=a;uniforms.second.value=b;uniforms.coef.value=u
 let values=[.15,.02,.08,.36,.78,1]
 darkness=mix(values[v],values[w],u);uniforms.ambient.value=darkness
 $('clock').textContent=p<0?fmt(now)+' NYC':'Preview'
 $('clock').title='New York · Sunrise '+fmt(s.sunrise)+' · Sunset '+fmt(s.sunset)
}


