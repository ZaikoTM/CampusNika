/* NikaPaginas — registro de QUÉ páginas se leyeron CADA DÍA (para filtrar en Estadísticas: hoy, semana, mes…).
   Se guarda en el dispositivo (nika_pag_dia) y, si existe la tabla pdf_paginas_dia (sql/pdf_paginas_dia.sql), se sincroniza con la cuenta.
   API: NikaPaginas.registrar(fileId, titulo, nuevas, quitadas) · leer(desdeISO, hastaISO) -> [{dia, file_id, titulo, paginas:[…]}] · desde() */
(function () {
  'use strict';
  if (window.NikaPaginas) return;
  const LS = 'nika_pag_dia', LS_PEND = 'nika_pag_dia_pend';
  const cli = () => (window.NikaSupabase && window.NikaSupabase.client) || window.supabaseClient || null;
  const leerLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  async function uid() { try { const { data } = await cli().auth.getSession(); return (data && data.session && data.session.user.id) || null; } catch (_) { return null; } }
  async function usuario() { return (await uid()) || 'local'; }

  function registrar(fileId, titulo, nuevas, quitadas) {
    nuevas = (nuevas || []).filter((n) => n > 0); quitadas = quitadas || [];
    if (!fileId || (!nuevas.length && !quitadas.length)) return;
    const todo = leerLS(LS, {}), dia = iso(new Date()), k = dia + '|' + fileId;
    const f = todo[k] || { dia, file_id: fileId, titulo, paginas: [] };
    const s = new Set(f.paginas); nuevas.forEach((n) => s.add(n)); quitadas.forEach((n) => s.delete(n));
    f.paginas = Array.from(s).sort((a, b) => a - b); f.titulo = titulo || f.titulo; todo[k] = f;
    const claves = Object.keys(todo).sort(); if (claves.length > 1500) claves.slice(0, claves.length - 1500).forEach((x) => delete todo[x]);
    poner(LS, todo);
    const pend = new Set(leerLS(LS_PEND, [])); pend.add(k); poner(LS_PEND, Array.from(pend));
    programar();
  }
  let _t = null;
  const programar = () => { clearTimeout(_t); _t = setTimeout(sincronizar, 4000); };
  async function sincronizar() {
    const c = cli(); if (!c || !navigator.onLine || !(await uid())) return;
    const todo = leerLS(LS, {}), pend = leerLS(LS_PEND, []); if (!pend.length) return;
    const filas = pend.map((k) => todo[k]).filter(Boolean);
    try {
      const r = await c.from('pdf_paginas_dia').upsert(filas.map((f) => ({ dia: f.dia, file_id: f.file_id, titulo: f.titulo || null, paginas: f.paginas })), { onConflict: 'user_id,dia,file_id' });
      if (!r.error) poner(LS_PEND, leerLS(LS_PEND, []).filter((k) => !pend.includes(k)));
    } catch (_) {}
  }
  async function leer(desde, hasta) {
    const mapa = {};
    Object.values(leerLS(LS, {})).forEach((f) => { if (f.dia >= desde && f.dia <= hasta) mapa[f.dia + '|' + f.file_id] = Object.assign({}, f); });
    const c = cli();
    if (c && await uid()) {
      try {
        for (let i = 0; i < 10; i++) {
          const r = await c.from('pdf_paginas_dia').select('dia,file_id,titulo,paginas').gte('dia', desde).lte('dia', hasta).order('dia').range(i * 1000, i * 1000 + 999);
          if (r.error || !r.data) break;
          r.data.forEach((f) => { const k = f.dia + '|' + f.file_id, y = mapa[k]; mapa[k] = y ? Object.assign(y, { paginas: Array.from(new Set([].concat(y.paginas, f.paginas || []))), titulo: y.titulo || f.titulo }) : f; });
          if (r.data.length < 1000) break;
        }
      } catch (_) {}
    }
    return Object.values(mapa).filter((f) => (f.paginas || []).length);
  }
  window.addEventListener('online', programar);
  setTimeout(sincronizar, 5000);
  window.NikaPaginas = { registrar, leer, sincronizar, iso };
})();
