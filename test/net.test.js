import test from 'node:test';
import assert from 'node:assert/strict';
import { HostRoom } from '../src/net.js';
import { newGame } from '../src/engine.js';
import { commentCount } from '../src/i18n.js';

const saved = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)) },
});

function roomWithBot() {
  const room = new HostRoom({ name: 'A', onUpdate() {}, onError() {} });
  room.seats.push({ name: 'B', bot: true, online: true });
  room.state = newGame(['A', 'B']);
  return room;
}

test('bots use every line of a mood before repeating one', () => {
  const room = roomWithBot();
  const count = commentCount('swap');
  let last;
  for (let round = 0; round < 5; round++) {
    const lines = Array.from({ length: count }, () => {
      room.say({ player: 1, mood: 'swap' });
      return room.speech.line;
    });
    assert.equal(new Set(lines).size, count);
    assert.notEqual(lines[0], last);
    last = lines.at(-1);
  }
});

test('bots remember their lines in a new room, and survive bad saved data', () => {
  saved.clear();
  const count = commentCount('win');
  const lines = Array.from({ length: count }, () => {
    const room = roomWithBot();
    room.say({ player: 1, mood: 'win' });
    return room.speech.line;
  });
  assert.equal(new Set(lines).size, count);
  for (const bad of ['nonsense', 'null', '5', '{"win":7}', '{"win":["x"]}']) {
    saved.set('usedLines', bad);
    const room = roomWithBot();
    room.say({ player: 1, mood: 'win' });
    assert.ok(room.speech.line >= 0 && room.speech.line < count);
  }
});
