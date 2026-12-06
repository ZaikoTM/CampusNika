# -*- coding: utf-8 -*-
"""Láminas de Netter para las flashcards de Ginecología y Obstetricia: imagen WebP (assets/atlas/laminas) y posición de cada rótulo
(data/atlas_laminas_gineco.json, para practicarlas con los nombres tapados en atlas_laminas.html?set=gineco)."""
import os, sys, json
import pymupdf
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
NET = r'C:/Users/Augusto/Desktop/Medicina/Netter Atlas de Anatomia Humana 8a Edicion.pdf'
IMG = os.path.join(RAIZ, 'assets', 'atlas', 'laminas'); SALIDA = os.path.join(RAIZ, 'data', 'atlas_laminas_gineco.json')
LAMINAS = {
    'S-152': 'Ligamentos de la pelvis ósea', 'S-221': 'Recto in situ: mujer y hombre', 'S-348': 'Vasos y ganglios linfáticos de la mama y la axila', 'S-349': 'Drenaje linfático de la mama',
    'S-353': 'Drenaje linfático del abdomen y la pelvis', 'S-355': 'Linfáticos de la pelvis y los genitales femeninos', 'S-356': 'Ganglios inguinales y linfáticos del periné femenino', 'S-463': 'Uréteres en el abdomen y la pelvis',
    'S-465': 'Vejiga urinaria: mujer y varón', 'S-466': 'Esfínteres uretrales en la mujer', 'S-472': 'Visión general del sistema genital', 'S-473': 'Mama', 'S-474': 'Arterias de la mama',
    'S-475': 'Esqueleto óseo de la pelvis', 'S-477': 'Pelvis masculina y femenina: diferencias y medidas', 'S-478': 'Útero: ligamentos fasciales', 'S-479': 'Diafragma pélvico femenino: visiones medial y superior',
    'S-480': 'Diafragma pélvico femenino: visión inferior', 'S-483': 'Cavidad pélvica femenina', 'S-485': 'Vísceras pélvicas y periné femeninos', 'S-486': 'Vísceras pélvicas femeninas', 'S-487': 'Útero y anexos',
    'S-488': 'Útero, vagina y estructuras de sostén', 'S-489': 'Ligamentos pélvicos', 'S-490': 'Fascia endopélvica', 'S-491': 'Periné y genitales externos femeninos', 'S-492': 'Periné femenino: disección superficial',
    'S-493': 'Periné femenino: disección profunda', 'S-505': 'Estructuras homólogas de los genitales internos', 'S-506': 'Estructuras homólogas de los genitales externos', 'S-507': 'Arterias de la pelvis femenina',
    'S-508': 'Arterias y venas de las vísceras pélvicas femeninas', 'S-511': 'Arterias y venas del periné y del útero', 'S-515': 'Inervación de los genitales femeninos: esquema', 'S-516': 'Nervios del periné y genitales externos femeninos',
    'S-523': 'Vasculatura del hipotálamo y la hipófisis', 'S-524': 'Hipotálamo e hipófisis', 'S-529': 'Órganos genitales internos femeninos', 'S-550': 'Pelvis femenina: corte transversal de vagina y uretra',
}


def main():
    idx = {s: p for p, s, _, _ in json.load(open(os.path.join(RAIZ, 'tools', 'guia_anatomia', 'trabajo', 'netter_idx.json'), encoding='utf-8'))}
    d = pymupdf.open(NET); placas = []
    for code, titulo in LAMINAS.items():
        if code not in idx: print('sin índice', code); continue
        p = d[idx[code] - 1]; W, H = p.rect.width, p.rect.height
        util = pymupdf.Rect(0, 0, W, H * 0.952)
        cajas = []
        for b in p.get_text('blocks'):
            x0, y0, x1, y1, txt = b[0], b[1], b[2], b[3], b[4].strip()
            if b[6] != 0 or y0 < 58 or y1 > util.y1 - 2: continue
            if not txt or len(txt) > 130 or txt.count('\n') > 5 or txt.replace('\n', '').isdigit(): continue
            cajas.append((x0, y0, x1, y1, ' '.join(txt.split())))
        ruta = os.path.join(IMG, code + '.webp')
        if not os.path.exists(ruta):
            pm = p.get_pixmap(dpi=118, clip=util, colorspace=pymupdf.csRGB)
            Image.frombytes('RGB', (pm.width, pm.height), pm.samples).save(ruta, 'WEBP', quality=72, method=5)
        w, h = Image.open(ruta).size
        r = [[round(a / util.width * 1000), round(b_ / util.height * 1000), round(c / util.width * 1000), round(e / util.height * 1000)] for a, b_, c, e, _ in cajas]
        if len(cajas) >= 4: placas.append(dict(c=code, t=titulo, u=[], m=[], w=w, h=h, r=r, e=[t for *_, t in cajas]))
    json.dump(dict(version=1, placas=placas), open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(LAMINAS), 'láminas ·', len(placas), 'practicables')


if __name__ == '__main__':
    main()
