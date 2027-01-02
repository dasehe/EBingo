# EBingo

Online 90-ball bingo that only needs a browser. The host creates a room and draws the balls; up to 50 players join with the link or the QR code, enter their name and choose 1 to 5 cards out of the 250 available.

Devices connect directly to each other with WebRTC (PeerJS), so the host's page must stay open and visible during the game. There is also a ball-draw-only mode, without connected players, to play with printed cards. The site is available in Spanish and English.

**Demo with the current version:** https://dasehe.github.io/EBingo/

## Self-hosting

```sh
git clone https://github.com/dasehe/EBingo.git
cd EBingo/server
cp .env.example .env     # set your domain
docker compose up -d --build
```

This includes the site, the connection server and HTTPS. Details, and how to do it without Docker, are in [server/README.md](server/README.md).

## License

© 2027 [dasehe](https://github.com/dasehe). Free software under the [GNU AGPL 3.0](LICENSE).

Includes peerjs 1.5.5 (MIT), qrcode-generator 2.0.4 (MIT), jsQR 1.4.0 (Apache 2.0) and Lilita One (OFL 1.1), each under its own license.

## Versions

Changes in each version are listed in [CHANGELOG.md](CHANGELOG.md). To publish, update `VERSION` in `js/ui.js`, the `?v=` in `index.html` and the changelog; `node test/i18n.test.js` fails if they do not match.

## Files

- `js/game.js`: rules and game state, in the host's browser.
- `js/net.js`: connection between devices. `js/operator.js` and `js/player.js`: the host and player screens.
- `config.js`: connection server used by the site; empty means the public PeerJS one. `server/`: everything for self-hosting.
- `js/theme.js`: room theme (colours) and its editor.
- `js/cards.js`: the cards; the first 100 are fixed. Do not change or reorder them.
- Rules test: `node test/game.test.js`.
- Languages: each browser picks its own with the ES/EN button in the header. Texts are written in Spanish inside `t` (or `tm` if they are saved or sent), and their English translation goes in `js/i18n.js`. `node test/i18n.test.js` fails if one is missing.
