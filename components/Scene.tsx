export default function Scene({ finish = false }: { finish?: boolean }) {
  return (
    <>
      <div className="stars" />
      <div className="aurora a1" />
      <div className="aurora a2" />
      <div className="moon" />
      <svg className="mountains" width="1280" height="160" viewBox="0 0 1280 160" aria-hidden="true">
        <defs>
          <pattern id="pineA" width="30" height="60" patternUnits="userSpaceOnUse">
            <path d="M15 0L28 60H2Z" fill="#0A1B33" />
          </pattern>
          <pattern id="pineB" width="44" height="60" patternUnits="userSpaceOnUse">
            <path d="M22 10L38 60H6Z" fill="#061224" />
          </pattern>
        </defs>
        <path d="M0 120L90 70L160 100L260 40L340 95L430 60L520 105L640 30L740 90L830 55L930 100L1040 45L1130 95L1210 65L1280 100V160H0Z" fill="#1C3D66" />
        <path d="M260 40l-24 24l15-6l9 8l12-8l13 7zM640 30l-26 28l16-7l10 9l13-9l15 8zM1040 45l-24 25l15-6l9 8l12-8l14 7z" fill="#D5E2F4" opacity="0.75" />
        <path d="M0 140C200 100 380 130 560 118C760 104 940 132 1280 108V160H0Z" fill="#112A4C" />
        <rect x="0" y="98" width="1280" height="62" fill="url(#pineA)" />
        <rect x="0" y="100" width="1280" height="60" fill="url(#pineB)" />
      </svg>
      <div className="snowfield" />
      {finish && (
        <>
          <div className="post" />
          <div className="finish-sign">FINISH</div>
          <div className="lantern" />
          <div className="checker" />
        </>
      )}
    </>
  );
}
