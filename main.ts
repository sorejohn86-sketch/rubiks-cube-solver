// Rubik's Cube Solver entry: make.fun's own two-phase 1.0.0 (MIT, cube.mjs /
// twophase.mjs beside this file) driven harder than the house baseline.
//
// The baseline takes the solver's FIRST solution of at most 22 moves and
// stops. This driver first takes that same guaranteed solution, then keeps
// searching the same two-phase search for a SHORTER one, inside a fixed
// node budget per cube. The search counts nodes, never the clock, so a
// cube's answer is deterministic; the wall clock is only a guard that stops
// starting new improving searches once 40 s have passed, so the 60 s wall
// budget for the whole set is never at risk on a slower machine. A cube
// whose improving search finds nothing keeps its guaranteed solution.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node repo/main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Nodes the improving search may spend on one cube. Measured locally at
// about 22M nodes a second: 50M nodes is about 2.2 s a cube, about 22 s
// for a set of ten, plus table setup of about 1.4 s.
const IMPROVE_NODES = 50_000_000;
// After this many milliseconds, stop starting improving searches. Cubes
// after that keep their guaranteed first solution, still a valid answer.
const IMPROVE_DEADLINE_MS = 40_000;

const started = Date.now();
initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let { moves } = solve(cube, { maxLength: 22, first: true });
  if (moves === null) throw new Error(`${id}: no solution within 22 moves`);
  if (Date.now() - started < IMPROVE_DEADLINE_MS) {
    const better = solve(cube, { maxLength: 22, nodes: IMPROVE_NODES });
    if (better.moves !== null && better.moves.length < moves.length) moves = better.moves;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
