// The shared screen: hosts the room, shows the table, and never shows anybody's cards.
import './polyfills.js';
import qrcode from 'qrcode-generator';
import { GOAL, healthyCount, MAX_PLAYERS, slotStatus } from '../../src/engine.js';
import { commentText, getLang, logText, setLang, t } from '../../src/i18n.js';
import { HostRoom } from '../../src/net.js';
import { flag, icon, silhouette } from '../../src/art.js';
import { BAYS, bayStyle, h, partFace } from '../../src/cards.js';
import { isMuted, playSound, setMuted } from '../../src/sound.js';
import { listenToRemote, restoreFocus } from './remote.js';
import { holdScreensaver, platformBack } from './webos.js';

// Phones play on the website. For development: ?join=http://192.168.0.10:8080/
const JOIN_URL = new URLSearchParams(location.search).get('join') ?? 'https://albertkozlowski.github.io/robot-game/';
const IDLE_LIMIT = 10 * 60 * 1000; // with no move for this long, let the screensaver start
const OPEN_TIMEOUT = 20000;

const app = document.getElementById('app');
const toastBox = document.getElementById('toast');

let room = null;
let data = null; // last { code, seats, speech, view }
let problem = null; // text key shown when the room could not be opened
let menu = false;
let bubble = null;
let bubbleTimer;
let toastTimer;
let fx = null; // event to animate during the current render only
let lastMove = 0;

function toast(message) {
  toastBox.textContent = t(message);
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('show'), 4000);
}

// ---- Room ----

async function openRoom() {
  room?.close();
  data = problem = null;
  menu = false;
  const current = new HostRoom({
    tv: true,
    // A running game does not need the room server, so do not cover the table with its errors.
    onError: (message) => (message === 'err_server' && data?.view) || toast(message),
    onUpdate: (update) => room === current && show(update),
  });
  room = current;
  render();
  let timer;
  try {
    await Promise.race([
      current.open(),
      new Promise((_, reject) => { timer = setTimeout(() => reject({ text: 'err_server' }), OPEN_TIMEOUT); }),
    ]);
  } catch (e) {
    if (room !== current) return;
    current.close();
    data = null;
    problem = e.text ?? 'err_server';
    render();
  } finally {
    clearTimeout(timer);
  }
}

function show(update) {
  const before = data?.view;
  const now = update.view;
  data = update;
  if (!now) menu = false;
  else if (!before || before.event.seq !== now.event.seq) {
    lastMove = Date.now();
    fx = now.event;
    playSound(fx.type);
    if (now.winner !== null) {
      menu = false;
      playSound('win', 0.7);
      playSound('fireworks', 1);
    }
  }
  showComment(update);
  render();
  fx = null;
}

function showComment({ speech, view }) {
  if (!view || !speech) bubble = null;
  else if (speech.id !== bubble?.id) {
    bubble = { ...speech, visible: true, fresh: true };
    playSound('chat', 0.3);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      if (bubble) bubble.visible = false;
      document.querySelector('.bubble')?.remove();
    }, 6500);
  }
}

// ---- Screens ----

function render() {
  const screen = problem ? problemScreen() : !data ? loadingScreen() : data.view ? tableScreen() : lobbyScreen();
  app.replaceChildren(...screen.filter(Boolean));
  // Every move redraws the screen; without this the bubble would pop up again each time.
  if (bubble) bubble.fresh = false;
  restoreFocus();
}

/** `key` lets the highlight stay on the same button when the screen is rebuilt. */
const button = (key, text, onclick, props = {}) =>
  h('button', { 'data-key': key, onclick: () => { playSound('select'); onclick(); }, ...props }, text);

const soundButton = () => button('sound', t(isMuted() ? 'soundOff' : 'soundOn'), () => { setMuted(!isMuted()); render(); });

const languageButtons = () => [['en', 'English'], ['pl', 'Polski']].map(([code, name]) =>
  button(`lang-${code}`, [flag(code), h('span', {}, name)], () => { setLang(code); render(); },
    { class: 'lang', lang: code, 'aria-pressed': String(getLang() === code) }));

const loadingScreen = () => [h('main', { class: 'message' },
  h('h1', {}, 'Botch!'), h('div', { class: 'spinner' }, icon('uni')), h('p', {}, t('connecting')))];

const problemScreen = () => [h('main', { class: 'message' },
  h('h1', {}, 'Botch!'), h('p', { class: 'big' }, t(problem)), h('p', {}, t('tv_noInternet')),
  h('div', { class: 'buttons' },
    button('retry', t('tv_retry'), openRoom, { class: 'primary' }),
    button('exit', t('tv_exit'), platformBack)))];

function qrPicture(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let path = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  const box = h('div', { class: 'qr', role: 'img', 'aria-label': text });
  box.innerHTML = `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path d="${path}"/></svg>`;
  return box;
}

function lobbyScreen() {
  const { code, seats } = data;
  const lastBot = seats.map((s) => s.bot).lastIndexOf(true);
  const ready = seats.length >= 2;
  return [h('main', { class: 'lobby' },
    h('section', { class: 'invite' },
      h('h2', {}, t('tv_scan')),
      qrPicture(`${JOIN_URL}#${code}`),
      h('p', {}, t('tv_or', { url: JOIN_URL.replace(/^https?:\/\/|\/$/g, '') })),
      h('p', { class: 'code' }, code)),
    h('section', { class: 'people' },
      h('h1', {}, 'Botch!'),
      h('p', {}, t('tagline')),
      h('h2', {}, t('tv_players', { n: seats.length })),
      h('ul', { class: 'seats' }, Array.from({ length: MAX_PLAYERS }, (_, i) =>
        h('li', { class: seats[i] ? '' : 'free' }, seats[i]?.name ?? '·'))),
      h('p', { class: 'hint' }, t(ready ? 'tv_ready' : seats.length ? 'tv_need' : 'tv_empty')),
      h('div', { class: 'buttons' },
        button('start', t('startGame'), () => room.start(), { class: 'primary', disabled: !ready }),
        button('bot', t('addBot'), () => room.addBot(), { disabled: seats.length >= MAX_PLAYERS }),
        button('unbot', t('tv_removeBot'), () => room.removeSeat(lastBot), { disabled: lastBot < 0 })),
      h('div', { class: 'buttons small' }, soundButton(), languageButtons())))];
}

function tableScreen() {
  const v = data.view;
  const news = v.log.filter((e) => e.key !== 'say').slice(-3).reverse();
  return [
    h('header', { class: 'bar' },
      h('strong', {}, 'Botch!'),
      h('span', { class: 'now' }, v.winner === null ? t('namePlaying', { name: v.players[v.turn].name }) : ''),
      h('span', {}, t('piles', { deck: v.deckCount, scrap: v.discardCount })),
      button('menu', t('tv_menu'), openMenu)),
    h('section', { class: `robots n${v.players.length}` }, v.players.map((_, i) => robot(i))),
    h('ol', { class: 'log', 'aria-label': t('gameLog') }, news.map((e) => h('li', {}, logText(e)))),
    menu ? menuScreen() : v.winner !== null && winScreen(),
  ];
}

function robot(i) {
  const v = data.view;
  const p = v.players[i];
  const away = !data.seats[i]?.online;
  const active = v.winner === null && v.turn === i;
  return h('article', { class: `robot${active ? ' active' : ''}${v.winner === i ? ' winner' : ''}` },
    h('h2', {}, p.name),
    h('p', { class: 'meta' }, away ? t('away') : t('working', { n: healthyCount(p.body), goal: GOAL, cards: p.handCount })),
    bubble?.visible && bubble.player === i && h('p', { class: `bubble${bubble.fresh ? ' fresh' : ''}` }, commentText(bubble)),
    body(i));
}

const body = (i) => h('div', { class: 'body' }, silhouette(), Object.keys(BAYS).map((color) => bay(i, color)));

function bay(i, color) {
  const slot = data.view.players[i].body.find((s) => s.module.color === color);
  const hit = fx?.player === i && fx.color === color ? ` fx-${fx.type}` : '';
  const status = slot ? `part s-${slotStatus(slot)}` : 'vacant';
  return h('div', {
    class: `slot ${status} c-${color}${hit}`, style: bayStyle(color), role: 'img',
    'aria-label': slot ? `${t(color)}, ${t(`status_${slotStatus(slot)}`)}` : t('emptyBay', { part: t(color) }),
  }, slot ? partFace(slot) : icon(color));
}

function openMenu() {
  menu = true;
  render();
}

const closeMenu = () => {
  menu = false;
  render();
};

const menuScreen = () => h('div', { class: 'modal' }, h('div', { class: 'box' },
  h('h2', {}, t('tv_menu')),
  h('p', {}, t('tv_rejoin')),
  h('p', { class: 'code' }, data.code),
  qrPicture(`${JOIN_URL}#${data.code}`),
  h('div', { class: 'buttons' },
    button('resume', t('tv_resume'), closeMenu, { class: 'primary' }), soundButton(),
    button('end', t('tv_end'), () => room.toLobby()))));

function winScreen() {
  const v = data.view;
  return h('div', { class: `modal win${fx ? ' fresh' : ''}` }, h('div', { class: 'box' },
    h('h2', {}, t('nameWins', { name: v.players[v.winner].name })),
    h('div', { class: 'robot winner' }, body(v.winner)),
    bubble && h('p', {}, h('b', {}, `${v.players[bubble.player].name}:`), ' ', commentText(bubble)),
    h('div', { class: 'buttons' },
      button('again', t('playAgain'), () => room.start(), { class: 'primary' }),
      button('lobby', t('backToRoom'), () => room.toLobby()))));
}

// ---- Start ----

/** The layout is always 1920x1080. A TV's web browser has a smaller window, so scale to fit it. */
function fitWindow() {
  const scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  const left = (innerWidth - 1920 * scale) / 2;
  const top = (innerHeight - 1080 * scale) / 2;
  document.body.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
}

function back() {
  if (!data?.view) platformBack(); // the entry screen
  else if (menu) closeMenu();
  else if (data.view.winner !== null) room.toLobby();
  else openMenu();
}

addEventListener('resize', fitWindow);
fitWindow();
addEventListener('pagehide', () => room?.close());
listenToRemote(back);
holdScreensaver(() => !document.hidden && !!data?.view && Date.now() - lastMove < IDLE_LIMIT);
openRoom();
