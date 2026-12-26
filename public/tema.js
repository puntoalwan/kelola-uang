/* Skrip tema: dipasang sebelum halaman dilukis.
 *
 * Sebelumnya skrip ini inline di layout, sehingga CSP membutuhkan
 * 'unsafe-inline'. Sebagai berkas dari domain sendiri, skrip ini lolos
 * script-src 'self' tanpa melonggarkan kebijakan.
 *
 * Tugasnya dua: memasang tema tersimpan agar tidak ada kedipan, dan menandai
 * bila browser menyimpan sesi akun supaya form auth bisa disembunyikan CSS
 * sampai pemeriksaan sesi selesai. */
(function () {
  try {
    var t = localStorage.getItem("kelola-uang-tema");
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf("sb-") === 0 && k.indexOf("auth-token") !== -1) {
        document.documentElement.dataset.sesi = "ada";
        break;
      }
    }
  } catch {
    /* Penyimpanan diblokir: halaman tetap tampil dengan tema sistem. */
  }
})();
