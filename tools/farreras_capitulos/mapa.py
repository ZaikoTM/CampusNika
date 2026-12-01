# -*- coding: utf-8 -*-
"""Arma 'LEEME - capitulos de Farreras por unidad.md' desde manifiesto.json y verifica que ningún PDF conserve la marca."""
import json, os, sys, glob
import pymupdf
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from build import UNIDADES, OUT, CAPS
man = {k: dict(v, unidades=CAPS[v['n']][0], nota=CAPS[v['n']][1]) for k, v in json.load(open(os.path.join(HERE, 'manifiesto.json'), encoding='utf-8')).items() if v['n'] in CAPS}
NIV = {1: '⭐ Núcleo', 2: '📎 Complementario'}
L = ['# Farreras-Rozman, Medicina Interna 20.ª ed. · capítulos para las unidades problema de Cirugía', '',
     'Cada capítulo es un PDF independiente y **sin la marca «booksmedicos.org»**. Un mismo capítulo puede corresponder a varias unidades: se sube **una sola vez** a Drive y se enlaza en cada unidad.', '',
     'Ojo: en este libro los capítulos **empiezan a mitad de página**, así que la primera página de cada PDF trae al final del capítulo anterior y la última puede traer el comienzo del siguiente.', '',
     '- ⭐ **Núcleo**: cubre directamente un tema del programa.', '- 📎 **Complementario**: amplía o da contexto clínico.', '']
tot = 0
for u, nom in UNIDADES.items():
    filas = sorted(((c['unidades'][u], c) for c in man.values() if u in c['unidades']), key=lambda x: (x[0], x[1]['n']))
    if not filas: continue
    L += [f'## {nom}', '', '| Nivel | Cap. | Tema | Págs. | Archivo |', '|---|---|---|---|---|']
    for niv, c in filas:
        tot += 1; L.append(f"| {NIV[niv]} | {c['n']} | {c['nota']} | {c['paginas']} | `{c['archivo']}` |")
    L.append(f'\n_{len(filas)} capítulos_\n')
L += ['## Total', '', f"- {len(man)} PDFs distintos ({sum(c['paginas'] for c in man.values())} páginas, {sum(c['kb'] for c in man.values()) // 1024} MB) · {tot} enlaces entre unidades."]
open(os.path.join(OUT, 'LEEME - capitulos de Farreras por unidad.md'), 'w', encoding='utf-8').write('\n'.join(L))
mal = 0
for f in sorted(glob.glob(os.path.join(OUT, 'Cap *.pdf'))):
    d = pymupdf.open(f)
    for p in d:
        if 'booksmedicos' in p.get_text().lower() or p.get_links(): mal += 1; print('QUEDA marca/vínculo', os.path.basename(f)[:40], p.number + 1)
print('capítulos', len(man), '| enlaces', tot, '| páginas con marca o vínculo:', mal)
