/**
 * render-ap.js — Atlas Parte II (áreas protegidas)
 *
 * Copia derivada de js/render-diptico.js (Parte I, cerrada — no editar
 * aquel archivo). Cambios respecto al original:
 *   · datos desde ./data-areas-protegidas.js
 *   · template ../../templates/diptico-ap.html (4 indicadores + ficha)
 *   · cabecera: categoría como kicker, ubicación como subtítulo
 *   · indicador nuevo: % de superficie concesionada (con barra)
 *   · ficha: enlaces a la Parte I (la ficha legal y las etiquetas de
 *     ecosistemas/impactos se quitaron el 3 dic 2026 porque repetían el texto)
 *   · país nuevo: reino-unido
 *   · navegación dentro de areas-protegidas/, numeración propia de cada área
 */
import {
  AREAS_PROTEGIDAS as TERRITORIOS,
  getArea as getTerritorio,
  getBadgeClass,
  getLabelPais,
  banderaSVG,
} from "./data-areas-protegidas.js";
import { pedirIntro, mostrarIntro, revelarMapa, cerrarIntro, huboIntro, trasIntro } from "./intro-minimapa.js";

const SVG_CACHE = {};

function getBreakpoint() {
  const width = window.innerWidth;
  if (width <= 767) return "mobile";
  if (width <= 977) return "tablet";
  return "desktop";
}

let lastBreakpoint = null;

window.addEventListener("resize", () => {
  const current = getBreakpoint();
  if (current !== lastBreakpoint) {
    lastBreakpoint = current;

    // Cancelar tour activo antes de recargar el mapa
    if (_tourActivo) {
      const idsTodos = Array.from(
        document.querySelectorAll('.concesion-card[data-svg-id]')
      ).map(c => c.dataset.svgId);
      const btn = document.getElementById('btn-tour-narrativo');
      if (btn) detenerTour(idsTodos, btn);
    }

    const id = document.body.dataset.territorio;
    const territorio = getTerritorio(id);
    if (territorio) renderMapa(territorio);
  }
});

async function init() {
  const id = document.body.dataset.territorio;
  if (!id) return;

  const territorio = getTerritorio(id);
  if (!territorio) {
    console.error(`Territorio no encontrado: ${id}`);
    return;
  }

  lastBreakpoint = getBreakpoint();
  pedirIntro(territorio);

  try {
    const res = await fetch("../../templates/diptico-ap.html");
    if (!res.ok) throw new Error("Error cargando el template");
    const html = await res.text();

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.prepend(container.firstElementChild);

    const diptico = document.getElementById("diptico-container");
    if (diptico) {
      diptico.dataset.layout = territorio.layout || "A";
      if (territorio.tema) diptico.classList.add(`diptico--tema-${territorio.tema}`);
      // Columna derecha en fondo claro con imagen (ver css/ap.css, "Fondo claro")
      if (territorio.fondo_info) {
        diptico.classList.add("diptico--info-claro");
        diptico.style.setProperty("--ap-fondo-info", `url('${territorio.fondo_info}')`);
      }
    }

    renderHeader(territorio);
    renderMapa(territorio);
    renderStats(territorio);
    renderConcesiones(territorio);
    renderFuente(territorio);
    renderInsets(territorio);
    renderFicha(territorio);
    initToggleConcesiones();
    initNavegacion();
  } catch (err) {
    console.error(err);
  }
}

function renderHeader(t) {
  const regionEl = document.getElementById("region-text");
  const tituloEl = document.getElementById("titulo-text");
  const ubicacionEl = document.getElementById("ubicacion-text");
  const descEl = document.getElementById("descripcion-text");
  const headerEl = document.getElementById("diptico-header");
  const logoEl = document.getElementById("header-logo");

  if (regionEl) regionEl.textContent = t.categoria || "";
  if (tituloEl) tituloEl.textContent = t.nombre || "Área protegida";
  // Solo dónde está el área (los pueblos ya los nombra el texto descriptivo)
  if (ubicacionEl) {
    ubicacionEl.textContent = t.ubicacion || "";
    ubicacionEl.hidden = !t.ubicacion;
  }
  document.title = `Atlas Parte II - ${t.numero} ${t.categoria || ""} ${t.nombre}`.replace(/\s+/g, " ");

  if (descEl) {
    if (t.descripcion && t.descripcion !== "—") {
      descEl.innerHTML = `<p>${t.descripcion}</p>`;
    } else {
      descEl.style.display = "none";
    }
  }

  const concesionEl = document.getElementById('concesion-minera-text');
  if (concesionEl) {
    if (t.concesion_minera && t.concesion_minera !== '—') {
      concesionEl.querySelector('.concesion-minera-body').innerHTML = t.concesion_minera;  // trae <strong> del documento
      concesionEl.hidden = false;
    } else {
      concesionEl.hidden = true;
    }
  }

  if (headerEl && t.banner) {
    const movil = t.banner_movil && window.matchMedia("(max-width: 600px)").matches;
    headerEl.style.backgroundImage = `url('${movil ? t.banner_movil : t.banner}')`;
    headerEl.style.backgroundSize = "cover";
    headerEl.style.backgroundPosition = t.banner_posicion || "center";
    headerEl.classList.add("diptico__header--con-banner");
  }

  if (logoEl && t.logo) {
    logoEl.src = t.logo;
    logoEl.alt = t.logo_alt || "";
  }
}

function getMapAssets(t) {
  const bp = getBreakpoint();
  return (t.assets && t.assets[bp]) || {};
}

async function renderMapa(t) {
  const assets = getMapAssets(t);
  const svgContainer = document.getElementById("mapa-svg-inline");

  // Fallback visible si faltan assets — mensaje en el contenedor del mapa
  if (!t.assets || Object.keys(t.assets).length === 0) {
    if (svgContainer) {
      svgContainer.innerHTML = '<div style="padding:2rem;text-align:center;color:#888;font-family:sans-serif;font-size:14px">Mapa en preparación</div>';
    }
    // Parte II: sin assets no se muestra la imagen rota ni la leyenda vacía
    const rasterVacio = document.getElementById("mapa-raster");
    if (rasterVacio) rasterVacio.hidden = true;
    const leyendaVacia = document.querySelector(".diptico__leyenda-mapa");
    if (leyendaVacia) leyendaVacia.style.display = "none";
    return;
  }

  const stack = document.querySelector(".mapa-stack");
  if (stack && assets.width && assets.height) {
    stack.style.aspectRatio = `${assets.width} / ${assets.height}`;
  }

  if (assets.svg) mostrarIntro(stack);   // tapa el hueco mientras baja el mapa

  const raster = document.getElementById("mapa-raster");
  if (raster && assets.raster) raster.src = assets.raster;

  if (svgContainer) {
    if (assets.svg) {
      try {
        if (!SVG_CACHE[assets.svg]) {
          const res = await fetch(assets.svg);
          if (!res.ok) throw new Error(`SVG no encontrado: ${assets.svg}`);
          SVG_CACHE[assets.svg] = await res.text();
        }
        const svgText = SVG_CACHE[assets.svg];

        const svgBase = assets.svg.substring(0, assets.svg.lastIndexOf('/') + 1);
        const svgResolved = svgText.replace(
          /(href|xlink:href)="((?!data:|http|\/)[^"]+)"/g,
          (match, attr, path) => `${attr}="${svgBase}${path}"`
        );

        svgContainer.innerHTML = svgResolved;

        const obj = document.getElementById("mapa-editorial-obj");
        if (obj) obj.style.display = "none";

        aplicarSombraRios(svgContainer);
        poblados_a_triangulos(svgContainer);
        // El brillo se prepara cuando el navegador está libre (~0.2 s una vez),
        // para no retrasar la aparición del mapa. Si hay intro, al terminar: en
        // Bosawás ocupa ~300 ms en móvil lento y trababa el vuelo.
        trasIntro(() => (window.requestIdleCallback || (fn => setTimeout(fn, 300)))(() => aplicarBrilloRios(svgContainer)));
        if (t.concesiones) initInteractividad(t.concesiones);
        aplicarHaloConcesiones(svgContainer);
        revelarMapa(svgContainer, raster).catch(cerrarIntro);
      } catch (err) {
        cerrarIntro();
        console.warn(`No se pudo cargar el SVG del mapa (${assets.svg}):`, err);
        // Mensaje calmo para la persona que ve la página — sin exponer rutas
        // internas ni jerga técnica. El detalle real queda en la consola
        // (console.warn de arriba) para quien esté debugueando.
        svgContainer.innerHTML = '<div style="padding:2rem;text-align:center;color:#888;font-family:sans-serif;font-size:14px">Mapa detallado en preparación para este tamaño de pantalla</div>';
      }
    } else {
      // Este breakpoint no tiene SVG todavía (ver nota en data-territorios.js
      // para 03-waupasa-twi). Antes esto se saltaba en silencio — el mapa
      // quedaba con el contorno pelado, sin las áreas de concesión
      // coloreadas, y sin ningún aviso de que faltaba algo. Mismo mensaje
      // que el catch de arriba, para que la persona sepa que no es que
      // "no hay nada", sino que ese detalle no está listo para este tamaño.
      svgContainer.innerHTML = '<div style="padding:2rem;text-align:center;color:#888;font-family:sans-serif;font-size:14px">Mapa detallado en preparación para este tamaño de pantalla</div>';
    }
  }

  renderLeyenda(t);
}

/* ─── Sombra de los ríos (Parte II) ──────────────────────────────────────────
 *
 * Duplica el grupo #rios del SVG, lo pinta con un azul más oscuro, lo
 * desplaza unas décimas de píxel (x, y) y lo coloca DEBAJO del original.
 * Así el río parece tener sombra y su color gana profundidad, sin tocar
 * el SVG de Illustrator. Se ajusta con las constantes de abajo.
 * Se hace con un clon (no con filter: drop-shadow) porque así también sale
 * en el PDF vectorial y se ve igual en todos los navegadores.
 * ─────────────────────────────────────────────────────────────────────────── */
const SOMBRA_RIOS = {
  // 12 dic: más contraste (antes #0b3a5c, 0.9 / 1.1, 0.4, 0)
  color: '#06283f',   // azul profundo (el río es #1f78b4)
  dx: 1.1,            // desplazamiento a la derecha, en unidades del SVG (927 de ancho)
  dy: 1.4,            // desplazamiento hacia abajo
  opacidad: 0.55,
  ancho_extra: 0.3,   // grosor extra de la sombra respecto al río
};

function aplicarSombraRios(contenedor) {
  const rios = contenedor.querySelector('#rios');
  if (!rios || contenedor.querySelector('#rios-sombra')) return;

  const sombra = rios.cloneNode(true);
  sombra.id = 'rios-sombra';
  sombra.removeAttribute('class');
  sombra.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  sombra.setAttribute('aria-hidden', 'true');
  sombra.setAttribute('pointer-events', 'none');
  sombra.setAttribute('transform', `translate(${SOMBRA_RIOS.dx} ${SOMBRA_RIOS.dy})`);
  sombra.setAttribute('opacity', String(SOMBRA_RIOS.opacidad));

  sombra.querySelectorAll('path, line, polyline, polygon').forEach(el => {
    const ancho = parseFloat(getComputedStyle(rios.querySelector('path, line, polyline') || el).strokeWidth) || 1.1;
    el.removeAttribute('class');
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke', SOMBRA_RIOS.color);
    el.setAttribute('stroke-width', String(ancho + SOMBRA_RIOS.ancho_extra));
    el.setAttribute('stroke-linecap', 'round');
    el.setAttribute('stroke-linejoin', 'round');
  });

  rios.parentNode.insertBefore(sombra, rios);
}

/* ─── Poblados como triángulos (Parte II) ─────────────────────────────────────
 * Illustrator exporta cada poblado como un círculo (path o <circle>) dentro de
 * #poblados. Aquí se reemplaza cada uno por un triángulo equilátero (punta
 * arriba) que CONTIENE el círculo: el círculo es su círculo inscrito, así que
 * el triángulo tiene el mismo centro y sus vértices están a 2 × radio.
 * Conserva clase, estilo y vector-effect del original (mismo color y borde).
 * TRIANGULO_POBLADO.escala ajusta el tamaño (1 = contiene justo el círculo).
 * ─────────────────────────────────────────────────────────────────────────── */
const TRIANGULO_POBLADO = { escala: 2 };   // 2 = el doble del que contiene justo el círculo

function poblados_a_triangulos(contenedor) {
  const grupo = contenedor.querySelector('#poblado-marcadores') || contenedor.querySelector('#poblados');
  if (!grupo) return;
  const NS = 'http://www.w3.org/2000/svg';
  grupo.querySelectorAll('circle, ellipse, path').forEach(el => {
    let b;
    try { b = el.getBBox(); } catch (e) { return; }
    if (!b.width || !b.height) return;
    // Solo marcadores redondos y pequeños (no cualquier trazado del grupo)
    if (Math.abs(b.width - b.height) > Math.max(b.width, b.height) * 0.2) return;
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const R = (Math.max(b.width, b.height) / 2) * 2 * TRIANGULO_POBLADO.escala;
    const pts = [-90, 30, 150].map(a => {
      const t = a * Math.PI / 180;
      return `${(cx + R * Math.cos(t)).toFixed(2)},${(cy + R * Math.sin(t)).toFixed(2)}`;
    }).join(' ');
    const tri = document.createElementNS(NS, 'polygon');
    tri.setAttribute('points', pts);
    [...el.attributes].forEach(a => {
      if (!['d', 'cx', 'cy', 'r', 'rx', 'ry'].includes(a.name)) tri.setAttribute(a.name, a.value);
    });
    tri.setAttribute('stroke-linejoin', 'round');
    el.replaceWith(tri);
  });
}

/* ─── Brillo que recorre los ríos (Parte II) ─────────────────────────────────
 *
 * Destellos aguamarina recorren los ríos en bucle, sin apagarse. Los trazados
 * se reparten en 3 "vetas" con ritmo, largo de destello y respiración propios
 * (ver css/ap.css), así el flujo no avanza todo al mismo compás.
 *
 * Los ríos que exporta QGIS → Illustrator vienen partidos en cientos de
 * tramos diminutos (la mitad mide menos de 2 unidades) y con sentidos
 * mezclados. Si se animara cada tramo, el destello parpadearía en vez de
 * recorrer. Por eso, una sola vez al cargar:
 *   1. se unen los tramos que se tocan en cadenas continuas (sin importar
 *      el sentido, cortando en las bifurcaciones);
 *   2. cada cadena de al menos BRILLO_RIOS.largo_minimo se convierte en un
 *      trazado nuevo dentro de #rios-brillo, encima de los ríos.
 * css/ap.css anima stroke-dashoffset de cada veta; sus trazados lo heredan.
 *
 * Rendimiento: una sola propiedad animada en un solo elemento, sin filtros
 * ni desenfoques, pausa fuera de pantalla, nada con "reducir movimiento" ni
 * al imprimir. El sentido del destello en cada río es arbitrario (el SVG no
 * guarda hacia dónde corre el agua).
 * ─────────────────────────────────────────────────────────────────────────── */
const BRILLO_RIOS = {
  tolerancia: 1.5,    // distancia máxima entre puntas para unir tramos
  largo_minimo: 25,   // cadenas más cortas no llevan brillo
  paso: 2.5,          // separación de los puntos del trazado nuevo (menos puntos = menos repintado)
};

function cadenasDeRios(trazados) {
  const tol = BRILLO_RIOS.tolerancia;
  const seg = trazados.map((p, i) => {
    let L = 0;
    try { L = p.getTotalLength(); } catch (e) { L = 0; }
    return { i, p, L, a: p.getPointAtLength(0), b: p.getPointAtLength(L) };
  }).filter(s => s.L > 0);

  // Índice por celda para encontrar puntas vecinas sin comparar todo con todo
  const celda = pt => `${Math.floor(pt.x / tol)},${Math.floor(pt.y / tol)}`;
  const indice = new Map();
  seg.forEach(s => ['a', 'b'].forEach(end => {
    const k = celda(s[end]);
    if (!indice.has(k)) indice.set(k, []);
    indice.get(k).push({ s, end });
  }));
  const vecinos = (pt, propio) => {
    const cx = Math.floor(pt.x / tol), cy = Math.floor(pt.y / tol);
    const out = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      (indice.get(`${cx + dx},${cy + dy}`) || []).forEach(o => {
        if (o.s !== propio && Math.hypot(o.s[o.end].x - pt.x, o.s[o.end].y - pt.y) <= tol) out.push(o);
      });
    }
    return out;
  };

  const usado = new Set();
  const cadenas = [];
  const extender = (cadena, alFinal) => {
    for (;;) {
      const ult = alFinal ? cadena[cadena.length - 1] : cadena[0];
      const punta = alFinal ? (ult.inv ? ult.s.a : ult.s.b) : (ult.inv ? ult.s.b : ult.s.a);
      const vs = vecinos(punta, ult.s).filter(o => !usado.has(o.s.i));
      if (vs.length !== 1) return;              // fin del río o bifurcación
      const o = vs[0];
      usado.add(o.s.i);
      // al final: el tramo debe empezar en la punta; al inicio: terminar en ella
      const inv = alFinal ? o.end === 'b' : o.end === 'a';
      if (alFinal) cadena.push({ s: o.s, inv }); else cadena.unshift({ s: o.s, inv });
    }
  };

  [...seg].sort((x, y) => y.L - x.L).forEach(s => {
    if (usado.has(s.i)) return;
    usado.add(s.i);
    const c = [{ s, inv: false }];
    extender(c, true);
    extender(c, false);
    cadenas.push(c);
  });
  return cadenas;
}

function aplicarBrilloRios(contenedor) {
  const rios = contenedor.querySelector('#rios');
  if (!rios || contenedor.querySelector('#rios-brillo')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const NS = 'http://www.w3.org/2000/svg';
  const brillo = document.createElementNS(NS, 'g');
  brillo.id = 'rios-brillo';
  brillo.setAttribute('aria-hidden', 'true');
  brillo.setAttribute('pointer-events', 'none');
  // Los trazados de #rios pueden tener transform propio: se copia el del grupo
  if (rios.getAttribute('transform')) brillo.setAttribute('transform', rios.getAttribute('transform'));

  const vetas = ['a', 'b', 'c'].map(v => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', `rios-brillo__veta rios-brillo__veta--${v}`);
    brillo.appendChild(g);
    return g;
  });

  const trazados = [...rios.querySelectorAll('path, line, polyline')];
  let n_veta = 0;
  cadenasDeRios(trazados).forEach(cadena => {
    const largo = cadena.reduce((a, t) => a + t.s.L, 0);
    if (largo < BRILLO_RIOS.largo_minimo) return;
    const pts = [];
    cadena.forEach(({ s, inv }) => {
      const n = Math.max(1, Math.ceil(s.L / BRILLO_RIOS.paso));
      for (let k = 0; k <= n; k++) {
        const pt = s.p.getPointAtLength(s.L * (inv ? 1 - k / n : k / n));
        pts.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
      }
    });
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M' + pts.join('L'));
    vetas[n_veta++ % vetas.length].appendChild(path);
  });

  rios.parentNode.insertBefore(brillo, rios.nextSibling);
  // Bucle continuo (ver css/ap.css); se pausa cuando el mapa sale de pantalla

  const svg = contenedor.querySelector('svg');
  if (svg && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      brillo.classList.toggle('rios-brillo--pausa', !e.isIntersecting);
    }).observe(svg);
  }
}

/* ─── Halo «área afectada» en las concesiones (Parte II) ──────────────────────
 *
 * Pedido de Ricardo (12 dic): lo que hacía en Photoshop —duplicar la forma de
 * la concesión, rellenarla de rojo, modo de fusión y desenfoque gaussiano—
 * para que «se sienta el área afectada».
 *
 * Se clona el contorno cerrado border-{id} de cada concesión en #concesiones-halo,
 * debajo de #concesiones, con relleno rojo, trazo de 6 (se derrama fuera del
 * borde) y feGaussianBlur 6. css/ap.css lo mezcla con mix-blend-mode:
 * hard-light al 0.15: tinte rojizo suave que conserva el relieve (overlay
 * daba ocre sobre el verde claro; color a baja opacidad, pardo). Para que
 * la mezcla vea el raster <img> de abajo, el
 * contenedor del SVG no puede crear stacking context (z-index: auto en ap.css).
 * Un MutationObserver copia activa/atenuada del hover a la forma del halo.
 * Estático: el filtro se rasteriza una vez; no afecta el brillo de los ríos.
 * ─────────────────────────────────────────────────────────────────────────── */
function aplicarHaloConcesiones(contenedor) {
  const svg = contenedor?.querySelector('svg');
  const con = svg?.querySelector('#concesiones');
  if (!con || svg.querySelector('#concesiones-halo')) return;
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs = {}) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };

  const defs = svg.querySelector('defs') || svg.insertBefore(mk('defs'), svg.firstChild);
  const filtro = mk('filter', {
    id: 'halo-concesion-blur', filterUnits: 'userSpaceOnUse',
    x: 0, y: 0, width: 927, height: 980, 'color-interpolation-filters': 'sRGB',
  });
  filtro.appendChild(mk('feGaussianBlur', { stdDeviation: 6 })); // unidades del viewBox
  defs.appendChild(filtro);

  const halo = mk('g', { id: 'concesiones-halo', 'aria-hidden': 'true', filter: 'url(#halo-concesion-blur)' });
  const formas = new Map();
  con.querySelectorAll('[id^="border-"]').forEach(borde => {
    const grupo = borde.parentElement;               // <g id="{svg_id}">
    const forma = borde.cloneNode(false);
    ['id', 'class', 'style', 'data-name'].forEach(a => forma.removeAttribute(a));
    forma.setAttribute('class', 'halo-forma');
    // Respetar los recortes del original (p. ej. clip-reserva): en Cerro Frío
    // la concesión sale de la reserva y solo el rayado estaba recortado.
    const clips = [];
    for (let e = grupo; e && e !== con; e = e.parentElement) {
      const c = e.getAttribute('clip-path'); if (c) clips.unshift(c);
    }
    let destino = halo;
    clips.forEach(c => { const g = mk('g', { 'clip-path': c }); destino.appendChild(g); destino = g; });
    destino.appendChild(forma);
    formas.set(grupo, forma);
  });
  con.parentNode.insertBefore(halo, con);

  // Espejar activa/atenuada del grupo de la concesión en su halo.
  const sync = g => {
    const f = formas.get(g); if (!f) return;
    f.classList.toggle('halo-forma--activa', g.classList.contains('concesion--activa'));
    f.classList.toggle('halo-forma--atenuada', g.classList.contains('concesion--atenuada'));
  };
  new MutationObserver(ms => ms.forEach(m => sync(m.target)))
    .observe(con, { subtree: true, attributes: true, attributeFilter: ['class'] });
}

function renderLeyenda(t) {
  const escalaEl = document.getElementById("escala-text");
  if (escalaEl) {
    if (t.escala && t.escala !== "—") {
      escalaEl.textContent = `Escala ${t.escala}`;
    } else {
      escalaEl.style.display = "none";
    }
  }

  const leyendaLista = document.getElementById("leyenda-lista");
  const leyendaContainer = document.querySelector(".diptico__leyenda-mapa");

  if (!t.concesiones || !Array.isArray(t.concesiones) || t.concesiones.length === 0) {
    if (leyendaContainer) leyendaContainer.style.display = "none";
  } else if (leyendaLista) {
    leyendaLista.innerHTML = "";
    const paises = [...new Set(t.concesiones.map(c => c.pais).filter(Boolean))];
    paises.forEach((pais) => {
      const div = document.createElement("div");
      div.className = "leyenda-item";

      const patron = document.createElement("div");
      patron.className = `leyenda-item__patron patron-${pais}`;

      const nombre = document.createElement("span");
      nombre.textContent = pais === "reserva" ? "Reserva Minera" : pais === "sin-nombre" ? "Sin identificar" : `Capital ${getLabelPais(pais)}`;

      div.appendChild(patron);
      div.appendChild(nombre);
      leyendaLista.appendChild(div);
    });
  }
}

/* Área en pantalla: la usa encenderStats() desde los hovers. */
let AREA = null;

function renderStats(t) {
  const container = document.querySelector(".diptico__stats");
  if (!t.stats) {
    if (container) container.style.display = "none";
    return;
  }

  const haArea = document.getElementById("stat-ha-area");
  const concesiones = document.getElementById("stat-concesiones");
  const haConcesiones = document.getElementById("stat-ha-concesiones");
  const pct = document.getElementById("stat-porcentaje");
  const barra = document.getElementById("stat-porcentaje-barra");

  if (haArea) haArea.textContent = t.stats.hectareas_area || "—";
  if (concesiones) concesiones.textContent = t.stats.concesiones !== undefined ? t.stats.concesiones : "—";
  if (haConcesiones) haConcesiones.textContent = t.stats.hectareas_concesiones || "—";
  if (pct) pct.textContent = t.stats.porcentaje ? `${t.stats.porcentaje}%` : "—";
  if (barra) {
    const v = Math.min(100, parseFloat(t.stats.porcentaje) || 0);
    // mínimo visible de 1% para que 0.002% no desaparezca del todo
    barra.style.width = v > 0 ? `${Math.max(v, 1)}%` : "0";
  }
  AREA = t;
  renderProporcion(t);
}

function renderConcesiones(t) {
  const lista = document.getElementById("concesiones-lista");
  const seccion = document.querySelector(".diptico__concesiones");

  if (!t.concesiones || !Array.isArray(t.concesiones) || t.concesiones.length === 0) {
    if (seccion) seccion.style.display = "none";
    return;
  }

  if (lista) {
    lista.innerHTML = "";
    t.concesiones.forEach((c) => {
      const card = document.createElement("div");
      card.className = "concesion-card";
      if (c.svg_id) card.dataset.svgId = c.svg_id;
      if (c.pais) card.dataset.pais = c.pais;

      const patron = document.createElement("div");
      patron.className = `concesion-card__patron patron-${c.pais}`;

      const info = document.createElement("div");
      info.innerHTML = `
        <div class="concesion-card__nombre">${c.nombre || "Sin nombre"}</div>
        <div class="concesion-card__empresa">${c.empresa && c.empresa !== "—" ? c.empresa : "Empresa sin identificar"}</div>
      `;

      const badge = document.createElement("div");
      badge.className = `concesion-card__badge ${getBadgeClass(c.pais)}`;
      badge.innerHTML = banderaSVG(c.pais) + `<span>${getLabelPais(c.pais)}</span>`;

      card.appendChild(patron);
      card.appendChild(info);
      card.appendChild(badge);
      lista.appendChild(card);
    });
  }
}

/* ─── Texto de fuente compartido ─────────────────────────────────────────────
 *
 * Fuente canónica para todos los territorios del atlas.
 * Para actualizar el texto: editar solo esta constante.
 * El campo `fuente` en data-territorios.js queda como referencia histórica
 * pero ya no se usa para el render.
 * ─────────────────────────────────────────────────────────────────────────── */
const FUENTE_BASE = 'Elaboración propia a partir de información de La Gaceta · URACCAN · OpenStreetMap · ESRI Standard · Proyección UTM Datum NAD 27 Zona 16 N · Abril 2026 · UTM · Datum NAD 27 · Zona 16 N';

function renderFuente(t) {
  const f = document.getElementById("fuente-text");
  const logoFuente = document.getElementById("fuente-logo");

  if (logoFuente && t.logo_fuente) {
    logoFuente.src = t.logo_fuente;
    logoFuente.alt = t.logo_fuente_alt || "";
  }

  if (!f) return;
  f.innerHTML = `<strong>Fuente:</strong> ${FUENTE_BASE}`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function renderFicha(t) {
  const ficha = document.getElementById("ficha-area");
  if (!ficha) return;

  // La ficha legal (creación, marco legal, biosfera, RAMSAR) y las etiquetas de
  // ecosistemas e impactos ya no se muestran: repetían el texto descriptivo y el
  // de concesión minera. Los datos siguen en data-areas-protegidas.js.
  const rel = document.getElementById("ficha-relacionados");
  if (rel) {
    const bloque = rel.closest(".ficha__bloque");
    // mostrar_relacionados: false en COMUNES lo oculta sin borrar los datos
    const items = t.mostrar_relacionados === false ? [] : (t.territorios_relacionados || []);
    if (!items.length) {
      if (bloque) bloque.hidden = true;
      ficha.hidden = true;          // sin enlaces, la ficha queda vacía
    } else {
      rel.innerHTML = items.map(r =>
        `<a class="ficha__enlace" href="../../atlas/${r.id}/index.html">Territorio ${escapeHtml(r.nombre)} <span aria-hidden="true">→</span></a>`
      ).join("");
    }
  }
}

function renderInsets(t) {
  const container = document.getElementById("insets-container");
  if (!container) return;
  container.innerHTML = "";

  if (t.elementos_especiales && t.elementos_especiales.recuadros_detalle) {
    t.elementos_especiales.recuadros_detalle.forEach((inset) => {
      const el = document.createElement("div");
      el.className = "inset-detalle";
      if (inset.id) el.id = inset.id;
      el.innerHTML = `
        <div class="inset-detalle__titulo">${inset.titulo}</div>
        <div class="inset-detalle__escala">Escala ${inset.escala}</div>
      `;
      container.appendChild(el);
    });
  }
}

function initToggleConcesiones() {
  const panel = document.querySelector(".diptico__concesiones--mapa");
  const btn = document.querySelector(".diptico__toggle-concesiones");
  if (!panel || !btn) return;
  btn.addEventListener("click", () => panel.classList.toggle("is-collapsed"));
}

document.addEventListener("DOMContentLoaded", init);

/* ─── Interactividad SVG ↔ Panel ──────────────────────────────────────────── */

// Mapa canónico pais → ID del grupo SVG de bandera/leyenda
const PAIS_SVG_ID = {
  china: 'pais-china',
  canada: 'pais-canada',
  colombia: 'pais-colombia',
  'reino-unido': 'pais-reino-unido',
  nacional: 'pais-nicaragua',
  reserva: 'pais-reserva',
};

function getPaisEl(pais) {
  const id = PAIS_SVG_ID[pais];
  if (!id) return null;
  return document.getElementById(id)
    || (pais === 'reserva' ? document.getElementById('reserva') : null)
    || null; // sin-nombre no tiene grupo SVG de bandera
}

/**
 * Atenúa visualmente (vía clase CSS) la bandera de cualquier país que
 * no tenga concesiones en el territorio actual. Sin esto, las 5 banderas
 * de la leyenda siempre se ven igual de "presentes" sin importar cuántos
 * países realmente aparecen en el mapa — engañoso en territorios mono o
 * bipaís (Rama y Kriol, Creole de Bluefields, Wangki Li, etc.).
 */
function marcarPaisesSinConcesiones(concesiones) {
  const paisesPresentes = new Set(
    concesiones.filter(c => c.svg_id && c.pais).map(c => c.pais)
  );
  Object.keys(PAIS_SVG_ID).forEach((pais) => {
    const paisEl = getPaisEl(pais);
    if (!paisEl) return;
    paisEl.classList.toggle('pais-btn--sin-concesiones', !paisesPresentes.has(pais));
  });
}


/* ─── Sistema de colores dinámico por país ────────────────────────────────────
 *
 * Cada país tiene una escala de colores. El color se asigna automáticamente
 * según el orden de la concesión dentro del grupo del mismo país.
 * Se puede sobreescribir con color_override por concesión en data-territorios.js.
 *
 * Reemplaza todos los bloques hardcodeados de animación en diptico.css.
 * Nunca más tocar diptico.css para agregar una concesión nueva.
 * ─────────────────────────────────────────────────────────────────────────── */

const ESCALAS_PAIS = {
  //  4 tonos por país, oscuro→claro con matiz adyacente en el tono 4 — se rotan por índice
  china: ['#7a1a08', '#c4300f', '#f05a2a', '#e8873a'],
  canada: ['#0d3d0d', '#287a28', '#5ab85a', '#8dc44a'],
  colombia: ['#1a0840', '#4a1d9e', '#8c52e8', '#5b9bd4'],
  'reino-unido': ['#0b3a3a', '#13706f', '#2aa39a', '#7fcfc5'],
  nacional: ['#0a1a38', '#1f4090', '#4d72d4', '#4da8d4'],
  reserva: ['#2e1712', '#6b3a2a', '#a1684f', '#c99b81'],
  'sin-nombre': ['#4b5563', '#6b7280', '#9ca3af', '#d1d5db'],
};

const DASH_PAIS = {
  china: { array: '10 5', duration: '1.6s' },
  canada: { array: '12 6', duration: '2.4s' },
  colombia: { array: '8 6', duration: '2.0s' },
  'reino-unido': { array: '6 6', duration: '2.2s' },
  nacional: { array: '8 8', duration: '2.8s' },
  reserva: { array: '4 12', duration: '4.0s' },
};

/* ─── SVG data URI del swatch — geometría exacta del Illustrator ─────────────
 *
 * Mismas 5 líneas de patron-china.svg: (-78.3,95.9)→(48.6,-40.6) · spacing
 * 30.7px · stroke-width 5 · clip rx 7.2. El color se inyecta como hex literal
 * porque currentColor no hereda CSS dentro de background-image data URI.
 *
 * Usado por el Bloque D de inyectarCSSConcesiones para que cada swatch
 * muestre el tono exacto de su concesión (ESCALAS_PAIS o color_override).
 * ─────────────────────────────────────────────────────────────────────────── */
function svgPatronDataUri(color) {
  const hex = color.replace('#', '%23');
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 75 76'%3E%3Cdefs%3E%3CclipPath id='c'%3E%3Crect x='2.5' y='2.7' width='70.1' height='70.7' rx='7.2' ry='7.2'/%3E%3C/clipPath%3E%3C/defs%3E%3Cg clip-path='url(%23c)'%3E%3Cline stroke='${hex}' stroke-width='5' stroke-miterlimit='10' x1='-78.3' y1='95.9' x2='48.6' y2='-40.6'/%3E%3Cline stroke='${hex}' stroke-width='5' stroke-miterlimit='10' x1='-47.5' y1='95.9' x2='79.4' y2='-40.6'/%3E%3Cline stroke='${hex}' stroke-width='5' stroke-miterlimit='10' x1='-16.8' y1='95.9' x2='110.1' y2='-40.6'/%3E%3Cline stroke='${hex}' stroke-width='5' stroke-miterlimit='10' x1='14' y1='95.9' x2='140.9' y2='-40.6'/%3E%3Cline stroke='${hex}' stroke-width='5' stroke-miterlimit='10' x1='44.7' y1='95.9' x2='171.7' y2='-40.6'/%3E%3C/g%3E%3C/svg%3E")`;
}

function inyectarCSSConcesiones(concesiones) {
  // Eliminar inyección anterior si existe (para re-renders por breakpoint)
  const anterior = document.getElementById('atlas-concesiones-css');
  if (anterior) anterior.remove();

  const contadores = {};
  const rules = [];

  concesiones
    .filter(c => c.svg_id && c.pais)
    .forEach(c => {
      const escala = ESCALAS_PAIS[c.pais] || ESCALAS_PAIS.reserva;
      const dash = DASH_PAIS[c.pais] || DASH_PAIS.reserva;

      // Índice dentro del grupo del mismo país
      contadores[c.pais] = contadores[c.pais] ?? 0;
      const color = c.color_override || escala[contadores[c.pais] % escala.length];
      contadores[c.pais]++;

      // Bloque A — animación del trazo punteado en el border
      rules.push(`
#${c.svg_id}.concesion--activa [id^="border-${c.svg_id}"] {
  opacity: 1;
  stroke: ${color};
  stroke-dasharray: ${dash.array};
  stroke-dashoffset: 0;
  animation: dash-concesion ${dash.duration} linear infinite;
}`);

      // Bloque B — color del border en hover (stroke-opacity ya lo maneja diptico.css)
      rules.push(`
#mapa-svg-inline #${c.svg_id}.concesion--activa [id^="border-"] {
  stroke: ${color} !important;
}`);

      // Bloque C — border-color de la concesion-card con el tono exacto de la escala
      rules.push(`
.concesion-card[data-svg-id="${c.svg_id}"].concesion-card--activa {
  border-color: ${color};
}`);

      // Bloque D — swatch de la concesion-card con el tono exacto de la escala.
      // El CSS base (.patron-{pais}) usa el color genérico del país; este bloque
      // lo pisa con el tono individual calculado por ESCALAS_PAIS o color_override.
      // Opera sobre el DOM (las cards ya existen cuando se llama esta función).
      // ⚠️ Reserva NO lleva líneas — se excluye para no pisar el sólido de
      // .patron-reserva con el patrón de líneas diagonales.
      const patronEl = document.querySelector(
        `.concesion-card[data-svg-id="${c.svg_id}"] .concesion-card__patron`
      );
      if (patronEl && c.pais !== 'reserva') {
        patronEl.style.backgroundImage = svgPatronDataUri(color);
        patronEl.style.backgroundColor = `color-mix(in srgb, ${color} 12%, transparent)`;
      } else if (patronEl) {
        // Reserva: sólido café, sin líneas. Se limpia cualquier inline previo
        // (por si venía de un re-render de breakpoint) y se deja que
        // .patron-reserva controle el color vía var(--concesion-tipo-reserva).
        patronEl.style.backgroundImage = '';
        patronEl.style.backgroundColor = '';
      }
    });

  const style = document.createElement('style');
  style.id = 'atlas-concesiones-css';
  style.textContent = rules.join('\n');
  document.head.appendChild(style);

  // Pisar el stroke del area-main (patrón en reposo) que llega azul desde QGIS.
  // Se hace en JS porque el SVG se regenera en cada export de Illustrator
  // y no podemos garantizar que el color del patrón sea el correcto.
  // color_override prevalece sobre la escala automática.
  pisarColorPatron(concesiones);
}

/* ─── Corrección de color del patrón area-main y area-main-hover ─────────────
 *
 * El patrón de QGIS exporta con stroke azul (#4279e4) en todos los paths
 * del area-main y area-main-hover, sin importar el país de la concesión.
 * Esta función pisa el stroke con el color calculado en AMBOS grupos:
 *   - area-main       → patrón visible en reposo
 *   - area-main-hover → patrón visible al hover (sin esto vuelve a azul)
 *
 * Selector: data-name="area-main" y data-name="area-main-hover" son los
 * atributos que Illustrator escribe en data-name cuando el id tiene sufijo
 * numérico (area-main7). Los que no tienen sufijo solo tienen id="area-main".
 * Cubrimos ambos casos con querySelectorAll combinado.
 *
 * Sobrevive a cualquier re-export de Illustrator porque actúa sobre el DOM
 * ya parseado, no sobre el SVG en disco.
 * ─────────────────────────────────────────────────────────────────────────── */
function pisarColorPatron(concesiones) {
  const contadores = {};

  concesiones
    .filter(c => c.svg_id && c.pais)
    .forEach(c => {
      const escala = ESCALAS_PAIS[c.pais] || ESCALAS_PAIS.reserva;

      contadores[c.pais] = contadores[c.pais] ?? 0;
      const color = c.color_override || escala[contadores[c.pais] % escala.length];
      contadores[c.pais]++;

      const grupo = document.getElementById(c.svg_id);
      if (!grupo) return;

      // Seleccionar AMBOS grupos: reposo (area-main) y hover (area-main-hover)
      // Illustrator puede sufijarlo con número: area-main7, area-main-hover7
      // Se cubren con id^= y con data-name= (Illustrator escribe ambos)
      const areaNodes = grupo.querySelectorAll(
        '[id^="area-main"], [data-name="area-main"], [data-name="area-main-hover"]'
      );

      areaNodes.forEach(areaEl => {
        areaEl.querySelectorAll('path, line, polyline, rect, circle, ellipse').forEach(el => {
          el.style.stroke = color;
          // Solo pisar fill si el elemento tiene fill de color (no none/transparent)
          // Los patrones de líneas diagonales solo usan stroke — no tocar su fill:none
          const attrFill = el.getAttribute('fill');
          const computedFill = getComputedStyle(el).fill;
          const sinFill = attrFill === 'none' || computedFill === 'none'
            || computedFill === 'rgba(0, 0, 0, 0)' || computedFill === 'transparent';
          if (!sinFill) {
            el.style.fill = color;
          }
        });
      });
    });
}

function initInteractividad(concesiones) {
  inyectarCSSConcesiones(concesiones);
  initTooltipPoblados();
  initHoverPaises(concesiones);
  initToggleOjo(concesiones);
  initSeleccionarTodas(concesiones);
  initAnimacionNarrativa(concesiones);
  marcarPaisesSinConcesiones(concesiones);

  const todosLosIds = concesiones.filter(c => c.svg_id).map(c => c.svg_id);

  // Índice svg_id → pais para activar bandera desde hover de concesión
  const svgIdAPais = {};
  concesiones.forEach(c => { if (c.svg_id && c.pais) svgIdAPais[c.svg_id] = c.pais; });

  concesiones.forEach((c) => {
    if (!c.svg_id) return;

    const svgGroup = document.getElementById(c.svg_id);
    const card = document.querySelector(`.concesion-card[data-svg-id="${c.svg_id}"]`);

    // Estrategia para encontrar el hit area, en orden de prioridad:
    // 1. area-hover-target DENTRO del grupo (contrato estándar)
    // 2. area-hover-target GLOBAL con sufijo numérico (Illustrator lo pone fuera del grupo)
    // 3. border-{svg_id} global — misma geometría, sirve como hit area
    // 4. Fallback al grupo raíz
    const svgEl = svgGroup?.querySelector('[id*="area-hover-target"], [data-name="area-hover-target"]')
      || document.getElementById(`area-hover-target`)
      || document.querySelector(`[data-name="area-hover-target"][id*="${c.svg_id}"]`)
      || document.getElementById(`border-${c.svg_id}`)
      || svgGroup;

    if (!svgGroup || !svgEl || !card) return;

    svgEl.addEventListener("mouseenter", () => activar(svgGroup, card, todosLosIds, svgIdAPais));
    svgEl.addEventListener("mouseleave", () => desactivar(svgGroup, card, todosLosIds, svgIdAPais));
    card.addEventListener("mouseenter", () => activar(svgGroup, card, todosLosIds, svgIdAPais));
    card.addEventListener("mouseleave", () => desactivar(svgGroup, card, todosLosIds, svgIdAPais));
    // Teclado: la fila se puede enfocar y enciende lo mismo que el cursor
    card.tabIndex = 0;
    card.addEventListener("focus", () => activar(svgGroup, card, todosLosIds, svgIdAPais));
    card.addEventListener("blur", () => desactivar(svgGroup, card, todosLosIds, svgIdAPais));
  });
}

function activar(svgEl, card, todosLosIds = [], svgIdAPais = {}) {
  resetOjo();
  resetSeleccionarTodas();
  svgEl.classList.add("concesion--activa");
  card.classList.add("concesion-card--activa");

  // Atenuar el resto de concesiones
  todosLosIds.forEach((id) => {
    if (id === svgEl.id) return;
    const otro = document.getElementById(id);
    if (otro) {
      otro.classList.add("concesion--atenuada");
      otro.classList.remove("concesion--activa");
    }
  });

  // Activar bandera del país correspondiente
  const pais = svgIdAPais[svgEl.id];
  const paisEl = getPaisEl(pais);
  paisEl?.classList.add('pais-btn--activo', 'pais--activo');

  if (AREA) encenderStats(true, AREA, { concesion: AREA.concesiones?.find(c => c.svg_id === svgEl.id) });
}

function desactivar(svgEl, card, todosLosIds = [], svgIdAPais = {}) {
  svgEl.classList.remove("concesion--activa");
  card.classList.remove("concesion-card--activa");

  todosLosIds.forEach((id) => {
    const otro = document.getElementById(id);
    if (otro) otro.classList.remove("concesion--atenuada", "concesion--activa");
  });

  // Desactivar bandera
  const pais = svgIdAPais[svgEl.id];
  const paisEl = getPaisEl(pais);
  paisEl?.classList.remove('pais-btn--activo', 'pais--activo');

  if (AREA) encenderStats(false, AREA);
}

/* ─── Proporción ha protegidas / concesionadas y «encendido» ────────────────
 * Pedido de Ricardo (12 dic): mostrar cuánto del área está concesionada (en
 * varias pasa del 50 %) y encender las cifras al pasar por la concesión, su
 * fila o la bandera del país. Propuesta de dataviz probada de 0.002 % a 100 %:
 * versión mínima (pedido 12 dic): frase de un renglón y barra de 4 px, sin
 * leyenda (repetía las cifras); las 4 cifras quedan como venían. Sólo usa t.stats:
 * si un lote no tiene hectáreas propias ('—') no se inventa, se dice.
 * ─────────────────────────────────────────────────────────────────────────── */
/* Proporción ha protegidas vs concesionadas (usa sólo t.stats) */
function numHa(s) {
  const n = parseFloat(String(s ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function renderProporcion(t) {
  const cont = document.querySelector(".diptico__stats--ap");
  const s = t.stats;
  if (!cont || !s) return;
  const pct = parseFloat(s.porcentaje);
  if (!Number.isFinite(pct)) return;
  cont.querySelectorAll(".stat")[2]?.classList.add("stat--ha-conc");

  const nombre = t.nombre || "el área";
  const redondo = Math.round(pct);
  let frase;
  if (pct >= 100) frase = `<strong>Toda</strong> la superficie de ${nombre} está concesionada.`;
  else if (pct < 1) frase = `<strong>Menos de 1</strong> de cada 100 hectáreas de ${nombre} está concesionada.`;
  else frase = `<strong>${redondo} de cada 100</strong> hectáreas de ${nombre} ${redondo === 1 ? "está concesionada" : "están concesionadas"}.`;

  let el = document.getElementById("stat-proporcion");
  if (!el) {
    el = document.createElement("div");
    el.id = "stat-proporcion";
    el.className = "stat-proporcion";
    cont.appendChild(el);
  }
  el.innerHTML = `
    <div class="stat-proporcion__texto">
      <p class="stat-proporcion__frase">${frase}</p>
      <p class="stat-proporcion__nota" id="stat-proporcion-nota" aria-live="polite"></p>
    </div>
    <div class="stat-proporcion__barra" role="img"
         aria-label="${s.hectareas_concesiones} de ${s.hectareas_area} hectáreas concesionadas (${s.porcentaje} %)">
      <span class="stat-proporcion__conc" style="width:${Math.min(pct, 100)}%"></span>
    </div>`;
}

/* Encender: detalle = { concesion } | { pais, n } | null */
function encenderStats(on, t, detalle) {
  const cont = document.querySelector(".diptico__stats--ap");
  const nota = document.getElementById("stat-proporcion-nota");
  if (!cont) return;
  cont.classList.toggle("is-encendido", on);
  if (!nota) return;
  if (!on) { nota.textContent = ""; return; }
  const total = t.concesiones?.length || 0;
  const c = detalle?.concesion;
  if (c) {
    const ha = numHa(c.hectareas);
    if (ha !== null) {
      nota.textContent = `${c.nombre}: ${c.hectareas.replace(/ dentro del área/, "")} ha dentro del área`;
    } else {
      nota.textContent = `${c.nombre}: 1 de ${total} lotes; juntos suman ${t.stats.hectareas_concesiones} ha`;
    }
  } else if (detalle?.pais) {
    nota.textContent = detalle.n === total
      ? `Todas las concesiones son de ${detalle.label}: ${t.stats.hectareas_concesiones} ha`
      : `${detalle.n} de ${total} concesiones son de ${detalle.label}`;
  }
}

/* ─── Tooltip de poblados ─────────────────────────────────────────────────── */

function initTooltipPoblados() {
  let tooltip = document.getElementById("mapa-tooltip");
  if (!tooltip) {
    tooltip = document.createElement("div");
    tooltip.id = "mapa-tooltip";
    tooltip.className = "mapa-tooltip";
    document.querySelector(".diptico__mapa")?.appendChild(tooltip);
  }

  const poblados = [
    { id: "poblado-el-lanchon", nombre: "El Lanchón" },
    { id: "poblado-sukapin", nombre: "Sukat Pin" },
    { id: "poblado-cuarenta-y-tres", nombre: "Cuarenta y Tres" },
    { id: "poblado-mani-watla", nombre: "Mani Wátla" },
    { id: "poblado-kligna", nombre: "Kligna" },
    { id: "poblado-lapan", nombre: "Lapan" },
    { id: "poblado-yulu", nombre: "Yulú" },
  ];

  const mapaEl = document.querySelector(".diptico__mapa");

  poblados.forEach(({ id, nombre }) => {
    const el = document.getElementById(id);
    if (!el) return;

    el.style.cursor = "pointer";

    el.addEventListener("mouseenter", () => {
      tooltip.textContent = nombre;
      tooltip.classList.add("mapa-tooltip--visible");
    });

    el.addEventListener("mousemove", (e) => {
      const rect = mapaEl.getBoundingClientRect();
      tooltip.style.left = `${e.clientX - rect.left + 14}px`;
      tooltip.style.top = `${e.clientY - rect.top - 10}px`;
    });

    el.addEventListener("mouseleave", () => {
      tooltip.classList.remove("mapa-tooltip--visible");
    });
  });
}

/* ─── Hover por país (bandera → concesiones) ──────────────────────────────── */

function initHoverPaises(concesiones) {
  const porPais = {};
  concesiones.forEach((c) => {
    if (!c.svg_id || !c.pais) return;
    if (!porPais[c.pais]) porPais[c.pais] = [];
    porPais[c.pais].push(c.svg_id);
  });

  const idsTodos = concesiones.filter(c => c.svg_id).map(c => c.svg_id);

  Object.entries(porPais).forEach(([pais, idsActivos]) => {
    const paisEl = getPaisEl(pais);
    if (!paisEl) return;

    paisEl.style.cursor = 'pointer';

    paisEl.addEventListener('mouseenter', () => {
      resetOjo();
      resetSeleccionarTodas();
      activarPais(idsActivos, idsTodos);
      paisEl.classList.add('pais-btn--activo', 'pais--activo');
      if (AREA) encenderStats(true, AREA, { pais, n: idsActivos.length, label: getLabelPais(pais) });
    });

    paisEl.addEventListener('mouseleave', () => {
      desactivarPais(idsTodos);
      paisEl.classList.remove('pais-btn--activo', 'pais--activo');
      if (AREA) encenderStats(false, AREA);
    });
  });
}

function activarPais(idsActivos, idsTodos) {
  idsTodos.forEach((id) => {
    const svgEl = document.getElementById(id);
    const card = document.querySelector(`.concesion-card[data-svg-id="${id}"]`);

    if (idsActivos.includes(id)) {
      svgEl?.classList.add('concesion--activa');
      svgEl?.classList.remove('concesion--atenuada');
      card?.classList.add('concesion-card--activa');
      card?.classList.remove('concesion-card--atenuada');
    } else {
      svgEl?.classList.add('concesion--atenuada');
      svgEl?.classList.remove('concesion--activa');
      card?.classList.add('concesion-card--atenuada');
      card?.classList.remove('concesion-card--activa');
    }
  });
}

function desactivarPais(idsTodos) {
  idsTodos.forEach((id) => {
    const svgEl = document.getElementById(id);
    const card = document.querySelector(`.concesion-card[data-svg-id="${id}"]`);

    svgEl?.classList.remove('concesion--activa', 'concesion--atenuada');
    card?.classList.remove('concesion-card--activa', 'concesion-card--atenuada');
  });
}

/* ─── Animación narrativa por país ────────────────────────────────────────────
 *
 * Secuencia opt-in: China → Canadá → Nicaragua → Reserva (→ Colombia si existe)
 * Se lanza desde un botón inyectado debajo del panel de concesiones.
 * Reutiliza completamente activarPais / desactivarPais / getPaisEl existentes.
 * Sin nuevo CSS. Sin nueva infraestructura.
 *
 * API pública: initAnimacionNarrativa(concesiones)
 * ─────────────────────────────────────────────────────────────────────────── */

// Orden narrativo canónico — países con más concesiones primero
const ORDEN_NARRATIVO = ['china', 'canada', 'colombia', 'nacional', 'reserva', 'sin-nombre'];

// Duración de cada paso en ms
const DURACION_PASO = 2800; // ms por paso de entrada
const DURACION_SALIDA = 180;  // ms entre cada concesión al revertir

// Estado interno del tour
let _tourTimers = [];
let _tourActivo = false;
let _todasActivas = false;
let _concesionesOcultas = false;

/* ─── Toggle ojo — ocultar/mostrar patrones y bordes de concesiones ─────────
 *
 * Alterna .concesiones--ocultas en #mapa-svg-inline.
 * El CSS oculta area-main y border-* de concesiones.
 * Preserva ríos, poblados, banderas y raster base.
 * Al ocultar cancela seleccionar-todas y el tour si estaban activos.
 * ─────────────────────────────────────────────────────────────────────────── */
function initToggleOjo(concesiones) {
  const panel = document.querySelector('.diptico__concesiones--mapa');
  if (!panel) return;

  document.getElementById('btn-toggle-ojo')?.remove();

  const btn = document.createElement('button');
  btn.id = 'btn-toggle-ojo';
  btn.type = 'button';
  btn.className = 'btn-tour-narrativo';
  btn.setAttribute('aria-label', 'Ocultar concesiones del mapa');
  btn.innerHTML = `
    <svg id="ojo-icon" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <ellipse cx="7" cy="7" rx="6" ry="4" stroke="currentColor" stroke-width="1.4" fill="none"/>
      <circle cx="7" cy="7" r="2" fill="currentColor"/>
    </svg>
    <span>Ocultar</span>
  `;

  const toggleBtn = panel.querySelector('.diptico__toggle-concesiones');
  if (toggleBtn) toggleBtn.appendChild(btn);
  else panel.appendChild(btn);

  btn.addEventListener('click', () => {
    _concesionesOcultas ? mostrarConcesiones(btn) : ocultarConcesiones(concesiones, btn);
  });
}

function ocultarConcesiones(concesiones, btn) {
  const idsTodos = concesiones.filter(c => c.svg_id).map(c => c.svg_id);
  if (_tourActivo) {
    const btnTour = document.getElementById('btn-tour-narrativo');
    if (btnTour) detenerTour(idsTodos, btnTour);
  }
  if (_todasActivas) {
    const btnTodas = document.getElementById('btn-seleccionar-todas');
    if (btnTodas) apagarTodas(idsTodos, btnTodas);
  }
  idsTodos.forEach(id => {
    document.getElementById(id)?.classList.remove('concesion--activa', 'concesion--atenuada');
    document.querySelector(`.concesion-card[data-svg-id="${id}"]`)?.classList.remove('concesion-card--activa', 'concesion-card--atenuada');
  });

  _concesionesOcultas = true;
  document.getElementById('mapa-svg-inline')?.classList.add('concesiones--ocultas');
  btn.classList.add('btn-tour-narrativo--activo');
  btn.querySelector('span').textContent = 'Mostrar';
  btn.setAttribute('aria-label', 'Mostrar concesiones del mapa');
  btn.querySelector('#ojo-icon').innerHTML = `
    <ellipse cx="7" cy="7" rx="6" ry="4" stroke="currentColor" stroke-width="1.4" fill="none"/>
    <line x1="2" y1="2" x2="12" y2="12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
  `;
}

function mostrarConcesiones(btn) {
  _concesionesOcultas = false;
  document.getElementById('mapa-svg-inline')?.classList.remove('concesiones--ocultas');
  btn.classList.remove('btn-tour-narrativo--activo');
  btn.querySelector('span').textContent = 'Ocultar';
  btn.setAttribute('aria-label', 'Ocultar concesiones del mapa');
  btn.querySelector('#ojo-icon').innerHTML = `
    <ellipse cx="7" cy="7" rx="6" ry="4" stroke="currentColor" stroke-width="1.4" fill="none"/>
    <circle cx="7" cy="7" r="2" fill="currentColor"/>
  `;
}

function resetOjo() {
  if (!_concesionesOcultas) return;
  const btn = document.getElementById('btn-toggle-ojo');
  if (btn) mostrarConcesiones(btn);
}

/* ─── Botón "Seleccionar todas" ───────────────────────────────────────────────
 *
 * Enciende simultáneamente todos los SVG y cards del territorio.
 * No activa banderas. Cualquier otra interacción lo apaga automáticamente.
 * ─────────────────────────────────────────────────────────────────────────── */
function initSeleccionarTodas(concesiones) {
  const idsConSvg = concesiones.filter(c => c.svg_id);
  if (idsConSvg.length < 2) return;

  const idsTodos = idsConSvg.map(c => c.svg_id);

  const panel = document.querySelector('.diptico__concesiones--mapa');
  if (!panel) return;

  document.getElementById('btn-seleccionar-todas')?.remove();

  const btn = document.createElement('button');
  btn.id = 'btn-seleccionar-todas';
  btn.type = 'button';
  btn.className = 'btn-tour-narrativo';
  btn.setAttribute('aria-label', 'Seleccionar todas las concesiones');
  btn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="5" height="5" rx="1" fill="currentColor"/>
      <rect x="8" y="1" width="5" height="5" rx="1" fill="currentColor"/>
      <rect x="1" y="8" width="5" height="5" rx="1" fill="currentColor"/>
      <rect x="8" y="8" width="5" height="5" rx="1" fill="currentColor"/>
    </svg>
    <span>Seleccionar todas</span>
  `;

  const toggleBtn = panel.querySelector('.diptico__toggle-concesiones');
  if (toggleBtn) toggleBtn.appendChild(btn);
  else panel.appendChild(btn);

  btn.addEventListener('click', () => {
    _todasActivas ? apagarTodas(idsTodos, btn) : encenderTodas(idsTodos, btn);
  });
}

function encenderTodas(idsTodos, btn) {
  // Si las capas están ocultas, mostrarlas primero — seleccionar sin ver no tiene sentido
  if (_concesionesOcultas) {
    const btnOjo = document.getElementById('btn-toggle-ojo');
    if (btnOjo) mostrarConcesiones(btnOjo);
  }
  if (_tourActivo) {
    const btnTour = document.getElementById('btn-tour-narrativo');
    if (btnTour) detenerTour(idsTodos, btnTour);
  }
  _todasActivas = true;
  btn.classList.add('btn-tour-narrativo--activo');
  btn.querySelector('span').textContent = 'Deseleccionar';
  idsTodos.forEach(id => {
    const svgEl = document.getElementById(id);
    const card = document.querySelector(`.concesion-card[data-svg-id="${id}"]`);
    svgEl?.classList.add('concesion--activa');
    svgEl?.classList.remove('concesion--atenuada');
    card?.classList.add('concesion-card--activa');
    card?.classList.remove('concesion-card--atenuada');
  });
}

function apagarTodas(idsTodos, btn) {
  _todasActivas = false;
  btn.classList.remove('btn-tour-narrativo--activo');
  btn.querySelector('span').textContent = 'Seleccionar todas';
  idsTodos.forEach(id => {
    document.getElementById(id)?.classList.remove('concesion--activa', 'concesion--atenuada');
    document.querySelector(`.concesion-card[data-svg-id="${id}"]`)?.classList.remove('concesion-card--activa', 'concesion-card--atenuada');
  });
}

function resetSeleccionarTodas() {
  if (!_todasActivas) return;
  const btn = document.getElementById('btn-seleccionar-todas');
  const idsTodos = Array.from(
    document.querySelectorAll('.concesion-card[data-svg-id]')
  ).map(c => c.dataset.svgId);
  if (btn) apagarTodas(idsTodos, btn);
}

function initAnimacionNarrativa(concesiones) {
  // Calcular qué países hay en este mapa (en orden narrativo)
  const paisesPresentes = ORDEN_NARRATIVO.filter(p =>
    concesiones.some(c => c.pais === p && c.svg_id)
  );
  const idsConSvg = concesiones.filter(c => c.svg_id);
  // El tour tiene sentido si hay algo que recorrer paso a paso: 2+ países,
  // o 1 país con 2+ concesiones (caso monopaís, ej. Rama y Kriol).
  if (paisesPresentes.length < 1) return;
  if (paisesPresentes.length < 1 || idsConSvg.length < 1) return;

  const idsTodos = concesiones.filter(c => c.svg_id).map(c => c.svg_id);

  // Agrupar svg_ids por país
  const porPais = {};
  concesiones.forEach(c => {
    if (!c.svg_id || !c.pais) return;
    if (!porPais[c.pais]) porPais[c.pais] = [];
    porPais[c.pais].push(c.svg_id);
  });

  // Inyectar el botón debajo del panel de concesiones
  const panel = document.querySelector('.diptico__concesiones--mapa');
  if (!panel) return;

  // Evitar duplicados en resize — reusar el botón si ya existe
  const btnExistente = document.getElementById('btn-tour-narrativo');
  if (btnExistente) btnExistente.remove();

  const btn = document.createElement('button');
  btn.id = 'btn-tour-narrativo';
  btn.type = 'button';
  btn.className = 'btn-tour-narrativo';
  btn.setAttribute('aria-label', 'Recorrer concesiones por país');
  btn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <polygon points="3,1 13,7 3,13" fill="currentColor"/>
    </svg>
    <span>Recorrer por país</span>
  `;
  // Insertar el botón inline junto al título "Detalle de concesiones"
  const toggleBtn = panel.querySelector('.diptico__toggle-concesiones');
  if (toggleBtn) {
    toggleBtn.appendChild(btn);
  } else {
    panel.appendChild(btn);
  }

  btn.addEventListener('click', () => {
    if (_tourActivo) {
      detenerTour(idsTodos, btn);
    } else {
      lanzarTour(paisesPresentes, porPais, idsTodos, btn);
    }
  });

  // Cancelar tour si el usuario interactúa con cualquier elemento del mapa
  const mapaEl = document.querySelector('.diptico__mapa');
  if (mapaEl) {
    mapaEl.addEventListener('mousemove', () => {
      if (_tourActivo) {
        detenerTour(idsTodos, btn);
        sessionStorage.setItem(`tour-visto-${document.body.dataset.territorio}`, '1');
      }
    }, { passive: true });
  }

  // Autoplay — solo la primera vez en la sesión
  const SESSION_KEY = `tour-visto-${document.body.dataset.territorio}`;
  const yaVisto = sessionStorage.getItem(SESSION_KEY);

  // Si acaba de correr la intro del minimapa, el recorrido queda a pedido (botón)
  if (huboIntro()) {
    sessionStorage.setItem(SESSION_KEY, '1');
  } else if (!yaVisto) {
    setTimeout(() => {
      if (!_tourActivo) {
        lanzarTour(paisesPresentes, porPais, idsTodos, btn);
        sessionStorage.setItem(SESSION_KEY, '1');
      }
    }, 1500);
  }
}

function encenderPais(idsActivos) {
  // Enciende concesiones de un país sin atenuar las demás
  idsActivos.forEach(id => {
    const svgEl = document.getElementById(id);
    const card = document.querySelector(`.concesion-card[data-svg-id="${id}"]`);
    svgEl?.classList.add('concesion--activa');
    svgEl?.classList.remove('concesion--atenuada');
    card?.classList.add('concesion-card--activa');
    card?.classList.remove('concesion-card--atenuada');
  });
}

function lanzarTour(pasos, porPais, idsTodos, btn) {
  resetOjo();
  _tourActivo = true;
  btn.querySelector('span').textContent = 'Detener';
  btn.classList.add('btn-tour-narrativo--activo');

  // Ocultar todas las capas SVG al inicio — aparecerán de una en una
  idsTodos.forEach(id => {
    const svgEl = document.getElementById(id);
    if (svgEl) svgEl.style.opacity = '0';
  });

  pasos.forEach((pais, i) => {
    const t1 = setTimeout(() => {
      // Aparecer cada concesión del país escalonada cada 300ms
      porPais[pais].forEach((id, j) => {
        setTimeout(() => {
          const svgEl = document.getElementById(id);
          if (svgEl) svgEl.style.opacity = '';   // vuelve al CSS normal
          encenderPais([id]);
        }, j * 300);
      });
      const paisEl = getPaisEl(pais);
      paisEl?.classList.add('pais-btn--activo', 'pais--activo');
    }, i * DURACION_PASO);

    _tourTimers.push(t1);
  });

  // Finalizar — revertir en orden inverso, más rápido
  const tFin = setTimeout(() => {
    // Construir lista plana de todas las concesiones en el orden en que aparecieron
    const ordenAparicion = pasos.flatMap(pais => porPais[pais]);
    const ordenInverso = [...ordenAparicion].reverse();

    // Apagar banderas todas de golpe
    pasos.forEach(pais => {
      getPaisEl(pais)?.classList.remove('pais-btn--activo', 'pais--activo');
    });

    // Apagar capas SVG y cards una por una en orden inverso
    // Primero desaparece el fill/patrón, luego el border como "eco"
    ordenInverso.forEach((id, i) => {
      const tSalida = setTimeout(() => {
        // 1. Quitar clase activa — desaparece el fill y la card
        const svgEl = document.getElementById(id);
        svgEl?.classList.remove('concesion--activa');
        svgEl?.style && (svgEl.style.opacity = '0');
        const card = document.querySelector(`.concesion-card[data-svg-id="${id}"]`);
        card?.classList.remove('concesion-card--activa');

        // 2. Border se apaga 350ms después — efecto de eco
        const tBorder = setTimeout(() => {
          const borderEl = document.getElementById(`border-${id}`);
          if (borderEl) {
            borderEl.style.opacity = '0';
            borderEl.style.transition = 'opacity 300ms ease';
          }
        }, 350);
        _tourTimers.push(tBorder);
      }, i * DURACION_SALIDA);
      _tourTimers.push(tSalida);
    });

    // Reset final — limpiar opacity inline de grupos y borders
    const tReset = setTimeout(() => {
      idsTodos.forEach(id => {
        const svgEl = document.getElementById(id);
        if (svgEl) svgEl.style.opacity = '';
        const borderEl = document.getElementById(`border-${id}`);
        if (borderEl) {
          borderEl.style.opacity = '';
          borderEl.style.transition = '';
        }
      });
      desactivarPais(idsTodos);
      _tourActivo = false;
      btn.querySelector('span').textContent = 'Recorrer por país';
      btn.classList.remove('btn-tour-narrativo--activo');
    }, ordenInverso.length * DURACION_SALIDA + 200);
    _tourTimers.push(tReset);

  }, pasos.length * DURACION_PASO + 600);

  _tourTimers.push(tFin);
}

function detenerTour(idsTodos, btn) {
  _tourTimers.forEach(clearTimeout);
  _tourTimers = [];
  _tourActivo = false;
  const btnTodas = document.getElementById('btn-seleccionar-todas');
  if (btnTodas && _todasActivas) apagarTodas(idsTodos, btnTodas);

  // Limpiar opacity inline de grupos y borders
  idsTodos.forEach(id => {
    const svgEl = document.getElementById(id);
    if (svgEl) svgEl.style.opacity = '';
    const borderEl = document.getElementById(`border-${id}`);
    if (borderEl) {
      borderEl.style.opacity = '';
      borderEl.style.transition = '';
    }
  });
  desactivarPais(idsTodos);
  Object.values(PAIS_SVG_ID).forEach(id => {
    document.getElementById(id)?.classList.remove('pais-btn--activo', 'pais--activo');
  });

  btn.querySelector('span').textContent = 'Recorrer por país';
  btn.classList.remove('btn-tour-narrativo--activo');
}

/* ─── Navegación entre territorios ──────────────────────────────────────────
 *
 * Lee data-territorio del body, calcula posición en TERRITORIOS,
 * inyecta href en #nav-prev / #nav-next, llena el <select> #nav-contador
 * (junto al título — salto directo a cualquier territorio) y muestra el
 * contador de texto plano #nav-contador-display en la barra de abajo.
 *
 * Solo navega entre territorios con assets definidos (los que tienen SVG real).
 * El href se resuelve relativo al index.html de cada territorio:
 *   ../../atlas/NN-territorio/index.html
 * ─────────────────────────────────────────────────────────────────────────── */

function initNavegacion() {
  const nav = document.getElementById('atlas-nav');
  if (!nav) return;

  const id = document.body.dataset.territorio;
  if (!id) return;

  // Solo territorios con assets reales — excluye pendientes sin SVG
  const conAssets = TERRITORIOS.filter(
    t => t.assets?.desktop?.svg && t.assets.desktop.svg !== ''
  );

  const idx = conAssets.findIndex(t => t.id === id);
  if (idx === -1) return;

  const total = conAssets.length;
  const prevTerr = idx > 0 ? conAssets[idx - 1] : null;
  const nextTerr = idx < total - 1 ? conAssets[idx + 1] : null;

  // Contador de texto plano "03 / 18" — barra de abajo, no interactivo
  const contadorDisplay = document.getElementById('nav-contador-display');
  if (contadorDisplay) {
    // Numeración propia del área (01–18), no la posición entre las que ya tienen mapa
    const num = conAssets[idx].numero || String(idx + 1).padStart(2, '0');
    const tot = String(TERRITORIOS.length).padStart(2, '0');
    contadorDisplay.textContent = `${num} / ${tot}`;
  }

  // Selector real (junto al título) — salto directo a cualquier territorio.
  // Vive ahí y no abajo porque el picker nativo se ancla a donde está el
  // <select> en el layout; si estuviera abajo, siempre se abriría abajo
  // sin importar desde dónde lo dispares.
  const selector = document.getElementById('nav-contador');
  if (selector && selector.tagName === 'SELECT') {
    selector.innerHTML = conAssets
      .map((t, i) => {
        const num = t.numero || String(i + 1).padStart(2, '0');
        const href = `../../areas-protegidas/${t.id}/index.html`;
        const selected = i === idx ? ' selected' : '';
        return `<option value="${href}"${selected}>${num} · ${t.nombre}</option>`;
      })
      .join('');

    selector.addEventListener('change', () => {
      if (selector.value) window.location.href = selector.value;
    });
  }

  // Botón anterior
  const btnPrev = document.getElementById('nav-prev');
  const lblPrev = document.getElementById('nav-prev-label');
  if (btnPrev) {
    if (prevTerr) {
      btnPrev.href = `../../areas-protegidas/${prevTerr.id}/index.html`;
      btnPrev.title = prevTerr.nombre;
      if (lblPrev) lblPrev.textContent = prevTerr.nombre;
    } else {
      btnPrev.classList.add('atlas-nav__btn--disabled');
      btnPrev.removeAttribute('href');
    }
  }

  // Botón siguiente
  const btnNext = document.getElementById('nav-next');
  const lblNext = document.getElementById('nav-next-label');
  if (btnNext) {
    if (nextTerr) {
      btnNext.href = `../../areas-protegidas/${nextTerr.id}/index.html`;
      btnNext.title = nextTerr.nombre;
      if (lblNext) lblNext.textContent = nextTerr.nombre;
    } else {
      btnNext.classList.add('atlas-nav__btn--disabled');
      btnNext.removeAttribute('href');
    }
  }

  // Teclado: ← → navega, Escape vuelve al índice
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowLeft' && prevTerr) window.location.href = btnPrev.href;
    if (e.key === 'ArrowRight' && nextTerr) window.location.href = btnNext.href;
    if (e.key === 'Escape') {
      const inicio = document.getElementById('nav-inicio');
      if (inicio) window.location.href = inicio.href;
    }
  });
}

// initNavegacion() se llama desde init() después de insertar el template.
