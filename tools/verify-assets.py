"""Verify the shipped asset manifest, file sizes and hashes before deployment."""
from pathlib import Path
import hashlib, json, sys
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'asset-manifest.json').read_text())
total=0
errors=[]
for asset in manifest['assets']:
    for entry in asset['files']:
        p=root/entry['local']
        if not p.is_file():
            errors.append('Missing: '+entry['local'])
            continue
        b=p.read_bytes()
        if len(b)!=entry['bytes'] or hashlib.sha256(b).hexdigest()!=entry['sha256']:
            errors.append('Changed: '+entry['local'])
        total+=1
print(f'Verified {total} asset files; {len(errors)} errors')
for error in errors: print(error)
sys.exit(bool(errors))
