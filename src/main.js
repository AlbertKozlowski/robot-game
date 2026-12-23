import { label, movesForCard, NAMES, slotStatus, healthyCount, GOAL } from './engine.js';
import { GuestRoom, HostRoom } from './net.js';
import { icon, silhouette } from './art.js';
import { BAYS, bayStyle, cardFace, h, partFace, STATUS } from './cards.js';
import { openRules } from './rules.js';
import { isMuted, playSound, setMuted } from './sound.js';

const app = document.getElementById('app');
const toastBox = document.getElementById('toast');

let room = null;
let data = null; // last { code, isHost, seats, view }
let busy = false;
let ui = {}; // { card, from, swap:Set|null }
let bannerHidden = false; // the player closed the win banner to look at the table
let fx = null; // event to animate during the current render only


const HINT = {
  module: 'Put it on your robot: drag it to the glowing outline or click there.',
  fault: "Choose an opponent's part.",
  patch: 'Choose one of your parts.',
  magnet: 'Choose a part to take from an opponent.',
  surge: "Choose your faulty part, then an opponent's part.",
  scrapyard: 'Choose a part from the scrap.',
  storm: 'Every part with a single patch loses it, including yours.',
  turbo: 'Draw up to 4 cards and go again.',
};

let toastTimer;
function toast(text) {
  toastBox.textContent = text;
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('show'), 3500);
}

// ---- Room lifecycle ----

addEventListener('pagehide', () => room?.close());

const roomFromUrl = () => location.hash.slice(1).toUpperCase().replace(/[^A-Z0-9]/g, '');

function leave(message) {
  room?.close();
  room = data = null;
  ui = {};
  busy = false;
  history.replaceState(null, '', location.pathname + location.search);
  if (message) toast(message);
  render();
}

async function enter(name, code) {
  if (busy) return;
  name = name.trim();
  if (!name) return toast('Enter your name');
  if (code !== null && code.length !== 5) return toast('A room code has 5 characters');
  localStorage.setItem('name', name);
  busy = true;
  render();
  const handlers = {
    name,
    onError: toast,
    onUpdate(update) {
      const before = data?.view;
      data = update;
      ui = {};
      fx = react(before, update.view);
      render();
      fx = null;
    },
  };
  const current = code === null
    ? new HostRoom(handlers)
    : new GuestRoom({ ...handlers, code, onClosed: (text) => room === current && leave(text) });
  room = current;
  try {
    await current.open();
    busy = false;
    if (code !== null) history.replaceState(null, '', `#${code}`);
    render();
  } catch (e) {
    if (room === current) leave(e.message);
  }
}

/** Plays sounds for whatever changed and returns the event to animate, if any. */
function react(before, now) {
  if (!now) return null;
  if (now.winner === null) bannerHidden = false;
  const { event } = now;
  const fresh = before ? before.event.seq !== event.seq : event.type === 'start';
  if (!fresh) return null;
  playSound(event.type);
  if (now.winner !== null) {
    playSound(now.winner === now.me ? 'win' : 'lose', 0.7);
    playSound('fireworks', 1);
  }
  else if (now.turn === now.me && before?.turn !== now.me) playSound('turn', 0.55);
  return event;
}

// ---- Screens ----

function render() {
  app.replaceChildren(...(data?.view ? gameScreen() : data ? lobbyScreen() : homeScreen()));
}

function homeScreen() {
  const invited = roomFromUrl();
  const name = h('input', {
    id: 'name', maxlength: 16, autocomplete: 'nickname', value: localStorage.getItem('name') ?? '',
  });
  const code = h('input', { id: 'code', maxlength: 5, autocomplete: 'off', class: 'code', value: invited });
  const join = (e) => {
    e.preventDefault();
    enter(name.value, code.value.trim().toUpperCase());
  };
  return [h('main', { class: 'panel' },
    h('h1', {}, 'Botch!'),
    h('p', {}, 'Build a robot from four working parts before anyone else does. 2–6 players.'),
    h('label', { for: 'name' }, 'Your name'), name,
    h('form', { onsubmit: join },
      h('label', { for: 'code' }, 'Room code'),
      h('div', { class: 'row' }, code,
        h('button', { class: invited ? 'primary' : '', disabled: busy }, 'Join'))),
    h('button', {
      class: invited ? '' : 'primary', disabled: busy, onclick: () => enter(name.value, null),
    }, busy ? 'Connecting…' : 'Create a new room'),
    rulesButton())];
}

function lobbyScreen() {
  const link = `${location.origin}${location.pathname}${location.search}#${data.code}`;
  const copy = () => navigator.clipboard.writeText(link)
    .then(() => toast('Link copied'), () => prompt('Copy this link:', link));
  return [h('main', { class: 'panel' },
    h('h1', {}, 'Room ', h('span', { class: 'code' }, data.code)),
    h('button', { onclick: copy }, 'Copy invite link'),
    h('ul', { class: 'seats' }, data.seats.map((s, i) => h('li', {},
      h('span', {}, s.name, i === 0 ? ' (host)' : ''),
      data.isHost && i > 0 &&
        h('button', { onclick: () => room.removeSeat(i), 'aria-label': `Remove ${s.name}` }, 'Remove')))),
    data.isHost
      ? h('div', { class: 'row' },
        h('button', { onclick: () => room.addBot(), disabled: data.seats.length >= 6 }, 'Add a bot'),
        h('button', { class: 'primary', onclick: () => room.start(), disabled: data.seats.length < 2 },
          'Start game'))
      : h('p', {}, 'Waiting for the host to start the game.'),
    h('div', { class: 'row' }, rulesButton(), h('button', { onclick: () => leave() }, 'Leave')))];
}

function soundButton() {
  return h('button', {
    'aria-pressed': String(!isMuted()),
    onclick: () => { setMuted(!isMuted()); playSound('select'); render(); },
  }, isMuted() ? 'Sound: off' : 'Sound: on');
}

const rulesButton = () => h('button', { onclick: openRules }, 'Rules');

const selectedCard = () => data.view.hand.find((c) => c.id === ui.card);

function gameScreen() {
  const v = data.view;
  const card = selectedCard();
  const moves = card ? movesForCard(v, v.me, card) : [];
  const order = v.players.map((_, i) => (v.me + 1 + i) % v.players.length).filter((i) => i !== v.me);
  return [
    h('header', { class: 'bar' },
      h('strong', {}, 'Botch!'),
      h('span', {}, `Deck ${v.deckCount} · Scrap ${v.discardCount}`),
      h('span', { class: 'row' }, soundButton(), rulesButton(),
        h('button', { onclick: () => confirm('Leave the game?') && leave() }, 'Leave'))),
    h('section', { class: 'rivals' }, order.map((i) => robot(i, moves))),
    h('section', { class: 'mine' }, robot(v.me, moves),
      h('div', { class: 'desk' }, controls(card, moves), hand())),
    h('ol', { class: 'log', 'aria-label': 'Game log' },
      [...v.log].reverse().map((t) => h('li', {}, t))),
    ...(v.winner !== null && !bannerHidden ? [winBanner()] : []),
  ];
}

const winButtons = () => (data.isHost
  ? h('span', { class: 'row' },
    h('button', { class: 'primary', onclick: () => room.start() }, 'Play again'),
    h('button', { onclick: () => room.toLobby() }, 'Back to room'))
  : h('span', {}, 'The host can start another game.'));

// Firework positions (% of the screen) and start delays in seconds
const BURSTS = [
  [14, 20, 0], [84, 16, 0.5], [50, 10, 1], [10, 62, 1.4], [90, 58, 0.9], [28, 86, 1.8], [72, 88, 0.3],
];

function fireworks() {
  return h('div', { class: 'fireworks', 'aria-hidden': 'true' }, BURSTS.map(([x, y, delay], i) =>
    h('div', { class: 'burst', style: `left:${x}%;top:${y}%;--delay:${delay}s` },
      h('span', { class: 'bang' }, i % 2 ? '🎇' : '🎆'),
      Array.from({ length: 8 }, (_, k) =>
        h('span', { class: 'spark', style: `--angle:${k * 45}deg` }, ['✨', '⭐', '🎉'][(i + k) % 3])))));
}

function winBanner() {
  const v = data.view;
  const { name } = v.players[v.winner];
  const mine = v.winner === v.me;
  // Right after the winning move, wait for the last part to drop into place.
  return h('div', { class: `win${fx ? ' fresh' : ''}`, role: 'dialog', 'aria-labelledby': 'win-title' },
    fireworks(),
    h('div', { class: 'win-card' },
      h('div', { class: 'trophy', 'aria-hidden': 'true' }, '🏆'),
      h('h2', { id: 'win-title' }, mine ? 'You win!' : `${name} wins!`),
      h('p', {}, mine ? 'Your robot is up and running.' : 'Their robot is up and running.'),
      winButtons(),
      h('button', { class: 'quiet', onclick: () => { bannerHidden = true; render(); } }, 'Look at the table')));
}

function robot(i, moves) {
  const v = data.view;
  const p = v.players[i];
  const seat = data.seats[i];
  const active = v.winner === null && v.turn === i;
  return h('article', { class: `robot${active ? ' active' : ''}${v.winner === i ? ' winner' : ''}` },
    h('h2', {}, i === v.me ? `${p.name} (you)` : p.name,
      seat && !seat.online && h('small', {}, ' disconnected, bot is playing')),
    h('p', { class: 'meta' },
      `Working: ${healthyCount(p.body)}/${GOAL} · Cards: ${p.handCount}${active ? ' · Playing now' : ''}`),
    h('div', { class: 'body', 'data-player': i }, silhouette(),
      Object.keys(BAYS).map((color) => bay(i, color, moves))));
}

/** One mounting place on the silhouette: either an installed part or its empty outline. */
function bay(i, color, moves) {
  const v = data.view;
  const slot = v.players[i].body.find((s) => s.module.color === color);
  const style = bayStyle(color);
  const hit = fx?.player === i && fx.color === color ? ` fx-${fx.type}` : '';

  if (!slot) {
    const install = i === v.me && moves.find((m) => colorInstalled(m) === color);
    return h('button', {
      class: `slot vacant c-${color}${install ? ' target' : ''}${hit}`,
      style, disabled: !install, onclick: () => play(install),
      'aria-label': `${NAMES[color]}, empty`, title: NAMES[color],
    }, icon(color), h('span', { class: 'title' }, NAMES[color]));
  }

  const id = slot.module.id;
  const status = slotStatus(slot);
  const needsSource = moves.some((m) => m.from) && !ui.from;
  const isSource = i === v.me && moves.some((m) => m.from === id);
  const target = !needsSource &&
    moves.find((m) => m.player === i && m.slot === id && (!m.from || m.from === ui.from));
  return h('button', {
    class: `slot part c-${color} s-${status}${target || (isSource && needsSource) ? ' target' : ''}${ui.from === id ? ' chosen' : ''}${hit}`,
    style,
    disabled: !target && !isSource,
    onclick: isSource
      ? () => { playSound('select'); ui.from = id; render(); }
      : () => target && play(target),
    'aria-label': `${NAMES[color]}, ${STATUS[status]}`,
    title: `${NAMES[color]}: ${STATUS[status]}`,
  },
  partFace(slot));
}

/** The part a move would mount on my robot from hand or scrap (undefined for other moves). */
function colorInstalled(move) {
  if (move.slot) return undefined;
  const v = data.view;
  return (move.scrap ? v.discard.find((c) => c.id === move.scrap) : selectedCard())?.color;
}

function play(move) {
  ui = {};
  render();
  room.send(move);
}

function controls(card, moves) {
  const v = data.view;
  if (v.winner !== null) {
    return h('div', { class: 'controls' },
      h('strong', {}, v.winner === v.me ? 'You win!' : `${v.players[v.winner].name} wins.`),
      bannerHidden && winButtons());
  }
  if (v.turn !== v.me)
    return h('div', { class: 'controls' }, h('span', {}, `${v.players[v.turn].name} is playing…`));

  if (ui.swap) {
    return h('div', { class: 'controls' },
      h('span', {}, 'Select the cards you want to discard.'),
      h('span', { class: 'row' },
        h('button', {
          class: 'primary', disabled: !ui.swap.size,
          onclick: () => play({ type: 'discard', cardIds: [...ui.swap] }),
        }, `Swap (${ui.swap.size})`),
        h('button', { onclick: () => { ui = {}; render(); } }, 'Cancel')));
  }
  const swap = h('button', { onclick: () => { ui = { swap: new Set() }; render(); } }, 'Swap cards');
  if (!card) {
    return h('div', { class: 'controls' },
      h('strong', {}, v.extra ? 'Turbo! Go again.' : 'Your turn. Choose a card.'), swap);
  }
  if (!moves.length)
    return h('div', { class: 'controls' }, h('span', {}, 'This card cannot be played right now.'), swap);

  const direct = moves.length === 1 && !moves[0].slot && !moves[0].scrap && moves[0];
  // Identical modules in the scrap pile are interchangeable: offer one per colour.
  const scrap = new Map(moves.filter((m) => m.scrap)
    .map((m) => [label(v.discard.find((c) => c.id === m.scrap)), m]));
  return h('div', { class: 'controls' },
    h('span', {}, HINT[card.action ?? card.kind]),
    h('span', { class: 'row' },
      direct && h('button', { class: 'primary', onclick: () => play(direct) }, 'Play'),
      [...scrap].map(([name, m]) => h('button', { class: 'primary', onclick: () => play(m) }, name)),
      swap));
}

function hand() {
  const v = data.view;
  const myTurn = v.turn === v.me && v.winner === null;
  return h('div', { class: 'hand' }, v.hand.map((c) => {
    const on = ui.swap ? ui.swap.has(c.id) : ui.card === c.id;
    const click = () => {
      if (dragged) return;
      playSound('select');
      if (ui.swap) ui.swap[on ? 'delete' : 'add'](c.id);
      else ui = on ? {} : { card: c.id };
      render();
    };
    return h('button', {
      class: `card k-${c.kind} c-${c.color ?? 'action'}${on ? ' selected' : ''}`,
      disabled: !myTurn, 'aria-pressed': String(on), onclick: click,
      onpointerdown: (e) => !ui.swap && startDrag(e, c),
      title: HINT[c.action ?? c.kind],
    }, cardFace(c));
  }));
}

// ---- Dragging cards onto the board (mouse, pen and touch) ----

let dragged = false; // swallows the click that follows a drag

function startDrag(down, card) {
  if (down.button !== 0) return;
  const source = down.currentTarget;
  const box = source.getBoundingClientRect();
  let ghost = null;
  dragged = false;

  const move = (e) => {
    if (e.pointerId !== down.pointerId) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 8) return;
      dragged = true;
      ghost = source.cloneNode(true);
      ghost.classList.remove('selected');
      ghost.classList.add('ghost');
      ghost.style.width = `${box.width}px`;
      document.body.append(ghost);
      playSound('select');
      ui = { card: card.id };
      render();
    }
    ghost.style.left = `${e.clientX - (down.clientX - box.left)}px`;
    ghost.style.top = `${e.clientY - (down.clientY - box.top)}px`;
  };
  const stop = (e) => {
    if (e.pointerId !== down.pointerId) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', stop);
    removeEventListener('pointercancel', stop);
    ghost?.remove();
    if (!ghost) return;
    setTimeout(() => { dragged = false; });
    if (e.type === 'pointerup') dropAt(e.clientX, e.clientY);
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
}

function dropAt(x, y) {
  const under = document.elementFromPoint(x, y);
  const target = under?.closest('.slot.target');
  if (target) return target.click();
  // Parts snap into place anywhere on my robot; untargeted actions work there too.
  const card = selectedCard();
  if (!card || !under?.closest(`.body[data-player="${data.view.me}"]`)) return;
  const moves = movesForCard(data.view, data.view.me, card);
  if (moves.length === 1 && !moves[0].slot) play(moves[0]);
}

render();
