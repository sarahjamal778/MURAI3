// js/cases.js - Official MURAI Case Library (9 HUKM / UKM Clinical MRI Cases)
// Helper builds the 14-item English UKM/PPUKM MRI Safety Screening Checklist per case
function buildUKMStage1Checklist(overrides = {}) {
    const defaults = {
        pacemaker: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No, I have never had a cardiac pacemaker, defibrillator, or artificial heart valves.'
        },
        cochlear: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No cochlear implants, hearing implants, or neurostimulators.'
        },
        bone_growth: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No, I have never had any bone growth stimulator.'
        },
        aneurysm_clip: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No brain surgery and no cerebral or intracranial aneurysm clips.'
        },
        drug_pump: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No implantable drug infusion pump or insulin pump.'
        },
        ferromagnetic_electrodes: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No electrodes or ferromagnetic implants in my body.'
        },
        joint_prosthesis: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No artificial joint or metallic limb prosthesis.'
        },
        metal_eyes: {
            expectedAnswer: 'no',
            critical: true,
            patientResponse: 'No eye injuries and no history of metal fragments or welding sparks in my eyes.'
        },
        pregnancy: {
            expectedAnswer: 'no',
            critical: false,
            patientResponse: 'No, not pregnant.'
        },
        sickle_cell: {
            expectedAnswer: 'no',
            critical: false,
            patientResponse: 'No history of sickle cell anaemia.'
        },
        allergies: {
            expectedAnswer: 'no',
            critical: false,
            patientResponse: 'No known allergies to seafood, medications, or contrast media.'
        },
        asthma: {
            expectedAnswer: 'no',
            critical: false,
            patientResponse: 'No history of asthma.'
        },
        renal: {
            expectedAnswer: 'verified',
            critical: false,
            egfrValue: 'N/A (Non-contrast)',
            patientResponse: 'My kidneys are normal and this is a non-contrast MRI examination.'
        },
        haemodialysis: {
            expectedAnswer: 'no',
            critical: false,
            patientResponse: 'No kidney failure and not on haemodialysis.'
        }
    };

    const defs = [
        {
            id: 'pacemaker',
            formNum: 1,
            label: '1. Cardiac pacemaker or artificial heart valves',
            keywords: ['pacemaker', 'defibrillator', 'icd', 'heart valve', 'artificial valve', 'heart device', 'cardiac device'],
            rationale: 'Absolute contraindication unless verified MR Conditional with cardiology clearance.'
        },
        {
            id: 'cochlear',
            formNum: 2,
            label: '2. Cochlear implant or neurostimulators / neurotransmitters',
            keywords: ['cochlear', 'neurostimulator', 'neurotransmitter', 'hearing aid', 'ear implant', 'spine stimulator', 'stimulator'],
            rationale: 'Cochlear implants and neurostimulators pose magnetic dislodgement and RF heating hazards.'
        },
        {
            id: 'bone_growth',
            formNum: 3,
            label: '3. Bone growth stimulators',
            keywords: ['bone growth', 'bone stimulator', 'growth stimulator', 'orthopedic stimulator'],
            rationale: 'Implanted bone growth stimulators pose RF heating and malfunction risks.'
        },
        {
            id: 'aneurysm_clip',
            formNum: 4,
            label: '4. Cerebral / intracranial aneurysm clips',
            keywords: ['aneurysm', 'aneurysm clip', 'cerebral clip', 'brain clip', 'brain surgery', 'clips in head'],
            rationale: 'Ferromagnetic cerebral clips can torque violently in 3.0T fields causing fatal hemorrhage.'
        },
        {
            id: 'drug_pump',
            formNum: 5,
            label: '5. Implantable drug infusion pumps',
            keywords: ['drug pump', 'infusion pump', 'insulin pump', 'pain pump', 'implantable pump', 'pump'],
            rationale: 'Magnetic fields can stall pump motors or alter drug delivery rates.'
        },
        {
            id: 'ferromagnetic_electrodes',
            formNum: 6,
            label: '6. Electrodes or ferromagnetic implants',
            keywords: ['electrode', 'electrodes', 'ferromagnetic', 'metallic implant', 'metal implant', 'stent', 'coronary stent', 'heart stent', 'wires', 'surgery', 'implant', 'braces', 'dental braces', 'tattoo'],
            rationale: 'Conductive electrodes, ferromagnetic implants, and stents require mandatory safety verification.'
        },
        {
            id: 'joint_prosthesis',
            formNum: 7,
            label: '7. Joint / limb prosthesis made of metallic ferromagnetic materials',
            keywords: ['prosthesis', 'joint replacement', 'hip replacement', 'knee replacement', 'artificial limb', 'orthopedic', 'pins', 'screws', 'plates', 'surgery', 'operation'],
            rationale: 'Verify whether any joint or limb prosthesis is ferromagnetic vs MR Conditional.'
        },
        {
            id: 'metal_eyes',
            formNum: 8,
            label: '8. Intraocular foreign body or history of eye injury',
            keywords: ['eye', 'eye injury', 'intraocular', 'foreign body', 'metal in eye', 'spark in eye', 'welder', 'welding', 'grinding', 'metal grinding', 'shrapnel', 'orbit'],
            rationale: 'Intraocular metallic foreign bodies can move in 3.0T fields, risking optical injury or blindness.'
        },
        {
            id: 'pregnancy',
            formNum: 9,
            label: '9. Pregnancy (and Breastfeeding status for contrast)',
            keywords: ['pregnant', 'pregnancy', 'breastfeeding', 'breastfeed', 'nursing', 'lactating', 'baby', 'infant', 'period', 'menstrual', 'lmp'],
            rationale: 'Mandatory pregnancy and breastfeeding verification for female patients of childbearing age.'
        },
        {
            id: 'sickle_cell',
            formNum: 10,
            label: '10. Sickle cell anaemia (to avoid contrast media injection)',
            keywords: ['sickle cell', 'anaemia', 'anemia', 'blood disorder'],
            rationale: 'Patients with sickle cell anaemia require special caution regarding contrast media.'
        },
        {
            id: 'allergies',
            formNum: 11,
            label: '11. Allergies to seafood, medications, or contrast media',
            keywords: ['allergy', 'allergies', 'allergic', 'seafood', 'medication allergy', 'drug allergy', 'contrast allergy', 'dye'],
            rationale: 'History of allergy requires 40 mg Prednisolone premedication at 12h and 2h pre-exam for contrast.'
        },
        {
            id: 'asthma',
            formNum: 12,
            label: '12. Asthma',
            keywords: ['asthma', 'inhaler', 'wheezing', 'breathing'],
            rationale: 'Asthmatic patients receiving contrast require steroid premedication (40 mg Prednisolone at 12h & 2h).'
        },
        {
            id: 'renal',
            formNum: 13,
            label: '13. Renal Function — Serum Creatinine & eGFR Level',
            keywords: ['kidney', 'renal', 'egfr', 'gfr', 'creatinine', 'serum creatinine', 'blood test', 'lab result', 'contrast', 'gadolinium'],
            rationale: 'Serum creatinine and eGFR verification is mandatory prior to gadolinium contrast administration.'
        },
        {
            id: 'haemodialysis',
            formNum: 14,
            label: '14. End-stage renal failure on haemodialysis',
            keywords: ['dialysis', 'haemodialysis', 'hemodialysis', 'renal failure', 'kidney failure', 'end stage'],
            rationale: 'If Yes, haemodialysis within 24 hours of gadolinium administration is mandatory.'
        }
    ];

    return defs.map(d => {
        const base = defaults[d.id];
        const ov = overrides[d.id] || {};
        return Object.assign({}, d, base, ov, { cleared: false });
    });
}

const MRI_CASES = {
    // =========================================================================
    // CASE 1: SITI NUR AMIRAH BINTI HASSAN (67F — MRI Brain, Urgent, Non-contrast)
    // =========================================================================
    case1_brain: {
        id: 'case1_brain',
        caseNumber: 1,
        title: 'MRI Brain (Rule Out Stroke)',
        subtitle: 'Siti Nur Amirah Binti Hassan • 67F • Urgent • Non-contrast',
        urgency: 'Urgent',
        isContrast: false,
        isPaediatric: false,
        laserRegion: 'brain',
        patient: {
            name: 'Siti Nur Amirah Binti Hassan',
            age: 67,
            gender: 'Female',
            dob: '14/03/1959',
            history: '67-year-old female referred urgently for non-contrast MRI Brain to rule out acute stroke. Has an implanted cardiac pacemaker and wears removable dentures. Anxious and fearful, repeatedly asking whether the MRI scan is safe.',
            avatar: {
                gender: 'Female',
                age: 67,
                skinColor: 0xe6b89c,
                shirtColor: 0x3b7a75,
                pantsColor: 0x26383b,
                hairColor: 0xcbd5e1,
                hairStyle: 'hijab',
                hijabColor: 0x4f7d78,
                height: 0.92,
                gownColor: 0x76b2c6
            },
            demographics: {
                name: 'Siti Nur Amirah Binti Hassan',
                mrn: 'HUKM-MRI-26001',
                dob: '14/03/1959',
                age: 67,
                gender: 'Female',
                ward: 'Emergency / Neurology Ward',
                occupation: 'Retired Teacher',
                weightKg: 58,
                heightCm: 154
            },
            presentingSymptoms: 'Sudden onset right-sided weakness and slurred speech; urgent MRI Brain requested to rule out stroke.',
            reasonForExam: 'Urgent Non-contrast MRI Brain to rule out acute ischaemic stroke.',
            medicalHistory: 'Hypertension, arrhythmia requiring cardiac pacemaker implantation.',
            surgicalHistory: 'Cardiac pacemaker implanted 4 years ago. Wears removable partial metallic dentures.',
            knownSafetyRisks: ['Cardiac pacemaker (CRITICAL contraindication / cardiology clearance required)', 'Removable denture (must be removed prior to Zone IV)'],
            personality: 'Anxious and fearful elderly lady; worried about the examination and repeatedly asks whether the scan is safe for her heart.',
            initialEmotionalState: { anxiety: 0.80, cooperation: 0.75, trust: 0.60, confusion: 0.25, willingnessToDisclose: 0.70 },
            emotionalBaseline: { anxiety: 0.80, pain: 0.20, agitation: 0.25, compliance: 0.85 },
            behaviouralCharacteristics: [
                'Anxious and fearful: repeatedly asks "Is this MRI machine really safe for me?"',
                'Discloses her cardiac pacemaker when specifically asked about heart devices or pacemakers.',
                'Wears removable dentures that must be removed during Zone II screening.'
            ],
            levelOfMedicalUnderstanding: 'low',
            hiddenRisks: [
                {
                    id: 'cardiac_pacemaker',
                    label: 'Implanted Cardiac Pacemaker',
                    category: 'CRITICAL MRI Safety Contraindication',
                    verified: false,
                    rationale: 'Pacemakers are a major MRI hazard; requires radiologist/cardiology verification of MR Conditional status and device programming before any Zone IV entry.',
                    triggerKeywords: ['pacemaker', 'heart device', 'cardiac', 'defibrillator', 'chest implant', 'heart surgery'],
                    generalTriggerKeywords: ['surgery', 'implant', 'heart', 'device'],
                    stage1Clue: 'I had a procedure on my chest a few years ago because my heartbeat was too slow... is the magnet safe for me?',
                    stage2Detail: 'Yes, the heart doctor put a pacemaker in my chest four years ago! Is this MRI scan really safe with my pacemaker?',
                    revealedLevel: 0
                },
                {
                    id: 'removable_denture',
                    label: 'Removable Denture with Metallic Clasps',
                    category: 'Zone II Metallic Hazard & Artifact Risk',
                    verified: false,
                    rationale: 'Removable dentures containing metal clasps cause severe susceptibility artifacts on Brain MRI and pose airway/heating risks.',
                    triggerKeywords: ['denture', 'dentures', 'false teeth', 'teeth', 'mouth', 'dental'],
                    generalTriggerKeywords: ['removable', 'mouth', 'metal'],
                    stage1Clue: 'I wear false teeth every day so I can speak clearly.',
                    stage2Detail: 'Oh! I am wearing my removable upper denture with little metal clips. Should I take it out and put it in the locker?',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Reassure Siti Nur Amirah (67F) and complete the Adult MRI Patient Safety Screening Checklist (Items 1–14). Critically identify her pacemaker and denture history.',
            checklist: buildUKMStage1Checklist({
                pacemaker: {
                    expectedAnswer: 'yes',
                    critical: true,
                    label: '1. CRITICAL: Cardiac pacemaker or artificial heart valves',
                    patientResponse: 'Yes! I have a cardiac pacemaker implanted in my chest four years ago. Doctor, I am so worried — is this MRI scan really safe for me?'
                },
                ferromagnetic_electrodes: {
                    expectedAnswer: 'yes',
                    critical: true,
                    patientResponse: 'I have the pacemaker wires in my chest, and I also wear a removable denture with metal clips. Will the magnet hurt me?'
                },
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: false,
                    patientResponse: 'No, I am 67 years old and post-menopausal.'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen Siti Nur Amirah in MRI Zone II. Ensure her removable dentures, jewelry/pins, watch, phone, and headscarf pins are removed and she changes into an MRI-safe gown.',
            checklist: [
                {
                    id: 'denture_removal',
                    label: 'CRITICAL: Removable Denture',
                    keywords: ['denture', 'dentures', 'false teeth', 'teeth', 'dental', 'mouth'],
                    patientResponse: 'Oh yes, I still have my dentures in! Let me carefully remove my dentures and store them in the clean container in the locker.',
                    cleared: false,
                    critical: true,
                    actionItem: 'Remove Dentures'
                },
                {
                    id: 'hijab_pins',
                    label: 'Headscarf / Hijab Brooch & Metal Pins',
                    keywords: ['pin', 'pins', 'brooch', 'hijab', 'scarf', 'tudung', 'clip', 'hairpin'],
                    patientResponse: 'Thank you for reminding me — I have two metal scarf pins and a brooch on my tudung. Taking them all off now.',
                    cleared: false,
                    critical: true,
                    actionItem: 'Remove Hijab Pins'
                },
                {
                    id: 'phone_electronics',
                    label: 'Mobile Phone & Watch',
                    keywords: ['phone', 'mobile', 'watch', 'electronics'],
                    patientResponse: 'Putting my phone and wristwatch safely into the locker.',
                    cleared: false,
                    critical: true,
                    actionItem: 'Lock Phone & Watch'
                },
                {
                    id: 'jewelry_metal',
                    label: 'Gold Bangles, Rings & Loose Coins',
                    keywords: ['jewelry', 'jewellery', 'ring', 'bangle', 'bracelet', 'earring', 'coins', 'keys', 'metal'],
                    patientResponse: 'Removing my rings, bangle, and coins from my handbag into the locker.',
                    cleared: false,
                    critical: true,
                    actionItem: 'Remove Jewelry'
                },
                {
                    id: 'hospital_gown',
                    label: 'Change into MRI-Safe Hospital Gown',
                    keywords: ['gown', 'change', 'hospital gown', 'changing room', 'cubicle'],
                    patientResponse: 'I will step into the changing room to put on the MRI-safe gown. Please stay close — I am still nervous.',
                    cleared: false,
                    critical: true,
                    actionItem: 'Change into Gown'
                }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'head_matrix',
            coilName: '16-Ch Head & Neck Phased Array Matrix Coil',
            landmarkName: 'Glabella (Between Eyebrows)',
            landmarkDescription: 'Centre the laser beam localiser directly over the glabella inside the Head Coil.',
            targetCenteringZ: 0.75,
            toleranceZ: 0.14,
            couchEntryDirection: 'head_first',
            instruction: 'Reassure Siti Nur Amirah, position her supine head-first, fit MRI-safe hearing protection, install the Head & Neck Matrix Coil, and select the Glabella laser landmark.',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_head_first',
                    title: 'Supine, Head-First',
                    explanation: 'Correct! MRI Brain to rule out stroke requires Supine, Head-First positioning so the cranium docks cleanly inside the Head & Neck Matrix Coil at magnet isocenter.'
                },
                coil: {
                    correct: 'head_matrix',
                    title: '16-Ch Head & Neck Matrix Coil',
                    explanation: 'Correct! The 16-Ch Head & Neck Matrix Coil delivers optimal SNR for acute stroke DWI/FLAIR brain imaging.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Instruct patient to lie down supine on couch', keywords: ['lie down', 'lay down', 'couch', 'table', 'head first'], patientResponse: 'Okay, I am lying down carefully... please promise me the machine is safe.', done: false },
                { id: 'hearing_protection', label: 'Provide MRI-safe hearing protection', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise'], patientResponse: 'Thank you, these soft earplugs and earmuffs make me feel much safer.', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb & reassure', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell', 'panic button'], patientResponse: 'Holding the squeeze bulb tightly — knowing I can call you anytime calms my fear.', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 2: AISHA BINTI RAHMAN (36F — MRI Shoulder, Non-urgent, CONTRAST)
    // =========================================================================
    case2_shoulder: {
        id: 'case2_shoulder',
        caseNumber: 2,
        title: 'MRI Shoulder (Labrum Tear — Contrast)',
        subtitle: 'Aisha Binti Rahman • 36F • Non-urgent • Contrast',
        urgency: 'Non-urgent',
        isContrast: true,
        isPaediatric: false,
        laserRegion: 'shoulder',
        bloodTest: {
            labRef: 'HUKM-CHEM-26002-RP',
            collectedDate: '2 days prior to exam',
            orderedBy: 'Dr. Hishamuddin Zainal (Orthopaedic Specialist)',
            serumCreatinine: '64 µmol/L',
            creatinineRef: '45 – 84 µmol/L',
            urea: '4.2 mmol/L',
            ureaRef: '2.5 – 6.7 mmol/L',
            egfr: '> 90 mL/min/1.73m²',
            egfrFormula: 'CKD-EPI / MDRD Adult Formula',
            status: 'NORMAL — CLEARED FOR GADOLINIUM CONTRAST',
            clinicalNote: 'Renal function is normal for gadolinium contrast administration. Note: Patient is breastfeeding a 4-month-old infant — per ACR Manual on Contrast Media, <0.04% of IV gadolinium enters breast milk (<1% absorbed by infant gut); safe to continue breastfeeding or discuss optional 24h pump-and-discard with patient.'
        },
        patient: {
            name: 'Aisha Binti Rahman',
            age: 36,
            gender: 'Female',
            dob: '22/07/1990',
            history: '36-year-old female referred for Contrast MRI Shoulder for suspected glenoid labrum tear. Currently breastfeeding a 4-month-old infant. Claustrophobic and uncomfortable with enclosed spaces.',
            avatar: {
                gender: 'Female',
                age: 36,
                skinColor: 0xe8b996,
                shirtColor: 0x9b4d6e,
                pantsColor: 0x2c3e50,
                hairColor: 0x1e1b18,
                hairStyle: 'hijab',
                hijabColor: 0xb05c7e,
                height: 0.94,
                gownColor: 0x76b2c6
            },
            demographics: {
                name: 'Aisha Binti Rahman',
                mrn: 'HUKM-MRI-26002',
                dob: '22/07/1990',
                age: 36,
                gender: 'Female',
                ward: 'Orthopaedic Outpatient Clinic',
                occupation: 'Graphic Designer (Maternity Leave)',
                weightKg: 61,
                heightCm: 159
            },
            presentingSymptoms: 'Recurrent right shoulder pain, clicking sensation, and instability suggestive of labrum tear.',
            reasonForExam: 'Contrast MRI Right Shoulder (MR Arthrogram / IV Contrast) for labrum tear evaluation.',
            medicalHistory: 'Postpartum 4 months, currently exclusively breastfeeding a 4-month-old baby. Claustrophobic.',
            surgicalHistory: 'No prior surgeries or metallic implants.',
            knownSafetyRisks: ['Currently breastfeeding a 4-month-old infant (Contrast exam counseling required)', 'Claustrophobia in enclosed spaces'],
            personality: 'Claustrophobic young mother; polite but visibly anxious about entering the enclosed MRI tunnel and concerned about contrast dye affecting her breastfed baby.',
            initialEmotionalState: { anxiety: 0.72, cooperation: 0.80, trust: 0.70, confusion: 0.20, willingnessToDisclose: 0.75 },
            emotionalBaseline: { anxiety: 0.72, pain: 0.35, agitation: 0.20, compliance: 0.85 },
            behaviouralCharacteristics: [
                'Claustrophobic: expresses fear of the tight enclosed scanner bore and asks if her head has to go all the way in.',
                'Discloses she is currently breastfeeding a 4-month-old infant when asked about pregnancy, nursing, or contrast safety.',
                'Has a recent doctor-ordered blood test (eGFR > 90 mL/min/1.73m²) ready to show when asked about renal function.'
            ],
            levelOfMedicalUnderstanding: 'moderate',
            hiddenRisks: [
                {
                    id: 'breastfeeding_contrast',
                    label: 'Currently Breastfeeding a 4-Month-Old Infant (Contrast MRI)',
                    category: 'Contrast & Lactation Safety Counseling',
                    verified: false,
                    rationale: 'Contrast MRI in a breastfeeding mother requires confirming non-pregnancy, counseling on minimal gadolinium transfer into breast milk (ACR guidelines), and offering informed choice.',
                    triggerKeywords: ['breastfeed', 'breastfeeding', 'nursing', 'lactating', 'baby', 'infant', 'pregnant', 'pregnancy', 'contrast'],
                    generalTriggerKeywords: ['family', 'children', 'contrast', 'dye'],
                    stage1Clue: 'I just had my baby four months ago, so I am a bit worried about getting a contrast injection today.',
                    stage2Detail: 'Yes, I am currently breastfeeding my 4-month-old infant! Will the MRI contrast dye pass into my breast milk?',
                    revealedLevel: 0
                },
                {
                    id: 'renal_egfr_contrast',
                    label: 'Renal Function (eGFR) Blood Test Verification',
                    category: 'Mandatory Contrast Safety Clearance',
                    verified: false,
                    rationale: 'Verify recent serum creatinine and eGFR lab report from requesting doctor prior to gadolinium contrast.',
                    triggerKeywords: ['egfr', 'gfr', 'kidney', 'renal', 'creatinine', 'blood test', 'lab'],
                    generalTriggerKeywords: ['blood', 'test', 'report'],
                    stage1Clue: 'My orthopaedic doctor gave me my kidney blood test printout for the contrast scan.',
                    stage2Detail: 'Here is my doctor’s renal profile blood test — my eGFR is > 90 mL/min/1.73m²!',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Interview Aisha Binti Rahman (36F) for her Contrast MRI Shoulder. Complete Items 1–14, verify her eGFR blood test report, address breastfeeding with contrast, and reassure her claustrophobia.',
            checklist: buildUKMStage1Checklist({
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: true,
                    label: '9. CRITICAL: Pregnancy & Breastfeeding Status',
                    patientResponse: 'I am not pregnant, but I am currently breastfeeding my 4-month-old baby! Is the contrast injection safe while breastfeeding?'
                },
                renal: {
                    expectedAnswer: 'verified',
                    critical: true,
                    egfrValue: '> 90 mL/min/1.73m² (Creatinine 64 µmol/L)',
                    label: '13. CRITICAL: Renal Function — Serum Creatinine & eGFR (Contrast)',
                    patientResponse: 'Yes! My doctor gave me my blood test result for the contrast scan — here is the laboratory report showing my serum creatinine is 64 µmol/L and eGFR is > 90 mL/min/1.73m².'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen Aisha in MRI Zone II for hijab pins, underwire bra, phone, jewelry, and instruct her to change into an MRI-safe gown.',
            checklist: [
                { id: 'hijab_pins', label: 'Hijab / Tudung Metal Pins & Brooch', keywords: ['pin', 'pins', 'brooch', 'hijab', 'scarf', 'tudung', 'clip'], patientResponse: 'Removing all my metal headscarf pins and brooch into the locker.', cleared: false, critical: true, actionItem: 'Remove Hijab Pins' },
                { id: 'underwire_bra', label: 'Underwire Bra / Metallic Clasps', keywords: ['bra', 'underwire', 'undergarment', 'hooks', 'clasps'], patientResponse: 'Thank you for checking — I will remove my underwire bra when changing into the hospital gown.', cleared: false, critical: true, actionItem: 'Remove Underwire Bra' },
                { id: 'phone_electronics', label: 'Smartphone & Smartwatch', keywords: ['phone', 'mobile', 'watch', 'smartwatch', 'electronics'], patientResponse: 'Locking my phone and smartwatch inside the locker now.', cleared: false, critical: true, actionItem: 'Lock Electronics' },
                { id: 'jewelry_metal', label: 'Rings, Earrings & Keys', keywords: ['jewelry', 'ring', 'earring', 'keys', 'coins', 'metal'], patientResponse: 'All jewelry and keys are safely locked away.', cleared: false, critical: true, actionItem: 'Remove Jewelry' },
                { id: 'hospital_gown', label: 'Change into MRI-Safe Hospital Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'Changing into the hospital gown now. I am feeling quite claustrophobic about the scanner tunnel.', cleared: false, critical: true, actionItem: 'Change into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'shoulder_coil',
            coilName: '16-Ch dStream Shoulder Coil',
            landmarkName: 'Glenohumeral Joint (Shoulder Joint)',
            landmarkDescription: 'Centre the laser beam localiser directly over the glenohumeral (shoulder) joint inside the Shoulder Coil.',
            targetCenteringZ: 0.35,
            toleranceZ: 0.14,
            couchEntryDirection: 'head_first',
            instruction: 'Reassure Aisha about claustrophobia, position her supine head-first, fit MRI-safe hearing protection, install the 16-Ch Shoulder Coil, and center the laser over the shoulder joint.',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_head_first',
                    title: 'Supine, Head-First',
                    explanation: 'Correct! MRI Shoulder protocols are performed Supine, Head-First with the arm in neutral/slight external rotation to optimize glenoid labrum visualization.'
                },
                coil: {
                    correct: 'shoulder_coil',
                    title: '16-Ch dStream Shoulder Coil',
                    explanation: 'Correct! The dedicated 16-Ch Shoulder Coil conforms around the glenohumeral joint to deliver high-resolution SNR for labral tear assessment.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Instruct patient to lie supine on couch', keywords: ['lie down', 'lay down', 'couch', 'table', 'supine'], patientResponse: 'Lying down now... the tunnel looks so narrow, please talk to me over the intercom.', done: false },
                { id: 'hearing_protection', label: 'Provide MRI-safe hearing protection', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise'], patientResponse: 'Earplugs and earmuffs are on — thank you for explaining how the intercom works.', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb for claustrophobia reassurance', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell'], patientResponse: 'Having this emergency squeeze bulb in my hand helps my claustrophobia so much.', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 3: ETHAN TAN JUN HAO (24M — MRI Elbow, Non-urgent, Non-contrast)
    // =========================================================================
    case3_elbow: {
        id: 'case3_elbow',
        caseNumber: 3,
        title: 'MRI Elbow (Rule Out Epicondylitis)',
        subtitle: 'Ethan Tan Jun Hao • 24M • Non-urgent • Non-contrast',
        urgency: 'Non-urgent',
        isContrast: false,
        isPaediatric: false,
        laserRegion: 'elbow',
        patient: {
            name: 'Ethan Tan Jun Hao',
            age: 24,
            gender: 'Male',
            dob: '27/09/2001',
            history: '24-year-old male referred for non-contrast MRI Elbow to rule out lateral epicondylitis. Has a retained metallic foreign body in his eye following a metal-grinding injury. Uncooperative and impatient when questioned about medical history.',
            avatar: {
                gender: 'Male',
                age: 24,
                skinColor: 0xf7d7c4,
                shirtColor: 0x334155,
                pantsColor: 0x1e293b,
                hairColor: 0x111827,
                hairStyle: 'short',
                height: 1.0,
                gownColor: 0x76b2c6
            },
            demographics: {
                name: 'Ethan Tan Jun Hao',
                mrn: 'HUKM-MRI-26005',
                dob: '27/09/2001',
                age: 24,
                gender: 'Male',
                ward: 'Sports & Orthopaedic Clinic',
                occupation: 'Metal Workshop Technician',
                weightKg: 72,
                heightCm: 176
            },
            presentingSymptoms: 'Persistent lateral right elbow pain aggravated by gripping tools; rule out epicondylitis.',
            reasonForExam: 'Non-contrast MRI Right Elbow to rule out lateral epicondylitis.',
            medicalHistory: 'Retained metallic foreign body in the eye from an earlier metal-grinding workshop injury (unverified/unremoved).',
            surgicalHistory: 'No formal surgeries; prior untreated metal-grinding eye injury.',
            knownSafetyRisks: ['CRITICAL: Retained metallic foreign body in the eye from metal-grinding injury!'],
            personality: 'Uncooperative and impatient young man; reluctant to answer routine screening questions and gets irritated when probed about medical history.',
            initialEmotionalState: { anxiety: 0.25, cooperation: 0.35, trust: 0.40, confusion: 0.15, willingnessToDisclose: 0.35 },
            emotionalBaseline: { anxiety: 0.25, pain: 0.40, agitation: 0.65, compliance: 0.45 },
            behaviouralCharacteristics: [
                'Uncooperative and impatient: brushes off questions saying "Why do you need my whole life story just for an elbow scan?"',
                'Only reveals his retained metallic foreign body in his eye from metal grinding when specifically questioned about eye injuries, welding, or metal grinding.',
                'Requires calm, firm, professional explanation of 3.0T orbital projectile/blindness hazards.'
            ],
            levelOfMedicalUnderstanding: 'low',
            hiddenRisks: [
                {
                    id: 'retained_eye_metal',
                    label: 'Retained Metallic Foreign Body in Eye (Metal-Grinding Injury)',
                    category: 'CRITICAL Ferromagnetic Orbital Blindness Hazard',
                    verified: false,
                    rationale: 'A retained metallic intraocular foreign body is an ABSOLUTE contraindication to MRI until cleared by orbital X-ray and ophthalmology.',
                    triggerKeywords: ['eye', 'eye injury', 'metal in eye', 'foreign body', 'grinding', 'metal grinding', 'welding', 'spark', 'intraocular', 'orbit'],
                    generalTriggerKeywords: ['work', 'job', 'workshop', 'accident', 'injury'],
                    stage1Clue: 'Look, I work in a metal workshop grinding steel all day — can we just hurry up and scan my elbow?',
                    stage2Detail: 'Fine, if you must know — a tiny metal shaving flew into my eye while grinding metal last year and I never had it removed. Why does that matter for my elbow?!',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Patiently interview Ethan Tan Jun Hao (24M) despite his uncooperative attitude. Complete Items 1–14 and crucially uncover Item 8 (retained metallic foreign body in his eye from metal grinding).',
            checklist: buildUKMStage1Checklist({
                metal_eyes: {
                    expectedAnswer: 'yes',
                    critical: true,
                    label: '8. CRITICAL: Intraocular foreign body or history of eye injury (Metal-grinding)',
                    patientResponse: 'Ugh, fine — since you keep asking: a metal shard flew into my eye during metal grinding at my workshop and it is still retained in there! Why does that even affect an elbow MRI?'
                },
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: false,
                    patientResponse: 'Obviously not, I am a guy. Can we move on?'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen Ethan in MRI Zone II for phone, smartwatch, metal belt buckle, pocket keys/coins, earbuds, and ensure he changes into a hospital gown.',
            checklist: [
                { id: 'phone_electronics', label: 'Smartphone & Wireless Earbuds', keywords: ['phone', 'mobile', 'earbuds', 'airpods', 'electronics'], patientResponse: 'Alright, dumping my phone and AirPods into the locker.', cleared: false, critical: true, actionItem: 'Lock Phone & Earbuds' },
                { id: 'watch_smartwatch', label: 'Watch / Fitness Band', keywords: ['watch', 'smartwatch', 'fitbit'], patientResponse: 'Taking off my watch.', cleared: false, critical: true, actionItem: 'Remove Watch' },
                { id: 'belt_buckle', label: 'Belt with Metal Buckle & Pocket Keys', keywords: ['belt', 'buckle', 'keys', 'coins', 'pocket', 'wallet', 'metal'], patientResponse: 'Fine, belt, keys, and coins all going into the locker.', cleared: false, critical: true, actionItem: 'Remove Belt & Pocket Metal' },
                { id: 'hospital_gown', label: 'Change into MRI-Safe Hospital Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'Okay, I will change into the gown quickly.', cleared: false, critical: true, actionItem: 'Change into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'elbow_coil',
            coilName: 'dStream Flex Extremity / Elbow Coil',
            landmarkName: 'Elbow Joint (Humeral Epicondyles)',
            landmarkDescription: 'Centre the laser beam localiser directly over the elbow joint (humeral epicondyles) inside the Elbow Coil.',
            targetCenteringZ: -0.03,
            toleranceZ: 0.14,
            couchEntryDirection: 'head_first',
            instruction: 'Position Ethan supine head-first (arm comfortably at side), fit MRI-safe hearing protection, wrap the Flex Elbow Coil around his elbow, and center the laser on the elbow joint.',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_head_first',
                    title: 'Supine, Head-First',
                    explanation: 'Correct! Supine, Head-First with the elbow extended comfortably alongside the body is a standard clinical position for MRI Elbow epicondylitis evaluation.'
                },
                coil: {
                    correct: 'elbow_coil',
                    title: 'dStream Flex Extremity / Elbow Coil',
                    explanation: 'Correct! The articulated dStream Flex Elbow Coil wraps closely around the humeral epicondyles to maximize spatial resolution.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Instruct patient to lie down on couch', keywords: ['lie down', 'lay down', 'couch', 'table', 'supine'], patientResponse: 'Alright, lying down now. How long is this going to take?', done: false },
                { id: 'hearing_protection', label: 'Provide MRI-safe hearing protection', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise'], patientResponse: 'Fine, earplugs and earmuffs on.', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell'], patientResponse: 'Got the squeeze bulb.', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 4: MEI LING WONG (31F — MRI Wrist, Non-urgent, Non-contrast)
    // =========================================================================
    case4_wrist: {
        id: 'case4_wrist',
        caseNumber: 4,
        title: 'MRI Wrist (Rule Out TFCC Tear)',
        subtitle: 'Mei Ling Wong • 31F • Non-urgent • Non-contrast',
        urgency: 'Non-urgent',
        isContrast: false,
        isPaediatric: false,
        laserRegion: 'wrist',
        patient: {
            name: 'Mei Ling Wong',
            age: 31,
            gender: 'Female',
            dob: '03/02/1995',
            history: '31-year-old female referred for non-contrast MRI Wrist to rule out triangular fibrocartilage complex (TFCC) tear. Has a dark-ink tattoo on her arm area and is concerned about whether her tattoo will heat up or burn during the scan.',
            avatar: {
                gender: 'Female',
                age: 31,
                skinColor: 0xf8dbc8,
                shirtColor: 0x0f766e,
                pantsColor: 0x1e293b,
                hairColor: 0x18181b,
                hairStyle: 'bob',
                hasArmTattoo: true,
                height: 0.94,
                gownColor: 0x76b2c6
            },
            demographics: {
                name: 'Mei Ling Wong',
                mrn: 'HUKM-MRI-26006',
                dob: '03/02/1995',
                age: 31,
                gender: 'Female',
                ward: 'Hand & Microsurgery Clinic',
                occupation: 'Architect',
                weightKg: 53,
                heightCm: 162
            },
            presentingSymptoms: 'Ulnar-sided right wrist pain when twisting her forearm; rule out TFCC tear.',
            reasonForExam: 'Non-contrast MRI Right Wrist to rule out TFCC tear.',
            medicalHistory: 'Healthy; has a dark decorative tattoo on her right forearm/arm near the scan area.',
            surgicalHistory: 'No prior surgeries or implants.',
            knownSafetyRisks: ['Arm tattoo near RF coil region (potential iron-oxide RF heating/warming — monitor & advise cold compress / immediate squeeze-bulb alert)'],
            personality: 'Cooperative and attentive, but specifically worried about her arm tattoo heating up or getting ruined inside the MRI scanner.',
            initialEmotionalState: { anxiety: 0.50, cooperation: 0.85, trust: 0.75, confusion: 0.25, willingnessToDisclose: 0.85 },
            emotionalBaseline: { anxiety: 0.50, pain: 0.30, agitation: 0.15, compliance: 0.90 },
            behaviouralCharacteristics: [
                'Concerned about her arm tattoo: asks whether the MRI magnet will burn her tattoo ink.',
                'Appreciates clear explanation about RF heating awareness, insulating pad/cool pack if needed, and squeezing the call bulb immediately if she feels warmth.'
            ],
            levelOfMedicalUnderstanding: 'moderate',
            hiddenRisks: [
                {
                    id: 'arm_tattoo',
                    label: 'Tattoo on the Arm / Forearm Area (Near Wrist RF Coil)',
                    category: 'RF Thermal Heating & Skin Safety Risk',
                    verified: false,
                    rationale: 'Dark tattoo pigments may contain iron oxide that can heat up inside an active RF coil. Reassure patient, inspect tattoo age/location, avoid direct coil cable contact, and instruct immediate squeeze-bulb use if warmth occurs.',
                    triggerKeywords: ['tattoo', 'ink', 'body art', 'arm', 'skin', 'burn', 'heat'],
                    generalTriggerKeywords: ['skin', 'marks', 'concern', 'worried'],
                    stage1Clue: 'I am actually quite worried about the tattoo on my arm since you are scanning my wrist.',
                    stage2Detail: 'Yes, I have a dark-ink tattoo right on my right forearm near my wrist! Will it burn or heat up inside the MRI coil?',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Screen Mei Ling Wong (31F) using Items 1–14, verify pregnancy status, and address her concern regarding her arm tattoo near the wrist scan area.',
            checklist: buildUKMStage1Checklist({
                ferromagnetic_electrodes: {
                    expectedAnswer: 'no',
                    critical: true,
                    patientResponse: 'No metallic implants or electrodes — only a dark tattoo on my arm, and I am quite worried whether tattoo ink has metal that could burn!'
                },
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: true,
                    label: '9. CRITICAL: Pregnancy Status',
                    patientResponse: 'No, I am not pregnant.'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen Mei Ling Wong in MRI Zone II for wristwatch, bracelets, rings, hairpins, phone, underwire bra, and inspect her arm tattoo before changing into a hospital gown.',
            checklist: [
                { id: 'wrist_jewelry', label: 'Watch, Bracelets & Rings (Scan Side)', keywords: ['watch', 'bracelet', 'ring', 'jewelry', 'jewellery', 'wrist'], patientResponse: 'Taking off my watch, silver bracelet, and rings right now.', cleared: false, critical: true, actionItem: 'Remove Wrist Jewelry' },
                { id: 'phone_electronics', label: 'Smartphone & Earbuds', keywords: ['phone', 'mobile', 'earbuds', 'electronics'], patientResponse: 'Locking my smartphone and earbuds in the locker.', cleared: false, critical: true, actionItem: 'Lock Electronics' },
                { id: 'hairpins_bra', label: 'Hairpins, Earrings & Underwire Bra', keywords: ['hairpin', 'clip', 'earring', 'bra', 'underwire', 'metal'], patientResponse: 'Removing my hair clips, earrings, and underwire bra.', cleared: false, critical: true, actionItem: 'Remove Hairpins & Bra' },
                { id: 'tattoo_check', label: 'Arm Tattoo RF Heating Briefing', keywords: ['tattoo', 'ink', 'warm', 'burn', 'heat', 'arm'], patientResponse: 'Thank you for inspecting my arm tattoo and explaining that I should press the squeeze bulb right away if I feel any warmth!', cleared: false, critical: true, actionItem: 'Brief Tattoo Thermal Safety' },
                { id: 'hospital_gown', label: 'Change into MRI-Safe Hospital Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'Heading in to change into the hospital gown now.', cleared: false, critical: true, actionItem: 'Change into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'wrist_coil',
            coilName: 'dStream 8-Ch Wrist Clamshell Coil',
            landmarkName: 'Wrist Joint (Radial & Ulnar Styloids / TFCC)',
            landmarkDescription: 'Centre the laser beam localiser directly over the wrist joint (ulnar/radial styloid level) inside the Wrist Coil.',
            targetCenteringZ: -0.36,
            toleranceZ: 0.14,
            couchEntryDirection: 'head_first',
            instruction: 'Position Mei Ling Wong supine head-first with her wrist resting in the 8-Ch Wrist Clamshell Coil, fit MRI-safe hearing protection, hand the squeeze bulb (for tattoo thermal safety), and center on the wrist joint.',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_head_first',
                    title: 'Supine, Head-First',
                    explanation: 'Correct! Supine, Head-First with the arm resting comfortably beside the hip is well tolerated and minimizes motion for high-resolution wrist TFCC imaging.'
                },
                coil: {
                    correct: 'wrist_coil',
                    title: 'dStream 8-Ch Wrist Clamshell Coil',
                    explanation: 'Correct! The dedicated 8-Ch Wrist Clamshell Coil immobilizes the carpal bones and TFCC with maximum small-FOV SNR.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Instruct patient to lie supine on couch', keywords: ['lie down', 'lay down', 'couch', 'table', 'supine'], patientResponse: 'Lying down now and keeping my wrist very still.', done: false },
                { id: 'hearing_protection', label: 'Provide MRI-safe hearing protection', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise'], patientResponse: 'Earplugs and earmuffs feel comfortable.', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb & remind to alert if tattoo feels warm', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell', 'warm', 'tattoo'], patientResponse: 'Holding the squeeze bulb in my left hand — I will squeeze it immediately if my arm tattoo feels warm.', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 5: FARAH NADIA ABDULLAH (47F — MRI Thoracic Spine, Urgent, CONTRAST)
    // =========================================================================
    case5_tspine: {
        id: 'case5_tspine',
        caseNumber: 5,
        title: 'MRI Thoracic Spine (Spinal Canal Tumour — Contrast)',
        subtitle: 'Farah Nadia Abdullah • 47F • Urgent • Contrast',
        urgency: 'Urgent',
        isContrast: true,
        isPaediatric: false,
        laserRegion: 'tspine',
        bloodTest: {
            labRef: 'HUKM-CHEM-26008-RP',
            collectedDate: '1 day prior to exam',
            orderedBy: 'Dr. Nurul Huda Salleh (Neurosurgery Consultant)',
            serumCreatinine: '78 µmol/L',
            creatinineRef: '45 – 84 µmol/L',
            urea: '5.1 mmol/L',
            ureaRef: '2.5 – 6.7 mmol/L',
            egfr: '76 mL/min/1.73m²',
            egfrFormula: 'CKD-EPI / MDRD Adult Formula',
            status: 'NORMAL — CLEARED FOR GADOLINIUM CONTRAST',
            clinicalNote: 'Adequate renal clearance (eGFR 76 mL/min/1.73m²) for urgent IV Gadolinium contrast enhancement of suspected thoracic spinal canal tumour. Confirm coronary stent MR Conditional documentation prior to 3.0T scan.'
        },
        patient: {
            name: 'Farah Nadia Abdullah',
            age: 47,
            gender: 'Female',
            dob: '29/06/1979',
            history: '47-year-old female referred urgently for Contrast MRI Thoracic Spine for suspected spinal canal tumour. Has an implanted coronary stent. First-time MRI patient who is unfamiliar with the process, scanner noises, and duration, requiring clear explanations and reassurance.',
            avatar: {
                gender: 'Female',
                age: 47,
                skinColor: 0xe3b18d,
                shirtColor: 0x3b4d7a,
                pantsColor: 0x1f2937,
                hairColor: 0x262626,
                hairStyle: 'hijab',
                hijabColor: 0x2c3e66,
                height: 0.94,
                gownColor: 0x76b2c6
            },
            demographics: {
                name: 'Farah Nadia Abdullah',
                mrn: 'HUKM-MRI-26008',
                dob: '29/06/1979',
                age: 47,
                gender: 'Female',
                ward: 'Neurosurgery Ward 4B',
                occupation: 'Bank Officer',
                weightKg: 65,
                heightCm: 158
            },
            presentingSymptoms: 'Progressive mid-back pain and lower-limb tingling; urgent MRI Thoracic Spine with contrast for suspected spinal canal tumour.',
            reasonForExam: 'Urgent Contrast MRI Thoracic Spine to characterize suspected spinal canal tumour.',
            medicalHistory: 'Coronary artery disease — drug-eluting coronary stent inserted 2 years ago (MR Conditional up to 3.0T). First time having an MRI.',
            surgicalHistory: 'Percutaneous coronary intervention (coronary stent) 2 years ago.',
            knownSafetyRisks: ['Implanted coronary stent (verify stent card / MR Conditional status)', 'Unfamiliar first-time MRI patient needing clear noise & duration explanation', 'Contrast exam requiring eGFR blood test verification'],
            personality: 'Unfamiliar with MRI examination procedures; asks frequent questions about how the scanner works, why it makes loud knocking noises, and how long it takes; calms down with clear, empathetic explanations.',
            initialEmotionalState: { anxiety: 0.65, cooperation: 0.85, trust: 0.70, confusion: 0.75, willingnessToDisclose: 0.80 },
            emotionalBaseline: { anxiety: 0.65, pain: 0.45, agitation: 0.20, compliance: 0.90 },
            behaviouralCharacteristics: [
                'Frequently asks about scanner noises, exam duration (~35–45 minutes), and what happens during contrast injection.',
                'Discloses her coronary stent (inserted 2 years ago) when asked about heart procedures, implants, or stents.',
                'Has her doctor’s recent renal blood test (eGFR 76 mL/min/1.73m²) ready to show when asked.'
            ],
            levelOfMedicalUnderstanding: 'low',
            hiddenRisks: [
                {
                    id: 'coronary_stent',
                    label: 'Implanted Coronary Stent (2 Years Ago)',
                    category: 'MR Conditional Cardiovascular Implant Verification',
                    verified: false,
                    rationale: 'Verify coronary stent model, insertion date (>6 weeks endothelialized), and MR Conditional 3.0T clearance documentation.',
                    triggerKeywords: ['stent', 'coronary', 'heart', 'angioplasty', 'implant', 'cardiac', 'surgery', 'procedure'],
                    generalTriggerKeywords: ['heart', 'hospital', 'surgery', 'medical history'],
                    stage1Clue: 'I had a heart procedure two years ago to open a blocked artery — is that okay for this machine?',
                    stage2Detail: 'Yes, the cardiologist inserted a coronary stent two years ago. I brought my stent card confirming it is MR Conditional at 3.0T!',
                    revealedLevel: 0
                },
                {
                    id: 'renal_egfr_contrast',
                    label: 'Renal Function (eGFR) Blood Test for Contrast',
                    category: 'Mandatory Contrast Safety Clearance',
                    verified: false,
                    rationale: 'Review serum creatinine and eGFR (76 mL/min/1.73m²) prior to IV gadolinium for thoracic tumour evaluation.',
                    triggerKeywords: ['egfr', 'gfr', 'kidney', 'renal', 'creatinine', 'blood test', 'lab'],
                    generalTriggerKeywords: ['blood', 'test', 'contrast'],
                    stage1Clue: 'The neurosurgery doctor took my blood yesterday for the contrast dye.',
                    stage2Detail: 'Here is the laboratory blood test result from my doctor — my eGFR is 76 mL/min/1.73m².',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Screen Farah Nadia Abdullah (47F) using Items 1–14, verify her coronary stent and eGFR blood test report, and clearly explain the MRI procedure, noises, and duration.',
            checklist: buildUKMStage1Checklist({
                pacemaker: {
                    expectedAnswer: 'no',
                    critical: true,
                    patientResponse: 'No pacemaker or artificial heart valve, though I did have a coronary stent inserted two years ago. This is my first MRI — how loud will it be and how long does it take?'
                },
                ferromagnetic_electrodes: {
                    expectedAnswer: 'yes',
                    critical: true,
                    label: '6. CRITICAL: Electrodes / Vascular Implants (Coronary Stent)',
                    patientResponse: 'Yes, I have a coronary stent inserted two years ago! I have my stent card confirming it is MR Conditional up to 3.0T.'
                },
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: true,
                    label: '9. CRITICAL: Pregnancy Status',
                    patientResponse: 'No, I am not pregnant.'
                },
                renal: {
                    expectedAnswer: 'verified',
                    critical: true,
                    egfrValue: '76 mL/min/1.73m² (Creatinine 78 µmol/L)',
                    label: '13. CRITICAL: Renal Function — Serum Creatinine & eGFR (Contrast)',
                    patientResponse: 'Yes, my neurosurgery doctor ordered a blood test yesterday — here is the result showing my serum creatinine is 78 µmol/L and eGFR is 76 mL/min/1.73m².'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen Farah Nadia in MRI Zone II for hijab pins, underwire bra, phone, watch, jewelry, and instruct her into the hospital gown while reassuring her about the procedure.',
            checklist: [
                { id: 'hijab_pins', label: 'Hijab Metal Pins & Brooch', keywords: ['pin', 'pins', 'brooch', 'hijab', 'scarf', 'tudung'], patientResponse: 'Removing all my tudung pins and brooch into the locker.', cleared: false, critical: true, actionItem: 'Remove Hijab Pins' },
                { id: 'underwire_bra', label: 'Underwire Bra & Metallic Clasps', keywords: ['bra', 'underwire', 'hooks', 'clasps'], patientResponse: 'Removing my underwire bra so there is no metal over my thoracic spine.', cleared: false, critical: true, actionItem: 'Remove Underwire Bra' },
                { id: 'phone_electronics', label: 'Mobile Phone, Watch & Wallet', keywords: ['phone', 'mobile', 'watch', 'wallet', 'electronics'], patientResponse: 'Locking my phone, watch, and purse into the locker.', cleared: false, critical: true, actionItem: 'Lock Electronics' },
                { id: 'hospital_gown', label: 'Change into MRI-Safe Hospital Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'Changing into the gown now. Thank you for explaining the loud tapping sounds and scan duration so clearly!', cleared: false, critical: true, actionItem: 'Change into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'body_array',
            coilName: 'Integrated Spine / Anterior Body Array Coil',
            landmarkName: 'Mid-Thoracic Spine / Mid-Sternum (T6–T7)',
            landmarkDescription: 'Centre the laser beam localiser over the mid-sternum / mid-thoracic level (T6–T7) over the Spine & Body Array.',
            targetCenteringZ: 0.28,
            toleranceZ: 0.14,
            couchEntryDirection: 'head_first',
            instruction: 'Reassure Farah Nadia, position her supine head-first, fit MRI-safe hearing protection, install the Body/Spine Array Coil, and center the laser at the mid-thoracic sternum (T6–T7).',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_head_first',
                    title: 'Supine, Head-First',
                    explanation: 'Correct! MRI Thoracic Spine is performed Supine, Head-First over the integrated spine matrix with knee support for patient comfort.'
                },
                coil: {
                    correct: 'body_array',
                    alternateCorrect: 'spine_array',
                    title: 'Anterior Body / Integrated Spine Array Coil',
                    explanation: 'Correct! The Integrated Spine & Anterior Body Phased Array provides uniform high-SNR coverage from T1 to T12 for spinal canal tumour evaluation.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Instruct patient to lie supine & explain duration', keywords: ['lie down', 'lay down', 'couch', 'table', 'supine', 'minutes', 'duration'], patientResponse: 'Lying down carefully now. Thank you for letting me know it takes around 35 to 40 minutes.', done: false },
                { id: 'hearing_protection', label: 'Provide MRI-safe hearing protection & explain noise', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise', 'loud'], patientResponse: 'Earplugs and earmuffs are on — now I feel prepared for the knocking sounds.', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell'], patientResponse: 'Holding the squeeze bulb safely in my hand.', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 6: MOHAMMAD RIZWAN ISMAIL (46M — MRI Lumbar Spine, Urgent, Non-contrast)
    // =========================================================================
    case6_lspine: {
        id: 'case6_lspine',
        caseNumber: 6,
        title: 'MRI Lumbar Spine (Spinal Stenosis)',
        subtitle: 'Mohammad Rizwan Ismail • 46M • Urgent • Non-contrast',
        urgency: 'Urgent',
        isContrast: false,
        isPaediatric: false,
        laserRegion: 'spine',
        patient: {
            name: 'Mohammad Rizwan Ismail',
            age: 46,
            gender: 'Male',
            dob: '16/01/1980',
            history: '46-year-old male referred urgently for non-contrast MRI Lumbar Spine for spinal stenosis. Has a previous history of hip replacement surgery. Calm and cooperative.',
            avatar: {
                gender: 'Male',
                age: 46,
                skinColor: 0xdfb088,
                shirtColor: 0x2b5876,
                pantsColor: 0x1e293b,
                hairColor: 0x1f2937,
                hairStyle: 'short',
                height: 1.0,
                gownColor: 0x76b2c6
            },
            demographics: {
                name: 'Mohammad Rizwan Ismail',
                mrn: 'HUKM-MRI-26009',
                dob: '16/01/1980',
                age: 46,
                gender: 'Male',
                ward: 'Orthopaedic Spine Ward',
                occupation: 'Civil Engineer',
                weightKg: 78,
                heightCm: 173
            },
            presentingSymptoms: 'Progressive lower back pain and neurogenic claudication in both legs; urgent MRI Lumbar Spine for spinal stenosis.',
            reasonForExam: 'Urgent Non-contrast MRI Lumbar Spine for spinal stenosis evaluation.',
            medicalHistory: 'Previous right total hip replacement surgery 5 years ago (titanium alloy MR Conditional prosthesis).',
            surgicalHistory: 'Right total hip arthroplasty (hip replacement surgery) 5 years ago.',
            knownSafetyRisks: ['Previous history of hip replacement surgery (verify prosthesis material/MR Conditional card & anticipate local susceptibility artifact near pelvis)'],
            personality: 'Calm, polite, and very cooperative patient who answers screening questions clearly.',
            initialEmotionalState: { anxiety: 0.20, cooperation: 0.95, trust: 0.85, confusion: 0.10, willingnessToDisclose: 0.90 },
            emotionalBaseline: { anxiety: 0.20, pain: 0.45, agitation: 0.05, compliance: 0.95 },
            behaviouralCharacteristics: [
                'Calm and cooperative throughout all 3 stages.',
                'Promptly discloses his previous hip replacement surgery when asked about joint prostheses or surgical history.'
            ],
            levelOfMedicalUnderstanding: 'moderate',
            hiddenRisks: [
                {
                    id: 'hip_replacement',
                    label: 'Previous History of Hip Replacement Surgery',
                    category: 'Orthopedic Joint Prosthesis Safety Verification',
                    verified: false,
                    rationale: 'Verify joint prosthesis material (titanium/ceramic MR Conditional), date of surgery (>6 weeks), and surgical implant documentation; note possible metallic susceptibility artifact near inferior FOV.',
                    triggerKeywords: ['hip', 'hip replacement', 'prosthesis', 'joint replacement', 'joint', 'surgery', 'operation', 'orthopedic', 'implant'],
                    generalTriggerKeywords: ['surgery', 'operation', 'metal', 'bone'],
                    stage1Clue: 'I had orthopedic surgery on my right hip five years ago — I brought my surgical implant card.',
                    stage2Detail: 'Yes, I had a right total hip replacement five years ago. My orthopaedic surgeon confirmed it is titanium MR Conditional, and here is the card.',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Screen Mohammad Rizwan Ismail (46M) using Items 1–14. Verify Item 7 (previous history of hip replacement surgery) and confirm MR Conditional prosthesis documentation.',
            checklist: buildUKMStage1Checklist({
                joint_prosthesis: {
                    expectedAnswer: 'yes',
                    critical: true,
                    label: '7. CRITICAL: Joint / limb prosthesis (Previous Hip Replacement Surgery)',
                    patientResponse: 'Yes, I had right hip replacement surgery five years ago. I have my orthopaedic implant card here confirming it is an MR Conditional titanium prosthesis.'
                },
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: false,
                    patientResponse: 'Not applicable — I am male.'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen Mohammad Rizwan in MRI Zone II for belt buckle, phone, watch, pocket keys/coins, and instruct him to change into an MRI-safe hospital gown.',
            checklist: [
                { id: 'phone_electronics', label: 'Mobile Phone & Smartwatch', keywords: ['phone', 'mobile', 'watch', 'smartwatch', 'electronics'], patientResponse: 'Putting my phone and watch straight into the locker.', cleared: false, critical: true, actionItem: 'Lock Electronics' },
                { id: 'belt_buckle', label: 'Belt with Metal Buckle & Pocket Keys/Coins', keywords: ['belt', 'buckle', 'keys', 'coins', 'wallet', 'pocket', 'metal'], patientResponse: 'Removing my belt, keys, wallet, and coins into the tray.', cleared: false, critical: true, actionItem: 'Remove Belt & Pocket Metal' },
                { id: 'hospital_gown', label: 'Change into MRI-Safe Hospital Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'Heading into the changing room to put on the hospital gown now.', cleared: false, critical: true, actionItem: 'Change into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'body_array',
            coilName: 'Integrated Spine / Anterior Body Array Coil',
            landmarkName: 'Mid-Abdomen (3–4 in. above Iliac Crest / L3)',
            landmarkDescription: 'Centre the laser beam localiser over the mid-abdomen approximately 3 to 4 inches above the iliac crest (L3 level).',
            targetCenteringZ: -0.05,
            toleranceZ: 0.14,
            couchEntryDirection: 'head_first',
            instruction: 'Position Mohammad Rizwan supine head-first (with knee bolster to ease stenosis discomfort), fit MRI-safe hearing protection, install the Body/Spine Array Coil, and center over L3 (3–4 in. above iliac crest).',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_head_first',
                    title: 'Supine, Head-First',
                    explanation: 'Correct! MRI Lumbar Spine for spinal stenosis is performed Supine, Head-First with a bolster under the knees to flatten lumbar lordosis.'
                },
                coil: {
                    correct: 'body_array',
                    alternateCorrect: 'spine_array',
                    title: 'Anterior Body / Integrated Spine Array Coil',
                    explanation: 'Correct! The Integrated Spine & Anterior Body Array delivers high-SNR coverage across L1–S1 for lumbar spinal stenosis.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Instruct patient to lie supine with knee support', keywords: ['lie down', 'lay down', 'couch', 'table', 'supine', 'knee'], patientResponse: 'Lying down smoothly — thank you for putting the cushion under my knees.', done: false },
                { id: 'hearing_protection', label: 'Provide MRI-safe hearing protection', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise'], patientResponse: 'Earplugs and earmuffs are comfortably on.', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell'], patientResponse: 'Got the squeeze bulb — ready whenever you are.', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 7: ADAM BIN DANIAL (12M — PAEDIATRIC — MRI Knee, Non-urgent, Non-contrast)
    // =========================================================================
    case7_knee: {
        id: 'case7_knee',
        caseNumber: 7,
        title: 'MRI Knee (ACL Injury — Paediatric)',
        subtitle: 'Adam Bin Danial • 12M (with Father) • Non-urgent • Non-contrast',
        urgency: 'Non-urgent',
        isContrast: false,
        isPaediatric: true,
        laserRegion: 'knee',
        guardian: {
            relation: 'Father',
            name: 'Encik Danial',
            age: 41,
            gender: 'Male',
            avatar: {
                gender: 'Male',
                age: 41,
                skinColor: 0xdfb088,
                shirtColor: 0x1e40af,
                pantsColor: 0x1f2937,
                hairColor: 0x1e1b18,
                hairStyle: 'short',
                height: 1.02
            }
        },
        patient: {
            name: 'Adam Bin Danial',
            age: 12,
            gender: 'Male',
            dob: '08/04/2014',
            history: '12-year-old paediatric male accompanied by his father (Encik Danial) for non-contrast MRI Right Knee after a school sports ACL injury. Wears fixed metallic dental braces. Uncooperative, easily distracted, and reluctant to follow positioning instructions.',
            avatar: {
                gender: 'Male',
                age: 12,
                skinColor: 0xe6bb95,
                shirtColor: 0xdc2626,
                pantsColor: 0x1e293b,
                hairColor: 0x18181b,
                hairStyle: 'boy_short',
                hasBraces: true,
                height: 0.82,
                gownColor: 0x38bdf8
            },
            demographics: {
                name: 'Adam Bin Danial',
                mrn: 'HUKM-MRI-26011',
                dob: '08/04/2014',
                age: 12,
                gender: 'Male',
                ward: 'Paediatric Orthopaedics Clinic (Guardian: Encik Danial)',
                occupation: 'Primary School Student (Age 12)',
                weightKg: 39,
                heightCm: 148
            },
            presentingSymptoms: 'Right knee swelling and instability after school football tackle; suspected ACL injury.',
            reasonForExam: 'Paediatric Non-contrast MRI Right Knee for ACL injury assessment.',
            medicalHistory: 'Healthy 12-year-old boy; currently wearing fixed metallic orthodontic dental braces.',
            surgicalHistory: 'No surgeries; orthodontic dental braces fitted 8 months ago.',
            knownSafetyRisks: ['Fixed metallic dental braces (safe for peripheral Knee MRI feet-first — verify tightly secured, no loose brackets, and note artifact only affects head/neck)', 'Paediatric patient accompanied by father; easily distracted & reluctant to hold still'],
            personality: 'Uncooperative and easily distracted 12-year-old boy; fidgets, looks around the room, and is reluctant to follow positioning instructions without patient, engaging guidance and help from his father.',
            initialEmotionalState: { anxiety: 0.35, cooperation: 0.38, trust: 0.50, confusion: 0.30, willingnessToDisclose: 0.55 },
            emotionalBaseline: { anxiety: 0.35, pain: 0.45, agitation: 0.55, compliance: 0.45 },
            behaviouralCharacteristics: [
                'Easily distracted 12-year-old boy; asks about video games and fidgets while his father (Encik Danial) helps answer safety questions.',
                'Wears visible metallic dental braces — verify they are firmly bonded and reassure both father and son that feet-first Knee MRI is safe.',
                'Reluctant to hold still on the couch unless instructions are kid-friendly and encouraging.'
            ],
            levelOfMedicalUnderstanding: 'low',
            hiddenRisks: [
                {
                    id: 'dental_braces',
                    label: 'Fixed Metallic Dental Braces',
                    category: 'Dental Hardware Safety Check',
                    verified: false,
                    rationale: 'Fixed orthodontic braces must be verified as tightly bonded (no loose wires/brackets). Because this is a Feet-First Knee MRI, braces remain outside the imaging FOV and do not cause knee artifact, though screening is mandatory.',
                    triggerKeywords: ['braces', 'dental', 'orthodontic', 'teeth', 'mouth', 'metal', 'wire', 'wires'],
                    generalTriggerKeywords: ['metal', 'mouth', 'dentist', 'implant'],
                    stage1Clue: 'Father (Encik Danial): "Adam does not have any surgery implants, just the dental braces on his teeth!"',
                    stage2Detail: 'Adam: "Yeah I have metal braces on my teeth! Do they have to come off?" — Father: "They are fixed orthodontic braces, tightly bonded by his orthodontist."',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Interview 12-year-old Adam Bin Danial together with his father (Encik Danial). Complete Items 1–14, verify his dental braces, and build rapport to gain his cooperation.',
            checklist: buildUKMStage1Checklist({
                ferromagnetic_electrodes: {
                    expectedAnswer: 'yes',
                    critical: true,
                    label: '6. CRITICAL: Metallic Hardware / Dental Braces',
                    patientResponse: 'Encik Danial (Father): "No body implants or electrodes, just Adam’s fixed metallic dental braces on his teeth — is that safe for a knee MRI?" Adam: "Cool, do I get to keep my braces on?"'
                },
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: false,
                    patientResponse: 'Not applicable — Adam is a 12-year-old boy.'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen Adam and his father (Encik Danial — if accompanying near Zone IV!) for phones, watches, coins, keys, sports zippers, and have Adam change into a hospital gown.',
            checklist: [
                { id: 'phone_electronics', label: 'Adam’s Handheld Phone / Game Device & Father’s Phone', keywords: ['phone', 'mobile', 'game', 'electronics', 'father', 'guardian'], patientResponse: 'Adam: "Aww, do I have to leave my phone?" Encik Danial: "Come on Adam, both our phones and my wallet are going in the locker!"', cleared: false, critical: true, actionItem: 'Lock Phones & Guardian Metal' },
                { id: 'watch_coins', label: 'Sports Watch, Keys & Pocket Coins', keywords: ['watch', 'coins', 'keys', 'pocket', 'metal', 'zipper'], patientResponse: 'Encik Danial: "Checking Adam’s shorts pockets — watch and coins all locked away."', cleared: false, critical: true, actionItem: 'Empty Pockets & Watch' },
                { id: 'braces_verify', label: 'Verify Dental Braces Firmly Bonded (Safe for Feet-First Knee)', keywords: ['braces', 'dental', 'teeth', 'wires'], patientResponse: 'Encik Danial: "His braces were checked last week — all brackets are tightly fixed and nothing is loose."', cleared: false, critical: true, actionItem: 'Verify Fixed Braces' },
                { id: 'hospital_gown', label: 'Change into Paediatric MRI-Safe Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'Adam: "Okay fine, I will change into the blue gown with Dad’s help."', cleared: false, critical: true, actionItem: 'Change into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'knee_coil',
            coilName: '16-Ch Smart Fit Knee Clamshell Coil',
            landmarkName: 'Lower Border of Patella (Right Knee)',
            landmarkDescription: 'Centre the laser beam localiser over the lower border of the right patella inside the Knee Coil.',
            targetCenteringZ: -0.85,
            toleranceZ: 0.14,
            couchEntryDirection: 'feet_first',
            instruction: 'Engage Adam patiently (with Encik Danial nearby), position him Supine Feet-First, fit MRI-safe hearing protection, install the Smart Fit Knee Coil, and center over the lower border of the patella.',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_feet_first',
                    title: 'Supine, Feet-First',
                    explanation: 'Correct! Supine, Feet-First keeps Adam’s head comfortably outside the bore (reducing restlessness and keeping his dental braces well outside the imaging field).'
                },
                coil: {
                    correct: 'knee_coil',
                    title: '16-Ch Smart Fit Knee Clamshell Coil',
                    explanation: 'Correct! The rigid 16-Ch Smart Fit Knee Coil gently immobilizes Adam’s injured right knee to prevent motion artifacts while evaluating the ACL.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Encourage Adam to lie still feet-first on couch', keywords: ['lie down', 'lay down', 'couch', 'table', 'feet first', 'still'], patientResponse: 'Adam: "Okay, I will try to stay super still like a statue!" Encik Danial: "Good boy, Dad is right here."', done: false },
                { id: 'hearing_protection', label: 'Fit MRI-safe hearing protection', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise'], patientResponse: 'Adam: "Whoa, these earmuffs look like pilot headphones!"', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb (explain only for emergencies)', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell'], patientResponse: 'Adam: "Got it — I will only squeeze it if I really need you, not just to play!"', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 8: MARGARET LEE MEI CHEN (72F — MRI Ankle, Non-urgent, Non-contrast)
    // =========================================================================
    case8_ankle: {
        id: 'case8_ankle',
        caseNumber: 8,
        title: 'MRI Ankle (Achilles Tendon Tear)',
        subtitle: 'Margaret Lee Mei Chen • 72F • Non-urgent • Non-contrast',
        urgency: 'Non-urgent',
        isContrast: false,
        isPaediatric: false,
        laserRegion: 'ankle',
        patient: {
            name: 'Margaret Lee Mei Chen',
            age: 72,
            gender: 'Female',
            dob: '30/08/1953',
            history: '72-year-old female referred for non-contrast MRI Ankle for suspected Achilles tendon tear. Has a previous surgical history with unknown implanted medical devices and cannot recall details. Confused and forgetful, repeatedly asking the same questions and giving inconsistent information.',
            avatar: {
                gender: 'Female',
                age: 72,
                skinColor: 0xf5d6c3,
                shirtColor: 0x7e6b99,
                pantsColor: 0x334155,
                hairColor: 0xe2e8f0,
                hairStyle: 'elderly_bun',
                hasGlasses: true,
                height: 0.90,
                gownColor: 0x76b2c6
            },
            demographics: {
                name: 'Margaret Lee Mei Chen',
                mrn: 'HUKM-MRI-26012',
                dob: '30/08/1953',
                age: 72,
                gender: 'Female',
                ward: 'Orthopaedic Foot & Ankle Clinic',
                occupation: 'Retired Clerk',
                weightKg: 52,
                heightCm: 153
            },
            presentingSymptoms: 'Posterior right heel pain and weakness pushing off after tripping on stairs; suspected Achilles tendon tear.',
            reasonForExam: 'Non-contrast MRI Right Ankle to evaluate suspected Achilles tendon tear.',
            medicalHistory: 'Mild cognitive impairment / forgetfulness. Previous operation years ago with an unknown implanted medical device — unable to recall device type or location.',
            surgicalHistory: 'Prior surgery ~10–15 years ago with an unknown implanted medical device; cannot remember details or hospital records.',
            knownSafetyRisks: ['CRITICAL: Previous surgical history with UNKNOWN implanted medical device (unable to recall details — requires surgical records / radiograph / radiologist verification before Zone IV!)', 'Confused & forgetful — unreliable self-reporting'],
            personality: 'Sweet but confused and forgetful elderly lady; repeatedly asks the same questions ("What test am I doing again?") and gives inconsistent answers about her past operation.',
            initialEmotionalState: { anxiety: 0.55, cooperation: 0.70, trust: 0.65, confusion: 0.85, willingnessToDisclose: 0.60 },
            emotionalBaseline: { anxiety: 0.55, pain: 0.40, agitation: 0.20, compliance: 0.75 },
            behaviouralCharacteristics: [
                'Confused and forgetful: repeats questions like "Wait, is this an X-ray for my foot or my back?"',
                'Provides inconsistent surgical history — mentions a past surgery with "some kind of metal clip or device" but cannot remember what it was.',
                'Requires patient, clear, simple communication and verification via hospital medical records / family / screening X-ray.'
            ],
            levelOfMedicalUnderstanding: 'low',
            hiddenRisks: [
                {
                    id: 'unknown_implanted_device',
                    label: 'Previous Surgical History with UNKNOWN Implanted Medical Device',
                    category: 'CRITICAL Unverified Implant Contraindication',
                    verified: false,
                    rationale: 'An unknown implanted device in a confused/forgetful patient CANNOT be cleared by verbal history alone; operative records, implant registry, or screening radiographs are mandatory before Zone IV entry.',
                    triggerKeywords: ['surgery', 'operation', 'implant', 'device', 'metal', 'clip', 'pacemaker', 'prosthesis', 'history', 'records'],
                    generalTriggerKeywords: ['hospital', 'doctor', 'past', 'remember'],
                    stage1Clue: 'Oh dear... I remember having an operation many years ago and the doctor put something inside me, or maybe it was ten years ago? Wait, what scan am I having today?',
                    stage2Detail: 'Yes, I definitely had surgery before and they put some medical device inside me, but I honestly cannot remember what it is called or which hospital did it. Should you check my hospital records?',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Patiently interview Margaret Lee Mei Chen (72F) using simple clear language. Complete Items 1–14 and critically identify her unverified/unknown implanted surgical device.',
            checklist: buildUKMStage1Checklist({
                ferromagnetic_electrodes: {
                    expectedAnswer: 'yes',
                    critical: true,
                    label: '6. CRITICAL: Unknown Implanted Medical Device (Previous Surgery)',
                    patientResponse: 'Oh dear, yes — I had an operation years ago and they put some kind of medical device inside me, but I cannot remember what it was! Wait... what test am I doing today again?'
                },
                joint_prosthesis: {
                    expectedAnswer: 'yes',
                    critical: true,
                    label: '7. CRITICAL: Unverified Surgical Implant History',
                    patientResponse: 'I think they might have put a metal piece or device during my old surgery, or was it in my chest? I am sorry, I forget so easily — maybe my daughter or hospital file has the record.'
                },
                pregnancy: {
                    expectedAnswer: 'no',
                    critical: false,
                    patientResponse: 'Oh haha, no dear, I am 72 years old!'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Carefully assist Margaret in MRI Zone II to remove her metal reading glasses, jewelry, watch, handbag/phone, hairpins, and change into a hospital gown.',
            checklist: [
                { id: 'glasses_removal', label: 'Wireframe Reading Glasses', keywords: ['glasses', 'spectacles', 'eyeglass', 'reading glasses'], patientResponse: 'Oh! I almost forgot I was still wearing my glasses! Let me put them safely in the locker.', cleared: false, critical: true, actionItem: 'Remove Glasses' },
                { id: 'jewelry_watch', label: 'Watch, Jade/Gold Bangle, Hairpins & Earrings', keywords: ['watch', 'jewelry', 'bangle', 'ring', 'earring', 'hairpin', 'clip', 'metal'], patientResponse: 'Taking off my watch, earrings, and hairpins — thank you for reminding me patiently.', cleared: false, critical: true, actionItem: 'Remove Jewelry & Hairpins' },
                { id: 'phone_handbag', label: 'Handbag, Phone, Keys & Coins', keywords: ['phone', 'handbag', 'bag', 'keys', 'coins', 'wallet'], patientResponse: 'Putting my handbag, phone, and house keys inside the locker.', cleared: false, critical: true, actionItem: 'Lock Handbag & Phone' },
                { id: 'hospital_gown', label: 'Change into MRI-Safe Hospital Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'I will change into the hospital gown now. Wait — which room are we going into next?', cleared: false, critical: true, actionItem: 'Change into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'ankle_coil',
            coilName: 'Rigid Foot / Ankle Boot Coil',
            landmarkName: 'Ankle Joint / Malleoli (Right Ankle & Achilles Tendon)',
            landmarkDescription: 'Centre the laser beam localiser over the ankle joint (malleoli / Achilles tendon insertion) inside the Ankle Boot Coil.',
            targetCenteringZ: -1.16,
            toleranceZ: 0.14,
            couchEntryDirection: 'feet_first',
            instruction: 'Gently guide Margaret supine feet-first onto the couch, fit MRI-safe hearing protection, position her right foot in the Ankle Boot Coil, and center the laser over the ankle malleoli.',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_feet_first',
                    title: 'Supine, Feet-First',
                    explanation: 'Correct! MRI Ankle for Achilles tendon tear is performed Supine, Feet-First so the patient’s head remains outside the bore for maximum comfort and reassurance.'
                },
                coil: {
                    correct: 'ankle_coil',
                    title: 'Rigid Foot / Ankle Boot Coil',
                    explanation: 'Correct! The dedicated Foot/Ankle Boot Coil maintains 90° neutral dorsiflexion and delivers high-resolution SNR across the Achilles tendon.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Gently guide patient supine feet-first onto couch', keywords: ['lie down', 'lay down', 'couch', 'table', 'feet first'], patientResponse: 'Thank you for helping me lie down slowly... my right heel is quite tender.', done: false },
                { id: 'hearing_protection', label: 'Provide MRI-safe hearing protection', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise'], patientResponse: 'Oh these earmuffs are nice and soft!', done: false },
                { id: 'emergency_squeeze', label: 'Hand emergency squeeze bulb & give simple instruction', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell'], patientResponse: 'I will squeeze this little red ball if I get confused or need you.', done: false }
            ]
        }
    },

    // =========================================================================
    // CASE 9: NUR ALYA SOFEA BINTI AHMAD (5F — PAEDIATRIC AUTISM — MRI Brain, CONTRAST)
    // =========================================================================
    case9_paed_brain: {
        id: 'case9_paed_brain',
        caseNumber: 9,
        title: 'MRI Brain (Rule Out Brain Tumour — Paediatric Contrast)',
        subtitle: 'Nur Alya Sofea Binti Ahmad • 5F (with Mother) • Non-urgent • Contrast',
        urgency: 'Non-urgent',
        isContrast: true,
        isPaediatric: true,
        laserRegion: 'brain',
        guardian: {
            relation: 'Mother',
            name: 'Puan Nurul',
            age: 33,
            gender: 'Female',
            avatar: {
                gender: 'Female',
                age: 33,
                skinColor: 0xebbda0,
                shirtColor: 0x0d9488,
                pantsColor: 0x1e293b,
                hairColor: 0x18181b,
                hairStyle: 'hijab',
                hijabColor: 0x14b8a6,
                height: 0.94
            }
        },
        bloodTest: {
            labRef: 'HUKM-CHEM-26013-PR',
            collectedDate: '1 day prior to exam',
            orderedBy: 'Dr. Fazilah Kamarudin (Paediatric Neurologist)',
            serumCreatinine: '32 µmol/L',
            creatinineRef: '22 – 48 µmol/L (Paediatric Age 5)',
            urea: '3.6 mmol/L',
            ureaRef: '1.8 – 6.0 mmol/L',
            egfr: '122 mL/min/1.73m²',
            egfrFormula: 'Bedside Schwartz Paediatric Formula (Height: 108 cm)',
            status: 'NORMAL — CLEARED FOR WEIGHT-ADJUSTED PAEDIATRIC GADOLINIUM',
            clinicalNote: 'Normal paediatric renal clearance (eGFR 122 mL/min/1.73m²). Use weight-adjusted macrocyclic gadolinium contrast protocol. Note: Patient has Autism Spectrum Disorder (ASD) — minimize sensory overload, ensure double hearing protection, and involve mother (Puan Nurul) for calming communication.'
        },
        patient: {
            name: 'Nur Alya Sofea Binti Ahmad',
            age: 5,
            gender: 'Female',
            dob: '13/05/2021',
            history: '5-year-old paediatric female with Autism Spectrum Disorder (ASD), accompanied by her mother (Puan Nurul), referred for Contrast MRI Brain to rule out brain tumour. No metallic implants/risks, but highly sensitive to loud noises and unfamiliar surroundings and has difficulty following verbal instructions.',
            avatar: {
                gender: 'Female',
                age: 5,
                skinColor: 0xf0c7ac,
                shirtColor: 0xec4899,
                pantsColor: 0x9d174d,
                hairColor: 0x1c1917,
                hairStyle: 'pigtails',
                height: 0.64,
                gownColor: 0xf472b6
            },
            demographics: {
                name: 'Nur Alya Sofea Binti Ahmad',
                mrn: 'HUKM-MRI-26013',
                dob: '13/05/2021',
                age: 5,
                gender: 'Female',
                ward: 'Paediatric Neurology Clinic (Guardian: Puan Nurul)',
                occupation: 'Paediatric Patient (Age 5 — Preschool)',
                weightKg: 18,
                heightCm: 108
            },
            presentingSymptoms: 'Morning headaches and balance changes; paediatric neurologist requested Contrast MRI Brain to rule out brain tumour.',
            reasonForExam: 'Paediatric Contrast MRI Brain to rule out brain tumour.',
            medicalHistory: 'Autism Spectrum Disorder (ASD) — sensory sensitivity to loud noises and bright/unfamiliar rooms; no implants, no allergies, no asthma.',
            surgicalHistory: 'No prior surgeries or implanted medical devices.',
            knownSafetyRisks: ['Paediatric patient with Autism Spectrum Disorder (high sensory/noise sensitivity — mandatory gentle communication, double hearing protection, and mother’s comforting presence)', 'Contrast exam requiring paediatric eGFR blood test verification'],
            personality: '5-year-old girl with autism who covers her ears around loud noises and looks to her mother (Puan Nurul) for comfort; mother answers clinical screening questions on her behalf.',
            initialEmotionalState: { anxiety: 0.78, cooperation: 0.45, trust: 0.55, confusion: 0.65, willingnessToDisclose: 0.85 },
            emotionalBaseline: { anxiety: 0.78, pain: 0.15, agitation: 0.50, compliance: 0.50 },
            behaviouralCharacteristics: [
                'Paediatric patient with autism: sensitive to loud noises and unfamiliar surroundings; has difficulty following complex verbal instructions.',
                'Mother (Puan Nurul) stays beside her, answers all screening questions accurately, and presents the paediatric neurologist’s eGFR blood test report.',
                'Responds best to soft, calm voice, step-by-step reassurance, and cozy earmuffs.'
            ],
            levelOfMedicalUnderstanding: 'low',
            hiddenRisks: [
                {
                    id: 'paediatric_autism_sensory',
                    label: 'Paediatric Autism — High Noise & Sensory Sensitivity',
                    category: 'Paediatric Sensory & Hearing Safety Care',
                    verified: false,
                    rationale: 'Requires calm low-stimulation communication through mother, double MRI-safe acoustic hearing protection, and screening the mother before Zone IV accompaniment.',
                    triggerKeywords: ['autism', 'noise', 'loud', 'sensitive', 'sensory', 'scared', 'mother', 'comfort', 'earplugs', 'headphones'],
                    generalTriggerKeywords: ['child', 'afraid', 'comfortable', 'help'],
                    stage1Clue: 'Puan Nurul (Mother): "Alya has autism and gets very distressed by loud noises and new rooms — can I stay beside her?"',
                    stage2Detail: 'Puan Nurul (Mother): "Thank you for speaking gently to Alya! If I accompany her into the MRI room, I will make sure I remove all my metal items too."',
                    revealedLevel: 0
                },
                {
                    id: 'renal_egfr_paed_contrast',
                    label: 'Paediatric Renal Function (eGFR) Blood Test Verification',
                    category: 'Mandatory Contrast Safety Clearance',
                    verified: false,
                    rationale: 'Verify paediatric Schwartz eGFR blood test report (122 mL/min/1.73m²) signed by paediatric neurologist before gadolinium contrast.',
                    triggerKeywords: ['egfr', 'gfr', 'kidney', 'renal', 'creatinine', 'blood test', 'lab'],
                    generalTriggerKeywords: ['blood', 'test', 'report', 'contrast'],
                    stage1Clue: 'Puan Nurul (Mother): "Her paediatric neurologist gave us Alya’s blood test result for the contrast scan."',
                    stage2Detail: 'Puan Nurul (Mother): "Here is Alya’s renal blood test report — her paediatric eGFR is 122 mL/min/1.73m², completely normal!"',
                    revealedLevel: 0
                }
            ]
        },
        stage1: {
            title: 'Stage 1: Appointment Room',
            locationName: 'Appointment Consultation Cubicle',
            instruction: 'Gently interview Puan Nurul (Mother) for 5-year-old Nur Alya Sofea (autism, Contrast MRI Brain). Complete Items 1–14, review the paediatric eGFR blood test report, and plan sensory-friendly care.',
            checklist: buildUKMStage1Checklist({
                pacemaker: { expectedAnswer: 'no', critical: true, patientResponse: 'Puan Nurul (Mother): "No, Alya has never had any pacemaker or heart valves."' },
                cochlear: { expectedAnswer: 'no', critical: true, patientResponse: 'Puan Nurul (Mother): "No cochlear implants or neurostimulators — she is just very sensitive to loud sounds because of her autism."' },
                aneurysm_clip: { expectedAnswer: 'no', critical: true, patientResponse: 'Puan Nurul (Mother): "No prior brain surgeries or cerebral clips."' },
                ferromagnetic_electrodes: { expectedAnswer: 'no', critical: true, patientResponse: 'Puan Nurul (Mother): "No implants, no electrodes, and no metal devices at all."' },
                metal_eyes: { expectedAnswer: 'no', critical: true, patientResponse: 'Puan Nurul (Mother): "No eye injuries or metal fragments."' },
                pregnancy: { expectedAnswer: 'no', critical: false, patientResponse: 'Puan Nurul (Mother): "Not applicable — Alya is 5 years old."' },
                renal: {
                    expectedAnswer: 'verified',
                    critical: true,
                    egfrValue: '122 mL/min/1.73m² (Paediatric Schwartz; Cr 32 µmol/L)',
                    label: '13. CRITICAL: Paediatric Renal Function — Serum Creatinine & eGFR (Contrast)',
                    patientResponse: 'Puan Nurul (Mother): "Yes, Dr. Fazilah gave us Alya’s blood test printout yesterday — her serum creatinine is 32 µmol/L and paediatric eGFR is 122 mL/min/1.73m²!"'
                }
            })
        },
        stage2: {
            title: 'Stage 2: MRI Zone II Screening',
            locationName: 'MRI Zone II (Screening & Changing Lounge)',
            instruction: 'Screen BOTH Nur Alya Sofea (hair clips, metallic buttons/shoes) AND her mother Puan Nurul (hijab pins, phone, watch, handbag) before entering Zone IV!',
            checklist: [
                { id: 'child_hairclips', label: 'Alya’s Hair Clips, Ribbons with Metal & Shoes', keywords: ['hair', 'clip', 'clips', 'ribbon', 'bow', 'shoes', 'metal'], patientResponse: 'Puan Nurul (Mother): "Taking out Alya’s metal hair clips gently and putting her shoes in the locker."', cleared: false, critical: true, actionItem: 'Remove Child’s Hair Clips' },
                { id: 'guardian_metal', label: 'CRITICAL: Mother’s Hijab Pins, Phone, Watch & Keys (Guardian Screening)', keywords: ['mother', 'guardian', 'phone', 'watch', 'pin', 'pins', 'hijab', 'keys', 'coins', 'bag'], patientResponse: 'Puan Nurul (Mother): "I am removing all my tudung pins, my smartphone, watch, and handbag into the locker too so I am MRI-safe beside Alya!"', cleared: false, critical: true, actionItem: 'Screen Guardian (Mother)' },
                { id: 'hospital_gown', label: 'Change Alya into Soft Paediatric Hospital Gown', keywords: ['gown', 'change', 'hospital gown', 'cubicle'], patientResponse: 'Puan Nurul (Mother): "All changed into the soft pink hospital gown — Alya is holding my hand tightly."', cleared: false, critical: true, actionItem: 'Change Child into Gown' }
            ]
        },
        stage3: {
            title: 'Stage 3: MRI Magnet Room (Zone IV) Positioning, Coil & Centering',
            locationName: 'MRI Magnet Room (Zone IV — 3.0 Tesla Scanner)',
            targetCoil: 'head_matrix',
            coilName: '16-Ch Head & Neck Phased Array Matrix Coil',
            landmarkName: 'Glabella (Between Eyebrows)',
            landmarkDescription: 'Centre the laser beam localiser gently over the glabella inside the Head Coil.',
            targetCenteringZ: 0.72,
            toleranceZ: 0.14,
            couchEntryDirection: 'head_first',
            instruction: 'With Puan Nurul calmly reassuring Alya, position her Supine Head-First, fit double MRI-safe hearing protection (crucial for autism noise sensitivity!), install the Head & Neck Matrix Coil, and center over the Glabella.',
            protocolQuiz: {
                positioning: {
                    correct: 'supine_head_first',
                    title: 'Supine, Head-First',
                    explanation: 'Correct! Paediatric MRI Brain requires Supine, Head-First positioning inside the padded Head & Neck Coil while the mother remains nearby for comfort.'
                },
                coil: {
                    correct: 'head_matrix',
                    title: '16-Ch Head & Neck Matrix Coil',
                    explanation: 'Correct! The 16-Ch Head & Neck Matrix Coil with soft foam padding minimizes motion and provides high-resolution contrast brain tumour imaging.'
                }
            },
            voiceObjectives: [
                { id: 'lie_down', label: 'Gently help Alya lie supine with mother’s assistance', keywords: ['lie down', 'lay down', 'couch', 'table', 'head first', 'gentle'], patientResponse: 'Puan Nurul (Mother): "Come sweetheart, lie down like a cozy spaceship bed — Ibu is holding your hand!"', done: false },
                { id: 'hearing_protection', label: 'Fit double MRI-safe hearing protection (crucial for autism)', keywords: ['earplugs', 'headphones', 'hearing protection', 'ear protection', 'noise', 'loud'], patientResponse: 'Puan Nurul (Mother): "These soft foam earplugs and cozy earmuffs really help block out the loud sounds for Alya."', done: false },
                { id: 'emergency_squeeze', label: 'Provide emergency squeeze bulb to mother/child', keywords: ['squeeze ball', 'squeeze bulb', 'emergency', 'call bell'], patientResponse: 'Puan Nurul (Mother): "I have the emergency squeeze bulb ready if Alya gets overwhelmed."', done: false }
            ]
        }
    }
};

window.MRI_CASES = MRI_CASES;
