# -*- coding: utf-8 -*-
"""Corta Harrison 21.ª ed. en capítulos (un PDF por capítulo), sin las marcas de la copia pirata ni de AccessMedicina.
Uso: python -I build.py [n.º de capítulo ...]      (sin argumentos: todos los de spec.py)
Limpieza por página (se conserva todo el contenido del libro):
  · franja superior (logo AccessMedicina y «Access Provided by») y franja inferior («Downloaded… Your IP is…», copyright McGraw Hill,
    «Page x / y», «booksmedicos.org»), por redacción (borra texto e imágenes dentro de esa franja)
  · todos los vínculos (apuntan a accessmedicina.mhmedical.com o a javascript:;)
  · metadatos del PDF (autor/asunto/palabras clave «BOOKSMEDICOS.ORG»)"""
import os, sys, json, re, unicodedata
import pymupdf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from spec import CAPS, UNIDADES, NUEVOS
SRC = r'C:/Users/Augusto/Desktop/Medicina/CUARTO AÑO/Harrison Principios de Medicina Interna 21a Edicion.pdf'
OUT = r'C:/Users/Augusto/Desktop/Medicina/QUINTO AÑO/Cirugia 2025/Harrison capitulos'
OUT_NUEVOS = os.path.join(OUT, 'Faltantes')   # 2.ª tanda
TOP, BOT = 52, 726          # franjas a borrar (pt); el contenido va entre ~52 y ~710


def ascii_(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    return re.sub(r'[^A-Za-z0-9 ().,-]+', '', t).strip()


# Cada página arma su cuerpo con tres «formularios» (XObject): cuerpo, encabezado (logo AccessMedicina) y pie («Downloaded… Your IP…»,
# copyright McGraw Hill, «booksmedicos.org»), más un «Page k / N» suelto. La redacción de PyMuPDF no entra en esos formularios, así que se
# quitan del contenido de la página; además se borran las anotaciones (vínculos a accessmedicina y botones que también traen la marca).
ENC = re.compile(r'q\s*\n20 727 612 60 re\s*\nW\s*\nn\s*\n1 0 0 1 20 727 cm\s*\n/X\d+ Do\s*\nQ\s*\n?')
PIE = re.compile(r'q\s*\n20 5 612 60 re\s*\nW\s*\nn\s*\n1 0 0 1 20 5 cm\s*\n/X\d+ Do\s*\nQ\s*\n?')
NUM = re.compile(r'q\s*\nq\s*\nBT\s*\n0 0 0 rg\s*\n/\S+ 8 Tf\s*\n[\d.]+ [\d.]+ Td\s*\n\(Page \d+ / \d+\) Tj\s*\nET\s*\nQ\s*\nQ\s*\n?')


def limpiar(doc, p):
    cs = p.get_contents()
    if len(cs) != 1: return False
    t = doc.xref_stream(cs[0]).decode('latin-1')
    n = (ENC.search(t) is not None) + (PIE.search(t) is not None) + (NUM.search(t) is not None)
    t = NUM.sub('', PIE.sub('', ENC.sub('', t)))
    doc.update_stream(cs[0], t.encode('latin-1'))
    doc.xref_set_key(p.xref, 'Annots', 'null')
    return n == 3


def main():
    idx = {c['n']: c for c in json.load(open(os.path.join(HERE, 'indice_caps.json'), encoding='utf-8'))}
    quer = [int(a) for a in sys.argv[1:]] or sorted(CAPS)
    os.makedirs(OUT, exist_ok=True)
    man = {}
    TOC = {k: re.sub(r'_\s*', ': ', v).replace('Cistitis intersticial: síndrome', 'Cistitis intersticial / síndrome') for k, v in json.load(open(os.path.join(HERE, 'titulos_toc.json'), encoding='utf-8')).items()}
    mp = os.path.join(HERE, 'manifiesto.json')
    if os.path.exists(mp): man = json.load(open(mp, encoding='utf-8'))
    for n in quer:
        c = idx[n]; ini, npg = c['ini'], c['pags']; fin = ini + npg - 1
        titulo = re.sub(r',\s*[A-Z][^,]*$', '', c['titulo']) if re.search(r',\s*[A-Z][a-z]*\.?\s', c['titulo']) else c['titulo']
        titulo = c['titulo'].split(',')[0].strip()          # los autores van después de la primera coma (solo para n > 457)
        if str(n) in TOC: titulo = TOC[str(n)]               # el índice del PDF trae el título completo (hasta el cap. 457)
        o = pymupdf.open(SRC); o.select(list(range(ini - 1, fin)))      # (insert_pdf desde este libro tarda minutos; select + guardar con garbage=3 tarda segundos)
        mal = [p.number + 1 for p in o if not limpiar(o, p)]
        if mal: print(f'   ⚠ Cap {n}: páginas sin el patrón esperado (revisar): {mal}', flush=True)
        nom = f"Cap {n:03d} - Harrison 21 - {ascii_(titulo)[:80]}.pdf"
        o.set_metadata({'title': f'Harrison 21.ª ed. · Cap. {n}: {titulo}', 'author': '', 'subject': '', 'keywords': '', 'creator': '', 'producer': ''})
        carp = OUT_NUEVOS if n in NUEVOS else OUT; os.makedirs(carp, exist_ok=True)
        ruta = os.path.join(carp, nom)
        o.save(ruta, garbage=3, deflate=True); o.close()
        man[str(n)] = dict(n=n, titulo=titulo, archivo=nom, nueva=(n in NUEVOS), pdf=[ini, fin], paginas=npg, kb=os.path.getsize(ruta) // 1024, unidades=CAPS[n][0], nota=CAPS[n][1])
        print(f'Cap {n:3d} · págs {ini}-{fin} ({npg}) · {os.path.getsize(ruta) // 1024} KB · {titulo[:60]}', flush=True)
        json.dump(man, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
