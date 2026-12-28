// Checks the grand harbors: that the four shores need one another, that there is exactly one way to light all four lamps,
// and that everything a harbor names is really there. Run it after changing a harbor: node --test tests/harbors.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { page } from './difficulty.mjs';

Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
const { HARBORS, surveyHarbor, shineAll, answers, outward, stepsTo, PLACES, SKIES, WEATHERS, STYLES, MODELS } = new Function('matchMedia',
  `'use strict'; ${page.slice(page.indexOf('/* ---------- Rules'), page.indexOf('/* ---------- The harbour'))}; return { HARBORS, surveyHarbor, shineAll, answers, outward, stepsTo, PLACES, SKIES, WEATHERS, STYLES, MODELS };`)(() => ({ matches: false }));
const music = page.slice(page.indexOf('/* ---------- Music'), page.indexOf('/* ---------- The mixing desk'));
const printable = /^[\x20-\x7e–’…]*$/; // the embedded lettering has these characters and no others

test('a square of a shore has one place in the harbor', () => {
  const all = new Set(); for (let side = 0; side < 4; side++) for (let u = -4; u <= 4; u++) for (let v = 5; v <= 9; v++) all.add(outward(side, u, v).join());
  assert.equal(all.size, 180);
});

test('what a mirror can do shows in its shape', () => { // one that turns, one that slides, one on the stage and one in stone never look the same
  const kinds = [...page.match(/^const KINDS = \{.*$/m)[0].matchAll(/(\w+): \{ model: '(\w+)'(, turns: true)? \}/g)], names = [...kinds.map(k => k[2]), 'harborStoneMirror'];
  assert.deepEqual(kinds.map(k => k[1]), ['mirror', 'splitter', 'car', 'stage']); assert.deepEqual(kinds.filter(k => k[3]).map(k => k[1]), ['mirror', 'splitter'], 'only these have the round base with bent arrows');
  assert.equal(new Set(names).size, 5); assert.equal(new Set(names.map(name => JSON.stringify(MODELS[name]()))).size, 5);
  for (const harbor of HARBORS) { const { raft, models } = PLACES[harbor.world[0]]; for (const name of [...names, 'harborTurn']) assert.ok([raft, ...models].includes(name), `${name} is not loaded with ${harbor.id}`); }
});

for (const harbor of HARBORS) {
  const board = surveyHarbor(harbor), { movers, start } = board, win = harbor.answer;

  test(`${harbor.id}: the plan is complete`, () => {
    assert.equal(harbor.sides.length, 4); assert.equal(win.length, movers.length); assert.equal(board.lamps.length, 4); assert.equal(board.sockets.length > 0, board.gates.length > 0, 'a gate needs something that opens it');
    for (const m of movers) { assert.ok(start[m.id] >= 0 && start[m.id] < m.ways); assert.ok(win[m.id] >= 0 && win[m.id] < m.ways); }
    for (const s of harbor.sides) { for (const words of [s.name, s.lamp, s.hint]) assert.match(words, printable); assert.ok(s.hint.length <= 105, `${s.name}: the words have to fit on a phone`); }
    for (const p of board.cells.values()) if (p.u !== undefined && p.type !== 'relay' && p.type !== 'lamp') assert.ok(Math.abs(p.u) <= 4 && p.v >= 5 && p.v <= 9 || p.type === 'gate', `${p.type} is outside its shore`);
  });

  test(`${harbor.id}: it starts dark and unsolved, and far from the answer`, () => {
    const first = shineAll(board, start); assert.deepEqual(first.lit, [false, false, false, false]); assert.equal(first.power, false);
    assert.ok(movers.reduce((n, m) => n + stepsTo(m, start[m.id], win[m.id]), 0) >= 20);
  });

  test(`${harbor.id}: the answer lights all four lamps, each with light from another shore`, () => {
    const r = shineAll(board, win); assert.deepEqual(r.lit, [true, true, true, true]); assert.ok(!board.gates.length || r.open, 'the gate is part of the answer');
    for (const run of r.runs.filter(run => run.end === 'lamp')) assert.notEqual(run.from, board.cells.get(`${run.x1},${run.z1}`).side, 'a shore lights its own lamp, so it could be solved alone');
    assert.equal(r.hit.size, movers.length, 'every piece should be part of the answer');
  });

  test(`${harbor.id}: no lamp is lit without the shores that feed it`, () => {
    for (let side = 0; side < 4; side++) { const alone = win.map((n, id) => (movers[id].side === side ? n : start[id])); assert.ok(shineAll(board, alone).lit.filter(Boolean).length < 2, `${harbor.sides[side].name} should not be enough by itself`); }
  });

  test(`${harbor.id}: there is exactly one way to do it`, () => { // tries every path the light could take, which takes a little while
    const { wins, tried } = answers(board); assert.equal(wins.length, 1); assert.ok(tried > 10000); assert.deepEqual(wins[0], win);
  });

  test(`${harbor.id}: its world is there`, () => {
    const [place, sky, weather, style, tune] = harbor.world; assert.ok(PLACES[place]); assert.ok(SKIES[sky]); assert.ok(WEATHERS[weather]); assert.ok(STYLES[style]); assert.match(music, new RegExp(`^  ${tune}: \\{`, 'm')); assert.match(PLACES[place].name + PLACES[place].story, printable);
    for (const name of [...PLACES[place].models, ...harbor.scenery.map(s => s[0]), PLACES[place].birds]) { assert.equal(typeof MODELS[name], 'function', `no model called ${name}`); }
    for (const [name] of harbor.scenery) assert.ok(PLACES[place].models.includes(name), `${name} is not loaded with the place`);
  });
}
