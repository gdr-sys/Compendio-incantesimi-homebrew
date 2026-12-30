// L'elenco degli incantesimi dentro index.html.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function elenco() {
  const inizio = html.indexOf('[', html.search(/SRD_SPELLS\s*=/));
  for (let fine = html.indexOf(']', inizio); fine > 0; fine = html.indexOf(']', fine + 1)) {
    if (!/^\s*;/.test(html.slice(fine + 1, fine + 20))) continue;
    try { return JSON.parse(JSON.stringify(vm.runInNewContext(html.slice(inizio, fine + 1)))); } catch { /* continua */ }
  }
  throw new Error('SRD_SPELLS non trovato');
}
const incantesimi = elenco();

test('ci sono gli incantesimi delle due edizioni, ognuno con un id tutto suo', () => {
  for (const ed of ['2014', '2024']) assert.ok(incantesimi.filter((x) => x.edizione === ed).length > 100, ed);
  assert.equal(new Set(incantesimi.map((x) => x.id)).size, incantesimi.length);
});

test('ogni incantesimo ha nome, scuola, livello e testo', () => {
  for (const x of incantesimi) {
    assert.ok(x.nome && x.scuola, x.id);
    assert.ok(x.livello >= 0 && x.livello <= 9, x.id);
    assert.ok(x.descrizione || x.description, x.id);
  }
});
