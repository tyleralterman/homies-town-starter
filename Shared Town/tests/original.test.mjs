import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const source=fs.readFileSync('original/rules.js','utf8')+fs.readFileSync('original/adapter.js','utf8').split('// Pieces of the web town')[0]
const run=()=>{
 const seen=[],rig=()=>({removeFromParent(){}}),context={window:{},target:{x:0,y:0,z:1},view:{},selected:null,following:null,room:null,zoom(){},setInterval,clearInterval,town:{},guestKey:new Map(),unassignedRigs:new Map(),performance,setTimeout,setLand(){},shareShapes:h=>h,wardOf:()=>0,person:()=>({obj:rig(),shadow:rig()}),document:{createElement:()=>({}),querySelectorAll:()=>[],head:{append(){}}},landscape:{plots:Array.from({length:218},(_,id)=>({id,zone:id>=168?9:0}))},locations:new Map(),atlas:{plots:{}},$:()=>null,stageVisitors:l=>seen.push(l),teaCircle:{forget(){}},activityMatches:()=>[],homeInside:{know(){},at:()=>''},T:{BufferGeometry:class{},Raycaster:class{}},Math,Map,Set,JSON}
 vm.runInNewContext(source,context)
 return {window:context.window,seen,context}
}
const crowd=extra=>Array.from({length:170},(_,i)=>({id:'made-up-'+i,name:'Person '+i,plot:i,tags:['Books'],style:{style:'curls'},...extra?.(i)}))
test('private original placement never reaches the map',async()=>{
 const plain=run(),told=run()
 await plain.window.populateTown(crowd(),[],'made-up-0')
 await told.window.populateTown(crowd(i=>({lot:i%2?1001:2001,commute:i%3,moon:i<6,sharedDoor:'d'+i%9,connections:['x'],close:true,held:{note:'secret'}})),[],'made-up-0')
 assert.equal(JSON.stringify(plain.seen),JSON.stringify(told.seen))
})
test('everyone keeps the plot they already have',async()=>{
 const {window,seen}=run();await window.populateTown(crowd(),[],'made-up-0')
 const lots=seen.at(-1).map(e=>e.lot)
 assert.equal(new Set(lots).size,170)
 assert.deepEqual(Array.from(seen.at(-1),e=>e.plot),Array.from({length:170},(_,i)=>i))
})
test("members' own designs and landmarks arrive whole",async()=>{
 const {window,seen}=run(),style={style:'curls',houseArt:[1],hat:'crown'}
 await window.populateTown([{id:'a',name:'A',plot:1,tags:[],style}],[{id:'star-hill',name:'Star Hill',plot:33}],'a')
 assert.deepEqual(seen.at(-1)[0].features.web,style);assert.deepEqual({...window.leftOut()},{})
})
test('no resident id from the original is in the engine',()=>{
 assert.doesNotMatch(fs.readFileSync('original/engine.js','utf8'),/\b[pvc]\d{3}\b(?=['"`:])/)
})

test("the owner's tools for arranging places stay out of the map",()=>{
 const map=fs.readFileSync(new URL('../dist/map.js',import.meta.url),'utf8')
 assert.doesNotMatch(map,/Manage places/)
})

test('someone only looking around gets the same made-up natures whatever is sent',async()=>{
 const nature={playful:true,practice:['rowing'],collabs:['song'],part:'restaurant',zones:[3],muse:{themes:['music'],qualities:['social'],skills:['Rowing']}}
 const plain=run(),told=run()
 await plain.window.populateTown(crowd(),[],'')
 await told.window.populateTown(crowd(()=>({nature,tags:['Rowing','Poetry'],dream:'a bakery',interests:['Chess'],behaviors:{practice:['clown'],custom:[{caption:'Blending a perfume',alone:true,place:'home',modes:['perfume']}]}})),[],'')
 assert.equal(JSON.stringify(plain.seen),JSON.stringify(told.seen))
 assert.ok(plain.seen.at(-1).every(e=>e.duetOK===false&&!e.part))
})

test('a signed-in friend sees people act on their profile, by the original rules',async()=>{
 const {window,seen}=run()
 await window.populateTown([{id:'a',name:'A',plot:1,tags:['Rowing','Songwriting','Silly'],style:{},behaviors:{custom:[{caption:'Blending a perfume',alone:true,place:'home',modes:['perfume']},{caption:'<img onerror=x>',alone:true,place:'home',modes:['perfume']},{caption:'Fine words',alone:true,place:'home',modes:['a|b']}]}},{id:'b',name:'B',plot:2,tags:[],style:{},noRomance:true,nature:{quiet:false,practice:['clown'],collabs:['play'],part:'litter',zones:[2],muse:{themes:['play'],qualities:['playful'],shelves:['stage']}}},{id:'c',name:'',off:true,plot:3}],[],'a')
 const [a,b]=seen.at(-1);assert.equal(seen.at(-1).length,2)
 assert.deepEqual([...a.practice].sort(),['rowing','voice']);assert.ok(a.collabs.includes('song'));assert.equal(a.playful,true);assert.equal(a.duetOK,true)
 assert.deepEqual([...b.practice],['clown']);assert.deepEqual(JSON.parse(JSON.stringify(seen.at(-1)[0].customs)),[{caption:'Blending a perfume',alone:true,place:'home',modes:['perfume']}]);assert.equal(b.part,'litter');assert.equal(b.duetOK,false);assert.deepEqual([...b.zones],[2])
})

test('only fixed words and approved labels travel as a nature',async()=>{
 const {publicNature}=await import('../original/nature.mjs')
 const n=publicNature({zones:[2,'x'],nature:{practice:['rowing','spying'],collabs:['song'],playful:true,close:true,connections:['x'],part:'morning',role:'walk',quiet:true,topics:['Chess','<b>'],agenda:['yoga'],keen:[['yoga',2,1],['x'.repeat(50),1]],muse:{themes:['music','secret'],qualities:['social','single'],weights:{music:1.234,dating:2},skills:['Rowing'],groups:[3,'a'],note:'private'}}})
 assert.deepEqual(n,{playful:true,practice:['rowing'],collabs:['song'],affinity:[],role:'walk',zones:[2],signature:[],topics:['Chess'],agenda:['yoga'],keen:[['yoga',2,1]],muse:{weights:{music:1.23},themes:['music'],confirmedThemes:[],qualities:['social'],dances:[],subjects:[],shelves:[],groups:[3],hubs:[],common:[],fine:[],skills:['Rowing']}})
 assert.equal(publicNature({}),undefined)
})

test('the map still answers everything the page asks of it',()=>{
 const map=fs.readFileSync(new URL('../dist/map.js',import.meta.url),'utf8')
 const asks=['mapTool','actOnResident','exploreDoor','findDoor','followKey','goHome','liveActivity','liveScenes','meetUp','onCastReady','onDistrictChange','onDoor','onHomeGift','onPortrait','onSelection','onViewProfile','residentCard','populateTown','recordMoment','replayLife','replayMoment','residentPortrait','residentFigure','residentHome','sceneEnded','nightRest','visitDistrict','waveTogether','whoIsThere']
 assert.deepEqual(asks.filter(k=>!map.includes('window.'+k)),[])
})

test("only the look of someone's original home and avatar is shared",async()=>{
 const {publicLook}=await import('../original/looks.mjs')
 const stage={look:4,secret:'x',zones:[3],features:{skin:'#aa7755',locks:'#221100',style:'curls',freckles:true,note:'x',clothes:{cut:'Dress',print:'Plain',swatch:['#112233','#445566','#778899','#aabbcc'],from:'x'}},design:{theme:'wonder',motif:'moon',color:'#336699',roles:['taste']},blueprint:{shape:'lotus',detail:'moon',roof:'#123456',wall:'#abcdef',why:'x'}}
 const look=publicLook(stage)
 assert.deepEqual(look,{look:4,features:{skin:'#aa7755',locks:'#221100',freckles:true,style:'curls',clothes:{cut:'Dress',print:'Plain',swatch:['#112233','#445566','#778899','#aabbcc']}},blueprint:{shape:'lotus',detail:'garden',roof:'#123456',wall:'#abcdef'},design:{color:'#336699',motif:'star'}})
 assert.equal(publicLook(undefined),undefined)
})

test('an original look shows until someone moves in, then their own wins',async()=>{
 const original={look:4,features:{skin:'#aa7755',locks:'#221100',style:'curls',clothes:{}},blueprint:{shape:'lotus',detail:'pool',roof:'#123456',wall:'#abcdef'},design:{color:'#336699',motif:'book'}}
 const {window,seen}=run();await window.populateTown(crowd(i=>({original,local:i%2===0})),[],null)
 for(const [i,e] of seen.at(-1).entries()){assert.equal(!!e.blueprint,i%2===0);assert.equal(!!e.features.web,i%2===1)}
})

test('clubhouses: members only, never sensitive subjects, each on its own kept plot, staying put',async()=>{
 const {window}=run(),{order,plot,pool}=window.clubRules
 const {clubPlots,buildPlots,publicPlaces,homePlot}=await import('../places/index.mjs')
 assert.deepEqual([...pool],clubPlots)
 const homes=Array.from({length:172},(_,i)=>homePlot(i))
 assert(!clubPlots.some(n=>buildPlots.includes(n)||homes.includes(n)||publicPlaces.some(p=>p.plot===n)),'a clubhouse plot is nobody else’s')
 const circle=(topic,n)=>[topic,new Set(Array.from({length:n},(_,i)=>topic+i))]
 const asked=[circle('Sailing',4),circle('Therapy',9),circle('Psychedelics',5),circle('Christianity',6),circle('Dating',8),circle('Politics',7),circle('Mental health',5),circle('Chess',20),circle('Pottery',3)]
 await window.populateTown([{id:'a',name:'A',plot:1,tags:[],style:{}}],[],'a')
 const names=order(asked).map(([t])=>t)
 assert.deepEqual([...names].sort(),['Chess','Pottery','Sailing']);assert.equal(names[0],'Chess','the biggest circle is served first')
 const free=()=>new Map(clubPlots.map(id=>[id,{id}]))
 const place=list=>{const f=free(),out={};for(const [t] of order(list)){const p=plot(t,f);if(p){f.delete(p.id);out[t]=p.id}}return out}
 const before=place(asked),after=place([...asked,circle('Birding',3),circle('Opera',4)])
 for(const t of Object.keys(before))assert.equal(after[t],before[t],t+' stays where it was when new circles form')
 const taken=free();taken.delete(before.Chess);assert.notEqual(plot('Chess',taken).id,before.Chess);assert.equal(plot('Chess',new Map()),null)
 const folk=[{id:'a',name:'A',plot:1,style:{},tags:['Chess','Kind','Vajrayana','Positive'],qualities:['Curious'],spirit:['Stoicism'],work:['Design'],communities:['Hollyhock'],projects:['Zine'],skills:['Welding'],offers:['Massage']},
  {id:'b',name:'B',plot:2,style:{},tags:['Curious','Stoicism','Chess'],qualities:['Kind'],spirit:['Vajrayana'],nature:{topics:['Kind','Secret','Chess']}}]
 await window.populateTown(folk,[],'a')
 assert.deepEqual([...window.clubTopics(folk[0])],['Chess','Design','Welding','Hollyhock','Zine'],'only interests, work, skills, communities and projects; never a personality or spirit word, whoever lists it')
 assert.deepEqual([...window.clubTopics(folk[1])],['Chess'],'nothing from the original’s own topic list')
 await window.populateTown([{id:'a',name:'A',plot:1,tags:[],style:{}}],[],'')
 assert.equal(order(asked).length,0,'nothing for someone looking around')
})
test('a counter by the front path for people who say what they offer, and for nobody when looking around',async()=>{
 const {window,seen}=run(),people=[{id:'a',name:'A',plot:1,tags:[],style:{},service:'I mix perfumes'},{id:'b',name:'B',plot:2,tags:[],style:{},offers:['Tax questions']},{id:'c',name:'C',plot:3,tags:[],style:{}},{id:'d',name:'D',plot:4,tags:[],style:{},stall:'perfume'},{id:'e',name:'E',plot:5,tags:[],style:{},stall:'<b>'}]
 await window.populateTown(people,[{id:'star-hill',name:'Star Hill',plot:33,service:'x'}],'a')
 assert.deepEqual(seen.at(-1).slice(0,5).map(e=>e.stall),['perfume',null,null,'perfume',null])
 await window.populateTown(people,[],'')
 assert.deepEqual(seen.at(-1).map(e=>e.stall),[null,null,null,null,null])
})
test('a friend’s change waits while you are with someone; your own change and anyone leaving never wait',async()=>{
 const {window,seen,context}=run(),people=[{id:'a',name:'A',plot:1,tags:[],style:{}},{id:'b',name:'B',plot:2,tags:[],style:{}},{id:'c',name:'C',plot:3,tags:[],style:{}}]
 const edit=(id,extra)=>people.map(p=>p.id===id?{...p,...extra}:p)
 await window.populateTown(people,[],'a');const n=seen.length
 context.selected={}
 await window.populateTown(edit('b',{tags:['Chess']}),[],'a')
 assert.equal(seen.length,n,'nothing rebuilt while a card is open');assert.equal(window.townHeld(),true)
 await window.populateTown(edit('a',{house:'Mine'}),[],'a')
 assert.equal(seen.length,n+1,'my own change arrives at once')
 await window.populateTown(edit('a',{house:'Mine'}).filter(p=>p.id!=='c'),[],'a')
 assert.equal(seen.length,n+2,'someone leaving the town is never delayed');assert.equal(seen.at(-1).length,2)
 await window.populateTown(edit('a',{house:'Mine'}).filter(p=>p.id!=='c').map(p=>p.id==='b'?{...p,tags:['Go']}:p),[],'a')
 assert.equal(seen.length,n+2);context.selected=null
 await new Promise(r=>setTimeout(r,900))
 assert.equal(seen.length,n+3,'the waiting change arrives once the card is closed');assert.equal(window.townHeld(),false)
})
