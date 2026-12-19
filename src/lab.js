/*
 * lab.js — inti aplikasi (dipakai oleh cli.js, benchmark.js, dan test.js)
 *
 *  1. Algoritma  : Insertion Sort (iteratif) & Merge Sort (rekursif), ditulis sendiri.
 *  2. Strategy   : SortContext memakai objek strategi apa pun yang punya sort(items, stats).
 *  3. Data       : parser CSV sendiri, sampling/bootstrap, pembuat skenario best/average/worst.
 *  4. Benchmark  : pengukuran dengan performance.now() hanya di sekitar pemanggilan sort().
 *  5. Grafik     : pembuat SVG murni (tanpa library).
 *
 *  Tidak ada Array.prototype.sort / localeCompare / library sorting di file ini.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SortLab = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* 1. ALGORITMA                                                        */
  /* Setiap elemen berbentuk { key, ... }. Pembanding: a.key > b.key.   */
  /* `stats` boleh null. Bila ada, stats.comparisons dihitung.          */
  /* ------------------------------------------------------------------ */

  // ITERATIF — Insertion Sort: sisipkan a[i] ke bagian kiri yang sudah terurut
  function insertionSort(a, stats) {
    const n = a.length;
    for (let i = 1; i < n; i++) {
      const tmp = a[i];
      let j = i - 1;
      while (j >= 0) {
        if (stats) stats.comparisons++;
        if (a[j].key > tmp.key) { a[j + 1] = a[j]; j--; }   // geser ke kanan
        else break;
      }
      a[j + 1] = tmp;
    }
    return a;
  }

  // REKURSIF — Merge Sort top-down (divide & conquer), stabil, memakai buffer aux O(n)
  function mergeSort(a, stats) {
    const aux = new Array(a.length);
    mergeSortRec(a, aux, 0, a.length - 1, stats);
    return a;
  }
  function mergeSortRec(a, aux, lo, hi, stats) {
    if (hi <= lo) return;                      // basis rekursi: 0 atau 1 elemen
    const mid = lo + ((hi - lo) >> 1);
    mergeSortRec(a, aux, lo, mid, stats);      // urutkan separuh kiri
    mergeSortRec(a, aux, mid + 1, hi, stats);  // urutkan separuh kanan
    merge(a, aux, lo, mid, hi, stats);         // gabungkan
  }
  function merge(a, aux, lo, mid, hi, stats) {
    for (let k = lo; k <= hi; k++) aux[k] = a[k];
    let i = lo, j = mid + 1;
    for (let k = lo; k <= hi; k++) {
      if (i > mid) a[k] = aux[j++];
      else if (j > hi) a[k] = aux[i++];
      else {
        if (stats) stats.comparisons++;
        if (aux[j].key < aux[i].key) a[k] = aux[j++];   // '<' ketat => stabil
        else a[k] = aux[i++];
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* 2. STRATEGY PATTERN                                                 */
  /* ------------------------------------------------------------------ */
  const InsertionSort = { id: 'insertion', name: 'Insertion Sort', paradigm: 'Iteratif', sort: insertionSort };
  const MergeSort = { id: 'merge', name: 'Merge Sort', paradigm: 'Rekursif', sort: mergeSort };
  const STRATEGIES = [InsertionSort, MergeSort];

  const now = () => performance.now();

  class SortContext {
    constructor(strategy) { this.strategy = strategy; }
    setStrategy(strategy) { this.strategy = strategy; return this; }

    /**
     * Menjalankan strategi aktif pada `items` (input TIDAK diubah).
     * - 1x run terpisah (tidak diukur waktunya) untuk menghitung jumlah perbandingan.
     * - `reps` kali run yang diukur waktunya; hanya baris sort() yang berada di antara
     *   dua pemanggilan performance.now(). Salinan array dibuat SEBELUM stopwatch jalan.
     */
    run(items, { reps = 5 } = {}) {
      const stats = { comparisons: 0 };
      const sorted = items.slice();
      this.strategy.sort(sorted, stats);

      const times = [];
      for (let r = 0; r < reps; r++) {
        const copy = items.slice();
        const t0 = now();
        this.strategy.sort(copy, null);
        const t1 = now();
        times.push(t1 - t0);
      }
      return { algo: this.strategy.id, sorted, comparisons: stats.comparisons, ms: median(times), times };
    }
  }

  function median(xs) {       // tanpa Array.sort: pilih dengan insertion sederhana
    const v = xs.slice();
    for (let i = 1; i < v.length; i++) {
      const t = v[i]; let j = i - 1;
      while (j >= 0 && v[j] > t) { v[j + 1] = v[j]; j--; }
      v[j + 1] = t;
    }
    const m = v.length >> 1;
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }

  // Urut naik + buang duplikat untuk daftar angka kecil (ukuran input dari pengguna); insertion sederhana
  function ascendingUnique(nums) {
    const v = [];
    for (const x of nums) {
      if (v.indexOf(x) !== -1) continue;
      v.push(x);
      let j = v.length - 1;
      while (j > 0 && v[j - 1] > x) { v[j] = v[j - 1]; j--; }
      v[j] = x;
    }
    return v;
  }

  function isSorted(items) {
    for (let i = 1; i < items.length; i++) if (items[i - 1].key > items[i].key) return false;
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* 3. DATA                                                             */
  /* ------------------------------------------------------------------ */

  // Parser CSV (RFC 4180: kutip ganda, koma/baris-baru dalam kutip). Hanya kolom `wanted` disimpan.
  function parseCSV(text, wanted) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    const n = text.length;
    let i = 0, col = 0, field = '', inQ = false;
    let header = null, keep = null, cur = {};
    const hdr = [], out = [];

    const endField = () => {
      if (header === null) hdr.push(field.trim());
      else if (keep[col]) cur[header[col]] = field;
      field = ''; col++;
    };
    const endRow = () => {
      if (header === null) { header = hdr; keep = header.map(h => wanted.indexOf(h) !== -1); }
      else { out.push(cur); cur = {}; }
      col = 0;
    };
    const collecting = () => header === null || keep[col];

    while (i < n) {
      const c = text.charCodeAt(i);
      if (inQ) {
        if (c === 34) {
          if (text.charCodeAt(i + 1) === 34) { if (collecting()) field += '"'; i += 2; continue; }
          inQ = false; i++; continue;
        }
        if (collecting()) field += text[i];
        i++; continue;
      }
      if (c === 34 && field === '') { inQ = true; i++; continue; }
      if (c === 44) { endField(); i++; continue; }
      if (c === 10 || c === 13) {
        if (c === 13 && text.charCodeAt(i + 1) === 10) i++;
        if (!(col === 0 && field === '')) { endField(); endRow(); }
        i++; continue;
      }
      if (collecting()) field += text[i];
      i++;
    }
    if (!(col === 0 && field === '')) { endField(); endRow(); }
    return out;
  }

  // Dataset Spotify Tracks -> record { key, artists, album, track }
  function parseSpotify(text) {
    const rows = parseCSV(text, ['artists', 'album_name', 'track_name']);
    return rows.map(r => ({
      key: (r.artists || '').trim().toLowerCase(),   // kunci urut: nama artis, tak peka huruf besar/kecil
      artists: r.artists || '',
      album: r.album_name || '',
      track: r.track_name || ''
    }));
  }

  // PRNG berbenih (mulberry32) agar data uji reproducible
  function rng(seed) {
    let t = seed >>> 0;
    return function () {
      t = (t + 0x6D2B79F5) >>> 0;
      let x = t;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Ambil `size` record: sampling tanpa pengembalian bila cukup, bootstrap (dengan pengembalian) bila kurang.
  function sampleRecords(records, size, rand) {
    const n = records.length;
    if (size <= n) {
      const idx = new Array(n);
      for (let i = 0; i < n; i++) idx[i] = i;
      const out = new Array(size);
      for (let i = 0; i < size; i++) {            // Fisher–Yates parsial
        const j = i + Math.floor(rand() * (n - i));
        const t = idx[i]; idx[i] = idx[j]; idx[j] = t;
        out[i] = records[idx[i]];
      }
      return out;
    }
    const out = new Array(size);
    for (let i = 0; i < size; i++) out[i] = records[Math.floor(rand() * n)];
    return out;
  }

  const SCENARIOS = {
    best:    'Best case (sudah terurut A–Z)',
    average: 'Average case (acak)',
    worst:   'Worst case (terurut terbalik Z–A)'
  };

  function makeInput(records, size, scenario, seed = 42) {   // seed beda => sampel acak beda
    const base = sampleRecords(records, size, rng(seed + size));
    if (scenario === 'average') return base;
    mergeSort(base, null);                         // pakai Merge Sort buatan sendiri
    if (scenario === 'best') return base;
    base.reverse();                                // worst
    return base;
  }

  /* ------------------------------------------------------------------ */
  /* 4. BENCHMARK                                                        */
  /* ------------------------------------------------------------------ */
  const tick = () => new Promise(r => setTimeout(r, 0));

  async function benchmark(records, opts = {}, onProgress = () => {}) {
    const sizes = ascendingUnique(opts.sizes || [100, 1000, 5000, 10000]);
    const scenarios = opts.scenarios || ['best', 'average', 'worst'];
    const reps = opts.reps || 5;
    const seed = opts.seed || 42;
    const results = [];
    const total = sizes.length * scenarios.length * STRATEGIES.length;
    let done = 0;
    const ctx = new SortContext(InsertionSort);
    for (const scenario of scenarios) {
      for (const size of sizes) {
        const input = makeInput(records, size, scenario, seed);
        for (const strategy of STRATEGIES) {
          const r = ctx.setStrategy(strategy).run(input, { reps });
          results.push({ scenario, size, algo: strategy.id, ms: r.ms, comparisons: r.comparisons, ok: isSorted(r.sorted) });
          done++;
          onProgress(done, total, `${strategy.name} · ${SCENARIOS[scenario]} · n=${size}`);
          await tick();
        }
      }
    }
    return results;
  }

  // Eksponen empiris k pada T(n) ≈ c·n^k lewat regresi linear log–log (n >= 1000 agar noise kecil terbuang)
  function fitExponent(results, scenario, algo, minSize = 1000) {
    const pts = results.filter(r => r.scenario === scenario && r.algo === algo && r.size >= minSize && r.ms > 0);
    if (pts.length < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const p of pts) {
      const x = Math.log(p.size), y = Math.log(p.ms);
      sx += x; sy += y; sxx += x * x; sxy += x * y;
    }
    const m = pts.length;
    return (m * sxy - sx * sy) / (m * sxx - sx * sx);
  }

  /* ------------------------------------------------------------------ */
  /* 5. GRAFIK SVG                                                       */
  /* ------------------------------------------------------------------ */
  const COLORS = { insertion: '#2F4BFF', merge: '#D6246E' };

  function fmtInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function fmtMs(v) {
    if (v === 0) return '<0.001';
    if (v < 0.01) return v.toExponential(1);
    if (v < 1) return v.toFixed(3);
    if (v < 100) return v.toFixed(2);
    return fmtInt(v);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function niceStep(x) {
    const p = Math.pow(10, Math.floor(Math.log10(x)));
    const f = x / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }

  function chartSVG(results, { scenario, log = false, title = '' } = {}) {
    const W = 760, H = 440, L = 80, R = 28, T = 58, B = 62;
    const pts = results.filter(r => r.scenario === scenario);
    const sizes = [];
    for (const p of pts) if (sizes.indexOf(p.size) === -1) sizes.push(p.size);
    if (!sizes.length) return '';
    const positive = pts.map(p => p.ms).filter(v => v > 0);
    const ymaxRaw = Math.max(...pts.map(p => p.ms), 1e-3);
    const yminRaw = Math.max(Math.min(...positive, ymaxRaw), 1e-4);
    const xmin = sizes[0], xmax = sizes[sizes.length - 1];
    const tx = v => (log ? Math.log10(v) : v);
    const X = v => L + (xmax === xmin ? 0.5 : (tx(v) - tx(xmin)) / (tx(xmax) - tx(xmin))) * (W - L - R);

    let y0, y1; const yticks = [];
    if (log) {
      y0 = Math.floor(Math.log10(yminRaw)); y1 = Math.ceil(Math.log10(ymaxRaw)); if (y1 === y0) y1++;
      for (let e = y0; e <= y1; e++) yticks.push(Math.pow(10, e));
    } else {
      const step = niceStep(ymaxRaw / 5);
      y0 = 0; y1 = Math.ceil(ymaxRaw / step) * step;
      for (let v = 0; v <= y1 + step * 1e-6; v += step) yticks.push(v);
    }
    const Y = v => {
      const t = log ? Math.log10(Math.max(v, 1e-4)) : v;
      return H - B - ((t - y0) / (y1 - y0)) * (H - T - B);
    };

    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'IBM Plex Sans',Arial,sans-serif">`;
    s += `<rect width="${W}" height="${H}" fill="#ffffff"/>`;
    s += `<text x="${L}" y="26" font-size="16" font-weight="700" fill="#1B1F3B">${esc(title || SCENARIOS[scenario])}</text>`;
    s += `<text x="${L}" y="44" font-size="11.5" fill="#5B6182">Waktu eksekusi (median) vs ukuran input${log ? ' — skala log–log' : ' — skala linear'}</text>`;
    for (const v of yticks) {
      const y = Y(v);
      s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#E3E6F2"/>`;
      s += `<text x="${L - 8}" y="${y + 4}" font-size="11" text-anchor="end" fill="#5B6182">${fmtMs(v)}</text>`;
    }
    for (const v of sizes) {
      const x = X(v);
      s += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - B}" stroke="#F0F2F9"/>`;
      s += `<text x="${x}" y="${H - B + 18}" font-size="11" text-anchor="middle" fill="#5B6182">${fmtInt(v)}</text>`;
    }
    s += `<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#1B1F3B"/><line x1="${L}" x2="${L}" y1="${T}" y2="${H - B}" stroke="#1B1F3B"/>`;
    s += `<text x="${(L + W - R) / 2}" y="${H - 14}" font-size="12" text-anchor="middle" fill="#1B1F3B">Ukuran input n (jumlah lagu)</text>`;
    s += `<text transform="translate(18 ${(T + H - B) / 2}) rotate(-90)" font-size="12" text-anchor="middle" fill="#1B1F3B">Waktu (ms)</text>`;
    let lx = W - R - 310;
    for (const st of STRATEGIES) {
      const series = pts.filter(p => p.algo === st.id);
      if (!series.length) continue;
      const path = series.map(p => `${X(p.size).toFixed(1)},${Y(p.ms).toFixed(1)}`).join(' ');
      s += `<polyline points="${path}" fill="none" stroke="${COLORS[st.id]}" stroke-width="2.5" stroke-linejoin="round"/>`;
      for (const p of series) s += `<circle cx="${X(p.size).toFixed(1)}" cy="${Y(p.ms).toFixed(1)}" r="3.8" fill="${COLORS[st.id]}"><title>${st.name}, n=${fmtInt(p.size)}: ${fmtMs(p.ms)} ms</title></circle>`;
      s += `<rect x="${lx}" y="16" width="14" height="4" fill="${COLORS[st.id]}"/><text x="${lx + 20}" y="22" font-size="12" fill="#1B1F3B">${st.name} (${st.paradigm.toLowerCase()})</text>`;
      lx += 160;
    }
    return s + '</svg>';
  }

  return {
    insertionSort, mergeSort, InsertionSort, MergeSort, STRATEGIES, SortContext,
    isSorted, median, ascendingUnique, parseCSV, parseSpotify, rng, sampleRecords, makeInput,
    SCENARIOS, benchmark, fitExponent, chartSVG, fmtMs, fmtInt, COLORS
  };
});
