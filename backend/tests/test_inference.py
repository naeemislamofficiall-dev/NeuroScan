import io

from ml.inference import get_predictor
from PIL import Image

from app.services.inference_service import predictor


def _png(color: int) -> bytes:
    buffer = io.BytesIO()
    Image.new("L", (160, 160), color).save(buffer, format="PNG")
    return buffer.getvalue()


def test_mock_predictor_contract_and_determinism(storage_dir):
    mock = get_predictor("mock", "x", "mock-test", 0.70, str(storage_dir))
    first = mock.predict(_png(40))
    second = mock.predict(_png(40))
    assert first.predicted_class == second.predicted_class
    assert first.scores == second.scores
    assert abs(sum(first.scores.values()) - 1.0) < 0.01
    assert first.model_version == "mock-test"
    assert first.heatmap_path and (storage_dir / first.heatmap_path).is_file()
    if first.predicted_class == "no_tumor":
        assert first.detection == "no_tumor_suspected"
    else:
        assert first.detection == "tumor_suspected"


def test_low_confidence_follows_threshold(storage_dir):
    strict = get_predictor("mock", "x", "v", 0.99, str(storage_dir)).predict(_png(90))
    lenient = get_predictor("mock", "x", "v", 0.01, str(storage_dir)).predict(_png(90))
    assert strict.is_low_confidence is True
    assert lenient.is_low_confidence is False


def test_service_uses_mock_backend_from_env(storage_dir):
    predictor.cache_clear()
    result = predictor().predict(_png(10))
    assert result.model_version == "mock-0.0.1"
