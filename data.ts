
import { Product, FaqItem, WoodOption } from './types';

/**
 * Anteil des Kaufpreises, den der Kunde nach der Auftragsbestätigung anzahlt (User 1.1.2027), der Rest
 * ist bei der Lieferung fällig. Steht auch in AGB Paragraph 4, in der FAQ und in api/order.ts.
 */
export const ANZAHLUNG = 0.3;

/** Aufpreis für Eiche und Eiche schwarz gegenüber Fichte (Bett). */
export const EICHE_AUFPREIS = 200;

// Bilder je Holzart: gemacht (Hauptbild), Gestell, Detail der Lattenenden
const bettBilder = (holz: string) => ['gemacht', 'gestell', 'detail'].map((motiv) => `/images/echtholzbett_${holz}_${motiv}.jpg`);

export const BETT_HOLZARTEN: WoodOption[] = [
  { id: 'fichte', name: 'Fichte', note: 'geschliffen, unbehandelt', surcharge: 0, swatch: '/images/holz_fichte.jpg', images: bettBilder('fichte') },
  { id: 'eiche', name: 'Eiche', note: 'geölt', surcharge: EICHE_AUFPREIS, swatch: '/images/holz_eiche.jpg', images: bettBilder('eiche') },
  { id: 'eiche-schwarz', name: 'Eiche schwarz', note: 'gebeizt, geölt', surcharge: EICHE_AUFPREIS, swatch: '/images/holz_eiche-schwarz.jpg', images: bettBilder('eiche-schwarz') },
];

export const PRODUCTS: Product[] = [
  {
    id: 'bett-001',
    name: 'Echtholz Bett',
    price: 1699.00,
    priceNote: 'Preis ohne Matratze.',
    orderFacts: ['Massivholz, 22,5\u00a0cm hoch', 'Ohne Kopfteil und Matratze'],
    tagline: 'Schlafende Architektur.',
    // Der erste Absatz steht auch in der Meta-Beschreibung und im Produkt-Schema (seo.ts)
    description: 'Ein Massivholzbett aus deutscher Fichte oder Eiche, von Hand gebaut in Dresden.\n\nDrei Paar Doppelwangen tragen es, gefügt mit Holzverbindungen ohne Metall.',
    material: 'Massivholz: Fichte geschliffen und unbehandelt, Eiche geölt, Eiche schwarz gebeizt und geölt.',
    // geschützte Leerzeichen (\u00a0): Zahl und Einheit bleiben zusammen, umgebrochen wird nur nach einem Komma
    dimensions: 'B:\u00a0140, 160 oder 180\u00a0cm, L:\u00a0200\u00a0cm, H:\u00a022,5\u00a0cm',
    sustainability: 'FSC-zertifiziertes Holz aus deutscher Forstwirtschaft.',
    features: ['Massivholz: Fichte, Eiche oder Eiche schwarz', 'Holzverbindungen ohne Schrauben', '21 Latten hochkant auf drei Längsholmen', 'Ohne Kopfteil', 'Von Hand gebaut in Dresden', 'FSC-zertifiziertes Holz'],
    care: 'Stauben Sie das Holz trocken ab. Bei Flecken wischen Sie mit einem leicht feuchten Tuch darüber und reiben die Stelle gleich trocken. Verwenden Sie keine Mikrofasertücher, Scheuermittel oder scharfen Reiniger. Unbehandelte Fichte nimmt Feuchtigkeit schnell auf: Wischen Sie verschüttete Flüssigkeit sofort weg. Stellen Sie das Bett nicht direkt an die Heizung oder in pralle Sonne, damit das Holz gleichmäßig arbeitet.',
    woodOptions: BETT_HOLZARTEN,
    // vorausgewählt ist 180, in dieser Breite sind alle Produktbilder gerendert
    widths: [140, 160, 180],
    // Alle Bilder (für Suchmaschinen und Vorschau); die Produktseite zeigt die Bilder der gewählten Holzart
    // und danach die Konstruktionszeichnungen
    images: [
      ...BETT_HOLZARTEN.flatMap((holz) => holz.images),
      '/images/echtholzbett_drawing_1.jpg',
      '/images/echtholzbett_drawing_2.jpg',
      '/images/echtholzbett_drawing_3.jpg',
      '/images/echtholzbett_drawing_4.jpg',
      '/images/echtholzbett_drawing_5.jpg'
    ]
  },
  {
    id: 'stuhl-002',
    name: 'Stuhl Minimal',
    price: 499.00,
    tagline: 'Reduktion auf das Wesentliche.',
    description: 'Schlichter, moderner Stuhl aus deutscher Eiche – langlebig, stabil und nachhaltig handgefertigt. Die Lehne ist ergonomisch geneigt, ohne die geometrische Strenge zu brechen.',
    material: 'Echtholz, deutsche Eiche / Esche.',
    dimensions: 'H: 90 cm, Sitzhöhe: 45 cm, B: 48 cm',
    sustainability: 'Lokale Fertigung, kurze Transportwege.',
    comingSoon: true,
    images: [
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1503602642458-2321114458c4?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1200&q=80'
    ]
  },
  {
    id: 'tisch-003',
    name: 'Kleiner Beistelltisch',
    price: 399.00,
    tagline: 'Der stille Begleiter.',
    description: 'Multifunktionaler Beistelltisch bzw. Nachttisch – gefertigt aus nachhaltiger deutscher Eiche. Passt sich durch seine schlichte Kubatur jedem Raum an.',
    material: 'Massive Eiche.',
    dimensions: 'B: 40 cm, T: 35 cm, H: 43 cm',
    sustainability: 'Restverwertung aus der Möbelproduktion (Zero Waste Ansatz).',
    comingSoon: true,
    images: [
      'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1604578762246-41134e37f9cc?auto=format&fit=crop&w=1200&q=80'
    ]
  }
];

/**
 * Haeufige Fragen. Bewusst faktisch gehalten – jede Antwort deckt sich mit den
 * Angaben in den Produktdaten und den Rechtstexten. Wird auf der Produktseite
 * ausgegeben und als FAQPage-Schema ausgeliefert.
 */
export const FAQ: FaqItem[] = [
  {
    question: 'Wie lange dauert die Fertigung?',
    answer:
      'Wir beginnen mit dem Bau erst nach Ihrer Bestellung. Die Fertigung dauert in der Regel 4 bis 6 Wochen ab Eingang der Anzahlung, danach verschicken wir Ihr Bett.',
  },
  {
    question: 'Muss ich alles vorher bezahlen?',
    answer:
      'Nein. Nach der Auftragsbestätigung zahlen Sie 30 % an, den Rest und die Versandkosten bei der Lieferung. Stornieren Sie vor Beginn der Fertigung, bekommen Sie die Anzahlung zurück.',
  },
  {
    question: 'Aus welchem Holz ist das Bett?',
    answer:
      'Zur Wahl stehen Fichte, Eiche und Eiche schwarz gebeizt. Fichte und Eiche stammen aus deutscher Forstwirtschaft und sind FSC-zertifiziert. Die Fichte bleibt geschliffen und unbehandelt, die Eiche ölen wir. Für Eiche schwarz beizen wir das Holz vorher. Was die Holzarten kosten, zeigt die Auswahl auf der Produktseite.',
  },
  {
    question: 'Gibt es Holzmuster?',
    answer:
      'Ja, kostenlos. Wählen Sie im Formular auf der Kontaktseite die Holzart und nennen Sie Ihre Adresse. Ist die Holzart gerade nicht vorrätig, melden wir uns.',
  },
  {
    question: 'Verwenden Sie Schrauben oder Metallbeschläge?',
    answer:
      'Nein. Wir fügen das Bett mit Holzverbindungen. Ein Schreiner kann es deshalb später reparieren.',
  },
  {
    question: 'Welche Maße sind möglich?',
    answer:
      'Das Bett gibt es in 140, 160 oder 180 cm Breite, jeweils 200 cm lang und 22,5 cm hoch. Andere Maße bauen wir als Sonderanfertigung nach Absprache.',
  },
  {
    question: 'Ist eine Matratze dabei?',
    answer:
      'Nein, der Preis gilt für das Bett allein. Eine Matratze in Ihrer Breite × 200\u00a0cm liegt direkt auf den Latten, einen Lattenrost brauchen Sie nicht. Zwischen den Latten liegen knapp 8\u00a0cm Luft. Manche Hersteller geben für ihre Garantie einen kleineren Abstand vor. Bitte prüfen Sie das bei Ihrer Matratze.',
  },
  {
    question: 'Gibt es ein Rückgaberecht?',
    answer:
      'Für unsere Standardprodukte haben Sie als Verbraucher ein gesetzliches Widerrufsrecht von 14 Tagen ab Erhalt der Ware; die Kosten der Rücksendung tragen Sie. Bei echten Sonderanfertigungen nach Ihren individuellen Vorgaben ist das Widerrufsrecht gesetzlich ausgeschlossen. Unabhängig davon können Sie jede Bestellung bis zum Beginn der Fertigung kostenfrei stornieren.',
  },
  {
    question: 'Wohin liefert Architekt & Meister?',
    answer:
      'Wir liefern nach Deutschland, in die EU und in die Schweiz. Die Versandkosten berechnen wir gesondert, sie kommen zum Preis hinzu.',
  },
  {
    question: 'Wer steckt hinter Architekt & Meister?',
    answer:
      'Niclas entwirft die Möbel als Architekt, Lukas baut sie als Schreinermeister in Dresden. Daher der Name: Architekt und Meister.',
  },
];

export const LEGAL_TEXTS = {
  imprint: {
    title: "Impressum",
    content: `
**Architekt & Meister**
Buchenstraße 20, 01097 Dresden, Deutschland

Telefon: +49 151 22807682
E-Mail: architektundmeister@gmail.com

Vertreten durch: Lukas Westphalen
Mitarbeiter für Kundenservice: Niclas Schlötke
Unternehmensform: Einzelunternehmen

**Haftung für Inhalte**
Die Inhalte unserer Website wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität übernehmen wir jedoch keine Gewähr.

**Urheberrecht**
Sämtliche Inhalte sind urheberrechtlich geschützt. Jede Nutzung bedarf unserer vorherigen schriftlichen Zustimmung.`
  },
  terms: {
    title: "AGB",
    content: `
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

Unabhängig vom Widerrufsrecht räumen wir Ihnen bei allen Bestellungen zusätzlich die Möglichkeit ein, bis zum Beginn der Fertigung jederzeit kostenfrei zu stornieren. Kontaktieren Sie uns hierfür unter architektundmeister@gmail.com.`
  },
  privacy: {
    title: "Datenschutz",
    content: `
**Datenschutzerklärung**

**Verantwortlicher**
Lukas Westphalen, Buchenstraße 20, 01097 Dresden, architektundmeister@gmail.com.

**Erhobene Daten**
Wir erheben nur Daten, die für die Vertragsabwicklung oder den technischen Betrieb der Website notwendig sind: bei Bestellungen Name, E-Mail-Adresse, Telefonnummer und Lieferadresse; beim Website-Besuch technisch bedingt die IP-Adresse.

**Hosting**
Diese Website wird bei Vercel Inc. gehostet. Beim Aufruf der Seite wird Ihre IP-Adresse technisch bedingt an Vercel übermittelt.

**Reichweitenmessung**
Wir zählen Seitenaufrufe mit Vercel Web Analytics, einem Dienst unseres Hosters Vercel Inc. Die Messung kommt ohne Cookies aus und legt nichts auf Ihrem Gerät ab. Vercel bildet aus Ihrer Anfrage einen Hashwert, der nach einem Tag verfällt und sich keiner Person zuordnen lässt. Wir sehen daraus, welche Seiten wie oft aufgerufen werden, von welcher Website Besucher kommen und aus welchem Land. Rechtsgrundlage ist unser berechtigtes Interesse an einer Reichweitenmessung ohne Personenbezug, Art. 6 Abs. 1 lit. f DSGVO.

**Schriftarten (Google Fonts)**
Wir binden Schriftarten von Google Fonts ein, die beim Laden der Seite von Servern der Google LLC geladen werden. Dabei wird Ihre IP-Adresse an Google übertragen.

**Bestellabwicklung**
Bei einer Bestellung werden Ihre Angaben (Name, E-Mail, Telefon, Lieferadresse, Bestelldetails) in einer Datenbank bei Neon gespeichert und die Bestellbestätigung per E-Mail über den Dienstleister Resend versendet.

**Anfragen über das Kontaktformular**
Wenn Sie das Formular auf der Seite Kontakt nutzen, senden wir Ihre Angaben (Anliegen, Name, E-Mail, auf Wunsch Telefon, Firma und Stückzahl, dazu Ihre Nachricht) per E-Mail über den Dienstleister Resend an unser Postfach. In einer Datenbank gespeichert werden sie nicht. Wir verarbeiten die Angaben, um Ihre Anfrage zu beantworten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, soweit die Anfrage einen Vertrag vorbereitet, sonst unser berechtigtes Interesse an der Beantwortung nach Art. 6 Abs. 1 lit. f DSGVO. Die Anfrage bleibt in unserem Postfach, bis sie erledigt ist und keine gesetzliche Aufbewahrungsfrist mehr entgegensteht.

**Widerruf über die Website**
Wenn Sie die Seite „Vertrag widerrufen“ nutzen, senden wir Ihre Angaben (Name, Bestellnummer oder Beschreibung der Bestellung, E-Mail-Adresse) mit dem Zeitpunkt des Eingangs per E-Mail über den Dienstleister Resend an unser Postfach und als Eingangsbestätigung an Sie. In einer Datenbank gespeichert werden sie nicht. Rechtsgrundlage sind unsere gesetzliche Pflicht aus § 356a BGB (Art. 6 Abs. 1 lit. c DSGVO) und die Rückabwicklung des Vertrags (Art. 6 Abs. 1 lit. b DSGVO). Die Erklärung bleibt in unserem Postfach, bis der Widerruf abgewickelt ist und keine gesetzliche Aufbewahrungsfrist mehr entgegensteht.

**Weitergabe**
Eine Weitergabe Ihrer Daten erfolgt nur an die oben genannten technischen Dienstleister sowie an Versanddienstleister zur Zustellung Ihrer Bestellung.

**Ihre Rechte**
Sie haben das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung Ihrer Daten sowie ein Beschwerderecht bei der zuständigen Datenschutzaufsichtsbehörde.`
  },
  withdrawal: {
    title: "Widerrufsbelehrung",
    content: `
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

(*) Unzutreffendes streichen.`
  },
  shipping: {
    title: "Versand & Retouren",
    content: `
**Versand**
Wir liefern nach Deutschland, in die EU und in die Schweiz. Die Versandkosten berechnen wir gesondert und nennen sie Ihnen mit der Auftragsbestätigung.

**Retouren**
Für unsere Standardprodukte (aktuell: das Modell „Echtholz Bett") steht Ihnen ein gesetzliches 14-tägiges Widerrufsrecht zu, siehe unsere Widerrufsbelehrung. Die unmittelbaren Kosten der Rücksendung tragen Sie als Kunde; da es sich um ein sperriges Möbelstück handelt, nehmen Sie hierfür bitte vorab Kontakt mit uns auf.

Für Sonderanfertigungen nach Ihren individuellen Vorgaben ist ein Widerrufsrecht gemäß § 312g Abs. 2 Nr. 1 BGB gesetzlich ausgeschlossen; hierauf weisen wir Sie in diesem Fall vor Vertragsschluss gesondert hin. Bei Mängeln oder Transportschäden gelten in jedem Fall die gesetzlichen Gewährleistungsrechte. Eine kostenfreie Stornierung ist bei allen Bestellungen bis zum Beginn der Fertigung möglich (siehe AGB §6).`
  }
};

/**
 * Textseiten, die Kaufentscheidungen beantworten statt zu verkaufen.
 *
 * Sie haengen bewusst NUR im Menue (User 15.12.2026: "nur ueber das Drop-down-Menue
 * zu erreichen ... ansonsten hindert es bei der Conversion"). Weder Startseite noch
 * Produktseite verlinken sie, damit der Weg zum Bett kurz bleibt. Gefunden werden
 * sollen sie ueber die Suche: jede Seite beantwortet eine Frage, die Menschen vor
 * dem Kauf eines Massivholzbetts tatsaechlich eingeben.
 *
 * Jede Zahl stammt aus 01_Produkte/Bett/PRODUKT.md. Nichts steht hier, was dort
 * unter "Offene Punkte" gefuehrt wird: der Lattenabstand und die Matratzenfrage
 * fehlen deshalb, ebenso ein Pflegeintervall fuer die geoelte Eiche.
 *
 * Aufbau wie LEGAL_TEXTS: Zeilen in **…** werden zu Zwischenueberschriften.
 * Verweise im Fliesstext: [Linktext](/pfad). Sie fuehren zur naechsten Frage, die sich
 * an der Stelle stellt, und sind die einzigen Links zwischen den Textseiten.
 */
export const WISSEN_TEXTS = {
  holzverbindungen: {
    title: 'Holzverbindungen statt Schrauben',
    menu: 'Holzverbindungen',
    lead: 'In unseren Möbeln steckt kein Metall. Die Teile halten sich gegenseitig, weil sie ineinandergreifen.',
    seoTitle: 'Holzverbindungen statt Schrauben | Architekt & Meister',
    seoDescription:
      'Warum in unseren Massivholzmöbeln kein Metall steckt: Holz arbeitet, eine Schraube macht das nicht mit. Was das für Haltbarkeit und Reparatur bedeutet.',
    content: `
**Was eine Holzverbindung ist**
Ein Zapfen am einen Teil, eine passende Öffnung am anderen. Beide sind so gearbeitet, dass sie sich verkeilen, wenn Last darauf kommt. Das Prinzip ist Jahrhunderte alt und trägt bis heute die Fachwerkhäuser in unserer Nachbarschaft.

**Warum kein Metall**
Holz arbeitet. Es nimmt Feuchtigkeit aus der Raumluft auf und gibt sie wieder ab, dabei ändert es sein Maß quer zur Faser. Eine Schraube macht diese Bewegung nicht mit. Über die Jahre weitet sich das Loch um sie herum, und die Verbindung bekommt Spiel. Eine Holzverbindung arbeitet dagegen mit dem Werkstoff, weil sie aus demselben besteht.

**Was das für eine Reparatur bedeutet**
Eine Holzverbindung lässt sich lösen. Ein Schreiner kann ein Teil herausnehmen, nacharbeiten und wieder einsetzen. Bei einem Beschlag, der in einer Spanplatte sitzt, geht das nicht mehr, sobald das Material um ihn herum ausgerissen ist. Wie unterschiedlich Fichte und Eiche altern, lesen Sie unter [Fichte oder Eiche](/wissen/fichte-oder-eiche).

**Am Bett**
Drei Paar Doppelwangen tragen drei Längsholme. Darauf liegen 21 Latten, hochkant gestellt, mit knapp acht Zentimetern Luft dazwischen. Kein Beschlag, keine Schraube. Am Bett gibt es deshalb auch nichts zum Nachziehen.`,
  },
  'bett-ohne-kopfteil': {
    title: 'Bett ohne Kopfteil: was dafür und dagegen spricht',
    menu: 'Bett ohne Kopfteil',
    lead: 'Das Echtholz Bett ist ein Bettgestell ohne Kopfteil, 22,5 Zentimeter hoch.',
    seoTitle: 'Bett ohne Kopfteil: Vorteile und Nachteile | Architekt & Meister',
    seoDescription:
      'Ein Bettgestell ohne Kopfteil braucht keine Wand und nur die Fläche der Matratze. Was dabei fehlt, wie hoch Sie liegen und welche Maße es gibt.',
    content: `
**Die Entwurfsentscheidung**
Ein Kopfteil zieht eine senkrechte Fläche in den Raum und teilt ihn. Ohne Kopfteil bleibt die Silhouette niedrig, und die Wand dahinter bleibt sichtbar. Das Bett liegt im Raum, statt ihn zu unterbrechen. Bei niedrigen Altbaufenstern und in kleinen Zimmern fällt der Unterschied am stärksten auf.

**Was Ihnen das praktisch bringt**
Das Bett braucht keine Wand. Sie können es frei stellen, mittig, quer oder vor ein Fenster. Beim Streichen schieben Sie es zur Seite, ohne ein Kopfteil um die Ecke zu bugsieren. Und es passt in Zimmer, in denen eine Dachschräge oder eine Heizung der Rückwand im Weg ist.

**Was Ihnen fehlen wird**
Zum Lesen im Bett fehlt die Lehne. Wer abends aufrecht sitzt, braucht Kissen oder stellt das Bett doch an eine Wand. Das sollten Sie wissen, bevor Sie bestellen.

**Wie hoch Sie liegen**
Die Matratze liegt direkt auf den Latten, deren Oberkante 22,5 Zentimeter hoch ist. Mit einer 16 Zentimeter dicken Matratze kommen Sie auf 38,5 Zentimeter, mit 20 Zentimetern auf 42,5 und mit 25 Zentimetern auf 47,5. Soll das Bett unter ein Fenster, messen Sie vorher die Höhe der Fensterbank.

**Wie viel Platz das Bett braucht**
Das Gestell ist so groß wie die Matratze: 200 Zentimeter lang und 140, 160 oder 180 Zentimeter breit. Ein Kopfteil käme zur Länge noch hinzu. Andere Maße bauen wir als [Sonderanfertigung](/kontakt?anliegen=sondermass).

**Was das Gestell trägt**
Drei Paar Doppelwangen tragen das Bett, ein Kopfteil braucht es dafür nicht. Wie die Teile ohne Metall zusammenhalten, steht unter [Holzverbindungen statt Schrauben](/wissen/holzverbindungen).`,
  },
  'fichte-oder-eiche': {
    title: 'Fichte oder Eiche',
    menu: 'Fichte oder Eiche',
    lead: 'Drei Hölzer stehen zur Wahl. Sie unterscheiden sich im Preis und darin, wie sie altern.',
    seoTitle: 'Fichte oder Eiche: welches Holz für Ihr Bett | Architekt & Meister',
    seoDescription:
      'Fichte geschliffen und unbehandelt, Eiche geölt oder schwarz gebeizt und geölt. Wie sich die drei Hölzer im Gebrauch, in der Pflege und im Preis unterscheiden.',
    content: `
**Fichte, geschliffen und unbehandelt**
Hell und weich. Wir schleifen sie und lassen sie dann in Ruhe, es kommt kein Öl und kein Lack darauf. Das Holz dunkelt mit den Jahren nach und bekommt Patina. Unbehandelte Fichte nimmt Feuchtigkeit schnell auf, deshalb gehört verschüttete Flüssigkeit sofort weggewischt. Wer Gebrauchsspuren als Teil des Möbels sieht, trifft mit Fichte die passende Wahl.

**Eiche, geölt**
Härter und schwerer, mit deutlich sichtbarer Maserung. Das Öl zieht ins Holz ein und lässt die Oberfläche offenporig, anders als ein Lack, der einen Film darüberlegt. Eiche verzeiht mehr als Fichte.

**Eiche schwarz gebeizt**
Dieselbe Eiche, dunkel gebeizt und anschließend geölt. Die Maserung bleibt sichtbar, der Ton wird fast schwarz. In hellen Räumen setzt das Bett damit eine klare Kante.

**Herkunft und Preis**
Fichte und Eiche stammen aus deutscher Forstwirtschaft und sind FSC-zertifiziert. Das Bett kostet ab 1.699 Euro in Fichte. Eiche und Eiche schwarz gebeizt kosten je 200 Euro mehr, die [Versandkosten](/versand) kommen hinzu.

**Holz ansehen**
Wir schicken Ihnen [kostenlose Holzmuster](/kontakt?anliegen=muster). Ist eine Holzart gerade nicht vorrätig, melden wir uns.`,
  },
  'massivholz-aus-dresden': {
    title: 'Massivholzmöbel aus Dresden',
    menu: 'Werkstatt in Dresden',
    lead: 'Architekt & Meister ist eine Werkstatt in Dresden. Hinter dem Namen stehen zwei Personen.',
    seoTitle: 'Massivholzmöbel aus Dresden | Architekt & Meister',
    seoDescription:
      'Werkstatt in der Buchenstraße 20 in Dresden: Ein Architekt entwirft die Möbel, ein Schreinermeister baut sie. Auf Bestellung, in der Regel in 4 bis 6 Wochen.',
    content: `
**Wer die Möbel macht**
Niclas entwirft sie als Architekt. Lukas baut sie als Schreinermeister. Daher der Name. Der Entwurf kommt vor der Fertigung, nicht umgekehrt, und das ist der Grund, warum die Möbel aussehen, wie sie aussehen.

**Wo wir arbeiten**
Das Atelier liegt in der Buchenstraße 20 in 01097 Dresden, in der Neustadt. Sie können vorbeikommen und das Holz anfassen, bevor Sie sich entscheiden. Wenn Ihnen das zu weit ist, beraten wir Sie digital.

**Wie ein Möbel entsteht**
Wir bauen nichts auf Vorrat und beginnen erst nach Ihrer Bestellung. Die Fertigung dauert in der Regel vier bis sechs Wochen ab Eingang der Anzahlung. Danach geht Ihr Möbel in den Versand. Die Teile fügen wir mit [Holzverbindungen ohne Schrauben](/wissen/holzverbindungen). Bis die Fertigung beginnt, können Sie kostenfrei stornieren.

**Wohin wir liefern**
Nach Deutschland, in die Europäische Union und in die Schweiz, siehe [Versand und Retouren](/versand). Andere Maße und Sonderanfertigungen [besprechen wir vorher mit Ihnen](/kontakt?anliegen=sondermass).`,
  },
} as const;

/**
 * Faktenseite (/fakten): die belegten Angaben zum Betrieb an einem Ort, fuer Menschen
 * und fuer Antwortmaschinen. Jede Zeile steht so auch auf einer anderen Seite; Preis,
 * Masse und Material kommen direkt aus PRODUCTS, damit sie nicht auseinanderlaufen.
 * Nur Vornamen (User 28.12.2026), der volle Name steht im Impressum. Keine Rechtsform.
 *
 * FAKTEN_STAND von Hand setzen, wenn jemand die Angaben geprueft hat. Bewusst nicht das
 * Datum des Builds: das wuerde eine Pruefung behaupten, die es nicht gab.
 */
export const FAKTEN_STAND = '2027-01-02';

const BETT = PRODUCTS[0];

export const FAKTEN = {
  title: 'Zahlen und Fakten',
  lead: 'Architekt & Meister ist eine Möbelmanufaktur in Dresden. Ein Architekt entwirft die Möbel, ein Schreinermeister baut sie.',
  gruppen: [
    {
      titel: 'Unternehmen',
      zeilen: [
        ['Name', 'Architekt & Meister, ausgeschrieben Architekt und Meister'],
        ['Entwurf', 'Niclas, Architekt'],
        ['Fertigung', 'Lukas, Schreinermeister mit zehn Jahren Erfahrung im Handwerk'],
        ['Atelier', 'Buchenstraße 20, 01097 Dresden. [Mehr zur Werkstatt](/wissen/massivholz-aus-dresden)'],
        ['Anbieter', '[Impressum](/impressum)'],
      ],
    },
    {
      titel: 'Möbel',
      zeilen: [
        ['Bett', `[${BETT.name}](/product/${BETT.id}), ab ${BETT.price.toLocaleString('de-DE')} € zuzüglich Versandkosten, ohne Matratze`],
        ['Maße', BETT.dimensions],
        ['Material', `${BETT.material} [Fichte oder Eiche](/wissen/fichte-oder-eiche)`],
        ['Herkunft', BETT.sustainability],
        ['Bauweise', '[Holzverbindungen ohne Schrauben](/wissen/holzverbindungen), [ohne Kopfteil](/wissen/bett-ohne-kopfteil)'],
        ['Andere Maße', 'Als [Sonderanfertigung](/kontakt?anliegen=sondermass) nach Absprache'],
        ['Holzmuster', '[Kostenlos](/kontakt?anliegen=muster). Ist eine Holzart gerade nicht vorrätig, melden wir uns.'],
      ],
    },
    {
      titel: 'Bestellung',
      zeilen: [
        ['Fertigung', 'Auf Bestellung, in der Regel 4 bis 6 Wochen ab Eingang der Anzahlung, danach Versand'],
        ['Zahlung', '30 % Anzahlung nach der Auftragsbestätigung, der Rest und die Versandkosten bei der Lieferung'],
        ['Lieferung', 'Deutschland, EU und Schweiz. [Versand und Retouren](/versand)'],
        ['Stornierung', 'Kostenfrei bis zum Beginn der Fertigung'],
        ['Widerruf', '14 Tage für Standardprodukte, die Kosten der Rücksendung tragen Sie. [Widerrufsbelehrung](/widerruf)'],
      ],
    },
    {
      titel: 'Kontakt',
      zeilen: [
        ['Telefon', '[+49 151 22807682](tel:+4915122807682)'],
        ['E-Mail', '[architektundmeister@gmail.com](mailto:architektundmeister@gmail.com)'],
        ['Anfrage', '[Kontaktformular](/kontakt), Antwort innerhalb von zwei Werktagen'],
      ],
    },
  ],
};

/**
 * HTML-Sitemap (/uebersicht), verlinkt in der Fusszeile. Grund: Das Menue steht erst nach
 * dem Oeffnen im HTML. Bis 28.12.2026 hatten sechs Seiten deshalb keinen einzigen Link,
 * den ein Crawler sehen konnte, und Google fuehrte neun Seiten als "Gefunden, zurzeit
 * nicht indexiert". Fehlt hier eine Route aus INDEXABLE_ROUTES, bricht der Build ab.
 */
export const UEBERSICHT: { titel: string; links: { name: string; pfad: string }[] }[] = [
  {
    titel: 'Möbel',
    links: [
      ...PRODUCTS.filter((p) => !p.comingSoon).map((p) => ({ name: p.name, pfad: `/product/${p.id}` })),
      { name: 'Kollektion', pfad: '/shop' },
    ],
  },
  {
    titel: 'Ratgeber',
    links: Object.entries(WISSEN_TEXTS).map(([slug, seite]) => ({ name: seite.title, pfad: `/wissen/${slug}` })),
  },
  {
    titel: 'Architekt & Meister',
    links: [
      { name: 'Startseite', pfad: '/' },
      { name: 'Kontakt und Beratung', pfad: '/kontakt' },
      { name: FAKTEN.title, pfad: '/fakten' },
    ],
  },
  {
    titel: 'Rechtliches',
    links: [
      { name: 'Versand und Retouren', pfad: '/versand' },
      { name: 'Vertrag widerrufen', pfad: '/vertrag-widerrufen' },
      { name: 'Widerrufsbelehrung', pfad: '/widerruf' },
      { name: 'Gesetzliche Gewährleistung', pfad: '/gewaehrleistung' },
      { name: 'AGB', pfad: '/agb' },
      { name: 'Datenschutz', pfad: '/datenschutz' },
      { name: 'Impressum', pfad: '/impressum' },
    ],
  },
];
