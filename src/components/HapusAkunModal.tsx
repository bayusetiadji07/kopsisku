import { useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Loader2, LogIn, Trash2 } from 'lucide-react';
import { ResolvedDevice } from '../types/game';
import { Modal } from './Modal';

interface HapusAkunModalProps {
  authUser: User | null;
  authReady: boolean;
  busy: boolean;
  error: string | null;
  done: boolean;
  displayDevice: ResolvedDevice;
  onSignIn: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const BTN = 'w-full min-h-[48px] px-4 rounded-xl font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-default';

/** Deleting the account for good: who, what goes, and one deliberate tick. */
export function HapusAkunModal({ authUser, authReady, busy, error, done, displayDevice, onSignIn, onDelete, onClose }: HapusAkunModalProps) {
  const [sure, setSure] = useState(false);

  if (done) {
    return (
      <Modal id="hapus-akun" title="Akun Sudah Dihapus" displayDevice={displayDevice} onClose={onClose}
        footer={<button type="button" onClick={onClose} className={`${BTN} bg-[#0F766E] hover:bg-[#0D655E] text-white`}>Selesai</button>}
      >
        <p role="status" className="flex gap-2 text-sm sm:text-base">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#0F766E]" aria-hidden="true" />
          <span>Data akun dan progresmu di internet sudah dihapus, begitu juga salinannya di perangkat ini. Akun Google milikmu tidak berubah.</span>
        </p>
      </Modal>
    );
  }

  return (
    <Modal
      id="hapus-akun"
      title="Hapus Akun"
      subtitle={authUser ? `Akun ${authUser.email ?? authUser.displayName ?? 'Google'}` : 'Masuk dulu supaya kami tahu akun mana yang dihapus.'}
      displayDevice={displayDevice}
      onClose={busy ? undefined : onClose}
      footer={
        <div className="space-y-2">
          {error && <p role="alert" className="text-sm font-semibold text-[#B91C1C]">{error}</p>}
          {authUser ? (
            <button type="button" onClick={onDelete} disabled={!sure || busy} className={`${BTN} bg-[#B91C1C] hover:bg-[#991B1B] text-white`}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Trash2 className="w-4 h-4" aria-hidden="true" />}
              {busy ? 'Menghapus…' : 'Hapus akun selamanya'}
            </button>
          ) : (
            <button type="button" onClick={onSignIn} disabled={!authReady || busy} className={`${BTN} bg-[#0F766E] hover:bg-[#0D655E] text-white`}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <LogIn className="w-4 h-4" aria-hidden="true" />}
              {busy ? 'Menghubungkan…' : 'Masuk dengan Google'}
            </button>
          )}
        </div>
      }
    >
      <div className="text-sm sm:text-base space-y-3">
        <p>Yang dihapus dan <strong>tidak bisa dikembalikan</strong>:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>nama, email, dan alamat foto dari akun Google</li>
          <li>progres permainan yang tersimpan di internet</li>
          <li>namamu di papan peringkat</li>
          <li>progres akun ini di perangkat ini</li>
        </ul>
        <p className="text-[#6D5647]">Akun Google milikmu tidak ikut terhapus. Tutup dulu game ini di perangkat lain, supaya progres lama tidak terkirim lagi.</p>
        {authUser && (
          <>
            <p className="text-[#6D5647]">Google akan memintamu memilih akun sekali lagi, untuk memastikan ini memang kamu.</p>
            <label className="flex items-center gap-3 min-h-[48px] p-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] font-semibold cursor-pointer">
              <input type="checkbox" checked={sure} disabled={busy} onChange={(e) => setSure(e.target.checked)} className="w-5 h-5 shrink-0 accent-[#B91C1C]" />
              Saya mengerti dan ingin menghapus akun ini.
            </label>
          </>
        )}
      </div>
    </Modal>
  );
}
