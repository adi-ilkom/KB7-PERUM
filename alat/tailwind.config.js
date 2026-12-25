// Setelan Tailwind 3.4.17. Hasilnya css/tailwind.css, dibuat oleh `python alat/css.py`.
module.exports = {
  content: ['./index.html', './js/**/*.js'],
  theme: { extend: {
    colors: { navy: '#0D2447', emas: '#C99A2E', hijau: '#145A32' },
    textColor: { navy: 'var(--judul)', hijau: 'var(--hijau-teks)', slate: { 500: 'var(--redup)', 600: 'var(--redup)', 700: 'var(--teks-2)' }, red: { 700: 'var(--merah-teks)' } },
    backgroundColor: { white: 'var(--kartu)', navy: 'var(--utama)' }, borderColor: { slate: { 200: 'var(--garis)' } },
    fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
  } },
};
