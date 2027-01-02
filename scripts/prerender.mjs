/**
 * Build-time prerendering.
 *
 * Renders every public route to a real HTML file so that crawlers which do not
 * execute JavaScript (GPTBot, PerplexityBot, ClaudeBot, and Google's first pass)
 * receive full content and a correct <head>. The client then hydrates over it,
 * so behaviour in the browser is unchanged.
 *
 * Also emits sitemap.xml and llms.txt from the same data source, so they can
 * never drift out of sync with the actual routes and prices.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = path.resolve('dist');
const SSR_ENTRY = path.resolve('dist-ssr/entry-server.js');

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf-8');
const { render, getSeo, INDEXABLE_ROUTES, NOINDEX_ROUTES, SITE_URL, PRODUCTS, FAQ, WISSEN_TEXTS, UEBERSICHT, LEGAL_TEXTS, ANZAHLUNG, buildEntityMap } = await import(
  pathToFileURL(SSR_ENTRY).href
);

const escapeAttr = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function buildHead(seo) {
  const tags = [
    `<title>${escapeAttr(seo.title)}</title>`,
    `<meta name="description" content="${escapeAttr(seo.description)}" />`,
    `<link rel="canonical" href="${escapeAttr(seo.canonical)}" />`,
    // og:type steht hier und nicht mehr statisch in index.html, damit jede Seite
    // genau einen Wert traegt. Produktseiten brauchen 'product', sonst liest
    // Pinterest den Rich Pin als gewoehnliche Seite und zeigt keinen Preis.
    `<meta property="og:type" content="${escapeAttr(seo.ogType ?? 'website')}" />`,
    `<meta property="og:title" content="${escapeAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(seo.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(seo.canonical)}" />`,
    `<meta property="og:image" content="${escapeAttr(seo.image)}" />`,
    `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(seo.image)}" />`,
    `<link rel="entitymap" type="application/json" href="${SITE_URL}/entitymap.json" />`,
  ];

  if (seo.productMeta) {
    tags.push(
      `<meta property="product:price:amount" content="${escapeAttr(seo.productMeta.price)}" />`,
      `<meta property="product:price:currency" content="${escapeAttr(seo.productMeta.currency)}" />`
    );
  }

  if (seo.noindex) tags.push(`<meta name="robots" content="noindex, follow" />`);

  if (seo.jsonLd?.length) {
    const graph = JSON.stringify({ '@context': 'https://schema.org', '@graph': seo.jsonLd });
    // Escape "<" so the JSON can never terminate the surrounding <script> element.
    tags.push(
      `<script type="application/ld+json" data-seo-jsonld>${graph.replace(/</g, '\\u003c')}</script>`
    );
  }

  return tags.join('\n    ');
}

function outputPathFor(route) {
  return route === '/'
    ? path.join(DIST, 'index.html')
    : path.join(DIST, route.replace(/^\//, ''), 'index.html');
}

const routes = [...INDEXABLE_ROUTES, ...NOINDEX_ROUTES];
const rendered = [];
/** Route -> gerendertes HTML, fuer die Pruefungen unten. */
const htmlVon = new Map();

for (const route of routes) {
  let appHtml;
  try {
    appHtml = render(route);
  } catch (err) {
    console.error(`\n[prerender] FAILED to render ${route}:\n`, err);
    process.exit(1);
  }

  htmlVon.set(route, appHtml);

  const seo = getSeo(route);
  const html = template
    .replace(/<!--seo-start-->[\s\S]*?<!--seo-end-->/, buildHead(seo))
    .replace('<!--app-html-->', appHtml);

  const outFile = outputPathFor(route);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html);
  rendered.push({ route, bytes: Buffer.byteLength(html) });
}

// --- 404.html ---
// Vercel serves this automatically (with a real 404 status) for unmatched paths
// once the catch-all rewrite in vercel.json is removed.
{
  const seo = getSeo('/404');
  const html = template
    .replace(/<!--seo-start-->[\s\S]*?<!--seo-end-->/, buildHead(seo))
    .replace('<!--app-html-->', render('/404'));
  fs.writeFileSync(path.join(DIST, '404.html'), html);
}

// --- Pruefung: keine verwaisten Seiten ---
// Jede Seite der Sitemap braucht einen Link, der im ausgelieferten HTML einer anderen Seite
// steht, und einen Eintrag in der Uebersicht. Das Menue zaehlt nicht: es entsteht erst beim
// Oeffnen. Umgekehrt darf kein interner Link auf eine Adresse zeigen, die es nicht gibt.
{
  const fehler = [];
  const verlinkt = new Set();
  for (const [von, html] of htmlVon) {
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
      const ziel = href.split(/[?#]/)[0];
      if (!htmlVon.has(ziel)) fehler.push(`${von} verlinkt auf ${ziel}, die Seite gibt es nicht`);
      if (ziel !== von) verlinkt.add(ziel);
    }
  }
  const inUebersicht = new Set(UEBERSICHT.flatMap((g) => g.links.map((l) => l.pfad)));
  for (const route of INDEXABLE_ROUTES) {
    if (!verlinkt.has(route)) fehler.push(`${route} hat keinen eingehenden Link`);
    if (route !== '/uebersicht' && !inUebersicht.has(route)) fehler.push(`${route} fehlt in UEBERSICHT (data.ts)`);
  }
  if (fehler.length) {
    console.error(`\n[prerender] Interne Verlinkung fehlerhaft:\n  ${fehler.join('\n  ')}`);
    process.exit(1);
  }
}

// --- Pruefung: Rechtstexte in der Bestellmail ---
// api/order.ts verschickt AGB und Widerrufsbelehrung mit der Bestellung. Die Funktion importiert
// keine Frontend-Dateien, deshalb stehen die Texte dort ein zweites Mal. Sie muessen gleich sein.
{
  const ohneCr = (text) => text.replace(/\r/g, '');
  const mail = ohneCr(fs.readFileSync(path.resolve('api/order.ts'), 'utf-8'));
  const fehlt = ['terms', 'withdrawal'].filter((k) => !mail.includes('`' + ohneCr(LEGAL_TEXTS[k].content) + '`'));
  if (!mail.includes(`const ANZAHLUNG = ${ANZAHLUNG};`)) fehlt.push('ANZAHLUNG');
  if (fehlt.length) {
    console.error(`\n[prerender] api/order.ts weicht von data.ts ab: ${fehlt.join(', ')}. Wert aus data.ts uebernehmen.`);
    process.exit(1);
  }
}

// --- Pruefung: EU-Mitteilung zur Gewaehrleistung unveraendert ---
// Die Vorlage darf nicht veraendert werden (Anhang I der Durchfuehrungsverordnung (EU) 2025/1960).
// Pruefsummen der amtlichen Dateien der EU-Kommission: SVG fuer die Website, PDF fuer die Bestellmail.
// Veroeffentlicht die Kommission eine neue Fassung, beide Dateien und beide Werte ersetzen.
{
  const pruefsumme = (daten) => createHash('sha256').update(daten).digest('hex');
  const pdf = fs.readFileSync(path.resolve('api/order.ts'), 'utf-8').match(/const EU_MITTEILUNG_PDF =\s*'([^']+)'/)?.[1] ?? '';
  const fehler = [];
  if (pruefsumme(fs.readFileSync(path.join(DIST, 'images/eu-mitteilung-gewaehrleistung.svg'))) !== '2b9ed4bb7c0033a7377d0b8d4768eee8e051a360cff3ff941ff40614cc7506cd') fehler.push('public/images/eu-mitteilung-gewaehrleistung.svg');
  if (pruefsumme(Buffer.from(pdf, 'base64')) !== '1aa13d2557aff2d107fce73c3c0f5ba6ebeb0cbc86e4fe2f7311a6a1d3be1182') fehler.push('EU_MITTEILUNG_PDF in api/order.ts');
  for (const route of ['/gewaehrleistung']) {
    if (!htmlVon.get(route).includes('eu-mitteilung-gewaehrleistung.svg')) fehler.push(`${route} zeigt die Mitteilung nicht`);
  }
  if (fehler.length) {
    console.error(`\n[prerender] EU-Mitteilung weicht von der amtlichen Fassung ab: ${fehler.join(', ')}.`);
    process.exit(1);
  }
}

// --- entitymap.json (EntityMap v0.2, https://www.entitymap.org/spec/v0.2) ---
// Entwurfsstandard, von Google nicht verwendet. Jede Textstelle muss woertlich auf ihrer
// Quellseite stehen, sonst bricht der Build ab. So kann die Datei nicht veralten.
{
  const sichtbar = (html) =>
    html
      .replace(/<!-- -->/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .replace(/ ([.,:;])/g, '$1');
  const map = buildEntityMap(new Date().toISOString());
  const ids = new Set(map.entities.map((e) => e.entityId));
  const chunkIds = new Set();
  const fehler = [];
  if (ids.size !== map.entities.length) fehler.push('entityId doppelt');
  for (const e of map.entities) {
    if (e.hasChunks.length < 1 || e.hasChunks.length > 5) fehler.push(`${e.entityId}: 1 bis 5 Textstellen noetig`);
    for (const r of e.relations ?? []) if (!ids.has(r.targetId)) fehler.push(`${e.entityId}: Ziel ${r.targetId} fehlt`);
    for (const c of e.hasChunks) {
      if (chunkIds.has(c.chunkId)) fehler.push(`${c.chunkId} doppelt`);
      chunkIds.add(c.chunkId);
      if (c.text.length > 500) fehler.push(`${c.chunkId}: laenger als 500 Zeichen`);
      const html = htmlVon.get(c.sourceUrl.replace(SITE_URL, '') || '/');
      if (!html || !sichtbar(html).includes(c.text)) fehler.push(`${c.chunkId}: Text steht nicht auf ${c.sourceUrl}`);
    }
  }
  if (fehler.length) {
    console.error(`\n[prerender] entitymap.json fehlerhaft:\n  ${fehler.join('\n  ')}`);
    process.exit(1);
  }
  fs.writeFileSync(path.join(DIST, 'entitymap.json'), JSON.stringify(map, null, 2) + '\n');
}

// --- sitemap.xml (indexable routes only) ---
const today = new Date().toISOString().slice(0, 10);

const urls = INDEXABLE_ROUTES.map((route) => {
  const loc = `${SITE_URL}${route === '/' ? '/' : route}`;
  const priority = route === '/' ? '1.0' : route.startsWith('/product/') || route === '/shop' ? '0.9' : '0.5';
  const changefreq = route.startsWith('/product/') || route === '/' || route === '/shop' ? 'weekly' : 'yearly';
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}).join('\n');

fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);

// --- llms.txt (structured summary for AI answer engines) ---
const buyable = PRODUCTS.filter((p) => !p.comingSoon);
const upcoming = PRODUCTS.filter((p) => p.comingSoon);
const price = (p) => p.price.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const holzarten = (p) =>
  p.woodOptions?.length
    ? ` Holzarten: ${p.woodOptions.map((w) => (w.surcharge ? `${w.name} (+${w.surcharge} €)` : `${w.name} (ohne Aufpreis)`)).join(', ')}.`
    : '';

// Format nach llmstxt.org: H1, Blockquote, dann Fliesstext und Listen VOR der
// ersten H2. H2-Abschnitte enthalten nur Linklisten, sonst meldet der
// Lighthouse-Check "empty-section" und "item-without-link".
const llms = `# Architekt & Meister

> Massivholzmöbel aus Dresden. Ein Architekt entwirft sie, ein Schreinermeister baut sie.
> Wir bauen jedes Stück erst nach der Bestellung und haben keine Lagerware.

Architekt & Meister, ausgeschrieben Architekt und Meister, ist eine Möbelmanufaktur in
Dresden. Niclas Schlötke entwirft die Möbel als Architekt, Lukas Westphalen baut sie als
Schreinermeister. Der Name kommt von dieser Aufteilung: Entwurf vom Architekten, Ausführung
vom Meister.

Eckdaten:

- Standort: Buchenstraße 20, 01097 Dresden, Deutschland
- Team: Niclas Schlötke (Architekt, Entwurf) und Lukas Westphalen (Schreinermeister, Fertigung)
- Kleinunternehmer nach § 19 UStG, wir weisen keine Umsatzsteuer aus
- Kontakt: architektundmeister@gmail.com, +49 151 22807682
- Fertigungszeit: ca. 4–6 Wochen nach Eingang der Anzahlung
- Zahlung: 30 % Anzahlung nach der Auftragsbestätigung, der Rest und die Versandkosten bei der Lieferung
- Lieferung: Deutschland, EU und Schweiz
- Material: deutsche Fichte, Eiche oder Eiche schwarz gebeizt, FSC-zertifiziert. Fichte geschliffen und unbehandelt, Eiche geölt, Eiche schwarz gebeizt und geölt
- Bauweise: klassische Holzverbindungen statt Metall
- Widerruf: 14 Tage gesetzliches Widerrufsrecht für Standardprodukte; für Sonderanfertigungen nach individuellen Kundenvorgaben ausgeschlossen (§ 312g Abs. 2 Nr. 1 BGB). Kostenfreie Stornierung bei allen Bestellungen bis zum Beginn der Fertigung.
${upcoming.length ? `\nIn Vorbereitung, noch nicht bestellbar: ${upcoming.map((p) => `${p.name} (geplant ab ${price(p)})`).join(', ')}.\n` : ''}
Häufige Fragen:

${FAQ.map((f) => `**${f.question}**\n${f.answer}`).join('\n\n')}

## Produkte

${buyable
  .map(
    (p) =>
      `- [${p.name}](${SITE_URL}/product/${p.id}): ${p.tagline} ${p.woodOptions?.length ? 'ab ' : ''}${price(p)} zzgl. Versand. ${p.material} Maße: ${p.dimensions}${holzarten(p)}`
  )
  .join('\n')}

## Wissen

Diese Seiten beantworten je eine Frage zum Kauf eines Massivholzbetts.

${Object.entries(WISSEN_TEXTS)
  .map(([slug, seite]) => `- [${seite.title}](${SITE_URL}/wissen/${slug}): ${seite.lead}`)
  .join('\n')}

## Seiten

- [Startseite](${SITE_URL}/): Konzept, Philosophie und Kollektion
- [Kollektion](${SITE_URL}/shop): alle Möbelstücke
- [Kontakt](${SITE_URL}/kontakt): Anfrage, Holzmuster, Sonderanfertigungen und individuelle Maße, Atelier in Dresden
- [Zahlen und Fakten](${SITE_URL}/fakten): belegte Angaben zu Betrieb, Bett, Bestellung und Kontakt
- [Alle Seiten](${SITE_URL}/uebersicht): Übersicht der Website
- [AGB](${SITE_URL}/agb): Vertragsbedingungen
- [Widerrufsbelehrung](${SITE_URL}/widerruf): Widerrufsrecht und Formular
- [Vertrag widerrufen](${SITE_URL}/vertrag-widerrufen): Kauf online widerrufen
- [Gesetzliche Gewährleistung](${SITE_URL}/gewaehrleistung): Mitteilung der EU im Wortlaut
- [Versand & Retouren](${SITE_URL}/versand): Lieferung und Rücksendung
- [Datenschutz](${SITE_URL}/datenschutz): Datenverarbeitung
- [Impressum](${SITE_URL}/impressum): Anbieterkennzeichnung
`;

fs.writeFileSync(path.join(DIST, 'llms.txt'), llms);

console.log(`\n[prerender] ${rendered.length} Routen als statisches HTML erzeugt:`);
for (const r of rendered) {
  console.log(`  ${r.route.padEnd(28)} ${(r.bytes / 1024).toFixed(1)} kB`);
}
console.log(`[prerender] sitemap.xml (${INDEXABLE_ROUTES.length} URLs) und llms.txt geschrieben.\n`);
