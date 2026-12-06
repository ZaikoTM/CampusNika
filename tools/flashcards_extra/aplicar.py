# -*- coding: utf-8 -*-
"""Suma a las flashcards de Cirugía: «anatomia» (láminas del atlas por patología) y «clasificaciones» (cuadros de criterios y escalas).
Idempotente: reescribe solo esos dos campos. Volver a correr si otro generador regenera data/flashcards_cirugia.json."""
import json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from anatomia import ANATOMIA
from clasificaciones import CLASIF
ruta = os.path.join(RAIZ, 'data', 'flashcards_cirugia.json')
crudo = open(ruta, encoding='utf-8').read()
d = json.loads(crudo)
lam = {p['c']: p['t'] for p in json.load(open(os.path.join(RAIZ, 'data', 'atlas_laminas.json'), encoding='utf-8'))['placas']}
ids = {f['id'] for f in d['patologias']}
mal = sorted({'cx-' + k for k in list(ANATOMIA) + list(CLASIF)} - ids)
assert not mal, ('fichas inexistentes', mal)
sinl = sorted({c for v in ANATOMIA.values() for c in v.split()} - set(lam))
assert not sinl, ('láminas inexistentes', sinl)
na = nc = nt = 0
for f in d['patologias']:
    k = f['id'][3:] if f['id'].startswith('cx-') else None
    f.pop('anatomia', None); f.pop('clasificaciones', None)
    if k in ANATOMIA:
        f['anatomia'] = [{'c': c, 't': lam[c].rstrip('.')} for c in ANATOMIA[k].split()]; na += 1
    if k in CLASIF:
        f['clasificaciones'] = CLASIF[k]; nc += 1; nt += len(CLASIF[k])
        for t in CLASIF[k]:
            assert all(len(r) == len(t['cols']) for r in t['filas']), (k, t['titulo'])
# se conserva el formato del archivo (sangría)
m = re.match(r'\{\r?\n( +|\t)', crudo)
txt = json.dumps(d, ensure_ascii=False, indent=(len(m.group(1)) if m and m.group(1) != '\t' else ('\t' if m else None)), separators=None if m else (',', ':'))
open(ruta, 'w', encoding='utf-8', newline='\n').write(txt + ('\n' if crudo.endswith('\n') else ''))
print('fichas con anatomía', na, '| fichas con cuadros', nc, '| cuadros', nt, '| sangría', repr(m.group(1) if m else None))


# ---------------- Ginecología y Obstetricia (data/nikafarma_patologias.json)
from anatomia_gineco import ANATOMIA as AG
from clasificaciones_gineco import CLASIF as CG
from laminas_gineco import LAMINAS as LG
rg = os.path.join(RAIZ, 'data', 'nikafarma_patologias.json')
crudo = open(rg, encoding='utf-8').read(); d = json.loads(crudo)
ids = {f['id'] for f in d['patologias']}
mal = sorted(set(list(AG) + list(CG)) - ids); assert not mal, ('fichas inexistentes', mal)
sinl = sorted({c for v in AG.values() for c in v.split()} - set(LG)); assert not sinl, ('láminas inexistentes', sinl)
pract = {p['c'] for p in json.load(open(os.path.join(RAIZ, 'data', 'atlas_laminas_gineco.json'), encoding='utf-8'))['placas']}
na = nc = nt = 0
for f in d['patologias']:
    k = f['id']; f.pop('anatomia', None); f.pop('clasificaciones', None)
    if k in AG: f['anatomia'] = [{'c': c, 't': LG[c], 's': 'gineco' if c in pract else ''} for c in AG[k].split()]; na += 1
    if k in CG:
        f['clasificaciones'] = CG[k]; nc += 1; nt += len(CG[k])
        for t in CG[k]: assert all(len(r) == len(t['cols']) for r in t['filas']), (k, t['titulo'])
m = re.match(r'\{\r?\n( +)', crudo)
open(rg, 'w', encoding='utf-8', newline='\n').write(json.dumps(d, ensure_ascii=False, indent=len(m.group(1)) if m else None) + ('\n' if crudo.endswith('\n') else ''))
print('GINECO · fichas con anatomía', na, '| fichas con cuadros', nc, '| cuadros', nt)
