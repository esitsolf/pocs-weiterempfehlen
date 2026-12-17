"""Tests for skill/weiterempfehlen-widget/scripts/check-block.py.

Keeps the skill's check script in step with the plugin:
- constants (fields, limits, format version) are read from assets/pocw.js and compared;
- the test blocks of test/blocks/ give the expected errors and warnings;
- built blocks are pure ASCII and read back to the same texts.

Run: python3 -m unittest discover -s test -p 'test_*.py'   (standard library only)
"""

import importlib.util
import sys
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / 'skill' / 'weiterempfehlen-widget' / 'scripts' / 'check-block.py'
POCW_JS = ROOT / 'plugin' / 'pocs-weiterempfehlen' / 'assets' / 'pocw.js'
BLOCKS = ROOT / 'test' / 'blocks'

sys.dont_write_bytecode = True  # no __pycache__ next to the skill script
spec = importlib.util.spec_from_file_location('check_block', SCRIPT)
cb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cb)

SAME_SITE_STORY = 'https://pioneersofchange.org/wp-content/uploads/test-story.jpg'
OTHER_SITE_STORY = 'https://example.org/test-story.jpg'


def block(name):
    html = (BLOCKS / name).read_text(encoding='utf-8')
    return html.replace('{{STORY_URL}}', SAME_SITE_STORY).replace('{{OTHER_STORY_URL}}', OTHER_SITE_STORY)


def run_block(name):
    return cb.check(cb.parse_block(block(name)))


class ConstantsMatchPlugin(unittest.TestCase):
    js = POCW_JS.read_text(encoding='utf-8')

    def js_list(self, name):
        m = re.search(r'var %s = \[([^\]]*)\]' % name, self.js)
        return re.findall(r"'([^']+)'", m.group(1))

    def js_num(self, name):
        return int(re.search(r'\b%s = (\d+)' % name, self.js).group(1))

    def test_fields(self):
        self.assertEqual(cb.REQUIRED, self.js_list('REQUIRED'))
        self.assertEqual(sorted(cb.OPTIONAL), sorted(self.js_list('OPTIONAL')))

    def test_limits(self):
        self.assertEqual(cb.FORMAT_VERSION, self.js_num('FORMAT_VERSION'))
        self.assertEqual(cb.MASTO_MAX, self.js_num('MASTO_MAX'))
        self.assertEqual(cb.MASTO_LINK, self.js_num('MASTO_LINK'))
        self.assertEqual(cb.BSKY_MAX, self.js_num('BSKY_MAX'))


class TestBlocks(unittest.TestCase):
    def test_valid_full(self):
        c, errors, warnings = run_block('10-valid-full.html')
        self.assertEqual((errors, warnings), ([], []))
        self.assertEqual(c['storyImage'], SAME_SITE_STORY)
        self.assertEqual(c['hashtags'], ['PioneersOfChange', 'Übergang'])

    def test_valid_minimal_h3(self):
        c, errors, warnings = run_block('20-valid-minimal-h3.html')
        self.assertEqual((errors, warnings), ([], []))
        self.assertEqual(c['headingLevel'], 'h3')

    def test_invalid_json(self):
        with self.assertRaises(ValueError):
            run_block('30-invalid-json.html')

    def test_warnings(self):
        c, errors, warnings = run_block('40-warnings.html')
        self.assertEqual(errors, [])
        text = '\n'.join(warnings)
        for part in ('Unbekanntes Feld "storyimage"', '"headingLevel" muss h2, h3 oder h4 sein',
                     'Hashtag "nicht gut"', '"storyImage" liegt nicht auf derselben Website',
                     'Der Bluesky-Text ist zu lang'):
            self.assertIn(part, text)
        self.assertEqual(len(warnings), 5)
        self.assertEqual(c['hashtags'], ['Gut'])

    def test_missing_fields(self):
        c, errors, warnings = run_block('50-missing-fields.html')
        text = '\n'.join(errors)
        self.assertIn('Das Feld "v"', text)
        self.assertIn('"url" muss eine vollständige Adresse mit https://', text)
        for k in ('lead', 'message', 'subject', 'mastodon', 'bluesky'):
            self.assertIn('Pflichtfeld "%s"' % k, text)
        self.assertEqual(len(errors), 7)

    def test_mastodon_length_counts_link_and_tags(self):
        raw = cb.parse_block(block('10-valid-full.html'))
        raw['mastodon'] = 'x' * (cb.MASTO_MAX - cb.MASTO_LINK - 1)   # fits without hashtags
        raw['hashtags'] = []
        self.assertEqual(cb.check(raw)[2], [])
        raw['hashtags'] = ['A']                                       # + " #A" = 3 more
        self.assertIn('Der Mastodon-Text ist zu lang: 503 von 500', '\n'.join(cb.check(raw)[2]))

    def test_graphemes(self):
        self.assertEqual(cb.graphemes('a\U0001F98B'), 2)                            # butterfly
        self.assertEqual(cb.graphemes('\U0001F469‍\U0001F469‍\U0001F467'), 1)  # family ZWJ
        self.assertEqual(cb.graphemes('\U0001F1E9\U0001F1EA\U0001F1E6\U0001F1F9'), 2)   # two flags
        self.assertEqual(cb.graphemes('é'), 1)                                 # combining accent
        self.assertEqual(cb.graphemes('\U0001F44D\U0001F3FD'), 1)                    # skin tone


class TestRender(unittest.TestCase):
    fields = {
        'v': 1, 'url': 'https://pioneersofchange.org/x/', 'page': 'Test',
        'title': 'Für dich <b>&</b>', 'lead': 'Läuft', 'message': 'Ich hab an dich gedacht \U0001F98B',
        'subject': '„Anführung“', 'mastodon': 'M \U0001F331', 'bluesky': 'B',
        'hashtags': ['#Übergang'], 'headingLevel': 'H4',
    }

    def test_pure_ascii_and_round_trip(self):
        c, errors, warnings = cb.check(dict(self.fields))
        self.assertEqual((errors, warnings), ([], []))
        c.pop('_lengths')
        html = cb.render(c)
        self.assertTrue(all(ord(ch) < 128 for ch in html))
        for ch in '<>&':
            self.assertNotIn(ch, html.split('json">', 1)[1].rsplit('</script>', 1)[0])
        back = cb.parse_block(html)
        self.assertEqual(back['title'], 'Für dich <b>&</b>')
        self.assertEqual(back['message'], self.fields['message'])
        self.assertEqual(back['hashtags'], ['Übergang'])
        self.assertEqual(back['headingLevel'], 'h4')
        self.assertEqual(cb.check(back)[1:], ([], []))

    def test_rendered_test_block_is_stable(self):
        c, _, _ = run_block('10-valid-full.html')
        c.pop('_lengths')
        once = cb.render(c)
        c2, _, _ = cb.check(cb.parse_block(once))
        c2.pop('_lengths')
        self.assertEqual(cb.render(c2), once)


if __name__ == '__main__':
    unittest.main()
