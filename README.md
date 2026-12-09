# Pengurutan Katalog Lagu Berdasarkan Nama Artis: Shell Sort (Iteratif) vs Merge Sort (Rekursif)

> **Studi kasus no. 12 — Spotify Tracks Dataset** · Kolom dipakai: `artists` (kunci urut), `album_name`, `track_name`

## Anggota Kelompok

| NIM | Nama Lengkap |
|---|---|
| `<109092500019>` | `<Apriani Putri>` |
| `<109092500020>` | `<Pasya Putri Maharani>` |
| `<109092500027>` | `<Ifah Yogiana Putri>` |

Kelas: `<S1SE 09-01>` · Dosen pengampu: `<Maryona Septiara>`

---

## 1. Deskripsi Studi Kasus

Sebagai pengguna aplikasi musik, saya ingin mengurutkan daftar lagu berdasarkan nama artis, sehingga saya bisa menjelajahi katalog secara alfabetis.

Data uji berasal dari **Spotify Tracks Dataset** ([Kaggle: maharshipandya/-spotify-tracks-dataset](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset)), sekitar 114 ribu baris lagu. Kolom yang dipakai:

| Kolom | Peran |
|---|---|
| `artists` | **Kunci pengurutan** (A–Z, tidak peka huruf besar/kecil). Pada lagu kolaborasi, nama artis dipisah `;` dan seluruh string dipakai sebagai satu kunci. |
| `album_name`, `track_name` | Kolom pendukung yang ditampilkan di tabel hasil. |

Fitur yang dibangun:

- Mengurutkan daftar lagu berdasarkan nama artis (A–Z) dengan **mode algoritma yang bisa dipilih pengguna** (Shell Sort atau Merge Sort).
- Menampilkan **waktu eksekusi dan jumlah perbandingan** setiap pengurutan.
- Kedua algoritma dipanggil lewat **satu antarmuka yang sama (Strategy Pattern)**, sehingga bisa ditukar tanpa mengubah kode pemanggil.
- Uji running time pada berbagai ukuran input (100 – 100.000) untuk skenario best, average, dan worst case, lengkap dengan grafik.

Ketentuan tugas yang dipenuhi: kedua algoritma ditulis sendiri (tidak memakai `Array.sort()` atau library sorting); waktu diukur dengan `performance.now()` hanya di sekitar pemanggilan fungsi sort; data uji berasal dari dataset asli (sampling untuk n kecil, bootstrap bila n melebihi jumlah baris).

---

## 2. Deskripsi Algoritma dan Relevansinya

### 2.1 Shell Sort (iteratif)

Shell Sort adalah generalisasi *insertion sort*: elemen dibandingkan dan ditukar pada jarak (*gap*) `h`, bukan hanya bersebelahan. Gap diperkecil bertahap sampai `h = 1`. Pada tahap awal, elemen yang letaknya jauh dari posisi akhirnya sudah bisa "melompat" cepat, sehingga ketika `h = 1` data sudah hampir terurut dan insertion sort bekerja hampir linear.

Implementasi memakai **gap Knuth** (`1, 4, 13, 40, …`, `h = 3h + 1`) dan murni **iteratif** (tiga loop bersarang, tanpa rekursi):

```js
for (; h >= 1; h = (h - 1) / 3)
  for (let i = h; i < n; i++) {
    const tmp = a[i]; let j = i;
    while (j >= h && a[j - h].key > tmp.key) { a[j] = a[j - h]; j -= h; }
    a[j] = tmp;
  }
```

Sifat: *in-place* (memori tambahan O(1)), **tidak stabil**.

### 2.2 Merge Sort (rekursif)

Merge Sort memakai strategi *divide and conquer*: bagi array menjadi dua bagian, urutkan masing-masing **secara rekursif**, lalu gabungkan dua bagian terurut dengan proses *merge* linear. Basis rekursi: array berukuran 0 atau 1.

```js
function mergeSortRec(a, aux, lo, hi) {
  if (hi <= lo) return;
  const mid = lo + ((hi - lo) >> 1);
  mergeSortRec(a, aux, lo, mid);
  mergeSortRec(a, aux, mid + 1, hi);
  merge(a, aux, lo, mid, hi);
}
```

Sifat: butuh buffer tambahan O(n), **stabil** (lagu dengan artis sama tetap dalam urutan semula), kedalaman rekursi hanya ⌈log₂ n⌉ sehingga aman untuk 100.000+ data.

### 2.3 Mengapa relevan dengan studi kasus ini?

- Kunci urut berupa **string** (nama artis) dan banyak nilai yang berulang (satu artis punya banyak lagu). Kedua algoritma hanya butuh operasi pembanding `<`/`>`, sehingga cocok untuk data berkunci string.
- Katalog lagu bisa **bertambah dan sering disajikan dalam kondisi sebagian terurut** (misalnya hasil impor yang sudah dikelompokkan per artis). Shell Sort relevan karena memanfaatkan keterurutan awal.
- Katalog layanan streaming dapat **sangat besar**; Merge Sort relevan karena menjamin O(n log n) pada semua kondisi data dan **stabil**, sehingga pengurutan lanjutan (misalnya artis lalu album) tidak merusak urutan sebelumnya.
- Perbandingan keduanya memperlihatkan *trade-off* nyata: kecepatan dan jaminan waktu (Merge Sort) vs. hemat memori (Shell Sort, *in-place*).

### 2.4 Strategy Pattern

```
         ┌────────────────────┐        ┌─────────────────────────┐
 UI ───► │    SortContext     │──────► │ strategi: sort(items,   │
         │ setStrategy(), run │        │           stats)        │
         └────────────────────┘        └───────────┬─────────────┘
                                          ┌────────┴────────┐
                                    ShellSort           MergeSort
                                    (iteratif)          (rekursif)
```

`app.js` hanya memanggil `ctx.setStrategy(strategi).run(data)`. Menambah algoritma baru cukup membuat objek `{ id, name, paradigm, sort }` tanpa mengubah kode pemanggil.

---

## 3. Struktur Repositori

```
Nama_Kelas_Judul/
├── README.md
├── screenshots/                 # screenshot aplikasi & grafik untuk README
├── results/                     # keluaran benchmark (JSON + tabel markdown)
└── src/
    ├── index.html  style.css  app.js    # antarmuka web
    ├── lab.js                           # algoritma, Strategy, data, benchmark, grafik SVG
    ├── benchmark.js                     # benchmark via Node.js (menghasilkan grafik + tabel)
    ├── test.js                          # uji kebenaran algoritma
    └── data/
        ├── sample_spotify_tracks.csv    # contoh kecil (40 baris) agar app langsung jalan
        └── dataset.csv                  # <-- letakkan dataset Kaggle di sini (tidak disertakan)
```

---

## 4. Cara Menjalankan

**Prasyarat:** browser modern; Node.js ≥ 16 (hanya untuk benchmark/uji via terminal).

1. **Unduh dataset** dari Kaggle ([tautan](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset)), simpan sebagai `src/data/dataset.csv`.
2. **Jalankan aplikasi web** (tanpa instalasi package):
   ```bash
   cd src
   python -m http.server 8000      # atau: npx serve .
   ```
   Buka `http://localhost:8000`. (`index.html` juga bisa dibuka langsung dengan klik dua kali.)
3. Di halaman, **muat `dataset.csv`** lewat tombol *Muat dataset*. Tanpa langkah ini aplikasi memakai 40 baris contoh.
4. **Uji kebenaran algoritma:** `node src/test.js`
5. **Benchmark lewat terminal** (menghasilkan grafik dan tabel otomatis):
   ```bash
   node src/benchmark.js src/data/dataset.csv 5
   ```
   Keluaran: `results/benchmark-results.json`, `results/results.md`, dan `screenshots/grafik-*.svg`.

---

## 5. Screenshot Aplikasi

> Ambil screenshot dari aplikasi yang berjalan di komputer Anda dan simpan di folder `screenshots/` dengan nama berikut.

| Gambar | Penjelasan |
|---|---|
| `![Halaman utama](screenshots/01-halaman-utama.png)` | Halaman utama: muat dataset dan pilih algoritma, jumlah data, serta kondisi data awal. |
| `![Hasil Shell Sort](screenshots/02-hasil-shell-sort.png)` | Hasil pengurutan Shell Sort: waktu, jumlah perbandingan, status terurut, dan tabel artis A–Z. |
| `![Perbandingan](screenshots/03-bandingkan-keduanya.png)` | Mode *Bandingkan keduanya*: dua algoritma dijalankan pada data yang sama. |
| `![Benchmark](screenshots/04-benchmark.png)` | Hasil benchmark: grafik, tabel waktu, dan tabel eksponen empiris. |

---

## 6. Analisis Efisiensi

### 6.1 Metodologi pengujian

- **Data uji:** diambil dari `artists` pada dataset asli. Ukuran n = 100, 1.000, 5.000, 10.000, 50.000, 100.000. Untuk n ≤ jumlah baris dipakai sampling tanpa pengembalian; bila n lebih besar dipakai bootstrap. Seed tetap (reproducible).
- **Skenario:** *best* (sudah terurut A–Z), *average* (acak), *worst* (terurut terbalik Z–A). Data terurut dibuat dengan Merge Sort buatan sendiri.
- **Pengukuran:** `performance.now()` hanya di sekitar satu pemanggilan `sort()`; salinan array dibuat sebelum stopwatch dimulai; penghitungan jumlah perbandingan dilakukan pada run terpisah agar tidak memengaruhi waktu. Hasil = **median dari 5 kali jalan**.
- **Lingkungan:** `<CPU, RAM, OS, browser/Node versi>` ← *isi sesuai komputer Anda*.

### 6.2 Hasil dan grafik

> Jalankan `node src/benchmark.js src/data/dataset.csv 5`, lalu tempel isi `results/results.md` di bawah ini dan sertakan grafiknya.

<!-- TEMPEL results/results.md DI SINI -->

**Grafik running time** (skala linear dan log–log; log–log memperlihatkan perbedaan pada n kecil):

| Best case | Average case | Worst case |
|---|---|---|
| ![best](screenshots/grafik-best-linear.svg) | ![average](screenshots/grafik-average-linear.svg) | ![worst](screenshots/grafik-worst-linear.svg) |
| ![best log](screenshots/grafik-best-log.svg) | ![average log](screenshots/grafik-average-log.svg) | ![worst log](screenshots/grafik-worst-log.svg) |

### 6.3 Kelas kompleksitas (analisis teoritis)

| Algoritma | Best case | Average case | Worst case | Memori tambahan | Stabil |
|---|---|---|---|---|---|
| Shell Sort (iteratif, gap Knuth) | O(n log n) | bergantung pada gap; empiris ≈ O(n^1,25) – O(n^1,5) | **Θ(n^1,5)** | O(1) | Tidak |
| Merge Sort (rekursif) | **Θ(n log n)** | **Θ(n log n)** | **Θ(n log n)** | O(n) | Ya |

**Merge Sort.** Relasi rekurensi `T(n) = 2T(n/2) + Θ(n)` (dua sub-masalah setengah ukuran, ditambah merge linear). Menurut Master Theorem (kasus 2), `T(n) = Θ(n log n)` pada semua kondisi data, karena pembagian selalu simetris dan merge selalu memproses semua elemen. Jumlah perbandingan berada antara ½·n·log₂n (data terurut) dan n·log₂n − n + 1 (kasus terburuk).

**Shell Sort.** Dengan gap Knuth terdapat ≈ log₃ n putaran gap. Pada data yang sudah terurut, setiap putaran hanya melakukan n perbandingan tanpa pergeseran, jadi totalnya O(n log n). Batas atas terburuk untuk gap Knuth adalah Θ(n^1,5) (Pratt/Knuth). Kompleksitas rata-rata Shell Sort tidak punya rumus tertutup untuk gap ini, sehingga dipastikan lewat eksponen empiris.

> Catatan: biaya membandingkan dua string bergantung pada panjang awalan yang sama. Untuk nama artis (pendek, awalan bersama biasanya pendek) biaya ini dianggap konstan, sehingga hitungan di atas dalam satuan "jumlah perbandingan".

### 6.4 Kelas kompleksitas hasil empiris

Eksponen `k` pada `T(n) ≈ c·n^k` diperoleh dari regresi linear pada skala log–log (n ≥ 1.000). Nilai `k ≈ 1` (sedikit di atas 1 karena faktor log n) menunjukkan O(n log n); `k` mendekati 1,5 menunjukkan O(n^1,5).

| Skenario | k Shell Sort | k Merge Sort | Kelas empiris Shell | Kelas empiris Merge |
|---|---|---|---|---|
| Best | `<isi>` | `<isi>` | `<isi>` | `<isi>` |
| Average | `<isi>` | `<isi>` | `<isi>` | `<isi>` |
| Worst | `<isi>` | `<isi>` | `<isi>` | `<isi>` |

### 6.5 Analisis perbandingan

> Bagian ini **harus Anda lengkapi dengan angka hasil benchmark sendiri**. Kerangka argumen di bawah mengikuti teori; sesuaikan dengan apa yang benar-benar terjadi pada data Anda (jika hasil menyimpang dari teori, jelaskan penyebabnya).

1. **Kesesuaian dengan teori.** Bandingkan kemiringan garis pada grafik log–log dengan tabel 6.3. Merge Sort diharapkan hampir identik di ketiga skenario (selisih hanya dari pola akses memori dan jumlah perbandingan), sedangkan Shell Sort berubah menurut kondisi data. `<tuliskan angka k Anda>`.
2. **Best case (sudah terurut).** Shell Sort hanya membuat satu pass perbandingan per gap tanpa pergeseran, jumlah perbandingannya sekitar n·log₃ n. Merge Sort tetap membagi hingga elemen tunggal, tetapi setiap merge selesai setelah sisi kiri habis, yaitu sekitar separuh perbandingan maksimum. Bandingkan jumlah perbandingan dan waktu pada n = 100.000: `<angka>`.
3. **Average case (acak).** Ini kondisi paling realistis untuk katalog yang baru diimpor. Merge Sort diperkirakan lebih cepat dan selisihnya melebar seiring n, karena pertumbuhan n log n lebih lambat daripada n^1,25–n^1,5. `<angka>`.
4. **Worst case (terbalik).** Untuk Shell Sort, data terbalik bukan selalu kasus terburuk absolut untuk gap Knuth, karena putaran gap besar sudah membongkar urutan terbalik sebelum `h = 1`. Jelaskan apakah hasil Anda memperlihatkan hal ini. `<angka>`.
5. **Jumlah perbandingan vs waktu.** Waktu tidak hanya ditentukan oleh perbandingan: Merge Sort menulis ke buffer dan mengakses memori berurutan (ramah cache), sedangkan Shell Sort pada gap besar melompat-lompat di memori (kurang ramah cache). Bandingkan rasio perbandingan dengan rasio waktu.
6. **Ukuran kecil.** Pada n = 100 selisih sangat kecil (sub-milidetik) dan dipengaruhi *noise* pengukuran/JIT; karena itu grafik log–log dan median dari beberapa ulangan dipakai.
7. **Kesimpulan.** `<Algoritma mana yang lebih unggul untuk katalog lagu dan kapan?>`

---

## 7. Mini ADR (Architecture Decision Record)

**ADR-001 — Pilihan algoritma pengurutan utama untuk fitur "urutkan berdasarkan nama artis"**

- **Status:** Diusulkan (tinjau ulang setelah data benchmark Bagian 6 terisi)
- **Konteks:** Aplikasi musik perlu mengurutkan katalog hingga ratusan ribu lagu berdasarkan nama artis, dijalankan di sisi klien (browser). Pertanyaannya: apakah Shell Sort cukup layak dipakai dibanding Merge Sort yang butuh memori tambahan O(n)?
- **Pilihan yang dipertimbangkan:**

  | Kriteria | Shell Sort | Merge Sort |
  |---|---|---|
  | Waktu terburuk | Θ(n^1,5) (gap Knuth) | Θ(n log n), terjamin |
  | Memori tambahan | O(1), in-place | O(n) |
  | Stabilitas | Tidak stabil | Stabil |
  | Kesederhanaan kode | Sangat sederhana, tanpa rekursi | Sedikit lebih panjang, ada buffer |
  | Risiko | Waktu bisa melonjak pada pola data tertentu | Tambahan memori |

- **Pertimbangan ruang (memori):** untuk n = 114.000 record, buffer Merge Sort hanya berisi **referensi** (pointer) ke objek lagu, sekitar 114.000 × 8 byte ≈ 0,9 MB. Ini kecil dibanding data lagu itu sendiri (puluhan MB) dan tidak menjadi kendala di perangkat modern, termasuk ponsel.
- **Keputusan:** **Merge Sort sebagai algoritma bawaan**, Shell Sort tetap tersedia sebagai strategi alternatif lewat Strategy Pattern. Alasan utama: (1) jaminan O(n log n) pada semua kondisi data, (2) stabil, sehingga pengurutan sekunder berdasarkan album atau lagu tidak merusak urutan artis, (3) biaya memori O(n) berupa pointer relatif kecil.
- **Kapan Shell Sort cukup layak?** Pada n kecil sampai menengah (kira-kira ≤ 10⁴), pada lingkungan dengan memori sangat terbatas (*embedded*), atau bila data hampir selalu sudah terurut. Pada kondisi itu selisih waktunya kecil sedangkan kodenya lebih sederhana dan tanpa alokasi memori.
- **Konsekuensi:** Aplikasi menyimpan satu array bantu saat mengurutkan; bila butuh pengurutan kunci ganda, Merge Sort dapat dipakai bertingkat berkat sifat stabilnya. Strategy Pattern memungkinkan keputusan ini diubah tanpa menyentuh kode UI.
- **Bukti pendukung:** isi dengan angka dari Bagian 6 (mis. rasio waktu Shell/Merge pada n = 100.000 untuk skenario average).

---

## 8. Referensi

1. Shell, D. L. (1959). *A high-speed sorting procedure*. Communications of the ACM, 2(7), 30–32.
2. Knuth, D. E. (1998). *The Art of Computer Programming, Vol. 3: Sorting and Searching* (2nd ed.). Addison-Wesley.
3. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. (Bab Merge Sort dan Master Theorem)
4. Sedgewick, R., & Wayne, K. (2011). *Algorithms* (4th ed.). Addison-Wesley. (Shell Sort dan Merge Sort)
5. Levitin, A. (2012). *Introduction to the Design and Analysis of Algorithms* (3rd ed.). Pearson.
6. Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design Patterns*. Addison-Wesley. (Strategy Pattern)
7. Pandya, M. *Spotify Tracks Dataset*. Kaggle. https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset
8. MDN Web Docs. *Performance.now()*. https://developer.mozilla.org/en-US/docs/Web/API/Performance/now
