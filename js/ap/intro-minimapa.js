/**
 * intro-minimapa.js — Entrada del mapa en las fichas de la Parte II
 *
 * Nicaragua en grande → el minimapa se encoge a su esquina mientras la silueta
 * del área sale del círculo y crece hasta ser el territorio → aparece el mapa.
 *
 * El mapa real se monta y se pinta DEBAJO de una tapa opaca; solo se animan la
 * tapa y dos copias livianas (transform y opacity). No animar #mapa-svg-inline
 * ni sus capas: retrasa el LCP ~1.7 s en móvil lento, y la opacidad en un
 * ancestro del halo rompe su mezcla con el relieve.
 *
 * El minimapa sale de mapas-svg/minimapas/<id>.svg (~10 KB), que llega antes que
 * el mapa completo (hasta 490 KB): en redes lentas tapa la espera.
 * Se genera con scripts/ap/generar-minimapas.py.
 *
 * Corre una vez por sesión. Se salta con clic, toque, rueda o tecla. No corre con
 * prefers-reduced-motion, al exportar ni si el mapa no está a la vista.
 */

const CLAVE = 'ap-intro-vista';
const ANCHO = 927;               // viewBox de los mapas: 0 0 927 980
const T = {
  minimo: 650,                   // ms del minimapa en grande, aunque el mapa ya esté
  vuelo: 600,
  tapa: 420,                     // cuándo empieza a irse la tapa, desde que arranca el vuelo
  tapa_dura: 280,
  espera_relieve: 2500,          // tope de espera al raster una vez montado el SVG
};
// El minimapa original es translúcido: si se ve debajo de la copia, oscurece.
const ORIGINAL = '#mapa-03, #areas circle, #ubicacion-borde, #territorio-borde1';
const EVENTOS_SALTAR = ['pointerdown', 'touchstart', 'wheel', 'keydown'];

let pedido = null;               // descarga del minimapa (solo si puede haber intro)
let intro = null;                // intro en pantalla
let hubo = false;                // en esta carga hubo intro (aunque la hayan saltado)

const memoria = {                // sessionStorage falla con las cookies bloqueadas
  vista() { try { return !!sessionStorage.getItem(CLAVE); } catch { return true; } },
  marcar() { try { sessionStorage.setItem(CLAVE, '1'); } catch { /* sin memoria */ } },
};
const pausa = ms => new Promise(r => setTimeout(r, ms));

/** Al cargar la ficha, antes del template: adelanta la descarga del minimapa. */
export function pedirIntro(t) {
  if (!t.assets?.desktop?.svg || memoria.vista() || document.hidden) return;
  if (document.body.classList.contains('exportando')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  pedido = fetch(`../../mapas-svg/minimapas/${t.id}.svg`)
    .then(r => (r.ok ? r.text() : null))
    .catch(() => null);
}

/** ¿Hubo intro en esta carga? El recorrido por país no arranca solo si la hubo. */
export const huboIntro = () => hubo;

/** Ejecuta fn cuando termine la intro, o ya mismo si no hay. */
export function trasIntro(fn) {
  if (intro) intro.pendientes.push(fn);
  else fn();
}

/** Pone la tapa y, apenas llega, el minimapa en grande. */
export function mostrarIntro(stack) {
  if (!pedido || !stack) return;
  const descarga = pedido;
  pedido = null;                                   // una sola oportunidad por carga

  const r = stack.getBoundingClientRect();
  const visible = Math.min(innerHeight, r.bottom) - Math.max(0, r.top);
  if (visible < Math.min(r.height, innerHeight) * 0.6) return;

  hubo = true;
  const tapa = crearCapa(stack, 'intro-tapa');
  const yo = intro = { stack, tapa, visible, arriba: Math.max(0, -r.top), ancho: innerWidth, capas: [tapa], anims: [], pendientes: [] };
  yo.saltar = e => {
    // Escape vuelve al índice (initNavegacion); durante la intro solo la salta
    if (e.key === 'Escape') e.stopImmediatePropagation();
    memoria.marcar();
    cerrarIntro();
  };
  yo.ajuste = () => { if (innerWidth !== yo.ancho) cerrarIntro(); };   // el alto cambia solo en móvil
  EVENTOS_SALTAR.forEach(e => addEventListener(e, yo.saltar, { capture: true, passive: true }));
  addEventListener('beforeprint', cerrarIntro);
  addEventListener('resize', yo.ajuste);
  stack.classList.add('mapa-stack--intro');

  yo.lista = descarga.then(texto => {
    if (intro !== yo) return;
    if (!texto) { cerrarIntro(); return; }
    dibujarMinimapa(yo, texto);
    yo.desde = performance.now();
  });
}

/** El mapa ya está montado debajo de la tapa: vuela el minimapa y se revela. */
export async function revelarMapa(contenedor, raster) {
  const yo = intro;
  if (!yo) return;
  await Promise.all([
    yo.lista,
    Promise.race([raster ? raster.decode().catch(() => {}) : null, pausa(T.espera_relieve)]),
  ]);
  if (intro !== yo) return;
  await pausa(Math.max(0, T.minimo - (performance.now() - yo.desde)));
  if (intro !== yo) return;
  memoria.marcar();
  yo.ocultos = [...contenedor.querySelectorAll(ORIGINAL)];
  yo.ocultos.forEach(el => { el.style.visibility = 'hidden'; });

  const { mini, marco, u } = yo;
  yo.rotulo.animate({ opacity: 0 }, { duration: 160, fill: 'forwards' });
  yo.pulso.remove();
  animar(yo, mini, {
    transform: ['none', `translate(${(marco.x - yo.x) * u}px, ${(marco.y - yo.y) * u}px) scale(${1 / yo.k})`],
  }, { duration: T.vuelo, easing: 'cubic-bezier(.65,0,.35,1)' });
  // Al aterrizar se redibuja a su tamaño real: la copia achicada se ve más blanda
  const vuelo = yo.anims.at(-1);
  vuelo.onfinish = () => {
    if (intro !== yo) return;
    vuelo.cancel();
    ubicar(mini, marco.x, marco.y, marco.w, marco.h, u);
  };
  const silueta = volarSilueta(yo, contenedor.querySelector('#territorio-borde'));
  [yo.tapa, silueta].forEach(el => el && animar(yo, el, { opacity: [1, 0] },
    { delay: el === silueta ? T.vuelo : T.tapa, duration: el === silueta ? T.tapa + T.tapa_dura - T.vuelo : T.tapa_dura, easing: 'ease-out' }));
  yo.reloj = setTimeout(cerrarIntro, Math.max(T.vuelo, T.tapa + T.tapa_dura) + 20);
}

/** Deja el mapa como si no hubiera habido intro. */
export function cerrarIntro() {
  const yo = intro;
  if (!yo) return;
  intro = null;
  clearTimeout(yo.reloj);
  yo.anims.forEach(a => a.cancel());
  yo.capas.forEach(c => c.remove());
  yo.ocultos?.forEach(el => { el.style.visibility = ''; });
  yo.stack.classList.remove('mapa-stack--intro');
  EVENTOS_SALTAR.forEach(e => removeEventListener(e, yo.saltar, { capture: true }));
  removeEventListener('beforeprint', cerrarIntro);
  removeEventListener('resize', yo.ajuste);
  yo.pendientes.forEach(fn => fn());
}

function crearCapa(stack, clase) {
  const el = document.createElement('div');
  el.className = `intro-capa ${clase}`;
  el.setAttribute('aria-hidden', 'true');
  stack.append(el);
  return el;
}

function ubicar(el, x, y, w, h, u) {
  Object.assign(el.style, { left: `${x * u}px`, top: `${y * u}px`, width: `${w * u}px`, height: `${h * u}px` });
}

function animar(yo, el, cuadros, opciones) {
  yo.anims.push(el.animate(cuadros, { fill: 'both', ...opciones }));
}

function dibujarMinimapa(yo, texto) {
  const u = yo.u = yo.stack.clientWidth / ANCHO;   // px por unidad del mapa
  const mini = yo.mini = crearCapa(yo.stack, 'intro-minimapa');
  mini.innerHTML = texto;
  const svg = mini.querySelector('svg');
  const [x, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
  yo.marco = { x, y, w, h };                       // su lugar definitivo en el mapa

  const alto = yo.visible / u;
  const k = yo.k = Math.min(ANCHO * 0.8 / w, alto * 0.68 / h);
  yo.x = (ANCHO - w * k) / 2;
  yo.y = yo.arriba / u + (alto - h * k) / 2 - 10;
  ubicar(mini, yo.x, yo.y, w * k, h * k, u);

  const anillo = svg.querySelector('.anillo');
  const [cx, cy, r] = ['cx', 'cy', 'r'].map(a => +anillo.getAttribute(a) * k);
  const pulso = yo.pulso = crearCapa(yo.stack, 'intro-pulso');
  ubicar(pulso, yo.x + cx - x * k - r, yo.y + cy - y * k - r, 2 * r, 2 * r, u);

  const rotulo = yo.rotulo = crearCapa(yo.stack, 'intro-rotulo');
  rotulo.textContent = 'Nicaragua';
  rotulo.style.top = `${(yo.y + h * k) * u}px`;
  yo.capas.push(mini, pulso, rotulo);

  [mini, rotulo].forEach(el => animar(yo, el, { opacity: [0, 1] }, { duration: 180, easing: 'ease-out' }));
  // Late mientras el mapa termina de bajar
  animar(yo, pulso, [
    { transform: 'scale(1)', opacity: 0 },
    { transform: 'scale(1.15)', opacity: 0.8, offset: 0.12 },
    { transform: 'scale(1.9)', opacity: 0, offset: 0.6 },
    { transform: 'scale(1.9)', opacity: 0 },
  ], { delay: 150, duration: 1100, iterations: Infinity, easing: 'ease-out' });
}

/* La silueta se dibuja a tamaño final y arranca achicada sobre la del minimapa. */
function volarSilueta(yo, borde) {
  if (!borde?.getAttribute('d')) return null;
  const { u, k, marco } = yo;
  const b = borde.getBBox();
  // Bosawás: las capas van dentro de un grupo con translate()
  const m = borde.parentNode.transform?.baseVal.consolidate()?.matrix;
  const x = b.x + (m ? m.e : 0);
  const y = b.y + (m ? m.f : 0);
  const capa = crearCapa(yo.stack, 'intro-silueta');
  yo.capas.push(capa);
  yo.stack.insertBefore(capa, yo.mini);            // el minimapa queda por encima
  ubicar(capa, x, y, b.width, b.height, u);
  capa.innerHTML = `<svg viewBox="${b.x} ${b.y} ${b.width} ${b.height}"><path d="${borde.getAttribute('d')}"/></svg>`;

  const s = yo.mini.querySelector('.silueta').getBBox();
  const escala = Math.max(s.width, s.height) * k / Math.max(b.width, b.height);
  const ax = yo.x + (s.x + s.width / 2 - marco.x) * k;
  const ay = yo.y + (s.y + s.height / 2 - marco.y) * k;
  const bx = x + b.width / 2;
  const by = y + b.height / 2;
  // Escala geométrica: con una lineal, el zoom «explota» al arrancar.
  const curva = p => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
  animar(yo, capa, Array.from({ length: 25 }, (_, i) => {
    const q = curva(i / 24);
    const e = escala ** (1 - q);
    const dx = ax + (bx - ax) * q - x - b.width * e / 2;
    const dy = ay + (by - ay) * q - y - b.height * e / 2;
    return { transform: `translate(${dx * u}px, ${dy * u}px) scale(${e})` };
  }), { duration: T.vuelo });
  return capa;
}
