export function AnimatedCodeLogo({ size = 'md' }) {
  const orbSize = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-xl' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* 3D-shaded revolving code orb */}
      <div
        className={`${orbSize} rounded-full relative overflow-hidden shrink-0 border border-white/25`}
        style={{
          background:
            'radial-gradient(circle at 32% 28%, #2fa0a8 0%, #0E4D52 56%, #052225 100%)',
          boxShadow: 'inset -4px -4px 10px rgba(0,0,0,0.45), 0 0 12px rgba(245,166,35,0.2)',
        }}
      >
        {/* Scrolling meridian/code lines */}
        <svg
          viewBox="0 0 80 40"
          className="absolute inset-0 h-full w-[200%] opacity-65 animate-orb-grid"
          fill="none"
        >
          <path d="M4 12h12M10 20h18M6 28h14" stroke="#78C81E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M32 10h10M30 18h16M34 26h12" stroke="#F5A623" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M44 12h12M50 20h18M46 28h14" stroke="#78C81E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M72 10h10M70 18h16M74 26h12" stroke="#F5A623" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        {/* Gloss highlight */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.48) 0%, transparent 45%)',
          }}
        />
      </div>

      {/* Display wordmark */}
      <span className={`font-display ${textSize} tracking-wide leading-none text-white`}>
        CloudIDE
      </span>
    </div>
  );
}
