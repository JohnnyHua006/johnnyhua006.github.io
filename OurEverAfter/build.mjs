/* Locks everything in src/ into index.html.
     node build.mjs            build
     node build.mjs --unpack   get src/ back out of index.html (needs src/password.txt)
   AES-256-GCM, key from PBKDF2-SHA256. The salt is kept between builds so a
   phone that is already remembered stays remembered after an update. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const at = (...p) => path.join(root, ...p);
const ITER = 600000;
const pwFile = at('src', 'password.txt');
if (!fs.existsSync(pwFile)) { console.error('Put the password in src/password.txt first.'); process.exit(1); }
const password = fs.readFileSync(pwFile, 'utf8').trim();

const old = fs.existsSync(at('index.html')) &&
  fs.readFileSync(at('index.html'), 'utf8').match(/<script type="application\/json" id="vault">(.*?)<\/script>/s);
const prev = old ? JSON.parse(old[1]) : null;
const derive = (salt, iter) => crypto.pbkdf2Sync(password, salt, iter, 32, 'sha256');

if (process.argv.includes('--unpack')) {
  if (!prev) { console.error('No locked page found.'); process.exit(1); }
  const data = Buffer.from(prev.data, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', derive(Buffer.from(prev.salt, 'base64'), prev.iter), Buffer.from(prev.iv, 'base64'));
  d.setAuthTag(data.subarray(-16));
  const files = JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(data.subarray(0, -16)), d.final()])));
  for (const [name, text] of Object.entries(files)) {
    const out = at('src', name);
    if (fs.existsSync(out) && fs.readFileSync(out, 'utf8') !== text && !process.argv.includes('--force')) {
      console.log('kept your newer', name, '(add --force to replace it)'); continue;
    }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, text);
    console.log('wrote', name);
  }
  process.exit(0);
}

const files = {};
for (const f of ['app.css', 'app.js', 'sync.js', 'firestore.rules']) files[f] = fs.readFileSync(at('src', f), 'utf8');
for (const f of fs.readdirSync(at('src', 'trips')).filter(f => f.endsWith('.js')).sort())
  files['trips/' + f] = fs.readFileSync(at('src', 'trips', f), 'utf8');

const salt = prev ? Buffer.from(prev.salt, 'base64') : crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv('aes-256-gcm', derive(salt, ITER), iv);
const data = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(files), { level: 9 })), c.final(), c.getAuthTag()]);
const vault = JSON.stringify({ iter: ITER, salt: salt.toString('base64'), iv: iv.toString('base64'), data: data.toString('base64') });
fs.writeFileSync(at('index.html'), fs.readFileSync(at('shell.html'), 'utf8').replace('__VAULT__', () => vault));
console.log('Locked', Object.keys(files).length, 'files into index.html,', Math.round(fs.statSync(at('index.html')).size / 1024), 'KB');
