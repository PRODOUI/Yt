"""Deliver a Vercel importable project at ZIP root, not HTML export or prebuilt binaries."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
out=root/'public/downloads/ATHAR-vercel.zip'
out.parent.mkdir(parents=True,exist_ok=True)
root_files=['package.json','package-lock.json','vercel.json','.vercelignore','.nvmrc','.gitignore','.env.example','.env.vercel.example','README.md','DEPLOY-VERCEL.md','tsconfig.json','next.config.ts','drizzle.config.ts','drizzle.config.json','eslint.config.mjs','postcss.config.mjs']
files=[root/n for n in root_files]
films={f'public/history/films/{n}.mp4' for n in ('mask','rome','andalus','voyage','petra','pyramids','fez','rosetta')}
for folder in ('src','public','drizzle','supabase','scripts','docs'):
 for p in (root/folder).rglob('*'):
  if not p.is_file() or p.is_symlink():continue
  rel=p.relative_to(root)
  if any(n.startswith('.') or n=='downloads' or n=='__pycache__' for n in rel.parts):continue
  if p.suffix.lower() in ('.zip','.env','.key','.pem','.log','.pyc','.webm','.bak'):continue
  if p.suffix.lower()=='.mp4' and rel.as_posix() not in films:continue
  if folder=='docs' and p.suffix.lower() in ('.png','.jpg','.jpeg'):continue
  files.append(p)
with ZipFile(out,'w',ZIP_DEFLATED,compresslevel=6) as z:
 for f in sorted(files):z.write(f,f.relative_to(root).as_posix())
with ZipFile(out) as z:
 names=set(z.namelist());assert set(root_files)<=names and films<=names and 'supabase/SETUP.sql' in names
 assert not any(n.split('/')[-1].startswith('.env') and n not in ('.env.example','.env.vercel.example') for n in names)
 assert not any(n.startswith(('node_modules/','.next/','.vercel/','.koora-uploads/','public/downloads/')) or n.startswith('/') or '..' in n.split('/') for n in names)
 assert not z.testzip()
print(f'VERCEL delivery: {len(files)} files, {out.stat().st_size/1048576:.2f} MiB. package.json and vercel.json at ZIP root. No private files.')
