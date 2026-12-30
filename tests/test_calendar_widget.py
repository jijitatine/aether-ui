import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'


class CalendarWidgetTest(unittest.TestCase):
    def test_catalogue_and_contract(self):
        for folder, prefix in ((DOCS, './'), (DOCS / 'corail', '../')):
            page = (folder / 'index.html').read_text()
            self.assertIn('href="#calendar-widget"', page)
            self.assertIn('id="calendar-widget"', page)
            self.assertIn('data-calendar-widget-demo', page)
            self.assertIn(prefix + 'calendar-widget.css', page)
            self.assertIn(prefix + 'calendar-widget.js', page)
        self.assertTrue((ROOT / 'specifications/components/calendar-widget.md').is_file())

    def test_widget_tokens_and_motion(self):
        css = (DOCS / 'calendar-widget.css').read_text()
        tokens = (DOCS / 'tokens.css').read_text()
        self.assertLessEqual(set(re.findall(r'var\((--aether-[\w-]+)', css)),
                             set(re.findall(r'(--aether-[\w-]+):', tokens)))
        for selector in ('prefers-reduced-motion', 'prefers-reduced-transparency', '[data-motion="off"]'):
            self.assertIn(selector, css)
        self.assertIn('transition:height var(--aether-duration-normal)', css)
        self.assertIn('.aw-puck', css)

    @unittest.skipUnless(shutil.which('node'), 'Node.js required for date arithmetic')
    def test_calendar_date_arithmetic(self):
        script = """
        const assert = require('node:assert/strict');
        const {iso, parseDate, addDays, addMonths, weekStart, monthGrid} =
          require('./docs/calendar-widget.js');
        const d = parseDate;
        assert.equal(iso(addMonths(d('2024-01-31'), 1)), '2024-02-29');
        assert.equal(iso(addMonths(d('2023-01-31'), 1)), '2023-02-28');
        assert.equal(iso(addMonths(d('2024-12-31'), 1)), '2025-01-31');
        assert.equal(iso(addDays(d('2024-12-31'), 1)), '2025-01-01');
        assert.equal(iso(weekStart(d('2025-01-01'))), '2024-12-30');
        assert.equal(iso(weekStart(d('2025-01-05'))), '2024-12-30');
        assert.throws(() => d('2025-02-29'), RangeError);
        assert.equal(monthGrid(d('2021-02-10')).rows, 4);
        assert.equal(monthGrid(d('2021-05-01')).rows, 6);
        for (let m = 1; m <= 12; m++) {
          const selected = d('2025-' + String(m).padStart(2, '0') + '-15');
          const grid = monthGrid(selected);
          assert.equal(grid.dates.length, grid.rows * 7);
          assert.equal(grid.dates[0].getDay(), 1);
          assert.ok(grid.dates.some(date => iso(date) === iso(selected)));
          for (let i = 1; i < grid.dates.length; i++) {
            assert.equal(iso(grid.dates[i]), iso(addDays(grid.dates[i-1], 1)));
          }
        }
        """
        subprocess.run(['node', '-e', script], cwd=ROOT, check=True)


if __name__ == '__main__':
    unittest.main()
