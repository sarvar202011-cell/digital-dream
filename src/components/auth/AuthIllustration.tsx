import { useId } from 'react';
import { cn } from '@/lib/utils';

/** Logotip ranglari: binafsha → feruza. */
const INDIGO = '#4f0aee';
const DEEP = '#2e0093';
const CYAN = '#03f5dc';
const SKY = '#00c6e0';
const GREEN = '#10b981';
const AMBER = '#f59e0b';

/**
 * Kirish sahifasidagi bezak rasmi (SVG): noutbuk ekranida kabinet yoki admin grafigi,
 * parol maydoni va himoya qalqoni. Ranglar mavzu oʻzgaruvchilaridan olinadi — tungi rejimda ham mos.
 * Faqat bezak, shuning uchun ekran oʻquvchidan yashirilgan.
 */
export function AuthIllustration({ staff, className }: { staff?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  const brand = `url(#${id}-brand)`;
  const shadow = `url(#${id}-shadow)`;

  return (
    <svg viewBox="0 0 480 360" fill="none" aria-hidden className={cn('h-auto w-full select-none', className)}>
      <defs>
        <linearGradient id={`${id}-brand`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={INDIGO} />
          <stop offset="1" stopColor={CYAN} />
        </linearGradient>
        <linearGradient id={`${id}-bar`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={DEEP} />
          <stop offset="1" stopColor={INDIGO} />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#000" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* Fon: logotip ranglaridagi yumshoq doiralar */}
      <circle cx="160" cy="150" r="120" fill={INDIGO} opacity="0.08" />
      <circle cx="330" cy="215" r="125" fill={CYAN} opacity="0.12" />

      {/* Noutbuk ekrani */}
      <g filter={shadow}>
        <rect x="90" y="52" width="300" height="208" rx="14" fill="var(--card)" stroke="var(--border)" strokeWidth="2" />
      </g>
      <rect x="102" y="64" width="276" height="184" rx="8" fill="var(--background)" />

      {/* Ekran sarlavhasi: avatar va ism */}
      <circle cx="126" cy="88" r="12" fill={brand} />
      <rect x="146" y="80" width="92" height="7" rx="3.5" fill="var(--foreground)" opacity="0.8" />
      <rect x="146" y="92" width="58" height="6" rx="3" fill="var(--muted-foreground)" opacity="0.45" />
      <rect x="326" y="80" width="40" height="16" rx="8" fill="var(--muted)" />

      {staff ? (
        <>
          {/* Admin: oylik tushum grafigi */}
          <rect x="114" y="112" width="252" height="92" rx="8" fill="var(--card)" stroke="var(--border)" />
          <rect x="126" y="122" width="64" height="5" rx="2.5" fill="var(--muted-foreground)" opacity="0.45" />
          {[30, 38, 34, 46, 52, 60, 70, 44].map((h, i) => (
            <rect
              key={i}
              x={130 + i * 28}
              y={194 - h}
              width="16"
              height={h}
              rx="3"
              fill={`url(#${id}-bar)`}
              opacity={i === 7 ? 0.35 : 1}
            />
          ))}
          <rect x="114" y="214" width="252" height="24" rx="8" fill="var(--card)" stroke="var(--border)" />
          <circle cx="128" cy="226" r="4" fill={AMBER} />
          <rect x="140" y="223" width="120" height="6" rx="3" fill="var(--muted-foreground)" opacity="0.45" />
          <rect x="312" y="219" width="46" height="14" rx="7" fill={AMBER} opacity="0.2" />
        </>
      ) : (
        <>
          {/* Oʻquvchi: davomat kartasi */}
          <rect x="114" y="112" width="120" height="62" rx="8" fill="var(--card)" stroke="var(--border)" />
          <rect x="124" y="122" width="48" height="5" rx="2.5" fill="var(--muted-foreground)" opacity="0.45" />
          <text x="124" y="153" fontSize="20" fontWeight="600" fill="var(--foreground)" fontFamily="inherit">
            83%
          </text>
          <rect x="124" y="162" width="100" height="5" rx="2.5" fill="var(--muted)" />
          <rect x="124" y="162" width="83" height="5" rx="2.5" fill={GREEN} />

          {/* Oʻquvchi: haftalik jadval */}
          <rect x="246" y="112" width="120" height="62" rx="8" fill="var(--card)" stroke="var(--border)" />
          <rect x="256" y="122" width="40" height="10" rx="3" fill={INDIGO} opacity="0.3" />
          <rect x="302" y="122" width="54" height="10" rx="3" fill={SKY} opacity="0.35" />
          <rect x="256" y="138" width="58" height="10" rx="3" fill={SKY} opacity="0.35" />
          <rect x="320" y="138" width="36" height="10" rx="3" fill={INDIGO} opacity="0.3" />
          <rect x="256" y="154" width="34" height="10" rx="3" fill={INDIGO} opacity="0.3" />
          <rect x="296" y="154" width="44" height="10" rx="3" fill={SKY} opacity="0.35" />

          {/* Oʻquvchi: toʻlovlar roʻyxati */}
          <circle cx="122" cy="194" r="4" fill={GREEN} />
          <rect x="134" y="191" width="112" height="6" rx="3" fill="var(--muted-foreground)" opacity="0.45" />
          <rect x="314" y="187" width="50" height="14" rx="7" fill={GREEN} opacity="0.2" />
          <rect x="114" y="208" width="252" height="1" fill="var(--border)" />
          <circle cx="122" cy="224" r="4" fill={AMBER} />
          <rect x="134" y="221" width="90" height="6" rx="3" fill="var(--muted-foreground)" opacity="0.45" />
          <rect x="314" y="217" width="50" height="14" rx="7" fill={AMBER} opacity="0.2" />
        </>
      )}

      {/* Noutbuk asosi */}
      <path
        d="M58 262 H422 L406 286 Q402 292 394 292 H86 Q78 292 74 286 Z"
        fill="var(--muted)"
        stroke="var(--border)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="210" y="262" width="60" height="7" rx="3.5" fill="var(--border)" />

      {/* Parol maydoni */}
      <g filter={shadow}>
        <rect x="30" y="26" width="118" height="40" rx="10" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
      </g>
      <rect x="42" y="38" width="16" height="16" rx="4" fill={brand} />
      {[72, 86, 100, 114].map((cx) => (
        <circle key={cx} cx={cx} cy="46" r="4" fill="var(--foreground)" opacity="0.75" />
      ))}
      <rect x="126" y="36" width="2" height="20" rx="1" fill={INDIGO} />

      {/* Himoya qalqoni */}
      <g filter={shadow}>
        <path
          d="M396 190 L432 203 V233 C432 258 417 273 396 282 C375 273 360 258 360 233 V203 Z"
          fill={brand}
          stroke="var(--background)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>
      <path d="M380 236 L392 248 L413 224" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />

      {/* Mayda bezaklar */}
      <path d="M432 92 L446 100 L432 108 Z" fill={CYAN} />
      <path d="M418 72 L430 79 L418 86 Z" fill={CYAN} opacity="0.7" />
      <circle cx="62" cy="214" r="5" fill={INDIGO} opacity="0.5" />
    </svg>
  );
}
