"""Create a handoff archive from an explicit allow-list. Never include server secrets."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
destination = root / 'public' / 'downloads' / 'KOORA-plus.zip'
destination.parent.mkdir(parents=True, exist_ok=True)
files = [root / name for name in (
    'package.json', 'package-lock.json', 'tsconfig.json', 'next.config.ts',
    'drizzle.config.ts', 'drizzle.config.json', 'postcss.config.mjs',
    'eslint.config.mjs', '.env.example', '.gitignore', 'README.md',
)]
for directory in ('src', 'public', 'scripts', 'docs'):
    for item in (root / directory).rglob('*'):
        if not item.is_file() or item.is_symlink() or 'downloads' in item.parts:
            continue
        if item.name.startswith('.') or item.suffix.lower() in {'.zip', '.log', '.pem', '.key', '.env', '.mp4', '.webm'}:
            continue
        files.append(item)
with ZipFile(destination, 'w', ZIP_DEFLATED, compresslevel=6) as stream:
    for item in sorted(files):
        stream.write(item, 'KOORA-plus/' + item.relative_to(root).as_posix())
print(f'KOORA+ handoff: {len(files)} files, {destination.stat().st_size:,} bytes.')
