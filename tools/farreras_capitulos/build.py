# -*- coding: utf-8 -*-
"""Corta Farreras-Rozman, Medicina Interna 20.ª ed. en capítulos (un PDF por capítulo) para las unidades problema de Cirugía, sin la marca «booksmedicos.org».
Uso: python -I build.py [n.º de capítulo ...]  (sin argumentos: todos)
Límites: cada capítulo va desde la página donde empieza (según el índice del PDF) hasta la página donde empieza el siguiente; en Farreras los
capítulos arrancan a mitad de página, así que la primera y la última página comparten espacio con el capítulo vecino.
Limpieza: se borran las anotaciones y la franja inferior de cada página (donde está la marca), por redacción; metadatos vacíos."""
import os, sys, json, re, unicodedata
import pymupdf
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = r'C:/Users/Augusto/Desktop/Medicina/CUARTO AÑO/Farreras Rozman Medicina Interna 20a Edicion.pdf'
OUT = r'C:/Users/Augusto/Desktop/Medicina/QUINTO AÑO/Cirugia 2025/Farreras capitulos'
LIBRO = 'Farreras-Rozman, Medicina Interna 20.ª ed.'
# n.º de capítulo -> ({unidad: nivel (1 = núcleo, 2 = complementario)}, para qué sirve)
# Asignación según el programa de contenidos de cada unidad (n = núcleo: tema del programa · c = complementario). Lo que no figura acá no se enlaza.
ASIGNACION = {
    'up1': {1: [188], 2: []},
    'up2': {1: [20, 28], 2: [30, 18]},
    'up3': {1: [17], 2: []},
    'up4': {1: [25, 24], 2: [26, 29]},
    'up5': {1: [32, 44], 2: []},
    'up6': {1: [20], 2: [213]},
    'up7': {1: [239], 2: [213]},
    'up8': {1: [120, 129], 2: [10, 66]},
    'up9': {1: [184], 2: [342, 12, 101, 45]},
    'up10': {1: [68, 69, 74], 2: [70, 71, 72, 75, 231, 59]},
    'up11': {1: [114], 2: []},
}
NOTAS = {'20': 'Abdomen agudo (incluye la hernia complicada: incarceración y estrangulamiento)', '30': 'Enfermedades del peritoneo, del mesenterio y del epiplón', '18': 'Enfermedades del estómago y del duodeno (úlcera, perforación, tumores gástricos)', '28': 'Enfermedades del páncreas (pancreatitis aguda y crónica, tumores)', '313': 'Sepsis y shock séptico', '17': 'Enfermedades del esófago (disfagia, acalasia, estenosis, cáncer)', '25': 'Tumores del intestino (cáncer colorrectal y pólipos)', '27': 'Enfermedades del recto y del ano', '24': 'Enfermedad inflamatoria del intestino', '26': 'Otras enfermedades intestinales (enfermedad diverticular, isquemia)', '29': 'Hemorragia gastrointestinal', '32': 'Ictericias y enfermedades de las vías biliares (litiasis, colangitis)', '44': 'Tumores del hígado', '34': 'Cirrosis hepática descompensada', '35': 'Hipertensión portal no cirrótica', '213': 'Linfomas y otras enfermedades ganglionares (adenopatías)', '239': 'Enfermedades de la glándula tiroides (bocio, nódulos, cáncer)', '240': 'Enfermedades de las glándulas paratiroides', '245': 'Tumores endocrinos múltiples de base hereditaria', '120': 'Artrosis (coxartrosis y gonartrosis)', '129': 'Enfermedades óseas (osteoporosis y otras)', '121': 'Infección osteoarticular', '127': 'Dolor raquídeo', '10': 'Aspectos médicos del paciente quirúrgico', '66': 'Valoración del riesgo quirúrgico del paciente con cardiopatía', '188': 'Neuropatías (mononeuropatías, atrapamientos)', '184': 'Traumatismo craneoencefálico y raquimedular', '342': 'Lesiones derivadas de los incendios: quemados e intoxicación por humo', '12': 'Fundamentos en la atención al enfermo crítico', '81': 'Enfermo respiratorio crítico', '101': 'Trasplante renal (procuración de órganos)', '45': 'Trasplante hepático', '68': 'Exploración del paciente con una enfermedad vascular', '69': 'Enfermedades arteriales de las extremidades', '70': 'Aneurismas periféricos', '74': 'Insuficiencia venosa crónica', '71': 'Enfermedades de la aorta', '72': 'Arteriopatías funcionales', '75': 'Trombosis venosa', '77': 'Linfedema', '231': 'Diabetes mellitus (pie diabético y complicaciones vasculares)', '59': 'Hipertensión arterial', '233': 'Obesidad y síndrome metabólico', '114': 'Enfermedades de las vías urinarias de interés en medicina interna (obstrucción, litiasis, próstata)', '113': 'Tumores del riñón y del urotelio', '92': 'Exploración y síndromes del riñón y las vías urinarias', '106': 'Infecciones de las vías urinarias'}
CAPS = {}
for _up, _d in ASIGNACION.items():
    for _niv, _lista in _d.items():
        for _n in _lista:
            CAPS.setdefault(_n, ({}, NOTAS[str(_n)]))[0][_up] = _niv
UNIDADES = {'up1': 'UP1 · Trauma de miembro superior', 'up2': 'UP2 · Abdomen agudo', 'up3': 'UP3 · Disfagia', 'up4': 'UP4 · Enfermedad colorrectal', 'up5': 'UP5 · Patología hepatobiliar',
            'up6': 'UP6 · Dolor inguinal', 'up7': 'UP7 · Tumoración cervical', 'up8': 'UP8 · Patología musculoesquelética de miembros inferiores', 'up9': 'UP9 · Enfermedad trauma',
            'up10': 'UP10 · Enfermedad vascular periférica', 'up11': 'UP11 · Obstrucción urinaria baja'}


def ascii_(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    return re.sub(r'[^A-Za-z0-9 ().,-]+', '', t).strip()


def main():
    idx = {n: (t.replace('\ufffc', '').strip(), p) for n, t, p, lv in json.load(open(os.path.join(HERE, 'indice_caps.json'), encoding='utf-8'))}
    quer = [int(a) for a in sys.argv[1:]] or sorted(CAPS)
    os.makedirs(OUT, exist_ok=True)
    mp = os.path.join(HERE, 'manifiesto.json')
    man = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    for n in quer:
        titulo, ini = idx[n]; fin = idx[n + 1][1] if n + 1 in idx else ini
        o = pymupdf.open(SRC); o.select(list(range(ini - 1, fin)))
        for p in o:
            o.xref_set_key(p.xref, 'Annots', 'null')
            h = p.rect.height
            p.add_redact_annot(pymupdf.Rect(0, h - 26, p.rect.width, h), fill=(1, 1, 1))
            p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
        nom = f"Cap {n:03d} - Farreras 20 - {ascii_(titulo)[:80]}.pdf"
        o.set_metadata({'title': f'Farreras-Rozman 20.ª ed. · Cap. {n}: {titulo}', 'author': '', 'subject': '', 'keywords': '', 'creator': '', 'producer': ''})
        ruta = os.path.join(OUT, nom)
        o.save(ruta, garbage=3, deflate=True); o.close()
        man[str(n)] = dict(n=n, titulo=titulo, archivo=nom, pdf=[ini, fin], paginas=fin - ini + 1, kb=os.path.getsize(ruta) // 1024, unidades=CAPS[n][0], nota=CAPS[n][1])
        print(f'Cap {n:3d} · págs {ini}-{fin} ({fin - ini + 1}) · {os.path.getsize(ruta) // 1024} KB · {titulo[:60]}', flush=True)
        json.dump(man, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
