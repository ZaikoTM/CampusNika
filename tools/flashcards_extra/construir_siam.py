# -*- coding: utf-8 -*-
"""Genera data/flashcards_siam.json a partir de los módulos siam_upN.py (agrega láminas del atlas y cuadros)."""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
import siam_up1 as s

lam = {p['c']: p['t'] for p in json.load(open(os.path.join(RAIZ, 'data', 'atlas_laminas.json'), encoding='utf-8'))['placas']}
for p in s.FICHAS:
    k = p['id']
    p['anatomia'] = [{'c': c, 't': lam[c].rstrip('.')} for c in s.LAMINAS[k]]
    p['clasificaciones'] = s.CLASIF[k]
    for t in p['clasificaciones']:
        assert all(len(r) == len(t['cols']) for r in t['filas']), (k, t['titulo'])
assert len({p['id'] for p in s.FICHAS}) == len(s.FICHAS)
d = {'meta': {'version': '0.1.0', 'area': 'siam', 'unidades': {'sm1': s.UNIDAD},
              'descargo': 'Material educativo para estudiantes de medicina, basado en consensos argentinos, Harrison, Farreras y la guía SIAM. Cada ficha cita su fuente. No reemplaza la guía vigente ni el juicio del médico tratante.'},
     'patologias': s.FICHAS}
open(os.path.join(RAIZ, 'data', 'flashcards_siam.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
print('SIAM · fichas', len(s.FICHAS), '| cuadros', sum(len(v) for v in s.CLASIF.values()), '| láminas', sum(len(v) for v in s.LAMINAS.values()))
