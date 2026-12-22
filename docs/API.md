# RoadVision AI — HTTP API

FastAPI backend (`api/main.py`) for the React frontend. It reuses the existing
logic: the CLIP road gate (`inference/road_gate.py`) and YOLO detection plus
severity (`inference/pipeline.py`). Both models load once at startup.

## Running

From the project root, with `.venv` active:

```bash
uvicorn api.main:app --port 8000
```

Startup takes a few seconds while YOLO and CLIP load. Interactive docs:
`http://localhost:8000/docs`.

### CORS

Allowed origins come from the `ALLOWED_ORIGINS` environment variable
(comma-separated). Default: `http://localhost:5173` (Vite dev server).

```powershell
$env:ALLOWED_ORIGINS = "http://localhost:5173,https://roadvision.example.com"
```

---

## `GET /api/health`

```json
{"status": "ok", "model": "road_damage_yolo11s_v2_best.pt"}
```

`model` is the filename of the YOLO weights loaded (`MODEL_PATH` in
`inference/config.py`).

---

## `POST /api/analyze`

`multipart/form-data` with one field:

| Field   | Type | Rules                     |
|---------|------|---------------------------|
| `image` | file | JPG or PNG, at most 10 MB |

The format is checked from the file contents, not the filename. The image is
rotated upright using its EXIF orientation (phone photos), the same way the
Streamlit app does it.

```bash
curl -F "image=@test_images/road1.jpg" http://localhost:8000/api/analyze
```

```js
const form = new FormData();
form.append("image", file);
const res = await fetch("http://localhost:8000/api/analyze", { method: "POST", body: form });
const data = await res.json();
```

### Flow

1. The CLIP road gate scores the image (`road_score`, 0–1).
2. `road_score < 0.40` → rejected, no detection (`status: "not_road"`).
3. `0.40 ≤ road_score < 0.60` → detection runs, `gate: "warn"`. Show a
   "may not be a road, results may be unreliable" notice.
4. `road_score ≥ 0.60` → detection runs, `gate: "pass"`.

The thresholds are in `inference/config.py`.

### Response: not a road (HTTP 200)

```json
{
  "status": "not_road",
  "road_score": 0.0,
  "message": "This doesn't look like a road image. Please upload a photo of a road surface. (road score 0.00, minimum 0.40)"
}
```

### Response: analysed (HTTP 200)

| Field                 | Type   | Meaning |
|-----------------------|--------|---------|
| `status`              | `"ok"` | |
| `gate`                | `"pass"` \| `"warn"` | Road-gate outcome (see Flow above) |
| `road_score`          | number | CLIP road probability, 0–1, 3 decimals |
| `image.width/height`  | int    | Size of the upright (EXIF-corrected) image, in pixels |
| `severity.score`      | number | Severity score, 0–10 |
| `severity.level`      | string | e.g. `"No Damage"`, `"Low"`, `"Moderate"` or `"Severe"` |
| `severity.reason`     | string | Human-readable summary |
| `counts.confirmed`    | int    | Detections with confidence ≥ 0.20 (used for severity) |
| `counts.possible`     | int    | Detections with 0.10 ≤ confidence < 0.20 |
| `counts.per_class`    | object | Class name → number of **confirmed** detections |
| `detections[]`        | array  | Confirmed detections first, then possible ones, each by confidence, highest first |
| `detections[].class`  | string | `"Longitudinal Crack"`, `"Transverse Crack"`, `"Alligator Crack"` or `"Pothole"` |
| `detections[].confidence` | number | 0–1, 3 decimals |
| `detections[].bbox`   | `[x1, y1, x2, y2]` | Pixel coordinates in the upright image (same space as `image.width/height`) |
| `detections[].tier`   | `"confirmed"` \| `"possible"` | |

To draw boxes on a scaled `<img>`, multiply by `displayedWidth / image.width`
(and the same for height). Display the image upright: modern browsers apply EXIF
orientation to `<img>` by default (`image-orientation: from-image`).

Real response for `test_images/road1.jpg`:

```json
{
  "status": "ok",
  "gate": "pass",
  "road_score": 0.999,
  "image": {"width": 612, "height": 408},
  "severity": {"score": 10, "level": "Severe", "reason": "5 Pothole, 1 Alligator Crack detected."},
  "counts": {"confirmed": 6, "possible": 5, "per_class": {"Pothole": 5, "Alligator Crack": 1}},
  "detections": [
    {"class": "Pothole", "confidence": 0.627, "bbox": [198.74, 154.57, 418.76, 225.45], "tier": "confirmed"},
    {"class": "Pothole", "confidence": 0.548, "bbox": [255.57, 215.99, 476.65, 302.5], "tier": "confirmed"},
    {"class": "Alligator Crack", "confidence": 0.493, "bbox": [0.0, 205.57, 154.31, 406.98], "tier": "confirmed"},
    {"class": "Pothole", "confidence": 0.367, "bbox": [15.66, 208.64, 58.32, 237.09], "tier": "confirmed"},
    {"class": "Pothole", "confidence": 0.364, "bbox": [197.29, 158.97, 380.03, 216.77], "tier": "confirmed"},
    {"class": "Pothole", "confidence": 0.229, "bbox": [146.16, 86.18, 252.63, 131.4], "tier": "confirmed"},
    {"class": "Pothole", "confidence": 0.177, "bbox": [193.71, 154.47, 473.92, 286.49], "tier": "possible"},
    {"class": "Pothole", "confidence": 0.164, "bbox": [224.06, 182.62, 481.29, 300.79], "tier": "possible"},
    {"class": "Alligator Crack", "confidence": 0.163, "bbox": [0.0, 126.12, 159.71, 405.23], "tier": "possible"},
    {"class": "Pothole", "confidence": 0.126, "bbox": [286.24, 155.39, 415.99, 218.71], "tier": "possible"},
    {"class": "Pothole", "confidence": 0.121, "bbox": [184.11, 150.84, 465.29, 245.04], "tier": "possible"}
  ]
}
```

A road with no damage (`test_images/road4.jpg`):

```json
{
  "status": "ok", "gate": "pass", "road_score": 0.829,
  "image": {"width": 335, "height": 597},
  "severity": {"score": 0, "level": "No Damage", "reason": "No road damage detected."},
  "counts": {"confirmed": 0, "possible": 0, "per_class": {}},
  "detections": []
}
```

### Errors (HTTP 400)

FastAPI's standard error shape, `{"detail": "<message>"}`:

| Case | `detail` |
|------|----------|
| Empty file | `Uploaded file is empty.` |
| Over 10 MB | `Image is larger than 10 MB. Please upload a smaller image.` |
| Valid image, wrong format (GIF, WebP, …) | `Unsupported image type 'GIF'. Only JPG and PNG are allowed.` |
| Not an image | `File is not a valid image. Only JPG and PNG are allowed.` |

A missing `image` field returns HTTP 422 (FastAPI validation error).
