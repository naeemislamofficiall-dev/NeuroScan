# Model evaluation report (template)

Fill this in from held-out test results only. Do not promise any number that is not in a
table below. The test set is locked and evaluated once.

## 1. Model

| Item | Value |
| --- | --- |
| Model version | |
| Architecture | |
| Training date | |
| Training code commit | |
| ONNX file hash (SHA-256) | |

## 2. Data

| Item | Value |
| --- | --- |
| Source datasets (public only) | |
| Images before / after duplicate removal | |
| Split (train / validation / test) | |
| Random seed | 42 |
| Class counts per split | |

## 3. Preprocessing

Resize 224x224, denoise, CLAHE, normalize. Identical in training and inference
(`ml/src/preprocess.py`).

## 4. Baseline comparison

| Model | Accuracy | Macro F1 | Notes |
| --- | --- | --- | --- |
| Simple CNN baseline | | | |
| Transfer learning model | | | |

## 5. Test set results

Per class: glioma, meningioma, pituitary, no_tumor.

| Class | Precision | Recall | F1 | Support |
| --- | --- | --- | --- | --- |

ROC-AUC (one vs rest): 

Confusion matrix: link to `ml/reports/`.

## 6. Confidence and low-confidence threshold

Threshold value, how it was chosen, and the share of test images flagged.
Scores are model scores, not calibrated probabilities, unless calibration is shown here.

## 7. Limitations (keep this section)

- The public datasets have no patient id, so a patient-level split is not possible and
  leakage may exist.
- A model trained on public data may perform worse on real hospital MRI (domain shift).
- The Grad-CAM heatmap shows where the model looked. It is not a tumor boundary.
- This tool supports a doctor's decision. It does not replace professional judgment.
