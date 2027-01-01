/**
 * Elektronische Widerrufsfunktion nach § 356a BGB, aufgerufen von /vertrag-widerrufen.
 *
 * Das Gesetz legt fest, was hier passiert: genau drei Angaben (Name, Vertrag, E-Mail), keine
 * Frage nach dem Grund, und sofort eine Eingangsbestätigung mit dem Inhalt der Erklärung sowie
 * Datum und Uhrzeit. Weitere Pflichtfelder wären eine unzulässige Hürde.
 *
 * Ohne Datenbank wie api/inquiry.ts: angekommen ist der Widerruf, wenn er im Postfach liegt.
 * Scheitert das, meldet die Funktion einen Fehler, damit niemand eine Frist verpasst, weil er
 * den Widerruf für abgeschickt hält.
 *
 * Bewusst ohne CORS-Header: die Seite ruft die Funktion von derselben Adresse auf, und fremde
 * Websites sollen keine Eingangsbestätigungen auslösen können.
 */

interface WiderrufBody {
  name?: string;
  email?: string;
  /** Bestellnummer oder eine Beschreibung, aus der die Bestellung hervorgeht. */
  bestellung?: string;
  /** Honigtopf. Ein Mensch sieht dieses Feld nie; ein Bot füllt es aus. */
  falle?: string;
}

const MAX = { name: 120, email: 180, bestellung: 300 } as const;

const SEITE = 'https://architektundmeister.de';

/** Wie in api/order.ts und api/inquiry.ts: kein Wert aus dem Formular darf als Markup im Postfach landen. */
const esc = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Eine Zeile ohne Steuerzeichen. Die Werte stehen auch im Betreff. */
const einzeilig = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/ {2,}/g, ' ').trim() : '';

/** Absichtlich grob, wie in api/inquiry.ts: eine strengere Prüfung sperrt gültige Adressen aus. */
const istMailAdresse = (wert: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert);

// Der Server läuft auf UTC. Ohne Zeitzone stünde in der Eingangsbestätigung eine falsche Uhrzeit
// und kurz nach Mitternacht das falsche Datum.
const ZONE = { timeZone: 'Europe/Berlin' } as const;
const datumLang = (d: Date, zone: { timeZone: string } = ZONE) =>
  d.toLocaleDateString('de-DE', { ...zone, day: 'numeric', month: 'long', year: 'numeric' });
const uhrzeitVon = (d: Date) =>
  d.toLocaleTimeString('de-DE', { ...ZONE, hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Letzter Tag für die Rückzahlung: vierzehn Tage nach dem Tag des Eingangs (§ 357 Abs. 1 BGB). */
const rueckzahlungBis = (eingang: Date) => {
  const [jahr, monat, tag] = eingang.toLocaleDateString('en-CA', ZONE).split('-').map(Number);
  // Mittags in UTC gerechnet, damit die Zeitumstellung den Tag nicht verschiebt.
  return datumLang(new Date(Date.UTC(jahr, monat - 1, tag + 14, 12)), { timeZone: 'UTC' });
};

const json = (status: number, inhalt: unknown) =>
  new Response(JSON.stringify(inhalt), { status, headers: { 'Content-Type': 'application/json' } });
const fehler = (status: number, error: string) => json(status, { success: false, error });

interface Erklaerung {
  name: string;
  email: string;
  bestellung: string;
  datum: string;
  uhrzeit: string;
}

const KOPF = `<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8">
<style>body{font-family:'Inter',sans-serif;line-height:1.6;color:#111}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:#111;color:#fff;padding:30px;text-align:center}.content{background:#f9f9f9;padding:30px}.details{background:#fff;padding:20px;margin:20px 0;border:1px solid #ddd}.section{margin:15px 0;overflow-wrap:anywhere}.label{font-weight:bold;color:#666}.footer{text-align:center;padding:20px;color:#666;font-size:12px}</style>
</head>
<body>
<div class="container">`;

/** Inhalt der Erklärung, in beiden Mails gleich. § 356a Abs. 4 BGB verlangt ihn in der Bestätigung. */
const erklaerungHtml = (d: Erklaerung) => `<div class="details">
<div class="section">Hiermit widerrufe ich den Vertrag über die folgende Bestellung:<br><strong>${esc(d.bestellung)}</strong></div>
<div class="section"><span class="label">Name:</span> ${esc(d.name)}</div>
<div class="section"><span class="label">E-Mail für die Eingangsbestätigung:</span> ${esc(d.email)}</div>
<div class="section"><span class="label">Eingegangen:</span> ${d.datum}, ${d.uhrzeit} Uhr</div>
</div>`;

const erklaerungText = (d: Erklaerung) => `Hiermit widerrufe ich den Vertrag über die folgende Bestellung:
${d.bestellung}

Name: ${d.name}
E-Mail für die Eingangsbestätigung: ${d.email}
Eingegangen: ${d.datum}, ${d.uhrzeit} Uhr`;

/**
 * Bestätigt nur den Eingang. Ob der Widerruf wirksam ist (Frist, Sonderanfertigung), entscheidet
 * diese Mail nicht und darf sie deshalb auch nicht behaupten.
 */
const kundenMail = (d: Erklaerung) => ({
  subject: 'Eingangsbestätigung Ihres Widerrufs',
  html: `${KOPF}
<div class="header"><h1 style="margin:0;font-size:28px">Eingangsbestätigung</h1></div>
<div class="content">
<p>Guten Tag ${esc(d.name)},</p>
<p>Ihre Widerrufserklärung ist am ${d.datum} um ${d.uhrzeit} Uhr bei uns eingegangen. Das haben Sie uns geschickt:</p>
${erklaerungHtml(d)}
<p>Wir melden uns bei Ihnen wegen der nächsten Schritte. Die Fristen für Rückzahlung und Rücksendung stehen in der <a href="${SEITE}/widerruf">Widerrufsbelehrung</a>.</p>
</div>
<div class="footer"><p>Architekt &amp; Meister<br>Buchenstraße 20, 01097 Dresden<br>architektundmeister@gmail.com | +49 151 22807682</p></div>
</div>
</body>
</html>`,
  text: `Guten Tag ${d.name},

Ihre Widerrufserklärung ist am ${d.datum} um ${d.uhrzeit} Uhr bei uns eingegangen. Das haben Sie uns geschickt:

${erklaerungText(d)}

Wir melden uns bei Ihnen wegen der nächsten Schritte. Die Fristen für Rückzahlung und Rücksendung stehen in der Widerrufsbelehrung: ${SEITE}/widerruf

Architekt & Meister
Buchenstraße 20, 01097 Dresden
architektundmeister@gmail.com, +49 151 22807682`,
});

const betriebsMail = (d: Erklaerung, frist: string) => ({
  subject: `Widerruf: ${d.bestellung.slice(0, 80)} — ${d.name}`,
  html: `${KOPF}
<div class="header"><h1 style="margin:0;font-size:28px">Widerruf eingegangen</h1></div>
<div class="content">
${erklaerungHtml(d)}
<p><strong>Was jetzt zu tun ist</strong></p>
<p>Ist das Bett noch nicht gebaut: Fertigung anhalten.</p>
<p>Zahlungen bis spätestens ${frist} zurücküberweisen. Ist das Bett schon geliefert, dürft ihr damit warten, bis es zurück ist oder der Kunde den Versand nachweist.</p>
<p>Die Eingangsbestätigung geht automatisch an ${esc(d.email)}. Eine Antwort auf diese Mail geht ebenfalls dorthin.</p>
</div>
</div>
</body>
</html>`,
  text: `Widerruf eingegangen

${erklaerungText(d)}

Ist das Bett noch nicht gebaut: Fertigung anhalten.
Zahlungen bis spätestens ${frist} zurücküberweisen. Ist das Bett schon geliefert, dürft ihr damit warten, bis es zurück ist oder der Kunde den Versand nachweist.
Die Eingangsbestätigung geht automatisch an ${d.email}.`,
});

/** Nur wenn die Bestätigung an den Kunden zweimal scheiterte: sie ist Pflicht, also von Hand nachholen. */
const nachholMail = (d: Erklaerung) => ({
  subject: `Bitte von Hand bestätigen: Widerruf ${d.bestellung.slice(0, 80)}`,
  html: `${KOPF}
<div class="header"><h1 style="margin:0;font-size:28px">Bestätigung ging nicht raus</h1></div>
<div class="content">
<p>Die Eingangsbestätigung an ${esc(d.email)} ließ sich nicht verschicken. Sie ist gesetzlich vorgeschrieben. Bitte schickt diesen Inhalt heute noch selbst an den Kunden:</p>
${erklaerungHtml(d)}
</div>
</div>
</body>
</html>`,
  text: `Die Eingangsbestätigung an ${d.email} ließ sich nicht verschicken. Sie ist gesetzlich vorgeschrieben. Bitte schickt diesen Inhalt heute noch selbst an den Kunden:

${erklaerungText(d)}`,
});

/**
 * Zwei Versuche mit demselben Idempotency-Key. Kam der erste Versuch doch an und nur die Antwort
 * ging verloren, verschickt Resend die Mail trotzdem kein zweites Mal.
 */
async function sende(key: string, mail: Record<string, string>): Promise<boolean> {
  const id = crypto.randomUUID();
  for (let versuch = 0; versuch < 2; versuch++) {
    try {
      const antwort = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, 'Idempotency-Key': id },
        body: JSON.stringify(mail),
      });
      if (antwort.ok) return true;
      // Eine abgelehnte Adresse wird beim zweiten Mal nicht gültig.
      if (antwort.status < 500 && antwort.status !== 429) return false;
    } catch {
      // Netzfehler: zweiter Versuch.
    }
  }
  return false;
}

export async function POST(request: Request) {
  const eingang = new Date();

  let body: WiderrufBody | null;
  try {
    body = (await request.json()) as WiderrufBody | null;
  } catch {
    return fehler(400, 'Invalid JSON body');
  }
  if (!body || typeof body !== 'object') return fehler(400, 'Invalid JSON body');

  // Anders als bei einer Anfrage kein vorgetäuschter Erfolg: füllt ein Browser das Feld
  // versehentlich aus, muss ein Mensch erfahren, dass sein Widerruf nicht angekommen ist.
  if (body.falle) return fehler(400, 'Formular bitte ohne automatisches Ausfüllen absenden');

  const name = einzeilig(body.name);
  const email = einzeilig(body.email);
  const bestellung = einzeilig(body.bestellung);

  if (!name || !email || !bestellung) return fehler(400, 'Missing required fields');
  if (!istMailAdresse(email)) return fehler(400, 'Keine gültige E-Mail-Adresse');
  if (name.length > MAX.name || email.length > MAX.email || bestellung.length > MAX.bestellung) {
    return fehler(400, 'Eingabe zu lang');
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return fehler(500, 'RESEND_API_KEY is not set');
  const businessEmail = process.env.BUSINESS_EMAIL || 'architektundmeister@gmail.com';
  const fromEmail = process.env.FROM_EMAIL || 'onboarding@resend.dev';
  const fromName = (process.env.FROM_NAME || 'ARCHITEKTUNDMEISTER').trim();
  const from = fromName ? `"${fromName}" <${fromEmail}>` : fromEmail;

  const d: Erklaerung = { name, email, bestellung, datum: datumLang(eingang), uhrzeit: uhrzeitVon(eingang) };

  // Erst das eigene Postfach: bestätigt werden darf nur, was wirklich angekommen ist.
  const angekommen = await sende(resendKey, { from, reply_to: email, to: businessEmail, ...betriebsMail(d, rueckzahlungBis(eingang)) });
  if (!angekommen) return fehler(502, 'Der Widerruf konnte nicht zugestellt werden');

  const bestaetigt = await sende(resendKey, { from, reply_to: businessEmail, to: email, ...kundenMail(d) });
  if (!bestaetigt) await sende(resendKey, { from, reply_to: email, to: businessEmail, ...nachholMail(d) });

  return json(200, { success: true, datum: d.datum, uhrzeit: d.uhrzeit, bestaetigt });
}
