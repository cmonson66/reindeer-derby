const shadow = { filter: 'drop-shadow(0 3px 3px rgba(10,25,60,.4))', display: 'block' as const };

export function Present({ color = '#C8323A', size = 36 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={shadow} aria-hidden="true">
      <rect x="3" y="12" width="30" height="21" rx="2" fill={color} />
      <rect x="3" y="12" width="30" height="5" fill="#000" opacity="0.18" />
      <rect x="1" y="8" width="34" height="7" rx="2" fill={color} />
      <rect x="15" y="8" width="6" height="25" fill="#FBEFD6" />
      <path d="M18 8c-6-8-12-4-7 0zM18 8c6-8 12-4 7 0z" fill="#FBEFD6" />
    </svg>
  );
}

export function Coal({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" style={shadow} aria-hidden="true">
      <path d="M6 12l8-8l12 3l5 11l-6 11l-13 2l-8-9z" fill="#1B1B22" />
      <path d="M14 4l3 9l-11-1zM17 13l9-6l5 11z" fill="#3A3A47" />
      <path d="M17 13l-5 18l13-2z" fill="#0E0E13" />
    </svg>
  );
}

export function Sack({ color, size = 68 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={(size * 56) / 68} viewBox="0 0 68 56" style={shadow} aria-hidden="true">
      <path d="M10 20C2 34 6 54 34 54s32-20 24-34z" fill="#9A6A42" />
      <path d="M10 20C6 30 8 44 20 50C12 40 14 28 18 20z" fill="#6B4A30" opacity="0.6" />
      <ellipse cx="34" cy="16" rx="24" ry="7" fill="#3B2616" />
      <path d="M10 16c0-6 48-6 48 0v6H10z" fill={color} />
      <path d="M10 22h48" stroke="#E8C25A" strokeWidth="2" />
    </svg>
  );
}

export function Sleigh({ size = 170 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 80) / 170} viewBox="0 0 170 80" style={shadow} aria-hidden="true">
      <path d="M20 70h110c14 0 22-8 22-18" fill="none" stroke="#E8C25A" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 58v12M112 58v12" stroke="#E8C25A" strokeWidth="4" />
      <path d="M14 30c0 20 10 30 30 30h84c12 0 20-10 22-26l6-22c-14 0-22 8-24 20H70c-4-14-16-22-30-22c-14 0-26 8-26 20z" fill="#B3262E" />
      <path d="M14 30c0 20 10 30 30 30h84c8 0 14-4 18-12H40c-14 0-24-6-26-18z" fill="#7E151C" />
      <path d="M28 14c8-12 34-12 40 4l2 14H26z" fill="#9A6A42" />
      <rect x="38" y="2" width="16" height="14" rx="2" fill="#2F8F5B" />
      <rect x="52" y="6" width="14" height="12" rx="2" fill="#F5C451" />
    </svg>
  );
}

// A house whose chimney opening is "chimney" pixels wide, centered on the sprite.
export function House({ chimney, points }: { chimney: number; points: number }) {
  const cx = 110;
  return (
    <svg width="220" height="210" viewBox="0 0 220 210" style={shadow} aria-hidden="true">
      <rect x={cx - chimney / 2 - 6} y="0" width={chimney + 12} height="70" fill="#8A4B3A" />
      <rect x={cx - chimney / 2} y="0" width={chimney} height="16" fill="#1B1210" />
      <rect x={cx - chimney / 2 - 10} y="0" width="10" height="8" rx="3" fill="#F4F8FD" />
      <rect x={cx + chimney / 2} y="0" width="10" height="8" rx="3" fill="#F4F8FD" />
      <path d="M0 96L110 34L220 96Z" fill="#F4F8FD" />
      <path d="M12 98L110 46L208 98Z" fill="#5B3A2C" />
      <rect x="22" y="96" width="176" height="114" fill="#7A5236" />
      <rect x="22" y="96" width="176" height="10" fill="#000" opacity="0.2" />
      <rect x="44" y="128" width="40" height="40" rx="3" fill="#FFD777" />
      <path d="M64 128v40M44 148h40" stroke="#7A5236" strokeWidth="3" />
      <rect x="130" y="134" width="40" height="76" rx="3" fill="#4A2F1F" />
      <circle cx="162" cy="174" r="3" fill="#E8C25A" />
      <text x={cx} y="124" textAnchor="middle" fontFamily="'Barlow Condensed', sans-serif" fontWeight="700" fontSize="22" fill="#FBEFD6">
        +{points}
      </text>
    </svg>
  );
}

export function Kid({ color, size = 60, out = false, hurt = false }: { color: string; size?: number; out?: boolean; hurt?: boolean }) {
  if (out) {
    return (
      <svg width={size} height={size} viewBox="0 0 60 60" style={shadow} aria-hidden="true">
        <circle cx="30" cy="42" r="16" fill="#F4F8FD" />
        <circle cx="30" cy="20" r="11" fill="#F4F8FD" />
        <circle cx="26" cy="18" r="1.6" fill="#1B1B22" />
        <circle cx="34" cy="18" r="1.6" fill="#1B1B22" />
        <path d="M30 21l8 2l-8 2z" fill="#E8590C" />
        <circle cx="30" cy="38" r="1.8" fill="#1B1B22" />
        <circle cx="30" cy="46" r="1.8" fill="#1B1B22" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" style={{ ...shadow, opacity: hurt ? 0.55 : 1 }} aria-hidden="true">
      <path d="M12 58c0-20 6-28 18-28s18 8 18 28z" fill={color} />
      <path d="M12 58c0-20 6-28 18-28c-8 4-10 14-10 28z" fill="#000" opacity="0.18" />
      <circle cx="30" cy="20" r="14" fill={color} />
      <circle cx="30" cy="21" r="9" fill="#F1D3B8" />
      <circle cx="30" cy="5" r="4" fill="#F4F8FD" />
      <circle cx="26.5" cy="20" r="1.4" fill="#2B1A0E" />
      <circle cx="33.5" cy="20" r="1.4" fill="#2B1A0E" />
      <path d="M26 25q4 3 8 0" stroke="#2B1A0E" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <circle cx="10" cy="44" r="5" fill="#F4F8FD" />
    </svg>
  );
}

export function Snowball({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" style={shadow} aria-hidden="true">
      <circle cx="9" cy="9" r="8" fill="#FFFFFF" />
      <path d="M9 17a8 8 0 0 0 8-8c-2 5-7 7-12 6a8 8 0 0 0 4 2z" fill="#B4C8E2" />
    </svg>
  );
}

// The Coal King: an original villain made of coal, with ember eyes and a crooked crown.
export function CoalKing({ size = 230, shield = false, hurt = false }: { size?: number; shield?: boolean; hurt?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 230 230" style={{ ...shadow, filter: hurt ? 'brightness(1.8)' : shadow.filter }} aria-hidden="true">
      <ellipse cx="115" cy="218" rx="80" ry="9" fill="#1E3A66" opacity="0.3" />
      <path d="M52 92L88 48l56-6l44 40l12 70l-34 58l-88 8l-44-46z" fill="#1B1B22" />
      <path d="M88 48l18 46l-54-2zM106 94l82-12l12 70z" fill="#32323E" />
      <path d="M106 94l-28 124l88-8z" fill="#0E0E13" />
      <path d="M70 52l8-34l20 22l18-30l16 30l22-20l6 36z" fill="#E8C25A" />
      <path d="M70 52l92 4l-2 10l-88-4z" fill="#B7791F" />
      <path d="M78 108l34 10l-30 12z" fill="#FF8A1E" />
      <path d="M174 104l-34 12l30 10z" fill="#FF8A1E" />
      <circle cx="96" cy="118" r="5" fill="#FFE08A" />
      <circle cx="156" cy="114" r="5" fill="#FFE08A" />
      <path d="M88 168q38-26 78-4" stroke="#FF8A1E" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M26 138l-22-10l8 22zM204 132l22-14l-4 24z" fill="#1B1B22" />
      {shield && <circle cx="115" cy="124" r="108" fill="rgba(120,200,255,0.22)" stroke="#9FD8FF" strokeWidth="5" />}
    </svg>
  );
}

export function Tree({ size = 230 }: { size?: number }) {
  const lights = [[80, 150, '#F5C451'], [130, 120, '#C8323A'], [100, 90, '#4C8DF6'], [150, 170, '#F5C451'], [70, 185, '#C8323A'], [120, 58, '#F5C451'], [110, 190, '#4C8DF6']] as const;
  return (
    <svg width={size} height={(size * 250) / 220} viewBox="0 0 220 250" style={shadow} aria-hidden="true">
      <rect x="98" y="205" width="24" height="34" fill="#5B3A2C" />
      <path d="M110 20L170 100H50z" fill="#1F6E46" />
      <path d="M110 60L190 155H30z" fill="#1A5E3B" />
      <path d="M110 105L205 212H15z" fill="#164F32" />
      <path d="M110 20l-22 30l22-8l22 8zM110 60l-30 36l30-10l30 10zM110 105l-36 40l36-12l36 12z" fill="#F4F8FD" opacity="0.85" />
      {lights.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r="5" fill={c} />
      ))}
      <path d="M110 2l5 12l13 1l-10 8l3 13l-11-7l-11 7l3-13l-10-8l13-1z" fill="#F5C451" />
      <rect x="30" y="222" width="34" height="26" rx="2" fill="#C8323A" />
      <rect x="44" y="222" width="6" height="26" fill="#FBEFD6" />
      <rect x="150" y="226" width="30" height="22" rx="2" fill="#2F6FE0" />
      <rect x="162" y="226" width="6" height="22" fill="#FBEFD6" />
    </svg>
  );
}

export function Bell({ size = 84, color = '#E8C25A' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 6c-8 0-13 6-13 15v9l-4 6h34l-4-6v-9c0-9-5-15-13-15z" fill={color} />
      <path d="M24 6c-8 0-13 6-13 15v9l-4 6h8c-2-10 0-24 9-30z" fill="#000" opacity="0.18" />
      <circle cx="24" cy="40" r="4" fill="#8A5A12" />
      <circle cx="24" cy="5" r="3" fill="#8A5A12" />
    </svg>
  );
}
