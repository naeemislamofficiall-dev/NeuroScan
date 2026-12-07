"""Shared enums. Stored as short strings, never as native DB enums."""

from enum import StrEnum


class Role(StrEnum):
    ADMIN = "admin"
    TECHNICIAN = "technician"
    RADIOLOGIST = "radiologist"


class Gender(StrEnum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


class MriSequence(StrEnum):
    T1 = "t1"
    T1C = "t1c"
    T2 = "t2"
    FLAIR = "flair"
    UNKNOWN = "unknown"


class ScanPlane(StrEnum):
    AXIAL = "axial"
    SAGITTAL = "sagittal"
    CORONAL = "coronal"
    UNKNOWN = "unknown"


class ScanStatus(StrEnum):
    PROCESSING = "processing"
    PENDING_REVIEW = "pending_review"
    REVIEWED = "reviewed"
    FAILED = "failed"


class Detection(StrEnum):
    TUMOR_SUSPECTED = "tumor_suspected"
    NO_TUMOR_SUSPECTED = "no_tumor_suspected"


class PredictedClass(StrEnum):
    GLIOMA = "glioma"
    MENINGIOMA = "meningioma"
    PITUITARY = "pituitary"
    NO_TUMOR = "no_tumor"


class ReviewDecision(StrEnum):
    AGREE = "agree"
    DISAGREE = "disagree"
    NEEDS_FURTHER_TESTS = "needs_further_tests"


class AuditAction(StrEnum):
    LOGIN = "login"
    LOGIN_FAILED = "login_failed"
    LOGIN_LOCKED = "login_locked"
    LOGOUT = "logout"
    PASSWORD_CHANGE = "password_change"  # noqa: S105
    PATIENT_CREATE = "patient_create"
    PATIENT_EDIT = "patient_edit"
    PATIENT_ARCHIVE = "patient_archive"
    SCAN_UPLOAD = "scan_upload"
    SCAN_REANALYZE = "scan_reanalyze"
    RESULT_VIEW = "result_view"
    REVIEW_SAVE = "review_save"
    REPORT_GENERATE = "report_generate"
    REPORT_DOWNLOAD = "report_download"
    USER_CREATE = "user_create"
    USER_CHANGE = "user_change"
    AUDIT_EXPORT = "audit_export"
