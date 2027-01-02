import { PRODUCTS, FAQ, WISSEN_TEXTS, FAKTEN, FAKTEN_STAND } from './data';

export const SITE_URL = 'https://architektundmeister.de';
export const SITE_NAME = 'Architekt & Meister';
export const DEFAULT_IMAGE = `${SITE_URL}/images/echtholzbett_fichte_gemacht.jpg`;

export interface SeoData {
  title: string;
  description: string;
  canonical: string;
  image: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown>[];
  /**
   * Wert fuer og:type. Produktseiten brauchen 'product', sonst liest Pinterest
   * den Rich Pin als gewoehnliche Seite und zeigt keinen Preis. Alle anderen
   * Routen bleiben 'website'.
   */
  ogType?: 'website' | 'product';
  /**
   * Preis fuer die Produkt-Tags von Open Graph. Nur gesetzt, wenn die Seite ein
   * bestellbares Produkt zeigt. Verfuegbarkeit lassen wir bewusst weg: das Bett
   * wird auf Bestellung gebaut, und 'instock' waere dafuer die falsche Aussage.
   */
  productMeta?: { price: string; currency: string };
}

// --- Reusable JSON-LD nodes ---

const businessNode: Record<string, unknown> = {
  '@type': 'FurnitureStore',
  '@id': `${SITE_URL}/#business`,
  name: SITE_NAME,
  // Suchanfragen nutzen das ausgeschriebene "und"; der Markenname selbst bleibt "&".
  alternateName: ['Architekt und Meister', 'Architekt & Meister Dresden'],
  description:
    'Massivholzmöbel aus Dresden. Ein Architekt entwirft sie, ein Schreinermeister baut sie von Hand.',
  url: SITE_URL,
  email: 'architektundmeister@gmail.com',
  telephone: '+4915122807682',
  image: DEFAULT_IMAGE,
  priceRange: '€€€',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Buchenstraße 20',
    postalCode: '01097',
    addressLocality: 'Dresden',
    addressRegion: 'Sachsen',
    addressCountry: 'DE',
  },
  founder: [
    { '@type': 'Person', name: 'Niclas Schlötke', jobTitle: 'Architekt' },
    { '@type': 'Person', name: 'Lukas Westphalen', jobTitle: 'Schreinermeister' },
  ],
  areaServed: [
    { '@type': 'Country', name: 'Deutschland' },
    // Die Website nennt „Deutschland, EU und Schweiz“; hier stand nur Österreich.
    { '@type': 'AdministrativeArea', name: 'Europäische Union' },
    { '@type': 'Country', name: 'Schweiz' },
  ],
  sameAs: [
    'https://www.instagram.com/architekt.meister/',
    'https://de.pinterest.com/architektundmeister/',
  ],
};

const websiteNode: Record<string, unknown> = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  alternateName: 'Architekt und Meister',
  inLanguage: 'de-DE',
  publisher: { '@id': `${SITE_URL}/#business` },
};

const returnPolicyNode: Record<string, unknown> = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: ['DE', 'AT', 'CH'],
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 14,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/ReturnShippingFees',
};

function productNode(productId: string): Record<string, unknown>[] {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return [];

  return [
    {
      '@type': 'Product',
      '@id': `${SITE_URL}/product/${product.id}#product`,
      name: product.name,
      description: product.description.replace(/\n+/g, ' '),
      image: product.images
        .filter((img) => img.startsWith('/'))
        .map((img) => `${SITE_URL}${img}`),
      material: product.material,
      brand: { '@type': 'Brand', name: SITE_NAME },
      manufacturer: { '@id': `${SITE_URL}/#business` },
      countryOfOrigin: 'DE',
      offers: {
        '@type': 'Offer',
        url: `${SITE_URL}/product/${product.id}`,
        priceCurrency: 'EUR',
        price: product.price.toFixed(2),
        // Auf Bestellung gefertigt – keine Lagerware.
        availability: 'https://schema.org/MadeToOrder',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@id': `${SITE_URL}/#business` },
        hasMerchantReturnPolicy: returnPolicyNode,
      },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/product/${product.id}#faq`,
      mainEntity: FAQ.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Start', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Kollektion', item: `${SITE_URL}/shop` },
        { '@type': 'ListItem', position: 3, name: product.name },
      ],
    },
  ];
}

// --- Static route metadata ---

const STATIC_SEO: Record<string, Omit<SeoData, 'canonical' | 'image'> & { image?: string }> = {
  '/': {
    // 49 Zeichen: „aus Dresden“ wurde bei 64 Zeichen in den Ergebnissen abgeschnitten.
    // „Handgefertigt“ steht in der Beschreibung.
    title: 'Architekt & Meister – Massivholzmöbel aus Dresden',
    description:
      'Massivholzmöbel aus Dresden: Ein Architekt entwirft sie, ein Schreinermeister baut sie von Hand aus deutscher Fichte oder Eiche und fügt sie ohne Schrauben.',
    jsonLd: [businessNode, websiteNode],
  },
  '/shop': {
    title: 'Kollektion – Massivholzmöbel auf Bestellung | Architekt & Meister',
    description:
      'Massivholzmöbel von Architekt & Meister: das Echtholz Bett aus deutscher Fichte oder Eiche. Wir bauen jedes Stück erst nach der Bestellung in Dresden.',
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: 'Kollektion',
        url: `${SITE_URL}/shop`,
        about: { '@id': `${SITE_URL}/#business` },
      },
    ],
  },
  // /beratung ist auf /kontakt zusammengefuehrt (301 in vercel.json). Die Begriffe der alten
  // Seite stehen deshalb hier, damit sie nicht verloren gehen.
  '/kontakt': {
    title: 'Kontakt & Beratung – Atelier in Dresden | Architekt & Meister',
    description:
      'Kostenlose Holzmuster, Sonderanfertigung oder individuelle Maße: Buchenstraße 20, 01097 Dresden, +49 151 22807682. Wir antworten innerhalb von zwei Werktagen.',
    jsonLd: [{ '@type': 'ContactPage', url: `${SITE_URL}/kontakt`, about: { '@id': `${SITE_URL}/#business` } }],
  },
  '/fakten': {
    title: 'Zahlen und Fakten | Architekt & Meister',
    description:
      'Architekt & Meister, Möbelmanufaktur in Dresden: Adresse, Maße, Holzarten, Preis ab 1.699 €, Fertigungszeit und Liefergebiet auf einen Blick.',
    jsonLd: [
      {
        '@type': 'AboutPage',
        '@id': `${SITE_URL}/fakten#page`,
        name: FAKTEN.title,
        url: `${SITE_URL}/fakten`,
        inLanguage: 'de-DE',
        dateModified: FAKTEN_STAND,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: { '@id': `${SITE_URL}/#business` },
      },
      businessNode,
    ],
  },
  '/uebersicht': {
    title: 'Alle Seiten | Architekt & Meister',
    description:
      'Alle Seiten von Architekt & Meister: das Echtholz Bett, Ratgeber zu Holz und Bauweise, Kontakt, Versand und Rechtliches.',
  },
  '/impressum': {
    title: 'Impressum | Architekt & Meister',
    description: 'Impressum und Anbieterkennzeichnung von Architekt & Meister, Dresden.',
  },
  '/datenschutz': {
    title: 'Datenschutzerklärung | Architekt & Meister',
    description:
      'Datenschutzerklärung von Architekt & Meister: welche Daten wir erheben, an welche Dienstleister sie übermittelt werden und welche Rechte Sie haben.',
  },
  '/agb': {
    title: 'AGB | Architekt & Meister',
    description:
      'Allgemeine Geschäftsbedingungen von Architekt & Meister: Vertragsschluss, Preise, Lieferbedingungen und Widerrufsrecht.',
  },
  '/widerruf': {
    title: 'Widerrufsbelehrung & Muster-Widerrufsformular | Architekt & Meister',
    description:
      'Widerrufsbelehrung von Architekt & Meister: 14 Tage Widerrufsrecht für Standardprodukte, inklusive Muster-Widerrufsformular.',
  },
  '/vertrag-widerrufen': {
    title: 'Vertrag widerrufen | Architekt & Meister',
    description:
      'Kauf bei Architekt & Meister online widerrufen: Bestellnummer, Name und E-Mail angeben. Die Eingangsbestätigung kommt sofort per E-Mail.',
  },
  '/gewaehrleistung': {
    title: 'Gesetzliche Gewährleistung | Architekt & Meister',
    description:
      'Für Waren, die in der EU verkauft werden, gilt eine gesetzliche Gewährleistung von mindestens zwei Jahren. Hier lesen Sie die amtliche Mitteilung dazu.',
  },
  '/versand': {
    title: 'Versand & Retouren | Architekt & Meister',
    description:
      'Versand nach Deutschland, in die EU und in die Schweiz. Informationen zu Lieferzeiten, Rücksendung und Stornierung.',
  },
  '/checkout': {
    title: 'Checkout | Architekt & Meister',
    description: 'Bestellung abschließen bei Architekt & Meister.',
    noindex: true,
  },
  '/confirmation': {
    title: 'Bestellbestätigung | Architekt & Meister',
    description: 'Wir haben Ihre Bestellung erhalten.',
    noindex: true,
  },
};

/** Routes that get a real prerendered HTML file and appear in the sitemap. */
export const INDEXABLE_ROUTES: string[] = [
  '/',
  '/shop',
  '/kontakt',
  '/fakten',
  '/uebersicht',
  '/impressum',
  '/datenschutz',
  '/agb',
  '/widerruf',
  '/vertrag-widerrufen',
  '/gewaehrleistung',
  '/versand',
  ...Object.keys(WISSEN_TEXTS).map((slug) => `/wissen/${slug}`),
  ...PRODUCTS.filter((p) => !p.comingSoon).map((p) => `/product/${p.id}`),
];

/** Additional routes to prerender but keep out of the sitemap (noindex). */
export const NOINDEX_ROUTES: string[] = ['/checkout', '/confirmation'];

export function getSeo(pathname: string): SeoData {
  const path = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  const canonical = `${SITE_URL}${path === '/' ? '/' : path}`;

  const productMatch = path.match(/^\/product\/([^/]+)$/);
  if (productMatch) {
    const product = PRODUCTS.find((p) => p.id === productMatch[1]);
    if (product) {
      const firstLocalImage = product.images.find((img) => img.startsWith('/'));
      return {
        title: `${product.name} – ${product.tagline} | Architekt & Meister`,
        // Fertigungszeit, nicht Lieferzeit: versendet wird erst danach.
        // Ohne product.material: der erste Absatz nennt die Hölzer schon, zusammen waren es 194 Zeichen.
        description: `${product.description.split('\n')[0]} Fertigung in der Regel 4–6 Wochen ab Eingang der Anzahlung.`,
        canonical,
        image: firstLocalImage ? `${SITE_URL}${firstLocalImage}` : DEFAULT_IMAGE,
        noindex: product.comingSoon,
        jsonLd: productNode(product.id),
        ogType: 'product',
        // Nur fuer bestellbare Produkte. 'Coming Soon' hat keinen gueltigen Preis.
        productMeta: product.comingSoon
          ? undefined
          : { price: product.price.toFixed(2), currency: 'EUR' },
      };
    }
  }

  const wissenMatch = path.match(/^\/wissen\/([^/]+)$/);
  if (wissenMatch) {
    const slug = wissenMatch[1] as keyof typeof WISSEN_TEXTS;
    const seite = WISSEN_TEXTS[slug];
    if (seite) {
      return {
        title: seite.seoTitle,
        description: seite.seoDescription,
        canonical,
        image: DEFAULT_IMAGE,
        jsonLd: [
          {
            '@type': 'Article',
            '@id': `${canonical}#article`,
            headline: seite.title,
            description: seite.seoDescription,
            // Kein datePublished: ein erfundenes Datum waere eine falsche Angabe,
            // und Google braucht es fuer eine Ratgeberseite nicht.
            inLanguage: 'de-DE',
            isPartOf: { '@id': `${SITE_URL}/#website` },
            author: { '@id': `${SITE_URL}/#business` },
            publisher: { '@id': `${SITE_URL}/#business` },
            about: { '@id': `${SITE_URL}/#business` },
            mainEntityOfPage: canonical,
          },
        ],
      };
    }
  }

  const entry = STATIC_SEO[path];
  if (entry) {
    return {
      title: entry.title,
      description: entry.description,
      canonical,
      image: entry.image ?? DEFAULT_IMAGE,
      noindex: entry.noindex,
      jsonLd: entry.jsonLd,
    };
  }

  return {
    title: `Seite nicht gefunden | ${SITE_NAME}`,
    description: 'Unter dieser Adresse gibt es keine Seite.',
    canonical,
    image: DEFAULT_IMAGE,
    noindex: true,
  };
}
