#!/usr/bin/env python3
"""QGIS → mapa web de la Parte II, sin pasar por Illustrator.

Toma la exportación SVG del Print Layout de QGIS (la de siempre: hoja A4 con ficha,
cuadrícula, leyenda, relieve incrustado) y escribe:

  mapas-svg/<id>/desktop-<archivo>.svg          SVG web (927 × 980) con la estructura que
                                                usa render-ap.js, armado sobre la plantilla
                                                de Bosawás (título, leyenda, minimapa).
  mapas-raster/<id>/relieve-<archivo>.png       relieve de QGIS ya encuadrado en 927 × 980 y
                                                recortado a la reserva, para componer el fondo.

Lo que se descarta solo: ficha, título de QGIS, cuadrícula y coordenadas, leyenda, escala,
flecha norte, máscara blanca y su borde gris, y el rayado de QGIS (sale sin recortar).
Reglas de identificación: ver scripts/ap/qgis_extract.py.

Uso:
  python3 scripts/ap/qgis-a-web.py ~/Documents/FDR/2026/svgnov22/04-COLABLANCA.svg \\
      --id ap-07-cola-blanca --archivo ap-07-Cola-Blanca --titulo "Cerro Cola Blanca"

Opciones:
  --pais NOMBRE=pais     país de una concesión (china, canada, colombia, nicaragua,
                         reino-unido). Por defecto se deduce de la bandera de la leyenda.
  --titulo-grande        título de 32 px y barra larga, como el Bosawás original.
  Por defecto: 25 px y barra de 620 px como máximo, para dejar libre la franja de los dos logos.
  El título se achica solo si no entra; el «de la Reserva Natural» sale de la categoría.
Solo usa Python 3 y Pillow.
"""
import argparse
import math
import os
import re
import sys
import unicodedata
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import qgis_extract as q  # noqa: E402

RAIZ = Path(__file__).resolve().parents[2]
PLANTILLA = RAIZ / 'mapas-svg/ap-05-bosawas/desktop-ap-05-Bosawas.svg'
DATOS = RAIZ / 'js/ap/data-areas-protegidas.js'

W, H = 927, 980
CAJA = (560, 700)          # tamaño máximo de la reserva en el lienzo
CENTRO = (400, 525)        # centro de la reserva (deja libre título y columna de leyenda)
LEYENDA = (709, 903, 369, 649)   # caja de la leyenda de países en la plantilla
PASO_RAYADO = 4.4

# Bandera de la leyenda de QGIS (sha1 del PNG, 12 primeros) → país
BANDERAS = {
    'edeb8be41167': 'china',
    'a2840ce798ef': 'china',      # otra codificación del mismo PNG
    '1430dfe1fba8': 'canada',
    '4e74b4ac1a39': 'nicaragua',
    'f334cbdc2afa': 'colombia',
}

# Minimapa de Nicaragua de la plantilla: Bosawás (−85.25, 14.2) cae en (133, 156.5);
# escala sacada de la caja de la silueta de Nicaragua (≈26.2 px/° lon, ≈29.3 px/° lat).
MINI_ANCLA = (-85.25, 14.2, 133.0, 156.5)
MINI_ESC = (26.2, 29.3)


def slug(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def utm_a_geo(e, n, zona=16):
    """UTM norte → (lon, lat). Clarke 1866 (NAD27); de sobra para ubicar el minimapa."""
    a, f = 6378206.4, 1 / 294.9786982
    e2 = f * (2 - f)
    k0 = 0.9996
    x, y = e - 500000.0, n
    m = y / k0
    mu = m / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256))
    e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    p = (mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu)
         + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu)
         + (151 * e1 ** 3 / 96) * math.sin(6 * mu))
    ep2 = e2 / (1 - e2)
    c1 = ep2 * math.cos(p) ** 2
    t1 = math.tan(p) ** 2
    n1 = a / math.sqrt(1 - e2 * math.sin(p) ** 2)
    r1 = a * (1 - e2) / (1 - e2 * math.sin(p) ** 2) ** 1.5
    d = x / (n1 * k0)
    lat = p - (n1 * math.tan(p) / r1) * (d ** 2 / 2 - (5 + 3 * t1 + 10 * c1 - 4 * c1 ** 2 - 9 * ep2) * d ** 4 / 24)
    lon = (d - (1 + 2 * t1 + c1) * d ** 3 / 6) / math.cos(p)
    return math.degrees(lon) + (zona * 6 - 183), math.degrees(lat)


def area(sp):
    return abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(sp, sp[1:] + sp[:1]))) / 2


def d_de(subs):
    return ''.join('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in sp) + ('Z' if sp[0] == sp[-1] else '')
                   for sp in subs)


def hectareas(id_area):
    s = DATOS.read_text(encoding='utf-8')
    m = re.search(r"id: '" + re.escape(id_area) + r"'.*?hectareas_area: '([\d,.]+)'", s, re.S)
    return float(m.group(1).replace(',', '')) if m else None


PREFIJOS = {
    'Reserva Natural': 'de la Reserva Natural',
    'Reserva Biológica': 'de la Reserva Biológica',
    'Refugio de Vida Silvestre': 'del Refugio de Vida Silvestre',
    'Reserva de Recursos Genéticos': 'de la Reserva de Recursos Genéticos',
    'Humedal': 'del',            # el nombre ya dice «Sistema de Humedales de…»
}


def prefijo_de(id_area):
    s = DATOS.read_text(encoding='utf-8')
    m = re.search(r"id: '" + re.escape(id_area) + r"'.*?categoria: '([^']+)'", s, re.S)
    return PREFIJOS.get(m.group(1), 'de la ' + m.group(1)) if m else 'de la Reserva Natural'


def medir(texto, tam=32):
    """Ancho del texto en Poppins Bold; si la fuente no está, una estimación."""
    try:
        from PIL import ImageFont
        for f in (Path.home() / 'Library/Fonts/Poppins-Bold.ttf', Path('/Library/Fonts/Poppins-Bold.ttf')):
            if f.exists():
                return ImageFont.truetype(str(f), tam).getlength(texto)
    except Exception:
        pass
    return 0.62 * tam * len(texto)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('qgis')
    ap.add_argument('--id', required=True)
    ap.add_argument('--archivo', required=True)
    ap.add_argument('--titulo', required=True)
    ap.add_argument('--pais', action='append', default=[])
    ap.add_argument('--titulo-grande', action='store_true', help='título de 32 px como Bosawás (sin franja de logos)')
    ap.add_argument('--omitir', action='append', default=[], help='lote de la leyenda que no va (p. ej. no está en el documento)')
    ap.add_argument('--prefijo', help='p. ej. «de la Reserva Natural» (por defecto, según la categoría en data)')
    ap.add_argument('--ha', type=float, help='hectáreas del área (por defecto, las de data)')
    ap.add_argument('--salida', help='carpeta raíz de salida (por defecto, el repo; para pruebas)')
    a = ap.parse_args()

    root, items = q.load(a.qgis)
    res = q.classify(items)
    ent, _ = q.legend(res, items)

    # ── geometría en coordenadas de página ──
    borde = [sp for it in res['borde'] for sp in q.page_subpaths(it)]
    xs = [p[0] for sp in borde for p in sp]
    ys = [p[1] for sp in borde for p in sp]
    bx0, bx1, by0, by1 = min(xs), max(xs), min(ys), max(ys)
    s = min(CAJA[0] / (bx1 - bx0), CAJA[1] / (by1 - by0))
    cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2

    def T(sp):
        return [((x - cx) * s + CENTRO[0], (y - cy) * s + CENTRO[1]) for x, y in sp]

    borde_c = [T(sp) for sp in borde]
    rios_c = [T(sp) for it in res['rios'] for sp in q.page_subpaths(it)]
    pob_c = []
    for it in res['poblados']:
        for sp in q.page_subpaths(it):
            px, py = zip(*T(sp))
            if max(px) - min(px) > 20 or max(py) - min(py) > 20:
                continue   # no es un marcador (p. ej. un relleno de capa que quedó en QGIS)
            pob_c.append(((min(px) + max(px)) / 2, (min(py) + max(py)) / 2))

    paises_cli = dict(p.split('=', 1) for p in a.pais)
    concesiones = []
    for color, paths in res['conc'].items():
        outline, _ = q.split_conc(paths)
        e = next((x for x in ent if x['color'] == color), {})
        nombre = e.get('nombre') or f'Concesión {len(concesiones) + 1}'
        if nombre in a.omitir:
            print(f'omitida la concesión «{nombre}»')
            continue
        pais = paises_cli.get(nombre)
        if not pais:
            pais = next((BANDERAS[b['png_sha1']] for b in e.get('bandera', []) if b['png_sha1'] in BANDERAS), None)
        if not pais:
            pais = 'china'
            print(f'⚠️  país de «{nombre}» no reconocido por la bandera: se usa china (corregir con --pais)')
        subs = [T(sp) for it in outline for sp in q.page_subpaths(it)]
        concesiones.append({'nombre': nombre, 'svg_id': slug(nombre), 'pais': pais, 'subs': subs})

    # ── minimapa: centro de la reserva en UTM (cuadrícula de QGIS) → lon/lat ──
    ubic = None
    ha = a.ha or hectareas(a.id)
    lineas = [q.page_subpaths(g)[0] for g in res['grid']]
    textos = [t for t in q.text_items(items) if (t['fill'] or '').lower() == '#9e9e9e' and t['text'].isdigit()]
    vert = next((l for l in lineas if abs(l[0][0] - l[-1][0]) < 1), None)
    hori = next((l for l in lineas if abs(l[0][1] - l[-1][1]) < 1), None)
    val_e = next((int(t['text']) for t in textos if len(t['text']) == 6), None)
    val_n = next((int(t['text']) for t in textos if len(t['text']) == 7), None)
    if ha and vert and hori and val_e and val_n:
        mpu = math.sqrt(ha * 1e4 / sum(area(sp) for sp in borde))   # metros por unidad de página
        e_c = val_e + (cx - vert[0][0]) * mpu
        n_c = val_n - (cy - hori[0][1]) * mpu
        lon, lat = utm_a_geo(e_c, n_c)
        mx = MINI_ANCLA[2] + (lon - MINI_ANCLA[0]) * MINI_ESC[0]
        my = MINI_ANCLA[3] - (lat - MINI_ANCLA[1]) * MINI_ESC[1]
        ubic = (mx, my, lon, lat)
    else:
        print('⚠️  sin cuadrícula UTM o sin hectáreas en data: el círculo del minimapa queda donde está')

    # ── SVG web ──
    t = PLANTILLA.read_text(encoding='utf-8')

    # las concesiones se recortan al límite de la reserva (en QGIS a veces se salen)
    clip_defs, grupos = [f'<clipPath id="clip-reserva"><path class="st0" d="{d_de(borde_c)}"/></clipPath>'], {}
    for c in concesiones:
        d = d_de(c['subs'])
        x0 = min(x for sp in c['subs'] for x, _ in sp); x1 = max(x for sp in c['subs'] for x, _ in sp)
        y0 = min(y for sp in c['subs'] for _, y in sp); y1 = max(y for sp in c['subs'] for _, y in sp)
        largo = (x1 - x0) + (y1 - y0) + 20
        k, sub, baj = x0 - (y1 - y0) - 10, [], []
        while k < x1 + 10:
            sub.append(f'<path class="st9" d="M{k:.1f},{y1 + 5:.1f}l{largo:.1f}-{largo:.1f}" vector-effect="none"/>')
            baj.append(f'<path class="st9" d="M{k:.1f},{y0 - 5:.1f}l{largo:.1f},{largo:.1f}" vector-effect="none"/>')
            k += PASO_RAYADO
        sid = c['svg_id']
        clip_defs.append(f'<clipPath id="clip-{sid}"><path class="st0" d="{d}"/></clipPath>')
        sep = '\n              '
        grupos.setdefault(c['pais'], []).append(f'''      <g id="{sid}" clip-path="url(#clip-reserva)">
        <g id="area-main">
          <g clip-path="url(#clip-{sid})">
            <g>
              {sep.join(sub)}
            </g>
          </g>
        </g>
        <g id="area-main-hover">
          <g clip-path="url(#clip-{sid})">
            <g>
              {sep.join(baj)}
            </g>
          </g>
        </g>
        <path id="border-{sid}" class="st8" d="{d}" vector-effect="none"/>
        <path id="area-hover-target" class="st26" d="{d}" vector-effect="none"/>
      </g>''')
    conc_xml = '<g id="concesiones">\n' + '\n'.join(
        f'    <g id="{p}">\n' + '\n'.join(g) + '\n    </g>' for p, g in grupos.items()) + '\n  </g>'

    t = t.replace('  </defs>', '    ' + '\n    '.join(clip_defs) + '\n  </defs>', 1)
    t = re.sub(r'<g class="ap-desplazado" data-capa="territorio-borde"[^>]*>.*?</g>',
               f'<path id="territorio-borde" class="st7" d="{d_de(borde_c)}"/>', t, count=1, flags=re.S)
    t = re.sub(r'<g class="ap-desplazado" data-capa="concesiones"[^>]*><g id="concesiones">.*?</g></g>\n',
               conc_xml + '\n', t, count=1, flags=re.S)
    rios_xml = '\n      '.join(f'<path class="st10" d="{d_de([sp])}" vector-effect="none"/>' for sp in rios_c)
    t = re.sub(r'<g class="ap-desplazado" data-capa="rios"[^>]*><g id="rios">.*?</g></g>\n',
               f'<g id="rios">\n    <g>\n      {rios_xml}\n    </g>\n  </g>\n', t, count=1, flags=re.S)
    if pob_c:
        marc = '\n        '.join(
            f'<path class="st28" d="M{x + 2.2:.1f},{y:.1f}c0,1.2-1,2.2-2.2,2.2s-2.2-1-2.2-2.2,1-2.2,2.2-2.2,2.2,1,2.2,2.2" vector-effect="non-scaling-stroke"/>'
            for x, y in pob_c)
        pob_xml = f'<g id="poblados">\n    <g id="poblado-marcadores">\n      <g>\n        {marc}\n      </g>\n    </g>\n  </g>\n'
    else:
        pob_xml = '<g id="poblados">\n    <g id="poblado-marcadores"/>\n  </g>\n'
        t = re.sub(r'\s*<g class="st12">\s*<g class="st14">\s*<g class="st14">\s*<text class="st18"[^>]*>.*?comunidad</tspan></text>\s*</g>\s*</g>\s*</g>',
                   '', t, count=1, flags=re.S)
        t = re.sub(r'\s*<g id="poblados1">.*?</g>', '', t, count=1, flags=re.S)
    t = re.sub(r'<g class="ap-desplazado" data-capa="poblados"[^>]*><g id="poblados">.*?</g></g>\n',
               pob_xml, t, count=1, flags=re.S)

    # título: «Mapa de concesión minera dentro / {de la Reserva Natural} {Nombre}», con el
    # artículo y la categoría del área (de data) y el tamaño ajustado para que no pise el logo.
    prefijo = a.prefijo or prefijo_de(a.id)
    linea2 = f'{prefijo} '
    ancho_max = 690 if a.titulo_grande else 520    # barra corta: deja libre la franja de logos (x ≥ 640)
    tope = 779.9 if a.titulo_grande else 620
    w1, w_pre, w2 = medir('Mapa de concesión minera dentro'), medir(linea2), medir(linea2 + a.titulo)
    tam = min(32.0 if a.titulo_grande else 25.0, 32.0 * ancho_max / max(w1, w2))
    k = tam / 32.0
    viejo = ('<text class="st19" transform="translate(42.2 42)"><tspan class="st36"><tspan x="0" y="0">Mapa de concesión minera dentro</tspan></tspan>'
             '<tspan class="st36" x="0" y="38.4">de la Reserva Natural </tspan><tspan class="st37" x="358.6" y="38.4">Bosawás</tspan></text>')
    assert viejo in t
    t = t.replace(viejo,
                  f'<text class="st19" transform="translate(42.2 {42 * k:.1f})"><tspan class="st36"><tspan x="0" y="0">Mapa de concesión minera dentro</tspan></tspan>'
                  f'<tspan class="st36" x="0" y="{38.4 * k:.1f}">{linea2}</tspan><tspan class="st37" x="{(w_pre * 358.6 / 361 + 3) * k:.1f}" y="{38.4 * k:.1f}">{a.titulo}</tspan></text>', 1)
    t = t.replace('.st19 {\n        font-size: 32px;', f'.st19 {{\n        font-size: {tam:.1f}px;', 1)
    # barra: largo según el texto, alto según el tamaño de letra (la forma es la de Bosawás)
    largo = min(tope, 42.2 + max(w1, w2) * k + 75)
    alto = 99.1 * max(k, 0.85)
    e = alto / 99.1
    t = t.replace('<path class="st39" d="M0,0h779.9l-35.6,70.2c-9,17.7-27.3,28.9-47.4,28.9H0V0Z"/>',
                  f'<path class="st39" d="M0,0h{largo:.1f}l{-35.6 * e:.1f},{70.2 * e:.1f}c{-9 * e:.1f},{17.7 * e:.1f}-{27.3 * e:.1f},{28.9 * e:.1f}-{47.4 * e:.1f},{28.9 * e:.1f}H0V0Z"/>', 1)

    # minimapa: círculo, silueta y flecha
    if ubic:
        mx, my = ubic[0], ubic[1]
        t = re.sub(r'<circle class="st17" cx="[^"]*" cy="[^"]*"', f'<circle class="st17" cx="{mx:.1f}" cy="{my:.1f}"', t, count=1)
        bxs = [p[0] for sp in borde_c for p in sp]; bys = [p[1] for sp in borde_c for p in sp]
        k = 12.0 / max(max(bxs) - min(bxs), max(bys) - min(bys))
        ox, oy = (min(bxs) + max(bxs)) / 2, (min(bys) + max(bys)) / 2
        sil = [[((x - ox) * k + mx, (y - oy) * k + my) for x, y in sp] for sp in borde_c]
        t = re.sub(r'<path id="territorio-borde1" data-name="territorio-borde" class="st21" d="[^"]*"',
                   f'<path id="ubicacion-borde" class="st21" d="{d_de(sil)}"', t, count=1)
        pts = [p for sp in borde_c for p in sp]
        ox_, oy_ = min(pts, key=lambda p: math.hypot(p[0] - mx, p[1] - my))
        ax_, ay_ = mx + 22, my + 6
        ex, ey = ox_ - 8, oy_ - 6
        c1x, c1y = ax_ + (ex - ax_) * 0.55, ay_ - 10
        ang = math.atan2(ey - c1y, ex - c1x)
        h1 = (ex - 14 * math.cos(ang - 0.45), ey - 14 * math.sin(ang - 0.45))
        h2 = (ex - 14 * math.cos(ang + 0.45), ey - 14 * math.sin(ang + 0.45))
        t = t.replace('    </style>', '      .st46 {\n        fill: none;\n        stroke: #202020;\n        stroke-width: 3.2px;\n      }\n    </style>', 1)
        t = re.sub(r'<path class="st42" d="[^"]*"/>',
                   f'<path class="st46" d="M{ax_:.1f},{ay_:.1f}Q{c1x:.1f},{c1y:.1f} {ex:.1f},{ey:.1f}"/>\n      '
                   f'<path class="st42" d="M{ex:.1f},{ey:.1f}L{h1[0]:.1f},{h1[1]:.1f}L{h2[0]:.1f},{h2[1]:.1f}Z"/>', t, count=1)

    else:
        t = t.replace('id="territorio-borde1" data-name="territorio-borde"', 'id="ubicacion-borde"', 1)

    # leyenda de países: bajarla si la reserva pisa su caja
    lx0, lx1, ly0, ly1 = LEYENDA
    pis = [y for sp in borde_c for x, y in sp if lx0 - 10 <= x <= lx1 and ly0 - 40 <= y <= ly1]
    baja = 0
    if pis:
        baja = min(math.ceil((max(pis) - (ly0 - 40)) / 10) * 10 + 10, 250)
        t = t.replace('<g id="paises">', f'<g id="paises" transform="translate(0 {baja})">', 1)
        t = t.replace('translate(796.7 331.3)', f'translate(796.7 {331.3 + baja:.1f})', 1)
        t = t.replace('translate(807.1 350.2)', f'translate(807.1 {350.2 + baja:.1f})', 1)

    for viejo in ('ap-desplazado', 'la-diabla', 'territorio-borde1'):
        assert viejo not in t, f'quedó «{viejo}» de la plantilla'
    base = Path(a.salida) if a.salida else RAIZ
    out_svg = base / f'mapas-svg/{a.id}/desktop-{a.archivo}.svg'
    out_svg.parent.mkdir(parents=True, exist_ok=True)
    out_svg.write_text(t, encoding='utf-8')

    # ── relieve encuadrado y recortado a la reserva ──
    tmp = base / f'mapas-raster/{a.id}/.relieve-qgis.png'
    tmp.parent.mkdir(parents=True, exist_ok=True)
    rel = q.stitch(res, str(tmp))
    im = Image.open(tmp)
    sw, sh = round(rel['page_w'] * s), round(rel['page_h'] * s)
    im = im.resize((sw, sh), Image.LANCZOS)
    lienzo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    lienzo.paste(im, (round((rel['page_x'] - cx) * s + CENTRO[0]), round((rel['page_y'] - cy) * s + CENTRO[1])))
    mascara = Image.new('L', (W, H), 0)
    dib = ImageDraw.Draw(mascara)
    for sp in borde_c:
        dib.polygon(sp, fill=255)
    lienzo.putalpha(Image.composite(lienzo.getchannel('A'), Image.new('L', (W, H), 0), mascara))
    out_rel = base / f'mapas-raster/{a.id}/relieve-{a.archivo}.png'
    lienzo.save(out_rel)
    os.remove(tmp)

    print('escrito', out_svg)
    print('escrito', out_rel)
    print(f'escala {s:.4f} · {len(rios_c)} ríos · {len(pob_c)} poblados · leyenda bajada {baja} px')
    for c in concesiones:
        print(f"concesión «{c['nombre']}» → svg_id {c['svg_id']} · {c['pais']}")
    if ubic:
        print(f'minimapa: lon {ubic[2]:.3f} lat {ubic[3]:.3f} → ({ubic[0]:.0f}, {ubic[1]:.0f})')


if __name__ == '__main__':
    main()
