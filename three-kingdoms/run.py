"""Restore the four split films, check the distribution, and serve locally."""
import argparse
import hashlib
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import NamedTemporaryFile

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
PARTS = ROOT / "video-parts"


def digest(path):
    with path.open("rb") as stream:
        h = hashlib.sha256()
        for block in iter(lambda: stream.read(1048576), b""):
            h.update(block)
        return h.hexdigest()


def restore(path, expected):
    chunks = sorted(PARTS.glob(path.name + ".[0-9][0-9]"))
    if not chunks:  # the parts may sit one folder deeper after an upload
        chunks = sorted(PARTS.glob("*/" + path.name + ".[0-9][0-9]"))
    if not chunks:
        raise FileNotFoundError(path)
    with NamedTemporaryFile(dir=path.parent, delete=False) as output:
        temp = Path(output.name)
        for chunk in chunks:
            output.write(chunk.read_bytes())
    try:
        if digest(temp) != expected:
            raise ValueError(f"Incomplete or damaged video parts for {path.name}")
        os.replace(temp, path)
    finally:
        if temp.exists():
            temp.unlink()


def prepare():
    files = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    for name, expected in files.items():
        path = (DIST / name).resolve()
        if DIST not in path.parents:
            raise ValueError(name)
        if not path.exists() and path.suffix == ".mp4":
            restore(path, expected)
        if digest(path) != expected:
            raise ValueError(f"Local file differs from the review snapshot: {name}")
    print(f"Verified {len(files)} game files", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Restore and verify only")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    prepare()
    if not args.check:
        handler = partial(SimpleHTTPRequestHandler, directory=str(DIST))
        with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
            print(f"Open http://127.0.0.1:{args.port}/", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
