import {giftGuide,giftFrom} from './workshop/gifts.mjs'
import {guide,decode} from './workshop/generate.mjs'
import {style,check} from './town.mjs'
import {designs} from './workshop/designs.mjs'

const choice=values=>({type:['string','null'],enum:[...values,null]})
const colour={type:['string','null'],pattern:'^#[0-9a-fA-F]{6}$'}
const toggle={type:['boolean','null']}
const properties={
 style:choice(['curls','short','bob','crop','long','straight','ringlets','tight crop','bald']),
 locks:colour,shirt:colour,skin:colour,glasses:toggle,beard:toggle,
 height:choice(['standard','shorter','taller']),build:choice(['outfit','slim','balanced','athletic','broad','full','stocky']),
 bodyType:choice(['androgynous','male','female']),
 pin:choice(['',...designs.filter(d=>d.slot==='head').map(d=>d.id)]),
 look:{type:['integer','null'],minimum:0,maximum:29}
}
const required=Object.keys(properties)
const schema={type:'object',properties:{...properties,edits:{type:['array','null'],items:{type:'string'}}},required:[...required,'edits'],additionalProperties:false}
export function avatarPatch(raw){
 const invalid='No usable AI preview. Try again or use the controls.'
 check(raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).length===required.length&&required.every(k=>Object.hasOwn(raw,k)),invalid,502)
 const canonical=style(raw),patch={}
 for(const k of required){
  if(raw[k]===null)continue
  check(raw[k]===canonical[k],invalid,502)
  patch[k]=raw[k]
 }
 check(Object.keys(patch).length,'Try describing hair, clothing, body or accessories.')
 return patch
}

export function avatarAI(key,request=fetch){
 if(!key?.trim())return null
 return async (description,mode='avatar')=>{
  check(typeof description==='string'&&description.trim()&&description.length<=1200,'Use 1–1,200 characters.')
  let result
  try{
   const response=await request('https://api.openai.com/v1/responses',{
    method:'POST',signal:AbortSignal.timeout(18000),redirect:'error',
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({model:'gpt-4.1-mini',store:false,instructions:(mode==='gift'?giftGuide:guide(mode))+' Use the edits array. Return null in all other properties.',input:description.trim(),
     max_output_tokens:1700,text:{format:{type:'json_schema',name:'avatar',strict:true,schema}}})
   })
   if(!response.ok)throw Error()
   const data=await response.json()
   if(data.status!=='completed')throw Error()
   const output=data.output.find(item=>item.type==='message').content
   if(output.length!==1||output[0].type!=='output_text')throw Error()
   result=JSON.parse(output[0].text)
  }catch{check(false,'AI unavailable. Try Preview words or adjust the controls.',503)}
  const {edits,...legacy}=result||{}
  if(mode==='gift')return giftFrom(edits||[],description)
  if(edits?.length)return decode(edits,mode,description)
  check(mode==='avatar','Try another house description.')
  return avatarPatch(legacy)
 }
}
