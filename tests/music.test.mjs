// Checks the recorded music: every level, port, harbor and screen has a playlist, every file is there, small enough and credited,
// the type of music changes from each level to the next, and a playlist never ends and never plays a piece twice running.
// Run it after changing a playlist, a recording or a level: node --test tests/music.test.mjs
// Needs Node 20 or newer. There is nothing to install.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { whole as page } from './difficulty.mjs';

const root = new URL('../', import.meta.url);
const between = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to); assert.ok(a > 0 && b > a, `index.html should have ${from} before ${to}`); return page.slice(a, b); };
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
const { LEVELS, PORTS, HARBORS, CHAPTERS, PLACES, HOME, MORNING, worldOf, chapterWorld, RECORDINGS, PLAYLISTS, PLACE_MUSIC, playlistOf, playOrder } = new Function('matchMedia',
  `'use strict'; ${between('/* ---------- Rules', '/* ---------- The harbour')}; ${between('/* ---------- Recorded music', '/* ---------- Instruments')};
  return { LEVELS, PORTS, HARBORS, CHAPTERS, PLACES, HOME, MORNING, worldOf, chapterWorld, RECORDINGS, PLAYLISTS, PLACE_MUSIC, playlistOf, playOrder };`)(() => ({ matches: false, addEventListener() {} }));

const credits = readFileSync(new URL('music/CREDITS.md', root), 'utf8');
const files = readdirSync(new URL('music/', root)).filter(name => name.endsWith('.mp3')).map(name => name.slice(0, -4));
const piecesOf = name => [...PLAYLISTS[name].open, ...PLAYLISTS[name].then];
const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

test('the whole script of the page reads as one program', () => {
  new Function(page.slice(page.indexOf('<script>') + 8, page.lastIndexOf('</script>'))); // the tests only run parts of it, where a name used twice would not show
});

test('every level, port, harbor and screen has a playlist of three or more', () => {
  const everywhere = [
    ...LEVELS.map(level => [level.id, playlistOf(worldOf(level), level)]),
    ...PORTS.map(port => [port.id, playlistOf(worldOf(port), port)]),
    ...HARBORS.map(harbor => [harbor.id, playlistOf(worldOf(harbor))]),
    ...CHAPTERS.map((chapter, c) => [`the page of ${chapter.id}`, playlistOf(chapterWorld(c))]),
    ['the title screen', playlistOf(HOME)], ['the ending', playlistOf(MORNING)],
  ];
  for (const [where, name] of everywhere) {
    assert.ok(PLAYLISTS[name], `${where} has no playlist`);
    assert.ok(new Set(piecesOf(name)).size >= 3, `${name}, for ${where}, has fewer than three pieces`);
  }
  for (const place of Object.keys(PLACES)) assert.ok(PLACE_MUSIC[place], `${place} has no music of its own`);
  for (const port of PORTS) assert.equal(playlistOf(worldOf(port), port), PLACE_MUSIC[port.world[0]][0], `${port.id} should have the music of its own place, not of the level it borrows its chart from`);
});

test('a playlist opens with its own type of music', () => {
  for (const [name, list] of Object.entries(PLAYLISTS)) {
    assert.equal(new Set(piecesOf(name)).size, piecesOf(name).length, `${name} has a piece twice`);
    assert.ok(list.open.length >= 2, `${name} needs two openers, so that it can start differently`);
    if (name !== 'title') for (const id of list.open) assert.equal(RECORDINGS[id].type, list.type, `${id} opens ${name}`);
  }
});

test('the type of music changes from each level to the next', () => {
  const typeOf = level => PLAYLISTS[playlistOf(worldOf(level), level)].type;
  for (let i = 1; i < LEVELS.length; i++) assert.notEqual(typeOf(LEVELS[i]), typeOf(LEVELS[i - 1]), `${LEVELS[i - 1].id} and ${LEVELS[i].id} are both ${typeOf(LEVELS[i])}`);
});

test('every recording is there, small enough, used and credited', () => {
  assert.deepEqual([...files].sort(), Object.keys(RECORDINGS).sort(), 'music/ and RECORDINGS should name the same pieces');
  let total = 0;
  for (const id of files) {
    const file = new URL(`music/${id}.mp3`, root), { size } = statSync(file);
    total += size;
    assert.ok(size > 100e3 && size < 20 * 1024 * 1024, `${id}.mp3 is ${size} bytes`);
    assert.match(RECORDINGS[id].key, /^(\d|1[01])m?$/, `${id} has no key`);
    assert.ok(Object.keys(PLAYLISTS).some(name => piecesOf(name).includes(id)), `${id} is in no playlist`);
    const row = credits.split('\n').find(line => line.startsWith(`| ${id}.mp3 |`));
    assert.ok(row, `${id}.mp3 has no line in music/CREDITS.md`);
    const cells = row.split('|').slice(1, -1).map(cell => cell.trim());
    assert.equal(cells.length, 7, `${id}.mp3 should be credited with title, composer, performer, source, license and date checked`);
    assert.ok(cells.every(Boolean), `${id}.mp3 has an empty credit`);
    assert.match(cells[4], /^https:\/\//);
    assert.match(cells[5], /^CC0/);
    assert.match(cells[6], /^\d{4}-\d\d-\d\d$/);
  }
  assert.ok(total < 76e6, `music/ is ${total} bytes`);
});

test('nothing the owner dropped is used', () => {
  const dropped = /underwater|accordion|kauffman|spring spring/i;
  for (const id of files) assert.doesNotMatch(id, dropped);
  assert.doesNotMatch(credits, dropped);
});

test('a playlist never ends and never plays a piece twice running', () => {
  for (const name of Object.keys(PLAYLISTS)) for (let seed = 1; seed <= 40; seed++) {
    const order = playOrder(name, undefined, dice(seed)), pieces = piecesOf(name), played = Array.from({ length: 500 }, () => order.next());
    assert.ok(played.every(id => pieces.includes(id)), `${name} ran out, or played something else`);
    assert.ok(played.every((id, i) => !i || id !== played[i - 1]), `${name} played a piece twice running`);
    for (let at = 0; at + pieces.length <= played.length; at += pieces.length) assert.equal(new Set(played.slice(at, at + pieces.length)).size, pieces.length, `${name} should play everything once in each round`);
    assert.equal(played[0], order.first);
  }
});

test('the next visit starts with another piece', () => {
  for (const [name, list] of Object.entries(PLAYLISTS)) {
    let last;
    for (let visit = 1; visit <= 60; visit++) {
      const { first } = playOrder(name, last, dice(visit));
      assert.ok(list.open.includes(first), `${name} started with ${first}`);
      assert.notEqual(first, last);
      last = first;
    }
  }
});

test('a piece that is already playing is passed over for another of the same type', () => {
  for (const [name, list] of Object.entries(PLAYLISTS)) for (const playing of list.open) for (let seed = 1; seed <= 20; seed++) {
    const { first } = playOrder(name, undefined, dice(seed), id => id === playing);
    assert.ok(list.open.includes(first) && first !== playing, `${name} started with ${first} while ${playing} played`);
  }
});

test('the site serves the recordings', () => {
  const rules = readFileSync(new URL('.assetsignore', root), 'utf8').split('\n');
  assert.ok(rules.includes('!/music/') && rules.includes('!/music/*.mp3'), '.assetsignore should let music/ through');
});
