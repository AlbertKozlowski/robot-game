import test from 'node:test';
import assert from 'node:assert/strict';
import { HostRoom } from '../src/net.js';
import { newGame } from '../src/engine.js';
import { commentCount } from '../src/i18n.js';

test('bots use every line of a mood before repeating one', () => {
  const room = new HostRoom({ name: 'A', onUpdate() {}, onError() {} });
  room.seats.push({ name: 'B', bot: true, online: true });
  room.state = newGame(['A', 'B']);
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
