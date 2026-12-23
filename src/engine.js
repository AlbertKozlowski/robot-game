// Pure rules engine: no DOM, no network. Only the host runs applyMove().
export const COLORS = ['drive', 'power', 'sensors', 'cpu'];
export const HAND = 3;
export const GOAL = 4;
export const MAX_PLAYERS = 6;

const ACTIONS = { magnet: 3, surge: 3, scrapyard: 2, storm: 2, turbo: 3 };

export function buildDeck() {
  const deck = [];
  const add = (n, props) => {
    for (let i = 0; i < n; i++) deck.push({ id: `k${deck.length}`, ...props });
  };
  for (const color of COLORS) {
    add(5, { kind: 'module', color });
    add(4, { kind: 'fault', color });
    add(4, { kind: 'patch', color });
  }
  add(2, { kind: 'module', color: 'uni' });
  add(2, { kind: 'fault', color: 'uni' });
  add(3, { kind: 'patch', color: 'uni' });
  for (const [action, n] of Object.entries(ACTIONS)) add(n, { kind: 'action', action });
  return deck;
}

export function shuffle(cards, rng = Math.random) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function newGame(names, rng = Math.random) {
  if (names.length < 2 || names.length > MAX_PLAYERS) throw new Error('2–6 players are needed');
  const state = {
    players: names.map((name) => ({ name, hand: [], body: [] })),
    deck: shuffle(buildDeck(), rng),
    discard: [],
    turn: Math.floor(rng() * names.length),
    extra: false, // true after Turbo: the same player acts again
    winner: null,
    log: [],
    event: { seq: 0, type: 'start' }, // what just happened, for sounds and animations
  };
  for (const p of state.players) draw(state, p, HAND, rng);
  note(state, `${state.players[state.turn].name} goes first.`);
  return state;
}

// ---- Queries. These read only public data, so they also work on a client view. ----

export function slotStatus(slot) {
  if (slot.attached.some((c) => c.kind === 'fault')) return 'faulty';
  return ['ok', 'shielded', 'locked'][slot.attached.length];
}

export const healthyCount = (body) => body.filter((s) => slotStatus(s) !== 'faulty').length;

const fits = (a, b) => a === b || a === 'uni' || b === 'uni';
const hasColor = (body, color) => body.some((s) => s.module.color === color);

/** All legal ways to play `card`, as move objects. */
export function movesForCard(state, me, card) {
  const base = { type: 'play', cardId: card.id };
  const mine = state.players[me].body;
  const out = [];
  const eachRival = (fn) =>
    state.players.forEach((p, i) => i !== me && p.body.forEach((s) => fn(i, s)));
  const attackable = (color, extra = {}) =>
    eachRival((player, s) => {
      if (slotStatus(s) !== 'locked' && fits(color, s.module.color))
        out.push({ ...base, ...extra, player, slot: s.module.id });
    });

  if (card.kind === 'module') {
    if (!hasColor(mine, card.color)) out.push(base);
  } else if (card.kind === 'fault') {
    attackable(card.color);
  } else if (card.kind === 'patch') {
    for (const s of mine)
      if (slotStatus(s) !== 'locked' && fits(card.color, s.module.color))
        out.push({ ...base, player: me, slot: s.module.id });
  } else if (card.action === 'magnet') {
    eachRival((player, s) => {
      if (slotStatus(s) !== 'locked' && !hasColor(mine, s.module.color))
        out.push({ ...base, player, slot: s.module.id });
    });
  } else if (card.action === 'surge') {
    for (const s of mine)
      if (slotStatus(s) === 'faulty') attackable(s.attached[0].color, { from: s.module.id });
  } else if (card.action === 'scrapyard') {
    for (const c of state.discard)
      if (c.kind === 'module' && !hasColor(mine, c.color)) out.push({ ...base, scrap: c.id });
  } else {
    out.push(base); // storm, turbo
  }
  return out;
}

const KEYS = ['cardId', 'player', 'slot', 'from', 'scrap'];
const sameMove = (a, b) => KEYS.every((k) => a[k] === b[k]);

// ---- Mutations ----

function note(state, text) {
  state.log.push(text);
  if (state.log.length > 60) state.log.shift();
}

function emit(state, type, player, color) {
  state.event = { seq: state.event.seq + 1, type, player: state.players.indexOf(player), color };
}

const HIT_TEXT = {
  fault: 'it breaks down!',
  block: 'the patch takes the hit',
  scrap: 'the part is scrapped!',
};

function draw(state, player, upTo, rng) {
  while (player.hand.length < upTo) {
    if (!state.deck.length) {
      if (!state.discard.length) return;
      state.deck = shuffle(state.discard, rng);
      state.discard = [];
      note(state, 'The scrap pile is shuffled into a new deck.');
    }
    player.hand.push(state.deck.pop());
  }
}

function hitWithFault(state, player, slot, fault) {
  const status = slotStatus(slot);
  if (status === 'ok') {
    slot.attached.push(fault);
    return 'fault';
  }
  state.discard.push(fault, ...slot.attached);
  slot.attached = [];
  if (status === 'shielded') return 'block';
  player.body.splice(player.body.indexOf(slot), 1);
  state.discard.push(slot.module);
  return 'scrap';
}

/** Applies a move for player `me`. Throws an Error with a user-facing message if illegal. */
export function applyMove(state, me, move, rng = Math.random) {
  if (state.winner !== null) throw new Error('The game is already over');
  if (state.turn !== me) throw new Error('It is not your turn');
  if (!move || typeof move !== 'object') throw new Error('Invalid move');
  const p = state.players[me];
  let turbo = false;

  if (move.type === 'discard') {
    const ids = Array.isArray(move.cardIds) ? [...new Set(move.cardIds)] : [];
    const cards = p.hand.filter((c) => ids.includes(c.id));
    if (!cards.length || cards.length !== ids.length) throw new Error('Choose cards to swap');
    p.hand = p.hand.filter((c) => !cards.includes(c));
    state.discard.push(...cards);
    emit(state, 'swap', p);
    note(state, `${p.name} swaps cards (${cards.length}).`);
  } else if (move.type === 'play') {
    const card = p.hand.find((c) => c.id === move.cardId);
    if (!card) throw new Error('You do not have that card');
    if (!movesForCard(state, me, card).some((m) => sameMove(m, move)))
      throw new Error('That card cannot be played that way');
    p.hand.splice(p.hand.indexOf(card), 1);
    turbo = playCard(state, p, card, move);
  } else {
    throw new Error('Invalid move');
  }

  const winner = state.players.findIndex((x) => healthyCount(x.body) >= GOAL);
  if (winner >= 0) {
    state.winner = winner;
    note(state, `${state.players[winner].name} powers up their robot and wins!`);
    return;
  }
  state.extra = turbo;
  draw(state, p, turbo ? HAND + 1 : HAND, rng);
  if (!turbo) state.turn = (me + 1) % state.players.length;
}

/** Returns true when the card grants another action. */
function playCard(state, p, card, move) {
  const rival = state.players[move.player];
  const slot = rival?.body.find((s) => s.module.id === move.slot);

  if (card.kind === 'module') {
    p.body.push({ module: card, attached: [] });
    emit(state, 'install', p, card.color);
    note(state, `${p.name} installs ${label(card)}.`);
    return false;
  }
  if (card.kind === 'fault') {
    const result = hitWithFault(state, rival, slot, card);
    emit(state, result, rival, slot.module.color);
    note(state, `${p.name} sabotages ${rival.name}'s ${label(slot.module)}: ${HIT_TEXT[result]}`);
    return false;
  }
  if (card.kind === 'patch') {
    if (slotStatus(slot) === 'faulty') {
      state.discard.push(card, ...slot.attached);
      slot.attached = [];
      emit(state, 'repair', p, slot.module.color);
      note(state, `${p.name} repairs ${label(slot.module)}.`);
    } else {
      slot.attached.push(card);
      emit(state, slotStatus(slot) === 'locked' ? 'lock' : 'patch', p, slot.module.color);
      const how = slotStatus(slot) === 'locked' ? 'armours' : 'patches';
      note(state, `${p.name} ${how} ${label(slot.module)}.`);
    }
    return false;
  }

  state.discard.push(card);
  if (card.action === 'magnet') {
    rival.body.splice(rival.body.indexOf(slot), 1);
    p.body.push(slot);
    emit(state, 'magnet', p, slot.module.color);
    note(state, `${p.name} pulls ${label(slot.module)} away from ${rival.name}.`);
  } else if (card.action === 'surge') {
    const source = p.body.find((s) => s.module.id === move.from);
    const result = hitWithFault(state, rival, slot, source.attached.pop());
    emit(state, result, rival, slot.module.color);
    note(state, `${p.name} passes a fault to ${rival.name}'s ${label(slot.module)}: ${HIT_TEXT[result]}`);
  } else if (card.action === 'scrapyard') {
    const i = state.discard.findIndex((c) => c.id === move.scrap);
    const [module] = state.discard.splice(i, 1);
    p.body.push({ module, attached: [] });
    emit(state, 'install', p, module.color);
    note(state, `${p.name} salvages ${label(module)} from the scrap.`);
  } else if (card.action === 'storm') {
    for (const { body } of state.players)
      for (const s of body)
        if (slotStatus(s) === 'shielded') state.discard.push(s.attached.pop());
    emit(state, 'storm', p);
    note(state, `${p.name} unleashes a storm: single patches are washed away!`);
  } else {
    emit(state, 'turbo', p);
    note(state, `${p.name} hits turbo and goes again.`);
    return true;
  }
  return false;
}

export const NAMES = {
  drive: 'Drive',
  power: 'Power',
  sensors: 'Sensors',
  cpu: 'Processor',
  uni: 'Universal',
  magnet: 'Magnet',
  surge: 'Surge',
  scrapyard: 'Scrapyard',
  storm: 'Storm',
  turbo: 'Turbo',
};
export const label = (card) => NAMES[card.color ?? card.action];

/** What player `me` may see: opponents' hands and the deck are reduced to counts. */
export function viewFor(state, me) {
  return {
    me,
    turn: state.turn,
    extra: state.extra,
    winner: state.winner,
    log: state.log.slice(-25),
    event: state.event,
    deckCount: state.deck.length,
    discard: state.discard.filter((c) => c.kind === 'module'),
    discardCount: state.discard.length,
    hand: state.players[me].hand,
    players: state.players.map(({ name, body, hand }) => ({ name, body, handCount: hand.length })),
  };
}
