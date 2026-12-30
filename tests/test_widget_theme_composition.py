"""Regression guards for shared control composition in both catalogues."""
import unittest
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1] / 'docs'


class WidgetThemeCompositionTest(unittest.TestCase):
    def test_calendar_reuses_theme_controls(self):
        js = (DOCS / 'calendar-widget.js').read_text()
        css = (DOCS / 'calendar-widget.css').read_text()
        for markup in ('tabs segmented aw-segment', 'icon-button aw-icon',
                       'button ghost small aw-today', 'button ghost small aw-time-clear',
                       'field aw-title-field', 'date-time-control calendar-trigger',
                       'button secondary', 'button primary'):
            self.assertIn(markup, js)
        self.assertIn("style.setProperty('--tab-index'", js)
        self.assertIn('--tab-count:2', css)
        self.assertNotIn('.aw-segment::before', css)
        self.assertNotIn('.aether-calendar-widget button:', css)
        self.assertNotIn('.aw-demo-form input[type="text"]', css)

    def test_weather_reuses_theme_controls(self):
        js = (DOCS / 'weather-widget.js').read_text()
        css = (DOCS / 'weather-widget.css').read_text()
        for markup in ('tabs segmented ww-tabs', 'button ghost small ww-day',
                       "el('input','aether-slider')", "classList.add('badge'",
                       "style.setProperty('--aether-slider-progress'"):
            self.assertIn(markup, js)
        self.assertNotIn('::-webkit-slider-thumb', css)
        self.assertNotIn('.ww-tab-indicator', css)
        self.assertNotIn('.aether-weather-widget button {', css)

    def test_segment_count_and_ceramic_theme(self):
        css = (DOCS / 'motion.css').read_text()
        self.assertIn('repeat(var(--tab-count,3)', css)
        self.assertIn('/var(--tab-count,3)', css)
        corail = (DOCS / 'corail' / 'corail.css').read_text()
        self.assertIn('.tabs.segmented:where(.aw-segment,.ww-tabs)::before { background:var(--cor-finish)', corail)
        page = (DOCS / 'corail' / 'index.html').read_text()
        self.assertLess(page.index('weather-widget.css'), page.index('corail.css'))
