"""Refresh the inherited asset register with current sizes, provenance and render derivatives."""
import csv
import hashlib
from pathlib import Path

with Path("docs/previous/final-asset-manifest.csv").open(encoding="utf-8-sig") as src:
    header, *original = csv.reader(src)
rows = {r[0]:r[3:] for r in original}
rows.pop('src/components/Booking.jsx')
for name in ['src/scenes/garage.js','src/scenes/studio.js','src/components/Icon.jsx','src/App.jsx']:
    rows[name]=['Local implementation','Independent Riga concept','Private demonstration','Original geometry, lighting, controls or wordmark','No operator endorsement']
rows['src/scenes/garage.js']=['https://threejs.org/','Local implementation extending Three.js Reflector','MIT for Three.js','Custom concrete and floor shaders, dynamic reflection','public/licenses/three.txt']
for item in Path("public").rglob("*"):
    if not item.is_file(): continue
    name=item.as_posix()
    if name.startswith('public/images/'):
        slug=next((x for x in ('v12-grand-coupe','super-saloon','electric-sports-saloon') if item.name.startswith(x+'-')),None)
        if slug:
            model=rows['public/models/'+slug+'.glb']
            rows[name]=[model[0],model[1],model[2],'Three.js render of adapted mesh in scripts/assets/render.mjs, illustrative only',model[4]]
        else:
            rows[name][3]='Legacy source retained, outside the current experience'
            if 'generated' in rows[name][1]: rows[name][4]='Supplied artwork, not fleet photography'
    elif name.startswith('public/fonts/') and 'source-serif' in name.lower():
        rows[name]=['https://www.npmjs.com/package/@fontsource-variable/source-serif-4/v/5.3.2','Source Serif 4 Italic via Fontsource','SIL OFL 1.1','Local variable font subsets and license','public/fonts/Source-Serif-OFL.txt']
    elif name not in rows:
        rows[name]=['public/favicon.svg','Independent LC monogram','Private demonstration','Icon system or manifest, operator approval pending','Local design proposal']
with Path("docs/final-asset-manifest.csv").open('w',encoding="utf-8-sig",newline='') as dest:
    writer=csv.writer(dest)
    writer.writerow(header)
    for name in sorted(rows):
        data=Path(name).read_bytes()
        writer.writerow([name,len(data),hashlib.sha256(data).hexdigest(),*rows[name]])
print(len(rows),'sources and derivatives')
