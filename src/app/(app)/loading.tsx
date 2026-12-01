const block = "animate-pulse rounded-xl bg-wash";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className={`${block} h-16 max-w-md`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${block} h-36`} />
        ))}
      </div>
      <div className={`${block} h-80`} />
    </div>
  );
}
