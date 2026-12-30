import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"


class WeatherWidgetTest(unittest.TestCase):
    def test_catalogue_contract_and_assets(self):
        for folder, prefix in ((DOCS, './'), (DOCS / 'corail', '../')):
            page = (folder / 'index.html').read_text()
            for item in ('href="#weather-widget"', 'id="weather-widget"',
                         'data-weather-widget-demo', prefix + 'weather-widget.css',
                         prefix + 'weather-widget.js'):
                self.assertIn(item, page)
        self.assertTrue((ROOT / "specifications/components/weather-widget.md").is_file())

    def test_existing_tokens_and_accessibility(self):
        css = (DOCS / 'weather-widget.css').read_text()
        tokens = (DOCS / 'tokens.css').read_text()
        self.assertLessEqual(set(re.findall(r'var\((--aether-[\w-]+)',css)),
                             set(re.findall(r'(--aether-[\w-]+):', tokens)))
        for selector in ('prefers-reduced-motion', 'prefers-reduced-transparency',
                         '[data-motion="off"]', 'forced-colors', ':focus-visible'):
            self.assertIn(selector,css)
        self.assertNotIn('box-shadow:',css)

    @unittest.skipUnless(shutil.which('node'), 'Node.js required')
    def test_chart_math_and_missing_values(self):
        subprocess.run(['node', '-e', """
            const assert=require('node:assert/strict');
            const {chartPoints,chartBounds,dayIndex,degree}=require('./docs/weather-widget.js');
            const days=Array.from({length:7},(_,i)=>({high:10+i,low:i-2}));
            days[2].high=null;
            const bounds=chartBounds(days);
            assert.deepEqual(bounds,{min:-4,max:18});
            const high=chartPoints(days,'high',280,144,bounds);
            const low=chartPoints(days,'low',280,144,bounds);
            assert.equal(high[2],null);
            assert.equal(high[0].x,20);
            assert.equal(high[6].x,260);
            assert(high[0].y<low[0].y);
            assert.equal(degree(null),'—');
            assert.equal(degree(-3),'-3°');
            assert.equal(dayIndex(-10,280),0);
            assert.equal(dayIndex(140,280),3);
            assert.equal(dayIndex(280,280),6);
            const empty=chartBounds([{high:null,low:null}]);
            assert.deepEqual(empty,{min:0,max:1});
        """], cwd=ROOT, check=True)


if __name__ == '__main__':
    unittest.main()
