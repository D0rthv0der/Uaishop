import Link from "next/link";

export function ResetShell({
  subtitle,
  children,
}: {
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex-grow flex flex-col items-center justify-center bg-earth-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 text-center flex flex-col items-center">
        <Link href="/" className="flex items-center gap-2 mb-4">
          <svg width="48" height="48" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
            <path d="M 35 40 C 35 15, 65 15, 65 40" stroke="#d6d3d1" strokeWidth="8" fill="none" />
            <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
            <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
            <path d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45" stroke="#84cc16" strokeWidth="16" strokeLinecap="round" fill="none" />
          </svg>
          <span className="text-4xl font-black tracking-tight text-primary-600" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
            UaiShop
          </span>
        </Link>
        <p className="text-earth-600 font-medium">{subtitle}</p>
      </div>
      <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-2xl shadow-md border border-earth-200">
        {children}
      </div>
    </div>
  );
}
