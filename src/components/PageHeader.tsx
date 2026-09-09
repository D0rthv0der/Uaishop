import type { ReactNode } from "react";

export function PageShell({
  children,
  narrow = false,
}: {
  children: ReactNode;
  narrow?: boolean;
}) {
  return (
    <div
      className={`p-4 sm:p-6 lg:p-8 mx-auto w-full ${
        narrow ? "max-w-4xl" : "max-w-7xl"
      }`}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-earth-900">
          {title}
        </h1>
        {description && (
          <p className="text-earth-500 mt-1 max-w-2xl">{description}</p>
        )}
      </div>
      {actions ? (
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export function PageCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-earth-200 bg-white p-4 shadow-sm sm:p-8">
      {children}
    </div>
  );
}
