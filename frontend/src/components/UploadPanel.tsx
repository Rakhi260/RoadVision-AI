import { useRef, useState, type DragEvent } from 'react'

interface Props {
  file: File | null
  previewUrl: string | null
  busy: boolean
  error: string | null
  onSelect: (file: File) => void
  onAnalyze: () => void
}

export default function UploadPanel({ file, previewUrl, busy, error, onSelect, onAnalyze }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    if (busy) return
    const dropped = e.dataTransfer.files[0]
    if (dropped) onSelect(dropped)
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">Upload a road image</h2>
      <p className="mt-1 text-sm text-slate-500">JPG or PNG, up to 10 MB.</p>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!busy) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`mt-4 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50'
        }`}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Selected road image preview"
            className="max-h-72 w-auto max-w-full rounded-lg object-contain"
          />
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-10 w-10 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
          </svg>
        )}

        <p className="text-sm text-slate-600">
          {file ? (
            <span className="font-medium break-all">{file.name}</span>
          ) : (
            <>Drag and drop an image here, or</>
          )}
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          {file ? 'Choose a different image' : 'Choose an image'}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0]
            if (chosen) onSelect(chosen)
            e.target.value = '' // allow picking the same file again
          }}
        />
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={!file || busy}
        onClick={onAnalyze}
        className="mt-4 w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto sm:px-8"
      >
        {busy ? 'Analyzing…' : 'Analyze'}
      </button>
    </section>
  )
}
