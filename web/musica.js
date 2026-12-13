// Los instrumentos y el director. Todo se sintetiza; compositor.js decide las notas.
import { ESTILOS, acorde, aMidi, crearCompositor } from './compositor.js';

const VOLUMEN = 0.95;
const ADELANTO = 0.3; // segundos que se programan por delante
const hercios = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function crearMusica(ctx, destino, azar = Math.random) {
  const ganancia = (v, a) => { const g = ctx.createGain(); g.gain.value = v; g.connect(a); return g; };
  const salida = ganancia(0, destino);       // encendido y apagado
  const hueco = ganancia(1, salida);         // baja un momento con cada disparo
  const mezcla = ganancia(VOLUMEN, hueco);

  // Ruido y sala (una reverberación hecha de ruido que se apaga)
  const muestras = (seg, f) => {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seg), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = f(i / d.length);
    return b;
  };
  const ruido = muestras(3, () => azar() * 2 - 1);
  const sala = ctx.createConvolver();
  sala.buffer = muestras(1.9, (x) => (azar() * 2 - 1) * (1 - x) ** 3.2);
  sala.connect(ganancia(0.5, mezcla));

  // Una pista por papel: así la partida las sube y las baja sin cortar notas
  const pista = (eco) => { const g = ganancia(0, mezcla); g.connect(ganancia(eco, sala)); return g; };
  const pistas = { acordes: pista(0.35), bajo: pista(0), ritmo: pista(0.12), melodia: pista(0.45), tambor: pista(0.2), gaviotas: pista(1), lluvia: pista(0) };
  pistas.gaviotas.gain.value = 1;

  // --- Instrumentos ---
  // Cada nota nace en silencio: si no, se cuela una muestra a todo volumen y suena un chasquido
  const apagada = () => { const g = ctx.createGain(); g.gain.value = 0; return g; };
  const envolver = (a, t, vol, ataque, dura) => {
    const g = apagada();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    g.connect(a);
    return g;
  };
  const onda = (a, tipo, f, t, dura, desafina = 0) => {
    const o = ctx.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(f, t); o.detune.value = desafina;
    o.connect(a); o.start(t); o.stop(t + dura + 0.02);
    return o;
  };
  const filtro = (a, tipo, f, q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; x.connect(a); return x; };
  const golpe = (a, t, f, dura, vol, tipo = 'highpass') => {
    const s = ctx.createBufferSource();
    s.buffer = ruido;
    s.connect(filtro(envolver(a, t, vol, 0.004, dura), tipo, f));
    s.start(t, azar() * 2); s.stop(t + dura + 0.02);
  };
  const parche = (a, t, f, dura, vol) => onda(envolver(a, t, vol, 0.004, dura), 'sine', f * 1.7, t, dura).frequency.exponentialRampToValueAtTime(f, t + 0.06);

  // Steel drum: parciales casi armónicos que se apagan antes cuanto más agudos
  const acero = (a, f, t, vol) => [[1, 1, 1.1], [2.003, 0.5, 0.7], [3.01, 0.16, 0.36], [4.05, 0.07, 0.2]]
    .forEach(([k, v, d]) => onda(envolver(a, t, vol * v, 0.006, d), 'sine', f * k, t, d));
  // Cuerda pulsada, tipo ukelele
  const cuerda = (a, f, t, vol, dura = 0.5) => {
    const e = filtro(envolver(a, t, vol, 0.005, dura), 'lowpass', Math.min(4200, f * 5));
    onda(e, 'triangle', f, t, dura); onda(e, 'triangle', f * 2, t, dura, 4);
  };
  // Acordeón: dos lengüetas algo desafinadas, que respiran
  const acordeon = (a, f, t, vol, dura) => {
    const g = apagada(), suelta = Math.min(0.12, dura * 0.3);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol, t + dura - suelta);
    g.gain.linearRampToValueAtTime(0, t + dura);
    g.connect(a);
    const x = filtro(g, 'lowpass', 1700);
    onda(x, 'sawtooth', f, t, dura, -7); onda(x, 'sawtooth', f, t, dura, 8);
  };
  // Flauta: casi un seno, con soplo y vibrato en las notas largas
  const flauta = (a, f, t, vol, dura) => {
    const g = apagada(), fin = t + dura;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.045);
    g.gain.linearRampToValueAtTime(vol * 0.8, Math.max(t + 0.06, fin - 0.09));
    g.gain.linearRampToValueAtTime(0, fin);
    g.connect(a);
    const o = onda(g, 'sine', f, t, dura), dos = ganancia(0.16, g), tres = ganancia(0.05, g);
    onda(dos, 'sine', f * 2, t, dura); onda(tres, 'sine', f * 3, t, dura);
    if (dura > 0.4) {
      const v = apagada();
      v.gain.setValueAtTime(0, t + 0.15); v.gain.linearRampToValueAtTime(f * 0.007, t + 0.45);
      v.connect(o.frequency);
      onda(v, 'sine', 5.2, t, dura);
    }
    golpe(a, t, f * 2, Math.min(0.12, dura), vol * 0.22, 'bandpass');
  };
  const grave = (a, f, t, vol, dura) => { onda(envolver(a, t, vol, 0.012, dura), 'sine', f, t, dura); onda(envolver(a, t, vol * 0.3, 0.012, dura * 0.6), 'triangle', f * 2, t, dura * 0.6); };
  const colchon = (a, f, t, vol, dura) => {
    const g = apagada();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dura * 0.35); g.gain.linearRampToValueAtTime(0, t + dura * 1.25);
    g.connect(a);
    onda(g, 'sine', f, t, dura * 1.25, -4); onda(g, 'triangle', f, t, dura * 1.25, 4);
  };

  // --- El mar: ruido filtrado que sube y baja con dos vaivenes que no coinciden ---
  function mar() {
    for (const [f, vol, vaiven, inicio] of [[420, 0.085, 0.085, 0], [1500, 0.022, 0.061, 1.3]]) {
      const s = ctx.createBufferSource(), g = ganancia(vol, mezcla), lento = ctx.createOscillator(), hondo = ganancia(vol * 0.75, g.gain);
      s.buffer = ruido; s.loop = true;
      s.connect(filtro(g, 'lowpass', f));
      lento.frequency.value = vaiven; lento.connect(hondo);
      s.start(0, inicio); lento.start();
    }
  }
  function llover() {
    for (const [tipo, f, vol] of [['highpass', 3800, 0.02], ['bandpass', 900, 0.03]]) {
      const s = ctx.createBufferSource();
      s.buffer = ruido; s.loop = true;
      s.connect(filtro(ganancia(vol, pistas.lluvia), tipo, f, 0.5));
      s.start(0, vol * 40);
    }
  }
  function gaviota(t) {
    const veces = 2 + Math.floor(azar() * 3), tono = 1150 + azar() * 350, vol = 0.010 + azar() * 0.008;
    for (let i = 0; i < veces; i++) {
      const x = t + i * (0.3 + azar() * 0.05), o = onda(filtro(envolver(pistas.gaviotas, x, vol, 0.05, 0.26), 'bandpass', 1700, 1.2), 'sawtooth', tono * 0.8, x, 0.26);
      o.frequency.linearRampToValueAtTime(tono * 1.25, x + 0.07);
      o.frequency.exponentialRampToValueAtTime(tono * 0.72, x + 0.26);
    }
  }

  // --- Partituras: qué toca cada uno en el paso p del compás ---
  let escena = { combate: false, mio: false, tension: false };
  const al = (v) => v * (0.88 + azar() * 0.24); // ninguna nota suena igual que la anterior

  const TOCAR = {
    moderna(e, c, p, t, s) {
      const notas = acorde(c.raiz).map((g) => hercios(aMidi(e, g % 7)));
      if (p === 0) for (const f of notas) colchon(pistas.acordes, f / 2, t, 0.020, s * 16);
      if (!escena.combate) {
        if (p % 4 === 0) cuerda(pistas.acordes, notas[[0, 1, 2, 1][p / 4]], t, al(0.075), 0.9);
        return;
      }
      if (p % 4 === 2) notas.forEach((f, i) => cuerda(pistas.acordes, f, t + i * 0.012, al(0.042), 0.2));
      const b = { 0: 0, 6: 4, 8: 0, 14: 4 }[p];
      if (b !== undefined) grave(pistas.bajo, hercios(aMidi(e, ((c.raiz + b) % 7) - 14)), t, al(0.21), s * (p % 8 ? 1.9 : 5));
      if (p % 2 === 0) golpe(pistas.ritmo, t, 5200, p % 4 === 2 ? 0.075 : 0.04, al(p % 4 === 2 ? 0.045 : 0.022));
      const conga = { 6: 190, 7: 190, 11: 240, 14: 160 }[p];
      if (conga) parche(pistas.ritmo, t, conga, 0.2, al(0.07));
      if (p % 8 === 0 || p === 3 || p === 11 || p === 14) parche(pistas.tambor, t, p % 8 ? 88 : 66, 0.34, al(0.2));
    },
    vela(e, c, p, t, s) {
      const notas = acorde(c.raiz).map((g) => hercios(aMidi(e, g % 7)));
      if (!escena.combate) {
        if (p === 0) for (const f of notas) acordeon(pistas.acordes, f, t, 0.017, s * 6.1);
        return;
      }
      if (p === 2 || p === 4) for (const f of notas) acordeon(pistas.acordes, f, t, al(0.032), s * 1.3);
      if (p === 0) { grave(pistas.bajo, hercios(aMidi(e, c.raiz - 14)), t, al(0.22), s * 2.6); parche(pistas.ritmo, t, 92, 0.3, al(0.12)); }
      if (p === 2 || p === 4 || p === 5) golpe(pistas.ritmo, t, 2600, 0.05, al(p === 5 ? 0.014 : 0.026), 'bandpass');
      if (p === 0 || p === 3 || p === 5) parche(pistas.tambor, t, p ? 84 : 60, 0.4, al(0.22));
    },
  };
  const CANTAR = {
    moderna: (f, t, dura) => acero(pistas.melodia, f, t, al(0.13)),
    vela: (f, t, dura) => flauta(pistas.melodia, f, t, al(0.085), Math.max(0.16, dura * 0.94)),
  };

  // --- El director ---
  let estilo = 'moderna', compositor = null, compas = null, paso = 0, cuando = 0, sueltas = 0, proximaGaviota = 0, reloj = null;

  function mezclar(t = ctx.currentTime) {
    const { combate, mio, tension } = escena;
    const niveles = { acordes: 1, bajo: combate ? 1 : 0, ritmo: combate ? (mio ? 1 : 0.75) : 0, melodia: !combate ? 0.55 : mio ? 1 : 0.12, tambor: combate && tension ? 1 : 0, lluvia: tension ? 1 : 0, gaviotas: tension ? 0 : 1 };
    // Al rival se le cede el sitio despacio: con turnos cortos, la melodía solo se aleja un poco
    for (const [k, v] of Object.entries(niveles)) pistas[k].gain.setTargetAtTime(v, t, k === 'lluvia' ? 2.5 : k === 'melodia' && !mio ? 0.9 : 0.35);
  }

  function programar(hasta) {
    const e = ESTILOS[estilo];
    while (cuando < hasta) {
      const s = 60 / (e.pulso * (escena.combate && escena.tension ? 1.09 : 1)) / e.porPulso;
      if (paso === 0) { compas = compositor.compas(); sueltas = azar() < 0.55 ? 1 : 0; }
      TOCAR[estilo](e, compas, paso, cuando, s);
      // En calma, solo alguna nota suelta de la melodía
      const n = compas.melodia.find((x) => x.p === paso);
      if (n && (escena.combate || sueltas-- > 0)) CANTAR[estilo](hercios(aMidi(e, n.g)), cuando, (escena.combate ? n.d : e.pasos * 0.8) * s);
      if (cuando > proximaGaviota) { if (proximaGaviota) gaviota(cuando); proximaGaviota = cuando + 22 + azar() * 40; }
      cuando += s;
      paso = (paso + 1) % e.pasos;
    }
  }

  function empezar() {
    if (reloj) return;
    cuando = ctx.currentTime + 0.15;
    paso = 0;
    reloj = setInterval(() => {
      // Si el navegador ha frenado la pestaña, se sigue desde ahora en vez de correr a alcanzarlo
      if (cuando < ctx.currentTime) cuando = ctx.currentTime + 0.05;
      programar(ctx.currentTime + ADELANTO);
    }, 80);
    salida.gain.cancelScheduledValues(ctx.currentTime);
    salida.gain.setTargetAtTime(1, ctx.currentTime, 0.9);
  }
  function parar() {
    clearInterval(reloj);
    reloj = null;
    salida.gain.cancelScheduledValues(ctx.currentTime);
    salida.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  }

  mar();
  llover();
  compositor = crearCompositor(estilo, azar);
  mezclar();

  return {
    empezar, parar,
    get sonando() { return reloj !== null; },
    elegir(nuevo) {
      if (nuevo === estilo || !ESTILOS[nuevo]) return;
      estilo = nuevo;
      compositor = crearCompositor(estilo, azar);
      paso = 0;
    },
    escena(nueva) { escena = { ...escena, ...nueva }; mezclar(); },
    /** Deja sitio a un efecto. */
    apartar(cuanto = 0.45, seg = 0.5) {
      const t = ctx.currentTime;
      hueco.gain.cancelScheduledValues(t);
      hueco.gain.setTargetAtTime(cuanto, t, 0.03);
      hueco.gain.setTargetAtTime(1, t + seg, 0.35);
    },
    /** Para grabar con un OfflineAudioContext: lo programa todo de una vez. */
    grabar(seg) { salida.gain.value = 1; cuando = 0.05; programar(seg); },
  };
}
