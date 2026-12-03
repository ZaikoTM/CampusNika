# -*- coding: utf-8 -*-
"""UP8: fichas de los temas del programa que faltaban. Redactadas sobre la Guia Completa UP8, que cita
Silberman y Varaona 3.a ed., Orrego y Moran (2014), Ramos Vertiz, Manual CTO 11.a ed. y Guzman."""
from base import I, A, F, D

NUEVAS = []
CONTENIDO = {}
UNI = 'UP8 · Ortopedia y traumatología de miembros inferiores'


def B(titulo, *pasos):
    return {'titulo': titulo, 'pasos': [{'etiqueta': e, 'texto': t} for e, t in pasos]}


def libro(guia, sociedad, anio, archivo):
    return {'guia': guia, 'sociedad': sociedad, 'anio': anio, 'archivo': archivo, 'tipo': 'libro'}


ORR = lambda cap: libro('Orrego y Morán, Ortopedia y Traumatología Básica: %s' % cap, 'M. Orrego y N. Morán', '2014', 'Orrego y Morán (2014)')
SIL = lambda cap: libro('Silberman y Varaona, Ortopedia y Traumatología, 3.ª ed.: %s' % cap, 'F. Silberman y O. Varaona · Editorial Médica Panamericana', '', 'Silberman y Varaona 3.ª ed.')
CTO = lambda cap: libro('Manual CTO de Medicina y Cirugía, 11.ª ed.: %s' % cap, 'Grupo CTO', '2019', 'Manual CTO 11.ª ed., Traumatología')
RV = lambda cap: libro('Ramos Vértiz, Traumatología y Ortopedia, 2.ª ed.: %s' % cap, 'J. R. Ramos Vértiz', '2012', 'Ramos Vértiz 2.ª ed.')


def ficha(pid, titulo, alias, definicion, diagnostico, estudios, tratamiento, banderas, nodos, alg, fuente, seguimiento=None):
    c = {'id': pid, 'area': 'cirugia', 'titulo': titulo, 'alias': alias, 'up': ['cx8'], 'unidad': UNI, 'estado': 'guia',
         'definicion': definicion, 'diagnostico': diagnostico, 'estudios': estudios, 'tratamiento': tratamiento,
         'banderas': banderas, 'algoritmo': {'titulo': alg, 'nodos': nodos}, 'fuente': fuente}
    if seguimiento:
        c['seguimiento'] = seguimiento
    NUEVAS.append(c)


ficha('cx-anatomia-miembro-inferior', 'Anatomía aplicada del miembro inferior', ['triangulo de scarpa', 'hueco popliteo', 'pata de ganso', 'plexo lumbosacro', 'nervio ciatico'],
      'Lo normal que hay que tener presente antes de la lesión: regiones topográficas, ligamentos, nervios, arterias y venas, y qué se compromete en cada traumatismo.',
      ['Triángulo de Scarpa: arriba el ligamento inguinal, lateral el sartorio, medial el aductor largo, piso pectíneo y psoas ilíaco; contiene nervio, arteria y vena femorales.',
       'Pata de ganso verdadera: sartorio, grácil y semitendinoso; la profunda es el semimembranoso.',
       'Hueco poplíteo: vasos poplíteos y nervio tibial; la arteria poplítea tiene escasas colaterales.',
       'Nervios: femoral (L2-L4, cuádriceps), obturador (aductores), ciático (compartimento posterior; se divide en tibial y peroneo común), glúteos superior e inferior.',
       'Arterias: ilíaca externa, femoral (con la profunda), poplítea, tibial anterior (pedia), tibial posterior y peronea. Venas profundas: tibiales, peroneas, poplítea y femoral; superficiales: safenas magna y menor.'],
      ['Examen neurovascular completo: pulsos femoral, poplíteo, tibial posterior y pedio, sensibilidad y movilidad, antes y después de reducir o inmovilizar.'],
      [B('Estructura en riesgo según la lesión', ('Luxación posterior de cadera y acetábulo', 'Nervio ciático.'), ('Luxación anterior de cadera', 'Nervio y vasos femorales.'), ('Fracturas de pelvis', 'Nervio obturador y vasos pelvianos.'), ('Luxación de rodilla', 'Arteria poplítea y nervio peroneo.'), ('Cuello del peroné, meseta tibial, yeso apretado', 'Nervio peroneo común: pérdida de la dorsiflexión y la eversión.'))],
      ['Pulso ausente o asimétrico después de un traumatismo.', 'Pie caído de aparición nueva.', 'Déficit que aparece después de una reducción o un yeso.'],
      [I('Lesión del miembro inferior'), A('Examinar pulsos, sensibilidad y movilidad'), D('¿Hay déficit vascular?', [F('Reducir o alinear y evaluación vascular urgente')], [A('Registrar el estado neurológico'), F('Reevaluar después de cada maniobra')])],
      'Examen neurovascular', libro('Netter, Atlas de anatomía humana, 8.ª ed., y seminario de traumatología de miembro inferior', 'F. H. Netter; seminario de la cátedra', '', 'Netter 8.ª ed.'))

ficha('cx-nomenclatura-lesiones-tejidos', 'Nomenclatura traumatológica y respuesta de los tejidos a la injuria', ['esguince', 'luxacion', 'contusion', 'neurapraxia', 'seddon', 'cartilago'],
      'Cómo se describe una lesión y por qué cada tejido repara o no. Lesiones fundamentales: contusión (traumatismo cerrado), esguince (lesión ligamentaria), luxación (pérdida completa de la congruencia articular; parcial: subluxación), fractura (interrupción del hueso o cartílago) y luxofractura.',
      ['Descripción de una fractura: hueso y lado; lugar (diáfisis, metáfisis, epífisis, fisis); rasgo (transversal, oblicuo, espiroideo, conminuto, segmentario, avulsión; tallo verde y rodete en niños); desplazamiento según el fragmento distal; angulación; cerrada o expuesta; estado neurovascular.',
       'Esguince: grado I elongación, II rotura parcial, III rotura completa.',
       'Nervio periférico (Seddon): neurapraxia (sin sección, recupera sola), axonotmesis (axón seccionado con envolturas íntegras, regenera alrededor de 1 mm por día), neurotmesis (sección completa, requiere sutura).'],
      ['Radiografía en dos proyecciones incluyendo las articulaciones vecinas.', 'Electromiograma para el seguimiento de la lesión nerviosa.'],
      [B('Cómo responde cada tejido', ('Hueso', 'Consolida en fases inflamatoria, de reparación (callo blando y duro) y de remodelación; corrige angulaciones, no rotaciones.'), ('Cartílago hialino', 'Avascular y aneural, se nutre del líquido sinovial: casi no repara y evoluciona a artrosis.'), ('Tendón', 'Poca capacidad de regeneración; movilización precoz protegida.'), ('Ligamento', 'Inflamación (unas 3 semanas), reparación (6 a 12) y remodelación (meses a años).'), ('Músculo', 'Se desgarra en la unión miotendinosa; la inmovilización atrofia y deja fibrosis: rehabilitar pronto.'))],
      ['Fractura expuesta.', 'Compromiso neurovascular.', 'Neurotmesis: herida cortante con déficit completo.'],
      [I('Describir la lesión'), A('Hueso, segmento, trazo, desplazamiento, angulación y rotación'), D('¿Hay herida o compromiso neurovascular?', [F('Urgencia')], [F('Conducta según estabilidad y articulación comprometida')])],
      'Rutina de descripción', ORR('cap. 3, lesiones de tejidos musculoesqueléticos; nervio periférico según Manual CTO 11.ª ed.'))

ficha('cx-imagenes-musculoesqueleticas', 'Diagnóstico por imágenes y semiología musculoesquelética', ['radiografia', 'resonancia', 'centellograma', 'ecografia', 'artrocentesis', 'liquido sinovial'],
      'Qué estudio pedir y por qué. Primero la anamnesis y el examen (inspección, palpación, rangos de movimiento y pruebas especiales); cada método responde una pregunta distinta.',
      ['Radiografía: primer estudio; cinco densidades (aire, grasa, partes blandas, calcio y metal); poco útil para partes blandas.',
       'TC: fracturas complejas e intraarticulares, pelvis, acetábulo y columna.',
       'RM: médula, discos, ligamentos, meniscos, cartílago, necrosis avascular, edema óseo, tumores e infecciones.',
       'Ecografía: tendones, músculos, derrame, caderas del recién nacido y guía de punción; no atraviesa hueso.',
       'Centellograma con tecnecio 99m: muy sensible y poco específico (metástasis, infección, fractura por estrés). PET: estadificación tumoral.'],
      ['Radiografía en dos proyecciones perpendiculares con las articulaciones vecinas.', 'Hemograma, VSG y PCR si se sospecha infección o inflamación.'],
      [B('Líquido sinovial', ('Normal', 'Transparente, menos de 200 leucocitos/mm³.'), ('No inflamatorio (artrosis)', '200 a 2.000.'), ('Inflamatorio (artritis reumatoide, gota)', '2.000 a 50.000.'), ('Infeccioso', 'Turbio, 75.000 a 100.000 con más de 75 % de polimorfonucleares y glucosa menor del 50 % de la plasmática.'))],
      ['Nunca postergar la artrocentesis ante sospecha de artritis séptica.', 'Gotas de grasa en un hemartros: fractura articular.'],
      [I('Dolor o traumatismo'), A('Anamnesis y examen físico'), A('Radiografía en dos proyecciones'), D('¿Resuelve la pregunta?', [F('Tratar')], [F('TC si es hueso complejo; RM o ecografía si son partes blandas; centellograma si es multifocal u oculto')])],
      'Elección del estudio', ORR('caps. 2 (semiología); imágenes según Silberman y Varaona, cap. 3'))

ficha('cx-fracturas-tobillo', 'Fracturas y luxofracturas de tobillo', ['danis weber', 'maleolo', 'maisonneuve', 'sindesmosis', 'lauge hansen', 'salter harris'],
      'La tibia y el peroné forman la mortaja que contiene al astrágalo. La gravedad de la fractura depende de si se lesiona la sindesmosis.',
      ['Dolor, deformidad e impotencia; buscar heridas y estado neurovascular.',
       'Danis-Weber A: infrasindesmótica, sindesmosis indemne. B: transindesmótica, la más frecuente (alrededor del 50 %). C: suprasindesmótica con lesión de sindesmosis y membrana interósea, la más inestable.',
       'Uni, bi o trimaleolares (el tercer maléolo es el posterior). Maisonneuve: fractura alta del peroné.',
       'En el niño, Salter-Harris: el tipo II es el más frecuente; el V (compresión) puede cerrar el cartílago de crecimiento.'],
      ['Radiografía de frente, perfil y mortaja; incluir todo el peroné si hay dolor medial.', 'TC en trazos articulares complejos.'],
      [B('Tratamiento', ('Luxación asociada', 'Reducir de inmediato con analgesia y controlar la radiografía.'), ('Estables y no desplazadas', 'Bota corta de yeso o férula.'), ('Tipo B', 'Se opera alrededor de la mitad, sobre todo con lesión medial.'), ('Tipo C e inestables', 'Reducción y osteosíntesis.'), ('Niños', 'Salter-Harris I y II: incruento; III y IV pueden requerir cirugía.'))],
      ['Luxación con piel a tensión.', 'Fractura expuesta.', 'Pulso ausente.'],
      [I('Traumatismo de tobillo'), D('¿Está luxado?', [A('Reducción inmediata')], [A('Radiografías')]), D('¿Es inestable o compromete la sindesmosis?', [F('Reducción y osteosíntesis')], [F('Yeso y control radiográfico')])],
      'Fractura de tobillo', SIL('cap. 64, fracturas del tobillo'))

ficha('cx-esguince-tobillo-aquiles', 'Esguince de tobillo y rotura del tendón de Aquiles', ['ottawa', 'peroneoastragalino', 'thompson', 'rice', 'bostezo'],
      'El esguince de tobillo, por inversión forzada, es la lesión traumática más frecuente en la guardia. Se lesionan en orden el ligamento peroneoastragalino anterior, el peroneocalcáneo y el peroneoastragalino posterior.',
      ['Grado I: distensión, sin bostezo. II: rotura parcial, dificultad para caminar. III: rotura completa, inestabilidad y bostezo evidente.',
       'Pruebas: cajón anterior, bostezo, compresión tibioperonea (sindesmosis).',
       'Rotura del Aquiles: dolor como una pedrada, chasquido e imposibilidad de flexión plantar; depresión a 6 a 8 cm de la inserción y Thompson positivo.'],
      ['Reglas de Ottawa: radiografía si hay dolor óseo en el borde posterior o la punta de un maléolo, en la base del 5.º metatarsiano o el navicular, o incapacidad de apoyar.', 'RM si persiste el dolor tras la rehabilitación.'],
      [B('Esguince', ('Primeras 24 a 48 horas', 'Reposo, hielo, compresión y elevación.'), ('Grado I', 'Vendaje o tobillera y apoyo temprano.'), ('Grado II', 'Vendaje compresivo o bota corta y rehabilitación.'), ('Grado III', 'Bota ortopédica 4 a 6 semanas con carga parcial y evaluación por traumatólogo.')),
       B('Aquiles', ('Opciones', 'Yeso en equino o reparación quirúrgica (preferida en jóvenes activos por menor rerrotura).'))],
      ['Dolor medial sin lesión lateral: descartar Maisonneuve.', 'Imposibilidad de apoyar.', 'Dolor persistente: lesión osteocondral del astrágalo.'],
      [I('Torsión de tobillo'), D('¿Cumple criterios de Ottawa?', [A('Radiografía'), D('¿Hay fractura?', [F('Manejo de la fractura')], [F('Tratar como esguince según grado')])], [F('Tratar como esguince según grado')])],
      'Tobillo traumático', ORR('cap. 15, patología del tobillo y pie; Aquiles según Manual CTO 11.ª ed.'))

ficha('cx-fractura-astragalo', 'Fracturas del astrágalo', ['hawkins', 'necrosis avascular del astragalo', 'cuello del astragalo'],
      'El astrágalo está cubierto en gran parte por cartílago, sin inserciones musculares y con irrigación pobre; el cuello es el sitio crítico y la complicación temida es la necrosis avascular.',
      ['La del cuello es alrededor de la mitad: caída de altura o accidente con el pie en flexión dorsal forzada.',
       'Hawkins I: sin desplazamiento. II: con luxación subastragalina. III: con luxación subastragalina y tibioastragalina.',
       'Cuerpo y lesiones osteocondrales del domo: las restantes.'],
      ['Radiografías de tobillo y pie.', 'TC para definir el trazo; RM para la necrosis y las lesiones osteocondrales.'],
      [B('Según Hawkins', ('I', 'Bota de yeso; necrosis cercana al 15 %.'), ('II', 'Reducción urgente o quirúrgica; necrosis 20 a 40 %.'), ('III', 'Urgencia quirúrgica; necrosis 80 a 100 %.')),
       B('Otras', ('Cuerpo y osteocondrales', 'No desplazadas: tratamiento incruento; el resto, cirugía o artroscopia.'))],
      ['Luxación asociada con sufrimiento de la piel.', 'Dolor persistente con colapso: necrosis.'],
      [I('Fractura del astrágalo'), D('¿Está desplazada o luxada?', [F('Reducción urgente y fijación')], [F('Inmovilización sin apoyo y control')])],
      'Fractura del cuello', SIL('cap. 65, lesiones traumáticas del pie'), ['Controles radiográficos buscando necrosis avascular y artrosis.'])

ficha('cx-fracturas-platillos-tibiales', 'Fracturas de los platillos tibiales', ['meseta tibial', 'platillo tibial', 'valgo forzado'],
      'Fracturas articulares del extremo proximal de la tibia. El mecanismo más frecuente es el valgo forzado y el platillo externo es el más afectado.',
      ['Dolor, impotencia funcional, deformidad en valgo o varo y hemartros.', 'Suele combinar trazo marginal y hundimiento central.', 'Puede asociarse a rotura del ligamento lateral interno y del cruzado anterior.', 'Controlar pulsos, temperatura, sensibilidad y el nervio peroneo.'],
      ['Radiografías de frente y perfil.', 'TC para medir hundimiento y planificar.'],
      [B('Tratamiento', ('Objetivo', 'Reducción anatómica estable y movilidad temprana.'), ('Trazo simple', 'Tornillos de esponjosa con arandela.'), ('Con hundimiento', 'Elevación, injerto de esponjosa y a veces placa.'), ('Multifragmentarias', 'Tracción esquelética o fijación según partes blandas.'), ('Lesiones asociadas', 'Conservar meniscos y reparar ligamentos.'))],
      ['Síndrome compartimental.', 'Pulso ausente.', 'Déficit del peroneo.'],
      [I('Valgo forzado con rodilla dolorosa'), A('Examen neurovascular y radiografías'), D('¿Hay hundimiento o desplazamiento?', [A('TC'), F('Reducción abierta, injerto y osteosíntesis')], [F('Inmovilización y descarga')])],
      'Platillo tibial', SIL('cap. 61, fracturas de la diáfisis femoral y lesiones de la rodilla'))

ficha('cx-luxaciones-rodilla-pie', 'Luxaciones de rodilla, rótula y mediopié', ['luxacion de rotula', 'luxacion de rodilla', 'lisfranc', 'chopart', 'arteria poplitea'],
      'Toda luxación es una urgencia. La de rodilla es de alta energía y puede llegar reducida escondiendo una lesión de la arteria poplítea.',
      ['Rótula: hacia lateral, típica en mujeres en la segunda década, con rótula alta o displasia.', 'Rodilla: inestabilidad multidireccional; lesión de arteria poplítea y nervio peroneo.', 'Lisfranc (tarsometatarsiana): puede pasar inadvertida; mirar la alineación del 2.º y 4.º metatarsiano.', 'Chopart: astrágalo-escafoides y calcáneo-cuboides, con deformidad evidente.'],
      ['Radiografía antes y después de reducir.', 'Estudio arterial (angio TC o arteriografía) en la luxación de rodilla.'],
      [B('Tratamiento', ('Rótula, primer episodio', 'Reducir con la rodilla en extensión e inmovilizar; cirugía si hay fragmento osteocondral.'), ('Rótula recidivante', 'Rehabilitación del vasto medial y, si falla, realineación del aparato extensor.'), ('Rodilla', 'Reducción urgente, inmovilización, internación y control vascular; ligamentos en forma diferida.'), ('Lisfranc inestable', 'Fijación con agujas o tornillos.'), ('Chopart', 'Reducción y yeso.'))],
      ['Pulsos asimétricos o isquemia: urgencia vascular.', 'Rodilla muy inestable tras alta energía: pensar en luxación reducida.'],
      [I('Rodilla de alta energía inestable'), A('Reducir y examinar pulsos'), D('¿Pulsos alterados?', [F('Cirugía vascular urgente')], [F('Estudio arterial y observación seriada')])],
      'Luxación de rodilla', CTO('luxaciones; Ramos Vértiz, cap. 8'))

ficha('cx-gonartrosis-dolor-anterior-rodilla', 'Artrosis de rodilla y dolor anterior de rodilla', ['gonartrosis', 'artrosis', 'kellgren', 'ahlback', 'patelofemoral', 'protesis de rodilla'],
      'La artrosis aparece cuando la carga supera la capacidad del cartílago (avascular y aneural): se pierde cartílago, el hueso subcondral se esclerosa y forma osteofitos y quistes. Afecta a la mayoría de los mayores de 65 en algún grado.',
      ['Dolor mecánico, rigidez, pérdida de función y brotes de derrame; examinar cadera y columna por dolor referido.', 'Causas: postraumática, mal eje (varo: compartimento medial; valgo: lateral), sobrepeso, inestabilidad, meniscopatía, inflamatoria o idiopática.', 'Dolor patelofemoral: mujeres, bilateral, empeora en escaleras y al levantarse.'],
      ['Radiografía con carga: pinzamiento, osteofitos, esclerosis y quistes; clasificaciones de Ahlbäck y Kellgren-Lawrence.', 'Axial de rótula; TC para alineación; RM solo ante dudas.'],
      [B('Artrosis', ('Inicial', 'Descenso de peso, ejercicio, kinesiología y analgesia.'), ('Un compartimento con mal eje', 'Osteotomía correctora.'), ('Avanzada', 'Prótesis total (mayores de 65) o unicompartimental en casos seleccionados.')),
       B('Dolor anterior', ('Conservador', 'Resuelve alrededor del 80 %: antiinflamatorios breves y kinesiología durante 3 a 6 meses.'), ('Cirugía', 'Liberación del retináculo lateral u osteotomía de la tuberosidad tibial.'))],
      ['Rodilla roja, caliente y con fiebre: descartar artritis séptica.', 'Dolor en reposo progresivo o masa: descartar tumor.', 'Tras la prótesis: infección o trombosis venosa.'],
      [I('Dolor de rodilla crónico'), A('Examen y radiografía con carga'), D('¿Artrosis con limitación que persiste pese al tratamiento?', [F('Osteotomía o prótesis según edad y compartimento')], [F('Peso, ejercicio, kinesiología y analgesia')])],
      'Gonartrosis', ORR('cap. 14, patología de rodilla'))

ficha('cx-osteoporosis-osteopatias', 'Osteoporosis y otras osteopatías', ['osteoporosis', 'osteopenia', 'osteomalacia', 'raquitismo', 'paget', 'fractura por fragilidad'],
      'Osteoporosis: poco hueso, bien mineralizado. Osteomalacia o raquitismo: hueso sin mineralizar por déficit de vitamina D. La osteoporosis explica las fracturas por traumatismo mínimo del adulto mayor.',
      ['Fracturas típicas: columna, cuello del fémur y radio distal.', 'Osteoporosis: densitometría con T-score de −2,5 o menor (criterio de uso habitual).', 'Osteomalacia: dolor, deformidades y zonas de Looser (síndrome de Milkman).', 'Paget: hueso voluminoso, deformable y frágil, con fosfatasa alcalina muy alta y riesgo de malignización.'],
      ['Radiografía y densitometría.', 'Calcemia, fosfatemia, fosfatasa alcalina, vitamina D y PTH; descartar mieloma y metástasis.'],
      [B('Conducta', ('Fractura de cadera', 'Operar precozmente y después tratar la osteoporosis.'), ('Osteoporosis', 'Calcio, vitamina D, ejercicio, prevención de caídas y antirresortivos según riesgo.'), ('Osteomalacia', 'Reponer vitamina D y corregir la causa.'), ('Paget sintomático', 'Antirresortivos y seguimiento.'))],
      ['Fractura con traumatismo mínimo.', 'Dolor nuevo y rápido en un Paget: sarcoma.', 'Hipercalcemia o anemia: pensar en neoplasia.'],
      [I('Fractura por traumatismo mínimo'), A('Tratar la fractura'), A('Estudiar el metabolismo óseo'), F('Tratamiento antiosteoporótico y prevención de caídas')],
      'Fractura por fragilidad', RV('cap. 9, osteopatías; diagnóstico densitométrico según criterio habitual'))

ficha('cx-osteomielitis', 'Osteomielitis aguda y crónica', ['osteomielitis', 'secuestro', 'absceso de brodie', 'infeccion osea', 'pie diabetico'],
      'Infección del hueso, hematógena o por inoculación directa. En el niño asienta en las metáfisis, sobre todo alrededor de la rodilla, por la circulación venosa lenta. El germen más frecuente es Staphylococcus aureus.',
      ['Aguda en el niño: fiebre brusca, dolor exquisito metafisario, impotencia funcional; el edema y la supuración son tardíos.', 'En el recién nacido y el adulto el cuadro es más larvado.', 'Crónica: secuestro, involucro, cloaca y fístula.', 'Formas: absceso de Brodie, esclerosante de Garré, vertebral (espondilodiscitis).'],
      ['Hemograma, VSG, PCR y hemocultivos antes del antibiótico.', 'RM de elección; centellograma si es multifocal. La radiografía muestra lesión ósea recién a las 2 a 3 semanas.', 'Cultivo de hueso o pus.'],
      [B('Aguda', ('Urgencia', 'Internar, cultivar y empezar antiestafilocócico empírico (ajustar a edad, riesgo y antibiograma).'), ('Duración', 'Endovenoso mientras haya signos inflamatorios y completar al menos 4 a 6 semanas.'), ('Inmovilización', 'Proteger del apoyo por el riesgo de fractura.'), ('Cirugía', 'Absceso subperióstico o intraóseo, o falta de respuesta a las 48 a 72 horas.')),
       B('Crónica', ('Principio', 'Resecar secuestros y tejido necrótico, buena cobertura y antibiótico; retirar el implante infectado cuando corresponde.'))],
      ['Sepsis.', 'Articulación vecina comprometida.', 'Sin mejoría a las 48 a 72 horas.', 'Fístula crónica que cambia de aspecto: carcinoma.'],
      [I('Niño con fiebre y dolor metafisario'), A('PCR, hemocultivos e imágenes'), A('Antibiótico empírico'), D('¿Mejora en 48 a 72 horas y no hay absceso?', [F('Completar tratamiento')], [F('Drenaje quirúrgico')])],
      'Osteomielitis aguda', ORR('cap. 5, infecciones osteoarticulares; Guzmán cap. 18 y Ramos Vértiz cap. 9'))

ficha('cx-artritis-septica-tbc', 'Artritis séptica y tuberculosis osteoarticular', ['artritis septica', 'mal de pott', 'coxalgia', 'artrocentesis', 'gonococo'],
      'Infección articular. Es una urgencia: las enzimas de bacterias y neutrófilos destruyen el cartílago en pocos días. Rodilla y cadera son las más afectadas; predomina Staphylococcus aureus y en el adulto joven hay que pensar en gonococo.',
      ['Dolor a la movilización activa y pasiva, derrame, calor, actitud antálgica y fiebre.', 'Vías: hematógena, por continuidad desde una osteomielitis, o directa (herida, cirugía, infiltración, prótesis).', 'Tuberculosis: evolución lenta, abscesos fríos, síntomas generales; en la columna (mal de Pott) rigidez; en la cadera (coxalgia) limitación de la flexoextensión.'],
      ['Artrocentesis antes del antibiótico: recuento, Gram, cultivo, glucosa y cristales.', 'PCR, VSG y hemocultivos.', 'Ecografía para el derrame de cadera; la radiografía es normal al principio.'],
      [B('Séptica', ('Drenaje', 'Lavado por artroscopia o artrotomía, o punciones repetidas según articulación.'), ('Antibiótico', 'Antiestafilocócico empírico y ajuste por cultivo; gonococo: ceftriaxona.'), ('Prótesis infectada', 'Equipo especializado; muchas veces hay que retirarla.')),
       B('Tuberculosis', ('Base', 'Esquema antituberculoso prolongado, protección articular y cirugía en abscesos, inestabilidad o déficit.'))],
      ['Niño que no mueve el miembro.', 'Inmunosupresión o prótesis.', 'Déficit neurológico en un mal de Pott.'],
      [I('Monoartritis aguda'), A('Artrocentesis'), D('¿Líquido compatible con infección?', [F('Drenaje y antibiótico urgentes')], [F('Estudiar cristales y causas inflamatorias')])],
      'Monoartritis aguda', ORR('cap. 5, infecciones osteoarticulares; Ramos Vértiz cap. 9'))

ficha('cx-escoliosis-deformidades', 'Escoliosis, Scheuermann y espondilolistesis', ['escoliosis', 'cobb', 'risser', 'scheuermann', 'espondilolistesis', 'meyerding'],
      'Deformidades de la columna. La escoliosis estructurada tiene rotación vertebral; la más frecuente es la idiopática del adolescente, en niñas y con curva torácica derecha.',
      ['Test de Adams: giba costal al flexionar el tronco.', 'Escoliosis con dolor, curva dorsal izquierda o déficit: buscar causa secundaria.', 'Scheuermann: cifosis rígida del adolescente con acuñamiento de tres o más vértebras.', 'Espondilolistesis: ístmica en jóvenes (L5-S1), degenerativa en mujeres mayores (L4-L5); grados de Meyerding I a V.'],
      ['Telerradiografía de pie: ángulo de Cobb (menor de 10° es normal) y signo de Risser.', 'RM si hay dolor, curva atípica o déficit.'],
      [B('Escoliosis', ('Observación', 'Curvas leves con control periódico durante el crecimiento.'), ('Corsé', 'Desde unos 30° con crecimiento pendiente.'), ('Cirugía', 'Desde unos 45° sin maduración ósea completa.')),
       B('Otras', ('Scheuermann', 'Corsé; cirugía en curvas mayores de 75°, dolor refractario o progresión.'), ('Espondilolistesis', 'Grados I y II: conservador; mayores, progresivas o con déficit: artrodesis.'))],
      ['Dolor intenso o nocturno en un niño con escoliosis.', 'Progresión rápida.', 'Déficit neurológico.'],
      [I('Asimetría de la espalda'), A('Test de Adams y telerradiografía'), D('¿Cobb mayor de 10° con crecimiento pendiente?', [F('Control, corsé o cirugía según los grados')], [F('Control clínico')])],
      'Escoliosis', CTO('patología de la columna vertebral'))

ficha('cx-amputaciones-munon', 'Amputaciones y muñón', ['amputacion', 'munon', 'miembro fantasma', 'protesis', 'neuroma'],
      'La amputación puede ser primaria (salvar la vida o isquemia irreparable), intermedia (infección grave, mal estado general) o tardía (resultado funcional pobre, tumores, malformaciones).',
      ['Buen muñón: indoloro, cónico, bien almohadillado, de longitud útil, sin retracciones y con la articulación proximal móvil.', 'Dolor del muñón: bursitis, inflamación, mala circulación, ulceración, neuroma, exostosis o adherencias.', 'Dolor del miembro fantasma: por reorganización del sistema nervioso.'],
      ['Examen de piel, cicatriz, trofismo, ejes y estado neurovascular.', 'Radiografía ante dolor óseo; bloqueo diagnóstico ante sospecha de neuroma.'],
      [B('Conducta', ('En urgencia', 'Amputar lo más distal posible dentro de tejido viable, dejando la herida abierta cuando está contaminada.'), ('Posoperatorio', 'Vendaje, posición correcta y movilización temprana para evitar el flexo de cadera o rodilla.'), ('Rehabilitación', 'Equipamiento protésico, kinesiología y apoyo psicológico.'), ('Acortamiento', 'Hasta 3 cm se tolera; de 3 a 6 cm se compensa con realce.'))],
      ['Isquemia o necrosis del colgajo.', 'Infección o gangrena.', 'Úlceras por la prótesis.', 'Síntomas depresivos.'],
      [I('Muñón doloroso'), D('¿Hay causa local?', [F('Tratar la causa o ajustar la prótesis')], [F('Abordar dolor neuropático y miembro fantasma')])],
      'Dolor del muñón', RV('secuelas y muñones defectuosos'))

ficha('cx-tumores-partes-blandas', 'Tumores de partes blandas', ['sarcoma', 'lipoma', 'liposarcoma', 'masa de partes blandas'],
      'Tumores del tejido celular subcutáneo, fascias, músculos, tendones y sinovial de los miembros y el retroperitoneo. Pueden ser benignos, intermedios (infiltran sin metastatizar) o malignos.',
      ['Benignos frecuentes: lipoma, dermatofibroma, neurinoma. Malignos más frecuentes: liposarcoma y fibrosarcoma.', 'Predominan en los miembros, sobre todo inferiores.', 'Sospechar malignidad: masa mayor de 5 cm, profunda, que crece o recidiva.'],
      ['Ecografía como orientación; RM del segmento.', 'Biopsia planificada con el cirujano que va a operar.', 'TC de tórax si es maligno.'],
      [B('Tratamiento', ('Benignos', 'Observación o resección marginal.'), ('Sarcomas', 'Resección con márgenes amplios en centro de referencia, con radioterapia según tamaño y grado.'), ('Metástasis', 'Tratamiento sistémico y cirugía de metástasis pulmonares seleccionadas.'))],
      ['Masa profunda mayor de 5 cm.', 'Crecimiento rápido.', 'Dolor o recidiva.', 'No resecar sin estudiar una masa sospechosa.'],
      [I('Masa de partes blandas'), D('¿Mayor de 5 cm, profunda o en crecimiento?', [A('RM'), F('Biopsia planificada y derivación')], [F('Ecografía y control o resección')])],
      'Masa de partes blandas', SIL('cap. 35, tumores de partes blandas'))

ficha('cx-cadera-infantil-congenitas', 'Cadera infantil y lesiones congénitas del miembro inferior', ['displasia de cadera', 'ortolani', 'barlow', 'pavlik', 'perthes', 'epifisiolisis', 'pie bot', 'pie zambo', 'sinovitis transitoria'],
      'Principales cuadros según la edad: displasia del desarrollo de la cadera (recién nacido y lactante), sinovitis transitoria (3 a 8 años), enfermedad de Legg-Calvé-Perthes (sobre todo 4 a 8 años) y epifisiólisis femoral proximal (adolescente). El pie zambo es la deformidad congénita del pie más frecuente.',
      ['Displasia: más en niñas y cadera izquierda; riesgo por presentación de nalgas, antecedente familiar, primogénito y oligohidramnios. Ortolani reduce una cadera luxada; Barlow luxa una inestable; abducción limitada.',
       'Sinovitis transitoria: dolor y cojera de comienzo brusco tras una infección viral; autolimitada. Es de exclusión.',
       'Perthes: osteonecrosis de la cabeza femoral en crecimiento; varones, cojera insidiosa y limitación de la abducción y la rotación interna.',
       'Epifisiólisis: adolescente varón, con obesidad o trastorno endocrino; dolor que puede irradiarse a la rodilla y limitación de la rotación interna.',
       'Pie zambo: equino, varo y aducto; diagnóstico clínico, bilateral en la mitad.'],
      ['Ecografía de caderas en el lactante pequeño; radiografía desde alrededor de los 4 meses.', 'Radiografías de ambas caderas de frente y axial; RM para el Perthes inicial.', 'PCR y artrocentesis si no se puede descartar artritis séptica.'],
      [B('Displasia', ('Menor de 6 meses', 'Arnés de Pavlik.'), ('6 a 24 meses', 'Reducción cerrada y yeso; si fracasa, abierta.'), ('Mayor de 24 meses', 'Reducción abierta y osteotomías.')),
       B('Otras', ('Sinovitis transitoria', 'Reposo y analgesia.'), ('Perthes', 'Observación en los de buen pronóstico; ortesis u osteotomía para centrar la cabeza en los de mal pronóstico.'), ('Epifisiólisis', 'Sin apoyo y fijación in situ.'), ('Pie zambo', 'Corrección progresiva precoz con yesos y, si hace falta, cirugía.'))],
      ['Niño con fiebre que no apoya: artritis séptica.', 'Adolescente con dolor de rodilla: examinar siempre la cadera.'],
      [I('Niño con cojera'), D('¿Fiebre o aspecto séptico?', [F('Descartar artritis séptica con urgencia')], [D('¿Adolescente con rotación interna limitada?', [F('Radiografías: epifisiólisis, sin apoyo')], [F('Considerar sinovitis transitoria o Perthes')])])],
      'Cojera en la infancia', CTO('ortopedia infantil y del adolescente'))

ficha('cx-artrosis-necrosis-cadera', 'Artrosis de cadera y necrosis avascular de la cabeza femoral', ['coxartrosis', 'necrosis avascular', 'osteonecrosis', 'protesis de cadera'],
      'Coxartrosis: desgaste articular de la cadera. Necrosis avascular: muerte ósea de la cabeza femoral por traumatismo (fractura intracapsular, luxación) o por enfermedades que alteran su irrigación; el alcohol y los corticoides son los factores más frecuentes.',
      ['Artrosis: dolor inguinal que puede irradiarse a la rodilla, mecánico; se pierde primero la rotación interna, luego la abducción y la flexión.',
       'Necrosis: varón de edad media, dolor sordo en ingle, nalga o rodilla, con rotación interna dolorosa; bilateral en la mitad o más.'],
      ['Radiografía de pelvis y cadera: pinzamiento, osteofitos, esclerosis y geodas (Kellgren-Lawrence 0 a 4).', 'Necrosis: radiografía de ambas caderas (línea subcondral, colapso); la RM es el estudio precoz (signo de la doble línea).'],
      [B('Artrosis', ('Sin cirugía', 'Educación, ejercicio, descenso de peso, ayuda para la marcha y analgesia.'), ('Avanzada', 'Artroplastia total de cadera ante dolor y limitación que persisten.')),
       B('Necrosis avascular', ('Sin colapso', 'Tratar el factor de riesgo y considerar preservación de la cabeza (descompresión).'), ('Con colapso', 'Artroplastia.'))],
      ['Dolor de cadera con corticoides o alcohol y radiografía normal: pedir RM.', 'Prótesis dolorosa o con fiebre: infección.'],
      [I('Dolor inguinal crónico'), A('Examen y radiografías de ambas caderas'), D('¿Radiografía normal con factores de riesgo?', [F('RM por posible necrosis')], [F('Tratar la artrosis según la limitación')])],
      'Cadera dolorosa del adulto', ORR('cap. 13, patología de pelvis y cadera; necrosis avascular según Manual CTO 11.ª ed.'))
