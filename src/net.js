// WebRTC rooms over PeerJS. The host's browser is the authority: guests send
// intents, the host validates them and sends every player their own view.
import { applyMove, MAX_PLAYERS, newGame, viewFor } from './engine.js';
import { chooseMove } from './bot.js';

const PREFIX = 'botch-game-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_DELAY = 1300;
const AWAY_DELAY = 8000; // a disconnected player gets this long before the bot moves for them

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
const cleanName = (s) => String(s ?? '').trim().slice(0, 16) || 'Player';

// Optional own signalling server: ?peer=host:port
function peerOptions() {
  const own = new URLSearchParams(location.search).get('peer');
  if (!own) return {};
  const [host, port] = own.split(':');
  return { host, port: Number(port) || 443, path: '/', secure: !port || port === '443' };
}

const ERRORS = {
  'peer-unavailable': 'That room does not exist',
  network: 'Cannot reach the room server',
  'browser-incompatible': 'This browser does not support WebRTC',
};
const describe = (e) => ERRORS[e.type] ?? `Connection error (${e.type ?? e.message})`;

function openPeer(id) {
  return new Promise((resolve, reject) => {
    const peer = id ? new Peer(id, peerOptions()) : new Peer(peerOptions());
    peer.once('open', () => resolve(peer));
    peer.once('error', (e) => {
      peer.destroy();
      reject(Object.assign(new Error(describe(e)), { type: e.type }));
    });
  });
}

/** Both room classes call onUpdate({ code, isHost, seats, view }) and onError(text). */
export class HostRoom {
  constructor({ name, onUpdate, onError }) {
    this.seats = [{ name: cleanName(name), online: true }];
    this.onUpdate = onUpdate;
    this.onError = onError;
    this.state = null;
    this.timer = null;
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
    const refusal = !token ? 'Invalid request'
      : this.state ? 'The game has already started' : this.seats.length >= MAX_PLAYERS ? 'The room is full' : null;
    if (refusal) {
      conn.send({ t: 'refused', text: refusal });
      setTimeout(() => conn.close(), 500);
      return null;
    }
    seat = { name: this.uniqueName(cleanName(msg.name)), token, conn, online: true };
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
    this.seats.push({ name: this.uniqueName('Bot'), bot: true, online: true });
    this.broadcast();
  }

  removeSeat(i) {
    if (this.state || i < 1) return;
    const [seat] = this.seats.splice(i, 1);
    seat?.conn?.send({ t: 'refused', text: 'The host removed you from the room' });
    const conn = seat?.conn;
    if (conn) setTimeout(() => conn.close(), 500);
    this.broadcast();
  }

  start() {
    if (this.seats.length < 2) return;
    this.state = newGame(this.seats.map((s) => s.name));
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
      if (i === 0) this.onError(e.message);
      else this.seats[i].conn?.send({ t: 'error', text: e.message });
      return;
    }
    this.broadcast();
  }

  broadcast() {
    const seats = this.seats.map(({ name, bot, online }) => ({ name, bot: !!bot, online }));
    this.seats.forEach((seat, i) => {
      const update = { code: this.code, seats, view: this.state && viewFor(this.state, i) };
      if (i === 0) this.onUpdate({ ...update, isHost: true });
      else if (seat.conn?.open) seat.conn.send({ t: 'update', update });
    });
    this.scheduleBot();
  }

  scheduleBot() {
    clearTimeout(this.timer);
    if (!this.state || this.state.winner !== null) return;
    const i = this.state.turn;
    const seat = this.seats[i];
    if (seat.online && !seat.bot) return;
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
    this.peer.on('disconnected', () => !this.peer.destroyed && this.peer.reconnect());
    await this.connect();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const conn = this.peer.connect(PREFIX + this.code, { reliable: true });
      this.conn = conn;
      const fail = (text) => {
        clearTimeout(timer);
        this.peer.off('error', onPeerError);
        reject(new Error(text));
      };
      const onPeerError = (e) => fail(describe(e));
      const timer = setTimeout(() => fail('Could not connect to the host'), 15000);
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
      this.onError('Connection lost, retrying…');
      await new Promise((r) => setTimeout(r, 2000));
      try {
        await this.connect();
        this.retrying = false;
        return;
      } catch { /* next attempt */ }
    }
    if (!this.done) this.onClosed('The host left the game');
  }

  send(move) {
    if (this.conn?.open) this.conn.send({ t: 'move', move });
    else this.onError('Not connected to the host');
  }

  close() {
    this.done = true;
    this.peer?.destroy();
  }
}
