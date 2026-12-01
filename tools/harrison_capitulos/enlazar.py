# -*- coding: utf-8 -*-
"""Agrega a data/cirugia.json (materiales de cada UP) los capítulos de Harrison 21.ª ed. subidos a Drive. Idempotente (no repite una URL)."""
import json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
man = json.load(open(os.path.join(HERE, 'manifiesto.json'), encoding='utf-8'))
ids = {}
for f in json.load(open(os.path.join(HERE, 'drive_ids.json'), encoding='utf-8')):
    m = re.match(r'Cap (\d{3}) - Harrison 21', f['title'])
    if m: ids[int(m.group(1))] = f['id']
faltan = [c['n'] for c in man.values() if c['n'] not in ids]
assert not faltan, ('sin enlace de Drive', faltan)
ruta = os.path.join(RAIZ, 'data', 'cirugia.json')
d = json.load(open(ruta, encoding='utf-8'))
nuevos = 0
for u in d['units']:
    caps = sorted([c for c in man.values() if u['id'] in c['unidades']], key=lambda c: (c['unidades'][u['id']], c['n']))
    have = {m.get('url') for m in u['materiales']}
    for c in caps:
        url = f"https://drive.google.com/file/d/{ids[c['n']]}/view?usp=drive_link"
        if url in have: continue
        u['materiales'].append({'type': 'pdf', 'title': f"📖 Cap. {c['n']} {c['titulo']} · Harrison, Principios de Medicina Interna 21.ª ed.", 'url': url})
        nuevos += 1
json.dump(d, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('enlaces nuevos', nuevos)
