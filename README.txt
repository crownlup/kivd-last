# WebGIS Infrastruktur BRT vs Non-BRT TransJakarta DKI Jakarta

Peta interaktif untuk menganalisis ketimpangan infrastruktur jalur khusus BRT (Koridor 1-12) terhadap jaringan layanan pengumpan Non-BRT & Transjabodetabek antar 42 kecamatan di DKI Jakarta dan sekitarnya, dibangun dengan QGIS 3.x dan qgis2web (OpenLayers) sebagai aplikasi web statis.

## Isu Spasial & Temuan Data
- Fokus Isu: Kesenjangan infrastruktur BRT jalur khusus vs ketergantungan layanan Non-BRT & Transjabodetabek antar kecamatan di DKI Jakarta.
- Overlay Point-in-Polygon: Seluruh 42 kecamatan di DKI Jakarta memiliki titik perhentian TransJakarta apabila mencakup Non-BRT dan Transjabodetabek (total 2.945 bus stop pada 79 rute aktif termasuk D21 dan 4B hingga UI Depok). Namun secara infrastruktur jalur khusus, 6 kecamatan pinggiran (Cilincing, Kembangan, Jagakarsa, Pesanggrahan, Pasar Rebo, dan Cipayung) memiliki 0 halte BRT utama dan bertumpu penuh pada bus Non-BRT berlalu lintas campuran.
- Mini Analisis Spasial: Overlay perbandingan jumlah Halte BRT vs Bus Stop Non-BRT per kecamatan dan toggle Buffer radius jalan kaki 500 m di sekitar Halte BRT.

## Sumber Data
- Batas Administrasi Kecamatan (Polygon): Jakarta Satu / Pemprov DKI Jakarta (42 kecamatan)
- Jalur & Halte BRT Koridor 1-12 (Line & Point): PT Transportasi Jakarta / Jakarta Satu (24 rute, 231 halte)
- Jalur & Bus Stop Non-BRT & Transjabodetabek (Line & Point): Jakarta Satu ArcGIS REST (`Jaklingko/Rute_TJ`, `Jaklingko/Perhentian_TJ`, `Jaklingko/Stop_Sequence_Transjakarta`: 79 rute beroperasi, 2.945 bus stop)
- Jadwal Headway & Tarif Simulasi: Data GTFS statis resmi PT Transportasi Jakarta (tarif reguler BRT Rp3.500, simulasi 3-5 bus per koridor dengan kecepatan default 5x)

## Fitur Utama
- Overlay Choropleth infrastruktur kecamatan (0 BRT / Ditopang Non-BRT, 1-5 BRT, >5 BRT) + perbandingan jumlah Halte BRT vs Bus Stop Non-BRT pada popup
- Mini analisis toggle Buffer Jangkauan Halte BRT 500 m (tersinkronisasi dengan LayerSwitcher & filter koridor)
- Pencarian instan terpadu Halte BRT, Bus Stop Non-BRT, dan Kode Rute (termasuk D21, 4B, 9H, dll.)
- Filter Koridor 1-12 serta filter khusus Non-BRT & Transjabodetabek melalui custom dropdown pada header
- Pengukuran jarak dan luas, geolokasi ("Lokasi Saya"), skala batang, peta mini, dan 3 pilihan basemap

## Cara Menjalankan & Publish ke GitHub Pages
1. Pastikan seluruh isi folder ini diunggah ke repositori GitHub dengan `index.html` berada tepat di direktori root.
2. Untuk pengujian lokal, jalankan static server (misalnya `python -m http.server 8765` atau `npx serve`) lalu buka `http://localhost:8765`.
3. Untuk publish online, buka `Settings > Pages` di repositori GitHub, pilih branch `main` dan folder `/ (root)`, lalu simpan.
