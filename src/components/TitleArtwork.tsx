import { PlayerGender, UniformId } from '../types/game';
import { UNIFORM_OPTIONS } from '../data/storyData';

/**
 * Sunny Indonesian SMP schoolyard & Koperasi Sekolah backdrop illustration.
 */
export function SchoolBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 810"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B9AE8" />
          <stop offset="52%" stopColor="#8FD0FF" />
          <stop offset="100%" stopColor="#E0F4FF" />
        </linearGradient>
        <linearGradient id="sunRay" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FEF9C3" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="lawnGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#84CC16" />
          <stop offset="100%" stopColor="#4D7C0F" />
        </linearGradient>
        <linearGradient id="roofGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="counterWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D99B66" />
          <stop offset="100%" stopColor="#A86534" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect width="1440" height="810" fill="url(#skyGrad)" />

      {/* Warm sunlight beams */}
      <polygon points="350,-20 620,-20 960,640 520,640" fill="url(#sunRay)" />
      <polygon points="680,-20 820,-20 1220,620 980,620" fill="url(#sunRay)" />

      {/* Fluffy Clouds */}
      <g fill="#FFFFFF" opacity="0.9">
        <ellipse cx="180" cy="110" rx="85" ry="30" />
        <ellipse cx="235" cy="95" rx="60" ry="34" />
        <ellipse cx="130" cy="118" rx="50" ry="22" />

        <ellipse cx="640" cy="88" rx="95" ry="32" />
        <ellipse cx="705" cy="76" rx="64" ry="34" />
        <ellipse cx="585" cy="98" rx="52" ry="24" />

        <ellipse cx="1140" cy="120" rx="110" ry="36" />
        <ellipse cx="1210" cy="102" rx="72" ry="38" />
        <ellipse cx="1065" cy="128" rx="56" ry="24" />
      </g>

      {/* Distant Trees Silhouette */}
      <g fill="#65A30D" opacity="0.55">
        <circle cx="310" cy="480" r="85" />
        <circle cx="400" cy="465" r="95" />
        <circle cx="510" cy="490" r="75" />
        <circle cx="880" cy="470" r="90" />
        <circle cx="990" cy="485" r="80" />
      </g>

      {/* School Building (Left Background) */}
      <g transform="translate(-20, 295)">
        {/* Roof */}
        <polygon points="10,75 265,25 320,88 0,105" fill="url(#roofGrad)" stroke="#7C2D12" strokeWidth="3" />
        {/* Building Wall */}
        <polygon points="10,103 305,86 305,270 10,295" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
        {/* Terrace Trim */}
        <polygon points="0,248 310,226 310,285 0,310" fill="#FDE68A" />
        {/* Classroom Windows */}
        <g fill="#93C5FD" stroke="#1E3A8A" strokeWidth="2.5">
          <rect x="42" y="135" width="46" height="58" rx="3" />
          <rect x="108" y="129" width="46" height="58" rx="3" />
          <rect x="178" y="123" width="46" height="58" rx="3" />
          <rect x="242" y="117" width="42" height="58" rx="3" />
        </g>
        {/* Window glare */}
        <g stroke="#EFF6FF" strokeWidth="2" opacity="0.7">
          <line x1="50" y1="145" x2="68" y2="165" />
          <line x1="116" y1="139" x2="134" y2="159" />
          <line x1="186" y1="133" x2="204" y2="153" />
        </g>
        {/* Indonesian Flagpole (Merah Putih) */}
        <line x1="168" y1="15" x2="168" y2="255" stroke="#E2E8F0" strokeWidth="4" />
        <circle cx="168" cy="14" r="4" fill="#FBBF24" />
        <path d="M170 22 Q195 16 218 24 L218 42 Q195 34 170 40 Z" fill="#DC2626" />
        <path d="M170 40 Q195 34 218 42 L218 59 Q195 51 170 57 Z" fill="#FFFFFF" />
      </g>

      {/* Courtyard Grass & Paving */}
      <rect x="0" y="540" width="1440" height="270" fill="url(#lawnGrad)" />
      <polygon points="0,610 1440,575 1440,810 0,810" fill="#FDE68A" opacity="0.45" />

      {/* Koperasi Sekolah Stall (Center-Left) */}
      <g transform="translate(360, 345)">
        {/* Stall Base Structure */}
        <rect x="20" y="75" width="320" height="215" rx="8" fill="#FFF7ED" stroke="#78350F" strokeWidth="3" />
        {/* Interior Window & Shelves */}
        <rect x="44" y="140" width="272" height="125" rx="6" fill="#475569" stroke="#334155" strokeWidth="3" />
        {/* Stocked shelves inside */}
        <rect x="54" y="165" width="252" height="6" fill="#CBD5E1" />
        <rect x="54" y="205" width="252" height="6" fill="#CBD5E1" />
        <g>
          <rect x="65" y="148" width="24" height="17" rx="2" fill="#F97316" />
          <rect x="96" y="146" width="22" height="19" rx="2" fill="#38BDF8" />
          <rect x="126" y="150" width="26" height="15" rx="2" fill="#FACC15" />
          <rect x="160" y="147" width="20" height="18" rx="2" fill="#EF4444" />
          <rect x="190" y="148" width="28" height="17" rx="2" fill="#22C55E" />
          <rect x="228" y="146" width="22" height="19" rx="2" fill="#A855F7" />
          <rect x="258" y="149" width="32" height="16" rx="2" fill="#F59E0B" />
        </g>
        <g>
          <rect x="68" y="187" width="30" height="18" rx="2" fill="#EC4899" />
          <rect x="106" y="188" width="24" height="17" rx="2" fill="#14B8A6" />
          <rect x="140" y="186" width="28" height="19" rx="2" fill="#FBBF24" />
          <rect x="176" y="189" width="22" height="16" rx="2" fill="#3B82F6" />
          <rect x="208" y="187" width="32" height="18" rx="2" fill="#FB923C" />
        </g>

        {/* Blue KOPERASI SEKOLAH Signboard */}
        <rect x="34" y="22" width="280" height="58" rx="10" fill="#1E3A8A" stroke="#0F172A" strokeWidth="3" />
        <rect x="40" y="28" width="268" height="46" rx="7" fill="none" stroke="#60A5FA" strokeWidth="1.5" opacity="0.6" />
        {/* Cart Icon */}
        <g transform="translate(52, 37)" stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 2h4l3 14h15l3-10H8" />
          <circle cx="11" cy="21" r="2" fill="#FFFFFF" />
          <circle cx="22" cy="21" r="2" fill="#FFFFFF" />
        </g>
        <text
          x="194"
          y="48"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="'Bricolage Grotesque', sans-serif"
          fontWeight="800"
          fontSize="19"
          letterSpacing="0.5"
        >
          KOPERASI
        </text>
        <text
          x="194"
          y="67"
          textAnchor="middle"
          fill="#FDE047"
          fontFamily="'Bricolage Grotesque', sans-serif"
          fontWeight="700"
          fontSize="15"
          letterSpacing="0.6"
        >
          SEKOLAH
        </text>

        {/* Orange & White Striped Awning */}
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((idx) => {
            const x = 10 + idx * 34;
            const fill = idx % 2 === 0 ? '#EA580C' : '#FFF7ED';
            return (
              <g key={idx}>
                <polygon
                  points={`${x + 8},78 ${x + 42},78 ${x + 36},118 ${x},118`}
                  fill={fill}
                  stroke="#7C2D12"
                  strokeWidth="2"
                />
                <path
                  d={`M${x},118 A18,12 0 0,0 ${x + 36},118 Z`}
                  fill={fill}
                  stroke="#7C2D12"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </g>
      </g>

      {/* Top Corner Lush Tree Foliage */}
      <g>
        {/* Top-left leaves */}
        <circle cx="30" cy="20" r="85" fill="#15803D" />
        <circle cx="120" cy="-10" r="78" fill="#16A34A" />
        <circle cx="-10" cy="110" r="75" fill="#22C55E" />
        <circle cx="85" cy="55" r="52" fill="#4ADE80" opacity="0.65" />
        {/* Top-right leaves */}
        <circle cx="1410" cy="25" r="95" fill="#15803D" />
        <circle cx="1310" cy="-5" r="80" fill="#16A34A" />
        <circle cx="1445" cy="120" r="72" fill="#22C55E" />
        <circle cx="1355" cy="60" r="46" fill="#4ADE80" opacity="0.65" />
      </g>

      {/* Bottom Foreground Counter Table */}
      <g transform="translate(0, 680)">
        <polygon points="0,35 840,0 840,130 0,130" fill="url(#counterWood)" stroke="#6B3410" strokeWidth="3" />
        <polygon points="0,35 840,0 840,18 0,53" fill="#E8B27D" stroke="#6B3410" strokeWidth="2" />

        {/* Cash Register / Calculator */}
        <g transform="translate(220, -24)">
          <polygon points="10,48 92,40 105,68 18,78" fill="#475569" stroke="#1E293B" strokeWidth="2.5" />
          <polygon points="20,18 82,12 92,40 14,47" fill="#334155" stroke="#1E293B" strokeWidth="2.5" />
          {/* Display */}
          <polygon points="28,22 76,18 80,30 30,34" fill="#99F6E4" stroke="#0F766E" strokeWidth="1.5" />
          {/* Keypad dots */}
          <g fill="#CBD5E1">
            <rect x="26" y="51" width="12" height="6" rx="1.5" />
            <rect x="44" y="49" width="12" height="6" rx="1.5" />
            <rect x="62" y="47" width="12" height="6" rx="1.5" />
            <rect x="28" y="61" width="12" height="6" rx="1.5" />
            <rect x="46" y="59" width="12" height="6" rx="1.5" />
            <rect x="64" y="57" width="14" height="6" rx="1.5" fill="#FACC15" />
          </g>
        </g>

        {/* Small Potted Desk Plant */}
        <g transform="translate(362, -40)">
          <polygon points="10,36 48,36 42,68 16,68" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <rect x="6" y="30" width="46" height="9" rx="3" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
          <path d="M29 30 Q14 14 8 20 Q18 28 29 30 Z" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
          <path d="M29 30 Q45 12 52 19 Q40 28 29 30 Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.5" />
          <path d="M29 30 Q26 4 32 4 Q35 16 29 30 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
        </g>

        {/* Stacked Notebooks */}
        <g transform="translate(432, -8)">
          <rect x="0" y="18" width="76" height="13" rx="3" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2" />
          <rect x="4" y="6" width="72" height="12" rx="3" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="8" y="-5" width="66" height="11" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
        </g>
      </g>

      {/* Bottom Foreground Leaves */}
      <g fill="#15803D" opacity="0.92">
        <ellipse cx="35" cy="790" rx="68" ry="34" transform="rotate(-18 35 790)" />
        <ellipse cx="105" cy="805" rx="58" ry="28" transform="rotate(14 105 805)" fill="#22C55E" />
        <ellipse cx="640" cy="805" rx="65" ry="26" transform="rotate(-10 640 805)" fill="#16A34A" />
      </g>
    </svg>
  );
}

/**
 * Playful game title lockup matching the reference:
 * Wooden top ribbon + striped stall awning + bold 3D white/gold "Koperasi Juara" + golden trophy.
 */
export function KoperasiJuaraLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Wooden Top Tag */}
      <div className="relative z-20 flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-b from-[#7C4722] to-[#562D11] border-2 border-[#3C1E0B] shadow-md">
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
          <path d="M2 12 C2 5 8 2 14 3 C13 9 9 13 2 12 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="1.4" />
        </svg>
        <span className="text-[11px] sm:text-xs font-bold text-[#FEF3C7] tracking-wide whitespace-nowrap">
          Simulasi Numerasi &amp; Koperasi SMP
        </span>
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0 -scale-x-100">
          <path d="M2 12 C2 5 8 2 14 3 C13 9 9 13 2 12 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="1.4" />
        </svg>
      </div>

      {/* Awning perched over the wordmark */}
      <div className="relative z-10 -mt-1.5 flex items-end justify-center">
        <svg
          width={compact ? 116 : 150}
          height={compact ? 38 : 48}
          viewBox="0 0 150 48"
          aria-hidden="true"
          className="drop-shadow-md"
        >
          {/* Leaves peeking behind awning */}
          <path d="M12 38 Q0 24 8 14 Q22 24 20 38 Z" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <path d="M138 38 Q150 24 142 14 Q128 24 130 38 Z" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          {/* Striped Awning */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const x = 22 + i * 17.5;
            const fill = i % 2 === 0 ? '#DC2626' : '#FFFBF2';
            return (
              <g key={i}>
                <polygon
                  points={`${x + 4},8 ${x + 21.5},8 ${x + 17.5},34 ${x},34`}
                  fill={fill}
                  stroke="#451A03"
                  strokeWidth="2"
                />
                <path
                  d={`M${x},34 A8.75,7 0 0,0 ${x + 17.5},34 Z`}
                  fill={fill}
                  stroke="#451A03"
                  strokeWidth="2"
                />
              </g>
            );
          })}
          <rect x="24" y="5" width="102" height="6" rx="3" fill="#B91C1C" stroke="#451A03" strokeWidth="2" />
        </svg>
      </div>

      {/* Main Stacked Title */}
      <div className="-mt-3 flex flex-col items-center leading-none">
        <h1
          className={`font-display font-extrabold tracking-tight text-white logo-stroke-navy ${
            compact
              ? 'text-4xl sm:text-5xl'
              : 'text-5xl sm:text-6xl xl:text-[64px]'
          }`}
        >
          Koperasi
        </h1>

        <div className="-mt-2 sm:-mt-3 flex items-center gap-1.5 sm:gap-2">
          {/* Golden Star Trophy */}
          <svg
            width={compact ? 46 : 62}
            height={compact ? 46 : 62}
            viewBox="0 0 64 64"
            aria-hidden="true"
            className="drop-shadow-[0_4px_6px_rgba(74,33,7,0.45)] -rotate-6 shrink-0"
          >
            {/* Handles */}
            <path d="M16 18 C7 18 7 32 18 33" fill="none" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
            <path d="M16 18 C7 18 7 32 18 33" fill="none" stroke="#FBBF24" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M48 18 C57 18 57 32 46 33" fill="none" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
            <path d="M48 18 C57 18 57 32 46 33" fill="none" stroke="#FBBF24" strokeWidth="3.2" strokeLinecap="round" />
            {/* Cup Body */}
            <path
              d="M17 14 H47 L43 34 C41 42 23 42 21 34 Z"
              fill="#FACC15"
              stroke="#78350F"
              strokeWidth="3"
            />
            <path d="M21 17 H29 L27 33 C25 36 23 35 22 32 Z" fill="#FEF08A" opacity="0.7" />
            {/* Stem & Base */}
            <rect x="28" y="40" width="8" height="9" fill="#EAB308" stroke="#78350F" strokeWidth="2.5" />
            <rect x="19" y="48" width="26" height="8" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
            {/* Star */}
            <polygon
              points="32,19 34.4,24.2 40,24.8 35.8,28.6 37,34 32,31.2 27,34 28.2,28.6 24,24.8 29.6,24.2"
              fill="#FEF9C3"
              stroke="#B45309"
              strokeWidth="1.4"
            />
          </svg>

          <span
            className={`font-display font-extrabold tracking-tight text-[#FACC15] logo-stroke-brown ${
              compact
                ? 'text-4xl sm:text-5xl'
                : 'text-5xl sm:text-6xl xl:text-[64px]'
            }`}
          >
            Juara
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Cheerful pair of Indonesian SMP Koperasi students wearing the selected uniform & KOPSIS apron.
 */
export function StudentMascotsIllustration({
  selectedUniform,
  selectedGender,
}: {
  selectedUniform: UniformId;
  selectedGender: PlayerGender;
}) {
  const u =
    UNIFORM_OPTIONS.find((item) => item.id === selectedUniform) ??
    UNIFORM_OPTIONS[0];

  const maleShirt = u.shirtHex;
  const femaleShirt = u.shirtHex;
  const tieColor = u.accentHex;

  return (
    <svg
      viewBox="0 0 360 320"
      className="w-full h-auto max-w-[350px] drop-shadow-[0_12px_18px_rgba(28,20,17,0.28)] select-none"
      aria-hidden="true"
    >
      {/* MALE STUDENT (Left) */}
      <g
        transform={selectedGender === 'male' ? 'translate(0, -6) scale(1.03)' : 'translate(0, 0)'}
        style={{ transition: 'transform 200ms ease' }}
      >
        {/* Raised Fist Arm */}
        <path
          d="M52 195 C34 176 34 150 48 134 L72 146 C64 162 66 176 80 186 Z"
          fill={maleShirt}
          stroke="#2C1E18"
          strokeWidth="3"
        />
        {/* Fist */}
        <circle cx="58" cy="124" r="15" fill="#F3C19D" stroke="#2C1E18" strokeWidth="3" />
        <path d="M48 122 H66 M50 128 H64" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />

        {/* Torso & Uniform Shirt */}
        <path
          d="M66 196 C66 180 86 172 114 172 C142 172 158 182 162 198 L166 290 H64 Z"
          fill={maleShirt}
          stroke="#2C1E18"
          strokeWidth="3"
        />
        {/* Collar & Tie */}
        <polygon points="96,174 114,192 130,174" fill="#FFFFFF" stroke="#2C1E18" strokeWidth="2.5" />
        <polygon points="109,186 119,186 122,226 114,234 106,226" fill={tieColor} stroke="#1E293B" strokeWidth="2" />

        {/* KOPSIS Apron */}
        <path
          d="M78 212 H150 L156 294 H72 Z"
          fill="#1E40AF"
          stroke="#0F172A"
          strokeWidth="3"
        />
        {/* Apron Straps */}
        <rect x="82" y="176" width="11" height="38" fill="#1E40AF" stroke="#0F172A" strokeWidth="2.5" />
        <rect x="135" y="176" width="11" height="38" fill="#1E40AF" stroke="#0F172A" strokeWidth="2.5" />
        {/* Cart Emblem on Apron */}
        <g transform="translate(99, 232)" stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M1 1h5l3 11h14l3-8H8" />
          <circle cx="11" cy="17" r="1.8" fill="#FFFFFF" />
          <circle cx="20" cy="17" r="1.8" fill="#FFFFFF" />
        </g>
        <text
          x="114"
          y="270"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="'Bricolage Grotesque', sans-serif"
          fontWeight="800"
          fontSize="13"
          letterSpacing="0.8"
        >
          KOPSIS
        </text>

        {/* Neck */}
        <rect x="103" y="154" width="22" height="22" rx="6" fill="#F3C19D" stroke="#2C1E18" strokeWidth="2.5" />

        {/* Head */}
        <circle cx="114" cy="116" r="42" fill="#F7CAA8" stroke="#2C1E18" strokeWidth="3" />
        {/* Ears */}
        <circle cx="72" cy="118" r="8" fill="#F3C19D" stroke="#2C1E18" strokeWidth="2.5" />
        <circle cx="156" cy="118" r="8" fill="#F3C19D" stroke="#2C1E18" strokeWidth="2.5" />
        {/* Fluffy Brown Hair */}
        <path
          d="M68 112 C64 72 95 54 126 60 C156 64 166 90 158 114 C150 96 138 92 126 98 C118 82 100 84 92 98 C82 90 74 98 68 112 Z"
          fill="#4A2C22"
          stroke="#2C1E18"
          strokeWidth="3"
        />
        {/* Happy Eyes */}
        <ellipse cx="97" cy="116" rx="5.5" ry="7" fill="#1C1411" />
        <circle cx="95" cy="113" r="2" fill="#FFFFFF" />
        <ellipse cx="131" cy="116" rx="5.5" ry="7" fill="#1C1411" />
        <circle cx="129" cy="113" r="2" fill="#FFFFFF" />
        {/* Blush */}
        <ellipse cx="86" cy="126" rx="6" ry="3.5" fill="#FB7185" opacity="0.45" />
        <ellipse cx="142" cy="126" rx="6" ry="3.5" fill="#FB7185" opacity="0.45" />
        {/* Big Smile */}
        <path d="M102 132 Q114 146 126 132 Z" fill="#B91C1C" stroke="#2C1E18" strokeWidth="2" />
        <path d="M106 139 Q114 135 122 139" fill="#FB7185" />
      </g>

      {/* FEMALE STUDENT (Right) */}
      <g
        transform={selectedGender === 'female' ? 'translate(0, -6) scale(1.03)' : 'translate(0, 0)'}
        style={{ transition: 'transform 200ms ease' }}
      >
        {/* Torso & Uniform Shirt */}
        <path
          d="M196 208 C196 192 214 184 242 184 C270 184 288 194 292 210 L296 298 H192 Z"
          fill={femaleShirt}
          stroke="#2C1E18"
          strokeWidth="3"
        />
        {/* KOPSIS Apron */}
        <path
          d="M206 218 H280 L286 298 H200 Z"
          fill="#1E40AF"
          stroke="#0F172A"
          strokeWidth="3"
        />
        <rect x="210" y="188" width="10" height="32" fill="#1E40AF" stroke="#0F172A" strokeWidth="2.5" />
        <rect x="264" y="188" width="10" height="32" fill="#1E40AF" stroke="#0F172A" strokeWidth="2.5" />
        {/* Cart Emblem */}
        <g transform="translate(228, 236)" stroke="#FFFFFF" strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M1 1h4l3 10h13l2-7H7" />
          <circle cx="10" cy="15" r="1.6" fill="#FFFFFF" />
          <circle cx="18" cy="15" r="1.6" fill="#FFFFFF" />
        </g>
        <text
          x="243"
          y="272"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="'Bricolage Grotesque', sans-serif"
          fontWeight="800"
          fontSize="12"
          letterSpacing="0.8"
        >
          KOPSIS
        </text>

        {/* Hijab / Hair Frame */}
        <path
          d="M194 128 C194 86 220 70 245 70 C272 70 296 90 296 132 C296 168 282 198 245 198 C208 198 194 166 194 128 Z"
          fill="#E2E8F0"
          stroke="#334155"
          strokeWidth="3"
        />
        {/* Inner Hijab Shadow */}
        <path
          d="M202 128 C202 98 220 84 245 84 C268 84 286 100 286 128 C286 154 270 172 245 172 C220 172 202 154 202 128 Z"
          fill="#F8FAFC"
        />
        {/* Face */}
        <circle cx="244" cy="130" r="34" fill="#F7CAA8" stroke="#2C1E18" strokeWidth="2.5" />
        {/* Eyes */}
        <ellipse cx="230" cy="130" rx="4.8" ry="6.5" fill="#1C1411" />
        <circle cx="228.5" cy="127.5" r="1.8" fill="#FFFFFF" />
        <ellipse cx="258" cy="130" rx="4.8" ry="6.5" fill="#1C1411" />
        <circle cx="256.5" cy="127.5" r="1.8" fill="#FFFFFF" />
        {/* Blush */}
        <ellipse cx="220" cy="140" rx="5" ry="3" fill="#FB7185" opacity="0.45" />
        <ellipse cx="268" cy="140" rx="5" ry="3" fill="#FB7185" opacity="0.45" />
        {/* Smile */}
        <path d="M235 144 Q244 155 253 144 Z" fill="#B91C1C" stroke="#2C1E18" strokeWidth="1.8" />

        {/* Mini Clipboard & Pen held by student */}
        <g transform="translate(272, 198) rotate(8)">
          <rect x="0" y="6" width="46" height="62" rx="6" fill="#92400E" stroke="#451A03" strokeWidth="2.5" />
          <rect x="6" y="13" width="34" height="48" rx="3" fill="#FFFBEB" />
          <rect x="14" y="2" width="18" height="8" rx="2" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
          <line x1="12" y1="24" x2="34" y2="24" stroke="#CBD5E1" strokeWidth="2.5" />
          <line x1="12" y1="33" x2="32" y2="33" stroke="#CBD5E1" strokeWidth="2.5" />
          <line x1="12" y1="42" x2="28" y2="42" stroke="#CBD5E1" strokeWidth="2.5" />
        </g>
        {/* Hand holding pen */}
        <circle cx="272" cy="222" r="10" fill="#F3C19D" stroke="#2C1E18" strokeWidth="2.5" />
        <line x1="258" y1="208" x2="278" y2="228" stroke="#1D4ED8" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * Illustrated school uniform mini icons matching the reference clipboard cards.
 */
export function UniformIcon({ uniformId }: { uniformId: UniformId }) {
  switch (uniformId) {
    case 'smp-biru':
      return (
        <svg width="42" height="42" viewBox="0 0 48 48" className="shrink-0" aria-hidden="true">
          <path d="M12 10 L18 7 H30 L36 10 L43 18 L37 25 L34 22 V41 H14 V22 L11 25 L5 18 Z" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="18,7 24,16 30,7" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.8" />
          <polygon points="22,15 26,15 27,31 24,35 21,31" fill="#1E3A8A" stroke="#0F172A" strokeWidth="1.4" />
          <rect x="27" y="21" width="5" height="6" rx="1" fill="#1E3A8A" opacity="0.2" />
        </svg>
      );
    case 'batik-hijau':
      return (
        <svg width="42" height="42" viewBox="0 0 48 48" className="shrink-0" aria-hidden="true">
          <path d="M12 10 L18 7 H30 L36 10 L43 18 L37 25 L34 22 V41 H14 V22 L11 25 L5 18 Z" fill="#D97706" stroke="#451A03" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M14 22 H34 V41 H14 Z" fill="#0F766E" opacity="0.85" />
          <circle cx="20" cy="26" r="2.2" fill="#FDE047" />
          <circle cx="28" cy="26" r="2.2" fill="#FDE047" />
          <circle cx="24" cy="33" r="2.5" fill="#FDE047" />
          <circle cx="19" cy="37" r="1.8" fill="#FEF3C7" />
          <circle cx="29" cy="37" r="1.8" fill="#FEF3C7" />
          <polygon points="18,7 24,15 30,7" fill="#B45309" stroke="#451A03" strokeWidth="1.8" />
        </svg>
      );
    case 'pramuka':
      return (
        <svg width="42" height="42" viewBox="0 0 48 48" className="shrink-0" aria-hidden="true">
          <path d="M12 10 L18 7 H30 L36 10 L43 18 L37 25 L34 22 V41 H14 V22 L11 25 L5 18 Z" fill="#D6B384" stroke="#5C3A21" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Two front chest pockets */}
          <rect x="16" y="23" width="6.5" height="7" rx="1" fill="#C49A64" stroke="#5C3A21" strokeWidth="1.4" />
          <rect x="25.5" y="23" width="6.5" height="7" rx="1" fill="#C49A64" stroke="#5C3A21" strokeWidth="1.4" />
          {/* Merah-putih Hasduk */}
          <polygon points="18,8 24,17 30,8" fill="#FFFFFF" stroke="#5C3A21" strokeWidth="1.5" />
          <polygon points="21,15 27,15 26,30 24,33 22,30" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.4" />
        </svg>
      );
    case 'osis-merah':
    default:
      return (
        <svg width="42" height="42" viewBox="0 0 48 48" className="shrink-0" aria-hidden="true">
          <path d="M12 10 L18 7 H30 L36 10 L43 18 L37 25 L34 22 V41 H14 V22 L11 25 L5 18 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Vest */}
          <path d="M15 10 H20 L24 22 L28 10 H33 L34 41 H14 Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.8" />
          <polygon points="19,10 24,20 29,10" fill="#FFFFFF" />
          <circle cx="29" cy="24" r="2.2" fill="#FBBF24" />
          <line x1="24" y1="22" x2="24" y2="41" stroke="#7F1D1D" strokeWidth="1.5" />
        </svg>
      );
  }
}
