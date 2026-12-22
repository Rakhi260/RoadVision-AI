const STEPS = [
  {
    title: 'Road check',
    text: 'A CLIP model (ViT-B/32, zero-shot) scores how likely the image is to show a road. Images scoring below 0.40 are rejected; 0.40–0.60 are analysed with a warning.',
  },
  {
    title: 'Damage detection',
    text: 'A YOLO11s model finds longitudinal cracks, transverse cracks, alligator cracks and potholes. Detections with at least 20% confidence are confirmed; 10–20% are shown as possible damage.',
  },
  {
    title: 'Severity',
    text: 'Confirmed detections are weighted by damage type and by how much of the image they cover, giving a 0–10 score: Low (< 2.5), Moderate (2.5–5) or Severe (≥ 5).',
  },
]

export default function About({ modelName }: { modelName: string | null }) {
  return (
    <section id="about" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">About RoadVision AI</h2>
      <ol className="mt-4 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-blue-700">
              {i + 1}. {step.title}
            </p>
            <p className="mt-1 text-sm text-slate-600">{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-slate-600">
        <span className="font-semibold text-slate-800">Model:</span> YOLO11s v2, trained on RDD2022 + SVRDD
        {modelName && (
          <>
            {' '}
            (<code className="rounded bg-slate-100 px-1 text-xs">{modelName}</code>)
          </>
        )}
        . On the RDD test split (3,157 images) it scores <span className="font-semibold">mAP50 0.529</span>.
      </p>
    </section>
  )
}
