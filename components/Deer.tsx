export default function Deer({ color, width = 132, className = '' }: { color: string; width?: number; className?: string }) {
  const leg = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg
      className={className}
      width={width}
      height={Math.round((width * 166) / 200)}
      viewBox="0 -16 200 166"
      style={{ display: 'block', filter: 'drop-shadow(0 2px 2px rgba(20,40,80,.35))' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A3B25" />
          <stop offset="0.55" stopColor="#8A6444" />
          <stop offset="1" stopColor="#C2A688" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="142" rx="62" ry="6" fill="#1E3A66" opacity="0.28" />
      <circle cx="38" cy="134" r="4" fill="#fff" opacity="0.9" />
      <circle cx="28" cy="126" r="3" fill="#fff" opacity="0.7" />
      <circle cx="46" cy="140" r="2.5" fill="#fff" opacity="0.8" />
      <path d="M128 90L138 114L154 128M70 90L64 114L44 130" stroke="#3F2A1A" strokeWidth="6" {...leg} />
      <path d="M52 62C70 50 110 50 132 58C142 62 146 74 142 86C128 98 80 100 58 92C46 86 44 70 52 62Z" fill="url(#fur)" />
      <ellipse cx="52" cy="73" rx="7" ry="12" fill="#EFE6D6" opacity="0.9" />
      <path d="M47 63q-9 3-6 13q7-2 9-9z" fill="#F4EEE2" />
      <path d="M124 60C132 44 142 32 152 26L166 40C156 52 150 70 144 84Z" fill="url(#fur)" />
      <path d="M134 58C141 66 145 80 142 96C133 92 127 80 128 66Z" fill="#E9DFCF" />
      <path d="M136 88L150 112L146 136M62 88L50 110L60 136" stroke="#6B4A30" strokeWidth="7" {...leg} />
      <circle cx="146" cy="137" r="4" fill="#1A120D" />
      <circle cx="60" cy="137" r="4" fill="#1A120D" />
      <circle cx="155" cy="129" r="3.5" fill="#1A120D" />
      <circle cx="43" cy="131" r="3.5" fill="#1A120D" />
      <path d="M150 22l-11-7l6 11z" fill="#4E3421" />
      <path d="M148 22C158 14 172 16 180 24L192 34C196 38 194 44 188 44L170 42C160 42 150 36 148 22Z" fill="#7A5638" />
      <ellipse cx="186" cy="39" rx="7" ry="4.5" fill="#CDB89E" />
      <ellipse cx="192" cy="37" rx="3" ry="2.5" fill="#1A120D" />
      <circle cx="168" cy="26" r="2.3" fill="#120C08" />
      <circle cx="168.8" cy="25.2" r="0.7" fill="#fff" />
      <path
        d="M156 18C152 6 144 -2 134 -8M150 6l-10 2M144 -2l-2-10M138 -6l-10 0M160 18C162 8 168 2 176 -2M166 6l8 4"
        stroke="#D8C6A2" strokeWidth="3.5" strokeLinecap="round" fill="none"
      />
      <path d="M84 54C96 52 108 52 118 55L116 79C106 77 96 77 86 79Z" fill={color} stroke="#E8C25A" strokeWidth="1.5" />
      <path d="M127 60C131 72 131 84 127 96" stroke={color} strokeWidth="6" strokeLinecap="round" fill="none" />
      <circle cx="129" cy="66" r="3" fill="#E8C25A" />
      <circle cx="130" cy="78" r="3" fill="#E8C25A" />
      <circle cx="128" cy="90" r="3" fill="#E8C25A" />
    </svg>
  );
}
