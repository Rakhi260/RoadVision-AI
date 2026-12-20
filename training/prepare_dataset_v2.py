"""
Build prepared_dataset/road_damage_v2 =
RDD2022 India/Japan/Czech subsets (21,041 images — the same images as the RDD2020
training set) + SVRDD (8,000 Baidu street-view images, Beijing).

- RDD2022 keeps its existing train/val/test split (prepared_dataset/road_damage).
- SVRDD is split BY DISTRICT so near-identical neighbouring street-view frames
  never land in both train and test:
      train: Chaoyang, Fengtai, Haidian   (6000 images)
      val:   Xicheng                      (1000 images)
      test:  Dongcheng                    (1000 images)
- SVRDD classes 0-3 map 1:1 onto ours; 4 (manhole), 5/6 (sealed/patched cracks)
  are dropped (images with only those become background images).
- Exact duplicate images (same bytes) are skipped.
- Images are hard-linked when possible (no extra disk space), copied otherwise.
- Writes data.yaml plus per-source test lists so each source can be scored alone.

Usage:  python training/prepare_dataset_v2.py
"""

from pathlib import Path
import hashlib
import os
import shutil

ROOT = Path(__file__).resolve().parent.parent
RDD = ROOT / "prepared_dataset" / "road_damage"
SVRDD = ROOT / "extra_data" / "svrdd" / "SVRDD_YOLO"
OUT = ROOT / "prepared_dataset" / "road_damage_v2"

NAMES = ["Longitudinal Crack", "Transverse Crack", "Alligator Crack", "Pothole"]
SVRDD_CLASS_MAP = {"0": "0", "1": "1", "2": "2", "3": "3"}  # 4, 5, 6 dropped
SVRDD_SPLITS = {
    "train": ["Chaoyang", "Fengtai", "Haidian"],
    "val": ["Xicheng"],
    "test": ["Dongcheng"],
}


def link_or_copy(src, dst):
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def file_hash(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    for split in ["train", "val", "test"]:
        (OUT / "images" / split).mkdir(parents=True)
        (OUT / "labels" / split).mkdir(parents=True)

    seen = set()
    stats = {}
    lists = {"test_rdd": [], "test_svrdd": []}

    def add(src_img, label_lines, split, name, source):
        digest = file_hash(src_img)
        key = (source, split)
        s = stats.setdefault(key, {"images": 0, "dupes": 0, "boxes": [0, 0, 0, 0], "background": 0})
        if digest in seen:
            s["dupes"] += 1
            return
        seen.add(digest)
        dst = OUT / "images" / split / name
        link_or_copy(src_img, dst)
        (OUT / "labels" / split / (Path(name).stem + ".txt")).write_text(
            "\n".join(label_lines) + ("\n" if label_lines else ""), encoding="utf-8")
        s["images"] += 1
        if not label_lines:
            s["background"] += 1
        for line in label_lines:
            s["boxes"][int(line.split()[0])] += 1
        if split == "test":
            lists["test_" + source].append(str(dst))

    # RDD2022: existing split, labels unchanged
    for split in ["train", "val", "test"]:
        for img in sorted((RDD / "images" / split).glob("*.jpg")):
            lab = RDD / "labels" / split / (img.stem + ".txt")
            lines = [l.strip() for l in lab.read_text(encoding="utf-8").splitlines() if l.strip()] if lab.exists() else []
            add(img, lines, split, img.name, "rdd")

    # SVRDD: split by district, remap classes
    for split, districts in SVRDD_SPLITS.items():
        for district in districts:
            for img in sorted((SVRDD / district / "images").glob("*.jpg")):
                lab = SVRDD / district / "labels" / (img.stem + ".txt")
                lines = []
                if lab.exists():
                    for row in lab.read_text(encoding="utf-8").splitlines():
                        parts = row.split()
                        if len(parts) == 5 and parts[0] in SVRDD_CLASS_MAP:
                            lines.append(" ".join([SVRDD_CLASS_MAP[parts[0]]] + parts[1:]))
                add(img, lines, split, f"SVRDD_{district}_{img.name}", "svrdd")

    names_yaml = "\n".join(f"  {i}: {n}" for i, n in enumerate(NAMES))
    (OUT / "data.yaml").write_text(
        f'path: "{OUT.as_posix()}"\ntrain: images/train\nval: images/val\ntest: images/test\n\nnames:\n{names_yaml}\n',
        encoding="utf-8")
    for key, paths in lists.items():
        (OUT / f"{key}.txt").write_text("\n".join(paths) + "\n", encoding="utf-8")
        (OUT / f"data_{key}.yaml").write_text(
            f'path: "{OUT.as_posix()}"\ntrain: images/train\nval: {key}.txt\ntest: {key}.txt\n\nnames:\n{names_yaml}\n',
            encoding="utf-8")

    print(f"{'source':6} {'split':5} {'images':>7} {'backgr':>7} {'dupes':>6}  " + "  ".join(f"{n[:12]:>12}" for n in NAMES))
    total = [0, 0, 0, 0]
    for (source, split), s in sorted(stats.items()):
        total = [a + b for a, b in zip(total, s["boxes"])]
        print(f"{source:6} {split:5} {s['images']:7} {s['background']:7} {s['dupes']:6}  " + "  ".join(f"{b:12}" for b in s["boxes"]))
    print("TOTAL boxes per class:", dict(zip(NAMES, total)))
    print("Written to", OUT)


if __name__ == "__main__":
    main()
