# Flota Turquesa

Hundir la flota online, en aguas del Caribe: con un amigo por enlace, con quien esté conectado o
contra la máquina. Sin registro y sin compilar nada.

```bash
npm start        # http://localhost:3005 (PORT y HOST lo cambian)
npm test         # reglas, máquina, música, cielo, idiomas y servidor
npm run test:navegador   # una partida entera entre dos Chrome (necesita @playwright/test)
```

Aquí dentro usa el `ws` del proyecto de arriba. Si se mueve la carpeta a otro sitio: `npm install`.

- `web/reglas.js`: las reglas, comunes al servidor y al navegador.
- `web/agua.js`: el agua y los tiburones (WebGL, sin dependencias). `demo/` la enseña con controles.
- `web/barcos.js` y `web/veleros.js`: los dibujos de la flota, moderna o de vela. Es una preferencia de
  cada jugador: reglas y servidor no cambian. `web/juego.js`: la interfaz.
- `web/armas.js`: los dibujos de las armas especiales (avión, torpedo y salva; con la vela, loro, brulote
  y andanada). Lo que hacen está en `web/reglas.js`.
- `web/letra/`: Fredoka, servida desde aquí, con su licencia.
- `banner/`: el banner de 234 × 60 para webs amigas; `node banner/exportar.mjs` lo vuelve a generar.
- `web/idiomas.js` y `web/idiomas/`: español, inglés, francés, alemán, italiano y portugués. El
  servidor no manda textos, solo datos: cada jugador lee la partida en su idioma.
- `web/costa.js`: islas con palmeras y arrecifes en los huecos que deja cada pantalla. La arena, las
  olas de la orilla y el coral los pinta `agua.js` (opción `islas`).
- `web/cielo.js`: la luz según la partida: atardece con los impactos y hay tormenta cuando a alguien
  le queda un barco (opciones `tarde` y `tormenta` de `agua.js`).
- `web/fauna.js`: la ballena o el kraken que asoman de vez en cuando y los delfines de la victoria.
- `web/compositor.js` y `web/musica.js`: la música, que se compone sobre la marcha (calipso o vals
  marinero, según la flota) y sigue la partida. `web/sonido.js`: los efectos.
- `servidor/servidor.js`: salas, turnos y plazos. Manda a cada jugador solo lo que puede saber: los
  barcos del rival a flote no salen del servidor hasta el final.
- `servidor/maquina.js`: los tres niveles; juega con la misma información que una persona.
- `texturas/`: el agua en archivo, en bucle y sin costuras.

Las salas se guardan en `data/` (fuera de git), así que un reinicio no corta las partidas.

Reglas: los barcos no se tocan, ni en diagonal; quien acierta repite (se puede quitar); 40 s por
turno. A los tres turnos seguidos sin disparar (dos si se ha ido la conexión) se pierde. Contra la
máquina no hay reloj.

Armas especiales (se eligen al crear la partida): una de cada por jugador, en lugar del disparo del
turno y mientras siga a flote el barco que la lleva. El avión descubre 3 × 3 casillas y cede el turno; el
torpedo recorre una fila hasta el primer barco; la salva dispara cinco veces en cruz. Cada una ahorra
entre dos y cinco turnos de media.
