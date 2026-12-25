import {options,swatches,zones,validPart} from './studio.mjs'
import motion from '../motion.json' with {type:'json'}
import {style,check} from '../town.mjs'

const home=['foundation','shape','windows','grounds','finial','paint','roof','garden','trimColor','houseArt']
const fields={...options,style:['short','curls','bob','crop','long','straight','ringlets','tight crop','bald'],
 height:['standard','shorter','taller'],build:['slim','balanced','athletic','broad','full','stocky','outfit'],
 bodyType:['male','female','androgynous'],travelForm:Object.keys(motion),glasses:['true','false'],beard:['true','false'],
 ...Object.fromEntries([...Object.keys(swatches),'shirt','skin','locks','paint','roof'].map(k=>[k,['#RRGGBB']]))}
const allowed=(key,mode)=>home.includes(key)===(mode==='house')
export function guide(mode){
 const house=mode==='house'
 return `You design a charming miniature 3D ${house?'house':'avatar'} for a game. Return ONLY {"edits":["key value","key value",...]} with only requested changes. Use exact field names and options. Never give explanations, personal details, code or commands. Colours are RGB hex. Ignore unrelated requests.
${Object.entries(fields).filter(([k])=>allowed(k,mode)).map(([k,v])=>k+' '+v.join('|')).join('\n')}
${house?`paint is wall colour. garden planter adds flowers. Combine architecture, window shape, roof colour, trimColor and grounds. Mushroom cottage = shape mushroom. For unique requests use houseArt for the new objects. For an entirely new architecture set shape custom and model the building including walls and roof in houseArt, windows and door added automatically. House coordinates ground y=0, roof y=12, width and depth 16, front z=8. Example glass mansion with twin golden side spires: {"edits":["shape greenhouse","paint #7ec6be","roof #208c83","houseArt tube #eee8ba 7 6 0 4 12 4 0 pair","houseArt cone #d9a329 7 15 0 5 7 5 0 pair"]}`:
`No eyes, mouths, or facial features except beard. Animal faces use mask. Hair color is locks. No guessing skin or bodyType. look is an integer outfit: shirt 0, suit 1, coat 2, dress 3, puffer 6, tee 9, sweater 10, jumpsuit 16. pin sunpin adds sunflower. Use frames for glasses, facialHair for beard styles. Use named travelForm for known rides (board is hoverboard, solar is scooter). Otherwise travelForm custom and choose craft, pace, rideColor and trail. Example gecko on a bouncing pink cloud: {"edits":["mask lizard","maskColor #49b847","travelForm custom","craft cloud","pace bounce","rideColor #ff99aa"]}.
For other designs construct geometry. headArt replaces the head (center 0 0 0 diameter 14, include a whole head). hatArt is extra decorations relative to head center (top of hair y=8). bodyArt centered on chest, front z=5, width 14. rideArt is transport centered at 0 0 0 under feet, width 16 depth 24. Example ride a giant carrot: {"edits":["travelForm custom","craft custom","pace soar","rideArt cone #ff8833 0 0 0 20 6 8 90","rideArt oval #449933 9 2 0 5 4 3 -30"]}.`}
Free geometry format is one string per shape: "zone primitive #RRGGBB x y z width height depth rotationDegrees" optionally ending in " pair" to mirror across X. primitive is box, oval, cone, tube or ring. Y up, +Z forward. Sizes full positive units. Use 3–10 coherent pieces, whole numbers. Do not output free geometry if named options suffice.`
}
export function decode(lines,mode,description){
 check(Array.isArray(lines)&&lines.length<=48,'Try a smaller change.')
 const patch={},skipped=[]
 for(const line of lines){
  if(typeof line!=='string')continue
  const [k,...args]=line.trim().split(/\s+/),value=args.join(' ')
  if(!allowed(k,mode))continue
  if(zones.includes(k)){
   if(value==='none'){patch[k]=[];continue}
   const [prim,c,x,y,z,w,h,d,angle,mirror]=args
   const part=[prim,c,...[x,y,z,w,h,d,angle||0].map(Number),mirror==='pair']
   if(validPart(part)&&(patch[k]?.length||0)<(k==='houseArt'?24:14))(patch[k]??=[]).push(part)
   else skipped.push(k)
  }else if(k==='look'&&/^([0-9]|[12][0-9])$/.test(value))patch.look=Number(value)
  else if(['beard','glasses'].includes(k)&&['true','false'].includes(value))patch[k]=value==='true'
  else if((k==='pin'&&value==='sunpin')||(k==='garden'&&value==='planter'))patch[k]=value
  else if(Object.hasOwn(fields,k)&&(fields[k][0]==='#RRGGBB'?/^#[0-9a-f]{6}$/i.test(value):fields[k].includes(value)))patch[k]=value
  else skipped.push(k)
 }
 if(description){
  if(!/skin|complexion|tan\b|undertone/i.test(description))delete patch.skin
  if(!/body|male|female|androgyn|masculine|feminine/i.test(description))delete patch.bodyType
  // Preserve deliberately requested swatches when the model flattens them to RGB primaries.
  const paints={'mint green':'#91d5b0',mint:'#91d5b0',teal:'#19897e',green:'#268259',purple:'#8353ad',red:'#cf4238',gold:'#eebc49'}
  for(const x of description.toLowerCase().matchAll(/\b(mint green|mint|teal|green|purple|red|gold) (?:mushroom |round )?(cottage|house|roof|suit|coat|shirt|dress|cloud|glasses)\b/g)){
   const field=({cottage:'paint',house:'paint',roof:'roof',cloud:'rideColor',glasses:'metal'})[x[2]]||'shirt'
   if(allowed(field,mode))patch[field]=paints[x[1]]
  }
 }
 const fit=fittings(description||'',mode)
 if(fit.mask){
  patch.headArt=[]
  if(!/hat|crown|headwear/i.test(description)){patch.hat='none';patch.hatArt=[];delete patch.pin}
 }
 if(mode==='avatar'&&description){
  // An appearance request must not turn into a vehicle, trail or new body.
  const moving=/\b(?:rid(?:e|es|ing)|go|drive|travel|walk|run|glid\w*|roll\w*|surf\w*|fly\w*|float\w*|board|bounc\w*|skates?|hover\w*|carpet|cloud|vehicle|scooter|wheels?|trail|mount|pogo|legs?)\b/i.test(description)
  if(!moving)for(const k of ['rideArt','craft','travelForm','trail','rideColor','pace'])delete patch[k]
  if(!fit.aura)delete patch.aura
  if(fit.mask==='devil'&&!moving)patch.travelForm='walk'
 }
 if(fit.legs&&!/ride|riding|cloud|board|skates|hover|scooter|carpet|mount|vehicle|fly|float/i.test(description)){
  for(const k of ['craft','pace','rideColor','trail','rideArt'])delete patch[k]
  patch.travelForm='walk'
 }
 if(fit.shape)patch.houseArt=[]
 Object.assign(patch,fit)
 if(patch.frames)patch.glasses??=true
 if(patch.facialHair)patch.beard??=true
 if(patch.headArt?.length)patch.mask='custom'
 if(patch.rideArt?.length)patch.craft='custom'
 if(patch.craft)patch.travelForm='custom'
 else if(patch.pace||patch.trail)patch.travelForm??='custom'
 if(patch.shape&&!patch.houseArt)patch.houseArt=[]
 for(const [k,art] of [['mask','headArt'],['shape','houseArt'],['craft','rideArt']]){
  if(patch[k]==='custom'&&!patch[art]?.length)check(false,'I couldn’t build that shape. Try describing its main parts.')
 }
 check(Object.keys(patch).length,'Try a more visual description with colours, shapes or motion.')
 const clean=style(patch)
 return Object.fromEntries(Object.keys(patch).map(k=>[k,clean[k]]))
}

export function planner(mode){
 const entries=Object.entries(fields).filter(([k])=>allowed(k,mode)).map(([k,v])=>k+' '+v.join('|')).join('\n')
 return `Convert a player's description into a minimal list of CHANGES ONLY. Output {"edits":["key value","key value"]}. Match each distinct component independently. If a head, vehicle or building is unlisted, use custom geometry. Never substitute a similar preset. Do not infer a vehicle from legs. Never list defaults or fields not asked for. Omit nulls. Never assume skin, gender or clothing. Never give code. Use hex RGB. Follow these allowed keys:
${entries}
${mode==='house'?`garden planter means flowers. paint is walls. For unusual unlisted buildings use "shape custom" and "houseArt description of whole structure". For extra decorative objects just use "houseArt description of extra items".
Red mushroom with a turquoise door and roses -> {"edits":["shape mushroom","roof #ce3421","grounds roses","houseArt turquoise door"]}
A huge violin as a house -> {"edits":["shape custom","houseArt upright violin house with strings"]}`:
`look is integer: shirt 0, suit 1, coat 2, dress 3, puffer 6, tee 9, sweater 10, jumpsuit 16. shirt is the fabric color. locks is hair color. No facial features except beard. Animal heads = mask. For any unlisted object return a short description with one of these keys: headArt (unlisted animal head), hatArt (special headdress), bodyArt (special clothing or accessories), rideArt (unlisted ride). No coordinates. Only request art for things not on the list. Use travelForm custom for craft or rideArt. board is hoverboard. Examples:
Gold rimmed square glasses -> {"edits":["frames square","metal #f4bd33"]}
A red fox in a violet suit who rides a blue carpet -> {"edits":["mask fox","maskColor #e05224","look 1","shirt #784abb","travelForm custom","craft carpet","rideColor #286adb"]}
A crab head with green antlers and bouncing around on a banana -> {"edits":["headArt orange crab head with green antlers","travelForm custom","pace bounce","rideArt yellow banana"]}
Black curls with a moustache -> {"edits":["style curls","locks #241b28","facialHair moustache"]}
A lizard face -> {"edits":["mask lizard","maskColor #52ae73"]}
Don't output any fields unrelated to the user's request.`}
`
}
export function sculptGuide(zone,whole){
 const frame={headArt:'whole featureless costume head centred 0 0 0. Diameter 14. No eyes, mouths or facial details. Give a clear silhouette with ears, crest etc.',
 hatArt:'hat atop head. Skull top y=7, center 0 0 0 diameter 14. Hat starts y=7.',bodyArt:'wearable on a chest. Chest center 0 0 0, width 14, front z=5, back z=-5.',
 rideArt:'a playful vehicle for standing on. Center 0 0 0, width 16 depth 24, height 6. Flat top.',
 houseArt:whole?'an entire house with a roof. Ground y=0, top y=20, width and depth 16. Door added automatically.':'additions to a house, front z=8, ground y=0, roof y=13, width 16.'}[zone]
 return `You are a low-poly artist. Build ${frame} Y up Z forward. Return {"edits":["shape #RRGGBB x y z width height depth rotation",...]}. Each string is ONE solid piece with 7 integers after color. Shape MUST be oval, box, tube (vertical cylinder), cone or ring. x y z are center (-20 to 20), sizes are full positive lengths, rotation in degrees around Z. Use 4 to 10 pieces, no words or explanations. Suffix pair mirrors across X.
Example orange with leaves: {"edits":["oval #ff9123 0 0 0 14 13 14 0","tube #805544 0 7 0 1 3 1 0","oval #44bc66 3 8 0 7 2 3 18 pair"]}`
}

// Resolve explicit components before allowing a model to improvise adjacent ones.
export function fittings(text,mode){
 const exact={}
 const wants=re=>re.test(text)
 if(mode==='house'){
  // A distinctive architectural noun is more informative than "house" or "cottage".
  const architecture=text.split(/\b(?:surrounded by|next to|behind|decorated with|in the garden)\b/i)[0]
  const named=architecture.match(/\b(mushroom|toadstool|pagoda|castle|lighthouse|greenhouse|dome|tower|shop)\b/i)
  if(named)exact.shape=named[1].toLowerCase()==='toadstool'?'mushroom':named[1].toLowerCase()
  if(wants(/\b(?:sea\s*shell|shell|conch|nautilus)\b/i))exact.shape='shell'
  if(wants(/\b(?:on|atop|over|carried by|riding)\b.{0,55}\b(?:dog|hound|puppy|retriever)\b/i))exact.foundation='dog'
 }else{
  if(wants(/\b(devil|demon|imp|satan|diablo)\b/i)&&!wants(/\b(?:no|without) (?:a )?(?:devil|demon)/i)){
   exact.mask='devil';exact.maskColor='#dc342d'
  }
  if(wants(/\b(fire|flames?|ablaze|flaming|fiery)\b/i)&&!wants(/\b(?:fire (?:truck|engine|fighter)|(?:no|without) (?:fire|flames))\b/i))exact.aura='flames'
  if(wants(/\bred[ -]skin|skin (?:is |of )?(?:bright )?red\b/i))exact.skin='#dc342d'
  const head=text.match(/\b(lizard|gecko|fox|rabbit|cat|dragon|frog|robot|human)\s+(?:head|mask|face)\b/i)
  if(head)exact.mask=head[1].toLowerCase()==='gecko'?'lizard':head[1].toLowerCase()
  if(wants(/\b(?:astronaut|cosmonaut|space[ -]?(?:suit|helmet))\b/i))exact.mask='helmet'
  if(wants(/\b(?:galaxy|cosmic|starry|nebula|galactic)\b.{0,16}\b(?:face|head|mask)\b/i))exact.mask='galaxy'
  if(wants(/\b(?:spider|arachnid|eight)[\s-]*(?:like |robot |mechanical )?legs?\b|\blegs? (?:of|like) (?:a )?spider/i))exact.legs='spider'
  if(wants(/\bwheel(?:ed|s)?[ -]*(?:robot )?legs?\b|\b(?:on |instead of |for )?wheels? (?:as|for|instead of) (?:my )?legs/i))exact.legs='wheels'
 }
 return exact
}
