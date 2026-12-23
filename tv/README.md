# Botch! for LG TVs

The TV hosts the room and shows the table. Players scan the QR code, which opens
https://albertkozlowski.github.io/robot-game/ on their phones, and play from there.
Supports webOS TV 6 (2021) and newer. The rules, networking, text and artwork come from `../src`.

## Try it in the TV's browser (no developer account needed)

    npm install
    npm start        # then open http://<this computer's IP>:8081 in the TV's web browser

## Install it on your TV

1. Create an account at https://webostv.developer.lge.com.
2. On the TV, install **Developer Mode** from LG Apps, sign in, and turn on **Dev Mode Status**
   (the TV restarts). Open the app again and turn on **Key Server**.
3. On this computer, on the same network:

       npx ares-setup-device                          # add: name tv, the TV's IP, port 9922, user prisoner, default yes
       npx ares-novacom --device tv --getkey          # passphrase: the 6 characters on the TV screen
       npm run tv:install
       npm run tv:launch

`npm run tv:inspect` opens developer tools for the app on the TV. Developer Mode expires; press
**EXTEND** in its app before it does, or the TV removes the installed app.

## Releasing

See [store/SUBMISSION.md](store/SUBMISSION.md). Raise `version` in `package.json` for every upload.
The app ID in `appinfo.json` can never change after the first release.

Released TV apps keep working only while the website above stays online and still understands their
messages, because every TV update goes through LG's review again (see `PREFIX` in `../src/net.js`).
