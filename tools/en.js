#!/usr/bin/env node
/* Angielska wersja kursu: en/ powstaje z polskich plików i słownika tools/en.json.
   node tools/en.js          – buduje en/
   node tools/en.js --check  – sprawdza, czy en/ jest aktualne
   Po zmianie polskiego tekstu dopisz tłumaczenie w tools/en.json; skrypt wypisze to, czego brakuje. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const D = JSON.parse(rd('tools/en.json')), byLen = o => Object.entries(o).sort((a, b) => b[0].length - a[0].length);
const PL = byLen(D.teksty), HTML = byLen(D.html), names = new RegExp('(?<![\\w.])(v_)?(' + byLen(D.nazwy).map(x => x[0]).join('|') + ')(?!\\w)', 'g'), prop = new RegExp('(\\.)(' + byLen(D.nazwy).map(x => x[0]).join('|') + ')(?!\\w)', 'g');
const js = s => { for (const [a, b] of PL) s = s.split(a).join(b); s = s.replace(names, (_, v, n) => (v || '') + D.nazwy[n]).replace(prop, (_, d, n) => d + D.nazwy[n]).replace(/\.v_(\w+)/g, (m, n) => '.v_' + (D.nazwy[n] || n)); return s.replace("includes('hej')", "includes('hey')").replace(".replace('.', ',')", ''); /* kropka dziesiętna */ };
const page = rd('index.html'), i = page.indexOf('<script>\n'); let head = page.slice(0, i), code = page.slice(i);
for (const [a, b] of HTML) { if (!head.includes(a)) console.error('Nie ma w index.html:', a); head = head.split(a).join(b); }
head = head.replace('<html lang="pl">', '<html lang="en">').replace('href="cappy-a11y.css"', 'href="../cappy-a11y.css"').replace(/<a class="tb" id="bLang"[^>]*>[^<]*<\/a>/, '<a class="tb" id="bLang" href="../" hreflang="pl" lang="pl" aria-label="PL – polska wersja">PL</a>');
const out = { 'en/index.html': head + js(code).replace('src="cappy-a11y.js"', 'src="../cappy-a11y.js"'), 'en/bp.js': js(rd('bp.js')), 'en/lessons.js': js(rd('lessons.js')) };
let bad = 0; for (const [f, s] of Object.entries(out)) s.split('\n').forEach((l, n) => { const t = l.replace(/\/\*.*?\*\//g, '').replace(/([;}]) \/\/ .*$/, '$1').replace(/\/\*.*|^\s*\/\/.*|.*\*\//, '').replace(/\[A-Za-z_[^\]]*\]|\[\\w[^\]]*\]/g, '').replace(/polska wersja/, ''); if (/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ„]/.test(t)) { bad++; console.error(`${f}:${n + 1}: ${t.trim().slice(0, 160)}`); } });
if (bad) { console.error(`Bez tłumaczenia: ${bad}`); process.exitCode = 1; }
for (const [f, s] of Object.entries(out)) if (process.argv.includes('--check')) { let o = ''; try { o = rd(f); } catch { /* brak pliku */ } if (o !== s) { console.error('Nieaktualne:', f, '– uruchom node tools/en.js'); process.exitCode = 1; } } else { fs.mkdirSync(path.join(ROOT, 'en'), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); }
if (!process.exitCode) console.log('en/ w porządku');
