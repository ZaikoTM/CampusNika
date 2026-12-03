# -*- coding: utf-8 -*-
"""Exporta los esquemas propios de la guia de Cirugia (funciones fig_ de tools/guia_cirugia) a assets/flashcards/esq/
y los agrega a las fichas (campo `imagenes`). Idempotente. Uso: python tools/cirugia/imagenes.py"""
import importlib, inspect, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GUIA = os.path.join(ROOT, 'tools', 'guia_cirugia')
DEST = 'assets/flashcards/esq'
RX = 'assets/flashcards/rx'
CREDITO = 'Esquema propio de NikaMed'

# figura: (pie, [fichas sin el prefijo cx-])
MAPA = {
    '01_herida_mano': ('Herida de la mano: manejo inicial', ['herida-mano-tendones-nervios-vasos']),
    '01_zonas_flexores': ('Zonas de los tendones flexores', ['herida-mano-tendones-nervios-vasos']),
    '01_ladder_anestesia': ('Qué abarca cada tipo de anestesia', ['anestesia-tipos-riesgo', 'anestesia-neuroaxial-general']),
    '01_fases': ('Fases de la cicatrización', ['cicatrizacion']),
    '01_intenciones': ('Cicatrización por primera, segunda y tercera intención', ['cicatrizacion']),
    '01_urgencia': ('Urgencia de la indicación quirúrgica', ['evaluacion-preoperatoria']),
    '01_fractura_abordaje': ('Abordaje inicial de una fractura', ['fracturas-generalidades']),
    '01_luxacion_hombro': ('Luxación anterior de hombro', ['luxacion-glenohumeral']),
    '01_heridas': ('Clasificación de las heridas', ['herida-aguda']),
    '01_tiempos': ('Tiempos quirúrgicos', ['suturas-materiales-nudos']),
    '01_nervio': ('Grados de lesión de un nervio periférico', ['nomenclatura-lesiones-tejidos']),
    '01_complicaciones_po': ('Complicaciones posoperatorias por sistema', ['postoperatorio']),
    '01_respuesta_lesion': ('Fases de la respuesta a la lesión', ['sepsis-respuesta-lesion']),
    '02_apendicitis': ('Fisiopatología de la apendicitis', ['apendicitis-aguda']),
    '02_imagenes': ('Apendicitis: cuándo pedir imágenes', ['apendicitis-aguda']),
    '02_dolor': ('Tipos de dolor abdominal', ['abdomen-agudo-enfoque']),
    '02_regiones': ('Regiones del abdomen y sus causas', ['abdomen-agudo-enfoque']),
    '02_fid': ('Dolor en fosa ilíaca derecha según el paciente', ['dolor-fosa-iliaca-derecha']),
    '02_obstruccion': ('Obstrucción intestinal', ['obstruccion-intestinal']),
    '03_acalasia': ('Fisiopatología de la acalasia', ['acalasia']),
    '03_cancer': ('Cáncer de esófago: secuencia', ['cancer-esofago']),
    '03_esofago': ('Esófago: segmentos y estrechamientos', ['disfagia', 'cancer-esofago']),
    '03_disfagia': ('Estudio de la disfagia', ['disfagia']),
    '03_hda': ('Hemorragia digestiva alta', ['hemorragia-digestiva-alta']),
    '04_colon': ('Segmentos del colon', ['cancer-colorrectal']),
    '04_cirugias': ('Resecciones según el sitio del tumor', ['cancer-colorrectal']),
    '04_cancer_recto': ('Cáncer de recto: secuencia de manejo', ['cancer-recto']),
    '04_hdb': ('Hemorragia digestiva baja', ['hemorragia-digestiva-baja']),
    '04_hinchey': ('Clasificación de Hinchey', ['diverticulitis']),
    '05_hidatidosis': ('Ciclo de la hidatidosis hepática', ['hidatidosis-hepatica']),
    '05_ictericia': ('Estudio de la ictericia', ['ictericia-obstructiva']),
    '05_pancreatitis': ('Fisiopatología de la pancreatitis aguda', ['pancreatitis-aguda']),
    '05_bclc': ('Estadificación BCLC simplificada', ['hepatocarcinoma', 'tnm-hepatocarcinoma']),
    '06_region_inguinal': ('Anatomía de la región inguinal', ['hernia-inguinal', 'hernia-crural']),
    '06_algoritmo_dolor': ('Dolor inguinal: con y sin masa', ['dolor-inguinal-diferencial']),
    '06_complicaciones': ('Complicaciones de una hernia', ['hernia-complicada']),
    '06_escroto': ('Escroto agudo', ['torsion-testicular', 'trauma-escrotal-orquitis']),
    '06_evisceracion': ('Grados de evisceración', ['eventracion-evisceracion']),
    '06_goni': ('Neumoperitoneo progresivo de Goñi Moreno', ['eventracion-evisceracion']),
    '07_cuello': ('Triángulos del cuello', ['masa-cervical']),
    '07_niveles2': ('Niveles ganglionares del cuello', ['niveles-ganglionares-cuello']),
    '07_algoritmo_nodulo': ('Estudio del nódulo tiroideo', ['nodulo-tiroideo']),
    '07_complicaciones_tiroidectomia': ('Complicaciones de la tiroidectomía', ['complicaciones-tiroidectomia']),
    '08_cadera': ('Fractura de cadera: intra y extracapsular', ['fractura-cadera']),
    '08_compartimental': ('Síndrome compartimental agudo', ['sindrome-compartimental']),
    '08_pelvis': ('Fractura de pelvis: manejo inicial', ['fractura-pelvis-acetabulo']),
    '08_radiculopatia': ('Estudio del dolor radicular', ['lumbociatica-radiculopatia', 'cervicobraquialgia-radiculopatia']),
    '09_xabcde': ('Secuencia xABCDE', ['trauma-evaluacion-primaria']),
    '09_neumotorax': ('Neumotórax a tensión', ['trauma-torax', 'neumotorax-derrame-pleural']),
    '09_parkland': ('Reposición según Parkland', ['quemaduras']),
    '09_me': ('Certificación de muerte encefálica', ['procuracion-muerte-encefalica']),
    '09_via_aerea': ('Vía aérea en el traumatizado', ['via-aerea-dificil']),
    '10_escalera': ('Clasificación de Fontaine', ['eami-claudicacion']),
    '10_itb': ('Índice tobillo-brazo', ['eami-claudicacion']),
    '10_aguda': ('Isquemia arterial aguda: categorías', ['isquemia-arterial-aguda']),
    '10_aorta': ('Aneurisma y disección de aorta', ['aneurisma-aorta-abdominal', 'aneurisma-aorta-toracica-diseccion']),
    '10_seguimiento_aaa': ('Seguimiento del aneurisma según el diámetro', ['aneurisma-aorta-abdominal']),
    '11_prostata': ('Zonas de la próstata', ['hpb-obstruccion-urinaria-baja', 'cancer-prostata-diagnostico']),
    '11_psa': ('Interpretación del PSA', ['cancer-prostata-diagnostico']),
    '11_litiasis': ('Cólico renal: conducta', ['litiasis-urinaria-colico-renal']),
    '11_uretra': ('Trauma de uretra', ['trauma-vesical-uretral', 'trauma-urogenital']),
}


def main():
    sys.path.insert(0, GUIA)
    os.makedirs(os.path.join(ROOT, DEST), exist_ok=True)
    mods = {}
    for f in sorted(os.listdir(os.path.join(GUIA, 'contenido'))):
        if not re.match(r'up\d\d.*\.py$', f):
            continue
        m = importlib.import_module('contenido.' + f[:-3])
        for n, fn in inspect.getmembers(m, inspect.isfunction):
            if n.startswith('fig_') and fn.__module__ == m.__name__:
                mods[f[2:4] + '_' + n[4:]] = fn
    p = os.path.join(ROOT, 'data/flashcards_cirugia.json')
    raw = open(p, 'rb').read()
    j = json.loads(raw.decode('utf8'))
    por = {x['id']: x for x in j['patologias']}
    for x in por.values():
        x['imagenes'] = [i for i in x.get('imagenes', []) if not i['src'].startswith((DEST, RX))]
    # radiografias e imagenes de licencia libre (Wikimedia Commons), con autor y licencia; van primero
    for im in json.load(open(os.path.join(ROOT, 'tools/cirugia/rx.json'), encoding='utf8')):
        for f in im['fichas']:
            por['cx-' + f].setdefault('imagenes', []).append({k: v for k, v in im.items() if k not in ('fichas', 'original')})
    n = 0
    for clave, (pie, fichas) in MAPA.items():
        s = mods[clave]()
        w, h = re.search(r'viewBox="0 0 (\d+) (\d+)"', s).groups()
        s = s.replace('<svg ', '<svg width="%s" height="%s" ' % (w, h), 1)
        nombre = '%s/%s.svg' % (DEST, clave.replace('_', '-'))
        open(os.path.join(ROOT, nombre), 'w', encoding='utf8', newline='\n').write(s)
        for f in fichas:
            por['cx-' + f]['imagenes'].append({'src': nombre, 'ancho': int(w), 'alto': int(h), 'pie': pie, 'credito': CREDITO})
            n += 1
    for x in por.values():
        if not x['imagenes']:
            del x['imagenes']
    l2 = raw.decode('utf8').splitlines()[1]
    out = json.dumps(j, ensure_ascii=False, indent=len(l2) - len(l2.lstrip(' ')))
    if b'\r\n' in raw:
        out = out.replace('\n', '\r\n')
    open(p, 'wb').write(out.encode('utf8'))
    print(len(MAPA), 'esquemas;', n, 'inserciones;', sum(1 for x in por.values() if x.get('imagenes')), 'fichas con imagen')


if __name__ == '__main__':
    main()
