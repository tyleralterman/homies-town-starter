// Reconstruct only bounded, passive drawing instructions. Never store or insert model markup.
export function ink(source){
 if(typeof source!=='string'||source.length>12000)return ''
 let out='',count=0
 for(const [,tag,attributes] of source.matchAll(/<(path|circle|ellipse|polygon|rect|line|polyline)\b([^<>]{1,1200})>/gi)){
  const fields=new Map()
  for(const [,k,v] of attributes.matchAll(/\s([\w-]+)\s*=\s*["']([^"']*)["']/g)){
   if(['fill','stroke'].includes(k)&&/^(?:none|white|black|#[\da-f]{3}(?:[\da-f]{3})?)$/i.test(v))fields.set(k,v)
   if(['x','y','width','height','x1','x2','y1','y2','cx','cy','r','rx','ry','stroke-width'].includes(k)&&/^-?\d{1,3}(?:\.\d+)?$/.test(v))fields.set(k,v)
   if((k==='d'||k==='points')&&/^[mzaqhlvcst\d,.\s+-]+$/i.test(v)&&!/[0-9]{5}/.test(v))fields.set(k,v)
  }
  if(tag==='rect'&&!count&&Number(fields.get('width'))>=198&&Number(fields.get('height'))>=198)continue
  if(tag==='path'&&!fields.has('d'))continue
  const element='<'+tag+Array.from(fields,([k,v])=>' '+k+'="'+v+'"').join('')+'/>'
  if(out.length+element.length>6400||++count>42)break
  out+=element
 }
 return out
}
export function safeLayers(list,house){
 if(!Array.isArray(list)||list.length>4)return []
 const valid=house?['house']:['head','face','hat','chest','back','leg','ride']
 return list.filter(p=>Array.isArray(p)&&p.length===2&&valid.includes(p[0])).map(([key,raw])=>[key,ink(raw)]).filter(p=>p[1]).filter((p,i,all)=>all.findIndex(q=>q[0]===p[0])===i)
}
