import { normaliseUpgrades } from './upgrades';
import { CategoryStatsMap, GameSaveState, NumeracyCategory } from '../types/game';

const STORAGE_KEY = 'koperasi_juara_save_v2';

function getStorageKey(uid?: string | null): string {
  return uid ? `${STORAGE_KEY}_${uid}` : STORAGE_KEY;
}

export function createEmptyCategoryStats(): CategoryStatsMap {
  return {
    Bilangan: { attempts: 0, correct: 0, points: 0 },
    'Konversi Satuan': { attempts: 0, correct: 0, points: 0 },
    Persentase: { attempts: 0, correct: 0, points: 0 },
    Data: { attempts: 0, correct: 0, points: 0 },
    Proporsi: { attempts: 0, correct: 0, points: 0 },
  };
}

export function loadSaveState(uid?: string | null): GameSaveState | null {
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSaveState;
    if (!parsed || !parsed.profile || typeof parsed.stepIndex !== 'number') {
      return null;
    }
    return {
      ...parsed,
      profile: {
        ...parsed.profile,
        gradeLevel: parsed.profile.gradeLevel ?? 7,
        gender: parsed.profile.gender ?? 'female',
      },
      satisfaction: parsed.satisfaction ?? 4.0,
      numeracyPoints: parsed.numeracyPoints ?? 0,
      categoryStats: parsed.categoryStats ?? createEmptyCategoryStats(),
      bgmVolume: typeof parsed.bgmVolume === 'number' ? parsed.bgmVolume : 0.6,
      queueTimerEnabled: parsed.queueTimerEnabled ?? true,
      pendingDeliveryBoxes: parsed.pendingDeliveryBoxes ?? false,
      // Saves written before the upgrade shop existed have no `upgrades`.
      upgrades: normaliseUpgrades(parsed.upgrades),
    };
  } catch {
    return null;
  }
}

export function persistSaveState(state: GameSaveState, uid?: string | null): void {
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSaveState(uid?: string | null): void {
  try {
    localStorage.removeItem(getStorageKey(uid));
  } catch {
    // Ignore
  }
}

export function formatRupiah(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return amount < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function formatRibuan(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return amount < 0 ? `-${formatted}` : formatted;
}

/**
 * Menerima input angka seperti "15000", "15.000", "Rp15.000", "Rp 15.000", atau "25%".
 */
export function parseNumericInput(
  raw: string,
  mode: 'currency' | 'percent' | 'number'
): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (mode === 'currency') {
    // Hapus Rp, spasi, dan akhiran ,00 jika ada
    let cleaned = trimmed
      .replace(/rp/gi, '')
      .replace(/\s+/g, '')
      .replace(/,00$/, '');
    // Hapus pemisah ribuan titik atau koma
    cleaned = cleaned.replace(/[.,]/g, '');
    if (!/^-?\d+$/.test(cleaned)) return null;
    const val = parseInt(cleaned, 10);
    return Number.isFinite(val) ? val : null;
  }

  if (mode === 'percent') {
    const cleaned = trimmed
      .replace(/%/g, '')
      .replace(/\s+/g, '')
      .replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
    const val = parseFloat(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  // mode === 'number'
  const cleaned = trimmed.replace(/\s+/g, '').replace(/\./g, '');
  if (!/^-?\d+$/.test(cleaned)) return null;
  const val = parseInt(cleaned, 10);
  return Number.isFinite(val) ? val : null;
}

export function downloadRekapCSV(
  save: GameSaveState,
  literasi?: { asked: number; firstTry: number },
  sikap?: { baik: number; semua: number }
): void {
  const categories: NumeracyCategory[] = [
    'Bilangan',
    'Konversi Satuan',
    'Persentase',
    'Data',
    'Proporsi',
  ];
  const today = new Date().toISOString().slice(0, 10);
  const levelLabel =
    save.profile.gradeLevel === 7
      ? 'Dasar (Kelas 7)'
      : save.profile.gradeLevel === 8
      ? 'Menengah (Kelas 8)'
      : 'Mahir (Kelas 9)';

  const rows: string[][] = [
    [
      'Nama',
      'Kelas',
      'Level',
      'Kategori',
      'Benar',
      'Percobaan',
      'Akurasi (%)',
      'Skor',
      'Tanggal',
    ],
  ];

  for (const cat of categories) {
    const stat = save.categoryStats[cat];
    const acc =
      stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : 0;
    rows.push([
      save.profile.name,
      `Kelas ${save.profile.gradeLevel}`,
      levelLabel,
      cat,
      String(stat.correct),
      String(stat.attempts),
      String(acc),
      String(stat.points),
      today,
    ]);
  }

  const totalCorrect = categories.reduce(
    (s, c) => s + save.categoryStats[c].correct,
    0
  );
  const totalAttempts = categories.reduce(
    (s, c) => s + save.categoryStats[c].attempts,
    0
  );
  const totalAcc =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  rows.push([
    save.profile.name,
    `Kelas ${save.profile.gradeLevel}`,
    levelLabel,
    'TOTAL',
    String(totalCorrect),
    String(totalAttempts),
    String(totalAcc),
    String(save.numeracyPoints),
    today,
  ]);

  // Literasi dihitung per pertanyaan bacaan, jadi tidak ikut dijumlahkan di TOTAL
  if (literasi && literasi.asked > 0) {
    rows.push([
      save.profile.name,
      `Kelas ${save.profile.gradeLevel}`,
      levelLabel,
      'Literasi (pertanyaan bacaan)',
      String(literasi.firstTry),
      String(literasi.asked),
      String(Math.round((literasi.firstTry / literasi.asked) * 100)),
      '-',
      today,
    ]);
  }

  if (sikap && sikap.semua > 0) {
    rows.push([
      save.profile.name,
      `Kelas ${save.profile.gradeLevel}`,
      levelLabel,
      'Sikap (keputusan tepat)',
      String(sikap.baik),
      String(sikap.semua),
      String(Math.round((sikap.baik / sikap.semua) * 100)),
      '-',
      today,
    ]);
  }

  const escapeCsv = (val: string) =>
    `"${val.replace(/"/g, '""')}"`;

  const csvContent =
    '\uFEFF' + rows.map((r) => r.map(escapeCsv).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rekap-numerasi-${save.profile.name.toLowerCase().replace(/\s+/g, '-')}-${today}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
