# Block-Format v1 – Referenz

## Aufbau
Der Block ist der ganze Inhalt eines Elementor-HTML-Widgets:

```html
<div class="pocw"><script type="application/json">
{ "v": 1, "url": "https://…", "page": "…", … }
</script></div>
```

Das Plugin „POCS Weiterempfehlen“ findet jeden `.pocw`-Block auf der Seite, prüft ihn und zeigt das Widget an. Die Gestaltung ist gegen Theme-CSS geschützt (Shadow DOM); im Block gibt es kein CSS und kein JavaScript.

## Felder

| Feld | Inhalt | Pflicht | Regeln |
|---|---|---|---|
| `v` | Version des Block-Formats | ja | immer `1` (das Script setzt es) |
| `url` | geteilter Link, normalerweise die Seite selbst | ja | vollständig mit `https://`, ohne UTM, kein Kurzlink |
| `page` | Name der Seite für Matomo (Ereignisaktion) | ja | kurz, eindeutig, nach dem Livegang nicht mehr ändern |
| `title` | Überschrift des Widgets, auch Titel im Teilen-Menü am Handy | ja | |
| `lead` | Einleitung unter der Überschrift | ja | |
| `message` | Text für Messenger und E-Mail | ja | ohne Link; der Link wird in einer neuen Zeile angehängt |
| `subject` | Betreff der E-Mail | ja | |
| `mastodon` | Text für Mastodon | ja | max. 500 Zeichen **inklusive** Link (zählt immer 23) und Hashtags |
| `bluesky` | Text für Bluesky | ja | max. 300 Zeichen inklusive Link (volle Länge) |
| `hashtags` | Liste von Wörtern ohne # | nein | nur Buchstaben, Ziffern, `_`; CamelCase. Werden bei Mastodon angehängt |
| `storyImage` | URL des Story-Bilds für Instagram | nein | gleiche Domain wie die Seite (siehe unten) |
| `headingLevel` | Überschriftenebene | nein | `h2` (Standard), `h3` oder `h4`; Zwischentitel eine Ebene tiefer |

Fest im Plugin (nicht im Block): Kanäle und Reihenfolge, Button-Beschriftungen, Zwischentitel („Einem Menschen schicken, an den du denkst“, „Auf Social Media teilen“), Pop-up-Texte, Dankeszeile, Farben, Icons, Tracking.

Was wohin geht:
- E-Mail: Betreff `subject`, Text `message` + Link.
- WhatsApp, Signal, Threema, Telegram, Teilen-Menü am Handy: `message` + Link.
- Mastodon: `mastodon` + Link + Hashtags. Bluesky: `bluesky` + Link.
- Facebook und LinkedIn: nur der Link; Titel, Text und Bild kommen aus den og-Tags der Seite.
- Instagram: Pop-up, kopiert den Link für den Link-Sticker; mit Story-Bild zusätzlich „Bild teilen“ (Handy) bzw. „Bild herunterladen“.
- Link kopieren: nur der Link.

## Kodierung
- Der Block enthält nur ASCII. Umlaute, Emojis, typografische Zeichen sowie `<`, `>` und `&` stehen als JSON-Escape (`\u00FC` für ü, Emojis als zwei Folgen). Sonst können WordPress (wptexturize) oder ein Plugin den Block beim Speichern verändern.
- Das Script `check-block.py` erledigt das. Nie von Hand kodieren, nie den Script-Ausgang nachbearbeiten.
- Ein gerades Anführungszeichen `"` im Text würde den Block ungültig machen; das Script schützt es. Im Deutschen ohnehin „…“ verwenden.

## Story-Bild (optional)
- JPG, 1080 × 1920 px, unter 300 KB, Dateiname ohne Umlaute und Leerzeichen. Unteres Drittel frei lassen (dort kommt der Link-Sticker hin). Text offen formulieren („Vielleicht für dich?“).
- In die **Mediathek derselben Website** laden wie die Seite mit dem Widget (sonst darf der Browser es nicht laden), Datei-URL kopieren, in `storyImage` eintragen.
- Nachträglich: alten Block plus Bild-URL an Claude geben, neuen Block einsetzen.
- Gestaltung in Canva ist möglich, aber optional: eine bestehende Pioneers-Story als Grundlage nehmen und deutlich variieren (Farbe, Bild), Export JPG Qualität 75.
- Ohne Story-Bild kopiert der Instagram-Button nur den Link und erklärt den Link-Sticker.

## Link-Vorschau (Voraussetzung für die Seite)
Facebook, LinkedIn und die Messenger zeigen Titel, Text und Bild aus den og-Tags der Seite (Yoast, Reiter Social):
- Vorschaubild 1200 × 630 px, JPG, unter 300 KB, Dateiname nur a–z, 0–9 und Bindestriche. WhatsApp zeigt größere Bilder oft nicht.
- Nach Änderungen im Facebook Sharing Debugger „Scrape Again“ (leert auch den WhatsApp-Cache).

## Meldungen im Widget
Nur eingeloggte Personen mit Bearbeitungsrechten sehen Meldungen, direkt über dem Widget (auch im Elementor-Editor):
- **Fehler** (z. B. ungültiges JSON, Pflichtfeld fehlt, `url` ohne https): das Widget wird nicht angezeigt; Besucher:innen sehen nichts.
- **Hinweis** (z. B. Text zu lang, unbekanntes Feld, ungültiger Hashtag, Story-Bild auf anderer Domain, falsches `headingLevel`): das Widget funktioniert. Ungültige optionale Angaben werden ignoriert; ein zu langer Text wird trotzdem übergeben, Mastodon oder Bluesky lehnen ihn dann aber ab oder kürzen ihn.
- „Dieser Block nutzt Format X, das Plugin kennt nur Format 1“: das Plugin auf der Website ist zu alt (aktualisiert sich normalerweise selbst; sonst Florent fragen).

Das Script gibt dieselben Meldungen aus (`FEHLER:` / `HINWEIS:`), dazu Stil-Hinweise nach dem Pioneers-Kanon.

## Tracking (Matomo)
Automatisch durch das Plugin, nicht im Editor, Doppelklicks innerhalb 1,5 s nur einmal:
- Kategorie `Weiterempfehlen` (zählt fürs Ziel), Aktion = `page`, Name = Kanal: E-Mail, WhatsApp, Threema, Telegram, Facebook, LinkedIn, Bluesky (Klick), Signal (kopiert), Mastodon (nach Absenden mit gültigem Server), Instagram (Link kopiert), Instagram Story (Bild geteilt / Bild geladen), Teilen-Menü (Handy) (nach erfolgreichem Teilen), Link kopiert. Kopieren wird erst nach Erfolg gezählt.
- Kategorie `Weiterempfehlen Info` (zählt nicht fürs Ziel): Pop-up geöffnet (Mastodon, Instagram), Signal (installieren).

Matomo-Sites (die ID steht auch im Quelltext jeder Seite): pioneersofchange.org = 1, kalender.pioneersofchange.org = 7, pay.pioneersofchange.org = 10.

**Ziel anlegen (einmal pro Matomo-Site):** Administration › Messgrößen › Ziele › „Ein neues Ziel definieren“: Name „Weiterempfehlung“, „Ein Ereignis auslösen“, Ereigniskategorie **ist genau** `Weiterempfehlen`, einmal pro Besuch. Vorher prüfen, ob es schon existiert. Prüfen: Besucher › Besucher-Log zeigt Ereignis und Zielerreichung sofort; Berichte kommen zeitversetzt.

## Abnahme-Check vor dem Livegang
1. Eingeloggt: keine Fehler- oder Hinweis-Meldung über dem Widget.
2. Am Handy jeden wichtigen Kanal einmal: WhatsApp, Signal, Telegram, E-Mail, Teilen-Menü, Instagram (mit Story-Bild: Bild teilen).
3. Umlaute und Emojis kommen in WhatsApp und Mail richtig an.
4. Link-Vorschau mit Bild in WhatsApp (sonst og-Tags prüfen).
5. Nur ein Teilen-Bereich auf der Seite (keine zweite Share-Leiste, z. B. von einem Theme- oder Social-Plugin).
6. Ein Testklick erscheint im Matomo-Besucher-Log als Ereignis `Weiterempfehlen` / `page` / Kanal, mit Zielerreichung.
