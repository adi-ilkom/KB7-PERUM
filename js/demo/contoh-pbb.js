// PDF contoh untuk Mode Preview dan Mode Uji Coba, disusun di memori. Seluruh nama dan nomornya fiktif.
export const NAMA_CONTOH = 'Contoh Daftar NOP PBB.pdf';
export function contohPdf(halaman = 3, baris = 26) {
  const obj = [], n = (i) => String(i).padStart(3, '0'), hal = Array.from({ length: halaman }, (_, h) => {
    const t = ['0.05 0.14 0.28 rg 40 770 515 42 re f 1 1 1 rg BT /B 17 Tf 54 785 Td (DAFTAR NOP PBB BLOK C - DATA CONTOH) Tj ET 0 0 0 rg', 'BT /B 11 Tf 54 742 Td (No.) Tj 40 0 Td (Nama Wajib Pajak) Tj 190 0 Td (Alamat) Tj 110 0 Td (NOP) Tj ET'];
    for (let i = 0; i < baris; i++) { const k = h * baris + i + 1, y = 720 - i * 25; t.push(`${i % 2 ? '1 1 1' : '0.94 0.96 0.99'} rg 40 ${y - 7} 515 25 re f 0 0 0 rg BT /R 11 Tf 54 ${y} Td (${k}) Tj 40 0 Td (Warga Contoh ${n(k)}) Tj 190 0 Td (Blok C${h + 1} No. ${i + 1}) Tj 110 0 Td (00.00.000.000.000-0${n(k)}.0) Tj ET`); }
    return t.join('\n') + `\nBT /R 10 Tf 262 34 Td (Halaman ${h + 1} dari ${halaman}) Tj ET`;
  });
  obj.push('<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Count ${halaman}/Kids[${hal.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}]>>`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>');
  hal.forEach((s, i) => obj.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</R 3 0 R/B 4 0 R>>>>/Contents ${6 + i * 2} 0 R>>`, `<</Length ${s.length}>>\nstream\n${s}\nendstream`));
  let isi = '%PDF-1.4\n'; const letak = obj.map((o, i) => { const l = isi.length; isi += `${i + 1} 0 obj\n${o}\nendobj\n`; return l; }), x = isi.length;
  isi += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${letak.map((l) => String(l).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${obj.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`;
  return new File([isi], NAMA_CONTOH, { type: 'application/pdf' });
}
