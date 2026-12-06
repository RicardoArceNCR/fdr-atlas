#!/usr/bin/env python3
"""Arma mapas-svg/ap-19-yolaina/desktop-ap-19-Yolaina.svg usando el SVG de Bosawás
como plantilla (estilos, leyenda de países, título, minimapa) y las capas sueltas
que exportó Illustrator en mapas-svg/ap-20/:

  20_YOLAINA-04.svg  límite de la reserva
  20_YOLAINA-02.svg  lote de concesión
  20_YOLAINA-03.svg  ríos

Las capas vienen cada una en su propio artboard. Los desplazamientos entre ellas
y la escala sobre el fondo (927 × 980) se calcularon calzando:
  - el borde del lote sobre el límite de la reserva (error medio < 0.1 px),
  - los ríos dentro del límite,
  - el límite sobre el relieve del .ai (página 1) y ese relieve sobre el fondo
    mapas-raster/20/mpas-reservas.png (correlación de imagen).

Requiere: pip install svgelements
Uso: python3 scripts/ap/armar-yolaina.py
"""
import re
import sys
from pathlib import Path as P

from svgelements import SVG, Path, Matrix

RAIZ = P(__file__).resolve().parents[2]
CAPAS = RAIZ / 'mapas-svg/ap-20'
PLANTILLA = RAIZ / 'mapas-svg/ap-05-bosawas/desktop-ap-05-Bosawas.svg'
SALIDA = RAIZ / 'mapas-svg/ap-19-yolaina/desktop-ap-19-Yolaina.svg'

# Calce (ver docstring). Coordenadas del artboard del límite (04) → lienzo 927 × 980.
ESCALA, TX, TY = [float(v) for v in sys.argv[1:4]] if len(sys.argv) >= 4 else (1.40786, 132.43, 204.81)
OFF_LOTE = (283.8, 61.0)   # artboard 02 dentro del 04
OFF_RIOS = (12.0, 9.0)     # artboard 03 dentro del 04

SVG_ID = 'lote-yolaina'
NOMBRE_TITULO = 'Serranías de Yolaina'

# Minimapa de Nicaragua: posición aproximada de Yolaina (sureste).
MINI_CX, MINI_CY = 160.0, 232.0


def m_lienzo(off=(0.0, 0.0)):
    return Matrix(f'translate({off[0]},{off[1]})') * Matrix(f'scale({ESCALA})') * Matrix(f'translate({TX},{TY})')


def paths_de(fn):
    return [e for e in SVG.parse(str(fn)).elements() if isinstance(e, Path) and len(e) > 0]


def d_transformado(e, m):
    p = Path(e.d()) * m
    p.reify()
    return p.d()


def redondear(d):
    return re.sub(r'-?\d+\.\d+', lambda x: f'{float(x.group()):.1f}'.rstrip('0').rstrip('.'), d)


def main():
    s = PLANTILLA.read_text(encoding='utf-8')

    borde = redondear(d_transformado(paths_de(CAPAS / '20_YOLAINA-04.svg')[0], m_lienzo()))
    lote_e = paths_de(CAPAS / '20_YOLAINA-02.svg')[0]
    lote = redondear(d_transformado(lote_e, m_lienzo(OFF_LOTE)))
    rios = [redondear(d_transformado(e, m_lienzo(OFF_RIOS))) for e in paths_de(CAPAS / '20_YOLAINA-03.svg')]

    # Caja del lote en el lienzo, para el rayado.
    lp = Path(lote)
    x0, y0, x1, y1 = lp.bbox()
    paso = 4.4  # mismo espaciado que el rayado de Bosawás
    largo = (x1 - x0) + (y1 - y0) + 20

    def rayado(direccion):
        lineas = []
        k = x0 - (y1 - y0) - 10
        while k < x1 + 10:
            if direccion == '/':
                lineas.append(f'<path class="st9" d="M{k:.1f},{y1 + 5:.1f}l{largo:.1f}-{largo:.1f}" vector-effect="none"/>')
            else:
                lineas.append(f'<path class="st9" d="M{k:.1f},{y0 - 5:.1f}l{largo:.1f},{largo:.1f}" vector-effect="none"/>')
            k += paso
        return '\n              '.join(lineas)

    # 1) clipPaths del rayado = forma del lote
    s = re.sub(r'(<clipPath id="clippath">\s*<path class="st0" d=")[^"]*', r'\g<1>' + lote, s, count=1)
    s = re.sub(r'(<clipPath id="clippath-1">\s*<path class="st0" d=")[^"]*', r'\g<1>' + lote, s, count=1)

    # 2) límite de la reserva (sin el desplazamiento propio de Bosawás)
    s = re.sub(r'<g class="ap-desplazado" data-capa="territorio-borde"[^>]*>.*?</g>',
               f'<path id="territorio-borde" class="st7" d="{borde}"/>', s, count=1, flags=re.S)

    # 3) concesiones
    concesiones = f'''<g id="concesiones">
    <g id="china">
      <g id="{SVG_ID}">
        <g id="area-main">
          <g class="st45">
            <g>
              {rayado('/')}
            </g>
          </g>
        </g>
        <g id="area-main-hover">
          <g class="st29">
            <g>
              {rayado('\\')}
            </g>
          </g>
        </g>
        <path id="border-{SVG_ID}" class="st8" d="{lote}" vector-effect="none"/>
        <path id="area-hover-target" class="st26" d="{lote}" vector-effect="none"/>
      </g>
    </g>
  </g>'''
    s = re.sub(r'<g class="ap-desplazado" data-capa="concesiones"[^>]*><g id="concesiones">.*?</g></g>\n',
               concesiones + '\n', s, count=1, flags=re.S)

    # 4) ríos
    rios_xml = '\n      '.join(f'<path class="st10" d="{d}" vector-effect="none"/>' for d in rios)
    s = re.sub(r'<g class="ap-desplazado" data-capa="rios"[^>]*><g id="rios">.*?</g></g>\n',
               f'<g id="rios">\n    <g>\n      {rios_xml}\n    </g>\n  </g>\n', s, count=1, flags=re.S)

    # 5) poblados: Yolaina no tiene comunidades marcadas → grupo vacío (el JS lo busca)
    s = re.sub(r'<g class="ap-desplazado" data-capa="poblados"[^>]*><g id="poblados">.*?</g></g>\n',
               '<g id="poblados">\n    <g id="poblado-marcadores"/>\n  </g>\n', s, count=1, flags=re.S)
    # ...y sin la leyenda «Símbolo de comunidad»
    s = re.sub(r'\s*<g class="st12">\s*<g class="st14">\s*<g class="st14">\s*<text class="st18"[^>]*>.*?comunidad</tspan></text>\s*</g>\s*</g>\s*</g>',
               '', s, count=1, flags=re.S)
    s = re.sub(r'\s*<g id="poblados1">.*?</g>', '', s, count=1, flags=re.S)

    # 6) título
    s = s.replace('>Bosawás</tspan></text>', f'>{NOMBRE_TITULO}</tspan></text>', 1)

    # 7) minimapa: círculo, silueta y flecha
    s = re.sub(r'<circle class="st17" cx="[^"]*" cy="[^"]*"', f'<circle class="st17" cx="{MINI_CX}" cy="{MINI_CY}"', s, count=1)
    mini = Path(borde)
    bx0, by0, bx1, by1 = mini.bbox()
    k = 12.0 / max(bx1 - bx0, by1 - by0)  # silueta de ~12 px
    mm = Matrix(f'translate({-(bx0 + bx1) / 2},{-(by0 + by1) / 2})') * Matrix(f'scale({k})') * Matrix(f'translate({MINI_CX},{MINI_CY})')
    sil = Path(borde) * mm
    sil.reify()
    # id propio: si en Illustrator se reordenan capas, «territorio-borde» no debe caer en el minimapa
    s = re.sub(r'<path id="territorio-borde1" data-name="territorio-borde" class="st21" d="[^"]*"',
               f'<path id="ubicacion-borde" class="st21" d="{redondear(sil.d())}"', s, count=1)

    # Flecha: del círculo al punto del límite más cercano al minimapa
    import math
    pts = [mini.point(i / 400) for i in range(401)]
    objetivo = min(pts, key=lambda p: math.hypot(p.x - MINI_CX, p.y - MINI_CY))
    ax, ay = MINI_CX + 22, MINI_CY + 6
    ex, ey = objetivo.x - 8, objetivo.y - 6
    cx1, cy1 = ax + (ex - ax) * 0.55, ay - 10
    ang = math.atan2(ey - cy1, ex - cx1)
    h1 = (ex - 14 * math.cos(ang - 0.45), ey - 14 * math.sin(ang - 0.45))
    h2 = (ex - 14 * math.cos(ang + 0.45), ey - 14 * math.sin(ang + 0.45))
    flecha = (f'<path class="st46" d="M{ax:.1f},{ay:.1f}Q{cx1:.1f},{cy1:.1f} {ex:.1f},{ey:.1f}"/>\n      '
              f'<path class="st42" d="M{ex:.1f},{ey:.1f}L{h1[0]:.1f},{h1[1]:.1f}L{h2[0]:.1f},{h2[1]:.1f}Z"/>')
    s = re.sub(r'<path class="st42" d="[^"]*"/>', flecha, s, count=1)

    # 8) El fondo de Yolaina trae el logo de Heinrich Böll arriba a la derecha:
    #    título a 25 px y barra más corta para no taparlo.
    s = s.replace('<path class="st39" d="M0,0h779.9l-35.6,70.2c-9,17.7-27.3,28.9-47.4,28.9H0V0Z"/>',
                  '<path class="st39" d="M0,0h620l-30,59.6c-7.6,15-23.2,24.4-40.2,24.4H0V0Z"/>', 1)
    s = s.replace('<text class="st19" transform="translate(42.2 42)">',
                  '<text class="st19" transform="translate(42.2 40)">', 1)
    # Sin estilos en línea (Illustrator los convierte igual): .st19 solo lo usa el título.
    s = s.replace('.st19 {\n        font-size: 32px;', '.st19 {\n        font-size: 25px;', 1)
    s = s.replace('    </style>', '      .st46 {\n        fill: none;\n        stroke: #202020;\n        stroke-width: 3.2px;\n      }\n    </style>', 1)
    # x explícita como en Bosawás (358.6 a 32 px → 280.2 a 25 px), para que no dependa de la fuente instalada
    s = s.replace(f'<tspan class="st36" x="0" y="38.4">de la Reserva Natural </tspan><tspan class="st37" x="358.6" y="38.4">{NOMBRE_TITULO}</tspan>',
                  f'<tspan class="st36" x="0" y="30">de la Reserva Natural </tspan><tspan class="st37" x="280.2" y="30">{NOMBRE_TITULO}</tspan>', 1)

    # 9) La punta este de la reserva cae donde va la leyenda de países: bajarla 130 px.
    BAJA = 130
    s = s.replace('<g id="paises">', f'<g id="paises" transform="translate(0 {BAJA})">', 1)
    s = s.replace('translate(796.7 331.3)', f'translate(796.7 {331.3 + BAJA:.1f})', 1)
    s = s.replace('translate(807.1 350.2)', f'translate(807.1 {350.2 + BAJA:.1f})', 1)

    assert 'h620l' in s and f'translate(0 {BAJA})' in s and 'y="30">' + NOMBRE_TITULO in s, 'no se aplicó un ajuste de título/leyenda'
    assert 'font-size: 25px' in s and '.st46 {' in s and 'id="ubicacion-borde"' in s and 'style="' not in s, 'quedó un estilo en línea o falta un ajuste'
    assert 'ap-desplazado' not in s, 'quedó un grupo desplazado de Bosawás'
    assert 'la-diabla' not in s, 'quedó una concesión de Bosawás'
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(s, encoding='utf-8')
    print('escrito', SALIDA.relative_to(RAIZ), f'({len(rios)} ríos)', 'flecha →', round(objetivo.x), round(objetivo.y))


if __name__ == '__main__':
    main()
