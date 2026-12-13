// Los barcos van en acusativo: en las frases siempre son lo que se hunde.
// Un nombre acabado en s, x o z no lleva otra s: «Max’ Gewässer»
const s = (q) => (/[sßxz]$/i.test(q) ? `${q}’` : `${q}s`);

export default {
  descripcion: 'Schiffe versenken online, in karibischen Gewässern. Spiel per Link mit Freunden, mit jemandem, der gerade online ist, oder gegen den Computer. Kostenlos und ohne Anmeldung.',
  lema: 'Schiffe versenken in der Karibik',
  idioma: 'Sprache',

  nombre: 'Dein Name', marinero: 'Kapitän',
  tusBarcos: 'Deine Schiffe', modernos: 'Modern', vela: 'Segelschiffe',
  reto: '{quien} fordert dich zum Schiffeversenken heraus', entrar: 'Mitspielen', otraCosa: 'Etwas anderes spielen',
  amigo: 'Mit Freunden spielen', rapida: 'Gegner suchen', maquina: 'Gegen den Computer',
  hayAlguien: 'Gerade sucht jemand einen Gegner.',
  enJuego: ({ n }) => `Gerade ${n === 1 ? 'läuft' : 'laufen'} ${n} ${n === 1 ? 'Spiel' : 'Spiele'}.`,
  reglas: 'Spielregeln', flota: 'Flotte',
  clasica: 'Klassisch', clasicaNota: '5 Schiffe, von fünf bis zwei Feldern',
  cuaderno: 'Wie auf Papier', cuadernoNota: '10 Schiffe, vier davon mit nur einem Feld',
  repetir: 'Wer trifft, schießt noch mal', laMaquina: 'Der Computer', facil: 'Leicht', normal: 'Normal', dificil: 'Schwer',
  rapidaNota: 'Bei der Gegnersuche wird immer mit der klassischen Flotte gespielt, und wer trifft, schießt noch mal.',
  sonido: 'Ton', musica: 'Musik', efectos: 'Effekte',

  buscando: 'Gegner wird gesucht…', buscandoNota: 'Es geht los, sobald jemand kommt.',
  invita: 'Lade deinen Gegner ein', invitaNota: 'Schick den Link. Das Spiel beginnt, sobald ihr zu zweit seid.',
  copiar: 'Link kopieren', copiado: 'Link kopiert', compartir: 'Ich fordere dich zum Schiffeversenken heraus',
  mientras: 'Gegen den Computer spielen', cancelar: 'Abbrechen',

  coloca: 'Stell deine Flotte auf', listo: 'Fertig', flotaLista: 'Flotte bereit', azar: 'Neu mischen', salir: 'Verlassen',
  esperandoA: 'Warten auf {quien}…', pegados: 'Schiffe dürfen sich nicht berühren, auch nicht diagonal.',
  arrastra: 'Zieh die Schiffe, um sie zu bewegen, und tippe sie an, um sie zu drehen.',
  barcoColocado: ({ barco, n, vertical, sitio, mal }) => `${barco}, ${n} ${n === 1 ? 'Feld' : 'Felder'}, ${vertical ? 'senkrecht' : 'waagerecht'} auf ${sitio}${mal ? ', zu nah an einem anderen' : ''}`,

  tuFlota: 'Deine Flotte', aguasDe: ({ quien }) => `${s(quien)} Gewässer`, aguasMaquina: 'Gewässer des Computers',
  tuTurno: 'Du bist dran', turnoDe: '{quien} ist dran', turnoMaquina: 'Der Computer ist dran', avisoTurno: 'Du bist dran!',
  empiezas: 'Du fängst an. Wähl ein Feld in den gegnerischen Gewässern.', empieza: 'Dein Gegner fängt an.',
  hundes: '{sitio}: Du hast {barco} versenkt!', tocas: '{sitio}: Treffer.', tocasRepites: '{sitio}: Treffer. Noch ein Schuss.', fallas: '{sitio}: Wasser.',
  teHunde: '{sitio}: Dein Gegner hat {tuyo} versenkt.', teToca: '{sitio}: Du wurdest getroffen.', falla: '{sitio}: daneben.',
  sinConexion: '{quien} hat keine Verbindung mehr. Ohne baldige Rückkehr gewinnst du.',
  casillaAgua: 'Wasser', casillaTocado: 'Treffer', casillaLibre: 'kein Schiff', hundido: 'versenkt',
  frases: 'Kurznachrichten', frase0: 'Viel Glück!', frase1: 'Guter Schuss!', frase2: 'Das war knapp!', frase3: 'Volle Kraft voraus!', frase4: 'Blubb, blubb, blubb…', frase5: 'Gutes Spiel!',

  victoria: 'Sieg!', derrota: 'Du hast verloren',
  ganaHundida: 'Du hast die ganze Flotte versenkt.', pierdeHundida: '{quien} hat deine Flotte versenkt.', pierdeHundidaMaquina: 'Der Computer hat deine Flotte versenkt.',
  ganaAbandono: '{quien} hat aufgegeben.', pierdeAbandono: 'Du hast aufgegeben.',
  ganaAusente: '{quien} spielt nicht mehr.', pierdeAusente: 'Du hast zu viele Runden nicht geschossen.',
  resumen: 'Trefferquote: du {yo} %, Gegner {el} %. Spielstand: {a} zu {b}.',
  revancha: 'Revanche', seHaIdo: 'Gegner ist weg', esperando: 'Warten…', aceptarRevancha: 'Revanche annehmen',
  abandonar: 'Aufgeben', seguro: 'Spiel aufgeben?', seguroNota: 'Das zählt als Niederlage.', seguir: 'Weiterspielen',

  reconectando: 'Keine Verbindung. Neuer Versuch…', otraPestana: 'Du spielst in einem anderen Tab weiter.',
  errorNoexiste: 'Dieses Spiel gibt es nicht mehr.', errorLlena: 'Dieses Spiel hat schon begonnen.',
  errorLleno: 'Gerade ist kein Platz für weitere Spiele. Versuch es später noch mal.', errorMuchas: 'Du hast viele Spiele hintereinander erstellt. Versuch es später noch mal.',
  errorFlota: 'Diese Aufstellung ist nicht erlaubt.', errorServidor: 'Etwas ist schiefgelaufen. Versuch es noch mal.',

  // Pie de página
  pie: 'Flota Turquesa: Schiffe versenken im Browser. Ein persönliches, nicht kommerzielles Projekt.',
  comoSeJuega: 'Spielanleitung',
  creditos: 'Mitwirkende',
  compartirWeb: 'Teilen',
  privacidad: 'Datenschutz',
  cerrar: 'Schließen',
  invitacionWeb: 'Lust auf eine Runde Schiffe versenken? Kostenlos im Browser.',
  webs: 'Befreundete Seiten',
  webHotel: 'Hotel: das Hotel-Brettspiel, online und kostenlos',
  webOro: 'Oro Negro: das Erdöl-Brettspiel, online und kostenlos',
  comoLista: [
    'Beide stellen ihre Flotte auf einem Spielfeld von 10\u00a0×\u00a010 auf. Schiffe dürfen sich nicht berühren, auch nicht diagonal.',
    'Abwechselnd wählt ihr ein Feld in den gegnerischen Gewässern: Wasser, Treffer oder versenkt.',
    'Wer trifft, schießt noch mal (lässt sich beim Erstellen des Spiels abschalten).',
    'Wer zuerst die ganze gegnerische Flotte versenkt, gewinnt.',
    'Gegen andere Personen hat man 40 Sekunden pro Zug. Wer dreimal hintereinander nicht schießt, verliert.',
  ],
  creditosLista: [
    ['Das Spiel', 'Eigene Zeichnungen, eigenes animiertes Wasser und eigener Code. Ein persönliches, nicht kommerzielles Projekt.'],
    ['Musik und Effekte', 'Das Spiel komponiert und spielt sie selbst, während du spielst: Es gibt keine Aufnahmen.'],
    ['Schrift', 'Fredoka (Milena Brandão und Hafontia), unter der SIL Open Font License.'],
  ],
  privacidadLista: [
    'Diese Seite nutzt keine Cookies, keine Werbung und keine Anmeldung und zählt keine Besuche.',
    'Dein Browser speichert deinen Namen, deine Einstellungen und deinen Platz im Spiel auf deinem Gerät.',
    'Der Server speichert Spiele, solange sie dauern, damit ein Neustart sie nicht abbricht, mit dem Namen, den du wählst.',
    'Gegen Missbrauch merkt sich der Server etwa eine Stunde lang im Arbeitsspeicher, von welcher IP-Adresse Spiele erstellt wurden.',
    'Die Schrift kommt von Google Fonts, daher erhält Google beim Öffnen der Seite deine IP-Adresse. Alles andere kommt direkt von hier.',
  ],

  posesivos: { 'den ': 'deinen ', 'das ': 'dein ', 'die ': 'deine ' },
  barcos: {
    moderna: { portaaviones: 'den Flugzeugträger', acorazado: 'das Schlachtschiff', crucero: 'den Kreuzer', submarino: 'das U-Boot', patrullera: 'das Patrouillenboot', lancha: 'das Motorboot' },
    vela: { portaaviones: 'die Galeone', acorazado: 'das Linienschiff', crucero: 'die Karavelle', submarino: 'das Piratenschiff', patrullera: 'den Schoner', lancha: 'das Beiboot' },
  },
};
