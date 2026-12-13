# Atlas — Parte II · Áreas protegidas

Segunda parte del atlas de FDR: concesiones mineras dentro de áreas protegidas
de Nicaragua. Vive en el mismo proyecto que la Parte I, pero **no comparte
archivos editables con ella**. La Parte I (`atlas/`) está cerrada y no se toca.

Última actualización: 20 nov 2026.

---

## Cómo verlo en local

```bash
cd ~/fdr-atlas
python3 -m http.server 8000
```

| Qué | URL |
|---|---|
| Portada de entrada (elige Parte I o II) | http://localhost:8000/ |
| Parte II — portada e índice | http://localhost:8000/areas-protegidas/ |
| Parte II — Bosawás (primer mapa) | http://localhost:8000/areas-protegidas/ap-05-bosawas/ |
| Parte I — sin cambios | http://localhost:8000/atlas/ |

Si un cambio no aparece: **Cmd + Shift + R**.

---

## Estructura

```txt
index.html                       ← portada de entrada (nueva) → atlas/ y areas-protegidas/
atlas/                           ← PARTE I — cerrada, no editar
areas-protegidas/
  index.html                     ← portada + índice de la Parte II (índice generado desde los datos)
  ap-NN-nombre/index.html        ← una página por área (18)
js/ap/
  data-areas-protegidas.js       ← TODOS los datos de la Parte II
  render-ap.js                   ← copia derivada de js/render-diptico.js
templates/diptico-ap.html        ← plantilla con 4 indicadores + ficha
css/ap.css                       ← se carga después de css/diptico.css; solo agrega
mapas-svg/ap-NN-nombre/desktop-ap-NN-Nombre.svg
mapas-raster/ap-NN-nombre/desktop-ap-NN-Nombre.webp (+ .png fuente)
```

**Regla:** nada de la Parte II edita `js/render-diptico.js`, `js/data-territorios.js`,
`templates/diptico-base.html` ni `css/diptico.css`. La Parte II los *lee* (diptico.css)
o tiene su propia copia (render, template). Si hace falta un ajuste visual, va en `css/ap.css`.

Prefijo `ap-` en todos los ids y carpetas para no chocar con los números de la Parte I
(`02-creole-bluefields` ≠ `ap-02-cerro-silva`).

---

## Qué tiene de nuevo respecto a la Parte I

| Elemento | Dónde |
|---|---|
| Categoría de manejo arriba del nombre (Reserva Natural, Humedal…) | `categoria` |
| 4.º indicador: **% de superficie concesionada** con barra | `stats.porcentaje` |
| Ficha legal (creación, ley/decreto, Biosfera, RAMSAR): **ya no se muestra** desde el 3 dic (repetía el texto descriptivo); los datos siguen en `ficha` | `ficha` |
| Ecosistemas en riesgo e impactos: **ya no se muestran** como etiquetas desde el 3 dic (repetían el texto de Concesión minera); los datos siguen en los campos | `ecosistemas`, `impactos` |
| Los 4 datos en una fila de 4 recuadros oscuros **debajo** del banner (2×2 si la columna mide menos de 520 px y en móvil); etiquetas cortas en escritorio, largas en móvil y para lectores | `.diptico__stats--ap` en `css/ap.css` |
| Columna derecha en fondo claro con ramas (`img/fondos/fondo-info-claro.webp`, fuente `img/temp/mpas-reservas-2.png`); quitar `fondo_info` de COMUNES vuelve al verde oscuro | `fondo_info` en COMUNES, `.diptico--info-claro` en `css/ap.css` |
| Poblados como triángulos (se construyen desde el círculo del SVG: el círculo queda inscrito) | `poblados_a_triangulos()` y `TRIANGULO_POBLADO.escala` en render-ap.js |
| Subtítulo del banner: solo la ubicación (departamento / región); los pueblos ya no se repiten ahí | `ubicacion`, `renderHeader()` |
| Banner propio de la Parte II | `COMUNES.banner` → `img/banners/banner-ap.webp` |
| Brillo de los ríos en bucle: 3 vetas con ritmo y respiración propios | `aplicarBrilloRios()` en render-ap.js, `#rios-brillo` en `css/ap.css` |
| Banderas circulares (sprite `img/banderas/banderas.svg`, un símbolo por `pais`) en el chip de cada concesión, la portada y el índice | `banderaSVG()` en data-areas-protegidas.js |
| Proporción ha protegidas / concesionadas (frase + barra) y encendido de cifras al pasar por concesión, fila o bandera | `renderProporcion()`, `encenderStats()` en render-ap.js; `.stat-proporcion` en `css/ap.css` |
| Halo rojizo difuminado en cada concesión («área afectada»): clon del contorno, rojo #c0392b, desenfoque 6, `mix-blend-mode: hard-light` al 0.15 (`--halo-intensidad`) | `aplicarHaloConcesiones()` en render-ap.js, `#concesiones-halo` en `css/ap.css` |
| Enlaces "Ver también en la Parte I" (ocultos desde el 12 dic: `mostrar_relacionados: false` en COMUNES) | `territorios_relacionados` |
| País nuevo **Reino Unido** (color, patrón, badge) | `paises`, `css/ap.css`, `ESCALAS_PAIS` en render-ap.js |
| Índice agrupado por región y totales de portada calculados | `seccion`, `getTotales()` |
| Numeración propia (05 / 18) aunque solo haya un mapa listo | `numero` |
| Sombra en los ríos y brillo animado que los recorre (ver sección abajo) | `SOMBRA_RIOS`, `BRILLO_RIOS` en `js/ap/render-ap.js`; `#rios-brillo` en `css/ap.css` |

---

## Orden y numeración (decidido)

Sigue el orden del documento de contenido de FDR, agrupado por región:

| Sección | Áreas |
|---|---|
| Reserva de Biosfera Río San Juan y Caribe Sur | 01 Indio Maíz · 02 Cerro Silva · 03 Humedales de Bluefields · 04 Río San Juan |
| Región de Bosawás | **05 Bosawás** · 06 Bana Cruz · 07 Cola Blanca · 08 Pis Pis · 09 Saslaya |
| Caribe Norte | 10 Yulu |
| Macizos del norte: Matagalpa y Estelí | 11 Yucul · 12 Guabule · 13 Cerro Frío–La Cumplida · 14 Apante · 15 Salto Río Yasica · 16 Cerro El Arenal · 17 Quiabuc–Las Brisas |
| Caribe Sur | **18 Serranías de Yolaina** (último, como en el documento) |

---

## Sombra de los ríos

No se dibuja en Illustrator: `render-ap.js` copia el grupo `#rios` del SVG, lo pinta
de un azul más oscuro y lo coloca **debajo** del original, desplazado. Funciona en
todos los mapas de la Parte II que tengan una capa `rios`. Se ajusta en
`SOMBRA_RIOS` (`js/ap/render-ap.js`):

| Valor | Actual | Efecto |
|---|---|---|
| `color` | `#06283f` | color de la sombra (el río es `#1f78b4`) |
| `dx`, `dy` | `1.1`, `1.4` | desplazamiento a la derecha y hacia abajo |
| `opacidad` | `0.55` | más alto = sombra más marcada |
| `ancho_extra` | `0.3` | grosor extra respecto al río |

Se usa una copia y no `filter: drop-shadow` para que también salga en el PDF
vectorial y se vea igual en todos los navegadores.

### Brillo que recorre los ríos

Un destello claro avanza por los ríos en loop infinito. Capas, de abajo arriba:
`#rios-sombra` → `#rios` (Illustrator) → `#rios-brillo`.

Los ríos de QGIS vienen partidos en ~760 tramos diminutos con sentidos mezclados.
Al cargar, `render-ap.js` une los tramos que se tocan en cadenas continuas (corta en
las bifurcaciones) y dibuja un trazado nuevo por cadena. En Bosawás quedan 74
cadenas que cubren ~80 % del largo de los ríos. Se prepara cuando el navegador está
libre (~0.2 s, una sola vez) para no retrasar el mapa.

| Qué ajustar | Dónde | Actual |
|---|---|---|
| Color y grosor del destello | `#rios-brillo` en `css/ap.css` | `#8af0ff`, 1.8 px (río a 1.4 px) |
| Destellos y huecos (3 por vuelta, por veta) | `stroke-dasharray` de `.rios-brillo__veta--a/b/c` | `20 40 14 56 18 52` · `14 46 22 62 12 64` · `26 50 16 70 20 78` |
| Velocidad | `animation` (más segundos = más lento) | `9s` · `11s` · `13s` |
| Unir tramos / largo mínimo / paso | `BRILLO_RIOS` en `render-ap.js` | `1.5`, `25`, `2.5` |

Si se cambia el `stroke-dasharray`, el `stroke-dashoffset` final de cada
`@keyframes ap-brillo-flujo-*` debe ser la suma negativa (hoy `-200`, `-220`, `-260`) o el loop salta.

Rendimiento: se anima una sola propiedad (`stroke-dashoffset`) en un solo grupo, sin
filtros; se pausa fuera de pantalla; no corre con "reducir movimiento" ni al
imprimir. En la prueba se mantuvo a 60 fps, igual que sin brillo.
El sentido del destello en cada río es arbitrario: el SVG no guarda hacia dónde
corre el agua.

---

## Agregar el mapa de un área (checklist)

1. **Illustrator** — capas con estos nombres (Object IDs: Layer Names):
   ```
   territorio-borde                 ← trazo del límite, TRAZO normal (no Expand)
   concesiones
     {pais}                         ← china / colombia / reino-unido…
       {svg_id}                     ← ej. la-diabla-cerro-kum
         area-main
         area-main-hover
         border-{svg_id}            ← TRAZADO directo, no grupo
         area-hover-target          ← TRAZADO directo, encima de todo
   rios · paises · referencia · poblados
   ```
2. **Antes de exportar**, borrar del .ai:
   - la capa de referencia con el PNG de fondo (si no, sale dentro del SVG como `<image>`);
   - el texto "FUNDACIÓN DEL RÍO" del SVG. El logo de FDR va **dentro del fondo PNG**;
     la plantilla de la Parte II ya no pone el logo flotante (se quitó el 20 nov).
3. **Comprobar el calce** con el fondo: PNG en una capa bloqueada, X 0 · Y 0 · 927 × 980,
   opacidad 50 %. El límite tiene que caer sobre el borde del relieve.
4. `File → Save As → SVG` (no Export As). Verificar: `viewBox="0 0 927 980"`.
5. Copiar:
   - SVG → `mapas-svg/ap-NN-nombre/desktop-ap-NN-Nombre.svg`
   - PNG → `mapas-raster/ap-NN-nombre/desktop-ap-NN-Nombre.png` y convertir a `.webp`
6. En `js/ap/data-areas-protegidas.js`, en esa área:
   ```js
   assets: assetsDe('ap-NN-nombre', 'ap-NN-Nombre'),
   concesiones: [
     { nombre: '…', svg_id: '…', empresa: '…', pais: 'china', hectareas: '…' },
   ],
   ```
   El `svg_id` debe ser idéntico al nombre del grupo en Illustrator.
7. Abrir la página en local y pasar el mouse por la tarjeta de la concesión:
   el borde del lote debe animarse en el color del país.

### Flujo rápido para iterar un mapa que ya existe

1. En Illustrator, **Save As → SVG directo a su carpeta final**, reemplazando
   (`mapas-svg/ap-NN-nombre/desktop-ap-NN-Nombre.svg`). Nada de pasar por `img/temp`.
2. Revisar en la terminal (con el servidor andando en otra pestaña):
   ```bash
   bash scripts/ap/revisar-svg.sh mapas-svg/ap-05-bosawas/desktop-ap-05-Bosawas.svg
   ```
   Revisa lienzo, imagen incrustada, texto de FDR, línea antigua, capas y
   bordes agrupados; lista las fuentes usadas.
3. **Cmd + Shift + R** en el navegador.

El fondo igual: guardar el PNG en `mapas-raster/ap-NN-nombre/` y convertirlo a webp
(`cwebp -q 82 archivo.png -o archivo.webp`, o desde Photoshop).

Los archivos de la Parte II no están en git: antes de una prueba arriesgada,
hacer commit para poder volver atrás. El `.ai` sigue siendo la fuente.

---

## Lo que aprendimos con Bosawás

| Síntoma | Causa | Solución |
|---|---|---|
| El límite no calzaba con el relieve (20–40 px) | La línea del límite venía de **otro polígono** que el usado para recortar el relieve y los ríos (99.6 % de los ríos caían dentro del relieve, 15 % fuera de la línea). No era deformación del fondo: ningún escalado/perspectiva lo corregía. | Se rehízo el límite a partir del borde del fondo (`img/temp/territorio-borde-desde-fondo.svg`) y se pegó con Paste in Place. |
| Pico en la punta norte | Trazado abierto (30 px entre puntas) | Object → Path → Join (⌘J) |
| Mapa borroso con bloques | El PNG de referencia salió en el SVG como `<image>` y la ruta no existía | Borrar la capa de referencia antes de exportar |
| Logo encimado | Texto "FUNDACIÓN DEL RÍO" en el SVG + logo flotante de la página + logo en el fondo | El logo queda solo en el fondo PNG: se borró el texto del SVG y el `<img id="header-logo">` de `templates/diptico-ap.html` |
| Borde de la concesión sin color del país | `border-…` era un grupo con un trazado de color propio | Desagrupar: el id va en el trazado |
| Límite de grosor desigual | Expand convierte el trazo en forma rellena | No usar Expand; trazo normal de 3.3 px |

**Fondo nuevo (3 dic):** el relieve del PNG bajó 40 px y se movió 60 px a la izquierda
(mismo tamaño); las ilustraciones quedaron en su lugar y el fondo ya no trae el logo de FDR
ni el halo rojo (el logo se recuperó en el PNG del 3 dic, 15:00). Para que el SVG calce sin reexportar, sus capas `territorio-borde`,
`concesiones`, `rios` y `poblados` van envueltas en `<g class="ap-desplazado"
transform="translate(-60 40)">` (script `scripts/ap/desplazar-svg.py`). **Al reexportar
desde Illustrator**: mover esas 4 capas X −60 · Y +40 en el .ai; el SVG nuevo ya no necesita
la envoltura.

**Versión instalada (20 nov):** SVG de las 18:44 y fondo de las 18:43, que ya trae el logo de FDR (el fondo trae un halo
rojo fijo alrededor de la concesión; el SVG, una flecha curva en el mapa de ubicación). Límite como trazo
normal de 3.3 px, cerrado. Calce con el fondo: mediana 1 px, 90 % de los puntos a
menos de 3 px.

**Fuentes del SVG:** este mapa usa Poppins y Anton (además de Helvetica). Se cargan
desde Google Fonts en `css/ap.css` para que se vean igual en equipos que no las
tienen instaladas. Si un mapa nuevo usa otra fuente, agregarla en ese `@import`.

**Ojo al reexportar:** si `territorio-borde` empieza con `M589.1,115`, volvió la
línea antigua, que no calza.

---

## Yolaina (19): mapa armado desde capas sueltas

Ricardo dejó las capas exportadas por separado (`mapas-svg/ap-20/`: límite, lote, ríos y
rayado, cada una en su artboard) y el fondo con logos (`mapas-raster/20/mpas-reservas.png`).
`scripts/ap/armar-yolaina.py` las junta usando el SVG de Bosawás como plantilla y escribe
`mapas-svg/ap-18-yolaina/desktop-ap-18-Yolaina.svg`. El calce sobre el fondo se calculó
(lote sobre límite, ríos dentro del límite, límite sobre el relieve del `.ai` y ese relieve
sobre el PNG). Cambios respecto a Bosawás por el fondo nuevo: título a 25 px y barra más
corta (para no tapar el logo de Heinrich Böll) y leyenda de países 130 px más abajo (la punta
este de la reserva cae donde iba). Sin comunidades: se quitó la leyenda «Símbolo de comunidad».

**Editar en Illustrator.** El SVG de Yolaina se abre y se edita normal (necesita Poppins
instalada). Desde que se edite en Illustrator, ese archivo pasa a ser el original: no volver a
correr `armar-yolaina.py`, porque lo pisaría. Al guardar, Illustrator renombra clases y quita
grupos vacíos (`poblado-marcadores`); la página lo tolera. Lo que tiene que conservar su nombre:
`territorio-borde`, `rios`, `concesiones › china › el-pijibaye › area-main, area-main-hover,
border-el-pijibaye (trazado, no grupo), area-hover-target`, y los `pais-*`.

### Lo que aprendimos: la forma económica para el próximo mapa

Lo caro de Yolaina no fue el mapa sino **reconstruir posiciones**: cada capa venía en su
propio artboard y hubo que calcular el calce con scripts. En Illustrator eso ya está resuelto.

1. Abrir `mapas-svg/ap-05-bosawas/desktop-ap-05-Bosawas.svg` (o el de Yolaina) y **Save As**
   `desktop-ap-NN-Nombre.svg` en su carpeta: hereda título, leyenda, minimapa y nombres de capa.
2. Poner el PNG de fondo nuevo en una capa bloqueada (X 0 · Y 0 · 927 × 980, 50 %).
3. Pegar límite, lote y ríos **dentro de los grupos que ya existen** (vaciando los de la
   plantilla) y escalarlos sobre el relieve. Renombrar el grupo del lote con su `svg_id`.
4. Cambiar el nombre en el título y mover el círculo del minimapa.
5. Borrar la capa del PNG y **Save As → SVG**.

Si se prefiere exportar capas sueltas, que salgan **todas desde un mismo artboard 927 × 980**
con el PNG en su lugar: así ya vienen alineadas y no hay que calcular nada.

Mandar junto con los archivos: **número del área, nombre del lote y empresa**. Y dejar los
logos del fondo fuera de la barra del título (arriba a la izquierda, hasta x ≈ 780 · y ≈ 100)
y de la columna de la leyenda (x > 790 · y 330–760).

---

## Método QGIS → web (sin Illustrator)

Desde Cola Blanca, los mapas salen directo de la exportación SVG del Print Layout de QGIS
(la misma hoja A4 de siempre, con ficha, cuadrícula y relieve incrustado). Dos comandos:

```bash
python3 scripts/ap/qgis-a-web.py ~/Documents/FDR/2026/svgnov22/04-COLABLANCA.svg \
    --id ap-07-cola-blanca --archivo ap-07-Cola-Blanca --titulo "Cerro Cola Blanca"
python3 scripts/ap/componer-fondo.py --id ap-07-cola-blanca --archivo ap-07-Cola-Blanca
```

Después, en `js/ap/data-areas-protegidas.js`: `assets: assetsDe(...)` y `concesiones` con el
`svg_id` que imprime el primer comando; y la página `areas-protegidas/<id>/index.html`.

**Qué hace `qgis-a-web.py`** (reglas en `scripts/ap/qgis_extract.py`, sin índices fijos):
- Reconoce por estilo: relieve (tiles de imagen), máscara blanca, límite (negro ≥ 8),
  ríos (#1f78b4), poblados, cuadrícula (#9e9e9e) y concesiones (cualquier otro color).
  Descarta solo la ficha, leyenda, cuadrícula, escala, norte, máscara y su borde gris.
- Nombre de cada lote y país: de la leyenda de QGIS (texto junto al parche y bandera).
- Encuadra la reserva en 927 × 980 (caja 560 × 700 centrada en 400, 525) para dejar libres
  el título y la columna de la leyenda; si igual la pisa, baja la leyenda.
- Recorta las concesiones al límite de la reserva (en QGIS a veces se salen).
- Ubica el círculo del minimapa con la cuadrícula UTM de QGIS (NAD27 16N) y las hectáreas.
- Deja `mapas-raster/<id>/relieve-<archivo>.png`: el relieve ya encuadrado, para el fondo.

**Qué hace `componer-fondo.py`:** placa (papel + ilustraciones + logos) × tinte verde según
la luminosidad del relieve. Placa y tinte salieron de los fondos de Bosawás y Yolaina: el
Yolaina sintético difiere del real ~9/255 dentro del relieve. `--boll` usa la placa con el
logo de Heinrich Böll. ⚠️ Las placas (`scripts/ap/fondo/placa-*.png`) son recomposiciones con
papel sintético al centro: cuando haya una placa limpia exportada del PSD, reemplazarlas.

**Título:** el «de la Reserva Natural / Biológica…» sale de `categoria` en data (o `--prefijo`), y
la letra se achica sola si el nombre no entra antes del logo. `--omitir "LOTE"` deja afuera un lote
de la leyenda de QGIS que no está en el documento (Quiabuc: `--omitir "ACHUAPA (INECOSA)"`).

**Logos y header (dic 2026):** todos los mapas llevan Heinrich Böll Centroamérica y Fundación del
Río arriba a la derecha. No están en ningún PSD: `componer-fondo.py` los pone sobre la placa sin
logos (`scripts/ap/fondo/placa-sin-logos.png`) según `scripts/ap/fondo/logos.json` (archivo, x, y,
ancho en el lienzo 927 × 980). Para cambiar o sumar un logo: editar esa lista y volver a correr
`componer-fondo.py` en todos los mapas. El título va a 25 px con barra de 620 px como máximo, para
dejar libre la franja de logos (x ≥ 640). Bosawás se ajustó a mano igual; Yolaina queda como la
aprobó la diseñadora.

**Mapas generados así (dic 2026):** 01–04, 06–08, 10–17. A mano: 05 Bosawás y 18 Yolaina. Falta 09
Saslaya (rehacer su layout en QGIS).

**Probado en los 17 SVG de `svgnov22`:** todos generan. Avisos: 07 Saslaya tiene un segundo
mapa de zoom encimado (la concesión casi no se ve: rehacer ese layout en QGIS); 20 Yolaina trae
una capa de relleno #b7484b que se ignora. Si el diseño del fondo se quiere a mano, se puede
partir del `relieve-*.png` en Photoshop en vez de usar `componer-fondo.py`.

---

## Pendientes

**De FDR**
- Nombre y empresa de cada concesión (solo Bosawás tiene nombre de lote, tomado del SVG).
- Qué territorios de la Parte I corresponden a cada área (por ahora solo los que nombra el texto: Rama y Kriol, Creole de Bluefields).
- Texto de presentación de la Parte II (el actual es borrador, marcado en la página).
- Yolaina: nombre del lote y empresa; el texto dice 26.27 % pero 4,533.8 / 17,347.1 da 26.14 %; «producción turismo rural» (falta una palabra); confirmar el número (los archivos venían como «20»).
- Correcciones al documento fuente: "suroeste" → sureste (Humedales de Bluefields); concordancias ("1 empresas mineras chinas"); "Bosawas" sin tilde.

**De diseño**
- Imagen de portada propia de la Parte II (hoy usa la de la Parte I).
- Bandera / leyenda de Reino Unido en los SVG de Humedales de Bluefields (03) y Quiabuc (17).
- Mapas de las 17 áreas restantes (Bosawás y Yolaina ya tienen).

**De publicación**
- Los archivos de la Parte II no están en git todavía.
- Si el enlace público (y el QR) apuntan a `atlas/`, la portada de entrada no se ve hasta apuntar a la raíz.

---

## Intro del mapa (minimapa → territorio)

La primera ficha que se abre en la sesión muestra el minimapa en grande; después se encoge a su
esquina mientras la silueta del área crece hasta ser el territorio. Código y tiempos en
`js/ap/intro-minimapa.js`; estilos al final de `css/ap.css`.

- El mapa se pinta debajo de una tapa y solo se animan la tapa y las copias livianas. **No animar
  las capas del SVG**: medido, atrasa ~1,7 s la carga principal en móvil lento y la opacidad sobre
  `#mapa-svg-inline` rompe la mezcla del halo.
- Se salta con clic, toque, rueda o tecla. No corre con movimiento reducido. En la ficha donde
  corrió, «Recorrer por país» no arranca solo: queda en su botón.
- **Al agregar un mapa o mover el círculo del minimapa**, regenerar las copias livianas:

```bash
python3 scripts/ap/generar-minimapas.py
```

- Para volver a verla: cerrar la pestaña y abrir otra, o borrar `ap-intro-vista` de sessionStorage.
