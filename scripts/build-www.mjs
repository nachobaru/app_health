// Copia la app web a www/, que es lo que Capacitor mete dentro de la app Android.
// La web publicada en GitHub Pages sigue saliendo de la raíz del repo, sin build.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

const FILES = ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'data'];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of FILES) cpSync(f, 'www/' + f, { recursive: true });
console.log('www/ listo:', FILES.join(', '));
