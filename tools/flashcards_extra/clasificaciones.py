# -*- coding: utf-8 -*-
"""Cuadros de clasificaciones, criterios y escalas por ficha de Cirugía (id sin «cx-»)."""


def T(titulo, fuente, cols, filas, nota=None):
    t = {'titulo': titulo, 'fuente': fuente, 'cols': cols, 'filas': filas}
    if nota: t['nota'] = nota
    return t


_ORGANOS = 'Cardiovascular: hipotensión que exige dopamina ≥ 5 µg/kg/min o cualquier dosis de noradrenalina · Neurológica: deterioro de la conciencia · Respiratoria: PaO₂/FiO₂ < 300 · Renal: oliguria o creatinina > 2 mg/dL · Hepática: RIN > 1,5 · Hematológica: plaquetas < 100.000/mm³'
_CHILD = T('Puntuación de Child-Pugh', 'Child-Turcotte-Pugh', ['Parámetro', '1 punto', '2 puntos', '3 puntos'], [
    ['Bilirrubina (mg/dL)', '< 2', '2 a 3', '> 3'], ['Albúmina (g/dL)', '> 3,5', '2,8 a 3,5', '< 2,8'], ['RIN', '< 1,7', '1,7 a 2,3', '> 2,3'],
    ['Ascitis', 'No', 'Leve (responde a diuréticos)', 'Moderada o tensa'], ['Encefalopatía', 'No', 'Grado 1-2', 'Grado 3-4']], 'Clase A: 5-6 puntos · Clase B: 7-9 · Clase C: 10-15.')
_ASA = T('Estado físico ASA', 'American Society of Anesthesiologists', ['Clase', 'Definición', 'Ejemplo'], [
    ['ASA I', 'Paciente sano', 'No fuma, consumo mínimo de alcohol'], ['ASA II', 'Enfermedad sistémica leve', 'HTA o diabetes controladas, embarazo, obesidad IMC 30-40'],
    ['ASA III', 'Enfermedad sistémica grave', 'EPOC, diabetes mal controlada, IMC ≥ 40, diálisis'], ['ASA IV', 'Enfermedad grave que es amenaza constante para la vida', 'IAM o ACV recientes (< 3 meses), sepsis'],
    ['ASA V', 'Moribundo que no sobreviviría sin la operación', 'Aneurisma aórtico roto, trauma masivo'], ['ASA VI', 'Muerte encefálica, donante de órganos', '—']], 'Se agrega «E» cuando la cirugía es de emergencia.')
_GLASGOW = T('Escala de coma de Glasgow', 'Teasdale y Jennett', ['Puntos', 'Apertura ocular (E)', 'Respuesta verbal (V)', 'Respuesta motora (M)'], [
    ['6', '—', '—', 'Obedece órdenes'], ['5', '—', 'Orientada', 'Localiza el dolor'], ['4', 'Espontánea', 'Confusa', 'Retira (flexión normal)'], ['3', 'A la voz', 'Palabras inapropiadas', 'Flexión anormal (decorticación)'],
    ['2', 'Al dolor', 'Sonidos incomprensibles', 'Extensión (descerebración)'], ['1', 'Nula', 'Nula', 'Nula']], 'TEC leve: 13-15 · moderado: 9-12 · grave: ≤ 8 (indica proteger la vía aérea).')

CLASIF = {
    'colecistitis-aguda': [
        T('Criterios diagnósticos', 'Guías de Tokio 2018', ['Grupo', 'Hallazgos'], [
            ['A · Signos locales', 'Signo de Murphy · masa, dolor o defensa en hipocondrio derecho'], ['B · Inflamación sistémica', 'Fiebre · PCR elevada · leucocitosis'], ['C · Imágenes', 'Hallazgos característicos de colecistitis aguda']],
          'Sospecha: un criterio de A + uno de B. Diagnóstico definitivo: uno de A + uno de B + C.'),
        T('Gravedad', 'Guías de Tokio 2018', ['Grado', 'Criterios', 'Conducta'], [
            ['I · Leve', 'No cumple criterios de grado II ni III', 'Colecistectomía laparoscópica temprana'],
            ['II · Moderada', 'Cualquiera: leucocitos > 18.000 · masa palpable en HD · más de 72 h de evolución · inflamación local marcada (gangrenosa, enfisematosa, absceso pericolecístico o hepático, peritonitis biliar)', 'Antibióticos y soporte; colecistectomía en centros con experiencia o colecistostomía si no responde'],
            ['III · Grave', 'Disfunción de al menos un órgano', 'Soporte intensivo; colecistostomía percutánea (cirugía solo en centros avanzados y casos seleccionados)']], _ORGANOS)],
    'coledocolitiasis-colangitis': [
        T('Criterios diagnósticos de colangitis aguda', 'Guías de Tokio 2018', ['Grupo', 'Hallazgos'], [
            ['A · Inflamación sistémica', 'Fiebre > 38 °C o escalofríos · leucocitos < 4.000 o > 10.000 · PCR ≥ 1 mg/dL'], ['B · Colestasis', 'Bilirrubina total ≥ 2 mg/dL · FAL, GGT, AST o ALT > 1,5 veces el límite normal'],
            ['C · Imágenes', 'Dilatación de la vía biliar · evidencia de la causa (cálculo, estenosis, stent)']], 'Sospecha: un criterio de A + uno de B o C. Definitivo: uno de A + uno de B + uno de C.'),
        T('Gravedad de la colangitis aguda', 'Guías de Tokio 2018', ['Grado', 'Criterios', 'Drenaje biliar'], [
            ['I · Leve', 'No cumple II ni III', 'Si no responde a los antibióticos'], ['II · Moderada', 'Dos de: leucocitos > 12.000 o < 4.000 · fiebre ≥ 39 °C · edad ≥ 75 años · bilirrubina ≥ 5 mg/dL · hipoalbuminemia', 'Temprano'],
            ['III · Grave', 'Disfunción de al menos un órgano', 'Urgente, tras reanimar']], _ORGANOS)],
    'pancreatitis-aguda': [
        T('Diagnóstico: 2 de 3 criterios', 'Atlanta revisada 2012', ['Criterio', 'Detalle'], [['Clínico', 'Dolor abdominal característico (epigástrico, intenso, irradiado al dorso)'], ['Bioquímico', 'Lipasa o amilasa > 3 veces el valor máximo normal'], ['Imágenes', 'TC con contraste, RM o ecografía compatibles']]),
        T('Gravedad', 'Atlanta revisada 2012', ['Grado', 'Falla orgánica', 'Complicaciones locales o sistémicas'], [['Leve', 'No', 'No'], ['Moderadamente grave', 'Transitoria (< 48 h)', 'Y/o presentes, sin falla persistente'], ['Grave', 'Persistente (> 48 h), única o múltiple', 'Frecuentes']],
          'Falla orgánica (Marshall modificado ≥ 2): PaO₂/FiO₂ ≤ 300 · creatinina ≥ 1,9 mg/dL · tensión sistólica < 90 mmHg sin respuesta a fluidos.'),
        T('Colecciones locales', 'Atlanta revisada 2012', ['Tiempo', 'Pancreatitis intersticial edematosa', 'Pancreatitis necrotizante'], [['< 4 semanas', 'Colección líquida aguda peripancreática', 'Colección necrótica aguda'], ['> 4 semanas', 'Pseudoquiste', 'Necrosis encapsulada (walled-off)']], 'Cualquiera puede ser estéril o infectada.'),
        T('BISAP (primeras 24 h, 1 punto cada uno)', 'Wu y col., 2008', ['Letra', 'Criterio'], [['B', 'BUN > 25 mg/dL'], ['I', 'Alteración del estado mental'], ['S', 'SIRS'], ['A', 'Edad > 60 años'], ['P', 'Derrame pleural']], '≥ 3 puntos: mayor riesgo de falla orgánica y mortalidad.')],
    'apendicitis-aguda': [T('Score de Alvarado (MANTRELS)', 'Alvarado, 1986', ['Variable', 'Puntos'], [
        ['Migración del dolor a la fosa ilíaca derecha', '1'], ['Anorexia', '1'], ['Náuseas o vómitos', '1'], ['Dolor en la fosa ilíaca derecha', '2'], ['Descompresión dolorosa', '1'], ['Fiebre (≥ 37,3 °C)', '1'], ['Leucocitosis > 10.000', '2'], ['Desviación a la izquierda', '1']],
        '1-4: improbable · 5-6: posible (observar, imágenes) · 7-8: probable · 9-10: muy probable (cirugía).')],
    'diverticulitis': [T('Clasificación de Hinchey', 'Hinchey, 1978', ['Estadio', 'Hallazgo', 'Conducta habitual'], [
        ['I', 'Absceso pericólico o mesocólico', 'Antibióticos; drenaje si es grande'], ['II', 'Absceso pélvico, intraabdominal a distancia o retroperitoneal', 'Drenaje percutáneo y antibióticos'], ['III', 'Peritonitis purulenta generalizada', 'Cirugía'], ['IV', 'Peritonitis fecaloidea', 'Cirugía (habitualmente Hartmann)']])],
    'hemorragia-digestiva-alta': [T('Clasificación de Forrest', 'Forrest, 1974', ['Grado', 'Aspecto endoscópico', 'Riesgo de resangrado', 'Hemostasia endoscópica'], [
        ['Ia', 'Sangrado en chorro', 'Alto', 'Sí'], ['Ib', 'Sangrado en napa', 'Alto', 'Sí'], ['IIa', 'Vaso visible no sangrante', 'Alto', 'Sí'], ['IIb', 'Coágulo adherido', 'Intermedio', 'Intentar remover y tratar'], ['IIc', 'Mancha pigmentada plana', 'Bajo', 'No'], ['III', 'Base limpia con fibrina', 'Muy bajo', 'No']])],
    'erge-barrett': [T('Esofagitis: clasificación de Los Ángeles', 'Lundell y col., 1999', ['Grado', 'Lesión'], [
        ['A', 'Una o más erosiones ≤ 5 mm, sin continuidad entre pliegues'], ['B', 'Una o más erosiones > 5 mm, sin continuidad entre pliegues'], ['C', 'Erosiones continuas entre dos o más pliegues, < 75 % de la circunferencia'], ['D', 'Erosiones que comprometen ≥ 75 % de la circunferencia']])],
    'cancer-union-esofagogastrica': [T('Clasificación de Siewert', 'Siewert y Stein', ['Tipo', 'Centro del tumor respecto del cardias', 'Cirugía orientativa'], [
        ['I (esófago distal)', '1 a 5 cm por encima', 'Esofagectomía'], ['II (cardias verdadero)', 'De 1 cm por encima a 2 cm por debajo', 'Esofagectomía distal o gastrectomía total ampliada'], ['III (subcardial)', '2 a 5 cm por debajo', 'Gastrectomía total']])],
    'cancer-gastrico': [T('Aspecto macroscópico (avanzado)', 'Borrmann', ['Tipo', 'Aspecto'], [['I', 'Polipoide o vegetante'], ['II', 'Ulcerado de bordes netos'], ['III', 'Ulcerado e infiltrante'], ['IV', 'Infiltrante difuso (linitis plástica)']]),
        T('Histología', 'Lauren', ['Tipo', 'Rasgos'], [['Intestinal', 'Forma glándulas; asociado a H. pylori, atrofia y metaplasia; mayor edad'], ['Difuso', 'Células sueltas, «en anillo de sello»; más joven; peor pronóstico'], ['Mixto', 'Componentes de ambos']])],
    'hda-variceal': [_CHILD],
    'tumores-hepaticos': [_CHILD],
    'hepatocarcinoma': [T('Estadificación BCLC', 'Barcelona Clinic Liver Cancer (2022)', ['Estadio', 'Características', 'Tratamiento de elección'], [
        ['0 · Muy temprano', 'Nódulo único ≤ 2 cm, función hepática conservada, ECOG 0', 'Ablación o resección'], ['A · Temprano', 'Único, o hasta 3 nódulos ≤ 3 cm, ECOG 0', 'Resección, trasplante o ablación'],
        ['B · Intermedio', 'Multinodular, sin invasión vascular ni metástasis, ECOG 0', 'Quimioembolización (trasplante o sistémico en casos seleccionados)'], ['C · Avanzado', 'Invasión portal o diseminación extrahepática, ECOG 1-2', 'Tratamiento sistémico'], ['D · Terminal', 'Función hepática muy deteriorada o ECOG 3-4', 'Cuidados paliativos']]), _CHILD],
    'lesion-quirurgica-via-biliar': [T('Clasificación de Strasberg', 'Strasberg, 1995', ['Tipo', 'Lesión'], [
        ['A', 'Fuga del muñón cístico o de un conducto de Luschka'], ['B', 'Oclusión de un conducto hepático derecho aberrante'], ['C', 'Sección sin ligadura de un conducto derecho aberrante (fuga)'], ['D', 'Lesión lateral de un conducto principal'],
        ['E1', 'Sección o estenosis a más de 2 cm de la confluencia'], ['E2', 'A menos de 2 cm de la confluencia'], ['E3', 'Hiliar, con confluencia conservada'], ['E4', 'Destrucción de la confluencia (derecho e izquierdo separados)'], ['E5', 'Lesión del conducto derecho aberrante más el hepático común']], 'E1 a E5 equivalen a Bismuth 1 a 5.')],
    'quiste-coledoco': [T('Clasificación de Todani', 'Todani, 1977', ['Tipo', 'Descripción'], [['I', 'Dilatación sacular o fusiforme del conducto extrahepático (la más frecuente)'], ['II', 'Divertículo verdadero del colédoco'], ['III', 'Coledococele (porción intraduodenal)'], ['IVa', 'Quistes múltiples intra y extrahepáticos'], ['IVb', 'Quistes múltiples extrahepáticos'], ['V', 'Dilataciones intrahepáticas (enfermedad de Caroli)']])],
    'tnm-colangio-perihiliar': [T('Clasificación de Bismuth-Corlette', 'Klatskin', ['Tipo', 'Extensión'], [['I', 'Por debajo de la confluencia'], ['II', 'Llega a la confluencia'], ['IIIa', 'Se extiende al conducto hepático derecho'], ['IIIb', 'Se extiende al conducto hepático izquierdo'], ['IV', 'Compromete ambos conductos o es multicéntrico']])],
    'hernia-inguinal': [T('Clasificación de Nyhus', 'Nyhus, 1993', ['Tipo', 'Hernia'], [['I', 'Indirecta con anillo profundo normal (niños, jóvenes)'], ['II', 'Indirecta con anillo dilatado y pared posterior conservada'], ['IIIa', 'Directa'], ['IIIb', 'Indirecta grande que destruye la pared posterior (incluye mixtas y por deslizamiento)'], ['IIIc', 'Crural o femoral'], ['IV', 'Recidivada (a: directa · b: indirecta · c: femoral · d: combinada)']])],
    'nodulo-tiroideo': [T('Sistema Bethesda para citología tiroidea', 'Bethesda 2023', ['Categoría', 'Diagnóstico', 'Riesgo de malignidad', 'Conducta habitual'], [
        ['I', 'No diagnóstica', '≈ 13 %', 'Repetir PAAF guiada por ecografía'], ['II', 'Benigna', '≈ 4 %', 'Seguimiento clínico y ecográfico'], ['III', 'Atipia de significado indeterminado', '≈ 22 %', 'Repetir PAAF, estudio molecular o lobectomía'],
        ['IV', 'Neoplasia folicular', '≈ 30 %', 'Estudio molecular o lobectomía'], ['V', 'Sospechosa de malignidad', '≈ 74 %', 'Lobectomía o tiroidectomía total'], ['VI', 'Maligna', '≈ 97 %', 'Lobectomía o tiroidectomía total']])],
    'absceso-fistula-anal': [T('Fístulas: clasificación de Parks', 'Parks, 1976', ['Tipo', 'Trayecto'], [['Interesfintérica', 'Entre esfínter interno y externo (la más frecuente)'], ['Transesfintérica', 'Atraviesa el esfínter externo hacia la fosa isquiorrectal'], ['Supraesfintérica', 'Asciende por encima del puborrectal y baja a través del elevador'], ['Extraesfintérica', 'Desde el recto a la piel por fuera de todo el aparato esfinteriano']])],
    'hemorroides': [T('Grados de hemorroides internas', 'Goligher', ['Grado', 'Prolapso', 'Tratamiento habitual'], [['I', 'No prolapsan', 'Higiénico-dietético'], ['II', 'Prolapsan al esfuerzo y se reducen solas', 'Ligadura con banda'], ['III', 'Requieren reducción manual', 'Ligadura o cirugía'], ['IV', 'Irreductibles', 'Cirugía']])],
    'fracturas-expuestas': [T('Clasificación de Gustilo y Anderson', 'Gustilo (1976, 1984)', ['Tipo', 'Herida y partes blandas', 'Antibiótico habitual'], [
        ['I', 'Herida < 1 cm, limpia, mínimo daño', 'Cefalosporina de 1.ª generación'], ['II', 'Herida de 1 a 10 cm, sin daño extenso', 'Cefalosporina de 1.ª generación'], ['IIIA', '> 10 cm o alta energía, con cobertura ósea posible', 'Cefalosporina + aminoglucósido'],
        ['IIIB', 'Pérdida de partes blandas y periostio; requiere colgajo; contaminación masiva', 'Cefalosporina + aminoglucósido'], ['IIIC', 'Lesión arterial que requiere reparación', 'Cefalosporina + aminoglucósido']], 'Con contaminación rural o fecal se agrega penicilina. Verificar profilaxis antitetánica.')],
    'fractura-cadera': [T('Fractura del cuello femoral: Garden', 'Garden, 1961', ['Tipo', 'Fractura', 'Riesgo de necrosis'], [['I', 'Incompleta, impactada en valgo', 'Bajo'], ['II', 'Completa sin desplazamiento', 'Bajo'], ['III', 'Completa, parcialmente desplazada', 'Alto'], ['IV', 'Completa, totalmente desplazada', 'Alto']]),
        T('Ángulo del trazo: Pauwels', 'Pauwels', ['Tipo', 'Ángulo con la horizontal', 'Estabilidad'], [['I', '< 30°', 'Estable'], ['II', '30° a 50°', 'Intermedia'], ['III', '> 50°', 'Inestable (cizallamiento)']])],
    'fracturas-tobillo': [T('Clasificación de Danis-Weber', 'Danis-Weber', ['Tipo', 'Fractura del peroné', 'Sindesmosis'], [['A', 'Infrasindesmal', 'Indemne'], ['B', 'Transindesmal', 'Puede estar lesionada'], ['C', 'Suprasindesmal', 'Lesionada: inestable']])],
    'gonartrosis-dolor-anterior-rodilla': [T('Grados radiológicos de Kellgren-Lawrence', 'Kellgren y Lawrence, 1957', ['Grado', 'Radiografía'], [['0', 'Normal'], ['1', 'Dudosa: posible osteofito'], ['2', 'Leve: osteofitos definidos, posible pinzamiento'], ['3', 'Moderada: pinzamiento claro, esclerosis'], ['4', 'Grave: gran pinzamiento, esclerosis y deformidad']])],
    'insuficiencia-venosa-varices': [T('Componente clínico (C) de CEAP', 'CEAP 2020', ['Clase', 'Signos'], [['C0', 'Sin signos visibles'], ['C1', 'Telangiectasias o venas reticulares'], ['C2', 'Várices'], ['C3', 'Edema'], ['C4a', 'Pigmentación o eccema'], ['C4b', 'Lipodermatoesclerosis o atrofia blanca'], ['C4c', 'Corona flebectásica'], ['C5', 'Úlcera cicatrizada'], ['C6', 'Úlcera activa']], 'E: etiología · A: anatomía · P: fisiopatología.')],
    'eami-claudicacion': [T('Estadios de Fontaine', 'Fontaine', ['Estadio', 'Clínica'], [['I', 'Asintomático'], ['IIa', 'Claudicación a más de 200 m'], ['IIb', 'Claudicación a menos de 200 m'], ['III', 'Dolor en reposo'], ['IV', 'Úlcera o gangrena']]),
        T('Índice tobillo-brazo', 'Guías de enfermedad arterial periférica', ['Valor', 'Interpretación'], [['> 1,40', 'Arterias no compresibles (calcificadas)'], ['1,00 a 1,40', 'Normal'], ['0,91 a 0,99', 'Limítrofe'], ['≤ 0,90', 'Enfermedad arterial periférica'], ['< 0,40', 'Isquemia grave']])],
    'isquemia-arterial-aguda': [T('Categorías de Rutherford (isquemia aguda)', 'SVS/ISCVS', ['Categoría', 'Sensibilidad', 'Motilidad', 'Doppler arterial / venoso', 'Conducta'], [
        ['I · Viable', 'Normal', 'Normal', 'Audible / audible', 'Estudiar y revascularizar de forma programada'], ['IIa · Amenaza marginal', 'Pérdida leve (dedos)', 'Normal', 'Suele no oírse / audible', 'Revascularizar pronto'],
        ['IIb · Amenaza inmediata', 'Más allá de los dedos, dolor en reposo', 'Déficit leve a moderado', 'Inaudible / audible', 'Revascularizar de urgencia'], ['III · Irreversible', 'Anestesia profunda', 'Parálisis (rigor)', 'Inaudible / inaudible', 'Amputación']])],
    'pie-diabetico': [T('Clasificación de Wagner', 'Wagner-Meggitt', ['Grado', 'Lesión'], [['0', 'Pie de riesgo, sin úlcera'], ['1', 'Úlcera superficial'], ['2', 'Úlcera profunda hasta tendón o cápsula'], ['3', 'Profunda con absceso u osteomielitis'], ['4', 'Gangrena localizada (antepié o talón)'], ['5', 'Gangrena extensa de todo el pie']])],
    'traumatismo-encefalocraneano': [_GLASGOW],
    'trauma-evaluacion-primaria': [T('Secuencia XABCDE', 'ATLS', ['Letra', 'Prioridad'], [['X', 'Control de la hemorragia externa exanguinante'], ['A', 'Vía aérea con restricción del movimiento cervical'], ['B', 'Ventilación y oxigenación'], ['C', 'Circulación y control de hemorragias'], ['D', 'Déficit neurológico (Glasgow, pupilas)'], ['E', 'Exposición y prevención de la hipotermia']]), _GLASGOW],
    'shock-hemorragico': [T('Clases de hemorragia', 'ATLS 10.ª ed.', ['Parámetro', 'Clase I', 'Clase II', 'Clase III', 'Clase IV'], [
        ['Pérdida de volemia', '< 15 %', '15-30 %', '31-40 %', '> 40 %'], ['Frecuencia cardíaca', 'Normal', 'Normal o ↑', '↑', '↑↑'], ['Presión arterial', 'Normal', 'Normal', 'Normal o ↓', '↓'], ['Presión de pulso', 'Normal', '↓', '↓', '↓'],
        ['Diuresis', 'Normal', 'Normal', '↓', '↓↓'], ['Glasgow', 'Normal', 'Normal', '↓', '↓'], ['Hemoderivados', 'Vigilar', 'Posible', 'Sí', 'Transfusión masiva']])],
    'quemaduras': [T('Regla de los 9 (adulto)', 'Wallace', ['Región', '% de superficie corporal'], [['Cabeza y cuello', '9'], ['Cada miembro superior', '9'], ['Tronco anterior', '18'], ['Tronco posterior', '18'], ['Cada miembro inferior', '18'], ['Periné', '1']], 'La palma con dedos del paciente equivale a 1 %. Las quemaduras superficiales (eritema) no se computan.'),
        T('Profundidad', 'Clasificación de Benaim', ['Tipo', 'Aspecto', 'Dolor', 'Evolución'], [['A (superficial o flictenular)', 'Eritema o flictenas, fondo rosado', 'Intenso', 'Epiteliza sola'], ['AB (intermedia)', 'Fondo blanquecino o moteado', 'Variable', 'Incierta; puede requerir injerto'], ['B (profunda)', 'Escara blanca, parda o carbonizada', 'Ausente', 'Requiere escarectomía e injerto']])],
    'anestesia-tipos-riesgo': [_ASA],
    'evaluacion-preoperatoria': [_ASA],
    'isq-paquete': [T('Clases de herida quirúrgica', 'CDC', ['Clase', 'Definición', 'Antibiótico'], [['I · Limpia', 'Sin inflamación ni apertura de vísceras huecas', 'Profilaxis si hay implante o alto riesgo'], ['II · Limpia-contaminada', 'Apertura controlada de tubo digestivo, biliar, respiratorio o urinario', 'Profilaxis'], ['III · Contaminada', 'Derrame grosero, herida traumática reciente o falla de la técnica', 'Profilaxis o tratamiento'], ['IV · Sucia o infectada', 'Infección establecida, víscera perforada o herida antigua', 'Tratamiento']])],
    'hpb-obstruccion-urinaria-baja': [T('Puntaje IPSS (7 preguntas, 0 a 5 cada una)', 'IPSS / AUA', ['Síntoma', 'Tipo'], [['Vaciado incompleto', 'Vaciado'], ['Frecuencia (antes de 2 h)', 'Llenado'], ['Intermitencia', 'Vaciado'], ['Urgencia', 'Llenado'], ['Chorro débil', 'Vaciado'], ['Esfuerzo para orinar', 'Vaciado'], ['Nocturia', 'Llenado']], '0-7: leve · 8-19: moderado · 20-35: grave. Se agrega una pregunta de calidad de vida (0-6).')],
    'cancer-prostata-diagnostico': [T('Grupos de grado ISUP', 'ISUP 2014 / OMS', ['Grupo', 'Gleason'], [['1', '≤ 6 (3+3)'], ['2', '7 (3+4)'], ['3', '7 (4+3)'], ['4', '8 (4+4, 3+5, 5+3)'], ['5', '9 o 10']])],
}
