import test from 'node:test'
import assert from 'node:assert/strict'
import '../web/resident-card.js'
const card=globalThis.residentCard,me={id:'me',name:'Me',tags:['Tea','Dance','Chess','Birds']}
const words=h=>h.replace(/<[^>]*>/g,'|')
test('the map card gives a line, what you share, then a couple of others',()=>{
 const h=words(card({id:'local-1',name:'A',tags:['tea','Kites','Maps','Ferns'],bio:'Builds kites. Then tells everyone about it.'},me))
 assert.match(h,/Builds kites\./);assert.doesNotMatch(h,/tells everyone|Ferns/)
 assert(h.indexOf('You both like')<h.indexOf('Also into'));assert.match(h,/tea/)
})
test('it falls back to work, and stays empty with nothing to say',()=>{
 assert.match(words(card({id:'x',name:'A',work:['Baker','Host']},me)),/Baker · Host/)
 assert.equal(card({id:'x',name:'A',tags:[]},me),'')
})
test('nothing for someone who has not finished joining, or on your own card',()=>{
 const p={id:'x',name:'A',tags:['Tea'],bio:'Hi.'}
 for(const v of [{id:'new',name:'',tags:['Tea']},{...me,id:'x'}])assert.equal(card(p,v),'')
})
test('someone not signed in gets an invitation and no details',()=>{
 for(const v of [null,undefined]){const h=words(card({id:'x',name:'A',tags:['Tea'],work:['Baker'],bio:'Hi.'},v));assert.match(h,/Sign in/);assert.doesNotMatch(h,/Tea|Baker|Hi\./)}
})
test('long lines are cut at a word, and text can’t become markup',()=>{
 const h=card({id:'x',name:'A',bio:'word '.repeat(80),tags:['<img src=x onerror=alert(1)>']},me)
 assert.match(h,/word…/);assert(words(h).length<260);assert.doesNotMatch(h,/<img/)
})
