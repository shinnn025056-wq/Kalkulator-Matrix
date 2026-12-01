# Pirate Gauss-Jordan

Kalkulator matriks berbasis browser tanpa framework/library eksternal.

## Fitur
- RREF (Reduced Row Echelon Form) dengan partial pivoting.
- Ukuran matriks fleksibel 1–1000 baris dan 1–1000 kolom.
- Rank dan indeks kolom pivot.
- Log operasi baris: tukar baris, normalisasi pivot, eliminasi.
- Mode sistem persamaan linear (kolom terakhir adalah konstanta): identifikasi solusi tunggal, tak hingga, atau tidak ada solusi.
- Mode invers matriks persegi dengan metode `[A | I]` dan pemeriksaan `A × A⁻¹`.
- Paste data tab-separated dari spreadsheet dan copy hasil.
- Menjaga nilai sel lama ketika ukuran matriks diubah.

## Menjalankan
Buka `index.html` dengan browser. Untuk clipboard, browser mungkin memerlukan halaman HTTPS (GitHub Pages) atau localhost.

## Cara menggunakan
1. Atur jumlah baris dan kolom.
2. Pilih mode perhitungan.
3. Klik **Buat / Ubah Matriks** lalu masukkan angka.
4. Klik **Hitung RREF**.
5. Lihat hasil, rank/pivot, analisis (jika mode sistem/invers), dan langkah operasi.

### Mode sistem persamaan
Masukkan matriks augmented. Kolom terakhir diperlakukan sebagai konstanta. Contoh 2 variabel:

```
1  2 | 5
2  1 | 4
```

Matriks input harus memiliki sedikitnya 2 kolom (satu kolom variabel dan kolom konstanta).

### Mode invers
Masukkan matriks persegi `A`. Aplikasi membentuk `[A | I]`, mereduksi dengan Gauss-Jordan, dan menampilkan invers jika bagian kiri hasilnya adalah identitas.

## Algoritma ringkas
Untuk setiap kolom, pilih pivot nonzero dengan nilai absolut terbesar di baris kandidat, tukar baris jika diperlukan, normalkan pivot menjadi 1, lalu eliminasi elemen pivot di semua baris lain. Kolom tanpa pivot dilewati. Nilai sangat kecil (di bawah toleransi `1e-10`) dibersihkan menjadi nol.

Log snapshot matriks dibatasi untuk menjaga browser tetap responsif. Matriks dengan lebih dari 400 sel menampilkan deskripsi operasi tanpa snapshot matriks pada setiap langkah. Log langkah dibatasi 60 snapshot; proses reduksi tetap menyelesaikan matriks.

## Uji manual yang disarankan
- `[[1,2,3],[2,4,6],[1,1,2]]` → `[[1,0,1],[0,1,1],[0,0,0]]`.
- Matriks yang pivot pertamanya nol, misalnya `[[0,1],[2,3]]` → identitas (uji pertukaran baris).
- Matriks singular dalam mode invers → pesan tidak invertibel.
- Sistem konsisten dengan rank sama jumlah variabel → solusi tunggal.
- Sistem konsisten dengan rank kurang dari jumlah variabel → solusi tak hingga.
- Sistem dengan baris `[0 ... 0 | c]`, `c ≠ 0` → tidak ada solusi.
- Matriks identitas 100×100 → rank 100 (uji batas ukuran).
