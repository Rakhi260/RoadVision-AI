export interface Sample {
  file: string
  title: string
  note: string
}

/**
 * Sample images in public/samples/ (copied from test_images/).
 * Titles and notes describe what the current model (YOLO11s v2) returns.
 */
export const SAMPLES: Sample[] = [
  { file: 'road1.jpg', title: 'Potholes', note: '4 potholes · Severe' },
  { file: 'road3.jpg', title: 'Cracked road', note: '3 cracks · Severe' },
  { file: 'road4.jpg', title: 'Clean road', note: 'No damage' },
]

export function sampleUrl(sample: Sample): string {
  return `${import.meta.env.BASE_URL}samples/${sample.file}`
}
