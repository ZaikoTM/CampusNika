# -*- coding: utf-8 -*-
"""Fichas de estadificacion TNM de los canceres del programa de Cirugia (campo `tnm`).
Categorias y estadios: AJCC Cancer Staging Manual, 8.a ed. (2017), segun los reproduce el PDQ del National Cancer Institute.
Huesos: sistema de Enneking (Manual CTO 11.a ed.)."""

NUEVAS = []
UNI = {
    'cx2': 'UP2 · Abdomen agudo', 'cx3': 'UP3 · Disfagia y patología esofagogástrica', 'cx4': 'UP4 · Enfermedad colorrectal y anorrectal',
    'cx5': 'UP5 · Patología hepatobiliar y pancreática', 'cx7': 'UP7 · Tumoración cervical', 'cx8': 'UP8 · Ortopedia y traumatología de miembros inferiores',
    'cx11': 'UP11 · Obstrucción urinaria baja y urología'}
PDQ = 'https://www.cancer.gov/types/'
CLAS = ('Prefijos: c clínico (antes de tratar), p anatomopatológico (pieza operatoria), y después de neoadyuvancia, r recurrencia. '
        'La AJCC está publicando una versión 9 tumor por tumor: confirmá cuál usa el informe.')


def B(titulo, *pasos):
    return {'titulo': titulo, 'pasos': [{'etiqueta': e, 'texto': t} for e, t in pasos]}


def ficha(pid, up, titulo, alias, definicion, como, T, N, M, estadios, conducta, organo, url, extra=None, fuente=None, bloques=None):
    tnm = bloques or [B('T · tumor primario', *T), B('N · ganglios regionales', *N), B('M · metástasis', *M), B('Estadios', *estadios)]
    if extra:
        tnm += extra
    f = fuente or {
        'guia': 'AJCC Cancer Staging Manual, 8.ª ed. (2017): %s' % organo,
        'sociedad': 'AJCC / PDQ, National Cancer Institute',
        'anio': '2017', 'archivo': PDQ + url, 'url': PDQ + url, 'tipo': 'guia', 'nota': CLAS}
    NUEVAS.append({
        'id': pid, 'area': 'cirugia', 'titulo': titulo, 'alias': alias + ['tnm', 'estadificacion'], 'up': [up], 'unidad': UNI[up], 'estado': 'guia',
        'definicion': definicion, 'diagnostico': como, 'tnm': tnm,
        'tratamiento': [B('Para qué sirve en la conducta', *conducta)], 'fuente': f})


M01 = [('M0', 'Sin metástasis a distancia.'), ('M1', 'Con metástasis a distancia.')]

ficha('cx-tnm-apendice-neuroendocrino', 'cx2', 'TNM: tumor neuroendocrino del apéndice', ['tumor carcinoide apendicular', 'tnm apendice'],
      'Estadificación AJCC 8.ª del tumor neuroendocrino bien diferenciado del apéndice, casi siempre un hallazgo en la pieza de apendicectomía. No sirve para el adenocarcinoma apendicular.',
      ['T: tamaño e invasión de la subserosa o del mesoapéndice en la anatomía patológica.', 'N y M: imágenes (TC o resonancia) cuando el tamaño o la histología lo justifican.'],
      [('T1', 'Tumor de 2 cm o menos.'), ('T2', 'Más de 2 y hasta 4 cm.'), ('T3', 'Más de 4 cm, o invade la subserosa o el mesoapéndice.'), ('T4', 'Perfora el peritoneo o invade órganos vecinos.')],
      [('N0', 'Sin ganglios regionales.'), ('N1', 'Con metástasis ganglionar regional.')], M01,
      [('I', 'T1 N0 M0.'), ('II', 'T2 o T3 N0 M0.'), ('III', 'T4 N0 M0, o cualquier T con N1.'), ('IV', 'Cualquier T, cualquier N, M1.')],
      [('Tamaño', 'Los tumores pequeños y confinados suelen resolverse con la apendicectomía; por encima de 2 cm se indica hemicolectomía derecha.')],
      'tumores neuroendocrinos del apéndice', 'gi-neuroendocrine-tumors/hp/gi-neuroendocrine-treatment-pdq')

ficha('cx-tnm-esofago', 'cx3', 'TNM: cáncer de esófago', ['tnm esofago', 'estadio cancer de esofago'],
      'Estadificación AJCC 8.ª del carcinoma de esófago y de la unión esofagogástrica que se estadifica como esófago.',
      ['T: ecoendoscopia (profundidad) y TC para descartar invasión de estructuras vecinas.', 'N: ecoendoscopia con punción, TC y PET-TC.', 'M: TC y PET-TC; laparoscopia en tumores de la unión localmente avanzados.'],
      [('Tis', 'Displasia de alto grado.'), ('T1', 'T1a: lámina propia o muscular de la mucosa. T1b: submucosa.'), ('T2', 'Muscular propia.'), ('T3', 'Adventicia.'),
       ('T4a', 'Pleura, pericardio, vena ácigos, diafragma o peritoneo (resecables).'), ('T4b', 'Aorta, cuerpo vertebral o vía aérea (irresecable).')],
      [('N0', 'Sin ganglios.'), ('N1', '1 a 2 ganglios regionales.'), ('N2', '3 a 6.'), ('N3', '7 o más.')], M01,
      [('0 a II', 'En los estadios iniciales además pesan la histología (escamoso o adenocarcinoma), el grado y, en el escamoso, la localización.'),
       ('IIIA', 'T1 N2, o T2 N1.'), ('IIIB', 'T2 N2, T3 N1-N2, o T4a N0-N1.'), ('IVA', 'T4a N2, T4b N0-N2, o cualquier T con N3.'), ('IVB', 'M1.')],
      [('Local', 'Tis y T1a: resección endoscópica; T1b a T2 N0: esofagectomía en general.'), ('Localmente avanzado', 'T3 o N+: tratamiento multimodal (neoadyuvancia y cirugía).'), ('Irresecable o M1', 'T4b o metástasis: quimiorradioterapia, tratamiento sistémico y paliación.')],
      'esófago y unión esofagogástrica', 'esophageal/hp/esophageal-treatment-pdq')

ficha('cx-tnm-estomago', 'cx3', 'TNM: cáncer gástrico', ['tnm estomago', 'estadio cancer gastrico'],
      'Estadificación AJCC 8.ª del adenocarcinoma gástrico (estadio patológico).',
      ['T: ecoendoscopia y TC.', 'N: TC; el estadio patológico exige examinar al menos 16 ganglios.', 'M: TC de tórax, abdomen y pelvis; laparoscopia con citología peritoneal en tumores avanzados.'],
      [('Tis', 'Intraepitelial sin invadir la lámina propia (displasia de alto grado).'), ('T1', 'T1a: lámina propia o muscular de la mucosa. T1b: submucosa.'), ('T2', 'Muscular propia.'), ('T3', 'Subserosa, sin perforar el peritoneo visceral.'), ('T4a', 'Perfora la serosa.'), ('T4b', 'Invade órganos vecinos.')],
      [('N0', 'Sin ganglios.'), ('N1', '1 a 2.'), ('N2', '3 a 6.'), ('N3a', '7 a 15.'), ('N3b', '16 o más.')], M01,
      [('0', 'Tis N0.'), ('IA', 'T1 N0.'), ('IB', 'T1 N1, o T2 N0.'), ('IIA', 'T1 N2, T2 N1, o T3 N0.'), ('IIB', 'T1 N3a, T2 N2, T3 N1, o T4a N0.'),
       ('IIIA', 'T2 N3a, T3 N2, T4a N1-N2, o T4b N0.'), ('IIIB', 'T1-T2 N3b, T3-T4a N3a, o T4b N1-N2.'), ('IIIC', 'T3-T4a N3b, o T4b N3a-N3b.'), ('IV', 'M1 (la citología peritoneal positiva cuenta como M1).')],
      [('Temprano', 'T1 (cualquier N): en T1a sin riesgo ganglionar, resección endoscópica; el resto, gastrectomía.'), ('Avanzado resecable', 'T2 o más, o N+: cirugía radical R0 con linfadenectomía y quimioterapia perioperatoria.'), ('M1', 'Tratamiento sistémico y paliación.')],
      'estómago', 'stomach/hp/stomach-treatment-pdq')

ficha('cx-tnm-colorrectal', 'cx4', 'TNM: cáncer de colon y recto', ['tnm colon', 'tnm recto', 'estadio cancer colorrectal', 'dukes'],
      'Estadificación AJCC 8.ª, común a colon y recto.',
      ['T: anatomía patológica; en recto, resonancia de pelvis y ecografía endoanal.', 'N: TC o resonancia; el estadio patológico exige al menos 12 ganglios.', 'M: TC de tórax, abdomen y pelvis; CEA basal.'],
      [('Tis', 'Intramucoso: lámina propia, sin atravesar la muscular de la mucosa.'), ('T1', 'Submucosa.'), ('T2', 'Muscular propia.'), ('T3', 'Atraviesa la muscular propia hasta los tejidos pericolorrectales.'), ('T4a', 'Atraviesa el peritoneo visceral.'), ('T4b', 'Invade o se adhiere a órganos o estructuras vecinas.')],
      [('N1', 'N1a: 1 ganglio. N1b: 2 a 3. N1c: depósitos tumorales sin ganglios positivos.'), ('N2', 'N2a: 4 a 6. N2b: 7 o más.')],
      [('M1a', 'Un solo órgano o sitio, sin peritoneo.'), ('M1b', 'Dos o más órganos o sitios, sin peritoneo.'), ('M1c', 'Metástasis peritoneal, sola o con otras.')],
      [('0 y I', '0: Tis N0. I: T1-T2 N0.'), ('II', 'IIA: T3 N0. IIB: T4a N0. IIC: T4b N0.'), ('IIIA', 'T1-T2 N1/N1c, o T1 N2a.'), ('IIIB', 'T3-T4a N1/N1c, T2-T3 N2a, o T1-T2 N2b.'),
       ('IIIC', 'T4a N2a, T3-T4a N2b, o T4b N1-N2.'), ('IV', 'IVA: M1a. IVB: M1b. IVC: M1c.')],
      [('Colon', 'Estadio III: adyuvancia; estadio II de alto riesgo (como T4): considerarla.'), ('Recto', 'T3-T4 o N+: neoadyuvancia según el riesgo y escisión total del mesorrecto.'), ('Estadio IV', 'Resección de metástasis en casos seleccionados y tratamiento sistémico.')],
      'colon y recto', 'colorectal/hp/colon-treatment-pdq')

ficha('cx-tnm-ano', 'cx4', 'TNM: cáncer del conducto anal', ['tnm ano', 'estadio cancer de ano'],
      'Estadificación AJCC 8.ª del carcinoma anal. En el T manda el tamaño, no la profundidad.',
      ['T: tacto rectal, anoscopia y resonancia de pelvis (tamaño en centímetros).', 'N: resonancia, PET-TC y punción de adenopatías inguinales sospechosas.', 'M: TC de tórax y abdomen o PET-TC.'],
      [('Tis', 'Lesión intraepitelial de alto grado.'), ('T1', '2 cm o menos.'), ('T2', 'Más de 2 y hasta 5 cm.'), ('T3', 'Más de 5 cm.'), ('T4', 'Cualquier tamaño que invade vagina, uretra o vejiga.')],
      [('N1a', 'Ganglios inguinales, mesorrectales o ilíacos internos.'), ('N1b', 'Ilíacos externos.'), ('N1c', 'Ilíacos externos más los de N1a.')], M01,
      [('0 y I', '0: Tis. I: T1 N0.'), ('II', 'IIA: T2 N0. IIB: T3 N0.'), ('IIIA', 'T1-T2 N1.'), ('IIIB', 'T4 N0.'), ('IIIC', 'T3-T4 N1.'), ('IV', 'M1.')],
      [('I a III', 'Quimiorradioterapia (esquema tipo Nigro) con intención curativa; la amputación abdominoperineal queda para el rescate.'), ('IV', 'Tratamiento sistémico.')],
      'ano', 'anal/hp/anal-treatment-pdq')

ficha('cx-tnm-hepatocarcinoma', 'cx5', 'TNM: hepatocarcinoma', ['tnm higado', 'estadio hepatocarcinoma', 'bclc'],
      'Estadificación AJCC 8.ª del carcinoma hepatocelular. Para decidir el tratamiento se usa el BCLC, que suma función hepática y estado general.',
      ['T: TC o resonancia dinámica (número, tamaño e invasión vascular).', 'N y M: TC de tórax, abdomen y pelvis; centellograma óseo si hay síntomas.'],
      [('T1a', 'Único de 2 cm o menos.'), ('T1b', 'Único mayor de 2 cm sin invasión vascular.'), ('T2', 'Único mayor de 2 cm con invasión vascular, o múltiples ninguno mayor de 5 cm.'), ('T3', 'Múltiples y al menos uno mayor de 5 cm.'),
       ('T4', 'Invade una rama principal de la porta o de las venas hepáticas, invade órganos vecinos (salvo vesícula) o perfora el peritoneo visceral.')],
      [('N0', 'Sin ganglios.'), ('N1', 'Ganglios regionales.')], M01,
      [('IA y IB', 'IA: T1a N0. IB: T1b N0.'), ('II', 'T2 N0.'), ('III', 'IIIA: T3 N0. IIIB: T4 N0.'), ('IV', 'IVA: cualquier T con N1. IVB: M1.')],
      [('BCLC', 'El TNM describe el pronóstico anatómico; la conducta (resección, trasplante, ablación, TACE o sistémico) sale del BCLC y del Child-Pugh.')],
      'hígado', 'liver/hp/adult-liver-treatment-pdq')

ficha('cx-tnm-vesicula', 'cx5', 'TNM: cáncer de vesícula biliar', ['tnm vesicula', 'estadio cancer de vesicula'],
      'Estadificación AJCC 8.ª del carcinoma de vesícula. Muchas veces el T se conoce en la pieza de una colecistectomía hecha por litiasis.',
      ['T: anatomía patológica de la pieza; TC o resonancia si el tumor se ve antes de operar.', 'N y M: TC de tórax, abdomen y pelvis; laparoscopia de estadificación.'],
      [('Tis', 'In situ.'), ('T1', 'T1a: lámina propia. T1b: capa muscular.'), ('T2a', 'Tejido perimuscular del lado peritoneal, sin atravesar la serosa.'), ('T2b', 'Tejido perimuscular del lado hepático, sin extenderse al hígado.'),
       ('T3', 'Perfora la serosa y/o invade el hígado y/o un órgano vecino.'), ('T4', 'Invade la porta principal, la arteria hepática o dos o más órganos extrahepáticos.')],
      [('N0', 'Sin ganglios.'), ('N1', '1 a 3 ganglios.'), ('N2', '4 o más.')], M01,
      [('0 y I', '0: Tis N0. I: T1 N0.'), ('II', 'IIA: T2a N0. IIB: T2b N0.'), ('III', 'IIIA: T3 N0. IIIB: T1-T3 N1.'), ('IV', 'IVA: T4 N0-N1. IVB: cualquier T con N2, o M1.')],
      [('T1a', 'La colecistectomía con márgenes libres suele bastar.'), ('T1b a T3', 'Reoperación oncológica: resección hepática del lecho y linfadenectomía.'), ('Estadio IV', 'Tratamiento sistémico y drenaje biliar paliativo.')],
      'vesícula biliar', 'gallbladder/hp/gallbladder-treatment-pdq')

URLBIL = 'liver/hp/bile-duct-treatment-pdq'
ficha('cx-tnm-colangio-intrahepatico', 'cx5', 'TNM: colangiocarcinoma intrahepático', ['tnm via biliar', 'colangiocarcinoma periferico'],
      'Estadificación AJCC 8.ª del colangiocarcinoma intrahepático.',
      ['T: TC y resonancia con colangiorresonancia (tamaño, número, invasión vascular).', 'N y M: TC de tórax, abdomen y pelvis; laparoscopia de estadificación.'],
      [('Tis', 'Tumor intraductal.'), ('T1a', 'Único de 5 cm o menos sin invasión vascular.'), ('T1b', 'Único mayor de 5 cm sin invasión vascular.'), ('T2', 'Único con invasión vascular intrahepática, o múltiples.'), ('T3', 'Perfora el peritoneo visceral.'), ('T4', 'Invade estructuras extrahepáticas locales.')],
      [('N0', 'Sin ganglios.'), ('N1', 'Ganglios regionales.')], M01,
      [('0', 'Tis N0.'), ('I y II', 'IA: T1a N0. IB: T1b N0. II: T2 N0.'), ('III', 'IIIA: T3 N0. IIIB: T4 N0, o cualquier T con N1.'), ('IV', 'M1.')],
      [('Resecable', 'Hepatectomía con márgenes libres y linfadenectomía.'), ('Irresecable o M1', 'Tratamiento sistémico.')],
      'vía biliar intrahepática', URLBIL)

ficha('cx-tnm-colangio-perihiliar', 'cx5', 'TNM: colangiocarcinoma perihiliar (Klatskin)', ['tnm klatskin', 'tnm via biliar', 'colangiocarcinoma hiliar'],
      'Estadificación AJCC 8.ª del colangiocarcinoma perihiliar. Bismuth-Corlette describe la extensión por los conductos; el TNM, la invasión y la diseminación.',
      ['T: colangiorresonancia y TC trifásica (conductos, porta y arteria hepática).', 'N y M: TC de tórax, abdomen y pelvis; laparoscopia de estadificación.'],
      [('T1', 'Confinado al conducto, hasta la capa muscular o fibrosa.'), ('T2a', 'Atraviesa la pared e invade la grasa.'), ('T2b', 'Invade el parénquima hepático.'), ('T3', 'Invade una rama unilateral de la porta o de la arteria hepática.'),
       ('T4', 'Porta principal o sus dos ramas, arteria hepática común, o radicales biliares de segundo orden de un lado con compromiso vascular del otro.')],
      [('N0', 'Sin ganglios.'), ('N1', '1 a 3 ganglios.'), ('N2', '4 o más.')], M01,
      [('I y II', 'I: T1 N0. II: T2a-T2b N0.'), ('III', 'IIIA: T3 N0. IIIB: T4 N0. IIIC: cualquier T con N1.'), ('IV', 'IVA: cualquier T con N2. IVB: M1.')],
      [('Resecable', 'Resección de la vía biliar con hepatectomía y linfadenectomía.'), ('Irresecable', 'Drenaje biliar y tratamiento sistémico; trasplante en casos seleccionados.')],
      'vía biliar perihiliar', URLBIL)

ficha('cx-tnm-colangio-distal', 'cx5', 'TNM: colangiocarcinoma distal', ['tnm via biliar', 'coledoco distal'],
      'Estadificación AJCC 8.ª del carcinoma de la vía biliar distal. El T se define por la profundidad de invasión medida en milímetros.',
      ['T: anatomía patológica; antes de operar, TC, resonancia y ecoendoscopia.', 'N y M: TC de tórax, abdomen y pelvis.'],
      [('T1', 'Profundidad menor de 5 mm.'), ('T2', 'De 5 a 12 mm.'), ('T3', 'Más de 12 mm.'), ('T4', 'Invade el tronco celíaco, la arteria mesentérica superior o la hepática común.')],
      [('N0', 'Sin ganglios.'), ('N1', '1 a 3 ganglios.'), ('N2', '4 o más.')], M01,
      [('I', 'T1 N0.'), ('II', 'IIA: T1 N1, o T2 N0. IIB: T2 N1, o T3 N0-N1.'), ('III', 'IIIA: T1-T3 N2. IIIB: T4 con cualquier N.'), ('IV', 'M1.')],
      [('Resecable', 'Duodenopancreatectomía cefálica.'), ('Irresecable', 'Drenaje biliar endoscópico y tratamiento sistémico.')],
      'vía biliar distal', URLBIL)

ficha('cx-tnm-pancreas', 'cx5', 'TNM: cáncer de páncreas exocrino', ['tnm pancreas', 'estadio cancer de pancreas'],
      'Estadificación AJCC 8.ª del adenocarcinoma de páncreas. La resecabilidad (contacto con vasos) se informa además del TNM.',
      ['T: TC con protocolo de páncreas (tamaño y relación con tronco celíaco, mesentérica superior y hepática común); ecoendoscopia.', 'N y M: TC de tórax, abdomen y pelvis; resonancia hepática y laparoscopia en casos dudosos.'],
      [('Tis', 'In situ (PanIN-3, NMPI con displasia de alto grado).'), ('T1', 'Hasta 2 cm. T1a: 0,5 cm o menos. T1b: más de 0,5 y menos de 1 cm. T1c: 1 a 2 cm.'), ('T2', 'Más de 2 y hasta 4 cm.'), ('T3', 'Más de 4 cm.'), ('T4', 'Compromete el tronco celíaco, la mesentérica superior y/o la arteria hepática común.')],
      [('N0', 'Sin ganglios.'), ('N1', '1 a 3 ganglios.'), ('N2', '4 o más.')], M01,
      [('0', 'Tis N0.'), ('I', 'IA: T1 N0. IB: T2 N0.'), ('II', 'IIA: T3 N0. IIB: T1-T3 N1.'), ('III', 'T1-T3 N2, o T4 con cualquier N.'), ('IV', 'M1.')],
      [('Resecable', 'Cirugía (Whipple o pancreatectomía distal) y quimioterapia adyuvante.'), ('Borderline o T4', 'Neoadyuvancia y reevaluación.'), ('M1', 'Tratamiento sistémico y paliación.')],
      'páncreas exocrino', 'pancreatic/hp/pancreatic-treatment-pdq')

URLTIR = 'thyroid/hp/thyroid-treatment-pdq'
TIR_T = [('T1', 'T1a: 1 cm o menos. T1b: más de 1 y hasta 2 cm.'), ('T2', 'Más de 2 y hasta 4 cm.'), ('T3', 'T3a: más de 4 cm limitado a la tiroides. T3b: extensión macroscópica a los músculos pretiroideos.'),
         ('T4a', 'Tejido subcutáneo, laringe, tráquea, esófago o nervio recurrente.'), ('T4b', 'Fascia prevertebral, o rodea la carótida o los vasos mediastínicos.')]
TIR_N = [('N1a', 'Niveles VI o VII (compartimento central).'), ('N1b', 'Niveles I a V o retrofaríngeos.')]

ficha('cx-tnm-tiroides-diferenciado', 'cx7', 'TNM: cáncer diferenciado de tiroides', ['tnm tiroides', 'carcinoma papilar', 'carcinoma folicular'],
      'Estadificación AJCC 8.ª del carcinoma papilar y folicular. La edad, con corte en 55 años, cambia por completo el estadio.',
      ['T y N: ecografía cervical con punción de ganglios sospechosos; anatomía patológica.', 'M: según el riesgo, TC de tórax y centellograma con radioyodo.'],
      TIR_T, TIR_N, M01,
      [('Menores de 55 años', 'I: cualquier T y N, M0. II: M1. No existen estadios III ni IV.'), ('55 años o más: I y II', 'I: T1-T2 N0 o NX. II: T1-T2 N1, o T3a-T3b con cualquier N.'), ('55 años o más: III y IV', 'III: T4a. IVA: T4b. IVB: M1.')],
      [('Mortalidad y recurrencia', 'El TNM predice la mortalidad; la cantidad de cirugía y el radioyodo se deciden además con el riesgo de recurrencia (ATA).')],
      'tiroides diferenciado', URLTIR)

ficha('cx-tnm-tiroides-medular-anaplasico', 'cx7', 'TNM: cáncer medular y anaplásico de tiroides', ['tnm tiroides', 'carcinoma medular', 'carcinoma anaplasico'],
      'Estadificación AJCC 8.ª del carcinoma medular y del anaplásico. Usan las mismas categorías T y N que el diferenciado, pero otros estadios y sin corte de edad.',
      ['T y N: ecografía y TC de cuello; en el medular, calcitonina y CEA.', 'M: TC de tórax y abdomen; en el anaplásico, estadificación rápida con TC o PET-TC.'],
      TIR_T, TIR_N, M01,
      [('Medular I a III', 'I: T1 N0. II: T2-T3 N0. III: T1-T3 N1a.'), ('Medular IV', 'IVA: T4a con cualquier N, o T1-T3 N1b. IVB: T4b. IVC: M1.'),
       ('Anaplásico: siempre IV', 'IVA: T1-T3a N0 o NX. IVB: T1-T3a N1, o T3b-T4 con cualquier N. IVC: M1.')],
      [('Medular', 'Tiroidectomía total con vaciamiento central, y lateral según compromiso; descartar antes feocromocitoma (MEN 2).'), ('Anaplásico', 'Equipo multidisciplinario urgente; asegurar la vía aérea y definir el objetivo del tratamiento.')],
      'tiroides medular y anaplásico', URLTIR)

ficha('cx-tnm-glandulas-salivales', 'cx7', 'TNM: cáncer de glándulas salivales mayores', ['tnm parotida', 'tnm submaxilar', 'cancer de parotida'],
      'Estadificación AJCC 8.ª de los carcinomas de parótida, submaxilar y sublingual.',
      ['T y N: resonancia y TC de cuello; ecografía con punción.', 'M: TC de tórax o PET-TC.', 'ENE: extensión extraganglionar.'],
      [('T1', '2 cm o menos, sin extensión extraparenquimatosa.'), ('T2', 'Más de 2 y hasta 4 cm, sin extensión extraparenquimatosa.'), ('T3', 'Más de 4 cm y/o con extensión extraparenquimatosa.'), ('T4a', 'Piel, mandíbula, conducto auditivo o nervio facial.'), ('T4b', 'Base de cráneo, apófisis pterigoides o rodea la carótida.')],
      [('N1', 'Un ganglio homolateral de 3 cm o menos, ENE negativo.'), ('N2', 'N2a: único homolateral de más de 3 a 6 cm. N2b: múltiples homolaterales hasta 6 cm. N2c: bilaterales o contralaterales hasta 6 cm. Todos ENE negativo.'), ('N3', 'N3a: más de 6 cm, ENE negativo. N3b: ENE clínico positivo.')], M01,
      [('0 a II', '0: Tis N0. I: T1 N0. II: T2 N0.'), ('III', 'T3 N0, o T0-T3 N1.'), ('IV', 'IVA: T4a N0-N1, o T0-T4a N2. IVB: N3 o T4b. IVC: M1.')],
      [('Resecable', 'Parotidectomía o resección de la glándula con márgenes, vaciamiento según N y riesgo, y radioterapia adyuvante en alto riesgo.'), ('Nervio facial', 'Se conserva si funciona y no está invadido.')],
      'glándulas salivales mayores', 'head-and-neck/hp/adult/salivary-gland-treatment-pdq')

ficha('cx-tnm-sarcoma-partes-blandas', 'cx8', 'TNM: sarcoma de partes blandas', ['tnm sarcoma', 'sarcoma de miembros', 'sarcoma retroperitoneal'],
      'Estadificación AJCC 8.ª de los sarcomas de partes blandas de tronco, extremidades y retroperitoneo. Suma el grado histológico (G) al TNM.',
      ['T y relación con vasos y nervios: resonancia; luego biopsia con aguja gruesa que informe el grado.', 'M: TC de tórax (el pulmón es el sitio más frecuente).'],
      [('T1', '5 cm o menos.'), ('T2', 'Más de 5 y hasta 10 cm.'), ('T3', 'Más de 10 y hasta 15 cm.'), ('T4', 'Más de 15 cm.')],
      [('N0', 'Sin ganglios.'), ('N1', 'Ganglios regionales.')],
      [('M', 'M0 sin metástasis; M1 con metástasis.'), ('Grado', 'G1, G2 y G3 (de menor a mayor agresividad); GX si no se puede evaluar.')],
      [('I', 'IA: T1 N0, G1 o GX. IB: T2-T4 N0, G1 o GX.'), ('II y IIIA', 'II: T1 N0, G2-G3. IIIA: T2 N0, G2-G3.'), ('IIIB', 'T3-T4 N0, G2-G3; en retroperitoneo también N1.'), ('IV', 'M1; en tronco y extremidades también N1.')],
      [('Local', 'Resección con márgenes amplios en centro de referencia, con radioterapia en tumores grandes o de alto grado.'), ('Metástasis', 'Tratamiento sistémico; resección de metástasis pulmonares en casos seleccionados.')],
      'sarcoma de partes blandas', 'soft-tissue-sarcoma/hp/adult-soft-tissue-treatment-pdq')

ficha('cx-tnm-hueso-enneking', 'cx8', 'Estadificación de los tumores óseos malignos (Enneking)', ['tnm hueso', 'enneking', 'musculoskeletal tumor society', 'osteosarcoma'],
      'En traumatología los sarcomas óseos se estadifican con el sistema de Enneking (Musculoskeletal Tumor Society), que combina grado (G), compartimento (T) y metástasis (M) en lugar del TNM clásico.',
      ['Grado: biopsia, planificada por el equipo que va a operar.', 'Compartimento: resonancia de todo el hueso.', 'Metástasis: TC de tórax y centellograma óseo.'],
      [], [], [], [], [('IA y IB', 'Resección con márgenes amplios.'), ('II', 'En osteosarcoma y Ewing, quimioterapia, cirugía (en lo posible con conservación del miembro) y tratamiento adyuvante.'), ('III', 'Tratamiento sistémico y cirugía de las lesiones resecables.')],
      'hueso', '',
      bloques=[B('Variables', ('G · grado', 'G1 bajo grado; G2 alto grado.'), ('T · compartimento', 'T1 intracompartimental; T2 extracompartimental.'), ('M · metástasis', 'M0 no; M1 sí. Los ganglios no se cuentan aparte.')),
               B('Estadios', ('IA', 'Bajo grado, intracompartimental, M0.'), ('IB', 'Bajo grado, extracompartimental, M0.'), ('IIA', 'Alto grado, intracompartimental, M0.'), ('IIB', 'Alto grado, extracompartimental, M0.'), ('III', 'Con metástasis, cualquier grado y compartimento.'))],
      fuente={'guia': 'Manual CTO de Medicina y Cirugía, 11.ª ed.: Traumatología, tumores óseos (sistema de Enneking, 1980)', 'sociedad': 'Grupo CTO; Musculoskeletal Tumor Society',
              'anio': '2019', 'archivo': 'Manual CTO 11.ª ed., Traumatología', 'tipo': 'libro', 'nota': 'La AJCC tiene además un TNM propio para hueso, que esta ficha no incluye.'})

ficha('cx-tnm-prostata', 'cx11', 'TNM: cáncer de próstata', ['tnm prostata', 'estadio cancer de prostata', 'gleason', 'grupo de grado'],
      'Estadificación AJCC 8.ª del adenocarcinoma de próstata. El estadio combina TNM, PSA y grupo de grado (GG 1 a 5, derivado del Gleason).',
      ['cT: tacto rectal; la resonancia ayuda a planificar.', 'N y M: TC o resonancia y centellograma óseo, o PET con PSMA, según el riesgo.', 'Grupo de grado: biopsia prostática.'],
      [('cT1', 'No palpable. T1a: 5 % o menos de lo resecado. T1b: más del 5 %. T1c: hallado por biopsia.'), ('cT2', 'Confinado, palpable. T2a: hasta la mitad de un lóbulo. T2b: más de la mitad de uno. T2c: ambos lóbulos.'), ('T3', 'T3a: extensión extraprostática. T3b: vesículas seminales.'), ('T4', 'Fijo o invade cuello vesical, esfínter externo, recto, elevadores o pared pelviana.'), ('pT', 'pT2: confinado al órgano. pT3a: extensión extraprostática o invasión microscópica del cuello vesical.')],
      [('N0', 'Sin ganglios.'), ('N1', 'Ganglios regionales.')],
      [('M1a', 'Ganglios no regionales.'), ('M1b', 'Hueso.'), ('M1c', 'Otros sitios.')],
      [('I', 'cT1-T2a o pT2, PSA menor de 10 y GG1.'), ('IIA', 'cT1-T2a con PSA de 10 a menos de 20 y GG1, o cT2b-c con PSA menor de 20 y GG1.'), ('IIB y IIC', 'T1-T2 con PSA menor de 20: IIB si GG2; IIC si GG3-GG4.'), ('III', 'IIIA: T1-T2, PSA 20 o más, GG1-GG4. IIIB: T3-T4, GG1-GG4. IIIC: cualquier T con GG5.'), ('IV', 'IVA: N1. IVB: M1.')],
      [('Localizado', 'Vigilancia activa, prostatectomía radical o radioterapia según riesgo y expectativa de vida.'), ('Localmente avanzado', 'Tratamiento combinado (radioterapia con hormonoterapia, o cirugía en casos seleccionados).'), ('M1', 'Deprivación androgénica con tratamientos sistémicos asociados.')],
      'próstata', 'prostate/hp/prostate-treatment-pdq')

ficha('cx-tnm-vejiga', 'cx11', 'TNM: cáncer de vejiga', ['tnm vejiga', 'estadio cancer de vejiga', 'musculo invasor'],
      'Estadificación AJCC 8.ª del carcinoma urotelial de vejiga. El corte clave es la invasión del músculo (T2).',
      ['T: resección transuretral con músculo en la muestra, examen bimanual y resonancia o TC.', 'N y M: TC de tórax, abdomen y pelvis; urografía por TC.'],
      [('Ta y Tis', 'Ta: papilar no invasor. Tis: carcinoma in situ (plano).'), ('T1', 'Lámina propia.'), ('T2', 'Muscular: T2a mitad interna; T2b mitad externa.'), ('T3', 'Grasa perivesical: T3a microscópica; T3b macroscópica.'), ('T4', 'T4a: estroma prostático, vesículas seminales, útero o vagina. T4b: pared pelviana o abdominal.')],
      [('N1', 'Un ganglio en la pelvis verdadera.'), ('N2', 'Múltiples en la pelvis verdadera.'), ('N3', 'Ilíacos comunes.')],
      [('M1a', 'Ganglios por encima de los ilíacos comunes.'), ('M1b', 'Otras metástasis.')],
      [('0 a II', '0a: Ta N0. 0is: Tis N0. I: T1 N0. II: T2 N0.'), ('IIIA', 'T3a-T4a N0, o T1-T4a N1.'), ('IIIB', 'T1-T4a N2-N3.'), ('IV', 'IVA: T4b o M1a. IVB: M1b.')],
      [('No músculo invasor', 'Ta, Tis, T1: resección transuretral e instilaciones (quimioterapia o BCG) según riesgo.'), ('Músculo invasor', 'T2-T4a N0: quimioterapia neoadyuvante y cistectomía radical, o tratamiento trimodal.'), ('Avanzado', 'T4b, N+ voluminoso o M1: tratamiento sistémico.')],
      'vejiga', 'bladder/hp/bladder-treatment-pdq')

ficha('cx-tnm-via-urinaria-alta', 'cx11', 'TNM: carcinoma de pelvis renal y uréter', ['tnm ureter', 'tnm pelvis renal', 'via urinaria alta'],
      'Estadificación AJCC 8.ª del carcinoma urotelial de la vía urinaria superior.',
      ['T: urografía por TC y ureterorrenoscopia con biopsia y citología.', 'N y M: TC de tórax, abdomen y pelvis; cistoscopia para descartar tumor vesical.'],
      [('Ta y Tis', 'Papilar no invasor; carcinoma in situ.'), ('T1', 'Tejido conectivo subepitelial.'), ('T2', 'Muscular.'), ('T3', 'Pelvis: grasa peripélvica o parénquima renal. Uréter: grasa periureteral.'), ('T4', 'Órganos vecinos, o atraviesa el riñón hasta la grasa perirrenal.')],
      [('N1', 'Un ganglio de 2 cm o menos.'), ('N2', 'Un ganglio mayor de 2 cm, o múltiples.')], M01,
      [('0 a II', '0a o 0is: Ta o Tis N0. I: T1 N0. II: T2 N0.'), ('III', 'T3 N0.'), ('IV', 'T4, N1-N2 o M1.')],
      [('Bajo riesgo', 'Tratamiento endoscópico conservador o resección segmentaria.'), ('Alto riesgo', 'Nefroureterectomía con manguito vesical y tratamiento sistémico asociado según estadio.')],
      'pelvis renal y uréter', 'kidney/hp/transitional-cell-treatment-pdq')

ficha('cx-tnm-rinon', 'cx11', 'TNM: carcinoma de células renales', ['tnm rinon', 'estadio cancer renal'],
      'Estadificación AJCC 8.ª del cáncer renal.',
      ['T: TC de abdomen con contraste; resonancia para el trombo en la cava.', 'N y M: TC de tórax; centellograma óseo o imágenes cerebrales si hay síntomas.'],
      [('T1', 'Limitado al riñón, hasta 7 cm. T1a: 4 cm o menos. T1b: más de 4 a 7 cm.'), ('T2', 'Limitado al riñón, más de 7 cm. T2a: hasta 10 cm. T2b: más de 10 cm.'), ('T3a', 'Vena renal o sus ramas, sistema pielocalicial, o grasa perirrenal o del seno, sin pasar la fascia de Gerota.'), ('T3b y T3c', 'T3b: vena cava por debajo del diafragma. T3c: cava por encima del diafragma o invasión de su pared.'), ('T4', 'Atraviesa la fascia de Gerota (incluye la suprarrenal homolateral por contigüidad).')],
      [('N0', 'Sin ganglios.'), ('N1', 'Ganglios regionales.')], M01,
      [('I', 'T1 N0.'), ('II', 'T2 N0.'), ('III', 'T1-T2 N1, o T3 con N0-N1.'), ('IV', 'T4, o M1.')],
      [('T1', 'Nefrectomía parcial cuando es factible (de elección en T1a).'), ('T2 a T3', 'Nefrectomía radical, con trombectomía si hay trombo venoso.'), ('M1', 'Terapia sistémica (inmunoterapia y fármacos dirigidos); nefrectomía en casos seleccionados.')],
      'riñón', 'kidney/hp/kidney-treatment-pdq')

ficha('cx-tnm-testiculo', 'cx11', 'TNM: tumores germinales de testículo', ['tnm testiculo', 'estadio seminoma', 'marcadores tumorales'],
      'Estadificación AJCC 8.ª del cáncer de testículo. Es TNMS: agrega los marcadores séricos (S) medidos después de la orquiectomía.',
      ['pT: pieza de orquiectomía radical inguinal.', 'N y M: TC de tórax, abdomen y pelvis.', 'S: LDH, hCG y AFP.'],
      [('pTis', 'Neoplasia germinal in situ.'), ('pT1', 'Testículo (incluida la rete testis) sin invasión linfovascular. En seminoma: pT1a menor de 3 cm; pT1b de 3 cm o más.'), ('pT2', 'Con invasión linfovascular, o invade tejido blando hiliar, epidídimo o la túnica vaginal.'), ('pT3', 'Cordón espermático.'), ('pT4', 'Escroto.')],
      [('N1', 'Ganglios de 2 cm o menos.'), ('N2', 'Más de 2 y hasta 5 cm.'), ('N3', 'Más de 5 cm.')],
      [('M1a', 'Ganglios no regionales o pulmón.'), ('M1b', 'Otras metástasis a distancia.')],
      [('0 y I', '0: pTis. IA: pT1 N0 S0. IB: pT2-pT4 N0 S0. IS: cualquier pT N0 con S1-S3.'), ('II', 'IIA: N1 con S0-S1. IIB: N2 con S0-S1. IIC: N3 con S0-S1.'), ('IIIA', 'M1a con S0-S1.'), ('IIIB', 'N1-N3 con S2, o M1a con S2.'), ('IIIC', 'N1-N3 con S3, M1a con S3, o M1b.')],
      [('Todos', 'Orquiectomía radical por vía inguinal.'), ('Estadio I', 'Vigilancia o adyuvancia según histología y factores de riesgo.'), ('II y III', 'Quimioterapia basada en platino o radioterapia (seminoma II de bajo volumen), y cirugía de masas residuales.')],
      'testículo', 'testicular/hp/testicular-treatment-pdq',
      extra=[B('S · marcadores séricos', ('S0', 'Normales.'), ('S1', 'LDH menor de 1,5 veces el normal, y hCG menor de 5.000, y AFP menor de 1.000.'), ('S2', 'LDH de 1,5 a 10 veces, o hCG de 5.000 a 50.000, o AFP de 1.000 a 10.000.'), ('S3', 'LDH mayor de 10 veces, o hCG mayor de 50.000, o AFP mayor de 10.000.'))])

ficha('cx-tnm-pene', 'cx11', 'TNM: cáncer de pene', ['tnm pene', 'estadio cancer de pene'],
      'Estadificación AJCC 8.ª del carcinoma de pene. El pronóstico depende sobre todo de los ganglios inguinales.',
      ['T: examen físico, biopsia y ecografía o resonancia.', 'N: palpación inguinal (cN) y anatomía patológica (pN).', 'M: TC de tórax, abdomen y pelvis en los casos con ganglios.'],
      [('Tis y Ta', 'Tis: neoplasia intraepitelial. Ta: carcinoma escamoso no invasor.'), ('T1', 'Invade lámina propia, dartos o tejido conectivo según el sitio. T1a: sin invasión linfovascular ni perineural y sin alto grado. T1b: con alguna de ellas, o grado 3 o sarcomatoide.'), ('T2', 'Cuerpo esponjoso, con o sin uretra.'), ('T3', 'Cuerpo cavernoso (incluida la albugínea), con o sin uretra.'), ('T4', 'Escroto, próstata o hueso pubiano.')],
      [('cN1', 'Ganglio inguinal palpable, móvil y unilateral.'), ('cN2', 'Múltiples unilaterales o bilaterales, móviles.'), ('cN3', 'Masa inguinal fija o ganglios pelvianos.'), ('pN', 'pN1: hasta 2 unilaterales sin extensión extraganglionar. pN2: 3 o más, o bilaterales. pN3: extensión extraganglionar o ganglios pelvianos.')], M01,
      [('0 y I', '0is o 0a: Tis o Ta N0. I: T1a N0.'), ('II', 'IIA: T1b-T2 N0. IIB: T3 N0.'), ('III', 'IIIA: T1-T3 N1. IIIB: T1-T3 N2.'), ('IV', 'T4, N3 o M1.')],
      [('Primario', 'Tis y Ta: tratamiento conservador; invasor: resección conservadora o penectomía parcial o total.'), ('Ingle', 'Desde T1b, aun sin ganglios palpables, estadificación quirúrgica inguinal.'), ('N voluminoso o M1', 'Tratamiento sistémico y cirugía en respondedores.')],
      'pene', 'penile/hp/penile-treatment-pdq')

ficha('cx-tnm-uretra', 'cx11', 'TNM: cáncer de uretra', ['tnm uretra', 'carcinoma uretral'],
      'Estadificación AJCC 8.ª del carcinoma de uretra en el varón y la mujer.',
      ['T: uretrocistoscopia con biopsia, examen bimanual y resonancia.', 'N y M: TC de tórax, abdomen y pelvis; palpación inguinal.'],
      [('Ta y Tis', 'Papilar no invasor; carcinoma in situ.'), ('T1', 'Tejido conectivo subepitelial.'), ('T2', 'Cuerpo esponjoso o músculo periuretral.'), ('T3', 'Cuerpo cavernoso o pared vaginal anterior.'), ('T4', 'Otros órganos vecinos (vejiga).')],
      [('N1', 'Un ganglio regional (inguinal, pelvis verdadera o presacro).'), ('N2', 'Múltiples.')], M01,
      [('0 a II', '0a o 0is: Ta o Tis N0. I: T1 N0. II: T2 N0.'), ('III', 'T1-T2 N1, o T3 con N0-N1.'), ('IV', 'T4 N0-N1, N2 o M1.')],
      [('Localizado', 'Tratamiento conservador del órgano en tumores superficiales o distales.'), ('Avanzado', 'Tratamiento multimodal: quimioterapia, radioterapia y cirugía.')],
      'uretra', 'urethral/hp/urethral-treatment-pdq')

CONTENIDO = {}
