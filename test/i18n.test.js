import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyMove, newGame } from '../src/engine.js';
import { BOT_NAMES, chooseMove, pickComment } from '../src/bot.js';
import { commentCount, commentText, logText, setLang, STRINGS, t } from '../src/i18n.js';
import { VERSION } from '../src/version.js';

test('the footer version matches package.json', () => {
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(version, `${VERSION}.0`);
});

test('both languages have the same keys, list lengths and parameters', () => {
  const { en, pl } = STRINGS;
  assert.deepEqual(Object.keys(pl).sort(), Object.keys(en).sort());
  const params = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
  for (const key of Object.keys(en)) {
    assert.equal(Array.isArray(pl[key]), Array.isArray(en[key]), key);
    if (Array.isArray(en[key])) assert.equal(pl[key].length, en[key].length, key);
    else assert.deepEqual(params(pl[key]), params(en[key]), key);
  }
});

test('every log entry and bot comment has text in both languages', () => {
  const seen = new Set();
  for (let g = 0; g < 25; g++) {
    const s = newGame(['A', 'B', 'C']);
    while (s.winner === null) {
      const actor = s.turn;
      applyMove(s, actor, chooseMove(s, actor));
      const comment = pickComment(s, actor, [1, 2]);
      if (comment) {
        assert.ok([1, 2].includes(comment.player));
        seen.add(comment.mood);
      }
      for (const lang of ['en', 'pl']) {
        setLang(lang);
        const text = logText(s.log.at(-1));
        assert.ok(text && !/[{}_]|undefined/.test(text), text);
        if (comment) for (let line = 0; line < commentCount(comment.mood); line++) assert.ok(commentText({ ...comment, line }));
      }
    }
  }
  setLang('en');
  assert.ok(seen.has('win') || seen.has('lose'));
  assert.equal(new Set(BOT_NAMES).size, BOT_NAMES.length);
});

test('unknown or hostile messages do not crash the translator', () => {
  for (const m of [null, undefined, 5, {}, { key: 'nope' }, '__proto__', 'constructor']) assert.equal(typeof t(m), 'string');
});
