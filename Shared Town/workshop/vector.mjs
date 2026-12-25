export const vectorPrompt=part=>`Write ONLY an SVG of the following ${part} in polished flat vector game art style, viewBox="0 0 200 200". Large iconic silhouette. Fill the frame. No background. 10–15 filled shapes, vivid high contrast palette of at least four colors, dark accents. Draw main silhouette then distinguishing details. Use mostly ellipses, polygons, circles, rect and short simple paths. Use fill="#hex" directly on each shape. No groups, transforms, gradients, text or comments. Compact code under 2000 characters. `+({
 house:'Show the requested object as a fantasy house. Keep its iconic silhouette with an inviting, clearly visible door drawn last. No scenery.',
 head:'Head only with distinctive ears, nose and expression. No human, neck or body. Symmetrical front view.',
 back:'Attach behind the waist, extend out to the side. Draw ONLY the accessory, not the wearer.',
 leg:'One whole articulated leg facing front. Draw joint, shin, and boot. No body.',
 face:'Draw just the accessory.'
}[part]||'Only the object, no wearer.')
export const usable=s=>new Set(s.match(/#[0-9a-f]{3,6}/gi)).size>=3&&/<\/svg>/i.test(s)
import {safeLayers} from './ink.mjs'
import {check} from '../town.mjs'
export function drawing(raw,mode,description){
 const home=mode==='house'
 if(raw.head&&raw.face)delete raw.face
 const parts=safeLayers(Object.entries(raw),home)
 check(parts.length&&parts.length===Object.keys(raw).length&&parts.every(([,data])=>data.length>90),'The drawing was incomplete. Try a shorter description.')
 if(home)return {structure:parts,foundation:'ground',houseArt:[],shape:'cottage',garden:'',grounds:'none',finial:'none',windows:'classic',paint:'#eba56a',roof:'#20746a',trimColor:'#fff1c8'}
 const patch={sculpt:parts}
 const has=k=>parts.some(p=>p[0]===k)
 if(has('head'))Object.assign(patch,{mask:'human',headArt:[],hat:'none',hatArt:[],pin:'',glasses:false,beard:false})
 if(has('leg'))patch.legs='human'
 if(has('ride'))Object.assign(patch,{travelForm:'custom',craft:'cloud',rideArt:[]})
 if(/\b(?:man|male)\b/i.test(description))patch.bodyType='male'
 if(/\b(?:woman|female)\b/i.test(description))patch.bodyType='female'
 return patch
}
export const brief=`Split the requested avatar into independent drawing briefs. Return ONE line per requested part. Start each line with the exact attachment name then give a 12-word concrete description of its color and defining shapes. Include every explicitly requested object, nothing else. Choices: head for replacement heads or animal faces, face for small accessories, hat for headdresses, chest for garments, back for appendages or wings, leg for one leg including foot (game duplicates it), ride for vehicles. No markdown or preamble. Example for "a panda in a gold crown riding a watermelon":
head White panda head with protruding round black ears, dark eye patches, little nose
hat Crown of gold with a large ruby set on its central point
ride Curved watermelon wedge with dark green rind, red flesh, black seeds`
