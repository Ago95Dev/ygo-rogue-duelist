// A material relic's fusion hint lists the fusion's other materials once that fusion is discovered, marks the ones this
// run owns, and opens the fused relic's own card over the window with a Back button (user, 2026-12-15). An undiscovered
// recipe never reaches the markup.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const content=JSON.parse(fs.readFileSync(new URL('./web/content.json',import.meta.url),'utf8').replace(/^﻿/,''));
globalThis.document??={addEventListener(){}};globalThis.localStorage??={getItem(){return null},setItem(){}};
const {fusionHint,setFusionState}=await import('./web/relic-inspect.js');
const html=s=>String(s).replace(/&/g,'&amp;').replace(/'/g,'&#39;');
const name=id=>html(content.artifacts[id][0]);
const fused=Object.keys(content.fusionMaterials).find(k=>content.fusionMaterials[k].pieces.length===2&&!content.fusionMaterials[k].required);
const [piece,other]=content.fusionMaterials[fused].pieces;

// Undiscovered: the other material is never named, even when owned.
setFusionState(()=>({found:[],owned:[piece,other]}));
{const h=fusionHint(content,piece);assert(!h.includes('fusion-others')&&!h.includes(name(other)),h)}
// Discovered, the other piece missing: named with its icon, marked missing.
setFusionState(()=>({found:[fused],owned:[piece]}));
{const h=fusionHint(content,piece);
 assert.match(h,/<span class="fusion-others"><small>Other materials<\/small><span class="fusion-other missing">/,h);
 assert(h.includes(`<span>${name(other)}</span></span>`),'other material named');
 assert.match(h,/<span class="fusion-other missing"><img src="[^"]+" alt=""/,'with its icon');
 assert(!h.includes(`<span>${name(piece)}</span>`),'the inspected relic is not listed again');
 assert(h.startsWith('<button type="button" class="fusion-hint" data-do="fusion-info"'),'the fused relic is a button')}
// The shop's hover tip goes away on any click, so there it is text, not a button.
{const h=fusionHint(content,piece,{link:false});assert(h.startsWith('<div class="fusion-hint">')&&!h.includes('data-do')&&h.includes('fusion-others'),h)}
const app0=fs.readFileSync(new URL('./web/mobile.js',import.meta.url),'utf8');
assert(app0.includes('${fusionHint(content,item.id,{link:false})}'),'shop hover tip');
// Owned: ticked "Owned".
setFusionState(()=>({found:[fused],owned:[other]}));
assert.match(fusionHint(content,piece),/<span class="fusion-other owned">.*<i>Owned<\/i><\/span>/);
// Fused this run: no list.
setFusionState(()=>({found:[fused],owned:[fused]}));
assert.doesNotMatch(fusionHint(content,piece),/fusion-others/);
// Outside a run: listed, neither owned nor missing.
setFusionState(()=>({found:[fused],owned:null}));
{const h=fusionHint(content,piece);assert.match(h,/<span class="fusion-other">/);assert.doesNotMatch(h,/owned|missing/)}

// Any 3 of 6 (Attribute Mutation): one Attribute leaves "Any 2 of:" the other five.
{const m=content.fusionMaterials.attribute_mutation,[first,...rest]=m.pieces;
 setFusionState(()=>({found:['attribute_mutation'],owned:[first,rest[0]]}));
 const h=fusionHint(content,first);
 assert(h.includes('<small>Any {0} of:</small>'.replace('{0}',m.needed-1)),h);
 assert.equal((h.match(/class="fusion-other[ "]/g)||[]).length,rest.length,'the other five');
 assert.equal((h.match(/fusion-other owned/g)||[]).length,1,'one owned')}
// Unstable DNA: DNA Rewrite + Kindred Bond + 1 Surgery. A Surgery needs only the two required pieces; Kindred Bond needs
// DNA Rewrite and "Any 1 of:" the Surgeries.
{const m=content.fusionMaterials.unstable_dna,surgeries=m.pieces.filter(p=>!m.required.includes(p));
 setFusionState(()=>({found:['unstable_dna'],owned:[]}));
 const s=fusionHint(content,surgeries[0]);
 assert(s.includes(`<span>${name('dna_rewrite')}</span>`)&&s.includes(`<span>${name('kindred_bond')}</span>`)&&!s.includes(`<span>${name(surgeries[1])}</span>`)&&!s.includes('Any '),s);
 const k=fusionHint(content,'kindred_bond');
 assert(k.includes(`<span>${name('dna_rewrite')}</span>`)&&k.includes('<small>Any 1 of:</small>')&&surgeries.every(p=>k.includes(`<span>${name(p)}</span>`)),k)}

// The app: the fused relic opens over the material's window (inspectParent), says Back, only for a discovered fusion,
// and works while a duel is busy.
const app=fs.readFileSync(new URL('./web/mobile.js',import.meta.url),'utf8');
const handler=app.match(/if\(a==='fusion-info'\)\{.*?return\}/)?.[0]||'';
assert(handler.includes("(state.profile?.fused_relics||[]).includes(id)")&&handler.includes('inspectParent=previous')&&handler.includes("textContent='Back'")&&handler.includes('relicInfoMarkup(id)'),handler);
assert.match(app,/'relic-detail','fusion-info','active-curses'/,'allowed while busy');
const css=fs.readFileSync(new URL('./web/mobile.css',import.meta.url),'utf8');
assert.match(css,/\.fusion-hint \.fusion-others\{/);
// Translated in every UI language.
for(const lang of ['de','es','fr','it','pt','ja','ko','zh','zh-tw','ar']){
 const t=JSON.parse(fs.readFileSync(new URL(`../data/i18n/ui/${lang}.json`,import.meta.url),'utf8'));
 for(const key of ['Other materials','Owned','Any {0} of:','Back'])assert(t[key],`${lang}: ${key}`);
}
console.log('PASS fusion hints list the other materials of discovered fusions, and the fused relic opens with Back');
