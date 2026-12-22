from pathlib import Path
import sys

# Add project root to Python path
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from PIL import Image, ImageOps
from ultralytics import YOLO
from severity.severity import calculate_severity, MIN_CONFIDENCE
from inference.config import MODEL_PATH


# --------------------------------------------------
# PATHS
# --------------------------------------------------

# MODEL_PATH (inference/config.py) points to YOLO11s v2.
# Verified RDD test result (3,157 images, 3,669 instances):
# mAP50 0.529, mAP50-95 0.245.


# --------------------------------------------------
# SETTINGS
# --------------------------------------------------

# Collect low-confidence predictions as possible damage.
# Severity.py will decide which detections are reliable.
CONFIDENCE_THRESHOLD = 0.10

# Confidence considered reliable/confirmed. Shared with severity.py
# (single source of truth) so the UI and the score always agree.
SEVERITY_CONFIDENCE_THRESHOLD = MIN_CONFIDENCE

# Must match the image size used during training.
IMAGE_SIZE = 640

# IoU threshold for YOLO's non-maximum suppression.
NMS_IOU_THRESHOLD = 0.5

# A possible detection overlapping a confirmed one by more than this IoU
# is treated as a duplicate and dropped.
POSSIBLE_DUPLICATE_IOU = 0.5


def box_iou(a, b):
    """Intersection over union of two [x1, y1, x2, y2] boxes."""
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    intersection = max(0, ix2 - ix1) * max(0, iy2 - iy1)
    area_a = max(0, a[2] - a[0]) * max(0, a[3] - a[1])
    area_b = max(0, b[2] - b[0]) * max(0, b[3] - b[1])
    union = area_a + area_b - intersection
    return intersection / union if union > 0 else 0.0


def load_image(image_path):
    """Open an image upright (applies EXIF rotation from phone photos)."""
    with Image.open(image_path) as image:
        return ImageOps.exif_transpose(image).convert("RGB")


# --------------------------------------------------
# LOAD MODEL
# --------------------------------------------------

model = YOLO(str(MODEL_PATH))


# --------------------------------------------------
# MAIN PIPELINE
# --------------------------------------------------

def analyze_image(image_path):
    """
    Run complete RoadVision analysis on one image.

    Returns:
        {
            "image": image_path,
            "detections": [...],
            "confirmed_detections": [...],
            "possible_detections": [...],
            "severity": {...}
        }
    """

    image_path = Path(image_path)

    if not image_path.exists():
        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    # Run on the upright PIL image so YOLO, the drawn boxes and the
    # severity image size all use the same orientation.
    result = analyze_pil_image(load_image(image_path))
    result["image"] = str(image_path)
    return result


def analyze_pil_image(image):
    """
    Run complete RoadVision analysis on an upright RGB PIL image
    (already EXIF-transposed, e.g. by load_image).

    Returns the same dict as analyze_image, with "image" set to None.
    """

    # ----------------------------------------------
    # Run YOLO
    # ----------------------------------------------

    image_width, image_height = image.size

    results = model.predict(
        source=image,
        conf=CONFIDENCE_THRESHOLD,
        imgsz=IMAGE_SIZE,
        # Merge overlapping boxes even when they have different classes,
        # so one damage region is not reported twice.
        agnostic_nms=True,
        # NMS IoU (Ultralytics default 0.7). 0.5 suppresses more of the
        # near-duplicate boxes this model produces around one pothole.
        iou=NMS_IOU_THRESHOLD,
        verbose=False
    )

    result = results[0]

    # ----------------------------------------------
    # Extract detections
    # ----------------------------------------------

    detections = []

    for box in result.boxes:

        class_id = int(box.cls[0])
        confidence = float(box.conf[0])

        x1, y1, x2, y2 = box.xyxy[0].tolist()

        damage = model.names[class_id]

        detections.append({
            "class_id": class_id,
            "damage": damage,
            "confidence": round(confidence, 3),
            "bounding_box": [
                round(x1, 2),
                round(y1, 2),
                round(x2, 2),
                round(y2, 2)
            ]
        })

    # ----------------------------------------------
    # Separate confirmed and possible detections
    # ----------------------------------------------

    confirmed_detections = [
        detection
        for detection in detections
        if detection["confidence"]
        >= SEVERITY_CONFIDENCE_THRESHOLD
    ]

    # A "possible" box that mostly overlaps a confirmed one is a weaker
    # duplicate of damage already reported, so it is dropped.
    possible_detections = [
        detection
        for detection in detections
        if detection["confidence"]
        < SEVERITY_CONFIDENCE_THRESHOLD
        and not any(
            box_iou(detection["bounding_box"], confirmed["bounding_box"])
            > POSSIBLE_DUPLICATE_IOU
            for confirmed in confirmed_detections
        )
    ]

    # Keep the full list consistent with the two tiers (confidence order).
    kept = {id(d) for d in confirmed_detections + possible_detections}
    detections = [
        detection
        for detection in detections
        if id(detection) in kept
    ]

    # ----------------------------------------------
    # Calculate severity
    # ----------------------------------------------

    severity = calculate_severity(
    detections=confirmed_detections,
    image_width=image_width,
    image_height=image_height
    )

    # ----------------------------------------------
    # Final result
    # ----------------------------------------------

    return {
        "image": None,
        "image_width": image_width,
        "image_height": image_height,
        "detections": detections,
        "confirmed_detections": confirmed_detections,
        "possible_detections": possible_detections,
        "severity": severity
    }


# --------------------------------------------------
# TEST
# --------------------------------------------------

if __name__ == "__main__":

    test_image = (
        BASE_DIR
        / "test_images"
        / "road1.jpg"
    )

    print("Running RoadVision pipeline...")
    print("Image:", test_image)

    result = analyze_image(test_image)

    print("\n==============================")
    print("ROADVISION RESULT")
    print("==============================")

    print("\nALL DETECTIONS:")

    for i, detection in enumerate(
        result["detections"],
        start=1
    ):

        print(
            f"{i}. "
            f"{detection['damage']} "
            f"({detection['confidence']})"
        )

    print("\nCONFIRMED DAMAGE:")

    for detection in result["confirmed_detections"]:

        print(
            f"- {detection['damage']} "
            f"({detection['confidence']})"
        )

    print("\nPOSSIBLE DAMAGE:")

    for detection in result["possible_detections"]:

        print(
            f"- {detection['damage']} "
            f"({detection['confidence']})"
        )

    print("\nSeverity:")
    print(
        "Score:",
        result["severity"]["score"]
    )

    print(
        "Level:",
        result["severity"]["level"]
    )

    print(
        "Reason:",
        result["severity"]["reason"]
    )