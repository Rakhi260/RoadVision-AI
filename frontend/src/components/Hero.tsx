import { SAMPLES, sampleUrl, type Sample } from '../samples'

interface Props {
  busy: boolean
  onSample: (sample: Sample) => void
}

export default function Hero({ busy, onSample }: Props) {
  return (
    <section aria-labelledby="hero-heading" className="pt-8 pb-6 sm:pt-12">
      <p className="font-display text-sm font-bold tracking-[0.3em] text-marking uppercase">Road damage AI</p>
      <h1
        id="hero-heading"
        className="mt-1 font-display text-5xl leading-none font-extrabold tracking-tight uppercase sm:text-7xl"
      >
        RoadVision <span className="text-marking">AI</span>
      </h1>
      <p className="mt-3 max-w-xl text-lg text-asphalt-300 sm:text-xl">AI road damage detection and severity scoring</p>

      <h2 className="mt-8 font-display text-lg font-bold tracking-[0.12em] uppercase">Try a sample</h2>
      <p className="text-sm text-asphalt-300">One click runs the full analysis.</p>
      <ul className="mt-3 grid grid-cols-3 gap-3 sm:gap-4">
        {SAMPLES.map((sample) => (
          <li key={sample.file}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSample(sample)}
              aria-label={`Analyze sample: ${sample.title} (${sample.note})`}
              className="group block w-full overflow-hidden rounded-xl border-2 border-asphalt-600 bg-asphalt-800 text-left transition hover:border-marking focus-visible:border-marking disabled:cursor-wait disabled:opacity-60"
            >
              <span className="block aspect-[4/3] overflow-hidden bg-asphalt-950">
                <img
                  src={sampleUrl(sample)}
                  alt=""
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </span>
              <span className="block px-2 py-2 sm:px-3">
                <span className="block font-display text-base leading-tight font-bold uppercase sm:text-lg">
                  {sample.title}
                </span>
                <span className="block text-xs text-asphalt-300">{sample.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
