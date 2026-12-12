"""Torna a generar dades.js a partir dels JSON d'exemple del repositori.
Ús:  python3 actualitzar_dades.py <carpeta amb els .json>   (per defecte public/mock)"""
import glob, json, os, sys

carpeta = sys.argv[1] if len(sys.argv) > 1 else 'public/mock'
dades = {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(carpeta, '*.json')))}
if not dades:
    sys.exit(f'No he trobat cap .json a {carpeta}')
desti = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dades.js')
with open(desti, 'w', encoding='utf-8') as f:
    f.write("// Dades d'exemple (les mateixes que frontend/public/mock/ del repositori).\n")
    f.write("// Les pàgines les llegeixen d'aquí perquè el Chrome no deixa llegir .json en obrir un .html amb doble clic.\n")
    f.write('window.DADES = ' + json.dumps(dades, ensure_ascii=False, indent=1) + ';\n')
print(f'dades.js actualitzat amb {len(dades)} fitxers')
