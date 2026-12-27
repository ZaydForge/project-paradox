import fs from 'node:fs';
const d = 'dist-hosted/models/'; for (const f of fs.readdirSync(d)) if (f.endsWith('.glb')) { fs.writeFileSync(d + f.replace('.glb', '.json'), JSON.stringify({ glb: fs.readFileSync(d + f).toString('base64') })); fs.rmSync(d + f); }
