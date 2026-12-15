// Main menu cards drawn as real card pictures (user, Dec 15): each menu card's own card, with the menu title as the
// card name and its line as the card text, in the player's language, drawn by the translated-card renderer with a
// larger text size. The HTML card stays until its picture is ready. Gallery has no card of its own: the Meerkat on a
// Spell frame.
// Pictures are drawn once per language and text, kept in Cache Storage, and come back from there on later boots.
import {drawLocalizedCard} from './localized-card-art.js';
import {cardFacesReady} from './randomized-card-art.js';
import {cardPictureInfo} from './localized-cards.js';
import {currentLanguage,currentLocale,t} from './i18n.js';

const RENDER=2;                    // raise when the drawing changes, so cached pictures are drawn again
const SCALE=1.5,QUALITY=.86,TEXT_MAX=.045,NAME_BOOST=1.2;
const CACHE_PREFIX='ygo-menu-cards-';
// Menu cards drawn as other art on a card's frame, by menu action, else by card id. `fill` goes behind see-through art.
const ART_ON_FRAME={
 gallery:{art:'assets/Meerkat.png',crop:[120,70,197,368],frame:75500286,kind:'spell',line:'Spell Card',fill:['#2f6f73','#0f2f3a']},
 30834988:{art:'assets/menu/30834988.jpg',frame:28566710,kind:'trap',line:'Trap Card'},   // Continue: no scan in the game
};

let lang='',cache=null,cacheReady=null,fontsReady=null,busy=false;
const urls=new Map(),waiting=new Map(),failed=new Set();

function hash(text){let h=0x811c9dc5;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193)}return (h>>>0).toString(36)}
const loadImage=src=>new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=()=>no(Error('Could not load '+src));i.src=src});
const idle=globalThis.requestIdleCallback?fn=>requestIdleCallback(fn,{timeout:400}):fn=>setTimeout(fn,30);

function useLanguage(){
 const next=currentLanguage();if(next===lang)return;
 lang=next;for(const url of urls.values())URL.revokeObjectURL(url);urls.clear();waiting.clear();failed.clear();fontsReady=null;cache=null;
 cacheReady=globalThis.caches?caches.keys().then(async names=>{
  for(const name of names)if(name.startsWith(CACHE_PREFIX)&&name!==CACHE_PREFIX+lang)await caches.delete(name).catch(()=>{});
  cache=await caches.open(CACHE_PREFIX+lang);
 }).catch(()=>{cache=null}):Promise.resolve();
}

const keyOf=(id,name,desc,look)=>`menu-card/${lang}/${look||id}-${hash([RENDER,name,desc].join('|'))}.jpg`;

// The picture's URL when it is ready; otherwise undefined, and `onReady(url)` runs once it is drawn.
// title/desc are the English menu strings; they are translated here. action: the menu card's action (Gallery's own look).
export function menuCardPicture(id,title,desc,onReady,action){
 id=Number(id);if(!id||!globalThis.document)return undefined;
 useLanguage();
 const look=ART_ON_FRAME[action]?action:'';
 const name=t(title),text=t(desc),key=keyOf(id,name,text,look);
 if(urls.has(key))return urls.get(key);
 if(failed.has(key))return undefined;
 if(!waiting.has(key))waiting.set(key,{id,look,name,text,callbacks:[]});
 if(onReady)waiting.get(key).callbacks.push(onReady);
 pump();
 return undefined;
}

function pump(){
 if(busy||!waiting.size)return;
 busy=true;
 idle(async()=>{
  const [key,job]=waiting.entries().next().value;
  try{
   const url=await draw(key,job);
   if(url){urls.set(key,url);for(const fn of job.callbacks)try{fn(url)}catch{}}
  }catch(error){failed.add(key);console.warn('Menu card picture',job.id,error?.message||error)}
  finally{waiting.delete(key);busy=false;pump()}
 });
}

async function draw(key,{id,look,name,text}){
 const started=lang;
 await cacheReady;
 let blob=cache?await cache.match(key).then(r=>r?.blob()).catch(()=>null):null;
 if(!blob){
  fontsReady??=(async()=>{
   if(!document.fonts)return;
   const load=spec=>document.fonts.load(spec).catch(()=>{});
   await Promise.all([load('600 20px "YGO Card Name"'),load('500 20px "YGO Card Text"'),cardFacesReady(lang)]);
   if(lang==='ar')await Promise.all([load('700 20px "Noto Naskh Arabic"'),load('500 20px "Noto Naskh Arabic"')]);
   try{await document.fonts.ready}catch{}
  })().catch(()=>{});
  await fontsReady;
  let scan,info;
  const onFrame=ART_ON_FRAME[look||id];
  if(onFrame){
   const [frame,art]=await Promise.all([loadImage(`assets/cards/${onFrame.frame}.jpg`),loadImage(onFrame.art)]);
   scan=document.createElement('canvas');scan.width=frame.width;scan.height=frame.height;
   const ctx=scan.getContext('2d');ctx.drawImage(frame,0,0);
   const x=frame.width*.122,y=frame.height*.183,w=frame.width*.756,h=frame.height*.518;
   if(onFrame.fill){
    const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,onFrame.fill[0]);g.addColorStop(1,onFrame.fill[1]);
    ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
    const [cx,cy,cw,ch]=onFrame.crop||[0,0,art.width,art.height];   // the art's visible part, without its empty border
    const ah=h*.92,aw=ah*cw/ch;
    ctx.drawImage(art,cx,cy,cw,ch,x+(w-aw)/2,y+h-ah,aw,ah);
   }else ctx.drawImage(art,x,y,w,h);
   info={kind:onFrame.kind,name,desc:text,line:t(onFrame.line)};
  }else{
   info=cardPictureInfo(id,{name,desc:text});
   if(!info)throw Error('no card info');
   scan=await loadImage(`assets/cards/${id}.jpg`);
  }
  if(started!==lang)return null;
  const canvas=drawLocalizedCard(document.createElement('canvas'),scan,info,{lang,scale:SCALE,locale:currentLocale(),textMax:TEXT_MAX,nameBoost:NAME_BOOST});
  blob=await new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('encode')),'image/jpeg',QUALITY));
  canvas.width=canvas.height=0;if(scan.width&&scan.getContext)scan.width=scan.height=0;
  if(started!==lang)return null;
  if(cache)await cache.put(key,new Response(blob,{headers:{'Content-Type':'image/jpeg'}})).catch(()=>{});
 }
 return started===lang?URL.createObjectURL(blob):null;
}
