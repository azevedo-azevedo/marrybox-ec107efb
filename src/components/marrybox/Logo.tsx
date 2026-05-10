export function MarryBoxLogo({
  size = 22,
  withWord = true,
}: {
  size?: number;
  withWord?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-current">
      <svg width={size} height={size} viewBox="0 0 24 24" className="block">
        <circle cx="9" cy="12" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="15" cy="12" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {withWord && (
        <span className="display leading-none pt-[2px]" style={{ fontSize: size * 0.95 }}>
          MarryBox
        </span>
      )}
    </span>
  );
}

export function Monogram({
  size = 56,
  color = 'currentColor',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="block">
      <circle cx="32" cy="32" r="30" fill="none" stroke={color} strokeWidth="0.7" />
      <text x="22" y="38" fontFamily="Instrument Serif, serif" fontSize="22" fill={color} fontStyle="italic">
        G
      </text>
      <text x="34" y="42" fontFamily="Instrument Serif, serif" fontSize="22" fill={color} fontStyle="italic">
        V
      </text>
      <circle cx="48" cy="22" r="0.9" fill={color} />
    </svg>
  );
}
