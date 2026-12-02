# -*- coding: utf-8 -*-
"""Iconos de libro con la portada real: imagen para la sala (assets/libros/<libro>.webp) y .ico para el escritorio de Windows.
Pasos: se toma la portada del PDF (sin la marca «booksmedicos.org», que se borra del texto de la página), se la redondea y se le da cuerpo de libro
(lomo con relieve, canto de hojas a la derecha y abajo, sombra); la imagen web es cuadrada con el libro centrado y el .ico trae 16 a 256 px.
Uso: python -I build.py [harrison farreras]"""
import os, sys, io
import pymupdf
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageChops
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(HERE, '..', '..'))
WEB = os.path.join(RAIZ, 'assets', 'libros'); os.makedirs(WEB, exist_ok=True)
ICO = r'C:/Users/Augusto/Desktop/Medicina/QUINTO AÑO/Cirugia 2025/Iconos de libros'; os.makedirs(ICO, exist_ok=True)
_M = r'C:/Users/Augusto/Desktop/Medicina/'
_C = _M + 'QUINTO AÑO/Cirugia 2025/'
_G = _M + 'QUINTO AÑO/Gineco 2025/'
# caja: franjas (fracciones de la imagen) donde está la marca · modo 'blanco' (texto claro, umbral = mínimo de canal) u 'oscuro' (texto negro, umbral = máximo de canal)
LIBROS = {
    'harrison': dict(pdf=_M + 'CUARTO AÑO/Harrison Principios de Medicina Interna 21a Edicion.pdf', pagina=1, caja=[(0.14, 0.428, 0.62, 0.509), (0.62, 0.428, 0.90, 0.496)], umbral=120, nombre='Harrison - Principios de Medicina Interna 21 ed'),
    'farreras': dict(pdf=_M + 'CUARTO AÑO/Farreras Rozman Medicina Interna 20a Edicion.pdf', pagina=1, caja=[(0.06, 0.60, 0.92, 0.70)], umbral=185, nombre='Farreras-Rozman - Medicina Interna 20 ed'),
    'atls': dict(pdf=_C + 'ATLS 2025.pdf', pagina=1, nombre='ATLS 11 ed'),
    'gimenez': dict(pdf=_C + 'GIMENEZ 2EDOCR enfoque.pdf', pagina=1, nombre='Gimenez - Cirugia 2 ed'),
    'gori': dict(pdf=_M + 'Ginecologia de Gori - limpio.pdf', pagina=1, nombre='Gori - Ginecologia 3 ed'),
    'schu': dict(imagen='fuentes/schu.png', recorte='contenido', nombre='SCHU - Manual de Urologia 3 ed'),   # portada oficial 3.ª ed. (schu.cl)
    'silberman': dict(imagen='fuentes/silberman.jpg', nombre='Silberman y Varaona - Ortopedia y Traumatologia 3 ed'),
    'ramos': dict(imagen='fuentes/ramos.jpg', nombre='Ramos Vertiz - Traumatologia y Ortopedia 2 ed'),
    'galindo': dict(imagen='fuentes/galindo.jpg', caja=[(0.20, 0.93, 0.74, 0.985)], umbral=165, nombre='Galindo - Enciclopedia de Cirugia Digestiva'),
    'schwarcz': dict(pdf=_M + 'OBSTETRICIA SCHWARZ 7MA ED - A4 OCR y marcadores.pdf', pagina=1, nombre='Schwarcz - Obstetricia 7 ed'),
    'michans': dict(pdf=_C + 'Cirugia de Michans 5a Edicion_booksmedicos.org.pdf', pagina=1, caja=[(0.07, 0.745, 0.95, 0.845)], umbral=75, modo='oscuro', nombre='Michans - Cirugia 5 ed'),
    'schwartz': dict(pdf=_C + 'Schwartz Principios de Cirugiia 10a Edicion_booksmedicos.org.pdf', pagina=1, caja=[(0.10, 0.785, 0.95, 0.85)], umbral=75, modo='oscuro', nombre='Schwartz - Principios de Cirugia 10 ed'),
    'tanagho': dict(pdf=_C + 'smith-y-tanagho-urologia-general-18va-ed.pdf', pagina=1, nombre='Smith y Tanagho - Urologia general 18 ed'),
    'salud': dict(pdf=_G + 'SALUD DE LA MUJER - FINAL con ISBN2b.pdf', pagina=1, nombre='Salud de la Mujer UNLP'),
    'williams': dict(pdf=_M + 'Williams Obstetricia 26a Edicion - limpio.pdf', pagina=1, nombre='Williams - Obstetricia 26 ed'),
    'cto': dict(pdf=_M + 'Traumatologia_fuentes/cto.pdf', pagina=1, nombre='Manual CTO - Traumatologia 11 ed'),
    'orrego': dict(pdf=_M + 'Traumatologia_fuentes/orrego.pdf', pagina=1, nombre='Orrego y Moran - Ortopedia y Traumatologia'),
    'guzman': dict(pdf=_M + 'Traumatologia_fuentes/qxmedic.pdf', pagina=1, nombre='Guzman - Traumatologia QxMedic'),
}


def quitar_marca(img, caja, umbral=185, modo='blanco'):
    """La portada es una sola imagen con «booksmedicos.org» incluido: se pinta de nuevo esa franja con el fondo (inpainting) usando como máscara los píxeles blancos."""
    a = np.array(img.convert('RGB')); h, w = a.shape[:2]
    m = np.zeros((h, w), np.uint8)
    for c in caja:
        x0, y0, x1, y1 = int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h)
        zona = a[y0:y1, x0:x1]
        mz = ((zona.min(axis=2) > umbral) if modo == 'blanco' else (zona.max(axis=2) < umbral)).astype(np.uint8) * 255
        m[y0:y1, x0:x1] = mz
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(5, w // 120),) * 2), iterations=2)
    tope = np.zeros((h, w), np.uint8)       # la dilatación no debe salirse de las franjas (si no, se come las letras vecinas)
    for c in caja: tope[int(c[1] * h):int(c[3] * h) + 2, int(c[0] * w):int(c[2] * w)] = 255
    m = cv2.bitwise_and(m, tope)
    mascara = m
    bgr = cv2.cvtColor(a, cv2.COLOR_RGB2BGR)
    out = cv2.inpaint(bgr, m, max(4, w // 150), cv2.INPAINT_TELEA)
    return Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)), int(mascara.sum() // 255)


def portada(cfg, ancho=520):
    if cfg.get('imagen'):
        img = Image.open(os.path.join(HERE, cfg['imagen'])).convert('RGB')
        if cfg.get('recorte') == 'contenido':       # recorta el margen blanco
            a = np.array(img); mask = (a.min(axis=2) < 245); ys, xs = np.where(mask)
            x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); mx, my = int((x1 - x0) * .05), int((y1 - y0) * .04)
            img = img.crop((max(0, x0 - mx), max(0, y0 - my), min(img.width, x1 + mx), min(img.height, y1 + my)))
        if img.width < 1100: k = 1100 / img.width; img = img.resize((1100, round(img.height * k)), Image.LANCZOS)
    else:
        d = pymupdf.open(cfg['pdf']); p = d[cfg['pagina'] - 1]
        k = 1100 / p.rect.width
        pm = p.get_pixmap(matrix=pymupdf.Matrix(k, k), colorspace=pymupdf.csRGB)
        img = Image.frombytes('RGB', (pm.width, pm.height), pm.samples)
    if cfg.get('caja'):
        img, n = quitar_marca(img, cfg['caja'], cfg['umbral'], cfg.get('modo', 'blanco'))
        print('  píxeles repintados', n)
    img = img.resize((ancho, round(ancho * img.height / img.width)), Image.LANCZOS)
    return img.convert('RGBA'), False


def libro3d(cov, radio=14):
    w, h = cov.size
    # esquinas redondeadas (más marcadas a la derecha; el lomo a la izquierda es más recto)
    m = Image.new('L', (w, h), 0); dm = ImageDraw.Draw(m)
    dm.rounded_rectangle((0, 0, w - 1, h - 1), radius=radio, fill=255); dm.rectangle((0, 0, radio, h), fill=0); dm.rounded_rectangle((0, 0, radio * 2, h - 1), radius=4, fill=255)
    cov = cov.copy(); cov.putalpha(m)
    # lomo: bisagra oscura + brillo
    lomo = Image.new('RGBA', (w, h), (0, 0, 0, 0)); dl = ImageDraw.Draw(lomo)
    ancho = max(10, w // 18)
    for i in range(ancho):
        a = int(150 * (1 - i / ancho) ** 1.6); dl.line((i, 0, i, h), fill=(0, 0, 0, a))
    for i in range(3): dl.line((ancho + 2 + i, 0, ancho + 2 + i, h), fill=(255, 255, 255, 38 - i * 12))
    dl.line((ancho - 1, 0, ancho - 1, h), fill=(0, 0, 0, 90))
    cov = Image.alpha_composite(cov, Image.composite(lomo, Image.new('RGBA', (w, h), (0, 0, 0, 0)), m))
    # brillo diagonal suave
    br = Image.new('RGBA', (w, h), (0, 0, 0, 0)); db = ImageDraw.Draw(br)
    db.polygon([(w * .18, 0), (w * .55, 0), (w * .15, h * .55), (w * .02, h * .55)], fill=(255, 255, 255, 26))
    cov = Image.alpha_composite(cov, Image.composite(br, Image.new('RGBA', (w, h), (0, 0, 0, 0)), m))
    # canto de las hojas (derecha y abajo), con rayitas
    g = max(7, w // 28)
    L = Image.new('RGBA', (w + g, h + g), (0, 0, 0, 0)); dp = ImageDraw.Draw(L)
    dp.rounded_rectangle((g // 2, g // 2, w + g - 2, h + g - 2), radius=radio, fill=(244, 240, 228, 255))
    for k in range(3, g, 2):
        dp.line((w + k - 2, g, w + k - 2, h + k - 2), fill=(200, 194, 178, 255)); dp.line((g, h + k - 2, w + k - 2, h + k - 2), fill=(214, 208, 192, 255))
    L.alpha_composite(cov, (0, 0))
    return L


def con_sombra(libro, lado, margen=0.06):
    w, h = libro.size
    esc = min(lado * (1 - 2 * margen) / w, lado * (1 - 2 * margen) / h)
    lb = libro.resize((max(1, round(w * esc)), max(1, round(h * esc))), Image.LANCZOS)
    c = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    x, y = (lado - lb.width) // 2, (lado - lb.height) // 2
    sh = Image.new('RGBA', (lado, lado), (0, 0, 0, 0)); a = lb.split()[3].point(lambda v: int(v * 0.55))
    sh.paste((0, 0, 0, 255), (x + max(2, lado // 40), y + max(3, lado // 28)), a)
    sh = sh.filter(ImageFilter.GaussianBlur(max(2, lado // 40)))
    c.alpha_composite(sh); c.alpha_composite(lb, (x, y))
    return c


def main():
    claves = [a for a in sys.argv[1:] if a in LIBROS] or list(LIBROS)
    for k in claves:
        cfg = LIBROS[k]; cov, queda = portada(cfg)
        if queda: print('  ⚠ la marca sigue en el texto de la portada', k)
        lb = libro3d(cov)
        web = con_sombra(lb, 320)
        web.save(os.path.join(WEB, k + '.webp'), 'WEBP', quality=92, method=6)
        big = con_sombra(lb, 256)
        big.save(os.path.join(ICO, cfg['nombre'] + '.ico'), format='ICO', sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
        big.save(os.path.join(ICO, cfg['nombre'] + '.png'))
        print(k, 'ok', os.path.getsize(os.path.join(WEB, k + '.webp')) // 1024, 'KB web ·', os.path.getsize(os.path.join(ICO, cfg['nombre'] + '.ico')) // 1024, 'KB ico')


if __name__ == '__main__':
    main()
