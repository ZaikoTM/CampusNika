/* NikaPdf — lector de PDFs de Drive dentro de NikaMed, con subrayado y progreso de lectura por usuario.
   - El PDF se descarga desde la API de Drive (clave restringida a nikamed.com.ar) y se dibuja con pdf.js: no se sube nada a NikaMed.
   - Subrayados y progreso se guardan en Supabase (sql/pdf_lector.sql) con RLS: cada usuario ve solo lo suyo. Sin sesión, quedan en el navegador.
   - Si el archivo no se puede abrir así (descarga bloqueada, no es PDF, sin conexión), se vuelve al visor de Drive de siempre.
   Herramientas: Seleccionar (V) · Subrayar (H) · Borrar (E) · colores 1-4 · panel de subrayados · pantalla completa.
   Uso: NikaPdf.abrir({ wrapper, fileId, title, fallback }) / NikaPdf.reabrir() / NikaPdf.cerrar() / NikaPdf.pantalla() */
(function () {
  'use strict';
  const API_KEY = 'AIzaSyB0MSmTC-gBB7hiw-MUqst1-m1iN8e-eDQ';   // clave pública de Drive, restringida por dominio (https://nikamed.com.ar/*)
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const COLORES = { amarillo: '#fde047', verde: '#86efac', rosa: '#f9a8d4', azul: '#93c5fd' };
  const NOMBRES = { amarillo: 'Amarillo', verde: 'Verde', rosa: 'Rosa', azul: 'Azul' };
  // Paleta completa y 6 favoritos por usuario (se guardan en el navegador). Las marcas viejas siguen usando los nombres de siempre.
  const PALETA = ['#fde047', '#fbbf24', '#fb923c', '#f87171', '#ef4444', '#dc2626', '#f9a8d4', '#f472b6', '#ec4899', '#d946ef', '#c084fc', '#a78bfa',
    '#818cf8', '#93c5fd', '#60a5fa', '#38bdf8', '#22d3ee', '#2dd4bf', '#86efac', '#4ade80', '#a3e635', '#bef264', '#d6d3d1', '#94a3b8',
    '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0', '#bfdbfe', '#e9d5ff'];
  const FAV_DEF = ['#fde047', '#86efac', '#f9a8d4', '#93c5fd', '#f87171', '#c4b5fd'];
  const HEX = /^#[0-9a-f]{6}$/i;
  const colorDe = (c) => COLORES[c] || (HEX.test(c || '') ? c.toLowerCase() : COLORES.amarillo);
  const colorGuardar = (c) => { c = String(c || '').toLowerCase(); const k = Object.keys(COLORES).find((x) => COLORES[x] === c); return k || c; };   // los 4 clásicos siguen guardándose con su nombre
  function favoritos() {
    try { const f = JSON.parse(localStorage.getItem('nika_pdf_favs') || 'null'); if (Array.isArray(f) && f.length === 6 && f.every((x) => HEX.test(x))) return f.map((x) => x.toLowerCase()); } catch (_) {}
    return FAV_DEF.slice();
  }
  // Los favoritos (con sus ajustes) y el tamaño del pincel se guardan en el navegador y también en la cuenta (tabla pdf_preferencias): así te siguen a cualquier dispositivo.
  const cfgBase = (c) => ({ b: c, o: 100, s: 100, l: 100 });
  function cfgFavs() {
    const f = favoritos();
    try { const c = JSON.parse(localStorage.getItem('nika_pdf_favs_cfg') || 'null'); if (Array.isArray(c) && c.length === 6 && c.every((x) => x && HEX.test(x.b || ''))) return c.map((x, i) => ({ b: x.b.toLowerCase(), o: +x.o || 100, s: x.s == null ? 100 : +x.s, l: +x.l || 100, fin: f[i] })); } catch (_) {}
    return f.map(cfgBase);
  }
  let _subir = null;
  async function subirPrefs() {
    const u = await usuarioId(); if (!u) return;
    const fila = { favs: favoritos(), cfg: cfgFavs(), tam: S ? S.tam : null, ui: uiPrefs(), updated_at: new Date().toISOString() };
    try {
      const r = await cliente().from('pdf_preferencias').upsert(fila, { onConflict: 'user_id' });
      if (r && r.error) { delete fila.ui; await cliente().from('pdf_preferencias').upsert(fila, { onConflict: 'user_id' }); }   // si todavía no existe la columna ui, se guardan igual los colores
    } catch (_) {}
  }
  function guardarPrefs() { try { localStorage.setItem('nika_pdf_prefs_t', String(Date.now())); } catch (_) {} clearTimeout(_subir); _subir = setTimeout(subirPrefs, 1200); }
  const guardarFavs = (f, cfg) => { try { localStorage.setItem('nika_pdf_favs', JSON.stringify(f)); if (cfg) localStorage.setItem('nika_pdf_favs_cfg', JSON.stringify(cfg.map((x) => ({ b: x.b, o: x.o, s: x.s, l: x.l })))); } catch (_) {} guardarPrefs(); };
  async function cargarPrefs(mi) {
    const u = await usuarioId(); if (!u) return;
    try {
      let r = await cliente().from('pdf_preferencias').select('favs,cfg,tam,ui,updated_at').maybeSingle();
      if (r.error) r = await cliente().from('pdf_preferencias').select('favs,cfg,tam,updated_at').maybeSingle();
      const { data, error } = r;
      if (error) return;
      if (!data) { if (localStorage.getItem('nika_pdf_favs')) subirPrefs(); return; }
      const tl = +localStorage.getItem('nika_pdf_prefs_t') || 0, ts = Date.parse(data.updated_at) || 0;
      if (ts < tl) { subirPrefs(); return; }   // lo de este dispositivo es más nuevo
      if (Array.isArray(data.favs) && data.favs.length === 6 && data.favs.every((x) => HEX.test(x))) {
        localStorage.setItem('nika_pdf_favs', JSON.stringify(data.favs.map((x) => x.toLowerCase())));
        if (Array.isArray(data.cfg) && data.cfg.length === 6) localStorage.setItem('nika_pdf_favs_cfg', JSON.stringify(data.cfg));
        mi.color = favoritos()[0];
      }
      if (data.tam >= 2 && data.tam <= 120) mi.tam = data.tam;
      if (data.ui && typeof data.ui === 'object') { try { localStorage.setItem('nika_pdf_ui', JSON.stringify(Object.assign({}, UI0, data.ui))); } catch (_) {} }
      localStorage.setItem('nika_pdf_prefs_t', String(ts));
    } catch (_) {}
  }
  // color final = base + intensidad (saturación) + brillo + opacidad (se mezcla con blanco; las marcas ya se dibujan con transparencia)
  const h2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgb2h = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function rgb2hsl(a) {
    const r = a[0] / 255, g = a[1] / 255, b = a[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, sa = 0;
    if (d) { sa = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, sa, l];
  }
  function hsl2rgb(a) {
    const h = a[0], sa = a[1], l = a[2]; if (!sa) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + sa) : l + sa - l * sa, pp = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; return 255 * (t < 1 / 6 ? pp + (q - pp) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp); };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
  }
  function mezclar(c) {
    const a = rgb2hsl(h2rgb(c.b)), rgb = hsl2rgb([a[0], Math.min(1, a[1] * c.s / 100), Math.max(0.04, Math.min(0.96, a[2] * c.l / 100))]), k = c.o / 100;
    return rgb2h(rgb.map((v) => 255 - (255 - v) * k));
  }
  const ESCALAS = [0.5, 0.6, 0.8, 1, 1.25, 1.5, 1.8, 2.2, 2.6, 3, 3.5, 4, 5, 6, 8];   // hasta 800 %: pantallas 4K
  const MOVIL = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const PX_MAX = MOVIL ? 9e6 : 3.4e7;   // tope de píxeles por página: a más zoom se baja un poco la nitidez extra en vez de agotar la memoria
  const ICO = {
    sel: '<svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.5L10 19z"/></svg>',
    sub: '<svg viewBox="0 0 24 24"><path d="M4 20h7M14.5 4.5l5 5L9 20l-5 .5.5-5z"/><path d="M13 6l5 5"/></svg>',
    bor: '<svg viewBox="0 0 24 24"><path d="M3 17l8-12 9 6-7 10H7z"/><path d="M9 21h11"/></svg>',
    lista: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    fs: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    fsx: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    forma: '<svg viewBox="0 0 24 24"><rect x="3.5" y="10" width="10" height="10" rx="1.5"/><circle cx="15.5" cy="8.5" r="5"/></svg>',
    pincel: '<svg viewBox="0 0 24 24"><path d="M14 4l6 6-9.5 9.5H4.5v-6z"/><path d="M12.5 5.5l6 6"/><path d="M4 21h4"/></svg>',
    area: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="2" stroke-dasharray="3 2"/><path d="M8 14h8"/></svg>',
    drive: '<svg viewBox="0 0 24 24"><path d="M8 3h8l6 10-4 7H6l-4-7z"/></svg>',
    ajustar: '<svg viewBox="0 0 24 24"><path d="M4 12h16M7 8l-3 4 3 4M17 8l3 4-3 4"/></svg>',
    autoancho: '<svg viewBox="0 0 24 24"><path d="M3 5v14M21 5v14M8 12h8M10.5 9l-3 3 3 3M13.5 9l3 3-3 3"/></svg>',
    doble: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="8" height="14" rx="1"/><rect x="13" y="5" width="8" height="14" rx="1"/></svg>',
    teatro: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/></svg>',
    teatrox: '<svg viewBox="0 0 24 24"><rect x="6" y="7.5" width="12" height="9" rx="1.5"/></svg>',
    atras: '<svg viewBox="0 0 24 24"><path d="M10 6L4 12l6 6M4 12h11a5 5 0 0 1 5 5v1"/></svg>',
    adelante: '<svg viewBox="0 0 24 24"><path d="M14 6l6 6-6 6M20 12H9a5 5 0 0 0-5 5v1"/></svg>',
    indice: '<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM9 9h7M9 13h7M9 17h4"/></svg>',
    marcador: '<svg viewBox="0 0 24 24"><path d="M7 4h10v16l-5-3.5L7 20z"/></svg>',
  };

  let S = null;           // sesión de lectura actual
  let ultimoOp = null;    // últimos argumentos de abrir() (para reabrir)
  let libPromesa = null;

  const $ = (sel, r) => (r || document).querySelector(sel);
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const cliente = () => window.supabaseClient || (window.NikaSupabase && window.NikaSupabase.client) || null;

  // Descarga desde Drive: primero el archivo tal cual y, si es un Google Doc/Slides, su exportación a PDF. Cuando Drive limita los pedidos responde sin cabeceras CORS
  // y el navegador lo ve como «Failed to fetch»: en ese caso se espera un poco y se reintenta antes de rendirse al visor de Drive.
  async function bajarDrive(base) {
    const urls = [`${base}?alt=media&key=${API_KEY}`, `${base}/export?mimeType=application%2Fpdf&key=${API_KEY}`];
    for (let ronda = 0; ronda < 2; ronda++) {
      for (const u of urls) { let r = null; try { r = await fetch(u); } catch (_) { r = null; } if (r && r.ok) return r; }
      if (ronda === 0) await new Promise((ok) => setTimeout(ok, 3000));
    }
    throw new Error('Drive no dejó descargar el archivo ahora (puede estar limitando las descargas desde esta conexión)');
  }
  function cargarLib() {
    if (window.pdfjsLib) { window.pdfjsLib.GlobalWorkerOptions.workerSrc = window.__nikaPdfWorker || (PDFJS + 'pdf.worker.min.js'); return Promise.resolve(); }
    if (libPromesa) return libPromesa;
    const poner = (src) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
    libPromesa = (async () => {
      try { await poner(PDFJS + 'pdf.min.js'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; }
      catch (e) {   // sin conexión: se usan las copias que guardó pdfOffline.js en el dispositivo
        const OFF = await cargarModulo('js/estudio/pdfOffline.js?v=9', () => window.NikaPdfOffline);
        const u = OFF && await OFF.libUrl('pdf.min.js'), w = OFF && await OFF.libUrl('pdf.worker.min.js');
        if (!u || !w) throw new Error('No se pudo cargar pdf.js');
        await poner(u); window.__nikaPdfWorker = w; window.pdfjsLib.GlobalWorkerOptions.workerSrc = w;
      }
    })().catch((e) => { libPromesa = null; throw e; });
    return libPromesa;
  }
  // Carga perezosa de los módulos auxiliares (descarga sin conexión, extras del lector) si la página no los trae
  function cargarModulo(src, listo) {
    if (listo()) return Promise.resolve(listo());
    return new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(listo()); s.onerror = () => ok(null); document.head.appendChild(s); });
  }

  function css() {
    if ($('#nkpdf-css')) return;
    const st = document.createElement('style'); st.id = 'nkpdf-css';
    st.textContent = `
.nkpdf{position:absolute;inset:0;display:flex;flex-direction:column;background:#e2e8f0;font-family:inherit;overflow:hidden}
.nkpdf-bar svg,.nkpdf-panel svg,.nkpdf-toast svg,.nkpdf-pop svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.nkpdf-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 12px;color:#e2e8f0;font-size:.78rem;font-weight:700;
  background:linear-gradient(120deg,#0b1535,#1e1b4b 55%,#2e1065);border-bottom:1px solid rgba(168,85,247,.45);box-shadow:0 6px 18px rgba(15,23,42,.35);position:relative;z-index:5}
.nkpdf-grupo{display:flex;align-items:center;gap:3px;padding:3px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1)}
.nkpdf-bar button{display:inline-flex;align-items:center;gap:6px;background:transparent;border:0;color:#cbd5e1;border-radius:9px;padding:6px 10px;font:inherit;cursor:pointer;transition:background .18s,transform .18s,color .18s,box-shadow .18s;position:relative}
.nkpdf-bar button:hover{background:rgba(255,255,255,.14);color:#fff;transform:translateY(-1px)}
.nkpdf-bar button:active{transform:translateY(0) scale(.96)}
.nkpdf-bar button.on{color:#fff;background:linear-gradient(135deg,#7e22ce,#a855f7 60%,#6366f1);box-shadow:0 4px 14px rgba(168,85,247,.55)}
.nkpdf-bar button.on svg{animation:nkpdfPop .35s ease}
@keyframes nkpdfPop{0%{transform:scale(.7) rotate(-12deg)}60%{transform:scale(1.2) rotate(6deg)}100%{transform:none}}
.nkpdf-col{width:22px;height:22px;padding:0!important;border-radius:50%!important;border:2px solid rgba(255,255,255,.35)!important;transition:transform .18s,border-color .18s!important}
.nkpdf-col:hover{transform:scale(1.18)!important}
.nkpdf-col.on{border-color:#fff!important;box-shadow:0 0 0 3px rgba(255,255,255,.28)!important;transform:scale(1.12)}
.nkpdf-bar input{width:46px;text-align:center;border-radius:7px;border:0;padding:5px;font:inherit;font-weight:800;color:#0f172a}
.nkpdf-pagtxt{display:flex;align-items:center;gap:5px;padding:0 6px}
.nkpdf-zoom{width:58px;min-width:0;text-align:center;font:inherit;font-weight:800;color:inherit;background:rgba(255,255,255,.1);border:1px solid transparent;border-radius:8px;padding:3px 2px}.nkpdf-zoom:hover{border-color:rgba(255,255,255,.3)}.nkpdf-zoom:focus{outline:none;background:#fff;color:#0f172a;border-color:#a855f7}
.nkpdf-prog{display:flex;align-items:center;gap:8px;min-width:130px}
.nkpdf-prog i{display:block;height:7px;flex:1;min-width:60px;border-radius:7px;background:rgba(255,255,255,.16);overflow:hidden}
.nkpdf-prog i b{display:block;height:100%;width:0;background:linear-gradient(90deg,#38bdf8,#a855f7);transition:width .5s;box-shadow:0 0 10px rgba(168,85,247,.8)}
.nkpdf-sep{flex:1}
.nkpdf-cnt{background:#a855f7;color:#fff;border-radius:999px;font-size:.66rem;min-width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;padding:0 5px}
.nkpdf-hint{width:100%;font-weight:600;font-size:.72rem;color:#c4b5fd;opacity:.95;display:flex;align-items:center;gap:6px}
.nkpdf-cuerpo{flex:1;position:relative;min-height:0;display:flex}
.nkpdf-scroll{flex:1;overflow:auto;padding:14px 0;-webkit-overflow-scrolling:touch}
.nkpdf.m-sub .nkpdf-scroll{cursor:text}
.nkpdf.m-area .nkpdf-scroll{cursor:crosshair;touch-action:none}
.nkpdf.m-pincel .nkpdf-scroll,.nkpdf.m-bor .nkpdf-scroll{cursor:none;touch-action:none}
.nkpdf.m-pincel .nk-tx,.nkpdf.m-bor .nk-tx{user-select:none;-webkit-user-select:none}
.nk-hl svg,.nk-live{position:absolute;left:0;top:0;pointer-events:none;mix-blend-mode:multiply;opacity:.55}
.nkpdf-aro{position:absolute;z-index:8;pointer-events:none;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px rgba(15,23,42,.65),inset 0 0 0 1px rgba(15,23,42,.25);transform:translate(-50%,-50%);display:none}
.nkpdf-tam{display:none;align-items:center;gap:8px;padding:3px 10px}
.nkpdf.m-pincel .nkpdf-tam,.nkpdf.m-bor .nkpdf-tam{display:flex}
.nkpdf-tam input[type=range]{width:96px;accent-color:#a855f7;padding:0;height:4px}
.nkpdf-tam .nkpdf-num{width:54px!important;padding:4px 6px!important;border-radius:8px;text-align:center;font-weight:800;color:#0f172a;border:0}
.nkpdf-tam em{font-style:normal;font-size:.68rem;color:#c4b5fd;margin-left:-4px}
.nkpdf-item .cp{margin-right:4px}
.nkpdf.m-area .nk-tx{user-select:none;-webkit-user-select:none}
.nkpdf-rect{position:absolute;pointer-events:none;border:2px dashed rgba(15,23,42,.55);border-radius:3px;z-index:3}
.nkpdf-volver{position:absolute;left:12px;bottom:12px;z-index:30;display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border:0;border-radius:999px;font:inherit;font-weight:800;font-size:.82rem;color:#fff;cursor:pointer;background:linear-gradient(135deg,#7e22ce,#a855f7 60%,#6366f1);box-shadow:0 8px 22px rgba(168,85,247,.55);animation:nkpdfIn .3s ease both;transition:transform .18s,box-shadow .18s}
.nkpdf-volver:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(168,85,247,.7)}
.nkpdf.m-bor .nk-tx{user-select:none;-webkit-user-select:none}
.nkpdf.m-bor .nkpdf-scroll{cursor:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 24 24' fill='%23fecaca' stroke='%23991b1b' stroke-width='1.8' stroke-linejoin='round'%3E%3Cpath d='M3 17l8-12 9 6-7 10H7z'/%3E%3C/svg%3E") 4 22,pointer}
.nk-pg{position:relative;margin:0 auto 14px;background:#fff;box-shadow:0 4px 14px rgba(15,23,42,.25);border-radius:3px}
.nk-pg canvas{display:block;width:100%;height:100%;border-radius:3px}
.nkpdf-fantasma{display:none;position:absolute;z-index:6;pointer-events:none}
.nkpdf-fantasma.pin{font-size:30px;line-height:1;transform:translate(-50%,-100%) rotate(-12deg);transform-origin:50% 100%;filter:drop-shadow(0 4px 4px rgba(15,23,42,.4));animation:nkpdfFant .9s ease-in-out infinite}
.nkpdf-fantasma.texto{font:700 13px 'Plus Jakarta Sans',system-ui,sans-serif;color:rgba(15,23,42,.55);padding:5px 12px 6px 20px;border-radius:8px;border:2px dashed #7c3aed;background:rgba(253,230,138,.7);animation:nkpdfFant2 1.2s ease-in-out infinite}
@keyframes nkpdfFant{0%,100%{transform:translate(-50%,-100%) rotate(-12deg)}50%{transform:translate(-50%,-108%) rotate(8deg) scale(1.08)}}
@keyframes nkpdfFant2{0%,100%{opacity:.75}50%{opacity:1;transform:translateY(-2px)}}
.nk-hl{position:absolute;inset:0;pointer-events:none}
.nk-hl i{position:absolute;mix-blend-mode:multiply;border-radius:2px;opacity:.62;animation:nkpdfHl .35s ease both;transform-origin:left center}
@keyframes nkpdfHl{from{opacity:0;transform:scaleX(.2)}to{opacity:.62;transform:none}}
.nk-tx{position:absolute;inset:0;overflow:hidden;line-height:1}
.nk-tx span{position:absolute;white-space:pre;color:transparent;cursor:inherit;transform-origin:0 0}
.nk-tx ::selection{background:rgba(59,130,246,.35)}
.nk-pg .nk-leida{position:absolute;top:8px;right:8px;background:#16a34a;color:#fff;font-size:.7rem;font-weight:800;border-radius:999px;padding:2px 9px;opacity:.9;pointer-events:none;animation:nkpdfPop .4s ease}
.nk-pg .nk-num{position:absolute;bottom:6px;right:10px;font-size:.66rem;color:#94a3b8;pointer-events:none}
.nkpdf-pop{position:fixed;z-index:2147483600;display:flex;flex-wrap:wrap;box-sizing:border-box;max-width:calc(100vw - 16px);gap:6px;align-items:center;padding:6px 8px;border-radius:12px;background:#0f172a;box-shadow:0 8px 24px rgba(0,0,0,.4);animation:nkpdfIn .15s ease both}
@keyframes nkpdfIn{from{opacity:0;transform:translateY(4px) scale(.96)}to{opacity:1;transform:none}}
.nkpdf-pop .c{width:24px;height:24px;border-radius:50%;border:2px solid rgba(255,255,255,.7);cursor:pointer;transition:transform .15s}
.nkpdf-pop .c:hover{transform:scale(1.2)}
.nkpdf-pop .x{background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:8px;padding:4px 9px;font:inherit;font-size:.74rem;font-weight:700;cursor:pointer}
.nkpdf-pop .x:hover{background:#dc2626}
.nkpdf-msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#334155;font-weight:700;background:#f1f5f9;z-index:6}
.nkpdf-msg .sp{width:34px;height:34px;border:4px solid #cbd5e1;border-top-color:#7c3aed;border-radius:50%;animation:nkpdfSp .8s linear infinite}
@keyframes nkpdfSp{to{transform:rotate(360deg)}}
.nkpdf-carga{width:min(460px,92%);display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
.nkpdf-robot{width:110px;height:126px;animation:nkpdfFlota 2.6s ease-in-out infinite;filter:drop-shadow(0 10px 14px rgba(15,23,42,.25))}
.nkpdf-robot svg{width:100%;height:100%;overflow:visible}
.nkpdf-robot .rb-ojo{transform-box:fill-box;transform-origin:center;animation:nkpdfParp 4s infinite}
.nkpdf-robot .rb-bq{transform-box:fill-box;transform-origin:70% 10%;animation:nkpdfBrazo 1.4s ease-in-out infinite}
.nkpdf-robot .rb-bs{transform-box:fill-box;transform-origin:30% 10%;animation:nkpdfBrazo 1.4s ease-in-out .7s infinite reverse}
.nkpdf-robot .rb-boca{transform-box:fill-box;transform-origin:center;animation:nkpdfHabla 1.1s ease-in-out infinite}
@keyframes nkpdfFlota{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-9px) rotate(2deg)}}
@keyframes nkpdfParp{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes nkpdfBrazo{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(14deg)}}
@keyframes nkpdfHabla{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.5)}}
.nkpdf-globo{position:relative;background:#fff;border:2px solid #c4b5fd;border-radius:16px;padding:11px 14px;font-size:.86rem;line-height:1.35;color:#334155;font-weight:600;box-shadow:0 8px 22px rgba(124,58,237,.14);min-height:62px;display:flex;align-items:center;animation:nkpdfIn .35s ease both}
.nkpdf-globo:before{content:"";position:absolute;top:-9px;left:50%;margin-left:-8px;width:14px;height:14px;background:#fff;border-left:2px solid #c4b5fd;border-top:2px solid #c4b5fd;transform:rotate(45deg)}
.nkpdf-peso{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:999px;font-size:.74rem;font-weight:800;background:#ede9fe;color:#6d28d9}
.nkpdf-peso.p2{background:#fef3c7;color:#b45309}.nkpdf-peso.p3{background:#ffe4e6;color:#be123c}
.nkpdf-barra{width:100%;height:14px;border-radius:999px;background:#e2e8f0;overflow:hidden;box-shadow:inset 0 1px 3px rgba(15,23,42,.18)}
.nkpdf-barra b{display:block;height:100%;width:6%;border-radius:999px;background:linear-gradient(90deg,#38bdf8,#a855f7,#38bdf8);background-size:200% 100%;animation:nkpdfBarra 1.2s linear infinite;transition:width .35s ease}
@keyframes nkpdfBarra{to{background-position:-200% 0}}
.nkpdf-stat{font-size:.76rem;color:#64748b;font-weight:700;font-variant-numeric:tabular-nums}
.nkpdf-toast{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:7;display:flex;gap:10px;align-items:center;padding:9px 14px;border-radius:12px;background:#0f172a;color:#fff;font-size:.8rem;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.35);animation:nkpdfIn .3s ease both;max-width:92%}
.nkpdf-toast button{background:linear-gradient(135deg,#7e22ce,#a855f7);border:0;color:#fff;border-radius:8px;padding:5px 11px;font:inherit;cursor:pointer}
.nkpdf-toast .z{background:transparent;color:#94a3b8;padding:5px 6px}
.nkpdf-panel{position:absolute;top:0;right:0;bottom:0;width:min(320px,86%);z-index:6;display:flex;flex-direction:column;background:#0f172a;color:#e2e8f0;box-shadow:-12px 0 30px rgba(0,0,0,.4);transform:translateX(105%);transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.nkpdf-panel.on{transform:none}
.nkpdf-panel h4{margin:0;padding:12px 14px;font-size:.85rem;font-weight:800;border-bottom:1px solid rgba(255,255,255,.1);display:flex;justify-content:space-between;align-items:center}
.nkpdf-panel h4 button{background:none;border:0;color:#94a3b8;font-size:1.1rem;cursor:pointer}
.nkpdf-bar button:disabled{opacity:.35;cursor:default}.nkpdf-aviso{position:absolute;left:50%;bottom:18px;transform:translateX(-50%) translateY(10px);background:rgba(15,23,42,.92);color:#fff;padding:7px 14px;border-radius:999px;font-size:.78rem;font-weight:700;opacity:0;pointer-events:none;transition:.2s;z-index:30}.nkpdf-aviso.on{opacity:1;transform:translateX(-50%)}
.nkpdf-atajos{position:absolute;inset:0;background:rgba(2,6,23,.55);display:flex;align-items:center;justify-content:center;z-index:40}.nkpdf-atajos>div{background:#0f172a;color:#e2e8f0;border-radius:14px;padding:14px 18px;width:min(420px,92%);max-height:88%;overflow:auto;box-shadow:0 20px 50px rgba(0,0,0,.5)}.nkpdf-atajos h4{display:flex;justify-content:space-between;margin:0 0 8px;font-size:.95rem}.nkpdf-atajos h4 button{background:none;border:0;color:#94a3b8;cursor:pointer}.nkpdf-atajos p{display:flex;gap:10px;align-items:center;margin:5px 0;font-size:.8rem}.nkpdf-atajos kbd{min-width:104px;text-align:center;background:#1e293b;border:1px solid #334155;border-radius:6px;padding:2px 7px;font:700 .72rem monospace;color:#c4b5fd}
.nkpdf-lista{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
.nkpdf-vacio{color:#94a3b8;font-size:.8rem;line-height:1.5;padding:14px 6px;text-align:center}
.nkpdf-item{border-radius:10px;padding:9px 10px;background:rgba(255,255,255,.06);border-left:4px solid var(--c);cursor:pointer;transition:background .15s,transform .15s}
.nkpdf-item:hover{background:rgba(255,255,255,.12);transform:translateX(-2px)}
.nkpdf-item small{display:flex;justify-content:space-between;align-items:center;color:#a5b4fc;font-weight:800;font-size:.68rem;margin-bottom:3px}
.nkpdf-item p{margin:0;font-size:.78rem;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.nkpdf-item button{background:none;border:0;color:#94a3b8;cursor:pointer;font-size:.9rem}
.nkpdf-item button:hover{color:#f87171}
#nika-inline-viewer-container:fullscreen{width:100vw!important;height:100vh!important;margin:0!important;border-radius:0!important;background:#fff}
#nika-inline-viewer-container.nkpdf-teatro{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;margin:0!important;border:0!important;border-radius:0!important;z-index:2147482000!important;display:flex!important;flex-direction:column;background:#0f172a}
#nika-inline-viewer-container.nkpdf-teatro #nika-inline-frame-wrapper{flex:1 1 auto;height:auto!important;min-height:0!important;max-height:none!important}
html.nkpdf-sin-scroll,html.nkpdf-sin-scroll body{overflow:hidden!important}
.nkpdf-scroll.doble{display:grid;grid-template-columns:repeat(2,max-content);justify-content:safe center;column-gap:14px;align-content:start;align-items:start}
.nkpdf-scroll.doble .nk-pg{margin:0 0 14px}
.nkpdf-scroll.doble.tapa .nk-pg[data-p="1"]{grid-column:2}
.nkpdf-pomo{gap:7px!important;padding:3px 4px 3px 11px!important}
.nkpdf-pomo .mp-d{width:9px;height:9px;border-radius:50%;background:#a855f7;box-shadow:0 0 8px #a855f7;flex:none}
.nkpdf-pomo.descanso .mp-d{background:#34d399;box-shadow:0 0 8px #34d399}.nkpdf-pomo.pausa .mp-d{background:#94a3b8;box-shadow:none}
.nkpdf-pomo .mp-t{font-variant-numeric:tabular-nums;font-size:.95rem;font-weight:800;color:#fff;letter-spacing:.02em}
.nkpdf-pomo .mp-f{font-size:.6rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#a5b4fc;white-space:nowrap}
.nkpdf-pomo.descanso .mp-f{color:#6ee7b7}
.nkpdf-pomo .mp-m{font-size:.64rem;font-weight:800;color:#fcd34d;white-space:nowrap;padding-left:7px;border-left:1px solid rgba(255,255,255,.18)}.nkpdf-pomo .mp-m.ok{color:#6ee7b7}.nkpdf-pomo .mp-m:empty{display:none}
.nkpdf-bar .nkpdf-pomo .mp-pp{width:28px;height:28px;padding:0;justify-content:center;border-radius:50%;background:rgba(168,85,247,.4);color:#fff}
.nkpdf-bar .nkpdf-pomo .mp-pp:hover{background:#a855f7}
.nkpdf-b-compacta .mp-f,.nkpdf-b-minima .mp-f,.nkpdf-b-minima .mp-m{display:none}
.nkpdf-favs{gap:5px}
.nkpdf-mas{display:inline-grid!important;place-items:center;font-size:.9rem;font-weight:800;line-height:1;color:#e2e8f0;border:2px dashed rgba(255,255,255,.5)!important;background:transparent!important}
.nkpdf-mas:hover{background:rgba(255,255,255,.18)!important;border-style:solid!important}
.nkpdf-paleta{position:absolute;z-index:40;width:292px;max-width:calc(100% - 16px);padding:14px;border-radius:18px;color:#e2e8f0;background:linear-gradient(150deg,#0b1535,#1e1b4b 60%,#312e81);border:1px solid rgba(168,85,247,.55);box-shadow:0 22px 46px rgba(2,6,23,.65);animation:nkEtaPop .3s cubic-bezier(.34,1.4,.64,1);font-weight:600}
.nkpdf-paleta h5{margin:0 0 4px;font-size:.92rem;font-weight:800;color:#fff}
.nkpdf-paleta p{margin:0 0 10px;font-size:.72rem;line-height:1.35;color:#a5b4fc}
.pl-slots{display:flex;gap:7px;margin-bottom:12px}
.pl-s{flex:1;height:34px;border-radius:11px;border:2px solid rgba(255,255,255,.28);cursor:pointer;font:inherit;font-weight:800;font-size:.78rem;color:rgba(15,23,42,.75);transition:transform .2s,border-color .2s,box-shadow .2s}
.pl-s:hover{transform:translateY(-2px)}.pl-s.on{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.28),0 8px 14px -6px rgba(0,0,0,.6);transform:translateY(-2px) scale(1.06)}
.pl-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}
.pl-c{aspect-ratio:1;border-radius:10px;border:2px solid transparent;cursor:pointer;transition:transform .18s cubic-bezier(.34,1.6,.64,1),border-color .18s;padding:0}
.pl-c:hover{transform:scale(1.22);border-color:#fff;z-index:1;position:relative}
.nkpdf-paleta{overflow:auto}
.pl-mix{margin-top:12px;padding:10px;border-radius:13px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}
.pl-mix label{display:grid;grid-template-columns:70px 1fr 40px;align-items:center;gap:8px;margin-bottom:6px;font-size:.74rem;cursor:pointer}
.pl-mix input[type=range]{width:100%;accent-color:#a855f7;height:4px;padding:0}.pl-mix b{text-align:right;color:#c4b5fd;font-size:.72rem}
.pl-prev{margin-top:8px;padding:10px;border-radius:10px;background:#fff;color:#0f172a;font-size:.78rem;font-weight:700}.pl-prev span{padding:2px 5px;border-radius:2px;mix-blend-mode:multiply;opacity:.62}
.nkpdf-lim .papelera{margin:0 0 12px;padding:10px 12px;border-radius:13px;background:rgba(34,197,94,.12);border:1px solid rgba(74,222,128,.4)}
.nkpdf-lim .papelera h6{margin:0 0 6px;font-size:.8rem;color:#bbf7d0;font-weight:800}
.nkpdf-lim .papelera .fila{display:flex;align-items:center;gap:8px;padding:5px 0;font-size:.76rem}.nkpdf-lim .papelera .fila span{flex:1}
.nkpdf-lim .papelera .fila button{border:0;border-radius:9px;padding:6px 10px;font:inherit;font-weight:800;font-size:.74rem;cursor:pointer;color:#04210f;background:linear-gradient(90deg,#4ade80,#22d3ee)}
.pl-gotero{width:100%;margin-top:10px;border:1px dashed rgba(255,255,255,.4);background:transparent;color:#e2e8f0;border-radius:10px;padding:8px;font:inherit;font-weight:800;font-size:.76rem;cursor:pointer}.pl-gotero:hover{background:rgba(255,255,255,.12)}
.pl-guardar{margin-top:10px;font-size:.74rem;font-weight:700}.pl-guardar .pl-slots{margin:6px 0 0}.pl-guardar .pl-s{height:28px}.pl-guardar em{display:block;margin-top:5px;font-style:normal;color:#86efac}
.nkpdf-gotero{position:absolute;z-index:39;cursor:crosshair;display:flex;justify-content:center;align-items:flex-start;touch-action:none}
.nkpdf-gotero div{margin-top:10px;padding:8px 12px;border-radius:999px;background:#1e1b4b;color:#fff;font-size:.78rem;font-weight:800;box-shadow:0 10px 24px rgba(0,0,0,.45);cursor:default}
.nkpdf-gotero button{margin-left:8px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;border-radius:999px;padding:3px 10px;font:inherit;font-size:.72rem;cursor:pointer}
.pl-pie{display:flex;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap;font-size:.74rem}
.pl-pie label{display:flex;align-items:center;gap:6px;margin-right:auto;cursor:pointer}.pl-pie input[type=color]{width:34px;height:26px;padding:0;border:0;border-radius:8px;background:none;cursor:pointer}
.pl-pie button{border:1px solid rgba(255,255,255,.25);background:transparent;color:#e2e8f0;border-radius:9px;padding:6px 10px;font:inherit;font-weight:700;font-size:.74rem;cursor:pointer}.pl-pie button:hover{background:rgba(255,255,255,.12)}
.pl-pie .pl-ok{border:0;background:linear-gradient(135deg,#7e22ce,#a855f7);color:#fff}
.nkpdf-tip{position:absolute;z-index:60;width:max-content;max-width:min(300px,calc(100% - 16px));padding:11px 13px;border-radius:14px;color:#e2e8f0;font-weight:600;font-size:.76rem;line-height:1.4;pointer-events:none;background:linear-gradient(150deg,#0b1535,#1e1b4b 70%);border:1px solid rgba(168,85,247,.55);box-shadow:0 16px 34px rgba(2,6,23,.6);opacity:0;transform:translateY(-6px) scale(.97);transition:opacity .16s,transform .2s cubic-bezier(.34,1.4,.64,1)}
.nkpdf-tip.on{opacity:1;transform:none}
.nkpdf-tip b{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:3px;font-size:.84rem;font-weight:800;color:#fff}
.nkpdf-tip kbd{padding:1px 6px;border-radius:6px;font:inherit;font-size:.68rem;font-weight:800;background:rgba(255,255,255,.14);color:#a5f3fc}
.nkpdf-tip .rec{padding:1px 8px;border-radius:999px;font-size:.64rem;font-weight:800;background:linear-gradient(90deg,#22c55e,#06b6d4);color:#04210f}
.nkpdf-tip i{display:block;margin-top:6px;font-style:normal;font-size:.7rem;color:#a5b4fc}
.nkpdf-lim{position:absolute;inset:0;z-index:70;display:grid;place-items:center;padding:14px;background:rgba(2,6,23,.58);backdrop-filter:blur(4px);animation:nkEtaPop .25s ease}
.nkpdf-lim>div{width:min(430px,100%);max-height:100%;overflow:auto;padding:20px;border-radius:20px;color:#e2e8f0;background:linear-gradient(150deg,#0b1535,#1e1b4b 65%,#312e81);border:1px solid rgba(168,85,247,.55);box-shadow:0 26px 54px rgba(2,6,23,.7);font-weight:600;font-size:.82rem}
.nkpdf-lim h4{margin:0 0 4px;font-size:1.05rem;font-weight:800;color:#fff}.nkpdf-lim .sub{margin:0 0 14px;color:#a5b4fc;font-size:.76rem}
.nkpdf-lim .op{display:flex;align-items:center;gap:8px;padding:9px 11px;margin-bottom:7px;border-radius:12px;border:1px solid rgba(255,255,255,.14);cursor:pointer;transition:background .2s,border-color .2s}.nkpdf-lim .op:hover{background:rgba(255,255,255,.07)}.nkpdf-lim .op.on{border-color:#a855f7;background:rgba(168,85,247,.16)}
.nkpdf-lim input[type=number]{width:62px;padding:5px;border-radius:8px;border:0;font:inherit;font-weight:800;text-align:center;color:#0f172a}
.nkpdf-lim .cols{display:flex;gap:7px;flex-wrap:wrap;margin:6px 0 4px}.nkpdf-lim .cols button{width:28px;height:28px;border-radius:50%;border:2px solid rgba(255,255,255,.3);cursor:pointer;padding:0;transition:transform .18s}.nkpdf-lim .cols button.off{opacity:.3;transform:scale(.8)}
.nkpdf-lim .tipos{display:flex;gap:14px;flex-wrap:wrap;margin:8px 0}.nkpdf-lim label.ck{display:flex;align-items:center;gap:6px;cursor:pointer}
.nkpdf-lim .cuenta{margin:12px 0;padding:11px 13px;border-radius:13px;font-weight:800;background:rgba(14,165,233,.14);border:1px solid rgba(56,189,248,.4);color:#bae6fd}
.nkpdf-lim .cuenta.cero{background:rgba(148,163,184,.14);border-color:rgba(148,163,184,.35);color:#cbd5e1}
.nkpdf-lim .peligro{margin:10px 0;padding:12px 13px;border-radius:13px;background:rgba(239,68,68,.15);border:1px solid rgba(248,113,113,.5);color:#fecaca;line-height:1.45}
.nkpdf-lim input[type=text]{width:100%;box-sizing:border-box;margin-top:8px;padding:10px;border-radius:10px;border:2px solid rgba(248,113,113,.5);background:rgba(15,23,42,.6);color:#fff;font:inherit;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.nkpdf-lim .acc{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
.nkpdf-lim .acc button{border:1px solid rgba(255,255,255,.22);background:transparent;color:#e2e8f0;border-radius:11px;padding:9px 14px;font:inherit;font-weight:800;font-size:.8rem;cursor:pointer;transition:transform .2s,opacity .2s}.nkpdf-lim .acc button:hover:not(:disabled){transform:translateY(-1px)}
.nkpdf-lim .acc .go{border:0;color:#fff;background:linear-gradient(135deg,#0284c7,#6366f1 60%,#a855f7)}.nkpdf-lim .acc .del{border:0;color:#fff;background:linear-gradient(135deg,#dc2626,#ef4444)}.nkpdf-lim .acc button:disabled{opacity:.4;cursor:not-allowed}
.nkpdf-var{padding:6px 3px!important;margin-left:-5px;font-size:.6rem;opacity:.7;border-radius:0 9px 9px 0!important}.nkpdf-var:hover{opacity:1}
.nkpdf.m-mano .nkpdf-scroll{cursor:grab;touch-action:none}.nkpdf.m-mano .nkpdf-scroll.arr{cursor:grabbing}.nkpdf.m-mano .nk-tx,.nkpdf.m-forma .nk-tx,.nkpdf.m-sello .nk-tx{user-select:none;-webkit-user-select:none}
.nkpdf.m-forma .nkpdf-scroll{cursor:crosshair;touch-action:none}.nkpdf.m-sello .nkpdf-scroll{cursor:copy}.nkpdf.m-forma .nkpdf-tam,.nkpdf.m-sello .nkpdf-tam{display:flex}
.nk-hl .nk-hl-t{position:absolute;inset:0;mix-blend-mode:multiply;opacity:.62;pointer-events:none}.nk-hl .nk-hl-t i{mix-blend-mode:normal;opacity:1}
.nk-hl svg.nk-sh{mix-blend-mode:normal;opacity:.92}.nk-live-f{opacity:.92;mix-blend-mode:normal}.nk-hl i.nk-ln{mix-blend-mode:normal;opacity:.9;border-radius:2px}
/* barra compacta (dos filas con textos) y mínima (solo íconos) */
.nkpdf-b-compacta .nkpdf-bar{gap:4px 6px;padding:4px 8px;font-size:.76rem}
.nkpdf-b-minima .nkpdf-bar{gap:4px 6px;padding:4px 8px;font-size:.72rem}
.nkpdf-b-compacta .nkpdf-grupo,.nkpdf-b-minima .nkpdf-grupo{padding:2px;border-radius:10px;gap:1px}
.nkpdf-b-compacta .nkpdf-bar button,.nkpdf-b-minima .nkpdf-bar button{padding:4px 6px;gap:4px;border-radius:8px}
.nkpdf-b-compacta .nkpdf-bar svg,.nkpdf-b-minima .nkpdf-bar svg{width:15px;height:15px}
.nkpdf-b-compacta .nkpdf-bar input,.nkpdf-b-minima .nkpdf-bar input{padding:3px;width:38px}
.nkpdf-b-compacta .nkpdf-hint,.nkpdf-b-minima .nkpdf-hint{display:none}
.nkpdf-b-compacta .nkpdf-prog{min-width:100px}.nkpdf-b-compacta .nkpdf-col,.nkpdf-b-minima .nkpdf-col{width:18px;height:18px}
.nkpdf-b-compacta .nkpdf-tam,.nkpdf-b-minima .nkpdf-tam{padding:2px 6px}
.nkpdf-b-minima .nkpdf-txt,.nkpdf-b-minima .nk-eta-ful{display:none}.nkpdf-b-minima .nkpdf-prog{min-width:80px}
.nkpdf-b-minima .nkpdf-bar button.nkpdf-eta{padding:3px 8px}
/* ocultar la barra: queda una tira fina arriba y vuelve al acercar el mouse */
.nkpdf .nkpdf-borde{display:none;position:absolute;left:0;right:0;top:0;height:10px;z-index:31;cursor:pointer;background:linear-gradient(90deg,#38bdf8,#a855f7,#ec4899);opacity:.75;box-shadow:0 0 12px rgba(168,85,247,.7);transition:height .2s}
.nkpdf .nkpdf-mostrar{display:none;position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:29;border:0;border-radius:999px;padding:5px 14px;font:inherit;font-weight:800;font-size:.72rem;cursor:pointer;color:#fff;background:linear-gradient(135deg,#7e22ce,#a855f7 60%,#6366f1);box-shadow:0 8px 18px rgba(88,28,135,.5);opacity:.88}
.nkpdf-oculta .nkpdf-borde{display:block}.nkpdf-oculta:not(.nkpdf-revela) .nkpdf-mostrar{display:block}.nkpdf-oculta .nkpdf-borde:hover{height:14px}
.nkpdf-oculta .nkpdf-bar{position:absolute;left:0;right:0;top:0;z-index:32;transform:translateY(-102%);transition:transform .3s cubic-bezier(.22,1,.36,1);box-shadow:0 14px 28px rgba(2,6,23,.55)}
.nkpdf-oculta.nkpdf-revela .nkpdf-bar{transform:none}.nkpdf-oculta.nkpdf-revela .nkpdf-borde{opacity:0}
/* preferencias */
.nkpdf-pref{position:absolute;z-index:45;width:330px;max-width:calc(100% - 16px);overflow:auto;padding:16px;border-radius:18px;color:#e2e8f0;background:linear-gradient(150deg,#0b1535,#1e1b4b 60%,#312e81);border:1px solid rgba(168,85,247,.55);box-shadow:0 22px 46px rgba(2,6,23,.65);animation:nkEtaPop .3s cubic-bezier(.34,1.4,.64,1);font-weight:600}
.nkpdf-pref h5{margin:0 0 4px;font-size:.95rem;font-weight:800;color:#fff}.nkpdf-pref p{margin:0 0 10px;font-size:.72rem;color:#a5b4fc}
.pf-t{margin:12px 0 6px;font-size:.7rem;text-transform:uppercase;letter-spacing:.08em;font-weight:800;color:#c4b5fd}
.pf-seg{display:flex;gap:4px;padding:3px;border-radius:12px;background:rgba(255,255,255,.08)}.pf-o{flex:1;border:0;border-radius:9px;padding:7px 4px;font:inherit;font-weight:800;font-size:.74rem;cursor:pointer;color:#cbd5e1;background:transparent;transition:background .2s,color .2s,transform .15s}
.pf-o:hover{background:rgba(255,255,255,.12)}.pf-o.on{color:#fff;background:linear-gradient(135deg,#7e22ce,#a855f7 60%,#6366f1);box-shadow:0 6px 12px rgba(168,85,247,.5)}
.pf-n{display:block;margin-top:6px;font-size:.68rem;color:#94a3b8;font-weight:600;line-height:1.35}
.pf-s{display:flex;align-items:center;gap:12px;margin-top:12px;padding:10px 12px;border-radius:13px;background:rgba(255,255,255,.06);cursor:pointer}.pf-s span{flex:1;font-size:.78rem}.pf-s small{display:block;margin-top:2px;font-size:.68rem;color:#94a3b8;font-weight:600;line-height:1.35}
.pf-s input{position:absolute;opacity:0;pointer-events:none}.pf-s i{flex:0 0 auto;position:relative;width:40px;height:22px;border-radius:99px;background:rgba(148,163,184,.5);transition:background .25s}.pf-s i::after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.pf-s input:checked+i{background:linear-gradient(135deg,#22c55e,#06b6d4)}.pf-s input:checked+i::after{transform:translateX(18px)}
.pf-pie{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}.pf-pie button{border:1px solid rgba(255,255,255,.25);background:transparent;color:#e2e8f0;border-radius:10px;padding:7px 12px;font:inherit;font-weight:800;font-size:.76rem;cursor:pointer}.pf-pie .pf-ok{border:0;color:#fff;background:linear-gradient(135deg,#7e22ce,#a855f7)}
/* menú de variantes y barra vertical */
.nkpdf-fly{position:absolute;z-index:50;min-width:210px;padding:6px;border-radius:14px;color:#e2e8f0;background:rgba(17,24,39,.97);border:1px solid rgba(168,85,247,.45);box-shadow:0 18px 38px rgba(2,6,23,.6);animation:nkEtaPop .22s cubic-bezier(.34,1.4,.64,1);backdrop-filter:blur(8px)}
.nkpdf-fly button{display:flex;align-items:center;gap:10px;width:100%;border:0;background:transparent;color:inherit;border-radius:9px;padding:8px 10px;font:inherit;font-weight:700;font-size:.8rem;cursor:pointer;text-align:left;transition:background .15s}
.nkpdf-fly button:hover{background:rgba(168,85,247,.22)}.nkpdf-fly .fi{width:22px;text-align:center;font-size:1rem}.nkpdf-fly .ft{flex:1}.nkpdf-fly .fk{color:#67e8f9;font-weight:800}
.nkpdf-tampop{display:flex;align-items:center;gap:8px;min-width:0;padding:10px 12px}.nkpdf-tampop b{font-size:.76rem;color:#c4b5fd}.nkpdf-tampop input[type=range]{width:110px;accent-color:#a855f7}
.nkpdf-tampop input[type=number]{width:52px;border:0;border-radius:8px;padding:4px;text-align:center;font:inherit;font-weight:800;color:#0f172a}.nkpdf-tampop em{font-style:normal;font-size:.7rem;color:#a5b4fc}
.nkpdf-rail{position:absolute;z-index:26;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 5px 8px;border-radius:16px;overflow:auto;scrollbar-width:none;background:rgba(15,23,42,.95);border:1px solid rgba(168,85,247,.5);box-shadow:0 16px 34px rgba(2,6,23,.55);backdrop-filter:blur(8px);color:#e2e8f0;user-select:none;animation:nkEtaPop .3s ease}
.nkpdf-rail::-webkit-scrollbar{display:none}
.rl-grip{width:28px;height:6px;border-radius:6px;background:rgba(255,255,255,.3);cursor:grab;margin:2px 0 5px;flex:0 0 auto;touch-action:none}.rl-grip:hover{background:rgba(255,255,255,.5)}.rl-grip:active{cursor:grabbing}
.rl-b{position:relative;flex:0 0 auto;width:38px;height:38px;border:0;border-radius:11px;background:transparent;color:#cbd5e1;display:grid;place-items:center;cursor:pointer;transition:background .18s,transform .15s,box-shadow .18s,color .18s;font:inherit;padding:0}
.rl-b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.rl-b:hover:not(:disabled){background:rgba(255,255,255,.14);color:#fff;transform:translateX(2px)}.rl-b:disabled{opacity:.35;cursor:default}
.rl-b.on{color:#fff;background:linear-gradient(135deg,#7e22ce,#a855f7 60%,#6366f1);box-shadow:0 6px 14px rgba(168,85,247,.55)}.rl-e{font-size:1.05rem;line-height:1}
.rl-tri{position:absolute;right:3px;bottom:3px;width:0;height:0;border:3.5px solid transparent;border-right-color:currentColor;border-bottom-color:currentColor;opacity:.75}
.rl-sep{width:26px;height:1px;background:rgba(255,255,255,.16);margin:4px 0;flex:0 0 auto}
.rl-color span{width:22px;height:22px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 2px rgba(255,255,255,.2)}.rl-n{position:absolute;left:0;right:0;bottom:1px;font-style:normal;font-size:.56rem;font-weight:800;color:#a5b4fc;text-align:center}
.nkpdf-con-rail .nkpdf-g-herr{display:none!important}
@media (max-width:760px){.nkpdf-rail{padding:4px 3px 6px}.rl-b{width:34px;height:34px}}
@media (prefers-reduced-motion:reduce){.nkpdf-rail,.nkpdf-fly,.nkpdf-pref,.nkpdf-oculta .nkpdf-bar{animation:none!important;transition:none!important}}
/* pulido: el cambio de tamaño de la barra es suave, el ícono activo de la barra vertical rebota y los menús entran uno por uno */
.nkpdf-bar{transition:padding .25s ease,gap .25s ease}.nkpdf-grupo{transition:padding .25s ease,gap .25s ease,border-radius .25s ease}
.nkpdf-bar button{transition:background .18s,transform .18s,color .18s,box-shadow .18s,padding .25s ease,gap .25s ease,font-size .25s ease}
.nkpdf-bar svg{transition:width .25s ease,height .25s ease}
.rl-b.on svg,.rl-b.on .rl-e{animation:nkpdfPop .38s cubic-bezier(.34,1.56,.64,1)}
.nkpdf-fly button{animation:flyItem .3s cubic-bezier(.22,1,.36,1) both;animation-delay:calc(var(--i,0) * 40ms)}
@keyframes flyItem{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.nkpdf-fly button,.rl-b.on svg,.rl-b.on .rl-e{animation:none!important}.nkpdf-bar,.nkpdf-grupo,.nkpdf-bar button,.nkpdf-bar svg{transition:none!important}}
.nkpdf-bar button.nkpdf-eta{gap:6px;padding:5px 11px;border-radius:999px;background:rgba(34,211,238,.14);border:1px solid rgba(34,211,238,.4);color:#a5f3fc;font-weight:800;position:relative;overflow:hidden}
.nkpdf-bar button.nkpdf-eta:hover{background:rgba(34,211,238,.26);color:#fff}
.nkpdf-eta .nk-eta-ic{display:inline-block;animation:nkEtaLat 2.6s ease-in-out infinite}
@keyframes nkEtaLat{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.2) rotate(-10deg)}}
.nkpdf-eta.calc .nk-eta-num{background:linear-gradient(90deg,rgba(255,255,255,.25),rgba(255,255,255,.9),rgba(255,255,255,.25)) 0/120px 100% no-repeat;-webkit-background-clip:text;background-clip:text;color:transparent;animation:nkTlShimmer 1.3s linear infinite}
.nkpdf-eta.menos1h{border-color:rgba(74,222,128,.6)!important;color:#bbf7d0!important;background:rgba(34,197,94,.18)!important;box-shadow:0 0 14px rgba(74,222,128,.45)}
.nkpdf-eta.listo{border-color:rgba(74,222,128,.7)!important;color:#bbf7d0!important;background:rgba(34,197,94,.22)!important}
.nkpdf-etapop{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:8px;width:min(310px,90vw);padding:14px;border-radius:16px;background:linear-gradient(150deg,#0b1535,#1e1b4b 60%,#312e81);border:1px solid rgba(168,85,247,.5);box-shadow:0 18px 40px rgba(2,6,23,.6);color:#e2e8f0;font-weight:600;font-size:.78rem;z-index:20;animation:nkEtaPop .32s cubic-bezier(.34,1.4,.64,1);cursor:default}
@keyframes nkEtaPop{from{opacity:0;transform:translateX(-50%) translateY(-8px) scale(.94)}to{opacity:1;transform:translateX(-50%)}}
.nkpdf-progw{position:relative;display:flex}.nkpdf-prog[data-accion]{cursor:pointer;border-radius:10px;padding:3px 6px}.nkpdf-prog[data-accion]:hover{background:rgba(255,255,255,.1)}
.nkpdf-pendpop{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:8px;width:min(330px,90vw);padding:14px;border-radius:16px;background:linear-gradient(150deg,#0b1535,#1e1b4b 60%,#312e81);border:1px solid rgba(168,85,247,.5);box-shadow:0 18px 40px rgba(2,6,23,.6);color:#e2e8f0;font-weight:600;font-size:.78rem;z-index:20;cursor:default}
.nkpdf-pendpop h5{margin:0 0 6px;font-size:.95rem;font-weight:800;color:#fff}.nkpdf-pendpop .n{color:#a5b4fc;font-size:.7rem;line-height:1.35;margin-bottom:10px}
.nkpdf-pendpop .ir{width:100%;padding:8px;border:0;border-radius:10px;background:linear-gradient(90deg,#38bdf8,#a855f7);color:#fff;font:inherit;font-weight:800;cursor:pointer;margin-bottom:10px}
.nkpdf-pendpop .ch{display:flex;flex-wrap:wrap;gap:6px;max-height:160px;overflow:auto}.nkpdf-pendpop .ch button{padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#e2e8f0;font:inherit;cursor:pointer}.nkpdf-pendpop .ch button:hover{background:#a855f7;border-color:#a855f7}
.nkpdf-etapop h5{margin:0 0 8px;font-size:.95rem;font-weight:800;color:#fff}
.nkpdf-etapop .f{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.nkpdf-etapop .f b{color:#a5f3fc;text-align:right}
.nkpdf-etapop .n{margin-top:8px;color:#a5b4fc;font-size:.7rem;line-height:1.35}
.nkpdf-etapop .mb{height:6px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden;margin-top:6px}.nkpdf-etapop .mb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#22d3ee,#a855f7);transition:width .7s cubic-bezier(.22,1,.36,1)}
@media (max-width:760px){.nkpdf-bar{gap:6px;padding:6px 8px}.nkpdf-txt{display:none}.nkpdf-prog{min-width:90px}.nkpdf-hint{display:none}.nkpdf-eta .nk-eta-ful{display:none}}
@media (prefers-reduced-motion:reduce){.nkpdf-eta .nk-eta-ic,.nkpdf-eta.calc .nk-eta-num,.nkpdf-etapop{animation:none!important}}
@media (prefers-reduced-motion:reduce){.nkpdf *{animation:none!important;transition:none!important}.nkpdf-pop,.nkpdf-toast{animation:none!important}}`;
    document.head.appendChild(st);
  }

  // ---------- persistencia (Supabase con RLS; sin sesión, localStorage) ----------
  async function usuarioId() {
    try { const c = cliente(); if (!c || !c.auth) return null; const { data } = await c.auth.getSession(); return (data && data.session && data.session.user && data.session.user.id) || null; } catch (_) { return null; }
  }
  const lsKey = (k, f) => `nika_pdf_${k}_${f}`;
  const lsGet = (k, f, def) => { try { const v = localStorage.getItem(lsKey(k, f)); return v ? JSON.parse(v) : def; } catch (_) { return def; } };
  const lsSet = (k, f, v) => { try { localStorage.setItem(lsKey(k, f), JSON.stringify(v)); } catch (_) {} };

  // ---- lo que se marca sin señal queda en el dispositivo (clave nika_pdf_hl_/hldel_/prog_) y js/estudio/pdfSync.js lo sube al volver la conexión
  const lsDel = (k, f) => { try { localStorage.removeItem(lsKey(k, f)); } catch (_) {} };
  const sinRed = (e) => !navigator.onLine || /failed to fetch|networkerror|network request failed|load failed/i.test(String((e && e.message) || ''));
  function marcarPend() {
    try { localStorage.setItem('nika_pdf_sync_pend', '1'); } catch (_) {}
    if (S && !S.avisoOffline && !navigator.onLine) { S.avisoOffline = true; toast('Sin conexión: lo que marques se guarda en tu dispositivo y se sube solo cuando vuelva internet'); }
    if (window.NikaPdfSync) setTimeout(() => window.NikaPdfSync.sincronizar(), 1200);
  }
  // une lo guardado en el dispositivo con lo de la cuenta: páginas leídas de ambos lados; gana la última página más reciente
  function unirProg(rem, loc) {
    if (!loc) return rem; if (!rem) return loc;
    const leidas = Array.from(new Set([].concat(rem.leidas || [], loc.leidas || []))).sort((a, b) => a - b);
    const ultima = (loc.t || 0) > (Date.parse(rem.updated_at) || 0) ? loc.ultima_pagina : rem.ultima_pagina;
    return { ultima_pagina: ultima, total_paginas: loc.total_paginas || rem.total_paginas, leidas };
  }

  // copia local de lo que hay en la cuenta (nika_pdf_rc_<id>): así el PDF descargado muestra tus subrayados aun sin conexión y pdfSync detecta cambios hechos en otros dispositivos
  function copiaRemota(f) { return lsGet('rc', f, null); }
  function guardarCopia() {
    if (!S || !S.uid || S.remoto === false) return;
    lsSet('rc', S.fileId, { t: Date.now(), marcas: S.marcas.filter((x) => !x.local).map((m) => ({ id: m.id, pagina: m.pagina, color: m.color, texto: m.texto, rects: m.rects })), prog: S.prog || null });
  }
  function desdeCopia(fileId, locales, borrados) {
    const cp = copiaRemota(fileId); if (!cp) return locales;
    const firmas = new Set(locales.map((l) => l.pagina + '|' + JSON.stringify(l.rects)));
    return (cp.marcas || []).filter((m) => !borrados.includes(m.id) && !firmas.has(m.pagina + '|' + JSON.stringify(m.rects))).concat(locales);
  }
  async function cargarMarcas(fileId) {
    const uid = await usuarioId(); S.uid = uid;
    const locales = lsGet('hl', fileId, []), borrados = lsGet('hldel', fileId, []), progL = lsGet('prog', fileId, null);
    if (!uid) { S.marcas = desdeCopia(fileId, locales, borrados); S.prog = unirProg((copiaRemota(fileId) || {}).prog || null, progL); return; }
    const c = cliente();
    try {
      const [a, b] = await Promise.all([
        c.from('pdf_subrayados').select('id,pagina,color,texto,rects').eq('file_id', fileId).order('created_at'),
        c.from('pdf_progreso').select('ultima_pagina,total_paginas,leidas,updated_at').eq('file_id', fileId).maybeSingle(),
      ]);
      if (a.error) { S.marcas = sinRed(a.error) ? desdeCopia(fileId, locales, borrados) : locales; S.remoto = sinRed(a.error) ? undefined : false; }   // sin señal se sigue intentando con la cuenta; si la tabla no existe, queda todo local
      else {
        S.remoto = true;
        const firmas = new Set((a.data || []).map((m) => m.pagina + '|' + JSON.stringify(m.rects)));
        S.marcas = (a.data || []).filter((m) => !borrados.includes(m.id)).map((m) => ({ id: m.id, pagina: m.pagina, color: m.color, texto: m.texto, rects: m.rects }))
          .concat(locales.filter((l) => !firmas.has(l.pagina + '|' + JSON.stringify(l.rects))));   // las que ya estaban en la cuenta no se muestran dos veces
      }
      S.prog = b.error ? unirProg((copiaRemota(fileId) || {}).prog || null, progL) : unirProg(b.data || null, progL);
      if (!a.error) guardarCopia();
    } catch (_) { S.marcas = desdeCopia(fileId, locales, borrados); S.prog = unirProg((copiaRemota(fileId) || {}).prog || null, progL); }
    if (locales.length || borrados.length || progL) marcarPend();   // había cosas sin subir de una sesión anterior
  }

  async function guardarMarca(m) {
    if (S.uid && S.remoto !== false) {
      try {
        const { data, error } = await cliente().from('pdf_subrayados').insert({ file_id: S.fileId, pagina: m.pagina, color: m.color, texto: m.texto, rects: m.rects }).select('id').single();
        if (!error && data) { m.id = data.id; setTimeout(guardarCopia, 50); return; }
        if (error && error.code === '23514' && !S.avisoColor) { S.avisoColor = true; aviso('Ese color se guardó solo en este dispositivo (falta activar los colores libres en tu cuenta)'); }
      } catch (_) {}
    }
    m.id = m.id || ('l' + Date.now() + Math.random().toString(36).slice(2, 6)); m.local = true;
    lsSet('hl', S.fileId, S.marcas.filter((x) => x.local));
    marcarPend();
  }
  async function borrarMarca(m) {
    if (m.id && !m.local && S.uid) {
      let ok = false;
      try { const r = await cliente().from('pdf_subrayados').delete().eq('id', m.id); ok = !r.error; } catch (_) {}
      if (!ok) { const d = lsGet('hldel', S.fileId, []); if (!d.includes(m.id)) d.push(m.id); lsSet('hldel', S.fileId, d); marcarPend(); }   // sin señal: se borra de la cuenta al volver
    }
    lsSet('hl', S.fileId, S.marcas.filter((x) => x.local && x !== m));
    setTimeout(guardarCopia, 50);
  }

  let _t = null;
  async function persistir(s) {
    if (!s || !s.n) return;
    const p = { ultima_pagina: s.actual, total_paginas: s.n, leidas: Array.from(s.leidas).sort((a, b) => a - b) };
    s.prog = p;
    if (window.NikaPaginas && s.logBase) { const nuevas = p.leidas.filter((n) => !s.logBase.has(n)), quitadas = Array.from(s.logBase).filter((n) => !s.leidas.has(n)); if (nuevas.length || quitadas.length) { window.NikaPaginas.registrar(s.fileId, s.title, nuevas, quitadas); s.logBase = new Set(s.leidas); } }   // qué páginas se leyeron hoy (Estadísticas)
    if (window.NikaTiempo && s.tl) window.NikaTiempo.guardar(s.tl, s.actual, !!s.cerrando);
    const avisar = () => { try { document.dispatchEvent(new CustomEvent('nika-pdf-progreso')); } catch (_) {} };
    if (s.uid && s.remoto !== false) {
      try {
        const r = await cliente().from('pdf_progreso').upsert({ file_id: s.fileId, titulo: s.title, ...p, updated_at: new Date().toISOString() }, { onConflict: 'user_id,file_id' });
        if (!r.error) { lsDel('prog', s.fileId); avisar(); if (s === S) guardarCopia(); return; }
      } catch (_) {}
    }
    lsSet('prog', s.fileId, Object.assign({}, p, { t: Date.now(), titulo: s.title }));   // sin señal: queda en el dispositivo y se sube después
    if (s.uid) { try { localStorage.setItem('nika_pdf_sync_pend', '1'); } catch (_) {} }
    avisar();
  }
  function guardarProgreso() {
    clearTimeout(_t);
    const s = S; _t = setTimeout(() => { if (S === s) persistir(s); }, 1500);
  }
  // cuando pdfSync.js sube lo guardado sin señal, las marcas locales abiertas pasan a tener su id real (así se pueden borrar o deshacer bien)
  window.addEventListener('nika-pdf-sync', (e) => {
    const d = e.detail || {}; if (d.tipo !== 'marcas' || !S || S.fileId !== d.fileId) return;
    d.mapa.forEach((x) => { const m = S.marcas.find((z) => z.id === x.local); if (m) { m.id = x.id; delete m.local; } });
    lsSet('hl', S.fileId, S.marcas.filter((z) => z.local));
  });

  // ---------- render ----------
  const esTrazo = (m) => !!(m.rects && m.rects[0] && (m.rects[0].t === 'p' || m.rects[0].t === 's' || m.rects[0].t === 'g'));   // pincel, formas y sellos
  const f1 = (n) => (+n).toFixed(1);
  // trazado SVG de cada forma (coordenadas guardadas como fracción de la página)
  function dForma(r, W, H) {
    const ax = r.a[0] * W, ay = r.a[1] * H, bx = r.b[0] * W, by = r.b[1] * H, sw = Math.max(1, r.w * W);
    if (r.k === 'linea') return `M${f1(ax)} ${f1(ay)}L${f1(bx)} ${f1(by)}`;
    if (r.k === 'flecha' || r.k === 'flecha2') {
      const ang = Math.atan2(by - ay, bx - ax), L = Math.max(12, sw * 4.5), sp = 0.5;
      const punta = (px, py, an) => `M${f1(px - L * Math.cos(an - sp))} ${f1(py - L * Math.sin(an - sp))}L${f1(px)} ${f1(py)}L${f1(px - L * Math.cos(an + sp))} ${f1(py - L * Math.sin(an + sp))}`;
      return `M${f1(ax)} ${f1(ay)}L${f1(bx)} ${f1(by)}` + punta(bx, by, ang) + (r.k === 'flecha2' ? punta(ax, ay, ang + Math.PI) : '');
    }
    const x0 = Math.min(ax, bx), y0 = Math.min(ay, by), w = Math.abs(bx - ax), h = Math.abs(by - ay);
    if (r.k === 'rect') return `M${f1(x0)} ${f1(y0)}h${f1(w)}v${f1(h)}h${f1(-w)}z`;
    if (r.k === 'circulo') { const rx = Math.max(1, w / 2), ry = Math.max(1, h / 2), cx = x0 + rx, cy = y0 + ry; return `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(2 * rx)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-2 * rx)} 0z`; }
    // nube: arcos hacia afuera a lo largo del perímetro
    const paso = Math.max(14, Math.min(40, Math.min(w, h) / 3)), lados = [[x0, y0, x0 + w, y0], [x0 + w, y0, x0 + w, y0 + h], [x0 + w, y0 + h, x0, y0 + h], [x0, y0 + h, x0, y0]];
    let d = `M${f1(x0)} ${f1(y0)}`;
    lados.forEach(([x1, y1, x2, y2]) => {
      const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / paso)), seg = len / n, rr = seg * 0.62;
      for (let i = 1; i <= n; i++) d += `A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(x1 + (x2 - x1) * i / n)} ${f1(y1 + (y2 - y1) * i / n)}`;
    });
    return d + 'z';
  }
  function dTrazo(pts, W, H) { return pts.map((q, i) => (i ? 'L' : 'M') + (q[0] * W).toFixed(1) + ' ' + (q[1] * H).toFixed(1)).join(' ') + (pts.length === 1 ? ' l0.01 0' : ''); }
  function pintarMarcas(pg) {
    const capa = pg.el.querySelector('.nk-hl'); if (!capa) return;
    capa.innerHTML = '';
    const W = pg.el.offsetWidth || parseFloat(pg.el.style.width) || 1, H = pg.el.offsetHeight || parseFloat(pg.el.style.height) || 1;
    const trazos = [], formas = [];
    // los rectángulos del texto subrayado van juntos en un solo grupo con transparencia: así, donde se pisan entre sí, el color no se vuelve más intenso
    let grupoT = null;
    const gT = () => { if (!grupoT) { grupoT = document.createElement('div'); grupoT.className = 'nk-hl-t'; capa.appendChild(grupoT); } return grupoT; };
    S.marcas.filter((m) => m.pagina === pg.num).forEach((m) => {
      (m.rects || []).forEach((r) => {
        if (r.t === 'p') { trazos.push([m, r]); return; }
        if (r.t === 's' || r.t === 'g') { formas.push([m, r]); return; }
        const i = document.createElement('i');
        if (r.e === 'u' || r.e === 't') {   // subrayado (línea abajo) o tachado (línea al medio)
          i.className = 'nk-ln'; const yy = r.e === 'u' ? r.y + r.h : r.y + r.h / 2;
          i.style.cssText = `left:${r.x * 100}%;top:calc(${yy * 100}% - 1.5px);width:${r.w * 100}%;height:3px;background:${colorDe(m.color)}`;
          capa.appendChild(i); return;
        }
        i.style.cssText = `left:${r.x * 100}%;top:${r.y * 100}%;width:${r.w * 100}%;height:${r.h * 100}%;background:${colorDe(m.color)}`;
        gT().appendChild(i);
      });
    });
    if (formas.length) {
      const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'nk-sh'); sv.setAttribute('width', W); sv.setAttribute('height', H);
      formas.forEach(([m, r]) => {
        if (r.t === 'g') {
          const tx = document.createElementNS('http://www.w3.org/2000/svg', 'text'); tx.setAttribute('x', r.x * W); tx.setAttribute('y', r.y * H); tx.setAttribute('font-size', r.s * W); tx.setAttribute('font-weight', '800');
          tx.setAttribute('fill', colorDe(m.color)); tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('dominant-baseline', 'central'); tx.textContent = r.g; sv.appendChild(tx); return;
        }
        const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pa.setAttribute('d', dForma(r, W, H)); pa.setAttribute('fill', 'none'); pa.setAttribute('stroke', colorDe(m.color)); pa.setAttribute('stroke-width', Math.max(1, r.w * W));
        pa.setAttribute('stroke-linecap', 'round'); pa.setAttribute('stroke-linejoin', 'round'); sv.appendChild(pa);
      });
      capa.appendChild(sv);
    }
    if (trazos.length) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H);
      trazos.forEach(([m, r]) => {
        const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pa.setAttribute('d', dTrazo(r.p, W, H)); pa.setAttribute('fill', 'none'); pa.setAttribute('stroke', colorDe(m.color));
        pa.setAttribute('stroke-width', Math.max(1, r.w * W)); pa.setAttribute('stroke-linecap', 'round'); pa.setAttribute('stroke-linejoin', 'round');
        svg.appendChild(pa);
      });
      capa.appendChild(svg);
    }
  }
  function repintarTodas() { S.pags.forEach((pg) => { if (pg.hecho) pintarMarcas(pg); }); panel(); }

  async function renderizar(pg) {
    if (pg.hecho || pg.cargando || !S) return;
    pg.cargando = true; const tok = S.tok;
    try {
      const page = await S.pdf.getPage(pg.num);
      if (!S || S.tok !== tok) return;
      const vp = page.getViewport({ scale: S.escala });
      pg.el.style.width = vp.width + 'px'; pg.el.style.height = vp.height + 'px';
      // nitidez: se dibuja con la densidad real de la pantalla (hasta 3x) y, si la página es enorme por el zoom, se achica solo lo justo para no pasar el tope de memoria
      let dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (vp.width * vp.height * dpr * dpr > PX_MAX) dpr = Math.max(0.5, Math.sqrt(PX_MAX / (vp.width * vp.height)));
      const cv = pg.el.querySelector('canvas'); cv.width = Math.max(1, Math.floor(vp.width * dpr)); cv.height = Math.max(1, Math.floor(vp.height * dpr));
      pg.tarea = page.render({ canvasContext: cv.getContext('2d'), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null });
      await pg.tarea.promise; pg.tarea = null;
      if (!S || S.tok !== tok) return;
      const tx = pg.el.querySelector('.nk-tx'); tx.innerHTML = ''; tx.style.setProperty('--scale-factor', vp.scale);
      const contenido = await page.getTextContent();
      if (S.tl) S.tl.chars[pg.num] = contenido.items.reduce((a, it) => a + (it.str ? it.str.length : 0), 0);
      await window.pdfjsLib.renderTextLayer({ textContentSource: contenido, container: tx, viewport: vp, textDivs: [] }).promise;
      pg.hecho = true; pintarMarcas(pg); if (window.NikaPdfAnot) window.NikaPdfAnot.pintar(S, pg); if (window.NikaPdfX) window.NikaPdfX.alRenderizar(S, pg); if (window.NikaPdfNav) window.NikaPdfNav.alRenderizar(S, pg); marcarLeida(pg);
    } catch (e) { if (!(e && e.name === 'RenderingCancelledException')) console.warn('[NikaPdf] página', pg.num, e && e.message ? e.message : e); }
    pg.cargando = false;
  }
  function liberar(pg) {
    if (!pg.hecho && !pg.cargando) return;
    if (pg.tarea) { try { pg.tarea.cancel(); } catch (_) {} pg.tarea = null; }
    const cv = pg.el.querySelector('canvas'); cv.width = 1; cv.height = 1;
    pg.el.querySelector('.nk-tx').innerHTML = ''; pg.hecho = false; pg.cargando = false;
  }

  // páginas que se ven bien en pantalla (cerca de la actual, para no recorrerlas todas)
  function paginasVisibles(mi) {
    const r = mi.scroll.getBoundingClientRect(), out = [];
    for (let n = Math.max(1, mi.actual - 3); n <= Math.min(mi.n, mi.actual + 3); n++) {
      const b = mi.pags[n - 1].el.getBoundingClientRect(); if (b.bottom < r.top || b.top > r.bottom || !b.height) continue;
      const v = Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top);
      if (v / b.height >= 0.5 || v / r.height >= 0.6) out.push(n);
    }
    return out;
  }
  // en doble página, «Marcar leída» vale para las dos páginas que se ven juntas
  function parDe(n) {
    if (!S.doble) return [n];
    const tapa = uiPrefs().tapa !== false, ini = tapa ? (n === 1 ? 1 : (n % 2 === 0 ? n : n - 1)) : (n % 2 === 1 ? n : n - 1);
    return (tapa && n === 1) ? [1] : [ini, ini + 1].filter((x) => x >= 1 && x <= S.n);
  }
  function marcarLeida(pg) {
    const b = pg.el.querySelector('.nk-leida');
    if (S.leidas.has(pg.num) && !b) { const d = document.createElement('div'); d.className = 'nk-leida'; d.textContent = '✓ Leída'; pg.el.appendChild(d); }
    else if (!S.leidas.has(pg.num) && b) b.remove();
  }

  function actualizarBarra() {
    const n = S.n, l = S.leidas.size, pct = n ? Math.round((l / n) * 100) : 0;
    $('.nkpdf-prog i b', S.root).style.width = pct + '%';
    $('.nkpdf-prog span', S.root).textContent = `${l}/${n} págs · ${pct}%`;
    const inp = $('.nkpdf-pag', S.root); if (inp && document.activeElement !== inp) inp.value = S.actual;
    const bl = $('.nkpdf-leer', S.root); if (bl) { bl.classList.toggle('on', S.leidas.has(S.actual)); $('.nkpdf-txt', bl).textContent = S.leidas.has(S.actual) ? 'Leída' : 'Marcar leída'; }
    const z = $('.nkpdf-zoom', S.root); if (z && document.activeElement !== z) z.value = Math.round(S.escala * 100) + '%';
    actualizarEta();
    if (S.n && S.leidas.size >= S.n && S.leidas.size > (S.leidas0 || 0) && !S.fcAvisado) { const sx = S; setTimeout(() => { if (S === sx) cartelFlashcards(sx, true, sx.root); }, 1400); }
    const c = $('.nkpdf-cnt', S.root); if (c) { c.textContent = S.marcas.length; c.style.display = S.marcas.length ? '' : 'none'; }
  }

  // ---------- colores favoritos y paleta ----------
  function htmlFavoritos() {
    const f = favoritos();
    return f.map((c, i) => `<button class="nkpdf-col${c === S.color ? ' on' : ''}" data-color="${c}" data-n="${i + 1}" style="background:${c}" aria-label="Color favorito ${i + 1}"></button>`).join('')
      + '<button class="nkpdf-col nkpdf-mas" data-accion="paleta" aria-label="Más colores y favoritos" aria-haspopup="true">＋</button>';
  }
  function pintarFavoritos() { const g = $('.nkpdf-favs', S.root); if (g) { g.innerHTML = htmlFavoritos(); marcarColor(); } }
  // Elegir un color lo usa SOLO ahora; los 6 favoritos cambian únicamente con «Guardar en favorito».
  function paleta(btn, elegido) {
    const ya = $('.nkpdf-paleta', S.root); if (ya) { ya.remove(); if (!elegido) return; }
    cerrarPop(); const mi = S; let f = favoritos(), cfg = cfgFavs();
    let slot = elegido ? -1 : f.indexOf(colorDe(mi.color));
    let cur = slot >= 0 ? Object.assign({}, cfg[slot]) : cfgBase(colorDe(elegido || mi.color));
    let aviso6 = '';
    const p = document.createElement('div'); p.className = 'nkpdf-paleta'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Colores');
    const color = () => mezclar(cur);
    const slots = (cls, et) => f.map((x, i) => `<button type="button" class="pl-s ${cls}${cls === 'pl-fav' && i === slot ? ' on' : ''}" data-slot="${i}" style="background:${x}" aria-label="${et} ${i + 1}">${i + 1}</button>`).join('');
    const dibujar = () => {
      const c = cur;
      p.innerHTML = `<h5>🎨 Tus 6 colores favoritos</h5><p>Tocá un favorito o cualquier color para usarlo. Tus favoritos solo cambian si guardás el color en uno.</p>
        <div class="pl-slots">${slots('pl-fav', 'Usar favorito')}</div>
        <div class="pl-grid">${PALETA.map((x) => `<button type="button" class="pl-c" data-c="${x}" style="background:${x}" aria-label="Color ${x}"></button>`).join('')}</div>
        <button type="button" class="pl-gotero">💧 Copiar un color del documento</button>
        <div class="pl-mix">
          <label><span>Opacidad</span><input type="range" data-p="o" min="15" max="100" value="${c.o}"><b>${c.o}%</b></label>
          <label><span>Intensidad</span><input type="range" data-p="s" min="0" max="200" value="${c.s}"><b>${c.s}%</b></label>
          <label><span>Brillo</span><input type="range" data-p="l" min="50" max="150" value="${c.l}"><b>${c.l}%</b></label>
          <div class="pl-prev" aria-hidden="true"><span style="background:${color()}">Así se verá tu marca sobre el texto</span></div>
        </div>
        <div class="pl-guardar"><span>⭐ Guardar este color en el favorito:</span><div class="pl-slots">${slots('pl-gua', 'Guardar en favorito')}</div>${aviso6 ? `<em role="status">${aviso6}</em>` : ''}</div>
        <div class="pl-pie"><label>Color propio <input type="color" class="pl-pick" value="${c.b}"></label><button type="button" class="pl-rmix">Ajustes a 100%</button><button type="button" class="pl-rest">Restaurar favoritos</button><button type="button" class="pl-ok">Listo</button></div>`;
    };
    const usar = () => { mi.color = color(); marcarColor(); if (!['sub', 'pincel', 'forma', 'sello'].includes(mi.modo)) modo('sub'); };
    dibujar();
    if (elegido) usar();
    p.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      aviso6 = '';
      if (b.classList.contains('pl-fav')) { slot = +b.dataset.slot; cur = Object.assign({}, cfg[slot]); mi.color = f[slot]; marcarColor(); dibujar(); }
      else if (b.classList.contains('pl-gua')) {
        slot = +b.dataset.slot; cfg[slot] = Object.assign({}, cur); f[slot] = color(); guardarFavs(f, cfg); pintarFavoritos(); usar(); aviso6 = 'Guardado en el favorito ' + (slot + 1); dibujar();
      }
      else if (b.dataset.c) { slot = -1; cur = cfgBase(b.dataset.c); usar(); dibujar(); }
      else if (b.classList.contains('pl-rmix')) { cur = cfgBase(cur.b); slot = -1; usar(); dibujar(); }
      else if (b.classList.contains('pl-rest')) { f = FAV_DEF.slice(); cfg = f.map(cfgBase); guardarFavs(f, cfg); slot = 0; cur = cfgBase(f[0]); mi.color = f[0]; pintarFavoritos(); dibujar(); }
      else if (b.classList.contains('pl-gotero')) { cierra(); gotero(btn); }
      else if (b.classList.contains('pl-ok')) cierra();
    });
    p.addEventListener('input', (e) => {
      const t = e.target;
      if (t.classList.contains('pl-pick')) { cur.b = t.value.toLowerCase(); }
      else if (t.dataset.p) { cur[t.dataset.p] = +t.value; const lab = t.parentNode.querySelector('b'); if (lab) lab.textContent = t.value + '%'; }
      else return;
      slot = -1; usar();
      const sw = $('.pl-fav.on', p); if (sw) sw.classList.remove('on');
      const pv = $('.pl-prev span', p); if (pv) pv.style.background = color();
    });
    const rr = mi.root.getBoundingClientRect(), br = btn.getBoundingClientRect();
    mi.root.appendChild(p);
    p.style.top = (br.bottom - rr.top + 8) + 'px'; p.style.left = Math.max(8, Math.min(rr.width - p.offsetWidth - 8, br.left - rr.left - 20)) + 'px';
    p.style.maxHeight = Math.max(260, rr.height - (br.bottom - rr.top) - 24) + 'px';
    if (p.offsetTop + p.offsetHeight > rr.height - 8) { const alto = Math.min(p.scrollHeight, rr.height - 16); p.style.maxHeight = alto + 'px'; p.style.top = Math.max(8, rr.height - alto - 8) + 'px'; }
    const fuera = (ev) => { if (!p.contains(ev.target) && !btn.contains(ev.target)) cierra(); };
    function cierra() { p.remove(); document.removeEventListener('pointerdown', fuera, true); }
    setTimeout(() => document.addEventListener('pointerdown', fuera, true), 0);
  }

  // ---------- cuentagotas: toma el color de una marca, un trazo o el texto del propio PDF ----------
  function colorEnPunto(x, y) {
    const hoja = document.elementsFromPoint(x, y).find((el) => el.querySelector && el.querySelector(':scope > canvas'));
    const pg = hoja && S.pags.find((q) => q.el === hoja); if (!pg) return null;
    const r = hoja.getBoundingClientRect(), nx = (x - r.left) / r.width, ny = (y - r.top) / r.height;
    // primero lo que esté marcado: se copia el color exacto
    for (let i = S.marcas.length - 1; i >= 0; i--) {
      const m = S.marcas[i]; if (m.pagina !== pg.num) continue;
      const dentro = (m.rects || []).some((q) => {
        if (q.t === 'p') return (q.p || []).some((pt) => Math.hypot((pt[0] - nx) * r.width, (pt[1] - ny) * r.height) <= Math.max(6, q.w * r.width / 2));
        if (q.t) return false;
        return nx >= q.x && nx <= q.x + q.w && ny >= q.y && ny <= q.y + q.h;
      });
      if (dentro) return colorDe(m.color);
    }
    // si no, el píxel más «con color» alrededor del punto (así no hace falta acertar justo sobre la letra)
    const cv = hoja.querySelector(':scope > canvas'); if (!cv || !cv.width) return null;
    const k = cv.width / r.width, lado = Math.max(3, Math.round(9 * k));
    const x0 = Math.max(0, Math.round((x - r.left) * k - lado / 2)), y0 = Math.max(0, Math.round((y - r.top) * k - lado / 2));
    let d; try { d = cv.getContext('2d').getImageData(x0, y0, lado, lado).data; } catch (_) { return null; }
    let mejor = null, puntaje = 24;   // por debajo de esto es papel en blanco
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const max = Math.max(d[i], d[i + 1], d[i + 2]), min = Math.min(d[i], d[i + 1], d[i + 2]);
      const n = (max - min) * 2 + (255 - max);
      if (n > puntaje) { puntaje = n; mejor = [d[i], d[i + 1], d[i + 2]]; }
    }
    return mejor ? rgb2h(mejor) : null;
  }
  function gotero(btn) {
    const mi = S, sc = $('.nkpdf-scroll', mi.root); if (!sc) return;
    const capa = document.createElement('div'); capa.className = 'nkpdf-gotero';
    const rr = mi.root.getBoundingClientRect(), r = sc.getBoundingClientRect();
    capa.style.cssText = `top:${r.top - rr.top}px;left:${r.left - rr.left}px;width:${sc.clientWidth}px;height:${sc.clientHeight}px`;
    capa.innerHTML = '<div>💧 Tocá el color que querés copiar <button type="button">Cancelar</button></div>';
    const salir = () => { capa.remove(); document.removeEventListener('keydown', tecla, true); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); salir(); } };
    capa.addEventListener('wheel', (e) => { if (e.ctrlKey) return; e.preventDefault(); sc.scrollTop += e.deltaY; sc.scrollLeft += e.deltaX; }, { passive: false });
    capa.addEventListener('pointerdown', (e) => e.stopPropagation());
    capa.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('button')) { salir(); return; }
      if (S !== mi) { salir(); return; }
      capa.style.display = 'none';
      const c = colorEnPunto(e.clientX, e.clientY);
      capa.style.display = '';
      if (!c) { aviso('Ahí no hay color: tocá una marca, un título o una letra'); return; }
      salir(); paleta(btn, c);
    });
    document.addEventListener('keydown', tecla, true);
    mi.root.appendChild(capa);
  }

  // ---------- limpiar marcas (por página, rango, color o todo) con doble confirmación ----------
  async function borrarLote(lista) {
    S.marcas = S.marcas.filter((m) => !lista.includes(m)); repintarTodas(); actualizarBarra();
    const ids = lista.filter((m) => m.id && !m.local).map((m) => m.id);
    if (S.uid && ids.length) { for (let i = 0; i < ids.length; i += 100) { try { await cliente().from('pdf_subrayados').delete().in('id', ids.slice(i, i + 100)); } catch (_) {} } }
    lsSet('hl', S.fileId, S.marcas.filter((x) => x.local));
  }
  // los borrados de «Limpiar» se guardan 24 horas en este dispositivo para poder restaurarlos
  const PAPELERA_MS = 24 * 3600 * 1000;
  function papelera() { const ahora = Date.now(); return (lsGet('pap', S.fileId, []) || []).filter((x) => x && ahora - x.t < PAPELERA_MS); }
  function guardarPapelera(copia, alcance) {
    let lista = papelera(); lista.unshift({ t: Date.now(), alcance, marcas: copia }); lista = lista.slice(0, 5);
    for (let i = 0; i < 4; i++) {
      try { localStorage.setItem(lsKey('pap', S.fileId), JSON.stringify(lista)); return true; } catch (_) { lista = lista.slice(0, -1); if (!lista.length) break; }
    }
    return false;
  }
  function quitarDePapelera(t) { const l = papelera().filter((x) => x.t !== t); try { localStorage.setItem(lsKey('pap', S.fileId), JSON.stringify(l)); } catch (_) {} }
  const hace = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'hace instantes' : m < 60 ? 'hace ' + m + ' min' : 'hace ' + Math.round(m / 60) + ' h'; };
  async function restaurarLote(lista) {
    for (const o of lista) { const m = { pagina: o.pagina, color: o.color, texto: o.texto, rects: o.rects }; S.marcas.push(m); await guardarMarca(m); }
    repintarTodas(); actualizarBarra();
  }
  function limpiar() {
    if (!S) return; const ya = $('.nkpdf-lim', S.root); if (ya) { ya.remove(); return; }
    cerrarPop(); const mi = S;
    const cfg = { alcance: 'pagina', de: mi.actual, a: mi.actual, colores: null, sub: true, trazo: true };
    const ov = document.createElement('div'); ov.className = 'nkpdf-lim'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Limpiar marcas');
    const sel = () => mi.marcas.filter((m) => {
      if (cfg.alcance === 'pagina' && m.pagina !== mi.actual) return false;
      if (cfg.alcance === 'rango' && (m.pagina < Math.min(cfg.de, cfg.a) || m.pagina > Math.max(cfg.de, cfg.a))) return false;
      if (cfg.colores && !cfg.colores.has(colorDe(m.color))) return false;
      return esTrazo(m) ? cfg.trazo : cfg.sub;
    });
    const coloresDoc = () => [...new Set(mi.marcas.map((m) => colorDe(m.color)))];
    const resumen = (l) => { const t = l.filter(esTrazo).length, s = l.length - t, pags = new Set(l.map((m) => m.pagina)).size; return l.length ? `${l.length} ${l.length === 1 ? 'marca' : 'marcas'} (${s} subrayados, ${t} trazos) en ${pags} ${pags === 1 ? 'página' : 'páginas'}` : ''; };
    const paso1 = () => {
      const pap = papelera();
      const cd = coloresDoc(); if (!cfg.colores) cfg.colores = new Set(cd);
      const l = sel();
      ov.innerHTML = `<div><h4>🧹 Limpiar marcas</h4><p class="sub">Elegí qué querés borrar. Antes de borrar te pido confirmar, y lo borrado se puede restaurar durante 24 horas.</p>
        ${pap.length ? `<div class="papelera"><h6>♻️ Borrados recientes (se pueden restaurar)</h6>${pap.map((x) => `<div class="fila"><span>${hace(x.t)} · ${x.marcas.length} ${x.marcas.length === 1 ? 'marca' : 'marcas'} · ${esc(x.alcance)}</span><button type="button" data-rest="${x.t}">Restaurar</button></div>`).join('')}</div>` : ''}
        <label class="op${cfg.alcance === 'pagina' ? ' on' : ''}"><input type="radio" name="al" value="pagina" ${cfg.alcance === 'pagina' ? 'checked' : ''}> Solo esta página (la ${mi.actual})</label>
        <label class="op${cfg.alcance === 'rango' ? ' on' : ''}"><input type="radio" name="al" value="rango" ${cfg.alcance === 'rango' ? 'checked' : ''}> Un rango de páginas: de <input type="number" min="1" max="${mi.n}" value="${cfg.de}" data-r="de"> a <input type="number" min="1" max="${mi.n}" value="${cfg.a}" data-r="a"></label>
        <label class="op${cfg.alcance === 'todo' ? ' on' : ''}"><input type="radio" name="al" value="todo" ${cfg.alcance === 'todo' ? 'checked' : ''}> Todo el documento</label>
        <div class="sub" style="margin:10px 0 2px">Colores a borrar (tocá para sacar uno)</div>
        <div class="cols">${cd.map((c) => `<button type="button" data-col="${c}" class="${cfg.colores.has(c) ? '' : 'off'}" style="background:${c}" aria-label="Color ${c}"></button>`).join('') || '<span class="sub">No hay marcas todavía.</span>'}</div>
        <div class="tipos"><label class="ck"><input type="checkbox" data-t="sub" ${cfg.sub ? 'checked' : ''}> Subrayados de texto</label><label class="ck"><input type="checkbox" data-t="trazo" ${cfg.trazo ? 'checked' : ''}> Trazos y formas</label></div>
        <div class="cuenta${l.length ? '' : ' cero'}">${l.length ? 'Se borrarían ' + resumen(l) : 'No hay marcas con esos filtros.'}</div>
        <div class="acc"><button type="button" data-a="cancelar">Cancelar</button><button type="button" class="go" data-a="seguir" ${l.length ? '' : 'disabled'}>Continuar →</button></div></div>`;
    };
    const paso2 = () => {
      const l = sel(), grande = cfg.alcance === 'todo' || l.length >= 20;
      ov.innerHTML = `<div><h4>⚠️ ¿Seguro que querés borrar?</h4>
        <div class="peligro">Vas a borrar <b>${resumen(l)}</b>${cfg.alcance === 'todo' ? ' de <b>todo el documento</b>' : cfg.alcance === 'rango' ? ` (páginas ${Math.min(cfg.de, cfg.a)} a ${Math.max(cfg.de, cfg.a)})` : ''}.<br>Podés restaurarlas durante 24 horas desde 🧹 Limpiar.</div>
        ${grande ? '<div class="sub" style="margin:0">Para confirmar, escribí <b>BORRAR</b>:</div><input type="text" data-conf placeholder="BORRAR" autocomplete="off" spellcheck="false">'
          : '<label class="ck" style="display:flex;gap:7px;align-items:center;cursor:pointer"><input type="checkbox" data-conf2> Sí, quiero borrar estas marcas</label>'}
        <div class="acc"><button type="button" data-a="volver">← Volver</button><button type="button" class="del" data-a="borrar" disabled>🗑 Borrar definitivamente</button></div></div>`;
      const btn = $('[data-a="borrar"]', ov), t = $('[data-conf]', ov), c = $('[data-conf2]', ov);
      const ok = () => { btn.disabled = t ? t.value.trim().toUpperCase() !== 'BORRAR' : !(c && c.checked); };
      if (t) { t.addEventListener('input', ok); setTimeout(() => t.focus(), 50); } if (c) c.addEventListener('change', ok);
    };
    ov.addEventListener('click', async (e) => {
      if (e.target === ov) { ov.remove(); return; }
      const col = e.target.closest('[data-col]'); if (col) { const c = col.dataset.col; if (cfg.colores.has(c)) cfg.colores.delete(c); else cfg.colores.add(c); paso1(); return; }
      const rb = e.target.closest('[data-rest]');
      if (rb) { const t = +rb.dataset.rest, ent = papelera().find((x) => x.t === t); if (ent) { ov.remove(); await restaurarLote(ent.marcas); quitarDePapelera(t); aviso(ent.marcas.length + ' marcas restauradas'); } return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'cancelar') ov.remove();
      else if (b.dataset.a === 'seguir') paso2();
      else if (b.dataset.a === 'volver') paso1();
      else if (b.dataset.a === 'borrar') {
        const l = sel(); ov.remove(); if (!l.length) return;
        const copia = l.map((m) => ({ pagina: m.pagina, color: m.color, texto: m.texto, rects: m.rects }));
        const alc = cfg.alcance === 'todo' ? 'todo el documento' : cfg.alcance === 'rango' ? 'págs. ' + Math.min(cfg.de, cfg.a) + ' a ' + Math.max(cfg.de, cfg.a) : 'página ' + mi.actual;
        const guardada = guardarPapelera(copia, alc), tEnt = guardada ? papelera()[0].t : null;
        await borrarLote(l);
        toast(`Se borraron ${l.length} ${l.length === 1 ? 'marca' : 'marcas'}${guardada ? ' · podés restaurarlas por 24 h desde 🧹 Limpiar' : ''}`, 'Deshacer', async () => { await restaurarLote(copia); if (tEnt) quitarDePapelera(tEnt); aviso('Marcas restauradas'); });
      }
    });
    ov.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'al') { cfg.alcance = t.value; paso1(); }
      else if (t.dataset.t) { cfg[t.dataset.t] = t.checked; paso1(); }
      else if (t.dataset.r) { cfg[t.dataset.r] = Math.max(1, Math.min(mi.n, +t.value || 1)); cfg.alcance = 'rango'; paso1(); }
    });
    paso1(); mi.root.appendChild(ov);
  }

  // ---------- explicaciones al pasar el mouse por los botones ----------
  const TIPS = {
    m_sel: { t: 'Seleccionar', k: 'V', d: 'Elegí texto del PDF para subrayarlo con el color activo, definir la palabra (📖) o buscarla en todo el PDF (🔍). También podés tocar un subrayado para cambiarle el color, copiarlo o borrarlo.' },
    m_sub: { t: 'Subrayar', k: 'H', d: 'Subraya el texto que selecciones, al instante. Solo prolijo en PDFs con texto. 💡 El Pincel funciona mejor y sirve en cualquier PDF.' },
    m_pincel: { t: 'Pincel', k: 'P', rec: 1, d: 'Marcá a mano alzada, con cualquier PDF (también escaneados). Es más preciso y más vistoso que Subrayar, por eso lo recomendamos. Ajustá el grosor con el deslizador.', n: 'Mantené Mayús o activá «Línea recta» para trazar rectas.' },
    m_forma: { t: 'Formas', k: 'O', rec: 0, d: 'Flechas, flecha doble, líneas, rectángulos, óvalos y nubes, como en Adobe. Arrastrá sobre la página para dibujarlas; con Mayús salen rectas, cuadradas o redondas. Elegí la forma en la flechita ▾. El color y el grosor se cambian cuando quieras.' },
    m_mano: { t: 'Mano', k: 'N', d: 'Arrastrá la página para moverte, como en Adobe. Volvés a Seleccionar con la tecla V.' },
    m_bor: { t: 'Goma', k: 'E', d: 'Pasala por encima de lo marcado y se quita cada marca que toques. Para borrar muchas juntas usá 🧹 Limpiar.' },
    m_texto: { t: 'Texto sobre el PDF', k: 'T', d: 'Tocá un lugar de la página y escribí una nota. Podés moverla, cambiarle la letra y el color.' },
    m_pin: { t: 'Marcador con nota', k: 'M', d: 'Pone un 📌 en un punto exacto y abre una nota atada a ese lugar. Se sincroniza con tus Notas de lectura.' },
    a_variantes: { t: 'Variantes', d: 'Abre las variantes de esta herramienta: por ejemplo, flecha, línea, rectángulo, óvalo o nube en Formas, o subrayar y tachar en Subrayar.' },
    a_ocultar: { t: 'Ocultar la barra', k: 'B', d: 'Esconde la barra de arriba para leer a toda la altura. Para volver, acercá el mouse al borde de arriba o apretá B.' },
    a_mostrar: { t: 'Mostrar la barra', k: 'B', d: 'Vuelve a mostrar la barra de herramientas.' },
    a_prefs: { t: 'Preferencias del lector', d: 'Tamaño de la barra (auto, normal, compacta o mínima), ocultarla al bajar y la barra vertical flotante. Se guardan en tu cuenta.' },
    'a_rl-tam': { t: 'Tamaño', k: '[  ]', d: 'Grosor del pincel, las formas y la goma. Movés la barra o escribís el número.' },
    'a_rl-mas': { t: 'Más herramientas', d: 'Limpiar marcas, solo lápiz, línea recta, tus subrayados, atajos y preferencias.' },
    a_limpiar: { t: 'Limpiar marcas', d: 'Borra muchas marcas de una vez: solo esta página, un rango de páginas o todo el documento, y se puede filtrar por color o tipo. Siempre te pide confirmar y podés deshacer 15 segundos.' },
    a_undo: { t: 'Deshacer', k: 'Ctrl+Z', d: 'Vuelve atrás la última marca, borrado o cambio de color.' },
    a_redo: { t: 'Rehacer', k: 'Ctrl+Y', d: 'Repite lo último que deshiciste.' },
    a_supr: { t: 'Borrar marca', k: 'Supr', d: 'Borra la marca que tenés seleccionada (tocala antes). Para borrar varias, usá la Goma o 🧹 Limpiar.' },
    a_lapiz: { t: 'Solo lápiz', d: 'Ideal para tablets: con el dedo movés la página y solo el lápiz dibuja o escribe. Así no marcás sin querer al hacer scroll.' },
    a_recta: { t: 'Línea recta', d: 'El Pincel traza una recta perfecta desde donde empezás. Muy útil para subrayar renglones con prolijidad. También funciona manteniendo Mayús.' },
    a_zm: { t: 'Alejar', k: '−', d: 'Reduce el tamaño de la página para ver más contenido.' },
    a_zp: { t: 'Acercar', k: '+', d: 'Agranda la página hasta 800 %: ideal para pantallas 4K, letra chica o marcar con precisión. La imagen se vuelve a dibujar nítida en cada zoom. También con Ctrl + rueda.' },
    a_ajustar: { t: 'Ajustar al ancho', k: '0', d: 'Adapta la página al ancho disponible de la pantalla.' },
    a_autoancho: { t: 'Ajuste automático al ancho', d: 'Mientras está activado, la página se adapta sola al ancho cada vez que cambiás el tamaño de la ventana o del panel. Si hacés zoom a mano, se desactiva.' },
    a_doble: { t: 'Doble página', d: 'Muestra dos páginas lado a lado, como un libro abierto. Funciona en cualquier pantalla (se ve mejor cuanto más ancha). En Preferencias elegís si la primera página va sola, como una tapa.' },
    'a_nav-volver': { t: 'Volver', k: 'Alt+←', d: 'Vuelve a donde estabas antes del último salto (un vínculo del índice, una miniatura, un marcador, una búsqueda…), en la misma posición.' },
    'a_nav-adelante': { t: 'Adelante', k: 'Alt+→', d: 'Rehace el salto que acabás de deshacer con Volver.' },
    'a_nav-indice': { t: 'Ir al índice', d: 'Salta a la página del índice del libro. Después tocás un capítulo y, con Volver, regresás.' },
    'a_nav-marcadores': { t: 'Marcadores', k: 'K', d: 'Dejá un marcador con nombre en la página que leés y volvé a él cuando quieras. K marca o quita el de esta página.' },
    a_teatro: { t: 'Modo teatro', d: 'Agranda el lector hasta ocupar toda la ventana, sin pasar a pantalla completa del navegador: ideal con pantalla dividida. Trae un mini Pomodoro y tus notas. Salís con Esc o con el mismo botón.' },
    a_leer: { t: 'Marcar página leída', d: 'Marca o desmarca esta página como leída. También se marca sola cuando te quedás unos segundos en ella. Alimenta tu progreso y el tiempo estimado.' },
    a_eta: { t: 'Tiempo restante', d: 'Cuánto te falta para terminar este PDF según tu ritmo real de lectura. Tocalo para ver el detalle y la hora estimada de fin.' },
    a_notas: { t: 'Notas de lectura', d: 'Abrí un cuaderno al costado para tomar notas mientras leés. Se guardan en Mis notas.' },
    a_lista: { t: 'Mis subrayados', d: 'Lista de todo lo que marcaste en este PDF. Tocá una para ir a esa página.' },
    a_drive: { t: 'Visor de Drive', d: 'Abre este archivo con el visor original de Google Drive, sin herramientas de marcado.' },
    a_atajos: { t: 'Atajos de teclado', k: '?', d: 'Todas las teclas rápidas del lector.' },
    a_fs: { t: 'Pantalla completa', k: 'F', d: 'Lee a pantalla completa. Salís con el mismo botón o con Esc.' },
    paleta: { t: 'Más colores', d: 'Elegí entre muchos colores y armá tu propia paleta de 6 favoritos para tenerlos siempre a mano.' },
    color: { t: 'Color favorito', d: 'Es el color con el que subrayás y pintás. Usá las teclas 1 a 6 para cambiar rápido. Con ＋ usás otros colores, copiás uno del documento o cambiás tus favoritos.' },
    rango: { t: 'Tamaño', k: '[  ]', d: 'Grosor del Pincel y de la Goma. Movés la barra o escribís el número (2 a 120 px) y Enter. También con las teclas [ y ].' },
    pag: { t: 'Ir a una página', d: 'Escribí un número de página y tocá Enter para saltar directo.' },
    prog: { t: 'Tu avance', d: 'Páginas leídas sobre el total. Tocá para ver las que te faltan. Se guarda en tu cuenta y se sincroniza entre dispositivos.' },
  };
  function tipDe(b) {
    if (b.dataset.modo) return TIPS['m_' + b.dataset.modo];
    if (b.dataset.accion === 'paleta') return TIPS.paleta;
    if (b.dataset.accion) return TIPS['a_' + b.dataset.accion];
    if (b.classList.contains('nkpdf-col')) { const t = Object.assign({}, TIPS.color); t.k = b.dataset.n; return t; }
    if (b.classList.contains('nkpdf-rango') || b.classList.contains('nkpdf-num')) return TIPS.rango;
    if (b.classList.contains('nkpdf-pag')) return TIPS.pag;
    if (b.closest('.nkpdf-prog')) return TIPS.prog;
    return null;
  }
  function tooltips(mi, bar0) {
    const bar = bar0 || $('.nkpdf-bar', mi.root); let tip = null, t = null;
    const ocultar = () => { clearTimeout(t); if (tip) { const x = tip; tip = null; x.classList.remove('on'); setTimeout(() => x.remove(), 180); } };
    const mostrar = (el) => {
      if (S !== mi) return;
      const quitar = el.getAttribute('title'); if (quitar) { el.dataset.tipTitulo = quitar; el.removeAttribute('title'); }
      let d = tipDe(el); if (!d && el.dataset.tipTitulo) d = { t: el.textContent.trim() || 'Ayuda', d: el.dataset.tipTitulo };
      if (!d) return; ocultar();
      const x = document.createElement('div'); x.className = 'nkpdf-tip'; x.setAttribute('role', 'tooltip');
      x.innerHTML = `<b>${esc(d.t)}${d.k ? '<kbd>' + esc(d.k) + '</kbd>' : ''}${d.rec ? '<span class="rec">⭐ Recomendado</span>' : ''}</b>${esc(d.d)}${d.n ? '<i>' + esc(d.n) + '</i>' : ''}`;
      mi.root.appendChild(x); tip = x;
      const rr = mi.root.getBoundingClientRect(), br = el.getBoundingClientRect();
      x.style.top = (br.bottom - rr.top + 10) + 'px';
      x.style.left = Math.max(8, Math.min(rr.width - x.offsetWidth - 8, br.left - rr.left + br.width / 2 - x.offsetWidth / 2)) + 'px';
      requestAnimationFrame(() => x.classList.add('on'));
    };
    const objetivo = (e) => e.target.closest && e.target.closest('button, .nkpdf-rango, .nkpdf-num, .nkpdf-pag, .nkpdf-prog');
    bar.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = objetivo(e); if (!el || !bar.contains(el)) return; clearTimeout(t); t = setTimeout(() => mostrar(el), 280); });
    bar.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse') return; const el = objetivo(e); if (el && !el.contains(e.relatedTarget)) ocultar(); });
    bar.addEventListener('focusin', (e) => { const el = objetivo(e); if (el && e.target.matches(':focus-visible')) mostrar(el); });
    bar.addEventListener('focusout', ocultar);
    bar.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { ocultar(); return; }
      const el = objetivo(e); if (!el) return; clearTimeout(t); t = setTimeout(() => { mostrar(el); t = setTimeout(ocultar, 4500); }, 520);   // en el celular: mantené apretado para ver la ayuda
    });
    ['pointerup', 'pointercancel', 'pointermove'].forEach((ev) => bar.addEventListener(ev, (e) => { if (e.pointerType !== 'mouse' && ev !== 'pointerup') clearTimeout(t); }));
    mi.scroll.addEventListener('scroll', ocultar, { passive: true });
  }

  // ============ INTERFAZ: barra compacta o mínima, ocultar, preferencias y barra vertical flotante ============
  const UI0 = { barra: 'auto', autoOcultar: false, vertical: false, lado: 'izq', pos: null, autoAncho: false, doble: false, tapa: true };
  function uiPrefs() { try { const u = JSON.parse(localStorage.getItem('nika_pdf_ui') || 'null'); return Object.assign({}, UI0, (u && typeof u === 'object') ? u : {}); } catch (_) { return Object.assign({}, UI0); } }
  function guardarUi(u) { try { localStorage.setItem('nika_pdf_ui', JSON.stringify(u)); } catch (_) {} guardarPrefs(); }
  // Auto: compacta si el lector es chico (notebook 1366×768, ventana angosta); en 1080p y más queda la barra normal
  function tamBarra(mi) {
    const u = uiPrefs(); if (u.barra !== 'auto') return u.barra;
    const r = mi.root.getBoundingClientRect();
    return (r.height < 900 || r.width < 1500) ? 'compacta' : 'normal';
  }
  function aplicarUi(mi) {
    if (!mi || !mi.root || S !== mi) return;
    const u = uiPrefs(), c = mi.root.classList;
    c.remove('nkpdf-b-normal', 'nkpdf-b-compacta', 'nkpdf-b-minima'); c.add('nkpdf-b-' + tamBarra(mi));
    c.toggle('nkpdf-con-rail', !!u.vertical);
    if (u.vertical) montarRail(mi); else quitarRail(mi);
    ajustarOculta(mi);
    // doble página y ajuste automático al ancho
    const d = !!u.doble, a = !!u.autoAncho;
    mi.scroll.classList.toggle('doble', d); mi.scroll.classList.toggle('tapa', d && u.tapa !== false);
    const bd = $('[data-accion="doble"]', mi.root); if (bd) { bd.classList.toggle('on', d); bd.setAttribute('aria-pressed', d); }
    const ba = $('[data-accion="autoancho"]', mi.root); if (ba) { ba.classList.toggle('on', a); ba.setAttribute('aria-pressed', a); }
    const cambioD = mi.doble !== undefined ? mi.doble !== d : d, cambioA = mi.autoAncho !== undefined ? (mi.autoAncho !== a && a) : false;
    mi.doble = d; mi.autoAncho = a;
    if ((cambioD || cambioA) && mi.pags.length) setTimeout(() => { if (S === mi) ajustarAncho(); }, 0);
  }
  function ajustarOculta(mi) {
    const oc = !!(mi.barraOculta || mi.barraAuto);
    mi.root.classList.toggle('nkpdf-oculta', oc);
    if (!oc) mi.root.classList.remove('nkpdf-revela');
  }
  function iniciarUi(mi) {
    mi.ultVar = {};
    aplicarUi(mi);
    let tm = null;
    mi.uiRO = new ResizeObserver(() => { clearTimeout(tm); tm = setTimeout(() => { if (S === mi) { aplicarUi(mi); clampRail(mi); } }, 120); });
    mi.uiRO.observe(mi.root);
    const cu0 = $('.nkpdf-cuerpo', mi.root); if (cu0) mi.uiRO.observe(cu0);   // si la barra de arriba cambia de alto (se acomoda, se suman botones), el área de lectura cambia aunque el lector no
    [200, 700, 1600].forEach((ms) => setTimeout(() => { if (S === mi) clampRail(mi); }, ms));   // el primer cálculo ocurre antes de que termine el armado: se repite al asentarse
    let ult = 0;
    mi.scroll.addEventListener('scroll', () => {   // opcional: la barra se esconde al bajar y vuelve al subir
      const y = mi.scroll.scrollTop, d = y - ult; ult = y;
      if (!uiPrefs().autoOcultar) return;
      if (d > 14 && y > 90 && !mi.barraAuto) { mi.barraAuto = true; ajustarOculta(mi); }
      else if (d < -14 && mi.barraAuto) { mi.barraAuto = false; ajustarOculta(mi); }
    }, { passive: true });
    const borde = $('.nkpdf-borde', mi.root), bar = $('.nkpdf-bar', mi.root); let tmR = null;
    const revela = (v) => {
      clearTimeout(tmR);
      if (v) { if (mi.root.classList.contains('nkpdf-oculta')) mi.root.classList.add('nkpdf-revela'); return; }
      tmR = setTimeout(() => { if (!bar.matches(':hover') && !bar.contains(document.activeElement) && !$('.nkpdf-paleta, .nkpdf-pref, .nkpdf-fly', mi.root)) mi.root.classList.remove('nkpdf-revela'); }, 700);
    };
    borde.addEventListener('pointerenter', () => revela(true));
    bar.addEventListener('pointerenter', () => revela(true));
    bar.addEventListener('pointerleave', () => revela(false));
  }

  // ---------- preferencias del lector ----------
  function prefsPanel(btn) {
    const ya = $('.nkpdf-pref', S.root); if (ya) { ya.remove(); return; }
    cerrarPop(); cerrarFly(); const mi = S;
    const p = document.createElement('div'); p.className = 'nkpdf-pref'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Preferencias del lector');
    const dibujar = () => {
      const u = uiPrefs(), op = (v, t) => `<button type="button" class="pf-o${u.barra === v ? ' on' : ''}" data-b="${v}">${t}</button>`;
      p.innerHTML = `<h5>⚙ Preferencias del lector</h5><p>Se guardan en tu cuenta y valen en todos tus dispositivos.</p>
        <div class="pf-t">Tamaño de la barra de arriba</div>
        <div class="pf-seg">${op('auto', 'Auto')}${op('normal', 'Normal')}${op('compacta', 'Compacta')}${op('minima', 'Mínima')}</div>
        <small class="pf-n">Auto usa la compacta cuando la pantalla o la ventana es chica. La mínima deja solo íconos.</small>
        <label class="pf-s"><span><b>Ocultar la barra al bajar</b><small>Se esconde mientras leés y vuelve al subir o al acercar el mouse al borde de arriba.</small></span><input type="checkbox" data-k="autoOcultar" ${u.autoOcultar ? 'checked' : ''}><i></i></label>
        <label class="pf-s"><span><b>Barra de herramientas vertical</b><small>Flotante, estilo Adobe: la movés a donde quieras y la barra de arriba queda solo con lo esencial.</small></span><input type="checkbox" data-k="vertical" ${u.vertical ? 'checked' : ''}><i></i></label>
        <label class="pf-s"><span><b>Doble página</b><small>Dos páginas lado a lado, como un libro abierto. Sirve en cualquier pantalla; se aprovecha más en las anchas.</small></span><input type="checkbox" data-k="doble" ${u.doble ? 'checked' : ''}><i></i></label>
        ${u.doble ? `<label class="pf-s"><span><b>La primera página va sola</b><small>Como la tapa de un libro: las demás se muestran de a dos (2-3, 4-5…).</small></span><input type="checkbox" data-k="tapa" ${u.tapa !== false ? 'checked' : ''}><i></i></label>` : ''}
        <label class="pf-s"><span><b>Ajuste automático al ancho</b><small>La página se adapta sola cuando cambia el tamaño de la ventana o del panel. Si hacés zoom a mano, se apaga.</small></span><input type="checkbox" data-k="autoAncho" ${u.autoAncho ? 'checked' : ''}><i></i></label>
        ${u.vertical ? `<div class="pf-t">Lado de la barra vertical</div><div class="pf-seg"><button type="button" class="pf-o${u.lado !== 'der' ? ' on' : ''}" data-l="izq">Izquierda</button><button type="button" class="pf-o${u.lado === 'der' ? ' on' : ''}" data-l="der">Derecha</button></div>` : ''}
        <div class="pf-pie"><button type="button" class="pf-rest">Restablecer</button><button type="button" class="pf-ok">Listo</button></div>`;
    };
    dibujar();
    p.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const u = uiPrefs();
      if (b.dataset.b) { u.barra = b.dataset.b; guardarUi(u); aplicarUi(mi); dibujar(); }
      else if (b.dataset.l) { u.lado = b.dataset.l; u.pos = null; guardarUi(u); aplicarUi(mi); const r = $('.nkpdf-rail', mi.root); if (r) posRail(mi); dibujar(); }
      else if (b.classList.contains('pf-rest')) { guardarUi(Object.assign({}, UI0)); mi.barraOculta = false; mi.barraAuto = false; aplicarUi(mi); dibujar(); }
      else if (b.classList.contains('pf-ok')) cierra();
    });
    p.addEventListener('change', (e) => {
      const k = e.target.dataset.k; if (!k) return; const u = uiPrefs(); u[k] = e.target.checked;
      if (k === 'autoOcultar' && !u[k]) mi.barraAuto = false;
      guardarUi(u); aplicarUi(mi); dibujar();
    });
    const rr = mi.root.getBoundingClientRect(), br = btn.getBoundingClientRect();
    mi.root.appendChild(p);
    p.style.top = Math.max(8, br.bottom - rr.top + 8) + 'px'; p.style.left = Math.max(8, Math.min(rr.width - p.offsetWidth - 8, br.right - rr.left - p.offsetWidth)) + 'px';
    p.style.maxHeight = Math.max(240, rr.height - (br.bottom - rr.top) - 20) + 'px';
    const fuera = (ev) => { if (!p.contains(ev.target) && !btn.contains(ev.target)) cierra(); };
    function cierra() { p.remove(); document.removeEventListener('pointerdown', fuera, true); }
    setTimeout(() => document.addEventListener('pointerdown', fuera, true), 0);
  }

  // ---------- variantes de cada herramienta (menú lateral, como Adobe) ----------
  const VARS = {
    sel: [{ t: 'Seleccionar', ic: '↖', modo: 'sel' }, { t: 'Mano (mover la página)', ic: '✋', modo: 'mano' }],
    sub: [{ t: 'Resaltar', ic: '🖍', modo: 'sub', e: 'r' }, { t: 'Subrayar', ic: '<u>S</u>', modo: 'sub', e: 'u' }, { t: 'Tachar', ic: '<s>S</s>', modo: 'sub', e: 't' }],
    pincel: [{ t: 'Pincel libre', ic: '🖌', modo: 'pincel' }],
    forma: [{ t: 'Flecha', ic: '➜', modo: 'forma', f: 'flecha' }, { t: 'Flecha doble', ic: '⟷', modo: 'forma', f: 'flecha2' }, { t: 'Línea', ic: '╱', modo: 'forma', f: 'linea' },
      { t: 'Rectángulo', ic: '▭', modo: 'forma', f: 'rect' }, { t: 'Óvalo', ic: '◯', modo: 'forma', f: 'circulo' }, { t: 'Nube', ic: '☁', modo: 'forma', f: 'nube' }],
    texto: [{ t: 'Escribir texto', ic: '📝', modo: 'texto' }, { t: 'Marca de verificación', ic: '✓', modo: 'sello', s: '✓' }, { t: 'Marca de cruz', ic: '✗', modo: 'sello', s: '✗' }, { t: 'Punto', ic: '•', modo: 'sello', s: '•' }],
    bor: [{ t: 'Goma', ic: '🧽', modo: 'bor' }, { t: 'Limpiar marcas…', ic: '🧹', accion: 'limpiar' }],
  };
  const esActiva = (v) => v.modo === S.modo && (v.modo === 'sub' ? (v.e || 'r') === (S.subE || 'r') : v.modo === 'forma' ? v.f === S.forma : v.modo === 'sello' ? v.s === S.sello : true);
  function aplicarVariante(v) {
    if (v.accion) { if (v.accion === 'limpiar') limpiar(); return; }
    if (v.e) S.subE = v.e; if (v.f) S.forma = v.f; if (v.s) S.sello = v.s;
    S.ultVar = S.ultVar || {}; S.ultVar[GRUPO[v.modo]] = v;
    modo(v.modo);
  }
  function usarGrupo(g, b) {
    const lista = VARS[g]; if (!lista) { modo(g); return; }
    const enRail = !!(b && b.closest && b.closest('.nkpdf-rail')), abierta = $('.nkpdf-fly[data-g="' + g + '"]', S.root);
    aplicarVariante((S.ultVar && S.ultVar[g]) || lista[0]);
    if (enRail && lista.length > 1 && !abierta) abrirVariantes(g, b);
  }
  function cerrarFly() { const f = S && S.root && $('.nkpdf-fly', S.root); if (f) f.remove(); if (S && S._flyOff) { document.removeEventListener('pointerdown', S._flyOff, true); S._flyOff = null; } }
  function ubicarFly(f, ancla) {
    const rr = S.root.getBoundingClientRect(), br = ancla.getBoundingClientRect(), enRail = !!ancla.closest('.nkpdf-rail');
    let x, y;
    if (enRail) { const derecha = br.left + br.width / 2 > rr.left + rr.width / 2; x = derecha ? br.left - rr.left - f.offsetWidth - 8 : br.right - rr.left + 8; y = br.top - rr.top; }
    else { x = br.left - rr.left; y = br.bottom - rr.top + 6; }
    f.style.left = Math.max(6, Math.min(rr.width - f.offsetWidth - 6, x)) + 'px'; f.style.top = Math.max(6, Math.min(rr.height - f.offsetHeight - 6, y)) + 'px';
  }
  function abrirFly(items, ancla, g, alElegir) {
    cerrarFly(); cerrarPop();
    const f = document.createElement('div'); f.className = 'nkpdf-fly'; f.setAttribute('role', 'menu'); if (g) f.dataset.g = g;
    f.innerHTML = items.map((v, i) => `<button type="button" role="menuitem" style="--i:${i}" data-i="${i}"${v.accion && !alElegir ? ` data-accion="${v.accion}"` : ''}><span class="fi">${v.ic || ''}</span><span class="ft">${esc(v.t)}</span><span class="fk">${v.on ? '✓' : ''}</span></button>`).join('');
    S.root.appendChild(f); ubicarFly(f, ancla);
    f.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const v = items[+b.dataset.i]; cerrarFly(); if (alElegir) alElegir(v); });
    S._flyOff = (ev) => { if (!f.contains(ev.target) && !ancla.contains(ev.target)) cerrarFly(); };
    setTimeout(() => { if (S) document.addEventListener('pointerdown', S._flyOff, true); }, 0);
  }
  function abrirVariantes(g, ancla) {
    const ya = $('.nkpdf-fly[data-g="' + g + '"]', S.root); if (ya) { cerrarFly(); return; }
    const lista = (VARS[g] || []).map((v) => Object.assign({}, v, { on: !v.accion && esActiva(v) }));
    abrirFly(lista, ancla, g, (v) => aplicarVariante(v));
  }
  function masMenu(ancla) {
    const ya = $('.nkpdf-fly[data-g="mas"]', S.root); if (ya) { cerrarFly(); return; }
    abrirFly([
      { t: 'Borrar la marca seleccionada', ic: '🗑', accion: 'supr' }, { t: 'Limpiar marcas…', ic: '🧹', accion: 'limpiar' },
      { t: 'Solo lápiz (tablets)', ic: '✍️', accion: 'lapiz', on: !!S.soloLapiz }, { t: 'Línea recta con el pincel', ic: '📏', accion: 'recta', on: !!S.recta },
      { t: 'Mis subrayados', ic: '☰', accion: 'lista' }, { t: 'Atajos de teclado', ic: '⌨', accion: 'atajos' },
      { t: 'Modo teatro', ic: '▭', accion: 'teatro', on: enTeatro() }, { t: 'Doble página', ic: '❐', accion: 'doble', on: !!uiPrefs().doble }, { t: 'Ajuste automático al ancho', ic: '⇔', accion: 'autoancho', on: !!uiPrefs().autoAncho },
      { t: 'Ocultar la barra de arriba', ic: '⌃', accion: 'ocultar' }, { t: 'Preferencias del lector', ic: '⚙', accion: 'prefs' },
    ], ancla, 'mas', null);
  }
  function tamPop(ancla) {
    const ya = $('.nkpdf-fly[data-g="tam"]', S.root); if (ya) { cerrarFly(); return; }
    cerrarFly(); const mi = S;
    const f = document.createElement('div'); f.className = 'nkpdf-fly nkpdf-tampop'; f.dataset.g = 'tam';
    f.innerHTML = `<b>Tamaño</b><input type="range" class="tp-r" min="4" max="64" value="${Math.min(64, mi.tam)}" aria-label="Tamaño"><input type="number" class="tp-n" min="2" max="120" value="${mi.tam}" aria-label="Tamaño en píxeles"><em>px</em>`;
    mi.root.appendChild(f); ubicarFly(f, ancla);
    $('.tp-r', f).addEventListener('input', (e) => mi.fijarTam(e.target.value, 'tp'));
    $('.tp-n', f).addEventListener('input', (e) => { const v = +e.target.value; if (v >= 2 && v <= 120) mi.fijarTam(v, 'tp'); });
    $('.tp-n', f).addEventListener('keydown', (e) => e.stopPropagation());
    mi._flyOff = (ev) => { if (!f.contains(ev.target) && !ancla.contains(ev.target)) cerrarFly(); };
    setTimeout(() => { if (S) document.addEventListener('pointerdown', mi._flyOff, true); }, 0);
  }

  // ---------- barra de herramientas vertical flotante ----------
  function quitarRail(mi) { const r = $('.nkpdf-rail', mi.root); if (r) r.remove(); }
  function posRail(mi) {
    const r = $('.nkpdf-rail', mi.root), cu = $('.nkpdf-cuerpo', mi.root); if (!r || !cu) return;
    const u = uiPrefs(), cr = cu.getBoundingClientRect();
    if (u.pos && isFinite(u.pos.x) && isFinite(u.pos.y)) { r.style.left = u.pos.x + 'px'; r.style.top = u.pos.y + 'px'; r.style.right = 'auto'; }
    else if (u.lado === 'der') { r.style.left = 'auto'; r.style.right = '14px'; r.style.top = '16px'; }
    else { r.style.left = '14px'; r.style.right = 'auto'; r.style.top = '16px'; }
    r.style.maxHeight = Math.max(160, cr.height - 24) + 'px'; clampRail(mi);
  }
  function clampRail(mi) {
    const r = $('.nkpdf-rail', mi.root), cu = $('.nkpdf-cuerpo', mi.root); if (!r || !cu) return;
    const cr = cu.getBoundingClientRect(); if (!cr.width) return;
    r.style.maxHeight = Math.max(160, cr.height - 24) + 'px';   // el alto disponible cambia cuando la barra de arriba termina de acomodarse: se recalcula siempre
    const rr = r.getBoundingClientRect();
    const x = Math.max(4, Math.min(cr.width - rr.width - 4, rr.left - cr.left)), y = Math.max(4, Math.min(cr.height - rr.height - 4, rr.top - cr.top));
    r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.right = 'auto';
  }
  function montarRail(mi) {
    if ($('.nkpdf-rail', mi.root)) return;
    const b = (g, ic) => { const v = VARS[g] && VARS[g].length > 1; return `<button type="button" class="rl-b" data-modo="${g}"${v ? ` data-g="${g}"` : ''} aria-label="${g}">${ic}${v ? '<i class="rl-tri"></i>' : ''}</button>`; };
    const r = document.createElement('div'); r.className = 'nkpdf-rail'; r.setAttribute('role', 'toolbar'); r.setAttribute('aria-label', 'Herramientas de marcado');
    r.innerHTML = `<i class="rl-grip" title="Arrastrá para mover"></i>${b('sel', ICO.sel)}${b('sub', ICO.sub)}${b('pincel', ICO.pincel)}${b('forma', ICO.forma)}${b('texto', '<span class="rl-e">📝</span>')}${b('pin', '<span class="rl-e">📌</span>')}${b('bor', ICO.bor)}
      <i class="rl-sep"></i>
      <button type="button" class="rl-b rl-color" data-accion="paleta" aria-label="Color y favoritos"><span style="background:${colorDe(mi.color)}"></span></button>
      <button type="button" class="rl-b" data-accion="rl-tam" aria-label="Tamaño"><span class="rl-e">◍</span><em class="rl-n">${mi.tam}</em></button>
      <i class="rl-sep"></i>
      <button type="button" class="rl-b" data-accion="undo" aria-label="Deshacer" ${mi.undo.length ? '' : 'disabled'}><span class="rl-e">↶</span></button>
      <button type="button" class="rl-b" data-accion="redo" aria-label="Rehacer" ${mi.redo.length ? '' : 'disabled'}><span class="rl-e">↷</span></button>
      <button type="button" class="rl-b" data-accion="rl-mas" aria-label="Más herramientas"><span class="rl-e">⋯</span></button>`;
    $('.nkpdf-cuerpo', mi.root).appendChild(r); tooltips(mi, r); posRail(mi);
    mi.root.querySelectorAll('[data-modo]').forEach((x) => x.classList.toggle('on', x.dataset.modo === (GRUPO[mi.modo] || mi.modo)));
    const gr = $('.rl-grip', r);
    gr.addEventListener('pointerdown', (e) => {
      e.preventDefault(); cerrarFly(); const cr = $('.nkpdf-cuerpo', mi.root).getBoundingClientRect(), rr = r.getBoundingClientRect(), dx = e.clientX - rr.left, dy = e.clientY - rr.top;
      try { gr.setPointerCapture(e.pointerId); } catch (_) {}
      const mv = (ev) => {
        const x = Math.max(4, Math.min(cr.width - rr.width - 4, ev.clientX - cr.left - dx)), y = Math.max(4, Math.min(cr.height - rr.height - 4, ev.clientY - cr.top - dy));
        r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.right = 'auto'; mi._rp = { x: Math.round(x), y: Math.round(y) };
      };
      const up = () => { gr.removeEventListener('pointermove', mv); gr.removeEventListener('pointerup', up); gr.removeEventListener('pointercancel', up); if (mi._rp) { const u = uiPrefs(); u.pos = mi._rp; guardarUi(u); } };
      gr.addEventListener('pointermove', mv); gr.addEventListener('pointerup', up); gr.addEventListener('pointercancel', up);
    });
  }

  // ---------- mano, formas y sellos ----------
  function arrastrarMano(e) {
    e.preventDefault(); cerrarPop(); const sc = S.scroll; let x0 = e.clientX, y0 = e.clientY; sc.classList.add('arr');
    const mv = (ev) => { sc.scrollLeft -= ev.clientX - x0; sc.scrollTop -= ev.clientY - y0; x0 = ev.clientX; y0 = ev.clientY; };
    const fin = () => { sc.classList.remove('arr'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
  }
  function dibujarForma(e, mi, pg) {
    e.preventDefault(); cerrarPop();
    const k = S.forma || 'flecha', b0 = pg.el.getBoundingClientRect(), W = b0.width, H = b0.height, gr = Math.max(2, Math.min(14, S.tam / 4));
    const norm = (ev) => [Math.min(1, Math.max(0, (ev.clientX - b0.left) / W)), Math.min(1, Math.max(0, (ev.clientY - b0.top) / H))];
    const a = norm(e); let b = a.slice();
    const live = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); live.setAttribute('class', 'nk-live nk-live-f'); live.setAttribute('width', W); live.setAttribute('height', H);
    const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pa.setAttribute('fill', 'none'); pa.setAttribute('stroke', colorDe(S.color));
    pa.setAttribute('stroke-width', gr); pa.setAttribute('stroke-linecap', 'round'); pa.setAttribute('stroke-linejoin', 'round'); live.appendChild(pa); pg.el.appendChild(live);
    const ajustar = (ev) => {
      let q = norm(ev);
      if (ev.shiftKey) {
        const dx = (q[0] - a[0]) * W, dy = (q[1] - a[1]) * H;
        if (k === 'linea' || k === 'flecha' || k === 'flecha2') { const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12), len = Math.hypot(dx, dy); q = [a[0] + Math.cos(ang) * len / W, a[1] + Math.sin(ang) * len / H]; }
        else { const l = Math.max(Math.abs(dx), Math.abs(dy)); q = [a[0] + Math.sign(dx || 1) * l / W, a[1] + Math.sign(dy || 1) * l / H]; }
      }
      return [Math.min(1, Math.max(0, q[0])), Math.min(1, Math.max(0, q[1]))];
    };
    const redib = () => pa.setAttribute('d', dForma({ k, a, b, w: gr / W }, W, H));
    const mover = (ev) => { b = ajustar(ev); redib(); };
    const fin = async (ev) => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin);
      live.remove(); if (S !== mi) return;
      b = ajustar(ev);
      if (Math.hypot((b[0] - a[0]) * W, (b[1] - a[1]) * H) < 6) return;   // un toque sin arrastrar no dibuja nada
      const f4 = (q) => [+q[0].toFixed(4), +q[1].toFixed(4)];
      const m = { pagina: pg.num, color: colorGuardar(S.color), texto: NOM_FORMA[k] || 'Forma', rects: [{ t: 's', k, a: f4(a), b: f4(b), w: +(gr / W).toFixed(5) }] };
      S.marcas.push(m); reg({ t: 'add', ms: [m] }); pintarMarcas(pg); actualizarBarra(); panel(); await guardarMarca(m);
    };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
  }
  const NOM_FORMA = { linea: 'Línea', flecha: 'Flecha', flecha2: 'Flecha doble', rect: 'Rectángulo', circulo: 'Óvalo', nube: 'Nube' };
  async function colocarSello(e) {
    const pg = paginaBajo(e); if (!pg || !pg.hecho || (S.soloLapiz && e.pointerType === 'touch')) return;
    const b = pg.el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, sz = Math.max(18, S.tam * 1.5) / b.width;
    const m = { pagina: pg.num, color: colorGuardar(S.color), texto: 'Sello ' + (S.sello || '✓'), rects: [{ t: 'g', g: S.sello || '✓', x: +x.toFixed(4), y: +y.toFixed(4), s: +sz.toFixed(4) }] };
    S.marcas.push(m); reg({ t: 'add', ms: [m] }); pintarMarcas(pg); actualizarBarra(); panel(); await guardarMarca(m);
  }

  // ---------- cartel para repasar con flashcards ----------
  function statsSesion(s) {
    let p = 0, seg = 0;
    if (s.tl) Object.values(s.tl.tp).forEach((v) => { if (window.NikaTiempo && window.NikaTiempo.valido(v)) { p++; seg += v; } });
    return { paginas: p, minutos: seg / 60 };
  }
  function cartelFlashcards(s, completo, host) {
    if (!window.NikaCartelFC || s.fcAvisado) return;
    const st = statsSesion(s);
    s.fcAvisado = true;
    window.NikaCartelFC.mostrar({ fileId: s.fileId, titulo: s.title, paginas: st.paginas, minutos: st.minutos, completo, host });
  }

  // ---------- tiempo estimado (chip de la barra + panel) ----------
  function actualizarEta() {
    if (!S || !S.tl || !window.NikaTiempo || !S.root) return;
    const T = window.NikaTiempo, b = $('.nkpdf-eta', S.root); if (!b) return;
    const e = T.estimarSesion(S.tl, S.leidas, S.n); if (!e) return;
    S.eta = e; const num = $('.nk-eta-num', b), ful = $('.nk-eta-ful', b);
    b.classList.remove('calc');
    if (!e.restantes) { b.classList.add('listo'); b.classList.remove('menos1h'); T.pintar(num, '¡Terminado!'); if (ful) ful.textContent = ''; }
    else {
      b.classList.remove('listo'); b.classList.toggle('menos1h', e.seg < 3600);
      T.pintar(num, (e.fuente === 'estandar' ? '~' : '') + T.fmt(e.seg)); if (ful) ful.textContent = 'restantes';
    }
    const p = $('.nkpdf-etapop', S.root); if (p) rellenarEta(p);
  }
  function rellenarEta(p) {
    const T = window.NikaTiempo, e = S.eta; if (!e) return;
    const t = e.tasa >= 60 ? (Math.floor(e.tasa / 60) + ' min ' + String(Math.round(e.tasa % 60)).padStart(2, '0') + ' s') : (Math.round(e.tasa) + ' s');
    p.querySelector('[data-r]').innerHTML = `<h5>⏱ ${e.restantes ? 'Te quedan ~' + T.fmt(e.seg) : '¡Terminaste este PDF!'}</h5>
      <div class="f"><span>Páginas pendientes</span><b>${e.restantes} de ${S.n}</b></div>
      <div class="f"><span>Tu ritmo</span><b>${t} por página</b></div>
      ${e.restantes ? `<div class="f"><span>Si seguís de corrido, terminás</span><b>${T.fmtFin(e.seg)}</b></div>` : ''}
      <div class="f"><span>Hoy leíste</span><b data-hoy></b></div><div class="mb"><i data-mb></i></div>
      <div class="n">${esc(T.fuenteTxt(e))}${e.nMedidas ? ' · ' + e.nMedidas + ' págs medidas' : ''}. Se recalcula solo cada 30 s mientras leés.</div>`;
    T.racha().then((r) => {
      const h = p.querySelector('[data-hoy]'), m = p.querySelector('[data-mb]'); if (!h || !m) return;
      h.textContent = Math.round(r.hoy / 60) + ' / ' + Math.round(r.meta / 60) + ' min' + (r.racha ? ' · 🔥 ' + r.racha + (r.racha === 1 ? ' día' : ' días') : '');
      requestAnimationFrame(() => { m.style.width = Math.min(100, Math.round(r.hoy / r.meta * 100)) + '%'; });
    });
  }
  function panelEta(b) {
    const ya = $('.nkpdf-etapop', S.root);
    if (ya) { ya.remove(); b.setAttribute('aria-expanded', 'false'); return; }
    if (!S.eta) { aviso('Todavía no hay datos: leé unas páginas y se calcula solo'); return; }
    const p = document.createElement('div'); p.className = 'nkpdf-etapop'; p.innerHTML = '<div data-r></div>';
    b.parentNode.appendChild(p); b.setAttribute('aria-expanded', 'true'); rellenarEta(p);
    const cierra = (ev) => { if (!p.contains(ev.target) && !b.contains(ev.target)) { p.remove(); b.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', cierra, true); } };
    setTimeout(() => document.addEventListener('pointerdown', cierra, true), 0);
  }

  function rangosPend(l) {
    const r = []; let a = 0, b = 0;
    l.forEach((n) => { if (a && n === b + 1) b = n; else { if (a) r.push([a, b]); a = b = n; } });
    if (a) r.push([a, b]); return r;
  }
  function panelPend(b) {
    const w = b.parentNode, ya = $('.nkpdf-pendpop', w);
    if (ya) { ya.remove(); b.setAttribute('aria-expanded', 'false'); return; }
    const pend = []; for (let n = 1; n <= S.n; n++) if (!S.leidas.has(n)) pend.push(n);
    const p = document.createElement('div'); p.className = 'nkpdf-pendpop';
    const cerrar = () => { p.remove(); b.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', cierra, true); };
    const cierra = (ev) => { if (!p.contains(ev.target) && !b.contains(ev.target)) cerrar(); };
    if (!pend.length) { p.innerHTML = '<h5>¡Leíste todo el PDF! 🎉</h5><div class="n">No quedan páginas pendientes.</div>'; }
    else {
      const sig = pend.find((n) => n > S.actual) || pend[0];
      p.innerHTML = `<h5>Te faltan ${pend.length} ${pend.length === 1 ? 'página' : 'páginas'}</h5><div class="n">Tocá una para ir a ella. Las que saltaste o no leíste aparecen acá.</div>
        <button type="button" class="ir" data-p="${sig}">Ir a la siguiente sin leer (pág. ${sig})</button>
        <div class="ch">${rangosPend(pend).map(([x, y]) => `<button type="button" data-p="${x}" title="Ir a la página ${x}">${x === y ? x : x + '–' + y}</button>`).join('')}</div>`;
      p.addEventListener('click', (e) => { const t = e.target.closest('[data-p]'); if (!t) return; if (window.NikaPdfNav) window.NikaPdfNav.alSaltar(S, +t.dataset.p); irA(+t.dataset.p, true); cerrar(); });
    }
    w.appendChild(p); b.setAttribute('aria-expanded', 'true');
    setTimeout(() => document.addEventListener('pointerdown', cierra, true), 0);
  }

  function paginaActual() {
    const sc = S.scroll, r = sc.getBoundingClientRect(); let mejor = S.actual, area = -1;
    S.pags.forEach((pg) => {
      const b = pg.el.getBoundingClientRect(); const v = Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top);
      if (v > area) { area = v; mejor = pg.num; }
    });
    return mejor;
  }

  function irA(n, suave) {
    n = Math.max(1, Math.min(S.n, n | 0)); const pg = S.pags[n - 1]; if (!pg) return;
    S.scroll.scrollTo({ top: pg.el.offsetTop - 10, behavior: suave ? 'smooth' : 'auto' });
  }

  function reconstruir() {
    // cambia el zoom: se vuelve a dimensionar y dibujar todo conservando la página actual
    const actual = S.actual; S.tok++;
    S.pags.forEach((pg) => { if (pg.tarea) { try { pg.tarea.cancel(); } catch (_) {} pg.tarea = null; } });
    S.pags.forEach((pg) => { pg.hecho = false; pg.cargando = false; pg.el.style.width = S.base.w * S.escala + 'px'; pg.el.style.height = S.base.h * S.escala + 'px'; });
    S.pags.forEach((pg) => S.io.unobserve(pg.el)); S.pags.forEach((pg) => S.io.observe(pg.el));
    actualizarBarra();
    requestAnimationFrame(() => irA(actual));
  }
  function ajustarAncho() {
    if (!S) return;
    const disp = Math.max(200, S.scroll.clientWidth - 28);
    const ancho = S.doble ? (disp - 14) / 2 : Math.max(280, disp);   // doble página: dos páginas y el espacio entre ambas
    S.escala = Math.max(S.doble ? 0.25 : 0.5, Math.min(8, ancho / S.base.w)); reconstruir();
  }
  // ajuste automático: si cambia el ancho del lector (ventana, panel dividido, modo teatro), la página se readapta sola
  function iniciarFit(mi) {
    let tm = null, ult = mi.scroll.clientWidth;
    mi.fitRO = new ResizeObserver(() => {
      if (!mi.autoAncho) { ult = mi.scroll.clientWidth; return; }
      clearTimeout(tm);
      tm = setTimeout(() => { if (S !== mi || !mi.autoAncho) return; const w = mi.scroll.clientWidth; if (Math.abs(w - ult) > 3) { ult = w; ajustarAncho(); } }, 160);
    });
    mi.fitRO.observe(mi.scroll);
  }


  // ---------- toque sobre marcas (texto, áreas y trazos) ----------
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
  function tocaForma(r, W, H, px, py, rpx) {
    const half = Math.max(1, r.w * W) / 2 + rpx, ax = r.a[0] * W, ay = r.a[1] * H, bx = r.b[0] * W, by = r.b[1] * H;
    if (r.k === 'linea' || r.k === 'flecha') return distSeg(px, py, ax, ay, bx, by) <= half;
    const x0 = Math.min(ax, bx), y0 = Math.min(ay, by), x1 = Math.max(ax, bx), y1 = Math.max(ay, by);
    if (r.k === 'circulo') { const rx = Math.max(1, (x1 - x0) / 2), ry = Math.max(1, (y1 - y0) / 2), d = Math.hypot((px - (x0 + rx)) / rx, (py - (y0 + ry)) / ry); return Math.abs(d - 1) * Math.min(rx, ry) <= half; }
    return distSeg(px, py, x0, y0, x1, y0) <= half || distSeg(px, py, x1, y0, x1, y1) <= half || distSeg(px, py, x1, y1, x0, y1) <= half || distSeg(px, py, x0, y1, x0, y0) <= half;
  }
  function tocaMarca(m, W, H, px, py, rpx) {
    return (m.rects || []).some((r) => {
      if (r.t === 's') return tocaForma(r, W, H, px, py, rpx);
      if (r.t === 'g') return Math.hypot(px - r.x * W, py - r.y * H) <= r.s * W / 2 + rpx;
      if (r.t === 'p') {
        const half = r.w * W / 2 + rpx; const P = r.p;
        if (P.length === 1) return Math.hypot(px - P[0][0] * W, py - P[0][1] * H) <= half;
        for (let i = 1; i < P.length; i++) if (distSeg(px, py, P[i - 1][0] * W, P[i - 1][1] * H, P[i][0] * W, P[i][1] * H) <= half) return true;
        return false;
      }
      return px >= r.x * W - rpx && px <= (r.x + r.w) * W + rpx && py >= r.y * H - rpx && py <= (r.y + r.h) * H + rpx;
    });
  }
  const marcasEn = (pg, px, py, rpx) => S.marcas.filter((m) => m.pagina === pg.num && tocaMarca(m, pg.el.offsetWidth, pg.el.offsetHeight, px, py, rpx));

  // ---------- pincel (trazo libre, tamaño ajustable) y borrador de arrastre ----------
  function paginaBajo(e) { return S.pags.find((p) => p.el.contains(e.target)); }
  function desplazarConDedo(e) {   // «Solo lápiz»: con touch-action:none el navegador no desplaza, así que lo hacemos a mano
    let y0 = e.clientY; const sc = S.scroll;
    const mv = (ev) => { sc.scrollTop -= ev.clientY - y0; y0 = ev.clientY; };
    const fin = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
  }
  function iniciarTrazo(e, mi) {
    if (S !== mi || e.button) return;
    if (S.modo === 'mano') return arrastrarMano(e);
    if (S.soloLapiz && e.pointerType === 'touch' && (S.modo === 'pincel' || S.modo === 'bor' || S.modo === 'forma')) return desplazarConDedo(e);
    const pg = paginaBajo(e); if (!pg || !pg.hecho) return;
    const sparse = pg.el.querySelectorAll('.nk-tx span').length < 8;
    const modoPincel = S.modo === 'pincel' || (S.modo === 'sub' && sparse);
    if (S.modo === 'bor') return borrarArrastrando(e, mi, pg);
    if (S.modo === 'forma') return dibujarForma(e, mi, pg);
    if (!modoPincel) return;
    e.preventDefault(); cerrarPop();
    const b0 = pg.el.getBoundingClientRect(); const W = b0.width, H = b0.height;
    const norm = (ev) => [Math.min(1, Math.max(0, (ev.clientX - b0.left) / W)), Math.min(1, Math.max(0, (ev.clientY - b0.top) / H))];
    const pts = [norm(e)];
    const live = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); live.setAttribute('class', 'nk-live'); live.setAttribute('width', W); live.setAttribute('height', H);
    const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pa.setAttribute('fill', 'none'); pa.setAttribute('stroke', colorDe(S.color));
    pa.setAttribute('stroke-width', S.tam); pa.setAttribute('stroke-linecap', 'round'); pa.setAttribute('stroke-linejoin', 'round'); live.appendChild(pa); pg.el.appendChild(live);
    const dibujar = () => pa.setAttribute('d', dTrazo(pts, W, H));
    dibujar();
    const mover = (ev) => {
      const q = norm(ev), u = pts[pts.length - 1];
      if (Math.hypot((q[0] - u[0]) * W, (q[1] - u[1]) * H) < 1.5) return;
      if (ev.shiftKey || S.recta) { pts.length = 1; }               // con Mayús (o el botón Línea recta): recta desde el inicio
      pts.push(q); dibujar();
    };
    const fin = async (ev) => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin);
      live.remove(); if (S !== mi) return;
      const lim = [pts[0]]; for (let i = 1; i < pts.length; i++) { const u = lim[lim.length - 1]; if (Math.hypot((pts[i][0] - u[0]) * W, (pts[i][1] - u[1]) * H) >= 2.5 || i === pts.length - 1) lim.push(pts[i]); }
      const m = { pagina: pg.num, color: colorGuardar(S.color), texto: 'Trazo de pincel', rects: [{ t: 'p', w: S.tam / W, p: lim.map((q) => [+q[0].toFixed(4), +q[1].toFixed(4)]) }] };
      S.marcas.push(m); reg({ t: 'add', ms: [m] }); pintarMarcas(pg); actualizarBarra(); panel(); await guardarMarca(m);
    };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
  }

  function borrarArrastrando(e, mi, pg0) {
    e.preventDefault(); cerrarPop();
    const quitadas = [];
    const pasar = (ev) => {
      const pg = S.pags.find((p) => { const b = p.el.getBoundingClientRect(); return ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom; }) || pg0;
      const b = pg.el.getBoundingClientRect(); const hit = marcasEn(pg, ev.clientX - b.left, ev.clientY - b.top, S.tam / 2);
      if (!hit.length) return;
      hit.forEach((m) => { quitadas.push(m); });
      S.marcas = S.marcas.filter((m) => !hit.includes(m)); pintarMarcas(pg); actualizarBarra(); panel();
    };
    pasar(e);
    const mover = (ev) => pasar(ev);
    const fin = async () => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin);
      if (quitadas.length) reg({ t: 'del', ms: quitadas.slice() });
      for (const m of quitadas) await borrarMarca(m);
    };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
  }

  // aro que muestra el tamaño del pincel/borrador siguiendo al cursor
  // vista previa de lo que se va a colocar (📌 o caja de texto) siguiendo al cursor, para que se sienta la herramienta antes de tocar
  function moverFantasma(e) {
    const f = $('.nkpdf-fantasma', S.root); if (!f) return;
    const r = $('.nkpdf-cuerpo', S.root).getBoundingClientRect();
    const sobrePagina = S.pags.some((p) => p.el.contains(e.target)) && !(e.target.closest && e.target.closest('.nk-an > *'));
    if (!(S.modo === 'pin' || S.modo === 'texto' || S.modo === 'sello') || e.pointerType === 'touch' || !sobrePagina || e.clientX > r.right - 6 || e.clientX < r.left || e.clientY < r.top || e.clientY > r.bottom) { f.style.display = 'none'; return; }
    f.className = 'nkpdf-fantasma ' + (S.modo === 'sello' ? 'pin' : S.modo); f.textContent = S.modo === 'pin' ? '📌' : S.modo === 'sello' ? (S.sello || '✓') : 'Escribí acá…';
    f.style.display = 'block'; f.style.left = (e.clientX - r.left) + 'px'; f.style.top = (e.clientY - r.top) + 'px';
  }
  function moverAro(e) {
    if (!S) return; moverFantasma(e); const aro = $('.nkpdf-aro', S.root); if (!aro) return;
    if (!(S.modo === 'pincel' || S.modo === 'bor')) { aro.style.display = 'none'; return; }
    const r = $('.nkpdf-cuerpo', S.root).getBoundingClientRect();
    if (e.clientX > r.right - 6 || e.clientX < r.left || e.clientY < r.top || e.clientY > r.bottom) { aro.style.display = 'none'; return; }
    aro.style.display = 'block'; aro.style.width = aro.style.height = S.tam + 'px';
    aro.style.left = (e.clientX - r.left) + 'px'; aro.style.top = (e.clientY - r.top) + 'px';
    aro.style.background = S.modo === 'pincel' ? colorDe(S.color) + '66' : 'rgba(248,113,113,.25)';
  }

  // ---------- pasar al visor de Drive y volver ----------
  function quitarVolver() { document.querySelectorAll('.nkpdf-volver').forEach((b) => b.remove()); }
  function mostrarVolver(wrapper) {
    quitarVolver();
    const toggle = document.getElementById('nika-modo-visor'); if (toggle && toggle.style.display !== 'none' && toggle.children.length) return;   // ya hay selector en el encabezado
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nkpdf-volver'; b.innerHTML = '📖 Abrir con el lector NikaMed';
    b.addEventListener('click', () => { b.remove(); if (ultimoOp) abrir(ultimoOp); });
    wrapper.appendChild(b);
  }
  function aDrive() {
    const mi = S; if (!mi) return; const f = mi.fallback, w = mi.wrapper; const ifr = $('iframe', w);
    cerrar(); if (ifr) ifr.style.display = '';
    if (f) f('manual');
    mostrarVolver(w);
  }

  // ---------- subrayar / borrar ----------
  function cerrarPop() { const p = $('.nkpdf-pop'); if (p) p.remove(); }
  function popover(x, y, html, alClick) {
    cerrarPop();
    const p = document.createElement('div'); p.className = 'nkpdf-pop'; p.innerHTML = html;
    p.style.left = Math.max(8, Math.min(window.innerWidth - 230, x - 100)) + 'px'; p.style.top = Math.max(8, y) + 'px';
    p.addEventListener('mousedown', (e) => e.preventDefault());
    p.addEventListener('click', (e) => { const t = e.target.closest('[data-c],[data-x]'); if (t) alClick(t); });
    (document.fullscreenElement || document.body).appendChild(p);
    // con los botones nuevos (Definir, Buscar) es más ancho: se vuelve a acomodar para que nunca se pase del borde
    p.style.left = Math.max(8, Math.min(window.innerWidth - p.offsetWidth - 8, parseFloat(p.style.left))) + 'px';
  }

  function recolectar() {
    const sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const rango = sel.getRangeAt(0);
    if (!S.scroll.contains(rango.commonAncestorContainer)) return null;
    const texto = sel.toString().replace(/\s+/g, ' ').trim(); if (!texto) return null;
    const porPagina = new Map();
    Array.from(rango.getClientRects()).forEach((r) => {
      if (r.width < 2 || r.height < 2) return;
      const pg = S.pags.find((p) => { const b = p.el.getBoundingClientRect(); const cy = r.top + r.height / 2, cx = r.left + r.width / 2; return cy >= b.top && cy <= b.bottom && cx >= b.left && cx <= b.right; });
      if (!pg) return;
      const b = pg.el.getBoundingClientRect();
      const q = { x: (r.left - b.left) / b.width, y: (r.top - b.top) / b.height, w: r.width / b.width, h: r.height / b.height };
      if (!porPagina.has(pg.num)) porPagina.set(pg.num, []);
      porPagina.get(pg.num).push(q);
    });
    return porPagina.size ? { sel, rango, texto, porPagina } : null;
  }

  async function aplicarSubrayado(d, color, estilo) {
    const nuevas = [];
    d.porPagina.forEach((rects, num) => { nuevas.push({ pagina: num, color, texto: d.texto.slice(0, 600), rects: estilo === 'u' || estilo === 't' ? rects.map((r) => Object.assign({}, r, { e: estilo })) : rects }); });
    cerrarPop(); d.sel.removeAllRanges();
    if (nuevas.length) reg({ t: 'add', ms: nuevas });
    for (const m of nuevas) {
      S.marcas.push(m); const pg = S.pags[m.pagina - 1]; if (pg) pintarMarcas(pg);
      await guardarMarca(m);
    }
    actualizarBarra(); panel();
  }

  function seleccion() {
    if (!S || ['bor', 'pincel', 'forma', 'mano', 'sello'].includes(S.modo)) return;
    const d = recolectar(); if (!d) return;
    if (S.modo === 'sub') { aplicarSubrayado(d, colorGuardar(S.color), S.subE); return; }
    const fin = d.rango.getBoundingClientRect();
    // si lo seleccionado es una palabra o una frase corta: además de elegir un color se puede definirla o buscarla en el PDF
    const corto = !!(window.NikaDicc && d.texto && d.texto.length <= 90 && !/\n/.test(d.texto.trim()));
    popover(fin.left + fin.width / 2, fin.bottom + 8,
      favoritos().map((c) => `<span class="c" data-c="${c}" title="Subrayar con este color" style="background:${c}"></span>`).join('')
        + (corto ? '<button class="x" data-x="def" title="Definición de la palabra seleccionada (D)">📖 Definir</button><button class="x" data-x="bus" title="Buscar esta palabra en todo el PDF">🔍 Buscar</button>' : '')
        + '<button class="x" data-x="cancelar">✕</button>',
      (t) => {
        if (t.dataset.x === 'def') { cerrarPop(); definirTexto(d.texto, fin); return; }
        if (t.dataset.x === 'bus') { cerrarPop(); buscarEnPdf(d.texto); return; }
        if (t.dataset.x) { cerrarPop(); return; }
        S.color = t.dataset.c; marcarColor(); aplicarSubrayado(d, colorGuardar(t.dataset.c));
      });
  }
  // ---------- diccionario y búsqueda de lo seleccionado ----------
  function buscarEnPdf(texto) {
    const q = window.NikaDicc ? window.NikaDicc.limpiar(texto) : String(texto || '').trim();
    if (!q) return;
    if (window.NikaPdfX && window.NikaPdfX.buscar) window.NikaPdfX.buscar(S, q); else aviso('La búsqueda no está disponible en este momento');
  }
  function definirTexto(texto, rect) {
    if (!S || !window.NikaDicc) return;
    window.NikaDicc.abrir({ texto, rect, root: S.root, alBuscar: (q) => buscarEnPdf(q), alNota: notaDeDiccionario });
  }
  // desde el boton de la barra: usa la seleccion si hay, si no pide la palabra
  function abrirDiccionario() {
    if (!S || !window.NikaDicc) return;
    const sel = window.getSelection && window.getSelection(), t = sel && !sel.isCollapsed ? String(sel).replace(/\s+/g, ' ').trim() : '';
    if (t && t.length <= 90) { definirTexto(t, null); return; }
    window.NikaDicc.pedir({ root: S.root, alBuscar: (q) => buscarEnPdf(q), alNota: notaDeDiccionario });
  }
  async function notaDeDiccionario(titulo, texto) {
    if (!window.NikaPdfNotas || !window.NikaPdfNotas.rapida) { aviso('Las notas no están disponibles en este momento'); throw new Error('sin notas'); }
    await window.NikaPdfNotas.rapida(S, titulo, texto);
    aviso('Guardado en tus notas ✓ (pág. ' + (S.actual || 1) + ')');
  }
  function definirSeleccion() {
    const sel = window.getSelection && window.getSelection(), t = sel ? String(sel).trim() : '';
    if (!t || sel.isCollapsed) { abrirDiccionario(); return; }
    if (t.length > 90 || /\n/.test(t)) { aviso('Seleccioná solo la palabra o una frase corta para definirla'); return; }
    definirTexto(t, sel.getRangeAt(0).getBoundingClientRect());
  }

  // ---------- deshacer / rehacer ----------
  function botonesUndo() {
    if (!S) return;
    // hay un deshacer/rehacer en la barra de arriba y otro en la barra vertical: se actualizan todos
    S.root.querySelectorAll('[data-accion="undo"]').forEach((b) => { b.disabled = !S.undo.length; });
    S.root.querySelectorAll('[data-accion="redo"]').forEach((b) => { b.disabled = !S.redo.length; });
  }
  function reg(a) { S.undo.push(a); if (S.undo.length > 100) S.undo.shift(); S.redo = []; botonesUndo(); }
  async function quitarMs(ms) { S.marcas = S.marcas.filter((x) => !ms.includes(x)); repintarTodas(); actualizarBarra(); for (const m of ms) await borrarMarca(m); }
  async function ponerMs(ms) { ms.forEach((m) => { delete m.id; delete m.local; S.marcas.push(m); }); repintarTodas(); actualizarBarra(); for (const m of ms) await guardarMarca(m); }
  async function fijarColor(m, c) {
    m.color = c; repintarTodas();
    if (m.id && !m.local && S.uid) { try { await cliente().from('pdf_subrayados').update({ color: c }).eq('id', m.id); setTimeout(guardarCopia, 50); } catch (_) {} }
    else lsSet('hl', S.fileId, S.marcas.filter((x) => x.local));
  }
  async function aplicar(a, dir) {      // dir: 1 = rehacer, -1 = deshacer
    if (a.t === 'add') return dir < 0 ? quitarMs(a.ms) : ponerMs(a.ms);
    if (a.t === 'del') return dir < 0 ? ponerMs(a.ms) : quitarMs(a.ms);
    if (a.t === 'color') return fijarColor(a.m, dir < 0 ? a.de : a.a);
  }
  async function deshacer() {
    if (!S || !S.undo.length) { aviso('No hay nada para deshacer'); return; }
    const a = S.undo.pop(); S.redo.push(a); botonesUndo(); S.sel = null; await aplicar(a, -1); aviso('Deshecho');
  }
  async function rehacer() {
    if (!S || !S.redo.length) { aviso('No hay nada para rehacer'); return; }
    const a = S.redo.pop(); S.undo.push(a); botonesUndo(); S.sel = null; await aplicar(a, 1); aviso('Rehecho');
  }
  function aviso(t) {
    if (!S) return; let a = $('.nkpdf-aviso', S.root); if (!a) { a = document.createElement('div'); a.className = 'nkpdf-aviso'; S.root.appendChild(a); }
    a.textContent = t; a.classList.add('on'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('on'), 1400);
  }
  const ATAJOS = [['↑  ↓', 'Bajar o subir en el documento (con Mayús, más rápido)'], ['Re Pág  Av Pág  Espacio', 'Subir o bajar una pantalla'], ['Inicio  Fin', 'Ir al principio o al final'], ['V', 'Seleccionar'], ['D', 'Definir la palabra seleccionada (diccionario)'], ['G', 'Ir a una página (escribí el número y Enter)'], ['N', 'Mano: mover la página'], ['B', 'Ocultar o mostrar la barra de arriba'], ['H', 'Subrayar'], ['P / A', 'Pincel'], ['E', 'Borrador'], ['T', 'Texto sobre el PDF'], ['M', 'Marcador 📌 con nota'], ['1 – 6', 'Tus colores favoritos'], ['[  ]', 'Tamaño del pincel y borrador'],
    ['K', 'Marcador 🔖 en la página (o quitarlo)'], ['Alt + ←  /  Alt + →', 'Volver / Adelante tras un salto (vínculo, índice, marcador)'], ['Mayús (al trazar)', 'Línea recta desde donde empezás'], ['Ctrl + F', 'Buscar texto dentro del PDF'], ['Ctrl + Z', 'Deshacer'], ['Ctrl + Y', 'Rehacer'], ['Supr', 'Borrar la marca seleccionada (tocala antes)'],
    ['Esc', 'Cerrar menú / deseleccionar / salir del modo teatro'], ['+  −', 'Acercar / alejar (hasta 800 %)'], ['Ctrl + rueda', 'Zoom con el mouse o el trackpad'], ['0', 'Ajustar al ancho de la pantalla'], ['F', 'Pantalla completa'], ['?', 'Ver esta ayuda']];
  function atajos() {
    if (!S) return; const ya = $('.nkpdf-atajos', S.root); if (ya) { ya.remove(); return; }
    const d = document.createElement('div'); d.className = 'nkpdf-atajos';
    d.innerHTML = '<div><h4><span>⌨ Atajos de teclado</span><button aria-label="Cerrar">✕</button></h4>' + ATAJOS.map((a) => `<p><kbd>${esc(a[0])}</kbd><span>${esc(a[1])}</span></p>`).join('') + '</div>';
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('button')) d.remove(); });
    S.root.appendChild(d);
  }
  async function eliminar(m) {
    reg({ t: 'del', ms: [m] }); if (S.sel === m) S.sel = null;
    S.marcas = S.marcas.filter((x) => x !== m); repintarTodas(); actualizarBarra(); await borrarMarca(m);
  }

  function clickEnMarca(e) {
    if (S && S.modo === 'sello') { colocarSello(e); return; }
    if (S && (S.modo === 'texto' || S.modo === 'pin')) {
      const pg0 = paginaBajo(e);
      if (pg0 && pg0.hecho && !e.target.closest('.nk-an > *') && window.NikaPdfAnot && !(S.soloLapiz && e.pointerType === 'touch')) window.NikaPdfAnot.colocar(S, e, pg0, S.modo);
      return;
    }
    if (!S || !window.getSelection().isCollapsed) return;
    if (['bor', 'pincel', 'forma', 'mano', 'sello'].includes(S.modo)) return;
    const pg = paginaBajo(e); if (!pg) { cerrarPop(); return; }
    const b = pg.el.getBoundingClientRect();
    const hit = marcasEn(pg, e.clientX - b.left, e.clientY - b.top, 3); const m = hit[hit.length - 1];
    if (!m) { cerrarPop(); return; }
    S.sel = m;
    if (S.modo === 'sub') return;
    const conTexto = m.texto && !esTrazo(m) && !m.area;
    popover(e.clientX, e.clientY + 10,
      favoritos().map((c) => `<span class="c" data-c="${c}" title="Cambiar a este color" style="background:${c}"></span>`).join('') + (conTexto ? '<button class="x" data-x="copiar">📋 Copiar</button>' : '') + '<button class="x" data-x="borrar">🗑 Borrar</button>',
      async (t) => {
        cerrarPop();
        if (t.dataset.x === 'borrar') { eliminar(m); return; }
        if (t.dataset.x === 'copiar') { try { await navigator.clipboard.writeText(m.texto); } catch (_) {} return; }
        if (t.dataset.c && colorDe(t.dataset.c) !== colorDe(m.color)) {
          const nuevo = colorGuardar(t.dataset.c);
          reg({ t: 'color', m, de: m.color, a: nuevo }); await fijarColor(m, nuevo);
        }
      });
  }

  // ---------- modos, colores, panel ----------
  const AYUDA = {
    sel: 'Seleccioná texto para subrayarlo · tocá un subrayado para cambiarle el color o borrarlo',
    sub: 'Modo subrayar: lo que selecciones se subraya al instante · en páginas escaneadas (sin texto) funciona como pincel',
    pincel: 'Pincel: arrastrá para marcar a mano alzada (consejo: mantené Mayús, o activá el botón Línea recta, para trazar una recta desde donde empezás) · ajustá el tamaño con el deslizador o con [ y ] · sirve en cualquier PDF, también escaneados',
    texto: 'Texto: tocá un lugar de la página y escribí · arrastrá ⠿ para moverlo · el círculo violeta cambia el ancho · usá la barra oscura para letra, color, etiquetas, compartir o borrar',
    pin: 'Marcador: tocá un lugar de la página y se abre una nota atada a ese punto · después tocá el 📌 para leerla o editarla · se sincroniza con tus Notas de lectura',
    bor: 'Borrador: pasalo por encima de lo marcado (texto, pincel o áreas) para quitarlo · ajustá el tamaño con el deslizador o con [ y ]',
    mano: 'Mano: arrastrá la página para moverte, como en Adobe · volvé a Seleccionar con la tecla V',
    forma: 'Forma: arrastrá sobre la página para dibujarla (con Mayús sale recta o cuadrada) · el color y el grosor se cambian cuando quieras',
    sello: 'Sello: tocá donde quieras poner el símbolo (✓ ✗ •) · el tamaño se ajusta con el deslizador',
  };
  const GRUPO = { sel: 'sel', mano: 'sel', sub: 'sub', pincel: 'pincel', forma: 'forma', texto: 'texto', sello: 'texto', pin: 'pin', bor: 'bor' };
  function modo(m) {
    S.modo = m; cerrarPop(); cerrarFly();
    S.root.classList.remove('m-sel', 'm-sub', 'm-bor', 'm-area', 'm-pincel', 'm-texto', 'm-pin', 'm-mano', 'm-forma', 'm-sello'); if (S.modo !== 'texto' && window.NikaPdfAnot) window.NikaPdfAnot.deseleccionar(); const aro0 = $('.nkpdf-aro', S.root); if (aro0) aro0.style.display = 'none'; S.root.classList.add('m-' + m); const fan = $('.nkpdf-fantasma', S.root); if (fan) fan.style.display = 'none';
    S.root.querySelectorAll('[data-modo]').forEach((b) => b.classList.toggle('on', b.dataset.modo === (GRUPO[m] || m)));
    const h = $('.nkpdf-hint span', S.root); if (h) h.textContent = AYUDA[m];
  }
  function marcarColor() {
    const sw = $('.rl-color span', S.root); if (sw) sw.style.background = colorDe(S.color);
    S.root.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('on', b.dataset.color === S.color));
  }
  function panel(forzar) {
    const p = $('.nkpdf-panel', S.root); if (!p) return;
    if (typeof forzar === 'boolean') { S.panelAbierto = forzar; p.classList.toggle('on', forzar); S.root.querySelector('[data-accion="lista"]').classList.toggle('on', forzar); }
    if (!S.panelAbierto) return;
    const lista = $('.nkpdf-lista', p);
    const ms = S.marcas.slice().sort((a, b) => a.pagina - b.pagina);
    lista.innerHTML = ms.length ? '' : '<div class="nkpdf-vacio">Todavía no subrayaste nada en este archivo.<br>Elegí la herramienta 🖍 Subrayar y seleccioná un texto.</div>';
    ms.forEach((m) => {
      const it = document.createElement('div'); it.className = 'nkpdf-item'; it.style.setProperty('--c', colorDe(m.color));
      it.innerHTML = `<small><span>Página ${m.pagina}</span><button title="Borrar subrayado">🗑</button></small><p>${esc(m.texto || (esTrazo(m) ? 'Trazo de pincel' : m.area ? 'Área marcada' : ''))}</p>`;
      it.addEventListener('click', (e) => { if (e.target.closest('button')) { eliminar(m); return; } irA(m.pagina, true); });
      lista.appendChild(it);
    });
  }

  // ---------- pantalla completa ----------
  function contenedor() { return S && S.wrapper.closest('#nika-inline-viewer-container'); }
  function enPantalla() { const c = contenedor(); return !!(c && (document.fullscreenElement === c || c.classList.contains('nkpdf-fsfix'))); }
  function actualizarFs(reajustar) {
    if (!S) return;
    const on = enPantalla();
    const b = $('[data-accion="fs"]', S.root); if (b) { b.innerHTML = (on ? ICO.fsx : ICO.fs) + `<span class="nkpdf-txt">${on ? 'Salir' : 'Pantalla completa'}</span>`; b.classList.toggle('on', on); }
    const fb = document.getElementById('nika-fs-btn'); if (fb) fb.innerText = on ? 'Restaurar Pantalla' : 'Pantalla Completa';
    actualizarMini();
    if (reajustar) setTimeout(() => { if (S) ajustarAncho(); }, 250);
  }

  // ---------- modo teatro (el lector ocupa toda la ventana, sin pantalla completa del navegador) ----------
  function enTeatro() { const c = contenedor(); return !!(c && c.classList.contains('nkpdf-teatro')); }
  // el visor se pasa al <body> mientras dura el teatro: así ningún contenedor de la página (con transform, animación o scroll propio) lo descoloca
  function moverATeatro(c) {
    if (c._ph) return;
    c._ph = document.createComment('nkpdf-teatro'); c.parentNode.insertBefore(c._ph, c); document.body.appendChild(c);
  }
  function devolverDeTeatro(c) {
    if (!c || !c._ph) return;
    if (c._ph.parentNode) { c._ph.parentNode.insertBefore(c, c._ph); c._ph.remove(); }
    c._ph = null;
  }
  function teatro(on, silencioso) {
    const c = contenedor(); if (!c || !S) return;
    if (on === undefined) on = !enTeatro();
    if (on === enTeatro()) return;
    if (on && enPantalla()) pantalla();
    if (on) { moverATeatro(c); if (window.NikaPdfNav) window.NikaPdfNav.sesionInicio(S); } else devolverDeTeatro(c);
    c.classList.toggle('nkpdf-teatro', on);
    document.documentElement.classList.toggle('nkpdf-sin-scroll', on);
    const b = $('[data-accion="teatro"]', S.root);
    if (b) { b.innerHTML = (on ? ICO.teatrox : ICO.teatro) + `<span class="nkpdf-txt">${on ? 'Salir del teatro' : 'Teatro'}</span>`; b.classList.toggle('on', on); b.title = on ? 'Salir del modo teatro (Esc)' : 'Modo teatro: el lector ocupa toda la ventana'; }
    actualizarMini();
    setTimeout(() => { if (S) ajustarAncho(); }, 220);
    if (on) aviso('Modo teatro · salís con Esc o con el botón');
    else if (!silencioso && window.NikaPdfNav) setTimeout(() => { if (S) window.NikaPdfNav.sesionFin(S); }, 350);
    else aviso('Modo teatro desactivado');
  }
  // Pomodoro dentro de la barra de arriba del lector: aparece solo cuando está ampliado (teatro o pantalla completa), donde no se ve el del campus
  const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>', PAUSA = '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';
  function quitarMini() {
    if (!S) return;
    if (S._miniOff) { S._miniOff(); S._miniOff = null; }
    const m = $('.nkpdf-pomo', S.root); if (m) m.remove();
  }
  function actualizarMini() {
    if (!S) return;
    const quiere = !!(window.PomodoroEngine && (enTeatro() || enPantalla()));
    const hay = $('.nkpdf-pomo', S.root);
    if (!quiere) { if (hay) quitarMini(); return; }
    if (!hay) montarMini();
  }
  function montarMini() {
    const E = window.PomodoroEngine, ref = $('[data-accion="notas"]', S.root), grupo = ref && ref.parentElement; if (!E || !grupo) return;
    const g = document.createElement('div'); g.className = 'nkpdf-grupo nkpdf-pomo'; g.setAttribute('role', 'timer'); g.setAttribute('aria-label', 'Pomodoro');
    g.innerHTML = '<span class="mp-d"></span><b class="mp-t">--:--</b><span class="mp-f"></span><span class="mp-m"></span><button type="button" class="mp-pp" aria-label="Iniciar o pausar el Pomodoro"></button>';
    grupo.parentNode.insertBefore(g, grupo);
    const pintar = () => {
      let st; try { st = E.getState(); } catch (_) { return; }
      const run = st.status === 'running', invitado = !!(st.shared && st.shared.role === 'guest');
      g.classList.toggle('descanso', st.mode === 'break'); g.classList.toggle('pausa', st.status !== 'running');
      $('.mp-t', g).textContent = E.formatTime ? E.formatTime(st.remainingSeconds || 0) : '--:--';
      const fase = (st.mode === 'break' ? 'Descanso' : 'Estudio') + (st.status === 'paused' ? ' · pausa' : st.status === 'idle' ? ' · sin iniciar' : '');
      $('.mp-f', g).textContent = fase;
      const tema = st.mode === 'break' ? '' : (E.formatTema ? E.formatTema(st) : '');
      // meta del día: lo ya acreditado + lo que va de este bloque de estudio
      let meta = '', cumplida = false;
      try {
        const goal = (E.getPrefs && E.getPrefs().goalMin) || 0;
        if (goal > 0) {
          let hecho = E.getTodayMinutes ? E.getTodayMinutes() : 0;
          if (st.mode === 'work' && st.status !== 'idle' && st.durationMin) hecho += Math.max(0, Math.floor((st.durationMin * 60 - (st.remainingSeconds || 0)) / 60));
          const falta = Math.ceil(goal - hecho); cumplida = falta <= 0;
          meta = cumplida ? '🎯 Meta cumplida' : 'Meta: faltan ' + (falta >= 60 ? Math.floor(falta / 60) + ' h' + (falta % 60 ? ' ' + (falta % 60) + ' min' : '') : falta + ' min');
        }
      } catch (_) {}
      const mm = $('.mp-m', g); mm.textContent = meta; mm.classList.toggle('ok', cumplida);
      g.title = 'Pomodoro · ' + fase + (tema ? ' · ' + tema : '') + (meta ? ' · ' + meta : '');
      const pp = $('.mp-pp', g); pp.innerHTML = run ? PAUSA : PLAY; pp.style.display = invitado ? 'none' : ''; pp.title = run ? 'Pausar' : 'Iniciar';
    };
    $('.mp-pp', g).addEventListener('click', () => { try { const st = E.getState(); if (st.shared && st.shared.role === 'guest') return; if (st.status === 'running') E.pause(); else E.start(); } catch (_) {} pintar(); });
    const off1 = E.on('tick', pintar), off2 = E.on('change', pintar);
    window.addEventListener('nika:meta-actualizada', pintar);
    S._miniOff = () => { try { off1(); off2(); } catch (_) {} window.removeEventListener('nika:meta-actualizada', pintar); };
    pintar();
  }
  function pantalla() {
    const c = contenedor(); if (!c) return;
    if (enTeatro()) teatro(false, true);   // teatro y pantalla completa no van juntos
    if (document.fullscreenElement === c) { document.exitFullscreen().catch(() => {}); return; }
    if (c.classList.contains('nkpdf-fsfix')) { quitarFicticia(c); actualizarFs(true); return; }
    if (c.requestFullscreen) c.requestFullscreen().catch(() => ficticia(c)); else ficticia(c);
  }
  function ficticia(c) {          // respaldo (iOS u otros sin Fullscreen API): capa fija por encima de todo
    c.dataset.estilo = c.getAttribute('style') || ''; c.classList.add('nkpdf-fsfix', 'is-fs');
    c.style.cssText += ';position:fixed;inset:0;width:100vw;height:100dvh;margin:0;border-radius:0;z-index:2147483000;background:#fff';
        actualizarFs(true);
  }
  function quitarFicticia(c) {
    c.classList.remove('nkpdf-fsfix', 'is-fs'); c.setAttribute('style', c.dataset.estilo || '');
      }
  document.addEventListener('fullscreenchange', () => { if (S) actualizarFs(true); });

  // ---------- UI ----------
  function toast(texto, boton, alClick) {
    const t = document.createElement('div'); t.className = 'nkpdf-toast';
    t.innerHTML = `<span>${esc(texto)}</span><button>${esc(boton)}</button><button class="z" aria-label="Cerrar">✕</button>`;
    t.querySelector('button').addEventListener('click', () => { alClick(); t.remove(); });
    t.querySelector('.z').addEventListener('click', () => t.remove());
    S.root.appendChild(t); setTimeout(() => t.remove(), 14000);
  }

  function mensaje(root, html) {
    let m = $('.nkpdf-msg', root); if (!m) { m = document.createElement('div'); m.className = 'nkpdf-msg'; root.appendChild(m); }
    m.innerHTML = html; return m;
  }

  // Pantalla de carga: el robot Nika explica qué se está haciendo y por qué demora (más si el archivo pesa mucho)
  const ROBOT = '<svg viewBox="0 0 200 230" aria-hidden="true"><defs><linearGradient id="nkrB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#eef2f7"/><stop offset="1" stop-color="#cdd7e3"/></linearGradient><linearGradient id="nkrV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16395f"/><stop offset="1" stop-color="#08162b"/></linearGradient></defs><ellipse cx="100" cy="222" rx="36" ry="6.5" fill="#020617" opacity=".25"/><g class="rb-bq"><path d="M62 134 C48 136 38 152 40 172 C41 183 53 185 59 176 C66 162 68 146 68 138 Z" fill="url(#nkrB)" stroke="#c4d0dd" stroke-width="1.6"/></g><g class="rb-bs"><path d="M138 134 C152 136 162 152 160 172 C159 183 147 185 141 176 C134 162 132 146 132 138 Z" fill="url(#nkrB)" stroke="#c4d0dd" stroke-width="1.6"/></g><path d="M62 152 C62 130 80 122 100 122 C120 122 138 130 138 152 C138 184 124 208 100 208 C76 208 62 184 62 152 Z" fill="url(#nkrB)" stroke="#c4d0dd" stroke-width="1.6"/><circle cx="100" cy="190" r="6.5" fill="#38bdf8"/><path d="M100 186v8M96 190h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><rect x="22" y="64" width="19" height="40" rx="9.5" fill="#cfd8e3" stroke="#b3c0ce" stroke-width="1.4"/><rect x="159" y="64" width="19" height="40" rx="9.5" fill="#cfd8e3" stroke="#b3c0ce" stroke-width="1.4"/><rect x="32" y="38" width="136" height="90" rx="42" fill="url(#nkrB)" stroke="#c4d0dd" stroke-width="1.6"/><rect x="45" y="52" width="110" height="64" rx="30" fill="url(#nkrV)"/><path class="rb-ojo" d="M66 92 a14 14 0 0 1 28 0 Z" fill="#35e0f7"/><path class="rb-ojo" d="M106 92 a14 14 0 0 1 28 0 Z" fill="#35e0f7"/><path class="rb-boca" d="M91 99 Q100 112 109 99 Q100 103 91 99 Z" fill="#35e0f7" stroke="#35e0f7" stroke-width="2" stroke-linejoin="round"/></svg>';
  const fmtMB = (b) => b >= 1e9 ? (b / 1e9).toFixed(2).replace('.', ',') + ' GB' : Math.round(b / 1e6) + ' MB';
  function cargaUI(root) {
    root.querySelector('.nkpdf-msg')?.remove();
    const m = document.createElement('div'); m.className = 'nkpdf-msg';
    m.innerHTML = `<div class="nkpdf-carga"><div class="nkpdf-robot">${ROBOT}</div><span class="nkpdf-peso" hidden></span><div class="nkpdf-globo" aria-live="polite"><span>¡Hola! Soy Nika 🤖 Estoy conectando con Drive para traerte el PDF…</span></div><div class="nkpdf-barra"><b></b></div><div class="nkpdf-stat">Conectando…</div><button type="button" class="nkpdf-orig" hidden style="margin-top:12px;border:1px solid rgba(124,58,237,.45);background:transparent;color:inherit;border-radius:999px;padding:7px 16px;font:inherit;font-weight:700;font-size:.78rem;cursor:pointer">Ver el original en Drive mientras tanto</button></div>`;
    root.appendChild(m);
    const q = (s) => m.querySelector(s);
    const orig = q('.nkpdf-orig'), globo = q('.nkpdf-globo span'), barra = q('.nkpdf-barra b'), stat = q('.nkpdf-stat'), peso = q('.nkpdf-peso');
    const CONECTA = ['¡Hola! Soy Nika 🤖 Estoy conectando con Drive para traerte el PDF…', 'Buscando tu archivo en Drive 🔎', 'Ya casi: pidiendo el archivo al servidor…', 'Tu progreso y tus marcas se guardan solos en tu cuenta ✨', 'Consejo: el Pincel marca mejor que Subrayar y sirve en cualquier PDF 🖍️'];
    const GENERAL = ['Descargando tu PDF… ya falta menos 📥', 'Tip: con las teclas 1 a 6 cambiás de color rápido 🎨', 'Tip: el botón ⏱ te dice cuánto te falta para terminar este PDF', 'Tip: con 🧹 Limpiar borrás marcas por página, rango o color', 'Mientras esperás, estirá un poco el cuello 😄'];
    let conv = false, tPag0 = 0, frases = CONECTA, k = 0, timer = null, anim = null, t0 = Date.now(), tot = 0, real = 0, falso = 2, tope = 24, fase = 'conecta', n = 0;
    const decir = (t) => { globo.parentNode.style.animation = 'none'; void globo.offsetWidth; globo.parentNode.style.animation = ''; globo.textContent = t; };
    const rotar = () => { if (!m.isConnected) { clearInterval(timer); clearInterval(anim); return; } if (!frases.length) return; k = (k + 1) % frases.length; decir(frases[k]); };
    // la barra nunca se queda quieta: avanza despacito hacia un tope según la fase y la descarga real la empuja cuando hay datos
    const pintar = () => {
      if (!m.isConnected) { clearInterval(anim); return; }
      falso += (tope - falso) * 0.035;
      barra.style.width = Math.max(3, Math.min(100, Math.max(real, falso))) + '%';
      if (fase === 'conecta') stat.textContent = 'Conectando con Drive… ' + Math.round((Date.now() - t0) / 1000) + ' s';
    };
    timer = setInterval(rotar, 3400); anim = setInterval(pintar, 300); pintar();
    return {
      tamano(total) {
        tot = total; fase = 'baja'; tope = 92;
        const mb = total / 1e6, cl = mb < 25 ? 0 : mb < 120 ? 1 : mb < 500 ? 2 : 3;
        peso.hidden = false; peso.className = 'nkpdf-peso' + (cl === 2 ? ' p2' : cl === 3 ? ' p3' : '');
        peso.textContent = (['⚡ Archivo liviano', '📦 Archivo mediano', '🐘 Archivo pesado', '🏔️ Libro enorme'][cl]) + ' · ' + fmtMB(total);
        const fr = {
          0: ['Es liviano: en unos segundos lo tenés listo ⚡', 'Lo descargo completo para que puedas subrayar, marcar y guardar tu progreso.'],
          1: ['Pesa ' + fmtMB(total) + ': lo bajo entero a tu dispositivo para que después se mueva sin trabarse.', 'Con el PDF ya descargado, subrayar y pasar de página es instantáneo ✨', 'Tus marcas y tu progreso se guardan solos en tu cuenta.'],
          2: ['Este PDF pesa ' + fmtMB(total) + ': demora un poco más, pero vale la pena 🐘', 'Lo descargo completo de Drive porque el lector necesita tener todas las páginas para dejarte subrayar y buscar.', 'Mientras tanto, tomá agua 💧'],
          3: ['¡Este es un libro enorme (' + fmtMB(total) + ')! 🏔️ Puede tardar varios minutos según tu internet.', 'Lo bajo entero para que todas las páginas queden disponibles y puedas subrayarlas.', 'Mejor en compu y con buena conexión.'],
        }[cl];
        frases = fr.concat(GENERAL); k = 0; decir(fr[0]);
        if (cl >= 2 && !(navigator.deviceMemory > 4) && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) frases.push('Estás en el celular: si se cierra por falta de memoria, probá en una compu o con un capítulo más chico.');
      },
      avance(bytes) {
        n = bytes; if (fase === 'conecta') { fase = 'baja'; tope = tot ? 92 : 88; frases = GENERAL; k = -1; rotar(); }
        const seg = Math.max(0.5, (Date.now() - t0) / 1000), vel = bytes / seg;
        real = tot ? Math.min(98, bytes / tot * 100) : 0;
        const p = Math.max(real, falso);
        const falta = vel > 0 && tot ? Math.ceil((tot - bytes) / vel) : 0;
        const eta = falta > 90 ? 'unos ' + Math.ceil(falta / 60) + ' min' : falta > 0 ? falta + ' s' : '';
        stat.textContent = tot ? `${Math.round(real)}% · ${fmtMB(bytes)} de ${fmtMB(tot)} · ${(vel / 1e6).toFixed(1).replace('.', ',')} MB/s` + (eta && real < 99 ? ' · faltan ' + eta : '') : fmtMB(bytes) + ' descargados · ' + (vel / 1e6).toFixed(1).replace('.', ',') + ' MB/s';
      },
      alOriginal(fn) { orig.onclick = fn; },
      // etapas previas a las páginas (preparar herramientas, achicar imágenes, armar las diapositivas…)
      fase(titulo, detalle) {
        fase = 'arma'; tope = 8; real = 8; falso = Math.min(falso, 8); clearInterval(timer); orig.hidden = false; conv = true;
        decir('Estamos trabajando para vos 💪 ' + titulo); stat.textContent = detalle || titulo;
      },
      convirtiendo(i, t) {
        fase = 'arma'; clearInterval(timer); orig.hidden = false; conv = true;
        tope = 8 + (t ? (i / t) * 90 : 0); real = tope; falso = Math.min(falso, tope);   // la barra muestra el avance real de la conversión
        const ahora = Date.now(); if (!tPag0 || i === 0) tPag0 = ahora;
        let eta = '';
        if (i >= 1) { const resta = (t - i) * ((ahora - tPag0) / i); eta = resta < 15000 ? 'ya casi termina' : 'tiempo estimado: ' + (resta >= 90000 ? 'unos ' + Math.round(resta / 60000) + ' minutos' : Math.round(resta / 1000) + ' segundos'); }
        const pag = Math.min(i + 1, t), unidad = 'hoja';
        const frases2 = ['Estamos trabajando para vos 💪', 'Esto puede demorar un poco, gracias por esperar 🙏', 'Estamos realizando la conversión de las páginas ✨', 'Armamos cada página con su texto para que puedas subrayar y buscar 🔍', 'Tarda solo esta vez: después abre al instante y también sin conexión 🚀'];
        decir(frases2[(i % frases2.length)] + ' · Vamos por la página ' + pag + ' de ' + t + (t > 40 && i < 3 ? ' (es un archivo grande: puede tardar unos minutos 🐘)' : ''));
        stat.textContent = 'Convirtiendo página ' + pag + ' de ' + t + (eta ? ' · ' + eta : '');
      },
      armando() { fase = 'arma'; orig.hidden = true; tope = 99.5; real = Math.max(real, 92); clearInterval(timer); frases = ['¡Listo! Estoy preparando las páginas… 📖', 'Acomodando tus subrayados y tu progreso ✨', 'Último paso: armando el visor 🚀']; k = 0; decir(frases[0]); timer = setInterval(rotar, 2200); stat.textContent = 'Abriendo el visor'; },
      fin() { clearInterval(timer); clearInterval(anim); },
    };
  }

  // Conversiones de PowerPoint/Word: las hace la cola en segundo plano (js/nikaConversiones.js), que sigue aunque se cierre el lector
  // o se cambie de página. Acá solo se muestra su avance mientras el lector está esperando ese archivo.
  function esperarConv(fileId, ui, mi) {
    const NCV = window.NikaConv;
    return new Promise((res, rej) => {
      const suelta = NCV.mirar(fileId);
      const fin = () => { off(); suelta(); };
      const aplicar = (m) => {
        if (S !== mi) { fin(); return; }
        if (m.k === 'prog') ui.convirtiendo(m.i, m.t);
        else if (m.k === 'fase') ui.fase(m.a, m.b);
        else if (m.k === 'baja') ui.fase('Descargando de Drive…', m.det);
        else if (m.k === 'fin') { fin(); NCV.pdfDe(fileId).then((p) => (p ? res(p) : rej(new Error('No se pudo guardar la conversión'))), rej); }
        else if (m.k === 'err') { fin(); rej(new Error(m.msg)); }
        else if (m.k === 'quitado') { fin(); rej(new Error('cancelado')); }
      };
      const off = NCV.escuchar((m) => { if (m.id === fileId) aplicar(m); });
      const v = NCV.estado(fileId);
      if (v && v.t) ui.convirtiendo(v.i, v.t); else if (v && v.fase) ui.fase(v.fase, v.det);
    });
  }

  async function abrir(op) {
    cerrar(); css(); ultimoOp = op; quitarVolver();
    const { wrapper, fileId, title, fallback } = op;
    const fbAzul = document.getElementById('nika-fs-btn'); if (fbAzul) fbAzul.style.display = 'none'; { const tb = document.getElementById('nika-teatro-btn'); if (tb) tb.style.display = 'none'; }   // el lector trae su propio botón de pantalla completa
    const iframe = $('iframe', wrapper); if (iframe) iframe.style.display = 'none';
    const root = document.createElement('div'); root.className = 'nkpdf m-sel'; wrapper.appendChild(root);
    const ui = cargaUI(root);
    S = { root, fileId, title, wrapper, fallback, tok: 1, escala: 1, leidas: new Set(), marcas: [], pags: [], actual: 1, segs: 0, uid: null, modo: 'sel', color: favoritos()[0], panelAbierto: false, tam: 16, undo: [], redo: [], sel: null, recta: false };
    const mi = S;
    const volver = (motivo) => { ui.fin(); if (S !== mi) return; if (motivo && typeof window.showToast === 'function' && /convert|formato|pesa|limitando/i.test(motivo)) window.showToast(motivo); const f = mi.fallback; cerrar(); if (iframe) iframe.style.display = ''; if (f) f(motivo); };
    ui.alOriginal(() => {   // «Ver el original en Drive mientras tanto»: muestra el visor de Drive y la conversión sigue en segundo plano
      if (typeof window.showToast === 'function') window.showToast('Seguimos convirtiendo en segundo plano: te avisamos cuando esté listo ✨');
      volver();
    });
    const abrirBytes = async (buf) => {
      if (S !== mi) return;
      mi.pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
      mi.n = mi.pdf.numPages;
      // PDF escaneado con OCR guardado por el admin: el documento responde con ese texto (selección, búsqueda, subrayado…)
      try { await cargarModulo('js/estudio/pdfOcr.js?v=3', () => window.NikaPdfOcr); if (window.NikaPdfOcr) await Promise.race([window.NikaPdfOcr.aplicar(mi), new Promise((r) => setTimeout(r, 3500))]); } catch (_) {}
      await cargarMarcas(fileId);
      await cargarPrefs(mi);
      if (S !== mi) return;
      mi.leidas = new Set((mi.prog && mi.prog.leidas) || []);
      if (mi.prog && mi.prog.total_paginas === 0 && mi.leidas.size) mi.leidas = new Set(Array.from({ length: mi.n }, (_, i) => i + 1));   // marcado como leído a mano desde la lista
      mi.leidas0 = mi.leidas.size; mi.logBase = new Set(mi.leidas);
      if (window.NikaTiempo) { try { window.NikaTiempo.css(); mi.tl = window.NikaTiempo.nuevo(fileId, mi.n); await window.NikaTiempo.cargar(mi.tl); } catch (_) {} }
      const p1 = await mi.pdf.getPage(1); const v1 = p1.getViewport({ scale: 1 });
      const ancho = Math.max(280, wrapper.clientWidth - 28);
      mi.escala = Math.max(0.6, Math.min(6, ancho / v1.width)); mi.base = { w: v1.width, h: v1.height };
      ui.fin(); await cargarModulo('js/estudio/pdfExtras.js?v=1', () => window.NikaPdfX); await cargarModulo('js/estudio/pdfNavega.js?v=4', () => window.NikaPdfNav); armar(mi);
      if (window.NikaPdfOffline) window.NikaPdfOffline.estado(fileId).then((e) => { if (e) window.NikaPdfOffline.asegurarLibs(); });
    };
    try {
      await cargarModulo('js/estudio/pdfOffline.js?v=9', () => window.NikaPdfOffline);
      await cargarLib();
      // ¿Está guardado en este dispositivo? Se abre desde ahí si sigue igual que en Drive (o si no hay conexión)
      let guardado = null;
      if (window.NikaPdfOffline) { try { guardado = await window.NikaPdfOffline.leer(fileId); } catch (_) {} }
      if (guardado) { ui.armando(); await abrirBytes(guardado); return; }
      let convertido = null;   // ¿ya se convirtió antes este PowerPoint/Word en este dispositivo?
      if (window.NikaPdfOffline) { try { convertido = await window.NikaPdfOffline.leerConv(fileId); } catch (_) {} }
      if (convertido) { ui.armando(); mi.convertido = 'previo'; await abrirBytes(convertido); return; }
      if (window.NikaConv && await window.NikaConv.enCurso(fileId)) {   // la conversión sigue en segundo plano: se vuelve a mostrar su avance sin bajar el archivo otra vez
        ui.convirtiendo(0, 1);
        const pdfConv = await esperarConv(fileId, ui, mi);
        if (S !== mi) return;
        mi.convertido = 'nuevo'; ui.armando(); await abrirBytes(pdfConv); return;
      }
      // PDF subido a Drive: descarga directa. Presentaciones y documentos de Google (nativos): se exportan a PDF.
      const base = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`;
      const resp = await bajarDrive(base);
      if (!resp.ok) throw new Error('drive ' + resp.status);
      const total = Number(resp.headers.get('content-length') || 0);
      if (total > 2e9) { try { resp.body && resp.body.cancel(); } catch (_) {} throw new Error('archivo demasiado grande para el lector'); }   // por encima de 2 GB el navegador no lo aguanta en memoria: se ve con el visor de Drive
      if (total) ui.tamano(total);
      let buf;
      if (total && resp.body && resp.body.getReader) {
        // descarga con progreso (los libros pesados tardan): se arma directo en un solo bloque de memoria
        try { buf = new Uint8Array(total); } catch (_) { throw new Error('sin memoria para el archivo'); }
        let n = 0, ult = 0; const rd = resp.body.getReader();
        for (;;) {
          const { done, value } = await rd.read(); if (done) break;
          if (S !== mi) { try { rd.cancel(); } catch (_) {} return; }
          if (n + value.length > buf.length) { const g = new Uint8Array(n + value.length); g.set(buf.subarray(0, n)); buf = g; }
          buf.set(value, n); n += value.length;
          const ahora = Date.now(); if (ahora - ult > 200) { ult = ahora; ui.avance(n); }
        }
        ui.avance(n);
        if (n !== buf.length) buf = buf.subarray(0, n);
      } else buf = new Uint8Array(await resp.arrayBuffer());
      if (String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== '%PDF') {
        // PowerPoint o Word en Drive: se convierte a PDF en el dispositivo para poder usar el lector (subrayar, dibujar, escribir…)
        const NC = await cargarModulo('js/estudio/pdfConvertir.js?v=4', () => window.NikaPdfConvertir);
        if (!NC || !NC.tipo(buf)) throw new Error('no es un PDF');
        if (!(await cargarModulo('js/nikaConversiones.js?v=1', () => window.NikaConv))) throw new Error('No se pudo preparar la conversión');
        ui.convirtiendo(0, 1);
        const lista = window.NikaConv.encolar({ id: fileId, title, bytes: buf });
        const pdfConv = await lista.then(() => esperarConv(fileId, ui, mi));
        if (S !== mi) return;
        mi.convertido = 'nuevo'; buf = pdfConv;
      }
      ui.armando();
      if (S !== mi) return;
      await abrirBytes(buf);
      // si ya estaba guardado en el dispositivo y cambió en Drive, se renueva la copia guardada (sin duplicar el archivo en memoria si no estaba)
      if (window.NikaPdfOffline) window.NikaPdfOffline.estado(fileId).then((e) => { if (e && S === mi) mi.pdf.getData().then((b) => window.NikaPdfOffline.refrescarSiGuardado(fileId, title, b)).catch(() => {}); });
    } catch (e) {
      if (S === mi) volver(e && e.message);
    }
  }

  function armar(mi) {
    const root = mi.root; root.innerHTML = '';
    root.insertAdjacentHTML('beforeend', `
      <div class="nkpdf-bar">
        <div class="nkpdf-grupo nkpdf-g-herr" role="toolbar" aria-label="Herramientas">
          <button data-modo="sel" class="on" title="Seleccionar (V)">${ICO.sel}<span class="nkpdf-txt">Seleccionar</span></button><button class="nkpdf-var" data-accion="variantes" data-g="sel" aria-label="Variantes de Seleccionar">▾</button>
          <button data-modo="sub" title="Subrayar (H)">${ICO.sub}<span class="nkpdf-txt">Subrayar</span></button><button class="nkpdf-var" data-accion="variantes" data-g="sub" aria-label="Variantes de Subrayar">▾</button>
          <button data-modo="pincel" title="Pincel (P) · marca a mano alzada, sirve en PDFs escaneados">${ICO.pincel}<span class="nkpdf-txt">Pincel</span></button>
          <button data-modo="forma" title="Formas: flechas, líneas, rectángulos, óvalos y nubes, como en Adobe · arrastrá sobre la página (con Mayús sale recta o cuadrada)">${ICO.forma}<span class="nkpdf-txt">Formas</span></button><button class="nkpdf-var" data-accion="variantes" data-g="forma" aria-label="Variantes de Formas: flecha, flecha doble, línea, rectángulo, óvalo y nube">▾</button>
          <button data-modo="bor" title="Borrador (E)">${ICO.bor}<span class="nkpdf-txt">Borrar</span></button>
          <button data-accion="limpiar" title="Limpiar marcas">🧹<span class="nkpdf-txt">Limpiar</span></button>
          <button data-modo="texto" title="Escribir texto sobre el PDF (T): tocá donde quieras escribir">📝<span class="nkpdf-txt">Texto</span></button><button class="nkpdf-var" data-accion="variantes" data-g="texto" aria-label="Variantes de Texto: sellos">▾</button>
          <button data-modo="pin" title="Marcador 📌 (M): tocá la página y se abre una nota atada a ese lugar">📌<span class="nkpdf-txt">Marcador</span></button>
        </div>
        <div class="nkpdf-grupo nkpdf-g-herr" aria-label="Edición">
          <button data-accion="undo" title="Deshacer (Ctrl+Z)" disabled>↶<span class="nkpdf-txt">Deshacer</span></button>
          <button data-accion="redo" title="Rehacer (Ctrl+Y)" disabled>↷<span class="nkpdf-txt">Rehacer</span></button>
          <button data-accion="supr" title="Borrar la marca seleccionada (Supr). Tocá una marca para seleccionarla">🗑<span class="nkpdf-txt">Borrar marca</span></button>
          <button data-accion="lapiz" title="Solo lápiz (tablets): con el dedo se mueve la página y solo el lápiz dibuja o escribe">✍️<span class="nkpdf-txt">Solo lápiz</span></button>
          <button data-accion="recta" title="Línea recta: el pincel traza una recta desde donde empezás (también con Mayús)">📏<span class="nkpdf-txt">Línea recta</span></button>
        </div>
        <div class="nkpdf-grupo nkpdf-favs nkpdf-g-herr" aria-label="Colores favoritos">${htmlFavoritos()}</div>
        <div class="nkpdf-grupo nkpdf-tam nkpdf-g-herr" title="Tamaño del pincel y del borrador ( [ y ] )"><span style="font-size:.7rem">Tamaño</span><input type="range" class="nkpdf-rango" min="4" max="64" value="${mi.tam}" aria-label="Tamaño"><input type="number" class="nkpdf-num" min="2" max="120" step="1" inputmode="numeric" value="${mi.tam}" aria-label="Tamaño en píxeles (podés escribir el valor)"><em>px</em></div>
        <div class="nkpdf-grupo">
          <button data-accion="zm" title="Alejar (−)">−</button><input class="nkpdf-zoom" type="text" inputmode="numeric" value="100%" maxlength="4" aria-label="Zoom en porcentaje (escribí un número y Enter)" title="Escribí el aumento y apretá Enter"><button data-accion="zp" title="Acercar (+)">＋</button>
          <button data-accion="ajustar" title="Ajustar al ancho">${ICO.ajustar}</button>
          <button data-accion="autoancho" title="Ajuste automático al ancho" aria-pressed="false">${ICO.autoancho}</button>
          <button data-accion="doble" title="Doble página" aria-pressed="false">${ICO.doble}</button>
        </div>
        <div class="nkpdf-grupo"><span class="nkpdf-pagtxt">pág. <input class="nkpdf-pag" type="number" min="1" max="${mi.n}" value="1" aria-label="Ir a la página"> / ${mi.n}</span>
          <button class="nkpdf-leer" data-accion="leer" title="Marcar esta página como leída">${ICO.ok}<span class="nkpdf-txt">Marcar leída</span></button></div>
        <div class="nkpdf-grupo nkpdf-nav" aria-label="Navegación">
          <button data-accion="nav-volver" title="Volver (Alt+←)" disabled>${ICO.atras}</button>
          <button data-accion="nav-adelante" title="Adelante (Alt+→)" disabled>${ICO.adelante}</button>
          <button data-accion="nav-indice" title="Ir al índice del libro">${ICO.indice}<span class="nkpdf-txt">Índice</span></button>
          <button data-accion="nav-marcadores" title="Marcadores (K)">${ICO.marcador}<span class="nkpdf-txt">Marcadores</span></button>
        </div>
        <div class="nkpdf-progw"><div class="nkpdf-prog" data-accion="pend" role="button" tabindex="0" aria-expanded="false" title="Ver las páginas que todavía no leíste"><i><b></b></i><span></span></div></div>
        <div class="nkpdf-grupo" style="position:relative"><button class="nkpdf-eta calc" data-accion="eta" title="Tiempo estimado para terminar este PDF" aria-expanded="false"><span class="nk-eta-ic">⏱</span><span class="nk-eta-num">calculando…</span><span class="nk-eta-ful">restantes</span></button></div>
        <div class="nkpdf-grupo"><button data-accion="notas" class="nkpdf-notas" title="Tomar notas mientras leés (se guardan en Mis notas)">📒<span class="nkpdf-txt">Notas</span></button></div>
        <span class="nkpdf-sep"></span>
        <div class="nkpdf-grupo">
          <button data-accion="lista" title="Mis subrayados">${ICO.lista}<span class="nkpdf-txt">Subrayados</span><span class="nkpdf-cnt" style="display:none">0</span></button>
          <button data-accion="drive" title="Ver este archivo con el visor de Drive">${ICO.drive}<span class="nkpdf-txt">Visor Drive</span></button>
          <button data-accion="atajos" title="Atajos de teclado (?)">⌨<span class="nkpdf-txt">Atajos</span></button>
          <button data-accion="prefs" title="Preferencias del lector" aria-haspopup="true">⚙<span class="nkpdf-txt">Preferencias</span></button>
          <button data-accion="ocultar" title="Ocultar la barra (B)">⌃<span class="nkpdf-txt">Ocultar barra</span></button>
          <button data-accion="teatro" title="Modo teatro: el lector ocupa toda la ventana">${ICO.teatro}<span class="nkpdf-txt">Teatro</span></button>
          <button data-accion="fs" title="Pantalla completa (F)">${ICO.fs}<span class="nkpdf-txt">Pantalla completa</span></button>
        </div>
        <div class="nkpdf-hint"><span>${AYUDA.sel}</span></div>
      </div>
      <div class="nkpdf-cuerpo">
        <div class="nkpdf-scroll"></div>
        <i class="nkpdf-aro"></i><i class="nkpdf-fantasma" aria-hidden="true"></i>
        <aside class="nkpdf-panel" aria-label="Mis subrayados"><h4><span>📝 Mis subrayados</span><button data-accion="cerrar-lista" aria-label="Cerrar">✕</button></h4><div class="nkpdf-lista"></div></aside>
      </div>
      <i class="nkpdf-borde" aria-hidden="true"></i><button type="button" class="nkpdf-mostrar" data-accion="mostrar">⌄ Mostrar barra</button>`);
    mi.scroll = $('.nkpdf-scroll', root);
    tooltips(mi);
    for (let i = 1; i <= mi.n; i++) {
      const el = document.createElement('div'); el.className = 'nk-pg'; el.dataset.p = i;
      el.style.width = mi.base.w * mi.escala + 'px'; el.style.height = mi.base.h * mi.escala + 'px';
      el.innerHTML = '<canvas></canvas><div class="nk-hl"></div><div class="nk-tx"></div><div class="nk-an"></div><span class="nk-num">' + i + '</span>';
      mi.scroll.appendChild(el); mi.pags.push({ num: i, el, hecho: false, cargando: false });
    }
    mi.io = new IntersectionObserver((es) => {
      es.forEach((en) => { const pg = mi.pags[+en.target.dataset.p - 1]; if (en.isIntersecting) renderizar(pg); else liberar(pg); });
    }, { root: mi.scroll, rootMargin: '700px 0px' });
    mi.pags.forEach((pg) => mi.io.observe(pg.el));

    // actividad para el reloj de lectura (si no tocás ni scrolleás por un rato, no cuenta)
    if (mi.tl) ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'scroll'].forEach((ev) => mi.scroll.addEventListener(ev, () => window.NikaTiempo.tocar(mi.tl), { passive: true }));
    mi.scroll.addEventListener('pointerdown', (e) => iniciarTrazo(e, mi));
    mi.scroll.addEventListener('pointermove', moverAro);
    mi.scroll.addEventListener('pointerleave', () => { const a = $('.nkpdf-aro', mi.root); if (a) a.style.display = 'none'; const f = $('.nkpdf-fantasma', mi.root); if (f) f.style.display = 'none'; });
    const rango = $('.nkpdf-rango', root), num = $('.nkpdf-num', root);
    // el tamaño se puede mover con la barra o escribir con números (2 a 120 px); ambos campos quedan sincronizados
    const fijarTam = (v, origen) => { v = Math.max(2, Math.min(120, Math.round(+v) || mi.tam)); mi.tam = v; if (origen !== 'r') rango.value = Math.min(64, v); if (origen !== 'n') num.value = v; guardarPrefs(); const rn = $('.rl-n', root); if (rn) rn.textContent = v; const tpn = $('.tp-n', root), tpr = $('.tp-r', root); if (tpn && origen !== 'tp') tpn.value = v; if (tpr && origen !== 'tp') tpr.value = Math.min(64, v); };
    mi.fijarTam = fijarTam;
    rango.addEventListener('input', () => fijarTam(rango.value, 'r'));
    num.addEventListener('input', () => { const v = +num.value; if (v >= 2 && v <= 120) fijarTam(v, 'n'); });
    num.addEventListener('change', () => fijarTam(num.value));
    num.addEventListener('keydown', (e) => { if (e.key === 'Enter') { fijarTam(num.value); num.blur(); } e.stopPropagation(); });
    num.addEventListener('wheel', (e) => { if (document.activeElement === num) { e.preventDefault(); fijarTam(mi.tam + (e.deltaY < 0 ? 1 : -1)); } }, { passive: false });
    mi.scroll.addEventListener('mouseup', () => setTimeout(seleccion, 10));
    // clic derecho sobre el texto: menu propio con Definir, Buscar y Copiar (palabra bajo el cursor o seleccion)
    mi.scroll.addEventListener('contextmenu', (e) => {
      if (S !== mi || !window.NikaDicc || ['bor', 'pincel', 'forma', 'mano', 'sello'].includes(S.modo) || e.target.closest('.nk-an > *')) return;
      const sel = window.getSelection(); if (!sel) return;
      let texto = '';
      if (!sel.isCollapsed && mi.scroll.contains(sel.anchorNode)) texto = String(sel).replace(/\s+/g, ' ').trim();
      else {
        let r = null;
        if (document.caretRangeFromPoint) r = document.caretRangeFromPoint(e.clientX, e.clientY);
        else if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(e.clientX, e.clientY); if (c) { r = document.createRange(); r.setStart(c.offsetNode, c.offset); } }
        if (r && mi.scroll.contains(r.startContainer) && sel.modify) {
          sel.removeAllRanges(); sel.addRange(r); sel.collapse(r.startContainer, r.startOffset);
          sel.modify('move', 'backward', 'word'); sel.modify('extend', 'forward', 'word');
          texto = String(sel).replace(/\s+/g, ' ').trim();
        }
      }
      if (!texto || texto.length > 90 || /\n/.test(texto)) return;
      e.preventDefault();
      const rect = sel.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
      popover(e.clientX, e.clientY + 6,
        '<button class="x" data-x="def">📖 Definir</button><button class="x" data-x="bus">🔍 Buscar en el PDF</button><button class="x" data-x="copiar">📋 Copiar</button>',
        (t) => {
          cerrarPop();
          if (t.dataset.x === 'def') definirTexto(texto, rect);
          else if (t.dataset.x === 'bus') buscarEnPdf(texto);
          else if (t.dataset.x === 'copiar') { try { navigator.clipboard.writeText(texto); } catch (_) {} }
        });
    });
    mi.scroll.addEventListener('touchend', () => setTimeout(seleccion, 350));
    mi.scroll.addEventListener('click', clickEnMarca);
    let zT = 0; mi.scroll.addEventListener('wheel', (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const t = Date.now(); if (t - zT < 130) return; zT = t; zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });   // Ctrl + rueda (o pellizco en el trackpad) = zoom
    mi.scroll.addEventListener('scroll', () => { cerrarPop(); const a = paginaActual(); if (a !== mi.actual) { mi.actual = a; mi.segs = 0; actualizarBarra(); guardarProgreso(); } }, { passive: true });

    const zoom = (d) => { const i = ESCALAS.reduce((b, v, k) => (Math.abs(v - mi.escala) < Math.abs(ESCALAS[b] - mi.escala) ? k : b), 0); mi.escala = ESCALAS[Math.max(0, Math.min(ESCALAS.length - 1, i + d))]; if (mi.autoAncho) { const u = uiPrefs(); u.autoAncho = false; guardarUi(u); aplicarUi(mi); aviso('Ajuste automático desactivado: hiciste zoom a mano'); } reconstruir(); };
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-modo],[data-color],[data-accion]'); if (!b || S !== mi) return;
      if (b.dataset.modo) { usarGrupo(b.dataset.modo, b); return; }
      if (b.dataset.color) { mi.color = b.dataset.color; marcarColor(); if (!['sub', 'pincel', 'forma', 'sello'].includes(mi.modo)) modo('sub'); return; }
      switch (b.dataset.accion) {
        case 'pend': panelPend(b); break;
        case 'zm': zoom(-1); break;
        case 'zp': zoom(1); break;
        case 'ajustar': ajustarAncho(); break;
        case 'autoancho': { const u = uiPrefs(); u.autoAncho = !u.autoAncho; guardarUi(u); aplicarUi(mi); aviso(u.autoAncho ? 'Ajuste automático al ancho: la página se adapta sola al tamaño de la ventana' : 'Ajuste automático desactivado'); break; }
        case 'doble': { const u = uiPrefs(); u.doble = !u.doble; guardarUi(u); aplicarUi(mi); aviso(u.doble ? 'Doble página: dos páginas lado a lado' : 'Una página por vez'); break; }
        case 'teatro': teatro(); break;
        case 'nav-volver': case 'nav-adelante': case 'nav-indice': case 'nav-marcadores': if (window.NikaPdfNav) window.NikaPdfNav.accion(mi, b.dataset.accion, b); break;
        case 'leer': { const par = parDe(mi.actual), todas = par.every((n) => mi.leidas.has(n)); par.forEach((n) => { if (todas) mi.leidas.delete(n); else mi.leidas.add(n); marcarLeida(mi.pags[n - 1]); }); actualizarBarra(); guardarProgreso(); break; }
        case 'eta': panelEta(b); break;
        case 'paleta': paleta(b); break;
        case 'variantes': abrirVariantes(b.dataset.g, b); break;
        case 'ocultar': mi.barraOculta = true; mi.barraAuto = false; ajustarOculta(mi); aviso('Barra oculta · acercá el mouse al borde de arriba o apretá B'); break;
        case 'mostrar': mi.barraOculta = false; mi.barraAuto = false; ajustarOculta(mi); break;
        case 'prefs': prefsPanel(b); break;
        case 'rl-tam': tamPop(b); break;
        case 'rl-mas': masMenu(b); break;
        case 'limpiar': limpiar(); break;
        case 'lista': panel(!mi.panelAbierto); break;
        case 'notas': if (window.NikaPdfNotas) window.NikaPdfNotas.abrir(mi); else aviso('Las notas no están disponibles en este momento'); break;
        case 'cerrar-lista': panel(false); break;
        case 'fs': pantalla(); break;
        case 'drive': aDrive(); break;
        case 'atajos': atajos(); break;
        case 'undo': deshacer(); break;
        case 'redo': rehacer(); break;
        case 'supr': if (mi.sel && mi.marcas.includes(mi.sel)) eliminar(mi.sel); else aviso('Tocá primero una marca para seleccionarla'); break;
        case 'lapiz': mi.soloLapiz = !mi.soloLapiz; b.classList.toggle('on', mi.soloLapiz); mi.root.classList.toggle('solo-lapiz', mi.soloLapiz); aviso(mi.soloLapiz ? 'Solo lápiz: el dedo mueve la página, el lápiz dibuja' : 'Dedo y lápiz dibujan'); break;
        case 'recta': mi.recta = !mi.recta; b.classList.toggle('on', mi.recta); if (mi.recta && mi.modo !== 'pincel') modo('pincel'); aviso(mi.recta ? 'Línea recta activada' : 'Línea recta desactivada'); break;
      }
    });
    { const iz = $('.nkpdf-zoom', root);   // aumento escrito a mano (25 % a 800 %)
      iz.addEventListener('focus', () => setTimeout(() => iz.select(), 0));
      iz.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); iz.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); iz.value = Math.round(mi.escala * 100) + '%'; iz.blur(); } });
      iz.addEventListener('blur', () => {
        const v = parseInt(String(iz.value).replace(/[^0-9]/g, ''), 10);
        if (!v || v === Math.round(mi.escala * 100)) { iz.value = Math.round(mi.escala * 100) + '%'; return; }
        mi.escala = Math.max(25, Math.min(800, v)) / 100;
        if (mi.autoAncho) { const u = uiPrefs(); u.autoAncho = false; guardarUi(u); aplicarUi(mi); }
        iz.value = Math.round(mi.escala * 100) + '%'; reconstruir(); actualizarBarra();
      });
    }
    $('.nkpdf-pag', root).addEventListener('change', (e) => { if (window.NikaPdfNav) window.NikaPdfNav.alSaltar(mi, +e.target.value); irA(+e.target.value, true); e.target.blur(); });
    mi.teclas = (e) => {
      if (S !== mi) return;
      const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (!document.body.contains(root) || !(root.offsetParent || enPantalla())) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (k === 'z' && !e.shiftKey) { e.preventDefault(); deshacer(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); rehacer(); }
        return;
      }
      if (e.altKey && (k === 'arrowleft' || k === 'arrowright') && window.NikaPdfNav) { e.preventDefault(); if (k === 'arrowleft') window.NikaPdfNav.volver(mi); else window.NikaPdfNav.adelante(mi); return; }
      if (e.altKey) return;
      if (k === 'delete' || k === 'backspace') { if (mi.sel && mi.marcas.includes(mi.sel)) { e.preventDefault(); cerrarPop(); eliminar(mi.sel); } else aviso('Tocá primero una marca para seleccionarla'); return; }
      if (k === 'escape') {
        const hubo = !!($('.nkpdf-pop') || $('.nkpdf-atajos', root) || $('.nkpdf-fly', root) || $('.nkpdf-pref', root) || $('.nkpdf-paleta', root) || mi.sel);
        cerrarPop(); mi.sel = null; const at = $('.nkpdf-atajos', root); if (at) at.remove();
        if (!hubo && enTeatro()) teatro(false);
        return;
      }
      if (k === 'arrowdown' || k === 'arrowup') { e.preventDefault(); const f = e.shiftKey ? 3 : 1; mi.scroll.scrollBy({ top: (k === 'arrowdown' ? 1 : -1) * 70 * f, behavior: e.repeat ? 'auto' : 'smooth' }); return; }
      if (k === 'pagedown' || k === 'pageup' || (k === ' ' && !e.target.closest('button,a,select'))) { e.preventDefault(); const dir = (k === 'pageup' || (k === ' ' && e.shiftKey)) ? -1 : 1; mi.scroll.scrollBy({ top: dir * mi.scroll.clientHeight * 0.9, behavior: 'smooth' }); return; }
      if (k === 'home' || k === 'end') { e.preventDefault(); mi.scroll.scrollTo({ top: k === 'home' ? 0 : mi.scroll.scrollHeight, behavior: 'smooth' }); return; }
      if (k === 'arrowright' || k === 'arrowleft') { if (mi.scroll.scrollWidth > mi.scroll.clientWidth + 4) { e.preventDefault(); mi.scroll.scrollBy({ left: (k === 'arrowright' ? 1 : -1) * 70, behavior: 'smooth' }); } return; }
      if (k === '?' || (k === '/' && e.shiftKey)) { atajos(); return; }
      if (k === 'v') usarGrupo('sel'); else if (k === 'g') { e.preventDefault(); const pi = $('.nkpdf-pag', root); if (pi) { if (mi.barraOculta) { mi.barraOculta = false; mi.barraAuto = false; ajustarOculta(mi); } pi.focus(); pi.select(); aviso('Escribí el número de página y Enter'); } } else if (k === 'n') modo('mano'); else if (k === 'h') usarGrupo('sub'); else if (k === 'p' || k === 'a') usarGrupo('pincel'); else if (k === 'e') usarGrupo('bor'); else if (k === 't') usarGrupo('texto'); else if (k === 'm') modo('pin'); else if (k === 'b') { mi.barraOculta = !mi.barraOculta; mi.barraAuto = false; ajustarOculta(mi); }
      else if (k === '[' || k === ']') { mi.fijarTam(mi.tam + (k === ']' ? 4 : -4)); }
      else if (k === 'k' && window.NikaPdfNav) window.NikaPdfNav.alternarMarcador(mi);
      else if (k === 'f') pantalla();
      else if (k === 'o') usarGrupo('forma');
      else if (k === 'd') definirSeleccion();
      else if (['1', '2', '3', '4', '5', '6'].includes(k)) { mi.color = favoritos()[+k - 1]; marcarColor(); if (!['sub', 'pincel', 'forma', 'sello'].includes(mi.modo)) usarGrupo('sub'); }
      else if (k === '+' || k === '=') zoom(1); else if (k === '-') zoom(-1); else if (k === '0') ajustarAncho();
    };
    document.addEventListener('keydown', mi.teclas);
    if (mi.tl) { mi.tlKey = () => window.NikaTiempo.tocar(mi.tl); document.addEventListener('keydown', mi.tlKey, { passive: true }); }

    // una página cuenta como leída si estuvo ~4 s como la principal en pantalla
    mi.reloj = setInterval(() => {
      if (S !== mi || document.hidden) return;
      mi.segs++;
      if (mi.tl && window.NikaTiempo) {
        { const vt = paginasVisibles(mi); if (window.NikaTiempo.tickVarias) window.NikaTiempo.tickVarias(mi.tl, vt.length ? vt : [mi.actual]); else window.NikaTiempo.tick(mi.tl, mi.actual); }
        mi.tlN = (mi.tlN || 0) + 1;
        if (mi.tlN % 30 === 0) { actualizarEta(); window.NikaTiempo.guardar(mi.tl, mi.actual); }
      }
      // una página cuenta como leída si estuvo ~4 s bien a la vista (la mitad o más de ella, o casi toda la pantalla): en doble página cuentan las dos
      const vis = paginasVisibles(mi); if (!vis.length) vis.push(mi.actual);
      const dw = {}; let cambio = false;
      vis.forEach((n) => { dw[n] = ((mi.dwell && mi.dwell[n]) || 0) + 1; if (dw[n] >= 4 && !mi.leidas.has(n)) { mi.leidas.add(n); marcarLeida(mi.pags[n - 1]); cambio = true; } });
      mi.dwell = dw;
      if (cambio) { actualizarBarra(); guardarProgreso(); }
    }, 1000);

    marcarColor(); actualizarBarra(); actualizarFs(); actualizarEta(); iniciarUi(mi); iniciarFit(mi);
    if (window.NikaPdfAnot) window.NikaPdfAnot.cargar(mi);
    if (window.NikaPdfOcr) { try { window.NikaPdfOcr.montarUI(mi); } catch (e) { console.warn('[NikaPdf] ocr', e); } }
    if (window.NikaPdfNav) { try { window.NikaPdfNav.montar(mi); } catch (e) { console.warn('[NikaPdf] navegación', e); } }
    if (window.NikaPdfX) { try { window.NikaPdfX.montar(mi); } catch (e) { console.warn('[NikaPdf] extras', e); } }
    if (mi.convertido === 'nuevo') toast('Convertido para el lector ✅ Ya podés subrayar, dibujar y escribir. La próxima vez abre al instante.');
    const ult = mi.prog && mi.prog.ultima_pagina;
    if (ult && ult > 1 && ult <= mi.n && window._nikaReanudar) { window._nikaReanudar = false; irA(ult, true); }
    else if (ult && ult > 1 && ult <= mi.n) toast(`Seguías en la página ${ult} de ${mi.n}`, 'Continuar', () => irA(ult, true));
    else if (!mi.marcas.length) toast('Novedad: 📝 escribí y 📌 poné marcadores sobre el PDF, o subrayá un texto', 'Probar 📌', () => modo('pin'));
    mi.actual = 1;
  }

  function cerrar() {
    cerrarPop();
    if (!S) return;
    const c = contenedor();
    if (c && c.classList.contains('nkpdf-fsfix')) quitarFicticia(c);
    if (c && document.fullscreenElement === c) document.exitFullscreen().catch(() => {});
    if (window.NikaPdfX) { try { window.NikaPdfX.cerrar(S); } catch (_) {} }
    if (c) { c.classList.remove('nkpdf-teatro'); document.documentElement.classList.remove('nkpdf-sin-scroll'); devolverDeTeatro(c); }
    quitarMini(); if (window.NikaPdfNav) window.NikaPdfNav.cerrar(S); if (window.NikaPdfOcr) window.NikaPdfOcr.cerrar(S);
    clearInterval(S.reloj); clearTimeout(_t); if (S.io) S.io.disconnect(); if (S.uiRO) S.uiRO.disconnect(); if (S.fitRO) S.fitRO.disconnect(); cerrarFly();
    if (S.teclas) document.removeEventListener('keydown', S.teclas);
    if (window.NikaDicc) window.NikaDicc.cerrar();
    if (S.tlKey) document.removeEventListener('keydown', S.tlKey);
    const fbAzul = document.getElementById('nika-fs-btn'); if (fbAzul) fbAzul.style.display = ''; { const tb = document.getElementById('nika-teatro-btn'); if (tb) tb.style.display = ''; }
    const s = S; s.cerrando = true; persistir(s);
    if (!s.fcAvisado && s.leidas && s.leidas.size - (s.leidas0 || 0) >= 10) setTimeout(() => cartelFlashcards(s, s.leidas.size >= s.n, null), 700);
    S = null; s.tok = -1;
    try { s.pdf && s.pdf.destroy(); } catch (_) {}
    if (s.root && s.root.parentNode) s.root.remove();
  }

  window.NikaPdf = { diccionario: abrirDiccionario, abrir, cerrar, pantalla, estado: () => S, aviso, sincronizarPrefs: guardarPrefs, util: { dForma, dTrazo, colorDe }, modo: (m) => { if (S) modo(m); }, reabrir: () => { if (ultimoOp) abrir(ultimoOp); }, activo: () => !!S, reconstruir: () => { if (S) reconstruir(); }, pagina: () => (S && S.actual) || null, listo: () => !!(S && S.pags && S.pags.length && S.pags[0].el && S.pags[0].el.offsetHeight > 0), irA: (n, suave) => { if (S) { if (window.NikaPdfNav) window.NikaPdfNav.alSaltar(S, n); irA(n, suave); } } };
})();
