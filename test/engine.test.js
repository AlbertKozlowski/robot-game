import test from 'node:test';
import assert from 'node:assert/strict';
import { applyMove, buildDeck, movesForCard, newGame, slotStatus, viewFor } from '../src/engine.js';
import { chooseMove } from '../src/bot.js';

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let n = 0;
const card = (kind, color) => ({ id: `t${n++}`, kind, color });
const action = (name) => ({ id: `t${n++}`, kind: 'action', action: name });
const slot = (color, ...attached) => ({ module: card('module', color), attached });
function setup(hand, mine = [], theirs = []) {
  const s = newGame(['A', 'B'], seeded(1));
  s.turn = 0;
  s.players[0].hand = hand;
  s.players[0].body = mine;
  s.players[1].body = theirs;
  return s;
}
const playFirst = (s, i = 0) => applyMove(s, 0, movesForCard(s, 0, s.players[0].hand[0])[i]);

test('fault damages, then a second one scraps the module', () => {
  const s = setup([card('fault', 'drive')], [], [slot('drive')]);
  playFirst(s);
  assert.equal(slotStatus(s.players[1].body[0]), 'faulty');
  assert.deepEqual(viewFor(s, 0).event, { seq: 1, type: 'fault', player: 1, color: 'drive' });
  s.turn = 0;
  s.players[0].hand = [card('fault', 'uni')];
  playFirst(s);
  assert.equal(s.players[1].body.length, 0);
});

test('patch absorbs a fault; two patches lock the module', () => {
  const s = setup([card('fault', 'drive')], [], [slot('drive', card('patch', 'uni'))]);
  playFirst(s);
  assert.equal(slotStatus(s.players[1].body[0]), 'ok');
  const locked = slot('drive', card('patch', 'uni'), card('patch', 'drive'));
  const f = card('fault', 'drive');
  const m = action('magnet');
  const s2 = setup([f, m], [], [locked]);
  assert.equal(movesForCard(s2, 0, f).length, 0);
  assert.equal(movesForCard(s2, 0, m).length, 0);
});

test('wrong colours and duplicate modules are rejected', () => {
  const f = card('fault', 'drive');
  const m = card('module', 'drive');
  const s = setup([f, m], [slot('drive')], [slot('cpu')]);
  assert.equal(movesForCard(s, 0, f).length, 0);
  assert.throws(() => applyMove(s, 0, { type: 'play', cardId: m.id }));
});

test('surge moves my fault to a rival', () => {
  const s = setup([action('surge')], [slot('drive', card('fault', 'drive'))], [slot('drive')]);
  playFirst(s);
  assert.equal(slotStatus(s.players[0].body[0]), 'ok');
  assert.equal(slotStatus(s.players[1].body[0]), 'faulty');
});

test('scrapyard, storm and turbo', () => {
  const s = setup([action('scrapyard')]);
  s.discard = [card('module', 'sensors')];
  playFirst(s);
  assert.equal(s.players[0].body[0].module.color, 'sensors');

  const s2 = setup([action('storm')], [slot('drive', card('patch', 'uni'))]);
  playFirst(s2);
  assert.equal(slotStatus(s2.players[0].body[0]), 'ok');

  const s3 = setup([action('turbo'), card('patch', 'uni'), card('patch', 'uni')]);
  playFirst(s3);
  assert.equal(s3.turn, 0);
  assert.equal(s3.players[0].hand.length, 4);
});

test('four working modules win', () => {
  const s = setup([card('module', 'uni')], [slot('drive'), slot('cpu'), slot('sensors')]);
  playFirst(s);
  assert.equal(s.winner, 0);
});

test('malformed or out-of-turn moves throw and change nothing', () => {
  const s = setup([card('patch', 'uni')]);
  const before = JSON.stringify(s);
  const bad = [null, 5, {}, { type: 'play' }, { type: 'discard', cardIds: [] },
    { type: 'discard', cardIds: ['nope'] }, { type: 'discard', cardIds: 'x' }];
  for (const m of bad) assert.throws(() => applyMove(s, 0, m));
  assert.throws(() => applyMove(s, 1, { type: 'discard', cardIds: [s.players[1].hand[0].id] }));
  assert.equal(JSON.stringify(s), before);
});

test('view hides rival hands and the deck', () => {
  const s = newGame(['A', 'B'], seeded(3));
  const json = JSON.stringify(viewFor(s, 0));
  for (const c of [...s.players[1].hand, ...s.deck]) assert.ok(!json.includes(`"${c.id}"`));
});

test('the public table for a TV shows no hands at all', () => {
  const s = newGame(['A', 'B'], seeded(3));
  const view = viewFor(s, null);
  assert.deepEqual(view.hand, []);
  const json = JSON.stringify(view);
  for (const c of [...s.players.flatMap((p) => p.hand), ...s.deck]) assert.ok(!json.includes(`"${c.id}"`));
});

test('bigger tables get more parts, so games do not drag on', () => {
  assert.deepEqual([2, 3, 4, 5, 6].map((n) => buildDeck(n).length), [72, 72, 72, 76, 80]);
  for (const players of [5, 6]) {
    for (let g = 0; g < 40; g++) {
      const rng = seeded(g * 100 + players);
      const s = newGame(Array.from({ length: players }, (_, i) => `B${i}`), rng);
      let turns = 0;
      while (s.winner === null) {
        assert.ok(++turns <= 100 * players, `${players} players, game ${g}: over 100 rounds`);
        applyMove(s, s.turn, chooseMove(s, s.turn), rng);
      }
    }
  }
});

test('bots finish 300 games and no card is lost or duplicated', () => {
  const lengths = [];
  for (let g = 0; g < 300; g++) {
    const rng = seeded(g);
    const s = newGame(Array.from({ length: 2 + (g % 5) }, (_, i) => `B${i}`), rng);
    const total = buildDeck(s.players.length).length;
    let turns = 0;
    while (s.winner === null) {
      assert.ok(++turns < 3000, `game ${g} does not finish`);
      applyMove(s, s.turn, chooseMove(s, s.turn), rng);
      const all = [...s.deck, ...s.discard, ...s.players.flatMap((p) =>
        [...p.hand, ...p.body.flatMap((b) => [b.module, ...b.attached])])];
      assert.equal(all.length, total);
      assert.equal(new Set(all.map((c) => c.id)).size, total);
    }
    lengths.push(turns);
  }
  lengths.sort((a, b) => a - b);
  console.log(`turns: median ${lengths[150]}, max ${lengths.at(-1)}`);
});
