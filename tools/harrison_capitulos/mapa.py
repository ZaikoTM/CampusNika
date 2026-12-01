# -*- coding: utf-8 -*-
"""Arma 'LEEME - capitulos de Harrison por unidad.md' desde manifiesto.json (un capítulo puede estar en varias unidades: se sube UNA vez a Drive)."""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from spec import UNIDADES, CAPS
OUT = r'C:/Users/Augusto/Desktop/Medicina/QUINTO AÑO/Cirugia 2025/Harrison capitulos'
man = {k: dict(v, unidades=CAPS[v['n']][0], nota=CAPS[v['n']][1]) for k, v in json.load(open(os.path.join(HERE, 'manifiesto.json'), encoding='utf-8')).items() if v['n'] in CAPS}
NIV = {1: '⭐ Núcleo', 2: '📎 Complementario'}
L = ['# Harrison 21.ª ed. · capítulos para las unidades problema de Cirugía', '',
     'Cada capítulo es un PDF independiente y **sin marcas** (se quitaron el logo y el pie de AccessMedicina, la IP de descarga, el copyright de McGraw Hill y «booksmedicos.org»). '
     'Un mismo capítulo puede corresponder a varias unidades: se sube **una sola vez** a Drive y se enlaza en cada unidad donde corresponde.', '',
     '- ⭐ **Núcleo**: cubre directamente un tema del programa de la unidad.', '- 📎 **Complementario**: amplía o da el contexto clínico (conviene leerlo si hay tiempo).', '']
tot = 0
for u, nom in UNIDADES.items():
    filas = [(c['unidades'][u], c) for c in man.values() if u in c['unidades']]
    filas.sort(key=lambda x: (x[0], x[1]['n']))
    L += [f'## {nom}', '', '| Nivel | Cap. | Título | Págs. | Archivo |', '|---|---|---|---|---|']
    for niv, c in filas:
        tot += 1; L.append(f"| {NIV[niv]} | {c['n']} | {c['nota']} | {c['paginas']} | `{c['archivo']}` |")
    L.append(f'\n_{len(filas)} capítulos · {sum(c["paginas"] for _, c in filas)} páginas_\n')
L += ['## Total', '', f"- {len(man)} PDFs distintos ({sum(c['paginas'] for c in man.values())} páginas, {sum(c['kb'] for c in man.values()) // 1024} MB) · {tot} enlaces entre unidades."]
open(os.path.join(OUT, 'LEEME - capitulos de Harrison por unidad.md'), 'w', encoding='utf-8').write('\n'.join(L))
print('capítulos', len(man), '| enlaces', tot, {u: sum(1 for c in man.values() if u in c['unidades']) for u in UNIDADES})
