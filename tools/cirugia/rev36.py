# -*- coding: utf-8 -*-
"""Huecos del programa detectados por unidad. Redactadas sobre la Guia Completa de cada UP y sus fuentes."""
import json, os
from base import I, A, F, D

NUEVAS = []
CONTENIDO = {}
_U = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'flashcards_cirugia.json'), encoding='utf8'))['meta']['unidades']


def B(titulo, *pasos):
    return {'titulo': titulo, 'pasos': [{'etiqueta': e, 'texto': t} for e, t in pasos]}


def libro(guia, sociedad, anio=''):
    return {'guia': guia, 'sociedad': sociedad, 'anio': anio, 'archivo': guia, 'tipo': 'libro'}


def ficha(pid, up, titulo, alias, definicion, diagnostico, estudios, tratamiento, banderas, nodos, alg, fuente):
    NUEVAS.append({'id': pid, 'area': 'cirugia', 'titulo': titulo, 'alias': alias, 'up': [up], 'unidad': _U[up], 'estado': 'guia',
                   'definicion': definicion, 'diagnostico': diagnostico, 'estudios': estudios, 'tratamiento': tratamiento,
                   'banderas': banderas, 'algoritmo': {'titulo': alg, 'nodos': nodos}, 'fuente': fuente})


ficha('cx-asepsia-bioseguridad', 'cx1', 'Asepsia, antisepsia, bioseguridad y quirófano', ['bioseguridad', 'esterilizacion', 'autoclave', 'cortopunzante', 'quirofano', 'equipo quirurgico'],
      'Asepsia: impedir que los gérmenes lleguen al sitio operatorio. Antisepsia: reducirlos en tejidos vivos. Desinfección: actúa sobre objetos y no asegura destruir esporas. Esterilización: destruye toda forma de vida, esporas incluidas.',
      ['Precauciones estándar: todo paciente se considera potencialmente infeccioso.',
       'Equipo estéril: cirujano, ayudantes e instrumentador. No estéril: anestesiólogo y circulante.',
       'Zonas: no restringida, semirrestringida (ambo, gorro y barbijo) y restringida (campo estéril y circulación mínima).',
       'Heridas por contaminación: limpia, limpia-contaminada, contaminada y sucia; predicen el riesgo de infección.'],
      ['Indicadores químicos y biológicos para controlar la esterilización.', 'Ante accidente con cortopunzante: serologías del trabajador y de la fuente.'],
      [B('Métodos', ('Autoclave a vapor (121 a 134 °C)', 'El método de referencia para instrumental y textiles.'), ('Óxido de etileno o plasma de peróxido', 'Material sensible al calor.'), ('Glutaraldehído u ortoftalaldehído', 'Desinfección de alto nivel de endoscopios.'), ('Piel', 'Clorhexidina con alcohol o iodopovidona; no rasurar con hoja.')),
       B('Accidente cortopunzante', ('Inmediato', 'Lavar con agua y jabón, sin exprimir.'), ('Después', 'Notificar y evaluar profilaxis posexposición (VIH y hepatitis B) en las primeras horas.'), ('Prevención', 'No reencapuchar agujas, descartador rígido y vacuna contra hepatitis B.'))],
      ['Guante o camisolín contaminado: cambiarlo.', 'Accidente con paciente fuente positivo o desconocido: no demorar la profilaxis.'],
      [I('Material o superficie a tratar'), D('¿Va a entrar en tejido estéril?', [F('Esterilización')], [D('¿Es tejido vivo?', [F('Antisepsia')], [F('Desinfección')])])],
      'Qué método usar', libro('Giménez, Cirugía 2.ª ed., cap. 9; Michans, Cirugía 5.ª ed. (bioseguridad)', 'M. E. Giménez (dir.); Michans', '2025'))

ficha('cx-anestesia-neuroaxial-general', 'cx1', 'Anestesia neuroaxial, anestesia general y sus accidentes', ['raquidea', 'peridural', 'guedel', 'hipertermia maligna', 'propofol', 'cefalea pospuncion'],
      'La anestesia puede ser local, regional (troncular, plexual o neuroaxial) o general. La raquídea deposita el anestésico en el espacio subaracnoideo, por debajo de L2; la peridural, fuera de la duramadre.',
      ['Anestesia general: inducción, mantenimiento y recuperación.', 'Monitorización mínima: ECG, presión arterial, oximetría y capnografía.', 'Ayuno habitual: 8 horas para sólidos y 2 para líquidos claros.', 'Valoración previa: clase ASA y vía aérea.'],
      ['Evaluación preanestésica y laboratorio según edad y comorbilidad.', 'Coagulación y antiagregantes o anticoagulantes antes de un bloqueo neuroaxial.'],
      [B('Fármacos', ('Inductores', 'Propofol; ketamina o etomidato en el inestable.'), ('Inhalatorios', 'Sevoflurano, desflurano, isoflurano.'), ('Opioides', 'Fentanilo, remifentanilo, morfina.'), ('Relajantes', 'Succinilcolina; rocuronio, atracurio.'), ('Reversores', 'Naloxona, flumazenil, sugammadex, neostigmina.')),
       B('Accidentes', ('Hipertermia maligna', 'Suspender el desencadenante y dar dantroleno.'), ('Hipotensión por bloqueo neuroaxial', 'Cristaloides y vasoactivos.'), ('Cefalea pospunción', 'Reposo, hidratación y, si persiste, parche hemático.'), ('Toxicidad por anestésico local', 'Suspender, oxígeno, controlar convulsiones y emulsión lipídica.'), ('Anafilaxia', 'Adrenalina.'))],
      ['Rigidez, fiebre y CO₂ espirado alto.', 'Zumbidos, sabor metálico o convulsión tras un bloqueo.', 'Hipotensión y urticaria tras la inducción.'],
      [I('Problema durante la anestesia'), D('¿Rigidez, hipertermia y CO₂ alto?', [F('Dantroleno y soporte')], [D('¿Síntomas neurológicos tras anestésico local?', [F('Suspender, oxígeno y lípidos')], [F('Evaluar anafilaxia y bloqueo alto')])])],
      'Urgencias anestésicas', libro('Giménez, Cirugía 2.ª ed., cap. 7, Anestesiología', 'M. E. Giménez (dir.), Editorial Médica Panamericana', '2025'))

ficha('cx-estres-preoperatorio', 'cx2', 'Estrés preoperatorio y alto riesgo psicológico', ['ansiedad preoperatoria', 'selye', 'sindrome general de adaptacion', 'adaptacion'],
      'Reacción emocional, cognitiva y fisiológica ante la anticipación de una cirugía. Un nivel moderado de ansiedad es adaptativo. Selye describe alarma, resistencia y agotamiento.',
      ['Adaptación normal: ansiedad proporcionada, pregunta, entiende y colabora.', 'Adaptación anormal: negación masiva o pánico, insomnio, rechazo, regresión o ideas catastróficas.', 'Alto riesgo: ansiedad intensa, antecedente psiquiátrico, miedo extremo a no despertar, abuso de sustancias, falta de apoyo y experiencias médicas traumáticas.'],
      ['Entrevista clínica: miedos concretos, antecedentes y red de apoyo.'],
      [B('Intervención', ('La más eficaz', 'Información clara, en lenguaje sencillo y con espacio para preguntar.'), ('Acompañamiento', 'Familia y equipo.'), ('Alto riesgo', 'Interconsulta con salud mental.'), ('Fármacos', 'Ansiolíticos en la premedicación según indicación; no reemplazan la información.'))],
      ['Ideas de muerte o riesgo suicida.', 'Rechazo total o incapacidad para consentir.'],
      [I('Paciente que va a operarse'), D('¿Indicadores de alto riesgo?', [F('Salud mental y plan específico')], [F('Información, escucha y acompañamiento')])],
      'Evaluación psicológica', libro('Giacomantone y Mejía, Estrés preoperatorio y riesgo quirúrgico', 'E. Giacomantone y A. Mejía', '1994'))

ficha('cx-estomago-operado-complicaciones', 'cx3', 'Estómago operado: complicaciones mecánicas, fístula gastroyeyunocólica y vólvulo', ['fistula gastroyeyunocolica', 'volvulo gastrico', 'borchardt', 'invaginacion yeyunogastrica', 'diarrea posvagotomia'],
      'Trastornos que aparecen después de una cirugía gástrica: intraoperatorios, posoperatorios inmediatos y secuelas alejadas. Antes de atribuir síntomas a una secuela funcional hay que descartar una causa mecánica.',
      ['Fístula gastroyeyunocólica: úlcera de la boca anastomótica perforada en el colon; diarrea, pérdida de peso, halitosis o eructos fecaloides.', 'Invaginación yeyunogástrica: vómitos, dolor y a veces hematemesis.', 'Vólvulo gástrico: órgano-axial (el más frecuente) o mesentérico-axial. Tríada de Borchardt: dolor epigástrico brusco, arcadas sin vómito e imposibilidad de pasar la sonda.', 'Diarrea posgastrectomía o posvagotomía: suele ceder antes del año.'],
      ['Colon por enema: el estudio más fiable para la fístula gastroyeyunocólica.', 'Endoscopia, estudio contrastado y TC.'],
      [B('Conducta', ('Fístula', 'Nutrición y resección del sector comprometido.'), ('Vólvulo', 'Urgencia: descompresión, reducción, fijación y reparación del hiato.'), ('Invaginación', 'Reoperación.'), ('Diarrea funcional', 'Dieta, sin lácteos ni azúcares simples; no operar antes del año.'))],
      ['Tríada de Borchardt.', 'Desnutrición progresiva.', 'Hematemesis en un gastrectomizado.'],
      [I('Síntomas tras gastrectomía'), D('¿Hay causa mecánica?', [F('Corregirla, de urgencia si hay compromiso vascular')], [F('Manejo dietético y médico; revaluar')])],
      'Estómago operado', libro('Michans, Cirugía 5.ª ed.; Galindo, Cirugía Digestiva (SACD), II-217', 'Michans; F. Galindo (SACD)'))

ficha('cx-criptitis-papilitis-cuerpos-extranos', 'cx4', 'Criptitis, papilitis y cuerpos extraños anorrectales', ['criptitis', 'papilitis', 'papila hipertrofica', 'cuerpo extrano rectal'],
      'En la línea pectínea están las criptas de Morgagni, donde desembocan las glándulas anales, y las papilas. La criptitis es la inflamación de una cripta; la papilitis, la de una papila, que puede hipertrofiarse.',
      ['Criptitis: dolor o ardor al defecar y sensación de cuerpo extraño.', 'Papilitis: prurito y tumorcito que puede prolapsar; acompaña a la fisura crónica.', 'Cuerpo extraño: consulta tardía, dolor, proctorragia; sepsis si hay perforación.'],
      ['Inspección, tacto rectal suave y anoscopia.', 'Radiografía de abdomen, pelvis y tórax antes de extraer un cuerpo extraño.', 'Anatomía patológica para diferenciar una papila de un pólipo.'],
      [B('Criptitis y papilitis', ('Médico', 'Higiene, baños de asiento y fibra.'), ('Cirugía', 'Absceso, fístula o papila molesta.')),
       B('Cuerpo extraño', ('Bajo y pequeño', 'Extracción con anestesia local y dilatación.'), ('Grande o alto', 'Anestesia regional o general, o endoscopia.'), ('Perforación o imposibilidad', 'Cirugía con sutura, lavado y colostomía de protección.'), ('Después', 'Rectosigmoidoscopia obligatoria.'))],
      ['Neumoperitoneo, peritonitis o sepsis.', 'Sospecha de transporte de drogas: riesgo tóxico.'],
      [I('Cuerpo extraño rectal'), A('Radiografías'), D('¿Perforación?', [F('Cirugía urgente')], [A('Extracción según tamaño y altura'), F('Rectosigmoidoscopia de control')])],
      'Cuerpo extraño', libro('Michans, Cirugía 5.ª ed.; SACP, Enfermedades del colon, recto y ano', 'Michans; Sociedad Argentina de Coloproctología'))

ficha('cx-trauma-hepatico-hemobilia', 'cx5', 'Trauma hepático y pancreático, ruptura hepática y hemobilia', ['trauma hepatico', 'trauma pancreatico', 'hemobilia', 'quincke', 'pringle', 'packing'],
      'El hígado es friable y muy vascularizado, y es de las vísceras que más se lesionan. El manejo lo define sobre todo la hemodinamia. Hemobilia: sangrado hacia la vía biliar.',
      ['Seguir el ABCDE; dividir en compensado o descompensado y en cerrado o abierto.', 'Ruptura espontánea: hepatocarcinoma, adenoma, hemangioma grande, preeclampsia o HELLP, quiste hidatídico.', 'Hemobilia: tríada de Quincke (dolor en hipocondrio derecho, ictericia y hemorragia digestiva alta).', 'Páncreas: sospechar por trauma de volante o manubrio.'],
      ['FAST y TC con contraste en el estable.', 'Gravedad: AAST y WSES.', 'Colangiorresonancia o CPRE para el conducto pancreático; arteriografía en la hemobilia.'],
      [B('Hígado', ('Estable', 'Tratamiento no operatorio en un centro con TC, hemodinamia y quirófano disponibles; embolización si hay extravasación.'), ('Inestable o peritonitis', 'Laparotomía: empaquetamiento, maniobra de Pringle, hemostasia y control del daño.')),
       B('Otros', ('Hemobilia', 'Embolización angiográfica.'), ('Páncreas sin lesión del conducto', 'Drenaje.'), ('Páncreas con lesión del conducto', 'Resección o drenaje interno.'))],
      ['Inestabilidad hemodinámica.', 'Caída del hematocrito en los controles.', 'Hemorragia digestiva tras un trauma o una punción hepática.'],
      [I('Trauma abdominal con lesión hepática'), D('¿Hemodinámicamente compensado y sin peritonitis?', [A('TC con contraste'), F('Manejo no operatorio y embolización si sangra')], [F('Laparotomía con control del daño')])],
      'Trauma hepático', libro('Giménez, Cirugía 2.ª ed., cap. 79-4; Galindo, Cirugía Digestiva (SACD)', 'M. E. Giménez (dir.); F. Galindo', '2025'))

ficha('cx-trauma-escrotal-orquitis', 'cx6', 'Traumatismo testicular, orquitis y torsión de hidátide', ['traumatismo testicular', 'orquitis', 'hidatide de morgagni', 'punto azul', 'hematocele'],
      'Causas de escroto agudo que se diferencian de la torsión testicular: trauma, orquitis y torsión del apéndice testicular.',
      ['Trauma: dolor intenso, equimosis y aumento de volumen; lo clave es la rotura de la albugínea.', 'Orquitis viral: días después de una parotiditis, en pospúberes, con fiebre.', 'Torsión de hidátide: niño prepuberal, dolor en el polo superior, punto azul y reflejo cremastérico presente.'],
      ['Ecografía Doppler urgente en todo trauma cerrado.'],
      [B('Conducta', ('Rotura de albugínea o hematocele grande', 'Exploración quirúrgica precoz con evacuación y sutura.'), ('Contusión simple', 'Analgesia, reposo, hielo y suspensor.'), ('Orquitis viral', 'Sintomático; riesgo de atrofia y de infertilidad si es bilateral.'), ('Hidátide', 'Reposo y antiinflamatorios.'))],
      ['Duda con torsión testicular: explorar.', 'Testículo no palpable por hematocele a tensión.'],
      [I('Escroto agudo'), D('¿No se puede descartar torsión?', [F('Exploración quirúrgica urgente')], [D('¿Trauma con rotura de albugínea?', [F('Reparación quirúrgica')], [F('Tratamiento médico según causa')])])],
      'Escroto agudo', libro('Schwartz 10.ª ed., cap. 40; Manual de Urología SCHU 3.ª ed.; Harrison', 'Schwartz; SCHU', '2025'))

ficha('cx-niveles-ganglionares-cuello', 'cx7', 'Niveles ganglionares del cuello', ['niveles ganglionares', 'virchow', 'vaciamiento cervical', 'delfico', 'triangulo posterior'],
      'Mapa para localizar una adenopatía, estimar su origen y planificar un vaciamiento.',
      ['I: submentoniano (IA) y submandibular (IB).', 'II: yugular alto, de la base del cráneo al hioides; el nervio espinal separa IIA (adelante) de IIB (atrás).', 'III: yugular medio, del hioides al cricoides.', 'IV: yugular bajo, del cricoides a la clavícula.', 'V: triángulo posterior, entre el esternocleidomastoideo y el trapecio (VA arriba y VB abajo del cricoides).', 'VI: compartimento central (pretraqueales, paratraqueales y délfico).'],
      ['Ecografía con punción con aguja fina; TC o RM.', 'Examen de vías aerodigestivas superiores antes de cualquier biopsia abierta.'],
      [B('Qué drena cada zona', ('IA', 'Piso de boca, labio inferior y punta de la lengua.'), ('IB', 'Cavidad oral y cara anterior.'), ('II', 'Cavidad oral, orofaringe y nasofaringe.'), ('III', 'Laringe e hipofaringe.'), ('IV y VI', 'Tiroides, laringe e hipofaringe.'), ('Virchow (supraclavicular izquierdo)', 'Pensar en tumor abdominal o torácico.'))],
      ['Ganglio duro y fijo en mayor de 40 fumador: metástasis hasta demostrar lo contrario.', 'No hacer biopsia abierta como primer paso.'],
      [I('Adenopatía cervical persistente'), A('Localizar el nivel y examinar vías aerodigestivas'), A('Ecografía y punción'), F('Buscar el primario según el nivel')],
      'Estudio de una adenopatía', libro('Giménez, Cirugía 2.ª ed., cap. 25; Schwartz 10.ª ed., cap. 18', 'M. E. Giménez (dir.); Schwartz', '2025'))

ficha('cx-via-aerea-dificil', 'cx7', 'Vía aérea difícil y dispositivos', ['via aerea dificil', 'lemon', 'mallampati', 'cormack', 'canula', 'cricotiroidotomia'],
      'Situación en la que se anticipa o se encuentra dificultad para ventilar con máscara o intubar. Se prepara un plan escalonado.',
      ['Predictores: apertura bucal limitada, Mallampati alto, distancia tiromentoniana corta, cuello corto o rígido, obesidad, intubación difícil previa, masas, infecciones o trauma.', 'LEMON: mirar, evaluar la regla 3-3-2, Mallampati, obstrucción y movilidad del cuello.', 'Cormack-Lehane gradúa la visión laringoscópica.'],
      ['Capnografía para confirmar la posición del tubo.'],
      [B('Plan', ('A', 'Laringoscopia directa.'), ('B', 'Videolaringoscopio o dispositivo supraglótico.'), ('C', 'Cricotiroidotomía si no se puede intubar ni oxigenar.')),
       B('Dispositivos', ('Bolsa y máscara', 'Técnica C-E a una o dos manos.'), ('Cánula orofaríngea', 'No en el paciente consciente.'), ('Cánula nasofaríngea', 'No si se sospecha fractura facial o de base de cráneo.'), ('Definitiva', 'Tubo con balón en tráquea: orotraqueal, nasotraqueal o quirúrgica.'))],
      ['Estridor o hematoma cervical en expansión.', 'Desaturación que no remonta.'],
      [I('Necesidad de vía aérea'), A('Oxigenar y evaluar predictores'), D('¿Se logra intubar?', [F('Confirmar con capnografía')], [D('¿Se puede oxigenar?', [F('Videolaringoscopio o supraglótico y pedir ayuda')], [F('Vía aérea quirúrgica')])])],
      'No intubable', libro('ATLS 11.ª ed.; práctico de vía aérea de la cátedra', 'American College of Surgeons', '2025'))

ficha('cx-trauma-cinematica', 'cx9', 'Cinemática del trauma y criterios de alta energía', ['cinematica', 'alta energia', 'mecanismo de lesion', 'indice de shock', 'enfermedad trauma', 'triada letal'],
      'El trauma es una enfermedad, con causas y prevención. La cinemática permite anticipar las lesiones según el mecanismo.',
      ['Alta energía: caída desde altura (el ATLS 11 usa más de 3 m en el triaje), intrusión importante del habitáculo, eyección, muerte de un acompañante, atropello o choque en moto.', 'Choque de vehículo: cráneo, columna cervical, tórax, vísceras y fractura de Chance.', 'Caída de altura: calcáneo, columna, pelvis y aorta.', 'Atropello: miembros inferiores, pelvis, cráneo y tronco.', 'Explosión: pulmón, oído, proyectiles y quemaduras.', 'Huésped de riesgo: embarazo avanzado, niños, mayores y anticoagulados. Pensar si hubo una causa médica previa.'],
      ['Índice de shock (frecuencia cardíaca sobre presión sistólica) mayor de 0,9 a 1: shock oculto.', 'Laboratorio, grupo, gases con déficit de bases, ECG y prueba de embarazo.'],
      [B('Prioridades', ('Secuencia', 'xABCDE.'), ('Evitar la tétrada letal', 'Acidosis, hipotermia, coagulopatía e hipocalcemia.'), ('Derivación', 'Alta energía o huésped de riesgo: centro de trauma.'))],
      ['Mecanismo grave con paciente aparentemente estable.', 'Anticoagulado con traumatismo de cráneo.'],
      [I('Traumatizado'), A('xABCDE y mecanismo'), D('¿Alta energía o huésped de riesgo?', [F('Centro de trauma y búsqueda dirigida de lesiones')], [F('Evaluación y reevaluación según hallazgos')])],
      'Triaje por mecanismo', libro('ATLS 11.ª ed., cap. 1; seminario de politrauma de la cátedra', 'American College of Surgeons', '2025'))

ficha('cx-trasplante-rechazo-seguimiento', 'cx9', 'Trasplante: donantes, rechazo, inmunosupresión y seguimiento', ['donante vivo', 'rechazo', 'inmunosupresion', 'tacrolimus', 'incucai', 'isquemia fria', 'hla'],
      'Reemplazo de un órgano o tejido. El donante puede ser cadavérico (muerte encefálica o paro cardíaco) o vivo (riñón o parte del hígado; en Argentina pariente hasta cuarto grado, cónyuge, conviviente o donación cruzada).',
      ['Compatibilidad: ABO, HLA y prueba cruzada; una prueba cruzada positiva contraindica.', 'Rechazo hiperagudo: anticuerpos preformados, en minutos. Agudo: sobre todo linfocitos T, días a meses. Crónico: daño vascular lento.', 'Contraindicaciones: infección activa y cáncer, con excepciones definidas.'],
      ['Cribado infeccioso: CMV, EBV, hepatitis B y C, VIH, herpes, varicela y tuberculosis.', 'Controles de función del injerto y niveles de inmunosupresores.', 'Isquemia fría aproximada: corazón y pulmón 4 a 6 h, hígado 12 a 18 h, riñón 24 a 30 h.'],
      [B('Inmunosupresión', ('Esquema', 'Corticoides, inhibidores de calcineurina (tacrolimus, ciclosporina) y antimetabolitos.'), ('Precio', 'Infecciones, cáncer y linfomas, nefrotoxicidad, hipertensión, diabetes y riesgo cardiovascular.')),
       B('Seguimiento', ('Inmediato', 'Sangrado, trombosis, fuga o estenosis de la anastomosis y función retrasada.'), ('Largo plazo', 'Adherencia, controles, prevención de infecciones, tamizaje de cáncer y salud mental.'))],
      ['Caída brusca de la función del injerto.', 'Fiebre en un inmunosuprimido.', 'Abandono de la medicación.'],
      [I('Trasplantado con deterioro del injerto'), A('Niveles, infección e imágenes vasculares'), D('¿Hay causa vascular, de la vía o infecciosa?', [F('Tratarla')], [F('Biopsia y tratamiento del rechazo')])],
      'Disfunción del injerto', libro('Giménez, Cirugía 2.ª ed., cap. 94; Ley 27.447; apuntes de trasplante de la cátedra', 'M. E. Giménez (dir.)', '2025'))

ficha('cx-donacion-comunicacion-equipo', 'cx9', 'Donación: entrevista familiar, comunicación y equipo', ['comunicacion de la muerte', 'entrevista de donacion', 'no verbal', 'duelo', 'promocion de la donacion', 'ley 27447'],
      'Comunicar la muerte y hablar de donación son dos actos distintos. En Argentina rige la Ley 27.447: los mayores de 18 años son donantes salvo constancia en contrario.',
      ['Antes: muerte confirmada y comprendida; hablar junto al coordinador, en lugar íntimo y sin interrupciones.', 'No verbal: sentados a la misma altura, mirada, postura abierta, sin apuro, respetar silencios y llanto.', 'Verbal: palabras claras (murió), frases cortas, sin jerga; llamar a la persona fallecida por su nombre.', 'Motivos de negativa: voluntad contraria, no comprender la muerte encefálica, temor por el cuerpo, desconocer la voluntad, problemas con el hospital.'],
      ['Verificar la voluntad registrada.'],
      [B('Equipo y familia', ('Relación de ayuda', 'Respeto, empatía y autenticidad, sin juicios.'), ('Familia', 'Acompañar sin coaccionar y dar tiempo.'), ('Equipo', 'Prevenir el desgaste: capacitación, apoyo entre pares y espacios para hablarlo.'), ('Promoción', 'Informar, facilitar el registro de la voluntad y sostener la confianza.'))],
      ['Pedir la donación antes de que se comprenda la muerte.', 'Eufemismos que dan falsas esperanzas.'],
      [I('Muerte encefálica certificada'), A('Comunicar la muerte'), D('¿La familia la comprendió?', [F('Entrevista de donación con el coordinador')], [F('Aclarar, acompañar y dar tiempo')])],
      'Entrevista familiar', libro('ATLS 11.ª ed.; Organización Nacional de Trasplantes (comunicación en situaciones críticas); Ley 27.447', 'ACS; ONT', '2025'))

ficha('cx-derivaciones-urinarias', 'cx11', 'Derivaciones urinarias tras la cistectomía', ['derivaciones urinarias', 'bricker', 'neovejiga', 'ureterostomia', 'conducto ileal'],
      'Formas de conducir la orina cuando se extirpa o se anula la vejiga.',
      ['Conducto ileal (Bricker): el más usado; estoma y bolsa.', 'Neovejiga ortotópica: reservorio intestinal unido a la uretra; requiere uretra libre de tumor, buena función renal y hepática y colaboración.', 'Reservorio continente cutáneo: autosondaje.', 'Ureterostomía cutánea: la más simple; añosos o paliativa.', 'Ureterosigmoidostomía: casi en desuso.'],
      ['Función renal y hepática antes de elegir.', 'Control de electrolitos, estado ácido-base, vitamina B12 e imágenes de la vía urinaria.'],
      [B('Elección y cuidados', ('No hacer continente', 'Margen uretral con tumor, falla renal o hepática, deterioro cognitivo o motor, o expectativa corta; la edad sola no contraindica.'), ('Antes', 'Marcar el estoma e informar sobre imagen corporal y sexualidad.'), ('Después', 'Cuidado del estoma, hidratación y apoyo.'))],
      ['Acidosis metabólica hiperclorémica.', 'Fiebre o dolor lumbar: infección u obstrucción.', 'Filtración o estenosis ureteroileal.'],
      [I('Paciente para cistectomía'), D('¿Cumple requisitos para reservorio continente y lo desea?', [F('Neovejiga o reservorio continente')], [F('Conducto ileal o ureterostomía')])],
      'Elección de la derivación', libro('Manual de Urología SCHU 3.ª ed., cap. 25; Smith y Tanagho 18.ª ed.', 'SCHU; Smith y Tanagho', '2025'))

ficha('cx-fracturas-humero-codo', 'cx1', 'Fracturas de húmero y lesiones del codo', ['supracondilea', 'gartland', 'volkmann', 'luxacion de codo', 'cupula radial', 'nervio radial', 'hueter'],
      'El codo reúne tres articulaciones (humerocubital, humerorradial y radiocubital superior). En extensión, olécranon, epitróclea y epicóndilo están en línea; en flexión forman un triángulo (Hueter), que las lesiones deforman.',
      ['Supracondílea del niño: caída sobre la mano con el codo extendido; Gartland I a IV.', 'Supraintercondílea del adulto: caída sobre el codo; es articular.', 'Luxación posterior de codo: se altera el triángulo de Hueter.', 'Cabeza radial: dolor a la rotación y hemartrosis.', 'Diáfisis humeral: vigilar el nervio radial (extensión de muñeca y dedos).'],
      ['Radiografía de frente y perfil con las articulaciones vecinas.', 'Examen de pulso, relleno capilar y de los nervios radial, mediano y cubital antes y después de reducir.'],
      [B('Conducta', ('Supracondílea desplazada', 'Urgencia: reducción y clavijas, con control del pulso.'), ('Supraintercondílea', 'Quirúrgica, con reducción anatómica.'), ('Luxación posterior', 'Reducción cerrada y férula braquiopalmar unas 3 semanas.'), ('Cabeza radial', 'Cabestrillo y movilidad precoz; cirugía si bloquea.'), ('Diáfisis humeral', 'En general tratamiento incruento; cirugía en expuestas, lesión vascular o inestabilidad.'))],
      ['Dolor intenso a la extensión pasiva de los dedos: compartimental y riesgo de contractura de Volkmann.', 'Pulso ausente.', 'Mano caída.'],
      [I('Traumatismo de codo'), A('Examen neurovascular y radiografías'), D('¿Compromiso vascular o desplazamiento grave?', [F('Reducción urgente y fijación')], [F('Inmovilizar y controlar')])],
      'Codo traumático', libro('Silberman y Varaona, Ortopedia y Traumatología 3.ª ed.; seminario de miembro superior', 'F. Silberman y O. Varaona'))
