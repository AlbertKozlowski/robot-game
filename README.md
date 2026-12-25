# Botch!

A browser card game for 2–6 players (and bots), connected over WebRTC.
Build a robot from four working parts before anyone else does. Full rules are in the game, which is available in English and Polish.

**[▶ Play now](https://albertkozlowski.github.io/robot-game/)**

[![A short playthrough: parts are installed, sabotaged, repaired and stolen until one robot is complete](docs/gameplay.gif)](docs/gameplay.mp4)

*Click the animation for a sharper video.*

## Screenshots

![A game in progress: three robots being built, with a Power part ready to install](docs/game.png)

| Illustrated rules | On a phone |
| --- | --- |
| <img src="docs/rules.png" width="480" alt="The How to play guide, with pictures of the cards and what they do"> | <img src="docs/mobile.png" width="260" alt="The game on a phone-sized screen"> |

## Running

    npm start        # http://localhost:8080
    npm test         # rules tests

The game is plain static files with no build step. To play over the internet, put the folder
on any HTTPS host (such as GitHub Pages), create a room and send the link.

## On an LG TV

`tv/` is a separate app for LG webOS TVs. The TV shows the table and a QR code; everybody plays
from their phone, and the TV never shows anyone's cards. See [tv/README.md](tv/README.md).

## How it works

- `src/engine.js`: rules, no DOM or network
- `src/bot.js`: bot
- `src/net.js`: WebRTC rooms; the host's browser enforces the rules and sends each player only their own view
- `src/main.js`, `src/art.js`, `style.css`: interface and artwork
- `src/cards.js`, `src/rules.js`: card building blocks and the illustrated rules
- `src/i18n.js`: all text in both languages, including the bots' comments
- `src/sound.js`: sound effects, synthesized in the browser (no audio files)

Connections are set up through the public PeerJS server. To use your own: `?peer=host:port`.

## Limitations

- The host must keep the tab open: closing or refreshing it ends the game.
- The host could technically inspect everyone's cards in browser memory, so play with friends.
- A disconnected player can return in the same browser tab; until then a bot plays for them.
