const STEPS = [
  {
    title: 'Road check',
    text: 'A CLIP model (ViT-B/32, zero-shot) scores how likely the image is to show a road. Images scoring below 0.40 are rejected; 0.40–0.60 are analysed with a warning.',
  },
  {
    title: 'Damage detection',
    text: 'A YOLO11s model finds longitudinal cracks, transverse cracks, alligator cracks and potholes. Detections with at least 20% confidence are confirmed; 10–20% are shown as possible damage, unless they mostly overlap a confirmed box.',
  },
  {
    title: 'Severity',
    text: 'Confirmed detections are weighted by damage type and by how much of the image they cover, giving a 0–10 score: Low (< 2.5), Moderate (2.5–5) or Severe (≥ 5).',
  },
]

export default function About({ modelName }: { modelName: string | null }) {
  return (
    <section id="about" tabIndex={-1} aria-labelledby="about-heading" className="scroll-mt-4 outline-none">
      <h2 id="about-heading" className="font-display text-3xl font-extrabold tracking-wide uppercase">
        How it works
      </h2>
      <ol className="mt-4 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-2xl border border-asphalt-600 bg-asphalt-800/90 p-4">
            <p className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-md bg-marking font-display text-lg font-extrabold text-asphalt-950"
              >
                {i + 1}
              </span>
              <span className="font-display text-xl font-bold tracking-wide uppercase">
                <span className="sr-only">Step {i + 1}: </span>
                {step.title}
              </span>
            </p>
            <p className="mt-2 text-sm text-asphalt-300">{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-asphalt-300">
        <span className="font-semibold text-white">Model:</span> YOLO11s v2, trained on RDD2022 + SVRDD
        {modelName && (
          <>
            {' '}
            (<code className="rounded bg-asphalt-700 px-1 text-xs text-white">{modelName}</code>)
          </>
        )}
        . On the RDD test split (3,157 images) it scores <span className="font-semibold text-marking">mAP50 0.529</span>.
      </p>
    </section>
  )
}
