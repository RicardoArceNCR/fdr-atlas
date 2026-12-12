#!/usr/bin/env python3
"""Prototype: QGIS Print Layout SVG -> relief PNG + vector layers (page coords) + legend data.

Uso: python3 qgis_extract.py ENTRADA.svg SALIDA_DIR [--overlay]

Reglas (sin índices fijos):
  * El "map item" es la traslación (tx,ty) cuyo grupo contiene las <image> de mayor área
    (los tiles del relieve). Todo grupo con esa misma traslación y escala ~1 es contenido del mapa.
    El <rect> con fill-opacity 0 en esa traslación = extensión del mapa (clip).
  * Dentro del mapa, por estilo:
      image                                  -> tiles de relieve
      fill #ffffff + stroke (cualquiera)     -> máscara blanca (anillo exterior + hueco = reserva)
      stroke #1f78b4                         -> ríos
      stroke #000000, width >= 8, fill none  -> límite del área protegida
      stroke #9e9e9e                         -> cuadrícula
      fill no-none con fill-opacity < 1      -> poblados (marcadores)
      cualquier otro color de stroke         -> concesión; dentro del color: paths de 2 puntos
                                                = hachurado (se descarta), el resto = contorno
  * Leyenda: un parche (grupo fuera del mapa) con el mismo color de concesión; el texto más
    cercano a su derecha en la misma fila = nombre. Una <image> pequeña en esa fila = bandera.
"""
import base64, io, json, math, re, sys, os
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw

NS = '{http://www.w3.org/2000/svg}'
XL = '{http://www.w3.org/1999/xlink}href'


def parse_matrix(t):
    if not t:
        return (1, 0, 0, 1, 0, 0)
    m = re.match(r'matrix\(([^)]*)\)', t.strip())
    if not m:
        raise ValueError('transform no soportado: ' + t)
    return tuple(float(v) for v in re.split(r'[ ,]+', m.group(1).strip()))


def mul(m1, m2):  # m1 * m2 (aplica m2 primero)
    a, b, c, d, e, f = m1
    A, B, C, D, E, F = m2
    return (a*A + c*B, b*A + d*B, a*C + c*D, b*C + d*D, a*E + c*F + e, b*E + d*F + f)


def apply(m, x, y):
    a, b, c, d, e, f = m
    return (a*x + c*y + e, b*x + d*y + f)


TOK = re.compile(r'[MLCZmlcz]|-?[\d.]+(?:e-?\d+)?')


def parse_d(d):
    """Devuelve lista de subpaths, cada uno lista de (x,y). QGIS sólo usa M/L/C absolutos."""
    toks = TOK.findall(d)
    subs, cur, cmd, i = [], None, None, 0
    nums = []
    while i < len(toks):
        t = toks[i]
        if t in 'MLCZmlcz':
            cmd = t
            i += 1
            if cmd in 'Zz' and cur:
                cur.append(cur[0])
            continue
        if cmd == 'M':
            cur = [(float(toks[i]), float(toks[i+1]))]
            subs.append(cur)
            cmd = 'L'
            i += 2
        elif cmd == 'L':
            cur.append((float(toks[i]), float(toks[i+1])))
            i += 2
        elif cmd == 'C':  # aplanamos la Bézier (pocas en estos archivos)
            p0 = cur[-1]
            p1 = (float(toks[i]), float(toks[i+1]))
            p2 = (float(toks[i+2]), float(toks[i+3]))
            p3 = (float(toks[i+4]), float(toks[i+5]))
            for k in range(1, 9):
                s = k / 8
                x = (1-s)**3*p0[0] + 3*(1-s)**2*s*p1[0] + 3*(1-s)*s**2*p2[0] + s**3*p3[0]
                y = (1-s)**3*p0[1] + 3*(1-s)**2*s*p1[1] + 3*(1-s)*s**2*p2[1] + s**3*p3[1]
                cur.append((x, y))
            i += 6
        else:
            raise ValueError('comando no soportado: %r' % cmd)
    return subs


def walk(el, m, inherited, out):
    attrs = dict(inherited)
    attrs.update({k: v for k, v in el.attrib.items() if k not in ('transform', 'd', XL)})
    m2 = mul(m, parse_matrix(el.get('transform')))
    tag = el.tag.replace(NS, '')
    if tag in ('path', 'image', 'text', 'rect'):
        out.append({'tag': tag, 'm': m2, 'a': attrs, 'el': el})
    for k in el:
        if k.tag.replace(NS, '') in ('g', 'path', 'image', 'text', 'rect'):
            walk(k, m2, attrs, out)


def width_px(it):
    """stroke-width en unidades de página."""
    w = float(it['a'].get('stroke-width', 1))
    a, b = it['m'][0], it['m'][1]
    return w * math.hypot(a, b)


def load(path):
    root = ET.parse(path).getroot()
    items = []
    walk(root, (1, 0, 0, 1, 0, 0), {}, items)
    return root, items


def same_tr(m1, m2, tol=0.05):
    return abs(m1[4]-m2[4]) < tol and abs(m1[5]-m2[5]) < tol


def classify(items):
    imgs = [it for it in items if it['tag'] == 'image']
    # map item = traslación con mayor área de imagen
    by_tr = {}
    for it in imgs:
        key = (round(it['m'][4], 2), round(it['m'][5], 2))
        area = float(it['el'].get('width')) * float(it['el'].get('height')) * it['m'][0]**2
        by_tr[key] = by_tr.get(key, 0) + area
    mkey = max(by_tr, key=by_tr.get)
    mapm = next(it['m'] for it in imgs if (round(it['m'][4], 2), round(it['m'][5], 2)) == mkey)
    res = {'map_matrix': mapm, 'tiles': [], 'mask': [], 'rios': [], 'borde': [], 'grid': [],
           'poblados': [], 'conc': {}, 'other': [], 'extent': None}
    for it in items:
        if not same_tr(it['m'], mapm):
            res['other'].append(it)
            continue
        a, tag = it['a'], it['tag']
        stroke = (a.get('stroke') or 'none').lower()
        fill = (a.get('fill') or 'none').lower()
        fop = float(a.get('fill-opacity', 1))
        if tag == 'image':
            res['tiles'].append(it)
        elif tag == 'rect':
            if abs(it['m'][0] - mapm[0]) < 1e-3:
                res['extent'] = it
        elif tag == 'path':
            if abs(it['m'][0] - mapm[0]) > 1e-3:   # matriz 11.8 = fondo/marco del map item (mm)
                continue
            if fill == '#ffffff' and stroke != 'none':
                res['mask'].append(it)
            elif stroke == '#1f78b4':
                res['rios'].append(it)
            elif stroke == '#9e9e9e':
                res['grid'].append(it)
            elif stroke == '#000000' and fill == 'none' and width_px(it) >= 8:
                res['borde'].append(it)
            elif fill != 'none' and fop < 1:
                res['poblados'].append(it)
            elif stroke != 'none' and fill == 'none':
                res['conc'].setdefault(stroke, []).append(it)
            else:
                res['other'].append(it)
    return res


def page_subpaths(it):
    return [[apply(it['m'], x, y) for x, y in sp] for sp in parse_d(it['el'].get('d', ''))]


def split_conc(paths):
    """separa hachurado (paths de 2 puntos, width menor) de contorno (width mayor)."""
    ws = sorted({round(width_px(p), 2) for p in paths})
    wmax = ws[-1]
    outline = [p for p in paths if round(width_px(p), 2) == wmax]
    hatch = [p for p in paths if round(width_px(p), 2) != wmax]
    return outline, hatch


def text_items(items):
    out = []
    for it in items:
        if it['tag'] != 'text':
            continue
        el = it['el']
        x, y = apply(it['m'], float(el.get('x', 0)), float(el.get('y', 0)))
        size = float(el.get('font-size', 0)) * math.hypot(it['m'][0], it['m'][1])
        out.append({'text': ''.join(el.itertext()).strip(), 'x': x, 'y': y, 'size': size,
                    'fill': it['a'].get('fill')})
    return out


def legend(res, items):
    texts = text_items(items)
    entries = []
    for color in res['conc']:
        patches = [it for it in res['other'] if it['tag'] == 'path'
                   and (it['a'].get('stroke') or '').lower() == color]
        # parche de leyenda = contorno (width mayor) con bbox pequeño (< 200 x 120 px);
        # el hachurado del parche viene sin recortar, así que no se usa para medir.
        boxes = []
        for it in patches:
            pts = [p for sp in page_subpaths(it) for p in sp]
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            if pts and max(xs) - min(xs) < 200 and max(ys) - min(ys) < 120:
                boxes.append((width_px(it), min(xs), max(xs), min(ys), max(ys)))
        if not boxes:
            entries.append({'color': color, 'nombre': None, 'bandera': []})
            continue
        wmax = max(b[0] for b in boxes)
        boxes = [b for b in boxes if b[0] == wmax]
        for _, bx0, bx1, by0, by1 in boxes[:1]:
            px1, pyc = bx1, (by0 + by1) / 2
        cands = [t for t in texts if t['x'] > px1 - 5 and abs(t['y'] - pyc) < 60 and t['x'] - px1 < 200]
        cands.sort(key=lambda t: abs(t['y'] - pyc) + 0.1 * (t['x'] - px1))
        name = cands[0]['text'] if cands else None
        flags = []
        for it in items:
            if it['tag'] == 'image':
                w = float(it['el'].get('width')) * it['m'][0]
                if w < 120:
                    fx, fy = apply(it['m'], 0, 0)
                    fh = float(it['el'].get('height')) * it['m'][3]
                    if abs(fy + fh/2 - pyc) < 50 and fx > px1:
                        flags.append({'x': fx, 'y': fy, 'w': w, 'h': fh,
                                      'png_sha1': __import__('hashlib').sha1(
                                          it['el'].get(XL, '').encode()).hexdigest()[:12]})
        entries.append({'color': color, 'nombre': name, 'bandera': flags})
    title = ' '.join(t['text'] for t in sorted(texts, key=lambda t: t['y'])
                     if (t['fill'] or '').lower() == '#242407')
    return entries, title


def stitch(res, outpng):
    m = res['map_matrix']
    tiles = []
    for it in res['tiles']:
        el = it['el']
        b64 = el.get(XL).split(',', 1)[1]
        im = Image.open(io.BytesIO(base64.b64decode(b64))).convert('RGBA')
        x, y = float(el.get('x', 0)), float(el.get('y', 0))
        tiles.append((int(round(x)), int(round(y)), im))
    W = max(x + im.width for x, y, im in tiles)
    H = max(y + im.height for x, y, im in tiles)
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for x, y, im in tiles:
        canvas.paste(im, (x, y))
    canvas.save(outpng)
    # colocación en página: el píxel (0,0) cae en (tx,ty); 1 px = m[0] unidades de página
    return {'png': outpng, 'px_w': W, 'px_h': H, 'page_x': m[4], 'page_y': m[5],
            'page_w': W * m[0], 'page_h': H * m[3], 'scale_page_per_px': m[0]}


def fmt(subs):
    return ' '.join('M' + ' L'.join('%.2f,%.2f' % p for p in sp) for sp in subs)


def main():
    src, outdir = sys.argv[1], sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    base = os.path.splitext(os.path.basename(src))[0]
    root, items = load(src)
    res = classify(items)
    relief = stitch(res, os.path.join(outdir, base + '-relieve.png'))
    ent, title = legend(res, items)
    m = res['map_matrix']
    ext = res['extent']
    extent = None
    if ext is not None:
        w, h = float(ext['el'].get('width')), float(ext['el'].get('height'))
        extent = {'x': m[4], 'y': m[5], 'w': w * m[0], 'h': h * m[3]}
    layers = {
        'borde': [fmt(page_subpaths(it)) for it in res['borde']],
        'rios': [fmt(page_subpaths(it)) for it in res['rios']],
        'poblados': [fmt(page_subpaths(it)) for it in res['poblados']],
        'concesiones': {},
    }
    for color, paths in res['conc'].items():
        outline, hatch = split_conc(paths)
        name = next((e['nombre'] for e in ent if e['color'] == color), None)
        layers['concesiones'][color] = {'nombre': name, 'contorno': [fmt(page_subpaths(it)) for it in outline],
                                        'hachurado_descartado': len(hatch)}
    meta = {'fuente': src, 'titulo': title, 'map_extent_page': extent, 'relieve': relief,
            'leyenda_concesiones': ent,
            'conteo': {k: len(res[k]) for k in ('tiles', 'mask', 'rios', 'borde', 'grid', 'poblados')},
            'mask_stroke': [it['a'].get('stroke') for it in res['mask']]}
    json.dump({'meta': meta, 'layers': layers}, open(os.path.join(outdir, base + '.json'), 'w'),
              ensure_ascii=False, indent=1)
    # SVG de vectores en coordenadas de página (sin imágenes)
    sv = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2480 3507">']
    for c, L in layers['concesiones'].items():
        for d in L['contorno']:
            sv.append('<path d="%s" fill="%s" fill-opacity=".3" stroke="%s" stroke-width="5"/>' % (d, c, c))
    for d in layers['rios']:
        sv.append('<path d="%s" fill="none" stroke="#1f78b4" stroke-width="4"/>' % d)
    for d in layers['borde']:
        sv.append('<path d="%s" fill="none" stroke="#000" stroke-width="10"/>' % d)
    sv.append('</svg>')
    open(os.path.join(outdir, base + '-vectores-pagina.svg'), 'w').write('\n'.join(sv))

    if '--overlay' in sys.argv:
        page = Image.new('RGBA', (2480, 3507), 'white')
        rel = Image.open(relief['png'])
        rel = rel.resize((round(relief['page_w']), round(relief['page_h'])))
        page.alpha_composite(rel, (round(relief['page_x']), round(relief['page_y'])))
        ov = Image.new('RGBA', page.size, (0, 0, 0, 0))
        dr = ImageDraw.Draw(ov)
        for color, paths in res['conc'].items():
            outline, _ = split_conc(paths)
            for it in outline:
                for sp in page_subpaths(it):
                    dr.polygon(sp, fill=color + '66', outline=color, width=6)
        for it in res['rios']:
            for sp in page_subpaths(it):
                dr.line(sp, fill='#1f78b4', width=5)
        for it in res['borde']:
            for sp in page_subpaths(it):
                dr.line(sp, fill='#ff0000', width=8)
        for it in res['poblados']:
            for sp in page_subpaths(it):
                dr.polygon(sp, fill='#000000')
        if extent:
            dr.rectangle([extent['x'], extent['y'], extent['x'] + extent['w'], extent['y'] + extent['h']],
                         outline='#00aa00', width=6)
        page.alpha_composite(ov)
        x0, y0 = int(m[4]) - 20, int(m[5]) - 20
        crop = page.crop((x0, y0, x0 + int(relief['page_w']) + 40, y0 + int(relief['page_h']) + 40))
        crop.convert('RGB').resize((crop.width // 2, crop.height // 2)).save(
            os.path.join(outdir, base + '-overlay.png'))
    print(json.dumps(meta, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
