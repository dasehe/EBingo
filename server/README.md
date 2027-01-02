# Self-hosting EBingo

This folder runs the site and the server that introduces the devices to each other, so you depend neither on GitHub Pages nor on the public PeerJS server. Games are not stored on the server: they stay in each player's browser.

## With Docker (recommended)

You need a server with Docker, a domain pointing to it, and ports 80 and 443 open.

```sh
git clone https://github.com/dasehe/EBingo.git
cd EBingo/server
cp .env.example .env
nano .env                # set your domain in DOMAIN
docker compose up -d --build
```

Open `https://your-domain`. The HTTPS certificate is requested and renewed automatically.

- **Update:** `git pull && docker compose up -d --build`
- **Stop:** `docker compose down`
- **See what is going on:** `docker compose logs -f`

## Without Docker

You need Node 18 or later.

```sh
git clone https://github.com/dasehe/EBingo.git
cd EBingo/server
npm ci --omit=dev
npm start                # http://localhost:8080 (change the port with PORT=…)
```

For other devices to join, put an HTTPS proxy with WebSocket support in front of it. With [Caddy](https://caddyserver.com/), `caddy reverse-proxy --from your-domain --to localhost:8080` is enough.

## On a local network, without a domain

Set `DOMAIN` to the server's IP, for example `192.168.1.20`. The certificate will not come from a known authority, so each device will show a warning that has to be accepted, and some browsers may refuse to connect. This does not happen with a domain.

## Difficult networks (optional)

Devices connect directly to each other. To find one another they use Google's STUN server and, if that fails, the PeerJS relay, which forwards the encrypted data. To stop depending on those too, install a TURN server such as [coturn](https://github.com/coturn/coturn) and set it in `ICE_SERVERS` in the `.env` file, which includes an example. Anyone who opens the site can see that username and password: use ones created just for this.

## License

If you modify EBingo and offer it on your server, the [AGPL 3.0](../LICENSE) requires you to give its users access to the modified code.
