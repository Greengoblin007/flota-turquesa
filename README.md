<div align="center">

# Flota Turquesa

**Hundir la flota online, en aguas del Caribe.**

Con un amigo por enlace, con quien esté conectado o contra la máquina.<br>
En el navegador, sin registro y en seis idiomas.

<img src="imagenes/portada.jpg" alt="Portada de Flota Turquesa: cinco barcos de colores sobre agua turquesa y el panel para empezar una partida" width="860">

</div>

> **In English:** online battleships on animated Caribbean water. Play a friend by link, whoever is
> online, or the computer. No sign-up, no build step, one runtime dependency. The game speaks
> English, Spanish, French, German, Italian and Portuguese; run it with `npm install && npm start`.

## Una partida

<div align="center">
<img src="imagenes/partida.webp" alt="Animación: dos disparos seguidos hunden el acorazado del rival" width="860">
</div>

- **El agua está viva.** Oleaje, reflejos, salpicaduras y tiburones que la cruzan, pintados con WebGL y
  sin ninguna librería.
- **El cielo sigue la partida.** Atardece con los impactos y se desata una tormenta cuando a alguien le
  queda un solo barco.
- **Dos flotas.** Moderna, con mirilla de francotirador, o de vela, con catalejo de latón. Cada jugador
  elige la suya, aunque juegue contra la otra.
- **La música se compone sola.** Calipso o vals marinero, según la flota, y cambia con la partida. No
  hay ninguna grabación.
- **Hay algo más ahí abajo.** De vez en cuando asoma una ballena o un kraken, y los delfines celebran
  las victorias.

<table>
  <tr>
    <td width="50%"><img src="imagenes/colocar.jpg" alt="Colocación de la flota de vela en el tablero"><br><sub><b>Coloca tu flota:</b> arrastra para mover, toca para girar</sub></td>
    <td width="50%"><img src="imagenes/armas.jpg" alt="Combate con armas especiales: la andanada marca una cruz de cinco casillas"><br><sub><b>Armas especiales:</b> la andanada, a punto de caer</sub></td>
  </tr>
  <tr>
    <td><img src="imagenes/tormenta.jpg" alt="Tormenta sobre el tablero cuando al rival le queda un barco"><br><sub><b>Tormenta:</b> al rival le queda un barco</sub></td>
    <td><img src="imagenes/victoria.jpg" alt="Pantalla de victoria con un delfín y un kraken junto al tablero"><br><sub><b>Victoria:</b> con delfín y kraken</sub></td>
  </tr>
</table>

### También en el móvil

<div align="center">
<img src="imagenes/movil-colocar.jpg" alt="Colocar la flota en el móvil" width="260">
&nbsp;&nbsp;
<img src="imagenes/movil-combate.jpg" alt="Combate en el móvil" width="260">
</div>

## Ponlo en marcha

Hace falta [Node.js](https://nodejs.org). No hay nada que compilar.

```bash
git clone https://github.com/Greengoblin007/flota-turquesa.git
cd flota-turquesa
npm install
npm start
```

Y a jugar en <http://localhost:3005>. Para probar una partida entre dos, abre el enlace de invitación
en otra ventana.

| Variable | Por defecto | Para qué |
| --- | --- | --- |
| `PORT` | `3005` | El puerto |
| `HOST` | `127.0.0.1` | Dónde escucha; con `0.0.0.0` se puede entrar desde otros aparatos de tu red |

Las salas se guardan en `data/`, fuera de git, así que un reinicio no corta las partidas.

## Reglas

- Cada jugador coloca su flota en un tablero de 10 × 10. Los barcos no se tocan, ni en diagonal.
- Quien acierta, repite. Se puede quitar al crear la partida.
- Gana quien hunde antes toda la flota contraria.
- Hay 40 segundos por turno. A los tres turnos seguidos sin disparar se pierde (dos, si se ha ido la
  conexión). Contra la máquina no hay reloj.
- Dos flotas para elegir: la **clásica**, de 5 barcos, o la **de cuaderno**, de 10.
- La máquina tiene tres niveles y juega con la misma información que una persona.

### Armas especiales

Son opcionales y se eligen al crear la partida. Hay una de cada por jugador: se usa en lugar del
disparo del turno, y solo mientras siga a flote el barco que la lleva.

| Flota moderna | Flota de vela | Qué hace |
| --- | --- | --- |
| Avión | Loro | Descubre una zona de 3 × 3, sin dañarla, y cede el turno |
| Torpedo | Brulote | Recorre una fila hasta dar con el primer barco |
| Salva | Andanada | Dispara cinco veces, en cruz |

## Cómo está hecho

JavaScript sin framework en el navegador, y Node con WebSocket en el servidor. La única dependencia
para jugar es [`ws`](https://github.com/websockets/ws).

**No se puede hacer trampa mirando la red.** El navegador solo manda intenciones («disparo aquí») y el
servidor decide. A cada jugador le cuenta solo lo que puede saber: los barcos del rival que siguen a
flote no salen del servidor hasta el final.

**Cada uno lee la partida en su idioma.** El servidor no manda textos, solo datos.

<details>
<summary><b>Mapa del código</b></summary>

| Dónde | Qué hay |
| --- | --- |
| `servidor/servidor.js` | Salas, turnos y plazos |
| `servidor/maquina.js` | Los tres niveles de la máquina |
| `web/reglas.js` | Las reglas, comunes al servidor y al navegador |
| `web/juego.js` | La interfaz |
| `web/agua.js` | El agua, los tiburones, la arena y el coral, en WebGL. `demo/` la enseña con controles |
| `web/cielo.js` | La luz y el tiempo, según la partida |
| `web/costa.js` | Islas y arrecifes, en los huecos que deja cada pantalla |
| `web/fauna.js` | La ballena, el kraken y los delfines |
| `web/barcos.js`, `web/veleros.js` | Los dibujos de las dos flotas |
| `web/armas.js` | Los dibujos de las armas especiales |
| `web/compositor.js`, `web/musica.js` | La música: quien la compone y quien la toca |
| `web/sonido.js` | Los efectos |
| `web/idiomas.js`, `web/idiomas/` | Español, inglés, francés, alemán, italiano y portugués |
| `texturas/` | El agua en archivo, en bucle y sin costuras |
| `banner/` | El banner de 234 × 60; `node banner/exportar.mjs` lo vuelve a generar |

</details>

### Pruebas

```bash
npm test                 # reglas, máquina, música, cielo, idiomas y servidor
npm run test:navegador   # partidas enteras en Chrome (usa el que tengas instalado)
```

## Créditos

Dibujos, agua, música y programa propios. Proyecto personal sin ánimo de lucro.

La letra es [Fredoka](https://github.com/hafontia/Fredoka-One), con licencia
[SIL Open Font](web/letra/OFL.txt).
