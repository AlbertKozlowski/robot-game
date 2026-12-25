# LG submission pack

Submit at https://seller.lgappstv.com. LG tests every app in three steps: pretest, function test, content test.

## Files

- Package: `release/com.albertkozlowski.app.botch_1.0.0_all.ipk` (`npm run package`)
- Store icon: `icon400.png`. Screenshots: `screenshot-*.png` (1920x1080)
- UX scenario and self-checklist: download LG's **current** templates and copy in the text below.
  LG rejects old versions of the checklist, and it must contain your own results from a real TV.

## Listing

- Name: Botch! Category: Game. Price: free. No ads, purchases or accounts.
- Short: Robot-building card game played with your phones.
- Description: Build a robot from four working parts before anyone else does! The TV is the table and
  your phones hold the cards. Scan the QR code to join; there is nothing to install on the phone.
  Sabotage your rivals, patch your own robot, and watch out for the magnet. For 2–6 players, and
  bots with opinions can fill the empty seats. In English and Polish.

## UX scenario (for LG's testers)

You need the TV and at least one phone with a camera and a web browser, both online and preferably on
the same Wi-Fi, without a VPN. No login is needed. One tester is enough: bots fill the other seats.

1. Open the app. "Connecting…" appears, then the entry screen with a QR code and a 5-character code.
2. Scan the QR code with the phone and open the link. Enter a name and press **Join**.
   The name appears in the player list on the TV.
   (Without a camera: open albertkozlowski.github.io/robot-game and type the code.)
3. On the TV, select **Add a bot** once or more, then **Start game**.
4. The TV shows every robot, whose turn it is and what just happened. Cards appear only on the phone.
5. On your turn, tap a card on the phone, then a highlighted place. Or choose **Swap cards**, select
   cards and confirm. The TV updates at once. Bots play by themselves.
6. The first player with four working parts wins. Choose **Play again** or **Back to room**.

To see a whole game without a phone, add two bots and start.

Remote control: arrows move the highlight, OK selects, and the pointer works on every button.
Back: during a game opens the menu; in the menu closes it; after a win returns to the room; on the
entry screen leaves the app through webOS (exit prompt or Home).

Errors: without internet the app shows a message with **Try again**. If a phone disconnects, a bot
plays for it until the player scans the code again (Back opens the menu, which shows it) and enters
the same name.

## Self-checklist notes

- Content: cartoon robots. No violence against people, gambling, purchases, ads or user-generated media.
- Remote, pointer, selection effect, Back: as above. Text is at least 20 px, buttons at least 75 px high.
- Privacy: no accounts and no analytics. Player names go directly between the phone and the TV and are not
  stored on a server. The public PeerJS server (0.peerjs.com) introduces the devices to each other, so it
  sees their IP addresses. The TV stores only the language and sound settings
  and which bot comments were already used.
- "token" in the source code is a random number that lets a phone take its seat back. It is not a credential.
- System services: the app asks `com.webos.service.tvpower` to hold the screensaver during an active game.
  It gives up after 10 minutes without a move. If LG objects, remove `holdScreensaver` from `src/main.js`.
