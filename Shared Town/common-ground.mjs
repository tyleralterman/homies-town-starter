// What two people have in common: the subjects the town knows, and which words mean which.
// suggestions.mjs uses it for "Who to meet", the map card and profiles.
//
// It holds subjects and ordinary words for them, never anything about a person, so it works
// the same for a new member or an edited profile. No AI and no cost while the town runs.
// server.mjs sends this file only to people who have finished joining.
//
// To teach it a word, add the word to a row. To add a subject, add a row:
//  [what it's called, how telling it is, the wider subjects it belongs to, its words, more]
// How telling: 3 is worth saying hi about, 2 is good, 1 is so broad it's a last resort.
// The name must be one of its own words. More: job is work rather than something people
// like, past still counts when someone used to do it, and joins means its different kinds
// go together: a painter and a sculptor share Art, but a chess teacher and a dance
// teacher don't share much by both teaching.
export const norm=v=>String(v).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('’',"'").replace(/theatre/g,'theater').replace(/(five|5)\s*rhythms/g,'5rhythms').replace(/contact improvisation/g,'contact improv').replace(/organis/g,'organiz').replace(/\s+/g,' ').trim()
const joins={joins:true},job={job:true},past={job:true,past:true}
const rows=[
 // Moving
 ['Dance',1,'','danc(?:e|es|ing|ers?)',joins],
 ['Butoh',3,'Dance','butoh'],
 ['Contact improv',3,'Dance','contact improv'],
 ['Free-form dance',2,'Dance','free-form dance|ecstatic danc\\w+|authentic movement'],
 ['5Rhythms',3,'Free-form dance','5rhythms'],
 ['Tango',3,'Partner dancing','tango'],
 ['Partner dancing',2,'Dance','partner danc\\w+|salsa|bachata|swing danc\\w+|west coast swing|lindy hop|ballroom|zouk|waltz\\w*'],
 ['Street dance',3,'Dance','street danc\\w+|dance battles?|hip[- ]hop danc\\w+|break ?danc\\w+|house danc\\w+|popping|krump'],
 ['Ballet',3,'Dance','ballet'],
 ['Contemporary dance',3,'Dance','contemporary danc\\w+|modern danc\\w+'],
 ['Choreography',3,'Dance','choreograph\\w*'],
 ['Teaching dance',3,'Dance,Teaching','teaching dance|dance (?:teacher|teaching|education|instructor)s?|teach(?:es)? (?:\\w+ )?danc(?:e|ing)'],
 ['Movement and posture',2,'','movement and posture|somatic movement|movement education|movement (?:practice|arts?)|pilates|feldenkrais'],
 ['Posture',3,'Movement and posture','posture|alexander technique'],
 ['Tai chi',3,'Movement and posture','tai chi|qi ?gong|nei gong'],
 ['Yoga',3,'Movement and posture','yoga(?: teacher)?s?'],
 ['Bodywork',3,'','bodywork\\w*|massages?|fascial release'],
 ['Martial arts',3,'','martial arts|aikido|jiu[- ]jitsu|bjj|karate|judo|kung fu|capoeira|muay thai|boxing'],
 ['Swords',3,'','swords?|sword fighting|fencing|fencers?|hema|kendo'],
 ['Horses',3,'','horses|horse(?:back)? riding|equestrian\\w*'],
 ['Rowing',3,'Sports','rowing|rowers?'],
 ['Cycling',3,'Sports','cycl(?:ing|ists?)|bikes?|biking|bicycl\\w+'],
 ['Swimming',3,'Sports','(?:open water )?swim(?:ming|mers?|s)?|surf(?:ing|ers?)'],
 ['Running',3,'Sports','marathons?|trail running|running club|^running$|^runner$'],
 ['Climbing',3,'The outdoors','climbing|climbers?|bouldering|mountaineering'],
 ['Snow sports',3,'Sports','snow sports|ski(?:ing|ers?)?|snowboard\\w*'],
 ['Skating',3,'Sports','(?:roller|ice)?[- ]?skating|rollerblad\\w+|skateboard\\w*'],
 ['Tennis',3,'Sports','tennis|pickleball|squash'],
 ['Football',3,'Sports','football|soccer'],['Basketball',3,'Sports','basketball'],['Sailing',3,'Sports','sailing|sailors?'],
 ['Sports',1,'','sports|athletics?|athletes?|olympics|strength training|weightlifting'],
 ['The outdoors',2,'','(?:the )?outdoors|hik(?:e|es|ing|ers?)|camping|backpacking'],
 ['Walking',3,'The outdoors','walking|long walks'],
 ['Birding',3,'The outdoors','bird(?:ing|ers?|watching)|birds'],
 ['Gardening',3,'','garden(?:s|er|ers|ing)?|wildflowers?|greenhouses?|permaculture|houseplants?'],
 ['Foraging',3,'The outdoors','forag\\w+'],
 // On stage
 ['Theater',2,'','theater|theatrical|musicals?'],
 ['Immersive theater',3,'Theater','immersive theater'],
 ['Acting',3,'Theater','acting|actors?|actress(?:es)?'],
 ['Directing',2,'','directing|stage directing'],
 ['Directing theater',3,'Theater,Directing','directing theater|theater (?:directing|direction|directors?)|directs (?:\\w+ )?theater'],
 ['Producing theater',3,'Theater','producing theater|theater (?:production|producers?|producing)|produces (?:\\w+ )?theater'],
 ['Clowning',3,'Physical theater','clown\\w*'],
 ['Physical theater',2,'Theater','physical theater|mime'],
 ['Puppetry',3,'Theater','puppet\\w*'],
 ['Improv',3,'Theater','(?<!contact )improv|improvisational comedy'],
 ['Performance art',3,'','performance art(?:ists?)?'],
 ['Comedy',3,'','comed(?:y|ian|ians)|stand-?up|sketch comedy'],
 ['Stage magic',3,'','stage magic|close-up magic|magicians?|card tricks|sleight of hand'],
 ['Costumes',3,'Fashion','costumes?|costume (?:design\\w*|making)|cosplay'],
 ['Circus',3,'','circus|juggling|acrobat\\w*|trapeze|aerial silks|acroyoga'],
 // Music
 ['Music',1,'','music',joins],
 ['Making music',2,'Music','making music|musicians?|songwrit\\w+|composers?|composing music|band|bands|orchestra|makes music'],
 ['Singing',3,'Making music','sing|sings|singing|singers?|vocals|vocalists?'],
 ['Choirs',3,'Singing','choirs?|choral\\w*|chorus|a cappella'],
 ['Guitar',3,'Making music','guitars?|guitarists?|ukulele'],
 ['Bass',3,'Making music','bass|bassists?'],
 ['Strings',3,'Making music','strings|violins?|violinists?|cellos?|cellists?|viola|fiddle'],
 ['Piano',3,'Making music','pianos?|pianists?|keyboardists?'],
 ['Drums',3,'Making music','drums?|drumm(?:er|ers|ing)|percussion\\w*'],
 ['Rap',3,'Making music','rap|raps|rappers?|rapping|hip[- ]hop(?! danc)'],
 ['Producing music',3,'Making music','producing music|music (?:production|producers?)|beatmaking|sound engineering'],
 ['Electronic music',3,'Music','electronic mus\\w+|edm|techno|house music|synths?|synthesizers?|modular synth\\w*'],
 ['DJing',3,'Electronic music','djs?|djing'],
 ['Live music',3,'Music','live music|concerts?|gigs'],
 ['Folk music',3,'Music','folk (?:music|songs?)|bluegrass'],
 ['Blues and jazz',3,'Music','blues and jazz|blues|jazz'],
 ['Teaching music',3,'Music,Teaching','teaching music|(?:music|voice|singing|guitar|piano) (?:teach\\w+|instructors?|lessons)|teach(?:es)? (?:singing|voice|guitar|piano)|teaching singing'],
 ['Music technology',3,'Music,Technology','music (?:technology|tech|software|streaming)|ai music'],
 // Screen and page
 ['Film',2,'','films?|movies?|cinema'],
 ['Movie nights',3,'Film','movie nights?|film club'],
 ['Filmmaking',3,'Film','filmmak\\w+|(?:film|video) (?:directing|direction|directors?|production|producers?)|directing films?|directs (?:\\w+ )?films|film school'],
 ['Documentaries',3,'Film','documentar(?:y|ies)(?: films?)?'],
 ['Cinematography',3,'Filmmaking','cinematograph\\w+'],
 ['Editing film',3,'Filmmaking','(?:video|film) edit\\w+|editing films?'],
 ['Film criticism',3,'Film','film critic\\w*'],
 ['Making videos',3,'','making videos|video|video production|media (?:production|making|makers?)|content creat\\w+|(?:short|funny|comedy) videos|youtubers?'],
 ['Animation',3,'','animation|animators?|anime'],
 ['Podcasts',3,'','podcast\\w*(?: production)?'],
 ['Writing',1,'','writ(?:e|es|er|ers|ing)|authors?',joins],
 ['Fiction',2,'Writing','(?:short )?fiction(?: writ\\w+)?|writes fiction'],
 ['Novels',3,'Fiction','novels?|novelists?|novel writing'],
 ['Short stories',3,'Fiction','short stor(?:y|ies)(?: writ\\w+)?|short fiction'],
 ['Science fiction and fantasy',3,'Fiction','science fiction(?: and fantasy| writers?)?|sci-?fi|speculative fiction|fantasy(?: fiction| novels?)?'],
 ['Poetry',3,'Writing','poems?|poets?|poetry|writing poetry|spoken word'],
 ['Essays',3,'Writing','essays?|essayists?|essay writing|opinion (?:writing|pieces)|blogg\\w+|newsletters?|nonfiction'],
 ['Memoir',3,'Writing','memoirs?'],
 ['Screenwriting',3,'Writing,Film','screenplays?|screenwrit\\w+'],
 ['Playwriting',3,'Writing,Theater','playwrit\\w+|playwrights?'],
 ['Journalism',3,'Writing','journalis\\w+'],
 ['Travel writing',3,'Writing,Travel','travel writing'],
 ['Teaching writing',3,'Writing,Teaching','teaching writing|writing (?:teachers?|workshops?|classes)|teach(?:es)? writing'],
 ['Publishing',3,'Books','publish(?:ing|ers?)|book (?:publishing|edit\\w+)|literary magazines?|zines?|fiction editors?'],
 ['Books',2,'','books?|literature|\\w+ literature|book clubs?|literary criticism|reading|libraries'],
 ['Storytelling',3,'','storytell\\w+|tells? (?:\\w+ )?stories'],
 ['Mythology',3,'','mytholog\\w+|myths?|folklore|fairy tales?'],
 ['Worldbuilding',3,'','world-?building'],
 // Making things
 ['Art',1,'','arts?|artists?|visual arts?|art projects',joins],
 ['Painting',3,'Art','paint(?:ing|ings|ers?|s)|(?:live|oil) paint\\w+|watercolou?rs?|murals?'],
 ['Drawing',3,'Art','drawing|drawings|portraits?|illustrat\\w+|sketching|calligraphy|comics?'],
 ['Sculpture',3,'Art','sculpt\\w+'],
 ['Pottery',3,'Crafts','ceramics?|pottery|potters?'],
 ['Photography',3,'','photograph(?:y|er|ers|s)?'],
 ['Installations',3,'Art','installations?|interactive art|light art\\w*|immersive art'],
 ['Art from nature',3,'Art','art from nature|natural materials|land art|botanical art'],
 ['Artist residencies',3,'Art','artists? residenc(?:y|ies)'],
 ['Crafts',2,'','crafts?|craftsm[ae]n|craftsperson|arts and crafts|makers?'],
 ['Woodworking',3,'Crafts','woodwork\\w*|carpent\\w+|furniture making'],
 ['Sewing and knitting',3,'Crafts','sewing(?: and knitting)?|knit(?:ting|s)?|crochet\\w*|quilt\\w*|embroider\\w+|weaving|textiles?'],
 ['Perfume',3,'','perfum\\w*(?: making)?|scents?(?: design\\w*)?|fragrances?'],
 ['Fashion',3,'','fashion|clothing design|styling'],
 ['Lighting design',3,'Design','lighting(?: design\\w*)?|light art\\w*'],
 ['Design',1,'','design(?:ers?|ing)?'],
 ['Graphic design',3,'Design','graphic design\\w*|typography|brand design'],
 ['Architecture',3,'Design','architects?|architecture|interior design|urban design'],
 ['Product design',3,'Design','product design\\w*|(?:web|user experience|ux|ui) design\\w*|design thinking|ux'],
 ['Design research',3,'Design,Research','(?:design|user) research\\w*'],
 // Playing
 ['Games',2,'','games?|playing games|gamers?|gaming'],
 ['Making games',3,'Games','making games|games? (?:design\\w*|develop\\w+)|(?:designs|makes|builds) (?:\\w+ )?games'],
 ['Card games',3,'Games','(?:trading )?card games?|poker|bridge club'],
 ['Magic: The Gathering',3,'Card games','magic: the gathering|mtg'],
 ['Board games',3,'Games','board ?games?|tabletop(?: games?)?'],
 ['Roleplaying games',3,'Games','role-?playing(?: games?)?|rpgs?|dungeons (?:and|&) dragons|d&d|larps?|larping'],
 ['Video games',3,'Games','video ?games?|final fantasy|nintendo|minecraft'],
 ['Chess',3,'Games','chess'],
 ['Puzzles',3,'Games','puzzles?|crosswords?|escape rooms?'],
 ['Playfulness',2,'','playfulness|playful|play'],
 ['Alter egos',3,'','alter egos?'],
 // Bringing people together
 ['Community building',1,'','community (?:building|builders?|organiz\\w+|design)|builds? (?:\\w+ )?communit(?:y|ies)'],
 ['Living in community',3,'Community building','living in community|co-?living(?: (?:house|community))?|intentional communit(?:y|ies)|co-?housing|communes?'],
 ['Hosting',2,'','host|hosts|hosting|hosting parties|hosts (?:\\w+ )?(?:parties|gatherings|meetups)|gatherings|salons?|dinner parties|potlucks?'],
 ['Parties',2,'','(?:dance )?parties'],
 ['Running events',3,'','(?:running|organizing|planning) events|event (?:planning|organiz\\w+|producers?|production)|conferences?(?: (?:host\\w*|organiz\\w+|planning))?|organizing conferences|festivals?|live events|manag(?:es|ed|ing) events'],
 ['Volunteering',3,'','volunteer\\w*'],
 ['Nonprofits',2,'','non-?profits?(?: (?:founder|leader|director|organizer)s?)?',job],
 ['Effective altruism',3,'','effective altruis\\w+'],
 ['Rationality',3,'','rationality|rationalists?'],
 // Teaching and helping people
 ['Teaching',1,'','teach(?:es|er|ers|ing)?|educat(?:ion|ors?)|tutor\\w*|professors?|instructors?|lecturers?'],
 ['Curriculum design',3,'Teaching','curricul(?:um|a)(?: (?:design|develop\\w+))?'],
 ['Running a school',3,'Teaching','running a school|(?:runs|founded|co-founded) (?:a|an|the) (?:\\w+ )?(?:school|university|college)|school (?:founders?|principals?)|deans?',job],
 ['Montessori',3,'Teaching','montessori(?: (?:teachers?|guides?|schools?))?|alternative education'],
 ['Teaching technology',3,'Teaching,Technology','(?:technology|ai) education|teach(?:es|ing)? (?:people )?to code|coding (?:school|classes|bootcamps?)|teaching technology'],
 ['Mentoring',2,'','mentor\\w*',job],
 ['Coaching',2,'','coach(?:es|ing)?|(?:executive|career|life) coach\\w*'],
 ['Facilitation',2,'','facilitat(?:e|es|ion|ors?|ing)'],
 ['Emotional skills',3,'','emotional (?:skills|intelligence|development|education)|conscious communication|relationship skills'],
 // Technology
 ['Technology',1,'','technolog(?:y|ies|ists?)|tech|emerging technology|creative technologist'],
 ['Software',2,'Technology','software(?: engineer\\w*)?|programm(?:er|ers|ing)|coders?|coding|codes|web develop\\w+|full-stack develop\\w+|making software|computing|apps'],
 ['Open source',3,'Software','open source'],
 ['Creative coding',3,'Software,Art','creative coding|generative art|demoscene'],
 ['Demo parties',3,'Technology','demo part(?:y|ies)|hackathons?'],
 ['Decentralized technology',3,'Technology','decentrali[sz]ed technology|open protocols?|distributed systems'],
 ['AI',2,'Technology','ai|artificial intelligence|ai (?:researcher|consultant|tools)s?'],
 ['AI safety',3,'AI','ai (?:safety|alignment|policy|risks?|ethics|evaluations?)|(?:safe|trusted|trustworthy|responsible) ai|risks of ai'],
 ['Machine learning',3,'AI','machine learning|recommender systems|neural networks?'],
 ['AI minds',3,'AI,Philosophy','ai (?:minds|consciousness)|philosophy of ai'],
 ['Data science',3,'Technology','data scien\\w+|statistics|data visuali[sz]ation'],
 ['Robots',3,'Technology','robot\\w*'],
 ['Hardware',3,'Technology','hardware|electronics|machining|machinists?|3d printing'],
 ['Cameras and optics',3,'','cameras?(?: and optics)?|optics|optical|imaging|(?:computational|image) (?:photography|imaging|processing)'],
 ['Computer interfaces',3,'Technology','computer interfaces|human-computer interaction|interaction design\\w*|interfaces'],
 ['Civic technology',3,'Technology','civic tech(?:nology)?'],
 ['Engineering',1,'','engineer(?:s|ing)?|systems engineering'],
 ['Startups',2,'','start-?ups?(?: founders?)?|indie startups|entrepreneur\\w*|company building|bootstrapping'],
 ['Startup accelerators',3,'Startups','(?:startup |running )?accelerators?(?: directors?)?'],
 ['Starting things',2,'','starting (?:things|projects)|co-?founders?|founders?|co-?founded|founded',job],
 ['Product management',3,'','product manage\\w+|building products|product strateg\\w+',job],
 ['Project management',3,'','(?:project|program) manage\\w+|getting things done',job],
 ['Operations',3,'','operations(?: professional)?',job],
 ['Marketing',3,'','marketing|communications|social media',job],
 ['Customer success',3,'','customer (?:success|service)',job],
 ['Sales',3,'','sales|salesperson',job],
 ['Recruiting',3,'','recruit(?:ing|ers?)',job],
 ['Strategy',2,'','strateg(?:y|ist|ists)',job],
 ['Information security',3,'Technology','(?:information |cyber ?)security',job],
 ['Detective work',3,'','detectives?(?: work)?|private investigators?',past],
 // Thinking
 ['Research',1,'','research(?:ers?|ing)?'],
 ['Science',2,'','science|scientists?'],
 ['Neuroscience',3,'Science','neuroscien\\w+|neuroimaging|brains'],
 ['Biology',3,'Science','(?:molecular )?biology|biochemistry|biologists?|genetics'],
 ['Physics',3,'Science','physics|physicists?'],['Astronomy',3,'Science','astronomy|stargazing|astrophysics'],
 ['Mathematics',3,'Science','math(?:s|ematics|ematicians?)?'],
 ['How science works',3,'Science','how science works|metascience|open science|research funding|philosophy of science'],
 ['Anthropology',3,'Studying people','anthropolog\\w+|ethnograph\\w+'],
 ['Bringing research to market',3,'','bringing research to market|technology (?:commercialization|transfer)',job],
 ['Studying people',3,'','studying people|sociolog\\w+|social (?:network )?research\\w*|social sciences?(?: research\\w*)?'],
 ['Internet culture',3,'','internet culture|digital culture|media studies|memetics|memes|cultural criti\\w+|cultural theory'],
 ['Aesthetics',3,'Philosophy','aesthetics'],
 ['Philosophy',2,'','philosoph(?:y|ers?|ical)|metaphysics|epistemology'],
 ['Ethics',3,'Philosophy','ethics'],
 ['Psychology',2,'','psycholog(?:y|ists?)|cognitive science|dreams'],
 ['How people coordinate',3,'','how people coordinate|coordination(?: problems)?|collective intelligence|social organi[sz]ation|self-organi[sz]\\w+|game theory'],
 ['The future',2,'','the future|futur(?:ism|ists?)|foresight'],
 ['History',3,'','history|historians?'],
 ['Languages',3,'','languages?|linguistics?|translation|translators?'],
 ['Local government',3,'','local government|civics|city (?:government|council|hall|planning)|(?:town|community) (?:council|board)s?'],
 // The living world
 ['Climate',2,'','climate(?: (?:change|action|resilience|innovation|technolog\\w+|tech|philanthrop\\w+|funding|finance|policy))?|clean energy|carbon removal'],
 ['Climate technology',3,'Climate,Technology','climate tech\\w*|clean energy|carbon (?:removal|capture)|climate innovation|renewables?|renewable energy|solar power'],
 ['Climate action',3,'Climate','climate (?:action|resilience|philanthrop\\w+|funding|finance)'],
 ['Sustainability',2,'','sustainab\\w+|regenerative (?:culture|agriculture)|environmental engineering'],
 ['Circular design',3,'Sustainability,Design','circular (?:design|economy)|sanitation|zero[- ]waste|upcycling'],
 ['Ecology',3,'The living world','ecolog\\w+|rewilding|biodiversity'],
 ['The living world',2,'','the living world|nature|conservation|wildlife|ocean|oceans'],
 ['Animals',3,'','animals|dogs?|cats?'],
 // Tables
 ['Food',2,'','food|foodies?|cuisines?|regional cuisines'],
 ['Cooking',3,'Food','cook(?:s|ing)?|chefs?|recipes?|fermentation'],
 ['Baking',3,'Food','bak(?:e|er|ing)|sourdough|pastr(?:y|ies)'],
 ['Restaurants',3,'Food','restaurants?(?: owners?)?|restaurateurs?'],
 ['Food systems',3,'Food','food systems?|farming|farmers?'],
 ['Tea',3,'','teas?|teahouses?'],['Coffee',3,'','coffee|baristas?'],['Wine',3,'','wine|natural wine'],
 ['Travel',2,'','travel(?:l?ing|s)?|backpacking'],
 // Practices count only where someone listed them themselves, never from a sentence.
 ['Meditation',3,'','meditation(?: teacher)?|mindfulness|jhanas?',{list:true}],
 ['Breathwork',3,'','breathwork(?: facilitation| teacher)?',{list:true}],
]
// Never a reason, whoever wrote it: health, sexuality, dating, family and drugs.
const never=/therap|psychiat|acupunct|medic(?:al|ine|ation)|health|\bheal(?:ing|er|s)?\b|\bdoctors?\b|\bnurs|longevity|\bsex|erotic|kink|polyam|dating|romanc|matchmak|^love$|infant|child|baby|babies|\bparent|famil|fertility|drug|psychedel|entheogen|plant medicine|cannabis|sober|sobri|alcohol|recovery|addict|hakomi|somatic (?:coach|experienc)|disab|autis|adhd|neurodiver|queer|\bgays?\b|lesbian|\bbi\b|sexual|\blgbt|\btrans\b|transgender|transition(?:ed|ing) gender|\bgender|non-?binary|\bdrag\b(?! rac)|pronouns|burlesque|\bnud(?:e|es|ity|is[mt]s?)\b|\bnaked|strip(?:per|tease|club| club)|pole danc|\bporn|bdsm|fetish|lingerie|intimacy|monogam|marriage|divorc|widow|\b(?:husband|wife|mother|father|sibling|kid|mom|dad)s?\b|pregnan|childbirth|doula|midwi|miscarr|adoptive|adoptee|foster (?:care|parent)|\bweed\b|marijuana|\bthc\b|\bstoner|ketamine|\bmdma\b|\blsd\b|\bdmt\b|ayahuasca|iboga|psilocyb|magic mushroom|microdos|cocaine|heroin|opioid|overdos|\brehab|cancer|\btumou?rs?\b|\bhiv\b|\baids\b|depress|anxiety|bipolar|schizo|trauma|\bptsd\b|\bocd\b|suicid|self-harm|anorex|bulimi|eating disorder|diabet|dementia|alzheimer|epilep|dyslex|insomnia|migraine|menopaus|menstrua|\billness|disease|diagnos|\bchronic|surger|surgical|hospital(?!ity)|hospice|\bdeaf\b|blindness|weight loss|\bdiet|\bgrie(?:f|v)|bereave|mourning|\bdeath(?! metal)|\bdying\b/
// Belief, politics and money. Only when both people joined and wrote the same words themselves.
const careful=/spirit|relig|christ|catholic|orthodox|jewish|judai|islam|muslim|hindu|buddh|vajrayana|dzogchen|tantra|pagan|witch|occult|wicca|myst(?!er)|god\b|church|prayer|pray|bible|torah|quran|shaman|ritual|kirtan|reiki|energy ?work|energetic|astrolog|tarot|oracul|synchronicit|egregor|mental entit|consciousness explor|^consciousness$|^magic$|sacred|politic|public policy|activis|socialis|communis|libertarian|conservati(?:ve|sm)|liberal(?!\s+arts)|democrat|republican|abortion|feminis|zionis|\bguns?\b|immigra|money|monetar|wealth|invest(?!ig)|venture cap|financ|crypto|stablecoin|day trading|lending|philanthrop|grantmak|athe(?:ism|ist)|agnostic|\bquaker|mormon|latter-day|evangelic|protestant|pentecost|lutheran|methodist|presbyterian|baptist|episcopal|unitarian|jesuit|\bjews?\b|kabbal|hasid|talmud|synagogue|mosque|\bsufi|\bsikh|\bjain|\bbaha|taois|daois|\bzen\b|theolog|clergy|priest|pastor(?!al)|monast|\bfaith|gospel|scripture|new age|marxis|marxian|anarchis|leftis|(?:left|right)-wing|capitalis|fascis|\bnationalis|populis|progressivis|union(?:s|iz\w+)?\b|labor organiz|\bprotest|\bvot(?:e|es|er|ers|ing)\b|\belection|abolition|racis|racial|reparations|refugee|undocumented|palestin|israel|\bcongress|senat(?:e|or)|lobby(?:ist|ing)|\bdebts?\b|bankrupt|salar(?:y|ies)|\btax(?:es|ation)?\b|mortgage|\bloans?\b|inheritance|\bstocks?\b|bitcoin|ethereum|\bnfts?\b|hedge fund|private equity|net worth|unemploy|gambl|\bbetting/
const edge=words=>new RegExp('(?<![\\p{L}\\p{N}])(?:'+words+')(?![\\p{L}\\p{N}])','gu')
export const subjects=new Map(rows.map(([name,telling,wider,words,more])=>[name,{name,telling,wider:wider?wider.split(',').filter(Boolean):[],find:edge(words),...more}]))
// Every wider subject too: Butoh, then Dance.
for(const s of subjects.values()){const all=new Set(),go=n=>{for(const w of subjects.get(n).wider)if(!all.has(w)){all.add(w);go(w)}};go(s.name);s.above=[...all]}
export const isWider=(a,b)=>!!subjects.get(b)?.above.includes(a)
// Words inside another phrase mean something else, so the longest phrase wins:
// "Science fiction" is not Science, and "Product design" is not every kind of Design.
function find(text,{prose=false}={}){
 const hits=[]
 for(const s of subjects.values()){
  if(prose&&s.list)continue
  for(const m of text.matchAll(s.find))hits.push({s,at:m.index,end:m.index+m[0].length,word:m[0]})
 }
 return hits.filter(h=>!hits.some(o=>o!==h&&o.at<=h.at&&o.end>=h.end&&o.end-o.at>h.end-h.at))
}
// Which subjects one short label is about.
const labels=new Map()
export function about(label){
 const v=norm(label)
 let out=labels.get(v)
 if(!out){
  if(labels.size>4000)labels.clear()
  out=never.test(v)||careful.test(v)?[]:[...new Set(find(v).map(h=>h.s.name))]
  labels.set(v,out=out.filter(n=>!out.some(o=>isWider(n,o))))
 }
 return out
}
// Whether a label is one of the two kinds above.
export const barred=label=>never.test(norm(label))
export const delicate=label=>careful.test(norm(label))
// Two words nobody taught the town still match when only the filler differs:
// "Flying kites" and "Kites", but not "Indie music" and "Indie films".
const filler=/^(?:the|a|an|my|making|make|playing|play|learning|watching|collecting|doing|flying|building|reading|studying|loving|all things|anything)\s+|\s+(?:making|playing|watching|collecting|flying|club|clubs|nights?|enthusiast|lover|nerd|fan)$/
export function plain(label){
 let v=norm(label).replace(/[^\p{L}\p{N}&+#' ]+/gu,' ').replace(/\s+/g,' ').trim(),was
 do{was=v;v=v.replace(filler,'')}while(v!==was&&v)
 return (v||norm(label)).replace(/ies$/,'y').replace(/([^s])s$/,'$1')
}
// In a sentence these often mean something else: walk down the aisle, by design, a book of days.
const loose=/\b(?:walk(?:s|ing)?|draw(?:s|ing)?|acting|design(?:s|ed|ing)?|makers?|crafts?|photos?|apps?|teach(?:es)?|founders?|founded|co-?founded|gatherings?|host(?:s|ing)?|rows?|play|bass|bands?|strings|nature|books?|reading|dreams|directing|editing|running|history|the future|languages?|strategy|operations|communications|parties|swings?|travel(?:s|ing)?|rap|cats?|dogs?|interfaces|arts?|food|brains|birds|sing|squash|bikes)\b/g
// The name of a company or school isn't an interest: "directs Oak Street Theater".
const names=/(?:\p{Lu}[\p{L}\p{N}’'&.-]*\s+(?:(?:of|for|the|and|in)\s+)*)+(?:Research|University|Theater|Theatre|Institute|Club|Project|Foundation|Systems|Partners|Ventures|Studios?|School|College|Community|Infrastructure|Collective|Press|Centers?|Centre|Bank|Capital|Labs?|Company|Magazine|Books|Records|Festival|Chorus|Academy|Group|Network|Fellowship|Imaging|Consulting|Agency|Bootcamp|Week|Altruism)\b/gu
export const withoutNames=v=>v.replace(names,' ')
// Subjects someone's sentence is about, with the word that says so. A word on its own can
// slip; a whole phrase ("teaches singing") says it plainly.
export function mentioned(sentence,{all=false}={}){
 const text=norm(sentence).replace(all?/$^/:loose,m=>'·'.repeat(m.length)),whole=norm(sentence),out=new Map()
 for(const h of find(whole,{prose:true})){
  if(text.slice(h.at,h.end).includes('·')&&!h.word.includes(' '))continue
  if(!out.has(h.s.name))out.set(h.s.name,h.word)
 }
 return out
}
