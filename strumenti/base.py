"""Secondo passo: SVG per Illustrator, con i testi in tracciati e un gruppo con nome per ogni carta. python3 strumenti/base.py cartella"""
import json, os, re, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
OUT = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f = TTFont(os.path.join(R, 'font/josefin.woff2'))
if 'fvar' in f: f = instantiateVariableFont(f, {'wght': 700})
gs, mappa, em = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
def testo(m):
    a = dict(re.findall(r'([\w-]+)="([^"]*)"', m[1])); k = float(a.get('font-size', 16)) / em; ls = float(a.get('letter-spacing', 0)); g = [mappa[ord(c)] for c in m[2]]
    largo = sum(gs[n].width * k + ls for n in g); x = float(a.get('x', 0)) - (largo / 2 if a.get('text-anchor') == 'middle' else 0); y = a.get('y', '0'); r = ''
    for n in g:
        pen = SVGPathPen(gs, lambda v: f'{v:.0f}'); gs[n].draw(pen)
        if pen.getCommands(): r += f'<path d="{pen.getCommands()}" transform="translate({x:.2f} {y}) scale({k:.5f} {-k:.5f})"/>'
        x += gs[n].width * k + ls
    resto = ' '.join(f'{q}="{v}"' for q, v in a.items() if q in ('fill', 'stroke')); s = f' stroke-width="{float(a.get("stroke-width", 1)) / k:.1f}"' if 'stroke' in a else ''
    return f'<g {resto}{s}>{r}</g>'
P = json.load(open(os.path.join(OUT, 'pezzi.json')))
SEMI, VAL = ['Cuori', 'Quadri', 'Fiori', 'Picche'], ['A'] + [str(i) for i in range(2, 11)] + ['J', 'Q', 'K']
nomi = [f'{s} {v}' for s in SEMI for v in VAL] + ['Jolly rosso', 'Jolly nero', 'Dorso 1', 'Dorso 2']
posto = lambda i: (20 + i % 13 * 270, 20 + i // 13 * 370)  # carta 250x350, 20 di margine e di distanza
def carte(id=True):
    r = []
    for i, d in enumerate(P['carte'] + P['dorsi']):
        x, y = posto(i); d = re.sub(r'<text([^>]*)>([^<]*)</text>', testo, d); assert '<text' not in d and '<use' not in d, nomi[i]
        r.append(f'<g id="{nomi[i].replace(" ", "_")}" transform="translate({x} {y})"><g clip-path="url(#carta)"><rect id="Fondo_{i + 1}" width="250" height="350" fill="#fff"/>{d}</g></g>')
    return r
defs = '<defs><clipPath id="carta"><rect width="250" height="350" rx="19"/></clipPath><clipPath id="mezza"><path d="M60 28H190V175H60Z"/></clipPath><clipPath id="fig"><path d="M60 28H190V322H60Z"/></clipPath></defs>'
capo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3530 1870" width="3530" height="1870">'
guide = '<g id="Guide_da_nascondere" fill="none" stroke="#00b7ff" stroke-width="1.5">' + ''.join('<g transform="translate({} {})"><rect width="250" height="350" rx="19"/><rect x="12" y="12" width="226" height="326" rx="10" stroke="#ff3ea5" stroke-dasharray="6 5"/></g>'.format(*posto(i)) for i in range(56)) + '</g>'
C = carte()
gruppi = ''.join(f'<g id="{n}">{"".join(C[a:b])}</g>' for n, a, b in [('Cuori', 0, 13), ('Quadri', 13, 26), ('Fiori', 26, 39), ('Picche', 39, 52), ('Jolly', 52, 54), ('Dorsi', 54, 56)])
open(os.path.join(OUT, 'mazzo-base-illustrator.svg'), 'w').write(capo + defs + gruppi + guide.replace('<g id="Guide_da_nascondere"', '<g id="Guide_da_nascondere" display="none"') + '</svg>')
open(os.path.join(OUT, 'guide.svg'), 'w').write(capo + guide + '</svg>'); json.dump(nomi, open(os.path.join(OUT, 'nomi.json'), 'w'))
print('SVG', os.path.getsize(os.path.join(OUT, 'mazzo-base-illustrator.svg')) // 1024, 'KB')
