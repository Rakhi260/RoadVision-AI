"""
Train YOLO11s on prepared_dataset/road_damage_v2 (RDD2022 + SVRDD) on the local GPU.

Run with the GPU training environment (not the app's .venv):
    .venv-train\\Scripts\\python.exe training\\train_yolo11s.py            # start
    .venv-train\\Scripts\\python.exe training\\train_yolo11s.py --resume   # continue after a stop

Output: runs/road_damage_yolo11s_v2/weights/best.pt
"""

from pathlib import Path
import sys

from ultralytics import YOLO

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "prepared_dataset" / "road_damage_v2" / "data.yaml"
PROJECT = ROOT / "runs"
NAME = "road_damage_yolo11s_v2"


def main():
    last = PROJECT / NAME / "weights" / "last.pt"

    if "--resume" in sys.argv:
        if not last.exists():
            sys.exit(f"Nothing to resume: {last} not found")
        YOLO(str(last)).train(resume=True)
        return

    model = YOLO("yolo11s.pt")  # COCO-pretrained starting point
    model.train(
        data=str(DATA),
        epochs=80,
        patience=20,          # stop early if val mAP stalls for 20 epochs
        imgsz=640,            # dataset images are 600-1024 px
        batch=16,             # fits a 6 GB RTX 3050 with AMP
        device=0,
        workers=2,
        cos_lr=True,
        close_mosaic=10,
        seed=0,
        deterministic=False,  # faster on GPU
        save_period=5,        # extra checkpoint every 5 epochs
        project=str(PROJECT),
        name=NAME,
        exist_ok=False,
        plots=True,
    )


if __name__ == "__main__":  # required on Windows when workers > 0
    main()
