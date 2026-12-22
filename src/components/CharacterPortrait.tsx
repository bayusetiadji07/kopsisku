import { UNIFORM_OPTIONS } from '../data/storyData';
import {
  CharacterExpression,
  CharacterId,
  PlayerGender,
  UniformId,
} from '../types/game';
import type { Look } from '../world/crowd';

interface CharacterPortraitProps {
  characterId: CharacterId;
  uniform?: UniformId;
  gender?: PlayerGender;
  expression?: CharacterExpression;
  size?: number;
  /** Colours of someone from the random crowd. */
  look?: Look;
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

export function CharacterPortrait({
  characterId,
  uniform = 'smp-biru',
  gender = 'female',
  expression = 'normal',
  size = 76,
  look,
}: CharacterPortraitProps) {
  const playerUniform =
    UNIFORM_OPTIONS.find((u) => u.id === uniform) ?? UNIFORM_OPTIONS[0];

  const palette = (() => {
    if (look)
      return {
        bg: '#E0F2FE',
        skin: hex(look.skin),
        hair: hex(look.hair),
        shirt: hex(look.shirt),
        accent: hex(look.accent),
        hijab: look.hijab === undefined ? null : hex(look.hijab),
        peci: Boolean(look.peci),
        glasses: Boolean(look.glasses),
      };
    switch (characterId) {
      case 'bu_rahma':
        return {
          bg: '#FEF3C7',
          skin: '#F1C29B',
          hair: '#2C1E18',
          shirt: '#9A6B4C',
          accent: '#FDE68A',
          hijab: '#D97706',
          peci: false,
          glasses: false,
        };
      case 'pak_darto':
        return {
          bg: '#FFEDD5',
          skin: '#E2AB82',
          hair: '#4B5563',
          shirt: '#2563EB',
          accent: '#FBBF24',
          hijab: null,
          peci: true,
          glasses: false,
        };
      case 'dimas':
        return {
          bg: '#DBEAFE',
          skin: '#E9B58E',
          hair: '#1F2937',
          shirt: '#F8FAFC',
          accent: '#DC2626',
          hijab: null,
          peci: false,
          glasses: false,
        };
      case 'sari':
        return {
          bg: '#D1FAE5',
          skin: '#F4C7A1',
          hair: '#3B2314',
          shirt: '#F8FAFC',
          accent: '#10B981',
          hijab: null,
          peci: false,
          glasses: true,
        };
      case 'bu_tini':
        return {
          bg: '#FFE4E6',
          skin: '#E0A77C',
          hair: '#2C1E18',
          shirt: '#C2410C',
          accent: '#FFF7ED',
          hijab: '#FDA4AF',
          peci: false,
          glasses: false,
        };
      case 'pak_budi':
        return {
          bg: '#DBEAFE',
          skin: '#DCA27A',
          hair: '#9CA3AF',
          shirt: '#3B6EA5',
          accent: '#1E293B',
          hijab: null,
          peci: false,
          glasses: true,
        };
      case 'bu_ijah':
        return {
          bg: '#DCFCE7',
          skin: '#D99B70',
          hair: '#2C1E18',
          shirt: '#15803D',
          accent: '#FACC15',
          hijab: '#5EEAD4',
          peci: false,
          glasses: false,
        };
      case 'bang_jali':
        return {
          bg: '#FEE2E2',
          skin: '#C98A5E',
          hair: '#111827',
          shirt: '#DC2626',
          accent: '#166534',
          hijab: null,
          peci: false,
          glasses: false,
        };
      case 'ibu':
        return {
          bg: '#FCE7F3',
          skin: '#F1C29B',
          hair: '#2C1E18',
          shirt: '#F9A8D4',
          accent: '#FEF3C7',
          hijab: '#FBCFE8',
          peci: false,
          glasses: false,
        };
      case 'pak_joko':
        return {
          bg: '#FFEDD5',
          skin: '#C98A5E',
          hair: '#111827',
          shirt: '#F97316',
          accent: '#FFFFFF',
          hijab: null,
          peci: false,
          glasses: false,
        };
      case 'pak_rt':
        return {
          bg: '#FEF3C7',
          skin: '#C68A60',
          hair: '#6B7280',
          shirt: '#7C2D12',
          accent: '#FCD34D',
          hijab: null,
          peci: true,
          glasses: false,
        };
      case 'bu_nila':
        return {
          bg: '#E0E7FF',
          skin: '#F0BD95',
          hair: '#1C1917',
          shirt: '#4338CA',
          accent: '#C7D2FE',
          hijab: null,
          peci: false,
          glasses: true,
        };
      case 'siswa':
        return {
          bg: '#E0E7FF',
          skin: '#E6B18A',
          hair: '#111827',
          shirt: '#F8FAFC',
          accent: '#3B82F6',
          hijab: null,
          peci: false,
          glasses: false,
        };
      case 'player':
      default:
        return {
          bg: '#A9D6E5',
          skin: '#F2C29B',
          hair: '#261A14',
          shirt: playerUniform.shirtHex,
          accent: playerUniform.accentHex,
          // The same white hijab the girl wears in the world
          hijab: gender === 'female' ? '#EEEAFB' : null,
          peci: false,
          glasses: false,
        };
    }
  })();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-lg border-2 border-[#3E2723] bg-[#FFFBF2]"
      aria-hidden="true"
    >
      <rect width="64" height="64" fill={palette.bg} />
      {/* Shoulders & Shirt */}
      <rect x="12" y="42" width="40" height="22" rx="6" fill={palette.shirt} />
      {/* Accent Tie / Sash */}
      <rect x="28" y="42" width="8" height="20" fill={palette.accent} />
      {/* Neck */}
      <rect x="26" y="36" width="12" height="9" fill={palette.skin} />
      {/* Hijab Back if applicable */}
      {palette.hijab && (
        <g fill={palette.hijab} stroke="#3E2723" strokeOpacity="0.35" strokeWidth="1.2">
          <path d="M20 38 L44 38 L50 52 Q32 60 14 52 Z" />
          <rect x="13" y="8" width="38" height="39" rx="17" />
        </g>
      )}
      {/* Face */}
      <rect x="18" y="14" width="28" height="25" rx="8" fill={palette.skin} />
      {/* Hair or Hijab front */}
      {!palette.hijab && (
        look?.skirt ? (
          <>
            <rect x="15" y="9" width="34" height="12" rx="6" fill={palette.hair} />
            <rect x="14" y="16" width="5" height="19" rx="2" fill={palette.hair} />
            <rect x="45" y="16" width="5" height="19" rx="2" fill={palette.hair} />
            <rect x="42" y="12" width="6" height="4" rx="1.5" fill={palette.accent} />
          </>
        ) : (
          <>
            <rect x="16" y="10" width="32" height="11" rx="5" fill={palette.hair} />
            <rect x="16" y="16" width="4" height="9" fill={palette.hair} />
            <rect x="44" y="16" width="4" height="9" fill={palette.hair} />
            {characterId === 'player' && gender === 'male' && (
              <polygon points="24,18 29,14 33,18 37,14 41,18" fill={palette.hair} />
            )}
          </>
        )
      )}
      {/* Peci for Pak Darto */}
      {palette.peci && (
        <rect x="19" y="6" width="26" height="9" rx="2" fill="#1C1917" />
      )}

      {/* Rosy cheeks when happy */}
      {expression === 'happy' && (
        <>
          <ellipse cx="22" cy="30" rx="2.5" ry="1.5" fill="#F87171" opacity="0.55" />
          <ellipse cx="42" cy="30" rx="2.5" ry="1.5" fill="#F87171" opacity="0.55" />
        </>
      )}

      {/* Eyes & Brows by expression */}
      {expression === 'happy' ? (
        <g fill="none" stroke="#1C1411" strokeWidth="2.2" strokeLinecap="round">
          <path d="M22 27 Q25 23 28 27" />
          <path d="M36 27 Q39 23 42 27" />
        </g>
      ) : expression === 'annoyed' ? (
        <>
          <line
            x1="21"
            y1="21.5"
            x2="28"
            y2="24"
            stroke="#1C1411"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="43"
            y1="21.5"
            x2="36"
            y2="24"
            stroke="#1C1411"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect x="23" y="25" width="4" height="3.5" rx="1" fill="#1C1411" />
          <rect x="37" y="25" width="4" height="3.5" rx="1" fill="#1C1411" />
          {/* Annoyance stress mark */}
          <path
            d="M46 13 L49 16 M49 13 L46 16"
            stroke="#DC2626"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <rect x="23" y="24" width="4" height="5" rx="1" fill="#1C1411" />
          <rect x="37" y="24" width="4" height="5" rx="1" fill="#1C1411" />
        </>
      )}

      {/* Glasses for Sari */}
      {palette.glasses && (
        <g fill="none" stroke="#334155" strokeWidth="1.5">
          <rect x="21" y="22.5" width="8" height="7" rx="1.5" />
          <rect x="35" y="22.5" width="8" height="7" rx="1.5" />
          <line x1="29" y1="26" x2="35" y2="26" />
        </g>
      )}

      {/* Mouth by expression */}
      {expression === 'happy' ? (
        <path
          d="M26 31.5 Q32 37.5 38 31.5 Z"
          fill="#991B1B"
          stroke="#78350F"
          strokeWidth="1.2"
        />
      ) : expression === 'annoyed' ? (
        <path
          d="M27 34.5 Q32 31 37 34.5"
          fill="none"
          stroke="#78350F"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M27 32 Q32 36 37 32"
          fill="none"
          stroke="#78350F"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
