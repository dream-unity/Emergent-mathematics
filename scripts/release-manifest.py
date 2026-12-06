"""Write or verify the inventory of the flat, tested Pages artifact."""
import argparse
import hashlib
import json
import re
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("action", choices=("write", "verify"))
parser.add_argument("directory", type=Path)
parser.add_argument("source_commit")
args = parser.parse_args()
if not re.fullmatch("[a-f0-9]{40}", args.source_commit):
    parser.error("expected a full source commit SHA")

files = {}
for path in sorted(args.directory.rglob("*")):
    if path.is_symlink():
        raise ValueError(f"unexpected symbolic link: {path}")
    if path.is_dir():
        continue
    name = path.relative_to(args.directory).as_posix()
    if name == "release.json":
        continue
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if path.parent == args.directory / "assets" and path.suffix in (".css", ".js"):
        if not re.fullmatch(r"[a-z-]+\." + digest[:12] + r"\.(js|css)", path.name):
            raise ValueError(f"incorrect content-addressed filename: {name}")
    files[name] = {"sha256": digest, "bytes": len(data)}

if "index.html" not in files:
    raise ValueError("missing flat game entry point")
manifest = {
    "schemaVersion": 1,
    "sourceRepository": "https://github.com/dream-unity/Emergent-mathematics",
    "sourceCommit": args.source_commit,
    "routes": ["/emergentmathematics/", "/emergent-mathematics/"],
    "files": files,
}
dest = args.directory / "release.json"
if args.action == "write":
    dest.write_text(json.dumps(manifest, indent=2) + "\n")
elif json.loads(dest.read_text()) != manifest:
    raise ValueError("artifact inventory or source commit does not match release.json")
print(f"{args.action}: {len(files)} files from {args.source_commit}")
