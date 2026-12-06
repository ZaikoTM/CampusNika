// js/nikaFlashcards.js — Flashcards de tratamientos (post-it + recetario), panel de NikaFarma, Practicar y Simulador FlashCard.
// Datos: data/nikafarma_patologias.json (fichas con fuente, tipo guía/apunte y unidades problema `up`).
(function () {
  'use strict';
  const URL_DATOS = 'data/nikafarma_patologias.json';
  const URL_CX = 'data/flashcards_cirugia.json';
  const URL_CR = 'data/flashcards_criterios.json';
  const URL_FX = 'data/flashcards_farmacos.json';
  const URL_SM = 'data/flashcards_siam.json';
  const KEY_OK = 'nika_fc_ok';
  const PAPEL = { 'sm1': '#bbf7d0', 'sm2': '#fecdd3', 'sm3': '#ddd6fe', 'sm4': '#bae6fd', 'sm5': '#fed7aa', 'sm6': '#fbcfe8', 'sm7': '#fde68a', 'sm8': '#c7d2fe', 'sm9': '#e9d5ff', 'cr1': '#c7f9cc', 'cr2': '#fbcfe8', 'cr3': '#fecdd3', 'cr4': '#ddd6fe', 'cr5': '#fde68a', 'cr6': '#bae6fd', 'fx1': '#fecdd3', 'fx2': '#ddd6fe', 'fx3': '#bae6fd', 'fx4': '#fbcfe8', 'fx5': '#bbf7d0', 'mc1': '#bae6fd', 'mc2': '#fbcfe8', 'mc3': '#ddd6fe', 'mc4': '#fecdd3', 'mc5': '#bbf7d0', 'cx1': '#c7f9cc', 'cx2': '#bae6fd', 'cx3': '#fde68a', 'cx4': '#fecdd3', 'cx5': '#ddd6fe', 'cx6': '#fed7aa', 'cx7': '#e9d5ff', 'cx8': '#fbcfe8', 'cx9': '#fff3a3', 'cx10': '#bbf7d0', 'cx11': '#c7d2fe', 'up1': '#fff3a3', 'up2': '#fbcfe8', 'up3-sec1': '#bbf7d0', 'up3-sec2': '#ddd6fe', 'up3-sec3': '#fed7aa', 'up3-sec4': '#bae6fd', 'up3-sec5': '#fecdd3', 'up4': '#e9d5ff' };
  const LOGO = 'assets/N%20NIKA.png';
  const PALETA = ['#fff3a3', '#fbcfe8', '#bbf7d0', '#ddd6fe', '#fed7aa', '#bae6fd', '#fecdd3', '#e9d5ff', '#c7f9cc', '#fde68a'];
  const areaDeUnidad = (u) => (/^cx\d+$/.test(String(u)) ? 'cirugia' : /^sm\d+$/.test(String(u)) ? 'siam' : /^cr\d+$/.test(String(u)) ? 'criterios' : /^fx\d+$/.test(String(u)) ? 'farmacos' : /^mc\d+$/.test(String(u)) ? 'anticoncepcion' : 'ginecologia');
  const unidadInicial = (ar) => (ar === 'cirugia' ? 'cx5' : ar === 'siam' ? 'sm1' : ar === 'criterios' ? 'cr1' : ar === 'farmacos' ? 'fx1' : ar === 'anticoncepcion' ? 'mc1' : 'up3-sec4');
  const descargoDe = (d, ar) => ((d.meta.descargos || {})[ar]) || d.meta.descargo;
  const areaDe = (p) => p.area || areaDeUnidad((p.up || [])[0]);
  const colorDe = (p) => { let h = 0; const t = String(p.id); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return PALETA[h % PALETA.length]; };
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const MC_UNIDADES = { mc1: 'Elegir y orientar', mc2: 'Hormonales combinados', mc3: 'Solo progestágeno y DIU', mc4: 'Emergencia y definitivos', mc5: 'Situaciones especiales' };
  const MC_FICHAS = { 'mac-marco': 'mc1', 'mac-mela-mbcf': 'mc1', 'mac-barrera': 'mc1', 'mac-cambio-metodo': 'mc1', 'mac-aco': 'mc2', 'mac-cme-combinados': 'mc2', 'mac-aci': 'mc2', 'mac-parche-anillo': 'mc2', 'mac-aops': 'mc3', 'mac-ampd': 'mc3', 'mac-implante': 'mc3', 'mac-diu-cobre': 'mc3', 'mac-siu-lng': 'mc3', 'gin-anticoncepcion-ale': 'mc3', 'mac-ahe': 'mc4', 'mac-quirurgica': 'mc4', 'mac-puerperio': 'mc5', 'mac-adolescencia': 'mc5', 'mac-perimenopausia': 'mc5', 'mac-vih': 'mc5', 'mac-discapacidad': 'mc5', 'mac-trans': 'mc5' };
  let D = null, cargando = null, modal = null;

  const leerOk = () => { try { return JSON.parse(localStorage.getItem(KEY_OK) || '{}') || {}; } catch (_) { return {}; } };
  const guardarOk = (o) => { try { localStorage.setItem(KEY_OK, JSON.stringify(o)); } catch (_) {} };

  // ---- sincronización entre dispositivos (tabla flashcards_progreso, RLS por usuario) ----
  const KEY_PEND = 'nika_fc_pend';
  const leerPend = () => { try { return JSON.parse(localStorage.getItem(KEY_PEND) || '[]') || []; } catch (_) { return []; } };
  const guardarPend = (a) => { try { localStorage.setItem(KEY_PEND, JSON.stringify(a)); } catch (_) {} };
  const cli = () => { try { return window.NikaSupabase && window.NikaSupabase.client; } catch (_) { return null; } };
  let uid = null, sincronizado = false;
  async function sesion() {
    if (uid) return uid;
    try { const c = cli(); if (!c) return null; if (window.NikaSupabase.ready) await window.NikaSupabase.ready; const r = await c.auth.getSession(); uid = r && r.data && r.data.session && r.data.session.user ? r.data.session.user.id : null; } catch (_) {}
    return uid;
  }
  async function empujar() {
    if (!(await sesion())) return false;
    const c = cli(), pend = leerPend(), resto = [];
    for (const op of pend) {
      try {
        const r = op.v ? await c.from('flashcards_progreso').upsert({ user_id: uid, ficha_id: op.id, actualizado_en: new Date().toISOString() }, { onConflict: 'user_id,ficha_id' })
                       : await c.from('flashcards_progreso').delete().eq('user_id', uid).eq('ficha_id', op.id);
        if (r && r.error) resto.push(op);
      } catch (_) { resto.push(op); }
    }
    guardarPend(resto);
    return resto.length === 0;
  }
  async function sincronizar() {
    if (sincronizado || !(await sesion())) return;
    try {
      if (!(await empujar())) return;
      const r = await cli().from('flashcards_progreso').select('ficha_id').eq('user_id', uid).limit(2000);
      if (r.error || !r.data) return;
      const o = {}; r.data.forEach((x) => { o[x.ficha_id] = 1; });
      guardarOk(o); sincronizado = true;
    } catch (_) {}
  }
  function marcar(id, v) {
    const o = leerOk(); if (v) o[id] = 1; else delete o[id]; guardarOk(o);
    const pend = leerPend().filter((x) => x.id !== id); pend.push({ id, v: !!v }); guardarPend(pend);
    empujar();
  }

  function cargar() {
    if (D) return Promise.resolve(D);
    if (cargando) return cargando;
    const opc = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    cargando = Promise.all([fetch(URL_DATOS, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }), opc(URL_CX), opc(URL_CR), opc(URL_FX), opc(URL_SM)])
      .then(([j, cx, cr, fx, sm]) => {
        (j.patologias || []).forEach((x) => { if (!x.area) x.area = 'ginecologia'; });
        if (cx && Array.isArray(cx.patologias)) {
          cx.patologias.forEach((x) => { if (x.fuente && !x.fuente.url) { const u = urlDeFuente(x.fuente); if (u) x.fuente.url = u; } });
          j.patologias = (j.patologias || []).concat(cx.patologias);
          j.meta = j.meta || {};
          j.meta.unidades = Object.assign({}, j.meta.unidades || {}, (cx.meta && cx.meta.unidades) || {});
          j.meta.tipos = Object.assign({}, j.meta.tipos || {}, (cx.meta && cx.meta.tipos) || {});
          j.meta.descargos = { cirugia: cx.meta && cx.meta.descargo };
        }
        if (cr && Array.isArray(cr.patologias)) {
          j.patologias = (j.patologias || []).concat(cr.patologias);
          j.meta = j.meta || {};
          j.meta.unidades = Object.assign({}, j.meta.unidades || {}, (cr.meta && cr.meta.unidades) || {});
          j.meta.descargos = Object.assign({}, j.meta.descargos || {}, { criterios: cr.meta && cr.meta.descargo });
        }
        if (fx && Array.isArray(fx.patologias)) {
          j.patologias = (j.patologias || []).concat(fx.patologias);
          j.meta = j.meta || {};
          j.meta.unidades = Object.assign({}, j.meta.unidades || {}, (fx.meta && fx.meta.unidades) || {});
          j.meta.descargos = Object.assign({}, j.meta.descargos || {}, { farmacos: fx.meta && fx.meta.descargo });
        }
        if (sm && Array.isArray(sm.patologias)) {
          j.patologias = (j.patologias || []).concat(sm.patologias);
          j.meta = j.meta || {};
          j.meta.unidades = Object.assign({}, j.meta.unidades || {}, (sm.meta && sm.meta.unidades) || {});
          j.meta.descargos = Object.assign({}, j.meta.descargos || {}, { siam: sm.meta && sm.meta.descargo });
        }
        // Métodos anticonceptivos: sección propia (siguen en UP3 · sección 1 de la sala de estudio)
        j.meta = j.meta || {};
        j.meta.unidades = Object.assign({}, j.meta.unidades || {}, MC_UNIDADES);
        (j.patologias || []).forEach((x) => { const u = MC_FICHAS[x.id]; if (u) { x.area = 'anticoncepcion'; x.up = [u].concat((x.up || []).filter((k) => k !== u)); } });
        return j;
      })
      .then((j) => sincronizar().then(() => j))
      .then((j) => {
        D = j;
        D.byId = {}; (j.patologias || []).forEach((p) => { D.byId[p.id] = p; p._h = norm([p.titulo].concat(p.alias || []).join(' ')); p._t = norm([p.definicion, (p.diagnostico || []).join(' '), (p.indicaciones || []).join(' ')].join(' ')); });
        return D;
      }).catch((e) => { cargando = null; console.warn('[flashcards]', e); return null; });
    return cargando;
  }

  // ---------- contenido por sección ----------
  // Formato legible: dosis y plazos resaltados, término inicial en negrita y una oración por línea.
  const RX_DOSIS = /(\d+(?:[.,]\d+)?(?:\s?[–-]\s?\d+(?:[.,]\d+)?)?\s?(?:mg\/kg\/h|mg\/kg\/día|mg\/kg|mg\/día|mg\/m²|mg\/ml|mg|mcg|µg|µg\/kg|UI|mUI\/ml|mU\/min|UI\/l|ml\/h|ml|mL|g\/día|g|U|%|semanas?|días?|horas?|meses|minutos|h|años|cm|mm|mmHg|mg\/dl|ng\/ml|µmol\/l))(?![A-Za-zÁÉÍÓÚáéíóúñ])/g;
  function fmt(texto) {
    const partes = String(texto == null ? '' : texto).replace(/\s+/g, ' ').trim().split(/(?<=[.;])\s+(?=[A-ZÁÉÍÓÚÑ¿(])/);
    return partes.map((o) => {
      let h = esc(o);
      h = h.replace(RX_DOSIS, '<mark class="fc-dosis">$1</mark>');
      h = h.replace(/^([^:<]{2,60}):\s/, '<strong class="fc-lead">$1:</strong> ');
      return '<span class="fc-or">' + h + '</span>';
    }).join('');
  }
  const lista = (a, c) => a && a.length ? '<ul' + (c ? ' class="' + c + '"' : '') + '>' + a.map((x) => '<li>' + fmt(x) + '</li>').join('') + '</ul>' : '';
  // Algoritmo de manejo: árbol de nodos { t: 'inicio'|'accion'|'decision'|'fin', txt, si:[...], no:[...] }
  function algNodos(ns) {
    return '<ol class="fa-flujo">' + (ns || []).map((n) => {
      const caja = '<div class="fa-caja">' + fmt(n.txt) + '</div>';
      if (n.t === 'decision') return '<li class="fa-n fa-decision">' + caja + '<div class="fa-ram"><div class="fa-si"><b>Sí</b>' + algNodos(n.si) + '</div><div class="fa-no"><b>No</b>' + algNodos(n.no) + '</div></div></li>';
      return '<li class="fa-n fa-' + esc(n.t || 'accion') + '">' + caja + '</li>';
    }).join('') + '</ol>';
  }
  function algTxt(ns, nivel) {
    const sg = '  '.repeat(nivel || 0);
    return (ns || []).map((n) => {
      if (n.t === 'decision') return sg + '◆ ' + n.txt + '\n' + sg + '  Sí →\n' + algTxt(n.si, (nivel || 0) + 2) + '\n' + sg + '  No →\n' + algTxt(n.no, (nivel || 0) + 2);
      return sg + (n.t === 'inicio' ? '▶ ' : n.t === 'fin' ? '■ ' : '→ ') + n.txt;
    }).join('\n');
  }
  function algFilas(ns, pref, out) {
    out = out || [];
    (ns || []).forEach((n) => {
      if (n.t === 'decision') { out.push({ h: (pref || '') + '◆ ' + n.txt }); out.push({ t: 'Sí: ' + (n.si || []).map((x) => x.txt).join(' → '), b: 1 }); out.push({ t: 'No: ' + (n.no || []).map((x) => x.txt).join(' → '), b: 1 }); }
      else out.push({ t: (n.t === 'inicio' ? '▶ ' : n.t === 'fin' ? '■ ' : '→ ') + n.txt, b: 0 });
    });
    return out;
  }
  const punt = (a) => (a || []).map((t) => ({ t, b: 1 }));
  const viñ = (a) => (a || []).map((x) => '• ' + x).join('\n');
  const bloquesDe = (b) => (b || []).map((q) => '<div class="fc-sub">' + esc(q.titulo) + '</div>' + (q.pasos || []).map((s) => '<div class="fc-paso"><b>' + esc(s.etiqueta) + '</b><span>' + fmt(s.texto) + '</span></div>').join('')).join('');
  const bloquesTxt = (b) => (b || []).map((q) => q.titulo + '\n' + (q.pasos || []).map((s) => '• ' + s.etiqueta + ': ' + s.texto).join('\n')).join('\n');
  const bloquesFilas = (b) => (b || []).flatMap((q) => [{ h: q.titulo }].concat((q.pasos || []).map((x) => ({ e: x.etiqueta, t: x.texto }))));
  // Fármacos vinculados a una patología: resumen y acceso a la ficha completa del fármaco
  const farmacosDe = (p) => (p.farmacos || []).map((id) => (D && D.byId && D.byId[id])).filter(Boolean);
  const farmHtml = (p) => farmacosDe(p).map((f) => {
    const dos = ((f.dosis || [])[0] || {}).pasos || [];
    return '<div class="fc-fx"><div class="fc-fx-h"><b>' + esc(f.titulo) + '</b><small>' + esc(f.definicion || '') + '</small></div>' +
      (f.mecanismo && f.mecanismo[0] ? '<div class="fc-fx-r"><i>Mecanismo</i><span>' + fmt(f.mecanismo[0]) + '</span></div>' : '') +
      (dos.length ? '<div class="fc-fx-r"><i>Dosis</i><span>' + dos.slice(0, 3).map((x) => fmt(x.etiqueta + ': ' + x.texto)).join('') + '</span></div>' : '') +
      ((f.contraindicaciones || [])[0] ? '<div class="fc-fx-r"><i>Contraindic.</i><span>' + fmt(f.contraindicaciones[0]) + '</span></div>' : '') +
      ((f.efectos || [])[0] ? '<div class="fc-fx-r"><i>Efectos</i><span>' + fmt(f.efectos[0]) + '</span></div>' : '') +
      ((f.tiempos || [])[0] ? '<div class="fc-fx-r"><i>Vida media</i><span>' + fmt(f.tiempos[0]) + '</span></div>' : '') +
      '<button type="button" class="fc-fx-b" data-fcd-ir="' + esc(f.id) + '">Ver la ficha completa del fármaco →</button></div>';
  }).join('');
  const farmTxt = (p) => farmacosDe(p).map((f) => '• ' + f.titulo + ' — ' + (f.definicion || '') + (((f.dosis || [])[0] || {}).pasos || []).slice(0, 2).map((x) => '\n   ' + x.etiqueta + ': ' + x.texto).join('')).join('\n');
  // Imágenes de la ficha (esquemas propios o de licencia libre, siempre con crédito)
  const figuras = (p) => (p.imagenes || []).map((im) => '<figure class="fc-img"><a href="' + esc(im.src) + '" target="_blank" rel="noopener" title="Ver en pantalla completa"><img src="' + esc(im.src) + '" alt="' + esc(im.pie) + '"' + (im.ancho ? ' width="' + im.ancho + '" height="' + im.alto + '"' : '') + ' loading="lazy"><span class="fc-img-mas" aria-hidden="true">⛶ Ampliar</span></a><figcaption>' + esc(im.pie) + '<small>' + (im.url ? '<a href="' + esc(im.url) + '" target="_blank" rel="noopener">' + esc(im.credito) + '</a>' : esc(im.credito)) + (im.licencia ? ' · <a href="' + esc(im.licencia_url) + '" target="_blank" rel="noopener license">' + esc(im.licencia) + '</a>' : '') + '</small></figcaption></figure>').join('');
  // Visor a pantalla completa: se abre al tocar cualquier imagen de una ficha. Tocar la imagen alterna entre ajustar y ampliar.
  function verImagen(origen) {
    const img = origen.querySelector('img'); if (!img) return;
    const pie = (origen.parentElement.querySelector('figcaption') || {}).innerHTML || '';
    const antes = document.activeElement, scrollAntes = document.body.style.overflow;
    const ov = document.createElement('div');
    ov.className = 'fc-visor'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', img.alt);
    ov.innerHTML = '<div class="fc-visor-top"><button type="button" data-v="zoom">🔍 Ampliar</button><button type="button" data-v="cerrar">✕ Cerrar</button></div>' +
      '<div class="fc-visor-area"><img src="' + esc(img.getAttribute('src')) + '" alt="' + esc(img.alt) + '"></div><div class="fc-visor-pie">' + pie + '</div>';
    const area = ov.querySelector('.fc-visor-area'), bz = ov.querySelector('[data-v="zoom"]');
    const zoom = (e) => {
      const grande = ov.classList.toggle('zoom'); bz.textContent = grande ? '↙ Ajustar' : '🔍 Ampliar';
      if (grande) { const r = e && e.target.tagName === 'IMG' ? [e.offsetX / e.target.offsetWidth, e.offsetY / e.target.offsetHeight] : [0.5, 0.5];
        ov.classList.add('zoom'); area.scrollLeft = (area.scrollWidth - area.clientWidth) * r[0]; area.scrollTop = (area.scrollHeight - area.clientHeight) * r[1]; }
    };
    const cerrar = () => {
      window.removeEventListener('keydown', tecla, true); ov.remove(); document.body.style.overflow = scrollAntes;
      if (antes && antes.focus) antes.focus({ preventScroll: true });
    };
    // mientras el visor está abierto, las teclas no llegan a la tarjeta de atrás
    const tecla = (e) => { e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); cerrar(); } };
    ov.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('a')) return;
      if (e.target.closest('[data-v="cerrar"]') || e.target === area || e.target === ov) return cerrar();
      if (e.target.closest('[data-v="zoom"]') || e.target.tagName === 'IMG') zoom(e);
    });
    window.addEventListener('keydown', tecla, true);
    (document.fullscreenElement || document.body).appendChild(ov); document.body.style.overflow = 'hidden';
    ov.querySelector('[data-v="cerrar"]').focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('.fc-img > a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation(); verImagen(a);
  }, true);
  // Cuadros de clasificaciones y criterios (como en el libro): data/flashcards_cirugia.json → clasificaciones (tools/flashcards_extra)
  const cuadros = (p) => (p.clasificaciones || []).map((c) => '<div class="fc-cla"><div class="fc-cla-t">' + esc(c.titulo) + '<small>' + esc(c.fuente) + '</small></div><div class="fc-cla-w"><table><thead><tr>' + c.cols.map((h) => '<th scope="col">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + c.filas.map((r) => '<tr>' + r.map((x, i) => (i ? '<td data-col="' + esc(c.cols[i]) + '">' : '<th scope="row">') + esc(x) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</tbody></table></div>' + (c.nota ? '<p class="fc-cla-n">' + esc(c.nota) + '</p>' : '') + '</div>').join('');
  // Láminas del atlas de anatomía quirúrgica que corresponden a la patología (se ven grandes al tocarlas y se pueden practicar con los nombres tapados)
  const anatomia = (p) => (p.anatomia || []).length ? '<div class="fc-ana">' + p.anatomia.map((x) => { const src = 'assets/atlas/laminas/' + encodeURIComponent(x.c) + '.webp'; return '<figure class="fc-img"><a href="' + src + '" target="_blank" rel="noopener" title="Ver en pantalla completa"><img src="' + src + '" alt="' + esc(x.t) + '" loading="lazy"><span class="fc-img-mas" aria-hidden="true">⛶ Ampliar</span></a><figcaption>' + esc(x.t) + '<small>Netter, lámina ' + esc(x.c) + '</small><a class="fc-ana-p" href="atlas_laminas.html?lamina=' + encodeURIComponent(x.c) + (x.s ? '&set=' + x.s : '') + '" target="_blank" rel="noopener">✍️ Practicar con los nombres tapados</a></figcaption></figure>'; }).join('') + '</div>' : '';
  const SECS = [
    { id: 'dx', ico: '🩺', nom: 'Definición y diagnóstico', html: (p) => (p.definicion ? '<p class="fc-def">' + fmt(p.definicion) + '</p>' : '') + lista(p.diagnostico),
      txt: (p) => (p.definicion ? p.definicion + '\n' : '') + (p.diagnostico || []).map((x) => '• ' + x).join('\n'), filas: (p) => (p.definicion ? [{ t: p.definicion }] : []).concat(punt(p.diagnostico)) },
    { id: 'cla', ico: '📊', nom: 'Clasificaciones y criterios', html: (p) => cuadros(p),
      txt: (p) => (p.clasificaciones || []).map((c) => c.titulo + ' (' + c.fuente + ')\n' + c.filas.map((r) => '• ' + r.join(' · ')).join('\n') + (c.nota ? '\n' + c.nota : '')).join('\n\n'),
      filas: (p) => (p.clasificaciones || []).flatMap((c) => [{ h: c.titulo }].concat(c.filas.map((r) => ({ e: r[0], t: r.slice(1).join(' · ') })), c.nota ? [{ t: c.nota }] : [])) },
    { id: 'ana', ico: '🫀', nom: 'Anatomía', html: (p) => anatomia(p), txt: (p) => viñ((p.anatomia || []).map((x) => x.t)), filas: (p) => punt((p.anatomia || []).map((x) => x.t)) },
    { id: 'img', ico: '🖼️', nom: 'Imágenes y esquemas', html: (p) => figuras(p), txt: (p) => viñ((p.imagenes || []).map((x) => x.pie)), filas: (p) => punt((p.imagenes || []).map((x) => x.pie)) },
    { id: 'tnm', ico: '🔢', nom: 'TNM y estadios', html: (p) => bloquesDe(p.tnm), txt: (p) => bloquesTxt(p.tnm), filas: (p) => bloquesFilas(p.tnm) },
    { id: 'fis', ico: '🧬', nom: 'Fisiopatología', html: (p) => lista(p.fisiopatologia), txt: (p) => viñ(p.fisiopatologia), filas: (p) => punt(p.fisiopatologia) },
    { id: 'scr', ico: '🔍', nom: 'Screening y prevención', html: (p) => lista(p.tamizaje), txt: (p) => viñ(p.tamizaje), filas: (p) => punt(p.tamizaje) },
    { id: 'est', ico: '🧪', nom: 'Estudios', html: (p) => lista(p.estudios), txt: (p) => viñ(p.estudios), filas: (p) => punt(p.estudios) },
    { id: 'rojo', ico: '🚩', nom: 'Banderas rojas', html: (p) => lista(p.banderas, 'fc-rojo'), txt: (p) => viñ(p.banderas), filas: (p) => punt(p.banderas) },
    { id: 'alg', ico: '🗺️', nom: 'Algoritmo de manejo', html: (p) => (p.algoritmo && p.algoritmo.nodos && p.algoritmo.nodos.length) ? (p.algoritmo.titulo ? '<div class="fc-sub">' + esc(p.algoritmo.titulo) + '</div>' : '') + '<div class="fa-wrap">' + algNodos(p.algoritmo.nodos) + '</div>' : '',
      txt: (p) => (p.algoritmo && p.algoritmo.nodos) ? (p.algoritmo.titulo ? p.algoritmo.titulo + '\n' : '') + algTxt(p.algoritmo.nodos) : '', filas: (p) => (p.algoritmo && p.algoritmo.nodos) ? algFilas(p.algoritmo.nodos) : [] },
    { id: 'tx', ico: '💊', nom: 'Tratamiento', html: (p) => bloquesDe(p.tratamiento), txt: (p) => bloquesTxt(p.tratamiento), filas: (p) => bloquesFilas(p.tratamiento) },
    { id: 'far', ico: '🧴', nom: 'Fármacos', html: (p) => farmHtml(p), txt: (p) => farmTxt(p), filas: (p) => farmacosDe(p).flatMap((f) => [{ h: f.titulo + ' — ' + (f.definicion || '') }].concat((((f.dosis || [])[0] || {}).pasos || []).slice(0, 2).map((x) => ({ e: x.etiqueta, t: x.texto })))) },
    { id: 'seg', ico: '📈', nom: 'Seguimiento', html: (p) => lista(p.seguimiento), txt: (p) => viñ(p.seguimiento), filas: (p) => punt(p.seguimiento) },
    { id: 'oms25', ico: '🌐', nom: 'Guía OMS 2025 (6.ª edición)', html: (p) => lista(p.oms2025), txt: (p) => viñ(p.oms2025), filas: (p) => punt(p.oms2025) },
    { id: 'con', ico: '⚖️', nom: 'Contraste con consensos', html: (p) => p.contraste ? '<p class="fc-def"><b>' + esc(((D.meta.contraste || {})[p.contraste.estado]) || '') + '</b> · ' + esc(p.contraste.fuente) + '</p>' + lista(p.contraste.puntos) : '',
      txt: (p) => p.contraste ? p.contraste.fuente + '\n' + (p.contraste.puntos || []).map((x) => '• ' + x).join('\n') : '', filas: (p) => p.contraste ? [{ h: p.contraste.fuente }].concat(punt(p.contraste.puntos)) : [] }
  ];
  // Secciones de las fichas de fármacos
  const SECS_FAR = [
    { id: 'ind', ico: '🎯', nom: 'Indicaciones', html: (p) => lista(p.indicaciones), txt: (p) => viñ(p.indicaciones), filas: (p) => punt(p.indicaciones) },
    { id: 'mec', ico: '⚙️', nom: 'Mecanismo de acción', html: (p) => lista(p.mecanismo), txt: (p) => viñ(p.mecanismo), filas: (p) => punt(p.mecanismo) },
    { id: 'dos', ico: '💉', nom: 'Dosis, vías y dosis máxima', html: (p) => bloquesDe(p.dosis), txt: (p) => bloquesTxt(p.dosis), filas: (p) => bloquesFilas(p.dosis) },
    { id: 'con2', ico: '⛔', nom: 'Contraindicaciones', html: (p) => lista(p.contraindicaciones, 'fc-rojo'), txt: (p) => viñ(p.contraindicaciones), filas: (p) => punt(p.contraindicaciones) },
    { id: 'efe', ico: '⚠️', nom: 'Efectos adversos', html: (p) => lista(p.efectos), txt: (p) => viñ(p.efectos), filas: (p) => punt(p.efectos) },
    { id: 'pk', ico: '⏱️', nom: 'Tiempos y vida media', html: (p) => lista(p.tiempos), txt: (p) => viñ(p.tiempos), filas: (p) => punt(p.tiempos) },
    { id: 'pre', ico: '🤰', nom: 'Precauciones, embarazo y lactancia', html: (p) => lista(p.precauciones), txt: (p) => viñ(p.precauciones), filas: (p) => punt(p.precauciones) }
  ];
  const secsDe = (p) => (p.tipo === 'farmaco' ? SECS_FAR : SECS);
  const SECS_TODAS = SECS.concat(SECS_FAR);
  const tieneSec = (p, s) => { const h = s.html(p); return !!h && h.replace(/<[^>]+>/g, '').trim().length > 0; };

  // Fuentes argentinas verificadas (si la ficha las tiene)
  const argentinasHtml = (f) => (f.argentinas && f.argentinas.length)
    ? '<div class="fcd-ar"><b>🇦🇷 Fuentes argentinas</b>' + f.argentinas.map((r) => '<span>' + (r.u ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t) + '</a>' : esc(r.t)) + '<small>' + esc(r.c) + (r.n ? ' · ' + esc(r.n) : '') + '</small></span>').join('') + '</div>' : '';
  // Enlace a la fuente: solo se muestra cuando hay un link confirmado (Drive de la cátedra o página de la guía)
  const enlaceFuente = (f) => f.url ? ' <a class="fc-fuente-link" href="' + esc(f.url) + '" target="_blank" rel="noopener">📖 Abrir la fuente</a>' : '';
  const FUENTE_URL = [
    ['Enfermedades de colon', 'https://drive.google.com/file/d/16sFGdg4xZAeO47UxIyiscHIcVnUHBUNh/view?usp=sharing'],
    ['EnfermedadesColonRectoAno', 'https://drive.google.com/file/d/16sFGdg4xZAeO47UxIyiscHIcVnUHBUNh/view?usp=sharing'],
    ['pancreatitis aguda', 'https://drive.google.com/file/d/1yatJhxdngDGOrEqzNJ_ryuD_hri04ZPe/view?usp=sharing']
  ];
  function urlDeFuente(f) {
    if (f.url) return f.url;
    const a = String(f.archivo || '');
    if (/^https?:/.test(a)) return a;
    const hit = FUENTE_URL.find((x) => a.toLowerCase().includes(x[0].toLowerCase()));
    return hit ? hit[1] : '';
  }
  function sello(p) {
    const f = p.fuente || {};
    if (f.tipo === 'guia') return '<div class="fc-aviso guia">✔ <span>Basada en guía: ' + esc(f.sociedad) + ' · ' + esc(f.anio) + '</span>' + enlaceFuente(f) + '</div>';
    if (f.tipo === 'libro') return '<div class="fc-aviso libro">📘 <span>Fuente validada de la cátedra: ' + esc(f.sociedad) + ' · ' + esc(f.anio) + '</span>' + enlaceFuente(f) + '</div>';
    return '<div class="fc-aviso">⚠️ <span>Verificar veracidad con guías actuales. Fuente: ' + esc(f.sociedad) + '</span></div>';
  }
  // nombre corto del libro de la fuente (para la etiqueta de la tarjeta): "Giménez 2025", "CTO 2019", "Michans 2002", etc.
  const nombreLibro = (f) => {
    const g = String((f && (f.guia || '')) + ' ' + (f && f.sociedad || ''));
    const mapa = [[/Estrés preoperatorio/i, 'Giacomantone y Mejía'], [/Estrés quirúrgico/i, 'Correa Padilla'], [/Desgaste psíquico/i, 'Gatto y Calabrese'], [/Comunicar el diagnóstico/i, 'Lillo y Villavicencio'],
      [/Cirugía en Medicina General/i, 'Rojas y Marinkovic'], [/Enfermedades del colon/i, 'Colon, recto y ano'], [/Suturas/i, 'Manual de suturas'], [/Ley 27/i, 'Ley 27.447'],
      [/Delphi/i, 'Consenso Delphi'], [/Actualización sobre medidas|Guía intersociedades|Consenso|Actualización en el manejo/i, 'Consenso argentino'],
      [/fundamentos para la práctica|Giménez/i, 'Giménez'], [/CTO/, 'CTO'], [/Michans/i, 'Michans'], [/SCHU/, 'Urología SCHU'], [/Orrego/i, 'Orrego y Morán'],
      [/Schwartz/i, 'Schwartz'], [/Smith y Tanagho/i, 'Smith y Tanagho'], [/Enciclopedia de Cirugía Digestiva|Galindo/i, 'Galindo'], [/Goodman/i, 'Goodman & Gilman'],
      [/Williams/i, 'Williams'], [/Schwarcz/i, 'Schwarcz'], [/Gori/, 'Gori'], [/QxMedic/i, 'QxMedic']];
    for (const [rx, n] of mapa) if (rx.test(g)) return n;
    const t = String((f && f.guia) || '').split(/[:,(]/)[0].trim();
    return t ? (t.length > 24 ? t.slice(0, 23).trim() + '…' : t) : 'Manual';
  };
  const etiquetaFuente = (p) => (p.fuente && p.fuente.tipo === 'guia')
    ? '<span class="fc-tag guia">✔ ' + esc((p.fuente.sociedad || '').split('/')[0].trim()) + ' ' + esc(p.fuente.anio || '') + '</span>'
    : (p.fuente && p.fuente.tipo === 'libro')
      ? '<span class="fc-tag lib" title="Fuente validada de la cátedra: ' + esc(p.fuente.guia || '') + '">📘 ' + esc(nombreLibro(p.fuente)) + ' ' + esc(p.fuente.anio || '') + '</span>'
      : '<span class="fc-tag ver" title="Verificar veracidad con guías actuales">⚠️ Verificar con guías</span>';

  // ---------- tarjeta completa (detalle) ----------
  function textoCompartir(p, ids) {
    const f = p.fuente || {};
    const unidades = (p.up || []).map((u) => (D.meta.unidades || {})[u] || u).join(' · ');
    const cuerpo = secsDe(p).filter((s) => ids.includes(s.id) && tieneSec(p, s)).map((s) => s.ico + ' *' + s.nom.toUpperCase() + '*\n' + s.txt(p)).join('\n\n');
    return '🃏 *' + p.titulo + '*\n' + unidades + '\n\n' + cuerpo + '\n\nFuente: ' + (f.sociedad || '') + ' · ' + (f.guia || '') + ' (' + (f.anio || '') + ')' +
      (f.tipo === 'guia' || f.tipo === 'libro' ? '' : '\n⚠️ Verificar veracidad con guías actuales.') + '\n\nNikaMed · Flashcards clínicas — nikamed.com.ar';
  }
  function avisoToast(host, msg) {
    const t = host.querySelector('.fcd-toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
  }
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch (_) {}
    try { const ta = document.createElement('textarea'); ta.value = texto; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (_) { return false; }
  }

  // ---- imagen de la tarjeta (canvas propio) ----
  const COL_SEC = { cla: '#0f766e', ana: '#b91c1c', tnm: '#7c3aed', tx: '#db2777', dx: '#2563eb', est: '#059669', seg: '#d97706', rojo: '#dc2626', con: '#7c3aed', fis: '#9333ea', scr: '#0d9488', alg: '#ea580c', far: '#be185d', ind: '#2563eb', mec: '#9333ea', dos: '#db2777', con2: '#dc2626', efe: '#d97706', pk: '#059669', pre: '#7c3aed' };
  function envolver(ctx, texto, maxW) {
    const out = [];
    String(texto || '').split('\n').forEach((par) => {
      let cur = '';
      par.split(' ').forEach((w) => { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; });
      out.push(cur);
    });
    return out;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  async function generarImagen(p, ids) {
    const W = 1080, PAD = 54, TW = W - PAD * 2 - 40;
    const logo = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = LOGO; });
    const f = p.fuente || {};
    const secs = secsDe(p).filter((s) => ids.includes(s.id) && tieneSec(p, s));
    // Se dibuja en dos pasadas: la primera mide el alto real y la segunda renderiza a la mayor nitidez que permita el navegador.
    const dibujar = (c, Hl) => {
    const papel = colorDe(p);
    c.fillStyle = '#f8fafc'; c.fillRect(0, 0, W, Hl);
    // cabecera NikaMed
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#4338ca');
    c.fillStyle = g; c.fillRect(0, 0, W, 120);
    if (logo) { c.fillStyle = '#fff'; c.beginPath(); c.arc(PAD + 38, 60, 38, 0, 7); c.fill(); c.drawImage(logo, PAD + 12, 34, 52, 52); }
    c.fillStyle = '#fff'; c.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText('NikaMed', PAD + 96, 58);
    c.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif'; c.globalAlpha = .85; c.fillText('Flashcards clínicas · Patologías y tratamiento', PAD + 96, 90); c.globalAlpha = 1;
    // hoja
    let y = 156;
    const hojaTop = y;
    c.font = '700 64px Caveat, "Segoe Script", cursive';
    const tit = envolver(c, p.titulo, TW);
    y += 34;
    const bloques = [];
    const unidades = (p.up || []).map((u) => (D.meta.unidades || {})[u] || u).join('  ·  ');
    // medir y dibujar en dos pasadas: primero el cuerpo en un canvas largo
    let yy = y;
    c.fillStyle = '#1e293b';
    tit.forEach((l) => { yy += 66; });
    yy += 22; yy += 42; // unidades
    // dibujo real
    c.fillStyle = papel; rr(c, PAD - 10, hojaTop, W - (PAD - 10) * 2, Hl - hojaTop - 10, 26); c.fill();
    // pin
    c.fillStyle = '#e11d48'; c.beginPath(); c.arc(W / 2, hojaTop + 4, 12, 0, 7); c.fill();
    let ty = hojaTop + 74;
    c.fillStyle = '#1e293b'; c.font = '700 64px Caveat, "Segoe Script", cursive';
    tit.forEach((l) => { c.fillText(l, PAD + 20, ty); ty += 66; });
    c.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif'; c.globalAlpha = .7; c.fillText(unidades, PAD + 20, ty); c.globalAlpha = 1; ty += 22;
    for (const s of secs) {
      const col = COL_SEC[s.id] || '#4338ca';
      ty += 26;
      rr(c, PAD + 10, ty, W - (PAD + 10) * 2, 52, 14); c.fillStyle = col; c.fill();
      c.fillStyle = '#fff'; c.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText(s.ico + '  ' + s.nom, PAD + 30, ty + 36); ty += 52;
      const filas = s.filas(p);
      for (const r of filas) {
        ty += 14;
        if (r.h) { c.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = '#334155'; envolver(c, r.h, TW).forEach((l) => { ty += 30; c.fillText(l, PAD + 24, ty); }); continue; }
        let x = PAD + 24, w = TW;
        if (r.e) { c.font = '700 34px Caveat, cursive'; c.fillStyle = col; c.fillText(r.e, x, ty + 30); const lw = Math.min(280, Math.max(150, Math.ceil(c.measureText(r.e).width) + 22)); x += lw; w = TW - lw; }
        else if (r.b) { c.fillStyle = col; c.beginPath(); c.arc(x + 6, ty + 14, 5, 0, 7); c.fill(); x += 24; w = TW - 24; }
        c.font = '500 25px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = '#1e293b';
        envolver(c, r.t, w).forEach((l, i) => { ty += i === 0 ? 30 : 33; c.fillText(l, x, ty); });
        ty += 4;
      }
      ty += 6;
    }
    ty += 34;
    c.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = '#334155';
    envolver(c, 'Fuente: ' + (f.guia || '') + ' — ' + (f.sociedad || '') + ' (' + (f.anio || '') + ')', TW).forEach((l) => { ty += 30; c.fillText(l, PAD + 20, ty); });
    if (f.tipo !== 'guia') { ty += 16; rr(c, PAD + 10, ty, W - (PAD + 10) * 2, 52, 14); c.fillStyle = '#fef9c3'; c.fill(); c.fillStyle = '#854d0e'; c.font = '800 23px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText('⚠️  Verificar veracidad con guías actuales', PAD + 30, ty + 34); ty += 52; }
    ty += 26;
    const fin = ty + 40;
    // pie
    c.fillStyle = '#0f172a'; c.fillRect(0, fin, W, 70);
    c.fillStyle = '#fff'; c.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText('NikaMed · Campus Nika — nikamed.com.ar', PAD + 10, fin + 44);
    return fin;
    };
    const medida = document.createElement('canvas'); medida.width = W; medida.height = 16;
    const fin = dibujar(medida.getContext('2d'), 9000);
    const Hf = fin + 70;
    let S = 3; while (S > 1 && W * S * Hf * S > 15.5e6) S -= 0.5;      // iOS limita el lienzo a unos 16 megapíxeles
    const out = document.createElement('canvas'); out.width = Math.round(W * S); out.height = Math.round(Hf * S);
    const o = out.getContext('2d'); o.scale(S, S); o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
    dibujar(o, Hf);
    return out;
  }
  // Texto que acompaña la imagen en WhatsApp: título, área y unidad, una frase de contexto y el link a la ficha pública
  const mensajeCorto = (p) => {
    const area = ({ cirugia: 'Cirugía', criterios: 'Criterios y escalas', farmacos: 'Fármacos', anticoncepcion: 'Métodos anticonceptivos' })[areaDe(p)] || 'Ginecología y Obstetricia';
    const uni = ((D && D.meta && D.meta.unidades) || {})[(p.up || [])[0]] || '';
    let lead = String(p.definicion || '').replace(/\s+/g, ' ').trim();
    const m = lead.match(/^(.+?[.!?])(\s|$)/); if (m && m[1].length > 40) lead = m[1];
    if (lead.length > 190) lead = lead.slice(0, 187).replace(/\s+\S*$/, '') + '…';
    return '🃏 *' + p.titulo + '*\n' + area + (uni ? ' · ' + uni : '') + '\n\n' + (lead ? lead + '\n\n' : '') +
      '📖 Ficha completa, gratis:\nhttps://nikamed.com.ar/temas/' + p.id + '.html\n\n_NikaMed · Campus Nika — flashcards clínicas para estudiantes de Medicina_';
  };
  const nombreImg = (p) => 'NikaMed-' + norm(p.titulo).replace(/\s+/g, '-').slice(0, 40) + '.png';
  // WhatsApp reduce todo a ~1600 px de lado mayor: una tarjeta muy larga se veía diminuta y borrosa.
  // Para compartir se parte en páginas de formato cómodo (cortando en los espacios entre bloques) y cada una conserva el ancho completo.
  function paginar(cv, titulo) {
    const S = cv.width / 1080, W = cv.width, H = cv.height;
    const maxH = Math.round(1560 * S);
    if (H <= maxH * 1.15) return [cv];
    const ctx = cv.getContext('2d');
    const x0 = Math.round(80 * S), ancho = Math.round(920 * S);
    const filaLibre = (y) => {
      const d = ctx.getImageData(x0, y, ancho, 1).data, r = d[0], g = d[1], bl = d[2];
      for (let i = 4; i < d.length; i += 16) { if (Math.abs(d[i] - r) > 6 || Math.abs(d[i + 1] - g) > 6 || Math.abs(d[i + 2] - bl) > 6) return false; }
      return true;
    };
    const cortes = [0]; let y = 0;
    while (H - y > maxH * 1.1) {
      const objetivo = y + maxH; let hallado = 0;
      for (let k = 0; k < Math.round(420 * S); k += 2) { if (filaLibre(objetivo - k)) { hallado = objetivo - k; break; } }
      y = (hallado && hallado > y + maxH * 0.5) ? hallado : objetivo;
      cortes.push(y);
    }
    cortes.push(H);
    const n = cortes.length - 1, cab = Math.round(70 * S);
    const paginas = [];
    for (let i = 0; i < n; i++) {
      const ini = cortes[i], fin = cortes[i + 1];
      const pg = document.createElement('canvas'); pg.width = W; pg.height = (fin - ini) + (i ? cab : 0);
      const g = pg.getContext('2d'); g.fillStyle = '#f8fafc'; g.fillRect(0, 0, W, pg.height);
      let oy = 0;
      if (i) {
        const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#0f172a'); gr.addColorStop(1, '#4338ca');
        g.fillStyle = gr; g.fillRect(0, 0, W, cab); g.fillStyle = '#fff';
        g.font = '800 ' + Math.round(28 * S) + 'px "Plus Jakarta Sans", system-ui, sans-serif';
        g.fillText('NikaMed · ' + titulo + ' · parte ' + (i + 1) + '/' + n, Math.round(54 * S), Math.round(46 * S));
        oy = cab;
      }
      g.drawImage(cv, 0, ini, W, fin - ini, 0, oy, W, fin - ini);
      paginas.push(pg);
    }
    return paginas;
  }
  const descargarBlob = (blob, nombre) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); };
  // ---------- compartir: iconos, selector de contenido y utilidades ----------
  const IC = {
    wa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V6a3 3 0 013-3h9"/></svg>',
    dl: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M4 17v1a3 3 0 003 3h10a3 3 0 003-3v-1"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>'
  };
  const esMovil = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const linkFicha = (p) => 'https://nikamed.com.ar/temas/' + p.id + '.html';
  const LEE = () => { try { return JSON.parse(sessionStorage.getItem('nika_fc_share') || '{}'); } catch (_) { return {}; } };
  const GUARDA = (o) => { try { sessionStorage.setItem('nika_fc_share', JSON.stringify(o)); } catch (_) {} };
  const MODOS = {
    wa: { tit: 'Enviar por WhatsApp', ico: IC.wa, go: 'Abrir WhatsApp', fmt: ['imagen', 'texto', 'enlace'] },
    share: { tit: 'Compartir', ico: IC.share, go: 'Compartir', fmt: ['imagen', 'texto', 'enlace'] },
    img: { tit: 'Descargar', ico: IC.dl, go: 'Descargar', fmt: ['imagen', 'texto'] },
    copiar: { tit: 'Copiar', ico: IC.copy, go: 'Copiar', fmt: ['texto', 'enlace'] }
  };
  const FMT = {
    imagen: { ico: '🖼️', nom: 'Imagen', ayuda: 'Una tarjeta lista para enviar' },
    texto: { ico: '📝', nom: 'Texto', ayuda: 'Se puede editar y pegar donde quieras' },
    enlace: { ico: '🔗', nom: 'Solo el enlace', ayuda: 'Va a la ficha pública con todo el contenido' }
  };
  // Pregunta qué compartir: la ficha completa o algunas secciones, y en qué formato. Devuelve { ids, fmt } o null si se cancela.
  function elegirContenido(modo, p, disp, abiertas) {
    return new Promise((ok) => {
      const m = MODOS[modo], prev = LEE();
      const ids0 = (prev[modo + '_ids'] || null);
      const sel = new Set(ids0 && ids0.every((x) => disp.some((s) => s.id === x)) && ids0.length ? ids0 : (abiertas.size && abiertas.size < disp.length ? Array.from(abiertas) : disp.map((s) => s.id)));
      let fmt = m.fmt.includes(prev[modo + '_fmt']) ? prev[modo + '_fmt'] : m.fmt[0];
      const ov = document.createElement('div'); ov.className = 'fcs-ov fc-root'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', m.tit);
      const pintar = () => {
        const todo = sel.size === disp.length;
        ov.innerHTML = '<div class="fcs"><div class="fcs-h"><span class="fcs-ic ' + modo + '">' + m.ico + '</span><div><b>' + m.tit + '</b><small>' + esc(p.titulo) + '</small></div><button type="button" class="fcs-x" data-a="x" aria-label="Cerrar">✕</button></div>' +
          '<div class="fcs-b">' +
          (fmt === 'enlace' ? '' : '<div class="fcs-t">¿Qué querés incluir?</div><button type="button" class="fcs-all' + (todo ? ' on' : '') + '" data-a="todo"><i>' + (todo ? '✓' : '') + '</i><span><b>Ficha completa</b><small>' + disp.length + ' secciones</small></span></button>' +
            '<div class="fcs-g">' + disp.map((s) => '<button type="button" class="fcs-s' + (sel.has(s.id) ? ' on' : '') + '" data-s="' + s.id + '"><i>' + s.ico + '</i><span>' + esc(s.nom) + '</span><em>' + (sel.has(s.id) ? '✓' : '') + '</em></button>').join('') + '</div>') +
          '<div class="fcs-t">Formato</div><div class="fcs-f">' + m.fmt.map((f) => '<button type="button" class="fcs-fb' + (fmt === f ? ' on' : '') + '" data-f="' + f + '"><i>' + FMT[f].ico + '</i><b>' + FMT[f].nom + '</b><small>' + FMT[f].ayuda + '</small></button>').join('') + '</div></div>' +
          '<div class="fcs-p"><button type="button" class="fcs-no" data-a="x">Cancelar</button><button type="button" class="fcs-go ' + modo + '" data-a="go"' + (fmt !== 'enlace' && !sel.size ? ' disabled' : '') + '>' + m.ico + ' ' + m.go + '</button></div></div>';
      };
      const cerrar = (r) => { document.removeEventListener('keydown', tecla, true); ov.classList.remove('on'); setTimeout(() => ov.remove(), 180); ok(r); };
      const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(null); } };
      ov.addEventListener('click', (e) => {
        if (e.target === ov) return cerrar(null);
        const b = e.target.closest('[data-a],[data-s],[data-f]'); if (!b) return;
        if (b.dataset.s) { if (sel.has(b.dataset.s)) sel.delete(b.dataset.s); else sel.add(b.dataset.s); return pintar(); }
        if (b.dataset.f) { fmt = b.dataset.f; return pintar(); }
        if (b.dataset.a === 'todo') { if (sel.size === disp.length) sel.clear(); else disp.forEach((s) => sel.add(s.id)); return pintar(); }
        if (b.dataset.a === 'x') return cerrar(null);
        if (b.dataset.a === 'go') { if (fmt !== 'enlace' && !sel.size) return; const o = LEE(); o[modo + '_fmt'] = fmt; o[modo + '_ids'] = Array.from(sel); GUARDA(o); cerrar({ ids: disp.map((s) => s.id).filter((x) => sel.has(x)), fmt }); }
      });
      document.addEventListener('keydown', tecla, true);
      pintar(); document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
      const go = ov.querySelector('.fcs-go'); if (go) go.focus();
    });
  }
  const textoPlano = (t) => String(t).replace(/\*/g, '');
  // Ejecuta la acción elegida (modo) con el contenido elegido (sel)
  async function accion(modo, p, sel, host) {
    const { ids, fmt } = sel;
    const texto = () => textoCompartir(p, ids) + '\n\n📖 Ficha completa: ' + linkFicha(p);
    if (fmt === 'enlace') {
      const t = '🃏 ' + p.titulo + ' — ficha clínica gratis en NikaMed:\n' + linkFicha(p);
      if (modo === 'copiar') return copiar(t).then((o) => avisoToast(host, o ? '🔗 Enlace copiado' : 'No se pudo copiar'));
      if (modo === 'wa') { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); return avisoToast(host, '💬 Elegí el chat en WhatsApp'); }
      if (modo === 'share') { if (navigator.share) { try { await navigator.share({ title: p.titulo + ' · NikaMed', text: '🃏 ' + p.titulo, url: linkFicha(p) }); } catch (_) {} return; } return copiar(linkFicha(p)).then(() => avisoToast(host, '🔗 Enlace copiado')); }
      return;
    }
    if (fmt === 'texto') {
      if (modo === 'copiar') return copiar(texto()).then((o) => avisoToast(host, o ? '📋 ¡Copiado!' : 'No se pudo copiar'));
      if (modo === 'img') { descargarBlob(new Blob([textoPlano(texto())], { type: 'text/plain;charset=utf-8' }), nombreImg(p).replace(/\.png$/, '.txt')); return avisoToast(host, '⬇️ Texto descargado'); }
      if (modo === 'wa') { window.open('https://wa.me/?text=' + encodeURIComponent(texto()), '_blank', 'noopener'); return avisoToast(host, '💬 Elegí el chat en WhatsApp'); }
      if (modo === 'share') { if (navigator.share) { try { await navigator.share({ title: p.titulo + ' · NikaMed', text: texto() }); } catch (_) {} return; } return copiar(texto()).then(() => avisoToast(host, '📋 Texto copiado')); }
      return;
    }
    avisoToast(host, '🖼️ Armando la imagen…');
    return compartirImagen(p, ids, modo === 'img' ? 'descargar' : modo, host);
  }

  async function compartirImagen(p, ids, via, host) {
    const cv = await generarImagen(p, ids);
    const aBlob = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
    if (via === 'descargar') {                     // para guardar: la imagen completa, en la mayor calidad
      const full = await aBlob(cv); if (!full) return avisoToast(host, 'No se pudo armar la imagen');
      descargarBlob(full, nombreImg(p)); return avisoToast(host, '⬇️ Imagen descargada');
    }
    const paginas = paginar(cv, p.titulo);
    const blobs = (await Promise.all(paginas.map(aBlob))).filter(Boolean);
    if (!blobs.length) return avisoToast(host, 'No se pudo armar la imagen');
    const base = nombreImg(p).replace(/\.png$/, '');
    const files = blobs.map((b, i) => new File([b], blobs.length > 1 ? base + '-' + (i + 1) + '.png' : base + '.png', { type: 'image/png' }));
    const blob = blobs[0], file = files[0];
    // En el celular el menú del sistema es la única forma de adjuntar la imagen. En PC, «WhatsApp» no usa ese menú (podía abrir el correo): copia la imagen y abre WhatsApp.
    if ((via === 'share' || esMovil()) && navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files, text: mensajeCorto(p), title: p.titulo + ' · NikaMed' }); return avisoToast(host, via === 'wa' ? '📤 Elegí WhatsApp en la lista' : '📤 Compartido'); }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    if (via === 'share') { files.forEach((f, i) => setTimeout(() => descargarBlob(f, f.name), i * 350)); return avisoToast(host, '⬇️ No se pudo abrir el menú de compartir: se descargó la imagen'); }
    let copiada = false;
    if (blobs.length === 1) { try { if (navigator.clipboard && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); copiada = true; } } catch (_) {} }
    if (!copiada) files.forEach((f, i) => setTimeout(() => descargarBlob(f, f.name), i * 350));
    window.open('https://wa.me/?text=' + encodeURIComponent(mensajeCorto(p)), '_blank', 'noopener');
    avisoToast(host, copiada ? '📋 Imagen copiada: pegala con Ctrl + V en el chat' : (blobs.length > 1 ? '⬇️ ' + blobs.length + ' imágenes descargadas: adjuntalas en el chat' : '⬇️ Imagen descargada: adjuntala en el chat'));
  }

  // Dibuja la tarjeta completa dentro de `host`. opts.alVolver: función del botón «Volver».
  function detalle(host, id, opts) {
    opts = opts || {};
    cargar().then((d) => {
      const p = d && d.byId[id]; if (!p) return;
      const disp = secsDe(p).filter((s) => tieneSec(p, s));
      const abiertas = new Set((p.tipo === 'farmaco' ? ['ind', 'dos'] : p.tnm ? ['tnm'] : p.clasificaciones ? ['dx', 'cla'] : p.imagenes ? ['img', 'dx'] : ['tx', 'dx']).filter((x) => disp.some((s) => s.id === x)));
      const papel = colorDe(p);
      const f = p.fuente || {};
      const pintar = () => {
        const ok = leerOk()[p.id];
        const unidades = (p.up || []).map((u) => '<span class="fcd-u">' + esc((d.meta.unidades || {})[u] || u) + '</span>').join('');
        const chips = disp.map((s) => '<button type="button" class="fc-chip' + (abiertas.has(s.id) ? ' on' : '') + '" data-fcd-sec="' + s.id + '">' + s.ico + ' ' + esc(s.nom) + '</button>').join('') +
          '<button type="button" class="fc-chip" data-fcd="todo">' + (abiertas.size === disp.length ? '➖ Contraer todo' : '📖 Expandir todo') + '</button>';
        const secs = disp.map((s) => '<details class="fcd-sec" data-sec="' + s.id + '"' + (abiertas.has(s.id) ? ' open' : '') + '><summary><i>' + s.ico + '</i><b>' + esc(s.nom) + '</b></summary><div class="fcd-in">' + s.html(p) + '</div></details>').join('');
        host.innerHTML = '<article class="fcd" style="--paper:' + papel + '">' +
          '<div class="fcd-cab"><button type="button" class="fcd-btn" data-fcd="volver">← ' + esc(opts.textoVolver || 'Volver') + '</button>' +
          '<span class="fcd-toast"></span></div>' +
          '<div class="fcd-hoja"><span class="pin"></span><span class="fcd-marca" aria-hidden="true"><img src="assets/N%20NIKA.png" alt=""><img class="v" src="assets/TEXTO%20VECTOR%20NIKA.png" alt=""></span><h3>' + esc(p.titulo) + '</h3><div class="fcd-meta">' + unidades + etiquetaFuente(p) + (ok ? '<span class="fc-tag guia">✅ La sabés</span>' : '') + '</div>' +
          '<div class="fc-elegi">Tocá para desplegar o plegar cada parte</div><div class="fc-chips">' + chips + '</div>' +
          '<div class="fcd-secs">' + secs + '</div>' + sello(p) +
          (p.calculadora ? '<a class="fcd-calc" href="calculadoras.html#' + esc(p.calculadora) + '">🧮 Abrir la calculadora de esta escala</a>' : '') +
          '<div class="fcd-fuente"><b>Fuente</b><span>' + esc(f.guia || '') + '</span><small>' + esc(f.sociedad || '') + ' · ' + esc(f.anio || '') + (f.nota ? ' · ' + esc(f.nota) : '') + '</small>' + argentinasHtml(f) + '</div></div>' +
          '<div class="fcd-acc"><button type="button" class="fcd-btn pri" data-fcd="copiar">' + IC.copy + ' Copiar</button><button type="button" class="fcd-btn wa" data-fcd="wa" title="Enviar por WhatsApp">' + IC.wa + ' WhatsApp</button><button type="button" class="fcd-btn" data-fcd="img">' + IC.dl + ' Descargar</button>' +
          '<button type="button" class="fcd-btn" data-fcd="share" title="Compartir con otras aplicaciones">' + IC.share + ' Compartir</button>' +
          '<button type="button" class="fcd-btn ' + (ok ? 'sec' : 'ok') + '" data-fcd="ok">' + (ok ? '↩ Marcar para repasar' : '✅ Me lo sé') + '</button></div>' +
          '<p class="fc-legal">' + esc(descargoDe(d, areaDe(p))) + '</p></article>';
      };
      const ids = () => { const a = Array.from(abiertas); return a.length ? a : disp.map((s) => s.id); };
      pintar();
      host.onclick = (e) => {
        const b = e.target.closest('[data-fcd],[data-fcd-sec],[data-fcd-ir],summary'); if (!b) return;
        if (b.tagName === 'SUMMARY') { setTimeout(() => { const det = b.parentElement; if (det.open) abiertas.add(det.dataset.sec); else abiertas.delete(det.dataset.sec); const c = host.querySelector('[data-fcd="todo"]'); if (c) c.textContent = abiertas.size === disp.length ? '➖ Contraer todo' : '📖 Expandir todo'; host.querySelectorAll('[data-fcd-sec]').forEach((x) => x.classList.toggle('on', abiertas.has(x.dataset.fcdSec))); }, 0); return; }
        if (b.dataset.fcdSec) { const s = b.dataset.fcdSec; if (abiertas.has(s)) abiertas.delete(s); else abiertas.add(s); return pintar(); }
        const a = b.dataset.fcd;
        if (b.dataset.fcdIr) return detalle(host, b.dataset.fcdIr, { textoVolver: p.titulo, alVolver: () => detalle(host, id, opts), alCambiar: opts.alCambiar });
        if (a === 'volver') { if (opts.alVolver) opts.alVolver(); return; }
        if (a === 'todo') { if (abiertas.size === disp.length) abiertas.clear(); else disp.forEach((s) => abiertas.add(s.id)); return pintar(); }
        if (a === 'ok') { marcar(p.id, !leerOk()[p.id]); pintar(); if (opts.alCambiar) opts.alCambiar(); return; }
        if (a === 'copiar' || a === 'wa' || a === 'img' || a === 'share') return elegirContenido(a, p, disp, abiertas).then((r) => { if (r) accion(a, p, r, host); });
      };
    });
  }

  // ---------- modal con la tarjeta completa ----------
  function asegurarModal() {
    if (modal) return modal;
    modal = document.createElement('div'); modal.className = 'fc-modal fc-root'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
    document.body.appendChild(modal);
    return modal;
  }
  function cerrar() { if (modal) modal.classList.remove('on'); }
  function abrir(id, seleccion, alCambiar) {
    const m = asegurarModal();
    m.innerHTML = '<div class="fcd-wrap"></div>';
    m.classList.add('on'); m.scrollTop = 0;
    detalle(m.querySelector('.fcd-wrap'), id, { alVolver: cerrar, textoVolver: 'Cerrar', alCambiar });
  }

  // ---------- mosaico ----------
  function tile(p, i) {
    const ok = leerOk();
    const rot = [-0.9, 0.7, -0.5, 1, -0.7, 0.4][i % 6];   // inclinación suave: con ángulos grandes el texto se ve borroso
    return '<button type="button" class="fc-tile" data-fc-abrir="' + esc(p.id) + '" style="--paper:' + (colorDe(p)) + ';--rot:' + rot + 'deg;--d:' + Math.min(i, 14) * 0.035 + 's">' +
      '<span class="pin"></span>' + (ok[p.id] ? '<span class="ok" title="Ya la sabés">✅</span>' : '') +
      '<h4>' + esc(p.titulo) + '</h4><span class="hint">Tocá para abrir la tarjeta</span>' +
      '<span class="tags">' + etiquetaFuente(p) + '</span><span class="fc-sello" title="NikaMed"></span></button>';
  }

  function fichasDe(ups) {
    const set = ups && ups.length ? new Set(ups) : null;
    return (D.patologias || []).filter((p) => !set || (p.up || []).some((u) => set.has(u)));
  }

  function buscar(lista, q) {
    const n = norm(q); if (!n) return lista;
    const ws = n.split(' ');
    return lista.map((p) => {
      let s = 0;
      if (p._h.indexOf(n) >= 0) s = 100;
      else if (ws.every((w) => p._h.indexOf(w) >= 0)) s = 70;
      else if (ws.every((w) => (p._h + ' ' + p._t).indexOf(w) >= 0)) s = 30;
      return { p, s };
    }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.p);
  }

  const AREAS_MOSAICO = [
    { id: 'ginecologia', nom: 'Ginecología', ico: '🌸', ok: true },
    { id: 'cirugia', nom: 'Cirugía', ico: '🔪', ok: true }, { id: 'criterios', nom: 'Criterios y escalas', ico: '📊', ok: true }, { id: 'farmacos', nom: 'Fármacos', ico: '💊', ok: true }, { id: 'anticoncepcion', nom: 'Métodos anticonceptivos', ico: '🛡️', ok: true }, { id: 'siam', nom: 'S.I.A.M.', ico: '🩺', ok: true },
    { id: 'medicinalegal', nom: 'Medicina Legal', ico: '⚖️' }, { id: 'medicinadeportiva', nom: 'Medicina Deportiva', ico: '🏃' }
  ];

  // host: contenedor; opts: { ups:[...], agrupar:true/false, areas:true, inline:true }
  function montar(host, opts) {
    opts = opts || {};
    host.classList.add('fc-root');
    host.innerHTML = '<p style="opacity:.7">Preparando flashcards…</p>';
    cargar().then((d) => {
      if (!d) { host.innerHTML = '<div class="fc-vacio">No se pudieron cargar las flashcards. Probá de nuevo más tarde.</div>'; return; }
      let q = '', fuente = '', unidad = '';
      let area = (opts.ups && opts.ups[0]) ? areaDeUnidad(opts.ups[0]) : (opts.area || 'ginecologia');
      let base = [], unidadesTodas = [];
      const prepararArea = () => {
        base = fichasDe(opts.ups).filter((p) => opts.ups || areaDe(p) === area);
        unidadesTodas = Object.keys(d.meta.unidades || {}).filter((u) => areaDeUnidad(u) === area);
      };
      prepararArea();
      const cuerpoId = 'fc-cuerpo-' + Math.random().toString(36).slice(2, 7);
      const armar = () => {
        host.innerHTML =
          (opts.areas ? '<div class="fc-areas">' + AREAS_MOSAICO.map((a) => '<button type="button" class="fc-area' + (a.ok && area === a.id ? ' on' : '') + '" ' + (a.ok ? 'data-fc-area="' + a.id + '"' : 'disabled title="Próximamente"') + '>' + a.ico + ' ' + a.nom + (a.ok ? '' : '<em>Próximamente</em>') + '</button>').join('') + '</div>' : '') +
          '<div class="fc-bar"><div class="fc-search"><input type="search" placeholder="Buscar patología, tratamiento o tema…" aria-label="Buscar flashcards" autocomplete="off"></div>' +
          '<select class="fc-sel" aria-label="Tipo de fuente"><option value="">Todas las fuentes</option><option value="guia">Solo guías de sociedad</option><option value="apunte">Solo apuntes (verificar)</option></select>' +
          '<div class="fc-prog"><span class="fc-pt"></span><i><b></b></i></div></div>' +
          (opts.ups ? '' : '<div class="fc-unis"><button type="button" class="fc-uni on" data-fc-uni="">Todas</button>' + unidadesTodas.map((u) => '<button type="button" class="fc-uni" data-fc-uni="' + u + '" style="--c:' + (PAPEL[u] || '#ddd') + '">' + esc(d.meta.unidades[u]) + '</button>').join('') + '</div>') +
          '<div id="' + cuerpoId + '"></div><div class="fc-legal">' + esc(descargoDe(d, area)) + '</div>';
        const inp = host.querySelector('.fc-search input'); inp.value = q;
        inp.addEventListener('input', (e) => { q = e.target.value; pintar(); });
        host.querySelector('.fc-sel').value = fuente;
        host.querySelector('.fc-sel').addEventListener('change', (e) => { fuente = e.target.value; pintar(); });
        host.querySelectorAll('[data-fc-uni]').forEach((b) => b.classList.toggle('on', b.dataset.fcUni === unidad));
        pintar();
      };
      const pintar = () => {
        const cuerpo = host.querySelector('#' + cuerpoId); if (!cuerpo) return;
        let l = buscar(base, q);
        if (unidad) l = l.filter((p) => (p.up || []).includes(unidad));
        if (fuente === 'guia') l = l.filter((p) => p.fuente.tipo === 'guia'); else if (fuente === 'apunte') l = l.filter((p) => p.fuente.tipo !== 'guia');
        const ok = leerOk(); const sabidas = base.filter((p) => ok[p.id]).length;
        host.querySelector('.fc-pt').textContent = sabidas + ' / ' + base.length + ' dominadas';
        host.querySelector('.fc-prog b').style.width = (base.length ? sabidas * 100 / base.length : 0) + '%';
        if (!l.length) { cuerpo.innerHTML = '<div class="fc-vacio">No hay flashcards para esa búsqueda.</div>'; return; }
        const porUnidad = opts.agrupar !== false && !opts.ups && !q && !unidad;
        if (porUnidad) {
          let h = '';
          unidadesTodas.forEach((u) => {
            const g = l.filter((p) => (p.up || [])[0] === u); if (!g.length) return;
            h += '<div class="fc-grupo">' + esc(d.meta.unidades[u]) + ' <small>' + g.length + ' tarjetas</small></div><div class="fc-grid">' + g.map(tile).join('') + '</div>';
          });
          cuerpo.innerHTML = h;
        } else cuerpo.innerHTML = '<div class="fc-grid">' + l.map(tile).join('') + '</div>';
      };
      host.addEventListener('click', (e) => {
        const a = e.target.closest('[data-fc-area]'); if (a) { area = a.dataset.fcArea; unidad = ''; prepararArea(); return armar(); }
        const u = e.target.closest('[data-fc-uni]'); if (u) { unidad = u.dataset.fcUni; host.querySelectorAll('[data-fc-uni]').forEach((b) => b.classList.toggle('on', b === u)); return pintar(); }
        const b = e.target.closest('[data-fc-abrir]'); if (!b) return;
        if (opts.inline) {
          const y = host.scrollTop; const lista = host.innerHTML;
          detalle(host, b.dataset.fcAbrir, { textoVolver: 'Volver a las flashcards', alVolver: () => { armar(); }, alCambiar: null });
          if (host.scrollTo) host.scrollTo(0, 0);
        } else abrir(b.dataset.fcAbrir, null, pintar);
      });
      armar();
    });
  }

  // ---------- panel a pantalla completa (NikaFarma) ----------
  function panel() {
    let ov = document.getElementById('fc-panel');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'fc-panel'; ov.className = 'fc-panel fc-root'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = '<div class="fcpn-top"><button type="button" class="fcd-btn" data-fcpn="cerrar">← Volver a NikaFarma</button>' +
        '<div class="fcd-logo"><img src="' + LOGO + '" alt="NikaMed"><span><b>NikaMed</b><small>Patologías y tratamiento · guías argentinas</small></span></div></div>' +
        '<div class="fcpn-hero"><i>📋</i><div><h2>Patologías y tratamiento</h2><p>Tarjetas con el esquema de tratamiento, diagnóstico y alarmas, según guías argentinas. Buscá, filtrá por área y abrí la tarjeta completa.</p></div></div>' +
        '<div class="fcpn-body" id="fcpn-body"></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click', (e) => { if (e.target.closest('[data-fcpn="cerrar"]')) { ov.classList.remove('on'); document.body.style.overflow = ''; } });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ov.classList.contains('on') && !(modal && modal.classList.contains('on'))) { ov.classList.remove('on'); document.body.style.overflow = ''; } });
      montar(ov.querySelector('#fcpn-body'), { areas: true, inline: false });
    }
    ov.classList.add('on'); document.body.style.overflow = 'hidden'; ov.scrollTop = 0;
  }

  // ---------- Verificación de la respuesta escrita ----------
  // Compara lo que escribió la persona contra los puntos de la ficha por coincidencia de conceptos (fármacos, dosis, términos clave).
  // Es orientativa: no entiende el sentido de la frase, solo si nombró los elementos importantes.
  const STOP = new Set('de la el los las un una unos unas y o u a en con por para del al se su sus que es son o si no lo le les como mas menos entre sobre sin segun hasta desde tras ante cada todo toda todos todas muy ya ser esta este estos estas esa ese eso otro otra otros otras puede pueden debe deben tambien solo solos sola cuando donde luego mientras durante antes despues'.split(' '));
  const sinAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rad = (w) => { w = w.replace(/(mente|aciones|acion|ciones|cion|idades|idad|ados|adas|ado|ada|ando|iendo|ante|es|s)$/, ''); return w.length > 5 ? w.slice(0, 5) : w; };
  const tokens = (t) => sinAcento(t).replace(/[^a-z0-9.,/%\s]/g, ' ').replace(/(\d)[.,](\d)/g, '$1p$2').split(/\s+/).filter((w) => w && !STOP.has(w) && (w.length >= 3 || /\d/.test(w)));
  const puntosDe = (p, c) => {
    const out = [];
    seccionesDe(c).forEach((sec) => {
      if (sec.id === 'tx' || sec.id === 'tnm') ((sec.id === 'tnm' ? p.tnm : p.tratamiento) || []).forEach((b) => (b.pasos || []).forEach((st) => out.push({ rot: st.etiqueta, txt: st.texto, sec: b.titulo })));
      else if (sec.id === 'dx') { if (p.definicion) out.push({ rot: 'Definición', txt: p.definicion, sec: sec.nom }); (p.diagnostico || []).forEach((x) => out.push({ rot: '', txt: x, sec: sec.nom })); }
      // El resto sale de las filas de su propia sección; los títulos sueltos cuentan solo si son el contenido (algoritmo, fármaco)
      else sec.filas(p).forEach((f) => { const txt = f.t || (sec.id === 'alg' || sec.id === 'far' ? f.h : ''); if (txt) out.push({ rot: f.e || '', txt, sec: sec.nom }); });
    });
    return out;
  };
  function verificar(p, c, resp) {
    const rTok = tokens(resp), rSet = new Set(rTok.map(rad)), crudo = sinAcento(resp);
    const tiene = (w) => { const r = rad(w); if (rSet.has(r)) return true; if (/\d/.test(w)) return crudo.indexOf(w.replace(/p/, ',')) >= 0 || crudo.indexOf(w.replace(/p/, '.')) >= 0; return r.length >= 5 && [...rSet].some((x) => x.length >= 5 && x.slice(0, 5) === r.slice(0, 5)); };
    const puntos = puntosDe(p, c).map((pt) => {
      const clave = [...new Set(tokens((pt.rot ? pt.rot + ' ' : '') + pt.txt))].sort((a, b) => (/\d/.test(b) - /\d/.test(a)) || b.length - a.length).slice(0, 7);
      const hit = clave.filter(tiene).length, f = clave.length ? hit / clave.length : 0;
      return Object.assign({}, pt, { f, est: f >= 0.45 ? 'ok' : f >= 0.2 ? 'parcial' : 'falta' });
    });
    const n = puntos.length || 1, nota = puntos.reduce((a, x) => a + (x.est === 'ok' ? 1 : x.est === 'parcial' ? 0.5 : 0), 0) / n;
    return { puntos, nota, vacio: rTok.length === 0 };
  }
  const resultadoHtml = (r, resp) => {
    const pct = Math.round(r.nota * 100), cls = pct >= 70 ? 'ok' : pct >= 40 ? 'med' : 'mal';
    const veredicto = r.vacio ? 'No escribiste nada: igual podés repasar la respuesta.' : pct >= 70 ? '¡Muy bien! Cubriste casi todo.' : pct >= 40 ? 'Vas bien, pero faltaron puntos importantes.' : 'Te faltaron varios puntos: repasá la respuesta de abajo.';
    return '<div class="fcv ' + cls + '"><div class="fcv-cab"><div class="fcv-pct">' + (r.vacio ? '–' : pct + '%') + '</div><div><b>' + veredicto + '</b><small>Cubriste ' + r.puntos.filter((x) => x.est === 'ok').length + ' de ' + r.puntos.length + ' puntos. Verificación automática por conceptos: es orientativa.</small></div></div>' +
      '<div class="fcv-lista">' + r.puntos.map((x) => '<div class="fcv-it ' + x.est + '"><i>' + (x.est === 'ok' ? '✅' : x.est === 'parcial' ? '🟡' : '❌') + '</i><span>' + (x.rot ? '<b>' + esc(x.rot) + '</b> ' : '') + fmt(x.txt) + '</span></div>').join('') + '</div>' +
      (resp ? '<details class="fcv-mia"><summary>Lo que escribiste</summary><p>' + esc(resp).replace(/\n/g, '<br>') + '</p></details>' : '') + '</div>';
  };

  // ---------- Simulador FlashCard y modo Practicar ----------
  const AREAS = [
    { id: 'ginecologia', nom: 'Ginecología y Obstetricia', ico: '🌸', c: '#ec4899', ok: true },
    { id: 'cirugia', nom: 'Cirugía', ico: '🔪', c: '#0ea5e9', ok: true }, { id: 'criterios', nom: 'Criterios y escalas', ico: '📊', c: '#8b5cf6', ok: true }, { id: 'farmacos', nom: 'Fármacos', ico: '💊', c: '#14b8a6', ok: true }, { id: 'anticoncepcion', nom: 'Métodos anticonceptivos', ico: '🛡️', c: '#f43f5e', ok: true }, { id: 'siam', nom: 'S.I.A.M.', ico: '🩺', c: '#10b981', ok: true },
    { id: 'medicinalegal', nom: 'Medicina Legal', ico: '⚖️', c: '#f59e0b' }, { id: 'medicinadeportiva', nom: 'Medicina Deportiva', ico: '🏃', c: '#8b5cf6' }
  ];
  const CONTENIDOS = [
    { id: 'tx', ico: '💊', nom: 'Solo tratamiento', desc: 'Esquemas y conducta terapéutica', secs: ['tx'], q: '¿Cuál es el tratamiento?', c: '#ec4899' },
    { id: 'tnm', solo: 'cirugia', ico: '🔢', nom: 'TNM y estadios', desc: 'Categorías T, N, M y agrupación en estadios', secs: ['tnm'], q: '¿Cómo es el TNM y cómo se agrupan los estadios?', c: '#7c3aed' },
    { id: 'dx', ico: '🩺', nom: 'Diagnóstico y estudios', desc: 'Criterios, definición y estudios', secs: ['dx', 'est'], q: '¿Cómo se diagnostica y qué se pide?', c: '#0ea5e9' },
    { id: 'alarma', ico: '🚩', nom: 'Seguimiento y alarmas', desc: 'Controles y banderas rojas', secs: ['seg', 'rojo'], q: '¿Qué controlar y qué alertas hay?', c: '#ef4444' },
    { id: 'prev', ico: '🔍', nom: 'Screening y fisiopatología', desc: 'Tamizaje, prevención y mecanismos', secs: ['scr', 'fis'], q: '¿Cómo se previene o se tamiza y cuál es la fisiopatología?', c: '#0d9488' },
    { id: 'alg', ico: '🗺️', nom: 'Algoritmo de manejo', desc: 'Pasos y decisiones de la conducta', secs: ['alg'], q: '¿Cuál es el algoritmo de manejo?', c: '#ea580c' },
    { id: 'todo', ico: '📖', nom: 'Tema completo', desc: 'Definición, diagnóstico, tratamiento y más', secs: ['dx', 'tnm', 'fis', 'scr', 'est', 'rojo', 'alg', 'tx', 'far', 'seg'], q: 'Contá el tema completo', c: '#8b5cf6' },
    { id: 'f-ind', area: 'far', ico: '🎯', nom: 'Indicaciones y mecanismo', desc: 'Para qué se usa y cómo actúa', secs: ['ind', 'mec'], q: '¿Para qué se indica y cuál es su mecanismo de acción?', c: '#2563eb' },
    { id: 'f-dos', area: 'far', ico: '💉', nom: 'Dosis y dosis máxima', desc: 'Esquemas, vías y límites', secs: ['dos'], q: '¿Cuál es la dosis, la vía y la dosis máxima?', c: '#db2777' },
    { id: 'f-seg', area: 'far', ico: '⚠️', nom: 'Contraindicaciones y efectos adversos', desc: 'Cuándo no usarlo y qué vigilar', secs: ['con2', 'efe', 'pre'], q: '¿Cuándo está contraindicado y qué efectos adversos tiene?', c: '#dc2626' },
    { id: 'f-pk', area: 'far', ico: '⏱️', nom: 'Tiempos y vida media', desc: 'Inicio, duración y eliminación', secs: ['pk'], q: '¿Cuáles son sus tiempos y su vida media?', c: '#059669' },
    { id: 'f-todo', area: 'far', ico: '📖', nom: 'Fármaco completo', desc: 'Todas las secciones del fármaco', secs: ['ind', 'mec', 'dos', 'con2', 'efe', 'pk', 'pre'], q: 'Contá el fármaco completo', c: '#8b5cf6' }
  ];
  const contenidosDe = (ar) => CONTENIDOS.filter((c) => (c.area === 'far') === (ar === 'farmacos') && (!c.solo || c.solo === ar));
  const ALCANCES = [
    { id: 'unidad', ico: '🎯', nom: 'Una unidad problema', desc: 'UP1, UP2, secciones de UP3 o UP4', c: '#6366f1' },
    { id: 'parcial', ico: '📄', nom: 'Parcial', desc: 'UP1 a UP3, todas las secciones', c: '#0ea5e9' },
    { id: 'final', ico: '🏁', nom: 'Final', desc: 'Todo el temario de la materia', c: '#ec4899' }
  ];
  const ALCANCES_CX = [
    { id: 'unidad', ico: '🎯', nom: 'Una unidad problema', desc: 'UP1 a UP11 de Cirugía', c: '#6366f1' },
    { id: 'parcial', ico: '📄', nom: 'Parcial', desc: 'UP1 a UP6 (primera mitad)', c: '#0ea5e9' },
    { id: 'final', ico: '🏁', nom: 'Final', desc: 'Todo el temario de la materia', c: '#ec4899' }
  ];
  const ALCANCES_SM = [
    { id: 'unidad', ico: '🎯', nom: 'Una unidad problema', desc: 'UP1 a UP9 de S.I.A.M.', c: '#6366f1' },
    { id: 'parcial', ico: '📄', nom: 'Parcial', desc: 'UP1 a UP5 (primer parcial)', c: '#0ea5e9' },
    { id: 'final', ico: '🏁', nom: 'Final', desc: 'Todo el temario de la materia', c: '#ec4899' }
  ];
  // Qué tiene que completar la persona: se arma con las secciones que realmente trae esa ficha
  const guiaDe = (p, c) => {
    const nombres = seccionesDe(c).filter((x) => tieneSec(p, x)).map((x) => x.nom.toLowerCase());
    const lista = nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1] : (nombres[0] || '');
    const pre = c.id === 'todo' ? 'Contá el tema completo: ' : 'Escribí ';
    return '✍️ ' + pre + (c.id === 'todo' ? '' : 'sobre ') + 'qué tenés que completar → <b>' + esc(lista) + '</b>.';
  };
  const PARCIAL_UPS = ['up1', 'up2', 'up3-sec1', 'up3-sec2', 'up3-sec3', 'up3-sec4', 'up3-sec5'];
  const PARCIAL_CX = ['cx1', 'cx2', 'cx3', 'cx4', 'cx5', 'cx6'];
  const seccionesDe = (c) => c.secs.map((s) => SECS_TODAS.find((x) => x.id === s)).filter(Boolean);
  const bloquesHtml = (p, c) => seccionesDe(c).concat(p.imagenes ? [SECS.find((x) => x.id === 'img')] : []).filter((s) => tieneSec(p, s)).map((s) => '<div class="fc-bloque"><h5>' + s.ico + ' ' + esc(s.nom) + '</h5>' + s.html(p) + '</div>').join('');
  const barajar = (a) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const poolDe = (st) => {
    let ups = null;
    const ar = st.area || 'ginecologia';
    if (st.alcance === 'unidad') ups = [st.unidad]; else if (st.alcance === 'parcial') ups = ar === 'cirugia' ? PARCIAL_CX : ar === 'criterios' ? ['cr1', 'cr2', 'cr3', 'cr4', 'cr5', 'cr6'] : ar === 'farmacos' ? ['fx1', 'fx2', 'fx3', 'fx4', 'fx5'] : ar === 'anticoncepcion' ? Object.keys(MC_UNIDADES) : ar === 'siam' ? ['sm1', 'sm2', 'sm3', 'sm4', 'sm5'] : PARCIAL_UPS;
    const c = CONTENIDOS.find((x) => x.id === st.cont);
    let l = fichasDe(ups).filter((p) => (areaDe(p) === ar || (ar === 'ginecologia' && st.alcance !== 'unidad' && areaDe(p) === 'anticoncepcion')) && seccionesDe(c).some((s) => tieneSec(p, s)));
    if (st.soloPend) { const ok = leerOk(); l = l.filter((p) => !ok[p.id]); }
    return l;
  };
  const selUnidad = (d, st) => '<div class="fcs-uni">' + Object.keys(d.meta.unidades).filter((u) => areaDeUnidad(u) === (st.area || 'ginecologia')).map((u) => '<button type="button" class="fcs-pill' + (st.unidad === u ? ' on' : '') + '" data-unidad="' + u + '" style="--c:' + (PAPEL[u] || '#ddd') + '">' + esc(d.meta.unidades[u]) + '</button>').join('') + '</div>';
  const tiles = (id, arr, st) => '<div class="fcs-tiles">' + arr.map((o) => '<button type="button" class="fcs-tile' + (st[id] === o.id ? ' on' : '') + '" data-set="' + id + '" data-v="' + o.id + '" style="--c:' + o.c + '"><i>' + o.ico + '</i><span><b>' + o.nom + '</b><small>' + o.desc + '</small></span></button>').join('') + '</div>';

  function simulador(host, opts) {
    host.classList.add('fc-root');
    cargar().then((d) => {
      if (!d) { host.innerHTML = '<div class="fc-vacio">No se pudieron cargar las flashcards.</div>'; return; }
      const st = Object.assign({ area: 'ginecologia', alcance: 'final', unidad: 'up3-sec4', cont: 'tx', n: 10, soloPend: false }, (opts && opts.estado) || {});
      if (areaDeUnidad(st.unidad) !== st.area) st.unidad = unidadInicial(st.area);
      let mazo = [], i = 0, vista = false, repasar = [], sabidas = 0, miResp = '', res = null;
      const setup = () => {
        const total = poolDe(st).length;
        host.innerHTML = '<div class="fcs-setup">' +
          '<section class="fcs-sec"><h3><span>1</span> Área</h3><div class="fcs-areas">' + AREAS.map((a) => '<button type="button" class="fcs-area' + (a.ok && st.area === a.id ? ' on' : '') + '" style="--c:' + a.c + '" ' + (a.ok ? 'data-area="' + a.id + '"' : 'disabled') + '><i>' + a.ico + '</i><b>' + a.nom + '</b>' + (a.ok ? '<small>' + d.patologias.filter((x) => areaDe(x) === a.id).length + ' flashcards</small>' : '<small>Muy pronto</small><em class="fcs-soon">Próximamente</em>') + '</button>').join('') + '</div></section>' +
          '<section class="fcs-sec"><h3><span>2</span> Qué rendir</h3>' + tiles('alcance', st.area === 'cirugia' ? ALCANCES_CX : st.area === 'siam' ? ALCANCES_SM : ALCANCES, st) + (st.alcance === 'unidad' ? selUnidad(d, st) : '') + '</section>' +
          '<section class="fcs-sec"><h3><span>3</span> Qué repasar de cada tarjeta</h3>' + tiles('cont', contenidosDe(st.area), st) + '</section>' +
          '<section class="fcs-sec"><h3><span>4</span> Cantidad</h3><div class="fcs-cant">' + [5, 10, 20, 0].map((n) => '<button type="button" class="fcs-pill' + (st.n === n ? ' on' : '') + '" data-n="' + n + '">' + (n ? n + ' tarjetas' : 'Todas (' + total + ')') + '</button>').join('') +
          '<label class="fcs-chk"><input type="checkbox" data-chk="pend"' + (st.soloPend ? ' checked' : '') + '><span>Solo las que todavía no domino</span></label></div></section>' +
          '<div class="fcs-go"><button type="button" class="fcs-start" data-go="1"' + (total ? '' : ' disabled') + '><span>▶ Empezar</span><small>' + total + ' tarjetas disponibles</small></button>' +
          '<p>Las tarjetas basadas en apuntes llevan el aviso «verificar con guías actuales».</p></div></div>';
      };
      const empezar = () => { mazo = barajar(poolDe(st)); if (st.n) mazo = mazo.slice(0, st.n); i = 0; vista = false; repasar = []; sabidas = 0; miResp = ''; res = null; carta(); };
      const carta = () => {
        if (i >= mazo.length) return fin();
        const p = mazo[i], c = CONTENIDOS.find((x) => x.id === st.cont), pct = Math.round(i * 100 / mazo.length);
        host.innerHTML = '<div class="fcs-run"><div class="fcs-top"><button type="button" class="fcs-salir" data-salir="1">✕ Salir</button><div class="fcs-barra"><b style="width:' + pct + '%"></b></div><span class="fcs-cont">' + (i + 1) + ' / ' + mazo.length + '</span></div>' +
          '<div class="fcs-escena"><div class="fcs-in' + (vista ? ' vuelta' : '') + '" style="--paper:' + (colorDe(p)) + '"><span class="pin"></span><span class="fc-sello-g fcs-sg"></span>' +
          '<div class="fcs-uni-t">' + esc(d.meta.unidades[(p.up || [])[0]] || '') + '</div><div class="fcs-q">' + esc(p.titulo) + '</div><div class="fcs-pq">' + c.ico + ' ' + esc(c.q) + '</div>' + (vista ? '' : '<div class="fcs-guia">' + guiaDe(p, c) + '</div>') +
          (vista ? (res ? resultadoHtml(res, miResp) : '') + '<div class="fcs-resp fc-papel">' + bloquesHtml(p, c) + '</div>' + sello(p)
            : '<textarea class="fcs-input" id="fcs-input" rows="5" maxlength="1500" placeholder="Escribí tu respuesta como la dirías en el examen…" aria-label="Tu respuesta">' + esc(miResp) + '</textarea>') + '</div></div>' +
          '<div class="fcs-acc">' + (vista ? '<button type="button" class="fcs-b no' + (res && res.nota < 0.7 ? ' sug' : '') + '" data-r="no">😅 A repasar</button><button type="button" class="fcs-b si' + (res && res.nota >= 0.7 ? ' sug' : '') + '" data-r="si">✅ Lo sabía</button>'
            : '<button type="button" class="fcs-b mostrar" data-verificar="1">✅ Verificar mi respuesta</button><button type="button" class="fcs-b no" data-mostrar="1">👀 Solo mostrar</button>') + '</div></div>';
      };
      const fin = () => {
        const pct = mazo.length ? Math.round(sabidas * 100 / mazo.length) : 0;
        host.innerHTML = '<div class="fcs-fin"><div class="fcs-anillo" style="--p:' + pct + '"><b>' + pct + '%</b></div><h3>' + (pct >= 80 ? '¡Excelente repaso!' : pct >= 50 ? '¡Vas muy bien!' : 'Seguí practicando, ya casi') + '</h3><p>Sabías <b>' + sabidas + '</b> de <b>' + mazo.length + '</b> tarjetas.</p>' +
          (repasar.length ? '<div class="fcs-rev">' + repasar.map((p) => '<button type="button" data-ver="' + esc(p.id) + '">📌 ' + esc(p.titulo) + '</button>').join('') + '</div>' : '') +
          '<div class="fcs-acc">' + (repasar.length ? '<button type="button" class="fcs-b mostrar" data-again="1">🔁 Repetir las que fallé</button>' : '') + '<button type="button" class="fcs-b no" data-setup="1">⚙️ Nueva configuración</button></div></div>';
      };
      host.onclick = (e) => {
        const t = e.target;
        const a = t.closest('[data-area]'); if (a) { st.area = a.dataset.area; st.unidad = unidadInicial(st.area); if (!contenidosDe(st.area).some((c) => c.id === st.cont)) st.cont = st.area === 'farmacos' ? 'f-todo' : 'tx'; return setup(); }
        const s = t.closest('[data-set]'); if (s) { st[s.dataset.set] = s.dataset.v; return setup(); }
        const u = t.closest('[data-unidad]'); if (u) { st.unidad = u.dataset.unidad; return setup(); }
        const n = t.closest('[data-n]'); if (n) { st.n = parseInt(n.dataset.n, 10); return setup(); }
        const ck = t.closest('[data-chk]'); if (ck) { st.soloPend = ck.checked; return setup(); }
        if (t.closest('[data-go]')) return empezar();
        if (t.closest('[data-verificar]')) { const ta = host.querySelector('#fcs-input'); miResp = ta ? ta.value : ''; res = verificar(mazo[i], CONTENIDOS.find((x) => x.id === st.cont), miResp); vista = true; return carta(); }
        if (t.closest('[data-mostrar]')) { const ta = host.querySelector('#fcs-input'); miResp = ta ? ta.value : ''; res = null; vista = true; return carta(); }
        const r = t.closest('[data-r]');
        if (r) { const p = mazo[i]; if (r.dataset.r === 'si') { sabidas++; marcar(p.id, true); } else repasar.push(p); i++; vista = false; miResp = ''; res = null; return carta(); }
        if (t.closest('[data-salir]') || t.closest('[data-setup]')) return setup();
        if (t.closest('[data-again]')) { mazo = barajar(repasar.slice()); i = 0; vista = false; repasar = []; sabidas = 0; miResp = ''; res = null; return carta(); }
        const v = t.closest('[data-ver]'); if (v) return abrir(v.dataset.ver, ['tx', 'dx']);
      };
      host.onchange = null;
      setup();
    });
  }

  // Practicar: repaso rápido sin evaluación, para recorrer el mazo con flechas o deslizando
  function practicar(host, opts) {
    host.classList.add('fc-root');
    cargar().then((d) => {
      if (!d) { host.innerHTML = '<div class="fc-vacio">No se pudieron cargar las flashcards.</div>'; return; }
      const st = Object.assign({ alcance: 'unidad', unidad: 'up3-sec4', cont: 'tx', soloPend: false }, (opts && opts.estado) || {});
      if (!st.area) st.area = areaDeUnidad(st.unidad);
      let mazo = [], i = 0, vista = false, enMazo = false, miResp = '', res = null;
      const setup = () => {
        const total = poolDe(st).length;
        host.innerHTML = '<div class="fcs-setup"><section class="fcs-sec"><h3><span>1</span> ¿Qué unidad querés practicar?</h3>' +
          '<div class="fcs-uni"><button type="button" class="fcs-pill' + (st.alcance === 'final' ? ' on' : '') + '" data-alc="final">Toda la materia</button><button type="button" class="fcs-pill' + (st.alcance === 'parcial' ? ' on' : '') + '" data-alc="parcial">' + (st.area === 'cirugia' ? 'Parcial (UP1–UP6)' : st.area === 'siam' ? 'Parcial (UP1–UP5)' : 'Parcial (UP1–UP3)') + '</button></div>' +
          '<div class="fcs-uni"><button type="button" class="fcs-pill' + (st.area === 'ginecologia' ? ' on' : '') + '" data-parea="ginecologia">🌸 Ginecología y Obstetricia</button><button type="button" class="fcs-pill' + (st.area === 'cirugia' ? ' on' : '') + '" data-parea="cirugia">🔪 Cirugía</button><button type="button" class="fcs-pill' + (st.area === 'siam' ? ' on' : '') + '" data-parea="siam">🩺 S.I.A.M.</button><button type="button" class="fcs-pill' + (st.area === 'criterios' ? ' on' : '') + '" data-parea="criterios">📊 Criterios y escalas</button><button type="button" class="fcs-pill' + (st.area === 'anticoncepcion' ? ' on' : '') + '" data-parea="anticoncepcion">🛡️ Métodos anticonceptivos</button></div>' +
          selUnidad(d, st.alcance === 'unidad' ? st : Object.assign({}, st, { unidad: '' })) + '</section>' +
          '<section class="fcs-sec"><h3><span>2</span> ¿Qué querés ver al dar vuelta la tarjeta?</h3>' + tiles('cont', CONTENIDOS.filter((c) => !c.solo || c.solo === st.area), st) + '</section>' +
          '<div class="fcs-go"><label class="fcs-chk"><input type="checkbox" data-chk="pend"' + (st.soloPend ? ' checked' : '') + '><span>Solo las que todavía no domino</span></label>' +
          '<button type="button" class="fcs-start" data-go="1"' + (total ? '' : ' disabled') + '><span>🏃 Practicar</span><small>' + total + ' tarjetas</small></button></div></div>';
      };
      const mostrar = () => {
        const p = mazo[i], c = CONTENIDOS.find((x) => x.id === st.cont), ok = leerOk()[p.id];
        host.innerHTML = '<div class="fcs-run"><div class="fcs-top"><button type="button" class="fcs-salir" data-salir="1">✕ Salir</button><div class="fcs-barra"><b style="width:' + ((i + 1) * 100 / mazo.length) + '%"></b></div><span class="fcs-cont">' + (i + 1) + ' / ' + mazo.length + '</span></div>' +
          '<div class="fcs-escena" data-voltear="1"><div class="fcs-in fcs-pr' + (vista ? ' vuelta' : '') + '" style="--paper:' + (colorDe(p)) + '"><span class="pin"></span><span class="fc-sello-g fcs-sg"></span>' +
          '<div class="fcs-uni-t">' + esc(d.meta.unidades[(p.up || [])[0]] || '') + (ok ? ' · ✅ ya la sabés' : '') + '</div><div class="fcs-q">' + esc(p.titulo) + '</div><div class="fcs-pq">' + c.ico + ' ' + esc(c.q) + '</div>' + (vista ? '' : '<div class="fcs-guia">' + guiaDe(p, c) + '</div>') +
          (vista ? '<div class="fcs-resp fc-papel">' + bloquesHtml(p, c) + '</div>' + sello(p)
            : '<div class="fcs-escribe fcs-dentro"><textarea class="fcs-input" id="fcs-input" rows="5" maxlength="1500" placeholder="Escribí tu respuesta acá…" aria-label="Tu respuesta">' + esc(miResp) + '</textarea>' +
              '<button type="button" class="fcs-b si" data-verificar="1">✅ Verificar mi respuesta</button><small>También podés darla vuelta para ver la respuesta sin escribir.</small></div>') + '</div></div>' +
          '<div class="fcs-acc"><button type="button" class="fcs-b no" data-prev="1"' + (i ? '' : ' disabled') + '>← Anterior</button><button type="button" class="fcs-b mostrar" data-voltear="1">' + (vista ? '↺ Ver el frente' : '👀 Dar vuelta') + '</button>' +
          '<button type="button" class="fcs-b si" data-saber="1">' + (ok ? '↩ Repasar' : '✅ La sé') + '</button><button type="button" class="fcs-b no" data-next="1"' + (i < mazo.length - 1 ? '' : ' disabled') + '>Siguiente →</button></div>' +
          (res ? resultadoHtml(res, miResp) : '') +
          '<p class="fcs-ayuda">Atajos: ← → para moverte · espacio para dar vuelta · S para marcar «La sé»</p></div>';
      };
      const ir = (k) => { i = Math.max(0, Math.min(mazo.length - 1, i + k)); vista = false; miResp = ''; res = null; mostrar(); };
      host.onclick = (e) => {
        const t = e.target;
        const pa = t.closest('[data-parea]'); if (pa) { st.area = pa.dataset.parea; if (st.cont === 'tnm' && st.area !== 'cirugia') st.cont = 'tx'; st.unidad = unidadInicial(st.area); st.alcance = 'unidad'; return setup(); }
        const al = t.closest('[data-alc]'); if (al) { st.alcance = al.dataset.alc; return setup(); }
        const u = t.closest('[data-unidad]'); if (u) { st.alcance = 'unidad'; st.unidad = u.dataset.unidad; return setup(); }
        const s = t.closest('[data-set]'); if (s) { st[s.dataset.set] = s.dataset.v; return setup(); }
        const ck = t.closest('[data-chk]'); if (ck) { st.soloPend = ck.checked; return setup(); }
        if (t.closest('[data-go]')) { mazo = poolDe(st); if (!mazo.length) return; i = 0; vista = false; enMazo = true; miResp = ''; res = null; return mostrar(); }
        if (t.closest('[data-verificar]')) { const ta = host.querySelector('#fcs-input'); miResp = ta ? ta.value : ''; res = verificar(mazo[i], CONTENIDOS.find((x) => x.id === st.cont), miResp); vista = true; return mostrar(); }
        if (t.closest('textarea, .fcs-escribe, a')) return;       // escribir dentro de la tarjeta no la da vuelta
        if (t.closest('[data-voltear]')) { const ta = host.querySelector('#fcs-input'); if (ta) miResp = ta.value; vista = !vista; return mostrar(); }
        if (t.closest('[data-next]')) return ir(1);
        if (t.closest('[data-prev]')) return ir(-1);
        if (t.closest('[data-saber]')) { const p = mazo[i]; marcar(p.id, !leerOk()[p.id]); return mostrar(); }
        if (t.closest('[data-salir]')) { enMazo = false; return setup(); }
      };
      if (!host._fcKeys) {
        host._fcKeys = true;
        document.addEventListener('keydown', (e) => {
          if (!enMazo || !document.body.contains(host) || /input|select|textarea/i.test((e.target.tagName || ''))) return;
          if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
          else if (e.key === ' ') { e.preventDefault(); vista = !vista; mostrar(); } else if (e.key.toLowerCase() === 's') { marcar(mazo[i].id, !leerOk()[mazo[i].id]); mostrar(); }
        });
        let x0 = null;
        host.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
        host.addEventListener('touchend', (e) => { if (x0 == null || !enMazo) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) ir(dx < 0 ? 1 : -1); });
      }
      setup();
    });
  }

  window.NikaFlashcards = { cargar, montar, abrir, detalle, panel, simulador, practicar, generarImagen, paginar, datos: () => D };
})();
