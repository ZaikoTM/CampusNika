/* CAMPUS NIKA · Anotaciones sobre el PDF del Lector NikaMed (js/estudio/pdfLector.js)
   · 📝 Texto: tocá en cualquier lugar de la página y escribí (mover, agrandar/achicar la letra, cambiar el color, etiquetas).
   · 📌 Marcador: un pin animado; al tocarlo se abre la nota en «Notas de lectura» para leerla o editarla.
   · Todo se guarda como una nota más en notas_estudio (columnas anotacion, pos_x, pos_y, ancho, tam, etiquetas): se sincroniza
     con las Notas de lectura y con «Mis notas», y funciona igual en todos los módulos (la clave es el archivo del PDF).
   · 📤 Compartir: se le manda a un amigo (le llega una notificación y puede guardar una copia propia). Las anotaciones son solo tuyas.
   · ✍️ Lápiz/dedo en tablet: lo maneja el lector con los eventos de puntero (ver «Solo lápiz»). */
(function () {
  'use strict';
  if (window.NikaPdfAnot) return;
  const NCOL = { amarillo: '#fde68a', rosa: '#fbcfe8', celeste: '#bae6fd', verde: '#bbf7d0', naranja: '#fed7aa', lila: '#ddd6fe' };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = () => window.NikaPdfNotas;
  const aColorNota = (c) => (NCOL[c] ? c : (c === 'azul' ? 'celeste' : 'amarillo'));
  let seleccionada = null;

  function css() {
    if (document.getElementById('nkan-css')) return;
    const st = document.createElement('style'); st.id = 'nkan-css';
    st.textContent = `
.nk-an{position:absolute;inset:0;z-index:4;pointer-events:none}
.nk-at{--c:#fde68a;position:absolute;min-width:34px;pointer-events:auto;border-radius:8px;background:color-mix(in srgb,var(--c) 92%,#fff);color:#1e293b;box-shadow:0 6px 16px -6px rgba(15,23,42,.55),0 0 0 1px rgba(15,23,42,.12);font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-weight:500;line-height:1.3;animation:nkanEntra .35s cubic-bezier(.2,.9,.3,1.3) both;touch-action:none}
.nk-at.sel{box-shadow:0 0 0 2px #7c3aed,0 10px 22px -8px rgba(15,23,42,.6)}
.nk-at.flash{animation:nkanFlash 1.4s ease}
.nk-at.fijo{display:flex;flex-direction:column}.nk-at.fijo .nk-at-txt{flex:1;min-height:0;overflow:auto}
.nk-at-txt{padding:.3em .55em .35em 1.2em;min-height:1.3em;outline:0;white-space:pre-wrap;word-break:break-word;cursor:text;touch-action:auto}
.nk-at-txt img{max-width:100%;height:auto;display:block;border-radius:4px}.nk-at-txt ul,.nk-at-txt ol{margin:0;padding-left:1.3em}.nk-at-txt h1,.nk-at-txt h2,.nk-at-txt h3{margin:0;font-size:1.15em}
.nk-at-asat{position:absolute;left:17px;right:0;top:0;height:7px;cursor:grab;touch-action:none;border-radius:8px 8px 0 0}
.nk-at:hover .nk-at-asat,.nk-at.sel .nk-at-asat{background:rgba(15,23,42,.1)}.nk-at-asat:active{cursor:grabbing}
.nk-at-rd{position:absolute;right:-4px;top:12px;bottom:12px;width:9px;cursor:ew-resize;touch-action:none}
.nk-at-rb{position:absolute;left:20px;right:12px;bottom:-4px;height:9px;cursor:ns-resize;touch-action:none}
.nk-at-txt:empty::before{content:attr(data-ph);color:rgba(15,23,42,.45)}
.nk-at-asa{position:absolute;left:0;top:0;bottom:0;width:17px;display:flex;align-items:center;justify-content:center;font-size:.8em;color:rgba(15,23,42,.45);cursor:grab;border-radius:8px 0 0 8px;touch-action:none;user-select:none;-webkit-user-select:none}
.nk-at-asa:hover{background:rgba(15,23,42,.08);color:#0f172a}.nk-at-asa:active{cursor:grabbing}
.nk-at-res{position:absolute;right:-6px;bottom:-6px;width:16px;height:16px;border-radius:50%;background:#7c3aed;border:2px solid #fff;cursor:nwse-resize;opacity:0;transition:opacity .15s;touch-action:none}
.nk-at:hover .nk-at-res,.nk-at.sel .nk-at-res{opacity:1}
.nk-at-etq{display:flex;flex-wrap:wrap;gap:3px;padding:0 8px 5px 20px}.nk-at-etq i{font-style:normal;font-weight:800;font-size:.6em;font-family:inherit;background:rgba(15,23,42,.12);border-radius:999px;padding:0 7px;color:#334155}
.nk-at-bar{position:absolute;left:0;bottom:calc(100% + 8px);display:flex;flex-direction:column;gap:4px;align-items:flex-start;width:max-content;max-width:min(440px,86vw);cursor:default;font-weight:600;line-height:1.2;text-align:left;color:#e2e8f0;padding:5px;border-radius:12px;background:#0f172a;box-shadow:0 12px 26px rgba(0,0,0,.45);white-space:nowrap;font-size:14px;animation:nkanEntra .2s ease both;z-index:2}
.nk-at-bar.abajo{bottom:auto;top:calc(100% + 8px)}.nk-at-bar.der{left:auto;right:0}
.nk-at-bar .r1{display:flex;gap:3px;align-items:center;flex-wrap:wrap}
.nk-at-bar .nkr-bar button{background:transparent;color:#e2e8f0}
.nk-at-bar .nkr-bar button:hover{background:#1e293b}.nk-at-bar .nkr-bar button.on{background:#7c3aed;color:#fff}.nk-at-bar .nkr-sep{background:#475569}
.nk-at-bar button{border:0;background:transparent;color:#e2e8f0;border-radius:8px;min-width:30px;height:30px;padding:0 6px;cursor:pointer;font-weight:800;font-size:13px;font-family:inherit;transition:background .15s,transform .15s}
.nk-at-bar button:hover{background:#1e293b;transform:translateY(-1px)}.nk-at-bar button:active{transform:scale(.92)}
.nk-at-bar .c{width:18px;height:18px;min-width:18px;border-radius:50%;border:2px solid rgba(255,255,255,.35);padding:0}.nk-at-bar .c.on{border-color:#fff}
.nk-at-bar .sep{width:1px;height:18px;background:#334155;margin:0 2px}
.nk-at-etqpop{position:absolute;left:0;bottom:calc(100% + 54px);width:230px;padding:10px;border-radius:12px;background:#0f172a;color:#e2e8f0;box-shadow:0 12px 26px rgba(0,0,0,.45);font-size:12px;z-index:3}
.nk-at-etqpop.abajo{bottom:auto;top:calc(100% + 54px)}
.nk-at-etqpop button{border:1.5px solid #475569;background:transparent;color:#cbd5e1;border-radius:999px;padding:2px 9px;margin:2px;cursor:pointer;font-weight:800;font-size:11px;font-family:inherit}.nk-at-etqpop button.on{background:#7c3aed;border-color:#7c3aed;color:#fff}
.nk-at-etqpop input{width:100%;box-sizing:border-box;margin-top:6px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#fff;padding:5px 8px;font-weight:700;font-size:12px;font-family:inherit;outline:0}
.nk-pin{position:absolute;pointer-events:auto;width:30px;height:34px;margin:-34px 0 0 -15px;padding:0;border:0;background:none;cursor:pointer;transform-origin:50% 100%;animation:nkPinCae .65s cubic-bezier(.3,1.5,.5,1) both;touch-action:none;-webkit-tap-highlight-color:transparent}
.nk-pin .ico{display:block;font-size:26px;line-height:30px;filter:drop-shadow(0 3px 3px rgba(15,23,42,.45));transition:transform .25s cubic-bezier(.3,1.7,.5,1);transform-origin:50% 100%}
.nk-pin:hover .ico{animation:nkPinBalanceo .7s ease-in-out infinite}
.nk-pin:active .ico{transform:scale(.85) translateY(2px)}
.nk-pin .aro{position:absolute;left:50%;bottom:-3px;width:10px;height:6px;margin-left:-5px;border-radius:50%;background:var(--c,#ef4444);opacity:.0}
.nk-pin.sel .aro,.nk-pin.flash .aro{opacity:.85;animation:nkPinOnda 1.2s ease-out infinite}
.nk-pin.flash .ico{animation:nkPinSalto .9s ease 2}
.nk-pin .tip{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%) scale(.9);opacity:0;pointer-events:none;background:#fffdf2;color:#1e293b;border:2px solid var(--c,#f59e0b);border-radius:10px;padding:7px 11px;width:max-content;min-width:120px;max-width:320px;z-index:5;font:600 13px/1.4 'Plus Jakarta Sans',system-ui,sans-serif;box-shadow:0 10px 22px rgba(0,0,0,.4);transition:opacity .18s,transform .18s;white-space:normal;text-align:left}
.nk-pin .tip::before{content:'';position:absolute;left:0;right:0;top:100%;height:14px}
.nk-pin .tip.bajo{bottom:auto;top:calc(100% + 4px)}.nk-pin .tip.bajo::before{top:auto;bottom:100%}
.nk-pin.ver,.nk-pin:focus-visible{z-index:30}
.nk-pin.ver .tip,.nk-pin:focus-visible .tip{opacity:1;transform:translateX(calc(-50% + var(--dx,0px))) scale(1)}
.nk-pin.ver .tip{pointer-events:auto;cursor:auto}
.nk-pin .tip.tip .tb{max-height:var(--tbh,220px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;padding-right:4px}
.nk-pin.amplia .tip{width:min(460px,82vw);max-width:none}
.nk-pin .tip .ac{display:flex;gap:6px;margin-top:7px}
.nk-pin .tip .ac span{cursor:pointer;border:1px solid var(--c,#f59e0b);border-radius:7px;padding:2px 9px;font-size:11px;font-weight:800;white-space:nowrap}
.nk-pin .tip .ac span:hover{background:var(--c,#f59e0b);color:#fff}
.nk-pin .tip i.et{display:block;font-style:normal;color:#6d28d9;font-size:11px;margin-top:3px}.nk-pin .tip b.t{display:block;margin-bottom:2px}
.nk-pin .tip .tb img{max-width:100%;max-height:170px;border-radius:6px;display:block}.nk-pin .tip .tb{display:block;max-height:260px;overflow:hidden;word-break:break-word;white-space:normal}.nk-pin .tip .tb ul,.nk-pin .tip .tb ol{margin:0;padding-left:18px}
.nk-pin .tip.tip .tb img{cursor:zoom-in}.nk-pin.amplia .tip.tip .tb img{max-height:none;width:100%}
.nk-img{position:fixed;inset:0;z-index:2147483300;background:rgba(2,6,23,.92);display:flex;flex-direction:column;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.nk-img .bar{display:flex;justify-content:center;align-items:center;gap:8px;padding:10px;flex:none}
.nk-img .bar button{border:1px solid #475569;background:#1e293b;color:#fff;border-radius:10px;min-width:40px;height:36px;padding:0 12px;font:800 14px/1 'Plus Jakarta Sans',system-ui,sans-serif;cursor:pointer}
.nk-img .bar button:hover{background:#334155}.nk-img .bar b{color:#cbd5e1;font-size:13px;min-width:52px;text-align:center}
.nk-img .vp{flex:1;overflow:auto;display:flex;padding:0 12px 12px;cursor:grab;overscroll-behavior:contain}
.nk-img .vp img{margin:auto;display:block;flex:none;max-width:none;background:#fff;border-radius:8px;user-select:none;-webkit-user-drag:none}
.nk-pin .pt{position:absolute;right:-2px;top:-2px;width:9px;height:9px;border-radius:50%;background:var(--c,#ef4444);border:2px solid #fff}
@keyframes nkanEntra{from{opacity:0;transform:translateY(6px) scale(.96)}to{opacity:1;transform:none}}
@keyframes nkanFlash{0%,100%{box-shadow:0 0 0 2px #7c3aed}30%,70%{box-shadow:0 0 0 8px rgba(124,58,237,.35)}}
@keyframes nkPinCae{0%{opacity:0;transform:translateY(-46px) rotate(-30deg) scale(1.3)}55%{opacity:1;transform:translateY(0) rotate(8deg) scale(1)}72%{transform:translateY(-9px) rotate(-5deg)}100%{transform:none}}
@keyframes nkPinBalanceo{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(12deg) scale(1.12)}}
@keyframes nkPinOnda{0%{transform:scale(1);opacity:.85}100%{transform:scale(3.6);opacity:0}}
@keyframes nkPinSalto{0%,100%{transform:translateY(0)}35%{transform:translateY(-14px) rotate(-12deg)}65%{transform:translateY(0) rotate(8deg) scale(1.2)}}
.nkpdf.m-texto .nkpdf-scroll{cursor:text}.nkpdf.m-pin .nkpdf-scroll{cursor:copy}
.nkpdf.m-texto .nk-tx,.nkpdf.m-pin .nk-tx{user-select:none;-webkit-user-select:none}
.nk-modal-share{position:fixed;inset:0;z-index:2147483200;background:rgba(2,6,23,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;animation:nkanEntra .2s ease}
.nk-modal-share>div{width:min(420px,100%);max-height:80vh;display:flex;flex-direction:column;background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:20px;padding:20px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.nk-modal-share h3{margin:0 0 4px;font-weight:800;font-size:17px;font-family:inherit}.nk-modal-share p{margin:0 0 10px;color:#94a3b8;font-size:13px}
.nk-modal-share input{border-radius:12px;border:1px solid #334155;background:#16223a;color:#fff;padding:9px 12px;font-weight:600;font-size:14px;font-family:inherit;outline:0;margin-bottom:8px}
.nk-modal-share .lista{overflow:auto;display:flex;flex-direction:column;gap:6px}
.nk-modal-share .amigo{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:#16223a;cursor:pointer;transition:background .15s,transform .15s}.nk-modal-share .amigo:hover{background:#243756;transform:translateX(3px)}
.nk-modal-share .amigo.enviada{background:#14532d}.nk-modal-share .pt{width:9px;height:9px;border-radius:50%;background:#475569;flex:none}.nk-modal-share .pt.on{background:#22c55e;box-shadow:0 0 8px #22c55e}
.nk-modal-share button.cerrar{margin-top:12px;border:0;border-radius:12px;padding:10px;background:#1e293b;color:#e2e8f0;font-weight:800;font-size:14px;font-family:inherit;cursor:pointer}
@media (prefers-reduced-motion:reduce){.nk-at,.nk-pin,.nk-pin *{animation:none!important;transition:none!important}}`;
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------- datos
  const lista = (S) => S.anots || (S.anots = []);
  async function cargar(S) {
    css();
    const api = N(); if (!api || !S) return;
    try { S.anots = (await api.notasDelArchivo(S.fileId)).filter((n) => n.anotacion && !api.leer(n).d); } catch (_) { S.anots = []; }
    S.pags.forEach((pg) => { if (pg.hecho) pintar(S, pg); });
  }
  const recargar = (S) => cargar(S);

  // ---------------------------------------------------------------- pintar
  function pintar(S, pg) {
    css();
    const capa = pg.el.querySelector('.nk-an'); if (!capa) return;
    if (capa.contains(document.activeElement) && capa.querySelector('.nk-at-txt:focus')) return;   // no pisar lo que se está escribiendo
    capa.innerHTML = '';
    capa.style.setProperty('--u', (pg.el.offsetWidth / 50) + 'px');
    lista(S).filter((a) => +a.posicion === pg.num).forEach((a) => capa.appendChild(a.anotacion === 'pin' ? elPin(S, a, pg) : elTexto(S, a, pg)));
  }
  function repintar(S, id) { const a = lista(S).find((x) => x.id === id); if (!a) return; const pg = S.pags[(+a.posicion || 1) - 1]; if (pg) pintar(S, pg); }
  const num = (v, d) => (v == null || isNaN(+v) ? d : +v);

  function deseleccionar() {
    if (!seleccionada) return;
    const { el } = seleccionada; el.classList.remove('sel');
    const b = el.querySelector('.nk-at-bar'); if (b) b.remove(); const p = el.querySelector('.nk-at-etqpop'); if (p) p.remove();
    seleccionada = null;
  }
  document.addEventListener('pointerdown', (e) => { if (seleccionada && !seleccionada.el.contains(e.target) && !(e.target.closest && e.target.closest('.nkr-pop, .nkr-ov'))) deseleccionar(); }, true);

  // ---- texto
  function elTexto(S, a, pg) {
    const api = N(), d = api.leer(a);
    const X = Object.assign({}, d.x || {});          // tipografía, color, alineación y alto de la caja
    const el = document.createElement('div'); el.className = 'nk-at' + (X.al ? ' fijo' : ''); el.dataset.id = a.id;
    el.style.cssText = `left:${num(a.pos_x, .1) * 100}%;top:${num(a.pos_y, .1) * 100}%;width:${num(a.ancho, .28) * 100}%;${X.al ? 'height:' + X.al * 100 + '%;' : ''}--c:${NCOL[aColorNota(a.color)]};font-size:calc(var(--u) * ${num(a.tam, 1)})`;
    el.innerHTML = '<div class="nk-at-asa" title="Mover" aria-label="Mover">⠿</div><div class="nk-at-asat" title="Arrastrá para mover"></div><div class="nk-at-txt" contenteditable="true" spellcheck="false" data-ph="Escribí acá…" role="textbox" aria-label="Texto sobre el PDF"></div><i class="nk-at-res" title="Arrastrá para cambiar el tamaño de la caja"></i><i class="nk-at-rd" title="Cambiar el ancho"></i><i class="nk-at-rb" title="Cambiar el alto"></i><div class="nk-at-etq"></div>';
    const tx = el.querySelector('.nk-at-txt'); tx.dataset.rich = '1';
    const R = window.NikaRich;
    tx.innerHTML = d.h && R ? R.limpiar(d.h) : (R ? R.aHtml(d.p) : esc(d.p));
    if (X.f) tx.style.fontFamily = X.f;
    if (X.c) tx.style.color = X.c;
    if (X.ta) tx.style.textAlign = X.ta;
    el._X = X;
    pintarEtq(el, a);
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); seleccionar(S, a, el, pg); });
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') tx.blur(); });
    let t = null;
    const empaq = () => api.empaquetar({ t: d.t, p: tx.innerText.replace(/\n$/, ''), h: R ? R.limpiar(tx.innerHTML) : '', d: '', x: el._X });
    el._guardarTexto = () => api.actualizar(a, { texto: empaq() }).then(() => api.refrescar(S));
    tx.addEventListener('input', () => { clearTimeout(t); t = setTimeout(el._guardarTexto, 600); });
    tx.addEventListener('blur', () => {
      clearTimeout(t);
      setTimeout(async () => {
        if (!tx.innerText.trim() && !tx.querySelector('img')) { if (document.activeElement && el.contains(document.activeElement)) return; await api.borrar(a); S.anots = lista(S).filter((x) => x !== a); el.remove(); deseleccionar(); api.refrescar(S); return; }
        await el._guardarTexto();
      }, 160);
    });
    mover(S, a, el, pg, el.querySelector('.nk-at-asa'));
    mover(S, a, el, pg, el.querySelector('.nk-at-asat'));
    redimensionar(S, a, el, pg);
    return el;
  }
  function pintarEtq(el, a) { const c = el.querySelector('.nk-at-etq'); if (c) c.innerHTML = (a.etiquetas || []).map((e) => '<i>#' + esc(e) + '</i>').join(''); }

  function seleccionar(S, a, el, pg) {
    if (seleccionada && seleccionada.el === el) return;
    deseleccionar(); el.classList.add('sel'); seleccionada = { S, a, el };
    const bar = document.createElement('div'); bar.className = 'nk-at-bar';
    const R = window.NikaRich;
    const cols = Object.keys(NCOL).map((k) => `<button type="button" class="c${aColorNota(a.color) === k ? ' on' : ''}" data-c="${k}" title="${k}" style="background:${NCOL[k]}"></button>`).join('');
    bar.innerHTML = `<div class="r1"><button type="button" data-x="menos" title="Achicar todo el texto de la caja">A−</button><button type="button" data-x="mas" title="Agrandar todo el texto de la caja">A+</button><button type="button" data-x="auto" title="Ajustar el alto de la caja al texto">⇕</button><span class="sep"></span>${cols}<span class="sep"></span><button type="button" data-x="etq" title="Etiquetas">🏷</button><button type="button" data-x="compartir" title="Compartir con un amigo">📤</button><button type="button" data-x="borrar" title="Borrar">🗑</button></div>${R ? R.barraHtml({ unidad: 'em' }) : ''}`;
    if (parseFloat(el.style.top) < 12) bar.classList.add('abajo');
    if (parseFloat(el.style.left) > 45) bar.classList.add('der');
    bar.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!e.target.closest('select, input')) e.preventDefault(); });
    if (R) {
      const tx = el.querySelector('.nk-at-txt'), X = el._X;
      R.enlazar(bar.querySelector('.nkr-bar'), tx, { unidad: 'em', caja: {
        fuente: (v) => { X.f = v; tx.style.fontFamily = v; },
        color: (v) => { X.c = v; tx.style.color = v; },
        alinear: (v) => { X.ta = v; tx.style.textAlign = v; },
        tam: (v) => { a.tam = +v.toFixed(2); el.style.fontSize = `calc(var(--u) * ${a.tam})`; N().actualizar(a, { tam: a.tam }); }
      }, alCambiar: (ed, escribiendo) => { if (!escribiendo) el._guardarTexto(); } });
    }
    bar.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return; const api = N();
      if (b.dataset.c) { await api.actualizar(a, { color: b.dataset.c }); el.style.setProperty('--c', NCOL[b.dataset.c]); bar.querySelectorAll('.c').forEach((x) => x.classList.toggle('on', x === b)); api.refrescar(S); return; }
      const x = b.dataset.x;
      if (x === 'mas' || x === 'menos') { const t = Math.max(.25, Math.min(8, +(num(a.tam, 1) + (x === 'mas' ? .15 : -.15)).toFixed(2))); await api.actualizar(a, { tam: t }); el.style.fontSize = `calc(var(--u) * ${t})`; }
      else if (x === 'auto') { delete el._X.al; el.classList.remove('fijo'); el.style.height = ''; el._guardarTexto(); }
      else if (x === 'borrar') { const si = R ? await R.confirmar('¿Borrar este texto?') : confirm('¿Borrar este texto?'); if (si) { await api.borrar(a); S.anots = lista(S).filter((z) => z !== a); el.remove(); seleccionada = null; api.refrescar(S); } }
      else if (x === 'compartir') compartir(S, a);
      else if (x === 'etq') popEtiquetas(S, a, el, bar);
    });
    el.appendChild(bar);
  }
  function popEtiquetas(S, a, el, bar) {
    const ya = el.querySelector('.nk-at-etqpop'); if (ya) { ya.remove(); return; }
    const api = N(), pop = document.createElement('div'); pop.className = 'nk-at-etqpop'; if (bar.classList.contains('abajo')) pop.classList.add('abajo');
    const pintarPop = () => {
      const base = Array.from(new Set(api.ETIQ_BASE.concat(a.etiquetas || [])));
      pop.innerHTML = base.map((t) => `<button type="button" class="${(a.etiquetas || []).includes(t) ? 'on' : ''}" data-t="${esc(t)}">#${esc(t)}</button>`).join('') + '<input type="text" maxlength="24" placeholder="Nueva etiqueta y Enter">';
    };
    pintarPop();
    const guardar = async (arr) => { await api.actualizar(a, { etiquetas: arr }); pintarEtq(el, a); pintarPop(); api.refrescar(S); const i = pop.querySelector('input'); if (i) i.focus(); };
    pop.addEventListener('pointerdown', (e) => e.stopPropagation());
    pop.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t, cur = a.etiquetas || []; guardar(cur.includes(t) ? cur.filter((x) => x !== t) : cur.concat([t])); });
    pop.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { const t = e.target.value.trim().toLowerCase().replace(/^#/, '').slice(0, 24); if (t && !(a.etiquetas || []).includes(t)) guardar((a.etiquetas || []).concat([t])); } });
    el.appendChild(pop);
  }

  // ---- mover y redimensionar (mouse, dedo y lápiz: eventos de puntero)
  function mover(S, a, el, pg, asa, soloUmbral) {
    asa.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); e.stopPropagation();
      const b = pg.el.getBoundingClientRect(); const x0 = e.clientX, y0 = e.clientY, px = num(a.pos_x, .1), py = num(a.pos_y, .1); let movio = false;
      asa.setPointerCapture && asa.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!movio && Math.hypot(dx, dy) < (soloUmbral || 3)) return; movio = true;
        a.pos_x = Math.max(0, Math.min(.98, px + dx / b.width)); a.pos_y = Math.max(0, Math.min(.98, py + dy / b.height));
        el.style.left = a.pos_x * 100 + '%'; el.style.top = a.pos_y * 100 + '%';
      };
      const fin = async () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin); if (movio) { await N().actualizar(a, { pos_x: +a.pos_x.toFixed(4), pos_y: +a.pos_y.toFixed(4) }); el._movio = true; setTimeout(() => { el._movio = false; }, 50); } };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
    });
  }
  // El punto violeta (esquina) escala TODA la caja: ancho, alto y tamaño de la letra, con el mismo factor, así el texto se ajusta solo
  // al achicar o agrandar, sin límite incómodo. Los bordes derecho e inferior cambian solo el ancho o el alto (el texto se reacomoda).
  function redimensionar(S, a, el, pg) {
    const enlazaEsq = (h) => h.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); e.stopPropagation();
      const b = pg.el.getBoundingClientRect(), r0 = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      const w0 = num(a.ancho, .28), t0 = num(a.tam, 1), al0 = el._X.al || 0, wpx = Math.max(20, r0.width), hpx = Math.max(10, r0.height);
      const sMax = Math.max(.05, (.99 - num(a.pos_x, .1)) / w0);
      h.setPointerCapture && h.setPointerCapture(e.pointerId);
      let s = 1;
      const mv = (ev) => {
        s = (Math.max(2, wpx + ev.clientX - x0) / wpx + Math.max(2, hpx + ev.clientY - y0) / hpx) / 2;
        s = Math.max(.12, Math.min(s, sMax, 8 / t0));                    // la letra no baja de ~0,25 ni sube de 8 veces
        a.ancho = w0 * s; a.tam = +Math.max(.25, t0 * s).toFixed(3);
        el.style.width = a.ancho * 100 + '%'; el.style.fontSize = `calc(var(--u) * ${a.tam})`;
        if (al0) { el._X.al = +Math.min(.99 - num(a.pos_y, .1), al0 * s).toFixed(4); el.style.height = el._X.al * 100 + '%'; }
      };
      const fin = async () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin);
        await N().actualizar(a, { ancho: +num(a.ancho, .28).toFixed(4), tam: a.tam }); if (al0 && el._guardarTexto) el._guardarTexto();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
    });
    const enlaza = (h, dx, dy) => h.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); e.stopPropagation();
      const b = pg.el.getBoundingClientRect(); const x0 = e.clientX, y0 = e.clientY, w0 = num(a.ancho, .28), h0 = el.getBoundingClientRect().height / b.height;
      h.setPointerCapture && h.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        if (dx) { a.ancho = Math.max(.02, Math.min(.99 - num(a.pos_x, .1), w0 + (ev.clientX - x0) / b.width)); el.style.width = a.ancho * 100 + '%'; }
        if (dy) { const al = Math.max(.012, Math.min(.99 - num(a.pos_y, .1), h0 + (ev.clientY - y0) / b.height)); el._X.al = +al.toFixed(4); el.classList.add('fijo'); el.style.height = al * 100 + '%'; }
      };
      const fin = async () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin); await N().actualizar(a, { ancho: +num(a.ancho, .28).toFixed(4) }); if (dy && el._guardarTexto) el._guardarTexto(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
    });
    enlazaEsq(el.querySelector('.nk-at-res')); enlaza(el.querySelector('.nk-at-rd'), 1, 0); enlaza(el.querySelector('.nk-at-rb'), 0, 1);
  }

  // ---- marcador 📌
  function elPin(S, a, pg) {
    const api = N(), d = api.leer(a);
    const el = document.createElement('button'); el.type = 'button'; el.className = 'nk-pin'; el.dataset.id = a.id;
    el.style.cssText = `left:${num(a.pos_x, .5) * 100}%;top:${num(a.pos_y, .5) * 100}%;--c:${{ amarillo: '#f59e0b', rosa: '#ec4899', celeste: '#0ea5e9', verde: '#22c55e', naranja: '#f97316', lila: '#8b5cf6' }[aColorNota(a.color)]}`;
    const resumen = (d.t ? d.t + ' · ' : '') + (d.p || '').replace(/\s+/g, ' ').slice(0, 90);
    const R = window.NikaRich, cuerpo = d.h && R ? R.limpiar(d.h) : (d.p ? (R ? R.aHtml(d.p) : esc(d.p)) : '');
    el.innerHTML = `<span class="ico">📌</span><i class="aro"></i><span class="pt"></span><span class="tip">${d.t ? '<b class="t">' + esc(d.t) + '</b>' : ''}<span class="tb">${cuerpo || 'Marcador sin texto: tocá para escribir'}</span>${(a.etiquetas || []).length ? '<i class="et">' + a.etiquetas.map((e) => '#' + esc(e)).join(' ') + '</i>' : ''}${cuerpo ? '<span class="ac"><span data-v="ampliar">⤢ Ver completa</span><span data-v="editar">✎ Editar</span></span>' : ''}</span>`;
    el.setAttribute('aria-label', 'Marcador: ' + (resumen || 'sin texto'));
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => { e.stopPropagation(); if (el._movio) return; abrirPin(S, a, el); });
    mover(S, a, el, pg, el, 6);
    notaAlPasar(S, a, el, pg);
    return el;
  }
  // Imagen de una nota a pantalla completa: arranca ajustada a la pantalla; se agranda con los botones, la rueda o un clic, y se arrastra.
  function abrirImagen(src) {
    css();
    const m = document.createElement('div'); m.className = 'nk-img'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Imagen de la nota');
    m.innerHTML = '<div class="bar"><button type="button" data-z="-" title="Achicar">−</button><b></b><button type="button" data-z="+" title="Agrandar">＋</button><button type="button" data-z="0">Ajustar</button><button type="button" data-z="x">✕ Cerrar</button></div><div class="vp"><img alt="Imagen de la nota"></div>';
    const vp = m.querySelector('.vp'), img = m.querySelector('img'), pct = m.querySelector('b');
    let z = 1, ajuste = 1, movio = false;
    const poner = (nz, cx, cy) => {
      if (!img.naturalWidth) return;
      nz = Math.max(Math.min(ajuste, 1) / 2, Math.min(nz, ajuste * 8));
      const r = vp.getBoundingClientRect(), x = cx == null ? r.width / 2 : cx - r.left, y = cy == null ? r.height / 2 : cy - r.top, k = nz / z;
      const sx = vp.scrollLeft, sy = vp.scrollTop;
      z = nz; img.style.width = img.naturalWidth * z + 'px'; pct.textContent = Math.round(z / ajuste * 100) + '%';
      vp.scrollLeft = (sx + x) * k - x; vp.scrollTop = (sy + y) * k - y;
    };
    const ajustar = () => { ajuste = Math.min((vp.clientWidth - 24) / img.naturalWidth, (vp.clientHeight - 12) / img.naturalHeight); poner(ajuste); };
    const cerrar = () => { m.remove(); window.removeEventListener('keydown', tecla, true); };
    const tecla = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); poner(z * 1.25); }
      else if (e.key === '-') { e.preventDefault(); poner(z / 1.25); }
    };
    window.addEventListener('keydown', tecla, true);
    m.addEventListener('pointerdown', (e) => e.stopPropagation());
    m.addEventListener('click', (e) => {
      e.stopPropagation();
      const b = e.target.closest('[data-z]');
      if (b) { const a = b.dataset.z; if (a === 'x') cerrar(); else if (a === '0') ajustar(); else poner(a === '+' ? z * 1.35 : z / 1.35); return; }
      if (movio) return;
      if (e.target === img) { if (z > ajuste * 1.05) ajustar(); else poner(ajuste * 2.5, e.clientX, e.clientY); }
      else if (e.target === vp) cerrar();
    });
    vp.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); poner(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
    vp.addEventListener('pointerdown', (e) => {
      movio = false; if (e.pointerType === 'touch' || e.button) return; e.preventDefault();
      const x0 = e.clientX, y0 = e.clientY, sx = vp.scrollLeft, sy = vp.scrollTop;
      const mv = (ev) => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 4) movio = true; vp.scrollLeft = sx - (ev.clientX - x0); vp.scrollTop = sy - (ev.clientY - y0); };
      const fin = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', fin); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', fin);
    });
    img.onload = ajustar; img.src = src;
    (document.fullscreenElement || document.body).appendChild(m);
  }

  // La nota se puede recorrer con la rueda y abrir entera sin salir del texto: queda a la vista mientras el mouse está encima,
  // y con «Ver completa» queda fija hasta tocar fuera. Se acomoda arriba o abajo del pin según dónde haya más lugar.
  function notaAlPasar(S, a, el, pg) {
    const tip = el.querySelector('.tip'), tb = tip.querySelector('.tb');
    let t = null, fija = false;
    const ubicar = () => {
      const p = el.getBoundingClientRect(), hoja = pg.el.getBoundingClientRect(), sc = pg.el.closest('.nkpdf-scroll');
      const v = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight, left: 0, right: innerWidth };
      const barra = pg.el.closest('.nkpdf') && pg.el.closest('.nkpdf').querySelector('.nkpdf-bar');
      const top = Math.max(v.top, 0, barra ? barra.getBoundingClientRect().bottom : 0), bot = Math.min(v.bottom, innerHeight), izq = Math.max(hoja.left, v.left), der = Math.min(hoja.right, v.right);
      const arriba = p.top - top, abajo = bot - p.bottom;
      const bajo = abajo > arriba && arriba < (el.classList.contains('amplia') ? 520 : 340);
      tip.classList.toggle('bajo', bajo);
      // el alto se limita también para que la nota no quede cortada por el borde de la hoja
      const enHoja = bajo ? hoja.bottom - p.bottom : p.top - hoja.top;
      const libre = Math.min(bajo ? abajo : arriba, enHoja) - 90;
      tip.style.setProperty('--tbh', Math.max(90, Math.min(el.classList.contains('amplia') ? 620 : 240, libre)) + 'px');
      const w = tip.offsetWidth, x = p.left + p.width / 2 - w / 2;
      tip.style.setProperty('--dx', (Math.max(izq + 6, Math.min(x, der - w - 6)) - x) + 'px');
    };
    const cerrar = () => {
      fija = false; el.classList.remove('ver', 'amplia'); document.removeEventListener('pointerdown', fuera, true);
      const b = tip.querySelector('[data-v="ampliar"]'); if (b) b.textContent = '⤢ Ver completa';
    };
    function fuera(ev) { if (!el.isConnected || !el.contains(ev.target)) cerrar(); }
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; clearTimeout(t); if (!el.classList.contains('ver')) { el.classList.add('ver'); ubicar(); } });
    el.addEventListener('pointerleave', () => { clearTimeout(t); if (!fija) t = setTimeout(cerrar, 350); });
    ['pointerdown', 'dblclick'].forEach((n) => tip.addEventListener(n, (e) => e.stopPropagation()));
    tip.addEventListener('wheel', (e) => { if (!e.ctrlKey) e.stopPropagation(); }, { passive: true });
    tip.addEventListener('click', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (e.target.tagName === 'IMG' && e.target.closest('.tb')) { abrirImagen(e.target.src); return; }
      const b = e.target.closest('[data-v]'); if (!b) return;
      if (b.dataset.v === 'editar') { cerrar(); abrirPin(S, a, el); return; }
      fija = !el.classList.contains('amplia'); clearTimeout(t);
      el.classList.toggle('amplia', fija); b.textContent = fija ? '✕ Cerrar' : '⤢ Ver completa';
      if (!fija) { document.removeEventListener('pointerdown', fuera, true); tb.scrollTop = 0; } else document.addEventListener('pointerdown', fuera, true);
      ubicar();
    });
  }
  function abrirPin(S, a, el) {
    document.querySelectorAll('.nk-pin.sel').forEach((x) => x.classList.remove('sel'));
    if (el) el.classList.add('sel');
    N().editar(S, a);
  }

  // ---------------------------------------------------------------- colocar (lo llama el lector en los modos texto/pin)
  async function colocar(S, e, pg, tipo) {
    const api = N(); if (!api) return;
    css();
    const b = pg.el.getBoundingClientRect();
    const x = Math.max(.01, Math.min(.95, (e.clientX - b.left) / b.width)), y = Math.max(.01, Math.min(.97, (e.clientY - b.top) / b.height));
    const color = aColorNota(S.color === 'azul' ? 'celeste' : S.color);
    const fila = { recurso: 'pdf:' + S.fileId, recurso_titulo: S.title || null, modulo: api.modulo(), up_id: api.upActual(), tipo: 'material', posicion: pg.num,
      texto: api.empaquetar({ p: '', x: (tipo === 'texto' && window.NikaRich && window.NikaRich.favorito()) ? { f: window.NikaRich.favorito().f || undefined, c: window.NikaRich.favorito().c || undefined } : undefined }), color, anotacion: tipo, pos_x: +x.toFixed(4), pos_y: +y.toFixed(4), ancho: tipo === 'texto' ? .28 : null, tam: 1, etiquetas: [], creado_en: new Date().toISOString() };
    const nota = await api.insertar(fila);
    lista(S).push(nota); pintar(S, pg);
    if (window.NikaPdf && window.NikaPdf.modo) window.NikaPdf.modo('sel');
    const el = pg.el.querySelector(`[data-id="${nota.id}"]`);
    if (tipo === 'texto' && el) { const tx = el.querySelector('.nk-at-txt'); seleccionar(S, nota, el, pg); setTimeout(() => tx.focus(), 40); }
    else if (tipo === 'pin' && el) { abrirPin(S, nota, el); }
    api.refrescar(S);
  }

  function resaltar(S, id) {
    const a = lista(S).find((x) => String(x.id) === String(id)); if (!a) return;
    const pg = S.pags[(+a.posicion || 1) - 1]; if (!pg) return;
    const ir = () => { const el = pg.el.querySelector(`[data-id="${a.id}"]`); if (!el) return false; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2600); return true; };
    if (!ir()) setTimeout(ir, 500);
  }

  // ---------------------------------------------------------------- compartir con un amigo
  async function compartir(S, a) {
    css();
    const api = N(); const d = api.leer(a);
    if (!window.NikaNotif) { alert('Las notificaciones no están disponibles en este momento.'); return; }
    if (!window.NikaFriends) await new Promise((res) => { if (document.querySelector('script[src*="friendsManager.js"]')) { let n = 0; const t = setInterval(() => { if (window.NikaFriends || ++n > 50) { clearInterval(t); res(); } }, 100); return; } const s = document.createElement('script'); s.src = 'js/friendsManager.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); });
    let amigos = []; try { amigos = await window.NikaFriends.listFriends(); } catch (_) {}
    const m = document.createElement('div'); m.className = 'nk-modal-share';
    m.innerHTML = `<div><h3>📤 Compartir con un amigo</h3><p>Le llega una notificación con tu nota y, si quiere, la guarda como copia propia. Tu anotación sigue siendo solo tuya.</p><input type="search" placeholder="Buscar amigo…" aria-label="Buscar amigo"><div class="lista"></div><button type="button" class="cerrar">Cerrar</button></div>`;
    const cont = m.querySelector('.lista'), q = m.querySelector('input');
    const pintarL = () => {
      const t = q.value.trim().toLowerCase();
      const fs = amigos.filter((f) => !t || (f.username + ' ' + (f.fullname || '')).toLowerCase().includes(t));
      cont.innerHTML = fs.length ? fs.map((f) => `<div class="amigo" data-u="${esc(f.username)}"><span class="pt ${window.NikaNotif.estaEnLinea(f.username) ? 'on' : ''}"></span><div><b>${esc(f.fullname || f.username)}</b><div style="font-size:12px;color:#94a3b8">@${esc(f.username)}</div></div><span style="margin-left:auto;font-size:12px;color:#7dd3fc" class="est">Enviar</span></div>`).join('') : '<p style="text-align:center;margin:14px 0">' + (amigos.length ? 'Ningún amigo coincide.' : 'Todavía no tenés amigos para compartirles notas.') + '</p>';
    };
    pintarL(); q.addEventListener('input', pintarL);
    m.addEventListener('click', async (e) => {
      if (e.target === m || e.target.closest('.cerrar')) { m.remove(); return; }
      const f = e.target.closest('.amigo'); if (!f || f.classList.contains('enviada')) return;
      f.querySelector('.est').textContent = 'Enviando…';
      const yo = (window.NikaSupabase && window.NikaSupabase.getNikaCurrentUsername && window.NikaSupabase.getNikaCurrentUsername()) || 'un amigo';
      const r = await window.NikaNotif.enviar(f.dataset.u, 'nota_compartida', '@' + yo + ' te compartió una nota', (d.p || '').replace(/\s+/g, ' ').slice(0, 110),
        { recurso: 'pdf:' + S.fileId, recurso_titulo: S.title || null, modulo: a.modulo || null, up_id: a.up_id || null, pagina: a.posicion || null, texto: d.p || '', color: a.color, anotacion: a.anotacion || null, pos_x: a.pos_x ?? null, pos_y: a.pos_y ?? null, ancho: a.ancho ?? null, tam: a.tam ?? null, etiquetas: a.etiquetas || [] });
      if (r && r.ok) { f.classList.add('enviada'); f.querySelector('.est').textContent = '✅ Enviada'; window.NikaNotif.sonar('ok', { forzar: true }); }
      else { f.querySelector('.est').textContent = r && r.reason === 'no_amigo' ? 'Primero tienen que ser amigos' : 'No se pudo enviar'; window.NikaNotif.sonar('error', { forzar: true }); }
    });
    (document.fullscreenElement || document.body).appendChild(m);
  }

  window.NikaPdfAnot = { cargar, recargar, pintar, colocar, resaltar, compartir, deseleccionar };
})();
