# -*- coding: utf-8 -*-
"""Enlaza flashcards a los capitulos y lecturas de la sala de Cirugia que no tienen `fichas` (data/cirugia.json).
Reglas por palabras del titulo. Idempotente: no toca lo ya enlazado. Uso: python tools/cirugia/enlazar_sala.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def R(pat, ids):
    return (pat, ids.split())


# por unidad: (patron sobre el titulo, fichas sin el prefijo cx-). Se suman todas las reglas que coinciden.
REGLAS = {
    1: [R(r'Simulaci|toma de decisiones', 'cirugia-minima-invasion-tecnologia evaluacion-preoperatoria'), R(r'Evaluaci.n preoperatoria|Aspectos m.dicos', 'evaluacion-preoperatoria'),
        R(r'[Ss]utura', 'suturas-materiales-nudos'), R(r'h.mero|humeral|[Cc]odo|del brazo', 'fracturas-humero-codo'), R(r'partes blandas', 'luxacion-glenohumeral herida-mano-tendones-nervios-vasos'), R(r'Infecci.n (del sitio|en cirug)|Infecciones quir', 'isq-paquete profilaxis-antibiotica infecciones-piel-forunculo-antrax infecciones-severas-partes-blandas'),
        R(r'transmisi.n de enfermedades|Bioseguridad|Seguridad del paciente', 'asepsia-bioseguridad asepsia-higiene-manos'), R(r'laparosc|m.nima invasi', 'cirugia-minima-invasion-tecnologia'),
        R(r'Nutrici|nutricional', 'soporte-nutricional-quirurgico'), R(r'Respuesta (a la|sist.mica)', 'sepsis-respuesta-lesion'), R(r'l.quidos|hidroelectrol|Vigilancia fisiol', 'postoperatorio'),
        R(r'Hemostasia', 'evaluacion-preoperatoria postoperatorio'), R(r'Anestes', 'anestesia-tipos-riesgo anestesia-neuroaxial-general'), R(r'Dolor', 'postoperatorio'),
        R(r'Heridas y cicatriz|Cicatrizaci', 'herida-aguda cicatrizacion'), R(r'medicolegal', 'consentimiento-bioetica'),
        R(r'Trauma de los miembros|Cirug.a ortop', 'fracturas-generalidades fracturas-expuestas'), R(r'mano y mu.eca|Patolog.a de mu.eca|Lesiones de la mano|Traumatolog.a de la mano|de la mano$|tendinosas de la mano|t.nel carpiano', 'herida-mano-tendones-nervios-vasos'),
        R(r'Fracturas \(1\.1|Fracturas: generalidades|Generalidades de traumatolog|Tratamiento de las fracturas|Complicaciones alejadas', 'fracturas-generalidades fracturas-tratamiento-osteosintesis'),
        R(r'miembro superior \(1\.5\)', 'fractura-clavicula fractura-radio-distal fractura-escafoides'), R(r'Luxaciones|Lesiones articulares', 'luxacion-glenohumeral'),
        R(r'Luxaci.n del hombro|hombro', 'luxacion-glenohumeral'), R(r'clav.cula|cintura escapular|Fracturas y luxaciones del hombro', 'fractura-clavicula'),
        R(r'radio y c.bito|de la mu.eca|antebrazo', 'fractura-radio-distal'), R(r'de la mu.eca|Fracturas y luxaciones de la mano|Patolog.a de mu.eca', 'fractura-escafoides'),
        R(r'Sistema nervioso perif|nerviosas traum|nervios perif|Neuropat|Parestesias', 'nomenclatura-lesiones-tejidos herida-mano-tendones-nervios-vasos'),
        R(r'Conceptos b.sicos|Definiciones, generalidades|Lesiones de tejidos|traum.ticas fundamentales|Biolog.a del tejido', 'nomenclatura-lesiones-tejidos'),
        R(r'Semiolog.a|Diagn.stico por im|Radiolog.a|Im.genes complement|Estudio de los trastornos articulares', 'imagenes-musculoesqueleticas'),
        R(r'expuestas', 'fracturas-expuestas'), R(r'Enyesados|Tracci.n continua|Tipos de inmovili', 'inmovilizaciones-yeso'), R(r'Fijaci.n externa|Biomateriales|Osteos.ntesis|Procedimientos quir.rgicos', 'fracturas-tratamiento-osteosintesis'),
        R(r'Amputaciones', 'amputaciones-munon'), R(r'compresivos|compartimental', 'sindrome-compartimental'), R(r'Cervic', 'cervicobraquialgia-radiculopatia')],
    2: [R(r'ecograf.a|Dolor abdominal|Abdomen agudo', 'abdomen-agudo-enfoque'), R(r'obstructivos|Obstrucci.n intestinal|Intestino delgado', 'obstruccion-intestinal'),
        R(r'ap.ndice|Ap.ndice|Apendicitis', 'apendicitis-aguda dolor-fosa-iliaca-derecha'), R(r'Peritoneo|peritonitis|intraabdominales|peritoneo', 'peritonitis-aguda colecciones-abdominales'),
        R(r'[Pp]ancreatitis|p.ncreas', 'pancreatitis-aguda'), R(r'ulcerosa p.ptica|est.mago y del duodeno', 'ulcera-peptica-complicada'), R(r'mesent.rica', 'isquemia-colonica abdomen-agudo-enfoque')],
    3: [R(r'Hemorragia digestiva', 'hemorragia-digestiva-alta'), R(r'es.fago|Es.fago|Disfagia|Endoscopia', 'disfagia'), R(r'motores|Acalasia', 'acalasia'), R(r'Zenker', 'diverticulo-zenker'),
        R(r'[Rr]eflujo|Barrett|Enfermedades del es.fago', 'erge-barrett'), R(r'hiatal|diafragm|Diafragma', 'hernia-hiatal'), R(r'corrosivas', 'disfagia'),
        R(r'C.ncer de es.fago|c.ncer de es.fago|tubo digestivo alto', 'cancer-esofago'), R(r'uni.n esofagog|tubo digestivo alto', 'cancer-union-esofagogastrica'),
        R(r'[UuÚ]lcera|dispepsia|Est.mago|est.mago y duodeno', 'ulcera-peptica-hp ulcera-peptica-complicada'), R(r'gastrectom', 'sindromes-posgastrectomia estomago-operado-complicaciones'),
        R(r'Tumores benignos del est', 'tumores-gastricos-benignos-gist polipos-gastricos'), R(r'Carcinoma g.strico|tubo digestivo alto|^.{0,12}Est.mago', 'cancer-gastrico')],
    4: [R(r'Incontinencia', 'prolapso-rectal'), R(r'[Hh]emorragia (digestiva|de tubo|gastrointestinal)|Ectasias', 'hemorragia-digestiva-baja'), R(r'[Cc]olostom', 'ostomias'),
        R(r'[Dd]iverticular', 'diverticulitis'), R(r'Lynch|poliposis|Pesquisa|detecci.n oportuna|Tumores del intestino|Endoscopia', 'polipos-poliposis'),
        R(r'Pesquisa|Carcinoma colorrectal|tubo digestivo bajo|Tumores del intestino|detecci.n oportuna|Anatom.a quir.rgica del colon|Colon, recto', 'cancer-colorrectal'),
        R(r'Isquemia col', 'isquemia-colonica'), R(r'Megacolon|Otras enfermedades intestinales', 'megacolon-fecaloma volvulo-sigmoides'), R(r'ulcerosa|Crohn|[Ii]nflamatoria', 'colitis-ulcerosa-crohn'),
        R(r'Traumatismos (de colon|anorrectales)', 'trauma-colon-recto'), R(r'recto: estudio|Colon y recto|Colon, recto', 'cancer-recto'), R(r'Fisura|anorrectales comunes|Ano ·|recto y ano', 'fisura-anal'),
        R(r'f.stulas perianales|Ano ·|anorrectales comunes', 'absceso-fistula-anal'), R(r'hemorroidal|Ano ·|anorrectales comunes|recto y ano', 'hemorroides'), R(r'sacrocox', 'quiste-sacrococcigeo'),
        R(r'Prolapso', 'prolapso-rectal'), R(r'Ano ·', 'cancer-ano criptitis-papilitis-cuerpos-extranos')],
    5: [R(r'Anatom.a (quir.rgica del h.gado|hep.tica)|H.gado ·|hepatopat', 'tumores-hepaticos'), R(r'neuroendocrinos', 'tumores-quisticos-pancreas'), R(r'Abscesos hep', 'absceso-hepatico'),
        R(r'benignos s.lidos|Quistes hep|Tumores del h', 'tumores-hepaticos-benignos'), R(r'Carcinoma hepatocelular|[Mm]et.stasis hep|Tumores del h', 'hepatocarcinoma tumores-hepaticos'), R(r'Hidatidosis', 'hidatidosis-hepatica'),
        R(r'Hipertensi.n portal', 'tumores-hepaticos'), R(r'v.as biliares|V.as biliares|sistema biliar|ves.cula biliar y', 'litiasis-biliar-colico ictericia-obstructiva'), R(r'Litiasis|ves.cula biliar y', 'litiasis-biliar-colico colecistitis-aguda'),
        R(r'Colecistitis', 'colecistitis-aguda'), R(r'Colangitis aguda|coledoci', 'coledocolitiasis-colangitis'), R(r'Colangitis cr', 'colangitis-esclerosante-primaria'), R(r'C.ncer de la ves|Tumores del h.gado y v', 'cancer-vesicula'),
        R(r'Klatskin|Tumores del h.gado y v', 'cancer-via-biliar'), R(r'Pancreatitis aguda|Complicaciones locales|P.ncreas', 'pancreatitis-aguda'), R(r'Pancreatitis cr', 'pancreatitis-cronica'), R(r'qu.sticas', 'tumores-quisticos-pancreas'),
        R(r'del p.ncreas', 'pancreatitis-aguda cancer-pancreas'), R(r'periampulares|Carcinoma pancre|C.ncer de p.ncreas|P.ncreas ·', 'cancer-pancreas'), R(r'duodenopancre', 'trauma-duodenopancreatico trauma-hepatico-hemobilia'), R(r'[Ii]cteri|Hiperbilirrubin', 'ictericia-obstructiva')],
    6: [R(r'Di.stasis', 'hernia-umbilical-epigastrica'), R(r'paredes anterolaterales|[Pp]ared abdominal|Hernias inguinales|inguinocrurales|Lichtenstein|inguinal laparosc', 'hernia-inguinal hernia-crural'),
        R(r'l.nea media', 'hernia-umbilical-epigastrica'), R(r'poco frecuentes', 'hernias-infrecuentes'), R(r'Eventraci|eventraciones', 'eventracion-evisceracion'), R(r'Linfadenopat|Linfomas|Abdomen agudo', 'dolor-inguinal-diferencial'),
        R(r'testicular|test.culos', 'trauma-escrotal-orquitis'), R(r'Obstrucci.n intestinal', 'hernia-complicada')],
    7: [R(r'Estr.s|Desgaste', 'estres-laboral-burnout'), R(r'[Tt]iroid', 'nodulo-tiroideo patologia-benigna-tiroides'), R(r'N.dulos tiroideos|Tiroides', 'cancer-diferenciado-tiroides'), R(r'aratiroides', 'hiperparatiroidismo'),
        R(r'salivales', 'glandulas-salivales'), R(r'aerodigestivo|Quistes y f.stulas|cabeza y el cuello|Linfadenopat|Linfomas|cabeza y cuello', 'masa-cervical niveles-ganglionares-cuello'), R(r'Tr.quea', 'traqueostomia via-aerea-dificil')],
    9: [R(r'equipo de reanimaci|Sistemas de trauma|Triaje|Traslado|Atenci.n inicial|Politraumatismos|primeros auxilios', 'trauma-evaluacion-primaria trauma-cinematica'), R(r'v.a a.rea', 'via-aerea-dificil'),
        R(r'respiraci.n|tor.cic', 'trauma-torax neumotorax-derrame-pleural'), R(r'neurol.gic|encefalocrane|craneoencef|Coma|raquimedular', 'traumatismo-encefalocraneano'), R(r'raquimedular', 'restriccion-espinal'),
        R(r'Exposici|[Qq]uemad|incendios|fr.o|agentes espec', 'quemaduras'), R(r'musculoesquel|miembros|compartimental|compresivos', 'fracturas-expuestas sindrome-compartimental'),
        R(r'malas noticias|Bio.tica|.tica, cuidados', 'donacion-comunicacion-equipo consentimiento-bioetica'), R(r'Respuesta a la lesi', 'sepsis-respuesta-lesion'), R(r'maxilofacial', 'trauma-evaluacion-primaria via-aerea-dificil'),
        R(r'abdominal', 'trauma-abdominal trauma-hepatico-hemobilia'), R(r'[Ss]hock|Choque|choque|Hemostasia|hemorragia|transfusi|Colapso|L.quidos|l.quidos|enfermedad cr.tica|enfermo cr.tico', 'shock-hemorragico'),
        R(r'Traumatismos ·|Traumatismo cardiaco', 'trauma-evaluacion-primaria trauma-torax'), R(r'paro card', 'reanimacion-cardiopulmonar'), R(r'rocuraci|[Tt]rasplante', 'trasplante-rechazo-seguimiento'),
        R(r'rocuraci', 'procuracion-muerte-encefalica donacion-comunicacion-equipo'), R(r'[Pp]elvi', 'fractura-pelvis-acetabulo'), R(r'Fracturas \(1\.1|Fracturas: generalidades', 'fracturas-generalidades'),
        R(r'expuestas', 'fracturas-expuestas'), R(r'arteriales de los miembros', 'isquemia-arterial-aguda'), R(r'medicolegal', 'consentimiento-bioetica')],
    10: [R(r'Arterias|arteriales de las extremidades|Enfermedades arteriales|vascular', 'eami-claudicacion isquemia-arterial-aguda'), R(r'Venas|venosa|Linf', 'insuficiencia-venosa-varices'), R(r'[Tt]rombosis|Antiagregantes|Enfermedad venosa', 'trombosis-venosa-profunda'),
         R(r'[Aa]neurisma|aorta', 'aneurisma-aorta-abdominal aneurisma-aorta-toracica-diseccion'), R(r'traum.ticas arteriales', 'isquemia-arterial-aguda'), R(r'[Dd]iabetes', 'pie-diabetico'),
         R(r'cardiovascul|isqu.mica|Hipertensi|lipoprote', 'eami-claudicacion enfermedad-carotidea'), R(r'funcionales', 'raynaud-buerger')],
    11: [R(r'Urolog.a ·|S.ntomas|Exploraci.n f.sica|Semiolog.a|Salud del var', 'hpb-obstruccion-urinaria-baja'), R(r'Embriolog', 'hipospadias criptorquidia-teste-no-descendido'), R(r'laboratorio|Radiolog|imagenol', 'obstruccion-urinaria-alta-baja'),
         R(r'Reflujo|ur.ter|Obstrucci.n de v|renales', 'obstruccion-urinaria-alta-baja'), R(r'[Ii]nfecciones', 'itu-cistitis-pielonefritis'), R(r'Urolitiasis', 'litiasis-urinaria-colico-renal'),
         R(r'Neoplasias prost|de la pr.stata', 'cancer-prostata-diagnostico cancer-prostata-riesgo-tratamiento hpb-obstruccion-urinaria-baja'), R(r'Derivaci.n urinaria', 'derivaciones-urinarias'),
         R(r'reemplazo renal', 'accesos-vasculares-hemodialisis'), R(r'vejiga, pr.stata', 'retencion-aguda-orina hpb-obstruccion-urinaria-baja'), R(r'inter.s en medicina', 'itu-cistitis-pielonefritis obstruccion-urinaria-alta-baja')],
}


def main():
    p = os.path.join(ROOT, 'data/cirugia.json')
    raw = open(p, 'rb').read().decode('utf8')
    antes = json.loads(raw)
    ids = {x['id'] for x in json.load(open(os.path.join(ROOT, 'data/flashcards_cirugia.json'), encoding='utf8'))['patologias']}
    nl = '\r\n' if '\r\n' in raw else '\n'
    total, resumen = 0, []
    for n, reglas in sorted(REGLAS.items()):
        mats = antes['units'][n - 1]['materiales']
        sin = []
        hechos = 0
        for m in mats:
            t = m.get('title', '')
            es = (t.startswith('📖 Cap') or m.get('obligatorio')) and not m.get('fichas')
            if not es:
                continue
            f = list(dict.fromkeys('cx-' + x for rx, v in reglas if re.search(rx, t) for x in v))[:6]
            if not f:
                sin.append(t)
                continue
            assert all(x in ids for x in f), [x for x in f if x not in ids]
            ini = raw.index('"id": "up%d"' % n)
            fin = raw.index('"id": "up%d"' % (n + 1)) if n < 11 else len(raw)
            for mm in re.finditer(re.escape('"title": ' + json.dumps(t, ensure_ascii=False)), raw[ini:fin]):
                pos = ini + mm.start()
                a, b = raw.rfind('{', 0, pos), raw.index('}', pos)
                obj = json.loads(raw[a:b + 1])
                if obj.get('fichas'):
                    continue
                cuerpo = raw[a:b].rstrip()
                cola = raw[a + len(cuerpo):b]
                ind = re.search(r'\n( +)"title"', cuerpo).group(1)
                bloque = ',' + nl + ind + '"fichas": [' + nl + (',' + nl).join(ind + '  ' + json.dumps(x) for x in f) + nl + ind + ']'
                raw = raw[:a] + cuerpo + bloque + cola + raw[b:]
                hechos += 1
                break
        total += hechos
        resumen.append((n, hechos, sin))
    despues = json.loads(raw)
    for u, v in zip(antes['units'], despues['units']):
        assert len(u['materiales']) == len(v['materiales'])
        for a, b in zip(u['materiales'], v['materiales']):
            assert {k: x for k, x in a.items() if k != 'fichas'} == {k: x for k, x in b.items() if k != 'fichas'}
    open(p, 'wb').write(raw.encode('utf8'))
    for n, h, sin in resumen:
        print('UP%d: %d enlazados, %d sin ficha' % (n, h, len(sin)), [s[2:60] for s in sin][:8])
    print('total', total)


if __name__ == '__main__':
    main()
