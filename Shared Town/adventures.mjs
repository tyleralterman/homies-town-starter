// The one thing the town itself puts in someone's Inbox: now and then, their avatar and a
// friend's did something together that both really list as an interest. It is make-believe,
// so it only ever says what the avatars did. No AI, and no email or text goes out for it.
//
// Only passions on a finished profile are read. Nothing here is romantic or about closed
// subjects such as health, faith or money. Each line has to read well before "with Sam".
const book=[
 [/fiction|novel|fantasy|worldbuild|mytholog|storytell/,'Inventing a creature','Writing one very long scroll'],
 [/poet|spoken word/,'Holding a tiny poetry slam'],
 [/clown|circus/,'Honking through a clown bit'],
 [/magic: the gathering|yu-gi-oh|card games/,'Duelling with decks'],
 [/\bfilm|cinema|movie|documentar/,'Screening rough cuts','Yelling “action!” at the ducks'],
 [/photograph/,'Trading dramatic portraits'],
 [/perfum/,'Guessing mystery scents'],
 [/horse/,'Galloping on hobby horses'],
 [/robot|\bai\b|artificial intelligence|machine learning/,'Teaching a little robot to wave'],
 [/software|programm|coding|web development/,'Chasing a bug round a laptop'],
 [/startup|founder|entrepreneur/,'Launching a tiny rocket'],
 [/climate|garden|ecolog|rewild/,'Planting a wobbly little tree'],
 [/philosoph|\bideas\b/,'Chasing a big question round the Green'],
 [/theat(?:er|re)|\bacting\b|(?<!contact )improv/,'Rehearsing a secret scene in masks'],
 [/\bgames?\b|tabletop|chess/,'Arguing over the rules of a board game'],
 [/\bsing(?:ing|ers?)?\b|choir/,'Singing in almost-harmony'],
 [/music|guitar|drum|piano|songwrit/,'Starting a band'],
 [/\bwrit|journal|essay/,'Trading red pens'],
 [/\bbooks?\b|\breading/,'Swapping favourite books'],
 [/\bdanc|choreograph/,'Twirling ribbons','Inventing a dance move'],
 [/paint|draw|illustrat|\barts?\b/,'Painting terrible portraits'],
 [/design|architect/,'Sketching a treehouse on one big sheet'],
 [/cook|baking|\bfood\b/,'Tasting suspicious soup'],
 [/hik|walking|birding|nature|outdoors/,'Spotting birds'],
 [/\bteas?\b/,'Building a tower of teacups'],
 [/scien(?!ce fiction)|research|biolog|physics/,'Running a very small experiment'],
 [/communit|hosting|gathering/,'Hanging bunting for a party']
]
const closed=/therap|health|heal|medic|recover|sober|trauma|grief|spirit|relig|pray|church|tantra|dating|romanc|polyam|\bsex|erotic|drug|psychedel|money|invest|crypto|child|\bkids?\b|parent|famil|community design|curriculum/
const rowsFor=p=>{
 const words=(p.tags||[]).map(t=>String(t).toLowerCase()).filter(t=>!closed.test(t))
 return book.filter(([re])=>words.some(w=>re.test(w)))
}
// Everything these two could get up to, most particular first.
export function together(a,b){
 if(a.plainActivities||b.plainActivities)return []
 const theirs=new Set(rowsFor(b))
 return rowsFor(a).filter(r=>theirs.has(r)).flatMap(([,...lines])=>lines)
}
export const lines=book.flatMap(([,...l])=>l)
