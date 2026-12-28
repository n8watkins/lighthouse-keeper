// Checks the grand harbors: that the four shores need one another, that there is exactly one way to light all four lamps,
// and that everything a harbor names is really there. Run it after changing a harbor: node --test tests/harbors.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { page } from './difficulty.mjs';

Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
const { HARBORS, surveyHarbor, shineAll, answers, outward, stepsTo, seenFrom, PLACES, SKIES, WEATHERS, STYLES, MODELS } = new Function('matchMedia',
  `'use strict'; ${page.slice(page.indexOf('/* ---------- Rules'), page.indexOf('/* ---------- The harbour'))}; return { HARBORS, surveyHarbor, shineAll, answers, outward, stepsTo, seenFrom, PLACES, SKIES, WEATHERS, STYLES, MODELS };`)(() => ({ matches: false }));
const music = page.slice(page.indexOf('/* ---------- Music'), page.indexOf('/* ---------- The mixing desk'));
const printable = /^[\x20-\x7e–’…]*$/; // the embedded lettering has these characters and no others

test('a square of a shore has one place in the harbor', () => {
  const all = new Set(); for (let side = 0; side < 4; side++) for (let u = -4; u <= 4; u++) for (let v = 5; v <= 9; v++) all.add(outward(side, u, v).join());
  assert.equal(all.size, 180);
});

const shape = name => JSON.stringify(MODELS[name]()), loaded = harbor => { const { raft, models } = PLACES[harbor.world[0]]; return [raft, ...models]; };

test('what a mirror can do shows in its shape', () => { // one that turns, one that slides, one on the stage, one that flies and one in stone never look the same
  const kinds = [...page.match(/^const KINDS = \{.*$/m)[0].matchAll(/(\w+): \{ model: '(\w+)'(, turns: true)? \}/g)], names = [...kinds.map(k => k[2]), 'harborStoneMirror'];
  assert.deepEqual(kinds.map(k => k[1]), ['mirror', 'splitter', 'car', 'stage', 'loop']); assert.deepEqual(kinds.filter(k => k[3]).map(k => k[1]), ['mirror', 'splitter'], 'only these have the round base with bent arrows');
  assert.equal(new Set(names).size, 6); assert.equal(new Set(names.map(shape)).size, 6);
  const uses = { mirror: s => s.mirrors, splitter: s => s.splitters, car: s => s.cars, stage: s => s.table, loop: s => s.loops };
  for (const harbor of HARBORS) for (const [, kind, name] of kinds) if (harbor.sides.some(s => uses[kind](s))) for (const need of [name, 'harborTurn']) assert.ok(loaded(harbor).includes(need), `${need} is not loaded with ${harbor.id}`);
});

test('a light gate, a prism, a logic gate and a pad have shapes of their own', () => {
  const names = ['harborRing', 'harborPrism', 'harborChip', 'harborPad', 'harborTurn']; assert.equal(new Set(names.map(shape)).size, names.length);
  for (const harbor of HARBORS) for (const [part, name] of [['rings', 'harborRing'], ['prisms', 'harborPrism'], ['chip', 'harborChip'], ['loops', 'harborPad']]) if (harbor.sides.some(s => s[part])) assert.ok(loaded(harbor).includes(name), `${name} is not loaded with ${harbor.id}`);
});

/* The new pieces by themselves, each in a harbor made up for it */
const made = (sides, rest = {}) => surveyHarbor({ id: 'made', middle: [1, 1], open: true, sides: sides.map(s => ({ wants: 0, mirrors: [], ...s })), ...rest });

test('drones of one loop fly together, one pad at a time and round again', () => {
  const board = made([{ loops: [{ pads: [[-2, 6], [0, 6], [2, 8]], drones: [[0, 0], [1, 1]], start: 0 }], light: [-4, 6, 1] }, {}, {}, {}]), [m] = board.movers; assert.equal(m.kind, 'loop'); assert.equal(m.ways, 3); assert.equal(stepsTo(m, 2, 0), 1, 'after the last pad comes the first'); assert.equal(stepsTo(m, 0, 2), 2, 'and never back the way they came');
  const met = n => shineAll(board, [n]).runs[0]; const at = ([u, v]) => outward(0, u, v).join();
  assert.equal(`${met(0).x1},${met(0).z1}`, at([-2, 6]), 'the first drone is on the first pad'); assert.equal(`${met(1).x1},${met(1).z1}`, at([0, 6]), 'one pad on, the first pad is empty'); assert.equal(`${met(2).x1},${met(2).z1}`, at([-2, 6]), 'and one more, and the second drone has come round to it');
  const tilt = n => shineAll(board, [n]).runs[1].dir; assert.equal(tilt(0), tilt(1), 'a mirror keeps its lean wherever it flies'); assert.notEqual(tilt(0), tilt(2), 'the other drone leans the other way');
});

test('light that goes into a light gate comes out of its twin, going the same way as seen from the shore', () => {
  for (const other of [1, 2, 3]) for (const dir of [1, 3]) { const sides = [{ light: [dir === 1 ? -4 : 4, 7, dir], rings: [[0, 7, 0]] }, {}, {}, {}]; sides[other] = { rings: [[1, 8, 0]] };
    const board = made(sides), [into, out] = shineAll(board, []).runs; assert.equal(`${into.x1},${into.z1}`, outward(0, 0, 7).join()); assert.equal(`${out.x0},${out.z0}`, outward(other, 1, 8).join()); assert.equal(seenFrom(0, into.dir), dir); assert.equal(seenFrom(other, out.dir), dir); assert.equal(out.tint, into.tint); }
});

test('a prism splits white light in red and blue, and lets a color through', () => {
  for (const [light, red, blue] of [[[0, 9, 0], 3, 1], [[0, 5, 2], 3, 1], [[-4, 7, 1], 0, 2], [[4, 7, 3], 0, 2]]) for (let side = 0; side < 4; side++) { const sides = [{}, {}, {}, {}]; sides[side] = { light, prisms: [[0, 7]] };
    const [, ...out] = shineAll(made(sides), []).runs, seen = Object.fromEntries(out.map(run => [run.tint, seenFrom(side, run.dir)])); assert.deepEqual(seen, { 1: red, 2: blue }); }
  const [, first, second] = shineAll(made([{ light: [-4, 7, 1], prisms: [[0, 7], [0, 5]] }, {}, {}, {}]), []).runs; assert.ok(first && second); const red = shineAll(made([{ light: [-4, 7, 1], prisms: [[0, 7], [0, 5]] }, {}, {}, {}]), []).runs.filter(run => run.tint === 1); assert.equal(red.length, 2); assert.equal(red[0].dir, red[1].dir, 'red light goes straight on');
});

test('a logic gate shines when red and blue light reach it at once, and not before', () => {
  // the prism sends red up and blue down; mirrors bring both to the gate on the right
  const sides = [{ light: [-4, 7, 1], prisms: [[-2, 7]], mirrors: [[-2, 6, 1], [-2, 8, 0], [2, 6, 0], [2, 8, 1]], chip: [2, 7, [1]] }, {}, {}, {}], board = made(sides), all = 16; let on = 0;
  for (let k = 0; k < all; k++) { const state = [0, 1, 2, 3].map(n => k >> n & 1), r = shineAll(board, state), [[red, blue]] = r.chips, shines = r.runs.some(run => run.from >= board.lights.length); assert.equal(shines, Boolean(red && blue)); on += shines; if (shines) assert.ok(r.runs.filter(run => run.from >= board.lights.length).every(run => run.tint === 0), 'it gives white light'); }
  assert.equal(on, 1);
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
    assert.equal(r.hit.size, movers.length, 'every piece should be part of the answer'); assert.equal(r.flown?.size || 0, movers.reduce((n, m) => n + (m.drones?.length || 0), 0), 'and every drone');
  });

  test(`${harbor.id}: no lamp is lit without the shores that feed it`, () => {
    for (let side = 0; side < 4; side++) { const alone = win.map((n, id) => (movers[id].side === side ? n : start[id])); assert.ok(shineAll(board, alone).lit.filter(Boolean).length < 2, `${harbor.sides[side].name} should not be enough by itself`); }
  });

  test(`${harbor.id}: there is exactly one way to do it`, () => { // tries every path the light could take, which takes a little while
    const { wins, tried } = answers(board); assert.equal(wins.length, 1); assert.ok(tried > (harbor.id === 'newyork' ? 10000 : 6000)); assert.deepEqual(wins[0], win);
  });

  test(`${harbor.id}: its world is there`, () => {
    const [place, sky, weather, style, tune] = harbor.world; assert.ok(PLACES[place]); assert.ok(SKIES[sky]); assert.ok(WEATHERS[weather]); assert.ok(STYLES[style]); assert.match(music, new RegExp(`^  ${tune}: \\{`, 'm')); assert.match(PLACES[place].name + PLACES[place].story, printable);
    for (const name of [...PLACES[place].models, ...harbor.scenery.map(s => s[0]), PLACES[place].birds]) { assert.equal(typeof MODELS[name], 'function', `no model called ${name}`); }
    for (const [name] of harbor.scenery) assert.ok(PLACES[place].models.includes(name), `${name} is not loaded with the place`);
  });
}
