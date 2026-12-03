"""Envuelve capas de primer nivel de un SVG en <g transform="translate(dx dy)">.

Uso: python3 desplazar_svg.py archivo.svg dx dy id1 [id2 ...]
Edita el archivo en su lugar, sin reescribir el resto del marcado de Illustrator.
"""
import re
import sys

ruta, dx, dy, *ids = sys.argv[1:]
src = open(ruta, encoding='utf-8').read()


def fin_elemento(s, ini):
    """Índice justo después del cierre del elemento que empieza en ini."""
    m = re.match(r'<([A-Za-z:]+)', s[ini:])
    tag = m.group(1)
    abre = s.index('>', ini)
    if s[abre - 1] == '/':
        return abre + 1
    prof = 1
    pat = re.compile(r'<(/?)' + re.escape(tag) + r'(?=[\s>/])[^>]*?(/?)>')
    pos = abre + 1
    while prof:
        m = pat.search(s, pos)
        if m.group(1):
            prof -= 1
        elif not m.group(2):
            prof += 1
        pos = m.end()
    return pos


for id_ in ids:
    m = re.search(r'<(g|path)\s+id="' + re.escape(id_) + r'"', src)
    if not m:
        sys.exit(f'No se encontró #{id_}')
    ini = m.start()
    fin = fin_elemento(src, ini)
    envoltura = f'<g class="ap-desplazado" data-capa="{id_}" transform="translate({dx} {dy})">'
    src = src[:ini] + envoltura + src[ini:fin] + '</g>' + src[fin:]

open(ruta, 'w', encoding='utf-8').write(src)
print('ok', ids)
