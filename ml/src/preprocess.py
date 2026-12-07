"""Preprocessing shared by training AND inference. Never fork this logic.

Pipeline: grayscale -> resize 224 -> denoise -> CLAHE -> normalize.
TODO: pick the denoise method (median vs gaussian) from the baseline experiments.
"""

import cv2
import numpy as np

IMAGE_SIZE = 224
DENOISE_KERNEL = 3
CLAHE_CLIP_LIMIT = 2.0
CLAHE_TILE_GRID = (8, 8)
PIXEL_MAX = 255.0
# TODO: replace with mean/std computed on the training set.
NORM_MEAN = 0.5
NORM_STD = 0.5
CHANNELS = 3


def preprocess_gray(gray: np.ndarray) -> np.ndarray:
    """uint8 grayscale image -> float32 array of shape (3, 224, 224)."""
    resized = cv2.resize(gray, (IMAGE_SIZE, IMAGE_SIZE), interpolation=cv2.INTER_AREA)
    denoised = cv2.medianBlur(resized, DENOISE_KERNEL)
    clahe = cv2.createCLAHE(clipLimit=CLAHE_CLIP_LIMIT, tileGridSize=CLAHE_TILE_GRID)
    enhanced = clahe.apply(denoised)
    scaled = (enhanced.astype(np.float32) / PIXEL_MAX - NORM_MEAN) / NORM_STD
    return np.repeat(scaled[np.newaxis, ...], CHANNELS, axis=0)


def preprocess_bytes(image_bytes: bytes) -> np.ndarray:
    buffer = np.frombuffer(image_bytes, dtype=np.uint8)
    gray = cv2.imdecode(buffer, cv2.IMREAD_GRAYSCALE)
    if gray is None:
        raise ValueError("not a decodable image")
    return preprocess_gray(gray)
