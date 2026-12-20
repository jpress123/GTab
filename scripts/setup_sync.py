"""Create a device key outside GTab's source and print only its server verifier."""
from base64 import urlsafe_b64encode
from hashlib import sha256
from pathlib import Path
import os
import re
import secrets


def provision(support):
    support.mkdir(mode=0o700, parents=True, exist_ok=True)
    path = support / 'sync-v1.key'
    if not path.exists():
        with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'wb') as f:
            f.write(urlsafe_b64encode(secrets.token_bytes(32)).rstrip(b'='))
    if path.is_symlink() or path.stat().st_mode & 0o077:
        raise ValueError('The sync key must only be readable by the current user.')
    key = path.read_bytes()
    if not re.fullmatch(rb'[a-zA-Z0-9_-]{43}', key):
        raise ValueError('Invalid sync key. Restore the original key before continuing.')
    proof = sha256(b'GTab/access/v1/' + key).hexdigest()
    return sha256(proof.encode('ascii')).hexdigest()


if __name__ == '__main__':
    print(provision(Path.home() / 'Library/Application Support/GTab'))
