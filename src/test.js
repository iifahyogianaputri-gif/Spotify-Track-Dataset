/* Uji kebenaran: node src/test.js
 * Array.prototype.sort dipakai HANYA di sini sebagai pembanding (oracle), bukan di aplikasi. */
const L = require('./lab.js');
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.error('GAGAL:', m); } else console.log('lulus :', m); };

const mk = a => a.map(s => ({ key: s.toLowerCase(), artists: s }));
const keys = a => a.map(x => x.key).join('|');
const rand = L.rng(7);

for (const st of L.STRATEGIES) {
  ok(L.isSorted(st.sort(mk([]), null)), `${st.name}: array kosong`);
  ok(keys(st.sort(mk(['b']), null)) === 'b', `${st.name}: 1 elemen`);
  ok(keys(st.sort(mk(['b', 'a']), null)) === 'a|b', `${st.name}: 2 elemen`);
  ok(keys(st.sort(mk(['Zed', 'abc', 'ABD', 'abc', '']), null)) === '|abc|abc|abd|zed', `${st.name}: huruf besar/kecil, duplikat, string kosong`);
  for (const n of [2, 3, 10, 100, 1001, 5000]) {
    const base = [];
    for (let i = 0; i < n; i++) base.push(Math.floor(rand() * 1e6).toString(36));
    const got = st.sort(mk(base), null);
    const want = mk(base).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    ok(keys(got) === keys(want) && got.length === n, `${st.name}: acak n=${n} sama dengan pembanding`);
  }
}
// Merge Sort harus stabil
const st = [{ key: 'a', id: 1 }, { key: 'b', id: 2 }, { key: 'a', id: 3 }, { key: 'a', id: 4 }];
ok(L.mergeSort(st, null).map(x => x.id).join() === '1,3,4,2', 'Merge Sort stabil');
// Insertion Sort stabil; util ukuran input
const st2 = [{ key: 'a', id: 1 }, { key: 'b', id: 2 }, { key: 'a', id: 3 }];
ok(L.insertionSort(st2, null).map(x => x.id).join() === '1,3,2', 'Insertion Sort stabil');
ok(L.ascendingUnique([1000, 10, 100, 10]).join() === '10,100,1000', 'ascendingUnique: urut dan tanpa duplikat');
// Seed berbeda => sampel acak berbeda
const pool = []; for (let i = 0; i < 500; i++) pool.push({ key: 'k' + i });
ok(L.makeInput(pool, 20, 'average', 1).map(x => x.key).join() !== L.makeInput(pool, 20, 'average', 2).map(x => x.key).join(), 'Seed berbeda menghasilkan sampel acak berbeda');
// Parser CSV
const csv = ',artists,album_name,track_name\n0,"A, B;C","Al ""x""",T\r\n1,Zed,Al,T2\n';
const rows = L.parseSpotify(csv);
ok(rows.length === 2 && rows[0].artists === 'A, B;C' && rows[0].album === 'Al "x"' && rows[1].key === 'zed', 'Parser CSV: kutip, koma, CRLF');
// Skenario
const recs = mk(['d', 'a', 'c', 'b', 'e', 'f', 'g']);
ok(L.isSorted(L.makeInput(recs, 7, 'best')), 'Skenario best terurut');
const w = L.makeInput(recs, 7, 'worst');
ok(w[0].key > w[6].key, 'Skenario worst terbalik');
ok(L.makeInput(recs, 50, 'average').length === 50, 'Bootstrap bila n > ukuran dataset');
console.log(fail ? `\n${fail} uji gagal` : '\nSemua uji lulus');
process.exit(fail ? 1 : 0);
