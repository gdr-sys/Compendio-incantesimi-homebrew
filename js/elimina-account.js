/* Famiglia Pocket — © 2026 Noemi Marcolini. Tutti i diritti riservati. */
/* ELIMINA-ACCOUNT.JS — Finestra «Elimina account», stesso file in tutte le app Pocket: cambiarlo ovunque.
   Prima si riconferma chi si è (Google o password), poi si cancellano i dati, per ultimo l'account:
   se la conferma non riesce non è stato toccato niente. */
const EliminaAccount = (() => {
  const nodo = (tag, classe, testo) => { const e = document.createElement(tag); if (classe) e.className = classe; if (testo) e.textContent = testo; return e; };

  // o: { cancella: [..], resta: [..], password: bool, esegui: async (password) => {}, messaggio: (errore) => testo, fatto: () => {} }
  const chiedi = (o) => {
    const d = nodo('dialog', 'fam-elimina');
    d.setAttribute('aria-labelledby', 'fam-elimina-titolo');
    const f = nodo('form'); f.noValidate = true;
    const t = nodo('h2', '', 'Eliminare l’account?'); t.id = 'fam-elimina-titolo'; f.appendChild(t);
    const elenco = (titolo, voci) => {
      if (!voci || !voci.length) return;
      f.appendChild(nodo('h3', '', titolo));
      const ul = nodo('ul'); voci.forEach(v => ul.appendChild(nodo('li', '', v))); f.appendChild(ul);
    };
    elenco('Si cancella subito, senza ritorno', o.cancella);
    elenco('Resta', o.resta);
    let pw = null;
    if (o.password) {
      const l = nodo('label', '', 'Per conferma, scrivi la password');
      pw = nodo('input'); pw.type = 'password'; pw.autocomplete = 'current-password';
      l.appendChild(pw); f.appendChild(l);
    }
    const esito = nodo('p', 'fam-elimina-esito'); esito.setAttribute('role', 'alert'); esito.hidden = true; f.appendChild(esito);
    const riga = nodo('div', 'fam-elimina-tasti');
    const no = nodo('button', '', 'Annulla'); no.type = 'button';
    const si = nodo('button', 'fam-elimina-si', 'Elimina'); si.type = 'submit';
    riga.append(no, si); f.appendChild(riga); d.appendChild(f); document.body.appendChild(d);
    let lavora = false;
    const dici = (testo) => { esito.textContent = testo; esito.hidden = !testo; };
    no.onclick = () => d.close();
    d.addEventListener('cancel', (e) => { if (lavora) e.preventDefault(); });
    d.addEventListener('close', () => d.remove());
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (lavora) return;
      if (pw && !pw.value) { dici('Scrivi la password.'); pw.focus(); return; }
      lavora = true; si.disabled = no.disabled = true; si.textContent = 'Elimino…'; dici('');
      try { await o.esegui(pw ? pw.value : ''); lavora = false; d.close(); if (o.fatto) o.fatto(); }
      catch (err) {
        lavora = false; si.disabled = no.disabled = false; si.textContent = 'Riprova';
        dici((o.messaggio && o.messaggio(err)) || 'Non è riuscito: controlla la connessione e riprova.');
      }
    });
    d.showModal(); no.focus();
  };

  // ── Firebase (versione compat) ──
  const conPassword = (utente) => { const p = (utente.providerData || []).map(x => x.providerId); return p.includes('password') && !p.includes('google.com'); };
  const riconferma = async (utente, password) => {
    if (utente.isAnonymous) return;
    if (conPassword(utente)) await utente.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(utente.email, password));
    else await utente.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
  };

  // Pocket Bestiary, Inventory e Grimoire hanno lo stesso account: chi lo elimina toglie i dati di tutte e tre
  const datiCataloghi = async (db, uid) => {
    const base = db.collection('utenti').doc(uid);
    const [i, b, v, c] = await Promise.all([
      base.collection('incantesimi').get(), base.collection('bestiario').get(), base.collection('inventario').get(),
      db.collection('condivisi').where('autore', '==', uid).get(),
    ]);
    const refs = [base.collection('dati').doc('impostazioni'), base.collection('bestiario_dati').doc('stato'), base.collection('inventario_dati').doc('stato')];
    [i, b, v, c].forEach(s => s.forEach(d => refs.push(d.ref)));
    for (let k = 0; k < refs.length; k += 400) { const w = db.batch(); refs.slice(k, k + 400).forEach(r => w.delete(r)); await w.commit(); }
  };

  return { chiedi, conPassword, riconferma, datiCataloghi };
})();
