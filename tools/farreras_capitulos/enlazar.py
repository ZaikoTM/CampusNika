# -*- coding: utf-8 -*-
"""Agrega a data/cirugia.json los capítulos de Farreras-Rozman 20.ª ed. subidos a Drive («📖 Cap. N Título · Farreras-Rozman, Medicina Interna 20.ª ed.»);
la sala los agrupa en un mosaico por unidad. Idempotente; quita lo que ya no corresponde a la unidad según build.CAPS."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
from build import CAPS, LIBRO
HERE = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
man = json.load(open(os.path.join(HERE, 'manifiesto.json'), encoding='utf-8'))
ids = {int(k): v for k, v in json.load(open(os.path.join(HERE, 'drive_ids.json'))).items()}
ruta = os.path.join(RAIZ, 'data', 'cirugia.json'); d = json.load(open(ruta, encoding='utf-8'))
nuevos = quitados = 0; faltan = set()
for u in d['units']:
    caps = sorted([c for c in man.values() if c['n'] in CAPS and u['id'] in CAPS[c['n']][0]], key=lambda c: (CAPS[c['n']][0][u['id']], c['n']))
    ok = {f"https://drive.google.com/file/d/{ids[c['n']]}/view?usp=drive_link" for c in caps if c['n'] in ids}
    antes = len(u['materiales']); u['materiales'] = [m for m in u['materiales'] if LIBRO not in (m.get('title') or '') or m.get('url') in ok]; quitados += antes - len(u['materiales'])
    have = {m.get('url') for m in u['materiales']}
    for c in caps:
        if c['n'] not in ids: faltan.add(c['n']); continue
        url = f"https://drive.google.com/file/d/{ids[c['n']]}/view?usp=drive_link"
        if url in have: continue
        u['materiales'].append({'type': 'pdf', 'title': f"📖 Cap. {c['n']} {c['titulo']} · {LIBRO}", 'url': url}); nuevos += 1
json.dump(d, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('enlaces nuevos', nuevos, '| quitados', quitados, '| sin Drive', sorted(faltan))
