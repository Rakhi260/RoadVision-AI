export function LoadingCard() {
  return (
    <div role="status" className="flex items-center gap-4 rounded-2xl border border-marking/60 bg-asphalt-800/90 p-5">
      <span
        aria-hidden="true"
        className="h-8 w-8 shrink-0 animate-spin rounded-full border-4 border-asphalt-600 border-t-marking"
      />
      <div>
        <p className="font-display text-xl font-bold tracking-wide uppercase">Scanning the road…</p>
        <p className="text-sm text-asphalt-300">
          Checking that it shows a road, then detecting damage. The first request can take longer while the
          models load.
        </p>
      </div>
    </div>
  )
}

export function NotRoadCard({ roadScore, message }: { roadScore: number; message: string }) {
  return (
    <div role="alert" className="flex gap-4 rounded-2xl border-2 border-red-400 bg-red-950/70 p-5">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-400 font-display text-2xl font-extrabold text-asphalt-950"
      >
        ✕
      </span>
      <div>
        <p className="font-display text-2xl font-extrabold tracking-wide text-red-300 uppercase">Not a road image</p>
        <p className="mt-1 text-sm text-red-100">{message}</p>
        <p className="mt-3 inline-block rounded-full bg-red-400 px-3 py-1 text-sm font-bold text-asphalt-950">
          Road score {roadScore.toFixed(2)}
        </p>
      </div>
    </div>
  )
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border-2 border-red-400 bg-asphalt-800/90 p-5">
      <p className="font-display text-xl font-bold tracking-wide text-red-300 uppercase">Something went wrong</p>
      <p className="mt-1 text-sm text-asphalt-300">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-lg border-2 border-white/80 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
      >
        Try again
      </button>
    </div>
  )
}
