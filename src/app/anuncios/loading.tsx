export default function AnunciosLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 h-8 w-56 animate-pulse rounded bg-earth-200" />
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="flex animate-pulse flex-col gap-4 rounded-xl border border-earth-200 bg-white p-4 md:flex-row"
          >
            <div className="h-36 w-full rounded-lg bg-earth-100 md:w-48" />
            <div className="flex-1 space-y-3 py-1">
              <div className="h-4 w-24 rounded bg-earth-100" />
              <div className="h-6 w-2/3 rounded bg-earth-100" />
              <div className="h-4 w-1/3 rounded bg-earth-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
