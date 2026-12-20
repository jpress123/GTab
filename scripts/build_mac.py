"""Package an offline GTab.app from a relocatable Python and preinstalled dependencies.

No private lessons, web credentials or local history go into the app or public web build.
"""
import argparse
import plistlib
import shutil
import subprocess
import tempfile
from pathlib import Path
from build_site import build, ROOT, OUT

CHECKPOINT = '5c90dfd2-34c22ccb.th'


def assemble(target, runtime, dependencies, model, work):
    if target.exists():
        raise FileExistsError(f'Choose a new output path: {target}')
    if not (runtime / 'bin/python3.12').is_file() or model.name != CHECKPOINT:
        raise ValueError('Supply a relocatable Python 3.12 and the htdemucs_6s checkpoint.')
    build()
    contents = target / 'Contents'
    mac = contents / 'MacOS'
    mac.mkdir(parents=True)
    resources = contents / 'Resources'
    site = resources / 'site'
    shutil.copytree(OUT, site, ignore=shutil.ignore_patterns('practice-worker.js', '.nojekyll'))
    html = site / 'index.html'
    html.write_text(html.read_text().replace('<html lang="en">', '<html lang="en" data-local-app>')
                    .replace('<title>GTab —', '<title>GTab Local —')
                    .replace('class="app-title">GTab</div>', 'class="app-title">GTab<small>Local</small></div>'))
    (site / 'backend').mkdir()
    for f in ('server.py', 'separate.py'):
        shutil.copy2(ROOT / 'backend' / f, site / 'backend' / f)
    cache = site / 'model-cache/hub/checkpoints'
    cache.mkdir(parents=True)
    shutil.copyfile(model, cache / CHECKPOINT)
    py = resources / 'python'
    shutil.copytree(runtime, py, symlinks=True, ignore=shutil.ignore_patterns('__pycache__'))
    if dependencies:
        shutil.copytree(dependencies, py / 'lib/python3.12/site-packages', dirs_exist_ok=True,
                        ignore=shutil.ignore_patterns('__pycache__', '.lock'))
    subprocess.run([py / 'bin/python3.12', '-IB', '-c',
                    'import torch, torchaudio, demucs, imageio_ffmpeg, soundfile'], check=True)
    with (contents / 'Info.plist').open('wb') as out:
        plistlib.dump(dict(CFBundlePackageType='APPL', CFBundleName='GTab',
                           CFBundleIdentifier='com.josephpress.GTab.local', CFBundleVersion='2',
                           CFBundleShortVersionString='1.1', CFBundleExecutable='GTab',
                           CFBundleIconFile='GTab.icns', LSUIElement=True,
                           NSHighResolutionCapable=True, NSHumanReadableCopyright='© 2027 JP Productions'), out)
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        tmp = Path(tmp)
        for program in ('GTab', 'Icon', 'PairQR'):
            subprocess.run(['swiftc', '-module-cache-path', work / 'modules',
                            ROOT / 'mac' / f'{program}.swift', '-o', tmp / program], check=True)
        shutil.copy2(tmp / 'GTab', mac / 'GTab')
        shutil.copy2(tmp / 'PairQR', resources / 'PairQR')
        icons = tmp / 'GTab.iconset'
        icons.mkdir()
        subprocess.run([tmp / 'Icon', icons], check=True)
        subprocess.run(['iconutil', '-c', 'icns', icons, '-o', resources / 'GTab.icns'], check=True)
    subprocess.run(['codesign', '--sign', '-', '--timestamp=none', target], check=True)
    subprocess.run(['codesign', '--verify', '--strict', target], check=True)
    print('Local app ready:', target)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--output',type=Path,required=True)
    cli.add_argument('--from-app',type=Path,help='Reuse a previous local installation’s runtime and model.')
    for field in ('runtime', 'dependencies', 'model'):
        cli.add_argument('--' + field, type=Path)
    args = cli.parse_args()
    if args.from_app:
        resources = args.from_app / 'Contents/Resources'
        args.runtime = resources / 'python'
        args.model = resources / 'site/model-cache/hub/checkpoints' / CHECKPOINT
        args.dependencies = None
    elif not all((args.runtime, args.dependencies, args.model)):
        cli.error('Supply --from-app or --runtime, --dependencies and --model.')
    assemble(args.output, args.runtime, args.dependencies, args.model, args.output.parent)
