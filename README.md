# TORMAT · The Jukebox Cave

Werkstatt-App für Kunden, Jukeboxen, Einsätze, Wissen und Messe-Kontakte. Das ist **Stufe 1**: alles, was ohne KI funktioniert. Die Datenbank ist schon für Stufe 2 vorbereitet (Fälle mit Fotos, Recherche, Meta-Brille).

Built by Frank G – Certified IBM AI Developer

---

## Was im Ordner ist

| Datei | Wofür |
|---|---|
| `index.html`, `css/`, `js/` | die App |
| `js/config.js` | **hier** kommen später deine Supabase-Daten rein |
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

Wenn du Dateien änderst, kommen sie beim nächsten Öffnen mit Internet automatisch aufs iPhone. Bei größeren Änderungen in `sw.js` die Zeile `VERSION` hochzählen (z. B. `tormat-v2`), dann wird der alte Zwischenspeicher aufgeräumt.

## Stufe 2 (kommt als Nächstes)

- **Fall mit Claude:** Fotos, Symptom und Messwerte, Claude bekommt Manual, Wiki und Reparaturgeschichte der Box, aber keine Kundendaten.
- **Recherche und Manual-Suche** in deinen Quellen, mit deiner Freigabe.
- **Meta-Brille** über ATELIER TO GO. Die Tabelle `photos` kennt schon die Quelle `glasses`.
- Dafür kommt ein **Cloudflare Worker** dazu, der den Claude-Schlüssel sicher hält. Der Schlüssel kommt nie in den Browser.
