#!/usr/bin/env python3
"""Checks a Weiterempfehlen block and prints it ready to paste.

Mirrors the checks of the plugin (plugin/pocs-weiterempfehlen/assets/pocw.js, readBlock):
same required and optional fields, same limits, same error and warning texts where possible.
test/test_check_block.py in the repository keeps both in step.

Usage:
  python3 check-block.py fields.json         build the block from a JSON file with the fields
                                              (normal UTF-8 text, "v" may be left out)
  python3 check-block.py --block block.html  check an existing block (to change it)
  python3 check-block.py --block -           same, block read from stdin

Output: the finished block on stdout (pure ASCII: every non-ASCII character and <, >, &
written as \\uXXXX), errors and hints on stderr. Exit code 0 = usable (hints possible),
1 = errors (block not usable), 2 = wrong call.
Python 3.8+, standard library only.
"""

import json
import re
import sys
import unicodedata
from urllib.parse import urlsplit

FORMAT_VERSION = 1
REQUIRED = ['url', 'page', 'title', 'lead', 'message', 'subject', 'mastodon', 'bluesky']
OPTIONAL = ['v', 'hashtags', 'storyImage', 'headingLevel']
MASTO_MAX, MASTO_LINK, BSKY_MAX = 500, 23, 300
ORDER = ['v'] + REQUIRED + ['hashtags', 'storyImage', 'headingLevel']

BLOCK_RE = re.compile(
    r'<div\s+class="pocw"\s*>\s*<script\s+type="application/json"\s*>(.*?)</script>\s*</div>',
    re.S | re.I)


def cp_len(s):
    """Length in code points (JavaScript Array.from(s).length)."""
    return len(s)


def graphemes(s):
    """Approximate grapheme count (Intl.Segmenter in the widget).

    Joins combining marks, variation selectors, skin tones, ZWJ sequences, emoji tags and
    regional indicator pairs (flags). Good enough for a limit check.
    """
    count, prev_zwj, ri_open = 0, False, False
    for ch in s:
        o = ord(ch)
        if prev_zwj:
            prev_zwj = False
            continue
        if o == 0x200D:
            prev_zwj = True
            continue
        if unicodedata.combining(ch) or 0xFE00 <= o <= 0xFE0F or 0x1F3FB <= o <= 0x1F3FF \
                or 0xE0020 <= o <= 0xE007F or unicodedata.category(ch) in ('Mn', 'Me'):
            continue
        if 0x1F1E6 <= o <= 0x1F1FF:
            if ri_open:
                ri_open = False
                continue
            ri_open = True
        else:
            ri_open = False
        count += 1
    return count


def is_tag(word):
    """Letters, digits and _ only (\\p{L}\\p{N}_ in the widget)."""
    return bool(word) and all(ch == '_' or unicodedata.category(ch)[0] in ('L', 'N') for ch in word)


def check(raw):
    """Returns (config, errors, warnings). Same rules as readBlock() in pocw.js."""
    errors, warnings, c = [], [], {}
    if not isinstance(raw, dict):
        errors.append('Die Einstellungen müssen ein JSON-Objekt sein: { … }.')
        return c, errors, warnings

    v = raw.get('v')
    if 'v' not in raw:
        errors.append('Das Feld "v" (Version des Block-Formats) fehlt. Aktuell gilt "v": 1.')
    elif isinstance(v, bool) or not isinstance(v, (int, float)) or v < 1 or int(v) != v:
        errors.append('"v" muss eine ganze Zahl sein, aktuell 1.')
    elif v > FORMAT_VERSION:
        errors.append('Dieser Block nutzt Format %d, das Plugin kennt nur Format %d. '
                      'Das Plugin muss aktualisiert werden.' % (v, FORMAT_VERSION))
    else:
        c['v'] = int(v)

    for k in REQUIRED:
        val = raw.get(k)
        if not isinstance(val, str) or not val.strip():
            errors.append('Pflichtfeld "%s" fehlt oder ist leer.' % k)
        else:
            c[k] = val.strip()
    for k in raw:
        if k not in REQUIRED and k not in OPTIONAL:
            warnings.append('Unbekanntes Feld "%s" wird ignoriert (Tippfehler?).' % k)

    page_origin = None
    if 'url' in c:
        u = urlsplit(c['url'])
        if u.scheme != 'https' or not u.netloc:
            errors.append('"url" muss eine vollständige Adresse mit https:// sein.')
        else:
            page_origin = (u.scheme, u.netloc.lower())

    if 'headingLevel' in raw:
        m = re.match(r'^h?([2-4])$', str(raw['headingLevel']).strip(), re.I)
        if m:
            c['headingLevel'] = 'h' + m.group(1)
        else:
            warnings.append('"headingLevel" muss h2, h3 oder h4 sein. Verwendet wird h2.')

    c['hashtags'] = []
    if 'hashtags' in raw:
        if not isinstance(raw['hashtags'], list):
            warnings.append('"hashtags" muss eine Liste sein, zum Beispiel ["PioneersOfChange", "Wandel"]. '
                            'Die Hashtags werden ignoriert.')
        else:
            for t in raw['hashtags']:
                w = re.sub(r'^#+', '', str(t).strip())
                if is_tag(w):
                    c['hashtags'].append(w)
                else:
                    warnings.append('Hashtag "%s" ist ungültig (nur Buchstaben, Ziffern und _) '
                                    'und wird ignoriert.' % t)

    story = raw.get('storyImage')
    if story not in (None, ''):
        s = urlsplit(str(story))
        if s.scheme not in ('http', 'https') or not s.netloc:
            warnings.append('"storyImage" ist keine gültige Adresse. Der Instagram-Button kopiert nur den Link.')
        elif page_origin and (s.scheme, s.netloc.lower()) != page_origin:
            warnings.append('"storyImage" liegt nicht auf derselben Website wie "url" (%s), der Browser darf es '
                            'dort nicht laden. Das Bild in die Mediathek dieser Website laden. Bis dahin kopiert '
                            'der Instagram-Button nur den Link.' % page_origin[1])
        else:
            c['storyImage'] = str(story)

    if not errors:
        tags = ' '.join('#' + w for w in c['hashtags'])
        masto_len = cp_len(c['mastodon']) + 1 + MASTO_LINK + (1 + cp_len(tags) if tags else 0)
        bsky_len = graphemes(c['bluesky'] + '\n' + c['url'])
        if masto_len > MASTO_MAX:
            warnings.append('Der Mastodon-Text ist zu lang: %d von %d Zeichen (Link zählt %d, Hashtags '
                            'mitgezählt).' % (masto_len, MASTO_MAX, MASTO_LINK))
        if bsky_len > BSKY_MAX:
            warnings.append('Der Bluesky-Text ist zu lang: %d von %d Zeichen (mit Link).' % (bsky_len, BSKY_MAX))
        c['_lengths'] = {'mastodon': masto_len, 'bluesky': bsky_len}
    return c, errors, warnings


def style_hints(c):
    """House style hints (Pioneers canon), not checked by the plugin."""
    hints = []
    for k in ('title', 'lead', 'message', 'subject', 'mastodon', 'bluesky'):
        if '!' in c.get(k, ''):
            hints.append('Stil: Ausrufezeichen in "%s" (Pioneers-Kanon: keine Ausrufezeichen).' % k)
        if re.search(r'inspirier', c.get(k, ''), re.I):
            hints.append('Stil: „inspirierend“ o. ä. in "%s" (Pioneers-Kanon: vermeiden).' % k)
    for k in ('title', 'lead', 'message', 'subject', 'mastodon', 'bluesky'):
        if '"' in c.get(k, ''):
            hints.append('Stil: gerade Anführungszeichen in "%s". Im Deutschen „…“ verwenden.' % k)
    if re.search(r'https?://', c.get('message', '')):
        hints.append('Stil: "message" enthält einen Link. Der Link aus "url" wird automatisch ans Ende gesetzt.')
    return hints


def render(c):
    """The block as pasted into the Elementor HTML widget (pure ASCII)."""
    out = {}
    for k in ORDER:
        if k == 'hashtags':
            if c.get('hashtags'):
                out[k] = c['hashtags']
        elif k in c:
            out[k] = c[k]
    text = json.dumps(out, ensure_ascii=True, indent=2)
    # Inside JSON, <, > and & only occur in strings: escape them too (WordPress, </script>).
    text = text.replace('<', '\\u003C').replace('>', '\\u003E').replace('&', '\\u0026')
    # Upper-case hex like the rest of the project (ü).
    text = re.sub(r'\\u([0-9a-f]{4})', lambda m: '\\u' + m.group(1).upper(), text)
    assert all(ord(ch) < 128 for ch in text)
    return '<div class="pocw"><script type="application/json">\n' + text + '\n</script></div>'


class NoBlock(Exception):
    pass


def parse_block(html):
    m = BLOCK_RE.search(html)
    if not m:
        raise NoBlock()
    return json.loads(m.group(1))


def main(argv):
    if len(argv) == 1 and not argv[0].startswith('--'):
        mode, src = 'build', argv[0]
    elif len(argv) == 2 and argv[0] == '--block':
        mode, src = 'block', argv[1]
    else:
        sys.stderr.write(__doc__)
        return 2
    try:
        data = sys.stdin.read() if src == '-' else open(src, encoding='utf-8').read()
    except OSError as e:
        sys.stderr.write('Datei nicht lesbar: %s\n' % e)
        return 2

    try:
        if mode == 'block':
            raw = parse_block(data)
        else:
            raw = json.loads(data)
            if isinstance(raw, dict) and 'v' not in raw:
                raw = dict({'v': FORMAT_VERSION}, **raw)
    except NoBlock:
        sys.stderr.write('FEHLER: Kein Block gefunden. Erwartet: <div class="pocw"><script type="application/json">'
                         '{ … }</script></div>\n')
        return 1
    except ValueError as e:
        sys.stderr.write('FEHLER: Der Block ist kein gültiges JSON (%s). Häufigste Ursache: ein gerades '
                         'Anführungszeichen (") im Text. Im Text „…“ verwenden.\n' % e)
        return 1

    c, errors, warnings = check(raw)
    for t in errors:
        sys.stderr.write('FEHLER: %s\n' % t)
    for t in warnings:
        sys.stderr.write('HINWEIS: %s\n' % t)
    if errors:
        return 1
    for t in style_hints(c):
        sys.stderr.write('HINWEIS: %s\n' % t)
    lengths = c.pop('_lengths')
    sys.stderr.write('OK. Mastodon %d/%d, Bluesky %d/%d Zeichen.\n'
                     % (lengths['mastodon'], MASTO_MAX, lengths['bluesky'], BSKY_MAX))
    sys.stdout.write(render(c) + '\n')
    return 0


if __name__ == '__main__':
    # Messages contain umlauts: never fail on a terminal without UTF-8.
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding='utf-8')
        except (AttributeError, ValueError):
            pass
    sys.exit(main(sys.argv[1:]))
