import re
import unittest
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1] / "docs"


class TouchPolicyTest(unittest.TestCase):
    def test_shared_touch_policy_preserves_pinch_zoom(self):
        css = (DOCS / 'touch.css').read_text()
        # manipulation allows pan-x, pan-y and pinch-zoom, without double-tap zoom.
        self.assertRegex(css, r':where\(\*\)\s*\{\s*touch-action:\s*manipulation;\s*\}')
        self.assertNotRegex(css, r'touch-action:\s*none')
        self.assertNotIn('!important', css)

    def test_every_catalogue_and_product_page_loads_touch_policy(self):
        for page in DOCS.rglob('*.html'):
            with self.subTest(page=page):
                html = page.read_text()
                prefix = '../' if page.parent.name == 'corail' else './'
                self.assertIn(f'href="{prefix}touch.css?v=1"', html)
                self.assertLess(html.index('touch.css?v=1'), html.index('styles.css?v='))
                viewport = re.search(r'<meta name="viewport" content="([^"]+)"', html)
                self.assertIsNotNone(viewport)
                self.assertIn('width=device-width', viewport.group(1))
                self.assertNotRegex(viewport.group(1), r'user-scalable\s*=\s*(no|0)|maximum-scale\s*=')

if __name__ == '__main__':
    unittest.main()
