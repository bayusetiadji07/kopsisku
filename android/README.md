# Aplikasi Android Koperasi Juara

Aplikasi ini membuka https://kopsisku.vercel.app di Chrome dalam layar penuh
(Trusted Web Activity). Perubahan game yang tayang di situs langsung terlihat di
aplikasi, tanpa unggahan baru ke Play Store. Unggahan baru hanya perlu bila isi
folder `android/` berubah.

Nama paket: `app.vercel.kopsisku`. Nama ini **tidak bisa diganti** setelah
aplikasi diunggah ke Play Store.

## Yang dibutuhkan

JDK 17 atau lebih baru, Android SDK Platform 36, dan Build Tools 36.0.0.

## Membuat AAB untuk Play Store

Di PowerShell, dari folder `android/`:

    powershell -ExecutionPolicy Bypass -File buat-aab.ps1

Pada pemakaian pertama, skrip membuat kunci unggah `kopsisku-unggah.jks` di
folder pengguna Windows dan memintamu membuat kata sandinya. Berikutnya cukup
ketik kata sandi yang sama. Hasilnya ada di `keluaran/`.

Simpan salinan kunci dan kata sandinya di tempat aman, dan jangan pernah
dibagikan: pemegang kunci bisa menandatangani pembaruan aplikasi. Kata sandinya
tidak disimpan oleh skrip.

Naikkan `versionCode` di `app/build.gradle` setiap kali mengunggah AAB baru.

## Membuat APK untuk dicoba

    ./gradlew assembleDebug

Hasilnya ada di `app/build/outputs/apk/debug/`.

## Menghilangkan bilah alamat

Bilah alamat hilang bila situs memuat sidik jari SHA-256 kunci aplikasi di
`public/.well-known/assetlinks.json`. Aplikasi dari Play Store ditandatangani
dengan kunci milik Google, jadi sidik jari yang wajib ada diambil dari Play
Console, di bagian penandatanganan aplikasi. Tambahkan juga sidik jari kunci
unggah supaya APK yang dipasang sendiri ikut bebas dari bilah alamat.

## Alamat yang diminta Play Console

- Kebijakan privasi: https://kopsisku.vercel.app/privasi.html
- Penghapusan akun: https://kopsisku.vercel.app/hapus-akun.html

## Bahan halaman toko

Folder `play-store/` berisi ikon 512×512, grafis unggulan 1024×500, dan tiga
tangkapan layar 1920×1080.
