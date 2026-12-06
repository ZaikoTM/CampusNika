# -*- coding: utf-8 -*-
"""Capítulos de Harrison 21.ª ed. (español) que cubren los contenidos del programa de Cirugía, por unidad problema.
Numeración y páginas: se leen del propio PDF (pie de página «CAPÍTULO n: título … Page k / N»), no del índice del PDF (que tiene errores).
nivel: 1 = núcleo (cubre un tema del programa), 2 = complementario."""

# n.º de capítulo -> {unidad: nivel}, con la nota de por qué entra
CAPS = {
    # ---- UP1 · trauma de miembro superior
    375: ({'up1': 1}, 'Manguito rotador, tendinitis, bursitis, túnel carpiano y otros trastornos periarticulares'),
    446: ({'up1': 1}, 'Neuropatías periféricas: mononeuropatías (mediano, cubital, radial) y atrapamientos'),
    370: ({'up1': 2, 'up8': 1}, 'Estudio del paciente con trastornos articulares y musculoesqueléticos: semiología y estudios'),
    25: ({'up1': 2}, 'Parestesias e hipoestesia: orientar el déficit sensitivo por nervio o raíz'),
    17: ({'up1': 2, 'up8': 2}, 'Cervicalgia y dorsalgia: radiculopatías cervicales y lumbares'),
    # ---- UP2 · abdomen agudo
    15: ({'up2': 1, 'up6': 2}, 'Dolor abdominal: semiología del abdomen agudo'),
    331: ({'up2': 1}, 'Apendicitis aguda y peritonitis'),
    330: ({'up2': 1, 'up4': 2, 'up6': 2}, 'Obstrucción intestinal aguda (incluye hernias estranguladas y obstrucción colónica)'),
    348: ({'up2': 1, 'up5': 2}, 'Pancreatitis aguda y crónica'),
    346: ({'up2': 1, 'up5': 1}, 'Colelitiasis, colecistitis, coledocolitiasis y colangitis'),
    329: ({'up2': 2}, 'Insuficiencia vascular mesentérica (isquemia intestinal)'),
    324: ({'up2': 2}, 'Enfermedad ulcerosa péptica: perforación y hemorragia'),
    132: ({'up2': 2, 'up4': 2}, 'Infecciones y abscesos intraabdominales (diverticulitis, peritonitis secundaria)'),
    321: ({'up2': 2, 'up3': 2}, 'Estudio del paciente con enfermedades gastrointestinales'),
    # ---- UP3 · disfagia
    44: ({'up3': 1}, 'Disfagia: orofaríngea vs. esofágica y enfoque diagnóstico'),
    323: ({'up3': 1}, 'Enfermedades del esófago: acalasia, estenosis, ERGE, tumores'),
    80: ({'up3': 1}, 'Cánceres del tubo digestivo alto (esófago y estómago)'),
    322: ({'up3': 2, 'up4': 2}, 'Endoscopia gastrointestinal (VEDA, colonoscopia, pólipos) — capítulo muy largo, con atlas de imágenes'),
    # ---- UP4 · colorrectal
    328: ({'up4': 1}, 'Enfermedad diverticular y trastornos anorrectales comunes'),
    81: ({'up4': 1}, 'Cáncer colorrectal y de ano: factores de riesgo, estadificación'),
    326: ({'up4': 1}, 'Enfermedad inflamatoria intestinal'),
    70: ({'up4': 2}, 'Prevención y detección oportuna del cáncer (tamizaje colorrectal)'),
    48: ({'up4': 2}, 'Hemorragia de tubo digestivo'),
    # ---- UP5 · hepatobiliar
    49: ({'up5': 1}, 'Ictericia: diagnóstico diferencial'),
    82: ({'up5': 1}, 'Tumores del hígado y de las vías biliares'),
    338: ({'up5': 2}, 'Hiperbilirrubinemias'),
    83: ({'up5': 2}, 'Cáncer de páncreas'),
    336: ({'up5': 2}, 'Estudio del paciente con hepatopatía'),
    337: ({'up5': 2}, 'Valoración de la función hepática'),
    344: ({'up5': 2}, 'Cirrosis y sus complicaciones (hipertensión portal)'),
    # ---- UP6 · dolor inguinal
    66: ({'up6': 1, 'up7': 1}, 'Linfadenopatía y esplenomegalia: adenopatías inguinales y cervicales'),
    88: ({'up6': 1}, 'Cáncer testicular'),
    391: ({'up6': 2}, 'Enfermedades de los testículos y del aparato reproductor masculino'),
    135: ({'up6': 2, 'up11': 1}, 'Infecciones de vías urinarias, pielonefritis y prostatitis'),
    # ---- UP7 · tumoración cervical
    385: ({'up7': 1}, 'Nódulos tiroideos y cáncer de tiroides'),
    382: ({'up7': 1}, 'Trastornos de la glándula tiroides (bocio y estudio funcional)'),
    384: ({'up7': 2}, 'Hipertiroidismo y otras causas de tirotoxicosis'),
    77: ({'up7': 1}, 'Cáncer de cabeza y cuello (adenopatía cervical, tumoración)'),
    410: ({'up7': 2}, 'Trastornos de las paratiroides y homeostasis del calcio'),
    388: ({'up7': 2}, 'Neoplasias endocrinas múltiples (carcinoma medular de tiroides)'),
    # ---- UP8 · musculoesquelético de miembros inferiores
    411: ({'up8': 1}, 'Osteoporosis y riesgo de fractura'),
    371: ({'up8': 1}, 'Osteoartritis (coxartrosis y gonartrosis)'),
    26: ({'up8': 1}, 'Trastornos de la marcha, equilibrio y caídas'),
    131: ({'up8': 2}, 'Osteomielitis'),
    130: ({'up8': 2}, 'Artritis infecciosa'),
    412: ({'up8': 2}, 'Enfermedad de Paget y otras displasias óseas'),
    409: ({'up8': 2}, 'Metabolismo óseo y mineral en salud y enfermedad'),
    91: ({'up8': 2}, 'Sarcomas óseos y de tejidos blandos y metástasis óseas'),
    480: ({'up8': 2, 'up9': 2}, 'Valoración médica del paciente quirúrgico (riesgo perioperatorio)'),
    # ---- UP9 · enfermedad trauma
    303: ({'up9': 1}, 'Estudio del paciente con estado de choque (shock hemorrágico)'),
    300: ({'up9': 1}, 'Estudio del paciente con enfermedad crítica'),
    443: ({'up9': 1}, 'Conmoción y otras lesiones por traumatismo craneoencefálico'),
    28: ({'up9': 1}, 'Coma (incluye criterios de muerte encefálica)'),
    306: ({'up9': 2}, 'Colapso cardiovascular, paro cardíaco y muerte súbita (reanimación)'),
    272: ({'up9': 2}, 'Traumatismo cardíaco'),
    53: ({'up9': 2}, 'Alteraciones de líquidos y electrolitos (reposición en el traumatizado)'),
    113: ({'up9': 2}, 'Biología de la transfusión y tratamiento transfusional'),
    101: ({'up9': 2}, 'Anemia por hemorragia aguda'),
    302: ({'up9': 2}, 'Apoyo ventilatorio mecánico'),
    464: ({'up9': 2}, 'Hipotermia y lesiones periféricas por frío'),
    465: ({'up9': 2}, 'Enfermedades causadas por calor'),
    460: ({'up9': 2}, 'Mordedura de víboras venenosas y exposición a animales marinos'),
    # ---- UP10 · enfermedad vascular periférica
    281: ({'up10': 1}, 'Enfermedades arteriales de las extremidades (claudicación, isquemia crítica)'),
    282: ({'up10': 1}, 'Enfermedad venosa crónica y linfedema (várices, insuficiencia venosa)'),
    280: ({'up10': 2}, 'Enfermedades de la aorta (aneurismas)'),
    279: ({'up10': 2}, 'Trombosis venosa profunda y tromboembolia pulmonar'),
    405: ({'up10': 1}, 'Diabetes mellitus: complicaciones (pie diabético, macroangiopatía)'),
    238: ({'up10': 2}, 'Epidemiología de las enfermedades cardiovasculares (riesgo global)'),
    407: ({'up10': 2}, 'Trastornos del metabolismo de las lipoproteínas'),
    277: ({'up10': 2}, 'Hipertensión'),
    273: ({'up10': 2}, 'Cardiopatía isquémica (prevención secundaria)'),
    117: ({'up10': 2}, 'Trombosis arterial y venosa'),
    118: ({'up10': 2}, 'Antiagregantes plaquetarios, anticoagulantes y fibrinolíticos'),
    # ---- UP11 · obstrucción urinaria baja
    87: ({'up11': 1}, 'Enfermedades benignas y malignas de la próstata (HBP, cáncer de próstata)'),
    319: ({'up11': 1}, 'Obstrucción de vías urinarias'),
    86: ({'up11': 2}, 'Cáncer de vejiga y vías urinarias'),
    51: ({'up11': 2}, 'Cistitis intersticial / síndrome de dolor vesical'),
    399: ({'up11': 2}, 'Salud del varón (síntomas urinarios bajos y disfunción)'),
}

UNIDADES = {
    'up1': 'UP1 · Trauma de miembro superior',
    'up2': 'UP2 · Abdomen agudo',
    'up3': 'UP3 · Disfagia',
    'up4': 'UP4 · Enfermedad colorrectal',
    'up5': 'UP5 · Patología hepatobiliar',
    'up6': 'UP6 · Dolor inguinal',
    'up7': 'UP7 · Tumoración cervical',
    'up8': 'UP8 · Patología musculoesquelética de miembros inferiores',
    'up9': 'UP9 · Enfermedad trauma',
    'up10': 'UP10 · Enfermedad vascular periférica',
    'up11': 'UP11 · Obstrucción urinaria baja',
}

# ---- Ampliación (2.ª tanda): capítulos que quedaron afuera de la primera lista; se generan en la subcarpeta «Faltantes»
EXTRA = {
    45: ({'up3': 2, 'up2': 2}, 'Náusea, vómito y dispepsia'),
    50: ({'up5': 2, 'up2': 2}, 'Distensión abdominal y ascitis'),
    304: ({'up9': 2, 'up2': 2}, 'Septicemia y choque séptico'),
    301: ({'up9': 2}, 'Síndrome de insuficiencia respiratoria aguda'),
    345: ({'up9': 2, 'up5': 2}, 'Trasplante hepático (procuración y trasplante de órganos)'),
    313: ({'up9': 2}, 'Trasplante en el tratamiento de la insuficiencia renal (procuración de órganos)'),
    372: ({'up8': 2}, 'Gota y otras artropatías relacionadas con cristales'),
    363: ({'up10': 2}, 'Síndromes vasculíticos (enfermedad de Buerger y arteritis)'),
    383: ({'up7': 2}, 'Hipotiroidismo'),
    85: ({'up11': 2}, 'Carcinoma de células renales'),
    318: ({'up11': 2}, 'Nefrolitiasis (cólico renal y litiasis urinaria)'),
    13: ({'up1': 2}, 'Dolor: fisiopatología y tratamiento (incluye dolor regional complejo)'),
}
NUEVOS = set(EXTRA)
CAPS.update(EXTRA)

# ---- Reubicación según el programa de contenidos de cada unidad (revisión del 2026-12-02): solo entra un capítulo en una UP si trata un tema que figura en sus contenidos.
# n = núcleo (tema del programa) · c = complementario (contexto o diagnóstico diferencial directo del tema). Lo que no figura acá se descarta (no se enlaza).
ASIGNACION = {
    'up1': {1: [375, 446], 2: [480, 370, 25, 17, 13]},
    'up2': {1: [15, 331, 330], 2: [132, 329]},
    'up3': {1: [44, 323, 80, 324], 2: [322, 45, 48]},
    'up4': {1: [328, 81, 326], 2: [70, 322, 48, 329]},
    'up5': {1: [346, 49, 82, 348], 2: [338, 83, 336, 344]},
    'up6': {1: [], 2: []},
    'up7': {1: [385, 382, 66, 77], 2: [384]},
    'up8': {1: [411, 371, 26], 2: [370, 409]},
    'up9': {1: [303, 28, 443], 2: [300, 306, 272, 53, 113, 101, 464, 345, 313]},
    'up10': {1: [281, 282, 405], 2: [238, 407, 277, 273, 280, 279, 118]},
    'up11': {1: [87, 319, 86, 85, 318, 88, 391], 2: [135, 399]},
}
_notas = {n: v[1] for n, v in CAPS.items()}
CAPS.clear()
for _up, _d in ASIGNACION.items():
    for _niv, _lista in _d.items():
        for _n in _lista:
            CAPS.setdefault(_n, ({}, _notas[_n]))[0][_up] = _niv
