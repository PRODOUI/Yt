"""Allow-listed source delivery. Includes only the eight editorial films, never user uploads."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
target=root/'public/downloads/ATHAR.zip'
target.parent.mkdir(parents=True,exist_ok=True)
items=[root/name for name in ('README.md','DEPLOY-VERCEL.md','vercel.json','.vercelignore','.env.vercel.example','.nvmrc','package.json','package-lock.json','tsconfig.json','next.config.ts','drizzle.config.ts','drizzle.config.json','postcss.config.mjs','eslint.config.mjs','.env.example','.gitignore')]
allowed_films={f'public/history/films/{name}.mp4' for name in ('mask','rome','andalus','voyage','petra','pyramids','fez','rosetta')}
for folder in ('src','public','scripts','docs','drizzle','supabase'):
    for f in (root/folder).rglob('*'):
        if not f.is_file() or f.is_symlink() or 'downloads' in f.parts or f.name.startswith('.') or f.suffix.lower() in {'.zip','.log','.pem','.key','.env','.webm'}:continue
        if f.suffix.lower()=='.mp4' and f.relative_to(root).as_posix() not in allowed_films:continue
        items.append(f)
with ZipFile(target,'w',ZIP_DEFLATED,compresslevel=5) as z:
    for f in sorted(items):z.write(f,'ATHAR/'+f.relative_to(root).as_posix())
with ZipFile(target) as z:
    names=z.namelist();assert not any(n.endswith('/.env') or '.koora-uploads/' in n or 'node_modules/' in n for n in names);assert len([n for n in names if n.endswith('.mp4')])==8
print('ATHAR delivery:',len(items),'files;',round(target.stat().st_size/1048576,2),'MiB. Eight original films. No private files.')
