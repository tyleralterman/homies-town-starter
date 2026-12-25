// The part of someone's original look that visitors may see: how their avatar
// and house appear, and nothing about why. Themes, activity roles, districts and
// everything under "held" stay behind. So does the moon, which can hint at who
// lives together.
const flags=['little','squareFrames','elfEars','plaits','fringe','bushy','goldEarrings','freckles','beard','stubble','scarf','glasses','visor','silver','noStud','whiteBrows','longLimbs']
const words=['figure','style','collarEdge','frameSize','travelForm'],numbers=['part','volume','coatIndex','build','height','hairDrop']
const shapes=['lotus','lens','round','tent','pages','orbit','ribbon','glass','flower','fold','fan','saw','terrace','pagoda','chapel','spire']
const details=['pool','garden','stage','lantern','vines','library','tower','marquee','pipes','gallery','film','signal','cafe','threeLights','bell','aurora','arch','solar']
const motifs=['wave','note','eye','mask','book','leaf','brush','heart','diamond','flower','sun','star','spiral','film','flame']
const word=v=>typeof v==='string'&&/^[\w -]{1,24}$/.test(v)?v:undefined
const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:undefined
const kept=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined))
export function publicLook(stage){
 const f=stage?.features,b=stage?.blueprint
 if(!f||!b||!Number.isInteger(stage.look)||!shapes.includes(b.shape)||!color(b.roof)||!color(b.wall)||!color(f.skin)||!color(f.locks))return
 const c=f.clothes||{},features={skin:f.skin,locks:f.locks}
 for(const k of flags)if(f[k]===true)features[k]=true
 for(const k of words)features[k]=f[k]===true?true:word(f[k])
 for(const k of numbers)if(Number.isFinite(f[k]))features[k]=f[k]
 const swatch=Array.isArray(c.swatch)?c.swatch.map(color):[]
 features.clothes=kept({cut:word(c.cut),print:word(c.print),finish:word(c.finish),hoops:c.hoops===true||undefined,swatch:swatch.length&&swatch.every(Boolean)?swatch:undefined})
 return {look:stage.look,features:kept(features),
  blueprint:{shape:b.shape,detail:details.includes(b.detail)?b.detail:'garden',roof:b.roof,wall:b.wall},
  design:kept({color:color(stage.design?.color)||b.roof,motif:motifs.includes(stage.design?.motif)?stage.design.motif:'star'})}
}
