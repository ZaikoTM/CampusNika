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

CORRECCIONES = [
    ('siam-u3-sindrome-de-stevens', '(Harrison: ≥ 10 % y casi 30 %)', '(cifras del material de la cátedra; Harrison no las detalla)'),
]
