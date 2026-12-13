// Right-click a card anywhere in the Maker to read it (user, Dec 13: "allow people to right click cards to see their
// effects in the pack editor and other places of the mod maker"). Any element marked with peekable(node, id) opens a
// small window at the pointer with the card's picture, its type and stats, and its full text: the mod's own card as the
// mod has it (its written text, or the text its effect blocks make), a changed game card with the mod's changes, or the
// game's card. The keyboard's context-menu key (or Shift+F10) on a focused card opens it too. Escape, a click elsewhere,
// scrolling or resizing closes it.
import {el} from './form.js';
import {project} from './store.js';
import {game} from './schemas.js';
import {gameURL} from './test-in-game.js';
import {cardArtURL,cardText} from './card-studio.js';

// Marks node as a card the player can right-click to read. Returns the node.
export function peekable(node,id){if(node&&id!=null&&id!=='')node.dataset.cardId=String(id);return node}

const SPELL_TRAP=/^(Spell|Trap) Card$/;
function cardInfo(id){
 id=Number(id);
 const file=project.files['cards/cards.json']||{};
 const own=(file.add||[]).find(c=>Number(c.id)===id);
 if(own){let text=String(own.desc||'').trim();if(!text)try{text=cardText(own)}catch{text=''}
  return {id,name:own.name||'New card',type:own.type||'',race:own.race||'',attribute:own.attribute||'',level:Number(own.level)||0,atk:own.atk,def:own.defense,text,from:'This mod\'s card'}}
 const g=game.cards.find(c=>Number(c[0])===id),change=file.change?.[id]||file.change?.[String(id)];
 if(g){const [,name,type,race,attribute,level,atk,def,desc]=g,c=change||{};
  return {id,name:c.name||name,type:c.type||type,race:c.race||race,attribute:c.attribute||attribute,level:Number(c.level??level)||0,atk:c.atk??atk,def:c.defense??def,
   text:String(c.desc||desc||''),from:change?'A game card this mod changes':'The game\'s card'}}
 const t=(game.tokens||[]).find(x=>Number(x.id)===id);
 if(t)return {id,name:t.name,type:'Token',race:t.race||'',attribute:t.attribute||'',level:Number(t.level)||0,atk:t.atk,def:t.def??t.defense,text:'',from:'The game\'s token'};
 return null;
}

let openBox=null;
const close=()=>{openBox?.remove();openBox=null};
export function showCard(id,x,y){
 close();
 const c=cardInfo(id);if(!c)return;
 const monster=!SPELL_TRAP.test(c.type);
 const line=monster?[c.attribute,c.level?`Level ${c.level}`:'',c.race?`${c.race}`:'',c.type].filter(Boolean).join(' · ')
  :[c.type,c.race&&c.race!=='Normal'?c.race:''].filter(Boolean).join(' · ');
 const pic=el('img',{class:'peek-art',alt:'',src:cardArtURL(c.id)||new URL(`assets/cards/${c.id}.jpg`,gameURL()).href});
 pic.onerror=()=>pic.remove();
 const box=el('div',{class:'card-peek',role:'dialog','aria-label':`${c.name}, card details`,tabindex:'-1'},pic,
  el('div',{class:'peek-body'},
   el('strong',{class:'peek-name',text:c.name}),
   el('small',{class:'muted',text:`${line}${line?' · ':''}${c.id}`}),
   monster&&c.atk!=null?el('small',{class:'peek-stats',text:`ATK ${c.atk??'?'} / DEF ${c.def??'?'}`}):null,
   el('p',{class:'peek-text',text:c.text||(c.type==='Normal Monster'?'(A Normal Monster: no effect.)':'(No text yet.)')}),
   el('small',{class:'muted peek-from',text:c.from})));
 document.body.append(box);openBox=box;
 // At the pointer, kept inside the window.
 const r=box.getBoundingClientRect(),pad=8;
 box.style.left=Math.max(pad,Math.min(x+12,innerWidth-r.width-pad))+'px';
 box.style.top=Math.max(pad,Math.min(y+12,innerHeight-r.height-pad))+'px';
 box.focus({preventScroll:true});
}

export function installCardPeek(){
 document.addEventListener('contextmenu',e=>{
  const card=e.target.closest?.('[data-card-id]');
  if(!card||e.target.closest('input,textarea,[contenteditable]'))return;
  e.preventDefault();
  // The context-menu key gives no pointer place: open it beside the card.
  const r=card.getBoundingClientRect(),keyboard=!e.clientX&&!e.clientY;
  showCard(card.dataset.cardId,keyboard?r.left+r.width/2:e.clientX,keyboard?r.top+r.height/2:e.clientY);
 });
 document.addEventListener('pointerdown',e=>{if(openBox&&!openBox.contains(e.target))close()},true);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&openBox){e.preventDefault();e.stopPropagation();close()}},true);
 addEventListener('scroll',e=>{if(openBox&&!openBox.contains(e.target))close()},true);
 addEventListener('resize',close);
}
