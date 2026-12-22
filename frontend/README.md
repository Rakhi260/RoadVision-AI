# RoadVision AI — React frontend

Vite + React + TypeScript + Tailwind. Talks to the FastAPI backend in
`api/main.py` (contract: `docs/API.md`).

## Run locally (two terminals)

**1. Backend** — from the project root, with the Python venv active:

```powershell
uvicorn api.main:app --port 8000
```

Wait for `Application startup complete.` (YOLO and CLIP load at startup).

**2. Frontend** — from `frontend/`:

```powershell
npm install      # first time only
npm run dev
```

Open http://localhost:5173.

## Configuration

| Variable       | Default                 | Where |
|----------------|-------------------------|-------|
| `VITE_API_URL` | `http://localhost:8000` | Frontend: `frontend/.env.local` (see `.env.example`), read at build/dev start |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Backend env var: comma-separated origins allowed by CORS |

The dev server always uses port 5173 (`strictPort`), matching the backend's
default CORS origin. If you serve the frontend from another origin, add it to
`ALLOWED_ORIGINS`.

## Scripts

| Command           | What it does |
|-------------------|--------------|
| `npm run dev`     | Dev server with hot reload |
| `npm run build`   | Type-check and build to `dist/` |
| `npm run preview` | Serve the built `dist/` on port 4173 (add `http://localhost:4173` to `ALLOWED_ORIGINS`) |
| `npm run lint`    | oxlint |

## Layout

```
public/samples/            road1/3/4.jpg, the one-click hero samples (from test_images/)
src/
  api.ts                    fetch wrapper: analyzeImage, getHealth, friendly errors
  types.ts                  API response types
  lib.ts                    file validation, class/level colours, pluralisation
  samples.ts                hero sample list
  index.css                 theme: asphalt texture, lane lines, hazard stripes, scan line
  App.tsx                   screen state: idle / loading / not road / results / error
  components/
    Hero.tsx                title, tagline, sample images
    UploadPanel.tsx         drag-and-drop or file picker, preview, scan line, Analyze
    ResultView.tsx          banners, legend, severity / road score / per-class cards, table
    ImageWithBoxes.tsx      SVG box overlay (colour per class) with label placement
    SeverityGauge.tsx       0-10 semicircle gauge
    StatusMessages.tsx      loading, not-a-road and error cards
    About.tsx               how it works
    LaneDivider.tsx         dashed road-marking divider
    Footer.tsx              disclaimer
```
