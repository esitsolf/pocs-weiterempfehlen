---
name: weiterempfehlen-widget
description: Erstellt oder ändert ein Weiterempfehlen-Widget (Teilen-Bereich) für eine Pioneers-of-Change-Seite. Liefert einen kurzen, geprüften Block zum Einfügen in ein Elementor-HTML-Widget; die Website braucht das Plugin „POCS Weiterempfehlen“. Nutzen bei „Weiterempfehlen-Widget für …“, „Empfehlen-Widget“, „Teilen-Buttons“, „Share-Bereich“, „Weiterempfehlen-Sektion“, „Widget-Text ändern“, „Story-Bild ins Widget“.
---

# Weiterempfehlen-Widget (Block für das Plugin)

Skill-Version 2.0.1 · Block-Format v1 · Quelle: github.com/esitsolf/pocs-weiterempfehlen (Ordner `skill/`)

Besucher:innen empfehlen eine Seite mit einem Klick weiter (Mail, Messenger, Social Media, Link kopieren), und Matomo zählt es. Das Plugin „POCS Weiterempfehlen“ liefert Aussehen, Buttons, feste Texte und Tracking. Pro Seite braucht es nur einen kurzen Block mit den Einstellungen. Du schreibst die Texte, prüfst den Block mit dem Script und gibst ihn fertig zum Einfügen heraus.

**Dateien**
- `references/block-format.md`: alle Felder, Grenzen, Kodierung, Meldungen des Widgets, Abnahme-Check. Vor dem ersten Block lesen.
- `scripts/check-block.py`: prüft und kodiert den Block. **Jeder Block, den du herausgibst, kommt aus diesem Script.**

**Gilt nicht für** die bestehenden Widgets mit altem Code (Be.Come 2027, Wandkalender 2027, Klassen `poc-…`). Die bleiben unverändert; bei Fragen dazu an Florent verweisen.

## Ablauf

### 1. Klären (eine Frage pro Antwort)
**Nur fragen, was sich nicht aus der URL oder der Seite ablesen lässt.** Website, Domain und Matomo-Site ergeben sich aus der URL. Nicht fragen, ob das Plugin installiert ist, und nicht danach suchen: darum kümmert sich Florent.
- URL der Seite, auf die das Widget kommt (sie ist auch der geteilte Link), nur wenn sie fehlt.
- Story-Bild für Instagram vorhanden? Wenn ja, die Bild-URL. Es ist optional (Details in `references/block-format.md`, Abschnitt Story-Bild).

### 2. Seite lesen und Texte vorschlagen
- Die Seite lesen (Inhalt, Zielgruppe, Ton). Den Pioneers-Kanon anwenden: Skill `kanon` laden, wenn verfügbar.
- Vorschlagen: `page` (Name für Matomo, z. B. „Be.Come 2027“, kurz und eindeutig, nach dem Livegang nicht mehr ändern), `title`, `lead`, `message`, `subject`, `mastodon`, `bluesky`, `hashtags`.
- Texte je Kanal:
  - `message` (Messenger und Mail, 1:1): persönlich aus Sicht der teilenden Person („Ich hab an dich gedacht …“), endet mit einer kurzen Hinführung zum Link („Hier kannst du sie dir ansehen:“). **Kein Link im Text**: der Link aus `url` kommt automatisch ans Ende.
  - `mastodon` und `bluesky` (alle Follower): offener formulieren („Vielleicht für dich?“), ohne Absender, ohne Link, ohne Hashtags im Text. Hashtags nur in `hashtags`, ohne #, CamelCase (`PioneersOfChange`).
  - `title` und `lead`: Überschrift und Einleitung des Widgets auf der Seite.
- Keine Ausrufezeichen, kein „inspirierend“, keine Dreierlisten, deutsche Anführungszeichen „…“.
- Optional `headingLevel` (`h2`, `h3`, `h4`): passend zu den Überschriften der Seite, Standard `h2`.

### 3. Freigabe
Die Person, die das Widget anlegt, gibt die Texte frei. Erst danach den Block bauen.

### 4. Block bauen und prüfen
1. Die Felder als JSON-Datei in normalem UTF-8 schreiben (Umlaute und Emojis direkt, `v` darf fehlen).
2. `python3 scripts/check-block.py felder.json > block.html` ausführen.
3. `FEHLER` beheben und neu ausführen. `HINWEIS` (z. B. Text zu lang, Stil) mit der Person klären oder beheben.
4. Den Inhalt von `block.html` **unverändert** in einem Codeblock herausgeben. Nichts von Hand nachbessern: die `\u00FC`-Folgen sind Absicht, sie schützen Umlaute und Emojis vor WordPress.

5. Unter dem Block kurz: wohin er kommt (Schritt 5) und, immer als letzte Zeile: *Pro Website braucht Matomo einmal das Ziel „Weiterempfehlung“. Falls es fehlt, sag Bescheid, dann bekommst du die Anleitung.*

Ohne Script-Ausführung (keine Code-Umgebung): sagen, dass der Block ungeprüft ist, alle Regeln aus `references/block-format.md` von Hand anwenden und die Person bitten, das Widget eingeloggt zu prüfen.

### 5. Einbauen (macht die Person)
- In Elementor an der vereinbarten Stelle (Kursseiten: nach den Preisen oder vor den FAQ) ein **HTML-Widget** einfügen, den Block hineinkopieren, speichern.
- Das Widget erscheint schon im Elementor-Editor. Eingeloggt zeigt es Fehler und Hinweise direkt über dem Widget; Besucher:innen sehen bei einem Fehler gar nichts.
- Im Editor wird nichts gezählt. Zum Testen die Seite (Vorschau oder live) öffnen und einen Kanal anklicken.
- Nur ein Weiterempfehlen-Widget pro Seite.

### 6. Matomo-Ziel (einmal pro Website)
Nicht danach fragen: der Hinweis steht in der letzten Zeile der Übergabe (Schritt 4). Nur wenn die Person sagt, dass das Ziel fehlt, die Anleitung aus `references/block-format.md` geben (Ziel „Weiterempfehlung“, Ereigniskategorie ist genau `Weiterempfehlen`, einmal pro Besuch). Welche Seite empfohlen wurde, steht in der Ereignisaktion (`page`).

### 7. Abschluss
Abnahme-Check aus `references/block-format.md` durchgehen (Handytest mit WhatsApp und Instagram-Story).

## Ändern
Die Person fügt den bisherigen Block ein und beschreibt die Änderung. Dann:
1. `python3 scripts/check-block.py --block alt.html` zeigt die aktuellen Werte und Meldungen.
2. Felder anpassen, neue JSON-Datei, Schritt 4 wie oben. `page` nicht ändern, sonst trennen sich die Zahlen in Matomo.
3. Den neuen Block vollständig herausgeben; er ersetzt den alten im HTML-Widget.

## Nicht tun
- Keine Links im Text von `message`, `mastodon`, `bluesky` (der Link kommt aus `url`).
- Keine UTM-Parameter an `url`, keine Kurzlinks.
- Kein zweites Widget auf derselben Seite, kein altes `poc-`-Widget als Vorlage.
- Keine Blocks von Hand kodieren oder nach dem Script verändern.
- Nichts live speichern ohne Freigabe der zuständigen Person.
