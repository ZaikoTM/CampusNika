/* Campus Nika — 🍅 Sala de estudio (sala de espera del Pomodoro compartido).
   El Host arma la sala, invita (hasta 4) y recién cuando toca "Iniciar" arranca el reloj para todos a la vez.
   Los invitados ven la sala (quiénes están, cuánto dura, qué se estudia) hasta que el Host inicia.
   Depende de: PomodoroEngine, PomodoroSyncManager, NikaFriends (todos ya cargados en campus.html). */
(function () {
  'use strict';
  const MAX = 4;
  const DATA_FILES = { cirugia: 'data/cirugia.json', ginecologia: 'data/gineco_data.json', siam: 'data/siam_data.json' };
  const NOMBRES_MODULO = { cirugia: 'Cirugía', ginecologia: 'Ginecología', siam: 'S.I.A.M.', biblioteca: 'Estudio libre' };
  const AVATAR = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fca5a5'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E";

  let salaChatAbierto = false, retoAbierto = false, retoPre = [], retosAct = null, overlay = null, abierta = false, contando = false, amigos = [], unidades = null, timer = null, pickerAbierto = false, desuscribir = [], enCurso = false, ultimoHtml = '';
  const E = () => window.PomodoroEngine;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // Avisos de la sala: los dice Nika (globo con su marco); si el usuario los apagó en Notificaciones, vuelve el toast común
  if (!window.NikaChatSala && !document.querySelector('script[src*="chatSala.js"]')) { const sc = document.createElement('script'); sc.src = 'js/chatSala.js?v=7'; document.head.appendChild(sc); }
  const toast = (m, t) => {
    try { if (window.NikaAssistant && NikaAssistant.hablar && NikaAssistant.hablar({ html: String(m).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])), anim: t === 'success' ? 'celebra' : 'feliz', cara: t === 'success' ? 'fel' : '', ms: 4200 })) return; } catch (_) {}
    if (typeof window.showToast === 'function') window.showToast(m, t);
  };
  const yo = () => { try { return JSON.parse(localStorage.getItem('nika_currentUser')) || null; } catch (_) { return null; } };
  const perfil = (u) => amigos.find((a) => a.username === u) || ((yo() && yo().username === u) ? yo() : null);

  function css() {
    if (document.getElementById('nika-sala-css')) return;
    const st = document.createElement('style'); st.id = 'nika-sala-css';
    st.textContent = `
    #sala-overlay{position:fixed;inset:0;z-index:3900;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(circle at 50% 20%,rgba(190,18,60,.55),rgba(30,4,10,.94) 70%);backdrop-filter:blur(6px);animation:salaFade .3s ease}
    @keyframes salaFade{from{opacity:0}to{opacity:1}}
    .sala-card{position:relative;overflow:hidden;width:min(560px,100%);max-height:94vh;overflow-y:auto;border-radius:26px;padding:26px 24px 22px;color:#fff1f2;background:linear-gradient(160deg,rgba(76,5,25,.96),rgba(32,4,12,.98));border:1px solid rgba(251,113,133,.4);box-shadow:0 30px 80px -20px rgba(225,29,72,.7),0 0 0 1px rgba(255,255,255,.04) inset;animation:salaPop .45s cubic-bezier(.2,1.3,.4,1)}
    @keyframes salaPop{from{opacity:0;transform:translateY(24px) scale(.94)}to{opacity:1;transform:none}}
    .sala-bg{position:absolute;inset:0;pointer-events:none;overflow:hidden}
    .sala-bg span{position:absolute;bottom:-40px;font-size:1.6rem;opacity:.16;animation:salaSube linear infinite}
    @keyframes salaSube{to{transform:translateY(-640px) rotate(40deg);opacity:0}}
    .sala-head{position:relative;text-align:center}
    .sala-tomate{font-size:3.2rem;display:inline-block;animation:salaLate 1.8s ease-in-out infinite;filter:drop-shadow(0 6px 18px rgba(244,63,94,.8))}
    @keyframes salaLate{0%,100%{transform:scale(1) rotate(-4deg)}50%{transform:scale(1.12) rotate(4deg)}}
    .sala-head h2{margin:2px 0 2px;font-size:1.45rem;font-weight:800;letter-spacing:.01em}
    .sala-head p{margin:0;font-size:.82rem;color:#fda4af}
    .sala-x{position:absolute;top:-6px;right:-4px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;cursor:pointer;font-size:.95rem}
    .sala-x:hover{background:rgba(255,255,255,.2)}
    .sala-config{position:relative;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:16px 0 4px}
    .sala-cfg-item{display:flex;flex-direction:column;gap:4px;font-size:.66rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#fda4af}
    .sala-cfg-item input,.sala-cfg-item select{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(251,113,133,.35);border-radius:10px;padding:8px 10px;font:inherit;font-size:.85rem;font-weight:700;text-transform:none;letter-spacing:0;outline:none}
    .sala-cfg-item input{width:78px;text-align:center}.sala-cfg-item select{max-width:230px}
    .sala-cfg-item input:focus,.sala-cfg-item select:focus{border-color:#fb7185;box-shadow:0 0 0 3px rgba(251,113,133,.25)}
    .sala-cfg-item option,.sala-cfg-item optgroup{background:#3b0a1a;color:#fff}
    .sala-chips{position:relative;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0 4px}
    .sala-chip{padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(251,113,133,.3);font-size:.78rem;font-weight:700}
    .sala-meter{position:relative;display:flex;justify-content:center;align-items:center;gap:6px;margin:16px 0 6px;font-size:.78rem;font-weight:800;color:#fecdd3}
    .sala-meter i{font-style:normal;font-size:1.1rem;filter:grayscale(1);opacity:.35;transition:all .35s cubic-bezier(.2,1.6,.4,1)}
    .sala-meter i.on{filter:none;opacity:1;transform:scale(1.2)}
    .sala-seats{position:relative;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin:8px 0 6px}
    .sala-seat{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}
    .sala-av{position:relative;width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);border:2px dashed rgba(251,113,133,.45);color:#fda4af;font-size:1.5rem;font-weight:800;cursor:default;transition:transform .2s}
    .sala-av img{width:100%;height:100%;border-radius:50%;object-fit:cover}
    .sala-seat.libre .sala-av{cursor:pointer}
    .sala-seat.libre .sala-av:hover{transform:scale(1.08);border-color:#fb7185;box-shadow:0 0 22px rgba(251,113,133,.6)}
    .sala-seat.libre.host-ve .sala-av{animation:salaHueco 2.4s ease-in-out infinite}
    @keyframes salaHueco{0%,100%{box-shadow:0 0 0 0 rgba(251,113,133,.45)}50%{box-shadow:0 0 0 9px rgba(251,113,133,0)}}
    .sala-seat.entro .sala-av{border:3px solid #fb7185;border-style:solid;box-shadow:0 0 22px rgba(244,63,94,.75);animation:salaEntra .6s cubic-bezier(.2,1.7,.4,1)}
    @keyframes salaEntra{from{transform:scale(.2) rotate(-30deg);opacity:0}to{transform:none;opacity:1}}
    .sala-seat.host .sala-av{border:3px solid #fbbf24;border-style:solid;box-shadow:0 0 24px rgba(251,191,36,.6)}
    .sala-seat.espera .sala-av{border-style:solid;border-color:#fda4af;animation:salaEspera 1.4s ease-in-out infinite}
    @keyframes salaEspera{0%,100%{opacity:.55}50%{opacity:1}}
    .sala-tag{position:absolute;right:-6px;bottom:-4px;min-width:22px;height:22px;border-radius:50%;background:#22c55e;color:#fff;font-size:.7rem;display:flex;align-items:center;justify-content:center;border:2px solid #4c0519}
    .sala-tag.crown{background:#f59e0b}.sala-tag.off{background:#94a3b8}
    .sala-nom{max-width:100%;font-size:.7rem;font-weight:700;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ffe4e6}
    .sala-nom small{display:block;font-size:.62rem;font-weight:600;color:#fda4af}
    .sala-cancel{border:0;background:none;color:#fda4af;font-size:.62rem;cursor:pointer;text-decoration:underline;padding:0}
    .sala-picker{position:relative;margin:10px 0 2px;padding:12px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(251,113,133,.3);animation:salaPop .25s ease}
    .sala-picker h4{margin:0 0 8px;font-size:.82rem;font-weight:800}
    .sala-prox{margin:10px 0 0;font-size:.8rem;color:#fecdd3;text-align:center}.sala-prox b{color:#fff}
    .sala-chat{margin:12px 0 4px;border-radius:16px;border:1px solid rgba(251,113,133,.3);background:rgba(255,255,255,.05);overflow:hidden}
    .sala-chat-t{width:100%;display:flex;align-items:center;gap:8px;padding:10px 14px;border:0;background:transparent;color:inherit;font:800 .84rem 'Plus Jakarta Sans',sans-serif;cursor:pointer;text-align:left}
    .sala-chat-t span{margin-left:auto;opacity:.7}.sala-chat-n{background:#f43f5e;color:#fff;border-radius:999px;padding:0 7px;font-size:.7rem;animation:salaPop .3s ease}
    #sala-chat-host{border-top:1px solid rgba(251,113,133,.25)}
    .sala-retos{position:relative;margin:12px 0 4px;padding:12px 14px;border-radius:18px;background:linear-gradient(135deg,rgba(251,191,36,.16),rgba(244,63,94,.14));border:1px solid rgba(251,191,36,.35)}
    .sala-retos-h{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.84rem}
    .sala-retos-h a{color:#fde68a;font-weight:800;font-size:.76rem;text-decoration:none}
    .sala-reto{margin-top:8px}.sala-reto .n{display:block;font-weight:800;font-size:.86rem;margin-bottom:6px}
    .sala-reto .b{height:10px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}
    .sala-reto .b i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#fbbf24,#fb7185);transition:width 1s cubic-bezier(.22,1,.36,1)}
    .sala-reto .b i{position:relative;overflow:hidden}.sala-reto .b i::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.55) 50%,transparent 70%);animation:salaBrillo 1.8s linear infinite}
    .sala-reto .b{position:relative}.sala-reto.sube .b{animation:salaPop .5s ease}
    @keyframes salaBrillo{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
    .sala-reto small{display:block;margin-top:4px;opacity:.85;font-weight:700}
    .sala-reto .sala-reto-f{display:block;margin-top:4px;font-weight:800;opacity:.95}.sala-retos-v{margin:6px 0 0;font-size:.8rem;opacity:.85}
    .sala-retos-b{margin-top:10px;width:100%}
    .sala-card--reto{padding-top:26px}
    .sala-amigos{display:flex;flex-direction:column;gap:6px;max-height:190px;overflow-y:auto}
    .sala-amigo{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.05)}
    .sala-amigo img{width:34px;height:34px;border-radius:50%;object-fit:cover}
    .sala-amigo b{flex:1;min-width:0;font-size:.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .sala-amigo b small{display:block;font-weight:600;color:#fda4af;font-size:.68rem}
    .sala-amigo button{border:0;border-radius:999px;padding:6px 14px;font:inherit;font-size:.74rem;font-weight:800;cursor:pointer;color:#fff;background:linear-gradient(135deg,#f43f5e,#be123c)}
    .sala-amigo button:disabled{opacity:.4;cursor:not-allowed;background:#64748b}
    .sala-foot{position:relative;display:flex;gap:10px;margin-top:18px}
    .sala-btn{flex:1;border:0;border-radius:14px;padding:13px 16px;font:inherit;font-size:.88rem;font-weight:800;cursor:pointer;color:#fff;transition:transform .15s,box-shadow .2s}
    .sala-btn:hover{transform:translateY(-2px)}
    .sala-btn.sec{flex:0 0 auto;background:rgba(255,255,255,.1);color:#ffe4e6}
    .sala-btn.go{position:relative;overflow:hidden;background:linear-gradient(135deg,#fb7185,#e11d48 55%,#9f1239);box-shadow:0 12px 30px -8px rgba(244,63,94,.85);animation:salaGo 2.2s ease-in-out infinite}
    @keyframes salaGo{0%,100%{box-shadow:0 12px 30px -8px rgba(244,63,94,.85)}50%{box-shadow:0 12px 40px -2px rgba(244,63,94,1)}}
    .sala-btn.go::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.4),transparent);animation:salaBrillo 3s ease-in-out infinite}
    @keyframes salaBrillo{0%,60%{left:-60%}100%{left:130%}}
    .sala-btn:disabled{opacity:.6;cursor:wait;animation:none}
    .sala-espera{position:relative;flex:1;text-align:center;padding:13px;border-radius:14px;background:rgba(255,255,255,.07);font-size:.85rem;font-weight:700;color:#fecdd3}
    .sala-espera b{display:inline-block;animation:salaLate 1.8s ease-in-out infinite}
    .sala-cuenta{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(32,4,12,.9);border-radius:26px}
    .sala-cuenta strong{font-size:6rem;line-height:1;font-weight:800;animation:salaNum 1s ease-in-out both}
    @keyframes salaNum{0%{transform:scale(2.2);opacity:0}30%{transform:scale(1);opacity:1}100%{transform:scale(.8);opacity:.2}}
    .sala-cuenta span{margin-top:8px;font-weight:800;color:#fda4af}
    .sala-boom{position:fixed;inset:0;z-index:3950;pointer-events:none;overflow:hidden}
    .sala-boom i{position:absolute;bottom:30%;font-style:normal;font-size:2rem;animation:salaBoom 1.4s ease-out forwards}
    @keyframes salaBoom{to{transform:translate(var(--dx),-70vh) rotate(var(--r));opacity:0}}
    #sala-overlay.sala-quieta,#sala-overlay.sala-quieta .sala-card,#sala-overlay.sala-quieta .sala-seat.entro .sala-av,#sala-overlay.sala-quieta .sala-picker{animation:none}
    .sala-av,.sala-card{will-change:transform}
    .sala-kick{border:0;background:none;color:#fda4af;font-size:.62rem;cursor:pointer;text-decoration:underline;padding:0}
    .sala-kick:hover{color:#fff}
    .sala-kick.re{color:#86efac}
    @media(max-width:520px){.sala-seats{grid-template-columns:repeat(5,1fr);gap:4px}.sala-av{width:48px;height:48px;font-size:1.2rem}.sala-card{padding:22px 14px 16px}.sala-foot{flex-wrap:wrap}.sala-btn.sec{flex:1}}
    @media(prefers-reduced-motion:reduce){.sala-card *,.sala-card{animation:none!important}}
    `;
    document.head.appendChild(st);
  }

  async function cargarUnidades() {
    if (unidades) return unidades;
    unidades = {};
    for (const k of Object.keys(DATA_FILES)) {
      try { const r = await fetch(DATA_FILES[k]); if (r.ok) unidades[k] = (await r.json()).units || []; } catch (_) {}
    }
    return unidades;
  }
  async function cargarAmigos() {
    try { amigos = await window.NikaFriends.listFriends(); } catch (_) { amigos = []; }
  }

  function estadoRoom() {
    const st = E().getState(), sh = st.shared;
    return { st, sh, host: !!(sh && sh.role === 'host'), invitado: !!(sh && sh.role === 'guest') };
  }

  // ----- apertura / cierre -----
  // Reto de estudio vigente (si hay): se muestra dentro de la sala con su progreso compartido
  async function cargarRetos() {
    try {
      const c = window.NikaSupabase && window.NikaSupabase.client; if (!c) return;
      const q = await c.from('retos').select('id,titulo,tipo,meta,hasta').gt('hasta', new Date().toISOString()).order('creado_en', { ascending: false }).limit(1);
      if (q.error || !q.data || !q.data.length) { retosAct = []; return render(true); }
      const r = q.data[0], p = await c.rpc('reto_progreso', { p_reto: r.id });
      const total = (p.data || []).filter((x) => x.estado === 'aceptado').reduce((a, x) => a + (Number(x.valor) || 0), 0);
      const U = { minutos: 'min', sesiones: 'sesiones', simulacros: 'simulacros', dias: 'días' };
      const txt = r.tipo === 'minutos' ? (Math.round(total / 6) / 10) + ' de ' + (r.meta / 60) + ' h' : total + ' de ' + r.meta + ' ' + U[r.tipo];
      const hm = (m) => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
      const resto = Math.max(0, r.meta - total);
      const falta = !resto ? '🏆 ¡Reto cumplido!' : r.tipo === 'minutos' ? '⏳ Faltan ' + hm(resto) + ' de estudio' : '⏳ Faltan ' + Math.ceil(resto) + ' ' + U[r.tipo];
      retosAct = [{ titulo: r.titulo, pct: Math.min(100, Math.round(total / r.meta * 100)), txt, falta, hasta: r.hasta }];
      render(true);
    } catch (_) { retosAct = []; }
  }

  // cuánto queda de plazo del reto
  function plazoReto(hasta) {
    const m = Math.floor((new Date(hasta) - Date.now()) / 60000);
    if (m <= 0) return 'El plazo terminó';
    const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
    return 'Quedan ' + (d ? d + (d === 1 ? ' día ' : ' días ') + h + ' h' : h ? h + ' h ' + mi + ' min' : mi + ' min') + ' de plazo';
  }

  async function abrir() {
    if (!E() || !window.PomodoroSyncManager) { toast('El Pomodoro compartido no está disponible todavía.'); return; }
    const { st, sh } = estadoRoom();
    if (!sh) {
      if (st.status !== 'idle') { toast('Tu reloj ya está en marcha. Detenelo y armá una sala para que arranquen todos juntos.'); return; }
      const r = E().openRoom();
      if (!r.ok) { toast(r.reason === 'guest' ? 'Estás como invitado en otra sala: salí primero.' : 'No se pudo abrir la sala.'); return; }
    }
    // Con el reloj corriendo el Host igual puede gestionar la sala (invitar / reingresar / expulsar), sin botón de inicio.
    enCurso = !!(sh && sh.role === 'host' && st.status !== 'idle');
    css();
    await Promise.all([cargarAmigos(), cargarUnidades()]);
    if (!overlay) {
      overlay = document.createElement('div'); overlay.id = 'sala-overlay';
      overlay.addEventListener('click', onClick);
      overlay.addEventListener('change', onChange);
      document.body.appendChild(overlay);
    }
    abierta = true; contando = false; pickerAbierto = false; retoAbierto = false; ultimoHtml = '';
    render();
    cargarRetos();
    desuscribir.forEach((f) => f()); desuscribir = [];
    desuscribir.push(E().on('change', alCambiar), E().on('shared', alCambiar));
    clearInterval(timer); timer = setInterval(() => { if (abierta && !contando) render(true); }, 2500);
  }

  function cerrar() {
    abierta = false; contando = false; clearInterval(timer);
    desuscribir.forEach((f) => f()); desuscribir = [];
    if (overlay) { overlay.remove(); overlay = null; }
  }

  function alCambiar() {
    if (!abierta) return;
    const { st, sh } = estadoRoom();
    if (!sh) { cerrar(); return; }                                       // me fui / el Host cerró la sala
    if (st.status === 'running' && !contando && !enCurso) { explotar(); cerrar(); return; }   // el Host inició: ¡a estudiar!
    if (enCurso && st.status === 'idle') enCurso = false;                // el Host frenó el reloj: vuelve a ser sala de espera
    if (!contando) render(true);
  }

  // ----- render -----
  function bgTomates() {
    let h = '';
    for (let i = 0; i < 9; i++) h += `<span style="left:${5 + i * 11}%;animation-duration:${9 + (i % 4) * 3}s;animation-delay:${-i * 1.7}s;font-size:${1.2 + (i % 3) * .5}rem">${i % 3 === 0 ? '🌿' : '🍅'}</span>`;
    return `<div class="sala-bg">${h}</div>`;
  }

  function asiento(tipo, u, extra) {
    const p = u ? perfil(u) : null;
    const nombre = p ? (p.fullname || '').split(' ')[0] : (u || '');
    const img = p && p.avatar ? esc(p.avatar) : AVATAR;
    if (tipo === 'libre') return `<div class="sala-seat libre ${extra || ''}" data-libre="1"><div class="sala-av" title="Invitar">＋</div><div class="sala-nom">Libre</div></div>`;
    const marca = tipo === 'host' ? '<span class="sala-tag crown">👑</span>' : (tipo === 'espera' ? '' : `<span class="sala-tag ${extra === 'off' ? 'off' : ''}">✓</span>`);
    const sub = tipo === 'host' ? '<small>Host</small>' : (tipo === 'espera' ? '<small>invitado…</small>' : '');
    const esHost = estadoRoom().host;
    let cancelar = tipo === 'espera' && esHost ? `<button class="sala-cancel" data-cancelar="${esc(u)}">cancelar</button>` : '';
    if (tipo === 'entro' && esHost) {
      cancelar = (extra === 'off' ? `<button class="sala-kick re" data-reinvitar="${esc(u)}">reinvitar</button> ` : '') + `<button class="sala-kick" data-expulsar="${esc(u)}">expulsar</button>`;
    }
    return `<div class="sala-seat ${tipo === 'host' ? 'host' : tipo === 'espera' ? 'espera' : 'entro'}"><div class="sala-av"><img src="${img}" alt="" onerror="this.style.display='none'">${marca}</div><div class="sala-nom">${esc(nombre || u)}${sub}</div>${cancelar}</div>`;
  }

  // Cada unidad y, debajo, sus secciones (ej. UP3 de Ginecología). El up_id de una sección es «up3__sec2», igual que en la Sala de Estudio.
  function gruposUnidades(actual) {
    let h = '';
    Object.keys(unidades || {}).forEach((m) => {
      h += `<optgroup label="${esc(NOMBRES_MODULO[m] || m)}">` + unidades[m].map((u) => {
        const op = (id, texto) => `<option value="${esc(m + '|' + id)}" ${m + '|' + id === actual ? 'selected' : ''}>${texto}</option>`;
        return op(u.id, `UP${esc(u.number)} · ${esc(String(u.title || '').trim())}`)
          + (u.secciones || []).map((s, i) => op(`${u.id}__sec${i + 1}`, `\u00a0\u00a0\u00a0↳ UP${esc(u.number)} · ${esc(String(s.title || '').trim())}`)).join('');
      }).join('') + '</optgroup>';
    });
    return h;
  }

  function etiquetaUnidad(moduleId, upId) {
    const lista = (unidades && unidades[moduleId]) || [];
    const u = lista.find((x) => x.id === upId);
    if (u) return String(u.title || '').trim();
    const m = String(upId || '').match(/^(.+)__sec(\d+)$/);
    const padre = m && lista.find((x) => x.id === m[1]);
    const sec = padre && (padre.secciones || [])[+m[2] - 1];
    return sec ? `UP${padre.number} · ${String(sec.title || '').trim()}` : null;
  }

  function opcionesUnidades(st) {
    const actual = `${st.moduleId || 'biblioteca'}|${st.upId || 'General'}`;
    let h = `<option value="biblioteca|General" ${actual === 'biblioteca|General' ? 'selected' : ''}>Estudio libre</option>`;
    return h + gruposUnidades(actual);
  }

  // Invitado: elige su propia unidad (o sigue la del Host). Se avisa al Host para que le acredite el tiempo ahí.
  function opcionesUnidadesInvitado(mia, tema) {
    const actual = mia ? `${mia.moduleId}|${mia.upId}` : '';
    let h = `<option value="" ${actual ? '' : 'selected'}>Igual que el Host${tema ? ' · ' + esc(tema) : ''}</option>`;
    h += `<option value="biblioteca|General" ${actual === 'biblioteca|General' ? 'selected' : ''}>Estudio libre</option>`;
    return h + gruposUnidades(actual);
  }

  function render(suave) {
    if (!overlay) return;
    const { st, sh, host } = estadoRoom();
    if (!sh) return;
    const joined = host ? (sh.guests || []).filter((g) => g.joined).map((g) => g.username) : (sh.roster || []);
    const invitados = host ? (sh.guests || []).filter((g) => !g.joined && Date.now() - g.at < 90000).map((g) => g.username) : [];
    const online = host ? Object.fromEntries((sh.guests || []).map((g) => [g.username, g.online])) : {};
    const total = 1 + joined.length;
    const w = host ? E().getMinutes('work') : (sh.workMin || st.durationMin || 25);
    const b = host ? E().getMinutes('break') : (sh.breakMin || E().getMinutes('break'));
    const tema = E().formatTema ? E().formatTema(st) : '';

    // si el picker o un input están enfocados no se redibuja entero (se perdería lo que se está tocando)
    if (suave && overlay.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
    const curso = host && enCurso;

    let asientos = asiento('host', sh.hostUsername || (window.NikaSupabase && window.NikaSupabase.getNikaCurrentUsername && window.NikaSupabase.getNikaCurrentUsername()));
    joined.forEach((u) => { asientos += asiento('entro', u, online[u] === false ? 'off' : ''); });
    invitados.forEach((u) => { asientos += asiento('espera', u); });
    for (let i = 1 + joined.length + invitados.length; i < 1 + MAX; i++) asientos += asiento('libre', null, host ? 'host-ve' : '');

    const tomates = Array.from({ length: 1 + MAX }, (_, i) => `<i class="${i < total ? 'on' : ''}">🍅</i>`).join('');

    const config = (curso && st.mode !== 'break') ? `
      <div class="sala-chips"><span class="sala-chip">⏱️ ${w} min estudio</span><span class="sala-chip">☕ ${b} min descanso</span>${tema ? `<span class="sala-chip">📚 ${esc(tema)}</span>` : ''}</div>` : host ? `
      ${curso ? '<p class="sala-prox">☕ Estás en el descanso: elegí cómo será el <b>próximo Pomodoro</b>.</p>' : ''}
      <div class="sala-config">
        <label class="sala-cfg-item">Estudio (min)<input type="number" id="sala-w" min="1" max="120" value="${w}"></label>
        <label class="sala-cfg-item">Descanso (min)<input type="number" id="sala-b" min="1" max="60" value="${b}"></label>
        <label class="sala-cfg-item">Unidad<select id="sala-up">${opcionesUnidades(st)}</select></label>
      </div>` : `
      <div class="sala-chips"><span class="sala-chip">⏱️ ${w} min estudio</span><span class="sala-chip">☕ ${b} min descanso</span>${tema ? `<span class="sala-chip">📚 Host: ${esc(tema)}</span>` : ''}</div>
      <div class="sala-config"><label class="sala-cfg-item" style="flex:1 1 100%">Vos estudiás<select id="sala-mi-up">${opcionesUnidadesInvitado(E().getMyCtx && E().getMyCtx(), tema)}</select></label></div>
      <p class="sala-prox" style="margin-top:6px">Podés estudiar otra unidad o materia que el Host: el tiempo se te suma a la que elijas.</p>`;

    const picker = host && pickerAbierto ? `
      <div class="sala-picker"><h4>Invitar a un amigo <small style="font-weight:600;color:#fda4af">· ${Math.max(0, MAX - joined.length - invitados.length)} lugares libres</small></h4>
        <div class="sala-amigos">${amigosHtml(joined, invitados) || '<div style="font-size:.78rem;color:#fda4af">No tenés amigos para invitar todavía.</div>'}</div></div>` : '';

    const pie = curso ? `
      <div class="sala-foot">
        <button class="sala-btn sec" data-cerrar-sala="1">Cerrar sala</button>
        <button class="sala-btn go" data-min="1" style="animation:none">Volver al estudio</button>
      </div>` : host ? `
      <div class="sala-foot">
        <button class="sala-btn sec" data-cerrar-sala="1">Cerrar sala</button>
        <button class="sala-btn go" data-iniciar="1">🍅 Iniciar Pomodoro${joined.length ? ` con ${total} personas` : ' (solo)'}</button>
      </div>` : `
      <div class="sala-foot">
        <button class="sala-btn sec" data-salir="1">Salir de la sala</button>
        <div class="sala-espera"><b>🍅</b> Esperando que @${esc(sh.hostUsername || 'el Host')} inicie el Pomodoro…</div>
      </div>`;

    const r0 = retosAct && retosAct[0];
    const retosBlk = `<div class="sala-retos"><div class="sala-retos-h"><b>🎯 Reto de estudio</b><a href="retos.html" target="_blank" rel="noopener">Ver retos →</a></div>`
      + (r0 ? `<div class="sala-reto${r0.pct >= 100 ? ' sube' : ''}"><span class="n">🎯 ${esc(r0.titulo)}</span><div class="b"><i style="width:${r0.pct}%"></i></div><small>${r0.pct}% · ${esc(r0.txt)}</small><small class="sala-reto-f">${esc(r0.falta)}</small><small class="sala-reto-f">🗓️ ${esc(plazoReto(r0.hasta))}</small></div>`
        : `<p class="sala-retos-v">Pónganse una meta entre todos: tiempo, sesiones o simulacros. Suman juntos.</p>`)
      + `<button class="sala-btn sec sala-retos-b" data-reto-nuevo="${esc(joined.join(','))}">＋ Crear reto con la sala</button></div>`;

    if (retoAbierto && window.NikaRetoCrear) {
      const hr = `<div class="sala-card sala-card--reto" role="dialog" aria-label="Crear reto">${bgTomates()}<button class="sala-x" data-reto-cerrar="1" aria-label="Volver a la sala" title="Volver a la sala">←</button><div id="sala-reto-host"></div></div>`;
      if (hr === ultimoHtml && document.getElementById('sala-reto-host') && document.getElementById('sala-reto-host').children.length) return;
      ultimoHtml = hr; overlay.classList.add('sala-quieta'); overlay.innerHTML = hr;
      window.NikaRetoCrear.montar(document.getElementById('sala-reto-host'), {
        amigos, preInvitados: retoPre, tema: 'sala',
        onCancelar: () => { retoAbierto = false; ultimoHtml = ''; render(); },
        onCreado: () => { retoAbierto = false; ultimoHtml = ''; toast('🎯 ¡Reto creado! Les llegó la invitación a tus compañeros.'); cargarRetos(); render(); }
      });
      return;
    }

    const chatN = (window.NikaChatSala && window.NikaChatSala.estado().noLeidos) || 0;
    const chatBlk = window.NikaChatSala ? `<div class="sala-chat"><button type="button" class="sala-chat-t" data-chat-toggle="1" aria-expanded="${salaChatAbierto}">💬 Chat de la sala${chatN && !salaChatAbierto ? ` <b class="sala-chat-n">${chatN}</b>` : ''}<span>${salaChatAbierto ? '▴' : '▾'}</span></button>${salaChatAbierto ? '<div id="sala-chat-host"></div>' : ''}</div>` : '';
    const html = `
      <div class="sala-card" role="dialog" aria-label="Sala de estudio">
        ${bgTomates()}
        <div class="sala-head">
          <button class="sala-x" data-min="1" aria-label="Minimizar" title="Minimizar (la sala sigue abierta)">—</button>
          <div class="sala-tomate">🍅</div>
          <h2>Sala de estudio</h2>
          <p>${curso ? 'El reloj sigue corriendo: podés invitar, reingresar o expulsar gente sin frenarlo.' : host ? 'Invitá a tus compañeros. El reloj arranca cuando vos lo decidas: todos empiezan juntos.' : `Sala de @${esc(sh.hostUsername || '')} · ya estás adentro`}</p>
        </div>
        ${config}
        <div class="sala-meter">${tomates}<span>${total} / ${1 + MAX} en la sala</span></div>
        <div class="sala-seats">${asientos}</div>
        ${retosBlk}
        ${picker}
        ${chatBlk}
        ${window._nikaSalaConn === false ? '<div role="status" style="margin:6px 0;padding:8px 10px;border-radius:10px;background:#fef3c7;color:#92400e;font-size:.8rem;font-weight:700">⚠ Se cortó la conexión con la sala. Reconectando solo… tu tiempo no se pierde.</div>' : ''}
        ${pie}
      </div>`;
    if (html === ultimoHtml) return;          // nada cambió: no se toca el DOM (evita el parpadeo)
    ultimoHtml = html;
    overlay.classList.toggle('sala-quieta', !!suave);   // al redibujar no se repiten las animaciones de entrada
    overlay.innerHTML = html;
    const ch = document.getElementById('sala-chat-host');
    if (ch && window.NikaChatSala) window.NikaChatSala.montar(ch, { compacto: true, tema: 'sala', visible: () => !!overlay && salaChatAbierto });
  }

  function amigosHtml(joined, invitados) {
    const ya = new Set([...joined, ...invitados]);
    const on = window.PomodoroSyncManager.estadoDeAmigos(amigos.map((a) => a.username));
    const enLinea = new Set(on.map((o) => o.username));
    const lugares = MAX - joined.length - invitados.length;
    return amigos.filter((a) => a.username && !ya.has(a.username))
      .sort((x, y) => (enLinea.has(y.username) ? 1 : 0) - (enLinea.has(x.username) ? 1 : 0))
      .map((a) => `<div class="sala-amigo"><img src="${esc(a.avatar || AVATAR)}" alt="" onerror="this.src='${AVATAR}'"><b>${esc(a.fullname)}<small>@${esc(a.username)} · ${enLinea.has(a.username) ? '🟢 en línea' : 'sin conexión'}</small></b>
        <button data-invitar="${esc(a.username)}" ${lugares <= 0 || !enLinea.has(a.username) ? 'disabled' : ''}>Invitar</button></div>`).join('');
  }

  // ----- acciones -----
  async function invitar(u) {
    const r = E().becomeHost(u);
    if (!r.ok) { toast(r.reason === 'full' ? `Tu sala ya tiene ${MAX} invitados (el máximo).` : 'No se pudo invitar.'); return; }
    try {
      await window.PomodoroSyncManager.invitarASincronizar(u, { sessionId: r.sessionId, tema: r.tema });
      toast(`🧉 Invitación enviada a @${u}.`);
    } catch (e) {
      if (e && e.message === 'no_amigo') { try { E().releaseInvite(u); } catch (_) {} }
      else toast('No se pudo enviar la invitación. Probá de nuevo.');
    }
    render();
  }

  async function iniciar() {
    if (contando) return;
    contando = true;
    const card = overlay.querySelector('.sala-card');
    const capa = document.createElement('div'); capa.className = 'sala-cuenta';
    card.appendChild(capa);
    for (const n of [3, 2, 1]) {
      capa.innerHTML = `<strong>${n}</strong><span>¡Preparados!</span>`;
      await new Promise((r) => setTimeout(r, 1000));
      if (!overlay) return;
    }
    E().start();          // acá arranca el reloj, para todos a la vez (contando sigue en true: el 'change' no cierra dos veces)
    explotar(); cerrar();
  }

  function explotar() {
    const c = document.createElement('div'); c.className = 'sala-boom';
    c.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="left:${10 + Math.random() * 80}%;--dx:${(Math.random() - .5) * 240}px;--r:${(Math.random() - .5) * 720}deg;animation-delay:${Math.random() * .25}s">${i % 4 === 0 ? '🌿' : '🍅'}</i>`).join('');
    document.body.appendChild(c); setTimeout(() => c.remove(), 1800);
    toast('🍅 ¡A estudiar! El reloj ya está en marcha.', 'success');
  }

  function onClick(e) {
    const t = e.target;
    const q = (sel) => t.closest(sel);
    let el;
    if ((el = q('[data-reto-nuevo]'))) { retoPre = (el.dataset.retoNuevo || '').split(',').filter(Boolean); retoAbierto = true; ultimoHtml = ''; return render(); }
    if (q('[data-chat-toggle]')) { salaChatAbierto = !salaChatAbierto; ultimoHtml = ''; return render(); }
    if (q('[data-reto-cerrar]')) { retoAbierto = false; ultimoHtml = ''; return render(); }
    if ((el = q('[data-invitar]'))) return invitar(el.dataset.invitar);
    if ((el = q('[data-expulsar]'))) { if (E().kickGuest(el.dataset.expulsar)) toast(`@${el.dataset.expulsar} salió de la sala.`); return render(); }
    if ((el = q('[data-reinvitar]'))) return invitar(el.dataset.reinvitar);
    if ((el = q('[data-cancelar]'))) { E().releaseInvite(el.dataset.cancelar); return render(); }
    if (q('[data-libre]') && estadoRoom().host) { pickerAbierto = !pickerAbierto; return render(); }
    if (q('[data-iniciar]')) return iniciar();
    if (q('[data-min]')) return cerrar();
    if (q('[data-cerrar-sala]')) {
      const sh0 = estadoRoom().sh, n = sh0 && sh0.role === 'host' ? (sh0.guests || []).filter((g) => g.joined).length : 0;
      if (n && !confirm('Vas a cerrar la sala y ' + n + (n === 1 ? ' persona sale' : ' personas salen') + ' con vos. El tiempo ya estudiado queda guardado. ¿Cerrar la sala?')) return;
      E().leaveShared({ notify: true }); return cerrar();
    }
    if (q('[data-salir]')) { E().leaveShared({ notify: true }); return cerrar(); }
    if (t === overlay) return cerrar();
  }

  function onChange(e) {
    const miUp = document.getElementById('sala-mi-up');
    if (miUp && e && e.target === miUp) {
      const [moduleId, upId] = String(miUp.value).split('|');
      let ctx = null;
      if (moduleId && upId) {
        ctx = { moduleId, upId, upLabel: etiquetaUnidad(moduleId, upId) || 'Estudio libre' };
      }
      const r = E().setMyContext(ctx);
      if (!r.ok && r.reason === 'studying') toast('Podés cambiar tu unidad en el descanso o entre bloques.');
      ultimoHtml = ''; render();
      return;
    }
    const { st: est } = estadoRoom();
    if (!estadoRoom().host || (enCurso && est.mode !== 'break')) return;
    const w = document.getElementById('sala-w'), b = document.getElementById('sala-b'), up = document.getElementById('sala-up');
    if (!w || !b || !up) return;
    const [moduleId, upId] = String(up.value).split('|');
    const upLabel = etiquetaUnidad(moduleId, upId) || 'Estudio libre';
    if (enCurso) E().setNextConfig({ workMin: w.value, breakMin: b.value, moduleId, upId, upLabel });
    else E().setRoomConfig({ workMin: w.value, breakMin: b.value, moduleId, upId, upLabel });
  }

  // El invitado entra a una sala: se le abre sola la sala de espera
  // Resumen al salir de la sala: cuánto estudiaron, con quién y qué unidades
  function mostrarResumen(R, rol) {
    const hm = (m) => { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '') : m + ' min'; };
    const ups = Object.keys(R.ups || {}).map((k) => { const [m, u] = k.split('|'); return `${esc(NOMBRES_MODULO[m] || m)}${u && u !== 'general' ? ' · ' + esc(String(u).toUpperCase()) : ''} <b>${hm(R.ups[k])}</b>`; });
    const con = Object.keys(R.con || {}).map((n) => esc(n));
    const d = document.createElement('div'); d.className = 'sala-resumen';
    d.setAttribute('style', 'position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);padding:16px');
    d.innerHTML = `<div role="dialog" aria-label="Resumen de la sala" style="max-width:380px;width:100%;background:#fff;color:#0f172a;border-radius:18px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:inherit">
      <div style="font-size:1.6rem">🍅</div><h3 style="margin:4px 0 8px;font-size:1.1rem">Resumen de tu sala</h3>
      <p style="margin:0 0 6px"><b>${hm(R.min)}</b> de estudio en ${R.bloques} ${R.bloques === 1 ? 'bloque' : 'bloques'}${con.length ? ' con ' + con.join(', ') : ' (solo)'}.</p>
      ${ups.length ? '<p style="margin:0 0 6px;font-size:.88rem">' + ups.join('<br>') + '</p>' : ''}
      <p style="margin:8px 0 12px;font-size:.78rem;color:#64748b">Ese tiempo ya está en tu Rendimiento y, si tenés «Contar mi Pomodoro» activado, en tu plan de estudio (podés verlo o moverlo desde el detalle de horas del plan).</p>
      <button type="button" style="width:100%;border:0;border-radius:10px;padding:10px;font-weight:800;background:#7c3aed;color:#fff;cursor:pointer">Listo</button></div>`;
    d.addEventListener('click', (ev) => { if (ev.target === d || ev.target.tagName === 'BUTTON') d.remove(); });
    document.body.appendChild(d);
  }

  function enganchar() {
    if (!E() || window._nikaSalaHook) { if (!E()) setTimeout(enganchar, 400); return; }
    window._nikaSalaHook = true;
    E().on('shared', (e) => {
      if (e && e.tipo === 'left' && e.resumen && e.resumen.min > 0) mostrarResumen(e.resumen, e.role);
      if (e && e.tipo === 'conn' && overlay) { try { render(); } catch (_) {} }
      if (e && e.tipo === 'joined' && !abierta && E().getState().status === 'idle') setTimeout(abrir, 400);
    });
    // si recargó la página estando en una sala de espera, vuelve a mostrarse
    const { st, sh } = estadoRoom();
    if (sh && st.status === 'idle' && sh.role === 'guest' && !abierta) setTimeout(abrir, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enganchar); else enganchar();

  window.NikaSala = { abrir, cerrar, get abierta() { return abierta; } };
  window.abrirSalaEstudio = abrir;
})();
