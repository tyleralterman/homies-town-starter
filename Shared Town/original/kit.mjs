// Members' own avatars and houses keep the exact drawing code they were made
// with. This wraps those pieces so the original town can use them as they are.
import fs from 'node:fs'
const read=n=>fs.readFileSync('engine/'+n+'.js','utf8')
const between=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error('Web drawing code moved: '+a);return s.slice(i,j)}
export function kit(base,rig){
 const homes=read('neighbourhood')
 let code=[...rig,'hair'].map(read).join('\n')
 const canvas=/const canvas=\$\('art'\),renderer=new T\.WebGLRenderer\(\{[^}]*\}\)\n(renderer\..*\n)+/
 if(!canvas.test(code))throw Error('Web drawing code moved: renderer')
 // The town already has a renderer. This only makes shapes.
 // The original uses these names on a body for its own props.
 code=code.replace(canvas,'').replace(/\.(studio|ride)\b(?!\()/g,'.web_$1')
 return base+code+'\n'+between(homes,'function addPiece(','function beginLives(')+between(homes,'const badges=','function homeFor(')
  +'\nfunction homeFor(style){const h=new T.Group();cottage(h,style);homeSign(h,style);fuse(h);return h}\n'
  +'function resident(parent,id,style){const h=person(parent,id,undefined,style);dress(h,style);h.kit=true;return h}\n'
  +'const landmark=(id,root)=>places.find(p=>p.id===id)?.build({root,group,box,ball,tube,ring,T,fuse})\n'
  +'export {dress,places,walkStride,homeMaterial,padMaterial,addPiece,cottage,homeSign,fuse,resident,pose as poseResident,homeFor,landmark,settle,settling}\n'
}
