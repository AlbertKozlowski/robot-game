// The illustrated rules, built from the same cards and parts as the game itself.
import { label, slotStatus } from './engine.js';
import { icon, silhouette } from './art.js';
import { bayStyle, cardFace, h, partFace, STATUS } from './cards.js';

const dialog = document.getElementById('rules');

const module = (color) => ({ kind: 'module', color });
const fault = (color) => ({ kind: 'fault', color });
const patch = (color) => ({ kind: 'patch', color });
const action = (name) => ({ kind: 'action', action: name });

const KIND_NAME = { module: 'part', fault: 'fault', patch: 'patch', action: 'action' };
const picture = (c) => h('div', {
  class: `card k-${c.kind} c-${c.color ?? 'action'}`, role: 'img', 'aria-label': `${label(c)} ${KIND_NAME[c.kind]} card`,
}, cardFace(c));

function part(color, attached = [], style = null) {
  const slot = { module: module(color), attached };
  const status = slotStatus(slot);
  return h('div', {
    class: `slot part c-${color} s-${status}`, style, role: 'img', 'aria-label': `${label(slot.module)}, ${STATUS[status]}`,
  }, partFace(slot));
}

const scrapped = () =>
  h('div', { class: 'scrapped', role: 'img', 'aria-label': 'scrap pile' }, icon('scrapyard'));

const combo = (before, card, after, title, text) => h('li', { class: 'tile' },
  h('div', { class: 'sum' }, before, '+', picture(card), '=', after),
  h('p', {}, h('b', {}, title), ' ', text));

const kindTile = (card, title, text) => h('div', { class: 'tile' }, picture(card),
  h('p', {}, h('b', {}, title), ' ', text));

function content() {
  const c = 'cpu';
  return [
    h('section', { class: 'goal' },
      h('div', { class: 'tile' }, h('div', { class: 'body' }, silhouette(),
        part('sensors', [], bayStyle('sensors')),
        part('cpu', [patch('cpu')], bayStyle('cpu')),
        part('power', [], bayStyle('power')),
        part('drive', [patch('drive'), patch('uni')], bayStyle('drive')))),
      h('div', {},
        h('h3', {}, 'Build a robot with four working parts'),
        h('p', {}, 'The first player to do it wins. Every part must be a different type, and any four of the five types will do.'),
        h('p', {}, 'Patched and armoured parts count as working. Faulty parts do not.'))),

    h('section', {},
      h('h3', {}, 'On your turn'),
      h('div', { class: 'turn' },
        h('div', { class: 'tile' }, h('div', { class: 'fan' }, picture(module('drive'))),
          h('p', {}, h('b', {}, 'Play one card.'), ' Drag it to its target, or click the card and then the target.')),
        h('span', { class: 'joint' }, 'or'),
        h('div', { class: 'tile' },
          h('div', { class: 'fan' }, picture(fault('power')), picture(patch('sensors'))),
          h('p', {}, h('b', {}, 'Swap cards.'), ' Discard one or more cards you do not want.')),
        h('span', { class: 'joint' }, 'then'),
        h('div', { class: 'tile' },
          h('div', { class: 'fan' }, picture(module('cpu')), picture(action('turbo')), picture(patch('power'))),
          h('p', {}, h('b', {}, 'Draw back to three.'), ' This happens by itself, and the next player goes.')))),

    h('section', {},
      h('h3', {}, 'The cards'),
      h('div', { class: 'kinds' },
        kindTile(module('sensors'), 'Parts', 'go on your own robot. Look for the gear in the corner.'),
        kindTile(fault('sensors'), 'Faults', 'go on opponents’ parts to break them.'),
        kindTile(patch('sensors'), 'Patches', 'go on your own parts to repair or protect them.'))),

    h('section', {},
      h('h3', {}, 'What faults and patches do'),
      h('ul', { class: 'combos' },
        combo(part(c), fault(c), part(c, [fault(c)]), 'Broken.', 'The part stops counting until it is repaired.'),
        combo(part(c, [fault(c)]), fault(c), scrapped(), 'Scrapped.', 'A second fault destroys the part.'),
        combo(part(c, [fault(c)]), patch(c), part(c), 'Repaired.', 'The patch removes the fault, and both are discarded.'),
        combo(part(c), patch(c), part(c, [patch(c)]), 'Patched.', 'The part is protected from one fault.'),
        combo(part(c, [patch(c)]), fault(c), part(c), 'Blocked.', 'The patch takes the hit, and both are discarded.'),
        combo(part(c, [patch(c)]), patch(c), part(c, [patch(c), patch(c)]), 'Armoured.', 'Nothing can break or steal this part any more.'))),

    h('section', {},
      h('h3', {}, 'Colours must match'),
      h('p', {}, 'A fault or patch only works on a part of its own colour. Universal cards are the exception: they work on every colour, and every colour works on a Universal part.'),
      h('div', { class: 'match' },
        h('div', { class: 'sum' }, picture(fault('uni')), '→', part('drive')),
        h('div', { class: 'sum' }, picture(patch('power')), '→', part('uni')))),

    h('section', {},
      h('h3', {}, 'Action cards'),
      h('div', { class: 'actions' }, [
        ['magnet', 'Take a part you do not have from an opponent, along with any fault or patch on it. Armoured parts are safe.'],
        ['surge', 'Move a fault from your own part to an opponent’s matching part. It works like playing a fault there.'],
        ['scrapyard', 'Take any part you do not have from the scrap pile and put it on your robot.'],
        ['storm', 'Every part with a single patch loses it, on all robots, including yours. Armour holds.'],
        ['turbo', 'Draw up to four cards, then take another turn straight away.'],
      ].map(([name, text]) => h('div', { class: 'tile' }, picture(action(name)),
        h('p', {}, h('b', {}, `${label(action(name))}.`), ' ', text))))),
  ];
}

export function openRules() {
  dialog.replaceChildren(
    h('div', { class: 'rules-head' }, h('h2', { id: 'rules-title' }, 'How to play'),
      h('button', { class: 'primary', onclick: () => dialog.close() }, 'Close')),
    h('div', { class: 'rules-body' }, content()));
  dialog.showModal();
  dialog.scrollTop = 0;
}

dialog.addEventListener('close', () => dialog.replaceChildren());
dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
