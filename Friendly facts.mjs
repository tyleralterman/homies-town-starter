// Which facts about someone who hasn't joined may be shown. A word shows only if
// it is on a list here, so anything new stays private until someone adds it.
// These are short sample lists. The live town's own lists stay private, so please
// don't add real people's details. The function names and shapes match the live file.
const list=s=>new Map(s.split('|').map(v=>[v.toLowerCase(),v]))
const interests=list('Art|Astronomy|Board games|Ceramics|Chess|Climbing|Cooking|Crafts|Cycling|Dance|Drawing|Film|Games|Gardening|Hiking|Magic|Music|Philosophy|Photography|Poetry|Reading|Robotics|Running|Singing|Tango|Tea|Theater|Writing|Yoga')
const work=list('Baker|Bike mechanic|Candle maker|Carpenter|Chef|Dance teacher|Engineer|Filmmaker|Gardener|Illustrator|Librarian|Magician|Musician|Photographer|Potter|Set designer|Singer|Teacher|Woodworker|Writer')
const offers=list('Carpentry|Cooking lessons|Dance teaching|Drawing lessons|Filmmaking|Singing|Woodworking')
const communities=new Map()
// The words in My town/friends.json are the owner's own choice, so they join the lists.
export function alsoAllow(words){
 for(const [name,allowed] of Object.entries({interests,work,offers,communities}))for(const w of words[name]||[])if(!allowed.has(w.toLowerCase()))allowed.set(w.toLowerCase(),w)
}
const line=v=>typeof v==='string'&&!/@|\d{5}|https?:/.test(v)?v.trim().slice(0,480):''
const pick=(allowed,values,n)=>[...new Set((Array.isArray(values)?values:[]).filter(v=>typeof v==='string').map(v=>allowed.get(v.trim().toLowerCase())).filter(Boolean))].slice(0,n)
export const friendlyFacts=(labels,links,own={})=>publicFacts({tags:labels?.Interests,work:labels?.Roles,offers:labels?.Skills,communities:labels?.Communities,bio:own.bio,know:own.know})
// Runs again on the way out, whatever a record claims to hold.
export const publicFacts=f=>({tags:pick(interests,f?.tags,18),work:pick(work,f?.work,12),offers:pick(offers,f?.offers,18),communities:pick(communities,f?.communities,12),projects:[],qualities:[],spirit:[],places:[],from:[],orgs:[],bio:line(f?.bio),know:line(f?.know),web:[]})
