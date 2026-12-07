# ml

- `src/` training code. `preprocess.py` is shared with inference, never fork it
- `inference/` production code, imported by the backend. `PREDICTOR_BACKEND=mock|onnx`
- `models/` weights, gitignored. Put `classifier_v1.onnx` here
- `reports/` metrics and confusion matrices
- `notebooks/train_colab.ipynb` one-click training on Colab (free GPU)

## Train a real model (no GPU needed on your PC)

1. Push the repo, open `ml/notebooks/train_colab.ipynb` in Google Colab (File > Open notebook > GitHub).
2. Runtime > Change runtime type > T4 GPU. Run the cells top to bottom.
3. Download `neuroscan_model.zip`. Copy `classifier_v1.onnx` into `ml/models/`.
4. In `.env` set `PREDICTOR_BACKEND=onnx`, `MODEL_PATH=/app/ml/models/classifier_v1.onnx`
   and `MODEL_VERSION=classifier_v1`, then restart the backend.
5. Copy the test metrics into `docs/evaluation-report.md`.

Smoke test of the whole pipeline on synthetic images (needs torch):
`PYTHONPATH=. pytest ml/tests`

## Rules

- Public datasets only. Never commit data or weights.
- Duplicates are removed by hash before the split. Seed is fixed (42). The test set is
  evaluated once, at the end.
- The public datasets have no patient id, so patient-level splits are impossible and the test
  score can be optimistic. A model trained on them may do worse on real hospital MRI.
- Accuracy numbers are only valid as held-out test results.
