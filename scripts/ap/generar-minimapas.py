#!/usr/bin/env python3
"""Genera mapas-svg/minimapas/<id>.svg: el minimapa de cada ficha, suelto y liviano.

La intro del mapa (js/ap/intro-minimapa.js) lo muestra en grande mientras baja el
mapa completo. Sale del propio SVG del mapa (#mapa-03 y #areas), así que hay que
volver a correrlo cuando cambie el minimapa o la ubicación de un área:

    python3 scripts/ap/generar-minimapas.py            # escribe todos
    python3 scripts/ap/generar-minimapas.py --revisar  # solo avisa si alguno quedó viejo
"""
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / 'mapas-svg' / 'minimapas'
NS = '{http://www.w3.org/2000/svg}'
VIEWBOX = '24 127 178 154'      # país (igual en todos los mapas) + margen para el anillo
PROPS = ('fill', 'stroke', 'stroke-width', 'stroke-miterlimit', 'opacity')
GEOM = ('d', 'cx', 'cy', 'r', 'points', 'transform')
PASO = 0.12                     # puntos más juntos que esto no se distinguen ni a ×4


def estilos(svg):
    """{clase: {propiedad: valor}} de las reglas .stNN, en orden de aparición."""
    out = {}
    css = ''.join(e.text or '' for e in svg.iter(NS + 'style'))
    for selectores, cuerpo in re.findall(r'([^{}]+)\{([^}]*)\}', css):
        props = dict(re.findall(r'([\w-]+)\s*:\s*([^;]+);', cuerpo))
        for s in selectores.split(','):
            out.setdefault(s.strip().lstrip('.'), {}).update(props)
    return out


def aligerar(d):
    """Quita puntos casi repetidos, solo en trazados de rectas absolutas (M/L/Z)."""
    if not re.fullmatch(r'[MLZ\d\s.,-]+', d):
        return d
    out, ant = [], None
    for cmd, resto in re.findall(r'([MLZ])([^MLZ]*)', d):
        if cmd == 'Z':
            out.append('Z')
            continue
        n = [float(v) for v in re.findall(r'-?[\d.]+', resto)]
        for i in range(0, len(n), 2):
            p = (n[i], n[i + 1])
            if cmd == 'M' and i == 0 or max(abs(p[0] - ant[0]), abs(p[1] - ant[1])) > PASO:
                out.append(f"{cmd if i == 0 else 'L'}{p[0]:g},{p[1]:g}")
                ant = p
    return ''.join(out)


def minimapa(ruta):
    svg = ET.parse(ruta).getroot()
    css = estilos(svg)
    por_id = {e.get('id'): e for e in svg.iter() if e.get('id')}
    formas = []

    def agregar(el, heredado=None):
        tag = el.tag.replace(NS, '')
        clase = el.get('class', '')
        if clase in ('st42', 'st46'):           # flecha hacia el territorio
            return
        if tag == 'g':
            for h in el:
                agregar(h)
            return
        if tag not in ('path', 'circle', 'polygon'):
            raise SystemExit(f'{ruta.name}: <{tag}> inesperado en el minimapa')
        attrs = {k: el.get(k) for k in GEOM if el.get(k)}
        if 'd' in attrs:
            attrs['d'] = aligerar(attrs['d'])
        props = css.get(clase, {})
        attrs.update({k: props[k] for k in PROPS if k in props})
        marca = {'st17': 'anillo', 'st21': 'silueta'}.get(clase)
        if marca:
            attrs['class'] = marca
        formas.append(f'<{tag} ' + ' '.join(f'{k}="{v}"' for k, v in attrs.items()) + '/>')

    agregar(por_id['mapa-03'])
    agregar(por_id['areas'])
    texto = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VIEWBOX}">\n'
             + '\n'.join(formas) + '\n</svg>\n')
    for marca in ('anillo', 'silueta'):
        if texto.count(f'class="{marca}"') != 1:
            raise SystemExit(f'{ruta.name}: se esperaba un solo «{marca}»')
    return texto


def main():
    revisar = '--revisar' in sys.argv
    datos = (RAIZ / 'js/ap/data-areas-protegidas.js').read_text()
    viejos = []
    for id_, archivo in re.findall(r"assets: assetsDe\('([^']+)', '([^']+)'\)", datos):
        texto = minimapa(RAIZ / 'mapas-svg' / id_ / f'desktop-{archivo}.svg')
        destino = SALIDA / f'{id_}.svg'
        if destino.exists() and destino.read_text() == texto:
            continue
        viejos.append(id_)
        if not revisar:
            SALIDA.mkdir(exist_ok=True)
            destino.write_text(texto)
            print(f'{destino.relative_to(RAIZ)}  {len(texto) / 1024:.1f} KB')
    if revisar and viejos:
        sys.exit('Minimapas desactualizados: ' + ', '.join(viejos))
    print('Minimapas al día.')


if __name__ == '__main__':
    main()
