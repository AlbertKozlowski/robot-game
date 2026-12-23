// DOM building blocks shared by the game board and the illustrated rules.
import { label, NAMES } from './engine.js';
import { gear, icon } from './art.js';

/** Tiny DOM builder. Strings become text nodes, so player names cannot inject HTML. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

const KIND = { module: 'Part', fault: 'Fault', patch: 'Patch', action: 'Action' };
export const STATUS = { ok: 'working', faulty: 'faulty', shielded: 'patched', locked: 'armoured' };

export function cardFace(card) {
  const main = card.kind === 'fault' || card.kind === 'patch' ? card.kind : card.color ?? card.action;
  return [
    h('span', { class: 'kind' }, KIND[card.kind]),
    card.kind === 'module' && gear(),
    h('span', { class: 'art' }, icon(main)),
    h('span', { class: 'title' }, label(card)),
    main !== card.color && card.color && h('span', { class: 'mini' }, icon(card.color)),
  ];
}

/** Contents of a mounted part: gear, picture, name and whatever is attached to it. */
export const partFace = ({ module, attached }) => [
  gear(),
  icon(module.color),
  h('span', { class: 'title' }, NAMES[module.color]),
  h('span', { class: 'attached' }, attached.map((c) =>
    h('span', { class: `chip c-${c.color}` }, icon(c.kind)))),
];

// Where each part sits on the robot, in silhouette coordinates (360x296).
export const BAYS = {
  sensors: [118, 14, 84, 76],
  cpu: [72, 104, 84, 84],
  power: [164, 104, 84, 84],
  drive: [90, 206, 140, 80],
  uni: [270, 34, 82, 82],
};

export function bayStyle(color) {
  const [x, y, w, height] = BAYS[color];
  return `left:${x / 3.6}%;top:${y / 2.96}%;width:${w / 3.6}%;height:${height / 2.96}%`;
}
