import sharp from 'sharp'
import {cases} from './cases.mjs'
const [out,...only]=process.argv.slice(2),list=cases.filter(c=>!only.length||only.includes(c[0])),cols=2
await sharp({create:{width:960*cols,height:480*Math.ceil(list.length/cols),channels:3,background:'#fff'}}).composite(list.map(([n],i)=>({input:out+'/'+n+'.png',left:i%cols*960,top:480*Math.floor(i/cols)}))).png().toFile(out+'/sheet.png')
