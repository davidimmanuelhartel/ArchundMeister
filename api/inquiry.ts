/**
 * Nimmt Anfragen von /kontakt entgegen und schickt sie als Mail.
 *
 * Bewusst ohne Datenbank: anders als eine Bestellung ist eine Anfrage erst dann
 * angekommen, wenn sie im Postfach liegt. Scheitert der Mailversand, meldet die
 * Funktion das als Fehler zurueck, damit das Formular die Telefonnummer anbieten
 * kann, statt ein Ankommen vorzutaeuschen.
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
};

interface InquiryBody {
  anliegen: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  /** Nur bei anliegen "menge": gewuenschte Stueckzahl. */
  quantity?: number;
  /** Nur bei anliegen "muster": gewuenschte Holzart, Pflicht. */
  holz?: string;
  /** Nur bei anliegen "muster": Lieferadresse fuer das Holzmuster. */
  street?: string;
  houseNumber?: string;
  postcode?: string;
  city?: string;
  message: string;
  /** Honigtopf. Ein Mensch sieht dieses Feld nie; ein Bot fuellt es aus. */
  website?: string;
}

/** Anzeigenamen wie im Formular. Ein unbekannter Wert wird abgewiesen. */
const ANLIEGEN: Record<string, string> = {
  frage: 'Frage zum Bett',
  muster: 'Holzmuster',
  sondermass: 'Sondermaß oder Sonderanfertigung',
  menge: 'Mehrere Betten',
  anderes: 'Etwas anderes',
};

/**
 * Anzeigenamen der Holzarten, dieselbe Liste wie BETT_HOLZARTEN in data.ts. Aus demselben
 * Grund doppelt wie ANLIEGEN: die Serverless-Funktion importiert keine Frontend-Dateien.
 */
const HOLZARTEN: Record<string, string> = {
  fichte: 'Fichte',
  eiche: 'Eiche',
  'eiche-schwarz': 'Eiche schwarz',
};

/** Obergrenzen je Feld. Ohne sie kann eine Anfrage beliebig gross werden. */
const MAX = { name: 120, email: 180, phone: 40, company: 120, street: 120, houseNumber: 20, postcode: 12, city: 80, message: 4000 } as const;

/**
 * Maskiert die fuenf Zeichen, die in HTML etwas anderes bedeuten. Dieselbe Funktion
 * wie in api/order.ts, aus demselben Grund hier wiederholt: die Serverless-Funktionen
 * teilen keinen Code, und kein Wert aus dem Formular darf als Markup im Postfach landen.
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

/** Zeilenumbrueche der Nachricht erhalten, nachdem maskiert wurde. */
const escMehrzeilig = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

/**
 * Absichtlich grob: eine Adresse mit genau einem @, etwas davor, einem Punkt
 * danach. Strenger zu pruefen sperrt gueltige Adressen aus, und die Zustellung
 * entscheidet ohnehin der Mailserver.
 */
const istMailAdresse = (wert: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert);

const fehler = (status: number, error: string) =>
  new Response(JSON.stringify({ success: false, error }), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });

function buildBusinessEmailHtml(d: Required<Pick<InquiryBody, 'name' | 'email' | 'message'>> & InquiryBody, anliegenName: string, holzName?: string) {
  // Eine Zeile statt vier: so steht die Adresse in der Mail, wie man sie auf ein Paket schreibt.
  const adresse = d.street && d.postcode ? `${d.street} ${d.houseNumber || ''}, ${d.postcode} ${d.city || ''}`.replace(/\s+/g, ' ').trim() : '';
  const zeile = (label: string, wert: string) =>
    wert ? `<div class="section"><span class="label">${label}:</span> ${wert}</div>` : '';
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8">
<style>body{font-family:'Inter',sans-serif;line-height:1.6;color:#111}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:#111;color:#fff;padding:30px;text-align:center}.content{background:#f9f9f9;padding:30px}.details{background:#fff;padding:20px;margin:20px 0;border-left:3px solid #111}.section{margin:15px 0}.label{font-weight:bold;color:#666}</style>
</head>
<body>
<div class="container">
<div class="header"><h1 style="margin:0;font-size:32px">Neue Anfrage</h1></div>
<div class="content">
<div class="details"><h2 style="margin-top:0">${esc(anliegenName)}</h2>
${zeile('Name', esc(d.name))}
${zeile('E-Mail', `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`)}
${zeile('Telefon', d.phone ? `<a href="tel:${esc(d.phone)}">${esc(d.phone)}</a>` : '')}
${zeile('Firma oder Büro', esc(d.company))}
${zeile('Stückzahl', d.quantity != null ? String(d.quantity) : '')}
${zeile('Holzart', esc(holzName))}
${zeile('Lieferadresse', adresse ? esc(adresse) : '')}</div>
${d.message ? `<div class="details"><h2 style="margin-top:0">Nachricht</h2>
<div class="section">${escMehrzeilig(d.message)}</div></div>` : ''}
<p style="margin-top:30px;padding-top:20px;border-top:1px solid #ddd;color:#666;font-size:12px">Eingegangen am ${new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'long', timeStyle: 'short' })}. Eine Antwort auf diese Mail geht an ${esc(d.email)}.</p>
</div>
</div>
</body>
</html>`;
}

/**
 * Bestaetigung an den Absender. Sie wiederholt die Nachricht bewusst NICHT:
 * sonst liesse sich das Formular benutzen, um fremden Adressen beliebigen Text
 * zu schicken. Sie bestaetigt nur, dass die Anfrage angekommen ist.
 */
function buildSenderEmailHtml(name: string, anliegenName: string, anliegenId: string, holzName?: string) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8">
<style>body{font-family:'Inter',sans-serif;line-height:1.6;color:#111}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:#111;color:#fff;padding:30px;text-align:center}.content{background:#f9f9f9;padding:30px}</style>
</head>
<body>
<div class="container">
<div class="header"><h1 style="margin:0;font-size:32px">Ihre Anfrage ist da</h1></div>
<div class="content">
<p>Guten Tag ${esc(name)},</p>
<p>Ihre Anfrage zum Thema „${esc(anliegenName)}“ liegt bei uns im Postfach. Wir melden uns innerhalb von zwei Werktagen bei Ihnen.</p>
${anliegenId === 'muster' ? `<p>Das Muster${holzName ? ` in ${esc(holzName)}` : ''} ist kostenlos. Ist die Holzart gerade nicht vorrätig, melden wir uns.</p>` : ''}
<p>Wenn es eilt, rufen Sie an: <a href="tel:+4915122807682">+49 151 22807682</a>.</p>
<p style="margin-top:30px">Architekt &amp; Meister, Dresden</p>
</div>
</div>
</body>
</html>`;
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: Request) {
  const resendKey = process.env.RESEND_API_KEY;
  const businessEmail = process.env.BUSINESS_EMAIL || 'architektundmeister@gmail.com';
  const fromEmail = process.env.FROM_EMAIL || 'onboarding@resend.dev';
  const fromName = (process.env.FROM_NAME || 'ARCHITEKTUNDMEISTER').trim();
  const fromHeader = fromName ? `"${fromName}" <${fromEmail}>` : fromEmail;

  let body: InquiryBody;
  try {
    body = (await request.json()) as InquiryBody;
  } catch {
    return fehler(400, 'Invalid JSON body');
  }

  // Honigtopf: ausgefuellt heisst Bot. Wir antworten 200, damit er es nicht erneut versucht,
  // und schicken nichts.
  if (body.website) {
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const name = (body.name || '').trim();
  const email = (body.email || '').trim();
  const message = (body.message || '').trim();
  const phone = (body.phone || '').trim();
  const company = (body.company || '').trim();
  const street = (body.street || '').trim();
  const houseNumber = (body.houseNumber || '').trim();
  const postcode = (body.postcode || '').trim();
  const city = (body.city || '').trim();
  const anliegenName = ANLIEGEN[body.anliegen];
  const musterAnfrage = body.anliegen === 'muster';
  const holzName = body.holz ? HOLZARTEN[body.holz] : undefined;

  if (!anliegenName) return fehler(400, 'Unbekanntes Anliegen');
  // Wer nur ein Muster bestellt, hat mit Holzart und Adresse alles gesagt. Fuer jedes
  // andere Anliegen bleibt die Nachricht Pflicht, sonst steht nichts in der Mail.
  if (!name || !email || (!musterAnfrage && !message)) return fehler(400, 'Missing required fields');
  if (!istMailAdresse(email)) return fehler(400, 'Keine gültige E-Mail-Adresse');
  if (!musterAnfrage && message.length < 10) return fehler(400, 'Nachricht zu kurz');
  if (
    name.length > MAX.name ||
    email.length > MAX.email ||
    phone.length > MAX.phone ||
    company.length > MAX.company ||
    street.length > MAX.street ||
    houseNumber.length > MAX.houseNumber ||
    postcode.length > MAX.postcode ||
    city.length > MAX.city ||
    message.length > MAX.message
  ) {
    return fehler(400, 'Eingabe zu lang');
  }

  // Ein Holzmuster ohne Adresse koennen wir nicht verschicken. Deshalb hier Pflicht,
  // sonst kostet jede Musteranfrage eine Rueckfrage.
  if (musterAnfrage && !(street && houseNumber && postcode && city)) {
    return fehler(400, 'Für Holzmuster brauchen wir die Lieferadresse');
  }

  // Ohne Holzart wuesste niemand, welches Stueck Holz in den Umschlag gehoert.
  if (musterAnfrage && !holzName) {
    return fehler(400, 'Für ein Holzmuster brauchen wir die Holzart');
  }

  let quantity: number | undefined;
  if (body.quantity != null && String(body.quantity) !== '') {
    quantity = Number(body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      return fehler(400, 'Stückzahl muss zwischen 1 und 1000 liegen');
    }
  }

  if (!resendKey) return fehler(500, 'RESEND_API_KEY is not set');

  const daten = { ...body, name, email, message, phone, company, quantity, street, houseNumber, postcode, city };

  // Die Mail ins Postfach ist die eigentliche Zustellung: scheitert sie, ist die Anfrage weg.
  const anBetrieb = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendKey}` },
    body: JSON.stringify({
      from: fromHeader,
      reply_to: email,
      to: businessEmail,
      subject: `Anfrage: ${anliegenName}${holzName ? ` (${holzName})` : ''}${quantity != null ? ` (${quantity} Betten)` : ''} — ${name}`,
      html: buildBusinessEmailHtml(daten, anliegenName, holzName),
    }),
  });

  if (!anBetrieb.ok) {
    return fehler(502, 'Die Anfrage konnte nicht zugestellt werden');
  }

  // Die Bestaetigung an den Absender darf scheitern, ohne die Anfrage zu entwerten.
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendKey}` },
      body: JSON.stringify({
        from: fromHeader,
        reply_to: businessEmail,
        to: email,
        subject: 'Ihre Anfrage bei Architekt & Meister',
        html: buildSenderEmailHtml(name, anliegenName, body.anliegen, holzName),
      }),
    });
  } catch {
    // Die Anfrage liegt im Postfach. Das zaehlt.
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}
