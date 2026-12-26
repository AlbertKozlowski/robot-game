// The illustrated rules, built from the same cards and parts as the game itself.
import { buildDeck, COLORS, slotStatus } from './engine.js';
import { label, t } from './i18n.js';
import { icon, silhouette } from './art.js';
import { bayStyle, cardFace, h, partFace } from './cards.js';

const dialog = document.getElementById('rules');

const module = (color) => ({ kind: 'module', color });
const fault = (color) => ({ kind: 'fault', color });
const patch = (color) => ({ kind: 'patch', color });
const action = (name) => ({ kind: 'action', action: name });

const picture = (c) => h('div', {
  class: `card k-${c.kind} c-${c.color ?? 'action'}`, role: 'img', 'aria-label': `${t(`kind_${c.kind}`)}: ${label(c)}`,
}, cardFace(c));

function part(color, attached = [], style = null) {
  const slot = { module: module(color), attached };
  const status = slotStatus(slot);
  return h('div', {
    class: `slot part c-${color} s-${status}`, style, role: 'img', 'aria-label': `${label(slot.module)}, ${t(`status_${status}`)}`,
  }, partFace(slot));
}

const scrapped = () =>
  h('div', { class: 'scrapped', role: 'img', 'aria-label': t('r_scrapPile') }, icon('scrapyard'));

/** A sentence that starts with a bold phrase; the text is stored as [bold, rest]. */
const lead = (key) => h('p', {}, h('b', {}, t(key)[0]), ' ', t(key)[1]);

const combo = (before, card, after, key) => h('li', { class: 'tile' },
  h('div', { class: 'sum' }, before, '+', picture(card), '=', after), lead(key));

const kindTile = (card, key) => h('div', { class: 'tile' }, picture(card), lead(key));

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
        h('h3', {}, t('r_goal')),
        h('p', {}, t('r_goal1')),
        h('p', {}, t('r_goal2')))),

    h('section', {},
      h('h3', {}, t('r_turn')),
      h('div', { class: 'turn' },
        h('div', { class: 'tile' }, h('div', { class: 'fan' }, picture(module('drive'))),
          lead('r_play')),
        h('span', { class: 'joint' }, t('r_or')),
        h('div', { class: 'tile' },
          h('div', { class: 'fan' }, picture(fault('power')), picture(patch('sensors'))),
          lead('r_swap')),
        h('span', { class: 'joint' }, t('r_then')),
        h('div', { class: 'tile' },
          h('div', { class: 'fan' }, picture(module('cpu')), picture(action('turbo')), picture(patch('power'))),
          lead('r_draw')))),

    h('section', {},
      h('h3', {}, t('r_cards')),
      h('div', { class: 'kinds' },
        kindTile(module('sensors'), 'r_parts'),
        kindTile(fault('sensors'), 'r_faults'),
        kindTile(patch('sensors'), 'r_patches'))),

    h('section', {},
      h('h3', {}, t('r_effects')),
      h('ul', { class: 'combos' },
        combo(part(c), fault(c), part(c, [fault(c)]), 'r_broken'),
        combo(part(c, [fault(c)]), fault(c), scrapped(), 'r_scrapped'),
        combo(part(c, [fault(c)]), patch(c), part(c), 'r_repaired'),
        combo(part(c), patch(c), part(c, [patch(c)]), 'r_patched'),
        combo(part(c, [patch(c)]), fault(c), part(c), 'r_blocked'),
        combo(part(c, [patch(c)]), patch(c), part(c, [patch(c), patch(c)]), 'r_armoured'))),

    h('section', {},
      h('h3', {}, t('r_colours')),
      h('p', {}, t('r_coloursText')),
      h('div', { class: 'match' },
        h('div', { class: 'sum' }, picture(fault('uni')), '→', part('drive')),
        h('div', { class: 'sum' }, picture(patch('power')), '→', part('uni')))),

    h('section', {},
      h('h3', {}, t('r_actions')),
      h('div', { class: 'actions' }, ['magnet', 'surge', 'scrapyard', 'storm', 'turbo'].map((name) =>
        h('div', { class: 'tile' }, picture(action(name)),
          h('p', {}, h('b', {}, `${t(name)}.`), ' ', t(`r_${name}`)))))),

    h('section', {},
      h('h3', {}, t('r_deck')),
      h('p', {}, t('r_deckText', { four: buildDeck(4).length, five: buildDeck(5).length, six: buildDeck(6).length })),
      h('div', { class: 'match' }, COLORS.map((color) =>
        h('div', { class: 'sum' }, '+', picture(module(color)))))),
  ];
}

export function openRules() {
  dialog.replaceChildren(
    h('div', { class: 'rules-head' }, h('h2', { id: 'rules-title' }, t('r_title')),
      h('button', { class: 'primary', onclick: () => dialog.close() }, t('close'))),
    h('div', { class: 'rules-body' }, content()));
  dialog.showModal();
  dialog.scrollTop = 0;
}

dialog.addEventListener('close', () => dialog.replaceChildren());
dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
