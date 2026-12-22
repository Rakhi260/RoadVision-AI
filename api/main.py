"""
RoadVision AI — FastAPI backend for the React frontend.

Thin HTTP layer over the existing logic:
  - inference/road_gate.py  (CLIP road-image gate)
  - inference/pipeline.py   (YOLO detection + severity)

Run from the project root:
    uvicorn api.main:app --port 8000
"""

from collections import Counter
from contextlib import asynccontextmanager
from io import BytesIO
from pathlib import Path
import os
import sys
import threading

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps, UnidentifiedImageError

from inference.config import MODEL_PATH, ROAD_GATE_REJECT_THRESHOLD


MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_FORMATS = {"JPEG", "PNG"}     # as reported by PIL after decoding

DEFAULT_ORIGINS = "http://localhost:5173"
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(",")
    if origin.strip()
]

# Loaded once in lifespan(); shared by all requests.
models = {}

# YOLO and CLIP are not guaranteed thread-safe; FastAPI runs sync
# endpoints in a thread pool, so serialise inference.
inference_lock = threading.Lock()


@asynccontextmanager
async def lifespan(app):
    # Importing pipeline loads the YOLO weights (module-level model).
    from inference import pipeline
    from inference import road_gate

    gate_model, gate_processor = road_gate.load_road_gate()

    models["pipeline"] = pipeline
    models["road_gate"] = road_gate
    models["gate_model"] = gate_model
    models["gate_processor"] = gate_processor
    yield
    models.clear()


app = FastAPI(title="RoadVision AI API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def read_upload(image: UploadFile):
    """Validate the upload and return an upright RGB PIL image."""
    data = image.file.read(MAX_UPLOAD_BYTES + 1)

    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Image is larger than 10 MB. Please upload a smaller image.",
        )

    try:
        with Image.open(BytesIO(data)) as img:
            if img.format not in ALLOWED_FORMATS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported image type '{img.format}'. Only JPG and PNG are allowed.",
                )
            # Same orientation handling as inference.pipeline.load_image.
            return ImageOps.exif_transpose(img).convert("RGB")
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(
            status_code=400,
            detail="File is not a valid image. Only JPG and PNG are allowed.",
        )


@app.get("/api/health")
def health():
    return {"status": "ok", "model": MODEL_PATH.name}


# Sync endpoint: FastAPI runs it in a worker thread, so CPU-bound
# inference does not block the event loop.
@app.post("/api/analyze")
def analyze(image: UploadFile = File(...)):
    pil_image = read_upload(image)

    pipeline = models["pipeline"]
    road_gate = models["road_gate"]

    with inference_lock:
        score = road_gate.road_score(
            pil_image, models["gate_model"], models["gate_processor"]
        )
        decision = road_gate.gate_decision(score)

        if decision == "reject":
            return {
                "status": "not_road",
                "road_score": round(score, 3),
                "message": (
                    "This doesn't look like a road image. "
                    "Please upload a photo of a road surface. "
                    f"(road score {score:.2f}, minimum {ROAD_GATE_REJECT_THRESHOLD:.2f})"
                ),
            }

        result = pipeline.analyze_pil_image(pil_image)

    confirmed = result["confirmed_detections"]
    possible = result["possible_detections"]

    detections = [
        {
            "class": d["damage"],
            "confidence": d["confidence"],
            "bbox": d["bounding_box"],
            "tier": tier,
        }
        for tier, group in (("confirmed", confirmed), ("possible", possible))
        for d in group
    ]

    severity = result["severity"]

    return {
        "status": "ok",
        "gate": decision,
        "road_score": round(score, 3),
        "image": {
            "width": result["image_width"],
            "height": result["image_height"],
        },
        "severity": {
            "score": severity["score"],
            "level": severity["level"],
            "reason": severity["reason"],
        },
        "counts": {
            "confirmed": len(confirmed),
            "possible": len(possible),
            "per_class": dict(Counter(d["damage"] for d in confirmed)),
        },
        "detections": detections,
    }
