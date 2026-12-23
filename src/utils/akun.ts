/** The address the "delete my account" page links to, for players without the app. */
const PARAM = 'hapus-akun';

export const mintaHapusAkun = (search: string) => new URLSearchParams(search).has(PARAM);

/** So that a reload after closing the dialog does not open it again. */
export function lupakanPermintaan(): void {
  if (typeof window !== 'undefined' && mintaHapusAkun(window.location.search)) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}

const codeOf = (err: unknown) => (typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '');

export function pesanMasuk(err: unknown): string {
  switch (codeOf(err)) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Login Google dibatalkan.';
    case 'auth/popup-blocked':
      return 'Popup login diblokir oleh browser. Izinkan popup lalu coba lagi.';
    case 'auth/unauthorized-domain':
      return 'Login Google belum diaktifkan untuk alamat situs ini. Kamu tetap bisa bermain, progres tersimpan di perangkat ini.';
    case 'auth/user-mismatch':
      return 'Itu akun Google yang berbeda. Pilih akun yang sedang kamu pakai bermain.';
    default:
      return 'Gagal masuk dengan Google. Silakan coba lagi.';
  }
}
