/**
 * Meldet die URLs der Sitemap bei IndexNow an (Bing, Copilot, Yandex, Seznam, Naver).
 * Google nutzt IndexNow nicht; dort bleibt die Search Console der Weg.
 *
 * Aufruf:  node scripts/indexnow.mjs            (alle URLs aus der Live-Sitemap)
 *          node scripts/indexnow.mjs /pfad /x   (nur diese Pfade)
 *
 * Der Schlüssel liegt oeffentlich unter <host>/<key>.txt. Das ist so vorgesehen:
 * er weist nur die Verfuegungsgewalt ueber die Domain nach, er ist kein Geheimnis.
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HOST = 'architektundmeister.de';
const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');

const schluessel = () => {
  const treffer = readdirSync(join(WURZEL, 'public'))
    .filter((d) => /^[0-9a-f]{16,128}\.txt$/.test(d))
    .map((d) => d.replace(/\.txt$/, ''));
  if (treffer.length !== 1) {
    throw new Error(`Erwartet genau eine Schluesseldatei in public/, gefunden: ${treffer.length}`);
  }
  return treffer[0];
};

const ausSitemap = async () => {
  const antwort = await fetch(`https://${HOST}/sitemap.xml`);
  if (!antwort.ok) throw new Error(`sitemap.xml antwortete ${antwort.status}`);
  const xml = await antwort.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
};

const key = schluessel();
const pfade = process.argv.slice(2);
const urlList = pfade.length ? pfade.map((p) => `https://${HOST}${p.startsWith('/') ? p : `/${p}`}`) : await ausSitemap();

console.log(`IndexNow: ${urlList.length} URLs, Schluessel ${key.slice(0, 6)}…`);

const antwort = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList }),
});

const text = await antwort.text();
console.log(`Antwort ${antwort.status} ${antwort.statusText}${text ? ` — ${text}` : ''}`);
// 200 = angenommen, 202 = angenommen, Schluessel wird noch geprueft.
if (![200, 202].includes(antwort.status)) process.exit(1);
