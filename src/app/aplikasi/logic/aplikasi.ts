/* Logika utama: init() memasang seluruh pendengar dan render awal.
   Dipanggil dari useEffect, hasilnya fungsi destroy untuk cleanup. */

import { data } from './state';
import { muatSemua, simpanTransaksi, tulisDaftar, simpanAnggaran, isiContoh, BATAS_BARIS } from './state';
import { KUNCI_TUJUAN, KUNCI_ASET, KUNCI_UTANG, KATEGORI_KELUAR, DAFTAR_AKUN, type Transaksi, type Tujuan, type Aset, type Utang, type Anggaran } from './tipe';
import { $, parseJumlah, uid, urutTerbaru, toast, syncAria, setReducedMotion, bacaReducedMotionSekarang, bersihkanTimer, fmtRupiah } from './util';
import { dengar, lepasSemua } from './registry';
import { pasangSaldo } from './render-ringkasan';
import { render, renderTampilan, bacaFilter, terapkanFilter, perbaruiPilihBar } from './render';
import { renderKeuangan } from './render-keuangan';
import { bukaForm, bukaHapus, bukaHapusBanyak, bukaDialogTujuan, bukaDialogSetor, bukaDialogAset, bukaDialogUtang, perbaruiJenis } from './dialog';
import { initNavigasi, pindahLihat } from './navigasi';
import { adaPengenalanSuara, parseTransaksi, ringkasHasil, balasHasil, tanggalHariIni, tanggalSah, PendengarSuara } from './suara';
import { ambilSupabase } from '@/lib/supabase';

let timerCari: ReturnType<typeof setTimeout> | undefined;

export function init(): () => void {
  setReducedMotion(bacaReducedMotionSekarang());
  pasangSaldo();
  muatSemua();

  bindFormTransaksi();
  bindSuara();
  bindDialogHapus();
  bindTujuan();
  bindKekayaan();
  bindAnggaran();
  bindKesehatan();
  bindFilter();
  bindValidasiGlobal();
  initNavigasi();
  const lepasKunciGulir = pasangKunciGulirDialog();

  render();

  return function destroy(): void {
    lepasKunciGulir();
    lepasSemua();
    pendengarSuara?.lepas();
    pendengarSuara = null;
    clearTimeout(timerCari);
    timerCari = undefined;
    bersihkanTimer();
  };
}

/* ---------- Kunci gulir halaman selama dialog modal terbuka ---------- */
function pasangKunciGulirDialog(): () => void {
  const daftar = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog'));
  const akar = document.documentElement;
  let tersimpan: { html: string; body: string } | null = null;

  function kunci(): void {
    if (tersimpan) return;
    tersimpan = { html: akar.style.overflow, body: document.body.style.overflow };
    /* html dan body sama-sama dikunci karena halaman memakai overflow-x: clip
       di keduanya, sehingga body saja belum menghentikan gulir viewport. */
    akar.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }

  function lepas(): void {
    if (!tersimpan) return;
    akar.style.overflow = tersimpan.html;
    document.body.style.overflow = tersimpan.body;
    tersimpan = null;
  }

  function selaraskan(): void {
    if (daftar.some(function (d) { return d.open; })) kunci();
    else lepas();
  }

  const pengamat = new MutationObserver(selaraskan);
  daftar.forEach(function (d) {
    pengamat.observe(d, { attributes: true, attributeFilter: ['open'] });
  });
  selaraskan();

  return function bersihkan(): void {
    pengamat.disconnect();
    lepas();
  };
}

/* ---------- Form transaksi + dialog ---------- */
function bindFormTransaksi(): void {
  dengar($<HTMLFormElement>('form-transaksi'), 'submit', function (e) {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const jumlahInput = $<HTMLInputElement>('f-jumlah');
    const n = parseJumlah(jumlahInput.value);
    jumlahInput.setCustomValidity(n ? '' : 'Jumlah tidak valid.');
    if (!form.checkValidity()) {
      form.reportValidity();
      ['f-jumlah', 'f-keterangan', 'f-tanggal'].forEach(function (id) { syncAria($(id)); });
      return;
    }
    const jenis = (form.querySelector<HTMLInputElement>('input[name="jenis"]:checked')!.value) as 'masuk' | 'keluar' | 'transfer';
    const tanggal = $<HTMLInputElement>('f-tanggal').value;
    let dasar: Omit<Transaksi, 'id'>;
    if (jenis === 'transfer') {
      const dari = $<HTMLSelectElement>('f-dari').value;
      const ke = $<HTMLSelectElement>('f-ke');
      if (dari === ke.value) {
        ke.setCustomValidity('Akun asal dan tujuan tidak boleh sama.');
        form.reportValidity();
        return;
      }
      dasar = {
        jenis: jenis,
        jumlah: n,
        keterangan: $<HTMLInputElement>('f-keterangan').value.trim() || ('Transfer ' + dari + ' → ' + ke.value),
        kategori: 'Transfer',
        tanggal: tanggal,
        dari: dari,
        ke: ke.value
      };
    } else {
      dasar = {
        jenis: jenis,
        jumlah: n,
        keterangan: $<HTMLInputElement>('f-keterangan').value.trim(),
        kategori: $<HTMLInputElement>('f-kategori').value.trim() || 'Lainnya',
        tanggal: tanggal,
        akun: $<HTMLSelectElement>('f-akun').value
      };
    }
    if (data.editId) {
      const idEdit = data.editId;
      data.transaksi = data.transaksi.map(function (t: Transaksi) { return t.id === idEdit ? { ...t, ...dasar } : t; });
      data.barisBaruId = idEdit;
      toast('Transaksi diperbarui');
    } else {
      const baru = { ...dasar, id: uid() };
      data.transaksi.push(baru);
      data.barisBaruId = baru.id;
      toast('Tercetak ke buku. Duit tercatat!');
    }
    if (simpanTransaksi()) render();
    $<HTMLDialogElement>('dialog-form').close();
  });

  dengar($('btn-batal'), 'click', function () { $<HTMLDialogElement>('dialog-form').close(); });
  dengar($<HTMLDialogElement>('dialog-form'), 'click', function (e) {
    if (e.target === e.currentTarget) $<HTMLDialogElement>('dialog-form').close();
  });
  document.querySelectorAll<HTMLInputElement>('input[name="jenis"]').forEach(function (r) {
    dengar(r, 'change', function () { perbaruiJenis(r.value); });
  });
}

/* ---------- Catat lewat suara ----------
   Alur terpisah dari form: dialog sendiri dengan tombol mikrofon besar,
   ringkasan hasil, lalu Simpan. Mikrofon tidak pernah merekam tanpa
   persetujuan, dan tidak ada transaksi masuk sebelum Simpan ditekan. */
let pendengarSuara: PendengarSuara | null = null;

function bindSuara(): void {
  /* Catatan kecil di form Catat: muncul hanya kalau suara tidak bisa dipakai
     (browser tanpa Web Speech atau izin mikrofon ditolak). Isinya satu kalimat
     dan tidak menambah tinggi sheet lebih dari satu baris. */
  function tampilkanCadangan(pesan: string): void {
    const kotak = document.getElementById('suara-cadangan');
    if (!kotak) return;
    kotak.textContent = pesan;
    kotak.hidden = false;
    const baris = $('suara-baris');
    baris.hidden = true;
  }

  if (!adaPengenalanSuara()) {
    tampilkanCadangan('Browser ini belum mendukung pencatatan suara. Isi form di bawah seperti biasa.');
    return;
  }
  $('suara-baris').hidden = false;
  const buka = $('btn-buka-suara');
  const dialog = $<HTMLDialogElement>('dialog-suara');
  const tombol = $<HTMLButtonElement>('btn-suarakan');
  const label = $('btn-suarakan-label');
  const status = $('suara-status');
  const ringkasan = $('suara-ringkasan');
  const catatan = $('suara-catatan');
  const bantuan = $('suara-bantuan');
  const btnUlangi = $<HTMLButtonElement>('btn-suara-ulangi');
  const btnSimpan = $<HTMLButtonElement>('btn-suara-simpan');
  const btnTulis = $('btn-suara-tulis');
  const transkrip = $('suara-transkrip');
  const transkripLabel = $('suara-transkrip-label');
  const transkripTeks = $('suara-transkrip-teks');
  const jawab = $('suara-jawab');
  const jawabTeks = $('suara-jawab-teks');
  const tanggalInput = $<HTMLInputElement>('suara-tanggal');
  $('suara-baris').hidden = false;
  tanggalInput.value = tanggalHariIni();

  /* Label cara bayar yang terdengar ("QRIS", "BCA", "GoPay"). Dipakai di
     balasan singkat; dikosongkan kalau pengguna mengubah akun atau jenis. */
  let metodeUcap: string | undefined = undefined;
  /* Nomor revisi isian. Balasan dari server hanya dipakai kalau isian belum
     berubah sejak kalimat dikirim. */
  let versiIsian = 0;

  /* Hasil terakhir yang siap disimpan, plus arah yang dipilih saat bicara.
     `perluKonfirmasi` berarti cara bayarnya QRIS tapi sumber dananya belum
     terdengar; simpan menunggu pengguna memilih akun di ringkasan. */
  let siap: { jenis: 'masuk' | 'keluar' | 'transfer'; jumlah: number; keterangan: string; kategori: string; akun: string; dari?: string; ke?: string; perluKonfirmasi?: boolean } | null = null;
  /* Keterangan dan kategori asli dari ucapan. Dipakai saat pengguna membetulkan
     jenis ke Transfer lalu kembali lagi, supaya teks aslinya pulih dan tidak
     tertinggal sebagai "Transfer X ke Y". */
  let asal: { keterangan: string; kategori: string } | null = null;
  let arah: 'masuk' | 'keluar' | 'transfer' = 'keluar';
  /* Form asal yang perlu dibuka lagi setelah dialog suara selesai. */
  let pulihkanForm = false;
  /* Kalimat yang sudah pasti dari sesi ini. */
  let kumpul = '';
  let adaFinal = false;
  /* Benar selama pengguna masih ingin didengarkan, walaupun pendengar browser
     sempat berhenti sendiri karena jeda hening. */
  let inginDengar = false;
  /* Berapa kali pendengar berhenti sendiri sebelum satu kalimat pun selesai. */
  let diamBeruntun = 0;
  /* Galat berat (izin ditolak, layanan mati) menghentikan percobaan ulang. */
  let galatBerat = false;
  /* Pengenal suara di ponsel sering memecah satu kalimat menjadi beberapa
     hasil akhir: "beli kopi lima belas ribu", lalu "pakai e wallet". Kalau
     mikrofon ditutup tepat saat jumlah dan keterangan terbaca, bagian cara
     bayar tidak pernah terdengar dan akun tertinggal di Tunai. Karena itu
     penutupan ditunda sebentar supaya potongan berikutnya masih tertangkap. */
  let tundaBerhenti: number | null = null;
  const JEDA_TUTUP = 1600;

  function batalkanTunda(): void {
    if (tundaBerhenti !== null) {
      window.clearTimeout(tundaBerhenti);
      tundaBerhenti = null;
    }
  }

  /* Kalimat yang berhenti di kata sambung belum selesai: "beli kopi lima
     belas ribu pakai ..." masih menunggu nama akunnya. */
  function menggantung(): boolean {
    return /(^|\s)(pakai|pake|lewat|via|bayar|dibayar|pindah|dari|ke|e|dompet)$/i.test(
      kumpul.trim().replace(/[.,]+$/, ''),
    );
  }

  function jadwalkanBerhenti(): void {
    batalkanTunda();
    tundaBerhenti = window.setTimeout(function () {
      tundaBerhenti = null;
      if (!inginDengar || !sudahLengkap()) return;
      inginDengar = false;
      pendengar.hentikan();
    }, JEDA_TUTUP);
  }

  function aturTombol(aktif: boolean): void {
    tombol.setAttribute('aria-pressed', aktif ? 'true' : 'false');
    label.textContent = aktif ? 'Selesai bicara' : 'Tekan untuk bicara';
    /* Penanda mendengarkan ikut berhenti saat mikrofon berhenti, jadi label
       transkrip berubah dari "Mendengarkan" menjadi "Terdengar". */
    if (!aktif && transkripTeks.textContent.trim()) tulisTranskrip(transkripTeks.textContent, false);
  }

  function tulisStatus(teks: string, galat?: boolean): void {
    status.textContent = teks;
    status.classList.toggle('suara-status--galat', Boolean(galat));
  }

  function kosongkanHasil(): void {
    siap = null;
    asal = null;
    metodeUcap = undefined;
    ringkasan.hidden = true;
    btnUlangi.hidden = true;
    btnSimpan.hidden = true;
    btnSimpan.disabled = true;
    catatan.textContent = '';
    jawab.hidden = true;
    jawabTeks.textContent = '';
    transkrip.hidden = true;
    transkripTeks.textContent = '';
    transkrip.removeAttribute('data-dengar');
  }

  /* Transkrip ditulis apa adanya. Interim dipakai saat bicara, hasil akhir
     menetap sesudah mikrofon berhenti. */
  function tulisTranskrip(teks: string, aktif: boolean): void {
    const rapi = teks.replace(/\s+/g, ' ').trim();
    if (!rapi) {
      transkrip.hidden = true;
      return;
    }
    transkrip.hidden = false;
    transkripTeks.textContent = rapi;
    transkripLabel.textContent = aktif ? 'Mendengarkan' : 'Terdengar';
    if (aktif) transkrip.setAttribute('data-dengar', 'ya');
    else transkrip.removeAttribute('data-dengar');
  }

  /* Balasan disusun ulang dari hasil yang sedang tampil. Dipakai saat pengguna
     membetulkan jenis atau akun, supaya kalimat balasan tidak bertentangan
     dengan ringkasan di bawahnya. */
  function tulisJawab(): void {
    if (!siap) {
      jawab.hidden = true;
      return;
    }
    jawab.hidden = false;
    jawabTeks.textContent = balasHasil({
      jenis: siap.jenis,
      jumlah: siap.jumlah,
      kategori: siap.kategori,
      akun: siap.akun as never,
      keterangan: siap.keterangan,
      dari: siap.dari as never,
      ke: siap.ke as never,
      metode: metodeUcap,
    });
  }

  /* Menyesuaikan ringkasan setelah pengguna membetulkan jenis atau akun.
     Transfer selalu butuh dua sisi akun, jadi isian sumber dana disembunyikan
     dan keterangannya disusun ulang. */
  function terapkanJenis(jenis: 'masuk' | 'keluar' | 'transfer'): void {
    if (!siap) return;
    if (jenis === siap.jenis) return;
    if (jenis === 'transfer') {
      if (!asal) asal = { keterangan: siap.keterangan, kategori: siap.kategori };
      const dari = siap.akun || 'Tunai';
      siap.jenis = 'transfer';
      siap.dari = dari;
      siap.ke = akunLain(dari);
      siap.kategori = 'Transfer';
      siap.keterangan = 'Transfer ' + dari + ' ke ' + siap.ke;
    } else {
      const keTujuan = siap.ke;
      siap.jenis = jenis;
      siap.dari = undefined;
      siap.ke = undefined;
      /* Saat keluar dari Transfer, keterangan dan kategori kembali ke hasil
         ucapan asli. Tanpa ini keterangan tertinggal berbunyi "Transfer ..."
         padahal jenisnya sudah Pengeluaran. */
      if (asal) {
        siap.keterangan = asal.keterangan;
        siap.kategori = asal.kategori === 'Transfer' ? 'Lainnya' : asal.kategori;
      } else if (siap.kategori === 'Transfer') {
        siap.kategori = 'Lainnya';
        /* Kalimat yang sejak awal memang transfer ("transfer 50 ribu ke gopay")
           tidak punya keterangan asli. Yang tersisa hanya tujuannya, jadi
           teksnya ditulis ke tujuan itu, bukan "Transfer Tunai ke E-Wallet"
           yang menyebut akun asal padahal jenisnya sudah pengeluaran. */
        siap.keterangan = keTujuan ? 'Transfer ke ' + keTujuan : siap.keterangan;
      }
    }
    versiIsian += 1;
    tampilkanRingkasan();
    tulisJawab();
  }

  function akunLain(nama: string): string {
    return nama === 'Tunai' ? 'Bank' : 'Tunai';
  }

  function tampilkanRingkasan(): void {
    if (!siap) {
      ringkasan.hidden = true;
      btnUlangi.hidden = true;
      btnSimpan.hidden = true;
      return;
    }
    const fmt = new Intl.NumberFormat('id-ID');
    const jenisTeks = siap.jenis === 'masuk' ? 'Pemasukan' : siap.jenis === 'transfer' ? 'Transfer' : 'Pengeluaran';
    $('suara-r-jenis').textContent = jenisTeks;
    $('suara-r-jumlah').textContent = siap.jumlah ? 'Rp ' + fmt.format(siap.jumlah) : 'Belum terbaca';
    $('suara-r-jumlah').classList.toggle('suara-nilai-kosong', !siap.jumlah);
    $('suara-r-keterangan').textContent = siap.keterangan || 'Belum terbaca';
    $('suara-r-keterangan').classList.toggle('suara-nilai-kosong', !siap.keterangan);
    $('suara-r-kategori').textContent = siap.kategori;
    $('suara-r-akun').textContent =
      siap.jenis === 'transfer'
        ? siap.dari + ' ke ' + siap.ke
        : siap.perluKonfirmasi
          ? 'Pilih sumber dana'
          : siap.akun;
    $('suara-r-akun').classList.toggle('suara-nilai-kosong', Boolean(siap.perluKonfirmasi));
    const kurang: string[] = [];
    if (!siap.jumlah) kurang.push('jumlah');
    if (!siap.keterangan) kurang.push('keterangan');
    /* QRIS tanpa sumber dana bukan kalimat yang perlu diulang, cukup satu
       pilihan di bawah ringkasan. */
    catatan.textContent = siap.perluKonfirmasi
      ? 'Sumber dana QRIS belum terdengar. Pilih Tunai, Bank, atau E-Wallet di bawah, lalu simpan.'
      : kurang.length
        ? 'Belum terbaca: ' + kurang.join(' dan ') + '. Ulangi dengan kalimat yang lebih jelas.'
        : 'Periksa sekali lagi, lalu simpan.';
    const betulkan = $('suara-betulkan-akun');
    betulkan.hidden = siap.jenis === 'transfer';
    $<HTMLSelectElement>('suara-jenis').value = siap.jenis;
    if (siap.jenis !== 'transfer') {
      /* Isian sumber dana kosong selama QRIS belum menyebut sumbernya, jadi
         pilihan pengguna tidak bisa tertukar dengan tebakan bawaan. */
      $<HTMLSelectElement>('suara-akun').value = siap.perluKonfirmasi ? '' : siap.akun;
    }
    ringkasan.hidden = false;
    btnUlangi.hidden = false;
    btnSimpan.hidden = false;
    /* Simpan menunggu: kalimat belum lengkap, atau QRIS belum menyebut
       sumber dananya. */
    btnSimpan.disabled = kurang.length > 0 || Boolean(siap.perluKonfirmasi);
  }
  function olah(teks: string): void {
    const h = parseTransaksi(teks, arah === 'transfer' ? 'keluar' : arah);
    const terdeteksi = h.jenis === 'transfer' || h.jenis === 'masuk' || h.jenis === 'keluar';
    const jenis = terdeteksi ? h.jenis! : arah;
    const jumlah = h.jumlah ?? 0;
    asal = null;
    metodeUcap = h.metode;
    /* Tanggal ikut diperbarui hanya kalau kalimat menyebutnya. Kalau tidak,
       pilihan tanggal yang sudah ada dibiarkan supaya tidak menimpa
       pembetulan pengguna. */
    if (h.tanggal) tanggalInput.value = h.tanggal;

    if (jenis === 'transfer') {
      const dari = h.dari ?? 'Tunai';
      const ke = h.ke ?? (dari === 'Tunai' ? 'Bank' : 'Tunai');
      siap = {
        jenis,
        jumlah,
        keterangan: 'Transfer ' + dari + ' ke ' + ke,
        kategori: 'Transfer',
        akun: dari,
        dari,
        ke,
      };
    } else {
      const kategori = h.kategori ?? (jenis === 'masuk' ? 'Lainnya' : 'Lainnya');
      siap = {
        jenis,
        jumlah,
        keterangan: h.keterangan ?? '',
        kategori,
        akun: h.akun ?? 'Tunai',
        perluKonfirmasi: h.perluKonfirmasi,
      };
    }

    tampilkanRingkasan();
    tulisJawab();
    /* Kalau kalimatnya sudah terbaca, kotak bantuan tidak relevan lagi. */
    bantuan.hidden = true;
    if (jumlah && siap.keterangan) {
      tulisStatus('Terbaca: ' + ringkasHasil(h) + '. Periksa ringkasan di bawah.');
    } else {
      tulisStatus('Sebagian terbaca. Lengkapi dengan mengulangi kalimatnya.', true);
    }
    /* Hasil di layar sudah tampil. Endpoint dipanggil di latar; kalau
       jawabannya datang, balasan diganti dengan versi server yang memakai
       tanggal dan kategori tervalidasi. Kalau gagal, balasan di perangkat
       tetap dipakai. */
    const versiSaatKirim = versiIsian;
    void ekstrakServer(teks, versiSaatKirim);
  }

  /* Endpoint /api/ekstrak mengolah teks yang sama di server. Balasan yang
     dipakai hanya kalimatnya; angka dan isian tetap dari hasil di perangkat
     supaya tidak ada dua sumber yang bisa berbeda diam-diam. */
  async function ekstrakServer(teks: string, versi: number): Promise<void> {
    try {
      /* Server menolak permintaan tanpa sesi. Tanpa token, panggilan dilewati
         dan balasan di perangkat tetap yang dipakai.

         getSession() mengembalikan token tersimpan apa adanya. Setelah komputer
         tidur atau tab lama dibuka ulang, token itu bisa sudah lewat masa
         berlaku sementara pengguna tetap terlihat masuk; server lalu menolaknya
         401. Sisa usia di bawah 30 detik disegarkan dulu. Penyegaran yang gagal
         berarti sesi memang sudah tidak sah, jadi panggilan dilewati, bukan
         dikirim memakai token lama supaya menghasilkan 401 di konsol. */
      const sb = await ambilSupabase();
      if (!sb) return;
      const tersimpan = (await sb.auth.getSession()).data.session;
      let token = tersimpan?.access_token;
      if (token) {
        const sisaMs = tersimpan?.expires_at ? tersimpan.expires_at * 1000 - Date.now() : 0;
        if (sisaMs < 30_000) {
          const segar = await sb.auth.refreshSession();
          token = segar.data.session?.access_token;
        }
      }
      if (!token) return;
      const respon = await fetch('/api/ekstrak', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({ teks: teks, arah: arah === 'transfer' ? 'keluar' : arah }),
      });
      if (!respon.ok) return;
      const isi = (await respon.json()) as { balasan?: unknown };
      if (typeof isi.balasan !== 'string' || !isi.balasan.trim()) return;
      /* Pengguna mungkin sudah membetulkan jenis atau akun selagi menunggu.
         Balasan server hanya berlaku untuk isian yang belum disentuh. */
      if (!siap || versi !== versiIsian) return;
      jawab.hidden = false;
      jawabTeks.textContent = isi.balasan;
    } catch {
      /* Offline atau server tidak terjangkau: balasan di perangkat tetap ada. */
    }
  }


  /* Dua potongan ucapan digabung tanpa mengulang kata yang terkirim dua kali
     saat browser menyambung ulang sesi pengenalan. */
  function gabungUcap(a: string, b: string): string {
    const x = a.trim();
    const y = b.trim();
    if (!y) return x;
    if (!x) return y;
    const kataA = x.split(/\s+/);
    const kataB = y.split(/\s+/);
    for (let n = Math.min(4, kataA.length, kataB.length); n > 0; n--) {
      if (kataA.slice(-n).join(' ').toLowerCase() === kataB.slice(0, n).join(' ').toLowerCase()) {
        return kataA.concat(kataB.slice(n)).join(' ');
      }
    }
    return x + ' ' + y;
  }

  function sudahLengkap(): boolean {
    return Boolean(siap && siap.jumlah && siap.keterangan);
  }

  /* Pengenalan suara dimulai dari nol: kalimat lama dibuang, lalu pendengar
     dipegang tetap terbuka sampai kalimatnya lengkap. */
  function mulaiDengar(bersih: boolean): void {
    if (bersih) {
      kumpul = '';
      adaFinal = false;
      diamBeruntun = 0;
      galatBerat = false;
    }
    inginDengar = true;
    pendengar.mulai();
  }

  function berhenti(): void {
    inginDengar = false;
    pendengar.lepas();
    aturTombol(false);
  }

  const pendengar = new PendengarSuara({
    onMulai: function () {
      aturTombol(true);
      tulisStatus(
        kumpul
          ? 'Mendengarkan lagi. Ucapkan sisa kalimatnya, misalnya nominalnya.'
          : 'Mendengarkan. Ucapkan nominal dan keterangannya.',
      );
    },
    onHasil: function (teks, akhir) {
      if (!akhir) {
        tulisStatus('Mendengar: ' + gabungUcap(kumpul, teks));
        tulisTranskrip(gabungUcap(kumpul, teks), true);
        return;
      }
      kumpul = gabungUcap(kumpul, teks);
      adaFinal = true;
      diamBeruntun = 0;
      tulisTranskrip(kumpul, true);
      olah(kumpul);
      /* Jumlah dan keterangan sudah ada, tapi kalimatnya bisa belum selesai
         ("... pakai"). Tunggu potongan berikutnya dulu sebelum menutup. */
      if (sudahLengkap() && !menggantung()) {
        jadwalkanBerhenti();
      } else {
        batalkanTunda();
      }
    },
    onGalat: function (pesan, kode) {
      /* Hening sesaat bukan kegagalan: pendengar browser memang berhenti
         sendiri. Cukup nyalakan lagi tanpa menakut-nakuti pengguna. */
      if (kode === 'no-speech') return;
      if (!pesan) return;
      galatBerat = true;
      inginDengar = false;
      aturTombol(false);
      tulisStatus(pesan, true);
      /* Layanan suara browser tidak selalu bisa dihubungi (jaringan kantor,
         wilayah, atau build browser tertentu). Izin yang ditolak juga butuh
         jalan keluar yang jelas: kembalikan pengguna ke isian manual. */
      const izin = kode === 'not-allowed' || kode === 'service-not-allowed';
      const layanan = kode === 'network' || kode === 'language-not-supported';
      bantuan.hidden = !izin && !layanan;
      if (izin) {
        $('suara-bantuan-teks').textContent = 'Izin mikrofon belum diberikan, jadi suara tidak bisa dipakai. Isi form manual di bawah, isinya sama lengkapnya.';
        $('suara-bantuan-langkah').hidden = true;
        if (btnTulis) btnTulis.textContent = 'Isi form manual';
      }
    },
    onSelesai: function () {
      if (!inginDengar) aturTombol(false);
    },
    /* Dipanggil saat pendengar berhenti sendiri. Kalau kalimatnya belum
       lengkap, nyalakan lagi; kalau sudah, biarkan berhenti. */
    onJeda: function () {
      if (!inginDengar || galatBerat) return false;
      if (sudahLengkap() && !menggantung()) {
        /* Potongan akun mungkin masih tersusul; beri satu putaran lagi. */
        if (tundaBerhenti === null) jadwalkanBerhenti();
        return tundaBerhenti !== null;
      }
      if (!adaFinal) {
        diamBeruntun += 1;
        if (diamBeruntun > 3) {
          inginDengar = false;
          return false;
        }
      }
      return true;
    },
  });
  pendengarSuara = pendengar;

  function tutup(): void {
    batalkanTunda();
    inginDengar = false;
    pendengar.lepas();
    aturTombol(false);
    kosongkanHasil();
    tulisStatusAwal();
    dialog.close();
  }

  function tulisStatusAwal(): void {
    batalkanTunda();
    bantuan.hidden = true;
    /* Teks bantuan bisa berubah ke pesan izin; kembalikan ke versi awal. */
    $('suara-bantuan-teks').textContent = 'Browser ini tidak bisa memakai pengenalan suara. Dua jalan yang tersedia:';
    $('suara-bantuan-langkah').hidden = false;
    if (btnTulis) btnTulis.textContent = 'Ketik transaksi';
    kumpul = '';
    adaFinal = false;
    diamBeruntun = 0;
    galatBerat = false;
    tulisStatus('Tekan tombol, lalu ucapkan nominal dan keterangannya.');
  }

  function mulaiUlang(): void {
    batalkanTunda();
    pendengar.lepas();
    aturTombol(false);
    kosongkanHasil();
    tulisStatusAwal();
    mulaiDengar(true);
  }

  dengar(buka, 'click', function () {
    arah = 'keluar';
    const awal = document.querySelector<HTMLInputElement>('input[name="arah-suara"][value="keluar"]');
    if (awal) awal.checked = true;
    tanggalInput.value = tanggalHariIni();
    kosongkanHasil();
    tulisStatusAwal();
    const form = $<HTMLDialogElement>('dialog-form');
    /* Dua dialog modal tidak boleh bertumpuk: form ditutup dulu. Setelah dialog
       suara selesai, form dibuka lagi supaya hasil suara tetap bisa diperbaiki
       lewat isian biasa. Simpan lewat suara menandai pulihkanForm = false. */
    pulihkanForm = form.hasAttribute('open');
    if (pulihkanForm) form.close();
    dialog.showModal();
    mulaiDengar(true);
  });

  dengar(tombol, 'click', function () {
    if (pendengar.aktif() || inginDengar) {
      berhenti();
      tulisStatus(sudahLengkap() ? 'Sudah cukup. Periksa ringkasan lalu simpan.' : 'Pengenalan suara dihentikan.');
      return;
    }
    kosongkanHasil();
    tulisStatusAwal();
    mulaiDengar(true);
  });

  /* Jalan keluar yang pasti: pindah ke isian biasa tanpa mengetik ulang. */
  dengar(btnTulis, 'click', function () {
    berhenti();
    pulihkanForm = true;
    tutup();
  });
  document.querySelectorAll<HTMLInputElement>('input[name="arah-suara"]').forEach(function (r) {
    dengar(r, 'change', function () {
      arah = r.value as 'masuk' | 'keluar' | 'transfer';
      /* Pilihan arah hanya membentuk hasil berikutnya; hasil yang sudah ada
         tidak diubah diam-diam supaya ringkasan tetap jujur. */
      kosongkanHasil();
      tulisStatusAwal();
    });
  });

  dengar(btnUlangi, 'click', mulaiUlang);
  /* Membetulkan jenis langsung dari ringkasan. Pilihan arah di atas hanya
     berlaku untuk kalimat berikutnya; hasil yang sudah ada diubah di sini. */
  dengar($<HTMLSelectElement>('suara-jenis'), 'change', function () {
    if (!siap) return;
    terapkanJenis($<HTMLSelectElement>('suara-jenis').value as 'masuk' | 'keluar' | 'transfer');
  });
  /* Membetulkan sumber dana dari ringkasan. Nilai yang dipilih langsung
     dipakai saat menyimpan, tanpa perlu mengulang kalimat. */
  dengar($<HTMLSelectElement>('suara-akun'), 'change', function () {
    if (!siap || siap.jenis === 'transfer') return;
    const nilai = $<HTMLSelectElement>('suara-akun').value;
    if (!nilai) return;
    siap.akun = nilai;
    /* Pengguna sudah memilih sumber dana QRIS, jadi simpan boleh jalan. */
    siap.perluKonfirmasi = false;
    /* Cara bayar yang tadi diucapkan tidak lagi berlaku setelah akun diubah. */
    metodeUcap = undefined;
    versiIsian += 1;
    tampilkanRingkasan();
    tulisJawab();
  });
  dengar($('btn-suara-batal'), 'click', tutup);
  dengar(dialog, 'close', function () {
    pendengar.lepas();
    aturTombol(false);
    kosongkanHasil();
    const form = $<HTMLDialogElement>('dialog-form');
    if (pulihkanForm && !form.hasAttribute('open')) {
      pulihkanForm = false;
      form.showModal();
    }
  });
  /* Klik di area gelap sekitar kartu juga menutup dialog. */
  dengar(dialog, 'click', function (e) {
    if (e.target === dialog) tutup();
  });

  dengar(btnSimpan, 'click', function () {
    if (!siap) return;
    const h = siap;
    const tanggal = tanggalSah(tanggalInput.value);
    const baru: Transaksi =
      h.jenis === 'transfer'
        ? { id: uid(), tanggal, jenis: 'transfer', jumlah: h.jumlah, keterangan: h.keterangan, kategori: 'Transfer', dari: h.dari, ke: h.ke }
        : { id: uid(), tanggal, jenis: h.jenis, jumlah: h.jumlah, keterangan: h.keterangan, kategori: h.kategori, akun: h.akun };
    data.transaksi.push(baru);
    data.barisBaruId = baru.id;
    if (simpanTransaksi()) render();
    toast('Tercatat lewat suara: ' + h.keterangan + ', Rp ' + new Intl.NumberFormat('id-ID').format(h.jumlah));
    pulihkanForm = false;
    tutup();
  });
}


/* ---------- Dialog hapus transaksi ---------- */
function bindDialogHapus(): void {
  dengar($('btn-hapus-batal'), 'click', function () {
    data.hapusIds = [];
    $<HTMLDialogElement>('dialog-hapus').close();
  });
  dengar($('btn-hapus-ya'), 'click', function () {
    const ids = data.hapusIds.slice();
    if (!ids.length) { $<HTMLDialogElement>('dialog-hapus').close(); return; }
    const jumlah = data.transaksi.filter(function (t) { return ids.indexOf(t.id) !== -1; }).length;
    data.transaksi = data.transaksi.filter(function (t) { return ids.indexOf(t.id) === -1; });
    data.dipilih = data.dipilih.filter(function (id) { return ids.indexOf(id) === -1; });
    data.hapusIds = [];
    if (simpanTransaksi()) render();
    $<HTMLDialogElement>('dialog-hapus').close();
    toast(jumlah > 1 ? jumlah + ' catatan dihapus dari buku' : 'Catatan dihapus dari buku');
  });
  dengar($<HTMLDialogElement>('dialog-hapus'), 'click', function (e) {
    if (e.target === e.currentTarget) {
      data.hapusIds = [];
      $<HTMLDialogElement>('dialog-hapus').close();
    }
  });
}

/* ---------- Tujuan: tombol, form, setoran ---------- */
function bindTujuan(): void {
  dengar($('btn-tujuan-baru'), 'click', function () { bukaDialogTujuan(null); });
  dengar($('btn-tujuan-batal'), 'click', function () { $<HTMLDialogElement>('dialog-tujuan').close(); });
  dengar($('btn-tujuan-hapus'), 'click', function () {
    if (!data.ubahTujuanId) return;
    const g = data.daftarTujuan.filter(function (x) { return x.id === data.ubahTujuanId; })[0];
    data.daftarTujuan = data.daftarTujuan.filter(function (x) { return x.id !== data.ubahTujuanId; });
    tulisDaftar(KUNCI_TUJUAN, data.daftarTujuan);
    $<HTMLDialogElement>('dialog-tujuan').close();
    renderKeuangan();
    toast('Tujuan dihapus: ' + (g ? g.nama : ''));
  });
  dengar($<HTMLDialogElement>('dialog-tujuan'), 'click', function (e) { if (e.target === e.currentTarget) $<HTMLDialogElement>('dialog-tujuan').close(); });

  dengar($<HTMLFormElement>('form-tujuan'), 'submit', function (e) {
    e.preventDefault();
    const namaEl = $<HTMLInputElement>('g-nama'), targetEl = $<HTMLInputElement>('g-target'), kumpulEl = $<HTMLInputElement>('g-terkumpul'), tglEl = $<HTMLInputElement>('g-tenggat');
    const nama = namaEl.value.trim();
    const target = parseJumlah(targetEl.value);
    const kumpul = kumpulEl.value.trim() === '' ? 0 : parseJumlah(kumpulEl.value);

    namaEl.setCustomValidity(nama ? '' : 'Nama tujuan belum diisi.');
    targetEl.setCustomValidity(target > 0 ? '' : 'Target harus lebih besar dari nol.');
    kumpulEl.setCustomValidity(kumpul >= 0 ? '' : 'Terkumpul tidak boleh negatif.');
    [namaEl, targetEl, kumpulEl].forEach(syncAria);
    const form = e.currentTarget as HTMLFormElement;
    if (!form.checkValidity()) { form.reportValidity(); return; }

    const idTujuan = data.ubahTujuanId;
    const isi: Tujuan = { id: idTujuan || uid(), nama: nama, target: target, terkumpul: kumpul, tenggat: tglEl.value || '' };
    if (idTujuan) {
      data.daftarTujuan = data.daftarTujuan.map(function (x) { return x.id === idTujuan ? isi : x; });
    } else {
      data.daftarTujuan.push(isi);
    }
    if (!tulisDaftar(KUNCI_TUJUAN, data.daftarTujuan)) return;
    $<HTMLDialogElement>('dialog-tujuan').close();
    renderKeuangan();
    toast(idTujuan ? 'Tujuan diperbarui' : 'Tujuan ditambahkan');
  });

  dengar($('btn-setor-batal'), 'click', function () { $<HTMLDialogElement>('dialog-setor').close(); });
  dengar($<HTMLDialogElement>('dialog-setor'), 'click', function (e) { if (e.target === e.currentTarget) $<HTMLDialogElement>('dialog-setor').close(); });
  dengar($<HTMLFormElement>('form-setor'), 'submit', function (e) {
    e.preventDefault();
    const el = $<HTMLInputElement>('s-jumlah');
    const n = parseJumlah(el.value);
    el.setCustomValidity(n > 0 ? '' : 'Jumlah setoran harus lebih besar dari nol.');
    syncAria(el);
    const form = e.currentTarget as HTMLFormElement;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const id = data.setorTujuanId;
    data.daftarTujuan = data.daftarTujuan.map(function (x) {
      if (x.id !== id) return x;
      x.terkumpul = (Number(x.terkumpul) || 0) + n;
      return x;
    });
    if (!tulisDaftar(KUNCI_TUJUAN, data.daftarTujuan)) return;
    $<HTMLDialogElement>('dialog-setor').close();
    renderKeuangan();
    toast('Setoran tercatat: ' + fmtRupiah.format(n));
  });

  dengar($('daftar-tujuan'), 'click', function (e) {
    const target = e.target as Element;
    const b = target.closest ? target.closest<HTMLButtonElement>('button[data-aksi]') : null;
    if (!b) return;
    const id = b.dataset.id;
    if (b.dataset.aksi === 'setor') bukaDialogSetor(id as string);
    else if (b.dataset.aksi === 'ubah') bukaDialogTujuan(id);
    else if (b.dataset.aksi === 'hapus') {
      data.daftarTujuan = data.daftarTujuan.filter(function (x) { return x.id !== id; });
      tulisDaftar(KUNCI_TUJUAN, data.daftarTujuan);
      renderKeuangan();
      toast('Tujuan dihapus');
    }
  });

  /* Tombol target di hero membuka tab tujuan */
  dengar($('btn-target'), 'click', function () {
    pindahLihat('tujuan', true);
  });
}


/* ---------- Kekayaan: aset + utang ---------- */
function bindKekayaan(): void {
  dengar($('btn-aset-baru'), 'click', function () { bukaDialogAset(null); });
  dengar($('btn-aset-kosong'), 'click', function () { bukaDialogAset(null); });
  dengar($('btn-aset-batal'), 'click', function () { $<HTMLDialogElement>('dialog-aset').close(); });
  dengar($<HTMLDialogElement>('dialog-aset'), 'click', function (e) { if (e.target === e.currentTarget) $<HTMLDialogElement>('dialog-aset').close(); });
  dengar($('btn-aset-hapus'), 'click', function () {
    const id = data.ubahAsetId;
    data.daftarAset = data.daftarAset.filter(function (x) { return x.id !== id; });
    tulisDaftar(KUNCI_ASET, data.daftarAset);
    $<HTMLDialogElement>('dialog-aset').close();
    renderKeuangan();
    toast('Aset dihapus');
  });
  dengar($('daftar-aset'), 'click', function (e) {
    const target = e.target as Element;
    const b = target.closest ? target.closest<HTMLButtonElement>('button[data-aset]') : null;
    if (b) bukaDialogAset(b.dataset.aset);
  });
  dengar($<HTMLFormElement>('form-aset'), 'submit', function (e) {
    e.preventDefault();
    const namaEl = $<HTMLInputElement>('a-nama'), nilaiEl = $<HTMLInputElement>('a-nilai');
    const nama = namaEl.value.trim(), nilai = parseJumlah(nilaiEl.value);
    namaEl.setCustomValidity(nama ? '' : 'Nama aset belum diisi.');
    nilaiEl.setCustomValidity(nilai > 0 ? '' : 'Nilai harus lebih besar dari nol.');
    [namaEl, nilaiEl].forEach(syncAria);
    const form = e.currentTarget as HTMLFormElement;
    if (!form.checkValidity()) { form.reportValidity(); return; }

    const id = data.ubahAsetId;
    const isi: Aset = { id: id || uid(), nama: nama, jenis: $<HTMLSelectElement>('a-jenis').value, nilai: nilai };
    if (id) data.daftarAset = data.daftarAset.map(function (x) { return x.id === id ? isi : x; });
    else data.daftarAset.push(isi);
    if (!tulisDaftar(KUNCI_ASET, data.daftarAset)) return;
    $<HTMLDialogElement>('dialog-aset').close();
    renderKeuangan();
    toast(id ? 'Aset diperbarui' : 'Aset ditambahkan');
  });

  dengar($('btn-utang-baru'), 'click', function () { bukaDialogUtang(null); });
  dengar($('btn-utang-kosong'), 'click', function () { bukaDialogUtang(null); });
  dengar($('btn-utang-batal'), 'click', function () { $<HTMLDialogElement>('dialog-utang').close(); });
  dengar($<HTMLDialogElement>('dialog-utang'), 'click', function (e) { if (e.target === e.currentTarget) $<HTMLDialogElement>('dialog-utang').close(); });
  dengar($('btn-utang-hapus'), 'click', function () {
    const id = data.ubahUtangId;
    data.daftarUtang = data.daftarUtang.filter(function (x) { return x.id !== id; });
    tulisDaftar(KUNCI_UTANG, data.daftarUtang);
    $<HTMLDialogElement>('dialog-utang').close();
    renderKeuangan();
    toast('Utang dihapus');
  });
  dengar($('daftar-utang'), 'click', function (e) {
    const target = e.target as Element;
    const b = target.closest ? target.closest<HTMLButtonElement>('button[data-utang]') : null;
    if (b) bukaDialogUtang(b.dataset.utang);
  });
  dengar($<HTMLFormElement>('form-utang'), 'submit', function (e) {
    e.preventDefault();
    const namaEl = $<HTMLInputElement>('h-nama'), sisaEl = $<HTMLInputElement>('h-sisa'), cicilEl = $<HTMLInputElement>('h-cicilan');
    const nama = namaEl.value.trim(), sisa = parseJumlah(sisaEl.value);
    const cicil = cicilEl.value.trim() === '' ? 0 : parseJumlah(cicilEl.value);
    namaEl.setCustomValidity(nama ? '' : 'Nama utang belum diisi.');
    sisaEl.setCustomValidity(sisa > 0 ? '' : 'Sisa utang harus lebih besar dari nol.');
    cicilEl.setCustomValidity(cicil >= 0 ? '' : 'Cicilan tidak boleh negatif.');
    [namaEl, sisaEl, cicilEl].forEach(syncAria);
    const form = e.currentTarget as HTMLFormElement;
    if (!form.checkValidity()) { form.reportValidity(); return; }

    const id = data.ubahUtangId;
    const isi: Utang = { id: id || uid(), nama: nama, sisa: sisa, cicilan: cicil };
    if (id) data.daftarUtang = data.daftarUtang.map(function (x) { return x.id === id ? isi : x; });
    else data.daftarUtang.push(isi);
    if (!tulisDaftar(KUNCI_UTANG, data.daftarUtang)) return;
    $<HTMLDialogElement>('dialog-utang').close();
    renderKeuangan();
    toast(id ? 'Utang diperbarui' : 'Utang ditambahkan');
  });
}

/* ---------- Anggaran per kategori ---------- */
function bukaDialogAnggaran(): void {
  const wrap = $('daftar-input-anggaran');
  wrap.innerHTML = '';
  const daftar = KATEGORI_KELUAR.slice();
  data.transaksi.forEach(function (t) {
    if (t.jenis === 'keluar' && daftar.indexOf(t.kategori) === -1) daftar.push(t.kategori);
  });
  daftar.forEach(function (k, i) {
    const label = document.createElement('label');
    label.setAttribute('for', 'ang-' + i);
    label.textContent = k;
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'ang-' + i;
    input.inputMode = 'decimal';
    input.setAttribute('data-kat', k);
    input.value = data.anggaran[k] ? String(data.anggaran[k]) : '';
    input.placeholder = 'mis. 500.000';
    wrap.appendChild(label);
    wrap.appendChild(input);
  });
  $<HTMLDialogElement>('dialog-anggaran').showModal();
}

function bindAnggaran(): void {
  dengar($('btn-anggaran'), 'click', bukaDialogAnggaran);
  dengar($('btn-kat-anggaran'), 'click', bukaDialogAnggaran);
  dengar($('btn-anggaran-batal'), 'click', function () { $<HTMLDialogElement>('dialog-anggaran').close(); });
  dengar($<HTMLDialogElement>('dialog-anggaran'), 'click', function (e) {
    if (e.target === e.currentTarget) $<HTMLDialogElement>('dialog-anggaran').close();
  });
  dengar($<HTMLFormElement>('form-anggaran'), 'submit', function (e) {
    e.preventDefault();
    const baru: Anggaran = {};
    $('daftar-input-anggaran').querySelectorAll<HTMLInputElement>('input').forEach(function (input) {
      const n = parseJumlah(input.value);
      const kat = input.getAttribute('data-kat');
      if (n && kat) baru[kat] = n;
    });
    if (!simpanAnggaran(baru)) return;
    data.anggaran = baru;
    render();
    $<HTMLDialogElement>('dialog-anggaran').close();
    toast('Anggaran tersimpan');
  });
}

/* ---------- Kartu Kesehatan Finansial: pindah tab / buka form ---------- */
function bindKesehatan(): void {
  dengar($('panel-kesehatan'), 'click', function (e) {
    const target = e.target as Element;
    const pemicu = target.closest ? target.closest<HTMLElement>('[data-pindah], #sehat-aksi') : null;
    if (!pemicu) return;
    if (pemicu.id === 'sehat-aksi' && pemicu.dataset.aksi === 'catat') {
      bukaForm(null);
      return;
    }
    const tab = pemicu.dataset.pindah;
    if (tab) pindahLihat(tab, true);
  });
}

/* ---------- Unduh CSV + backup/impor JSON ---------- */
function csvEscape(v: string): string {
  return '"' + String(v).replace(/"/g, '""') + '"';
}

function unduhBerkas(isi: string, nama: string, tipe: string): void {
  const blob = new Blob([isi], { type: tipe });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function bindCsv(): void {
  dengar($('btn-csv'), 'click', function () {
    const list = terapkanFilter(data.transaksi).sort(urutTerbaru);
    if (list.length === 0) { toast('Belum ada catatan untuk diunduh'); return; }
    const baris = ['Tanggal;Keterangan;Kategori;Akun;Jenis;Jumlah (Rp)'];
    list.forEach(function (t) {
      const akun = t.jenis === 'transfer'
        ? (t.dari || 'Tunai') + ' → ' + (t.ke || 'Bank')
        : (t.akun || 'Tunai');
      baris.push([
        csvEscape(t.tanggal), csvEscape(t.keterangan), csvEscape(t.kategori),
        csvEscape(akun),
        csvEscape(t.jenis === 'transfer' ? 'Transfer' : t.jenis === 'masuk' ? 'Masuk' : 'Keluar'),
        String(t.jumlah)
      ].join(';'));
    });
    const f = bacaFilter();
    unduhBerkas('\uFEFF' + baris.join('\r\n'),
      'kelola-uang-' + (f.bulan === 'semua' ? 'semua-bulan' : f.bulan) + '.csv',
      'text/csv;charset=utf-8');
    toast('CSV diunduh (' + list.length + ' baris)');
  });
}

/* Backup JSON: satu paket seluruh isi localStorage aplikasi. */
function backupJSON(): void {
  const kosong = data.transaksi.length === 0 &&
    Object.keys(data.anggaran).length === 0 &&
    data.daftarTujuan.length === 0 && data.daftarAset.length === 0 && data.daftarUtang.length === 0;
  if (kosong) { toast('Belum ada data untuk di-backup'); return; }
  const paket = {
    app: 'kelola-uang',
    versi: 1,
    tanggal: new Date().toISOString(),
    transaksi: data.transaksi,
    anggaran: data.anggaran,
    tujuan: data.daftarTujuan,
    aset: data.daftarAset,
    utang: data.daftarUtang
  };
  unduhBerkas(JSON.stringify(paket, null, 2),
    'kelola-uang-backup-' + new Date().toISOString().slice(0, 10) + '.json',
    'application/json');
  toast('Backup JSON diunduh');
}

interface PaketBackup {
  app?: unknown; transaksi?: unknown; anggaran?: unknown;
  tujuan?: unknown; aset?: unknown; utang?: unknown;
}

const BATAS_BERKAS = 2 * 1024 * 1024;
const BATAS_BARIS_IMPOR = 20000;

/* Impor JSON: validasi ketat, ganti seluruh data, lalu simpan ulang. */
function imporJSON(file: File): void {
  /* Batas ukuran dan jumlah baris: berkas sebesar ini sudah jauh melebihi
     isi buku keuangan wajar, dan membaca berkas raksasa hanya membekukan
     tab lalu berisiko kehilangan data yang belum tersinkron. */
  if (file.size > BATAS_BERKAS) {
    toast('Berkas terlalu besar. Maksimal 2 MB.');
    return;
  }
  const baca = new FileReader();
  baca.onload = function () {
    try {
      const p = JSON.parse(String(baca.result)) as PaketBackup;
      if (!p || p.app !== 'kelola-uang' || !Array.isArray(p.transaksi)) throw new Error('format');
      if ((p.transaksi as unknown[]).length > BATAS_BARIS_IMPOR) {
        toast('Terlalu banyak catatan: maksimal ' + BATAS_BARIS_IMPOR + ' baris.');
        return;
      }

      const bersih: Transaksi[] = [];
      (p.transaksi as unknown[]).forEach(function (r) {
        const x = (r || {}) as Partial<Transaksi>;
        const jenis = x.jenis === 'masuk' || x.jenis === 'keluar' || x.jenis === 'transfer' ? x.jenis : null;
        const jumlah = Number(x.jumlah);
        const tanggal = typeof x.tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.tanggal) ? x.tanggal : null;
        if (!jenis || !tanggal || !(jumlah > 0)) throw new Error('baris tidak valid');
        const isi: Transaksi = {
          id: typeof x.id === 'string' && x.id ? x.id : uid(),
          tanggal: tanggal,
          jenis: jenis,
          jumlah: Math.round(jumlah),
          keterangan: String(x.keterangan || '').slice(0, 80) || 'Tanpa keterangan',
          kategori: String(x.kategori || '').slice(0, 40) || (jenis === 'transfer' ? 'Transfer' : 'Lainnya')
        };
        if (jenis === 'transfer') {
          isi.dari = DAFTAR_AKUN.indexOf((x.dari || 'Tunai') as 'Tunai') !== -1 ? (x.dari as 'Tunai') : 'Tunai';
          isi.ke = DAFTAR_AKUN.indexOf((x.ke || 'Bank') as 'Tunai') !== -1 ? (x.ke as 'Tunai') : 'Bank';
        } else {
          isi.akun = DAFTAR_AKUN.indexOf((x.akun || 'Tunai') as 'Tunai') !== -1 ? (x.akun as 'Tunai') : 'Tunai';
        }
        bersih.push(isi);
      });

      const anggaran: Anggaran = {};
      if (p.anggaran && typeof p.anggaran === 'object') {
        Object.keys(p.anggaran as Record<string, unknown>).forEach(function (k) {
          const n = Number((p.anggaran as Record<string, unknown>)[k]);
          if (n > 0) anggaran[k] = Math.round(n);
        });
      }
      const daftar = function (v: unknown): Record<string, unknown>[] {
        return Array.isArray(v) ? v.filter(function (x) { return !!x && typeof x === 'object'; }) as Record<string, unknown>[] : [];
      };
      const tujuan: Tujuan[] = daftar(p.tujuan).map(function (x) {
        return { id: String(x.id || uid()), nama: String(x.nama || 'Tanpa nama').slice(0, 40), target: Math.max(0, Math.round(Number(x.target) || 0)), terkumpul: Math.max(0, Math.round(Number(x.terkumpul) || 0)), tenggat: /^\d{4}-\d{2}-\d{2}$/.test(String(x.tenggat || '')) ? String(x.tenggat) : '' };
      });
      const aset: Aset[] = daftar(p.aset).map(function (x) {
        return { id: String(x.id || uid()), nama: String(x.nama || 'Tanpa nama').slice(0, 40), jenis: String(x.jenis || 'Lainnya'), nilai: Math.max(0, Math.round(Number(x.nilai) || 0)) };
      });
      const utang: Utang[] = daftar(p.utang).map(function (x) {
        return { id: String(x.id || uid()), nama: String(x.nama || 'Tanpa nama').slice(0, 40), sisa: Math.max(0, Math.round(Number(x.sisa) || 0)), cicilan: Math.max(0, Math.round(Number(x.cicilan) || 0)) };
      });

      data.transaksi = bersih;
      data.anggaran = anggaran;
      data.daftarTujuan = tujuan;
      data.daftarAset = aset;
      data.daftarUtang = utang;
      simpanTransaksi();
      simpanAnggaran(anggaran);
      tulisDaftar(KUNCI_TUJUAN, tujuan);
      tulisDaftar(KUNCI_ASET, aset);
      tulisDaftar(KUNCI_UTANG, utang);
      data.barisTampil = BATAS_BARIS;
      data.dipilih = [];
      render();
      toast('Data dipulihkan: ' + bersih.length + ' catatan');
    } catch {
      toast('Berkas JSON tidak dikenali. Gunakan berkas hasil Backup JSON.');
    }
  };
  baca.readAsText(file);
}

/* ---------- Validasi global: sinkron aria-invalid ---------- */
function bindValidasiGlobal(): void {
  dengar(document, 'blur', function (e) { syncAria(e.target as HTMLElement); }, true);
  dengar(document, 'input', function (e) {
    const el = e.target as HTMLInputElement;
    if (el.id === 'f-jumlah') el.setCustomValidity('');
    if (el.id === 'f-ke' || el.id === 'f-dari') el.setCustomValidity('');
    if (el.hasAttribute && el.hasAttribute('aria-invalid')) syncAria(el);
  });
  dengar(document, 'invalid', function (e) { syncAria(e.target as HTMLElement); }, true);
}

/* ---------- Filter & aksi umum ---------- */
function bindFilter(): void {
  dengar($('tabel-body'), 'click', function (e) {
    const target = e.target as Element;
    const btn = target && target.closest ? target.closest<HTMLButtonElement>('button[data-aksi]') : null;
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    let t: Transaksi | undefined;
    for (let i = 0; i < data.transaksi.length; i++) {
      if (data.transaksi[i].id === id) { t = data.transaksi[i]; break; }
    }
    if (!t) return;
    const aksi = btn.getAttribute('data-aksi');
    if (aksi === 'ubah') bukaForm(t);
    else if (aksi === 'salin') bukaForm(t, true);
    else bukaHapus(t);
  });

  dengar($('tabel-body'), 'change', function (e) {
    const target = e.target as HTMLInputElement;
    if (!target || target.type !== 'checkbox' || !target.classList.contains('pilih-catatan')) return;
    const id = target.getAttribute('data-pilih') || '';
    if (!id) return;
    const posisi = data.dipilih.indexOf(id);
    if (target.checked && posisi === -1) data.dipilih.push(id);
    else if (!target.checked && posisi !== -1) data.dipilih.splice(posisi, 1);
    perbaruiPilihBar();
  });

  dengar($<HTMLInputElement>('pilih-semua'), 'change', function () {
    const semua = $<HTMLInputElement>('pilih-semua');
    data.dipilih = [];
    if (semua.checked) {
      document.querySelectorAll<HTMLInputElement>('#tabel-body .pilih-catatan').forEach(function (k) {
        const id = k.getAttribute('data-pilih') || '';
        if (id && data.dipilih.indexOf(id) === -1) data.dipilih.push(id);
      });
    }
    perbaruiPilihBar();
  });

  dengar($('btn-batal-pilih'), 'click', function () {
    data.dipilih = [];
    perbaruiPilihBar();
  });

  dengar($('btn-hapus-terpilih'), 'click', function () {
    if (!data.dipilih.length) return;
    bukaHapusBanyak(data.dipilih.slice());
  });

  bindCsv();

  /* Filter bulan Ringkasan berbagi nilai dengan filter Transaksi. */
  dengar($<HTMLSelectElement>('ring-bulan'), 'change', function () {
    $<HTMLSelectElement>('filter-bulan').value = $<HTMLSelectElement>('ring-bulan').value;
    data.barisTampil = BATAS_BARIS;
    render();
  });

  /* Tombol cepat di dalam empty state. */
  dengar($('btn-kosong-contoh'), 'click', function () {
    isiContoh();
    render();
    toast('Contoh data dimuat');
  });
  dengar($('btn-tujuan-kosong'), 'click', function () { bukaDialogTujuan(null); });

  /* Backup & impor JSON. */
  dengar($('btn-backup'), 'click', backupJSON);
  dengar($('btn-impor'), 'click', function () { $<HTMLInputElement>('impor-json').click(); });
  dengar($<HTMLInputElement>('impor-json'), 'change', function () {
    const el = $<HTMLInputElement>('impor-json');
    const file = el.files && el.files[0];
    if (file) imporJSON(file);
    el.value = '';
  });

  dengar($<HTMLFormElement>('form-filter'), 'submit', function (e) {
    e.preventDefault();
    if (timerCari) clearTimeout(timerCari);
    data.barisTampil = BATAS_BARIS;
    render();
  });
  dengar($<HTMLSelectElement>('filter-bulan'), 'change', function () {
    $<HTMLSelectElement>('ring-bulan').value = $<HTMLSelectElement>('filter-bulan').value;
    data.barisTampil = BATAS_BARIS;
    render();
  });
  dengar($<HTMLSelectElement>('filter-jenis'), 'change', function () {
    data.barisTampil = BATAS_BARIS;
    render();
  });
  dengar($<HTMLInputElement>('filter-cari'), 'input', function () {
    if (timerCari) clearTimeout(timerCari);
    timerCari = setTimeout(function () {
      data.barisTampil = BATAS_BARIS;
      render();
    }, 300);
  });
  dengar($('btn-muat-lagi'), 'click', function () {
    data.barisTampil += BATAS_BARIS;
    renderTampilan('transaksi');
  });
  dengar($('nav-catat'), 'click', function () { bukaForm(null); });
}
