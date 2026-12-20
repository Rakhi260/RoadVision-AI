# How strongly damage size (share of the image covered) raises the score.
AREA_FACTOR = 8

# Severity weights for each damage type
DAMAGE_WEIGHTS = {
    "Longitudinal Crack": 2,
    "Transverse Crack": 2,
    "Alligator Crack": 3,
    "Pothole": 3,
}

# Minimum confidence considered reliable ("Confirmed") for severity calculation.
# This is the single source of truth: pipeline.py and app.py import it.
# Lowered 0.25 → 0.20 because real damage frequently scores 0.20–0.25.
MIN_CONFIDENCE = 0.20


def calculate_severity(detections, image_width, image_height):
    """
    Calculate road damage severity from YOLO detections.

    Each detection should contain:
        - damage
        - confidence
        - bounding_box [x1, y1, x2, y2]
    """

    if not detections:
        return {
            "score": 0,
            "level": "No Damage",
            "reason": "No road damage detected."
        }

    image_area = image_width * image_height

    total_score = 0
    valid_detections = []

    for detection in detections:

        damage = detection["damage"]
        confidence = detection["confidence"]
        x1, y1, x2, y2 = detection["bounding_box"]

        # Ignore low-confidence detections
        if confidence < MIN_CONFIDENCE:
            continue

        # Bounding-box area
        box_area = max(0, x2 - x1) * max(0, y2 - y1)

        # Percentage of image occupied by detected damage
        area_ratio = box_area / image_area

        # Damage-type weight
        weight = DAMAGE_WEIGHTS.get(damage, 1)

        # Contribution of this detection.
        # Size is the main driver: a pothole covering 12% of the image is
        # ~2x the score of a tiny one (previous formula capped this at
        # 1.12x, so one large pothole could never reach "Severe").
        # Confidence only scales 0.7–1.0, because the detection has already
        # passed MIN_CONFIDENCE and this model under-reports confidence.
        detection_score = (
            weight
            * (1 + AREA_FACTOR * area_ratio)
            * (0.7 + 0.3 * confidence)
        )

        total_score += detection_score
        valid_detections.append(detection)

    # No reliable detections
    if not valid_detections:
        return {
            "score": 0,
            "level": "No Damage",
            "reason": "No reliable road damage detected."
        }

    # Limit score to 10
    severity_score = min(total_score, 10)

    # Convert score into severity category:
    #   Low < 2.5, Moderate 2.5–5.0, Severe >= 5.0
    # The smallest possible single-detection score is 1.52 (crack, weight 2,
    # tiny box, confidence 0.20), so Low must start above that to be reachable.
    if severity_score < 2.5:
        level = "Low"
    elif severity_score < 5.0:
        level = "Moderate"
    else:
        level = "Severe"

    # Count damage types
    damage_counts = {}

    for detection in valid_detections:
        damage = detection["damage"]
        damage_counts[damage] = damage_counts.get(damage, 0) + 1

    damage_summary = ", ".join(
        f"{count} {damage}"
        for damage, count in damage_counts.items()
    )

    return {
        "score": round(severity_score, 2),
        "level": level,
        "reason": f"{damage_summary} detected.",
        "damage_count": len(valid_detections)
    }


def calculate_road_condition_score(severity):
    """
    Return a 0-100 road condition score (100 = perfect road).

    Derived from the 0-10 severity score returned by calculate_severity(),
    so a single low-confidence detection can no longer push a road to
    "Poor"/"Critical" on its own.
    """

    if isinstance(severity, dict):
        score = float(severity.get("score", 0.0))
    else:
        score = float(severity or 0.0)

    score = max(0.0, min(10.0, score))

    return round(100.0 - score * 10.0, 1)


def get_road_condition(score):
    """Convert a 0-100 condition score into a label."""

    if score >= 90:
        return "Excellent"
    if score >= 75:
        return "Good"
    if score >= 55:
        return "Fair"
    if score >= 35:
        return "Poor"
    return "Critical"
