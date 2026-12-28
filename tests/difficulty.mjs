// How hard is each level? Run it for a table of all of them: node tests/difficulty.mjs
// tests/levels.test.mjs uses the same numbers to keep the levels climbing.
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const page = readFileSync(process.env.PAGE_FILE || new URL('../index.html', import.meta.url), 'utf8');
// The game shows the first OFFERED chapters. The tests read the page as if it showed them all, so the ones that wait stay in order too.
export const whole = page.replace(/const OFFERED = \d+;/, 'const OFFERED = 99;');
if (whole === page) throw new Error('index.html should say how many chapters it offers: const OFFERED = 7;');
const start = whole.indexOf('/* ---------- Rules'), end = whole.indexOf('/* ---------- Small tools');
if (!(start > 0 && end > start)) throw new Error('index.html should have its Rules, Levels and level maker sections, followed by Small tools');
const names = 'LEVELS, CHAPTERS, FIRST_24, SECOND_70, NIGHTS, TONIGHT, PIECES, COLS, ROWS, parse, trace, solve, bits, leansAfter, allHome, apart, tap, tapAll, makeLevel';
export const rules = new Function(`'use strict'; ${whole.slice(start, end)}; return { ${names} };`)();
const { parse, trace, solve, leansAfter, allHome, apart, tap, tapAll } = rules;

/* What makes a level hard, for somebody who thinks:
     tries   how many mirrors a careful player decides on, on average, who follows the light, tries one way at every
             mirror it meets, and backs up at a dead end. Mirrors the light never reaches cost nothing.
     near    the ways the light can run that leave one boat dark, or wake one seal, and look like the answer
     shared  mirrors in the answer that turn more than one beam, so neither beam can be planned alone
     trap    turning whatever lights the most boats gets stuck this many turns from an answer; 0 means it wins
     spoils  1 if the mirrors can all be right and whatever moves (the whale, the tide, the wind) still in the wrong place
   And three lazy ways a level should not give in to: tapping everything once, counting a rope as one (all) or its mirrors
   one by one (each), and leaving everything alone (taps). The numbers say how many turns each is from an answer. */
export function measure(level) {
  const board = parse(level), n = board.groups.length, full = (1 << n) - 1, isLamp = k => board.slots[k][1] > 1, { wins, taps, startsSolved } = solve(level); // full: every mirror and lamp decided
  const groupOf = {}; board.groups.forEach((group, g) => group.forEach(i => { groupOf[i] = g; }));
  const wrong = beam => board.boats.length - beam.lit.size + beam.awake.size, turnsAt = combo => apart(board, 0, combo);

  let ways = 0, answers = 0, near = 0;
  function follow(turned, decided, odd) { // every way the light can run, as a tree of decisions
    const lamp = board.groups.findIndex((_, k) => isLamp(k) && !(decided >> k & 1)); if (lamp >= 0) return decide(lamp, turned, decided, odd); // a lamp that turns has to point somewhere first
    const beam = trace(board, leansAfter(board, turned), odd), next = [...beam.struck].find(i => i in groupOf && !(decided >> groupOf[i] & 1));
    if (next != null) return decide(groupOf[next], turned, decided, odd);
    if (board.moves && decided === full && (turnsAt(turned) & 1) !== odd) return null; // what moves can't be there after that many turns
    const win = allHome(board, beam); ways++; if (win) answers++; else if (wrong(beam) === 1) near++;
    return { win, size: 0, tries: 0 };
  }
  function decide(k, turned, decided, odd) { // each way this mirror or lamp can stand
    const kids = []; for (let way = 0, combo = turned; way <= board.slots[k][1]; way++, combo = tap(board, combo, k)) kids.push(follow(combo, decided | 1 << k, odd));
    return join(kids, 1);
  }
  function join(kids, cost) { // size: decisions in the whole branch; tries: decisions until the first answer, on average over every order to take the branches in
    kids = kids.filter(Boolean); if (!kids.length) return null;
    const good = kids.filter(kid => kid.win), bad = kids.filter(kid => !kid.win), sum = (list, what) => list.reduce((a, kid) => a + kid[what], 0), size = cost + sum(kids, 'size');
    return { win: good.length > 0, size, tries: good.length ? cost + sum(good, 'tries') / good.length + sum(bad, 'size') / (good.length + 1) : size };
  }
  const tree = board.moves ? join([follow(0, 0, 0), follow(0, 0, 1)], 0) : follow(0, 0, 0);

  const beamAt = combo => trace(board, leansAfter(board, combo), turnsAt(combo)), turnsFrom = combo => Math.min(...wins.map(w => apart(board, combo, w)));
  const shared = wins.length ? Math.min(...wins.filter(w => turnsAt(w) === taps).map(w => {
    const met = {}; for (const r of beamAt(w).runs) { const i = r.y1 * board.cols + r.x1; if (board.cells[i]?.lean && r.end !== 'loop' && r.end !== 'edge') met[i] = (met[i] | 0) + 1; }
    return Object.values(met).filter(k => k > 1).length;
  })) : 0;

  let trap = 99; const seen = new Set([0]), edge = [0]; // take every turn that lights the most boats, until none helps
  while (edge.length) {
    const combo = edge.pop(), now = wrong(beamAt(combo)); if (!now) { trap = 0; break; }
    const next = board.groups.map((_, k) => tap(board, combo, k)).map(c => [c, wrong(beamAt(c))]), best = Math.min(...next.map(([, w]) => w));
    if (best >= now) { trap = Math.min(trap, turnsFrom(combo)); continue; }
    for (const [c, w] of next) if (w === best && !seen.has(c)) { seen.add(c); edge.push(c); }
  }

  let spoils = 0; // the same mirrors with everything that moves in its other place
  if (board.moves) for (let combo = 0; combo < board.combos && !spoils; combo++) { const leans = leansAfter(board, combo), k = turnsAt(combo); if (!allHome(board, trace(board, leans, k)) && allHome(board, trace(board, leans, k + 1))) spoils = 1; }

  const tries = tree?.win ? tree.tries : Infinity;
  return {
    mirrors: board.taps.length, groups: n, combos: board.combos, wins: wins.length, ways, answers, taps, all: turnsFrom(tapAll(board)), each: turnsFrom(tapAll(board, 0, true)), startsSolved, near, shared, trap, spoils, tries: Math.round(tries),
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
