"""Builds tests/fixtures/tiny_mtsamples.csv. All rows are SYNTHETIC test data written by hand
to exercise the parser (they are not real patients and not MTSamples content)."""
import csv, pathlib
H = "The patient reports symptoms that began several weeks ago and have progressively worsened with exertion and at night."
rows = [
 ("Cardiovascular / Pulmonary", f"CHIEF COMPLAINT:, Shortness of breath.,HISTORY OF PRESENT ILLNESS:, {H},PAST MEDICAL HISTORY:, Hypertension and diabetes for ten years.,PHYSICAL EXAMINATION:, Lungs with bibasilar crackles.,FINAL DIAGNOSIS:, Congestive heart failure.,PLAN:, Diuretics and follow up in two weeks."),
 (" Orthopedic", f"Chief Complaint: Low back pain radiating to the left leg.\nHistory of Present Illness: {H}\nPast Medical History: None significant.\nAssessment: Lumbar disc herniation with radiculopathy."),
 ("Surgery", "The patient was taken to the operating room and the procedure was uneventful with no complications noted."),
 ("Surgery", ""),
 ("Cardiovascular / Pulmonary", f"CHIEF COMPLAINT:, Shortness of breath.,HISTORY OF PRESENT ILLNESS:, {H},PAST MEDICAL HISTORY:, Hypertension and diabetes for ten years.,PHYSICAL EXAMINATION:, Lungs with bibasilar crackles.,FINAL DIAGNOSIS:, Congestive heart failure.,PLAN:, Diuretics and follow up in two weeks."),
 ("Cardiovascular / Pulmonary", f"CHIEF COMPLAINT:, Shortness of breath.,HISTORY OF PRESENT ILLNESS:, {H} Also tired.,PAST MEDICAL HISTORY:, Hypertension and diabetes for ten years.,PHYSICAL EXAMINATION:, Lungs with bibasilar crackles.,FINAL DIAGNOSIS:, Congestive heart failure.,PLAN:, Diuretics and follow up in two weeks."),
 ("Neurology", "CHIEF COMPLAINT:, Headache.,HISTORY OF PRESENT ILLNESS:, Short.,DIAGNOSIS:, Migraine."),
 ("Respiratory test", f"HISTORY OF PRESENT ILLNESS:, {H} She has known asthma and uses an inhaler daily for wheezing.,DIAGNOSIS:, Asthma exacerbation."),
 ("Urology", "PREOPERATIVE DIAGNOSIS:, Bladder tumor.,POSTOPERATIVE DIAGNOSIS:, Bladder tumor.,PROCEDURE:, Cystoscopy with resection.,ANESTHESIA:, General."),
 ("Gastroenterology", f"SUBJECTIVE:, {H} Pain after meals and occasional vomiting.,PAST MEDICAL/SURGICAL HISTORY:, Appendectomy in childhood.,IMPRESSION:, Peptic ulcer disease."),
 ("Neurology", f"REASON FOR CONSULTATION:, Recurrent episodes of dizziness and numbness.,HISTORY OF PRESENT ILLNESS:, {H},FAMILY/SOCIAL HISTORY:, Mother had stroke.,ALLERGIES:, Penicillin.,MEDICATIONS:, Aspirin daily.,ASSESSMENT/PLAN:, Transient ischemic attack."),
 ("Neurology", f"CHIEF COMPLAINT:, Seizure.,HISTORY OF PRESENT ILLNESS:, {H},DIAGNOSIS:, Seizure disorder, epilepsy with breakthrough seizure on current anticonvulsant medication regimen today."),
]
p = pathlib.Path(__file__).parent / "fixtures" / "tiny_mtsamples.csv"
with open(p, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["", "description", "medical_specialty", "sample_name", "transcription", "keywords"])
    for i, (s, t) in enumerate(rows):
        w.writerow([i, "synthetic", s, f"synthetic-{i}", t, ""])
print("wrote", p, len(rows))
