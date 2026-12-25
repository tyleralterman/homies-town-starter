// What stands inside each home. The server uses this to check an owner's choices,
// and the map uses it to furnish every home, so the two always agree.
// A home nobody has touched is furnished from the interests, work and skills its
// owner already shows in town. Nothing else about them is read, and nothing private
// can be: a word that isn't listed below simply does nothing.
export const roomKinds={
 big:{piano:['🎹','Piano'],decks:['🎧','Record decks'],drums:['🥁','Drum kit'],guitars:['🎸','Guitars'],barre:['🩰','Mirror and barre'],disco:['🪩','Mirror ball'],zen:['🪨','Paper screens'],mats:['🤸','Mats and ball'],theatre:['🎭','Little theatre'],puppets:['🧸','Puppet booth'],wardrobe:['👗','Costume rail'],books:['📚','Tall bookshelf'],writing:['✍️','Writing desk'],easel:['🎨','Easel'],pottery:['🏺','Potter’s wheel'],photos:['📷','Camera and prints'],sewing:['🧵','Sewing corner'],cinema:['🎬','Home cinema'],kitchen:['🍳','Kitchen'],coffee:['☕','Coffee bar'],feast:['🍽️','Long table'],computer:['🖥️','Computer desk'],robot:['🤖','Robot bench'],lab:['⚗️','Little lab'],model:['🏙️','Model city'],ideas:['💡','Wall of ideas'],chalk:['🍎','Chalkboard'],circle:['🛋️','Two armchairs'],plants:['🪴','Plant wall'],energy:['🌬️','Wind and sun'],fish:['🐠','Aquarium'],arcade:['🕹️','Arcade machine'],magic:['🎩','Magic table'],horse:['🐴','Rocking horse'],bike:['🚲','Bicycle'],boat:['🛶','Rowing boat'],climb:['🧗','Climbing wall'],scent:['🌸','Perfume shelves'],fire:['🔥','Fireplace'],hammock:['😴','Hammock']},
 small:{table:['📖','Coffee table'],chess:['♟️','Chess'],cards:['🃏','Card game'],tea:['🫖','Tea for two'],globe:['🌍','Globe'],cat:['🐈','Sleepy cat'],mic:['🎤','Microphone'],steps:['👣','Dance steps'],telescope:['🔭','Telescope'],juggling:['🤹','Juggling balls'],gramophone:['🎶','Gramophone'],clapper:['🎞️','Film reels'],paints:['🖌️','Paint pots'],helper:['🦾','Tiny robot'],candles:['🕯️','Candles'],terrarium:['🌿','Terrarium'],cushions:['🧘','Cushions'],rocket:['🚀','Model rocket']},
 wall:{window:['🪟','Window'],prints:['🖼️','Your interests'],masks:['👺','Masks'],discs:['💿','Records'],map:['🗺️','Map'],lights:['✨','String lights'],moons:['🌙','Moon phases'],clock:['🕰️','Clock'],bunting:['🎏','Bunting'],quilt:['🧶','Quilt'],shelf:['🌱','Plant shelf'],neon:['💗','Neon heart']}
}
// Things an owner can add that no home is given by itself.
export const roomExtras={
 sofa:['🛋️','Sofa'],loveseat:['💗','Love seat'],armchair:['🪑','Armchair'],chair:['🪑','Wooden chair'],rocker:['🪑','Rocking chair'],beanbag:['🫘','Bean bag'],stool:['🪑','Stool'],bench:['🪑','Bench'],swing:['🥚','Hanging chair'],throne:['👑','Throne'],
 dining:['🍽️','Dining table'],round:['⚪','Round table'],marble:['☕','Café table'],side:['🟤','Side table'],low:['🟫','Low table'],console:['🗄️','Drawers'],
 bed:['🛏️','Bed'],daybed:['🛏️','Day bed'],lamp:['💡','Floor lamp'],tablelamp:['💡','Table lamp'],stove:['🔥','Wood stove'],tree:['🎄','Holiday tree'],rugRound:['🟠','Round rug'],rugStripe:['🟥','Fringed rug'],rugRings:['🎯','Ring rug'],rugSun:['🌞','Sun rug'],
 palm:['🌴','Palm'],cactus:['🌵','Cactus'],sunflowers:['🌻','Sunflowers'],vase:['💐','Vase of flowers'],bonsai:['🌳','Bonsai'],
 artSea:['🌅','Sea at sunset'],artPeaks:['🏔️','Mountains'],artStars:['🌌','Starry night'],artWave:['🌊','Great wave'],artShapes:['🔶','Shapes'],artFields:['🟧','Colour fields'],artBouquet:['💐','Bouquet'],artFruit:['🍐','Pears'],artCat:['🐈','Portrait of a cat'],artCity:['🌆','City at night'],artKoi:['🎏','Koi'],artForest:['🌲','Birch forest'],artBalloon:['🎈','Balloons'],artMoon:['🌕','Moon and crane'],artLines:['〰️','One line'],artDesert:['🏜️','Desert'],
 tabby:['🐈','Ginger cat'],blackcat:['🐈‍⬛','Black cat'],golden:['🐕','Golden dog'],corgi:['🐕','Corgi'],spotty:['🐕','Spotted dog'],rabbit:['🐇','Rabbit'],fox:['🦊','Fox'],hedgehog:['🦔','Hedgehog'],tortoise:['🐢','Tortoise'],duck:['🦆','Duck'],parrot:['🦜','Parrot'],dragon:['🐉','Little dragon']
}
const rugs=['rugRound','rugStripe','rugRings']
// The decorating shelf. Everything in the town is on it exactly once.
export const roomShelf=[
 ['🪑','Seats',['sofa','loveseat','armchair','circle','chair','rocker','beanbag','stool','bench','swing','throne','cushions','hammock']],
 ['🍽️','Tables',['dining','round','marble','side','low','console','table','feast','tea','writing','computer']],
 ['🖼️','Paintings',Object.keys(roomExtras).filter(k=>k.startsWith('art'))],
 ['🐕','Pets',['tabby','blackcat','cat','golden','corgi','spotty','rabbit','fox','hedgehog','tortoise','duck','parrot','dragon','fish']],
 ['🛏️','Cosy',['bed','daybed','lamp','tablelamp','candles','fire','stove','tree',...rugs,'rugSun','kitchen','coffee']],
 ['🪴','Plants',['palm','plants','cactus','sunflowers','vase','bonsai','terrarium','shelf']],
 ['🪟','Walls',['window','prints','masks','discs','map','lights','moons','clock','bunting','quilt','neon']],
 ['🎹','Music',['piano','guitars','drums','decks','gramophone','mic','disco','barre','steps']],
 ['🎨','Making',['books','easel','paints','pottery','photos','sewing','wardrobe','lab','robot','helper','model','ideas','chalk','scent','energy']],
 ['🎲','Play',['arcade','cinema','clapper','theatre','puppets','magic','chess','cards','juggling','globe','telescope','rocket','horse','bike','boat','climb','mats','zen']]
]
export const roomThing=id=>typeof id!=='string'?null:Object.hasOwn(roomExtras,id)?roomExtras[id]:['big','small','wall'].map(k=>Object.hasOwn(roomKinds[k],id)?roomKinds[k][id]:null).find(Boolean)||null
export const onWall=id=>Object.hasOwn(roomKinds.wall,id)||Object.hasOwn(roomExtras,id)&&id.startsWith('art')
export const roomMost=40
// Two floors. Each has a left, a right, a middle and a wall.
export const roomSpots={a:'big',b:'big',e:'small',g:'wall',c:'big',d:'big',f:'small',h:'wall'}
// Where each of those is: which floor, how far across, and how far forward (in hundredths).
const roomPlaces={a:[0,-250,-95],b:[0,228,-95],e:[0,-10,-72],g:[0,-10,0],c:[1,-250,-95],d:[1,228,-95],f:[1,-10,-72],h:[1,-10,0]}
// Everything in a room is one short row: what it is, floor, across, forward (or up, on
// a wall), and how many eighths of a turn.
export const furnished=(pieces,rug)=>[[rug,0,-10,85,0],[rug,1,-10,85,0],...Object.keys(roomPlaces).filter(k=>pieces[k]&&pieces[k]!=='none').map(k=>[pieces[k],...roomPlaces[k],0])]
export const roomWalls=['#0e5a5e','#7c3150','#31517c','#8a4a2c','#2f6a4c','#573a72','#a8623c','#35607a','#8b6f3a','#b5617c','#e8d3ae','#263349']
export const roomFloors={wood:'Wood',dark:'Dark wood',tile:'Tiles',mat:'Straw mat',stone:'Stone'}
export const roomLights={warm:'#ffb148',rose:'#ff7f8f',mint:'#7ff0cf',moon:'#a9c4ff'}
// The first match for each word wins, so narrow words come before broad ones.
const themes=[
 [/butoh/i,['zen','barre'],['candles','steps'],['moons','masks']],
 [/tango|salsa|zouk|swing|ballroom/i,['disco','barre'],['gramophone','steps'],['lights','discs']],
 [/5 ?rhythms|ecstatic|\bdj|techno\b|raves?\b|house music/i,['disco','decks'],['steps','cushions'],['neon','lights']],
 [/contact improv|acro|martial|aikido|pilates|gymnast|fenc(er|ing)|sword/i,['mats','barre'],['cushions','steps'],['bunting','quilt']],
 [/perfum|scents?\b|fragran/i,['scent'],['candles'],['shelf']],
 [/puppet/i,['puppets','theatre'],['juggling'],['masks']],
 [/clown|circus|juggl|alter ego|comed|improv\b/i,['wardrobe','puppets','theatre'],['juggling','mic'],['bunting','masks']],
 [/magic: the|board game|poker|chess|tabletop|role.?play|yu-?gi|everdell/i,['arcade','books'],['cards','chess'],['map','clock']],
 [/\bmagic\b|\bmagician/i,['magic'],['cards','candles'],['moons','masks']],
 [/video game|\bgam(e|es|ing|er)\b/i,['arcade','computer'],['chess','cards'],['neon','map']],
 [/costume|fashion|sewing|textile|knit|wardrobe/i,['sewing','wardrobe'],['paints'],['quilt','bunting']],
 [/theat|\bact(ing|or|ress)\b|perform|playwr|stage(craft| )|opera\b/i,['theatre','wardrobe'],['mic','candles'],['masks','lights']],
 [/film|movie|cinema|documentar|screenwr|video/i,['cinema','photos'],['clapper'],['prints','lights']],
 [/photo/i,['photos'],['clapper'],['prints']],
 [/drum|percussion/i,['drums'],['gramophone'],['discs']],
 [/guitar|bass(ist)?\b|ukulele|banjo/i,['guitars'],['mic'],['discs']],
 [/sing(ing|ers?)?\b|choirs?\b|vocal|voice|rap(per|ping)?\b|choral|conducting|podcast|public speak/i,['piano','guitars'],['mic','gramophone'],['discs','lights']],
 [/music|piano|song|composer|\bband\b|sound|cello|violin|concert|blues|\bedm\b|\bphish\b/i,['piano','decks','guitars','drums'],['gramophone','mic'],['discs','neon']],
 [/danc|choreo|ballet|movement (?!build)|somatic movement/i,['barre','disco','decks','mats'],['steps','gramophone'],['lights','neon','bunting','prints']],
 [/potter|ceramic|sculpt|clay/i,['pottery','easel'],['paints'],['shelf']],
 [/paint|draw|illustrat|visual art|\bart\b|artist|craft|watercolou?r|woodwork|\bmaker\b|animation/i,['easel','pottery'],['paints'],['prints','quilt']],
 [/architect|urban|cit(y|ies)\b|interior|lighting design|housing/i,['model'],['globe'],['map','lights']],
 [/design/i,['model','easel','ideas'],['paints'],['prints','clock']],
 [/robot|hardware|3d print/i,['robot'],['helper'],['clock']],
 [/horse|equestr/i,['horse'],['globe'],['map']],
 [/climb|bouldering|ski(ing|er)|snowboard/i,['climb'],['globe'],['map']],
 [/cycl|bik(e|ing)/i,['bike'],['globe'],['map']],
 [/row(ing|ers?)\b|sail|surf|kayak|swim|boat|ocean/i,['boat','fish'],['globe'],['map']],
 [/climate|clean energy|solar|sustainab|ecolog|regenerat|conservation|environment/i,['energy','plants'],['terrarium','globe'],['shelf','map']],
 [/garden|nature|plant|forag|forest|farm|hik|camping|outdoor|bird/i,['plants','hammock'],['terrarium'],['shelf','window']],
 [/astronom|(outer )?space( (explor|travel|scien|tech|flight)|craft|flight)|physics|astrophys|cosmo/i,['lab','computer'],['telescope','rocket'],['moons']],
 [/scien|biolog|biotech|neuro|chemi|experiment/i,['lab','fish'],['telescope','terrarium'],['moons','map']],
 [/bak(er|ing)|cook|chef|food|cuisine|ferment|dinner|restaurant|potluck/i,['kitchen','feast'],['tea'],['shelf','clock']],
 [/coffee/i,['coffee'],['table'],['clock']],
 [/\btea\b/i,['zen','kitchen'],['tea'],['shelf']],
 [/fiction|novel|storytell|fantasy|memoir|worldbuild|mytholog|short stories/i,['writing','books','fire'],['globe','table'],['map','moons']],
 [/poe(t|m)|essay|writ(er|ing)|author|journalis|publish|edit(or|ing)|blog|critic/i,['writing','books'],['table','candles'],['prints','window']],
 [/book|read(ing|ers?)?\b|literat|philosoph|ethic|histor|anthropolog|polymath/i,['books','fire','circle'],['globe','chess','table'],['map','clock']],
 [/teach|educat|professor|tutor|school|university|mentor|instructor|workshop|montessori|curriculum/i,['chalk','books'],['globe','rocket'],['map','clock']],
 [/\bai\b|software|program|engineer|technolog|coding|computer|computing|cyber|developer|web dev|open source|protocol|machine learning|distributed|crypto/i,['computer','robot'],['helper','rocket'],['neon','clock']],
 [/research/i,['books','ideas','lab'],['telescope','globe'],['map','clock']],
 [/founder|startup|entrepreneur|\bceo\b|cofounder|invest(ing|ors?|ments?)?\b|venture|accelerator|product manage|strateg|operations|business|marketing|innovation|futuris|project manage|building products|starting projects/i,['ideas','computer','circle'],['rocket','table'],['clock','prints']],
 [/host|communit|co-?living|festival|salon|organi[sz]er|gathering|nonprofit|event (plan|prod)|live events|part(y|ies)\b|volunteer/i,['feast','circle','fire'],['tea','cushions'],['bunting','lights']],
 [/facilitat|coach|listening/i,['circle','fire'],['cushions','tea'],['window','lights']],
 [/meditat|breath|yoga|qi ?gong|tai chi/i,['zen','plants'],['cushions','candles'],['moons','shelf']]
].map(([test,...things])=>[new RegExp('\\b(?:'+test.source+')','i'),...things])
// Words about health, love, faith, substances or politics never furnish a room, even
// when another part of the same phrase would. They are left out of the pictures too.
const personal=/\b(dating|matchmak|relationship|romanc|intima|sex|tantra|polyam|kink|therap|heal|trauma|mental|anxi|depress|adhd|autis|neurodiv|recover|sober|addict|psychedelic|drug|cannabis|marijuana|ayahuasca|mushroom|wine|beer|cocktail|medic(al|ine)|doctor|nurs(e|ing)|patient|relig|christian|catholic|church|jewish|judaism|muslim|islam|buddh|hindu|spiritual|pray|politic)/i
const spare={big:['books','plants','fire','circle','hammock','kitchen','coffee','fish','bike','arcade','cinema'],small:['table','cat','tea','globe','terrarium'],wall:['window','clock','shelf','lights','quilt']}
const fields=['tags','work','interests','offers','skills']
const words=p=>p.fixed?[]:[...new Set(fields.flatMap(k=>Array.isArray(p[k])?p[k].filter(w=>typeof w==='string'&&!personal.test(w)):[]))]
const spin=(list,n)=>list.map((_,i)=>list[(i+n)%list.length])
// The plot stays the same for ever, so a room does too.
const seedOf=n=>{let h=Math.imul((n|0)+1,2654435761);h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>0}
export function planRoom(p){
 const seed=seedOf(p.plot),mine=[],room=cleanRoom(p.room),own=room.pieces||{},pieces={}
 for(const w of words(p)){const k=themes.findIndex(t=>t[0].test(w));if(k>=0&&!mine.includes(k))mine.push(k)}
 for(const [col,kind] of ['big','small','wall'].entries()){
  const spots=Object.keys(roomSpots).filter(k=>roomSpots[k]===kind),used=new Set(spots.map(k=>own[k]).filter(Boolean))
  // One thing from each interest first, then a second from each, then something homely.
  const lists=mine.map(k=>spin(themes[k][col+1],seed>>>4)),queue=[]
  for(let i=0;i<4;i++)for(const l of lists)if(l[i])queue.push(l[i])
  // Most homes have a window, wherever there's room for one.
  if(kind==='wall'&&(!lists.length||seed>>>11&3))queue.splice(1,0,'window')
  // Nobody's home should be all work. One place upstairs is always for resting.
  if(kind==='big')queue.splice(3,0,...spin(spare.big.filter(k=>k!=='books'),seed>>>7).slice(0,1))
  queue.push(...spin(spare[kind],seed>>>9))
  for(const k of spots){
   const next=own[k]||queue.find(v=>!used.has(v))||spare[kind][0]
   used.add(next);pieces[k]=next
  }
 }
 const rug=rugs[(seed>>>13)%3]
 return {things:Array.isArray(room.things)?room.things:furnished(pieces,rug),wall:room.wall||roomWalls[seed%8],floor:room.floor||Object.keys(roomFloors)[(seed>>>5)%3],light:room.light||'warm',pieces,
  rug,lamp:(seed>>>16)%3,icons:words(p).slice(0,3)}
}
// An owner's choices, checked. Whatever they haven't chosen keeps following their profile.
export function cleanRoom(v){
 const out={},pieces={}
 if(!v||typeof v!=='object')return out
 if(roomWalls.includes(v.wall))out.wall=v.wall
 if(typeof v.floor==='string'&&Object.hasOwn(roomFloors,v.floor))out.floor=v.floor
 if(typeof v.light==='string'&&Object.hasOwn(roomLights,v.light))out.light=v.light
 // A room its owner has arranged is kept whole. One they have only partly changed, the
 // way homes were saved before things could be dragged, still opens and still fills itself.
 if(Array.isArray(v.things)){
  const whole=(n,most)=>Number.isFinite(n)?Math.max(-most,Math.min(most,Math.round(n))):0
  out.things=v.things.slice(0,roomMost).filter(t=>Array.isArray(t)&&roomThing(t[0])).map(t=>[t[0],t[1]===1?1:0,whole(t[2],440),whole(t[3],250),onWall(t[0])?0:(whole(t[4],800)%8+8)%8])
  return out
 }
 for(const [k,kind] of Object.entries(roomSpots)){
  const id=v.pieces&&Object.hasOwn(v.pieces,k)?v.pieces[k]:undefined
  if(id==='none'||typeof id==='string'&&Object.hasOwn(roomKinds[kind],id))pieces[k]=id
 }
 if(Object.keys(pieces).length)out.pieces=pieces
 return out
}
