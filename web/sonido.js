// Efectos sintetizados: nada que descargar.
let ctx = null, ruido = null;
let mudo = false;
const pendientes = [];
/** Llama a f(ctx) en cuanto se pueda sonar: ya, o con el primer toque. */
export function conAudio(f) { ctx ? f(ctx) : pendientes.push(f); }
/** Avisa de cada efecto que suena, para que la música le deje sitio. */
export const avisos = { suena: null };
try { mudo = localStorage.getItem('flota-mudo') === '1'; } catch {}

export const estaMudo = () => mudo;
export function silenciar(v) {
  mudo = v;
  try { localStorage.setItem('flota-mudo', v ? '1' : '0'); } catch {}
}

// El navegador solo deja sonar después de que la persona toque algo
addEventListener('pointerdown', preparar);
addEventListener('keydown', preparar);
function preparar() {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return; }
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const f of pendientes.splice(0)) f(ctx);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function soplo({ tipo = 'lowpass', de, a, dura, vol, espera = 0 }) {
  const t = ctx.currentTime + espera, f = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.createBufferSource();
  s.buffer = ruido; s.loop = true; f.type = tipo;
  f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(t); s.stop(t + dura);
}
function nota({ de, a = de, dura, vol, espera = 0, onda = 'sine' }) {
  const t = ctx.currentTime + espera, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = onda; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(a, t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dura);
}

const EFECTOS = {
  disparo() { soplo({ de: 900, a: 200, dura: 0.16, vol: 0.12 }); },
  agua() { soplo({ tipo: 'bandpass', de: 1800, a: 380, dura: 0.55, vol: 0.3 }); nota({ de: 420, a: 130, dura: 0.22, vol: 0.1 }); },
  tocado() { soplo({ de: 1500, a: 90, dura: 0.5, vol: 0.5 }); nota({ de: 150, a: 45, dura: 0.4, vol: 0.4 }); },
  hundido() {
    EFECTOS.tocado();
    soplo({ de: 700, a: 60, dura: 1.1, vol: 0.4, espera: 0.16 });
    for (let i = 0; i < 6; i++) nota({ de: 260 + i * 45, a: 420 + i * 60, dura: 0.09, vol: 0.07, espera: 0.5 + i * 0.11 });
  },
  avion() { for (let i = 0; i < 3; i++) nota({ de: 84 + i * 43, a: 70 + i * 36, dura: 1.15, vol: 0.035, onda: 'sawtooth' }); soplo({ tipo: 'bandpass', de: 500, a: 1500, dura: 1.1, vol: 0.05 }); },
  loro() { for (let i = 0; i < 3; i++) { nota({ de: 1500, a: 900, dura: 0.12, vol: 0.05, espera: i * 0.26, onda: 'sawtooth' }); soplo({ tipo: 'bandpass', de: 2600, a: 1500, dura: 0.12, vol: 0.06, espera: i * 0.26 }); } },
  torpedo() { soplo({ tipo: 'bandpass', de: 300, a: 900, dura: 0.9, vol: 0.2 }); for (let i = 0; i < 7; i++) nota({ de: 300 + (i % 3) * 70, a: 480 + (i % 3) * 90, dura: 0.07, vol: 0.035, espera: i * 0.11 }); },
  brulote() { soplo({ de: 700, a: 260, dura: 1, vol: 0.18 }); for (let i = 0; i < 9; i++) soplo({ tipo: 'highpass', de: 2200, a: 1500, dura: 0.035, vol: 0.13, espera: i * 0.1 + (i % 2) * 0.03 }); },
  andanada() { for (let i = 0; i < 5; i++) soplo({ de: 900, a: 160, dura: 0.18, vol: 0.13, espera: i * 0.09 }); },
  visto() { for (let i = 0; i < 2; i++) nota({ de: 1180, a: 1150, dura: 0.5, vol: 0.06 / (1 + i * 1.6), espera: i * 0.28 }); },
  nada() { nota({ de: 420, a: 330, dura: 0.3, vol: 0.05 }); },
  turno() { nota({ de: 660, dura: 0.14, vol: 0.07 }); nota({ de: 880, dura: 0.2, vol: 0.07, espera: 0.1 }); },
  trueno() { soplo({ de: 320, a: 45, dura: 2.6, vol: 0.2 }); soplo({ de: 140, a: 40, dura: 3.4, vol: 0.16, espera: 0.35 }); },
  ballena() { soplo({ tipo: 'bandpass', de: 900, a: 2600, dura: 0.9, vol: 0.1 }); nota({ de: 190, a: 130, dura: 1.6, vol: 0.05, espera: 0.5 }); },
  kraken() { for (let i = 0; i < 7; i++) nota({ de: 120 + i * 14, a: 210 + i * 22, dura: 0.12, vol: 0.06, espera: 0.5 + i * 0.13 }); },
  delfines() { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) nota({ de: 2100 + j * 260, a: 3000 + j * 200, dura: 0.07, vol: 0.022, espera: 0.6 + i * 1.5 + j * 0.09 }); },
  frase() { nota({ de: 520, a: 700, dura: 0.1, vol: 0.06 }); },
  gana() { [523, 659, 784, 1047].forEach((f, i) => nota({ de: f, dura: 0.35, vol: 0.09, espera: i * 0.13, onda: 'triangle' })); },
  pierde() { [440, 392, 330, 262].forEach((f, i) => nota({ de: f, dura: 0.4, vol: 0.07, espera: i * 0.17, onda: 'triangle' })); },
};

export function sonar(nombre) {
  if (mudo || ctx?.state !== 'running') return;
  avisos.suena?.(nombre);
  EFECTOS[nombre]();
}
