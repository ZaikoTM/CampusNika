# -*- coding: utf-8 -*-
"""Agrega a data/cirugia.json (materiales de cada UP) los capítulos de Harrison 21.ª ed. subidos a Drive, con el formato de capítulos de libro
«📖 Cap. N Título · Harrison, Principios de Medicina Interna 21.ª ed.»: la sala los agrupa sola en un mosaico desplegable por unidad.
Idempotente: no repite una URL y corrige el título de las que ya estaban. Los capítulos sin id en drive_ids.json (aún no subidos) se omiten."""
import json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
LIBRO = 'Harrison, Principios de Medicina Interna 21.ª ed.'
man = json.load(open(os.path.join(HERE, 'manifiesto.json'), encoding='utf-8'))
TOC = {k: re.sub(r'_\s*', ': ', v).replace('Cistitis intersticial: síndrome', 'Cistitis intersticial / síndrome') for k, v in json.load(open(os.path.join(HERE, 'titulos_toc.json'), encoding='utf-8')).items()}
ids = {}
for f in json.load(open(os.path.join(HERE, 'drive_ids.json'), encoding='utf-8')):
    m = re.match(r'Cap (\d{3}) - Harrison 21', f['title'])
    if m: ids[int(m.group(1))] = f['id']
ruta = os.path.join(RAIZ, 'data', 'cirugia.json')
d = json.load(open(ruta, encoding='utf-8'))
nuevos = corregidos = 0; omitidos = []
for u in d['units']:
    caps = sorted([c for c in man.values() if u['id'] in c['unidades']], key=lambda c: (c['unidades'][u['id']], c['n']))
    por_url = {m.get('url'): m for m in u['materiales']}
    for c in caps:
        if c['n'] not in ids: omitidos.append(c['n']); continue
        url = f"https://drive.google.com/file/d/{ids[c['n']]}/view?usp=drive_link"
        titulo = f"📖 Cap. {c['n']} {TOC.get(str(c['n']), c['titulo'])} · {LIBRO}"
        if url in por_url:
            if por_url[url]['title'] != titulo: por_url[url]['title'] = titulo; corregidos += 1
            continue
        u['materiales'].append({'type': 'pdf', 'title': titulo, 'url': url}); nuevos += 1
json.dump(d, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('enlaces nuevos', nuevos, '| títulos corregidos', corregidos, '| sin subir a Drive aún', sorted(set(omitidos)))
