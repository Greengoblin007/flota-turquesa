// Los nombres que empiezan por vocal eliden la preposición: «Eaux d’Anne»
const de = (q) => (/^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(q) ? `d’${q}` : `de ${q}`);

export default {
  descripcion: 'La bataille navale en ligne, dans les eaux des Caraïbes. Joue avec un ami grâce à un lien, avec quelqu’un en ligne ou contre l’ordinateur. Gratuit et sans inscription.',
  lema: 'La bataille navale, dans les eaux des Caraïbes',
  idioma: 'Langue',

  nombre: 'Ton nom', marinero: 'Matelot',
  tusBarcos: 'Tes bateaux', modernos: 'Modernes', vela: 'À voile',
  reto: '{quien} te défie à la bataille navale', entrar: 'Rejoindre la partie', otraCosa: 'Jouer à autre chose',
  amigo: 'Jouer avec un ami', rapida: 'Trouver un adversaire', maquina: 'Contre l’ordinateur',
  hayAlguien: 'Quelqu’un cherche un adversaire en ce moment.',
  enJuego: ({ n }) => `${n} ${n === 1 ? 'partie' : 'parties'} en cours en ce moment.`,
  reglas: 'Règles de la partie', flota: 'Flotte',
  clasica: 'Classique', clasicaNota: '5 bateaux, de cinq à deux cases',
  cuaderno: 'Papier quadrillé', cuadernoNota: '10 bateaux, dont quatre d’une seule case',
  repetir: 'Qui touche rejoue', laMaquina: 'L’ordinateur', facil: 'Facile', normal: 'Normal', dificil: 'Difficile',
  rapidaNota: 'Avec un adversaire en ligne, on joue toujours avec la flotte classique et qui touche rejoue.',
  sonido: 'Son', musica: 'Musique', efectos: 'Effets',

  buscando: 'Recherche d’un adversaire…', buscandoNota: 'La partie commence dès que quelqu’un arrive.',
  invita: 'Invite ton adversaire', invitaNota: 'Envoie-lui le lien. La partie commence dès son arrivée.',
  copiar: 'Copier le lien', copiado: 'Lien copié', compartir: 'Je te défie à la bataille navale',
  mientras: 'Jouer contre l’ordinateur', cancelar: 'Annuler',

  coloca: 'Place ta flotte', listo: 'Prêt', flotaLista: 'Flotte prête', azar: 'Placer au hasard', salir: 'Quitter',
  esperandoA: ({ quien }) => `En attente ${de(quien)}…`, pegados: 'Les bateaux ne peuvent pas se toucher, même en diagonale.',
  arrastra: 'Fais glisser les bateaux pour les déplacer et touche-les pour les tourner.',
  barcoColocado: ({ barco, n, vertical, sitio, mal }) => `${barco}, ${n} ${n === 1 ? 'case' : 'cases'}, ${vertical ? 'vertical' : 'horizontal'} en ${sitio}${mal ? ', trop près d’un autre' : ''}`,

  tuFlota: 'Ta flotte', aguasDe: ({ quien }) => `Eaux ${de(quien)}`, aguasMaquina: 'Eaux de l’ordinateur',
  tuTurno: 'À toi de jouer', turnoDe: 'À {quien} de jouer', turnoMaquina: 'À l’ordinateur de jouer', avisoTurno: 'À toi de jouer !',
  empiezas: 'Tu commences. Choisis une case dans ses eaux.', empieza: 'Ton adversaire commence.',
  hundes: '{sitio} : tu as coulé {barco} !', tocas: '{sitio} : touché.', tocasRepites: '{sitio} : touché. Tu rejoues.', fallas: '{sitio} : à l’eau.',
  teHunde: '{sitio} : {tuyo} a coulé.', teToca: '{sitio} : tu es touché.', falla: '{sitio} : tir à l’eau.',
  sinConexion: '{quien} n’a plus de connexion. Sans retour rapide, tu gagnes.',
  casillaAgua: 'à l’eau', casillaTocado: 'touché', casillaLibre: 'pas de bateau', hundido: 'coulé',
  frases: 'Messages', frase0: 'Bonne chance !', frase1: 'Joli tir !', frase2: 'Il s’en est fallu de peu !', frase3: 'En avant toute !', frase4: 'Glou, glou, glou…', frase5: 'Bien joué !',

  victoria: 'Victoire !', derrota: 'Tu as perdu',
  ganaHundida: 'Tu as coulé toute sa flotte.', pierdeHundida: '{quien} a coulé ta flotte.', pierdeHundidaMaquina: 'L’ordinateur a coulé ta flotte.',
  ganaAbandono: '{quien} a abandonné.', pierdeAbandono: 'Tu as abandonné.',
  ganaAusente: '{quien} ne joue plus.', pierdeAusente: 'Tu as passé trop de tours sans tirer.',
  resumen: 'Précision : {yo} %, la sienne {el} %. Score : {a} à {b}.',
  revancha: 'Revanche', seHaIdo: 'Adversaire parti', esperando: 'En attente…', aceptarRevancha: 'Accepter la revanche',
  abandonar: 'Abandonner', seguro: 'Abandonner la partie ?', seguroNota: 'Cela comptera comme une défaite.', seguir: 'Continuer',

  reconectando: 'Pas de connexion. Nouvel essai…', otraPestana: 'La partie continue dans un autre onglet.',
  errorNoexiste: 'Cette partie n’existe plus.', errorLlena: 'Cette partie a déjà commencé.',
  errorLleno: 'Il n’y a plus de place pour l’instant. Réessaie dans un moment.', errorMuchas: 'Tu as créé beaucoup de parties d’affilée. Réessaie dans un moment.',
  errorFlota: 'Ce placement n’est pas valable.', errorServidor: 'Quelque chose s’est mal passé. Réessaie.',

  // Pie de página
  pie: 'Flota Turquesa\u00a0: la bataille navale à jouer dans le navigateur. Projet personnel à but non lucratif.',
  comoSeJuega: 'Comment jouer',
  creditos: 'Crédits',
  compartirWeb: 'Partager',
  privacidad: 'Confidentialité',
  cerrar: 'Fermer',
  invitacionWeb: 'Une partie de bataille navale\u00a0? Gratuit, dans le navigateur.',
  webs: 'Sites amis',
  webHotel: 'Hotel\u00a0: le jeu de société des hôtels, en ligne et gratuit',
  webOro: 'Oro Negro\u00a0: le jeu de société du pétrole, en ligne et gratuit',
  comoLista: [
    'Chacun place sa flotte sur une grille de 10\u00a0×\u00a010. Les bateaux ne peuvent pas se toucher, même en diagonale.',
    'À tour de rôle, on choisit une case dans les eaux adverses\u00a0: à l’eau, touché ou coulé.',
    'Qui touche rejoue (on peut désactiver cette règle en créant la partie).',
    'La première personne qui coule toute la flotte adverse gagne.',
    'Contre une autre personne, on a 40 secondes par tour. Trois tours de suite sans tirer, et la partie est perdue.',
  ],
  creditosLista: [
    ['Le jeu', 'Dessins, eau animée et programme originaux. Projet personnel à but non lucratif.'],
    ['Musique et effets', 'Composés et joués par le jeu lui-même pendant la partie\u00a0: il n’y a aucun enregistrement.'],
    ['Police', 'Fredoka (Milena Brandão et Hafontia), sous licence SIL Open Font.'],
  ],
  privacidadLista: [
    'Ce site n’utilise ni cookies, ni publicité, ni inscription, et ne compte pas les visites.',
    'Ton navigateur garde sur ton appareil ton nom, tes réglages et ta place dans la partie.',
    'Le serveur garde les parties tant qu’elles durent, pour qu’un redémarrage ne les coupe pas, avec le nom que tu choisis.',
    'Pour éviter les abus, le serveur garde en mémoire, pendant une heure environ, l’adresse IP qui a créé chaque partie.',
    'La police vient de Google Fonts\u00a0: Google reçoit donc ton adresse IP à l’ouverture de la page. Tout le reste est servi depuis ce site.',
  ],

  posesivos: { 'le ': 'ton ', 'la ': 'ta ' },
  barcos: {
    moderna: { portaaviones: 'le porte-avions', acorazado: 'le cuirassé', crucero: 'le croiseur', submarino: 'le sous-marin', patrullera: 'le patrouilleur', lancha: 'la vedette' },
    vela: { portaaviones: 'le galion', acorazado: 'le vaisseau de ligne', crucero: 'la caravelle', submarino: 'le bateau pirate', patrullera: 'la goélette', lancha: 'le canot' },
  },
};
