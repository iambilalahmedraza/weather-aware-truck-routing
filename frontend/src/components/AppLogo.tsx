interface AppLogoProps {
  className?: string
}

export function AppLogo({ className = 'h-8 w-8' }: AppLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="watr-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id="watr-route" x1="12" y1="48" x2="52" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#watr-bg)" />
      <path
        d="M22 25a6 6 0 0 1 11.4-2.5A4.5 4.5 0 0 1 39 27H23a4 4 0 0 1-1-2z"
        fill="#e0f2fe"
        opacity="0.95"
      />
      <path d="M41 21h9M43 25h6" stroke="#bae6fd" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M14 48 C22 48, 22 36, 32 36 C42 36, 42 44, 50 40"
        stroke="url(#watr-route)"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="14" cy="48" r="3.5" fill="#34d399" stroke="#ffffff" strokeWidth="1.8" />
      <circle cx="50" cy="40" r="3.5" fill="#fde047" stroke="#ffffff" strokeWidth="1.8" />
    </svg>
  )
}
