# FS-Dashboard MTech Timbangan

Frontend: React 19 + Vite + MUI 5 (Emotion), react-router-dom 7, axios, react-hot-toast, lucide-react, moment. Kode di `src/` (`pages/`, `components/`, `store/` context, `constants/`). Backend terpisah di `../backend`: Express + mysql2 + socket.io + serialport (timbangan/printer).

## Desain UI

Sumber warna tunggal: [`src/styles/tokens.css`](src/styles/tokens.css) (biru logo `#1b51a4`). Jangan tulis hex atau warna oranye/navy lama di CSS lain; pakai token. Merah bata (`--color-brick`) hanya aksen dekoratif, bukan tombol/badge/angka.

- Halaman: latar `--color-page-bg` (tint biru), kartu putih (`ui-card`).
- Header, strip MO aktif, dan kepala modal: slab biru penuh, teks `--color-on-brand`.
- Komponen dasar: kelas `ui-card`, `ui-btn`, `ui-badge`, `ui-input`, `ui-label`, `ui-table`, `ui-modal` di [`src/styles/ui.css`](src/styles/ui.css); wrapper React `Card`, `Badge`, `Button`, `Input` di [`src/components/common/Ui.jsx`](src/components/common/Ui.jsx). Pakai ini sebelum membuat style baru.
- MUI terpasang tapi tidak dipakai di runtime; tampilan murni CSS.

Aturan struktur tabel/filter/modal lama ada di [`../docs/design/rules/README.md`](../docs/design/rules/README.md); abaikan bagian warnanya (palet hijau-emas lama).
