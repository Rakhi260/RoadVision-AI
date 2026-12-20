# RoadVision AI — Model Results

This page compares the previous model (**YOLO26n**) with the deployed model (**YOLO11s v2**, `model/road_damage_yolo11s_v2_best.pt`).
Every number comes from a real file or run, and each table names its source. Anything not measured is marked **not measured**.

Classes: Longitudinal Crack, Transverse Crack, Alligator Crack, Pothole.

---

## 1. Training setup

| Item | YOLO26n (previous) | YOLO11s v2 (deployed) |
|---|---|---|
| Starting weights | `yolo26n.pt` (COCO-pretrained) | `yolo11s.pt` (COCO-pretrained) |
| Training data | RDD2022 India/Japan/Czech subsets (21,041 images — the same images as the RDD2020 training set) | RDD2022 India/Japan/Czech subsets (21,041 images — the same images as the RDD2020 training set; same split) + SVRDD (8,000 Baidu street-view images, Beijing; split by district) |
| Train images | 14,728 | 20,728 (RDD 14,728 + SVRDD 6,000) |
| Val images | 3,156 (RDD) | 4,156 (RDD 3,156 + SVRDD 1,000) |
| Epochs configured / run | 50 / 50 (`patience: 10` never triggered) | 80 / 78 (stopped early by `patience: 20`) |
| Best epoch | 43 | 58 |
| Batch | 8 | 16 |
| Image size | 640 | 640 |
| Optimizer / LR schedule | MuSGD, lr0 0.01, linear decay | MuSGD, lr0 0.01, cosine (`cos_lr: true`) |
| GPU | NVIDIA RTX 5080 (16 GB) | NVIDIA RTX 3050 Laptop (6 GB) |
| Training time | 3.757 h | 11.66 h of recorded epoch time (41,970 s)¹ |
| Best-epoch val metrics² | mAP50 0.491, mAP50-95 0.220 (RDD val) | mAP50 0.558, mAP50-95 0.277 (RDD + SVRDD val) |

¹ The YOLO11s v2 run was resumed after epoch 9. `results.csv` records 5,638 s for epochs 1–9 and 36,332 s for epochs 10–78; the table gives their sum. Wall-clock time including the break: **not measured**.
² The two validation sets differ (v2 adds SVRDD), so these two rows are **not** directly comparable. Use the test-set table in section 2.

The GPUs differ (RTX 5080 vs RTX 3050 6 GB), so the training times are not a like-for-like speed comparison.

Sources:
- YOLO26n: `notebook/RoadVisionRakhi.ipynb` cell 13 (training output: 50 epochs in 3.757 h, batch 8, RTX 5080, best val at epoch 43); cell 7 (split sizes 14,728 / 3,156 / 3,157); and the checkpoint `model/road_damage_yolo26n_best.pt` `train_args` (optimizer, lr0, `cos_lr`, patience).
- YOLO11s v2: `runs/road_damage_yolo11s_v2/args.yaml`, `results.csv`, and the checkpoint's `train_metrics`. Best fitness 0.2765 matches epoch 58.
- Image counts: Ultralytics label caches (`prepared_dataset/road_damage_v2/labels/*.cache`).

---

## 2. Before / after — same RDD test set

RDD held-out test split: **3,157 images, 3,669 instances**. Both models were scored with the standard Ultralytics `val` at default settings. The change column is YOLO11s v2 minus YOLO26n.

| Class | Instances | P (26n → 11s v2) | R (26n → 11s v2) | mAP50 (26n → 11s v2) | mAP50-95 (26n → 11s v2) |
|---|---|---|---|---|---|
| **All** | 3,669 | 0.563 → 0.568 (**+0.005**) | 0.475 → 0.509 (**+0.034**) | 0.493 → **0.529** (**+0.036**) | 0.223 → **0.245** (**+0.022**) |
| Longitudinal Crack | 946 | 0.519 → 0.496 (−0.023) | 0.385 → 0.416 (+0.031) | 0.408 → 0.434 (+0.026) | 0.173 → 0.192 (+0.019) |
| Transverse Crack | 697 | 0.515 → 0.517 (+0.002) | 0.449 → 0.479 (+0.030) | 0.436 → 0.484 (+0.048) | 0.173 → 0.193 (+0.020) |
| Alligator Crack | 1,238 | 0.650 → 0.685 (+0.035) | 0.652 → 0.688 (+0.036) | 0.684 → 0.723 (+0.039) | 0.357 → 0.382 (+0.025) |
| Pothole | 788 | 0.567 → 0.572 (+0.005) | 0.415 → 0.451 (+0.036) | 0.442 → 0.474 (+0.032) | 0.189 → 0.212 (+0.023) |

mAP50 and recall improve for every class. Precision drops only for Longitudinal Crack (−0.023).

Sources:
- YOLO26n: `notebook/RoadVisionRakhi.ipynb` cell 16 (0-based index; the 17th cell, execution count 24): `best_model.val(split="test", imgsz=640, batch=8)` on the RTX 5080.
- YOLO11s v2: `yolo detect val model=model/road_damage_yolo11s_v2_best.pt data=prepared_dataset/road_damage_v2/data_test_rdd.yaml split=test workers=0 batch=16`, RTX 3050. Output: `runs/detect/test_rdd_eval`.

---

## 3. SVRDD test results (YOLO11s v2)

SVRDD test split = the Dongcheng district, which is not used in training or validation. **1,000 images, 1,261 instances.**

| Class | Images | Instances | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|---|
| **All** | 1,000 | 1,261 | 0.576 | 0.587 | **0.567** | **0.282** |
| Longitudinal Crack | 538 | 731 | 0.652 | 0.720 | 0.709 | 0.432 |
| Transverse Crack | 315 | 415 | 0.611 | 0.545 | 0.547 | 0.263 |
| Alligator Crack | 87 | 95 | 0.613 | 0.684 | 0.671 | 0.288 |
| Pothole | 18 | 20 | 0.431 | 0.400 | 0.342 | 0.146 |

The split has only 20 Pothole and 95 Alligator Crack instances, so those two rows are statistically weak.
YOLO26n on SVRDD: **not measured**. That model was never trained on SVRDD.

Source: `yolo detect val model=model/road_damage_yolo11s_v2_best.pt data=prepared_dataset/road_damage_v2/data_test_svrdd.yaml split=test workers=0 batch=16 name=test_svrdd`, RTX 3050. Output: `runs/detect/test_svrdd-2`.

---

## 4. CPU inference speed

Test conditions:
- Machine: Intel Core i7-13620H laptop CPU (10 torch threads).
- Software: torch 2.14.1+cpu, Ultralytics 8.4.185. This is the app's `.venv` environment.
- Settings match the app: `imgsz=640`, `conf=0.10`, `agnostic_nms=True`, `device=cpu`.
- Images: the 5 `test_images/*.jpg`. Each was run once as a warm-up, then all 5 were run 4 times (20 timed runs per row).
- "Wall time" is the whole `predict()` call, as seen by the caller.

| Stage | Preprocess | Inference | Postprocess | Wall time / image | ≈ Images/s |
|---|---|---|---|---|---|
| YOLO26n (previous) | 2.1 ms | 38.2 ms | 0.8 ms | 43.9 ms | 22.8 |
| YOLO11s v2 (deployed) | 2.0 ms | 89.0 ms | 0.7 ms | 95.6 ms | 10.5 |
| CLIP road gate (ViT-B/32) | – | – | – | 125.2 ms | 8.0 |
| **App total per image**³ | – | – | – | **250.1 ms** | **4.0** |

³ "App total" is what one **Run Detection** click does, excluding Streamlit page rendering: load image, CLIP gate, then `analyze_image()`, which reloads the image, runs YOLO11s v2 and computes severity. That's roughly 125 ms for CLIP, 96 ms for YOLO and the rest for image loading.
The first click after the server starts also loads both models. That one-time load time is **not measured**.

YOLO11s v2 takes about 2.2× as long per image as YOLO26n. In exchange it gains +0.036 mAP50 on the RDD test set (section 2).

Source: benchmark run on this machine on 2026-12-20.

---

## 5. Known weaknesses

- **Heavily deteriorated road surfaces.** In manual testing, a photo of badly broken asphalt produced only one low-confidence Pothole detection. The model was trained on discrete cracks and potholes, not on surfaces that have broken up completely, so it can under-report the worst roads. That sample image is not in the repository, and this weakness has **not been measured** on a test set.
- **mAP50 below 0.5 for three of four classes on the RDD test set:**
  - Transverse Crack: 0.484
  - Pothole: 0.474
  - Longitudinal Crack: 0.434
  - Only Alligator Crack (0.723) is above 0.5.
  - On SVRDD, Pothole is the weakest class (0.342), but with only 20 instances.
- **Road-image gate warning band is untested on real images.** The band is 0.40 ≤ road_score < 0.60. Results from `scripts/test_road_gate.py`:
  - The 5 road images scored 0.829–0.999.
  - The 5 local non-road images scored 0.000–0.003.
  - No real image has landed in the warning band yet. Only the warning banner's display was tested, using a forced score.
- **Severity bands** (Low < 2.5, Moderate 2.5–5.0, Severe ≥ 5.0) are hand-set, not calibrated against expert road ratings: **not measured**.

---

## 6. Hardware note

YOLO26n was trained on an **NVIDIA RTX 5080 (16 GB)**. YOLO11s v2 was trained on an **NVIDIA RTX 3050 Laptop GPU (6 GB)**. The GPU speed lines in the Ultralytics logs reflect these different GPUs:
- YOLO26n: 1.1 ms inference on the RTX 5080 (notebook cell 16).
- YOLO11s v2: 14.4 ms inference on the RTX 3050.

The CPU figures in section 4 were all measured on the same machine, so they are the fair speed comparison.
