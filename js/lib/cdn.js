// Pustaka CDN dimuat hanya saat dibutuhkan, versi dikunci + integritas (SRI).
const J = 'https://cdn.jsdelivr.net/npm/';
const PUSTAKA = {
  supabase: [J + '@supabase/supabase-js@2.121.0/dist/umd/supabase.js', 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p'],
  jspdf: [J + 'jspdf@4.2.1/dist/jspdf.umd.min.js', 'sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3'],
  autotable: [J + 'jspdf-autotable@5.0.9/dist/jspdf.plugin.autotable.min.js', 'sha384-A77YsHWitrPuAj8E0AuB033EXzymUxIajnWKPzrrzqFoYYSCEpFennDUjMG2R1L3'],
  xlsx: ['https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT'],
  qrcode: ['https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js', 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU'],
};
// Supabase dan jsPDF memakai sintaks yang membuat browser lama berhenti membaca berkasnya. Browser tanpa Array.prototype.at (Chrome di bawah 92,
// Safari di bawah 15.4) memakai salinan versi yang sama dengan sintaks lama, dibuat oleh alat/lawas.py.
if (!Array.prototype.at) for (const n of ['supabase', 'jspdf']) PUSTAKA[n] = [`assets/lawas/${n}.js?v=${/@([\d.]+)\//.exec(PUSTAKA[n][0])[1]}`, ''];
const janji = {};
export function muat(nama) {
  return janji[nama] ?? (janji[nama] = new Promise((ok, gagal) => {
    const s = document.createElement('script'); [s.src, s.integrity] = PUSTAKA[nama]; s.crossOrigin = 'anonymous';
    s.onload = ok;
    s.onerror = () => { delete janji[nama]; s.remove(); gagal(new Error('Gagal memuat komponen. Periksa koneksi internet lalu coba lagi.')); };
    document.head.append(s);
  }));
}
