import test from 'node:test'
import assert from 'node:assert/strict'
import {drawing} from '../workshop/vector.mjs'
import {style} from '../town.mjs'
import {ink} from '../workshop/ink.mjs'
const art='<svg><circle cx="100" cy="96" r="60" fill="#c19338"/><rect x="80" y="65" width="30" height="40" fill="#153937"/></svg>'
test('New buildings replace the last silhouette, including its base, without touching the person',()=>{
 const avatar=drawing({head:art,leg:art,back:art},'avatar','A person')
 const next=style({...avatar,foundation:'dog',shape:'shell',...drawing({house:art},'house','A floating house')})
 assert.equal(next.foundation,'ground')
 assert.equal(next.structure.length,1)
 assert.deepEqual(next.sculpt.map(([key])=>key),['head','leg','back'])
 assert.deepEqual(style(JSON.parse(JSON.stringify(next))),next)
})
test('Drawings keep only inert primitives on compatible attachment points',()=>{
 assert.equal(ink('<script>bad()</script><image href="file:///"/><use href="https://example.org/"/>'),'')
 assert.equal(ink('<circle r="5" onload="bad()" fill="url(secret)"/>'),'<circle r="5"/>')
 assert.deepEqual(style({sculpt:[['house',art]],structure:[['head',art]]}).structure,[])
 assert.throws(()=>drawing({house:'bad'},'house',''))
})
