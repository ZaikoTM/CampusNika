# -*- coding: utf-8 -*-
"""Fichas de Gineco para temas del programa que no tenian flashcard (redactadas sobre la guia de Gineco, que cita su
fuente en cada esquema) y esquemas propios como imagenes en todas las fichas. Idempotente. Uso: python tools/gineco/huecos.py"""
import json, os, re
from esquemas_lib import ROOT, figuras

DEST = 'assets/flashcards/esq-gin'
CREDITO = 'Esquema propio de NikaMed'
RX = 'assets/flashcards/rx-gin'


def I(t): return {'t': 'inicio', 'txt': t}
def A(t): return {'t': 'accion', 'txt': t}
def F(t): return {'t': 'fin', 'txt': t}
def D(t, si, no): return {'t': 'decision', 'txt': t, 'si': si, 'no': no}


def B(titulo, *pasos):
    return {'titulo': titulo, 'pasos': [{'etiqueta': e, 'texto': t} for e, t in pasos]}


NUEVAS = []


def ficha(pid, up, fig, titulo, alias, definicion, diagnostico, estudios, tratamiento, banderas, nodos, alg):
    NUEVAS.append((fig, {'id': pid, 'up': [up], 'titulo': titulo, 'alias': alias, 'definicion': definicion, 'diagnostico': diagnostico,
                         'estudios': estudios, 'tratamiento': tratamiento, 'banderas': banderas, 'algoritmo': {'titulo': alg, 'nodos': nodos}}))


ficha('gin-eje-hho', 'up1', '01_hho', 'Eje hipotálamo-hipófiso-ovárico', ['gnrh', 'fsh', 'lh', 'retroalimentacion', 'dos celulas'],
      'Sistema que regula el ciclo: el hipotálamo libera GnRH en pulsos, la hipófisis anterior secreta FSH y LH y el ovario responde con estradiol, progesterona e inhibinas.',
      ['GnRH pulsátil cada 60 a 90 minutos; la secreción continua desensibiliza al gonadotropo.', 'FSH actúa en la granulosa (aromatasa) y LH en la teca (andrógenos): teoría de las dos células.', 'Estradiol e inhibina B frenan; con estradiol de 200 pg/mL o más sostenido 36 a 48 horas la retroalimentación se vuelve positiva y hay pico de LH.', 'En la fase lútea, progesterona e inhibina A frenan el eje.'],
      ['FSH, LH, estradiol, prolactina y TSH según la sospecha; interpretar según el día del ciclo.'],
      [B('Aplicación clínica', ('Análogos de GnRH', 'En forma continua suprimen el eje.'), ('Anticoncepción hormonal', 'Impide el pico de LH.'))],
      ['Amenorrea con FSH alta: falla ovárica.', 'Amenorrea con gonadotrofinas bajas: causa hipotálamo-hipofisaria.'],
      [I('Estradiol en ascenso'), D('¿Alto y sostenido 36 a 48 horas?', [A('Retroalimentación positiva'), F('Pico de LH y ovulación')], [F('Retroalimentación negativa')])], 'Pico ovulatorio')

ficha('gin-ciclo-menstrual', 'up1', '01_ciclo', 'Ciclo menstrual normal', ['ovulacion', 'fase folicular', 'fase lutea', 'endometrio proliferativo', 'secretor'],
      'Serie de cambios del ovario y del endometrio que prepara un posible embarazo. La ovulación ocurre hacia el día 14 de un ciclo de 28, 10 a 12 horas después del pico de LH.',
      ['Fase folicular (proliferativa): predomina el estrógeno; reclutamiento y selección del folículo dominante.', 'Fase lútea (secretora): predomina la progesterona y dura unos 14 días fijos; la variación del ciclo depende de la fase folicular.', 'Sin embarazo el cuerpo lúteo involuciona hacia el día 24 a 26 y cae la progesterona: menstruación.'],
      ['Progesterona en fase lútea media para confirmar ovulación.', 'Ecografía transvaginal para seguir folículo y endometrio.'],
      [B('Para el oral', ('Ovario', 'Folicular, ovulación y lútea.'), ('Endometrio', 'Menstrual, proliferativo y secretor.'))],
      ['Ciclos fuera de los rangos normales o sangrado intermenstrual: estudiar como sangrado uterino anormal.'],
      [I('Día 1: menstruación'), A('Fase folicular: sube el estradiol'), A('Pico de LH y ovulación'), A('Fase lútea: progesterona'), F('Sin embarazo: caída hormonal y menstruación')], 'Secuencia del ciclo')

ficha('gin-diferenciacion-sexual', 'up2', '02_diferenciacion', 'Diferenciación sexual', ['sry', 'sox9', 'amh', 'wolff', 'muller', 'dht', 'embriologia genital'],
      'La gónada es indiferenciada hasta la 6.ª semana. El sexo cromosómico determina el gonadal y este, por las hormonas, el de los conductos y los genitales externos.',
      ['Con SRY (que activa SOX9): testículo hacia la semana 7 a 8. Sin SRY: ovario hacia la 10 a 12.', 'Sertoli produce AMH: regresa Müller. Leydig produce testosterona: se desarrolla Wolff (epidídimo, deferentes y vesículas).', 'La DHT (5 alfa reductasa) forma pene, escroto y próstata (semanas 9 a 14).', 'Sin AMH ni testosterona: trompas, útero, dos tercios superiores de vagina y genitales externos femeninos.'],
      ['Cariotipo, hormonas (AMH, testosterona, DHT) y ecografía según el caso.'],
      [B('Aplicación', ('Falta de AMH', 'Persisten derivados müllerianos en un 46,XY.'), ('Déficit de 5 alfa reductasa', 'Genitales externos poco virilizados con conductos wolffianos.'), ('Exceso de andrógenos en 46,XX', 'Virilización con útero presente.'))],
      ['Genitales ambiguos al nacer: urgencia.'],
      [I('Gónada indiferenciada'), D('¿Hay SRY funcionante?', [A('Testículo: AMH y testosterona'), F('Fenotipo masculino (con DHT)')], [A('Ovario'), F('Fenotipo femenino')])], 'Determinación sexual')

ficha('gin-genitales-ambiguos', 'up2', '02_ambiguos', 'Recién nacido con genitales ambiguos', ['hiperplasia suprarrenal congenita', '21 hidroxilasa', '17 oh progesterona', 'dsd'],
      'Genitales externos que no permiten asignar sexo. Es una urgencia porque puede ser una hiperplasia suprarrenal congénita perdedora de sal. No se asigna sexo sin estudio.',
      ['Buscar gónadas palpables: si no se palpan, probable 46,XX virilizada (hiperplasia suprarrenal por déficit de 21 hidroxilasa).', 'Si se palpan en región inguinal o labioescrotal: probable 46,XY o diferenciación ovotesticular.'],
      ['17-OH-progesterona a partir de las 48 horas, ionograma y glucemia.', 'Cariotipo y ecografía pelviana.', 'Testosterona, DHT, AMH, LH y FSH si hay gónadas.'],
      [B('Conducta', ('Equipo', 'Endocrinología, genética, cirugía y salud mental.'), ('Urgencia', 'Si hay pérdida de sal: reposición hidroelectrolítica y corticoides.'), ('Familia', 'Decisión compartida y sin asignar sexo apresuradamente.'))],
      ['Hiponatremia, hiperpotasemia o hipoglucemia.', 'Deshidratación o shock en la primera o segunda semana.'],
      [I('Genitales ambiguos'), A('Ionograma, glucemia, 17-OH-progesterona y cariotipo'), D('¿Gónadas palpables?', [F('Estudiar como probable 46,XY')], [F('Descartar hiperplasia suprarrenal en 46,XX')])], 'Abordaje inicial')

ficha('gin-dolor-pelvico-agudo', 'up3-sec3', '05_aa', 'Dolor abdominopélvico agudo en la mujer en edad fértil', ['torsion anexial', 'quiste roto', 'abdomen agudo ginecologico', 'mittelschmerz'],
      'Dolor pelviano de instalación reciente. La primera pregunta es si está embarazada y si está estable.',
      ['hCG positiva: embarazo ectópico en primer lugar; aborto incompleto o infectado, embarazo heterotópico, mioma degenerado.', 'hCG negativa: EPI o absceso tuboovárico, torsión anexial, quiste roto o hemorrágico, mioma, apendicitis, litiasis, dolor ovulatorio.'],
      ['Estabilidad hemodinámica, β-hCG y ecografía transvaginal.', 'Hemograma, coagulograma, orina, ionograma; TC o RM según la sospecha.'],
      [B('Conducta', ('Inestable o duda persistente', 'Laparoscopia diagnóstica y terapéutica; laparotomía si no hay recursos o hay inestabilidad.'), ('Estable', 'Tratar según la causa.'))],
      ['Shock o abdomen en tabla.', 'Dolor brusco con vómitos y masa anexial: torsión.', 'Fiebre alta con masa: absceso.'],
      [I('Dolor pelviano agudo'), A('Signos vitales, β-hCG y ecografía transvaginal'), D('¿Inestable?', [F('Reanimar y cirugía')], [D('¿hCG positiva?', [F('Descartar ectópico')], [F('Buscar causa anexial, infecciosa, digestiva o urinaria')])])], 'Dolor pelviano agudo')

ficha('obs-inversion-uterina', 'up3-sec5', '05_inversion', 'Inversión uterina', ['inversion puerperal', 'tocolisis', 'nitroglicerina', 'terbutalina'],
      'El fondo uterino se invagina hacia la cavidad o la vagina durante el alumbramiento. Es una emergencia con hemorragia y shock.',
      ['Hemorragia, dolor y shock desproporcionado; no se palpa el fondo o aparece una masa en vagina.'],
      ['El diagnóstico es clínico; ecografía solo si no demora.'],
      [B('Pasos simultáneos', ('Pedir ayuda', 'Sangre, dos vías gruesas y anestesia.'), ('Placenta separada', 'Reducir empujando el fondo en el eje de la vagina.'), ('Placenta adherida', 'Reducir con la placenta colocada y relajar el útero (terbutalina, nitroglicerina, magnesio o halogenado).'), ('Después de reducir', 'Alumbramiento manual, suspender la tocólisis, oxitocina y compresión bimanual.'), ('Falla manual', 'Laparotomía.'))],
      ['Shock.', 'Reinversión.', 'Hemorragia que no cede.'],
      [I('Inversión reconocida'), A('Pedir ayuda, vías y anestesia'), D('¿Se reduce manualmente (con relajación si hace falta)?', [F('Oxitocina y control del fondo')], [F('Laparotomía')])], 'Inversión uterina')

ficha('obs-embriologia', 'up3-sec4', '06_embrio', 'Desarrollo embrionario: hitos', ['implantacion', 'periodo embrionario', 'tubo neural', 'crl'],
      'Cronología desde la fecundación hasta el inicio del período fetal (semanas posovulatorias).',
      ['Semanas 1 y 2: cigoto y blastocisto; implanta a los 6 a 7 días.', 'Semana 3: vellosidades primitivas; la hCG ya es positiva.', 'Semana 4: sistema cardiovascular y tubo neural.', 'Fin de la 5.ª: embrión de unos 3 mm visible por ecografía y esbozos de miembros.', 'Fin de la 6.ª: unos 9 mm, tubo neural cerrado y actividad cardíaca visible.', 'Fin de la 8.ª: LCN de unos 22 mm; empieza el período fetal.'],
      ['Ecografía transvaginal: saco, embrión, latidos y longitud cráneo-nalga.'],
      [B('Aplicación', ('Ácido fólico', 'Debe estar antes del cierre del tubo neural: desde la preconcepción.'), ('Teratógenos', 'El período embrionario es el de mayor riesgo de malformaciones.'))],
      ['Exposición a teratógenos en el período embrionario.'],
      [I('Exposición o ecografía temprana'), A('Datar la edad gestacional'), F('Relacionar con el órgano en formación')], 'Datación y riesgo')

ficha('obs-teratogenos', 'up3-sec4', '06_terat_asesoria', 'Teratología: consulta por exposición en el embarazo', ['teratogeno', 'shepard', 'farmacos en embarazo', 'malformaciones'],
      'Asesoramiento ante la pregunta de si un fármaco o exposición puede dañar al hijo.',
      ['Identificar agente, dosis y semana de exposición.', 'Riesgo de base: alrededor de 3 % de anomalías mayores en todos los embarazos.', 'Verificar si el agente es teratógeno con listas y criterios de Shepard.'],
      ['Datación por ecografía; ecografía detallada si hubo exposición a un teratógeno mayor.'],
      [B('Conducta', ('Balance', 'Comparar con el riesgo de no tratar la enfermedad.'), ('Alternativa', 'Cambiar a la opción más segura cuando existe.'), ('Decisión', 'Compartida con la paciente y registrada.'))],
      ['Valproato, isotretinoína, metotrexato, micofenolato u otro teratógeno mayor.'],
      [I('Consulta por exposición'), A('Agente, dosis y semana'), D('¿Teratógeno mayor en período embrionario?', [F('Ecografía detallada y decisión compartida')], [F('Informar riesgo de base y tranquilizar con fundamento')])], 'Asesoramiento')

ficha('obs-leopold', 'up3-sec4', '06_leopold', 'Maniobras de Leopold', ['semiologia obstetrica', 'presentacion', 'situacion', 'encajamiento'],
      'Cuatro maniobras de palpación abdominal para conocer la estática fetal.',
      ['Primera (fondo): qué polo ocupa el fondo; cefálico es redondo, duro y pelotea; pelviano es grande y blando.', 'Segunda (laterales): de qué lado está el dorso (liso y resistente) y los miembros.', 'Tercera (polo inferior, una mano): qué presenta sobre el pubis y si está móvil.', 'Cuarta (de espaldas a la cara materna): si la presentación está encajada.'],
      ['Ecografía ante duda sobre la presentación.', 'Altura uterina y auscultación de latidos en el foco del dorso.'],
      [B('Para el oral', ('Orden', 'Fondo, dorso, presentación y encajamiento.'), ('Antes', 'Vejiga vacía, decúbito dorsal y explicar la maniobra.'))],
      ['Presentación no cefálica a término.', 'Altura uterina discordante con la edad gestacional.'],
      [I('Embarazo del tercer trimestre'), A('Cuatro maniobras'), D('¿Cefálica?', [F('Seguir el control')], [F('Confirmar por ecografía y planificar')])], 'Estática fetal')

ficha('obs-tamizaje-prenatal', 'up3-sec4', '06_screening', 'Tamizaje prenatal de anomalías', ['translucencia nucal', 'papp-a', 'adn fetal libre', 'amniocentesis', 'biopsia de vellosidades', 'scan morfologico'],
      'Estimación del riesgo de aneuploidías y anomalías estructurales. El tamizaje no hace diagnóstico.',
      ['11 a 13+6 semanas: translucencia nucal, PAPP-A, β-hCG libre y factores maternos.', 'Down: translucencia y β-hCG aumentadas, PAPP-A disminuida.', 'Ecografía morfológica a las 20 a 22 semanas.'],
      ['ADN fetal libre si el riesgo es alto.', 'Diagnóstico invasivo: biopsia de vellosidades o amniocentesis para cariotipo o microarray.', 'Ante hallazgo estructural: ecografía detallada y ecocardiografía fetal.'],
      [B('Conducta', ('Riesgo bajo', 'Seguir el control y la ecografía morfológica.'), ('Riesgo alto', 'Asesoramiento y ofrecer ADN fetal o prueba invasiva.'), ('Anomalía', 'Medicina fetal y planificación del nacimiento.'))],
      ['Translucencia nucal aumentada.', 'Anomalía mayor o varios marcadores.'],
      [I('Ecografía de 11 a 13+6 semanas'), D('¿Riesgo alto?', [F('Asesorar y ofrecer ADN fetal o prueba invasiva')], [F('Ecografía morfológica a las 20 a 22 semanas')])], 'Tamizaje')

ficha('obs-salud-fetal', 'up3-sec4', '06_salud_fetal', 'Vigilancia de la salud fetal anteparto', ['movimientos fetales', 'nst', 'perfil biofisico', 'doppler', 'monitoreo'],
      'Conjunto de pruebas para detectar compromiso fetal y decidir el momento del nacimiento.',
      ['Movimientos fetales: acostada del lado izquierdo, 10 o más en 2 horas es tranquilizador.', 'NST reactivo: aceleraciones con los movimientos.', 'NST no reactivo: ampliar con perfil biofísico y Doppler.', 'Doppler de arteria umbilical, cerebral media y ductus venoso: restricción, gravedad y pronóstico.'],
      ['NST, perfil biofísico, líquido amniótico y Doppler.'],
      [B('Decisión', ('Tranquilizador', 'Repetir según el riesgo.'), ('Compromiso', 'Finalizar o vigilar de cerca según la hemodinamia y la edad gestacional.'))],
      ['Disminución de movimientos.', 'Flujo diastólico ausente o reverso.', 'Oligoamnios.'],
      [I('Menos movimientos fetales'), A('NST'), D('¿Reactivo?', [F('Control según riesgo')], [F('Perfil biofísico y Doppler; decidir nacimiento')])], 'Vigilancia fetal')

ficha('obs-hiperemesis', 'up3-sec4', '06_hiperemesis', 'Náuseas, vómitos e hiperemesis del embarazo', ['hiperemesis gravidica', 'doxilamina', 'piridoxina', 'tiamina', 'ondansetron'],
      'Las náuseas y los vómitos son frecuentes al inicio del embarazo; la hiperemesis es la forma grave, con deshidratación y pérdida de peso.',
      ['Evaluar tolerancia oral, peso, hidratación y cetonuria.', 'Descartar embarazo múltiple, mola, causa tiroidea, digestiva o urinaria.'],
      ['Ionograma, función renal y hepática, TSH, orina y ecografía.'],
      [B('Escalera', ('Leve a moderado', 'Comidas fraccionadas y jengibre; piridoxina con doxilamina.'), ('Si no alcanza', 'Prometazina, proclorperazina, metoclopramida u ondansetrón (preferible después de las 8 semanas).'), ('Deshidratación', 'Internar, cristaloides y tiamina 100 mg.'), ('Refractaria', 'Clorpromazina o metilprednisolona; nutrición enteral o parenteral en el extremo.'))],
      ['Pérdida de peso marcada, alteraciones electrolíticas.', 'Confusión o ataxia: encefalopatía de Wernicke.'],
      [I('Vómitos del embarazo'), D('¿Tolera la vía oral y está hidratada?', [F('Dieta y piridoxina con doxilamina; escalar')], [F('Internar: hidratación, tiamina y antieméticos parenterales')])], 'Manejo escalonado')

ficha('obs-itu-embarazo', 'up3-sec4', '06_itu_emb', 'Infección urinaria en el embarazo', ['bacteriuria asintomatica', 'cistitis', 'pielonefritis', 'urocultivo'],
      'Incluye bacteriuria asintomática, cistitis y pielonefritis. En el embarazo la bacteriuria asintomática se trata siempre.',
      ['Urocultivo en la primera consulta (idealmente semana 12).', 'Bacteriuria asintomática: 100.000 UFC/mL o más sin síntomas.', 'Pielonefritis: fiebre y dolor lumbar.'],
      ['Urocultivo y de control; hemocultivos en pielonefritis.', 'Ecografía renal si la fiebre persiste 48 a 72 horas.'],
      [B('Tratamiento', ('Bacteriuria y cistitis', 'Nitrofurantoína, amoxicilina, cefalosporina o TMP-SMX 3 a 7 días según trimestre y sensibilidad; cultivo de control.'), ('Pielonefritis', 'Internar, hidratar y antibiótico endovenoso (ceftriaxona, cefazolina o ampicilina con gentamicina); oral tras 24 horas sin fiebre hasta 10 a 14 días.'), ('Recurrencia', 'Profilaxis con nitrofurantoína nocturna.'))],
      ['Sepsis, dificultad respiratoria o amenaza de parto pretérmino.'],
      [I('Urocultivo positivo'), D('¿Fiebre o dolor lumbar?', [F('Internar y antibiótico endovenoso')], [F('Antibiótico oral y cultivo de control')])], 'ITU en el embarazo')

ficha('obs-hta-cronica', 'up3-sec4', '06_hta_cronica', 'Hipertensión crónica y embarazo', ['labetalol', 'nifedipina', 'alfametildopa', 'aspirina', 'preeclampsia sobreagregada'],
      'Hipertensión presente antes del embarazo o antes de las 20 semanas.',
      ['Confirmar con MAPA o automedición: crónica, de guardapolvo blanco o enmascarada.', 'Vigilar preeclampsia sobreagregada y restricción del crecimiento.'],
      ['Proteinuria, función renal y hepática, hemograma; ecografías de crecimiento y Doppler.'],
      [B('Conducta', ('Aspirina', '150 mg por la noche desde las 12 hasta las 36 semanas si hay alto riesgo.'), ('Meta', '135/85 mmHg o menos, con diastólica no menor de 70.'), ('Fármacos', 'Labetalol, nifedipina prolongada o alfametildopa. No usar IECA ni ARA II.'), ('Nacimiento', 'Sin complicaciones: 38 a 39 semanas, de preferencia vaginal.'))],
      ['Presión de 160/110 o más.', 'Síntomas neurológicos, dolor epigástrico o proteinuria nueva.'],
      [I('Embarazada hipertensa antes de las 20 semanas'), A('Confirmar y ajustar fármacos seguros'), D('¿Preeclampsia sobreagregada o compromiso fetal?', [F('Manejo como preeclampsia')], [F('Control y finalización a las 38 a 39 semanas')])], 'Seguimiento')

ficha('obs-tiroides', 'up3-sec4', '06_tiroides', 'Tiroides y embarazo', ['hipotiroidismo', 'levotiroxina', 'graves', 'tsh', 'anti tpo'],
      'Alteraciones tiroideas que deben interpretarse con rangos propios del embarazo: la hCG baja la TSH entre las semanas 8 y 16.',
      ['TSH, anti-TPO y T4 libre en mujeres con factores de riesgo.', 'TSH alta con T4 libre baja: hipotiroidismo.', 'Distinguir hipertiroidismo transitorio por hCG de la enfermedad de Graves.'],
      ['TSH cada 4 a 6 semanas en tratamiento.'],
      [B('Conducta', ('Hipotiroidismo', 'Levotiroxina oral lejos de las comidas.'), ('Hipotiroxinemia aislada', 'No requiere levotiroxina.'), ('Posparto', 'Reevaluar la dosis.'))],
      ['Tirotoxicosis grave o crisis tiroidea.', 'Bocio compresivo.'],
      [I('TSH alterada'), D('¿TSH alta con T4 libre baja?', [F('Levotiroxina y control')], [F('Diferenciar efecto de la hCG, Graves o hipotiroxinemia aislada')])], 'Interpretación')

ficha('obs-epilepsia', 'up3-sec4', '06_epilepsia', 'Epilepsia y embarazo', ['valproato', 'antiepilepticos', 'acido folico', 'crisis'],
      'La planificación permite controlar las crisis con el menor riesgo fetal.',
      ['Consulta preconcepcional con neurología.', 'Diferenciar crisis de eclampsia en el último trimestre.'],
      ['Niveles del fármaco, ecografía detallada y ecocardiografía fetal.'],
      [B('Conducta', ('Fármaco', 'El más seguro a la menor dosis eficaz; evitar valproato.'), ('Ácido fólico', 'Antes de la concepción; no suspender la medicación por cuenta propia.'), ('En el parto', 'Crisis: benzodiacepina; si es preeclampsia, magnesio.'), ('Puerperio', 'Ajustar dosis y aconsejar sobre lactancia y cuidados.'))],
      ['Estado epiléptico.', 'Primera convulsión en la segunda mitad: pensar eclampsia.'],
      [I('Epiléptica que desea embarazo'), A('Ajustar fármaco y ácido fólico'), A('Controlar crisis y niveles'), F('Ecografía detallada y plan de parto')], 'Plan')

ficha('obs-obesidad', 'up3-sec4', '06_obesidad', 'Obesidad y embarazo', ['imc 30', 'tromboprofilaxis', 'macrosomia'],
      'IMC de 30 o más al inicio: embarazo de alto riesgo materno y fetal.',
      ['Mayor riesgo de diabetes, hipertensión, anomalías, macrosomía, cesárea, infección y trombosis.'],
      ['Tamizaje temprano de diabetes; ecografía (técnicamente más difícil) y seguimiento del crecimiento.'],
      [B('Conducta', ('Control', 'Ganancia de peso acotada, alimentación y actividad física.'), ('Nacimiento', 'Planificar a más tardar en la semana 40; la obesidad sola no indica cesárea.'), ('Cesárea', 'Ácido tranexámico 1 g y cefazolina 3 g según el consenso.'), ('Puerperio', 'Tromboprofilaxis según riesgo, lactancia y plan de peso.'))],
      ['Disnea o dolor de miembro: tromboembolismo.', 'Hipertensión nueva.'],
      [I('IMC 30 o más'), A('Tamizaje temprano de diabetes y aspirina según riesgo'), A('Seguimiento del crecimiento'), F('Planificar nacimiento y tromboprofilaxis')], 'Seguimiento')

ficha('obs-trombofilia-saf', 'up3-sec4', '06_saf', 'Síndrome antifosfolípido obstétrico', ['saf', 'anticuerpos antifosfolipidos', 'heparina', 'perdida recurrente', 'trombofilia'],
      'Complicaciones del embarazo o trombosis asociadas a anticuerpos antifosfolípidos persistentes.',
      ['Estudiar anticuerpos ante pérdidas recurrentes tempranas; no pedir trombofilia hereditaria de rutina.', 'Diagnóstico por criterios clínicos y de laboratorio persistentes.'],
      ['Anticoagulante lúpico, anticardiolipinas y anti beta 2 glicoproteína I, repetidos.'],
      [B('Tratamiento', ('Preconcepción', 'Aspirina al menos un mes antes.'), ('SAF obstétrico', 'Heparina profiláctica desde la β-hCG positiva más aspirina en dosis baja.'), ('Duración', 'Aspirina hasta las 36 semanas y heparina todo el embarazo.'), ('Portadoras sin SAF', 'Aspirina, o heparina y aspirina si hay triple positividad.'))],
      ['Trombosis.', 'Preeclampsia precoz o restricción grave.'],
      [I('Pérdidas recurrentes o evento obstétrico'), A('Anticuerpos antifosfolípidos'), D('¿Criterios de SAF?', [F('Aspirina y heparina')], [F('Individualizar según los anticuerpos')])], 'SAF')

ficha('obs-lupus', 'up3-sec4', '06_lupus', 'Lupus y embarazo', ['les', 'hidroxicloroquina', 'anti ro', 'bloqueo cardiaco fetal', 'nefritis lupica'],
      'El mejor pronóstico se logra planificando el embarazo con la enfermedad inactiva por al menos 6 meses.',
      ['Distinguir brote de nefritis de preeclampsia: complemento, sedimento y anticuerpos.'],
      ['Anticuerpos antifosfolípidos y anti-Ro; función renal, proteinuria y complemento.'],
      [B('Conducta', ('Fármacos', 'Evitar micofenolato, metotrexato y ciclofosfamida; mantener hidroxicloroquina.'), ('Aspirina', 'Dosis baja para prevenir preeclampsia.'), ('Anti-Ro positivo', 'Vigilar bloqueo cardíaco fetal.'), ('Puerperio', 'Vigilar brotes y ajustar según lactancia.'))],
      ['Nefritis activa.', 'Bradicardia fetal.', 'Trombosis.'],
      [I('Paciente con lupus'), D('¿Inactivo 6 meses?', [A('Ajustar fármacos y planificar'), F('Control conjunto')], [F('Diferir el embarazo y controlar la actividad')])], 'Planificación')

ficha('obs-cardiopatia', 'up3-sec4', '06_cardiopatia', 'Cardiopatía y embarazo', ['estenosis mitral', 'miocardiopatia periparto', 'riesgo cardiovascular'],
      'El aumento del volumen y del gasto cardíaco puede descompensar una cardiopatía.',
      ['Estratificar el riesgo antes del embarazo.', 'Miocardiopatía periparto: insuficiencia cardíaca en el último mes y hasta 5 meses posparto.'],
      ['Ecocardiograma, ECG y péptidos natriuréticos según el caso.'],
      [B('Conducta', ('Equipo', 'Obstetricia, cardiología y anestesia en un centro con recursos.'), ('Estenosis mitral', 'Evitar taquicardia y sobrecarga; betabloqueantes si hace falta.'), ('Miocardiopatía periparto', 'Anticoagular si la fracción de eyección es de 30 a 35 % o menor.'), ('Parto', 'Vaginal salvo indicación obstétrica o cardíaca; buena analgesia.'), ('Puerperio inmediato', 'Vigilancia estrecha.'))],
      ['Disnea de reposo, ortopnea, síncope o dolor torácico.'],
      [I('Embarazada con cardiopatía'), A('Estratificar y control conjunto'), D('¿Descompensación?', [F('Internar y tratar; decidir nacimiento')], [F('Parto planificado y vigilancia puerperal')])], 'Control')

ficha('obs-zika', 'up3-sec4', '06_zika', 'Zika en el embarazo', ['microcefalia', 'dengue', 'sindrome congenito por zika'],
      'Infección por flavivirus con riesgo de síndrome congénito, aun con madre poco sintomática.',
      ['Fiebre, erupción y conjuntivitis en quien vive o viajó a zona con transmisión.', 'Descartar dengue.'],
      ['PCR en suero y orina para zika y dengue (hasta 12 semanas desde los síntomas) e IgM si hace falta.', 'Ecografía seriada: microcefalia, calcificaciones y ventriculomegalia.'],
      [B('Conducta', ('Soporte', 'Evitar AINE y aspirina hasta descartar dengue.'), ('Síndrome congénito sospechado', 'PCR e IgM y medicina fetal.'), ('Prevención', 'Repelente, redes y preservativo con parejas expuestas.'))],
      ['Signos de alarma de dengue.', 'Hallazgos fetales en la ecografía.'],
      [I('Embarazada con sospecha'), A('PCR para zika y dengue'), D('¿Zika probable o confirmado?', [F('Ecografía seriada y medicina fetal')], [F('Seguir control y prevención')])], 'Estudio')

ficha('obs-feocromocitoma', 'up3-sec4', '06_feo', 'Feocromocitoma en el embarazo', ['hipertension paroxistica', 'metanefrinas', 'fenoxibenzamina', 'bloqueo alfa'],
      'Tumor productor de catecolaminas, raro en el embarazo y de alta mortalidad si no se diagnostica.',
      ['Hipertensión paroxística con cefalea, sudoración y palpitaciones, sin proteinuria.'],
      ['Metanefrinas y catecolaminas en orina de 24 horas o metanefrinas plasmáticas; resonancia.'],
      [B('Conducta', ('Primero', 'Bloqueo alfa (fenoxibenzamina); recién después beta.'), ('Cirugía', 'Resección laparoscópica, de preferencia en el segundo trimestre.'), ('Diagnóstico tardío', 'Cesárea con resección.'))],
      ['Crisis hipertensiva.', 'Betabloqueante antes del bloqueo alfa.'],
      [I('Hipertensión paroxística'), A('Metanefrinas y resonancia'), D('¿Confirmado?', [F('Bloqueo alfa, luego beta y cirugía')], [F('Buscar otra causa')])], 'Sospecha')

ficha('obs-prolongado', 'up3-sec4', '06_prolongado', 'Embarazo prolongado', ['postermino', '41 semanas', 'induccion', 'bishop'],
      'Término tardío: 41+0 a 41+6. Posmaduro: 42 semanas o más.',
      ['Confirmar la edad gestacional con la ecografía más precoz.'],
      ['Monitoreo, líquido amniótico y movimientos fetales si se espera.'],
      [B('Conducta', ('41 semanas', 'Ofrecer inducción.'), ('Si se espera', 'Vigilancia fetal.'), ('42 semanas', 'No seguir esperando: sube el riesgo de muerte fetal.'), ('Cuello', 'Evaluar Bishop y madurar si es desfavorable.'))],
      ['Oligoamnios.', 'Menos movimientos.', 'Meconio o registro alterado.'],
      [I('Embarazo de 41 semanas'), A('Confirmar fecha y evaluar cuello'), D('¿Acepta inducción?', [F('Inducir (madurar si hace falta)')], [F('Vigilancia fetal estrecha y no pasar las 42')])], 'Conducta')

ficha('obs-canal-mecanismo', 'up3-sec5', '07_cardinales', 'Canal del parto y movimientos cardinales', ['pelvis obstetrica', 'diametros', 'encajamiento', 'rotacion interna', 'occipucio'],
      'Recorrido del feto por la pelvis ósea y el canal blando en la presentación de occipucio.',
      ['Estrecho superior: anteroposterior 11 cm (obstétrico 10,5), transverso útil 13 y oblicuos 12.', 'Estrecho medio: biciático 11 cm.', 'Estrecho inferior: biisquiático 11 cm; subcoccisubpubiano 9 cm que llega a 11 con la retropulsión del cóccix.', 'Movimientos: encajamiento, descenso, flexión, rotación interna, extensión, rotación externa y expulsión.'],
      ['Tacto vaginal: dilatación, borramiento, plano y variedad de posición.'],
      [B('Para el oral', ('Encajamiento', 'El biparietal pasa el estrecho superior.'), ('Flexión', 'Ofrece el diámetro menor.'), ('Extensión', 'La cabeza nace bajo la sínfisis.'))],
      ['Falta de descenso o de rotación: distocia.'],
      [I('Cabeza en el estrecho superior'), A('Encajamiento, descenso y flexión'), A('Rotación interna'), A('Extensión'), F('Rotación externa y expulsión')], 'Mecanismo del parto')

ficha('obs-fases-parto', 'up3-sec5', '07_fases_parto', 'Fases del parto', ['quiescencia', 'activacion', 'trabajo de parto', 'puerperio', 'periodos del parto'],
      'Cuatro fases fisiológicas: quiescencia, preparación, trabajo de parto y puerperio.',
      ['Fase 1: miometrio quieto (la mayor parte del embarazo); el cuello se reblandece.', 'Fase 2: activación uterina, maduración cervical y formación del segmento.', 'Fase 3: dilatación, expulsión y alumbramiento.', 'Fase 4: contracción persistente, involución, reparación y lactogénesis.'],
      ['Dinámica uterina, tacto vaginal y control fetal.'],
      [B('Para el oral', ('Fase 3', 'Corresponde a los tres períodos clínicos del parto.'), ('Fase 4', 'La retracción uterina cohíbe la hemorragia.'))],
      ['Útero blando después del alumbramiento: atonía.'],
      [I('Fin del embarazo'), A('Activación y maduración'), A('Trabajo de parto'), F('Puerperio')], 'Secuencia')

ficha('obs-monitoreo-fcf', 'up3-sec5', '07_cat_fcf', 'Registro de la frecuencia cardíaca fetal: categorías', ['monitoreo intraparto', 'desaceleraciones', 'variabilidad', 'categoria iii'],
      'Interpretación por línea de base, variabilidad, aceleraciones y desaceleraciones.',
      ['Categoría I: base 110 a 160, variabilidad moderada, sin desaceleraciones tardías ni variables.', 'Categoría II: todo lo que no es I ni III.', 'Categoría III: variabilidad ausente con tardías o variables recurrentes, bradicardia, o patrón sinusoidal.'],
      ['Cardiotocografía continua según el riesgo.'],
      [B('Conducta', ('I', 'Control de rutina.'), ('II', 'Evaluar, reanimar intraútero y vigilar.'), ('III', 'Reanimación y nacimiento rápido si no se corrige.'))],
      ['Categoría III.', 'Bradicardia sostenida.'],
      [I('Registro intraparto'), D('¿Categoría III?', [F('Reanimar y nacimiento rápido si no corrige')], [F('Continuar vigilancia según categoría')])], 'Categorías')

ficha('obs-distocia-hombros', 'up3-sec5', '07_dh', 'Distocia de hombros', ['mcroberts', 'signo de la tortuga', 'rubin', 'woods', 'presion suprapubica'],
      'Falta de salida de los hombros tras la cabeza. Emergencia obstétrica.',
      ['Cabeza que se retrae contra el periné (signo de la tortuga) y hombros que no descienden.'],
      ['Diagnóstico clínico.'],
      [B('Maniobras en orden', ('Primero', 'Pedir ayuda, anotar la hora; no traccionar fuerte ni presionar el fondo.'), ('McRoberts', 'Hiperflexión de muslos con presión suprapúbica.'), ('Internas', 'Rubin, Woods o extracción del brazo posterior.'), ('Otras', 'Posición en cuatro apoyos y maniobras de rescate.'), ('Después', 'Registrar, reanimar al recién nacido y buscar hemorragia y desgarros.'))],
      ['Lesión del plexo braquial, asfixia, hemorragia materna.'],
      [I('Hombros retenidos'), A('Pedir ayuda y McRoberts con presión suprapúbica'), D('¿Sale?', [F('Reanimación y registro')], [F('Maniobras internas y brazo posterior')])], 'Maniobras')

ficha('obs-parto-instrumental', 'up3-sec5', '07_instrumental', 'Parto instrumental', ['forceps', 'vacuum', 'ventosa', 'expulsivo prolongado'],
      'Asistencia del expulsivo con fórceps o ventosa.',
      ['Indicaciones: expulsivo prolongado, compromiso fetal o motivo materno.'],
      ['Condiciones: dilatación completa, membranas rotas, cabeza encajada, posición conocida y vejiga vacía.'],
      [B('Pasos', ('Antes', 'Consentimiento, analgesia, operador entrenado y cesárea disponible.'), ('Aplicación', 'Tracción coordinada con las contracciones.'), ('Límite', 'Si no hay descenso con tracciones razonables, suspender.'), ('Después', 'Revisar canal y periné, evaluar al recién nacido y registrar.'))],
      ['Falla de la instrumentación.', 'Desgarro grave o cefalohematoma.'],
      [I('Indicación de instrumentar'), D('¿Se cumplen las condiciones?', [A('Tracción con las contracciones'), F('Revisar y registrar')], [F('No instrumentar; considerar cesárea')])], 'Decisión')

ficha('obs-desgarros-perineales', 'up3-sec5', '07_desgarros', 'Desgarros perineales', ['oasis', 'episiotomia', 'esfinter anal'],
      'Lesiones del periné durante el parto, clasificadas en cuatro grados.',
      ['Grado 1: piel y mucosa vaginal. Grado 2: músculos del periné sin esfínter.', 'Grado 3: esfínter anal (3a menos de 50 % del externo; 3b más de 50 %; 3c también el interno).', 'Grado 4: esfínter y mucosa rectal.'],
      ['Examen sistemático con tacto rectal después del parto.'],
      [B('Conducta', ('1 y 2', 'Sutura según técnica.'), ('3 y 4', 'Reparación en quirófano por operador entrenado, antibióticos y seguimiento.'), ('Prevención', 'Episiotomía selectiva, protección del periné y control de la cabeza.'))],
      ['Incontinencia de gases o heces.', 'Hematoma o infección.'],
      [I('Desgarro tras el parto'), A('Tacto rectal'), D('¿Compromete el esfínter?', [F('Reparar en quirófano con antibiótico')], [F('Suturar y controlar')])], 'Clasificación y reparación')

ficha('obs-reanimacion-neonatal', 'up3-sec5', '07_reanim', 'Reanimación del recién nacido', ['ventilacion a presion positiva', 'mr sopa', 'compresiones 3:1', 'adrenalina neonatal'],
      'Secuencia guiada por el tono, el esfuerzo respiratorio y la frecuencia cardíaca. La ventilación es la medida clave.',
      ['Vigoroso: piel con piel, secar y abrigar.', 'Apnea, jadeo o frecuencia menor de 100: ventilar en los primeros 60 segundos (aire ambiente, 40 a 60 por minuto).'],
      ['Oximetría preductal y monitor cardíaco.'],
      [B('Escalera', ('Frecuencia menor de 100', 'Corregir la ventilación (MR. SOPA).'), ('Menor de 60', 'Intubar, compresiones 3:1 y oxígeno al 100 %.'), ('Persiste menor de 60', 'Adrenalina 0,01 a 0,03 mg/kg endovenosa.'), ('Sin latido tras 20 minutos', 'Considerar suspender, decisión individualizada.'))],
      ['Bradicardia que no responde.', 'Líquido meconial en un recién nacido no vigoroso.'],
      [I('Nacimiento'), D('¿Vigoroso?', [F('Piel con piel')], [A('Ventilar'), D('¿Frecuencia menor de 60?', [F('Intubar, compresiones y adrenalina')], [F('Mantener ventilación y reevaluar')])])], 'Reanimación')

ficha('gin-cancer-ovario', 'up4', '08_ovario', 'Cáncer de ovario epitelial', ['ca 125', 'citorreduccion', 'ascitis', 'carcinomatosis'],
      'Neoplasia maligna de diagnóstico habitualmente tardío por síntomas inespecíficos.',
      ['Masa pelviana sospechosa, ascitis y CA-125 elevado.'],
      ['Ecografía, TC de extensión y valoración de operabilidad; anatomía patológica.'],
      [B('Tratamiento', ('Cirugía', 'Incisión xifopubiana: histerectomía, anexectomía bilateral, omentectomía y estadificación.'), ('Objetivo', 'Sin residuo macroscópico; si no, óptima (1 cm o menos).'), ('Complementario', 'Quimioterapia con platino según estadio e histología.'), ('Seguimiento', 'Consejo genético y cuidados paliativos si corresponde.'))],
      ['Oclusión intestinal.', 'Derrame pleural.', 'Masa que crece en la posmenopausia.'],
      [I('Masa sospechosa'), A('Marcadores y estudios de extensión'), D('¿Operable con citorreducción óptima?', [F('Cirugía y quimioterapia')], [F('Quimioterapia neoadyuvante y reevaluar')])], 'Conducta')

ficha('gin-tumores-germinales-ovario', 'up4', '08_germinales', 'Tumores no epiteliales de ovario', ['disgerminoma', 'saco vitelino', 'teratoma inmaduro', 'granulosa', 'sertoli leydig', 'afp', 'bep'],
      'Tumores germinales y de los cordones sexuales-estroma, típicos de mujeres jóvenes en el caso de los germinales.',
      ['Masa pelviana sólida en una mujer joven.'],
      ['hCG, AFP, LDH e inhibina; imágenes.'],
      [B('Tratamiento', ('Cirugía', 'Conservadora con estadificación si desea fertilidad.'), ('Germinales malignos', 'Quimioterapia (BEP) salvo estadio I seleccionado.'), ('Fertilidad', 'Hablar de preservación.'), ('Seguimiento', 'Con marcadores.'))],
      ['Torsión o rotura.', 'Marcadores que vuelven a subir.'],
      [I('Masa sólida en joven'), A('Marcadores e imágenes'), A('Cirugía conservadora y estadificación'), F('Quimioterapia según histología y seguimiento')], 'Abordaje')

ficha('gin-sangrado-posmenopausico', 'up4', '08_hua_posmenop', 'Sangrado posmenopáusico', ['metrorragia posmenopausica', 'espesor endometrial', 'biopsia', 'histeroscopia'],
      'Sangrado genital después de la menopausia. Obliga a descartar cáncer de endometrio.',
      ['Espéculo y tacto para descartar origen vulvar, vaginal, cervical o urinario.'],
      ['Ecografía transvaginal: espesor endometrial.', 'Biopsia o histeroscopia con biopsia dirigida.'],
      [B('Conducta', ('Menos de 5 mm', 'Patología orgánica poco probable; si persiste o repite, estudiar igual.'), ('5 mm o más, o persistente', 'Biopsia o histeroscopia.'), ('Según resultado', 'Atrofia, pólipo, hiperplasia o carcinoma.'))],
      ['Sangrado que reaparece.', 'Hemorragia con descompensación.'],
      [I('Sangrado posmenopáusico'), A('Examen y ecografía transvaginal'), D('¿Endometrio de 5 mm o más, o persiste?', [F('Biopsia o histeroscopia')], [F('Control; estudiar si reaparece')])], 'Estudio')

# esquema -> fichas existentes (las nuevas toman su propio esquema)
MAPA = {
    '01_bethesda': 'gin-tamizaje-ccu', '02_pp': 'gin-pubertad-precoz', '03_eficacia': 'mac-marco', '03_aco_mecanismo': 'mac-aco', '03_olvido': 'mac-aco',
    '03_flujo_diag': 'gin-flujo', '03_hpv_historia': 'gin-tamizaje-ccu gin-cancer-cuello', '03_tamizaje': 'gin-tamizaje-ccu', '04_palm': 'gin-sua', '04_sua': 'gin-sua',
    '04_sop': 'gin-sop', '04_infertilidad': 'gin-infertilidad', '04_masa_anexial': 'gin-masa-anexial', '05_ee': 'gin-ectopico', '05_preeclampsia': 'obs-hipertension',
    '06_preconc': 'obs-control-prenatal', '06_prenatal': 'obs-control-prenatal', '06_rpm': 'obs-rpm', '06_pp_manejo': 'obs-ppp', '06_rciu': 'obs-rciu',
    '06_multiple': 'obs-gemelar', '07_gemelar': 'obs-gemelar', '06_colestasis': 'obs-colestasis', '06_dg': 'obs-dg', '06_anemia': 'obs-anemia',
    '06_perinatales': 'obs-torch obs-vih obs-sifilis', '06_congenitas': 'obs-torch', '06_rh_prev': 'obs-ehp', '06_rh_anemia': 'obs-ehp', '07_hpp': 'obs-hpp',
    '06_anat_hallazgo': 'obs-tamizaje-prenatal', '07_canal': 'obs-canal-mecanismo', '08_cuello': 'gin-cancer-cuello', '08_endo': 'gin-cancer-endometrio',
    '08_birads': 'gin-cancer-mama gin-mama-benigna', '08_mama_inc': 'gin-mama-benigna gin-cancer-mama', '08_popq': 'gin-prolapso'}


def main():
    figs = figuras()
    p = os.path.join(ROOT, 'data/nikafarma_patologias.json')
    raw = open(p, 'rb').read()
    j = json.loads(raw.decode('utf8'))
    por = {x['id']: x for x in j['patologias']}
    modelo = por['obs-dg']
    for fig, c in NUEVAS:
        _, _, fuente = figs[fig]
        fuente = re.sub(r'^(el|la|los) ', '', fuente)
        guia = bool(re.search(r'Consenso|Guía|MSAL', fuente))
        anios = re.findall(r'\b(20\d\d)\b', fuente)
        c['area'] = modelo.get('area', 'ginecologia')
        c['unidad'] = j['meta']['unidades'][c['up'][0]]
        c['estado'] = 'guia'
        c['fuente'] = {'guia': fuente, 'sociedad': fuente.split(',')[0].split(' (')[0], 'anio': anios[-1] if anios else '', 'archivo': 'Guía de Ginecología (esquemas y fuentes)', 'tipo': 'guia' if guia else 'libro'}
        if c['id'] in por:
            previas = por[c['id']].get('imagenes')
            por[c['id']].clear(); por[c['id']].update(c)
            if previas: por[c['id']]['imagenes'] = previas
        else:
            j['patologias'].append(c); por[c['id']] = c
    # imagenes: esquemas propios
    os.makedirs(os.path.join(ROOT, DEST), exist_ok=True)
    for x in por.values():
        x['imagenes'] = [i for i in x.get('imagenes', []) if not i['src'].startswith((DEST + '/', RX + '/'))]
    # imagenes clinicas de licencia libre (Wikimedia Commons), con autor y licencia; van primero
    for im in json.load(open(os.path.join(ROOT, 'tools/gineco/rx.json'), encoding='utf8')):
        for f in im['fichas']:
            por[f].setdefault('imagenes', []).append({k: v for k, v in im.items() if k not in ('fichas', 'original')})
    asign = [(k, v.split()) for k, v in MAPA.items()] + [(fig, [c['id']]) for fig, c in NUEVAS]
    asign += [('01_ciclo', ['gin-amenorreas']), ('06_screening', [])]
    usadas = set()
    for fig, ids in asign:
        if not ids:
            continue
        fn, pie, _ = figs[fig]
        s = fn()
        w, h = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', s).groups()
        s = s.replace('<svg ', '<svg width="%s" height="%s" ' % (w, h), 1)
        nombre = '%s/%s.svg' % (DEST, fig.replace('_', '-'))
        open(os.path.join(ROOT, nombre), 'w', encoding='utf8', newline='\n').write(s)
        usadas.add(fig)
        for i in ids:
            por[i]['imagenes'].append({'src': nombre, 'ancho': int(float(w)), 'alto': int(float(h)), 'pie': pie, 'credito': CREDITO})
    for x in por.values():
        if not x['imagenes']:
            del x['imagenes']
    cob = j.get('cobertura')
    l2 = raw.decode('utf8').splitlines()[1]
    out = json.dumps(j, ensure_ascii=False, indent=len(l2) - len(l2.lstrip(' ')))
    if b'\r\n' in raw:
        out = out.replace('\n', '\r\n')
    open(p, 'wb').write(out.encode('utf8'))
    print(len(NUEVAS), 'fichas nuevas;', len(j['patologias']), 'en total;', len(usadas), 'esquemas de', len(figs), '; sin usar', sorted(set(figs) - usadas))
    print(sum(1 for x in por.values() if x.get('imagenes')), 'fichas con imagen')


if __name__ == '__main__':
    main()
