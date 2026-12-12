// Installed mods (docs/modding/DESIGN.md, 2026-12-01): IndexedDB "ygo-mods", one record per mod with its files.
// IndexedDB works on every platform the game runs on (webapp, Android WebView, Windows WebView2, Linux WebKitGTK).
// Record: {id, manifest, files: Map(path -> Uint8Array), code: [paths], hash, size, enabled, trusted, order, installedAt}
// in the store "mods", and the same without files in "meta" (below).
// Each mod also has a small "meta" record (Dec 12): the same without its files, plus what the Mods window shows (its
// changes, whether it only changes looks, its icon). Lists, switches, load order and options read and write that record
// only. Before, every list read every installed mod's files: with many or large mods the start's 4-second read gave up
// and no mod loaded ("all my mods say 'on after restart' despite restarting", Lezusia on Discord, Dec 12, 17 mods), the
// Mods window ran out of memory ("i click mods, nothing happens, i click again ... crash"), and turning a large mod off
// rewrote all of it (tKwNw and BabblesBaffoon, Dec 12: a large mod "wont turn off", removing it crashed the game).
// The meta record holds the player's choices (enabled, trusted, order...); the "mods" record holds the files.
import {describeMod,looksOnly,modIcon} from './mod-format.js';
const VERSION=2;
let database;
export function metaOf(record){
 const {files,...meta}=record;
 try{meta.changes=describeMod(files)}catch{meta.changes=[]}
 try{meta.looksOnly=looksOnly(files,record.manifest)}catch{meta.looksOnly=false}
 try{meta.icon=modIcon(files,record.manifest)}catch{meta.icon=null}
 return meta;
}
function open(){
 if(database)return database;
 const current=database=new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(Error('This browser cannot store mods.'));return}
  const request=indexedDB.open('ygo-mods',VERSION);
  request.onupgradeneeded=()=>{
   const db=request.result,has=name=>!!db.objectStoreNames?.contains?.(name),hadMods=has('mods');
   if(!hadMods)db.createObjectStore('mods',{keyPath:'id'});
   if(has('meta'))return;
   const meta=db.createObjectStore('meta',{keyPath:'id'});
   // Mods installed before: one meta record each, read one mod at a time. Nothing in "mods" changes.
   const tx=request.transaction;if(!hadMods||!tx)return;
   const cursor=tx.objectStore('mods').openCursor();
   cursor.onsuccess=()=>{const c=cursor.result;if(!c)return;try{meta.put(metaOf(c.value))}catch(error){console.warn(error)}c.continue()};
  };
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();if(database===current)database=undefined};db.onclose=()=>{if(database===current)database=undefined};resolve(db)};
  request.onerror=()=>{if(database===current)database=undefined;reject(request.error)};
  request.onblocked=()=>{if(database===current)database=undefined;reject(Error('Close the game\'s other tabs, then start it again to use mods.'))};
 });
 return current;
}
// operation(stores) gets {mods, meta}; resolves with what it returns once the transaction is done (a request's result).
function run(mode,operation,names=['meta']){return open().then(db=>new Promise((resolve,reject)=>{
 const tx=db.transaction(names,mode),stores=Object.fromEntries(names.map(n=>[n,tx.objectStore(n)])),out=operation(stores);
 const value=()=>Array.isArray(out)?out.map(r=>r?.result):out&&'result' in out?out.result:out;
 tx.oncomplete=()=>resolve(value());tx.onerror=()=>reject(tx.error||Error('Could not read the installed mods.'));tx.onabort=()=>reject(tx.error||Error('Saving the mod was interrupted.'));
}))}

const byOrder=(a,b)=>a.order-b.order||a.installedAt-b.installedAt;
// The installed mods without their files (manifest, choices, changes, looksOnly, icon), in load order.
export const listMods=async()=>((await run('readonly',s=>s.meta.getAll()))||[]).sort(byOrder);
// One mod without its files (null when it is not installed).
export const getModInfo=async id=>(await run('readonly',s=>s.meta.get(id)))||null;
// One mod with its files: the files of "mods", everything else of "meta" (the player's choices live there).
export async function getMod(id){
 const [record,meta]=await run('readonly',s=>[s.mods.get(id),s.meta.get(id)],['mods','meta']);
 if(!record)return undefined;
 return meta?{...record,...meta,files:record.files}:record;
}
// A full device says so in words. Large mods (mod-zip.js, up to 2 GB) ask the browser to keep the mods' storage, so it
// is not cleared when the device runs low on space.
const BIG=64*1024*1024;
export const putMod=async record=>{
 if((record?.size||0)>BIG)try{await navigator.storage?.persist?.()}catch{}
 try{return await run('readwrite',s=>{s.meta.put(metaOf(record));return s.mods.put(record)},['mods','meta'])}
 catch(error){
  if(error?.name!=='QuotaExceededError')throw error;
  let room='';try{const e=await navigator.storage?.estimate?.();if(e?.quota)room=` (about ${Math.max(0,Math.round((e.quota-e.usage)/1048576))} MB free for the game)`}catch{}
  throw Error(`There is not enough space on this device for this mod${room}. Free some space or remove other mods, then try again.`);
 }
};
export const deleteMod=id=>run('readwrite',s=>{s.meta.delete(id);return s.mods.delete(id)},['mods','meta']);
// The player's choices (enabled, trusted, order, autoUpdate, saveChoice, options...) change the meta record only.
export async function updateMod(id,change){
 return run('readwrite',s=>{const r=s.meta.get(id);r.onsuccess=()=>{if(r.result)s.meta.put(Object.assign(r.result,change))};return r})
  .then(meta=>meta?Object.assign(meta,change):null);
}
// Moves one mod up (-1) or down (+1) in the load order; later mods win.
export async function moveMod(id,step){
 const mods=await listMods(),i=mods.findIndex(m=>m.id===id),j=i+step;if(i<0||j<0||j>=mods.length)return;
 [mods[i],mods[j]]=[mods[j],mods[i]];
 await run('readwrite',s=>{mods.forEach((m,n)=>{m.order=n;s.meta.put(m)})});
}
// from: the mods folder ZIP it came from (mod-folder.js), so Remove can say the ZIP is still there.
export async function installMod({files,manifest,code,hash,size},{trusted=false,from=null}={}){
 const old=await getModInfo(manifest.id),mods=await listMods();
 const record={id:manifest.id,manifest,files,code,hash,size,enabled:old?old.enabled:true,
  // An update that adds code is asked about again (DESIGN.md: safety rules).
  trusted:code.length?trusted:false,order:old?old.order:mods.length,installedAt:old?.installedAt||Date.now(),updatedAt:Date.now(),
  // "Update automatically" (mod-updates.js) stays on through updates.
  ...(old?.autoUpdate?{autoUpdate:true}:{}),
  // The player's save choice (mod-manager.js) stays through updates.
  ...(old?.saveChoice?{saveChoice:old.saveChoice}:{}),
  // So do the mod's options (mod-options.js; an update reset them before, Dec 12). Values the new version no longer
  // takes fall back to its defaults (optionValues).
  ...(old?.options?{options:old.options}:{}),
  ...(from||old?.from?{from:String(from||old.from)}:{})};
 await putMod(record);
 // Another version of an installed mod: its "What's new" window opens at the next start (mod-updates.js showModNews).
 if(old&&old.manifest.version!==manifest.version)try{const key='ygo-mod-news-v1',news=JSON.parse(localStorage.getItem(key)||'{}')||{};news[manifest.id]={from:news[manifest.id]?.from??old.manifest.version,to:manifest.version};localStorage.setItem(key,JSON.stringify(news))}catch{}
 return record;
}
