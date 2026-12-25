// Made-up residents, for trying the town. Every person here is invented.
// The live town has a private file with this name that gathers the real list.
// It never leaves the owner's computer. Keep the shape of each record the same.
import {friendlyFacts} from './Friendly facts.mjs'
import {style} from './Shared Town/town.mjs'
const people=`Bramble Okonjo|curls|#713c30|Ceramics,Tea|Potter|Throws a new mug every morning and gives most of them away.
Fennimore Quill|short|#f2bd98|Writing,Chess|Writer|Working on a mystery set entirely in a lift.
Odalys Pepperwick|long|#ae613b|Dance,Music|Dance teacher|Will teach anyone a waltz in ten minutes.
Tobiah Larkspur|crop|#ce815a|Gardening,Cooking|Gardener|Grows eleven kinds of basil.
Isolde Marrow|bob|#f2ad88|Astronomy,Games|Engineer|Built the telescope on the hill from spare parts.
Caspian Thimble|loose|#713c30|Music,Poetry|Musician|Plays the accordion better than you expect.
Winnow Abernathy|straight|#ce815a|Photography,Hiking|Photographer|Takes one picture a day, never two.
Percival Dunmoor|bald|#ae613b|Cooking,Board games|Chef|Runs a soup night whenever it rains.
Saffron Tidewell|ringlets|#713c30|Film,Theater|Filmmaker|Makes very short films about very small animals.
Lorcan Featherstone|long curls|#f2bd98|Climbing,Tea|Carpenter|Can fix the wobbly chair. Ask nicely.
Marguerite Oolong|bob|#f2ad88|Tea,Reading|Librarian|Keeps a shelf of books with good last lines.
Dashiell Plumb|short|#ae613b|Robotics,Games|Engineer|Has a robot that waters plants and one that doesn't.
Ottoline Brisk|tight crop|#713c30|Running,Cooking|Baker|Up at four, asleep by nine, happy in between.
Thaddeus Wick|curls|#ce815a|Crafts,Music|Candle maker|Everything in the house smells of cedar.
Clementine Vole|long|#f2bd98|Drawing,Gardening|Illustrator|Draws every mushroom on the path.
Ignatius Pocket|crop|#ae613b|Magic,Chess|Magician|Knows forty card tricks and one good one.
Petronella Swift|straight|#f2ad88|Cycling,Photography|Bike mechanic|Leaves the workshop door open on Sundays.
Barnaby Hollowell|loose|#713c30|Poetry,Hiking|Writer|Walks until a sentence turns up.
Zinnia Crabtree|short curls|#ce815a|Dance,Film|Set designer|Has built three moons out of cardboard.
Leopold Nettle|bald|#f2bd98|Tea,Philosophy|Teacher|Likes a question better than an answer.
Eudora Pinwheel|curls|#ae613b|Theater,Singing|Singer|Leads the choir that has no rehearsals.
Rufus Gantry|short|#ce815a|Robotics,Climbing|Engineer|Designs bridges for very light traffic.
Seraphine Moth|long curls|#713c30|Drawing,Poetry|Illustrator|Draws at night and naps in the garden.
Alaric Butterworth|tight crop|#f2ad88|Cooking,Singing|Baker|Hums while the bread proves.`.split('\n').map(l=>l.split('|'))
const shapes=['cottage','shop','tower','dome','greenhouse','castle','shell'],walls=['#f3dfb4','#eba56a','#e9b9a4','#c9d8b0','#a9cfcb'],roofs=['#20746a','#a13f3f','#2f4f8f','#7a4a8c','#b8772e'],shirts=['#267874','#ff9a46','#ca5379','#2f4f8f']
const grounds=['lanterns','roses','pines','none']
export function privateCandidates(){
 return people.map(([name,hair,skin,interests,work,bio],i)=>{
  const id='s'+String(i+1).padStart(3,'0'),tags=interests.split(',')
  return {id:'sample-'+id,sourceKey:id,order:String((i*7)%people.length).padStart(3,'0'),name,tags,house:'',
   friendly:friendlyFacts({Interests:tags,Roles:[work]},[],{bio,know:i%3?'':'Met at the made-up lantern festival.'}),
   style:style({look:(i*5)%30,style:hair,skin,shirt:shirts[i%4],glasses:i%4===1,beard:i%6===1,height:['standard','taller','shorter'][i%3],
    shape:shapes[i%shapes.length],paint:walls[i%walls.length],roof:roofs[(i*2)%roofs.length],grounds:grounds[i%4]})}
 }).sort((a,b)=>a.name.localeCompare(b.name))
}
