"""
Run the CLIP road-image gate on test_images/ (road) and
test_images/non_road/ (non-road) and print road_score per image.

Usage:  python scripts/test_road_gate.py
"""

from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from inference.config import (
    ROAD_GATE_REJECT_THRESHOLD,
    ROAD_GATE_WARN_THRESHOLD,
)
from PIL import Image, ImageOps

from inference.road_gate import load_road_gate, road_score, gate_decision


def load_image(image_path):
    """Open an image upright (same as inference.pipeline.load_image,
    without importing the pipeline, which loads the YOLO model)."""
    with Image.open(image_path) as image:
        return ImageOps.exif_transpose(image).convert("RGB")


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}

GROUPS = [
    ("road", BASE_DIR / "test_images"),
    ("non_road", BASE_DIR / "test_images" / "non_road"),
]


def list_images(folder):
    if not folder.is_dir():
        return []
    return sorted(
        p for p in folder.iterdir()
        if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
    )


def main():
    model, processor = load_road_gate()

    print(
        f"Thresholds: reject < {ROAD_GATE_REJECT_THRESHOLD:.2f}, "
        f"warn < {ROAD_GATE_WARN_THRESHOLD:.2f}\n"
    )
    print(f"{'group':<9} {'image':<24} {'road_score':>10}  {'decision':<8}  flag")
    print("-" * 64)

    problems = []

    for group, folder in GROUPS:
        if not folder.is_dir():
            # test_images/non_road/ is git-ignored, so a fresh clone won't have it.
            print(
                f"[skip] {group}: folder not found ({folder.relative_to(BASE_DIR)}). "
                "Add some images there to test this group."
            )
            continue

        for image_path in list_images(folder):
            score = road_score(load_image(image_path), model, processor)
            decision = gate_decision(score)

            # Road images should pass cleanly; non-road images should be rejected.
            if group == "road":
                bad = score < ROAD_GATE_WARN_THRESHOLD
            else:
                bad = score > ROAD_GATE_REJECT_THRESHOLD

            flag = "<-- check" if bad else ""
            if bad:
                problems.append((group, image_path.name, score))

            print(f"{group:<9} {image_path.name:<24} {score:>10.3f}  {decision:<8}  {flag}")

    print()
    if problems:
        print(f"{len(problems)} image(s) outside the expected range:")
        for group, name, score in problems:
            print(f"  {group}: {name} ({score:.3f})")
    else:
        print("All images fall in the expected range.")


if __name__ == "__main__":
    main()
