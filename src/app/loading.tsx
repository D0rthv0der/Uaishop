export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="h-[min(50vh,360px)] animate-pulse rounded-2xl bg-earth-200" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="animate-pulse overflow-hidden rounded-xl border border-earth-200 bg-white">
            <div className="aspect-[4/3] bg-earth-100" />
            <div className="space-y-2 p-3">
              <div className="h-3 w-1/3 rounded bg-earth-100" />
              <div className="h-4 w-4/5 rounded bg-earth-100" />
              <div className="h-4 w-1/2 rounded bg-earth-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
