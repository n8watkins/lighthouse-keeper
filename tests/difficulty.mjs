// How hard is each level? Run it for a table of all 70: node tests/difficulty.mjs
// tests/levels.test.mjs uses the same numbers to keep the levels climbing.
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = page.indexOf('/* ---------- Rules'), end = page.indexOf('/* ---------- Small tools');
if (!(start > 0 && end > start)) throw new Error('index.html should have its Rules, Levels and level maker sections, followed by Small tools');
const names = 'LEVELS, CHAPTERS, FIRST_24, SECOND_70, NIGHTS, TONIGHT, PIECES, COLS, ROWS, parse, trace, solve, bits, leansAfter, allHome, makeLevel';
export const rules = new Function(`'use strict'; ${page.slice(start, end)}; return { ${names} };`)();
const { parse, trace, solve, bits, leansAfter, allHome } = rules;

/* What makes a level hard, for somebody who thinks:
     tries   how many mirrors a careful player decides on, on average, who follows the light, tries one way at every
             mirror it meets, and backs up at a dead end. Mirrors the light never reaches cost nothing.
     near    the ways the light can run that leave one boat dark, or wake one seal, and look like the answer
     shared  mirrors in the answer that turn more than one beam, so neither beam can be planned alone
     trap    turning whatever lights the most boats gets stuck this many turns from an answer; 0 means it wins
     spoils  1 if the mirrors can all be right and the whale still in the wrong place
   And three lazy ways a level should not give in to: tapping everything once, counting a rope as one (all) or its mirrors
   one by one (each), and leaving everything alone (taps). The numbers say how many turns each is from an answer. */
export function measure(level) {
  const board = parse(level), n = board.groups.length, full = (1 << n) - 1, { wins, taps, startsSolved } = solve(level);
  const groupOf = {}; board.groups.forEach((group, g) => group.forEach(i => { groupOf[i] = g; }));
  const wrong = beam => board.boats.length - beam.lit.size + beam.awake.size;

  let ways = 0, answers = 0, near = 0;
  function follow(turned, decided, whale) { // every way the light can run, as a tree of decisions
    const beam = trace(board, leansAfter(board, turned), whale), next = [...beam.struck].find(i => i in groupOf && !(decided >> groupOf[i] & 1));
    if (next == null) {
      if (board.whale && decided === full && (bits(turned) & 1) !== whale) return null; // the whale can't be there after that many turns
      const win = allHome(board, beam); ways++; if (win) answers++; else if (wrong(beam) === 1) near++;
      return { win, size: 0, tries: 0 };
    }
    const bit = 1 << groupOf[next];
    return join([follow(turned, decided | bit, whale), follow(turned | bit, decided | bit, whale)], 1);
  }
  function join(kids, cost) { // size: decisions in the whole branch; tries: decisions until the first answer, taking the branches in either order
    kids = kids.filter(Boolean); if (!kids.length) return null; if (kids.length === 1) return { ...kids[0], size: kids[0].size + cost, tries: kids[0].tries + cost };
    const first = (a, b) => (a.win ? a.tries : a.size + b.tries), [a, b] = kids;
    return { win: a.win || b.win, size: cost + a.size + b.size, tries: cost + (first(a, b) + first(b, a)) / 2 };
  }
  const tree = board.whale ? join([follow(0, 0, 0), follow(0, 0, 1)], 0) : follow(0, 0, 0);

  const beamAt = combo => trace(board, leansAfter(board, combo), bits(combo)), turnsFrom = combo => Math.min(...wins.map(w => bits(w ^ combo)));
  const shared = wins.length ? Math.min(...wins.filter(w => bits(w) === taps).map(w => {
    const met = {}; for (const r of beamAt(w).runs) { const i = r.y1 * board.cols + r.x1; if (board.cells[i]?.lean && r.end !== 'loop' && r.end !== 'edge') met[i] = (met[i] | 0) + 1; }
    return Object.values(met).filter(k => k > 1).length;
  })) : 0;

  let trap = 99; const seen = new Set([0]), edge = [0]; // take every turn that lights the most boats, until none helps
  while (edge.length) {
    const combo = edge.pop(), now = wrong(beamAt(combo)); if (!now) { trap = 0; break; }
    const next = board.groups.map((_, g) => [combo ^ 1 << g, wrong(beamAt(combo ^ 1 << g))]), best = Math.min(...next.map(([, w]) => w));
    if (best >= now) { trap = Math.min(trap, turnsFrom(combo)); continue; }
    for (const [c, w] of next) if (w === best && !seen.has(c)) { seen.add(c); edge.push(c); }
  }

  let spoils = 0; // the same mirrors with the whale in its other spot
  if (board.whale) for (let combo = 0; combo <= full && !spoils; combo++) { const leans = leansAfter(board, combo), k = bits(combo); if (!allHome(board, trace(board, leans, k)) && allHome(board, trace(board, leans, k + 1))) spoils = 1; }

  const tries = tree?.win ? tree.tries : Infinity;
  return {
    mirrors: board.taps.length, groups: n, combos: 1 << n, wins: wins.length, ways, answers, taps, all: turnsFrom(full), each: turnsFrom(board.groups.reduce((sum, g, k) => sum | (g.length & 1) << k, 0)), startsSolved, near, shared, trap, spoils, tries: Math.round(tries),
    hard: Math.round((Math.log2(1 + tries) + .5 * Math.log2(1 + near) + .3 * Math.min(shared, 5) + .2 * Math.min(trap, 5) + spoils) * 10) / 10,
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cell = (v, w) => String(v).padStart(w); let chapter = -1, sum = 0;
  if (process.argv[2] === '--json') console.log(JSON.stringify(rules.LEVELS.map(l => ({ id: l.id, name: l.name, chapter: l.chapter, n: l.n, seconds: l.seconds, ...measure(l) }))));
  else for (const l of rules.LEVELS) {
    if (l.chapter !== chapter) { chapter = l.chapter; sum = 0; console.log(`\n${rules.CHAPTERS[chapter].name}\n${'level'.padEnd(29)}  mirrors   combos  wins  ways  answers  turns  all  near  shared  trap  tries  clock  hard`); }
    const m = measure(l); sum += m.hard;
    console.log(`${cell(l.n + 1, 2)} ${l.name.padEnd(26)}  ${cell(m.mirrors, 7)}  ${cell(m.combos, 7)} ${cell(m.wins, 5)} ${cell(m.ways, 5)}  ${cell(m.answers, 7)}  ${cell(m.taps, 5)}  ${cell(m.all, 3)}  ${cell(m.near, 4)}  ${cell(m.shared, 6)}  ${cell(m.trap, 4)}  ${cell(m.tries, 5)}  ${cell(l.seconds, 5)}  ${cell(m.hard.toFixed(1), 4)}`);
    if (l.n === rules.CHAPTERS[chapter].levels.length - 1) console.log(`${' '.repeat(3)}${'on average'.padEnd(93)}  ${cell((sum / (l.n + 1)).toFixed(1), 13)}`);
  }
}
