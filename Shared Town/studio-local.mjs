import {giftGuide,giftFrom} from './workshop/gifts.mjs'
import {decode,fittings,planner} from './workshop/generate.mjs'
import {drawing,brief,vectorPrompt,usable} from './workshop/vector.mjs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'

import {check} from './town.mjs'

const drawingDefaults={structure:[],foundation:'ground',houseArt:[],garden:'',grounds:'none',finial:'none',windows:'classic',paint:'#eba56a',roof:'#20746a',trimColor:'#fff1c8'}
const folder=process.env.TOWN_STUDIO_DIR||join(homedir(),'Library','Application Support','Homies Studio')
const modelPath=join(folder,existsSync(join(folder,'designer.gguf'))?'designer.gguf':'model.gguf')
let resources,busy=false
async function load(){
 const require=createRequire(join(folder,'package.json'))
 const {getLlama,LlamaChatSession}=await import(pathToFileURL(require.resolve('node-llama-cpp')))
 const llama=await getLlama({build:'never'})
 const model=await llama.loadModel({modelPath})
 const context=await model.createContext({contextSize:6144})
 const grammar=await llama.createGrammarForJsonSchema({type:'object',properties:{edits:{type:'array',items:{type:'string'},maxItems:48}}})
 return {context,grammar,LlamaChatSession}
}
export function localStudio(measure){
 if(!existsSync(modelPath)||!existsSync(join(folder,'node_modules/node-llama-cpp/package.json')))return null
 return Object.assign(async(description,mode='avatar')=>{
  check(typeof description==='string'&&description.trim()&&description.length<=1200,'Use 1–1,200 characters.')
  check(!busy,'The studio is finishing another preview. Try again in a moment.',429)
  busy=true
  let sequence,session
  try{
   const {context,grammar,LlamaChatSession}=await(resources??=load().catch(e=>{resources=null;throw e}))
   const signal=AbortSignal.timeout(85000)
   async function plan(systemPrompt,input,maxTokens=1300,structured=mode==='gift'){
    sequence=context.getSequence()
    session=new LlamaChatSession({contextSequence:sequence,systemPrompt})
    const reply=await session.prompt(input,{grammar:structured?grammar:undefined,temperature:.65,maxTokens,signal})
    measure?.(sequence.tokenMeter.getState())
    session.dispose();session=null;sequence.dispose();sequence=null
    return structured?JSON.parse(reply).edits:reply
   }
   if(mode==='gift')return giftFrom(await plan(giftGuide,description.trim()),description)
   const fit=fittings(description,mode)
   // Keep native animated equipment for an exact fit. Unlisted objects are drawn from scratch.
   if(mode==='house'&&fit.shape&&fit.foundation)return {...drawingDefaults,...decode([],mode,description)}
   if(mode==='avatar'&&fit.mask&&(fit.legs||fit.aura)&&! /\b(?:with wings|tail|wearing|riding|and a |holding|carrying)\b/i.test(description))return {sculpt:[],aura:'none',...decode([],mode,description)}
   if(mode==='avatar'&&/^(?:[a-z -]*(?:glasses|hair|beard|suit|shirt|coat|dress|curls|hat|earrings|trousers|jeans|skin|moustache|shorter|taller|tall|bald|blonde)[a-z -]*)$/i.test(description.trim())&&!/\b(?:legs?|head|face|eye|tail|wings?|ride|back|costume|mask)\b/i.test(description)){
    const edits=await plan(planner(mode),description.trim(),450,true)
    return decode(edits.filter(line=>!line.includes('Art ')),mode,description)
   }
   const parts=mode==='house'?['house '+description]: (await plan(brief,description,235)).split('\n')
   const svg={}
   for(const line of parts){
    const match=line.match(/^[^a-z]*(head|back|face|leg|hat|chest|ride)\b[: -]*(.+)/i)
    let anchor=mode==='house'?'house':match?.[1].toLowerCase()
    if(anchor==='face'&&/\b(face|head|mask)\b/i.test(description))anchor='head'
    if(!anchor||svg[anchor]||Object.keys(svg).length>=4||anchor==='face'&&svg.head)continue
    const request=mode==='house'?description:match[2].slice(0,180)
    svg[anchor]=await plan(vectorPrompt(anchor),request,mode==='house'?1420:965)
    if(!usable(svg[anchor])&&signal.aborted===false)
     svg[anchor]=await plan(vectorPrompt(anchor),request+' — simple colorful icon, minimal curves, no comments',860)
   }
   return drawing(svg,mode,description)
  }catch(e){
   if(e.status===400)throw e
   check(false,'The local designer couldn’t finish. Try a shorter description or manual controls.',503)
  }finally{session?.dispose();sequence?.dispose();busy=false}
 },{local:true})
}
