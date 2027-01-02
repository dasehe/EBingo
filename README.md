# EBingo

Bingo de 90 bolas en red, solo con el navegador. El administrador crea una sala y lleva el bombo; hasta 50 jugadores (más de 10, de forma experimental) entran con el enlace o el QR, ponen su nombre y eligen de 1 a 5 cartones de los 250 disponibles.

Los dispositivos se conectan directamente entre sí con WebRTC (PeerJS), así que la página del administrador debe quedar abierta y a la vista durante la partida.

**Demo con la versión actual:** https://dasehe.github.io/EBingo/

## Servidor propio

```sh
git clone https://github.com/dasehe/EBingo.git
cd EBingo/servidor
cp .env.example .env     # escribe tu dominio
docker compose up -d --build
```

Incluye la web, el servidor de conexión y el HTTPS. Los detalles, y cómo hacerlo sin Docker, están en [servidor/README.md](servidor/README.md).

## Licencia

© 2027 [dasehe](https://github.com/dasehe). Software libre bajo la [GNU AGPL 3.0](LICENSE).

Incluye peerjs 1.5.5 (MIT), qrcode-generator 2.0.4 (MIT), jsQR 1.4.0 (Apache 2.0) y Lilita One (OFL 1.1), cada uno con su propia licencia.

## Versiones

Los cambios de cada versión están en [CHANGELOG.md](CHANGELOG.md). Al publicar se cambia `VERSION` en `js/ui.js`, los `?v=` de `index.html` y el registro; `node test/i18n.test.js` avisa si no coinciden.

## Archivos

- `js/game.js`: reglas y estado de la partida, en el navegador del administrador.
- `js/net.js`: conexión entre dispositivos. `js/operator.js` y `js/player.js`: las dos pantallas.
- `config.js`: servidor de conexión que usa la web; vacío, el público de PeerJS. `servidor/`: todo para el servidor propio.
- `js/theme.js`: tema de la sala (colores) y su editor.
- `js/cards.js`: los cartones; los 100 primeros son fijos. No cambiar ni reordenar.
- Prueba de las reglas: `node test/game.test.js`.
- Idiomas: cada navegador elige el suyo con el botón ES/EN de la cabecera. Los textos se escriben en español dentro de `t` (o `tm` si se guardan o se envían) y su traducción va en `js/i18n.js`. `node test/i18n.test.js` avisa si falta alguna.
