# Pengurutan Katalog Lagu Berdasarkan Nama Artis: Insertion Sort (Iteratif) vs Merge Sort (Rekursif)

> **Studi kasus no. 12 — Spotify Tracks Dataset** · Kolom dipakai: `artists` (kunci urut), `album_name`, `track_name`
> *(Revisi dosen: algoritma iteratif memakai Insertion Sort; ukuran input pada uji running time dimasukkan sendiri dan datanya dipilih acak dari dataset.)*

## Anggota Kelompok

| NIM | Nama Lengkap |
|---|---|
| `<109092500019>` | `<Apriani Putri>` |
| `<109092500020>` | `<Pasya Putri Maharani>` |
| `<109092500027>` | `<Ifah Yogiana Putri>` |

Kelas: `<S1SE-09-01>` · Dosen pengampu: `<Maryona Septiara, S.Pd., M.Kom.>`

---

## 1. Deskripsi Studi Kasus

Sebagai pengguna aplikasi musik, saya ingin mengurutkan daftar lagu berdasarkan nama artis, sehingga saya bisa menjelajahi katalog secara alfabetis.

Data uji berasal dari **Spotify Tracks Dataset** ([Kaggle: maharshipandya/-spotify-tracks-dataset](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset)), sekitar 114 ribu baris lagu.

| Kolom | Peran |
|---|---|
| `artists` | **Kunci pengurutan** (A–Z, tidak peka huruf besar/kecil). Pada lagu kolaborasi, nama artis dipisah `;` dan seluruh string dipakai sebagai satu kunci. |
| `album_name`, `track_name` | Kolom pendukung yang ditampilkan di hasil. |

Fitur program (terminal):

- Mengurutkan daftar lagu berdasarkan nama artis (A–Z) dengan **algoritma yang bisa dipilih** (Insertion Sort atau Merge Sort).
- Menampilkan **waktu eksekusi dan jumlah perbandingan** setiap pengurutan.
- Kedua algoritma dipanggil lewat **satu antarmuka yang sama (Strategy Pattern)**.
- **Ukuran input dimasukkan sendiri oleh pengguna** (lewat opsi `--n` / `--sizes`, atau diketik saat program menanyakannya). Datanya **dipilih acak** dari dataset asli; tiap eksekusi memakai sampel acak berbeda (seed ditampilkan agar bisa diulang dengan `--seed`).
- Uji running time pada skenario best, average, dan worst case, lengkap dengan tabel dan grafik.

Ketentuan tugas yang dipenuhi: kedua algoritma ditulis sendiri (tanpa `Array.sort()` atau library sorting); waktu diukur dengan `performance.now()` hanya di sekitar pemanggilan fungsi sort; data uji berasal dari dataset asli (sampling acak; bootstrap bila n melebihi jumlah baris).

---

## 2. Deskripsi Algoritma dan Relevansinya

### 2.1 Insertion Sort (iteratif)

Insertion Sort membangun bagian terurut dari kiri ke kanan. Untuk setiap elemen `a[i]`, elemen itu disisipkan ke posisi yang tepat di antara `a[0..i-1]` yang sudah terurut, dengan menggeser elemen yang lebih besar satu langkah ke kanan. Implementasinya murni **iteratif** (dua loop bersarang):

```js
for (let i = 1; i < n; i++) {
  const tmp = a[i]; let j = i - 1;
  while (j >= 0 && a[j].key > tmp.key) { a[j + 1] = a[j]; j--; }
  a[j + 1] = tmp;
}
```

Sifat: *in-place* (memori tambahan O(1)), **stabil**, adaptif (cepat pada data yang hampir terurut).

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

Sifat: butuh buffer tambahan O(n), **stabil**, kedalaman rekursi ⌈log₂ n⌉ sehingga aman untuk data besar.

### 2.3 Mengapa relevan dengan studi kasus ini?

- Kunci urut berupa **string** (nama artis) dengan banyak nilai berulang (satu artis banyak lagu). Kedua algoritma hanya butuh pembanding `<`/`>` dan **stabil**, sehingga lagu dari artis yang sama tidak berpindah urutan relatifnya.
- Katalog lagu sering diimpor dalam kondisi **sudah atau hampir terurut** (misalnya dikelompokkan per artis). Insertion Sort relevan karena sangat cepat (O(n)) pada kondisi ini dan hemat memori.
- Katalog layanan streaming bisa **sangat besar** dan acak. Merge Sort relevan karena menjamin O(n log n) pada semua kondisi data.
- Perbandingan keduanya memperlihatkan *trade-off* nyata: kesederhanaan dan hemat memori (Insertion Sort) vs. skalabilitas dan jaminan waktu (Merge Sort).

### 2.4 Strategy Pattern

```
         ┌────────────────────┐        ┌─────────────────────────┐
 CLI ──► │    SortContext     │──────► │ strategi: sort(items,   │
         │ setStrategy(), run │        │           stats)        │
         └────────────────────┘        └───────────┬─────────────┘
                                          ┌────────┴────────┐
                                   InsertionSort         MergeSort
                                    (iteratif)           (rekursif)
```

`cli.js` hanya memanggil `ctx.setStrategy(strategi).run(data)`. Menambah algoritma baru cukup membuat objek `{ id, name, paradigm, sort }` tanpa mengubah kode pemanggil.

---

## 3. Struktur Repositori

```
Nama_Kelas_Judul/
├── README.md
├── screenshots/                 # screenshot terminal & grafik untuk README
├── results/                     # keluaran benchmark (JSON + tabel markdown)
└── src/
    ├── index.html  style.css  app.js    # antarmuka web (opsional)
    ├── lab.js                           # algoritma, Strategy, data, benchmark, grafik SVG
    ├── cli.js                           # program utama di terminal (sort / compare / table / bench)
    ├── benchmark.js                     # benchmark penuh (menghasilkan grafik + tabel)
    ├── test.js                          # uji kebenaran algoritma
    └── data/
        ├── sample_spotify_tracks.csv    # contoh kecil (40 baris) untuk uji cepat
        └── dataset.csv                  # <-- letakkan dataset Kaggle di sini (tidak disertakan)
```

---

## 4. Cara Menjalankan

Aplikasi utama berbasis **web** (HTML/CSS/JavaScript murni, tanpa instalasi package). Versi terminal tersedia sebagai pelengkap.

### 4.1 Menjalankan versi web

1. **Unduh dataset** dari Kaggle ([tautan](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset)); ekstrak dan simpan `dataset.csv` (lokasi bebas, mis. `src/data/`).
2. **Jalankan server lokal** (salah satu):
   - VS Code: pasang extension *Live Server*, klik kanan `src/index.html` → *Open with Live Server*.
   - Terminal: `cd src` lalu `python -m http.server 8000` (atau `npx serve .`), buka `http://localhost:8000`.
   - Atau klik dua kali `src/index.html`.
3. **Bagian Data:** klik *Choose File*, pilih `dataset.csv`. Status berubah menjadi "dataset.csv: ±114.000 baris dimuat".
4. **Bagian Urutkan:** pilih algoritma, **ketik jumlah lagu (n)**, pilih kondisi data, klik *Urutkan* atau *Bandingkan keduanya*. Data dipilih acak dan berbeda setiap klik.
5. **Bagian Uji running time:** **ketik ukuran input sendiri** (dipisah koma, mis. `100,1000,5000,10000`), klik *Jalankan benchmark*. Setelah selesai, gunakan tombol unduh: grafik (SVG/PNG), tabel (Markdown), dan data (JSON).

### 4.2 Menjalankan versi terminal (pelengkap)

Prasyarat: Node.js ≥ 16.

```bash
node src/test.js                                                        # uji kebenaran
node src/cli.js compare src/data/dataset.csv --n 5000 --scenario worst  # bandingkan
node src/cli.js table   src/data/dataset.csv --sizes 10,100,1000,10000  # tabel perbandingan
node src/cli.js bench   src/data/dataset.csv --sizes 100,1000,5000,10000,30000 --reps 3
```

Opsi: `--algo insertion|merge`, `--n`, `--sizes a,b,c`, `--scenario average|best|worst`, `--reps`, `--show`, `--seed`.

> **Peringatan waktu:** Insertion Sort berkompleksitas O(n²). Pada data terbalik (worst), n = 30.000 membutuhkan sekitar belasan detik per kali jalan dan n = 100.000 bisa beberapa menit; di browser tab akan terasa macet. Untuk ukuran besar gunakan `--reps 1` atau `3` (terminal lebih disarankan).
> Waktu di browser dibulatkan sekitar 0,1 ms, sehingga untuk n kecil hasil terminal lebih teliti.

---

## 5. Screenshot Aplikasi

> Ambil screenshot dari aplikasi web yang berjalan dengan dataset asli, simpan di `screenshots/`.

| Gambar | Penjelasan |
|---|---|
| `![Halaman utama](screenshots/01-halaman-utama.png)` | Halaman utama setelah `dataset.csv` dimuat (status ±114.000 baris). |
| `![Urutkan](screenshots/02-urutkan.png)` | Hasil pengurutan: waktu, jumlah perbandingan, status terurut, dan tabel artis A–Z. |
| `![Bandingkan](screenshots/03-bandingkan.png)` | Mode *Bandingkan keduanya* pada data acak yang sama. |
| `![Benchmark](screenshots/04-benchmark.png)` | Ukuran input yang diketik sendiri, grafik running time, dan tabel hasil. |
| `![Eksponen](screenshots/05-eksponen.png)` | Tabel eksponen empiris untuk menentukan kelas kompleksitas. |

---

## 6. Analisis Efisiensi

### 6.1 Metodologi pengujian

- **Ukuran input:** dimasukkan sendiri oleh penguji (contoh: 100, 1.000, 5.000, 10.000, 30.000, …).
- **Data uji:** dipilih **acak** dari kolom `artists` dataset asli (sampling tanpa pengembalian; bootstrap bila n lebih besar dari jumlah baris). Seed acak dicatat: `<seed>` ← *isi dari keluaran program*.
- **Skenario:** *best* (sudah terurut A–Z), *average* (acak), *worst* (terurut terbalik Z–A). Data terurut dibuat dengan Merge Sort buatan sendiri.
- **Pengukuran:** `performance.now()` hanya di sekitar satu pemanggilan `sort()`; salinan array dibuat sebelum stopwatch dimulai; jumlah perbandingan dihitung pada run terpisah. Hasil = **median dari beberapa kali jalan**.
- **Lingkungan:** `<CPU, RAM, OS, versi Node.js>` ← *isi sesuai komputer Anda*.

### 6.2 Hasil dan grafik

> Jalankan benchmark di web (bagian 4.1), klik *Unduh tabel (Markdown)*, lalu tempel isinya di bawah ini. Simpan grafik (tombol *Unduh grafik*) ke folder `screenshots/` dengan nama seperti di bawah.

<!-- TEMPEL results/results.md DI SINI -->

**Grafik running time** (linear dan log–log):

| Best case | Average case | Worst case |
|---|---|---|
| ![best](screenshots/grafik-best-linear.svg) | ![average](screenshots/grafik-average-linear.svg) | ![worst](screenshots/grafik-worst-linear.svg) |
| ![best log](screenshots/grafik-best-log.svg) | ![average log](screenshots/grafik-average-log.svg) | ![worst log](screenshots/grafik-worst-log.svg) |

### 6.3 Kelas kompleksitas (analisis teoritis)

| Algoritma | Best case | Average case | Worst case | Memori tambahan | Stabil |
|---|---|---|---|---|---|
| Insertion Sort (iteratif) | **Θ(n)** (sudah terurut) | **Θ(n²)** | **Θ(n²)** (terbalik) | O(1) | Ya |
| Merge Sort (rekursif) | **Θ(n log n)** | **Θ(n log n)** | **Θ(n log n)** | O(n) | Ya |

**Insertion Sort.** Pada data terurut, loop dalam berhenti seketika sehingga hanya ada n − 1 perbandingan → Θ(n). Pada data terbalik, elemen ke-i dibandingkan dengan semua i elemen sebelumnya: n(n−1)/2 perbandingan → Θ(n²). Pada data acak, rata-rata setiap elemen bergeser separuh jarak: ≈ n²/4 perbandingan → Θ(n²).

**Merge Sort.** Relasi rekurensi `T(n) = 2T(n/2) + Θ(n)`. Menurut Master Theorem (kasus 2), `T(n) = Θ(n log n)` pada semua kondisi data, karena pembagian selalu simetris dan merge selalu memproses semua elemen. Jumlah perbandingan antara ½·n·log₂n (data terurut) dan n·log₂n − n + 1.

> Biaya membandingkan dua string bergantung pada panjang awalan yang sama. Untuk nama artis (pendek) biaya ini dianggap konstan, sehingga analisis dalam satuan "jumlah perbandingan".

### 6.4 Kelas kompleksitas hasil empiris

Eksponen `k` pada `T(n) ≈ c·n^k` diperoleh dari regresi linear pada skala log–log (n ≥ 1.000). `k ≈ 1` menunjukkan O(n) / O(n log n); `k ≈ 2` menunjukkan O(n²).

| Skenario | k Insertion Sort | k Merge Sort | Kelas empiris Insertion | Kelas empiris Merge |
|---|---|---|---|---|
| Best | `<isi>` | `<isi>` | `<isi>` | `<isi>` |
| Average | `<isi>` | `<isi>` | `<isi>` | `<isi>` |
| Worst | `<isi>` | `<isi>` | `<isi>` | `<isi>` |

### 6.5 Analisis perbandingan

> Bagian ini **harus Anda lengkapi dengan angka hasil benchmark sendiri**. Kerangka argumen mengikuti teori; sesuaikan dengan hasil Anda dan jelaskan bila ada yang menyimpang.

1. **Kesesuaian dengan teori.** Bandingkan kemiringan garis pada grafik log–log dengan tabel 6.3: Insertion Sort pada average/worst case diharapkan `k ≈ 2`, pada best case `k ≈ 1`; Merge Sort `k ≈ 1` di semua kondisi. `<tuliskan angka k Anda>`.
2. **Best case (sudah terurut).** Insertion Sort hanya melakukan n − 1 perbandingan tanpa pergeseran dan diperkirakan **lebih cepat** daripada Merge Sort, yang tetap membagi sampai elemen tunggal dan menyalin ke buffer. Bandingkan jumlah perbandingan dan waktu pada n terbesar: `<angka>`.
3. **Average case (acak).** Kondisi paling realistis. Merge Sort diperkirakan jauh lebih cepat dan selisihnya melebar kuadratik terhadap n (Θ(n²) vs Θ(n log n)). Titik temu (n di mana Merge Sort mulai lebih cepat): `<angka>`.
4. **Worst case (terbalik).** Insertion Sort mencapai batas n(n−1)/2 perbandingan; waktunya melonjak tajam (lihat peringatan waktu). Merge Sort hampir tidak terpengaruh. `<angka>`.
5. **Jumlah perbandingan vs waktu.** Bandingkan rasio perbandingan dengan rasio waktu. Insertion Sort juga melakukan banyak penulisan memori (pergeseran), sedangkan Merge Sort mengakses memori berurutan. `<analisis>`.
6. **Ukuran kecil.** Pada n kecil (puluhan–ratusan) Insertion Sort bisa setara atau lebih cepat karena tidak ada beban rekursi dan alokasi buffer; selisih sub-milidetik dipengaruhi *noise* pengukuran.
7. **Kesimpulan.** `<Algoritma mana yang lebih unggul untuk katalog lagu dan kapan?>`

---

## 7. Mini ADR (Architecture Decision Record)

**ADR-001 — Pilihan algoritma pengurutan utama untuk fitur "urutkan berdasarkan nama artis"**

- **Status:** Diusulkan (tinjau ulang setelah data benchmark Bagian 6 terisi)
- **Konteks:** Aplikasi musik perlu mengurutkan katalog hingga ratusan ribu lagu berdasarkan nama artis. Pertanyaannya: apakah Insertion Sort cukup layak dibanding Merge Sort yang butuh memori tambahan O(n)?
- **Pilihan yang dipertimbangkan:**

  | Kriteria | Insertion Sort | Merge Sort |
  |---|---|---|
  | Waktu terburuk | Θ(n²) | Θ(n log n), terjamin |
  | Waktu terbaik | Θ(n) (data terurut) | Θ(n log n) |
  | Memori tambahan | O(1), in-place | O(n) |
  | Stabilitas | Stabil | Stabil |
  | Kesederhanaan kode | Sangat sederhana | Sedikit lebih panjang, ada buffer |
  | Risiko | Melonjak kuadratik pada data besar/acak | Tambahan memori |

- **Pertimbangan ruang (memori):** untuk n = 114.000 record, buffer Merge Sort hanya berisi **referensi** (pointer), sekitar 114.000 × 8 byte ≈ 0,9 MB. Ini kecil dibanding data lagu itu sendiri (puluhan MB) dan tidak menjadi kendala di perangkat modern.
- **Keputusan:** **Merge Sort sebagai algoritma bawaan**; Insertion Sort tetap tersedia lewat Strategy Pattern. Alasan utama: (1) jaminan O(n log n) pada semua kondisi, sedangkan Insertion Sort O(n²) tidak layak untuk katalog besar, (2) sama-sama stabil, (3) biaya memori O(n) berupa pointer relatif kecil.
- **Kapan Insertion Sort cukup layak?** Pada n kecil (kira-kira ≤ beberapa ratus), pada data yang hampir selalu sudah terurut (misalnya menyisipkan beberapa lagu baru ke katalog yang sudah urut), atau pada lingkungan dengan memori sangat terbatas.
- **Konsekuensi:** Aplikasi menyimpan satu array bantu saat mengurutkan. Strategy Pattern memungkinkan keputusan ini diubah tanpa menyentuh kode pemanggil.
- **Bukti pendukung:** isi dengan angka dari Bagian 6 (mis. rasio waktu Insertion/Merge pada n terbesar untuk skenario average).

---

## 8. Referensi

1. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. (Insertion Sort, Merge Sort, Master Theorem)
2. Knuth, D. E. (1998). *The Art of Computer Programming, Vol. 3: Sorting and Searching* (2nd ed.). Addison-Wesley.
3. Sedgewick, R., & Wayne, K. (2011). *Algorithms* (4th ed.). Addison-Wesley.
4. Levitin, A. (2012). *Introduction to the Design and Analysis of Algorithms* (3rd ed.). Pearson.
5. Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design Patterns*. Addison-Wesley. (Strategy Pattern)
6. Pandya, M. *Spotify Tracks Dataset*. Kaggle. https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset
7. MDN Web Docs. *Performance.now()*. https://developer.mozilla.org/en-US/docs/Web/API/Performance/now
