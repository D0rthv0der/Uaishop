export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      <path
        d="M 35 40 C 35 15, 65 15, 65 40"
        stroke="#d6d3d1"
        strokeWidth="8"
        fill="none"
      />
      <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
      <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
      <path
        d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45"
        stroke="#84cc16"
        strokeWidth="16"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
