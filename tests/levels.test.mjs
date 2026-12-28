// Solves every level in index.html with the game's own rules, checks that none gives in to a lazy way of playing,
// tries the level maker, and checks that every level has a world of its own.
// Run it after adding or changing a level: node --test tests/levels.test.mjs
// Needs Node 20 or newer. There is nothing to install.
import test from 'node:test';
import assert from 'node:assert/strict';
import { page as shown, whole as page, rules, measure } from './difficulty.mjs';

const start = page.indexOf('/* ---------- Rules'), end = page.indexOf('/* ---------- The harbour');
assert.ok(start > 0 && end > start, 'index.html should have its Rules, Levels and level maker sections, and The harbour after the worlds');
// Everything up to the first screen is plain data and functions, so it runs without a browser. This stands in for the two things it asks one: does the player want less motion, and how large is the window?
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
const { LEVELS, CHAPTERS, FIRST_24, NIGHTS, TONIGHT, PIECES, CELLS, parse, solve, makeLevel, PLACES, SKIES, WEATHERS, STORMS, STYLES, MODELS, KIND, WORLDS, CHAPTER_WORLDS, PORTS, worldOf, world } = new Function('matchMedia',
  `'use strict'; ${page.slice(start, end)}; return { LEVELS, CHAPTERS, FIRST_24, NIGHTS, TONIGHT, PIECES, CELLS, parse, solve, makeLevel, PLACES, SKIES, WEATHERS, STORMS, STYLES, MODELS, KIND, WORLDS, CHAPTER_WORLDS, PORTS, worldOf, world };`)(() => ({ matches: false, addEventListener() {} }));
const music = page.slice(page.indexOf('/* ---------- Music'), page.indexOf('/* ---------- The mixing desk')), PIECES_OF_MUSIC = [...music.slice(music.indexOf('PIECES_OF_MUSIC')).matchAll(/^ {2}([a-z]\w*): \{/gm)].map(m => m[1]);
const { SECOND_70, COLS, ROWS, trace } = rules;

const unique = list => new Set(list).size === list.length;
const printable = /^[\x20-\x7e–—’…]*$/; // the embedded lettering has these characters and no others
const results = new Map(LEVELS.map(level => [level, measure(level)])), measured = level => results.get(level);
const TEACH = 3; // the first levels of the game, where tapping everything may still win
const STORY = SECOND_70.length; // the chapters that climb to the great storm. Each of the later ones starts over with a piece of its own
const average = list => list.reduce((a, b) => a + b, 0) / list.length;
const rowsOf = level => level.map.trim().split(/\s*[|\n]\s*/).map(row => row.split(/\s+/));
const turnsIn = level => parse(level).slots.reduce((sum, [, mask]) => sum + mask, 0); // the most turns that make sense: one for a mirror or a rope, three for a lamp

function checkPieces(level, lamps = 2) { // everything a map needs before anybody can play it
  const rows = rowsOf(level), tokens = rows.flat(), count = pieces => tokens.filter(token => pieces.includes(token[0])).length;
  assert.ok(rows.every(row => row.length === rows[0].length), 'the rows should be equally long');
  assert.ok(rows[0].length >= 5 && rows[0].length <= COLS && rows.length >= 5 && rows.length <= ROWS, `a chart is 5 to ${COLS} squares wide and 5 to ${ROWS} tall`);
  for (const token of tokens) assert.ok(token === '.' || PIECES[token[0]] && (token[0] === 'O' ? /^O\d$/ : /^(.|[/\\sS]\d)$/).test(token), `"${token}" is not a piece`);

  const board = parse(level);
  assert.ok(board.lights.length >= 1 && board.lights.length <= lamps, `a level has one lighthouse, or up to ${lamps}`);
  assert.ok(board.boats.length, 'there are no boats');
  assert.ok(count('W') === count('w') && count('W') <= 1, 'a whale needs both of its spots, W and w');
  assert.ok(!count('RV') || count('rP'), 'a boat with a red flag needs red glass or a clear stone');
  assert.ok(!count('UV') || count('uP'), 'a boat with a blue flag needs blue glass or a clear stone');
  assert.equal(count('b'), count('g') ? 1 : 0, 'shutters need one bell, and a bell needs a shutter');
  for (const token of tokens.filter(token => token[1] && token[0] !== 'O')) assert.ok(tokens.filter(other => other[1] === token[1] && other[0] !== 'O').length > 1, `nothing else is on rope ${token[1]}`);
  for (const pool of new Set(tokens.filter(token => token[0] === 'O'))) assert.equal(tokens.filter(token => token === pool).length, 2, `${pool} should be there twice`);
  if (level.reach) assert.ok(Number.isInteger(level.reach) && level.reach >= 2 && level.reach <= 8, 'the light should reach from 2 to 8 squares in fog');
  for (const i of board.lights) if (!board.cells[i].turns) assert.ok(trace(board, board.leans).runs.some(run => run.y0 * board.cols + run.x0 === i), 'a lighthouse shines off the chart');
}

function checkPlay(m, n) { // n mirrors, ropes or lamps to decide on
  assert.ok(m.wins, 'it cannot be solved');
  assert.ok(!m.startsSolved, 'it is already solved at the start');
  assert.ok(m.all >= 1 && m.each >= 1, 'tapping every mirror once wins');
  assert.ok(n < 5 || m.trap > 0, 'always taking the turn that lights the most boats wins');
}

test('chapters', () => {
  assert.equal(CHAPTERS.length, 15);
  assert.ok(unique(CHAPTERS.map(c => c.id)), 'two chapters share an id');
  assert.ok(unique(LEVELS.map(l => l.id)), 'two levels share an id, so they would share their stars too');
  assert.ok(unique(LEVELS.map(l => l.name)), 'two levels share a name');
  assert.ok(unique(LEVELS.map(l => l.hint)), 'two levels share a hint');
  assert.ok(unique(LEVELS.map(l => l.map.replace(/[\s|]/g, ''))), 'two levels are the same');
  for (const c of CHAPTERS) {
    assert.equal(c.levels.length, 10, `${c.name} should have ten levels`);
    assert.match(c.name + c.log, printable, `${c.name} uses a character the lettering doesn't have`);
  }
});

test('what the game shows', () => { // the chapters it offers, and nothing that needs a piece from one that waits
  const { CHAPTERS, LEVELS, NIGHTS, TONIGHT } = new Function(`'use strict'; ${shown.slice(shown.indexOf('/* ---------- Rules'), shown.indexOf('/* ---------- Small tools'))}; return { CHAPTERS, LEVELS, NIGHTS, TONIGHT };`)();
  assert.equal(CHAPTERS.length, 7); assert.equal(LEVELS.length, 70);
  const taught = new Set(LEVELS.flatMap(level => rowsOf(level).flat().map(token => token[0])));
  assert.ok(NIGHTS.length > 8, 'the long watch goes on with the recipes after the first eight'); assert.equal(TONIGHT.length, 7);
  for (const recipe of [...NIGHTS, ...TONIGHT]) for (let seed = 1; seed <= 3; seed++) for (const token of rowsOf(makeLevel(recipe, seed * 7919, 3, 3000)).flat()) assert.ok(taught.has(token[0]), `a storm at ${recipe.at} uses "${token}", which no chapter has taught`);
});

test('saves from earlier versions', () => {
  assert.equal(SECOND_70.length, 7); assert.ok(SECOND_70.every(ids => ids.length === 10));
  for (const id of FIRST_24) assert.ok(SECOND_70.flat().includes(id), `${id} is in no chapter, so a save from the first version would lose its place`);
  for (const [c, ids] of SECOND_70.entries()) for (const id of ids) { const now = LEVELS.find(l => l.id === id); assert.ok(!now || now.chapter === c, `${id} moved to another chapter`); }
  // These nine teach the same thing on a new chart, so their stars still count. Any other new puzzle needs an id nobody has stars for.
  const kept = 'first-light pass-it-on the-long-way-round set-in-stone split-the-light tied-together red-sky-at-night a-visitor two-keepers'.split(' ');
  assert.deepEqual(LEVELS.filter(l => SECOND_70.flat().includes(l.id)).map(l => l.id), kept);
});

test('levels', async t => {
  for (const level of LEVELS) await t.test(`${CHAPTERS[level.chapter].name}, ${level.n + 1}: ${level.name}`, () => {
    const m = measured(level), nth = LEVELS.indexOf(level), turns = turnsIn(level);
    checkPieces(level, level.chapter < STORY ? 2 : 3);
    assert.match(level.name + level.hint, printable, "the name or hint uses a character the lettering doesn't have");
    assert.equal(level.taps, m.taps, `the fewest turns should be ${m.taps}`);
    if (nth < TEACH) return assert.ok(m.wins && !m.startsSolved);
    checkPlay(m, m.groups);
    assert.ok(m.taps >= turns * .2 && m.taps <= turns * .75, `${m.taps} turns of ${turns}: too few or too many`);
    assert.ok(m.answers <= 2, `there are ${m.answers} different answers`);
    assert.ok(level.seconds >= 40 + m.tries * 1.8, `${level.seconds} seconds is short for ${m.tries} decisions`); // nobody should need to hurry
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

test('no lazy way through', () => {
  for (const rest of [LEVELS.filter((l, nth) => nth >= TEACH && l.chapter < STORY), LEVELS.filter(l => l.chapter >= STORY)]) {
    const far = rest.filter(l => Math.min(measured(l).all, measured(l).each) >= 2);
    assert.ok(far.length >= rest.length - 6, `tapping every mirror once comes within one turn of an answer on ${rest.length - far.length} levels`);
    const share = average(rest.map(l => measured(l).taps / turnsIn(l)));
    assert.ok(share > .35 && share < .6, `on average ${(share * 100).toFixed()}% of the mirrors need a turn`);
  }
});

test('difficulty climbs', () => {
  const all = CHAPTERS.map((_, c) => LEVELS.filter(l => l.chapter === c).map(l => measured(l).hard)), by = all.slice(0, STORY), means = by.map(average);
  for (let c = 1; c < by.length; c++) assert.ok(means[c] > means[c - 1], `${CHAPTERS[c].name} (${means[c].toFixed(1)}) is no harder than ${CHAPTERS[c - 1].name} (${means[c - 1].toFixed(1)})`);
  for (const [c, hard] of by.entries()) {
    for (let n = 1; n < 10; n++) if (LEVELS[c * 10 + n].teaches !== true) assert.ok(hard[n] > Math.max(...hard.slice(0, n)) - 1.2 || hard[n] < 6.5, `${LEVELS[c * 10 + n].name} is a step back`); // an easy level is there to teach a piece
    assert.equal(Math.max(...hard), hard[9], `${CHAPTERS[c].name} should end with its hardest level`);
    assert.ok(average(hard.slice(5)) > average(hard.slice(0, 5)) + .5, `${CHAPTERS[c].name} hardly climbs`);
  }
  assert.equal(Math.max(...all.flat()), by[6][9], 'the great storm should be the hardest level of all');
  for (const [k, hard] of all.slice(STORY).entries()) { // each of these starts easy, with its new piece, and has its hardest level near the end
    const { name } = CHAPTERS[STORY + k];
    assert.ok(hard[0] < average(hard), `${name} should start with an easy level`);
    assert.ok(hard.indexOf(Math.max(...hard)) > 4, `${name} has its hardest level in the first half`);
  }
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
    for (const [k, l] of LEVELS.entries()) if (k) { const was = LEVELS[k - 1], a = WORLDS[was.id], b = WORLDS[l.id]; for (const [n, what] of ['place', 'sky', 'weather', 'style', 'music'].entries()) assert.notEqual(String([a[n]].flat()[0]), String([b[n]].flat()[0]), `${was.name} and ${l.name} have the same ${what}`); }
  });
  await t.test('everything a place or a weather needs is there', () => {
    const model = (name, whose) => assert.ok(MODELS[String(name).split(':')[0]], `${whose}: there is no model called ${name}`);
    for (const [w, h] of [[1280, 720], [390, 844]]) for (const scene of ['board', 'title']) { Object.assign(globalThis, { innerWidth: w, innerHeight: h }); world.scene = scene; // some places arrange their skyline by the shape of the window
      for (const [id, p] of Object.entries(PLACES)) { assert.match(p.name, printable, id); for (const [name] of [...(p.things || []), ...(p.far || [])]) model(name, id); for (const name of [p.models, p.rocks, p.boats, p.raft, p.birds, p.lamp, p.hood, p.glassIn, p.buoy, p.crew].flat().filter(Boolean)) model(name, id); } }
    for (const [id, w] of Object.entries(WEATHERS)) { assert.match(w.name, printable, id); assert.ok(STORMS[w.storm || 'rain'], `${id}: there is no storm called ${w.storm}`); for (const name of w.models || []) model(name, id); }
    for (const o of [...Object.values(SKIES), ...Object.values(STORMS), ...Object.values(STYLES)]) assert.match(o.name, printable);
  });
  await t.test('no two ports have the same thing flying over them, and it stays in sight', () => {
    const over = PORTS.map(l => PLACES[l.world[0]]), birds = over.map(p => p.birds).filter(Boolean); assert.ok(unique(birds), 'two ports share their birds'); assert.ok(!birds.includes('gull'), 'a port still has the ordinary gulls');
    for (const [w, h, wide, deep] of [[1280, 720, 8.2, 9], [390, 844, 8.2, 7]]) { Object.assign(globalThis, { innerWidth: w, innerHeight: h });
      for (const p of over.filter(p => p.flight)) for (let k = 0; k < p.flight.many; k++) { let seen = 0; for (let t = 0; t < 120; t += .25) { const [x, y, z] = p.flight.at(k, t); assert.ok(Math.abs(x) < wide && Math.abs(z) < deep && y > .7 && y < 4.5, `${p.name}: ${p.birds} ${k} flies off to ${[x, y, z]}`); if (Math.abs(x) < 3.4) seen++; } assert.ok(seen > 60, `${p.name}: ${p.birds} ${k} is hardly ever in sight`); } }
  });
});

for (const [name, recipes, keep, tries] of [['the long watch', NIGHTS, 3, 3000], ['tonight’s storm', TONIGHT, 6, 4000]]) test(name, async t => {
  for (const [k, recipe] of recipes.entries()) await t.test(`recipe ${k + 1}`, () => {
    for (let seed = 1; seed <= 4; seed++) {
      const level = makeLevel(recipe, seed * 7919, keep, tries), m = measure(level), far = m.groups > 4 ? 2 : 1;
      checkPieces(level); checkPlay(m, m.groups);
      assert.ok(m.all >= far && m.each >= far, `seed ${seed}: tapping every mirror once is too close to an answer`);
      assert.equal(level.taps, m.taps);
      assert.ok(m.taps >= recipe.taps[0] && m.taps <= recipe.taps[1], `seed ${seed} needs ${m.taps} turns`);
      if (seed === 1) assert.equal(makeLevel(recipe, 7919, keep, tries).map, level.map, 'the same seed should always make the same level');
    }
  });
});
