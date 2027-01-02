# EBingo en un servidor propio

Esta carpeta pone en marcha la web y el servidor que presenta a los dispositivos entre sí. Así no se depende de GitHub Pages ni del servidor público de PeerJS. Las partidas no se guardan en el servidor: siguen en el navegador de cada uno.

## Con Docker (recomendado)

Necesitas un servidor con Docker, un dominio que apunte a él y los puertos 80 y 443 abiertos.

```sh
git clone https://github.com/dasehe/EBingo.git
cd EBingo/servidor
cp .env.example .env
nano .env                # escribe tu dominio en DOMINIO
docker compose up -d --build
```

Abre `https://tu-dominio`. El certificado HTTPS se pide y se renueva solo.

- **Actualizar:** `git pull && docker compose up -d --build`
- **Parar:** `docker compose down`
- **Ver qué pasa:** `docker compose logs -f`

## Sin Docker

Necesitas Node 18 o posterior.

```sh
cd EBingo/servidor
npm ci --omit=dev
npm start                # http://localhost:8080 (cambia el puerto con PORT=…)
```

Para que entren otros dispositivos, ponle delante un proxy con HTTPS que admita WebSocket. Con [Caddy](https://caddyserver.com/) basta con `caddy reverse-proxy --from tu-dominio --to localhost:8080`.

## En una red local, sin dominio

Pon la IP del servidor en `DOMINIO`, por ejemplo `192.168.1.20`. El certificado no será de una autoridad conocida, así que cada dispositivo mostrará un aviso que hay que aceptar, y algunos navegadores pueden negarse a conectar. Con un dominio no ocurre.

## Redes difíciles (opcional)

Los dispositivos se conectan directamente. Para encontrarse usan el STUN de Google y, si no lo consiguen, el relé de PeerJS, que reenvía los datos cifrados. Para no depender tampoco de ellos, instala un servidor TURN como [coturn](https://github.com/coturn/coturn) y ponlo en `ICE_SERVERS` del archivo `.env`, donde hay un ejemplo. Ese usuario y clave los ve cualquiera que abra la web: usa unos solo para esto.

## Licencia

Si cambias EBingo y lo ofreces en tu servidor, la [AGPL 3.0](../LICENSE) pide que des a sus usuarios acceso al código modificado.
