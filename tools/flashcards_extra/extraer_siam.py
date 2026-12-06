# -*- coding: utf-8 -*-
"""Lee los módulos de la guía SIAM (tools/guia_siam/contenido/upNN*.py) y arma, sin ejecutarlos, la estructura de una ficha por módulo clínico.
Uso: python -I extraer_siam.py N          -> lista los módulos de la UP N
     python -I extraer_siam.py N titulo   -> muestra la ficha de ese módulo (subcadena del título)"""
import ast, glob, json, os, re, sys, unicodedata
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
CONT = os.path.join(RAIZ, 'tools', 'guia_siam', 'contenido')


def entorno(path):
    """cadenas definidas en el nivel superior del archivo (HARB, CIT, ...)"""
    env = {}
    t = ast.parse(open(path, encoding='utf-8').read())
    for n in t.body:
        if isinstance(n, ast.ImportFrom) and n.module and n.module.startswith('contenido.'):
            sub = os.path.join(CONT, n.module.split('.', 1)[1] + '.py')
            if os.path.exists(sub) and os.path.abspath(sub) != os.path.abspath(path):
                e2 = entorno(sub)
                for a in n.names:
                    if a.name in e2:
                        env[a.asname or a.name] = e2[a.name]
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name):
            v = ev(n.value, env)
            if isinstance(v, str):
                env[n.targets[0].id] = v
    return env


def ev(n, env):
    """evalúa una expresión de texto (constantes, f-strings, sumas, listas); lo que no se puede resolver queda vacío"""
    if isinstance(n, ast.Constant):
        return n.value
    if isinstance(n, ast.JoinedStr):
        return ''.join(str(ev(v.value, env)) if isinstance(v, ast.FormattedValue) else str(v.value) for v in n.values)
    if isinstance(n, ast.Name):
        return env.get(n.id, '')
    if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Add):
        a, b = ev(n.left, env), ev(n.right, env)
        if isinstance(a, str) and isinstance(b, str):
            return a + b
        if isinstance(a, list) and isinstance(b, list):
            return a + b
        return ''
    if isinstance(n, (ast.List, ast.Tuple)):
        return [ev(e, env) for e in n.elts]
    if isinstance(n, ast.Call):
        # HARB.split(',')[0] y similares: se descartan
        return ''
    if isinstance(n, ast.Subscript):
        return ''
    return ''


def limpia(t):
    t = str(t)
    t = re.sub(r'\*\*|(?<!\w)\*(?!\s)|(?<=\S)\*(?!\w)', '', t)
    t = t.replace('*', '').replace(' ', ' ')
    t = re.sub(r'\s+', ' ', t).strip()
    return t


def modulos(up):
    """lista de módulos de la unidad: {archivo, titulo, nivel, calls[(attr, args, kwargs, lineno)]}"""
    out = []
    for f in sorted(glob.glob(os.path.join(CONT, 'up%02d*.py' % up))):
        env = entorno(f)
        t = ast.parse(open(f, encoding='utf-8').read())
        calls = []
        for n in ast.walk(t):
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr in ('h2', 'h3', 'ul', 'p', 'box', 'tabla'):
                calls.append((n.lineno, n.col_offset, n))
        calls.sort(key=lambda c: (c[0], c[1]))
        cur = None
        for ln, _, n in calls:
            a = n.func.attr
            args = [ev(x, env) for x in n.args]
            kw = {k.arg: ev(k.value, env) for k in n.keywords}
            if a == 'h2':
                cur = {'archivo': os.path.basename(f), 'titulo': limpia(args[0]) if args else '', 'nivel': args[1] if len(args) > 1 else '', 'intro': limpia(args[2]) if len(args) > 2 else '', 'calls': []}
                out.append(cur)
            elif cur is not None:
                cur['calls'].append((a, args, kw, ln))
    return out


def slug(t):
    t = unicodedata.normalize('NFD', t.lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')[:48]


def items_de(args):
    """textos de un u.ul / u.p / u.box"""
    r = []
    for a in args:
        if isinstance(a, str):
            r.append(limpia(a))
        elif isinstance(a, list):
            r += [limpia(x) for x in a if isinstance(x, str)]
    return [x for x in r if x]


if __name__ == '__main__':
    up = int(sys.argv[1])
    ms = modulos(up)
    if len(sys.argv) == 2:
        for i, m in enumerate(ms):
            c = [x[0] for x in m['calls']]
            print(i, m['archivo'], '|', m['nivel'], '|', m['titulo'][:90], '| tabla', c.count('tabla'), 'ul', c.count('ul'), 'box', c.count('box'))
