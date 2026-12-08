/** T4: the shape of the page while the staff loads; no text, still under reduced motion. */
export function TipFormSkeleton() {
  return (
    <div
      aria-busy="true"
      className="flex flex-col items-center gap-4 pt-2 motion-safe:animate-pulse [&_.bone]:bg-sunken"
    >
      <div className="bone size-18 rounded-full md:size-24" />
      <div className="bone h-6 w-3/5 rounded-badge" />
      <div className="bone h-4 w-2/5 rounded-badge" />
      <div className="bone mt-6 h-6 w-1/2 rounded-badge" />
      <div className="bone h-amount-h w-amount-w rounded-control" />
      <div className="grid w-full grid-cols-3 gap-2">
        <div className="bone h-control rounded-full" />
        <div className="bone h-control rounded-full" />
        <div className="bone h-control rounded-full" />
      </div>
      <div className="bone mt-6 h-4 w-1/3 self-start rounded-badge" />
      <div className="bone h-24 w-full rounded-control" />
    </div>
  );
}
