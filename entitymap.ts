import { SITE_NAME, SITE_URL, getSeo } from './seo';

/**
 * entitymap.json nach EntityMap v0.2 (Entwurf). Ein Versuch: Google verlangt die Datei
 * nicht, und ob ein KI-Dienst sie liest, ist offen.
 *
 * Die Textstellen stehen woertlich auf der genannten Seite; scripts/prerender.mjs prueft
 * das bei jedem Build. Aendert sich ein Satz auf der Website, hier nachziehen.
 * Personen fehlen mit Absicht: sichtbar stehen nur ihre Vornamen auf der Website.
 */
const chunk = (chunkId: string, route: string, text: string) => ({
  chunkId,
  text,
  sourceUrl: `${SITE_URL}${route}`,
  pageTitle: getSeo(route).title,
  publisher: SITE_NAME,
});

const zu = (predicate: string, targetId: string, targetName: string) => ({ predicate, targetId, targetName });

export function buildEntityMap(generated: string) {
  return {
    version: '0.2',
    schema: 'https://entitymap.org/spec/v0.2',
    publisher: { name: SITE_NAME, url: SITE_URL },
    generated,
    entities: [
      {
        entityId: 'architekt-und-meister',
        '@type': 'Organization',
        name: SITE_NAME,
        alternateName: 'Architekt und Meister',
        description: 'Möbelmanufaktur in Dresden. Ein Architekt entwirft die Möbel, ein Schreinermeister baut sie.',
        relations: [zu('PRODUCES', 'echtholz-bett', 'Echtholz Bett'), zu('RELATES_TO', 'dresden', 'Dresden')],
        hasChunks: [
          chunk('c-unternehmen-1', '/fakten', 'Architekt & Meister ist eine Möbelmanufaktur in Dresden. Ein Architekt entwirft die Möbel, ein Schreinermeister baut sie.'),
          chunk('c-unternehmen-2', '/wissen/massivholz-aus-dresden', 'Wir bauen nichts auf Vorrat und beginnen erst nach Ihrer Bestellung. Die Fertigung dauert in der Regel vier bis sechs Wochen ab Eingang der Anzahlung.'),
        ],
      },
      {
        entityId: 'echtholz-bett',
        '@type': 'Product',
        name: 'Echtholz Bett',
        description: 'Massivholzbett ohne Kopfteil aus deutscher Fichte oder Eiche, von Hand gebaut in Dresden.',
        relations: [
          zu('REQUIRES', 'holzverbindung', 'Holzverbindung'),
          zu('INSTANCE_OF', 'bett-ohne-kopfteil', 'Bett ohne Kopfteil'),
          zu('RELATES_TO', 'fichte', 'Fichte'),
          zu('RELATES_TO', 'eiche', 'Eiche'),
        ],
        hasChunks: [
          chunk('c-bett-1', '/product/bett-001', 'Ein Massivholzbett aus deutscher Fichte oder Eiche, von Hand gebaut in Dresden.'),
          chunk('c-bett-2', '/product/bett-001', 'Das Bett gibt es in 140, 160 oder 180 cm Breite, jeweils 200 cm lang und 22,5 cm hoch.'),
          chunk('c-bett-3', '/wissen/fichte-oder-eiche', 'Das Bett kostet ab 1.699 Euro in Fichte.'),
        ],
      },
      {
        entityId: 'bett-ohne-kopfteil',
        '@type': 'DefinedTerm',
        name: 'Bett ohne Kopfteil',
        description: 'Bettgestell, das am Kopfende nicht über die Liegefläche hinausragt.',
        hasChunks: [
          chunk('c-kopfteil-1', '/wissen/bett-ohne-kopfteil', 'Das Bett braucht keine Wand. Sie können es frei stellen, mittig, quer oder vor ein Fenster.'),
          chunk('c-kopfteil-2', '/wissen/bett-ohne-kopfteil', 'Zum Lesen im Bett fehlt die Lehne.'),
          chunk('c-kopfteil-3', '/wissen/bett-ohne-kopfteil', 'Das Gestell ist so groß wie die Matratze: 200 Zentimeter lang und 140, 160 oder 180 Zentimeter breit.'),
        ],
      },
      {
        entityId: 'holzverbindung',
        '@type': 'DefinedTerm',
        name: 'Holzverbindung',
        description: 'Verbindung zweier Holzteile, die ohne Metall ineinandergreifen.',
        hasChunks: [
          chunk('c-verbindung-1', '/wissen/holzverbindungen', 'Ein Zapfen am einen Teil, eine passende Öffnung am anderen.'),
          chunk('c-verbindung-2', '/wissen/holzverbindungen', 'Eine Holzverbindung lässt sich lösen. Ein Schreiner kann ein Teil herausnehmen, nacharbeiten und wieder einsetzen.'),
        ],
      },
      {
        entityId: 'fichte',
        '@type': 'DefinedTerm',
        name: 'Fichte',
        description: 'Helles, weiches Holz. Beim Echtholz Bett geschliffen und unbehandelt.',
        hasChunks: [
          chunk('c-fichte-1', '/wissen/fichte-oder-eiche', 'Hell und weich. Wir schleifen sie und lassen sie dann in Ruhe, es kommt kein Öl und kein Lack darauf.'),
        ],
      },
      {
        entityId: 'eiche',
        '@type': 'DefinedTerm',
        name: 'Eiche',
        description: 'Härteres und schwereres Holz als Fichte, mit deutlich sichtbarer Maserung.',
        hasChunks: [chunk('c-eiche-1', '/wissen/fichte-oder-eiche', 'Härter und schwerer, mit deutlich sichtbarer Maserung.')],
      },
      {
        entityId: 'dresden',
        '@type': 'Place',
        name: 'Dresden',
        description: 'Standort des Ateliers von Architekt & Meister.',
        hasChunks: [
          chunk('c-dresden-1', '/wissen/massivholz-aus-dresden', 'Das Atelier liegt in der Buchenstraße 20 in 01097 Dresden, in der Neustadt.'),
        ],
      },
    ],
  };
}
