// Nobody stands inside anybody. The same auditor as tools/audit/bodies.mjs, on a few busy lands.
import test from 'node:test';import assert from 'node:assert/strict';import {onto} from '../tools/sim.mjs';import {bodies} from '../tools/audit/bodies.mjs';const o=onto();
for(const p of ['StillRiver','HomeValley','Frostspine'])test('bodies keep apart in '+p,()=>{const r=bodies(o,p,25);assert.ok(r.share<.06,`${(r.share*100).toFixed(1)}% ${JSON.stringify(r.bad.slice(0,3))}`)});
test('also when the player only stands there',()=>{const r=bodies(o,'FoxValley',25,{still:true});assert.ok(r.share<.03,JSON.stringify(r.bad.slice(0,3)))});
