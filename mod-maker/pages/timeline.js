// "Run timeline" page (timeline.json; the game's run_timeline.py, user 2026-12-13: "allow players to edit the structure of
// runs with their mods ... how many duels it takes to finish, and which decks and duelists can be encountered in each duel
// ... a way to edit each point in the timeline and create their own timeline"). A timeline is a list of stops in order:
// duels (tier, boss, who can come, their decks, the shop before it, what happens when it starts, is won or lost), and
// events and menus between duels. "default" plays for every run; a mode can play its own (Modes page, "Run timeline").
// The pickers and rule editors come from schemas.js, like the Modes page's.
import {project,CHECKS} from '../store.js';
import {el,form} from '../form.js';

const TIERS=[['0','Opening duel (the tutorial opponents)'],['1','Tier 1'],['2','Tier 2'],['3','Tier 3']];
// A duel is the empty choice: duel stops need no "type".
const KINDS=[['event','Event (between duels)'],['menu','Menu (between duels)']];
const kindOf=s=>s?.type||'duel';
const defaultTier=n=>n===0?0:Math.min(3,Math.floor(n/3)+1);
// The game's own run, as a timeline to start from: 9 duels, a boss every third one.
const gameRun=()=>Array.from({length:9},(_,i)=>(i+1)%3===0?{boss:true}:{});

// A checkbox whose missing value means `def` (only the other value is written).
function flag(key,label,def,hint,changed){
 return {key:'_'+key,type:'custom',render:obj=>{
  const box=el('input',{type:'checkbox'});box.checked=obj[key]??def;
  box.onchange=()=>{if(box.checked===def)delete obj[key];else obj[key]=box.checked;changed()};
  return el('div',{class:'field field-bool field-inline'},box,el('label',{text:label}),hint?el('small',{class:'hint',text:hint}):null)}};
}

// The run at a glance: one chip per stop, bosses marked, events and menus between duels.
function strip(t){
 let n=0;
 const chips=(t.stops||[]).map(s=>{
  const kind=kindOf(s);
  if(kind!=='duel')return el('span',{class:'chip timeline-chip timeline-'+kind,title:kind==='menu'?`Menu: ${s.menu||'?'}`:'Event',text:kind==='menu'?'Menu':'Event'});
  const i=n++,tier=s.tier??defaultTier(i);
  return el('span',{class:'chip timeline-chip timeline-duel'+(s.boss?' boss':''),title:`${s.name?s.name+' · ':''}Tier ${tier}${s.shop===false?' · no shop':''}`,text:`${s.boss?'Boss ':''}${i+1}${s.shop===false?' ·':''}`});
 });
 const bosses=(t.stops||[]).filter(s=>kindOf(s)==='duel'&&s.boss).length;
 return el('div',{class:'field wide'},el('label',{text:`${n} duel${n===1?'':'s'}, ${bosses} boss${bosses===1?'':'es'}`}),
  chips.length?el('div',{class:'chips timeline-strip'},...chips):el('span',{class:'muted',text:'No stops yet.'}),
  el('small',{class:'hint',text:'A "·" after a duel: no shop before it.'}));
}

const menuOptions=()=>Object.keys(project.files['menus.json']?.menus||{}).filter(k=>!k.startsWith('_')).map(k=>[k,project.files['menus.json'].menus[k]?.title||k]);
// Timeline ids, for the default and for modes (Modes page "Run timeline").
export const timelineOptions=()=>((project.files['timeline.json']?.timelines)||[]).filter(t=>t.id).map(t=>[t.id,t.name||t.id]);

// helpers from schemas.js: {group, doFields, WHEN, opponents, packs, relics, shopCategoryOptions, deckOptions, fillField,
// ACTION, actionTitle, actionIcon, changed}
export function timelineEditor(h){
 const {changed}=h,isDuel=s=>kindOf(s)==='duel';
 const whenGroup=(key,when,label)=>({key:'_'+key,type:'custom',show:isDuel,render:(s,rerender)=>{
  const box=h.group(label,()=>h.doFields(when))(s,rerender,key);
  // An empty "do" is left out of the file.
  if(s[key]&&!Object.keys(s[key]).length)delete s[key];
  return box}});
 const stopFields=[
  // "type": "duel" is the same as no type (the menu's empty choice).
  {key:'_type',type:'custom',render:s=>{if(s.type==='duel')delete s.type;return el('span',{hidden:true})}},
  {key:'type',label:'Stop',type:'select',options:KINDS,rerender:true,empty:'Duel',hint:'Events and menus happen between duels, when the player reaches the next duel\'s shop or opponent screen.'},
  {key:'name',label:'Name (shown on the opponent screen)',type:'text',placeholder:'The Bridge of Souls',show:isDuel},
  // Duels.
  {type:'section',label:'The duel',icon:'boss',show:isDuel},
  {key:'boss',label:'Boss duel',type:'bool',show:isDuel,hint:'One opponent, the boss reveal and music, boss curses and boss rewards.'},
  {key:'tier',label:'Opponents and decks of',type:'select',show:isDuel,empty:'The game\'s tier for this place',options:TIERS,numeric:true,hint:'Which opponents can come and which of their decks they play. Endless loops play Tier 4 as usual.'},
  {key:'curses',label:'Boss curses',type:'number',min:0,max:10,show:s=>isDuel(s)&&!!s.boss,placeholder:'The game\'s count',hint:'0 to 10. Empty: 1 for the first boss, 2 for the second, 3 after that.'},
  flag('shop','A shop comes before this duel',true,'Off: the player goes straight from the rewards to the deck and the opponent choice.',changed),
  {key:'heal',label:'LP healed before this duel',type:'number',show:isDuel,hint:'Below 0 takes LP away (never below 1).'},
  {type:'section',label:'Who can come',icon:'duelist',show:isDuel},
  {key:'opponents',label:'Only these opponents',type:'chips',options:h.opponents,addLabel:'Add an opponent…',empty:'Any of the tier',show:isDuel},
  {key:'add',label:'Add',type:'chips',options:h.opponents,addLabel:'Add an opponent…',show:isDuel},
  {key:'remove',label:'Remove',type:'chips',options:h.opponents,addLabel:'Take out an opponent…',show:isDuel},
  {key:'count',label:'Opponents on the screen (1-8)',type:'number',min:1,max:8,show:isDuel,hint:'The game shows 5. A boss duel keeps its one boss.'},
  {key:'reveal',label:'Always revealed',type:'bool',show:isDuel,hint:'Every opponent is shown without paying to reveal them.'},
  {...h.fillField,show:isDuel},
  {key:'decks',label:'Decks in this duel',type:'map',keyLabel:'Opponent',keyOptions:h.opponents,addLabel:'Give an opponent another deck',show:isDuel,value:{label:'Deck',type:'select',options:()=>h.deckOptions()}},
  {key:'rewards',label:'Fixed rewards',type:'map',keyLabel:'Opponent',keyOptions:h.opponents,addLabel:'Fix an opponent\'s rewards',show:isDuel,fields:[
   {key:'category',label:'Shop boost (category)',type:'select',empty:'Random',options:h.shopCategoryOptions},
   {key:'pack',label:'Guaranteed pack',type:'select',empty:'Random',options:h.packs},
   {key:'relic',label:'Guaranteed relic',type:'select',empty:'Random',options:()=>[['none','No relic'],...h.relics()]}]},
  {type:'section',label:'What happens',icon:'rule',show:isDuel},
  whenGroup('start','duel_start','When the duel starts'),
  whenGroup('won','duel_won','When the duel is won'),
  whenGroup('lost','duel_lost','When the duel is lost'),
  // Events and menus.
  {key:'do',label:'Do',type:'custom',show:s=>kindOf(s)==='event',render:(s,rerender)=>form([{key:'do',label:'Do',type:'list',itemLabel:'Action',addLabel:'Add an action',fields:h.ACTION('event'),title:h.actionTitle,itemIcon:h.actionIcon}],s,rerender)},
  {key:'menu',label:'Opens the menu',type:'select',show:s=>kindOf(s)==='menu',options:menuOptions,empty:'—',hint:'Make menus on the Menus page (Screens & events): texts, pictures, buttons with rewards, a card trader.'}];
 const title=(s,v,stops)=>{
  const kind=kindOf(s);
  if(kind==='event')return `Event${s.do?.length?` · ${s.do.length} action${s.do.length===1?'':'s'}`:''}`;
  if(kind==='menu')return `Menu · ${s.menu||'none picked'}`;
  return `${s.boss?'Boss duel':'Duel'}${s.name?` · ${s.name}`:''}`;
 };
 const timelineFields=[
  {key:'name',label:'Name',type:'text',placeholder:'Storm Gauntlet'},
  {key:'id',label:'Timeline ID',type:'text',placeholder:'gauntlet',hint:'1-40 lowercase letters, digits, - or _. Modes and rules ("Only when: Timeline") use it.'},
  {key:'description',label:'Description',type:'textarea'},
  flag('endless','Endless Mode is offered after a won run',true,'Endless loops play the whole timeline again with Tier 4 opponents.',changed),
  flag('unlocks','Counts for the game\'s achievements and unlocks',true,'Off: like Easy mode.',changed),
  {key:'_strip',type:'custom',render:t=>strip(t)},
  {key:'_start',type:'custom',render:(t,rerender)=>t.stops?.length?el('span'):el('div',{class:'row wrap'},
   el('button',{type:'button',class:'primary',text:'Start from the game\'s run (9 duels)',onclick:()=>{t.stops=gameRun();changed();rerender()}}))},
  {key:'stops',label:'Stops, in order',icon:'route',type:'list',itemLabel:'Stop',addLabel:'Add a stop',make:()=>({}),fields:stopFields,
   title:(s,v)=>`${v+1}. ${title(s)}`,itemIcon:s=>kindOf(s)==='duel'?(s.boss?'boss':'duelist'):kindOf(s)==='menu'?'menu':'event',
   rowClass:s=>'timeline-'+kindOf(s)+(s.boss?' boss':'')}];
 return {id:'timeline',title:'Run timeline',icon:'route',file:'timeline.json',fields:[
  {key:'_intro',type:'custom',render:()=>el('p',{class:'hint wide',text:'A timeline is a whole run, stop by stop: how many duels, which are bosses, who can come and with which decks, whether a shop comes first, and events or menus between duels. The default timeline plays in every run; a mode can play its own (Modes page).'})},
  {key:'default',label:'Every run plays',type:'select',empty:'The game\'s own run (9 duels)',options:timelineOptions,hint:'Modes with their own timeline play that one instead.'},
  {key:'timelines',label:'Timelines',icon:'route',type:'list',itemLabel:'Timeline',addLabel:'Add a timeline',make:()=>({stops:gameRun()}),fields:timelineFields,
   title:t=>`${t.name||'New timeline'} · ${t.id||'no ID'}`,
   copy:t=>{const c=structuredClone(t);c.id=(t.id||'timeline')+'-copy';c.name=(t.name||'Timeline')+' (copy)';return c}}]};
}

// Checks before export (store.js CHECKS).
function checkTimelines(files,err,warn){
 const data=project.files['timeline.json'];if(!data)return;
 const seen=new Set(),menus=project.files['menus.json']?.menus||{};
 for(const t of data.timelines||[]){
  const where=`Run timeline "${t.name||t.id||'a timeline'}"`;
  if(!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(t.id||''))err(`${where} needs an ID of 1-40 lowercase letters, digits, - or _.`);
  else if(seen.has(t.id))err(`${where}: two timelines have the ID "${t.id}".`);
  seen.add(t.id);
  const stops=t.stops||[],duels=stops.filter(s=>kindOf(s)==='duel');
  if(!duels.length)err(`${where} needs at least one duel.`);
  if(duels.length>60)err(`${where} has more than 60 duels.`);
  stops.forEach((s,i)=>{
   if(kindOf(s)==='menu'&&!s.menu)err(`${where}, stop ${i+1}: pick the menu it opens.`);
   else if(kindOf(s)==='menu'&&!menus[s.menu])warn(`${where}, stop ${i+1}: the menu "${s.menu}" is not on the Menus page.`);
   if(kindOf(s)==='event'&&!(s.do||[]).length)err(`${where}, stop ${i+1}: an event needs at least one action.`);
  });
  if(duels.length&&!duels.some(s=>s.boss))warn(`${where} has no boss duel.`);
 }
 if(data.default&&!seen.has(data.default))err(`Run timeline: "Every run plays" names "${data.default}", which is not one of the timelines.`);
 for(const m of project.files['modes.json']?.modes||[])if(m.timeline&&!seen.has(m.timeline))err(`Modes: "${m.name||m.id}" plays the timeline "${m.timeline}", which is not on the Run timeline page.`);
}
CHECKS.push(checkTimelines);
