// "Who to meet" is the one place that introduces people. It lives at the top of
// Homies, and every other button that offers it leads there. The phone map shows
// the first person as a taste. The server picks people in suggestions.mjs.
const notNow=p=>!!data?.meet?.notNow.includes(p.id)
// Someone with no photo shows the top of their avatar instead of an initial.
const meetFace=p=>!p.photo&&p.figure?'<img class="face meetAvatar" alt="" src="'+esc(p.figure)+'">':face(p)
let lastHidden='',meetFrom=0
function meetPeople(map=false){
 if(!data?.meet)return ''
 return '<section class="meetPeople stack tight"'+(map?' data-map="yes"':'')+' aria-label="Who to meet">'+meetInside(map)+'</section>'
}
function meetInside(map){
 const all=data.meet.people.map(s=>({p:by(s.id)||neighbour(s.id),why:s.why})).filter(x=>x.p)
 if(meetFrom>=all.length)meetFrom=0
 const found=map?all.slice(0,1):all.slice(meetFrom,meetFrom+3),hidden=data.meet.notNow.length
 const gone=lastHidden&&(by(lastHidden)||neighbour(lastHidden)),undo=gone&&notNow(gone),thin=!me.tags.length&&!me.dream&&!me.bio
 return header('Who to meet',map?btn('meetList','See all','ghost'):'')+(map?'':'<small>Say wassup and it lands in their Inbox. Only you see this list.</small>')+
  '<div class="meetRow">'+found.map(({p,why})=>'<div class="meetCard">'+btn(p.local?'homie':'profile',meetFace(p)+'<span class="grow"><b>'+esc(p.name)+'</b>'+'</span>','meetWho',p.id)+
   '<ul>'+(map?why.slice(0,1):why).map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>'+
   '<div class="row">'+(p.local?btn('follow','Find on map','',p.id):btn('wassup','👋 Say wassup','primary',p.id))+btn('notNow','Hide<span class="htSr"> '+esc(p.name)+'</span>','ghost',p.id)+'</div></div>').join('')+'</div>'+
  (found.length?'':'<p>'+(thin?'Add a few interests or a dream and people will show up here.':'Nobody new right now. This updates as people add to their profiles.')+'</p><div class="row">'+editBtn('tags','Edit interests')+editBtn('dream','Edit dream')+'</div>')+
  (undo?'<div class="row" role="status"><small>'+esc(gone.name)+' is hidden.</small>'+btn('notNowUndo','Undo','ghost',gone.id)+'</div>':'')+
  (map?'':'<div class="row">'+(all.length>3?btn('meetMore','Show others'):'')+(other().length?btn('meetByName','Choose someone yourself'):'')+(hidden>(undo?1:0)?btn('notNowAll','Show hidden people again ('+hidden+')','ghost'):'')+'</div>')
}
function redrawMeet(focus){
 for(const el of document.querySelectorAll('.meetPeople')){
  el.innerHTML=meetInside(!!el.dataset.map)
  // The button that was pressed is gone, so keep the keyboard nearby.
  if(el.offsetParent)(el.querySelector(focus)||el.querySelector('.meetWho')||el.querySelector('button'))?.focus({preventScroll:true})
 }
}
function openMeet(){
 go('contacts');scrollTo(0,0)
}
function moreToMeet(){
 meetFrom+=3;redrawMeet('.meetWho')
 const row=document.querySelector('#screen .meetRow');if(row)row.scrollLeft=0
}
async function hideMeet(a,id){
 await api({op:'notNow',...(a==='notNowAll'?{all:true}:{to:id,off:a==='notNowUndo'})})
 lastHidden=a==='notNow'?id:'';if(a!=='notNow')meetFrom=0
 redrawMeet('[data-act=notNowUndo]')
}
