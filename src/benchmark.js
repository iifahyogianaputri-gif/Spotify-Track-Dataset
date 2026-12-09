/*
 * Benchmark via Node.js (hasil identik secara logika dengan tombol Benchmark di web).
 *
 * Pemakaian:
 *   node src/benchmark.js <path-dataset.csv> [reps=5]
 * Contoh:
 *   node src/benchmark.js src/data/dataset.csv 5
 *
 * Keluaran:
 *   results/benchmark-results.json   -> data mentah
 *   results/results.md               -> tabel siap tempel ke README
 *   screenshots/grafik-*.svg         -> grafik running time (linear & log-log) per skenario
 */
const fs = require('fs');
const path = require('path');
const L = require('./lab.js');

(async () => {
  const file = process.argv[2];
  const reps = parseInt(process.argv[3] || '5', 10);
  if (!file) { console.error('Pemakaian: node src/benchmark.js <dataset.csv> [reps]'); process.exit(1); }

  const records = L.parseSpotify(fs.readFileSync(file, 'utf8'));
  console.log(`Dataset dimuat: ${records.length} baris dari ${file}`);

  const sizes = [100, 1000, 5000, 10000, 50000, 100000];
  const results = await L.benchmark(records, { sizes, reps }, (d, t, msg) => {
    process.stdout.write(`\r[${d}/${t}] ${msg}                    `);
  });
  console.log('\nSelesai.');

  const root = path.join(__dirname, '..');
  fs.mkdirSync(path.join(root, 'results'), { recursive: true });
  fs.mkdirSync(path.join(root, 'screenshots'), { recursive: true });
  fs.writeFileSync(path.join(root, 'results/benchmark-results.json'), JSON.stringify({ dataset: path.basename(file), rows: records.length, reps, results }, null, 2));

  let md = `Dataset: ${path.basename(file)} (${L.fmtInt(records.length)} baris), median dari ${reps} kali jalan.\n\n`;
  for (const sc of Object.keys(L.SCENARIOS)) {
    md += `### ${L.SCENARIOS[sc]}\n\n| n | Shell Sort (ms) | Shell Sort (perbandingan) | Merge Sort (ms) | Merge Sort (perbandingan) |\n|---:|---:|---:|---:|---:|\n`;
    for (const n of sizes) {
      const a = results.find(r => r.scenario === sc && r.size === n && r.algo === 'shell');
      const b = results.find(r => r.scenario === sc && r.size === n && r.algo === 'merge');
      md += `| ${L.fmtInt(n)} | ${L.fmtMs(a.ms)} | ${L.fmtInt(a.comparisons)} | ${L.fmtMs(b.ms)} | ${L.fmtInt(b.comparisons)} |\n`;
    }
    md += '\n';
    for (const log of [false, true]) {
      fs.writeFileSync(path.join(root, 'screenshots', `grafik-${sc}-${log ? 'log' : 'linear'}.svg`), L.chartSVG(results, { scenario: sc, log }));
    }
  }
  md += '### Eksponen empiris k pada T(n) ≈ c·n^k (regresi log–log, n ≥ 1.000)\n\n| Skenario | Shell Sort | Merge Sort |\n|---|---:|---:|\n';
  for (const sc of Object.keys(L.SCENARIOS)) {
    const k1 = L.fitExponent(results, sc, 'shell'), k2 = L.fitExponent(results, sc, 'merge');
    md += `| ${L.SCENARIOS[sc]} | ${k1 === null ? '-' : k1.toFixed(2)} | ${k2 === null ? '-' : k2.toFixed(2)} |\n`;
  }
  const bad = results.filter(r => !r.ok);
  if (bad.length) md += `\n⚠ ${bad.length} hasil TIDAK terurut — periksa implementasi.\n`;
  fs.writeFileSync(path.join(root, 'results/results.md'), md);
  console.log('Tersimpan di results/ dan screenshots/. Tempel isi results/results.md ke README.');
})();
