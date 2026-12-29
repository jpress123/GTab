"""Build a static HTTPS-ready frontend without backend or user data."""
from pathlib import Path
import shutil
import hashlib
import json
import re
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'site-dist'
FILES = ['index.html','coach.js','Tone.js','Tone.js.LICENSE.txt','studio.css','workspace.css','studio-ui.js','performance-view.js','audio-engine.js','stem-client.js','guitar-notation.js','practice-patterns.js','practice-ui.js','performance.js','levels.js','routine.js','private-study.js','book-library.js','dashboard.js','session-data.js','practice-focus.js','daily-practice.js','weekly-path.js','jazz-standards.js','phrase-bank.js','bank-library.js']
FILES.extend(['song-study.js', 'song-art.js', 'song-recording.js', 'songbook.js', 'songbook.css'])
FILES.extend(['sync-model.js', 'device-sync.js'])
def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for name in FILES:
        shutil.copy2(ROOT/name, OUT/name)
    # Version public scripts/styles so tablet browsers cannot mix old and new releases.
    html = (OUT/'index.html').read_text()
    for name in FILES:
        if name.endswith(('.js', '.css')):
            version = hashlib.sha256((OUT/name).read_bytes()).hexdigest()[:12]
            html = html.replace(f'"{name}"', f'"{name}?v={version}"')
    (OUT/'index.html').write_text(html)
    shutil.copytree(ROOT/'assets'/'samples', OUT/'assets'/'samples', dirs_exist_ok=True)
    assets = re.findall(r'(?:src|href)="([^"]+\.(?:css|js)(?:\?v=[a-f0-9]+)?)"', html)
    assets.extend(str(path.relative_to(OUT)) for path in sorted((OUT/'assets').rglob('*.mp3')))
    version = hashlib.sha256(html.encode()).hexdigest()[:14]
    worker = (ROOT/'practice-worker.js').read_text()
    worker = worker.replace('__VERSION__', version).replace('__FILES__', json.dumps(['index.html', *assets]))
    (OUT/'practice-worker.js').write_text(worker)
    (OUT/'.nojekyll').touch()
    print(f'Static frontend ready: {OUT}')
if __name__ == '__main__':
    build()
