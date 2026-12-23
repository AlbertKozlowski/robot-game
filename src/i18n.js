// All user-facing text. Both languages must have the same keys (checked by the tests).
// The network carries only keys and parameters, so every player can use their own language.
export const STRINGS = {
  en: {
    drive: 'Drive', power: 'Power', sensors: 'Sensors', cpu: 'Processor', uni: 'Universal',
    magnet: 'Magnet', surge: 'Surge', scrapyard: 'Scrapyard', storm: 'Storm', turbo: 'Turbo',
    kind_module: 'Part', kind_fault: 'Fault', kind_patch: 'Patch', kind_action: 'Action',
    status_ok: 'working', status_faulty: 'faulty', status_shielded: 'patched', status_locked: 'armoured',
    hint_module: 'Put it on your robot: drag it to the glowing outline or click there.',
    hint_fault: "Choose an opponent's part.",
    hint_patch: 'Choose one of your parts.',
    hint_magnet: 'Choose a part to take from an opponent.',
    hint_surge: "Choose your faulty part, then an opponent's part.",
    hint_scrapyard: 'Choose a part from the scrap.',
    hint_storm: 'Every part with a single patch loses it, including yours.',
    hint_turbo: 'Draw up to 4 cards and go again.',

    tagline: 'Build a robot from four working parts before anyone else does. 2–6 players.',
    language: 'Language', yourName: 'Your name', roomCode: 'Room code', join: 'Join',
    connecting: 'Connecting…', createRoom: 'Create a new room', room: 'Room', copyLink: 'Copy invite link',
    linkCopied: 'Link copied', copyThis: 'Copy this link:', isHost: '(host)', isYou: '(you)',
    remove: 'Remove', removeName: 'Remove {name}', addBot: 'Add a bot', startGame: 'Start game',
    waitingForHost: 'Waiting for the host to start the game.', leave: 'Leave', leaveConfirm: 'Leave the game?',
    rules: 'Rules', close: 'Close', soundOn: 'Sound: on', soundOff: 'Sound: off',
    piles: 'Deck {deck} · Scrap {scrap}', gameLog: 'Game log', away: 'disconnected, bot is playing',
    working: 'Working: {n}/{goal} · Cards: {cards}', playingNow: 'Playing now', emptyBay: '{part}, empty',
    youWin: 'You win!', nameWins: '{name} wins!',
    yourRobotRuns: 'Your robot is up and running.', theirRobotRuns: 'Their robot is up and running.',
    playAgain: 'Play again', backToRoom: 'Back to room', hostCanRestart: 'The host can start another game.',
    lookAtTable: 'Look at the table', namePlaying: '{name} is playing…',
    selectDiscard: 'Select the cards you want to discard.', swapN: 'Swap ({n})', cancel: 'Cancel',
    swapCards: 'Swap cards', turboAgain: 'Turbo! Go again.', yourTurn: 'Your turn. Choose a card.',
    cannotPlay: 'This card cannot be played right now.', play: 'Play',

    waitingForTv: 'You are in! Start the game with the TV remote.', tvCanRestart: 'Start another game with the TV remote.',
    tv_scan: 'Scan to join', tv_or: 'or open {url} and enter the code', tv_players: 'Players ({n}/6)',
    tv_empty: 'Scan the code with your phone. Your cards will appear there.',
    tv_need: 'You need at least 2 players. Bots count too.', tv_ready: 'Everyone here? Press Start game.',
    tv_removeBot: 'Remove a bot', tv_menu: 'Menu', tv_resume: 'Back to the game', tv_end: 'End this game',
    tv_retry: 'Try again', tv_exit: 'Exit', tv_noInternet: 'Check that the TV is connected to the internet.',
    tv_rejoin: 'Lost connection? Scan again and use the same name.',

    err_players: '2–6 players are needed', err_over: 'The game is already over', err_turn: 'It is not your turn',
    err_move: 'Invalid move', err_noSwap: 'Choose cards to swap', err_noCard: 'You do not have that card',
    err_illegal: 'That card cannot be played that way', err_name: 'Enter your name',
    err_code: 'A room code has 5 characters', err_noRoom: 'That room does not exist',
    err_server: 'Cannot reach the room server', err_browser: 'This browser does not support WebRTC',
    err_connection: 'Connection error ({type})', err_request: 'Invalid request',
    err_started: 'The game has already started', err_full: 'The room is full',
    err_removed: 'The host removed you from the room', err_host: 'Could not connect to the host',
    err_retrying: 'Connection lost, retrying…', err_hostLeft: 'The host left the game',
    err_noHost: 'Not connected to the host',

    log_start: '{p} goes first.', log_reshuffle: 'The scrap pile is shuffled into a new deck.',
    log_swap: '{p} swaps cards ({n}).', log_win: '{p} powers up their robot and wins!',
    log_install: '{p} installs {part}.', log_repair: '{p} repairs {part}.',
    log_patch: '{p} patches {part}.', log_lock: '{p} armours {part}.',
    log_fault: "{p} sabotages {rival}'s {part}: {hit}", log_surge: "{p} passes a fault to {rival}'s {part}: {hit}",
    log_magnet: '{p} pulls {part} away from {rival}.', log_salvage: '{p} salvages {part} from the scrap.',
    log_storm: '{p} unleashes a storm: single patches are washed away!', log_turbo: '{p} hits turbo and goes again.',
    hit_fault: 'it breaks down!', hit_block: 'the patch takes the hit', hit_scrap: 'the part is scrapped!',

    say_attack: [
      'Oops. Was that important?', 'I barely touched it. Quality issue, clearly.',
      'Think of it as free stress testing.', 'Have you tried turning it off and leaving it off?',
      'Nothing personal. Well, slightly personal.',
    ],
    say_hurt: [
      'Rude. I had just polished that.', 'I am adding you to a list. It is a short list.',
      'Fine. It was decorative anyway.', 'My warranty covers this. Yours will not.',
      'Bold move for someone sitting so close to my toolbox.',
    ],
    say_blocked: [
      'It is called maintenance. Look it up.', 'All that effort for one little patch.',
      'Was that an attack or a massage?', 'I saw that coming three turns ago.',
    ],
    say_steal: [
      'I prefer to call it recycling.', 'Finders keepers. I found it on your robot.',
      'It looks better on me.', 'You were not using it properly.',
    ],
    say_install: [
      'Look at that. Straight on the first try.', 'I read the manual. You should try it.',
      'Beautiful. And the part is nice too.', 'One step closer to your disappointment.',
    ],
    say_lock: [
      'Go on, hit it. I dare you.', 'Armoured. Like my self-esteem.',
      'You may look, but you may not touch.',
    ],
    say_swap: [
      'Who shuffled this? I want names.', 'These cards were clearly meant for somebody worse.',
      'This is strategy. It only looks like bad luck.', 'I have seen better hands on a broken clock.',
    ],
    say_nag: [
      'Take your time. I only run on electricity.', 'Should I come back tomorrow?',
      'I computed your best move ages ago. Not telling.', 'Is it frozen, or is that just you?',
      'I am growing rust over here.',
    ],
    say_win: [
      'I would say good game, but it was mostly me.', 'Please hold your applause. Actually, do not.',
      'And I was running in power-saving mode.',
    ],
    say_lose: [
      'I let you have that one. Obviously.', 'I demand a recount of the bolts.',
      'Enjoy it. I have already started learning.',
    ],

    r_title: 'How to play',
    r_goal: 'Build a robot with four working parts',
    r_goal1: 'The first player to do it wins. Every part must be a different type, and any four of the five types will do.',
    r_goal2: 'Patched and armoured parts count as working. Faulty parts do not.',
    r_turn: 'On your turn', r_or: 'or', r_then: 'then',
    r_play: ['Play one card.', 'Drag it to its target, or click the card and then the target.'],
    r_swap: ['Swap cards.', 'Discard one or more cards you do not want.'],
    r_draw: ['Draw back to three.', 'This happens by itself, and the next player goes.'],
    r_cards: 'The cards',
    r_parts: ['Parts', 'go on your own robot. Look for the gear in the corner.'],
    r_faults: ['Faults', 'go on opponents’ parts to break them.'],
    r_patches: ['Patches', 'go on your own parts to repair or protect them.'],
    r_effects: 'What faults and patches do',
    r_broken: ['Broken.', 'The part stops counting until it is repaired.'],
    r_scrapped: ['Scrapped.', 'A second fault destroys the part.'],
    r_repaired: ['Repaired.', 'The patch removes the fault, and both are discarded.'],
    r_patched: ['Patched.', 'The part is protected from one fault.'],
    r_blocked: ['Blocked.', 'The patch takes the hit, and both are discarded.'],
    r_armoured: ['Armoured.', 'Nothing can break or steal this part any more.'],
    r_colours: 'Colours must match',
    r_coloursText: 'A fault or patch only works on a part of its own colour. Universal cards are the exception: they work on every colour, and every colour works on a Universal part.',
    r_actions: 'Action cards', r_scrapPile: 'scrap pile',
    r_magnet: 'Take a part you do not have from an opponent, along with any fault or patch on it. Armoured parts are safe.',
    r_surge: 'Move a fault from your own part to an opponent’s matching part. It works like playing a fault there.',
    r_scrapyard: 'Take any part you do not have from the scrap pile and put it on your robot.',
    r_storm: 'Every part with a single patch loses it, on all robots, including yours. Armour holds.',
    r_turbo: 'Draw up to four cards, then take another turn straight away.',
  },

  // Bot comments avoid gendered verb forms, because bots have both male and female names.
  pl: {
    drive: 'Napęd', power: 'Zasilanie', sensors: 'Czujniki', cpu: 'Procesor', uni: 'Uniwersalna',
    magnet: 'Magnes', surge: 'Przepięcie', scrapyard: 'Złomowisko', storm: 'Burza', turbo: 'Turbo',
    kind_module: 'Część', kind_fault: 'Usterka', kind_patch: 'Łatka', kind_action: 'Akcja',
    status_ok: 'sprawna', status_faulty: 'uszkodzona', status_shielded: 'z łatką', status_locked: 'opancerzona',
    hint_module: 'Zamontuj ją w robocie: przeciągnij na świecący obrys albo kliknij obrys.',
    hint_fault: 'Wskaż część przeciwnika.',
    hint_patch: 'Wskaż jedną ze swoich części.',
    hint_magnet: 'Wskaż część, którą zabierasz przeciwnikowi.',
    hint_surge: 'Wskaż swoją uszkodzoną część, a potem część przeciwnika.',
    hint_scrapyard: 'Wybierz część ze złomu.',
    hint_storm: 'Każda część z jedną łatką ją traci, Twoje też.',
    hint_turbo: 'Dobierz do 4 kart i zagraj jeszcze raz.',

    tagline: 'Zbuduj robota z czterech sprawnych części, zanim zrobią to inni. 2–6 graczy.',
    language: 'Język', yourName: 'Twoje imię', roomCode: 'Kod pokoju', join: 'Dołącz',
    connecting: 'Łączenie…', createRoom: 'Załóż nowy pokój', room: 'Pokój', copyLink: 'Kopiuj link z zaproszeniem',
    linkCopied: 'Link skopiowany', copyThis: 'Skopiuj ten link:', isHost: '(gospodarz)', isYou: '(Ty)',
    remove: 'Usuń', removeName: 'Usuń: {name}', addBot: 'Dodaj bota', startGame: 'Rozpocznij grę',
    waitingForHost: 'Czekamy, aż gospodarz rozpocznie grę.', leave: 'Wyjdź', leaveConfirm: 'Wyjść z gry?',
    rules: 'Zasady', close: 'Zamknij', soundOn: 'Dźwięk: wł.', soundOff: 'Dźwięk: wył.',
    piles: 'Talia {deck} · Złom {scrap}', gameLog: 'Przebieg gry', away: 'brak połączenia, gra bot',
    working: 'Sprawne: {n}/{goal} · Karty: {cards}', playingNow: 'Teraz gra', emptyBay: '{part}, puste miejsce',
    youWin: 'Wygrywasz!', nameWins: '{name} wygrywa!',
    yourRobotRuns: 'Twój robot działa bez zarzutu.', theirRobotRuns: 'Zwycięski robot działa bez zarzutu.',
    playAgain: 'Jeszcze raz', backToRoom: 'Wróć do pokoju', hostCanRestart: 'Gospodarz może zacząć kolejną grę.',
    lookAtTable: 'Zobacz stół', namePlaying: 'Teraz gra {name}…',
    selectDiscard: 'Zaznacz karty, które chcesz odrzucić.', swapN: 'Wymień ({n})', cancel: 'Anuluj',
    swapCards: 'Wymień karty', turboAgain: 'Turbo! Zagraj jeszcze raz.', yourTurn: 'Twoja tura. Wybierz kartę.',
    cannotPlay: 'Tej karty nie da się teraz zagrać.', play: 'Zagraj',

    waitingForTv: 'Jesteś w grze! Rozpocznij ją pilotem telewizora.', tvCanRestart: 'Kolejną grę zaczniesz pilotem telewizora.',
    tv_scan: 'Zeskanuj, aby dołączyć', tv_or: 'albo otwórz {url} i wpisz kod', tv_players: 'Gracze ({n}/6)',
    tv_empty: 'Zeskanuj kod telefonem. Tam pojawią się Twoje karty.',
    tv_need: 'Potrzeba co najmniej 2 graczy. Boty też się liczą.', tv_ready: 'Są już wszyscy? Naciśnij Rozpocznij grę.',
    tv_removeBot: 'Usuń bota', tv_menu: 'Menu', tv_resume: 'Wróć do gry', tv_end: 'Zakończ tę grę',
    tv_retry: 'Spróbuj ponownie', tv_exit: 'Wyjdź', tv_noInternet: 'Sprawdź, czy telewizor ma połączenie z internetem.',
    tv_rejoin: 'Utracono połączenie? Zeskanuj kod ponownie i podaj to samo imię.',

    err_players: 'Potrzeba 2–6 graczy', err_over: 'Gra już się skończyła', err_turn: 'To nie Twoja tura',
    err_move: 'Nieprawidłowy ruch', err_noSwap: 'Wybierz karty do wymiany', err_noCard: 'Nie masz tej karty',
    err_illegal: 'Tak nie można zagrać tej karty', err_name: 'Podaj swoje imię',
    err_code: 'Kod pokoju ma 5 znaków', err_noRoom: 'Nie ma takiego pokoju',
    err_server: 'Brak połączenia z serwerem pokoi', err_browser: 'Ta przeglądarka nie obsługuje WebRTC',
    err_connection: 'Błąd połączenia ({type})', err_request: 'Nieprawidłowe zgłoszenie',
    err_started: 'Gra już trwa', err_full: 'Pokój jest pełny',
    err_removed: 'Gospodarz usunął Cię z pokoju', err_host: 'Nie udało się połączyć z gospodarzem',
    err_retrying: 'Utracono połączenie, próbuję ponownie…', err_hostLeft: 'Gospodarz opuścił grę',
    err_noHost: 'Brak połączenia z gospodarzem',

    log_start: 'Zaczyna {p}.', log_reshuffle: 'Złom przetasowany w nową talię.',
    log_swap: '{p} wymienia karty ({n}).', log_win: '{p} uruchamia robota i wygrywa!',
    log_install: '{p} montuje część: {part}.', log_repair: '{p} naprawia część: {part}.',
    log_patch: '{p} zabezpiecza część: {part}.', log_lock: '{p} opancerza część: {part}.',
    log_fault: '{p} atakuje: {rival}, {part} – {hit}', log_surge: '{p} przerzuca usterkę: {rival}, {part} – {hit}',
    log_magnet: '{p} zabiera magnesem część: {part} ({rival}).', log_salvage: '{p} wygrzebuje ze złomu część: {part}.',
    log_storm: '{p} wywołuje burzę: pojedyncze łatki przepadają!', log_turbo: '{p} włącza turbo i gra dalej.',
    hit_fault: 'awaria!', hit_block: 'łatka przyjmuje cios', hit_scrap: 'część ląduje na złomie!',

    say_attack: [
      'Ups. To było ważne?', 'Ledwo dotknięte, a już w kawałkach. Wada fabryczna.',
      'Potraktuj to jako darmowy test wytrzymałości.', 'Może spróbuj to wyłączyć i już nie włączać?',
      'To nic osobistego. No, może troszeczkę.',
    ],
    say_hurt: [
      'Niegrzecznie. To było świeżo wypolerowane.', 'Dopisuję Cię do listy. To krótka lista.',
      'Trudno. I tak było tylko dla ozdoby.', 'Moja gwarancja to obejmuje. Twoja nie będzie.',
      'Odważnie, jak na kogoś, kto siedzi tak blisko mojej skrzynki z narzędziami.',
    ],
    say_blocked: [
      'To się nazywa konserwacja. Polecam.', 'Tyle zachodu o jedną małą łatkę.',
      'To był atak czy masaż?', 'Ten atak było widać z trzech tur.',
    ],
    say_steal: [
      'Wolę określenie „recykling”.', 'Znalezione, niekradzione. Leżało na Twoim robocie.',
      'Mnie w tym bardziej do twarzy.', 'I tak się u Ciebie marnowało.',
    ],
    say_install: [
      'Proszę bardzo. Równo za pierwszym razem.', 'Czytam instrukcje. Też kiedyś spróbuj.',
      'Pięknie. Wiem, że zazdrościsz.', 'O krok bliżej do Twojego rozczarowania.',
    ],
    say_lock: [
      'No dalej, uderz. Śmiało.', 'Opancerzone. Jak moja samoocena.',
      'Patrzeć wolno, dotykać nie.',
    ],
    say_swap: [
      'Kto to tasował? Poproszę nazwiska.', 'Te karty były wyraźnie dla kogoś słabszego.',
      'To strategia. Tylko wygląda jak pech.', 'Nawet zepsuty zegar ma lepsze rozdanie.',
    ],
    say_nag: [
      'Spokojnie, bez pośpiechu. Ja tylko zużywam prąd.', 'Mam wrócić jutro?',
      'Twój najlepszy ruch znam od dawna. Nie powiem.', 'Gra się zawiesiła czy to tylko Ty?',
      'Zaczynam tu rdzewieć.',
    ],
    say_win: [
      'Dobra gra? Owszem, głównie moja.', 'Proszę nie klaskać. Albo jednak proszę.',
      'A to był tylko tryb oszczędzania energii.',
    ],
    say_lose: [
      'To była przysługa. Oczywiście.', 'Żądam ponownego przeliczenia śrubek.',
      'Ciesz się. Ja już się uczę.',
    ],

    r_title: 'Jak grać',
    r_goal: 'Zbuduj robota z czterech sprawnych części',
    r_goal1: 'Wygrywa ten, kto zrobi to pierwszy. Każda część musi być innego rodzaju, a rodzajów jest pięć. Wystarczą dowolne cztery.',
    r_goal2: 'Części z łatką i opancerzone liczą się jako sprawne. Uszkodzone się nie liczą.',
    r_turn: 'Twoja tura', r_or: 'albo', r_then: 'potem',
    r_play: ['Zagraj jedną kartę.', 'Przeciągnij ją na cel albo kliknij kartę, a potem cel.'],
    r_swap: ['Wymień karty.', 'Odrzuć jedną lub więcej kart, których nie chcesz.'],
    r_draw: ['Dobierz do trzech.', 'To dzieje się samo, a potem gra następna osoba.'],
    r_cards: 'Karty',
    r_parts: ['Części', 'montujesz w swoim robocie. Poznasz je po zębatce w rogu.'],
    r_faults: ['Usterki', 'zagrywasz na części przeciwników, żeby je zepsuć.'],
    r_patches: ['Łatki', 'zagrywasz na swoje części, żeby je naprawić lub ochronić.'],
    r_effects: 'Co robią usterki i łatki',
    r_broken: ['Uszkodzona.', 'Część nie liczy się, dopóki jej nie naprawisz.'],
    r_scrapped: ['Na złom.', 'Druga usterka niszczy część.'],
    r_repaired: ['Naprawiona.', 'Łatka usuwa usterkę i obie karty trafiają na złom.'],
    r_patched: ['Z łatką.', 'Część jest chroniona przed jedną usterką.'],
    r_blocked: ['Zablokowane.', 'Łatka przyjmuje cios i obie karty trafiają na złom.'],
    r_armoured: ['Opancerzona.', 'Tej części nie da się już zepsuć ani ukraść.'],
    r_colours: 'Kolory muszą pasować',
    r_coloursText: 'Usterka lub łatka działa tylko na część w swoim kolorze. Wyjątkiem są karty uniwersalne: działają na każdy kolor, a na uniwersalną część działa każdy kolor.',
    r_actions: 'Karty akcji', r_scrapPile: 'złom',
    r_magnet: 'Zabierz przeciwnikowi część, której nie masz, razem z usterką lub łatką, która na niej leży. Opancerzone części są bezpieczne.',
    r_surge: 'Przerzuć usterkę ze swojej części na pasującą część przeciwnika. Działa tak, jakby zagrać tam usterkę.',
    r_scrapyard: 'Weź ze złomu dowolną część, której nie masz, i zamontuj ją w swoim robocie.',
    r_storm: 'Każda część z jedną łatką ją traci, we wszystkich robotach, w Twoim też. Pancerz wytrzymuje.',
    r_turbo: 'Dobierz do czterech kart i od razu zagraj jeszcze raz.',
  },
};

const inBrowser = typeof document !== 'undefined';
let lang = 'en';
if (inBrowser) {
  const saved = localStorage.getItem('lang');
  lang = Object.hasOwn(STRINGS, saved ?? '') ? saved : navigator.language.startsWith('pl') ? 'pl' : 'en';
  document.documentElement.lang = lang;
}

export const getLang = () => lang;
export function setLang(value) {
  lang = value;
  if (!inBrowser) return;
  localStorage.setItem('lang', value);
  document.documentElement.lang = value;
}

/** Text for a key, or for a { key, ...params } object as sent over the network. */
export function t(message, params = message) {
  const key = typeof message === 'object' ? message?.key : message;
  if (!Object.hasOwn(STRINGS[lang], key ?? '')) return String(key ?? '');
  const text = STRINGS[lang][key];
  return Array.isArray(text) ? text : text.replace(/\{(\w+)\}/g, (_, name) => String(params?.[name] ?? ''));
}

export const label = (card) => t(card.color ?? card.action);

export const logText = (entry) =>
  t(entry, { ...entry, part: entry.part && t(entry.part), hit: entry.hit && t(`hit_${entry.hit}`) });

export const commentCount = (mood) => STRINGS.en[`say_${mood}`].length;
export const commentText = ({ mood, line }) => t(`say_${mood}`)[line] ?? '';
