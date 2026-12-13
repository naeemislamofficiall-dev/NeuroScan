# User manual

NeuroCare Screening Support helps a doctor review brain MRI images. It is a decision-support
tool. It does not make a medical decision and it does not replace professional judgment.
All names and numbers in this manual are examples.

## 1. What the tool does

You upload a JPG or PNG image of one MRI slice. The AI model gives a suggestion and a model
score. A radiologist then reviews the image and saves a separate doctor review. You can
export the result as a one page PDF report.

## 2. Roles

| Action | Admin | Technician | Radiologist |
| --- | --- | --- | --- |
| Create and edit patients | Yes | Yes | Yes |
| Archive a patient | Yes | No | No |
| Upload a scan and see the AI result | Yes | Yes | Yes |
| Re-analyze a scan | Yes | No | No |
| Save a doctor review | No | No | Yes |
| Generate and download any report | Yes | No | Yes |
| Generate and download a report that a doctor reviewed | Yes | Yes | Yes |
| User management and audit log | Yes | No | No |

The server checks these rules. A hidden button is not the protection.

## 3. Logging in

- Log in with your email and password. The error message is the same for a wrong email and
  a wrong password.
- After 5 wrong passwords the account is locked for 15 minutes. An admin cannot unlock it
  earlier, so wait or ask the admin to reset your password.
- Too many login tries from one computer in a short time show "Too many login attempts".
  Wait one minute.
- After 30 minutes without activity you are logged out and see "Session expired". Log in again.
- A new user or a user with a reset password must change the temporary password first.
  Use at least 10 characters with a letter and a number (Profile page).

## 4. Dashboard

Four cards show today's scans, scans waiting for review, scans where the AI suggests a tumor
today, and the number of patients. Below them are the recent scans and the review queue.
A radiologist sees the review queue first.

## 5. Patients

- Search by name, patient ID or phone. Type at least 2 characters.
- Create a patient with name, age and gender. Phone, referring doctor and notes are optional.
  The patient ID is created automatically (for example NC-2026-00001) and cannot be edited.
- Admins can archive a patient. An archived patient disappears from normal search. Scans and
  reports are kept. Nothing is deleted.

## 6. New scan

1. Choose the patient (or create one).
2. Choose the image. Only JPG and PNG, up to 20 MB, at least 128 x 128 pixels. The scan date
   cannot be in the future. MRI sequence and plane are optional.
3. Check the summary and click Analyze.

If analysis fails, the scan shows "Failed". Ask an admin to re-analyze it.

## 7. Reading a result

- **Detection:** "Tumor suspected" or "No tumor suspected by AI".
- **AI suggestion:** for example "AI suggestion: Possible Glioma". It is a suggestion.
- **Model score:** a number from 0 to 1. It is not a calibrated probability and it is not a
  percentage of certainty.
- **Low model score:** a scan with a score under the review threshold (now 0.70) shows
  "Needs manual review". Look at this scan with extra care.
- **Heatmap:** the current model gives scores only, so the Heatmap button is disabled. When
  a heatmap exists it shows where the model paid attention. It is not a tumor outline.
- The AI result cannot be edited by anyone.

## 8. Doctor review (Radiologist)

Choose Agree, Disagree or Needs further tests and write the final impression. If you
disagree, you must write the reason. A review is a separate record. A new review does not
change the AI result. Only a radiologist can save a review.

## 9. Reports

Click **Generate PDF Report** on a scan. Each click creates a new version. Open **Reports** to
filter by date or review status and to download.

The one page A4 report has the patient, the image, the AI result with the model score, the
low-score warning if it applies, the doctor review, a fixed disclaimer, and a footer with the
model version.

A report made before a doctor review has a large red watermark **NOT REVIEWED BY DOCTOR**.
Generate a new version after the review to get a report without it. Technicians can only
get reports that a doctor reviewed.

## 10. Admin

**User management:** add a user with a temporary password, change a role, deactivate or
activate, and reset a password. You cannot change your own role or deactivate yourself, and
the last active admin cannot be removed.

**Audit log:** shows who did what and when (logins, uploads, reviews, reports, user changes).
Filter by user, action and date. Export CSV downloads the filtered list. Nobody can edit or
delete audit entries.

## 11. Troubleshooting

| You see | What to do |
| --- | --- |
| Email or password is incorrect | Check both. 5 wrong tries lock the account for 15 minutes. |
| Too many login attempts | Wait one minute and try again. |
| Session expired | Log in again. You were inactive for 30 minutes. |
| You do not have permission to do this | Your role cannot do this action. Ask an admin. |
| Only JPG and PNG files are allowed | Convert the image first. |
| Something went wrong | Try again. If it stays, give the Reference code on the page to your admin. |

## 12. Limits and safe use

- The model was trained on public images and tested only on that data. It has not been
  tested on your hospital's scanner. Results may be worse on your images.
- It looks at one 2D slice, not the full MRI series.
- It can miss a tumor and it can suggest a tumor that is not there. A doctor must review
  every result.
- Photos of a screen, drawings and figures with labels are outside what the model learned.
- Do not put real patient data into test or demo systems.