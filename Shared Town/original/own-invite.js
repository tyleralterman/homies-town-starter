// Invitations. Someone doing one of their own activities at a place draws in the
// neighbours it would interest, so it becomes a shared one. Who is drawn is worked
// out from the activity's place and poses against the interests the town already
// holds for each person (the same lists that decide who joins a circle). Nothing
// new is read from a profile here, and with no own activities (a visitor who has
// not signed in) every weight is 1.
const ownDrawPlace={music:['music'],records:['music'],dance:['movement','music'],stage:['play'],circus:['play'],film:['colour','play'],
 writing:['books'],books:['books'],campus:['ideas','building'],school:['ideas'],technology:['building','ideas'],
 studio:['colour'],gallery:['colour'],garden:['wild','food'],market:['food'],hosting:['food','places'],
 dream:['building','colour']}
const ownDrawPose={
 yoga:[['movement','wonder'],['move','still']],ground:[['movement','wonder'],['move','still']],breathe:[['wonder','movement'],['still','move']],
 still:[['wonder'],['still']],bowl:[['wonder','music'],['still']],arc:[['movement'],['move']],balance:[['movement','play'],['move']],leanin:[['movement'],['move']],
 step:[['movement','music'],['move']],rhythm:[['movement','music'],['move']],circle:[['movement'],['move']],tango:[['movement','music'],['move']],mirror:[['movement','play'],['move']],freeze:[['movement','play'],['move']],
 sing:[['music'],['voice','choir']],mic:[['music','play'],['voice']],conduct:[['music'],['conductor','choir']],pulse:[['music'],['decks']],echo:[['music'],[]],synth:[['music'],['keys']],phones:[['music'],['decks']],
 guitar:[['music'],['keys','voice']],bass:[['music'],['decks','keys']],violin:[['music'],['keys']],cello:[['music'],['keys']],drum:[['music','movement'],['decks']],
 leaf:[['books'],[]],scribe:[['books'],[]],typing:[['books','ideas'],[]],journal:[['books'],[]],notes:[['ideas'],[]],
 sketch:[['colour'],['sketch']],board:[['colour','ideas'],['sketch','teach']],easel:[['colour'],['sketch']],wheel:[['colour','building'],['sketch']],frame:[['colour'],['camera']],camera:[['colour'],['camera']],clapper:[['colour','play'],['camera']],
 pose:[['play'],['clown','puppet']],door:[['play'],['clown']],puppet:[['play'],['puppet']],juggle:[['play','movement'],['clown']],hat:[['play','wonder'],['magicDeck']],fence:[['play','movement'],['move']],
 deal:[['play'],['table','pokerStudy','magicDeck']],deckhand:[['play'],['table','magicDeck','pokerStudy']],pieces:[['play','ideas'],['table','rpg']],handheld:[['play'],['handheld']],toss:[['play'],[]],treasure:[['play','books'],['rpg']],
 blueprint:[['building','ideas'],['lab']],tinker:[['building'],['lab']],sample:[['wild','ideas'],['lab','grow']],solar:[['building','wild'],['lab']],scrap:[['building'],['lab']],patch:[['building'],['lab']],model:[['building','places'],['host']],
 water:[['wild'],['grow']],taste:[['food'],['cook']],meal:[['food'],['cook']],tea:[['food','wonder'],['cook','host']],townmap:[['places'],['host']],guide:[['places'],['host']],bow:[['places','food'],['host']],eventPlan:[['places'],['eventPlan','host']],chairs:[['places'],['host','eventPlan']],
 watch:[['wild','wonder'],[]],stars:[['wonder','ideas'],[]],point:[['ideas'],['teach']],talk:[['ideas'],[]]}
// Poses a neighbour can simply do alongside. For the rest they watch, then clap.
const ownAlong=['yoga','ground','breathe','still','arc','balance','step','rhythm','circle','sketch','juggle','drum','sing','leaf','scribe','notes','water','watch','stars','tinker']
const ownDrawn=new WeakMap()
function ownDraws(e){
 let d=ownDrawn.get(e);if(d)return d
 const themes=new Set(ownDrawPlace[e.place]||[]),practice=new Set()
 for(const m of e.modes){const row=ownDrawPose[m];if(row){row[0].forEach(k=>themes.add(k));row[1].forEach(k=>practice.add(k))}}
 ownDrawn.set(e,d={themes,practice});return d
}
// How strongly person c is drawn to activity e: 0 means not at all.
function ownPull(c,e){
 const d=ownDraws(e)
 return (c.practice||[]).filter(k=>d.practice.has(k)).length*2+(c.muse?.themes||[]).filter(k=>d.themes.has(k)).length
}
// A weight for choosing where to go: more for a place where someone already there
// has an activity of their own that suits both the place and this person.
function ownCall(c,company,kind){
 if(!kind||!company.length)return 1
 let best=0
 for(const q of company)for(const e of q.customs||[])if(ownFits(e,kind))best=Math.max(best,ownPull(c,e))
 return best?1+1.6*Math.min(best,4):1
}
// A solo activity opened up to company: the owner carries on, the others join in.
function ownOpen(group,place){
 return group.flatMap(c=>(c.customs||[]).filter(e=>e.alone&&ownFits(e,place)).filter(e=>group.some(q=>q!==c&&ownPull(q,e)))
  .map(e=>[c,{caption:e.caption,place:e.place,alone:false,modes:[e.modes[0],ownAlong.includes(e.modes[0])?e.modes[0]:'watch',ownAlong.includes(e.modes[0])?e.modes[0]:'clap']}]))
}
