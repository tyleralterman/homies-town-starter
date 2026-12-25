import test from 'node:test'
import assert from 'node:assert/strict'
import {avatarAI,avatarPatch} from '../avatar-ai.mjs'

const empty={style:null,locks:null,skin:null,shirt:null,look:null,build:null,height:null,bodyType:null,pin:null,glasses:null,beard:null}
test('AI edits are sparse and reject unknown and invalid fields',()=>{
 assert.deepEqual(avatarPatch({...empty,glasses:false,look:0,pin:'',height:'taller',build:'broad'}),{glasses:false,look:0,pin:'',height:'taller',build:'broad'})
 for(const bad of [{},empty,null,{look:2},{...empty,style:'wave'},{...empty,shirt:'red'},{...empty,look:30},{...empty,pin:'planter'},{...empty,roof:'#123456'},{...empty,glasses:1}])assert.throws(()=>avatarPatch(bad))
})
test('provider off by default, invalid input blocked and failures sanitised',async()=>{
 assert.equal(avatarAI(''),null)
 let calls=0
 const interpret=avatarAI('fiction',async()=>{calls++;throw Error('sensitive')})
 for(const input of [' ','x'.repeat(1201),{}])await assert.rejects(interpret(input),{status:400})
 assert.equal(calls,0)
 await assert.rejects(interpret('short hair'),{status:503,message:/^AI unavailable/})
})
