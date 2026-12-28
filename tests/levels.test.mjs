// Solves every level in index.html with the game's own rules, tries the level maker, and checks that every level has a world of its own.
// Run it after adding or changing a level: node tests/levels.test.mjs
// Needs Node 20 or newer. There is nothing to install.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(process.env.PAGE_FILE || new URL('../index.html', import.meta.url), 'utf8');
const start = page.indexOf('/* ---------- Rules'), end = page.indexOf('/* ---------- The harbour');
assert.ok(start > 0 && end > start, 'index.html should have its Rules, Levels and level maker sections, and The harbour after the worlds');
// Everything up to the first screen is plain data and functions, so it runs without a browser. This stands in for the two things it asks one: does the player want less motion, and how large is the window?
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
const { LEVELS, CHAPTERS, FIRST_24, NIGHTS, TONIGHT, PIECES, CELLS, parse, solve, makeLevel, PLACES, SKIES, WEATHERS, STORMS, STYLES, MODELS, KIND, WORLDS, CHAPTER_WORLDS, PORTS, worldOf, world } = new Function('matchMedia',
  `'use strict'; ${page.slice(start, end)}; return { LEVELS, CHAPTERS, FIRST_24, NIGHTS, TONIGHT, PIECES, CELLS, parse, solve, makeLevel, PLACES, SKIES, WEATHERS, STORMS, STYLES, MODELS, KIND, WORLDS, CHAPTER_WORLDS, PORTS, worldOf, world };`)(() => ({ matches: false, addEventListener() {} }));
const music = page.slice(page.indexOf('/* ---------- Music'), page.indexOf('/* ---------- The mixing desk')), PIECES_OF_MUSIC = [...music.slice(music.indexOf('PIECES_OF_MUSIC')).matchAll(/^ {2}([a-z]\w*): \{/gm)].map(m => m[1]);

const unique = list => new Set(list).size === list.length;
const printable = /^[\x20-\x7e–—’…]*$/; // the embedded lettering has these characters and no others

test('chapters', () => {
  assert.ok(unique(CHAPTERS.map(c => c.id)), 'two chapters share an id');
  assert.ok(unique(LEVELS.map(l => l.id)), 'two levels share an id, so they would share their stars too');
  assert.ok(unique(LEVELS.map(l => l.name)), 'two levels share a name');
  assert.ok(unique(LEVELS.map(l => l.map.replace(/[\s|]/g, ''))), 'two levels are the same');
  for (const c of CHAPTERS) {
    assert.ok(c.levels.length, `${c.name} has no levels`);
    assert.match(c.name + c.log, printable, `${c.name} uses a character the lettering doesn't have`);
  }
  for (const id of FIRST_24) assert.ok(LEVELS.some(l => l.id === id), `${id} is gone, so progress saved in the first version would be lost`);
});

test('levels', async t => {
  for (const level of LEVELS) await t.test(`${CHAPTERS[level.chapter].name}, ${level.n + 1}: ${level.name}`, () => {
    const tokens = level.map.trim().split(/[\s|]+/), has = pieces => tokens.some(token => pieces.includes(token[0]));
    assert.equal(tokens.length, CELLS, 'the map should be nine rows of seven');
    for (const token of tokens) assert.ok(token === '.' || PIECES[token[0]] && /^.\d?$/.test(token), `"${token}" is not a piece`);
    assert.match(level.name + level.hint, printable, "the name or hint uses a character the lettering doesn't have");

    const board = parse(level);
    assert.ok(board.lights.length, 'there is no lighthouse');
    assert.ok(board.boats.length, 'there are no boats');
    assert.equal(has('W'), has('w'), 'a whale needs both of its spots, W and w');
    assert.ok(!has('R') || has('rP'), 'a red boat needs red glass or a clear stone');
    assert.ok(!has('U') || has('uP'), 'a blue boat needs blue glass or a clear stone');
    assert.ok(!has('V') || has('P') || has('r') && has('u'), 'a violet boat needs red and blue light');
    for (const token of tokens.filter(token => token[1])) assert.ok(tokens.filter(other => other[1] === token[1] && (other[0] === 'O') === (token[0] === 'O')).length > 1, `nothing else has the number ${token[1]}`);
    for (const pool of new Set(tokens.filter(token => token[0] === 'O'))) assert.equal(tokens.filter(token => token === pool).length, 2, `${pool} should be there twice`);
    if (level.reach != null) assert.ok(Number.isInteger(level.reach) && level.reach >= 2 && level.reach <= 8, 'the light should reach from 2 to 8 squares in fog');

    const { wins, startsSolved, taps } = solve(level);
    assert.ok(wins.length, 'it cannot be solved');
    assert.ok(!startsSolved, 'it is already solved at the start');
    assert.equal(level.taps, taps, `the fewest turns should be ${taps}`);
  });
});

test('ports of the world', async t => {
  assert.ok(PORTS.length, 'there are ports'); assert.ok(unique(PORTS.map(p => p.land)), 'two ports share an address (?port=)'); assert.ok(unique([...PORTS, ...LEVELS].map(l => l.id)), 'a port shares its id with a level');
  for (const [k, what] of [[0, 'place'], [3, 'way of drawing'], [4, 'tune']]) assert.ok(unique(PORTS.map(p => p.world[k])), 'two ports share a ' + what); const when = PORTS.map(p => PLACES[p.world[0]].name.split(', ')[1]); assert.ok(when.every(Boolean), 'every port says when it is'); assert.ok(unique(when), 'two ports share a time');
  for (const port of PORTS) await t.test(port.name, () => {
    const [place, sky, weather, style, tune] = port.world, home = PLACES[place]; assert.ok(home && SKIES[sky] && WEATHERS[weather] && STYLES[style], 'its place, sky, weather and style exist'); assert.ok(PIECES_OF_MUSIC.includes(tune), `there is a piece of music called ${tune}`);
    assert.match(port.name + port.hint + port.art + home.name + home.story, printable); for (const part of ['lamp', 'hood', 'glassIn', 'buoy']) assert.ok(MODELS[home[part]], `it has its own ${part}`); assert.equal(home.crew.length, 2, 'a sailor waiting and a sailor cheering');
    assert.ok(!Object.entries({ ...WORLDS, ...CHAPTER_WORLDS }).some(([, w]) => w[0] === place || w[3] === style), 'nothing in the story looks like it'); const r = solve(port); assert.ok(!r.startsSolved && r.wins.length, 'it can be solved'); assert.equal(r.taps, port.taps, 'fewest turns');
    for (const name of new Set([...Object.keys(MODELS)].filter(n => [home.lamp, home.hood, home.glassIn, home.buoy, home.raft, ...home.crew, ...home.rocks, ...home.boats, ...home.things.map(x => x[0]), ...home.far.map(x => x[0])].includes(n)))) { const m = MODELS[name](); assert.ok(m.i.length && [...m.p, ...m.n].every(Number.isFinite), `${name} is built without gaps`); }
  });
});

test('worlds', async t => {
  assert.ok(PIECES_OF_MUSIC.length > 7, 'the music should be found');
  const known = (world, whose) => {
    assert.equal(world.length, 5, `${whose}: a world is [place, sky, weather, style, music]`); const [place, sky, weather, style, tune] = world, piece = Array.isArray(tune) ? tune[0] : tune;
    assert.ok(PLACES[place], `${whose}: there is no place called ${place}`); assert.ok(SKIES[sky], `${whose}: there is no sky called ${sky}`); assert.ok(WEATHERS[weather], `${whose}: there is no weather called ${weather}`);
    assert.ok(STYLES[style], `${whose}: there is no style called ${style}`); assert.ok(PIECES_OF_MUSIC.includes(piece), `${whose}: there is no piece of music called ${piece}`);
  };
  await t.test('every chapter and every level has one', () => { for (const c of CHAPTERS) known(CHAPTER_WORLDS[c.id] || [], c.name); for (const l of LEVELS) known(WORLDS[l.id] || [], l.name); for (const id in WORLDS) assert.ok(LEVELS.some(l => l.id === id), `there is a world for ${id}, but no such level`); });
  await t.test('no two are the same, and next-door levels are clearly different', () => {
    assert.ok(unique(LEVELS.map(l => WORLDS[l.id].slice(0, 4).join())), 'two levels have the same place, sky, weather and style');
    for (const [k, l] of LEVELS.entries()) if (k) { const a = WORLDS[LEVELS[k - 1].id], b = WORLDS[l.id]; assert.notEqual(a[0], b[0], `${LEVELS[k - 1].name} and ${l.name} are in the same place`); assert.notEqual(a[1], b[1], `${LEVELS[k - 1].name} and ${l.name} have the same sky`); assert.notEqual(String([a[4]].flat()[0]), String([b[4]].flat()[0]), `${LEVELS[k - 1].name} and ${l.name} have the same music`); }
  });
  await t.test('everything a place or a weather needs is there', () => {
    const model = (name, whose) => assert.ok(MODELS[String(name).split(':')[0]], `${whose}: there is no model called ${name}`);
    for (const [w, h] of [[1280, 720], [390, 844]]) for (const scene of ['board', 'title']) { Object.assign(globalThis, { innerWidth: w, innerHeight: h }); world.scene = scene; // some places arrange their skyline by the shape of the window
      for (const [id, p] of Object.entries(PLACES)) { assert.match(p.name, printable, id); for (const [name] of [...(p.things || []), ...(p.far || [])]) model(name, id); for (const name of [p.models, p.rocks, p.boats, p.raft, p.birds, p.lamp, p.hood, p.glassIn, p.buoy, p.crew].flat().filter(Boolean)) model(name, id); } }
    for (const [id, w] of Object.entries(WEATHERS)) { assert.match(w.name, printable, id); assert.ok(STORMS[w.storm || 'rain'], `${id}: there is no storm called ${w.storm}`); for (const name of w.models || []) model(name, id); }
    for (const o of [...Object.values(SKIES), ...Object.values(STORMS), ...Object.values(STYLES)]) assert.match(o.name, printable);
  });
});

for (const [name, recipes, keep, tries] of [['the long watch', NIGHTS, 3, 3000], ['tonight’s storm', TONIGHT, 6, 4000]]) test(name, async t => {
  for (const [k, recipe] of recipes.entries()) await t.test(`recipe ${k + 1}`, () => {
    for (let seed = 1; seed <= 4; seed++) {
      const level = makeLevel(recipe, seed * 7919, keep, tries);
      assert.ok(level, `no level came out for seed ${seed}`);
      const { wins, startsSolved, taps } = solve(level);
      assert.ok(wins.length && !startsSolved, `seed ${seed} made a level that can't be played`);
      assert.equal(level.taps, taps);
      assert.ok(taps >= recipe.taps[0] && taps <= recipe.taps[1], `seed ${seed} needs ${taps} turns`);
      if (seed === 1) assert.equal(makeLevel(recipe, 7919, keep, tries).map, level.map, 'the same seed should always make the same level');
    }
  });
});
