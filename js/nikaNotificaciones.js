/* NikaNotif · notificaciones globales de NikaMed (se carga en todas las páginas con sesión).
   · Recibe en tiempo real las notificaciones de la tabla `notificaciones` (invitaciones a estudiar, notas compartidas...).
   · Tarjeta emergente animada con botones («Unirme» en un toque), campanita con historial, preferencias y amigos en línea.
   · TODAS suenan (tonos sintetizados con Web Audio, sin archivos): un tono distinto por tipo. Por defecto todo activado; cada persona
     puede silenciar por tipo o todo junto en Preferencias (campanita → ⚙️).
   · Pestaña minimizada: título parpadeante + aviso del sistema (Notification API). App cerrada: Web Push (ver suscribirPush).
   · No molestar: con pantalla completa o dentro de los simuladores no aparecen tarjetas ni suena nada (queda en la campanita).
   API: NikaNotif.enviar(para, tipo, titulo, cuerpo, datos) · NikaNotif.aviso(tipo, {titulo, cuerpo, ...}) · NikaNotif.sonar(tipo)
        NikaNotif.cartelAmistad(username) · NikaNotif.abrirCentro() · NikaNotif.estaEnLinea(username) */
(function () {
  'use strict';
  if (window.NikaNotif) return;

  const VAPID_PUBLICA = window.NIKA_VAPID_PUBLICA || 'BM3SxteEOHI-AJeZaG7iBLmPHVtSMh4Um5eyEDOpyMo5zlmpH8X_czHwKh6GskXL2rVtP_-3vP4WBUBInxk_A80';   // clave pública Web Push (la privada vive en los secretos de Supabase)
  const TIPOS = {
    invitacion_pomodoro: { ico: '🍅', nom: 'Invitaciones a estudiar', color: '#f97316' },
    nota_compartida: { ico: '📝', nom: 'Notas compartidas', color: '#a855f7' },
    mensaje: { ico: '💬', nom: 'Mensajes de amigos', color: '#38bdf8' },
    llamada_entrante: { ico: '📞', nom: 'Llamadas entrantes', color: '#22c55e' },
    llamada_perdida: { ico: '📵', nom: 'Llamadas perdidas', color: '#ef4444' },
    desafio: { ico: '⚔️', nom: 'Desafíos y retos', color: '#ef4444' },
    solicitud_amistad: { ico: '🤝', nom: 'Solicitudes de amistad', color: '#22c55e' },
    sistema: { ico: '🔔', nom: 'Avisos del sitio', color: '#eab308' },
    nika_asistente: { ico: '🤖', nom: 'Nika: avisos de retos y Pomodoro', color: '#38bdf8' },
  };
  const tipoDe = (t) => (t === 'reto' ? 'desafio' : (TIPOS[t] ? t : 'sistema'));
  const SIM_PAGINAS = /(nikasim|examen_oral|pfo_ecoe)\.html/i;   // simuladores: no molestar siempre

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const sb = () => window.NikaSupabase && window.NikaSupabase.client;
  const yo = () => { try { return (window.NikaSupabase && window.NikaSupabase.getNikaCurrentUsername && window.NikaSupabase.getNikaCurrentUsername()) || (JSON.parse(localStorage.getItem('nika_currentUser') || 'null') || {}).username || null; } catch (_) { return null; } };
  const hayUsuario = () => { try { return !!JSON.parse(localStorage.getItem('nika_currentUser') || 'null'); } catch (_) { return false; } };

  // ---------------------------------------------------------------- preferencias
  const LS_PREFS = 'nika_notif_prefs', LS_HIST = 'nika_notif_hist';
  const PREFS0 = { silencio: false, volumen: 0.7, sonido: {}, aviso: {}, invisible: false, push: true, sistema: true };
  let prefs = (() => { try { return Object.assign({}, PREFS0, JSON.parse(localStorage.getItem(LS_PREFS) || '{}')); } catch (_) { return Object.assign({}, PREFS0); } })();
  let guardarTimer = null;
  function guardarPrefs() {
    try { localStorage.setItem(LS_PREFS, JSON.stringify(prefs)); } catch (_) {}
    clearTimeout(guardarTimer);
    guardarTimer = setTimeout(async () => {
      try { const c = sb(), u = uid; if (c && u) await c.from('notif_preferencias').upsert({ user_id: u, prefs, actualizada_en: new Date().toISOString() }, { onConflict: 'user_id' }); } catch (_) {}
    }, 800);
  }
  const quiereSonido = (t) => !prefs.silencio && prefs.sonido[t] !== false;
  const quiereAviso = (t) => prefs.aviso[t] !== false;

  // ---------------------------------------------------------------- sonidos (Web Audio, sin archivos)
  let ctx = null, desbloqueado = false;
  function audio() { try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!ctx || ctx.state === 'closed') ctx = new C(); return ctx; } catch (_) { return null; } }
  let pendiente = null;   // sonido que no pudo sonar por la política de audio del navegador: suena en el primer toque
  function desbloquear() {
    if (desbloqueado) return;
    const c = audio(); if (!c) return;
    c.resume().then(() => {
      desbloqueado = true; ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend'].forEach((e) => document.removeEventListener(e, desbloquear, true));
      if (pendiente && Date.now() - pendiente.t < 90000) { const p = pendiente; pendiente = null; sonar(p.tipo, { forzar: true }); }
    }).catch(() => {});
  }
  ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend'].forEach((e) => document.addEventListener(e, desbloquear, { capture: true, passive: true }));
  function tono(c, f, t0, dur, vol, tipo) {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  // cada tipo con su "personalidad" para reconocerlo sin mirar la pantalla
  const MELODIAS = {
    invitacion_pomodoro: [[587, 0, .12, 'sine'], [880, .1, .24, 'sine']],
    nota_compartida: [[784, 0, .1, 'sine'], [1047, .09, .2, 'sine']],
    mensaje: [[700, 0, .08, 'sine'], [880, .07, .12, 'sine']],
    llamada_entrante: [[784, 0, .16, 'sine'], [988, .14, .16, 'sine'], [1175, .28, .3, 'sine']],   // si no carga el timbre completo (nikaRing.js)
    llamada_perdida: [[523, 0, .12, 'sine'], [415, .12, .22, 'sine']],
    desafio: [[523, 0, .1, 'triangle'], [784, .09, .22, 'triangle']],
    solicitud_amistad: [[698, 0, .1, 'sine'], [988, .09, .22, 'sine']],
    sistema: [[740, 0, .22, 'sine']],
    nika_asistente: [[659, 0, .09, 'sine'], [880, .08, .18, 'sine']],
    nika_bip: [[880, 0, .03, 'sine']],
    nika_ok: [[659, 0, .1, 'sine'], [880, .09, .1, 'sine'], [1175, .18, .22, 'sine']],
    ok: [[659, 0, .1, 'sine'], [988, .09, .22, 'sine']],
    error: [[246, 0, .14, 'triangle'], [196, .13, .24, 'triangle']],
  };
  function sonar(tipo, opc) {
    const t = MELODIAS[tipo] ? tipo : tipoDe(tipo);
    const perm = /^nika_/.test(t) ? 'nika_asistente' : t;   // el bip y el jingle de Nika responden al interruptor de Nika
    if (!(opc && opc.forzar) && (!quiereSonido(perm) || noMolestar())) return false;
    const c = audio(); if (!c) return false;
    const reproducir = () => { try { const v = 0.18 * Math.max(0.05, Math.min(1, prefs.volumen)); (MELODIAS[t] || MELODIAS.sistema).forEach(([f, t0, d, ty]) => tono(c, f, t0, d, v, ty)); } catch (_) {} };
    if (c.state === 'suspended') c.resume().then(() => { if (c.state === 'running') reproducir(); else pendiente = { tipo: t, t: Date.now() }; }).catch(() => { pendiente = { tipo: t, t: Date.now() }; }); else reproducir();
    return true;
  }

  // ---------------------------------------------------------------- no molestar
  function noMolestar() { return !!(window.NikaNoMolestar || SIM_PAGINAS.test(location.pathname)); }   // examen en curso y simuladores: silencio. Leyendo un PDF en pantalla completa: suena y se ve

  // ---------------------------------------------------------------- historial local (avisos sin fila en la base: chat, desafíos...)
  let uid = null, hist = [], noLeidas = 0;
  const hace = (iso) => { const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000); if (s < 60) return 'ahora'; if (s < 3600) return Math.floor(s / 60) + ' min'; if (s < 86400) return Math.floor(s / 3600) + ' h'; return Math.floor(s / 86400) + ' d'; };
  function leerLocal() { try { return JSON.parse(localStorage.getItem(LS_HIST) || '[]'); } catch (_) { return []; } }
  function guardarLocal() { try { localStorage.setItem(LS_HIST, JSON.stringify(hist.filter((n) => n.local).slice(0, 30))); } catch (_) {} }

  // ---------------------------------------------------------------- estilos
  function estilos() {
    if (document.getElementById('nn-css')) return;
    const st = document.createElement('style'); st.id = 'nn-css';
    st.textContent = `
#nn-caja{position:fixed;top:14px;right:14px;z-index:2147483000;display:flex;flex-direction:column;gap:10px;max-width:min(360px,calc(100vw - 24px));pointer-events:none}
.nn-card{--c:#38bdf8;pointer-events:auto;position:relative;overflow:hidden;background:#0f172a;color:#f8fafc;border:1px solid #334155;border-left:5px solid var(--c);border-radius:16px;padding:14px 16px 12px;box-shadow:0 20px 44px rgba(0,0,0,.42);font:600 14px/1.4 "Plus Jakarta Sans",system-ui,sans-serif;animation:nnIn .45s cubic-bezier(.2,.9,.3,1.25) both}
.nn-card.nn-sale{animation:nnOut .3s ease forwards}
.nn-card h4{margin:0;font-weight:800;font-size:14px;line-height:1.3;font-family:inherit;display:flex;gap:9px;align-items:center}
.nn-card h4 .i{display:inline-flex;width:34px;height:34px;border-radius:11px;align-items:center;justify-content:center;font-size:18px;background:color-mix(in srgb,var(--c) 22%,#0f172a);animation:nnLate 1.6s ease-in-out infinite}
.nn-card p{margin:6px 0 0;color:#cbd5e1;font-weight:600;font-size:13px}
.nn-card .nn-b{display:flex;gap:8px;margin-top:11px}
.nn-card.nn-nika{margin-top:14px;overflow:visible;background:var(--bg);color:var(--tx);border:1.5px solid var(--bd);border-left:1.5px solid var(--bd);border-radius:16px;padding:18px 34px 14px 14px;box-shadow:0 12px 34px var(--sh),0 0 0 4px var(--halo)}
.nn-card.nn-nika h4{align-items:flex-start;gap:12px}
.nn-card.nn-nika h4 .tt{display:block;font-weight:800;color:var(--tx)}
.nn-card.nn-nika h4 .em{position:absolute;left:62px;top:66px;font-size:12px;background:var(--bg);border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--bd)}
.nn-card.nn-nika p{color:var(--mu);margin-left:72px}
.nn-card.nn-nika .nn-b{margin-left:72px}
.nn-card.nn-nika .nn-x,.nn-card.nn-nika .nn-conf{color:var(--mu)}
.nn-card.nn-nika .nn-barra{background:var(--chip)}
.nn-card button{flex:1;border:0;border-radius:10px;padding:9px 10px;font-weight:800;font-size:13px;font-family:inherit;cursor:pointer;transition:transform .14s,filter .14s,box-shadow .14s}
.nn-card button:hover{filter:brightness(1.12);transform:translateY(-1px)}.nn-card button:active{transform:scale(.95)}
.nn-ok{background:linear-gradient(135deg,#16a34a,#22c55e);color:#fff;box-shadow:0 4px 14px rgba(34,197,94,.35)}.nn-no{background:#1e293b;color:#e2e8f0}
.nn-conf{position:absolute;top:6px;right:30px;background:none!important;border:0;color:#64748b!important;font-size:14px!important;flex:none!important;padding:2px 6px!important;width:auto}.nn-conf:hover{color:#e2e8f0!important}
.nn-x{position:absolute;top:6px;right:8px;background:none!important;border:0;color:#64748b!important;font-size:16px!important;flex:none!important;padding:2px 6px!important;width:auto}
.nn-barra{position:absolute;left:0;bottom:0;height:3px;background:var(--c);width:100%;transform-origin:left;animation:nnTiempo linear forwards}
@keyframes nnIn{from{opacity:0;transform:translate(50px,-18px) scale(.92)}to{opacity:1;transform:none}}
@keyframes nnOut{to{opacity:0;transform:translateX(60px) scale(.95)}}
@keyframes nnLate{0%,100%{transform:scale(1) rotate(0)}30%{transform:scale(1.12) rotate(-9deg)}60%{transform:scale(1.05) rotate(8deg)}}
@keyframes nnTiempo{from{transform:scaleX(1)}to{transform:scaleX(0)}}
#notification-bell.nn-tiembla{animation:nnCampana 1s ease}
#notification-bell.nn-silencio{opacity:.55}
@keyframes nnCampana{0%,100%{transform:rotate(0)}15%{transform:rotate(18deg)}30%{transform:rotate(-16deg)}45%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}75%{transform:rotate(4deg)}}
@keyframes nnPop{from{transform:scale(0)}to{transform:scale(1)}}
#nn-panel{position:fixed;right:14px;top:62px;z-index:2147482500;width:min(380px,calc(100vw - 28px));max-height:min(560px,calc(100vh - 100px));display:none;flex-direction:column;background:#0b1220;color:#f1f5f9;border:1px solid #334155;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.5);overflow:hidden;font:600 13.5px/1.4 "Plus Jakarta Sans",system-ui,sans-serif}
#nn-panel.on{display:flex;animation:nnPanel .3s cubic-bezier(.2,.9,.3,1.15)}
@keyframes nnPanel{from{opacity:0;transform:translateY(16px) scale(.96)}to{opacity:1;transform:none}}
.nn-cab{display:flex;align-items:center;gap:8px;padding:12px 14px;background:linear-gradient(135deg,#1e293b,#0f172a);border-bottom:1px solid #1e293b}
.nn-cab b{flex:1;font-size:15px}.nn-cab button{background:#1e293b;border:0;color:#cbd5e1;border-radius:9px;padding:6px 9px;cursor:pointer;font-weight:700;font-size:12px;font-family:inherit;transition:background .15s}.nn-cab button:hover{background:#334155}
.nn-tabs{display:flex;gap:4px;padding:8px 10px 0}.nn-tabs button{flex:1;background:none;border:0;color:#94a3b8;padding:8px 4px;border-radius:9px 9px 0 0;cursor:pointer;font-weight:800;font-size:12px;font-family:inherit;border-bottom:2px solid transparent;transition:color .15s,border-color .15s}
.nn-tabs button.on{color:#7dd3fc;border-color:#38bdf8}
.nn-cuerpo{overflow:auto;padding:8px 10px 12px;flex:1}
.nn-fila{display:flex;gap:10px;padding:10px;border-radius:12px;cursor:pointer;position:relative;transition:background .15s,transform .15s;animation:nnIn .35s ease both}
.nn-fila:hover{background:#111c33;transform:translateX(2px)}
.nn-fila.nl::before{content:"";position:absolute;left:2px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8}
.nn-ico{flex:none;width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:18px;background:#16223a}
.nn-fila b{display:block;font-size:13.5px}.nn-fila small{display:block;color:#94a3b8;font-weight:600;font-size:12px}
.nn-fila .t{margin-left:auto;color:#64748b;font-size:11px;white-space:nowrap}
.nn-vacio{text-align:center;color:#64748b;padding:26px 10px;font-size:13px}.nn-vacio span{display:block;font-size:34px;margin-bottom:6px}
.nn-pref{display:flex;align-items:center;gap:10px;padding:9px 6px;border-bottom:1px solid #16223a}.nn-pref:last-child{border:0}
.nn-pref .i{font-size:18px;width:26px;text-align:center}.nn-pref .x{flex:1}.nn-pref .x small{display:block;color:#64748b;font-size:11.5px;font-weight:600}
.nn-pref .test{background:#16223a;border:0;color:#94a3b8;border-radius:8px;width:30px;height:28px;cursor:pointer;transition:transform .15s,background .15s}.nn-pref .test:hover{background:#243756;transform:scale(1.1)}
.nn-sw{position:relative;width:40px;height:23px;flex:none}.nn-sw input{opacity:0;position:absolute;inset:0;cursor:pointer;margin:0}
.nn-sw i{position:absolute;inset:0;border-radius:12px;background:#334155;transition:background .2s}.nn-sw i::after{content:"";position:absolute;left:3px;top:3px;width:17px;height:17px;border-radius:50%;background:#fff;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.nn-sw input:checked+i{background:linear-gradient(135deg,#0ea5e9,#6366f1)}.nn-sw input:checked+i::after{transform:translateX(17px)}
.nn-sw input:focus-visible+i{box-shadow:0 0 0 3px rgba(56,189,248,.5)}
.nn-sec{color:#64748b;font-weight:800;font-size:11px;font-family:inherit;text-transform:uppercase;letter-spacing:.6px;margin:12px 4px 4px}
.nn-aviso{margin:6px 4px 8px;padding:10px 12px;background:#10233f;border:1px solid #1d4ed8;border-radius:12px;font-size:12.5px;color:#bfdbfe}.nn-aviso button{margin-top:7px;background:#2563eb;border:0;color:#fff;border-radius:8px;padding:6px 12px;font-weight:800;font-size:12px;font-family:inherit;cursor:pointer}
.nn-pt{width:9px;height:9px;border-radius:50%;background:#475569;flex:none;margin-top:5px}.nn-pt.on{background:#22c55e;box-shadow:0 0 8px #22c55e}
.nn-mini{background:#16223a;border:0;color:#7dd3fc;border-radius:8px;padding:5px 10px;font-weight:800;font-size:12px;font-family:inherit;cursor:pointer}.nn-mini:hover{background:#243756}
.nn-modal{position:fixed;inset:0;z-index:2147483100;background:rgba(2,6,23,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;animation:nnFade .2s ease}
.nn-modal>div{width:min(440px,100%);background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:20px;padding:22px;box-shadow:0 30px 80px rgba(0,0,0,.6);font:600 14px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;animation:nnIn .35s cubic-bezier(.2,.9,.3,1.2)}
.nn-modal h3{margin:0 0 8px;font-weight:800;font-size:18px;font-family:inherit}.nn-modal .nn-b{display:flex;gap:10px;margin-top:16px}.nn-modal .nn-b button{flex:1;border:0;border-radius:12px;padding:11px;font-weight:800;font-size:14px;font-family:inherit;cursor:pointer}
.nn-modal .nota{margin-top:10px;padding:12px;border-radius:12px;background:#16223a;border-left:4px solid #a855f7;white-space:pre-wrap;max-height:220px;overflow:auto}
@keyframes nnFade{from{opacity:0}to{opacity:1}}
@media (max-width:600px){#nn-caja{left:10px;right:10px;max-width:none}#nn-panel{right:8px;left:8px;width:auto;top:56px}}
@media (prefers-reduced-motion:reduce){.nn-card,.nn-card h4 .i,#notification-bell,#nn-panel,.nn-fila,.nn-modal>div{animation:none!important;transition:none!important}}`;
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------- tarjetas emergentes
  let caja = null;
  function cajaToasts() {
    if (caja && document.body.contains(caja)) return caja;
    estilos(); caja = document.createElement('div'); caja.id = 'nn-caja'; caja.setAttribute('role', 'status'); caja.setAttribute('aria-live', 'polite');
    (document.fullscreenElement || document.body).appendChild(caja); return caja;
  }
  // en pantalla completa solo se ve lo que está dentro del elemento que ocupa la pantalla: la caja de avisos viaja con él
  document.addEventListener('fullscreenchange', () => { if (!caja) return; try { (document.fullscreenElement || document.body).appendChild(caja); } catch (_) {} });
  const MARCO_NIKA = new Set(['invitacion_pomodoro', 'desafio']);   // invitaciones a estudiar y a retos: con el marco de Nika
  function tarjeta(n, opc) {
    const t = tipoDe(n.tipo), T = TIPOS[t];
    const el = document.createElement('div'); el.className = 'nn-card'; el.style.setProperty('--c', T.color); if (n.datos && n.datos.retoId) el.dataset.reto = n.datos.retoId;
    const marco = MARCO_NIKA.has(t) && window.NikaAssistant && NikaAssistant.cara;
    if (marco) el.classList.add('nn-nika'); el.dataset.id = n.id || '';
    const dur = (opc && opc.dur) || 12000;
    el.innerHTML = `<button class="nn-conf" data-nn-abrir aria-label="Preferencias de notificaciones" title="Preferencias de sonido y avisos">⚙</button><button class="nn-x" aria-label="Cerrar">×</button><h4>${marco ? `<span class="nh-nm">NIKA</span>${NikaAssistant.cara('')}<span class="em">${T.ico}</span><span class="tt">${esc(n.titulo)}</span>` : `<span class="i">${T.ico}</span><span>${esc(n.titulo)}</span>`}</h4>${n.cuerpo ? `<p>${esc(n.cuerpo)}</p>` : ''}${opc && opc.botones ? `<div class="nn-b"></div>` : ''}<i class="nn-barra" style="animation-duration:${dur}ms"></i>`;
    const cierra = () => { el.classList.add('nn-sale'); setTimeout(() => el.remove(), 300); };
    el.querySelector('.nn-x').addEventListener('click', (e) => { e.stopPropagation(); cierra(); if (opc && opc.alCerrar) opc.alCerrar(); });
    el.querySelector('.nn-conf').addEventListener('click', (e) => { e.stopPropagation(); abrirCentro('pref'); });
    if (opc && opc.botones) {
      const b = el.querySelector('.nn-b');
      opc.botones.forEach((bt) => { const x = document.createElement('button'); x.className = bt.clase; x.textContent = bt.txt; x.addEventListener('click', () => { cierra(); bt.fn && bt.fn(); }); b.appendChild(x); });
    }
    const tm = setTimeout(cierra, dur);
    el.addEventListener('mouseenter', () => { el.querySelector('.nn-barra').style.animationPlayState = 'paused'; });
    el.addEventListener('pointerdown', () => clearTimeout(tm));
    cajaToasts().appendChild(el);
    while (caja.children.length > 4) caja.firstChild.remove();
    return el;
  }

  // ---------------------------------------------------------------- título parpadeante, aviso del sistema, badge
  let tituloOriginal = null, parpadeo = null;
  function parpadear(txt) {
    if (!document.hidden) return;
    if (tituloOriginal == null) tituloOriginal = document.title;
    clearInterval(parpadeo); let k = 0;
    parpadeo = setInterval(() => { document.title = (k++ % 2) ? tituloOriginal : '🔔 ' + txt; }, 1000);
  }
  function pararParpadeo() { if (parpadeo) { clearInterval(parpadeo); parpadeo = null; } if (tituloOriginal != null) { document.title = tituloOriginal; tituloOriginal = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pararParpadeo(); });
  window.addEventListener('focus', pararParpadeo);
  function avisoSistema(n, alClic) {
    try {
      if (!prefs.sistema || !('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
      const x = new Notification(n.titulo, { body: n.cuerpo || '', icon: 'assets/n-nika-192.webp', badge: 'assets/n-nika-96.webp', tag: n.id || ('nn-' + Date.now()), requireInteraction: tipoDe(n.tipo) === 'invitacion_pomodoro' });
      x.onclick = () => { try { window.focus(); } catch (_) {} x.close(); alClic && alClic(); };
    } catch (_) {}
  }
  function badgeApp() { try { if (navigator.setAppBadge) { noLeidas > 0 ? navigator.setAppBadge(noLeidas) : navigator.clearAppBadge(); } } catch (_) {} }

  // ---------------------------------------------------------------- acciones por tipo
  async function unirse(n) {
    if (n.id) marcarLeida(n);
    const d = n.datos || {};
    const payload = { fromUsername: n.de_username, toUsername: yo(), sessionId: d.sessionId, tema: d.tema, autoAceptar: true };
    if (typeof window.NikaPomodoroUnirse === 'function') { window.NikaPomodoroUnirse(payload); return; }
    try { sessionStorage.setItem('nika_unirse_pendiente', JSON.stringify(Object.assign({ at: Date.now() }, payload))); } catch (_) {}
    location.href = 'campus.html?unirme=' + encodeURIComponent(n.de_username || '');
  }
  const venc = (n) => n.vence_en && new Date(n.vence_en) < new Date();
  function accionPorDefecto(n) {
    const t = tipoDe(n.tipo);
    if (t === 'invitacion_pomodoro') { if (venc(n)) { tarjeta({ tipo: 'sistema', titulo: 'La invitación venció', cuerpo: 'Pedile a @' + (n.de_username || 'tu amigo') + ' que te invite de nuevo.' }, { dur: 5000 }); marcarLeida(n); return; } return unirse(n); }
    if (t === 'nota_compartida') return verNotaCompartida(n);
    if (t === 'solicitud_amistad' && n.datos && n.datos.friendshipId) { marcarLeida(n); abrirCentro('amigos'); return; }
    if (n.datos && n.datos.url) { marcarLeida(n); location.href = n.datos.url; return; }
    marcarLeida(n);
  }
  // Responde una invitación a un reto desde la tarjeta o desde la campanita (queda guardado en retos_miembros)
  async function responderReto(n, acepta) {
    const id = n && n.datos && n.datos.retoId; if (!id) return;
    try {
      const c = sb(), ses = await c.auth.getSession(), me = ses.data && ses.data.session && ses.data.session.user.id;
      const r = await c.from('retos_miembros').update({ estado: acepta ? 'aceptado' : 'rechazado' }).eq('reto_id', id).eq('user_id', me).select('reto_id');
      if (r.error || !r.data || !r.data.length) throw new Error('sin cambios');
      if (n.id && !n.local && !String(n.id).startsWith('reto-')) marcarLeida(n);
      try { sessionStorage.setItem('nika_reto_inv_' + id, '1'); } catch (_) {}
      if (acepta) { if (typeof window.showToast === 'function') window.showToast('🎯 ¡Te sumaste al reto! Todo lo que estudies cuenta.', 'success'); setTimeout(() => { if (/retos\.html/.test(location.pathname)) location.reload(); }, 600); }
    } catch (_) { if (typeof window.showToast === 'function') window.showToast('No se pudo responder la invitación. Probá desde Retos.', 'error'); }
  }
  function mostrarNotificacion(n, desdeCarga) {
    const t = tipoDe(n.tipo);
    if (t === 'llamada_entrante') { tarjetaLlamada(n, desdeCarga); return; }
    const conBotones = t === 'llamada_perdida' ? [{ txt: '📞 Volver a llamar', clase: 'nn-ok', fn: () => { marcarLeida(n); devolverLlamada(n); } }]
      : t === 'invitacion_pomodoro' ? [{ txt: 'Ahora no', clase: 'nn-no', fn: () => { marcarLeida(n); rechazarInvitacion(n); } }, { txt: '🍅 Unirme', clase: 'nn-ok', fn: () => unirse(n) }]
      : (t === 'desafio' && n.datos && n.datos.retoId) ? [{ txt: 'Ahora no', clase: 'nn-no', fn: () => responderReto(n, false) }, { txt: '🎯 Me sumo', clase: 'nn-ok', fn: () => responderReto(n, true) }]
      : t === 'nota_compartida' ? [{ txt: 'Ver nota', clase: 'nn-ok', fn: () => verNotaCompartida(n) }]
      : (t === 'solicitud_amistad' && n.datos && n.datos.friendshipId) ? [{ txt: 'Rechazar', clase: 'nn-no', fn: () => responderSolicitud(n.datos.friendshipId, false) }, { txt: '✅ Aceptar', clase: 'nn-ok', fn: () => responderSolicitud(n.datos.friendshipId, true) }]
      : (n.datos && n.datos.url) ? [{ txt: 'Abrir', clase: 'nn-ok', fn: () => accionPorDefecto(n) }] : null;
    const retoPend = t === 'desafio' && n.datos && n.datos.retoId && !n.leida;   // la invitación a un reto vuelve a mostrarse hasta que se responda
    if (desdeCarga && !(t === 'invitacion_pomodoro' && !venc(n)) && !retoPend) return;    const mostrar = () => { if (!noMolestar() && quiereAviso(t)) tarjeta(n, { botones: conBotones, dur: (t === 'invitacion_pomodoro' || retoPend) ? 60000 : (t === 'desafio' && n.datos && n.datos.retoId ? 45000 : 12000), alCerrar: () => {} }); };
    // En las páginas con Pomodoro propio la invitación ya llega por su canal y trae su tarjeta: se evita duplicarla
    if (t === 'invitacion_pomodoro' && window.PomodoroSyncManager && !desdeCarga) setTimeout(() => { if (!document.getElementById('nika-pomo-invite') && !n.leida) mostrar(); }, 900);
    else mostrar();
    if (!desdeCarga) {
      const de = String(n.de_username || '').toLowerCase(); if (t === 'invitacion_pomodoro' || t === 'nota_compartida') recNotif[de] = Date.now();
      if (!(recMsg[de] && Date.now() - recMsg[de] < 6000)) sonar(t);
      if (!noMolestar()) { parpadear(n.titulo); avisoSistema(n, () => accionPorDefecto(n)); }
      campanaTiembla();
    }
  }
  // ---------------------------------------------------------------- llamadas 1 a 1 (estado en el servidor: tabla `llamadas`)
  // La tarjeta aparece arriba a la derecha con Atender / Rechazar y suena el timbre. Se cierra sola si quien llama corta,
  // si la atiende otro dispositivo o si vence (45 s).
  async function cargarMotorLlamadas() {
    await cargarScript('voiceManager.js?v=6', () => !!window.VoiceManager);
    await cargarScript('ateneos.js?v=21', () => !!window.NikaAteneos);
    if (!window.NikaAteneos) throw new Error('No se pudo cargar el sistema de llamadas.');
    return window.NikaAteneos;
  }
  const apagarTimbre = () => { try { if (window.NikaRing) window.NikaRing.stop(); } catch (_) {} };
  function cerrarTarjetaLlamada(id) {
    document.querySelectorAll('.nn-card[data-llamada="' + id + '"]').forEach((el) => { el.classList.add('nn-sale'); setTimeout(() => el.remove(), 300); });
    apagarTimbre();
    hist.filter((x) => x.tipo === 'llamada_entrante' && x.datos && x.datos.llamada === id).forEach((x) => marcarLeida(x));
  }
  async function tarjetaLlamada(n, desdeCarga) {
    const id = n.datos && n.datos.llamada;
    if (!id || venc(n) || n.leida) return;
    if (document.querySelector('.nn-card[data-llamada="' + id + '"]')) return;
    if (noMolestar() || !quiereAviso('llamada_entrante')) return;
    try {   // ¿sigue sonando? (puede haberse cancelado mientras la página cargaba)
      const { data } = await sb().from('llamadas').select('estado').eq('id', id).maybeSingle();
      if (!data || data.estado !== 'llamando') { marcarLeida(n); return; }
    } catch (_) {}
    const quien = '@' + (n.de_username || 'alguien');
    const resta = Math.max(4000, (n.vence_en ? new Date(n.vence_en).getTime() : Date.now() + 45000) - Date.now());
    let cerrada = false;
    const fin = () => { cerrada = true; apagarTimbre(); };
    const el = tarjeta({ id: n.id, tipo: 'llamada_entrante', titulo: quien + ' te está llamando', cuerpo: 'Llamada de voz de NikaMed' }, {
      dur: resta,
      alCerrar: fin,
      botones: [
        { txt: '✖ Rechazar', clase: 'nn-no', fn: async () => { fin(); marcarLeida(n); try { await sb().rpc('llamada_rechazar', { p_id: id }); } catch (_) {} } },
        { txt: '📞 Atender', clase: 'nn-ok', fn: async () => {
          fin(); marcarLeida(n);
          try { const m = await cargarMotorLlamadas(); await m.aceptarLlamada(id); }
          catch (e) { tarjeta({ tipo: 'sistema', titulo: 'No se pudo atender', cuerpo: (e && e.message) || 'Probá de nuevo.' }, { dur: 6000 }); }
        } },
      ],
    });
    el.dataset.llamada = id;
    if (quiereSonido('llamada_entrante')) cargarScript('nikaRing.js?v=3', () => !!window.NikaRing).then(() => { if (!cerrada && window.NikaRing) window.NikaRing.start(quien); else if (!cerrada) sonar('llamada_entrante'); });
    parpadear(quien + ' te está llamando');
    campanaTiembla();
    // al vencer, el servidor la marca "sin respuesta" y genera la llamada perdida (el latido dispara esa limpieza)
    setTimeout(() => { if (!cerrada) { fin(); try { sb().rpc('llamada_latido', { p_id: id }).then(() => {}, () => {}); } catch (_) {} } }, resta + 1500);
  }
  async function devolverLlamada(n) {
    try { const m = await cargarMotorLlamadas(); await m.llamarPrivado(n.de_username, n.de_username); }
    catch (e) { tarjeta({ tipo: 'sistema', titulo: 'No se pudo llamar', cuerpo: (e && e.message) || 'Probá de nuevo.' }, { dur: 6000 }); }
  }
  function rechazarInvitacion(n) {
    try { const m = window.PomodoroSyncManager; if (m && m.rechazarInvitacion) m.rechazarInvitacion(n.de_username, (n.datos || {}).sessionId, 'rechazada'); } catch (_) {}
  }

  // ---------------------------------------------------------------- notas compartidas (opción A: el amigo guarda una copia propia)
  function modal(html) {
    estilos(); const m = document.createElement('div'); m.className = 'nn-modal'; m.innerHTML = '<div>' + html + '</div>';
    m.addEventListener('click', (e) => { if (e.target === m) m.remove(); });
    document.body.appendChild(m); return m;
  }
  function verNotaCompartida(n) {
    const d = n.datos || {};
    const m = modal(`<h3>📝 Nota de @${esc(n.de_username)}</h3><div style="color:#94a3b8;font-size:13px">${esc(d.recurso_titulo || 'Material')} · página ${esc(d.pagina || '?')}</div><div class="nota">${esc(d.texto || '(sin texto)')}</div>${(d.etiquetas || []).length ? `<div style="margin-top:8px;color:#c4b5fd;font-size:12.5px">${d.etiquetas.map((e) => '#' + esc(e)).join(' ')}</div>` : ''}<div class="nn-b"><button class="nn-no" data-x="c">Cerrar</button><button class="nn-ok" data-x="g">💾 Guardar en mis notas</button></div>`);
    m.querySelector('[data-x=c]').onclick = () => { m.remove(); marcarLeida(n); };
    m.querySelector('[data-x=g]').onclick = async (e) => {
      e.target.disabled = true;
      const r = await guardarCopia(n);
      e.target.textContent = r ? '✅ Guardada en tus notas' : 'No se pudo guardar';
      sonar(r ? 'ok' : 'error', { forzar: true });
      if (r) { marcarLeida(n); setTimeout(() => m.remove(), 1100); }
    };
  }
  async function guardarCopia(n) {
    const d = n.datos || {};
    try {
      const fila = { recurso: d.recurso || 'compartida:' + n.id, recurso_titulo: d.recurso_titulo || null, modulo: d.modulo || null, up_id: d.up_id || null, tipo: 'material', posicion: d.pagina || null,
        texto: d.texto || '', color: d.color || 'amarillo', anotacion: d.anotacion || null, pos_x: d.pos_x ?? null, pos_y: d.pos_y ?? null, ancho: d.ancho ?? null, tam: d.tam ?? null,
        etiquetas: Array.from(new Set([].concat(d.etiquetas || [], ['de-' + (n.de_username || 'amigo')]))) };
      const { error } = await sb().from('notas_estudio').insert(fila);
      if (!error) { try { window.dispatchEvent(new CustomEvent('nika:notas-cambiaron')); } catch (_) {} }
      return !error;
    } catch (_) { return false; }
  }

  // ---------------------------------------------------------------- cartel: hay que ser amigos
  async function cartelAmistad(username, opc) {
    estilos(); sonar('sistema', { forzar: true });
    const m = modal(`<h3>🤝 Primero tienen que ser amigos</h3><p style="margin:0;color:#cbd5e1">Para usar esta función con <b>@${esc(username)}</b> tenés que enviarle una solicitud de amistad. Cuando la acepte, vas a poder invitarlo a estudiar y compartirle notas.</p><div class="nn-b"><button class="nn-no" data-x="c">Ahora no</button><button class="nn-ok" data-x="s">Enviar solicitud a @${esc(username)}</button></div>`);
    m.querySelector('[data-x=c]').onclick = () => m.remove();
    m.querySelector('[data-x=s]').onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = 'Enviando…';
      let ok = false, estado = '';
      try {
        await cargarScript('friendsManager.js', () => !!window.NikaFriends);
        const { data } = await sb().from('profiles_public').select('id').ilike('username', username).limit(1);
        const id = data && data[0] && data[0].id;
        if (id) { const r = await window.NikaFriends.sendRequest(id); ok = !!r.ok; estado = r.status; }
      } catch (_) {}
      e.target.textContent = ok ? (estado === 'already_friends' ? '✅ Ya son amigos' : estado === 'already_pending' ? '⏳ Ya la enviaste' : '✅ Solicitud enviada') : 'No se pudo enviar';
      sonar(ok ? 'ok' : 'error', { forzar: true });
      if (ok) setTimeout(() => m.remove(), 1400);
    };
  }

  // ---------------------------------------------------------------- envío (RPC con validación de amistad)
  // Además de la tarjeta, el aviso llega como mensaje en el chat (con botón «Unirme» en las invitaciones)
  async function mensajeAlChat(para, tipo, titulo, cuerpo, datos) {
    try {
      const cm = window.ChatManager; if (!cm || !cm.enviarMensaje) return;
      let txt = null;
      if (tipo === 'invitacion_pomodoro') txt = '🍅 Te invito a estudiar juntos' + ((datos && datos.tema) ? ': ' + datos.tema : '') + ' [[estudiar:' + ((datos && datos.sessionId) || 'x') + ']]';
      else if (tipo === 'nota_compartida') txt = '📝 Te compartí una nota' + ((datos && datos.recurso_titulo) ? ' de «' + datos.recurso_titulo + '»' : '') + (datos && datos.pagina ? ' (pág. ' + datos.pagina + ')' : '') + ': ' + String(cuerpo || '').slice(0, 160) + ' [[nota]]';
      if (txt) await cm.enviarMensaje(para, txt);
    } catch (_) {}
  }
  async function enviar(para, tipo, titulo, cuerpo, datos) {
    try {
      const c = sb(); if (!c) return { ok: false, reason: 'sin_conexion' };
      const { data, error } = await c.rpc('nika_notificar', { p_para: para, p_tipo: tipo, p_titulo: titulo || '', p_cuerpo: cuerpo || '', p_datos: datos || {} });
      if (error) return { ok: false, reason: 'error', detalle: error.message };
      if (data && data.ok === false && data.reason === 'no_amigo') cartelAmistad(para);
      if (data && data.ok) mensajeAlChat(para, tipo, titulo, cuerpo, datos);
      return data || { ok: false, reason: 'error' };
    } catch (e) { return { ok: false, reason: 'error', detalle: e && e.message }; }
  }

  // ---------------------------------------------------------------- avisos locales (chat, desafíos...) que también suenan y quedan en la campanita
  const recNotif = {}, recMsg = {};   // última notificación / mensaje recibido por remitente (para no sonar dos veces por lo mismo)
  function aviso(tipo, n) {
    if (tipo === 'mensaje') {
      const de = n && n.datos && n.datos.chat; if (de) { recMsg[String(de).toLowerCase()] = Date.now(); if (Date.now() - (recNotif[String(de).toLowerCase()] || 0) < 6000) return null; }
    }
    const fila = Object.assign({ id: 'l' + Date.now() + Math.random().toString(36).slice(2, 6), tipo, titulo: '', cuerpo: '', datos: {}, leida: false, creada_en: new Date().toISOString(), local: true }, n || {});
    hist.unshift(fila); hist = hist.slice(0, 60); guardarLocal(); recontar(); pintarPanel();
    sonar(tipo); if (!noMolestar()) { parpadear(fila.titulo); avisoSistema(fila, () => { if (fila.datos && fila.datos.url) location.href = fila.datos.url; }); }
    campanaTiembla();
    return fila;
  }

  // ---------------------------------------------------------------- datos y tiempo real
  let canal = null, sondeo = null;
  function recontar() { noLeidas = hist.filter((n) => !n.leida).length; badgeApp(); const bc = document.getElementById('nn-cuenta'); if (bc) bc.textContent = noLeidas ? ' (' + noLeidas + ')' : ''; try { window.dispatchEvent(new CustomEvent('nika:notif-cambio')); } catch (_) {} }
  async function marcarLeida(n) {
    if (!n || n.leida) return; n.leida = true; recontar(); pintarPanel();
    if (!n.local) { try { await sb().from('notificaciones').update({ leida: true }).eq('id', n.id); } catch (_) {} } else guardarLocal();
  }
  async function marcarTodas() {
    hist.forEach((n) => { n.leida = true; }); guardarLocal(); recontar(); pintarPanel();
    try { await sb().from('notificaciones').update({ leida: true }).eq('para_id', uid).eq('leida', false); } catch (_) {}
  }
  async function cargarRemotas(primera) {
    try {
      const { data } = await sb().from('notificaciones').select('*').eq('para_id', uid).order('creada_en', { ascending: false }).limit(40);
      if (!data) return;
      const viejos = new Set(hist.filter((n) => !n.local).map((n) => n.id));
      const nuevas = data.filter((n) => !viejos.has(n.id));
      hist = hist.filter((n) => n.local).concat(data).sort((a, b) => new Date(b.creada_en) - new Date(a.creada_en));
      recontar(); pintarPanel();
      if (primera) nuevas.filter((n) => !n.leida).forEach((n) => mostrarNotificacion(n, true));
      else nuevas.filter((n) => !n.leida && Date.now() - new Date(n.creada_en) < 90000).forEach((n) => mostrarNotificacion(n, false));   // llegó por sondeo (el tiempo real se había caído)
    } catch (_) {}
  }
  function suscribir() {
    try {
      const c = sb(); if (!c || canal) return;
      canal = c.channel('nika_notif_' + uid)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notificaciones', filter: 'para_id=eq.' + uid }, ({ new: n }) => {
          if (!n || hist.some((x) => x.id === n.id)) return;
          hist.unshift(n); recontar(); pintarPanel(); mostrarNotificacion(n, false);
        })
        // la llamada cambió de estado (cancelada, atendida en otro dispositivo, vencida…): se apaga la tarjeta y el timbre
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'llamadas', filter: 'callee_id=eq.' + uid }, ({ new: f }) => {
          if (f && f.estado !== 'llamando') cerrarTarjetaLlamada(f.id);
        })
        .subscribe((estado) => { if ((estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') && canal) { const _x = canal; canal = null; try { c.removeChannel(_x); } catch (_) {} setTimeout(suscribir, 6000); } });
    } catch (_) {}
  }

  // la campana del campus (si la página la tiene) se sacude cuando llega algo
  function campanaTiembla() { const cb = document.getElementById('notification-bell'); if (cb) { cb.classList.remove('nn-tiembla'); void cb.offsetWidth; cb.classList.add('nn-tiembla'); } }

  // ---------------------------------------------------------------- panel de notificaciones
  let panel = null, pestana = 'notif';
  function montarUI() {
    if (panel) return;
    estilos();
    panel = document.createElement('div'); panel.id = 'nn-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Centro de notificaciones');
    document.body.appendChild(panel);
    // no hay ícono propio: se abre con el ⚙ de cada aviso o con la campana del campus
    document.addEventListener('click', (e) => { if (panel.classList.contains('on') && !panel.contains(e.target) && !e.target.closest('[data-nn-abrir]') && !e.target.closest('.nn-x')) panel.classList.remove('on'); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') panel.classList.remove('on'); });
  }
  function marcarSilencio() { const b = document.getElementById('notification-bell'); if (b) b.classList.toggle('nn-silencio', !!prefs.silencio); }
  function abrirCentro(tab) { if (!panel) return; if (typeof tab !== 'string') tab = null; if (tab) pestana = tab; pintarPanel(); if (!panel.classList.contains('on') || tab === 'amigos') cargarAmigos(); panel.classList.toggle('on', tab ? true : !panel.classList.contains('on')); }

  function filaHtml(n, i) {
    const t = tipoDe(n.tipo), T = TIPOS[t];
    return `<div class="nn-fila ${n.leida ? '' : 'nl'}" data-i="${i}" style="animation-delay:${Math.min(i, 8) * 30}ms"><span class="nn-ico" style="background:color-mix(in srgb,${T.color} 20%,#0b1220)">${T.ico}</span><div style="min-width:0"><b>${esc(n.titulo)}</b>${n.cuerpo ? `<small>${esc(n.cuerpo)}</small>` : ''}</div><span class="t">${hace(n.creada_en)}</span></div>`;
  }
  function filaPref(t) {
    const T = TIPOS[t];
    return `<div class="nn-pref"><span class="i">${T.ico}</span><div class="x">${T.nom}</div><button class="test" data-test="${t}" title="Probar el sonido" aria-label="Probar sonido de ${T.nom}">🔊</button><label class="nn-sw" title="Sonido"><input type="checkbox" data-son="${t}" ${prefs.sonido[t] !== false ? 'checked' : ''}><i></i></label><label class="nn-sw" title="Aviso en pantalla"><input type="checkbox" data-avi="${t}" ${prefs.aviso[t] !== false ? 'checked' : ''}><i></i></label></div>`;
  }
  let amigosCache = [], solicitudesCache = [], amigosEstado = 'cargando';
  // solicitudes de amistad pendientes (vienen del servidor, así se ven igual en todos tus dispositivos)
  function solicitudesHtml() {
    if (!solicitudesCache.length) return '';
    return `<div class="nn-sec">Solicitudes de amistad · ${solicitudesCache.length}</div>` + solicitudesCache.map((s) => `<div class="nn-fila nl" style="cursor:default"><span class="nn-ico" style="background:color-mix(in srgb,#22c55e 20%,#0b1220)">🤝</span><div style="min-width:0"><b>${esc(s.fullname || s.username)}</b><small>@${esc(s.username)} quiere ser tu amigo</small></div><span style="display:flex;gap:6px;margin-left:auto"><button class="nn-mini" data-sol-no="${esc(s.friendshipId)}">Rechazar</button><button class="nn-mini" data-sol-ok="${esc(s.friendshipId)}">Aceptar</button></span></div>`).join('');
  }
  async function responderSolicitud(id, acepta, btn) {
    if (btn) btn.disabled = true;
    let r = { ok: false };
    try { r = acepta ? await window.NikaFriends.acceptById(id) : await window.NikaFriends.remove(id); } catch (e) { r = { ok: false, error: e && e.message }; }
    if (!r.ok) { if (btn) btn.disabled = false; tarjeta({ tipo: 'sistema', titulo: 'No se pudo responder la solicitud', cuerpo: r.error || 'Probá de nuevo en unos segundos.' }, { dur: 5000 }); }
    else tarjeta({ tipo: 'sistema', titulo: acepta ? '¡Ya son amigos!' : 'Solicitud rechazada', cuerpo: '' }, { dur: 3500 });
    hist.forEach((n) => { if (n.datos && n.datos.friendshipId === id) marcarLeida(n); });
    await cargarAmigos();
  }
  function pintarPanel() {
    if (!panel) return;
    const permiso = 'Notification' in window ? Notification.permission : 'denied';
    let cuerpo = '';
    if (pestana === 'notif') {
      const aviso = permiso === 'default' ? `<div class="nn-aviso">🔔 Activá los avisos del sistema para enterarte aunque tengas el sitio minimizado.<br><button data-x="permiso">Activar avisos</button></div>` : '';
      cuerpo = aviso + solicitudesHtml() + (hist.length ? hist.map(filaHtml).join('') : `<div class="nn-vacio"><span>🔔</span>Todavía no tenés notificaciones.<br>Acá van a aparecer las invitaciones de tus amigos y las notas que te compartan.</div>`);
    } else if (pestana === 'amigos') {
      const on = amigosCache.filter((f) => estaEnLinea(f.username)), off = amigosCache.filter((f) => !estaEnLinea(f.username));
      const fila = (f, en) => `<div class="nn-fila" style="cursor:default"><span class="nn-pt ${en ? 'on' : ''}"></span><div style="min-width:0"><b>${esc(f.fullname || f.username)}</b><small>@${esc(f.username)} · ${en ? 'en línea' : 'desconectado'}</small></div>${en ? `<button class="nn-mini" style="margin-left:auto" data-chat="${esc(f.username)}">💬 Chatear</button>` : ''}</div>`;
      cuerpo = prefs.invisible ? `<div class="nn-aviso">👻 Estás en modo invisible: tus amigos no ven que estás en línea. Podés cambiarlo en Preferencias.</div>` : '';
      cuerpo += solicitudesHtml();
      if (!amigosCache.length && amigosEstado === 'cargando') cuerpo += `<div class="nn-vacio"><span>⏳</span>Cargando tus amigos…</div>`;
      else if (!amigosCache.length && amigosEstado === 'error') cuerpo += `<div class="nn-vacio"><span>⚠️</span>No pudimos cargar tus amigos.<br><button class="nn-mini" data-x="reintentar-amigos" style="margin-top:8px">Reintentar</button></div>`;
      else cuerpo += amigosCache.length ? `<div class="nn-sec">En línea · ${on.length}</div>${on.map((f) => fila(f, true)).join('') || '<div class="nn-vacio" style="padding:10px">Nadie conectado ahora.</div>'}<div class="nn-sec">Desconectados · ${off.length}</div>${off.slice(0, 20).map((f) => fila(f, false)).join('')}` : `<div class="nn-vacio"><span>🤝</span>Todavía no tenés amigos.<br>Agregalos desde «Comunidad & Amigos» para invitarlos a estudiar.</div>`;
    } else {
      cuerpo = `<div class="nn-pref"><span class="i">🔇</span><div class="x">Silenciar todos los sonidos<small>Las notificaciones siguen apareciendo, sin sonido</small></div><label class="nn-sw"><input type="checkbox" data-g="silencio" ${prefs.silencio ? 'checked' : ''}><i></i></label></div>
        <div class="nn-pref"><span class="i">🎚️</span><div class="x">Volumen<small>Para todos los tonos</small></div><input type="range" min="10" max="100" value="${Math.round(prefs.volumen * 100)}" data-vol style="width:110px"></div>
        <div class="nn-sec">Por tipo · sonido · aviso en pantalla</div>${Object.keys(TIPOS).map(filaPref).join('')}
        <div class="nn-sec">Más opciones</div>
        <div class="nn-pref"><span class="i">🖥️</span><div class="x">Avisos del sistema<small>Si el sitio está minimizado o en otra pestaña${permiso === 'denied' ? ' · bloqueados en tu navegador' : ''}</small></div><label class="nn-sw"><input type="checkbox" data-g="sistema" ${prefs.sistema && permiso === 'granted' ? 'checked' : ''}><i></i></label></div>
        <div class="nn-pref"><span class="i">📲</span><div class="x">Avisos con la app cerrada<small>Te llegan al celular o la compu aunque no tengas NikaMed abierto</small></div><label class="nn-sw"><input type="checkbox" data-g="push" ${prefs.push ? 'checked' : ''}><i></i></label></div>${prefs.push && !pushActivo ? `<div class="nn-aviso" style="margin:2px 0 8px">${esc(MOTIVOS_PUSH[pushMotivo] || MOTIVOS_PUSH.permiso)}${pushMotivo === 'permiso' || !pushMotivo ? ' <button class="test" data-x="permiso" style="width:auto;padding:0 10px;margin-left:4px">Permitir</button>' : ''}</div>` : ''}
        <div class="nn-pref"><span class="i">👻</span><div class="x">Aparecer invisible<small>Tus amigos no ven si estás en línea</small></div><label class="nn-sw"><input type="checkbox" data-g="invisible" ${prefs.invisible ? 'checked' : ''}><i></i></label></div>
        <div class="nn-aviso" style="margin-top:10px">🎯 No molestar automático: durante un examen y dentro de los simuladores no suena nada ni aparecen tarjetas (todo queda acá). Leyendo un PDF en pantalla completa sí te avisamos.</div>`;
    }
    panel.innerHTML = `<div class="nn-cab"><b>🔔 Notificaciones</b><button data-x="todas" title="Marcar todas como leídas">✓ Leídas</button></div>
      <div class="nn-tabs"><button data-p="notif" class="${pestana === 'notif' ? 'on' : ''}">Avisos${noLeidas ? ' · ' + noLeidas : ''}</button><button data-p="amigos" class="${pestana === 'amigos' ? 'on' : ''}">Amigos</button><button data-p="pref" class="${pestana === 'pref' ? 'on' : ''}">⚙️ Preferencias</button></div>
      <div class="nn-cuerpo">${cuerpo}</div>`;
  }
  function enlazarPanel() {
    panel.addEventListener('click', async (e) => {
      const q = (s) => e.target.closest(s);
      let el;
      if ((el = q('[data-sol-ok]'))) return void responderSolicitud(el.dataset.solOk, true, el);
      if ((el = q('[data-sol-no]'))) return void responderSolicitud(el.dataset.solNo, false, el);
      if (q('[data-x=reintentar-amigos]')) { amigosEstado = 'cargando'; pintarPanel(); return cargarAmigos(); }
      if ((el = q('[data-p]'))) { pestana = el.dataset.p; if (pestana === 'amigos') cargarAmigos(); pintarPanel(); return; }
      if (q('[data-x=todas]')) return marcarTodas();
      if (q('[data-x=permiso]')) { try { const r = await Notification.requestPermission(); if (r === 'granted') { prefs.sistema = true; guardarPrefs(); sonar('ok', { forzar: true }); if (prefs.push) { await suscribirPush(false); } } } catch (_) {} return pintarPanel(); }
      if ((el = q('[data-test]'))) return void sonar(el.dataset.test, { forzar: true });
      if ((el = q('[data-chat]'))) { panel.classList.remove('on'); if (window.NikaChat) window.NikaChat.conversacion(el.dataset.chat); return; }
      if ((el = q('.nn-fila[data-i]'))) { const n = hist[+el.dataset.i]; if (n) { accionPorDefecto(n); marcarLeida(n); } }
    });
    panel.addEventListener('change', async (e) => {
      const t = e.target;
      if (t.dataset.son) { prefs.sonido[t.dataset.son] = t.checked; guardarPrefs(); if (t.checked) sonar(t.dataset.son, { forzar: true }); }
      else if (t.dataset.avi) { prefs.aviso[t.dataset.avi] = t.checked; guardarPrefs(); }
      else if (t.dataset.g === 'silencio') { prefs.silencio = t.checked; guardarPrefs(); marcarSilencio(); }
      else if (t.dataset.g === 'invisible') { prefs.invisible = t.checked; guardarPrefs(); aplicarInvisible(); pintarPanel(); }
      else if (t.dataset.g === 'sistema') {
        if (t.checked && 'Notification' in window && Notification.permission !== 'granted') { try { await Notification.requestPermission(); } catch (_) {} }
        prefs.sistema = t.checked && 'Notification' in window && Notification.permission === 'granted'; guardarPrefs(); if (prefs.sistema && prefs.push) await suscribirPush(false); pintarPanel();
      } else if (t.dataset.g === 'push') { prefs.push = t.checked; guardarPrefs(); pintarPanel(); if (t.checked) await suscribirPush(true); else { await cancelarPush(); pushMotivo = ''; } pintarPanel(); }
    });
    panel.addEventListener('input', (e) => { if (e.target.hasAttribute('data-vol')) { prefs.volumen = e.target.value / 100; guardarPrefs(); } });
    panel.addEventListener('change', (e) => { if (e.target.hasAttribute('data-vol')) sonar('ok', { forzar: true }); });
  }

  // ---------------------------------------------------------------- amigos en línea / invisible
  function estaEnLinea(username) { try { return !!(window.ChatManager && window.ChatManager.estaEnLinea && window.ChatManager.estaEnLinea({ username })); } catch (_) { return false; } }
  async function cargarAmigos() {
    try {
      await cargarScript('friendsManager.js', () => !!window.NikaFriends);
      const [a, s] = await Promise.all([window.NikaFriends.listFriends(), window.NikaFriends.listIncoming()]);
      amigosCache = a; solicitudesCache = s; amigosEstado = 'ok';
    } catch (e) { amigosEstado = 'error'; console.warn('[NikaNotif] no se pudieron cargar los amigos:', e && e.message); }
    pintarPanel();
  }
  function aplicarInvisible() {
    const cm = window.ChatManager; if (!cm) return;
    try { if (prefs.invisible) cm.detenerPresenciaGlobal && cm.detenerPresenciaGlobal(); else cm.iniciarPresenciaGlobal && cm.iniciarPresenciaGlobal(); } catch (_) {}
  }

  const MOTIVOS_PUSH = {
    permiso: 'Falta permitir las notificaciones en este navegador para que lleguen con la app cerrada.',
    denegado: 'Bloqueaste las notificaciones de este sitio en el navegador. Activalas desde el candado de la barra de direcciones y volvé a abrir este panel.',
    servicio: 'Este navegador no pudo activar los avisos con la app cerrada. En Brave: brave://settings/privacy → activá «Usar Google Services para mensajes push».',
    soporte: 'Este navegador no admite avisos con la app cerrada. En iPhone, instalá NikaMed en la pantalla de inicio para recibirlos.',
    guardado: 'No pudimos registrar este dispositivo ahora. Probá de nuevo en unos minutos.',
    error: 'No se pudo activar en este dispositivo. Probá de nuevo o recargá la página.',
  };
  // push con la app cerrada
  let pushActivo = false, pushMotivo = '';
  const b64 = (s) => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
  async function estadoPush() {
    try { const reg = await navigator.serviceWorker.getRegistration(); const s = reg && await reg.pushManager.getSubscription(); pushActivo = !!s; } catch (_) { pushActivo = false; }
  }
  async function suscribirPush(pedir) {
    try {
      if (!VAPID_PUBLICA || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { pushMotivo = 'soporte'; return false; }
      if (Notification.permission === 'denied') { pushMotivo = 'denegado'; return false; }
      if (Notification.permission !== 'granted') { if (!pedir) { pushMotivo = 'permiso'; return false; } if ((await Notification.requestPermission()) !== 'granted') { pushMotivo = Notification.permission === 'denied' ? 'denegado' : 'permiso'; return false; } }
      const reg = await navigator.serviceWorker.ready;
      let s = await reg.pushManager.getSubscription();
      if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLICA) });
      const j = s.toJSON();
      const r = await sb().from('push_suscripciones').upsert({ endpoint: j.endpoint, user_id: uid, p256dh: j.keys.p256dh, auth: j.keys.auth, agente: navigator.userAgent.slice(0, 160) }, { onConflict: 'endpoint' });
      if (r && r.error) { pushMotivo = 'guardado'; return false; }
      pushActivo = true; pushMotivo = ''; return true;
    } catch (e) { pushMotivo = /push service|AbortError|NotAllowed|registration failed/i.test(String(e && (e.message || e.name))) ? 'servicio' : 'error'; return false; }
  }
  async function cancelarPush() {
    try { const reg = await navigator.serviceWorker.getRegistration(); const s = reg && await reg.pushManager.getSubscription(); if (s) { await sb().from('push_suscripciones').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); } } catch (_) {}
    pushActivo = false;
  }

  // ---------------------------------------------------------------- solicitudes de amistad nuevas (también suenan y quedan en la campanita)
  const LS_SOL = 'nika_sol_vistas';
  let solVistas = null, solPrimera = true;
  async function revisarSolicitudes() {
    try {
      if (!window.NikaFriends) return;
      if (!solVistas) { try { const g = localStorage.getItem(LS_SOL); solPrimera = g == null; solVistas = new Set(JSON.parse(g || '[]')); } catch (_) { solVistas = new Set(); } }
      const inc = await window.NikaFriends.listIncoming();
      const vigentes = new Set(inc.map((f) => f.friendshipId));
      hist.forEach((n) => { if (n.datos && n.datos.friendshipId && !n.leida && !vigentes.has(n.datos.friendshipId)) marcarLeida(n); });
      inc.forEach((f) => {
        if (solVistas.has(f.friendshipId)) return; solVistas.add(f.friendshipId);
        if (hist.some((n) => n.datos && n.datos.friendshipId === f.friendshipId)) return;
        aviso('solicitud_amistad', { titulo: '@' + f.username + ' quiere ser tu amigo', cuerpo: 'Tocá para aceptarla o rechazarla.', datos: { friendshipId: f.friendshipId } });
      });
      solPrimera = false;
      try { localStorage.setItem(LS_SOL, JSON.stringify(Array.from(solVistas).slice(-200))); } catch (_) {}
    } catch (_) {}
  }
  // ¿aceptaron una solicitud que yo había mandado? (las enviadas pendientes se recuerdan entre páginas)
  const LS_ENV = 'nika_sol_enviadas';
  async function revisarAceptadas() {
    try {
      if (!window.NikaFriends) return;
      let previas = []; try { previas = JSON.parse(localStorage.getItem(LS_ENV) || '[]'); } catch (_) {}
      const [pend, amigos] = await Promise.all([window.NikaFriends.listOutgoing(), window.NikaFriends.listFriends()]);
      const vigentes = new Set(pend.map((p) => p.friendshipId));
      previas.forEach((id) => { if (vigentes.has(id)) return; const a = amigos.find((f) => f.friendshipId === id); if (a) aviso('solicitud_amistad', { titulo: '@' + a.username + ' aceptó tu solicitud', cuerpo: '¡Ya son amigos! Ahora podés invitarlo a estudiar y compartirle notas.', datos: { url: 'campus.html' } }); });
      localStorage.setItem(LS_ENV, JSON.stringify(Array.from(vigentes)));
    } catch (_) {}
  }
  function vigilarSolicitudes() {
    revisarAceptadas(); window.addEventListener('nika:friends-changed', revisarAceptadas);
    cargarAmigos(); window.addEventListener('nika:friends-changed', cargarAmigos);
    revisarSolicitudes();
    window.addEventListener('nika:friends-changed', revisarSolicitudes);
    try { window.NikaFriends.startRealtime(); } catch (_) {}
  }

  // ---------------------------------------------------------------- utilidades de carga
  function cargarScript(src, listo) {
    const cola = (window.__nikaCarga = window.__nikaCarga || {}), k = String(src).split('?')[0];
    return new Promise((res) => {
      if (listo && listo()) return res(true);
      if (cola[k]) { cola[k].then(() => res(!listo || !!listo())); return; }   // otro módulo ya lo está bajando
      if (document.querySelector('script[src*="' + k + '"]')) { let n = 0; const t = setInterval(() => { if ((listo && listo()) || ++n > 50) { clearInterval(t); res(!listo || !!listo()); } }, 100); return; }   // ya está en la página
      const base = (() => { const s = document.querySelector('script[src*="nikaNotificaciones.js"]'); return s ? s.src.replace(/nikaNotificaciones\.js.*$/, '') : 'js/'; })();
      const s = document.createElement('script'); s.src = base + src;
      cola[k] = new Promise((r2) => { s.onload = () => r2(true); s.onerror = () => r2(false); });
      cola[k].then(res); document.head.appendChild(s);
    });
  }

  // ---------------------------------------------------------------- arranque
  let iniciado = false;
  async function iniciar() {
    if (iniciado || !hayUsuario() || !window.NikaSupabase) return;
    iniciado = true;
    try { await window.NikaSupabase.ready; } catch (_) { iniciado = false; return; }
    try { const { data } = await sb().auth.getSession(); uid = data && data.session && data.session.user && data.session.user.id; } catch (_) {}
    if (!uid) { iniciado = false; return; }
    // preferencias guardadas en la cuenta (mandan sobre las locales, para que valgan en todos los dispositivos)
    try { const { data } = await sb().from('notif_preferencias').select('prefs').eq('user_id', uid).maybeSingle(); if (data && data.prefs) { prefs = Object.assign({}, PREFS0, prefs, data.prefs); try { localStorage.setItem(LS_PREFS, JSON.stringify(prefs)); } catch (_) {} } } catch (_) {}
    hist = leerLocal().map((n) => Object.assign(n, { local: true }));
    montarUI(); enlazarPanel(); recontar(); pintarPanel();
    await cargarRemotas(true);
    suscribir();
    estadoPush(); if (prefs.push && VAPID_PUBLICA) suscribirPush(false);
    // por defecto los avisos con la app cerrada están activados: la primera vez que tocás algo en este dispositivo se pide el permiso del navegador (una sola vez)
    try {
      if (prefs.push !== false && 'Notification' in window && Notification.permission === 'default' && !localStorage.getItem('nika_push_pedido')) {
        const pedir = () => { document.removeEventListener('click', pedir, true); document.removeEventListener('keydown', pedir, true); try { localStorage.setItem('nika_push_pedido', '1'); } catch (_) {} suscribirPush(true).then(() => { try { pintarPanel(); } catch (_) {} }); };
        document.addEventListener('click', pedir, true); document.addEventListener('keydown', pedir, true);
      }
    } catch (_) {}
    // lo que se marcó en el Lector Nika sin conexión se sube solo al volver internet, en cualquier página (js/estudio/pdfSync.js)
    try {
      const subirPdf = () => { if (navigator.onLine && localStorage.getItem('nika_pdf_sync_pend') === '1') cargarScript('estudio/pdfSync.js?v=1', () => !!window.NikaPdfSync).then(() => { if (window.NikaPdfSync) window.NikaPdfSync.sincronizar(); }); };
      subirPdf(); window.addEventListener('online', () => setTimeout(subirPdf, 1500 + Math.random() * 2500));
      // descargas de PDF para leer sin conexión en curso: se reanudan solas al cambiar de página (js/estudio/pdfOffline.js)
      if (localStorage.getItem('nika_pdf_off_cola')) cargarScript('estudio/pdfOffline.js?v=8', () => !!window.NikaPdfOffline).then(() => { if (window.NikaPdfOffline) window.NikaPdfOffline.reanudar(); });
    } catch (_) {}
    sondeo = setInterval(() => { if (!document.hidden) cargarRemotas(false); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) cargarRemotas(false); });
    // presencia global (amigos en línea) en toda página: respeta el modo invisible
    cargarScript('friendsManager.js', () => !!window.NikaFriends).then(() => { vigilarSolicitudes(); return cargarScript('chatManager.js?v=7', () => !!window.ChatManager); }).then(() => { if (!prefs.invisible && window.ChatManager) window.ChatManager.iniciarPresenciaGlobal().catch(() => {}); });
  }
  function esperar(n) {
    if (iniciado) return;
    if (hayUsuario() && window.NikaSupabase) return void iniciar();
    if (n < 40) setTimeout(() => esperar(n + 1), 500);
  }

  window.NikaNotif = { enviar, aviso, tarjeta, estilos, marcarLeida, responderReto, sonar, cartelAmistad, abrirCentro, estaEnLinea, prefs: () => prefs, tipos: TIPOS, noMolestar, suscribirPush, unirse, historial: () => hist.slice(), noLeidas: () => noLeidas, marcarTodas, accion: (n) => { accionPorDefecto(n); marcarLeida(n); }, _iniciar: iniciar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => esperar(0)); else esperar(0);
})();
