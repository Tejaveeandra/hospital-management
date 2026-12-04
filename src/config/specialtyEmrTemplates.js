export const SPECIALTY_TEMPLATES = {
  CARDIOLOGY: {
    key: 'CARDIOLOGY',
    title: 'Cardiology Clinical Examination',
    fields: [
      { key: 'nyhaClass', label: 'NYHA Class', type: 'select', options: ['Class I (No limitation)', 'Class II (Mild)', 'Class III (Marked)', 'Class IV (At rest)'], normalValue: 'Class I (No limitation)' },
      { key: 'chestPain', label: 'Chest Pain / Angina', type: 'select', options: ['Absent', 'Atypical', 'Typical Exertional', 'Rest Angina'], normalValue: 'Absent' },
      { key: 'ecg', label: 'ECG Findings', type: 'select', options: ['Normal Sinus Rhythm', 'Sinus Tachycardia', 'ST-T Changes', 'Atrial Fibrillation', 'LBBB / RBBB'], normalValue: 'Normal Sinus Rhythm' },
      { key: 'lvef', label: 'LVEF (%)', type: 'text', placeholder: 'e.g. 60%', normalValue: '60%' },
      { key: 'heartSounds', label: 'Heart Sounds / Murmur', type: 'select', options: ['S1 S2 Normal, No Murmur', 'Systolic Murmur', 'Diastolic Murmur', 'S3 / S4 Gallop'], normalValue: 'S1 S2 Normal, No Murmur' },
      { key: 'pedalEdema', label: 'Pedal Edema / JVP', type: 'select', options: ['Absent / Normal JVP', 'Bilateral Pedal Edema', 'Raised JVP'], normalValue: 'Absent / Normal JVP' },
    ],
  },
  OPHTHALMOLOGY: {
    key: 'OPHTHALMOLOGY',
    title: 'Ophthalmology (Eye) Examination',
    table: {
      rowLabelHeader: 'Eye',
      rows: [
        { key: 'od', label: 'OD (Right Eye)' },
        { key: 'os', label: 'OS (Left Eye)' },
      ],
      columns: [
        { key: 'va', label: 'Visual Acuity', placeholder: '6/6', normalValue: '6/6' },
        { key: 'sph', label: 'SPH', placeholder: '0.00', normalValue: '0.00' },
        { key: 'cyl', label: 'CYL', placeholder: '0.00', normalValue: '0.00' },
        { key: 'axis', label: 'AXIS', placeholder: '90°', normalValue: '-' },
        { key: 'iop', label: 'IOP (mmHg)', placeholder: '14', normalValue: '14' },
      ],
    },
    fields: [
      { key: 'conjunctiva', label: 'Conjunctiva', type: 'select', options: ['Normal', 'Congested', 'Subconjunctival Hemorrhage', 'Allergic'], normalValue: 'Normal' },
      { key: 'cornea', label: 'Cornea', type: 'select', options: ['Clear', 'Corneal Opacity', 'Corneal Ulcer', 'Keratitis'], normalValue: 'Clear' },
      { key: 'lens', label: 'Lens', type: 'select', options: ['Clear', 'Early Cataract', 'Mature Cataract', 'Pseudophakia (IOL)'], normalValue: 'Clear' },
      { key: 'fundus', label: 'Fundus / Retina', type: 'select', options: ['Normal Disc & Macula', 'Diabetic Retinopathy', 'Hypertensive Retinopathy', 'Glaucomatous Cupping'], normalValue: 'Normal Disc & Macula' },
    ],
  },
  ENT: {
    key: 'ENT',
    title: 'ENT (Ear, Nose & Throat) Examination',
    table: {
      rowLabelHeader: 'Ear',
      rows: [
        { key: 'rightEar', label: 'Right Ear' },
        { key: 'leftEar', label: 'Left Ear' },
      ],
      columns: [
        { key: 'canal', label: 'Canal', placeholder: 'Clear', normalValue: 'Clear' },
        { key: 'tm', label: 'Tympanic Membrane', placeholder: 'Intact / Pearly', normalValue: 'Intact' },
        { key: 'hearing', label: 'Hearing / Rinne', placeholder: 'Normal (AC > BC)', normalValue: 'Normal' },
      ],
    },
    fields: [
      { key: 'nose', label: 'Nose / Septum', type: 'select', options: ['Normal / Central Septum', 'DNS Left', 'DNS Right', 'Turbinate Hypertrophy', 'Nasal Polyps'], normalValue: 'Normal / Central Septum' },
      { key: 'throat', label: 'Throat & Tonsils', type: 'select', options: ['Normal', 'Pharyngitis', 'Tonsillitis Grade I-II', 'Tonsillitis Grade III-IV'], normalValue: 'Normal' },
      { key: 'neckNodes', label: 'Cervical Lymph Nodes', type: 'select', options: ['Not Palpable', 'Palpable Tender', 'Palpable Non-Tender'], normalValue: 'Not Palpable' },
    ],
  },
  ORTHOPEDIC: {
    key: 'ORTHOPEDIC',
    title: 'Orthopedic Musculoskeletal Exam',
    fields: [
      { key: 'affectedSide', label: 'Side / Region', type: 'select', options: ['Right', 'Left', 'Bilateral', 'Spine / Axial'], normalValue: 'Right' },
      { key: 'jointOrBone', label: 'Joint / Bone Involved', type: 'text', placeholder: 'e.g. Right Knee, Lumbar Spine', normalValue: 'No focal tenderness' },
      { key: 'swelling', label: 'Swelling / Deformity', type: 'select', options: ['Absent', 'Mild Effusion', 'Moderate Swelling', 'Visible Deformity'], normalValue: 'Absent' },
      { key: 'rom', label: 'Range of Motion (ROM)', type: 'select', options: ['Full & Painless', 'Terminal Restriction', 'Painful Restricted', 'Locked / Fixed'], normalValue: 'Full & Painless' },
      { key: 'neurovascular', label: 'Distal Neurovascular', type: 'select', options: ['Intact', 'Sensory Deficit', 'Pulse Diminished'], normalValue: 'Intact' },
    ],
  },
  NEURO: {
    key: 'NEURO',
    title: 'Neurology & Neurosurgery Exam',
    fields: [
      { key: 'gcs', label: 'GCS Score (E/V/M)', type: 'text', placeholder: 'e.g. E4 V5 M6 (15/15)', normalValue: '15/15 (E4V5M6)' },
      { key: 'pupils', label: 'Pupils', type: 'select', options: ['Bilateral Equal & Reactive (PERRLA)', 'Anisocoria', 'Sluggish', 'Fixed Dilated'], normalValue: 'Bilateral Equal & Reactive (PERRLA)' },
      { key: 'cranialNerves', label: 'Cranial Nerves', type: 'select', options: ['Intact (II-XII)', 'Facial Palsy (VII)', 'Optic Deficit', 'Bulbar Palsy'], normalValue: 'Intact (II-XII)' },
      { key: 'motorPower', label: 'Motor Power (0-5)', type: 'text', placeholder: 'e.g. 5/5 all limbs', normalValue: '5/5 all 4 limbs' },
      { key: 'reflexes', label: 'Deep Tendon Reflexes', type: 'select', options: ['Normal (2+)', 'Hyperreflexia (3+/4+)', 'Hyporeflexia (1+)', 'Plantar Extensor (Babinski +)'], normalValue: 'Normal (2+)' },
    ],
  },
  PEDIATRICS: {
    key: 'PEDIATRICS',
    title: 'Pediatrics & Child Health Exam',
    fields: [
      { key: 'growth', label: 'Growth / Weight Percentile', type: 'select', options: ['Appropriate for Age', 'Underweight (<5th %ile)', 'Overweight (>85th %ile)', 'Failure to Thrive'], normalValue: 'Appropriate for Age' },
      { key: 'hydration', label: 'Hydration Status', type: 'select', options: ['Well Hydrated', 'Some Dehydration', 'Severe Dehydration'], normalValue: 'Well Hydrated' },
      { key: 'immunization', label: 'Immunization Status', type: 'select', options: ['Up to Date', 'Partially Immunized', 'Overdue'], normalValue: 'Up to Date' },
      { key: 'milestones', label: 'Developmental Milestones', type: 'select', options: ['Age Appropriate', 'Speech Delay', 'Motor Delay', 'Global Delay'], normalValue: 'Age Appropriate' },
      { key: 'feeding', label: 'Feeding / Appetite', type: 'select', options: ['Taking Well', 'Reduced Intake', 'Refusing Feeds'], normalValue: 'Taking Well' },
    ],
  },
  DERMATOLOGY: {
    key: 'DERMATOLOGY',
    title: 'Dermatology Skin & Hair Exam',
    fields: [
      { key: 'lesionType', label: 'Primary Lesion', type: 'select', options: ['None / Normal Skin', 'Macule / Patch', 'Papule / Plaque', 'Vesicle / Pustule', 'Urticarial Wheal'], normalValue: 'None / Normal Skin' },
      { key: 'distribution', label: 'Body Distribution', type: 'text', placeholder: 'e.g. Face, Flexures, Generalized', normalValue: 'Localized' },
      { key: 'symptoms', label: 'Pruritus / Scaling', type: 'select', options: ['None', 'Mild Itching', 'Severe Pruritus', 'Erythema & Scaling'], normalValue: 'None' },
      { key: 'nailsMucosa', label: 'Nails & Mucosa', type: 'select', options: ['Normal', 'Nail Pitting / Onychomycosis', 'Oral Ulcers'], normalValue: 'Normal' },
    ],
  },
  SURGERY: {
    key: 'SURGERY',
    title: 'General Surgery Exam',
    fields: [
      { key: 'site', label: 'Anatomical Site', type: 'text', placeholder: 'e.g. Right Iliac Fossa, Inguinal', normalValue: 'Abdomen Soft' },
      { key: 'tenderness', label: 'Tenderness / Guarding', type: 'select', options: ['Non-Tender, Soft', 'Localized Tenderness', 'Rebound / Guarding', 'Rigidity'], normalValue: 'Non-Tender, Soft' },
      { key: 'woundStatus', label: 'Wound / Incision Status', type: 'select', options: ['Not Applicable', 'Clean & Dry', 'Serous Discharge', 'Purulent / Infected'], normalValue: 'Clean & Dry' },
      { key: 'preOpFitness', label: 'Surgical / Pre-Op Status', type: 'select', options: ['Conservative Management', 'Fit for Surgery', 'Awaiting PAC Clearance', 'Emergency OT Indicated'], normalValue: 'Conservative Management' },
    ],
  },
  EMERGENCY: {
    key: 'EMERGENCY',
    title: 'Emergency & Trauma Primary Survey (ABCDE)',
    fields: [
      { key: 'triageLevel', label: 'ESI Triage Priority', type: 'select', options: ['Level 1 (Resuscitation)', 'Level 2 (Emergent)', 'Level 3 (Urgent)', 'Level 4 (Less Urgent)'], normalValue: 'Level 3 (Urgent)' },
      { key: 'airwayBreathing', label: 'Airway & Breathing', type: 'select', options: ['Patent & Spontaneous', 'O2 Mask / Nasal Prongs', 'Airway Compromised / Intubated'], normalValue: 'Patent & Spontaneous' },
      { key: 'circulation', label: 'Circulation & Bleeding', type: 'select', options: ['Hemodynamically Stable', 'Tachycardic / IV Fluids Started', 'Active Bleeding / Shock'], normalValue: 'Hemodynamically Stable' },
      { key: 'gcs', label: 'Disability / GCS', type: 'text', placeholder: 'e.g. 15/15', normalValue: '15/15' },
    ],
  },
  ONCOLOGY: {
    key: 'ONCOLOGY',
    title: 'Oncology Clinical Assessment',
    fields: [
      { key: 'primarySite', label: 'Primary Tumor Site', type: 'text', placeholder: 'e.g. Breast, Lung, Colon', normalValue: 'Under evaluation' },
      { key: 'stage', label: 'Clinical Stage (TNM)', type: 'select', options: ['Not Staged', 'Stage I', 'Stage II', 'Stage III', 'Stage IV / Metastatic'], normalValue: 'Not Staged' },
      { key: 'ecog', label: 'ECOG Performance Status', type: 'select', options: ['ECOG 0 (Fully Active)', 'ECOG 1 (Restricted Strenuous)', 'ECOG 2 (Ambulatory)', 'ECOG 3-4 (Limited/Bedbound)'], normalValue: 'ECOG 0 (Fully Active)' },
      { key: 'regimen', label: 'Therapy / Cycle', type: 'text', placeholder: 'e.g. Chemo Cycle 2 / Radiation', normalValue: 'Follow-up surveillance' },
    ],
  },
  ENDOCRINOLOGY: {
    key: 'ENDOCRINOLOGY',
    title: 'Endocrinology & Metabolic Exam',
    fields: [
      { key: 'hba1c', label: 'Latest HbA1c (%)', type: 'text', placeholder: 'e.g. 6.5%', normalValue: '< 6.5%' },
      { key: 'glucose', label: 'Fasting / PP Glucose (mg/dL)', type: 'text', placeholder: 'e.g. 105 / 145', normalValue: '95 / 130' },
      { key: 'thyroid', label: 'TSH / Thyroid Exam', type: 'select', options: ['Euthyroid (Normal)', 'Hypothyroid', 'Hyperthyroid', 'Thyromegaly / Nodule'], normalValue: 'Euthyroid (Normal)' },
      { key: 'footScreen', label: 'Diabetic Foot / Neuropathy', type: 'select', options: ['Normal Monofilament & Pulses', 'Peripheral Neuropathy', 'Foot Ulcer Present'], normalValue: 'Normal Monofilament & Pulses' },
    ],
  },
  OBGYN: {
    key: 'OBGYN',
    title: 'Obstetrics & Gynecology Exam',
    fields: [
      { key: 'obstetricScore', label: 'Obstetric Score (G/P/L/A)', type: 'text', placeholder: 'e.g. G2P1L1A0', normalValue: 'Not Pregnant' },
      { key: 'lmp', label: 'LMP / Gestational Age', type: 'text', placeholder: 'e.g. 24 Weeks / Regular', normalValue: 'Regular Cycles' },
      { key: 'fetalHeart', label: 'Fetal Heart / Fundal Height', type: 'text', placeholder: 'e.g. 142 bpm / Normal', normalValue: 'N/A' },
      { key: 'pelvicExam', label: 'Pelvic / USG Summary', type: 'select', options: ['Normal', 'Fibroid / Cyst Noted', 'ANC Routine Scan Normal'], normalValue: 'Normal' },
    ],
  },
  DENTAL: {
    key: 'DENTAL',
    title: 'Dental & Maxillofacial Exam',
    fields: [
      { key: 'toothNumbers', label: 'Tooth Numbers (FDI)', type: 'text', placeholder: 'e.g. #36, #46', normalValue: 'No carious tooth' },
      { key: 'finding', label: 'Dental Finding', type: 'select', options: ['Healthy Dentition', 'Dental Caries', 'Pulpitis / Abscess', 'Gingivitis / Calculus', 'Impacted Molar'], normalValue: 'Healthy Dentition' },
      { key: 'procedure', label: 'Planned Procedure', type: 'select', options: ['Oral Prophylaxis (Scaling)', 'Composite Filling', 'Root Canal (RCT)', 'Extraction', 'Observation'], normalValue: 'Observation' },
    ],
  },
  PULMONOLOGY: {
    key: 'PULMONOLOGY',
    title: 'Pulmonology & Respiratory Exam',
    fields: [
      { key: 'breathSounds', label: 'Auscultation / Breath Sounds', type: 'select', options: ['Normal Vesicular', 'Wheeze / Rhonchi', 'Crepitations / Crackles', 'Reduced Air Entry'], normalValue: 'Normal Vesicular' },
      { key: 'dyspnea', label: 'Dyspnea / Cough', type: 'select', options: ['Absent', 'Dry Cough', 'Productive Cough', 'Exertional Dyspnea'], normalValue: 'Absent' },
      { key: 'peakFlow', label: 'PEFR / Spirometry', type: 'text', placeholder: 'e.g. 420 L/min', normalValue: 'Normal' },
    ],
  },
  GASTROENTEROLOGY: {
    key: 'GASTROENTEROLOGY',
    title: 'Gastroenterology Exam',
    fields: [
      { key: 'abdomen', label: 'Abdominal Exam', type: 'select', options: ['Soft, Non-Tender', 'Epigastric Tenderness', 'RUQ Tenderness', 'Hepatomegaly / Splenomegaly', 'Ascites'], normalValue: 'Soft, Non-Tender' },
      { key: 'bowelSounds', label: 'Bowel Habits / Sounds', type: 'select', options: ['Normal', 'Constipation', 'Diarrhea', 'Sluggish / Absent'], normalValue: 'Normal' },
      { key: 'endoscopy', label: 'UGI / Colonoscopy Plan', type: 'text', placeholder: 'e.g. Not required / Scheduled', normalValue: 'Not required' },
    ],
  },
  NEPHROLOGY: {
    key: 'NEPHROLOGY',
    title: 'Nephrology & Urology Exam',
    fields: [
      { key: 'creatinineEgfr', label: 'Serum Creatinine / eGFR', type: 'text', placeholder: 'e.g. 0.9 mg/dL / >90', normalValue: 'Normal' },
      { key: 'urinarySymptoms', label: 'Urinary Symptoms', type: 'select', options: ['None', 'Dysuria / Frequency', 'Flank Pain / Calculi', 'Oliguria / Edema'], normalValue: 'None' },
      { key: 'dialysisStatus', label: 'Renal / Dialysis Status', type: 'select', options: ['Conservative', 'CKD Follow-up', 'Maintenance Hemodialysis'], normalValue: 'Conservative' },
    ],
  },
  PSYCHIATRY: {
    key: 'PSYCHIATRY',
    title: 'Psychiatry Mental Status Exam (MSE)',
    fields: [
      { key: 'moodAffect', label: 'Mood & Affect', type: 'select', options: ['Euthymic / Appropriate', 'Depressed / Flat', 'Anxious', 'Irritable / Elevated'], normalValue: 'Euthymic / Appropriate' },
      { key: 'sleepAppetite', label: 'Sleep & Appetite', type: 'select', options: ['Normal', 'Insomnia', 'Reduced Appetite', 'Disturbed'], normalValue: 'Normal' },
      { key: 'insight', label: 'Insight & Judgment', type: 'select', options: ['Intact', 'Partial', 'Impaired'], normalValue: 'Intact' },
    ],
  },
  PHYSIOTHERAPY: {
    key: 'PHYSIOTHERAPY',
    title: 'Physiotherapy & Rehabilitation',
    fields: [
      { key: 'painScale', label: 'Pain Score (VAS 0-10)', type: 'text', placeholder: 'e.g. 3/10', normalValue: '0/10' },
      { key: 'mobility', label: 'Mobility & Gait', type: 'select', options: ['Independent', 'Assisted / Walker', 'Wheelchair', 'Bedbound'], normalValue: 'Independent' },
      { key: 'modality', label: 'Therapy Plan', type: 'text', placeholder: 'e.g. IFT + Quadriceps Strengthening', normalValue: 'Home Exercise Program' },
    ],
  },
  GENERAL: {
    key: 'GENERAL',
    title: 'General Medicine Systemic Exam',
    fields: [
      { key: 'generalAppearance', label: 'General Appearance', type: 'select', options: ['Alert, Oriented & Comfortable', 'Mild Distress', 'Febrile / Ill-looking'], normalValue: 'Alert, Oriented & Comfortable' },
      { key: 'cvs', label: 'CVS (Heart)', type: 'select', options: ['S1 S2 Heard, No Murmur', 'Tachycardia', 'Murmur Present'], normalValue: 'S1 S2 Heard, No Murmur' },
      { key: 'rs', label: 'RS (Lungs)', type: 'select', options: ['Bilateral Air Entry Clear', 'Wheeze', 'Crepitations'], normalValue: 'Bilateral Air Entry Clear' },
      { key: 'pa', label: 'P/A (Abdomen)', type: 'select', options: ['Soft, Non-Tender', 'Tenderness Present', 'Distended'], normalValue: 'Soft, Non-Tender' },
    ],
  },
};

export const resolveDepartmentTemplateKey = (deptOrSpec = '') => {
  const s = String(deptOrSpec || '').toLowerCase();
  if (s.includes('ophthal') || s.includes('eye')) return 'OPHTHALMOLOGY';
  if (/\bent\b|\bear\b/.test(s) || s.includes('otorhino')) return 'ENT';
  if (s.includes('cardio')) return 'CARDIOLOGY';
  if (s.includes('ortho')) return 'ORTHOPEDIC';
  if (s.includes('neuro')) return 'NEURO';
  if (s.includes('pediat') || s.includes('paediat') || s.includes('child')) return 'PEDIATRICS';
  if (s.includes('derma') || s.includes('skin')) return 'DERMATOLOGY';
  if (s.includes('oncol')) return 'ONCOLOGY';
  if (s.includes('endocrin') || s.includes('diabet')) return 'ENDOCRINOLOGY';
  if (s.includes('emerg') || s.includes('trauma')) return 'EMERGENCY';
  if (s.includes('surg')) return 'SURGERY';
  if (s.includes('gyn') || s.includes('obstet')) return 'OBGYN';
  if (s.includes('dent')) return 'DENTAL';
  if (s.includes('pulmon') || s.includes('respir')) return 'PULMONOLOGY';
  if (s.includes('gastro')) return 'GASTROENTEROLOGY';
  if (s.includes('nephro') || s.includes('urol')) return 'NEPHROLOGY';
  if (s.includes('psych')) return 'PSYCHIATRY';
  if (s.includes('physio') || s.includes('rehab')) return 'PHYSIOTHERAPY';
  return 'GENERAL';
};

export const buildNormalValuesForTemplate = (templateKey) => {
  const tpl = SPECIALTY_TEMPLATES[templateKey] || SPECIALTY_TEMPLATES.GENERAL;
  const values = {};
  (tpl.fields || []).forEach((f) => {
    values[f.key] = f.normalValue || '';
  });
  if (tpl.table) {
    values.table = {};
    tpl.table.rows.forEach((r) => {
      values.table[r.key] = {};
      tpl.table.columns.forEach((c) => {
        values.table[r.key][c.key] = c.normalValue || '';
      });
    });
  }
  return values;
};

