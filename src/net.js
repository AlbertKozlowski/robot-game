// WebRTC rooms over PeerJS. The host's browser is the authority: guests send
// intents, the host validates them and sends every player their own view.
import { applyMove, MAX_PLAYERS, newGame, note, viewFor } from './engine.js';
import { BOT_NAMES, chooseMove, pickComment } from './bot.js';
import { commentCount } from './i18n.js';

// Change it when the messages change, so old pages cannot join. TVs with an older version of the
// TV app keep using the old prefix, so once that app is released, prefer compatible changes.
const PREFIX = 'botch-game-v2-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_DELAY = 1300;
const AWAY_DELAY = 8000; // a disconnected player gets this long before the bot moves for them

const CHAT_CHANCE = 0.4; // how often a bot comments when it has a reason to
const CHAT_GAP = 3; // moves between comments
const NAG_DELAY = 25000; // a bot gets impatient after this long
const PING_EVERY = 2000;
const SILENCE_LIMIT = 10000;

// WebRTC can take over 30 s to report a vanished peer, so both ends ping and
// close the connection themselves after a period of silence.
function keepAlive(conn) {
  let heard = Date.now();
  conn.on('data', () => { heard = Date.now(); });
  const timer = setInterval(() => {
    if (Date.now() - heard > SILENCE_LIMIT) conn.close();
    else if (conn.open) conn.send({ t: 'ping' });
  }, PING_EVERY);
  conn.on('close', () => clearInterval(timer));
}

const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => ALPHABET[b % 32]).join('');
const cleanName = (s) => String(s ?? '').replace(/\(bot\)/gi, '').trim().slice(0, 16) || 'Player';

// Optional own signalling server: ?peer=host:port
function peerOptions() {
  const own = new URLSearchParams(location.search).get('peer');
  if (!own) return {};
  const [host, port] = own.split(':');
  return { host, port: Number(port) || 443, path: '/', secure: !port || port === '443' };
}

const ERRORS = {
  'peer-unavailable': 'err_noRoom',
  network: 'err_server',
  'browser-incompatible': 'err_browser',
};
const describe = (e) => ERRORS[e.type] ?? { key: 'err_connection', type: e.type ?? e.message };

// Errors carry a text key or { key, ...params } for the interface to translate.
const failure = (text) => Object.assign(new Error('Connection failed'), { text });

function openPeer(id) {
  return new Promise((resolve, reject) => {
    const peer = id ? new Peer(id, peerOptions()) : new Peer(peerOptions());
    const fail = (e) => {
      peer.destroy();
      reject(Object.assign(failure(describe(e)), { type: e.type }));
    };
    peer.once('error', fail);
    peer.once('open', () => {
      peer.off('error', fail); // later errors must not end a running game
      resolve(peer);
    });
  });
}

// Kept on the device, so that bots do not start over in every new room or after a reload.
function loadUsedLines() {
  try {
    return { ...JSON.parse(localStorage.getItem('usedLines')) };
  } catch {
    return {};
  }
}
function saveUsedLines(lines) {
  try {
    localStorage.setItem('usedLines', JSON.stringify(lines));
  } catch { /* storage is blocked or full: bots remember only within this room */ }
}

/** Both room classes call onUpdate({ code, isHost, tv, seats, view }) and onError(text).
 * With `tv` the host has no seat: it shows the public table and everybody plays on a phone. */
export class HostRoom {
  constructor({ name, tv = false, onUpdate, onError }) {
    this.tv = tv;
    this.seats = tv ? [] : [{ name: cleanName(name), local: true, online: true }];
    this.onUpdate = onUpdate;
    this.onError = onError;
    this.state = null;
    this.timer = null;
    this.speech = null; // last bot comment: { id, player, mood, line }
    this.usedLines = loadUsedLines(); // per mood: comments already made, oldest first
    this.quietMoves = 0;
    this.naggedAt = -1; // event during which a bot already complained
  }

  async open() {
    for (let attempt = 0; ; attempt++) {
      this.code = randomCode();
      try {
        this.peer = await openPeer(PREFIX + this.code);
        break;
      } catch (e) {
        if (e.type !== 'unavailable-id' || attempt >= 3) throw e;
      }
    }
    this.peer.on('connection', (conn) => this.accept(conn));
    this.peer.on('error', (e) => this.onError(describe(e)));
    // Losing the broker does not hurt open games, but new players need it.
    this.peer.on('disconnected', () => {
      setTimeout(() => !this.peer.destroyed && this.peer.disconnected && this.peer.reconnect(), 2000);
    });
    this.broadcast();
  }

  accept(conn) {
    let seat = null;
    keepAlive(conn);
    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'hello' && !seat) {
        seat = this.seatFor(msg, conn);
        if (seat) this.broadcast();
      } else if (msg.t === 'move' && seat?.conn === conn) {
        this.play(this.seats.indexOf(seat), msg.move);
      }
    });
    const gone = () => {
      if (!seat || seat.conn !== conn) return;
      seat.conn = null;
      seat.online = false;
      if (!this.state) this.seats.splice(this.seats.indexOf(seat), 1);
      this.broadcast();
    };
    conn.on('close', gone);
    conn.on('error', gone);
  }

  seatFor(msg, conn) {
    const token = String(msg.token ?? '');
    let seat = token && this.seats.find((s) => s.token === token);
    if (seat) {
      const old = seat.conn;
      seat.conn = conn;
      seat.online = true;
      old?.close();
      return seat;
    }
    // A phone that scanned the code again has a new tab and token: match it by name instead.
    const asked = cleanName(msg.name);
    seat = token && this.tv && this.state && this.seats.find((s) => !s.bot && !s.online && s.asked === asked);
    if (seat) return Object.assign(seat, { token, conn, online: true });
    const refusal = !token ? 'err_request'
      : this.state ? 'err_started' : this.seats.length >= MAX_PLAYERS ? 'err_full' : null;
    if (refusal) {
      conn.send({ t: 'refused', text: refusal });
      setTimeout(() => conn.close(), 500);
      return null;
    }
    seat = { name: this.uniqueName(asked), asked, token, conn, online: true };
    this.seats.push(seat);
    return seat;
  }

  uniqueName(name) {
    let result = name;
    for (let i = 2; this.seats.some((s) => s.name === result); i++) result = `${name} ${i}`;
    return result;
  }

  addBot() {
    if (this.state || this.seats.length >= MAX_PLAYERS) return;
    const free = BOT_NAMES.map((n) => `${n} (bot)`).filter((n) => !this.seats.some((s) => s.name === n));
    const name = free[Math.floor(Math.random() * free.length)];
    this.seats.push({ name, bot: true, online: true });
    this.broadcast();
  }

  removeSeat(i) {
    if (this.state || !this.seats[i] || this.seats[i].local) return;
    const [seat] = this.seats.splice(i, 1);
    seat?.conn?.send({ t: 'refused', text: 'err_removed' });
    const conn = seat?.conn;
    if (conn) setTimeout(() => conn.close(), 500);
    this.broadcast();
  }

  start() {
    if (this.seats.length < 2) return;
    this.state = newGame(this.seats.map((s) => s.name));
    this.speech = null;
    this.quietMoves = 0;
    this.naggedAt = -1;
    this.broadcast();
  }

  toLobby() {
    this.state = null;
    this.seats = this.seats.filter((s) => s.online);
    this.broadcast();
  }

  send(move) {
    this.play(0, move);
  }

  play(i, move) {
    if (!this.state) return;
    try {
      applyMove(this.state, i, move);
    } catch (e) {
      if (this.seats[i].local) this.onError(e.message);
      else this.seats[i].conn?.send({ t: 'error', text: e.message });
      return;
    }
    this.maybeComment(i);
    this.broadcast();
  }

  bots() {
    return this.seats.flatMap((s, i) => (s.bot ? [i] : []));
  }

  maybeComment(actor) {
    this.quietMoves++;
    const comment = pickComment(this.state, actor, this.bots());
    if (!comment) return;
    const over = this.state.winner !== null;
    if (over || (this.quietMoves >= CHAT_GAP && Math.random() < CHAT_CHANCE)) this.say(comment);
  }

  say({ player, mood }) {
    // Go through every line of a mood before any of them comes back.
    const all = Array.from({ length: commentCount(mood) }, (_, i) => i);
    let used = Array.isArray(this.usedLines[mood]) ? this.usedLines[mood] : [];
    let choices = all.filter((i) => !used.includes(i));
    if (!choices.length) {
      choices = all.filter((i) => i !== used.at(-1));
      used = [];
    }
    const line = choices[Math.floor(Math.random() * choices.length)];
    this.usedLines[mood] = [...used, line];
    saveUsedLines(this.usedLines);
    this.speech = { id: (this.speech?.id ?? 0) + 1, player, mood, line };
    this.quietMoves = 0;
    note(this.state, 'say', { p: this.seats[player].name, mood, line });
  }

  nag() {
    const bots = this.bots();
    this.naggedAt = this.state.event.seq;
    this.say({ player: bots[Math.floor(Math.random() * bots.length)], mood: 'nag' });
    this.broadcast();
  }

  broadcast() {
    const seats = this.seats.map(({ name, bot, online }) => ({ name, bot: !!bot, online }));
    const updateFor = (i) =>
      ({ code: this.code, tv: this.tv, seats, speech: this.speech, view: this.state && viewFor(this.state, i) });
    this.seats.forEach((seat, i) => {
      if (seat.local) this.onUpdate({ ...updateFor(i), isHost: true });
      else if (seat.conn?.open) seat.conn.send({ t: 'update', update: updateFor(i) });
    });
    if (this.tv) this.onUpdate({ ...updateFor(null), isHost: true });
    this.scheduleBot();
  }

  scheduleBot() {
    clearTimeout(this.timer);
    if (!this.state || this.state.winner !== null) return;
    const i = this.state.turn;
    const seat = this.seats[i];
    if (seat.online && !seat.bot) {
      if (this.bots().length && this.naggedAt !== this.state.event.seq)
        this.timer = setTimeout(() => this.nag(), NAG_DELAY);
      return;
    }
    this.timer = setTimeout(
      () => this.play(i, chooseMove(this.state, i)),
      seat.bot ? BOT_DELAY : AWAY_DELAY,
    );
  }

  close() {
    clearTimeout(this.timer);
    this.peer?.destroy();
  }
}

export class GuestRoom {
  constructor({ name, code, onUpdate, onError, onClosed }) {
    Object.assign(this, { name, code, onUpdate, onError, onClosed });
    // Per-tab secret that lets a reloaded page take its seat back.
    this.token = sessionStorage.getItem('token') ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
    sessionStorage.setItem('token', this.token);
    this.done = false;
  }

  async open() {
    this.peer = await openPeer();
    this.peer.on('disconnected', () => {
      setTimeout(() => !this.peer.destroyed && this.peer.disconnected && this.peer.reconnect(), 2000);
    });
    await this.connect();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const conn = this.peer.connect(PREFIX + this.code, { reliable: true });
      this.conn = conn;
      const fail = (text) => {
        clearTimeout(timer);
        this.peer.off('error', onPeerError);
        reject(failure(text));
      };
      const onPeerError = (e) => fail(describe(e));
      const timer = setTimeout(() => fail('err_host'), 15000);
      this.peer.on('error', onPeerError);
      conn.on('open', () => {
        keepAlive(conn);
        conn.send({ t: 'hello', name: this.name, token: this.token });
      });
      conn.on('data', (msg) => {
        if (msg?.t === 'update') {
          clearTimeout(timer);
          this.peer.off('error', onPeerError);
          resolve();
          this.onUpdate({ ...msg.update, isHost: false });
        } else if (msg?.t === 'error') {
          this.onError(msg.text);
        } else if (msg?.t === 'refused') {
          this.done = true;
          fail(msg.text);
          this.onClosed(msg.text);
        }
      });
      conn.on('close', () => this.conn === conn && this.retry());
    });
  }

  async retry() {
    if (this.done || this.retrying) return;
    this.retrying = true;
    for (let i = 0; i < 5 && !this.done; i++) {
      this.onError('err_retrying');
      await new Promise((r) => setTimeout(r, 2000));
      try {
        await this.connect();
        this.retrying = false;
        return;
      } catch { /* next attempt */ }
    }
    if (!this.done) this.onClosed('err_hostLeft');
  }

  send(move) {
    if (this.conn?.open) this.conn.send({ t: 'move', move });
    else this.onError('err_noHost');
  }

  close() {
    this.done = true;
    this.peer?.destroy();
  }
}
