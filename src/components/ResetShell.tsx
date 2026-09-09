import Link from "next/link";

export function ResetShell({
  subtitle,
  children,
}: {
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-grow flex-col items-center justify-center bg-earth-50 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-8 flex flex-col items-center text-center">
        <Link href="/" className="mb-4 flex items-center gap-2">
          <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0 sm:h-12 sm:w-12">
            <path d="M 35 40 C 35 15, 65 15, 65 40" stroke="#d6d3d1" strokeWidth="8" fill="none" />
            <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
            <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
            <path d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45" stroke="#84cc16" strokeWidth="16" strokeLinecap="round" fill="none" />
          </svg>
          <span className="text-3xl font-black tracking-tight text-primary-600 sm:text-4xl" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
            UaiShop
          </span>
        </Link>
        <p className="text-earth-600 font-medium">{subtitle}</p>
      </div>
      <div className="w-full max-w-md rounded-2xl border border-earth-200 bg-white p-5 shadow-md sm:p-10">
        {children}
      </div>
    </div>
  );
}
