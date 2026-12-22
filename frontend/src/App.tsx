import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { analyzeImage, ApiError, getHealth } from './api'
import About from './components/About'
import Footer from './components/Footer'
import Hero from './components/Hero'
import LaneDivider from './components/LaneDivider'
import ResultView from './components/ResultView'
import { ErrorCard, LoadingCard, NotRoadCard } from './components/StatusMessages'
import UploadPanel from './components/UploadPanel'
import { validateFile } from './lib'
import { sampleUrl, type Sample } from './samples'
import type { AnalyzeNotRoad, AnalyzeOk } from './types'

type Phase =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'not_road'; data: AnalyzeNotRoad }
  | { kind: 'result'; data: AnalyzeOk }
  | { kind: 'error'; message: string }

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Remove a leftover #fragment (e.g. #about) from the address bar. */
function clearHash() {
  if (window.location.hash) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  }
}

/**
 * In-page link handler: scroll to and focus the target without putting
 * its #id in the URL, so the address never gets stuck on a section.
 */
function scrollToSection(e: MouseEvent<HTMLAnchorElement>, id: string) {
  const target = document.getElementById(id)
  if (!target) return
  e.preventDefault()
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  target.focus({ preventScroll: true })
  clearHash()
}

export default function App() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [modelName, setModelName] = useState<string | null>(null)
  const requestId = useRef(0)
  const uploadRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)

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

  // Bring results into view when they arrive, and drop any #section hash.
  useEffect(() => {
    if (phase.kind === 'result') {
      clearHash()
      mainRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    }
  }, [phase.kind])

  /** Validate and select a file; returns it if it can be analysed. */
  function selectFile(selected: File): File | null {
    requestId.current++
    const error = validateFile(selected)
    setFileError(error)
    setPhase({ kind: 'idle' })
    if (error) {
      setFile(null)
      setPreviewUrl(null)
      return null
    }
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
    return selected
  }

  async function analyze(target: File | null = file) {
    if (!target) return
    const id = ++requestId.current
    clearHash()
    setPhase({ kind: 'loading' })
    try {
      const data = await analyzeImage(target, target.name)
      if (id !== requestId.current) return
      setPhase(data.status === 'not_road' ? { kind: 'not_road', data } : { kind: 'result', data })
    } catch (err) {
      if (id !== requestId.current) return
      const message =
        err instanceof ApiError ? err.message : 'Something unexpected happened. Please try again.'
      setPhase({ kind: 'error', message })
    }
  }

  async function analyzeSample(sample: Sample) {
    let sampleFile: File
    try {
      const res = await fetch(sampleUrl(sample))
      if (!res.ok) throw new Error(String(res.status))
      const blob = await res.blob()
      sampleFile = new File([blob], sample.file, { type: blob.type || 'image/jpeg' })
    } catch {
      setPhase({ kind: 'error', message: `Couldn't load the sample image “${sample.title}”.` })
      return
    }
    const selected = selectFile(sampleFile)
    uploadRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    void analyze(selected)
  }

  function reset() {
    requestId.current++
    setFile(null)
    setPreviewUrl(null)
    setFileError(null)
    setPhase({ kind: 'idle' })
  }

  const busy = phase.kind === 'loading'

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        onClick={(e) => scrollToSection(e, 'main')}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded focus:bg-marking focus:px-3 focus:py-2 focus:font-semibold focus:text-asphalt-950"
      >
        Skip to content
      </a>

      <header className="border-b border-asphalt-700 bg-asphalt-950/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-wide uppercase">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-7 w-7" />
            RoadVision <span className="text-marking">AI</span>
          </span>
          <a href="#about" onClick={(e) => scrollToSection(e, 'about')} className="text-sm font-semibold text-asphalt-300 hover:text-white">
            How it works
          </a>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        <Hero busy={busy} onSample={analyzeSample} />

        <LaneDivider className="my-6" />

        <main id="main" ref={mainRef} tabIndex={-1} className="scroll-mt-4 space-y-6 outline-none">
          {phase.kind === 'result' && previewUrl && file ? (
            <ResultView result={phase.data} previewUrl={previewUrl} fileName={file.name} onReset={reset} />
          ) : (
            <>
              <UploadPanel
                panelRef={uploadRef}
                file={file}
                previewUrl={previewUrl}
                busy={busy}
                error={fileError}
                onSelect={selectFile}
                onAnalyze={() => void analyze()}
              />
              {busy && <LoadingCard />}
              {phase.kind === 'not_road' && (
                <NotRoadCard roadScore={phase.data.road_score} message={phase.data.message} />
              )}
              {phase.kind === 'error' && <ErrorCard message={phase.message} onRetry={() => void analyze()} />}
            </>
          )}
        </main>

        <LaneDivider className="my-8" />

        <About modelName={modelName} />
      </div>

      <Footer />
    </div>
  )
}
