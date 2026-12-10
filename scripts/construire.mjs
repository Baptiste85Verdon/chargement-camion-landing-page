// Copie le site statique dans dist/ (réglage Cloudflare Pages : `npm run build`, sortie `dist`).
import { cpSync, rmSync } from 'node:fs'

const fichiers = ['index.html', 'confidentialite.html', 'styles.css', 'script.js', 'mesure.js', 'assets']
rmSync('dist', { recursive: true, force: true })
for (const f of fichiers) cpSync(f, `dist/${f}`, { recursive: true })
console.log(`dist/ prêt : ${fichiers.join(', ')}`)
