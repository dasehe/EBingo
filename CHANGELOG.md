# Changelog

Each new feature raises the second number (0.1.0 → 0.2.0) and each fix or adjustment the third (0.1.0 → 0.1.1).

## v0.6.4 · 2027-01-02

- The host description makes clear that the device acts as the server only in games with connected players.

## v0.6.3 · 2027-01-02

- "I'm the host" on the start page now describes the whole role, including that the host's device acts as the server when players join.

## v0.6.2 · 2027-01-02

- The help and the warnings now match the room: with players, ball draw only, or player, and with or without credits. The start page still shows the full guide.

## v0.6.1 · 2027-01-02

- The README now covers every feature, how to play, privacy, limits and tests, with screenshots.
- The in-app help and the About window are up to date with the latest features.

## v0.6.0 · 2027-01-02

- Automatic drawing is now a mode that stays highlighted while it is on. In that mode the big button stops and continues; in manual mode it draws a ball.
- Options that are turned on are highlighted.

## v0.5.1 · 2027-01-02

- Prizes now read "on ball number 7" instead of "ball 7", on screen and in the voice, also when checking a card.

## v0.5.0 · 2027-01-02

- New "Ball draw only" option when creating a room, to play with printed 90-number cards. No players join and no connection is needed: the host draws the balls and awards or undoes the prizes. With credits, the host runs the whole pot by hand.

## v0.4.0 · 2027-01-02

- Up to 50 players, no longer labelled experimental.
- Fixed: when many players joined at once, one of them could take about 15 seconds longer to connect.

## v0.3.2 · 2027-01-02

- Folders, documentation, server settings and code comments are now in English. The `servidor` folder is now `server`, and `DOMINIO` is now `DOMAIN`.

## v0.3.1 · 2027-01-02

- With a room already created, another one cannot be created until it is deleted, just as players have to leave theirs.

## v0.3.0 · 2027-01-02

- Folder to self-host EBingo, with Docker or Node, without depending on the public PeerJS server.

## v0.2.0 · 2027-01-02

- Guided mode: each player can turn on an alert for when they have a line or bingo, which highlights the button and the card at that moment.

## v0.1.3 · 2027-01-02

- With automatic marking on, the option to mark a number on all cards is hidden, because it is already covered. It returns when automatic marking is turned off.

## v0.1.2 · 2027-01-02

- Marking a tapped number on all of your cards is available in every room. Guided mode only controls automatic marking.

## v0.1.1 · 2027-01-02

- The option to play for credits explains what it does when creating the room.

## v0.1.0 · 2027-01-02

First numbered version.

- Rooms with their own name or ID, joined by QR code, ID or link. Up to 50 players; more than 10 is experimental.
- 250 cards, 1 to 5 per player.
- Manual or automatic drawing, with voice. Each ball is shown once it has reached everyone.
- Line and bingo calls, checked by the site and confirmed by the host.
- Optional credits: price per card, payments, pot and prize split.
- Optional guided mode, allowed when creating the room.
- Colour themes for the whole room, with a custom palette.
- Spanish and English, help, full screen, and a layout that adapts to any device and orientation.
- GNU AGPL 3.0 license.
