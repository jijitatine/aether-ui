import re
import unittest
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
CORAIL = DOCS / 'corail'

class CorailTest(unittest.TestCase):
    def test_catalogue_contains_same_components(self):
        def components(html):
            return set(re.findall(r'class="doc-section component-section" id="([^"]+)"', html))
        self.assertEqual(components((DOCS / 'index.html').read_text()),
                         components((CORAIL / 'index.html').read_text()))
        self.assertIn('href="./corail/"', (DOCS / 'index.html').read_text())
        self.assertIn('href="../index.html"', (CORAIL / 'index.html').read_text())

    def test_local_assets_resolve(self):
        for file in CORAIL.iterdir():
            if file.suffix not in ('.html', '.js'):
                continue
            content = file.read_text()
            references = re.findall(r'["\'](\.{1,2}/[^"\'\s]+\.(?:css|js|html)(?:\?[^"\'\s]+)?(?:#[^"\'\s]+)?)["\']', content)
            for ref in references:
                with self.subTest(file=file.name, reference=ref):
                    self.assertTrue((file.parent / urlsplit(ref).path).is_file())

    def test_theme_is_opt_in(self):
        self.assertNotIn('corail.css', (DOCS / 'index.html').read_text())
        for page in ('index.html', 'products.html'):
            html = (CORAIL / page).read_text()
            self.assertIn('../tokens.css', html)
            self.assertIn('./corail.css', html)
            self.assertNotIn('chatgpt.site', html)
