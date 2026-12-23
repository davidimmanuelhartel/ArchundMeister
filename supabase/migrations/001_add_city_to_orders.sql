-- Migration 001: Ort (city) als eigene Spalte in "orders", plus Korrektur der Altbestellungen
--
-- Ausfuehren im Neon SQL Editor: https://console.neon.tech
-- Am besten VOR dem Deploy. Laeuft sie spaeter, ist nichts verloren: api/order.ts legt die
-- Spalte beim ersten INSERT selbst an (Postgres-Fehler 42703), damit keine Bestellung
-- abreisst. Den Schritt 3 unten holt dieser Notnagel aber NICHT nach.
--
-- Hintergrund: Das Checkout-Feld mit dem Platzhalter "ORT" schrieb seinen Wert nach
-- house_number. Ein eigenes Feld fuer die Hausnummer gab es gar nicht. In jeder Zeile von
-- vor dem Fix steht deshalb der Ortsname in house_number, und die Hausnummer wurde nie
-- erhoben. Die Mails rendern die Adresse als "street house_number" / "postcode country":
-- herausgekommen ist z. B. "Buchenstrasse Dresden / 01097 Deutschland".

-- ---------------------------------------------------------------------------
-- Schritt 1: ansehen, was da ist. Einzeln ausfuehren und das Ergebnis lesen,
-- bevor Schritt 3 laeuft. Kommen 0 Zeilen zurueck, ist Schritt 3 ein Leerlauf.
-- ---------------------------------------------------------------------------
SELECT reference, created_at, street, house_number, postcode, country
  FROM orders
 ORDER BY created_at;

-- ---------------------------------------------------------------------------
-- Schritt 2: Spalte anlegen. Bewusst ohne NOT NULL, weil die Altzeilen noch
-- keinen Ort haben. Mehrfaches Ausfuehren schadet nicht.
-- ---------------------------------------------------------------------------
ALTER TABLE orders ADD COLUMN IF NOT EXISTS city TEXT;

-- ---------------------------------------------------------------------------
-- Schritt 3: Altbestellungen korrigieren. Der Ort wandert aus house_number in
-- city. Kein Wert geht dabei verloren: house_number enthielt den Ort und sonst
-- nichts. Die echte Hausnummer existiert in der Datenbank nirgends und laesst
-- sich nicht errechnen -- bei vielen Bestellungen steht sie mit in street, weil
-- es kein eigenes Feld gab und Kunden "Buchenstrasse 20" in ein Feld tippen.
--
-- house_number wird deshalb auf '' gesetzt statt auf einen erfundenen Wert.
-- '' statt NULL, weil die Spalte in schema-neon.sql NOT NULL ist.
--
-- WHERE city IS NULL trifft genau die Zeilen von vor dem Fix: alles, was
-- danach eingeht, bringt einen Ort mit. Mehrfaches Ausfuehren aendert nichts.
-- RETURNING zeigt jede geaenderte Zeile, zum Mitlesen und Abgleichen.
-- ---------------------------------------------------------------------------
UPDATE orders
   SET city = house_number,
       house_number = ''
 WHERE city IS NULL
   AND house_number <> ''
RETURNING reference, street, house_number AS hausnummer_neu, postcode, city AS ort_neu;

-- ---------------------------------------------------------------------------
-- Schritt 4 (optional, erst wenn Schritt 1 keine Zeile ohne Ort mehr zeigt):
-- die Spalte hart setzen, dann entspricht die Tabelle wieder
-- supabase/schema-neon.sql.
--   ALTER TABLE orders ALTER COLUMN city SET NOT NULL;
--
-- Die Hausnummer jeder korrigierten Altbestellung muss beim Kunden erfragt und
-- von Hand nachgetragen werden:
--   UPDATE orders SET house_number = '<nachgefragte Hausnummer>'
--    WHERE reference = 'AM-2026-XXXXX';
-- ---------------------------------------------------------------------------
