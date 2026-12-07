# ml

- `src/` training code (preprocess is shared with inference)
- `inference/` production code, imported by the backend. `PREDICTOR_BACKEND=mock|onnx`
- `models/` weights, gitignored. Put `classifier_v1.onnx` here
- `reports/` metrics and confusion matrices
- `notebooks/` EDA and experiments

Data rule: public datasets only (Kaggle/Figshare). Never commit data or weights.
