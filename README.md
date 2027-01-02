# EBingo

Online 90-ball bingo that only needs a browser: nothing to install and no sign-up. The host creates a room and draws the balls; up to 50 players join with a link, a QR code or the room ID and play with their own cards.

**Demo with the current version:** https://dasehe.github.io/EBingo/

<p><img src="docs/host.png" width="280" alt="Host screen: ball draw and board"> <img src="docs/player.png" width="280" alt="Player screen: last balls and cards"></p>

## Features

- **Rooms:** your own room name or a generated ID. 250 cards, 1 to 5 per player, with the option to generate new random ones.
- **Ball draw:** manual, or automatic every 3 to 12 seconds with a button to stop and continue. Each ball is shown once it has reached every connected player. Optional voice.
- **Calls:** players call line or bingo, the site checks the card and the host awards the prize. Ties on the same ball are supported.
- **Credits (optional):** price per card, payments, pot, and prize split between line and bingo. It is only a tally: the site never charges or pays anything.
- **Guided mode (optional):** each player can have numbers marked automatically and be alerted when they have a line or bingo.
- **Ball draw only:** to play with printed 90-number cards. Nobody else connects: the host draws the balls, awards the prizes and runs the pot by hand.
- **Display:** Spanish and English, colour themes for the whole room, full screen, and a layout for any device and orientation.

## How to play

1. The host opens the site, taps "I'm the host" and creates a room.
2. Players scan the QR code or open the link shown in "Connection", enter their name and choose their cards.
3. The host taps "Start game". From then on, cards cannot be changed until the next game.
4. Players mark their numbers and call line or bingo. The host confirms each prize.

The "i" button on the site has the full guide.

## Connection and privacy

- In games with connected players, the host's device acts as the server: devices connect directly to it with WebRTC (PeerJS), so the host's page must stay open and visible. Ball draw only needs no connection.
- A connection server introduces the devices. If a direct connection is not possible, a relay forwards the encrypted data.
- Games are saved only in the players' and host's browsers. There are no accounts, and nothing about a game is stored in this repository or on the server.
- 50 players have been tested in simulation, on a single machine. With more than 10, use the most powerful device as the host.

## Self-hosting

```sh
git clone https://github.com/dasehe/EBingo.git
cd EBingo/server
cp .env.example .env     # set your domain
docker compose up -d --build
```

This includes the site, the connection server and HTTPS. Details, and how to do it without Docker, are in [server/README.md](server/README.md).

## Versions

Changes in each version are listed in [CHANGELOG.md](CHANGELOG.md). To publish, update `VERSION` in `js/ui.js`, the `?v=` in `index.html` and the changelog; `node test/i18n.test.js` fails if they do not match.

## Files

- `js/game.js`: rules and game state, in the host's browser.
- `js/net.js`: connection between devices. `js/operator.js` and `js/player.js`: the host and player screens.
- `config.js`: connection server used by the site; empty means the public PeerJS one. `server/`: everything for self-hosting.
- `js/theme.js`: room theme (colours) and its editor.
- `js/cards.js`: the cards; the first 100 are fixed. Do not change or reorder them.
- Languages: each browser picks its own with the ES/EN button in the header. Texts are written in Spanish inside `t` (or `tm` if they are saved or sent), and their English translation goes in `js/i18n.js`. `node test/i18n.test.js` fails if one is missing.

There is no build step: serve the folder with any web server, for example `python3 -m http.server`, and open it in the browser.

## Tests

```sh
node test/game.test.js   # rules, cards, credits and ball draw only
node test/i18n.test.js   # translations and version numbers
```

## License

© 2027 [dasehe](https://github.com/dasehe). Free software under the [GNU AGPL 3.0](LICENSE).

Includes peerjs 1.5.5 (MIT), qrcode-generator 2.0.4 (MIT), jsQR 1.4.0 (Apache 2.0) and Lilita One (OFL 1.1), each under its own license.
