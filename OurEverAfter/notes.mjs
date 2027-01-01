/* Reads our shared notes from Firebase and prints them, so they can be worked into the page.
     node notes.mjs hong-kong          everything we typed, ticked and added
     node notes.mjs --clear hong-kong list.json   clear the items in the list, but only if they still say the same
     node notes.mjs --check            save and read back one scratch record (never touches a trip) */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(root, 'src', 'sync.js'), 'utf8');
function open(id, mem, readOnly) {
  const said = [], store = {};
  const box = vm.createContext({ OEA: {}, crypto, TextEncoder, TextDecoder, atob, btoa, setInterval: () => 0, clearInterval() {}, setTimeout, clearTimeout, document: { hidden: false },
    fetch: (u, o) => { if (readOnly && o && o.method) throw new Error('read only'); return fetch(u, o); } });
  vm.runInContext(code, box);
  const s = box.OEA.sync({ id, store: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, mem: () => mem, set: (k, v) => { mem[k] = v; }, busy: () => false, status: x => said.push(x) });
  return { s, said, mem };
}
const arg = process.argv[2];
if (arg === '--check') {
  const mark = 'check ' + Date.now(), a = open('scratch', {}), b = open('scratch', {});
  await a.s.now(); a.mem.test = mark; a.s.changed('test'); await a.s.now(); await b.s.now();
  console.log(b.mem.test === mark ? 'Saved and read back.' : 'FAILED', a.said.join(), b.said.join());
  a.mem.test = null; a.s.changed('test'); await a.s.now(); await b.s.now();
  console.log('Cleared again:', b.mem.test === null);
} else if (arg === '--clear') {
  const want = JSON.parse(fs.readFileSync(process.argv[4], 'utf8')), t = open(process.argv[3], {}); await t.s.now();
  if (!t.said.includes('ok')) { console.log('Could not read the notes, so nothing was cleared.', t.said.join()); process.exit(1); }
  for (const [k, v] of Object.entries(want)) {
    if (JSON.stringify(t.mem[k]) !== JSON.stringify(v)) { console.log('Left alone, it changed:', k); continue; }
    t.mem[k] = null; t.s.changed(k);
  }
  await t.s.now(); const u = open(process.argv[3], {}, true); await u.s.now();
  for (const k of Object.keys(want)) console.log(!u.said.includes('ok') ? 'could not check' : u.mem[k] == null ? 'cleared' : 'STILL THERE', k);
} else {
  const t = open(arg || 'hong-kong', {}, true); await t.s.now();
  console.log(t.said.join(), JSON.stringify(Object.fromEntries(Object.entries(t.mem).filter(([, v]) => v !== null).map(([k, v]) => [k, { is: v, changed: t.s.when(k) ? new Date(t.s.when(k)).toLocaleString('en-US') : 'unknown' }])), null, 1));
}
process.exit();
