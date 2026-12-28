// Solves every level in index.html with the game's own rules, checks that none gives in to a lazy way of playing,
// and tries the level maker. Run it after adding or changing a level: node --test tests/levels.test.mjs
// Needs Node 20 or newer. There is nothing to install.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rules, measure } from './difficulty.mjs';

const { LEVELS, CHAPTERS, FIRST_24, SECOND_70, NIGHTS, TONIGHT, PIECES, COLS, ROWS, parse, trace, solve, makeLevel } = rules;
const unique = list => new Set(list).size === list.length;
const printable = /^[\x20-\x7e–—’…]*$/; // the embedded lettering has these characters and no others
const results = new Map(LEVELS.map(level => [level, measure(level)])), measured = level => results.get(level);
const TEACH = 3; // the first levels of the game, where tapping everything may still win
const average = list => list.reduce((a, b) => a + b, 0) / list.length;
const rowsOf = level => level.map.trim().split(/\s*[|\n]\s*/).map(row => row.split(/\s+/));

function checkPieces(level) { // everything a map needs before anybody can play it
  const rows = rowsOf(level), tokens = rows.flat(), count = piece => tokens.filter(token => token[0] === piece).length;
  assert.ok(rows.every(row => row.length === rows[0].length), 'the rows should be equally long');
  assert.ok(rows[0].length >= 5 && rows[0].length <= COLS && rows.length >= 5 && rows.length <= ROWS, `a chart is 5 to ${COLS} squares wide and 5 to ${ROWS} tall`);
  for (const token of tokens) assert.ok(token === '.' || PIECES[token[0]] && (token.length === 1 || /^[/\\sS]\d$/.test(token)), `"${token}" is not a piece`);

  const board = parse(level);
  assert.ok(board.lights.length === 1 || board.lights.length === 2, 'a level has one lighthouse or two');
  assert.ok(board.boats.length, 'there are no boats');
  assert.ok(count('W') === count('w') && count('W') <= 1, 'a whale needs both of its spots, W and w');
  assert.ok(!(count('R') || count('V')) || count('r'), 'a boat with a red flag needs red glass');
  assert.ok(!(count('U') || count('V')) || count('u'), 'a boat with a blue flag needs blue glass');
  assert.equal(count('b'), count('g') ? 1 : 0, 'shutters need one bell, and a bell needs a shutter');
  for (const token of tokens.filter(token => token[1])) assert.ok(tokens.filter(other => other[1] === token[1]).length > 1, `nothing else is on rope ${token[1]}`);
  for (const i of board.lights) assert.ok(trace(board, board.leans).runs.some(run => run.y0 * board.cols + run.x0 === i), 'a lighthouse shines off the chart');
}

function checkPlay(m, n) { // n mirrors or ropes to decide on
  assert.ok(m.wins, 'it cannot be solved');
  assert.ok(!m.startsSolved, 'it is already solved at the start');
  assert.ok(m.all >= 1 && m.each >= 1, 'tapping every mirror once wins');
  assert.ok(n < 5 || m.trap > 0, 'always taking the turn that lights the most boats wins');
}

test('chapters', () => {
  assert.equal(CHAPTERS.length, 7);
  assert.ok(unique(CHAPTERS.map(c => c.id)), 'two chapters share an id');
  assert.ok(unique(LEVELS.map(l => l.id)), 'two levels share an id, so they would share their stars too');
  assert.ok(unique(LEVELS.map(l => l.name)), 'two levels share a name');
  assert.ok(unique(LEVELS.map(l => l.hint)), 'two levels share a hint');
  for (const c of CHAPTERS) {
    assert.equal(c.levels.length, 10, `${c.name} should have ten levels`);
    assert.match(c.name + c.log, printable, `${c.name} uses a character the lettering doesn't have`);
  }
});

test('saves from earlier versions', () => {
  assert.equal(SECOND_70.length, CHAPTERS.length); assert.ok(SECOND_70.every(ids => ids.length === 10));
  for (const id of FIRST_24) assert.ok(SECOND_70.flat().includes(id), `${id} is in no chapter, so a save from the first version would lose its place`);
  for (const [c, ids] of SECOND_70.entries()) for (const id of ids) { const now = LEVELS.find(l => l.id === id); assert.ok(!now || now.chapter === c, `${id} moved to another chapter`); }
  // These nine teach the same thing on a new chart, so their stars still count. Any other new puzzle needs an id nobody has stars for.
  const kept = 'first-light pass-it-on the-long-way-round set-in-stone split-the-light tied-together red-sky-at-night a-visitor two-keepers'.split(' ');
  assert.deepEqual(LEVELS.filter(l => SECOND_70.flat().includes(l.id)).map(l => l.id), kept);
});

test('levels', async t => {
  for (const level of LEVELS) await t.test(`${CHAPTERS[level.chapter].name}, ${level.n + 1}: ${level.name}`, () => {
    const m = measured(level), nth = LEVELS.indexOf(level);
    checkPieces(level);
    assert.match(level.name + level.hint, printable, "the name or hint uses a character the lettering doesn't have");
    assert.equal(level.taps, m.taps, `the fewest turns should be ${m.taps}`);
    if (nth < TEACH) return assert.ok(m.wins && !m.startsSolved);
    checkPlay(m, m.groups);
    assert.ok(m.taps >= m.groups * .2 && m.taps <= m.groups * .75, `${m.taps} of ${m.groups} mirrors need a turn: too few or too many`);
    assert.ok(m.answers <= 2, `there are ${m.answers} different answers`);
    assert.ok(level.seconds >= 40 + m.tries * 1.8, `${level.seconds} seconds is short for ${m.tries} decisions`); // nobody should need to hurry
  });
});

test('no lazy way through', () => {
  const rest = LEVELS.slice(TEACH), far = rest.filter(l => Math.min(measured(l).all, measured(l).each) >= 2);
  assert.ok(far.length >= rest.length - 6, `tapping every mirror once comes within one turn of an answer on ${rest.length - far.length} levels`);
  const share = average(rest.map(l => measured(l).taps / measured(l).groups));
  assert.ok(share > .35 && share < .6, `on average ${(share * 100).toFixed()}% of the mirrors need a turn`);
});

test('difficulty climbs', () => {
  const by = CHAPTERS.map((_, c) => LEVELS.filter(l => l.chapter === c).map(l => measured(l).hard)), means = by.map(average);
  for (let c = 1; c < by.length; c++) assert.ok(means[c] > means[c - 1], `${CHAPTERS[c].name} (${means[c].toFixed(1)}) is no harder than ${CHAPTERS[c - 1].name} (${means[c - 1].toFixed(1)})`);
  for (const [c, hard] of by.entries()) {
    for (let n = 1; n < 10; n++) if (LEVELS[c * 10 + n].teaches !== true) assert.ok(hard[n] > Math.max(...hard.slice(0, n)) - 1.2 || hard[n] < 6.5, `${LEVELS[c * 10 + n].name} is a step back`); // an easy level is there to teach a piece
    assert.equal(Math.max(...hard), hard[9], `${CHAPTERS[c].name} should end with its hardest level`);
    assert.ok(average(hard.slice(5)) > average(hard.slice(0, 5)) + .5, `${CHAPTERS[c].name} hardly climbs`);
  }
  assert.equal(Math.max(...by.flat()), by[6][9], 'the last level should be the hardest');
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
