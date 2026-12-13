/*
 * Agua caribeña animada (WebGL 1, sin dependencias).
 *
 *   const agua = crearAgua(canvas, { brillo: 0.7 });
 *   agua.salpicar(x, y);          // onda en píxeles CSS, relativos al canvas
 *   agua.ajustar({ oleaje: 1 });  // cambia opciones en marcha
 *   agua.ajustar({ tarde: 1 });   // el tiempo cambia poco a poco: tarde, tormenta
 *   agua.destruir();
 *
 * Se carga con <script src="agua.js"> o con import './agua.js'; en ambos casos
 * deja la función en globalThis.crearAgua.
 */
{
  const PALETAS = {
    //          orilla     somera     turquesa   honda
    laguna:   ['#f6eeda', '#cbf4eb', '#9be5e0', '#76d2d8'],
    arrecife: ['#d9f3e4', '#a9e8e0', '#74d3d4', '#4fb6c9'],
    orilla:   ['#f9ecd2', '#dcf5ea', '#aee9e2', '#86d6da'],
  };

  // La luz de la tarde y la tormenta, claras a propósito: encima se lee texto oscuro
  const OCASO = ['#fff0d8', '#fbdde0', '#bcdcee', '#92c9e2'];
  const GALERNA = ['#e6efee', '#cfe2e4', '#b4d2d8', '#a2c5d0'];

  const INICIALES = {
    paleta: 'laguna',  // nombre de PALETAS o cuatro colores #rrggbb, de orilla a honda
    velocidad: 1,      // 0 = quieta
    oleaje: 0.6,       // 0..1, cuánto se mece y deforma
    brillo: 0.65,      // 0..1, red de luz del fondo y destellos
    fondo: 0.6,        // 0..1, contraste entre bancos de arena y zonas hondas
    tiburones: 0,      // 0..4 siluetas nadando bajo la superficie
    islas: [],         // [{ x, y, r, semilla, coral }] en px CSS; coral: arrecife sumergido
    tarde: 0,          // 0 mediodía .. 1 puesta de sol; cambia poco a poco
    tormenta: 0,       // 0 calma .. 1 lluvia, olas y sin sol; también poco a poco
    largoTiburon: 120, // px CSS; los hay algo menores
    escala: 120,       // px CSS por celda de luz: más alto, agua más cercana
    resolucion: 1.5,   // tope de devicePixelRatio
  };

  const MAX_ONDAS = 8;
  const MAX_TIBURONES = 4;
  const MAX_ISLAS = 4;
  const VIDA_ONDA = 4;     // segundos
  const CAMBIO = 3.5;      // segundos que tarda, más o menos, en cambiar el tiempo
  const BUCLE = 24;        // segundos; todo el movimiento es periódico en este tiempo
  const PERIODO = 16;      // celdas; el dibujo se repite sin costura cada PERIODO celdas

  const VERTICE = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  const FRAGMENTO = `
precision highp float;
uniform vec2 u_tam;
uniform float u_celda, u_per, u_tau, u_oleaje, u_brillo, u_fondo, u_tarde, u_tormenta, u_rayo;
uniform vec2 u_deriva;
uniform vec3 u_col[4];
uniform vec4 u_ondas[${MAX_ONDAS}];   // x, y (celdas), edad (s), fuerza
uniform vec4 u_tib[${MAX_TIBURONES}];      // x, y (celdas), rumbo, fase del coletazo
uniform vec2 u_tibForma[${MAX_TIBURONES}]; // largo (celdas), curva del cuerpo
uniform vec4 u_islas[${MAX_ISLAS}];    // x, y, radio (celdas), semilla (negativa: arrecife)
const float TAU = 6.2831853;

vec2 azar(vec2 c, float per) {
  vec3 p = fract(vec3(mod(c, per).xyx) * vec3(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.xx + p.yz) * p.zy);
}

float ruido(vec2 x, float per) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(azar(i, per).x, azar(i + vec2(1, 0), per).x, f.x),
             mix(azar(i + vec2(0, 1), per).x, azar(i + 1., per).x, f.x), f.y);
}

// Distancia al borde entre celdas: las cáusticas son esos bordes.
float red(vec2 x, float per, float fase) {
  vec2 i = floor(x), f = fract(x);
  float a = 9., b = 9.;
  for (int m = -1; m <= 1; m++) for (int n = -1; n <= 1; n++) {
    vec2 g = vec2(float(m), float(n));
    vec2 h = azar(i + g + fase, per);
    vec2 giro = floor(2. + h.yx * 3.);       // vueltas enteras: cierra el bucle
    vec2 r = g - f + .5 + .4 * sin(TAU * (giro * u_tau + h));
    float d = length(r);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return b - a;
}

// Mar de fondo: suma de senos con número entero de crestas por periodo. xy = pendiente, z = altura
vec3 ola(vec2 x, vec2 n, float vueltas, float amp) {
  vec2 k = TAU * n / 8.;
  float f = dot(k, x) - TAU * vueltas * u_tau;
  return amp * vec3(k * cos(f), sin(f));
}

// Silueta de un tiburón visto desde arriba, 0..1. s va del morro (0) a la cola (1).
float tiburon(vec2 q, vec4 t, vec2 forma) {
  vec2 v = (q - t.xy) / forma.x, rumbo = vec2(cos(t.z), sin(t.z));
  float s = .4 - dot(v, rumbo), y = dot(v, vec2(-rumbo.y, rumbo.x));
  if (s < -.05 || s > 1.1 || abs(y) > .6) return 0.;
  float tras = s - .4;
  y -= .5 * forma.y * tras * tras + (.008 + .062 * s * s) * sin(5.2 * s - t.w);
  float a = abs(y);
  float ancho = s < .34 ? .088 * pow(max(s, 0.) / .34, .55)
                        : .011 + .077 * pow(max(0., 1. - (s - .34) / .60), 1.25);
  float d = s > .004 && s < .96 ? ancho - a : -1.;
  d = max(d, .75 * min(s - (.27 + a * .86), .425 + a * .33 - s));              // pectorales
  d = max(d, .75 * min(s - (.63 + a * .95), .690 + a * .40 - s));              // pélvicas
  d = max(d, .80 * min(s - (.90 + a * .62), .950 + a * .30 - s));              // cola
  return smoothstep(-.007, .010, d);
}

// Distancia a la orilla de una isla: negativa en tierra
float orilla(vec2 v, float r, float s) {
  float a = atan(v.y, v.x);
  return length(v) - r * (1. + .085 * sin(3. * a + s) + .05 * sin(5. * a + s * 2.3) + .022 * sin(11. * a + s * 4.1));
}

// Corales: matas redondeadas de colores. rgb = color, a = cuánto tapan
// Cada mata está entera o no está: se decide por su centro, y hacia fuera son más pequeñas
vec4 corales(vec2 q, vec3 isla) {
  vec2 x = q * 3.1, i = floor(x), f = fract(x);
  vec4 c = vec4(0.);
  for (int m = -1; m <= 1; m++) for (int n = -1; n <= 1; n++) {
    vec2 g = vec2(float(m), float(n)), h = azar(i + g + 53., 997.);
    vec2 r = g - f + .2 + .6 * h;
    float lejos = length((x + r) / 3.1 - isla.xy) / isla.z + .3 * (h.x - .5);
    if (lejos > .86) continue;
    float a = atan(r.y, r.x), tam = (.34 + .34 * h.y) * (1. - .45 * smoothstep(.45, .86, lejos));
    float d = length(r) - tam * (1. + .05 * sin(a * 3. + h.y * 9.) + .045 * sin(a * (8. + floor(h.x * 5.)) + h.x * 20.));
    float mata = smoothstep(.05, -.05, d) * step(.18, h.x);
    vec3 tono = h.y < .28 ? vec3(.96, .62, .68) : h.y < .52 ? vec3(.72, .62, .90) : h.y < .82 ? vec3(.97, .78, .52) : vec3(.36, .70, .66);
    // Surcos redondos en unos, puntos en otros, y el lado del sol más claro
    float surco = h.x > .6 ? sin(length(r) * 46.) : sin(r.x * 38.) * sin(r.y * 38.) * 1.4;
    tono *= .97 + .075 * smoothstep(-.2, .9, surco) + .16 * dot(r, vec2(.5, .6));
    tono = mix(tono * .78, tono, smoothstep(0., -.09, d));
    c = mix(c, vec4(tono, 1.), mata);
  }
  return c;
}

// Gotas de lluvia: anillos que se abren y se apagan, cada vez en otro punto de su casilla
float lluvia(vec2 p, float ritmo) {
  vec2 c = floor(p), h = azar(c + 11., 997.);
  float t = u_tau * ritmo + h.x, f = fract(t);
  vec2 sitio = azar(c + mod(floor(t), ritmo) * 7. + 3., 997.);
  float r = length(fract(p) - .28 - .44 * sitio);
  float anillo = exp(-pow((r - f * .27) * 30., 2.)) * (1. - f) * (1. - f);
  return (anillo + .8 * smoothstep(.05, .0, r) * smoothstep(.2, .0, f)) * step(.25, sitio.y);
}

void main() {
  vec2 x = vec2(gl_FragCoord.x, u_tam.y - gl_FragCoord.y) / u_celda;

  float espuma = 0., relieve = 0.;
  vec2 empuje = vec2(0.);
  for (int i = 0; i < ${MAX_ONDAS}; i++) {
    vec4 o = u_ondas[i];
    if (o.w <= 0.) continue;
    vec2 v = x - o.xy;
    float r = length(v) + 1e-4, frente = o.z * .75;
    float vida = o.w * exp(-o.z * 1.1) * smoothstep(0., .12, o.z);
    float banda = exp(-pow((r - frente) * 3.2, 2.));
    float s = sin((r - frente) * 17.) * banda * vida;
    empuje += v / r * s * .16;
    relieve += s * .34;
    espuma += vida * smoothstep(.35, 1., cos((r - frente) * 17. - .8)) * banda * .55;
    espuma += o.w * exp(-o.z * 3.5) * smoothstep(.32, .0, r) * .9;
  }

  vec3 w = ola(x, vec2(1, 2), 3., .100) + ola(x, vec2(-2, 1), 4., .080)
         + ola(x, vec2(3, 1), 5., .045) + ola(x, vec2(-2, 4), 7., .030)
         + ola(x, vec2(5, -3), 9., .016);
  w *= u_oleaje;

  // Lo que hay bajo el agua se ve desplazado por la pendiente de la superficie
  vec2 q = x + w.xy * .55 + empuje;

  float hondo = ruido(q / 4. + .3, u_per / 4.) * .62 + ruido(q / 2., u_per / 2.) * .28
              + ruido(q, u_per) * .10;
  hondo = clamp(.5 + (hondo - .5) * (.5 + 2.6 * u_fondo), 0., 1.);

  // Alrededor de las islas el fondo sube; los arrecifes son manchas de coral
  float costa = 99.;
  vec4 coral = vec4(0.);
  for (int i = 0; i < ${MAX_ISLAS}; i++) {
    vec4 isla = u_islas[i];
    if (isla.z <= 0.) continue;
    if (isla.w > 0.) costa = min(costa, orilla(x + empuje - isla.xy, isla.z, isla.w));
    else {
      float d = length(q - isla.xy) / isla.z;
      if (d < 1.4) {
        vec4 c = corales(q, isla.xyz);
        if (c.a > coral.a) coral = c;
        hondo = mix(hondo, .42, smoothstep(1.1, .4, d));
      }
    }
  }
  hondo *= smoothstep(-.1, 2.1, costa);

  vec3 col = mix(u_col[2], u_col[3], smoothstep(.5, .95, hondo));
  col = mix(col, u_col[1], smoothstep(.56, .2, hondo));
  col = mix(col, u_col[0], smoothstep(.28, .0, hondo) * .75);

  // El bajío es aguamarina muy clara: si fuera color arena, no se vería dónde acaba la playa
  col = mix(col, mix(u_col[1], vec3(1.), .18), smoothstep(1.7, .1, costa) * .9);
  col = mix(col, mix(coral.rgb, u_col[2], .2), coral.a * .92);

  float sombra = 0.;
  for (int i = 0; i < ${MAX_TIBURONES}; i++)
    if (u_tibForma[i].x > 0.) sombra = max(sombra, tiburon(q, u_tib[i], u_tibForma[i]));
  col = mix(col, u_col[3] * vec3(.42, .58, .66), sombra * .40);

  float d1 = red(q + u_deriva, u_per, 0.);
  float d2 = red(q * 1.5 - u_deriva.yx * 1.5 + 4.7, u_per * 1.5, 7.);
  float c1 = exp(-d1 * 8.), c2 = exp(-d2 * 7.);
  float luz = c1 * .50 + c2 * .26 + c1 * c2 * .75;
  luz *= mix(1., .62, hondo) * (1. - .45 * sombra);
  col *= 1. - .07 * u_brillo * smoothstep(.1, .75, d1);
  col = mix(col, mix(vec3(1., 1., .985), vec3(1., .955, .86), u_tarde), clamp(luz * u_brillo * 1.05, 0., .92));

  // Luz del sol desde arriba a la izquierda sobre las olas
  float cara = dot(w.xy, vec2(-.62, -.78)) + relieve;
  col += cara * vec3(.17, .145, .135);

  // Destellos: una estrella por casilla que se enciende un instante
  vec2 e = x * 2., ce = floor(e), he = azar(ce + 31., u_per * 2.);
  vec2 pe = abs(fract(e) - (.3 + .4 * he));
  float chispa = pow(max(0., sin(TAU * (floor(3. + he.x * 4.) * u_tau + he.y))), 60.);
  float forma = .0016 / (pe.x * pe.y * 14. + dot(pe, pe) * 1.6 + .0016);
  col += chispa * forma * smoothstep(.3, .12, max(pe.x, pe.y)) * step(.45, he.y)
       * u_brillo * 1.1;

  if (costa < 1.2) {
    float borde = costa + .045 * sin(TAU * 8. * u_tau + x.x * 1.7 + x.y * 1.3) + .03 * (ruido(x * 5., u_per * 5.) - .5);
    // Olas que llegan a la playa, una detrás de otra, y se deshacen en la orilla
    for (int i = 0; i < 3; i++) {
      float f = fract(u_tau * 6. + float(i) / 3.);
      float linea = borde - .85 * (1. - f);
      float rota = smoothstep(.25, .6, ruido(x * 3. + float(i) * 5., u_per * 3.) + f * .5);
      espuma += exp(-linea * linea * 900.) * smoothstep(0., .35, f) * (.25 + .5 * f) * rota;
    }
    float tierra = smoothstep(.02, -.02, borde);
    vec3 arena = mix(vec3(.985, .915, .775), vec3(.915, .815, .65), smoothstep(-.2, -.02, borde));
    arena *= .985 + .03 * ruido(x * 14., u_per * 14.);
    col = mix(col, arena, tierra);
    espuma = espuma * (1. - tierra) + exp(-borde * borde * 700.) * .9;
  }

  if (u_tormenta > 0.) {
    vec2 p = vec2(x.x * 2. + u_deriva.x * 8., x.y * 7. + w.x * 9.);
    float cresta = ruido(p, u_per * 8.) * .62 + ruido(p * .5 + 9., u_per * 4.) * .38;
    float mar = smoothstep(-.02, .2, costa) * u_tormenta;
    espuma += smoothstep(.70, .80, cresta) * .45 * mar;
    espuma += (lluvia(x * 2.4, 19.) + lluvia(x * 3.3 + 17.3, 23.) * .8) * .8 * mar;
  }

  col = mix(col, vec3(1.), clamp(espuma, 0., .95));

  // Sol bajo por arriba a la izquierda; con la tormenta se va el color y queda luz gris
  vec2 uv = gl_FragCoord.xy / u_tam;
  float sol = smoothstep(1.15, 0., length((uv - vec2(.04, 1.)) * vec2(1., .85)));
  float dorado = u_tarde * (1. - u_tormenta);
  col = mix(col, col * vec3(1.02, .985, .985), dorado);
  col = mix(col, vec3(1., .85, .78), sol * .5 * dorado);
  col = mix(col, mix(vec3(dot(col, vec3(.3, .59, .11))), col, .72) * vec3(.955, .985, 1.), u_tormenta);
  col += u_rayo * vec3(.17, .18, .19);
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;

  const aRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  function crearAgua(canvas, opciones = {}) {
    const op = { ...INICIALES, ...opciones };
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    let tiempo = { tarde: op.tarde, tormenta: op.tormenta }, rayo = 0;
    const colores = () => (Array.isArray(op.paleta) ? op.paleta : PALETAS[op.paleta] || PALETAS.laguna);
    const conTiempo = () => colores().map((hex, i) => {
      const tarde = aRgb(OCASO[i]), gris = aRgb(GALERNA[i]);
      return aRgb(hex).map((c, j) => { const x = c + (tarde[j] - c) * tiempo.tarde; return x + (gris[j] - x) * tiempo.tormenta; });
    });
    function cambiarTiempo(dt) {
      const k = 1 - Math.exp(-dt / CAMBIO);
      for (const c of ['tarde', 'tormenta']) {
        tiempo[c] += (op[c] - tiempo[c]) * k;
        if (Math.abs(op[c] - tiempo[c]) < 0.004) tiempo[c] = op[c];
      }
      rayo *= Math.exp(-dt * 3.2);
    }

    // Sin WebGL queda un degradado con los mismos colores y la misma API
    const pintarReserva = () => {
      tiempo = { tarde: op.tarde, tormenta: op.tormenta };
      const [a, b, c, d] = conTiempo().map((x) => `rgb(${x.map((n) => Math.round(n * 255))})`);
      canvas.style.background = `radial-gradient(circle at 25% 20%, ${a}, ${b} 30%, ${c} 65%, ${d})`;
    };
    if (!gl) {
      pintarReserva();
      return {
        webgl: false, opciones: op, salpicar() {}, relampago() {}, fotograma() {}, destruir() {},
        ajustar(o) { Object.assign(op, o); pintarReserva(); },
      };
    }

    const quieto = matchMedia('(prefers-reduced-motion: reduce)');
    let u, raf = 0, antes = 0, t = 0, visible = true, calidad = 1;
    let suma = 0, medidos = 0, previa = 0, adaptar = true;
    let ondas = [], banco = [];

    function compilar() {
      const prog = gl.createProgram();
      for (const [tipo, fuente] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, fuente);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
          throw new Error('agua.js: ' + gl.getShaderInfoLog(s));
        gl.attachShader(prog, s);
      }
      gl.bindAttribLocation(prog, 0, 'a');
      gl.linkProgram(prog);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      u = new Proxy({}, { get: (m, k) => (k in m ? m[k] : (m[k] = gl.getUniformLocation(prog, 'u_' + k))) });
    }

    const densidad = () => Math.min(devicePixelRatio || 1, op.resolucion) * calidad;

    function medir() {
      const d = densidad();
      const w = Math.max(1, Math.round(canvas.clientWidth * d));
      const h = Math.max(1, Math.round(canvas.clientHeight * d));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }

    function dibujar({ tau, deriva, celda, periodo, conIslas = true }) {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.tam, canvas.width, canvas.height);
      gl.uniform1f(u.celda, celda);
      gl.uniform1f(u.per, periodo);
      gl.uniform1f(u.tau, tau);
      gl.uniform2f(u.deriva, deriva[0], deriva[1]);
      gl.uniform1f(u.oleaje, op.oleaje + 0.4 * tiempo.tormenta);
      gl.uniform1f(u.brillo, op.brillo * (1 - 0.7 * tiempo.tormenta));
      gl.uniform1f(u.tarde, tiempo.tarde);
      gl.uniform1f(u.tormenta, tiempo.tormenta);
      gl.uniform1f(u.rayo, rayo);
      gl.uniform1f(u.fondo, op.fondo);
      gl.uniform3fv(u.col, conTiempo().flat());
      const datos = new Float32Array(MAX_ONDAS * 4);
      ondas.forEach((o, i) => datos.set([o.x / op.escala, o.y / op.escala, o.edad, o.fuerza], i * 4));
      gl.uniform4fv(u.ondas, datos);
      const tib = new Float32Array(MAX_TIBURONES * 4), forma = new Float32Array(MAX_TIBURONES * 2);
      banco.forEach((b, i) => { tib.set([b.x, b.y, b.rumbo, b.fase], i * 4); forma.set([b.largo, b.curva], i * 2); });
      const islas = new Float32Array(MAX_ISLAS * 4);
      if (conIslas) op.islas.slice(0, MAX_ISLAS).forEach((o, i) => islas.set([o.x / op.escala, o.y / op.escala, o.r / op.escala, (o.semilla ?? 1) * (o.coral ? -1 : 1)], i * 4));
      gl.uniform4fv(u.islas, islas);
      gl.uniform4fv(u.tib, tib);
      gl.uniform2fv(u.tibForma, forma);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // Los tiburones vagan: giran despacio a un lado y a otro, salen un poco de la pantalla y vuelven
    function nadar(dt) {
      const w = canvas.clientWidth / op.escala, h = canvas.clientHeight / op.escala;
      const cuantos = Math.min(MAX_TIBURONES, Math.max(0, Math.round(op.tiburones)));
      while (banco.length < cuantos) {
        const i = banco.length;
        banco.push({ x: w * [0.24, 0.8, 0.5, 0.1][i], y: h * [0.7, 0.25, 0.95, 0.1][i], rumbo: [-0.5, 2.7, -1.9, 0.6][i], giro: 0, fase: i * 2, edad: i * 37, susto: 0, talla: [1, 0.78, 0.9, 0.68][i] });
      }
      banco.length = cuantos;
      const largo = op.largoTiburon / op.escala;
      for (const b of banco) {
        b.largo = largo * b.talla;
        b.edad += dt;
        b.susto *= Math.exp(-dt * 0.9);
        let quiere = 0.34 * Math.sin(b.edad * 0.62) + 0.22 * Math.sin(b.edad * 0.23 + b.talla * 9);
        const margen = b.largo * 0.35;
        const fuera = b.x < -margen || b.y < -margen || b.x > w + margen || b.y > h + margen;
        const isla = op.islas.find((o) => !o.coral && Math.hypot(o.x / op.escala - b.x, o.y / op.escala - b.y) < o.r / op.escala + b.largo * 0.75);
        const estorbo = isla ? { x: isla.x / op.escala, y: isla.y / op.escala } : banco.find((o) => o !== b && Math.hypot(o.x - b.x, o.y - b.y) < b.largo * 0.8);
        if (estorbo || fuera) {
          // Hacia el centro si se ha salido; en contra del otro si van a cruzarse
          const alCentro = fuera && !isla;
          const ax = alCentro ? w / 2 - b.x : b.x - estorbo.x, ay = alCentro ? h / 2 - b.y : b.y - estorbo.y;
          const dif = Math.atan2(ay, ax) - b.rumbo;
          quiere = Math.max(-1, Math.min(1, Math.atan2(Math.sin(dif), Math.cos(dif)))) * (isla ? 1.1 : fuera ? 0.75 : 0.5);
        }
        b.giro += (quiere - b.giro) * Math.min(1, dt * 1.4);
        const v = b.largo * (0.22 + 0.5 * b.susto);
        b.rumbo += b.giro * dt;
        b.x += Math.cos(b.rumbo) * v * dt;
        b.y += Math.sin(b.rumbo) * v * dt;
        // Si la ventana ha encogido y se ha quedado muy lejos, aparece por el borde
        b.x = Math.max(-b.largo, Math.min(w + b.largo, b.x));
        b.y = Math.max(-b.largo, Math.min(h + b.largo, b.y));
        b.fase = (b.fase + dt * (2.3 + 5 * b.susto)) % (2 * Math.PI);
        b.curva = Math.max(-0.9, Math.min(0.9, b.giro / 0.4));
      }
    }

    function pintar() {
      medir();
      if (banco.length !== Math.round(op.tiburones)) nadar(0);
      dibujar({
        tau: (t / BUCLE) % 1,
        deriva: [(t * 0.07) % PERIODO, (t * 0.045) % PERIODO],
        celda: op.escala * (canvas.width / Math.max(1, canvas.clientWidth)),
        periodo: PERIODO,
      });
    }

    function paso(ahora) {
      raf = requestAnimationFrame(paso);
      const real = antes ? (ahora - antes) / 1000 : 0;
      const dt = Math.min(real, 0.1);
      antes = ahora;
      t += dt * op.velocidad;
      nadar(dt * op.velocidad);
      cambiarTiempo(dt);
      for (const o of ondas) o.edad += dt;
      ondas = ondas.filter((o) => o.edad < VIDA_ONDA);
      pintar();

      // Si el equipo no llega a ~40 fps, baja la resolución por pasos. Si bajarla no
      // ayuda, el límite es otro (ahorro de energía, pestaña frenada): se recupera y se deja.
      if (adaptar && real > 0 && real < 0.25) {
        suma += real;
        if (++medidos === 90) {
          const media = suma / medidos;
          if (previa && media > previa * 0.9) { calidad = Math.min(1, calidad / 0.8); adaptar = false; }
          else if (media > 0.025 && calidad > 0.5) { previa = media; calidad *= 0.8; }
          else previa = 0;
          suma = medidos = 0;
        }
      }
    }

    function arrancar() {
      cancelAnimationFrame(raf);
      raf = antes = 0;
      if (quieto.matches) { cambiarTiempo(1e3); pintar(); }
      else if (visible) raf = requestAnimationFrame(paso);
    }

    const alPerder = (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; };
    const alVolver = () => { compilar(); arrancar(); };
    const tamano = new ResizeObserver(() => { if (!raf) pintar(); });
    const vista = new IntersectionObserver(([e]) => { visible = e.isIntersecting; arrancar(); });

    compilar();
    pintar();
    canvas.addEventListener('webglcontextlost', alPerder);
    canvas.addEventListener('webglcontextrestored', alVolver);
    quieto.addEventListener('change', arrancar);
    tamano.observe(canvas);
    vista.observe(canvas);

    return {
      webgl: true,
      opciones: op,
      salpicar(x, y, fuerza = 1) {
        if (quieto.matches) return;
        if (ondas.length === MAX_ONDAS) ondas.shift();
        ondas.push({ x, y, edad: 0, fuerza });
        for (const b of banco) if (Math.hypot(b.x - x / op.escala, b.y - y / op.escala) < b.largo) b.susto = 1;
      },
      ajustar(o) {
        Object.assign(op, o);
        if (!raf) { cambiarTiempo(1e3); pintar(); }
      },
      /** Un resplandor suave, no un destello. */
      relampago() { if (!quieto.matches) rayo = 1; },
      // Para exportar: dibuja el instante tau (0..1) de un bucle perfecto en un
      // canvas cuadrado cuyo contenido encaja consigo mismo por los cuatro lados.
      fotograma(tau, lado) {
        cancelAnimationFrame(raf);
        raf = 0;
        tamano.disconnect();
        vista.disconnect();
        ondas = [];
        banco = [];
        canvas.width = canvas.height = lado;
        dibujar({ tau, deriva: [0, 0], celda: lado / 8, periodo: 8, conIslas: false });
      },
      destruir() {
        cancelAnimationFrame(raf);
        tamano.disconnect();
        vista.disconnect();
        quieto.removeEventListener('change', arrancar);
        canvas.removeEventListener('webglcontextlost', alPerder);
        canvas.removeEventListener('webglcontextrestored', alVolver);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      },
    };
  }

  crearAgua.paletas = PALETAS;
  globalThis.crearAgua = crearAgua;
}
