# -*- coding: utf-8 -*-
"""Lee de la guia de Gineco (tools/guia_gineco) los esquemas propios (funciones fig_) con su pie y su fuente."""
import ast, importlib, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GUIA = os.path.join(ROOT, 'tools', 'guia_gineco')


def figuras():
    """{ 'up_nombre': (funcion, pie, fuente) }"""
    # tools/gineco tiene un contenido.py que taparia al paquete `contenido` de la guia: se saca del path
    aqui = os.path.normcase(os.path.dirname(os.path.abspath(__file__)))
    sys.path[:] = [GUIA] + [p for p in sys.path if os.path.normcase(os.path.abspath(p or os.getcwd())) != aqui]
    sys.modules.pop('contenido', None)
    out = {}
    for f in sorted(os.listdir(os.path.join(GUIA, 'contenido'))):
        if not (f.startswith('up0') and f.endswith('.py')):
            continue
        mod = importlib.import_module('contenido.' + f[:-3])
        arbol = ast.parse(open(os.path.join(GUIA, 'contenido', f), encoding='utf8').read())
        for n in ast.walk(arbol):
            if not (isinstance(n, ast.Call) and getattr(n.func, 'attr', '') == 'fig' and n.args):
                continue
            a = n.args[0]
            nombre = getattr(getattr(a, 'func', None), 'id', '')
            if not nombre.startswith('fig_'):
                continue
            textos = []
            for x in n.args[1:3]:
                try:
                    textos.append(eval(compile(ast.Expression(x), f, 'eval'), dict(vars(mod))))
                except Exception:
                    textos.append('')
            textos += [''] * (2 - len(textos))
            fuente = textos[1].replace('Esquema propio sobre ', '').replace('Esquema propio a partir de ', '').strip()
            out[f[2:4] + '_' + nombre[4:]] = (getattr(mod, nombre), textos[0].replace('**', ''), fuente)
    return out
