import {safeLayers} from './ink.mjs'
// Only numeric geometry and these registered choices cross the member boundary.
export const options={
 shoulders:['regular','narrow','broad'],waist:['regular','tapered','full'],hips:['regular','narrow','wide'],
 stature:['regular','petite','elongated'],
 legs:['human','spider','wheels'],foundation:['ground','dog'],
 aura:['none','flames'],mask:['human','devil','helmet','galaxy','lizard','dragon','fox','cat','rabbit','frog','robot','custom'],
 frames:['round','square','oval','cat-eye','aviator','sunglasses','visor'],
 facialHair:['goatee','moustache','full','long','stubble','handlebar'],
 hat:['none','beret','beanie','cap','brim','petals','wrap','visor','crown','wizard','headphones'],
 earrings:['none','hoops','studs','drops','stars'],neckwear:['none','bow','pendant','pearls','scarf'],
 back:['none','butterfly','angel','bat','fairy','cape','pack'],
 pattern:['outfit','Plain','Stripe','Bloom','Wave','Check','LED','Sunset'],
 craft:['cloud','carpet','mushroom','comet','saucer','custom'],pace:['soar','bounce','spin','surf'],trail:['none','stars','bubbles','petals'],
 shape:['cottage','shell','dome','tower','shop','mushroom','castle','greenhouse','pagoda','lighthouse','custom'],
 windows:['classic','round','arched','diamond'],grounds:['none','roses','pines','lanterns','pond'],
 finial:['none','star','moon','spire','flag','weathervane'],
 emblem:['none','book','moon','leaf','star','sun','eye','note','spiral','film','heart','flower','diamond','mask','wave','flame','brush']
}
export const swatches={maskColor:'#4baf80',metal:'#b47b30',hatColor:'#662e67',backColor:'#378ea2',rideColor:'#ae7edc',trimColor:'#fff1c8'}
export const zones=['headArt','hatArt','bodyArt','rideArt','houseArt']
export function validPart(p){
 return Array.isArray(p)&&p.length===10&&['box','oval','cone','tube','ring'].includes(p[0])&&
  typeof p[1]==='string'&&/^#[a-f0-9]{6}$/i.test(p[1])&&
  p.slice(2,9).every(Number.isFinite)&&p.slice(2,5).every(n=>Math.abs(n)<=20)&&
  p.slice(5,8).every(n=>n>=.1&&n<=40)&&Math.abs(p[8])<=360&&typeof p[9]==='boolean'
}
export function studioStyle(s){
 const out={structure:safeLayers(s.structure,true),sculpt:safeLayers(s.sculpt,false)}
 for(const [k,list] of Object.entries(options))out[k]=list.includes(s[k])?s[k]:list[0]
 for(const [k,c] of Object.entries(swatches))out[k]=typeof s[k]==='string'&&/^#[a-f0-9]{6}$/i.test(s[k])?s[k]:c
 for(const k of zones){
  const a=s[k]
  out[k]=Array.isArray(a)&&a.length<=(k==='houseArt'?24:14)&&a.every(validPart)?a:[]
 }
 if(out.mask==='custom'&&!out.headArt.length)out.mask='human'
 if(out.shape==='custom'&&!out.houseArt.length)out.shape='cottage'
 if(out.craft==='custom'&&!out.rideArt.length)out.craft='cloud'
 return out
}
