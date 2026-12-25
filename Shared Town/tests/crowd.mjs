import {enrol,change,newTown} from '../town.mjs'
export const day=86400000
export const start=Date.UTC(2026,0,1)
export function crowd(n=172){
 const town=newTown(false)
 for(let i=0;i<n;i++){
  const m=enrol(town,'synthetic-'+i)
  change(town,m,{op:'profile',profile:{name:'Player '+String(i+1).padStart(3,'0'),tags:['Music',['Art','Dance','Tea','Games'][i%4]],house:'House '+i,style:{look:i%12}}},start)
  change(town,m,{op:'prefs',prefs:{gift:true,prank:true,life:i%2===0}},start)
 }
 return town
}
