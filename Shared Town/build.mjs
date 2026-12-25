import fs from 'node:fs'
import {build} from 'esbuild'
import {designs} from './workshop/designs.mjs'
import {validate} from './workshop/validate.mjs'
import {places,validatePlaces} from './places/index.mjs'
import {skins,validateSkins} from './skins/index.mjs'
import {cover} from './skins/cover.mjs'
import {kit} from './original/kit.mjs'
validate(designs)
validatePlaces(places)
validateSkins(skins)
fs.mkdirSync('dist',{recursive:true})
const read=n=>fs.readFileSync('engine/'+n+'.js','utf8')
const base="import SunCalc from 'suncalc';import {places} from './places/index.mjs';import {skins as townSkins,skinToday} from './skins/index.mjs';import {leafLight,snow} from './skins/seasons.mjs';import {townWeather,realWeather,calmWeather,keptSnow,snowKeptUntil,weatherWord,yearDay} from './skins/weather.mjs';import {designs as pieces} from './workshop/designs.mjs';\n"
const rig=['loom','detail','faces','atelier','flyer','rig','steps','devices','rides']
const map=[...rig,'cast','rooms-live','extras','backdrop','geography','afterhours','programme','festival','movement','show','interiors','hair','footpaths','residents','cast-hooks','ornaments','world','lanes','surprises','neighbourhood','performance','lamplight','likeness','encounters','enchant','weather','skins','main']
function compile(name,code){
 return build({stdin:{contents:base+code,resolveDir:process.cwd()},bundle:true,outfile:'dist/'+name+'.js',minify:true,legalComments:'inline',loader:{'.webp':'dataurl'}})
}
await cover()
// The town is the finished original, imported whole by original/import.cjs.
const kitFile={name:'kit',setup(b){
 b.onResolve({filter:/^town-kit$/},()=>({path:'kit',namespace:'kit'}))
 b.onLoad({filter:/.*/,namespace:'kit'},()=>({contents:kit(base,rig),resolveDir:process.cwd()}))
}}
await build({stdin:{contents:"import SunCalc from 'suncalc';import * as kit from 'town-kit';import {planRoom,furnished,roomKinds,roomSpots,roomShelf,roomThing,onWall,roomMost,roomWalls,roomFloors,roomLights} from './interiors.mjs';import {skins as townSkins,skinToday} from './skins/index.mjs';import {leafLight,snow} from './skins/seasons.mjs';import {townWeather,realWeather,calmWeather,keptSnow,snowKeptUntil,weatherWord,yearDay} from './skins/weather.mjs';import coverImage from './dist/cover.webp';import marks from './dist/marks.json';\n"+fs.readFileSync('original/engine.js','utf8'),resolveDir:process.cwd()},bundle:true,outfile:'dist/map.js',minify:true,legalComments:'inline',loader:{'.webp':'dataurl'},plugins:[kitFile]})
// The map from before the original came over. TOWN_MAP=old on the server puts it back.
await compile('map-old',"import coverImage from './dist/cover.webp';import marks from './dist/marks.json';\n"+map.map(read).join('\n'))
await compile('studio',[...rig,'hair','lanes','neighbourhood','studio'].map(read).join('\n'))
// Small screens shouldn't have to decode a 7K terrain texture.
const {default:sharp}=await import('sharp')
for(const file of fs.readdirSync('terrain').filter(n=>/^(bg[0-5](-\d)?\.webp|depth(-\d)?\.png)$/.test(n))){
 const target='dist/small-'+file,src='terrain/'+file
 if(fs.existsSync(target)&&fs.statSync(target).mtimeMs>=fs.statSync(src).mtimeMs)continue
 const image=sharp(src)
 if(file.startsWith('depth')){
  const {data,info}=await image.resize({width:2700,kernel:'nearest'}).removeAlpha().raw().toBuffer({resolveWithObject:true})
  // Half a centimetre is close enough in the new land, and saves a fifth of the download.
  if(file!=='depth.png')for(let i=1;i<data.length;i+=3)data[i]=data[i]&252|2
  await sharp(data,{raw:info}).png({compressionLevel:9,adaptiveFiltering:true}).toFile(target)
 }
 else await image.resize({width:2700}).webp({quality:89}).toFile(target)
}
await build({entryPoints:['phone.mjs'],bundle:true,globalName:'TownPhone',format:'iife',minify:true,outfile:'dist/phone.js'})
// 3D gifts load only when one is on screen.
await build({entryPoints:['web/gift3d.js'],bundle:true,minify:true,format:'iife',legalComments:'inline',outfile:'dist/gift3d.js'})
// Lets the sign-in page match the season before the map loads.
await build({stdin:{contents:"import {skinToday} from './skins/index.mjs';const s=skinToday();if(s)document.documentElement.dataset.welcome=s.id",resolveDir:process.cwd()},bundle:true,minify:true,format:'iife',outfile:'dist/season.js'})
