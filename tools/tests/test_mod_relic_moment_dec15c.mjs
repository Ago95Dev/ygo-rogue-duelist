// Discord Dec 15 (Lunabell's "Ancient Gears" mod, more-gears 1.0.0): the relic "Gadget Intigration" put the always-on
// block "you can Normal Summon 1 ... in addition" after the moment "When your Gadget monster is Normal Summoned". The
// Mod Maker saved it, then the game dropped the relic with `"extra_normal_summon" does not work at that moment`.
// Now the game names the block and says what to do, and the Maker's Check page and block editor refuse it first.
//   runtime/ai/node.exe tools/tests/test_mod_relic_moment_dec15c.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const gadget=[{when:{k:'normal_summon',side:'you',monster:'set:Gadget'},do:[{k:'extra_normal_summon',monster:'set:Ancient Gear'}]}];
const fixed=[{do:[{k:'extra_normal_summon',monster:'set:Ancient Gear'}]}];
const pierce=[{when:{k:'attack_declared',side:'you'},if:[{k:'it_is',monster:'set:Ancient Gear'}],do:[{k:'it_pierce'}]}];

// 1. The game (mod_relic_blocks.check): a plain-words refusal, and the modder's fix is accepted.
const PY=`
import json, sys, mod_relic_blocks as m
out = {}
for name, blocks in json.loads(sys.argv[1]).items():
    try:
        m.check(blocks); out[name] = 'ok'
    except ValueError as e:
        out[name] = str(e)
print(json.dumps(out))`;
const res=JSON.parse(execFileSync(path.join(ROOT,'python/python.exe'),['-B','-c',PY,JSON.stringify({gadget,fixed,pierce})],{cwd:ROOT,encoding:'utf8'}).trim().split('\n').pop());
assert.doesNotMatch(res.gadget,/"extra_normal_summon"/,'no raw block key in the message');
assert.match(res.gadget,/Normal Summon 1 "Ancient Gear" monster in addition/,res.gadget);
assert.match(res.gadget,/take the "when" block away/,res.gadget);
assert.equal(res.fixed,'ok','with no "when" block the relic is accepted');
assert.equal(res.pierce,'ok','the mod\'s other relic was always fine');

// 2. The Mod Maker's Check page lists it as an error, and not the fixed version.
const store=await import('../../mod-maker/store.js');
const game=JSON.parse(fs.readFileSync(path.join(ROOT,'mod-maker/data/game-data.json'),'utf8'));
assert.deepEqual(store.alwaysOnAfterMoment(gadget,game.relicBlocks.continuousOnly).map(b=>b.k),['extra_normal_summon']);
assert.deepEqual(store.alwaysOnAfterMoment(fixed,game.relicBlocks.continuousOnly),[]);
assert.deepEqual(store.alwaysOnAfterMoment(pierce,game.relicBlocks.continuousOnly),[],'"it" blocks are not always-on blocks');
const relics=blocks=>({'mod.json':{format:1,id:'gear-test',name:'Gear Test',version:'1.0.0'},'relics.json':{add:[{key:'ancientgadget',name:'Gadget',price:105,description:'x',blocks}]}});
const problems=blocks=>{store.project.files=relics(blocks);store.project.text={};store.project.assets={};return store.check(game).filter(c=>c.level==='error'&&/ancientgadget/.test(c.text)).map(c=>c.text)};
const bad=problems(gadget);
assert.ok(bad.some(t=>/is always active, so it cannot follow a "when" block/.test(t)),bad.join(' | '));
assert.ok(!problems(fixed).some(t=>/cannot follow a "when" block/.test(t)));

// 3. The block editor's Save uses the same check.
assert.match(fs.readFileSync(path.join(ROOT,'mod-maker/blocks-editor.js'),'utf8'),/alwaysOnAfterMoment\(v,game\.relicBlocks\.continuousOnly\)/);
console.log('test_mod_relic_moment_dec15c: ok');
