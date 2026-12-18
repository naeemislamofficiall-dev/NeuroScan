# Model evaluation report

Model `classifier_v1`, trained on public data, evaluated once on a held-out test split.
Read section 7 before you trust any number here.

## 1. Model

| Item | Value |
| --- | --- |
| Model version | classifier_v1 |
| Architecture | MobileNetV2, ImageNet weights, fine-tuned (4 classes) |
| Selection | Best of 2 models by validation macro F1 (baseline CNN 0.669, MobileNetV2 0.969) |
| Training run | Google Colab, T4 GPU, `ml/notebooks/train_colab.ipynb`, 8 epochs, seed 42 |
| Training code commit | 6a1f2b7 and later on `develop` |
| ONNX file SHA-256 | `8faffcc931d32d15aa2418d976a134d95c0078d2767fd50e85bb0eb52040d657` |
| ONNX vs PyTorch max difference | 2.3e-06 |

## 2. Data

| Item | Value |
| --- | --- |
| Source | Kaggle "Brain Tumor MRI Dataset" (masoudnickparvar). License CC BY 4.0, credit the authors |
| Images found | 7200 |
| Duplicates removed (SHA-256, before the split) | 187 |
| Split train / validation / test | 4907 / 1050 / 1056 (stratified, seed 42) |
| Test set per class | glioma 269, meningioma 269, pituitary 265, no_tumor 253 |

Verify the dataset's license and credit text on its Kaggle page before any publication.

## 3. Preprocessing

Grayscale, resize 224x224, median denoise, CLAHE, normalize. Identical in training and
inference (`ml/src/preprocess.py`).

## 4. Baseline comparison (test set)

| Model | Accuracy | Macro F1 | ROC-AUC (OvR) |
| --- | --- | --- | --- |
| Simple CNN baseline | 0.705 | 0.707 | 0.919 |
| MobileNetV2 transfer learning (exported) | 0.975 | 0.975 | 0.998 |

## 5. MobileNetV2 results on the test set

| Class | Precision | Recall | F1 | Support |
| --- | --- | --- | --- | --- |
| glioma | 0.989 | 0.963 | 0.976 | 269 |
| meningioma | 0.974 | 0.959 | 0.966 | 269 |
| pituitary | 0.964 | 0.996 | 0.980 | 265 |
| no_tumor | 0.976 | 0.984 | 0.980 | 253 |

Confusion matrix (rows = true class, columns = predicted):

| True \ Predicted | glioma | meningioma | pituitary | no_tumor |
| --- | --- | --- | --- | --- |
| glioma | 259 | 6 | 0 | 4 |
| meningioma | 3 | 258 | 6 | 2 |
| pituitary | 0 | 1 | 264 | 0 |
| no_tumor | 0 | 0 | 4 | 249 |

Reading it as a screening aid: 8 of 253 images with no tumor were called "tumor suspected"
(false alarms) and 4 of 269 gliomas were called "no tumor" (missed). Both kinds of error
exist and a doctor must review every result.

## 6. Confidence and low-confidence threshold

The review threshold is `CONFIDENCE_THRESHOLD=0.70` on the model score. It is a starting
value, not a tuned one. TODO: measure on the validation set how many correct and wrong
predictions fall below it, then set it from evidence.
Scores are model scores, not calibrated probabilities. No calibration was done.

## 7. Limitations (keep this section)

- The public dataset has no patient id, so a patient-level split is impossible. Slices of
  the same patient can be in both train and test, so these numbers are probably optimistic.
- The dataset merges several public sources, and images from one source can look alike.
  The model may learn source-specific patterns instead of tumors.
- No external validation on images from a real hospital or a different scanner. Expect lower
  performance there (domain shift).
- Figures, screenshots or photos of a screen (for example a paper figure with borders and
  labels) are outside the training distribution.
- The classifier sees one 2D slice at a time. It does not see the full MRI series.
- No heatmap yet: the exported ONNX file returns scores only.
- This tool supports a doctor's decision. It does not replace professional judgment.
