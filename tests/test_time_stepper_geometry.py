import re
import unittest
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1] / 'docs'


class TimeStepperGeometryTest(unittest.TestCase):
    def test_contiguous_segments_in_both_themes(self):
        for file in (DOCS / 'interaction-ux.css', DOCS / 'corail/corail.css'):
            with self.subTest(file=file):
                source = file.read_text()
                group = re.search(r'\.cor-time-stepper\s*\{([^}]+)\}', source).group(1)
                for prop in ('align-items:stretch', 'padding:0', 'gap:0', 'overflow:hidden',
                             'border-radius:var(--aether-radius-16)'):
                    self.assertIn(prop, group)
                button = re.search(r'\.cor-time-stepper > \.button\[data-time-step\]\s*\{([^}]+)\}', source).group(1)
                for prop in ('border:0','border-radius:0','inline-size:100%', 'margin:0','padding:0','box-shadow:none'):
                    self.assertIn(prop, button)
                self.assertIn('[data-time-step="-1"]{border-inline-end:', source)
                self.assertIn('[data-time-step="1"]{border-inline-start:', source)
                active = re.search(r'\.cor-time-stepper > \.button\[data-time-step\]:not\(:disabled\):active\s*\{([^}]+)\}', source).group(1)
                self.assertIn('transform:none', active)
                self.assertRegex(source, r'\.cor-time-stepper > \.button\[data-time-step\]:focus-visible\{[^}]*outline-offset:-3px')

    def test_cache_busted_theme_stylesheets_and_native_step_buttons(self):
        for folder, stylesheet in ((DOCS, 'interaction-ux.css'), (DOCS / 'corail', 'corail.css')):
            for filename in ('index.html', 'products.html'):
                self.assertIn(f'{stylesheet}?v=time-stepper2', (folder / filename).read_text())
            page = (folder / 'index.html').read_text()
            self.assertEqual(len(re.findall(r'<button[^>]+data-time-step=', page)), 4)
            self.assertEqual(len(re.findall(r'<input[^>]+data-time-part=', page)), 2)


if __name__ == '__main__':
    unittest.main()
