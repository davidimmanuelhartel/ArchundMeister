import { neon } from '@neondatabase/serverless';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
};

interface OrderBody {
  name: string;
  email: string;
  phone?: string;
  street: string;
  houseNumber: string;
  postcode: string;
  city: string;
  country: string;
  productId: string;
  /** Preis, den der Käufer in der Kasse gesehen hat. Muss zur PREISLISTE passen. */
  productPrice: number;
  /** Gewählte Holzart (id aus data.ts, z. B. "eiche"); fehlt bei Produkten ohne Holzauswahl. */
  woodId?: string;
  /** Gewählte Breite in cm (140, 160 oder 180); fehlt bei Produkten ohne Breitenauswahl. */
  widthCm?: number;
}

// Anzeigenamen der Holzarten wie in data.ts. Bewusst hier wiederholt: die Serverless-Funktion
// importiert keine Frontend-Dateien, und Mails/Datenbank sollen nur bekannte Namen enthalten.
const HOLZARTEN: Record<string, string> = {
  fichte: 'Fichte',
  eiche: 'Eiche',
  'eiche-schwarz': 'Eiche schwarz gebeizt',
};

// Breiten wie widths in data.ts, aus demselben Grund hier wiederholt
const BREITEN = [140, 160, 180];

// Name, Grundpreis und Aufpreis je Holzart für alles, was man bestellen kann (ohne comingSoon).
// Datenbank und Mails nehmen Name und Preis von hier. Nur in data.ts ändern und hierher übertragen:
// weicht die Liste ab, bricht scripts/prerender.mjs den Build ab. Es liest sie als JSON, deshalb die
// Anführungszeichen um die Schlüssel und kein Komma am Ende.
const PREISLISTE: Record<string, { name: string; preis: number; holz: Record<string, number> }> = {
  "bett-001": { "name": "Echtholz Bett", "preis": 1699, "holz": { "fichte": 0, "eiche": 200, "eiche-schwarz": 200 } }
};

const SEITE = 'https://architektundmeister.de';

// Mails und Datenbank rechnen auf dem Server in UTC, gemeint ist die Uhrzeit in Dresden
const ZONE = { timeZone: 'Europe/Berlin' } as const;

// AGB und Widerrufsbelehrung gehoeren auf einem dauerhaften Datentraeger zum Kunden (§ 312f Abs. 2
// BGB), deshalb stehen sie ganz in der Bestellmail. Woertlich wie LEGAL_TEXTS in data.ts und aus
// demselben Grund hier wiederholt. Nur dort aendern und hierher kopieren: weichen die Texte
// voneinander ab, bricht scripts/prerender.mjs den Build ab.
const AGB = `
**Allgemeine Geschäftsbedingungen**

**§1 Geltungsbereich**
Diese AGB gelten für alle Bestellungen über den Onlineshop von Architekt & Meister.

**§2 Vertragspartner**
Vertragspartner: Einzelunternehmen Lukas Westphalen.

**§3 Vertragsschluss**
Die Produktdarstellungen sind unverbindlich. Mit Absenden der Bestellung geben Sie ein verbindliches Angebot ab.

**§4 Preise & Zahlungsbedingungen**
Gemäß § 19 UStG wird keine Umsatzsteuer berechnet und ausgewiesen (Kleinunternehmerregelung).

Nach Erhalt der Auftragsbestätigung zahlen Sie 30 % des Kaufpreises an. Den Rest des Kaufpreises und die Versandkosten zahlen Sie bei der Lieferung. Beides zahlen Sie per Überweisung. Stornieren Sie vor Beginn der Fertigung (§6), erstatten wir Ihnen die Anzahlung vollständig.

**§5 Lieferbedingungen**
Fertigungszeit ca. 4–6 Wochen nach Eingang der Anzahlung.

**§6 Widerrufsrecht**
Für die in unserem Onlineshop als Standardprodukt angebotenen Artikel (aktuell: das Modell „Echtholz Bett") steht Ihnen als Verbraucher ein gesetzliches Widerrufsrecht zu. Die Einzelheiten ergeben sich aus unserer Widerrufsbelehrung.

Für Sonderanfertigungen, die wir auf Ihre ausdrücklichen individuellen Vorgaben hin fertigen (z. B. abweichende Maße, Holzart oder sonstige individuelle Anpassungen außerhalb des Standardangebots), besteht gemäß § 312g Abs. 2 Nr. 1 BGB kein gesetzliches Widerrufsrecht, da diese Waren eindeutig auf Ihre persönlichen Bedürfnisse zugeschnitten sind. Hierauf weisen wir Sie vor Abschluss eines solchen Vertrags gesondert und ausdrücklich hin.

Unabhängig vom Widerrufsrecht räumen wir Ihnen bei allen Bestellungen zusätzlich die Möglichkeit ein, bis zum Beginn der Fertigung jederzeit kostenfrei zu stornieren. Kontaktieren Sie uns hierfür unter architektundmeister@gmail.com.`;

const WIDERRUFSBELEHRUNG = `
**Geltungsbereich**
Diese Widerrufsbelehrung gilt für den Kauf unserer als Standardprodukt angebotenen Artikel (aktuell: das Modell „Echtholz Bett"). Für Sonderanfertigungen, die auf Ihre ausdrücklichen individuellen Vorgaben hin gefertigt werden, besteht gemäß § 312g Abs. 2 Nr. 1 BGB kein Widerrufsrecht; hierauf weisen wir Sie in diesem Fall vor Vertragsschluss gesondert hin.

**Widerrufsrecht**
Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.

Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag, an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer ist, die Waren in Besitz genommen haben bzw. hat.

Um Ihr Widerrufsrecht auszuüben, müssen Sie uns

Architekt & Meister
Lukas Westphalen
Buchenstraße 20, 01097 Dresden, Deutschland
E-Mail: architektundmeister@gmail.com
Telefon: +49 151 22807682

mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das untenstehende Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.

Sie können Ihr Widerrufsrecht auch online unter [architektundmeister.de/vertrag-widerrufen](/vertrag-widerrufen) ausüben. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen auf einem dauerhaften Datenträger (z. B. durch eine E-Mail) unverzüglich eine Eingangsbestätigung mit Informationen zum Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs.

Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.

**Folgen des Widerrufs**
Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet. Wir können die Rückzahlung verweigern, bis wir die Waren wieder zurückerhalten haben oder bis Sie den Nachweis erbracht haben, dass Sie die Waren zurückgesandt haben, je nachdem, welches der frühere Zeitpunkt ist.

Sie haben die Waren unverzüglich und in jedem Fall spätestens binnen vierzehn Tagen ab dem Tag, an dem Sie uns über den Widerruf dieses Vertrags unterrichten, an uns zurückzusenden oder zu übergeben. Die Frist ist gewahrt, wenn Sie die Waren vor Ablauf der Frist von vierzehn Tagen absenden.

Sie tragen die unmittelbaren Kosten der Rücksendung der Waren. Da es sich um ein sperriges Möbelstück handelt, können diese Kosten erheblich sein; bitte nehmen Sie vor einer Rücksendung Kontakt mit uns auf, damit wir die Rücksendung gemeinsam mit Ihnen organisieren können.

Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist.

**Freiwillige Stornomöglichkeit**
Unabhängig vom Widerrufsrecht räumen wir Ihnen zusätzlich die Möglichkeit ein, Ihre Bestellung bis zum Beginn der Fertigung jederzeit kostenfrei zu stornieren. Kontaktieren Sie uns hierfür unter architektundmeister@gmail.com.

**Muster-Widerrufsformular**
(Wenn Sie den Vertrag widerrufen wollen, füllen Sie bitte dieses Formular aus und senden Sie es zurück.)

An Architekt & Meister, Lukas Westphalen, Buchenstraße 20, 01097 Dresden, E-Mail: architektundmeister@gmail.com:

Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*):

Bestellt am (*)/erhalten am (*):

Name des/der Verbraucher(s):

Anschrift des/der Verbraucher(s):

Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier):

Datum:

(*) Unzutreffendes streichen.`;

// Anteil der Anzahlung wie ANZAHLUNG in data.ts, auch das prueft der Build
const ANZAHLUNG = 0.3;

const euro = (betrag: number): string => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(betrag);

type OrderData = OrderBody & { productName: string; reference: string; formattedPrice: string; woodName?: string; sizeName?: string };

/**
 * Maskiert die funf Zeichen, die in HTML etwas anderes bedeuten. Jeder Wert aus dem
 * Bestellformular laeuft durch diese Funktion, bevor er in eine Mail kommt: ohne sie
 * landet ein Name wie `<b>` oder `" onmouseover=` als Markup in Lukas' Postfach.
 * Auch in Attributen (href="mailto:...") reicht das, weil " und ' mit maskiert werden.
 */
const esc = (value: string | number | undefined | null): string =>
  value == null
    ? ''
    : String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

/**
 * Trifft zu, wenn Postgres meldet, dass die angesprochene Spalte nicht existiert
 * (SQLSTATE 42703, Meldung: column "city" of relation "orders" does not exist).
 * Absichtlich eng: ein Verbindungs- oder Constraint-Fehler darf hier nicht durchrutschen.
 */
const istFehlendeSpalte = (err: unknown): boolean => {
  if (typeof err === 'object' && err !== null && (err as { code?: unknown }).code === '42703') return true;
  const message = err instanceof Error ? err.message : '';
  return /column\s+"?city"?[\s\S]*does not exist/i.test(message);
};

/** Rechtstext als HTML: Leerzeile trennt Absaetze, **fett** und [Name](/pfad) wie auf der Website. */
const rechtstext = (text: string): string =>
  text
    .trim()
    .split(/\n{2,}/)
    .map((absatz) =>
      esc(absatz)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\[([^\]]+)\]\((\/[^)]+)\)/g, `<a href="${SEITE}$2" style="color:#111">$1</a>`)
        .replace(/\n/g, '<br>')
    )
    .map((absatz) => `<p>${absatz}</p>`)
    .join('\n');

/** Lieferadresse als drei Zeilen, in beiden Mails gleich aufgebaut. */
const adressBlock = (orderData: OrderData): string =>
  `${esc(orderData.street)} ${esc(orderData.houseNumber)}<br>${esc(orderData.postcode)} ${esc(orderData.city)}<br>${esc(orderData.country)}`;

// Holzart und Größe als Zeilen in beiden Mails, jeweils nur wenn gewählt
const woodRow = (orderData: OrderData, html: (label: string, value: string) => string) =>
  (orderData.woodName ? html('Holzart', orderData.woodName) : '') + (orderData.sizeName ? html('Größe', orderData.sizeName) : '');

function buildCustomerEmailHtml(orderData: OrderData) {
  const anzahlung = Math.round(orderData.productPrice * ANZAHLUNG * 100) / 100;
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8">
<style>body{font-family:'Inter',sans-serif;line-height:1.6;color:#111}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:#111;color:#fff;padding:30px;text-align:center}.content{background:#f9f9f9;padding:30px}.reference{font-size:24px;font-weight:bold;margin:20px 0}.details{background:#fff;padding:20px;margin:20px 0;border-left:3px solid #111}.legal{padding:30px;font-size:14px}.legal h2{font-size:18px;margin:0 0 12px}.legal p+h2{margin-top:36px}.footer{text-align:center;padding:20px;color:#666;font-size:12px}</style>
</head>
<body>
<div class="container">
<div class="header"><h1 style="margin:0;font-size:32px">Vielen Dank für Ihre Bestellung</h1></div>
<div class="content">
<p>Sehr geehrte/r ${esc(orderData.name)},</p>
<p>vielen Dank für Ihre Bestellung bei Architekt & Meister.</p>
<div class="details"><p class="reference">Referenznummer: ${orderData.reference}</p><p><strong>Produkt:</strong> ${esc(orderData.productName)}</p>${woodRow(orderData, (label, value) => `<p><strong>${label}:</strong> ${esc(value)}</p>`)}<p><strong>Preis:</strong> ${orderData.formattedPrice}, zzgl. Versandkosten</p></div>
<div class="details"><p style="margin-top:0"><strong>Lieferadresse</strong></p><p>${adressBlock(orderData)}</p></div>
<p>Wir prüfen Ihre Bestellung und nennen Ihnen die Versandkosten mit der Auftragsbestätigung. Vorher zahlen Sie nichts.</p>
<p>Danach überweisen Sie ${ANZAHLUNG * 100} % des Preises als Anzahlung, das sind ${euro(anzahlung)}. Den Rest von ${euro(orderData.productPrice - anzahlung)} und die Versandkosten zahlen Sie bei der Lieferung.</p>
<p>Bei Fragen stehen wir Ihnen gerne zur Verfügung.</p>
<p>Mit freundlichen Grüßen,<br>Architekt & Meister</p>
</div>
<div class="legal"><h2>Widerrufsbelehrung</h2>
${rechtstext(WIDERRUFSBELEHRUNG)}
<h2>Allgemeine Geschäftsbedingungen</h2>
${rechtstext(AGB.replace('**Allgemeine Geschäftsbedingungen**', ''))}</div>
<div class="footer"><p>Architekt & Meister<br>Buchenstraße 20, 01097 Dresden<br>architektundmeister@gmail.com | +49 151 22807682</p></div>
</div>
</body>
</html>`;
}

function buildBusinessEmailHtml(orderData: OrderData) {
  const phoneBlock = orderData.phone ? `<div class="section"><span class="label">Telefon:</span> <a href="tel:${esc(orderData.phone)}">${esc(orderData.phone)}</a></div>` : '';
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8">
<style>body{font-family:'Inter',sans-serif;line-height:1.6;color:#111}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:#111;color:#fff;padding:30px;text-align:center}.content{background:#f9f9f9;padding:30px}.reference{font-size:24px;font-weight:bold;margin:20px 0;color:#111}.details{background:#fff;padding:20px;margin:20px 0;border-left:3px solid #111}.section{margin:15px 0}.label{font-weight:bold;color:#666}</style>
</head>
<body>
<div class="container">
<div class="header"><h1 style="margin:0;font-size:32px">Neue Bestellung</h1></div>
<div class="content">
<p class="reference">Referenz: ${orderData.reference}</p>
<div class="details"><h2 style="margin-top:0">Produktinformationen</h2>
<div class="section"><span class="label">Produkt:</span> ${esc(orderData.productName)}</div>
<div class="section"><span class="label">Produkt-ID:</span> ${esc(orderData.productId)}</div>
${woodRow(orderData, (label, value) => `<div class="section"><span class="label">${label}:</span> ${esc(value)}</div>`)}
<div class="section"><span class="label">Preis:</span> ${orderData.formattedPrice}</div></div>
<div class="details"><h2 style="margin-top:0">Kundeninformationen</h2>
<div class="section"><span class="label">Name:</span> ${esc(orderData.name)}</div>
<div class="section"><span class="label">E-Mail:</span> <a href="mailto:${esc(orderData.email)}">${esc(orderData.email)}</a></div>${phoneBlock}</div>
<div class="details"><h2 style="margin-top:0">Lieferadresse</h2>
<div class="section">${adressBlock(orderData)}</div></div>
<p style="margin-top:30px;padding-top:20px;border-top:1px solid #ddd;color:#666;font-size:12px">Bestellt am: ${new Date().toLocaleString('de-DE', { ...ZONE, dateStyle: 'long', timeStyle: 'short' })}</p>
</div>
</div>
</body>
</html>`;
}

/**
 * Nur wenn die Bestätigung an den Kunden nicht rausging, die Meldung an den Betrieb aber schon.
 * Enthält die ganze Kundenmail, damit AGB und Widerrufsbelehrung beim Nachholen nicht fehlen.
 */
const buildNachholEmailHtml = (orderData: OrderData) => {
  const hinweis = `<div style="max-width:600px;margin:0 auto;padding:20px">
<h1 style="font-size:24px">Bestätigung ging nicht raus</h1>
<p>Die Bestellbestätigung an ${esc(orderData.email)} ließ sich nicht verschicken. Der Käufer weiß das und wartet auf eure Mail.</p>
<p>Seht zuerst nach, ob die Adresse einen Tippfehler hat. Schickt ihm dann alles unter der Linie in einer neuen Mail. AGB und Widerrufsbelehrung gehören dazu, das schreibt das Gesetz vor.</p>
<hr style="margin-top:30px">
</div>`;
  return buildCustomerEmailHtml(orderData).replace('<body>', () => `<body>${hinweis}`);
};

/**
 * Zwei Versuche mit demselben Idempotency-Key, wie in api/widerruf.ts: Kam der erste doch an und nur
 * die Antwort ging verloren, verschickt Resend die Mail kein zweites Mal. Das Zeitlimit hält die
 * Antwort an den Käufer kurz. Liefe die Funktion in ihr eigenes Limit (vercel.json), sähe er einen
 * Fehler, obwohl die Bestellung gespeichert ist, und würde noch einmal bestellen.
 */
async function sende(key: string, zweck: string, mail: Record<string, unknown>): Promise<boolean> {
  const id = crypto.randomUUID();
  let grund = '';
  for (let versuch = 0; versuch < 2; versuch++) {
    if (versuch) await new Promise((weiter) => setTimeout(weiter, 1000));
    try {
      const antwort = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, 'Idempotency-Key': id },
        body: JSON.stringify(mail),
        signal: AbortSignal.timeout(5000),
      });
      if (antwort.ok) return true;
      grund = `Status ${antwort.status}`;
      // 429: zu viele Anfragen, 409: der erste Versuch läuft noch. Sonst lehnt Resend die Mail ab,
      // etwa wegen der Adresse, und täte es beim zweiten Mal wieder.
      if (antwort.status < 500 && antwort.status !== 429 && antwort.status !== 409) break;
    } catch (err) {
      // Netzfehler oder Zeitlimit: zweiter Versuch.
      grund = err instanceof Error ? err.name : 'Netzfehler';
    }
  }
  console.error(`[order] ${zweck}: Mail nicht verschickt (${grund})`);
  return false;
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const dbUrl = process.env.DATABASE_URL;
  const resendKey = process.env.RESEND_API_KEY;
  const businessEmail = process.env.BUSINESS_EMAIL || 'architektundmeister@gmail.com';
  const fromEmail = process.env.FROM_EMAIL || 'onboarding@resend.dev';
  const fromName = (process.env.FROM_NAME || 'ARCHITEKTUNDMEISTER').trim();
  const replyToEmail = process.env.REPLY_TO_EMAIL || 'architektundmeister@gmail.com';

  const fromHeader = fromName ? `"${fromName}" <${fromEmail}>` : fromEmail;

  if (!dbUrl) {
    return new Response(
      JSON.stringify({ success: false, error: 'DATABASE_URL is not set' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }

  let body: OrderBody;
  try {
    body = (await request.json()) as OrderBody;
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: 'Invalid JSON body' }),
      { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }

  const { name, email, phone, street, houseNumber, postcode, city, country, productId, productPrice, woodId, widthCm } = body;
  if (!name || !email || !street || !houseNumber || !postcode || !city || !country || !productId || productPrice == null) {
    return new Response(
      JSON.stringify({ success: false, error: 'Missing required fields' }),
      { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
  const produkt = Object.hasOwn(PREISLISTE, productId) ? PREISLISTE[productId] : undefined;
  if (!produkt) {
    return new Response(
      JSON.stringify({ success: false, error: 'Unbekanntes Produkt' }),
      { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
  // Hat das Produkt Holzarten, gehört eine davon zur Bestellung: ohne sie steht der Preis nicht fest.
  const mitHolzwahl = Object.keys(produkt.holz).length > 0;
  if (mitHolzwahl ? !woodId || !Object.hasOwn(produkt.holz, woodId) : woodId) {
    return new Response(
      JSON.stringify({ success: false, error: 'Unbekannte Holzart' }),
      { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
  const woodName = woodId ? HOLZARTEN[woodId] : undefined;
  const preis = produkt.preis + (woodId ? produkt.holz[woodId] : 0);
  // 409, damit die Kasse den Grund nennen kann: Die Seite war offen, als sich der Preis änderte.
  if (productPrice !== preis) {
    return new Response(
      JSON.stringify({ success: false, error: 'Preis nicht mehr aktuell' }),
      { status: 409, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
  if (widthCm != null && !BREITEN.includes(Number(widthCm))) {
    return new Response(
      JSON.stringify({ success: false, error: 'Unbekannte Breite' }),
      { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
  const sizeName = widthCm != null ? `${Number(widthCm)} × 200 cm` : undefined;
  // Holzart und Größe landen im Produktnamen der Datenbank, so braucht die Tabelle keine neue Spalte
  const storedProductName = [produkt.name, woodName, sizeName].filter(Boolean).join(' – ');

  const ref = `AM-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const sql = neon(dbUrl);

  // Als Funktion, weil der Aufruf unten im Notfall ein zweites Mal gebraucht wird.
  const insertOrder = () => sql`
      INSERT INTO orders (reference, customer_name, customer_email, customer_phone, street, house_number, postcode, city, country, product_id, product_name, product_price, status)
      VALUES (${ref}, ${name}, ${email}, ${phone ?? null}, ${street}, ${houseNumber}, ${postcode}, ${city}, ${country}, ${productId}, ${storedProductName}, ${preis}, 'pending')
      RETURNING id
    `;

  let orderId: string;
  try {
    let insertRows;
    try {
      insertRows = await insertOrder();
    } catch (err) {
      // Notnagel, kein Ersatz fuer die Migration: Laeuft supabase/migrations/001_add_city_to_orders.sql
      // nicht vor dem Deploy, fehlt der Tabelle die Spalte city und JEDE Bestellung schluege fehl.
      // Statt sie zu verlieren, legen wir die Spalte einmalig an und schreiben die Bestellung dann.
      // Nur bei genau diesem Fehler, und nur ein zweiter Versuch: alles andere faellt durch.
      if (!istFehlendeSpalte(err)) throw err;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS city TEXT`;
      insertRows = await insertOrder();
    }
    const row = Array.isArray(insertRows) ? insertRows[0] : (insertRows as unknown as { id: string }[])[0];
    orderId = (row as { id: string }).id;
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err instanceof Error ? err.message : 'Database error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }

  const formattedPrice = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(preis);
  const orderData: OrderData = { ...body, productName: produkt.name, reference: ref, formattedPrice, woodName, sizeName };

  // Die Bestellung ist gespeichert. Ab hier kommt immer eine Zusage zurück, auch wenn eine Mail
  // scheitert: Ein Fehler würde zu einer zweiten Bestellung führen. Die Bestätigungsseite sagt dem
  // Käufer anhand von "gemeldet" und "bestaetigt", was ankam und ob er sich melden soll.
  let gemeldet = false;
  let bestaetigt = false;
  if (resendKey) {
    const absender = { from: fromHeader, reply_to: replyToEmail };
    [gemeldet, bestaetigt] = await Promise.all([
      sende(resendKey, `${ref} an den Betrieb`, {
        ...absender,
        to: businessEmail,
        subject: `Neue Bestellung: ${ref}`,
        html: buildBusinessEmailHtml(orderData),
      }),
      sende(resendKey, `${ref} an den Käufer`, {
        ...absender,
        to: email,
        subject: `Bestätigung Ihrer Bestellung - ${ref}`,
        html: buildCustomerEmailHtml(orderData),
      }),
    ]);
    if (gemeldet && !bestaetigt) {
      // Geht auch das nicht raus, holt niemand etwas nach. Dann bittet die Seite den Käufer, sich zu melden.
      gemeldet = await sende(resendKey, `${ref} zum Nachholen`, {
        ...absender,
        to: businessEmail,
        subject: `Bitte von Hand bestätigen: Bestellung ${ref}`,
        html: buildNachholEmailHtml(orderData),
      });
    }
  } else {
    console.error(`[order] ${ref}: RESEND_API_KEY fehlt, keine Mail verschickt`);
  }

  return new Response(
    JSON.stringify({ success: true, reference: ref, orderId, gemeldet, bestaetigt }),
    { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
  );
}
