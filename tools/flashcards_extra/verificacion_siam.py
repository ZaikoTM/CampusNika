# -*- coding: utf-8 -*-
"""Resultado de la verificación de las fichas de S.I.A.M. contra las fuentes (Harrison 21.ª ed. y otros).
VERIFICACION: id (prefijo) -> nota que se agrega a la fuente de la ficha.
CORRECCIONES: (prefijo de id, texto viejo, texto nuevo) aplicadas a todos los textos de la ficha."""

V = 'Verificada el 6/12/2026. '

VERIFICACION = {
    'siam-u3-hiperparatiroidismo': V + 'Cotejada con Harrison cap. 410: los criterios de cirugía (calcio > 1 mg/dl sobre el límite, depuración < 60 ml/min, calciuria > 400 mg/24 h, T-score < −2,5, edad < 50 años) coinciden con el cuadro 410-2. El umbral de crisis (> 14 mg/dl), la dosis de zoledronato y el cinacalcet son práctica clínica estándar que ese capítulo no detalla.',
    'siam-u3-hipoparatiroidismo': V + 'Cotejo parcial con Harrison cap. 410 (signos de Chvostek y Trousseau y causas). Las dosis de gluconato de calcio y el esquema de calcio con vitamina D son de práctica clínica y no figuran en el capítulo.',
    'siam-u3-eritema-polimorfo': V + 'Cotejada con Harrison cap. 60: el eritema multiforme por herpes simple con lesiones en diana de distribución acral y mucositis, y la causa por Mycoplasma, coinciden. Las dosis de aciclovir y corticoides vienen del material de la cátedra.',
    'siam-u3-sindrome-de-stevens': V + 'Cotejada con Harrison cap. 60: la clasificación por superficie desprendida (SSJ < 10 %, superposición 10 a 30 %, NET > 30 %) coincide. El SCORTEN y sus mortalidades (3,2 / 12,1 / 35,8 / 58,3 / 90 %) son los publicados; Harrison no los detalla. El tratamiento inmunomodulador es del material de la cátedra.',
    'siam-u3-trastornos-motores': V + 'Cotejo parcial con Harrison cap. 436: los tipos de movimientos anormales y los tratamientos (tetrabenazina, toxina botulínica) figuran en el capítulo. Los extrapiramidalismos por fármacos y sus dosis son del material de la cátedra.',
    'siam-u3-sindrome-vestibular': V + 'Cotejo parcial con Harrison cap. 22: figuran la maniobra de Epley, la enfermedad de Ménière y las benzodiacepinas. La maniobra de Dix-Hallpike, los signos HINTS y la betahistina son práctica clínica estándar que ese capítulo no menciona.',
    'siam-u3-sindrome-cerebeloso': V + 'Cotejo parcial con Harrison cap. 439 (ataxia de Friedreich y causas de ataxia) y Guyton. Los signos cerebelosos son los clásicos.',
    'siam-u3-enfermedad-de-parkinson': V + 'Cotejada con Harrison cap. 435: los signos cardinales, la respuesta a la levodopa, los ICOMT, los IMAO-B, la amantadina y la estimulación cerebral profunda figuran. La prevalencia y las dosis de inicio vienen del seminario de la cátedra.',
    'siam-u3-artrosis': V + 'Cotejada con Harrison cap. 371: la pérdida del espacio articular y los osteofitos, el paracetamol, la duloxetina, los AINE tópicos y la artroplastia figuran. Las cifras de prevalencia vienen del material de la cátedra.',
    'siam-u3-osteoporosis': V + 'Cotejada con Harrison cap. 411: la definición de la OMS (T-score ≤ −2,5), los bisfosfonatos, el denosumab, la teriparatida, el romosozumab y el raloxifeno figuran. Las dosis semanales de bisfosfonatos son las habituales de práctica clínica.',
    'siam-u3-artritis-por-cristales': V + 'Cotejada con Harrison cap. 372: el alopurinol como primera línea (meta de urato < 5 a 6 mg/dl) y la indicación en tofos, gota crónica y litiasis úrica coinciden. La indicación con 2 o más ataques por año es de las guías ACR y EULAR. La colchicina es práctica estándar que ese capítulo no menciona.',
    'siam-u3-fibromialgia': V + 'Cotejada con Harrison cap. 373: el dolor generalizado, los puntos dolorosos (criterio de 1990: 11 de 18) y el tratamiento con ejercicio y fármacos neuromoduladores figuran. Los criterios ACR 2010/2016 son los publicados.',
    'siam-u3-artritis-inflamatorias': V + 'Sin cotejo contra Harrison: el contenido viene de los artículos de la cátedra («Artritis en el anciano», 2007; «Hablemos de patología articular», 2002).',
    'siam-u3-el-adulto-mayor': V + 'Sin cotejo contra Harrison: es contenido de psicología (Salvarezza, Kübler-Ross, Erikson) del material de la cátedra.',
    'siam-u3-caidas': V + 'Cotejo parcial con Harrison cap. 26: figuran las pruebas funcionales (Levántate y anda) y la evaluación de las caídas. Las cifras de frecuencia son las habituales de la literatura geriátrica.',
    'siam-u3-farmacologia': V + 'Sin cotejo contra el original de Goodman y Gilman (el libro no está disponible en el equipo): las dosis y equivalencias son las estándar.',
}

VERIFICACION.update({
    'siam-u4-el-adulto-mayor-en-el-ambito': V + 'Cotejo parcial con Harrison cap. 477 (valoración funcional geriátrica). Las escalas de Katz, Barthel y Lawton y Brody, y los puntos de corte de Zarit (< 47 / 47-55 / > 55), son los publicados; el resto es material de la cátedra.',
    'siam-u4-diagnostico-diferencial-en-la-vejez': V + 'Los puntos de corte de la GDS y los criterios DSM-5 (5 de 9 síntomas durante 2 semanas) son los publicados. Sin cotejo contra el capítulo de Goodman y Gilman (no disponible); las dosis de antidepresivos y la advertencia del citalopram (máximo 20 mg/día) son de uso habitual.',
    'siam-u4-trastornos-mnesicos': V + 'Sin cotejo línea por línea contra Harrison (cap. 29): contenido de psicología y de la cátedra (Butler, Erikson, ley de Ribot). El 10 a 15 % anual de progresión del deterioro cognitivo leve a demencia es una cifra de la literatura.',
    'siam-u4-delirium': V + 'Cotejada con Harrison cap. 27: la inatención como signo cardinal, el inicio agudo con curso fluctuante y los subtipos hiperactivo e hipoactivo coinciden. Las proporciones de cada subtipo y los puntajes del CAM y del 4AT son de la literatura geriátrica; Harrison no los da.',
    'siam-u4-demencia': V + 'Cotejada con Harrison cap. 29 en lo conceptual (definición, etiologías, causas tratables). Las frecuencias de cada etiología (Alzheimer 60 a 70 %, vascular 15 a 20 %, Lewy 10 a 15 %) son aproximadas y no figuran en una tabla del capítulo.',
    'siam-u4-mini-mental': V + 'Versión rioplatense de Allegri y cols. (material de la cátedra). El punto de corte 23/24 y la corrección por edad y escolaridad son los habituales; Harrison no describe la administración ítem por ítem.',
    'siam-u4-enfermedad-de-alzheimer': V + 'Cotejada con Harrison cap. 431: el alelo ε4 de ApoE como principal factor genético (2 a 3 veces en heterocigotas; 10 a 15 veces en homocigotas) y los hallazgos patológicos coinciden. La 21.ª edición solo menciona el aducanumab; el lecanemab y el donanemab (anticuerpos antiamiloide más recientes) vienen de la literatura posterior.',
    'siam-u4-otras-enfermedades': V + 'Cotejada con Harrison caps. 29 y 432 a 434 (demencia frontotemporal, vascular y con cuerpos de Lewy): los rasgos clínicos distintivos coinciden. La escala de Hachinski (≥ 7 / ≤ 4) es la clásica.',
    'siam-u4-estenosis-aortica': V + 'Cotejada con Harrison cap. 261: la estenosis grave (velocidad ≥ 4 m/s, área < 1 cm²) y la indicación de reemplazo valvular (sintomática, o asintomática con FEVI < 50 % o que necesita otra cirugía cardíaca) coinciden. La prevalencia en mayores de 75 años es una cifra aproximada de la literatura.',
    'siam-u4-estenosis-mitral': V + 'Cotejada con Harrison cap. 263: la estenosis grave con área < 1,5 cm², la hemodinamia y la valvuloplastia con balón coinciden. El puntaje de Wilkins ≤ 8 y la profilaxis con penicilina benzatínica son los habituales de las guías.',
    'siam-u4-otras-valvulopatias': V + 'Cotejo parcial con Harrison caps. 266 y 267 (valvulopatía tricuspídea y pulmonar): etiologías, clínica y tratamiento (valvuloplastia con balón en la estenosis pulmonar) coinciden.',
    'siam-u4-catarata': V + 'Cotejo parcial con Harrison cap. 32 (el capítulo solo trata la catarata de forma general). La facoemulsificación y las cifras de resultado vienen del texto de oftalmología de la cátedra (Kanski), que no está disponible en el equipo.',
    'siam-u4-glaucoma': V + 'Cotejo parcial con Harrison cap. 32: el glaucoma agudo de ángulo cerrado con aumento súbito de la presión intraocular, dolor, hiperemia y edema corneal coincide. Los fármacos tópicos y el valor normal de la presión (10 a 21 mmHg) son los habituales de la oftalmología.',
    'siam-u4-degeneracion': V + 'Cotejada con Harrison cap. 32: la forma seca con drusas y la forma húmeda exudativa, y la reducción de la progresión con vitaminas C y E, betacaroteno y zinc, coinciden. La fórmula AREDS2 (luteína y zeaxantina) y los antiVEGF vienen de la literatura.',
    'siam-u4-farmacologia': V + 'Sin cotejo contra el original de Goodman y Gilman (no disponible en el equipo): las dosis, los mecanismos y los efectos adversos son los estándar.',
})

CORRECCIONES = [
    ('siam-u3-sindrome-de-stevens', '(Harrison: ≥ 10 % y casi 30 %)', '(cifras del material de la cátedra; Harrison no las detalla)'),
]
