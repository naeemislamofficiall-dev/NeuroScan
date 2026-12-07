"""Export the trained model to ONNX (classifier_v1.onnx). Never load unknown .pkl files.

TODO: torch.onnx.export, then check the ONNX output matches the PyTorch output.
"""


def export_onnx(checkpoint_path: str, output_path: str) -> None:
    raise NotImplementedError
