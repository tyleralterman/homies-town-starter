// A daily number of texts or emails for the whole town, and an honest answer once it is used up.
// Only numbers and addresses the town knows are counted, so saying "used up" the moment one more
// is counted could show that somebody lives here. So the answer is the same for everyone, it changes
// only every two minutes, and it comes a little early, by a different amount each day.
import {randomInt} from 'node:crypto'
const day=86400000,often=120000
export function daily(n,{now=Date.now,early=randomInt}={}){
 let from=-Infinity,used=0,stop=n,looked,over=false
 const turn=()=>{
  const t=now(),at=Math.floor(t/often)
  if(t-from>=day){from=t;used=0;over=false;looked=at;stop=n-early(Math.ceil(n*.05),Math.ceil(n*.15)+1)}
  if(at!==looked){looked=at;over=used>=stop}
 }
 return {
  // Counts one more, or throws if there is no room at all.
  take(){turn();if(used>=n)throw Object.assign(Error('Try again a little later.'),{status:429});used++},
  get over(){turn();return over}
 }
}
export const outOfTexts='The town has sent all the sign-in texts it can today. Use email instead, or try your number again tomorrow.'
export const outOfMail='The town has sent all the sign-in emails it can today. Use your phone number instead, or try again tomorrow.'
