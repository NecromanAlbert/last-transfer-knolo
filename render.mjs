import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const path = file => new URL(file,import.meta.url);
const source = file => readFileSync(path(file),'utf8').replaceAll('\r\n','\n');
const report = JSON.parse(source('proof/report.json'));
const html = source('view/page.html')
  .replace('/*STYLE*/', () => source('view/style.css'))
  .replace('<!--MAP-->', () => source('view/map.svg'))
  .replace('/*DATA*/', () => JSON.stringify(report).replaceAll('<','\\u003c'))
  .replace('/*ENGINE*/', () => source('lib/audit.mjs').replace(/^export /gm,''))
  .replace('/*INTERFACE*/', () => source('view/app.js'));
if (process.argv.includes('--check')) {
  assert.equal(source('last-transfer.html'),html,'Run node render.mjs to refresh the local viewer');
} else writeFileSync(path('last-transfer.html'),html);
