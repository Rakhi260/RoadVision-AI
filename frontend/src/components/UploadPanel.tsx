import { useRef, useState, type DragEvent, type Ref } from 'react'

interface Props {
  file: File | null
  previewUrl: string | null
  busy: boolean
  error: string | null
  onSelect: (file: File) => void
  onAnalyze: () => void
  panelRef?: Ref<HTMLElement>
}

export default function UploadPanel({ file, previewUrl, busy, error, onSelect, onAnalyze, panelRef }: Props) {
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
    <section
      ref={panelRef}
      aria-labelledby="upload-heading"
      className="scroll-mt-4 rounded-2xl border border-asphalt-600 bg-asphalt-800/90 p-4 shadow-lg shadow-black/20 sm:p-6"
    >
      <h2 id="upload-heading" className="font-display text-2xl font-extrabold tracking-wide uppercase">
        Upload your own image
      </h2>
      <p className="mt-1 text-sm text-asphalt-300">JPG or PNG, up to 10 MB.</p>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!busy) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`mt-4 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 text-center transition-colors sm:p-6 ${
          dragging ? 'border-marking bg-marking/10' : 'border-asphalt-400 bg-asphalt-900/70'
        }`}
      >
        {previewUrl ? (
          <div className="relative overflow-hidden rounded-lg">
            <img
              src={previewUrl}
              alt="Selected road image preview"
              className={`block max-h-80 w-auto max-w-full object-contain transition ${busy ? 'brightness-75' : ''}`}
            />
            {busy && <span aria-hidden="true" className="scan-line" />}
          </div>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-10 w-10 text-marking" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
          </svg>
        )}

        <p className="text-sm text-asphalt-300">
          {file ? <span className="font-medium break-all text-white">{file.name}</span> : <>Drag and drop an image here, or</>}
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg border-2 border-white/80 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50"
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
        <p role="alert" className="mt-3 text-sm font-semibold text-red-300">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={!file || busy}
        onClick={onAnalyze}
        className="mt-4 w-full rounded-lg bg-marking px-4 py-3 font-display text-xl font-extrabold tracking-wider text-asphalt-950 uppercase shadow hover:bg-marking-dark disabled:cursor-not-allowed disabled:bg-asphalt-600 disabled:text-asphalt-300 sm:w-auto sm:px-10"
      >
        {busy ? 'Analyzing…' : 'Analyze'}
      </button>
    </section>
  )
}
