"""Grad-CAM heatmap, shown as "AI attention heatmap". It is not a segmentation mask.

TODO: compute the heatmap on the last conv layer and write the overlay image for inference.
"""

import numpy as np


def compute_gradcam(model: object, image: np.ndarray, class_index: int) -> np.ndarray:
    raise NotImplementedError
