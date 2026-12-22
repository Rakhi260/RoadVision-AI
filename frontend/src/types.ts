// Response types for the RoadVision API (see docs/API.md).

export type Tier = 'confirmed' | 'possible'

export type SeverityLevel = 'No Damage' | 'Low' | 'Moderate' | 'Severe'

export interface Detection {
  class: string
  confidence: number
  /** [x1, y1, x2, y2] in pixels of the upright original image */
  bbox: [number, number, number, number]
  tier: Tier
}

export interface AnalyzeOk {
  status: 'ok'
  gate: 'pass' | 'warn'
  road_score: number
  image: { width: number; height: number }
  severity: { score: number; level: SeverityLevel; reason: string }
  counts: {
    confirmed: number
    possible: number
    per_class: Record<string, number>
  }
  detections: Detection[]
}

export interface AnalyzeNotRoad {
  status: 'not_road'
  road_score: number
  message: string
}

export type AnalyzeResponse = AnalyzeOk | AnalyzeNotRoad

export interface Health {
  status: 'ok'
  model: string
}
