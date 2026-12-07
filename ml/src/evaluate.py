"""Evaluation on the locked test set. Run it once, at the end.

TODO: per-class precision, recall, F1, confusion matrix, ROC-AUC. Write results to
ml/reports/ and copy the numbers into docs/evaluation-report.md. Do not promise any number
that is not a held-out test result.
"""


def evaluate(model_path: str, test_list_path: str, report_dir: str) -> dict[str, float]:
    raise NotImplementedError
