"""Demo data. Usage: python -m scripts.seed_demo"""

import random
import sys
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.core.database import get_session_factory
from app.core.security import hash_password
from app.models import Patient, Prediction, Review, Scan, User
from app.models.enums import (
    Detection,
    Gender,
    MriSequence,
    PredictedClass,
    ReviewDecision,
    Role,
    ScanPlane,
    ScanStatus,
)

NAMES = [
    "Rahim Uddin",
    "Karim Hossain",
    "Fatema Begum",
    "Nusrat Jahan",
    "Sabbir Ahmed",
    "Ayesha Siddiqua",
    "Tanvir Islam",
    "Mitu Akter",
    "Jamal Khan",
    "Sultana Razia",
    "Imran Hasan",
    "Farhana Yasmin",
    "Rafiq Mia",
    "Shirin Akter",
    "Anis Chowdhury",
]
DOCTOR_EMAIL = "doctor@example.com"
DOCTOR_PASSWORD = "Doctor12345"  # noqa: S105


def main() -> int:
    random.seed(7)
    with get_session_factory()() as db:
        if db.scalar(select(Patient).where(Patient.patient_code.like("NC-2026-9%")).limit(1)):
            sys.stdout.write("Demo data exists. Nothing to do.\n")
            return 0
        admin = db.scalar(select(User).where(User.role == Role.ADMIN))
        doctor = db.scalar(select(User).where(User.email == DOCTOR_EMAIL))
        if not doctor:
            doctor = User(
                full_name="Dr. Anika Rahman",
                email=DOCTOR_EMAIL,
                password_hash=hash_password(DOCTOR_PASSWORD),
                role=Role.RADIOLOGIST,
                is_active=True,
                must_change_password=False,
            )
            db.add(doctor)
            db.commit()
        uploader = admin or doctor

        patients = []
        for i, name in enumerate(NAMES, start=1):
            p = Patient(
                patient_code=f"NC-2026-{90000 + i}",
                full_name=name,
                age=random.randint(18, 78),
                gender=random.choice(list(Gender)),
                phone=f"01{random.randint(700000000, 999999999)}",
                referring_doctor="Dr. Kabir",
                is_archived=False,
            )
            db.add(p)
            patients.append(p)
        db.commit()

        now = datetime.now(UTC)
        for n in range(40):
            patient = random.choice(patients)
            days_ago = random.choice([0, 0, 0, 1, 1, 2, 3, 4, 5, 6])
            created = now - timedelta(days=days_ago, hours=random.randint(0, 8))
            cls = random.choice(list(PredictedClass))
            tumor = cls != PredictedClass.NO_TUMOR
            score = round(random.uniform(0.45, 0.99), 2)
            low = score < 0.6
            reviewed = random.random() < 0.45
            scan = Scan(
                patient_id=patient.id,
                uploaded_by=uploader.id,
                file_path=f"uploads/demo-{uuid.uuid4()}.jpg",
                file_hash=uuid.uuid4().hex + uuid.uuid4().hex,
                file_type="jpg",
                scan_date=created.date(),
                mri_sequence=random.choice(list(MriSequence)),
                plane=random.choice(list(ScanPlane)),
                status=ScanStatus.REVIEWED if reviewed else ScanStatus.PENDING_REVIEW,
                created_at=created,
                updated_at=created,
            )
            db.add(scan)
            db.flush()
            rest = round((1 - score) / 3, 3)
            probs = {c.value: (score if c == cls else rest) for c in PredictedClass}
            db.add(
                Prediction(
                    scan_id=scan.id,
                    model_version="demo-1.0",
                    detection=Detection.TUMOR_SUSPECTED if tumor else Detection.NO_TUMOR_SUSPECTED,
                    predicted_class=cls,
                    score=score,
                    probabilities=probs,
                    inference_ms=random.randint(300, 1200),
                    is_latest=True,
                    is_low_confidence=low,
                    created_at=created,
                    updated_at=created,
                )
            )
            if reviewed:
                db.add(
                    Review(
                        scan_id=scan.id,
                        doctor_id=doctor.id,
                        decision=ReviewDecision.AGREE,
                        final_impression="Findings consistent with the AI suggestion.",
                        created_at=created,
                        updated_at=created,
                    )
                )
        db.commit()
    sys.stdout.write(f"Demo data created. Doctor login: {DOCTOR_EMAIL} / {DOCTOR_PASSWORD}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
