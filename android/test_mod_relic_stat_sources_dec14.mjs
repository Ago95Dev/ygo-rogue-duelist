// Mod relics' Lua stat effects show in the inspection window (a modder's request, 2026-12-14: Atium, "Crew Member
// monsters gain 400 ATK", a Lua field effect, changed the stats but tapping the monster did not credit the relic).
// mod_hooks.STAT_TAGS tags every effect a mod relic's or curse's Lua creates; engine.js relicStats asks the core which
// of them apply to a monster and how much. Harpie Lady (0x64) stands in for the mod's "Crew Member" archetype.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const web=new URL('./web/',import.meta.url),root=new URL('../',import.meta.url);
const read=f=>JSON.parse(fs.readFileSync(new URL(f,web),'utf8').replace(/^﻿/,''));
const content=read('content.json'),data=read('engine-data.json'),scripts=read('scripts.json');
const {DuelEngine,parseRelicStats}=await import(new URL('engine.js',web));
const {mergeStatSources,activeEffectsMarkup}=await import(new URL('active-effects.js',web));
const python=fileURLToPath(new URL('python/python.exe',root));
const HARPIE=76812113,BLUE_EYES=89631139;
const passives=(artifacts,curses=[])=>execFileSync(fs.existsSync(python)?python:'python',['-B','-c',`
import sys,json;sys.path.insert(0,'.')
import content,mod_hooks,mod_relic_blocks,passives
def add(key,name,code):
    content.ART_INFO[key]={'effect':'mod_lua','amount':0,'filter':'','tag':'offense','art':key+'.png'}
    content.ARTIFACTS[key]=(name,90,name)
    mod_hooks.RELIC_LUA[key]=code
# Atium as the modder wrote it: a Lua field effect checking the archetype.
add('atium','Atium','''local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD)
e:SetCode(EFFECT_UPDATE_ATTACK)
e:SetTargetRange(LOCATION_MZONE,0)
e:SetTarget(function(e,c) return c:IsSetCard(0x64) and c:IsFaceup() end)
e:SetValue(400)
Duel.RegisterEffect(e,0)''')
# A blocks relic (the Mod Maker's "always: boost DEF" block) and a Lua one whose second effect is a Clone.
add('gale_banner','Gale Banner',mod_relic_blocks.lua([{'when':{'k':'always'},'do':[{'k':'boost_def','monster':'set:Harpie','n':300}]}]))
add('twin_plate','Twin Plate','''local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_UPDATE_DEFENSE) e:SetTargetRange(LOCATION_MZONE,0) e:SetValue(function(e,c) return 100*Duel.GetFieldGroupCount(0,LOCATION_MZONE,0) end)
Duel.RegisterEffect(e,0)
local e2=e:Clone() e2:SetValue(50) Duel.RegisterEffect(e2,0)''')
mod_hooks.CURSE_LUA['rust']='''local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_UPDATE_ATTACK) e:SetTargetRange(LOCATION_MZONE,0) e:SetValue(-100)
Duel.RegisterEffect(e,0)'''
print(passives.script({'artifacts':json.loads(sys.argv[1]),'curses':json.loads(sys.argv[2]),'round':1,'character':0,'lp':8000},telemetry=False))
`,JSON.stringify(artifacts),JSON.stringify(curses)],{cwd:fileURLToPath(root),encoding:'utf8'});

const engine=async(script)=>{const duel=await new DuelEngine([...content.cards,...(content.tokenCards||[])]).init([data,scripts]);const deck=Array(40).fill(BLUE_EYES);duel.start(deck,deck,8000,8000,5,7,[],[],script,5,null,null);
 duel.core.loadScript(duel.h,'setup.lua',`Debug.AddCard(${HARPIE},0,0,LOCATION_MZONE,0,POS_FACEUP_ATTACK) Debug.AddCard(${HARPIE},0,0,LOCATION_MZONE,1,POS_FACEUP_ATTACK) Debug.AddCard(${BLUE_EYES},0,0,LOCATION_MZONE,2,POS_FACEUP_ATTACK) Debug.AddCard(${HARPIE},0,0,LOCATION_MZONE,3,POS_FACEDOWN_DEFENSE)`);
 return duel};

// 1. The modder's case: two face-up "Crew Members" each show exactly +400 ATK from Atium (not 400 per matching monster).
{
 const duel=await engine(passives(['atium','gale_banner','twin_plate'],['rust']));
 const mz=duel.query(0,4);
 assert.equal(mz[0].attack,1300+400-100,'Atium and the curse change the stats in the core');
 const byKey=rows=>Object.fromEntries(rows.map(r=>[r.key,{atk:r.atk,def:r.def}]));
 for(const seq of [0,1])assert.deepEqual(byKey(duel.relicStats(0,seq)),{atium:{atk:400,def:0},gale_banner:{atk:0,def:300},twin_plate:{atk:0,def:450},'curse:rust':{atk:-100,def:0}},'Harpie Lady '+seq);
 assert.deepEqual(byKey(duel.relicStats(0,2)),{twin_plate:{atk:0,def:450},'curse:rust':{atk:-100,def:0}},'a monster outside the archetype gets no Atium');
 assert.deepEqual(duel.relicStats(0,3),[],'a face-down monster gets nothing from face-up-only effects');
 assert.deepEqual(duel.relicStats(0,4),[],'an empty zone');
 assert.ok(!duel.errors.some(x=>String(x).includes('SHADOW_RELIC_STATS')),'the probe reports nowhere else: '+duel.errors.join(' | '));
 // What the inspection window draws (mobile.js activeEffects): Atium's own icon with +400 ATK, and the amounts add up to
 // the live stats, so no card is guessed as an "unexplained" source.
 const live=duel.relicStats(0,0),relics=mergeStatSources([],live.filter(x=>!x.key.startsWith('curse:')));
 const markup=activeEffectsMarkup(relics.map(x=>({kind:'relic',src:`assets/relics/${x.key}.png`,name:x.key,atk:x.atk,def:x.def})),s=>s);
 assert.match(markup,/<img src="assets\/relics\/atium\.png" alt="atium"[^>]*><b>\+400 ATK<\/b>/);
 assert.doesNotMatch(markup,/\+800/);
 const explained=live.reduce((sum,x)=>sum+x.atk,0);assert.equal(mz[0].attack-1300,explained);
 duel.destroy();
}
// 2. Code a mod adds to a game relic sums with the game's own row for that key; zero rows are dropped.
assert.deepEqual(mergeStatSources([{key:'storm',atk:300,def:0}],[{key:'storm',atk:200,def:0},{key:'atium',atk:400,def:0},{key:'none',atk:0,def:0}]),[{key:'storm',atk:500,def:0},{key:'atium',atk:400,def:0}]);
assert.deepEqual(parseRelicStats(['other','SHADOW_RELIC_STATS\natium\t1\t400\natium\t1\t400\nbanner\t2\t-300']),[{key:'atium',atk:800,def:0},{key:'banner',atk:0,def:-300}]);
// 3. A duel without mod Lua never runs the probe (vanilla: no work at all).
{
 const duel=await engine(passives([]));
 assert.equal(duel.relicFx,false);let loaded=0;const load=duel.core.loadScript;duel.core.loadScript=(...a)=>{loaded++;return load.apply(duel.core,a)};
 assert.deepEqual(duel.relicStats(0,0),[]);assert.equal(loaded,0);duel.core.loadScript=load;
 duel.destroy();
}
// 4. The inspection window asks the core (mobile.js), and only for a monster on the field.
const mobile=fs.readFileSync(new URL('mobile.js',web),'utf8');
assert.match(mobile,/loc===L\.MZONE&&typeof engine\.relicStats==='function'\?engine\.relicStats\(p,live\.sequence\)/);
console.log('PASS mod relic and curse Lua stat effects show in the inspection window with their exact amounts');
