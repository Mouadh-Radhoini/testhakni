// Donne une photo de profil a un compte existant : node tools/set-avatar.mjs <email> <fichier dans assets>
import fs from 'node:fs';
import path from 'node:path';
import { API, ASSETS, login } from '../lib.mjs';
const [email, file] = process.argv.slice(2);
const a = await login(email);
const form = new FormData();
form.append('file', new Blob([fs.readFileSync(path.join(ASSETS, file))], { type: 'image/png' }), file);
const res = await fetch(`${API}/users/me/avatar`, { method: 'PUT', body: form, headers: { Authorization: `Bearer ${a.accessToken}` } });
console.log(email, res.status);
