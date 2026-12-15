/* Presentation-only UI. No engine, save bridge, HTML rendering from data, or network. */
(() => {
  'use strict';
  const native = window.RogueDualPanelNative;
  const content = document.getElementById('content'), status = document.getElementById('status');
  const copy = document.getElementById('copy'), tabs = [...document.querySelectorAll('nav [data-mode]')];
  const list = x => Array.isArray(x) ? x : [];
  let snapshot = {}, mode = 'card', battleTab = 'Overview', runTab = 'Deck', manual = null, pinned = '', prior = '';
  const add = (p,tag,text,cls) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = String(text);
    if (cls) e.className = cls;
    p.append(e); return e;
  };
  const hint = (p,t) => add(p,'p',t,'hint');
  const section = (p,t) => add(p,'h2',t);
  const art = src => {
    if(typeof src !== 'string')return '';
    const path=src.replace(/^\//,'');
    return /^(assets|textures)\/[\w./ -]+\.(png|jpe?g|webp|gif)$/i.test(path)&&
      !path.split('/').some(s=>s==='.'||s==='..')?'/'+path:'';
  };
  function showCard(p,c) {
    if(!c?.name){hint(p,'Highlight a card on the top screen, or choose one below.');return;}
    const box = add(p,'article',null,'card');
    const src = art(c.art);
    if(src){const i=add(box,'img');i.src=src;i.alt=c.name;i.onerror=()=>{i.remove();box.classList.add('no-art');};}
    else box.classList.add('no-art');
    const detail=add(box,'div');add(detail,'p','CARD DETAILS','eyebrow');add(detail,'h2',c.name);
    const facts=[c.type,c.race,c.attribute,c.level!=null?'Level '+c.level:'',c.atk!=null?'ATK '+c.atk:'',c.def!=null?'DEF '+c.def:'',
      c.count>1?'×'+c.count:'',c.price!=null?c.price+' '+(c.currency||'coins'):'',c.position].filter(Boolean);
    add(detail,'p',facts.join(' · '),'facts');add(detail,'p',c.text||'No card text available.','effect');
    if(list(c.archetypes).length)add(detail,'p',c.archetypes.join(' · '),'facts');
  }
  function grid(p,title,rows,onSelect){
    section(p,title);
    if(!list(rows).length){hint(p,'No cards to display.');return;}
    const g=add(p,'div',null,'grid');
    rows.forEach(c=>{
      if(!c?.name)return;
      const b=add(g,'button',null,'tile');b.type='button';
      const src=art(c.art);
      if(src){const i=add(b,'img');i.src=src;i.alt='';i.loading='lazy';i.onerror=()=>i.remove();}
      add(b,'span',c.name); if(c.count>1)add(b,'small','×'+c.count);
      if(c.price!=null)add(b,'small',c.price+' '+c.currency+(c.affordable?'':' · unavailable'));
      b.onclick=()=>onSelect(c);
    });
  }
  function choose(c){manual=c;select('card');}
  function cardView(){
    const c=manual||snapshot.selected;
    if(c){showCard(content,c);const b=add(content,'button','Back to card list');b.onclick=()=>{manual=null;cardList();};return;}
    cardList();
  }
  function cardList(){
    content.replaceChildren();native?.setMode('other');
    if(snapshot.screen==='online-duel'){hint(content,'Highlight a card above. Online mode mirrors the game’s visible card reader only.');return;}
    if(snapshot.screen==='unavailable'){hint(content,'Companion is not available for this game mode. Use the top screen.');return;}
    hint(content,'Highlight a card above for full artwork and effect text.');
    if(snapshot.screen==='duel')grid(content,'Your hand',snapshot.hand,choose);
    else if(list(snapshot.offers).length)grid(content,'Shop offers',snapshot.offers,choose);
    else if(list(snapshot.deck).length)grid(content,'Current deck',snapshot.deck,choose);
    else hint(content,'Open a deck, shop, or duel to get started.');
  }
  function subnav(labels,selected,fn){
    const b=add(content,'div',null,'tabs');
    for(const label of labels){const btn=add(b,'button',label);btn.setAttribute('aria-pressed',String(label===selected));btn.onclick=()=>{fn(label);paint();};}
  }
  function runView(){
    add(content,'h1','Run reference');
    if(snapshot.minimum==null){hint(content,'Open a solo campaign run.');return;}
    const main=list(snapshot.deck).filter(x=>!x.extra).reduce((n,c)=>n+c.count,0);
    const extra=list(snapshot.deck).filter(x=>x.extra).reduce((n,c)=>n+c.count,0);
    add(content,'p','Main '+main+' / '+snapshot.minimum+'–'+snapshot.maximum+' · Extra '+extra+' / '+snapshot.extraLimit,'facts');
    subnav(['Deck','Archetypes','Relics','Shop'],runTab,x=>runTab=x);
    if(runTab==='Deck')grid(content,'Current deck',snapshot.deck,choose);
    if(runTab==='Relics')for(const r of list(snapshot.relics)){const box=add(content,'article',null,'stack');add(box,'h3',r.name);add(box,'p',r.text);}
    if(runTab==='Shop'){grid(content,'Currently available stock',snapshot.offers,choose);
      for(const r of list(snapshot.rewards))add(content,'p',r,'stack');}
    if(runTab==='Archetypes'){
      const inventory=list(snapshot.inventory), counts=new Map(), inDeck=new Map();
      for(const c of inventory)for(const key of list(c.archetypes))counts.set(key,(counts.get(key)||0)+c.count);
      for(const c of list(snapshot.deck))for(const key of list(c.archetypes))inDeck.set(key,(inDeck.get(key)||0)+c.count);
      hint(content,'Track cards by their actual game set codes. This is not a deck recommendation.');
      if(snapshot.inventoryTruncated)hint(content,'Large inventory: panel shows a partial list. Copy snapshot for all copies.');
      for(const [name,count] of [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))){
        const row=add(content,'div',null,'row'),b=add(row,'button',name);b.setAttribute('aria-pressed',String(pinned===name));
        add(row,'span',count+' owned · '+(inDeck.get(name)||0)+' in deck','pill');b.onclick=()=>{pinned=pinned===name?'':name;paint();};
      }
      if(pinned){grid(content,'Owned · '+pinned,inventory.filter(c=>list(c.archetypes).includes(pinned)),choose);
        grid(content,'Matching shop singles',list(snapshot.offers).filter(c=>c.id&&list(c.archetypes).includes(pinned)),choose);}
      if(!counts.size)hint(content,'No set-coded archetypes in view.');
    }
  }
  function battleView(){
    add(content,'h1','Battle hub');subnav(['Overview','Graveyards','Effects','History'],battleTab,x=>battleTab=x);
    if(snapshot.screen!=='duel'){hint(content,'Open a solo duel.');return;}
    if(battleTab==='Overview'){
      const counters=add(content,'div',null,'counter');
      for(const [name,num] of [['Your LP',snapshot.lp],['Turn',snapshot.turn],['Opponent LP',snapshot.enemyLp]]){const d=add(counters,'div');add(d,'small',name);add(d,'strong',num??'—');}
      add(content,'p',[snapshot.phase,snapshot.player===0?'Your turn':'Opponent turn'].filter(Boolean).join(' · '),'facts');
      grid(content,'Your field',snapshot.ownField,choose);grid(content,'Opponent face-up cards',snapshot.enemyField,choose);
      if(snapshot.enemyFacedown)hint(content,snapshot.enemyFacedown+' face-down card(s).');
    }else if(battleTab==='Graveyards'){
      grid(content,'Your graveyard',snapshot.ownGrave,choose);grid(content,'Opponent graveyard',snapshot.enemyGrave,choose);
    }else if(battleTab==='Effects'){
      hint(content,'Visible continuous / equip / field cards and negated cards; follow the actual game prompt.');
      for(const e of list(snapshot.activeEffects)){const b=add(content,'article',null,'stack');add(b,'h3',e.name);add(b,'small',e.owner,'facts');add(b,'p',e.text);}
    }else {
      if(!list(snapshot.duelLog).length)hint(content,'No actions yet.');
      for(const e of [...list(snapshot.duelLog)].reverse())add(content,'p',e.text,'stack');
    }
  }
  function paint(reset=false){
    const scroll=reset?0:content.scrollTop;content.replaceChildren();
    if(mode==='battle')battleView();else if(mode==='run')runView();else cardView();
    content.scrollTop=scroll;
    tabs.forEach(b=>{b.hidden=b.dataset.mode==='battle'&&snapshot.screen!=='duel';b.setAttribute('aria-pressed',String(b.dataset.mode===mode));});
    status.textContent=[snapshot.character,snapshot.screen==='duel'?'Duel':snapshot.screen==='online-duel'?'Online · card reader only':snapshot.screen,snapshot.gold!=null?snapshot.gold+' coins':''].filter(Boolean).join(' · ');
    // Export opens a confirmation/preview on the primary screen; it never sends anything.
    copy.disabled=!['draft','shop','routes','reward','duel'].includes(snapshot.screen);
    native?.setMode(mode==='card' && !manual && snapshot.selected ? 'card':'other');
  }
  function select(next){mode=next;paint(true);}
  for(const b of tabs)b.onclick=()=>select(b.dataset.mode);
  copy.onclick=()=>native?.exportSnapshot();
  window.RogueDualPanel={render(json){
    try{
      const next=typeof json==='string'?JSON.parse(json):json;
      if(!next||typeof next.screen!=='string')return;
      const key=JSON.stringify([next.screen,next.duelIdentity,next.character,next.selected]);
      if(prior!==key)manual=null;
      if(next.runKey!=null&&next.runKey!==snapshot.runKey)pinned='';
      prior=key;snapshot=next;
      if(mode==='battle'&&next.screen!=='duel')mode='card';
      paint();
    }catch{content.replaceChildren();hint(content,'Companion could not read the game state. Use the top screen.');native?.setMode('other');}
  }};
  paint();native?.loaded();
})();
