export default function TratoresLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 h-8 w-48 animate-pulse rounded bg-earth-200" />
      <div className="mb-4 h-24 animate-pulse rounded-xl bg-earth-100" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="animate-pulse overflow-hidden rounded-xl border border-earth-200 bg-white">
            <div className="aspect-[4/3] bg-earth-100" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-1/4 rounded bg-earth-100" />
              <div className="h-5 w-3/4 rounded bg-earth-100" />
              <div className="h-4 w-1/2 rounded bg-earth-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
