// node tests/claude-designs/liveboard.mjs OUT.png DIR...  Each request beside its real result. Later folders win.
import {existsSync} from 'node:fs'
import sharp from 'sharp'
import {cases,more} from './cases.mjs'
const [out,...dirs]=process.argv.slice(2),list=[...cases,...more],W=640,H=430,cols=3,comp=[]
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;')
const wrap=t=>t.split(' ').reduce((l,w)=>{(l.at(-1)+' '+w).length>62?l.push(w):l[l.length-1]+=' '+w;return l},['']).map(x=>x.trim())
for(const [i,[n,,text]] of list.entries()){
 const f=dirs.map(d=>d+'/'+n+'.png').filter(existsSync).at(-1),left=i%cols*W,top=Math.floor(i/cols)*H
 comp.push({input:await sharp(f).resize(W-20).toBuffer(),left:left+10,top:top+10})
 comp.push({input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="100">${wrap(text).map((l,k)=>`<text x="14" y="${22+k*24}" font-family="Helvetica" font-size="19" fill="#222">${esc(l)}</text>`).join('')}</svg>`),left,top:top+322})
}
await sharp({create:{width:W*cols,height:H*Math.ceil(list.length/cols),channels:3,background:'#fff'}}).composite(comp).png().toFile(out)
