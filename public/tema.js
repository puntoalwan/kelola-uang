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
    if (t === "light" || t === "dark") {
      document.documentElement.dataset.theme = t;
      /* Bilah status Android mengikuti meta[name=theme-color]. Tanpa ini,
         meta hanya bereaksi terhadap tema sistem, sehingga pengguna yang
         memilih tema manual berlawanan dengan sistem melihat strip warna
         yang beda di paling atas layar sampai React menghidrasi. Warna
         disamakan dengan --ground di tokens.css. */
      var c = t === "dark" ? "#101012" : "#FAFAFA";
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      for (var m = 0; m < metas.length; m++) {
        metas[m].removeAttribute("media");
        metas[m].setAttribute("content", c);
      }
    }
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
