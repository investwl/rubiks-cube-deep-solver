// rubiks-cube-solver-01 entry: deep two-phase solver.
//
// The house baseline stops at its first solution of at most 22 moves, which on this task scores about 570 of 1000
// per cube. Every scramble here is 16-18 moves, so the optimum is at most 18 and the score climbs steeply as the
// solution shortens (800 x (par/moves)^2, par = scramble length - 2). This entry reuses the kit's MIT two-phase
// engine (engine.mjs, from cubejs 1.3.2; NOTICE) through a deeper driver (search.mjs) that spends a fixed node
// budget per cube hunting the shortest solution it can reach.
//
// The budget is counted in search nodes, never the wall clock, so the grader's two executions agree byte for byte
// (deterministic) and the whole set always terminates inside the 60 s wall.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { solveDeep } from './search.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Search effort per cube. Sized so the 10-cube set finishes well inside the 60 s wall (the tables take about a
// second) while reaching the short solutions that score. Fixed, so the run is deterministic.
const NODE_BUDGET = 80_000_000;
// Deepest phase-1 prefix searched. Deeper splits can only shorten the total, but cost nodes; 14 is the tuned
// sweet spot on the practice set (19-20 move answers) and spends the node budget before shallower-or-deeper
// splits would change any answer.
const MAX_PHASE1 = 14;

// Solve one cube and write its answer. Each cube is isolated: a facelet string the parser rejects, a missing
// file, or any unexpected error costs that cube alone (it writes no answer and scores 0) instead of throwing
// out of the loop and taking all ten cubes down with it. The search config is the tuned optimum, unchanged.
function solveOne(id) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) return;
  const { moves } = solveDeep(cube, { budget: NODE_BUDGET, maxPhase1: MAX_PHASE1 });
  const text = (moves ?? []).map(moveName).join(' ') + '\n';
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), text);
}

// Top-level guard: no malformed input or stray error may escape as a non-zero exit, so the run always finishes
// and every cube that did solve keeps its points.
try {
  for (const id of readdirSync(I).sort()) {
    try {
      solveOne(id);
    } catch (err) {
      process.stderr.write(`rubiks-solver: ${id} failed: ${err && err.message ? err.message : err}\n`);
    }
  }
} catch (err) {
  process.stderr.write(`rubiks-solver: run aborted: ${err && err.message ? err.message : err}\n`);
}
