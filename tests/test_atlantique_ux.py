import re
import unittest
from pathlib import Path
from urllib.parse import urlsplit

DOCS = Path(__file__).resolve().parents[1] / 'docs'


class AtlantiqueUXTest(unittest.TestCase):
    def test_interaction_assets_resolve(self):
        for file in DOCS.iterdir():
            if file.suffix not in ('.html', '.js'):
                continue
            content = file.read_text()
            references = re.findall(r'["\'](\./[^"\'\s]+\.(?:css|js|html)(?:\?[^"\'\s]+)?)["\']', content)
            for ref in references:
                with self.subTest(file=file.name, reference=ref):
                    self.assertTrue((DOCS / urlsplit(ref).path).is_file())

    def test_interaction_styles_use_existing_atlantique_tokens(self):
        css = (DOCS / 'interaction-ux.css').read_text()
        tokens = (DOCS / 'tokens.css').read_text()
        expected = set(re.findall(r'var\((--aether-[\w-]+)', css))
        available = set(re.findall(r'(--aether-[\w-]+):', tokens))
        self.assertLessEqual(expected, available)
        self.assertIn('prefers-reduced-motion', css)
        self.assertIn('[data-motion="off"]', css)

    def test_picker_draft_and_time_controls_are_loaded(self):
        for name in ('index.html', 'products.html'):
            page = (DOCS / name).read_text()
            self.assertLess(page.index('./picker-face.js'), page.index('./calendar.js'))
            self.assertIn('./interaction-ux.css', page)
        page = (DOCS / 'index.html').read_text()
        self.assertEqual(page.count('data-time-part='), 2)
        self.assertEqual(page.count('data-time-minute='), 4)
        self.assertNotIn('data-wheel=', page)
        self.assertEqual(page.count('class="cor-menu-surface"'), 3)

    def test_connected_popovers_do_not_get_legacy_exit_snapshots(self):
        for folder in (DOCS, DOCS / 'corail'):
            motion = (folder / 'motion.js').read_text()
            selector = re.search(r"const selector='([^']+)'", motion).group(1)
            self.assertEqual(selector, '[data-stepper-panel],.feedback-alert')
        for name in ('index.html', 'products.html'):
            self.assertNotIn('./motion.js?v=picker11', (DOCS / name).read_text())
