# Bingo online

Bingo de 90 bolas en red, solo con el navegador. El operador crea una sala y lleva el bombo; hasta 10 jugadores entran con el enlace o el QR, ponen su nombre y eligen de 1 a 6 cartones de los 100 disponibles.

Los móviles se conectan directamente entre sí con WebRTC (PeerJS), así que la página del operador debe quedar abierta y a la vista durante la partida.

Todo está en `index.html`. Incluye peerjs 1.5.5 (MIT), qrcode-generator 2.0.4 (MIT) y Lilita One (OFL 1.1).
