interface KovaLogoProps {
  className?: string;
}

export function KovaLogo({className = 'h-7 w-auto'}: KovaLogoProps) {
  return (
    <svg
      viewBox="0 0 264 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="KOVA"
    >
      <defs>
        <filter id="kova-glow" x="-15%" y="-30%" width="130%" height="160%">
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feFlood floodColor="#4AD258" floodOpacity="0.65" result="color" />
          <feComposite in="color" in2="blur" operator="in" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#kova-glow)" fill="#4AD258">
        {/* K */}
        <path d="M8 8H18V23.5L36.5 8H49.5L27.5 27L50.5 48H37L18 30.5V48H8V8Z" />

        {/* O */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M68 8H110C115.523 8 120 12.4772 120 18V38C120 43.5228 115.523 48 110 48H68C62.4772 48 58 43.5228 58 38V18C58 12.4772 62.4772 8 68 8ZM70 16.5C68.6193 16.5 67.5 17.6193 67.5 19V37C67.5 38.3807 68.6193 39.5 70 39.5H108C109.381 39.5 110.5 38.3807 110.5 37V19C110.5 17.6193 109.381 16.5 108 16.5H70Z"
        />

        {/* V */}
        <path d="M128 8H139V30.5L151.5 39.5H164.5L177 30.5V8H188V33.5C188 35.8 186.9 37.95 185 39.3L169.8 48H146.2L131 39.3C129.1 37.95 128 35.8 128 33.5V8Z" />

        {/* A */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M206 8H246C251.523 8 256 12.4772 256 18V48H246V35H206V48H196V18C196 12.4772 200.477 8 206 8ZM206 27H246V19C246 17.6193 244.881 16.5 243.5 16.5H208.5C207.119 16.5 206 17.6193 206 19V27Z"
        />
      </g>
    </svg>
  );
}
