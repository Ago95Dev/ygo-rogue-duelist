// Assembly Line, Bandit Keith's Fiendish Engine loadout relic (user, 2026-12-13): "Once per turn, if a face-up Machine
// monster you control is destroyed by battle or card effect: You can target 1 Level 7 or lower Machine monster in your GY,
// except a monster destroyed this way; Special Summon it in Defense Position." Real-core duels with the relic's own script.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,L}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json'),id=n=>{const c=meta.cards.find(c=>c.name===n);assert(c,n);return c.id};
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const script=artifacts=>execFileSync(python,['-B','-c',"import sys,json;sys.path.insert(0,'.');import passives;print(passives.script(json.loads(sys.argv[1])))",JSON.stringify({curses:[],artifacts,challenge_level:0,character:4})],{cwd:root,encoding:'utf8',env:{...process.env,PYTHONUTF8:'1'}});
const ENGINE=id('Fiendish Engine Ω'),BARREL=id('Barrel Dragon'),TWIN=id('Twin-Barrel Dragon'),METALZOA=id('Metalzoa'),ZOA=id('Zoa'),FILLER=id('Pot of Greed');
let checks=0;const same=(a,b,why)=>{assert.deepEqual(a,b,why);checks++};

// Before turn 1: Fiendish Engine, Twin-Barrel Dragon and Zoa (a Fiend) on the field; Barrel Dragon and Metalzoa (Level 8)
// in the GY. Then, by card effect: Zoa in turn 1's Standby Phase (not a Machine), the Engine in Main Phase 1, Twin-Barrel
// Dragon in the End Phase (the turn is spent), and in turn 3's Main Phase 1 whatever Barrel Dragon is on the field.
const take=code=>`Duel.GetMatchingGroup(Card.IsCode,0,LOCATION_DECK,0,nil,${code}):GetFirst()`;
const kill=code=>`local c=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_MZONE,0,nil,${code}) if c then Duel.Destroy(c,REASON_EFFECT) end`;
const at=(when,turn,op)=>`do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE_START|${when})
e:SetCondition(function() return Duel.GetTurnCount()==${turn} end) e:SetOperation(function() ${op} end) Duel.RegisterEffect(e,0) end`;
const setup=`do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_STARTUP)
e:SetOperation(function(e) e:Reset()
 for _,code in ipairs({${ENGINE},${TWIN},${ZOA}}) do Duel.MoveToField(${take('code')},0,0,LOCATION_MZONE,POS_FACEUP_ATTACK,true) end
 for _,code in ipairs({${BARREL},${METALZOA}}) do Duel.SendtoGrave(${take('code')},REASON_RULE) end end) Duel.RegisterEffect(e,0) end
${at('PHASE_STANDBY',1,kill(ZOA))}
${at('PHASE_MAIN1',1,kill(ENGINE))}
${at('PHASE_END',1,kill(TWIN))}
${at('PHASE_MAIN1',3,kill(BARREL))}`;

async function run(artifacts){
 const e=await new MobileDuel([...meta.cards,...meta.tokenCards]).init([data,scripts]);
 // Keith goes first (seed 7 has no coin-toss relic here): turns 1 and 3 are his.
 let s=e.start([ENGINE,TWIN,ZOA,BARREL,METALZOA,...Array(35).fill(FILLER)],Array(40).fill(FILLER),8000,8000,5,7,[],[],script(artifacts)+'\n'+setup);
 const asked=[],offered=[],fields={};
 for(let i=0;i<4000&&!s.finished&&e.turn<=3;i++){const m=e.pending;if(!m)break;let answer=null;
  fields[e.turn]=e.query(0,L.MZONE).filter(Boolean).map(c=>({code:c.code,position:c.position}));
  if(m.player===0&&m.type===M.SELECT_YESNO){asked.push(e.turn);answer={type:R.SELECT_YESNO,yes:true}}
  else if(m.player===0&&m.type===M.SELECT_CARD&&asked.length>offered.length){
   offered.push(m.selects.map(c=>c.code).sort());answer={type:R.SELECT_CARD,indicies:[0]};
  }
  s=e.respond(answer||e.auto());
 }
 same(e.errors.filter(x=>x.trim()),[],'no script errors');
 const out={asked,offered,field:e.query(0,L.MZONE).filter(Boolean).map(c=>({code:c.code,position:c.position})),turn1:fields[2]};
 e.destroy();return out;
}

const withRelic=await run(['assembly_line']);
same(withRelic.asked,[1,3],'asked when the Engine fell (turn 1, not for Zoa, not again for Twin-Barrel Dragon) and in turn 3');
same(withRelic.offered,[[BARREL],[TWIN]],'only Level 7 or lower Machines, never the monster just destroyed or Metalzoa (Level 8)');
same(withRelic.turn1,[{code:BARREL,position:4}],'Barrel Dragon came back in face-up Defense Position on turn 1');
same(withRelic.field,[{code:TWIN,position:4}],'Twin-Barrel Dragon came back on turn 3 after Barrel Dragon was destroyed');
const without=await run([]);
same([without.asked,without.offered],[[],[]],'without the relic nothing is asked');
console.log(`PASS Assembly Line: once per turn, Machines only, Level 7 or lower, not the destroyed monster, Defense Position (${checks} checks)`);
process.exit(0);
