import { useId } from "react";

export function PaisaPilotLogo({
  size = 36,
  showWordmark = true,
  compact = false,
}: {
  size?: number;
  showWordmark?: boolean;
  compact?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const coinId = `pp-coin-${uid}`;
  const beamId = `pp-beam-${uid}`;
  const glowId = `pp-glow-${uid}`;

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={coinId} x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F7E7BE" />
            <stop offset="100%" stopColor="#DFB65C" />
          </linearGradient>
          <linearGradient id={beamId} x1="6" y1="32" x2="58" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0D9488" stopOpacity="0" />
            <stop offset="22%" stopColor="#0D9488" />
            <stop offset="50%" stopColor="#2DD4BF" />
            <stop offset="78%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#0D9488" stopOpacity="0" />
          </linearGradient>
          <filter id={glowId} x="-15%" y="-80%" width="130%" height="260%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="64" height="64" rx="16" fill="#17191C" />
        <circle cx="32" cy="32" r="20" fill={`url(#${coinId})`} />
        <circle cx="32" cy="32" r="16.5" stroke="#9A7223" strokeWidth="1.2" strokeOpacity="0.45" />
        <path
          d="M25 22.5H39M25 28H39M26 22.5C31.2 22.5 34.5 24.7 34.5 28C34.5 31.5 31.2 33.8 26 33.8L35.5 43"
          stroke="#17191C"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g filter={`url(#${glowId})`}>
          <rect x="5" y="30.5" width="54" height="3" rx="1.5" fill={`url(#${beamId})`} />
        </g>
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-semibold tracking-tight text-paper ${
            compact ? "text-[17px]" : "text-[19px]"
          }`}
        >
          Paisa<span className="text-scan">Pilot</span>
        </span>
      )}
    </span>
  );
}
