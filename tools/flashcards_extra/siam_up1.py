# -*- coding: utf-8 -*-
"""Flashcards de S.I.A.M. · UP1 (nefro-urología). Contenido tomado de la Guía SIAM (tools/guia_siam/contenido/up01.py)."""
from clasificaciones import T

UNIDAD = 'UP1 · El adulto mayor y el agua'
CONS = 'Consenso Argentino Intersociedades de Infección Urinaria 2018-2019'
HAR = 'Harrison, Principios de Medicina Interna, 21.ª ed.'
FAR = 'Farreras-Rozman, Medicina Interna, 20.ª ed.'


def B(titulo, *pasos):
    return {'titulo': titulo, 'pasos': [{'etiqueta': e, 'texto': t} for e, t in pasos]}


def F(guia, sociedad, anio, tipo='libro', nota=None):
    d = {'guia': guia, 'sociedad': sociedad, 'anio': anio, 'tipo': tipo}
    if nota:
        d['nota'] = nota
    return d


F_CONS = F(CONS, 'SADI, SAU, FAU, SAM, FASGO, SADEBAC, ANLIS-Malbrán · Medicina (Buenos Aires) 2020;80:229-247', '2020', 'guia')

FICHAS = []
LAMINAS = {}
CLASIF = {}


def ficha(id_, titulo, alias, laminas, clasif, fuente, **campos):
    p = {'id': id_, 'area': 'siam', 'titulo': titulo, 'alias': alias, 'up': ['sm1'], 'unidad': UNIDAD, 'estado': 'guia' if fuente['tipo'] == 'guia' else 'verificar'}
    p.update(campos)
    p['fuente'] = fuente
    FICHAS.append(p)
    LAMINAS[id_] = laminas.split()
    CLASIF[id_] = clasif


# ---------------------------------------------------------------- 1. cistitis
ficha('siam-cistitis', 'Cistitis (infección urinaria baja)', ['itu baja', 'infeccion urinaria', 'disuria'], 'S-464 S-465 S-503',
      [T('Cistitis y pielonefritis: cómo separarlas', CONS + ' · ' + HAR, ['Dato', 'Cistitis', 'Pielonefritis'], [['Dónde', 'Vejiga', 'Riñón (pelvis y parénquima)'], ['Síntomas', 'Disuria, polaquiuria, urgencia, dolor suprapúbico', 'Fiebre, escalofríos, dolor lumbar, náuseas y vómitos'], ['Examen', 'Sin fiebre ni dolor costovertebral', 'Puñopercusión positiva'], ['Urocultivo', 'Puede no pedirse en la mujer sana (primer episodio)', 'Siempre'], ['Antibiótico', 'Alcanza con que llegue a la orina', 'Tiene que alcanzar tejido renal']]),
       T('Urocultivo: recuento significativo', CONS, ['Situación', 'Recuento'], [['Mujer sintomática con cistitis', 'Más de 10² UFC/ml ya es sugestivo (Harrison)'], ['Pielonefritis', '≥ 10⁴ UFC/ml'], ['Hombre', 'Más de 10³ UFC/ml'], ['Embarazada con síntomas', 'Más de 10³ UFC/ml'], ['Bacteriuria asintomática', '≥ 10⁵ UFC/ml'], ['Paciente sondado con síntomas', '≥ 10³ UFC/ml, tomado tras recambiar la sonda']])],
      F_CONS,
      definicion='Infección sintomática limitada a la vejiga. La ITU del varón se considera siempre complicada.',
      diagnostico=['Disuria, polaquiuria, urgencia y dolor suprapúbico, sin fiebre ni dolor lumbar.', 'En la mujer, disuria más polaquiuria sin flujo vaginal lleva la probabilidad cerca del 96 %: el diagnóstico puede ser clínico.', 'Flujo, ardor o prurito vaginal hacen menos probable la ITU.'],
      estudios=['Tira reactiva: nitritos y esterasa leucocitaria suben la probabilidad; negativa no descarta (menos en la embarazada).', 'Urocultivo si es hombre, embarazada, recurrencia, falla o riesgo de resistencia.', 'Imágenes: no de rutina.'],
      fisiopatologia=['E. coli coloniza el periné desde el intestino y asciende por la uretra; las fimbrias tipo 1 se unen a la manosa del urotelio.', 'El vaciado incompleto, la sonda y la caída de estrógenos facilitan la adhesión y el biofilm.'],
      tratamiento=[B('Mujer', ('Elección', 'Nitrofurantoína 100 mg VO cada 6 h por 5 días (no si la depuración es menor de 50 ml/min).'), ('Alternativas', 'Cefalexina 500 mg cada 8 h por 5 a 7 días; fosfomicina 3 g en dosis única.'), ('No usar como empírico', 'Trimetoprima-sulfametoxazol ni fluoroquinolonas.')),
                   B('Varón', ('Esquema', 'Nitrofurantoína 100 mg cada 6 h o cefalexina 500 mg cada 8 h por 7 días, o fosfomicina 3 g.'), ('Siempre', 'Urocultivo previo; no hace falta control si mejora.'))],
      seguimiento=['La respuesta se evalúa clínicamente: sin urocultivo de control si evoluciona bien (salvo embarazo).'],
      banderas=['Fiebre o dolor lumbar: dejó de ser una cistitis.', 'Varón con fiebre: pensar en prostatitis o pielonefritis.', 'Adulto mayor con delirio y urocultivo positivo sin otros signos: buscar otra causa.'])

# ---------------------------------------------------------------- 2. pielonefritis
ficha('siam-pielonefritis', 'Pielonefritis aguda', ['itu alta', 'puño percusion', 'urosepsis'], 'S-462 S-459 S-467',
      [T('Antibiótico según el escenario', CONS, ['Escenario', 'Esquema', 'Duración'], [['Ambulatoria', 'Ciprofloxacina 500 mg cada 12 h, o cefixima 400 mg/día, o ceftriaxona 1 g/día hasta el urocultivo', '7 días (ciprofloxacina) · 10 días (β-lactámicos y TMS)'], ['Internada', 'Ceftriaxona 1 g/día, o cefazolina 1-2 g cada 8 h, o amikacina 1 g/día', 'Pasar a vía oral al estabilizarse'], ['Hombre', 'Ambulatorio: ciprofloxacina, ceftriaxona o cefixima · internado: ceftriaxona o amikacina', '7 días (ciprofloxacina) · 10 días (otros)']], 'Nitrofurantoína y fosfomicina no sirven: no alcanzan el tejido renal.'),
       T('Complicaciones', HAR + ', cap. 135', ['Complicación', 'Cuándo sospecharla'], [['Absceso renal o perirrenal', 'Fiebre o bacteriemia persistentes con antibiótico; se ve en la TC'], ['Necrosis papilar', 'Diabetes, obstrucción, drepanocitosis, analgésicos; la creatinina sube rápido'], ['Pielonefritis enfisematosa', 'Diabético; gas en el riñón: urgencia'], ['Pielonefritis xantogranulomatosa', 'Obstrucción crónica con cálculo coraliforme; simula cáncer']])],
      F_CONS,
      definicion='Infección del riñón (pelvis y parénquima), casi siempre por vía ascendente.',
      diagnostico=['Fiebre alta con escalofríos, dolor en el flanco, náuseas y vómitos; puede haber síntomas bajos.', 'Un tercio tiene solo síntomas bajos y alrededor del 20 % no tiene síntomas urinarios.', 'La fiebre efectivamente tratada suele ceder en 72 h; hay bacteriemia en el 20 a 30 %.'],
      estudios=['Sedimento y urocultivo siempre.', 'Hemocultivos si hay sepsis, inmunosupresión, falla del tratamiento o duda.', 'Imágenes ante sepsis o shock, sospecha de obstrucción, pH urinario ≥ 7 o caída de la función renal.'],
      fisiopatologia=['La fimbria P y el reflujo llevan la bacteria desde la vejiga al riñón.', 'La infección empieza en la médula y deteriora pronto la capacidad de concentrar la orina (mecanismo de contracorriente).'],
      tratamiento=[B('Conducta', ('Decidir dónde', 'Internar si hay sepsis, inestabilidad, vómitos o fragilidad.'), ('Antes del antibiótico', 'Urocultivo (y hemocultivos si corresponde).'), ('Obstrucción', 'Desobstruir con urgencia: el antibiótico solo no alcanza.'))],
      seguimiento=['Control clínico a las 48 a 72 h; sin urocultivo de control si mejora.', 'Si persiste la fiebre: TC para buscar absceso u obstrucción.'],
      banderas=['Sepsis con obstrucción: urgencia urológica.', 'Diabético con gas en el riñón.', 'Mayor de 65 años: más bacteriemia y presentación atípica.'])

# ---------------------------------------------------------------- 3. bacteriuria asintomática
ficha('siam-bacteriuria', 'Bacteriuria asintomática', ['ba', 'urocultivo positivo sin sintomas'], 'S-464 S-465',
      [T('¿Se busca y se trata?', CONS, ['Población', 'Conducta'], [['Embarazada', 'Sí: pesquisar entre las semanas 12 y 16 y tratar'], ['Procedimiento urológico con sangrado de la mucosa', 'Sí: desde antes hasta 24 h después'], ['Mujer premenopáusica no embarazada', 'No'], ['Diabetes', 'No'], ['Mayor de 65 años o institucionalizado', 'No'], ['Sonda, vejiga neurógena, cateterismo intermitente', 'No'], ['Antes de artroplastia', 'No'], ['Stent ureteral', 'No']])],
      F_CONS,
      definicion='Un solo tipo de bacteria en la orina de una persona sin síntomas: 2 urocultivos consecutivos con ≥ 10⁵ UFC/ml en la mujer y 1 en el hombre; en el sondado, 1 muestra con ≥ 10² UFC/ml.',
      diagnostico=['La piuria, la orina turbia o con mal olor no son indicación de tratar.', 'En el adulto mayor, delirio o caídas con urocultivo positivo no demuestran ITU.'],
      estudios=['Urocultivo solo cuando el resultado cambia la conducta (embarazo, procedimiento urológico).'],
      tratamiento=[B('Embarazada', ('Duración', '4 a 7 días.'), ('Opciones', 'Cefalexina 500 mg cada 6 a 8 h; amoxicilina-clavulánico 875 mg cada 12 h; nitrofurantoína 100 mg cada 6 a 8 h (no a término).'), ('Control', 'Urocultivo a los 7 días y luego mensual.')),
                   B('Procedimiento urológico', ('Esquema', 'Según antibiograma, desde inmediatamente antes hasta 24 h después.'))],
      banderas=['Sin tratamiento, 30 a 50 % de las embarazadas con bacteriuria hace pielonefritis.', 'Tratar sin indicación selecciona gérmenes multirresistentes.'])

# ---------------------------------------------------------------- 4. prostatitis
ficha('siam-prostatitis', 'Prostatitis', ['prostatitis aguda', 'dolor pelviano cronico'], 'S-496 S-465 S-503',
      [T('Clasificación NIH', FAR, ['Categoría', 'Cuadro', 'Frecuencia'], [['I · Aguda bacteriana', 'Infección aguda con fiebre', 'Alrededor del 1 %'], ['II · Crónica bacteriana', 'ITU recurrentes por el mismo germen', '5 a 10 %'], ['III · Dolor pelviano crónico', 'Dolor sin bacterias demostrables (inflamatorio o no)', 'Alrededor del 90 %'], ['IV · Inflamatoria asintomática', 'Hallazgo histológico o en el semen', '—']]),
       T('Aguda y crónica bacteriana', CONS + ' · ' + FAR, ['Dato', 'Aguda', 'Crónica'], [['Inicio', 'Brusco', 'Insidioso, más de 3 meses'], ['Tacto rectal', 'Caliente, aumentada y muy dolorosa', 'Normal o algo indurada'], ['Duración del tratamiento', '2 a 4 semanas', '4 a 6 semanas (hasta 12 si recurre)']])],
      F_CONS,
      definicion='Inflamación de la próstata; la forma aguda bacteriana es una urgencia infecciosa.',
      diagnostico=['Aguda: fiebre y escalofríos de comienzo súbito, disuria, dolor perineal y síntomas obstructivos.', 'Tacto rectal suave: próstata aumentada y dolorosa. No se masajea.', 'Crónica: infecciones urinarias repetidas por el mismo germen.'],
      estudios=['Sedimento, urocultivo y hemocultivos.', 'Si no mejora en 36 h: ecografía transrectal o TC para descartar absceso.'],
      fisiopatologia=['Reflujo de orina infectada hacia los conductos prostáticos, instrumentación o biopsia transrectal.', 'E. coli es el germen principal; en la forma crónica el biofilm y la mala penetración de los antibióticos explican las recidivas.'],
      tratamiento=[B('Aguda', ('Empírico', 'Ceftriaxona 1 a 2 g/día IV o IM, o gentamicina 240 mg/día IV.'), ('Seguimiento', 'Pasar a vía oral según antibiograma y completar 2 a 4 semanas; urocultivo a los 15 y 30 días.'), ('Retención', 'Sonda suprapúbica.')),
                   B('Crónica bacteriana', ('Antibiótico', 'Según antibiograma y penetración prostática; el consenso argentino reconsidera las fluoroquinolonas.'), ('Duración', '4 a 6 semanas, hasta 12 con recurrencias.'))],
      banderas=['No masajear la próstata en la fase aguda (bacteriemia).', 'Fiebre persistente: absceso prostático.', 'La nitrofurantoína no sirve para la próstata.'])

# ---------------------------------------------------------------- 5. HBP
ficha('siam-hbp', 'Hiperplasia benigna de próstata', ['hpb', 'hbp', 'ipss', 'sintomas urinarios bajos', 'tamsulosina'], 'S-496 S-465 S-464',
      [T('IPSS: severidad (las fuentes difieren)', FAR + ' / guías AUA-EAU', ['Grado', 'Farreras', 'AUA / EAU'], [['Leve', '0 a 13', '0 a 7'], ['Moderado', '14 a 25', '8 a 19'], ['Grave', '26 a 35', '20 a 35']], '7 preguntas de 0 a 5 puntos, más una de calidad de vida. Usá el corte de tu cátedra.'),
       T('Fármacos', FAR, ['Grupo', 'Ejemplos', 'Para quién'], [['α-bloqueantes', 'Tamsulosina 0,4 mg/día, alfuzosina 10 mg/día, silodosina 8 mg/día', 'Primera línea; alivio rápido'], ['Inhibidores de la 5-α-reductasa', 'Finasterida, dutasterida', 'Próstata mayor de 40 ml; tardan meses y bajan el PSA'], ['Combinación', 'α-bloqueante más inhibidor de la 5-α-reductasa', 'Volumen mayor de 40 ml'], ['Inhibidor de la PDE5', 'Tadalafilo', 'HBP con disfunción eréctil'], ['Anticolinérgicos o agonistas β3', '—', 'Síntomas de llenado persistentes (cuidado con el residuo)']])],
      F(FAR, 'Elsevier', '2024'),
      definicion='Aumento benigno de las células epiteliales y del estroma de la zona periuretral que puede obstruir la salida de la vejiga. No se transforma en cáncer.',
      diagnostico=['Síntomas de vaciado (chorro débil, goteo, retardo) y de llenado (polaquiuria, nicturia, urgencia).', 'Tacto rectal: próstata aumentada, lisa, elástica, no dolorosa y sin nódulos.', 'Diferenciales: prostatitis, cáncer de próstata, tumor vesical, estenosis uretral, vejiga neurógena o hiperactiva.'],
      estudios=['IPSS y diario miccional de 3 días.', 'Orina completa, creatinina y PSA (50 a 75 años).', 'Ecografía con volumen prostático y residuo posmiccional; flujometría (Qmáx menor de 10 ml/s sugiere obstrucción).'],
      fisiopatologia=['La dihidrotestosterona (5-α-reductasa) estimula el crecimiento; el tono α1 del músculo liso agrega un componente dinámico.', 'La resistencia a la salida produce hipertrofia e inestabilidad del detrusor, residuo, infecciones, cálculos e hidronefrosis.'],
      tratamiento=[B('Médico', ('Leve', 'Vigilancia y medidas de hábitos.'), ('Moderado a grave', 'α-bloqueante; sumar inhibidor de la 5-α-reductasa si la próstata supera 40 ml.')),
                   B('Quirúrgico', ('Indicaciones', 'Falla médica, retención recurrente, litiasis vesical, ITU recurrente, hidronefrosis o insuficiencia renal.'), ('Técnicas', 'Resección transuretral; láser o adenomectomía si es muy grande.'))],
      seguimiento=['IPSS, residuo y creatinina; interpretar el PSA corregido si toma inhibidores de la 5-α-reductasa.'],
      banderas=['Retención aguda de orina.', 'Nódulo o induración al tacto: sospecha de cáncer.', 'Hematuria o insuficiencia renal.'])

# ---------------------------------------------------------------- 6. hematuria
ficha('siam-hematuria', 'Hematuria', ['sangre en la orina', 'microhematuria'], 'S-459 S-462 S-463 S-464',
      [T('Glomerular o urológica', HAR + ', cap. 52 · AUA/SUFU 2020', ['Dato', 'Glomerular', 'Urológica'], [['Color', 'Té o bebida cola', 'Rojo, puede haber coágulos'], ['Hematíes', 'Dismórficos (acantocitos)', 'Isomórficos'], ['Proteinuria y cilindros', 'Más de 500 mg/24 h y cilindros hemáticos', 'Ausentes'], ['Camino', 'Nefrología: serología y biopsia', 'Urología: cistoscopia e imágenes']]),
       T('Riesgo de neoplasia en la microhematuria', 'AUA/SUFU 2020', ['Riesgo', 'Criterios', 'Estudio'], [['Bajo (cumple todos)', 'Mujer < 50 o varón < 40 años; < 10 paquetes-año; 3 a 10 glóbulos por campo', 'Repetir el sedimento a los 6 meses, o cistoscopia y ecografía'], ['Intermedio (cualquiera)', 'Mujer 50 a 59 o varón 40 a 59; 10 a 30 paquetes-año; 11 a 25 glóbulos', 'Cistoscopia y ecografía renal'], ['Alto (cualquiera)', '≥ 60 años; > 30 paquetes-año; > 25 glóbulos; hematuria macroscópica previa', 'Cistoscopia y uro-TC']], 'La guía tuvo una enmienda en 2025 que mueve cortes de edad en la mujer: verificá cuál toma la cátedra.')],
      F('Guía AUA/SUFU de microhematuria y ' + HAR + ', cap. 52', 'AUA / SUFU', '2020', 'guia', 'No hay una guía argentina específica de hematuria.'),
      definicion='Presencia de glóbulos rojos en la orina. Microhematuria: más de 3 por campo de gran aumento en una muestra bien recolectada (AUA/SUFU). Macrohematuria: visible.',
      diagnostico=['La tira reactiva positiva se confirma con microscopía (falsos positivos con mioglobina y hemoglobina libre).', 'Preguntar edad, tabaco, exposición laboral, momento de la micción, dolor, coágulos y fármacos.', 'Tomar anticoagulantes o antiagregantes no exime del estudio.'],
      estudios=['Sedimento, urocultivo, creatinina y proteinuria.', 'Ecografía renal y vesical, cistoscopia y uro-TC según el riesgo.', 'La citología no se usa en la evaluación inicial (AUA).'],
      tratamiento=[B('Conducta', ('Con infección', 'Tratar y repetir el sedimento: la hematuria debe desaparecer.'), ('Origen glomerular', 'Derivar a nefrología.'), ('Estudio negativo', 'Repetir el sedimento dentro de los 12 meses.'))],
      banderas=['Hematuria macroscópica indolora en fumador o mayor de 60 años: cáncer de vejiga o de riñón hasta demostrar lo contrario.', 'Coágulos con retención.', 'Proteinuria, cilindros y caída del filtrado.'])

# ---------------------------------------------------------------- 7. litiasis
ficha('siam-litiasis', 'Litiasis urinaria y cólico renal', ['calculo', 'nefrolitiasis', 'colico nefritico'], 'S-463 S-462 S-459',
      [T('Tipos de cálculos', HAR + ', cap. 318 · ' + FAR, ['Tipo', 'Frecuencia', 'Condición', 'Dato clave'], [['Oxalato de calcio', 'Alrededor del 75 %', 'Hipercalciuria, hiperoxaluria, citrato bajo', 'Radiopaco; cristales «en sobre»'], ['Fosfato de calcio', 'Alrededor del 15 %', 'pH ≥ 6,5; acidosis tubular distal, hiperparatiroidismo', 'Radiopaco'], ['Ácido úrico', 'Alrededor del 8 %', 'pH ≤ 5,5, gota, diarrea', 'Radiolúcido en la radiografía'], ['Estruvita', 'Alrededor del 1 %', 'Bacterias con ureasa', 'Coraliforme'], ['Cistina', 'Menos del 1 %', 'Cistinuria', 'Cristales hexagonales']], 'Las frecuencias varían según la serie (otras fuentes: calcio 80 %, estruvita 10 %).'),
       T('Prevención según el tipo', HAR + ', cap. 318', ['Cálculo', 'Medidas'], [['Todos', 'Diuresis ≥ 2 l/día, menos sodio y proteína animal'], ['Oxalato de calcio', 'No restringir el calcio; tiazidas; citrato de potasio; alopurinol si hay hiperuricosuria'], ['Fosfato de calcio', 'Tiazidas; citrato con control del pH'], ['Ácido úrico', 'Alcalinizar a pH 6,5; alopurinol si falla'], ['Cistina', 'Diuresis muy alta, pH 7,5, tiopronina'], ['Estruvita', 'Extracción completa y control de la infección']])],
      F(HAR + ', cap. 318; ' + FAR + ', cap. 112', 'McGraw-Hill / Elsevier', '2022'),
      definicion='Formación de cálculos en la vía urinaria que pueden desplazarse al uréter y producir cólico u obstrucción.',
      diagnostico=['Dolor súbito e intenso en el flanco, irradiado a ingle, testículo o labio mayor, con náuseas y vómitos.', 'Hematuria en la mayoría; su ausencia no descarta.', 'Diferenciales: aneurisma de aorta, apendicitis, colecistitis, diverticulitis, pielonefritis, causas ginecológicas.'],
      estudios=['TC helicoidal sin contraste: estudio de elección.', 'Ecografía en el embarazo y el seguimiento.', 'Creatinina, calcio, ácido úrico, electrolitos y urocultivo; en recurrentes, orina de 24 h y análisis del cálculo.'],
      fisiopatologia=['Supersaturación urinaria y déficit de inhibidores (citrato); la placa de Randall sirve de nido al oxalato de calcio.', 'Orina escasa, dieta rica en sodio y proteína animal e infección por bacterias con ureasa favorecen la formación.'],
      tratamiento=[B('Cólico', ('Analgesia', 'AINE parenteral (ketorolaco); opioides de segunda línea.'), ('Expulsión', 'Tamsulosina y observación en cálculos pequeños sin infección.'), ('Urología', 'Dolor refractario, infección, riñón único, insuficiencia renal o cálculo grande.'))],
      seguimiento=['Más del 50 % recurre a los 10 años (Harrison): completar el estudio metabólico y sostener la prevención.'],
      banderas=['Obstrucción con fiebre: urgencia urológica, drenar primero.', 'Anuria o riñón único.', 'Adulto mayor con dolor en el flanco: descartar aneurisma de aorta.'])

# ---------------------------------------------------------------- 8. uropatía obstructiva
ficha('siam-uropatia-obstructiva', 'Nefropatía obstructiva', ['uropatia obstructiva', 'hidronefrosis', 'insuficiencia renal posrenal'], 'S-463 S-465 S-462',
      [T('Causas según el nivel', HAR + ', cap. 319', ['Nivel', 'Causas en el adulto'], [['Uréter', 'Cálculos, tumores, coágulos, papilas necróticas, estenosis, fibrosis retroperitoneal, aneurisma'], ['Salida vesical', 'HBP, cáncer de próstata o vejiga, vejiga neurógena, anticolinérgicos y opiáceos'], ['Uretra', 'Estenosis, tumor, cálculo, traumatismo, fimosis'], ['Congénitas', 'Estenosis pieloureteral, ureterocele, reflujo']]),
       T('Recuperación según la demora', HAR + ', cap. 319', ['Tiempo hasta desobstruir', 'Pronóstico'], [['1 a 2 semanas', 'El filtrado puede recuperarse'], ['Más de 8 semanas', 'Recuperación improbable'], ['Completa con infección', 'Destrucción en días']])],
      F(HAR + ', cap. 319', 'McGraw-Hill', '2022'),
      definicion='Daño funcional y estructural del riñón por obstrucción del flujo de orina; unilateral si está por encima de la vejiga y bilateral si está en la vejiga o más abajo.',
      diagnostico=['Dolor en el flanco (depende de la velocidad de la distensión), anuria o diuresis fluctuante, poliuria y nicturia.', 'Azoemia con hiperpotasemia y acidosis; puede simular insuficiencia prerrenal.', 'Examen: globo vesical y tacto rectal.'],
      estudios=['Sonda vesical y ecografía (sensibilidad cercana al 90 % para hidronefrosis; puede ser negativa en las primeras 48 h).', 'TC sin contraste para ubicar el sitio.'],
      fisiopatologia=['Sube la presión en la vía y en la cápsula de Bowman y cae el filtrado; en la fase crónica hay vasoconstricción, fibrosis y atrofia.'],
      tratamiento=[B('Desobstruir', ('Con infección', 'Urgencia: nefrostomía, catéter ureteral o sonda, más antibiótico.'), ('Sin infección', 'Corregir líquidos y electrolitos y tratar la causa.')),
                   B('Diuresis posobstructiva', ('Reposición', 'Por debajo de las pérdidas, con solución al 0,45 % guiada por diuresis y electrolitos; intensiva si hay hipovolemia.'))],
      banderas=['Anuria.', 'Obstrucción con fiebre.', 'Incontinencia con anestesia en silla de montar: síndrome de cauda equina.'])

# ---------------------------------------------------------------- 9. cáncer renal
ficha('siam-cancer-renal', 'Carcinoma de células renales', ['cancer de riñon', 'hipernefroma', 'grawitz'], 'S-462 S-459 S-467',
      [T('Estadios TNM (2017)', FAR + ', tabla 113-1', ['Estadio', 'Criterio', 'Supervivencia a 5 años'], [['I (T1)', 'T1a ≤ 4 cm · T1b > 4 a 7 cm, limitado al riñón', 'Alrededor del 95 %'], ['II (T2)', 'T2a > 7 a 10 cm · T2b > 10 cm, limitado al riñón', '80 a 90 %'], ['III (T3 o N1)', 'T3a vena renal o grasa perirrenal · T3b cava infradiafragmática · T3c supradiafragmática o pared de la cava', 'T3: 40 a 60 % · con ganglios: 7 a 15 %'], ['IV', 'T4 (más allá de la fascia de Gerota) o metástasis', 'T4: 20 a 30 % · M1: alrededor del 10 %']]),
       T('Síndromes paraneoplásicos', FAR + ', cap. 113', ['Hallazgo', 'Mecanismo'], [['Hipercalcemia', 'Péptido tipo parathormona'], ['Policitemia', 'Eritropoyetina'], ['Hipertensión', 'Renina'], ['Síndrome de Stauffer', 'Disfunción hepática sin metástasis']])],
      F(FAR + ', cap. 113', 'Elsevier', '2024'),
      definicion='Carcinoma del epitelio de los túbulos renales; el tipo de células claras es el más frecuente. Predomina en varones de 50 a 70 años.',
      diagnostico=['La mayoría hoy es un hallazgo incidental; la tríada de hematuria, dolor y masa es poco frecuente.', 'Factores: tabaco, obesidad, hipertensión, diálisis con quistes adquiridos, von Hippel-Lindau.'],
      estudios=['Ecografía; TC con contraste de tórax y abdomen; RM si hay trombo en la cava.', 'La biopsia no es de rutina.'],
      fisiopatologia=['En el de células claras se pierde el gen VHL: sube el VEGF y con él la angiogénesis.'],
      tratamiento=[B('Localizado', ('Estadio I', 'Nefrectomía parcial de elección.'), ('Más avanzado', 'Nefrectomía radical.')),
                   B('Metastásico', ('Sistémico', 'Inmunoterapia y terapia antiangiogénica; es resistente a quimio y radioterapia convencionales.'))],
      banderas=['Hematuria total y caprichosa.', 'Varicocele o edema por trombo venoso.', 'Síndrome constitucional.'])

# ---------------------------------------------------------------- 10. cáncer de vejiga
ficha('siam-cancer-vejiga', 'Cáncer de vejiga (carcinoma urotelial)', ['tumor vesical', 'rtu', 'bcg'], 'S-464 S-465 S-468',
      [T('Según la invasión del músculo', HAR + ', cap. 86 · Consenso Inter-Sociedades 2013', ['Grupo', 'Estadios', 'Al diagnóstico'], [['No músculo invasor', 'Ta, carcinoma in situ y T1', 'Alrededor del 75 %'], ['Músculo invasor', 'T2 muscular · T3 grasa perivesical · T4 órganos vecinos', 'Alrededor del 18 %'], ['Metastásico', 'Ganglios a distancia o M1', 'Alrededor del 3 %']]),
       T('Riesgo en el no músculo invasor', 'Consenso Nacional Inter-Sociedades de Cáncer de Vejiga 2013', ['Riesgo', 'Criterios', 'Conducta'], [['Bajo', 'Ta de bajo grado, primario, único y menor de 3 cm', 'Vigilancia con cistoscopia'], ['Intermedio', 'Ta de bajo grado recurrente, múltiple o mayor de 3 cm', 'Quimioterapia intravesical (BCG opcional)'], ['Alto', 'Ta de alto grado, T1, carcinoma in situ o progresión', 'Re-resección en T1 y BCG; cistectomía si falla']])],
      F('Consenso Nacional Inter-Sociedades de Cáncer de Vejiga; ' + HAR + ', cap. 86', 'Academia Nacional de Medicina (Argentina)', '2013', 'guia', 'Consenso de 2013: contrastar con guías vigentes.'),
      definicion='Tumor del urotelio vesical (alrededor del 90 % de los casos), propio del adulto mayor y del fumador.',
      diagnostico=['Hematuria indolora, macroscópica o microscópica.', 'Síntomas irritativos con urocultivo negativo: pensar en carcinoma in situ.', 'Factores: tabaco, aminas aromáticas, ciclofosfamida, radioterapia, esquistosomiasis (epidermoide).'],
      estudios=['Cistoscopia e imagen (ecografía o uro-TC).', 'Resección transuretral: diagnostica, estadifica y trata.', 'Citología complementaria.'],
      fisiopatologia=['Dos vías: papilares de bajo grado (FGFR3), que recurren y rara vez invaden; y alto grado o planos (TP53, RB1), que invaden pronto.'],
      tratamiento=[B('No músculo invasor', ('Base', 'Resección transuretral completa y tratamiento intravesical según el riesgo.')),
                   B('Músculo invasor', ('Estándar', 'Cistectomía radical con linfadenectomía, con quimioterapia neoadyuvante.'), ('Alternativa', 'Preservación vesical multimodal en casos seleccionados.'))],
      seguimiento=['Cistoscopias periódicas: la recurrencia es muy frecuente.'],
      banderas=['Hematuria macroscópica indolora.', 'Hidronefrosis por compromiso ureteral.'])

# ---------------------------------------------------------------- 11. ERC
ficha('siam-erc', 'Enfermedad renal crónica', ['erc', 'irc', 'insuficiencia renal cronica', 'kdigo', 'filtrado glomerular'], 'S-462 S-467 S-459',
      [T('Categorías de filtrado glomerular', 'Ministerio de Salud de la Nación · KDIGO', ['Categoría', 'FG (ml/min/1,73 m²)', 'Descripción'], [['G1', '≥ 90', 'Normal o alto (con daño renal)'], ['G2', '60 a 89', 'Levemente disminuido'], ['G3a', '45 a 59', 'Leve a moderadamente disminuido'], ['G3b', '30 a 44', 'Moderada a gravemente disminuido'], ['G4', '15 a 29', 'Gravemente disminuido'], ['G5', '< 15', 'Falla renal']]),
       T('Categorías de albuminuria', 'Ministerio de Salud de la Nación · KDIGO', ['Categoría', 'Cociente albúmina/creatinina (mg/g)'], [['A1', 'Menor de 30'], ['A2', '30 a 300'], ['A3', 'Mayor de 300']], 'Mayor riesgo: FG menor de 45 o albuminuria mayor de 300 mg/g.'),
       T('Fármacos según la seguridad renal', 'Ministerio de Salud de la Nación', ['Grupo', 'Evitar', 'Ajustar', 'Seguros'], [['Antibióticos', 'Aminoglucósidos', 'Cefalosporinas, quinolonas, cotrimoxazol', 'Penicilina, ceftriaxona, metronidazol'], ['Cardiovasculares', 'Hidroclorotiazida con FG < 30', 'Atenolol, espironolactona, digoxina', 'Furosemida, losartán, enalapril, amlodipina, carvedilol'], ['Antidiabéticos', 'Metformina con FG < 30', 'Glibenclamida', 'Insulina, glipizida'], ['Otros', 'Uso reiterado de AINE', 'Fibratos, alopurinol', 'Estatinas, omeprazol, corticoides']])],
      F('Manual de enfermedades crónicas no transmisibles para el primer nivel de atención, cap. Enfermedad renal crónica; ' + HAR + ', cap. 311', 'Ministerio de Salud de la Nación (Argentina)', 's/f', 'guia', 'KDIGO 2024 recomienda CKD-EPI para estimar el filtrado.'),
      definicion='Alteración de la estructura o la función renal durante más de 3 meses: FG estimado menor de 60 ml/min/1,73 m² y/o marcadores de daño renal.',
      diagnostico=['Un solo valor bajo no alcanza: repetir a los 3 meses.', 'Marcadores de daño: albuminuria ≥ 30 mg/g, sedimento alterado, trastornos tubulares, alteraciones estructurales o trasplante.', 'Causas principales: diabetes, hipertensión y vascular, glomerulopatías, poliquistosis, obstructiva.'],
      tamizaje=['Mayores de 50 años, hipertensos y diabéticos: creatinina con FG estimado y albuminuria; anual si hay hipertensión o diabetes.'],
      estudios=['FG estimado, cociente albúmina/creatinina, sedimento y ecografía renal.', 'Ionograma, bicarbonato, calcio, fósforo, PTH y hemograma.'],
      fisiopatologia=['Las nefronas restantes hiperfiltran por activación del sistema renina-angiotensina: eso las lesiona y perpetúa la pérdida.'],
      tratamiento=[B('Renoprotección', ('IECA o ARA II', 'De elección con hipertensión y albuminuria; no combinarlos; controlar creatinina y potasio.'), ('SGLT2', 'Protegen riñón y corazón.'), ('Hábitos', 'Menos sal, actividad física, dejar de fumar; proteínas solo con nutricionista.')),
                   B('Complicaciones', ('Anemia', 'Hierro y estimulantes de la eritropoyesis; meta de hemoglobina 10 a 11,5 g/dl.'), ('Acidosis', 'Bicarbonato si es menor de 20 a 23 mmol/l.'), ('Fósforo y PTH', 'Dieta, captores de fosfato, calcitriol o calcimiméticos.'))],
      seguimiento=['Menor riesgo: control semestral o anual; moderado a alto: cada 3 a 6 meses.', 'Derivar a nefrología: FG < 45, albuminuria > 300 mg/g, caída del FG mayor de 5 ml/min por año o hipertensión resistente.'],
      banderas=['Hiperpotasemia, pericarditis, encefalopatía, sobrecarga o acidosis refractarias: diálisis urgente.', 'Antes de decir «progresión», descartar obstrucción, depleción de volumen y nefrotóxicos.'])
