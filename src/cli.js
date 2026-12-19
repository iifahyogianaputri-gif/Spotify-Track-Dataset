#!/usr/bin/env node
/*
 * Program utama (terminal). Ukuran input dimasukkan pengguna; data uji dipilih ACAK dari dataset.
 *
 *   node src/cli.js sort    <dataset.csv> [--algo insertion|merge] [--n 1000] [--scenario average|best|worst] [--reps 5] [--show 10] [--seed N]
 *   node src/cli.js compare <dataset.csv> [--n 1000] [--scenario average] [--reps 5] [--show 10] [--seed N]
 *   node src/cli.js table   <dataset.csv> [--sizes 10,20,100,1000] [--scenario average] [--reps 5] [--seed N]
 *   node src/cli.js bench   <dataset.csv> [--sizes 100,1000,5000] [--reps 5] [--seed N]
 *
 * Jika --n / --sizes tidak diisi, program menanyakannya langsung di terminal.
 * Jika --seed tidak diisi, sampel acak berbeda setiap kali dijalankan (seed ditampilkan agar bisa diulang).
 */
const fs = require('fs');
const readline = require('readline');
const L = require('./lab.js');

const argv = process.argv.slice(2);
const cmd = argv[0], file = argv[1];
const opt = { algo: 'insertion', n: 0, scenario: 'average', reps: 5, show: 10, sizes: '', seed: 0 };
for (let i = 2; i < argv.length; i += 2) {
  const k = (argv[i] || '').replace(/^--/, '');
  if (k in opt) opt[k] = typeof opt[k] === 'number' ? parseInt(argv[i + 1], 10) : argv[i + 1];
}

function usage(msg) {
  if (msg) console.error('Error: ' + msg + '\n');
  console.error('Pemakaian:\n  node src/cli.js sort|compare|table|bench <dataset.csv> [opsi]\n' +
    '  Opsi: --algo insertion|merge  --n 1000  --sizes 10,100,1000  --scenario average|best|worst\n' +
    '        --reps 5  --show 10  --seed 123');
  process.exit(1);
}

function ask(q) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(res => rl.question(q, a => { rl.close(); res(a.trim()); }));
}

function parseSizes(str) {
  const v = String(str).split(/[,\s]+/).map(x => parseInt(x, 10)).filter(x => x >= 2 && x <= 5000000);
  return L.ascendingUnique(v);
}
function warnBig(sizes) {
  const big = Math.max(...sizes);
  if (big >= 50000) console.log(`Catatan: Insertion Sort berkompleksitas O(n²); n=${L.fmtInt(big)} bisa memakan waktu lama.\n`);
}
async function getSizes() {
  if (opt.sizes) return parseSizes(opt.sizes);
  if (process.stdin.isTTY) return parseSizes(await ask('Masukkan ukuran input, pisahkan dengan koma (contoh 100,1000,5000): '));
  return [10, 20, 100, 1000, 10000];
}
async function getN() {
  if (opt.n >= 2) return opt.n;
  if (process.stdin.isTTY) return parseInt(await ask('Masukkan ukuran input n (contoh 1000): '), 10);
  return 1000;
}

(async () => {
  if (!['sort', 'compare', 'table', 'bench'].includes(cmd) || !file) usage();
  if (!fs.existsSync(file)) usage(`file tidak ditemukan: ${file}`);
  if (!L.SCENARIOS[opt.scenario]) usage('scenario harus average, best, atau worst');
  if (!L.STRATEGIES.some(s => s.id === opt.algo)) usage('algo harus insertion atau merge');
  const seed = opt.seed || Math.floor(Math.random() * 2147483646) + 1;

  if (cmd === 'bench') {
    const sizes = await getSizes();
    if (!sizes.length) usage('ukuran input tidak valid (minimal 2)');
    warnBig(sizes);
    await require('./benchmark.js').run({ file, reps: opt.reps, sizes, seed: opt.seed });
    return;
  }

  const records = L.parseSpotify(fs.readFileSync(file, 'utf8'));
  if (!records.length || records.every(r => !r.artists)) usage('kolom "artists" tidak ditemukan di CSV');
  const ctx = new L.SortContext(L.InsertionSort);

  if (cmd === 'table') {
    const sizes = await getSizes();
    if (!sizes.length) usage('ukuran input tidak valid (minimal 2)');
    warnBig(sizes);
    const rows = sizes.map(n => {
      const input = L.makeInput(records, n, opt.scenario, seed);
      const rec = ctx.setStrategy(L.MergeSort).run(input, { reps: opt.reps });
      const it = ctx.setStrategy(L.InsertionSort).run(input, { reps: opt.reps });
      return [String(n), rec.ms.toFixed(6), it.ms.toFixed(6)];
    });
    const head = ['n', 'Waktu Rekursif (ms)', 'Waktu Iteratif (ms)'];
    const w = head.map((h, c) => Math.max(h.length, ...rows.map(r => r[c].length)) + 2);
    const line = ch => '+' + w.map(x => ch.repeat(x)).join('+') + '+';
    const fmt = cells => '|' + cells.map((v, c) => v.padStart(w[c] - 1) + ' ').join('|') + '|';
    console.log(`Performance Comparison | Merge Sort (rekursif) vs Insertion Sort (iteratif) | ${L.SCENARIOS[opt.scenario]} | median ${opt.reps}x | data acak dari ${L.fmtInt(records.length)} baris (seed ${seed})\n`);
    console.log(line('-')); console.log(fmt(head)); console.log(line('='));
    rows.forEach(r => { console.log(fmt(r)); console.log(line('-')); });
    return;
  }

  const n = await getN();
  if (!(n >= 2)) usage('n minimal 2');
  warnBig([n]);
  console.log(`Dataset: ${L.fmtInt(records.length)} baris | n=${L.fmtInt(n)} (dipilih acak, seed ${seed}) | ${L.SCENARIOS[opt.scenario]} | ${opt.reps}x ukur\n`);
  const input = L.makeInput(records, n, opt.scenario, seed);
  const strategies = cmd === 'compare' ? L.STRATEGIES : [L.STRATEGIES.find(s => s.id === opt.algo)];
  let last;
  for (const st of strategies) {
    const r = ctx.setStrategy(st).run(input, { reps: opt.reps });
    last = { st, r };
    console.log(`${(st.name + ' (' + st.paradigm.toLowerCase() + ')').padEnd(30)} ${(L.fmtMs(r.ms) + ' ms').padStart(14)}   ${L.fmtInt(r.comparisons).padStart(14)} perbandingan   terurut: ${L.isSorted(r.sorted) ? 'ya' : 'TIDAK'}`);
  }
  console.log(`\n${opt.show} artis pertama (${last.st.name}):`);
  last.r.sorted.slice(0, opt.show).forEach((x, i) => console.log(`${String(i + 1).padStart(3)}. ${x.artists}  —  ${x.track}`));
})().catch(e => { console.error('Error: ' + e.message); process.exit(1); });
