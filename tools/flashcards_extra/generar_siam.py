# -*- coding: utf-8 -*-
"""Arma las fichas de S.I.A.M. de las UP3 a UP9 a partir de los módulos de la guía (extraer_siam.py).
Una ficha por módulo clínico (sin fisiología de base, procedimientos ni bancos de repaso).
Uso desde construir_siam.py: fichas_unidad(n) -> (fichas, laminas, clasif)"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from extraer_siam import modulos, limpia, items_de, slug

NOMBRES = {u['id']: u['title'] for u in json.load(open(os.path.join(RAIZ, 'data', 'siam_data.json'), encoding='utf-8'))['units']}

# palabras del título -> láminas del atlas (Netter) · se prueba en orden y gana la primera coincidencia
PLACAS = [
    (r'paratiroid|calcio', 'S-525 S-526 S-527'),
    (r'eritema|stevens|lyell|p[eé]nfigo|melanoma|presi[oó]n|piel', 'S-4'),
    (r'parkinson|extrapiramidal|temblor|corea|cerebel|motores generales', 'S-40 S-54 S-31'),
    (r'vestibular|v[eé]rtigo', 'S-53 S-54'),
    (r'artrosis|osteoartritis', 'S-170 S-171 S-173 S-157'),
    (r'osteoporosis', 'S-137 S-148 S-171'),
    (r'gota|cristales', 'S-177 S-163'),
    (r'fibromialgia', 'S-137'),
    (r'artritis', 'S-168 S-163'),
    (r'ca[ií]das', 'S-170 S-171 S-278'),
    (r'delirium|demencia|alzheimer|neurodegenerativ|mini-mental|m[eé]sico|mnésico', 'S-31 S-45 S-26'),
    (r'estenosis a[oó]rtica|insuficiencia a[oó]rtica|estenosis mitral|insuficiencia mitral|valvul', 'S-309 S-307 S-318'),
    (r'venosa|tromboemb[oó]lica|trombosis|flebolog', 'S-334 S-335 S-304'),
    (r'tromboembolismo pulmonar', 'S-385 S-386 S-307'),
    (r'hemorroid', 'S-226 S-441 S-445 S-224'),
    (r'miocardiop|insuficiencia card[ií]aca|chagas|arritmia|nodo|nódulo|fibrilaci|flutter|bloqueo|taquicardia|wolff|wolf|marcapasos|antiarr[ií]tmic', 'S-309 S-307 S-318'),
    (r'apnea|sue[nñ]o|insomnio|narcolepsia', 'S-379'),
    (r'sexual|er[eé]ctil|parafilia', 'S-501 S-502 S-497'),
    (r'es[oó]fago', 'S-410 S-411 S-412'),
    (r'est[oó]mago', 'S-415 S-435 S-448'),
    (r'coma', 'S-40 S-31'),
    (r'paro cardio', 'S-307 S-309'),
]
OMITIR = re.compile(r'^(procedimiento|lo que se tom[oó]|banco de repaso|la sexualidad)|casos|verdadero o falso|galer[ií]a|cuadros «qu|lectura de radiograf|resonancia magn[eé]tica: c[oó]mo', re.I)
RX_CLIN = re.compile(r'cl[ií]nic|cuadro|presentaci|manifestaci|s[ií]ntoma|diagn[oó]stic|clasificaci|reconoc', re.I)
RX_EST = re.compile(r'estudio|laboratorio|im[aá]genes|m[eé]todos', re.I)
RX_FIS = re.compile(r'fisiopat|patogenia|etiolog|etiopat|causa|factores|anatom|epidemiolog|mecanismo|base|por qu[eé]|biolog', re.I)
RX_TRAT = re.compile(r'tratamiento|manejo|terap[eé]utic|medidas|prevenci[oó]n y manejo|indicaci|dosis|uso', re.I)
RX_SEG = re.compile(r'evoluci[oó]n|pron[oó]stico|seguimiento|complicaci|curso|control', re.I)
RX_GUIA = re.compile(r'consenso|gu[ií]a de|gu[ií]a nacional|ministerio|sociedad|calendario|ley |sac|sadi|ana?ssat|mintra', re.I)


RX_META = re.compile(r'^(?:Fuente:|Este módulo|Esta sección|El programa pide|Acá se completa|En la UP \d+ se estudió)|Este módulo|el programa pide', re.I)


def depura(t):
    t = limpia(t)
    t = re.sub(r'\s*Fuente:.*$', '', t)
    t = re.sub(r'\s*\((?:ver|véase|ver el|ver los)[^)]*módulo[^)]*\)', '', t)
    partes = re.split(r'(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿«(])', t)
    partes = [x for x in partes if not RX_META.search(x)]
    return ' '.join(partes).strip()


def corta(t, n=430):
    t = depura(t)
    if len(t) <= n:
        return t
    c = t[:n]
    p = max(c.rfind('. '), c.rfind('; '))
    return (c[:p + 1] if p > n * 0.5 else c.rstrip(' ,;:') + '…')


def pasos(items):
    out = []
    for i, t in enumerate(items):
        m = re.match(r'^([^:.]{2,48}):\s+(.+)$', t)
        if m:
            out.append({'etiqueta': m.group(1).strip(), 'texto': corta(m.group(2))})
        else:
            out.append({'etiqueta': str(i + 1) if len(items) > 1 else '•', 'texto': corta(t)})
    return out


def fuente_de(m):
    cuenta = {}
    for a, args, kw, ln in m['calls']:
        f = kw.get('fuente')
        if isinstance(f, str):
            f = re.sub(r'^[,;\s]+', '', limpia(f))
            f = re.sub(r'\s*;\s*;', ';', f)
            if f:
                cuenta[f] = cuenta.get(f, 0) + 1
    return max(cuenta, key=cuenta.get) if cuenta else 'Guía SIAM NikaMed (Harrison, Farreras, Goodman y Gilman y consensos argentinos)'


def ficha_de(m, up):
    ctx = ''
    p = {'diagnostico': [], 'estudios': [], 'fisiopatologia': [], 'seguimiento': [], 'banderas': [], 'tratamiento': []}
    defin = ''
    tablas = []
    contraste = []
    trat_ctx = []
    for a, args, kw, ln in m['calls']:
        if a == 'h3':
            ctx = limpia(args[0])
        elif a in ('ul', 'p'):
            it = items_de(args)
            if not it:
                continue
            if RX_TRAT.search(ctx):
                trat_ctx.append((ctx, it))
            elif RX_CLIN.search(ctx):
                p['diagnostico'] += it
            elif RX_EST.search(ctx):
                p['estudios'] += it
            elif RX_SEG.search(ctx):
                p['seguimiento'] += it
            elif RX_FIS.search(ctx) or not ctx:
                p['fisiopatologia'] += it
            else:
                p['diagnostico'] += it
        elif a == 'box':
            kind = args[0]
            it = items_de(args[2:])
            if kind == 'def':
                defin = defin or ' '.join(it)
            elif kind == 'trat':
                trat_ctx.append((limpia(args[1]), it))
            elif kind == 'alerta':
                p['banderas'] += it
            elif kind == 'dif':
                contraste.append((limpia(args[1]), it))
            elif kind == 'fisio':
                p['fisiopatologia'] += it
        elif a == 'tabla':
            hd = [limpia(h) for h in args[0]]
            filas = [[limpia(c) for c in r] for r in args[1]]
            if len(hd) > 6 or len(filas) > 24 or not filas or any(len(r) != len(hd) for r in filas):
                continue
            GEN = {'dato', 'aspecto', 'tipo', 'forma', 'factor', 'situación', 'situacion', 'síndrome', 'sindrome', 'causa', 'estudio', 'fármaco', 'farmaco', 'área', 'area', 'entidad', 'manifestación', 'manifestacion', 'trastorno', 'concepto', 'problema', 'signo', 'fase', 'parámetro', 'parametro', 'grupo', 'tratamiento'}
            h0 = hd[0].strip()
            if h0.lower().startswith('diagnóstico diferencial') or h0.lower().startswith('diagnostico diferencial'):
                titulo = 'Diagnóstico diferencial'
            elif h0 and h0.lower() not in GEN and len(h0) <= 46:
                titulo = h0
            else:
                titulo = ctx or (m['titulo'].split(':')[0].split('(')[0].strip() + ' · cuadro')
            if any(t['titulo'] == titulo for t in tablas):
                titulo = (ctx + ' · ' + h0) if ctx and ctx != titulo else titulo + ' (' + str(len(tablas) + 1) + ')'
                if any(t['titulo'] == titulo for t in tablas):
                    titulo = titulo + ' (' + str(len(tablas) + 1) + ')'
            f = kw.get('fuente')
            f = re.sub(r'^[,;\s]+', '', limpia(f)) if isinstance(f, str) else ''
            tablas.append({'titulo': titulo[:90], 'fuente': f[:200] or 'Guía SIAM NikaMed', 'cols': hd, 'filas': filas})
    if not defin:
        defin = m['intro']
    d = {
        'id': 'siam-u%d-' % up + slug(m['titulo'].split(':')[0] if m['titulo'].lower().startswith('farmacolog') is False else m['titulo']),
        'area': 'siam', 'titulo': re.sub(r'\s*\(con lista de cotejo\)', '', m['titulo']), 'alias': [], 'up': ['sm%d' % up],
        'unidad': 'UP%d · %s' % (up, NOMBRES['up%d' % up]), 'definicion': corta(defin, 520) or corta(m['intro'], 520) or limpia(m['titulo']),
    }
    for k, v in p.items():
        v = [corta(x) for x in v if x]
        if k != 'tratamiento' and v:
            d[k] = v[:7]
    if trat_ctx:
        d['tratamiento'] = [{'titulo': corta(t, 90) or 'Tratamiento', 'pasos': pasos(it[:8])} for t, it in trat_ctx[:5]]
    if contraste:
        d['contraste'] = {'estado': 'difiere', 'fuente': contraste[0][0], 'puntos': [corta(x) for _, it in contraste for x in it][:6]}
    fu = fuente_de(m)
    d['fuente'] = {'guia': fu[:260], 'sociedad': 'Guía SIAM NikaMed', 'anio': '', 'tipo': 'guia' if RX_GUIA.search(fu) else 'libro'}
    if any('†' in str(v) for v in d.values()) or any('†' in c for t in tablas for r in t['filas'] for c in r):
        d['fuente']['nota'] = '† = dato general de práctica clínica, a verificar con la guía vigente.'
    d['estado'] = 'guia' if d['fuente']['tipo'] == 'guia' else 'verificar'
    placas = ''
    for rx, pl in PLACAS:
        if re.search(rx, m['titulo'], re.I):
            placas = pl
            break
    return d, placas, tablas[:6]


def fichas_unidad(n):
    fichas, laminas, clasif = [], {}, {}
    vistos = set()
    for m in modulos(n):
        if m['nivel'] == 'base' or OMITIR.search(m['titulo']):
            continue
        d, placas, tablas = ficha_de(m, n)
        base = d['id']
        k = 2
        while d['id'] in vistos:
            d['id'] = base + '-' + str(k)
            k += 1
        vistos.add(d['id'])
        fichas.append(d)
        laminas[d['id']] = placas.split()
        clasif[d['id']] = tablas
    return fichas, laminas, clasif


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    n = int(sys.argv[1])
    f, l, c = fichas_unidad(n)
    for p in f:
        print(p['id'], '|', p['titulo'][:60], '| def', len(p['definicion']), '| dx', len(p.get('diagnostico', [])), 'est', len(p.get('estudios', [])), 'fis', len(p.get('fisiopatologia', [])), 'trat', len(p.get('tratamiento', [])), 'seg', len(p.get('seguimiento', [])), 'rojo', len(p.get('banderas', [])), '| tablas', len(c[p['id']]), '| placas', len(l[p['id']]))
    if len(sys.argv) > 2:
        x = [p for p in f if sys.argv[2] in p['id']][0]
        print(json.dumps({k: v for k, v in x.items()}, ensure_ascii=False, indent=1)[:6000])
