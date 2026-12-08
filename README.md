# TORMAT · The Jukebox Cave

Werkstatt-App für Kunden, Jukeboxen, Einsätze, Wissen und Messe-Kontakte. **Stufe 1** läuft ohne KI. **Stufe 2** bringt Claude dazu: Fälle mit Fotos und Manual, Recherche fürs Wiki und Manual-Suche. Die Meta-Brille ist vorbereitet.

Built by Frank G – Certified IBM AI Developer

---

## Was im Ordner ist

| Datei | Wofür |
|---|---|
| `index.html`, `css/`, `js/` | die App |
| `js/config.js` | **hier** stehen deine Supabase-Daten und die Worker-Adresse (nicht im Update-Paket, damit nichts überschrieben wird) |
| `js/config.example.js` | Vorlage für `config.js` |
| `worker/worker.js` | Stufe 2: Cloudflare Worker, der den Claude-Schlüssel hält |
| `supabase/stufe2.sql` | Stufe 2: Tabelle für den Gesprächsverlauf |
| `sw.js`, `manifest.webmanifest`, `icons/` | damit die App auf dem iPhone wie eine echte App läuft und offline startet |
| `supabase/schema.sql` | legt die Datenbank an |
| `kunden-vorlage.csv` | Vorlage für den Import deiner Bestandskunden |

---

## Schritt 1: Auf GitHub hochladen (läuft sofort im Demo-Modus)

1. Auf GitHub ein neues Repository anlegen, z. B. `tormat`.
2. **Add file → Upload files** und den **Inhalt** dieses Ordners hineinziehen (nicht den Ordner selbst, `index.html` muss ganz oben liegen). Commit.
3. **Settings → Pages**: Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`, Save.
4. Nach ein bis zwei Minuten läuft die App unter `https://DEIN-NAME.github.io/tormat/`, noch mit erfundenen Demo-Daten.

Hinweis: GitHub Pages ist im Gratis-Plan nur für **öffentliche** Repositories verfügbar. Das ist hier unkritisch, weil im Code keine Geheimnisse stehen und deine Daten in Supabase liegen. Wenn du das Repository lieber privat hältst, geht dasselbe über Cloudflare Pages.

## Schritt 2: Supabase einrichten

Die Menünamen bei Supabase ändern sich ab und zu leicht, die Schritte bleiben gleich.

1. Auf supabase.com ein **neues Projekt** anlegen. Als Region **Central EU (Frankfurt)** wählen, damit die Daten in der EU liegen. Das Datenbank-Passwort in deinen Passwortmanager.
2. **SQL Editor → New query**: den ganzen Inhalt von `supabase/schema.sql` einfügen und **Run** drücken. Es sollte „Success“ erscheinen.
3. **Authentication → Users → Add user → Create new user**: deine E-Mail und ein Passwort, „Auto Confirm User“ einschalten.
4. **Authentication → Sign In / Providers → Email**: „Allow new users to sign up“ **ausschalten**. Dann kann sich niemand sonst ein Konto anlegen.
5. **Authentication → URL Configuration**: als Site URL deine GitHub-Pages-Adresse eintragen.
6. **Project Settings → API** (oder **API Keys**): die **Project URL** und den **anon** bzw. **publishable** Key kopieren.

## Schritt 3: App mit der Datenbank verbinden

1. Auf GitHub `js/config.js` öffnen und auf den Stift klicken.
2. `supabaseUrl` und `supabaseAnonKey` eintragen. Commit.
3. App neu laden, mit deiner E-Mail und deinem Passwort anmelden. Oben rechts steht dann „gespeichert“ statt „Demo“.

**Wichtig:** In `config.js` gehört nur der anon/publishable Key. Den **service_role** bzw. **secret** Key niemals dort eintragen, diese Datei ist öffentlich.

Wenn das Wissen aus dem LS2-Fall vom Dezember 2026 in deinem Wiki stehen soll: unter **Wissen** auf „LS2-Wissen übernehmen“ tippen.

## Schritt 4: Aufs iPhone

In Safari die Adresse öffnen, **Teilen → Zum Home-Bildschirm**. TORMAT startet dann im Vollbild wie eine App und öffnet sich nach dem ersten Start auch ohne Empfang.

## Schritt 5: Bestandskunden importieren

Unter **Kunden → CSV-Import** (oder unten über „Daten und Sicherung“).

- In Excel: **Speichern unter → CSV UTF-8**. Numbers: **Exportieren → CSV**.
- Erkannt werden Spalten wie Vorname, Nachname, Firma, Straße, PLZ, Ort, Telefon, E-Mail, Notiz, Marke, Modell, Seriennummer (auch auf Französisch und Englisch). Siehe `kunden-vorlage.csv`.
- Stehen Marke und Modell drin, wird die Jukebox gleich mit angelegt.
- Vor dem Import zeigt dir die App, was sie erkannt hat.

---

## So arbeitet die App

- **Offline zuerst.** Jede Änderung wird sofort auf dem Gerät gespeichert und dann an Supabase geschickt. Oben rechts siehst du den Stand: *gespeichert*, *3 offen*, *offline* oder *Fehler*. Der Messe-Modus funktioniert komplett ohne Empfang, abends geht alles von selbst raus.
- Fotos und PDFs hochladen braucht Internet.
- **Wahl-Codes:** Jeder Kunde bekommt einen Code wie bei der Jukebox, Buchstabe des Nachnamens plus Nummer (z. B. W3). Den Code kannst du direkt in die Suche tippen.
- **Messe-Tagesbericht:** Messe → „Tagesbericht als PDF“. Auf dem iPhone öffnet sich das Teilen-Menü (Mail, Dateien, AirDrop).
- **Dokument senden:** erzeugt einen Link, der nach 3, 7 oder 30 Tagen abläuft, mit fertigem Text zum Kopieren oder per Mail.
- **Sicherung:** „Daten und Sicherung → Sicherung herunterladen“ speichert alles als JSON. Ab und zu in deine Cloud legen.

## Datenschutz (RGPD)

- Die Daten liegen in deinem Supabase-Projekt in der EU. Jede Tabelle ist so geschützt, dass nur dein Login sie lesen und ändern kann (Row Level Security). Neue Konten sind abgeschaltet.
- Bei jedem Kunden stehen Datum und Quelle der Einwilligung. Messe-Kontakte lassen sich nur mit angehaktem Einverständnis speichern.
- Pro Kunde gibt es **Daten kopieren** (Auskunft) und **Kunde löschen** (mit allen Jukeboxen, Käufen, Einsätzen und Fotos).
- In Stufe 1 bekommt Claude keine deiner Daten zu sehen.
- Kein Rechtsrat: Für Verarbeitungsverzeichnis und Auftragsverarbeitung mit Supabase lohnt ein Blick auf die Seite der CNPD.

## Updates

Wenn du Dateien änderst, kommen sie beim nächsten Öffnen mit Internet automatisch aufs iPhone. Bei größeren Änderungen in `sw.js` die Zeile `VERSION` hochzählen (Stufe 2 steht schon auf `tormat-v2`), dann wird der alte Zwischenspeicher aufgeräumt.

## Update 3: Baujahr, Dubletten, Wiki-Ordnung

Deine Daten bleiben, wie sie sind. Die Datenbank bekommt nur ein neues Feld dazu.

1. **Supabase:** SQL Editor öffnen, den Inhalt von `supabase/update3.sql` einfügen und auf Run klicken. Das legt das Feld für das Baujahr an. Das Skript kannst du gefahrlos mehrmals ausführen.
2. **Cloudflare:** Im Worker auf Edit code klicken, den Inhalt durch `worker/worker.js` ersetzen und auf Deploy klicken. Neu sind „Wiki aufräumen“ und ein besserer Zwischenspeicher für Handbücher.
3. **GitHub:** Die Dateien aus dem Update-Ordner hochladen und die alten ersetzen. `js/config.js` ist nicht dabei, deine Zugangsdaten bleiben also unberührt.
4. **App neu laden.** Unten im Status sollte keine Warnung zum Baujahr stehen.
5. **Baujahr aus den Modellnamen holen:** Daten und Sicherung → „Baujahr aus Modellnamen“ → Vorschau. Zuerst eine Sicherung herunterladen. Danach kannst du jede Zeile einzeln abwählen und anschließend übernehmen. Wiki-Einträge und Dokumente ziehen in den neuen Ordner mit.

Falls du Schritt 1 vergisst, geht nichts verloren. Ein neues Baujahr bleibt dann im Modellnamen stehen, bis das Feld existiert.

**Was neu ist:**
- Eigenes Feld für das Baujahr. Es erscheint überall hinter dem Modell, zum Beispiel „Seeburg LS2 · 1967“. Unter Boxen lässt sich nach Baujahr sortieren.
- Beim CSV-Import werden doppelte Kunden erkannt, über E-Mail, Telefon, Name mit Ort oder Firma mit Ort. Du wählst „Überspringen“ oder „Nur leere Felder ergänzen“. Bestehende Werte werden nie überschrieben. Eine Spalte „Baujahr“ wird erkannt.
- Daten und Sicherung zeigt den belegten Speicher an. Ab 70 % kommt eine Warnung.
- Recherche speichert sofort als „ungeprüft“. „An der Box bestätigt“ macht einen Eintrag zu „geprüft“.
- Ab 5 Einträgen ordnet sich das Wiki eines Modells nach Thema, mit geprüften Einträgen zuerst. Ab 6 Einträgen gibt es eine Suche.
- Bei mehr als 8 Wiki-Einträgen bekommt Claude die 8 passendsten vollständig, von den übrigen nur die Titel. Das spart Tokens.
- „Aufräumen“: Claude schlägt vor, welche Einträge zusammengeführt werden können. Du entscheidest bei jedem Vorschlag selbst. Geprüft und ungeprüft werden nie gemischt, und es gibt „Rückgängig“.

## Stufe 2: Claude in der Werkstatt

Was dazukommt:

- **Fall mit Claude:** Am Einsatz einer Jukebox auf „Fall mit Claude starten“. Du schreibst Symptom, Messwerte und Fragen, schickst Fotos, und Claude antwortet Schritt für Schritt. Claude bekommt das ausgewählte Manual, das Wiki zum Modell, die Geschichte dieser Box und gelöste Fälle an gleichen Modellen. **Name und Adresse des Kunden gehen nie mit.**
- **Material steuern:** Oben im Fall wählst du, welche Dokumente mitgehen, und kannst Seiten eingrenzen (z. B. „8-17“). Das spart viel Geld. „Gründlich“ nimmt das stärkere Modell.
- **Vorlesen:** Jede Antwort hat einen Knopf „Vorlesen“, und du kannst automatisches Vorlesen einschalten. Diktieren geht über das Mikrofon der iPhone-Tastatur.
- **Fall abschließen:** Claude fasst Ursache und Lösung zusammen und schlägt einen Wiki-Eintrag vor. Du prüfst, änderst und speicherst.
- **Recherche:** In jedem Modell-Ordner unter Wissen. Claude sucht im Netz (auf Wunsch nur in deinen Quellen) und legt einen Entwurf an, den du als ungeprüft ins Wiki übernimmst.
- **Manual-Suche:** Ebenfalls im Modell-Ordner. Claude zeigt Treffer mit Quelle, Variante und ob frei oder zu kaufen. Nur freie PDFs lassen sich mit „Übernehmen“ direkt in den Ordner laden, alles andere öffnest du selbst.

### Einrichten

1. **Supabase:** Im SQL Editor `supabase/stufe2.sql` ausführen (neue Tabelle für den Gesprächsverlauf).
2. **Anthropic:** Auf console.anthropic.com einen **API Key** anlegen und Guthaben aufladen. Unter Limits ein **monatliches Ausgabenlimit** setzen, dann gibt es keine Überraschungen.
3. **Cloudflare:** Workers & Pages → Create → Worker (Vorlage „Hello World“), Name z. B. `tormat-claude`, Deploy. Dann **Edit code**, alles durch den Inhalt von `worker/worker.js` ersetzen, Deploy.
4. Im Worker unter **Settings → Variables and Secrets** eintragen:
   - `ANTHROPIC_API_KEY` als **Secret**
   - `SUPABASE_URL` und `SUPABASE_ANON_KEY` (dieselben Werte wie in `config.js`)
   - `OWNER_EMAIL`: deine Login-E-Mail, nur dieses Konto darf Claude nutzen
   - `ALLOWED_ORIGIN`: deine GitHub-Pages-Adresse ohne Pfad, z. B. `https://deinname.github.io`
   - optional `MODEL` (Standard `claude-sonnet-5-5`) und `MODEL_DEEP` (Standard `claude-opus-5-5`)
5. **App:** In deiner `js/config.js` die Zeile `workerUrl: 'https://tormat-claude.DEIN-NAME.workers.dev',` ergänzen. Deine übrigen Einträge bleiben, wie sie sind (siehe `js/config.example.js`).
6. **Testen:** Unten auf „Daten und Sicherung“ → Claude → „Verbindung testen“.

### Kosten im Blick

- Abgerechnet wird nach Verbrauch über dein Anthropic-Konto, getrennt von einem Claude-Abo.
- Teuer ist vor allem das Manual: Jede Seite zählt laut Anthropic etwa 1.500 bis 3.000 Text-Tokens plus bis zu rund 1.600 Bild-Tokens. Folgefragen im selben Fall sind durch Zwischenspeicherung deutlich günstiger, solange du das Material nicht änderst.
- Websuche kostet laut Anthropic zusätzlich 10 Dollar pro 1.000 Suchen. Eine Recherche nutzt höchstens 5 Suchen, eine Manual-Suche höchstens 6.
- Tipp: Für den Anfang nur die passenden Seiten eines Manuals mitgeben und „Gründlich“ nur für harte Fälle.

### Für ATELIER TO GO (Meta-Brille)

Die Brille kann zwei Wege nutzen, beide mit demselben Supabase-Login wie TORMAT:

1. **Nur Fotos liefern (einfach):** Foto in den Bucket `files` unter `<user-id>/photos/<uuid>.jpg` hochladen und eine Zeile in `photos` anlegen mit `machine_id`, `job_id` des offenen Falls und `source: 'glasses'`. TORMAT zeigt das Foto im offenen Fall automatisch als „Brille“ an und schickt es mit der nächsten Nachricht mit.
2. **Freihändig mit Claude sprechen:** `POST {workerUrl}/case` mit `Authorization: Bearer <access_token>` und dem Body `{ deep, context, docs, messages: [{ role, text, images: [signierte https-URLs] }] }`. Die Antwort kommt als Stream (Server-Sent Events, `text_delta`) und kann direkt vorgelesen werden. Danach beide Nachrichten in `case_messages` speichern, damit TORMAT den Verlauf kennt.
