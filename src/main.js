import { movesForCard, slotStatus, healthyCount, GOAL } from './engine.js';
import { commentText, getLang, label, logText, setLang, t } from './i18n.js';
import { GuestRoom, HostRoom } from './net.js';
import { flag, icon, silhouette } from './art.js';
import { BAYS, bayStyle, cardFace, h, partFace } from './cards.js';
import { openRules } from './rules.js';
import { VERSION } from './version.js';
import { isMuted, playSound, setMuted } from './sound.js';

const app = document.getElementById('app');
const toastBox = document.getElementById('toast');

let room = null;
let data = null; // last { code, isHost, tv, seats, view }
let busy = false;
let ui = {}; // { card, from, swap:Set|null }
let bubble = null; // bot comment currently shown: { id, player, mood, line }
let bubbleTimer;
let bannerHidden = false; // the player closed the win banner to look at the table
let fx = null; // event to animate during the current render only


let toastTimer;
function toast(message) {
  const text = t(message);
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
  cancelDrag?.();
  room = data = null;
  wakeLock?.release();
  wakeLock = null;
  ui = {};
  busy = false;
  history.replaceState(null, '', location.pathname + location.search);
  if (message) toast(message);
  render();
}

async function enter(name, code) {
  if (busy) return;
  name = name.trim();
  if (!name) return toast('err_name');
  if (code !== null && code.length !== 5) return toast('err_code');
  localStorage.setItem('name', name);
  busy = true;
  render();
  const handlers = {
    name,
    onError: toast,
    onUpdate(update) {
      const before = data?.view;
      data = update;
      // Keep the selected card when only a comment or a connection changed.
      if (before?.event.seq !== update.view?.event.seq) {
        ui = {};
        cancelDrag?.();
      }
      keepAwake();
      showComment(update);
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
    if (room === current) leave(e.text ?? e.message);
  }
}

function showComment({ speech, view }) {
  if (!view || !speech) bubble = null;
  else if (speech.id !== bubble?.id) {
    bubble = { ...speech, visible: true, fresh: true };
    if (!data.tv) playSound('chat', 0.3);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      if (bubble) bubble.visible = false;
      document.querySelector('.bubble')?.remove();
    }, 6500);
  }
}

/** Plays sounds for whatever changed and returns the event to animate, if any. */
function react(before, now) {
  if (!now) return null;
  if (now.winner === null) bannerHidden = false;
  const { event } = now;
  const fresh = before ? before.event.seq !== event.seq : event.type === 'start';
  if (!fresh) return null;
  if (!data.tv) playSound(event.type); // the TV plays the sounds of the table
  if (now.winner !== null) {
    playSound(now.winner === now.me ? 'win' : 'lose', 0.7);
    if (!data.tv) playSound('fireworks', 1);
  }
  else if (now.turn === now.me && before?.turn !== now.me) playSound('turn', 0.55);
  return event;
}

// A locked phone drops its connection, so keep the screen on while in a room.
let wakeLock = null;
async function keepAwake() {
  if (!data || document.hidden || !navigator.wakeLock || (wakeLock && !wakeLock.released)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    if (!data) wakeLock.release();
  } catch { /* not allowed, for example in battery saver */ }
}
document.addEventListener('visibilitychange', keepAwake);

// ---- Screens ----

function render() {
  app.replaceChildren(...(data?.view ? gameScreen() : data ? lobbyScreen() : homeScreen()));
  // Every move redraws the screen; without this the bubble would pop up again each time.
  if (bubble) bubble.fresh = false;
}

function languagePicker() {
  return h('div', { class: 'row lang', role: 'group', 'aria-labelledby': 'lang-title' },
    h('span', { id: 'lang-title' }, `${t('language')}:`),
    [['en', 'English'], ['pl', 'Polski']].map(([code, name]) => h('button', {
      type: 'button', lang: code, 'aria-label': name, title: name, 'aria-pressed': String(getLang() === code),
      onclick: () => { setLang(code); render(); },
    }, flag(code))));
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
    h('p', {}, t('tagline')),
    h('label', { for: 'name' }, t('yourName')), name,
    h('form', { onsubmit: join },
      h('label', { for: 'code' }, t('roomCode')),
      h('div', { class: 'row' }, code,
        h('button', { class: invited ? 'primary' : '', disabled: busy }, t('join')))),
    h('button', {
      class: invited ? '' : 'primary', disabled: busy, onclick: () => enter(name.value, null),
    }, busy ? t('connecting') : t('createRoom')),
    rulesButton(), languagePicker())];
}

function lobbyScreen() {
  const link = `${location.origin}${location.pathname}${location.search}#${data.code}`;
  const copy = () => navigator.clipboard.writeText(link)
    .then(() => toast('linkCopied'), () => prompt(t('copyThis'), link));
  return [h('main', { class: 'panel' },
    h('h1', {}, t('room'), ' ', h('span', { class: 'code' }, data.code)),
    h('button', { onclick: copy }, t('copyLink')),
    h('ul', { class: 'seats' }, data.seats.map((s, i) => h('li', {},
      h('span', {}, s.name, i === 0 && !data.tv ? ` ${t('isHost')}` : ''),
      data.isHost && i > 0 &&
        h('button', { onclick: () => room.removeSeat(i), 'aria-label': t('removeName', { name: s.name }) }, t('remove'))))),
    data.isHost
      ? h('div', { class: 'row' },
        h('button', { onclick: () => room.addBot(), disabled: data.seats.length >= 6 }, t('addBot')),
        h('button', { class: 'primary', onclick: () => room.start(), disabled: data.seats.length < 2 },
          t('startGame')))
      : h('p', {}, t(data.tv ? 'waitingForTv' : 'waitingForHost')),
    languagePicker(),
    h('div', { class: 'row' }, rulesButton(), h('button', { onclick: () => leave() }, t('leave'))))];
}

function soundButton() {
  return h('button', {
    'aria-pressed': String(!isMuted()),
    onclick: () => { setMuted(!isMuted()); playSound('select'); render(); },
  }, t(isMuted() ? 'soundOff' : 'soundOn'));
}

const rulesButton = () => h('button', { onclick: openRules }, t('rules'));

const selectedCard = () => data.view.hand.find((c) => c.id === ui.card);

function gameScreen() {
  const v = data.view;
  const card = selectedCard();
  const moves = card ? movesForCard(v, v.me, card) : [];
  const order = v.players.map((_, i) => (v.me + 1 + i) % v.players.length).filter((i) => i !== v.me);
  return [
    h('header', { class: 'bar' },
      h('strong', {}, 'Botch!'),
      h('span', {}, t('piles', { deck: v.deckCount, scrap: v.discardCount })),
      h('span', { class: 'row' }, soundButton(), rulesButton(),
        h('button', { onclick: () => confirm(t('leaveConfirm')) && leave() }, t('leave')))),
    h('section', { class: 'rivals' }, order.map((i) => robot(i, moves))),
    h('section', { class: 'mine' }, robot(v.me, moves),
      h('div', { class: 'desk' }, controls(card, moves), hand())),
    h('ol', { class: 'log', 'aria-label': t('gameLog') },
      [...v.log].reverse().map(logLine)),
    ...(v.winner !== null && !bannerHidden ? [winBanner()] : []),
  ];
}

function logLine(entry) {
  if (entry.key !== 'say') return h('li', {}, logText(entry));
  return h('li', { class: 'say' }, h('b', {}, `${entry.p}:`), ' ', commentText(entry));
}

const winButtons = () => (data.isHost
  ? h('span', { class: 'row' },
    h('button', { class: 'primary', onclick: () => room.start() }, t('playAgain')),
    h('button', { onclick: () => room.toLobby() }, t('backToRoom')))
  : h('span', {}, t(data.tv ? 'tvCanRestart' : 'hostCanRestart')));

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
      h('h2', { id: 'win-title' }, mine ? t('youWin') : t('nameWins', { name })),
      h('p', {}, t(mine ? 'yourRobotRuns' : 'theirRobotRuns')),
      bubble && h('blockquote', {}, h('b', {}, `${v.players[bubble.player].name}:`), ' ', commentText(bubble)),
      winButtons(),
      h('button', { class: 'quiet', onclick: () => { bannerHidden = true; render(); } }, t('lookAtTable'))));
}

function robot(i, moves) {
  const v = data.view;
  const p = v.players[i];
  const seat = data.seats[i];
  const active = v.winner === null && v.turn === i;
  return h('article', { class: `robot${active ? ' active' : ''}${v.winner === i ? ' winner' : ''}` },
    h('h2', {}, i === v.me ? `${p.name} ${t('isYou')}` : p.name,
      seat && !seat.online && h('small', {}, ` ${t('away')}`)),
    h('p', { class: 'meta' },
      `${t('working', { n: healthyCount(p.body), goal: GOAL, cards: p.handCount })}${active ? ` · ${t('playingNow')}` : ''}`),
    bubble?.visible && bubble.player === i && h('p', { class: `bubble${bubble.fresh ? ' fresh' : ''}` }, commentText(bubble)),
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
      'aria-label': t('emptyBay', { part: t(color) }), title: t(color),
    }, icon(color), h('span', { class: 'title' }, t(color)));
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
    'aria-label': `${t(color)}, ${t(`status_${status}`)}`,
    title: `${t(color)}: ${t(`status_${status}`)}`,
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
      h('strong', {}, v.winner === v.me ? t('youWin') : t('nameWins', { name: v.players[v.winner].name })),
      bannerHidden && winButtons());
  }
  if (v.turn !== v.me)
    return h('div', { class: 'controls' }, h('span', {}, t('namePlaying', { name: v.players[v.turn].name })));

  if (ui.swap) {
    return h('div', { class: 'controls' },
      h('span', {}, t('selectDiscard')),
      h('span', { class: 'row' },
        h('button', {
          class: 'primary', disabled: !ui.swap.size,
          onclick: () => play({ type: 'discard', cardIds: [...ui.swap] }),
        }, t('swapN', { n: ui.swap.size })),
        h('button', { onclick: () => { ui = {}; render(); } }, t('cancel'))));
  }
  const swap = h('button', { onclick: () => { ui = { swap: new Set() }; render(); } }, t('swapCards'));
  if (!card) {
    return h('div', { class: 'controls' },
      h('strong', {}, t(v.extra ? 'turboAgain' : 'yourTurn')), swap);
  }
  if (!moves.length)
    return h('div', { class: 'controls' }, h('span', {}, t('cannotPlay')), swap);

  const direct = moves.length === 1 && !moves[0].slot && !moves[0].scrap && moves[0];
  // Identical modules in the scrap pile are interchangeable: offer one per colour.
  const scrap = new Map(moves.filter((m) => m.scrap)
    .map((m) => [label(v.discard.find((c) => c.id === m.scrap)), m]));
  return h('div', { class: 'controls' },
    h('span', {}, t(`hint_${card.action ?? card.kind}`)),
    h('span', { class: 'row' },
      direct && h('button', { class: 'primary', onclick: () => play(direct) }, t('play')),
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
      title: t(`hint_${c.action ?? c.kind}`),
    }, cardFace(c));
  }));
}

// ---- Dragging cards onto the board (mouse, pen and touch) ----

let dragged = false; // swallows the click that follows a drag
let cancelDrag = null; // ends the drag in progress without playing the card

const ENDINGS = ['pointerup', 'pointercancel', 'lostpointercapture'];

function startDrag(down, card) {
  if (down.button !== 0) return;
  const source = down.currentTarget;
  const box = source.getBoundingClientRect();
  let ghost = null;
  cancelDrag?.();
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
      // A touch belongs to the card it started on, and render() removes that card. Without this
      // some phones never report the end of the touch, and the ghost would stay on the screen.
      try { app.setPointerCapture(down.pointerId); } catch { /* the touch has just ended */ }
      playSound('select');
      ui = { card: card.id };
      render();
    }
    ghost.style.left = `${e.clientX - (down.clientX - box.left)}px`;
    ghost.style.top = `${e.clientY - (down.clientY - box.top)}px`;
  };
  const finish = () => {
    for (const type of ENDINGS) removeEventListener(type, stop);
    removeEventListener('pointermove', move);
    removeEventListener('blur', finish);
    document.removeEventListener('visibilitychange', finish);
    cancelDrag = null;
    ghost?.remove();
    if (ghost) setTimeout(() => { dragged = false; });
  };
  const stop = (e) => {
    if (e.pointerId !== down.pointerId) return;
    // The card itself loses the touch when `app` takes it over; that is not the end of the drag.
    if (e.type === 'lostpointercapture' && e.target !== app) return;
    finish();
    if (ghost && e.type === 'pointerup') dropAt(e.clientX, e.clientY);
  };
  cancelDrag = finish;
  for (const type of ENDINGS) addEventListener(type, stop);
  addEventListener('pointermove', move);
  addEventListener('blur', finish);
  document.addEventListener('visibilitychange', finish);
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

document.getElementById('version').textContent = `v${VERSION}`;
render();
