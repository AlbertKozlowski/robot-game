import { applyMove, healthyCount, movesForCard, slotStatus } from './engine.js';

const VALUE = { faulty: 1.5, ok: 6, shielded: 8, locked: 11 };
const bodyScore = (body) =>
  body.reduce((sum, s) => sum + VALUE[slotStatus(s)], 0) + healthyCount(body) ** 2;

function evaluate(players, me) {
  const rivals = players.filter((_, i) => i !== me).map((p) => bodyScore(p.body));
  const total = rivals.reduce((a, b) => a + b, 0);
  return bodyScore(players[me].body) * 1.2 - Math.max(...rivals) - total * 0.2;
}

/** Greedy one-move lookahead. Judges only the public boards, never hidden cards. */
export function chooseMove(state, me) {
  const { hand } = state.players[me];
  const before = evaluate(state.players, me);
  let best = null;
  let bestGain = 0.01;
  for (const card of hand) {
    for (const move of movesForCard(state, me, card)) {
      let gain = 0.5; // Turbo: worth it only when nothing better is available
      if (card.action !== 'turbo') {
        const copy = structuredClone(state);
        applyMove(copy, me, move);
        gain = copy.winner === me ? Infinity : evaluate(copy.players, me) - before;
      }
      if (gain > bestGain) [best, bestGain] = [move, gain];
    }
  }
  if (best) return best;
  // Nothing useful: dump cards that cannot be played right now, or the whole hand.
  const stuck = hand.filter((c) => !movesForCard(state, me, c).length);
  return { type: 'discard', cardIds: (stuck.length ? stuck : hand).map((c) => c.id) };
}
