import { useEffect, useRef, useState } from 'react'
import { analyzeImage, ApiError, getHealth } from './api'
import About from './components/About'
import ResultView from './components/ResultView'
import { ErrorCard, LoadingCard, NotRoadCard } from './components/StatusMessages'
import UploadPanel from './components/UploadPanel'
import { validateFile } from './lib'
import type { AnalyzeNotRoad, AnalyzeOk } from './types'

type Phase =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'not_road'; data: AnalyzeNotRoad }
  | { kind: 'result'; data: AnalyzeOk }
  | { kind: 'error'; message: string }

export default function App() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [modelName, setModelName] = useState<string | null>(null)
  const requestId = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    getHealth(controller.signal)
      .then((h) => setModelName(h.model))
      .catch(() => {
        // Optional detail for the About section; analysis reports its own errors.
      })
    return () => controller.abort()
  }, [])

  // Release the preview's object URL when it is replaced or on unmount.
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  function selectFile(selected: File) {
    const error = validateFile(selected)
    setFileError(error)
    setPhase({ kind: 'idle' })
    if (error) {
      setFile(null)
      setPreviewUrl(null)
      return
    }
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  async function analyze() {
    if (!file) return
    const id = ++requestId.current
    setPhase({ kind: 'loading' })
    try {
      const data = await analyzeImage(file, file.name)
      if (id !== requestId.current) return
      setPhase(data.status === 'not_road' ? { kind: 'not_road', data } : { kind: 'result', data })
    } catch (err) {
      if (id !== requestId.current) return
      const message =
        err instanceof ApiError ? err.message : 'Something unexpected happened. Please try again.'
      setPhase({ kind: 'error', message })
    }
  }

  function reset() {
    requestId.current++
    setFile(null)
    setPreviewUrl(null)
    setFileError(null)
    setPhase({ kind: 'idle' })
  }

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight">RoadVision AI</h1>
            <p className="text-sm text-slate-300">Road damage detection and severity assessment</p>
          </div>
          <a href="#about" className="text-sm font-medium text-slate-300 hover:text-white">
            About
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {phase.kind === 'result' && previewUrl && file ? (
          <ResultView result={phase.data} previewUrl={previewUrl} fileName={file.name} onReset={reset} />
        ) : (
          <>
            <UploadPanel
              file={file}
              previewUrl={previewUrl}
              busy={phase.kind === 'loading'}
              error={fileError}
              onSelect={selectFile}
              onAnalyze={analyze}
            />
            {phase.kind === 'loading' && <LoadingCard />}
            {phase.kind === 'not_road' && (
              <NotRoadCard roadScore={phase.data.road_score} message={phase.data.message} />
            )}
            {phase.kind === 'error' && <ErrorCard message={phase.message} onRetry={analyze} />}
          </>
        )}

        <About modelName={modelName} />
      </main>

      <footer className="pb-8 text-center text-xs text-slate-400">
        RoadVision AI · results are an aid, not a substitute for on-site inspection
      </footer>
    </div>
  )
}
