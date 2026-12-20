from pathlib import Path

# Single source of truth for the deployed model weights.
# Kept in its own module so importing it never loads the model.
BASE_DIR = Path(__file__).resolve().parent.parent

# YOLO11s v2, verified on the RDD test split (3,157 images, 3,669 instances):
# mAP50 0.529, mAP50-95 0.245.
MODEL_PATH = BASE_DIR / "model" / "road_damage_yolo11s_v2_best.pt"

# Road-image gate (CLIP zero-shot, inference/road_gate.py).
# road_score = summed probability of the road prompts.
#   road_score <  ROAD_GATE_REJECT_THRESHOLD -> not a road, detection skipped
#   road_score <  ROAD_GATE_WARN_THRESHOLD   -> detection runs, with a warning
ROAD_GATE_MODEL = "openai/clip-vit-base-patch32"
ROAD_GATE_REJECT_THRESHOLD = 0.40
ROAD_GATE_WARN_THRESHOLD = 0.60
