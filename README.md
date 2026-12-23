<div align="center">

# 🧠 NeuroScan

**AI-assisted brain MRI tumor screening. The AI suggests, a radiologist decides.**

Upload an MRI image, get an AI suggestion with per-class scores, record the doctor's review and generate a PDF report.

<br>

<img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,fastapi,py,postgres,pytorch,opencv,docker,githubactions,vercel&perline=12" alt="Next.js, React, TypeScript, Tailwind CSS, FastAPI, Python, PostgreSQL, PyTorch, OpenCV, Docker, GitHub Actions, Vercel">

<br><br>

[Screenshots](#-screenshots) • [Features](#-key-features) • [Tech Stack](#-tech-stack) • [Quick Start](#-quick-start) • [UI Preview](https://neuroscan-lemon.vercel.app)

<br>

<img src="docs/images/dashboard.png" alt="NeuroScan dashboard" width="100%">

</div>

> ⚠️ **Research and educational use only.** This is not a medical device and must not be used for diagnosis.

---

## 📋 Table of Contents

- [Introduction](#-introduction)
- [How It Works](#-how-it-works)
- [Screenshots](#-screenshots)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Model Performance](#-model-performance)
- [Architecture](#️-architecture)
- [Privacy & Security](#-privacy--security)
- [Quick Start](#-quick-start)
- [Testing](#-testing)
- [Folder Structure](#-folder-structure)
- [Limitations & Roadmap](#️-limitations--roadmap)

---

## 🚀 Introduction

NeuroScan (shown in the app as **NeuroCare Screening Support**) is a decision-support web app for brain MRI screening.

| | |
|---|---|
| **Input** | Brain MRI image (JPG or PNG, up to 20 MB) |
| **Output** | Tumor suspected or not, possible type, score per class, PDF report |
| **Classes** | Glioma, Meningioma, Pituitary tumor, No tumor |
| **Roles** | Admin, Technician, Radiologist |
| **Core rule** | The AI result is never edited. The doctor's review is a separate record |

---

## 🔄 How It Works

```mermaid
flowchart LR
  A[👤 Select patient] --> B[📤 Upload MRI] --> C[🤖 AI analysis] --> D[🩺 Radiologist review] --> E[📄 PDF report]
```

---

## 📸 Screenshots

*All names and records are demo data. Scores shown are seeded sample values, not real model output.*

### 🔐 Login
<img src="docs/images/login.png" alt="Login page" width="100%">

### 👥 Patients
<img src="docs/images/patients.png" alt="Patient list" width="100%">

### 📤 New Scan
<img src="docs/images/new-scan.png" alt="New scan wizard" width="100%">

### 🧠 AI Result and Doctor Review
<img src="docs/images/result.png" alt="Scan viewer with AI result and review form" width="100%">

### 📄 Reports
<img src="docs/images/reports.png" alt="Report list" width="100%">

### 🛡️ Admin: Users
<img src="docs/images/users.png" alt="User management" width="100%">

### 🧾 Admin: Audit Log
<img src="docs/images/audit.png" alt="Audit log" width="100%">

### 📱 Mobile
<div align="center"><img src="docs/images/mobile.png" alt="Mobile dashboard" width="320"></div>

---

## ✨ Key Features

| | Feature | What it does |
|---|---|---|
| 📊 | **Dashboard** | Worklist, priority queue, scan activity and result overview |
| 👥 | **Patient records** | Search, filter, add, edit and archive patients |
| 🖼️ | **Scan viewer** | Zoom, reset and fullscreen |
| 🤖 | **AI suggestion** | Detection, possible class and score per class |
| 🩺 | **Doctor review** | Agree, disagree or ask for further tests |
| 📄 | **PDF reports** | Unreviewed reports carry a "NOT REVIEWED BY DOCTOR" watermark |
| 🔑 | **Role-based access** | Checked by the backend on every request |
| 🧾 | **Audit log** | Append-only record with CSV export |

---

## 🧱 Tech Stack

| Layer | Tools |
|---|---|
| ⚡ Frontend | ![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white) |
| 🎨 Styling | ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white) ![Radix UI](https://img.shields.io/badge/Radix_UI-primitives-161618?logo=radixui&logoColor=white) ![Lucide](https://img.shields.io/badge/Lucide-icons-F56565?logo=lucide&logoColor=white) |
| 🔧 Backend | ![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white) ![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white) ![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2-D71F00?logo=sqlalchemy&logoColor=white) ![Pydantic](https://img.shields.io/badge/Pydantic-2-E92063?logo=pydantic&logoColor=white) |
| 🗄️ Database | ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white) with Alembic migrations |
| 🤖 ML | ![PyTorch](https://img.shields.io/badge/PyTorch-training-EE4C2C?logo=pytorch&logoColor=white) ![ONNX](https://img.shields.io/badge/ONNX_Runtime-inference-005CED?logo=onnx&logoColor=white) ![OpenCV](https://img.shields.io/badge/OpenCV-preprocessing-5C3EE8?logo=opencv&logoColor=white) |
| 🔒 Auth | ![JWT](https://img.shields.io/badge/JWT-httpOnly_cookie-000000?logo=jsonwebtokens&logoColor=white) bcrypt password hashing |
| 🧪 Testing | ![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?logo=pytest&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white) ![Playwright](https://img.shields.io/badge/Playwright-2EAD33) |
| ☁️ DevOps | ![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?logo=docker&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?logo=githubactions&logoColor=white) |

---

## 📈 Model Performance

MobileNetV2 (transfer learning), tested once on 1,056 held-out images.

| Model | Accuracy | Macro F1 | ROC-AUC |
|---|---|---|---|
| Simple CNN baseline | 0.705 | 0.707 | 0.919 |
| **MobileNetV2** | **0.975** | **0.975** | **0.998** |

Dataset: [Brain Tumor MRI Dataset](https://www.kaggle.com/datasets/masoudnickparvar/brain-tumor-mri-dataset) by Masoud Nickparvar (CC BY 4.0).

> The dataset has no patient IDs, so images from one patient may be in both training and test sets. Real hospital performance may be lower. See the [evaluation report](docs/evaluation-report.md).

Model weights are not included in this repository. By default the app uses a **mock predictor** that ignores the image. See [ml/README.md](ml/README.md) to train and enable the real model.

---

## 🏗️ Architecture

```mermaid
flowchart LR
  B[Browser] --> F[Next.js :3000]
  F -->|/api| A[FastAPI :8000]
  A --> DB[(PostgreSQL)]
  A --> ML[ONNX / mock predictor]
  A --> S[Private file storage]
```

---

## 🔒 Privacy & Security

- ✅ Images and PDFs are served only to signed-in users
- ✅ Account lockout and per-IP login rate limit
- ✅ Sessions expire after 30 idle minutes
- ✅ Audit log cannot be updated or deleted
- ✅ Secret scanning with detect-secrets before commit

---

## ⚡ Quick Start

**Requirement:** Docker

```bash
git clone https://github.com/naeemislamofficiall-dev/NeuroScan.git
cd NeuroScan
cp .env.example .env   # change every value
docker compose up --build
```

Open http://localhost:3000 and sign in with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

<details>
<summary><b>💻 Run without Docker</b></summary>

```bash
# backend (Python 3.11)
cd backend
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
export JWT_SECRET=<32+ random characters> SEED_ADMIN_PASSWORD=<10+ characters, letters and numbers>
alembic upgrade head
python -m scripts.seed_admin
uvicorn app.main:app --reload

# frontend (new terminal)
cd frontend
npm ci
npm run dev
```

</details>

<details>
<summary><b>🔧 Main environment variables</b></summary>

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Database connection |
| `JWT_SECRET` | Signs the session cookie (32+ characters) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | First admin account |
| `PREDICTOR_BACKEND` | `mock` or `onnx` |
| `MODEL_PATH`, `MODEL_VERSION` | Trained model file and label |
| `BACKEND_INTERNAL_URL` | Backend address used by the frontend |
| `ENABLE_DOCS` | Set `true` to open `/api/docs` |

</details>

---

## 🧪 Testing

```bash
cd backend && pytest -q
cd frontend && npm run lint && npm run typecheck && npm test
cd frontend && npm run e2e   # needs the full stack running
```

---

## 📁 Folder Structure

```
frontend/     Next.js app
backend/      FastAPI app, migrations, tests
ml/           training and inference
deployment/   Dockerfiles and backup script
docs/         API, architecture, evaluation, user manual
```

---

## 🗺️ Limitations & Roadmap

- [ ] Grad-CAM heatmap and tumor mask (buttons are disabled for now)
- [ ] Duplicate patient and duplicate file warnings
- [ ] CSRF token
- [ ] Testing on real hospital MRI data
- [ ] DICOM support and multi-factor authentication

---

<div align="center">

Built by [naeemislamofficiall-dev](https://github.com/naeemislamofficiall-dev)

[⬆ Back to Top](#-neuroscan)

</div>
