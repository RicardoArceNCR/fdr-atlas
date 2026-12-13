#!/usr/bin/env python3
"""Compone el fondo 927 × 980 de un mapa de la Parte II a partir del relieve que deja
qgis-a-web.py (mapas-raster/<id>/relieve-<archivo>.png).

  fondo = placa (papel + ilustraciones + logos, sin relieve)
          × tinte verde (curva por luminosidad del sombreado, modo multiplicar)

La placa y la curva salieron de comparar los fondos de Bosawás y Yolaina (iguales fuera del
relieve) con el sombreado de Yolaina: el fondo sintético de Yolaina difiere del real en
~9 niveles de 255 dentro del relieve (el grano del papel ya mete 7–10).

⚠️  Las placas son recomposiciones: en el centro hay papel sintético donde ambos relieves
tapaban el original. Cuando haya una placa limpia exportada del PSD, reemplazar
scripts/ap/fondo/placa-*.png por esa.

Los logos (Heinrich Böll Centroamérica y Fundación del Río) se ponen encima desde img/logos/ y
img/Logo-fdr.webp según scripts/ap/fondo/logos.json: para cambiar o agregar un logo se edita esa
lista y se vuelve a correr este script en todos los mapas (no hace falta PSD).

Uso:
  python3 scripts/ap/componer-fondo.py --id ap-07-cola-blanca --archivo ap-07-Cola-Blanca
Escribe mapas-raster/<id>/desktop-<archivo>.png y .webp. Solo usa Pillow.
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

RAIZ = Path(__file__).resolve().parents[2]
FONDO = Path(__file__).resolve().parent / 'fondo'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--id', required=True)
    ap.add_argument('--archivo', required=True)
    ap.add_argument('--placa', help='placa alternativa (por defecto, la placa sin logos + scripts/ap/fondo/logos.json)')
    ap.add_argument('--salida', help='carpeta raíz (por defecto, el repo; para pruebas)')
    a = ap.parse_args()

    carpeta = (Path(a.salida) if a.salida else RAIZ) / f'mapas-raster/{a.id}'
    rel = Image.open(carpeta / f'relieve-{a.archivo}.png').convert('RGBA')
    placa = Image.open(a.placa or FONDO / 'placa-sin-logos.png').convert('RGB')
    cur = json.loads((FONDO / 'tinte-verde.json').read_text())
    lo, hi, n = cur['gris_min'], cur['gris_max'], cur['pasos']

    # luminosidad del sombreado → factor por canal (0–255)
    gris = rel.convert('L')
    # Ecualizar al relieve de Yolaina (aprobado): cada sombreado de QGIS sale con otra luz y,
    # sin esto, las laderas iluminadas quedan en papel blanco y el borde se ve despegado.
    ref = cur.get('cuantiles_referencia')
    if ref:
        alfa0 = rel.getchannel('A')
        hist = [h for h in gris.histogram(mask=alfa0.point(lambda v: 255 if v > 128 else 0))]
        total = sum(hist) or 1
        acum, lut = 0, []
        for v in range(256):
            acum += hist[v]
            p = 100 * (acum - hist[v] / 2) / total
            i = min(int(p), 99)
            lut.append(round(ref[i] + (ref[i + 1] - ref[i]) * (p - i)))
        gris = gris.point(lut)
    def tabla(c):
        out = []
        for v in range(256):
            i = min(max(int((v - lo) / (hi - lo) * n), 0), n - 1)
            out.append(max(0, min(255, round(cur['canales'][c][i] * 255))))
        return out
    tinte = Image.merge('RGB', [gris.point(tabla(c)) for c in range(3)])

    relieve = ImageChops.multiply(placa, tinte)
    alfa = rel.getchannel('A').filter(ImageFilter.GaussianBlur(0.7))
    fondo = Image.composite(relieve, placa, alfa)

    # logos encima de todo (lista en fondo/logos.json; se cambian sin tocar ningún PSD)
    if not a.placa:
        fondo = fondo.convert('RGBA')
        for lg in json.loads((FONDO / 'logos.json').read_text())['logos']:
            img = Image.open(RAIZ / lg['archivo']).convert('RGBA')
            alto = round(img.height * lg['ancho'] / img.width)
            img = img.resize((lg['ancho'], alto), Image.LANCZOS)
            fondo.alpha_composite(img, (lg['x'], lg['y']))
        fondo = fondo.convert('RGB')

    png = carpeta / f'desktop-{a.archivo}.png'
    fondo.save(png)
    fondo.save(png.with_suffix('.webp'), 'WEBP', quality=82, method=6)
    print('escrito', png, 'y .webp')


if __name__ == '__main__':
    main()
