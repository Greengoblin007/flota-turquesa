export default {
  descripcion: 'Hundir la flota online, en aguas del Caribe. Juega con un amigo por enlace, con quien esté conectado o contra la máquina. Gratis y sin registro.',
  lema: 'Hundir la flota, en aguas del Caribe',
  idioma: 'Idioma',

  // Portada
  nombre: 'Tu nombre', marinero: 'Marinero',
  tusBarcos: 'Tus barcos', modernos: 'Modernos', vela: 'De vela',
  reto: '{quien} te reta a hundir la flota', entrar: 'Entrar en la partida', otraCosa: 'Jugar a otra cosa',
  amigo: 'Jugar con un amigo', rapida: 'Buscar rival', maquina: 'Contra la máquina',
  hayAlguien: 'Hay alguien buscando rival ahora mismo.',
  enJuego: ({ n }) => `${n} ${n === 1 ? 'partida' : 'partidas'} en juego ahora mismo.`,
  reglas: 'Reglas de la partida', flota: 'Flota',
  clasica: 'Clásica', clasicaNota: '5 barcos, de cinco a dos casillas',
  cuaderno: 'De cuaderno', cuadernoNota: '10 barcos, cuatro de una sola casilla',
  sinRepetir: 'Sin repetir',
  repetir: 'Quien acierta, repite', laMaquina: 'La máquina', facil: 'Fácil', normal: 'Normal', dificil: 'Difícil',
  rapidaNota: 'Al buscar rival se juega siempre con la flota clásica y repitiendo al acertar. Sin armas especiales.',
  sonido: 'Sonido', musica: 'Música', efectos: 'Efectos',

  // Espera
  buscando: 'Buscando rival…', buscandoNota: 'Empezaréis en cuanto llegue alguien.',
  invita: 'Invita a tu rival', invitaNota: 'Mándale el enlace. La partida empieza cuando entre.',
  copiar: 'Copiar enlace', copiado: 'Enlace copiado', compartir: 'Te reto a hundir la flota',
  mientras: 'Jugar contra la máquina', cancelar: 'Cancelar',

  // Colocar
  coloca: 'Coloca tu flota', listo: 'Listo', flotaLista: 'Flota lista', azar: 'Otra al azar', salir: 'Salir',
  esperandoA: 'Esperando a {quien}…', pegados: 'Los barcos no pueden tocarse, ni en diagonal.',
  arrastra: 'Arrastra los barcos para moverlos y tócalos para girarlos.',
  barcoColocado: ({ barco, n, vertical, sitio, mal }) => `${barco}, ${n} ${n === 1 ? 'casilla' : 'casillas'}, ${vertical ? 'vertical' : 'horizontal'} en ${sitio}${mal ? ', demasiado cerca de otro' : ''}`,

  // Combate
  tuFlota: 'Tu flota', aguasDe: 'Aguas de {quien}', aguasMaquina: 'Aguas de la máquina',
  tuTurno: 'Tu turno', turnoDe: 'Turno de {quien}', turnoMaquina: 'Turno de la máquina', avisoTurno: '¡Tu turno!',
  empiezas: 'Empiezas tú. Elige una casilla de sus aguas.', empieza: 'Empieza tu rival.',
  hundes: '{sitio}: ¡has hundido {barco}!', tocas: '{sitio}: tocado.', tocasRepites: '{sitio}: tocado. Repites.', fallas: '{sitio}: agua.',
  teHunde: '{sitio}: te ha hundido {barco}.', teToca: '{sitio}: te ha dado.', falla: '{sitio}: ha fallado.',
  sinConexion: '{quien} se ha quedado sin conexión. Si no vuelve pronto, ganas tú.',
  casillaAgua: 'agua', casillaTocado: 'tocado', casillaLibre: 'sin barco', hundido: 'hundido',
  frases: 'Frases', frase0: '¡Suerte!', frase1: '¡Buen tiro!', frase2: '¡Por los pelos!', frase3: '¡A toda máquina!', frase4: 'Glu, glu, glu…', frase5: '¡Buena partida!',

  // Final
  victoria: '¡Victoria!', derrota: 'Has perdido',
  ganaHundida: 'Has hundido toda su flota.', pierdeHundida: '{quien} ha hundido tu flota.', pierdeHundidaMaquina: 'La máquina ha hundido tu flota.',
  ganaAbandono: '{quien} ha abandonado.', pierdeAbandono: 'Has abandonado.',
  ganaAusente: '{quien} ha dejado de jugar.', pierdeAusente: 'Has estado demasiados turnos sin disparar.',
  resumen: 'Puntería: {yo} %, la suya {el} %. Marcador: {a} a {b}.',
  revancha: 'Revancha', seHaIdo: 'Se ha ido', esperando: 'Esperando…', aceptarRevancha: 'Aceptar revancha',
  abandonar: 'Abandonar', seguro: '¿Abandonar la partida?', seguroNota: 'Contará como derrota.', seguir: 'Seguir jugando',

  // Avisos
  reconectando: 'Sin conexión. Reintentando…', otraPestana: 'Sigues la partida en otra pestaña.',
  errorNoexiste: 'Esa partida ya no existe.', errorLlena: 'Esa partida ya ha empezado.',
  errorLleno: 'Ahora mismo no caben más partidas. Prueba en un rato.', errorMuchas: 'Has creado muchas partidas seguidas. Prueba en un rato.',
  errorFlota: 'Esa colocación no vale.', errorServidor: 'Algo ha fallado. Prueba otra vez.',

  // Armas especiales
  armasEspeciales: 'Armas especiales',
  armasNota: 'Tres ventajas de un solo uso por partida',
  armasPierdes: 'Si te hunden el barco, pierdes su arma.',
  notaAvion: 'Descubre una zona de 3\u00a0×\u00a03, sin dañarla.',
  notaTorpedo: 'Recorre una fila y da en el primer barco que encuentra.',
  notaAndanada: 'Cinco disparos en cruz.',
  apuntaAvion: 'elige el centro de la zona.',
  apuntaTorpedo: 'elige una fila. Entra por el lado más cercano.',
  apuntaAndanada: 'elige el centro de la cruz.',
  apuntaCon: '{arma}: {como}',
  armaUsada: 'ya usada',
  armaPerdida: 'perdida con su barco',
  casillaVisto: 'barco a la vista',
  ves: ({ sitio, n }) => `${sitio}: ${n === 1 ? 'barco a la vista en 1 casilla.' : `barco a la vista en ${n} casillas.`}`,
  noVes: '{sitio}: nada a la vista.',
  teVe: ({ sitio, n }) => `${sitio}: ${n === 1 ? 'te ha visto 1 casilla con barco.' : `te ha visto ${n} casillas con barco.`}`,
  noTeVe: '{sitio}: no te ha visto ningún barco.',
  armas: {
    moderna: { avion: 'Avión', torpedo: 'Torpedo', andanada: 'Salva' },
    vela: { avion: 'Loro', torpedo: 'Brulote', andanada: 'Andanada' },
  },

  // Pie de página
  pie: 'Flota Turquesa: hundir la flota para jugar en el navegador. Proyecto personal sin ánimo de lucro.',
  comoSeJuega: 'Cómo se juega',
  creditos: 'Créditos',
  compartirWeb: 'Compartir',
  privacidad: 'Privacidad',
  cerrar: 'Cerrar',
  invitacionWeb: '¿Echamos una partida a hundir la flota? Gratis y en el navegador.',
  webs: 'Webs amigas',
  webHotel: 'Hotel: el juego de mesa de hoteles, online y gratis',
  webOro: 'Oro Negro: el juego de mesa del petróleo, online y gratis',
  comoLista: [
    'Cada jugador coloca su flota en un tablero de 10\u00a0×\u00a010. Los barcos no pueden tocarse, ni en diagonal.',
    'Por turnos, elegís una casilla de las aguas del rival: agua, tocado o hundido.',
    'Quien acierta, repite (se puede quitar al crear la partida).',
    'Gana quien hunde antes toda la flota contraria.',
    'Contra otra persona hay 40 segundos por turno. Tras tres turnos seguidos sin disparar se pierde la partida.',
    'Con armas especiales, cada jugador tiene tres ventajas de un solo uso, que gastan su disparo: descubrir una zona de 3\u00a0×\u00a03, lanzar un torpedo por una fila y disparar cinco veces en cruz. Cada una va en un barco: si se hunde, se pierde.',
  ],
  creditosLista: [
    ['El juego', 'Dibujos, agua animada y programa propios. Proyecto personal sin ánimo de lucro.'],
    ['Música y efectos', 'Los compone y los toca el propio juego mientras juegas: no hay ninguna grabación.'],
    ['Tipografía', 'Fredoka (Milena Brandão y Hafontia), con licencia SIL Open Font.'],
  ],
  privacidadLista: [
    'Esta web no usa cookies, ni publicidad, ni registro, y no cuenta las visitas.',
    'Tu navegador guarda en tu equipo tu nombre, tus ajustes y tu asiento en la partida.',
    'El servidor guarda las partidas mientras duran, para que un reinicio no las corte, con el nombre que eliges.',
    'Para evitar abusos, el servidor recuerda en memoria, durante una hora más o menos, desde qué dirección IP se crean las partidas.',
    'Todo, letra incluida, se sirve desde aquí mismo: tu navegador no habla con nadie más.',
  ],

  posesivos: { 'el ': 'tu ', 'la ': 'tu ' },
  barcos: {
    moderna: { portaaviones: 'el portaaviones', acorazado: 'el acorazado', crucero: 'el crucero', submarino: 'el submarino', patrullera: 'la patrullera', lancha: 'la lancha' },
    vela: { portaaviones: 'el galeón', acorazado: 'el navío', crucero: 'la carabela', submarino: 'el barco pirata', patrullera: 'la goleta', lancha: 'el bote' },
  },
};
