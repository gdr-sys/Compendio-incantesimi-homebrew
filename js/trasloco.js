/* Pocket Grimoire (già Compendio Arcano) — © 2026 Noemi Marcolini. */
/* ============================================================
   TRASLOCO.JS — Passaggio dal vecchio indirizzo
   (gdr-sys.github.io/Compendio-incantesimi-homebrew) al nuovo
   (pocket-grimoire.pages.dev), come in Pocket GM Screen.

   Ogni indirizzo ha la sua memoria del browser: al nuovo indirizzo
   l'app partirebbe vuota. Sul vecchio indirizzo una barra invita a
   spostarsi; «Porta il grimorio» apre il nuovo indirizzo e gli
   consegna con postMessage tutto ciò che è salvato nel browser
   (incantesimi, mazzi, classi, formati, impostazioni). Sul nuovo
   indirizzo, aperto con ?trasloco=1, i dati si accettano solo dalla
   finestra del vecchio indirizzo, si uniscono a quelli già presenti
   (incantesimi per id: nessuno si perde) e la pagina si ricarica.
   Chi usa l'accesso ritrova comunque tutto, perché il grimorio
   online segue l'account.
   ============================================================ */

(function () {
    'use strict';
    // Per provarlo in locale: localStorage grim_trasloco_prova = '1' su entrambi gli indirizzi locali
    var prova = /^(localhost|127.0.0.1)$/.test(location.hostname) && (function () { try { return localStorage.getItem('grim_trasloco_prova') === '1' || /trasloco=1/.test(location.search); } catch (e) { return false; } })();
    var VECCHIO = prova ? 'http://localhost:' + location.port : 'https://gdr-sys.github.io';
    var NUOVO = prova ? 'http://127.0.0.1:' + location.port : 'https://pocket-grimoire.pages.dev';
    var CHIAVI = /^grim_/;
    var ESCLUSE = /^grim_(test__|sync_base|trasloco_)/;
    var FATTO = 'grim_trasloco_fatto';

    var sulVecchio = location.origin === VECCHIO;
    var sulNuovo = location.origin === NUOVO;

    function leggi(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function scrivi(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
    function json(s, d) { try { var v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } }

    function dati() {
        var o = {};
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (CHIAVI.test(k) && !ESCLUSE.test(k)) o[k] = localStorage.getItem(k);
            }
        } catch (e) {}
        return o;
    }
    function quantiIncantesimi() { return (json(leggi('grim_master_v1'), []) || []).length; }

    // ── Nuovo indirizzo: riceve e unisce ──
    function unisciLista(chiave, arrivato) {
        var qui = json(leggi(chiave), null);
        var la = json(arrivato, null);
        if (!Array.isArray(la)) return;
        if (!Array.isArray(qui) || !qui.length) { scrivi(chiave, arrivato); return; }
        var ids = {};
        qui.forEach(function (x) { if (x && x.id != null) ids[String(x.id)] = true; });
        la.forEach(function (x) { if (x && x.id != null && !ids[String(x.id)]) qui.push(x); });
        scrivi(chiave, JSON.stringify(qui));
    }
    function unisci(d) {
        var n = (json(d.grim_master_v1, []) || []).length;
        Object.keys(d).forEach(function (k) {
            if (k === 'grim_master_v1' || k === 'grim_decks' || k === 'grim_custom_classes') unisciLista(k, d[k]);
            else if (leggi(k) === null) scrivi(k, d[k]);   // le impostazioni già scelte qui restano
        });
        return n;
    }
    function ricevi() {
        if (!window.opener) return;
        function onMsg(e) {
            if (e.origin !== VECCHIO || !e.data || e.data.tipo !== 'grim-trasloco-dati') return;
            window.removeEventListener('message', onMsg);
            var n = unisci(e.data.dati || {});
            try { window.opener.postMessage({ tipo: 'grim-trasloco-fatto', incantesimi: n }, VECCHIO); } catch (err) {}
            scrivi('grim_trasloco_arrivato', String(n));
            setTimeout(function () { location.replace(location.pathname); }, 500);
        }
        window.addEventListener('message', onMsg);
        try { window.opener.postMessage({ tipo: 'grim-trasloco-pronto' }, VECCHIO); } catch (e) {}
    }
    function benvenuto() {
        var n = leggi('grim_trasloco_arrivato');
        if (n === null) return;
        try { localStorage.removeItem('grim_trasloco_arrivato'); } catch (e) {}
        setTimeout(function () {
            try { toast(Number(n) ? 'Il tuo grimorio è arrivato: ' + n + (Number(n) === 1 ? ' incantesimo.' : ' incantesimi.') + ' Se usavi l’accesso, rientra da qui.' : 'Impostazioni arrivate al nuovo indirizzo.', '✓', 7000); } catch (e) {}
        }, 1200);
    }

    // ── Vecchio indirizzo: consegna ──
    function porta() {
        var w = window.open(NUOVO + '/?trasloco=1', '_blank');
        if (!w) { location.href = NUOVO + '/'; return; }
        function onMsg(e) {
            if (e.origin !== NUOVO || e.source !== w || !e.data) return;
            if (e.data.tipo === 'grim-trasloco-pronto') w.postMessage({ tipo: 'grim-trasloco-dati', dati: dati() }, NUOVO);
            if (e.data.tipo === 'grim-trasloco-fatto') { window.removeEventListener('message', onMsg); scrivi(FATTO, '1'); barra(); }
        }
        window.addEventListener('message', onMsg);
    }
    function barra() {
        var b = document.getElementById('grim-trasloco');
        if (!b) {
            b = document.createElement('div');
            b.id = 'grim-trasloco';
            b.setAttribute('role', 'region');
            b.setAttribute('aria-label', 'Nuovo indirizzo');
            b.style.cssText = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:10001;width:min(640px,calc(100vw - 24px));background:var(--surface-2,#2a2236);color:var(--ink,#f1e9e3);border-radius:18px;padding:14px 16px;box-shadow:0 12px 36px rgba(0,0,0,.35);display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;font:500 .9rem/1.45 var(--font-ui,system-ui)';
            document.body.appendChild(b);
        }
        var fatto = leggi(FATTO) === '1';
        var n = quantiIncantesimi();
        var testo = fatto
            ? 'Fatto: il tuo grimorio è al nuovo indirizzo. Da ora apri Pocket Grimoire da lì.'
            : n ? 'Pocket Grimoire ha un nuovo indirizzo. Porta lì il tuo grimorio con un clic: qui ne resta comunque una copia.'
                : 'Pocket Grimoire ha un nuovo indirizzo: da ora lo trovi lì.';
        var stileBtn = 'min-height:40px;padding:8px 16px;border-radius:999px;border:0;font:600 .88rem var(--font-ui,system-ui);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;';
        b.innerHTML = '<span style="flex:1 1 260px;min-width:0;">' + testo + ' <b style="white-space:nowrap;">pocket-grimoire.pages.dev</b></span><span style="display:flex;gap:8px;flex-wrap:wrap;">' +
            (n && !fatto ? '<button type="button" id="grim-porta" style="' + stileBtn + 'background:var(--ac,#6a4c9c);color:var(--ac-t,#fff);">Porta il grimorio</button>'
                : '<a href="' + NUOVO + '/" style="' + stileBtn + 'background:var(--ac,#6a4c9c);color:var(--ac-t,#fff);">Apri il nuovo indirizzo</a>') +
            '<button type="button" id="grim-dopo" style="' + stileBtn + 'background:transparent;color:inherit;">Più tardi</button></span>';
        var p = document.getElementById('grim-porta'); if (p) p.onclick = porta;
        document.getElementById('grim-dopo').onclick = function () { b.remove(); };
    }

    function init() {
        if (sulNuovo) { if (new URLSearchParams(location.search).has('trasloco')) ricevi(); else benvenuto(); }
        else if (sulVecchio) setTimeout(barra, 2000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
