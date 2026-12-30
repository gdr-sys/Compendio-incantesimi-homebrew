// Controlli di base: il codice si legge, i file richiamati esistono, i dati sono validi.
// Si avviano con: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RADICE = path.join(__dirname, '..');
const leggi = (f) => fs.readFileSync(path.join(RADICE, f), 'utf8');
const esiste = (f) => fs.existsSync(path.join(RADICE, f));
const FUORI = new Set(['node_modules', '.git', 'tests', 'scripts']);
const elenca = (dir = '') => fs.readdirSync(path.join(RADICE, dir), { withFileTypes: true }).flatMap((v) => {
  if (FUORI.has(v.name)) return [];
  const p = dir ? dir + '/' + v.name : v.name;
  return v.isDirectory() ? elenca(p) : [p];
});
const file = elenca();
const html = leggi('index.html');

test('index.html è una pagina completa', () => {
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /<html[^>]*\blang=/i);
  assert.match(html, /<title>[^<]+<\/title>/i);
  assert.match(html, /<meta[^>]+name="viewport"/i);
  assert.match(html, /<\/html>\s*$/i);
});

test('gli script dentro index.html non hanno errori di sintassi', () => {
  for (const [, attr, codice] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc=/.test(attr) || !codice.trim()) continue;
    if (/type="(?!text\/javascript)[^"]+"/.test(attr)) continue;
    new vm.Script(codice, { filename: 'index.html' });
  }
});

test('i file JavaScript non hanno errori di sintassi', () => {
  for (const f of file.filter((x) => /\.js$/.test(x))) new vm.Script(leggi(f), { filename: f });
});

// Gli elenchi data/da_aggiungere_* li controlla validate-spells.yml.
test('i file JSON sono validi', () => {
  for (const f of file.filter((x) => /\.(json|webmanifest)$/.test(x) && !/da_aggiungere/.test(x))) {
    assert.doesNotThrow(() => JSON.parse(leggi(f).replace(/^\uFEFF/, '')), f);
  }
});

test('script e fogli di stile richiamati da index.html esistono', () => {
  const senzaScript = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');
  const rif = [
    ...[...senzaScript.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => m[1]),
    ...[...senzaScript.matchAll(/<link\b[^>]*\brel="(?:stylesheet|manifest|icon|apple-touch-icon)"[^>]*>/gi)].map((m) => (m[0].match(/\bhref="([^"]+)"/) || [])[1]),
  ].filter((u) => u && !/^(https?:|data:|blob:|\/\/)/.test(u)).map((u) => u.replace(/^\.?\//, '').split(/[?#]/)[0]);
  for (const f of rif) assert.ok(esiste(f), 'manca ' + f);
});

test('i file che servono senza internet esistono tutti', { skip: !esiste('sw.js') }, () => {
  const m = leggi('sw.js').match(/const (?:FILE|APP_SHELL|CORE)\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(m, 'elenco dei file non trovato in sw.js');
  const elenco = vm.runInNewContext(m[1]);
  assert.ok(elenco.length > 3);
  for (const u of elenco) {
    if (/^https?:/.test(u)) continue;
    const f = u.replace(/^\.?\//, '').split(/[?#]/)[0] || 'index.html';
    assert.ok(esiste(f) || esiste(f + '.html') || esiste(f + '/index.html'), 'manca ' + u);
  }
});
