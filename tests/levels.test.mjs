// Solves every level in index.html with the game's own rules, and tries the level maker.
// Run it after adding or changing a level: node tests/levels.test.mjs
// Needs Node 20 or newer. There is nothing to install.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = page.indexOf('/* ---------- Rules'), end = page.indexOf('/* ---------- Small tools');
assert.ok(start > 0 && end > start, 'index.html should have its Rules, Levels and level maker sections, followed by Small tools');
const { LEVELS, CHAPTERS, FIRST_24, NIGHTS, TONIGHT, PIECES, CELLS, parse, solve, makeLevel } = new Function(
  `'use strict'; ${page.slice(start, end)}; return { LEVELS, CHAPTERS, FIRST_24, NIGHTS, TONIGHT, PIECES, CELLS, parse, solve, makeLevel };`)();

const unique = list => new Set(list).size === list.length;
const printable = /^[\x20-\x7e–—’…]*$/; // the embedded lettering has these characters and no others

test('chapters', () => {
  assert.ok(unique(CHAPTERS.map(c => c.id)), 'two chapters share an id');
  assert.ok(unique(LEVELS.map(l => l.id)), 'two levels share an id, so they would share their stars too');
  assert.ok(unique(LEVELS.map(l => l.name)), 'two levels share a name');
  for (const c of CHAPTERS) {
    assert.ok(c.levels.length, `${c.name} has no levels`);
    assert.match(c.name + c.log, printable, `${c.name} uses a character the lettering doesn't have`);
  }
  for (const id of FIRST_24) assert.ok(LEVELS.some(l => l.id === id), `${id} is gone, so progress saved in the first version would be lost`);
});

test('levels', async t => {
  for (const level of LEVELS) await t.test(`${CHAPTERS[level.chapter].name}, ${level.n + 1}: ${level.name}`, () => {
    const tokens = level.map.trim().split(/[\s|]+/), has = piece => tokens.some(token => token[0] === piece);
    assert.equal(tokens.length, CELLS, 'the map should be nine rows of seven');
    for (const token of tokens) assert.ok(token === '.' || PIECES[token[0]] && /^.\d?$/.test(token), `"${token}" is not a piece`);
    assert.match(level.name + level.hint, printable, "the name or hint uses a character the lettering doesn't have");

    const board = parse(level);
    assert.ok(board.lights.length === 1 || board.lights.length === 2, 'a level has one lighthouse or two');
    assert.ok(board.boats.length, 'there are no boats');
    assert.equal(has('W'), has('w'), 'a whale needs both of its spots, W and w');
    assert.ok(!has('R') || has('r'), 'a red boat needs red glass');
    assert.ok(!has('U') || has('u'), 'a blue boat needs blue glass');
    for (const token of tokens.filter(token => token[1])) assert.ok(tokens.filter(other => other[1] === token[1]).length > 1, `nothing else is on rope ${token[1]}`);

    const { wins, startsSolved, taps } = solve(level);
    assert.ok(wins.length, 'it cannot be solved');
    assert.ok(!startsSolved, 'it is already solved at the start');
    assert.equal(level.taps, taps, `the fewest turns should be ${taps}`);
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
