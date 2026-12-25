import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// Exercise the engine functions without a WebGL context.
const source=name=>readFileSync(new URL('../engine/'+name+'.js',import.meta.url),'utf8')
const fn=(name,key)=>source(name).split('function '+key+'(')[1].split('\n}')[0]
const {routeFor,rollFoot,walkStride,scalePerson}=runInNewContext([
 source('loom').split('\n').find(s=>s.startsWith('const {sin,')),
 source('rig').split('\n').find(s=>s.startsWith('const scalePerson=')),
 source('rig').split('\n').find(s=>s.startsWith('const walkStride=')),
 'function routeFor('+fn('cast','routeFor')+'\n}',
 'function rollFoot('+fn('rig','rollFoot')+'\n}',
 '({routeFor,rollFoot,walkStride,scalePerson})'
].join('\n'),{T:{Vector3:class {}}})

test('Path corners and a loop seam do not restart the walking pose',()=>{
 const route=routeFor([[1,0,0],[1,1,0],[0,1,0],[0,0,0]],0)
 for(let i=1;i<=5;i++){
  const t=i/1.56
  assert(Math.abs(route(t+.01).dist-route(t-.01).dist-.0312)<1e-9)
 }
 assert(Math.abs(route(1/1.56).x-1)<1e-9)
 assert(Math.abs(route(2/1.56).z-1)<1e-9)
})

test('A step rolls heel to toe, stays grounded under load and clears the floor on recovery',()=>{
 const knee={position:{y:-.399},rotation:{}},foot={position:{y:-.409},rotation:{}}
 const leg={rotation:{},parts:{knee,foot}}
 for(let i=0;i<=200;i++){
  const f=i/200,bob=-.018-.065*Math.cos(f*2*Math.PI-.12)**2
  rollFoot(leg,f,bob,.104)
  const a=leg.rotation.x,b=a+knee.rotation.x,p=b+foot.rotation.x
  const edge=p>0?.208:-.092
  const height=.898+bob-.399*Math.cos(a)-.409*Math.cos(b)-.09*Math.cos(p)-edge*Math.sin(p)
  const z=walkStride*f+scalePerson*(-.399*Math.sin(a)-.409*Math.sin(b)-.09*Math.sin(p)+edge*(Math.cos(p)-1))
  assert(height>=-1e-6)
  if(f<=.5){
   assert(height<1e-6)
   assert(Math.abs(z-walkStride*.25)<1e-6)
  }
  if(i===150)assert(height>.09)
 }
})
