interface ClinicLogoProps {
  size?: 'sm' | 'lg';
}

export function ClinicLogo({ size = 'sm' }: ClinicLogoProps) {
  const isLarge = size === 'lg';
  const dim = isLarge ? 48 : 34;

  return (
    <span className="inline-flex items-center gap-3">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="11" fill={`url(#clinicLogoGrad-${size})`} />
        <path
          d="M18 9.5V26.5M9.5 18H26.5"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="18" cy="18" r="2.2" fill="#E6E1FB" />
        <defs>
          <linearGradient
            id={`clinicLogoGrad-${size}`}
            x1="0"
            y1="0"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#7B6CF0" />
            <stop offset="1" stopColor="#5B46D6" />
          </linearGradient>
        </defs>
      </svg>
      <span
        className={`font-display font-bold tracking-tight text-[#171429] leading-tight ${
          isLarge ? 'text-2xl sm:text-3xl' : 'text-base sm:text-lg'
        }`}
      >
        <span className={isLarge ? '' : 'block text-xs font-semibold text-[#4e4a66]'}>
          Centro Médico{' '}
        </span>
        <span className="text-[#5b46d6]">Aurora</span> Providencia
      </span>
    </span>
  );
}
