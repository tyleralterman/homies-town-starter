// Who belongs at this town's own landmarks. Server only: never import this from a page.
import {crews} from './own-people.mjs'
// Adds crew {person id: spot} and room names to a place, for a signed-in friend. Only
// people that friend can already see, by the id they already have. No record keys go out.
export function ownCrew(v,visible,state,scenery,list=crews,now=Date.now()){
 v.places=v.places.map(p=>{
  const own=list[p.id]
  if(!own)return p
  const crew={}
  for(const {key,spot,from} of own.crew){
   // Busy elsewhere until then.
   if(from&&now<Date.parse(from))continue
   // Someone who joined before characters were noted is found the way the map finds them.
   const record=scenery?.record?.(key),phone=record&&scenery.holder?.(state,record)
   const member=state.members.find(m=>m.profile.name&&(m.character===key||phone&&m.phone===phone)),id=member?.id||scenery?.idOf?.(key)
   if(id&&visible.has(id))crew[id]=spot
  }
  return {...p,crew,boards:own.boards}
 })
}
