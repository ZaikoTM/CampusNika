# -*- coding: utf-8 -*-
"""Genera data/flashcards_siam.json a partir de los módulos siam_upN.py (agrega láminas del atlas y cuadros)."""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
import siam_up1, siam_up2
from generar_siam import fichas_unidad


class _M:
    def __init__(self, n):
        self.FICHAS, self.LAMINAS, self.CLASIF = fichas_unidad(n)
        self.UNIDAD = self.FICHAS[0]['unidad'] if self.FICHAS else ''


MODULOS = [(siam_up1, 'sm1'), (siam_up2, 'sm2')] + [(_M(n), 'sm%d' % n) for n in range(3, 10)]

lam = {p['c']: p['t'] for p in json.load(open(os.path.join(RAIZ, 'data', 'atlas_laminas.json'), encoding='utf-8'))['placas']}
fichas, unidades, nt = [], {}, 0
for m, uid in MODULOS:
    unidades[uid] = m.UNIDAD
    for p in m.FICHAS:
        k = p['id']
        assert p['up'] == [uid], k
        if m.LAMINAS[k]:
            p['anatomia'] = [{'c': c, 't': lam[c].rstrip('.')} for c in m.LAMINAS[k]]
        if m.CLASIF[k]:
            p['clasificaciones'] = m.CLASIF[k]
            for t in p['clasificaciones']:
                assert all(len(r) == len(t['cols']) for r in t['filas']), (k, t['titulo'])
                nt += 1
        fichas.append(p)
assert len({p['id'] for p in fichas}) == len(fichas)
d = {'meta': {'version': '0.2.0', 'area': 'siam', 'unidades': unidades,
              'descargo': 'Material educativo para estudiantes de medicina, basado en consensos argentinos, Harrison, Farreras y la guía SIAM. Cada ficha cita su fuente. No reemplaza la guía vigente ni el juicio del médico tratante.'},
     'patologias': fichas}
open(os.path.join(RAIZ, 'data', 'flashcards_siam.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
print('SIAM · fichas', len(fichas), '| cuadros', nt, '| láminas', sum(len(p.get('anatomia', [])) for p in fichas))
