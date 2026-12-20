// Penanda alur reset password OTP: listener auth di induk menunda perpindahan
// ke aplikasi sampai password baru selesai disimpan setelah verifyOtp recovery.
let resetSandiAktif = false;

export function tandaiResetSandi(aktif: boolean): void {
  resetSandiAktif = aktif;
}

export function sedangResetSandi(): boolean {
  return resetSandiAktif;
}
