import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onRequest, PFADE } from '../web/functions/index.js';

const naechste = async () => new Response('start', { headers: { 'Content-Security-Policy': "default-src 'self'" } });
const browser = (sprache, pfad = '/') => ({
  request: new Request('https://nosinglepoint.com' + pfad, { headers: { 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document', 'Sec-Fetch-Site': 'none', 'Accept-Language': sprache } }),
  next: naechste,
});

test('NoSinglePoint: Deutsch unter /, Englisch unter /en', () => assert.deepEqual(PFADE, { de: '/', en: '/en' }));
test('NoSinglePoint: englischer Browser kommt nach /en', async () => {
  const r = await onRequest(browser('en-US,en;q=0.9'));
  assert.equal(r.status, 302); assert.equal(r.headers.get('Location'), '/en');
});
test('NoSinglePoint: deutscher Browser bleibt, Kopfzeilen bleiben', async () => {
  const r = await onRequest(browser('de-DE,de;q=0.9,en;q=0.8'));
  assert.equal(r.status, 200); assert.equal(r.headers.get('Content-Security-Policy'), "default-src 'self'");
});
test('NoSinglePoint: Weiche ohne Cookie und Speicher', () => {
  for (const f of ['../web/functions/index.js', '../web/rand/sprachwahl.mjs']) {
    assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), 'utf8'), /Set-Cookie|localStorage/);
  }
});
