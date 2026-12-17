# Weiterempfehlen-Widget – Anleitung fürs Team

Ein Teilen-Bereich für eine Seite: Besucher:innen empfehlen sie per Mail, Messenger oder Social Media weiter, und Matomo zählt es. Du brauchst dafür nur Claude und Elementor.

## Voraussetzung
Auf der Website ist das Plugin **POCS Weiterempfehlen** installiert (Florent fragen, wenn du unsicher bist). Es aktualisiert sich selbst.

## So startest du es
Es gibt keinen Befehl. Einfach in Claude schreiben: „Mach mir ein Weiterempfehlen-Widget für https://…“. Falls Claude den Skill nicht von selbst nimmt: „Nutze den Skill weiterempfehlen-widget“.

## Neues Widget in 5 Schritten
1. **Claude fragen:** „Mach mir ein Weiterempfehlen-Widget für https://…“ (die Seite, auf die es kommt). Wenn du ein Story-Bild für Instagram hast, die Bild-URL gleich mitgeben.
2. **Texte prüfen:** Claude liest die Seite und schlägt Texte vor (Überschrift, Einleitung, Nachricht für Messenger und Mail, Mastodon, Bluesky, Hashtags). Ändern lassen, bis sie passen, dann freigeben. Du bist für die Texte verantwortlich.
3. **Block kopieren:** Claude gibt einen kurzen Block aus, der mit `<div class="pocw">` beginnt. Ganz kopieren und nichts daran ändern (die Zeichenfolgen wie `\u00FC` sind Absicht, sie schützen Umlaute und Emojis).
4. **Einfügen:** In Elementor an der passenden Stelle ein **HTML-Widget** einfügen, den Block hineinkopieren, speichern. Das Widget erscheint schon im Editor.
5. **Prüfen:** Eingeloggt siehst du Fehler oder Hinweise direkt über dem Widget (Besucher:innen sehen sie nie). Dann am Handy testen: WhatsApp, Mail, Instagram.

Nur ein Weiterempfehlen-Widget pro Seite.

## Etwas ändern
Den bisherigen Block aus dem HTML-Widget kopieren, Claude geben und sagen, was sich ändern soll („Einleitung kürzer“, „Story-Bild dazu“). Den neuen Block komplett gegen den alten tauschen. Den Seitennamen für Matomo nicht ändern lassen.

## Story-Bild für Instagram (optional)
- JPG, 1080 × 1920 px, unter 300 KB, Dateiname ohne Umlaute. Unteres Drittel frei lassen (für den Link-Sticker).
- In die **Mediathek derselben Website** laden, auf der das Widget steht, und die Datei-URL kopieren.
- Die URL Claude geben, zusammen mit dem bisherigen Block, und den neuen Block einsetzen.
- Ohne Story-Bild kopiert der Instagram-Button nur den Link. Das funktioniert auch.

## Wenn etwas nicht klappt
| Du siehst | Was tun |
|---|---|
| Rote Meldung über dem Widget | Meldung an Claude geben, neuen Block holen. Besucher:innen sehen in dem Fall nichts. |
| Gelbe Meldung (Hinweis) | Widget funktioniert. Meldung an Claude geben und Block verbessern lassen. |
| Gar nichts, auch eingeloggt | Ist das Plugin auf dieser Website aktiv? Florent fragen. |
| „Das Plugin muss aktualisiert werden“ | Florent Bescheid geben. |
| Keine Vorschau in WhatsApp | Vorschaubild der Seite fehlt (Yoast, Reiter Social, 1200 × 630 px). |

## Matomo
Jeder Klick auf einen Teilen-Kanal wird gezählt (Kategorie „Weiterempfehlen“, Aktion = Seitenname). Pro Website gibt es einmal ein Ziel „Weiterempfehlung“. Fehlt es auf einer Website noch, Claude nach der Anleitung fragen.
