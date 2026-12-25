import {giftModel} from './gift-model.mjs'
// Keep legacy IDs stable. Interleave collections on the first page.
const collections={
 'Music & film':'📼 Mixtape|💿 Vinyl single|🎧 Studio headphones|🎹 Pocket piano|🎷 Brass saxophone|🎟️ Cinema tickets|🎥 Super 8 camera|🥁 Snare drum|🎻 Fiddle|🎙️ Karaoke mic',
 'Bakery':'🍰 Cake|🥧 Pear tart|🍪 Cookie tin|🥐 Butter croissants|🥖 Warm baguette|🧇 Sunday waffles|🍒 Cherry jam|🍩 Maple doughnut|🥮 Mooncakes|🥞 Pancake stack',
 'Curios':'🔮 Crystal ball|🌠 Shooting star|🪞 Enchanted mirror|🧿 Lucky charm|🪄 Magic wand|🪔 Wishing lamp|🐉 Pocket dragon|🌙 Slice of moon|🗝️ Secret key|🌀 Tiny portal',
 'Arts & letters':'📖 Book|🎨 Watercolours|🪶 Poetry zine|💌 Love letter|🧶 Handspun yarn|🎭 Theatre passes|🖋️ Fountain pen|🩰 Ballet slippers|📷 Instant camera|🧵 Embroidery kit',
 'Garden':'🪴 Plant|🌻 Sunflowers|🍄 Mushroom kit|🌷 Tulip bulbs|🐝 Bee hotel|🌿 Fresh basil|🌸 Cherry blossoms|🌱 Seeds to share|🌳 Mini oak|💐 Wild bouquet',
 'Pantry':'🫖 Tea set|☕ Coffee beans|🧺 Picnic basket|🧋 Bubble tea|🍯 Wild honey|🍜 Midnight ramen|🍫 Dark chocolate|🍓 Strawberries|🍨 Gelato duo|🍙 Rice balls',
 'Adventures':'⛺ Camping trip|🔭 Star chart|🚲 Tandem bike|🛶 Canoe trip|🏝️ Island escape|🚂 Train ride|🧭 Brass compass|🛹 Skateboard|🪁 Paper kite|🐚 Seashell',
 'Games':'🃏 Trick deck|♟️ Chess set|🎲 Lucky dice|🕹️ Arcade tokens|🧩 Jigsaw|🦆 Rubber duck|🫧 Bubble wand|🎮 Co-op game|⚽ Football|🤖 Toy robot',
 'Keepsakes':'🧣 Knitted scarf|🦋 Butterfly pin|🧸 Teddy bear|🕯️ Scented candle|🪭 Silk fan|🎀 Velvet ribbon|💎 Moonstone|🐌 Tiny glass snail|🕶️ Sunglasses|⌚ Pocket watch'
}
export const categories=Object.keys(collections)
const palette=['#75549b','#cd654b','#414c90','#1b7676','#43815c','#b57035','#377cac','#b75681','#a6484d']
export const originals=Array.from({length:10},(_,i)=>categories.map((category,j)=>{
 const [icon,...words]=collections[category].split('|')[i].split(' '),name=words.join(' ')
 const id=(!i&&['mixtape','cake','crystal','book','plant','tea'][j])||name.toLowerCase().replaceAll(' ','-')
 return {id,icon,name,category,color:palette[j],left:'✦',right:'✦'}
})).flat()
export const giftGuide='Design one illustrated gift from the description. Return exactly six strings in edits, in this order: a vivid concrete item name up to 36 characters, one emoji representing the item, a related emoji detail, a different emoji detail, one category chosen exactly from '+categories.join(', ')+', a rich background hex colour #rrggbb. No labels, no message, no names of people, no contact details. Example {"edits":["Midnight jazz picnic","🧺","🎷","🌙","Music & film","#503060"]}'
const symbols=/^(?:\p{Extended_Pictographic}\uFE0F?)(?:\u200d\p{Extended_Pictographic}\uFE0F?){0,3}$/u
export function giftDesign(d){
 const name=typeof d?.name==='string'?d.name.trim().replace(/\s+/g,' '):''
 if(!/^[\p{L}\p{M}\p{N} ’'!&.,()\-]{2,42}$/u.test(name)||/\d{5}|\.\w{2,}/.test(name))return
 if(!categories.includes(d.category)||typeof d.color!=='string'||!/^#[a-f\d]{6}$/i.test(d.color))return
 if(![d.icon,d.left,d.right].every(x=>typeof x==='string'&&(symbols.test(x)||x==='✦')))return
 const art=d.art&&['bottle','globe','round'].includes(d.art.vessel)?{vessel:d.art.vessel,subject:d.art.subject==='lighthouse'?'lighthouse':'symbol',sparks:d.art.sparks===true}:null
 // A gift made in 3D keeps its shape, or is refused. Gifts from before have none.
 const model=d.model===undefined?null:giftModel(d.model)
 if(d.model!==undefined&&!model)return
 return {...(art?{art}:{}),...(model?{model}:{}),name,icon:d.icon,left:d.left,right:d.right,category:d.category,color:d.color}
}
export function giftFrom(lines=[],description=''){
 let [name,icon,left,right,category,color]=lines.map(x=>x.trim())
 // Keep the main subject when the model confuses an attribute with the gift.
 const subject=description.toLowerCase().split(/\b(?:with|wearing|that has|carrying|riding)\b/)[0]
 const icons={dragon:'🐉',cat:'🐈',fox:'🦊',dog:'🐕',rabbit:'🐇',unicorn:'🦄',robot:'🤖',octopus:'🐙',whale:'🐋',frog:'🐸',turtle:'🐢',butterfly:'🦋',dinosaur:'🦕'}
 const key=Object.keys(icons).find(k=>new RegExp('\\b'+k+'\\b').test(subject))
 if(key){
  icon=icons[key]
  if(/spider[ -]legs|legs (?:of|like) (?:a )?spider/i.test(description)){
   name='Spider-legged '+key;left='🕸️';right='✦';category='Curios'
  }else if(!name?.toLowerCase().includes(key))name='Tiny '+key
 }
 const vessel=/\b(?:bottle|flask|jar)\b/i.test(description)?'bottle':/\b(?:snow ?globe|crystal ball|glass globe)\b/i.test(description)?'globe':'round'
 const beacon=/\blight\s*house\b/i.test(description),sparks=/firefl(?:y|ies)|lightning bugs|glowworms|sparkles/i.test(description)
 const art=beacon||vessel!=='round'?{vessel,subject:beacon?'lighthouse':'symbol',sparks}:null
 if(beacon){
  name='Lighthouse'+(vessel==='bottle'?' in a Bottle':vessel==='globe'?' Snow Globe':'')+(sparks?' with Fireflies':'')
  icon='🌊';left='✨';right='🌙';category='Curios';color='#16485a'
 }
 const symbol=(s,f)=>symbols.test(s)?s:f
 return giftDesign({art,name,icon:symbol(icon,'🎁'),left:symbol(left,'✨'),right:symbol(right,'⭐'),category:categories.includes(category)?category:'Keepsakes',color:/^#[a-f\d]{6}$/i.test(color)?color:'#356584'})
}
