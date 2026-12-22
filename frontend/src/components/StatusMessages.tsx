export function LoadingCard() {
  return (
    <div role="status" className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span
        aria-hidden="true"
        className="h-8 w-8 shrink-0 animate-spin rounded-full border-4 border-blue-200 border-t-blue-700"
      />
      <div>
        <p className="font-semibold text-slate-900">Analyzing image…</p>
        <p className="text-sm text-slate-500">
          Checking that it shows a road, then detecting damage. The first request can take longer while the
          models load.
        </p>
      </div>
    </div>
  )
}

export function NotRoadCard({ roadScore, message }: { roadScore: number; message: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-5 text-red-900">
      <p className="text-lg font-semibold">Not a road image</p>
      <p className="mt-1 text-sm">{message}</p>
      <p className="mt-3 inline-block rounded-full bg-red-600 px-3 py-1 text-sm font-semibold text-white">
        Road score {roadScore.toFixed(2)}
      </p>
    </div>
  )
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-300 bg-white p-5">
      <p className="font-semibold text-red-700">Something went wrong</p>
      <p className="mt-1 text-sm text-slate-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      >
        Try again
      </button>
    </div>
  )
}
