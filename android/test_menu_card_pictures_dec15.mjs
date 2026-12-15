// Main menu cards drawn as card pictures (user, Dec 15): the module, its hook in the menu template, the renderer's
// text options, the Gallery look and the new menu lines in every language.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const web=path.join(here,'web');
const read=f=>fs.readFileSync(path.join(web,f),'utf8');
let checks=0;
const ok=(cond,msg)=>{if(!cond){console.error('FAIL',msg);process.exit(1)}checks++};

const pictures=read('menu-card-pictures.js');
ok(/export function menuCardPicture\(id,title,desc,onReady,action\)/.test(pictures),'menuCardPicture is exported');
ok(/gallery:\{art:'assets\/Meerkat\.png'/.test(pictures),'Gallery draws the Meerkat');
ok(/30834988:\{art:'assets\/menu\/30834988\.jpg',frame:28566710/.test(pictures),'Continue draws its menu art on a Trap frame');
ok(fs.existsSync(path.join(web,'assets/Meerkat.png'))&&fs.existsSync(path.join(web,'assets/menu/30834988.jpg')),'the art files exist');
ok(/caches\.open\(CACHE_PREFIX\+lang\)/.test(pictures),'pictures are kept per language');
ok(/textMax:TEXT_MAX,nameBoost:NAME_BOOST/.test(pictures),'bigger text and name are asked for');

const art=read('localized-card-art.js');
ok(/locale,textMax,nameBoost=1\}=\{\}\)/.test(art),'renderer takes textMax and nameBoost');
ok(/hi=textMax\?H\*textMax:rtl\?H\*0\.0225:H\*0\.0215/.test(art),'normal cards keep their text size');
ok(/\*nameScale\*nameBoost\)/.test(art),'nameBoost scales the name');

ok(/export function cardPictureInfo\(id,text\)/.test(read('localized-cards.js')),'cardPictureInfo is exported');

const mobile=read('mobile.js');
ok(mobile.includes("import {menuCardPicture} from './menu-card-pictures.js'"),'mobile.js imports the module');
ok(/const pic=menuPictureUrl\(m\);return `<button class="menu-card \$\{m\[2\]\}\$\{pic\?' pictured':''\}"/.test(mobile),'menu template marks pictured cards');
ok(mobile.includes('<img class="menu-card-picture" src="${pic}"'),'menu template shows the picture');
ok(mobile.includes("['New Run',71625222,'effect','Start a new journey'"),'New Run line');
ok(mobile.includes("['Tag Duels',81332143,'spell','Team up with a friend.'"),'Tag Duels line');
ok(/\},m\[4\]\)\|\|'';/.test(mobile),'the menu action reaches menuCardPicture (Gallery look)');

const css=read('mobile.css');
ok(/\.menu-card\.pictured>:not\(\.menu-card-picture\)\{display:none!important\}/.test(css),'HTML card steps aside');

for(const lang of ['de','es','fr','it','pt','ja','ko','zh','zh-tw','ar']){
 const ui=JSON.parse(read(`i18n/${lang}.json`)).ui;
 ok(ui['Start a new journey']&&ui['Team up with a friend.'],`${lang} has both menu lines`);
}
console.log(`PASS menu card pictures: ${checks} checks`);
