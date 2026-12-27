# Puts the pieces together into ../index.html. Run it from anywhere: python3 src/build.py
from pathlib import Path
here = Path(__file__).parent
engine = (here / 'engine.js').read_text()
for name in ('forms', 'vista', 'plate', 'chart', 'specimen', 'photo', 'svg', 'names'):
    mark = f'  /*{name.upper()}*/\n'
    assert engine.count(mark) == 1, f'{mark.strip()} should be in engine.js once'
    engine = engine.replace(mark, (here / f'{name}.js').read_text())
(here.parent / 'index.html').write_text((here / 'page.html').read_text().replace('/*ENGINE*/', engine.rstrip()))
