"""PDF report generation (ReportLab)."""

NOT_REVIEWED_WATERMARK = "NOT REVIEWED BY DOCTOR"


def build_report_pdf(scan_id: str, is_reviewed: bool) -> bytes:
    """Build a one page A4 report.

    TODO: header, patient info, original and overlay images, AI result, low-confidence
    warning, doctor review, fixed disclaimer, footer with model version and page number.
    When is_reviewed is False, stamp NOT_REVIEWED_WATERMARK in large red letters.
    """
    raise NotImplementedError
