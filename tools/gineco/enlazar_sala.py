# -*- coding: utf-8 -*-
"""Enlaza flashcards a los materiales de la sala de Gineco (data/gineco_data.json) segun las palabras del titulo.
Idempotente: no toca lo ya enlazado. Uso: python tools/gineco/enlazar_sala.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = [(p, v.split()) for p, v in [
    (r'[Aa]borto', 'gin-aborto gin-ive-ile'), (r'[Ee]ct[óo]pico', 'gin-ectopico'), (r'trofobl[áa]st|\bmola\b', 'gin-etg'),
    (r'Hemorragias durante el embarazo', 'gin-aborto gin-ectopico gin-etg obs-placenta-previa obs-dppni'), (r'primera mitad', 'gin-aborto gin-ectopico gin-etg'),
    (r'segunda mitad|[Pp]lacenta previa|placentarios hemorr|Anormalidades placentarias', 'obs-placenta-previa obs-dppni'),
    (r'Abdomen agudo', 'gin-dolor-pelvico-agudo gin-ectopico'), (r'[Mm]alas noticias|SPIKES|Duelo', 'gin-aborto'),
    (r'pélvica inflamatoria|pelviana inflamatoria|\bEPI\b', 'gin-epi'), (r'[Ee]ndometriosis', 'gin-endometriosis'), (r'adenomiosis', 'gin-adenomiosis'),
    (r'[Mm]iomatosis|Sarcomas uterinos', 'gin-miomatosis'), (r'ovario poliqu|SOP|hiperandrog', 'gin-sop'), (r'[Hh]emorragia uterina anormal|[Ss]angrado uterino', 'gin-sua'),
    (r'[Aa]menorrea', 'gin-amenorreas gin-fop'), (r'[Pp]rolactin', 'gin-hiperprolactinemia'), (r'metab[óo]lico|[Tt]ejido adiposo', 'gin-sop'),
    (r'infertilidad|fertilidad|[Rr]eproducci[óo]n (humana|asistida)|Medicina reproductiva', 'gin-infertilidad'), (r'[Mm]asas? anexial|Patolog[íi]a del ovario|tubaria', 'gin-masa-anexial'),
    (r'Patolog[íi]a del ovario', 'gin-cancer-ovario gin-tumores-germinales-ovario'), (r'[Ee]ndoscop', 'gin-miomatosis gin-polipo-endometrial'),
    (r'[Aa]nticoncep|Planificaci[óo]n familiar|planificaci[óo]n familiar|métodos anticonceptivos|Anticonceptivos', 'mac-marco mac-aco mac-diu-cobre mac-implante mac-ahe gin-anticoncepcion-ale'), (r'libre de estr[óo]genos', 'gin-anticoncepcion-ale mac-aops mac-implante'),
    (r'Esterilizaci[óo]n', 'mac-quirurgica'), (r'[Ee]mbarazo adolescente', 'gin-embarazo-adolescente mac-adolescencia'),
    (r'VPH|HPV|citolog|cervicouterino|intraepitelial|tamizaje|TGI|screening en ginecolog', 'gin-tamizaje-ccu gin-cancer-cuello'), (r'c[áa]ncer (invasor )?de (cuello|c[ée]rvix)|C[áa]ncer (invasor )?de (cuello|c[ée]rvix)', 'gin-cancer-cuello gin-tamizaje-ccu'),
    (r'flujo|[Ii]nfecciones no virales|[Pp]atolog[íi]a vaginal|microbioma', 'gin-flujo'), (r'transmisi[óo]n sexual|[Ii]nfecciones virales', 'gin-flujo gin-epi gin-tamizaje-ccu'),
    (r'[Pp]atolog[íi]a vulvar', 'gin-flujo'), (r'control ginecol|mujer sana|ambulatoria|atenci[óo]n primaria|edad reproductiva|atenci[óo]n integral de la mujer$', 'gin-tamizaje-ccu'),
    (r'[Mm]amograf|Eco mamaria|mamaria - pelviana|ecograf[íi]a ginecol[óo]gica mamaria|[Cc]l[íi]nica mamaria|examen mamario|Ex Mamario|[Aa]utoexamen|diagn[óo]stico de la mama|[Pp]atolog[íi]a mamaria', 'gin-mama-benigna gin-cancer-mama'),
    (r'C[áa]ncer de mama|c[áa]ncer de mama', 'gin-cancer-mama'), (r'Eje hipot|Ciclo trif|Fisiolog[íi]a sexual', 'gin-eje-hho gin-ciclo-menstrual'),
    (r'Anatom[íi]a (del aparato|de los [óo]rganos)', 'gin-ciclo-menstrual gin-eje-hho'), (r'[Ss]emiolog[íi]a (y estudios|ginecol)|Ex Ginecol|[Ee]cograf[íi]a ginecol|im[áa]genes en ginecolog', 'gin-masa-anexial gin-tamizaje-ccu'),
    (r'[Pp]ubertad|adolescencia', 'gin-pubertad-precoz gin-retraso-puberal'), (r'[Rr]etraso puberal', 'gin-retraso-puberal'),
    (r'infanto ?juvenil|Unidad 2', 'gin-pubertad-precoz gin-retraso-puberal gin-genitales-ambiguos'), (r'[Ee]mbriolog[íi]a urogenital|diferenciaci[óo]n sexual|genitourinarias cong', 'gin-diferenciacion-sexual gin-genitales-ambiguos gin-malformaciones-mullerianas'),
    (r'[Mm]enopausia|[Cc]limaterio|envejecimiento|THM|terapia hormonal', 'gin-climaterio gin-osteoporosis'), (r'[Oo]steoporosis', 'gin-osteoporosis'),
    (r'endometrio|Endometrio', 'gin-cancer-endometrio gin-hiperplasia-endometrio gin-polipo-endometrial'), (r'Sangrado uterino anormal', 'gin-sangrado-posmenopausico'),
    (r'[Uu]roginecolog|[Pp]atolog[íi]a urinaria|piso pelviano|f[íi]stulas', 'gin-incontinencia gin-prolapso'), (r'[Dd]istopias', 'gin-prolapso'), (r'biolog[íi]a tumoral', 'gin-cancer-endometrio gin-cancer-ovario'),
    (r'[Cc]ontrol prenatal|cuidado prenatal|Atenci[óo]n prenatal|preconcepcional|Diagn[óo]stico del embarazo|Generalidades de la obstetricia', 'obs-control-prenatal'),
    (r'Maniobras de Leopold|[Ee]st[áa]tica fetal|mujer gr[áa]vida|mujer grav[íi]dica', 'obs-leopold'), (r'[Ee]mbriog[ée]nesis|[Dd]esarrollo embrio|placentaci[óo]n|Implantaci[óo]n|L[íi]quido amni', 'obs-embriologia'),
    (r'[Tt]eratolog|F[áa]rmacos y embarazo', 'obs-teratogenos'), (r'[Ss]creening del primer|Gen[ée]tica|Diagn[óo]stico prenatal|Anatom[íi]a fetal|Im[áa]genes obst|primer trimestre \(|Ecograf[íi]a del primer', 'obs-tamizaje-prenatal'),
    (r'salud fetal|bienestar fetal|vitalidad fetal|Doppler|Valoraci[óo]n fetal|Muerte fetal', 'obs-salud-fetal obs-monitoreo-fcf'), (r'[Mm]onitoreo|Valoraci[óo]n durante el trabajo', 'obs-monitoreo-fcf'),
    (r'[Hh]ipertensi[óo]n y embarazo|hipertensivos|[Pp]reeclampsia|[Ee]clampsia|inducidas por el embarazo', 'obs-hipertension'), (r'[Hh]ipertensi[óo]n cr[óo]nica', 'obs-hta-cronica obs-hipertension'),
    (r'[Dd]iabetes', 'obs-dg'), (r'[Cc]olestasis|hep[áa]ticos, biliares', 'obs-colestasis'), (r'[Rr]estricci[óo]n del crecimiento|RCIU|[Tt]rastornos del crecimiento', 'obs-rciu'),
    (r'[Gg]emelar|m[úu]ltiple|multifetal', 'obs-gemelar'), (r'[Rr]otura prematura|[Rr]uptura prematura', 'obs-rpm'), (r'pret[ée]rmino|corticoste|Corticoides|prematuro', 'obs-ppp'),
    (r'[Ee]streptococo', 'obs-rpm obs-ppp'), (r'HIV|VIH', 'obs-vih'), (r'S[íi]filis', 'obs-sifilis'), (r'[Tt]oxoplasm|TORCH|perinatales|perinatal$|Enfermedades infecciosas', 'obs-torch obs-sifilis obs-vih'), (r'Enfermedades infecciosas', 'obs-zika'),
    (r'COVID', 'obs-covid'), (r'[Aa]nemia|hematol[óo]gicas', 'obs-anemia'), (r'Rh|Enfermedades fetales|Tratamiento fetal', 'obs-ehp'),
    (r'[Tt]rombofilia|antifosfol|tromboemb', 'obs-trombofilia-saf'), (r'emesis|hiper[ée]m|gastrointestinales', 'obs-hiperemesis'), (r'[Ii]nfecci[óo]n urinaria|renales y de v[íi]as', 'obs-itu-embarazo'),
    (r'[Oo]besidad|Nutrici[óo]n', 'obs-obesidad'), (r'cardiovasculares', 'obs-cardiopatia'), (r'[Tt]rastornos endocrinos', 'obs-tiroides obs-feocromocitoma'), (r'Conjuntivopat', 'obs-lupus obs-trombofilia-saf'),
    (r'neurol[óo]gicos', 'obs-epilepsia'), (r'[Pp]rolongado|post[ée]rmino|posmaduro', 'obs-prolongado'), (r'[Ee]mbarazo patol[óo]gico', 'obs-hipertension obs-dg obs-rciu'),
    (r'Fen[óo]menos activos|canal del parto|[Tt]rabajo de parto( normal)?( \(|$| \*| ·)|parto normal|Fisiolog[íi]a del trabajo|Parto vaginal ·|v[íi]a p[úu]blica', 'obs-canal-mecanismo obs-fases-parto'),
    (r'[Ii]nducci[óo]n', 'obs-induccion-parto obs-prolongado'), (r'[Dd]istocia|Trabajo de parto anormal|parto patol[óo]gico', 'obs-distocia-hombros obs-parto-instrumental'),
    (r'episiotom[íi]a|desgarros', 'obs-desgarros-perineales'), (r'quir[úu]rgico|instrumental', 'obs-parto-instrumental'), (r'[Cc]es[áa]rea', 'obs-induccion-parto'),
    (r'[Pp]uerper|[Ll]actancia|[Cc]uarto trimestre', 'obs-puerperio-patologico mac-puerperio'), (r'[Aa]lumbramiento|[Hh]emorragia pos ?t?parto|[Hh]emorragia obst[ée]trica', 'obs-hpp obs-inversion-uterina'),
    (r'reci[ée]n nacido', 'obs-reanimacion-neonatal'), (r'Mortalidad materna|emergencia obst', 'obs-hpp obs-hipertension'), (r'Modificaciones|Adaptaciones fisiol|Fisiolog[íi]a materna', 'obs-control-prenatal')]]


def main():
    p = os.path.join(ROOT, 'data/gineco_data.json')
    raw = open(p, 'rb').read().decode('utf8')
    d = json.loads(raw)
    ids = {x['id'] for x in json.load(open(os.path.join(ROOT, 'data/nikafarma_patologias.json'), encoding='utf8'))['patologias']}
    crlf = '\r\n' in raw
    def volcar(o):
        s = json.dumps(o, ensure_ascii=False, indent=2)
        return (s.replace('\n', '\r\n') if crlf else s) + ('\r\n' if raw.endswith('\r\n') else '\n' if raw.endswith('\n') else '')
    assert volcar(d) == raw, 'el formato de gineco_data.json no se conserva'
    grupos = []
    for u in d['units']:
        grupos.append((u['id'], u.get('materiales', [])))
        grupos += [(s.get('id'), s.get('materiales', [])) for s in u.get('secciones', [])]
    total = 0
    for g, mats in grupos:
        hechos, sin = 0, []
        for m in mats:
            t = m.get('title', '')
            if m.get('fichas') or m.get('type') == 'video' or re.search(r'libro entero|Libro completo|400 casos', t):
                continue
            f = [x for rx, v in R if re.search(rx, t) for x in v]
            f = list(dict.fromkeys(f))[:6]
            if not f:
                sin.append(t)
                continue
            assert all(x in ids for x in f), [x for x in f if x not in ids]
            m['fichas'] = f
            hechos += 1
        total += hechos
        print(g, hechos, 'enlazados,', len(sin), 'sin ficha', [s[:48] for s in sin])
    open(p, 'wb').write(volcar(d).encode('utf8'))
    print('total', total)


if __name__ == '__main__':
    main()
