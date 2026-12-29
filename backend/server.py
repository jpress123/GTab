"""Loopback-only GTab HTTP server and bounded background separation queue."""
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse
import importlib.util
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import uuid

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.environ.get('GTAB_DATA_DIR', ROOT / '.gtab-data')).resolve()
DESKTOP = os.environ.get('GTAB_DESKTOP') == '1'
LIBRARY = Path(os.environ.get('GTAB_LIBRARY_DIR', ROOT / 'Library'))
BUNDLED_MODEL = ROOT / 'model-cache'
SYNC_KEY = DATA.parent / 'sync-v1.key'
SYNC_ORIGIN = 'https://gtab-jp-practice-sync.jpress1.chatgpt.site'
MAX_UPLOAD = 100 * 1024 * 1024
MAX_JOBS = 3
MAX_RETAINED = 8
STEMS = ('guitar', 'bass', 'drums', 'vocals', 'piano', 'other')
SUFFIXES = {'.mp3', '.wav', '.m4a', '.flac', '.ogg'}
JOB_ID = r'[a-f0-9]{32}'


def save_json(path, data):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data))
    tmp.replace(path)


class Jobs:
    def __init__(self, root=DATA):
        self.root = Path(root)
        self.root.mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        self.pool = ThreadPoolExecutor(max_workers=1)
        self.slots = threading.BoundedSemaphore(MAX_JOBS)
        self.active = {}
        for path in self.root.glob('*/job.json'):
            try:
                job = json.loads(path.read_text())
                if job['status'] in ('queued', 'running', 'uploading'):
                    job.update(status='failed', message='Server restarted. Please separate this track again.')
                    save_json(path, job)
            except (ValueError, KeyError):
                pass
        self.cleanup()

    def cleanup(self):
        with self.lock:
            completed = []
            for folder in self.root.iterdir():
                if not folder.is_dir() or not re.fullmatch(JOB_ID, folder.name) or folder.name in self.active:
                    continue
                completed.append(folder)
            completed.sort(key=lambda p: p.stat().st_mtime, reverse=True)
            for i, folder in enumerate(completed):
                if i >= MAX_RETAINED or time.time() - folder.stat().st_mtime > 86400:
                    shutil.rmtree(folder)

    def get(self, jid):
        if not re.fullmatch(JOB_ID, jid):
            raise FileNotFoundError
        with self.lock:
            job = json.loads((self.root / jid / 'job.json').read_text())
            if job['status'] == 'running':
                try:
                    stage = json.loads((self.root / jid / 'stage.json').read_text())
                    job.update(stage)
                except (FileNotFoundError, ValueError):
                    pass
            if job['status'] == 'complete':
                job['stems'] = {s: f'/api/jobs/{jid}/stems/{s}.wav' for s in STEMS}
                job['download'] = f'/api/jobs/{jid}/download'
            return job

    def update(self, jid, **fields):
        with self.lock:
            path = self.root / jid / 'job.json'
            job = json.loads(path.read_text())
            job.update(fields)
            save_json(path, job)

    def run(self, jid, source):
        folder = self.root / jid
        try:
            with self.lock:
                if self.get(jid)['status'] == 'cancelled':
                    return
                self.update(jid, status='running', message='Starting separation worker…')
                log = (folder / 'worker.log').open('w')
                cache = BUNDLED_MODEL if DESKTOP else self.root / 'model-cache'
                env = dict(os.environ, TORCH_HOME=str(cache), OMP_NUM_THREADS='4')
                process = subprocess.Popen([sys.executable, *(['-IB'] if DESKTOP else []), str(ROOT / 'backend' / 'separate.py'), str(source), str(folder)],
                                           stdout=log, stderr=subprocess.STDOUT, env=env)
                self.active[jid] = process
            try:
                code = process.wait(timeout=3600)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
                raise RuntimeError('Separation exceeded one hour. Try a shorter track.')
            finally:
                log.close()
            if self.get(jid)['status'] == 'cancelled':
                return
            if code != 0:
                error = folder / 'error.json'
                message = json.loads(error.read_text())['message'] if error.exists() else 'Separation failed. See the local worker log and retry.'
                raise RuntimeError(message)
            if not all((folder / 'stems' / f'{s}.wav').is_file() for s in STEMS):
                raise RuntimeError('The worker did not produce all six stems.')
            self.update(jid, status='complete', message='Six stems ready.', stage='complete')
        except Exception as exc:
            if self.get(jid)['status'] != 'cancelled':
                self.update(jid, status='failed', message=str(exc))
        finally:
            with self.lock:
                self.active.pop(jid, None)
                if self.get(jid)['status'] in ('cancelled', 'failed'):
                    shutil.rmtree(folder / 'stems', ignore_errors=True)
                source.unlink(missing_ok=True)
            self.slots.release()
            self.cleanup()

    def cancel(self, jid):
        with self.lock:
            job = self.get(jid)
            if job['status'] in ('queued', 'running'):
                self.update(jid, status='cancelled', message='Separation cancelled.')
                process = self.active.get(jid)
                if process is not None:
                    process.terminate()
            else:
                shutil.rmtree(self.root / jid)

    def close(self):
        with self.lock:
            for jid in list(self.active):
                self.cancel(jid)
        self.pool.shutdown(wait=True)


class Handler(BaseHTTPRequestHandler):
    server_version = 'GTab/1.0'

    def allowed(self):
        host = self.headers.get('Host', '')
        valid = {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}
        origin = self.headers.get('Origin')
        return host in valid and (not origin or origin == 'http://' + host)

    def end_headers(self):
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        if DESKTOP:
            # All audio and runtime assets stay local. Only encrypted sync can go online.
            self.send_header('Content-Security-Policy',
                "default-src 'self'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; "
                f"connect-src 'self' blob: data: {SYNC_ORIGIN}; media-src 'self' blob: data:; img-src 'self' blob: data:; "
                "worker-src 'self' blob:; frame-ancestors 'none'; object-src 'none'")
            self.send_header('Referrer-Policy', 'no-referrer')
        super().end_headers()

    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, path, download=False):
        if not path.is_file():
            return self.reply(404, {'error': 'File not found.'})
        size = path.stat().st_size
        start, end = 0, size - 1
        audio = path.suffix in ('.mp3', '.wav')
        requested = re.fullmatch(r'bytes=(\d{0,15})-(\d{0,15})', self.headers.get('Range', '')) if audio else None
        if requested:
            if requested[1]:
                start = int(requested[1])
                if requested[2]:
                    end = min(end, int(requested[2]))
            else:
                start = max(0, size - int(requested[2] or '0'))
            if start > end:
                self.send_response(416)
                self.send_header('Content-Range', f'bytes */{size}')
                self.end_headers()
                return
        self.send_response(206 if requested else 200)
        if audio:
            self.send_header('Accept-Ranges', 'bytes')
        if requested:
            self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Type', mimetypes.guess_type(str(path))[0] or 'application/octet-stream')
        self.send_header('Content-Length', str(end-start+1))
        self.send_header('X-Content-Type-Options', 'nosniff')
        if download:
            self.send_header('Content-Disposition', f'attachment; filename="{path.name}"')
        self.end_headers()
        with path.open('rb') as f:
            f.seek(start)
            remaining = end-start+1
            while remaining:
                chunk = f.read(min(remaining, 128 * 1024))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)

    def do_GET(self):
        if not self.allowed():
            return self.reply(403, {'error': 'Local same-origin access only.'})
        path = urlsplit(self.path).path
        if path == '/api/health':
            ready = all(importlib.util.find_spec(x) is not None for x in ('demucs', 'torch', 'soundfile', 'imageio_ffmpeg'))
            return self.reply(200, {'ready': ready, 'model': 'htdemucs_6s', 'max_upload_bytes': MAX_UPLOAD})
        match = re.fullmatch(f'/api/jobs/({JOB_ID})(?:/(download|stems/(guitar|bass|drums|vocals|piano|other)\\.wav))?', path)
        if match:
            jid, asset, stem = match.groups()
            try:
                job = self.server.jobs.get(jid)
            except FileNotFoundError:
                return self.reply(404, {'error': 'Job not found or expired.'})
            if not asset:
                return self.reply(200, job)
            if job['status'] != 'complete':
                return self.reply(409, {'error': 'Stems are not ready.'})
            file = self.server.jobs.root / jid / ('stems.zip' if asset == 'download' else f'stems/{stem}.wav')
            return self.send_file(file, download=asset == 'download')
        if path == '/api/soloing-books':
            books = []
            for number in (1, 2):
                folder = LIBRARY / 'Guitar Soloing Pro' / f'Book {number}'
                names = sorted(f.name for f in folder.glob('*.mp3') if re.fullmatch(r'(Exercise-|jam-track-|Example |Jam Track )[0-9]{2}\.mp3', f.name))
                if names:
                    books.append({'number': number, 'tracks': names})
            return self.reply(200, books)
        track = re.fullmatch(r'/api/soloing-books/([12])/((?:Exercise-|jam-track-|Example |Jam Track )[0-9]{2}\.mp3)', unquote(path))
        if track:
            return self.send_file(LIBRARY / 'Guitar Soloing Pro' / ('Book ' + track[1]) / track[2])
        # Explicit public allowlist: never expose uploads, model cache, source, or .git.
        if path == '/':
            path = '/index.html'
        if path in ('/index.html', '/studio.css', '/workspace.css', '/studio-ui.js',
                    '/song-study.js', '/song-art.js', '/song-recording.js', '/songbook.js', '/songbook.css',
                    '/sync-model.js', '/device-sync.js',
                    '/Tone.js', '/coach.js', '/performance-view.js', '/audio-engine.js', '/stem-client.js', '/guitar-notation.js', '/practice-patterns.js', '/practice-ui.js', '/routine.js', '/performance.js', '/dashboard.js', '/levels.js', '/session-data.js', '/practice-focus.js', '/daily-practice.js', '/weekly-path.js', '/jazz-standards.js', '/phrase-bank.js', '/bank-library.js', '/book-library.js', '/private-study.js') or re.fullmatch(r'/assets/samples/(?:guitar-acoustic|bass-electric)/[A-G][s]?[1-5]\.mp3', path) or path in ('/assets/samples/LICENSE.md','/assets/samples/ATTRIBUTION.md'):
            return self.send_file(ROOT / path.lstrip('/'))
        self.reply(404, {'error': 'Not found.'})

    def do_POST(self):
        if not self.allowed() or self.headers.get('X-GTab-Request') != '1':
            return self.reply(403, {'error': 'Local same-origin request required.'})
        if DESKTOP and self.path in ('/api/sync-key', '/api/pair-qr'):
            if self.headers.get('Origin') != f'http://127.0.0.1:{self.server.server_port}':
                return self.reply(403, {})
            if self.path == '/api/sync-key':
                try:
                    key = SYNC_KEY.read_text('ascii')
                except OSError:
                    return self.reply(404, {})
                if not re.fullmatch(r'[A-Za-z0-9_-]{43}', key):
                    return self.reply(503, {})
                return self.reply(200, {'key': key})
            if self.headers.get('Content-Length') != '16':
                return self.reply(400, {})
            self.connection.settimeout(4)
            code = self.rfile.read(16)
            if not re.fullmatch(rb'[A-HJ-NP-Z2-9]{16}', code):
                return self.reply(400, {})
            try:
                png = subprocess.run([ROOT.parent / 'PairQR'], input=code, capture_output=True,
                                     timeout=5, check=True).stdout
            except (OSError, subprocess.SubprocessError):
                return self.reply(503, {})
            self.send_response(200)
            self.send_header('Content-Type', 'image/png')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(png)))
            self.end_headers()
            self.wfile.write(png)
            return
        if urlsplit(self.path).path != '/api/jobs':
            return self.reply(404, {'error': 'Not found.'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_UPLOAD:
            return self.reply(413, {'error': 'Choose an audio file between 1 byte and 100 MB.'})
        suffix = self.headers.get('X-Audio-Extension', '').lower()
        if suffix not in SUFFIXES:
            return self.reply(415, {'error': 'Unsupported audio format.'})
        jobs = self.server.jobs
        if not jobs.slots.acquire(blocking=False):
            return self.reply(429, {'error': 'The separation queue is full. Try again shortly.'})
        jid = uuid.uuid4().hex
        folder = jobs.root / jid
        try:
            with jobs.lock:
                folder.mkdir()
                jobs.active[jid] = None
                save_json(folder / 'job.json', {'id': jid, 'status': 'uploading', 'message': 'Receiving audio.', 'created': time.time()})
            source = folder / ('input' + suffix)
            self.connection.settimeout(60)
            with source.open('wb') as f:
                remaining = length
                while remaining:
                    chunk = self.rfile.read(min(1024 * 1024, remaining))
                    if not chunk:
                        raise ValueError('Incomplete upload.')
                    f.write(chunk)
                    remaining -= len(chunk)
            jobs.update(jid, status='queued', message='Queued for local separation.')
            jobs.pool.submit(jobs.run, jid, source)
        except Exception:
            with jobs.lock:
                jobs.active.pop(jid, None)
                shutil.rmtree(folder, ignore_errors=True)
            jobs.slots.release()
            return self.reply(400, {'error': 'Upload interrupted. Please retry.'})
        self.reply(202, {'id': jid, 'status': 'queued'})

    def do_DELETE(self):
        if not self.allowed() or self.headers.get('X-GTab-Request') != '1':
            return self.reply(403, {'error': 'Local same-origin request required.'})
        match = re.fullmatch(f'/api/jobs/({JOB_ID})', urlsplit(self.path).path)
        if not match:
            return self.reply(404, {'error': 'Not found.'})
        try:
            self.server.jobs.cancel(match[1])
        except FileNotFoundError:
            return self.reply(404, {'error': 'Job not found.'})
        self.reply(200, {'status': 'cancelled'})


def make_server(port=8765, data=DATA):
    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    server.jobs = Jobs(data)
    return server


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    server = make_server(args.port)
    if DESKTOP:
        # The launcher owns the write end. Closing it also covers a launcher crash.
        def watch_launcher():
            sys.stdin.buffer.read()
            server.shutdown()
        threading.Thread(target=watch_launcher, daemon=True).start()
    print(f'GTab: http://127.0.0.1:{server.server_port}', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.jobs.close()
        server.server_close()
