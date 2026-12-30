export default function Logo() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="brandGrad" x1="4" y1="4" x2="44" y2="44">
          <stop offset="0" stopColor="#c084fc" />
          <stop offset=".45" stopColor="#ec4899" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="43" height="43" rx="13" stroke="url(#brandGrad)" strokeWidth="2" fill="rgba(12,9,22,.85)" />
      <path d="M15 15l18 18M33 15L15 33" stroke="url(#brandGrad)" strokeWidth="4.4" strokeLinecap="round" />
      <circle cx="24" cy="24" r="4.2" fill="#0a0714" stroke="url(#brandGrad)" strokeWidth="1.8" />
    </svg>
  )
}
