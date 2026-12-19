/*
 * Benchmark via Node.js. Ukuran input ditentukan pengguna; datanya dipilih ACAK dari dataset.
 *
 *   node src/benchmark.js <dataset.csv> [reps=5] [sizes=100,1000,5000,10000] [seed]
 *
 * Keluaran: results/benchmark-results.json, results/results.md, screenshots/grafik-*.svg
 */
const fs = require('fs');
const path = require('path');
const L = require('./lab.js');

async function run({ file, reps = 5, sizes, seed, log = console.log }) {
  const records = L.parseSpotify(fs.readFileSync(file, 'utf8'));
  if (!records.length || records.every(r => !r.artists)) throw new Error('kolom "artists" tidak ditemukan di CSV');
  seed = seed || Math.floor(Math.random() * 2147483646) + 1;      // acak setiap dijalankan
  log(`Dataset: ${L.fmtInt(records.length)} baris | ukuran: ${sizes.join(', ')} | ${reps}x ukur | seed acak: ${seed}`);

  const results = await L.benchmark(records, { sizes, reps, seed }, (d, t, msg) => {
    process.stdout.write(`\r[${d}/${t}] ${msg}                    `);
  });
  sizes = L.ascendingUnique(sizes);
  process.stdout.write('\n');

  const root = path.join(__dirname, '..');
  fs.mkdirSync(path.join(root, 'results'), { recursive: true });
  fs.mkdirSync(path.join(root, 'screenshots'), { recursive: true });
  fs.writeFileSync(path.join(root, 'results/benchmark-results.json'),
    JSON.stringify({ dataset: path.basename(file), rows: records.length, reps, seed, sizes, results }, null, 2));

  let md = `Dataset: ${path.basename(file)} (${L.fmtInt(records.length)} baris), data uji dipilih acak (seed ${seed}), median dari ${reps} kali jalan.\n\n`;
  for (const sc of Object.keys(L.SCENARIOS)) {
    md += `### ${L.SCENARIOS[sc]}\n\n| n | Insertion Sort (ms) | Insertion Sort (perbandingan) | Merge Sort (ms) | Merge Sort (perbandingan) |\n|---:|---:|---:|---:|---:|\n`;
    for (const n of sizes) {
      const a = results.find(r => r.scenario === sc && r.size === n && r.algo === 'insertion');
      const b = results.find(r => r.scenario === sc && r.size === n && r.algo === 'merge');
      md += `| ${L.fmtInt(n)} | ${L.fmtMs(a.ms)} | ${L.fmtInt(a.comparisons)} | ${L.fmtMs(b.ms)} | ${L.fmtInt(b.comparisons)} |\n`;
    }
    md += '\n';
    for (const lg of [false, true]) {
      fs.writeFileSync(path.join(root, 'screenshots', `grafik-${sc}-${lg ? 'log' : 'linear'}.svg`), L.chartSVG(results, { scenario: sc, log: lg }));
    }
  }
  md += '### Eksponen empiris k pada T(n) ≈ c·n^k (regresi log–log, n ≥ 1.000)\n\n| Skenario | Insertion Sort | Merge Sort |\n|---|---:|---:|\n';
  for (const sc of Object.keys(L.SCENARIOS)) {
    const k1 = L.fitExponent(results, sc, 'insertion'), k2 = L.fitExponent(results, sc, 'merge');
    md += `| ${L.SCENARIOS[sc]} | ${k1 === null ? '-' : k1.toFixed(2)} | ${k2 === null ? '-' : k2.toFixed(2)} |\n`;
  }
  if (results.some(r => !r.ok)) md += '\n⚠ Ada hasil yang TIDAK terurut — periksa implementasi.\n';
  fs.writeFileSync(path.join(root, 'results/results.md'), md);
  log('Tersimpan di results/ dan screenshots/. Tempel isi results/results.md ke README.');
  return results;
}

module.exports = { run };

if (require.main === module) {
  const [file, reps, sizes, seed] = process.argv.slice(2);
  if (!file) { console.error('Pemakaian: node src/benchmark.js <dataset.csv> [reps] [sizes=100,1000,5000] [seed]'); process.exit(1); }
  run({
    file, reps: parseInt(reps || '5', 10),
    sizes: (sizes || '100,1000,5000,10000').split(',').map(x => parseInt(x, 10)).filter(x => x >= 2),
    seed: parseInt(seed || '0', 10)
  }).catch(e => { console.error('Error: ' + e.message); process.exit(1); });
}
