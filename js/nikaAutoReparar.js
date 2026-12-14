// js/nikaAutoReparar.js
// Red de seguridad: si el campus se abre y "muere" dos veces seguidas (se cierra, se cuelga o
// rebota al login apenas entra), al tercer intento borra el service worker y la caché de la app
// y recarga limpio. No toca la sesión, las notas ni las descargas del Modo Sin conexión.
// Va en el <head> de campus.html, antes que cualquier otro script.
(function () {
    var CLAVE = 'nika_arranques';
    var VENTANA_MS = 10 * 60 * 1000;   // arranques fallidos que cuentan como "seguidos"
    var VIVO_MS = 6000;                // si la página dura esto, se considera sana

    function leer() {
        try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (_) { return {}; }
    }
    function guardar(v) {
        try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (_) {}
    }

    var ahora = Date.now();
    var previo = leer();
    var seguidos = previo.t && ahora - previo.t < VENTANA_MS ? previo.n || 0 : 0;

    // Sin conexión nunca se borra nada: la copia guardada es lo único que hay.
    if (seguidos >= 2 && navigator.onLine && ahora - (previo.reparado || 0) > VENTANA_MS) {
        guardar({ n: 0, t: ahora, reparado: ahora });
        window.stop();
        var sinSW = ('serviceWorker' in navigator)
            ? navigator.serviceWorker.getRegistrations().then(function (rs) {
                return Promise.all(rs.map(function (r) { return r.unregister(); }));
            })
            : Promise.resolve();
        sinSW.then(function () {
            if (!window.caches) return;
            return caches.keys().then(function (ks) {
                return Promise.all(ks.filter(function (k) { return k !== 'nika-guardia'; })
                    .map(function (k) { return caches.delete(k); }));
            });
        }).catch(function () {}).then(function () { location.reload(); });
        return;
    }

    guardar({ n: seguidos + 1, t: ahora, reparado: previo.reparado });

    function sana() {
        guardar({ n: 0, t: Date.now(), reparado: previo.reparado });
    }
    window.addEventListener('load', function () { setTimeout(sana, VIVO_MS); });
    // Si el usuario llegó a tocar algo, la página andaba aunque navegue enseguida.
    window.addEventListener('pointerdown', sana, { once: true });
    window.addEventListener('keydown', sana, { once: true });
})();
