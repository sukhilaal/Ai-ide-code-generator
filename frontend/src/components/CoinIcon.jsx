export function CoinIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#F5A623" stroke="#FDE68A" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="7" fill="#D98B11" opacity="0.55" />
      <path
        d="M12 7v10M9.8 9.5c0-1 1-1.7 2.2-1.7 1.2 0 2.2.7 2.2 1.7 0 2-4.4 1.6-4.4 3.6 0 1 1 1.7 2.2 1.7 1.2 0 2.2-.7 2.2-1.7"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
