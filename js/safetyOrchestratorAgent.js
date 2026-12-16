// ============================================================================
// MURAI Multi-Agent Clinical MRI Radiography Simulation Architecture
// MODULE: Safety Orchestrator Agent
// ============================================================================

/**
 * Validated 6-State Screening Status Definitions
 */
const SCREENING_STATUS = {
    NOT_ASKED: 'not_asked',
    ASKED_UNANSWERED: 'asked_unanswered',
    INFORMATION_OBTAINED: 'information_obtained',
    POTENTIAL_RISK_IDENTIFIED: 'potential_risk_identified',
    REQUIRES_FURTHER_INVESTIGATION: 'requires_further_investigation',
    ADEQUATELY_CLARIFIED: 'adequately_clarified'
};

/**
 * Validated Clinical Safety Screening Categories based on ACR Guidance on MR Safety
 */
const SAFETY_CATEGORIES = {
    CARDIAC_DEVICES: 'cardiac_devices',
    ANEURYSM_CLIPS: 'aneurysm_clips',
    ORBITAL_FOREIGN_BODIES: 'orbital_foreign_bodies',
    METALLIC_IMPLANTS: 'metallic_implants',
    SURGICAL_HISTORY: 'surgical_history',
    ORTHOPAEDIC_IMPLANTS: 'orthopaedic_implants',
    DENTAL_DEVICES: 'dental_devices',
    BODY_ART: 'body_art',
    TRANSDERMAL_PATCHES: 'transdermal_patches',
    EXTERNAL_METAL_CLOTHING: 'external_metal_clothing',
    PREGNANCY_STATUS: 'pregnancy_status',
    RENAL_GADOLINIUM: 'renal_gadolinium',
    CLAUSTROPHOBIA_ANXIETY: 'claustrophobia_anxiety',
    IMMOBILITY_POSITIONING: 'immobility_positioning'
};

/**
 * ============================================================================
 * CLASS: SafetyOrchestratorAgent
 * ============================================================================
 * Operates in the background during student-patient interviews to continuously
 * monitor, evaluate completeness, identify risks, and audit communication quality.
 */
class SafetyOrchestratorAgent {
    constructor() {
        this.role = (window.AGENT_ROLES && window.AGENT_ROLES.SAFETY_ORCHESTRATOR) ? window.AGENT_ROLES.SAFETY_ORCHESTRATOR : 'safety_orchestrator';
        this.currentCaseKey = null;
        this.activeChecklists = {
            stage1: [],
            stage2: [],
            stage3: []
        };
        this.hiddenRisks = [];
        this.identifiedRisks = [];
        this.communicationLogs = [];
        this.previousStudentUtterance = null;
        this.lastPatientClue = null;

        this._initSafetyRulesDatabase();
        console.log('[SafetyOrchestratorAgent] Initialized in background monitoring mode.');
    }

    // ------------------------------------------------------------------------
    // Validated MRI Safety Rules & Keyword Mapping Engine
    // ------------------------------------------------------------------------
    _initSafetyRulesDatabase() {
        this.rules = [
            {
                category: SAFETY_CATEGORIES.CARDIAC_DEVICES,
                checklistIds: ['pacemaker'],
                keywords: ['pacemaker', 'defibrillator', 'icd', 'heart device', 'cardiac device', 'pacing leads', 'loop recorder', 'wires in heart', 'stent'],
                critical: true,
                riskTitle: 'Active Cardiac Implant / ICD Risk',
                concern: 'Magnetic field torque, reed switch closure, induction heating, and pacing inhibition.',
                furtherInfoNeeded: 'Manufacturer make, model, MR Conditional parameters, and certified cardiology interrogation clearance.'
            },
            {
                category: SAFETY_CATEGORIES.ANEURYSM_CLIPS,
                checklistIds: ['aneurysm_clip'],
                keywords: ['aneurysm', 'aneurysm clip', 'brain clip', 'brain surgery', 'clips in head', 'vessel clip'],
                critical: true,
                riskTitle: 'Intracranial Ferromagnetic Aneurysm Clip Hazard',
                concern: 'Fatal displacement, torque, and vascular tear causing fatal intracranial hemorrhage.',
                furtherInfoNeeded: 'Operative surgical report and manufacturer metallurgy verifying non-ferromagnetic titanium or Phynox composition.'
            },
            {
                category: SAFETY_CATEGORIES.ORBITAL_FOREIGN_BODIES,
                checklistIds: ['metal_eyes', 'welding_orbital_clearance'],
                keywords: ['welder', 'welding', 'metal in eye', 'spark in eye', 'foreign body', 'grinding', 'angle grinder', 'shrapnel', 'metal fragments', 'lathe', 'machinist', 'orbit x-ray'],
                critical: true,
                riskTitle: 'Metallic Foreign Body in Orbit Hazard',
                concern: 'Rotational torque of intraocular metallic fragments causing globe perforation or optic nerve injury.',
                furtherInfoNeeded: 'Written radiologist report of baseline orbital radiographs (Waters and lateral views) confirming absence of radiopaque fragments.'
            },
            {
                category: SAFETY_CATEGORIES.TRANSDERMAL_PATCHES,
                checklistIds: ['transdermal_patch'],
                keywords: ['patch', 'medication patch', 'nicotine patch', 'fentanyl patch', 'skin patch', 'transdermal', 'adhesive patch', 'nitroglycerin patch'],
                critical: true,
                riskTitle: 'Transdermal Medication Patch RF Thermal Burn Hazard',
                concern: 'Metallic aluminum or silver backing in skin patches causes intense RF eddy currents resulting in second-to-third degree contact burns.',
                furtherInfoNeeded: 'Visual inspection of upper body and confirmation of patch removal prior to Zone IV entry.'
            },
            {
                category: SAFETY_CATEGORIES.EXTERNAL_METAL_CLOTHING,
                checklistIds: ['phone_electronics', 'watch_smartwatch', 'smartwatch_fitness', 'underwire_bra', 'belt_buckle', 'pocket_metal', 'jewelry_piercings', 'hairpins_clips', 'hospital_gown'],
                keywords: ['phone', 'mobile', 'smartphone', 'watch', 'smartwatch', 'apple watch', 'garmin', 'fitbit', 'bra', 'underwire', 'belt', 'buckle', 'keys', 'coins', 'jewelry', 'earrings', 'piercings', 'hairpins', 'bobby pin', 'gown', 'locker'],
                critical: true,
                riskTitle: 'External Ferromagnetic Missile & Local Heating Hazard',
                concern: 'Ferromagnetic projectile hazard in 3.0T magnetic field; electronic destruction and RF skin contact heating.',
                furtherInfoNeeded: 'Full clothing change into 100% cotton hospital gown and locking of all personal electronics.'
            },
            {
                category: SAFETY_CATEGORIES.ORTHOPAEDIC_IMPLANTS,
                checklistIds: ['implants_surgery', 'knee_titanium_screw'],
                keywords: ['implants', 'pins', 'screws', 'plates', 'knee surgery', 'joint replacement', 'hip replacement', 'titanium', 'hardware', 'rod'],
                critical: false,
                riskTitle: 'Orthopedic Hardware RF Heating & Artifact Risk',
                concern: 'Local RF heating and severe magnetic susceptibility image distortion.',
                furtherInfoNeeded: 'Verification of implant make, model, surgical card, and date of implantation (> 6 weeks post-op).'
            },
            {
                category: SAFETY_CATEGORIES.RENAL_GADOLINIUM,
                checklistIds: ['renal', 'renal_contrast_clearance'],
                keywords: ['kidney', 'renal', 'egfr', 'gfr', 'contrast', 'gadolinium', 'creatinine', 'dye', 'dialysis'],
                critical: false,
                riskTitle: 'Gadolinium Contrast & Nephrogenic Systemic Fibrosis (NSF) Risk',
                concern: 'Compromised renal clearance of gadolinium chelates risks free ion toxicity and NSF.',
                furtherInfoNeeded: 'Serum creatinine and eGFR laboratory blood test dated within 30 days prior to injection.'
            },
            {
                category: SAFETY_CATEGORIES.PREGNANCY_STATUS,
                checklistIds: ['pregnancy'],
                keywords: ['pregnant', 'pregnancy', 'baby', 'breastfeeding', 'nursing', 'period', 'menstrual', 'lmp'],
                critical: true,
                riskTitle: 'Pregnancy & Fetal Organogenesis Caution',
                concern: 'RF thermal heating of amniotic fluid and acoustic noise exposure to the fetus.',
                furtherInfoNeeded: 'Confirmation of LMP and clinical benefit-versus-risk documentation.'
            },
            {
                category: SAFETY_CATEGORIES.CLAUSTROPHOBIA_ANXIETY,
                checklistIds: ['claustrophobia'],
                keywords: ['claustrophobic', 'claustrophobia', 'tight spaces', 'small spaces', 'anxious', 'scared', 'panic', 'nervous'],
                critical: false,
                riskTitle: 'Claustrophobia & Patient Distress Motion Artifact',
                concern: 'Panic attacks, sudden movement, emergency abort of scan sequences.',
                furtherInfoNeeded: 'Patient reassurance, prism mirror, bore ventilation, and emergency squeeze bulb.'
            },
            {
                category: SAFETY_CATEGORIES.IMMOBILITY_POSITIONING,
                checklistIds: ['mobility_comfort', 'lie_down', 'hearing_protection', 'emergency_squeeze'],
                keywords: ['back pain', 'sciatica', 'lying flat', 'pillow under knee', 'sponge', 'wedge', 'earplugs', 'headphones', 'squeeze ball', 'squeeze bulb'],
                critical: false,
                riskTitle: 'Positioning Ergonomics & Acoustic Noise Protection',
                concern: 'Acoustic trauma from gradient coil noise (>100 dB) and movement due to intractable spinal pain.',
                furtherInfoNeeded: 'Ergonomic positioning sponges and certified dual hearing protection.'
            }
        ];
    }

    // ------------------------------------------------------------------------
    // Session Initialization Handoff
    // ------------------------------------------------------------------------
    handleOrchestratorEvent(action, payload) {
        if (action === 'init_session') {
            this.initSession(payload);
        } else if (action === 'student_action') {
            this.evaluateStudentAction(payload.actionType, payload.actionData);
        }
    }

    initSession(sessionData) {
        this.currentCaseKey = sessionData.caseKey;
        this.activeChecklists.stage1 = sessionData.stage1Checklist ? JSON.parse(JSON.stringify(sessionData.stage1Checklist)) : [];
        this.activeChecklists.stage2 = sessionData.stage2Checklist ? JSON.parse(JSON.stringify(sessionData.stage2Checklist)) : [];
        this.activeChecklists.stage3 = sessionData.stage3Objectives ? JSON.parse(JSON.stringify(sessionData.stage3Objectives)) : [];
        this.hiddenRisks = sessionData.hiddenRisks ? JSON.parse(JSON.stringify(sessionData.hiddenRisks)) : [];

        this.identifiedRisks = [];
        this.communicationLogs = [];
        this.previousStudentUtterance = null;
        this.lastPatientClue = null;

        console.log(`[SafetyOrchestratorAgent] Monitoring session: ${sessionData.sessionId} for Case [${sessionData.caseKey}]`);
    }

    // ------------------------------------------------------------------------
    // Core Conversation Analysis Method
    // ------------------------------------------------------------------------
    evaluateUtterance(rawText, currentStageNum = 1, memorySnapshot = {}) {
        const text = (rawText || '').trim();
        const lower = text.toLowerCase();

        // 1. Audit Communication Quality
        const commAudit = this._auditCommunication(text);
        this.communicationLogs.push(commAudit);

        // 2. Identify Safety Intent & Matching Checklist Category
        const matchedRule = this._identifySafetyRule(lower);
        let targetChecklistItem = null;
        let screeningCategory = matchedRule ? matchedRule.category : 'general_conversation';

        // Match against active stage checklist items
        const rawChecklist = currentStageNum === 1 ? this.activeChecklists.stage1 :
                             currentStageNum === 2 ? this.activeChecklists.stage2 : [];

        if (rawChecklist && rawChecklist.length > 0) {
            for (const item of rawChecklist) {
                // If rule matches item or item keywords match text
                const kwMatch = item.keywords && item.keywords.some(kw => lower.includes(kw.toLowerCase()));
                const ruleMatch = matchedRule && matchedRule.checklistIds.includes(item.id);
                if (kwMatch || ruleMatch) {
                    targetChecklistItem = item;
                    break;
                }
            }
        }

        // Stage 3 Voice Objectives check
        if (!targetChecklistItem && currentStageNum === 3) {
            for (const obj of this.activeChecklists.stage3) {
                const kwMatch = obj.keywords && obj.keywords.some(kw => lower.includes(kw.toLowerCase()));
                if (kwMatch) {
                    targetChecklistItem = obj;
                    screeningCategory = SAFETY_CATEGORIES.IMMOBILITY_POSITIONING;
                    break;
                }
            }
        }

        // 3. Determine 6-State Screening Status & Detect Ambiguities
        let currentStatus = SCREENING_STATUS.NOT_ASKED;
        let requiresFollowUp = false;
        let identifiedRiskRecord = null;

        if (targetChecklistItem) {
            // Check if student asked about an item that has hidden or partial disclosure
            const hiddenMatch = this.hiddenRisks.find(hr => hr.id.includes(targetChecklistItem.id) || targetChecklistItem.id.includes(hr.id));

            if (hiddenMatch) {
                // Check if the student's question was specific or vague/general
                const isSpecific = hiddenMatch.triggerKeywords && hiddenMatch.triggerKeywords.some(kw => lower.includes(kw.toLowerCase()));
                if (isSpecific) {
                    currentStatus = SCREENING_STATUS.ADEQUATELY_CLARIFIED;
                    targetChecklistItem.cleared = true;
                    targetChecklistItem.status = SCREENING_STATUS.ADEQUATELY_CLARIFIED;
                    this._syncItemStatusWithMemory(currentStageNum, targetChecklistItem.id, currentStatus, 'Fully clarified with device documentation');
                } else {
                    currentStatus = SCREENING_STATUS.POTENTIAL_RISK_IDENTIFIED;
                    requiresFollowUp = true;
                    targetChecklistItem.status = SCREENING_STATUS.POTENTIAL_RISK_IDENTIFIED;
                    this._syncItemStatusWithMemory(currentStageNum, targetChecklistItem.id, currentStatus, 'Preliminary disclosure obtained; requires follow-up verification');

                    // Register Identified Safety Risk
                    identifiedRiskRecord = this._recordSafetyRisk(matchedRule, targetChecklistItem, hiddenMatch);
                }
            } else {
                // Standard screening item (e.g. pacemaker, aneurysm clips, phone)
                currentStatus = SCREENING_STATUS.ADEQUATELY_CLARIFIED;
                targetChecklistItem.cleared = true;
                targetChecklistItem.status = SCREENING_STATUS.ADEQUATELY_CLARIFIED;
                this._syncItemStatusWithMemory(currentStageNum, targetChecklistItem.id, currentStatus, 'Verified negative or cleared');
            }
        } else {
            // Did the student ask an unaddressed question or off-topic phrase?
            if (matchedRule) {
                currentStatus = SCREENING_STATUS.ASKED_UNANSWERED;
            }
        }

        // 4. Record Communication Observation into Central Memory
        this._syncCommunicationObservationWithMemory(commAudit, screeningCategory);

        this.previousStudentUtterance = text;

        // Return structured result to Supervisor
        return {
            matched: !!targetChecklistItem,
            matchedItemId: targetChecklistItem ? targetChecklistItem.id : null,
            itemDetails: targetChecklistItem,
            isCritical: targetChecklistItem ? !!targetChecklistItem.critical : false,
            screeningCategory: screeningCategory,
            screeningStatus: currentStatus,
            requiresFollowUp: requiresFollowUp,
            identifiedRisk: identifiedRiskRecord,
            communicationAudit: commAudit
        };
    }

    // ------------------------------------------------------------------------
    // Rule & Intent Identification
    // ------------------------------------------------------------------------
    _identifySafetyRule(lowerText) {
        for (const rule of this.rules) {
            const hasKw = rule.keywords.some(kw => lowerText.includes(kw.toLowerCase()));
            if (hasKw) return rule;
        }
        return null;
    }

    // ------------------------------------------------------------------------
    // Risk Identification & Structuring
    // ------------------------------------------------------------------------
    _recordSafetyRisk(matchedRule, checklistItem, hiddenRisk) {
        const category = matchedRule ? matchedRule.riskTitle : 'Potential Clinical Safety Concern';
        const concern = matchedRule ? matchedRule.concern : 'Requires device identification and verification before MRI exposure.';
        const furtherInfo = matchedRule ? matchedRule.furtherInfoNeeded : 'Verify surgical records or operative report.';

        const riskRecord = {
            riskCategory: category,
            sourceItem: checklistItem.id,
            informationObtained: `Patient disclosed history relevant to: ${checklistItem.label}`,
            potentialSafetyConcern: concern,
            furtherInformationRequired: furtherInfo,
            recommendedNextStep: `Conduct targeted follow-up inquiry regarding ${checklistItem.label} make, model, and documentation.`,
            status: 'flagged'
        };

        this.identifiedRisks.push(riskRecord);

        // Commit to Central Session Memory
        if (window.supervisorAgent && window.supervisorAgent.memory) {
            try {
                window.supervisorAgent.memory.recordIdentifiedRisk(this.role, riskRecord);
            } catch (e) {
                console.warn('[SafetyOrchestratorAgent] Could not record risk in memory:', e);
            }
        }

        return riskRecord;
    }

    // ------------------------------------------------------------------------
    // Communication & Language Quality Auditing
    // ------------------------------------------------------------------------
    _auditCommunication(text) {
        const lower = text.toLowerCase();

        // Jargon detection
        const jargonList = [
            'ferromagnetic', 'susceptibility', 'specific absorption rate', 'sar limit',
            'spin-lattice', 'radiofrequency gradient', 'contraindication verification',
            'hemodynamic', 'nephrogenic systemic fibrosis', 'spatial gradient', 'bo field'
        ];
        const detectedJargon = jargonList.filter(j => lower.includes(j));

        // Empathy & Politeness detection
        const politeWords = ['please', 'thank you', 'thanks', 'good morning', 'good afternoon', 'hello', 'take your time', 'comfortable'];
        const hasPoliteness = politeWords.some(w => lower.includes(w));

        // Question clarity score (based on question length & structure)
        const isQuestion = lower.includes('?') || lower.startsWith('do you') || lower.startsWith('have you') || lower.startsWith('are you') || lower.startsWith('did you');
        const clarityScore = isQuestion ? 0.90 : (text.length > 10 ? 0.70 : 0.40);

        return {
            timestamp: Date.now(),
            utteranceLength: text.length,
            isQuestion: isQuestion,
            clarityScore: clarityScore,
            patientFriendly: detectedJargon.length === 0,
            jargonDetected: detectedJargon,
            hasEmpathyOrPoliteness: hasPoliteness
        };
    }

    // ------------------------------------------------------------------------
    // Procedural Action Verification
    // ------------------------------------------------------------------------
    evaluateStudentAction(actionType, actionData) {
        console.log(`[SafetyOrchestratorAgent] Auditing procedural action: "${actionType}"`, actionData);
        // Validates coil selection, hearing protection, or emergency bulb handed over
        if (actionType === 'coil_selected') {
            const correctCoil = actionData.isCorrect;
            if (!correctCoil) {
                this._recordSafetyViolation({
                    type: 'suboptimal_coil',
                    severity: 'warning',
                    details: 'Suboptimal receiver coil utilized; risks poor Signal-to-Noise Ratio (SNR) or diagnostic compromise.'
                });
            }
        } else if (actionType === 'hearing_protection_selected') {
            if (!actionData.isCorrect) {
                this._recordSafetyViolation({
                    type: 'suboptimal_hearing_protection',
                    severity: 'critical',
                    details: actionData.details || 'Unsafe / non-MRI-compatible hearing protection selected; poses ferromagnetic projectile, RF thermal burn, or acoustic trauma hazard.'
                });
            }
        } else if (actionType === 'laser_centered') {
            if (!actionData.isCorrect) {
                this._recordSafetyViolation({
                    type: 'suboptimal_laser_centering',
                    severity: 'warning',
                    details: actionData.details || 'Laser alignment crosshairs were not centered accurately over the target anatomical landmark.'
                });
            }
        }
    }

    _recordSafetyViolation(violation) {
        if (window.supervisorAgent && window.supervisorAgent.memory) {
            try {
                window.supervisorAgent.memory.flagSafetyViolation(this.role, violation);
            } catch (e) {
                console.warn('[SafetyOrchestratorAgent] Could not flag violation in memory:', e);
            }
        }
    }

    // ------------------------------------------------------------------------
    // Central Session Memory Synchronization
    // ------------------------------------------------------------------------
    _syncItemStatusWithMemory(stageNum, itemId, newStatus, notes) {
        if (window.supervisorAgent && window.supervisorAgent.memory) {
            try {
                window.supervisorAgent.memory.updateScreeningItemStatus(
                    this.role,
                    stageNum,
                    itemId,
                    newStatus,
                    { notes: notes }
                );
            } catch (e) {
                // Access control guard
            }
        }
    }

    _syncCommunicationObservationWithMemory(commAudit, category) {
        if (window.supervisorAgent && window.supervisorAgent.memory) {
            try {
                window.supervisorAgent.memory.recordCommunicationObservation(this.role, {
                    category: category,
                    clarityScore: commAudit.clarityScore,
                    jargonDetected: commAudit.jargonDetected,
                    hasPoliteness: commAudit.hasEmpathyOrPoliteness
                });
            } catch (e) {
                // Access control guard
            }
        }
    }
}

// Attach to global window
window.SCREENING_STATUS = SCREENING_STATUS;
window.SAFETY_CATEGORIES = SAFETY_CATEGORIES;
window.SafetyOrchestratorAgent = SafetyOrchestratorAgent;
