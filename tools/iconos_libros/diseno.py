# -*- coding: utf-8 -*-
"""Íconos de libro diseñados (no hay portada que copiar): «Guías NikaMed» en el color y con el símbolo de cada área, y el apunte del Hospital de Clínicas.
Salida: assets/libros/guia_<área>.webp, apunte_hc.webp y los .ico/.png en «Iconos de libros». Uso: python -I diseno.py"""
import os, sys, io
import numpy as np
import pymupdf
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from build import libro3d, con_sombra, WEB, ICO
FUENTE_B = r'C:/Windows/Fonts/segoeuib.ttf'; FUENTE = r'C:/Windows/Fonts/segoeui.ttf'; FUENTE_S = r'C:/Windows/Fonts/seguisb.ttf'
W, H = 520, 700
# área: (nombre, color oscuro, color claro, símbolo lucide)
AREAS = {
    'cirugia': ('Cirugía', '#06284f', '#1d8fe0', '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>'),
    'ginecologia': ('Ginecología y Obstetricia', '#5b0f3a', '#d24aa3', '<path d="M12 15v7"/><path d="M9 19h6"/><circle cx="12" cy="9" r="6"/>'),
    'siam': ('S.I.A.M.', '#6b0f24', '#e11d48', '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>'),
    'pfo': ('PFO · Práctica Final', '#0b3b38', '#14a99b', '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>'),
    'medicinalegal': ('Medicina Legal', '#3d2a12', '#b9803a', '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>'),
    'medicinadeportiva': ('Medicina Deportiva', '#0f3d1d', '#22b04f', '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>'),
}


def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def simbolo(svg_interior, px, color=(255, 255, 255), trazo=1.7):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="{px}" height="{px}" fill="none" stroke="rgb{color}" stroke-width="{trazo}" stroke-linecap="round" stroke-linejoin="round">{svg_interior}</svg>'
    d = pymupdf.open(stream=svg.encode(), filetype='svg'); p = d[0]
    pm = p.get_pixmap(matrix=pymupdf.Matrix(px / p.rect.width, px / p.rect.height), alpha=True)
    return Image.frombytes('RGBA', (pm.width, pm.height), pm.samples)


def degradado(c0, c1, w, h):
    a = np.linspace(0, 1, h)[:, None, None]; b = np.array(c0)[None, None, :] * (1 - a) + np.array(c1)[None, None, :] * a
    return Image.fromarray(np.repeat(b, w, axis=1).astype('uint8')).convert('RGBA')


def centrado(dr, y, t, fuente, relleno, ancho=W):
    b = dr.textbbox((0, 0), t, font=fuente); dr.text(((ancho - (b[2] - b[0])) // 2, y), t, font=fuente, fill=relleno)


def guia(clave):
    nombre, oscuro, claro, sim = AREAS[clave]; c0, c1 = hexrgb(oscuro), hexrgb(claro)
    im = degradado(c0, c1, W, H)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for r, a in ((520, 22), (400, 20), (290, 18)): d.ellipse((W - r * .65, H - r * .55, W + r * .35, H + r * .45), outline=(255, 255, 255, a), width=3)   # arcos suaves
    d.polygon([(0, 0), (W * .55, 0), (0, H * .42)], fill=(255, 255, 255, 18))
    im.alpha_composite(ov)
    dr = ImageDraw.Draw(im)
    # isotipo N de Nika arriba
    try:
        n = Image.open(os.path.join(HERE, 'fuentes', 'n_nika.webp')).convert('RGBA'); n.thumbnail((92, 92)); im.alpha_composite(n, ((W - n.width) // 2, 40))
    except Exception: pass
    # medallón con el símbolo del área
    cx, cy, R = W // 2, 300, 128
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse((cx - R, cy - R + 10, cx + R, cy + R + 10), fill=(0, 0, 0, 90)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    med = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dm = ImageDraw.Draw(med)
    dm.ellipse((cx - R, cy - R, cx + R, cy + R), fill=(255, 255, 255, 40), outline=(255, 255, 255, 190), width=5)
    dm.ellipse((cx - R + 16, cy - R + 16, cx + R - 16, cy + R - 16), outline=(255, 255, 255, 90), width=2)
    im.alpha_composite(med)
    s = simbolo(sim, 150, trazo=1.6); im.alpha_composite(s, (cx - 75, cy - 75))
    dr = ImageDraw.Draw(im)
    centrado(dr, 470, 'GUÍA DE ESTUDIO', ImageFont.truetype(FUENTE_B, 44), (255, 255, 255, 255))
    dr.line((W // 2 - 70, 538, W // 2 + 70, 538), fill=(255, 255, 255, 170), width=3)
    f = ImageFont.truetype(FUENTE_S, 30 if len(nombre) < 20 else 24)
    centrado(dr, 556, nombre, f, (255, 255, 255, 240))
    centrado(dr, 636, 'NikaMed', ImageFont.truetype(FUENTE_B, 28), (255, 255, 255, 200))
    return im


def apunte_hc():
    im = Image.new('RGBA', (W, H), (252, 249, 240, 255)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 150), fill=(18, 52, 98, 255)); d.rectangle((0, 150, W, 158), fill=(196, 160, 70, 255))
    centrado(d, 50, 'APUNTE', ImageFont.truetype(FUENTE_B, 48), (255, 255, 255, 255))
    logo = Image.open(os.path.join(HERE, 'fuentes', 'hc_logo.jpg')).convert('RGB'); logo.thumbnail((230, 230))
    m = Image.new('L', logo.size, 0); ImageDraw.Draw(m).ellipse((0, 0, logo.width - 1, logo.height - 1), fill=255)
    la = logo.convert('RGBA'); la.putalpha(m); im.alpha_composite(la, ((W - la.width) // 2, 200))
    centrado(d, 450, 'Obstetricia', ImageFont.truetype(FUENTE_B, 58), (18, 52, 98, 255))
    centrado(d, 522, '2024', ImageFont.truetype(FUENTE_B, 40), (150, 118, 40, 255))
    centrado(d, 596, 'Hospital de Clínicas', ImageFont.truetype(FUENTE_S, 30), (60, 60, 60, 255))
    centrado(d, 634, '«José de San Martín»', ImageFont.truetype(FUENTE, 26), (90, 90, 90, 255))
    return im


def guardar(clave, im, nombre_ico):
    lb = libro3d(im)
    con_sombra(lb, 320).save(os.path.join(WEB, clave + '.webp'), 'WEBP', quality=92, method=6)
    big = con_sombra(lb, 256)
    big.save(os.path.join(ICO, nombre_ico + '.ico'), format='ICO', sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]); big.save(os.path.join(ICO, nombre_ico + '.png'))
    print(clave, 'ok')


if __name__ == '__main__':
    for k in AREAS: guardar('guia_' + k, guia(k), 'Guias NikaMed - ' + AREAS[k][0].replace('·', '-').replace('.', ''))
    guardar('apunte_hc', apunte_hc(), 'Apunte de Obstetricia 2024 - Hospital de Clinicas')
