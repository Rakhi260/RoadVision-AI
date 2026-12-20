"""
Road-image gate: CLIP zero-shot check that an image shows a road
before YOLO damage detection runs. CPU only.
"""

from pathlib import Path
import sys

# Add project root to Python path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import torch
from transformers import CLIPModel, CLIPProcessor

from inference.config import (
    ROAD_GATE_MODEL,
    ROAD_GATE_REJECT_THRESHOLD,
    ROAD_GATE_WARN_THRESHOLD,
)


ROAD_PROMPTS = [
    "a photo of a road",
    "a photo of an asphalt road surface",
    "a close-up photo of a cracked road",
    "a photo of a pothole on a street",
    "a dashcam photo of a road",
]

NON_ROAD_PROMPTS = [
    "a selfie",
    "a photo of a person",
    "a photo of an animal",
    "a photo of food",
    "a screenshot or document",
    "a photo of a room interior",
    "a landscape photo with no road",
    "a photo of a vehicle interior",
]

ALL_PROMPTS = ROAD_PROMPTS + NON_ROAD_PROMPTS


def load_road_gate():
    """Load CLIP model and processor on CPU (call once and reuse)."""
    model = CLIPModel.from_pretrained(ROAD_GATE_MODEL).to("cpu").eval()
    processor = CLIPProcessor.from_pretrained(ROAD_GATE_MODEL)
    return model, processor


def road_score(image, model, processor):
    """
    Return the probability (0-1) that a PIL image shows a road:
    the softmax probability summed over ROAD_PROMPTS.
    """
    inputs = processor(
        text=ALL_PROMPTS,
        images=image,
        return_tensors="pt",
        padding=True,
    )

    with torch.no_grad():
        logits = model(**inputs).logits_per_image  # shape (1, n_prompts)

    probs = logits.softmax(dim=-1)[0]
    return float(probs[: len(ROAD_PROMPTS)].sum())


def gate_decision(score):
    """Map a road_score to 'reject', 'warn' or 'pass'."""
    if score < ROAD_GATE_REJECT_THRESHOLD:
        return "reject"
    if score < ROAD_GATE_WARN_THRESHOLD:
        return "warn"
    return "pass"
