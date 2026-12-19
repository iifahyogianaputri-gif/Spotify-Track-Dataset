/* app.js — logika antarmuka. Semua algoritma ada di lab.js.
 * Perhatikan: UI hanya memanggil ctx.setStrategy(x).run(data); tidak peduli algoritma mana (Strategy Pattern). */
(function () {
  'use strict';
  const L = window.SortLab;
  const $ = s => document.querySelector(s);
  const ctx = new L.SortContext(L.InsertionSort);
  const strategyById = id => L.STRATEGIES.find(s => s.id === id);
  const tick = () => new Promise(r => setTimeout(r, 20));

  let records = [];
  let benchResults = null;
  let lastSeed = 0, lastReps = 5;
  let activeScenario = 'average';

  /* ---------- Data ---------- */
  function setRecords(recs, label, isSample) {
    records = recs;
    const el = $('#dataStatus');
    el.className = 'status' + (isSample ? ' warn' : '');
    el.textContent = isSample
      ? `${label}: hanya ${recs.length} baris. Untuk pengujian sebenarnya, muat dataset asli dari Kaggle.`
      : `${label}: ${L.fmtInt(recs.length)} baris dimuat.`;
  }
  setRecords(L.parseSpotify(window.SAMPLE_CSV), 'Data contoh bawaan', true);

  $('#file').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    $('#dataStatus').className = 'status';
    $('#dataStatus').textContent = 'Membaca file…';
    await tick();
    try {
      const recs = L.parseSpotify(await f.text());
      if (!recs.length) throw new Error('tidak ada baris data');
      if (!('artists' in recs[0]) || recs.every(r => !r.artists)) throw new Error('kolom "artists" tidak ditemukan');
      setRecords(recs, f.name, false);
    } catch (err) {
      $('#dataStatus').className = 'status warn';
      $('#dataStatus').textContent = `Gagal membaca ${f.name}: ${err.message}. Pastikan ini file CSV Spotify Tracks Dataset.`;
    }
  });

  /* ---------- Urutkan ---------- */
  function readParams() {
    const size = Math.max(2, Math.min(200000, parseInt($('#size').value, 10) || 1000));
    const reps = Math.max(1, Math.min(20, parseInt($('#reps').value, 10) || 5));
    return { size, reps, scenario: $('#scenario').value };
  }

  function runOne(strategy, input, reps) {
    return ctx.setStrategy(strategy).run(input, { reps });   // satu baris, sama untuk semua algoritma
  }

  function card(strategy, r, maxMs) {
    const ok = L.isSorted(r.sorted);
    const pct = maxMs > 0 ? Math.max(2, (r.ms / maxMs) * 100) : 2;
    const d = document.createElement('div');
    d.className = 'card ' + strategy.id;
    d.innerHTML = `
      <h3>${strategy.name} <small>${strategy.paradigm}</small></h3>
      <div class="stats">
        <div class="stat"><b>${L.fmtMs(r.ms)} ms</b><span>waktu (median ${r.times.length}x)</span></div>
        <div class="stat"><b>${L.fmtInt(r.comparisons)}</b><span>jumlah perbandingan</span></div>
        <div class="stat"><b class="${ok ? 'ok' : 'bad'}">${ok ? 'Ya' : 'Tidak'}</b><span>terurut A–Z</span></div>
      </div>
      <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
    return d;
  }

  function showPreview(sorted, caption) {
    const tb = $('#preview tbody');
    tb.textContent = '';
    const n = Math.min(50, sorted.length);
    for (let i = 0; i < n; i++) {
      const tr = document.createElement('tr');
      [i + 1, sorted[i].artists, sorted[i].album, sorted[i].track].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
      });
      tb.appendChild(tr);
    }
    $('#previewCap').textContent = `${caption} — menampilkan ${n} dari ${L.fmtInt(sorted.length)} baris pertama`;
    $('#preview').hidden = false;
  }

  async function doSort(strategies) {
    const { size, reps, scenario } = readParams();
    const btns = [$('#btnSort'), $('#btnCompare')];
    btns.forEach(b => (b.disabled = true));
    $('#cards').textContent = 'Memproses…';
    await tick();
    const seed = Math.floor(Math.random() * 2147483646) + 1;   // sampel acak baru tiap klik
    const input = L.makeInput(records, size, scenario, seed);
    const runs = strategies.map(s => ({ s, r: runOne(s, input, reps) }));
    const maxMs = Math.max(...runs.map(x => x.r.ms));
    $('#cards').textContent = '';
    runs.forEach(x => $('#cards').appendChild(card(x.s, x.r, maxMs)));
    const last = runs[runs.length - 1];
    showPreview(last.r.sorted, `Hasil ${last.s.name}, ${L.SCENARIOS[scenario].toLowerCase()}, data acak seed ${seed}`);
    btns.forEach(b => (b.disabled = false));
  }

  $('#btnSort').addEventListener('click', () => doSort([strategyById(document.querySelector('input[name=algo]:checked').value)]));
  $('#btnCompare').addEventListener('click', () => doSort(L.STRATEGIES));

  /* ---------- Benchmark ---------- */
  $('#btnBench').addEventListener('click', async () => {
    const sizes = L.ascendingUnique($('#benchSizes').value.split(/[,\s]+/).map(x => parseInt(x, 10)).filter(x => x >= 2 && x <= 5000000));
    if (!sizes.length) { $('#progressText').textContent = 'Ketik minimal satu ukuran input (angka ≥ 2), contoh: 100,1000,5000.'; return; }
    const reps = Math.max(1, Math.min(20, parseInt($('#benchReps').value, 10) || 5));
    const btn = $('#btnBench'), pr = $('#progress');
    btn.disabled = true; pr.hidden = false; pr.value = 0;
    $('#benchOut').hidden = true;
    const seed = Math.floor(Math.random() * 2147483646) + 1;
    lastSeed = seed; lastReps = reps;
    benchResults = await L.benchmark(records, { sizes, reps, seed }, (d, t, msg) => {
      pr.max = t; pr.value = d; $('#progressText').textContent = `${d}/${t} · ${msg}`;
    });
    $('#progressText').textContent = `Selesai. Data uji acak (seed ${seed}).`;
    pr.hidden = true; btn.disabled = false;
    $('#benchOut').hidden = false;
    renderBench();
  });

  function renderChart() {
    $('#chart').innerHTML = L.chartSVG(benchResults, { scenario: activeScenario, log: $('#logScale').checked });
  }

  function renderBench() {
    renderChart();
    const sizes = [];
    benchResults.forEach(r => { if (sizes.indexOf(r.size) === -1) sizes.push(r.size); });
    let h = '<thead><tr><th>Kondisi</th><th class="num">n</th><th class="num">Insertion (ms)</th><th class="num">Insertion perbandingan</th><th class="num">Merge (ms)</th><th class="num">Merge perbandingan</th></tr></thead><tbody>';
    Object.keys(L.SCENARIOS).forEach(sc => sizes.forEach(n => {
      const a = benchResults.find(r => r.scenario === sc && r.size === n && r.algo === 'insertion');
      const b = benchResults.find(r => r.scenario === sc && r.size === n && r.algo === 'merge');
      if (a && b) h += `<tr><td>${sc}</td><td class="num">${L.fmtInt(n)}</td><td class="num">${L.fmtMs(a.ms)}</td><td class="num">${L.fmtInt(a.comparisons)}</td><td class="num">${L.fmtMs(b.ms)}</td><td class="num">${L.fmtInt(b.comparisons)}</td></tr>`;
    }));
    $('#benchTable').innerHTML = h + '</tbody>';

    let e = '<caption>Eksponen empiris k pada T(n) ≈ c·n<sup>k</sup> (regresi log–log, n ≥ 1.000)</caption><thead><tr><th>Kondisi</th><th class="num">Insertion Sort</th><th class="num">Merge Sort</th></tr></thead><tbody>';
    Object.keys(L.SCENARIOS).forEach(sc => {
      const k1 = L.fitExponent(benchResults, sc, 'insertion'), k2 = L.fitExponent(benchResults, sc, 'merge');
      e += `<tr><td>${sc}</td><td class="num">${k1 === null ? '-' : k1.toFixed(2)}</td><td class="num">${k2 === null ? '-' : k2.toFixed(2)}</td></tr>`;
    });
    $('#expTable').innerHTML = e + '</tbody>';
  }

  document.querySelectorAll('.tabs [role=tab]').forEach(t => t.addEventListener('click', () => {
    activeScenario = t.dataset.sc;
    document.querySelectorAll('.tabs [role=tab]').forEach(x => x.setAttribute('aria-selected', String(x === t)));
    renderChart();
  }));
  $('#logScale').addEventListener('change', renderChart);

  /* ---------- Unduh ---------- */
  function download(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const fileTag = () => `grafik-${activeScenario}-${$('#logScale').checked ? 'log' : 'linear'}`;
  $('#dlSvg').addEventListener('click', () => {
    download(fileTag() + '.svg', new Blob([$('#chart').innerHTML], { type: 'image/svg+xml' }));
  });
  $('#dlPng').addEventListener('click', () => {
    const svg = $('#chart').innerHTML;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 760 * 2; c.height = 440 * 2;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => download(fileTag() + '.png', b), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  $('#dlMd').addEventListener('click', () => {
    const sizes = [];
    benchResults.forEach(r => { if (sizes.indexOf(r.size) === -1) sizes.push(r.size); });
    let md = `Dataset: ${L.fmtInt(records.length)} baris, data uji dipilih acak (seed ${lastSeed}), median dari ${lastReps} kali jalan.\n\n`;
    Object.keys(L.SCENARIOS).forEach(sc => {
      md += `### ${L.SCENARIOS[sc]}\n\n| n | Insertion Sort (ms) | Insertion Sort (perbandingan) | Merge Sort (ms) | Merge Sort (perbandingan) |\n|---:|---:|---:|---:|---:|\n`;
      sizes.forEach(n => {
        const x = benchResults.find(r => r.scenario === sc && r.size === n && r.algo === 'insertion');
        const y = benchResults.find(r => r.scenario === sc && r.size === n && r.algo === 'merge');
        md += `| ${L.fmtInt(n)} | ${L.fmtMs(x.ms)} | ${L.fmtInt(x.comparisons)} | ${L.fmtMs(y.ms)} | ${L.fmtInt(y.comparisons)} |\n`;
      });
      md += '\n';
    });
    md += '### Eksponen empiris k pada T(n) ≈ c·n^k (regresi log–log, n ≥ 1.000)\n\n| Skenario | Insertion Sort | Merge Sort |\n|---|---:|---:|\n';
    Object.keys(L.SCENARIOS).forEach(sc => {
      const k1 = L.fitExponent(benchResults, sc, 'insertion'), k2 = L.fitExponent(benchResults, sc, 'merge');
      md += `| ${L.SCENARIOS[sc]} | ${k1 === null ? '-' : k1.toFixed(2)} | ${k2 === null ? '-' : k2.toFixed(2)} |\n`;
    });
    download('results.md', new Blob([md], { type: 'text/markdown' }));
  });
  $('#dlJson').addEventListener('click', () => {
    download('benchmark-results.json', new Blob([JSON.stringify({ rows: records.length, results: benchResults }, null, 2)], { type: 'application/json' }));
  });
})();
